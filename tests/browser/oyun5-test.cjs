// Oyun Aşaması 5: the mission "Dört Oda" played from start to end by a test player that steers Menti to the
// signposted exits of the four rooms of the heart (it tries a wrong exit once to see Menti's explanation),
// the five archive cards, the valves, the lungs (the blood takes oxygen), the end of the mission, saved
// progress (the same key as Oyun Aşaması 4), the start screen with two missions, the screen layout and no errors.
// Usage: node tests/browser/oyun5-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=11-biyoloji';
const KEY = 'menti-dunyalari:progress:v1';
const M2 = '[data-testid=mission-dort-oda]';

const state = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=game-state]').dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
// Read at once: the note may disappear between two calls, so never wait for it.
const noteText = (page) => page.evaluate(() => document.querySelector('[data-testid=hud-note]')?.textContent ?? '');

/**
 * Swims on until a new card opens (or time runs out): in a room it steers to the right exit (or, with
 * `wrong`, to the first wrong exit until Menti's explanation shows), in a tube it keeps to the middle and
 * holds "Hızlan". Records what it saw on the way.
 */
async function swimFor(page, seconds, seen, wrong = null) {
  const end = Date.now() + seconds * 1000;
  const held = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false, Space: false };
  const hold = async (key, on) => {
    if (held[key] === on) return;
    held[key] = on;
    if (on) await page.keyboard.down(key);
    else await page.keyboard.up(key);
  };
  let tryWrong = !!wrong;
  try {
    while (Date.now() < end) {
      if (await page.locator('[data-testid=new-card]').count()) return true;
      const s = await state(page);
      const note = await noteText(page);
      if (note) seen.notes.add(note);
      if (s.wall === 'true') seen.walls.add(s.exit || 'duvar');
      if (s.room) seen.rooms.add(s.room);
      seen.oxygen[s.piece] = Math.max(seen.oxygen[s.piece] ?? 0, Number(s.oxygen));
      if (tryWrong && note.includes(wrong)) tryWrong = false;
      const inRoom = s.room && s.piece === s.room;
      const dx = Number(tryWrong && inRoom ? s.wrongDx : s.exitDx);
      const dy = Number(tryWrong && inRoom ? s.wrongDy : s.exitDy);
      const d = inRoom ? 0.35 : 0.6;
      await hold('ArrowRight', dx > d);
      await hold('ArrowLeft', dx < -d);
      await hold('ArrowUp', dy > d);
      await hold('ArrowDown', dy < -d);
      await hold('Space', !inRoom);
      await page.waitForTimeout(100);
    }
    return false;
  } finally {
    for (const k of Object.keys(held)) await hold(k, false);
  }
}

