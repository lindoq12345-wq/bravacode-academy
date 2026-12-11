import { pythonQuizzes } from "./python-quizzes.js?v=0.4.0-pratica4";
import { pythonTask, buildPythonCriteria } from "./python-criteria.js?v=0.4.0-pratica4";

export const modules = [
  ['Python para Engenharia de Software', 40, 'Full-code'],
  ['Fundamentos de IA', 30, 'IA'],
  ['LLMs e prompts', 40, 'IA'],
  ['IA local com Ollama', 40, 'IA'],
  ['RAG e bancos vetoriais', 50, 'IA'],
  ['Agentes autônomos', 50, 'IA'],
  ['Arquitetura multiagente', 40, 'Low-code / Full-code'],
  ['Automação multiplataforma', 40, 'No-code / Low-code'],
  ['APIs e MCP', 40, 'Full-code'],
  ['Segurança e testes', 30, 'Full-code'],
  ['LLMOps e publicação', 30, 'Full-code / Low-code'],
  ['Projeto Final Profissional', 50, 'Integração'],
];

const q = (prompt, options, answer, why) => ({ q: prompt, o: options, a: answer, why });

const baseLessons = [
  {
    id: 'python-01',
    title: 'Seu primeiro programa em Python',
    intro: 'Aprenda a receber dados, armazenar informações e apresentar resultados.',
    sections: [
      ['Entrada, processamento e saída', 'Um programa recebe dados, aplica uma lógica e apresenta um resultado. Um sistema de atendimento pode receber uma mensagem e devolver uma resposta.'],
      ['Variáveis e tipos', 'str representa texto; int, inteiros; float, decimais; bool, valores True ou False. input() recebe texto e print() exibe informações.'],
    ],
    code: `nome = input("Seu nome: ")
mensagem = input("Como posso ajudar? ")
versao = 1

print(f"Olá, {nome}!")
print("Solicitação recebida:", mensagem)
print("Versão do atendimento:", versao)`,
    inputs: 'Ana\nPreciso de ajuda com meu pedido',
    practice: 'Troque os valores de entrada, crie uma variável chamada canal e imprima em qual canal a solicitação chegou.',
    questions: [
      q('Qual função exibe informações?', ['input()', 'print()', 'int()'], 1, 'print() escreve a saída.'),
      q('Qual tipo representa texto?', ['str', 'bool', 'float'], 0, 'str representa cadeias de caracteres.'),
      q('O que input() devolve por padrão?', ['Um número', 'Uma string', 'Um valor bool'], 1, 'input() devolve uma string; converta o valor quando precisar de um número.'),
    ],
  },
  {
    id: 'python-02',
    title: 'Condições e decisões',
    intro: 'Use if, elif e else para encaminhar solicitações de acordo com seu conteúdo.',
    sections: [
      ['Comparações e operadores', '== compara valores, != verifica diferenças e in procura um trecho dentro de uma string. Essas expressões produzem True ou False.'],
      ['Fluxo condicional', 'if avalia a primeira condição, elif testa alternativas e else cobre os demais casos. A indentação marca cada bloco em Python.'],
    ],
    code: `mensagem = input("Mensagem: ").lower()

if "pagamento" in mensagem:
    print("Encaminhar para revisão humana")
elif "atraso" in mensagem:
    print("Encaminhar para entregas")
else:
    print("Encaminhar para atendimento geral")`,
    inputs: 'Meu pagamento foi cobrado duas vezes',
    practice: 'Execute com uma mensagem sobre atraso. Depois, inclua uma condição para cancelamento antes do else.',
    questions: [
      q('Qual operador compara igualdade?', ['=', '==', '!='], 1, '== compara valores; = atribui um valor.'),
      q('Qual bloco trata o caso restante?', ['else', 'print', 'input'], 0, 'else roda quando nenhuma condição anterior foi satisfeita.'),
      q('O que a expressão "atraso" in mensagem verifica?', ['Se as strings são iguais', 'Se o trecho aparece na mensagem', 'Se a mensagem é um número'], 1, 'in verifica se um elemento ou trecho está contido em outro.'),
    ],
  },
  {
    id: 'python-03',
    title: 'Repetições com for e while',
    intro: 'Automatize tarefas repetidas e processe várias mensagens com poucas linhas.',
    sections: [
      ['Laços for', 'for percorre cada elemento de uma sequência. É útil para analisar listas de pedidos, mensagens ou resultados.'],
      ['range e while', 'range(n) cria uma sequência de 0 até n - 1. while repete enquanto uma condição for verdadeira; atualize a condição para evitar repetição sem fim.'],
    ],
    code: `mensagens = [
    "Quero saber do meu pedido",
    "O pagamento não foi aprovado",
    "Minha entrega está atrasada",
]

for mensagem in mensagens:
    texto = mensagem.lower()
    if "pagamento" in texto:
        categoria = "Financeiro"
    elif "atrasada" in texto:
        categoria = "Entrega"
    else:
        categoria = "Geral"
    print(categoria, "—", mensagem)`,
    inputs: '',
    practice: 'Acrescente outra mensagem à lista e descubra em qual categoria ela será colocada. Experimente range(3) para contar de zero a dois.',
    questions: [
      q('O que um for percorre?', ['Os elementos de uma sequência', 'Somente números inteiros', 'Uma função uma única vez'], 0, 'for executa seu bloco para cada elemento da sequência.'),
      q('Quais valores range(3) produz?', ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3'], 1, 'O limite final de range não é incluído.'),
      q('O que break faz dentro de um laço?', ['Reinicia o programa', 'Interrompe o laço', 'Pula para o início do arquivo'], 1, 'break encerra o laço atual.'),
    ],
  },
  {
    id: 'python-04',
    title: 'Listas e dicionários',
    intro: 'Organize coleções de dados para representar solicitações e seus atributos.',
    sections: [
      ['Listas', 'Uma lista guarda itens em ordem e permite acrescentar elementos com append(). Os índices começam em zero.'],
      ['Dicionários', 'Um dicionário associa chaves a valores. Ele é útil para representar campos nomeados, como status, cliente e prioridade.'],
    ],
    code: `solicitacao = {
    "cliente": "Rafa",
    "status": "aberta",
    "prioridade": 2,
}
historico = ["Mensagem recebida"]

historico.append("Solicitação classificada")
solicitacao["status"] = "em análise"

print("Cliente:", solicitacao["cliente"])
print("Status:", solicitacao["status"])
print("Histórico:", historico)`,
    inputs: '',
    practice: 'Adicione o campo categoria ao dicionário e acrescente uma etapa ao histórico com append().',
    questions: [
      q('Como acrescentar um item ao final da lista itens?', ['itens.add(valor)', 'itens.append(valor)', 'itens.push(valor)'], 1, 'append() acrescenta um item ao final de uma lista.'),
      q('Como acessar o status do dicionário chamado chamado?', ['chamado.status', 'chamado["status"]', 'chamado( status )'], 1, 'A notação com colchetes usa a chave do dicionário.'),
      q('Qual estrutura é imutável depois de criada?', ['list', 'dict', 'tuple'], 2, 'Tuplas são sequências imutáveis.'),
    ],
  },
  {
    id: 'python-05',
    title: 'Funções reutilizáveis',
    intro: 'Agrupe uma lógica com nome, parâmetros e retorno para reaproveitá-la.',
    sections: [
      ['Definir funções', 'def cria uma função. Parâmetros recebem valores e permitem que a mesma lógica seja aplicada a diferentes dados.'],
      ['Retorno e escopo', 'return entrega um resultado a quem chamou a função. Variáveis criadas dentro dela ficam, em geral, limitadas àquela função.'],
    ],
    code: `def classificar(mensagem):
    texto = mensagem.lower()
    if "pagamento" in texto:
        return "Financeiro"
    if "atraso" in texto:
        return "Entrega"
    return "Geral"

def criar_resumo(cliente, mensagem):
    categoria = classificar(mensagem)
    return f"{cliente}: {categoria}"

print(criar_resumo("Bia", "Minha entrega está em atraso"))`,
    inputs: '',
    practice: 'Crie uma função que receba a prioridade de 1 a 5 e devolva o texto "urgente" para valores até 2.',
    questions: [
      q('Qual palavra inicia a definição de uma função?', ['make', 'def', 'return'], 1, 'def inicia a definição de uma função.'),
      q('O que return faz?', ['Encerra o navegador', 'Devolve um resultado', 'Repete o bloco'], 1, 'return devolve um valor e encerra a chamada da função.'),
      q('Como chamar classificar com a variável mensagem?', ['classificar(mensagem)', 'def classificar(mensagem)', 'return classificar'], 0, 'Chame a função pelo nome e passe o argumento entre parênteses.'),
    ],
  },
  {
    id: 'python-06',
    title: 'Erros e validação de dados',
    intro: 'Trate entradas inesperadas sem encerrar o programa de forma abrupta.',
    sections: [
      ['Exceções', 'Uma conversão como int(texto) pode falhar quando o texto não representa um inteiro. Python sinaliza esse problema com uma exceção.'],
      ['try e except', 'Coloque no bloco try a operação que pode falhar. Use except para tratar o erro esperado e dê uma instrução clara à pessoa usuária.'],
    ],
    code: `def validar_prioridade(valor):
    try:
        prioridade = int(valor)
        if not 1 <= prioridade <= 5:
            raise ValueError("Use um número de 1 a 5.")
    except ValueError:
        print("Prioridade inválida: use um número de 1 a 5.")
    else:
        print("Prioridade registrada:", prioridade)

entrada = input("Prioridade de 1 a 5: ")
validar_prioridade(entrada)`,
    inputs: '3',
    practice: 'Troque a entrada para a palavra alta e depois para o número 8. Observe como cada erro é tratado.',
    questions: [
      q('Qual bloco trata a exceção?', ['try', 'except', 'else'], 1, 'except recebe e trata exceções compatíveis com o tipo indicado.'),
      q('O que int("3") devolve?', ['O texto "3"', 'O número inteiro 3', 'O decimal 3.0'], 1, 'int converte o texto numérico para um inteiro.'),
      q('Que exceção é comum ao converter "alto" com int()?', ['ValueError', 'KeyError', 'IndexError'], 0, 'ValueError indica que o valor tem um formato inadequado para a conversão.'),
    ],
  },
  {
    id: 'python-07',
    title: 'Módulos da biblioteca padrão',
    intro: 'Use recursos que já acompanham Python para datas, cálculos e formatos de dados.',
    sections: [
      ['Importar módulos', 'A biblioteca padrão reúne módulos para tarefas comuns. import torna esses recursos disponíveis no programa.'],
      ['Dados JSON e estatística', 'json converte estruturas Python em texto JSON. statistics oferece cálculos, como a média de uma lista de valores.'],
    ],
    code: `import json
from statistics import mean

tempos_minutos = [12, 18, 15, 9]
relatorio = {
    "solicitacoes": len(tempos_minutos),
    "media_minutos": mean(tempos_minutos),
}

print(json.dumps(relatorio, ensure_ascii=False, indent=2))`,
    inputs: '',
    practice: 'Inclua mais um tempo na lista e compare a média. Depois, acrescente ao relatório o maior tempo usando max().',
    questions: [
      q('O que import faz?', ['Instala Python no computador', 'Disponibiliza recursos de um módulo', 'Apaga variáveis'], 1, 'import disponibiliza módulos ou nomes para o programa.'),
      q('O que statistics.mean(valores) calcula?', ['A média aritmética', 'A mediana sempre', 'A quantidade de itens'], 0, 'mean calcula a média aritmética dos valores.'),
      q('Qual função converte um objeto para texto JSON?', ['json.loads()', 'json.dumps()', 'json.open()'], 1, 'json.dumps() serializa um objeto Python como texto JSON.'),
    ],
  },
  {
    id: 'python-08',
    title: 'Arquivos e dados CSV',
    intro: 'Leia e grave dados estruturados usando o sistema de arquivos virtual do laboratório.',
    sections: [
      ['Abrir arquivos com segurança', 'open() abre um arquivo. O modo w grava e substitui o conteúdo; r lê. O bloco with fecha o arquivo mesmo quando ocorre um erro.'],
      ['Formato CSV', 'CSV guarda linhas e colunas em texto. csv.DictReader associa os nomes das colunas aos valores de cada linha.'],
    ],
    code: `import csv

with open("solicitacoes.csv", "w", encoding="utf-8", newline="") as arquivo:
    arquivo.write("cliente,categoria,status\\n")
    arquivo.write("Lia,Entrega,aberta\\n")
    arquivo.write("Caio,Financeiro,em análise\\n")

with open("solicitacoes.csv", encoding="utf-8", newline="") as arquivo:
    for linha in csv.DictReader(arquivo):
        print(linha["cliente"], "—", linha["categoria"], "—", linha["status"])`,
    inputs: '',
    practice: 'Crie uma terceira linha no CSV e imprima somente os clientes que ainda estão com status aberta. Os arquivos existem apenas no ambiente Python do navegador.',
    questions: [
      q('Qual modo de open() é usado para ler um arquivo?', ['"w"', '"r"', '"x"'], 1, 'O modo r abre um arquivo para leitura.'),
      q('O que DictReader oferece para cada linha?', ['Uma lista de processos', 'Um dicionário com nomes de colunas', 'Uma função para apagar arquivos'], 1, 'DictReader usa o cabeçalho CSV como chaves do dicionário.'),
      q('Qual é uma vantagem de usar with open(...)?', ['Fecha o arquivo ao sair do bloco', 'Salva na nuvem automaticamente', 'Converte CSV para planilha visual'], 0, 'O gerenciador de contexto fecha o arquivo ao sair do bloco.'),
    ],
  },
  {
    id: 'python-09',
    title: 'Introdução a classes e objetos',
    intro: 'Modele entidades da aplicação juntando estado e comportamentos relacionados.',
    sections: [
      ['Classes e instâncias', 'class define um tipo. Cada objeto criado a partir dele é uma instância e pode guardar seus próprios dados.'],
      ['Inicialização e métodos', '__init__ prepara os atributos iniciais. self aponta para a instância que está executando o método.'],
    ],
    code: `class Solicitacao:
    def __init__(self, cliente, categoria):
        self.cliente = cliente
        self.categoria = categoria
        self.status = "aberta"

    def resumir(self):
        return f"{self.cliente} — {self.categoria} — {self.status}"

pedido = Solicitacao("Nina", "Entrega")
pedido.status = "em análise"
print(pedido.resumir())`,
    inputs: '',
    practice: 'Adicione um atributo prioridade e mostre esse valor no método resumir(). Crie também uma segunda solicitação.',
    questions: [
      q('O que class define?', ['Uma nova classe ou tipo de objeto', 'Uma variável global', 'Uma repetição'], 0, 'class declara um tipo definido pelo programa.'),
      q('Quando __init__ é chamado?', ['Ao criar uma instância', 'Ao importar qualquer módulo', 'Quando o programa termina'], 0, '__init__ inicializa a instância recém-criada.'),
      q('O que self representa em um método?', ['O módulo atual', 'A instância atual', 'A classe base do Python'], 1, 'self referencia a instância que recebeu a chamada do método.'),
    ],
  },
  {
    id: 'python-10',
    title: 'Projeto: classificador de solicitações',
    intro: 'Integre funções, listas e condições em um pequeno fluxo de atendimento.',
    sections: [
      ['Planejar o fluxo', 'Separe o problema em etapas: receber mensagens, classificar cada uma e produzir um resumo legível.'],
      ['Compor e verificar', 'Funções pequenas facilitam manutenção e testes. Experimente entradas diferentes e confirme se cada regra encaminha a mensagem correta.'],
    ],
    code: `def classificar(mensagem):
    texto = mensagem.lower()
    if "pagamento" in texto or "cobrança" in texto:
        return "Financeiro"
    if "atras" in texto or "entrega" in texto:
        return "Entregas"
    return "Atendimento geral"

mensagens = [
    input("Primeira solicitação: "),
    input("Segunda solicitação: "),
]

for numero, mensagem in enumerate(mensagens, start=1):
    print(f"{numero}. {classificar(mensagem)} — {mensagem}")`,
    inputs: 'O pagamento apareceu duas vezes\nMinha encomenda está atrasada',
    practice: 'Inclua a palavra senha na categoria de atendimento geral e crie uma terceira mensagem para verificar a regra.',
    questions: [
      q('Por que separar a classificação em uma função?', ['Para reaproveitar e testar a regra', 'Para impedir o uso de listas', 'Para executar o programa sem Python'], 0, 'Uma função nomeada pode ser reutilizada e testada com diferentes entradas.'),
      q('O que enumerate(mensagens, start=1) fornece?', ['Índices iniciando em 1 junto aos itens', 'Apenas o último item', 'Uma lista ordenada em ordem alfabética'], 0, 'enumerate entrega um contador e o item correspondente.'),
      q('Qual regra tem prioridade no exemplo?', ['Atendimento geral', 'Entregas', 'Financeiro'], 2, 'A condição financeira vem primeiro e encerra a classificação quando corresponde.'),
    ],
  },
];
export const lessonKinds = {
  theory: ["Teoria", "Conceitos essenciais"],
  workshop: ["Oficina guiada", "Pratique passo a passo"],
  lab: ["Laboratório independente", "Resolva e valide"],
  revision: ["Revisão", "Recupere conceitos"],
  project: ["Projetos e desafios", "Cinco projetos obrigatórios e um desafio"],
  review: ["Revisão de projetos", "Qualidade e casos de borda"],
  exam: ["Exame final", "Avaliação integradora"],
};
const originalKinds=["theory","theory","theory","theory","theory","workshop","theory","workshop","theory","project"];
const originalExpected=[
 ["Olá, Ana!","Solicitação recebida:","Versão do atendimento: 1"],
 ["Encaminhar para revisão humana"],["Financeiro","Entrega","Geral"],
 ["Cliente: Rafa","Status: em análise","Histórico:"],["Bia: Entrega"],
 ["Prioridade registrada: 3"],["\"solicitacoes\": 4","\"media_minutos\": 13.5"],
 ["Lia — Entrega — aberta","Caio — Financeiro — em análise"],
 ["Nina — Entrega — em análise"],["Financeiro","Entregas"],
];
const originalHints=[
 ["Identifique as chamadas de input() antes de executar.","Crie uma variável canal e mostre-a com print()."],
 ["Converta a mensagem para minúsculas.","Inclua a nova regra antes de else."],
 ["O for percorre mensagens uma por vez.","Adicione um item à lista e compare a categoria."],
 ["Acesse valores pela chave entre colchetes.","Use append() para ampliar o histórico."],
 ["Separe a regra em funções pequenas.","Teste os limites 2 e 3."],
 ["Converta a entrada dentro do try.","O intervalo permitido inclui 1 e 5."],
 ["len() conta os itens da lista.","Adicione outro tempo e recalcule a média."],
 ["DictReader usa o cabeçalho como chaves.","Compare a chave status com aberta."],
 ["Declare prioridade no construtor.","Inclua self.prioridade no resumo."],
 ["Regras específicas vêm antes da regra geral.","Teste mensagens de cada categoria."],
];
const enrichedOriginal=baseLessons.map((x,i)=>({...x,kind:originalKinds[i],expected:originalExpected[i],hints:originalHints[i],requiredProject:false}));
const categories={
 theory:"Estude o conceito e relacione cada linha ao dado que ela transforma.",
 workshop:"Siga o exemplo, execute-o e altere uma entrada para observar a regra.",
 lab:"Trabalhe com dados reproduzíveis no navegador e valide cada saída.",
 revision:"Recupere os conceitos, explique as decisões e confira os casos de limite.",
 project:"Planeje a solução, implemente uma regra reutilizável e valide a entrega.",
 review:"Examine limites, erros e comportamento esperado antes de aceitar a solução.",
 exam:"Resolva de forma independente e use verificações para sustentar o resultado.",
};
const makeLesson=(r)=>({
 id:r[0],kind:r[1],title:r[2],intro:r[4],
 sections:[[r[3],r[5]],[ "Leitura e validação",categories[r[1]] ]],
 code:r[6],inputs:r[7],expected:r[8],practice:r[9],hints:r[10],
 questions:pythonQuizzes[r[0]],
 requiredProject:r[1]==="project",isFinalExam:r[1]==="exam"
});
const rows=[
["python-11","theory","Texto, f-strings e normalização","Strings e f-strings","Formate mensagens e normalize texto antes de aplicar regras.","f-strings inserem valores entre chaves; strip() remove espaços externos e lower() padroniza maiúsculas.",`cliente = "  Lia  ".strip()
canal = "WhatsApp"
print(f"Protocolo #42 — cliente: {cliente}")
print("Canal:", canal.lower())`,"",["Protocolo #42 — cliente: Lia","Canal: whatsapp"],"Use f-string para inserir o nome e strip() para retirar espaços.",["A letra f fica antes das aspas.","Normalize o nome antes de apresentar."]],
["python-12","theory","Números, arredondamento e booleanos","Números e comparações","Escolha operações numéricas adequadas e confira comparações.","round() arredonda; comparações produzem valores booleanos True ou False.",`media = round((6 + 8) / 4, 1)
dentro_do_prazo = 3 <= 5
print("Média:", media)
print("Dentro do prazo:", dentro_do_prazo)`,"",["Média: 3.5","Dentro do prazo: True"],"Altere os operandos para obter média 6.0 e teste um prazo fora do limite.",["/ produz divisão decimal.","<= devolve True ou False."]],
["python-13","workshop","Oficina: converter valores com segurança","Conversão e exceções","Converta uma quantidade digitada e dê retorno claro para entradas inválidas.","input() entrega texto; int() converte inteiros; except ValueError trata formatos inválidos.",`texto = input("Quantidade: ")
try:
    quantidade = int(texto)
    print(f"Quantidade registrada: {quantidade}")
except ValueError:
    print("Informe um número inteiro.")`,"25",["Quantidade registrada: 25"],"Troque a entrada para cinco e observe o tratamento do erro.",["Converta com int() dentro do try.","except ValueError roda se a conversão falhar."]],
["python-14","workshop","Oficina: acumular valores com laços","Laço for e acumuladores","Some durações de atendimento percorrendo uma lista.","Um acumulador inicia com zero e é atualizado em cada iteração de um for.",`duracoes = [8, 12, 5]
total = 0
for minutos in duracoes:
    total += minutos
print("Total de minutos:", total)
print("Atendimentos:", len(duracoes))`,"",["Total de minutos: 25","Atendimentos: 3"],"Inclua 15 na lista e confira o novo total.",["Inicialize total antes do laço.","Atualize com total += minutos."]],
["python-15","workshop","Oficina: filtrar uma lista","Listas e filtragem","Selecione solicitações pendentes e calcule quantas precisam de acompanhamento.","Uma list comprehension cria uma lista aplicando uma expressão e uma condição.",`status = ["aberta", "resolvida", "aberta", "em análise"]
pendentes = [item for item in status if item != "resolvida"]
print("Pendentes:", len(pendentes))
print("Status:", pendentes)`,"",["Pendentes: 3","aberta"],"Filtre somente itens com status aberta e compare os resultados.",["Leia a expressão da compreensão da esquerda para a direita.","Troque != por == para filtrar somente abertas."]],
["python-16","workshop","Oficina: resumir dados com dicionários","Dicionários e contagem","Conte ocorrências por categoria com um resumo simples.","Dicionários relacionam chaves a valores; get(chave, padrão) inicia uma contagem ausente.",`categorias = ["Entrega", "Financeiro", "Entrega"]
contagem = {}
for categoria in categorias:
    contagem[categoria] = contagem.get(categoria, 0) + 1
print("Entregas:", contagem["Entrega"])
print("Categorias:", len(contagem))`,"",["Entregas: 2","Categorias: 2"],"Acrescente Atendimento à lista e mostre sua contagem.",["Use a categoria como chave do dicionário.","get(categoria, 0) fornece zero para novas chaves."]],
["python-17","workshop","Oficina: decompor uma regra em funções","Funções pequenas e retorno","Separe cálculo de média e avaliação de desempenho em funções.","Funções recebem parâmetros, calculam um resultado local e devolvem valores com return.",`def media(valores):
    return round(sum(valores) / len(valores), 1)

def avaliar(tempo):
    return "Dentro da meta" if tempo <= 10 else "Acima da meta"

tempos = [8, 10, 12]
resultado = media(tempos)
print("Média:", resultado)
print(avaliar(resultado))`,"",["Média: 10.0","Dentro da meta"],"Crie uma função que priorize tarefas com mais de 24 horas.",["media() devolve o cálculo com return.","avaliar() recebe a média como argumento."]],
["python-18","workshop","Oficina: escrever verificações com assert","Asserções e testes rápidos","Escreva condições executáveis para conferir os resultados da regra.","assert sinaliza AssertionError quando uma condição esperada é falsa.",`def prioridade(horas):
    return "alta" if horas >= 24 else "normal"

assert prioridade(30) == "alta"
assert prioridade(2) == "normal"
print("As duas verificações passaram.")`,"",["As duas verificações passaram."],"Adicione uma asserção para o limite de 24 horas.",["Compare resultado real e esperado.","O print final roda depois das asserções."]],
["python-19","workshop","Oficina: testes automatizados com unittest","Testes automatizados","Agrupe verificações em uma suíte usando a biblioteca padrão.","unittest organiza métodos test_; assertEqual compara resultado e valor esperado.",`import unittest
import sys

def somar(a, b):
    return a + b

class TesteSoma(unittest.TestCase):
    def test_inteiros(self):
        self.assertEqual(somar(2, 3), 5)
    def test_negativos(self):
        self.assertEqual(somar(-1, -2), -3)

suite = unittest.defaultTestLoader.loadTestsFromTestCase(TesteSoma)
resultado = unittest.TextTestRunner(stream=sys.stdout, verbosity=0).run(suite)
print("Testes aprovados:", resultado.wasSuccessful())`,"",["Testes aprovados: True"],"Acrescente um teste de soma com zero.",["Nomes de testes começam com test_.","O runner escreve o resumo no fluxo indicado."]],
["python-20","lab","Laboratório: trabalhar com datas","Datas e formatação","Converta texto em data, some dias e apresente o prazo brasileiro.","strptime interpreta uma data; timedelta representa uma duração que pode ser somada.",`from datetime import datetime, timedelta
inicio = datetime.strptime("27/11/2026", "%d/%m/%Y")
prazo = inicio + timedelta(days=3)
print("Prazo:", prazo.strftime("%d/%m/%Y"))`,"",["Prazo: 30/11/2026"],"Altere a duração para sete dias.",["%d/%m/%Y representa dia/mês/ano.","Some timedelta ao objeto datetime."]],
["python-21","lab","Laboratório: ler e produzir JSON","Serialização JSON","Converta dados Python para JSON e recupere campos do objeto.","json.dumps() produz texto JSON; json.loads() lê texto JSON para estruturas Python.",`import json
texto = json.dumps({"curso": "Python", "gratuito": True}, ensure_ascii=False)
dados = json.loads(texto)
print("Curso:", dados["curso"])
print("Gratuito:", dados["gratuito"])`,"",["Curso: Python","Gratuito: True"],"Inclua carga horária 40 no objeto e imprima o campo.",["dumps transforma objeto em texto.","loads reconstrói o objeto Python."]],
["python-22","lab","Laboratório: processar CSV em memória","CSV e fluxos de texto","Leia linhas CSV reproduzíveis sem acessar arquivos pessoais.","csv.DictReader associa cabeçalhos a valores; StringIO representa um fluxo em memória.",`import csv
from io import StringIO
arquivo = StringIO("cliente,status\\nLia,aberta\\nCaio,resolvida\\n")
for linha in csv.DictReader(arquivo):
    if linha["status"] == "aberta":
        print("Acompanhar:", linha["cliente"])`,"",["Acompanhar: Lia"],"Acrescente uma linha aberta e confira quem aparece.",["StringIO aceita texto como se fosse arquivo.","O cabeçalho define as chaves do dicionário."]],
["python-23","lab","Laboratório: salvar arquivos no ambiente virtual","Leitura e gravação de arquivos","Grave e leia um arquivo dentro do sistema isolado do Pyodide.","open() em modo w grava; modo r lê. with fecha o arquivo ao sair do bloco.",`with open("resumo.txt", "w", encoding="utf-8") as arquivo:
    arquivo.write("3 solicitações pendentes")
with open("resumo.txt", encoding="utf-8") as arquivo:
    conteudo = arquivo.read()
print(conteudo)`,"",["3 solicitações pendentes"],"Grave duas linhas com chr(10) e imprima cada linha.",["Abra em modo w para escrever.","Abra novamente para ler o conteúdo."]],
["python-24","lab","Laboratório: calcular valor de estoque","Mapeamento e agregação","Calcule o valor do estoque com quantidades e preços unitários.","Uma expressão geradora calcula subtotais e sum() agrega os valores.",`itens = [("cabo", 4, 12.5), ("adaptador", 8, 3.0)]
total = sum(quantidade * preco for nome, quantidade, preco in itens)
print("Valor do estoque:", round(total, 2))`,"",["Valor do estoque: 74.0"],"Adicione três itens a R$ 2,50.",["Subtotal é quantidade vezes preço.","O total é 4 × 12,50 + 8 × 3,00."]],
["python-25","lab","Laboratório: validar endereço com regex","Expressões regulares","Valide um formato simples antes de aceitar um dado de contato.","re.fullmatch() exige que toda a string corresponda ao padrão; isso não confirma que a caixa postal existe.",`import re
endereco = input("E-mail: ")
valido = re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[^@\\s]+", endereco) is not None
print("E-mail válido:", valido)`,"ana@example.com",["E-mail válido: True"],"Teste um endereço sem @ e outro que contenha espaços.",["fullmatch corresponde ao texto inteiro.","O padrão exige texto antes e depois do @."]],
["python-26","lab","Laboratório: preparar payloads para APIs","Estruturas de payload","Monte e valide localmente um dicionário que poderia ser enviado a uma API.","Payloads frequentemente usam dicionários serializados em JSON; validar campos reduz solicitações incompletas.",`import json
payload = {"cliente": "Bia", "prioridade": 2, "status": "aberta"}
obrigatorios = {"cliente", "prioridade", "status"}
print("Payload válido:", obrigatorios.issubset(payload))
print(json.dumps(payload, ensure_ascii=False, sort_keys=True))`,"",["Payload válido: True","\"cliente\": \"Bia\""],"Remova um campo e teste a validação; depois acrescente categoria.",["issubset verifica se todas as chaves estão presentes.","sort_keys organiza a apresentação do JSON."]],
["python-27","lab","Laboratório: organizar caminhos com pathlib","Caminhos portáveis","Grave e leia arquivos usando objetos Path no sistema virtual do navegador.","pathlib.Path compõe caminhos de forma portável; write_text() e read_text() manipulam texto.",`from pathlib import Path
relatorio = Path("dados") / "resumo.txt"
relatorio.parent.mkdir(exist_ok=True)
relatorio.write_text("aulas concluídas: 4", encoding="utf-8")
print(relatorio.name)
print(relatorio.read_text(encoding="utf-8"))`,"",["resumo.txt","aulas concluídas: 4"],"Altere o nome do arquivo e acrescente outra informação.",["O operador / combina caminhos.","Crie a pasta pai antes de gravar."]],
["python-28","lab","Laboratório: resumir dados com statistics","Estatística descritiva","Compare média e mediana para interpretar uma lista com valor extremo.","statistics.mean() calcula média e median() calcula o ponto central dos dados ordenados.",`from statistics import mean, median
tempos = [8, 9, 10, 60]
print("Média:", round(mean(tempos), 1))
print("Mediana:", median(tempos))`,"",["Média: 21.8","Mediana: 9.5"],"Remova 60 e compare a média com a mediana.",["Com quatro números a mediana é a média dos dois centrais.","O valor 60 puxa a média para cima."]],
["python-29","lab","Laboratório: modelar um chamado com classe","Classes, estado e métodos","Modele um chamado com atributos próprios e um método para alterar seu estado.","Uma classe agrupa estado e comportamento; self referencia a instância atual.",`class Chamado:
    def __init__(self, protocolo, status="aberto"):
        self.protocolo = protocolo
        self.status = status
    def concluir(self):
        self.status = "resolvido"

chamado = Chamado(42)
chamado.concluir()
print(f"#{chamado.protocolo}: {chamado.status}")`,"",["#42: resolvido"],"Adicione categoria ao construtor e inclua-a no resumo.",["O construtor inicializa atributos.","concluir() altera self.status."]],
["python-30","revision","Revisão: tipos, listas e dicionários","Estruturas fundamentais","Recupere estruturas de dados com um resumo de solicitações.","Listas guardam sequências; dicionários relacionam chaves a valores; len() conta itens.",`solicitacoes = [
    {"cliente": "Lia", "status": "aberta"},
    {"cliente": "Rui", "status": "resolvida"},
]
abertas = [item for item in solicitacoes if item.get("status") == "aberta"]
print("Abertas:", len(abertas))
print("Cliente:", abertas[0]["cliente"])`,"",["Abertas: 1","Cliente: Lia"],"Acrescente uma solicitação aberta.",["Cada elemento da lista é um dicionário.","Filtre pela chave status."]],
["python-31","revision","Revisão: funções, decisões e laços","Fluxo de controle","Combine função, if e for para encaminhar uma fila de mensagens.","A função encapsula a regra; a condicional escolhe o rótulo e o laço percorre a fila.",`def encaminhar(mensagem):
    texto = mensagem.lower()
    if "entrega" in texto:
        return "Logística"
    return "Atendimento"
fila = ["Entrega atrasada", "Dúvida sobre cadastro"]
for mensagem in fila:
    print(encaminhar(mensagem))`,"",["Logística","Atendimento"],"Inclua uma regra financeira e uma nova mensagem.",["A função devolve um rótulo por mensagem.","O laço roda uma vez por item."]],
["python-32","revision","Revisão: exceções e testes","Validação confiável","Trate uma conversão inválida e confirme o comportamento com assert.","Exceções tratam entradas inválidas; assert verifica automaticamente o resultado esperado.",`def converter(valor):
    try:
        return int(valor)
    except ValueError:
        return None
assert converter("7") == 7
assert converter("sete") is None
print("Validação e testes: OK")`,"",["Validação e testes: OK"],"Inclua uma verificação para a string vazia.",["except devolve None quando int() falha.","Ambas as asserções precisam passar."]],
["python-33","project","Projeto obrigatório 1: central de solicitações","Classificação e fila","Construa uma central que classifica mensagens e contabiliza categorias.","Integre funções, listas, condicionais e dicionários; teste cada regra da fila.",`def classificar(mensagem):
    texto = mensagem.lower()
    if "pagamento" in texto:
        return "Financeiro"
    if "entrega" in texto or "atras" in texto:
        return "Logística"
    return "Geral"
mensagens = ["Pagamento duplicado", "Entrega atrasada", "Trocar senha"]
resumo = {}
for mensagem in mensagens:
    categoria = classificar(mensagem)
    resumo[categoria] = resumo.get(categoria, 0) + 1
print("Financeiro:", resumo["Financeiro"])
print("Logística:", resumo["Logística"])
print("Geral:", resumo["Geral"])`,"",["Financeiro: 1","Logística: 1","Geral: 1"],"Acrescente regra de cancelamento e mensagem correspondente.",["Use a categoria como chave e a frequência como valor.","Teste pelo menos uma mensagem em cada regra."]],
["python-34","project","Projeto obrigatório 2: relatório de despesas","Relatório financeiro","Calcule despesas por categoria e produza totais verificáveis.","Use geradores e filtros; aplicações financeiras reais devem considerar Decimal para precisão.",`despesas = [
    {"categoria": "transporte", "valor": 18.5},
    {"categoria": "alimentação", "valor": 32.0},
    {"categoria": "transporte", "valor": 7.5},
]
total = sum(item["valor"] for item in despesas)
transporte = sum(item["valor"] for item in despesas if item["categoria"] == "transporte")
print("Total: R$", round(total, 2))
print("Transporte: R$", round(transporte, 2))
print("Lançamentos:", len(despesas))`,"",["Total: R$ 58.0","Transporte: R$ 26.0","Lançamentos: 3"],"Acrescente uma despesa e calcule o total de alimentação.",["Use sum() para agregar valores.","A soma geral inclui todos os lançamentos."]],
["python-35","project","Projeto obrigatório 3: painel de estudos","Acompanhamento de estudos","Monte um painel que informe horas planejadas e aulas concluídas.","Dicionários reúnem indicadores nomeados; listas permitem filtrar itens concluídos.",`aulas = [
    {"titulo": "Variáveis", "horas": 2, "concluida": True},
    {"titulo": "Funções", "horas": 3, "concluida": True},
    {"titulo": "Arquivos", "horas": 2, "concluida": False},
]
horas = sum(aula["horas"] for aula in aulas)
concluidas = [aula for aula in aulas if aula["concluida"]]
proxima = [a["titulo"] for a in aulas if not a["concluida"]][0]
print("Horas planejadas:", horas)
print("Aulas concluídas:", len(concluidas))
print("Próxima aula:", proxima)`,"",["Horas planejadas: 7","Aulas concluídas: 2","Próxima aula: Arquivos"],"Acrescente uma aula em andamento e calcule horas restantes.",["Some o campo horas de cada registro.","Filtre concluida igual a False para achar a próxima aula."]],
["python-36","project","Projeto obrigatório 4: agenda de atendimentos","Agenda e duração","Calcule horários finais e a carga total de uma agenda simples.","datetime e timedelta representam horários e durações; o laço atualiza o próximo início.",`from datetime import datetime, timedelta
inicio = datetime.strptime("09:00", "%H:%M")
duracoes = [1, 2, 1]
horas = 0
for duracao in duracoes:
    fim = inicio + timedelta(hours=duracao)
    print(inicio.strftime("%H:%M"), "—", fim.strftime("%H:%M"))
    inicio = fim
    horas += duracao
print("Carga total:", horas, "horas")`,"",["09:00 — 10:00","10:00 — 12:00","12:00 — 13:00","Carga total: 4 horas"],"Acrescente outro atendimento à agenda.",["Atualize inicio para o horário final calculado.","Some cada duração no acumulador."]],
["python-37","project","Projeto obrigatório 5: inventário com alerta","Inventário e reposição","Gere um inventário valorizado e destaque itens abaixo do estoque mínimo.","Combine registros, cálculo de subtotais e filtro de reposição em uma entrega verificável.",`itens = [
    {"nome": "cabo", "quantidade": 4, "minimo": 5, "preco": 12.5},
    {"nome": "adaptador", "quantidade": 8, "minimo": 4, "preco": 3.0},
]
valor = sum(i["quantidade"] * i["preco"] for i in itens)
alertas = [i["nome"] for i in itens if i["quantidade"] < i["minimo"]]
print("Valor total:", round(valor, 2))
print("Itens para repor:", ", ".join(alertas))`,"",["Valor total: 74.0","Itens para repor: cabo"],"Inclua um item exatamente no mínimo e decida se gera alerta.",["O alerta usa menor que o estoque mínimo.","Multiplique quantidade pelo preço em cada registro."]],
["python-38","review","Revisão de projetos: qualidade e casos de borda","Revisão e testes de borda","Revise uma regra de prioridade com casos comuns, limite e entrada inválida.","Compare comportamento real e esperado; casos de borda exercitam fronteiras válidas e inválidas.",`def prioridade(horas):
    if horas < 0:
        raise ValueError("Horas não podem ser negativas")
    return "alta" if horas >= 24 else "normal"
assert prioridade(24) == "alta"
assert prioridade(23) == "normal"
try:
    prioridade(-1)
except ValueError:
    print("Caso inválido tratado.")
print("Revisão concluída.")`,"",["Caso inválido tratado.","Revisão concluída."],"Inclua um caso de zero horas e decida o resultado esperado.",["Teste exatamente o limite 24.","Trate a exceção esperada com try/except."]],
["python-39","revision","Preparação para o exame final","Integração de conceitos","Aplique validação, funções, estruturas e testes antes do exame integrador.","Uma solução confiável valida entrada, aplica regras nomeadas e cobre os resultados com testes.",`def classificar(valor):
    try:
        horas = float(valor)
    except ValueError:
        return "inválido"
    if horas < 0:
        return "inválido"
    return "prioritário" if horas >= 24 else "regular"
assert classificar("30") == "prioritário"
assert classificar("5") == "regular"
assert classificar("x") == "inválido"
print("Preparação aprovada: 3 casos.")`,"",["Preparação aprovada: 3 casos."],"Acrescente o caso-limite de 24 horas.",["Converta texto antes de comparar valores.","Retorne cedo para entradas inválidas."]],
["python-40","exam","Exame final: sistema de triagem Lindoq no Radar","Exame integrador","Implemente e valide uma triagem que classifica chamados e apresenta indicadores.","O exame integra funções, strings, listas, dicionários, condicionais, laços, validação e testes.",`def classificar(mensagem):
    texto = mensagem.lower()
    if "pagamento" in texto:
        return "Financeiro"
    if "atraso" in texto or "entrega" in texto:
        return "Logística"
    return "Geral"
mensagens = ["Pagamento duplicado", "Entrega em atraso", "Dúvida de acesso"]
resumo = {}
for mensagem in mensagens:
    categoria = classificar(mensagem)
    resumo[categoria] = resumo.get(categoria, 0) + 1
assert sum(resumo.values()) == len(mensagens)
print("Financeiro:", resumo["Financeiro"])
print("Logística:", resumo["Logística"])
print("Geral:", resumo["Geral"])
print("Exame: verificações aprovadas.")`,"",["Financeiro: 1","Logística: 1","Geral: 1","Exame: verificações aprovadas."],"Implemente cancelamento, teste entrada desconhecida e valide o total.",["Classifique cada mensagem em uma função.","Compare soma das frequências com o total de mensagens."]],
];
const extendedLessons=rows.map(makeLesson);
export const lessons=[...enrichedOriginal,...extendedLessons].map(lesson => ({
  ...lesson,
  practice: pythonTask(lesson),
  hints: [...new Set([...buildPythonCriteria(lesson).map(item => item.hint), ...lesson.hints])].slice(0, 3),
}));