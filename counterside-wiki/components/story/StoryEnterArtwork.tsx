"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { mountStoryEnterSprite } from "@/lib/storyEnterSprite";

export default function StoryEnterArtwork({ children }: { children: ReactNode }) {
  const marker = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = marker.current, image = element?.querySelector("img");
    if (!element || !image) return;
    const projection = image.closest<HTMLElement>("[data-story-enter-projection]"), link = image.closest("a");
    const before = projection ?? link, host = before?.parentElement;
    if (!before || !host) throw new Error("Enter image paint host absent");
    return mountStoryEnterSprite(element, image, host, before);
  }, []);
  return <div ref={marker} style={{ display: "contents" }} aria-hidden="true" data-story-enter-surface="STV-CHR-069">{children}</div>;
}
