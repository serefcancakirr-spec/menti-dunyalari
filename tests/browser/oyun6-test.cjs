// Oyun Aşaması 6: the mission "Nefes Teslimatı" played from start to end by a test player that steers Menti
// to the signposted exit of the right ventricle, then in the lungs to the marked air sac, holds "Tara" (E)
// and "Yükle" (R) next to it; checks the five archive cards, Menti's meter (oxygen, carbon dioxide,
// breathing faster while the runner speeds up), the evidence notebook, the end of the mission, saved
// progress (the same key as Oyun Aşaması 4), the start screen with three missions, the layout and no errors.
// Usage: node tests/browser/oyun6-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=11-biyoloji';
const KEY = 'menti-dunyalari:progress:v1';
const M3 = '[data-testid=mission-nefes-teslimati]';

const state = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=game-state]').dataset }));
const meter = (page) => page.evaluate(() => ({ ...(document.querySelector('[data-testid=breath-meter]')?.dataset ?? {}) }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
// read at once: the note may disappear between two calls
const noteText = (page) => page.evaluate(() => document.querySelector('[data-testid=hud-note]')?.textContent ?? '');
const has = async (page, sel) => (await page.locator(sel).count()) > 0;

/**
 * Swims on until a new card opens (or time runs out): in a room to the right exit, in the lungs to the
 * marked air sac (holding "Tara" or "Yükle" there), elsewhere along the middle with "Hızlan".
 * Records what it saw on the way.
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
      if (await has(page, '[data-testid=new-card]')) return true;
      const s = await state(page);
      const note = await noteText(page);
      if (note) seen.notes.add(note);
      const task = await page.evaluate(() => document.querySelector('[data-testid=hud-task]')?.textContent ?? '');
      seen.tasks.add(task);
      // the task and the buttons read together (the screen changes them at the same moment)
      const ui = await page.evaluate(() => ({
        task: document.querySelector('[data-testid=hud-task]')?.textContent ?? '',
        scan: !!document.querySelector('[data-testid=button-scan]'),
        load: !!document.querySelector('[data-testid=button-load]'),
      }));
      const scanBtn = ui.scan;
      const loadBtn = ui.load;
      seen.buttons.add(`${ui.task.replace(/ \(\d+\/\d+\)$/, '')}:${scanBtn ? 'tara' : ''}${loadBtn ? 'yükle' : ''}`);
      const inRoom = s.room && s.piece === s.room;
      const inLung = s.piece === 'akciğer' && Number(s.alv) >= 0 && (scanBtn || loadBtn);
      seen.maxLoads = Math.max(seen.maxLoads, Number(s.loads));
      const dx = Number(inLung ? s.alvDx : s.exitDx);
      const dy = Number(inLung ? s.alvDy : s.exitDy);
      const d = inRoom ? 0.35 : inLung ? 0.2 : 0.6;
      await hold('ArrowRight', dx > d);
      await hold('ArrowLeft', dx < -d);
      await hold('ArrowUp', dy > d);
      await hold('ArrowDown', dy < -d);
      await hold('Space', !inRoom && !inLung);
      const ready = s.alvIn === 'true';
      await hold('KeyE', scanBtn && ready);
      await hold('KeyR', loadBtn && ready);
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

(async () => {
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() === 404 && notFound.push(r.url()));

  // ---------- start screen: three missions ----------
  await page.goto(URL + '?sinif=11');
  check('worlds screen: Biology shows "4 görev · 0 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('4 görev · 0 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  const m3 = await page.textContent(M3);
  check('world start screen: mission 3 "Nefes Teslimatı: Kan akciğerde nasıl oksijen alır?", new', m3.includes('Görev 3') && m3.includes('Nefes Teslimatı: Kan akciğerde nasıl oksijen alır?') && m3.includes('Yeni görev'));
  check('mission 3 shows the outcome code BİY.11.2.7', (await page.textContent(`${M3} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: BİY.11.2.7');
  check('four start buttons; the archive of mission 3 has five places', (await page.locator('[data-testid=button-start]').count()) === 4 && (await page.textContent(`${M3} [data-testid=intro-archive] summary`)).includes('0/5'));
  check('the help text names "Yükle" and the R key', (await page.textContent('.title-help')).includes('"Yükle"') && (await page.textContent('.title-help')).includes('yükleme ve bırakma için R'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- the mission ----------
  await page.click(`${M3} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  // the start note shows for 7 s: read it as soon as it appears (the slow test machine takes longer than that for the next checks)
  const firstNote = await page.waitForFunction(() => {
    const t = document.querySelector('[data-testid=hud-note]')?.textContent ?? '';
    return t.includes('karbondioksiti çok') ? t : false;
  }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(1500);
  const s0 = await state(page);
  const m0 = await meter(page);
  check('the heart is shown; Menti starts just before the right ventricle (blood poor in oxygen)', (await page.getAttribute('[data-testid=game-canvas]', 'data-scene')) === 'heart' && ['triküspit', 'sag-karincik'].includes(s0.piece) && Number(s0.oxygen) < 0.05, JSON.stringify({ piece: s0.piece, oxygen: s0.oxygen }));
  check('mission box: "Nefes Teslimatı · 0/5", task "Kanı akciğerlere götür", place "Akciğer"', (await page.textContent('[data-testid=hud-count]')).includes('0/5') && (await page.textContent('[data-testid=hud-task]')) === 'Kanı akciğerlere götür' && (await page.textContent('[data-testid=hud-mission]')).includes('Akciğer'));
  check("Menti's meter: oxygen az, carbon dioxide normal, breathing normal; words only, no numbers", m0.o2 === 'az' && m0.co2 === 'normal' && m0.breathing === 'normal' && !/\d/.test(await page.textContent('[data-testid=breath-meter]')), JSON.stringify(m0));
  check('no "Tara" or "Yükle" button yet; "Kanıt · 0/3" next to "Arşiv · 0/5"', !(await has(page, '[data-testid=button-scan]')) && !(await has(page, '[data-testid=button-load]')) && (await page.textContent('[data-testid=button-evidence]')).includes('0/3') && (await page.textContent('[data-testid=button-archive]')).includes('0/5'));
  check("Menti's first note: the blood came back from the body", String(firstNote).includes('oksijeni az, karbondioksiti çok'), firstNote);

  const seen = { notes: new Set(), co2: new Set(), tasks: new Set(), buttons: new Set(), maxLoads: 0 };
  // the meter and the speed in the lungs are read inside the page every 100 ms (the test player reads the screen less often)
  await page.evaluate(() => {
    const w = window;
    w.__seen = { co2: {}, lung: [] };
    setInterval(() => {
      const g = document.querySelector('[data-testid=game-state]');
      const m = document.querySelector('[data-testid=breath-meter]');
      const task = document.querySelector('[data-testid=hud-task]')?.textContent ?? '';
      if (!g || !m) return;
      w.__seen.co2[`${task.replace(/ \(\d+\/\d+\)$/, '')}:${m.dataset.co2}:${m.dataset.breathing}`] = true;
      const working = document.querySelector('[data-testid=button-load], [data-testid=button-scan]');
      if (g.dataset.zone === 'lung' && working && document.querySelector('[data-testid=new-card]') === null) w.__seen.lung.push(Number(g.dataset.speed));
    }, 100);
  });
  const inPage = () => page.evaluate(() => ({ co2: Object.keys(window.__seen.co2), lung: window.__seen.lung }));
  let c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('through the pulmonary valve: the card "Akciğer atardamarı" (an artery with blood poor in oxygen)', c.id === 'akciger-atardamari' && c.text.includes('oksijeni az kanı akciğerlere'), JSON.stringify(c.id));
  const saved1 = await savedJson(page);
  check('the card is saved under the same key as the other missions', !!saved1 && !!saved1.archive['akciger-atardamari'] && (await page.evaluate(() => localStorage.length)) === 1);

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('in the lungs: "Tara" next to the marked air sac adds the card "Alveol (hava keseciği)"', c.id === 'alveol' && c.text.includes('hava keseleridir'), JSON.stringify(c.id));
  check('Menti says the blood is slowest in the lung capillaries', [...seen.notes].some((n) => n.includes('kan burada en yavaş akar')), [...seen.notes].join(' | '));
  check('"Tara" (and no "Yükle") while an air sac is to be scanned', seen.buttons.has('Bir hava keseciği tara:tara') && !seen.buttons.has('Bir hava keseciği tara:tarayükle'), [...seen.buttons].join(','));
  // (one reading can fall on the moment Menti crosses from the artery into the lungs, before it slows down)
  const lung = (await inPage()).lung;
  const slow = lung.filter((v) => v < 3).length;
  check('Menti swims slowly in the lungs (the capillaries)', lung.length >= 5 && slow >= 0.8 * lung.length, lung.join(','));

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('"Yükle" next to the air sacs: five red blood cells, then the card "Gaz alışverişi"', c.id === 'gaz-alisverisi' && c.text.includes('difüzyon'), JSON.stringify(c.id));
  check('"Yükle" (and no "Tara") while cells are to be loaded; the task counts them', seen.buttons.has('Alyuvarlara oksijen yükle:yükle') && !seen.buttons.has('Alyuvarlara oksijen yükle:tarayükle') && [...seen.tasks].some((t) => /^Alyuvarlara oksijen yükle \([1-4]\/5\)$/.test(t)), [...seen.tasks].join(' | '));
  check('the first loaded cell goes into the evidence notebook', [...seen.notes].some((n) => n === 'Kanıt defterine yazıldı: Kanın rengi koyudan açığa döndü.'), [...seen.notes].join(' | '));
  await page.waitForTimeout(400);
  check('after the card: the second evidence, and the runner speeds up', (await noteText(page)).includes('Koşucu hızlandı') || [...seen.notes].some((n) => n.includes('Oksijen arttı, karbondioksit azaldı')));

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('five more cells while the runner is fast: the card "Soluk alma merkezi"', c.id === 'soluk-merkezi' && c.text.includes('omurilik soğanında'), JSON.stringify(c.id));
  const co2 = (await inPage()).co2;
  check('while the runner is fast the meter shows carbon dioxide "çok" and breathing "hızlı"', co2.includes('Karbondioksiti azalt:çok:hızlı'), co2.join(','));
  check('loading brings carbon dioxide back: "normal", breathing "normal" again in that step', co2.includes('Karbondioksiti azalt:normal:normal'), co2.join(','));
  // only the steps before the runner (the meter is redrawn 4 times a second, so it can show the runner's values for a moment after the task changed)
  const before = ['Kanı akciğerlere götür:', 'Bir hava keseciği tara:', 'Alyuvarlara oksijen yükle:'];
  check('before the runner, breathing is never fast', !co2.some((x) => before.some((b) => x.startsWith(b)) && x.endsWith(':hızlı')), co2.join(','));
  check("Menti explains the runner and the breathing centre", [...seen.notes].some((n) => n.includes('soluk alma merkezi soluk almayı hızlandırıyor')), [...seen.notes].join(' | '));
  await page.waitForTimeout(400);
  check('"Kanıt · 3/3"', (await page.textContent('[data-testid=button-evidence]')).includes('3/3'));
  await page.click('[data-testid=button-evidence]');
  const ev = await page.textContent('[data-testid=evidence-list]');
  check('the evidence notebook lists the three observations in order', ev.indexOf('Kanın rengi koyudan açığa döndü.') >= 0 && ev.indexOf('Kanın rengi') < ev.indexOf('Oksijen arttı, karbondioksit azaldı.') && ev.indexOf('Oksijen arttı') < ev.indexOf('Karbondioksit artınca soluk alma hızlandı.'));
  await page.click('[data-testid=button-evidence-close]');

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('the blood rich in oxygen reaches the left atrium: the card "Hemoglobin"', c.id === 'hemoglobin' && c.text.includes('demir içeren protein'), JSON.stringify(c.id));
  check('one load per press-and-hold step: ten cells in all', seen.maxLoads === 10, String(seen.maxLoads));

  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await page.textContent('[data-testid=mission-done]') : '';
  check('mission finished: Menti cheers; the summary names the air sacs, the breathing centre and homeostazi', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && done.includes('Alveollerde') && done.includes('soluk alma merkezi') && done.includes('homeostazi'));
  check('…with the evidence notebook and the outcome code BİY.11.2.7', (await page.textContent('[data-testid=done-evidence]')).includes('Karbondioksit artınca soluk alma hızlandı.') && (await page.textContent('[data-testid=done-outcome]')).includes('BİY.11.2.7'));
  const saved2 = await savedJson(page);
  check('all five cards and the finished mission are saved', ['akciger-atardamari', 'alveol', 'gaz-alisverisi', 'soluk-merkezi', 'hemoglobin'].every((k) => !!saved2.archive[k]) && !!saved2.missions['11-biyoloji/nefes-teslimati']);
  check('the saved shape is unchanged: {version, missions, archive}', JSON.stringify(Object.keys(saved2).sort()) === '["archive","missions","version"]' && saved2.version === 1);
  await page.click('[data-testid=button-done-continue]');
  await page.waitForTimeout(500);
  check('"Dolaşmaya devam et": free roaming, 5/5, no "Yükle" button', (await page.textContent('[data-testid=hud-mission]')).includes('Nefes Teslimatı tamamlandı') && (await page.textContent('[data-testid=hud-count]')).includes('5/5') && !(await has(page, '[data-testid=button-load]')));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the five cards of the mission', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 5);
  await page.click('[data-testid=button-archive-close]');

  await page.goto(URL + '?sinif=11');
  check('after a refresh the worlds screen shows "4 görev · 1 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('4 görev · 1 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  check('start screen: mission 3 "Tamamlandı", missions 1 and 2 still new', (await page.textContent(`${M3} [data-testid=mission-status]`)) === 'Tamamlandı' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === 'Yeni görev' && (await page.textContent('[data-testid=mission-dort-oda] [data-testid=mission-status]')) === 'Yeni görev');
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: the runner's step (the longest note, "Yükle" and the meter), phone portrait, phone landscape, tablet ----------
  const progress = JSON.stringify({ version: 1, missions: {}, archive: { 'akciger-atardamari': '2026-12-21T10:00:00.000Z', alveol: '2026-12-21T10:01:00.000Z', 'gaz-alisverisi': '2026-12-21T10:02:00.000Z' } });
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    const cx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    await cx.addInitScript(([k, v]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(k, v);
        sessionStorage.setItem('seeded', '1');
      }
    }, [KEY, progress]);
    const pg = await cx.newPage();
    await pg.goto(WORLD);
    check(`${name}: the start screen with three missions fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pg.locator(`${M3} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M3} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForSelector('[data-testid=hud-note]', { timeout: 60000 }).catch(() => null);
    const task = await pg.textContent('[data-testid=hud-task]');
    const runner = (await noteText(pg)).includes('Koşucu hızlandı');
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
    const oneLine = await pg.evaluate(() => {
      const a = document.querySelector('[data-testid=button-archive]').getBoundingClientRect();
      const e = document.querySelector('[data-testid=button-evidence]').getBoundingClientRect();
      return Math.abs(a.height - e.height) < 1 && Math.abs(a.top - e.top) < 1;
    });
    check(`${name}: saved progress starts the runner's step with its note, "Yükle" and the meter`, task.startsWith('Karbondioksiti azalt') && runner && (await has(pg, '[data-testid=breath-meter]')), task);
    check(`${name}: stick, "Hızlan", "Yükle", the panel, the mission box and the note are on screen`, inside, JSON.stringify(boxes));
    check(`${name}: they do not cover each other`, overlap === '', overlap);
    check(`${name}: "Arşiv" and "Kanıt" side by side, the same size`, oneLine);
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
