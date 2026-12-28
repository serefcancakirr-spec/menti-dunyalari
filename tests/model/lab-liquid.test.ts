import test from 'node:test';
import assert from 'node:assert/strict';
import { labPhase } from '../../src/game/lab';
import {
  densityText,
  depthParts,
  DERINLIK_EXPERIMENTS,
  formulaText,
  LIQUID_FREE_ROWS,
  LIQUID_NOTES,
  LIQUIDS,
  liquidPressure,
  VESSEL_HEIGHT,
  type LiquidSetup,
} from '../../src/game/lab-liquid';
import { CARDS, DERINLIK } from '../../src/game/mission';

test('Derinlik: mission 2 of the 9th grade Physics laboratory, FİZ.9.3.2, four experiments', () => {
  assert.equal(DERINLIK.world, '9-fizik');
  assert.equal(DERINLIK.number, 2);
  assert.equal(DERINLIK.scene, 'lab');
  assert.equal(DERINLIK.outcome.code, 'FİZ.9.3.2');
  assert.equal(DERINLIK.question, 'Dalgıçlar derine indikçe neden zorlanır?');
  assert.deepEqual(DERINLIK.steps.map((s) => s.card), ['derinlik', 'yogunluk', 'kabin-sekli', 'sivi-basinci']);
  assert.deepEqual(DERINLIK.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.equal(DERINLIK_EXPERIMENTS.length, DERINLIK.steps.length);
  // the summary names the model and the divers' health (the program's own context: free diving, vurgun)
  assert.ok(DERINLIK.summary.includes('P = h · d · g') && DERINLIK.summary.includes('vurgun') && DERINLIK.summary.includes('teçhizat'));
  assert.ok(!JSON.stringify({ DERINLIK, DERINLIK_EXPERIMENTS, LIQUID_NOTES }).includes('onaylı'));
});

test('card texts are the ones the teacher approved with the plan (27 Dec 2026)', () => {
  assert.equal(CARDS.derinlik.text, 'Durgun bir sıvıda derine indikçe sıvı basıncı artar. Derinlik iki katına çıkarsa sıvı basıncı da iki katına çıkar.');
  assert.equal(CARDS.yogunluk.text, 'Aynı derinlikte yoğunluğu büyük olan sıvının basıncı daha büyüktür. Tuzlu suda aynı derinlikteki basınç saf sudakinden fazladır.');
  assert.equal(CARDS['kabin-sekli'].text, 'Sıvı basıncı kabın şekline, genişliğine ve sıvının miktarına bağlı değildir. Aynı sıvıda aynı derinlikteki bütün noktalarda basınç aynıdır.');
  assert.equal(CARDS['sivi-basinci'].text, 'Durgun sıvılarda basınç P = h · d · g ile hesaplanır: h derinlik (m), d sıvının yoğunluğu (kg/m³), g yer çekimi ivmesi (yaklaşık 10 N/kg).');
});

test('P = h · d · g in pascal (h in metres, g = 10 N/kg); densities 800, 1000, 1200 kg/m³', () => {
  assert.deepEqual(Object.values(LIQUIDS).map((l) => l.density), [800, 1000, 1200]);
  const p = (liquid: LiquidSetup['liquid'], depth: number) => liquidPressure({ liquid, vessel: 'genis', level: 40, depth });
  assert.equal(p('su', 10), 1000);
  assert.equal(p('su', 20), 2000);
  assert.equal(p('su', 30), 3000);
  assert.equal(p('alkol', 20), 1600);
  assert.equal(p('tuzlu', 20), 2400);
  assert.equal(p('alkol', 35), 2800);
  assert.equal(densityText('su'), '1.000 kg/m³');
  assert.deepEqual(depthParts({ liquid: 'su', vessel: 'genis', level: 40, depth: 35 }), ['35 cm', '0,35 m']);
  assert.equal(formulaText({ liquid: 'tuzlu', vessel: 'genis', level: 40, depth: 30 }), 'P = h · d · g = 0,3 m · 1.200 kg/m³ · 10 N/kg = 3.600 Pa');
  // the probe shows only the liquid's pressure; air pressure is mission 4
  assert.ok(LIQUID_NOTES.tool.includes('yalnızca sıvının') && LIQUID_NOTES.tool.includes('Görev 4'));
});

test('every set-up fits its vessel: the probe is in the liquid, the liquid in the vessel', () => {
  const all = [...DERINLIK_EXPERIMENTS.flatMap((e) => e.rows), ...LIQUID_FREE_ROWS];
  for (const r of all) {
    assert.ok(r.setup.depth > 0 && r.setup.depth <= r.setup.level, r.id);
    assert.ok(r.setup.level < VESSEL_HEIGHT, r.id);
  }
});

test('every experiment: three predictions, one right conclusion, the wrong ones explain why', () => {
  for (const e of DERINLIK_EXPERIMENTS) {
    assert.equal(e.predictions.length, 3, e.question);
    assert.equal(e.conclusions.length, 3);
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1, e.question);
    for (const c of e.conclusions.filter((x) => !x.ok)) assert.ok(c.why && c.why.length > 30, c.text);
    assert.equal(new Set(e.rows.map((r) => r.id)).size, e.rows.length);
    assert.equal(e.rows.length, 3);
  }
  assert.ok(new Set(DERINLIK_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok))).size > 1);
});

