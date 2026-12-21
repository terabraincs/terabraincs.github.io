import { getCharacterDetailPageData } from "@/lib/characterDetailPageData";
import { getEquipmentDetail } from "@/lib/equipment";
import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { characterDetailExport, hasHostedStaticDetail, staticDetailPath } from "@/lib/staticDetailExport";

// Match the actual export, including files newer than the hosted manifest.
function detailUrl(path: string) {
  return hasHostedStaticDetail(path) ? cloudflareAssetUrl(path) : path;
}

const characters = new Map<string, string>();

export function withCharacterDetail<T extends { href: string }>(item: T) {
  const id = /^\/characters\/([\w-]+)$/.exec(item.href)?.[1];
  if (!id || /^\d+$/.test(id)) return item;
  let url = characters.get(id);
  if (!url) {
    const { filename } = characterDetailExport(id, getCharacterDetailPageData(id));
    url = detailUrl(`/site-details/characters/${filename}`);
    characters.set(id, url);
  }
  return { ...item, detailUrl: url };
}

export function withEquipmentDetail<T extends { id: string }>(item: T) {
  const detail = getEquipmentDetail(item.id);
  return detail ? { ...item, detailUrl: detailUrl(staticDetailPath("equipment", item.id, detail)) } : item;
}
