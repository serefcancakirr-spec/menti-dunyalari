import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOOK, DEFAULT_MENTI, eyeOpen, LOOK_IDS, LOOKS, MENTI_FORMS, MENTI_IDS, sampleLabel, samplesFromQuery } from '../../src/game/looks';

test('three looks A, B, C and two Menti forms, with Turkish names', () => {
  assert.deepEqual(LOOK_IDS.map((id) => LOOKS[id].letter), ['A', 'B', 'C']);
  assert.equal(new Set(LOOK_IDS.map((id) => LOOKS[id].name)).size, 3);
  assert.deepEqual(MENTI_IDS.map((id) => MENTI_FORMS[id].number), ['1', '2']);
  assert.equal(DEFAULT_LOOK, 'a');
  assert.equal(DEFAULT_MENTI, 'capsule');
});

test('every look has usable values', () => {
  const hex = /^#[0-9a-f]{6}$/;
  for (const id of LOOK_IDS) {
    const l = LOOKS[id];
    assert.equal(l.id, id);
    assert.match(l.deep, hex);
    assert.match(l.wall.base, hex);
    assert.match(l.wall.emissive, hex);
    assert.match(l.wall.capillary, /^\d{1,3}, \d{1,3}, \d{1,3}$/);
    assert.ok(l.fogDensity > 0 && l.fogDensity < 0.1);
    assert.ok(l.wall.roughness > 0 && l.wall.roughness <= 1);
    assert.ok(l.redCells.lightness[0] < l.redCells.lightness[1] && l.redCells.lightness[1] < 0.5);
    assert.ok(l.bloom.threshold > 0.5 && l.bloom.threshold < 1);
    assert.ok(l.vignette >= 0 && l.vignette <= 1 && l.grain >= 0 && l.grain < 0.5);
    assert.ok(l.note.length > 10);
  }
});

test('B is the darkest and most glowing, C the brightest and wettest', () => {
  const { a, b, c } = LOOKS;
  assert.ok(b.fogDensity > a.fogDensity && a.fogDensity > c.fogDensity);
  assert.ok(b.bloom.intensity > a.bloom.intensity && b.wall.glowPulse > a.wall.glowPulse);
  assert.ok(b.grain > 0 && a.grain === 0 && c.grain === 0);
  assert.ok(c.wall.roughness < a.wall.roughness && c.wall.bumpScale > a.wall.bumpScale);
  assert.ok(c.lights.ambient > a.lights.ambient && c.redCells.lightness[0] > a.redCells.lightness[0]);
});

test('the address can name a sample; anything else gives A and Menti 1', () => {
  assert.deepEqual(samplesFromQuery(''), { look: 'a', menti: 'capsule' });
  assert.deepEqual(samplesFromQuery('?gorunum=b&menti=2'), { look: 'b', menti: 'diver' });
  assert.deepEqual(samplesFromQuery('?gorunum=C&menti=1'), { look: 'c', menti: 'capsule' });
  assert.deepEqual(samplesFromQuery('?gorunum=z&menti=9'), { look: 'a', menti: 'capsule' });
  assert.equal(sampleLabel('b', 'diver'), 'Örnek B · Menti 2');
});

test('Menti blinks quickly about every 4 seconds and the eyes are mostly open', () => {
  let closed = 0;
  let n = 0;
  let blinks = 0;
  let prev = 1;
  for (let t = 0; t < 38; t += 0.01) {
    const o = eyeOpen(t);
    assert.ok(o >= 0.08 && o <= 1);
    if (o < 0.5) closed++;
    if (prev >= 0.5 && o < 0.5) blinks++;
    prev = o;
    n++;
  }
  assert.ok(closed / n < 0.05, `closed ${closed / n}`);
  assert.ok(blinks >= 10 && blinks <= 14, `blinks ${blinks}`);
  assert.equal(eyeOpen(1), 1);
});
