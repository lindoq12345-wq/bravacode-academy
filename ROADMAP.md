# Roteiro

## Prioridade editorial

- [x] Permitir mover a barra de mídia com mouse ou toque, sem interferir nos cliques.

- [x] Atualizar a identidade editorial do portal para Radar em Foco sem mudar endereços.

- [x] Exibir manchetes nas cinco editorias da capa sem duplicar itens nem perder seus atalhos.

- [x] Classificar filosofia no Radar e publicar reportagem autoral de Grandes Pensadores como destaque editorial.

- BravaTV: Play/Pausa e canais anterior/próximo nos dois players; menu Rádio Brava com estação, busca por nome e voz quando disponível. Ícone único nos controles de áudio e TV.

- BravaTV: a janela externa tenta iniciar o sinal oficial ao vivo quando o player está visível; se o som for bloqueado, tenta sem som e oferece um botão para ativá-lo. Janelas e controles da TV mais compactos, preservando espaço para o vídeo.

- [x] Separar rádio e TV da barra, verificando sinais oficiais e descartando reprises.

- [x] Preservar matérias e links antigos além das 100 entradas do feed, com arquivo paginado.

- [x] Indicar FIFA+ e UEFA.tv na agenda e no catálogo, sem incorporar sinal não verificado.

- [x] Unificar os ícones dos controles no site e oferecer o QR e o Pix Copia e Cola pelo menu em todas as áreas.

- [x] Integrar jogos da FIFA à seção de Notícias e ao catálogo compartilhado da BravaTV, sem apresentar agenda como transmissão ao vivo.

- [x] Unificar a janela do hero da BravaTV com a barra do Radar do Esporte e testar o tamanho do quadro em tela cheia.

- [x] Compactar a barra da capa e oferecer controle único de volume para as rádios, sem alterar a busca.

- [x] Manter a Brava TV no player salvo, sem redirecionar para o YouTube nem relistar sinais indisponíveis.

- [x] Agrupar os sinais oficiais de áudio ao vivo da Bandeirantes Goiânia e Sagres 730, sem vídeos gravados.

- [x] Unir o ícone de rádio ao botão de busca para encurtar a barra dos dois Radares sem mudar sua função.

- [x] Unificar o visual da barra de Rádio e TV no Radar de Notícias e no Esporte, com a semifinal oficial da Copinha Feminina nos dois catálogos.

- [x] A capa reaproveita a barra compacta e prioriza a edição nova das 7h de Brasília; notícias de última hora válidas conservam prioridade.

- [x] Adicionar janela nativa fora do Radar para vídeos nos navegadores compatíveis; manter miniatura interna quando indisponível.

- [x] Encurtar a barra de mídia do Esporte com ícone de rádio e alvos de toque preservados.

- [x] Separar as rádios por região de jogos e reprises na Brava TV; usar só fontes oficiais verificadas e não presumir cobertura contínua de futebol.

- [x] Unificar Rádio e TV no Esporte, com leitura na própria página sem mudar as proteções do site.

- [x] Adicionar Brava TV compacta ao Radar do Esporte, sem alterar o player da Rádio Brava. Atualizar os IDs das partidas conforme a programação oficial; sem redirecionamento externo.

- [x] Oferecer retorno visual ao pressionar controles, sem mudar suas ações.

- [x] Aplicar a identidade visual da capa aos menus da Academy, notícias, esportes e carreira.

- [x] Esteira na capa inicial com Tecnologia, Brasil e Esportes, respeitando movimento reduzido.

- [x] Gerar automaticamente a prévia de compartilhamento de cada matéria com sua manchete e resumo.

- Preservar contraste nos dois Radares e manter a imagem de radar funcional sem depender de serviços externos.

- Manter Radar Brava e Radar do Esporte em primeiro plano. Preservar os cursos e o laboratório como recursos da Academy.

## Goianão

- Conferir a tabela oficial da FGF quando datas e horários das sete primeiras rodadas forem detalhados.

## Cobertura de campeonatos e clubes

- Atualizar periodicamente o índice dos campeonatos disponíveis, que inclui acervos históricos. Usar a classificação por grupo da fonte sem presumir zonas, temporadas ou pontos. Exibir uma alternativa quando não houver dados.

## Placar automático do Radar do Esporte

- A agenda por clube e o minuto a minuto usam SportScore com crédito visível. Mostrar explicitamente faltas de cobertura, e preservar os placares por campeonato como alternativa.

