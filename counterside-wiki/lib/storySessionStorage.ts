// Browser privacy settings can disable sessionStorage even on a first-party page.
// Keep the current tab's navigation handoffs usable while the app stays mounted.
const fallback = new Map<string, string | null>();

export const storySessionStorage = {
  getItem(key: string) {
    if (fallback.has(key)) return fallback.get(key) ?? null;
    try { return window.sessionStorage.getItem(key); } catch { return null; }
  },
  setItem(key: string, value: string) {
    try {
      window.sessionStorage.setItem(key, value);
      fallback.delete(key);
    } catch { fallback.set(key, value); }
  },
  removeItem(key: string) {
    try {
      window.sessionStorage.removeItem(key);
      fallback.delete(key);
    } catch { fallback.set(key, null); }
  },
};
