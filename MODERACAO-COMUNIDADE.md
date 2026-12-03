# Moderação de comentários no Radar

Os comentários submetidos por uma conta confirmada não aparecem imediatamente. A página pública lê somente os últimos 20 comentários aprovados de cada notícia, com texto e data. Curtir, retirar a curtida e baixar o próprio histórico de interações não requerem acesso administrativo. Compartilhar abre a notícia específica e é independente do Supabase.

## Revisar os comentários

Na versão inicial, só o responsável autorizado pelo banco faz essa revisão, em um ambiente identificado e pelo editor SQL do Supabase. Não conceda acesso ao esquema privado para criar uma interface improvisada. Revise o texto antes de aprovar: spam, assédio, divulgação de dados pessoais ou credenciais não devem ser publicados. Não divulgue o conteúdo pendente fora do fluxo de moderação.

Para localizar a fila, sem consultar dados de conta:

```sql
select id, article_id, body, created_at
from brava_news_private.comments
where moderation_state = 'pending'
order by created_at, id
limit 50;
```

Após revisar, decida sobre um único comentário. Antes de aprovar, confira se o `article_id` corresponde a uma matéria editorial publicada no Radar. O banco valida o formato desse código, mas não mantém uma cópia do catálogo editorial. Para rejeitar, use `rejected` em vez de `approved`.

```sql
update brava_news_private.comments
set moderation_state = 'approved'
where id = '00000000-0000-0000-0000-000000000000'
  and moderation_state = 'pending'
returning id;
```

Se um comentário aprovado precisar sair do ar, confirme seu ID e passe seu estado de `approved` para `rejected`; ele deixará de ser retornado no próximo carregamento. Defina também um prazo de retenção para comentários rejeitados ou nunca revisados antes de abrir a fila ao público.

## Ativação e verificações

1. Obtenha autorização específica para push, migração e deploy. Não aplique alterações no banco de produção durante a preparação.
2. Em ambiente descartável ou de homologação, aplique primeiro a migração e use contas fictícias para conferir curtida e remoção, comentário pendente, aprovação e consulta sem login. Faça isso em duas matérias para conferir que os dados não se misturam. Confira exportação e exclusão na conta usada no teste.
3. Só após os testes de código, navegador e banco, aplique a migração no projeto correto e publique a interface. A função de compartilhamento deve continuar disponível se o banco falhar; o site não deve inventar contagens ou comentários.
4. Se for necessário voltar atrás, restaure a versão anterior da interface sem apagar registros do banco. Qualquer remoção de dados ou da estrutura precisa de uma decisão separada.
