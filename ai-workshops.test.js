import test from 'node:test';
import assert from 'node:assert/strict';
import { courseLessons } from './courses.js';
import { editorialRoute, matchesWorkshopSearch, workshopsMarkup } from './ai-workshops.js';

test('uma autorização pendente interrompe a triagem, mesmo com texto disponível', () => {
  for (const permission of ['pendente', '', 'desconhecida']) {
    assert.equal(editorialRoute(permission, 'Legenda pronta.'), 'revisar');
    assert.equal(editorialRoute(permission, ''), 'revisar');
  }
  assert.equal(editorialRoute('confirmada', ' \n'), 'transcrever');
  assert.equal(editorialRoute('confirmada', ' Pauta de sábado. '), 'rascunho');
});

test('as oficinas encontram termos sem acento e usam o progresso das aulas existentes', () => {
  for (const term of ['n8n', 'automacao Docker', 'portfolio', 'redes neurais', 'IBM', 'MCP']) {
    assert.equal(matchesWorkshopSearch(term), true, term);
  }
  assert.equal(matchesWorkshopSearch('cerâmica'), false);
  const lessons = new Map(courseLessons.map(item => [item.id, item]));
  const markup = workshopsMarkup(lessons, ['llm-02', 'python-01']);
  assert.equal(markup.match(/class="workshop-stage"/g).length, 5);
  assert.equal(markup.match(/class="workshop-check"/g).length, 12);
  assert.equal(markup.match(/· Concluída/g).length, 1);
  for (const [, id] of markup.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(lessons.has(id) || ['cursos', 'trilha-arquitetura-ia'].includes(id), id);
  }
});
