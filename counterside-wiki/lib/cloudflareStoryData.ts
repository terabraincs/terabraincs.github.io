import { cloudflareAssetUrl, pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";
import { createStoryAssetDownload } from "@/lib/storyAssetDownload";

type StoryVersion = { version: number; generatedAt: string };
type StoryScenesIndex = {
  source: StoryVersion;
  episodes: Record<string, { archive: string; scenes: Record<string, string> }>;
  archives: Record<string, Omit<CloudflareArchive, "path">>;
  standalone: Record<string, { path: string }>;
};

const storyScenesIndexPath = "/story-scenes/scene-index.json";

export async function fetchCloudflareStoryData(path: string, init: RequestInit, version?: StoryVersion,
  download = createStoryAssetDownload()) {
  if (/^\/story\/reader\/data\/(?:index|characters|episodes\/\d+)\.json$/u.test(path)) {
    try {
      const remote = await download(cloudflareAssetUrl(path), init);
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

export async function fetchCloudflareStoryScene(
  path: string, episodeId: number | undefined, version: StoryVersion | null, init: RequestInit,
  download = createStoryAssetDownload(),
) {
  const name = /^\/story\/reader\/scenes\/([^/?#]+)\.json$/u.exec(path)?.[1];
  if (name) {
    try {
      const index = await loadCloudflareIndex<StoryScenesIndex>(storyScenesIndexPath, download);
      init.signal?.throwIfAborted();
      if (!version || (index.source.version === version.version && index.source.generatedAt === version.generatedAt)) {
        const standalone = index.standalone[name];
        if (standalone?.path === path) {
          const remote = await download(cloudflareAssetUrl(standalone.path), init);
          if (remote.ok) return remote;
        }
        const episode = index.episodes[String(episodeId)];
        const member = episode?.scenes[name];
        if (episode && member === path.slice(1)) {
          const zip = await loadCloudflareZip(storyScenesIndexPath, { path: episode.archive, ...index.archives[episode.archive] }, download);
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
