# Changelog

Mudanças relevantes da BravaCode Academy são registradas neste arquivo.

## [Unreleased]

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


