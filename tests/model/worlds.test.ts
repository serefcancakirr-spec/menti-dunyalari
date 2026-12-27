import test from 'node:test';
import assert from 'node:assert/strict';
import { canEnter, GAME_TYPES, GRADES, queryOf, routeFromQuery, SUBJECTS, WORLDS, worldById, worldsOf } from '../../src/game/worlds';

test('21 worlds: grades 9, 10, 11 × the 7 subjects, in card order', () => {
  assert.deepEqual(GRADES, ['9', '10', '11']);
  assert.deepEqual(
    SUBJECTS.map((s) => s.name),
    ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Türk Dili ve Edebiyatı'],
  );
  assert.equal(WORLDS.length, 21);
  assert.equal(new Set(WORLDS.map((w) => w.id)).size, 21);
  for (const g of GRADES) assert.deepEqual(worldsOf(g).map((w) => w.subject), SUBJECTS.map((s) => s.id));
});

test('every subject has one of the five game types and its MEB outcome code prefix', () => {
  assert.deepEqual(Object.keys(GAME_TYPES), ['kesif', 'laboratuvar', 'bulmaca', 'zaman', 'hikaye']);
  for (const s of SUBJECTS) assert.ok(GAME_TYPES[s.type], s.id);
  assert.deepEqual(SUBJECTS.map((s) => s.code), ['MAT', 'FİZ', 'KİM', 'BİY', 'TAR', 'COĞ', 'TDE']);
  const type = Object.fromEntries(SUBJECTS.map((s) => [s.id, s.type]));
  assert.equal(type.biyoloji, 'kesif');
  assert.equal(type.matematik, 'bulmaca');
  assert.equal(type.fizik, 'laboratuvar');
  assert.equal(type.tarih, 'zaman');
  assert.equal(type.edebiyat, 'hikaye');
});

test('open: 9th grade Physics "Akışkanlar" (laboratory) and 11th grade Biology "Dolaşım"; the rest are "Yakında"', () => {
  const open = WORLDS.filter(canEnter);
  assert.deepEqual(open.map((w) => w.id), ['9-fizik', '11-biyoloji']);
  assert.ok(open.every((w) => w.status === 'open'));
  assert.deepEqual(open.map((w) => w.topic), ['Akışkanlar', 'Dolaşım']);
  assert.equal(open[0].type, 'laboratuvar');
  assert.ok(WORLDS.filter((w) => !['9-fizik', '11-biyoloji'].includes(w.id)).every((w) => w.status === 'soon' && !w.topic));
});

test('the address chooses a grade or opens a world; anything else shows the worlds', () => {
  assert.deepEqual(routeFromQuery(''), { screen: 'hub', grade: null });
  assert.deepEqual(routeFromQuery('?sinif=10'), { screen: 'hub', grade: '10' });
  assert.deepEqual(routeFromQuery('?sinif=12'), { screen: 'hub', grade: null });
  const r = routeFromQuery('?dunya=11-biyoloji');
  assert.equal(r.screen, 'world');
  assert.equal(r.screen === 'world' && r.world.id, '11-biyoloji');
  assert.deepEqual(routeFromQuery('?dunya=11-BIYOLOJI').screen, 'world');
  // a world that is not open yet shows its grade instead
  assert.deepEqual(routeFromQuery('?dunya=10-fizik'), { screen: 'hub', grade: '10' });
  assert.equal(routeFromQuery('?dunya=9-fizik').screen, 'world');
  assert.deepEqual(routeFromQuery('?dunya=yok'), { screen: 'hub', grade: null });
  assert.deepEqual(routeFromQuery('?gorunum=b&menti=2'), { screen: 'hub', grade: null });
  assert.equal(queryOf({ screen: 'hub', grade: null }), '');
  assert.equal(queryOf({ screen: 'hub', grade: '11' }), '?sinif=11');
  assert.equal(queryOf({ screen: 'world', world: worldById('11-biyoloji')! }), '?dunya=11-biyoloji');
});
