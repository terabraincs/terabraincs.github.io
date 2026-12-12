import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex } from "@/lib/cloudflareZip";
import type { AssetDownloadOptions } from "@/lib/siteDownloadCache";

type MovieSegment = { path: string; sizeBytes: number };
type StoryMovieIndex = {
  assets: Record<string, { sizeBytes: number }>;
  hls?: Record<string, { playlist: MovieSegment; init: MovieSegment; segments: MovieSegment[] }>;
};

const indexPath = "/story-videos/video-index.json";
// The three published fragmented MP4s have matching AVC Main and AAC-LC tracks.
const mediaType = 'video/mp4; codecs="avc1.4d4029,mp4a.40.2"';

export async function downloadStoryMovie(url: string, signal: AbortSignal, downloadFile?: typeof fetch): Promise<Blob[]> {
  async function download(path: string, expectedBytes?: number) {
    signal.throwIfAborted();
    const options: AssetDownloadOptions = { signal, expectedAssetBytes: expectedBytes };
    const response = await (downloadFile ?? fetch)(path, options);
    if (!response.ok) throw new Error(`Movie HTTP ${response.status}: ${path}`);
    const blob = await response.blob();
    if (!blob.size || (expectedBytes !== undefined && expectedBytes !== blob.size)) {
      throw new Error(`Incomplete movie file: ${path}`);
    }
    return blob;
  }
  if (url.startsWith("/story/")) {
    const index = await loadCloudflareIndex<StoryMovieIndex>(indexPath, downloadFile).catch(error => {
      if (downloadFile) throw error;
      return null;
    });
    signal.throwIfAborted();
    const asset = index?.assets[url];
    if (asset) return [await download(cloudflareAssetUrl(url), asset.sizeBytes)];
    const split = index?.hls?.[url];
    if (split?.segments.length) {
      const parts: Blob[] = [];
      for (const file of [split.init, ...split.segments]) {
        parts.push(await download(cloudflareAssetUrl(file.path), file.sizeBytes));
      }
      return parts;
    }
  }
  return [await download(url)];
}

function once(target: EventTarget, name: string, signal: AbortSignal, errors: string[] = []) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const done = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error("Movie event failed: " + name)); };
    const aborted = () => { cleanup(); reject(signal.reason); };
    function cleanup() {
      target.removeEventListener(name, done);
      for (const error of errors) target.removeEventListener(error, failed);
      signal.removeEventListener("abort", aborted);
    }
    target.addEventListener(name, done, { once: true });
    for (const error of errors) target.addEventListener(error, failed, { once: true });
    signal.addEventListener("abort", aborted, { once: true });
  });
}

export function canStreamCloudflareStoryMovie() {
  return typeof MediaSource !== "undefined" && MediaSource.isTypeSupported(mediaType);
}

export type PreparedStoryMovie = {
  parts: readonly Blob[];
  blob: Blob;
  useMediaSource: boolean;
};

export async function prepareStoryMovie(url: string, signal: AbortSignal, download?: typeof fetch): Promise<PreparedStoryMovie> {
  const parts = await downloadStoryMovie(url, signal, download);
  const blob = new Blob(parts, { type: "video/mp4" });
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  const check = async (source: Blob | MediaSource, prefix?: readonly Blob[]) => {
    const controller = new AbortController();
    const attempt = AbortSignal.any([signal, controller.signal, AbortSignal.timeout(15000)]);
    attempt.throwIfAborted();
    const objectUrl = URL.createObjectURL(source);
    try {
      const ready = once(video, "canplay", attempt, ["error"]);
      video.src = objectUrl;
      const append = prefix ? playDownloadedMovieParts(source as MediaSource, video, prefix, attempt) : undefined;
      await Promise.all([ready, append]);
    } finally {
      controller.abort();
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(objectUrl);
    }
  };
  try {
    await check(blob);
    return { parts, blob, useMediaSource: false };
  } catch (error) {
    signal.throwIfAborted();
    if (parts.length < 2 || !canStreamCloudflareStoryMovie()) throw error;
    await check(new MediaSource(), parts.slice(0, 2));
    return { parts, blob, useMediaSource: true };
  }
}

export async function playDownloadedMovieParts(
  media: MediaSource, video: HTMLVideoElement, parts: readonly Blob[], signal: AbortSignal,
) {
  if (media.readyState !== "open") await once(media, "sourceopen", signal, ["sourceclose"]);
  const buffer = media.addSourceBuffer(mediaType);
  for (let index = 0; index < parts.length; index++) {
    // Every fragment is already downloaded. Keep decoded buffers bounded on long movies.
    if (index > 1) {
      const endTime = buffer.buffered.length ? buffer.buffered.end(buffer.buffered.length - 1) : 0;
      while (endTime - video.currentTime > 20) await once(video, "timeupdate", signal, ["error", "emptied"]);
    }
    const bytes = await parts[index].arrayBuffer();
    signal.throwIfAborted();
    buffer.appendBuffer(bytes);
    await once(buffer, "updateend", signal, ["error", "abort"]);
  }
  if (media.readyState === "open") media.endOfStream();
}
