// Oyun Aşaması 13: mission 5 of the 9th grade Physics laboratory, "Kaldırma Kuvveti" (FİZ.9.3.5), played from start
// to end in its fixed order: how much of the block is under, the kind of liquid, the block's weight, the depth. Each
// experiment starts with "Tasarla" (teacher's choice A: choose the fair test, only one thing changes), then goes
// "Tahmin et → Ölç → Sonuç" (wrong plans, wrong predictions and wrong conclusions on the way). Checks the start screen,
// the notebook's numbers (Fk = G − G'), the board, the cards, leaving halfway and going on at the next experiment, the
// end of the mission, free measuring, saved progress (same key and shape), the other missions untouched (mission 4 has
// no design step), the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun13-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M5 = '[data-testid=mission-kaldirma-kuvveti]';

const lab = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=lab-screen]')?.dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const has = async (page, sel) => (await page.locator(sel).count()) > 0;
const text = (page, sel) => page.textContent(sel);
const idle = (page) => page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'false', null, { timeout: 30000 });
const results = (page) => page.$$eval('[data-testid^=notebook-]', (rs) => rs.filter((r) => r.dataset.result).map((r) => r.dataset.result));
const cells = (page, id) => page.$$eval(`[data-testid=notebook-${id}] > *`, (cs) => cs.map((x) => x.textContent.trim()).join('|'));
const board = (page) => page.evaluate(() => document.querySelector('[data-testid=lab-screen]')?.dataset.board);
const phases = (page) => page.$$eval('.lab-phases li', (ls) => ls.map((l) => l.textContent.trim() + (l.className ? `(${l.className})` : '')).join(' · '));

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
const startM5 = async (page) => {
  await page.click(`${M5} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
};
const feedback = (page) => text(page, '[data-testid=lab-feedback]');
const waitStep = (page, n) => page.waitForFunction((n) => document.querySelector('[data-testid=lab-screen]')?.dataset.step === String(n), n, { timeout: 10000 }).catch(() => null);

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
  await page.goto(URL + '?sinif=9');
  check('grade 9: Physics "Akışkanlar" has seven missions; the note names stage 15 and the new mission', (await text(page, '[data-testid=world-9-fizik]')).includes('7 görev · 0 tamamlandı') && (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 15') && (await text(page, '[data-testid=hub-note]')).includes('Kaldırma Kuvveti'));
  await page.goto(WORLD);
  const m5 = await text(page, M5);
  check('mission 5 "Kaldırma Kuvveti: Sıvının cisimleri yukarı itmesi neye bağlıdır?", new, FİZ.9.3.5', m5.includes('Görev 5') && m5.includes('Kaldırma Kuvveti: Sıvının cisimleri yukarı itmesi neye bağlıdır?') && m5.includes('Yeni görev') && (await text(page, `${M5} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.5');
  check('seven start buttons; the archive of mission 5 has four places', (await page.locator('[data-testid=button-start]').count()) === 7 && (await text(page, `${M5} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text names the design step and the dynamometer', (await text(page, '.title-help')).includes('Oyun Aşaması 15') && (await text(page, '.title-help')).includes('tasarla') && (await text(page, '.title-help')).includes('dinamometre'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- 1. how much is under ----------
  await startM5(page);
  let s = await lab(page);
  check('the laboratory opens at Deney 1/4 "Ne kadar battı?" with "Tasarla"', s.phase === 'design' && (await text(page, '[data-testid=lab-count]')).includes('Kaldırma Kuvveti · Deney 1/4') && (await text(page, '[data-testid=lab-task]')) === 'Ne kadar battı?');
  check('four phases, "Tasarla" first and now', (await phases(page)) === 'Tasarla(is-now) · Tahmin et · Ölç · Sonuç', await phases(page));
  check('the board: Fk = G − G\'', (await board(page)) === "Kaldırma kuvveti|Fk = G − G'|G: havada · G': sıvıda");
  check('while designing: no prediction yet, the design question, nothing measured', !(await has(page, '[data-testid^=button-predict-]')) && !(await has(page, '[data-testid=button-measure]')) && (await text(page, '[data-testid=lab-design-question]')).includes('Hangi üç ölçümü yapmalısın?') && (await page.locator('[data-testid^=button-design-]').count()) === 3);
  check('Menti says only one thing may change', (await text(page, '[data-testid=lab-note]')).includes('yalnızca bir şey değişmeli'));
  await page.click('[data-testid=button-design-1]');
  check('a plan that changes two things is refused and explained', (await text(page, '[data-testid=lab-design-feedback]')).includes('Burada iki şey birden değişiyor: batan kısım ve sıvı') && (await page.locator('[data-testid=button-design-1]').isDisabled()) && (await lab(page)).phase === 'design');
  await page.click('[data-testid=button-design-0]');
  s = await lab(page);
  check('the fair plan: on to the prediction, the plan is shown', s.phase === 'predict' && (await text(page, '[data-testid=lab-designed]')).includes('Alüminyum blok suda: dörtte biri, yarısı ve tamamı batık') && (await text(page, '[data-testid=lab-note]')).includes('Güzel plan'));
  check('the question gives the weight in air', (await text(page, '[data-testid=lab-question]')).includes('2,7 N'));
  await page.click('[data-testid=button-predict-0]');
  await page.click('[data-testid=button-measure]');
  check('while measuring, Menti watches', (await lab(page)).mood === 'watch');
  await idle(page);
  await measureAll(page);
  check('the buoyant force 0,25 / 0,5 / 1 N', JSON.stringify(await results(page)) === '["Fk = 0,25 N","Fk = 0,5 N","Fk = 1 N"]', JSON.stringify(await results(page)));
  const ceyrek = await cells(page, 'ceyrek');
  check('the notebook: water 1.000 kg/m³, a quarter (25 cm³), 2,7 N → 2,45 N, 0,25 N', ceyrek === 'Alüminyum|Su1.000 kg/m³|Dörtte biri25 cm³|2,7 N → 2,45 N|0,25 N', ceyrek);
  check('the notebook note: Fk = weight in air − weight in the liquid', (await text(page, '[data-testid=lab-model-note]')).includes('havadaki ağırlık − sıvıdaki ağırlık'));
  check('the right prediction is told', (await text(page, '[data-testid=lab-predicted]')).includes('uyuştu ✓'));
  await page.click('[data-testid=button-conclude-1]');
  check('"Fk is what the dynamometer shows" is wrong: 2,7 − 1,7 = 1 N', (await feedback(page)).includes('2,7 − 1,7 = 1 N') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-2]');
  check('"the mass gets smaller" is wrong too', (await feedback(page)).includes('kütlesi değişmedi'));
  await page.click('[data-testid=button-conclude-0]');
  check('the right conclusion: Menti cheers', (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Kaldırma kuvveti", 1/4', c.id === 'kaldirma-kuvveti' && c.text.includes('havadaki ağırlığından') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));

  // ---------- 2. the kind of liquid ----------
  await waitStep(page, 1);
  s = await lab(page);
  check('Deney 2/4 "Sıvının cinsi" starts with "Tasarla" again, nothing on the bench', s.phase === 'design' && (await text(page, '[data-testid=lab-count]')).includes('Deney 2/4') && !(await has(page, '[data-testid=lab-designed]')) && s.measured === '0');
  await page.click('[data-testid=button-design-0]');
  check('liquid and block changing together is refused', (await text(page, '[data-testid=lab-design-feedback]')).includes('sıvı ve blok'));
  await page.click('[data-testid=button-design-1]');
  await page.click('[data-testid=button-predict-2]');
  await measureAll(page);
  check('alcohol 0,8 N, water 1 N, salty water 1,2 N', JSON.stringify(await results(page)) === '["Fk = 0,8 N","Fk = 1 N","Fk = 1,2 N"]');
  check('the wrong prediction is told', (await text(page, '[data-testid=lab-predicted]')).includes('ölçüm farklı çıktı'));
  await page.click('[data-testid=button-conclude-1]');
  check('"alcohol lifts more easily" is wrong: the smallest force was in alcohol', (await feedback(page)).includes('alkolde, 0,8 N'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Sıvının yoğunluğu", 2/4', c.id === 'sivi-yogunlugu' && c.text.includes('tuzlu deniz suyunda') && c.text.includes('yeni kart 2/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('two cards saved, the mission not finished yet, same key and shape', !!saved.archive['kaldirma-kuvveti'] && !!saved.archive['sivi-yogunlugu'] && !saved.missions['9-fizik/kaldirma-kuvveti'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- leaving halfway and coming back ----------
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the start screen counts 2/4 cards for mission 5', (await text(page, `${M5} [data-testid=intro-archive] summary`)).includes('2/4'));
  await startM5(page);
  s = await lab(page);
  check('starting again goes on at Deney 3/4 "Cismin ağırlığı", with "Tasarla"', s.phase === 'design' && (await text(page, '[data-testid=lab-count]')).includes('Deney 3/4') && (await text(page, '[data-testid=lab-task]')) === 'Cismin ağırlığı');

  // ---------- 3. the block's weight ----------
  await page.click('[data-testid=button-design-2]');
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('aluminium, iron, copper: 1 N each', JSON.stringify(await results(page)) === '["Fk = 1 N","Fk = 1 N","Fk = 1 N"]');
  check('the notebook: copper 8,9 N → 7,9 N, still 1 N', (await cells(page, 'cu')) === 'Bakır|Su1.000 kg/m³|Tamamıüstü 10 cm derinde|8,9 N → 7,9 N|1 N', await cells(page, 'cu'));
  await page.click('[data-testid=button-conclude-0]');
  check('"heavy things get a bigger force" is wrong: 8,9 N and 2,7 N both get 1 N', (await feedback(page)).includes('8,9 N') && (await feedback(page)).includes('1 N'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Cismin ağırlığı", 3/4', c.id === 'cismin-agirligi' && c.text.includes('yeni kart 3/4'), JSON.stringify(c.id));

  // ---------- 4. the depth ----------
  await waitStep(page, 3);
  check('Deney 4/4 "Derinlik"', (await text(page, '[data-testid=lab-count]')).includes('Deney 4/4') && (await lab(page)).phase === 'design');
  await page.click('[data-testid=button-design-0]');
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('2, 10 and 18 cm deep: 1 N each', JSON.stringify(await results(page)) === '["Fk = 1 N","Fk = 1 N","Fk = 1 N"]' && (await cells(page, 'd18')).includes('üstü 18 cm derinde'));
  await page.click('[data-testid=button-conclude-0]');
  check('"deeper, bigger pressure, bigger force" is wrong and explained', (await feedback(page)).includes('Üç derinlikte de'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Derinlik", 4/4', c.id === 'batma-derinligi' && c.text.includes('yeni kart 4/4'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: the summary with ships and plastic, FİZ.9.3.5, the next mission', done.includes('denizaltılar') && done.includes('plastik') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.5') && done.includes('Arşimet İlkesi'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['kaldirma-kuvveti', 'sivi-yogunlugu', 'cismin-agirligi', 'batma-derinligi'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/kaldirma-kuvveti'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free measuring: all 13 set-ups, no design step', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 13 && !(await has(page, '[data-testid=lab-design]')));
  await page.click('[data-testid=button-setup-cu-tuzlu]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement: copper in salty water 8,9 N → 7,7 N, 1,2 N', (await cells(page, 'cu-tuzlu')).includes('8,9 N → 7,7 N') && (await cells(page, 'cu-tuzlu')).endsWith('1,2 N'));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "7 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('7 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 5 "Tamamlandı", 4/4; mission 4 still new', (await text(page, `${M5} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M5} [data-testid=intro-archive] summary`)).includes('4/4') && (await text(page, '[data-testid=mission-acik-hava-basinci] [data-testid=mission-status]')) !== 'Tamamlandı');
  // mission 4 has no design step
  await page.click('[data-testid=mission-acik-hava-basinci] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  check('mission 4 still opens with its prediction and three phases', (await lab(page)).phase === 'predict' && (await phases(page)).startsWith('Tahmin et') && !(await has(page, '[data-testid=lab-design]')));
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
    await pg.locator(`${M5} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M5} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    const design = await pg.evaluate(() => [...document.querySelectorAll('[data-testid^=button-design-]')].every((b) => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().right <= window.innerWidth + 1));
    check(`${name}: the three plans fit and are big enough to tap`, design);
    await pg.locator('[data-testid=button-design-0]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-design-0]');
    await pg.locator('[data-testid=button-predict-0]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-predict-0]');
    await pg.locator('[data-testid=button-measure]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-measure]');
    await idle(pg);
    const box = await pg.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect();
      const view = r('.lab-view');
      const panel = r('.lab-panel');
      const notebook = document.querySelector('[data-testid=lab-notebook]');
      return {
        view: !!view && view.width > 150 && view.height > 150,
        panel: !!panel && panel.left >= 0 && panel.right <= window.innerWidth + 1,
        notebook: !!notebook && notebook.getBoundingClientRect().right <= window.innerWidth + 1,
        page: document.documentElement.scrollWidth <= window.innerWidth + 1,
        small: [...document.querySelectorAll('.lab-panel button')].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent),
      };
    });
    check(`${name}: the bench and the panel are on screen`, box.view && box.panel, JSON.stringify(box));
    check(`${name}: every button is big enough to tap`, box.small.length === 0, box.small.join(', '));
    check(`${name}: the notebook fits, the page does not scroll sideways`, box.notebook && box.page);
    check(`${name}: a measurement is written by tapping`, JSON.stringify(await results(pg)) === '["Fk = 0,25 N"]');
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
