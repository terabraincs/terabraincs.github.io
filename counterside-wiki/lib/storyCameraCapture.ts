// STV-GO-004: paint only the original low-camera inputs, before camera postprocessing.
import { STORY_PREPARE_GRABPASS_EVENT } from "./storyGrabPassSource.ts";
import { getStoryDomGeometry } from "./storyWaveViewport.ts";
type Geometry = {matrix: DOMMatrix; width: number; height: number};

export class StoryCameraCapture {
  private pool: HTMLCanvasElement[] = [];
  // STV-PERF-003: CSSOM computed declarations are live. Retain the wrapper,
  // not its property values; weak keys release removed scene elements.
  private styles = new WeakMap<HTMLElement, CSSStyleDeclaration>();
  private geometries = new Map<HTMLElement, Geometry>();
  private transforms = new Map<string, DOMMatrix>();
  private bounds = new DOMRect();
  private ratio = 1;
  drawn = 0;
  excluded = new Set<HTMLElement>();

  private style(node: HTMLElement) {
    let value = this.styles.get(node);
    if (!value) { value = getComputedStyle(node); this.styles.set(node, value); }
    return value;
  }

  // STV-PERF-002: a frame-local parse cache, never a cached DOM pose.
  private matrixOf = (transform: string) => {
    let matrix = this.transforms.get(transform);
    if (!matrix) { matrix = new DOMMatrix(transform); this.transforms.set(transform, matrix); }
    return matrix;
  };

  geometry(node: HTMLElement): Geometry {
    const previous=this.geometries.get(node);if(previous)return previous;
    // Reuse parsing only; retain multiplication order and live style reads.
    const value=getStoryDomGeometry(node,this.bounds,this.ratio,node=>this.style(node),this.matrixOf);
    this.geometries.set(node,value);return value;
  }

  private scratch(depth: number, target: HTMLCanvasElement) {
    const canvas = this.pool[depth] ??= document.createElement("canvas");
    if (canvas.width !== target.width || canvas.height !== target.height) {
      canvas.width = target.width; canvas.height = target.height;
    }
    const ctx = canvas.getContext("2d")!; ctx.resetTransform(); ctx.clearRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }

  private inset(context: CanvasRenderingContext2D, node: HTMLElement, geometry: Geometry) {
    const style = this.style(node), clip = style.clipPath;
    const overflow = [style.overflowX, style.overflowY].some(v => v === "hidden" || v === "clip");
    if (clip === "none" && !overflow) return;
    let values = [0, 0, 0, 0];
    if (clip !== "none") {
      if (!clip.startsWith("inset(") || clip.includes("round")) throw new Error(`Unsupported source clip: ${clip}`);
      const parts = clip.slice(6, -1).match(/calc\([^)]*\)|[^\s]+/g)!;
      const expanded = parts.length === 1 ? [parts[0], parts[0], parts[0], parts[0]] :
        parts.length === 2 ? [parts[0], parts[1], parts[0], parts[1]] :
        parts.length === 3 ? [parts[0], parts[1], parts[2], parts[1]] : parts;
      if (expanded.length !== 4) throw new Error(`Unsupported inset: ${clip}`);
      values = expanded.map((value, i) => {
        const expression = value.replace(/^calc\(|\)$/g, "").replaceAll(" ", "");
        const terms = expression.match(/[+-]?(?:\d*\.)?\d+(?:px|%)?/g)!;
        if (terms.join("") !== expression) throw new Error(`Unresolved inset length: ${value}`);
        return terms.reduce((sum, term) => sum + parseFloat(term) * (term.endsWith("%") ? (i % 2 ? geometry.width : geometry.height) / 100 : 1), 0);
      });
    }
    const [top, right, bottom, left] = values;
    context.setTransform(geometry.matrix); context.beginPath();
    context.rect(left, top, Math.max(0, geometry.width - left - right), Math.max(0, geometry.height - top - bottom));
    context.clip(); context.resetTransform();
  }

  private paint(node: HTMLElement, destination: CanvasRenderingContext2D, depth: number) {
    if (this.excluded.has(node)) return;
    const style = this.style(node);
    if (style.display === "none" || style.visibility !== "visible" || Number(style.opacity) <= 0) return;
    if (style.display === "contents") {
      for (const child of Array.from(node.children)) {
        if (child.namespaceURI === "http://www.w3.org/1999/xhtml") this.paint(child as HTMLElement, destination, depth);
      }
      return;
    }
    const geometry = this.geometry(node); if (geometry.width <= 0 || geometry.height <= 0) return;
    const grouped = Number(style.opacity) !== 1 || style.filter !== "none" || style.clipPath !== "none" ||
      [style.overflowX, style.overflowY].some(v => v === "hidden" || v === "clip") ||
      style.isolation === "isolate" || style.mixBlendMode !== "normal";
    const scratch = grouped ? this.scratch(depth, destination.canvas) : null;
    const context = scratch ? scratch.getContext("2d")! : destination;
    context.save(); context.setTransform(geometry.matrix);
    if (style.backgroundColor !== "rgba(0, 0, 0, 0)") {
      context.fillStyle = style.backgroundColor; context.fillRect(0, 0, geometry.width, geometry.height);
    }
    if (node.tagName === "CANVAS" || node.tagName === "IMG") {
      const source = node as HTMLCanvasElement | HTMLImageElement;
      if (node.tagName === "CANVAS") node.dispatchEvent(new Event(STORY_PREPARE_GRABPASS_EVENT));
      const width = node.tagName === "IMG" ? (source as HTMLImageElement).naturalWidth : source.width;
      const height = node.tagName === "IMG" ? (source as HTMLImageElement).naturalHeight : source.height;
      if (width > 0 && height > 0) {
        if (style.objectFit === "cover" || style.objectFit === "contain") {
          const scale = Math[style.objectFit === "cover" ? "max" : "min"](geometry.width / width, geometry.height / height);
          context.beginPath(); context.rect(0, 0, geometry.width, geometry.height); context.clip();
          context.drawImage(source, (geometry.width - width * scale) / 2, (geometry.height - height * scale) / 2, width * scale, height * scale);
        } else context.drawImage(source, 0, 0, geometry.width, geometry.height);
        this.drawn++;
      }
    }
    context.restore();
    if (node.childElementCount) {
      const children = Array.from(node.children).filter((child): child is HTMLElement => child.namespaceURI === "http://www.w3.org/1999/xhtml");
      children.sort((a, b) => (parseInt(this.style(a).zIndex) || 0) - (parseInt(this.style(b).zIndex) || 0));
      for (const child of children) this.paint(child, context, depth + (grouped ? 1 : 0));
    }
    if (scratch) {
      destination.save(); this.inset(destination, node, geometry);
      destination.globalAlpha = Number(style.opacity);
      destination.globalCompositeOperation = (style.mixBlendMode === "plus-lighter" ? "lighter" : style.mixBlendMode === "normal" ? "source-over" : style.mixBlendMode) as GlobalCompositeOperation;
      destination.filter = style.filter.replace(/(-?(?:\d*\.)?\d+)px/g, (_, value) => `${Number(value) * this.ratio}px`);
      destination.drawImage(scratch, 0, 0); destination.restore();
    }
  }

  capture(roots: HTMLElement[], target: HTMLCanvasElement, bounds: DOMRect) {
    this.geometries.clear(); this.transforms.clear(); this.bounds = bounds; this.ratio = target.width / bounds.width; this.drawn = 0;
    const context = target.getContext("2d")!; context.resetTransform(); context.clearRect(0, 0, target.width, target.height);
    context.fillStyle = "black"; context.fillRect(0, 0, target.width, target.height);
    for (const root of roots) this.paint(root, context, 0);
    return this.drawn;
  }
}
