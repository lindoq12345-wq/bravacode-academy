// Questões sobre os casos e as decisões de cada prática.
export const pythonQuizzes = {
  "python-11": [
    {"q":"O que strip remove de \"  Ana Maria  \"?","o":["O espaço entre os nomes","Todas as letras maiúsculas","Espaços nas pontas"],"a":2,"why":"Os espaços internos são preservados."},
    {"q":"Como inserir nome numa f-string?","o":["Escrever apenas nome","Usar {nome}","Acrescentar strip"],"a":1,"why":"As chaves delimitam a expressão."},
    {"q":"Como exibir o canal em minúsculas e conservar o original?","o":["Imprimir canal.lower()","Redefinir canal como None","Imprimir len(canal)"],"a":0,"why":"lower devolve outro texto."},
  ],
  "python-12": [
    {"q":"Qual a média de 6 e 8?","o":["7","14","4"],"a":0,"why":"Divida a soma por dois."},
    {"q":"Que expressão inclui o quinto dia no prazo?","o":["dias < 5","dias > 5","dias <= 5"],"a":2,"why":"A igualdade inclui o limite."},
    {"q":"Qual operação preserva a fração de 7 dividido por 2?","o":["7 // 2","7 / 2","7 % 2"],"a":1,"why":"A divisão comum produz 3.5."},
  ],
  "python-13": [
    {"q":"Que entrada faz int lançar ValueError?","o":["05","cinco","-2"],"a":1,"why":"A palavra não representa um inteiro."},
    {"q":"Depois de int(\"008\"), que valor guardar?","o":["O inteiro 8","O texto 008","0.08"],"a":0,"why":"Os zeros à esquerda não mudam o valor."},
    {"q":"Onde tratar erro na conversão?","o":["Depois de fechar o programa","Dentro de print apenas","No except ValueError do bloco de conversão"],"a":2,"why":"O except recebe a falha do try."},
  ],
  "python-14": [
    {"q":"Quando inicializar o acumulador?","o":["No início de cada volta","Depois de imprimir","Antes do laço"],"a":2,"why":"O total precisa sobreviver entre as voltas."},
    {"q":"O acumulador vale 8 e chega uma duração de 12. Quanto fica?","o":["12","20","96"],"a":1,"why":"Some a nova duração ao total."},
    {"q":"Qual o resumo de uma fila vazia?","o":["Zero minutos e zero atendimentos","Um atendimento e zero minutos","O último total de ontem"],"a":0,"why":"O laço não acrescenta valores."},
  ],
  "python-15": [
    {"q":"Há dois registros abertos iguais. Quantos ficam no filtro de abertas?","o":["Dois","Um","Nenhum"],"a":0,"why":"Cada registro representa um chamado."},
    {"q":"Qual condição mantém o que ainda está pendente?","o":["item == \"resolvida\"","len(item) == 0","item != \"resolvida\""],"a":2,"why":"O exercício exclui apenas os resolvidos."},
    {"q":"Como manter a ordem de chegada?","o":["Ordenar por nome","Percorrer a sequência na ordem original","Usar um conjunto"],"a":1,"why":"A filtragem sequencial preserva a ordem relativa."},
  ],
  "python-16": [
    {"q":"Como começar uma contagem de categoria nova?","o":["Copiar o total de outra categoria","Começar em zero e somar um","Interromper o laço"],"a":1,"why":"Ainda não houve ocorrência anterior."},
    {"q":"Duas entregas e um pagamento ocupam quantas categorias?","o":["2","3","1"],"a":0,"why":"Cada tema distinto ocupa uma chave."},
    {"q":"O que a soma das frequências deve representar?","o":["O número de categorias","O tamanho do maior rótulo","O total de chamados"],"a":2,"why":"Cada chamado incrementa uma contagem."},
  ],
  "python-17": [
    {"q":"Qual a média de 2, 3 e 5 com uma casa decimal?","o":["3.0","5.0","3.3"],"a":2,"why":"Dez dividido por três é aproximadamente 3,333."},
    {"q":"Qual rótulo recebe 10 minutos numa meta de até 10?","o":["Acima da meta","Dentro da meta","Dado inválido"],"a":1,"why":"Até inclui o limite."},
    {"q":"Como devolver um cálculo para outra função?","o":["Com return","Com print","Apenas exibindo a variável"],"a":0,"why":"return entrega o resultado ao chamador."},
  ],
  "python-18": [
    {"q":"O que uma asserção falsa sinaliza normalmente?","o":["AssertionError","ValueError","Retorno False sem interrupção"],"a":0,"why":"assert sinaliza uma expectativa que falhou."},
    {"q":"Qual par exercita a mudança no limite de 24?","o":["30 e 31","2 e 3","23 e 24"],"a":2,"why":"Os valores ficam em lados diferentes da classificação."},
    {"q":"O que comparar dentro de assert?","o":["O nome do arquivo e seu tamanho","O resultado e o valor esperado","Somente o texto do enunciado"],"a":1,"why":"A comparação deve ser verdadeira para aquele caso."},
  ],
  "python-19": [
    {"q":"Como o carregador padrão encontra métodos de teste?","o":["Pela quantidade de linhas","Pelo prefixo test_","Por imprimirem OK"],"a":1,"why":"TestLoader reconhece métodos com o prefixo configurado."},
    {"q":"Qual asserção descobre uma soma que sempre retorna zero?","o":["assertEqual(somar(2, 3), 5)","assertTrue(True)","assertEqual(0, 0)"],"a":0,"why":"A comparação confronta a função com um resultado conhecido."},
    {"q":"Onde conferir o número de testes executados?","o":["resultado.wasSuccessful()","len(\"suite\")","resultado.testsRun"],"a":2,"why":"testsRun é a contagem do executor."},
  ],
  "python-20": [
    {"q":"O que somar a uma data para avançar dias?","o":["Uma data por extenso","A string \"3\"","timedelta"],"a":2,"why":"A duração considera a virada do mês."},
    {"q":"Que formato mostra 7 de abril como 07/04/2026?","o":["%m/%d/%Y","%d/%m/%Y","%Y/%d/%m"],"a":1,"why":"Os marcadores representam dia, mês e ano."},
    {"q":"O que resulta da diferença entre duas datas compatíveis?","o":["Uma duração","Uma string","Um booleano"],"a":0,"why":"A subtração produz um timedelta."},
  ],
  "python-21": [
    {"q":"Qual função interpreta um texto JSON?","o":["json.loads","json.dumps","str.split"],"a":0,"why":"loads reconstrói os valores."},
    {"q":"O literal true de JSON vira o quê em Python?","o":["\"true\"","O texto \"1\"","True"],"a":2,"why":"O leitor preserva o tipo booleano."},
    {"q":"Por que usar um serializador ao entregar JSON?","o":["JSON só aceita listas","Ele aplica a sintaxe correta de JSON","Todo dicionário se imprime como JSON válido"],"a":1,"why":"A representação Python pode usar aspas simples e True."},
  ],
  "python-22": [
    {"q":"Qual linha DictReader usa como nomes dos campos?","o":["A última","A primeira","Nenhuma"],"a":1,"why":"O cabeçalho dá nome às colunas."},
    {"q":"Qual cliente deve aparecer no acompanhamento?","o":["Quem tem status aberta","Quem tem status resolvida","Quem tem nome mais longo"],"a":0,"why":"O filtro avalia o status de cada registro."},
    {"q":"Como ler uma string como arquivo?","o":["Com int","Com set","Com StringIO"],"a":2,"why":"StringIO fornece uma interface de arquivo em memória."},
  ],
  "python-23": [
    {"q":"Que modo substitui o conteúdo antigo ao abrir?","o":["a","r","w"],"a":2,"why":"A escrita em w começa um novo conteúdo."},
    {"q":"Como verificar o conteúdo gravado?","o":["Imprimir só seu nome","Reabrir e ler o arquivo","Conferir a extensão"],"a":1,"why":"A leitura verifica o que ficou salvo."},
    {"q":"O que separa linhas em um arquivo de texto?","o":["Uma quebra de linha","Um espaço","Duas aspas"],"a":0,"why":"A quebra marca o fim da linha."},
  ],
  "python-24": [
    {"q":"Quatro unidades a 12,50 valem quanto?","o":["50,00","16,50","3,125"],"a":0,"why":"Multiplique quantidade por preço."},
    {"q":"Que valores somar no estoque?","o":["Só os preços","Só as quantidades","Os subtotais dos produtos"],"a":2,"why":"Cada subtotal já inclui o número de unidades."},
    {"q":"Um item com quantidade zero acrescenta quanto?","o":["O preço unitário","Zero","Uma unidade"],"a":1,"why":"A multiplicação por zero zera o subtotal."},
  ],
  "python-25": [
    {"q":"A validação deve examinar qual parte do endereço?","o":["Só o domínio","O texto inteiro","Só o primeiro caractere"],"a":1,"why":"Uma parte válida pode existir dentro de um endereço inválido."},
    {"q":"Qual endereço viola a regra de espaços?","o":["ana silva@exemplo.org","ana.silva@exemplo.org","ana@exemplo.org"],"a":0,"why":"O espaço interno é inválido na regra da aula."},
    {"q":"Passar na regex demonstra o quê?","o":["Que a caixa de entrada existe","Que a pessoa controla o domínio","Que o formato satisfaz a regra"],"a":2,"why":"Um teste de formato não consulta o provedor."},
  ],
  "python-26": [
    {"q":"Como representar nomes de campos obrigatórios sem repetições?","o":["Com uma única frase","Com uma variável numérica","Com um conjunto"],"a":2,"why":"Um conjunto representa chaves distintas."},
    {"q":"O JSON traz prioridade como \"2\". Qual seu tipo?","o":["Inteiro","Texto","Booleano"],"a":1,"why":"As aspas fazem parte da representação textual."},
    {"q":"Falta uma chave obrigatória. O que retorna obrigatorios.issubset(payload)?","o":["False","True","O nome da chave"],"a":0,"why":"A relação de subconjunto exige todas as chaves."},
  ],
  "python-27": [
    {"q":"O que Path(\"dados\") / \"resumo.txt\" cria imediatamente?","o":["Um objeto de caminho","Um arquivo gravado","O conteúdo do relatório"],"a":0,"why":"Combinar componentes descreve o caminho."},
    {"q":"O que fazer antes de gravar em uma pasta nova?","o":["Apagar a extensão","Ler um arquivo inexistente","Criar a pasta pai"],"a":2,"why":"O diretório precisa existir para receber o arquivo."},
    {"q":"Que atributo devolve resumo.txt sem a pasta?","o":["relatorio.parent","relatorio.name","relatorio.suffix"],"a":1,"why":"name devolve o último componente."},
  ],
  "python-28": [
    {"q":"Em 8, 9, 10 e 60, quais números definem a mediana?","o":["8 e 60","9 e 10","10 e 60"],"a":1,"why":"Para quatro elementos ordenados, use os dois centrais."},
    {"q":"Se 60 passar a 600, qual indicador muda neste exemplo?","o":["A média","Só a mediana","Nenhum deles"],"a":0,"why":"A soma muda, mas os dois centrais permanecem."},
    {"q":"Quando arredondar a média para exibição?","o":["Antes de ler os dados","Antes de somar cada valor","Após calculá-la"],"a":2,"why":"Arredondar ao final preserva a precisão."},
  ],
  "python-29": [
    {"q":"Dois chamados foram criados e um foi concluído. Qual muda?","o":["A classe inteira","Todos os chamados","Somente a instância concluída"],"a":2,"why":"O estado pertence ao objeto atual."},
    {"q":"O que self identifica?","o":["O número do protocolo","A instância da chamada","O nome da classe como texto"],"a":1,"why":"self permite acessar os atributos daquela instância."},
    {"q":"Quando guardar o protocolo inicial?","o":["Na inicialização do chamado","Somente ao fechar","Após apagar o chamado"],"a":0,"why":"O construtor reúne os dados iniciais."},
  ],
  "python-30": [
    {"q":"Que expressão tolera uma chave status ausente?","o":["item.get(\"status\")","item.status()","item[\"status\"] obrigatório"],"a":0,"why":"get devolve None por padrão se a chave faltar."},
    {"q":"Uma solicitação resolvida entra em abertas?","o":["Sim, se for a primeira","Sim, toda solicitação entra","Não, ela fica fora do filtro"],"a":2,"why":"O campo status decide a inclusão."},
    {"q":"Como contar os resultados do filtro?","o":["len(\"abertas\")","len(abertas)","abertas[0]"],"a":1,"why":"len aplicado à lista conta os registros."},
  ],
  "python-31": [
    {"q":"Qual texto vai para Logística?","o":["Trocar senha","ENTREGA pendente","Atualizar cadastro"],"a":1,"why":"Normalizar a caixa permite reconhecer entrega."},
    {"q":"Para que serve o laço sobre a fila?","o":["Aplicar a regra a cada mensagem","Ler só a primeira mensagem","Recriar a função a cada letra"],"a":0,"why":"A regra é reutilizada item por item."},
    {"q":"Qual texto testa a rota padrão?","o":["Entrega atrasada","ENTREGA hoje","Atualizar cadastro"],"a":2,"why":"O destino padrão cobre os outros assuntos."},
  ],
  "python-32": [
    {"q":"Que resultado esperar de converter(\"\")?","o":["0","O texto False","None"],"a":2,"why":"A entrada vazia não representa um inteiro."},
    {"q":"O que converter(\"-13\") produz?","o":["O inteiro 13","O inteiro -13","None"],"a":1,"why":"O sinal faz parte da representação numérica."},
    {"q":"Por que diferenciar None e zero?","o":["Zero pode ser um inteiro válido","São sempre iguais","None só representa números negativos"],"a":0,"why":"O chamador distingue uma falha de conversão de um dado válido."},
  ],
  "python-33": [
    {"q":"Dois pagamentos e uma entrega geram qual contagem financeira?","o":["2","3","1"],"a":0,"why":"Cada mensagem financeira conta uma vez."},
    {"q":"Para onde vai um tema desconhecido?","o":["Financeiro","O destino anterior","Geral"],"a":2,"why":"O destino padrão cobre temas fora das regras."},
    {"q":"Como detectar uma mensagem esquecida?","o":["Contar letras nos rótulos","Comparar a soma das contagens com o tamanho da fila","Comparar uma chave com ela mesma"],"a":1,"why":"Cada mensagem deve ser contada uma vez."},
  ],
  "python-34": [
    {"q":"Quanto somam transportes de 18,50 e 7,50?","o":["58,00","26,00","11,00"],"a":1,"why":"O subtotal inclui apenas transporte."},
    {"q":"Uma nova despesa de alimentação altera o quê?","o":["Total geral e número de lançamentos","Somente transporte","Nenhum indicador"],"a":0,"why":"Alimentação entra no total geral."},
    {"q":"Duas despesas de mesmo valor são lançamentos distintos. Como contar?","o":["Uma vez por valor distinto","Ignorar a segunda","Uma vez por lançamento"],"a":2,"why":"O contador mede registros."},
  ],
  "python-35": [
    {"q":"Aula planejada ainda pendente entra nas horas planejadas?","o":["Somente após terminar","Apenas se for a primeira","Sim, a carga inclui todas as aulas"],"a":2,"why":"Planejamento e conclusão medem coisas diferentes."},
    {"q":"Como escolher a próxima aula?","o":["Última concluída","Primeira pendente na ordem da lista","Primeira em ordem alfabética"],"a":1,"why":"O percurso define a sequência."},
    {"q":"Concluidas contém registros. Como exibir sua quantidade?","o":["len(concluidas)","Seu primeiro elemento","O nome da última aula"],"a":0,"why":"A quantidade é o comprimento da lista."},
  ],
  "python-36": [
    {"q":"Um bloco começa às 10h e dura 2 horas. Quando começa o próximo?","o":["12h","11h","13h"],"a":0,"why":"O próximo intervalo começa no fim do anterior."},
    {"q":"Qual a carga de blocos de 1, 2 e 1 hora?","o":["3 horas","2 horas","4 horas"],"a":2,"why":"Some as durações."},
    {"q":"O que ocorre se todos os blocos começarem às 09h?","o":["A duração total sempre zera","Os intervalos se sobrepõem","A hora vira uma data"],"a":1,"why":"Cada início deve avançar até o fim anterior."},
  ],
  "python-37": [
    {"q":"Quantidade e mínimo valem cinco. Há alerta?","o":["Sim, a igualdade dispara","Não, a regra só alerta abaixo do mínimo","Depende do preço"],"a":1,"why":"A comparação do exercício é estrita."},
    {"q":"Como calcular o valor de um item estocado?","o":["Quantidade vezes preço","Mínimo vezes preço","Quantidade menos mínimo"],"a":0,"why":"O valor depende das unidades em estoque."},
    {"q":"O que listar para reposição?","o":["Todos os preços","Só o item mais caro","Os nomes dos itens abaixo do mínimo"],"a":2,"why":"A lista reúne os produtos que precisam de reposição."},
  ],
  "python-38": [
    {"q":"Qual duração é inválida?","o":["0","23","-1"],"a":2,"why":"Uma duração negativa está fora do domínio."},
    {"q":"Qual exceção o contrato pede para horas negativas?","o":["KeyError","ValueError","ImportError"],"a":1,"why":"O problema está no valor fornecido."},
    {"q":"Por que testar 23 e 24?","o":["A classificação muda entre eles","Ambos precisam produzir alta","Somente 23 é número"],"a":0,"why":"Os testes exercitam a fronteira."},
  ],
  "python-39": [
    {"q":"Qual classe recebe \"23.5\"?","o":["regular","inválido","prioritário"],"a":0,"why":"A duração numérica está abaixo de 24."},
    {"q":"Qual entrada exige tratar falha de conversão?","o":["24.0","0","Texto vazio"],"a":2,"why":"A entrada vazia não representa uma duração."},
    {"q":"Após converter -2, o que a regra ainda deve fazer?","o":["Arredondar para zero","Rejeitar a duração negativa","Classificar como regular"],"a":1,"why":"Conversão bem-sucedida não garante valor admissível."},
  ],
  "python-40": [
    {"q":"Qual par revela se o classificador respeita variações de caixa?","o":["Dois textos vazios","PAGAMENTO e pagamento","Duas cópias de Geral"],"a":1,"why":"O destino deve ser o mesmo nas duas grafias."},
    {"q":"A soma das contagens ficou abaixo do tamanho da fila. O que investigar?","o":["Se algum chamado ficou sem contagem","Se existem poucas categorias","Se o terminal é pequeno"],"a":0,"why":"O total deve cobrir a fila."},
    {"q":"Por que testar um assunto desconhecido?","o":["Para causar divisão por zero","Para medir o comprimento da lista","Para conferir o destino Geral"],"a":2,"why":"O caso exercita o destino padrão."},
  ],
};
