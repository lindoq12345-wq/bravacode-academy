# BravaCode Academy 0.4.0

Plataforma educacional gratuita com interface parcialmente localizada em português brasileiro, inglês, espanhol e idiomas de países BRICS. As aulas e exercícios originais seguem disponíveis em português brasileiro nesta etapa. Inclui catálogo curricular, progresso local, laboratório Python, certificados imprimíveis por conclusão e versão web instalável (PWA).

## Executar localmente no Windows

Com Node.js 22 ou mais recente, execute `npm start` na pasta do projeto e abra [BravaCode local](http://127.0.0.1:3001/). O servidor estático ativa os cabeçalhos exigidos para responder ao `input()` durante a execução. Sem esses cabeçalhos, preencha as respostas antes de executar.

Para escolher outra porta no PowerShell, use `$env:BRAVACODE_PORT=3002` antes de `npm start`. O aplicativo não exige `npm install`. A primeira execução do Python e o editor avançado precisam de internet para carregar as dependências.

## Currículo

A formação planejada tem 480 horas em 12 módulos. O módulo de Python corresponde a 40 horas e contém 40 aulas originais em português: teoria, oficinas guiadas, laboratórios, revisões, cinco projetos obrigatórios, desafio, revisão de projetos e exame final. Os outros 11 módulos somam 440 horas e têm cinco unidades cada, com teoria, prática, questionários com feedback, critérios de entrega para projetos e leituras indicadas por livro/autor. O progresso de todas as unidades é salvo e pode ser sincronizado na conta quando o Supabase estiver conectado.

As aulas preservam os identificadores das dez lições anteriores. Cada aula de Python inclui explicações, prática, código inicial, dicas progressivas, três questões e critérios de saída. O progresso local é salvo no navegador; uma aula Python só conclui após passar pelo laboratório e pelo questionário. Nos outros cursos, a conclusão exige a prática e o questionário. Os projetos também exigem conferência dos critérios de entrega.

## Cursos complementares

O catálogo inclui Fundamentos de IA, LLMs e prompts, IA local com Ollama, RAG e bancos vetoriais, agentes autônomos, arquitetura multiagente, automação multiplataforma, APIs e MCP, segurança e testes, LLMOps e publicação, e o Projeto Final Profissional. As unidades apresentam conceitos em texto original, atividade guiada, dicas sob demanda e avaliação automática. Cada uma das 55 unidades complementares agora inclui um laboratório mão na massa: análise de cenários, construção de artefatos, ordenação de etapas ou cálculo aplicado. O aluno recebe feedback por item, pode salvar o rascunho automaticamente e precisa verificar a prática e passar no questionário; projetos também pedem conferência dos critérios. Nas 20 atividades de produção escrita, o aluno registra o artefato e resolve um caso de aplicação. O sistema verifica o preenchimento, a estrutura de JSON quando solicitada e a decisão do caso. A revisão do mérito da justificativa cabe ao aluno. Leituras opcionais mostram título, autores e disponibilidade: livros gratuitos e documentação oficial aparecem junto a obras comerciais, sem condicionar o curso à compra.

Em **Cursos → Arquitetura de Software com IA**, o aluno percorre quatro aulas existentes sobre LLMs, RAG, MCP e supervisão de agentes. Em um laboratório com matrículas fictícias, escolhe a fonte, simula uma consulta e decide como responder quando há um horário confirmado, um pedido de troca ou uma falha na ferramenta. O exercício funciona no navegador, sem conta ou chave de API.

Em **Cursos → Automação com IA na prática**, cinco oficinas acompanham uma biblioteca fictícia da pauta de divulgação à revisão editorial. O aluno pode testar a triagem no navegador, baixar o fluxo para o n8n e escolher entre 12 desafios de portfólio com critérios de verificação. A página reúne também cursos complementares de quatro instituições. Os desafios são opcionais e as aulas vinculadas aproveitam o progresso do currículo.

As etapas não são certificações profissionais. Ao concluir todas as unidades obrigatórias de um curso, a página de Progresso libera um comprovante gratuito de conclusão de curso livre, gerado localmente para imprimir ou salvar em PDF. O certificado da formação completa exige concluir as 55 unidades complementares e as 40 aulas de Python. O aluno digita o nome no momento da emissão, sem criar conta. O documento não é diploma reconhecido pelo MEC, não possui verificação pública nesta versão e não mede o tempo efetivamente estudado. A carga horária é estimativa curricular. Os preços sugeridos em Planos não ativam pagamentos nem alteram a emissão gratuita atual.

## Laboratório Python

O Pyodide 314.0.8 executa Python real em um Worker dedicado. Cada execução recebe variáveis novas. O editor CodeMirror 5.65.21 oferece numeração, destaque de sintaxe e sugestões por Ctrl+Espaço. Se o editor avançado estiver indisponível, a área de texto continua funcional.

Ctrl+Enter executa e Ctrl+Shift+Enter verifica. O terminal aceita respostas interativas para `input()` quando o navegador permite memória compartilhada. O aluno também pode preparar uma resposta por linha, baixar o rascunho em `.py`, pedir dicas e reiniciar o código ou o ambiente.

As 40 aulas começam com código para completar. O botão **Verificar meu código** executa casos independentes em Python com entradas próprias e exibe, por caso, o valor esperado, o resultado observado e uma dica quando é preciso corrigir. Abaixo dos casos há uma ajuda expansível com a solução completa de referência e um botão para copiá-la ao editor. **Executar** usa as entradas escolhidas pelo aluno e mostra a sessão no terminal. Cada teste dispõe de um diretório temporário próprio. Em 14 aulas, o verificador substitui a amostra inicial por outra lista numa cópia temporária do programa para verificar se a regra funciona com dados diferentes. A segunda lista fica visível no enunciado do teste. Rascunhos anteriores continuam acessíveis, inclusive para quem prefere recomeçar pelo novo código inicial. O laboratório limita a saída a 30.000 caracteres e interrompe uma execução após 12 segundos fora da espera por entrada. O editor salva os rascunhos no navegador. Use dados fictícios.

Nas 55 unidades complementares, a seção expansível de ajuda exibe o gabarito do questionário e da prática interativa, incluindo as justificativas, resultados e sequências esperadas. Atividades abertas mostram exemplos de referência, não uma resposta única. O botão **Copiar gabarito** copia o conjunto para colar em outro local.

Materiais gratuitos: [guia de revisão de Python](./GUIA-PYTHON.md), [oficina de engenharia web](./GUIA-ENGENHARIA-WEB.md) e [oficina de automação e IA local](./GUIA-AUTOMACAO.md).

## Testes e verificação

- `npm test` roda a suíte JavaScript usando o Node.js.
- `npm run test:python` executa o mesmo avaliador do navegador no Python 3. Confere as 40 soluções de referência, reprova os 40 códigos iniciais e verifica casos como uma função vazia, limites incorretos, uma implementação alternativa e uma suíte de testes sem asserções úteis.
- O GitHub Actions está configurado para rodar ambas as suítes quando a revisão for publicada no repositório.

A auditoria local também verifica o Worker real no navegador. Consulte o relatório de validação desta revisão para resultados e limites.

## Progresso, contas e sincronização

Sem uma conta configurada, o progresso e os rascunhos ficam neste navegador; limpar os dados do site, perder o aparelho ou mudar de máquina pode impedir a recuperação desses dados. O projeto inclui cadastro e login por e-mail e senha, recuperação de senha e sincronização de aulas concluídas e rascunhos via Supabase Auth e Postgres. Esse acesso fica desativado até conectar um projeto Supabase e aplicar as regras de acesso. O serviço não solicita nem usa a senha da caixa de e-mail: cada aluno cria uma senha exclusiva da BravaCode.

Com backend configurado e o site acessível pela internet, o aluno poderá entrar de outros dispositivos e retomar de onde parou. O endereço local 127.0.0.1:3001 só funciona no próprio computador. A revisão local atual aguarda publicação.

Verificação pública de certificados, perfil público, fórum, professor com IA, apostilas e videoaulas seguem no roteiro. Os módulos atuais são cursos textuais e práticos; ferramentas visuais no-code avançadas continuam fora do escopo publicado. A página “Planos” apresenta preços de referência e um simulador ilustrativo; certificados pagos, certificação conveniada, assinatura Premium e contratação empresarial não estão disponíveis. A página “Apoie” aceita uma chave Pix configurável, com valores sugeridos e campo para outro valor. Essa contribuição manual não é cobrança integrada nem libera benefícios educacionais; o pagador confirma recebedor e valor no aplicativo do banco.

## Planos, pagamentos e certificados

Os preços de referência e a premissa da taxa do simulador estão em `monetization.js`, em centavos e percentual. O simulador estima quantidades e valores, não registra vendas e não considera impostos, custos ou participação de parceiros. O certificado conveniado permanece desabilitado porque não há instituição ou acordo configurado. O preço ali exibido é apenas cenário hipotético.

O projeto é uma aplicação estática, sem backend de pedidos/pagamentos e sem provedor configurado. Não há checkout, cobrança recorrente, confirmação financeira por webhook ou emissão de certificado pago. O comprovante local existente continua gratuito, não é uma credencial verificada e não prova pagamento ou identidade. Não se deve apresentar qualquer reconhecimento acadêmico nem divulgar parceria antes da formalização correspondente.

Para produção, será necessário escolher e implementar um backend confiável, autenticação e autorização para pedidos, preços calculados no servidor, armazenamento seguro de segredos fora do navegador, provedor e validação criptográfica de webhook com idempotência e estados de pedido. A emissão pública precisará persistir de forma segura a conclusão e a avaliação, criar um identificador imprevisível, evitar duplicidade e permitir revogação. A verificação pública deve revelar somente curso, carga horária cadastrada, data e validade, sem dados pessoais desnecessários. Cobranças conveniadas exigem configuração explícita da instituição, do curso e dos termos acadêmicos; nenhuma está ativa neste projeto.

## Ativar conta Supabase

A BravaCode pode usar o plano gratuito para autenticação e sincronização. A ativação depende de um projeto Supabase acessível. Consulte as [cotas do plano gratuito](https://supabase.com/pricing).

1. Crie ou selecione o projeto gratuito. Execute o arquivo supabase-schema.sql no SQL Editor para criar a tabela e limitar cada aluno aos próprios dados.
2. Em Authentication, habilite e-mail e senha, mantenha a confirmação do e-mail e defina o mínimo de 12 caracteres. Configure a URL do site e permita http://127.0.0.1:3001/ e https://bravacode-academy.vercel.app/ como destinos de retorno.
3. Preencha url e publishableKey em config.js com os dados públicos do aplicativo. Use a chave publishable. As chaves secretas e credenciais SMTP ficam nos respectivos painéis.
4. O serviço padrão de e-mail do Supabase entrega somente aos destinatários autorizados da equipe. Configure um SMTP próprio antes de abrir o cadastro ao público. Confira o cadastro, a confirmação, a recuperação da senha e a sincronização com duas sessões independentes. [Documentação de SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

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

Copie `pix.example.json` como `pix.local.json` e informe a chave destinada à divulgação e o nome do recebedor. Para exibir um QR, gere um QR estático de valor livre no aplicativo da instituição recebedora, confirme o conteúdo e use `pix-qr.png` junto de `"qrImage": true`. Veja as [orientações do Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/pix-cobranca).

Esses dois arquivos ficam fora do Git e do envio pelo CLI da Vercel. Habilite a configuração em um ambiente público só se esses dados forem destinados à divulgação. O navegador precisa receber os dados para apresentar a chave e o QR.

## Publicação

A versão anterior está em [bravacode-academy.vercel.app](https://bravacode-academy.vercel.app/). A revisão local foi preparada para hospedagem estática. Veja a configuração dos cabeçalhos em `vercel.json` e revise os arquivos enviados antes de publicar.
