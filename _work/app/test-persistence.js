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

// --- Samenvoegen bij het schrijven (review-punt 1) ---------------------------------------------

function storedWith(results) {
  return JSON.stringify({ version: 1, level: 'easy', results });
}
function merged(storedText, state, touched) {
  const m = Quiz.mergeState(storedText, state, touched);
  return Object.assign({}, m, { parsed: m.text ? JSON.parse(m.text) : null });
}

test('samenvoegen: er is nog niets bewaard, dus alleen de afgeronde eenheden worden geschreven', () => {
  const state = { level: 'hard', results: { 'prompting:easy': res('prompting', 'easy', 8, 10), 'context:easy': res('context', 'easy', 3, 10) } };
  const m = merged(null, state, { 'prompting:easy': true });
  assert.equal(m.blocked, false);
  assert.deepEqual(Object.keys(m.parsed.results), ['prompting:easy']);
  assert.equal(m.parsed.level, 'hard');
  assert.equal(m.parsed.version, 1);
});

test('samenvoegen: resultaten uit een ander tabblad blijven bewaard', () => {
  const stored = storedWith({ 'context:easy': { topicId: 'context', level: 'easy', correctCount: 6, totalCount: 10 } });
  const state = { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } };
  const m = merged(stored, state, { 'prompting:easy': true });
  assert.deepEqual(Object.keys(m.parsed.results).sort(), ['context:easy', 'prompting:easy']);
  assert.equal(m.parsed.results['context:easy'].correctCount, 6);
});

test('samenvoegen: eenheden die niet in deze sessie zijn afgerond overschrijven niets', () => {
  // in het geheugen staat een oude score voor "context:easy", maar een ander tabblad heeft een nieuwere bewaard
  const stored = storedWith({ 'context:easy': { topicId: 'context', level: 'easy', correctCount: 9, totalCount: 10 } });
  const state = { level: 'easy', results: { 'context:easy': res('context', 'easy', 2, 10), 'prompting:easy': res('prompting', 'easy', 8, 10) } };
  const m = merged(stored, state, { 'prompting:easy': true });
  assert.equal(m.parsed.results['context:easy'].correctCount, 9, 'de nieuwere bewaarde score blijft staan');
});

test('samenvoegen: een in deze sessie afgeronde eenheid vervangt de bewaarde score', () => {
  const stored = storedWith({ 'prompting:easy': { topicId: 'prompting', level: 'easy', correctCount: 5, totalCount: 10 } });
  const state = { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 9, 10) } };
  const m = merged(stored, state, { 'prompting:easy': true });
  assert.equal(m.parsed.results['prompting:easy'].correctCount, 9);
});

test('samenvoegen: onderdelen die bij het terugzetten genegeerd werden, blijven in de opslag staan', () => {
  const stored = storedWith({
    'oudonderwerp:easy': { topicId: 'oudonderwerp', level: 'easy', correctCount: 4, totalCount: 10 }, // onderwerp bestaat nu niet
    'context:easy': { topicId: 'context', level: 'easy', correctCount: 6, totalCount: 10 }
  });
  assert.equal(Quiz.restoreState(stored, topics).ignoredCount, 1, 'bij het terugzetten genegeerd');
  const m = merged(stored, { level: 'easy', results: {} }, {});
  assert.ok('oudonderwerp:easy' in m.parsed.results, 'maar niet weggegooid bij het opslaan');
});

test('samenvoegen: bewaarde gegevens van een andere versie worden niet overschreven', () => {
  const foreign = JSON.stringify({ version: 2, level: 'easy', results: { x: 1 } });
  assert.equal(Quiz.hasOtherVersion(foreign), true);
  const m = Quiz.mergeState(foreign, { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } }, { 'prompting:easy': true });
  assert.equal(m.blocked, true);
  assert.equal(m.text, null);
});

test('samenvoegen: kapotte of ontbrekende gegevens worden wel vervangen', () => {
  ['{kapot', '[1,2]', '"tekst"', 'null', '{}', '', null, undefined].forEach(input => {
    assert.equal(Quiz.hasOtherVersion(input), false, String(input));
    const m = Quiz.mergeState(input, { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } }, { 'prompting:easy': true });
    assert.equal(m.blocked, false, String(input));
    assert.deepEqual(Object.keys(JSON.parse(m.text).results), ['prompting:easy'], String(input));
  });
});

test('samenvoegen: het gekozen niveau is altijd dat van deze sessie, ook zonder afgeronde eenheden', () => {
  const stored = storedWith({ 'context:easy': { topicId: 'context', level: 'easy', correctCount: 6, totalCount: 10 } });
  const m = merged(stored, { level: 'mix', results: {} }, {});
  assert.equal(m.parsed.level, 'mix');
  assert.equal(m.parsed.results['context:easy'].correctCount, 6);
});

test('wat is samengevoegd kan weer worden teruggezet', () => {
  const stored = storedWith({ 'context:easy': { topicId: 'context', level: 'easy', correctCount: 6, totalCount: 10 } });
  const m = merged(stored, { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } }, { 'prompting:easy': true });
  const back = Quiz.restoreState(m.text, topics);
  assert.equal(back.restoredCount, 2);
  assert.equal(back.ignoredCount, 0);
});

test('een niet-numerieke of vreemde versie telt ook als "andere versie" en wordt niet overschreven', () => {
  ['{"version":"2"}', '{"version":null}', '{"version":[1]}', '{"version":2.5}', '{"version":0}', '{"version":false}'].forEach(text => {
    assert.equal(Quiz.hasOtherVersion(text), true, text);
    const m = Quiz.mergeState(text, { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } }, { 'prompting:easy': true });
    assert.equal(m.blocked, true, text);
    assert.equal(m.text, null, text);
  });
});

test('een object zonder versie of met onze versie telt niet als "andere versie"', () => {
  ['{}', '{"results":{}}', '{"version":1}'].forEach(text => {
    assert.equal(Quiz.hasOtherVersion(text), false, text);
  });
});

test('onze versie maar verder onbruikbare gegevens blokkeren niet en worden vervangen', () => {
  ['{"version":1}', '{"version":1,"results":[]}', '{"version":1,"results":"tekst"}', '{"version":1,"results":null}', '{"version":1,"level":"x","results":{"a":1,"b":null}}'].forEach(text => {
    assert.equal(Quiz.hasOtherVersion(text), false, text);
    const m = Quiz.mergeState(text, { level: 'easy', results: { 'prompting:easy': res('prompting', 'easy', 8, 10) } }, { 'prompting:easy': true });
    assert.equal(m.blocked, false, text);
    const parsed = JSON.parse(m.text);
    assert.equal(parsed.version, 1, text);
    assert.ok(parsed.results['prompting:easy'], text);
    assert.ok(!('a' in parsed.results) && !('b' in parsed.results), 'onbruikbare onderdelen worden niet meegenomen: ' + text);
  });
});

test('een tekstwaarde "1" als versie telt als andere versie, net als null: ze zijn niet onze versie 1', () => {
  assert.equal(Quiz.hasOtherVersion('{"version":"1"}'), true);
  assert.equal(Quiz.hasOtherVersion('{"version":null}'), true);
  assert.equal(Quiz.hasOtherVersion('{"version":1}'), false);
});
