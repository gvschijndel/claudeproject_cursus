// Rooktest voor de interface (app.js) tegen een minimale nagebootste DOM, zonder browser.
// Uitvoeren: node --test _work/app
// Let op: dit toetst de logica van het scherm (knoppen, schermwissels, teksten), niet het uiterlijk.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this._text = ''; this.disabled = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); }
  replaceChildren(...n) { this.children = n; }
  addEventListener(t, f) { this.listeners[t] = f; }
  focus() { global.__focused = this; }
  set textContent(v) { this._text = v; this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  all(pred, out = []) { if (pred(this)) out.push(this); this.children.forEach(c => c.all(pred, out)); return out; }
  querySelector(sel) {
    const m = /^\[([\w-]+)\]$/.exec(sel);
    return this.all(n => m && n !== this && n.hasAttribute(m[1]))[0] || null;
  }
  click() { assert.ok(!this.disabled, 'klik op een uitgeschakelde knop'); this.listeners.click && this.listeners.click({}); }
}

const app = new El('main');
global.document = { getElementById: () => app, createElement: t => new El(t), body: new El('body') };
global.window = { matchMedia: () => ({ matches: false }) }; // geen confetti in de test
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));
global.fetch = async () => ({ ok: true, status: 200, json: async () => raw });
global.Quiz = require('./quiz.js');
require('./app.js');

const tick = () => new Promise(r => setTimeout(r, 5));
const buttons = (cls) => app.all(n => n.tag === 'button' && (!cls || n.className.split(' ').includes(cls)));
const byText = (txt) => app.all(n => n.tag === 'button' && n.textContent.includes(txt))[0];

test('UI: niveaus kiezen, een quiz spelen, voortgang per niveau, stoppen en zwakste onderwerp', async () => {
  await tick();
  assert.match(app.textContent, /Kies een niveau en een onderwerp/);
  assert.equal(buttons('level-btn').length, 3, 'drie niveauknoppen');
  assert.deepEqual(buttons('level-btn').map(b => b.attrs['aria-pressed']), ['true', 'false', 'false'], 'Makkelijk staat standaard aan');
  assert.equal(buttons('topic').length, 5);
  assert.ok(buttons('topic').every(b => /\(10 vragen\)/.test(b.textContent) && /nog niet gedaan/.test(b.textContent)));

  // Wisselen van niveau houdt de focus op de actieve niveauknop
  byText('Mix').click();
  assert.deepEqual(buttons('level-btn').map(b => b.attrs['aria-pressed']), ['false', 'false', 'true']);
  assert.ok(global.__focused.className.includes('level-mix'), 'focus op de gekozen niveauknop');
  assert.match(app.textContent, /vijf makkelijke en vijf moeilijke/);

  // Een hele quiz op Mix
  buttons('topic')[0].click();
  assert.match(app.textContent, /Mix · Vraag 1 van 10/);
  let seen = 0;
  for (;;) {
    const options = buttons('option');
    assert.equal(options.length, 4);
    options[0].click();
    assert.ok(buttons('option').every(b => b.disabled), 'opties uitgeschakeld na antwoord');
    assert.match(app.textContent, /Goed!|Fout\./);
    seen++;
    (byText('Volgende vraag') || byText('Afronden')).click();
    if (/Quiz afgerond/.test(app.textContent)) break;
    assert.ok(seen < 10);
  }
  assert.equal(seen, 10, 'precies tien vragen');
  assert.match(app.textContent, /vragen over .*\(mix\) beantwoord/);
  assert.match(app.textContent, /van 10 goed/);
  assert.match(app.textContent, /Foute vragen|Alle vragen waren goed/);

  // Terug naar de keuze: Mix toont de score, Makkelijk en Moeilijk blijven "nog niet gedaan"
  byText('Kies een nieuw onderwerp').click();
  assert.match(buttons('topic')[0].textContent, /van 10 goed/);
  byText('Makkelijk').click();
  assert.match(buttons('topic')[0].textContent, /nog niet gedaan/);
  byText('Moeilijk').click();
  assert.match(buttons('topic')[0].textContent, /nog niet gedaan/);

  // Een quiz op Moeilijk starten en afbreken telt niet mee
  buttons('topic')[1].click();
  assert.match(app.textContent, /Moeilijk · Vraag 1 van 10/);
  buttons('option')[2].click();
  byText('Stoppen en terug').click();
  assert.match(buttons('topic')[1].textContent, /nog niet gedaan/);

  // Twee onderwerpen op Makkelijk afronden: de voortgang verschijnt per onderwerp
  byText('Makkelijk').click();
  for (const idx of [1, 2]) {
    buttons('topic')[idx].click();
    for (let i = 0; i < 10; i++) {
      buttons('option')[i % 4].click();
      (byText('Volgende vraag') || byText('Afronden')).click();
    }
    byText('Kies een nieuw onderwerp').click();
  }
  assert.ok(buttons('topic').slice(1, 3).every(b => /van 10 goed/.test(b.textContent)), 'twee onderwerpen afgerond op Makkelijk');
});
