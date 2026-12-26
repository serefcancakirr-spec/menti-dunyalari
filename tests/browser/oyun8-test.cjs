// Oyun Aşaması 8: the mission "Tam Tur" played from start to end by a test player: from the vena cava through
// the heart (no signposts) to the lungs ("Yükle" 3 cells), back through the left heart and the aorta to the leg
// muscle ("Bırak" 3 cells) and back to the right atrium; then the student's map is built (one wrong tap first).
// Checks the five archive cards, Menti's notes (they never name the way), the small map lighting up, the map
// window, the end of the mission, saved progress (the same key as Oyun Aşaması 4), the start screen with five
// missions, the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun8-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=11-biyoloji';
const KEY = 'menti-dunyalari:progress:v1';
const M5 = '[data-testid=mission-tam-tur]';
const ORDER = ['sag-karincik', 'akciger-atardamari', 'akciger-kilcallari', 'akciger-toplardamarlari', 'sol-kulakcik', 'sol-karincik', 'aort', 'vucut-kilcallari', 'ana-toplardamarlar'];

const state = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=game-state]').dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const noteText = (page) => page.evaluate(() => document.querySelector('[data-testid=hud-note]')?.textContent ?? '');
const has = async (page, sel) => (await page.locator(sel).count()) > 0;

/**
 * Swims on until a new card or the map window opens (or time runs out): in a room to the right exit, in the
 * lungs or the muscle to the marked place (holding "Yükle" or "Bırak" there), elsewhere along the middle.
 */
async function swimFor(page, seconds, seen) {
  const end = Date.now() + seconds * 1000;
  const held = {};
  const hold = async (key, on) => {
    if (!!held[key] === on) return;
    held[key] = on;
    if (on) await page.keyboard.down(key);
    else await page.keyboard.up(key);
  };
  try {
    while (Date.now() < end) {
      if ((await has(page, '[data-testid=new-card]')) || (await has(page, '[data-testid=map-builder]'))) return true;
      const s = await state(page);
      const note = await noteText(page);
      if (note) seen.notes.add(note);
      const ui = await page.evaluate(() => ({
        task: document.querySelector('[data-testid=hud-task]')?.textContent ?? '',
        load: !!document.querySelector('[data-testid=button-load]'),
        release: !!document.querySelector('[data-testid=button-release]'),
        scan: !!document.querySelector('[data-testid=button-scan]'),
      }));
      seen.tasks.add(ui.task);
      seen.buttons.add(`${ui.task.replace(/ \(\d+\/\d+\)$/, '')}:${ui.load ? 'yükle' : ''}${ui.release ? 'bırak' : ''}${ui.scan ? 'tara' : ''}`);
      const inRoom = s.room && s.piece === s.room;
      const inSpot = (s.piece === 'akciğer' || s.piece === 'aort') && Number(s.alv) >= 0 && (ui.load || ui.release);
      const dx = Number(inSpot ? s.alvDx : s.exitDx);
      const dy = Number(inSpot ? s.alvDy : s.exitDy);
      const d = inRoom ? 0.35 : inSpot ? 0.2 : 0.6;
      await hold('ArrowRight', dx > d);
      await hold('ArrowLeft', dx < -d);
      await hold('ArrowUp', dy > d);
      await hold('ArrowDown', dy < -d);
      await hold('Space', !inRoom && !inSpot);
      await hold('KeyR', (ui.load || ui.release) && s.alvIn === 'true');
      await page.waitForTimeout(100);
    }
    return false;
  } finally {
    for (const k of Object.keys(held)) await hold(k, false);
  }
}

async function card(page) {
  const id = await page.getAttribute('[data-testid=new-card]', 'data-card');
  const text = await page.textContent('[data-testid=new-card]');
  await page.click('[data-testid=button-card-close]');
  return { id, text };
}
const cardOr = async (page, ok) => (ok && (await has(page, '[data-testid=new-card]')) ? card(page) : { id: null });

