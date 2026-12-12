"use client";

import { useEffect, useRef } from "react";
import { getStoryRelatedText, type StoryRelatedTextRole } from "@/lib/storyRelatedText";
import { mountStoryRelatedText } from "@/lib/storyRelatedTextDom";

export default function StoryRelatedText({ role, value, className }: {
  role: StoryRelatedTextRole; value: string; className?: string;
}) {
  const ref = useRef<HTMLElement>(null), sample = getStoryRelatedText(role, value);
  useEffect(() => {
    if (ref.current) return mountStoryRelatedText(ref.current, role, value);
  }, [role, value]);
  const props = {
    className, "data-story-related-text": "STV-CHR-073", "data-story-related-text-role": role,
    style: { fontSize: sample?.fontSize, fontFamily: '"CounterSide Chronicle", sans-serif' },
  };
  return role === "title" ? <strong ref={ref} {...props}>{value}</strong> : <span ref={ref} {...props}>{value}</span>;
}
