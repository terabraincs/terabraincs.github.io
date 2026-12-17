import packs from "@/lib/data/webtoon-thumbnails.json";
import { loadCloudflareZip } from "@/lib/cloudflareZip";

const covers = new Map(packs.flatMap(pack =>
  pack.ids.map((id, index) => [id, { pack, member: index + ".webp" }] as const)));

export async function loadWebtoonThumbnail(id: string, download?: typeof fetch) {
  const cover = covers.get(id);
  if (!cover) return null;
  const zip = await loadCloudflareZip("/webtoons/webtoon-index.json", cover.pack, download);
  const bytes = zip.member(cover.member);
  return bytes ? new Blob([bytes], { type: "image/webp" }) : null;
}
