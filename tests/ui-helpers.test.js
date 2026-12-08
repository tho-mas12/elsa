import test from 'node:test';
import assert from 'node:assert/strict';
import { avatarTone, easeOutCubic, formatCount, initials } from '../src/uiHelpers.js';

test('initials extracts clean 2-letter initials from academic names', () => {
  assert.equal(initials('Dr. M. Arockiam'), 'MA');
  assert.equal(initials('Prof. S. Ramesh'), 'SR');
  assert.equal(initials('Arun'), 'AR');
  assert.equal(initials(''), '?');
});

test('avatarTone deterministically maps names to existing palette tones', () => {
  const t1 = avatarTone('Prof. S. Ramesh');
  const t2 = avatarTone('Prof. S. Ramesh');
  assert.equal(t1, t2);
  assert.match(t1, /^tone-(ocean|teal|navy|amber|emerald)$/);
});

test('formatCount formats finite numbers and guards NaN', () => {
  assert.equal(formatCount(1240), '1,240');
  assert.equal(formatCount(Number.NaN), '0');
});

test('easeOutCubic clamps [0,1] and eases smoothly', () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.5) > 0.8);
});
