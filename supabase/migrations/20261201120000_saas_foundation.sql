begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  avatar_path text,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (avatar_path is null or split_part(avatar_path, '/', 1) = id::text)
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text;
begin
  requested_name := nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 120), '');
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      requested_name,
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Aluno'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

insert into public.profiles (id, display_name)
select
  users.id,
  coalesce(
    nullif(left(btrim(users.raw_user_meta_data ->> 'name'), 120), ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    'Aluno'
  )
from auth.users as users
on conflict (id) do nothing;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  category text not null check (char_length(category) between 1 and 120),
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced', 'all')),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  position integer not null check (position > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, position),
  unique (id, course_id)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null,
  module_id uuid not null,
  slug text not null,
  title text not null check (char_length(title) between 1 and 200),
  content_md text not null default '',
  position integer not null check (position > 0),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, slug),
  unique (module_id, position),
  unique (id, course_id),
  foreign key (module_id, course_id)
    references public.modules(id, course_id) on delete cascade
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id),
  unique (id, user_id, course_id),
  check ((status = 'completed') = (completed_at is not null))
);

create index if not exists enrollments_course_idx
  on public.enrollments (course_id, enrolled_at desc);

create table if not exists public.progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null,
  lesson_id uuid not null,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id),
  foreign key (user_id, course_id)
    references public.enrollments(user_id, course_id) on delete cascade,
  foreign key (lesson_id, course_id)
    references public.lessons(id, course_id) on delete cascade,
  check ((completed_at is null) or progress_percent = 100)
);

create index if not exists progress_user_updated_idx
  on public.progress (user_id, updated_at desc);
create index if not exists lessons_published_order_idx
  on public.lessons (course_id, module_id, position)
  where is_published;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  enrollment_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  issuer_name text not null default 'BravaCode Academy',
  verification_code text not null unique,
  is_external boolean not null default false,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  foreign key (enrollment_id, user_id, course_id)
    references public.enrollments(id, user_id, course_id) on delete cascade
);

create index if not exists certificates_user_issued_idx
  on public.certificates (user_id, issued_at desc);

create table if not exists public.external_courses (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('Anthropic', 'OpenAI', 'Google', 'IBM')),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  official_url text not null check (official_url ~ '^https://'),
  is_free boolean not null default false,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  certificate_available boolean not null default false,
  certificate_issuer text,
  is_official_source_verified boolean not null default false,
  source_verified_at date,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not certificate_available or nullif(btrim(certificate_issuer), '') is not null),
  check (
    not is_published
    or (is_official_source_verified and source_verified_at is not null)
  )
);

create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_path_courses (
  learning_path_id uuid not null references public.learning_paths(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  position integer not null check (position > 0),
  primary key (learning_path_id, course_id),
  unique (learning_path_id, position)
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  criteria jsonb not null default '{}'::jsonb check (jsonb_typeof(criteria) = 'object'),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  awarded_by uuid references public.profiles(id) on delete set null,
  primary key (user_id, achievement_id)
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'BRL' check (currency = 'BRL'),
  recorded_at timestamptz not null default now(),
  note text not null default '' check (char_length(note) <= 500)
);

create index if not exists donations_recorded_idx on public.donations (recorded_at desc);

create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_lessons text[] not null default '{}',
  lesson_drafts jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  check (cardinality(completed_lessons) <= 10000),
  check (jsonb_typeof(lesson_drafts) = 'object' and octet_length(lesson_drafts::text) <= 1048576)
);

alter table public.student_progress
  add column if not exists revision integer not null default 1;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.progress enable row level security;
alter table public.certificates enable row level security;
alter table public.external_courses enable row level security;
alter table public.learning_paths enable row level security;
alter table public.learning_path_courses enable row level security;
alter table public.achievements enable row level security;
alter table public.student_achievements enable row level security;
alter table public.donations enable row level security;
alter table public.student_progress enable row level security;

revoke all on public.profiles, public.courses, public.modules, public.lessons,
  public.enrollments, public.progress, public.certificates, public.external_courses,
  public.learning_paths, public.learning_path_courses, public.achievements,
  public.student_achievements, public.donations, public.student_progress
  from anon, authenticated;

grant select on public.courses, public.modules, public.lessons,
  public.external_courses, public.learning_paths, public.learning_path_courses,
  public.achievements to anon, authenticated;
grant insert, update, delete on public.courses, public.modules, public.lessons,
  public.external_courses, public.learning_paths, public.learning_path_courses,
  public.achievements to authenticated;

grant select, update (display_name, avatar_path) on public.profiles to authenticated;
grant select, insert, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.progress to authenticated;
grant select, insert, update, delete on public.certificates to authenticated;
grant select, insert, update, delete on public.student_achievements to authenticated;
grant select on public.donations to authenticated;
grant select, insert, update on public.student_progress to authenticated;

drop policy if exists profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists courses_read_published on public.courses;
create policy courses_read_published on public.courses
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists courses_admin_manage on public.courses;
create policy courses_admin_manage on public.courses
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists modules_read_published on public.modules;
create policy modules_read_published on public.modules
  for select to anon, authenticated
  using (
    (is_published and exists (
      select 1 from public.courses
      where courses.id = modules.course_id and courses.is_published
    ))
    or (select public.is_admin())
  );

