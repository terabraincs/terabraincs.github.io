import { loadCloudflareStoryAudioSources } from "@/lib/cloudflareStoryAudio";
import { getCloudflareMusicUrl } from "@/lib/cloudflareDirectAssets";
import { setSiteMediaSource } from "@/lib/siteMediaVolume";

type StoryAudioCacheEntry = {
  source: HTMLAudioElement;
  loaded: Promise<boolean>;
  objectUrl?: string;
};

const storyAudioCache = new Map<string, StoryAudioCacheEntry>();
// STV-AUD-003: these sources are deliberately kept across scene-cache
// replacement after the chronicle root has prepared them. The set is scoped to
// the current document and stays empty on a direct Reader entry.
const retainedStoryAudioUrls = new Set<string>();
let storyAudioSourceSequence = 0;
let storyAudioPlaySequence = 0;

function syncStoryAudioCacheDiagnostics() {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.dataset.storyAudioCacheSize = String(
    storyAudioCache.size,
  );
  document.documentElement.dataset.storyAudioCacheRetainedCount = String(
    retainedStoryAudioUrls.size,
  );
  document.documentElement.dataset.storyAudioCacheSourceSequence = String(
    storyAudioSourceSequence,
  );
}

function attachStoryAudioPlayDiagnostics(audio: HTMLAudioElement) {
  audio.addEventListener("play", () => {
    // STV-AUD-001 browser parity probe: record the value actually accepted by
    // HTMLMediaElement, including float32 client-style source gains.
    storyAudioPlaySequence += 1;
    document.documentElement.dataset.storyAudioPlaySequence = String(
      storyAudioPlaySequence,
    );
    document.documentElement.dataset.storyLastAudioSrc =
      audio.currentSrc || audio.src;
    document.documentElement.dataset.storyLastAudioVolume =
      audio.volume.toFixed(9);
    document.documentElement.dataset.storyLastAudioLoop = String(audio.loop);
  });

  return audio;
}

function normalizeAudioUrl(path: string) {
  if (!path || typeof window === "undefined") {
    return "";
  }

  return new URL(path, window.location.href).href;
}

function getStoryAudioCacheEntry(path: string, hosted?: Blob | string) {
  const url = normalizeAudioUrl(path);

  if (!url) {
    return null;
  }

  const cached = storyAudioCache.get(url);

  if (cached) {
    return cached;
  }

  const source = new Audio();
  const objectUrl = hosted instanceof Blob ? URL.createObjectURL(hosted) : undefined;
  const musicPrefix = "/assets/sound/music/";
  const pathName = new URL(url).pathname;
  const musicUrl = pathName.startsWith(musicPrefix)
    ? getCloudflareMusicUrl(pathName.slice(musicPrefix.length))
    : null;
  const original = typeof hosted === "string" ? hosted : objectUrl ?? musicUrl;
  source.preload = musicUrl ? "metadata" : "auto";
  const loaded = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ready: boolean) => {
      if (settled) {
        return;
      }

      settled = true;
      resolve(ready);
    };
    const handleReady = () => finish(true);
    const handleError = () => {
      if (original && source.src !== url) {
        source.addEventListener("error", () => finish(false), { once: true });
        setSiteMediaSource(source, url);
        source.load();
      } else finish(false);
    };

    source.addEventListener(musicUrl ? "loadedmetadata" : "canplaythrough", handleReady, { once: true });
    source.addEventListener("error", handleError, { once: true });
    setSiteMediaSource(source, original ?? url);
    source.load();

    if (source.readyState >= (musicUrl ? HTMLMediaElement.HAVE_METADATA : HTMLMediaElement.HAVE_ENOUGH_DATA)) {
      queueMicrotask(handleReady);
    }
  });
  const entry = { source, loaded, objectUrl };
  storyAudioCache.set(url, entry);
  storyAudioSourceSequence += 1;
  syncStoryAudioCacheDiagnostics();
  return entry;
}

function normalizeStoryAudioUrls(paths: Iterable<string>) {
  return new Set(
    [...paths]
      .map(normalizeAudioUrl)
      .filter((url): url is string => Boolean(url)),
  );
}

async function loadStoryAudioUrls(urls: ReadonlySet<string>, sceneId?: string, signal?: AbortSignal) {
  const hosted = await loadCloudflareStoryAudioSources([...urls].filter(url => !storyAudioCache.has(url)), sceneId);
  signal?.throwIfAborted();
  const entries = [...urls]
    .map(url => getStoryAudioCacheEntry(url, hosted.get(url)))
    .filter((entry): entry is StoryAudioCacheEntry => Boolean(entry));
  const results = await Promise.all(entries.map((entry) => entry.loaded));

  return {
    failed: results.filter((ready) => !ready).length,
    total: entries.length,
  };
}