- Acompanhar o funcionamento do painel Football Mania em português, sem cadastro dos visitantes, e identificar na página a fonte, a cobertura e os links de alternativa. O banco anterior permanece intacto.

## Navegação do Radar do Esporte

- Validar que a nova rota, o tema e a conta ficam acessíveis sem rolagem lateral no desktop, e que o menu de celular continua funcionando.

## Capacitação em plataformas públicas

- Conferir turmas sucessoras do Aprenda Mais e manter os requisitos e links oficiais da seleção da Escola Virtual.Gov.

## Formato das notícias e canais

- Ampliar a cobertura das cinco regiões com fatos verificáveis, preservando a classificação nacional e os links. A seção esportiva reaproveita a edição única.

- Manter títulos e resumos autorais, com fonte principal visível. Só mostrar o atalho de seguir no WhatsApp após verificar o endereço oficial do canal do Radar.

## Menu compartilhado da Academy e do Radar

- Manter os atalhos principais consistentes em ambos os cabeçalhos, com contraste nos temas, navegação por teclado e Rádio Brava como único link de mídia ao vivo.

## Interações da comunidade por notícia

- Curtir, comentar e compartilhar abaixo de cada notícia do Radar, na lista e na matéria aberta, mantendo o conteúdo editorial, a navegação e o aviso do MEC. Curtir e comentar exigem conta confirmada; ler comentários aprovados e compartilhar não exigem login.
- O identificador estável separa a atividade de cada notícia. Há análise prévia de cada comentário, sem exibir nome, e-mail ou identificador da conta. Notificações, interações nas aulas e painel de moderação não fazem parte desta etapa.
- Antes de liberar: confirmar o processo de moderação, aplicar a migração autorizada no ambiente correto, verificar duas contas de teste e os fluxos sem conta, e rodar as três verificações do GitHub antes do deploy. A validação local não altera a produção.
- Validação local: lint e build passaram, 63 testes JavaScript, 4 testes de currículo Python (140 casos), 19 testes de navegador no build, incluindo o Worker Python real, e duas suítes SQL no PostgreSQL descartável (PGlite com Auth e Storage simulados). A ativação em produção não foi feita.
- Links para matérias só abrem enquanto a notícia estiver disponível no Radar. Para conservar links de publicações antigas, é preciso manter um arquivo editorial em etapa futura.

## Radar BravaCode: curadoria diária

- A edição publicada usa títulos e resumos originais, sem importar texto ou imagem da imprensa. Cada notícia registra a fonte e a data. Atualizações corrigem o fato sem apagar o contexto.
- A apuração recorrente prepara rascunhos em português com fontes primárias; publicação, push ou deploy obedecem à autorização de Lindomar. Não confundir agendamento de rascunhos com publicação automática.
- Validação local: lint e build passaram, 55 testes JavaScript, 4 testes de currículo Python (140 casos) e 16 testes de navegador no build, incluindo execução real do Worker Python com os arquivos oficiais do Pyodide.

## Renovação local: linha de base

Auditoria registrada em AUDITORIA.md. Lighthouse: desktop 96/100/100/100 e mobile 71/100/100/100 (Performance/Acessibilidade/Boas práticas/SEO). O lint e os testes passaram; a base não tem script de build. Prioridades: HTML sem JS, estabilidade da capa, apoio único, acessibilidade e segurança da verificação pública.


## Auditoria da etapa de interface

A base desta etapa foi o commit `2b064d8` da branch `main`. A aplicação usa HTML, CSS e módulos ES nativos, rotas por fragmento, um service worker e uma função na Vercel que entrega a configuração pública do Supabase. CodeMirror oferece o editor e Pyodide executa Python em um Web Worker. O catálogo contém 40 aulas de Python e 55 unidades em outros 11 módulos. A suíte de referência passou em 39 testes JavaScript e 140 casos didáticos de Python antes da edição.

Na inspeção de dezembro, o projeto Supabase conectado apresentava 14 tabelas no esquema `public`, incluindo `student_progress`. A rota de configuração em produção devolveu HTTP 200 com os dois campos públicos preenchidos. Ainda falta validar cadastro, confirmação de e-mail, recuperação e sincronização entre duas sessões de aluno.

