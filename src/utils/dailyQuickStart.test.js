import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowDailyQuickStart, watchDailyQuickStart } from './dailyQuickStart.js';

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

function createMonitorEnvironment(start) {
  let time = start;
  let nextId = 0;
  const timers = new Map();
  const listeners = () => {
    const callbacks = new Map();
    return {
      addEventListener: (type, callback) => callbacks.set(type, callback),
      removeEventListener: (type) => callbacks.delete(type),
      dispatch: (type) => callbacks.get(type)?.(),
    };
  };
  const win = {
    ...listeners(),
    localStorage: createStorage(),
    setTimeout: (callback, delay) => { const id = ++nextId; timers.set(id, { callback, delay }); return id; },
    clearTimeout: (id) => timers.delete(id),
  };
  const doc = { ...listeners(), visibilityState: 'visible' };
  return {
    win, doc,
    now: () => time,
    setTime: (date) => { time = date; },
    fireTimer: () => {
      const [id, timer] = timers.entries().next().value;
      timers.delete(id);
      timer.callback();
    },
    getTimers: () => [...timers.values()],
  };
}

test('an open tab shows Quick Start at local midnight and only once per day', () => {
  const env = createMonitorEnvironment(new Date(2026, 11, 31, 23, 59));
  let shown = 0;
  const monitor = watchDailyQuickStart({
    ...env, onDue: () => shown++, isBlocked: () => false, onError: assert.fail, memory: {},
  });
  assert.equal(shown, 1);
  assert.equal(env.getTimers()[0].delay, 60000);
  env.win.dispatch('focus');
  assert.equal(shown, 1);
  env.setTime(new Date(2027, 0, 1));
  env.fireTimer();
  assert.equal(shown, 2);
  env.doc.dispatch('visibilitychange');
  assert.equal(shown, 2);
  monitor.dispose();
  assert.equal(env.getTimers().length, 0);
});

test('a background or restored tab waits until it becomes visible on the new day', () => {
  const env = createMonitorEnvironment(new Date(2026, 11, 31, 23, 59));
  let shown = 0;
  const monitor = watchDailyQuickStart({
    ...env, onDue: () => shown++, isBlocked: () => false, onError: assert.fail, memory: {},
  });
  env.doc.visibilityState = 'hidden';
  env.setTime(new Date(2027, 0, 1));
  env.fireTimer();
  assert.equal(shown, 1);
  env.doc.visibilityState = 'visible';
  env.doc.dispatch('visibilitychange');
  assert.equal(shown, 2);
  env.setTime(new Date(2027, 0, 2));
  env.win.dispatch('pageshow');
  assert.equal(shown, 3);
  monitor.dispose();
});

test('defers Quick Start while paste content is open and handles unavailable storage once per day', () => {
  const env = createMonitorEnvironment(new Date(2026, 11, 31));
  let blocked = true;
  let shown = 0;
  let errors = 0;
  env.win.localStorage = { getItem: () => { throw new Error('Unavailable'); } };
  const monitor = watchDailyQuickStart({
    ...env, onDue: () => shown++, isBlocked: () => blocked, onError: () => errors++, memory: {},
  });
  assert.equal(shown, 0);
  blocked = false;
  monitor.check();
  env.win.dispatch('focus');
  assert.equal(shown, 1);
  assert.equal(errors, 1);
  monitor.dispose();
});

test('unfinished work defers the daily prompt until a later check after it is saved', () => {
  const env = createMonitorEnvironment(new Date(2026, 11, 31, 23, 59));
  let dirty = true;
  let shown = 0;
  const monitor = watchDailyQuickStart({
    ...env, onDue: () => shown++, isBlocked: () => dirty, onError: assert.fail, memory: {},
  });
  assert.equal(shown, 0);
  assert.equal(env.win.localStorage.getItem('page-builder-quick-start-date'), null);
  env.setTime(new Date(2027, 0, 1));
  env.fireTimer();
  assert.equal(shown, 0);
  assert.equal(env.win.localStorage.getItem('page-builder-quick-start-date'), null);
  dirty = false;
  env.win.dispatch('focus');
  assert.equal(shown, 1);
  env.win.dispatch('focus');
  assert.equal(shown, 1);
  monitor.dispose();
});
