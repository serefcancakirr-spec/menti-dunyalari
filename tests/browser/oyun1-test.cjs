// Oyun Aşaması 1 (technical trial): title screen, start, movement, steering (stick and keys), boost,
// quality buttons, automatic quality, sound button, pause, phone layout, no errors.
// Usage: node tests/browser/oyun1-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const BASE = process.argv[2] || 'http://127.0.0.1:4190/';
// Since Oyun Aşaması 3 the game opens on the worlds screen; this test goes straight to the 11th grade Biology world.
const URL = BASE + '?dunya=11-biyoloji';

// all values read at the same moment (the panel updates 4 times a second)
const state = (page) =>
  page.evaluate(() => {
    const d = document.querySelector('[data-testid=game-state]').dataset;
    return { distance: Number(d.distance), x: Number(d.x), y: Number(d.y), speed: Number(d.speed), quality: d.quality, auto: d.auto, audio: d.audio };
  });

async function averageSpeed(page, seconds) {
  let sum = 0;
  let n = 0;
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    sum += (await state(page)).speed;
    n++;
    await page.waitForTimeout(260);
  }
  return sum / n;
}

(async () => {
  const browser = await launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  await ctx.addInitScript(() => {
    window.__audioMade = 0;
    const A = window.AudioContext;
    window.AudioContext = class extends A {
      constructor(...a) {
        super(...a);
        window.__audioMade++;
      }
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() >= 400 && notFound.push(r.url()));

  await page.goto(URL);
  await page.waitForSelector('[data-testid=title-screen]');
  check('world start screen: topic, subject and Menti', (await page.textContent('h1')) === 'Dolaşım' && (await page.locator('.title-kicker').textContent()).includes('Biyoloji') && (await page.locator('[data-menti-pose=wave]').count()) === 1);
  // (Oyun Aşaması 2 changed the stage number in this text)
  // (Oyun Aşaması 4 added the first mission: the help now explains "Tara")
  check('title screen names the game stage and explains the controls', /Oyun Aşaması \d/.test(await page.textContent('.title-help')) && (await page.textContent('.title-help')).includes('Tara'));
  check('page language is Turkish', (await page.getAttribute('html', 'lang')) === 'tr');
  check('no sound before the first tap', (await page.evaluate(() => window.__audioMade)) === 0);
  check('nothing is saved in the browser', (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0);

  await page.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  check('start: 3D picture appears', await page.locator('[data-testid=game-canvas] canvas').isVisible());
  check('sound starts only after the tap', (await page.evaluate(() => window.__audioMade)) === 1);
  const webgl = await page.evaluate(() => {
    const c = document.querySelector('[data-testid=game-canvas] canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    return !!gl && !gl.isContextLost();
  });
  check('WebGL works', webgl);
  await page.waitForTimeout(3000);
  const s1 = await state(page);
  await page.waitForTimeout(2500);
  const s2 = await state(page);
  check('the flow carries the capsule forward', s2.distance > s1.distance + 0.5, `${s1.distance} → ${s2.distance}`);
  check('starts at medium quality, automatic', s1.quality === 'medium' || s1.auto === 'true');
  check('place label and smoothness meter are shown', (await page.textContent('[data-testid=hud-place]')).includes('Atardamar') && (await page.textContent('[data-testid=fps]')).includes('kare/sn'));

  // steering with the stick: drag to the right, then up
  const box = await page.locator('[data-testid=stick]').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 70, cy, { steps: 4 });
  await page.waitForTimeout(2500);
  const right = await state(page);
  await page.mouse.move(cx, cy - 70, { steps: 4 });
  await page.waitForTimeout(2500);
  const upward = await state(page);
  await page.mouse.up();
  check('stick right moves the capsule right', right.x > 0.4, `x ${right.x}`);
  check('stick up moves the capsule up', upward.y > 0.4, `y ${upward.y}`);
  check('the capsule stays inside the vessel', Math.hypot(upward.x, upward.y) <= 2.25 + 1e-3, `${Math.hypot(upward.x, upward.y)}`);
  check('the knob goes back to the middle', (await page.locator('.stick-knob').getAttribute('style')).includes('translate(0px, 0px)'));

  // keyboard
  const beforeKey = await state(page);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(2500);
  await page.keyboard.up('ArrowLeft');
  const afterKey = await state(page);
  check('arrow key steers left', afterKey.x < beforeKey.x - 0.4, `${beforeKey.x} → ${afterKey.x}`);

  // boost (hold the button)
  const cruise = await averageSpeed(page, 2.5);
  const b = await page.locator('[data-testid=button-boost]').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(400);
  const fast = await averageSpeed(page, 2.5);
  const boostOn = await page.locator('[data-testid=button-boost]').getAttribute('class');
  await page.mouse.up();
  check('holding "Hızlan" makes the capsule faster', fast > cruise * 1.35, `${cruise.toFixed(2)} → ${fast.toFixed(2)}`);
  check('"Hızlan" lights up while held', boostOn.includes('is-on'));

  // automatic quality: this machine draws slowly (software 3D), so it must step down to low
  const fpsNow = Number(((await page.textContent('[data-testid=fps-value]')) || '').replace(/[^0-9]/g, '')) || 0;
  const q = await state(page);
  if (fpsNow < 28) check('slow device: quality stepped down to low by itself', q.quality === 'low' && q.auto === 'true', `fps ${fpsNow}, ${q.quality}`);
  else check('fast device: quality not lowered', q.quality !== 'low', `fps ${fpsNow}`);
  await page.waitForTimeout(8000);
  check('smoothness meter shows the 10-second summary', /Son 10 sn ort\. \d+ · en düşük \d+/.test(await page.textContent('[data-testid=fps-detail]')));

  // quality by hand
  await page.click('[data-testid=button-quality-high]');
  await page.waitForTimeout(1500);
  let st = await state(page);
  check('"Yüksek" chosen by hand', st.quality === 'high' && st.auto === 'false' && (await page.textContent('[data-testid=quality-note]')).includes('sen seçtin'));
  check('picture still drawn after changing quality', await page.locator('[data-testid=game-canvas] canvas').isVisible());
  await page.waitForTimeout(6000);
  st = await state(page);
  check('a hand choice is not changed automatically', st.quality === 'high');
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(800);
  check('"Düşük" chosen by hand', (await state(page)).quality === 'low' && (await page.getAttribute('[data-testid=button-quality-low]', 'aria-pressed')) === 'true');

  // sound button
  await page.click('[data-testid=button-sound]');
  check('sound can be turned off', (await page.textContent('[data-testid=button-sound]')) === 'Ses kapalı');
  await page.click('[data-testid=button-sound]');
  check('and on again', (await page.textContent('[data-testid=button-sound]')) === 'Ses açık');

  // pause
  await page.click('[data-testid=button-pause]');
  await page.waitForSelector('[data-testid=pause-overlay]');
  const p1 = (await page.evaluate(() => document.querySelector('[data-testid=game-state]').dataset.distance));
  await page.waitForTimeout(1500);
  const p2 = (await page.evaluate(() => document.querySelector('[data-testid=game-state]').dataset.distance));
  check('pause stops the capsule', p1 === p2, `${p1} / ${p2}`);
  await page.click('[data-testid=button-resume]');
  await page.waitForTimeout(2000);
  check('"Devam et" continues', (await state(page)).distance > Number(p2));
  await page.keyboard.press('Escape');
  check('Escape pauses', await page.locator('[data-testid=pause-overlay]').isVisible());
  await page.click('[data-testid=button-title]');
  check('"Dünya girişine dön" goes back to the world start screen', await page.locator('[data-testid=title-screen]').isVisible());
  await page.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  await page.waitForTimeout(1500);
  check('a new start begins at the start of the vessel', (await state(page)).distance < 20);
  check('nothing was saved during play', (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0);
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // phone (portrait) and tablet (landscape) layout
  for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 1280, height: 800 }]]) {
    const c = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: name === 'phone' });
    const pg = await c.newPage();
    await pg.goto(URL);
    const wide = await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(`${name}: title fits the width`, wide);
    const start = await pg.locator('[data-testid=mission-ilk-damla] [data-testid=button-start]').boundingBox();
    check(`${name}: "Başla" is on screen`, start && start.y + start.height <= vp.height);
    await pg.tap('[data-testid=mission-ilk-damla] [data-testid=button-start]');
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForTimeout(1000);
    const inside = async (sel) => {
      const r = await pg.locator(sel).boundingBox();
      return r && r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width && r.y + r.height <= vp.height;
    };
    check(`${name}: stick, "Hızlan" and the panel are on screen`, (await inside('[data-testid=stick]')) && (await inside('[data-testid=button-boost]')) && (await inside('.hud-panel')));
    const overlap = await pg.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const a = [r('.stick'), r('.boost'), r('.hud-panel'), r('.hud-place')];
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) return true;
      return false;
    });
    check(`${name}: controls do not cover each other`, !overlap);
    const buttonsInPanel = await pg.evaluate(() => {
      const p = document.querySelector('.hud-panel').getBoundingClientRect();
      return [...document.querySelectorAll('.hud-panel button')].every((b) => {
        const r = b.getBoundingClientRect();
        return r.left >= p.left && r.right <= p.right + 0.5;
      });
    });
    check(`${name}: every panel button fits inside the panel`, buttonsInPanel);
    const noScroll = await pg.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1);
    check(`${name}: the game page does not scroll`, noScroll);
    // touch steering
    const sb = await pg.locator('[data-testid=stick]').boundingBox();
    const cdp = await c.newCDPSession(pg);
    const tx = sb.x + sb.width / 2;
    const ty = sb.y + sb.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tx, y: ty, id: 1 }] });
    for (let k = 1; k <= 4; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx + 15 * k, y: ty, id: 1 }] });
    await pg.waitForTimeout(2500);
    const tx1 = Number(await pg.getAttribute('[data-testid=game-state]', 'data-x'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    check(`${name}: steering with a finger works`, tx1 > 0.3, `x ${tx1}`);
    await c.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.log('FAIL test crashed: ' + e.message);
  process.exitCode = 1;
});
