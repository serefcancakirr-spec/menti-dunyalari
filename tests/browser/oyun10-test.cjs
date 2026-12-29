// Oyun Aşaması 10: mission 2 of the 9th grade Physics laboratory, "Derinlik" (FİZ.9.3.2), played from start to end:
// every experiment goes "Tahmin et → Ölç → Sonuç" with the digital pressure probe (one wrong prediction and one wrong
// conclusion on the way). Checks the start screen, the notebook's numbers (P = h · d · g), the board, the four archive
// cards, the end of the mission, free measuring with the formula, saved progress (same key and shape), that mission 1
// is not touched, the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun10-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M2 = '[data-testid=mission-derinlik]';

const lab = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=lab-screen]')?.dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const has = async (page, sel) => (await page.locator(sel).count()) > 0;
const text = (page, sel) => page.textContent(sel);
const idle = (page) => page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'false', null, { timeout: 30000 });
const pressures = (page) => page.$$eval('[data-testid^=notebook-]', (rs) => rs.filter((r) => r.dataset.pressure).map((r) => Number(r.dataset.pressure)));
const cells = (page, id) => page.$$eval(`[data-testid=notebook-${id}] > *`, (cs) => cs.map((x) => x.textContent.trim()).join('|'));

async function measureAll(page) {
  let n = 0;
  while ((await lab(page)).phase === 'measure' && n < 6) {
    await page.click('[data-testid=button-measure]');
    await page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'true', null, { timeout: 5000 }).catch(() => null);
    await idle(page);
    n++;
  }
}
async function card(page) {
  await page.waitForSelector('[data-testid=new-card]', { timeout: 10000 }).catch(() => null);
  if (!(await has(page, '[data-testid=new-card]'))) return { id: null, text: '' };
  const id = await page.getAttribute('[data-testid=new-card]', 'data-card');
  const t = await text(page, '[data-testid=new-card]');
  await page.click('[data-testid=button-card-close]');
  return { id, text: t };
}
const board = (page) => page.evaluate(() => document.querySelector('[data-testid=lab-screen]')?.dataset.board);

