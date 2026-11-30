// UI-tests voor het bewaren van resultaten, tegen een nagebootste DOM en localStorage (geen browser).
// Een "nieuwe sessie" is hier: app.js opnieuw laden met dezelfde opslag. Uitvoeren: node --test _work/app
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { El, FakeStorage } = require('./fake-dom.js');

const KEY = 'claude-quiz-state-v1';
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));
global.Quiz = require('./quiz.js');
global.fetch = async () => ({ ok: true, status: 200, json: async () => raw });

let app;
// Start de app (opnieuw) met een gegeven opslag: een nieuwe pagina, een nieuwe sessie.
async function startSession(storage) {
  app = new El('main');
  global.document = { getElementById: () => app, createElement: t => new El(t), body: new El('body') };
  global.window = { matchMedia: () => ({ matches: false }), localStorage: storage };
  delete require.cache[require.resolve('./app.js')];
  require('./app.js');
  await new Promise(r => setTimeout(r, 5));
}
const buttons = (cls) => app.all(n => n.tag === 'button' && (!cls || n.className.split(' ').includes(cls)));
const byText = (txt) => app.all(n => n.tag === 'button' && n.textContent.includes(txt))[0];
const notices = () => app.all(n => n.className.split(' ').includes('notice')).map(n => n.textContent);

function playTopic(index) {
  buttons('topic')[index].click();
  for (let i = 0; i < 10; i++) {
    buttons('option')[0].click();
    (byText('Volgende vraag') || byText('Afronden')).click();
  }
  byText('Kies een nieuw onderwerp').click();
}

test('een afgeronde quiz wordt bewaard en in een nieuwe sessie teruggezet', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  assert.equal(storage.getItem(KEY), null, 'nog niets bewaard bij de start');
  assert.ok(buttons('topic').every(b => /nog niet gedaan/.test(b.textContent)));

  playTopic(0);
  const saved = JSON.parse(storage.getItem(KEY));
  assert.deepEqual(Object.keys(saved.results), ['prompting:easy']);
  assert.equal(saved.results['prompting:easy'].totalCount, 10);
  const scoreText = buttons('topic')[0].textContent.match(/(\d+) van 10 goed/)[0];

  // Nieuwe sessie
  await startSession(storage);
  assert.match(buttons('topic')[0].textContent, new RegExp(scoreText), 'dezelfde score terug');
  assert.ok(notices().some(t => /teruggezet \(1\)/.test(t)), 'eenmalige melding over het terugzetten');
  assert.ok(buttons('topic').slice(1).every(b => /nog niet gedaan/.test(b.textContent)));
});

test('de melding over terugzetten verschijnt maar één keer per sessie', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  playTopic(0);
  await startSession(storage);
  assert.ok(notices().some(t => /teruggezet/.test(t)));
  byText('Moeilijk').click();
  assert.ok(!notices().some(t => /teruggezet/.test(t)), 'niet nog eens na een klik');
});

test('het gekozen niveau wordt onthouden, en de voortgang blijft per niveau gescheiden', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  byText('Moeilijk').click();
  playTopic(1);
  await startSession(storage);
  assert.deepEqual(buttons('level-btn').map(b => b.attrs['aria-pressed']), ['false', 'true', 'false'], 'Moeilijk staat aan');
  assert.match(buttons('topic')[1].textContent, /van 10 goed/);
  byText('Makkelijk').click();
  assert.match(buttons('topic')[1].textContent, /nog niet gedaan/, 'bij Makkelijk is dat onderwerp nog niet gedaan');
});

test('een afgebroken quiz wordt niet bewaard', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  buttons('topic')[0].click();
  buttons('option')[0].click();
  byText('Stoppen en terug').click();
  assert.equal(storage.getItem(KEY), null);
});

test('Resultaten wissen vraagt bevestiging, en Annuleren wist niets', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  assert.equal(byText('Resultaten wissen'), undefined, 'geen wisknop zolang er niets bewaard is');
  playTopic(0);
  byText('Resultaten wissen').click();
  assert.match(app.textContent, /Alle bewaarde resultaten wissen\?/);
  byText('Annuleren').click();
  assert.match(buttons('topic')[0].textContent, /van 10 goed/);
  assert.ok(storage.getItem(KEY).includes('prompting:easy'));
});

