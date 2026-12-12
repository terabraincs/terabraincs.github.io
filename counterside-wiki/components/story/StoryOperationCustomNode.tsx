"use client";
import { useEffect, useRef } from "react";
import { getStoryOperationCustomNode } from "@/lib/storyOperationCustomNodes";
import { mountStoryOperationCustomNode } from "@/lib/storyOperationCustomNodeDom";

export default function StoryOperationCustomNode({ stage, x: anchorX, y: anchorY }: { stage: number; x: number; y: number }) {
  const ref = useRef<HTMLSpanElement>(null), binding = getStoryOperationCustomNode(stage)!;
  useEffect(() => {
    if (!ref.current) return;
    return mountStoryOperationCustomNode(ref.current, binding, { x: anchorX, y: anchorY });
  }, [binding, anchorX, anchorY]);
  const [x, y, width, height] = binding.rect;
  return <span ref={ref} aria-hidden="true" data-story-custom-node="STV-MAP-095"
    style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    <svg viewBox={`${x} ${-y - height} ${width} ${height}`} width="100%" height="100%"
      preserveAspectRatio="none" style={{ position: "absolute", inset: 0, visibility: "hidden" }} />
  </span>;
}
