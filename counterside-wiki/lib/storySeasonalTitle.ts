import data from "./storySeasonalTitleData.json" with { type: "json" };
import type { NativeTextCatalog } from "./swordTrainingNativeText";

// STV-CHR-076: source MAIN/SUB_TEXT fit and geometry, separate from OFF/ON slots.
export const storySeasonalTitleCatalog = data as unknown as NativeTextCatalog;
export function getStorySeasonalTitle(episodeId: number, value: string) {
  const episode = String(episodeId) as keyof typeof data.episodes;
  if (data.episodes[episode] !== value) return null;
  return storySeasonalTitleCatalog.samples[value];
}
