// Tests voor spec 002 (eindscore en voortgang). Uitvoeren: node --test _work/app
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
  return { topics: [{ id: 't1', name: 'Eén' }], questions };
}
function topics5() {
  return Quiz.loadData(raw).topics;
}

// Speelt een ronde uit met precies `correct` goede antwoorden.
function playRound(topic, correct) {
  const round = Quiz.createRound(topic, 'easy');
  round.questions.forEach((q, i) => {
    const correctIdx = q.options.findIndex(o => o.isCorrect);
    Quiz.submitAnswer(round, i < correct ? correctIdx : (correctIdx + 1) % 4);
    Quiz.next(round);
  });
  return round;
}
function res(correct, total) {
  return { correctCount: correct, totalCount: total, percentage: Math.round(correct / total * 100) };
}
const T = id => ({ id, name: id, questions: [] });

test('SC-001/SC-002 (FR-001, FR-002): "8 van 10 goed" is 80%; 10 van 10 is 100%', () => {
  const t = topics5()[0];
  const r8 = Quiz.getResult(playRound(t, 8));
  assert.equal(r8.correctCount, 8);
  assert.equal(r8.totalCount, 10);
  assert.equal(r8.percentage, 80);
  assert.equal(Quiz.getResult(playRound(t, 10)).percentage, 100);
});

test('SC-003 (FR-003): beoordeling bij het percentage, inclusief de grenzen 90/70/50', () => {
  const t = topics5()[0];
  const expected = [
    [10, 100, 'Uitstekend'], [9, 90, 'Uitstekend'],
    [8, 80, 'Goed bezig'], [7, 70, 'Goed bezig'],
    [5, 50, 'Voldoende, er valt nog winst te halen'],
    [4, 40, 'Herhaal dit onderwerp']
  ];
  expected.forEach(([good, pct, rating]) => {
    const r = Quiz.getResult(playRound(t, good));
    assert.equal(r.percentage, pct, good + ' goed');
    assert.equal(r.rating, rating, good + ' goed');
  });
});

test('NFR-002: score, percentage en beoordeling kloppen met de antwoorden', () => {
  const t = topics5()[1];
  for (let good = 0; good <= 10; good++) {
    const round = playRound(t, good);
    const r = Quiz.getResult(round);
    assert.equal(r.correctCount, round.answers.filter(a => a.isCorrect).length);
    assert.equal(r.correctCount, good);
    assert.equal(r.wrong.length + r.correct.length, 10);
    assert.equal(r.rating, Quiz.ratingFor(good * 10));
  }
});

test('SC-004 (FR-004): foute vragen met gegeven antwoord, juist antwoord en uitleg', () => {
  const r = Quiz.getResult(playRound(topics5()[0], 8));
  assert.equal(r.wrong.length, 2);
  r.wrong.forEach(item => {
    assert.ok(item.text && item.chosenText && item.correctText && item.explanation);
    assert.notEqual(item.chosenText, item.correctText);
    assert.equal(item.isCorrect, false);
  });
});

test('SC-005: alles goed geeft geen lijst van foute vragen', () => {
  const r = Quiz.getResult(playRound(topics5()[0], 10));
  assert.equal(r.wrong.length, 0);
  assert.equal(r.correct.length, 10);
});

test('SC-006 (FR-005): goed beantwoorde vragen terugkijken met antwoord en uitleg', () => {
  const r = Quiz.getResult(playRound(topics5()[0], 8));
  assert.equal(r.correct.length, 8);
  r.correct.forEach(item => {
    assert.equal(item.chosenText, item.correctText);
    assert.ok(item.explanation);
  });
});

test('EC-3: alles fout geeft 0%, "Herhaal dit onderwerp" en geen goede vragen', () => {
  const r = Quiz.getResult(playRound(topics5()[0], 0));
  assert.equal(r.percentage, 0);
  assert.equal(r.rating, 'Herhaal dit onderwerp');
  assert.equal(r.wrong.length, 10);
  assert.equal(r.correct.length, 0);
});

test('SC-007 (FR-006): een lopende of afgebroken ronde heeft geen resultaat', () => {
  const running = Quiz.createRound(topics5()[0], 'easy');
  Quiz.submitAnswer(running, 0);
  Quiz.next(running);
  assert.equal(Quiz.getResult(running), null);
  Quiz.abort(running);
  assert.equal(Quiz.getResult(running), null);
});

