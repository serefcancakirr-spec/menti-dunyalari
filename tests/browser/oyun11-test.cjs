// Oyun Aşaması 11: mission 3 of the 9th grade Physics laboratory, "Baraj ve Su Kulesi" (FİZ.9.3.3), played from start
// to end. The student picks the order of the four stations (teacher's choice A); each goes "Tahmin et → Ölç → Sonuç" and
// the conclusion is choosing the right piece of information. Checks the station picker, going back before predicting,
// the numbers in the notebook, the boards, wrong information explained, the cards, leaving halfway and going on with the
// stations left, the end of the mission, free measuring, saved progress (same key and shape), missions 1 and 2 untouched,
// the layout on phones and a tablet, and no errors.
// Usage: node tests/browser/oyun11-test.cjs <url>
const { launch, check, summary } = require('./launch.cjs');
const URL = process.argv[2] || 'http://127.0.0.1:4190/';
const WORLD = URL + '?dunya=9-fizik';
const KEY = 'menti-dunyalari:progress:v1';
const M3 = '[data-testid=mission-baraj-ve-su-kulesi]';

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
const startM3 = async (page) => {
  await page.click(`${M3} [data-testid=button-start]`);
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
};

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
  check('grade 9: Physics "Akışkanlar" has three missions; the note names stage 11 and the new mission', (await text(page, '[data-testid=world-9-fizik]')).includes('3 görev · 0 tamamlandı') && (await text(page, '[data-testid=hub-note]')).includes('Oyun Aşaması 11') && (await text(page, '[data-testid=hub-note]')).includes('Baraj ve Su Kulesi'));
  await page.goto(WORLD);
  const m3 = await text(page, M3);
  check('mission 3 "Baraj ve Su Kulesi: Sıvı basıncı günlük hayatta nasıl işimize yarar?", new, FİZ.9.3.3', m3.includes('Görev 3') && m3.includes('Baraj ve Su Kulesi: Sıvı basıncı günlük hayatta nasıl işimize yarar?') && m3.includes('Yeni görev') && (await text(page, `${M3} [data-testid=mission-outcome]`)) === 'Öğrenme çıktısı: FİZ.9.3.3');
  check('three start buttons; the archive of mission 3 has four places', (await page.locator('[data-testid=button-start]').count()) === 3 && (await text(page, `${M3} [data-testid=intro-archive] summary`)).includes('0/4'));
  check('the help text names the four stations', (await text(page, '.title-help')).includes('Oyun Aşaması 11') && (await text(page, '.title-help')).includes('hidrolik kaldıraç'));
  check('nothing written by a visit', (await page.evaluate(() => localStorage.length)) === 0);

  // ---------- the station picker ----------
  await startM3(page);
  let s = await lab(page);
  check('the laboratory opens with the station picker: 0/4, four stations, nothing on the bench but their small models', s.phase === 'pick' && !s.station && (await text(page, '[data-testid=lab-count]')).includes('0/4 istasyon tamam') && (await text(page, '[data-testid=lab-task]')) === 'Bir istasyon seç' && (await page.locator('[data-testid^=button-station-]').count()) === 4);
  check('each station asks its question; Menti asks which one you are curious about', (await text(page, '[data-testid=button-station-kule]')).includes('Su depoları neden yükseğe kurulur?') && (await text(page, '[data-testid=lab-note]')).includes('merak'));
  check('the picker board: "Günlük hayatta sıvı basıncı"; no notebook yet', (await board(page)) === 'Günlük hayatta|sıvı basıncı|Kule · Baraj · Kriko · Çaydanlık' && !(await has(page, '[data-testid=lab-notebook]')));

  // the student may change their mind before predicting
  await page.click('[data-testid=button-station-bilesik]');
  s = await lab(page);
  check('a station opens at "Tahmin et", with its own board', s.phase === 'predict' && s.station === 'bilesik' && (await text(page, '[data-testid=lab-task]')) === 'Bileşik kaplar' && (await board(page)).startsWith('Bileşik kaplar|h = ?'));
  await page.click('[data-testid=button-station-back]');
  check('"Başka istasyon seç" goes back to the picker', (await lab(page)).phase === 'pick');

  // ---------- 1st pick: the hydraulic lift ----------
  await page.click('[data-testid=button-station-hidrolik]');
  check('hydraulic lift: board P = F / A', (await board(page)).startsWith('Hidrolik kaldıraç|P = F / A'));
  await page.click('[data-testid=button-predict-1]');
  check('after predicting there is no way back to the picker', !(await has(page, '[data-testid=button-station-back]')));
  await page.click('[data-testid=button-measure]');
  check('while measuring, Menti watches', (await lab(page)).mood === 'watch');
  await idle(page);
  await measureAll(page);
  check('10, 30 and 50 N on the other piston', JSON.stringify(await results(page)) === '["10 N","30 N","50 N"]', JSON.stringify(await results(page)));
  const p10 = await cells(page, 'p10');
  check('the notebook: 10 cm², 50.000 Pa, 50 N, 1,2 cm; the lift note', p10 === '10 cm²|50.000 Pa|50 N|1,2 cm' && (await text(page, '[data-testid=lab-model-note]')).includes('sürtünme'), p10);
  check('the wrong prediction ("Değişmez") is told', (await text(page, '[data-testid=lab-predicted]')).includes('ölçüm farklı çıktı'));
  check('the conclusion asks which piece of information is right', (await text(page, '.lab-conclude .lab-question')).includes('üç bilgi'));
  await page.click('[data-testid=button-conclude-1]');
  check('"for free" is wrong: the big piston rose only 1,2 cm', (await text(page, '[data-testid=lab-feedback]')).includes('1,2 cm') && (await savedJson(page)) === null);
  await page.click('[data-testid=button-conclude-0]');
  check('the right information: Menti cheers', (await lab(page)).mood === 'happy');
  let c = await card(page);
  check('the card "Hidrolik sistem", 1/4', c.id === 'hidrolik' && c.text.includes('aynen iletilir') && c.text.includes('yeni kart 1/4'), JSON.stringify(c.id));

  // ---------- back at the picker ----------
  s = await lab(page);
  check('back at the picker: 1/4, the lift is ticked and cannot be picked again', s.phase === 'pick' && (await text(page, '[data-testid=lab-count]')).includes('1/4 istasyon tamam') && (await page.isDisabled('[data-testid=button-station-hidrolik]')) && (await text(page, '[data-testid=button-station-hidrolik]')).includes('İncelendi'));

  // ---------- 2nd pick: the water tower ----------
  await page.click('[data-testid=button-station-kule]');
  check('water tower: board P = h · d · g', (await board(page)).startsWith('Su kulesi|P = h · d · g'));
  await page.click('[data-testid=button-predict-0]');
  await measureAll(page);
  check('A 5.000, B 5.000, C 2.000 Pa', JSON.stringify(await results(page)) === '["5.000 Pa","5.000 Pa","2.000 Pa"]');
  const cc = await cells(page, 'c');
  check('the notebook: C evi, tap 40 cm (near), 20 cm (0,2 m) under the water, 2.000 Pa', cc === 'C evi|40 cmkuleye yakın|20 cm0,2 m|2.000 Pa', cc);
  await page.click('[data-testid=button-conclude-0]');
  check('"nearer is stronger" is wrong: A and B both 5.000 Pa', (await text(page, '[data-testid=lab-feedback]')).includes('5.000 Pa'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Su kulesi", 2/4', c.id === 'su-kulesi' && c.text.includes('yeni kart 2/4'), JSON.stringify(c.id));
  let saved = await savedJson(page);
  check('two cards saved, the mission not finished yet, same key and shape', !!saved.archive.hidrolik && !!saved.archive['su-kulesi'] && !saved.missions['9-fizik/baraj-ve-su-kulesi'] && JSON.stringify(Object.keys(saved).sort()) === '["archive","missions","version"]');

  // ---------- leaving halfway and coming back ----------
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  check('the start screen counts 2/4 cards for mission 3', (await text(page, `${M3} [data-testid=intro-archive] summary`)).includes('2/4'));
  await startM3(page);
  s = await lab(page);
  check('starting again goes on with the two stations left', s.phase === 'pick' && (await text(page, '[data-testid=lab-count]')).includes('2/4 istasyon tamam') && (await page.isDisabled('[data-testid=button-station-kule]')) && (await page.isDisabled('[data-testid=button-station-hidrolik]')) && !(await page.isDisabled('[data-testid=button-station-baraj]')));

  // ---------- 3rd pick: the dam ----------
  await page.click('[data-testid=button-station-baraj]');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('the dam: 1.000 Pa at 10 cm, 4.000 Pa at the bottom of both lakes', JSON.stringify(await results(page)) === '["1.000 Pa","4.000 Pa","4.000 Pa"]' && (await cells(page, 'dar-40')) === 'Duvarın dibi|Dar göl|40 cm0,4 m|4.000 Pa');
  await page.click('[data-testid=button-conclude-1]');
  check('"a bigger lake presses more" is wrong and explained', (await text(page, '[data-testid=lab-feedback]')).includes('Gölün büyüklüğü değil'));
  await page.click('[data-testid=button-conclude-2]');
  c = await card(page);
  check('the card "Baraj", 3/4', c.id === 'baraj' && c.text.includes('yeni kart 3/4'), JSON.stringify(c.id));

  // ---------- 4th pick: connected vessels ----------
  await page.click('[data-testid=button-station-bilesik]');
  await page.click('[data-testid=button-predict-1]');
  await measureAll(page);
  check('the same 15 cm in every arm of the three vessels', JSON.stringify(await results(page)) === '["15 cm · 15 cm","15 cm · 15 cm","15 cm · 15 cm · 15 cm"]' && (await text(page, '[data-testid=lab-predicted]')).includes('uyuştu ✓') && (await text(page, '[data-testid=lab-model-note]')).includes('cetvel'));
  await page.click('[data-testid=button-conclude-1]');
  c = await card(page);
  check('the card "Bileşik kaplar", 4/4', c.id === 'bilesik-kaplar' && c.text.includes('yeni kart 4/4'), JSON.stringify(c.id));

  // ---------- the end of the mission ----------
  await page.waitForSelector('[data-testid=mission-done]', { timeout: 10000 }).catch(() => null);
  const done = (await has(page, '[data-testid=mission-done]')) ? await text(page, '[data-testid=mission-done]') : '';
  check('mission finished: the summary, FİZ.9.3.3, the next mission', done.includes('Bileşik kaplarda su her kolda aynı yüksekliğe çıkar') && (await text(page, '[data-testid=done-outcome]')).includes('FİZ.9.3.3') && done.includes('Açık hava basıncı'));
  saved = await savedJson(page);
  check('all four cards and the finished mission are saved', ['su-kulesi', 'baraj', 'hidrolik', 'bilesik-kaplar'].every((k) => !!saved.archive[k]) && !!saved.missions['9-fizik/baraj-ve-su-kulesi'] && saved.version === 1);
  await page.click('[data-testid=button-done-continue]');
  s = await lab(page);
  check('free measuring: all 12 set-ups', s.phase === 'free' && (await page.locator('[data-testid^=button-setup-]').count()) === 12);
  await page.click('[data-testid=button-setup-hidrolik-p6]');
  check('choosing a set-up puts its station on the bench', (await lab(page)).station === 'hidrolik');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('a free measurement: the 6 cm² piston, 30 N', (await text(page, '[data-testid=notebook-hidrolik-p6]')).includes('30 N'));
  await page.click('[data-testid=button-setup-kule-b]');
  await page.click('[data-testid=button-measure]');
  await idle(page);
  check('another station in free measuring: the notebook shows its own columns', (await lab(page)).station === 'kule' && (await text(page, '[data-testid=lab-notebook] thead')).includes('Yükseklik farkı') && (await text(page, '[data-testid=notebook-kule-b]')).includes('5.000 Pa'));

  await page.goto(URL + '?sinif=9');
  check('after a refresh: "3 görev · 1 tamamlandı"', (await text(page, '[data-testid=world-9-fizik]')).includes('3 görev · 1 tamamlandı'));
  await page.goto(WORLD);
  check('start screen: mission 3 "Tamamlandı", 4/4', (await text(page, `${M3} [data-testid=mission-status]`)) === 'Tamamlandı' && (await text(page, `${M3} [data-testid=intro-archive] summary`)).includes('4/4'));
  // replaying a finished mission starts with every station open again
  await startM3(page);
  check('replaying: every station can be picked again', (await lab(page)).phase === 'pick' && (await text(page, '[data-testid=lab-count]')).includes('0/4') && !(await page.isDisabled('[data-testid=button-station-kule]')));
  await page.click('[data-testid=button-pause]');
  await page.click('[data-testid=button-title]');
  // missions 1 and 2 still go in their fixed order
  await page.click('[data-testid=mission-derinlik] [data-testid=button-start]');
  await page.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
  s = await lab(page);
  check('mission 2 still opens at Deney 1/4 with its own board', s.phase === 'predict' && (await text(page, '[data-testid=lab-count]')).includes('Derinlik · Deney 1/4') && (await board(page)).startsWith('Sıvı basıncı|P = ?'));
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
    await pg.locator(`${M3} [data-testid=button-start]`).scrollIntoViewIfNeeded();
    await pg.tap(`${M3} [data-testid=button-start]`);
    await pg.waitForSelector('[data-testid=lab-canvas] canvas', { timeout: 30000 });
    const small = async () =>
      pg.evaluate(() => [...document.querySelectorAll('.lab-panel button')].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent));
    const pickSmall = await small();
    await pg.locator('[data-testid=button-station-kule]').scrollIntoViewIfNeeded();
    await pg.tap('[data-testid=button-station-kule]');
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
      };
    });
    check(`${name}: the bench and the panel are on screen`, box.view && box.panel, JSON.stringify(box));
    check(`${name}: every button (stations, set-ups) is big enough to tap`, pickSmall.length === 0 && (await small()).length === 0, pickSmall.join(', '));
    check(`${name}: the notebook fits, the page does not scroll sideways`, box.notebook && box.page);
    check(`${name}: a measurement is written by tapping`, JSON.stringify(await results(pg)) === '["5.000 Pa"]');
    check(`${name}: no errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await cx.close();
  }

  await browser.close();
  summary();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