export function preloadRetainedStoryAudioUrls(paths: Iterable<string>) {
  const urls = normalizeStoryAudioUrls(paths);

  for (const url of urls) {
    retainedStoryAudioUrls.add(url);
  }
  syncStoryAudioCacheDiagnostics();

  return loadStoryAudioUrls(urls);
}

export async function preloadStoryAudioUrls(paths: Iterable<string>, sceneId?: string, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const urls = normalizeStoryAudioUrls(paths);

  for (const [url, entry] of storyAudioCache) {
    if (urls.has(url) || retainedStoryAudioUrls.has(url)) {
      continue;
    }

    entry.source.removeAttribute("src");
    entry.source.load();
    if (entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
    storyAudioCache.delete(url);
  }
  syncStoryAudioCacheDiagnostics();

  return loadStoryAudioUrls(urls, sceneId, signal);
}

export async function prepareStorySceneAudio(paths: Iterable<string>, sceneId: string, sceneSignal: AbortSignal, download: typeof fetch) {
  const controller = new AbortController();
  const signal = AbortSignal.any([sceneSignal, controller.signal]);
  const urls = normalizeStoryAudioUrls(paths);
  const missing = [...urls].filter(url => !storyAudioCache.get(url)?.objectUrl);
  const hosted = await loadCloudflareStoryAudioSources(missing, sceneId, download);
  const prepared = new Map<string, StoryAudioCacheEntry>();
  const release = (entry: StoryAudioCacheEntry) => {
    entry.source.removeAttribute("src");
    entry.source.load();
    if (entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
  };
  const discard = () => {
    for (const entry of prepared.values()) release(entry);
    prepared.clear();
  };
  try {
    await Promise.all(missing.map(async url => {
      signal.throwIfAborted();
      const path = new URL(url).pathname;
      const musicPrefix = "/assets/sound/music/";
      const music = path.startsWith(musicPrefix)
        ? getCloudflareMusicUrl(decodeURIComponent(path.slice(musicPrefix.length)))
        : null;
      const source = hosted.get(url) ?? music ?? url;
      const blob = source instanceof Blob ? source : await download(source, { signal }).then(async response => {
        if (!response.ok) throw new Error(`음원 요청 실패 (HTTP ${response.status}): ${path}`);
        return response.blob();
      });
      signal.throwIfAborted();
      if (!blob.size) throw new Error(`빈 음원: ${path}`);
      const objectUrl = URL.createObjectURL(blob);
      const audio = new Audio();
      const ready = new Promise<boolean>((resolve, reject) => {
        const finish = (error?: unknown) => {
          window.clearTimeout(timer);
          audio.removeEventListener("canplaythrough", loaded);
          audio.removeEventListener("error", failed);
          signal.removeEventListener("abort", aborted);
          if (error) reject(error);
          else resolve(true);
        };
        const loaded = () => finish();
        const failed = () => finish(new Error(`음원 디코딩 실패: ${path}`));
        const aborted = () => finish(signal.reason);
        const timer = window.setTimeout(failed, 15000);
        audio.addEventListener("canplaythrough", loaded, { once: true });
        audio.addEventListener("error", failed, { once: true });
        signal.addEventListener("abort", aborted, { once: true });
      });
      prepared.set(url, { source: audio, loaded: ready, objectUrl });
      audio.preload = "auto";
      audio.src = objectUrl;
      audio.load();
      await ready;
    }));
    signal.throwIfAborted();
    for (const [url, entry] of storyAudioCache) {
      if (!prepared.has(url) && (urls.has(url) || retainedStoryAudioUrls.has(url))) continue;
      release(entry);
      storyAudioCache.delete(url);
    }
    for (const [url, entry] of prepared) storyAudioCache.set(url, entry);
    storyAudioSourceSequence += prepared.size;
    syncStoryAudioCacheDiagnostics();
    return { failed: 0, total: urls.size };
  } catch (error) {
    controller.abort();
    discard();
    throw error;
  }
}

export function createStoryAudio(path: string) {
  const entry = getStoryAudioCacheEntry(path);

  if (!entry) {
    return attachStoryAudioPlayDiagnostics(new Audio());
  }

  const audio = entry.source.cloneNode(true) as HTMLAudioElement;
  audio.preload = "auto";
  return attachStoryAudioPlayDiagnostics(audio);
}
