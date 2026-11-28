const starters = {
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
  return starters[lesson.id] ?? lesson.code;
}