| Área | Resultado observado | Critério da próxima verificação |
| --- | --- | --- |
| Navegação e tema | Cabeçalho de 220 px a 390 px de largura na base. A nova versão mede 61 px. A página de 768 px passou de 914 px de largura de conteúdo para 768 px. | Repetir os testes de 320 a 1280 px e o percurso por teclado a cada mudança no cabeçalho. |
| Entrada no currículo | Busca ligada às aulas existentes e cartão que abre a primeira aula de Python pendente. | Conferir as situações de progresso vazio, parcial, completo e a navegação offline. |
| Laboratório e currículo | Execução Python no dispositivo, exercícios e entregas com critérios existentes. | Expandir o catálogo por trilha, com material original, testes e projeto avaliável antes da publicação de cada curso. |
| Conta, emissão e administração | Há modelos no banco, certificado local imprimível e ajuda por respostas prontas. | Validar contas entre aparelhos. Implementar emissão verificável e autorização administrativa antes de abrir as interfaces públicas. |

A validação de interface usou Chromium com dimensões de celular, tablet e desktop. Testes com leitor de tela, Android físico e Windows físico continuam pendentes.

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

1. **Validar o ciclo de vida das contas.** Confirmar cadastro, confirmação de e-mail, recuperação e sincronização em duas sessões independentes de teste. Documentar retenção e exclusão de dados e revisar os limites de requisições antes de ampliar o uso.
2. **Completar a integração dos dados da plataforma.** Usar os modelos normalizados já preparados para histórico, avaliações e entregas; definir consentimento e retenção antes de sincronizar esses dados. Adicionar perfil e portfólio como recursos opcionais.
3. **Proteger operações administrativas.** Implementar edição administrativa somente após definir autorização por papel, trilha de auditoria, retenção, privacidade e limites de uso.
4. **Emitir certificados verificáveis.** Criar emissão confiável no backend, com verificação pública por identificador revogável; o comprovante local atual continua sem verificação.
5. **Melhorar acompanhamento e prática dos alunos.** Adicionar favoritos, histórico associado à conta, desafios diários originais, preparação para entrevistas, algoritmos e estruturas de dados; definir regras transparentes antes de introduzir XP, níveis e conquistas.
6. **Expandir o currículo e os materiais.** Planejar trilhas de lógica, HTML/CSS, JavaScript/TypeScript, React/Next.js, SQL, back-end/APIs, engenharia de software e full-stack; depois trilhas separadas de Java/C#, mobile, Git/Linux, Docker/DevOps, cibersegurança, IA/ML e idiomas. Ampliar oficinas executáveis e guias de FastAPI, Docker, Ollama, LangGraph, Langflow, Flowise, n8n, Dify e Node-RED. Publicar apostilas, e-books e videoaulas somente quando prontos.
7. **Preparar comunidade e divulgação.** Planejar fórum, revisão de traduções e reconhecimento de colaboradores. Anunciar o projeto apenas após aprovação do texto e dos materiais públicos.
8. **Avaliar um tutor opcional com Ollama.** Antes de implementar, definir critérios de qualidade, privacidade e confirmação explícita para qualquer envio de código ou histórico.

## Renovação: correções de base e serviços

- HTML legível sem JavaScript, metas sociais, URLs indexáveis, sitemap e build público por lista explícita. O aviso do MEC está em todas as páginas HTML.
- O histórico de links `#planos` redireciona para `#apoio`. O QR do banco é opcional e não há configuração real nesse trabalho. Confira a chave no app do banco antes de ativar.
- Verificação de assinaturas e emissão offline documentadas. Ativar a chave pública após aprovação, fazer emissão fictícia no ambiente publicado e revisar revogação e guarda da chave privada.
- Lint, build, 54 testes JavaScript e 140 casos Python passaram localmente. Sem alterações externas.

## Renovação: aferição final e próximos passos

- Capa escura original, temas persistentes, caminhos de estudo e navegação responsiva. HTML sem JavaScript e laboratório preservados.
- Lighthouse antes → depois (Performance/Acessibilidade/Boas práticas/SEO): desktop 96/100/100/100 → 99/100/100/100; mobile 71/100/100/100 → 95/100/100/100. Build, lint, 54 testes JS, 140 casos Python e 16 Playwright em dist passaram.
- Aguarda aprovação antes de push ou deploy. Em homologação, conferir Android físico, conta de aluno, conexão Supabase, Pix bancário real (se autorizado) e uma emissão assinada fictícia. O CLS móvel ainda pode baixar de 0,120 para 0,100 ou menos.

- Radar do Esporte: manter um único banner no topo, preservando os atalhos existentes.

- Painel esportivo: manter a cobertura das competições existentes e aplicar escudos de identificação só quando fornecidos pela fonte; preservar siglas e nomes como alternativa.

- Champions: revisar resultados da fase de liga após as novas rodadas; o painel Football Mania continua exibindo a agenda atualizada.
