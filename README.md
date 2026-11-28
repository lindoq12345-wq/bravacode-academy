# BravaCode Academy 0.4.0

Plataforma educacional gratuita com interface parcialmente localizada em português brasileiro, inglês, espanhol e idiomas de países BRICS. As aulas e exercícios originais seguem disponíveis em português brasileiro nesta etapa. Inclui catálogo curricular, progresso local, laboratório Python, certificados imprimíveis por conclusão e versão web instalável (PWA).

## Executar localmente no Windows

Na pasta do projeto, inicie um servidor estático:

    python -m http.server 3001 --bind 127.0.0.1

Acesse http://127.0.0.1:3001. Não abra index.html diretamente: o navegador precisa servir os módulos JavaScript e o Web Worker por HTTP. O projeto não exige npm install.

## Currículo

A formação planejada tem 480 horas em 12 módulos. O módulo de Python corresponde a 40 horas e contém 40 aulas originais em português: teoria, oficinas guiadas, laboratórios, revisões, cinco projetos obrigatórios, desafio, revisão de projetos e exame final. Os outros 11 módulos somam 440 horas e têm cinco unidades cada, com teoria, prática, questionários com feedback, critérios de entrega para projetos e leituras indicadas por livro/autor. O progresso de todas as unidades é salvo e pode ser sincronizado na conta quando Firebase estiver conectado.

As aulas preservam os identificadores das dez lições anteriores. Cada aula de Python inclui explicações, prática, código inicial, dicas progressivas, três questões e critérios de saída. O progresso local é salvo no navegador; uma aula Python só conclui após passar pelo laboratório e pelo questionário. Nos outros cursos, o questionário libera a unidade e projetos obrigatórios também exigem confirmação dos critérios de entrega.

## Cursos complementares

O catálogo inclui Fundamentos de IA, LLMs e prompts, IA local com Ollama, RAG e bancos vetoriais, agentes autônomos, arquitetura multiagente, automação multiplataforma, APIs e MCP, segurança e testes, LLMOps e publicação, e o projeto final AtendeAI Universal. As unidades apresentam conceitos em texto original, atividade guiada, dicas sob demanda e avaliação automática. Cada uma das 55 unidades complementares agora inclui um laboratório mão na massa: análise de cenários, construção de artefatos, ordenação de etapas ou cálculo aplicado. O aluno recebe feedback por item, pode salvar o rascunho automaticamente e precisa verificar a prática e passar no questionário; projetos também pedem conferência dos critérios. Os verificadores de texto checam critérios observáveis, como estrutura JSON, termos do enunciado e tamanho mínimo, então o aluno também deve revisar a qualidade do próprio raciocínio. Leituras opcionais mostram título, autores e disponibilidade: livros gratuitos e documentação oficial aparecem junto a obras comerciais, sem condicionar o curso à compra.

As etapas não são certificações profissionais. Ao concluir todas as unidades obrigatórias de um curso, a página de Progresso libera um comprovante BravaCode para imprimir ou salvar em PDF. O certificado da formação completa exige concluir as 55 unidades complementares e as 40 aulas de Python. O aluno digita o nome no momento da emissão, sem criar conta. O documento informa que não é diploma reconhecido pelo MEC, não possui verificação pública nesta versão e não mede o tempo efetivamente estudado. A carga horária é estimativa curricular. O conteúdo serve como formação introdutória e prática; tecnologias, versões e serviços devem ser conferidos nas respectivas documentações antes de uma publicação real.

## Laboratório Python

O ambiente executa Python real por meio do Pyodide 314.0.8, fixado no projeto e carregado em Web Worker. O editor usa CodeMirror 5.65.21, com modo Python, destaque de sintaxe e números de linha; se a CDN do editor não estiver disponível, a edição continua acessível por uma área de texto simples. A primeira execução requer conexão à internet para baixar o runtime Pyodide. Código e arquivos ficam no ambiente virtual do navegador, sem acesso aos arquivos do computador.

O laboratório oferece executar, verificar critérios individualmente, reiniciar o código, interromper a execução, reiniciar o runtime, avançar após concluir, dicas, salvamento automático e atalhos de teclado. Ctrl+Enter executa; Ctrl+Shift+Enter verifica.

O tema claro e o escuro usam paletas próprias para a marca, botões com contraste explícito e estados de foco visíveis. A conclusão de uma unidade mostra uma comemoração breve com confetes; a animação respeita prefers-reduced-motion.

## Testes e verificação desta versão

Com Node.js instalado, execute:

    npm test

