import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  ALVEOLUS_OUT,
  ALVEOLUS_RADIUS,
  ALVEOLUS_REACH,
  breathingFast,
  breathSeconds,
  co2Of,
  createAlveoli,
  EVIDENCE,
  extraAfterLoad,
  levelOf,
  LOAD_RANGE,
  LOAD_SECONDS,
  loadProgress,
  lungTube,
  lungZone,
  nearestAlveolus,
  RUNNER_EXTRA,
} from '../../src/game/breath';
import { createHeart, HEART_MAX_OFFSET, makeTubeFrame, TUBE_RADIUS, tubeFrameAt } from '../../src/game/heart';
import { breathWant, CARDS, evidenceFound, goalReached, loadGoal, MISSIONS, NEFES, type CardId } from '../../src/game/mission';

const heart = createHeart();
const tube = lungTube(heart);
const alveoli = createAlveoli(heart);

test('"Nefes Teslimatı": mission 3 of the 11th grade Biology world, outcome BİY.11.2.7, five steps in order', () => {
  assert.equal(NEFES.number, 3);
  assert.equal(NEFES.world, '11-biyoloji');
  assert.equal(MISSIONS[2], NEFES);
  assert.equal(NEFES.scene, 'heart');
  assert.equal(NEFES.start, 'sag-karincik');
  assert.deepEqual(
    NEFES.steps.map((s) => s.card),
    ['akciger-atardamari', 'alveol', 'gaz-alisverisi', 'soluk-merkezi', 'hemoglobin'],
  );
  assert.deepEqual(NEFES.steps.map(breathWant), [null, 'scan', 'load', 'load', null]);
  assert.deepEqual(NEFES.steps.map(loadGoal), [0, 0, 5, 5, 0]);
  // only the fourth step is the runner's
  assert.deepEqual(
    NEFES.steps.map((s) => !!s.goal && 'load' in s.goal && !!s.goal.runner),
    [false, false, false, true, false],
  );
  assert.ok(goalReached(NEFES.steps[0], { type: 'pass', exitId: 'rv-pa' }));
  assert.ok(!goalReached(NEFES.steps[0], { type: 'pass', exitId: 'lv-ao' }));
  assert.ok(goalReached(NEFES.steps[4], { type: 'enter', room: 'sol-kulakcik' }));
  assert.ok(!goalReached(NEFES.steps[2], { type: 'enter', room: 'sol-kulakcik' }));
  for (const s of NEFES.steps) assert.ok(s.task.length > 5 && s.hint.length > 20);
  assert.ok(NEFES.summary.includes('homeostazi') && NEFES.summary.includes('Alveol') && NEFES.summary.includes('soluk alma merkezi'));
});

test('the five card texts approved for Nefes Teslimatı (21 Dec 2026)', () => {
  const t = (id: CardId) => CARDS[id].text;
  assert.ok(t('akciger-atardamari').includes('oksijeni az kanı akciğerlere'));
  assert.ok(t('alveol').includes('hava keseleridir'));
  assert.ok(t('gaz-alisverisi').includes('difüzyon'));
  assert.ok(t('soluk-merkezi').includes('omurilik soğanında') && t('soluk-merkezi').includes('homeostazi'));
  assert.ok(t('hemoglobin').includes('demir içeren protein'));
});

test('air sacs: all along the lung part, inside the tube wall, none straight up or down, never two at one place', () => {
  const { from, to } = lungZone(tube);
  assert.ok(alveoli.length >= 8, `${alveoli.length} air sacs`);
  assert.equal(ALVEOLUS_OUT, TUBE_RADIUS + 0.3);
  const f = makeTubeFrame();
  for (let i = 0; i < alveoli.length; i++) {
    const a = alveoli[i];
    assert.ok(a.s > from && a.s < to);
    if (i > 0) assert.ok(a.s - alveoli[i - 1].s > 2.5);
    // the camera stays above Menti: no air sac right above or below the centre line
    assert.ok(Math.abs(Math.sin(a.angle)) < 0.75);
    // Menti's loading place is inside the tube and outside the air sac (with room for the capsule)
    assert.ok(Math.hypot(a.x, a.y) <= HEART_MAX_OFFSET);
    assert.ok(ALVEOLUS_OUT - ALVEOLUS_RADIUS - ALVEOLUS_REACH > 0.35);
    // its 3D centre is in the wall
    tubeFrameAt(tube, a.s, f);
    const c = f.point.clone().addScaledVector(f.right, Math.cos(a.angle) * ALVEOLUS_OUT).addScaledVector(f.up, Math.sin(a.angle) * ALVEOLUS_OUT);
    assert.ok(Math.abs(c.distanceTo(f.point) - ALVEOLUS_OUT) < 1e-3);
  }
  // no air sac in another room or tube: their centres are far from the rooms
  for (const r of Object.values(heart.rooms)) {
    for (const a of alveoli) {
      tubeFrameAt(tube, a.s, f);
      assert.ok(f.point.distanceTo(r.center) > r.radius + ALVEOLUS_RADIUS + 2, `${r.id}`);
    }
  }
  void Vector3;
});

