# Rádio Brava nos Radares

O Catálogo Rádio Brava é um projeto independente. Os Radares de Notícias e Esporte incluem um player nativo; o menu da Academy leva ao player de notícias. A ponte da Academy consulta apenas os endpoints públicos de estações e países da Rádio Brava, com filtros limitados. Ela não comenta, altera, nem replica a base do catálogo. O áudio HTTPS segue da emissora diretamente ao navegador.

- **Pedir por voz:** abre o reconhecimento do navegador somente ao pressionar o botão. Os comandos em português incluem “tocar jazz do Brasil”, “tocar Rádio Cultura”, “próxima rádio”, “parar” e “retomar”. O navegador pode recorrer a um serviço de reconhecimento. A Academy não grava o áudio nem guarda transcrições.
- **Alternativa:** nome, país e gênero podem ser escolhidos sem microfone. Se o navegador bloquear o início do áudio, use o controle Play.
- **Modo automático:** ativação voluntária e preferência local. No player aberto, toca o primeiro resultado e tenta outras estações se uma falhar. Não força som na capa antes de abrir o player.
- **Alexa:** continua independente, no endpoint HTTPS original da Rádio Brava, com seu modelo de voz e o ID da skill. O site não manda um Echo tocar por conta própria.
- **Etapa posterior:** confirmar reprodução nos dois Radares em produção antes de redirecionar a página inicial antiga da Rádio Brava. Preservar o projeto, as APIs e a rota Alexa; não substituir todos os caminhos do domínio por um redirecionamento.

## Rádio e TV no Radar em Foco

A capa, Notícias, Esporte e TV compartilham a barra de mídia. Em **Rádios do mundo**, o seletor mostra os países e territórios distintos com nome disponível. A contagem vem da API e pode mudar. É possível filtrar por país, nome e gênero, carregar mais resultados e voltar ao catálogo em **Ver todas**. A busca por voz reconhece também os nomes em português da lista carregada.

**Rádios de Goiás e do Brasil** usa as emissoras de áudio da grade local em `bravatv-esportes.json`. Se a consulta inicial ao catálogo falhar, a grade continua disponível. A Rádio Brava e a rota de voz da Alexa mantêm seus serviços atuais.

O navegador guarda o identificador da estação, o código do país filtrado e o identificador do vídeo depois de detectar progresso. A restauração depende da disponibilidade do item na lista carregada. Não salva endereços de transmissão ou consultas de voz.

A TV reúne transmissões simultâneas por canal, elimina repetições e verifica se cada vídeo está ao vivo e permite incorporação. Se o sinal não avançar em 12 segundos ou congelar por 25 segundos, o player procura outra transmissão confirmada, que pode ser de outro canal. A rádio só avança sozinha com **Tocar automático** ligado. A pausa e o bloqueio de reprodução pelo navegador interrompem a troca automática.
