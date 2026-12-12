"use client";

import { useEffect, useRef } from "react";
import { getStoryDetailTitle } from "@/lib/storyDetailTitle";
import { mountStoryDetailTitle } from "@/lib/storyDetailTitleDom";

export default function StoryDetailTitle({ episodeId, value, className }: {
  episodeId: number; value: string; className: string;
}) {
  const root = useRef<HTMLHeadingElement>(null);
  const native = getStoryDetailTitle(episodeId, value);
  useEffect(() => {
    if (root.current) return mountStoryDetailTitle(root.current, episodeId, value);
  }, [episodeId, value]);
  return <h2 ref={root} id="story-detail-title" className={className}
    data-story-detail-text="subtitle"
    data-story-detail-title-native={native ? "STV-CHR-075" : undefined}
    data-story-detail-title-lines={native?.layout.lines.length}
    style={native ? { height: native.sample.rect[1], fontSize: native.sample.fontSize,
      flexShrink: 0, whiteSpace: "pre", lineHeight: "80px" } : undefined}
  >{native ? native.layout.lines.join("\n") : value}</h2>;
}
