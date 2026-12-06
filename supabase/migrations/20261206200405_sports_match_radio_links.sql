create table if not exists public.sports_match_radios (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.sports_matches (id) on delete cascade,
  station_name text not null check (length(btrim(station_name)) between 1 and 100),
  broadcast_url text not null check (length(broadcast_url) between 9 and 800 and broadcast_url ~ '^https://'),
  is_published boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  unique (match_id, station_name, broadcast_url)
);
create index if not exists sports_match_radios_match_idx
  on public.sports_match_radios (match_id, station_name);

alter table public.sports_match_radios enable row level security;
grant select on public.sports_match_radios to anon, authenticated;
grant insert, update, delete on public.sports_match_radios to authenticated;
create policy "Public can read published match radios"
  on public.sports_match_radios for select to anon, authenticated
  using (
    is_published
    and exists (
      select 1 from public.sports_matches as sports_match
      where sports_match.id = sports_match_radios.match_id and sports_match.is_published
    )
  );
create policy "Sports editors can read all match radios"
  on public.sports_match_radios for select to authenticated
  using ((select sports_private.is_sports_editor()));
create policy "Sports editors can add match radios"
  on public.sports_match_radios for insert to authenticated
  with check ((select sports_private.is_sports_editor()) and created_by = (select auth.uid()));
create policy "Sports editors can update match radios"
  on public.sports_match_radios for update to authenticated
  using ((select sports_private.is_sports_editor()))
  with check ((select sports_private.is_sports_editor()));
create policy "Sports editors can delete match radios"
  on public.sports_match_radios for delete to authenticated
  using ((select sports_private.is_sports_editor()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sports_match_radios'
  ) then
    alter publication supabase_realtime add table public.sports_match_radios;
  end if;
end;
$$;

