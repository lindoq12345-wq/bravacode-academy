-- Executado contra o Supabase descartável criado a partir das migrações.
begin;

do $$
declare
  missing text;
begin
  select string_agg(required.name, ', ' order by required.name) into missing
  from unnest(array[
    'profiles', 'courses', 'modules', 'lessons', 'enrollments', 'progress',
    'certificates', 'external_courses', 'learning_paths', 'learning_path_courses',
    'achievements', 'student_achievements', 'donations', 'student_progress'
  ]) as required(name)
  where not exists (
    select 1 from pg_class
    where oid = to_regclass('public.' || required.name)
      and relkind = 'r' and relrowsecurity
  );
  if missing is not null then
    raise exception 'Tabelas ausentes ou sem RLS: %', missing;
  end if;
  if not exists (select 1 from storage.buckets where id = 'avatars' and not public) then
    raise exception 'Bucket privado de avatares ausente';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE') then
    raise exception 'O aluno pode alterar a coluna role';
  end if;
  if has_table_privilege('anon', 'public.student_progress', 'SELECT') then
    raise exception 'Leitura anônima do progresso habilitada';
  end if;
end;
$$;

-- As identidades sintéticas e as gravações só existem nesta transação.
insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000102');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
insert into public.student_progress (user_id, completed_lessons)
values (auth.uid(), array['aula-teste']);

do $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'student') then
    raise exception 'Perfil de aluno ausente após cadastro';
  end if;
  if not exists (select 1 from public.student_progress where user_id = auth.uid() and revision = 1) then
    raise exception 'O aluno não conseguiu salvar e ler seu progresso';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
do $$
begin
  if exists (select 1 from public.student_progress) then
    raise exception 'O progresso de um aluno ficou visível ao outro';
  end if;
  update public.student_progress set revision = 2
    where user_id = '00000000-0000-4000-8000-000000000101';
  if found then
    raise exception 'Um aluno alterou o progresso de outro';
  end if;
end;
$$;

rollback;

-- Aplica os testes das interações por notícia no mesmo banco descartável.
\ir news-engagement-db.sql
