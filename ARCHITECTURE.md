# Arquitetura

## Interface e conteúdo

O site é estático e usa módulos JavaScript nativos. index.html carrega o roteador por hash de app.js. data.js mantém as 40 aulas Python e os IDs de progresso. courses.js contém as unidades complementares e practice-labs.js tem atividades avaliadas por practice-logic.js. Cada módulo mantém dados separados da apresentação.

## Laboratório

python-lab.js coordena o editor, o terminal e o fluxo de execução. O Worker carrega Pyodide sob demanda e cria um namespace Python a cada execução. python-criteria.js combina testes que conferem o comportamento e critérios de saída. O Worker retorna os resultados de cada teste. Os resultados são descartados se o rascunho mudar durante a execução.

Com COOP e COEP, o terminal responde a input() com memória compartilhada e o Worker pode aguardar cada resposta. Sem esses cabeçalhos, o aluno fornece respostas antes da execução. A aplicação interrompe programas demorados, limita a saída e encerra o Worker ao sair da aula. O servidor local e a configuração Vercel incluem uma política de conteúdo específica para a resposta do Worker. Pyodide e CodeMirror usam versões fixadas via CDN. A execução continua dependente do navegador e da integridade dessas dependências.

## Estado e serviços

Os identificadores, as chaves de armazenamento e o formato dos rascunhos são mantidos. O rascunho de Python e as respostas preparadas ficam no armazenamento do navegador. As respostas fornecidas durante uma execução ficam na sessão. A autenticação e as políticas por linha do Postgres só entram em uso quando o responsável configura um projeto Supabase real. A tabela student_progress usa o ID autenticado como chave. O sincronizador compara revisões para tratar gravações concorrentes. Certificados locais refletem o progresso salvo no navegador.

`account.js` carrega a configuração pública pelo endpoint Vercel `api/supabase-config.js`; em desenvolvimento, `dev-server.mjs` fornece a mesma resposta a partir de `.env`. Apenas URL, publishable key e flags de provedores OAuth são expostos. A migração versionada cria os modelos relacionais e políticas RLS; progresso atual ainda sincroniza pelo snapshot legado `student_progress`. `export_my_data()` limita a exportação ao usuário autenticado. `delete_my_account()` só remove o ID retornado por `auth.uid()` e deixa a exclusão propagar pelas chaves estrangeiras.

`config.js` define as sugestões simbólicas de apoio via Pix. A rota de apoio apresenta valores opcionais de R$ 10, R$ 20 e R$ 50; as transferências são manuais e não há cobrança automática, benefícios associados ou confirmação financeira.

`assistant-faq.js` atende dúvidas comuns com respostas predefinidas no navegador. As mensagens não são enviadas a terceiros nem armazenadas; perguntas não reconhecidas recebem uma orientação para consultar os temas cobertos.

O service worker guarda uma lista de arquivos públicos e a navegação funciona com fallback quando a rede falha. O cache exclui a configuração local do Pix e deixa os dados do aluno sob controle do navegador.

## Evolução prevista

O tutor futuro pode receber uma solicitação explícita com trechos selecionados da lição e do código, um provedor opcional e uma resposta apresentada como orientação. A primeira integração proposta usa um serviço local Ollama em desenvolvimentos configurados pelo aluno. O professor virtual, o fórum e o serviço de certificados públicos ainda precisam de implementação e testes. Nenhum deles é necessário para abrir as aulas atuais.
