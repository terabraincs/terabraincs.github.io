"use client";

import { useLayoutEffect, useRef } from "react";
import { mountStoryChronicleCloseIcon } from "@/lib/storyChronicleCloseIcon";

/** Keep the original logical110 Rect inside the existing80px pointer target. */
export default function StoryChronicleCloseIcon({ className }: { className: string }) {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (marker.current) return mountStoryChronicleCloseIcon(marker.current);
  }, []);
  return <span ref={marker} aria-hidden="true" className={className} data-story-chronicle-close-icon="STV-CHR-062">
    <svg width="110" height="110" viewBox="0 0 110 110" style={{ position: "absolute", inset: 0, visibility: "hidden" }} />
  </span>;
}
