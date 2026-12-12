import { createStoryChronicleBackdropRenderer, getStoryChronicleBackdropQuads, type ChronicleBackdropQuad } from "./storyChronicleNodeBackdropRenderer.ts";
import data from "./storyChronicleNodeBackdropData.json" with { type: "json" };

export function mountStoryChronicleNodePaintLayers(host: HTMLElement, anchor: HTMLElement) {
  const viewport = host.parentElement!, svg = anchor.querySelector("svg")!;
  const foregrounds = Array.from(host.querySelectorAll<HTMLElement>("[data-story-chronicle-paint-layer]"));
  const entries = foregrounds.flatMap(foreground => {
    const markers = Array.from(foreground.querySelectorAll<HTMLElement>("[data-story-chronicle-node-backdrop-mesh]"));
    if (!markers.length) return [];
    return markers.map(marker => {
    const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
    if (!context) throw new Error("Chronicle backdrop Canvas2D unavailable");
    canvas.dataset.storyChronicleNodeBackdropPixels = "STV-CHR-059";
    canvas.dataset.storyChronicleNodeId = marker.parentElement!.id;
    canvas.dataset.storyChronicleNodeBackdropLayer = marker.dataset.storyChronicleNodeBackdropLayer;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;left:0;top:0;z-index:3;pointer-events:none;transform-origin:0 0";
    host.insertBefore(canvas, foreground);
    const button = marker.parentElement!, node = data.nodes[button.id.slice(11) as keyof typeof data.nodes];
    const sourceLayer = node.layers.find(layer => layer.layer === marker.dataset.storyChronicleNodeBackdropLayer)!;
    // Keep each original Graphic independent and in the same sibling order.
    const meshTransform = button.querySelector<SVGSVGElement>("[data-story-chronicle-node-mesh-transform]")!;
    return { foreground, markers: [marker], button, meshTransform, sourceLayer, canvas, context, signature: "", pose: [] as number[] };
    });
  });
  let disposed = false, failed = false, frame = 0, renderer: Awaited<ReturnType<typeof createStoryChronicleBackdropRenderer>> | null = null;
  const fail = (error: unknown) => {
    if (disposed || failed) return;
    failed = true; host.dataset.storyChroniclePaintStatus = "error";
    for (const entry of entries) entry.canvas.style.display = "none";
    console.error("STV-CHR-059", error);
  };
  const update = () => {
    if (disposed || failed) return;
    try {
      const matrix = svg.getScreenCTM(), origin = host.getBoundingClientRect();
      if (!matrix || !anchor.getClientRects().length) { host.style.visibility = "hidden"; return; }
      if (Math.abs(matrix.b) > 1e-8 || Math.abs(matrix.c) > 1e-8) throw new Error("Unexpected chronicle map rotation");
      host.style.visibility = "visible";
      const transform = `matrix(${matrix.a},0,0,${matrix.d},${matrix.e - origin.x},${matrix.f - origin.y})`;
      for (const foreground of foregrounds) if (foreground.style.transform !== transform) foreground.style.transform = transform;
      if (!renderer) return;
      const ratio = devicePixelRatio, clip = viewport.getBoundingClientRect();
      // Several original Graphics belong to the same button. Read its current
      // transform once per update, including during press/scroll animations.
      const matrices = new Map<SVGSVGElement, DOMMatrix | null>();
      for (const entry of entries) {
        if (!matrices.has(entry.meshTransform)) matrices.set(entry.meshTransform, entry.meshTransform.getScreenCTM());
        const m = matrices.get(entry.meshTransform)!;
        const pose = m ? [m.a, m.d, m.e, m.f, ratio, clip.left, clip.top, clip.right, clip.bottom, origin.x, origin.y] : [];
        // Nothing downstream changes unless these exact inputs change. Keep
        // every Graphic/tile, UV, draw order and per-frame transform sampling.
        if (pose.length && pose.every((value, index) => value === entry.pose[index])) continue;
        entry.pose = pose;
        const quads: ChronicleBackdropQuad[] = [];
        for (const marker of entry.markers) {
          if (!m) continue;
          const kind = marker.dataset.storyChronicleNodeBackdropKind as keyof typeof data.meshes, rect = data.meshes[kind].rect;
          // CSS rounds the fractional Image Rects to1/64px. Derive paint from
          // the integer-sized button's source center and native Image offsets,
          // rather than using those rounded marker dimensions as geometry.
          quads.push(...getStoryChronicleBackdropQuads(kind, {
            a: m.a * ratio, d: m.d * ratio,
            e: (m.e + (entry.sourceLayer.position[0] + rect[0]) * m.a) * ratio,
            f: (m.f - (entry.sourceLayer.position[1] + rect[1] + rect[3]) * m.d) * ratio,
          }));
        }
        const points = quads.flatMap(q => q.points), xs = points.map(v => v[0]), ys = points.map(v => v[1]);
        const x = Math.max(Math.floor(clip.left * ratio), Math.floor(Math.min(...xs))), y = Math.max(Math.floor(clip.top * ratio), Math.floor(Math.min(...ys)));
        const right = Math.min(Math.ceil(clip.right * ratio), Math.ceil(Math.max(...xs))), bottom = Math.min(Math.ceil(clip.bottom * ratio), Math.ceil(Math.max(...ys)));
        if (right <= x || bottom <= y) { entry.canvas.style.display = "none"; entry.signature = ""; continue; }
        const width = right - x, height = bottom - y, next = JSON.stringify([x, y, width, height, ratio, quads]);
        entry.canvas.style.display = "block";
        // Host follows native scroll layout; pixel tiles retain integral dimensions.
        entry.canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio - origin.x},${y / ratio - origin.y})`;
        if (entry.signature === next) continue;
        entry.signature = next; entry.canvas.width = width; entry.canvas.height = height;
        entry.canvas.style.width = `${width}px`; entry.canvas.style.height = `${height}px`;
        renderer.paint(entry.context, quads, x, y, width, height);
        entry.canvas.dataset.storyChronicleNodeBackdropTile = JSON.stringify([x, y, width, height]);
        entry.canvas.dataset.storyChronicleNodeBackdropQuads = JSON.stringify(quads);
      }
      host.dataset.storyChroniclePaintStatus = "ready";
    } catch (error) { fail(error); }
  };
  const tick = () => { update(); if (!disposed && !failed) frame = requestAnimationFrame(tick); };
  const resize = new ResizeObserver(update); resize.observe(viewport);
  viewport.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update);
  host.dataset.storyChroniclePaintStatus = "loading";
  update(); frame = requestAnimationFrame(tick);
  void createStoryChronicleBackdropRenderer().then(value => {
    if (disposed) { value.dispose(); return; }
    renderer = value; update();
  }).catch(fail);
  return () => {
    disposed = true; cancelAnimationFrame(frame); resize.disconnect(); viewport.removeEventListener("scroll", update); window.removeEventListener("resize", update);
    for (const entry of entries) entry.canvas.remove(); renderer?.dispose();
  };
}