(async () => {
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() === 404 && notFound.push(r.url()));

  // ---------- start screen: five missions ----------
  await page.goto(URL + '?sinif=11');
  check('worlds screen: Biology shows "5 görev · 0 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 0 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  const m5 = await page.textContent(M5);
  check('world start screen: mission 5 "Tam Tur: Kan vücutta nasıl tam bir tur atar?", new', m5.includes('Görev 5') && m5.includes('Tam Tur: Kan vücutta nasıl tam bir tur atar?') && m5.includes('Yeni görev'));
  check('mission 5 shows the outcome code BİY.11.2.6', (await page.textContent(`${M5} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: BİY.11.2.6');
  check('five start buttons; the archive of mission 5 has five places', (await page.locator('[data-testid=button-start]').count()) === 5 && (await page.textContent(`${M5} [data-testid=intro-archive] summary`)).includes('0/5'));
  check('the help text names Görev 5 and the map', (await page.textContent('.title-help')).includes("Görev 5'te tabela yok") && (await page.textContent('.title-help')).includes('dolaşım haritasını kur'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- the mission ----------
  await page.click(`${M5} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  const firstNote = await page.waitForFunction(() => {
    const t = document.querySelector('[data-testid=hud-note]')?.textContent ?? '';
    return t.includes('rehbersiz') ? t : false;
  }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(1500);
  const s0 = await state(page);
  check('the heart without signposts; Menti starts in the vena cava (blood poor in oxygen)', (await page.getAttribute('[data-testid=game-canvas]', 'data-scene')) === 'heart' && (await page.getAttribute('[data-testid=game-canvas]', 'data-signs')) === 'false' && s0.piece === 'aort' && s0.zone === 'vein' && Number(s0.oxygen) < 0.1, JSON.stringify({ piece: s0.piece, zone: s0.zone, oxygen: s0.oxygen }));
  check('mission box: "Tam Tur · 0/5", task "Kana oksijen kazandır (0/3)", place "Bütün vücut"', (await page.textContent('[data-testid=hud-count]')).includes('0/5') && (await page.textContent('[data-testid=hud-task]')) === 'Kana oksijen kazandır (0/3)' && (await page.textContent('[data-testid=hud-mission]')).includes('Bütün vücut'));
  check('the small map is in the mission box and lights up where Menti is (the veins)', (await page.getAttribute('[data-testid=tour-minimap]', 'data-here')) === 'ana-toplardamarlar' && Number(await page.getAttribute('[data-testid=tour-minimap]', 'data-lit')) >= 1);
  check('no meters and no evidence notebook in this mission', !(await has(page, '[data-testid=breath-meter]')) && !(await has(page, '[data-testid=muscle-meter]')) && !(await has(page, '[data-testid=button-evidence]')));
  check("Menti's first note: no signposts, find the way", String(firstNote).includes('tabela yok'), firstNote);

  const seen = { notes: new Set(), tasks: new Set(), buttons: new Set() };
  let c = await cardOr(page, await swimFor(page, 400, seen));
  check('three red blood cells loaded in the lungs: the card "Küçük dolaşım"', c.id === 'kucuk-dolasim' && c.text.includes('sol kulakçıkta biter'), JSON.stringify(c.id));
  check('in the rooms Menti only asks where the blood goes', [...seen.notes].includes('Bu oda: Sağ kulakçık. Kan buradan nereye gider?') && [...seen.notes].includes('Bu oda: Sağ karıncık. Kan buradan nereye gider?'), [...seen.notes].join(' | '));
  check('"Yükle" (never "Bırak") while oxygen is to be loaded; the task counts', seen.buttons.has('Kana oksijen kazandır:yükle') && ![...seen.buttons].some((b) => b.includes('bırak')) && [...seen.tasks].some((t) => /^Kana oksijen kazandır \([12]\/3\)$/.test(t)), [...seen.tasks].join(' | '));
  const saved1 = await savedJson(page);
  check('the card is saved under the same key as the other missions', !!saved1 && !!saved1.archive['kucuk-dolasim'] && (await page.evaluate(() => localStorage.length)) === 1);

  c = await cardOr(page, await swimFor(page, 400, seen));
  check('into the left ventricle: the card "Sol karıncık duvarı"', c.id === 'sol-karincik-duvari' && c.text.includes('sağdakinden kalındır'), JSON.stringify(c.id));

  seen.buttons.clear();
  c = await cardOr(page, await swimFor(page, 400, seen));
  check('three red blood cells give their oxygen in the muscle: the card "Büyük dolaşım"', c.id === 'buyuk-dolasim' && c.text.includes('sağ kulakçıkta biter'), JSON.stringify(c.id));
  check('"Bırak" (never "Yükle") in the muscle; the task counts', seen.buttons.has('Kasa oksijen ver:bırak') && ![...seen.buttons].some((b) => b.includes('yükle')) && [...seen.tasks].some((t) => /^Kasa oksijen ver \([12]\/3\)$/.test(t)), [...seen.buttons].join(','));
  check('Menti counts the cells in the muscle', [...seen.notes].some((n) => /^Oksijen kasa geçti: [12]\/3$/.test(n)), [...seen.notes].join(' | '));

  c = await cardOr(page, await swimFor(page, 400, seen));
  check('back in the right atrium: the card "Ana toplardamarlar"', c.id === 'ana-toplardamarlar' && c.text.includes('geri akmasını önler'), JSON.stringify(c.id));
  check('Menti never told the way: no note about signposts', ![...seen.notes].some((n) => n.includes('Tabela')), [...seen.notes].join(' | '));
  const lit = Number(await page.getAttribute('[data-testid=tour-minimap]', 'data-lit'));
  check('the small map lit up all ten places of the loop on the way', lit === 10, String(lit));

  // ---------- the map ----------
  await page.waitForSelector('[data-testid=map-builder]', { timeout: 10000 }).catch(() => null);
  check('after the card the map window opens by itself: "1/10 durak", the right atrium placed', (await has(page, '[data-testid=map-builder]')) && (await page.textContent('[data-testid=map-count]')) === '1/10 durak' && (await page.getAttribute('[data-testid=map-builder] [data-testid=tour-map]', 'data-lit')) === '1');
  check('nine stops to choose from, none of them the right atrium', (await page.locator('[data-testid=map-choices] button').count()) === 9 && !(await has(page, '[data-testid=map-stop-sag-kulakcik]')));
  await page.click('[data-testid=map-stop-aort]');
  check('a wrong tap: the map stays, a hint for the next stop appears', (await page.textContent('[data-testid=map-count]')) === '1/10 durak' && (await page.textContent('[data-testid=map-hint]')).includes('kapakçıktan geçip altındaki odaya iner'));
  for (const id of ORDER) await page.click(`[data-testid=map-stop-${id}]`);
  check('all stops in order: "10/10 durak", the whole map lit, "Harita tamam!"', (await page.textContent('[data-testid=map-count]')) === '10/10 durak' && (await page.getAttribute('[data-testid=map-builder] [data-testid=tour-map]', 'data-lit')) === '10' && (await page.textContent('[data-testid=map-done]')).includes('Harita tamam!'));
  await page.click('[data-testid=button-map-done]');
  c = await cardOr(page, true);
  check('the map finished: the card "Dolaşım ve homeostazi"', c.id === 'dolasim-homeostazi' && c.text.includes('(homeostazi)'), JSON.stringify(c.id));

  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await page.textContent('[data-testid=mission-done]') : '';
  check('mission finished: Menti cheers; the summary names both circulations and homeostazi', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && done.includes('küçük dolaşım') && done.includes('büyük dolaşım') && done.includes('homeostazi'));
  check('…with the student\'s map (all ten stops, the colour key), the outcome code and the end of the world', (await page.getAttribute('[data-testid=done-map] [data-testid=tour-map]', 'data-lit')) === '10' && (await page.textContent('[data-testid=done-map]')).includes('oksijeni az') && (await page.textContent('[data-testid=done-outcome]')).includes('BİY.11.2.6') && done.includes('Biyoloji dünyasının bütün görevlerini tamamladın!'));
  const saved2 = await savedJson(page);
  check('all five cards and the finished mission are saved', ['kucuk-dolasim', 'sol-karincik-duvari', 'buyuk-dolasim', 'ana-toplardamarlar', 'dolasim-homeostazi'].every((k) => !!saved2.archive[k]) && !!saved2.missions['11-biyoloji/tam-tur']);
  check('the saved shape is unchanged: {version, missions, archive}', JSON.stringify(Object.keys(saved2).sort()) === '["archive","missions","version"]' && saved2.version === 1);
  await page.click('[data-testid=button-done-continue]');
  await page.waitForTimeout(800);
  check('"Dolaşmaya devam et": free roaming, 5/5, no "Yükle" or "Bırak"', (await page.textContent('[data-testid=hud-mission]')).includes('Tam Tur tamamlandı') && (await page.textContent('[data-testid=hud-count]')).includes('5/5') && !(await has(page, '[data-testid=button-load]')) && !(await has(page, '[data-testid=button-release]')));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the five cards of the mission', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 5);
  await page.click('[data-testid=button-archive-close]');

  await page.goto(URL + '?sinif=11');
  check('after a refresh the worlds screen shows "5 görev · 1 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 1 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  check('start screen: mission 5 "Tamamlandı", mission 4 still new', (await page.textContent(`${M5} [data-testid=mission-status]`)) === 'Tamamlandı' && (await page.textContent('[data-testid=mission-kas-acil-durumu] [data-testid=mission-status]')) === 'Yeni görev');
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: the first step (the small map, "Yükle", the note) and the map window; phones and a tablet ----------
  const progress = JSON.stringify({ version: 1, missions: {}, archive: { 'kucuk-dolasim': '2026-12-26T10:00:00.000Z', 'sol-karincik-duvari': '2026-12-26T10:01:00.000Z', 'buyuk-dolasim': '2026-12-26T10:02:00.000Z', 'ana-toplardamarlar': '2026-12-26T10:03:00.000Z' } });
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    // the first step, with nothing saved
    const cx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    const pg = await cx.newPage();
    await pg.goto(WORLD);
    check(`${name}: the start screen with five missions fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pg.locator(`${M5} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M5} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForSelector('[data-testid=hud-note]', { timeout: 60000 }).catch(() => null);
    const boxes = await pg.evaluate(() => {
      const r = (s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { s, left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      };
      return [r('.stick'), r('.boost'), r('[data-testid=button-load]'), r('.hud-panel'), r('.hud-place'), r('.hud-note')].filter(Boolean);
    });
    const inside = boxes.length === 6 && boxes.every((b) => b.left >= 0 && b.top >= 0 && b.right <= vp.width && b.bottom <= vp.height);
    let overlap = '';
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const o = boxes[j];
        if (a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom) overlap += `${a.s}/${o.s} `;
      }
    const mapIn = await pg.evaluate(() => {
      const m = document.querySelector('[data-testid=tour-minimap]')?.getBoundingClientRect();
      const box = document.querySelector('.hud-place')?.getBoundingClientRect();
      return !!m && !!box && m.width > 40 && m.left >= box.left - 1 && m.right <= box.right + 1 && m.bottom <= box.bottom + 1;
    });
    check(`${name}: stick, "Hızlan", "Yükle", the panel, the mission box and the note are on screen`, inside, JSON.stringify(boxes));
    check(`${name}: they do not cover each other`, overlap === '', overlap);
    check(`${name}: the small map is inside the mission box`, mapIn);
    await cx.close();

    // the map window, with the first four cards saved
    const cm = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    await cm.addInitScript(([k, v]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(k, v);
        sessionStorage.setItem('seeded', '1');
      }
    }, [KEY, progress]);
    const pm = await cm.newPage();
    await pm.goto(WORLD);
    await pm.locator(`${M5} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pm.tap(`${M5} [data-testid=button-start]`);
    await pm.waitForSelector('[data-testid=map-builder]', { timeout: 60000 }).catch(() => null);
    const fit = await pm.evaluate(() => {
      const box = document.querySelector('[data-testid=map-builder] .pause-box')?.getBoundingClientRect();
      const small = [...document.querySelectorAll('[data-testid=map-choices] button')].filter((b) => b.getBoundingClientRect().height < 44).length;
      return !!box && box.left >= 0 && box.right <= window.innerWidth + 1 && box.top >= -1 && box.bottom <= window.innerHeight + 1 && small === 0 && document.documentElement.scrollWidth <= window.innerWidth + 1;
    });
    check(`${name}: saved progress opens the map window; it fits the screen and its buttons are big enough to tap`, (await has(pm, '[data-testid=map-builder]')) && fit);
    for (const id of ORDER) {
      await pm.locator(`[data-testid=map-stop-${id}]`).scrollIntoViewIfNeeded();
      await pm.tap(`[data-testid=map-stop-${id}]`);
    }
    await pm.locator('[data-testid=button-map-done]').scrollIntoViewIfNeeded().catch(() => null);
    check(`${name}: the map can be finished by tapping, "Devam" can be reached`, (await pm.textContent('[data-testid=map-count]')) === '10/10 durak' && (await pm.locator('[data-testid=button-map-done]').isVisible()));
    await cm.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
