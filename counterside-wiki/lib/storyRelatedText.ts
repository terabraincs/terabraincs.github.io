import data from "./storyRelatedTextData.json" with { type: "json" };
import type { NativeTextCatalog } from "./swordTrainingNativeText";

export type StoryRelatedTextRole = "category" | "title" | "heading";
export const storyRelatedTextCatalog = data as unknown as NativeTextCatalog;
// STV-CHR-073: exact fixed-Rect TMP results for the current source strings.
// Width, fitted point size, kerning, fallback atlas, color and mesh come from
// the original TMP engine; browser font measurement does not choose the fit.
export function getStoryRelatedText(role: StoryRelatedTextRole, value: string) {
  return storyRelatedTextCatalog.samples[`${role}:${value}`] ?? null;
}
export const storyRelatedTextRects = {
  category: { left: 13.600006, top: 8.90004, width: 350, height: 30, parentHeight: 80 },
  title: { left: 13.59993, top: 35.59999, width: 350, height: 40, parentHeight: 80 },
  heading: { left: 54.299999, top: 0, width: 290, height: 50, parentHeight: 50 },
} as const;