A suíte usa o test runner nativo do Node e não requer dependências instaladas. Os 22 testes validam módulos, cargas horárias, aulas, questionários, os 55 laboratórios, sincronização preparada, idiomas e desbloqueio de certificados; todos passaram. Os 15 arquivos JavaScript passaram em `node --check`; manifesto e ícones foram validados e o servidor local respondeu HTTP 200. A navegação e os estados de idioma foram conferidos no navegador em desktop e em viewport móvel. As 40 amostras Python haviam sido executadas com Pyodide na validação anterior. A impressão de um curso realmente concluído ainda aguarda teste; a sincronização Firebase segue dependente de configuração.

## Progresso, contas e sincronização

Sem uma conta configurada, o progresso e os rascunhos ficam neste navegador; limpar os dados do site, perder o aparelho ou mudar de máquina pode impedir a recuperação desses dados. O projeto inclui cadastro e login por e-mail e senha, recuperação de senha e sincronização de aulas concluídas e rascunhos via Firebase Authentication e Cloud Firestore. Esse acesso fica desativado até conectar um projeto Firebase e aplicar as regras de segurança fornecidas. O serviço não solicita nem usa a senha da caixa de e-mail: cada aluno cria uma senha exclusiva da BravaCode.

Com backend configurado e o site acessível pela internet, o aluno poderá entrar de outros dispositivos e retomar de onde parou. O endereço local 127.0.0.1:3001 só funciona no próprio computador. Esta versão não foi publicada externamente.

Verificação pública de certificados, perfil público, fórum, professor com IA, apostilas e videoaulas continuam planejados. Os módulos atuais são cursos textuais e práticos; ferramentas visuais no-code avançadas continuam fora do escopo publicado. A página “Apoie” permite apoio voluntário via Pix por chave de e-mail, com valores sugeridos e campo para qualquer valor. A contribuição não é cobrança e não libera benefícios educacionais; o pagador confirma recebedor e valor no aplicativo do banco.

## Ativar conta por e-mail