test('Ja, wis alles verwijdert de resultaten, ook in een nieuwe sessie', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  playTopic(0);
  byText('Resultaten wissen').click();
  byText('Ja, wis alles').click();
  assert.ok(buttons('topic').every(b => /nog niet gedaan/.test(b.textContent)));
  assert.equal(byText('Resultaten wissen'), undefined);
  assert.equal(storage.getItem(KEY), null);
  await startSession(storage);
  assert.ok(!notices().some(t => /teruggezet/.test(t)));
  assert.ok(buttons('topic').every(b => /nog niet gedaan/.test(b.textContent)));
});

test('kapotte of vreemde opslag wordt genegeerd en de app start gewoon', async () => {
  for (const content of ['{kapot', '[1,2,3]', JSON.stringify({ version: 99, results: {} }), JSON.stringify({ version: 1, level: 'x', results: { a: 1 } })]) {
    const storage = new FakeStorage();
    storage.setItem(KEY, content);
    await startSession(storage);
    assert.match(app.textContent, /Kies een niveau en een onderwerp/, content);
    assert.ok(buttons('topic').every(b => /nog niet gedaan/.test(b.textContent)), content);
    assert.ok(!notices().some(t => /niet worden bewaard/.test(t)), 'opslag werkt, alleen de inhoud was onbruikbaar');
  }
});

test('opslag niet beschikbaar: de quiz werkt door en meldt dat resultaten niet worden bewaard', async () => {
  await startSession(new FakeStorage(true));
  assert.ok(notices().some(t => /niet worden bewaard/.test(t)));
  playTopic(0);
  assert.match(buttons('topic')[0].textContent, /van 10 goed/, 'voortgang in de sessie blijft werken');
  assert.ok(!/worden bewaard in deze browser/.test(app.textContent), 'geen geruststellende tekst als opslaan niet kan');
});

test('zonder localStorage in de browser werkt de quiz ook', async () => {
  await startSession(undefined);
  assert.ok(notices().some(t => /niet worden bewaard/.test(t)));
  playTopic(0);
  assert.match(buttons('topic')[0].textContent, /van 10 goed/);
});

test('de tekst over bewaren in deze browser staat op de onderwerpkeuze', async () => {
  await startSession(new FakeStorage());
  assert.match(app.textContent, /Je resultaten worden bewaard in deze browser, op dit apparaat\./);
});

// --- Punten uit de code review (PR #9) ---------------------------------------------------------

test('twee tabbladen: het ene overschrijft de resultaten van het andere niet', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  const tabA = app;
  await startSession(storage);          // tabblad B leest dezelfde (lege) opslag
  const tabB = app;

  app = tabA; playTopic(0);             // A rondt onderwerp 0 af
  app = tabB; playTopic(1);             // B rondt onderwerp 1 af, zonder het resultaat van A te kennen
  const saved = JSON.parse(storage.getItem(KEY));
  assert.deepEqual(Object.keys(saved.results).sort(), ['context:easy', 'prompting:easy'], 'beide resultaten bewaard');

  await startSession(storage);          // een nieuwe sessie ziet allebei
  assert.match(buttons('topic')[0].textContent, /van 10 goed/);
  assert.match(buttons('topic')[1].textContent, /van 10 goed/);
});

test('een bewaard onderdeel dat bij het terugzetten wordt genegeerd, gaat niet verloren bij opslaan', async () => {
  const storage = new FakeStorage();
  const old = { topicId: 'oudonderwerp', level: 'easy', correctCount: 4, totalCount: 10 };
  storage.setItem(KEY, JSON.stringify({ version: 1, level: 'easy', results: { 'oudonderwerp:easy': old } }));
  await startSession(storage);
  playTopic(0);
  const saved = JSON.parse(storage.getItem(KEY));
  assert.ok('oudonderwerp:easy' in saved.results, 'onbekend onderwerp blijft staan');
  assert.ok('prompting:easy' in saved.results, 'en het nieuwe resultaat is erbij');
});

test('bewaarde gegevens van een andere versie worden niet overschreven en de cursist krijgt een melding', async () => {
  const storage = new FakeStorage();
  const foreign = JSON.stringify({ version: 2, level: 'hard', results: { 'prompting:easy': { x: 1 } } });
  storage.setItem(KEY, foreign);
  await startSession(storage);
  assert.ok(notices().some(t => /andere versie/.test(t)), 'melding al bij het starten');
  assert.ok(!/worden bewaard in deze browser, op dit apparaat/.test(app.textContent), 'geen geruststellende tekst');
  playTopic(0);
  assert.equal(storage.getItem(KEY), foreign, 'de opslag is ongewijzigd');
  assert.match(buttons('topic')[0].textContent, /van 10 goed/, 'de voortgang blijft in de sessie wel werken');
});

