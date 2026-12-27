import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeart } from '../../src/game/heart';
import { breathWant, CARDS, goalReached, isMap, loadGoal, MISSIONS, KAS, NEFES, placeOfStep, TAM_TUR, TOUR_NOTES } from '../../src/game/mission';
import { mapDone, OFFERED, startMap, STOP_BY_ID, STOPS, stopAt, tapStop } from '../../src/game/tour';

test('"Tam Tur": mission 5 of the 11th grade Biology world, outcome BİY.11.2.6, five steps in order', () => {
  assert.equal(TAM_TUR.number, 5);
  assert.equal(MISSIONS[4], TAM_TUR);
  assert.equal(MISSIONS.filter((m) => m.world === '11-biyoloji').length, 5);
  assert.equal(TAM_TUR.outcome.code, 'BİY.11.2.6');
  assert.equal(TAM_TUR.start, 'vena-cava');
  assert.ok(TAM_TUR.tour && !TAM_TUR.breath && !TAM_TUR.muscle);
  assert.deepEqual(
    TAM_TUR.steps.map((s) => s.card),
    ['kucuk-dolasim', 'sol-karincik-duvari', 'buyuk-dolasim', 'ana-toplardamarlar', 'dolasim-homeostazi'],
  );
  assert.deepEqual(TAM_TUR.steps.map(breathWant), ['load', null, 'load', null, null]);
  assert.deepEqual(TAM_TUR.steps.map(loadGoal), [3, 0, 3, 0, 0]);
  assert.deepEqual(TAM_TUR.steps.map(isMap), [false, false, false, false, true]);
  assert.ok(goalReached(TAM_TUR.steps[1], { type: 'enter', room: 'sol-karincik' }));
  assert.ok(goalReached(TAM_TUR.steps[3], { type: 'enter', room: 'sag-kulakcik' }));
  assert.ok(!goalReached(TAM_TUR.steps[3], { type: 'enter', room: 'sol-kulakcik' }));
  assert.ok(TAM_TUR.summary.includes('küçük dolaşım') && TAM_TUR.summary.includes('büyük dolaşım') && TAM_TUR.summary.includes('homeostazi'));
  assert.equal(KAS.next, 'Sıradaki görev: Tam Tur');
  assert.ok(!JSON.stringify(TAM_TUR).includes('onaylı'));
});

test('the five card texts approved with the plan', () => {
  assert.ok(CARDS['kucuk-dolasim'].text.startsWith('Sağ karıncıktan başlar, akciğerlere gider ve sol kulakçıkta biter.'));
  assert.ok(CARDS['sol-karincik-duvari'].text.includes('sağdakinden kalındır'));
  assert.ok(CARDS['buyuk-dolasim'].text.startsWith('Sol karıncıktan başlar, vücuda gider ve sağ kulakçıkta biter.'));
  assert.ok(CARDS['ana-toplardamarlar'].text.includes('geri akmasını önler'));
  assert.ok(CARDS['dolasim-homeostazi'].text.includes('(homeostazi)'));
});

test('the place of each step: the lungs first, then the muscle (the other missions keep theirs)', () => {
  assert.deepEqual(TAM_TUR.steps.map((_, i) => placeOfStep(TAM_TUR, i)), ['lung', 'lung', 'body', 'body', 'body']);
  assert.ok(NEFES.steps.every((_, i) => placeOfStep(NEFES, i) === 'lung'));
  assert.ok(KAS.steps.every((_, i) => placeOfStep(KAS, i) === 'body'));
});

test("Menti's notes in Tam Tur never name the way", () => {
  const rooms = ['Sağ kulakçık', 'Sağ karıncık', 'Sol kulakçık', 'Sol karıncık'];
  assert.equal(TOUR_NOTES.room('Sağ karıncık'), 'Bu oda: Sağ karıncık. Kan buradan nereye gider?');
  for (const text of [TOUR_NOTES.start, TOUR_NOTES.wall, TOUR_NOTES.lung, TOUR_NOTES.body]) assert.ok(!rooms.some((r) => text.includes(r)), text);
  for (const s of TAM_TUR.steps.slice(0, 4)) assert.ok(!/atardamar|aort|toplardamar|kapakçık/i.test(s.hint), s.hint);
});

test('the map: ten stops, two loops through the heart, colours by oxygen', () => {
  assert.equal(STOPS.length, 10);
  assert.equal(new Set(STOPS.map((s) => s.id)).size, 10);
  assert.equal(STOPS[0].id, 'sag-kulakcik');
  // lungs above the heart, the body below it
  assert.ok(STOP_BY_ID['akciger-kilcallari'].y < STOP_BY_ID['sag-kulakcik'].y);
  assert.ok(STOP_BY_ID['vucut-kilcallari'].y > STOP_BY_ID['sol-karincik'].y);
  // blood poor in oxygen on the right side, rich on the left side
  for (const id of ['sag-kulakcik', 'sag-karincik', 'akciger-atardamari', 'ana-toplardamarlar'] as const) assert.equal(STOP_BY_ID[id].oxygen, 0);
  for (const id of ['akciger-toplardamarlari', 'sol-kulakcik', 'sol-karincik', 'aort'] as const) assert.equal(STOP_BY_ID[id].oxygen, 1);
  for (const s of STOPS) assert.ok(s.hint.length > 20);
});

test('building the map: right taps add the stop, wrong taps keep the map and give the next hint', () => {
  // the offered order holds every stop but the first, and is not the answer
  assert.deepEqual([...OFFERED].sort(), STOPS.slice(1).map((s) => s.id).sort());
  assert.notDeepEqual(OFFERED, STOPS.slice(1).map((s) => s.id));
  let placed = startMap();
  assert.deepEqual(placed, ['sag-kulakcik']);
  const wrong = tapStop(placed, 'aort');
  assert.equal(wrong.ok, false);
  assert.deepEqual(wrong.placed, placed);
  assert.equal(wrong.hint, STOP_BY_ID['sag-karincik'].hint);
  for (const s of STOPS.slice(1)) {
    const r = tapStop(placed, s.id);
    assert.ok(r.ok, s.id);
    placed = r.placed;
  }
  assert.ok(mapDone(placed));
  assert.equal(tapStop(placed, 'aort').ok, false);
});

test("where Menti is on the map: rooms, and the parts of the two loops", () => {
  const heart = createHeart();
  const ids = heart.pieces.map((p) => p.id);
  assert.deepEqual(ids, ['sag-kulakcik', 'triküspit', 'sag-karincik', 'akciğer', 'sol-kulakcik', 'mitral', 'sol-karincik', 'aort']);
  assert.equal(stopAt('sag-karincik', ''), 'sag-karincik');
  assert.equal(stopAt('triküspit', 'vein'), null);
  assert.equal(stopAt('akciğer', 'artery'), 'akciger-atardamari');
  assert.equal(stopAt('akciğer', 'lung'), 'akciger-kilcallari');
  assert.equal(stopAt('akciğer', 'vein'), 'akciger-toplardamarlari');
  assert.equal(stopAt('aort', 'artery'), 'aort');
  assert.equal(stopAt('aort', 'body'), 'vucut-kilcallari');
  assert.equal(stopAt('aort', 'vein'), 'ana-toplardamarlar');
  // every stop can be reached
  const reach = new Set<string>();
  for (const p of heart.pieces) {
    if (p.kind === 'room') reach.add(String(stopAt(p.id, '')));
    else for (const z of p.zones) reach.add(String(stopAt(p.id, z.kind)));
  }
  for (const s of STOPS) assert.ok(reach.has(s.id), s.id);
});
