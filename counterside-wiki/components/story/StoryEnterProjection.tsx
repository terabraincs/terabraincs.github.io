"use client";

import { cloneElement, useCallback, useState, type CSSProperties, type ReactElement } from "react";
import { createPortal } from "react-dom";

/** Keep the original layout/animation reference while painting the same Enter
 * link above a device-aligned sprite, outside the logical stage transform. */
export default function StoryEnterProjection({ children, scope = "seasonal" }: { children: ReactElement<{ className?: string; style?: CSSProperties }>; scope?: "detail" | "seasonal" }) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const attach = useCallback((proxy: HTMLDivElement | null) => {
    if (!proxy) return;
    const root = proxy.closest<HTMLElement>(scope === "detail" ? "[data-story-chronicle-detail-surface]" : "[data-story-seasonal-viewer]"), lens = proxy.querySelector("svg");
    const stage = root?.querySelector<HTMLElement>(scope === "detail" ? "[data-story-chronicle-detail-safearea]" : "[data-story-seasonal-canvas-scaler]");
    if (!root || !stage || !lens) throw new Error("Enter projection source stage absent");
    const host = document.createElement("div"), wrapper = document.createElement("div");
    host.dataset.storyEnterPaintHost = "STV-CHR-069"; host.style.cssText = "position:absolute;inset:0;pointer-events:none";
    host.style.zIndex = getComputedStyle(stage).zIndex;
    wrapper.dataset.storyEnterProjection = "STV-CHR-069"; wrapper.style.cssText = "position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none";
    root.insertBefore(host, stage.nextSibling); host.append(wrapper); let frame = 0;
    const syncInert = () => { const inert = !!proxy.closest("[inert]"); if (wrapper.inert !== inert) wrapper.inert = inert; };
    const inertObserver = new MutationObserver(syncInert);
    inertObserver.observe(stage, { subtree: true, attributes: true, attributeFilter: ["inert"] });
    const update = () => {
      const matrix = lens.getScreenCTM(), box = proxy.getBoundingClientRect(), origin = host.getBoundingClientRect();
      let alpha = Number(getComputedStyle(proxy).opacity), visible = box.width > 0 && box.height > 0;
      for (let node = proxy.parentElement; node && node !== root; node = node.parentElement) { const style = getComputedStyle(node); alpha *= Number(style.opacity); if (style.visibility === "hidden" || style.display === "none") visible = false; }
      if (matrix && Math.abs(matrix.a) > 0 && Math.abs(matrix.d) > 0) {
        wrapper.style.width = `${box.width / matrix.a}px`; wrapper.style.height = `${box.height / matrix.d}px`;
        wrapper.style.transform = `matrix(${matrix.a},${matrix.b},${matrix.c},${matrix.d},${matrix.e - origin.x},${matrix.f - origin.y})`;
      }
      wrapper.style.opacity = String(alpha); wrapper.style.visibility = visible ? "visible" : "hidden"; syncInert();
      frame = requestAnimationFrame(update);
    }; update(); setTarget(wrapper);
    return () => { cancelAnimationFrame(frame); inertObserver.disconnect(); host.remove(); };
  }, [scope]);
  return <>
    <div ref={attach} className={children.props.className} style={{ ...children.props.style, visibility: "hidden", pointerEvents: "none" }} aria-hidden="true" data-story-enter-layout-proxy="STV-CHR-069">
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }} />
    </div>
    {target ? createPortal(cloneElement(children, { style: { ...children.props.style, position: "absolute", left: 0, top: 0, right: "auto", bottom: "auto", animation: "none" } }), target) : null}
  </>;
}
