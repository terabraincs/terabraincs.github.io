"use client";

import { createContext, useEffect, useState, type HTMLAttributes } from "react";

type Job = {
  image: HTMLImageElement;
  visible: boolean;
  run: (download: typeof fetch) => Promise<void>;
};

// A single fetch identity lets the archive loader share each index and ZIP for this grid.
export class TileQueue {
  private controller = new AbortController();
  private observer?: IntersectionObserver;
  private waiting = new Map<Element, Job>();
  private active = new Set<Job>();
  private frame = 0;
  private dirty = false;

  private download = this.createDownload();

  private createDownload(): typeof fetch {
    const { signal } = this.controller;
    return (input, init) => fetch(input, {
      ...init,
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    });
  }

  enqueue(image: HTMLImageElement, run: Job["run"]) {
    const job = { image, run, visible: false };
    this.waiting.set(image, job);
    this.dirty = true;
    if (typeof IntersectionObserver !== "undefined") {
      this.observer ??= new IntersectionObserver(entries => {
        for (const entry of entries) {
          const pending = this.waiting.get(entry.target);
          if (pending) pending.visible = entry.isIntersecting;
        }
        this.schedule();
      });
      this.observer.observe(image);
    } else {
      this.schedule();
    }
    return () => {
      this.waiting.delete(image);
      this.observer?.unobserve(image);
    };
  }

  reorder() {
    // React can move an existing keyed card without re-running its image effect.
    this.dirty = true;
  }

  private schedule() {
    if (this.frame || !this.waiting.size) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.dirty) {
        const ordered = [...this.waiting.values()].sort((a, b) =>
          a.image.compareDocumentPosition(b.image) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
        this.waiting = new Map(ordered.map(job => [job.image, job]));
        this.dirty = false;
      }
      while (this.active.size < 4 && this.waiting.size) {
        let next: Job | undefined;
        for (const job of this.waiting.values()) {
          if (job.visible) { next = job; break; }
        }
        if (!next) {
          // Finish the visible cards first. Reserve one slot for a jump down the list.
          if (this.active.size >= 3 || [...this.active].some(job => job.visible)) return;
          next = this.waiting.values().next().value;
        }
        if (!next) return;
        const job = next;
        this.waiting.delete(job.image);
        this.observer?.unobserve(job.image);
        this.active.add(job);
        void job.run(this.download).finally(() => {
          this.active.delete(job);
          this.schedule();
        });
      }
    });
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer?.disconnect();
    this.waiting.clear();
    this.active.clear();
    this.controller.abort();
    this.controller = new AbortController();
    this.download = this.createDownload();
  }
}

export const TileImageContext = createContext<TileQueue | null>(null);

export default function TileImageGrid({ as: Tag = "div", ...props }: HTMLAttributes<HTMLElement> & { as?: "div" | "ul" }) {
  const [queue] = useState(() => new TileQueue());
  useEffect(() => { queue.reorder(); });
  useEffect(() => () => queue.dispose(), [queue]);
  return <TileImageContext.Provider value={queue}><Tag {...props} /></TileImageContext.Provider>;
}
