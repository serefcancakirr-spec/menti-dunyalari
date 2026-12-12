import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT_SECONDS, beatPhase, BOOST_FACTOR, capsuleSpeed, crossed, DUB_AT, FLOW_BASE, flowSpeed, LUB_AT, pulse } from '../../src/game/flow';

test('beat phase stays in 0…1 and repeats every beat', () => {
  for (let t = 0; t < 20; t += 0.137) {
    const p = beatPhase(t);
    assert.ok(p >= 0 && p < 1);
    assert.ok(Math.abs(beatPhase(t + BEAT_SECONDS) - p) < 1e-9 || Math.abs(Math.abs(beatPhase(t + BEAT_SECONDS) - p) - 1) < 1e-9);
  }
});

test('strong "lub", smaller "dub", quiet between beats', () => {
  assert.ok(pulse(LUB_AT) > 0.99);
  assert.ok(Math.abs(pulse(DUB_AT) - 0.55) < 0.02);
  assert.ok(pulse(0.65) < 0.02);
  assert.ok(pulse(0.99) > pulse(0.65)); // the next lub is near: the curve wraps around
  for (let p = 0; p < 1; p += 0.01) assert.ok(pulse(p) >= 0 && pulse(p) <= 1);
});

test('flow speed rises and falls with the heartbeat within a fixed range', () => {
  let low = Infinity;
  let high = 0;
  for (let p = 0; p < 1; p += 0.001) {
    const v = flowSpeed(p);
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  assert.ok(low >= FLOW_BASE * 0.7 - 1e-9);
  assert.ok(high <= FLOW_BASE * 1.3 + 1e-9);
  assert.ok(high - low > FLOW_BASE * 0.5);
});

test('the capsule cruises faster than the blood and boosts faster still', () => {
  for (const p of [0, 0.3, 0.7]) {
    assert.ok(capsuleSpeed(p, false) > flowSpeed(p));
    assert.ok(Math.abs(capsuleSpeed(p, true) - flowSpeed(p) * BOOST_FACTOR) < 1e-9);
  }
});

test('crossing a beat moment is found, also across the wrap', () => {
  assert.equal(crossed(0.0, 0.05, LUB_AT), true);
  assert.equal(crossed(0.05, 0.1, LUB_AT), false);
  assert.equal(crossed(0.97, 0.03, LUB_AT), true);
  assert.equal(crossed(0.3, 0.35, DUB_AT), true);
  assert.equal(crossed(0.97, 0.01, LUB_AT), false);
});
