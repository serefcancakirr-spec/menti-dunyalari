// The site built exactly like the GitHub Pages workflow, served under /menti-dunyalari/.
// Usage: node tests/browser/pages-test.cjs <url ending in /menti-dunyalari/>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2];
(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 700 } });
  const bad = [];
  const errors = [];
  page.on('response', (r) => r.status() >= 400 && bad.push(r.url()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('[data-testid=hub-screen]');
  check('opens in the sub-folder', (await page.textContent('h1')) === 'Menti Dünyaları');
  check('tab icon is Menti, from the sub-folder', (await page.getAttribute('link[rel=icon]', 'href')).startsWith('/menti-dunyalari/'));
  await page.click('[data-testid=button-grade-11]');
  await page.click('[data-testid=world-11-biyoloji]');
  check('the world opens with its address', page.url().endsWith('/menti-dunyalari/?dunya=11-biyoloji'));
  await page.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);
  check('the 3D part loads from the sub-folder', Number(await page.getAttribute('[data-testid=game-state]', 'data-distance')) > 0);
  check('no missing files', bad.length === 0, bad.join(', '));
  check('no errors', errors.length === 0, errors.join(' | '));
  const res = await page.goto(URL + 'olmayan-sayfa');
  await page.waitForSelector('[data-testid=hub-screen]');
  check('an unknown address shows the game (404.html), not an error page', (await page.textContent('h1')) === 'Menti Dünyaları', String(res.status()));
  await browser.close();
  summary();
})().catch((e) => {
  console.log('FAIL test crashed: ' + e.message);
  process.exitCode = 1;
});
