// AtendeAI — robô SIMULADO para a vitrine do site (atendeai-demo.html).
// 100% no navegador: nenhuma chamada de rede, nenhum WhatsApp real,
// nenhum número real, nenhum dado pessoal coletado.
// Base: a FAQ REAL validada pelo Lindoq em 14/12/2026 (7 itens do call
// center dele — 2ª via, negociação, LOS, reboot, Wi-Fi, APN, contestação),
// adaptada para vitrine pública. O robô NUNCA pede CPF, senha ou dado
// pessoal. Fluxos sensíveis (negociação, contestação) sempre vão para um
// atendente humano, com protocolo DEMO-..., sem valores e sem promessa de
// prazo — e pedem o nome completo, como o bot real faz.
// Problemas de equipamento (ex.: impressora offline) entram num pequeno
// fluxo de diagnóstico com estado: no máximo 3 perguntas, verificações
// seguras, e oferta de sessão remota simulada (só visualização, com
// aprovação por sessão) quando o guia não resolve. O estado vive só na
// memória desta página e some ao recarregar — não é persistência.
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

// Palavras curtas só valem como palavra inteira ("fone" não pode casar
// dentro de "telefone").
function contemPalavra(texto, palavra) {
  return new RegExp(`\\b${palavra}\\b`).test(texto);
}

// FAQ real validada em 14/12/2026. Itens com `transbordo: true` nunca são
// respondidos pelo robô: abrem protocolo para o humano, sem valores e sem
// promessa de prazo. Itens com `pedirNome: true` pedem o nome completo no
// fim da resposta, como o bot real faz nos fluxos sensíveis.
export const FAQ_SIMULADO = [
  {
    categoria: "negociacao",
    palavras: ["negociar", "negociacao", "desconto", "parcelar", "parcela", "valor menor", "abaixar o valor", "tem desconto", "posso parcelar"],
    transbordo: true,
    resposta:
      "Temos condições padrão de negociação, mas os valores são definidos pela nossa equipe — não informo valores por aqui. " +
      "Já registrei seu pedido para um atendente negociar com você. Para registrar, me diga seu nome completo — nunca peço CPF ou senha por aqui.",
  },
  {
    categoria: "contestacao",
    palavras: ["contestar", "contestacao", "valor a mais", "cobranca indevida", "cobrado a mais", "cobraram um valor", "fatura veio errada", "fatura errada"],
    transbordo: true,
    resposta:
      "Vou registrar sua contestação para um atendente analisar — não prometo estorno nem ajuste por aqui. " +
      "Me diga: qual fatura, qual valor e o que está errado? Se tiver a foto da fatura, pode mandar depois; sem ela o pedido segue mesmo assim. " +
      "Para registrar, me diga também seu nome completo — nunca peço CPF ou senha por aqui.",
  },
  {
    categoria: "fatura",
    palavras: ["fatura", "boleto", "segunda via", "vencimento", "vencida", "pagar a conta", "pagamento"],
    resposta:
      "Você pode pegar a 2ª via da fatura no aplicativo do provedor, no site ou pelo link oficial. " +
      "Confira o beneficiário antes de pagar. Nesta demonstração não gero boleto de verdade — é só um exemplo de como o atendimento responde. " +
      "Se não conseguir, me diga e eu abro o pedido com protocolo para um atendente enviar. " +
      "Se quiser deixar o atendimento registrado com seu nome, me diga seu nome completo — nunca peço CPF ou senha por aqui.",
    pedirNome: true,
  },
  {
    categoria: "sinal",
    palavras: ["sem sinal", "caiu", "internet caiu", "sem internet", "los", "fibra", "lenta", "lento", "caindo", "oscilando", "luz vermelha"],
    resposta:
      "Vamos conferir: a luz LOS do modem está vermelha? Se estiver, confere se o cabo de fibra (o fininho) está conectado no modem e se não está dobrado, amassado ou solto — sem olhar direto para a ponta da fibra e sem desconectar o cabo sem orientação. " +
      "Antes de agendar visita, a equipe confere na central: pode haver falha massiva na região. Se o LOS continuar vermelho, abro um chamado técnico com protocolo.",
  },
  {
    categoria: "reboot",
    palavras: ["reinici", "reboot", "resetar", "desligar e ligar", "roteador"],
    resposta:
      "O reboot é só tirar o modem da tomada, esperar 30 segundos e ligar de novo — depois aguarda 2 a 3 minutos até as luzes estabilizarem. " +
      "Atenção: a ONT é separada do roteador, e o botão reset NUNCA deve ser apertado, porque apaga a configuração.",
  },
  {
    categoria: "wifi",
    palavras: ["wifi", "wi-fi", "senha do wifi", "senha da internet", "rede nao aparece", "nao aparece na lista", "trocar a senha", "mudar a senha"],
    resposta:
      "Para trocar a senha do Wi-Fi, usa o aplicativo do provedor ou a página de administração do roteador — a senha só você digita no lugar dela, eu nunca peço a senha atual nem a nova. " +
      "Se a rede não aparece na lista do celular, confere se o roteador está ligado e se a luz do Wi-Fi está acesa, e reinicia o roteador. " +
      "Se quiser, posso registrar o pedido de troca com aprovação sua e de um atendente humano. Nesta demonstração eu não troco senha de verdade — é só um exemplo.",
    pedirNome: true,
  },
  {
    categoria: "apn",
    palavras: ["apn", "chip", "dados moveis", "celular sem internet", "nao conecta no celular"],
    resposta:
      "O provedor envia a configuração (APN) por SMS automático — abre a mensagem e aplica, depois reinicia o celular. " +
      "Se o SMS não chegar, confere se o chip tem sinal; se mesmo assim não vier, abro um pedido com protocolo para o atendente disparar o SMS de novo.",
  },
];

