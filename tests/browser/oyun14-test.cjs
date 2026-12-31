// Oyun Aşaması 14: mission 6 of the 9th grade Physics laboratory, "Arşimet İlkesi" (FİZ.9.3.6), played from start to
// end in its fixed order: the overflow can, the model Fk = V · d · g, the pressure on the faces, the king's crown. Each
// experiment goes "Hipotez kur → Ölç → Sonuç" (teacher's choice A: the prediction is called a hypothesis; wrong
// hypotheses and wrong conclusions on the way). Checks the start screen, the notebook's numbers, the board, the cards,
// leaving halfway and going on at the next experiment, the end of the mission, free measuring, saved progress (same key
// and shape), mission 5 untouched (still "Tasarla" and "Tahmin et"), the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun14-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M6 = '[data-testid=mission-arsimet-ilkesi]';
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
const startM6 = async (page) => {
  await page.click(`${M6} [data-testid=button-start]`);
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
  check('grade 9: Physics "Akışkanlar" has six missions; the note names stage 14 and the new mission', (await text(page, '[data-testid=world-9-fizik]')).includes('6 görev · 0 tamamlandı') && (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 14') && (await text(page, '[data-testid=hub-note]')).includes('Arşimet İlkesi'));
  await page.goto(WORLD);
  const m6 = await text(page, M6);
  check('mission 6 "Arşimet İlkesi: Kaldırma kuvveti nereden gelir?", new, FİZ.9.3.6', m6.includes('Görev 6') && m6.includes('Arşimet İlkesi: Kaldırma kuvveti nereden gelir?') && m6.includes('Yeni görev') && (await text(page, `${M6} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.6');
  check('six start buttons; the archive of mission 6 has four places', (await page.locator('[data-testid=button-start]').count()) === 6 && (await text(page, `${M6} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text names the hypothesis, the overflow can and the crown', (await text(page, '.title-help')).includes('Oyun Aşaması 14') && (await text(page, '.title-help')).includes('hipotezini kur') && (await text(page, '.title-help')).includes('taşırma kabı') && (await text(page, '.title-help')).includes('tacının'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- 1. the overflow can ----------
  await startM6(page);
  let s = await lab(page);
  check('the laboratory opens at Deney 1/4 "Taşan su" with "Hipotez kur"', s.phase === 'predict' && s.arch === 'tasma' && (await text(page, '[data-testid=lab-count]')).includes('Arşimet İlkesi · Deney 1/4') && (await text(page, '[data-testid=lab-task]')) === 'Taşan su');
  check('three phases: "Hipotez kur" first and now, no "Tasarla"', (await phases(page)) === 'Hipotez kur(is-now) · Ölç · Sonuç' && !(await has(page, '[data-testid=lab-design]')), await phases(page));
  check('Menti asks for a hypothesis; the choices are labelled "Hipotezin"', (await text(page, '[data-testid=lab-note]')).includes('Önce hipotezini kur') && (await page.getAttribute('.lab-choices', 'aria-label')) === 'Hipotezin');
  check('the board: Arşimet ilkesi, Fk = G − G\'', (await board(page)) === "Arşimet ilkesi|Fk = G − G'|Taşan su: 1 cm³ = 1 g");
  check('the question names the overflow can; three hypotheses, nothing measured yet', (await text(page, '[data-testid=lab-question]')).includes('Taşırma kabı') && (await page.locator('[data-testid^=button-predict-]').count()) === 3 && !(await has(page, '[data-testid=button-measure]')));
  await page.click('[data-testid=button-predict-2]');
  await page.click('[data-testid=button-measure]');
  check('while measuring, Menti watches', (await lab(page)).mood === 'watch');
  await idle(page);
  await measureAll(page);
  check('the buoyant force 0,25 / 0,5 / 1 N', JSON.stringify(await results(page)) === '["Fk = 0,25 N","Fk = 0,5 N","Fk = 1 N"]', JSON.stringify(await results(page)));
  const ceyrek = await cells(page, 'ceyrek');
  check('the notebook: a quarter, 2,7 N → 2,45 N, 0,25 N, overflow 0,25 N (25 cm³)', ceyrek === 'Dörtte biri|2,7 N → 2,45 N|0,25 N|0,25 N25 cm³ su', ceyrek);
  check('the notebook note: 1 cm³ of water weighs 0,01 N', (await text(page, '[data-testid=lab-model-note]')).includes('0,01 N'));
  check('the right hypothesis: "ölçümler doğruladı"', (await text(page, '[data-testid=lab-predicted]')).includes('Senin hipotezin:') && (await text(page, '[data-testid=lab-predicted]')).includes('ölçümler doğruladı ✓') && (await text(page, '[data-testid=lab-note]')).includes('Ölçümler hipotezini doğruladı'));
  await page.click('[data-testid=button-conclude-1]');
  check('"the overflow weighs as much as the block" is wrong: 2,7 N and 1 N', (await feedback(page)).includes('2,7 N') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-2]');
  check('"always the same overflow" is wrong too: 25, 50, 100 cm³', (await feedback(page)).includes('25, yarısı batınca 50'));
  await page.click('[data-testid=button-conclude-0]');
  check('the right conclusion: Menti cheers', (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Arşimet ilkesi", 1/4', c.id === 'arsimet-ilkesi' && c.text.includes('Buna Arşimet ilkesi denir') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));

  // ---------- 2. the model ----------
  await waitStep(page, 1);
  s = await lab(page);
  check('Deney 2/4 "Formülü bul": a new hypothesis, nothing measured, the board asks for the model', s.phase === 'predict' && s.arch === 'model' && (await text(page, '[data-testid=lab-count]')).includes('Deney 2/4') && s.measured === '0' && (await board(page)) === 'Kaldırma kuvveti|Fk = ? · ? · g|V: m³ · d: kg/m³');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('100 cm³ 1 N, 200 cm³ 2 N, 200 cm³ in salty water 2,4 N', JSON.stringify(await results(page)) === '["Fk = 1 N","Fk = 2 N","Fk = 2,4 N"]');
  check('the notebook works V · d · g out: 0,0002 · 1.200 · 10 = 2,4 N', (await cells(page, 'v200t')) === '200 cm³|Tuzlu su1.200 kg/m³|2,4 N|= 2,4 N0,0002 · 1.200 · 10', await cells(page, 'v200t'));
  check('the wrong hypothesis: "ölçümler doğrulamadı", Menti says it is fine', (await text(page, '[data-testid=lab-predicted]')).includes('ölçümler doğrulamadı') && (await text(page, '[data-testid=lab-note]')).includes('bilim insanları da hipotezlerini ölçerek sınar'));
  await page.click('[data-testid=button-conclude-0]');
  check('"Fk = m · g" is wrong: the mass did not change', (await feedback(page)).includes('kütlesi değişmedi'));
  await page.click('[data-testid=button-conclude-2]');
  check('"Fk = h · d · g" is wrong: that is pressure, in pascal', (await feedback(page)).includes('pascal'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Kaldırma kuvvetinin formülü", 2/4', c.id === 'kaldirma-formulu' && c.text.includes('Fk = V · d · g') && c.text.includes('yeni kart 2/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('two cards saved, the mission not finished yet, same key and shape', !!saved.archive['arsimet-ilkesi'] && !!saved.archive['kaldirma-formulu'] && !saved.missions['9-fizik/arsimet-ilkesi'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- leaving halfway and coming back ----------
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the start screen counts 2/4 cards for mission 6', (await text(page, `${M6} [data-testid=intro-archive] summary`)).includes('2/4'));
  await startM6(page);
  s = await lab(page);
  check('starting again goes on at Deney 3/4 "Basınç farkı", with "Hipotez kur"', s.phase === 'predict' && s.arch === 'fark' && (await text(page, '[data-testid=lab-count]')).includes('Deney 3/4') && (await text(page, '[data-testid=lab-task]')) === 'Basınç farkı');

  // ---------- 3. the pressure on the faces ----------
  check('the board: P = h · d · g, F = P · A', (await board(page)) === 'Sıvı basıncı|P = h · d · g|F = P · A · A = 25 cm²');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('2, 8 and 14 cm deep: the difference is 1 N each time', JSON.stringify(await results(page)) === '["Fark = 1 N","Fark = 1 N","Fark = 1 N"]');
  check('the notebook: 14 cm deep, top 3,5 N (1.400 Pa), bottom 4,5 N (1.800 Pa)', (await cells(page, 'd14')) === '14 cm derinde|3,5 N1.400 Pa|4,5 N1.800 Pa|1 Nyukarı', await cells(page, 'd14'));
  await page.click('[data-testid=button-conclude-0]');
  check('"deeper, bigger buoyant force" is wrong and explained', (await feedback(page)).includes('farkları her derinlikte 1 N'));
  await page.click('[data-testid=button-conclude-1]');
  check('"the force on the top face" is wrong: it points down', (await feedback(page)).includes('aşağı doğrudur'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Basınç farkı", 3/4', c.id === 'basinc-farki' && c.text.includes('fark değişmez') && c.text.includes('yeni kart 3/4'), JSON.stringify(c.id));

  // ---------- 4. the crown ----------
  await waitStep(page, 3);
  s = await lab(page);
  check('Deney 4/4 "Altın taç"', s.arch === 'tac' && (await text(page, '[data-testid=lab-count]')).includes('Deney 4/4') && s.phase === 'predict' && (await board(page)) === 'Altın taç|d = m / V|Altın 19,3 · Gümüş 10,5 g/cm³');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('gold 50, crown 60, silver 92 cm³ of water out', JSON.stringify(await results(page)) === '["Taşan 50 cm³","Taşan 60 cm³","Taşan 92 cm³"]');
  check('the notebook: the crown 9,05 N in water, 60 cm³, 0,6 N, 16,1 g/cm³', (await cells(page, 'tac')) === 'Taç|9,05 N|60 cm³|0,6 N|16,1 g/cm³', await cells(page, 'tac'));
  check('the notebook note names Vitruvius', (await text(page, '[data-testid=lab-model-note]')).includes('Vitruvius'));
  await page.click('[data-testid=button-conclude-0]');
  check('"the same weight, so pure gold" is wrong: 50 and 60 cm³', (await feedback(page)).includes('50 cm³, taç 60 cm³'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Altın taç", 4/4', c.id === 'altin-tac' && c.text.includes('Hiero') && c.text.includes('yeni kart 4/4'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: the summary with ships and submarines, FİZ.9.3.6, the next mission', done.includes('denizaltılar') && done.includes("Türkiye'de üretilen") && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.6') && done.includes('Akışkanların hızı ve basınç'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['arsimet-ilkesi', 'kaldirma-formulu', 'basinc-farki', 'altin-tac'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/arsimet-ilkesi'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free measuring: all 10 set-ups', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 10);
  await page.click('[data-testid=button-setup-fark-buyuk-2]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement: the big block 2 cm deep, difference 2 N; the notebook shows the face columns', (await cells(page, 'fark-buyuk-2')) === '2 cm (büyük blok)|0,5 N200 Pa|2,5 N1.000 Pa|2 Nyukarı' && (await text(page, '[data-testid=lab-notebook] thead')).includes('Alt yüze') && (await lab(page)).arch === 'fark', await cells(page, 'fark-buyuk-2'));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "6 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('6 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 6 "Tamamlandı", 4/4; mission 5 still new', (await text(page, `${M6} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M6} [data-testid=intro-archive] summary`)).includes('4/4') && (await text(page, `${M5} [data-testid=mission-status]`)) !== 'Tamamlandı');
  // mission 5 keeps "Tasarla" and "Tahmin et"
  await page.click(`${M5} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  check('mission 5 still opens with "Tasarla" and "Tahmin et"', (await lab(page)).phase === 'design' && (await phases(page)) === 'Tasarla(is-now) · Tahmin et · Ölç · Sonuç' && !(await lab(page)).arch);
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
    await pg.locator(`${M6} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M6} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    const hyp = await pg.evaluate(() => [...document.querySelectorAll('[data-testid^=button-predict-]')].every((b) => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().right <= window.innerWidth + 1));
    check(`${name}: the three hypotheses fit and are big enough to tap`, hyp);
    await pg.locator('[data-testid=button-predict-2]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-predict-2]');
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
