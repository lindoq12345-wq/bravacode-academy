# Rádio Brava nos Radares

O Catálogo Rádio Brava é um projeto independente. Os Radares de Notícias e Esporte incluem um player nativo; o menu da Academy leva ao player de notícias. A ponte da Academy consulta apenas os endpoints públicos de estações e países da Rádio Brava, com filtros limitados. Ela não comenta, altera, nem replica a base do catálogo. O áudio HTTPS segue da emissora diretamente ao navegador.

- **Pedir por voz:** abre o reconhecimento do navegador somente ao pressionar o botão. Os comandos em português incluem “tocar jazz do Brasil”, “tocar Rádio Cultura”, “próxima rádio”, “parar” e “retomar”. O navegador pode recorrer a um serviço de reconhecimento. A Academy não grava o áudio nem guarda transcrições.
- **Alternativa:** nome, país e gênero podem ser escolhidos sem microfone. Se o navegador bloquear o início do áudio, use o controle Play.
- **Modo automático:** ativação voluntária e preferência local. No player aberto, toca o primeiro resultado e tenta outras estações se uma falhar. Não força som na capa antes de abrir o player.
- **Alexa:** continua independente, no endpoint HTTPS original da Rádio Brava, com seu modelo de voz e o ID da skill. O site não manda um Echo tocar por conta própria.
- **Etapa posterior:** confirmar reprodução nos dois Radares em produção antes de redirecionar a página inicial antiga da Rádio Brava. Preservar o projeto, as APIs e a rota Alexa; não substituir todos os caminhos do domínio por um redirecionamento.
