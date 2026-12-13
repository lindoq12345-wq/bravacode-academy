# Changelog

Mudanças relevantes da BravaCode Academy são registradas neste arquivo.

## [Unreleased]

- Correção de hidratação React: o SSR agora usa `renderToString` (com os separadores de texto que a hidratação exige) e injeta `window.__REACT_INITIAL__` com os mesmos dados do SSR, para o cliente hidratar com as props idênticas às renderizadas no servidor; `brava-press.js` não decora mais nada dentro de `#react-root`; `#bravatv-empty` e a seção `.bravatv-apoio` restauradas no `bravatv.html`. Sem isso a BravaTV falhava com erro React #418 e o filtro travava.

- Correção do deploy React (Radar fiel ao vanilla): página do Radar reescrita em React com os mesmos filtros por URL/região/mundo, seletor de idioma, leitor de matéria na página, arquivo, comunidade e URLs legadas do `noticias.js`; página de Esporte restaurada com filtros de edição/região; navegação e tema religados na página do Radar (o botão de menu ficava escondido); tema sem duplo `bindTheme` (o clique não alternava); home sem hub/Pix duplicados do portal; Vagas com aviso de fonte indisponível, status e erro iguais ao vanilla; reveal da capa só com opacidade (o deslize movia o link sob o clique); localização usa a regra completa do vanilla, incluindo as traduções curadas do acervo. Suíte de navegação 63/64 verde local (1 pulo pré-existente) e 117/117 testes Node.

- Correção do deploy Vercel (causa raiz do 404): o `esbuild` estava em `devDependencies` e a Vercel compila com `NODE_ENV=production`, então o `npm ci` não o instalava e o `npm run build` falhava com `ERR_MODULE_NOT_FOUND` — por isso os deploys da #140, da #141 e da #143 falharam e o site ficou na versão anterior. O `esbuild` agora é dependência de produção (`dependencies`); reproduzido e confirmado localmente com `NODE_ENV=production npm ci && npm run build`.

- Site em React (fase 1, sem merge): painel escuro moderno com SSR + hidratação nas páginas Radar, Radar do Esporte, BravaTV, Vagas, AtendeAI e no painel da home; bundle `react-bundle.js` e tema `react.css` gerados no build; APIs, rotas, dados do Radar e barra da Rádio intactos.

- Retry CI: nova tentativa após o check do navegador falhar por timeout (exit 124) na PR #140.

- Retry CI (2): segunda tentativa após o check do navegador falhar novamente por timeout (exit 124) na PR #140.

