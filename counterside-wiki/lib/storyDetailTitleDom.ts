import { getStoryDetailTitle, storyDetailTitleCatalog } from "./storyDetailTitle";
import { mountStoryNativeTitle } from "./storyNativeTitleDom";

// STV-CHR-075/076: preserve the detail-specific Layout owner; only the
// device-pixel paint loop is reused by the seasonal MAIN subtitle.
export function mountStoryDetailTitle(root: HTMLElement, episode: number, value: string) {
  const native = getStoryDetailTitle(episode, value);
  const host = root.closest<HTMLElement>("[data-story-chronicle-detail-surface]");
  const category = root.parentElement?.querySelector<HTMLElement>('[data-story-detail-text="title"]');
  if (!native || !host || !category) return () => {};
  const oldHeight = category.style.height;
  category.style.height = `${native.layout.categoryHeight}px`;
  const dispose = mountStoryNativeTitle(root, native.sample, storyDetailTitleCatalog, host, "detail");
  return () => { dispose(); category.style.height = oldHeight; };
}
