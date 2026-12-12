import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "./cloudflareZip.ts";

type SkillIconIndex = {
  units: Record<string, { archive: string; icons: string[] }>;
  archives: Record<string, Omit<CloudflareArchive, "path">>;
};

const indexPath = "/unit-skills/icon-index.json";

export async function loadCloudflareSkillIcon(unitId: number | undefined, source: string) {
  try {
    const index = await loadCloudflareIndex<SkillIconIndex>(indexPath);
    const preferred = unitId === undefined ? undefined : index.units[String(unitId)];
    const unit = preferred?.icons.includes(source) ? preferred
      : Object.values(index.units).find(entry => entry.icons.includes(source));
    if (!unit) return null;
    const archive = index.archives[unit.archive];
    const zip = await loadCloudflareZip(indexPath, { path: unit.archive, ...archive });
    const bytes = zip.member(source.slice(1));
    return bytes ? new Blob([bytes], { type: "image/png" }) : null;
  } catch {
    return null;
  }
}
