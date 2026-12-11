import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowDailyQuickStart } from './dailyQuickStart.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('shows quick start once per local calendar day for each browser', () => {
  const storage = createStorage();
  assert.equal(shouldShowDailyQuickStart(storage, new Date(2026, 11, 31, 0, 1)), true);
  assert.equal(shouldShowDailyQuickStart(storage, new Date(2026, 11, 31, 23, 59)), false);
  assert.equal(shouldShowDailyQuickStart(storage, new Date(2027, 0, 1, 0, 1)), true);
  assert.equal(shouldShowDailyQuickStart(createStorage(), new Date(2027, 0, 1)), true);
});

test('reports storage failures instead of claiming the date was saved', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('Storage unavailable'); } };
  assert.throws(() => shouldShowDailyQuickStart(storage), /Storage unavailable/);
});
