export type StorySpineRendererResources = {
  app: import("pixi.js").Application;
  atlas: import("@pixi-spine/base").TextureAtlas;
  baseTexture: import("pixi.js").BaseTexture;
  skeletonData: import("@pixi-spine/runtime-3.7").SkeletonData;
};

type Entry = {
  source: object;
  resolution: number;
  resources: StorySpineRendererResources;
};
const idle: Entry[] = [];
let owners = 0;

export function disposeStorySpineRenderer(resources: StorySpineRendererResources) {
  resources.app.destroy(true, { children: true });
  resources.atlas.dispose();
}

// STV-PERF-024: only StoryReader enables this private, two-idle-renderer pool.
// Active actors never share a renderer, atlas or SkeletonData. Each activation
// constructs a fresh Spine/Skeleton/AnimationState from its renderer-owned data.
export function retainStorySpineRendererPool() {
  owners += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    owners -= 1;
    if (!owners) {
      for (const entry of idle.splice(0)) disposeStorySpineRenderer(entry.resources);
    }
  };
}

export function takeStorySpineRenderer(source: object, resolution: number) {
  if (!owners) return;
  const index = idle.findIndex(entry => entry.source === source && entry.resolution === resolution);
  if (index < 0) return;
  return idle.splice(index, 1)[0].resources;
}

export function parkStorySpineRenderer(source: object, resolution: number, resources: StorySpineRendererResources) {
  if (!owners || (resources.app.renderer as import("pixi.js").Renderer).gl.isContextLost()) {
    disposeStorySpineRenderer(resources);
    return;
  }
  idle.push({ source, resolution, resources });
  if (idle.length > 2) disposeStorySpineRenderer(idle.shift()!.resources);
}
