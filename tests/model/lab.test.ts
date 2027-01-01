import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areaParts,
  BATMAYAN_EXPERIMENTS,
  FACES,
  forceOf,
  FREE_ROWS,
  LAB_NOTES,
  labPhase,
  pa,
  pressureOf,
  sinkOf,
  sinkText,
  type Setup,
} from '../../src/game/lab';
import { BATMAYAN, CARDS, MISSIONS } from '../../src/game/mission';

const blok = (face: 'genis' | 'yan' | 'dar', extra: 0 | 1 | 2 = 0): Setup => ({ object: 'blok', face, extra });

test('Batmayan Ayakkabı: the first mission of the 9th grade Physics laboratory, FİZ.9.3.1, four experiments', () => {
  assert.deepEqual(MISSIONS.filter((m) => m.world === '9-fizik').map((m) => m.id), ['batmayan-ayakkabi', 'derinlik', 'baraj-ve-su-kulesi', 'acik-hava-basinci', 'kaldirma-kuvveti', 'arsimet-ilkesi', 'bernoulli-ilkesi']);
  assert.equal(BATMAYAN.world, '9-fizik');
  assert.equal(BATMAYAN.number, 1);
  assert.equal(BATMAYAN.scene, 'lab');
  assert.equal(BATMAYAN.outcome.code, 'FİZ.9.3.1');
  assert.deepEqual(BATMAYAN.steps.map((s) => s.card), ['yuzey-alani', 'kuvvet', 'basinc', 'keskin-uclar']);
  assert.deepEqual(BATMAYAN.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.equal(BATMAYAN_EXPERIMENTS.length, BATMAYAN.steps.length);
  assert.ok(BATMAYAN.summary.includes('P = F / A'));
  assert.ok(!JSON.stringify({ BATMAYAN, BATMAYAN_EXPERIMENTS, LAB_NOTES }).includes('onaylı'));
});

test('card texts are the ones the teacher approved with the plan (27 Dec 2026)', () => {
  assert.equal(CARDS['yuzey-alani'].text, 'Kuvvet aynı kalırsa yüzey alanı büyüdükçe basınç azalır. Kar ayakkabıları ve paletli araçlar bu yüzden daha az batar.');
  assert.equal(CARDS.kuvvet.text, 'Yüzey alanı aynı kalırsa kuvvet arttıkça basınç artar. Aynı yüzeyde iki kat ağırlık, iki kat basınç demektir.');
  assert.equal(CARDS.basinc.text, 'Basınç, bir yüzeye dik etki eden kuvvetin o yüzeyin alanına bölümüdür: P = F / A. Birimi pascaldır (1 Pa = 1 N/m²).');
  assert.equal(CARDS['keskin-uclar'].text, 'İğnenin ucu ve bıçağın ağzı çok küçük bir alana sahiptir. Az bir kuvvetle bile büyük basınç oluşur; bu yüzden kolay batar ve keserler.');
});

test('the block: 20 × 10 × 5 cm, 2 kg = 20 N; every extra weight 20 N; the faces 200, 100 and 50 cm²', () => {
  assert.deepEqual(Object.values(FACES).map((f) => f.area), [200, 100, 50]);
  for (const f of Object.values(FACES)) {
    const [w, , d] = f.size;
    assert.equal(w * d, f.area, `${f.name}: width × depth = area`);
    assert.deepEqual([...f.size].sort((a, b) => a - b), [5, 10, 20]);
  }
  assert.equal(forceOf(blok('genis')), 20);
  assert.equal(forceOf(blok('genis', 2)), 60);
  assert.equal(forceOf({ object: 'civi' }), 2);
});

test('P = F / A in pascal is right (cm² turned into m²)', () => {
  assert.equal(pressureOf(blok('genis')), 1000); // 20 N / 0,02 m²
  assert.equal(pressureOf(blok('yan')), 2000);
  assert.equal(pressureOf(blok('dar')), 4000);
  assert.equal(pressureOf(blok('genis', 1)), 2000);
  assert.equal(pressureOf(blok('genis', 2)), 3000);
  assert.equal(pressureOf({ object: 'civi' }), 2000000); // 2 N / 0,000001 m²
  assert.equal(pa(2000000), '2.000.000 Pa');
  assert.deepEqual(areaParts(blok('genis')), ['200 cm²', '0,02 m²']);
  assert.deepEqual(areaParts({ object: 'civi' }), ['0,01 cm²', '0,000001 m²']);
});

test('the sand model: 3 mm for every 1000 Pa; the nail goes in as far as its length', () => {
  assert.deepEqual([blok('genis'), blok('yan'), blok('dar')].map(sinkOf), [3, 6, 12]);
  assert.deepEqual([blok('genis', 0), blok('genis', 1), blok('genis', 2)].map(sinkOf), [3, 6, 9]);
  assert.equal(sinkOf({ object: 'civi' }), 50);
  assert.equal(sinkText({ object: 'civi' }), '50 mm (tamamen battı)');
  assert.equal(sinkText(blok('dar')), '12 mm');
  assert.ok(LAB_NOTES.model.includes('model'));
});

test('every experiment: three predictions, one right conclusion, the wrong ones explain why', () => {
  for (const e of BATMAYAN_EXPERIMENTS) {
    assert.equal(e.predictions.length, 3, e.question);
    assert.ok(e.right >= 0 && e.right < 3);
    assert.equal(e.conclusions.length, 3);
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1, e.question);
    for (const c of e.conclusions.filter((x) => !x.ok)) assert.ok(c.why && c.why.length > 30, c.text);
    assert.ok(e.rows.length >= 2);
    assert.equal(new Set(e.rows.map((r) => r.id)).size, e.rows.length);
  }
  // the right conclusion is not always in the same place
  assert.ok(new Set(BATMAYAN_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok))).size > 1);
});