test('EC-2: laatste vraag beantwoord en dan stoppen telt als afgerond', () => {
  const round = Quiz.createRound(topics5()[0], 'easy');
  round.questions.forEach((q, i) => {
    Quiz.submitAnswer(round, 0);
    if (i < round.questions.length - 1) Quiz.next(round);
  });
  assert.equal(round.status, 'completed');
  assert.equal(Quiz.isFinished(round), false); // het eindscherm is nog niet bekeken
  Quiz.abort(round);                            // "stoppen" na de laatste feedback
  assert.equal(round.status, 'completed');
  assert.ok(Quiz.getResult(round));
});

test('EC-7: bij een overgeslagen vraag gaat de score uit van het werkelijke aantal', () => {
  const questions = [];
  for (let i = 0; i < 9; i++) questions.push(validQuestion({ id: 'g-' + i }));
  questions.push(validQuestion({ id: 'kapot', options: ['a'] }));
  const round = Quiz.createRound(Quiz.loadData(smallData(questions)).topics[0]);
  round.questions.forEach((q, i) => {
    const c = q.options.findIndex(o => o.isCorrect);
    Quiz.submitAnswer(round, i < 7 ? c : (c + 1) % 4);
    Quiz.next(round);
  });
  const r = Quiz.getResult(round);
  assert.equal(r.totalCount, 9);
  assert.equal(r.correctCount, 7);
  assert.equal(r.percentage, 78);
});

test('SC-008/SC-009 (FR-007, FR-008): voortgang per onderwerp en "nog niet gedaan"', () => {
  const topics = ['a', 'b', 'c', 'd', 'e'].map(T);
  const p = Quiz.buildProgress(topics, { a: res(8, 10) });
  assert.equal(p[0].status, 'done');
  assert.equal(p[0].correctCount, 8);
  assert.equal(p[0].totalCount, 10);
  assert.deepEqual(p.slice(1).map(x => x.status), ['not_done', 'not_done', 'not_done', 'not_done']);
});

test('SC-010 (FR-009): het zwakste onderwerp wordt gemarkeerd', () => {
  const p = Quiz.buildProgress(['a', 'b'].map(T), { a: res(8, 10), b: res(5, 10) });
  assert.equal(p.find(x => x.topicId === 'a').isWeakest, false);
  assert.equal(p.find(x => x.topicId === 'b').isWeakest, true);
});

test('SC-011: bij één afgerond onderwerp geen zwakste', () => {
  const p = Quiz.buildProgress(['a', 'b', 'c'].map(T), { a: res(2, 10) });
  assert.ok(p.every(x => !x.isWeakest));
});

test('SC-012: bij een gelijke laagste score worden alle betrokken onderwerpen gemarkeerd', () => {
  const p = Quiz.buildProgress(['a', 'b', 'c'].map(T), { a: res(5, 10), b: res(5, 10), c: res(9, 10) });
  assert.deepEqual(p.map(x => x.isWeakest), [true, true, false]);
});

test('SC-014/EC-5: bij gelijke scores overal geen zwakste', () => {
  const p = Quiz.buildProgress(['a', 'b'].map(T), { a: res(8, 10), b: res(8, 10) });
  assert.ok(p.every(x => !x.isWeakest));
});

test('SC-013 (FR-010): bij opnieuw doen telt alleen de laatst afgeronde ronde', () => {
  const results = { a: res(5, 10) };
  results.a = res(9, 10); // de app vervangt het resultaat per onderwerp
  const p = Quiz.buildProgress(['a', 'b'].map(T), results);
  assert.equal(p[0].correctCount, 9);
});

test('EC-4: alle onderwerpen afgerond, geen "nog niet gedaan" en zwakste gemarkeerd', () => {
  const topics = ['a', 'b', 'c', 'd', 'e'].map(T);
  const results = { a: res(9, 10), b: res(8, 10), c: res(7, 10), d: res(4, 10), e: res(6, 10) };
  const p = Quiz.buildProgress(topics, results);
  assert.ok(p.every(x => x.status === 'done'));
  assert.deepEqual(p.filter(x => x.isWeakest).map(x => x.topicId), ['d']);
});
