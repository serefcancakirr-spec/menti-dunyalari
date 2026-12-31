import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { labPhase } from '../../src/game/lab';
import {
  ARCH_COLUMNS,
  ARCH_EXPERIMENTS,
  ARCH_FREE_ROWS,
  ARCH_NOTES,
  archBoard,
  archBuoyancy,
  archCells,
  archResult,
  archWeight,
  archWeightIn,
  BODIES,
  densityOf,
  displaced,
  faceForces,
  type ArchKind,
  type ArchSetup,
  type BodyId,
} from '../../src/game/lab-arch';
import { ARSIMET, CARDS, firstStep, KALDIRMA, MISSIONS } from '../../src/game/mission';

const set = (arch: ArchKind, body: BodyId, fluid: ArchSetup['fluid'] = 'su', part: ArchSetup['part'] = 1, depth = 10): ArchSetup => ({ arch, body, fluid, part, depth });

test('Arşimet İlkesi: mission 6 of the Physics laboratory, FİZ.9.3.6, four experiments in a fixed order', () => {
  assert.equal(ARSIMET.id, 'arsimet-ilkesi');
  assert.equal(ARSIMET.world, '9-fizik');
  assert.equal(ARSIMET.number, 6);
  assert.equal(ARSIMET.scene, 'lab');
  assert.equal(ARSIMET.name, 'Arşimet İlkesi');
  assert.equal(ARSIMET.question, 'Kaldırma kuvveti nereden gelir?');
  assert.equal(ARSIMET.outcome.code, 'FİZ.9.3.6');
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'fiz9-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  assert.equal(list.find((o) => o.code === 'FİZ.9.3.6')!.cikti, ARSIMET.outcome.text);
  assert.deepEqual(ARSIMET.steps.map((s) => s.card), ['arsimet-ilkesi', 'kaldirma-formulu', 'basinc-farki', 'altin-tac']);
  assert.deepEqual(ARSIMET.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.deepEqual(ARSIMET.steps.map((s) => s.task), ['Taşan su', 'Formülü bul', 'Basınç farkı', 'Altın taç']);
  assert.equal(KALDIRMA.next, 'Sıradaki görev: Arşimet İlkesi');
  assert.equal(ARSIMET.next, 'Sıradaki görev yakında: Akışkanların hızı ve basınç');
  assert.ok(ARSIMET.lead.includes('hipotezini kur'));
  for (const w of ['gemiler', 'denizaltılar', "türkiye'de üretilen", 'fk = v · d · g']) assert.ok(ARSIMET.summary.toLocaleLowerCase('tr').includes(w), w);
  assert.equal(MISSIONS.filter((m) => m.world === '9-fizik').length, 6);
  assert.ok(!JSON.stringify(ARSIMET).includes('MEB onaylı'));
});

test('the four cards carry the texts the teacher approved', () => {
  assert.equal(CARDS['arsimet-ilkesi'].name, 'Arşimet ilkesi');
  assert.equal(
    CARDS['arsimet-ilkesi'].text,
    'Sıvıya batan bir cisim, batan hacmi kadar sıvıyı yerinden çıkarır. Cisme etki eden kaldırma kuvveti, yerinden çıkan bu sıvının ağırlığına eşittir. Buna Arşimet ilkesi denir.',
  );
  assert.equal(CARDS['kaldirma-formulu'].name, 'Kaldırma kuvvetinin formülü');
  assert.ok(CARDS['kaldirma-formulu'].text.startsWith('Kaldırma kuvveti Fk = V · d · g ile hesaplanır'));
  assert.ok(CARDS['kaldirma-formulu'].text.includes('iki katına çıkarsa kaldırma kuvveti de iki katına çıkar'));
  assert.equal(CARDS['basinc-farki'].name, 'Basınç farkı');
  assert.ok(CARDS['basinc-farki'].text.includes('Bu iki kuvvetin farkı kaldırma kuvvetidir; cisim daha derine inse de fark değişmez.'));
  assert.equal(CARDS['altin-tac'].name, 'Altın taç');
  assert.ok(CARDS['altin-tac'].text.startsWith("Anlatılana göre Arşimet, Kral Hiero'nun tacının"));
  assert.ok(CARDS['altin-tac'].text.endsWith('gümüş karışmıştı.'));
});

test('the overflow can: the buoyant force equals the weight of the water that runs out', () => {
  assert.equal(archWeight('al100'), 2.7);
  assert.equal(archWeight('al200'), 5.4);
  for (const b of ['altin', 'tac', 'gumus'] as const) assert.equal(archWeight(b), 9.65);
  for (const part of [0.25, 0.5, 1] as const) {
    const s = set('tasma', 'al100', 'su', part);
    // 1 cm³ of water weighs 1 g = 0,01 N
    assert.equal(archBuoyancy(s), displaced(s) / 100);
  }
  assert.deepEqual([0.25, 0.5, 1].map((p) => archWeightIn(set('tasma', 'al100', 'su', p as 0.25 | 0.5 | 1))), [2.45, 2.2, 1.7]);
  assert.equal(archResult(set('tasma', 'al100', 'su', 0.25)), 'Fk = 0,25 N');
  assert.deepEqual(archCells(set('tasma', 'al100', 'su', 0.25)), [['2,7 N → 2,45 N'], ['0,25 N'], ['0,25 N', '25 cm³ su']]);
});

test('the model Fk = V · d · g: double the volume, double the force; a denser liquid, a bigger force', () => {
  assert.equal(archBuoyancy(set('model', 'al100')), 1);
  assert.equal(archBuoyancy(set('model', 'al200')), 2);
  assert.equal(archBuoyancy(set('model', 'al200', 'tuzlu')), 2.4);
  assert.equal(archBuoyancy(set('model', 'al100', 'alkol')), 0.8);
  assert.deepEqual(archCells(set('model', 'al200', 'tuzlu')), [['Tuzlu su', '1.200 kg/m³'], ['2,4 N'], ['= 2,4 N', '0,0002 · 1.200 · 10']]);
});

test('the pressure on the faces: both grow with depth, the difference stays the buoyant force', () => {
  // depths 2, 8 and 14 cm (planned 2/10/18; changed so the arrows fit above the beaker floor)
  assert.deepEqual(ARCH_EXPERIMENTS[2].rows.map((r) => r.setup.depth), [2, 8, 14]);
  const f = [2, 8, 14].map((d) => faceForces(set('fark', 'al100', 'su', 1, d)));
  assert.deepEqual(f.map((x) => [x.top, x.bottom, x.diff]), [[0.5, 1.5, 1], [2, 3, 1], [3.5, 4.5, 1]]);
  assert.deepEqual(f.map((x) => [x.topPa, x.bottomPa]), [[200, 600], [800, 1200], [1400, 1800]]);
  // the difference is the buoyant force of the same block
  for (const d of [2, 8, 14]) assert.equal(faceForces(set('fark', 'al100', 'su', 1, d)).diff, archBuoyancy(set('fark', 'al100', 'su', 1, d)));
  assert.equal(faceForces(set('fark', 'al200', 'su', 1, 2)).diff, 2);
  assert.equal(faceForces(set('fark', 'al100', 'tuzlu', 1, 8)).diff, 1.2);
  assert.equal(archResult(set('fark', 'al100', 'su', 1, 14)), 'Fark = 1 N');
  assert.deepEqual(archCells(set('fark', 'al100', 'su', 1, 14)), [['3,5 N', '1.400 Pa'], ['4,5 N', '1.800 Pa'], ['1 N', 'yukarı']]);
});

test('the crown: the same weight as the gold bar, more water out, a smaller density', () => {
  assert.deepEqual((['altin', 'tac', 'gumus'] as const).map((b) => Math.round(displaced(set('tac', b)))), [50, 60, 92]);
  assert.deepEqual((['altin', 'tac', 'gumus'] as const).map((b) => archBuoyancy(set('tac', b))), [0.5, 0.6, 0.92]);
  assert.deepEqual((['altin', 'tac', 'gumus'] as const).map((b) => densityOf(b)), [19.3, 16.1, 10.5]);
  assert.equal(archResult(set('tac', 'tac')), 'Taşan 60 cm³');
  assert.deepEqual(archCells(set('tac', 'tac')), [['9,05 N'], ['60 cm³'], ['0,6 N'], ['16,1 g/cm³']]);
  assert.equal(BODIES.tac.grams, BODIES.altin.grams);
});

test('the notebook columns and the board of each experiment', () => {
  for (const k of ['tasma', 'model', 'fark', 'tac'] as const) assert.equal(ARCH_COLUMNS[k].length, archCells(set(k, k === 'tac' ? 'altin' : 'al100')).length + 1, k);
  assert.deepEqual(archBoard('tasma'), ['Arşimet ilkesi', "Fk = G − G'", 'Taşan su: 1 cm³ = 1 g']);
  assert.deepEqual(archBoard('model'), ['Kaldırma kuvveti', 'Fk = ? · ? · g', 'V: m³ · d: kg/m³']);
  assert.deepEqual(archBoard('fark'), ['Sıvı basıncı', 'P = h · d · g', 'F = P · A · A = 25 cm²']);
  assert.deepEqual(archBoard('tac'), ['Altın taç', 'd = m / V', 'Altın 19,3 · Gümüş 10,5 g/cm³']);
  assert.ok(ARCH_NOTES.tool.tac.includes('Vitruvius'));
});

test('every experiment starts with "Hipotez kur": one right hypothesis, one right conclusion, the wrong ones explained', () => {
  assert.deepEqual(ARCH_EXPERIMENTS.map((e) => e.rows[0].setup.arch), ['tasma', 'model', 'fark', 'tac']);
  for (const e of ARCH_EXPERIMENTS) {
    assert.equal(e.hypothesis, true);
    assert.ok(!e.design);
    assert.equal(e.rows.length, 3);
    assert.equal(e.predictions.length, 3);
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1);
    for (const c of e.conclusions.filter((x) => !x.ok)) assert.ok(c.why && c.why.length > 20, c.text);
  }
  assert.deepEqual(ARCH_EXPERIMENTS.map((e) => e.right), [2, 0, 1, 1]);
  assert.deepEqual(ARCH_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok)), [0, 1, 2, 2]);
  // three phases: no design step
  const e = ARCH_EXPERIMENTS[0];
  assert.equal(labPhase(e, null, [], false, false), 'predict');
  assert.equal(labPhase(e, 2, ['ceyrek'], false), 'measure');
  assert.equal(labPhase(e, 2, ['ceyrek', 'yari', 'tam'], false), 'conclude');
  assert.equal(labPhase(e, 2, ['ceyrek', 'yari', 'tam'], true), 'solved');
  assert.ok(ARCH_NOTES.hypothesis.startsWith('Önce hipotezini kur'));
  assert.equal(ARCH_NOTES.agree, 'Ölçümler hipotezini doğruladı!');
  assert.ok(ARCH_NOTES.differ.startsWith('Ölçümler hipotezini doğrulamadı.'));
});

test('free measuring: 10 set-ups, unique ids; the first step of a fresh save is 0', () => {
  assert.equal(ARCH_FREE_ROWS.length, 10);
  assert.equal(new Set(ARCH_FREE_ROWS.map((r) => r.id)).size, 10);
  const big = ARCH_FREE_ROWS.find((r) => r.id === 'fark-buyuk-2')!;
  assert.equal(archResult(big.setup), 'Fark = 2 N');
  assert.equal(archResult(ARCH_FREE_ROWS.find((r) => r.id === 'tac-tuzlu')!.setup), 'Taşan 60 cm³');
  assert.equal(archBuoyancy(ARCH_FREE_ROWS.find((r) => r.id === 'tac-tuzlu')!.setup), 0.72);
  assert.equal(firstStep(ARSIMET, () => false), 0);
  assert.equal(firstStep(ARSIMET, (id) => id === 'arsimet-ilkesi'), 1);
});
