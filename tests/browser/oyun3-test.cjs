// Oyun Aşaması 3: the worlds screen (grade → 7 subject worlds, only 11th grade Biology open), the world
// start screen with look A and Menti 1 only, addresses and the browser's back button, and the safety net
// (a message instead of an empty screen when the 3D part stops). Nothing may be saved.
// Usage: node tests/browser/oyun3-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';

const SUBJECTS = ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Türk Dili ve Edebiyatı'];

// remembers the game's sound (to check it is stopped)
const watchAudio = (ctx) =>
  ctx.addInitScript(() => {
    const A = window.AudioContext;
    window.AudioContext = class extends A {
      constructor(...a) {
        super(...a);
        window.__audio = this;
      }
    };
  });
const audioState = (page) => page.evaluate(() => (window.__audio ? window.__audio.state : 'none'));
const distance = (page) => page.evaluate(() => Number(document.querySelector('[data-testid=game-state]').dataset.distance));
const saved = (page) => page.evaluate(() => localStorage.length + sessionStorage.length);

async function startWorld(page) {
  await page.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);
}

(async () => {
  const browser = await launch();

  // ---------- worlds screen ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await watchAudio(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() >= 400 && notFound.push(r.url()));

  await page.goto(URL);
  await page.waitForSelector('[data-testid=hub-screen]');
  check('opens on the worlds screen "Menti Dünyaları" with Menti', (await page.textContent('h1')) === 'Menti Dünyaları' && (await page.locator('[data-testid=hub-screen] [data-menti-pose=wave]').count()) === 1);
  check('three grade buttons 9, 10, 11, none chosen yet', (await page.locator('.grades button').allTextContents()).join('|') === '9. sınıf|10. sınıf|11. sınıf' && (await page.locator('.grades [aria-pressed=true]').count()) === 0);
  check('before a grade is chosen: a hint, no world cards', (await page.locator('[data-testid=hub-hint]').isVisible()) && (await page.locator('.world').count()) === 0);
  check('the note names the stage and the open world', /Oyun Aşaması \d/.test(await page.textContent('[data-testid=hub-note]')) && (await page.textContent('[data-testid=hub-note]')).includes('11. sınıf Biyoloji'));
  check('the 3D part is not loaded on the worlds screen', (await page.locator('canvas').count()) === 0);

  await page.click('[data-testid=button-grade-9]');
  check('grade 9: seven subject worlds in order', (await page.locator('.world-subject').allTextContents()).join('|') === SUBJECTS.join('|'));
  check('grade 9: Physics "Akışkanlar" (Laboratuvar) is open, the other six say "Yakında" and cannot be tapped', (await page.locator('.world.is-soon').count()) === 6 && (await page.locator('.worlds button').count()) === 1 && (await page.textContent('[data-testid=world-9-fizik]')).includes('Akışkanlar') && (await page.textContent('[data-testid=world-9-fizik]')).includes('Laboratuvar'));
  check('each card names its game type', (await page.locator('.world-type').allTextContents()).join('|') === 'Bulmaca ve inşa|Laboratuvar|Laboratuvar|Keşif|Zaman yolculuğu|Keşif|Hikâye');
  check('the chosen grade is in the address', page.url().endsWith('?sinif=9'));
  await page.click('[data-testid=button-grade-10]');
  check('grade 10: seven worlds, all "Yakında"', (await page.locator('.world.is-soon').count()) === 7 && (await page.getAttribute('[data-testid=button-grade-10]', 'aria-pressed')) === 'true');
  await page.click('[data-testid=button-grade-11]');
  check('grade 11: Biology "Dolaşım" is open, the other six "Yakında"', (await page.locator('.world.is-open').count()) === 1 && (await page.locator('.world.is-soon').count()) === 6 && (await page.textContent('[data-testid=world-11-biyoloji]')).includes('Dolaşım') && (await page.textContent('[data-testid=world-11-biyoloji]')).includes('görev'));
  await page.click('[data-testid=world-11-fizik]');
  check('tapping a "Yakında" world does nothing', (await page.locator('[data-testid=hub-screen]').isVisible()) && page.url().endsWith('?sinif=11'));

  // ---------- world start screen ----------
  await page.click('[data-testid=world-11-biyoloji]');
  await page.waitForSelector('[data-testid=title-screen]');
  check('the world start screen: "Dolaşım", 11th grade Biology', (await page.textContent('h1')) === 'Dolaşım' && (await page.textContent('[data-testid=world-kicker]')).startsWith('11. sınıf · Biyoloji'));
  check('the world has its own address', page.url().endsWith('?dunya=11-biyoloji'));
  check('no look or Menti buttons any more (look A and Menti 1 only)', (await page.locator('.samples, [data-testid^=button-look], [data-testid^=button-menti]').count()) === 0);
  // (Oyun Aşaması 4: the start screen shows the mission instead of announcing it)
  check('the help names the game stage; the mission "İlk Damla" is shown', /Oyun Aşaması \d/.test(await page.textContent('.title-help')) && (await page.textContent('[data-testid=mission-ilk-damla]')).includes('İlk Damla'));
  await page.click('[data-testid=button-worlds]');
  await page.waitForSelector('[data-testid=hub-screen]');
  check('"← Dünyalar" goes back to grade 11', (await page.getAttribute('[data-testid=button-grade-11]', 'aria-pressed')) === 'true' && page.url().endsWith('?sinif=11'));
  await page.click('[data-testid=world-11-biyoloji]');
  await page.goBack();
  await page.waitForSelector('[data-testid=hub-screen]');
  check('the browser\'s back button also goes back to the worlds', (await page.getAttribute('[data-testid=button-grade-11]', 'aria-pressed')) === 'true');
  await page.goForward();
  await page.waitForSelector('[data-testid=title-screen]');
  check('and forward opens the world again', (await page.textContent('h1')) === 'Dolaşım');

  // ---------- playing ----------
  await startWorld(page);
  check('the game starts; the mission box shows "İlk Damla"', (await distance(page)) > 0 && (await page.textContent('[data-testid=hud-mission]')).includes('İlk Damla'));
  check('the screen edges are darkened (look A)', (await page.evaluate(() => getComputedStyle(document.querySelector('.vignette')).backgroundImage)).includes('0.72'));
  await page.click('[data-testid=button-pause]');
  check('the pause window has no sample buttons and offers both ways back', (await page.locator('.pause .samples').count()) === 0 && (await page.locator('[data-testid=button-title]').isVisible()) && (await page.locator('[data-testid=button-pause-worlds]').isVisible()));
  await page.click('[data-testid=button-pause-worlds]');
  await page.waitForSelector('[data-testid=hub-screen]');
  check('"Dünyalara dön" leaves the game for the worlds of grade 11', (await page.getAttribute('[data-testid=button-grade-11]', 'aria-pressed')) === 'true' && (await page.locator('canvas').count()) === 0);
  check('the sound stops when leaving the game', (await audioState(page)) === 'suspended');
  await page.click('[data-testid=world-11-biyoloji]');
  await startWorld(page);
  check('the sound plays again in a new game', (await audioState(page)) === 'running');
  await page.goBack();
  await page.waitForSelector('[data-testid=hub-screen]');
  check('the back button during the game goes to the worlds and stops the sound', (await page.locator('canvas').count()) === 0 && (await audioState(page)) === 'suspended');

  // ---------- addresses ----------
  await page.goto(URL + '?dunya=11-biyoloji');
  check('?dunya=11-biyoloji opens the world directly', (await page.textContent('h1')) === 'Dolaşım');
  await page.goto(URL + '?dunya=10-fizik');
  check('a world that is not open shows its grade instead', (await page.locator('[data-testid=hub-screen]').isVisible()) && (await page.getAttribute('[data-testid=button-grade-10]', 'aria-pressed')) === 'true');
  await page.goto(URL + '?gorunum=b&menti=2');
  check('old sample links (Oyun Aşaması 2) show the worlds screen', (await page.locator('[data-testid=hub-screen]').isVisible()) && (await page.locator('.world').count()) === 0);

  // ---------- keyboard ----------
  await page.goto(URL);
  await page.focus('[data-testid=button-grade-11]');
  await page.keyboard.press('Enter');
  await page.focus('[data-testid=world-11-biyoloji]');
  await page.keyboard.press('Enter');
  check('grade and world can be chosen with the keyboard', (await page.textContent('h1')) === 'Dolaşım');

  check('nothing is saved in the browser', (await saved(page)) === 0);
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));

  // ---------- safety net: the graphics card stops the picture ----------
  await page.goto(URL + '?dunya=11-biyoloji');
  await startWorld(page);
  await page.evaluate(() => {
    const c = document.querySelector('[data-testid=game-canvas] canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    gl.getExtension('WEBGL_lose_context').loseContext();
  });
  await page.waitForSelector('[data-testid=problem-panel]', { timeout: 10000 });
  check('a lost picture shows "Görüntü durdu" instead of an empty screen', (await page.getAttribute('[data-testid=problem-panel]', 'data-kind')) === 'lost' && (await page.textContent('#problem-title')) === 'Görüntü durdu');
  check('…and the sound stops', (await audioState(page)) === 'suspended');
  await page.click('[data-testid=button-retry-low]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);
  const d1 = await distance(page);
  await page.waitForTimeout(2000);
  const st = await page.evaluate(() => document.querySelector('[data-testid=game-state]').dataset);
  check('"Düşük kalitede yeniden dene" draws again at low quality, chosen by hand', st.quality === 'low' && st.auto === 'false' && (await page.locator('[data-testid=problem-panel]').count()) === 0);
  check('…and the game goes on with sound', Number(st.distance) > d1 && (await audioState(page)) === 'running', `${d1} → ${st.distance}`);
  // a quality change closes the picture on purpose: that is not a problem
  await page.click('[data-testid=button-quality-high]');
  await page.waitForTimeout(3000);
  check('changing the quality is not reported as a problem', (await page.locator('[data-testid=problem-panel]').count()) === 0 && (await page.locator('[data-testid=game-canvas] canvas').count()) === 1);
  await ctx.close();

  // ---------- safety net: the game file cannot be loaded (old version in the browser) ----------
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await watchAudio(c);
    const pg = await c.newPage();
    await pg.route('**/assets/GameCanvas-*.js', (r) => r.abort());
    await pg.goto(URL + '?dunya=11-biyoloji');
    await pg.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
    await pg.waitForSelector('[data-testid=problem-panel]', { timeout: 15000 });
    check('a missing game file shows "Yeni sürüm var" with "Sayfayı yenile"', (await pg.getAttribute('[data-testid=problem-panel]', 'data-kind')) === 'update' && (await pg.locator('[data-testid=button-reload]').isVisible()));
    check('…with a short detail to pass on, and the sound stops', (await pg.textContent('[data-testid=problem-detail]')).length > 5 && (await audioState(pg)) === 'suspended');
    await pg.unroute('**/assets/GameCanvas-*.js');
    await pg.click('[data-testid=button-reload]');
    await pg.waitForSelector('[data-testid=title-screen]');
    await startWorld(pg);
    check('after "Sayfayı yenile" the world opens and plays', (await distance(pg)) > 0);
    await c.close();
  }

  // ---------- safety net: any other error in the 3D part ----------
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pg = await c.newPage();
    await pg.route('**/assets/GameCanvas-*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'throw new Error("deneme hatası");' }));
    await pg.goto(URL + '?dunya=11-biyoloji');
    await pg.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
    await pg.waitForSelector('[data-testid=problem-panel]', { timeout: 15000 });
    check('another error shows "Bir sorun oldu" with the error text', (await pg.getAttribute('[data-testid=problem-panel]', 'data-kind')) === 'error' && (await pg.textContent('[data-testid=problem-detail]')).includes('deneme hatası'));
    check('…and offers "Düşük kalitede yeniden dene"', await pg.locator('[data-testid=button-retry-low]').isVisible());
    await pg.click('[data-testid=button-problem-worlds]');
    await pg.waitForSelector('[data-testid=hub-screen]');
    check('"Dünyalara dön" from the message goes to the worlds', (await pg.getAttribute('[data-testid=button-grade-11]', 'aria-pressed')) === 'true');
    await c.close();
  }

  // ---------- layout: phone portrait, phone landscape, tablet ----------
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    const c = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    const pg = await c.newPage();
    await pg.goto(URL);
    await pg.tap('[data-testid=button-grade-11]');
    const fits = await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    check(`${name}: the worlds screen fits the width`, fits);
    const sizes = await pg.evaluate(() => [...document.querySelectorAll('.grades button, .world')].map((b) => b.getBoundingClientRect().height));
    check(`${name}: grade buttons and world cards are easy to tap (44 px or more)`, sizes.length === 10 && sizes.every((h) => h >= 44), sizes.map(Math.round).join(','));
    await pg.locator('[data-testid=world-11-biyoloji]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=world-11-biyoloji]');
    await pg.waitForSelector('[data-testid=title-screen]');
    const box = await pg.locator('[data-testid=mission-ilk-damla] [data-testid=button-start]').boundingBox();
    const back = await pg.locator('[data-testid=button-worlds]').boundingBox();
    const h1 = await pg.locator('h1').boundingBox();
    check(`${name}: "← Dünyalar" does not cover the title`, back.y + back.height <= h1.y || back.x + back.width <= h1.x);
    await pg.locator('[data-testid=mission-ilk-damla] [data-testid=button-start]').scrollIntoViewIfNeeded();
    check(`${name}: "Başla" can be reached`, !!box);
    await pg.tap('[data-testid=mission-ilk-damla] [data-testid=button-start]');
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.tap('[data-testid=button-pause]');
    const pause = await pg.locator('.pause-box').boundingBox();
    check(`${name}: the pause window fits`, pause.x >= 0 && pause.y >= 0 && pause.x + pause.width <= vp.width && pause.y + pause.height <= vp.height);
    await c.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.log('FAIL test crashed: ' + e.message);
  process.exitCode = 1;
});