O Firebase oferece o plano Spark sem custo, sem exigir configuração de cobrança para começar. O uso é limitado por cotas; entre as cotas publicadas do Firestore no plano gratuito estão 1 GiB armazenado, 50 mil leituras/dia, 20 mil gravações/dia, 20 mil exclusões/dia e 10 GiB/mês de tráfego de saída. Ao atingir uma cota, o produto pode deixar de atender solicitações até a próxima janela de cota. O Firebase Authentication também limita o envio de e-mails no plano gratuito (por exemplo, 1.000 confirmações e 150 redefinições de senha por dia). Os limites e preços podem mudar; confira as páginas oficiais antes de abrir o cadastro ao público: [planos Firebase](https://firebase.google.com/pricing), [preços do Firestore](https://firebase.google.com/docs/firestore/pricing), [limites de autenticação](https://firebase.google.com/docs/auth/limits) e [planos de cobrança](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).

Para ativar a sincronização:

1. Crie um projeto Firebase no plano Spark e adicione um aplicativo Web.
2. Em Authentication, habilite o provedor de e-mail/senha. Mantenha a verificação de e-mail habilitada para que somente endereços confirmados possam sincronizar.
3. Crie o banco Cloud Firestore e publique nele as regras do arquivo `firestore.rules`. Elas limitam leitura e gravação ao documento do próprio usuário autenticado e com e-mail confirmado.
4. Nas configurações de Authentication, permita os domínios em que o site será servido. Para desenvolvimento, use `127.0.0.1` e `localhost`; adicione um domínio público somente quando o site for publicado.
5. Em `config.js`, preencha `apiKey`, `authDomain`, `projectId` e `appId` com a configuração do aplicativo Web. Essa configuração é pública para o navegador; nunca use chave de conta de serviço ou credenciais Admin no site.
6. Recarregue a aplicação e teste criação de conta, confirmação, login, recuperação de senha e sincronização em outro navegador/dispositivo.

A senha digitada é exclusiva da conta BravaCode, não a senha do provedor de e-mail. O app usa Firebase JavaScript SDK 13.4.0 por módulos CDN oficiais. O progresso local existente é combinado com o da conta: aulas concluídas são preservadas e rascunhos são mesclados pela data de edição. Depois de confirmar o e-mail, use “Já confirmei meu e-mail” para atualizar o estado da conta. A conta sincroniza dados enquanto houver conexão; login em outro dispositivo também exige que o site e o Firebase estejam online. O endereço local 127.0.0.1:3001 só funciona no próprio computador. Esta versão não foi publicada externamente.

A integração e as regras estão preparadas, mas aguardam um projeto Firebase e sua configuração pública em `config.js`; por isso o cadastro e a sincronização ainda não foram testados de ponta a ponta. Até lá, os dados permanecem somente neste navegador e podem ser perdidos junto com o aparelho ou armazenamento local.
## Referências e licenças

A organização pedagógica das práticas considera padrões públicos de aprendizagem gradual: explicação curta, atividade guiada, feedback verificável e projeto aplicado. As referências foram estudadas para inspiração metodológica; exemplos, dados, textos e exercícios deste projeto são originais e não reproduzem aulas ou desafios dessas plataformas.

- [freeCodeCamp — desafios de programação](https://contribute.freecodecamp.org/how-to-work-on-coding-challenges/)
- [Codecademy — cursos interativos](https://www.codecademy.com/learn/how-to-code)
- [Google — exercícios práticos de Machine Learning](https://developers.google.com/machine-learning/crash-course/exercises?hl=pt-BR)
- Referências institucionais do freeCodeCamp:

- https://www.freecodecamp.org/
- https://www.freecodecamp.org/learn/
- https://github.com/freeCodeCamp/freeCodeCamp
- https://contribute.freecodecamp.org/getting-started/

O repositório do freeCodeCamp publica seu software sob BSD-3-Clause, enquanto seu currículo e materiais didáticos têm proteção autoral separada. A BravaCode Academy usa identidade própria e conteúdo e implementação originais; nenhum código, material didático, logotipo ou marca do freeCodeCamp foi copiado. Qualquer reutilização futura de código BSD deverá manter os avisos de copyright, condições e isenção de responsabilidade exigidos pela licença: https://github.com/freeCodeCamp/freeCodeCamp/blob/main/LICENSE.md.

O editor CodeMirror 5 é distribuído sob MIT: https://codemirror.net/5/. Pyodide é distribuído sob Mozilla Public License 2.0: https://pyodide.org/en/stable/project/legal.html. Suas licenças e avisos permanecem nos projetos de origem e devem acompanhar redistribuições dos respectivos artefatos.

## Idiomas e aplicativo instalável

O cabeçalho, a navegação, a busca, os temas, a página inicial, a introdução do catálogo, o seletor de idioma e as instruções de instalação estão disponíveis em português do Brasil, inglês, espanhol, russo, hindi, chinês simplificado, árabe, persa, indonésio e amárico. Isso contempla idiomas de países membros dos BRICS, além de inglês e espanhol. **O currículo, as aulas e os exercícios ainda estão em português do Brasil**; cada idioma alternativo mostra um aviso antes do conteúdo. As traduções da interface são uma primeira versão e devem passar por revisão de falantes nativos antes de uma campanha internacional.

O manifesto, ícones, botão de instalação e service worker preparam a BravaCode como PWA. Em uma URL HTTPS, alunos podem instalar a partir do navegador em Windows, Android, iPhone/iPad e computadores compatíveis, sem baixar um APK de origem desconhecida. O cache guarda a estrutura e os módulos estáticos; o primeiro uso do runtime Pyodide e do CodeMirror exige conexão à internet. A instalação não substitui Firebase: sem esse backend configurado, o progresso não sincroniza entre aparelhos. A versão pode emitir certificados locais para módulos concluídos, incluindo a formação completa de 480 horas. O nome é mantido apenas na sessão atual do navegador; a impressão ou PDF inclui avisos de escopo e de ausência de verificação online.

Para publicar sem custo de hospedagem estática, Cloudflare Pages oferece plano Free e integração com repositório Git; consulte os limites atuais em [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/). GitHub Pages está disponível para repositórios públicos gratuitos, porém suas regras proíbem usá-lo como hospedagem gratuita de negócio online, e-commerce ou SaaS; consulte [os limites oficiais](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). O Vercel Hobby é gratuito para uso pessoal e não comercial; uma plataforma com apoio Pix deve revisar as regras antes de escolher esse plano.

Uma PWA é instalada pelo navegador e não aparece automaticamente na Google Play ou App Store. Publicação em loja exige empacotamento e cadastro próprio; a Apple informa taxa anual de US$ 99 para o Apple Developer Program e o Google informa taxa única de US$ 25 para distribuição ampla na Play Console.

## Publicação

Esta versão segue sem publicação externa nesta tarefa. Configure uma conta e revise domínio, idioma, suporte, Firebase e políticas da plataforma antes de divulgar o endereço público. Não houve deploy Vercel ou Cloudflare.




