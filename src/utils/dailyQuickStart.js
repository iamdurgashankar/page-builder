const STORAGE_KEY = 'page-builder-quick-start-date';

const localDate = (date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export function shouldShowDailyQuickStart(storage, now = new Date()) {
  const today = localDate(now);
  if (storage.getItem(STORAGE_KEY) === today) return false;
  storage.setItem(STORAGE_KEY, today);
  return true;
}

export function watchDailyQuickStart({ win, doc, onDue, isBlocked, onError, memory, now = () => new Date() }) {
  let timer;
  const check = () => {
    if (doc.visibilityState === 'hidden' || isBlocked()) return;
    const date = now();
    const today = localDate(date);
    if (memory.date === today) return;
    let due;
    try {
      due = shouldShowDailyQuickStart(win.localStorage, date);
    } catch (error) {
      onError(error);
      due = true;
    }
    memory.date = today;
    if (due) onDue();
  };
  const schedule = () => {
    win.clearTimeout(timer);
    const date = now();
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    timer = win.setTimeout(() => {
      check();
      schedule();
    }, Math.max(1, midnight.getTime() - date.getTime()));
  };
  const onActivity = () => {
    check();
    schedule();
  };
  doc.addEventListener('visibilitychange', onActivity);
  win.addEventListener('focus', onActivity);
  win.addEventListener('pageshow', onActivity);
  onActivity();
  return {
    check,
    dispose: () => {
      win.clearTimeout(timer);
      doc.removeEventListener('visibilitychange', onActivity);
      win.removeEventListener('focus', onActivity);
      win.removeEventListener('pageshow', onActivity);
    },
  };
}
