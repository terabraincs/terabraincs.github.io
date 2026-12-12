import paths from "@/lib/data/build-public-image-paths.json";
import { hasMainImageAsset } from "@/lib/mainImageAssets";

const buildImages = new Set(paths);

export function hasBuildPublicImage(url: string) {
  return buildImages.has(url) || hasMainImageAsset(url);
}
