begin;

-- Not exposed through PostgREST. Only constrained RPCs expose engagement data.
create schema brava_news_private;
revoke all on schema brava_news_private from public, anon, authenticated;
grant usage on schema brava_news_private to anon, authenticated;
alter default privileges in schema brava_news_private
  revoke execute on functions from public;

create table brava_news_private.likes (
  article_id text not null check (octet_length(article_id) = 16 and article_id collate "C" !~ '[^0-9a-f]'),
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (article_id, user_id)
);

create table brava_news_private.comments (
  article_id text not null check (octet_length(article_id) = 16 and article_id collate "C" !~ '[^0-9a-f]'),
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default clock_timestamp(),
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected'))
);
create index news_likes_user_idx on brava_news_private.likes(user_id, article_id);
create index news_comments_user_created_idx
  on brava_news_private.comments(user_id, created_at desc);
create index news_comments_approved_idx
  on brava_news_private.comments(article_id, created_at desc, id desc) where moderation_state = 'approved';
create index news_comments_pending_idx
  on brava_news_private.comments(created_at, id) where moderation_state = 'pending';

alter table brava_news_private.likes enable row level security;
alter table brava_news_private.comments enable row level security;
revoke all on all tables in schema brava_news_private from public, anon, authenticated, service_role;

-- This owner-only helper cannot be called from the Data API or by client roles.
-- Email confirmation is checked against Auth, not user-editable metadata.
create function brava_news_private.require_verified_user()
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null
    or coalesce(auth.jwt() ->> 'is_anonymous', 'false') = 'true'
    or not exists (
      select 1 from auth.users
      where id = actor and email_confirmed_at is not null
    )
  then
    raise exception using errcode = '42501', message = 'BRAVA_NEWS_VERIFIED_LOGIN_REQUIRED';
  end if;
  return actor;
end;
$$;

-- IDs are assigned by the news feed. This checks shape, not feed membership.
create function brava_news_private.require_article(p_article_id text)
returns text
language plpgsql
immutable
security invoker
set search_path = ''
as $$
begin
  if p_article_id is null or octet_length(p_article_id) <> 16
    or p_article_id collate "C" ~ '[^0-9a-f]' then
    raise exception using errcode = '22023', message = 'BRAVA_NEWS_INVALID_ARTICLE';
  end if;
  return p_article_id;
end;
$$;

create function brava_news_private.status(p_article_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'like_count', (select count(*) from brava_news_private.likes where article_id = article.id),
    'liked', exists (
      select 1 from brava_news_private.likes where article_id = article.id and user_id = (select auth.uid())
    )
  ) from brava_news_private.require_article(p_article_id) as article(id);
$$;

create function brava_news_private.set_like(p_article_id text, p_liked boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := brava_news_private.require_verified_user();
  article text := brava_news_private.require_article(p_article_id);
begin
  if p_liked is null then
    raise exception using errcode = '22023', message = 'BRAVA_NEWS_INVALID_REACTION';
  end if;

  -- Serialize opposing requests from the same user; repeated requests are idempotent.
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 740138));
  if p_liked then
    if not exists (select 1 from brava_news_private.likes where article_id = article and user_id = actor)
      and (select count(*) from brava_news_private.likes where user_id = actor) >= 300 then
      raise exception using errcode = 'P0001', message = 'BRAVA_NEWS_LIKE_LIMIT';
    end if;
    insert into brava_news_private.likes(article_id, user_id) values (article, actor)
      on conflict (article_id, user_id) do nothing;
  else
    delete from brava_news_private.likes where article_id = article and user_id = actor;
  end if;
  return brava_news_private.status(article);
end;
$$;

create function brava_news_private.approved_comments(p_article_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('id', id, 'body', body, 'created_at', created_at)
      order by created_at desc, id desc), '[]'::jsonb
  )
  from (
    select id, body, created_at from brava_news_private.comments
    where article_id = brava_news_private.require_article(p_article_id) and moderation_state = 'approved'
    order by created_at desc, id desc limit 20
  ) as visible_comments;
$$;

create function brava_news_private.add_comment(p_article_id text, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := brava_news_private.require_verified_user();
  article text := brava_news_private.require_article(p_article_id);
  cleaned text;
  submitted_at timestamptz;
begin
  -- Postgres chars, not encoded bytes. Bound pre-normalization work as well.
  if p_body is null or char_length(p_body) > 2000 then
    raise exception using errcode = '22023', message = 'BRAVA_NEWS_INVALID_COMMENT';
  end if;
  cleaned := regexp_replace(p_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if char_length(cleaned) not between 1 and 500 then
    raise exception using errcode = '22023', message = 'BRAVA_NEWS_INVALID_COMMENT';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(actor::text, 740138));
  submitted_at := clock_timestamp();
  if exists (
      select 1 from brava_news_private.comments
      where user_id = actor and created_at > submitted_at - interval '1 minute'
    ) or (select count(*) from brava_news_private.comments
      where user_id = actor and moderation_state = 'pending') >= 5
  then
    raise exception using errcode = 'P0001', message = 'BRAVA_NEWS_COMMENT_RATE_LIMIT';
  end if;

  insert into brava_news_private.comments(article_id, user_id, body, created_at)
    values (article, actor, cleaned, submitted_at);
end;
$$;

create function brava_news_private.export_own()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null or coalesce(auth.jwt() ->> 'is_anonymous', 'false') = 'true' then
    raise exception using errcode = '42501', message = 'BRAVA_NEWS_LOGIN_REQUIRED';
  end if;
  return jsonb_build_object(
    'likes', coalesce((
      select jsonb_agg(article_id order by article_id) from brava_news_private.likes where user_id = actor
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(
        jsonb_build_object('article_id', article_id, 'id', id, 'body', body, 'status', moderation_state, 'created_at', created_at)
        order by created_at desc, id desc
      ) from brava_news_private.comments where user_id = actor
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on all functions in schema brava_news_private from public, anon, authenticated, service_role;
grant execute on function brava_news_private.status(text),
  brava_news_private.approved_comments(text) to anon, authenticated;
grant execute on function brava_news_private.set_like(text, boolean),
  brava_news_private.add_comment(text, text), brava_news_private.export_own() to authenticated;

-- Public API entry points run as the caller; the small helpers above have a
-- locked search path, no arbitrary target user and live in a non-exposed schema.
create function public.brava_news_status(p_article_id text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select brava_news_private.status(p_article_id); $$;

create function public.brava_news_set_like(p_article_id text, p_liked boolean)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select brava_news_private.set_like(p_article_id, p_liked); $$;

create function public.brava_news_comments(p_article_id text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select brava_news_private.approved_comments(p_article_id); $$;

create function public.brava_news_add_comment(p_article_id text, p_body text)
returns void
language sql
security invoker
set search_path = ''
as $$ select brava_news_private.add_comment(p_article_id, p_body); $$;

create function public.brava_news_export_own()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select brava_news_private.export_own(); $$;

revoke all on function public.brava_news_status(text), public.brava_news_comments(text),
  public.brava_news_set_like(text, boolean), public.brava_news_add_comment(text, text), public.brava_news_export_own()
  from public, anon, authenticated, service_role;
grant execute on function public.brava_news_status(text), public.brava_news_comments(text)
  to anon, authenticated;
grant execute on function public.brava_news_set_like(text, boolean), public.brava_news_add_comment(text, text),
  public.brava_news_export_own() to authenticated;

commit;
