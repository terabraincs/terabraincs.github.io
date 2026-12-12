"use client";
import { useEffect, useRef } from "react";
import { mountStoryMoviePopupBackground } from "@/lib/storyMoviePopupBackground";

export default function StoryMoviePopupBackground() {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (root.current) return mountStoryMoviePopupBackground(root.current);
  }, []);
  return <span ref={root} aria-hidden="true" data-story-movie-popup-background="STV-RDR-015"
    style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
