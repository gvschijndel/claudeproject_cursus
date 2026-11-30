// Een quiz spelen: vragen beantwoorden, feedback, eindscore, stoppen en toetsenbord.
const { test, expect } = require('@playwright/test');
const { openApp, levelButton, topicButton, answerQuestion, goNext, playQuiz, answerAll, storedState } = require('../helpers');

test.describe('een vraag beantwoorden', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
  });

  test('toont onderwerp, niveau, voortgang en vier antwoordopties', async ({ page }) => {
    await expect(page.locator('.progress')).toHaveText('Prompten · Makkelijk · Vraag 1 van 10');
    await expect(page.locator('.option')).toHaveCount(4);
    await expect(page.getByRole('progressbar', { name: 'Voortgang in de quiz' })).toHaveAttribute('aria-valuenow', '0');
    await expect(page.getByRole('button', { name: 'Stoppen en terug naar onderwerpen' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Volgende vraag/ })).toHaveCount(0);
  });

  test('een goed antwoord toont "Goed!", het vinkje en de uitleg', async ({ page }) => {
    const q = await answerQuestion(page, 'correct');
    await expect(page.locator('.feedback')).toHaveClass(/good/);
    await expect(page.locator('.feedback .verdict')).toContainText('Goed!');
    await expect(page.locator('.feedback')).toContainText(q.explanation);
    await expect(page.locator('.option.is-correct')).toContainText('Jouw antwoord: goed');
    await expect(page.locator('.option.is-wrong')).toHaveCount(0);
  });

  test('een fout antwoord toont "Fout.", het juiste antwoord en de uitleg', async ({ page }) => {
    const q = await answerQuestion(page, 'wrong');
    await expect(page.locator('.feedback')).toHaveClass(/bad/);
    await expect(page.locator('.feedback .verdict')).toContainText('Fout.');
    await expect(page.locator('.feedback')).toContainText(`Het juiste antwoord is: ${q.correct}`);
    await expect(page.locator('.feedback')).toContainText(q.explanation);
    await expect(page.locator('.option.is-wrong')).toContainText('Jouw antwoord: fout');
    await expect(page.locator('.option.is-correct')).toContainText('Het juiste antwoord');
  });

  test('na het antwoord kan het niet meer worden gewijzigd', async ({ page }) => {
    await answerQuestion(page, 'wrong');
    for (const option of await page.locator('.option').all()) {
      await expect(option).toBeDisabled();
    }
    await expect(page.locator('.option.is-wrong')).toHaveCount(1);
  });

  test('de voortgangsbalk en de teller lopen mee', async ({ page }) => {
    const bar = page.getByRole('progressbar', { name: 'Voortgang in de quiz' });
    await answerQuestion(page, 'correct');
    await expect(bar).toHaveAttribute('aria-valuenow', '1');
    await goNext(page);
    await expect(page.locator('.progress')).toHaveText('Prompten · Makkelijk · Vraag 2 van 10');
    await expect(bar).toHaveAttribute('aria-valuenow', '1');
    await answerQuestion(page, 'wrong');
    await expect(bar).toHaveAttribute('aria-valuenow', '2');
  });

  test('doorgaan kan pas na een antwoord, en de laatste vraag heet "Afronden"', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Volgende vraag|Afronden/ })).toHaveCount(0);
    for (let i = 0; i < 9; i++) {
      await answerQuestion(page, 'correct');
      await expect(page.getByRole('button', { name: 'Volgende vraag' })).toBeVisible();
      await goNext(page);
    }
    await answerQuestion(page, 'correct');
    await expect(page.getByRole('button', { name: 'Afronden' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Volgende vraag' })).toHaveCount(0);
  });
});

