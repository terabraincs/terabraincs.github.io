"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { mountCounterCaseIntro } from "@/lib/storyCounterCaseIntroDom";

// STV-MAP-084: a hidden retained normal UI is different from a destroyed scene UI.
export default function useStoryCounterCaseIntro(node: RefObject<HTMLElement | null>, act: number) {
  const controller = useRef<ReturnType<typeof mountCounterCaseIntro> | null>(null);
  useLayoutEffect(() => {
    controller.current ??= mountCounterCaseIntro();
    controller.current.sync(node.current, act);
  });
  useLayoutEffect(() => () => { controller.current?.dispose(); controller.current = null; }, []);
}
