import test from 'node:test';
import assert from 'node:assert/strict';
import { courseLessons } from './courses.js';
import { architectureMarkup, isArchitectureLesson, reviewArchitectureCase } from './ai-architecture.js';

test('a trilha usa quatro aulas publicadas e reconhece o progresso existente', () => {
  const lessons = new Map(courseLessons.map(lesson => [lesson.id, lesson]));
  const pathway = courseLessons.filter(lesson => isArchitectureLesson(lesson.id));
  assert.equal(pathway.length, 4);
  const markup = architectureMarkup(lessons, ['rag-04', 'python-01']);
  for (const lesson of pathway) assert.ok(markup.includes('href="#' + lesson.id + '"'));
  assert.equal(markup.match(/· Concluída/g)?.length, 1);
});

test('a resposta de matrícula exige fonte, consulta e decisão compatíveis com cada caso', () => {
  for (const [id, source, action, evidence] of [
    ['horario', 'agenda', 'informar', 'quarta-feira, às 19h'],
    ['troca', 'trocas', 'revisar', 'secretaria avalia'],
    ['falha', 'agenda', 'aguardar', 'consulta de matrícula está indisponível'],
  ]) {
    const expected = reviewArchitectureCase(id, source, true, action);
    assert.match(expected, /^Decisão correta/);
    assert.ok(expected.includes(evidence));
    assert.match(reviewArchitectureCase(id, '', true, action), /^Reveja a fonte/);
    assert.match(reviewArchitectureCase(id, source, false, action), /^Consulte a matrícula/);
    for (const other of ['informar', 'revisar', 'aguardar'].filter(choice => choice !== action)) {
      assert.doesNotMatch(reviewArchitectureCase(id, source, true, other), /^Decisão correta/);
    }
  }
});
