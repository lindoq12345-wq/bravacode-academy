import { bindTheme } from './theme.js?v=1';
import { protectionLessons, openCourses } from './cursos-abertos.js?v=3';

bindTheme();
const main = document.querySelector('#conteudo');
const params = new URLSearchParams(location.search);
const aliases = new Map([['cs50','protecao-digital'],['freecodecamp-html','html-inicial']]);
const requested = params.get('curso');
const course = openCourses.find(item => item.id === (aliases.get(requested) || requested));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayLong = () => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date());

const doneKey = (id) => `bravacode.open-course.${id}.done`;
const readDone = (id) => { try { const v = JSON.parse(localStorage.getItem(doneKey(id))); return Array.isArray(v) ? v : []; } catch { return []; } };
const saveDone = (id, list) => { try { localStorage.setItem(doneKey(id), JSON.stringify(list)); } catch {} };

function certificateArticle(course, name) {
  return `<article class="certificate-print" lang="pt-BR"><p class="certificate-brand">&lt;/&gt; BravaCode Academy</p><p class="eyebrow">Certificado de conclusão</p><h1>A BravaCode Academy declara que</h1><p class="certificate-recipient">${esc(name)}</p><p>concluiu com êxito o curso:</p><h2>${esc(course.title)}</h2><p class="certificate-hours">Carga horária: ${course.hours} horas</p><p class="certificate-congrats">Parabéns pela conquista!</p><p class="certificate-date">Emitido em ${todayLong()}</p><div class="certificate-seal" aria-hidden="true"><span>★</span><small>BRAVACODE</small></div><p class="certificate-signature">BravaCode Academy · Certificado de conclusão de curso livre</p><p class="certificate-disclaimer">Documento próprio da BravaCode, gerado neste dispositivo. Curso livre; não equivale a diploma reconhecido pelo MEC.</p><div class="certificate-actions no-print"><button id="print-certificate" class="button" type="button">Imprimir ou salvar em PDF</button></div></article>`;
}
function certificateSection(course) {
  return `<section class="study-panel certificate-panel" aria-labelledby="certificado-titulo"><h2 id="certificado-titulo">🎉 Parabéns pela conquista!</h2><p>Você concluiu todas as aulas do curso <strong>${esc(course.title)}</strong> (${course.hours} horas). Digite seu nome completo para gerar o certificado com selo de ouro, data de conclusão e carga horária.</p><label for="certificate-name">Nome no certificado</label><input id="certificate-name" type="text" maxlength="120" autocomplete="name" placeholder="Digite o nome completo"><p id="certificate-status" role="status" aria-live="polite"></p><button type="button" id="generate-certificate" class="button">Gerar meu certificado</button><div id="certificate-result"></div></section>`;
}
function bindCertificate(course) {
  const button = document.querySelector('#generate-certificate');
  if (!button) return;
  button.addEventListener('click', () => {
    const name = document.querySelector('#certificate-name').value.trim();
    const status = document.querySelector('#certificate-status');
    if (!name) { status.textContent = 'Informe um nome para gerar o certificado.'; document.querySelector('#certificate-name').focus(); return; }
    status.textContent = '';
    document.querySelector('#certificate-result').innerHTML = certificateArticle(course, name);
    document.querySelector('#print-certificate').addEventListener('click', () => window.print());
    document.querySelector('#certificate-result').scrollIntoView({ behavior: 'smooth' });
  });
}
function courseHeading(item) {
  document.title = item.title + ' · BravaCode Academy';
  document.querySelector('meta[name="description"]')?.setAttribute('content', item.description);
  return `<p class="eyebrow">${item.provider}</p><h1>${item.title}</h1><p>${item.format}</p>`;
}
function showProtection() {
  const index = protectionLessons.findIndex((_, i) => String(i) === params.get('semana'));
  const week = index < 0 ? 0 : index;
  const lesson = protectionLessons[week];
  const done = readDone(course.id);
  const lessonDone = done.includes(week);
  const complete = done.length === protectionLessons.length;
  const topics = protectionLessons.map((item, i) => `<li><a href="?curso=protecao-digital&amp;semana=${i}" ${week === i ? 'aria-current="page"' : ''}>Aula ${i + 1} · ${item.title}${done.includes(i) ? ' ✓' : ''}</a></li>`).join('');
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><section class="study-panel" aria-labelledby="lesson-title">
    <h2 id="lesson-title">Aula ${week + 1} · ${lesson.title}</h2><p>${lesson.guide}</p>
    <h3>Para praticar</h3><p>${lesson.question}</p><p>Responda em duas frases e dê um exemplo do seu dia a dia.</p>
    <p class="study-progress">${done.length} de ${protectionLessons.length} aulas concluídas</p>
    <button type="button" id="complete-lesson" class="button" ${lessonDone ? 'disabled' : ''}>${lessonDone ? 'Aula concluída ✓' : 'Marcar aula como concluída'}</button>
    </section><aside><nav aria-label="Aulas de proteção digital"><h2>Aulas do curso</h2><ol class="study-topics">${topics}</ol></nav></aside></div>` +
    (complete ? certificateSection(course) : '');
  document.querySelector('#complete-lesson')?.addEventListener('click', () => {
    const next = readDone(course.id);
    if (!next.includes(week)) { next.push(week); saveDone(course.id, next); }
    showProtection();
  });
  if (complete) bindCertificate(course);
}
function showHtml() {
  const done = readDone(course.id);
  const complete = done.includes('html');
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><section class="study-panel" aria-labelledby="exercise-title"><h2 id="exercise-title">Monte a primeira página de um evento</h2>
    <p>Um título principal cria a primeira referência para quem lê. Use <code>&lt;h1&gt;</code> para o nome de um evento e <code>&lt;p&gt;</code> para dizer onde ele acontece. Depois experimente adicionar um link com <code>&lt;a href="…"&gt;</code>.</p>
    <form id="html-exercise"><label for="html-answer">Seu HTML</label>
    <textarea id="html-answer" rows="6" spellcheck="false" placeholder="&lt;h1&gt;&lt;/h1&gt;&#10;&lt;p&gt;&lt;/p&gt;"></textarea>
    <button type="submit">Verificar meu HTML</button></form>
    <p role="status" aria-live="polite" id="html-feedback"></p>${complete ? '<p class="study-progress">Oficina concluída ✓</p>' : ''}</section>
    <aside><h2>Exemplo comentado</h2><pre><code>&lt;h1&gt;Feira de robótica&lt;/h1&gt;\n&lt;p&gt;Na biblioteca do bairro.&lt;/p&gt;</code></pre>
    <p>Na sua página, troque os textos por algo que faça sentido para o evento que escolheu.</p></aside></div>` +
    (complete ? certificateSection(course) : '');
  document.querySelector('#html-exercise').addEventListener('submit', event => {
    event.preventDefault();
    const fragment = document.createElement('template');
    fragment.innerHTML = document.querySelector('#html-answer').value;
    const title = fragment.content.querySelector('h1')?.textContent.trim();
    const paragraph = fragment.content.querySelector('p')?.textContent.trim();
    const feedback = document.querySelector('#html-feedback');
    if (!title) feedback.textContent = 'Escreva o nome do evento entre <h1> e </h1>.';
    else if (!paragraph) feedback.textContent = 'O título está pronto. Escreva o local entre <p> e </p>.';
    else {
      feedback.textContent = 'Pronto! Sua página tem um título e um parágrafo com conteúdo.';
      if (!readDone(course.id).includes('html')) {
        saveDone(course.id, ['html']);
        if (!document.querySelector('#certificado-titulo')) {
          main.insertAdjacentHTML('beforeend', certificateSection(course));
          bindCertificate(course);
        }
      }
    }
  });
  if (complete) bindCertificate(course);
}
if (course?.id === 'protecao-digital') showProtection();
else if (course?.id === 'html-inicial') showHtml();
