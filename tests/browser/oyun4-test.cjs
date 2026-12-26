// Oyun Aşaması 4: the mission "İlk Damla" played from start to end by a test player that steers towards the
// marked cell and holds "Tara" (E key or the button), the four archive cards, the end of the mission,
// saved progress (only the key menti-dunyalari:progress:v1, an unreadable value is never overwritten),
// "İlerlememi sil", the screen layout and no errors.
// Usage: node tests/browser/oyun4-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=11-biyoloji';
const KEY = 'menti-dunyalari:progress:v1';

const state = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=game-state]').dataset }));
const savedValue = (page, key = KEY) => page.evaluate((k) => localStorage.getItem(k), key);
const savedJson = async (page) => JSON.parse((await savedValue(page)) || 'null');

/** Steers towards the marked target and holds the scan key until a new card opens (or time runs out). */
async function scanFor(page, kind, seconds = 150) {
  const end = Date.now() + seconds * 1000;
  const held = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false, KeyE: false };
  const hold = async (key, on) => {
    if (held[key] === on) return;
    held[key] = on;
    if (on) await page.keyboard.down(key);
    else await page.keyboard.up(key);
  };
  let sawTarget = false;
  let sawReady = false;
  let sawSlowed = false;
  try {
    while (Date.now() < end) {
      if (await page.locator('[data-testid=new-card]').count()) return { ok: true, sawTarget, sawReady, sawSlowed };
      const s = await state(page);
      const isTarget = s.target === kind;
      if (isTarget) sawTarget = true;
      if (s.ready === 'true') sawReady = true;
      if (s.slowed === 'true') sawSlowed = true;
      const dx = isTarget ? Number(s.targetDx) : 0;
      const dy = isTarget ? Number(s.targetDy) : 0;
      await hold('ArrowRight', dx > 0.5);
      await hold('ArrowLeft', dx < -0.5);
      await hold('ArrowUp', dy > 0.5);
      await hold('ArrowDown', dy < -0.5);
      await hold('KeyE', s.ready === 'true');
      await page.waitForTimeout(120);
    }
    return { ok: false, sawTarget, sawReady, sawSlowed };
  } finally {
    for (const k of Object.keys(held)) await hold(k, false);
  }
}

