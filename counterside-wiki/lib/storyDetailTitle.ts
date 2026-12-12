import data from "./storyDetailTitleData.json" with { type: "json" };
import type { NativeTextCatalog } from "./swordTrainingNativeText";

// STV-CHR-075: the native TMP engine owns both wrapping and preferred height.
// Bind by original episode and exact source string; supplemental nodes keep
// their existing HTML path and cannot borrow another episode's snapshot.
export const storyDetailTitleCatalog = data as unknown as NativeTextCatalog;
export function getStoryDetailTitle(episodeId: number, value: string) {
  const episode = String(episodeId) as keyof typeof data.episodes;
  if (data.episodes[episode] !== value) return null;
  return {
    sample: storyDetailTitleCatalog.samples[value],
    layout: data.layout[episode as keyof typeof data.layout],
  };
}