test('the measurements agree with the prediction marked right and with the wrong conclusions' + "' explanations", () => {
  const [e1, e2, e3, e4] = BATMAYAN_EXPERIMENTS;
  const sinks = (e: typeof e1) => e.rows.map((r) => sinkOf(r.setup));
  // 1: same force, smaller area → deeper; the deepest is the narrow face
  assert.deepEqual(e1.rows.map((r) => forceOf(r.setup)), [20, 20, 20]);
  assert.equal(e1.predictions[e1.right], 'En dar yüzüyle');
  assert.equal(Math.max(...sinks(e1)), sinkOf(blok('dar')));
  // 2: same area, more force → deeper, twice the force twice the depth
  assert.deepEqual(e2.rows.map((r) => r.setup.object === 'blok' && FACES[r.setup.face].area), [200, 200, 200]);
  assert.equal(e2.predictions[e2.right], 'Daha çok batar');
  assert.deepEqual(sinks(e2), [3, 6, 9]);
  // 3: A is three times heavier, B sinks deeper; F × A would say the opposite
  const [a, b] = e3.rows.map((r) => r.setup);
  assert.equal(forceOf(a), 3 * forceOf(b));
  assert.ok(sinkOf(b) > sinkOf(a));
  assert.ok(e3.predictions[e3.right].startsWith('B'));
  assert.ok(e3.conclusions.find((c) => c.ok)!.text.includes('P = F / A'));
  // 4: the nail is 30 times lighter and goes in deeper
  const [blk, nail] = e4.rows.map((r) => r.setup);
  assert.equal(forceOf(blk) / forceOf(nail), 30);
  assert.ok(sinkOf(nail) > sinkOf(blk));
  assert.ok(e4.predictions[e4.right].startsWith('Çivi'));
  assert.ok(e4.showPressure && !e1.showPressure && !e2.showPressure && !e3.showPressure);
});

test('the phases: predict → measure (every row) → conclude → solved', () => {
  const e = BATMAYAN_EXPERIMENTS[0];
  assert.equal(labPhase(e, null, [], false), 'predict');
  assert.equal(labPhase(e, 0, [], false), 'measure');
  assert.equal(labPhase(e, 0, ['genis', 'yan'], false), 'measure');
  assert.equal(labPhase(e, 0, ['genis', 'yan', 'dar'], false), 'conclude');
  assert.equal(labPhase(e, 0, ['genis', 'yan', 'dar'], true), 'solved');
  assert.equal(LAB_NOTES.left(1), 'Bir ölçüm kaldı. Öteki düzeneği seç.');
  assert.equal(LAB_NOTES.left(2), '2 ölçüm kaldı. Sıradaki düzeneği seç.');
});

test('free measuring after the mission: every face with 0, 1 and 2 weights and the nail', () => {
  assert.equal(FREE_ROWS.length, 10);
  assert.equal(new Set(FREE_ROWS.map((r) => r.id)).size, 10);
  assert.ok(FREE_ROWS.some((r) => r.setup.object === 'civi'));
});
