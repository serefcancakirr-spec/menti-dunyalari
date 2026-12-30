import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { labPhase } from '../../src/game/lab';
import {
  BLOCK_CM3,
  BUOY_COLUMNS,
  BUOY_EXPERIMENTS,
  BUOY_FREE_ROWS,
  BUOY_NOTES,
  buoyancy,
  buoyCells,
  buoyResult,
  weightAir,
  weightIn,
  type BuoySetup,
} from '../../src/game/lab-buoy';
import { ACIK_HAVA, CARDS, firstStep, KALDIRMA } from '../../src/game/mission';

const set = (block: BuoySetup['block'], fluid: BuoySetup['fluid'], part: BuoySetup['part'], depth = 10): BuoySetup => ({ block, fluid, part, depth });

test('Kaldırma Kuvveti: mission 5 of the Physics laboratory, FİZ.9.3.5, four experiments in a fixed order', () => {
  assert.equal(KALDIRMA.world, '9-fizik');
  assert.equal(KALDIRMA.number, 5);
  assert.equal(KALDIRMA.scene, 'lab');
  assert.ok(!KALDIRMA.pick);
  assert.equal(KALDIRMA.outcome.code, 'FİZ.9.3.5');
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'fiz9-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  assert.equal(list.find((o) => o.code === 'FİZ.9.3.5')!.cikti, KALDIRMA.outcome.text);
  assert.equal(KALDIRMA.question, 'Sıvının cisimleri yukarı itmesi neye bağlıdır?');
  assert.deepEqual(KALDIRMA.steps.map((s) => s.card), ['kaldirma-kuvveti', 'sivi-yogunlugu', 'cismin-agirligi', 'batma-derinligi']);
  assert.deepEqual(KALDIRMA.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.deepEqual(KALDIRMA.steps.map((s) => s.task), ['Ne kadar battı?', 'Sıvının cinsi', 'Cismin ağırlığı', 'Derinlik']);
  assert.equal(ACIK_HAVA.next, 'Sıradaki görev: Kaldırma Kuvveti');
  assert.equal(KALDIRMA.next, 'Sıradaki görev yakında: Arşimet ilkesi');
  for (const w of ['gemiler', 'denizaltılar', 'plastik']) assert.ok(KALDIRMA.summary.toLocaleLowerCase('tr').includes(w), w);
  assert.ok(!JSON.stringify(KALDIRMA).includes('MEB onaylı'));
});

test('the four cards carry the texts the teacher approved', () => {
  assert.equal(CARDS['kaldirma-kuvveti'].name, 'Kaldırma kuvveti');
  assert.ok(CARDS['kaldirma-kuvveti'].text.startsWith('Sıvılar, içlerine batan cisimlere yukarı doğru bir kuvvet uygular'));
  assert.ok(CARDS['kaldirma-kuvveti'].text.includes('havadaki ağırlığından sıvı içindeki ağırlığı çıkarılır'));
  assert.equal(CARDS['sivi-yogunlugu'].name, 'Sıvının yoğunluğu');
  assert.ok(CARDS['sivi-yogunlugu'].text.includes('tuzlu deniz suyunda'));
  assert.equal(CARDS['cismin-agirligi'].name, 'Cismin ağırlığı');
  assert.ok(CARDS['cismin-agirligi'].text.includes('sıvıya batan hacmine bağlıdır'));
  assert.equal(CARDS['batma-derinligi'].name, 'Derinlik');
  assert.ok(CARDS['batma-derinligi'].text.startsWith('Tamamen batmış bir cisim daha derine indirildiğinde kaldırma kuvveti değişmez'));
});

test('weights and the buoyant force: Fk = V · d · g, the dynamometer shows G − Fk', () => {
  assert.equal(BLOCK_CM3, 100);
  assert.equal(weightAir('al'), 2.7);
  assert.equal(weightAir('fe'), 7.9);
  assert.equal(weightAir('cu'), 8.9);
  assert.deepEqual([0.25, 0.5, 1].map((p) => buoyancy(set('al', 'su', p as 0.25 | 0.5 | 1))), [0.25, 0.5, 1]);
  assert.deepEqual([0.25, 0.5, 1].map((p) => weightIn(set('al', 'su', p as 0.25 | 0.5 | 1))), [2.45, 2.2, 1.7]);
  assert.deepEqual((['alkol', 'su', 'tuzlu'] as const).map((l) => buoyancy(set('al', l, 1))), [0.8, 1, 1.2]);
  // the same volume: the same buoyant force whatever the metal
  assert.deepEqual((['al', 'fe', 'cu'] as const).map((b) => buoyancy(set(b, 'su', 1))), [1, 1, 1]);
  assert.deepEqual((['al', 'fe', 'cu'] as const).map((b) => weightIn(set(b, 'su', 1))), [1.7, 6.9, 7.9]);
  // fully under: the depth changes nothing
  assert.deepEqual([2, 10, 18].map((d) => buoyancy(set('al', 'su', 1, d))), [1, 1, 1]);
  assert.equal(buoyResult(set('al', 'su', 0.25)), 'Fk = 0,25 N');
  assert.equal(buoyResult(set('cu', 'tuzlu', 1)), 'Fk = 1,2 N');
});

test('the notebook: block, liquid with its density, the part under, the two weights and the buoyant force', () => {
  assert.deepEqual(BUOY_COLUMNS, ['Blok', 'Sıvı', 'Batan kısım', 'Havada → sıvıda', 'Kaldırma kuvveti']);
  assert.deepEqual(buoyCells(set('al', 'su', 0.25)), [['Su', '1.000 kg/m³'], ['Dörtte biri', '25 cm³'], ['2,7 N → 2,45 N'], ['0,25 N']]);
  assert.deepEqual(buoyCells(set('fe', 'alkol', 1, 18)), [['Alkol', '800 kg/m³'], ['Tamamı', 'üstü 18 cm derinde'], ['7,9 N → 7,1 N'], ['0,8 N']]);
  assert.ok(BUOY_NOTES.tool.includes('havadaki ağırlık − sıvıdaki ağırlık'));
});

test('every experiment starts with "Tasarla": one fair test, the other two change two things at once', () => {
  const changes = (rows: BuoySetup[]) => (['block', 'fluid', 'part', 'depth'] as const).filter((k) => new Set(rows.map((r) => r[k])).size > 1);
  const asked = ['part', 'fluid', 'block', 'depth'];
  BUOY_EXPERIMENTS.forEach((e, i) => {
    assert.ok(e.design, `experiment ${i + 1} has a design step`);
    assert.equal(e.design!.options.length, 3);
    assert.equal(e.design!.options.filter((o) => o.ok).length, 1);
    for (const o of e.design!.options.filter((x) => !x.ok)) assert.ok(o.why!.startsWith('Burada iki şey birden değişiyor'), o.text);
    // the measured rows are the fair test: only the asked thing changes
    assert.deepEqual(changes(e.rows.map((r) => r.setup)), [asked[i]]);
    assert.equal(e.rows.length, 3);
  });
  // the right plan is not always in the same place
  assert.deepEqual(BUOY_EXPERIMENTS.map((e) => e.design!.options.findIndex((o) => o.ok)), [0, 1, 2, 0]);
});

test('predictions and conclusions: one right conclusion each, every wrong one explained by the measurements', () => {
  assert.deepEqual(BUOY_EXPERIMENTS.map((e) => e.right), [0, 1, 2, 2]);
  assert.deepEqual(BUOY_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok)), [0, 2, 1, 1]);
  for (const e of BUOY_EXPERIMENTS) {
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1);
    for (const c of e.conclusions.filter((x) => !x.ok)) assert.ok(c.why && c.why.length > 20, c.text);
  }
  // the misconceptions the plan named
  assert.ok(BUOY_EXPERIMENTS[2].conclusions[0].text.startsWith('Ağır cisimlere daha büyük kaldırma kuvveti'));
  assert.ok(BUOY_EXPERIMENTS[3].conclusions[0].text.includes('sıvı basıncı büyük'));
});

