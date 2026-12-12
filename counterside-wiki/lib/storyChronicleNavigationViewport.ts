export type StoryChronicleNavigationViewport = {
  width: number;
  height: number;
  scale: number;
  top: number;
  viewportWidth: number;
  viewportHeight: number;
  hasSiteChrome: boolean;
};

// STV-INT-011: compensate only the four navigation anchors for the site's
// header/footer. The native button sizes and the map's scale stay unchanged.
export function getStoryChronicleNavigationPositions(view: StoryChronicleNavigationViewport) {
  const { width, height, scale, top, viewportWidth, viewportHeight } = view;
  if (
    !view.hasSiteChrome ||
    ![width, height, scale, top, viewportWidth, viewportHeight].every(Number.isFinite) ||
    width <= 0 || height <= 0 || scale <= 0 || viewportWidth <= 0 || viewportHeight <= 0
  ) {
    const originalScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
    return { sideTop: 199 * originalScale, supplementTop: 283.700012 * originalScale,
      seasonalBottom: 293 * originalScale, counterCaseBottom: 190.200012 * originalScale };
  }

  const viewportScale = Math.min(viewportWidth / 1920, viewportHeight / 1080);
  const bottomInset = viewportHeight - top - height;
  const listHeight = 70 * scale;
  const shortcutHeight = 80 * scale;
  // Move each pair as one group at short window heights, preserving order and
  // keeping both hit targets inside the available map instead of overlapping.
  const listGap = Math.min(84.700012 * viewportScale, Math.max(0, height - listHeight));
  const shortcutGap = Math.min(102.799988 * viewportScale, Math.max(0, height - shortcutHeight));
  const sideTop = Math.min(
    Math.max(234 * viewportScale - listHeight / 2 - top, 0),
    Math.max(0, height - listHeight - listGap),
  );
  const counterCaseBottom = Math.min(
    Math.max(230.200012 * viewportScale - shortcutHeight / 2 - bottomInset, 0),
    Math.max(0, height - shortcutHeight - shortcutGap),
  );
  return {
    sideTop,
    supplementTop: sideTop + listGap,
    seasonalBottom: counterCaseBottom + shortcutGap,
    counterCaseBottom,
  };
}
