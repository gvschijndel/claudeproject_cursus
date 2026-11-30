// Opmaak en toegankelijkheid: kleine schermen, beweging, rollen en focus.
const { test, expect } = require('@playwright/test');
const { openApp, levelButton, topicButton, playQuiz, answerQuestion } = require('../helpers');

test.describe('kleine schermen', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('op een telefoon past alles in de breedte en is de quiz te spelen', async ({ page }) => {
    await openApp(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    for (const name of ['Makkelijk', 'Moeilijk', 'Mix']) await expect(levelButton(page, name)).toBeVisible();

    await levelButton(page, 'Moeilijk').click();
    await topicButton(page, 'Betrouwbaarheid en beperkingen').click();
    await answerQuestion(page, 'correct');
    await expect(page.locator('.feedback')).toBeVisible();
    const overflowInQuiz = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowInQuiz).toBeLessThanOrEqual(0);
  });
});

test.describe('beweging', () => {
  test.describe('verminderde beweging (standaard in deze tests)', () => {
    test('de onderwerpkaarten bewegen niet en er valt geen confetti', async ({ page }) => {
      await openApp(page);
      await expect(page.locator('.topics li').first()).toHaveCSS('animation-name', 'none');
      await topicButton(page, 'Prompten').click();
      await playQuiz(page, 10);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText('Quiz afgerond');
      await expect(page.locator('.confetti')).toHaveCount(0);
    });
  });

  test.describe('beweging toegestaan', () => {
    test.use({ reducedMotion: 'no-preference' });

    test('de onderwerpkaarten komen in beeld', async ({ page }) => {
      await openApp(page);
      await expect(page.locator('.topics li').first()).toHaveCSS('animation-name', 'rise');
    });

    test('bij een hoge score valt confetti, die geen klikken tegenhoudt en weer verdwijnt', async ({ page }) => {
      await openApp(page);
      await topicButton(page, 'Prompten').click();
      await playQuiz(page, 10);
      const confetti = page.locator('.confetti');
      await expect(confetti).toHaveCount(1);
      await expect(confetti).toHaveAttribute('aria-hidden', 'true');
      await expect(confetti).toHaveCSS('pointer-events', 'none');
      // de knop eronder blijft te gebruiken
      await page.getByRole('button', { name: 'Kies een nieuw onderwerp' }).click();
      await expect(page.getByRole('heading', { level: 2 })).toHaveText('Kies een niveau en een onderwerp');
      // na ongeveer vijf seconden wordt de confetti weer opgeruimd
      await expect(confetti).toHaveCount(0, { timeout: 10_000 });
    });

    test('bij een lage score valt er geen confetti', async ({ page }) => {
      await openApp(page);
      await topicButton(page, 'Prompten').click();
      await playQuiz(page, 3);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText('Quiz afgerond');
      await expect(page.locator('.confetti')).toHaveCount(0);
    });
  });
});

test.describe('rollen en namen voor hulpsoftware', () => {
  test('de niveaus zijn een groep met een naam, met knoppen in de juiste toestand', async ({ page }) => {
    await openApp(page);
    const group = page.getByRole('group', { name: 'Kies het niveau' });
    await expect(group.getByRole('button')).toHaveCount(3);
    await expect(group.getByRole('button', { name: 'Makkelijk', pressed: true })).toBeVisible();
  });

  test('sierpictogrammen zijn verborgen voor hulpsoftware en de namen blijven duidelijk', async ({ page }) => {
    await openApp(page);
    // de emoji staan in aria-hidden-elementen, dus de naam van de knop is alleen de tekst
    await expect(page.getByRole('button', { name: 'Prompten (10 vragen) nog niet gedaan' })).toBeVisible();
    const hidden = await page.locator('.topic .icon').evaluateAll((els) => els.every((el) => el.getAttribute('aria-hidden') === 'true'));
    expect(hidden).toBe(true);
  });

  test('de voortgangsbalk en de feedback hebben een rol', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await expect(page.getByRole('progressbar', { name: 'Voortgang in de quiz' })).toHaveAttribute('aria-valuemax', '10');
    await answerQuestion(page, 'wrong');
    await expect(page.locator('.feedback')).toHaveAttribute('role', 'status');
  });

  test('goed en fout zijn ook in tekst te zien, niet alleen aan kleur', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await answerQuestion(page, 'wrong');
    await expect(page.locator('.option.is-wrong .tag')).toHaveText('Jouw antwoord: fout');
    await expect(page.locator('.option.is-correct .tag')).toHaveText('Het juiste antwoord');
    await expect(page.locator('.feedback .verdict')).toHaveText('Fout.');
  });

  test('de antwoordopties hebben een zichtbare focusrand bij toetsenbordgebruik', async ({ page }) => {
    await openApp(page);
    await topicButton(page, 'Prompten').click();
    await page.keyboard.press('Tab');
    const option = page.locator('.option').first();
    await expect(option).toBeFocused();
    await expect(option).toHaveCSS('outline-style', 'solid');
  });
});