- Redeploy: nova tentativa de publicação da matéria ao vivo Palmeiras x Mamelodi Sundowns (#135); o deploy anterior falhou só no check do navegador.

- BravaTV: canal com mais de uma live simultânea mostra todas as transmissões na grade e no destaque (antes só a mais recente aparecia); o destaque vai para a live com mais audiência.

- Barra de rádio e TV: arraste com o mouse ou pela alça de toque sem disparar controles; posição local preservada entre páginas.

- Identidade do portal: Radar em Foco na capa, menus, artigos e PWA; rotas e nomes de rádio/TV preservados.

- Capa: uma manchete por cartão editorial, com atalho de seção preservado e vaga removida do destaque ao expirar.

- Radar: reportagem Grandes Pensadores em Filosofia, com fontes e traduções; reflexão sobre gratidão preservada no acervo.

- Marca do site renomeada para "Lindoq no Radar" (cabeçalho, títulos, rodapés, manifest e textos exibidos); menu com Radar, Rádio do Lindoq e TV do Lindoq. URLs, domínio e histórico de notícias mantidos.

- Menu superior com todos os temas visíveis no cabeçalho (sem agrupamento "Mais"): Cursos, Rádio Brava, Radar Brava, Radar do Esporte, Brava TV, Vagas, Radar Entretenimento, Radar Auto, Em alta, Filosofia e AtendeAI; desktop em duas linhas e mobile em grade.


- BravaTV: Play/Pausa e canais anterior/próximo nos dois players; menu Rádio Brava com estação, busca por nome e voz quando disponível. Ícone único nos controles de áudio e TV.

- BravaTV: a janela externa tenta iniciar o sinal oficial ao vivo quando o player está visível; se o som for bloqueado, tenta sem som e oferece um botão para ativá-lo. Janelas e controles da TV mais compactos, preservando espaço para o vídeo.

- O botão 📺 agora lista e reproduz somente vídeo oficial confirmado ao vivo, sem reprises ou fallback para rádio.

- Radar: arquivo cronológico paginado e recuperação dos links antigos sem ampliar o feed da capa.

- Botões e menus ganharam ícones contextuais decorativos sem alterar nomes acessíveis ou ações.

- O menu Apoie via Pix abre o QR estático atual validado e o Pix Copia e Cola, com a confirmação do valor no banco.

- BravaTV: catálogo retira a CazéTV e destaca FIFA+ na DAZN, UEFA.tv e a lista oficial de emissoras da Champions como links externos.

- Radar: calendário da FIFA com Mundial Sub-17 e Copa Intercontinental, matéria em quatro idiomas e semifinais da CazéTV na BravaTV.

- BravaTV: hero preservado, tela cheia ajustada, miniatura persistente e troca entre sinais oficiais confirmados pela API.

- A capa troca a lupa por 📻 e a música ambiente por 🔊, com volume único para as rádios da barra, inclusive as da Brava TV.

- Restaurado o player integrado da Brava TV nas três páginas, sem atalhos que abrem outra aba nem sinais da CazéTV indisponíveis.

- Brava TV dos dois Radares: área Rádios de Goiás com áudio ao vivo da Bandeirantes Goiânia e da Sagres 730.

- Nos dois Radares, o ícone 📻 ocupa o botão de busca no lugar da lupa, sem mudar a função.

- Radar de Noticias e Esporte: barra compacta de radio e TV com a semifinal da Copinha Feminina na CazeTV.

- Radar do Esporte: botão flutuante Brava TV, com player oficial de vídeo/narração e troca de sinal quando uma fonte falha.

- Botões: retorno visual ao pressionar, com contraste sem escala quando o usuário reduz movimentos.

- Navegação: menus nas páginas da Academy e do Radar seguem a paleta e os controles da capa, com suporte a teclado e movimento reduzido.

- Capa inicial: esteira de manchetes com temas, gesto no celular e navegação por teclado, sem rotação automática.

- Rádio Brava: player integrado aos dois Radares, com catálogo mundial, comandos por voz e modo automático opcional.

- Cada matéria do Radar tem endereço próprio e uma capa com manchete e resumo para compartilhar nas redes sociais.

- A varredura do radar agora aparece como marca d’água atrás da manchete principal e da lista de manchetes na capa.

- Ilustração com varredura de radar na capa e nos esportes; atalho verde para o WhatsApp e temas claro e escuro nos esportes.

- A capa prioriza Radar Brava e Radar do Esporte, mantendo o catálogo e o laboratório acessíveis.

- Catálogo: amplia a seleção do Aprenda Mais (MEC) e adiciona cursos da Escola Virtual.Gov (Enap), com links oficiais e certificado gratuito mediante conclusão.

- Radar: navegação pelas cinco regiões brasileiras com links compartilháveis e matérias regionais; o Radar do Esporte exibe a editoria de esportes sem alterar placares ou agenda.

- Radar do Esporte: seção do Goianão 2027 com 21 jogos da primeira fase e filtros para Vila Nova, Atlético-GO e Goiás; textos em branco no fundo escuro e destaque para a Copa Intercontinental de 2026.

- Radar do Esporte: agenda por competições, busca de clubes brasileiros e tabelas por pontos com cores e legenda. Ajusta o azul do Radar para um tom mais discreto.

- Radar do Esporte: lista ao vivo, agenda por clube e eventos por minuto, com indicação de dados indisponíveis ou desatualizados.

- Radar do Esporte: placares, agenda e resultados automáticos para Copa do Brasil e Brasileirão Séries A e B, com fonte visível. Retira o painel editorial da página pública e mantém os atalhos de rádio.

- Evita rolagem lateral no menu da Academy com o atalho Radar do Esporte, mantendo os controles acessíveis.

- Radar: linha fina opcional, crédito da fonte principal junto ao título e seção de canais verificados.

### Menu da Academy e do Radar

- Dá cores distintas aos atalhos e leva a navegação da Academy ao Radar, mantendo Inglês e Vagas. Substitui o acesso legado da Brava TV pelo link direto da Rádio Brava.

### Interações por notícia no Radar

- Adiciona **Curtir**, **Comentar** e **Compartilhar** abaixo de cada notícia no Radar, na lista e na matéria aberta. A curtida é única e reversível por conta confirmada e por notícia; os comentários ficam pendentes e só aparecem após aprovação.
- Compartilhar oferece atalhos para WhatsApp, Facebook e X, além de copiar o endereço específico ou abrir o menu do celular para outros apps, como o Instagram, quando disponível. Não exige entrar na BravaCode.

### Radar BravaCode: notícias originais

- Substitui a republicação automática de manchetes por curadoria própria, com fontes identificadas e datas. A edição separa Brasil e mundo nas editorias Política, Economia, Esportes, Tecnologia e IA.
- Fichas explicam o que aconteceu e por que importa. Destaques de última hora exigem verificação e deixam de ser exibidos quando perdem atualidade.

### Auditoria para renovação

- Medida a linha de base desktop e mobile, com evidências Playwright com e sem JavaScript. Identificado CLS móvel de 0,538 e ausência de build explícito. Nenhum código executável alterado nesta etapa.


### Interface e navegação da formação

- O cabeçalho compacto reúne as rotas, ajuda, idioma, instalação e tema. O menu responde a teclado, toque, mudança de largura e Escape. O atalho para o conteúdo mantém a aula ou o catálogo aberto.
- A página inicial abre a próxima aula de Python a partir do progresso do aluno, indica o total concluído e oferece busca no currículo.
- O tema inicial segue o dispositivo. A página principal e a sala de estudo respeitam a preferência salva. O cache da PWA inclui os novos módulos.
- A suíte de interface cobre cinco larguras, os dois temas, escrita da direita para a esquerda, foco, busca e uso offline. ESLint verifica o JavaScript do projeto.

### Conta e sincronização

- O acesso opcional passa a usar Supabase Auth e políticas por linha no Postgres. Inclui confirmação, redefinição de senha e progresso por conta.
- A primeira conta confirmada incorpora os estudos locais existentes. Ao trocar de conta, o navegador salva o rascunho da área anterior e abre a área da conta atual.

### Marco de auditoria

- Inventário da arquitetura existente e etapas do catálogo, da sincronização, dos certificados e da gestão de conteúdo registrados no roteiro.
- Verificação no Edge das 55 unidades complementares, incluindo envio de respostas, critérios de projetos e recuperação do progresso local.

### Projeto final e verificação das unidades

- A primeira unidade do projeto final usa uma ficha de curso e três testes de aceitação sobre duração, informação ausente e encaminhamento à secretaria. Cada formulário de produção escrita mostra a orientação de cada campo.
- As unidades complementares mostram o que falta para avançar desde a primeira abertura.

### Práticas e avaliações

- As 40 aulas de Python passam a abrir com um desafio por resolver. Os 140 casos executam o código com dados definidos pela aula e mostram o resultado esperado, o observado e uma dica para a próxima tentativa.
- A aula de prioridade cobre limites, texto inválido, entrada vazia e atendimento pelo terminal. Os questionários das aulas 11 a 40 usam perguntas específicas sobre o conteúdo.
- Nas unidades complementares, a correção indica a primeira etapa fora de ordem, aceita números com vírgula decimal e separa a entrega escrita da decisão sobre um caso. O JSON de triagem valida os campos e a faixa de prioridade.
- As respostas de exemplo do terminal aparecem junto à pergunta. Progresso e rascunhos continuam associados aos mesmos identificadores de aula.

### Catálogo e identidade visual

- Os 12 módulos passaram a usar tons distintos, cabeçalhos compactos, setas de expansão, progresso e acesso direto à próxima aula ou unidade.
- Paleta vermelha nos temas claro e escuro, incluindo os ícones da PWA e a marca dos certificados.
- Livros e leituras aparecem em lista expansível, com títulos e links no próprio módulo.

### Revisão local de 2026-11-28

- Terminal interativo para input(), respostas preparadas, autocompletar, download do código e limite automático de execução.
- Testes Python para as 40 aulas, códigos iniciais para os cinco projetos e exame final, com exemplos preservados.
- Guias gratuitos, documentação aberta, licenças MIT e CC BY 4.0 e fluxo de testes no GitHub Actions.
- Configuração Pix fora do Git, com suporte a QR fornecido pela instituição recebedora e sugestões de R$ 5, R$ 10, R$ 20 e R$ 50.
- Servidor local com cabeçalhos para o terminal, ajustes no cache PWA e proteção adicional no Worker.
- IDs de aulas e chaves de progresso e rascunhos preservados.
- Verificação local concluída com 24 testes JavaScript, 40 soluções aprovadas em CPython e Pyodide, entrada interativa no Edge, abertura offline do shell e certificado de teste em uma página.

### Adicionado
- Apoio voluntário Pix configurado com chave por e-mail, valores sugeridos de R$ 10, R$ 20, R$ 30 e R$ 50, campo para outro valor e confirmação do recebedor.
- 55 laboratórios interativos originais nas unidades complementares, com cenários, folhas de trabalho, sequenciamento, cálculos, feedback individual e salvamento automático dos rascunhos.
- Conclusão de unidade condicionada à prática e ao questionário; projetos também exigem revisão dos critérios de entrega.
- Rascunhos dos laboratórios preparados para sincronização em conta Firebase junto ao progresso já concluído.
- Paletas claro/escuro refinadas, controles com contraste/foco explícitos e terminal adaptado ao tema.
- Comemoração de conclusão com confetes e mensagem acessível, respeitando `prefers-reduced-motion`.
### Preparado
- Cadastro e login BravaCode por e-mail e senha exclusiva, com redefinição de senha.
- Sincronização de aulas concluídas e rascunhos via Firebase Authentication e Cloud Firestore.
- Regras Firestore limitam os dados à conta autenticada, com e-mail confirmado.
- Mesclagem do progresso local legado com a conta sem apagar aulas concluídas.
- Atualização do estado de verificação de e-mail sem exigir novo login.
- Conteúdo original para os 11 módulos restantes: 55 unidades, questionários com feedback, dicas e projeto obrigatório por curso.
- Catálogo com horas curriculares, progresso por unidade e leituras de livros/autores com indicação de acesso gratuito ou comercial.
- Busca, progresso local e sincronização preparados para reconhecer todas as unidades do currículo.

### Corrigido
- Botões do tema escuro usam superfícies mais escuras e contornos visíveis.
- Texto e fundo do botão de avanço desativado recebem cores distintas.
- Hover dos módulos expandidos reforça a área interativa.

### Pendente para ativação
- Criar/configurar projeto Firebase no plano Spark, habilitar autenticação por e-mail/senha, criar Firestore, publicar firestore.rules, permitir os domínios e preencher a configuração pública do app Web em config.js.
- Validar cadastro, confirmação de e-mail, login, redefinição e sincronização entre dispositivos com um projeto Firebase real.
- Publicar o site somente após autorização. O login em vários dispositivos exige o site e o backend online.

### Validação atual
- 22 testes automatizados passaram, incluindo a cobertura dos 55 laboratórios, idiomas, elegibilidade de certificados e preservação do progresso.
- Os 15 arquivos JavaScript passaram em `node --check`; manifesto e ícones PWA foram validados e os arquivos principais responderam HTTP 200 no servidor local.
- Interface conferida no navegador em desktop e em viewport móvel de 390 × 844 px; os idiomas alternativos mostram o aviso de que currículo e exercícios seguem em pt-BR.
- Certificados são liberados somente após completar todas as unidades requeridas. A tela bloqueada foi conferida; a impressão/PDF final ainda depende de validação com conclusão real de um curso.
- Progresso existente conferido após atualização do cache: 8 horas e 1 unidade complementar concluída preservadas.
- Login e sincronização remotos ainda não foram validados de ponta a ponta por falta da configuração e do projeto Firebase.

## [0.4.0] - 2026-11-27

### Adicionado
- Certificado imprimível por módulo e certificado geral de 480 horas após concluir todas as unidades requeridas; impressão ou exportação PDF com escopo e limites explicitados.
- Cabeçalho, navegação, busca, página inicial, introdução do catálogo e instruções de instalação localizados em dez idiomas: pt-BR, en, es, ru, hi, zh-CN, ar, fa, id e am; o aviso informa que as aulas continuam em pt-BR.
- PWA instalável com manifesto, ícones de instalação, cache local do app shell e instruções para Android, iOS e desktop.
- Trilha de Python ampliada para 40 aulas com conteúdo original em português brasileiro.
- Laboratórios Pyodide com editor CodeMirror, critérios de saída individuais, questionários, dicas progressivas, autosave e controles de execução.
- Busca no catálogo, tela de progresso local, temas claro/escuro e layout responsivo.
- Testes automatizados para currículo, compatibilidade de progresso, questionários e critérios do laboratório.
- Documentação de referências, licenças, execução local, testes e funcionalidades futuras.

### Preservado
- Identificadores e progresso legado das aulas python-01 a python-10.
- Plano curricular de 480 horas distribuído em 12 módulos.
- Runtime Pyodide 314.0.8 e execução isolada em Web Worker.

### Validação da versão 0.4.0
- 10 testes automatizados passaram.
- As 40 amostras de aula foram executadas com Pyodide no navegador e atenderam aos critérios de saída.
- Layout conferido em desktop e viewport móvel de 390 × 844 px sem rolagem horizontal.
- Nenhuma publicação externa foi feita.



### Correções de renovação (cópia local)

- Conteúdo estático, metadados, sitemap e build separado. Menu de apoio unificado com compatibilidade com o link antigo.
- Aviso MEC, controles acessíveis, comportamento PWA e preferência de tema revisados. A sala passou a oferecer guias originais nos mesmos percursos.
- Doações continuam opcionais. Disponibilizados QR bancário por configuração e verificador de certificados assinados pela equipe, sem emissão automática baseada em dados locais.

### Capa e testes da renovação

- Capa original com notícias na frente, trilhas, laboratório, progresso, certificados, apoio e FAQ. Base escura e modo claro preservado.
- Playwright cobre navegação, tema, idioma, PWA, QR/cópia Pix com dados de teste e execução real do laboratório.
- Lighthouse da home: desempenho desktop 96 → 99, mobile 71 → 95; acessibilidade, boas práticas e SEO 100 nos dois perfis. Não publicado.

- Radar do Esporte: capa inferior duplicada removida; cabeçalho e atalhos preservados.

- Radar do Esporte: novo painel com classificação e agenda lado a lado, escudos nos jogos, filtros Próximos/Encerrados e atalhos do Goianão.

- Champions League 2026/27: 144 jogos da fase de liga, filtros por rodada e clube, datas do mata-mata e acesso ao calendário atualizado.
