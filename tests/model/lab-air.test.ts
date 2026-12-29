import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { labPhase } from '../../src/game/lab';
import {
  AIR_COLUMNS,
  AIR_EXPERIMENTS,
  AIR_FREE_ROWS,
  AIR_NOTES,
  airCells,
  airResult,
  ATM,
  columnLength,
  flowOf,
  isaPressure,
  MERCURY_CM,
  mercuryAt,
  mercuryPressure,
  pressureChange,
  TORRICELLI_FORMULA,
  type AirSetup,
} from '../../src/game/lab-air';
import { ACIK_HAVA, BARAJ, CARDS, firstStep } from '../../src/game/mission';

test('Açık Hava Basıncı: mission 4 of the Physics laboratory, FİZ.9.3.4, four experiments in a fixed order', () => {
  assert.equal(ACIK_HAVA.world, '9-fizik');
  assert.equal(ACIK_HAVA.number, 4);
  assert.equal(ACIK_HAVA.scene, 'lab');
  assert.ok(!ACIK_HAVA.pick, 'the teacher chose a fixed order');
  assert.equal(ACIK_HAVA.outcome.code, 'FİZ.9.3.4');
  // the test runs from tests/out, the official list is in tests/data
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'fiz9-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  assert.equal(list.find((o) => o.code === 'FİZ.9.3.4')!.cikti, ACIK_HAVA.outcome.text);
  assert.equal(ACIK_HAVA.question, 'Havanın ağırlığı bize basınç yapar mı?');
  assert.deepEqual(ACIK_HAVA.steps.map((s) => s.card), ['acik-hava', 'yukseklik', 'hava-yogunlugu', 'ruzgar']);
  assert.deepEqual(ACIK_HAVA.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.deepEqual(ACIK_HAVA.steps.map((s) => s.task), ['Torricelli deneyi', 'Yükseğe çık', 'Su ile hava', 'Rüzgâr']);
  assert.equal(BARAJ.next, 'Sıradaki görev: Açık Hava Basıncı');
  assert.equal(ACIK_HAVA.next, 'Sıradaki görev yakında: Kaldırma kuvveti');
  for (const w of ['pipet', 'vantuz', 'kulak']) assert.ok(ACIK_HAVA.summary.toLocaleLowerCase('tr').includes(w), w);
  assert.ok(!JSON.stringify(ACIK_HAVA).includes('MEB onaylı'));
});

test('the four cards carry the texts the teacher approved', () => {
  assert.equal(CARDS['acik-hava'].name, 'Açık hava basıncı');
  assert.ok(CARDS['acik-hava'].text.startsWith('Hava da bir akışkandır ve ağırlığı vardır'));
  assert.ok(CARDS['acik-hava'].text.includes('76 cm') && CARDS['acik-hava'].text.includes("101.300 Pa'dır"));
  assert.equal(CARDS.yukseklik.name, 'Yükseklik');
  assert.ok(CARDS.yukseklik.text.includes("2.000 m'de yaklaşık 60 cmHg") && CARDS.yukseklik.text.includes('yaklaşık 40 cmHg'));
  assert.equal(CARDS['hava-yogunlugu'].name, 'Havanın yoğunluğu');
  assert.ok(CARDS['hava-yogunlugu'].text.includes('yere yakın yerlerde daha hızlı azalır'));
  assert.equal(CARDS.ruzgar.name, 'Rüzgâr');
  assert.ok(CARDS.ruzgar.text.includes('atmosfer basıncı') && CARDS.ruzgar.text.includes('yenilenebilir'));
});

test('Torricelli: the column is 76 cm upright in every tube; longer along a tilted tube; P = h · d · g', () => {
  assert.equal(columnLength('dik'), 76);
  assert.equal(columnLength('kalin'), 76);
  assert.equal(columnLength('egik'), 87.8); // 76 / cos 30°
  assert.equal(mercuryPressure(), 103360); // 0,76 · 13.600 · 10
  assert.equal(TORRICELLI_FORMULA, 'P = h · d · g = 0,76 m · 13.600 kg/m³ · 10 N/kg = 103.360 Pa');
  assert.ok(AIR_NOTES.atm.includes('101.300 Pa') && AIR_NOTES.atm.includes('1 atm'));
  // with g = 9,8 the column gives 1 atm (within 0,1 %)
  assert.ok(Math.abs(0.76 * 13595 * 9.80665 - ATM) / ATM < 0.001);
  assert.ok(AIR_NOTES.mercury.includes('zehirlidir'));
  const e = AIR_EXPERIMENTS[0];
  assert.deepEqual(e.rows.map((r) => airResult(r.setup)), ['76 cm', '76 cm', '76 cm']);
  assert.deepEqual(airCells(e.rows[1].setup), [['87,8 cm', '30° eğik'], ['76 cm']]);
});

test('the mountain: values of the International Standard Atmosphere, never made up', () => {
  assert.equal(isaPressure(0), ATM);
  // the standard table: 1.000 m 89.875 Pa, 2.000 m 79.495 Pa, 5.000 m 54.020 Pa (±10 Pa)
  for (const [m, p] of [[1000, 89875], [2000, 79495], [3000, 70109], [5000, 54020]])
    assert.ok(Math.abs(isaPressure(m) - p) < 10, `${m} m`);
  assert.equal(mercuryAt(0), MERCURY_CM);
  assert.deepEqual(AIR_EXPERIMENTS[1].rows.map((r) => airResult(r.setup)), ['76,0 cmHg', '59,6 cmHg', '39,8 cmHg']);
  // the card's rounded values
  assert.equal(Math.round(mercuryAt(2000)), 60);
  assert.equal(Math.round(mercuryAt(5137)), 40);
  assert.deepEqual(airCells(AIR_EXPERIMENTS[1].rows[2].setup), [['5.137 m'], ['39,8 cmHg'], ['53.000 Pa']]);
  assert.ok(AIR_NOTES.isa.includes('standart atmosfer'));
});

test('water and air: water adds the same for every 10 m, air loses less higher up', () => {
  const rows = AIR_EXPERIMENTS[2].rows;
  const d = rows.map((r) => pressureChange(r.setup as Extract<AirSetup, { kind: 'karsilastir' }>));
  assert.deepEqual(d, [100000, 100000, -11500, -7600]);
  assert.deepEqual(rows.map((r) => airResult(r.setup)), ['+100.000 Pa', '+100.000 Pa', '−11.500 Pa', '−7.600 Pa']);
  assert.deepEqual(airCells(rows[2].setup), [['0 → 1.000 m yükseklik'], ['−11.500 Pa', '8,6 cmHg']]);
  // the wrong conclusions quote the measured numbers
  assert.ok(AIR_EXPERIMENTS[2].conclusions[0].why!.includes('11.500 Pa') && AIR_EXPERIMENTS[2].conclusions[0].why!.includes('7.600 Pa'));
});

test('wind: the air goes from high to low pressure, not at all when they are equal', () => {
  const rows = AIR_EXPERIMENTS[3].rows;
  assert.deepEqual(rows.map((r) => flowOf(r.setup as Extract<AirSetup, { kind: 'oda' }>)), [1, 0, -1]);
  assert.deepEqual(rows.map((r) => airResult(r.setup)), ['A → B', 'Akmıyor', 'B → A']);
  assert.ok(AIR_NOTES.hpa.includes('1 hPa = 100 Pa'));
});

test('each experiment: one right prediction, one right conclusion, every wrong one explained', () => {
  assert.equal(AIR_EXPERIMENTS.length, ACIK_HAVA.steps.length);
  assert.deepEqual(AIR_EXPERIMENTS.map((e) => e.right), [2, 1, 1, 0]);
  assert.deepEqual(AIR_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok)), [1, 0, 2, 1]);
  for (const e of AIR_EXPERIMENTS) {
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1);
    for (const c of e.conclusions) if (!c.ok) assert.ok(c.why && c.why.length > 20);
    assert.equal(e.predictions.length, 3);
    assert.ok(new Set(e.rows.map((r) => r.id)).size === e.rows.length);
    assert.equal(new Set(e.rows.map((r) => r.setup.kind)).size, 1, 'one kind of set-up per experiment');
    assert.equal(AIR_COLUMNS[e.rows[0].setup.kind].length, airCells(e.rows[0].setup).length + 1);
    assert.equal(labPhase(e, null, [], false), 'predict');
    assert.equal(labPhase(e, 0, e.rows.map((r) => r.id), false), 'conclude');
  }
});

test('free measuring: 15 set-ups with their own ids; finding the cards moves the first step', () => {
  assert.equal(AIR_FREE_ROWS.length, 15);
  assert.equal(new Set(AIR_FREE_ROWS.map((r) => r.id)).size, 15);
  assert.ok(AIR_FREE_ROWS.some((r) => r.id === 'dag-bin') && AIR_FREE_ROWS.some((r) => r.id === 'dag-uc'));
  assert.ok(AIR_FREE_ROWS.some((r) => r.id === 'oda-esit'));
  assert.equal(firstStep(ACIK_HAVA, () => false), 0);
  assert.equal(firstStep(ACIK_HAVA, (id) => id === 'acik-hava' || id === 'yukseklik'), 2);
});