test('the air sac to go to: the nearest one not yet passed; in range only close to its loading place', () => {
  const a = alveoli[2];
  // far before it: the first one is nearest
  const first = nearestAlveolus(alveoli, alveoli[0].s - 10, 0, 0)!;
  assert.equal(first.index, 0);
  assert.ok(!first.inRange);
  // right at the loading place of the third one
  const at = nearestAlveolus(alveoli, a.s, a.x, a.y)!;
  assert.equal(at.index, 2);
  assert.ok(at.inRange && at.dist < 1e-9);
  // a little behind it but still in range: still this one
  const behind = nearestAlveolus(alveoli, a.s + 1, a.x, a.y)!;
  assert.equal(behind.index, 2);
  assert.ok(behind.inRange);
  // passed and out of range: the next one ahead
  const passed = nearestAlveolus(alveoli, a.s + LOAD_RANGE + 0.2, a.x, a.y)!;
  assert.equal(passed.index, 3);
  // in the middle of the tube: not in range of any
  assert.ok(!nearestAlveolus(alveoli, a.s, 0, 0)!.inRange);
  // after the last one: none
  assert.equal(nearestAlveolus(alveoli, alveoli[alveoli.length - 1].s + 5, 0, 0), null);
  // the direction points from Menti to the loading place
  const d = nearestAlveolus(alveoli, a.s - 1, 0, 0)!;
  assert.ok(Math.abs(d.dx - a.x) < 1e-9 && Math.abs(d.dy - a.y) < 1e-9 && Math.abs(d.along - 1) < 1e-9);
});

test('"Yükle": one red blood cell per half second of holding next to an air sac', () => {
  let p = 0;
  for (let i = 0; i < 4; i++) p = loadProgress(p, true, 0.1);
  assert.ok(p > 0.75 && p < 0.85);
  p = loadProgress(p, true, 0.1);
  assert.equal(p, 1);
  assert.equal(LOAD_SECONDS, 0.5);
  // let go: empties; a long pause in the game cannot jump it
  assert.ok(loadProgress(1, false, 0.1) < 1);
  assert.equal(loadProgress(0, true, 5), 0.5);
});

test("Menti's meter: the game's own model shows az / normal / çok, never numbers", () => {
  assert.equal(levelOf(0), 'az');
  assert.equal(levelOf(0.5), 'normal');
  assert.equal(levelOf(0.9), 'çok');
  // blood from the body: oxygen az, carbon dioxide normal; after the lungs: oxygen çok, carbon dioxide az
  assert.equal(levelOf(co2Of(0, 0)), 'normal');
  assert.equal(levelOf(co2Of(1, 0)), 'az');
  // the runner speeds up: carbon dioxide çok and breathing fast wherever Menti is (also with blood rich in oxygen) …
  for (const o of [0, 0.5, 1]) assert.equal(levelOf(co2Of(o, RUNNER_EXTRA)), 'çok');
  assert.ok(breathingFast(co2Of(0.3, RUNNER_EXTRA)));
  assert.ok(breathSeconds(co2Of(0.3, RUNNER_EXTRA)) < breathSeconds(co2Of(0.3, 0)));
  // … and five loaded cells bring it back to normal
  let extra = RUNNER_EXTRA;
  for (let i = 0; i < 5; i++) extra = extraAfterLoad(extra);
  assert.ok(extra < 1e-9 && extra >= 0);
  assert.ok(!breathingFast(co2Of(0.3, extra)));
  assert.equal(extraAfterLoad(0), 0);
  for (const v of [-1, 0, 0.5, 2]) assert.ok(co2Of(0, v) >= 0 && co2Of(0, v) <= 1);
});

test('evidence notebook: three observations, found in the order of the mission', () => {
  assert.equal(EVIDENCE.length, 3);
  const none = () => false;
  assert.equal(evidenceFound(none, 'gaz-alisverisi', 0), 0);
  assert.equal(evidenceFound(none, 'gaz-alisverisi', 1), 1);
  assert.equal(evidenceFound(none, 'alveol', 3), 0);
  assert.equal(evidenceFound((id) => id === 'gaz-alisverisi', 'soluk-merkezi', 0), 2);
  assert.equal(evidenceFound((id) => id === 'gaz-alisverisi' || id === 'soluk-merkezi', null, 0), 3);
});