async function startGame(page) {
  await page.click('[data-testid=mission-ilk-damla] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  // low quality by hand: the test machine draws without a graphics card
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(2500);
}

(async () => {
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() >= 400 && notFound.push(r.url()));

  // ---------- before playing ----------
  await page.goto(URL + '?sinif=11');
  await page.waitForSelector('[data-testid=hub-screen]');
  check('worlds screen: Biology shows "5 görev · 0 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 0 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  const card = await page.textContent('[data-testid=mission-ilk-damla]');
  check('world start screen: mission 1 "İlk Damla: Kanın içinde ne var?", new', card.includes('Görev 1') && card.includes('İlk Damla: Kanın içinde ne var?') && card.includes('Yeni görev'));
  check('the official outcome code is shown', (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-outcome]')) === 'Öğrenme çıktısı: BİY.11.2.6');
  check('nothing written by a visit; no "İlerlememi sil" while nothing is saved', (await page.evaluate(() => localStorage.length)) === 0 && (await page.locator('[data-testid=button-erase]').count()) === 0);
  check('"Başla" starts the mission', (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=button-start]')) === 'Başla');

  // ---------- step 1: a red blood cell ----------
  await startGame(page);
  check('mission box: "İlk Damla · 0/4", task "Bir alyuvar tara"', (await page.textContent('[data-testid=hud-count]')).includes('0/4') && (await page.textContent('[data-testid=hud-task]')) === 'Bir alyuvar tara');
  check('the "Tara" button is shown next to "Hızlan"', await page.locator('[data-testid=button-scan]').isVisible());
  let r = await scanFor(page, 'red', 90);
  let slowedSeen = r.sawSlowed;
  check('a red blood cell is marked, can be reached and scanned', r.ok && r.sawTarget && r.sawReady, JSON.stringify(r));
  check('new card "Alyuvar" with the approved text', (await page.getAttribute('[data-testid=new-card]', 'data-card')) === 'alyuvar' && (await page.textContent('[data-testid=new-card]')).includes('hemoglobin'));
  let saved = await savedJson(page);
  check('the card is saved on this device (only the progress key)', !!saved && saved.version === 1 && !!saved.archive.alyuvar && (await page.evaluate(() => localStorage.length)) === 1);
  const d1 = (await state(page)).distance;
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  check('while a card is open the game stands still and Escape does not open the pause window', (await state(page)).distance === d1 && (await page.locator('[data-testid=pause-overlay]').count()) === 0);
  await page.click('[data-testid=button-card-close]');
  await page.waitForTimeout(1000);
  check('after "Devam": task "Bir akyuvar bul ve tara", 1/4', (await page.textContent('[data-testid=hud-task]')) === 'Bir akyuvar bul ve tara' && (await page.textContent('[data-testid=hud-count]')).includes('1/4'));

  // leaving and coming back keeps the found card
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('start screen after leaving: "1/4 kart bulundu", "Göreve devam et"', (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === '1/4 kart bulundu' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=button-start]')) === 'Göreve devam et');
  await startGame(page);
  check('the mission goes on with the white blood cell', (await page.textContent('[data-testid=hud-task]')) === 'Bir akyuvar bul ve tara');

  // ---------- step 2: a white blood cell (near the wall) ----------
  r = await scanFor(page, 'white', 240);
  check('a white blood cell is marked; steering to it and scanning works', r.ok && r.sawTarget, JSON.stringify(r));
  slowedSeen = slowedSeen || r.sawSlowed;
  check('new card "Akyuvar"', (await page.getAttribute('[data-testid=new-card]', 'data-card')) === 'akyuvar');
  await page.click('[data-testid=button-card-close]');

  // ---------- step 3: a platelet ----------
  r = await scanFor(page, 'platelet', 180);
  check('a platelet is marked and scanned', r.ok && r.sawTarget, JSON.stringify(r));
  slowedSeen = slowedSeen || r.sawSlowed;
  check('while "Tara" is held next to a marked cell, Menti slows down to its speed', slowedSeen);
  check('new card "Trombosit"', (await page.getAttribute('[data-testid=new-card]', 'data-card')) === 'trombosit');
  await page.click('[data-testid=button-card-close]');
  await page.waitForTimeout(800);

  // ---------- step 4: plasma (anywhere) ----------
  const s4 = await state(page);
  check('plasma can be scanned anywhere (no target needed)', s4.ready === 'true' && s4.target === '', JSON.stringify({ ready: s4.ready, target: s4.target }));
  // with the on-screen button this time
  const b = await page.locator('[data-testid=button-scan]').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForSelector('[data-testid=new-card]', { timeout: 60000 }).catch(() => {});
  await page.mouse.up();
  check('holding the "Tara" button scans the plasma', (await page.getAttribute('[data-testid=new-card]', 'data-card')) === 'plazma');
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', Object.keys(saved.archive).sort().join(',') === 'akyuvar,alyuvar,plazma,trombosit' && !!saved.missions['11-biyoloji/ilk-damla']);
  await page.click('[data-testid=button-card-close]');

  // ---------- end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]');
  check('mission finished: Menti cheers, summary about homeostazi', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && (await page.textContent('[data-testid=done-summary]')).includes('homeostazi'));
  check('…with the outcome code and the next mission', (await page.textContent('[data-testid=done-outcome]')).includes('BİY.11.2.6') && (await page.textContent('[data-testid=mission-done]')).includes('Dört Oda'));
  await page.click('[data-testid=button-done-continue]');
  await page.waitForTimeout(1500);
  check('"Dolaşmaya devam et": free roaming, no "Tara" button, 4/4', (await page.textContent('[data-testid=hud-mission]')).includes('İlk Damla tamamlandı') && (await page.locator('[data-testid=button-scan]').count()) === 0 && (await page.textContent('[data-testid=hud-count]')).includes('4/4'));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the four cards', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 4);
  await page.click('[data-testid=button-archive-close]');

  // ---------- after a refresh ----------
  await page.goto(URL + '?sinif=11');
  check('after a refresh the worlds screen shows "1 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 1 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  check('start screen: "Tamamlandı", "Görevi yeniden oyna", archive 4/4', (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === 'Tamamlandı' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=button-start]')) === 'Görevi yeniden oyna' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=intro-archive] summary')).includes('4/4'));
  await page.click('[data-testid=mission-ilk-damla] [data-testid=intro-archive] summary');
  check('the archive can be read on the start screen', (await page.locator('[data-testid=mission-ilk-damla] [data-testid=intro-archive] .is-found').count()) === 4);
  await startGame(page);
  check('playing again starts from the first card, the archive stays', (await page.textContent('[data-testid=hud-task]')) === 'Bir alyuvar tara' && (await page.textContent('[data-testid=hud-count]')).includes('4/4'));
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');

  // ---------- erasing ----------
  await page.click('[data-testid=button-erase]');
  await page.click('[data-testid=button-erase-no]');
  check('"Vazgeç" keeps the progress', !!(await savedValue(page)));
  await page.evaluate(() => localStorage.setItem('baska-site', 'kalsin'));
  await page.click('[data-testid=button-erase]');
  await page.click('[data-testid=button-erase-yes]');
  check('"Evet, sil" removes only the progress key', (await savedValue(page)) === null && (await savedValue(page, 'baska-site')) === 'kalsin');
  check('…and the mission is new again', (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === 'Yeni görev' && (await page.locator('[data-testid=button-erase]').count()) === 0);

  // ---------- a saved value that cannot be read ----------
  await page.evaluate((k) => localStorage.setItem(k, '{bozuk'), KEY);
  await page.reload();
  await page.waitForSelector('[data-testid=title-screen]');
  check('an unreadable saved value is reported on the start screen', await page.locator('[data-testid=progress-unreadable]').isVisible());
  await startGame(page);
  r = await scanFor(page, 'red', 90);
  check('the mission can still be played…', r.ok);
  check('…but the unreadable value is not overwritten', (await savedValue(page)) === '{bozuk');
  await page.click('[data-testid=button-card-close]');
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  await page.click('[data-testid=button-erase]');
  await page.click('[data-testid=button-erase-yes]');
  check('"İlerlememi sil" removes it', (await savedValue(page)) === null && (await page.locator('[data-testid=progress-unreadable]').count()) === 0);

  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: phone portrait, phone landscape, tablet ----------
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    const c = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    const pg = await c.newPage();
    await pg.goto(WORLD);
    const fits = await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    check(`${name}: the start screen with the mission fits the width`, fits);
    await pg.locator('[data-testid=mission-ilk-damla] [data-testid=button-start]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=mission-ilk-damla] [data-testid=button-start]');
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForTimeout(1000);
    const boxes = await pg.evaluate(() => {
      const r = (s) => {
        const b = document.querySelector(s).getBoundingClientRect();
        return { s, left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      };
      return [r('.stick'), r('.boost'), r('.scan'), r('.hud-panel'), r('.hud-place')];
    });
    const inside = boxes.every((b) => b.left >= 0 && b.top >= 0 && b.right <= innerWidthOf(vp) && b.bottom <= vp.height);
    let overlap = '';
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const o = boxes[j];
        if (a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom) overlap += `${a.s}/${o.s} `;
      }
    check(`${name}: stick, "Tara", "Hızlan", the panel and the mission box are on screen`, inside);
    check(`${name}: they do not cover each other`, overlap === '', overlap);
    const tara = await pg.locator('[data-testid=button-scan]').boundingBox();
    check(`${name}: "Tara" is big enough for a thumb`, tara.width >= 80 && tara.height >= 80);
    await pg.tap('[data-testid=button-archive]');
    const box = await pg.locator('[data-testid=archive-overlay] .pause-box').boundingBox();
    check(`${name}: Menti Arşivi fits on the screen`, box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height);
    await c.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.log('FAIL test crashed: ' + e.message);
  process.exit(1); // (the browser may still be open)
});

function innerWidthOf(vp) {
  return vp.width;
}