async function startMission2(page) {
  await page.click(`${M2} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  // Menti's notes are also read inside the page every 100 ms (a short note can be replaced before the test player reads the screen)
  await page.evaluate(() => {
    window.__notes = [];
    setInterval(() => {
      const t = document.querySelector('[data-testid=hud-note]')?.textContent ?? '';
      if (t && !window.__notes.includes(t)) window.__notes.push(t);
    }, 100);
  });
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(1500);
}

async function card(page) {
  const id = await page.getAttribute('[data-testid=new-card]', 'data-card');
  const text = await page.textContent('[data-testid=new-card]');
  await page.click('[data-testid=button-card-close]');
  return { id, text };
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

  // ---------- start screen: two missions ----------
  await page.goto(URL + '?sinif=11');
  check('worlds screen: Biology shows "5 görev · 0 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 0 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  const m2 = await page.textContent(M2);
  check('world start screen: mission 2 "Dört Oda: Kan kalpte hangi yolu izler?", new', m2.includes('Görev 2') && m2.includes('Dört Oda: Kan kalpte hangi yolu izler?') && m2.includes('Yeni görev'));
  check('mission 2 shows the outcome code BİY.11.2.6', (await page.textContent(`${M2} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: BİY.11.2.6');
  check('all five missions can be started; the archive of mission 2 has five places', (await page.locator('[data-testid=button-start]').count()) === 5 && (await page.textContent(`${M2} [data-testid=intro-archive] summary`)).includes('0/5'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- into the heart ----------
  await startMission2(page);
  const s0 = await state(page);
  check('the heart is shown; Menti starts in the vena cava (blood poor in oxygen)', (await page.getAttribute('[data-testid=game-canvas]', 'data-scene')) === 'heart' && s0.piece === 'aort' && Number(s0.oxygen) < 0.05, JSON.stringify({ piece: s0.piece, oxygen: s0.oxygen }));
  check('mission box: "Dört Oda · 0/5", task "Kalbe gir", place "Kalp", no "Tara" button', (await page.textContent('[data-testid=hud-count]')).includes('0/5') && (await page.textContent('[data-testid=hud-task]')) === 'Kalbe gir' && (await page.textContent('[data-testid=hud-place]')).includes('Kalp') && (await page.locator('[data-testid=button-scan]').count()) === 0);
  const seen = { notes: new Set(), walls: new Set(), rooms: new Set(), oxygen: {} };

  // 1. right atrium
  let ok = await swimFor(page, 120, seen);
  let c = ok ? await card(page) : { id: null, text: '' };
  check('entering the right atrium adds the card "Sağ kulakçık" with the approved text', c.id === 'sag-kulakcik' && c.text.includes('üst ve alt ana toplardamarlarla'), JSON.stringify(c));
  const saved1 = await savedJson(page);
  check('the card is saved under the same key as mission 1', !!saved1 && !!saved1.archive['sag-kulakcik'] && (await page.evaluate(() => localStorage.length)) === 1);
  check('the signposts of the right atrium are shown', (await state(page)).room === 'sag-kulakcik');

  // 2. through the tricuspid valve into the right ventricle
  ok = await swimFor(page, 150, seen);
  c = ok ? await card(page) : { id: null };
  check('through the tricuspid valve: the card "Sağ karıncık"', c.id === 'sag-karincik', JSON.stringify([c.id, [...seen.walls]]));
  check('Menti names the valve it passed', [...seen.notes].some((n) => n.includes('Triküspit kapakçık geçildi')), [...seen.notes].join(' | '));

  // 3. a wrong exit first (aorta), then the pulmonary artery, the lungs and the left atrium
  ok = await swimFor(page, 400, seen, 'Aort sol karıncıktan çıkar');
  c = ok ? await card(page) : { id: null };
  check('a wrong exit is a closed wall: Menti explains "Aort sol karıncıktan çıkar…"', [...seen.notes].some((n) => n.includes('Aort sol karıncıktan çıkar. Sağ karıncık kanı akciğerlere gönderir.')), [...seen.notes].join(' | '));
  check('in the lungs Menti says the blood takes oxygen', [...seen.notes].some((n) => n.includes('Akciğerdesin')), [...seen.notes].join(' | '));
  check('after the lungs the blood is rich in oxygen', (seen.oxygen['akciğer'] ?? 0) > 0.95, JSON.stringify(seen.oxygen));
  check('…and arrives in the left atrium: the card "Sol kulakçık"', c.id === 'sol-kulakcik', JSON.stringify(c.id));

  // 4. through the mitral valve into the left ventricle
  ok = await swimFor(page, 150, seen);
  c = ok ? await card(page) : { id: null };
  check('through the mitral valve: the card "Sol karıncık"', c.id === 'sol-karincik', JSON.stringify(c.id));

  // 5. through the aortic valve
  ok = await swimFor(page, 150, seen);
  c = ok ? await card(page) : { id: null, text: '' };
  check('through the aortic valve: the card "Kapakçıklar"', c.id === 'kapakciklar' && c.text.includes('tek yönde'), JSON.stringify(c.id));
  check('the four rooms were visited in order of the blood', ['sag-kulakcik', 'sag-karincik', 'sol-kulakcik', 'sol-karincik'].every((r) => seen.rooms.has(r)), [...seen.rooms].join(','));
  const pageNotes = await page.evaluate(() => window.__notes);
  check("a closed valve was explained once with the 'lüp-dup' note, or every valve was open on arrival", [...seen.notes, ...pageNotes].some((n) => n.includes("'lüp-dup'")) || ![...seen.walls].some((w) => ['ra-rv', 'rv-pa', 'la-lv', 'lv-ao'].includes(w)), [...seen.walls].join(','));

  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 });
  const done = await page.textContent('[data-testid=mission-done]');
  check('mission finished: Menti cheers, the summary names both circulations and homeostazi', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && done.includes('Küçük dolaşım') && done.includes('Büyük dolaşım') && done.includes('homeostazi'));
  check('…with the outcome code', (await page.textContent('[data-testid=done-outcome]')).includes('BİY.11.2.6'));
  const saved2 = await savedJson(page);
  check('all five cards and the finished mission are saved', ['sag-kulakcik', 'sag-karincik', 'sol-kulakcik', 'sol-karincik', 'kapakciklar'].every((k) => !!saved2.archive[k]) && !!saved2.missions['11-biyoloji/dort-oda']);
  await page.click('[data-testid=button-done-continue]');
  await page.waitForTimeout(800);
  check('"Dolaşmaya devam et": free roaming in the heart, 5/5', (await page.textContent('[data-testid=hud-mission]')).includes('Dört Oda tamamlandı') && (await page.textContent('[data-testid=hud-count]')).includes('5/5'));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the five heart cards', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 5);
  await page.click('[data-testid=button-archive-close]');

  // ---------- after a refresh ----------
  await page.goto(URL + '?sinif=11');
  check('after a refresh the worlds screen shows "5 görev · 1 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 1 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  check('start screen: mission 2 "Tamamlandı", mission 1 still new', (await page.textContent(`${M2} [data-testid=mission-status]`)) === 'Tamamlandı' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === 'Yeni görev');
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: phone portrait, phone landscape, tablet ----------
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    const cx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    const pg = await cx.newPage();
    await pg.goto(WORLD);
    check(`${name}: the start screen with five missions fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pg.locator(`${M2} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M2} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    // Menti's note, shown as in the game, must not cover the controls or the panels
    await pg.waitForSelector('[data-testid=hud-note]', { timeout: 60000 }).catch(() => null);
    const hasNote = (await pg.locator('[data-testid=hud-note]').count()) > 0;
    const boxes = await pg.evaluate(() => {
      const r = (s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { s, left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      };
      return [r('.stick'), r('.boost'), r('.hud-panel'), r('.hud-place'), r('.hud-note')].filter(Boolean);
    });
    const inside = boxes.every((b) => b.left >= 0 && b.top >= 0 && b.right <= vp.width && b.bottom <= vp.height);
    let overlap = '';
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const o = boxes[j];
        if (a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom) overlap += `${a.s}/${o.s} `;
      }
    check(`${name}: Menti's note is shown when entering the heart`, hasNote);
    check(`${name}: stick, "Hızlan", the panel, the mission box and the note are on screen`, inside, JSON.stringify(boxes));
    check(`${name}: they do not cover each other`, overlap === '', overlap);
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
