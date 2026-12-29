import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { labPhase } from '../../src/game/lab';
import {
  CONNECTED,
  CONNECTED_LEVEL,
  DAILY_COLUMNS,
  DAILY_EXPERIMENTS,
  DAILY_FREE_ROWS,
  DAILY_NOTES,
  dailyCells,
  dailyPressure,
  dailyResult,
  heightDiff,
  HOUSES,
  liftForce,
  liftPressure,
  liftRise,
  PUSH,
  PUSH_CM,
  SMALL_AREA,
  STATION_IDS,
  STATIONS,
  TANK_LEVEL,
} from '../../src/game/lab-daily';
import { BARAJ, CARDS, DERINLIK, firstStep } from '../../src/game/mission';

test('Baraj ve Su Kulesi: mission 3 of the Physics laboratory, FİZ.9.3.3, four stations the student picks', () => {
  assert.equal(BARAJ.world, '9-fizik');
  assert.equal(BARAJ.number, 3);
  assert.equal(BARAJ.scene, 'lab');
  assert.equal(BARAJ.pick, true);
  assert.equal(BARAJ.outcome.code, 'FİZ.9.3.3');
  // the test runs from tests/out, the official list is in tests/data
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'fiz9-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  assert.equal(list.find((o) => o.code === 'FİZ.9.3.3')!.cikti, BARAJ.outcome.text);
  assert.equal(BARAJ.question, 'Sıvı basıncı günlük hayatta nasıl işimize yarar?');
  assert.deepEqual(BARAJ.steps.map((s) => s.card), ['su-kulesi', 'baraj', 'hidrolik', 'bilesik-kaplar']);
  assert.deepEqual(BARAJ.steps.map((s) => s.task), STATION_IDS.map((id) => STATIONS[id].name));
  assert.equal(DAILY_EXPERIMENTS.length, BARAJ.steps.length);
  assert.equal(DERINLIK.next, 'Sıradaki görev: Baraj ve Su Kulesi');
  assert.ok(!DERINLIK.pick);
  assert.ok(!JSON.stringify({ BARAJ, DAILY_EXPERIMENTS, DAILY_NOTES, STATIONS }).includes('onaylı'));
});

test('card texts are the ones the teacher approved with the plan (28 Dec 2026)', () => {
  assert.equal(CARDS['su-kulesi'].text, 'Musluktaki su basıncı, depodaki su yüzeyi ile musluk arasındaki yükseklik farkına bağlıdır. Bu yüzden su depoları yükseğe kurulur. Çok yüksek katlara su çıkarmak için ayrıca pompa (hidrofor) gerekebilir.');
  assert.equal(CARDS.baraj.text, 'Su, baraj duvarına da basınç yapar ve bu basınç derine indikçe artar. Bu yüzden baraj duvarları altta daha kalın yapılır. Duvara yapılan basınç gölün büyüklüğüne değil suyun derinliğine bağlıdır.');
  assert.equal(CARDS.hidrolik.text, 'Kapalı bir kaptaki sıvıya uygulanan basınç sıvının her yerine aynen iletilir. Büyük pistonun alanı kaç katsa kuvvet o kadar kat büyür, ama büyük piston o kadar kat az yol alır. Hidrolik kriko, araç frenleri ve berber koltuğu böyle çalışır.');
  assert.equal(CARDS['bilesik-kaplar'].text, 'Altları birbirine bağlı kaplarda durgun su, kapların şekli ne olursa olsun her kolda aynı yüksekliğe çıkar. Çaydanlığın emziği, inşaatta kullanılan hortum su terazisi ve şehirlerin su şebekesi bu sayede çalışır.');
});

test('the water tower: the pressure at a tap is h · d · g with h = the height under the tank\'s water', () => {
  assert.equal(TANK_LEVEL, 60);
  assert.deepEqual((['a', 'b', 'c'] as const).map(heightDiff), [50, 50, 20]);
  const [a, b, c] = DAILY_EXPERIMENTS[0].rows.map((r) => dailyPressure(r.setup));
  assert.deepEqual([a, b, c], [5000, 5000, 2000]);
  // A and B are at the same height, B far from the tower: the distance does not change the pressure
  assert.ok(!HOUSES.a.far && HOUSES.b.far && HOUSES.a.tap === HOUSES.b.tap);
  assert.deepEqual(dailyCells(DAILY_EXPERIMENTS[0].rows[2].setup), [['40 cm', 'kuleye yakın'], ['20 cm', '0,2 m'], ['2.000 Pa']]);
});

