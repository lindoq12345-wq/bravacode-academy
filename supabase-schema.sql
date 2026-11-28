begin;

create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_lessons text[] not null default '{}',
  lesson_drafts jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  check (cardinality(completed_lessons) <= 10000),
  check (jsonb_typeof(lesson_drafts) = 'object' and octet_length(lesson_drafts::text) <= 1048576)
);

alter table public.student_progress add column if not exists revision integer not null default 1;

alter table public.student_progress enable row level security;

revoke all on public.student_progress from anon, authenticated;
grant select, insert, update on public.student_progress to authenticated;

drop policy if exists progress_read_own on public.student_progress;
create policy progress_read_own on public.student_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists progress_insert_own on public.student_progress;
create policy progress_insert_own on public.student_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists progress_update_own on public.student_progress;
create policy progress_update_own on public.student_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;

