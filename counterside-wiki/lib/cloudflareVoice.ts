import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "./cloudflareZip.ts";

type Language = "ko" | "ja";
type VoiceCategory = "unit" | "operator";
type Localized<T> = Partial<Record<Language, T>>;

export type BattleVoiceArchiveTarget = { unitStrId: string; skinId?: string | number };
export type BattleVoiceArchiveClip = BattleVoiceArchiveTarget & { groupId: string; clipId: string; bundle: string };

type BattleVoiceVariant = {
  archives: Localized<CloudflareArchive>;
  groups: { id: string; clips: { id: string; bundle: string; members: Localized<string> }[] }[];
};
type BattleVoiceIndex = { units: Record<string, { base: BattleVoiceVariant; skins: Record<string, BattleVoiceVariant> }> };
type GeneralVoiceIndex = {
  bundles: Record<VoiceCategory, Record<string, Localized<{ ownerId: string; memberDirectory: string }>>>;
  owners: Record<VoiceCategory, Record<string, Localized<CloudflareArchive>>>;
};

const battleIndex = "/battle-voice/audio-index.json";
const generalIndex = "/general-voice/voice-index.json";

async function getAudio(indexPath: string, archive?: CloudflareArchive, member?: string) {
  if (!archive || !member) return null;
  const zip = await loadCloudflareZip(indexPath, archive);
  const bytes = zip.member(member);
  return bytes ? new Blob([bytes], { type: "audio/ogg" }) : null;
}

export async function loadCloudflareVoice(legacyUrl: string, language: Language, battle?: BattleVoiceArchiveClip) {
  try {
    if (battle) {
      const index = await loadCloudflareIndex<BattleVoiceIndex>(battleIndex);
      const unit = index.units[battle.unitStrId];
      if (!unit) return null;
      const variant = unit.skins[String(battle.skinId)] ?? unit.base;
      const group = variant.groups.find(group => group.id === battle.groupId);
      const clip = group?.clips.find(clip => clip.id === battle.clipId && clip.bundle.toLowerCase() === battle.bundle.toLowerCase());
      return await getAudio(battleIndex, variant.archives[language], clip?.members[language]);
    }

    // Existing dialogue URLs carry the original bundle and sound ID. The index resolves the spoken language.
    const pathname = new URL(legacyUrl, "https://local.invalid").pathname;
    const reference = /\/(unit_voice|operator_voice)\/([a-z0-9_]+)\.(?:vkor|vjpn)\/([a-z0-9_]+\.ogg)$/i.exec(pathname);
    if (!reference) return null;
    const [, folder, bundle, file] = reference;
    const category = folder.toLowerCase() === "unit_voice" ? "unit" : "operator";
    const index = await loadCloudflareIndex<GeneralVoiceIndex>(generalIndex);
    const source = index.bundles[category][bundle.toLowerCase()]?.[language];
    if (!source) return null;
    const archive = index.owners[category][source.ownerId]?.[language];
    return await getAudio(generalIndex, archive, `${source.memberDirectory}/${file}`);
  } catch {
    return null;
  }
}