drop policy if exists modules_admin_manage on public.modules;
create policy modules_admin_manage on public.modules
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists lessons_read_published on public.lessons;
create policy lessons_read_published on public.lessons
  for select to anon, authenticated
  using (
    (is_published and exists (
      select 1
      from public.modules
      join public.courses on courses.id = modules.course_id
      where modules.id = lessons.module_id
        and modules.is_published
        and courses.is_published
    ))
    or (select public.is_admin())
  );

drop policy if exists lessons_admin_manage on public.lessons;
create policy lessons_admin_manage on public.lessons
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists enrollments_read_own_or_admin on public.enrollments;
create policy enrollments_read_own_or_admin on public.enrollments
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists enrollments_insert_own on public.enrollments;
create policy enrollments_insert_own on public.enrollments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'active'
    and exists (
      select 1 from public.courses
      where courses.id = enrollments.course_id and courses.is_published
    )
  );

drop policy if exists enrollments_delete_own_or_admin on public.enrollments;
create policy enrollments_delete_own_or_admin on public.enrollments
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists progress_read_own_or_admin on public.progress;
create policy progress_read_own_or_admin on public.progress
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists progress_insert_own on public.progress;
create policy progress_insert_own on public.progress
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.enrollments
      where enrollments.user_id = progress.user_id
        and enrollments.course_id = progress.course_id
        and enrollments.status = 'active'
    )
  );

drop policy if exists progress_update_own on public.progress;
create policy progress_update_own on public.progress
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.enrollments
      where enrollments.user_id = progress.user_id
        and enrollments.course_id = progress.course_id
        and enrollments.status = 'active'
    )
  );

drop policy if exists progress_delete_own_or_admin on public.progress;
create policy progress_delete_own_or_admin on public.progress
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists certificates_read_own_or_admin on public.certificates;
create policy certificates_read_own_or_admin on public.certificates
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists certificates_admin_manage on public.certificates;
create policy certificates_admin_manage on public.certificates
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists external_courses_read_published on public.external_courses;
create policy external_courses_read_published on public.external_courses
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists external_courses_admin_manage on public.external_courses;
create policy external_courses_admin_manage on public.external_courses
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_paths_read_published on public.learning_paths;
create policy learning_paths_read_published on public.learning_paths
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists learning_paths_admin_manage on public.learning_paths;
create policy learning_paths_admin_manage on public.learning_paths
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_path_courses_read_published on public.learning_path_courses;
create policy learning_path_courses_read_published on public.learning_path_courses
  for select to anon, authenticated
  using (
    exists (
      select 1
      from public.learning_paths
      join public.courses on courses.id = learning_path_courses.course_id
      where learning_paths.id = learning_path_courses.learning_path_id
        and learning_paths.is_published
        and courses.is_published
    )
    or (select public.is_admin())
  );

drop policy if exists learning_path_courses_admin_manage on public.learning_path_courses;
create policy learning_path_courses_admin_manage on public.learning_path_courses
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists achievements_read_active on public.achievements;
create policy achievements_read_active on public.achievements
  for select to anon, authenticated
  using (is_active or (select public.is_admin()));

drop policy if exists achievements_admin_manage on public.achievements;
create policy achievements_admin_manage on public.achievements
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists student_achievements_read_own_or_admin on public.student_achievements;
create policy student_achievements_read_own_or_admin on public.student_achievements
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists student_achievements_admin_manage on public.student_achievements;
create policy student_achievements_admin_manage on public.student_achievements
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists donations_read_own_or_admin on public.donations;
create policy donations_read_own_or_admin on public.donations
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists donations_admin_manage on public.donations;
create policy donations_admin_manage on public.donations
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists progress_legacy_read_own on public.student_progress;
create policy progress_legacy_read_own on public.student_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists progress_legacy_insert_own on public.student_progress;
create policy progress_legacy_insert_own on public.student_progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists progress_legacy_update_own on public.student_progress;
create policy progress_legacy_update_own on public.student_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_read_own on storage.objects;
create policy avatars_read_own on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Autenticação necessária' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'exported_at', now(),
    'profile', (
      select to_jsonb(profiles)
      from public.profiles
      where profiles.id = current_user_id
    ),
    'student_progress', (
      select to_jsonb(student_progress)
      from public.student_progress
      where student_progress.user_id = current_user_id
    ),
    'email', (
      select users.email
      from auth.users as users
      where users.id = current_user_id
    ),
    'enrollments', coalesce((
      select jsonb_agg(to_jsonb(enrollments) order by enrollments.enrolled_at)
      from public.enrollments
      where enrollments.user_id = current_user_id
    ), '[]'::jsonb),
    'progress', coalesce((
      select jsonb_agg(to_jsonb(progress) order by progress.updated_at)
      from public.progress
      where progress.user_id = current_user_id
    ), '[]'::jsonb),
    'certificates', coalesce((
      select jsonb_agg(to_jsonb(certificates) order by certificates.issued_at)
      from public.certificates
      where certificates.user_id = current_user_id
    ), '[]'::jsonb),
    'achievements', coalesce((
      select jsonb_agg(to_jsonb(student_achievements) order by student_achievements.awarded_at)
      from public.student_achievements
      where student_achievements.user_id = current_user_id
    ), '[]'::jsonb),
    'donations', coalesce((
      select jsonb_agg(to_jsonb(donations) order by donations.recorded_at)
      from public.donations
      where donations.user_id = current_user_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.export_my_data() from public;
grant execute on function public.export_my_data() to authenticated;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Autenticação necessária' using errcode = '28000';
  end if;

  delete from auth.users where id = current_user_id;
  if not found then
    raise exception 'Conta não encontrada' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

commit;
