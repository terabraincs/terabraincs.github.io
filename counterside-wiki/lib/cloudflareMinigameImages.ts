import { getPreparedMinigameBlob, minigameArchiveImagePath, minigameAssetUrl } from "@/lib/minigameAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";

export type MinigameIndex = {
  games: Record<string, { packs: Record<string, string> }>;
  assets: Record<string, { sizeBytes: number; path?: string; archive?: string; member?: string }>;
  archives: Record<string, Omit<CloudflareArchive, "path">>;
};

export const minigameIndexPath = "/game-assets/asset-index.json";
export const loadMinigameIndex = () => loadCloudflareIndex<MinigameIndex>(minigameIndexPath);

export async function minigameBasePreloadPaths(game: string, paths: readonly string[]) {
  try {
    const index = await loadMinigameIndex();
    const base = index.games[game]?.packs.ui;
    return paths.filter(path => {
      const memberPath = minigameArchiveImagePath(path);
      const archive = memberPath && index.assets[memberPath]?.archive;
      return !archive || archive === base;
    });
  } catch {
    return paths;
  }
}

export async function loadCloudflareMinigameImage(path: string) {
  const prepared = getPreparedMinigameBlob(path);
  if (prepared) return prepared;
  try {
    const index = await loadMinigameIndex();
    const entry = index.assets[path];
    if (!entry?.archive || !entry.member) return null;
    const archive = index.archives[entry.archive];
    const zip = await loadCloudflareZip(minigameIndexPath, { path: entry.archive, ...archive });
    const bytes = zip.member(entry.member);
    return bytes ? new Blob([bytes], { type: "image/png" }) : null;
  } catch {
    return null;
  }
}

export function decodeMinigameImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load minigame image: ${url}`));
    image.src = url;
  });
}

export async function loadMinigameImage(src: string) {
  const url = minigameAssetUrl(src);
  if (url.startsWith("blob:")) return decodeMinigameImage(url);
  const path = minigameArchiveImagePath(src);
  const hosted = path && await loadCloudflareMinigameImage(path);
  if (hosted) {
    const objectUrl = URL.createObjectURL(hosted);
    try {
      return await decodeMinigameImage(objectUrl);
    } catch {
      // Retain the existing resource path if the archived image fails to decode.
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
  return decodeMinigameImage(url);
}
