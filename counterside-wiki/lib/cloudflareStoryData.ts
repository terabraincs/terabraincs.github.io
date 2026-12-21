import { cloudflareAssetUrl, pagesRuntimeAssetUrl } from "./cloudflareAssets.ts";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "./cloudflareZip.ts";
import { createStoryAssetDownload } from "./storyAssetDownload.ts";

type StoryVersion = { version: number; generatedAt: string };
type StoryScenesIndex = {
  source: StoryVersion;
  episodes: Record<string, { archive: string; scenes: Record<string, string> }>;
  archives: Record<string, Omit<CloudflareArchive, "path">>;
  standalone: Record<string, { path: string }>;
};

const storyScenesIndexPath = "/story-scenes/scene-index.json";

// The map and reader are separate routes. Hand off only the two small JSON
// requests, leaving version checks and local fallback to the reader.
const episodePreviews = new Map<string, { download: typeof fetch; expires: number }>();

export function preloadStoryEpisode(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return;
  const now = Date.now();
  for (const [path, preview] of episodePreviews) {
    if (preview.expires <= now) episodePreviews.delete(path);
  }
  for (const path of ["/story/reader/data/index.json", `/story/reader/data/episodes/${id}.json`]) {
    if (episodePreviews.has(path)) continue;
    const download = createStoryAssetDownload();
    episodePreviews.set(path, { download, expires: now + 120_000 });
    // createStoryAssetDownload shares pending transfers and returns a fresh
    // Response for each consumer, including a remount during navigation.
    void download(cloudflareAssetUrl(path), {
      cache: process.env.NODE_ENV === "development" ? "no-store" : "force-cache",
    }).catch(() => {
      if (episodePreviews.get(path)?.download === download) episodePreviews.delete(path);
    });
  }
}

export async function fetchCloudflareStoryData(path: string, init: RequestInit, version?: StoryVersion,
  download = createStoryAssetDownload()) {
  if (/^\/story\/reader\/data\/(?:index|characters|episodes\/\d+)\.json$/u.test(path)) {
    try {
      const preview = episodePreviews.get(path);
      const load = preview && preview.expires > Date.now() ? preview.download : download;
      const remote = await load(cloudflareAssetUrl(path), init);
      if (remote.ok) {
        if (!version) return remote;
        const source = await remote.clone().json() as StoryVersion;
        if (source.version === version.version && source.generatedAt === version.generatedAt) return remote;
      }
    } catch (error) {
      init.signal?.throwIfAborted();
      throw error;
    }
  }
  return download(path, init);
}

function matchesStoryVersion(index: StoryScenesIndex, version: StoryVersion | null) {
  return !version || (index.source.version === version.version && index.source.generatedAt === version.generatedAt);
}

function loadEpisodeZip(index: StoryScenesIndex, episode: StoryScenesIndex["episodes"][string], download: typeof fetch) {
  return loadCloudflareZip(storyScenesIndexPath, { path: episode.archive, ...index.archives[episode.archive] }, download);
}

// All stage scripts in one episode share a ZIP. The same download function
// also keys the index and opened ZIP caches used by fetchCloudflareStoryScene.
export async function preloadStoryScripts(episodeId: number, version: StoryVersion, download: typeof fetch) {
  const index = await loadCloudflareIndex<StoryScenesIndex>(storyScenesIndexPath, download);
  const episode = index.episodes[String(episodeId)];
  if (episode && matchesStoryVersion(index, version)) await loadEpisodeZip(index, episode, download);
}

export async function fetchCloudflareStoryScene(
  path: string, episodeId: number | undefined, version: StoryVersion | null, init: RequestInit,
  download = createStoryAssetDownload(),
) {
  const name = /^\/story\/reader\/scenes\/([^/?#]+)\.json$/u.exec(path)?.[1];
  if (name) {
    try {
      const index = await loadCloudflareIndex<StoryScenesIndex>(storyScenesIndexPath, download);
      init.signal?.throwIfAborted();
      if (matchesStoryVersion(index, version)) {
        const standalone = index.standalone[name];
        if (standalone?.path === path) {
          const remote = await download(cloudflareAssetUrl(standalone.path), init);
          if (remote.ok) return remote;
        }
        const episode = index.episodes[String(episodeId)];
        const member = episode?.scenes[name];
        if (episode && member === path.slice(1)) {
          const zip = await loadEpisodeZip(index, episode, download);
          init.signal?.throwIfAborted();
          const bytes = zip.member(member);
          if (bytes) return new Response(bytes, { headers: { "Content-Type": "application/json; charset=utf-8" } });
        }
      }
    } catch (error) {
      init.signal?.throwIfAborted();
      throw error;
    }
  }
  return download(pagesRuntimeAssetUrl(path), init);
}
