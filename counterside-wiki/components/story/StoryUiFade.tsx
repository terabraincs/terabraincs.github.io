"use client";

import { useLayoutEffect, useRef } from "react";
import { mountStoryUiFade } from "@/lib/storyUiFadeDom";
import type { StoryUiFadeDirection } from "@/lib/storyUiFade";
import styles from "./StoryUiFade.module.css";

export type StoryUiFadeRequest = {
  sequence: number;
  kind: "operation-entry" | "countercase-entry" | "operation-exit";
  direction: StoryUiFadeDirection; durationMs: number;
};

export default function StoryUiFade({ request, onActiveChange, onComplete }: {
  request: StoryUiFadeRequest | null;
  onActiveChange: (kind: StoryUiFadeRequest["kind"], active: boolean) => void;
  onComplete: (kind: StoryUiFadeRequest["kind"]) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onActiveChange, onComplete });
  useLayoutEffect(() => { callbacks.current = { onActiveChange, onComplete }; });
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    if (!request) { node.style.display = "none"; return; }
    return mountStoryUiFade(node, { direction: request.direction, durationMs: request.durationMs,
      onActiveChange: active => callbacks.current.onActiveChange(request.kind, active),
      onComplete: () => callbacks.current.onComplete(request.kind) });
  }, [request]);
  return <div ref={element} className={styles.overlay} aria-hidden="true"
    data-story-ui-fade-kind={request?.kind} data-story-ui-fade-sequence={request?.sequence} />;
}
