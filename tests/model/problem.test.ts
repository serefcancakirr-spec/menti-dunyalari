import test from 'node:test';
import assert from 'node:assert/strict';
import { problemOf } from '../../src/game/problem';

test('a game file that cannot be loaded asks for a page refresh (new version)', () => {
  for (const m of [
    'TypeError: Failed to fetch dynamically imported module: https://x/assets/GameCanvas-abc.js',
    'TypeError: Importing a module script failed.',
    'TypeError: error loading dynamically imported module',
  ]) {
    const p = problemOf('error', m);
    assert.equal(p.kind, 'update', m);
    assert.equal(p.title, 'Yeni sürüm var');
    assert.ok(p.detail.length > 0);
  }
});

test('any other error shows a short detail to pass on; a lost picture has none', () => {
  const p = problemOf('error', 'Error:   something\n broke');
  assert.equal(p.kind, 'error');
  assert.equal(p.title, 'Bir sorun oldu');
  assert.equal(p.detail, 'Error: something broke');
  assert.equal(problemOf('error', 'x'.repeat(500)).detail.length, 160);
  assert.equal(problemOf('error', '').detail, 'Bilinmeyen hata');
  const lost = problemOf('lost');
  assert.equal(lost.kind, 'lost');
  assert.equal(lost.title, 'Görüntü durdu');
  assert.equal(lost.detail, '');
  for (const q of [p, lost]) assert.ok(/Düşük kalitede/.test(q.text));
});
