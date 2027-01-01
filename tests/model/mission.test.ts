import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHeart } from '../../src/game/heart';
import { CARDS, DORT_ODA, firstStep, goalReached, HEART_NOTES, ILK_DAMLA, kindOfStep, missionById, MISSIONS, SCAN_RANGE, SCAN_SECONDS, scanProgress, scanSpeed, targetDistance } from '../../src/game/mission';

test('"İlk Damla": the four parts of blood in order, one card each, in the 11th grade Biology world', () => {
  assert.equal(ILK_DAMLA.world, '11-biyoloji');
  assert.equal(ILK_DAMLA.name, 'İlk Damla');
  assert.deepEqual(ILK_DAMLA.steps.map((s) => s.card), ['alyuvar', 'akyuvar', 'trombosit', 'plazma']);
  assert.deepEqual(ILK_DAMLA.steps.map((_, i) => kindOfStep(ILK_DAMLA, i)), ['red', 'white', 'platelet', 'plasma']);
  assert.equal(kindOfStep(ILK_DAMLA, 4), null);
  assert.deepEqual(MISSIONS.map((m) => m.id), ['ilk-damla', 'dort-oda', 'nefes-teslimati', 'kas-acil-durumu', 'tam-tur', 'batmayan-ayakkabi', 'derinlik', 'baraj-ve-su-kulesi', 'acik-hava-basinci', 'kaldirma-kuvveti', 'arsimet-ilkesi', 'bernoulli-ilkesi']);
  assert.equal(missionById('dort-oda'), DORT_ODA);
  assert.equal(ILK_DAMLA.scene, 'vessel');
  assert.equal(ILK_DAMLA.next, 'Sıradaki görev: Dört Oda');
  for (const s of ILK_DAMLA.steps) assert.ok(s.task.length > 5 && s.hint.length > 20);
});

test('card texts are the ones the teacher approved', () => {
  assert.equal(CARDS.alyuvar.text, 'Ortası iki yandan çukur bir disktir; bu şekil yüzeyini genişletir. Memelilerde çekirdeği yoktur. İçindeki hemoglobin oksijeni akciğerden dokulara taşır.');
  assert.equal(CARDS.akyuvar.text, 'Çekirdeklidir. Vücudu mikroplara karşı savunur. Gerekince damar duvarından çıkıp dokuya geçebilir.');
  assert.equal(CARDS.trombosit.text, 'Tam bir hücre değil, hücre parçasıdır. Damar yaralanınca bir araya gelir ve kanın pıhtılaşmasına yardım eder.');
  assert.equal(CARDS.plazma.text, 'Kanın sıvı kısmıdır, büyük bölümü sudur. Besinleri, hormonları, atıkları ve ısıyı taşır.');
  assert.ok(ILK_DAMLA.summary.includes('homeostazi'));
});

test('the outcome code and its text are the official ones (11th grade Biology and 9th grade Physics frame plans)', () => {
  // (the test runs from tests/out, the lists are in tests/data)
  const read = (f: string) => (JSON.parse(readFileSync(join(__dirname, '..', 'data', f), 'utf8')) as { outcomes: { code: string; cikti: string }[] }).outcomes;
  const lists: Record<string, { code: string; cikti: string }[]> = { '11-biyoloji': read('biy11-outcomes.json'), '9-fizik': read('fiz9-outcomes.json') };
  for (const m of MISSIONS) {
    const list = lists[m.world];
    const o = list.find((x) => x.code === m.outcome.code);
    assert.ok(o, `${m.id}: code is in the official list`);
    assert.equal(o!.cikti, m.outcome.text);
  }
  assert.equal(MISSIONS.find((m) => m.id === 'nefes-teslimati')!.outcome.code, 'BİY.11.2.7');
  for (const m of MISSIONS) assert.ok(!JSON.stringify(m).includes('onaylı'));
});

test('scanning (after the tablet test): fills in 0.8 s of holding near a target, empties slowly', () => {
  assert.equal(SCAN_SECONDS, 0.8);
  let p = 0;
  for (let i = 0; i < 7; i++) p = scanProgress(p, true, 0.1);
  assert.ok(p < 1);
  p = scanProgress(p, true, 0.1);
  assert.ok(Math.abs(p - 1) < 1e-9);
  // let go halfway: after half a second three quarters are still there, a new press goes on from there
  const half = scanProgress(scanProgress(0.5, false, 0.25), false, 0.25);
  assert.ok(Math.abs(half - 0.25) < 1e-9);
  assert.equal(scanProgress(1, false, 0.25), 0.875);
  assert.equal(scanProgress(0.1, false, 0.25), 0);
  // a very slow frame counts at most a quarter of a second
  assert.ok(Math.abs(scanProgress(0, true, 5) - 0.25 / 0.8) < 1e-9);
});

test('a cell can be the target from far ahead until a little behind; scanning reaches 4.5 units', () => {
  assert.equal(targetDistance(40, 0, 0), null);
  assert.equal(targetDistance(-6, 0, 0), null);
  assert.equal(targetDistance(-4, 0, 0), 4);
  assert.equal(targetDistance(3, 4, 0), 5);
  assert.equal(SCAN_RANGE, 4.5);
  assert.ok(targetDistance(-3, 2.5, 1.5)! <= SCAN_RANGE);
});

