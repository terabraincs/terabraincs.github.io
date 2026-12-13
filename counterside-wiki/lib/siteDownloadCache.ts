const cacheNames = {
  spine: "counterside-downloads-spine",
  story: "counterside-downloads-story",
  minigame: "counterside-downloads-minigame",
} as const;

export type SiteDownloadCategory = keyof typeof cacheNames;
export type AssetDownloadOptions = RequestInit & { expectedAssetBytes?: number };

const revision: Record<SiteDownloadCategory, number> = { spine: 0, story: 0, minigame: 0 };
const savedAtHeader = "x-counterside-saved-at";
const savedBytesHeader = "x-counterside-saved-bytes";
const maxAgeMs = 24 * 60 * 60 * 1000;

type SavedAsset = { blob: Blob | null; status: number; headers: Headers };

export function createSiteDownloadCache(category: SiteDownloadCategory) {
  const initialRevision = revision[category];
  const opened = Promise.resolve().then(() => globalThis.caches?.open(cacheNames[category])).catch(() => undefined);
  return async () => {
    const cache = await opened;
    return revision[category] === initialRevision ? cache : undefined;
  };
}

export async function getSiteDownloadBytes(category: SiteDownloadCategory) {
  const storage = globalThis.caches;
  const name = cacheNames[category];
  if (!(await storage.has(name))) return 0;

  const cache = await storage.open(name);
  const entries = await cache.matchAll();
  let total = 0;
  for (const entry of entries) {
    const bytes = Number(entry.headers.get(savedBytesHeader));
    if (Number.isSafeInteger(bytes) && bytes > 0) total += bytes;
    void entry.body?.cancel().catch(() => undefined);
  }
  return total;
}

export async function deleteSiteDownloadCache(category: SiteDownloadCategory) {
  revision[category]++;
  const storage = globalThis.caches;
  const name = cacheNames[category];
  if (!(await storage.has(name))) return false;
  const cache = await storage.open(name);
  const hasFiles = (await cache.keys()).length > 0;
  const deleted = await storage.delete(name);
  return deleted && hasFiles;
}

export function getSiteDownloadCacheKey(input: RequestInfo | URL, init?: RequestInit) {
  const request = input instanceof Request ? input : undefined;
  const cacheMode = init?.cache ?? request?.cache;
  if ((init?.method ?? request?.method ?? "GET").toUpperCase() !== "GET"
    || cacheMode === "no-store" || cacheMode === "only-if-cached"
    || new Headers(init?.headers ?? request?.headers).has("range")) return;

  const source = request?.url ?? String(input);
  const baseUrl = globalThis.location?.href;
  if (!URL.canParse(source, baseUrl)) return;
  const url = new URL(source, baseUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") return;
  // Read ZIP and video indexes afresh so their asset lists and sizes stay current.
  if (/(?:^|[/-])index\.json$/u.test(url.pathname)) return;
  url.hash = "";
  return url.href;
}

export async function readSiteDownload(cache: Cache, key: string, expectedBytes?: number): Promise<SavedAsset | undefined> {
  try {
    const response = await cache.match(key);
    if (!response) return;
    const savedAt = Number(response.headers.get(savedAtHeader));
    // Theme parts are content-addressed. Keep them until story data is cleared.
    const immutableTheme = /\/site-runtime\/parts\/story-themes\/[a-f0-9]{64}\.(zip|bin)$/u.test(key);
    if (!savedAt || (!immutableTheme && Date.now() - savedAt >= maxAgeMs)) return;
    if (expectedBytes !== undefined && Number(response.headers.get(savedBytesHeader)) !== expectedBytes) return;
    const headers = new Headers(response.headers);
    headers.delete(savedAtHeader);
    headers.delete(savedBytesHeader);
    return { blob: await response.blob(), status: response.status, headers };
  } catch {
    // A browser storage failure falls back to the normal download.
  }
}

export async function saveSiteDownload(cache: Cache, key: string, asset: SavedAsset, expectedBytes?: number) {
  if (asset.status !== 200 || !asset.blob?.size || (expectedBytes !== undefined && asset.blob.size !== expectedBytes)
    || /(?:^|,)\s*(?:no-store|private)\b/iu.test(asset.headers.get("cache-control") ?? "")) return;
  const headers = new Headers(asset.headers);
  headers.set(savedAtHeader, String(Date.now()));
  headers.set(savedBytesHeader, String(asset.blob.size));
  await cache.put(key, new Response(asset.blob, { headers })).catch(() => undefined);
}
