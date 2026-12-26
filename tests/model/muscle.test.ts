import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpots, gasTube, gasZone, nearestAlveolus } from '../../src/game/breath';
import { createHeart } from '../../src/game/heart';
import {
  BODY_MODEL,
  FIBRE_LIMIT,
  fibreOpen,
  MUSCLE_START,
  muscleAfterRelease,
  muscleLevel,
  REST_BPM,
  secondsShown,
  SPRINT_BPM,
  SPRINT_SECONDS,
  SPRINT_START,
  sprintTimeLeft,
} from '../../src/game/muscle';
import { BPM } from '../../src/game/flow';
import { breathWant, CARDS, goalReached, isSprint, KAS, loadGoal, MISSIONS, MUSCLE_NOTES } from '../../src/game/mission';

const heart = createHeart();

test('"Kas Acil Durumu": mission 4 of the 11th grade Biology world, outcome BİY.11.2.6, five steps in order', () => {
  assert.equal(KAS.number, 4);
  assert.equal(MISSIONS[3], KAS);
  assert.equal(KAS.world, '11-biyoloji');
  assert.equal(KAS.scene, 'heart');
  assert.equal(KAS.start, 'akciger-toplardamari');
  assert.equal(KAS.outcome.code, 'BİY.11.2.6');
  assert.ok(KAS.muscle && !KAS.breath);
  assert.deepEqual(
    KAS.steps.map((s) => s.card),
    ['akciger-toplardamari', 'aort', 'kilcal-damar', 'doku-gaz-alisverisi', 'egzersizde-dolasim'],
  );
  assert.deepEqual(KAS.steps.map(breathWant), [null, null, 'scan', 'load', 'load']);
  assert.deepEqual(KAS.steps.map(loadGoal), [0, 0, 0, 5, 5]);
  assert.deepEqual(KAS.steps.map(isSprint), [false, false, false, false, true]);
  assert.ok(goalReached(KAS.steps[0], { type: 'enter', room: 'sol-kulakcik' }));
  assert.ok(goalReached(KAS.steps[1], { type: 'pass', exitId: 'lv-ao' }));
  assert.ok(!goalReached(KAS.steps[3], { type: 'pass', exitId: 'lv-ao' }));
  assert.ok(KAS.summary.includes('büyük dolaşım') && KAS.summary.includes('homeostazi'));
  assert.ok(!JSON.stringify(KAS).includes('onaylı'));
});

test('the five card texts approved with the plan', () => {
  assert.equal(CARDS['akciger-toplardamari'].name, 'Akciğer toplardamarı');
  assert.ok(CARDS['akciger-toplardamari'].text.includes('oksijence zengin kan'));
  assert.ok(CARDS.aort.text.startsWith('Vücudun en büyük atardamarıdır.'));
  assert.ok(CARDS['kilcal-damar'].text.includes('tek kat hücreden'));
  assert.ok(CARDS['doku-gaz-alisverisi'].text.includes('(difüzyon)'));
  assert.ok(CARDS['egzersizde-dolasim'].text.includes('homeostazi'));
});

test('the muscle fibres lie in the body part of the aorta loop, never straight up or down', () => {
  const tube = gasTube(heart, 'body');
  assert.equal(tube.id, 'aort');
  const { from, to } = gasZone(tube, 'body');
  const fibres = createSpots(heart, 'body');
  assert.ok(fibres.length >= 7, `${fibres.length} fibres`);
  for (const f of fibres) {
    assert.ok(f.s > from && f.s < to);
    assert.ok(Math.abs(Math.sin(f.angle)) < 0.75);
  }
  // the lungs keep their own air sacs
  assert.equal(gasTube(heart, 'lung').id, 'akciğer');
});

test('the muscle meter: "az" when Menti comes, "normal" after the cells; the sprint uses it up again', () => {
  assert.equal(muscleLevel(MUSCLE_START), 'az');
  let v = MUSCLE_START;
  const seen: string[] = [];
  for (let i = 0; i < 5; i++) {
    v = muscleAfterRelease(v);
    seen.push(muscleLevel(v));
  }
  // "normal" with the 3rd cell, so the student sees it for two cells before the 5th ends the step
  assert.deepEqual(seen, ['az', 'az', 'normal', 'normal', 'normal']);
  assert.equal(muscleLevel(SPRINT_START), 'az');
  v = SPRINT_START;
  const sprint: string[] = [];
  for (let i = 0; i < 5; i++) {
    v = muscleAfterRelease(v);
    sprint.push(muscleLevel(v));
  }
  assert.deepEqual(sprint, ['az', 'az', 'az', 'normal', 'normal']);
  assert.ok(muscleAfterRelease(0.99) <= 1);
});

test('the sprint: the heart beats faster, 60 seconds counted only in the muscle, no penalty text', () => {
  assert.equal(REST_BPM, BPM);
  assert.ok(SPRINT_BPM > REST_BPM);
  assert.equal(SPRINT_SECONDS, 60);
  assert.equal(sprintTimeLeft(60, 1, true), 59);
  assert.equal(sprintTimeLeft(60, 1, false), 60);
  assert.equal(sprintTimeLeft(0.5, 1, true), 0);
  assert.equal(secondsShown(59.2), 60);
  assert.equal(secondsShown(-1), 0);
  assert.ok(MUSCLE_NOTES.tired.includes('Tekrar dene'));
});

test('in the sprint a fibre takes at most two red blood cells, then the next fibre is the one to go to', () => {
  assert.equal(FIBRE_LIMIT, 2);
  const fibres = createSpots(heart, 'body');
  const used: number[] = [];
  assert.ok(fibreOpen(used, 0, true));
  used[0] = 2;
  assert.ok(!fibreOpen(used, 0, true));
  assert.ok(fibreOpen(used, 0, false), 'no limit outside the sprint');
  // Menti right at fibre 0: it is chosen while open, the next one once it is full
  const f = fibres[0];
  const open = nearestAlveolus(fibres, f.s, f.x, f.y);
  assert.equal(open!.index, 0);
  assert.ok(open!.inRange);
  const next = nearestAlveolus(fibres, f.s, f.x, f.y, (i) => fibreOpen(used, i, true));
  assert.equal(next!.index, 1);
});

test('the model at the end: from the left ventricle to the right atrium, bright red to dark red', () => {
  assert.deepEqual(
    BODY_MODEL.map((m) => m.name),
    ['Sol karıncık', 'Aort', 'Kas kılcalları', 'Toplardamarlar', 'Sağ kulakçık'],
  );
  for (let i = 1; i < BODY_MODEL.length; i++) assert.ok(BODY_MODEL[i].oxygen <= BODY_MODEL[i - 1].oxygen);
  assert.ok(BODY_MODEL[2].note!.includes('kandan kasa'));
});
