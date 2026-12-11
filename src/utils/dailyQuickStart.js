const STORAGE_KEY = 'page-builder-quick-start-date';

export function shouldShowDailyQuickStart(storage, now = new Date()) {
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  if (storage.getItem(STORAGE_KEY) === today) return false;
  storage.setItem(STORAGE_KEY, today);
  return true;
}
