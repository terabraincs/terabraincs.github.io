import catalog from "@/data/minigame-assets.json";
import hosted from "@/lib/data/cloudflare-minigame-direct-assets.json";
import { cloudflareAssetUrl, pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";

const fontAliases: Record<string, string> = catalog.fontAliases;
const hostedPaths = new Set(hosted.paths);
const hostedAliases: Readonly<Record<string, string>> = hosted.aliases;

const prepared = new Set<{ files: ReadonlyMap<string, Blob>; urls: Map<Blob, string> }>();

export function registerPreparedMinigameAssets(files: ReadonlyMap<string, Blob>) {
  const group = { files, urls: new Map<Blob, string>() };
  prepared.add(group);
  return () => {
    prepared.delete(group);
    for (const url of group.urls.values()) URL.revokeObjectURL(url);
  };
}

export function minigameArchiveImagePath(url: string) {
  try {
    const pathname = decodeURI(url.split(/[?#]/, 1)[0]);
    if (!/^\/(?:minigames|game-assets)\/(?:cafe-strega|match-ten|sword-training)\/.+\.png$/i.test(pathname)) return null;
    const deployedPath = pathname.replace(/^\/minigames\//, "/game-assets/");
    return hostedPaths.has(deployedPath) || Object.hasOwn(hostedAliases, deployedPath)
      ? null : pathname.replace(/^\/game-assets\//, "/minigames/");
  } catch {
    return null;
  }
}

export function minigameNetworkUrl(url: string): string {
  if (!url.startsWith("/")) return url;
  const separator = url.search(/[?#]/);
  const pathname = separator < 0 ? url : url.slice(0, separator);
  const suffix = separator < 0 ? "" : url.slice(separator);
  const normalized = pathname.replace(/^\/minigames\/(?=(?:cafe-strega|match-ten|sword-training)\/)/, "/game-assets/");
  if (Object.hasOwn(hostedAliases, normalized)) return cloudflareAssetUrl(hostedAliases[normalized]) + suffix;
  if (hostedPaths.has(normalized)) return cloudflareAssetUrl(normalized.split("/").map(encodeURIComponent).join("/")) + suffix;
  if (fontAliases[normalized]) return pagesRuntimeAssetUrl(fontAliases[normalized]) + suffix;
  return pagesRuntimeAssetUrl(url);
}

export function minigameAssetUrl(url: string): string {
  const resolved = minigameNetworkUrl(url);
  for (const group of prepared) {
    const file = group.files.get(resolved);
    if (!file) continue;
    let objectUrl = group.urls.get(file);
    if (!objectUrl) {
      objectUrl = URL.createObjectURL(file);
      group.urls.set(file, objectUrl);
    }
    return objectUrl;
  }
  return resolved;
}

export function getPreparedMinigameBlob(path: string) {
  const url = minigameNetworkUrl(path);
  for (const group of prepared) {
    const file = group.files.get(url);
    if (file) return file;
  }
}
