import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CARDS, firstStep, ILK_DAMLA, kindOfStep, MISSIONS, SCAN_RANGE, SCAN_SECONDS, scanProgress, targetDistance } from '../../src/game/mission';

test('"İlk Damla": the four parts of blood in order, one card each, in the 11th grade Biology world', () => {
  assert.equal(ILK_DAMLA.world, '11-biyoloji');
  assert.equal(ILK_DAMLA.name, 'İlk Damla');
  assert.deepEqual(ILK_DAMLA.steps.map((s) => s.card), ['alyuvar', 'akyuvar', 'trombosit', 'plazma']);
  assert.deepEqual(ILK_DAMLA.steps.map((_, i) => kindOfStep(ILK_DAMLA, i)), ['red', 'white', 'platelet', 'plasma']);
  assert.equal(kindOfStep(ILK_DAMLA, 4), null);
  assert.deepEqual(MISSIONS.map((m) => m.id), ['ilk-damla']);
  for (const s of ILK_DAMLA.steps) assert.ok(s.task.length > 5 && s.hint.length > 20);
});

test('card texts are the ones the teacher approved', () => {
  assert.equal(CARDS.alyuvar.text, 'Ortası iki yandan çukur bir disktir; bu şekil yüzeyini genişletir. Memelilerde çekirdeği yoktur. İçindeki hemoglobin oksijeni akciğerden dokulara taşır.');
  assert.equal(CARDS.akyuvar.text, 'Çekirdeklidir. Vücudu mikroplara karşı savunur. Gerekince damar duvarından çıkıp dokuya geçebilir.');
  assert.equal(CARDS.trombosit.text, 'Tam bir hücre değil, hücre parçasıdır. Damar yaralanınca bir araya gelir ve kanın pıhtılaşmasına yardım eder.');
  assert.equal(CARDS.plazma.text, 'Kanın sıvı kısmıdır, büyük bölümü sudur. Besinleri, hormonları, atıkları ve ısıyı taşır.');
  assert.ok(ILK_DAMLA.summary.includes('homeostazi'));
});

test('the outcome code and its text are the official ones (11th grade Biology frame plan)', () => {
  // (the test runs from tests/out, the list is in tests/data)
  const list = (JSON.parse(readFileSync(join(__dirname, '..', 'data', 'biy11-outcomes.json'), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  const o = list.find((x) => x.code === ILK_DAMLA.outcome.code);
  assert.ok(o, 'code is in the official list');
  assert.equal(o!.cikti, ILK_DAMLA.outcome.text);
  for (const m of MISSIONS) assert.ok(!JSON.stringify(m).includes('onaylı'));
});

test('scanning: fills in 1.5 s of holding near a target, empties when let go', () => {
  let p = 0;
  for (let i = 0; i < 14; i++) p = scanProgress(p, true, 0.1);
  assert.ok(p < 1);
  p = scanProgress(p, true, 0.1);
  assert.ok(Math.abs(p - 1) < 1e-9 && SCAN_SECONDS === 1.5);
  assert.ok(scanProgress(0.5, false, 0.1) < 0.5);
  assert.equal(scanProgress(0.1, false, 0.2), 0);
  // a very slow frame counts at most a quarter of a second
  assert.ok(Math.abs(scanProgress(0, true, 5) - 0.25 / 1.5) < 1e-9);
});

test('a cell can be the target from far ahead until just behind; scanning needs it close', () => {
  assert.equal(targetDistance(40, 0, 0), null);
  assert.equal(targetDistance(-3, 0, 0), null);
  assert.equal(targetDistance(3, 4, 0), 5);
  assert.ok(targetDistance(2, 1.5, 1)! <= SCAN_RANGE);
});

test('a mission goes on from the first card not found yet; all found = play again from the start', () => {
  assert.equal(firstStep(ILK_DAMLA, () => false), 0);
  assert.equal(firstStep(ILK_DAMLA, (id) => id === 'alyuvar' || id === 'akyuvar'), 2);
  assert.equal(firstStep(ILK_DAMLA, () => true), 0);
});
