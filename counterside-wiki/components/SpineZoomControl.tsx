"use client";

import { useRef, useState } from "react";
import styles from "./SpineViewer.module.css";

export default function SpineZoomControl({
  zoom, disabled, onChange, minZoom = 0.02, maxZoom = 8, testId = "spine-zoom-value",
}: {
  zoom: number; disabled: boolean; onChange: (nextZoom: number) => void;
  minZoom?: number; maxZoom?: number; testId?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelEditRef = useRef(false);
  const percent = zoom < 0.01 ? Math.round(zoom * 1000) / 10 : Math.round(zoom * 100);
  function finishEditing(value: string) {
    if (!cancelEditRef.current && value.trim()) {
      const percent = Number(value);
      if (Number.isFinite(percent) && percent > 0) onChange(percent / 100);
    }
    cancelEditRef.current = false;
    setDraft(null);
  }
  if (draft !== null) {
    return <label className={styles.zoomInput} data-testid={testId}>
      <input type="number" inputMode="decimal" min={minZoom * 100} max={maxZoom * 100} step="any"
        aria-label="확대 배율 입력" value={draft} autoFocus
        onFocus={event => event.currentTarget.select()}
        onChange={event => setDraft(event.target.value)}
        onBlur={event => finishEditing(event.currentTarget.value)}
        onKeyDown={event => {
          if (event.key === "Enter" || event.key === "Escape") {
            event.preventDefault(); cancelEditRef.current = event.key === "Escape"; event.currentTarget.blur();
          }
        }} />
      <span aria-hidden="true">%</span>
    </label>;
  }
  return <button type="button" className={styles.zoomValue} aria-label="현재 확대 배율"
    title="확대 배율 직접 입력" disabled={disabled} data-testid={testId}
    onClick={() => setDraft(String(percent))}>{percent}%</button>;
}
