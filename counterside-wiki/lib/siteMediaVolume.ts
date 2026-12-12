import { getSiteAudioGain, subscribeToSiteAudio, type SiteAudioCategory } from "@/lib/siteAudioLevels";

type MediaVolume = {
  category: SiteAudioCategory;
  baseVolume: number;
  refresh: () => void;
};

const bindings = new WeakMap<HTMLMediaElement, MediaVolume>();
let canSetVolume: boolean | undefined;
let audioContext: AudioContext | undefined;

function supportsMediaVolume() {
  if (canSetVolume === undefined) {
    const probe = document.createElement("audio");
    probe.volume = 0.5;
    canSetVolume = probe.volume === 0.5;
  }
  return canSetVolume;
}

function unlockAudioContext() {
  audioContext ??= new AudioContext();
  if (audioContext.state !== "running") void audioContext.resume().catch(() => undefined);
  return audioContext;
}

export function registerSiteAudioGesture() {
  if (supportsMediaVolume() || typeof AudioContext === "undefined") return;
  function unlock(event: Event) {
    if (event.isTrusted) unlockAudioContext();
  }
  window.addEventListener("click", unlock, true);
  window.addEventListener("keydown", unlock, true);
  return () => {
    window.removeEventListener("click", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  };
}

export function setSiteMediaSource(media: HTMLMediaElement, url: string) {
  // A Web Audio source requires CORS permission for hosted audio files.
  if (!supportsMediaVolume() && new URL(url, window.location.href).origin !== window.location.origin) {
    media.crossOrigin = "anonymous";
  }
  media.src = url;
}

export function createSiteAudio(url: string) {
  const audio = new Audio();
  setSiteMediaSource(audio, url);
  return audio;
}

export function setSiteMediaVolume(media: HTMLMediaElement, category: SiteAudioCategory, baseVolume = 1) {
  const previous = bindings.get(media);
  if (previous) {
    previous.category = category;
    previous.baseVolume = baseVolume;
    previous.refresh();
    return;
  }

  const supportsVolume = supportsMediaVolume();
  let graph: { source: MediaElementAudioSourceNode; gain: GainNode; context: AudioContext } | undefined;
  let unsubscribe: (() => void) | undefined;
  // Preserve caller-supplied muted state when a browser cannot use either gain path.
  const initialMute = media.muted;

  const binding: MediaVolume = {
    category,
    baseVolume,
    refresh() {
      const volume = Math.min(Math.max(binding.baseVolume * getSiteAudioGain(binding.category), 0), 1);
      if (supportsVolume) media.volume = volume;
      else if (graph) graph.gain.gain.value = volume;
      else media.muted = initialMute || volume === 0;
    },
  };
  bindings.set(media, binding);

  function start() {
    if (media.paused || unsubscribe) return;
    if (!supportsVolume && typeof AudioContext !== "undefined") {
      try {
        if (!graph) {
          const context = unlockAudioContext();
          const gain = context.createGain();
          graph = { context, gain, source: context.createMediaElementSource(media) };
          media.muted = initialMute;
        }
        graph.source.connect(graph.gain);
        graph.gain.connect(graph.context.destination);
      } catch {
        // Keep native playback available if Web Audio cannot attach to this element.
      }
    }
    binding.refresh();
    unsubscribe = subscribeToSiteAudio(binding.refresh);
  }

  function stop() {
    unsubscribe?.();
    unsubscribe = undefined;
    graph?.source.disconnect();
    graph?.gain.disconnect();
  }

  media.addEventListener("play", start);
  media.addEventListener("pause", () => { if (media.paused) stop(); });
  media.addEventListener("ended", stop);
  media.addEventListener("error", stop);
  binding.refresh();
  start();
}
