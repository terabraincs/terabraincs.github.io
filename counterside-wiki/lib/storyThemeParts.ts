import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { createStoryAssetDownload } from "@/lib/storyAssetDownload";
import type { AssetDownloadOptions } from "@/lib/siteDownloadCache";
import parts from "@/lib/data/story-theme-parts.json";

const workerPath = "/story-theme-sw.js";
const intros = new Map<number, Promise<Blob>>();
type Track = (typeof parts.tracks)[keyof typeof parts.tracks];
const tracks = new Map<string, Track>(Object.entries(parts.tracks).map(([file, track]) =>
  [cloudflareAssetUrl("/music/audio/" + file), track]));

async function downloadPart(file: string, size: number, signal?: AbortSignal) {
  const url = cloudflareAssetUrl("/site-runtime/parts/story-themes/" + file);
  const options: AssetDownloadOptions = { expectedAssetBytes: size };
  const response = await createStoryAssetDownload(signal, undefined, 15000, "story")(url, options);
  const blob = await response.blob();
  if (!response.ok || blob.size !== size) throw new Error("Incomplete story theme part");
  return blob;
}

function introPack(index: number) {
  const pending = intros.get(index);
  if (pending) return pending;
  const archive = parts.archives[index];
  const request = downloadPart(archive.file, archive.size);
  intros.set(index, request);
  void request.catch(() => {
    if (intros.get(index) === request) intros.delete(index);
  });
  return request;
}

export function prepareStoryThemes() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext || !crypto.randomUUID) return;
  const workers = navigator.serviceWorker;
  const script = new URL(workerPath, location.origin).href;
  if (workers.controller && workers.controller.scriptURL !== script) return;
  let mounted = true;
  // Don't install over another application on the same origin.
  void workers.getRegistration("/").then(async current => {
    const existing = current?.active ?? current?.waiting ?? current?.installing;
    if (!mounted || (existing && existing.scriptURL !== script)) return;
    await workers.register(workerPath);
    if (mounted) parts.archives.forEach((_, index) => introPack(index));
  }).catch(() => { /* Original direct audio remains available. */ });
  return () => {
    mounted = false;
    intros.clear();
  };
}

// Only node themes use the split stream. The cutscene reader keeps its own
// completely downloaded audio and explicit playback offsets.
export function openStoryThemeStream(original: string) {
  const track = tracks.get(original);
  if (!track || !navigator.serviceWorker?.controller
    || navigator.serviceWorker.controller.scriptURL !== new URL(workerPath, location.origin).href) return;
  const url = new URL("/story-theme-stream/" + crypto.randomUUID() + ".ogg", location.origin);
  url.searchParams.set("size", String(track.size));
  const controller = new AbortController();
  const boundary = track.length;
  const intro = introPack(track.archive).then(blob => blob.slice(track.offset, track.offset + track.length));
  const tail = downloadPart(track.tail, track.size - track.length, controller.signal);
  // A rapid node change may cancel the download before the worker requests it.
  void Promise.all([intro, tail]).catch(() => undefined);

  function respond(event: MessageEvent) {
    const { type, url: requested, first, end } = event.data ?? {};
    if (type !== "story-theme" || requested !== url.href || !event.ports[0]) return;
    const port = event.ports[0];
    async function send() {
      try {
        if (first < boundary) {
          const head = (await intro).slice(first, end);
          if (end <= boundary) {
            port.postMessage(head);
            return;
          }
          port.postMessage(head);
        }
        port.postMessage((await tail).slice(Math.max(0, first - boundary), end - boundary));
      } catch {
        port.postMessage(null);
      } finally {
        port.close();
      }
    }
    void send();
  }
  navigator.serviceWorker.addEventListener("message", respond);
  return {
    url: url.href,
    close() {
      navigator.serviceWorker.removeEventListener("message", respond);
      controller.abort();
    },
  };
}
