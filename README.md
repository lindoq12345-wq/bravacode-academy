# Lindoq no Radar

Plataforma autoral de educação tecnológica gratuita em português. Criei o Lindoq no Radar para que quem está começando consiga praticar programação e automação com IA direto no navegador, sem precisar configurar um ambiente para a primeira atividade.

- **Experimente:** abra o [catálogo de cursos](https://bravacode-academy.vercel.app/#cursos) e procure **Automação com IA na prática**. Teste a triagem de um caso fictício e veja o fluxo para n8n.
- **Explore o código:** o laboratório roda Python no navegador com Pyodide. O repositório inclui testes automatizados em JavaScript, Python e no navegador.
- **Rode localmente:** clone o [repositório](https://github.com/lindoq12345-wq/bravacode-academy), use Node.js 22 ou superior, execute `npm start` e abra o endereço mostrado no terminal.

---

**Live site: https://bravacode-academy.vercel.app**

Free Portuguese learning platform — start from zero: programming logic, Python in the browser, and advance to AI. 12 free courses (480h): Python, web, automation, AI, LLMs, Ollama, RAG, agents, APIs/MCP, and English for US tech interviews, plus a tech jobs board and a daily tech & sports news Radar. All content is free; no account needed.

Static site (JavaScript, Node build) deployed on Vercel.

> 🇧🇷 Versão em português abaixo.

# BravaCode Academy 0.4.0

Plataforma educacional gratuita com interface parcialmente localizada em português brasileiro, inglês, espanhol e idiomas de países BRICS. As aulas e exercícios originais seguem disponíveis em português brasileiro nesta etapa. Inclui catálogo curricular, progresso local, laboratório Python, certificados imprimíveis por conclusão e versão web instalável (PWA).

## Executar localmente no Windows

Com Node.js 22 ou mais recente, execute `npm start` na pasta do projeto e abra [BravaCode local](http://127.0.0.1:3001/). O servidor estático ativa os cabeçalhos exigidos para responder ao `input()` durante a execução. Sem esses cabeçalhos, preencha as respostas antes de executar.

Para criar o pacote estático, execute `npm run build`. Para testá-lo com as funções locais, execute `BRAVACODE_SERVE_BUILD=1 npm start` (PowerShell: `$env:BRAVACODE_SERVE_BUILD=1; npm start`).

Para escolher outra porta no PowerShell, use `$env:BRAVACODE_PORT=3002` antes de `npm start`. O aplicativo não exige `npm install`. A primeira execução do Python e o editor avançado precisam de internet para carregar as dependências.

## Currículo

A formação planejada tem 480 horas em 12 módulos. O módulo de Python corresponde a 40 horas e contém 40 aulas originais em português: teoria, oficinas guiadas, laboratórios, revisões, cinco projetos obrigatórios, desafio, revisão de projetos e exame final. Os outros 11 módulos somam 440 horas e têm cinco unidades cada, com teoria, prática, questionários com feedback, critérios de entrega para projetos e leituras indicadas por livro/autor. O progresso de todas as unidades é salvo e pode ser sincronizado na conta quando o Supabase estiver conectado.

As aulas preservam os identificadores das dez lições anteriores. Cada aula de Python inclui explicações, prática, código inicial, dicas progressivas, três questões e critérios de saída. O progresso local é salvo no navegador; uma aula Python só conclui após passar pelo laboratório e pelo questionário. Nos outros cursos, a conclusão exige a prática e o questionário. Os projetos também exigem conferência dos critérios de entrega.

## Cursos complementares

O catálogo inclui Fundamentos de IA, LLMs e prompts, IA local com Ollama, RAG e bancos vetoriais, agentes autônomos, arquitetura multiagente, automação multiplataforma, APIs e MCP, segurança e testes, LLMOps e publicação, e o Projeto Final Profissional. As unidades apresentam conceitos em texto original, atividade guiada, dicas sob demanda e avaliação automática. Cada uma das 55 unidades complementares agora inclui um laboratório mão na massa: análise de cenários, construção de artefatos, ordenação de etapas ou cálculo aplicado. O aluno recebe feedback por item, pode salvar o rascunho automaticamente e precisa verificar a prática e passar no questionário; projetos também pedem conferência dos critérios. Nas 20 atividades de produção escrita, o aluno registra o artefato e resolve um caso de aplicação. O sistema verifica o preenchimento, a estrutura de JSON quando solicitada e a decisão do caso. A revisão do mérito da justificativa cabe ao aluno. Leituras opcionais mostram título, autores e disponibilidade: livros gratuitos e documentação oficial aparecem junto a obras comerciais, sem condicionar o curso à compra.

Em **Cursos → Arquitetura de Software com IA**, o aluno percorre quatro aulas existentes sobre LLMs, RAG, MCP e supervisão de agentes. Em um laboratório com matrículas fictícias, escolhe a fonte, simula uma consulta e decide como responder quando há um horário confirmado, um pedido de troca ou uma falha na ferramenta. O exercício funciona no navegador, sem conta ou chave de API.

Em **Cursos → Automação com IA na prática**, cinco oficinas acompanham uma biblioteca fictícia da pauta de divulgação à revisão editorial. O aluno pode testar a triagem no navegador, baixar o fluxo para o n8n e escolher entre 12 desafios de portfólio com critérios de verificação. A página reúne também cursos complementares de quatro instituições. Os desafios são opcionais e as aulas vinculadas aproveitam o progresso do currículo.

As etapas não são certificações profissionais. Ao concluir todas as unidades obrigatórias de um curso, a página de Progresso libera um comprovante gratuito de conclusão de curso livre, gerado localmente para imprimir ou salvar em PDF. O certificado da formação completa exige concluir as 55 unidades complementares e as 40 aulas de Python. O aluno digita o nome no momento da emissão, sem criar conta. O documento não é diploma reconhecido pelo MEC, não é verificável por si só (veja [certificados assinados](docs/CERTIFICADOS.md)) e não mede o tempo efetivamente estudado. A carga horária é estimativa curricular. As sugestões de apoio via Pix não alteram a emissão gratuita.

## Radar de notícias

A página inicial tem capa editorial clara, com as últimas notícias em primeiro lugar, filtros e acesso aos cursos logo abaixo. O modo escuro continua disponível e a preferência é salva no navegador. O **Radar BravaCode** reúne manchetes dos últimos 14 dias de Tecnoblog, OpenAI News e GitHub Changelog, com filtros por tema. Cada ficha abre dentro da Academy e identifica a fonte, data e idioma. O texto completo fica na publicação original. Os feeds oficiais são consultados no servidor e a lista tem cache curto; não há garantia de novas publicações em dias sem notícias das fontes. Não exige cadastro nem muda o progresso dos cursos.

## Carreira internacional

Em **Início** e **Cursos**, abra **Inglês para entrevistas** ou **Vagas de tecnologia**. A trilha gratuita tem cinco aulas originais, exemplos em inglês com apoio em português e progresso salvo no navegador.

O painel consulta anúncios publicados nos murais oficiais das empresas pela [API pública do Greenhouse](https://docs.greenhouse.io/job-board). Ele mostra título, localização, data de atualização quando disponível e link oficial, sem republicar descrições. A consulta é renovada com cache curto; anúncios podem fechar a qualquer momento. O Nerdin é um atalho externo, não uma fonte importada. Use a localização anunciada como ponto de partida e confirme com a empresa se aceita trabalho a partir do Brasil.

## Laboratório Python

O Pyodide 314.0.8 executa Python real em um Worker dedicado. Cada execução recebe variáveis novas. O editor CodeMirror 5.65.21 oferece numeração, destaque de sintaxe e sugestões por Ctrl+Espaço. Se o editor avançado estiver indisponível, a área de texto continua funcional.

Ctrl+Enter executa e Ctrl+Shift+Enter verifica. O terminal aceita respostas interativas para `input()` quando o navegador permite memória compartilhada. O aluno também pode preparar uma resposta por linha, baixar o rascunho em `.py`, pedir dicas e reiniciar o código ou o ambiente.

As 40 aulas começam com código para completar. O botão **Verificar meu código** executa casos independentes em Python com entradas próprias e exibe, por caso, o valor esperado, o resultado observado e uma dica quando é preciso corrigir. Abaixo dos casos há uma ajuda expansível com a solução completa de referência e um botão para copiá-la ao editor. **Executar** usa as entradas escolhidas pelo aluno e mostra a sessão no terminal. Cada teste dispõe de um diretório temporário próprio. Em 14 aulas, o verificador substitui a amostra inicial por outra lista numa cópia temporária do programa para verificar se a regra funciona com dados diferentes. A segunda lista fica visível no enunciado do teste. Rascunhos anteriores continuam acessíveis, inclusive para quem prefere recomeçar pelo novo código inicial. O laboratório limita a saída a 30.000 caracteres e interrompe uma execução após 12 segundos fora da espera por entrada. O editor salva os rascunhos no navegador. Use dados fictícios.

Nas 55 unidades complementares, a seção expansível de ajuda exibe o gabarito do questionário e da prática interativa, incluindo as justificativas, resultados e sequências esperadas. Atividades abertas mostram exemplos de referência, não uma resposta única. O botão **Copiar gabarito** copia o conjunto para colar em outro local.

Materiais gratuitos: [guia de revisão de Python](./GUIA-PYTHON.md), [oficina de engenharia web](./GUIA-ENGENHARIA-WEB.md) e [oficina de automação e IA local](./GUIA-AUTOMACAO.md).

## Testes e verificação

- Para verificar o JavaScript, use Node.js 22.13+ ou 24+, rode `npm ci` e `npm run lint`. As dependências de desenvolvimento ficam fora do aplicativo entregue ao aluno.
- Os testes da interface abrem um servidor temporário e um Chromium com perfil isolado. Com Python 3.12 em um ambiente virtual, rode `python -m pip install -r tests/requirements-ui.txt`, `python -m playwright install chromium` e `python tests/test_navigation.py`. A variável opcional `CHROME_BIN` permite usar um Chromium já instalado.
- O site carrega HTML, CSS e módulos ES diretamente. A Vercel empacota a função em `api/` durante a publicação.
- `npm test` roda a suíte JavaScript usando o Node.js.
- `npm run test:python` executa o mesmo avaliador do navegador no Python 3. Confere as 40 soluções de referência, reprova os 40 códigos iniciais e verifica casos como uma função vazia, limites incorretos, uma implementação alternativa e uma suíte de testes sem asserções úteis.
- A integração contínua roda o lint, as suítes JavaScript e Python e os testes de navegação em Chromium.

A auditoria local também verifica o Worker real no navegador. Consulte o relatório de validação desta revisão para resultados e limites.

## Progresso, contas e sincronização

Sem uma conta configurada, o progresso e os rascunhos ficam neste navegador; limpar os dados do site, perder o aparelho ou mudar de máquina pode impedir a recuperação desses dados. O projeto inclui cadastro e login por e-mail e senha, recuperação de senha e sincronização de aulas concluídas e rascunhos via Supabase Auth e Postgres. Esse acesso fica desativado até conectar um projeto Supabase e aplicar as regras de acesso. O serviço não solicita nem usa a senha da caixa de e-mail: cada aluno cria uma senha exclusiva da BravaCode.

Com backend configurado e o site acessível pela internet, o aluno poderá entrar de outros dispositivos e retomar de onde parou. O endereço local 127.0.0.1:3001 só funciona no próprio computador. A revisão local atual aguarda publicação.

O cadastro coleta nome, e-mail e senha; Google e GitHub só aparecem quando habilitados por variáveis públicas e configurados também no Supabase Auth. A área da conta permite baixar uma exportação JSON dos dados remotos e solicitar a exclusão da conta. A exclusão remove os dados associados no Supabase e o espaço local desta máquina; cópias locais em outros aparelhos precisam ser removidas nesses aparelhos. A migração versionada em `supabase/migrations/20261201120000_saas_foundation.sql` cria os perfis, catálogo, matrículas, progresso normalizado, certificados, trilhas, conquistas, oportunidades externas, registros administrativos de doações e o bucket privado de avatares, com RLS. A interface e a sincronização atuais ainda usam `student_progress` para o snapshot principal; os novos modelos normalizados são a base para a próxima etapa, não uma integração completa do dashboard.

Verificação pública de certificados, perfil público, fórum, professor com IA, apostilas e videoaulas seguem no roteiro. Os módulos atuais são cursos textuais e práticos; ferramentas visuais no-code avançadas continuam fora do escopo publicado. A página de apoio apresenta sugestões simbólicas de Pix de R$ 10, R$ 20 e R$ 50. A página “Apoie” aceita uma chave Pix configurável e campo para outro valor. Essa contribuição manual não é cobrança integrada nem libera benefícios educacionais; o pagador confirma recebedor e valor no aplicativo do banco.

## Apoio voluntário via Pix

O projeto é uma aplicação estática e não processa pagamentos. As sugestões de R$ 10, R$ 20 e R$ 50 são contribuições voluntárias: não há cobrança automática e elas não liberam aulas ou benefícios. O comprovante local existente continua gratuito, não é uma credencial verificada e não prova pagamento ou identidade.

### Banco de dados em cada publicação

O workflow **Testes** cria um Supabase descartável em cada push e pull request, aplica as migrações e verifica perfis, progresso de dois alunos, RLS e o bucket de avatares. O job chama-se **Banco Supabase**. No GitHub Actions, abra o job para ler o erro SQL que interrompeu o teste.

Para sincronizar produção, conecte este repositório em **Supabase → Project Settings → Integrations → GitHub**. Use o diretório `.`, a branch `main` e a opção **Deploy to production**. Adicione cada mudança de esquema como um novo arquivo em `supabase/migrations/`. A integração usa o histórico de versões para aplicar as migrações pendentes.

Em **Vercel → Project Settings → Deployment Checks**, selecione os jobs **test**, **browser** e **Banco Supabase** para a promoção a produção. Inclua o check da integração Supabase para a migração de produção quando ele estiver disponível no projeto. O workflow **Verificar Supabase em produção** acompanha o status de sucesso da Vercel na revisão atual da `main` e consulta o catálogo usando a configuração pública servida pelo site. Ele também pode ser executado com `python tests/supabase_producao.py`.

## Ativar conta Supabase

A BravaCode pode usar o plano gratuito para autenticação e sincronização. A ativação depende de um projeto Supabase acessível. Consulte as [cotas do plano gratuito](https://supabase.com/pricing).

1. Crie ou selecione um projeto Supabase. Aplique `supabase/migrations/20261201120000_saas_foundation.sql` no SQL Editor, ou use Supabase CLI com o fluxo de migrations do seu ambiente. A migração preserva a tabela de progresso legada e ativa RLS nas tabelas do SaaS. `supabase-schema.sql` fica disponível para instalações antigas que só precisam da sincronização anterior.
2. Em Authentication, habilite e-mail e senha, mantenha a confirmação do e-mail e defina o mínimo de 12 caracteres. Configure a URL do site e permita `http://127.0.0.1:3001/` e `https://bravacode-academy.vercel.app/` como destinos de retorno.
3. Para desenvolvimento local, copie `.env.example` para `.env` e preencha `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` com valores públicos do projeto; `npm start` carrega esse arquivo. No Vercel, configure as duas variáveis nos escopos Preview e Production e publique uma nova implantação. A rota `/api/supabase-config` deve responder com HTTP 200 quando a configuração estiver válida. Use apenas uma chave `sb_publishable_`; nunca configure `service_role` ou outra chave secreta para o navegador.
4. Google e GitHub são opcionais: configure cada provedor em Supabase Auth, defina o callback indicado pelo Supabase no provedor externo e só então habilite `SUPABASE_GOOGLE_ENABLED=true` ou `SUPABASE_GITHUB_ENABLED=true`. Essas flags apenas controlam os botões da interface; não substituem a configuração do provedor nem sua allowlist de redirects.
5. O serviço padrão de e-mail do Supabase entrega somente aos destinatários autorizados da equipe. Configure um SMTP próprio antes de abrir o cadastro ao público. Confira cadastro, confirmação, recuperação, OAuth e sincronização com duas sessões independentes. [Documentação de SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

A role `admin` não pode ser atribuída pelo navegador: perfis novos recebem `student` e a coluna de role não tem permissão de escrita para usuários autenticados. A atribuição inicial de administradores deve ser feita por um operador autorizado no painel/SQL do Supabase, depois de confirmar a identidade da conta. Ainda não há interface administrativa na aplicação. O catálogo de cursos externos começa vazio; só publique itens depois de confirmar manualmente os links oficiais, gratuidade, duração e condições do certificado.

A confirmação associa os estudos já existentes no navegador à primeira conta. Cada conta e o modo visitante passam a ter uma área local separada. O sincronizador une as aulas concluídas, preserva os rascunhos mais recentes e tenta novamente ao detectar uma gravação concorrente. O projeto publicado pode continuar em modo local enquanto a configuração do Supabase estiver vazia.

## Licenças

O código original da BravaCode Academy segue a [licença MIT](./LICENSE). O material didático original segue a [licença CC BY 4.0](./LICENSE-CONTENT.md). A marca e a identidade visual mantêm seus próprios direitos.

| Dependência | Licença | Uso |
| --- | --- | --- |
| [CodeMirror 5](https://codemirror.net/5/) | MIT | Editor e autocompletar |
| [Pyodide](https://github.com/pyodide/pyodide/blob/main/LICENSE) | MPL 2.0 | Execução Python no navegador |
| [Supabase JS SDK](https://github.com/supabase/supabase-js/blob/master/LICENSE) | MIT | Conta e sincronização opcionais |

Os arquivos de terceiros são carregados das origens indicadas pelo projeto. Preserve as licenças e os avisos aplicáveis se redistribuir dependências ou o runtime.

Veja [contribuição](./CONTRIBUTING.md), [arquitetura](./ARCHITECTURE.md), [segurança](./SECURITY.md), [privacidade](./PRIVACIDADE.md) e [roteiro](./ROADMAP.md).

## Idiomas e aplicativo instalável

O cabeçalho, a navegação, a busca, os temas, a página inicial, a introdução do catálogo, o seletor de idioma e as instruções de instalação estão disponíveis em português do Brasil, inglês, espanhol, russo, hindi, chinês simplificado, árabe, persa, indonésio e amárico. Isso contempla idiomas de países membros dos BRICS, além de inglês e espanhol. **O currículo, as aulas e os exercícios ainda estão em português do Brasil**; cada idioma alternativo mostra um aviso antes do conteúdo. As traduções da interface são uma primeira versão e devem passar por revisão de falantes nativos antes de uma campanha internacional.

O manifesto, ícones, botão de instalação e service worker preparam a BravaCode como PWA. Em uma URL HTTPS, alunos podem instalar a partir do navegador em Windows, Android, iPhone/iPad e computadores compatíveis, sem baixar um APK de origem desconhecida. O cache guarda a estrutura e os módulos estáticos; o primeiro uso do runtime Pyodide e do CodeMirror exige conexão à internet. A sincronização entre aparelhos exige o projeto Supabase configurado e ativo. A versão pode emitir certificados locais para módulos concluídos, incluindo a formação completa de 480 horas. O nome é mantido apenas na sessão atual do navegador; a impressão ou PDF inclui avisos de escopo e de ausência de verificação online.

Para publicar sem custo de hospedagem estática, Cloudflare Pages oferece plano Free e integração com repositório Git; consulte os limites atuais em [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/). GitHub Pages está disponível para repositórios públicos gratuitos, porém suas regras proíbem usá-lo como hospedagem gratuita de negócio online, e-commerce ou SaaS; consulte [os limites oficiais](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). O Vercel Hobby é gratuito para uso pessoal e não comercial; uma plataforma com apoio Pix deve revisar as regras antes de escolher esse plano.

Uma PWA é instalada pelo navegador e não aparece automaticamente na Google Play ou App Store. Publicação em loja exige empacotamento e cadastro próprio; a Apple informa taxa anual de US$ 99 para o Apple Developer Program e o Google informa taxa única de US$ 25 para distribuição ampla na Play Console.

## Configurar apoio voluntário

Para produção, configure `BRAVACODE_PIX_PUBLIC_KEY` (chave aleatória) e `BRAVACODE_PIX_PUBLIC_RECIPIENT` nas variáveis de ambiente da Vercel. Os dois valores serão exibidos ao público; não os coloque no repositório. Sem configuração válida, a página informa que o Pix está desativado.

Opcionalmente, configure `BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64` com o PNG estático de valor livre emitido pelo seu banco para a mesma chave. Use imagem entre 128 e 2048 px, com até 24 KiB. O software valida o formato da imagem, não o titular; confira no app do banco.

Para desenvolvimento, copie `pix.example.json` como `pix.local.json` e informe a chave destinada à divulgação e o nome do recebedor. Para exibir um QR, gere um QR estático de valor livre no aplicativo da instituição recebedora, confirme o conteúdo e use `pix-qr.png` junto de `"qrImage": true`. Veja as [orientações do Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/pix-cobranca).

Esses dois arquivos ficam fora do Git e do envio pelo CLI da Vercel. Habilite a configuração em um ambiente público só se esses dados forem destinados à divulgação. O navegador precisa receber os dados para apresentar a chave e o QR.

## Atendente de respostas

O atendente usa respostas predefinidas no navegador sobre cursos, Python, projetos, certificados, Pix e progresso. Não chama uma API de IA, não precisa de chave ou serviço pago e não envia nem salva as mensagens. Para assuntos fora da lista, informa que ainda não tem uma resposta pronta.

## Publicação

A versão anterior está em [bravacode-academy.vercel.app](https://bravacode-academy.vercel.app/). A versão atual pode ser hospedada como site estático; veja a configuração dos cabeçalhos em `vercel.json` e revise os arquivos enviados antes de publicar.

### Identificação dos clubes no Radar do Esporte

Os escudos exibidos com as tabelas e os jogos vêm dos campos de imagem do SportScore, com crédito visível na página. Os atalhos do Goianão usam os arquivos de referência do [Vila Nova](https://commons.wikimedia.org/wiki/File:Vila_Nova_Logo_Oficial.svg), do [Atlético-GO](https://commons.wikimedia.org/wiki/File:Atl%C3%A9tico_Clube_Goianiense_logo.svg) e do [Goiás](https://commons.wikimedia.org/wiki/File:Goi%C3%A1s_EC_2021.svg) no Wikimedia Commons. Essas marcas identificam os clubes na cobertura esportiva e não indicam vínculo ou patrocínio. A tabela sempre conserva o nome de cada clube, inclusive quando uma imagem não está disponível.
