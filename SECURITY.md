# Segurança

A revisão de segurança acompanha a versão 0.4.0 da BravaCode Academy.

Use [reporte privado de vulnerabilidades](https://github.com/lindoq12345-wq/bravacode-academy/security/advisories/new) se a opção estiver habilitada. Caso contrário, solicite a um mantenedor um canal privado sem publicar detalhes técnicos na issue. Inclua a versão, o impacto, as condições e evidência mínima, com dados fictícios.

O laboratório executa código no navegador. Ele reduz a ponte Python/JavaScript, usa um Worker dedicado, limita a saída e pode encerrar uma execução. Para aceitar código de terceiros em um ambiente compartilhado, a próxima etapa é separar a origem do runner e validar as restrições em mais navegadores. Consulte ARCHITECTURE.md.
