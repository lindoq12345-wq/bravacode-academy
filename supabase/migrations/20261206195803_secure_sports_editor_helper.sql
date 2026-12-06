create schema if not exists sports_private;
revoke all on schema sports_private from public, anon;
grant usage on schema sports_private to authenticated;

create or replace function sports_private.is_sports_editor()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.sports_live_editors as editor
    where editor.user_id = (select auth.uid())
  );
$$;
revoke all on function sports_private.is_sports_editor() from public, anon;
grant execute on function sports_private.is_sports_editor() to authenticated;

drop policy "Sports editors can read all sports matches" on public.sports_matches;
drop policy "Sports editors can add sports matches" on public.sports_matches;
drop policy "Sports editors can update sports matches" on public.sports_matches;
drop policy "Sports editors can delete sports matches" on public.sports_matches;
create policy "Sports editors can read all sports matches"
  on public.sports_matches for select to authenticated
  using ((select sports_private.is_sports_editor()));
create policy "Sports editors can add sports matches"
  on public.sports_matches for insert to authenticated
  with check ((select sports_private.is_sports_editor()) and created_by = (select auth.uid()));
create policy "Sports editors can update sports matches"
  on public.sports_matches for update to authenticated
  using ((select sports_private.is_sports_editor()))
  with check ((select sports_private.is_sports_editor()));
create policy "Sports editors can delete sports matches"
  on public.sports_matches for delete to authenticated
  using ((select sports_private.is_sports_editor()));

drop policy "Sports editors can read all live updates" on public.sports_live_updates;
drop policy "Sports editors can add live updates" on public.sports_live_updates;
drop policy "Sports editors can update live updates" on public.sports_live_updates;
drop policy "Sports editors can delete live updates" on public.sports_live_updates;
create policy "Sports editors can read all live updates"
  on public.sports_live_updates for select to authenticated
  using ((select sports_private.is_sports_editor()));
create policy "Sports editors can add live updates"
  on public.sports_live_updates for insert to authenticated
  with check ((select sports_private.is_sports_editor()) and created_by = (select auth.uid()));
create policy "Sports editors can update live updates"
  on public.sports_live_updates for update to authenticated
  using ((select sports_private.is_sports_editor()))
  with check ((select sports_private.is_sports_editor()));
create policy "Sports editors can delete live updates"
  on public.sports_live_updates for delete to authenticated
  using ((select sports_private.is_sports_editor()));

drop function public.is_sports_editor();

