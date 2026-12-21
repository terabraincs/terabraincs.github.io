"use client";

import { useCallback, useEffect, useRef, type PointerEvent } from "react";

// Discard a pending hover if filtering or navigating changes the target.
export function useHoverPreload(scope: unknown, selection?: unknown) {
  const timer = useRef<number | undefined>(undefined);
  const cancel = useCallback(() => window.clearTimeout(timer.current), []);
  useEffect(() => cancel, [scope, selection, cancel]);

  function schedule(event: PointerEvent<HTMLElement>, preload: () => Promise<unknown>, delayMs = 60) {
    if (event.pointerType !== "mouse") return;
    cancel();
    timer.current = window.setTimeout(() => {
      // Speculative failures must not block opening the item normally.
      void preload().catch(() => {});
    }, delayMs);
  }

  const cancelEvents = { onPointerLeave: cancel, onPointerCancel: cancel, onPointerDown: cancel };

  function hover(preload?: () => Promise<unknown>) {
    if (!preload) return {};
    return {
      onPointerEnter(event: PointerEvent<HTMLElement>) {
        schedule(event, preload);
      },
      ...cancelEvents,
    };
  }

  return { hover, cancel, schedule, cancelEvents };
}
