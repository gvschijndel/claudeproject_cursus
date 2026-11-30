// Tests voor spec 001. Uitvoeren: node --test _work/app/test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Quiz = require('./quiz.js');

const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));

function validQuestion(over) {
  return Object.assign({
    id: 'q-1', topic: 't1', question: 'Vraag?',
    options: ['a', 'b', 'c', 'd'], answer: 2, explanation: 'Omdat.', difficulty: 'easy'
  }, over || {});
}
function smallData(questions) {
  return { topics: [{ id: 't1', name: 'Eén' }, { id: 't2', name: 'Twee' }], questions };
}
function topicOf(count) {
  const qs = [];
  for (let i = 0; i < count; i++) qs.push(validQuestion({ id: 'q-' + i, answer: i % 4 }));
  return Quiz.loadData(smallData(qs)).topics[0];
}
// Deterministische "random" zodat de tests herhaalbaar zijn.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

test('SC-001/SC-002: de vijf onderwerpen met elk 10 makkelijke en 10 moeilijke vragen (FR-001, FR-002)', () => {
  const data = Quiz.loadData(raw);
  assert.deepEqual(data.skipped, []);
  assert.equal(data.topics.length, 5);
  assert.deepEqual(data.topics.map(t => t.name), [
    'Prompten', 'Context en geheugen', 'Betrouwbaarheid en beperkingen',
    'Tools, MCP en agents', 'Veilig en verantwoord gebruik'
  ]);
  data.topics.forEach(t => {
    assert.equal(t.questions.length, 20, t.name);
    assert.equal(Quiz.questionsFor(t, 'easy').length, 10, t.name + ' makkelijk');
    assert.equal(Quiz.questionsFor(t, 'hard').length, 10, t.name + ' moeilijk');
  });
  assert.equal(data.topics.reduce((n, t) => n + t.questions.length, 0), 100);
});

