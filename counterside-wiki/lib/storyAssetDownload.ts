import {
  createSiteDownloadCache, getSiteDownloadCacheKey, readSiteDownload, saveSiteDownload,
  type AssetDownloadOptions, type SiteDownloadCategory,
} from "./siteDownloadCache.ts";

type DownloadedAsset = { blob: Blob | null; status: number; headers: Headers };
export type StoryDownloadCache = Map<string, DownloadedAsset>;

export class StoryAssetDownloadError extends Error {}

export function createStoryAssetDownload(
  sceneSignal?: AbortSignal,
  completed: StoryDownloadCache = new Map(),
  idleMs = 15000,
  category?: SiteDownloadCategory,
): typeof fetch {
  const getDownloadCache = category && createSiteDownloadCache(category);
  const pending = new Map<string, Promise<DownloadedAsset>>();
  const lanes = Array.from({ length: 6 }, () => Promise.resolve());
  let nextLane = 0;

  return async (input, init?: AssetDownloadOptions) => {
    const source = input instanceof Request ? input : undefined;
    const key = source?.url ?? String(input);
    const { expectedAssetBytes, ...requestInit } = init ?? {};
    const cacheMode = init?.cache ?? source?.cache;
    const signals = [sceneSignal, init?.signal, source?.signal]
      .filter((signal): signal is AbortSignal => Boolean(signal));
    const signal = AbortSignal.any(signals);
    signal.throwIfAborted();
    let request = pending.get(key);
    if (!request) {
      const cached = completed.get(key);
      if (cached) return new Response(cached.blob, cached);

      const lane = nextLane++ % lanes.length;
      request = lanes[lane].then(async () => {
        const managedKey = getDownloadCache && getSiteDownloadCacheKey(input, init);
        const cache = managedKey && await getDownloadCache?.();
        if (cache && managedKey && cacheMode !== "reload" && cacheMode !== "no-cache") {
          const saved = await readSiteDownload(cache, managedKey, expectedAssetBytes);
          signal.throwIfAborted();
          if (saved && await getDownloadCache?.()) {
            completed.set(key, saved);
            return saved;
          }
        }
        const file = key.split(/[?#]/u)[0];
        for (let attempt = 0; ; attempt++) {
          signal.throwIfAborted();
          const controller = new AbortController();
          const idleError = new StoryAssetDownloadError(`파일 전송이 멈췄습니다: ${file}`);
          let timer: ReturnType<typeof setTimeout> | undefined;
          const reset = () => {
            clearTimeout(timer);
            timer = setTimeout(() => controller.abort(idleError), idleMs);
          };
          reset();
          try {
            const response = await fetch(input, {
              ...requestInit,
              cache: managedKey ? "no-store" : attempt ? "reload" : cacheMode,
              signal: AbortSignal.any([signal, controller.signal]),
            });
            reset();
            const { status, headers } = response;
            if (!response.ok) {
              void response.body?.cancel().catch(() => undefined);
              if (status === 408 || status === 429 || status >= 500) {
                throw new StoryAssetDownloadError(`파일 요청 실패 (HTTP ${status}): ${file}`);
              }
              return { blob: null, status, headers };
            }
            const reader = response.body?.getReader();
            const chunks: Uint8Array<ArrayBuffer>[] = [];
            if (reader) {
              try {
                for (;;) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  if (value.byteLength > 0) {
                    reset();
                    chunks.push(value);
                  }
                }
              } finally {
                reader.releaseLock();
              }
            }
            signal.throwIfAborted();
            controller.signal.throwIfAborted();
            const asset = {
              blob: response.body ? new Blob(chunks, { type: headers.get("content-type") ?? "" }) : null,
              status,
              headers,
            };
            clearTimeout(timer);
            if (cache && managedKey && await getDownloadCache?.()) {
              await saveSiteDownload(cache, managedKey, asset, expectedAssetBytes);
              signal.throwIfAborted();
            }
            completed.set(key, asset);
            return asset;
          } catch (error) {
            signal.throwIfAborted();
            if (attempt > 0) {
              if (controller.signal.aborted) throw idleError;
              if (error instanceof StoryAssetDownloadError) throw error;
              throw new StoryAssetDownloadError(`파일을 다운로드하지 못했습니다: ${file}`);
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }).finally(() => pending.delete(key));
      pending.set(key, request);
      lanes[lane] = request.then(() => undefined, () => undefined);
    }
    const asset = await request;
    signal.throwIfAborted();
    return new Response(asset.blob, asset);
  };
}
