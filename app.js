import { bindTheme } from './theme.js?v=2';
import { bindFront, frontMarkup, renderUtilityHighlights } from './portal-front.js?v=capa7h1-radarcode1';
import { bindNavigation } from './navigation.js?v=radar-nav1';
import { aprendaMaisCourses, escolaVirtualCourses, findAprendaMaisCourses, findEscolaVirtualCourses, findOpenCourses, openCourses } from './cursos-abertos.js?v=gov1';
import { modules, lessons, lessonKinds } from './data.js?v=0.4.0-pratica4';
import { courseTracks, courseLessons, pythonReading } from './courses.js?v=0.4.0-unidades1';
import { architectureMarkup, architectureRoute, architectureTitle, bindArchitectureLab, isArchitectureLesson } from './ai-architecture.js?v=1';
import { bindEditorialLab, matchesWorkshopSearch, workshopRoute, workshopsMarkup, workshopTitle } from './ai-workshops.js?v=1';
import { loadPixSettings, pixSuggestedAmounts } from './config.js?v=pix-menu1';
import { renderPixQRCode, bindPixQRCode } from './apoio-pix.js?v=pix-menu1';
import { score, validProgress } from './logic.js?v=0.4.0-r6';
import { evaluatePractice } from './practice-logic.js?v=0.4.0-unidades1';
import './account-manager.js?v=noticias-sociais1';
import { supportedLocales, normalizeLocale, directionForLocale, translate } from './i18n.js?v=0.4.2-certificado1';
import { buildCertificateCourses, completedUnitCount, isCertificateEligible } from './certificates.js?v=0.4.0-intl5';
import { buildUnitAnswerReference } from './practice-answer-key.js?v=0.1.0';

import { attachPythonLab } from './python-lab.js?v=0.4.0-respostas1';
import { buildPythonCriteria } from './python-criteria.js?v=0.4.0-pratica4';
import { getPythonStarter } from './python-projects.js?v=0.4.0-pratica4';
import { answerAssistantQuestion } from './assistant-faq.js?v=0.4.0-faq1';

const main=document.querySelector('#main'), esc=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let locale=normalizeLocale(read('bravacode.locale','pt-BR'));const tr=key=>translate(locale,key);
const allLessons=[...lessons,...courseLessons],allLessonIds=allLessons.map(x=>x.id),courseById=new Map(courseLessons.map(x=>[x.id,x])),certificateCourses=buildCertificateCourses(lessons,courseTracks);
const practiceKey=(id)=>'bravacode.course.'+id+'.practice';
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));const match=/^bravacode\.python\.(python-\d{2})\.(code|inputs)$/.exec(k);if(match)localStorage.setItem(key(match[1],'updatedAt'),JSON.stringify(new Date().toISOString()));if(k==='bravacode.progress'||match)window.dispatchEvent(new CustomEvent('bravacode:local-progress-changed',{detail:{urgent:k==='bravacode.progress'}}));return true}catch{return false}};
const key=(id,field)=>'bravacode.python.'+id+'.'+field;
let done=validProgress(read('bravacode.progress',[]),allLessonIds);
let theme;
let pythonLab,activeLesson=null,verified=false,quizPassed=false,activityPassed=false,hintsShown=0,certificateCandidateName='';