test('SUC-004: elke vraag heeft een niet-lege uitleg en precies één juist antwoord', () => {
  const data = Quiz.loadData(raw);
  data.topics.forEach(t => t.questions.forEach(q => {
    assert.ok(q.explanation.trim().length > 0, q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.equal(q.options.filter(o => o.isCorrect).length, 1, q.id);
  }));
});

test('NFR-002/EC-2: ongeldige en dubbele vragen worden overgeslagen en gemeld', () => {
  const data = Quiz.loadData(smallData([
    validQuestion({ id: 'ok-1' }),
    validQuestion({ id: 'bad-opties', options: ['a', 'b', 'c'] }),
    validQuestion({ id: 'bad-antwoord', answer: 4 }),
    validQuestion({ id: 'bad-uitleg', explanation: '   ' }),
    validQuestion({ id: 'bad-topic', topic: 'bestaat-niet' }),
    validQuestion({ id: 'ok-1' }) // dubbel id
  ]));
  assert.equal(data.topics[0].questions.length, 1);
  assert.deepEqual(data.skipped, ['bad-opties', 'bad-antwoord', 'bad-uitleg', 'bad-topic', 'ok-1']);
});

test('EC-1: een bestand zonder verwachte structuur geeft een fout', () => {
  assert.throws(() => Quiz.loadData({}), /structuur/);
  assert.throws(() => Quiz.loadData(null), /structuur/);
});

test('SC-003/FR-002: een ronde bevat alle vragen van het onderwerp, elk één keer, met vier opties', () => {
  const topic = Quiz.loadData(raw).topics[0];
  const round = Quiz.createRound(topic, 'easy');
  assert.equal(round.questions.length, 10);
  assert.equal(round.level, 'easy');
  assert.deepEqual(round.questions.map(q => q.id).sort(),
    topic.questions.filter(q => q.difficulty === 'easy').map(q => q.id).sort());
  round.questions.forEach(q => {
    assert.equal(q.options.length, 4);
    assert.equal(q.topicId, topic.id);
  });
});

test('EC-3: een onderwerp zonder geldige vragen is niet te starten', () => {
  assert.equal(Quiz.createRound({ id: 't', name: 'Leeg', questions: [] }), null);
});

test('SC-013/FR-012: husselen verandert de volgorde maar niet welke optie juist is', () => {
  const topic = topicOf(10);
  const round = Quiz.createRound(topic, undefined, seeded(7));
  const orders = new Set();
  [1, 2, 3, 4, 5].forEach(seed => orders.add(Quiz.createRound(topic, undefined, seeded(seed)).questions.map(q => q.id).join()));
  assert.ok(orders.size > 1, 'de volgorde moet per start kunnen verschillen');
  round.questions.forEach(q => {
    const original = topic.questions.find(x => x.id === q.id);
    const correctText = original.options.find(o => o.isCorrect).text;
    assert.equal(q.options.filter(o => o.isCorrect).length, 1);
    assert.equal(q.options.find(o => o.isCorrect).text, correctText);
  });
});

test('SC-006/FR-006: voortgang "vraag 3 van 10"', () => {
  const round = Quiz.createRound(topicOf(10));
  Quiz.submitAnswer(round, 0); Quiz.next(round);
  Quiz.submitAnswer(round, 0); Quiz.next(round);
  assert.deepEqual(Quiz.progress(round), { current: 3, total: 10 });
});

test('SC-008/FR-008: goed antwoord wordt direct als goed herkend', () => {
  const round = Quiz.createRound(topicOf(3));
  const q = Quiz.currentQuestion(round);
  const result = Quiz.submitAnswer(round, q.options.findIndex(o => o.isCorrect));
  assert.equal(result.answer.isCorrect, true);
});

test('SC-009/FR-009: fout antwoord geeft ook het juiste antwoord', () => {
  const round = Quiz.createRound(topicOf(3));
  const q = Quiz.currentQuestion(round);
  const correct = q.options.findIndex(o => o.isCorrect);
  const wrong = (correct + 1) % 4;
  const result = Quiz.submitAnswer(round, wrong);
  assert.equal(result.answer.isCorrect, false);
  assert.equal(result.correctIndex, correct);
});

test('SC-010/FR-010: uitleg bij elk antwoord, goed of fout', () => {
  const round = Quiz.createRound(topicOf(3));
  const q = Quiz.currentQuestion(round);
  const correct = q.options.findIndex(o => o.isCorrect);
  assert.equal(Quiz.submitAnswer(round, correct).explanation, 'Omdat.');
  Quiz.next(round);
  const q2 = Quiz.currentQuestion(round);
  const wrong = (q2.options.findIndex(o => o.isCorrect) + 1) % 4;
  assert.equal(Quiz.submitAnswer(round, wrong).explanation, 'Omdat.');
});

test('SC-005/EC-4/FR-005: een ingediend antwoord kan niet meer wijzigen', () => {
  const round = Quiz.createRound(topicOf(3));
  const first = Quiz.submitAnswer(round, 1);
  assert.ok(first);
  assert.equal(Quiz.submitAnswer(round, 2), null);
  assert.equal(Quiz.submitAnswer(round, 1), null);
  assert.equal(round.answers.length, 1);
  assert.equal(round.answers[0].chosenOption, 1);
});

test('FR-004: alleen een geldige optie telt als antwoord', () => {
  const round = Quiz.createRound(topicOf(3));
  assert.equal(Quiz.submitAnswer(round, -1), null);
  assert.equal(Quiz.submitAnswer(round, 4), null);
  assert.equal(Quiz.submitAnswer(round, 'a'), null);
  assert.equal(round.answers.length, 0);
});

test('SC-012/FR-011: doorgaan zonder antwoord kan niet, mét antwoord wel (SC-011)', () => {
  const round = Quiz.createRound(topicOf(3));
  assert.equal(Quiz.next(round), false);
  assert.equal(round.index, 0);
  Quiz.submitAnswer(round, 0);
  assert.equal(Quiz.next(round), true);
  assert.equal(round.index, 1);
});

test('SC-007/FR-007: na de laatste vraag is de ronde afgerond', () => {
  const round = Quiz.createRound(topicOf(10));
  for (let i = 0; i < 10; i++) {
    assert.equal(round.status, 'in_progress');
    Quiz.submitAnswer(round, 0);
    Quiz.next(round);
  }
  assert.equal(round.status, 'completed');
  assert.equal(round.answers.length, 10);
  assert.equal(Quiz.submitAnswer(round, 0), null);
});

test('SC-014/FR-013: een quiz kan midden in worden afgebroken', () => {
  const round = Quiz.createRound(topicOf(10));
  Quiz.submitAnswer(round, 0); Quiz.next(round);
  Quiz.abort(round);
  assert.equal(round.status, 'aborted');
  assert.equal(Quiz.submitAnswer(round, 0), null);
  assert.equal(Quiz.next(round), false);
});

test('shuffle verandert de invoer niet en behoudt alle elementen', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const out = Quiz.shuffle(input, seeded(3));
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(out.slice().sort(), input);
});