test('the measurements agree with the prediction marked right', () => {
  const [e1, e2, e3, e4] = DERINLIK_EXPERIMENTS;
  const ps = (e: typeof e1) => e.rows.map((r) => liquidPressure(r.setup));
  // 1: the same water, deeper → more; twice as deep, twice the pressure
  assert.deepEqual(ps(e1), [1000, 2000, 3000]);
  assert.ok(e1.rows.every((r) => r.setup.liquid === 'su'));
  assert.equal(e1.predictions[e1.right], 'Artar');
  // 2: the same depth, denser → more
  assert.ok(e2.rows.every((r) => r.setup.depth === 20));
  assert.deepEqual(ps(e2), [1600, 2000, 2400]);
  assert.ok(e2.predictions[e2.right].startsWith('Yoğunluğu büyük'));
  // 3: three vessel shapes, 20 cm of water each, very different amounts of water → the same pressure at the bottom
  assert.deepEqual(e3.rows.map((r) => r.setup.vessel), ['genis', 'tup', 'huni']);
  assert.ok(e3.rows.every((r) => r.setup.level === 20 && r.setup.depth === 20));
  assert.equal(new Set(ps(e3)).size, 1);
  assert.equal(e3.predictions[e3.right], 'Üçünde de aynı olur');
  // 4: the deepest (A) and the densest (C) are not the biggest; B is
  const [a, b, c] = e4.rows.map((r) => r.setup);
  assert.ok(a.depth > b.depth && a.depth > c.depth);
  assert.ok(LIQUIDS[c.liquid].density > LIQUIDS[a.liquid].density && LIQUIDS[c.liquid].density > LIQUIDS[b.liquid].density);
  assert.deepEqual(ps(e4), [2800, 3000, 2400]);
  assert.equal(e4.predictions[e4.right], 'B');
  assert.ok(e4.conclusions.find((x) => x.ok)!.text.includes('P = h · d · g'));
});

test('the phases work the same as in mission 1', () => {
  const e = DERINLIK_EXPERIMENTS[0];
  assert.equal(labPhase(e, null, [], false), 'predict');
  assert.equal(labPhase(e, 0, ['d10'], false), 'measure');
  assert.equal(labPhase(e, 0, ['d10', 'd20', 'd30'], false), 'conclude');
  assert.equal(labPhase(e, 0, ['d10', 'd20', 'd30'], true), 'solved');
});

test('free measuring: every liquid at 10, 20 and 30 cm, the thin tube and the funnel', () => {
  assert.equal(LIQUID_FREE_ROWS.length, 11);
  assert.equal(new Set(LIQUID_FREE_ROWS.map((r) => r.id)).size, 11);
  assert.ok(LIQUID_FREE_ROWS.some((r) => r.setup.vessel === 'tup') && LIQUID_FREE_ROWS.some((r) => r.setup.vessel === 'huni'));
});
