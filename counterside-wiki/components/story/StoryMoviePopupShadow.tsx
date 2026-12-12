"use client";
import { useEffect, useRef } from "react";
import { mountStoryMoviePopupShadow } from "@/lib/storyMoviePopupShadow";
export default function StoryMoviePopupShadow() {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (root.current) return mountStoryMoviePopupShadow(root.current); }, []);
  return <span ref={root} aria-hidden="true" data-story-movie-popup-shadow="STV-RDR-019"
    style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
