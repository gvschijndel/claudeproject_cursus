// Resultaten bewaren, terugzetten en wissen (spec 004), en omgaan met kapotte of ontbrekende opslag.
const { test, expect } = require('@playwright/test');
const { STORAGE_KEY, openApp, levelButton, topicButton, notices, playQuiz, answerQuestion, storedState } = require('../helpers');

test.describe('bewaren en terugzetten', () => {
  test('een afgeronde quiz staat na herladen weer in de onderwerpkeuze', async ({ page }) => {
    await openApp(page);
    await levelButton(page, 'Moeilijk').click();
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 6);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('6 van 10 goed');

    await page.reload();
    await expect(levelButton(page, 'Moeilijk')).toHaveAttribute('aria-pressed', 'true');
    await expect(topicButton(page, 'Prompten')).toContainText('6 van 10 goed');
    await expect(topicButton(page, 'Context en geheugen')).toContainText('nog niet gedaan');
    await expect(notices(page).first()).toHaveText('Je resultaten van eerdere sessies zijn teruggezet (1).');
    await expect(page.getByRole('button', { name: 'Resultaten wissen' })).toBeVisible();
  });

  test('de melding over terugzetten verschijnt maar één keer', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 10);
    await page.reload();
    await expect(page.getByText(/zijn teruggezet/)).toBeVisible();
    await levelButton(page, 'Moeilijk').click();
    await expect(page.getByText(/zijn teruggezet/)).toHaveCount(0);
  });

  test('de voortgang is per niveau gescheiden', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 8);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();

    await levelButton(page, 'Moeilijk').click();
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    await levelButton(page, 'Mix').click();
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    await levelButton(page, 'Makkelijk').click();
    await expect(topicButton(page, 'Prompten')).toContainText('8 van 10 goed');
  });

  test('opnieuw doen vervangt de vorige score, ook na herladen', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 5);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 9);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('9 van 10 goed');
    await page.reload();
    await expect(topicButton(page, 'Prompten')).toContainText('9 van 10 goed');
  });

  test('het zwakste onderwerp wordt binnen een niveau gemarkeerd', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 9);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    // met één afgerond onderwerp is er nog geen zwakste
    await expect(page.getByText('zwakste onderwerp')).toHaveCount(0);

    await topicButton(page, 'Context en geheugen').click();
    await playQuiz(page, 3);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(topicButton(page, 'Context en geheugen')).toContainText('3 van 10 goed · zwakste onderwerp');
    await expect(topicButton(page, 'Prompten')).not.toContainText('zwakste onderwerp');

    // een lage score op Moeilijk verandert de markering op Makkelijk niet
    await levelButton(page, 'Moeilijk').click();
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 1);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(page.getByText('zwakste onderwerp')).toHaveCount(0);
    await levelButton(page, 'Makkelijk').click();
    await expect(topicButton(page, 'Context en geheugen')).toContainText('zwakste onderwerp');
  });

  test('er worden alleen scores en het niveau bewaard, geen vragen of antwoorden', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    const q = await answerQuestion(page, 'correct');
    await page.getByRole('button', { name: /Volgende vraag/ }).click();
    await page.getByRole('button', { name: 'Stoppen en terug naar onderwerpen' }).click();
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 7);
    const saved = JSON.parse(await storedState(page));
    expect(Object.keys(saved).sort()).toEqual(['level', 'results', 'version']);
    expect(saved.results['prompting:easy']).toEqual({ topicId: 'prompting', level: 'easy', correctCount: 7, totalCount: 10 });
    expect(JSON.stringify(saved)).not.toContain(q.questionText);
  });
});