test('mislukt het wissen, dan blijven de resultaten zichtbaar en volgt een duidelijke melding', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  playTopic(0);
  storage.removeBroken = true;          // lezen en schrijven werken, verwijderen niet
  byText('Resultaten wissen').click();
  byText('Ja, wis alles').click();
  assert.ok(notices().some(t => /wissen is niet gelukt/.test(t)), 'melding dat wissen niet gelukt is');
  assert.match(buttons('topic')[0].textContent, /van 10 goed/, 'de resultaten blijven zichtbaar: ze zijn niet gewist');
  assert.ok(storage.getItem(KEY).includes('prompting:easy'), 'en staan nog in de opslag');
  byText('Moeilijk').click();
  assert.ok(!notices().some(t => /wissen is niet gelukt/.test(t)), 'de melding komt maar één keer');
});

test('lukt het wissen daarna wel, dan werkt het gewoon', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  playTopic(0);
  storage.removeBroken = true;
  byText('Resultaten wissen').click();
  byText('Ja, wis alles').click();
  storage.removeBroken = false;
  byText('Resultaten wissen').click();
  byText('Ja, wis alles').click();
  assert.ok(buttons('topic').every(b => /nog niet gedaan/.test(b.textContent)));
  assert.equal(storage.getItem(KEY), null);
});

test('bij gegevens van een andere versie kan de cursist die toch wissen, en daarna wordt weer bewaard', async () => {
  const storage = new FakeStorage();
  const foreign = JSON.stringify({ version: 'x2', level: 'hard', results: {} });
  storage.setItem(KEY, foreign);
  await startSession(storage);
  assert.ok(notices().some(t => /andere versie/.test(t)));
  assert.ok(byText('Resultaten wissen'), 'de wisknop is er ook als er niets terug te zetten viel');

  byText('Resultaten wissen').click();
  assert.match(app.textContent, /ook de bewaarde gegevens van de andere versie/, 'de bevestiging waarschuwt hiervoor');
  byText('Ja, wis alles').click();
  assert.equal(storage.getItem(KEY), null, 'de gegevens van de andere versie zijn gewist');
  assert.ok(!notices().some(t => /andere versie/.test(t)), 'de melding verdwijnt');

  playTopic(0);
  assert.ok(JSON.parse(storage.getItem(KEY)).results['prompting:easy'], 'daarna wordt weer bewaard');
});

test('zonder bewaarde gegevens en zonder resultaten is er geen wisknop', async () => {
  await startSession(new FakeStorage());
  assert.equal(byText('Resultaten wissen'), undefined);
});

test('mislukt het wissen terwijl gegevens van een andere versie blokkeren, dan blijft alles zoals het was', async () => {
  const storage = new FakeStorage();
  const foreign = JSON.stringify({ version: 2, level: 'easy', results: {} });
  storage.setItem(KEY, foreign);
  await startSession(storage);
  storage.removeBroken = true;
  byText('Resultaten wissen').click();
  byText('Ja, wis alles').click();
  assert.ok(notices().some(t => /wissen is niet gelukt/.test(t)), 'melding dat wissen niet gelukt is');
  assert.ok(notices().some(t => /andere versie/.test(t)), 'de blokkade blijft gemeld');
  assert.equal(storage.getItem(KEY), foreign, 'de opslag is ongewijzigd');
  assert.ok(byText('Resultaten wissen'), 'de cursist kan het opnieuw proberen');
});

test('bij "Resultaten wissen" krijgt de bevestiging de focus, niet de kop bovenaan (gevonden met Playwright)', async () => {
  const storage = new FakeStorage();
  await startSession(storage);
  playTopic(0);
  byText('Resultaten wissen').click();
  assert.equal(global.__focused.textContent.trim(), 'Ja, wis alles');
  byText('Annuleren').click();
  assert.match(global.__focused.textContent, /Kies een niveau en een onderwerp/, 'na annuleren staat de focus weer op de kop');
});
