// De start van de app en het kiezen van een niveau.
const { test, expect } = require('@playwright/test');
const { openApp, levelButton, topicButton, notices, storedState } = require('../helpers');

test.describe('start van de app', () => {
  test('de app start zonder fouten in de console', async ({ page }) => {
    const problems = [];
    page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('pageerror', (error) => problems.push(error.message));
    await openApp(page);
    expect(problems).toEqual([]);
  });

  test('toont de drie niveaus en de vijf onderwerpen', async ({ page }) => {
    await openApp(page);
    await expect(page).toHaveTitle('Quiz: werken met Claude');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quiz: werken met Claude');

    for (const name of ['Makkelijk', 'Moeilijk', 'Mix']) {
      await expect(levelButton(page, name)).toBeVisible();
    }
    for (const name of ['Prompten', 'Context en geheugen', 'Betrouwbaarheid en beperkingen', 'Tools, MCP en agents', 'Veilig en verantwoord gebruik']) {
      const card = topicButton(page, name);
      await expect(card).toContainText('(10 vragen)');
      await expect(card).toContainText('nog niet gedaan');
    }
    await expect(page.locator('.topic')).toHaveCount(5);
  });

  test('Makkelijk is standaard gekozen en er is nog niets om te wissen', async ({ page }) => {
    await openApp(page);
    await expect(levelButton(page, 'Makkelijk')).toHaveAttribute('aria-pressed', 'true');
    await expect(levelButton(page, 'Moeilijk')).toHaveAttribute('aria-pressed', 'false');
    await expect(levelButton(page, 'Mix')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Resultaten wissen' })).toHaveCount(0);
    await expect(page.getByText('Je resultaten worden bewaard in deze browser, op dit apparaat.')).toBeVisible();
    await expect(notices(page)).toHaveCount(0);
  });

  test('de kop heeft bij het laden de focus, zonder zwarte focusrand', async ({ page }) => {
    await openApp(page);
    const heading = page.getByRole('heading', { level: 2 });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS('outline-style', 'none');
  });
});

test.describe('niveau kiezen', () => {
  test('het niveau wisselen past de keuze en de uitleg aan', async ({ page }) => {
    await openApp(page);

    await levelButton(page, 'Moeilijk').click();
    await expect(levelButton(page, 'Moeilijk')).toHaveAttribute('aria-pressed', 'true');
    await expect(levelButton(page, 'Makkelijk')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.level-hint')).toHaveText(/moeilijke vragen/);

    await levelButton(page, 'Mix').click();
    await expect(levelButton(page, 'Mix')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.level-hint')).toHaveText(/vijf makkelijke en vijf moeilijke/);

    await levelButton(page, 'Makkelijk').click();
    await expect(page.locator('.level-hint')).toHaveText(/makkelijke vragen/);
  });

  test('de uitleg noemt het niveau niet dubbel', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('.level-hint')).not.toHaveText(/^Makkelijk:/);
    await expect(page.locator('.level-hint')).toHaveText(/^Tien makkelijke vragen/);
  });

  test('het gekozen niveau is te herkennen aan een vinkje, niet alleen aan kleur', async ({ page }) => {
    await openApp(page);
    const active = levelButton(page, 'Moeilijk');
    await active.click();
    await expect(active).toHaveClass(/is-active/);
    const checkmark = await active.evaluate((el) => getComputedStyle(el, '::after').content);
    expect(checkmark).toContain('✓');
    // een niet-gekozen knop heeft dat vinkje niet
    const other = await levelButton(page, 'Makkelijk').evaluate((el) => getComputedStyle(el, '::after').content);
    expect(other === 'none' || other === 'normal' || other === '""').toBe(true);
  });

  test('de focus blijft op de niveauknop na het wisselen', async ({ page }) => {
    await openApp(page);
    await levelButton(page, 'Mix').click();
    await expect(levelButton(page, 'Mix')).toBeFocused();
  });

  test('het gekozen niveau blijft na herladen', async ({ page }) => {
    await openApp(page);
    await levelButton(page, 'Moeilijk').click();
    expect(JSON.parse(await storedState(page)).level).toBe('hard');
    await page.reload();
    await expect(levelButton(page, 'Moeilijk')).toHaveAttribute('aria-pressed', 'true');
    await expect(levelButton(page, 'Makkelijk')).toHaveAttribute('aria-pressed', 'false');
  });

  test('de niveauknoppen zijn met het toetsenbord te bedienen', async ({ page }) => {
    await openApp(page);
    await levelButton(page, 'Moeilijk').focus();
    await page.keyboard.press('Space');
    await expect(levelButton(page, 'Moeilijk')).toHaveAttribute('aria-pressed', 'true');
    await levelButton(page, 'Mix').focus();
    await page.keyboard.press('Enter');
    await expect(levelButton(page, 'Mix')).toHaveAttribute('aria-pressed', 'true');
  });
});
