// Oyun Aşaması 7: the mission "Kas Acil Durumu" played from start to end by a test player that steers Menti
// from the pulmonary vein through the left heart into the aorta, then in the leg muscle to the marked muscle
// fibre, holds "Tara" (E) and "Bırak" (R) next to it; checks the five archive cards, Menti's meter (the muscle's
// oxygen, the heartbeat, the sprint's 60 seconds), at most two red blood cells per fibre in the sprint, the model
// at the end, saved progress (the same key as Oyun Aşaması 4), the start screen with four missions, the layout
// and no errors.
// Usage: node tests/browser/oyun7-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=11-biyoloji';
const KEY = 'menti-dunyalari:progress:v1';
const M4 = '[data-testid=mission-kas-acil-durumu]';

const state = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=game-state]').dataset }));
const meter = (page) => page.evaluate(() => ({ ...(document.querySelector('[data-testid=muscle-meter]')?.dataset ?? {}) }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const noteText = (page) => page.evaluate(() => document.querySelector('[data-testid=hud-note]')?.textContent ?? '');
const has = async (page, sel) => (await page.locator(sel).count()) > 0;

/**
 * Swims on until a new card opens (or time runs out): in a room to the right exit, in the muscle to the
 * marked fibre (holding "Tara" or "Bırak" there), elsewhere along the middle with "Hızlan".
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
      const ui = await page.evaluate(() => ({
        task: document.querySelector('[data-testid=hud-task]')?.textContent ?? '',
        scan: !!document.querySelector('[data-testid=button-scan]'),
        release: !!document.querySelector('[data-testid=button-release]'),
        load: !!document.querySelector('[data-testid=button-load]'),
      }));
      seen.tasks.add(ui.task);
      seen.buttons.add(`${ui.task.replace(/ \(\d+\/\d+\)$/, '')}:${ui.scan ? 'tara' : ''}${ui.release ? 'bırak' : ''}${ui.load ? 'yükle' : ''}`);
      const inRoom = s.room && s.piece === s.room;
      const inMuscle = s.piece === 'aort' && Number(s.alv) >= 0 && (ui.scan || ui.release);
      seen.maxLoads = Math.max(seen.maxLoads, Number(s.loads));
      const dx = Number(inMuscle ? s.alvDx : s.exitDx);
      const dy = Number(inMuscle ? s.alvDy : s.exitDy);
      const d = inRoom ? 0.35 : inMuscle ? 0.2 : 0.6;
      await hold('ArrowRight', dx > d);
      await hold('ArrowLeft', dx < -d);
      await hold('ArrowUp', dy > d);
      await hold('ArrowDown', dy < -d);
      await hold('Space', !inRoom && !inMuscle);
      const ready = s.alvIn === 'true';
      await hold('KeyE', ui.scan && ready);
      await hold('KeyR', ui.release && ready);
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

  // ---------- start screen: four missions ----------
  await page.goto(URL + '?sinif=11');
  check('worlds screen: Biology shows "5 görev · 0 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 0 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  const m4 = await page.textContent(M4);
  check('world start screen: mission 4 "Kas Acil Durumu: Çalışan kas oksijeni nasıl alır?", new', m4.includes('Görev 4') && m4.includes('Kas Acil Durumu: Çalışan kas oksijeni nasıl alır?') && m4.includes('Yeni görev'));
  check('mission 4 shows the outcome code BİY.11.2.6', (await page.textContent(`${M4} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: BİY.11.2.6');
  check('five start buttons; the archive of mission 4 has five places', (await page.locator('[data-testid=button-start]').count()) === 5 && (await page.textContent(`${M4} [data-testid=intro-archive] summary`)).includes('0/5'));
  const help = await page.textContent('.title-help');
  check('the help text names "Bırak", Görev 4 and the R key', help.includes('"Bırak"') && help.includes('Görev 4') && help.includes('yükleme ve bırakma için R'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- the mission ----------
  await page.click(`${M4} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
  const firstNote = await page.waitForFunction(() => {
    const t = document.querySelector('[data-testid=hud-note]')?.textContent ?? '';
    return t.includes('Akciğer toplardamarındasın') ? t : false;
  }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
  await page.click('[data-testid=button-quality-low]');
  await page.waitForTimeout(1500);
  const s0 = await state(page);
  const m0 = await meter(page);
  check('the heart scene; Menti starts in the pulmonary vein (blood rich in oxygen)', (await page.getAttribute('[data-testid=game-canvas]', 'data-scene')) === 'heart' && s0.piece === 'akciğer' && s0.zone === 'vein' && Number(s0.oxygen) > 0.9, JSON.stringify({ piece: s0.piece, zone: s0.zone, oxygen: s0.oxygen }));
  check('mission box: "Kas Acil Durumu · 0/5", task "Oksijenli kanı kalbe getir", place "Bacak kası"', (await page.textContent('[data-testid=hud-count]')).includes('0/5') && (await page.textContent('[data-testid=hud-task]')) === 'Oksijenli kanı kalbe getir' && (await page.textContent('[data-testid=hud-mission]')).includes('Bacak kası'));
  check("Menti's meter: the muscle's oxygen az, heartbeat normal, no clock; words only, no numbers", m0.muscle === 'az' && m0.heart === 'normal' && !(await has(page, '[data-testid=meter-time]')) && !/\d/.test(await page.textContent('[data-testid=muscle-meter]')) && s0.bpm === '75', JSON.stringify(m0));
  check('no "Tara", "Bırak" or "Yükle" button yet; no breath meter, no evidence notebook', !(await has(page, '[data-testid=button-scan]')) && !(await has(page, '[data-testid=button-release]')) && !(await has(page, '[data-testid=button-load]')) && !(await has(page, '[data-testid=breath-meter]')) && !(await has(page, '[data-testid=button-evidence]')));
  check("Menti's first note: the blood came from the lungs", String(firstNote).includes('oksijeni çok'), firstNote);

  const seen = { notes: new Set(), tasks: new Set(), buttons: new Set(), maxLoads: 0 };
  // the meter and the clock are read inside the page every 100 ms (the test player reads the screen less often)
  await page.evaluate(() => {
    const w = window;
    w.__seen = { meter: {}, times: [], most: 0, body: [] };
    setInterval(() => {
      const g = document.querySelector('[data-testid=game-state]');
      const m = document.querySelector('[data-testid=muscle-meter]');
      const task = document.querySelector('[data-testid=hud-task]')?.textContent ?? '';
      if (!g || !m) return;
      const t = task.replace(/ \(\d+\/\d+\)$/, '');
      w.__seen.meter[`${t}:${m.dataset.muscle}:${m.dataset.heart}:${g.dataset.bpm}`] = true;
      if (g.dataset.timed === 'true') w.__seen.times.push({ t, time: Number(g.dataset.time) });
      w.__seen.most = Math.max(w.__seen.most, Number(g.dataset.fibreMost));
      const working = document.querySelector('[data-testid=button-release], [data-testid=button-scan]');
      if (g.dataset.zone === 'body' && working && document.querySelector('[data-testid=new-card]') === null) w.__seen.body.push(Number(g.dataset.speed));
    }, 100);
  });
  const inPage = () => page.evaluate(() => ({ meter: Object.keys(window.__seen.meter), times: window.__seen.times, most: window.__seen.most, body: window.__seen.body }));

  let c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('into the left atrium: the card "Akciğer toplardamarı"', c.id === 'akciger-toplardamari' && c.text.includes('oksijence zengin kan'), JSON.stringify(c.id));
  const saved1 = await savedJson(page);
  check('the card is saved under the same key as the other missions', !!saved1 && !!saved1.archive['akciger-toplardamari'] && (await page.evaluate(() => localStorage.length)) === 1);

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('through the aortic valve: the card "Aort"', c.id === 'aort' && c.text.includes('en büyük atardamarı'), JSON.stringify(c.id));

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('in the leg muscle: "Tara" next to the marked muscle fibre adds the card "Kılcal damar"', c.id === 'kilcal-damar' && c.text.includes('tek kat hücreden'), JSON.stringify(c.id));
  check('Menti says the blood flows slowly in the muscle capillaries', [...seen.notes].some((n) => n.includes('Bacak kasının kılcallarındasın')), [...seen.notes].join(' | '));
  check('"Tara" (and no "Bırak") while a fibre is to be scanned', seen.buttons.has('Bir kas lifini tara:tara') && !seen.buttons.has('Bir kas lifini tara:tarabırak'), [...seen.buttons].join(','));
  const body = (await inPage()).body;
  check('Menti swims slowly in the muscle capillaries', body.length >= 5 && body.filter((v) => v < 3).length >= 0.8 * body.length, body.join(','));

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('"Bırak" next to the fibres: five red blood cells, then the card "Dokuda gaz alışverişi"', c.id === 'doku-gaz-alisverisi' && c.text.includes('difüzyon'), JSON.stringify(c.id));
  check('"Bırak" (and no "Tara" or "Yükle") while oxygen is to be given; the task counts', seen.buttons.has('Kasa oksijen bırak:bırak') && ![...seen.buttons].some((b) => b.includes('yükle')) && [...seen.tasks].some((t) => /^Kasa oksijen bırak \([1-4]\/5\)$/.test(t)), [...seen.tasks].join(' | '));
  check('the first cell: Menti says it gave its oxygen and became darker', [...seen.notes].some((n) => n.includes('koyulaştı')), [...seen.notes].join(' | '));
  const meter1 = (await inPage()).meter;
  check('the muscle meter goes from "az" to "normal" while oxygen is given; the heart stays normal', meter1.includes('Kasa oksijen bırak:az:normal:75') && meter1.includes('Kasa oksijen bırak:normal:normal:75'), meter1.join(','));
  // only the steps before the sprint (the meter is redrawn 4 times a second, so it can lag a moment behind the task)
  const beforeSprint = ['Oksijenli kanı kalbe getir', 'Kanı bütün vücuda gönder', 'Bir kas lifini tara', 'Kasa oksijen bırak'];
  check('before the sprint there is no clock and the heart is never fast', !(await inPage()).times.some((x) => beforeSprint.includes(x.t)) && !meter1.some((x) => beforeSprint.some((b) => x.startsWith(`${b}:`)) && x.includes('hızlı')), meter1.join(','));
  await page.waitForTimeout(400);
  check('after the card: the runner sprints (note), the heart beats faster, the clock shows 60 sn', (await noteText(page)).includes('depar atıyor') && (await state(page)).bpm === '120' && (await page.textContent('[data-testid=meter-time]')) === 'Süre: 60 sn');

  c = (await swimFor(page, 300, seen)) ? await card(page) : { id: null };
  check('five more cells in the sprint: the card "Egzersizde dolaşım"', c.id === 'egzersizde-dolasim' && c.text.includes('homeostazi'), JSON.stringify(c.id));
  const sprint = await inPage();
  check('in the sprint the meter shows the heart "hızlı" and the muscle "az", then "normal"', sprint.meter.includes('Kası yetiştir:az:hızlı:120') && sprint.meter.includes('Kası yetiştir:normal:hızlı:120'), sprint.meter.join(','));
  const clock = sprint.times.filter((x) => x.t === 'Kası yetiştir').map((x) => x.time);
  check('the clock counts down from 60 and never below 0', clock.length >= 3 && clock[0] <= 60 && clock[clock.length - 1] < clock[0] && clock.every((t) => t >= 0), `${clock[0]} … ${clock[clock.length - 1]}`);
  check('at most two red blood cells per fibre in the sprint (so at least three fibres)', sprint.most === 2, String(sprint.most));
  check('Menti says when a fibre has had its oxygen and to swim to the next one', [...seen.notes].some((n) => n.includes('sıradaki kas lifine')), [...seen.notes].join(' | '));

  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await page.textContent('[data-testid=mission-done]') : '';
  check('mission finished: Menti cheers; the summary names the aorta, the capillaries and homeostazi', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && done.includes('aort') && done.includes('kılcallarında') && done.includes('homeostazi'));
  const model = await page.evaluate(() => [...document.querySelectorAll('[data-testid=done-model] .model-name')].map((e) => e.textContent));
  check('…with the model of the systemic circulation: left ventricle → aorta → muscle capillaries → veins → right atrium', JSON.stringify(model) === JSON.stringify(['Sol karıncık', 'Aort', 'Kas kılcalları', 'Toplardamarlar', 'Sağ kulakçık']), JSON.stringify(model));
  check('…the gases in the muscle and the colour key; the outcome code BİY.11.2.6', (await page.textContent('[data-testid=done-model]')).includes('Oksijen kandan kasa, karbondioksit kastan kana geçer.') && (await page.textContent('[data-testid=done-model]')).includes('oksijeni az') && (await page.textContent('[data-testid=done-outcome]')).includes('BİY.11.2.6'));
  const saved2 = await savedJson(page);
  check('all five cards and the finished mission are saved', ['akciger-toplardamari', 'aort', 'kilcal-damar', 'doku-gaz-alisverisi', 'egzersizde-dolasim'].every((k) => !!saved2.archive[k]) && !!saved2.missions['11-biyoloji/kas-acil-durumu']);
  check('the saved shape is unchanged: {version, missions, archive}', JSON.stringify(Object.keys(saved2).sort()) === '["archive","missions","version"]' && saved2.version === 1);
  await page.click('[data-testid=button-done-continue]');
  await page.waitForTimeout(1000);
  const s9 = await state(page);
  // (the screen's values pause while a card is open, so they are read once the game runs again)
  check('one release per cell: ten cells in all', s9.loads === '10', s9.loads);
  check('"Dolaşmaya devam et": free roaming, 5/5, no "Bırak", the heart calm again, no clock', (await page.textContent('[data-testid=hud-mission]')).includes('Kas Acil Durumu tamamlandı') && (await page.textContent('[data-testid=hud-count]')).includes('5/5') && !(await has(page, '[data-testid=button-release]')) && s9.bpm === '75' && s9.timed === 'false' && !(await has(page, '[data-testid=meter-time]')), JSON.stringify({ bpm: s9.bpm, timed: s9.timed }));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the five cards of the mission', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 5);
  await page.click('[data-testid=button-archive-close]');

  await page.goto(URL + '?sinif=11');
  check('after a refresh the worlds screen shows "5 görev · 1 tamamlandı"', (await page.textContent('[data-testid=world-11-biyoloji]')).includes('5 görev · 1 tamamlandı'));
  await page.click('[data-testid=world-11-biyoloji]');
  check('start screen: mission 4 "Tamamlandı", missions 1–3 still new', (await page.textContent(`${M4} [data-testid=mission-status]`)) === 'Tamamlandı' && (await page.textContent('[data-testid=mission-nefes-teslimati] [data-testid=mission-status]')) === 'Yeni görev' && (await page.textContent('[data-testid=mission-ilk-damla] [data-testid=mission-status]')) === 'Yeni görev');
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: the sprint step (the longest note, "Bırak", the meter with the clock), phone portrait, phone landscape, tablet ----------
  const progress = JSON.stringify({ version: 1, missions: {}, archive: { 'akciger-toplardamari': '2026-12-25T10:00:00.000Z', aort: '2026-12-25T10:01:00.000Z', 'kilcal-damar': '2026-12-25T10:02:00.000Z', 'doku-gaz-alisverisi': '2026-12-25T10:03:00.000Z' } });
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
    check(`${name}: the start screen with five missions fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pg.locator(`${M4} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M4} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=game-canvas] canvas', { timeout: 30000 });
    await pg.waitForSelector('[data-testid=hud-note]', { timeout: 60000 }).catch(() => null);
    await pg.waitForSelector('[data-testid=meter-time]', { timeout: 10000 }).catch(() => null);
    const task = await pg.textContent('[data-testid=hud-task]');
    const sprintNote = (await noteText(pg)).includes('depar atıyor');
    const boxes = await pg.evaluate(() => {
      const r = (s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { s, left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      };
      return [r('.stick'), r('.boost'), r('[data-testid=button-release]'), r('.hud-panel'), r('.hud-place'), r('.hud-note')].filter(Boolean);
    });
    const inside = boxes.length === 6 && boxes.every((b) => b.left >= 0 && b.top >= 0 && b.right <= vp.width && b.bottom <= vp.height);
    let overlap = '';
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const o = boxes[j];
        if (a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom) overlap += `${a.s}/${o.s} `;
      }
    const clock = await pg.evaluate(() => {
      const t = document.querySelector('[data-testid=meter-time]');
      const box = document.querySelector('.hud-place');
      if (!t || !box) return false;
      const a = t.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      return a.bottom <= b.bottom + 1 && a.top >= b.top - 1;
    });
    check(`${name}: saved progress starts the sprint step with its note, "Bırak" and the clock`, task.startsWith('Kası yetiştir') && sprintNote && (await has(pg, '[data-testid=meter-time]')), task);
    check(`${name}: stick, "Hızlan", "Bırak", the panel, the mission box and the note are on screen`, inside, JSON.stringify(boxes));
    check(`${name}: they do not cover each other`, overlap === '', overlap);
    check(`${name}: the clock is inside the mission box`, clock);
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
