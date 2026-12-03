import { bindTheme } from './theme.js?v=1';
import { protectionLessons, openCourses } from './cursos-abertos.js?v=2';

bindTheme();
const main = document.querySelector('#conteudo');
const params = new URLSearchParams(location.search);
const aliases = new Map([['cs50','protecao-digital'],['freecodecamp-html','html-inicial']]);
const requested = params.get('curso');
const course = openCourses.find(item => item.id === (aliases.get(requested) || requested));
function courseHeading(item) {
  document.title = item.title + ' · BravaCode Academy';
  document.querySelector('meta[name="description"]')?.setAttribute('content', item.description);
  return `<p class="eyebrow">${item.provider}</p><h1>${item.title}</h1><p>${item.format}</p>`;
}
function showProtection() {
  const index = protectionLessons.findIndex((_, i) => String(i) === params.get('semana'));
  const week = index < 0 ? 0 : index;
  const lesson = protectionLessons[week];
  const topics = protectionLessons.map((item, i) => `<li><a href="?curso=protecao-digital&amp;semana=${i}" ${week === i ? 'aria-current="page"' : ''}>Aula ${i + 1} · ${item.title}</a></li>`).join('');
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><section class="study-panel" aria-labelledby="lesson-title">
    <h2 id="lesson-title">Aula ${week + 1} · ${lesson.title}</h2><p>${lesson.guide}</p>
    <h3>Para praticar</h3><p>${lesson.question}</p><p>Responda em duas frases e dê um exemplo do seu dia a dia.</p>
    </section><aside><nav aria-label="Aulas de proteção digital"><h2>Aulas do curso</h2><ol class="study-topics">${topics}</ol></nav></aside></div>`;
}
function showHtml() {
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><section class="study-panel" aria-labelledby="exercise-title"><h2 id="exercise-title">Monte a primeira página de um evento</h2>
    <p>Um título principal cria a primeira referência para quem lê. Use <code>&lt;h1&gt;</code> para o nome de um evento e <code>&lt;p&gt;</code> para dizer onde ele acontece. Depois experimente adicionar um link com <code>&lt;a href="…"&gt;</code>.</p>
    <form id="html-exercise"><label for="html-answer">Seu HTML</label>
    <textarea id="html-answer" rows="6" spellcheck="false" placeholder="&lt;h1&gt;&lt;/h1&gt;&#10;&lt;p&gt;&lt;/p&gt;"></textarea>
    <button type="submit">Verificar meu HTML</button></form>
    <p role="status" aria-live="polite" id="html-feedback"></p></section>
    <aside><h2>Exemplo comentado</h2><pre><code>&lt;h1&gt;Feira de robótica&lt;/h1&gt;\n&lt;p&gt;Na biblioteca do bairro.&lt;/p&gt;</code></pre>
    <p>Na sua página, troque os textos por algo que faça sentido para o evento que escolheu.</p></aside></div>`;
  document.querySelector('#html-exercise').addEventListener('submit', event => {
    event.preventDefault();
    const fragment = document.createElement('template');
    fragment.innerHTML = document.querySelector('#html-answer').value;
    const title = fragment.content.querySelector('h1')?.textContent.trim();
    const paragraph = fragment.content.querySelector('p')?.textContent.trim();
    const feedback = document.querySelector('#html-feedback');
    if (!title) feedback.textContent = 'Escreva o nome do evento entre <h1> e </h1>.';
    else if (!paragraph) feedback.textContent = 'O título está pronto. Escreva o local entre <p> e </p>.';
    else feedback.textContent = 'Pronto! Sua página tem um título e um parágrafo com conteúdo.';
  });
}
if (course?.id === 'protecao-digital') showProtection();
else if (course?.id === 'html-inicial') showHtml();
