create table if not exists public.sports_live_editors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.sports_live_editors enable row level security;
grant select on public.sports_live_editors to authenticated;
create policy "Sports editors can read their own access"
  on public.sports_live_editors for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_sports_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sports_live_editors as editor
    where editor.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_sports_editor() from public;
grant execute on function public.is_sports_editor() to anon, authenticated;

create table if not exists public.sports_matches (
  id uuid primary key default gen_random_uuid(),
  sport text not null check (length(btrim(sport)) between 1 and 40),
  competition text not null check (length(btrim(competition)) between 1 and 120),
  home_team text not null check (length(btrim(home_team)) between 1 and 80),
  away_team text not null check (length(btrim(away_team)) between 1 and 80),
  home_score integer not null default 0 check (home_score between 0 and 99),
  away_score integer not null default 0 check (away_score between 0 and 99),
  starts_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished')),
  is_published boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sports_matches_schedule_idx
  on public.sports_matches (starts_at) where status = 'scheduled' and is_published;
create index if not exists sports_matches_live_idx
  on public.sports_matches (starts_at) where status = 'live' and is_published;

alter table public.sports_matches enable row level security;
grant select on public.sports_matches to anon, authenticated;
grant insert, update, delete on public.sports_matches to authenticated;
create policy "Public can read published sports matches"
  on public.sports_matches for select to anon, authenticated
  using (is_published);
create policy "Sports editors can read all sports matches"
  on public.sports_matches for select to authenticated
  using ((select public.is_sports_editor()));
create policy "Sports editors can add sports matches"
  on public.sports_matches for insert to authenticated
  with check ((select public.is_sports_editor()) and created_by = (select auth.uid()));
create policy "Sports editors can update sports matches"
  on public.sports_matches for update to authenticated
  using ((select public.is_sports_editor()))
  with check ((select public.is_sports_editor()));
create policy "Sports editors can delete sports matches"
  on public.sports_matches for delete to authenticated
  using ((select public.is_sports_editor()));

create table if not exists public.sports_live_updates (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.sports_matches (id) on delete cascade,
  kind text not null default 'commentary' check (kind in ('commentary', 'score', 'card', 'substitution', 'status')),
  minute text not null check (length(btrim(minute)) between 1 and 24),
  body text not null check (length(btrim(body)) between 1 and 500),
  is_published boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
create index if not exists sports_live_updates_match_time_idx
  on public.sports_live_updates (match_id, created_at desc);

alter table public.sports_live_updates enable row level security;
grant select on public.sports_live_updates to anon, authenticated;
grant insert, update, delete on public.sports_live_updates to authenticated;
create policy "Public can read updates for published matches"
  on public.sports_live_updates for select to anon, authenticated
  using (
    is_published
    and exists (
      select 1 from public.sports_matches as match
      where match.id = sports_live_updates.match_id and match.is_published
    )
  );
create policy "Sports editors can read all live updates"
  on public.sports_live_updates for select to authenticated
  using ((select public.is_sports_editor()));
create policy "Sports editors can add live updates"
  on public.sports_live_updates for insert to authenticated
  with check ((select public.is_sports_editor()) and created_by = (select auth.uid()));
create policy "Sports editors can update live updates"
  on public.sports_live_updates for update to authenticated
  using ((select public.is_sports_editor()))
  with check ((select public.is_sports_editor()));
create policy "Sports editors can delete live updates"
  on public.sports_live_updates for delete to authenticated
  using ((select public.is_sports_editor()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sports_matches'
  ) then
    alter publication supabase_realtime add table public.sports_matches;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sports_live_updates'
  ) then
    alter publication supabase_realtime add table public.sports_live_updates;
  end if;
end;
$$;