test.describe('het eindscherm', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
  });

  test('alle antwoorden goed: 10 van 10, 100% en Uitstekend', async ({ page }) => {
    await playQuiz(page, 10);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Quiz afgerond');
    await expect(page.locator('.score')).toContainText('10 van 10 goed');
    await expect(page.locator('.score')).toContainText('100% · Uitstekend');
    await expect(page.getByText('Alle vragen waren goed!')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Foute vragen/ })).toHaveCount(0);
    await expect(page.getByText('Goed beantwoorde vragen (10)')).toBeVisible();
  });

  test('alle antwoorden fout: 0 van 10, Herhaal dit onderwerp en alle vragen in de foutenlijst', async ({ page }) => {
    await playQuiz(page, 0);
    await expect(page.locator('.score')).toContainText('0 van 10 goed');
    await expect(page.locator('.score')).toContainText('0% · Herhaal dit onderwerp');
    await expect(page.getByRole('heading', { name: 'Foute vragen (10)' })).toBeVisible();
    await expect(page.locator('.review-item')).toHaveCount(10);
    await expect(page.getByText('Er waren geen goed beantwoorde vragen.')).toBeVisible();
  });

  for (const [good, percentage, rating] of [
    [9, '90%', 'Uitstekend'],
    [8, '80%', 'Goed bezig'],
    [7, '70%', 'Goed bezig'],
    [5, '50%', 'Voldoende, er valt nog winst te halen'],
    [4, '40%', 'Herhaal dit onderwerp'],
  ]) {
    test(`${good} van 10 goed geeft ${percentage} en "${rating}"`, async ({ page }) => {
      await playQuiz(page, good);
      await expect(page.locator('.score')).toContainText(`${good} van 10 goed`);
      await expect(page.locator('.score')).toContainText(`${percentage} · ${rating}`);
      await expect(page.getByRole('heading', { name: `Foute vragen (${10 - good})` })).toBeVisible();
    });
  }

  test('de foute vragen tonen jouw antwoord, het juiste antwoord en de uitleg', async ({ page }) => {
    const wrong = [];
    for (let i = 0; i < 10; i++) {
      const q = await answerQuestion(page, i === 3 ? 'wrong' : 'correct');
      if (i === 3) wrong.push(q);
      await goNext(page);
    }
    // de eerste lijst met `.review` is die van de foute vragen; de goede staan ingeklapt in <details>
    const item = page.locator('.review').first().locator('.review-item');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText(wrong[0].questionText);
    await expect(item).toContainText(`Jouw antwoord: ${wrong[0].chosen}`);
    await expect(item).toContainText(`Juiste antwoord: ${wrong[0].correct}`);
    await expect(item).toContainText(wrong[0].explanation);
  });

  test('de goed beantwoorde vragen zijn uit te klappen', async ({ page }) => {
    await playQuiz(page, 6);
    const summary = page.getByText('Goed beantwoorde vragen (6)');
    await summary.click();
    await expect(page.locator('details .review-item')).toHaveCount(6);
  });

  test('"Kies een nieuw onderwerp" brengt je terug naar de keuze met de score erbij', async ({ page }) => {
    await playQuiz(page, 7);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Kies een niveau en een onderwerp');
    await expect(topicButton(page, 'Prompten')).toContainText('7 van 10 goed');
  });
});

test.describe('niveaus in een quiz', () => {
  for (const [level, label] of [['Moeilijk', 'Moeilijk'], ['Mix', 'Mix']]) {
    test(`een quiz op ${level} heeft 10 vragen en is af te ronden`, async ({ page }) => {
      await openApp(page);
      await levelButton(page, level).click();
      await topicButton(page, 'Context en geheugen').click();
      await expect(page.locator('.progress')).toHaveText(`Context en geheugen · ${label} · Vraag 1 van 10`);
      await playQuiz(page, 10);
      await expect(page.locator('.score')).toContainText('10 van 10 goed');
      await expect(page.getByText(new RegExp(`vragen over .Context en geheugen. \\(${label.toLowerCase()}\\) beantwoord`))).toBeVisible();
    });
  }
});

test.describe('stoppen', () => {
  test('stoppen midden in een quiz brengt je terug en bewaart niets', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await answerQuestion(page, 'correct');
    await goNext(page);
    await answerQuestion(page, 'correct');
    await page.getByRole('button', { name: 'Stoppen en terug naar onderwerpen' }).click();

    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Kies een niveau en een onderwerp');
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    expect(await storedState(page)).toBeNull();
  });

  test('stoppen nadat alle vragen zijn beantwoord telt wel als afgerond', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await answerAll(page, 'correct');
    await page.getByRole('button', { name: 'Stoppen en terug naar onderwerpen' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('10 van 10 goed');
  });
});

test.describe('toetsenbord', () => {
  test('een quiz starten en vragen beantwoorden met alleen het toetsenbord', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.progress')).toHaveText('Prompten · Makkelijk · Vraag 1 van 10');

    // de focus staat op de vraag; Tab gaat naar de eerste antwoordoptie, Enter kiest die
    await expect(page.locator('.question')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.option').first()).toBeFocused();
    await page.keyboard.press('Enter');

    // na het antwoord staat de focus op "Volgende vraag"
    await expect(page.getByRole('button', { name: 'Volgende vraag' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.progress')).toHaveText('Prompten · Makkelijk · Vraag 2 van 10');
    await expect(page.locator('.question')).toBeFocused();
  });

  test('een geheel afgeronde quiz via het toetsenbord eindigt op het eindscherm', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').focus();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter'); // Volgende vraag of Afronden
    }
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Quiz afgerond');
    await expect(page.locator('.score-main')).toContainText('van 10 goed');
  });
});
