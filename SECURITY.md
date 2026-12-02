# Segurança

A revisão de segurança acompanha a versão 0.4.0 da BravaCode Academy.

Use [reporte privado de vulnerabilidades](https://github.com/lindoq12345-wq/bravacode-academy/security/advisories/new) se a opção estiver habilitada. Caso contrário, solicite a um mantenedor um canal privado sem publicar detalhes técnicos na issue. Inclua a versão, o impacto, as condições e evidência mínima, com dados fictícios.

O laboratório executa código no navegador. Ele reduz a ponte Python/JavaScript, usa um Worker dedicado, limita a saída e pode encerrar uma execução. Para aceitar código de terceiros em um ambiente compartilhado, a próxima etapa é separar a origem do runner e validar as restrições em mais navegadores. Consulte ARCHITECTURE.md.

A migração `supabase/migrations/20261201120000_saas_foundation.sql` habilita RLS nas tabelas de perfil, catálogo, matrícula, progresso, certificados, trilhas, conquistas, cursos externos e doações. Matrículas e progresso são vinculados à identidade autenticada; publicação e gravação administrativa exigem `profiles.role = 'admin'`. O papel inicial é sempre `student`, e operações do cliente não podem alterar a coluna `role`.

O endpoint `api/supabase-config.js` retorna somente `SUPABASE_URL`, uma chave `sb_publishable_` validada e flags de OAuth. Não configure chaves `service_role` ou outras credenciais secretas no frontend nem nas variáveis públicas. Funções de exportação e exclusão derivam o usuário de `auth.uid()` e não aceitam um ID arbitrário.

O MCP do Supabase configurado em `.vscode/mcp.json` está limitado ao projeto e em modo somente leitura, com os grupos database e docs. Não remova `read_only=true` nem amplie os grupos sem autorização explícita; o arquivo é excluído do deploy Vercel.

Antes de habilitar o cadastro público ou promover um Preview: aplique a migração em um projeto de teste, teste isolamento RLS com duas contas e uma conta administradora, configure SMTP e callbacks OAuth, revise quotas/termos do plano Vercel e faça uma revisão LGPD de retenção e atendimento. Esses testes de integração ainda dependem de um projeto Supabase e credenciais de teste autorizadas.
