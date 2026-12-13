import test from 'node:test';
import assert from 'node:assert/strict';
import { eyeOpen, LOOK } from '../../src/game/looks';

test('the vessel has one look: A "Derin kırmızı" (the teacher\'s choice) with usable values', () => {
  const hex = /^#[0-9a-f]{6}$/;
  const l = LOOK;
  assert.equal(l.name, 'Derin kırmızı');
  assert.equal(l.deep, '#16030a');
  assert.match(l.wall.base, hex);
  assert.match(l.wall.emissive, hex);
  assert.match(l.wall.capillary, /^\d{1,3}, \d{1,3}, \d{1,3}$/);
  assert.ok(l.fogDensity > 0 && l.fogDensity < 0.1);
  assert.ok(l.wall.roughness > 0 && l.wall.roughness <= 1);
  assert.ok(l.redCells.lightness[0] < l.redCells.lightness[1] && l.redCells.lightness[1] < 0.5);
  assert.ok(l.bloom.threshold > 0.5 && l.bloom.threshold < 1);
  assert.ok(l.vignette >= 0 && l.vignette <= 1);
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
