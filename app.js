import { bindTheme } from './theme.js?v=2';
import { bindFront, frontMarkup, renderUtilityHighlights } from './portal-front.js?v=capa7h1-radarcode1';
import { bindNavigation } from './navigation.js?v=radar-nav1';
import { loadPixSettings, pixSuggestedAmounts } from './config.js?v=pix-menu1';
import { renderPixQRCode, bindPixQRCode } from './apoio-pix.js?v=pix-menu1';
import { supportedLocales, normalizeLocale, directionForLocale, translate } from './i18n.js?v=0.4.2-certificado1';
import { isNewsAuthCallback, mountNewsAccount } from './news-account.js?v=contanoticias1';
import { answerAssistantQuestion } from './assistant-faq.js?v=0.4.0-faq1';

const main=document.querySelector('#main'), esc=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let locale=normalizeLocale(read('bravacode.locale','pt-BR'));const tr=key=>translate(locale,key);
let theme;
const themeButton=document.querySelector('#theme');
function setTheme() {
 const dark = theme === 'dark';
 themeButton.querySelector('#theme-label').textContent = tr(dark ? 'light' : 'dark');
 themeButton.setAttribute('aria-label', tr(dark ? 'activateLight' : 'activateDark'));
}
const toggleTheme = bindTheme(value => { theme = value; setTheme(); }, { defaultTheme: 'dark' });
function applyStaticLocale(){document.documentElement.lang=locale;document.documentElement.dir=directionForLocale(locale);document.title='Radar em Foco — '+tr('heroTop')+' '+tr('heroBottom');document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.dataset.i18n)});document.querySelector('.primary-nav').setAttribute('aria-label',tr('menu'));const profile=document.querySelector('#profile-label');if(profile)profile.textContent=tr('profile');const select=document.querySelector('#language');select.setAttribute('aria-label',tr('language'));select.innerHTML=supportedLocales.map(({code,name})=>`<option value="${esc(code)}">${esc(name)}</option>`).join('');select.value=locale;document.querySelector('#install-app').textContent=tr('install');const installStatusElement=document.querySelector('#install-status');if(installStatusElement&&!installStatusElement.hidden)installStatusElement.textContent=tr('installHelp');const description=document.querySelector('meta[name=description]');if(description)description.content=tr('metaDescription');document.querySelector('#main').lang='pt-BR';document.querySelector('#main').dir='ltr';setTheme()}
function addLocaleNotice(){if(locale==='pt-BR')return;const notice=document.createElement('aside');notice.className='language-notice';notice.lang=locale;notice.dir=directionForLocale(locale);notice.textContent=tr('notice');main.prepend(notice)}
const languageSelect=document.querySelector('#language');applyStaticLocale();languageSelect.addEventListener('change',()=>{locale=normalizeLocale(languageSelect.value);try{localStorage.setItem('bravacode.locale',JSON.stringify(locale))}catch{}applyStaticLocale();render()});
let installPrompt=null;const installButton=document.querySelector('#install-app'),installStatus=document.querySelector('#install-status');if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)installButton.hidden=true;window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event});installButton.addEventListener('click',async()=>{installStatus.hidden=false;if(!installPrompt){installStatus.textContent=tr('installHelp');return}const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const choice=await prompt.userChoice;installStatus.textContent=choice.outcome==='accepted'?tr('installed'):tr('installHelp')}catch{installStatus.textContent=tr('installHelp')}});window.addEventListener('appinstalled',()=>{installButton.hidden=true;installStatus.hidden=false;installStatus.textContent=tr('installed')});
themeButton.addEventListener('click', toggleTheme);

const navigation = bindNavigation(document, window);

