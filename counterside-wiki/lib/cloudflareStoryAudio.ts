import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";

type StoryAudioIndex = {
  scenes: Record<string, { clips: string[]; archives: string[] }>;
  archives: Record<string, Omit<CloudflareArchive, "path">>;
  effects: Record<string, unknown>;
};

const indexPath = "/story-audio/audio-index.json";

export async function loadCloudflareStoryAudioSources(urls: Iterable<string>, sceneId?: string, download?: typeof fetch) {
  const resolved = new Map<string, Blob | string>();
  const legacyRoot = "/assets/sound/";
  const files = new Map<string, string>();
  for (const url of urls) {
    const pathname = new URL(url).pathname;
    if (!pathname.startsWith(legacyRoot)) continue;
    let file = pathname.slice(legacyRoot.length);
    try { file = decodeURI(file); } catch { continue; }
    if (file.startsWith("fx/") || (sceneId && file.startsWith("voice/"))) files.set(url, file);
  }
  if (!files.size) return resolved;
  try {
    const index = await loadCloudflareIndex<StoryAudioIndex>(indexPath, download);
    const scene = sceneId ? index.scenes[sceneId] : undefined;
    const members = new Set(scene?.clips);
    const voices = [...files].filter(([, path]) => members.has(path));
    for (const [url, path] of files) {
      if (Object.hasOwn(index.effects, path)) resolved.set(url, cloudflareAssetUrl("/story-audio/" + path));
    }
    if (scene && voices.length) {
      const archives = await Promise.allSettled(scene.archives.map(path =>
        loadCloudflareZip(indexPath, { path, ...index.archives[path] }, download)));
      if (download) {
        const failed = archives.find(result => result.status === "rejected");
        if (failed?.status === "rejected") throw failed.reason;
      }
      for (const [url, path] of voices) {
        for (const archive of archives) {
          if (archive.status !== "fulfilled") continue;
          const bytes = archive.value.member(path);
          if (!bytes) continue;
          resolved.set(url, new Blob([bytes], { type: path.endsWith(".ogg") ? "audio/ogg" : "audio/wav" }));
          break;
        }
      }
    }
  } catch (error) {
    if (download) throw error;
    // Missing deployment entries keep the existing audio source.
  }
  return resolved;
}
