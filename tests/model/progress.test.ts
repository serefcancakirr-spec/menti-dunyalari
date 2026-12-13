import test from 'node:test';
import assert from 'node:assert/strict';
import { clearProgress, emptyProgress, missionKey, PROGRESS_KEY, readProgress, saveProgress, withCard, withMission } from '../../src/game/progress';

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

test('the key is menti-dunyalari:progress:v1; nothing saved = empty progress', () => {
  assert.equal(PROGRESS_KEY, 'menti-dunyalari:progress:v1');
  assert.deepEqual(readProgress(memory()), { progress: emptyProgress(), readable: true });
  assert.deepEqual(readProgress(null), { progress: emptyProgress(), readable: true });
});

test('cards and missions are kept with the date they were first found', () => {
  const s = memory();
  let p = withCard(emptyProgress(), 'alyuvar', '2026-12-13T10:00:00.000Z');
  p = withCard(p, 'alyuvar', '2026-12-14T10:00:00.000Z');
  p = withMission(p, missionKey('11-biyoloji', 'ilk-damla'), '2026-12-13T10:05:00.000Z');
  assert.ok(saveProgress(s, p));
  const back = readProgress(s);
  assert.ok(back.readable);
  assert.deepEqual(back.progress.archive, { alyuvar: '2026-12-13T10:00:00.000Z' });
  assert.deepEqual(back.progress.missions, { '11-biyoloji/ilk-damla': '2026-12-13T10:05:00.000Z' });
  assert.deepEqual(JSON.parse(s.data.get(PROGRESS_KEY)!), { version: 1, missions: back.progress.missions, archive: back.progress.archive });
});

test('a value that cannot be read is never overwritten', () => {
  for (const bad of ['{oops', '{"version":2,"missions":{},"archive":{}}', '{"version":1,"missions":[],"archive":{}}', '{"version":1,"missions":{"a":5},"archive":{}}']) {
    const s = memory({ [PROGRESS_KEY]: bad });
    assert.equal(readProgress(s).readable, false, bad);
    assert.equal(saveProgress(s, withCard(emptyProgress(), 'alyuvar', 'x')), false);
    assert.equal(s.data.get(PROGRESS_KEY), bad);
  }
});

test('"İlerlememi sil" removes only this key', () => {
  const s = memory({ [PROGRESS_KEY]: '{"version":1,"missions":{},"archive":{"alyuvar":"x"}}', 'other-site': 'keep' });
  assert.ok(clearProgress(s));
  assert.equal(s.data.has(PROGRESS_KEY), false);
  assert.equal(s.data.get('other-site'), 'keep');
});

test('a browser that refuses storage does not break the game', () => {
  const refusing = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
  assert.equal(readProgress(refusing).readable, false);
  assert.equal(saveProgress(refusing, emptyProgress()), false);
  assert.equal(clearProgress(refusing), false);
});
