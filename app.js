import { modules, lessons, lessonKinds } from './data.js?v=0.4.0-r6';
import { courseTracks, courseLessons, pythonReading } from './courses.js?v=0.4.0-hands-on2';
import { pix, pixSuggestedAmounts } from './config.js?v=0.4.0-pix1';
import { score, validProgress, evaluateOutput } from './logic.js?v=0.4.0-r6';
import { evaluatePractice } from './practice-logic.js?v=0.4.0-hands-on2';
import './account-manager.js?v=0.4.0-hands-on2';
import { supportedLocales, normalizeLocale, directionForLocale, translate } from './i18n.js?v=0.4.0-intl5';
import { buildCertificateCourses, completedUnitCount, isCertificateEligible } from './certificates.js?v=0.4.0-intl5';

const main=document.querySelector('#main'), esc=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let locale=normalizeLocale(read('bravacode.locale','pt-BR'));const tr=key=>translate(locale,key);
const allLessons=[...lessons,...courseLessons],allLessonIds=allLessons.map(x=>x.id),courseById=new Map(courseLessons.map(x=>[x.id,x])),certificateCourses=buildCertificateCourses(lessons,courseTracks);
const practiceKey=(id)=>'bravacode.course.'+id+'.practice';
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));const match=/^bravacode\.python\.(python-\d{2})\.(code|inputs)$/.exec(k);if(match)localStorage.setItem(key(match[1],'updatedAt'),JSON.stringify(new Date().toISOString()));if(k==='bravacode.progress'||match)window.dispatchEvent(new CustomEvent('bravacode:local-progress-changed',{detail:{urgent:k==='bravacode.progress'}}));return true}catch{return false}};
const key=(id,field)=>'bravacode.python.'+id+'.'+field;
let done=validProgress(read('bravacode.progress',[]),allLessonIds),theme=read('bravacode.theme','dark')==='light'?'light':'dark';
let worker=null,busy=false,sequence=0,activeRun=0,activeLesson=null,lessonKeyHandler=null,outputText='',lastOutput=null,runError=false,verified=false,quizPassed=false,activityPassed=false,hintsShown=0,editor=null,cmPromise=null,certificateCandidateName='';

const themeButton=document.querySelector('#theme');
function setTheme(){document.documentElement.dataset.theme=theme;themeButton.textContent=(theme==='dark'?'☀ ':'☾ ')+tr(theme==='dark'?'light':'dark');themeButton.setAttribute('aria-label',tr(theme==='dark'?'activateLight':'activateDark'));document.querySelector('meta[name=theme-color]')?.setAttribute('content',theme==='dark'?'#0b1420':'#f3f6f5');if(editor)editor.setOption('theme',theme==='dark'?'material-darker':'default')}
setTheme();
function applyStaticLocale(){document.documentElement.lang=locale;document.documentElement.dir=directionForLocale(locale);document.title='BravaCode Academy — '+tr('heroTop')+' '+tr('heroBottom');document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.dataset.i18n)});const search=document.querySelector('#site-search');search.placeholder=tr('search');search.setAttribute('aria-label',tr('search'));document.querySelector('.primary-nav').setAttribute('aria-label',[tr('courses'),tr('progress'),tr('support')].join(' / '));document.querySelector('#profile-menu summary')?.setAttribute('aria-label',tr('profile'));const profile=document.querySelector('#profile-label');if(profile)profile.textContent=tr('profile');const select=document.querySelector('#language');select.setAttribute('aria-label',tr('language'));select.innerHTML=supportedLocales.map(({code,name})=>`<option value="${esc(code)}">${esc(name)}</option>`).join('');select.value=locale;document.querySelector('#install-app').textContent=tr('install');const installStatusElement=document.querySelector('#install-status');if(installStatusElement&&!installStatusElement.hidden)installStatusElement.textContent=tr('installHelp');const description=document.querySelector('meta[name=description]');if(description)description.content=tr('metaDescription');document.querySelector('#main').lang='pt-BR';document.querySelector('#main').dir='ltr';setTheme()}
function addLocaleNotice(){if(locale==='pt-BR')return;const notice=document.createElement('aside');notice.className='language-notice';notice.lang=locale;notice.dir=directionForLocale(locale);notice.textContent=tr('notice');main.prepend(notice)}
const languageSelect=document.querySelector('#language');applyStaticLocale();languageSelect.addEventListener('change',()=>{locale=normalizeLocale(languageSelect.value);localStorage.setItem('bravacode.locale',JSON.stringify(locale));applyStaticLocale();render()});
let installPrompt=null;const installButton=document.querySelector('#install-app'),installStatus=document.querySelector('#install-status');if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)installButton.hidden=true;window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event});installButton.addEventListener('click',async()=>{installStatus.hidden=false;if(!installPrompt){installStatus.textContent=tr('installHelp');return}const prompt=installPrompt;installPrompt=null;await prompt.prompt();const choice=await prompt.userChoice;installStatus.textContent=choice.outcome==='accepted'?tr('installed'):tr('installHelp')});window.addEventListener('appinstalled',()=>{installButton.hidden=true;installStatus.hidden=false;installStatus.textContent=tr('installed')});
themeButton.addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';save('bravacode.theme',theme);setTheme()});

