"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import SiteSettings from "@/components/SiteSettings";
import styles from "./StoryMobileViewport.module.css";

const MOBILE_QUERY = "(hover: none) and (pointer: coarse)";
const LANDSCAPE_QUERY = "(orientation: landscape)";
type Mode = "desktop" | "portrait" | "landscape";
type Status = "idle" | "requesting" | "manual";
type Orientation = ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void> };
type FullscreenRoot = HTMLDivElement & { webkitRequestFullscreen?: () => void | Promise<void> };
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void | Promise<void>;
};
type Session = {
  disposed: boolean;
  busy: boolean;
  ownsFullscreen: boolean;
  orientationRequested: boolean;
  timer: number;
};

function readMode(): Mode {
  if (!window.matchMedia(MOBILE_QUERY).matches) return "desktop";
  return window.matchMedia(LANDSCAPE_QUERY).matches ? "landscape" : "portrait";
}

function subscribeMode(update: () => void) {
  const mobile = window.matchMedia(MOBILE_QUERY), landscape = window.matchMedia(LANDSCAPE_QUERY);
  mobile.addEventListener("change", update);
  landscape.addEventListener("change", update);
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", update);
  return () => {
    mobile.removeEventListener("change", update);
    landscape.removeEventListener("change", update);
    window.removeEventListener("resize", update);
    window.removeEventListener("orientationchange", update);
  };
}

function fullscreenElement() {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function releaseOrientation(session: Session) {
  if (!session.orientationRequested) return;
  session.orientationRequested = false;
  try { window.screen.orientation?.unlock?.(); } catch { /* Already released by the browser. */ }
}

/** STV-INT-008: mobile presentation belongs only to the /story route layout. */
export default function StoryMobileViewport({ children, header, footer }: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const mode = useSyncExternalStore(subscribeMode, readMode, (): Mode => "desktop");
  const portrait = mode === "portrait";
  const [status, setStatus] = useState<Status>("idle");
  const rootRef = useRef<FullscreenRoot | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const titleId = useId();

  useEffect(() => {
    const root = rootRef.current;
    const session: Session = { disposed: false, busy: false, ownsFullscreen: false, orientationRequested: false, timer: 0 };
    sessionRef.current = session;
    const onFullscreenChange = () => {
      if (session.ownsFullscreen && fullscreenElement() !== root) {
        session.ownsFullscreen = false;
        releaseOrientation(session);
        window.clearTimeout(session.timer);
        session.busy = false;
        if (!session.disposed) setStatus("idle");
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      session.disposed = true;
      window.clearTimeout(session.timer);
      releaseOrientation(session);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      if (root && session.ownsFullscreen && fullscreenElement() === root) {
        const doc = document as FullscreenDocument;
        try {
          const exit = doc.fullscreenElement === root ? doc.exitFullscreen : doc.webkitExitFullscreen;
          if (exit) void Promise.resolve(exit.call(doc)).catch(() => {});
        } catch { /* Removing the fullscreen root may have already exited. */ }
      }
      if (sessionRef.current === session) sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!portrait) return;
    const previous = document.activeElement;
    buttonRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [portrait]);

  const requestLandscape = async () => {
    const root = rootRef.current, session = sessionRef.current;
    if (!root || !session || session.disposed || session.busy) return;
    session.busy = true;
    window.clearTimeout(session.timer);
    setStatus("requesting");

    // The shared story layout remains mounted when map -> Reader -> map.
    // Request only from the user's button; rejected APIs lead to manual help.
    if (fullscreenElement() !== root) {
      try {
        if (typeof root.requestFullscreen === "function") {
          await root.requestFullscreen({ navigationUI: "hide" });
        } else if (typeof root.webkitRequestFullscreen === "function") {
          await root.webkitRequestFullscreen();
        }
        session.ownsFullscreen = fullscreenElement() === root;
      } catch { /* Orientation locking may still work in an installed web app. */ }
    }
    if (session.disposed) return;

    const orientation = window.screen.orientation as Orientation | undefined;
    if (typeof orientation?.lock !== "function") {
      session.busy = false;
      setStatus("manual");
      return;
    }
    try {
      session.orientationRequested = true;
      await orientation.lock("landscape");
      if (session.disposed) return;
      if (window.matchMedia(LANDSCAPE_QUERY).matches) {
        session.busy = false;
        setStatus("idle");
      } else {
        // A resolved API promise alone is not proof of a rotated viewport.
        session.timer = window.setTimeout(() => {
          if (session.disposed) return;
          session.busy = false;
          setStatus(window.matchMedia(LANDSCAPE_QUERY).matches ? "idle" : "manual");
        }, 1500);
      }
    } catch {
      if (!session.disposed) {
        releaseOrientation(session);
        session.busy = false;
        setStatus("manual");
      }
    }
  };

  return (
    <div ref={rootRef} className={styles.root} data-story-mobile-viewport="STV-INT-008" data-story-mobile-mode={mode}>
      <div className={styles.content} inert={portrait} aria-hidden={portrait ? true : undefined}>
        {children}
      </div>
      {portrait ? (
        <div className={styles.portraitPage} data-story-mobile-portrait-shell="STV-INT-008"
          onKeyDown={event => event.stopPropagation()}>
          {header}
          <main className={styles.prompt} aria-labelledby={titleId} data-story-mobile-prompt={status}>
          <div className={styles.card}>
            <svg className={styles.icon} viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect x="10" y="20" width="44" height="26" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M48 28v10M14 14a23 23 0 0 1 36-2m-7-1 8 1-1-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h2 id={titleId} aria-live="polite">{status === "manual" ? "기기를 가로로 돌려주세요" : "가로 화면으로 보기"}</h2>
            <button ref={buttonRef} type="button" onClick={requestLandscape} disabled={status === "requesting"}>
              {status === "requesting" ? "전환 중…" : status === "manual" ? "다시 시도" : "가로로 보기"}
            </button>
          </div>
          </main>
          {footer}
          <SiteSettings placement="story" />
        </div>
      ) : <SiteSettings placement="story" />}
    </div>
  );
}
