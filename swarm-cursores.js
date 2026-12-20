// Enxame de cursores — animação decorativa do Radar em Foco.
// Vários cursores-fantasma deslizam pela tela e "clicam" em elementos,
// como se os agentes do time estivessem trabalhando no site.
// Animação original com símbolos de plataforma incorporados para uso offline.
// Os voos curtos acompanham a navegação e a chegada de novas seções.
// Os demais efeitos decorativos compartilham a preferência do visitante.

export const DURACAO_MAXIMA_BURST_MS = 6000;

/*!
 * Ícones de plataformas de @lobehub/icons-static-svg 1.107.0 (MIT).
 * Copyright (c) 2023 LobeHub
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const MARCA_MUSE = `<svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M5.91 3.869C6.777 3.869 7.396 4.546 7.396 5.607 7.396 6.669 7.225 7.626 6.941 9.659 6.738 11.084 6.389 13.258 6.243 14.162 6.523 13.628 7.178 12.378 7.294 12.144 8.666 9.375 10.096 6.901 10.508 6.246 11.054 5.372 11.535 5.021 12.278 5.021 12.664 5.022 13.124 5.217 13.352 5.477 13.66 5.829 13.725 6.398 13.714 7.019 13.698 7.97 13.574 9.486 13.405 11.177 13.33 11.929 13.185 13.466 13.087 14.496 13.965 12.925 15.591 10.035 16.246 9.025 16.817 8.146 17.392 7.579 18.164 7.579 18.83 7.579 19.651 8.05 19.603 9.302 19.531 11.149 19.264 15.174 19.143 16.979 19.96 15.79 21.033 14.029 21.436 13.367 21.842 12.698 22.26 12.157 22.894 12.139 23.544 12.12 23.979 12.562 23.999 13.244 24.019 13.927 23.612 14.694 23.072 15.565 22.486 16.511 21.831 17.523 21.033 18.468 20.236 19.413 19.502 20.131 18.384 20.131 17.382 20.131 16.677 19.465 16.628 18.246 16.602 17.607 16.723 16.234 16.814 15.16 16.92 13.917 17.048 12.717 17.137 11.923 16.256 13.535 14.402 16.912 13.568 18.23 12.752 19.52 12.355 19.974 11.493 19.975 10.631 19.975 10.253 19.354 10.241 18.42 10.227 17.407 10.988 11.324 11.246 9.297 10.828 10.191 9.801 12.385 9.157 13.69 8.534 14.953 7.489 17.135 6.73 18.393 6.184 19.298 5.57 19.975 4.66 19.975 3.75 19.975 3.236 19.363 3.236 18.379 3.236 17.395 3.521 15.756 3.827 13.723 3.98 12.739 4.155 11.667 4.352 10.53 4.496 9.708 4.746 8.26 4.9 7.371 4.2 8.461 2.941 10.423 2.558 11.014 2.131 11.671 1.749 12.15 1.115 12.15 0.416 12.15 0 11.605 0 10.971 0 10.337 0.322 9.848 0.846 8.988 1.518 7.883 2.726 6.377 3.388 5.586 4.168 4.654 4.947 3.869 5.91 3.869Z" fill="url(#swarm-muse-glifo)"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="swarm-muse-glifo" x1="31.979" x2="5.981" y1="26.171" y2="-3.014"><stop offset=".255" stop-color="#0082FB"></stop><stop offset=".697" stop-color="#0064E0"></stop><stop offset="1" stop-color="#0040DC"></stop></linearGradient></defs></svg>`;
const MARCA_OPENCLAW = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.568c-6.33 0-9.495 5.275-9.495 9.495 0 4.22 3.165 8.44 6.33 9.494v2.11h2.11v-2.11s1.055.422 2.11 0v2.11h2.11v-2.11c3.165-1.055 6.33-5.274 6.33-9.494S18.33 2.568 12 2.568z" fill="url(#swarm-open-claw-0-glifo)"></path><path d="M3.56 9.953C.396 8.898-.66 11.008.396 13.118c1.055 2.11 3.164 1.055 4.22-1.055.632-1.477 0-2.11-1.056-2.11z" fill="url(#swarm-open-claw-1-glifo)"></path><path d="M20.44 9.953c3.164-1.055 4.22 1.055 3.164 3.165-1.055 2.11-3.164 1.055-4.22-1.055-.632-1.477 0-2.11 1.056-2.11z" fill="url(#swarm-open-claw-2-glifo)"></path><path d="M5.507 1.875c.476-.285 1.036-.233 1.615.037.577.27 1.223.774 1.937 1.488a.316.316 0 01-.447.447c-.693-.693-1.279-1.138-1.757-1.361-.475-.222-.795-.205-1.022-.069a.317.317 0 01-.326-.542zM16.877 1.913c.58-.27 1.14-.323 1.616-.038a.317.317 0 01-.326.542c-.227-.136-.547-.153-1.022.069-.478.223-1.064.668-1.756 1.361a.316.316 0 11-.448-.447c.714-.714 1.36-1.218 1.936-1.487z" fill="#FF4D4D"></path><path d="M8.835 9.109a1.266 1.266 0 100-2.532 1.266 1.266 0 000 2.532zM15.165 9.109a1.266 1.266 0 100-2.532 1.266 1.266 0 000 2.532z" fill="#050810"></path><path d="M9.046 8.16a.527.527 0 100-1.056.527.527 0 000 1.055zM15.376 8.16a.527.527 0 100-1.055.527.527 0 000 1.054z" fill="#00E5CC"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="swarm-open-claw-0-glifo" x1="-.659" x2="27.023" y1=".458" y2="22.855"><stop stop-color="#FF4D4D"></stop><stop offset="1" stop-color="#991B1B"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="swarm-open-claw-1-glifo" x1="0" x2="4.311" y1="9.672" y2="14.949"><stop stop-color="#FF4D4D"></stop><stop offset="1" stop-color="#991B1B"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="swarm-open-claw-2-glifo" x1="19.385" x2="24.399" y1="9.953" y2="14.462"><stop stop-color="#FF4D4D"></stop><stop offset="1" stop-color="#991B1B"></stop></linearGradient></defs></svg>`;
const MARCA_CHATGPT = `<svg aria-hidden="true" fill="currentColor" fill-rule="evenodd" viewBox="0 0 24 24"><path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"></path></svg>`;
const MARCA_GEMINI = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="#3186FF"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#swarm-gemini-0-glifo)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#swarm-gemini-1-glifo)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#swarm-gemini-2-glifo)"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="swarm-gemini-0-glifo" x1="7" x2="11" y1="15.5" y2="12"><stop stop-color="#08B962"></stop><stop offset="1" stop-color="#08B962" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="swarm-gemini-1-glifo" x1="8" x2="11.5" y1="5.5" y2="11"><stop stop-color="#F94543"></stop><stop offset="1" stop-color="#F94543" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="swarm-gemini-2-glifo" x1="3.5" x2="17.5" y1="13.5" y2="12"><stop stop-color="#FABC12"></stop><stop offset=".46" stop-color="#FABC12" stop-opacity="0"></stop></linearGradient></defs></svg>`;

// Figuras originais do Radar em Foco. Cada desenho usa uma prancheta de 80 × 80.
// Os braços, olhos e acessórios têm movimentos independentes na parada.
const CORUJA = `
  <path fill="#5469e5" d="M20 37Q5 42 9 66L26 55M59 36Q76 42 71 65L55 56"/>
  <path fill="#7188ff" d="M17 36Q14 62 26 69Q40 76 54 69Q66 62 63 36Z"/>
  <ellipse fill="#f0f3ff" cx="40" cy="54" rx="15" ry="14"/>
  <path fill="#ffb637" d="M21 72Q23 64 33 68L35 73ZM46 73Q47 66 54 67Q60 67 60 73Z"/>
  <path fill="#6684fa" d="M12 8L27 14Q40 8 53 14L68 8L66 27Q74 57 40 57Q6 57 14 27Z"/>
  <path fill="#e6f7ff" d="M40 25C18 5 3 47 31 49L40 46L49 49C77 47 62 5 40 25Z"/>
  <g class="mascote-olhos">
    <circle cx="28" cy="33" r="7"/><circle cx="52" cy="33" r="7"/>
    <path stroke="white" stroke-width="4.5" d="M26 31h.1M50 31h.1"/>
  </g>
  <path fill="#ffc12e" d="M34 40L40 36L46 40L40 47Z"/>
  <path class="mascote-gesto" stroke="#9eecff" stroke-width="3.5" fill="none" d="M32 17L40 22L48 17"/>`;

const RAPOSA = `
  <path fill="#f44f46" d="M25 68Q4 70 6 43Q17 54 29 52Z"/>
  <path fill="#fff5cd" d="M6 43L18 51L8 57Z"/>
  <path fill="#ff8052" d="M23 39L56 39L60 70Q52 76 40 70Q28 76 20 70Z"/>
  <path fill="#fff5e5" d="M28 54H52L40 68Z"/>
  <path fill="#ff7349" d="M13 35L10 6Q20 6 30 18Q41 15 50 18Q60 6 70 6L67 35L72 42Q51 66 40 61Q29 66 8 42Z"/>
  <path fill="#8a254c" stroke="none" d="M16 14L18 27L25 21ZM64 14L62 27L55 21Z"/>
  <path fill="#fff5e5" stroke="none" d="M11 41Q28 39 40 49Q52 39 69 41Q41 76 11 41Z"/>
  <g class="mascote-olhos">
    <ellipse cx="27" cy="36" rx="3" ry="5"/><path stroke-width="4" d="M48 36Q53 30 58 36" fill="none"/>
  </g>
  <path d="M36 46Q40 44 44 46L40 50Z"/><path d="M35 51Q40 56 45 51" fill="none"/>
  <path d="M14 33C14 5 66 5 66 33" fill="none" stroke-width="4"/>
  <rect x="7" y="30" width="11" height="16" rx="5" fill="#62e5e0"/>
  <rect x="62" y="30" width="11" height="16" rx="5" fill="#62e5e0"/>
  <path class="mascote-gesto" d="M66 44Q66 55 51 54" fill="none" stroke-width="3.5"/>
  <circle cx="51" cy="54" r="3"/>`;

const ROBO = `
  <path d="M27 61L24 72M53 61L56 72" stroke-width="8"/>
  <rect x="22" y="43" width="36" height="24" rx="9" fill="#4ad2b6"/>
  <path fill="#bafbf2" d="M24 51L12 59L18 65L28 58Z"/>
  <g class="mascote-gesto">
    <path d="M53 54Q68 65 70 39" stroke-width="6" fill="none"/>
    <path d="M63 29Q55 40 70 45Q80 37 74 29L71 37L66 36Z" fill="#ffba43"/>
  </g>
  <path d="M40 20V9" stroke-width="4"/><circle cx="40" cy="8" r="5" fill="#ff6c77"/>
  <rect x="9" y="16" width="56" height="36" rx="13" fill="#bafbf2"/>
  <rect x="15" y="22" width="44" height="24" rx="9" fill="#102336"/>
  <g class="mascote-olhos" stroke="#67ffde" stroke-width="5"><path d="M26 30V35M48 30V35"/></g>
  <path stroke="white" d="M33 38Q37 42 41 38" fill="none"/>
  <path fill="#ffcf51" stroke-width="1.6" d="M41 52L32 60H38L35 67L47 57H41Z"/>`;

const ASTRONAUTA = `
  <rect fill="#9e84ff" x="19" y="35" width="41" height="30" rx="8"/>
  <path fill="#f5edff" d="M24 47Q12 44 11 63L19 64L24 57L23 71L34 73L40 66L47 73L58 71L56 48Z"/>
  <g class="mascote-gesto"><path fill="#c797ff" d="M54 52Q61 58 67 36L75 41Q72 64 54 64Z"/></g>
  <ellipse fill="#f6eaff" cx="38" cy="31" rx="29" ry="26"/>
  <rect fill="#42206c" x="14" y="15" width="48" height="34" rx="16"/>
  <path d="M21 26Q24 20 30 20" fill="none" stroke="#e3c9ff" stroke-width="3.5"/>
  <g class="mascote-olhos" stroke="#fff" stroke-width="4.5" fill="none"><path d="M24 33Q28 27 32 33M44 33Q48 27 52 33"/></g>
  <path d="M34 39Q38 44 42 39" stroke="#ffb4dc" fill="none"/>
  <path fill="#ffd54f" d="M62 5L65 12L73 14L66 19L65 26L59 21L51 22L55 15L54 8L60 11Z"/>
  <path fill="#c18bff" d="M28 54H47L43 63H31Z"/>`;

const SOL = `
  <path fill="#ff9638" d="M40 3L49 13L62 8L63 22L76 27L69 39L76 50L62 54L61 69L49 63L40 76L31 65L18 69L17 55L4 50L11 39L4 27L17 22L18 8L31 13Z"/>
  <circle fill="#ffcf39" cx="40" cy="38" r="26"/>
  <path class="mascote-gesto" stroke="#fff3a6" stroke-width="4" d="M24 27Q28 20 37 19" fill="none"/>
  <g class="mascote-oculos" fill="#281848">
    <path d="M16 30H37V35Q36 46 26 44Q19 44 16 30ZM43 30H64Q61 44 54 44Q44 46 43 35Z"/>
    <path d="M37 33Q40 30 43 33" fill="none"/>
    <path stroke="#79ffff" stroke-width="3" d="M27 33L23 38M54 33L50 38"/>
  </g>
  <path d="M31 48Q40 52 49 47Q42 63 31 48Z" fill="#fff"/>`;

// A marca indica a plataforma. Os personagens e as falas são do Radar.
export const AGENTES = [
  { id: "muse", plataforma: "Muse da Meta", marca: MARCA_MUSE, desenho: CORUJA, slogan: "Uno o time!", parada: 1 },
  { id: "gloria", plataforma: "OpenClaw", marca: MARCA_OPENCLAW, desenho: RAPOSA, slogan: "Faço a ponte!", parada: 2 },
  { id: "dot", plataforma: "ChatGPT", marca: MARCA_CHATGPT, desenho: ROBO, slogan: "Mãos à obra!", parada: 2 },
  { id: "astra", plataforma: "ChatGPT", marca: MARCA_CHATGPT, desenho: ASTRONAUTA, slogan: "Eu confiro!", parada: 1 },
  { id: "helio", plataforma: "Gemini", marca: MARCA_GEMINI, desenho: SOL, slogan: "Acendo ideias!", parada: 2 },
];
export const MAX_CURSORES = AGENTES.length;
export const CHAVE_ARMAZENAMENTO = "swarm-cursores";
export const PALETA = ["#e5484d", "#f43f5e", "#fb7185", "#f97316", "#facc15"];

const ID_OVERLAY = "swarm-cursores";
const ID_BOTAO = "swarm-toggle";
const PAUSA_CLIQUE_MS = 870;
export const ESCALONAMENTO_MS = 145;
const RASTRO = 6;

// Curva suave de aceleração e frenagem entre dois pontos.
export function easeInOutCubic(t) {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function interpolar(p0, p1, t) {
  return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
}

export function escolherCor(indice) {
  return PALETA[indice % PALETA.length];
}

// Um corredor por agente. Procuramos as bordas dos elementos, deixando
// livre o centro dos títulos e botões, inclusive em telas estreitas.
export function distribuirAlvos(largura, altura, candidatos, topo = 38) {
  // No celular, o controle do enxame fica acima da barra de rádio e TV.
  const reserva = largura < 720 && altura > 520 ? 176 : 144;
  const faixa = Math.max(0, altura - topo - reserva) / MAX_CURSORES;
  const espaco = Math.max(0, largura - 126);
  return AGENTES.map((_, i) => {
    const y = topo + faixa * (i + .5);
    return [0, 1].map((passo) => {
      const direita = (i + passo) % 2;
      const recuo = [.08, .18, .04, .23, .11][(i + passo) % MAX_CURSORES];
      const x = 18 + espaco * (direita ? 1 - recuo : recuo);
      const centro = { x, y: y + (direita ? 1 : -1) * faixa * .09 };
      let melhor = centro;
      let distancia = 1;
      for (const ponto of candidatos) {
        if (ponto.x < 12 || ponto.x > largura - 100) continue;
        const d = Math.hypot((ponto.x - x) / (espaco * .18 + 1), (ponto.y - centro.y) / (faixa * .24 + 1));
        if (d < distancia) {
          melhor = ponto;
          distancia = d;
        }
      }
      return melhor;
    });
  });
}

// Os agentes entram alternadamente pelos dois lados da tela.
export function gerarRota(largura, altura, alvos, aleatorio = Math.random, indice = 0) {
  const esquerda = -120;
  const direita = largura + 120;
  const nivel = (alvos[0]?.y ?? altura / 2) + (aleatorio() - .5) * altura * .12;
  const entrada = { x: indice % 2 ? direita : esquerda, y: nivel };
  const saida = { x: indice % 2 ? esquerda : direita, y: altura - nivel };
  const meio = alvos.slice(0, 2).map((alvo) => ({ x: alvo.x, y: alvo.y }));
  return [entrada, ...meio, saida];
}

// Linha do tempo de um cursor: trechos de movimento com pausa e clique
// em cada alvo intermediário. Devolve os segmentos e a duração total.
export function montarLinhaDoTempo(rota) {
  const segmentos = [];
  let t = 0;
  for (let i = 0; i < rota.length - 1; i++) {
    const de = rota[i];
    const ate = rota[i + 1];
    const distancia = Math.hypot(ate.x - de.x, ate.y - de.y);
    const duracao = Math.min(1100, Math.max(810, distancia / 1.1));
    const arco = Math.sign(ate.x - de.x) * Math.min(84, distancia * .17) * (i === 1 ? -1 : 1);
    segmentos.push({ inicio: t, fim: t + duracao, de, ate, arco, clique: false });
    t += duracao;
    // Chegou num alvo (não na saída): pausa e "clica" nele.
    if (i + 1 < rota.length - 1) {
      segmentos.push({ inicio: t, fim: t + PAUSA_CLIQUE_MS, de: ate, ate, clique: true });
      t += PAUSA_CLIQUE_MS;
    }
  }
  return { segmentos, duracao: t };
}

// Posição do cursor num instante da linha do tempo.
export function posicaoNaLinhaDoTempo(linha, tempoMs) {
  if (tempoMs <= 0) return linha.segmentos[0].de;
  for (const segmento of linha.segmentos) {
    if (tempoMs < segmento.fim) {
      if (segmento.clique) return segmento.de;
      const progresso = easeInOutCubic((tempoMs - segmento.inicio) / (segmento.fim - segmento.inicio));
      const ponto = interpolar(segmento.de, segmento.ate, progresso);
      ponto.y += segmento.arco * 4 * progresso * (1 - progresso);
      return ponto;
    }
  }
  const ultimo = linha.segmentos[linha.segmentos.length - 1];
  return ultimo.ate;
}

function movimentoReduzido() {
  return typeof window !== "undefined"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function desligadoPeloVisitante() {
  try {
    return window.localStorage.getItem(CHAVE_ARMAZENAMENTO) === "off";
  } catch {
    // Armazenamento indisponível: a animação segue ligada por padrão.
    return false;
  }
}

function salvarPreferencia(ligado) {
  try {
    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, ligado ? "on" : "off");
  } catch {
    // Sem armazenamento, a preferência vale só para esta visita.
  }
}

const DESTAQUES = ".home-intro,.revista-hero,.sports-hero,.bravatv-hero,.demo-hero,.carreira-hero,.portal-hero";
const CARTOES = [
  ".study-card", ".home-facts > span", ".home-course", ".renew-card", ".react-card", ".react-stat",
  ".revista-card", ".portal-story", ".sports-live-card", ".sports-section-heading", ".bravatv-card",
  ".carreira-card", ".study-panel", ".demo-chat-card", ".demo-painel-stat", ".demo-secao",
].join(",");
const ENTRADAS = `main :is(${CARTOES},h1,.home-copy > h2,.home-copy > p,.carreira-eyebrow,.action-row,.carreira-actions)`;

function injetarEstilos() {
  if (document.getElementById("swarm-cursores-css")) return;
  const style = document.createElement("style");
  style.id = "swarm-cursores-css";
  style.textContent = `
/* Preserve o contraste dos botões com brilho nos dois temas, inclusive
   em links visitados e quando o visitante prefere movimento reduzido. */