const assistantPanel=document.querySelector('#assistant-panel'),assistantOpen=document.querySelector('#assistant-open'),assistantClose=document.querySelector('#assistant-close'),assistantForm=document.querySelector('#assistant-form'),assistantInput=document.querySelector('#assistant-input'),assistantMessages=document.querySelector('#assistant-messages'),assistantStatus=document.querySelector('#assistant-status');
function appendAssistantMessage(role,text){
 const message=document.createElement('div');
 message.className='assistant-message '+(role==='user'?'is-user':'is-assistant');
 const paragraph=document.createElement('p');
 paragraph.textContent=text;
 message.append(paragraph);
 assistantMessages.append(message);
 assistantMessages.scrollTop=assistantMessages.scrollHeight;
}
function sendAssistantMessage(value){
 const content=value.trim();
 if(!content)return;
 assistantInput.value='';
 assistantOpen.setAttribute('aria-expanded','true');
 assistantMessages.querySelector('#assistant-suggestions')?.remove();
 appendAssistantMessage('user',content);
 const reply=answerAssistantQuestion(content);
 appendAssistantMessage('assistant',reply);
 assistantStatus.textContent='Respostas predefinidas, sem IA generativa. Evite compartilhar dados pessoais.';
 assistantInput.focus();
}
assistantOpen.addEventListener('click',()=>{assistantPanel.hidden=false;assistantOpen.setAttribute('aria-expanded','true');assistantInput.focus()});
const helpUrl = new URL(location.href);
if (helpUrl.searchParams.get('ajuda') === '1') {
 helpUrl.searchParams.delete('ajuda');
 history.replaceState(history.state, '', helpUrl);
 assistantOpen.click();
}
assistantClose.addEventListener('click',()=>{assistantPanel.hidden=true;assistantOpen.setAttribute('aria-expanded','false');navigation.focusHelp()});
assistantForm.addEventListener('submit',event=>{event.preventDefault();void sendAssistantMessage(assistantInput.value)});
assistantInput.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();assistantForm.requestSubmit()}});
assistantMessages.querySelectorAll('[data-assistant-prompt]').forEach(button=>button.addEventListener('click',()=>void sendAssistantMessage(button.dataset.assistantPrompt)));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!assistantPanel.hidden){assistantPanel.hidden=true;assistantOpen.setAttribute('aria-expanded','false');navigation.focusHelp()}});

function careerLinksMarkup() {
 return `<section class="practice-workbench" lang="pt-BR" dir="ltr" aria-labelledby="career-links-title">
  <p class="eyebrow">CARREIRA INTERNACIONAL</p>
  <h2 id="career-links-title">Prepare-se para vagas nos EUA</h2>
  <p>Pratique entrevistas em inglês e consulte vagas de tecnologia atualizadas nas páginas oficiais das empresas.</p>
  <div class="action-row"><a class="text-button" href="./ingles-entrevistas.html">Inglês para entrevistas →</a><a class="text-button" href="./vagas-tech.html">Vagas de tecnologia →</a></div>
 </section>`;
}

