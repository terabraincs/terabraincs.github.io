import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
import {
  buildStoryOperationCustomImages, getStoryCustomFontPixels, storyOperationCustomNodeSource,
  type StoryCustomBinding, type StoryCustomDrawImage, type StoryCustomFontRole,
  type StoryCustomFontSample, type StoryCustomNode,
} from "./storyOperationCustomNodes.ts";
import { createStoryCustomNodeRenderer } from "./storyOperationCustomNodeRenderer.ts";

const base = storyOperationCustomNodeSource.base;
const updates = new Set<() => Promise<void>>();
let animation = 0, serial = 0;
let running = false, pendingLayout = false;
const routes = new Map<HTMLElement, number>();
let engine: { canvas: HTMLCanvasElement; paint: ReturnType<typeof createStoryCustomNodeRenderer> } | null = null;
let nodes: Promise<StoryCustomNode[]> | null = null;
const samples = new Map<string, Promise<StoryCustomFontSample>>();
async function json<T>(url: string): Promise<T> {
  const response = await fetchCloudflareCatalogAsset(url);
  if (!response.ok) throw new Error(`Story custom-node HTTP ${response.status}: ${url}`);
  return response.json();
}
function font(role: StoryCustomFontRole, pixels: number) {
  const key = `${role}/${pixels}`;
  let promise = samples.get(key);
  if (!promise) {
    promise = json<StoryCustomFontSample>(`${base}/fonts/${role}/pixel-${pixels}.json`);
    samples.set(key, promise); void promise.catch(() => samples.delete(key));
    if (samples.size > 96) samples.delete(samples.keys().next().value!);
  }
  return promise;
}
async function flush() {
  if (running) { pendingLayout = true; return; }
  running = true;
  try {
    do { pendingLayout = false; for (const update of Array.from(updates)) await update(); } while (pendingLayout && updates.size);
  } finally { running = false; }
}
function schedule() {
  if (!animation && updates.size) animation = requestAnimationFrame(() => {
    animation = 0; void flush().finally(schedule);
  });
}
const onScroll = () => { void flush(); };
const onTracking = (event: Event) => {
  const button = (event as CustomEvent<HTMLElement>).detail;
  if (button?.hasAttribute("data-story-operation-custom-node")) void flush();
};
export function notifyStoryOperationCustomNodeLayout(route: HTMLElement) {
  if (routes.has(route)) void flush();
}

