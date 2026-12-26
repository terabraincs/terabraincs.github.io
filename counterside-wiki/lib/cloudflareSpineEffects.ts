import { cloudflareAssetUrl } from "./cloudflareAssets";
import { loadCloudflareSpineTextureMember, spineIndexPath } from "./cloudflareSpine";
import { loadCloudflareIndex, loadCloudflareZip } from "./cloudflareZip";

const effectsIndexPath = "/spine/effects/asset-index.json";
export const characterSpineEffectPrefabDirectory = "/spine/effects/prefabs/";
export const useLocalCharacterSpineEffects = process.env.NEXT_PUBLIC_SPINE_EFFECTS_LOCAL === "1";

type TextureAsset = { archive: string; member: string; sizeBytes: number; index?: string };
type EffectAssetIndex = {
  format: string;
  aliases: Record<string, string>;
  archives: Record<string, { sizeBytes: number }>;
  assets: Record<string, TextureAsset | { path: string }>;
};

export async function readCharacterSpineEffectJson<T>(path: string, signal: AbortSignal, download = fetch): Promise<T> {
  const url = useLocalCharacterSpineEffects ? path : cloudflareAssetUrl(path);
  const response = await download(url, { signal });
  if (!response.ok) throw new Error(`Character effect HTTP ${response.status}: ${url}`);
  return response.json() as Promise<T>;
}

export async function loadCharacterSpineEffectTexture(url: URL, signal: AbortSignal, download?: typeof fetch): Promise<Blob | undefined> {
  if (useLocalCharacterSpineEffects || !/^https?:$/u.test(url.protocol)) return;
  const path = decodeURIComponent(url.pathname);
  const effectPath = path.startsWith("/spine/effects/");
  if (!effectPath && !path.startsWith("/spine/fx/")) return;
  signal.throwIfAborted();
  // Additional ship-only textures are content addressed. The shared employee
  // archive index can stay unchanged and still serve all reused textures.
  if (/^\/spine\/effects\/prefabs\/unit-prefabs\/ship\/textures\/[a-f0-9]{64}\.png$/u.test(path)) {
    const response = await (download ?? fetch)(cloudflareAssetUrl(path), { signal });
    if (!response.ok) throw new Error(`Ship texture HTTP ${response.status}: ${path}`);
    return response.blob();
  }
  const index = await loadCloudflareIndex<EffectAssetIndex>(effectsIndexPath, download);
  signal.throwIfAborted();
  if (index.format !== "zip-store-and-json") throw new Error("Unsupported character effect asset index");
  const asset = index.assets[index.aliases[path] ?? path];
  if (!asset || !("archive" in asset)) {
    if (effectPath) throw new Error(`Missing hosted character effect texture: ${path}`);
    return;
  }

  let bytes;
  if (asset.index === spineIndexPath) {
    bytes = await loadCloudflareSpineTextureMember(asset.archive, asset.member, signal, download);
  } else if (!asset.index) {
    const archive = index.archives[asset.archive];
    if (!archive) throw new Error(`Missing character effect archive: ${asset.archive}`);
    const zip = await loadCloudflareZip(effectsIndexPath, { path: asset.archive, sizeBytes: archive.sizeBytes }, download);
    bytes = zip.member(asset.member);
  }
  signal.throwIfAborted();
  if (bytes?.byteLength !== asset.sizeBytes) throw new Error(`Invalid hosted character effect texture: ${path}`);
  return new Blob([bytes], { type: "image/png" });
}