test('the dam: deeper on the wall → more; the wide and the narrow lake the same at the same depth', () => {
  assert.deepEqual(DAILY_EXPERIMENTS[1].rows.map((r) => dailyPressure(r.setup)), [1000, 4000, 4000]);
  assert.deepEqual(DAILY_EXPERIMENTS[1].rows.map((r) => (r.setup as { lake: string }).lake), ['genis', 'genis', 'dar']);
});

test('the hydraulic lift: P = F / A everywhere in the liquid; F and the rise follow the big piston\'s area', () => {
  assert.equal(SMALL_AREA, 2);
  assert.equal(PUSH, 10);
  assert.equal(liftPressure(), 50000);
  assert.deepEqual([2, 6, 10].map(liftForce), [10, 30, 50]);
  assert.deepEqual([2, 6, 10].map(liftRise), [6, 2, 1.2]);
  // the liquid moved from the small syringe is the liquid the big one gets (it does not shrink)
  for (const big of [2, 6, 10]) assert.equal(Math.round(big * liftRise(big) * 100) / 100, SMALL_AREA * PUSH_CM);
  // the work is the same: F · way on both sides (nothing for free)
  for (const big of [2, 6, 10]) assert.equal(Math.round(liftForce(big) * liftRise(big)), PUSH * PUSH_CM);
  assert.deepEqual(DAILY_EXPERIMENTS[2].rows.map((r) => dailyResult(r.setup)), ['10 N', '30 N', '50 N']);
  assert.deepEqual(DAILY_EXPERIMENTS[2].rows.map((r) => dailyPressure(r.setup)), [50000, 50000, 50000]);
});

test('connected vessels: the same height in every arm, measured with the ruler', () => {
  for (const r of DAILY_EXPERIMENTS[3].rows) {
    const s = r.setup as { station: 'bilesik'; set: keyof typeof CONNECTED };
    assert.equal(dailyPressure(s), null);
    assert.equal(dailyResult(s), CONNECTED[s.set].arms.map(() => `${CONNECTED_LEVEL} cm`).join(' · '));
  }
  assert.deepEqual(dailyCells({ station: 'bilesik', set: 'caydanlik' }), [['Gövde 15 cm · Emzik 15 cm']]);
});

test('every station: three predictions, one right piece of information, the wrong ones explain why with the measurements', () => {
  for (const [i, e] of DAILY_EXPERIMENTS.entries()) {
    assert.equal(e.predictions.length, 3, e.question);
    assert.equal(e.conclusions.length, 3);
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1, e.question);
    for (const c of e.conclusions.filter((x) => !x.ok)) assert.ok(c.why && c.why.length > 30, c.text);
    assert.equal(e.rows.length, 3);
    assert.equal(new Set(e.rows.map((r) => r.id)).size, 3);
    assert.ok(e.rows.every((r) => r.setup.station === STATION_IDS[i]));
    assert.equal(DAILY_COLUMNS[STATION_IDS[i]].length, dailyCells(e.rows[0].setup).length + 1);
    assert.ok(e.conclude.includes('bilgi'));
  }
  assert.deepEqual(DAILY_EXPERIMENTS.map((e) => e.predictions[e.right]), [
    'Alçaktaki evlerde (A ve B); uzaklık fark etmez',
    'Duvarın dibinde',
    'Artar',
    'Her kolda aynı yüksekliğe çıkar',
  ]);
  assert.ok(new Set(DAILY_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok))).size > 1);
  assert.equal(labPhase(DAILY_EXPERIMENTS[0], null, [], false), 'predict');
  assert.equal(labPhase(DAILY_EXPERIMENTS[0], 1, ['a', 'b', 'c'], false), 'conclude');
});

test('free measuring: all twelve set-ups, named with their station', () => {
  assert.equal(DAILY_FREE_ROWS.length, 12);
  assert.equal(new Set(DAILY_FREE_ROWS.map((r) => r.id)).size, 12);
  assert.ok(DAILY_FREE_ROWS.every((r) => r.id.startsWith(`${r.setup.station}-`) && r.label.startsWith(STATIONS[r.setup.station].name)));
});

test('firstStep is unchanged for a mission with stations (App keeps the finished stations itself)', () => {
  assert.equal(firstStep(BARAJ, () => false), 0);
});
