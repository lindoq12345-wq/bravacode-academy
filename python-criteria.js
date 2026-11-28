// Cada caso executa o rascunho do aluno com dados conhecidos em um diretório novo.
const test = (label, expression, expected, hint, inputs) => ({ label, expression, expected, hint, inputs });
const output = (label, inputs, expected, hint) => test(label, "saida", expected, hint, inputs);
const call = (name, arg, result, hint) => test(name + "(" + JSON.stringify(arg) + ")", name + "(" + JSON.stringify(arg) + ")", result, hint);
const priorityCases = ["3", "1", "5", "0", "6", "alta", ""].map(value => {
  const valid = ["1", "3", "5"].includes(value);
  return { ...test("validar_prioridade(" + JSON.stringify(value) + ")", "impresso(validar_prioridade, " + JSON.stringify(value) + ")",
    valid ? "Prioridade registrada: " + value : "Prioridade inválida",
    valid ? "A faixa inclui os dois extremos. Imprima também o inteiro recebido." :
    /^\d+$/.test(value) ? "Confira as duas pontas do intervalo antes de registrar a prioridade." : "A conversão de texto pode lançar ValueError. Trate esse caso e avise quem digitou."),
    message: !valid };
});

const challenges = {
  "python-01": ["Receba nome e mensagem com duas leituras. Guarde-os em nome e mensagem, use a versão inteira 1 e mostre a saudação e o protocolo de atendimento.", [
    test("Dados de um segundo atendimento", "[nome, mensagem, versao]", ["Iara","Troca de turno",1], "Guarde cada resposta de input() na variável correspondente.", ["Iara","Troca de turno"]),
    output("Terminal de um atendimento novo", ["Caio","Pedido 42"], "Olá, Caio!\nSolicitação recebida: Pedido 42\nVersão do atendimento: 1", "Insira o nome na saudação e a mensagem na segunda linha.")]],
  "python-02": ["Leia uma mensagem. Encaminhe pagamento para revisão humana, atraso para entregas e os outros assuntos para atendimento geral. Aceite letras maiúsculas.", [
    ...[["PAGAMENTO duplicado","revisão humana"],["Atraso no pedido","entregas"],["Novo cadastro","atendimento geral"]].map(([input, area]) => output(input,[input],"Encaminhar para "+area,"Normalize o texto e confira a condição que escolhe o destino."))]],
  "python-03": ["Percorra as três mensagens do editor na ordem. Mostre a categoria e o texto de cada uma, separados por um travessão. Use Financeiro para pagamento, Entrega para atrasada e Geral para as demais.", [
    test("Três mensagens recebidas","len(mensagens)",3,"Conserve a fila do enunciado."),
    test("Linhas da fila na ordem de chegada","saida.splitlines()",["Geral — Quero saber do meu pedido","Financeiro — O pagamento não foi aprovado","Entrega — Minha entrega está atrasada"],"Classifique e imprima o item dentro do laço.")]],
  "python-04": ["Mude o status do chamado para em análise e acrescente Solicitação classificada ao histórico. Preserve a primeira etapa e imprima o status atualizado.", [
    test("Estado após a triagem","solicitacao['status']","em análise","Atualize a chave status do dicionário."),
    test("Histórico cronológico","historico",["Mensagem recebida","Solicitação classificada"],"Acrescente o registro ao final da lista."),
    test("Status exibido ao atendente","'Status: em análise' in saida.splitlines()",true,"Leia o novo status do dicionário ao imprimir.")]],
  "python-05": ["Implemente classificar(mensagem) e criar_resumo(cliente, mensagem). Pagamento vira Financeiro, atraso vira Entrega e os demais viram Geral. O resumo reúne nome e categoria.", [
    call("classificar","ATRASO","Entrega","Normalize a mensagem antes de procurar atraso."),call("classificar","Pagamento pendente","Financeiro","Procure pagamento em qualquer posição."),
    test("Resumo de uma nova cliente","criar_resumo('Eva', 'Cadastro')","Eva: Geral","Use o retorno de classificar ao montar o resumo.")]],
  "python-06": ["Uma atendente registra a urgência de um chamado. Complete validar_prioridade(valor). Para um inteiro de 1 a 5, imprima “Prioridade registrada: N”, trocando N pelo número. Para os demais valores, imprima “Prioridade inválida”. Se quiser explicar o motivo, acrescente dois-pontos e a explicação. Use a função para atender à entrada do terminal.", [
    ...priorityCases, output("Atendimento no terminal com a entrada 4",["4"],"Prioridade registrada: 4","Passe a resposta de input() à sua função.")]],
  "python-07": ["Monte relatorio com a quantidade de solicitações e a média dos tempos 12, 18, 15 e 9. Apresente o dicionário como JSON legível por outro programa.", [
    test("Dados calculados","relatorio",{solicitacoes:4,media_minutos:13.5},"Divida a soma pelo número de tempos."),
    test("JSON produzido no terminal","__import__('json').loads(saida)",{solicitacoes:4,media_minutos:13.5},"Use json.dumps para escrever JSON válido.")]],
  "python-08": ["Grave solicitacoes.csv em UTF-8 com os campos cliente, categoria e status. Registre Lia (Entrega, aberta) e Caio (Financeiro, em análise). Leia o CSV e imprima uma linha para cada chamado.", [
    test("Registros lidos do arquivo","list(__import__('csv').reader(__import__('pathlib').Path('solicitacoes.csv').read_text(encoding='utf-8').splitlines()))",[["cliente","categoria","status"],["Lia","Entrega","aberta"],["Caio","Financeiro","em análise"]],"Use o mesmo número de colunas nas três linhas."),
    test("Chamados apresentados","saida.splitlines()",["Lia — Entrega — aberta","Caio — Financeiro — em análise"],"Percorra as duas linhas de dados com DictReader.")]],
  "python-09": ["Implemente a classe Solicitacao(cliente, categoria). Um novo pedido começa aberto com status “aberta”. resumir() devolve cliente, categoria e status atual, separados por travessões.", [
    test("Status inicial de outro chamado","Solicitacao('Ivo','Cadastro').status","aberta","Inicialize o atributo no construtor."),
    test("Resumo de uma segunda instância","Solicitacao('Eva','Troca').resumir()","Eva — Troca — aberta","Use os atributos da própria instância."),
    test("Resumo após mudar o status","saida","Nina — Entrega — em análise","O resumo deve consultar o status atual.")]],
  "python-10": ["Implemente classificar e use a função para apresentar os dois chamados numerados. Encaminhe pagamento e cobrança para Financeiro, atraso e entrega para Entregas, e os demais para Atendimento geral.", [
    call("classificar","Cobrança duplicada","Financeiro","Cubra cobrança e pagamento."),call("classificar","ENTREGA amanhã","Entregas","Normalize maiúsculas."),
    call("classificar","Trocar senha","Atendimento geral","Reserve um destino para os outros temas."),
    output("Fila de dois chamados",["Entrega hoje","Senha"],"1. Entregas — Entrega hoje\n2. Atendimento geral — Senha","Numere a fila a partir de 1.")]],
  "python-11": ["Retire os espaços externos do nome de Lia. Apresente o protocolo 42 com o nome limpo e, na segunda linha, o canal WhatsApp em minúsculas.", [
    test("Nome para o protocolo","cliente","Lia","Aplique strip ao nome que recebeu."),
    output("Protocolo e canal",[],"Protocolo #42 — cliente: Lia\nCanal: whatsapp","Normalize o canal na hora de apresentá-lo.")]],
  "python-12": ["Distribua 6 + 8 horas por quatro dias na variável media. Em dentro_do_prazo, registre se 3 dias respeitam o limite de 5. Imprima os dois resultados.", [
    test("Horas por dia","media",3.5,"Some antes de dividir."),test("Prazo de três dias","dentro_do_prazo",true,"Compare a duração com o limite."),
    output("Indicadores apresentados",[],"Média: 3.5\nDentro do prazo: True","Use os rótulos do exemplo de saída.")]],
  "python-13": ["Leia a quantidade. Se o texto representar um inteiro, converta-o e informe a quantidade registrada. Se a conversão falhar, peça um número inteiro.", [
    test("Quantidade convertida","type(quantidade) is int and quantidade == 7",true,"int() devolve um inteiro.",["7"]),
    output("Entrada numérica",["008"],"Quantidade registrada: 8","Exiba o valor convertido."),
    output("Entrada por extenso",["cinco"],"Informe um número inteiro.","Trate ValueError ao converter.")]],
  "python-14": ["Some as durações 8, 12 e 5 em total, percorrendo a lista. Apresente o total de minutos e a quantidade de atendimentos.", [
    test("Acumulador após percorrer a fila","total",25,"Comece com zero e acumule cada duração."),
    output("Resumo das três durações",[],"Total de minutos: 25\nAtendimentos: 3","Conte os itens da lista para obter o segundo valor.")]],
  "python-15": ["Monte pendentes com todos os status ainda não resolvidos, mantendo a ordem e as repetições. Mostre quantos atendimentos restaram.", [
    test("Status pendentes na ordem original","pendentes",["aberta","aberta","em análise"],"Uma ocorrência de aberta corresponde a um chamado. Preserve as duas."),
    test("Contagem apresentada","'Pendentes: 3' in saida.splitlines()",true,"Conte a lista filtrada.")]],
  "python-16": ["Conte os chamados por categoria no dicionário contagem. Apresente o total de entregas e o número de categorias diferentes.", [
    test("Contagem por categoria","contagem",{Entrega:2,Financeiro:1},"Acrescente um a cada ocorrência."),
    output("Resumo das categorias",[],"Entregas: 2\nCategorias: 2","Conte as chaves para descobrir quantas categorias existem.")]],
  "python-17": ["Complete media(valores), com arredondamento de uma casa decimal, e avaliar(tempo). Até 10 minutos, inclusive, devolva Dentro da meta. Acima disso, devolva Acima da meta.", [
    test("Média de 2, 4 e 5","media([2,4,5])",3.7,"Arredonde somente após dividir."),call("avaliar",10,"Dentro da meta","Inclua o limite 10."),call("avaliar",11,"Acima da meta","Compare o tempo com a meta.")]],
  "python-18": ["Complete prioridade(horas). A partir de 24 horas, devolva alta. Abaixo disso, devolva normal. Execute as asserções do editor para conferir a regra.", [
    call("prioridade",23,"normal","Observe a hora imediatamente anterior ao limite."),call("prioridade",24,"alta","Inclua a hora exata no grupo de prioridade alta.")]],
  "python-19": ["Implemente somar e complete TesteSoma com testes de inteiros positivos e negativos. Execute a suíte em resultado. Uma soma errada deve fazer pelo menos um dos seus testes falhar.", [
    test("Soma com parcela negativa","somar(-7,4)",-3,"Preserve o sinal de cada parcela."),
    test("Pelo menos dois testes aprovados","resultado.testsRun >= 2 and resultado.wasSuccessful()",true,"Use métodos test_ e asserções que comparam valores."),
    test("A suíte detecta uma soma que sempre devolve zero","detecta_soma_incorreta(TesteSoma)",true,"Verifique o valor devolvido por somar em pelo menos dois exemplos.")]],
  "python-20": ["A partir de 27/11/2026, calcule prazo somando três dias. Mostre a data no formato dia/mês/ano.", [
    test("Prazo calculado","(prazo - inicio).days",3,"Some um timedelta à data de início."),
    output("Data anunciada",[],"Prazo: 30/11/2026","Use %d/%m/%Y em strftime.")]],
  "python-21": ["Gere um texto JSON com curso Python e gratuito verdadeiro. Leia o texto em dados e mostre os dois campos.", [
    test("Texto JSON produzido","__import__('json').loads(texto)",{curso:"Python",gratuito:true},"Use um booleano no objeto."),
    test("Gratuidade após a leitura","dados['gratuito'] is True",true,"Converta o texto de volta para um dicionário."),
    output("Informações do curso",[],"Curso: Python\nGratuito: True","Leia os campos por suas chaves.")]],
  "python-22": ["Leia o CSV que está em arquivo e mostre quem precisa de acompanhamento. Cada cliente com status aberta ocupa uma linha. Caio já foi atendido.", [
    test("Registros do CSV","list(__import__('csv').reader(arquivo.getvalue().splitlines()))",[["cliente","status"],["Lia","aberta"],["Caio","resolvida"]],"Preserve o cabeçalho e os dois registros."),
    output("Clientes a acompanhar",[],"Acompanhar: Lia","Filtre pelo status antes de imprimir.")]],
  "python-23": ["Grave a frase 3 solicitações pendentes em resumo.txt, leia-a na variável conteudo e apresente-a no terminal.", [
    test("Texto gravado em disco","__import__('pathlib').Path('resumo.txt').read_text(encoding='utf-8').strip()","3 solicitações pendentes","Abra o arquivo em modo de escrita e feche-o."),
    test("Texto recuperado","conteudo.strip()","3 solicitações pendentes","Reabra o arquivo em modo de leitura."),
    output("Resumo visível",[],"3 solicitações pendentes","Imprima o conteúdo recuperado.")]],
  "python-24": ["Calcule em total o valor do estoque de quatro cabos a 12,50 e oito adaptadores a 3,00. Exiba o valor do estoque.", [
    test("Valor combinado dos dois produtos","total",74,"Multiplique cada quantidade pelo seu preço antes de somar."),
    test("Valor informado ao leitor","float(saida.removeprefix('Valor do estoque:').strip().replace(',', '.'))",74,"Exiba o valor depois de Valor do estoque:.")]],
  "python-25": ["Leia um endereço de e-mail. Guarde em valido se há uma parte antes do @, um domínio com ponto e nenhuma parte vazia ou com espaços. Mostre o resultado.", [
    ...[["ana@exemplo.org",true],["ana.exemplo.org",false],["a b@exemplo.org",false],["a@dominio",false],["@x.org",false]].map(([address,ok]) => test(address,"valido",ok,"Confira o endereço inteiro e as partes em torno do @ e do ponto.",[address])),
    output("Resultado no terminal",["teste@brava.org"],"E-mail válido: True","Exiba o booleano calculado.")]],
  "python-26": ["Prepare o payload de Bia com prioridade inteira 2 e status aberta. Defina o conjunto obrigatorios com estas três chaves. Mostre a validação e o objeto em JSON.", [
    test("Campos obrigatórios","sorted(obrigatorios)",["cliente","prioridade","status"],"Use os nomes de campo do contrato."),
    test("Corpo da solicitação","payload",{cliente:"Bia",prioridade:2,status:"aberta"},"Mantenha prioridade numérica."),
    test("Primeira linha do terminal","saida.splitlines()[0]","Payload válido: True","Confira se todas as chaves estão presentes."),
    test("JSON entregue","__import__('json').loads(saida.split('\\n',1)[1])",{cliente:"Bia",prioridade:2,status:"aberta"},"Imprima o JSON depois da validação.")]],
  "python-27": ["Use pathlib para criar a pasta dados e gravar aulas concluídas: 4 em resumo.txt. Mostre o nome do arquivo e o conteúdo lido.", [
    test("Arquivo no diretório pedido","__import__('pathlib').Path('dados/resumo.txt').read_text(encoding='utf-8').strip()","aulas concluídas: 4","Crie a pasta antes de gravar o arquivo."),
    output("Resumo recuperado",[],"resumo.txt\naulas concluídas: 4","Use o nome do arquivo na primeira linha.")]],
  "python-28": ["Compare média e mediana das durações 8, 9, 10 e 60. Exiba a média com uma casa decimal e a mediana na linha seguinte.", [
    test("Amostra com o atendimento longo","sorted(tempos)",[8,9,10,60],"Mantenha o atendimento de 60 minutos na análise."),
    output("Resumo estatístico",[],"Média: 21.8\nMediana: 9.5","A mediana fica entre os dois valores centrais.")]],
  "python-29": ["Implemente Chamado(protocolo) com status inicial aberto. O método concluir() deve mudar o status da própria instância para resolvido.", [
    test("Estado inicial","Chamado(77).status","aberto","Inicialize o status no construtor."),
    test("Estado após concluir","(lambda c: (c.concluir(), c.status)[1])(Chamado(88))","resolvido","Altere self.status dentro do método."),
    test("Protocolo da nova instância","Chamado(123).protocolo",123,"Guarde o número recebido.")]],
  "python-30": ["Use a lista solicitacoes para obter abertas, contendo somente os registros em aberto. Informe a quantidade e o nome do primeiro cliente.", [
    test("Registros selecionados","abertas",[{"cliente":"Lia","status":"aberta"}],"Mantenha o registro completo ao filtrar."),
    output("Fila para acompanhamento",[],"Abertas: 1\nCliente: Lia","Consulte a lista resultante ao imprimir.")]],
  "python-31": ["Implemente encaminhar(mensagem). Se houver entrega, em qualquer combinação de maiúsculas e minúsculas, devolva Logística. Nos demais casos, devolva Atendimento. Aplique à fila.", [
    call("encaminhar","ENTREGA amanhã","Logística","Normalize a mensagem."),call("encaminhar","Cadastro","Atendimento","Cubra o caso restante."),
    output("Destinos da fila",[],"Logística\nAtendimento","Percorra os chamados em ordem.")]],
  "python-32": ["Implemente converter(valor). Para texto inteiro, devolva o número. Para letras ou texto vazio, devolva None. Execute os exemplos antes de verificar.", [
    call("converter","-13",-13,"int aceita o sinal do número."),call("converter","sete",null,"Retorne None quando int lançar ValueError."),call("converter","",null,"Uma entrada vazia também precisa de tratamento.")]],
  "python-33": ["Construa uma central de triagem. classificar deve reconhecer pagamento, entrega e atraso sem distinguir caixa, com os destinos Financeiro, Logística e Geral. Conte os chamados em resumo e apresente a quantidade de cada categoria.", [
    call("classificar","PAGAMENTO duplicado","Financeiro","Normalize antes de comparar."),call("classificar","atraso","Logística","Atraso também é logística."),call("classificar","cadastro","Geral","Defina o destino padrão."),
    test("Totais por destino","resumo",{Financeiro:1,"Logística":1,Geral:1},"Some uma ocorrência por mensagem."),
    test("Balanço apresentado","sorted(saida.splitlines())",["Financeiro: 1","Geral: 1","Logística: 1"],"Imprima cada categoria e sua contagem.")]],
  "python-34": ["Some todas as despesas em total e apenas as de transporte em transporte. Apresente os dois valores e a quantidade de lançamentos.", [
    test("Total geral","total",58,"Inclua a alimentação no total geral."),test("Subtotal de transporte","transporte",26,"Some somente os dois lançamentos de transporte."),
    test("Quantidade de lançamentos","'Lançamentos: 3' in saida.splitlines()",true,"Determine a quantidade a partir da lista."),
    test("Valores do relatório","[float(s.split('R$')[1].strip().replace(',', '.')) for s in saida.splitlines() if s.startswith(('Total: R$', 'Transporte: R$'))]",[58,26],"Mostre total e transporte nesta ordem.")]],
  "python-35": ["Calcule as horas planejadas em horas, os registros concluídos em concluidas e o título da primeira pendência em proxima. Apresente os três indicadores.", [
    test("Carga planejada","horas",7,"Some horas de todas as aulas."),test("Aulas concluídas","[a['titulo'] for a in concluidas]",["Variáveis","Funções"],"Filtre pelo booleano concluida."),
    test("Primeira pendência","proxima","Arquivos","Busque a primeira aula que ainda falta."),
    output("Painel de estudos",[],"Horas planejadas: 7\nAulas concluídas: 2\nPróxima aula: Arquivos","Apresente a contagem das concluídas e o título da próxima.")]],
  "python-36": ["Monte uma agenda a partir das 09:00, com blocos consecutivos de 1, 2 e 1 hora. Mostre os três intervalos e a carga total acumulada em horas.", [
    test("Carga acumulada","horas",4,"Some as durações à medida que avança."),
    output("Agenda do dia",[],"09:00 — 10:00\n10:00 — 12:00\n12:00 — 13:00\nCarga total: 4 horas","O fim de um bloco é o início do próximo.")]],
  "python-37": ["Calcule em valor o custo total do estoque e em alertas a lista dos produtos abaixo do mínimo. Mostre o valor e os nomes a repor.", [
    test("Custo total","valor",74,"Some quantidade vezes preço."),
    test("Reposição necessária","alertas",["cabo"],"Compare a quantidade com o mínimo de cada produto."),
    test("Alerta exibido","'Itens para repor: cabo' in saida.splitlines()",true,"Exiba os nomes selecionados."),
    test("Valor informado","float(saida.splitlines()[0].removeprefix('Valor total:').strip().replace(',', '.'))",74,"Coloque o valor total na primeira linha.")]],
  "python-38": ["Complete prioridade(horas). Devolva normal de zero a 23 e alta a partir de 24. Para horas negativas, sinalize ValueError para que o chamador possa tratar o erro.", [
    call("prioridade",0,"normal","Zero é uma duração válida."),call("prioridade",23,"normal","23 ainda fica abaixo do limite."),call("prioridade",24,"alta","Inclua 24 na prioridade alta."),
    test("Duração negativa","tipo_de_erro(prioridade, -2)","ValueError","Use uma exceção para distinguir horas negativas.")]],
  "python-39": ["Implemente classificar(valor) para horas digitadas como texto. A partir de 24, devolva prioritário. Para valores entre zero e 24, devolva regular. Para negativos, vazio ou letras, devolva inválido.", [
    ...[["24","prioritário"],["23.5","regular"],["0","regular"],["-1","inválido"],["","inválido"],["x","inválido"]].map(([v,r])=>call("classificar",v,r,"Converta para número antes de comparar e trate falhas na conversão."))]],
  "python-40": ["Implemente a triagem final. Use classificar para encaminhar pagamento, atraso ou entrega e os demais temas. Conte cada categoria em resumo. Exiba o balanço e a confirmação final depois de conferir o total.", [
    call("classificar","PAGAMENTO contestado","Financeiro","Considere palavras no meio da frase."),call("classificar","Atraso","Logística","Normalize o texto e trate atraso ou entrega."),call("classificar","ENTREGA hoje","Logística","Cubra os dois termos de logística."),call("classificar","Ajuda","Geral","Inclua o destino dos demais assuntos."),
    test("Balanço da fila","resumo",{Financeiro:1,"Logística":1,Geral:1},"Cada mensagem deve entrar em somente uma categoria."),
    output("Relatório final",[],"Financeiro: 1\nLogística: 1\nGeral: 1\nExame: verificações aprovadas.","Mostre cada contagem e confirme o fechamento do balanço.")]],
};

