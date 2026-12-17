"use client";

import { useSyncExternalStore } from "react";
import { koreanDate } from "./calendarDates";

function watchDate(update: () => void) {
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const now = Date.now();
    const midnight = Date.parse(`${koreanDate(now)}T00:00:00+09:00`) + 86_400_000;
    timer = window.setTimeout(schedule, midnight - now);
    update();
  }
  schedule();
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pageshow", schedule);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
    window.removeEventListener("pageshow", schedule);
  };
}

// Use the visitor's current Korean date, never the static export's build date.
export function useKoreanDate() {
  return useSyncExternalStore(watchDate, koreanDate, () => "");
}
