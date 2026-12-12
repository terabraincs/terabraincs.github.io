"use client";

import { useEffect, useRef } from "react";
import { StoryHologramFxAnimator, STORY_HOLOGRAM_FX_MARKER, STORY_HOLOGRAM_FX_MAX_DELTA_SECONDS } from "@/lib/storyHologramFx";
import { createStoryHologramFxRenderer } from "@/lib/storyHologramFxRenderer";
import bodyTexture from "./hologram-fx/body.png";
import glitchTexture from "./hologram-fx/glitches.png";

let hologramInstance = 0;
const textureUrls: Record<string, string> = { "body.png": bodyTexture.src, "glitches.png": glitchTexture.src };
let preloadedImages: Promise<Record<string, HTMLImageElement>> | null = null;

export function preloadStoryHologramFxAssets(download?: typeof fetch) {
  if (!preloadedImages) {
    preloadedImages = Promise.all(Object.entries(textureUrls).map(async ([file, url]) => {
      const image = new Image();
      let objectUrl: string | undefined;
      if (download) {
        const response = await download(url);
        if (!response.ok) throw new Error(`홀로그램 텍스처 요청 실패: ${file} (HTTP ${response.status})`);
        objectUrl = URL.createObjectURL(await response.blob());
      }
      try {
        image.src = objectUrl ?? url;
        await image.decode();
        return [file, image] as const;
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    })).then(entries => Object.fromEntries(entries)).catch(error => { preloadedImages = null; throw error; });
  }
  return preloadedImages;
}

export default function StoryHologramFx({ active, revision }: { active: boolean; revision: number }) {
  const root = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    host.dataset.instance = String(++hologramInstance);
    host.dataset.ready = "false";
    delete host.dataset.error;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;pointer-events:none";
    host.append(canvas);
    const animator = new StoryHologramFxAnimator();
    let renderer: ReturnType<typeof createStoryHologramFxRenderer> | undefined;
    let stopped = false, ready = false, wasActive = false, everActive = false;
    let previous = performance.now(), frame = 0;
    const fade = host.parentElement?.querySelector<HTMLElement>("[data-story-actor-fade-layer]");
    const resize = () => {
      const rect = host.getBoundingClientRect(), resolution = window.devicePixelRatio || 1;
      const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
      const pixelsX = Math.max(1, Math.round(width * resolution)), pixelsY = Math.max(1, Math.round(height * resolution));
      if (canvas.width !== pixelsX || canvas.height !== pixelsY) { canvas.width = pixelsX; canvas.height = pixelsY; }
      const scale = Math.min(width / 1920, height / 1080);
      return [width / scale, height / scale] as const;
    };
    const tick = (now: number) => {
      if (stopped) return;
      const enabled = activeRef.current;
      if (enabled) {
        if (!wasActive && everActive) animator.reactivate();
        const nodes = animator.update(wasActive ? Math.min((now - previous) / 1000, STORY_HOLOGRAM_FX_MAX_DELTA_SECONDS) : 0);
        if (ready) {
          const [width, height] = resize();
          // NKCUICharacterViewEffectHologram.SetColor changes CanvasGroup
          // alpha only. Do not apply the actor's RGB brightness/drop shadow.
          const alpha = fade ? Number(getComputedStyle(fade).opacity) : 1;
          const sepia = host.closest("[data-filter]")?.getAttribute("data-filter") === "NCFT_SEPIA";
          renderer!.render(nodes, width, height, alpha);
          host.dataset.sepia = String(sepia);
        }
        host.dataset.state = animator.current;
        host.dataset.nextState = animator.next ?? "";
        host.dataset.normalized = String(animator.normalized);
        everActive = true;
      } else if (ready && wasActive) {
        const [width, height] = resize(); renderer!.render([], width, height);
      }
      previous = now; wasActive = enabled;
      frame = requestAnimationFrame(tick);
    };
    try {
      renderer = createStoryHologramFxRenderer(canvas);
      preloadStoryHologramFxAssets().then(images => renderer!.load(file => images[file])).then(() => {
        if (!stopped) { ready = true; host.dataset.ready = "true"; }
      }).catch(error => { if (!stopped) host.dataset.error = String(error); });
      frame = requestAnimationFrame(tick);
    } catch (error) { host.dataset.error = String(error); }
    return () => { stopped = true; cancelAnimationFrame(frame); renderer?.destroy(); canvas.remove(); };
  }, [revision]);
  return <div ref={root} aria-hidden="true" data-story-hologram-fx={STORY_HOLOGRAM_FX_MARKER}
    data-story-passive-animation="true" data-active={active}
    style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none" }} />;
}
