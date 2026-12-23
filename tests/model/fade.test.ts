import test from 'node:test';
import assert from 'node:assert/strict';
import { cellOpacity, FADE_FAR, FADE_MIN, FADE_NEAR } from '../../src/game/fade';
import { cameraPlace } from '../../src/game/avoid';

test('cells around Menti and ahead of it stay solid', () => {
  // the camera follows Menti from behind: Menti is about this deep in front of it
  const menti = -cameraPlace(0, 0, 1).along;
  assert.ok(FADE_FAR <= menti, `Menti ${menti} units in front of the camera`);
  assert.equal(cellOpacity(FADE_FAR), 1);
  assert.equal(cellOpacity(menti), 1);
  assert.equal(cellOpacity(20), 1);
});

test('closer to the camera, more see-through, never invisible', () => {
  let last = 2;
  for (let d = FADE_FAR; d >= -1; d -= 0.1) {
    const o = cellOpacity(d);
    assert.ok(o <= last + 1e-12, `opacity grows at depth ${d}`);
    assert.ok(o >= FADE_MIN - 1e-12 && o <= 1);
    last = o;
  }
  assert.equal(cellOpacity(FADE_NEAR), FADE_MIN);
  assert.equal(cellOpacity(0), FADE_MIN);
});

test('a cell halfway between the camera and Menti is clearly see-through', () => {
  const half = cellOpacity((FADE_NEAR + FADE_FAR) / 2);
  assert.ok(half < 0.5, `opacity ${half}`);
  assert.ok(cellOpacity(FADE_FAR - 0.1) > 0.9, 'no sudden jump where the fading starts');
});
