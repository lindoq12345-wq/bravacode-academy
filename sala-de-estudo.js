import { cs50Lessons, openCourses } from './cursos-abertos.js?v=1';

try {
  const theme = JSON.parse(localStorage.getItem('bravacode.theme'));
  if (theme === 'light') document.documentElement.dataset.theme = theme;
} catch { /* O estudo também funciona sem armazenamento local. */ }

const main = document.querySelector('#conteudo');
const params = new URLSearchParams(location.search);
const course = openCourses.find(item => item.id === params.get('curso'));

function courseHeading(course) {
  document.title = course.title + ' · BravaCode Academy';
  return `<p class="eyebrow">${course.provider}</p><h1>${course.title}</h1><p>${course.format}</p>`;
}

function player(title, url) {
  return `<iframe class="study-video" title="${title}" src="${url}" referrerpolicy="strict-origin-when-cross-origin"
    allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
}

function showHarvard() {
  const index = cs50Lessons.findIndex((_, i) => String(i) === params.get('semana'));
  const week = index < 0 ? 0 : index;
  const lesson = cs50Lessons[week];
  const lessonUrl = course.officialUrl + 'weeks/' + week + '/';
  const topics = cs50Lessons.map((item, i) => `<li><a href="?curso=cs50&amp;semana=${i}" ${week === i ? 'aria-current="page"' : ''}>Semana ${i} · ${item.title}</a></li>`).join('');
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><section aria-labelledby="lesson-title">
    <h2 id="lesson-title">Semana ${week} · ${lesson.title}</h2>
    <figure class="study-player"><div id="lecture-player">${player(lesson.title + ' · CS50, áudio em inglês', 'https://video.cs50.io/' + lesson.video)}</div>
    <figcaption>Vídeo original em inglês de <a href="${course.officialUrl}" lang="en">CS50’s Introduction to Cybersecurity</a>, com David J. Malan (Harvard).
      Exibido sem alterações sob a <a rel="license" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br">licença CC BY-NC-SA 4.0</a>.
      O guia em português é da BravaCode Academy.</figcaption></figure>
    <button type="button" class="quiet-button" id="switch-player">Usar vídeo MP4 nesta página</button>
    <section class="study-panel"><h2>Guia da BravaCode em português</h2><p>${lesson.guide}</p><p><strong>Para pensar</strong></p><p>${lesson.question}</p></section>
    </section><aside><nav aria-label="Aulas do CS50"><h2>Aulas do curso</h2><ol class="study-topics">${topics}</ol></nav>
    <h2>Material oficial</h2><ul class="study-resources">
      <li><a href="https://www.edx.org/learn/cybersecurity/harvard-university-cs50-s-introduction-to-cybersecurity">Transcrições em português na plataforma edX®</a></li>
      <li><a href="${lessonUrl}">Notas e atividade da semana em Harvard</a></li>
      <li><a href="${course.officialUrl}project/">Projeto final do CS50</a></li>
    </ul></aside></div>
    <footer><p class="muted">edX é uma marca registrada da edX LLC. Todos os direitos reservados.</p></footer>`;
  const container = document.querySelector('#lecture-player');
  const original = container.innerHTML;
  const toggle = document.querySelector('#switch-player');
  toggle.addEventListener('click', () => {
    if (container.querySelector('video')) {
      container.innerHTML = original;
      toggle.textContent = 'Usar vídeo MP4 nesta página';
    } else {
      container.innerHTML = `<video class="study-video" controls playsinline preload="none" aria-label="${lesson.title}, áudio em inglês" src="https://cdn.cs50.net/cybersecurity/2023/x/lectures/${week}/lecture${week}-720p.mp4"></video>`;
      toggle.textContent = 'Voltar ao player do CS50';
    }
  });
}

function showHtml() {
  main.innerHTML = courseHeading(course) + `<div class="study-layout"><div>
    <figure class="study-player">${player('Introdução ao HTML · Nielda Karla · áudio em português', 'https://www.youtube-nocookie.com/embed/ijv8-PeLZ_o?hl=pt-BR')}
    <figcaption>Videoaula do canal freeCodeCamp em português.</figcaption></figure>
    <section class="study-panel" aria-labelledby="exercise-title"><h2 id="exercise-title">Prática da BravaCode · Minha primeira página</h2>
    <p>Imagine uma página para divulgar um evento do seu bairro. Use <code>&lt;h1&gt;</code> para o nome do evento e <code>&lt;p&gt;</code> para dizer onde ele vai acontecer.</p>
    <form id="html-exercise"><label for="html-answer">Seu HTML</label>
    <textarea id="html-answer" rows="4" spellcheck="false" placeholder="&lt;h1&gt;&lt;/h1&gt;&#10;&lt;p&gt;&lt;/p&gt;"></textarea>
    <button type="submit">Verificar meu HTML</button></form>
    <p role="status" aria-live="polite" id="html-feedback"></p></section></div>
    <aside><h2>Durante a aula</h2><p>Observe como a instrutora organiza a página com títulos e listas. Quando ela criar um link, repare no que aparece entre as tags e no endereço guardado em <code>href</code>.</p>
    <h2>Material do freeCodeCamp</h2><ul class="study-resources">
      <li><a href="${course.officialUrl}">Currículo e exercícios em português</a></li>
      <li><a href="https://www.freecodecamp.org/portuguese/news/curso-introdutorio-de-html-em-portugues/">Roteiro da videoaula em português</a></li>
      <li><a href="https://www.youtube.com/watch?v=ijv8-PeLZ_o">Assistir no YouTube</a></li>
    </ul></aside></div>`;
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

if (course?.id === 'cs50') showHarvard();
else if (course?.id === 'freecodecamp-html') showHtml();
else main.innerHTML = '<h1>Escolha um curso para estudar</h1><ul>' + openCourses.map(item => `<li><a href="?curso=${item.id}">${item.title}</a></li>`).join('') + '</ul>';
