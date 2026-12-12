import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";

type ShipSkillIndex = { ships: Record<string, {
  archive?: CloudflareArchive;
  icons: Record<string, { path?: string; member?: string }>;
}> };

const indexPath = "/ship-skills/skill-index.json";

export async function loadCloudflareShipSkill(shipId: string, src: string) {
  try {
    const index = await loadCloudflareIndex<ShipSkillIndex>(indexPath);
    const ship = index.ships[shipId];
    const entry = ship?.icons[src];
    if (entry?.path) return new URL(entry.path, cloudflareAssetUrl(indexPath)).href;
    if (!entry?.member || !ship?.archive) return null;
    const zip = await loadCloudflareZip(indexPath, ship.archive);
    const bytes = zip.member(entry.member);
    return bytes ? new Blob([bytes], { type: "image/png" }) : null;
  } catch {
    return null;
  }
}
