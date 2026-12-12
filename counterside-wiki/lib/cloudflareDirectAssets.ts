import catalog from "@/lib/data/cloudflare-direct-assets.json";
import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";

const music: Readonly<Record<string, string>> = catalog.music;
const profileIcons: Readonly<Record<string, readonly number[]>> = catalog.profileIcons;
const images = new Set(catalog.imagePaths);

export const cloudflareMusicFileNames = Object.keys(music);

export function getCloudflareMusicUrl(fileName: string) {
  return Object.hasOwn(music, fileName) ? cloudflareAssetUrl(music[fileName]) : null;
}

export function getCloudflareProfileIcon(pathname: string) {
  if (!Object.hasOwn(profileIcons, pathname)) return null;
  const [width, height] = profileIcons[pathname];
  return { imagePath: cloudflareAssetUrl(pathname), width, height };
}

export function cloudflareImageUrl(pathname: string) {
  return images.has(pathname) ? cloudflareAssetUrl(pathname) : pathname;
}
