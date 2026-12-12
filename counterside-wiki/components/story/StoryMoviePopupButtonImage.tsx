"use client";
import { useEffect, useRef } from "react";
import { mountStoryMoviePopupButton, type StoryMoviePopupButtonKind } from "@/lib/storyMoviePopupButtons";
export default function StoryMoviePopupButtonImage({ kind }: { kind: StoryMoviePopupButtonKind }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (root.current) return mountStoryMoviePopupButton(root.current, kind); }, [kind]);
  return <span ref={root} aria-hidden="true" data-story-movie-popup-button-image={kind}
    style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