a.carreira-button:not(.radar-whatsapp) { color: var(--button-text); }
#${ID_OVERLAY}, #swarm-ambiente {
  position: fixed; inset: 0; z-index: 48; pointer-events: none; overflow: hidden;
}
#${ID_OVERLAY} *, #swarm-ambiente * { pointer-events: none; }
.swarm-cursor, .swarm-rastro {
  position: absolute; left: 0; top: 0; will-change: transform; opacity: 0;
}
.swarm-cursor { width: 74px; height: 70px; z-index: 1; }
.swarm-cursor.swarm-visivel { opacity: 1; }
.swarm-ponteiro {
  position: absolute; left: 0; top: 0; width: 19px; height: 22px;
  filter: drop-shadow(0 2px 2px #10081d80);
  transform-origin: 2px 2px; transition: transform .16s ease;
}
.swarm-clicando .swarm-ponteiro { transform: scale(.72) rotate(-12deg); }
.swarm-mascote {
  position: absolute; left: 10px; top: 9px; width: 53px; height: 53px; overflow: visible;
  filter: drop-shadow(0 1px 1px white) drop-shadow(0 -1px 1px white) drop-shadow(0 3px 4px #150a2766);
  animation: swarm-flutuar 1.35s ease-in-out infinite alternate;
}
.swarm-mascote :is(.mascote-olhos,.mascote-gesto,.mascote-oculos) { transform-box: fill-box; transform-origin: center; }
.swarm-clicando .mascote-olhos { animation: swarm-piscar .65s ease-out both; }
.swarm-clicando .mascote-oculos { animation: swarm-oculos .65s ease-out both; }
.swarm-clicando .mascote-gesto { animation: swarm-aceno .62s ease-in-out; }
@keyframes swarm-flutuar {
  from { transform: translateY(-2px) rotate(-6deg); }
  to { transform: translateY(2px) rotate(5deg); }
}
@keyframes swarm-piscar { 0%, 25%, 55%, 100% { transform: scaleY(1); } 40% { transform: scaleY(.08); } }
@keyframes swarm-oculos { 50% { transform: translateY(4px) rotate(-5deg); } }
@keyframes swarm-aceno { 25%,75% { transform: rotate(-16deg); } 50% { transform: rotate(12deg); } }
.swarm-marca-plataforma {
  position: absolute; display: grid; place-items: center; left: 45px; top: 40px;
  width: 26px; height: 26px; border-radius: 50%; box-sizing: border-box;
  color: #101116; background: #fff; box-shadow: 0 0 0 2px var(--swarm-cor), 0 2px 6px #10132460;
}
.swarm-marca-plataforma svg { display: block; width: 19px; height: 19px; }
.swarm-slogan {
  position: absolute; display: none; left: 100%; top: 16px;
  width: max-content; max-width: min(118px, 37vw); box-sizing: border-box;
  padding: 6px 9px; border-radius: 13px 13px 13px 3px;
  background: #17132a; color: white; box-shadow: 0 0 0 1.5px var(--swarm-cor),0 3px 10px #180b2847;
  font: 750 12px/1.25 system-ui,sans-serif; text-align: center; overflow-wrap: anywhere;
}
.swarm-falando { z-index: 2; }
.swarm-falando .swarm-slogan { display: block; animation: swarm-fala .18s ease-out; }
.swarm-fala-esquerda .swarm-slogan { left: auto; right: calc(100% - 5px); border-radius: 13px 13px 3px 13px; }
@keyframes swarm-fala {
  from { opacity: .3; transform: translateY(5px) scale(.84); }
  to { opacity: 1; transform: none; }
}
@media (max-height: 520px) {
  .swarm-cursor { --escala: .74; transform-origin: top left; }
}
.swarm-rastro {
  width: 9px; height: 9px; border-radius: 50%; background: currentColor;
  box-shadow: 0 0 9px currentColor; transform-origin: 0 0;
}
.swarm-anel {
  position: absolute; width: 52px; height: 52px; border: 2px solid currentColor;
  border-radius: 50%; box-shadow: inset 0 0 14px currentColor, 0 0 12px currentColor;
  animation: swarm-anel .66s ease-out forwards;
}
.swarm-anel::after {
  content: ""; position: absolute; inset: -19px; border: 3px dotted;
  border-radius: 50%; animation: swarm-giro 1.6s linear infinite;
}
@keyframes swarm-anel {
  from { transform: translate(-50%,-50%) scale(.12); opacity: 1; }
  to { transform: translate(-50%,-50%) scale(1.58); opacity: 0; }
}
#${ID_BOTAO} {
  position: fixed; z-index: 52; right: max(.8rem,env(safe-area-inset-right));
  bottom: max(.8rem,env(safe-area-inset-bottom)); min-height: 40px;
  padding: 0 13px; display: inline-flex; align-items: center; justify-content: center; gap: 9px;
  border: 1px solid #645677; border-radius: 999px; background: #161425; color: #fff;
  box-shadow: 0 4px 15px #06081c36; font: 650 12px/1.3 system-ui,sans-serif; cursor: pointer;
}
body:has(#radio-brava) #${ID_BOTAO} { bottom: calc(max(1rem,env(safe-area-inset-bottom)) + 4.25rem); }
#${ID_BOTAO}::before {
  content: ""; width: 9px; height: 9px; border-radius: 50%; background: #aca6be;
}
#${ID_BOTAO}[aria-pressed=true] { border-color: #ff728b; }
#${ID_BOTAO}[aria-pressed=true]::before {
  background: #ff536b; animation: swarm-pulso 1.9s ease-out infinite;
}
#${ID_BOTAO}:is(:hover,:focus-visible) { outline: 2px solid #ff647e; outline-offset: 2px; }
@keyframes swarm-pulso {
  from { box-shadow: 0 0 0 0 #ff4769ee; } to { box-shadow: 0 0 0 8px #ff476900; }
}
@media (min-width: 720px) {
  .swarm-cursor { width: 88px; height: 84px; }
  .swarm-mascote { width: 64px; height: 64px; }
  .swarm-ponteiro { width: 23px; height: 27px; }
  .swarm-marca-plataforma { left: 53px; top: 47px; width: 31px; height: 31px; }
  .swarm-marca-plataforma svg { width: 22px; height: 22px; }
  .swarm-slogan { font-size: 14px; max-width: 152px; top: 20px; }
  body:has(#radio-brava) #${ID_BOTAO} { bottom: max(1.25rem,env(safe-area-inset-bottom)); right: 23rem; }
}
@media (prefers-reduced-motion: reduce), print {
  #${ID_OVERLAY}, #${ID_BOTAO}, #swarm-ambiente { display: none; }
}
@media screen and (prefers-reduced-motion: no-preference) {
  /* O feixe acompanha a navegação. O radar permanece atrás do texto. */
  #swarm-ambiente::before {
    content: ""; position: absolute; top: 0; left: 0; width: 54%; height: 3px;
    background: linear-gradient(90deg,transparent,#ff3864,#ffab65,#fff,#68f5ff,transparent);
    filter: drop-shadow(0 2px 5px #ff507a); animation: swarm-feixe 3.5s ease-in-out infinite;
  }
  @keyframes swarm-feixe { from { transform: translateX(-100%); } to { transform: translateX(192%); } }
  #swarm-ambiente::after {
    content: ""; position: absolute; left: 0; top: 0; width: 3px; height: 28%;
    background: linear-gradient(transparent,#916cff,#ff7590 84%,#ffeacb 89%,transparent);
    filter: drop-shadow(2px 0 4px #ff526d); animation: swarm-orbita 5.5s ease-in-out infinite;
  }
  @keyframes swarm-orbita {
    from { transform: translateY(-100%); }
    47%, 52% { opacity: 1; }
    49%, 50% { opacity: 0; }
    49% { transform: translateY(365%); }
    50% { transform: translate(calc(100vw - 3px),365%) rotate(.5turn); }
    to { transform: translate(calc(100vw - 3px),-100%) rotate(.5turn); }
  }
  :root[data-enxame] :is(${DESTAQUES}) { position: relative; isolation: isolate; }
  /* A folga acomoda a diagonal do quadrado enquanto gira, sem alargar a página. */
  :root[data-enxame] :is(${DESTAQUES})::after {
    content: ""; position: absolute; z-index: -1; top: 7px; right: min(8.5%,4rem);
    width: min(39%, 18rem); aspect-ratio: 1; border-radius: 50%; pointer-events: none;
    background:
      radial-gradient(circle at 50% 7%, #ff758b 0 2%, transparent 2.6%),
      radial-gradient(circle at 76% 68%, #52e7ff 0 1.6%, transparent 2.2%),
      radial-gradient(circle at 35% 55%, #ffaf60 0 1.5%, transparent 2.3%),
      repeating-radial-gradient(circle, transparent 0 10%, #b789ff55 10.2% 10.7%, transparent 11% 12%),
      conic-gradient(from 15deg,transparent 64%,#874dff26 87%,#fb547866 99%,transparent);
    opacity: .58; animation: swarm-giro 7.6s linear infinite;
  }
  @keyframes swarm-giro { to { transform: rotate(1turn); } }
  :root[data-enxame] .brand-mark { animation: swarm-marca 4.6s ease-in-out infinite; }
  @keyframes swarm-marca {
    0%, 70%, 100% { rotate: 0deg; scale: 1; }
    80% { rotate: -13deg; scale: 1.14; }
    90% { rotate: 8deg; scale: 1.06; }
  }
  @supports (background-clip: text) {
    :root[data-enxame] :is(.home-copy h2,#revista-title,#sports-title) > span {
      background-image: linear-gradient(105deg,#9271ff 12%,#ff607f 34%,#ffba73 44%,#ff607f 56%,#9271ff 84%);
      background-size: 230% 100%; background-clip: text; color: transparent;
      animation: swarm-titulo 5s ease-in-out infinite alternate;
    }
    :root[data-enxame][data-theme=light] :is(.home-copy h2,#revista-title,#sports-title) > span {
      background-image: linear-gradient(105deg,#5431b1 12%,#af2145 44%,#5431b1 84%);
    }
    @keyframes swarm-titulo { to { background-position: 100% 50%; } }
  }
  :root[data-enxame] :is(.action-row .button,.carreira-button,.sports-button-primary,.portal-archive--accent,.study-link) {
    position: relative; overflow: hidden;
  }
  :root[data-enxame] :is(.action-row .button,.carreira-button,.sports-button-primary,.portal-archive--accent,.study-link)::after {
    content: ""; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(110deg, transparent 25%, #ffffff55 49%, transparent 70%);
    animation: swarm-brilho 4.8s ease-out infinite;
  }
  @keyframes swarm-brilho {
    0%, 20% { transform: translateX(-100%); } 52%,100% { transform: translateX(100%); }
  }
  @media (hover: hover) {
    :root[data-enxame] :is(${CARTOES},header nav a) { transition: translate .24s ease, box-shadow .24s ease; }
    :root[data-enxame] :is(${CARTOES},header nav a):hover {
      translate: 0 -4px; box-shadow: 0 9px 28px #a72b6b26, 0 0 0 1px #ff6b8866;
    }
  }
}
`;
  document.head.appendChild(style);
}

function criarBotao(ligado) {
  if (document.getElementById(ID_BOTAO)) return null;
  const botao = document.createElement("button");
  botao.id = ID_BOTAO;
  botao.type = "button";
  botao.setAttribute("data-no-auto-emoji", "");
  botao.setAttribute("aria-pressed", ligado ? "true" : "false");
  botao.textContent = ligado ? "Enxame ligado" : "Enxame desligado";
  botao.addEventListener("click", () => {
    const agoraLigado = botao.getAttribute("aria-pressed") !== "true";
    botao.setAttribute("aria-pressed", agoraLigado ? "true" : "false");
    botao.textContent = agoraLigado ? "Enxame ligado" : "Enxame desligado";
    salvarPreferencia(agoraLigado);
    atualizarMovimento();
  });
  document.body.appendChild(botao);
  return botao;
}

function alvosVisiveis() {
  const pontos = [];
  for (const el of document.querySelectorAll("main :is(a[href],button,h1,h2,h3,article)")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight) continue;
    for (const x of [r.left, r.right - 8]) {
      pontos.push({ x, y: r.top }, { x, y: r.bottom - 4 });
    }
    if (pontos.length >= 120) break;
  }
  const cabecalho = document.querySelector("body > header")?.getBoundingClientRect();
  const topo = Math.max(38, Math.min(window.innerHeight * .24, cabecalho?.bottom || 0));
  return distribuirAlvos(window.innerWidth, window.innerHeight, pontos, topo);
}

function criarCursor(indice) {
  const agente = AGENTES[indice];
  const el = document.createElement("div");
  el.className = "swarm-cursor";
  el.style.setProperty("--swarm-cor", escolherCor(indice));
  // A arte e as marcas são constantes locais, sem conteúdo da página.
  el.innerHTML = `
    <svg class="swarm-ponteiro" viewBox="0 0 28 32" aria-hidden="true">
      <path d="M2 2 25 16.5 15 18.5 21 27 16 30 10 21 4 28Z" fill="${escolherCor(indice)}" stroke="white" stroke-width="2" stroke-linejoin="round"/>
    </svg>
    <svg class="swarm-mascote" viewBox="0 0 80 80" aria-hidden="true">
      <g fill="#201733" stroke="#201733" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${agente.desenho}</g>
    </svg>
    <span class="swarm-marca-plataforma" data-plataforma="${agente.plataforma}">${agente.marca}</span>
    <span class="swarm-slogan"></span>`;
  el.querySelector(".swarm-slogan").textContent = agente.slogan;
  return el;
}

function criarCamada(id) {
  const camada = document.createElement("div");
  camada.id = id;
  camada.setAttribute("aria-hidden", "true");
  document.body.appendChild(camada);
  return camada;
}

function pulsar(camada, ponto, cor) {
  const anel = document.createElement("div");
  anel.className = "swarm-anel";
  anel.style.left = `${ponto.x}px`;
  anel.style.top = `${ponto.y}px`;
  anel.style.color = cor;
  camada.appendChild(anel);
  anel.addEventListener("animationend", () => anel.remove(), { once: true });
}

function criarRastro(camada, cor) {
  return Array.from({ length: RASTRO }, (_, i) => {
    const ponto = document.createElement("div");
    ponto.className = "swarm-rastro";
    ponto.style.color = cor;
    ponto.style.transform = "scale(0)";
    ponto.style.opacity = .86 - i * .13;
    camada.appendChild(ponto);
    return ponto;
  });
}

function moverCursor(cursor, t) {
  const { el, linha, rastro } = cursor;
  const pos = posicaoNaLinhaDoTempo(linha, t);
  el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0) scale(var(--escala,1))`;
  if (!el.classList.contains("swarm-visivel")) el.classList.add("swarm-visivel");
  // O rastro acompanha a mesma curva a intervalos de tempo, sem depender do FPS.
  rastro.forEach((ponto, i) => {
    const anterior = posicaoNaLinhaDoTempo(linha, t - (i + 1) * 32);
    const escala = Math.min(1, Math.hypot(pos.x - anterior.x, pos.y - anterior.y) / 12);
    ponto.style.transform = `translate3d(${anterior.x}px,${anterior.y}px,0) scale(${escala * (1 - i / RASTRO)})`;
  });
  const pausa = linha.segmentos.some(s => s.clique && t >= s.inicio && t < s.fim);
  if (pausa && !cursor.pausado) {
    pulsar(el.parentNode, pos, cursor.cor);
    el.classList.toggle("swarm-fala-esquerda", pos.x + 37 > window.innerWidth / 2);
  }
  // Um balão por mascote, só enquanto ele está parado. A escolha do lado
  // mantém a fala dentro da janela, mesmo no celular.
  const fala = cursor.fala;
  el.classList.toggle("swarm-falando", t >= fala.inicio && t < fala.fim);
  el.classList.toggle("swarm-clicando", pausa);
  cursor.pausado = pausa;
}

let emExecucao = false;
let ultimoBurst = 0;
let cancelarBurst = null;

function enxameLigado() {
  return document.getElementById(ID_BOTAO)?.getAttribute("aria-pressed") === "true"
    && !movimentoReduzido();
}

function dispararBurst() {
  const agora = Date.now();
  if (!enxameLigado() || emExecucao || agora - ultimoBurst < 900 || document.hidden) return;
  if (document.querySelector("dialog[open],#brava-tv-flutuante:not([hidden]),:is(input,textarea,[contenteditable=true]):focus")) return;
  emExecucao = true;
  ultimoBurst = agora;
  const alvos = alvosVisiveis();
  const overlay = criarCamada(ID_OVERLAY);
  const cursores = alvos.map((pontos, i) => {
    const el = criarCursor(i);
    overlay.appendChild(el);
    const rota = gerarRota(window.innerWidth, window.innerHeight, pontos, Math.random, i);
    const linha = montarLinhaDoTempo(rota);
    const fala = linha.segmentos.filter(s => s.clique)[AGENTES[i].parada - 1];
    return { el, linha, fala, atraso: i * ESCALONAMENTO_MS, cor: escolherCor(i) };
  });
  for (const cursor of cursores) cursor.rastro = criarRastro(overlay, cursor.cor);
  const inicio = performance.now();
  let frame;
  let limite;
  function finalizar() {
    if (cancelarBurst !== finalizar) return;
    cancelarBurst = null;
    cancelAnimationFrame(frame);
    clearTimeout(limite);
    overlay.remove();
    emExecucao = false;
  }
  cancelarBurst = finalizar;
  function quadro(tempo) {
    const decorrido = tempo - inicio;
    if (document.hidden || decorrido >= DURACAO_MAXIMA_BURST_MS) return finalizar();
    let ativos = 0;
    for (const cursor of cursores) {
      const t = decorrido - cursor.atraso;
      if (t > cursor.linha.duracao) continue;
      ativos++;
      if (t >= 0) moverCursor(cursor, t);
    }
    if (ativos) frame = requestAnimationFrame(quadro);
    else finalizar();
  }
  frame = requestAnimationFrame(quadro);
  limite = setTimeout(finalizar, DURACAO_MAXIMA_BURST_MS);
}

// A chegada de cartões também funciona nos feeds inseridos após a hidratação.
// Nada fica oculto à espera do JavaScript e não há listener de rolagem.
function observarEntradas() {
  const principal = document.querySelector("body main");
  if (!principal || !window.IntersectionObserver || !principal.animate) return () => {};
  const vistos = new WeakSet();
  const animacoes = new Set();
  const entradas = new IntersectionObserver(itens => {
    let ordem = 0;
    for (const { target, isIntersecting } of itens) {
      if (!isIntersecting) continue;
      entradas.unobserve(target);
      if (target.matches(":focus-within") || !target.isConnected || !enxameLigado() || document.hidden) continue;
      // Títulos e parágrafos crescem dentro da própria caixa. Só os cartões
      // sobem, para que nenhuma linha atravesse o texto da linha seguinte.
      const partida = target.matches(CARTOES)
        ? { translate: "0 22px", scale: ".96", opacity: .45 }
        : { translate: "0 0", scale: ".9", opacity: .55 };
      const efeito = target.animate([partida, { translate: "0 0", scale: "1", opacity: 1 }], {
        duration: 660, delay: Math.min(5, ordem++) * 85,
        easing: "cubic-bezier(.18,.85,.23,1)", fill: "backwards",
      });
      animacoes.add(efeito);
      efeito.oncancel = efeito.onfinish = () => animacoes.delete(efeito);
    }
    // Em uma seção nova, repete o voo só depois de um intervalo de leitura.
    if (ordem && ultimoBurst && Date.now() - ultimoBurst >= 8500) dispararBurst();
  }, { rootMargin: "0px 0px -4% 0px" });
  function acompanhar(el) {
    if (vistos.has(el)) return;
    vistos.add(el);
    entradas.observe(el);
  }
  function observar(no) {
    if (no.nodeType !== 1) return;
    if (no.matches(ENTRADAS)) acompanhar(no);
    no.querySelectorAll(ENTRADAS).forEach(acompanhar);
  }
  observar(principal);
  const mudancas = new MutationObserver(registros => {
    for (const registro of registros) registro.addedNodes.forEach(observar);
  });
  mudancas.observe(principal, { childList: true, subtree: true });
  return () => {
    mudancas.disconnect();
    entradas.disconnect();
    for (const animacao of animacoes) animacao.cancel();
    animacoes.clear();
  };
}

let ambiente;
let pararEntradas;
let agendamento;
function agendar(atraso) {
  clearTimeout(agendamento);
  if (enxameLigado() && !document.hidden) agendamento = setTimeout(dispararBurst, atraso);
}

function atualizarMovimento() {
  if (!enxameLigado() || document.hidden) {
    clearTimeout(agendamento);
    cancelarBurst?.();
    pararEntradas?.();
    ambiente?.remove();
    ambiente = null;
    document.documentElement.removeAttribute("data-enxame");
    return;
  }
  if (ambiente) return;
  ambiente = criarCamada("swarm-ambiente");
  document.documentElement.setAttribute("data-enxame", "");
  pararEntradas = observarEntradas();
  ultimoBurst = 0;
  agendar(160);
}

// Monta a animação uma única vez por página. A trava no window é compartilhada
// pelos dois pontos de entrada (bundle React e brava-motion.js).
export function initSwarmCursores() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (window.__swarmCursores) return false;
  injetarEstilos();
  if (movimentoReduzido()) return false;
  window.__swarmCursores = true;
  criarBotao(!desligadoPeloVisitante());
  atualizarMovimento();
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", atualizarMovimento);
  document.addEventListener("visibilitychange", atualizarMovimento);
  window.addEventListener("hashchange", () => agendar(300));
  window.addEventListener("popstate", () => agendar(300));
  window.addEventListener("pageshow", (evento) => { if (evento.persisted) agendar(300); });
  document.addEventListener("pointerdown", (evento) => {
    if (!ambiente || !evento.isPrimary || evento.button !== 0) return;
    const alvo = evento.target.closest?.("a[href],button,summary,[role=tab]");
    if (!alvo || alvo.id === ID_BOTAO || alvo.closest("#radio-brava,dialog,:disabled")) return;
    pulsar(ambiente, { x: evento.clientX, y: evento.clientY }, PALETA[1]);
  }, { passive: true, capture: true });
  document.addEventListener("click", (evento) => {
    const link = evento.target?.closest?.("a[href]");
    if (link && link.getAttribute("href")?.startsWith("#")) agendar(400);
  });
  return true;
}
