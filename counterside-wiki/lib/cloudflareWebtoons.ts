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

async function resolvePage(id: string, language: WebtoonLanguage, number: number) {
  const index = await loadCloudflareIndex<WebtoonIndex>(indexPath);
  const entry = index.entries[language]?.[id];
  const storage = entry?.pages.find(page => page.number === number)?.storage;
  if (!storage) return null;
  if (storage.type === "image") return new URL(storage.path, cloudflareAssetUrl(indexPath)).href;
  const archive = entry?.archives?.find(archive => archive.part === storage.part);
  return archive ? { archive, member: storage.member } : null;
}

export async function preloadWebtoon(id: string, language: WebtoonLanguage) {
  try {
    const source = await resolvePage(id, language, 1);
    if (!source) return;
    if (typeof source === "string") {
      // Use the same image request as the reader so it can reuse an in-flight load.
      const image = new Image();
      image.fetchPriority = "low";
      image.src = source;
    } else {
      // Share the reader's ZIP cache without extracting any pages on hover.
      await loadCloudflareZip(indexPath, source.archive);
    }
  } catch {
    // A failed preload should not interrupt browsing. Opening the reader can retry.
  }
}

export async function loadCloudflareWebtoonPage(id: string, language: WebtoonLanguage, number: number) {
  try {
    const source = await resolvePage(id, language, number);
    if (!source || typeof source === "string") return source;
    const zip = await loadCloudflareZip(indexPath, source.archive);
    const bytes = zip.member(source.member);
    const type = /\.png$/iu.test(source.member) ? "image/png" : /\.webp$/iu.test(source.member) ? "image/webp" : "image/jpeg";
    return bytes ? new Blob([bytes], { type }) : null;
  } catch {
    return null;
  }
}
