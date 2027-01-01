// Oyun Aşaması 15: mission 7 of the 9th grade Physics laboratory, "Bernoulli İlkesi" (FİZ.9.3.7), played from start to
// end in its fixed order: the garden hose, the narrowing pipe, two sheets of paper, the wind and the roof. Each
// experiment goes "Tahmin et → Gözle → Açıkla" (teacher's choice A; wrong predictions and wrong explanations on the
// way). Checks the start screen, the notebook's numbers, the board, the cards, leaving halfway and going on at the next
// experiment, the end of the mission (the whole Physics world done), free observing, saved progress (same key and
// shape), mission 6 untouched (still "Hipotez kur → Ölç → Sonuç"), the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun15-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M7 = '[data-testid=mission-bernoulli-ilkesi]';
const M6 = '[data-testid=mission-arsimet-ilkesi]';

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
const startM7 = async (page) => {
  await page.click(`${M7} [data-testid=button-start]`);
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
  check('grade 9: Physics "Akışkanlar" has seven missions; the note names stage 15 and the new mission', (await text(page, '[data-testid=world-9-fizik]')).includes('7 görev · 0 tamamlandı') && (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 15') && (await text(page, '[data-testid=hub-note]')).includes('Bernoulli İlkesi'));
  await page.goto(WORLD);
  const m7 = await text(page, M7);
  check('mission 7 "Bernoulli İlkesi: Akışkan hızlanınca basıncı nasıl değişir?", new, FİZ.9.3.7', m7.includes('Görev 7') && m7.includes('Bernoulli İlkesi: Akışkan hızlanınca basıncı nasıl değişir?') && m7.includes('Yeni görev') && (await text(page, `${M7} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.7');
  check('seven start buttons; the archive of mission 7 has four places', (await page.locator('[data-testid=button-start]').count()) === 7 && (await text(page, `${M7} [data-testid=intro-archive] summary`)).includes('0/4'));
  const help = await text(page, '.title-help');
  check('the help text names "tahmin et, gözle ve açıkla", the hose and the roof', help.includes('Oyun Aşaması 15') && help.includes('gözle ve açıkla') && help.includes('bahçe hortumu') && help.includes('çatı'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- 1. the garden hose ----------
  await startM7(page);
  let s = await lab(page);
  check('the laboratory opens at Deney 1/4 "Bahçe hortumu"', s.phase === 'predict' && s.flow === 'hortum' && (await text(page, '[data-testid=lab-count]')).includes('Bernoulli İlkesi · Deney 1/4') && (await text(page, '[data-testid=lab-task]')) === 'Bahçe hortumu');
  check('three phases "Tahmin et · Gözle · Açıkla", no "Ölç", no "Tasarla"', (await phases(page)) === 'Tahmin et(is-now) · Gözle · Açıkla' && !(await has(page, '[data-testid=lab-design]')), await phases(page));
  check('Menti asks for a prediction; the choices are labelled "Tahminin"', (await text(page, '[data-testid=lab-note]')).includes('Önce tahmin et') && (await page.getAttribute('.lab-choices', 'aria-label')) === 'Tahminin');
  check('the board asks: "A ↓ → v ?"', (await board(page)) === 'Akış sürati|A ↓ → v ?|A: ağız · v: sürat', await board(page));
  check('the question names 200 cm³; three predictions, nothing observed yet', (await text(page, '[data-testid=lab-question]')).includes('200 cm³') && (await page.locator('[data-testid^=button-predict-]').count()) === 3 && !(await has(page, '[data-testid=button-measure]')));
  await page.click('[data-testid=button-predict-0]');
  check('the button says "Gözle" and Menti asks to observe', (await text(page, '[data-testid=button-measure]')).trim() === 'Gözle' && (await text(page, '[data-testid=lab-note]')).includes('Şimdi gözle'));
  await page.click('[data-testid=button-measure]');
  check('while observing, the button says "Gözleniyor…" and Menti watches', (await text(page, '[data-testid=button-measure]')).includes('Gözleniyor') && (await lab(page)).mood === 'watch');
  await idle(page);
  check('one observation done: "2 gözlem kaldı"', (await text(page, '[data-testid=lab-note]')).includes('2 gözlem kaldı'));
  await measureAll(page);
  check('1 m/s 20 cm, 2 m/s 40 cm, 4 m/s 80 cm', JSON.stringify(await results(page)) === '["1 m/s · 20 cm","2 m/s · 40 cm","4 m/s · 80 cm"]', JSON.stringify(await results(page)));
  check('the notebook: the squeezed nozzle, 0,5 cm², 4 m/s, 80 cm', (await cells(page, 'sikili')) === 'Çok sıkılı|0,5 cm²|4 m/s|80 cm', await cells(page, 'sikili'));
  check('the notebook note: always 200 cm³ a second', (await text(page, '[data-testid=lab-model-note]')).includes('her saniye 200 cm³'));
  check('the right prediction: "gözlemle uyuştu", the phase "Açıkla"', (await text(page, '[data-testid=lab-predicted]')).includes('Senin tahminin:') && (await text(page, '[data-testid=lab-predicted]')).includes('gözlemle uyuştu ✓') && (await text(page, '[data-testid=lab-note]')).includes('Tahminin gözlemle uyuştu') && (await phases(page)).includes('Açıkla(is-now)') && (await page.getAttribute('[role=group][aria-label=Açıklama]', 'aria-label')) === 'Açıklama', await phases(page));
  await page.click('[data-testid=button-conclude-0]');
  check('"less water, so farther" is wrong: always 200 cm³', (await feedback(page)).includes('200 cm³') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-2]');
  check('"the speed does not depend on the nozzle" is wrong: 1 → 2 m/s', (await feedback(page)).includes('1 m/s’den 2 m/s’ye'));
  await page.click('[data-testid=button-conclude-1]');
  check('the right explanation: Menti cheers, the board shows "A ↓ → v ↑"', (await lab(page)).mood === 'happy' && (await board(page)) === 'Akış sürati|A ↓ → v ↑|A: ağız · v: sürat', await board(page));
  let c = await card(page);
  check('the card "Akış sürati", 1/4', c.id === 'akis-surati' && c.text.includes('daralan bir yerden') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));

  // ---------- 2. the narrowing pipe ----------
  await waitStep(page, 1);
  s = await lab(page);
  check('Deney 2/4 "Daralan boru": a new prediction, nothing observed, the board asks "v ↑ → P ?"', s.phase === 'predict' && s.flow === 'boru' && (await text(page, '[data-testid=lab-count]')).includes('Deney 2/4') && s.measured === '0' && (await board(page)) === 'Akış ve basınç|v ↑ → P ?|v: sürat · P: basınç');
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('wide 0,5 m/s 3.000 Pa, middle 1 m/s 2.625 Pa, narrow 2 m/s 1.125 Pa', JSON.stringify(await results(page)) === '["0,5 m/s · 3.000 Pa","1 m/s · 2.625 Pa","2 m/s · 1.125 Pa"]', JSON.stringify(await results(page)));
  check('the notebook: the narrow section, 1 cm², 2 m/s, 11,25 cm, 1.125 Pa', (await cells(page, 'dar')) === 'Dar|1 cm²|2 m/s|11,25 cm|1.125 Pa', await cells(page, 'dar'));
  check('the wrong prediction: "gözlem farklı çıktı", Menti says it is fine', (await text(page, '[data-testid=lab-predicted]')).includes('gözlem farklı çıktı') && (await text(page, '[data-testid=lab-note]')).includes('tahminlerini gözlemle sınar'));
  await page.click('[data-testid=button-conclude-0]');
  check('"squeezed water presses harder" is wrong: 11,25 cm and 30 cm', (await feedback(page)).includes('11,25 cm'));
  await page.click('[data-testid=button-conclude-1]');
  check('"the water slows down" is wrong: it got faster', (await feedback(page)).includes('hızlandı'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Bernoulli ilkesi", 2/4', c.id === 'bernoulli' && c.text.toLocaleLowerCase('tr').includes('bernoulli ilkesi') && c.text.includes('yeni kart 2/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('two cards saved, the mission not finished yet, same key and shape', !!saved.archive['akis-surati'] && !!saved.archive['bernoulli'] && !saved.missions['9-fizik/bernoulli-ilkesi'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- leaving halfway and coming back ----------
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the start screen counts 2/4 cards for mission 7', (await text(page, `${M7} [data-testid=intro-archive] summary`)).includes('2/4'));
  await startM7(page);
  s = await lab(page);
  check('starting again goes on at Deney 3/4 "İki kâğıt"', s.phase === 'predict' && s.flow === 'kagit' && (await text(page, '[data-testid=lab-count]')).includes('Deney 3/4') && (await text(page, '[data-testid=lab-task]')) === 'İki kâğıt');

  // ---------- 3. two sheets of paper ----------
  check('the board: "v ↑ → P ↓"', (await board(page)) === 'Hızlı hava|v ↑ → P ↓|v: sürat · P: basınç');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('the gap 6, 4 and 2 cm', JSON.stringify(await results(page)) === '["Ara 6 cm","Ara 4 cm","Ara 2 cm"]', JSON.stringify(await results(page)));
  check('the notebook: fast blowing, 10 m/s, 60 Pa lower than the room, 2 cm', (await cells(page, 'hizli')) === 'Hızlı|10 m/s|60 Pa azodadakinden|2 cm', await cells(page, 'hizli'));
  check('the notebook note says the gap is a simple model', (await text(page, '[data-testid=lab-model-note]')).includes('basit bir modelle'));
  await page.click('[data-testid=button-conclude-2]');
  check('"fast air pulls" is wrong: the outside pressure pushes', (await feedback(page)).includes('Hava çekmez'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Hızlı hava", 3/4', c.id === 'hizli-hava' && c.text.includes('birbirine doğru iter') && c.text.includes('yeni kart 3/4'), JSON.stringify(c.id));

  // ---------- 4. the wind and the roof ----------
  await waitStep(page, 3);
  s = await lab(page);
  check('Deney 4/4 "Rüzgâr ve çatı"', s.flow === 'cati' && (await text(page, '[data-testid=lab-count]')).includes('Deney 4/4') && s.phase === 'predict' && (await board(page)) === 'Rüzgâr ve çatı|F = ΔP · A|Çatı: A = 400 cm²');
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('the roof is pushed up by 0,6, 2,4 and 5,4 N', JSON.stringify(await results(page)) === '["↑ 0,6 N","↑ 2,4 N","↑ 5,4 N"]', JSON.stringify(await results(page)));
  check('the notebook: 15 m/s, 135 Pa lower than inside, 5,4 N', (await cells(page, 'v15')) === '3. kademe|15 m/s|135 Pa azevin içindekinden|5,4 N', await cells(page, 'v15'));
  await page.click('[data-testid=button-conclude-0]');
  check('"the wind only pushes sideways" is wrong: 0,6, 2,4, 5,4 N up', (await feedback(page)).includes('5,4 N'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Rüzgâr ve çatı", 4/4', c.id === 'ruzgar-ve-cati' && c.text.includes('çatılar bu yüzden uçabilir') && c.text.includes('yeni kart 4/4'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: spray, train, sailing boat; planes not by Bernoulli alone; FİZ.9.3.7; the world is done', done.includes('Sprey') && done.includes('Yelkenliler') && done.includes('yalnızca Bernoulli ilkesi etkili değildir') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.7') && done.includes('bütün görevlerini tamamladın'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['akis-surati', 'bernoulli', 'hizli-hava', 'ruzgar-ve-cati'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/bernoulli-ilkesi'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free observing: all 10 set-ups, the button still says "Gözle"', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 10 && (await text(page, '[data-testid=button-measure]')).trim() === 'Gözle');
  await page.click('[data-testid=button-setup-cati-v20]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free observation: a storm of 20 m/s, 240 Pa lower, 9,6 N up; the notebook shows the roof columns', (await cells(page, 'cati-v20')) === 'Fırtına|20 m/s|240 Pa azevin içindekinden|9,6 N' && (await text(page, '[data-testid=lab-notebook] thead')).includes('Yukarı kuvvet') && (await lab(page)).flow === 'cati', await cells(page, 'cati-v20'));
  await page.click('[data-testid=button-setup-kagit-cok-hizli]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('very fast air: the papers touch', (await cells(page, 'kagit-cok-hizli')) === 'Çok hızlı|15 m/s|135 Pa azodadakinden|0 cmdeğdiler' && (await lab(page)).flow === 'kagit', await cells(page, 'kagit-cok-hizli'));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "7 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('7 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 7 "Tamamlandı", 4/4; mission 6 still new', (await text(page, `${M7} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M7} [data-testid=intro-archive] summary`)).includes('4/4') && (await text(page, `${M6} [data-testid=mission-status]`)) !== 'Tamamlandı');
  // mission 6 keeps "Hipotez kur → Ölç → Sonuç"
  await page.click(`${M6} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  check('mission 6 still says "Hipotez kur · Ölç · Sonuç"', (await phases(page)) === 'Hipotez kur(is-now) · Ölç · Sonuç' && (await lab(page)).arch === 'tasma' && !(await lab(page)).flow, await phases(page));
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
    await pg.locator(`${M7} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M7} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    const pred = await pg.evaluate(() => [...document.querySelectorAll('[data-testid^=button-predict-]')].every((b) => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().right <= window.innerWidth + 1));
    check(`${name}: the three predictions fit and are big enough to tap`, pred);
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
    check(`${name}: an observation is written by tapping`, JSON.stringify(await results(pg)) === '["1 m/s · 20 cm"]');
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