test('the phases: Tasarla → Tahmin et → Ölç → Sonuç; older missions have no design step', () => {
  const e = BUOY_EXPERIMENTS[0];
  assert.equal(labPhase(e, null, [], false, false), 'design');
  assert.equal(labPhase(e, null, [], false, true), 'predict');
  assert.equal(labPhase(e, 0, ['ceyrek'], false, true), 'measure');
  assert.equal(labPhase(e, 0, ['ceyrek', 'yari', 'tam'], false, true), 'conclude');
  assert.equal(labPhase(e, 0, ['ceyrek', 'yari', 'tam'], true, true), 'solved');
  // an experiment without a design step goes straight to the prediction, whatever "designed" is
  const { design: _design, ...old } = e;
  assert.equal(labPhase(old, null, [], false, false), 'predict');
});

test('free measuring: 13 set-ups, unique ids; the first step of a fresh save is 0', () => {
  assert.equal(BUOY_FREE_ROWS.length, 13);
  assert.equal(new Set(BUOY_FREE_ROWS.map((r) => r.id)).size, 13);
  const cuSalt = BUOY_FREE_ROWS.find((r) => r.id === 'cu-tuzlu')!;
  assert.equal(buoyResult(cuSalt.setup), 'Fk = 1,2 N');
  assert.equal(weightIn(cuSalt.setup), 7.7);
  assert.equal(firstStep(KALDIRMA, () => false), 0);
  assert.equal(firstStep(KALDIRMA, (id) => id === 'kaldirma-kuvveti'), 1);
});
