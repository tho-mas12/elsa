import test from 'node:test';
import assert from 'node:assert/strict';
import { appendAudit, loadState, resetDemoData, STORAGE_KEYS, verifyRolePin } from '../src/store.js';

function makeStubStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('corrupt JSON in storage falls back to safe defaults with notice', () => {
  const stub = makeStubStorage({ [STORAGE_KEYS.ledger]: '{corrupt-json' });
  const state = loadState(stub);
  assert.ok(Array.isArray(state.ledger));
  assert.ok(state.notice.includes('Corrupt'));
});

test('resetDemoData writes clean defaults and verifyRolePin checks PINs', () => {
  const stub = makeStubStorage();
  const state = resetDemoData(stub);
  assert.ok(state.data.faculty.length >= 12);
  assert.equal(verifyRolePin('admin', '1234'), true);
  assert.equal(verifyRolePin('hod', '0000'), false);
  const log = appendAudit([], 'HOD', 'TEST', 'ok');
  assert.equal(log.length, 1);
});
