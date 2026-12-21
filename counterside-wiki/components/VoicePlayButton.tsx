"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "@/components/AssetImage";
import { useVoiceLanguage } from "@/components/VoiceLanguageControls";
import { useHoverPreload } from "@/components/useHoverPreload";
import { loadCloudflareVoice, preloadCloudflareVoice, type BattleVoiceArchiveClip } from "@/lib/cloudflareVoice";
import { setSiteMediaSource, setSiteMediaVolume } from "@/lib/siteMediaVolume";

type PlaybackState = "idle" | "loading" | "playing" | "error";

type VoicePlayButtonProps = {
  src: string;
  japaneseSrc?: string;
  label: string;
  number?: number;
  battleArchive?: BattleVoiceArchiveClip;
};

let stopActiveVoice: (() => void) | null = null;

const numberedButtonClassName =
  "flex h-12 min-w-[72px] shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-md border px-3.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed";

function VoicePlaybackIcon({
  isPlaying = false,
  isLoading = false,
  compact = false,
}: {
  isPlaying?: boolean;
  isLoading?: boolean;
  compact?: boolean;
}) {
  return (
    <Image
      src={isPlaying
        ? "/ui/AB_UI_COLLECTION_ICON_PLAY.png"
        : "/ui/AB_UI_COLLECTION_ICON_PAUSE.png"}
      alt=""
      width={compact ? 22 : isPlaying ? 31 : 34}
      height={compact ? 22 : 34}
      className={`${compact ? "h-[22px] w-[22px] object-contain" : ""} ${isLoading ? "animate-pulse" : ""}`}
    />
  );
}

export default function VoicePlayButton({
  src,
  japaneseSrc,
  label,
  number,
  battleArchive,
}: VoicePlayButtonProps) {
  const language = useVoiceLanguage();
  const selectedSrc = language === "ja" ? japaneseSrc ?? "" : src;
  const languageLabel = language === "ja" ? "일본어" : "한국어";

  if (!selectedSrc) {
    const unavailableLabel = `${languageLabel} 음성 없음`;

    if (number !== undefined) {
      return (
        <button
          type="button"
          disabled
          aria-label={`${label} ${unavailableLabel}`}
          aria-pressed={false}
          data-voice-playing="false"
          title={unavailableLabel}
          className={`${numberedButtonClassName} border-[#4b5160] bg-[#222631] text-[#cfd4dc] opacity-30`}
        >
          <span className="min-w-3 text-center text-base tabular-nums">{number}</span>
          <VoicePlaybackIcon compact />
        </button>
      );
    }

    return (
      <span className="flex shrink-0 items-center gap-2">
        <span className="text-xs text-[#9ca3af]">{unavailableLabel}</span>
        <button
          type="button"
          disabled
          aria-label={`${label} ${unavailableLabel}`}
          data-voice-playing="false"
          title={unavailableLabel}
          className="flex h-10 w-10 shrink-0 items-center justify-center opacity-30"
        >
          <VoicePlaybackIcon />
        </button>
      </span>
    );
  }

  return (
    <VoicePlayer
      key={`${language ?? "ko"}:${selectedSrc}`}
      src={selectedSrc}
      language={language ?? "ko"}
      battleArchive={battleArchive}
      label={language ? `${label} ${languageLabel}` : label}
      number={number}
    />
  );
}

function VoicePlayer({
  src,
  language,
  battleArchive,
  label,
  number,
}: {
  src: string;
  language: "ko" | "ja";
  battleArchive?: BattleVoiceArchiveClip;
  label: string;
  number?: number;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const mountedRef = useRef(false);
  const requestRef = useRef(0);
  const objectUrlRef = useRef<string | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackState>("idle");
  const isPlaying = playbackState === "playing";
  const isPlaybackActive = isPlaying || playbackState === "loading";
  const { hover, cancel } = useHoverPreload(src, battleArchive);
  // Numbered clips without a battle target belong to the unused voice list.
  const canPreload = !isPlaybackActive && (number === undefined || battleArchive !== undefined);
  const buttonLabel = isPlaying ? `${label} 일시정지` : `${label} 재생`;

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

  async function togglePlayback() {
    cancel();
    const audio = audioRef.current;
    if (!audio) return;

    if (stopActiveVoice === stop) {
      stop();
      return;
    }
    stopActiveVoice?.();
    stopActiveVoice = stop;
    const request = ++requestRef.current;
    setPlaybackState("loading");

    try {
      const blob = await loadCloudflareVoice(src, language, battleArchive);
      if (request !== requestRef.current || stopActiveVoice !== stop) return;
      objectUrlRef.current = blob ? URL.createObjectURL(blob) : null;
      setSiteMediaSource(audio, objectUrlRef.current ?? src);
      setSiteMediaVolume(audio, "voice");
      await audio.play();
    } catch {
      if (request === requestRef.current) handleError();
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={buttonLabel}
        aria-pressed={number !== undefined ? isPlaybackActive : undefined}
        data-voice-playing={isPlaybackActive ? "true" : "false"}
        title={playbackState === "error" ? "음원을 재생할 수 없습니다" : buttonLabel}
        {...hover(canPreload ? () => preloadCloudflareVoice(src, language, battleArchive) : undefined)}
        onClick={togglePlayback}
        className={number !== undefined
          ? `${numberedButtonClassName} ${isPlaybackActive
            ? "border-[#4f8fd6] bg-[#163e68] text-white"
            : "border-[#4b5160] bg-[#222631] text-[#cfd4dc] hover:border-white hover:bg-[#2a2f3c] hover:text-white"}`
          : "flex h-10 w-10 shrink-0 items-center justify-center transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"}
      >
        {number !== undefined ? (
          <>
            <span className="min-w-3 text-center text-base tabular-nums">{number}</span>
            <VoicePlaybackIcon isPlaying={isPlaying} isLoading={playbackState === "loading"} compact />
          </>
        ) : (
          <VoicePlaybackIcon isPlaying={isPlaying} isLoading={playbackState === "loading"} />
        )}
      </button>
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
