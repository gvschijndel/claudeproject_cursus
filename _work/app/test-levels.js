// Tests voor de niveaus makkelijk, moeilijk en mix. Uitvoeren: node --test _work/app
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Quiz = require('./quiz.js');

const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));
const topics = () => Quiz.loadData(raw).topics;

function q(id, difficulty, over) {
  return Object.assign({
    id, topic: 't1', difficulty, question: 'Vraag ' + id + '?',
    options: ['a', 'b', 'c', 'd'], answer: 1, explanation: 'Omdat.'
  }, over || {});
}
function topicWith(easy, hard) {
  const questions = [];
  for (let i = 0; i < easy; i++) questions.push(q('e-' + i, 'easy'));
  for (let i = 0; i < hard; i++) questions.push(q('h-' + i, 'hard'));
  return Quiz.loadData({ topics: [{ id: 't1', name: 'Eén' }], questions }).topics[0];
}
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const countBy = (round, d) => round.questions.filter(x => x.difficulty === d).length;

test('een vraag zonder geldig niveau is ongeldig en wordt overgeslagen', () => {
  const data = Quiz.loadData({
    topics: [{ id: 't1', name: 'Eén' }],
    questions: [
      q('ok', 'easy'),
      q('geen', undefined),
      q('raar', 'medium'),
      q('mix', 'mix') // "mix" is een niveau voor de quiz, geen moeilijkheid van een vraag
    ]
  });
  assert.equal(data.topics[0].questions.length, 1);
  assert.deepEqual(data.skipped, ['geen', 'raar', 'mix']);
});

test('het bestand heeft per onderwerp 10 makkelijke en 10 moeilijke vragen', () => {
  topics().forEach(t => {
    assert.equal(Quiz.questionsFor(t, 'easy').length, 10, t.id + ' easy');
    assert.equal(Quiz.questionsFor(t, 'hard').length, 10, t.id + ' hard');
  });
});

test('Makkelijk: tien makkelijke vragen en niets anders', () => {
  topics().forEach(t => {
    const round = Quiz.createRound(t, 'easy');
    assert.equal(round.level, 'easy');
    assert.equal(round.questions.length, 10);
    assert.equal(countBy(round, 'easy'), 10);
  });
});

test('Moeilijk: tien moeilijke vragen en niets anders', () => {
  topics().forEach(t => {
    const round = Quiz.createRound(t, 'hard');
    assert.equal(round.level, 'hard');
    assert.equal(round.questions.length, 10);
    assert.equal(countBy(round, 'hard'), 10);
  });
});

test('Mix: tien vragen, vijf makkelijke en vijf moeilijke, elke vraag één keer', () => {
  topics().forEach(t => {
    const round = Quiz.createRound(t, 'mix');
    assert.equal(round.level, 'mix');
    assert.equal(round.questions.length, 10);
    assert.equal(countBy(round, 'easy'), 5);
    assert.equal(countBy(round, 'hard'), 5);
    assert.equal(new Set(round.questions.map(x => x.id)).size, 10);
    round.questions.forEach(x => assert.equal(x.topicId, t.id));
  });
});

test('Mix: de vijf makkelijke en vijf moeilijke staan door elkaar en kunnen per start verschillen', () => {
  const t = topics()[0];
  const selections = new Set();
  const orders = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const round = Quiz.createRound(t, 'mix', seeded(seed));
    selections.add(round.questions.map(x => x.id).sort().join());
    orders.add(round.questions.map(x => x.difficulty[0]).join(''));
  }
  assert.ok(selections.size > 1, 'andere vragen per start');
  assert.ok(orders.size > 1, 'andere volgorde van makkelijk/moeilijk per start');
});

test('een quiz heeft nooit meer dan 10 vragen', () => {
  const t = topicWith(20, 20);
  ['easy', 'hard', 'mix', undefined].forEach(level => {
    const round = Quiz.createRound(t, level);
    assert.ok(round.questions.length <= 10, String(level));
  });
});

