# Roteiro

## Disponível localmente na revisão de 0.4.0

- Currículo de 480h planejadas, 12 módulos, 40 aulas Python e 55 unidades complementares.
- Laboratório Pyodide com verificações de valores e funções, editor CodeMirror, rascunhos e terminal com entrada durante a execução em origens compatíveis.
- As 40 aulas de Python têm código inicial por completar e 140 casos de verificação. A trilha inclui cinco projetos obrigatórios e um exame.
- Temas claro e escuro, navegação por teclado, catálogo responsivo e PWA instalável em navegadores compatíveis.
- Certificado local por curso e pela formação, com impressão pelo navegador.
- Material de revisão de autoria própria, documentação de contribuição, licenças por tipo de conteúdo e configuração de CI.

## Auditoria e primeira etapa — novembro de 2026

- Stack atual: HTML, CSS e módulos JavaScript nativos. Node.js serve os arquivos no desenvolvimento, Python valida o currículo e o Worker com Pyodide executa o código do aluno no navegador. GitHub Actions roda as suítes JavaScript e Python. O site estático usa Vercel.
- MCP do Supabase configurado para este projeto no VS Code em `.vscode/mcp.json`, com escopo de projeto e acesso somente leitura. Essa conexão auxilia o agente no desenvolvimento, mas não ativa o login nem a sincronização Supabase da aplicação.
- Na validação da publicação em 1º de dezembro de 2026, a página principal da Vercel carregou, mas `/api/supabase-config` respondeu 404. O `main` consultado no GitHub não contém `api/supabase-config.js`, embora essa rota exista no workspace local; portanto, a versão publicada ainda não inclui essa parte da integração.
- A rota do projeto final agora oferece três testes de aceitação com uma ficha de curso e orientação por campo. Nas 55 unidades complementares foram verificados a correção da prática, o feedback do questionário, os pré-requisitos de avanço e o progresso após recarregar.
- O certificado atual é um comprovante local imprimível. Para emitir um certificado verificável, primeiro será preciso registrar a conclusão em um serviço confiável.
- A página de apoio apresenta contribuições voluntárias sugeridas via Pix. Não há checkout ou pagamentos de certificados, Premium ou certificação conveniada; parceria acadêmica e validação pública precisam de backend e acordos formais.
- O modo local usa o armazenamento do navegador. A sincronização entre dispositivos depende de um projeto Supabase ativo, de e-mail confirmado e das políticas de acesso publicadas. O Pix pode receber configuração local.

## Próximas etapas priorizadas

1. **Publicar e ativar a integração Supabase.** Primeiro publicar a rota `api/supabase-config.js` que já existe no workspace; depois aplicar a migração no projeto real, configurar URL e chave pública nos ambientes, testar cadastro, confirmação, recuperação e sincronização em duas sessões, e documentar retenção e ciclo de vida dos dados. O MCP do VS Code não substitui essa configuração. Não configurar chaves secretas no navegador.
2. **Completar a integração dos dados da plataforma.** Usar os modelos normalizados já preparados para histórico, avaliações e entregas; definir consentimento e retenção antes de sincronizar esses dados. Adicionar perfil e portfólio como recursos opcionais.
3. **Proteger operações administrativas.** Implementar edição administrativa somente após definir autorização por papel, trilha de auditoria, retenção, privacidade e limites de uso.
4. **Emitir certificados verificáveis.** Criar emissão confiável no backend, com verificação pública por identificador revogável; o comprovante local atual continua sem verificação.
5. **Melhorar acompanhamento e prática dos alunos.** Adicionar favoritos, histórico associado à conta, desafios diários originais, preparação para entrevistas, algoritmos e estruturas de dados; definir regras transparentes antes de introduzir XP, níveis e conquistas.
6. **Expandir o currículo e os materiais.** Planejar trilhas de lógica, HTML/CSS, JavaScript/TypeScript, React/Next.js, SQL, back-end/APIs, engenharia de software e full-stack; depois trilhas separadas de Java/C#, mobile, Git/Linux, Docker/DevOps, cibersegurança, IA/ML e idiomas. Ampliar oficinas executáveis e guias de FastAPI, Docker, Ollama, LangGraph, Langflow, Flowise, n8n, Dify e Node-RED. Publicar apostilas, e-books e videoaulas somente quando prontos.
7. **Preparar comunidade e divulgação.** Planejar fórum, revisão de traduções e reconhecimento de colaboradores. Anunciar o projeto apenas após aprovação do texto e dos materiais públicos.
8. **Avaliar um tutor opcional com Ollama.** Antes de implementar, definir critérios de qualidade, privacidade e confirmação explícita para qualquer envio de código ou histórico.
