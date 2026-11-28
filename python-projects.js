const starters = {
  "python-01": `nome = input("Seu nome: ")
mensagem = input("Como posso ajudar? ")
versao = 1

# Apresente a saudação, a mensagem e a versão em três linhas.`,
  "python-02": `mensagem = input("Mensagem: ").lower()

# Escolha o destino pelo assunto e imprima uma linha.`,
  "python-03": `mensagens = [
    "Quero saber do meu pedido",
    "O pagamento não foi aprovado",
    "Minha entrega está atrasada",
]

for mensagem in mensagens:
    # Classifique esta mensagem e mostre categoria e texto.
    pass`,
  "python-04": `solicitacao = {"cliente": "Rafa", "status": "aberta", "prioridade": 2}
historico = ["Mensagem recebida"]

# Atualize o chamado e registre a etapa de classificação.

print("Status:", solicitacao["status"])`,
  "python-05": `def classificar(mensagem):
    pass

def criar_resumo(cliente, mensagem):
    pass

print(criar_resumo("Bia", "Minha entrega está em atraso"))`,
  "python-06": `def validar_prioridade(valor):
    # Converta a entrada, confira o intervalo e mostre o resultado.
    pass

entrada = input("Prioridade de 1 a 5: ")
validar_prioridade(entrada)`,
  "python-07": `import json
from statistics import mean

tempos_minutos = [12, 18, 15, 9]
relatorio = {}
# Preencha os dois indicadores antes de serializar o relatório.
print(json.dumps(relatorio, ensure_ascii=False))`,
  "python-08": `import csv

with open("solicitacoes.csv", "w", encoding="utf-8", newline="") as arquivo:
    arquivo.write("cliente,categoria,status\n")
    # Grave os dois registros.

# Reabra o CSV e mostre os chamados.`,
  "python-09": `class Solicitacao:
    def __init__(self, cliente, categoria):
        self.cliente = cliente
        # Guarde a categoria e o status inicial.

    def resumir(self):
        pass

pedido = Solicitacao("Nina", "Entrega")
pedido.status = "em análise"
print(pedido.resumir())`,
  "python-10": `def classificar(mensagem):
    pass

mensagens = [input("Primeira solicitação: "), input("Segunda solicitação: ")]
# Mostre número, categoria e mensagem para cada solicitação.`,
  "python-11": `cliente = "  Lia  "
canal = "WhatsApp"
# Limpe o nome e apresente protocolo e canal.`,
  "python-12": `horas = [6, 8]
dias = 4
limite = 5
dias_utilizados = 3
# Calcule media e dentro_do_prazo e mostre os indicadores.`,
  "python-13": `texto = input("Quantidade: ")
# Converta texto em quantidade e trate o erro de conversão.`,
  "python-14": `duracoes = [8, 12, 5]
total = 0
for minutos in duracoes:
    # Acumule a duração deste atendimento.
    pass
print("Total de minutos:", total)
# Mostre também a quantidade de atendimentos.`,
  "python-15": `status = ["aberta", "resolvida", "aberta", "em análise"]
pendentes = []
# Selecione os registros e mostre a quantidade pendente.`,
  "python-16": `categorias = ["Entrega", "Financeiro", "Entrega"]
contagem = {}
# Conte cada categoria e apresente o resumo.`,
  "python-17": `def media(valores):
    pass

def avaliar(tempo):
    pass

tempos = [8, 10, 12]
print("Média:", media(tempos))`,
  "python-18": `def prioridade(horas):
    pass

assert prioridade(30) == "alta"
assert prioridade(2) == "normal"
print("As duas verificações passaram.")`,
  "python-19": `import sys
import unittest

def somar(a, b):
    pass

class TesteSoma(unittest.TestCase):
    def test_inteiros(self):
        # Compare a soma obtida com a esperada.
        pass
    # Inclua um método para números negativos.

suite = unittest.defaultTestLoader.loadTestsFromTestCase(TesteSoma)
resultado = unittest.TextTestRunner(stream=sys.stdout, verbosity=0).run(suite)`,
  "python-20": `from datetime import datetime, timedelta
inicio = datetime.strptime("27/11/2026", "%d/%m/%Y")
# Calcule prazo e formate a data para o leitor.`,
  "python-21": `import json
curso = {"curso": "Python", "gratuito": True}
# Crie texto com o JSON, leia de volta em dados e exiba os campos.`,
  "python-22": `import csv
from io import StringIO

arquivo = StringIO("cliente,status\nLia,aberta\nCaio,resolvida\n")
# Percorra os registros e selecione quem precisa de acompanhamento.`,
  "python-23": `from pathlib import Path
resumo = Path("resumo.txt")
# Grave a frase, leia em conteudo e apresente o resultado.`,
  "python-24": `itens = [("cabo", 4, 12.5), ("adaptador", 8, 3.0)]
total = 0
# Calcule o valor dos dois produtos e apresente o total.`,
  "python-25": `import re
endereco = input("E-mail: ")
# Defina valido com um booleano e mostre a decisão.`,
  "python-26": `import json
payload = {"cliente": "Bia"}
obrigatorios = set()
# Complete o contrato e exiba sua validação e o JSON.`,
  "python-27": `from pathlib import Path
relatorio = Path("dados") / "resumo.txt"
# Crie a pasta, grave o texto e apresente o que foi lido.`,
  "python-28": `from statistics import mean, median
tempos = [8, 9, 10, 60]
# Calcule e apresente os dois indicadores.`,
  "python-29": `class Chamado:
    def __init__(self, protocolo, status="aberto"):
        self.protocolo = protocolo
        # Inicialize o estado.

    def concluir(self):
        pass`,
  "python-30": `solicitacoes = [
    {"cliente": "Lia", "status": "aberta"},
    {"cliente": "Rui", "status": "resolvida"},
]
abertas = []
# Filtre os registros e exiba quantidade e primeiro cliente.`,
  "python-31": `def encaminhar(mensagem):
    pass

fila = ["Entrega atrasada", "Dúvida sobre cadastro"]
# Encaminhe todas as mensagens.`,
  "python-32": `def converter(valor):
    # Tente converter e trate entradas inválidas.
    pass

print(converter("7"))`,
  "python-38": `def prioridade(horas):
    # Valide a duração antes de classificá-la.
    pass

# Experimente a função com 23, 24 e uma duração negativa.`,
  "python-39": `def classificar(valor):
    # Leia o número e devolva uma das três classificações.
    pass

print(classificar("23.5"))`,
  "python-33": `def classificar(mensagem):
    # TODO: normalize o texto e devolva a categoria.
    raise NotImplementedError

mensagens = ["Pagamento duplicado", "Entrega atrasada", "Trocar senha"]
resumo = {}
# TODO: percorra as mensagens e monte o resumo.
# Imprima "Financeiro: 1", "Logística: 1" e "Geral: 1" com os valores calculados.`,
  "python-34": `despesas = [
    {"categoria": "transporte", "valor": 18.5},
    {"categoria": "alimentação", "valor": 32.0},
    {"categoria": "transporte", "valor": 7.5},
]
# TODO: calcule total e transporte. Mostre também o número de lançamentos.
# Use os rótulos "Total: R$", "Transporte: R$" e "Lançamentos:".`,
  "python-35": `aulas = [
    {"titulo": "Variáveis", "horas": 2, "concluida": True},
    {"titulo": "Funções", "horas": 3, "concluida": True},
    {"titulo": "Arquivos", "horas": 2, "concluida": False},
]
# TODO: calcule horas, separe as concluidas e encontre a proxima aula.
# Use os rótulos "Horas planejadas:", "Aulas concluídas:" e "Próxima aula:".`,
  "python-36": `from datetime import datetime, timedelta

inicio = datetime.strptime("09:00", "%H:%M")
duracoes = [1, 2, 1]
horas = 0
# TODO: para cada duração, calcule e imprima o intervalo como 09:00 — 10:00.
# Mostre "Carga total: 4 horas" com o valor calculado.`,
  "python-37": `itens = [
    {"nome": "cabo", "quantidade": 4, "minimo": 5, "preco": 12.5},
    {"nome": "adaptador", "quantidade": 8, "minimo": 4, "preco": 3.0},
]
# TODO: calcule valor e reúna os nomes em alertas.
# Use os rótulos "Valor total:" e "Itens para repor:".`,
  "python-40": `def classificar(mensagem):
    # TODO: classifique em Financeiro, Logística ou Geral.
    raise NotImplementedError

mensagens = ["Pagamento duplicado", "Entrega em atraso", "Dúvida de acesso"]
resumo = {}
# TODO: conte as categorias e confira se a soma equivale ao tamanho da lista.
# Mostre "Financeiro: 1", "Logística: 1", "Geral: 1" e "Exame: verificações aprovadas.".`,
};

export function getPythonStarter(lesson) {
  return starters[lesson.id];
}
