// Oyun Aşaması 9: the 9th grade Physics laboratory "Akışkanlar" and its first mission "Batmayan Ayakkabı", played from
// start to end: every experiment goes "Tahmin et → Ölç → Sonuç" (one wrong prediction and one wrong conclusion on the
// way). Checks the worlds screen, the start screen, the notebook's numbers (P = F / A, the sand model), the four archive
// cards, the end of the mission, free measuring, saved progress (the same key and shape as the Biology missions),
// pausing, the keyboard, the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun9-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M1 = '[data-testid=mission-batmayan-ayakkabi]';

const lab = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=lab-screen]')?.dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const has = async (page, sel) => (await page.locator(sel).count()) > 0;
const text = (page, sel) => page.textContent(sel);
const idle = (page) => page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'false', null, { timeout: 30000 });

/** Taps "Ölç" for every set-up of the experiment (the next one is chosen by itself). */
async function measureAll(page) {
  let n = 0;
  while ((await lab(page)).phase === 'measure' && n < 6) {
    await page.click('[data-testid=button-measure]');
    await page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'true', null, { timeout: 5000 }).catch(() => null);
    await idle(page);
    n++;
  }
  return n;
}
const rowSinks = (page) => page.$$eval('[data-testid^=notebook-]', (rs) => rs.filter((r) => r.dataset.sink).map((r) => Number(r.dataset.sink)));
async function card(page) {
  await page.waitForSelector('[data-testid=new-card]', { timeout: 10000 }).catch(() => null);
  if (!(await has(page, '[data-testid=new-card]'))) return { id: null, text: '' };
  const id = await page.getAttribute('[data-testid=new-card]', 'data-card');
  const t = await text(page, '[data-testid=new-card]');
  await page.click('[data-testid=button-card-close]');
  return { id, text: t };
}

