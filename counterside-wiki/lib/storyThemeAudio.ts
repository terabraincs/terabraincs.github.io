import { createStoryAudio } from "@/lib/storyAudioCache";
import { getStoryClientAudioVolume } from "@/lib/storyAudioVolume";
import { setSiteMediaSource, setSiteMediaVolume } from "@/lib/siteMediaVolume";
import { openStoryThemeStream } from "@/lib/storyThemeParts";

type ActiveStoryTheme = {
  audio: HTMLAudioElement;
  url: string;
  close?: () => void;
};

let activeStoryTheme: ActiveStoryTheme | null = null;

function normalizeAudioUrl(path: string) {
  if (!path || typeof window === "undefined") {
    return "";
  }

  return new URL(path, window.location.href).href;
}

export function playStoryNodeTheme(path: string) {
  return playStoryTheme(path, 1, undefined, false, true);
}

export function playStoryTheme(
  path: string,
  volume = 1,
  startTime?: number,
  restart = false,
  nodeTheme = false,
) {
  const url = normalizeAudioUrl(path);
  const normalizedLocalVolume = Math.min(Math.max(volume, 0), 1);
  const normalizedVolume = getStoryClientAudioVolume(
    "bgm",
    normalizedLocalVolume,
  );
  const previousTime = activeStoryTheme?.audio.currentTime ?? 0;
  const requestedTime =
    startTime === undefined
      ? undefined
      : startTime < 0
        ? previousTime
        : startTime;

  if (!url) {
    stopStoryTheme();
    return null;
  }

  if (activeStoryTheme?.url === url && !restart) {
    setSiteMediaVolume(activeStoryTheme.audio, "bgm", normalizedVolume);

    if (activeStoryTheme.audio.paused) {
      void activeStoryTheme.audio.play().catch(() => undefined);
    }

    return activeStoryTheme.audio;
  }

  stopStoryTheme();

  const stream = nodeTheme ? openStoryThemeStream(url) : undefined;
  const audio = stream ? new Audio() : createStoryAudio(url);
  audio.loop = true;
  setSiteMediaVolume(audio, "bgm", normalizedVolume);

  if (requestedTime !== undefined && Number.isFinite(requestedTime)) {
    audio.currentTime = Math.max(requestedTime, 0);
  }

  activeStoryTheme = { audio, url, close: stream?.close };
  function failed() {
    if (activeStoryTheme?.audio === audio) {
      activeStoryTheme.close?.();
      activeStoryTheme = null;
    }
  }
  if (stream) {
    const fallback = () => {
      if (activeStoryTheme?.audio !== audio || !activeStoryTheme.close) return;
      activeStoryTheme.close();
      activeStoryTheme.close = undefined;
      const position = audio.currentTime;
      setSiteMediaSource(audio, url);
      if (position > 0) audio.currentTime = position;
      void audio.play().catch(failed);
    };
    audio.addEventListener("error", fallback, { once: true });
    setSiteMediaSource(audio, stream.url);
    void audio.play().catch(fallback);
  } else {
    void audio.play().catch(failed);
  }

  return audio;
}

export function hasActiveStoryTheme(path: string) {
  const url = normalizeAudioUrl(path);

  return Boolean(
    url &&
      activeStoryTheme?.url === url &&
      !activeStoryTheme.audio.ended,
  );
}

export function getActiveStoryThemeState() {
  if (!activeStoryTheme) {
    return null;
  }

  return {
    currentTime: activeStoryTheme.audio.currentTime,
    paused: activeStoryTheme.audio.paused,
    url: activeStoryTheme.url,
  };
}

export function stopStoryTheme() {
  activeStoryTheme?.audio.pause();
  activeStoryTheme?.close?.();
  activeStoryTheme = null;
}
