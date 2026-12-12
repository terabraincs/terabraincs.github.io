"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getCounterCaseActGrid } from "@/lib/storyCounterCaseActGrid";

// STV-MAP-092: repopulate the episode50 layout when its source Canvas changes.
export default function useStoryCounterCaseActGrid(count: number, active: boolean) {
  const [size, setSize] = useState({ width: 1920, height: 1080, revision: 0 });
  const requested = useRef({ width: 1920, height: 1080 });
  const activeRef = useRef(active), pending = useRef(false), opened = useRef(false);
  const frame = useRef<number | null>(null), schedule = useRef<() => void>(() => {});
  useLayoutEffect(() => { activeRef.current = active; });
  useLayoutEffect(() => {
    const apply = () => {
      pending.current = false;
      setSize(previous => ({ ...requested.current, revision: previous.revision + 1 }));
    };
    schedule.current = () => {
      if (frame.current !== null || !activeRef.current) return;
      // LoopScrollRect.RepopulateCells yields one frame before its callback.
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        if (activeRef.current && pending.current) flushSync(apply);
      });
    };
    const resize = () => {
      const next = { width: window.innerWidth, height: window.innerHeight };
      if (next.width === requested.current.width && next.height === requested.current.height) return;
      requested.current = next; pending.current = true; schedule.current();
    };
    resize();window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (!active) return;
    if (!opened.current) {
      opened.current = true; pending.current = false;
      setSize(previous => ({ ...requested.current, revision: previous.revision }));
    } else if (pending.current) schedule.current();
  }, [active]);
  return { ...getCounterCaseActGrid(size.width, size.height, count), revision: size.revision };
}