test('while scanning a close target Menti swims at its speed; "Hızlan" and plasma are not slowed', () => {
  const base = { holding: true, boosting: false, inRange: true, kind: 'white' as const, cellFlow: 0.5 };
  assert.equal(scanSpeed(6.75, 5, base), 2.5);
  assert.equal(scanSpeed(6.75, 5, { ...base, holding: false }), 6.75);
  assert.equal(scanSpeed(11.5, 5, { ...base, boosting: true }), 11.5);
  assert.equal(scanSpeed(6.75, 5, { ...base, inRange: false }), 6.75); // far away: Menti still catches up
  assert.equal(scanSpeed(6.75, 5, { ...base, kind: 'plasma' }), 6.75);
  assert.equal(scanSpeed(6.75, 5, { ...base, kind: null }), 6.75);
  assert.equal(scanSpeed(6.75, 5, { ...base, kind: 'red', cellFlow: 0.9 }), 4.5);
});

test('a mission goes on from the first card not found yet; all found = play again from the start', () => {
  assert.equal(firstStep(ILK_DAMLA, () => false), 0);
  assert.equal(firstStep(ILK_DAMLA, (id) => id === 'alyuvar' || id === 'akyuvar'), 2);
  assert.equal(firstStep(ILK_DAMLA, () => true), 0);
});

test('"Dört Oda": the blood\'s way through the four rooms of the heart, one card each, then the valves', () => {
  assert.equal(DORT_ODA.world, '11-biyoloji');
  assert.equal(DORT_ODA.number, 2);
  assert.equal(DORT_ODA.scene, 'heart');
  assert.equal(DORT_ODA.question, 'Kan kalpte hangi yolu izler?');
  assert.equal(DORT_ODA.outcome.code, 'BİY.11.2.6');
  assert.deepEqual(DORT_ODA.steps.map((s) => s.card), ['sag-kulakcik', 'sag-karincik', 'sol-kulakcik', 'sol-karincik', 'kapakciklar']);
  assert.deepEqual(
    DORT_ODA.steps.map((s) => s.goal),
    [{ enter: 'sag-kulakcik' }, { enter: 'sag-karincik' }, { enter: 'sol-kulakcik' }, { enter: 'sol-karincik' }, { pass: 'lv-ao' }],
  );
  // every goal exists in the heart; no step wants a scan
  const heart = createHeart();
  const exits = Object.values(heart.rooms).flatMap((r) => r.exits.map((e) => e.id));
  for (const s of DORT_ODA.steps) {
    const g = s.goal!;
    assert.ok('enter' in g ? !!heart.rooms[g.enter] : 'pass' in g && exits.includes(g.pass));
  }
  assert.deepEqual(DORT_ODA.steps.map((_, i) => kindOfStep(DORT_ODA, i)), [null, null, null, null, null]);
  for (const s of DORT_ODA.steps) assert.ok(s.task.length > 5 && s.hint.length > 20);
  assert.ok(DORT_ODA.summary.includes('Küçük dolaşım') && DORT_ODA.summary.includes('Büyük dolaşım') && DORT_ODA.summary.includes('homeostazi'));
});

test('heart card texts are the ones the teacher approved (16 Dec 2026)', () => {
  assert.equal(CARDS['sag-kulakcik'].text, 'Vücuttan dönen oksijeni az kan, üst ve alt ana toplardamarlarla buraya gelir.');
  assert.equal(CARDS['sag-karincik'].text, 'Kanı akciğer atardamarıyla akciğerlere pompalar. Akciğerde kan oksijen alır, karbondioksit verir (küçük dolaşım).');
  assert.equal(CARDS['sol-kulakcik'].text, 'Akciğerlerden gelen oksijence zengin kan, akciğer toplardamarlarıyla buraya gelir.');
  assert.equal(CARDS['sol-karincik'].text, 'Kanı aort ile bütün vücuda pompalar (büyük dolaşım). Duvarı kalbin en kalın duvarıdır.');
  assert.equal(CARDS.kapakciklar.text, 'Kulakçık ile karıncık arasında ve karıncıkların çıkışında bulunur. Kanın tek yönde akmasını sağlar.');
  assert.equal(
    HEART_NOTES.sound,
    "Duyduğun 'lüp-dup' sesi kapakçıkların kapanma sesidir: 'lüp'te kulakçık ile karıncık arasındaki kapakçıklar, 'dup'ta atardamar kapakçıkları kapanır.",
  );
  // card ids are unique across the missions (one archive for the world)
  const ids = MISSIONS.flatMap((m) => m.steps.map((s) => s.card));
  assert.equal(new Set(ids).size, ids.length);
});

test('a heart step is done only by entering its room or passing its exit', () => {
  const [enterRa, , , , passAorta] = DORT_ODA.steps;
  assert.ok(goalReached(enterRa, { type: 'enter', room: 'sag-kulakcik' }));
  assert.ok(!goalReached(enterRa, { type: 'enter', room: 'sag-karincik' }));
  assert.ok(!goalReached(enterRa, { type: 'pass', exitId: 'ra-rv' }));
  assert.ok(goalReached(passAorta, { type: 'pass', exitId: 'lv-ao' }));
  assert.ok(!goalReached(passAorta, { type: 'wrong', exitId: 'lv-pa' }));
  assert.ok(!goalReached(ILK_DAMLA.steps[0], { type: 'enter', room: 'sag-kulakcik' }));
  assert.ok(!goalReached(undefined, { type: 'enter', room: 'sag-kulakcik' }));
});
