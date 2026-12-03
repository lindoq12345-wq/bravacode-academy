-- Testes com PostgreSQL, identidades sintéticas e rollback final.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000201', 'engagement1@example.invalid', now()),
  ('00000000-0000-4000-8000-000000000202', 'engagement2@example.invalid', now()),
  ('00000000-0000-4000-8000-000000000203', 'engagement3@example.invalid', null);

set local role anon;
do $$
begin
  if public.brava_news_status('0123456789abcdef') <> '{"like_count":0,"liked":false}'::jsonb
    or public.brava_news_comments('0123456789abcdef') <> '[]'::jsonb then
    raise exception 'Visitantes não receberam o estado público esperado';
  end if;
  begin
    perform public.brava_news_status('0123456789ABCDEF');
    raise exception 'Identificador maiúsculo aceito';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.brava_news_comments(null);
    raise exception 'Identificador nulo aceito';
  exception when invalid_parameter_value then null;
  end;
  if has_function_privilege('anon', 'public.brava_news_set_like(text, boolean)', 'EXECUTE')
    or has_function_privilege('anon', 'public.brava_news_add_comment(text, text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.brava_news_export_own()', 'EXECUTE')
    or has_table_privilege('anon','brava_news_private.comments','SELECT') then
    raise exception 'Visitante recebeu permissões privadas';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000201', true);
select set_config('request.jwt.claims', '{"is_anonymous":false}', true);
do $$
begin
  if has_table_privilege('authenticated', 'brava_news_private.comments', 'UPDATE')
    or has_table_privilege('authenticated', 'brava_news_private.comments', 'SELECT')
    or has_table_privilege('authenticated', 'brava_news_private.comments', 'INSERT')
    or has_table_privilege('authenticated', 'brava_news_private.likes', 'INSERT')
    or has_table_privilege('authenticated', 'brava_news_private.likes', 'SELECT') then
    raise exception 'Alunos receberam privilégios diretos nas tabelas privadas';
  end if;
  if public.brava_news_set_like('0123456789abcdef', true) <> '{"like_count":1,"liked":true}'::jsonb
    or public.brava_news_set_like('0123456789abcdef', true) <> '{"like_count":1,"liked":true}'::jsonb then
    raise exception 'Curtida não foi registrada uma única vez';
  end if;
  if public.brava_news_status('fedcba9876543210') <> '{"like_count":0,"liked":false}'::jsonb
    or public.brava_news_set_like('fedcba9876543210', true) <> '{"like_count":1,"liked":true}'::jsonb
    or public.brava_news_status('0123456789abcdef') <> '{"like_count":1,"liked":true}'::jsonb then
    raise exception 'Curtida não ficou isolada por artigo';
  end if;
  if (public.brava_news_export_own() -> 'likes') is distinct from
    jsonb_build_array('0123456789abcdef', 'fedcba9876543210') then
    raise exception 'Exportação não listou os dois artigos curtidos';
  end if;
  if public.brava_news_set_like('fedcba9876543210', false) <> '{"like_count":0,"liked":false}'::jsonb
    or public.brava_news_status('0123456789abcdef') <> '{"like_count":1,"liked":true}'::jsonb then
    raise exception 'Descurtir alterou curtida em outro artigo';
  end if;
  begin
    perform public.brava_news_add_comment('0123456789abcdef', E'\t\n ');
    raise exception 'Comentário em branco aceito';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.brava_news_add_comment('0123456789abcdef', repeat('a',501));
    raise exception 'Comentário acima de 500 caracteres aceito';
  exception when invalid_parameter_value then null;
  end;
  perform public.brava_news_add_comment('0123456789abcdef', E' \tMeu primeiro comentário. \t');
  if public.brava_news_comments('0123456789abcdef') <> '[]'::jsonb then
    raise exception 'Um comentário não moderado ficou visível';
  end if;
  if (public.brava_news_export_own() -> 'comments' -> 0 ->> 'status') is distinct from 'pending'
    or (public.brava_news_export_own() -> 'comments' -> 0 ->> 'body') is distinct from 'Meu primeiro comentário.'
    or (public.brava_news_export_own() -> 'likes') is distinct from jsonb_build_array('0123456789abcdef') then
    raise exception 'Exportação própria não incluiu curtida e comentário pendente corretamente';
  end if;
  begin
    perform public.brava_news_add_comment('fedcba9876543210', 'Comentário rápido demais.');
    raise exception using errcode = 'XX000', message = 'Limite de frequência não aplicado';
  exception when raise_exception then
    if sqlerrm <> 'BRAVA_NEWS_COMMENT_RATE_LIMIT' then raise; end if;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000202', true);