const themeButton=document.querySelector('#theme');
function setTheme() {
 const dark = theme === 'dark';
 themeButton.querySelector('#theme-label').textContent = tr(dark ? 'light' : 'dark');
 themeButton.setAttribute('aria-label', tr(dark ? 'activateLight' : 'activateDark'));
 pythonLab?.setTheme(theme);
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

function progressMarkup(){
 const hours=done.reduce((sum,id)=>sum+(courseById.get(id)?.hours||0)+(lessons.some(x=>x.id===id)?1:0),0),pct=Math.round(hours/480*1000)/10;
 return `<section class="progress-panel"><div class="progress-copy"><div><p class="eyebrow">PROGRESSO DO CURSO</p><h2>Sua formação, no seu ritmo</h2></div><strong>${hours} / 480h</strong></div><progress value="${hours}" max="480" aria-label="Horas planejadas concluídas"></progress><p class="muted">${pct}% do percurso · ${lessons.filter(x=>done.includes(x.id)).length} de 40 aulas de Python · ${courseLessons.filter(x=>done.includes(x.id)).length} de ${courseLessons.length} unidades complementares</p><p class="small-note">A carga horária concluída é uma estimativa do currículo, não um cronômetro. Sem sincronização configurada, os dados ficam neste navegador; entre na conta RadarCode para continuar em outros dispositivos quando a sincronização estiver ativa.</p></section>`;
}
function lessonLink(lesson,index){
 const number=lesson.unitNumber||index+1,status=done.includes(lesson.id)?'Concluída':lesson.requiredProject?'Obrigatório':lesson.hours?lesson.hours+'h':lesson.kind==='project'?'Desafio':'1h';
 return `<li class="lesson-row ${done.includes(lesson.id)?'is-done':''}"><span class="lesson-number">${String(number).padStart(2,'0')}</span><a href="#${lesson.id}">${esc(lesson.title)}</a><span class="lesson-status">${status}</span></li>`;
}
function pythonGroups(){
 return Object.entries(lessonKinds).map(([kind,[label]])=>{
  const items=lessons.map((lesson,index)=>({lesson,index})).filter(x=>x.lesson.kind===kind);
  return items.length?`<section class="lesson-group"><h3>${esc(label)} <span>${items.length}</span></h3><ul class="lesson-list">${items.map(x=>lessonLink(x.lesson,x.index)).join('')}</ul></section>`:'';
 }).join('');
}
function readingMarkup(reading, showHeading = true) {
 const items = reading.map(item => `<li><a href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a> — ${esc(item.author)}<p class="muted">${esc(item.note)}</p></li>`).join('');
 return `<section class="reading-list">${showHeading ? '<h2>Livros e leituras recomendadas</h2>' : ''}<ul>${items}</ul></section>`;
}

function catalogModuleMarkup(title, hours, tag, number) {
 const track = courseTracks.find(item => item.number === number);
 const isPython = number === 1;
 const units = isPython ? lessons : track.units;
 const reading = isPython ? pythonReading : track.reading;
 const finished = units.filter(unit => done.includes(unit.id)).length;
 const projects = units.filter(unit => unit.requiredProject).length;
 const nextUnit = units.find(unit => !done.includes(unit.id));
 const action = !nextUnit ? 'Revisar curso' : finished > 0 ? 'Continuar curso' : 'Começar curso';
 const description = isPython ? 'Aprenda lógica e Python no laboratório com oficinas, exercícios, cinco projetos e um exame final.' : track.summary;
 const unitLabel = isPython ? 'aulas' : 'unidades';
 const chevron = '<span class="catalog-chevron" aria-hidden="true"></span>';
 const unitMarkup = isPython ? pythonGroups() : `<ul class="lesson-list">${units.map(lessonLink).join('')}</ul>`;

 return `<details class="module-row catalog-module" id="modulo-${number}" data-track="${number}">
  <summary class="catalog-module-header">
   <span class="catalog-number" aria-hidden="true">${String(number).padStart(2, '0')}</span>
   <span class="catalog-module-title">
    <strong>${esc(title)}</strong>
    <span class="catalog-module-meta"><span class="catalog-tag">${esc(tag)}</span><span>${units.length} ${unitLabel}</span><span>${finished}/${units.length} concluídas</span></span>
   </span>
   <span class="catalog-duration">${hours}<span aria-hidden="true">h</span><span class="sr-only"> horas</span></span>
   ${chevron}
  </summary>
  <div class="module-content catalog-module-body">
   <p class="catalog-course-intro">${esc(description)}</p>
   <div class="catalog-progress">
    <label for="catalog-progress-${number}">${finished} de ${units.length} ${unitLabel} concluídas</label>
    <progress id="catalog-progress-${number}" max="${units.length}" value="${finished}"></progress>
   </div>
   <div class="catalog-actions">
    <a class="button" href="#${nextUnit?.id ?? units[0].id}">${action}</a>
    <a class="text-button" href="#modulo-${number}">Detalhes do curso</a>
   </div>
   <h3 class="catalog-unit-title">${isPython ? 'Aulas' : 'Unidades do curso'} · ${projects} ${projects === 1 ? 'projeto obrigatório' : 'projetos obrigatórios'}</h3>
   ${unitMarkup}
   ${reading.length ? `<details class="catalog-reading"><summary><span>Livros e leituras recomendadas (${reading.length})</span>${chevron}</summary>${readingMarkup(reading, false)}</details>` : ''}
  </div>
 </details>`;
}

function openCourseMarkup(course) {
 return `<section class="practice-workbench" aria-labelledby="course-${course.id}">
  <p class="eyebrow">${esc(course.provider)}</p>
  <h2 id="course-${course.id}">${esc(course.title)}</h2>
  <p class="muted">${esc(course.format)}</p><p>${esc(course.description)}</p>
  <a class="text-button" href="./estudar.html?curso=${course.id}">Estudar ${course.id === 'protecao-digital' ? 'cibersegurança' : 'HTML'} no RadarCode</a>
 </section>`;
}

function externalCourseMarkup(course, platform) {
 const deadline = course.deadline?.split('-').reverse().join('/');
 return `<section class="practice-workbench" lang="pt-BR" dir="ltr" aria-labelledby="course-${esc(course.id)}">
  <p class="eyebrow">${esc(course.provider)} · Curso externo gratuito</p>
  <h3 id="course-${esc(course.id)}">${esc(course.title)}</h3>
  <p class="muted">${course.hours}h · On-line · Em português</p>
  <p>${esc(course.description)}</p>
  ${course.requirements ? `<p>${esc(course.requirements)}</p>` : ''}
  ${deadline ? `<p>Conclua esta turma até <time datetime="${esc(course.deadline)}">${esc(deadline)}</time>. O certificado pode ser emitido a partir de ${course.minCertificateDays} dias da inscrição, cumpridos os critérios do curso.</p>` : `<p>Prazo indicado para estudar: ${course.accessDays} dias após a inscrição. Certificado gratuito pela Enap após cumprir os critérios do curso.</p>`}
  <a class="text-button" href="${esc(course.url)}" target="_blank" rel="noopener noreferrer">Ver ${esc(course.title)} no ${esc(platform)} <span aria-hidden="true">↗</span><span class="sr-only"> (abre em nova aba)</span></a>
 </section>`;
}

function aprendaMaisMarkup(courses) {
 if (!courses.length) return '';
 return `<section lang="pt-BR" dir="ltr" aria-labelledby="aprenda-mais-title">
  <p class="eyebrow">MEC · Rede Federal</p>
  <h2 id="aprenda-mais-title">Cursos gratuitos no Aprenda Mais</h2>
  <p>Faça a inscrição e as aulas no Aprenda Mais. O certificado gratuito é da instituição ofertante. São cursos livres e não equivalem a diploma.</p>
  <div class="catalog-pathways">${courses.map(course => externalCourseMarkup(course, 'Aprenda Mais')).join('')}</div>
  <p><a href="https://aprendamais.mec.gov.br/course/index.php?categoryid=8">Ver catálogo do Aprenda Mais</a> · <a href="https://aprendamais.mec.gov.br/mod/page/view.php?id=100&amp;lang=pt_br">Como funciona o certificado</a></p>
 </section>`;
}

function escolaVirtualMarkup(courses) {
 if (!courses.length) return '';
 return `<section lang="pt-BR" dir="ltr" aria-labelledby="escola-virtual-title">
  <p class="eyebrow">Governo Federal · Enap</p>
  <h2 id="escola-virtual-title">Cursos gratuitos na Escola Virtual.Gov</h2>
  <p>Esta seleção reúne cursos abertos a qualquer pessoa. Inscrição, aulas e certificado gratuito ficam na Escola Virtual.Gov.</p>
  <div class="catalog-pathways">${courses.map(course => externalCourseMarkup(course, 'portal Escola Virtual.Gov')).join('')}</div>
  <p><a href="https://www.escolavirtual.gov.br/catalogo">Ver catálogo da Escola Virtual.Gov</a></p>
 </section>`;
}

function careerLinksMarkup() {
 return `<section class="practice-workbench" lang="pt-BR" dir="ltr" aria-labelledby="career-links-title">
  <p class="eyebrow">CARREIRA INTERNACIONAL</p>
  <h2 id="career-links-title">Prepare-se para vagas nos EUA</h2>
  <p>Pratique entrevistas em inglês e consulte vagas de tecnologia atualizadas nas páginas oficiais das empresas.</p>
  <div class="action-row"><a class="text-button" href="./ingles-entrevistas.html">Inglês para entrevistas →</a><a class="text-button" href="./vagas-tech.html">Vagas de tecnologia →</a></div>
 </section>`;
}

function catalogMarkup() {
 const rows = modules.map(([title, hours, tag], index) => catalogModuleMarkup(title, hours, tag, index + 1)).join('');
 return `<section class="catalog">
  <div class="catalog-intro localized-home" lang="${locale}" dir="${directionForLocale(locale)}">
   <p class="eyebrow">${esc(tr('courseEyebrow'))}</p>
   <h1>${esc(tr('courseTitle'))}</h1>
   <p>${esc(tr('courseDescription'))}</p>
  </div>
  <div lang="pt-BR" dir="ltr">
   ${aprendaMaisMarkup(aprendaMaisCourses)}
   ${escolaVirtualMarkup(escolaVirtualCourses)}
   <ul class="catalog-facts" aria-label="Formação"><li><strong>480h</strong> planejadas</li><li><strong>${modules.length}</strong> módulos</li><li><strong>${allLessons.length}</strong> unidades de estudo</li></ul>
   <div class="catalog-pathways"><section class="practice-workbench" aria-labelledby="workshops-title">
    <h2 id="workshops-title">${workshopTitle}</h2>
    <p>Teste um fluxo editorial no navegador e leve a prática para o n8n. Explore cinco oficinas e doze desafios de portfólio.</p>
    <a class="text-button" href="#${workshopRoute}">Abrir oficinas de automação →</a>
   </section><section class="practice-workbench" aria-labelledby="architecture-title">
    <h2 id="architecture-title">${architectureTitle}</h2>
    <p>Combine LLMs, RAG, MCP e agentes de IA em um laboratório de matrícula com três casos de atendimento.</p>
    <a class="text-button" href="#${architectureRoute}">Abrir trilha de arquitetura de IA →</a>
   </section></div>
   <div class="catalog-pathways"><section class="practice-workbench" aria-labelledby="system-design-title"><h2 id="system-design-title">🏗️ System Design Lab</h2><p>Aprenda a projetar sistemas escaláveis em dez módulos, com desafios, quizzes e simulação de carga.</p><a class="text-button" href="./system-design.html">Abrir laboratório de System Design →</a></section><section class="practice-workbench" aria-labelledby="ciberseguranca-title"><h2 id="ciberseguranca-title">🛡️ Cibersegurança Lab</h2><p>Proteja redes, dados e sistemas em dez módulos, com exercícios, quizzes e oito cenários de segurança simulados.</p><a class="text-button" href="./ciberseguranca.html">Abrir laboratório de Cibersegurança →</a></section>${openCourses.map(openCourseMarkup).join('')}</div>
   ${careerLinksMarkup()}
   <div class="catalog-toolbar"><h2>Módulos da formação</h2><button class="quiet-button" id="catalog-toggle" type="button" aria-controls="catalog-modules">Expandir todos</button></div>
   <div class="catalog-modules" id="catalog-modules">${rows}</div>
   <aside class="catalog-certificate">
    <h2>Certificado de conclusão</h2>
    <p>Ao concluir um curso, gere o certificado imprimível na página <a href="#progresso">Progresso</a>. O documento comprova a conclusão de um curso livre.</p>
   </aside>
   <p class="small-note">A formação é gratuita. O progresso fica neste navegador enquanto a sincronização estiver indisponível.</p>
  </div>
 </section>`;
}

function bindCatalogControls() {
 const button = main.querySelector('#catalog-toggle');
 const panels = [...main.querySelectorAll('.catalog-module')];
 const hasOpenPanel = () => panels.some(panel => panel.open);
 const updateLabel = () => { button.textContent = hasOpenPanel() ? 'Recolher todos' : 'Expandir todos'; };
 button.addEventListener('click', () => {
  const open = !hasOpenPanel();
  for (const panel of panels) panel.open = open;
  updateLabel();
 });
 for (const panel of panels) panel.addEventListener('toggle', updateLabel);
}
function academyHeroMarkup() {
 const nextLesson = lessons.find(lesson => !done.includes(lesson.id));
 const featured = nextLesson || lessons[0];
 const completed = lessons.filter(lesson => done.includes(lesson.id)).length;
 const progress = tr('certificateProgress').replace('{done}', completed).replace('{total}', lessons.length);
 const lang = `lang="${locale}" dir="${directionForLocale(locale)}"`;
 return `<section class="home-intro localized-home" id="inicio" ${lang}>
  <div class="home-floats" aria-hidden="true"><span class="home-float">while</span><span class="home-float">import</span><span class="home-float">for</span><span class="home-float">AI</span><span class="home-float">def</span><span class="home-float">&lt;/&gt;</span></div>
  <div class="home-copy">
   <p class="eyebrow">ACADEMY · ENSINO GRATUITO</p><h2>${esc(tr('heroTop'))}<br><span>${esc(tr('heroBottom'))}</span></h2>
   <p class="home-tagline">Da notícia ao próximo projeto.</p>
   <p>${esc(tr('heroDescription'))}</p>
   <div class="action-row"><a class="button" href="#cursos">${esc(tr('exploreCourses'))}</a>
    <a class="text-button" href="#modulo-1">${esc(tr('startPython'))}</a></div>
   <div class="home-facts"><span><strong>480h</strong> ${esc(tr('planned'))}</span><span><strong>${modules.length}</strong> ${esc(tr('modules'))}</span><span><strong>R$ 0</strong> ${esc(tr('free'))}</span></div>
  </div>
  <article class="study-card" aria-labelledby="featured-title">
   <div class="study-card-head"><span>Python no navegador</span><span aria-hidden="true">&lt;/&gt;</span></div>
   <div class="hero-code" aria-hidden="true"><div class="hero-code-bar"><i></i><i></i><i></i><span>primeiro-projeto.py</span></div><div class="hero-code-lines"><span class="hero-code-line" style="--line:0"><b>def</b> construir_futuro():</span><span class="hero-code-line" style="--line:1">&nbsp;&nbsp;ideia = <em>"aprender programação"</em></span><span class="hero-code-line" style="--line:2">&nbsp;&nbsp;<b>return</b> praticar(ideia) <span># todo dia</span></span></div></div>
   <h2 id="featured-title" lang="pt-BR" dir="ltr">${esc(featured.title)}</h2>
   <p lang="pt-BR" dir="ltr">${esc(featured.intro)}</p>
   <label for="python-track-progress">${esc(progress)}</label>
   <progress id="python-track-progress" value="${completed}" max="${lessons.length}"></progress>
   <a class="study-link" href="#${featured.id}">${esc(tr(nextLesson ? 'openLesson' : 'reviewFirstLesson'))}<span aria-hidden="true">→</span></a>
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
 return `<section class="philosophy-block" id="filosofia" lang="pt-BR" dir="ltr" aria-labelledby="filosofia-title">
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
 const lang = `lang="${locale}" dir="${directionForLocale(locale)}"`;
 return `${utilityHubMarkup()}${philosophyMarkup()}${learningPathwayMarkup()}
 <section class="home-course localized-home" ${lang}><div><h2>${esc(tr('courseTitle'))}</h2>
  <p>${esc(tr('courseDescription'))}</p></div>
  <form class="learning-search" role="search"><label for="lesson-query">${esc(tr('search'))}</label>
   <div><input type="search" id="lesson-query" name="q" maxlength="120" required>
    <button type="submit" aria-label="${esc(tr('search'))}"><span class="search-glyph" aria-hidden="true"></span></button></div>
  </form>
 </section>${careerLinksMarkup()}${homeServicesMarkup()}${progressMarkup()}`;
}
function learningPathwayMarkup() {
 return `<section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="como-title">
  <div class="renew-heading"><p class="eyebrow">ESTUDE NO SEU RITMO</p><h2 id="como-title">Como funciona</h2><p>Crie uma rotina que caiba no seu dia. A conta é opcional para explorar as aulas.</p></div>
  <ol class="renew-grid">
   <li class="renew-card"><span class="renew-step" aria-hidden="true">01</span><h3>Escolha um ponto de partida</h3><p>Comece pela lógica ou avance direto para o assunto que quer praticar.</p></li>
   <li class="renew-card"><span class="renew-step" aria-hidden="true">02</span><h3>Pratique no navegador</h3><p>Execute código, revise a solução e use os desafios para montar seu portfólio.</p></li>
   <li class="renew-card"><span class="renew-step" aria-hidden="true">03</span><h3>Acompanhe seu avanço</h3><p>Veja as unidades concluídas e volte ao ponto em que parou.</p></li>
  </ol>
 </section>
 <section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="trilhas-title">
  <div class="renew-heading"><p class="eyebrow">RADARCODE · GUIAS, AULAS E PROJETOS</p><h2 id="trilhas-title">Trilhas de cursos</h2><p>Da primeira linha de código a aplicações com modelos de linguagem e agentes.</p></div>
  <div class="renew-grid">
   <article class="renew-card"><h3>Lógica e Python</h3><p>Variáveis, decisões, dados e projetos. Pratique com o terminal do RadarCode.</p><a href="#modulo-1">Explorar Python</a></article>
   <article class="renew-card"><h3>Engenharia e automação</h3><p>Aprenda a projetar fluxos, trabalhar com APIs e entregar aplicações mais confiáveis.</p><a href="#cursos">Ver o currículo</a></article>
   <article class="renew-card"><h3>IA, LLMs e agentes</h3><p>Conecte modelos e dados, compare respostas e decida quando pedir revisão humana.</p><a href="#${architectureRoute}">Abrir a trilha de IA</a></article>
  </div>
 </section>`;
}
function homeServicesMarkup() {
 return `<section class="renew-section" lang="pt-BR" dir="ltr" aria-labelledby="ferramentas-title">
  <div class="renew-heading"><p class="eyebrow">FERRAMENTAS DA ACADEMY</p><h2 id="ferramentas-title">Aprenda, pratique e acompanhe</h2></div>
  <div class="renew-grid">
   <article class="renew-card"><h3>Laboratório Python no navegador</h3><p>Escreva e execute Python sem instalar programas. A primeira execução precisa de internet.</p><a href="#python-01">Abrir a primeira aula</a></article>
   <article class="renew-card"><h3>Progresso e conquistas</h3><p>As suas unidades concluídas aparecem no progresso. Você pode entrar na conta para sincronizar quando o serviço estiver configurado.</p><a href="#progresso">Ver meu progresso</a></article>
   <article class="renew-card"><h3>Certificados de curso livre</h3><p>Gere o comprovante local ao concluir as unidades. Um certificado assinado pela equipe tem um link próprio para conferência pública.</p><a href="./verificar.html">Verificar certificado assinado</a></article>
  </div>
 </section>
 <section class="renew-section renew-support" lang="pt-BR" dir="ltr" aria-labelledby="apoio-home-title">
  <div><p class="eyebrow">OPCIONAL</p><h2 id="apoio-home-title">Apoie via Pix</h2><p>Quem quiser pode contribuir. Quem não contribuir tem o mesmo acesso a aulas e exercícios.</p></div><a class="button" href="#apoio">Abrir a página de apoio</a>
 </section>
 <section class="renew-section renew-faq" lang="pt-BR" dir="ltr" aria-labelledby="faq-home-title">
  <div class="renew-heading"><h2 id="faq-home-title">Perguntas frequentes</h2></div>
  <details><summary>Preciso pagar ou criar conta?</summary><p>Não. As aulas são gratuitas e você pode começar sem conta. O login é opcional para sincronização.</p></details>
  <details><summary>Preciso instalar Python?</summary><p>Não. O laboratório roda no navegador. A primeira execução precisa de internet para carregar o ambiente.</p></details>
  <details><summary>O comprovante é um diploma ou um certificado assinado?</summary><p>Não. Curso livre; não equivale a diploma reconhecido pelo MEC. O comprovante imprimível não tem assinatura; a verificação pública só funciona com o link de um certificado assinado pela equipe.</p></details>
 </section>`;
}
function courseOverview(track){
 const finished=track.units.filter(item=>done.includes(item.id)).length;
 const guide=track.number===8
  ? '<a class="text-button" href="./GUIA-AUTOMACAO.md" download>Baixar oficina de automação e IA local</a>'
  : [9,10].includes(track.number)
   ? '<a class="text-button" href="./GUIA-ENGENHARIA-WEB.md" download>Baixar oficina de engenharia web</a>'
   : '';
 return `<a class="back-link" href="#cursos">← Catálogo de cursos</a><p class="eyebrow">MÓDULO ${String(track.number).padStart(2,'0')} · ${track.hours} HORAS PLANEJADAS</p><h1>${esc(track.title)}</h1><p class="lesson-lead">${esc(track.summary)}</p><p class="muted">${finished} de ${track.units.length} unidades concluídas · ${track.units.filter(item=>item.requiredProject).length} projeto obrigatório</p><ul class="outcome-list">${track.outcomes.map(item=>`<li>${esc(item)}</li>`).join('')}</ul><section class="lesson-group"><h2>Unidades do curso</h2><ul class="lesson-list">${track.units.map((item,index)=>lessonLink({...item,unitNumber:index+1,moduleNumber:track.number},index)).join('')}</ul></section>${readingMarkup(track.reading)}<p><a class="button" href="#${track.units.find(item=>!done.includes(item.id))?.id||track.units[0].id}">${finished===track.units.length?'Revisar curso':'Continuar curso →'}</a> ${guide}</p>`;
}
function savedPractice(id){
 const state=read(practiceKey(id),{});
 return state&&typeof state==='object'&&!Array.isArray(state)?state:{};
}
function persistPractice(id,state){
 const snapshot={...state,updated_at:new Date().toISOString()};
 try{localStorage.setItem(practiceKey(id),JSON.stringify(snapshot))}catch{}
 window.dispatchEvent(new CustomEvent('bravacode:local-progress-changed',{detail:{practice:true,lessonId:id}}));
}
function sequenceMarkup(lab,order){
 return `<ol id="practice-sequence-list" class="practice-sequence">${order.map((step,index)=>`<li data-step="${esc(step)}"><span>${esc(step)}</span><span class="sequence-controls"><button type="button" class="quiet-button" data-move="up" data-index="${index}" aria-label="Mover etapa ${index+1} para cima" ${index===0?'disabled':''}>↑</button><button type="button" class="quiet-button" data-move="down" data-index="${index}" aria-label="Mover etapa ${index+1} para baixo" ${index===order.length-1?'disabled':''}>↓</button></span></li>`).join('')}</ol>`;
}
function practiceWorkbenchMarkup(lesson){
 const lab=lesson.lab,state=savedPractice(lesson.id);
 if(!lab)return '<p class="notice">Esta unidade ainda não tem laboratório configurado.</p>';
 let body='';
 if(lab.type==='scenario')body=lab.cases.map((item,index)=>`<fieldset class="practice-case"><legend>Etapa ${index+1}</legend><p>${esc(item.prompt)}</p>${item.options.map((option,choice)=>`<label class="quiz-option"><input type="radio" name="practice-answer-${index}" value="${choice}" ${state.answers?.[index]!=null&&Number(state.answers[index])===choice?'checked':''}><span>${esc(option)}</span></label>`).join('')}<p id="practice-feedback-${index}" class="practice-feedback" aria-live="polite"></p></fieldset>`).join('');
 else if(lab.type==='worksheet'){
  body=lab.fields.map((field,index)=>{
   const guide=field.jsonKeys.length?'Use categoria e justificativa como textos e prioridade como inteiro de 1 a 5.':field.placeholder;
   return `<div class="practice-field"><label for="practice-field-${field.id}">${index+1}. ${esc(field.label)}</label><p class="small-note" id="guide-${field.id}">${esc(guide)}</p><textarea id="practice-field-${field.id}" name="${field.id}" aria-describedby="guide-${field.id}" rows="3" placeholder="${field.jsonKeys.length?esc(field.placeholder):'Escreva sua resposta'}">${esc(state.values?.[field.id]||'')}</textarea><p id="practice-feedback-${index}" class="practice-feedback" aria-live="polite"></p></div>`;
  }).join('');
  const decisions=[lab.review,...(lab.trials??[])];
  body+=decisions.map((item,index)=>{
   const name=index===0?'review':'trial-'+(index-1);
   const selected=index===0?state.review:state.trials?.[index-1];
   return `<fieldset class="practice-case"><legend>${decisions.length>1?'Teste de aceitação '+(index+1):'Aplique sua decisão'}</legend><p>${esc(item.prompt)}</p>${item.options.map((option,choice)=>`<label class="quiz-option"><input type="radio" name="${name}" value="${choice}" ${String(selected)===String(choice)?'checked':''}><span>${esc(option)}</span></label>`).join('')}<p id="practice-feedback-${lab.fields.length+index}" class="practice-feedback" aria-live="polite"></p></fieldset>`;
  }).join('');
 }
 else if(lab.type==='sequence'){
  const order=Array.isArray(state.order)&&new Set(state.order).size===lab.steps.length&&state.order.length===lab.steps.length&&state.order.every(step=>lab.steps.includes(step))?state.order:lab.steps;
  body=sequenceMarkup(lab,order)+'<p id="practice-feedback-0" class="practice-feedback" aria-live="polite"></p>';
 }
 else if(lab.type==='calculator')body=lab.fields.map((field,index)=>`<div class="practice-field"><label for="practice-field-${field.id}">${index+1}. ${esc(field.label)}</label>${field.options?.length?`<select id="practice-field-${field.id}" name="${esc(field.id)}"><option value="">Escolha uma resposta</option>${field.options.map((option,choice)=>`<option value="${choice}" ${String(state.answers?.[field.id])===String(choice)?'selected':''}>${esc(option)}</option>`).join('')}</select>`:`<input id="practice-field-${field.id}" name="${esc(field.id)}" type="text" value="${esc(state.answers?.[field.id]??'')}" inputmode="decimal">`}<p id="practice-feedback-${index}" class="practice-feedback" aria-live="polite"></p></div>`).join('');
 return `<section class="practice-workbench" id="practice-workbench"><div class="practice-workbench-head"><div><p class="eyebrow">LABORATÓRIO DA UNIDADE</p><h2>${esc(lab.title)}</h2></div><span class="runtime-badge">Prática interativa</span></div><p>${esc(lab.context)}</p><form id="course-practice-form" data-type="${lab.type}">${body}<div class="practice-toolbar"><button id="check-practice" type="submit">Verificar minha prática</button><button id="reset-practice" type="button" class="secondary">Limpar e recomeçar</button></div></form><p id="practice-result" class="status-line" role="status" aria-live="polite">${state.updated_at&&!state.cleared?'Rascunho desta prática salvo neste dispositivo.':''}</p><p class="small-note">${lab.type==='worksheet'?'Você revisa o sentido do que escreveu. A correção automática confere o preenchimento e suas decisões nos casos apresentados.':'Use o retorno de cada etapa para ajustar sua resposta.'}</p></section>`;
}
function attachPracticeWorkbench(lesson){
 const lab=lesson.lab,form=document.querySelector('#course-practice-form');
 if(!lab||!form)return;
 const collect=()=>{
  if(lab.type==='scenario')return {answers:lab.cases.map((_,index)=>form.querySelector(`[name="practice-answer-${index}"]:checked`)?.value??null)};
  if(lab.type==='worksheet')return {review:form.querySelector('[name=review]:checked')?.value??null,trials:(lab.trials??[]).map((_,i)=>form.querySelector('[name=trial-'+i+']:checked')?.value??null),values:Object.fromEntries(lab.fields.map(field=>[field.id,form.elements[field.id]?.value||'']))};
  if(lab.type==='calculator')return {answers:Object.fromEntries(lab.fields.map(field=>[field.id,form.elements[field.id]?.value??'']))};
  return {order:[...form.querySelectorAll('#practice-sequence-list li')].map(item=>item.dataset.step)};
 };
 const persist=()=>persistPractice(lesson.id,collect());
 const changed=()=>{
  activityPassed=false;
  for(const item of form.querySelectorAll('.practice-feedback')) item.textContent='';
  document.querySelector('#practice-result').textContent='Rascunho alterado. Verifique a nova resposta.';
  persist();completeCourseUnit(lesson);
 };
 form.addEventListener('input',changed);
 form.addEventListener('click',event=>{
  const button=event.target.closest('[data-move]');if(!button)return;
  const order=collect().order,index=Number(button.dataset.index),other=button.dataset.move==='up'?index-1:index+1;
  if(other<0||other>=order.length)return;
  [order[index],order[other]]=[order[other],order[index]];form.querySelector('#practice-sequence-list').outerHTML=sequenceMarkup(lab,order);changed();
 });
 document.querySelector('#reset-practice').addEventListener('click',()=>{persistPractice(lesson.id,{cleared:true});activityPassed=false;renderCourseLesson(lesson)});
 form.addEventListener('submit',event=>{
  event.preventDefault();persist();
   const evaluation=evaluatePractice(lab,collect());
   evaluation.results.forEach((item,index)=>{const feedback=document.querySelector('#practice-feedback-'+index);if(feedback){feedback.className='practice-feedback '+(item.passed?'passed-text':'failed-text');feedback.textContent=item.feedback}});
   activityPassed=evaluation.passed;
   const result=document.querySelector('#practice-result');result.textContent=activityPassed?(lab.type==='worksheet'?'Entrega registrada e decisão correta. ':'Prática aprovada. ')+evaluation.results.filter(item=>item.passed).length+'/'+evaluation.results.length+' verificações atendidas.':evaluation.results.filter(item=>item.passed).length+'/'+evaluation.results.length+' etapas aprovadas. Use o feedback e tente novamente.';
   persist();completeCourseUnit(lesson);
 });
}
function celebrateCompletion(lesson,kind='Unidade'){
 const existing=document.querySelector('.celebration-burst');if(existing)existing.remove();
 const burst=document.createElement('div');burst.className='celebration-burst';burst.setAttribute('aria-hidden','true');
 const reduced=Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
 if(!reduced){const colors=['#f2a8b8','#f4c95d','#6eb8ff','#ff7d93','#bb91ff'];for(let i=0;i<42;i++){const particle=document.createElement('i');particle.style.setProperty('--particle-x',Math.round((Math.random()-.5)*100)+'vw');particle.style.setProperty('--particle-delay',(Math.random()*.45)+'s');particle.style.setProperty('--particle-color',colors[i%colors.length]);particle.style.setProperty('--particle-rotate',Math.round(Math.random()*720-360)+'deg');burst.append(particle)}}
 const message=document.createElement('div');message.className='celebration-message';message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 message.innerHTML=`<span class="celebration-spark" aria-hidden="true">✦</span><div><strong>Mandou bem!</strong><p>${esc(kind)} concluída · ${lesson.hours||1}h do percurso registradas.</p></div><button type="button" class="quiet-button" aria-label="Fechar mensagem de comemoração">Fechar</button>`;
 const close=()=>{burst.remove();message.remove()};message.querySelector('button').addEventListener('click',close);document.body.append(burst,message);window.setTimeout(close,reduced?3200:5000);
}
function unitAnswerHelpMarkup(lesson){
 const reference=buildUnitAnswerReference(lesson);
 const rows=Math.max(8,Math.min(24,reference.split('\n').length));
 return `<section class="unit-answer-help"><details><summary>Ajuda: gabarito e exemplos de referência</summary><p>As respostas abertas são exemplos; outras respostas justificadas também podem ser válidas. Copie e cole no seu material quando precisar comparar.</p><label class="sr-only" for="unit-answer-reference">Gabarito e exemplos de referência</label><textarea id="unit-answer-reference" rows="${rows}" readonly spellcheck="false">${esc(reference)}</textarea><button id="copy-unit-answer" type="button" class="secondary">Copiar gabarito</button><p id="unit-answer-status" class="status-line" role="status" aria-live="polite"></p></details></section>`;
}
function completeCourseUnit(lesson){
 const checked=[...document.querySelectorAll('.project-criterion')].every(input=>input.checked);
 const ready=activityPassed&&quizPassed&&(!lesson.requiredProject||checked),status=document.querySelector('#course-unit-status'),nextButton=document.querySelector('#next-course-unit');
 if(ready&&!done.includes(lesson.id)){done.push(lesson.id);save('bravacode.progress',done);if(status)status.textContent='Unidade concluída e progresso salvo neste navegador.';celebrateCompletion(lesson,'Unidade')}
 if(!done.includes(lesson.id)&&status){const missing=[];if(!activityPassed)missing.push('verifique a prática');if(!quizPassed)missing.push('aprove o questionário');if(lesson.requiredProject&&!checked)missing.push('confirme os critérios do projeto');status.textContent=missing.length?'Para avançar, '+missing.join(', e ')+'.':''}
 if(nextButton){nextButton.setAttribute('aria-disabled',done.includes(lesson.id)?'false':'true');nextButton.tabIndex=done.includes(lesson.id)?0:-1;nextButton.classList.toggle('is-disabled',!done.includes(lesson.id))}
}
function renderCourseLesson(lesson){
 activeLesson=lesson.id;hintsShown=0;quizPassed=false;activityPassed=false;
 const track=courseTracks.find(item=>item.number===lesson.moduleNumber),next=track.units[lesson.unitNumber]||null;
 const nextHref=next?'#'+next.id:lesson.moduleNumber<12?'#modulo-'+(lesson.moduleNumber+1):'#cursos';
 const nextLabel=next?'Próxima unidade →':lesson.moduleNumber<12?'Próximo curso →':'Voltar ao catálogo →';
 const criteria=lesson.requiredProject?`<section class="project-checklist"><h2>Critérios de entrega</h2><p>Marque cada item após conferir sua entrega.</p>${lesson.criteria.map((item,index)=>`<label class="quiz-option"><input class="project-criterion" type="checkbox" value="${index}"><span>${esc(item)}</span></label>`).join('')}</section>`:'';
  main.innerHTML=`<div class="lesson-topline"><a class="back-link" href="#modulo-${track.number}">← ${esc(track.title)}</a><span>${done.includes(lesson.id)?'✓ Concluída':esc(lesson.kind)}</span></div><article class="course-lesson"><p class="eyebrow">MÓDULO ${String(track.number).padStart(2,'0')} · UNIDADE ${String(lesson.unitNumber).padStart(2,'0')} DE ${lesson.unitCount} · ${lesson.hours}H</p><h1>${esc(lesson.title)}</h1><p class="lesson-lead">${esc(lesson.intro)}</p><div class="course-content">${lesson.sections.map(([heading,text])=>`<section class="lesson-section"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}${lesson.example?`<pre class="course-example"><code>${esc(lesson.example)}</code></pre>`:''}</div><section class="practice-block"><p class="eyebrow">ATIVIDADE</p><h2>Aplicação no seu projeto</h2><p>${esc(lesson.practice)}</p></section>${practiceWorkbenchMarkup(lesson)}${criteria}<section class="hint-block"><h2>Dicas progressivas</h2><div id="course-hint-content"><p class="muted">As dicas aparecem uma por vez, quando você pedir.</p></div><button id="course-hint-next" type="button" class="quiet-button">Mostrar dica</button></section><section class="quiz-block"><p class="eyebrow">AVALIAÇÃO</p><h2>Confira o que aprendeu</h2><p class="muted">Responda às questões e leia o feedback individual.</p><form id="course-quiz">${lesson.questions.map((item,index)=>`<fieldset><legend>${index+1}. ${esc(item.q)}</legend>${item.o.map((option,choice)=>`<label class="quiz-option"><input type="radio" name="cq${index}" value="${choice}" required><span>${esc(option)}</span></label>`).join('')}<p id="course-feedback-${index}" class="question-feedback" aria-live="polite"></p></fieldset>`).join('')}<button type="submit">Corrigir avaliação</button></form><p id="course-quiz-result" role="status" aria-live="polite"></p></section><p id="course-unit-status" class="status-line" role="status" aria-live="polite">${done.includes(lesson.id)?'Esta unidade já está concluída.':''}</p><div class="next-lesson"><span>Unidade ${lesson.unitNumber} de ${lesson.unitCount} · ${lesson.hours}h planejadas</span><a id="next-course-unit" class="button ${done.includes(lesson.id)?'':'is-disabled'}" href="${nextHref}" aria-disabled="${done.includes(lesson.id)?'false':'true'}" tabindex="${done.includes(lesson.id)?'0':'-1'}">${nextLabel}</a></div></article>`;
  document.querySelector('.quiz-block').insertAdjacentHTML('afterend',unitAnswerHelpMarkup(lesson));
  if (isArchitectureLesson(lesson.id)) {
    main.querySelector('.lesson-topline').insertAdjacentHTML('afterend', `<a class="back-link" href="#${architectureRoute}">Ver trilha de Arquitetura de Software com IA</a>`);
  }
  attachPracticeWorkbench(lesson);
 completeCourseUnit(lesson);
  document.querySelector('#copy-unit-answer').addEventListener('click',async()=>{
   const area=document.querySelector('#unit-answer-reference'),status=document.querySelector('#unit-answer-status');
   try{
    if(typeof navigator.clipboard?.writeText!=='function')throw new Error('Clipboard API indisponível.');
    await navigator.clipboard.writeText(area.value);
    status.textContent='Gabarito copiado. Cole-o onde precisar com Ctrl+V.';
   }catch{
    area.focus();area.select();
    status.textContent='Não foi possível copiar automaticamente. O gabarito foi selecionado; use Ctrl+C para copiar e Ctrl+V para colar.';
   }
  });
 document.querySelector('#course-hint-next').addEventListener('click',()=>{if(hintsShown>=lesson.hints.length)hintsShown=0;hintsShown++;document.querySelector('#course-hint-content').innerHTML=lesson.hints.slice(0,hintsShown).map((hint,index)=>`<p class="hint-item"><strong>Dica ${index+1}:</strong> ${esc(hint)}</p>`).join('');document.querySelector('#course-hint-next').textContent=hintsShown===lesson.hints.length?'Recomeçar dicas':'Mostrar próxima dica'});
 document.querySelectorAll('.project-criterion').forEach(input=>input.addEventListener('change',()=>completeCourseUnit(lesson)));
 document.querySelector('#course-quiz').addEventListener('change',()=>{quizPassed=false;document.querySelector('#course-quiz-result').textContent='Respostas alteradas. Corrija a avaliação novamente.';completeCourseUnit(lesson)});
 document.querySelector('#course-quiz').addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget),answers=lesson.questions.map((_,index)=>Number(form.get('cq'+index)??-1)),correct=lesson.questions.reduce((total,item,index)=>total+(answers[index]===item.a?1:0),0);lesson.questions.forEach((item,index)=>{const ok=answers[index]===item.a,feedback=document.querySelector('#course-feedback-'+index);feedback.className='question-feedback '+(ok?'passed-text':'failed-text');feedback.textContent=(ok?'Correto. ':'Incorreto. ')+item.why});quizPassed=correct===lesson.questions.length;const result=document.querySelector('#course-quiz-result');result.textContent=quizPassed?'Avaliação aprovada. '+correct+'/'+lesson.questions.length+' corretas.':'Você acertou '+correct+'/'+lesson.questions.length+'. Revise o feedback e tente novamente.';completeCourseUnit(lesson)});
 document.querySelector('#next-course-unit').addEventListener('click',event=>{if(!done.includes(lesson.id)){event.preventDefault();completeCourseUnit(lesson)}});
}
function moduleLessons(){
 return `<a class="back-link" href="#cursos">← Catálogo</a><p class="eyebrow">MÓDULO 01 · 40 HORAS</p><h1>Python para Engenharia de Software</h1><p>40 aulas com teoria, oficinas, laboratórios, revisões, cinco projetos obrigatórios e exame final.</p>${progressMarkup()}<p><a class="text-button" href="./GUIA-PYTHON.md" download>Baixar guia de revisão de Python</a></p>${pythonGroups()}`;
}
function updateNext(lesson){
 const button=document.querySelector('#next-lesson');if(!button)return;
 const ok=done.includes(lesson.id);button.setAttribute('aria-disabled',ok?'false':'true');button.tabIndex=ok?0:-1;button.classList.toggle('is-disabled',!ok);
}
function completeIfReady(lesson){
 if(!(verified&&quizPassed)&&!done.includes(lesson.id))return;
 if(!done.includes(lesson.id)){done.push(lesson.id);const saved=save('bravacode.progress',done);const result=document.querySelector('#quiz-result');if(result)result.textContent+=(saved?' Aula concluída e progresso salvo.':' Aula concluída nesta sessão; armazenamento indisponível.');celebrateCompletion(lesson,'Aula de Python')}
 updateNext(lesson);
}
function renderLesson(lesson){
 activeLesson=lesson.id;verified=false;quizPassed=false;hintsShown=0;
 const index=lessons.indexOf(lesson),next=lessons[index+1],[kindLabel]=lessonKinds[lesson.kind];
 const starter=getPythonStarter(lesson),criteria=buildPythonCriteria(lesson);
 const code=read(key(lesson.id,'code'),starter),inputs=read(key(lesson.id,'inputs'),lesson.inputs||'');
 const checks=criteria.map(item=>{
  const expected=typeof item.expected==='string'?item.expected:item.expected===null?'None':typeof item.expected==='boolean'?(item.expected?'True':'False'):JSON.stringify(item.expected);
  return `<li class="check-row"><span class="check-icon" aria-hidden="true">○</span><div class="check-body"><strong>${esc(item.label)}</strong>${item.fixture?`<div>Dados <code>${esc(JSON.stringify(item.fixture.data))}</code></div>`:""}<div>Esperado <code>${esc(expected)}</code></div><p class="check-detail"></p></div><span class="check-state"></span></li>`;
 }).join('');
 main.innerHTML=`<div class="lesson-topline"><a class="back-link" href="#modulo-1">← Aulas de Python</a><span>${done.includes(lesson.id)?'✓ Concluída':esc(kindLabel)}</span></div><div class="lesson-layout"><article class="lesson-instructions">
 <p class="eyebrow">PYTHON · AULA ${String(index+1).padStart(2,'0')} DE 40 · 1H</p><h1>${esc(lesson.title)}</h1><p class="lesson-lead">${esc(lesson.intro)}</p><button id="jump-python" class="quiet-button python-workspace-link" type="button">Ir ao laboratório ↓</button>
 ${lesson.sections.map(([heading,text])=>`<section class="lesson-section"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}

 <section class="hint-block"><h2>Dicas progressivas</h2><div id="hint-content"><p class="muted">As dicas aparecem uma de cada vez.</p></div><button id="hint-next" type="button" class="quiet-button">Mostrar dica</button></section>
 <section class="quiz-block"><p class="eyebrow">AVALIAÇÃO</p><h2>Confira o que aprendeu</h2><p class="muted">${lesson.questions.length} questões com feedback individual.</p><form id="quiz-form">
 ${lesson.questions.map((q,qi)=>`<fieldset><legend>${qi+1}. ${esc(q.q)}</legend>${q.o.map((option,oi)=>`<label class="quiz-option"><input type="radio" name="q${qi}" value="${oi}" required><span>${esc(option)}</span></label>`).join('')}<p id="feedback-${qi}" class="question-feedback" aria-live="polite"></p></fieldset>`).join('')}
 <button type="submit">Corrigir avaliação</button></form><p id="quiz-result" role="status" aria-live="polite"></p></section></article>
 <aside class="workspace"><div class="workspace-head"><div><p class="eyebrow">LABORATÓRIO</p><h2 id="python-workspace-title" tabindex="-1">Python no navegador</h2></div><span class="runtime-badge">Pyodide 314.0.8</span></div>
 <section class="practice-block"><h2>Seu desafio</h2><p>${esc(lesson.practice)}</p><a href="#check-list" id="jump-tests">Ver os casos de teste ↓</a></section>
 <p class="workspace-description">Complete o código e clique em Verificar meu código. Use Executar para experimentar com suas próprias entradas.</p>
 ${code!==starter?'<p class="small-note">Seu rascunho foi recuperado. Se quiser começar pelo novo desafio, use Reiniciar código.</p>':''}
 <form id="python-lab"><div class="editor-label-row"><label for="python-code">Editor Python</label><button id="suggest-python" type="button" class="quiet-button" hidden>Autocompletar</button></div><p id="python-shortcuts" class="python-shortcuts">Ctrl+Enter executa · Ctrl+Shift+Enter verifica · Ctrl+Espaço sugere</p><div id="editor-host"><textarea id="python-code" aria-describedby="python-shortcuts" rows="18" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea></div>
 <details class="python-input-options" ${inputs || !globalThis.crossOriginIsolated ? "open" : ""}><summary>Respostas preparadas para input()</summary><label for="python-inputs">Uma resposta por linha</label><textarea id="python-inputs" rows="3" spellcheck="false" aria-describedby="python-input-help">${esc(inputs)}</textarea><p id="python-input-help" class="small-note">${globalThis.crossOriginIsolated ? "As respostas acima são usadas primeiro. Apague-as para responder no terminal durante a execução." : "Neste endereço, o programa lê as respostas já preenchidas antes de executar."}</p></details>
 <div class="lab-toolbar"><button id="run-python" type="submit">▶ Executar</button><button id="verify-python" type="button" class="secondary">Verificar meu código</button><button id="download-python" type="button" class="quiet-button">Baixar .py</button><button id="reset-code" type="button" class="secondary">Reiniciar código</button><button id="stop-python" type="button" class="secondary" hidden>Interromper</button><button id="restart-python" type="button" class="quiet-button">Reiniciar ambiente</button></div></form>
 <p id="python-status" class="runtime-status" role="status" aria-live="polite">Pyodide será carregado sob demanda. É necessária conexão à internet na primeira execução.</p>
 <div class="output-header"><h3>Terminal</h3><button id="clear-output" type="button" class="quiet-button">Limpar</button></div><pre id="python-output" class="terminal-output" role="log" aria-label="Saída de Python" tabindex="0">Saída e erros aparecerão aqui.</pre>
 <form id="terminal-input-form" class="terminal-input-form" hidden><label for="terminal-input">Resposta para o programa</label><div><input id="terminal-input" autocomplete="off" maxlength="4096"><button type="submit">Enviar</button><button type="button" id="terminal-input-eof" class="secondary">Encerrar entrada</button></div></form>
 <section class="verification-panel"><h3>Casos de teste</h3><p class="muted">Cada caso usa suas próprias entradas. Compare o resultado esperado com o do seu programa.</p><ul id="check-list" tabindex="-1" class="check-list">${checks}</ul><p id="check-result" class="status-line" role="status" aria-live="polite"></p><details class="python-answer-help"><summary>Ajuda: ver resposta de referência</summary><p>Use esta solução como apoio depois de tentar resolver o exercício. Para colar, copie o código e pressione Ctrl+V no editor Python.</p><label class="sr-only" for="python-answer-code">Código completo de referência</label><textarea id="python-answer-code" rows="${Math.max(4,Math.min(20,lesson.code.split('\n').length))}" readonly spellcheck="false">${esc(lesson.code)}</textarea><button id="copy-python-answer" type="button" class="secondary">Copiar resposta</button><p id="python-answer-status" class="status-line" role="status" aria-live="polite"></p></details></section>
 <p class="small-note">Arquivos ficam no ambiente de execução do navegador. Use dados fictícios nos exercícios.</p><div class="next-lesson"><span>${next?'Próxima: '+esc(next.title):'Fim da trilha'}</span><a id="next-lesson" class="button ${done.includes(lesson.id)?'':'is-disabled'}" href="#${next?next.id:'progresso'}" aria-disabled="${done.includes(lesson.id)?'false':'true'}">${next?'Avançar →':'Ver progresso e certificado →'}</a></div></aside></div>`;

 pythonLab=attachPythonLab(main,{
  criteria,starter,solution:lesson.code,initialInputs:lesson.inputs||'',theme,filename:lesson.id+'.py',
  saveDraft:(field,value)=>save(key(lesson.id,field),value),
  onVerified(value){verified=value;if(value)completeIfReady(lesson);updateNext(lesson)},
 });
 document.querySelector('#jump-tests').addEventListener('click',event=>{event.preventDefault();document.querySelector('#check-list').focus()});
 document.querySelector('#jump-python')?.addEventListener('click',()=>{const title=document.querySelector('#python-workspace-title');title.focus({preventScroll:true});title.scrollIntoView({block:'start'});});
 document.querySelector('#hint-next').addEventListener('click',()=>{if(hintsShown>=lesson.hints.length){hintsShown=0}hintsShown++;document.querySelector('#hint-content').innerHTML=lesson.hints.slice(0,hintsShown).map((hint,i)=>`<p class="hint-item"><strong>Dica ${i+1}:</strong> ${esc(hint)}</p>`).join('');document.querySelector('#hint-next').textContent=hintsShown===lesson.hints.length?'Recomeçar dicas':'Mostrar próxima dica'});
 document.querySelector('#quiz-form').addEventListener('change',()=>{quizPassed=false;document.querySelector('#quiz-result').textContent='Respostas alteradas. Corrija a avaliação novamente.'});
 document.querySelector('#quiz-form').addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget),answers=lesson.questions.map((_,i)=>Number(form.get('q'+i)??-1)),correct=score(lesson.questions,answers);lesson.questions.forEach((q,i)=>{const ok=answers[i]===q.a,p=document.querySelector('#feedback-'+i);p.className='question-feedback '+(ok?'passed-text':'failed-text');p.textContent=(ok?'Correto. ':'Incorreto. ')+q.why});quizPassed=correct===lesson.questions.length;const result=document.querySelector('#quiz-result');if(!quizPassed)result.textContent=correct+'/'+lesson.questions.length+' corretas. Revise o feedback e tente novamente.';else if(!verified&&!done.includes(lesson.id))result.textContent='Avaliação aprovada. Verifique seu código para concluir.';else{result.textContent=correct+'/'+lesson.questions.length+' corretas. Avaliação aprovada.';completeIfReady(lesson)}});
 const nextButton=document.querySelector('#next-lesson');
 nextButton?.addEventListener('click',event=>{
  if(done.includes(lesson.id))return;
  event.preventDefault();
  document.querySelector('#python-status').textContent='Conclua a prática e a avaliação antes de avançar.';
 });
 updateNext(lesson);
}
function searchMarkup(term){
 const t=term.trim().toLocaleLowerCase('pt-BR'),items=allLessons.map((lesson,index)=>({lesson,index})).filter(({lesson})=>(lesson.title+' '+lesson.intro+' '+lesson.practice).toLocaleLowerCase('pt-BR').includes(t));
 const courseCards = findOpenCourses(t).map(openCourseMarkup).join('') + aprendaMaisMarkup(findAprendaMaisCourses(t)) + escolaVirtualMarkup(findEscolaVirtualCourses(t));
 const showPath = (architectureTitle + ' trilha de arquitetura de IA LLMs RAG MCP agentes de IA matrícula').toLocaleLowerCase('pt-BR').includes(t);
 const workshopLink = matchesWorkshopSearch(t) ? `<p>Oficinas · <a href="#${workshopRoute}">${workshopTitle}</a></p>` : '';
 const pathLink = showPath ? `<p>Trilha de estudo · <a href="#${architectureRoute}">${architectureTitle}</a></p>` : '';
 return `<section class="search-results"><p class="eyebrow">BUSCA NO CURRÍCULO</p><h1>${t?'Resultados para “'+esc(term)+'”':'Explore todo o currículo'}</h1>${workshopLink}${pathLink}${courseCards}${items.length || !courseCards ? `<p>${items.length} ${items.length===1?'unidade encontrada':'unidades encontradas'}.</p>` : ''}${items.length?`<ul class="lesson-list search-list">${items.map(x=>lessonLink(x.lesson,x.index)).join('')}</ul>`:workshopLink || pathLink || courseCards ? '' : '<p>Nenhuma unidade corresponde à busca.</p>'}</section>`;
}
function renderProgress(){
 const items=allLessons.filter(x=>done.includes(x.id));
 const certificates=certificateCourses.map(item=>{const completed=completedUnitCount(item.lessonIds,done),eligible=isCertificateEligible(item.lessonIds,done);const title=item.id==='full-program'?tr('certificateFullProgram'):item.title;return `<li class="certificate-item"><div><strong lang="pt-BR">${esc(title)}</strong><span>${esc(tr('certificateProgress').replace('{done}',String(completed)).replace('{total}',String(item.lessonIds.length)))} · ${item.hours}h</span></div><span class="certificate-lock">${eligible?'✓':esc(tr('certificateLocked'))}</span><button type="button" class="secondary certificate-generate" data-certificate="${esc(item.id)}" ${eligible?'':'disabled'}>${esc(tr('certificateGenerate'))}</button></li>`}).join('');
 main.innerHTML=`<section class="progress-page"><p class="eyebrow">APRENDIZAGEM</p><h1>Meu progresso</h1>${progressMarkup()}<section class="panel-simple certificates-panel"><h2>${esc(tr('certificatesHeading'))}</h2><label class="certificate-name" for="certificate-name">${esc(tr('certificateName'))}<input id="certificate-name" type="text" maxlength="120" autocomplete="name" placeholder="${esc(tr('certificatePlaceholder'))}"></label><p id="certificate-name-status" class="status-line" role="status" aria-live="polite"></p><ul class="certificate-list">${certificates}</ul><p class="small-note">${esc(tr('certificateDisclaimer'))}</p><p><a href="./verificar.html">Verificar um certificado assinado</a>. O comprovante local não recebe assinatura automática.</p></section><section class="panel-simple"><h2>Unidades concluídas</h2>${items.length?`<ul class="lesson-list">${items.map((x,index)=>lessonLink(x,index)).join('')}</ul>`:'<p>Ainda não há unidades concluídas. Comece por Python ou escolha outro curso no catálogo.</p>'}<a class="button" href="#modulo-1">Continuar estudando</a></section><p class="small-note">Abra o menu Perfil para entrar ou sincronizar. Enquanto a sincronização estiver indisponível, o progresso fica neste navegador e pode ser perdido se os dados locais forem removidos.</p></section>`;
 const nameInput=document.querySelector('#certificate-name'),status=document.querySelector('#certificate-name-status');
 document.querySelectorAll('[data-certificate]:not(:disabled)').forEach(button=>button.addEventListener('click',()=>{const name=nameInput.value.trim();if(!name){status.textContent=tr('certificateNeedName');nameInput.focus();return}certificateCandidateName=name;location.hash='certificado-'+button.dataset.certificate}));
}
function renderCertificate(id){
 const course=certificateCourses.find(item=>item.id===id);
 if(!course||!isCertificateEligible(course.lessonIds,done)){main.innerHTML=`<section class="certificate-error"><h1>${esc(tr('certificateTitle'))}</h1><p>${esc(tr('certificateLocked'))}</p><a class="button" href="#progresso">${esc(tr('certificateBack'))}</a></section>`;return}
 if(!certificateCandidateName){main.innerHTML=`<section class="certificate-error"><h1>${esc(tr('certificateTitle'))}</h1><p>${esc(tr('certificateNeedName'))}</p><a class="button" href="#progresso">${esc(tr('certificateBack'))}</a></section>`;return}
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(new Date()),title=course.id==='full-program'?tr('certificateFullProgram'):course.title;document.title=tr('certificateTitle')+' | RadarCode';
 main.innerHTML=`<article class="certificate-print localized-home" lang="${locale}" dir="${directionForLocale(locale)}"><p class="certificate-brand">&lt;/&gt; RadarCode</p><p class="eyebrow">${esc(tr('certificateTitle'))}</p><h1>${esc(tr('certificateIntro'))}</h1><p class="certificate-recipient" lang="${locale}">${esc(certificateCandidateName)}</p><p>${esc(tr('certificateCompleted'))}</p><h2 lang="pt-BR" dir="ltr">${esc(title)}</h2><p class="certificate-hours">${esc(tr('certificateHours').replace('{hours}',String(course.hours)))}</p><p class="certificate-congrats">${esc(tr('certificateCongrats'))}</p><p class="certificate-date">${esc(tr('certificateIssued').replace('{date}',date))}</p><div class="certificate-seal" aria-hidden="true"><span>★</span><small>BRAVACODE</small></div><p class="certificate-signature">RadarCode · Certificado de conclusão de curso livre</p><p class="certificate-disclaimer">${esc(tr('certificateDisclaimer'))}</p><div class="certificate-actions no-print"><button id="print-certificate" class="button" type="button">${esc(tr('certificatePrint'))}</button><a class="text-button" href="#progresso">${esc(tr('certificateBack'))}</a><a class="text-button" href="./verificar.html">Verificar certificado assinado</a></div></article>`;
 document.querySelector('#print-certificate').addEventListener('click',()=>window.print());
}
async function renderSupport(){
 const view=++supportView;
 main.innerHTML=`<section class="support-page"><h1>Apoie via Pix</h1><p role="status">Verificando a configuração do Pix.</p></section>`;
 const pix=await loadPixSettings();
 if(view!==supportView||location.hash!=='#apoio')return;
 const currency=(value)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
 const configured=Boolean(pix);
 main.innerHTML=`<section class="support-page"><p class="eyebrow">EDUCAÇÃO LIVRE</p><h1>Apoie via Pix</h1><p>Todo o conteúdo continua gratuito. O apoio é opcional, não é uma cobrança e não libera aulas, certificados ou qualquer benefício educacional.</p>${configured?`<section class="pix-panel"><p class="eyebrow">APOIO VOLUNTÁRIO VIA PIX</p><h2>Apoie no app do seu banco</h2>${renderPixQRCode(pix)}${pix.pixPayload?`<div class="pix-copy-block"><button id="copy-pix-payload" type="button"><span aria-hidden="true">📋</span> Copiar código Pix</button><p class="small-note">No mesmo celular, copie o código, abra seu banco e escolha <strong>Pix Copia e Cola</strong>. Escolha o valor e confirme apenas no aplicativo do banco.</p><details><summary>Mostrar código para copiar manualmente</summary><label for="pix-payload-text">Código Pix Copia e Cola</label><textarea id="pix-payload-text" rows="4" readonly>${esc(pix.pixPayload)}</textarea></details><p id="pix-payload-status" class="status-line" role="status" aria-live="polite"></p></div>`:''}<p>Os valores abaixo são sugestões. Você também pode contribuir com qualquer valor ou não contribuir.</p><fieldset class="pix-amount-options"><legend>Valor sugerido</legend><div class="pix-amount-choices">${pixSuggestedAmounts.map((amount)=>`<button type="button" class="secondary" data-pix-amount="${amount}" aria-pressed="false">${currency(amount)}</button>`).join('')}</div><div class="pix-custom-field"><label for="pix-custom-amount">Ou informe outro valor</label><div class="pix-input-wrap"><span aria-hidden="true">R$</span><input id="pix-custom-amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Qualquer valor"></div></div><p id="pix-amount-status" class="small-note" role="status" aria-live="polite">Se escolher um valor, informe-o manualmente no aplicativo do seu banco.</p></fieldset><div class="pix-recipient"><p><strong>Recebedor:</strong> ${esc(pix.recipient)}</p><p><strong>Chave Pix:</strong><code class="pix-key">${esc(pix.key)}</code></p><button id="copy-pix" type="button">Copiar chave Pix</button><p id="pix-status" class="status-line" role="status" aria-live="polite"></p></div><p class="small-note">Se preferir, copie a chave e conclua a transferência no aplicativo do seu banco. Antes de confirmar, confira se o recebedor é <strong>${esc(pix.recipient)}</strong> e digite o valor desejado.</p><p class="small-note">O apoio é enviado diretamente ao recebedor indicado. A destinação dos valores será informada quando houver arrecadação.</p></section>`:'<p class="notice">O Pix ainda não está configurado. Não há cobrança nem transferência disponível.</p>'}</section>`;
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
  inicio: ['Radar em Foco: cursos gratuitos, tecnologia e IA','Trilhas gratuitas, laboratório Python no navegador e notícias do Brasil e do mundo. Aprenda no seu ritmo no RadarCode.'],
  cursos: ['Trilhas de cursos','Explore as trilhas originais do RadarCode e cursos com certificado gratuito do Aprenda Mais e da Escola Virtual.Gov.'],
  progresso: ['Meu progresso e certificados','Acompanhe unidades concluídas e emita seu comprovante local de curso livre.'],
  apoio: ['Apoie via Pix','A contribuição é voluntária. O conteúdo continua gratuito, com ou sem apoio.'],
  buscar: ['Busca no currículo','Encontre aulas e oficinas originais do RadarCode.'],
};
function updatePageMeta(route,item,query){
 const clean = pageDetails[route] || pageDetails.inicio;
 const module=route.match(/^modulo-(\d+)$/);
 const title=item?.title || (module ? modules[Number(module[1])-1]?.[0] : null) ||
   (route.startsWith('certificado-') ? 'Comprovante de curso livre' : clean[0]);
 const description=item?.intro || item?.summary || (route==='buscar' && new URLSearchParams(query).has('q') ? 'Resultados da busca no currículo do RadarCode.' : clean[1]);
 document.title=route==='inicio' ? clean[0] : title+' · RadarCode';
 document.querySelector('meta[name="description"]')?.setAttribute('content', description);
 for (const selector of ['meta[property="og:title"]','meta[name="twitter:title"]']) document.querySelector(selector)?.setAttribute('content', document.title);
 for (const selector of ['meta[property="og:description"]','meta[name="twitter:description"]']) document.querySelector(selector)?.setAttribute('content', description);
}
function render(){
 supportView++;
 pythonLab?.dispose();pythonLab=undefined;activeLesson=null;
 if (location.hash.split('?')[0] === '#planos') history.replaceState(history.state, '', '#apoio');
 const [route,query='']=(location.hash.slice(1)||'inicio').split('?'),lesson=lessons.find(x=>x.id===route),courseLesson=courseById.get(route);
 updatePageMeta(route,lesson||courseLesson,query);
 const currentPage = lesson || courseLesson || route === architectureRoute || route === workshopRoute || route.startsWith('modulo-')
  ? 'cursos' : route === 'buscar' ? 'cursos' : route.startsWith('certificado-') ? 'progresso' : route;
 for (const link of document.querySelectorAll('.primary-nav [data-route]')) {
  if (link.hash === '#' + currentPage) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
 }
 if(lesson)renderLesson(lesson);
 else if(courseLesson)renderCourseLesson(courseLesson);
 else if(route==='cursos')main.innerHTML=catalogMarkup();
 else if(route===workshopRoute){
  main.innerHTML=workshopsMarkup(courseById,done);
  bindEditorialLab(main.querySelector('#editorial-form'));
  main.querySelector('#workshop-jump').addEventListener('click', () => main.querySelector('#editorial-title').focus());
 }
 else if(route===architectureRoute){
  main.innerHTML=architectureMarkup(courseById,done);
  bindArchitectureLab(main.querySelector('#architecture-form'));
 }
 else if(route==='modulo-1')main.innerHTML=moduleLessons();
 else if(/^modulo-\d+$/.test(route)){const track=courseTracks.find(item=>item.number===Number(route.slice(7)));main.innerHTML=track?courseOverview(track):catalogMarkup()}
 else if(route==='progresso')renderProgress();
  else if(route.startsWith('certificado-'))renderCertificate(route.slice('certificado-'.length));
 else if(route==='apoio')void renderSupport().then(()=>{if(location.hash==='#apoio'&&!main.querySelector('.language-notice'))addLocaleNotice()});
 else if(route==='buscar')main.innerHTML=searchMarkup(new URLSearchParams(query).get('q')||'');
 else {
  const cover = main.querySelector("#portal-front");
  if (cover) {
   // A home em React vive em #react-root: o render() vanilla não pode
   // removê-la, senão o painel React some no primeiro render() e a
   // hidratação é descartada junto. Mantém a raiz e a recoloca logo
   // depois do hero, na mesma posição do HTML estático.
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
 }
 const search = main.querySelector('.learning-search');
 if (search) search.addEventListener('submit', event => {
  event.preventDefault();
  const term = search.elements.q.value.trim();
  if (term) location.hash = 'buscar?' + new URLSearchParams({ q: term });
  else search.elements.q.focus();
 });
 if (main.querySelector('#catalog-toggle')) bindCatalogControls();
 addLocaleNotice();
}
window.addEventListener('hashchange',()=>{render();main.focus({preventScroll:true});window.scrollTo(0,0)});
window.addEventListener('bravacode:progress-restored',event=>{
 done=validProgress(event.detail.completed_lessons,allLessonIds);
 if(event.detail.workspaceChanged||!pythonLab){render();return}
 const draft=event.detail.lesson_drafts?.[activeLesson];
 if(draft)pythonLab.restore(draft);
 updateNext(lessons.find(lesson=>lesson.id===activeLesson));
});
render();


