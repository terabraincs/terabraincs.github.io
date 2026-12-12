import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";
import type { WebtoonLanguage } from "@/lib/webtoonTypes";

type WebtoonIndex = {
  entries: Partial<Record<WebtoonLanguage, Record<string, {
    archives?: (CloudflareArchive & { part: number })[];
    pages: { number: number; storage: { type: "image"; path: string } | { type: "zip"; part: number; member: string } }[];
  }>>>;
};

const indexPath = "/webtoons/webtoon-index.json";

export async function loadCloudflareWebtoonPage(id: string, language: WebtoonLanguage, number: number) {
  try {
    const index = await loadCloudflareIndex<WebtoonIndex>(indexPath);
    const entry = index.entries[language]?.[id];
    const storage = entry?.pages.find(page => page.number === number)?.storage;
    if (!storage) return null;
    if (storage.type === "image") return new URL(storage.path, cloudflareAssetUrl(indexPath)).href;
    const archive = entry?.archives?.find(archive => archive.part === storage.part);
    if (!archive) return null;
    const zip = await loadCloudflareZip(indexPath, archive);
    const bytes = zip.member(storage.member);
    const type = /\.png$/iu.test(storage.member) ? "image/png" : /\.webp$/iu.test(storage.member) ? "image/webp" : "image/jpeg";
    return bytes ? new Blob([bytes], { type }) : null;
  } catch {
    return null;
  }
}
