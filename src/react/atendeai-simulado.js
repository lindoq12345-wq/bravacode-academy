// AtendeAI — robô SIMULADO para a vitrine do site (atendeai-demo.html).
// 100% no navegador: nenhuma chamada de rede, nenhum WhatsApp real,
// nenhum número real, nenhum dado pessoal coletado.
// Base: FAQ de demonstração do provedor (fatura, sinal, reboot, Wi-Fi, APN),
// adaptada para vitrine pública — o robô NUNCA pede CPF, senha ou dado pessoal.
// Quando não sabe responder, faz transbordo simulado com protocolo DEMO-....

function normalizar(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function contem(texto, palavras) {
  return palavras.some((p) => texto.includes(p));
}

export const FAQ_SIMULADO = [
  {
    categoria: "fatura",
    palavras: ["fatura", "boleto", "segunda via", "vencimento", "vencida", "pagar a conta", "pagamento"],
    resposta:
      "A 2ª via da fatura pode ser paga pelo aplicativo do provedor ou na área do cliente no site. " +
      "Nesta demonstração não gero boleto de verdade — é só um exemplo de como o atendimento responde. " +
      "Se a fatura já venceu, o atendente humano confirma o valor atualizado para você.",
  },
  {
    categoria: "sinal",
    palavras: ["sem sinal", "caiu", "internet caiu", "sem internet", "los", "fibra", "lenta", "lento", "caindo", "oscilando"],
    resposta:
      "Vamos testar: a luz LOS do modem está vermelha ou piscando? Se estiver vermelha, é problema na fibra e abro um chamado técnico. " +
      "Se estiver apagada, desliga o modem da tomada por 30 segundos e liga de novo.",
  },
  {
    categoria: "reboot",
    palavras: ["reinici", "reboot", "resetar", "desligar e ligar", "roteador"],
    resposta:
      "Tira o cabo de energia do roteador e do modem da tomada, espera 30 segundos e liga primeiro o modem, depois o roteador. " +
      "Aguarda uns 2 minutos até as luzes ficarem estáveis.",
  },
  {
    categoria: "wifi",
    palavras: ["wifi", "wi-fi", "senha do wifi", "senha da internet", "rede nao aparece", "nao aparece na lista", "trocar a senha", "mudar a senha"],
    resposta:
      "Para trocar a senha do Wi-Fi, usa o aplicativo do provedor em “Minha rede Wi-Fi”. " +
      "Se a rede não aparece na lista do celular, confere se o roteador está ligado e se a luz do Wi-Fi está acesa, e reinicia o roteador. " +
      "Nesta demonstração eu não troco senha de verdade — é só um exemplo.",
  },
  {
    categoria: "apn",
    palavras: ["apn", "chip", "dados moveis", "celular sem internet", "nao conecta no celular"],
    resposta:
      "Para configurar o APN: em Configurações > Rede móvel > APN, cria um novo com o nome do provedor. " +
      "Depois reinicia o celular. Se o APN estiver certo e mesmo assim não conectar, confere se os dados móveis estão ligados e se o chip tem sinal.",
  },
];

const TRANSBORDO_PALAVRAS = [
  "contestar", "contestacao", "valor a mais", "cobranca indevida", "cobrado a mais",
  "cancelar", "cancelamento", "reembolso", "estorno",
  "falar com humano", "falar com atendente", "falar com uma pessoa", "quero um humano",
  "atendente humano", "ouvidoria", "reclamacao formal", "processo",
];

export function gerarProtocolo(contador) {
  const agora = new Date();
  const data = `${agora.getFullYear()}${String(agora.getMonth() + 1).padStart(2, "0")}${String(agora.getDate()).padStart(2, "0")}`;
  return `DEMO-${data}-${String(contador).padStart(4, "0")}`;
}

// Contador do protocolo: só existe nesta página, some ao recarregar.
// Não é persistência — a fila real do AtendeAI (SQLite + GET /handover) vive no repo do AtendeAI, não aqui.
let contadorProtocolo = 0;

export function responderSimulado(texto) {
  const limpo = String(texto ?? "").trim();
  const n = normalizar(limpo);
  if (limpo.length < 3) {
    return { tipo: "faq", categoria: "saudacao", resposta: "Pode me dizer o que aconteceu com a sua internet? Por exemplo: fatura, sem sinal, Wi-Fi ou APN.", protocolo: null };
  }
  if (contem(n, ["oi", "ola", "bom dia", "boa tarde", "boa noite"]) && n.length < 20) {
    return { tipo: "faq", categoria: "saudacao", resposta: "Olá! Sou o atendente de demonstração do AtendeAI. Posso ajudar com fatura, sinal, reboot do roteador, Wi-Fi e APN. O que aconteceu?", protocolo: null };
  }
  if (contem(n, TRANSBORDO_PALAVRAS)) {
    contadorProtocolo += 1;
    const protocolo = gerarProtocolo(contadorProtocolo);
    return {
      tipo: "transbordo",
      categoria: "humano",
      resposta: `Entendi — esse caso precisa de um atendente humano. Abri o protocolo ${protocolo} e passei para a fila da equipe. Nesta demonstração o protocolo é fictício, só para mostrar como o transbordo funciona.`,
      protocolo,
    };
  }
  for (const item of FAQ_SIMULADO) {
    if (contem(n, item.palavras)) {
      return { tipo: "faq", categoria: item.categoria, resposta: item.resposta, protocolo: null };
    }
  }
  contadorProtocolo += 1;
  const protocolo = gerarProtocolo(contadorProtocolo);
  return {
    tipo: "transbordo",
    categoria: "humano",
    resposta: `Não entendi bem — e, em vez de chutar, vou passar para um atendente humano. Protocolo ${protocolo}. Nesta demonstração o protocolo é fictício, só para mostrar como o transbordo funciona.`,
    protocolo,
  };
}

// Tickets fictícios da fila de demonstração — nomes e números inventados.
// Igual aos do painel do Claude ("Painel AtendeAI — Fila de Atendimento").
export const TICKETS_DEMONSTRACAO = [
  { protocolo: "DEMO-20261213-0001", cliente: "Ana", categoria: "Sinal", espera: "2 min", status: "Aguardando" },
  { protocolo: "DEMO-20261213-0002", cliente: "Bruno", categoria: "Fatura", espera: "7 min", status: "Aguardando" },
  { protocolo: "DEMO-20261213-0003", cliente: "Carla", categoria: "Wi-Fi", espera: "9 min", status: "Aguardando" },
  { protocolo: "DEMO-20261213-0004", cliente: "Daniel", categoria: "Sinal", espera: "4 min", status: "Aguardando" },
  { protocolo: "DEMO-20261213-0005", cliente: "Elisa", categoria: "Fatura", espera: "6 min", status: "Aguardando" },
];

export function resetarContadorProtocolo() {
  contadorProtocolo = 0;
}
