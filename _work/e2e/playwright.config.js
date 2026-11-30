// @ts-check
// Playwright-configuratie voor de E2E-tests van de quiz-app.
//
// Uitvoeren (vanuit deze map):   npm test
// De testserver (statische bestanden uit _work) wordt automatisch gestart op poort 8765.
//
// Browser: standaard het geïnstalleerde Google Chrome. Zet E2E_BROWSER=msedge voor Edge, of
// E2E_BROWSER=chromium voor de eigen Chromium van Playwright (eerst: npx playwright install chromium).
const { defineConfig } = require('@playwright/test');

const PORT = Number(process.env.E2E_PORT || 8765);
const BROWSER = process.env.E2E_BROWSER || 'chrome';

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: BROWSER === 'chromium' ? undefined : BROWSER,
    // Standaard zonder animaties, zodat de tests stabiel zijn. Tests voor beweging zetten dit zelf anders.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // _work is de webroot: /app/ is de app en /questions/ het vragenbestand.
    command: `python -m http.server ${PORT} --directory ..`,
    url: `http://localhost:${PORT}/app/`,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'ignore',
    timeout: 20_000,
  },
});
