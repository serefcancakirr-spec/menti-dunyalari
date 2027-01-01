import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { labPhase } from '../../src/game/lab';
import {
  airDrop,
  FLOW_COLUMNS,
  FLOW_EXPERIMENTS,
  FLOW_FREE_ROWS,
  FLOW_NOTES,
  flowBoard,
  flowCells,
  flowResult,
  hoseRange,
  paperGap,
  pipeColumn,
  roofForce,
  speedOf,
  wallPressure,
  type FlowKind,
  type FlowSetup,
} from '../../src/game/lab-flow';
import { ARSIMET, BERNOULLI, CARDS, firstStep, MISSIONS } from '../../src/game/mission';

const set = (flow: FlowKind, value: number): FlowSetup => ({ flow, value });

test('Bernoulli İlkesi: mission 7 of the Physics laboratory, FİZ.9.3.7, four experiments in a fixed order', () => {
  assert.equal(BERNOULLI.id, 'bernoulli-ilkesi');
  assert.equal(BERNOULLI.world, '9-fizik');
  assert.equal(BERNOULLI.number, 7);
  assert.equal(BERNOULLI.scene, 'lab');
  assert.equal(BERNOULLI.name, 'Bernoulli İlkesi');
  assert.equal(BERNOULLI.question, 'Akışkan hızlanınca basıncı nasıl değişir?');
  assert.equal(BERNOULLI.outcome.code, 'FİZ.9.3.7');
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'fiz9-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  assert.equal(list.find((o) => o.code === 'FİZ.9.3.7')!.cikti, BERNOULLI.outcome.text);
  assert.deepEqual(BERNOULLI.steps.map((s) => s.card), ['akis-surati', 'bernoulli', 'hizli-hava', 'ruzgar-ve-cati']);
  assert.deepEqual(BERNOULLI.steps.map((s) => s.goal), [{ lab: 0 }, { lab: 1 }, { lab: 2 }, { lab: 3 }]);
  assert.deepEqual(BERNOULLI.steps.map((s) => s.task), ['Bahçe hortumu', 'Daralan boru', 'İki kâğıt', 'Rüzgâr ve çatı']);
  assert.equal(ARSIMET.next, 'Sıradaki görev: Bernoulli İlkesi');
  assert.equal(BERNOULLI.next, 'Fizik "Akışkanlar" dünyasının bütün görevlerini tamamladın!');
  assert.ok(BERNOULLI.lead.includes('tahmin et'));
  // the summary: everyday examples, and the plane is not explained by Bernoulli alone
  for (const w of ['sprey', 'tren', 'yelkenli', 'yarış arabaları', 'yalnızca bernoulli ilkesi etkili değildir']) assert.ok(BERNOULLI.summary.toLocaleLowerCase('tr').includes(w), w);
  assert.equal(MISSIONS.filter((m) => m.world === '9-fizik').length, 7);
  assert.equal(MISSIONS[MISSIONS.length - 1].id, 'bernoulli-ilkesi');
  assert.ok(!JSON.stringify(BERNOULLI).includes('MEB onaylı'));
  assert.ok(!JSON.stringify(FLOW_EXPERIMENTS).includes('MEB onaylı'));
});

test('the four cards carry the texts the teacher approved', () => {
  for (const id of ['akis-surati', 'bernoulli', 'hizli-hava', 'ruzgar-ve-cati'] as const) assert.ok(CARDS[id].name.length > 0 && CARDS[id].text.length > 40, id);
  assert.ok(CARDS['bernoulli'].text.toLocaleLowerCase('tr').includes('bernoulli ilkesi'));
});

test('the garden hose: the same 200 cm³ a second; a smaller nozzle, faster water that lands farther', () => {
  assert.deepEqual([2, 1, 0.5].map((a) => speedOf(set('hortum', a))), [1, 2, 4]);
  assert.deepEqual([2, 1, 0.5].map((a) => hoseRange(set('hortum', a))), [20, 40, 80]);
  // flow = area · speed stays 200 cm³/s
  for (const a of [2, 1, 0.5]) assert.equal(a * speedOf(set('hortum', a)) * 100, 200);
  assert.equal(flowResult(set('hortum', 0.5)), '4 m/s · 80 cm');
  assert.deepEqual(flowCells(set('hortum', 0.5)), [['0,5 cm²'], ['4 m/s'], ['80 cm']]);
});

test('the narrowing pipe: faster where it is narrow, and there the water column and the wall pressure are smallest', () => {
  assert.deepEqual([4, 2, 1].map((a) => speedOf(set('boru', a))), [0.5, 1, 2]);
  assert.deepEqual([4, 2, 1].map((a) => pipeColumn(set('boru', a))), [30, 26.25, 11.25]);
  assert.deepEqual([4, 2, 1].map((a) => wallPressure(set('boru', a))), [3000, 2625, 1125]);
  assert.equal(flowResult(set('boru', 4)), '0,5 m/s · 3.000 Pa');
  assert.deepEqual(flowCells(set('boru', 2)), [['2 cm²'], ['1 m/s'], ['26,25 cm'], ['2.625 Pa']]);
});

