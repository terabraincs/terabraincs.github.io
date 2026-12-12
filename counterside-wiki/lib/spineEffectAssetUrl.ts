import aliases from "./data/spine-effect-file-aliases.json";
import sharedTextures from "./data/spine-effect-shared-textures.json";

const sharedPaths: Readonly<Record<string, string>> = aliases;
const sharedTextureHashes = new Set(sharedTextures);

export function sharedSpineEffectAssetUrl(url: string) {
  return Object.hasOwn(sharedPaths, url) ? sharedPaths[url] : url;
}

export function sharedSpineEffectTextureUrl(url: URL) {
  // Hosted scene parts can still refer to the texture's former profile directory.
  const hash = /^\/spine\/effects\/prefabs\/(?:spine-events|spine-rig-events)\/.+\/textures\/([a-f0-9]{64})\.png$/u.exec(url.pathname)?.[1];
  if (hash && sharedTextureHashes.has(hash)) {
    url.pathname = `/spine/effects/prefabs/textures/${hash}.png`;
  }
  return url.href;
}
