import test from 'node:test';
import assert from 'node:assert/strict';
import { autoAdjust, chooseByHand, QUALITIES, QUALITY_SETTINGS, startState } from '../../src/game/quality';

function run(state: ReturnType<typeof startState>, fps: number, seconds: number) {
  let s = state;
  for (let t = 0; t < seconds; t += 0.5) s = autoAdjust(s, fps, 0.5);
  return s;
}

test('starts at medium, automatic', () => {
  const s = startState();
  assert.equal(s.quality, 'medium');
  assert.equal(s.auto, true);
});

test('a slow device steps down after 4 seconds, never below low', () => {
  assert.equal(run(startState(), 15, 3.5).quality, 'medium');
  const s = run(startState(), 15, 4);
  assert.equal(s.quality, 'low');
  assert.equal(s.steppedDown, true);
  assert.equal(run(s, 5, 30).quality, 'low');
});

test('a fast device steps up from medium to high once, and not after stepping down', () => {
  assert.equal(run(startState(), 60, 5.5).quality, 'medium');
  assert.equal(run(startState(), 60, 6).quality, 'high');
  // a tablet at about 52 frames a second at medium also steps up (Oyun Aşaması 2)
  assert.equal(run(startState(), 52, 6).quality, 'high');
  assert.equal(run(startState(), 45, 30).quality, 'medium');
  const down = run(startState('high'), 20, 4);
  assert.equal(down.quality, 'medium');
  assert.equal(run(down, 60, 30).quality, 'medium');
});

test('a choice by hand stops the automatic choice', () => {
  const s = chooseByHand('high');
  assert.equal(s.auto, false);
  assert.equal(run(s, 5, 30).quality, 'high');
});

test('levels grow from low to high; low has no glow effect', () => {
  for (let i = 1; i < QUALITIES.length; i++) {
    const a = QUALITY_SETTINGS[QUALITIES[i - 1]];
    const b = QUALITY_SETTINGS[QUALITIES[i]];
    assert.ok(a.dpr <= b.dpr && a.redCells < b.redCells && a.specks < b.specks && a.tubeSegments < b.tubeSegments);
  }
  assert.equal(QUALITY_SETTINGS.low.bloom, false);
});
