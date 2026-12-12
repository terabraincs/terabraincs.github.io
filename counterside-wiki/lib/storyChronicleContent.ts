// STV-CHR-063: source LayoutElement width and GetOmenStep>0 addition.
// The user chose the expanded surface on 2026-10-28; no account state is inferred.
export const STORY_CHRONICLE_DEFAULT_CONTENT_WIDTH = 21500;
export const STORY_CHRONICLE_OMEN_CONTENT_ADDITION = 1950;
export const STORY_CHRONICLE_CONTENT_POLICY = "omen-expanded";

export function getStoryChronicleContentWidth(expanded = true) {
  return Math.fround(
    STORY_CHRONICLE_DEFAULT_CONTENT_WIDTH +
      (expanded ? STORY_CHRONICLE_OMEN_CONTENT_ADDITION : 0),
  );
}

export function getStoryChronicleContentMetrics(
  contentWidth: number,
  viewWidth: number,
  scrollPosition: number,
  rubber = 0,
  maximum = Math.max(0, contentWidth - viewWidth),
) {
  const size = contentWidth > 0
    ? Math.min(1, Math.max(0, viewWidth - Math.abs(rubber)) / contentWidth)
    : 1;
  return {
    maximum,
    size,
    normalized: maximum > 0 ? Math.min(1, Math.max(0, scrollPosition / maximum)) : 0,
  };
}
