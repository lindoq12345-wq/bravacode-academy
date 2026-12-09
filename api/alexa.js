// Endpoint da Alexa Skill "Radar Brava" (https://bravacode-academy.vercel.app/api/alexa).
// Recebe o JSON da Alexa (LaunchRequest / IntentRequest) e devolve a resposta falada
// com as 3 manchetes mais recentes do Radar BravaCode, direto do feed editorial.
// Conteúdo público (só notícias); sem verificação de assinatura da Amazon.
import { fetchNews } from '../noticias-feed.js';

const SITE_URL = 'bravacode-academy.vercel.app';

function escapeSsml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Primeira frase do resumo, para a leitura ficar curta.
function firstSentence(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const match = clean.match(/^(.+?[.!?])(\s|$)/);
  return match ? match[1] : clean.slice(0, 200);
}

function latestHeadlines() {
  const { items } = fetchNews();
  return (items || [])
    .filter((item) => item && item.title)
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, 3);
}

function buildHeadlinesSpeech(items) {
  const ordinals = ['Primeira', 'Segunda', 'Terceira'];
  let speech = 'Aqui estão as três manchetes mais recentes do Radar BravaCode. <break time="500ms"/>';
  items.forEach((item, index) => {
    const title = escapeSsml(item.title);
    const summary = escapeSsml(firstSentence(item.summary));
    speech += `${ordinals[index]} manchete: <break time="300ms"/> ${title}. `;
    if (summary) speech += `${summary} <break time="600ms"/> `;
  });
  speech += `Quer saber mais? Acesse ${SITE_URL}. Até a próxima!`;
  return speech;
}

function alexaResponse(speech, reprompt, endSession) {
  return {
    version: '1.0',
    response: {
      outputSpeech: { type: 'SSML', ssml: `<speak>${speech}</speak>` },
      ...(reprompt
        ? { reprompt: { outputSpeech: { type: 'SSML', ssml: `<speak>${reprompt}</speak>` } } }
        : {}),
      shouldEndSession: Boolean(endSession),
    },
  };
}

function handleAlexaEvent(event) {
  const request = (event && event.request) || {};
  const type = request.type;

  if (
    type === 'LaunchRequest' ||
    (type === 'IntentRequest' && request.intent && request.intent.name === 'LerManchetesIntent')
  ) {
    const items = latestHeadlines();
    if (!items.length) {
      return alexaResponse('Não encontrei manchetes agora. Tente de novo em instantes.', null, true);
    }
    return alexaResponse(buildHeadlinesSpeech(items), null, true);
  }

  if (type === 'IntentRequest' && request.intent) {
    const name = request.intent.name;
    if (name === 'AMAZON.HelpIntent') {
      return alexaResponse(
        'É só dizer: Alexa, abrir Radar Brava, que eu leio as três manchetes mais recentes do Radar BravaCode. Quer ouvir agora?',
        'Diga: Alexa, abrir Radar Brava.',
        false,
      );
    }
    if (name === 'AMAZON.StopIntent' || name === 'AMAZON.CancelIntent') {
      return alexaResponse('Até mais!', null, true);
    }
    if (name === 'AMAZON.FallbackIntent') {
      return alexaResponse(
        'Não entendi. Diga: Alexa, abrir Radar Brava, para ouvir as manchetes.',
        'Diga: Alexa, abrir Radar Brava.',
        false,
      );
    }
  }

  if (type === 'SessionEndedRequest') {
    return { version: '1.0', response: {} };
  }

  return alexaResponse('Não entendi. Diga: Alexa, abrir Radar Brava, para ouvir as manchetes.', null, false);
}

export default async function handler(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method === 'GET') {
    response.setHeader('Cache-Control', 'no-store');
    response.status(200).json({ ok: true, skill: 'Radar Brava', endpoint: 'alexa' });
    return;
  }
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    response.setHeader('Cache-Control', 'no-store');
    response.status(405).end();
    return;
  }
  let event = request.body;
  if (typeof event === 'string') {
    try {
      event = JSON.parse(event);
    } catch {
      response.setHeader('Cache-Control', 'no-store');
      response.status(400).json({ error: 'invalid JSON' });
      return;
    }
  }
  response.setHeader('Cache-Control', 'no-store');
  response.status(200).json(handleAlexaEvent(event || {}));
}