test.describe('resultaten wissen', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 6);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
  });

  test('de bevestiging krijgt de focus, zodat een toetsenbordgebruiker hem meteen kan bedienen', async ({ page }) => {
    await page.getByRole('button', { name: 'Resultaten wissen' }).click();
    await expect(page.getByText('Alle bewaarde resultaten wissen?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ja, wis alles' })).toBeFocused();
  });

  test('annuleren wist niets', async ({ page }) => {
    await page.getByRole('button', { name: 'Resultaten wissen' }).click();
    await page.getByRole('button', { name: 'Annuleren' }).click();
    await expect(page.getByText('Alle bewaarde resultaten wissen?')).toHaveCount(0);
    await expect(topicButton(page, 'Prompten')).toContainText('6 van 10 goed');
    expect(await storedState(page)).toContain('prompting:easy');
  });

  test('bevestigen wist alles, ook voor een nieuwe sessie', async ({ page }) => {
    await page.getByRole('button', { name: 'Resultaten wissen' }).click();
    await page.getByRole('button', { name: 'Ja, wis alles' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    await expect(page.getByRole('button', { name: 'Resultaten wissen' })).toHaveCount(0);
    expect(await storedState(page)).toBeNull();

    await page.reload();
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    await expect(page.getByText(/zijn teruggezet/)).toHaveCount(0);
  });

  test('wissen en bevestigen kan met alleen het toetsenbord', async ({ page }) => {
    await page.getByRole('button', { name: 'Resultaten wissen' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Ja, wis alles' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
  });
});

test.describe('kapotte of ontbrekende opslag', () => {
  test('kapotte gegevens worden genegeerd en de app start gewoon', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openApp(page);
    await page.evaluate((key) => localStorage.setItem(key, '{kapot'), STORAGE_KEY);
    await page.reload();

    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Kies een niveau en een onderwerp');
    await expect(notices(page)).toHaveCount(0);
    await expect(page.locator('.topic')).toHaveCount(5);
    await expect(topicButton(page, 'Prompten')).toContainText('nog niet gedaan');
    // en daarna werkt bewaren gewoon weer
    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 10);
    expect(JSON.parse(await storedState(page)).results['prompting:easy'].correctCount).toBe(10);
    expect(errors).toEqual([]);
  });

  test('onbruikbare onderdelen worden genegeerd, geldige blijven', async ({ page }) => {
    await openApp(page);
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({
      version: 1, level: 'mix',
      results: {
        'prompting:easy': { topicId: 'prompting', level: 'easy', correctCount: 8, totalCount: 10 },
        'context:easy': { topicId: 'context', level: 'easy', correctCount: 11, totalCount: 10 },
        'bestaatniet:easy': { topicId: 'bestaatniet', level: 'easy', correctCount: 1, totalCount: 10 },
      },
    })), STORAGE_KEY);
    await page.reload();
    await levelButton(page, 'Makkelijk').click();
    await expect(topicButton(page, 'Prompten')).toContainText('8 van 10 goed');
    await expect(topicButton(page, 'Context en geheugen')).toContainText('nog niet gedaan');
    await expect(page.getByText('(1)')).toHaveCount(0);
  });

  test('gegevens van een andere versie blijven ongemoeid en kunnen worden gewist', async ({ page }) => {
    await openApp(page);
    const foreign = JSON.stringify({ version: 2, level: 'hard', results: { 'prompting:easy': { x: 1 } } });
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, foreign]);
    await page.reload();

    await expect(page.getByText('Er staan bewaarde resultaten van een andere versie van deze quiz.')).toBeVisible();
    await expect(page.getByText('Je resultaten worden bewaard in deze browser')).toHaveCount(0);

    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 10);
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('10 van 10 goed'); // in de sessie werkt het gewoon
    expect(await storedState(page)).toBe(foreign);                               // maar de bewaarde gegevens zijn ongemoeid

    await page.getByRole('button', { name: 'Resultaten wissen' }).click();
    await expect(page.getByText('ook de bewaarde gegevens van de andere versie')).toBeVisible();
    await page.getByRole('button', { name: 'Ja, wis alles' }).click();
    expect(await storedState(page)).toBeNull();
    await expect(page.getByText('Er staan bewaarde resultaten van een andere versie')).toHaveCount(0);

    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 4);
    expect(JSON.parse(await storedState(page)).results['prompting:easy'].correctCount).toBe(4);
  });

  test('opslag niet beschikbaar: de quiz werkt door en meldt dat resultaten niet worden bewaard', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('geen toegang tot opslag'); } });
    });
    await openApp(page);
    await expect(page.getByText('Je resultaten kunnen in deze browser niet worden bewaard')).toBeVisible();
    await expect(page.getByText('Je resultaten worden bewaard in deze browser')).toHaveCount(0);

    await topicButton(page, 'Prompten').click();
    await playQuiz(page, 7);
    await expect(page.locator('.score')).toContainText('7 van 10 goed');
    await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
    await expect(topicButton(page, 'Prompten')).toContainText('7 van 10 goed'); // binnen de sessie blijft het zichtbaar
  });
});

test.describe('twee tabbladen', () => {
  test('resultaten uit het ene tabblad worden door het andere niet overschreven', async ({ context }) => {
    const tabA = await context.newPage();
    const tabB = await context.newPage();
    await openApp(tabA);
    await openApp(tabB); // B leest de lege opslag, voordat A iets bewaart

    await topicButton(tabA, 'Prompten').click();
    await playQuiz(tabA, 8);
    await topicButton(tabB, 'Context en geheugen').click();
    await playQuiz(tabB, 5);

    const saved = JSON.parse(await storedState(tabB));
    expect(Object.keys(saved.results).sort()).toEqual(['context:easy', 'prompting:easy']);

    const tabC = await context.newPage();
    await openApp(tabC);
    await expect(topicButton(tabC, 'Prompten')).toContainText('8 van 10 goed');
    await expect(topicButton(tabC, 'Context en geheugen')).toContainText('5 van 10 goed');
  });
});