const TRANSBORDO_PALAVRAS = [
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

function novoProtocolo() {
  contadorProtocolo += 1;
  return gerarProtocolo(contadorProtocolo);
}

function criarTicket(protocolo, categoria) {
  return { protocolo, cliente: "Você (demonstração)", categoria, espera: "agora", status: "Aguardando", urgente: false, sessaoRemota: false };
}

export function resetarContadorProtocolo() {
  contadorProtocolo = 0;
}

// Estado da conversa simulada: diagnóstico, nome pendente e sessão remota.
// Criado por chamada (o chat guarda um só por página); some ao recarregar.
export function criarEstadoSimulacao() {
  return { diagnostico: null, aguardandoNome: null, sessaoRemota: null };
}

// Diagnóstico de equipamento: no máximo 3 perguntas, uma de cada vez, só
// as que mudam o próximo passo; depois verificações seguras, do mais
// simples ao mais invasivo. Nunca orienta abrir o equipamento, mexer em
// fiação interna, baixar programa de site desconhecido nem digitar senha.
const DIAGNOSTICO_EQUIPAMENTOS = [
  {
    chaves: ["impressora", "nao imprime", "imprimir"],
    equipamento: "impressora",
    sintoma: "impressora offline",
    pergunta1: "Ela aparece na lista de impressoras do computador?",
    pergunta2: "O cabo está conectado dos dois lados e a impressora está ligada?",
    verificacao1: "Desliga a impressora, espera 10 segundos e liga de novo. Depois me diz se ela apareceu na lista.",
    verificacao2: "Reinicia o computador uma vez e vê se a impressora aparece na lista.",
    diagnostico: "provável driver ou porta — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["scanner", "digitalizar"],
    equipamento: "scanner",
    sintoma: "scanner não digitaliza",
    pergunta1: "Ele aparece na lista de dispositivos do computador?",
    pergunta2: "O cabo está conectado dos dois lados e o scanner está ligado?",
    verificacao1: "Desliga o scanner, espera 10 segundos e liga de novo. Depois me diz se ele apareceu na lista.",
    verificacao2: "Reinicia o computador uma vez e tenta digitalizar de novo.",
    diagnostico: "provável driver ou porta — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["webcam", "camera"],
    equipamento: "webcam",
    sintoma: "webcam não reconhecida",
    pergunta1: "Ela aparece na lista de câmeras do aplicativo? E a luzinha dela acende quando você abre o aplicativo?",
    pergunta2: "Ela está ligada em qual porta USB — na frente ou atrás do computador?",
    verificacao1: "Troca para uma porta USB de trás do computador e vê se a luz acende.",
    verificacao2: "Reinicia o computador com a webcam ligada e abre o aplicativo de novo.",
    diagnostico: "provável porta USB ou driver — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["teclado"],
    equipamento: "teclado",
    sintoma: "teclado sem resposta",
    pergunta1: "É teclado com fio ou sem fio? Se for sem fio, a luzinha dele acende?",
    pergunta2: "Ele está ligado em qual porta USB — na frente ou atrás do computador?",
    verificacao1: "Troca para uma porta USB de trás do computador e vê se ele volta a responder.",
    verificacao2: "Reinicia o computador com o teclado ligado e testa de novo.",
    diagnostico: "provável porta USB ou driver — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["mouse"],
    equipamento: "mouse",
    sintoma: "mouse sem resposta",
    pergunta1: "É mouse com fio ou sem fio? Se for sem fio, a luzinha dele acende?",
    pergunta2: "Ele está ligado em qual porta USB — na frente ou atrás do computador?",
    verificacao1: "Troca para uma porta USB de trás do computador e vê se ele volta a responder.",
    verificacao2: "Reinicia o computador com o mouse ligado e testa de novo.",
    diagnostico: "provável porta USB ou driver — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["headset", "fone"],
    equipamento: "headset",
    sintoma: "headset sem som ou sem microfone",
    pergunta1: "O som sai em outro lugar (caixa do computador, por exemplo) ou não sai som nenhum?",
    pergunta2: "Ele está ligado em qual porta — na frente ou atrás do computador?",
    verificacao1: "Troca para uma porta de trás do computador e vê se o som volta.",
    verificacao2: "Reinicia o computador com o headset ligado e testa de novo.",
    diagnostico: "provável porta ou configuração de áudio — o técnico assume com tudo que já tentamos.",
  },
  {
    chaves: ["monitor", "tela azul"],
    equipamento: "monitor",
    sintoma: "monitor sem imagem",
    pergunta1: "A luzinha do monitor está acesa? E o cabo está conectado dos dois lados?",
    pergunta2: "O computador liga (ventoinha, luzes) mesmo sem imagem no monitor?",
    verificacao1: "Desliga o monitor, espera 10 segundos e liga de novo. Depois me diz se apareceu imagem.",
    verificacao2: "Reinicia o computador uma vez e vê se a imagem volta.",
    diagnostico: "provável cabo ou porta de vídeo — o técnico assume com tudo que já tentamos.",
  },
];

function encontrarEquipamento(n) {
  for (const item of DIAGNOSTICO_EQUIPAMENTOS) {
    if (item.chaves.some((chave) => (chave.includes(" ") ? n.includes(chave) : contemPalavra(n, chave)))) {
      return item;
    }
  }
  return null;
}

function pareceResolvido(n) {
  // "não apareceu" contém "apareceu": o negativo manda primeiro.
  if (/\b(nao|nunca|continua|ainda|mesmo|nada|nem)\b/.test(n)) return false;
  return contem(n, ["resolveu", "voltou", "funcionou", "apareceu", "agora sim", "deu certo", "imprimiu", "consigo imprimir"]);
}

function pareceSim(n) {
  if (/\b(nao|nunca)\b/.test(n)) return false;
  return contem(n, ["sim", "quero", "pode", "aceito", "topo", "ok"]);
}

function extrairNomeCompleto(texto) {
  const limpo = String(texto ?? "").trim().replace(/\s+/g, " ");
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ'’ -]+$/.test(limpo)) return null;
  const partes = limpo.split(" ").filter(Boolean);
  if (partes.length < 2) return null;
  if (partes.some((p) => p.length < 2)) return null;
  return limpo;
}

function transbordo(texto, estado, categoria = "humano") {
  const protocolo = novoProtocolo();
  estado.aguardandoNome = { protocolo };
  return {
    tipo: "transbordo",
    categoria,
    resposta: `${texto} Protocolo ${protocolo}. Nesta demonstração o protocolo é fictício, só para mostrar como o transbordo funciona.`,
    protocolo,
    ticket: criarTicket(protocolo, categoria === "humano" ? "Aguardando triagem" : categoria),
    nomeRegistrado: null,
    sessaoRemota: null,
  };
}

function responderNome(texto, estado) {
  const pendente = estado.aguardandoNome;
  const nome = extrairNomeCompleto(texto);
  if (!nome) {
    return {
      tipo: "faq",
      categoria: "identificacao",
      resposta: "Preciso do nome completo (nome e sobrenome) para registrar — só o primeiro nome não identifica. Pode me dizer seu nome completo?",
      protocolo: null,
      ticket: null,
      nomeRegistrado: null,
      sessaoRemota: null,
    };
  }
  const primeiro = nome.split(" ")[0];
  estado.aguardandoNome = null;
  const registrado = { protocolo: pendente.protocolo, nome };
  if (pendente.protocolo) {
    return {
      tipo: "faq",
      categoria: "identificacao",
      resposta: `Obrigado, ${primeiro}! Registrei seu nome completo no seu atendimento (protocolo ${pendente.protocolo}). Um atendente humano vai analisar — sem prazo prometido aqui, ele responde quando analisar. Nesta demonstração nada sai desta página.`,
      protocolo: pendente.protocolo,
      ticket: null,
      nomeRegistrado: registrado,
      sessaoRemota: null,
    };
  }
  return {
    tipo: "faq",
    categoria: "identificacao",
    resposta: `Obrigado, ${primeiro}! Anotei seu nome nesta conversa de demonstração — nada sai desta página e nenhum dado real foi registrado.`,
    protocolo: null,
    ticket: null,
    nomeRegistrado: registrado,
    sessaoRemota: null,
  };
}

function avancarDiagnostico(texto, estado) {
  const n = normalizar(texto);
  const d = estado.diagnostico;
  const base = { ticket: null, nomeRegistrado: null, sessaoRemota: null };
  if (d.etapa === "pergunta1") {
    d.etapa = "pergunta2";
    d.perguntas = 2;
    return { tipo: "diagnostico", categoria: "suporte", resposta: d.equipamento.pergunta2, protocolo: null, ...base };
  }
  if (d.etapa === "pergunta2") {
    d.etapa = "verificacao1";
    d.verificacoes = [d.equipamento.verificacao1];
    return { tipo: "diagnostico", categoria: "suporte", resposta: d.equipamento.verificacao1, protocolo: null, ...base };
  }
  if (d.etapa === "verificacao1") {
    if (pareceResolvido(n)) {
      estado.diagnostico = null;
      return { tipo: "diagnostico", categoria: "suporte", resposta: "Que bom! Vou fechar como resolvido pelo guia — o passo que resolveu foi esse que você acabou de fazer. Se voltar a falhar, é só chamar.", protocolo: null, ...base };
    }
    d.etapa = "verificacao2";
    d.verificacoes.push(d.equipamento.verificacao2);
    return { tipo: "diagnostico", categoria: "suporte", resposta: d.equipamento.verificacao2, protocolo: null, ...base };
  }
  if (d.etapa === "verificacao2") {
    if (pareceResolvido(n)) {
      estado.diagnostico = null;
      return { tipo: "diagnostico", categoria: "suporte", resposta: "Que bom! Vou fechar como resolvido pelo guia — o passo que resolveu foi esse que você acabou de fazer. Se voltar a falhar, é só chamar.", protocolo: null, ...base };
    }
    d.etapa = "ofertaRemota";
    return {
      tipo: "diagnostico",
      categoria: "suporte",
      resposta: `Não consegui resolver por aqui. O diagnóstico até agora: ${d.equipamento.sintoma}; perguntas respondidas: ${d.perguntas}; verificações tentadas: ${d.verificacoes.length}. Quer que um técnico veja sua tela com você? A sessão começa só em visualização — o técnico só vê, não controla — e você aprova cada passo. Responda SIM para aceitar ou NÃO para eu abrir o chamado direto.`,
      protocolo: null,
      ...base,
    };
  }
  if (d.etapa === "ofertaRemota") {
    if (pareceSim(n)) {
      const protocolo = novoProtocolo();
      const sessao = { id: `RS-${protocolo}`, status: "visualizacao", protocolo };
      estado.sessaoRemota = sessao;
      estado.diagnostico = null;
      const ticket = criarTicket(protocolo, "Suporte remoto");
      ticket.status = "Em atendimento";
      ticket.sessaoRemota = true;
      return {
        tipo: "remoto",
        categoria: "suporte",
        resposta: `Sessão remota simulada aberta em modo só-visualização (${sessao.id}) — o técnico só está vendo sua tela. Controle do mouse e do teclado só com uma aprovação sua separada, e rede e reinício pedem aprovação específica cada um. Para encerrar, digite ENCERRAR. Protocolo ${protocolo}.`,
        protocolo,
        ticket,
        nomeRegistrado: null,
        sessaoRemota: sessao,
      };
    }
    estado.diagnostico = null;
    const resumo = `Não consegui resolver por aqui — abri o chamado com tudo que já tentamos (${d.equipamento.sintoma}, ${d.perguntas} perguntas, ${d.verificacoes.length} verificações). O técnico vai assumir: ${d.equipamento.diagnostico}`;
    return transbordo(resumo, estado, "Suporte");
  }
  estado.diagnostico = null;
  return { tipo: "diagnostico", categoria: "suporte", resposta: "Vamos recomeçar: me diz o que aconteceu com o equipamento?", protocolo: null, ...base };
}

export function responderSimulado(texto, estado = criarEstadoSimulacao()) {
  const limpo = String(texto ?? "").trim();
  const n = normalizar(limpo);
  if (limpo.length < 3) {
    return { tipo: "faq", categoria: "saudacao", resposta: "Pode me dizer o que aconteceu? Por exemplo: 2ª via da fatura, sem sinal, Wi-Fi, APN ou impressora offline.", protocolo: null, ticket: null, nomeRegistrado: null, sessaoRemota: null };
  }
  // Sessão remota ativa: ENCERRAR fecha; aprovação de controle é separada.
  if (estado.sessaoRemota) {
    if (contem(n, ["encerrar", "encerrar sessao", "fechar sessao", "desconectar"])) {
      const sessao = estado.sessaoRemota;
      estado.sessaoRemota = null;
      return { tipo: "remoto", categoria: "suporte", resposta: `Sessão ${sessao.id} encerrada. Nada ficou instalado e nenhum acesso permanente ficou aberto. Se precisar, é só chamar de novo.`, protocolo: sessao.protocolo, ticket: null, nomeRegistrado: null, sessaoRemota: null };
    }
    if (contem(n, ["sim, autorizo controle", "autorizo controle", "autorizo o controle"])) {
      return { tipo: "remoto", categoria: "suporte", resposta: "Controle autorizado para esta sessão — o técnico pode mexer no mouse e no teclado agora. Rede e reinício continuam pedindo aprovação específica cada um. Para encerrar, digite ENCERRAR.", protocolo: estado.sessaoRemota.protocolo, ticket: null, nomeRegistrado: null, sessaoRemota: estado.sessaoRemota };
    }
    return { tipo: "remoto", categoria: "suporte", resposta: "A sessão continua em só-visualização — o técnico só está vendo sua tela. Se precisar que ele controle o mouse e o teclado, responda “SIM, AUTORIZO CONTROLE”. Para encerrar, digite ENCERRAR.", protocolo: estado.sessaoRemota.protocolo, ticket: null, nomeRegistrado: null, sessaoRemota: estado.sessaoRemota };
  }
  // Nome completo pedido num fluxo sensível: a próxima mensagem é o nome,
  // salvo se for outra pergunta — aí o pedido de nome é descartado e a
  // pergunta segue o fluxo normal.
  if (estado.aguardandoNome) {
    const ehPergunta =
      FAQ_SIMULADO.some((item) => contem(n, item.palavras)) ||
      contem(n, TRANSBORDO_PALAVRAS) ||
      encontrarEquipamento(n) ||
      contem(n, ["oi", "ola", "bom dia", "boa tarde", "boa noite"]);
    if (!ehPergunta && limpo.length < 60) {
      return responderNome(limpo, estado);
    }
    estado.aguardandoNome = null;
  }
  // Diagnóstico em andamento tem prioridade sobre a FAQ.
  if (estado.diagnostico) {
    if (contem(n, TRANSBORDO_PALAVRAS)) {
      estado.diagnostico = null;
    } else {
      return avancarDiagnostico(limpo, estado);
    }
  }
  if (contem(n, ["oi", "ola", "bom dia", "boa tarde", "boa noite"]) && n.length < 20) {
    return { tipo: "faq", categoria: "saudacao", resposta: "Olá! Sou o atendente de demonstração do AtendeAI. Posso ajudar com 2ª via da fatura, sinal, reboot do roteador, Wi-Fi, APN e problemas de equipamento, como impressora offline. O que aconteceu?", protocolo: null, ticket: null, nomeRegistrado: null, sessaoRemota: null };
  }
  if (contem(n, TRANSBORDO_PALAVRAS)) {
    return transbordo("Entendi — esse caso precisa de um atendente humano. Abri o protocolo", estado);
  }
  const equipamento = encontrarEquipamento(n);
  if (equipamento) {
    estado.diagnostico = { equipamento, etapa: "pergunta1", perguntas: 1, verificacoes: [] };
    return {
      tipo: "diagnostico",
      categoria: "suporte",
      resposta: `Entendi — ${equipamento.sintoma}. Vamos diagnosticar juntos, no máximo 3 perguntas, uma de cada vez. ${equipamento.pergunta1}`,
      protocolo: null,
      ticket: null,
      nomeRegistrado: null,
      sessaoRemota: null,
    };
  }
  for (const item of FAQ_SIMULADO) {
    if (contem(n, item.palavras)) {
      if (item.transbordo) {
        return transbordo(item.resposta, estado, item.categoria);
      }
      if (item.pedirNome) estado.aguardandoNome = { protocolo: null };
      return { tipo: "faq", categoria: item.categoria, resposta: item.resposta, protocolo: null, ticket: null, nomeRegistrado: null, sessaoRemota: null };
    }
  }
  return transbordo("Não entendi bem — e, em vez de chutar, vou passar para um atendente humano.", estado);
}

// Tickets fictícios da fila de demonstração — nomes e números inventados.
// Igual aos do painel do Claude ("Painel AtendeAI — Fila de Atendimento").
// `urgente` sobe para o topo do painel; `sessaoRemota` marca sessão ativa.
// Categorias de exemplo: 2ª via da fatura, negociação, LOS vermelha e
// Wi-Fi sem internet — os 4 assuntos que o bot mais atende no call center.
export const TICKETS_DEMONSTRACAO = [
  { protocolo: "DEMO-20261213-0001", cliente: "Ana", categoria: "LOS vermelha", espera: "2 min", status: "Aguardando", urgente: true, sessaoRemota: false },
  { protocolo: "DEMO-20261213-0002", cliente: "Bruno", categoria: "Negociação", espera: "7 min", status: "Aguardando", urgente: false, sessaoRemota: false },
  { protocolo: "DEMO-20261213-0003", cliente: "Carla", categoria: "Wi-Fi sem internet", espera: "9 min", status: "Aguardando", urgente: false, sessaoRemota: false },
  { protocolo: "DEMO-20261213-0004", cliente: "Daniel", categoria: "2ª via da fatura", espera: "4 min", status: "Resolvido pelo guia", urgente: false, sessaoRemota: false },
  { protocolo: "DEMO-20261213-0005", cliente: "Elisa", categoria: "Impressora", espera: "6 min", status: "Em atendimento", urgente: false, sessaoRemota: true },
];

// Resumo do painel do técnico, calculado da fila fictícia — nunca inventado.
// `totalDoDia` é o total de tickets do dia: nesta demonstração a fila só
// tem tickets de hoje (os de exemplo e os que você abrir nesta página).
export function resumoFila(tickets) {
  const lista = Array.isArray(tickets) ? tickets : [];
  return {
    total: lista.length,
    totalDoDia: lista.length,
    aguardando: lista.filter((t) => t.status === "Aguardando").length,
    emAtendimento: lista.filter((t) => t.status === "Em atendimento").length,
    resolvidosPeloGuia: lista.filter((t) => t.status === "Resolvido pelo guia").length,
    sessoesRemotasAtivas: lista.filter((t) => t.sessaoRemota).length,
    urgentes: lista.filter((t) => t.urgente).length,
  };
}

// Sessão remota de exemplo do painel: deriva do ticket fictício com
// `sessaoRemota` — nunca inventada. O id segue o padrão do bot real
// (RS- + protocolo). Sem ticket com sessão ativa, não há sessão de exemplo.
export function sessaoRemotaDeExemplo(tickets) {
  const lista = Array.isArray(tickets) ? tickets : [];
  const ticket = lista.find((t) => t.sessaoRemota);
  if (!ticket) return null;
  return { id: `RS-${ticket.protocolo}`, protocolo: ticket.protocolo, cliente: ticket.cliente, categoria: ticket.categoria };
}

// Urgentes primeiro; os demais mantêm a ordem da fila.
export function ordenarFila(tickets) {
  return [...(Array.isArray(tickets) ? tickets : [])].sort((a, b) => Number(Boolean(b.urgente)) - Number(Boolean(a.urgente)));
}
