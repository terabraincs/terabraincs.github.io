"use client";

import { useEffect, useRef } from "react";
import { pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import { mountStorySlicedSurface } from "@/lib/storySlicedSurfaceDom";
import graphics from "@/lib/storyRelatedGraphicsData.json";
import StorySlicedImage from "./StorySlicedImage";

// STV-CHR-074: source Sliced Image/Color32 masks, including the atlas halo.
// The common sampler is reused unchanged; the marker stays in the button while
// its device-pixel tile paints below the SafeArea's foreground HTML graphics.
export default function StoryRelatedGraphic({ kind, className }: {
  kind: keyof typeof graphics; className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current, meta = graphics[kind];
    if (!root) return;
    // The seasonal stage owns an opaque transformed stacking context. Retain
    // its native sibling order with the same source quads inline there.
    if (root.closest("[data-story-seasonal-viewer]")) {
      root.dataset.storySlicedStatus = "inline";
      return;
    }
    const host = root.closest<HTMLElement>("[data-story-chronicle-detail-surface]");
    if (!host) throw new Error("Related graphic owner missing");
    const clip = root.closest<HTMLElement>('[role="list"]') ?? undefined;
    return mountStorySlicedSurface(root, meta.src, meta, 1, { host, clip, zIndex: 4 });
  }, [kind]);
  return <span ref={ref} className={className} aria-hidden="true" data-story-related-graphic={kind}
    style={{ opacity: graphics[kind].tint[3] / 255 }}>
    <svg viewBox="0 0 1 1" width="100%" height="100%" preserveAspectRatio="none"
      style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }} />
    <StorySlicedImage src={pagesRuntimeAssetUrl(graphics[kind].src)} sprite={graphics[kind]}
      width={kind === "deco" ? 60 : 430} height={kind === "title" ? 50 : kind === "deco" ? 30 : kind === "bg" ? 80 : 2} />
  </span>;
}
