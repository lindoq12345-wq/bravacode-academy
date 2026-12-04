create table public.radar_push_config (
  singleton boolean primary key default true check (singleton),
  public_key text,
  private_key text,
  dispatch_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  lease_until timestamptz not null default '-infinity',
  check ((public_key is null) = (private_key is null))
);
insert into public.radar_push_config default values;

create table public.radar_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique check (char_length(endpoint) between 1 and 1800),
  subscription jsonb not null check (pg_column_size(subscription) <= 2400),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  last_seen timestamptz not null default clock_timestamp(),
  last_active timestamptz not null default clock_timestamp(),
  retry_at timestamptz
);
create index radar_push_cursor on public.radar_push_subscriptions(last_seen, id);
create table public.radar_push_rate (
  rate_key text primary key check (rate_key ~ '^[a-f0-9]{64}$'),
  bucket timestamptz not null,
  hits integer not null check (hits between 1 and 20)
);

alter table public.radar_push_config enable row level security;
alter table public.radar_push_subscriptions enable row level security;
alter table public.radar_push_rate enable row level security;
revoke all on public.radar_push_config, public.radar_push_subscriptions, public.radar_push_rate from public, anon, authenticated;
grant select, update on public.radar_push_config to service_role;
grant select, insert, update, delete on public.radar_push_subscriptions, public.radar_push_rate to service_role;

create function public.brava_radar_register_push(p_subscription jsonb, p_token text, p_rate text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_bucket timestamptz := date_trunc('hour',clock_timestamp());
  allowed integer;
  registered_endpoint text := p_subscription->>'endpoint';
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$'
     or p_rate is null or p_rate !~ '^[a-f0-9]{64}$'
     or registered_endpoint is null or pg_column_size(p_subscription) > 2400 then
    return false;
  end if;

  perform pg_advisory_xact_lock(7120261204);
  delete from public.radar_push_rate where bucket < current_bucket - interval '1 hour';
  insert into public.radar_push_rate as r(rate_key,bucket,hits) values(p_rate,current_bucket,1)
  on conflict (rate_key) do update set bucket=excluded.bucket,
    hits=case when r.bucket=excluded.bucket then r.hits+1 else 1 end
  where r.bucket <> excluded.bucket or r.hits < 20
  returning hits into allowed;
  if allowed is null then return false; end if;

  if exists(select 1 from public.radar_push_subscriptions s
    where s.token_hash=p_token and s.endpoint=registered_endpoint) then
    update public.radar_push_subscriptions set last_active=clock_timestamp(),
      subscription=p_subscription, retry_at=null
    where token_hash=p_token and endpoint=registered_endpoint;
    return true;
  end if;
  if (select count(*) from public.radar_push_subscriptions) >= 4096 then return false; end if;

  -- If the same device re-registers after its browser rotates the subscription,
  -- keep the existing opt-out token and the same chronological cursor.
  insert into public.radar_push_subscriptions(endpoint,subscription,token_hash)
    values(registered_endpoint,p_subscription,p_token)
    on conflict (token_hash) do update set endpoint=excluded.endpoint,
      subscription=excluded.subscription, retry_at=null, last_active=clock_timestamp();
  return true;
exception when unique_violation then
  return false;
end;
$$;
revoke all on function public.brava_radar_register_push(jsonb,text,text) from public, anon, authenticated;
grant execute on function public.brava_radar_register_push(jsonb,text,text) to service_role;
