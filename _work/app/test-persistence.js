// Tests voor het bewaren en terugzetten van resultaten (logica). Uitvoeren: node --test _work/app
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Quiz = require('./quiz.js');

const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));
const topics = Quiz.loadData(raw).topics;

function res(topicId, level, correct, total) {
  return { topicId, level, correctCount: correct, totalCount: total, percentage: Math.round(correct / total * 100), rating: 'x', wrong: [{ text: 'geheim' }], correct: [] };
}
function stored(over) {
  return JSON.stringify(Object.assign({
    version: 1, level: 'hard',
    results: { 'prompting:easy': { topicId: 'prompting', level: 'easy', correctCount: 8, totalCount: 10 } }
  }, over || {}));
}

test('bewaren en terugzetten geeft dezelfde scores en hetzelfde niveau terug', () => {
  const results = {
    'prompting:easy': res('prompting', 'easy', 8, 10),
    'context:mix': res('context', 'mix', 5, 10)
  };
  const text = Quiz.serializeState({ level: 'mix', results });
  const back = Quiz.restoreState(text, topics);
  assert.equal(back.level, 'mix');
  assert.equal(back.restoredCount, 2);
  assert.equal(back.ignoredCount, 0);
  assert.equal(back.results['prompting:easy'].correctCount, 8);
  assert.equal(back.results['prompting:easy'].totalCount, 10);
  assert.equal(back.results['prompting:easy'].percentage, 80);
  assert.equal(back.results['context:mix'].correctCount, 5);
});

test('er worden alleen scores bewaard, geen vragen of antwoorden', () => {
  const text = Quiz.serializeState({ level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } });
  const parsed = JSON.parse(text);
  assert.deepEqual(Object.keys(parsed).sort(), ['level', 'results', 'version']);
  assert.deepEqual(Object.keys(parsed.results['prompting:easy']).sort(), ['correctCount', 'level', 'topicId', 'totalCount']);
  assert.ok(!text.includes('geheim'), 'geen vraag- of antwoordtekst in de opslag');
});

test('percentage en beoordeling worden bij het terugzetten opnieuw berekend', () => {
  const text = stored({ results: { 'prompting:easy': { topicId: 'prompting', level: 'easy', correctCount: 1, totalCount: 10, percentage: 100, rating: 'Uitstekend' } } });
  const r = Quiz.restoreState(text, topics).results['prompting:easy'];
  assert.equal(r.percentage, 10);
  assert.equal(r.rating, 'Herhaal dit onderwerp');
});

test('niets bewaard of onleesbaar: een lege toestand, zonder fout', () => {
  [null, undefined, '', '{kapot', '[]', '"tekst"', 'null', '123'].forEach(input => {
    const back = Quiz.restoreState(input, topics);
    assert.deepEqual(back.results, {}, String(input));
    assert.equal(back.restoredCount, 0);
    assert.equal(back.level, null);
  });
});

test('een andere versie van de opslag wordt genegeerd', () => {
  assert.equal(Quiz.restoreState(stored({ version: 2 }), topics).restoredCount, 0);
  assert.equal(Quiz.restoreState(stored({ version: undefined }), topics).restoredCount, 0);
});

test('ongeldige onderdelen worden genegeerd en geteld; geldige blijven staan', () => {
  const good = { topicId: 'prompting', level: 'easy', correctCount: 8, totalCount: 10 };
  const text = stored({
    results: {
      'prompting:easy': good,
      'bestaatniet:easy': { topicId: 'bestaatniet', level: 'easy', correctCount: 1, totalCount: 10 },
      'context:extreem': { topicId: 'context', level: 'extreem', correctCount: 1, totalCount: 10 },
      'tools:hard': { topicId: 'tools', level: 'easy', correctCount: 1, totalCount: 10 },   // sleutel klopt niet met inhoud
      'reliability:easy': { topicId: 'reliability', level: 'easy', correctCount: 11, totalCount: 10 },
      'responsible:easy': { topicId: 'responsible', level: 'easy', correctCount: -1, totalCount: 10 },
      'context:easy': { topicId: 'context', level: 'easy', correctCount: 1.5, totalCount: 10 },
      'context:hard': { topicId: 'context', level: 'hard', correctCount: 0, totalCount: 0 },
      'tools:easy': { topicId: 'tools', level: 'easy', correctCount: 5, totalCount: 11 },    // meer dan 10 vragen kan niet
      'tools:mix': 'tekst',
      'responsible:mix': null
    }
  });
  const back = Quiz.restoreState(text, topics);
  assert.deepEqual(Object.keys(back.results), ['prompting:easy']);
  assert.equal(back.restoredCount, 1);
  assert.equal(back.ignoredCount, 10);
});

test('een ongeldig niveau wordt genegeerd, de resultaten blijven', () => {
  const back = Quiz.restoreState(stored({ level: 'extreem' }), topics);
  assert.equal(back.level, null);
  assert.equal(back.restoredCount, 1);
});

test('teruggezette resultaten werken in de voortgang, inclusief het zwakste onderwerp', () => {
  const text = Quiz.serializeState({
    level: 'easy',
    results: { 'prompting:easy': res('prompting', 'easy', 9, 10), 'context:easy': res('context', 'easy', 4, 10) }
  });
  const back = Quiz.restoreState(text, topics);
  const progress = Quiz.buildProgress(Quiz.unitsFor(topics, 'easy'), back.results);
  assert.equal(progress[0].status, 'done');
  assert.equal(progress[0].correctCount, 9);
  assert.deepEqual(progress.filter(p => p.isWeakest).map(p => p.topicId), ['context:easy']);
});

test('een onderwerp dat niet meer in het vragenbestand staat, wordt genegeerd', () => {
  const fewer = topics.filter(t => t.id !== 'prompting');
  const back = Quiz.restoreState(stored(), fewer);
  assert.equal(back.restoredCount, 0);
  assert.equal(back.ignoredCount, 1);
});

test('de bewaarde gegevens blijven klein, ook als alle 15 eenheden zijn afgerond', () => {
  const results = {};
  topics.forEach(t => Quiz.LEVELS.forEach(l => { results[Quiz.unitId(t.id, l)] = res(t.id, l, 7, 10); }));
  assert.equal(Object.keys(results).length, 15);
  const text = Quiz.serializeState({ level: 'mix', results });
  assert.ok(text.length < 5000, 'minder dan 5 KB, nu ' + text.length + ' tekens');
  assert.equal(Quiz.restoreState(text, topics).restoredCount, 15);
});
