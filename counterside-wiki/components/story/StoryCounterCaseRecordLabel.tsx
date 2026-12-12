"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { counterCaseRecordLabelSource, getCounterCaseRecordLabel } from "@/lib/storyCounterCaseRecordLabel";
import { mountCounterCaseRecordLabel } from "@/lib/storyCounterCaseRecordLabelDom";
import styles from "./StoryCounterCaseRecordLabel.module.css";

export default function StoryCounterCaseRecordLabel() {
  const instance = useId();
  const element = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [layout, setLayout] = useState(() => getCounterCaseRecordLabel(1920, 1080));
  useLayoutEffect(() => {
    let resolution: MediaQueryList | null = null;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      setLayout(getCounterCaseRecordLabel(window.innerWidth, window.innerHeight, dpr));
      resolution?.removeEventListener("change", resize);
      resolution = window.matchMedia(`(resolution: ${dpr}dppx)`);
      resolution.addEventListener("change", resize);
    };
    resize();
    setPortal(element.current?.closest<HTMLElement>('[aria-label="카운터케이스 기록"]') ?? null);
    window.addEventListener("resize", resize);
    return () => { window.removeEventListener("resize", resize); resolution?.removeEventListener("change", resize); };
  }, []);
  useLayoutEffect(() => {
    if (!element.current || !canvas.current || !portal || layout.status !== "native") return;
    return mountCounterCaseRecordLabel(element.current, canvas.current, portal, layout);
  }, [layout, portal]);
  if (layout.status !== "native") {
    return <strong data-story-countercase-label="STV-MAP-089"
      data-story-countercase-label-status={layout.status}>{counterCaseRecordLabelSource.label}</strong>;
  }
  const { preferredWidth, height } = layout;
  return (
    <strong
      ref={element}
      data-story-countercase-label="STV-MAP-089"
      data-story-countercase-label-instance={instance}
      data-story-countercase-label-status={layout.status}
      data-story-countercase-label-pixels={layout.pixels}
      data-story-countercase-label-scale={layout.scale}
      data-story-countercase-label-preferred={preferredWidth}
      style={{ width: `calc(${preferredWidth} * var(--story-front-ui-unit))`,
        height: `calc(${height} * var(--story-front-ui-unit))` }}
    >
      <span className={styles.accessibleText}>{counterCaseRecordLabelSource.label}</span>
      {portal && createPortal(<canvas ref={canvas} className={styles.raster}
        data-story-countercase-label-canvas={instance} aria-hidden="true" />, portal)}
    </strong>
  );
}