do $$
begin
  if public.brava_news_status('0123456789abcdef') <> '{"like_count":1,"liked":false}'::jsonb
    or public.brava_news_export_own() <> '{"likes":[],"comments":[]}'::jsonb then
    raise exception 'Um aluno viu a identidade ou a exportação de outro';
  end if;
  if public.brava_news_set_like('0123456789abcdef', true) <> '{"like_count":2,"liked":true}'::jsonb
    or public.brava_news_set_like('0123456789abcdef', false) <> '{"like_count":1,"liked":false}'::jsonb then
    raise exception 'Alunos distintos não conseguem curtir e desfazer corretamente';
  end if;
  perform public.brava_news_add_comment('0123456789abcdef', repeat('á',500));
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000203', true);
do $$
begin
  begin
    perform public.brava_news_set_like('0123456789abcdef', true);
    raise exception 'Conta com e-mail não confirmado conseguiu curtir';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.brava_news_add_comment('0123456789abcdef', 'Não verificado.');
    raise exception 'Conta com e-mail não confirmado conseguiu comentar';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000201', true);
select set_config('request.jwt.claims', '{"is_anonymous":true}', true);
do $$
begin
  begin
    perform public.brava_news_set_like('0123456789abcdef', false);
    raise exception 'Sessão anônima conseguiu alterar curtida';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.brava_news_export_own();
    raise exception 'Sessão anônima conseguiu acessar a exportação';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
-- Mesmo Admin cadastrado pelo aplicativo não pode alterar a fila via Data API.
-- Apenas a conexão administrativa do banco pode moderar.
update brava_news_private.comments set moderation_state = 'approved'
  where user_id = '00000000-0000-4000-8000-000000000201';
update brava_news_private.comments set moderation_state = 'rejected'
  where user_id = '00000000-0000-4000-8000-000000000202';

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000202', true);
select set_config('request.jwt.claims', '{"is_anonymous":false}', true);
do $$
declare
  published jsonb := public.brava_news_comments('0123456789abcdef');
  own jsonb := public.brava_news_export_own();
begin
  if jsonb_array_length(published) <> 1
    or (published -> 0 ->> 'body') is distinct from 'Meu primeiro comentário.'
    or (published -> 0) ? 'user_id'
    or (published -> 0) ? 'email'
    or (published -> 0) ? 'status'
    or public.brava_news_comments('fedcba9876543210') <> '[]'::jsonb
    or (own -> 'comments' -> 0 ->> 'article_id') is distinct from '0123456789abcdef'
    or (own -> 'comments' -> 0 ->> 'status') is distinct from 'rejected' then
    raise exception 'A aprovação, projeção pública ou exportação de status está incorreta';
  end if;
end;
$$;

reset role;
insert into brava_news_private.comments (article_id, user_id, body, created_at, moderation_state)
select '0123456789abcdef', '00000000-0000-4000-8000-000000000202', 'Aprovado ' || n,
    now() + make_interval(secs => n), 'approved'
from generate_series(1, 22) as g(n);
insert into brava_news_private.comments (article_id, user_id, body, created_at)
select '0123456789abcdef', '00000000-0000-4000-8000-000000000202', 'Pendente ' || n, now() - interval '5 minutes'
from generate_series(1, 5) as g(n);
update brava_news_private.comments set created_at = now() - interval '2 minutes'
  where user_id = '00000000-0000-4000-8000-000000000202';
set local role authenticated;
do $$
begin
  if jsonb_array_length(public.brava_news_comments('0123456789abcdef')) <> 20 then
    raise exception 'A lista de comentários públicos não limita a 20';
  end if;
  begin
    perform public.brava_news_add_comment('fedcba9876543210', 'Mais um pendente.');
    raise exception using errcode = 'XX000', message = 'Limite da fila pendente não aplicado';
  exception when raise_exception then
    if sqlerrm <> 'BRAVA_NEWS_COMMENT_RATE_LIMIT' then raise; end if;
  end;
end;
$$;

reset role;
insert into brava_news_private.likes (article_id, user_id)
select lpad(to_hex(n), 16, '0'), '00000000-0000-4000-8000-000000000201'
from generate_series(1, 299) as g(n);
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000201', true);
do $$
begin
  if public.brava_news_set_like('0123456789abcdef', true) <> '{"like_count":1,"liked":true}'::jsonb then
    raise exception 'Uma curtida existente não foi idempotente no limite';
  end if;
  begin
    perform public.brava_news_set_like('fedcba9876543210', true);
    raise exception using errcode = 'XX000', message = 'Limite de curtidas entre artigos não aplicado';
  exception when raise_exception then
    if sqlerrm <> 'BRAVA_NEWS_LIKE_LIMIT' then raise; end if;
  end;
end;
$$;
select public.delete_my_account();
reset role;
do $$
begin
  if exists (select 1 from brava_news_private.likes where user_id = '00000000-0000-4000-8000-000000000201')
    or exists (select 1 from brava_news_private.comments where user_id = '00000000-0000-4000-8000-000000000201') then
    raise exception 'Excluir conta não apagou curtida/comentários';
  end if;
end;
$$;

rollback;
