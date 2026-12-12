import catalog from "@/data/main-image-assets.json";

const imagePaths = new Set(catalog.paths);

export function localImagePath(url: string) {
  try {
    return decodeURI(url.split(/[?#]/, 1)[0]);
  } catch {
    return "";
  }
}

export function hasMainImageAsset(url: string) {
  return imagePaths.has(localImagePath(url));
}
