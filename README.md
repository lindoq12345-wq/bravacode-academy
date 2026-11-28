# BravaCode Academy 0.4.0

Plataforma educacional gratuita com interface parcialmente localizada em português brasileiro, inglês, espanhol e idiomas de países BRICS. As aulas e exercícios originais seguem disponíveis em português brasileiro nesta etapa. Inclui catálogo curricular, progresso local, laboratório Python, certificados imprimíveis por conclusão e versão web instalável (PWA).

## Executar localmente no Windows

Com Node.js 22 ou mais recente, execute `npm start` na pasta do projeto e abra [BravaCode local](http://127.0.0.1:3001/). O servidor estático ativa os cabeçalhos exigidos para responder ao `input()` durante a execução. Sem esses cabeçalhos, preencha as respostas antes de executar.

Para escolher outra porta no PowerShell, use `$env:BRAVACODE_PORT=3002` antes de `npm start`. O aplicativo não exige `npm install`. A primeira execução do Python e o editor avançado precisam de internet para carregar as dependências.

## Currículo

A formação planejada tem 480 horas em 12 módulos. O módulo de Python corresponde a 40 horas e contém 40 aulas originais em português: teoria, oficinas guiadas, laboratórios, revisões, cinco projetos obrigatórios, desafio, revisão de projetos e exame final. Os outros 11 módulos somam 440 horas e têm cinco unidades cada, com teoria, prática, questionários com feedback, critérios de entrega para projetos e leituras indicadas por livro/autor. O progresso de todas as unidades é salvo e pode ser sincronizado na conta quando Firebase estiver conectado.

As aulas preservam os identificadores das dez lições anteriores. Cada aula de Python inclui explicações, prática, código inicial, dicas progressivas, três questões e critérios de saída. O progresso local é salvo no navegador; uma aula Python só conclui após passar pelo laboratório e pelo questionário. Nos outros cursos, o questionário libera a unidade e projetos obrigatórios também exigem confirmação dos critérios de entrega.

## Cursos complementares

O catálogo inclui Fundamentos de IA, LLMs e prompts, IA local com Ollama, RAG e bancos vetoriais, agentes autônomos, arquitetura multiagente, automação multiplataforma, APIs e MCP, segurança e testes, LLMOps e publicação, e o Projeto Final Profissional. As unidades apresentam conceitos em texto original, atividade guiada, dicas sob demanda e avaliação automática. Cada uma das 55 unidades complementares agora inclui um laboratório mão na massa: análise de cenários, construção de artefatos, ordenação de etapas ou cálculo aplicado. O aluno recebe feedback por item, pode salvar o rascunho automaticamente e precisa verificar a prática e passar no questionário; projetos também pedem conferência dos critérios. Os verificadores de texto checam critérios observáveis, como estrutura JSON, termos do enunciado e tamanho mínimo, então o aluno também deve revisar a qualidade do próprio raciocínio. Leituras opcionais mostram título, autores e disponibilidade: livros gratuitos e documentação oficial aparecem junto a obras comerciais, sem condicionar o curso à compra.

As etapas não são certificações profissionais. Ao concluir todas as unidades obrigatórias de um curso, a página de Progresso libera um comprovante BravaCode para imprimir ou salvar em PDF. O certificado da formação completa exige concluir as 55 unidades complementares e as 40 aulas de Python. O aluno digita o nome no momento da emissão, sem criar conta. O documento informa que não é diploma reconhecido pelo MEC, não possui verificação pública nesta versão e não mede o tempo efetivamente estudado. A carga horária é estimativa curricular. O conteúdo serve como formação introdutória e prática; tecnologias, versões e serviços devem ser conferidos nas respectivas documentações antes de uma publicação real.

## Laboratório Python

O Pyodide 314.0.8 executa Python real em um Worker dedicado. Cada execução recebe variáveis novas. O editor CodeMirror 5.65.21 oferece numeração, destaque de sintaxe e sugestões por Ctrl+Espaço. Se o editor avançado estiver indisponível, a área de texto continua funcional.

Ctrl+Enter executa e Ctrl+Shift+Enter verifica. O terminal aceita respostas interativas para `input()` quando o navegador permite memória compartilhada. O aluno também pode preparar uma resposta por linha, baixar o rascunho em `.py`, pedir dicas e reiniciar o código ou o ambiente.

Os critérios verificam valores, funções e saídas de programas Python. Cinco projetos e o exame final trazem código inicial para completar e um exemplo de referência separado. O laboratório limita a saída a 30.000 caracteres e interrompe uma execução após 12 segundos fora da espera por entrada. O editor salva os rascunhos no navegador. Use dados fictícios.

Materiais gratuitos: [guia de revisão de Python](./GUIA-PYTHON.md), [oficina de engenharia web](./GUIA-ENGENHARIA-WEB.md) e [oficina de automação e IA local](./GUIA-AUTOMACAO.md).

## Testes e verificação

- `npm test` roda a suíte JavaScript usando o Node.js.
- `npm run test:python` executa as 40 soluções de referência e os critérios no Python 3, verifica saídas fabricadas e reprova os seis códigos iniciais incompletos.
- O GitHub Actions está configurado para rodar ambas as suítes quando a revisão for publicada no repositório.

A auditoria local também verifica o Worker real no navegador. Consulte o relatório de validação desta revisão para resultados e limites.

## Progresso, contas e sincronização

Sem uma conta configurada, o progresso e os rascunhos ficam neste navegador; limpar os dados do site, perder o aparelho ou mudar de máquina pode impedir a recuperação desses dados. O projeto inclui cadastro e login por e-mail e senha, recuperação de senha e sincronização de aulas concluídas e rascunhos via Firebase Authentication e Cloud Firestore. Esse acesso fica desativado até conectar um projeto Firebase e aplicar as regras de segurança fornecidas. O serviço não solicita nem usa a senha da caixa de e-mail: cada aluno cria uma senha exclusiva da BravaCode.

Com backend configurado e o site acessível pela internet, o aluno poderá entrar de outros dispositivos e retomar de onde parou. O endereço local 127.0.0.1:3001 só funciona no próprio computador. A revisão local atual aguarda publicação.

Verificação pública de certificados, perfil público, fórum, professor com IA, apostilas e videoaulas seguem no roteiro. Os módulos atuais são cursos textuais e práticos; ferramentas visuais no-code avançadas continuam fora do escopo publicado. A página “Apoie” aceita uma chave Pix configurável, com valores sugeridos e campo para outro valor. A contribuição não é cobrança e não libera benefícios educacionais; o pagador confirma recebedor e valor no aplicativo do banco.

## Ativar conta Firebase

O Firebase oferece o plano Spark sem custo, sem exigir configuração de cobrança para começar. O uso é limitado por cotas; entre as cotas publicadas do Firestore no plano gratuito estão 1 GiB armazenado, 50 mil leituras/dia, 20 mil gravações/dia, 20 mil exclusões/dia e 10 GiB/mês de tráfego de saída. Ao atingir uma cota, o produto pode deixar de atender solicitações até a próxima janela de cota. O Firebase Authentication também limita o envio de e-mails no plano gratuito (por exemplo, 1.000 confirmações e 150 redefinições de senha por dia). Os limites e preços podem mudar; confira as páginas oficiais antes de abrir o cadastro ao público: [planos Firebase](https://firebase.google.com/pricing), [preços do Firestore](https://firebase.google.com/docs/firestore/pricing), [limites de autenticação](https://firebase.google.com/docs/auth/limits) e [planos de cobrança](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).

Para ativar a sincronização:

1. Crie um projeto Firebase no plano Spark e adicione um aplicativo Web.
2. Em Authentication, habilite o provedor de e-mail/senha. Mantenha a verificação de e-mail habilitada para que somente endereços confirmados possam sincronizar.
3. Crie o banco Cloud Firestore e publique nele as regras do arquivo `firestore.rules`. Elas limitam leitura e gravação ao documento do próprio usuário autenticado e com e-mail confirmado.
4. Nas configurações de Authentication, permita os domínios em que o site será servido. Para desenvolvimento, use `127.0.0.1` e `localhost`; adicione um domínio público somente quando o site for publicado.
5. Em `config.js`, preencha `apiKey`, `authDomain`, `projectId` e `appId` com a configuração do aplicativo Web. Essa configuração é pública para o navegador; nunca use chave de conta de serviço ou credenciais Admin no site.
6. Recarregue a aplicação e teste criação de conta, confirmação, login, recuperação de senha e sincronização em outro navegador/dispositivo.

A senha digitada é exclusiva da conta BravaCode, não a senha do provedor de e-mail. O app usa Firebase JavaScript SDK 13.4.0 por módulos CDN oficiais. O progresso local existente é combinado com o da conta: aulas concluídas são preservadas e rascunhos são mesclados pela data de edição. Depois de confirmar o e-mail, use “Já confirmei meu e-mail” para atualizar o estado da conta. A conta sincroniza dados enquanto houver conexão; login em outro dispositivo também exige que o site e o Firebase estejam online. O endereço local 127.0.0.1:3001 só funciona no próprio computador. A revisão local atual aguarda publicação.

A integração e as regras estão preparadas, mas aguardam um projeto Firebase e sua configuração pública em `config.js`; por isso o cadastro e a sincronização ainda não foram testados de ponta a ponta. Até lá, os dados permanecem somente neste navegador e podem ser perdidos junto com o aparelho ou armazenamento local.
## Licenças

O código original da BravaCode Academy segue a [licença MIT](./LICENSE). O material didático original segue a [licença CC BY 4.0](./LICENSE-CONTENT.md). A marca e a identidade visual mantêm seus próprios direitos.

| Dependência | Licença | Uso |
| --- | --- | --- |
| [CodeMirror 5](https://codemirror.net/5/) | MIT | Editor e autocompletar |
| [Pyodide](https://github.com/pyodide/pyodide/blob/main/LICENSE) | MPL 2.0 | Execução Python no navegador |
| [Firebase JS SDK](https://github.com/firebase/firebase-js-sdk/blob/main/LICENSE) | Apache 2.0 | Conta e sincronização opcionais |

Os arquivos de terceiros são carregados das origens indicadas pelo projeto. Preserve as licenças e os avisos aplicáveis se redistribuir dependências ou o runtime.

Veja [contribuição](./CONTRIBUTING.md), [arquitetura](./ARCHITECTURE.md), [segurança](./SECURITY.md), [privacidade](./PRIVACIDADE.md) e [roteiro](./ROADMAP.md).

## Idiomas e aplicativo instalável

O cabeçalho, a navegação, a busca, os temas, a página inicial, a introdução do catálogo, o seletor de idioma e as instruções de instalação estão disponíveis em português do Brasil, inglês, espanhol, russo, hindi, chinês simplificado, árabe, persa, indonésio e amárico. Isso contempla idiomas de países membros dos BRICS, além de inglês e espanhol. **O currículo, as aulas e os exercícios ainda estão em português do Brasil**; cada idioma alternativo mostra um aviso antes do conteúdo. As traduções da interface são uma primeira versão e devem passar por revisão de falantes nativos antes de uma campanha internacional.

O manifesto, ícones, botão de instalação e service worker preparam a BravaCode como PWA. Em uma URL HTTPS, alunos podem instalar a partir do navegador em Windows, Android, iPhone/iPad e computadores compatíveis, sem baixar um APK de origem desconhecida. O cache guarda a estrutura e os módulos estáticos; o primeiro uso do runtime Pyodide e do CodeMirror exige conexão à internet. A instalação não substitui Firebase: sem esse backend configurado, o progresso não sincroniza entre aparelhos. A versão pode emitir certificados locais para módulos concluídos, incluindo a formação completa de 480 horas. O nome é mantido apenas na sessão atual do navegador; a impressão ou PDF inclui avisos de escopo e de ausência de verificação online.

Para publicar sem custo de hospedagem estática, Cloudflare Pages oferece plano Free e integração com repositório Git; consulte os limites atuais em [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/). GitHub Pages está disponível para repositórios públicos gratuitos, porém suas regras proíbem usá-lo como hospedagem gratuita de negócio online, e-commerce ou SaaS; consulte [os limites oficiais](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). O Vercel Hobby é gratuito para uso pessoal e não comercial; uma plataforma com apoio Pix deve revisar as regras antes de escolher esse plano.

Uma PWA é instalada pelo navegador e não aparece automaticamente na Google Play ou App Store. Publicação em loja exige empacotamento e cadastro próprio; a Apple informa taxa anual de US$ 99 para o Apple Developer Program e o Google informa taxa única de US$ 25 para distribuição ampla na Play Console.

## Configurar apoio voluntário

Copie `pix.example.json` como `pix.local.json` e informe a chave destinada à divulgação e o nome do recebedor. Para exibir um QR, gere um QR estático de valor livre no aplicativo da instituição recebedora, confirme o conteúdo e use `pix-qr.png` junto de `"qrImage": true`. Veja as [orientações do Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/pix-cobranca).

Esses dois arquivos ficam fora do Git e do envio pelo CLI da Vercel. Habilite a configuração em um ambiente público só se esses dados forem destinados à divulgação. O navegador precisa receber os dados para apresentar a chave e o QR.

## Publicação

A versão anterior está em [bravacode-academy.vercel.app](https://bravacode-academy.vercel.app/). A revisão local foi preparada para hospedagem estática. Veja a configuração dos cabeçalhos em `vercel.json` e revise os arquivos enviados antes de publicar.