// A cópia usada no teste recebe uma segunda amostra na atribuição inicial indicada.
const sample = (variable, data, label, expression, expected, hint) => ({
  ...test(label, expression, expected, hint), fixture: {variable, data},
});

const sampleCases = {
  "python-03": sample("mensagens", ["Pagamento pendente", "Cadastro"], "Outra fila, com dois temas", "saida.splitlines()", ["Financeiro — Pagamento pendente", "Geral — Cadastro"], "Percorra a lista recebida até o fim."),
  "python-07": sample("tempos_minutos", [4, 8], "Relatório de dois atendimentos", "__import__('json').loads(saida)", {solicitacoes:2, media_minutos:6}, "Recalcule os campos a partir da nova lista."),
  "python-14": sample("duracoes", [4, 11], "Segunda fila de durações", "saida.splitlines()", ["Total de minutos: 15","Atendimentos: 2"], "Use os itens e o tamanho da lista em cada execução."),
  "python-15": sample("status", ["resolvida","em análise","aberta"], "Fila com outra ordem", "pendentes", ["em análise","aberta"], "Mantenha todas as pendências na ordem de chegada."),
  "python-16": sample("categorias", ["Entrega","Troca","Troca"], "Nova categoria repetida", "contagem", {Entrega:1,Troca:2}, "Crie a contagem quando surgir uma categoria nova."),
  "python-24": sample("itens", [["caderno",2,4.5],["lápis",3,1]], "Estoque de material de estudo", "total", 12, "Some o subtotal de cada item recebido."),
  "python-28": sample("tempos", [2,4,9], "Amostra ímpar de três atendimentos", "[float(linha.split(':')[1].strip().replace(',', '.')) for linha in saida.splitlines()]", [5,4], "Em uma amostra ímpar, a mediana é o valor central."),
  "python-30": sample("solicitacoes", [{cliente:"Lia",status:"resolvida"},{cliente:"Eva",status:"aberta"}], "Outra cliente em aberto", "abertas", [{cliente:"Eva",status:"aberta"}], "Selecione pelo status mesmo quando mudarem os nomes."),
  "python-33": sample("mensagens", ["Entrega", "Entrega atrasada", "Pagamento", "Cadastro"], "Nova distribuição de chamados", "resumo", {Financeiro:1,"Logística":2,Geral:1}, "Some em vez de sobrescrever a contagem de um destino."),
  "python-34": sample("despesas", [{categoria:"alimentação",valor:15},{categoria:"transporte",valor:3}], "Segundo dia de despesas", "[total, transporte]", [18,3], "Recalcule os dois valores usando a categoria de cada lançamento."),
  "python-35": sample("aulas", [{titulo:"Redes",horas:4,concluida:false},{titulo:"Dados",horas:1,concluida:true}], "Segunda trilha de estudos", "[horas, len(concluidas), proxima]", [5,1,"Redes"], "Derive os três indicadores dos registros."),
  "python-36": sample("duracoes", [2,1], "Agenda com dois blocos", "saida.splitlines()", ["09:00 — 11:00","11:00 — 12:00","Carga total: 3 horas"], "Some a duração do bloco atual ao seu horário inicial."),
  "python-37": sample("itens", [{nome:"fio",quantidade:3,minimo:3,preco:2},{nome:"tomada",quantidade:1,minimo:2,preco:4}], "Um produto exatamente no mínimo", "[valor, alertas]", [10,["tomada"]], "Quantidade igual ao mínimo ainda atende à regra."),
  "python-40": sample("mensagens", ["Entrega confirmada","Pagamento","Pagamento via boleto","Ajuda"], "Balanço de outra fila", "resumo", {Financeiro:2,"Logística":1,Geral:1}, "Construa as frequências usando os chamados recebidos."),
};

export function buildPythonCriteria(lesson) {
  const cases = challenges[lesson.id][1];
  const secondSample = sampleCases[lesson.id];
  return secondSample ? [...cases, secondSample] : cases;
}

export function pythonTask(lesson) {
  const task = challenges[lesson.id][0];
  const secondSample = sampleCases[lesson.id];
  return secondSample ? task + " Mantenha a atribuição inicial de " + secondSample.fixture.variable +
    " no editor. Um dos testes troca essa lista para conferir sua regra com outros dados." : task;
}
