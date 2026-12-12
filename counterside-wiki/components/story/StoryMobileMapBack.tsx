"use client";

import Image from "@/components/AssetImage";
import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { mountStoryButtonTracking } from "@/lib/storyButtonTrackingDom";
import { getStoryFrontCanvasScale } from "@/lib/storyFrontCanvasScale";
import contracts from "@/lib/storyReaderButtonTracking.json";
import { playStoryUiPointerSound } from "@/lib/storyUiAudio";
import styles from "./StoryMobileMapBack.module.css";

const MOBILE_LANDSCAPE = "(hover: none) and (pointer: coarse) and (orientation: landscape)";

function readViewport() {
  return window.matchMedia(MOBILE_LANDSCAPE).matches ? `${window.innerWidth}:${window.innerHeight}` : "";
}

function subscribeViewport(update: () => void) {
  const media = window.matchMedia(MOBILE_LANDSCAPE);
  media.addEventListener("change", update);
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("resize", update);
    window.removeEventListener("orientationchange", update);
  };
}

/** STV-INT-009: website exit only on the topmost mobile chronicle map. */
export default function StoryMobileMapBack() {
  const viewport = useSyncExternalStore(subscribeViewport, readViewport, () => "");
  const shown = viewport !== "";
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    if (!shown || !linkRef.current) return;
    return mountStoryButtonTracking([{
      kind: "back", selector: '[data-story-mobile-map-back="STV-INT-009"]',
      scopeId: "STV-INT-009", ...contracts.back,
    }], linkRef.current);
  }, [shown]);

  if (!shown) return null;
  const [width, height] = viewport.split(":").map(Number);
  const unit = getStoryFrontCanvasScale(width, height);

  return (
    <Link ref={linkRef} href="/" className={styles.back}
      style={{ "--story-front-ui-unit": `${unit}px` } as CSSProperties}
      data-story-mobile-map-back="STV-INT-009"
      aria-label="사이트 메인페이지로 돌아가기" title="사이트 메인페이지로 돌아가기"
      onClick={event => {
        if (event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
          playStoryUiPointerSound(event, "back");
        }
      }}>
      <Image src="/story/reader/ui/nkm_ui_upside_menu_button_back.png"
        alt="" width={232} height={70} draggable={false} unoptimized />
    </Link>
  );
}