test('the papers and the roof: faster air, lower pressure (½ · 1,2 · v²), the papers closer, a bigger force up on the roof', () => {
  assert.deepEqual([0, 5, 10, 15, 20].map((v) => airDrop(set('kagit', v))), [0, 15, 60, 135, 240]);
  assert.deepEqual([0, 5, 10, 15].map((v) => paperGap(set('kagit', v))), [6, 4, 2, 0]);
  assert.deepEqual([5, 10, 15, 20].map((v) => roofForce(set('cati', v))), [0.6, 2.4, 5.4, 9.6]);
  assert.equal(flowResult(set('kagit', 5)), 'Ara 4 cm');
  assert.equal(flowResult(set('kagit', 15)), 'Kâğıtlar değdi');
  assert.equal(flowResult(set('cati', 5)), '↑ 0,6 N');
  assert.deepEqual(flowCells(set('kagit', 0)), [['0 m/s'], ['Oda basıncı'], ['6 cm']]);
  assert.deepEqual(flowCells(set('kagit', 10)), [['10 m/s'], ['60 Pa az', 'odadakinden'], ['2 cm']]);
  assert.deepEqual(flowCells(set('kagit', 15))[2], ['0 cm', 'değdiler']);
  assert.deepEqual(flowCells(set('cati', 15)), [['15 m/s'], ['135 Pa az', 'evin içindekinden'], ['5,4 N']]);
});

test('every experiment goes "Tahmin et → Gözle → Açıkla": three predictions, three set-ups, one right explanation', () => {
  assert.deepEqual(FLOW_EXPERIMENTS.map((e) => e.rows[0].setup.flow), ['hortum', 'boru', 'kagit', 'cati']);
  assert.deepEqual(FLOW_EXPERIMENTS.map((e) => e.right), [0, 1, 1, 1]);
  assert.deepEqual(FLOW_EXPERIMENTS.map((e) => e.conclusions.findIndex((c) => c.ok)), [1, 2, 1, 2]);
  for (const e of FLOW_EXPERIMENTS) {
    assert.equal(e.observe, true);
    assert.ok(!e.hypothesis && !e.design);
    assert.equal(e.predictions.length, 3);
    assert.equal(e.rows.length, 3);
    assert.equal(e.conclusions.filter((c) => c.ok).length, 1);
    for (const c of e.conclusions) if (!c.ok) assert.ok(c.why && c.why.length > 10, c.text);
    assert.equal(new Set(e.rows.map((r) => r.id)).size, 3);
    assert.equal(FLOW_COLUMNS[e.rows[0].setup.flow].length, flowCells(e.rows[0].setup).length + 1);
    // the same phases as the other missions
    assert.equal(labPhase(e, null, [], false), 'predict');
    assert.equal(labPhase(e, 0, [], false), 'measure');
    assert.equal(labPhase(e, 0, e.rows.map((r) => r.id), false), 'conclude');
    assert.equal(labPhase(e, 0, e.rows.map((r) => r.id), true), 'solved');
  }
  // the numbers in the wrong explanations' answers are the notebook's
  assert.ok(FLOW_EXPERIMENTS[1].conclusions[0].why!.includes('11,25 cm'));
  assert.ok(FLOW_EXPERIMENTS[2].conclusions[2].why!.includes('60 Pa'));
  assert.ok(FLOW_EXPERIMENTS[3].conclusions[0].why!.includes('5,4 N'));
});

test('free observing: 10 set-ups, unique ids, a storm and very fast air; the notes and the board', () => {
  assert.equal(FLOW_FREE_ROWS.length, 10);
  assert.equal(new Set(FLOW_FREE_ROWS.map((r) => r.id)).size, 10);
  assert.equal(flowResult(FLOW_FREE_ROWS.find((r) => r.id === 'cati-v20')!.setup), '↑ 9,6 N');
  assert.equal(flowResult(FLOW_FREE_ROWS.find((r) => r.id === 'kagit-cok-hizli')!.setup), 'Kâğıtlar değdi');
  assert.equal(FLOW_NOTES.left(1), 'Bir gözlem kaldı. Öteki düzeneği seç.');
  assert.ok(FLOW_NOTES.measure.includes('"Gözle"'));
  assert.ok(FLOW_NOTES.tool.kagit.includes('basit bir modelle'));
  assert.deepEqual(flowBoard('hortum', false), ['Akış sürati', 'A ↓ → v ?', 'A: ağız · v: sürat']);
  assert.deepEqual(flowBoard('hortum', true)[1], 'A ↓ → v ↑');
  assert.deepEqual(flowBoard('boru', false)[1], 'v ↑ → P ?');
  assert.deepEqual(flowBoard('boru', true)[1], 'v ↑ → P ↓');
  assert.deepEqual(flowBoard('cati', false), ['Rüzgâr ve çatı', 'F = ΔP · A', 'Çatı: A = 400 cm²']);
});

test('starting again goes on at the first experiment whose card is missing', () => {
  assert.equal(firstStep(BERNOULLI, () => false), 0);
  assert.equal(firstStep(BERNOULLI, (id) => id === 'akis-surati'), 1);
  assert.equal(firstStep(BERNOULLI, (id) => ['akis-surati', 'bernoulli'].includes(id)), 2);
});