function academyHeroMarkup() {
 const lang = `lang="${locale}" dir="${directionForLocale(locale)}"`;
 return `<section class="home-intro localized-home" id="inicio" ${lang}>
  <div class="home-floats" aria-hidden="true"><span class="home-float">while</span><span class="home-float">import</span><span class="home-float">for</span><span class="home-float">AI</span><span class="home-float">def</span><span class="home-float">&lt;/&gt;</span></div>
  <div class="home-copy">
   <p class="eyebrow">ACADEMY · CURSO DE PROGRAMAÇÃO E IA</p><h2>${esc(tr('heroTop'))}<br><span>${esc(tr('heroBottom'))}</span></h2>
   <p class="home-tagline">Da notícia ao próximo projeto.</p>
   <p>${esc(tr('heroDescription'))}</p>
   <div class="action-row"><a class="button" href="./vendas.html">${esc(tr('exploreCourses'))}</a>
    <a class="text-button" href="./vendas.html">${esc(tr('startPython'))}</a></div>
   <div class="home-facts"><span><strong>480h</strong> ${esc(tr('planned'))}</span><span><strong>18</strong> ${esc(tr('modules'))}</span><span><a href="./vendas.html"><strong>R$ 97</strong></a> ${esc(tr('free'))}</span></div>
  </div>
  <article class="study-card" aria-labelledby="featured-title">
   <div class="study-card-head"><span>Python no navegador</span><span aria-hidden="true">&lt;/&gt;</span></div>
   <div class="hero-code" aria-hidden="true"><div class="hero-code-bar"><i></i><i></i><i></i><span>primeiro-projeto.py</span></div><div class="hero-code-lines"><span class="hero-code-line" style="--line:0"><b>def</b> construir_futuro():</span><span class="hero-code-line" style="--line:1">&nbsp;&nbsp;ideia = <em>"aprender programação"</em></span><span class="hero-code-line" style="--line:2">&nbsp;&nbsp;<b>return</b> praticar(ideia) <span># todo dia</span></span></div></div>
   <h2 id="featured-title" lang="pt-BR" dir="ltr">Seu primeiro programa em Python</h2>
   <p lang="pt-BR" dir="ltr">Escreva, execute e revise código direto no navegador, sem instalar programas. O curso Radar Code Academy tem 18 módulos e 119 aulas.</p>
   <a class="study-link" href="./vendas.html">Ver o curso — R$ 97<span aria-hidden="true">→</span></a>
  </article>
 </section>`;
}
function utilityHubMarkup() {
 return `<section class="utility-hub" lang="pt-BR" dir="ltr" aria-labelledby="utilidade-title">
  <div class="renew-heading"><p class="eyebrow">CANIVETE SUÍÇO BRAVACODE</p><h2 id="utilidade-title">Tudo que ajuda no seu dia</h2><p>Cursos, notícias, vagas, rádio, TV e tecnologia em um só lugar — conteúdo útil, sem tragédia.</p></div>
  <div class="utility-grid">
   <article class="utility-card" data-utility-desk="vagas"><span class="utility-icon" aria-hidden="true">↗</span><strong>Vagas</strong><span data-utility-default>Oportunidades de trabalho e utilidade pública para acompanhar todo dia.</span><a class="utility-feature" data-utility-feature hidden></a><a class="utility-topic-link" href="./vagas-tech.html">Ver vagas <span aria-hidden="true">→</span></a></article>
   <article class="utility-card" data-utility-desk="em-alta"><span class="utility-icon" aria-hidden="true">◎</span><strong>Em alta</strong><span data-utility-default>Assuntos do momento das redes e do Brasil, com fontes e sem notícias de tragédia.</span><a class="utility-feature" data-utility-feature hidden></a><a class="utility-topic-link" href="./noticias.html">Ver o Radar <span aria-hidden="true">→</span></a></article>
   <article class="utility-card" data-utility-desk="tecnologia"><span class="utility-icon" aria-hidden="true">⌁</span><strong>Tecnologia</strong><span data-utility-default>IA, TVs novas, celulares modernos e o que muda na sua vida digital.</span><a class="utility-feature" data-utility-feature hidden></a><a class="utility-topic-link" href="./noticias.html#revista-feed-title">Explorar tecnologia <span aria-hidden="true">→</span></a></article>
   <article class="utility-card utility-card--entertainment" data-utility-desk="entretenimento"><span class="utility-icon" aria-hidden="true">★</span><strong>Radar Entretenimento</strong><span data-utility-default>Marvel, DC, filmes e séries: novidades, curiosidades e atores, sem tragédia.</span><a class="utility-feature" data-utility-feature hidden></a><a class="utility-topic-link" href="./noticias.html#revista-feed-title">Ver entretenimento <span aria-hidden="true">→</span></a></article>
   <article class="utility-card utility-card--auto" data-utility-desk="auto"><span class="utility-icon" aria-hidden="true">⚡</span><strong>Radar Auto</strong><span data-utility-default>Carros elétricos, lançamentos, tecnologias e preços do mercado novo e usado.</span><a class="utility-feature" data-utility-feature hidden></a><a class="utility-topic-link" href="./noticias.html#revista-feed-title">Ver Radar Auto <span aria-hidden="true">→</span></a></article>
  </div>
 </section>`;
}
function philosophyMarkup() {
 const quotes = [
  ['Só sei que nada sei.', 'Sócrates', 'Grécia antiga · século V a.C.'],
  ['Não importa o quão devagar você vá, desde que não pare.', 'Confúcio', 'China antiga · séculos VI–V a.C.'],
  ['A felicidade da sua vida depende da qualidade dos seus pensamentos.', 'Marco Aurélio', 'Roma antiga · século II'],
  ['Penso, logo existo.', 'René Descartes', 'França · século XVII'],
  ['O céu estrelado acima de mim e a lei moral dentro de mim.', 'Immanuel Kant', 'Alemanha · século XVIII'],
  ['Quem tem um porquê enfrenta quase qualquer como.', 'Friedrich Nietzsche', 'Alemanha · século XIX'],
  ['A imaginação é mais importante que o conhecimento.', 'Albert Einstein', 'Alemanha/EUA · século XX'],
 ];
 const day = Math.floor(Date.now() / 86400000);
 const [quote, author, era] = quotes[day % quotes.length];
 return `<section class="philosophy-block" id="filosofia-pensamento" lang="pt-BR" dir="ltr" aria-labelledby="filosofia-title">
  <div class="philosophy-copy">
   <p class="eyebrow">FILOSOFIA · PENSAMENTO DO DIA</p>
   <h2 id="filosofia-title">Frases dos grandes pensadores de todos os séculos</h2>
   <p>Uma pausa para pensar antes de continuar aprendendo. Uma frase nova a cada dia.</p>
  </div>
  <figure class="philosophy-quote">
   <span class="philosophy-mark" aria-hidden="true">“</span>
   <blockquote>${esc(quote)}</blockquote>
   <figcaption><strong>${esc(author)}</strong><span>${esc(era)}</span></figcaption>
  </figure>
 </section>`;
}
function homeRestMarkup() {
 return `${utilityHubMarkup()}${philosophyMarkup()}${learningPathwayMarkup()}${careerLinksMarkup()}${homeServicesMarkup()}`;
}
function learningPathwayMarkup() {
 return `<section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="como-title">
  <div class="renew-heading"><p class="eyebrow">ESTUDE NO SEU RITMO</p><h2 id="como-title">Como funciona</h2><p>Crie uma rotina que caiba no seu dia. O acesso ao curso é pela área de membros da Hotmart ou da Kiwify, após a compra.</p></div>
  <ol class="renew-grid">
   <li class="renew-card"><span class="renew-step" aria-hidden="true">01</span><h3>Escolha um ponto de partida</h3><p>Comece pela lógica ou avance direto para o assunto que quer praticar.</p></li>
   <li class="renew-card"><span class="renew-step" aria-hidden="true">02</span><h3>Pratique no navegador</h3><p>Execute código, revise a solução e use os desafios para montar seu portfólio.</p></li>
   <li class="renew-card"><span class="renew-step" aria-hidden="true">03</span><h3>Acompanhe seu avanço</h3><p>Veja as unidades concluídas e volte ao ponto em que parou.</p></li>
  </ol>
 </section>
 <section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="trilhas-title">
  <div class="renew-heading"><p class="eyebrow">RADARCODE · GUIAS, AULAS E PROJETOS</p><h2 id="trilhas-title">Trilhas de cursos</h2><p>Da primeira linha de código a aplicações com modelos de linguagem e agentes.</p></div>
  <div class="renew-grid">
   <article class="renew-card"><h3>Lógica e Python</h3><p>Variáveis, decisões, dados e projetos. Pratique com o terminal do RadarCode.</p><a href="./vendas.html">Explorar Python</a></article>
   <article class="renew-card"><h3>Engenharia e automação</h3><p>Aprenda a projetar fluxos, trabalhar com APIs e entregar aplicações mais confiáveis.</p><a href="./vendas.html">Ver o currículo</a></article>
   <article class="renew-card"><h3>IA, LLMs e agentes</h3><p>Conecte modelos e dados, compare respostas e decida quando pedir revisão humana.</p><a href="./vendas.html">Abrir a trilha de IA</a></article>
  </div>
 </section>`;
}
function homeServicesMarkup() {
 return `<section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="ferramentas-title">
  <div class="renew-heading"><p class="eyebrow">FERRAMENTAS DA ACADEMY</p><h2 id="ferramentas-title">Aprenda, pratique e acompanhe</h2></div>
  <div class="renew-grid">
   <article class="renew-card"><h3>Laboratório Python no navegador</h3><p>Escreva e execute Python sem instalar programas. A primeira execução precisa de internet.</p><a href="./vendas.html">Abrir a primeira aula</a></article>
   <article class="renew-card"><h3>Progresso e conquistas</h3><p>O seu progresso fica na área de membros da Hotmart ou da Kiwify, após a compra. As notícias do Radar continuam gratuitas.</p><a href="./vendas.html">Ver meu progresso</a></article>
   <article class="renew-card"><h3>Certificados de curso livre</h3><p>O certificado de conclusão é liberado ao concluir o curso, pela Hotmart ou pela Kiwify.</p><a href="./verificar.html">Verificar certificado assinado</a></article>
  </div>
 </section>
 <section class="renew-section renew-support" lang="pt-BR" dir="ltr" aria-labelledby="apoio-home-title">
  <div><p class="eyebrow">OPCIONAL</p><h2 id="apoio-home-title">Apoie via Pix</h2><p>Quem quiser pode contribuir. Quem não contribuir continua com o mesmo acesso às notícias gratuitas.</p></div><a class="button" href="#apoio">Abrir a página de apoio</a>
 </section>
 <section class="renew-section renew-faq" lang="pt-BR" dir="ltr" aria-labelledby="faq-home-title">
  <div class="renew-heading"><h2 id="faq-home-title">Perguntas frequentes</h2></div>
  <details><summary>Preciso pagar ou criar conta?</summary><p>As notícias do Radar são gratuitas e não precisam de conta. O curso Radar Code Academy custa R$ 97 no lançamento, na Hotmart ou na Kiwify, e o acesso é pela área de membros da plataforma.</p></details>
  <details><summary>Preciso instalar Python?</summary><p>Não. O laboratório do curso roda no navegador. A primeira execução precisa de internet para carregar o ambiente.</p></details>
  <details><summary>O comprovante é um diploma ou um certificado assinado?</summary><p>Não. Curso livre; não equivale a diploma reconhecido pelo MEC. O certificado de conclusão é liberado ao concluir o curso, pela Hotmart ou pela Kiwify.</p></details>
 </section>`;
}
async function renderSupport(){
 const view=++supportView;
 main.innerHTML=`<section class="support-page"><h1>Apoie via Pix</h1><p role="status">Verificando a configuração do Pix.</p></section>`;
 const pix=await loadPixSettings();
 if(view!==supportView||location.hash!=='#apoio')return;
 const currency=(value)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
 const configured=Boolean(pix);
 main.innerHTML=`<section class="support-page"><p class="eyebrow">EDUCAÇÃO LIVRE</p><h1>Apoie via Pix</h1><p>As notícias do Radar continuam gratuitas. O apoio é opcional, não é uma cobrança e não libera o curso nem qualquer benefício educacional.</p>${configured?`<section class="pix-panel"><p class="eyebrow">APOIO VOLUNTÁRIO VIA PIX</p><h2>Apoie no app do seu banco</h2>${renderPixQRCode(pix)}${pix.pixPayload?`<div class="pix-copy-block"><button id="copy-pix-payload" type="button"><span aria-hidden="true">📋</span> Copiar código Pix</button><p class="small-note">No mesmo celular, copie o código, abra seu banco e escolha <strong>Pix Copia e Cola</strong>. Escolha o valor e confirme apenas no aplicativo do banco.</p><details><summary>Mostrar código para copiar manualmente</summary><label for="pix-payload-text">Código Pix Copia e Cola</label><textarea id="pix-payload-text" rows="4" readonly>${esc(pix.pixPayload)}</textarea></details><p id="pix-payload-status" class="status-line" role="status" aria-live="polite"></p></div>`:''}<p>Os valores abaixo são sugestões. Você também pode contribuir com qualquer valor ou não contribuir.</p><fieldset class="pix-amount-options"><legend>Valor sugerido</legend><div class="pix-amount-choices">${pixSuggestedAmounts.map((amount)=>`<button type="button" class="secondary" data-pix-amount="${amount}" aria-pressed="false">${currency(amount)}</button>`).join('')}</div><div class="pix-custom-field"><label for="pix-custom-amount">Ou informe outro valor</label><div class="pix-input-wrap"><span aria-hidden="true">R$</span><input id="pix-custom-amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Qualquer valor"></div></div><p id="pix-amount-status" class="small-note" role="status" aria-live="polite">Se escolher um valor, informe-o manualmente no aplicativo do seu banco.</p></fieldset><div class="pix-recipient"><p><strong>Recebedor:</strong> ${esc(pix.recipient)}</p><p><strong>Chave Pix:</strong><code class="pix-key">${esc(pix.key)}</code></p><button id="copy-pix" type="button">Copiar chave Pix</button><p id="pix-status" class="status-line" role="status" aria-live="polite"></p></div><p class="small-note">Se preferir, copie a chave e conclua a transferência no aplicativo do seu banco. Antes de confirmar, confira se o recebedor é <strong>${esc(pix.recipient)}</strong> e digite o valor desejado.</p><p class="small-note">O apoio é enviado diretamente ao recebedor indicado. A destinação dos valores será informada quando houver arrecadação.</p></section>`:'<p class="notice">O Pix ainda não está configurado. Não há cobrança nem transferência disponível.</p>'}</section>`;
 bindPixQRCode(main);
 const custom=document.querySelector('#pix-custom-amount'),amountStatus=document.querySelector('#pix-amount-status');
 const amountButtons=[...document.querySelectorAll('[data-pix-amount]')];
 amountButtons.forEach((button)=>button.addEventListener('click',()=>{if(custom)custom.value='';amountButtons.forEach((item)=>item.setAttribute('aria-pressed',String(item===button)));if(amountStatus)amountStatus.textContent='Valor sugerido: '+currency(Number(button.dataset.pixAmount))+'. Digite esse valor no aplicativo do seu banco; nenhuma transferência é iniciada pela página.'}));
 if(custom)custom.addEventListener('input',()=>{amountButtons.forEach((item)=>item.setAttribute('aria-pressed','false'));const value=Number(custom.value);if(amountStatus)amountStatus.textContent=Number.isFinite(value)&&value>0?'Valor escolhido: '+currency(value)+'. Digite esse valor no aplicativo do seu banco; nenhuma transferência é iniciada pela página.':'Digite um valor maior que zero ou escolha uma sugestão.'});
 const payloadButton=main.querySelector('#copy-pix-payload');if(payloadButton)payloadButton.addEventListener('click',async()=>{const status=main.querySelector('#pix-payload-status');try{await navigator.clipboard.writeText(pix.pixPayload);status.textContent='Código copiado. Abra o Pix Copia e Cola no app do seu banco.'}catch{const field=main.querySelector('#pix-payload-text');field.closest('details').open=true;field.focus();field.select();status.textContent='Código selecionado. Copie e cole no app do seu banco.'}});
 const copyButton=document.querySelector('#copy-pix');if(copyButton)copyButton.addEventListener('click',async()=>{const status=document.querySelector('#pix-status');try{await navigator.clipboard.writeText(pix.key);status.textContent='Chave copiada. Confira o recebedor e o valor no aplicativo do seu banco.'}catch{status.textContent='Não foi possível copiar; selecione manualmente a chave exibida acima.'}});
}
let supportView=0;
const pageDetails = {
 inicio: ['Radar em Foco: curso de programação e IA, tecnologia e notícias','Curso de programação e IA em português e notícias gratuitas do Brasil e do mundo. Aprenda no seu ritmo no RadarCode.'],
 apoio: ['Apoie via Pix','A contribuição é voluntária. As notícias continuam gratuitas, com ou sem apoio.'],
};
function updatePageMeta(route){
 const clean = pageDetails[route] || ['Conteúdo exclusivo para assinantes','O curso Radar Code Academy é exclusivo para assinantes. As notícias do Radar continuam gratuitas.'];
 document.title = route === 'inicio' ? clean[0] : clean[0] + ' · RadarCode';
 document.querySelector('meta[name="description"]')?.setAttribute('content', clean[1]);
 for (const selector of ['meta[property="og:title"]','meta[name="twitter:title"]']) document.querySelector(selector)?.setAttribute('content', document.title);
 for (const selector of ['meta[property="og:description"]','meta[name="twitter:description"]']) document.querySelector(selector)?.setAttribute('content', clean[1]);
}
function lockScreenMarkup(){
 return `<section class="lock-main" aria-labelledby="lock-title"><div class="lock-card">
  <p class="sd-kicker"><span aria-hidden="true">◉</span> RADAR CODE ACADEMY · CONTEÚDO EXCLUSIVO PARA ASSINANTES</p>
  <h1 id="lock-title">Conteúdo exclusivo para assinantes</h1>
  <p>As aulas, os laboratórios e os módulos do curso Radar Code Academy agora fazem parte do curso pago, para assinantes.</p>
  <div class="lock-actions">
   <a class="button" href="https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U">Comprar no Hotmart — R$ 97</a>
   <a class="button" href="https://pay.kiwify.com.br/h8vgBbt">Comprar na Kiwify — R$ 97</a>
  </div>
  <p>O acesso ao curso é pela área de membros da Hotmart ou da Kiwify, após a compra. As notícias do Radar continuam gratuitas.</p>
  <p><a href="./noticias.html">Ver as notícias gratuitas →</a> · <a href="./">Voltar para a home</a></p>
 </div></section>`;
}
const initialAuthUrl = new URL(location.href);
if (isNewsAuthCallback(initialAuthUrl) && initialAuthUrl.searchParams.get('conta') !== '1') {
 initialAuthUrl.searchParams.set('conta', '1');
 history.replaceState(history.state, '', initialAuthUrl);
}
function render(){
 if (location.hash.split('?')[0] === '#planos') history.replaceState(history.state, '', '#apoio');
 const [route]=(location.hash.slice(1)||'inicio').split('?');
 const url = new URL(location.href);
 const account = url.searchParams.get('conta') === '1' && (route === 'inicio' || isNewsAuthCallback(url));
 if (account) {
  document.title = 'Conta do Radar · Radar em Foco';
  if (!main.querySelector('#news-account-view')) {
   main.innerHTML = '<div id="news-account-view" class="news-account-view"></div>';
   mountNewsAccount(main.querySelector('#news-account-view'));
  }
  return;
 }
 updatePageMeta(route === 'filosofia' ? 'inicio' : route);
 for (const link of document.querySelectorAll('.primary-nav [data-route]')) {
  if (link.hash === '#' + route) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
 }
 if(route==='apoio'){void renderSupport().then(()=>{if(location.hash==='#apoio'&&!main.querySelector('.language-notice'))addLocaleNotice()});return}
 if(route!=='inicio' && route!=='filosofia'){
  main.innerHTML=lockScreenMarkup();
  addLocaleNotice();
  return;
 }
 const cover = main.querySelector("#portal-front");
 if (cover) {
  const reactRoot = main.querySelector("#react-root");
  for (const child of [...main.children]) if (child !== cover && child !== reactRoot) child.remove();
  cover.insertAdjacentHTML('beforebegin',academyHeroMarkup());
  if (reactRoot) cover.insertAdjacentElement('beforebegin', reactRoot);
  main.insertAdjacentHTML('beforeend',homeRestMarkup());
 } else {
  main.innerHTML=academyHeroMarkup()+frontMarkup()+homeRestMarkup();
 }
 const edition = main.querySelector("#portal-front");
 renderUtilityHighlights(main);
 if (!edition.dataset.enhanced) { edition.dataset.enhanced='true'; bindFront(edition); }
 addLocaleNotice();
}
function focusPublicRoute() {
 if (location.hash === '#filosofia') {
  const target = main.querySelector('#filosofia') || main.querySelector('#filosofia-pensamento');
  if (target) {
   target.setAttribute('tabindex', '-1');
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'start',behavior:'instant'});
   return;
  }
 }
 main.focus({preventScroll:true});
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>{render();focusPublicRoute()});
render();
if (location.hash === '#filosofia') requestAnimationFrame(focusPublicRoute);
