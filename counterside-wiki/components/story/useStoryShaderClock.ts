"use client";

import { useEffect, useMemo } from "react";
import { StoryShaderClock } from "@/lib/storyShaderTime";

export default function useStoryShaderClock() {
  const clock = useMemo(() => new StoryShaderClock(), []);
  useEffect(() => {
    let frame = 0;
    const tick = (now: number) => { clock.advance(now); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [clock]);
  return clock;
}
