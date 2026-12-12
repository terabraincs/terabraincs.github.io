"use client";

import { useEffect, useRef } from "react";
import { mountStorySlicedSurface, type StorySlicePlane } from "@/lib/storySlicedSurfaceDom";
import sprites from "@/lib/storySlicedSurfaceSprites.json";

export default function StorySlicedSurface({ sprite, className, unit, order = 0 }: {
  sprite: keyof typeof sprites;
  className?: string;
  unit?: number;
  order?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let plane: StorySlicePlane;
    if (sprite === "AB_UI_NKM_UI_COUNTER_CASE_BG") {
      plane = { host: root.parentElement!, before: root };
    } else if (sprite === "AB_UI_NKM_UI_COUNTER_CASE_NORMAL_LIST_SLOT_BG") {
      const host = root.closest<HTMLElement>("[data-story-countercase-record-viewport]")!;
      plane = { host, clip: host, zIndex: order * 2 };
    } else if (sprite === "AB_UI_OPERATION_MAIN_INFO_BG") {
      const owner = root.parentElement!;
      plane = { host: owner.parentElement!, before: owner, zIndex: 15 };
    } else {
      const owner = root.parentElement!, host = owner.parentElement!;
      plane = { host, before: owner, clip: host, black: true };
    }
    return mountStorySlicedSurface(root, sprites[sprite].src, sprites[sprite], unit, plane);
  }, [sprite, unit, order]);
  return <span ref={ref} className={className} aria-hidden="true" data-story-sliced-surface={sprite}>
    <svg viewBox="0 0 1 1" width="100%" height="100%" preserveAspectRatio="none"
      style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }} />
  </span>;
}
