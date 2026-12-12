export const siteAudioCategories = ["bgm", "sfx", "voice", "video"] as const;

export type SiteAudioCategory = (typeof siteAudioCategories)[number];
export type SiteAudioLevel = "master" | SiteAudioCategory;
type SiteAudioLevels = Readonly<Record<SiteAudioLevel, number>>;

const storageKey = "counterside-site-audio";
const defaults: SiteAudioLevels = Object.freeze({ master: 1, bgm: 1, sfx: 1, voice: 1, video: 1 });
const listeners = new Set<() => void>();
let levels = defaults;
let loaded = false;

function normalizeLevel(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, 0), 1)
    : 1;
}

function readLevels(serialized: string | null): SiteAudioLevels {
  try {
    const stored = JSON.parse(serialized ?? "null") as Partial<SiteAudioLevels> | null;
    return {
      master: normalizeLevel(stored?.master),
      bgm: normalizeLevel(stored?.bgm),
      sfx: normalizeLevel(stored?.sfx),
      voice: normalizeLevel(stored?.voice),
      video: normalizeLevel(stored?.video),
    };
  } catch {
    return defaults;
  }
}

function notify() {
  for (const listener of listeners) listener();
}

export function getSiteAudioLevels() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      levels = readLevels(window.localStorage.getItem(storageKey));
    } catch {
      // Audio settings still work for the current page if storage is disabled.
    }
    window.addEventListener("storage", (event) => {
      if ((event.key === storageKey || event.key === null) && event.storageArea === window.localStorage) {
        levels = readLevels(event.newValue);
        notify();
      }
    });
  }
  return levels;
}

export function getDefaultSiteAudioLevels() {
  return defaults;
}

export function subscribeToSiteAudio(listener: () => void) {
  getSiteAudioLevels();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setSiteAudioLevel(level: SiteAudioLevel, value: number) {
  const current = getSiteAudioLevels();
  const normalized = normalizeLevel(value);
  if (current[level] === normalized) return;
  levels = { ...current, [level]: normalized };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(levels));
  } catch {
    // Keep the in-memory value when storage is unavailable.
  }
  notify();
}

export function getSiteAudioGain(category: SiteAudioCategory) {
  const current = getSiteAudioLevels();
  return current.master * current[category];
}