(async () => {
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const notFound = [];
  page.on('response', (r) => r.status() === 404 && notFound.push(r.url()));

  // ---------- worlds screen and start screen ----------
  await page.goto(URL + '?sinif=9');
  const w = await text(page, '[data-testid=world-9-fizik]');
  check('grade 9: Physics "Akışkanlar" is open, a Laboratuvar world, "3 görev · 0 tamamlandı"', w.includes('Laboratuvar') && w.includes('Akışkanlar') && w.includes('3 görev · 0 tamamlandı'), w);
  check('the note names the stage and both open worlds', (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 11') && (await text(page, '[data-testid=hub-note]')).includes('9. sınıf Fizik'));
  await page.click('[data-testid=world-9-fizik]');
  check('the address is ?dunya=9-fizik', page.url().endsWith('?dunya=9-fizik'));
  check('start screen: "9. sınıf · Fizik · Laboratuvar", "Akışkanlar", the lab look', (await text(page, '[data-testid=world-kicker]')) === '9. sınıf · Fizik · Laboratuvar' && (await text(page, 'h1')) === 'Akışkanlar' && (await page.getAttribute('[data-testid=title-screen]', 'class')).includes('is-lab'));
  const m1 = await text(page, M1);
  check('mission 1 "Batmayan Ayakkabı: Neden bazı ayakkabılar kara daha az batar?", new, outcome FİZ.9.3.1', m1.includes('Görev 1') && m1.includes('Batmayan Ayakkabı: Neden bazı ayakkabılar kara daha az batar?') && m1.includes('Yeni görev') && (await text(page, `${M1} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.1');
  check('three start buttons; the archive of mission 1 has four places', (await page.locator('[data-testid=button-start]').count()) === 3 && (await text(page, `${M1} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text explains "Tahmin et → Ölç → Sonuç"', (await text(page, '.title-help')).includes('Oyun Aşaması 11') && (await text(page, '.title-help')).includes('"Ölç"'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- experiment 1: the faces ----------
  await page.click(`${M1} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  let s = await lab(page);
  check('the laboratory opens: Deney 1/4, the predict phase, no joystick', s.step === '0' && s.phase === 'predict' && (await text(page, '[data-testid=lab-count]')).includes('Deney 1/4') && !(await has(page, '.stick')));
  check('Menti asks for a prediction first; there is no "Ölç" yet', (await text(page, '[data-testid=lab-note]')).includes('Önce tahmin et') && !(await has(page, '[data-testid=button-measure]')));
  check('the question and three predictions', (await text(page, '[data-testid=lab-question]')) === 'Aynı blok kuma hangi yüzüyle konursa en çok batar?' && (await page.locator('[data-testid^=button-predict-]').count()) === 3);
  // the keyboard works the buttons (the game's steering keys are not caught in the laboratory)
  await page.focus('[data-testid=button-predict-0]');
  await page.keyboard.press('Space');
  s = await lab(page);
  check('a prediction chosen with the keyboard: the measure phase', s.phase === 'measure' && (await text(page, '[data-testid=lab-predicted]')).includes('En geniş yüzüyle'));
  check('three set-ups to measure, the notebook empty', (await page.locator('[data-testid^=button-setup-]').count()) === 3 && (await text(page, '[data-testid=lab-notebook]')).includes('Henüz ölçüm yok'));
  check('Menti waits and points at the tray (mood idle)', (await lab(page)).mood === 'idle');
  await page.click('[data-testid=button-measure]');
  check('while measuring, Menti watches the tray (mood watch)', (await lab(page)).mood === 'watch');
  await idle(page);
  check('one measurement: the set-up is ticked and cannot be measured again; "2 ölçüm kaldı"', (await page.isDisabled('[data-testid=button-setup-genis]')) && (await text(page, '[data-testid=button-setup-genis]')).startsWith('✓') && (await text(page, '[data-testid=lab-note]')).includes('2 ölçüm kaldı'));
  const cells = await page.$$eval('[data-testid=notebook-genis] > *', (cs) => cs.map((x) => x.textContent.trim()).join('|'));
  check('the notebook: Geniş yüz, 20 N, 200 cm² (0,02 m²), pressure "?" (found in experiment 3), 3 mm', cells === 'Geniş yüz|20 N|200 cm²0,02 m²|?|3 mm', cells);
  check('the notebook says the sand is a model', (await text(page, '[data-testid=lab-model-note]')).includes('basit bir modelle'));
  await measureAll(page);
  s = await lab(page);
  check('all three measured: 3, 6 and 12 mm; the conclude phase', s.phase === 'conclude' && JSON.stringify(await rowSinks(page)) === '[3,6,12]', JSON.stringify(await rowSinks(page)));
  check('the wrong prediction: "ölçüm farklı çıktı", Menti says that is fine', (await text(page, '[data-testid=lab-predicted]')).includes('ölçüm farklı çıktı') && (await text(page, '[data-testid=lab-note]')).includes('Sorun değil'));
  await page.click('[data-testid=button-conclude-0]');
  check('a wrong conclusion: crossed out, Menti explains with the measurements, nothing saved', (await page.isDisabled('[data-testid=button-conclude-0]')) && (await text(page, '[data-testid=lab-feedback]')).includes('kuvvet sütunu hiç değişmedi') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-1]');
  check('the right conclusion: "Evet!", Menti cheers (mood happy)', (await text(page, '[data-testid=lab-feedback]')).includes('Evet!') && (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Yüzey alanı"', c.id === 'yuzey-alani' && c.text.includes('Kar ayakkabıları') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('the card is saved under the same key and shape as every mission', !!saved && !!saved.archive['yuzey-alani'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]' && (await page.evaluate(() => localStorage.length)) === 1);

  // ---------- experiment 2: the weights ----------
  s = await lab(page);
  check('Deney 2/4 starts from the prediction again, the notebook empty', s.step === '1' && s.phase === 'predict' && (await text(page, '[data-testid=lab-count]')).includes('Deney 2/4'));
  await page.click('[data-testid=button-predict-0]');
  check('three set-ups: 0, 1 and 2 extra weights', (await page.locator('[data-testid^=button-setup-]').count()) === 3 && (await text(page, '[data-testid=button-setup-ek2]')).includes('60 N'));
  await measureAll(page);
  check('3, 6 and 9 mm; the prediction agreed ✓', JSON.stringify(await rowSinks(page)) === '[3,6,9]' && (await text(page, '[data-testid=lab-predicted]')).includes('uyuştu ✓') && (await text(page, '[data-testid=lab-note]')).includes('uyuştu'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Kuvvet"', c.id === 'kuvvet', JSON.stringify(c.id));

  // ---------- experiment 3: heavy or narrow ----------
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('experiment 3: A (60 N, wide) 9 mm, B (20 N, narrow) 12 mm', JSON.stringify(await rowSinks(page)) === '[9,12]');
  await page.click('[data-testid=button-conclude-2]');
  check('"P = F × A" is wrong and explained', (await text(page, '[data-testid=lab-feedback]')).includes('60 × 200 = 12.000'));
  await page.click('[data-testid=button-conclude-0]');
  c = await card(page);
  check('the card "Basınç" (P = F / A)', c.id === 'basinc' && c.text.includes('P = F / A'), JSON.stringify(c.id));

  // ---------- experiment 4: the nail ----------
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  const nail = (await text(page, '[data-testid=notebook-civi]')).replace(/\s+/g, ' ');
  check('the notebook now shows the pressure: the block 3.000 Pa, the nail 2.000.000 Pa and 50 mm (tamamen battı)', (await text(page, '[data-testid=notebook-blok]')).includes('3.000 Pa') && nail.includes('2.000.000 Pa') && nail.includes('50 mm (tamamen battı)') && nail.includes('0,000001 m²'), nail);
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Keskin uçlar"', c.id === 'keskin-uclar' && c.text.includes('İğnenin'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: Menti cheers, the summary has P = F / A, the outcome code, "Laboratuvarda kal"', (await page.locator('[data-testid=mission-done] [data-menti-pose=cheer]').count()) === 1 && done.includes('P = F / A') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.1') && (await text(page, '[data-testid=button-done-continue]')) === 'Laboratuvarda kal');
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['yuzey-alani', 'kuvvet', 'basinc', 'keskin-uclar'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/batmayan-ayakkabi'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('"Laboratuvarda kal": free measuring with every face, weights and the nail', s.phase === 'free' && (await text(page, '[data-testid=lab-count]')).includes('tamamlandı') && (await page.locator('[data-testid^=button-setup-]').count()) === 10);
  await page.click('[data-testid=button-setup-dar-2]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement is written to the notebook (narrow face, 2 weights: 60 N on 50 cm² = 12.000 Pa, 36 mm)', (await text(page, '[data-testid=notebook-dar-2]')).includes('12.000 Pa') && (await text(page, '[data-testid=notebook-dar-2]')).includes('36 mm'));
  await page.click('[data-testid=button-archive]');
  check('Menti Arşivi shows the four cards', (await page.locator('[data-testid=archive-overlay] .is-found').count()) === 4);
  await page.click('[data-testid=button-archive-close]');
  await page.click('[data-testid=button-pause]');
  check('"Duraklat" opens the pause window', await has(page, '[data-testid=pause-overlay]'));
  await page.click('[data-testid=button-resume]');
  check('"Devam et" closes it', !(await has(page, '[data-testid=pause-overlay]')) && (await has(page, '[data-testid=lab-screen]')));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "3 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('3 görev · 1 tamamlandı'));
  await page.click('[data-testid=button-grade-11]');
  check('the Biology world is not touched: "5 görev · 0 tamamlandı"', (await text(page, '[data-testid=world-11-biyoloji]')).includes('5 görev · 0 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 1 "Tamamlandı", the archive 4/4', (await text(page, `${M1} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M1} [data-testid=intro-archive] summary`)).includes('4/4'));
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
    check(`${name}: the start screen fits the width`, await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pg.locator(`${M1} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M1} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    await pg.tap('[data-testid=button-predict-1]');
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
        view: !!view && view.width > 150 && view.height > 150 && view.left >= 0 && view.top >= 0,
        panel: !!panel && panel.left >= 0 && panel.right <= window.innerWidth + 1 && panel.width >= 280,
        apart: !!view && !!panel && (panel.left >= view.right - 1 || panel.top >= view.bottom - 1),
        small,
        notebook: !!notebook && notebook.getBoundingClientRect().right <= window.innerWidth + 1,
        page: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });
    check(`${name}: the bench and the panel are side by side or one above the other, both on screen`, box.view && box.panel && box.apart, JSON.stringify(box));
    check(`${name}: every button in the panel is big enough to tap`, box.small.length === 0, box.small.join(', '));
    check(`${name}: the notebook fits, the page does not scroll sideways`, box.notebook && box.page);
    check(`${name}: a measurement is written by tapping`, (await rowSinks(pg)).length === 1);
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
