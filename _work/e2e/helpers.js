// Hulpfuncties voor de E2E-tests.
// @ts-check
const fs = require('node:fs');
const path = require('node:path');
const { expect } = require('@playwright/test');

const STORAGE_KEY = 'claude-quiz-state-v1';

// Het vragenbestand van de app: daaruit weten de tests welk antwoord goed is en welke uitleg erbij hoort.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions', 'claude-questions.json'), 'utf8'));
const byQuestion = new Map(data.questions.map((q) => [q.question, { correct: q.options[q.answer], explanation: q.explanation }]));

/** Opent de app en wacht tot de onderwerpkeuze er staat. */
async function openApp(page) {
  await page.goto('/app/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Kies een niveau en een onderwerp');
}

/** De niveauknop (Makkelijk, Moeilijk of Mix). */
const levelButton = (page, name) => page.getByRole('group', { name: 'Kies het niveau' }).getByRole('button', { name });

/** De kaart van een onderwerp op de onderwerpkeuze. */
const topicButton = (page, name) => page.getByRole('button', { name: new RegExp('^' + name) });

/** Eenmalige en vaste meldingen op de onderwerpkeuze. */
const notices = (page) => page.locator('.notice');

/**
 * Beantwoordt de huidige vraag, goed of fout. Welk antwoord goed is, haalt de test uit het vragenbestand.
 * Geeft de gegevens van de vraag terug.
 */
async function answerQuestion(page, mode) {
  const questionText = (await page.locator('.question').innerText()).trim();
  const known = byQuestion.get(questionText);
  expect(known, `de vraag staat in het vragenbestand: ${questionText}`).toBeTruthy();
  const optionTexts = await page.locator('.option .option-body > span:first-child').allTextContents();
  const index = mode === 'correct'
    ? optionTexts.indexOf(known.correct)
    : optionTexts.findIndex((text) => text !== known.correct);
  expect(index, 'de antwoordoptie is gevonden').toBeGreaterThanOrEqual(0);
  await page.locator('.option').nth(index).click();
  return { questionText, ...known, chosen: optionTexts[index] };
}

/** Gaat door naar de volgende vraag, of rondt de quiz af bij de laatste vraag. */
async function goNext(page) {
  await page.getByRole('button', { name: /Volgende vraag|Afronden/ }).click();
}

/**
 * Speelt een hele quiz. `modes` is een lijst met 'correct' en 'wrong' per vraag, of een aantal goede antwoorden
 * (dan zijn de eerste `n` antwoorden goed en de rest fout).
 */
async function playQuiz(page, modes, total = 10) {
  const list = Array.isArray(modes) ? modes : Array.from({ length: total }, (_, i) => (i < modes ? 'correct' : 'wrong'));
  for (const mode of list) {
    await answerQuestion(page, mode);
    await goNext(page);
  }
}

/** Alleen de antwoorden geven, zonder op "Afronden" te klikken (voor het randgeval na de laatste vraag). */
async function answerAll(page, mode = 'correct', total = 10) {
  for (let i = 0; i < total; i++) {
    await answerQuestion(page, mode);
    if (i < total - 1) await goNext(page);
  }
}

/** Wat er nu in de opslag van de browser staat, als tekst. */
const storedState = (page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

module.exports = { STORAGE_KEY, openApp, levelButton, topicButton, notices, answerQuestion, goNext, playQuiz, answerAll, storedState };
