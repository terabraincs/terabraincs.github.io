"use client";

import { Children, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { mountStoryChronicleNodePaintLayers } from "@/lib/storyChronicleNodePaintLayersDom";

/** Original sibling order, with each backdrop outside transform raster groups.
 * The foreground keeps its existing logical coordinates and pointer handlers. */
export default function StoryChronicleNodePaintLayers({ children, host }: { children: ReactNode; host: HTMLDivElement | null }) {
  const anchor = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (host && anchor.current) return mountStoryChronicleNodePaintLayers(host, anchor.current);
  }, [host]);
  return <>
    <span ref={anchor} data-story-chronicle-paint-anchor="STV-CHR-059" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, pointerEvents: "none" }}>
      <svg viewBox="0 0 1 1" width="1" height="1" style={{ visibility: "hidden", position: "absolute", inset: 0 }} />
    </span>
    {host ? createPortal(Children.toArray(children).map(child =>
      <div key={(child as { key?: string }).key} data-story-chronicle-paint-layer="STV-CHR-059"
        style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, transformOrigin: "0 0", zIndex: 3, pointerEvents: "none" }}>{child}</div>), host) : null}
  </>;
}
