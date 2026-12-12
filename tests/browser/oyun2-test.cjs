// Oyun Aşaması 2 (visual samples): look A/B/C and Menti 1/2 pickers on the title screen and in the
// pause window, the address (?gorunum=b&menti=2), the label in the game, nothing saved, no errors.
// Usage: node tests/browser/oyun2-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';

const state = (page) =>
  page.evaluate(() => {
    const d = document.querySelector('[data-testid=game-state]').dataset;
    return { distance: Number(d.distance), look: d.look, menti: d.menti, quality: d.quality };
  });
const pressed = (page, id) => page.getAttribute(`[data-testid=${id}]`, 'aria-pressed');

(async () => {
  const browser = await launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(URL);
  await page.waitForSelector('[data-testid=title-screen]');
  check('title screen says this is Oyun Aşaması 2', (await page.textContent('.title-help')).includes('Oyun Aşaması 2'));
  check('three looks and two Menti forms to choose from', (await page.locator('[data-testid^=button-look-]').count()) === 3 && (await page.locator('[data-testid^=button-menti-]').count()) === 2);
  check('look A and Menti 1 are chosen at first', (await pressed(page, 'button-look-a')) === 'true' && (await pressed(page, 'button-menti-capsule')) === 'true');
  check('the names are Turkish', (await page.textContent('[data-testid=sample-picker]')).includes('Derin kırmızı') && (await page.textContent('[data-testid=sample-picker]')).includes('Dalgıç Menti'));

  await page.click('[data-testid=button-look-c]');
  await page.click('[data-testid=button-menti-diver]');
  check('choosing C and Menti 2 on the title screen', (await pressed(page, 'button-look-c')) === 'true' && (await pressed(page, 'button-look-a')) === 'false' && (await pressed(page, 'button-menti-diver')) === 'true');
  check('the note follows the choice', (await page.textContent('[data-testid=look-note]')).includes('aydınlık') && (await page.textContent('[data-testid=menti-note]')).includes('kask'));

  await page.click('[data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);
  let s = await state(page);
  check('the game uses the chosen sample', s.look === 'c' && s.menti === 'diver', `${s.look} ${s.menti}`);
  check('the screen shows "Örnek C · Menti 2"', (await page.textContent('[data-testid=hud-sample]')).includes('Örnek C · Menti 2'));
  check('the screen edges follow the look', Math.abs(Number(await page.evaluate(() => getComputedStyle(document.querySelector('.vignette')).getPropertyValue('--vignette'))) - 0.55) < 1e-6);

  // change the sample in the pause window
  await page.click('[data-testid=button-pause]');
  await page.waitForSelector('[data-testid=pause-overlay]');
  check('the pause window has the sample pickers', await page.locator('[data-testid=pause-overlay] [data-testid=sample-picker]').isVisible());
  const before = (await state(page)).distance;
  await page.click('[data-testid=button-look-b]');
  await page.click('[data-testid=button-menti-capsule]');
  await page.waitForTimeout(1500);
  s = await state(page);
  check('changing to B and Menti 1 while paused', s.look === 'b' && s.menti === 'capsule' && (await page.textContent('[data-testid=hud-sample]')).includes('Örnek B · Menti 1'));
  check('the game stays paused while choosing', s.distance === before && (await page.locator('[data-testid=pause-overlay]').isVisible()));
  await page.click('[data-testid=button-resume]');
  await page.waitForTimeout(2000);
  s = await state(page);
  check('"Devam et": the journey goes on from the same place', s.distance > before && s.distance < before + 40, `${before} → ${s.distance}`);
  check('the picture is still drawn after the change', await page.locator('[data-testid=game-canvas] canvas').isVisible());

  // every look with every quality draws without errors (B has film grain only where the glow effect is on)
  for (const q of ['high', 'low']) {
    await page.click(`[data-testid=button-quality-${q}]`);
    for (const l of ['a', 'b', 'c']) {
      await page.click('[data-testid=button-pause]');
      await page.click(`[data-testid=button-look-${l}]`);
      await page.click('[data-testid=button-resume]');
      await page.waitForTimeout(900);
    }
  }
  s = await state(page);
  check('all looks drawn at high and low quality', s.look === 'c' && s.quality === 'low');

  // back to the title keeps the choice (until the page is refreshed)
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the title screen remembers the choice during the visit', (await pressed(page, 'button-look-c')) === 'true' && (await pressed(page, 'button-menti-capsule')) === 'true');
  check('nothing is saved in the browser', (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0);
  await page.reload();
  await page.waitForSelector('[data-testid=title-screen]');
  check('after a refresh: A and Menti 1 again', (await pressed(page, 'button-look-a')) === 'true' && (await pressed(page, 'button-menti-capsule')) === 'true');

  // a sample named in the address
  await page.goto(URL + '?gorunum=b&menti=2');
  await page.waitForSelector('[data-testid=title-screen]');
  check('the address can choose a sample (?gorunum=b&menti=2)', (await pressed(page, 'button-look-b')) === 'true' && (await pressed(page, 'button-menti-diver')) === 'true');
  await page.goto(URL + '?gorunum=x&menti=7');
  await page.waitForSelector('[data-testid=title-screen]');
  check('an unknown sample in the address gives A and Menti 1', (await pressed(page, 'button-look-a')) === 'true' && (await pressed(page, 'button-menti-capsule')) === 'true');

  // keyboard: the picker buttons can be reached and used with the keyboard
  await page.focus('[data-testid=button-look-b]');
  await page.keyboard.press('Enter');
  check('a sample can be chosen with the keyboard', (await pressed(page, 'button-look-b')) === 'true');
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // phone and tablet: the pickers fit, "Başla" is reachable, the pause window fits
  for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['phone landscape', { width: 844, height: 390 }], ['tablet', { width: 1280, height: 800 }]]) {
    const c = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: name.startsWith('phone') });
    const pg = await c.newPage();
    await pg.goto(URL);
    check(`${name}: title fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const fits = await pg.evaluate(() =>
      [...document.querySelectorAll('[data-testid=sample-picker] button')].every((b) => {
        const r = b.getBoundingClientRect();
        return r.left >= 0 && r.right <= window.innerWidth && r.height >= 36;
      }),
    );
    check(`${name}: sample buttons fit and are big enough to tap`, fits);
    await pg.tap('[data-testid=button-menti-diver]');
    await pg.locator('[data-testid=button-start]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-start]');
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForTimeout(800);
    await pg.tap('[data-testid=button-pause]');
    await pg.waitForSelector('[data-testid=pause-overlay]');
    const box = await pg.locator('.pause-box').boundingBox();
    check(`${name}: pause window fits the screen`, box && box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width + 0.5 && box.y + box.height <= vp.height + 0.5);
    await pg.locator('[data-testid=button-resume]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-look-b]');
    await pg.tap('[data-testid=button-resume]');
    await pg.waitForTimeout(500);
    check(`${name}: choosing in the pause window by touch`, (await pg.getAttribute('[data-testid=game-state]', 'data-look')) === 'b' && !(await pg.locator('[data-testid=pause-overlay]').isVisible()));
    await c.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.log('FAIL test crashed: ' + e.message);
  process.exitCode = 1;
});
