// Oyun Aşaması 12: mission 4 of the 9th grade Physics laboratory, "Açık Hava Basıncı" (FİZ.9.3.4), played from start
// to end in its fixed order (teacher's choice): Torricelli's experiment, the barometer on the mountain, water and air
// compared, the wind between two rooms. Each goes "Tahmin et → Ölç → Sonuç" (wrong predictions and wrong conclusions
// on the way). Checks the start screen, the notebook's numbers, the boards, the cards, leaving halfway and going on at
// the next experiment, the end of the mission, free measuring, saved progress (same key and shape), the other missions
// untouched, the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun12-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M4 = '[data-testid=mission-acik-hava-basinci]';

const lab = (page) => page.evaluate(() => ({ ...document.querySelector('[data-testid=lab-screen]')?.dataset }));
const savedJson = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const has = async (page, sel) => (await page.locator(sel).count()) > 0;
const text = (page, sel) => page.textContent(sel);
const idle = (page) => page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.busy === 'false', null, { timeout: 30000 });
const results = (page) => page.$$eval('[data-testid^=notebook-]', (rs) => rs.filter((r) => r.dataset.result).map((r) => r.dataset.result));
const cells = (page, id) => page.$$eval(`[data-testid=notebook-${id}] > *`, (cs) => cs.map((x) => x.textContent.trim()).join('|'));
const board = (page) => page.evaluate(() => document.querySelector('[data-testid=lab-screen]')?.dataset.board);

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
const startM4 = async (page) => {
  await page.click(`${M4} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
};
const feedback = (page) => text(page, '[data-testid=lab-feedback]');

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
  check('grade 9: Physics "Akışkanlar" has four missions; the note names stage 12 and the new mission', (await text(page, '[data-testid=world-9-fizik]')).includes('4 görev · 0 tamamlandı') && (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 12') && (await text(page, '[data-testid=hub-note]')).includes('Açık Hava Basıncı'));
  await page.goto(WORLD);
  const m4 = await text(page, M4);
  check('mission 4 "Açık Hava Basıncı: Havanın ağırlığı bize basınç yapar mı?", new, FİZ.9.3.4', m4.includes('Görev 4') && m4.includes('Açık Hava Basıncı: Havanın ağırlığı bize basınç yapar mı?') && m4.includes('Yeni görev') && (await text(page, `${M4} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.4');
  check('four start buttons; the archive of mission 4 has four places', (await page.locator('[data-testid=button-start]').count()) === 4 && (await text(page, `${M4} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text names Torricelli and the wind', (await text(page, '.title-help')).includes('Oyun Aşaması 12') && (await text(page, '.title-help')).includes('Torricelli') && (await text(page, '.title-help')).includes('rüzgâr'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- 1. Torricelli ----------
  await startM4(page);
  let s = await lab(page);
  check('the laboratory opens at Deney 1/4 "Torricelli deneyi", no station picker', s.phase === 'predict' && s.air === 'torricelli' && (await text(page, '[data-testid=lab-count]')).includes('Açık Hava Basıncı · Deney 1/4') && (await text(page, '[data-testid=lab-task]')) === 'Torricelli deneyi' && !(await has(page, '[data-testid^=button-station-]')));
  check('the board: Torricelli, P = h · d · g, mercury 13.600 kg/m³', (await board(page)) === 'Torricelli deneyi|P = h · d · g|Cıva: d = 13.600 kg/m³ · g = 10 N/kg');
  check('the notebook warns that mercury is poisonous', (await text(page, '[data-testid=lab-model-note]')).includes('Cıva zehirlidir'));
  await page.click('[data-testid=button-predict-0]');
  await page.click('[data-testid=button-measure]');
  check('while measuring, Menti watches', (await lab(page)).mood === 'watch');
  await idle(page);
  await measureAll(page);
  check('76 cm upright in all three tubes', JSON.stringify(await results(page)) === '["76 cm","76 cm","76 cm"]', JSON.stringify(await results(page)));
  const egik = await cells(page, 'egik');
  check('the tilted tube: 87,8 cm of mercury along it, 76 cm upright', egik === 'Eğik tüp|87,8 cm30° eğik|76 cm', egik);
  check('the column worked out: 103.360 Pa, and the atm', (await text(page, '[data-testid=lab-formula]')).includes('= 103.360 Pa') && (await text(page, '[data-testid=lab-formula]')).includes('1 atm'));
  check('the wrong prediction is told', (await text(page, '[data-testid=lab-predicted]')).includes('ölçüm farklı çıktı'));
  await page.click('[data-testid=button-conclude-0]');
  check('"the air in the tube holds it" is wrong: there is no air above the mercury', (await feedback(page)).includes('boşluk') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-1]');
  check('the right conclusion: Menti cheers', (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Açık hava basıncı", 1/4', c.id === 'acik-hava' && c.text.includes('1 atmosfer') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));

  // ---------- 2. the mountain ----------
  await page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.air === 'dag', null, { timeout: 10000 }).catch(() => null);
  s = await lab(page);
  check('Deney 2/4 "Yükseğe çık", the board does not give the answer away', s.phase === 'predict' && s.air === 'dag' && (await text(page, '[data-testid=lab-count]')).includes('Deney 2/4') && (await board(page)) === 'Yükseklik ve basınç|h = ?|1 atm = 76 cmHg · deniz kenarında');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('76,0 / 59,6 / 39,8 cmHg from the seaside to the top of Ağrı Dağı', JSON.stringify(await results(page)) === '["76,0 cmHg","59,6 cmHg","39,8 cmHg"]');
  check('the notebook: 5.137 m, 39,8 cmHg, 53.000 Pa; the standard atmosphere note', (await cells(page, 'agri')) === 'Ağrı Dağı zirvesi|5.137 m|39,8 cmHg|53.000 Pa' && (await text(page, '[data-testid=lab-model-note]')).includes('standart atmosfer'));
  check('the right prediction is told', (await text(page, '[data-testid=lab-predicted]')).includes('uyuştu ✓'));
  await page.click('[data-testid=button-conclude-1]');
  check('"the cold shrinks the mercury" is wrong and explained', (await feedback(page)).includes('milimetre'));
  await page.click('[data-testid=button-conclude-0]');
  c = await card(page);
  check('the card "Yükseklik", 2/4', c.id === 'yukseklik' && c.text.includes('Ağrı Dağı') && c.text.includes('yeni kart 2/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('two cards saved, the mission not finished yet, same key and shape', !!saved.archive['acik-hava'] && !!saved.archive.yukseklik && !saved.missions['9-fizik/acik-hava-basinci'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- leaving halfway and coming back ----------
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the start screen counts 2/4 cards for mission 4', (await text(page, `${M4} [data-testid=intro-archive] summary`)).includes('2/4'));
  await startM4(page);
  s = await lab(page);
  check('starting again goes on at Deney 3/4 "Su ile hava"', s.phase === 'predict' && s.air === 'karsilastir' && (await text(page, '[data-testid=lab-count]')).includes('Deney 3/4') && (await text(page, '[data-testid=lab-task]')) === 'Su ile hava');

  // ---------- 3. water and air ----------
  check('the board asks whether d is the same everywhere', (await board(page)) === 'Su ve hava|P = h · d · g|d her yerde aynı mı?');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('water +100.000 Pa for each 10 m; air −11.500 Pa near the ground, −7.600 Pa higher up', JSON.stringify(await results(page)) === '["+100.000 Pa","+100.000 Pa","−11.500 Pa","−7.600 Pa"]', JSON.stringify(await results(page)));
  check('the notebook also gives cmHg for the air', (await cells(page, 'hava1')) === 'Hava|0 → 1.000 m yükseklik|−11.500 Pa8,6 cmHg');
  await page.click('[data-testid=button-conclude-0]');
  check('"air is as dense everywhere as water" is wrong: the numbers are quoted', (await feedback(page)).includes('11.500 Pa') && (await feedback(page)).includes('7.600 Pa'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Havanın yoğunluğu", 3/4', c.id === 'hava-yogunlugu' && c.text.includes('yeni kart 3/4'), JSON.stringify(c.id));

  // ---------- 4. the wind ----------
  await page.waitForFunction(() => document.querySelector('[data-testid=lab-screen]')?.dataset.air === 'oda', null, { timeout: 10000 }).catch(() => null);
  check('Deney 4/4 "Rüzgâr": the board 1 hPa = 100 Pa', (await text(page, '[data-testid=lab-count]')).includes('Deney 4/4') && (await board(page)) === 'Rüzgâr|1 hPa = 100 Pa|A odası · B odası');
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('the air goes A → B, not at all, B → A', JSON.stringify(await results(page)) === '["A → B","Akmıyor","B → A"]' && (await cells(page, 'esit')) === '2. düzenek|1.000 hPa|1.000 hPa|Akmıyor');
  check('the hPa note', (await text(page, '[data-testid=lab-model-note]')).includes('1 hPa = 100 Pa'));
  await page.click('[data-testid=button-conclude-2]');
  check('"the paddle wheel makes the wind" is wrong: it did not turn with equal pressures', (await feedback(page)).includes('eşitken'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Rüzgâr", 4/4', c.id === 'ruzgar' && c.text.includes('yenilenebilir') && c.text.includes('yeni kart 4/4'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: the summary with everyday examples, FİZ.9.3.4, the next mission', done.includes('vantuz') && done.includes('Pipetle') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.4') && done.includes('Kaldırma kuvveti'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['acik-hava', 'yukseklik', 'hava-yogunlugu', 'ruzgar'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/acik-hava-basinci'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free measuring: all 15 set-ups', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 15);
  await page.click('[data-testid=button-setup-dag-uc]');
  check('choosing a set-up puts its experiment on the bench', (await lab(page)).air === 'dag');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement: 3.000 m, 52,6 cmHg', (await text(page, '[data-testid=notebook-dag-uc]')).includes('52,6 cmHg'));
  await page.click('[data-testid=button-setup-oda-ba]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('another experiment in free measuring: the notebook shows its own columns', (await lab(page)).air === 'oda' && (await text(page, '[data-testid=lab-notebook] thead')).includes('Hava akışı') && (await text(page, '[data-testid=notebook-oda-ba]')).includes('B → A'));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "4 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('4 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 4 "Tamamlandı", 4/4; mission 3 still new', (await text(page, `${M4} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M4} [data-testid=intro-archive] summary`)).includes('4/4') && (await text(page, '[data-testid=mission-baraj-ve-su-kulesi] [data-testid=mission-status]')) !== 'Tamamlandı');
  // mission 3 still lets the student pick the station
  await page.click('[data-testid=mission-baraj-ve-su-kulesi] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  check('mission 3 still opens with its station picker', (await lab(page)).phase === 'pick' && (await page.locator('[data-testid^=button-station-]').count()) === 4);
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
    await pg.locator(`${M4} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M4} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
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
    check(`${name}: a measurement is written by tapping`, JSON.stringify(await results(pg)) === '["76 cm"]');
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