(async () => {
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() === 404 && notFound.push(r.url()));

  // ---------- start screen ----------
  await page.goto(WORLD);
  const m2 = await text(page, M2);
  check('mission 2 "Derinlik: Dalgıçlar derine indikçe neden zorlanır?", new, outcome FİZ.9.3.2', m2.includes('Görev 2') && m2.includes('Derinlik: Dalgıçlar derine indikçe neden zorlanır?') && m2.includes('Yeni görev') && (await text(page, `${M2} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.2');
  check('three start buttons; the archive of mission 2 has four places', (await page.locator('[data-testid=button-start]').count()) === 3 && (await text(page, `${M2} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text names mission 2 and the pressure probe', (await text(page, '.title-help')).includes('Oyun Aşaması 11') && (await text(page, '.title-help')).includes('basınç ölçeri'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- experiment 1: depth ----------
  await page.click(`${M2} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  let s = await lab(page);
  check('the laboratory opens with Derinlik: Deney 1/4, the predict phase', s.step === '0' && s.phase === 'predict' && (await text(page, '[data-testid=lab-count]')).includes('Derinlik · Deney 1/4') && (await text(page, '[data-testid=lab-task]')) === 'Deney 1: Derine in');
  check('the question and three predictions', (await text(page, '[data-testid=lab-question]')).startsWith('Basınç ölçeri suyun içinde daha derine') && (await page.locator('[data-testid^=button-predict-]').count()) === 3);
  check('the board asks "P = ?" (the liquid board)', (await board(page)) === 'Sıvı basıncı|P = ?|Derinlik · Sıvının cinsi · Kabın şekli');
  await page.click('[data-testid=button-predict-1]');
  check('three set-ups (10, 20, 30 cm); no weight note; the probe note under the notebook', (await page.locator('[data-testid^=button-setup-]').count()) === 3 && !(await text(page, '.lab-panel')).includes('ek ağırlık') && (await text(page, '[data-testid=lab-model-note]')).includes('yalnızca sıvının yaptığı basıncı'));
  await page.click('[data-testid=button-measure]');
  check('while the probe goes down, Menti watches (mood watch)', (await lab(page)).mood === 'watch');
  await idle(page);
  const c10 = await cells(page, 'd10');
  check('the notebook: 10 cm, Su 1.000 kg/m³, 10 cm (0,1 m), 1.000 Pa', c10 === '10 cm|Su1.000 kg/m³|10 cm0,1 m|1.000 Pa', c10);
  await measureAll(page);
  s = await lab(page);
  check('all three measured: 1.000, 2.000, 3.000 Pa; the conclude phase', s.phase === 'conclude' && JSON.stringify(await pressures(page)) === '[1000,2000,3000]', JSON.stringify(await pressures(page)));
  check('the wrong prediction ("Azalır"): "ölçüm farklı çıktı"', (await text(page, '[data-testid=lab-predicted]')).includes('Azalır') && (await text(page, '[data-testid=lab-predicted]')).includes('ölçüm farklı çıktı'));
  await page.click('[data-testid=button-conclude-0]');
  check('a wrong conclusion is explained with the measurements, nothing saved', (await page.isDisabled('[data-testid=button-conclude-0]')) && (await text(page, '[data-testid=lab-feedback]')).includes('3.000 Pa') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-1]');
  check('the right conclusion: Menti cheers', (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Derinlik"', c.id === 'derinlik' && c.text.includes('iki katına') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('the card is saved under the same key and shape', !!saved && !!saved.archive.derinlik && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- experiment 2: the liquid ----------
  check('Deney 2/4 starts from the prediction again', (await lab(page)).step === '1' && (await lab(page)).phase === 'predict');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  const ca = await cells(page, 'alkol');
  check('alcohol 1.600, water 2.000, salt water 2.400 Pa, all at 20 cm; the prediction agreed ✓', JSON.stringify(await pressures(page)) === '[1600,2000,2400]' && ca === 'Alkol|Alkol800 kg/m³|20 cm0,2 m|1.600 Pa' && (await text(page, '[data-testid=lab-predicted]')).includes('uyuştu ✓'), ca);
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Yoğunluk"', c.id === 'yogunluk', JSON.stringify(c.id));

  // ---------- experiment 3: the vessel's shape ----------
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('a wide vessel, a thin tube, a funnel: 2.000 Pa at the bottom of each', JSON.stringify(await pressures(page)) === '[2000,2000,2000]' && (await text(page, '[data-testid=notebook-huni]')).includes('Huni biçimli kap'));
  await page.click('[data-testid=button-conclude-0]');
  check('"more liquid, more pressure" is wrong and explained', (await text(page, '[data-testid=lab-feedback]')).includes('ikisinde de 2.000 Pa'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Kabın şekli"', c.id === 'kabin-sekli', JSON.stringify(c.id));

  // ---------- experiment 4: which is the biggest ----------
  check('the board still asks "P = ?" before the last experiment', (await board(page)).includes('P = ?'));
  await page.click('[data-testid=button-predict-2]');
  await measureAll(page);
  check('A 2.800, B 3.000, C 2.400 Pa', JSON.stringify(await pressures(page)) === '[2800,3000,2400]');
  await page.click('[data-testid=button-conclude-0]');
  check('"only depth" is wrong: A was the deepest', (await text(page, '[data-testid=lab-feedback]')).includes('A en derindi'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Sıvı basıncı" (P = h · d · g)', c.id === 'sivi-basinci' && c.text.includes('P = h · d · g'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: the summary has P = h · d · g and the divers\' health, FİZ.9.3.2, the next mission', done.includes('P = h · d · g') && done.includes('vurgun') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.2') && done.includes('Baraj ve Su Kulesi'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['derinlik', 'yogunluk', 'kabin-sekli', 'sivi-basinci'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/derinlik'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free measuring: 11 set-ups, the board shows P = h · d · g', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 11 && (await board(page)).includes('P = h · d · g'));
  await page.click('[data-testid=button-setup-tuzlu-30]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement: salt water at 30 cm = 3.600 Pa, worked out with the formula', (await text(page, '[data-testid=notebook-tuzlu-30]')).includes('3.600 Pa') && (await text(page, '[data-testid=lab-formula]')) === 'P = h · d · g = 0,3 m · 1.200 kg/m³ · 10 N/kg = 3.600 Pa');

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "3 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('3 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 2 "Tamamlandı", mission 1 still new', (await text(page, `${M2} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, '[data-testid=mission-batmayan-ayakkabi] [data-testid=mission-status]')) !== 'Tamamlandı');
  // mission 1 still uses the sand tray
  await page.click('[data-testid=mission-batmayan-ayakkabi] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  check('mission 1 still opens with its own board and questions', (await board(page)) === 'Basınç|P = ?|Kuvvet: N · Yüzey: m²' && (await text(page, '[data-testid=lab-question]')).startsWith('Aynı blok kuma'));
  check('no missing files', notFound.length === 0, notFound.join(', '));
  check('no errors in the page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ---------- layout: phones and a tablet ----------
  for (const [name, vp, mobile] of [
    ['phone portrait', { width: 390, height: 844 }, true],
    ['phone landscape', { width: 844, height: 390 }, true],
    ['tablet', { width: 1280, height: 800 }, false],
  ]) {
    const cx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: mobile });
    const pg = await cx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(WORLD);
    await pg.locator(`${M2} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M2} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    await pg.tap('[data-testid=button-predict-0]');
    await pg.locator('[data-testid=button-measure]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-measure]');
    await idle(pg);
    const box = await pg.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect();
      const view = r('.lab-view');
      const panel = r('.lab-panel');
      const small = [...document.querySelectorAll('.lab-panel button')].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent);
      const notebook = document.querySelector('[data-testid=lab-notebook]');
      return {
        view: !!view && view.width > 150 && view.height > 150,
        panel: !!panel && panel.left >= 0 && panel.right <= window.innerWidth + 1,
        small,
        notebook: !!notebook && notebook.getBoundingClientRect().right <= window.innerWidth + 1,
        page: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });
    check(`${name}: the bench and the panel are on screen`, box.view && box.panel, JSON.stringify(box));
    check(`${name}: every button in the panel is big enough to tap`, box.small.length === 0, box.small.join(', '));
    check(`${name}: the notebook fits, the page does not scroll sideways`, box.notebook && box.page);
    check(`${name}: a measurement is written by tapping`, JSON.stringify(await pressures(pg)) === '[1000]');
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