function progressMarkup(){
 const hours=done.reduce((sum,id)=>sum+(courseById.get(id)?.hours||0)+(lessons.some(x=>x.id===id)?1:0),0),pct=Math.round(hours/480*1000)/10;
 return `<section class="progress-panel"><div class="progress-copy"><div><p class="eyebrow">PROGRESSO DO CURSO</p><h2>Sua formação, no seu ritmo</h2></div><strong>${hours} / 480h</strong></div><progress value="${hours}" max="480" aria-label="Horas planejadas concluídas"></progress><p class="muted">${pct}% do percurso · ${lessons.filter(x=>done.includes(x.id)).length} de 40 aulas de Python · ${courseLessons.filter(x=>done.includes(x.id)).length} de ${courseLessons.length} unidades complementares</p><p class="small-note">A carga horária concluída é uma estimativa do currículo, não um cronômetro. Sem sincronização configurada, os dados ficam neste navegador; entre na conta BravaCode para continuar em outros dispositivos quando Firebase estiver ativo.</p></section>`;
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
function readingMarkup(reading){
 return `<section class="reading-list"><h2>Livros e leituras recomendadas</h2><ul>${reading.map(item=>`<li><a href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a> — ${esc(item.author)}<p class="muted">${esc(item.note)}</p></li>`).join('')}</ul></section>`;
}
function catalogMarkup(){
 const rows=modules.map(([title,hours,tag],i)=>{
  if(i===0)return `<details class="module-row python-module" id="modulo-1" open><summary><span class="module-index">01</span><span class="module-name"><strong>${esc(title)}</strong><small>${esc(tag)} · ${lessons.filter(x=>x.requiredProject).length} projetos obrigatórios · ${lessons.filter(x=>done.includes(x.id)).length}/40 aulas concluídas · laboratório</small></span><span class="module-hours">40h</span></summary><div class="module-content">${pythonGroups()}${readingMarkup(pythonReading)}<p class="future-note"><strong>Certificado imprimível: é liberado após concluir o curso na página Progresso; o documento não equivale a diploma reconhecido.</p></div></details>`;
  const track=courseTracks.find(item=>item.number===i+1),finished=track.units.filter(item=>done.includes(item.id)).length;
  return `<details class="module-row" id="modulo-${track.number}"><summary><span class="module-index">${String(i+1).padStart(2,'0')}</span><span class="module-name"><strong>${esc(title)}</strong><small>${esc(tag)} · ${track.units.length} unidades · ${finished}/${track.units.length} concluídas · projeto obrigatório</small></span><span class="module-hours">${hours}h</span></summary><div class="module-content"><p>${esc(track.summary)}</p><ul class="lesson-list">${track.units.map((item,index)=>lessonLink({...item,unitNumber:index+1,moduleNumber:track.number},index)).join('')}</ul><p><a class="text-button" href="#modulo-${track.number}">Abrir apresentação do curso →</a></p><details class="reading-details"><summary>Livros e leituras recomendadas</summary>${readingMarkup(track.reading)}</details></div></details>`;
 }).join('');
 return `<section class="catalog"><div class="localized-home" lang="${locale}" dir="${directionForLocale(locale)}"><p class="eyebrow">${esc(tr('courseEyebrow'))}</p><h1>${esc(tr('courseTitle'))}</h1><p>${esc(tr('courseDescription'))}</p></div><div lang="pt-BR" dir="ltr">${rows}</div><p class="small-note">A formação e o progresso são gratuitos. Login e sincronização entre dispositivos aguardam configuração do Firebase. Verificação online de certificados, fórum, professor virtual e novas trilhas são recursos futuros.</p></section>`;
}
function homeMarkup(){
 const direction=directionForLocale(locale);
 return `<section class="home-intro localized-home" lang="${locale}" dir="${direction}"><p class="eyebrow">${esc(tr('heroEyebrow'))}</p><h1>${esc(tr('heroTop'))}<br><span>${esc(tr('heroBottom'))}</span></h1><p>${esc(tr('heroDescription'))}</p><div class="action-row"><a class="button" href="#modulo-1">${esc(tr('startPython'))}</a><a class="text-button" href="#cursos">${esc(tr('exploreCourses'))}</a></div><div class="home-facts"><span><strong>480h</strong> ${esc(tr('planned'))}</span><span><strong>12</strong> ${esc(tr('modules'))}</span><span><strong>R$ 0</strong> ${esc(tr('free'))}</span></div></section>${progressMarkup()}<section class="home-course localized-home" lang="${locale}" dir="${direction}"><div><p class="eyebrow">${esc(tr('courseEyebrow'))}</p><h2>${esc(tr('courseTitle'))}</h2><p>${esc(tr('courseDescription'))}</p></div><a class="button" href="#cursos">${esc(tr('courseButton'))}</a></section><section class="future-strip localized-home" lang="${locale}" dir="${direction}"><h2>${esc(tr('futureTitle'))}</h2><p>${esc(tr('futureDescription'))}</p></section>`;
}
function courseOverview(track){
 const finished=track.units.filter(item=>done.includes(item.id)).length;
 return `<a class="back-link" href="#cursos">← Catálogo de cursos</a><p class="eyebrow">MÓDULO ${String(track.number).padStart(2,'0')} · ${track.hours} HORAS PLANEJADAS</p><h1>${esc(track.title)}</h1><p class="lesson-lead">${esc(track.summary)}</p><p class="muted">${finished} de ${track.units.length} unidades concluídas · ${track.units.filter(item=>item.requiredProject).length} projeto obrigatório</p><ul class="outcome-list">${track.outcomes.map(item=>`<li>${esc(item)}</li>`).join('')}</ul><section class="lesson-group"><h2>Unidades do curso</h2><ul class="lesson-list">${track.units.map((item,index)=>lessonLink({...item,unitNumber:index+1,moduleNumber:track.number},index)).join('')}</ul></section>${readingMarkup(track.reading)}<p><a class="button" href="#${track.units.find(item=>!done.includes(item.id))?.id||track.units[0].id}">${finished===track.units.length?'Revisar curso':'Continuar curso →'}</a></p>`;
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
 else if(lab.type==='worksheet')body=lab.fields.map((field,index)=>`<div class="practice-field"><label for="practice-field-${field.id}">${index+1}. ${esc(field.label)}</label><textarea id="practice-field-${field.id}" name="${esc(field.id)}" rows="3" placeholder="${esc(field.placeholder)}">${esc(state.values?.[field.id]||'')}</textarea><p id="practice-feedback-${index}" class="practice-feedback" aria-live="polite"></p></div>`).join('');
 else if(lab.type==='sequence'){
  const order=Array.isArray(state.order)&&state.order.length===lab.steps.length&&state.order.every(step=>lab.steps.includes(step))?state.order:lab.steps;
  body=sequenceMarkup(lab,order)+'<p id="practice-feedback-0" class="practice-feedback" aria-live="polite"></p>';
 }
 else if(lab.type==='calculator')body=lab.fields.map((field,index)=>`<div class="practice-field"><label for="practice-field-${field.id}">${index+1}. ${esc(field.label)}</label>${field.options?.length?`<select id="practice-field-${field.id}" name="${esc(field.id)}"><option value="">Escolha uma resposta</option>${field.options.map((option,choice)=>`<option value="${choice}" ${String(state.answers?.[field.id])===String(choice)?'selected':''}>${esc(option)}</option>`).join('')}</select>`:`<input id="practice-field-${field.id}" name="${esc(field.id)}" type="number" step="any" value="${esc(state.answers?.[field.id]??'')}" inputmode="decimal">`}<p id="practice-feedback-${index}" class="practice-feedback" aria-live="polite"></p></div>`).join('');
 return `<section class="practice-workbench" id="practice-workbench"><div class="practice-workbench-head"><div><p class="eyebrow">LABORATÓRIO DA UNIDADE</p><h2>${esc(lab.title)}</h2></div><span class="runtime-badge">Prática interativa</span></div><p>${esc(lab.context)}</p><form id="course-practice-form" data-type="${lab.type}">${body}<div class="practice-toolbar"><button id="check-practice" type="submit">Verificar minha prática</button><button id="reset-practice" type="button" class="secondary">Limpar e recomeçar</button></div></form><p id="practice-result" class="status-line" role="status" aria-live="polite">${state.updated_at?'Rascunho desta prática salvo neste dispositivo.':''}</p><p class="small-note">Os verificadores dão retorno sobre critérios observáveis; revise também o raciocínio e não insira dados pessoais ou segredos.</p></section>`;
}
function attachPracticeWorkbench(lesson){
 const lab=lesson.lab,form=document.querySelector('#course-practice-form');
 if(!lab||!form)return;
 const collect=()=>{
  if(lab.type==='scenario')return {answers:lab.cases.map((_,index)=>form.querySelector(`[name="practice-answer-${index}"]:checked`)?.value??null)};
  if(lab.type==='worksheet')return {values:Object.fromEntries(lab.fields.map(field=>[field.id,form.elements[field.id]?.value||'']))};
  if(lab.type==='calculator')return {answers:Object.fromEntries(lab.fields.map(field=>[field.id,form.elements[field.id]?.value??'']))};
  return {order:[...form.querySelectorAll('#practice-sequence-list li')].map(item=>item.dataset.step)};
 };
 const persist=()=>persistPractice(lesson.id,collect());
 form.addEventListener('input',()=>{activityPassed=false;persist();completeCourseUnit(lesson)});
 form.addEventListener('change',()=>{activityPassed=false;persist();completeCourseUnit(lesson)});
 form.addEventListener('click',event=>{
  const button=event.target.closest('[data-move]');if(!button)return;
  const order=collect().order,index=Number(button.dataset.index),other=button.dataset.move==='up'?index-1:index+1;
  if(other<0||other>=order.length)return;
  [order[index],order[other]]=[order[other],order[index]];activityPassed=false;form.querySelector('#practice-sequence-list').outerHTML=sequenceMarkup(lab,order);persist();completeCourseUnit(lesson);
 });
 document.querySelector('#reset-practice').addEventListener('click',()=>{try{localStorage.removeItem(practiceKey(lesson.id))}catch{}activityPassed=false;renderCourseLesson(lesson)});
 form.addEventListener('submit',event=>{
  event.preventDefault();persist();
   const evaluation=evaluatePractice(lab,collect());
   evaluation.results.forEach((item,index)=>{const feedback=document.querySelector('#practice-feedback-'+index);if(feedback){feedback.className='practice-feedback '+(item.passed?'passed-text':'failed-text');feedback.textContent=item.feedback}});
   activityPassed=evaluation.passed;
   const result=document.querySelector('#practice-result');result.textContent=activityPassed?'Prática aprovada. '+evaluation.results.filter(item=>item.passed).length+'/'+evaluation.results.length+' verificações atendidas.':evaluation.results.filter(item=>item.passed).length+'/'+evaluation.results.length+' etapas aprovadas. Use o feedback e tente novamente.';
   persist();completeCourseUnit(lesson);
 });
}
function celebrateCompletion(lesson,kind='Unidade'){
 const existing=document.querySelector('.celebration-burst');if(existing)existing.remove();
 const burst=document.createElement('div');burst.className='celebration-burst';burst.setAttribute('aria-hidden','true');
 const reduced=Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
 if(!reduced){const colors=['#40d890','#f4c95d','#6eb8ff','#ff7d93','#bb91ff'];for(let i=0;i<42;i++){const particle=document.createElement('i');particle.style.setProperty('--particle-x',Math.round((Math.random()-.5)*100)+'vw');particle.style.setProperty('--particle-delay',(Math.random()*.45)+'s');particle.style.setProperty('--particle-color',colors[i%colors.length]);particle.style.setProperty('--particle-rotate',Math.round(Math.random()*720-360)+'deg');burst.append(particle)}}
 const message=document.createElement('div');message.className='celebration-message';message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 message.innerHTML=`<span class="celebration-spark" aria-hidden="true">✦</span><div><strong>Mandou bem!</strong><p>${esc(kind)} concluída · ${lesson.hours||1}h do percurso registradas.</p></div><button type="button" class="quiet-button" aria-label="Fechar mensagem de comemoração">Fechar</button>`;
 const close=()=>{burst.remove();message.remove()};message.querySelector('button').addEventListener('click',close);document.body.append(burst,message);window.setTimeout(close,reduced?3200:5000);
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
 main.innerHTML=`<div class="lesson-topline"><a class="back-link" href="#modulo-${track.number}">← ${esc(track.title)}</a><span>${done.includes(lesson.id)?'✓ Concluída':esc(lesson.kind)}</span></div><article class="course-lesson"><p class="eyebrow">MÓDULO ${String(track.number).padStart(2,'0')} · UNIDADE ${String(lesson.unitNumber).padStart(2,'0')} DE ${lesson.unitCount} · ${lesson.hours}H</p><h1>${esc(lesson.title)}</h1><p class="lesson-lead">${esc(lesson.intro)}</p><div class="course-content">${lesson.sections.map(([heading,text])=>`<section class="lesson-section"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}${lesson.example?`<pre class="course-example"><code>${esc(lesson.example)}</code></pre>`:''}</div><section class="practice-block"><p class="eyebrow">ATIVIDADE</p><h2>Prática guiada</h2><p>${esc(lesson.practice)}</p></section>${practiceWorkbenchMarkup(lesson)}${criteria}<section class="hint-block"><h2>Dicas progressivas</h2><div id="course-hint-content"><p class="muted">As dicas aparecem uma por vez, quando você pedir.</p></div><button id="course-hint-next" type="button" class="quiet-button">Mostrar dica</button></section><section class="quiz-block"><p class="eyebrow">AVALIAÇÃO</p><h2>Confira o que aprendeu</h2><p class="muted">Responda às questões e leia o feedback individual.</p><form id="course-quiz">${lesson.questions.map((item,index)=>`<fieldset><legend>${index+1}. ${esc(item.q)}</legend>${item.o.map((option,choice)=>`<label class="quiz-option"><input type="radio" name="cq${index}" value="${choice}" required><span>${esc(option)}</span></label>`).join('')}<p id="course-feedback-${index}" class="question-feedback" aria-live="polite"></p></fieldset>`).join('')}<button type="submit">Corrigir avaliação</button></form><p id="course-quiz-result" role="status" aria-live="polite"></p></section><p id="course-unit-status" class="status-line" role="status" aria-live="polite">${done.includes(lesson.id)?'Esta unidade já está concluída.':''}</p><div class="next-lesson"><span>Unidade ${lesson.unitNumber} de ${lesson.unitCount} · ${lesson.hours}h planejadas</span><a id="next-course-unit" class="button ${done.includes(lesson.id)?'':'is-disabled'}" href="${nextHref}" aria-disabled="${done.includes(lesson.id)?'false':'true'}" tabindex="${done.includes(lesson.id)?'0':'-1'}">${nextLabel}</a></div></article>`;
  attachPracticeWorkbench(lesson);
 document.querySelector('#course-hint-next').addEventListener('click',()=>{if(hintsShown>=lesson.hints.length)hintsShown=0;hintsShown++;document.querySelector('#course-hint-content').innerHTML=lesson.hints.slice(0,hintsShown).map((hint,index)=>`<p class="hint-item"><strong>Dica ${index+1}:</strong> ${esc(hint)}</p>`).join('');document.querySelector('#course-hint-next').textContent=hintsShown===lesson.hints.length?'Recomeçar dicas':'Mostrar próxima dica'});
 document.querySelectorAll('.project-criterion').forEach(input=>input.addEventListener('change',()=>completeCourseUnit(lesson)));
 document.querySelector('#course-quiz').addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget),answers=lesson.questions.map((_,index)=>Number(form.get('cq'+index))),correct=lesson.questions.reduce((total,item,index)=>total+(answers[index]===item.a?1:0),0);lesson.questions.forEach((item,index)=>{const ok=answers[index]===item.a,feedback=document.querySelector('#course-feedback-'+index);feedback.className='question-feedback '+(ok?'passed-text':'failed-text');feedback.textContent=(ok?'Correto. ':'Incorreto. ')+item.why});quizPassed=correct===lesson.questions.length;const result=document.querySelector('#course-quiz-result');result.textContent=quizPassed?'Avaliação aprovada. '+correct+'/'+lesson.questions.length+' corretas.':'Você acertou '+correct+'/'+lesson.questions.length+'. Revise o feedback e tente novamente.';if(quizPassed)completeCourseUnit(lesson)});
 document.querySelector('#next-course-unit').addEventListener('click',event=>{if(!done.includes(lesson.id)){event.preventDefault();document.querySelector('#course-unit-status').textContent=lesson.requiredProject?'Conclua o questionário e confira os critérios do projeto antes de avançar.':'Aprove o questionário para avançar.'}});
}
function moduleLessons(){
 return `<a class="back-link" href="#cursos">← Catálogo</a><p class="eyebrow">MÓDULO 01 · 40 HORAS</p><h1>Python para Engenharia de Software</h1><p>40 aulas com teoria, oficinas, laboratórios, revisões, cinco projetos obrigatórios e exame final.</p>${progressMarkup()}${pythonGroups()}`;
}
function loadCodeMirror(){
 if(window.CodeMirror)return Promise.resolve(true);
 if(cmPromise)return cmPromise;
 cmPromise=new Promise(resolve=>{
  const add=(tag,attrs)=>{const e=document.createElement(tag);Object.assign(e,attrs);document.head.append(e);return e};
  add('link',{rel:'stylesheet',href:'https://cdn.jsdelivr.net/npm/codemirror@5.65.21/lib/codemirror.min.css'});
  add('link',{rel:'stylesheet',href:'https://cdn.jsdelivr.net/npm/codemirror@5.65.21/theme/material-darker.min.css'});
  const core=add('script',{src:'https://cdn.jsdelivr.net/npm/codemirror@5.65.21/lib/codemirror.min.js'});
  core.onload=()=>{const mode=add('script',{src:'https://cdn.jsdelivr.net/npm/codemirror@5.65.21/mode/python/python.min.js'});mode.onload=()=>resolve(true);mode.onerror=()=>resolve(false)};
  core.onerror=()=>resolve(false);
 });
 return cmPromise;
}
function finishRun(runId){
 if(runId!==activeRun)return;
 busy=false;lastOutput=outputText;
 const run=document.querySelector('#run-python'),stop=document.querySelector('#stop-python'),verify=document.querySelector('#verify-python');
 if(run)run.disabled=false;if(stop)stop.hidden=true;if(verify)verify.disabled=false;
 const status=document.querySelector('#python-status');
 if(status&&!runError)status.textContent='Execução concluída. As variáveis continuam no ambiente ativo.';
}
function discardWorker(){
 if(worker){worker.terminate();worker=null}
 busy=false;activeRun=++sequence;
 const run=document.querySelector('#run-python'),stop=document.querySelector('#stop-python');
 if(run)run.disabled=false;if(stop)stop.hidden=true;
}
function ensureWorker(){
 if(worker)return worker;
 worker=new Worker(new URL('./python-worker.js?v=0.4.0-r6',import.meta.url),{type:'module'});
 worker.addEventListener('message',({data})=>{
  if(data.runId!==activeRun)return;
  const out=document.querySelector('#python-output'),status=document.querySelector('#python-status');
  if(data.type==='loading')status.textContent='Carregando Pyodide 314.0.8. A primeira execução pode levar alguns minutos.';
  else if(data.type==='ready')status.textContent='Pyodide '+data.version+' pronto. Python executando em Worker.';
  else if(data.type==='output'){outputText+=data.text;out.textContent+=data.text;out.scrollTop=out.scrollHeight}
  else if(data.type==='error'){runError=true;outputText+='\nErro Python:\n'+data.message+'\n';out.textContent+='\nErro Python:\n'+data.message+'\n';status.textContent='A execução terminou com erro. Corrija o código e tente novamente.'}
  else if(data.type==='done')finishRun(data.runId);
 });
 worker.addEventListener('error',event=>{if(!busy)return;discardWorker();const status=document.querySelector('#python-status');if(status)status.textContent='Falha ao iniciar o Worker: '+(event.message||'erro de carregamento')});
 return worker;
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
 activeLesson=lesson.id;outputText='';lastOutput=null;runError=false;verified=false;quizPassed=false;hintsShown=0;editor=null;
 const index=lessons.indexOf(lesson),next=lessons[index+1],[kindLabel]=lessonKinds[lesson.kind];
 const code=read(key(lesson.id,'code'),lesson.code),inputs=read(key(lesson.id,'inputs'),lesson.inputs||'');
 const checks=lesson.expected.map(text=>`<li class="check-row"><span class="check-icon">○</span>${esc(text)}</li>`).join('');
 main.innerHTML=`<div class="lesson-topline"><a class="back-link" href="#modulo-1">← Aulas de Python</a><span>${done.includes(lesson.id)?'✓ Concluída':esc(kindLabel)}</span></div><div class="lesson-layout"><article class="lesson-instructions">
 <p class="eyebrow">PYTHON · AULA ${String(index+1).padStart(2,'0')} DE 40 · 1H</p><h1>${esc(lesson.title)}</h1><p class="lesson-lead">${esc(lesson.intro)}</p>
 ${lesson.sections.map(([heading,text])=>`<section class="lesson-section"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}
 <section class="practice-block"><p class="eyebrow">SUA VEZ</p><h2>Prática</h2><p>${esc(lesson.practice)}</p></section>
 <section class="hint-block"><h2>Dicas progressivas</h2><div id="hint-content"><p class="muted">As dicas aparecem uma de cada vez.</p></div><button id="hint-next" type="button" class="quiet-button">Mostrar dica</button></section>
 <section class="quiz-block"><p class="eyebrow">AVALIAÇÃO</p><h2>Confira o que aprendeu</h2><p class="muted">${lesson.questions.length} questões com feedback individual.</p><form id="quiz-form">
 ${lesson.questions.map((q,qi)=>`<fieldset><legend>${qi+1}. ${esc(q.q)}</legend>${q.o.map((option,oi)=>`<label class="quiz-option"><input type="radio" name="q${qi}" value="${oi}" required><span>${esc(option)}</span></label>`).join('')}<p id="feedback-${qi}" class="question-feedback" aria-live="polite"></p></fieldset>`).join('')}
 <button type="submit">Corrigir avaliação</button></form><p id="quiz-result" role="status" aria-live="polite"></p></section></article>
 <aside class="workspace"><div class="workspace-head"><div><p class="eyebrow">LABORATÓRIO</p><h2>Python no navegador</h2></div><span class="runtime-badge">Pyodide 314.0.8</span></div>
 <p class="workspace-description">Código executado em Worker isolado. O rascunho é salvo localmente e sincronizado quando você estiver conectado à sua conta.</p>
 <form id="python-lab"><div class="editor-label-row"><label for="python-code">Editor</label><span>Ctrl+Enter executar · Ctrl+Shift+Enter verificar</span></div><div id="editor-host"><textarea id="python-code" rows="18" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea></div>
 <label for="python-inputs">Entradas para input() <span class="muted">(uma resposta por linha)</span></label><textarea id="python-inputs" rows="3" spellcheck="false">${esc(inputs)}</textarea>
 <div class="lab-toolbar"><button id="run-python" type="submit">▶ Executar</button><button id="verify-python" type="button" class="secondary" disabled>Verificar</button><button id="reset-code" type="button" class="secondary">Reiniciar código</button><button id="stop-python" type="button" class="secondary" hidden>Interromper</button><button id="restart-python" type="button" class="quiet-button">Reiniciar ambiente</button></div></form>
 <p id="python-status" class="runtime-status" role="status" aria-live="polite">Pyodide será carregado sob demanda. É necessária conexão à internet na primeira execução.</p>
 <div class="output-header"><h3>Terminal</h3><button id="clear-output" type="button" class="quiet-button">Limpar</button></div><pre id="python-output" class="terminal-output" role="log" aria-live="polite">Saída e erros aparecerão aqui.</pre>
 <section class="verification-panel"><h3>Critérios de verificação</h3><p class="muted">Execute para conferir cada resultado.</p><ul id="check-list" class="check-list">${checks}</ul><p id="check-result" class="status-line" role="status" aria-live="polite"></p></section>
 <p class="small-note">Arquivos Python ficam no sistema virtual e não acessam documentos do dispositivo.</p><div class="next-lesson"><span>${next?'Próxima: '+next.title:'Fim da trilha'}</span><a id="next-lesson" class="button ${done.includes(lesson.id)?'':'is-disabled'}" href="#${next?next.id:'cursos'}" aria-disabled="${done.includes(lesson.id)?'false':'true'}">${next?'Avançar →':'Concluir trilha →'}</a></div></aside></div>`;

 const codeArea=document.querySelector('#python-code'),inputArea=document.querySelector('#python-inputs'),verifyBtn=document.querySelector('#verify-python'),output=document.querySelector('#python-output'),status=document.querySelector('#python-status');
 const getCode=()=>editor?editor.getValue():codeArea.value,setCode=value=>editor?editor.setValue(value):codeArea.value;
 const invalidate=()=>{lastOutput=null;verified=false;verifyBtn.disabled=true;document.querySelector('#check-result').textContent='Execute novamente para atualizar os critérios.';document.querySelectorAll('.check-row').forEach(row=>{row.classList.remove('passed','failed');row.querySelector('.check-icon').textContent='○'});updateNext(lesson)};
 codeArea.addEventListener('input',()=>{save(key(lesson.id,'code'),codeArea.value);invalidate()});
 inputArea.addEventListener('input',()=>{save(key(lesson.id,'inputs'),inputArea.value);invalidate()});
 loadCodeMirror().then(ready=>{if(!ready||activeLesson!==lesson.id)return;editor=window.CodeMirror.fromTextArea(codeArea,{mode:'python',lineNumbers:true,indentUnit:4,tabSize:4,indentWithTabs:false,theme:theme==='dark'?'material-darker':'default',extraKeys:{Tab:cm=>cm.execCommand('insertSoftTab')}});editor.setSize('100%','auto');editor.getWrapperElement().setAttribute('aria-label','Editor Python com destaque de sintaxe e numeração de linhas');editor.on('change',cm=>{save(key(lesson.id,'code'),cm.getValue());invalidate()});document.querySelector('#editor-host').classList.add('editor-ready')});
 document.querySelector('#python-lab').addEventListener('submit',event=>{event.preventDefault();if(busy)return;outputText='';lastOutput=null;runError=false;verified=false;output.textContent='';status.textContent='Preparando o ambiente Python…';document.querySelector('#run-python').disabled=true;document.querySelector('#stop-python').hidden=false;verifyBtn.disabled=true;busy=true;activeRun=++sequence;const values=inputArea.value===''?[]:inputArea.value.split(/\r?\n/);ensureWorker().postMessage({type:'run',runId:activeRun,code:getCode(),inputs:values})});
 verifyBtn.addEventListener('click',()=>{if(lastOutput===null){status.textContent='Execute o código antes de verificar.';return}const result=evaluateOutput(lastOutput,lesson.expected);document.querySelectorAll('.check-row').forEach((row,i)=>{row.classList.toggle('passed',result[i].passed);row.classList.toggle('failed',!result[i].passed);row.querySelector('.check-icon').textContent=result[i].passed?'✓':'×'});verified=!runError&&result.length>0&&result.every(x=>x.passed);document.querySelector('#check-result').textContent=runError?'Corrija o erro Python antes de concluir.':result.filter(x=>x.passed).length+' de '+result.length+' critérios atendidos.'+(verified?' Laboratório aprovado.':'');if(verified)completeIfReady(lesson);updateNext(lesson)});
 document.querySelector('#reset-code').addEventListener('click',()=>{setCode(lesson.code);inputArea.value=lesson.inputs||'';save(key(lesson.id,'code'),lesson.code);save(key(lesson.id,'inputs'),lesson.inputs||'');invalidate();output.textContent='Código e entradas originais restaurados.'});
 document.querySelector('#stop-python').addEventListener('click',()=>{if(!busy)return;discardWorker();status.textContent='Execução interrompida. O Worker foi encerrado.';output.textContent+='\nExecução interrompida.\n'});
 document.querySelector('#restart-python').addEventListener('click',()=>{discardWorker();lastOutput=null;verified=false;verifyBtn.disabled=true;status.textContent='Ambiente reiniciado. Pyodide será carregado novamente.';output.textContent='Ambiente reiniciado.'});
 document.querySelector('#clear-output').addEventListener('click',()=>output.textContent='');
 document.querySelector('#hint-next').addEventListener('click',()=>{if(hintsShown>=lesson.hints.length){hintsShown=0}hintsShown++;document.querySelector('#hint-content').innerHTML=lesson.hints.slice(0,hintsShown).map((hint,i)=>`<p class="hint-item"><strong>Dica ${i+1}:</strong> ${esc(hint)}</p>`).join('');document.querySelector('#hint-next').textContent=hintsShown===lesson.hints.length?'Recomeçar dicas':'Mostrar próxima dica'});
 document.querySelector('#quiz-form').addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget),answers=lesson.questions.map((_,i)=>Number(form.get('q'+i))),correct=score(lesson.questions,answers);lesson.questions.forEach((q,i)=>{const ok=answers[i]===q.a,p=document.querySelector('#feedback-'+i);p.className='question-feedback '+(ok?'passed-text':'failed-text');p.textContent=(ok?'Correto. ':'Incorreto. ')+q.why});quizPassed=correct===lesson.questions.length;const result=document.querySelector('#quiz-result');if(!quizPassed)result.textContent=correct+'/'+lesson.questions.length+' corretas. Revise o feedback e tente novamente.';else if(!verified&&!done.includes(lesson.id))result.textContent='Avaliação aprovada. Execute e verifique o laboratório para concluir.';else{result.textContent=correct+'/'+lesson.questions.length+' corretas. Avaliação aprovada.';completeIfReady(lesson)}});
 lessonKeyHandler=lessonKeys;window.addEventListener('keydown',lessonKeys);
 const nextButton=document.querySelector('#next-lesson');if(nextButton)nextButton.addEventListener('click',event=>{if(!done.includes(lesson.id)){event.preventDefault();status.textContent='Conclua a prática e a avaliação antes de avançar.'}});
 function lessonKeys(event){if(!(event.ctrlKey||event.metaKey)||event.altKey)return;if(event.key==='Enter'&&event.shiftKey){event.preventDefault();verifyBtn.click()}else if(event.key==='Enter'){event.preventDefault();document.querySelector('#python-lab').requestSubmit()}}
 
 updateNext(lesson);
}
function searchMarkup(term){
 const t=term.trim().toLocaleLowerCase('pt-BR'),items=allLessons.map((lesson,index)=>({lesson,index})).filter(({lesson})=>(lesson.title+' '+lesson.intro+' '+lesson.practice).toLocaleLowerCase('pt-BR').includes(t));
 return `<section class="search-results"><p class="eyebrow">BUSCA NO CURRÍCULO</p><h1>${t?'Resultados para “'+esc(term)+'”':'Explore todo o currículo'}</h1><p>${items.length} ${items.length===1?'unidade encontrada':'unidades encontradas'}.</p>${items.length?`<ul class="lesson-list search-list">${items.map(x=>lessonLink(x.lesson,x.index)).join('')}</ul>`:'<p>Nenhuma unidade corresponde à busca.</p>'}</section>`;
}
function renderProgress(){
 const items=allLessons.filter(x=>done.includes(x.id));
 const certificates=certificateCourses.map(item=>{const completed=completedUnitCount(item.lessonIds,done),eligible=isCertificateEligible(item.lessonIds,done);const title=item.id==='full-program'?tr('certificateFullProgram'):item.title;return `<li class="certificate-item"><div><strong lang="pt-BR">${esc(title)}</strong><span>${esc(tr('certificateProgress').replace('{done}',String(completed)).replace('{total}',String(item.lessonIds.length)))} · ${item.hours}h</span></div><span class="certificate-lock">${eligible?'✓':esc(tr('certificateLocked'))}</span><button type="button" class="secondary certificate-generate" data-certificate="${esc(item.id)}" ${eligible?'':'disabled'}>${esc(tr('certificateGenerate'))}</button></li>`}).join('');
 main.innerHTML=`<section class="progress-page"><p class="eyebrow">APRENDIZAGEM</p><h1>Meu progresso</h1>${progressMarkup()}<section class="panel-simple certificates-panel"><h2>${esc(tr('certificatesHeading'))}</h2><label class="certificate-name" for="certificate-name">${esc(tr('certificateName'))}<input id="certificate-name" type="text" maxlength="120" autocomplete="name" placeholder="${esc(tr('certificatePlaceholder'))}"></label><p id="certificate-name-status" class="status-line" role="status" aria-live="polite"></p><ul class="certificate-list">${certificates}</ul><p class="small-note">${esc(tr('certificateDisclaimer'))}</p></section><section class="panel-simple"><h2>Unidades concluídas</h2>${items.length?`<ul class="lesson-list">${items.map((x,index)=>lessonLink(x,index)).join('')}</ul>`:'<p>Ainda não há unidades concluídas. Comece por Python ou escolha outro curso no catálogo.</p>'}<a class="button" href="#modulo-1">Continuar estudando</a></section><p class="small-note">Abra o menu Perfil para entrar ou sincronizar. Até conectar Firebase, o progresso fica neste navegador e pode ser perdido se os dados locais forem removidos.</p></section>`;
 const nameInput=document.querySelector('#certificate-name'),status=document.querySelector('#certificate-name-status');
 document.querySelectorAll('[data-certificate]:not(:disabled)').forEach(button=>button.addEventListener('click',()=>{const name=nameInput.value.trim();if(!name){status.textContent=tr('certificateNeedName');nameInput.focus();return}certificateCandidateName=name;location.hash='certificado-'+button.dataset.certificate}));
}
function renderCertificate(id){
 const course=certificateCourses.find(item=>item.id===id);
 if(!course||!isCertificateEligible(course.lessonIds,done)){main.innerHTML=`<section class="certificate-error"><h1>${esc(tr('certificateTitle'))}</h1><p>${esc(tr('certificateLocked'))}</p><a class="button" href="#progresso">${esc(tr('certificateBack'))}</a></section>`;return}
 if(!certificateCandidateName){main.innerHTML=`<section class="certificate-error"><h1>${esc(tr('certificateTitle'))}</h1><p>${esc(tr('certificateNeedName'))}</p><a class="button" href="#progresso">${esc(tr('certificateBack'))}</a></section>`;return}
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(new Date()),title=course.id==='full-program'?tr('certificateFullProgram'):course.title;document.title=tr('certificateTitle')+' | BravaCode Academy';
 main.innerHTML=`<article class="certificate-print localized-home" lang="${locale}" dir="${directionForLocale(locale)}"><p class="certificate-brand">&lt;/&gt; BravaCode Academy</p><p class="eyebrow">${esc(tr('certificateTitle'))}</p><h1>${esc(tr('certificateIntro'))}</h1><p class="certificate-recipient" lang="${locale}">${esc(certificateCandidateName)}</p><p>${esc(tr('certificateCompleted'))}</p><h2 lang="pt-BR" dir="ltr">${esc(title)}</h2><p class="certificate-hours">${esc(tr('certificateHours').replace('{hours}',String(course.hours)))}</p><p class="certificate-date">${esc(tr('certificateIssued').replace('{date}',date))}</p><p class="certificate-signature">BravaCode Academy · Educação livre</p><p class="certificate-disclaimer">${esc(tr('certificateDisclaimer'))}</p><div class="certificate-actions no-print"><button id="print-certificate" class="button" type="button">${esc(tr('certificatePrint'))}</button><a class="text-button" href="#progresso">${esc(tr('certificateBack'))}</a></div></article>`;
 document.querySelector('#print-certificate').addEventListener('click',()=>window.print());
}
function renderSupport(){
 const currency=(value)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
 const configured=Boolean(pix.key&&pix.recipient);
 main.innerHTML=`<section class="support-page"><p class="eyebrow">EDUCAÇÃO LIVRE</p><h1>Apoie se puder.</h1><p>Todo o conteúdo continua gratuito. O apoio é opcional, não é uma cobrança e não libera aulas, certificados ou qualquer benefício educacional.</p>${configured?`<section class="pix-panel"><p class="eyebrow">APOIO VOLUNTÁRIO VIA PIX</p><h2>Escolha um valor, se desejar.</h2><p>R$ 10, R$ 20, R$ 30 e R$ 50 são apenas sugestões. Você também pode contribuir com qualquer valor ou não contribuir.</p><fieldset class="pix-amount-options"><legend>Valor sugerido</legend><div class="pix-amount-choices">${pixSuggestedAmounts.map((amount)=>`<button type="button" class="secondary" data-pix-amount="${amount}" aria-pressed="false">${currency(amount)}</button>`).join('')}</div><div class="pix-custom-field"><label for="pix-custom-amount">Ou informe outro valor</label><div class="pix-input-wrap"><span aria-hidden="true">R$</span><input id="pix-custom-amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Qualquer valor"></div></div><p id="pix-amount-status" class="small-note" role="status" aria-live="polite">Se escolher um valor, informe-o manualmente no aplicativo do seu banco.</p></fieldset><div class="pix-recipient"><p><strong>Recebedor:</strong> ${esc(pix.recipient)}</p><p><strong>Chave Pix por e-mail:</strong><code class="pix-key">${esc(pix.key)}</code></p><button id="copy-pix" type="button">Copiar chave Pix</button><p id="pix-status" class="status-line" role="status" aria-live="polite"></p></div><p class="small-note">Copie a chave e conclua a transferência no aplicativo do seu banco. Antes de confirmar, confira se o recebedor é <strong>${esc(pix.recipient)}</strong> e digite o valor desejado.</p><p class="small-note">O apoio é enviado diretamente ao recebedor indicado. A destinação dos valores será informada quando houver arrecadação.</p></section>`:'<p class="notice">O Pix ainda não está configurado. Não há cobrança nem transferência disponível.</p>'}</section>`;
 const custom=document.querySelector('#pix-custom-amount'),amountStatus=document.querySelector('#pix-amount-status');
 const amountButtons=[...document.querySelectorAll('[data-pix-amount]')];
 amountButtons.forEach((button)=>button.addEventListener('click',()=>{if(custom)custom.value='';amountButtons.forEach((item)=>item.setAttribute('aria-pressed',String(item===button)));if(amountStatus)amountStatus.textContent='Valor sugerido: '+currency(Number(button.dataset.pixAmount))+'. Digite esse valor no aplicativo do seu banco; nenhuma transferência é iniciada pela página.'}));
 if(custom)custom.addEventListener('input',()=>{amountButtons.forEach((item)=>item.setAttribute('aria-pressed','false'));const value=Number(custom.value);if(amountStatus)amountStatus.textContent=Number.isFinite(value)&&value>0?'Valor escolhido: '+currency(value)+'. Digite esse valor no aplicativo do seu banco; nenhuma transferência é iniciada pela página.':'Digite um valor maior que zero ou escolha uma sugestão.'});
 const copyButton=document.querySelector('#copy-pix');if(copyButton)copyButton.addEventListener('click',async()=>{const status=document.querySelector('#pix-status');try{await navigator.clipboard.writeText(pix.key);status.textContent='Chave copiada. Confira o recebedor e o valor no aplicativo do seu banco.'}catch{status.textContent='Não foi possível copiar; selecione manualmente a chave exibida acima.'}});
}
function render(){if(lessonKeyHandler){window.removeEventListener('keydown',lessonKeyHandler);lessonKeyHandler=null}
 if(busy)discardWorker();activeRun=++sequence;activeLesson=null;
 const [route,query='']=(location.hash.slice(1)||'inicio').split('?'),lesson=lessons.find(x=>x.id===route),courseLesson=courseById.get(route);
 if(lesson)renderLesson(lesson);
 else if(courseLesson)renderCourseLesson(courseLesson);
 else if(route==='cursos')main.innerHTML=catalogMarkup();
 else if(route==='modulo-1')main.innerHTML=moduleLessons();
 else if(/^modulo-\d+$/.test(route)){const track=courseTracks.find(item=>item.number===Number(route.slice(7)));main.innerHTML=track?courseOverview(track):catalogMarkup()}
 else if(route==='progresso')renderProgress();
  else if(route.startsWith('certificado-'))renderCertificate(route.slice('certificado-'.length));
 else if(route==='apoio')renderSupport();
 else if(route==='buscar')main.innerHTML=searchMarkup(new URLSearchParams(query).get('q')||'');
 else main.innerHTML=homeMarkup();
 addLocaleNotice();
  main.focus({preventScroll:true});
}
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();document.querySelector('#site-search').focus()}});
document.querySelector('#site-search-form').addEventListener('submit',e=>{e.preventDefault();location.hash='buscar?q='+encodeURIComponent(document.querySelector('#site-search').value.trim())});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
window.addEventListener('bravacode:progress-restored',event=>{done=validProgress(event.detail.completed_lessons,allLessonIds);if(lessons.some(x=>x.id===activeLesson)){const draft=event.detail.lesson_drafts?.[activeLesson],codeArea=document.querySelector('#python-code'),inputArea=document.querySelector('#python-inputs');if(draft&&typeof draft.code==='string'&&codeArea){if(editor&&editor.getValue()!==draft.code)editor.setValue(draft.code);else if(!editor)codeArea.value=draft.code}if(draft&&typeof draft.inputs==='string'&&inputArea)inputArea.value=draft.inputs;updateNext(lessons.find(x=>x.id===activeLesson))}else render()});
render();
if("serviceWorker" in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js?v=0.4.0-intl5').catch(()=>{}));


