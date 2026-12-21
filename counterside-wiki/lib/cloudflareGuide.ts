import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";
import type { GuidePage } from "@/lib/guideTypes";

type GuideIndex = {
  articles: Record<string, { archive: CloudflareArchive; pages: { id: string; member: string; images: string[] }[] }>;
};

const indexPath = "/guide/guide-index.json";

export async function preloadGuideArticle(articleId: string) {
  const index = await loadCloudflareIndex<GuideIndex>(indexPath);
  const article = index.articles[articleId];
  if (article) await loadCloudflareZip(indexPath, article.archive);
}

export async function loadCloudflareGuidePage(articleId: string, pageId: string) {
  try {
    const index = await loadCloudflareIndex<GuideIndex>(indexPath);
    const article = index.articles[articleId];
    const entry = article?.pages.find(page => page.id === pageId);
    if (!article || !entry) return null;
    const zip = await loadCloudflareZip(indexPath, article.archive);
    const data = zip.member(entry.member);
    if (!data) return null;
    const page = JSON.parse(new TextDecoder().decode(data)) as GuidePage;
    const images = new Map<string, Blob>();
    for (const path of entry.images) {
      const bytes = zip.member(path.slice(1));
      if (bytes) images.set(path, new Blob([bytes], { type: "image/png" }));
    }
    return { page, images };
  } catch {
    return null;
  }
}

export async function loadCloudflareGuideImage(path: string) {
  try {
    const index = await loadCloudflareIndex<GuideIndex>(indexPath);
    const article = Object.values(index.articles).find(item => item.pages.some(page => page.images.includes(path)));
    if (!article) return null;
    const zip = await loadCloudflareZip(indexPath, article.archive);
    const image = zip.member(path.slice(1));
    return image ? new Blob([image], { type: "image/png" }) : null;
  } catch {
    return null;
  }
}
