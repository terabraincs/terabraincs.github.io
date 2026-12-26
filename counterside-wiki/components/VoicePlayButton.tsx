"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "@/components/AssetImage";
import { useHoverPreload } from "@/components/useHoverPreload";
import { loadCloudflareVoice, preloadCloudflareVoice, type BattleVoiceArchiveClip } from "@/lib/cloudflareVoice";
import { setSiteMediaSource, setSiteMediaVolume } from "@/lib/siteMediaVolume";

type VoiceLanguage = "ko" | "ja";
type PlaybackState = "idle" | "loading" | "playing" | "error";

type VoicePlayButtonProps = {
  src: string;
  japaneseSrc?: string;
  label: string;
} & (
  | { number: number; language: VoiceLanguage; battleArchive?: BattleVoiceArchiveClip }
  | { number?: never; language?: never; battleArchive?: never }
);

let stopActiveVoice: (() => void) | null = null;

export default function VoicePlayButtons(props: VoicePlayButtonProps) {
  return <VoicePlayer key={`${props.language ?? "both"}:${props.src}:${props.japaneseSrc ?? ""}`} {...props} />;
}

function VoicePlayer({
  src,
  japaneseSrc = "",
  label,
  number,
  language: selectedLanguage,
  battleArchive,
}: VoicePlayButtonProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const mountedRef = useRef(false);
  const requestRef = useRef(0);
  const objectUrlRef = useRef<string | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackState>("idle");
  const [playbackLanguage, setPlaybackLanguage] = useState<VoiceLanguage>();
  const { hover, cancel } = useHoverPreload(src, battleArchive);
  // Numbered clips without a battle target belong to the unused voice list.
  const canPreload = number === undefined || battleArchive !== undefined;

  const stop = useCallback(function stop() {
    requestRef.current += 1;
    if (stopActiveVoice === stop) stopActiveVoice = null;
    const audio = audioRef.current;
    if (audio?.hasAttribute("src")) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (mountedRef.current) setPlaybackState("idle");
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const audio = audioRef.current;
    return () => {
      mountedRef.current = false;
      audio?.pause();
      stop();
    };
  }, [stop]);

  function handleError() {
    if (mountedRef.current && stopActiveVoice === stop) {
      stop();
      setPlaybackState("error");
    }
  }

  async function togglePlayback(source: string, language: VoiceLanguage) {
    cancel();
    const audio = audioRef.current;
    if (!audio) return;

    if (stopActiveVoice === stop && playbackLanguage === language) {
      stop();
      return;
    }
    stopActiveVoice?.();
    stopActiveVoice = stop;
    const request = ++requestRef.current;
    setPlaybackLanguage(language);
    setPlaybackState("loading");

    try {
      const blob = await loadCloudflareVoice(source, language, battleArchive);
      if (request !== requestRef.current || stopActiveVoice !== stop) return;
      objectUrlRef.current = blob ? URL.createObjectURL(blob) : null;
      setSiteMediaSource(audio, objectUrlRef.current ?? source);
      setSiteMediaVolume(audio, "voice");
      await audio.play();
    } catch {
      if (request === requestRef.current) handleError();
    }
  }

  function playButton(language: VoiceLanguage) {
    const source = language === "ko" ? src : japaneseSrc;
    const languageLabel = language === "ko" ? "한국어" : "일본어";
    const numbered = selectedLanguage !== undefined;
    const iconSize = numbered ? 22 : 18;
    const state = playbackLanguage === language ? playbackState : "idle";
    const active = state === "loading" || state === "playing";
    const action = !source ? "음성 없음" : active ? "정지" : "재생";
    const buttonLabel = `${label} ${languageLabel} ${action}`;

    return (
      <button
        type="button"
        disabled={!source}
        aria-label={buttonLabel}
        aria-pressed={active}
        data-voice-language={language}
        data-voice-playing={active}
        title={state === "error" ? "음원을 재생할 수 없습니다" : buttonLabel}
        {...hover(source && canPreload && !active
          ? () => preloadCloudflareVoice(source, language, battleArchive)
          : undefined)}
        onClick={() => togglePlayback(source, language)}
        className={`flex shrink-0 cursor-pointer items-center justify-center rounded-md border whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-35 ${numbered
          ? "h-12 min-w-[72px] gap-2.5 px-3.5 text-base"
          : "min-h-10 gap-1.5 px-2.5 text-xs font-bold sm:px-3 sm:text-sm"} ${active
          ? "border-[#4f8fd6] bg-[#163e68] text-white"
          : "border-[#4b5160] bg-[#222631] text-[#cfd4dc] enabled:hover:border-white enabled:hover:bg-[#323949] enabled:hover:text-white"}`}
      >
        {numbered ? <span className="min-w-3 text-center tabular-nums">{number}</span> : null}
        <Image
          src={active ? "/ui/AB_UI_COLLECTION_ICON_PAUSE.png" : "/ui/AB_UI_COLLECTION_ICON_PLAY.png"}
          alt=""
          width={iconSize}
          height={iconSize}
          className={`object-contain ${state === "loading" ? "animate-pulse" : ""}`}
        />
        {!numbered ? <span className="w-5">{language === "ja" ? "JP" : "KR"}</span> : null}
      </button>
    );
  }

  return (
    <>
      {selectedLanguage ? playButton(selectedLanguage) : (
        <div role="group" aria-label={label} className="ml-auto inline-flex max-w-full items-center gap-2">
          {playButton("ko")}
          {playButton("ja")}
        </div>
      )}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => {
          if (stopActiveVoice === stop) setPlaybackState("playing");
        }}
        onPause={() => {
          const audio = audioRef.current;
          if (stopActiveVoice === stop && audio?.paused && audio.hasAttribute("src")) stop();
        }}
        onWaiting={() => {
          if (stopActiveVoice === stop) setPlaybackState("loading");
        }}
        onEnded={stop}
        onError={handleError}
      />
    </>
  );
}