export function mountStoryOperationCustomNode(root: HTMLElement, binding: StoryCustomBinding, placement: { x: number; y: number }) {
  const button = root.closest<HTMLButtonElement>("[data-story-operation-stage-id]")!;
  const svg = root.querySelector("svg")!;
  const route = root.closest<HTMLElement>("[data-story-operation-stage-scroll]") ??
    root.closest<HTMLElement>("[data-story-operation-stage-canvas-scale]")!.parentElement!;
  const host = route.parentElement!;
  const tiles: HTMLCanvasElement[] = [];
  let disposed = false, signature = "";
  const hide = () => { signature = ""; tiles.forEach(canvas => { canvas.style.display = "none"; }); };
  const fail = (error: unknown) => {
    if (disposed) return;
    root.dataset.storyCustomNodeStatus = "error"; updates.delete(update); hide(); console.error("STV-MAP-095", error);
  };
  const update = async () => {
    try {
      if (disposed || !root.isConnected || !root.getClientRects().length) { hide(); return; }
      const matrix = svg.getScreenCTM(); if (!matrix) return;
      const ratio = devicePixelRatio, width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
      const scale = getStoryFrontCanvasScale(width, height), trackingScale = Number(button.dataset.storyButtonScale ?? 1);
      // Source anchors belong to the ACT canvas, independently of the button
      // press. Reading the pressed hit Rect introduces a second float rounding
      // and moves a stationary center by 1/32768px at some scales.
      const origin = button.parentElement!.getBoundingClientRect();
      const centerX = origin.left * ratio + placement.x * scale;
      const centerY = origin.top * ratio + placement.y * scale;
      const selected = button.dataset.active === "true", clip = route.getBoundingClientRect();
      let opacity = 1;
      for (let owner: HTMLElement | null = root; owner; owner = owner.parentElement) opacity *= Number(getComputedStyle(owner).opacity);
      const next = [width, height, scale, centerX, centerY, trackingScale, selected, opacity, clip.left, clip.top, clip.right, clip.bottom].join();
      if (next === signature) return;
      nodes ??= json<StoryCustomNode[]>(`${base}/nodes.json`);
      const node = (await nodes).find(value => value.stage === binding.stage);
      if (!node) throw new Error(`Original custom story slot missing: ${binding.stage}`);
      const fonts: Partial<Record<StoryCustomFontRole, StoryCustomFontSample>> = {};
      for (const role of new Set(node.images.flatMap(image => image.text ? [image.text.role] : []))) {
        const pixels = getStoryCustomFontPixels(role, scale);
        if (pixels > storyOperationCustomNodeSource.fonts[role].maximum) throw new Error("Story custom text exceeds original framebuffer range");
        if (pixels) fonts[role] = await font(role, pixels);
      }
      if (disposed || !root.isConnected) return;
      const images = buildStoryOperationCustomImages(node, { width, height, scale, selected, trackingScale,
        centerX, centerY, opacity }, fonts);
      const groups: { additive: boolean; images: StoryCustomDrawImage[] }[] = [];
      for (const image of images) {
        const additive = image.shader !== "UI/Default";
        let group = groups.at(-1);
        // Normal over operations are rounded to RGBA8 after every original
        // Graphic. Flattening overlapping Graphics first changes a 4K mask
        // edge by3 RGB levels, even with identical meshes and texels.
        if (!group || !additive || group.additive !== additive) { group = { additive, images: [] }; groups.push(group); }
        group.images.push(image);
      }
      if (!engine) { const canvas = document.createElement("canvas"); engine = { canvas, paint: createStoryCustomNodeRenderer(canvas) }; }
      for (let index = 0; index < groups.length; index++) {
        const group = groups[index], points = group.images.flatMap(image => image.vertices);
        const x = Math.max(0, Math.floor(clip.left * ratio), Math.floor(Math.min(...points.map(v => v[0])) - 1));
        const y = Math.max(0, Math.floor(clip.top * ratio), Math.floor(Math.min(...points.map(v => v[1])) - 1));
        const right = Math.min(width, Math.ceil(clip.right * ratio), Math.ceil(Math.max(...points.map(v => v[0])) + 1));
        const bottom = Math.min(height, Math.ceil(clip.bottom * ratio), Math.ceil(Math.max(...points.map(v => v[1])) + 1));
        let tile = tiles[index];
        if (!tile) {
          tile = document.createElement("canvas"); tile.id = `story-custom-node-${++serial}`;
          tile.dataset.storyCustomNodePlane = String(binding.stage); tile.setAttribute("aria-hidden", "true");
          tile.style.cssText = "position:fixed;left:0;top:0;z-index:2;pointer-events:none;transform-origin:0 0";
          host.append(tile); tiles.push(tile);
        }
        const pw = Math.max(0, right - x), ph = Math.max(0, bottom - y);
        tile.style.display = pw && ph ? "block" : "none"; tile.style.mixBlendMode = group.additive ? "plus-lighter" : "normal";
        if (!pw || !ph) continue;
        await engine.paint(group.images, base, width, height, scale, group.additive, { x, y, width: pw, height: ph });
        if (disposed || !root.isConnected) return;
        tile.width = pw; tile.height = ph; tile.style.width = `${pw}px`; tile.style.height = `${ph}px`;
        tile.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio},${y / ratio})`;
        tile.getContext("2d")!.drawImage(engine.canvas, x, y, pw, ph, 0, 0, pw, ph);
      }
      for (let index = groups.length; index < tiles.length; index++) tiles[index].style.display = "none";
      signature = next;
      Object.assign(root.dataset, { storyCustomNodeStatus: "ready", storyCustomNodeScale: String(scale),
        storyCustomNodeCenter: JSON.stringify([centerX, centerY]),
        storyCustomNodeTracking: String(trackingScale), storyCustomNodeSelected: String(selected),
        storyCustomNodePlanes: JSON.stringify(tiles.map(tile => tile.id)), storyCustomNodeImages: String(images.length) });
    } catch (error) { fail(error); }
  };
  root.dataset.storyCustomNodeStatus = "pending"; updates.add(update);
  if (!routes.has(route)) route.addEventListener("scroll", onScroll);
  routes.set(route, (routes.get(route) ?? 0) + 1);
  if (updates.size === 1) document.addEventListener("story-button-tracking-snapshot", onTracking);
  schedule();
  return () => {
    disposed = true; updates.delete(update); tiles.forEach(canvas => canvas.remove());
    const remaining = (routes.get(route) ?? 1) - 1;
    if (remaining) routes.set(route, remaining); else { routes.delete(route); route.removeEventListener("scroll", onScroll); }
    if (!updates.size) document.removeEventListener("story-button-tracking-snapshot", onTracking);
    if (!updates.size && animation) { cancelAnimationFrame(animation); animation = 0; }
  };
}