test('Mix vult aan vanaf de andere kant als een niveau te weinig vragen heeft', () => {
  const t = topicWith(2, 12);
  const round = Quiz.createRound(t, 'mix');
  assert.equal(round.questions.length, 10);
  assert.equal(countBy(round, 'easy'), 2);
  assert.equal(countBy(round, 'hard'), 8);
});

test('Mix en korte onderwerpen: nooit meer vragen dan er zijn', () => {
  const t = topicWith(2, 3);
  assert.equal(Quiz.createRound(t, 'mix').questions.length, 5);
  assert.equal(Quiz.createRound(t, 'easy').questions.length, 2);
  assert.equal(Quiz.createRound(t, 'hard').questions.length, 3);
});

test('een niveau zonder vragen is niet te starten', () => {
  const t = topicWith(3, 0);
  assert.equal(Quiz.createRound(t, 'hard'), null);
  assert.ok(Quiz.createRound(t, 'easy'));
});

test('het juiste antwoord blijft bij zijn optie, ook in een mix', () => {
  const t = topics()[1];
  const round = Quiz.createRound(t, 'mix', seeded(5));
  round.questions.forEach(x => {
    assert.equal(x.options.filter(o => o.isCorrect).length, 1);
    const original = t.questions.find(y => y.id === x.id);
    assert.equal(x.options.find(o => o.isCorrect).text, original.options.find(o => o.isCorrect).text);
  });
});

test('roundQuestionCount: 10 voor alle niveaus bij de echte vragen', () => {
  topics().forEach(t => ['easy', 'hard', 'mix'].forEach(l => assert.equal(Quiz.roundQuestionCount(t, l), 10)));
  assert.equal(Quiz.roundQuestionCount(topicWith(2, 3), 'mix'), 5);
});

test('unitsFor en unitId: een eenheid per onderwerp en niveau', () => {
  const units = Quiz.unitsFor(topics(), 'hard');
  assert.equal(units.length, 5);
  assert.equal(units[0].id, 'prompting:hard');
  assert.equal(units[0].topicId, 'prompting');
  assert.equal(units[0].count, 10);
  assert.equal(Quiz.unitId('prompting', 'mix'), 'prompting:mix');
});

test('het resultaat noemt het niveau', () => {
  const round = Quiz.createRound(topics()[0], 'hard');
  round.questions.forEach(() => { Quiz.submitAnswer(round, 0); Quiz.next(round); });
  const r = Quiz.getResult(round);
  assert.equal(r.level, 'hard');
  assert.equal(r.totalCount, 10);
});

test('voortgang is per niveau: een resultaat bij Makkelijk telt niet voor Moeilijk of Mix', () => {
  const ts = topics();
  const results = { 'prompting:easy': { correctCount: 8, totalCount: 10, percentage: 80 } };
  const easy = Quiz.buildProgress(Quiz.unitsFor(ts, 'easy'), results);
  const hard = Quiz.buildProgress(Quiz.unitsFor(ts, 'hard'), results);
  const mix = Quiz.buildProgress(Quiz.unitsFor(ts, 'mix'), results);
  assert.equal(easy[0].status, 'done');
  assert.ok(hard.every(p => p.status === 'not_done'));
  assert.ok(mix.every(p => p.status === 'not_done'));
});

test('het zwakste onderwerp wordt binnen één niveau bepaald', () => {
  const ts = topics();
  const results = {
    'prompting:easy': { correctCount: 9, totalCount: 10, percentage: 90 },
    'context:easy': { correctCount: 5, totalCount: 10, percentage: 50 },
    // een lage score bij Moeilijk mag het zwakste onderwerp bij Makkelijk niet veranderen
    'prompting:hard': { correctCount: 1, totalCount: 10, percentage: 10 }
  };
  const easy = Quiz.buildProgress(Quiz.unitsFor(ts, 'easy'), results);
  assert.deepEqual(easy.filter(p => p.isWeakest).map(p => p.topicId), ['context:easy']);
  const hard = Quiz.buildProgress(Quiz.unitsFor(ts, 'hard'), results);
  assert.ok(hard.every(p => !p.isWeakest), 'één afgerond onderwerp bij Moeilijk: geen zwakste');
});
