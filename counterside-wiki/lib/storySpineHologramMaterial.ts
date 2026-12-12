import type { BatchRenderer, Container, Mesh, MeshMaterial, Renderer, Sprite, Texture } from "pixi.js";

type PixiRuntime = typeof import("pixi.js");

export const STORY_HOLOGRAM_BATCH_PLUGIN = "storyHologramMaterial";
type VertexColor = readonly [number, number, number, number];
const rendererVertexColors = new WeakMap<Renderer, WeakMap<object, VertexColor>>();

// MeshGenerator.AddSubmesh: alpha is truncated to a byte before PMA RGB.
// Additive slots keep that RGB but set vertex alpha to zero. The original
// grayscale material still uses its fixed One/OneMinusSrcAlpha blend state.
export function storyHologramSpineVertexColor(
  skeleton: VertexColor, slot: VertexColor, attachment: VertexColor, additive: boolean,
): VertexColor {
  const f = Math.fround;
  const multiply = (a: number, b: number) => f(f(a) * f(b));
  const alpha = Math.trunc(multiply(multiply(multiply(skeleton[3], 255), slot[3]), attachment[3])) & 255;
  const channel = (index: number) => Math.trunc(multiply(
    multiply(multiply(skeleton[index], slot[index]), attachment[index]), alpha,
  )) & 255;
  return [channel(0), channel(1), channel(2), additive ? 0 : alpha];
}

type StoryHologramVertexSource = {
  sync(): ReadonlyMap<Container, VertexColor>;
  restore(): void;
};

export function createStoryHologramSpineVertexSource(
  spine: import("@pixi-spine/runtime-3.7").Spine,
): StoryHologramVertexSource {
  const rgba = (color: { r: number; g: number; b: number; a: number }): VertexColor =>
    [color.r, color.g, color.b, color.a];
  const colors = new Map<Container, VertexColor>();
  const originalStates = new Map<Container, { alpha: number; blendMode?: number }>();
  return {
    sync() {
      colors.clear();
      spine.skeleton.slots.forEach((slot, index) => {
        const attachment = slot.getAttachment() as
          | import("@pixi-spine/runtime-3.7").RegionAttachment
          | import("@pixi-spine/runtime-3.7").MeshAttachment | null;
        const renderedSlot = slot as typeof slot & { currentMesh?: Mesh; currentSprite?: Sprite };
        const display = renderedSlot.currentMesh ?? renderedSlot.currentSprite;
        if (!display || !attachment?.color || ![0, 2, 3].includes(attachment.type)) return;
        colors.set(display, storyHologramSpineVertexColor(
          rgba(spine.skeleton.color), rgba(slot.color), rgba(attachment.color),
          slot.data.blendMode === 1,
        ));
        // MeshGenerator submits alpha-zero vertices too. Alpha belongs to its
        // color buffer, and must not make Pixi cull their geometry before draw.
        const slotContainer = spine.slotContainers[index];
        if (!originalStates.has(slotContainer)) originalStates.set(slotContainer, { alpha: slotContainer.alpha });
        if (!originalStates.has(display)) originalStates.set(display, { alpha: display.alpha, blendMode: display.blendMode });
        slotContainer.alpha = 1;
        display.alpha = 1;
      });
      return colors;
    },
    restore() {
      // Spine caches inactive attachments. Restore those as well as the
      // current one, so a later ordinary face change cannot inherit alpha=1.
      for (const [display, state] of originalStates) {
        display.alpha = state.alpha;
        if (state.blendMode !== undefined) (display as Mesh | Sprite).blendMode = state.blendMode;
      }
      originalStates.clear();
      spine.update(0);
    },
  };
}

// STV-RDR-010: original DXBC pixel programs 4/5, independently measured on
// the original material in 352 D3D11 float framebuffer cases. Input is PMA.
// Grayscale precedes vertex tint. Fragment alpha deliberately ignores tint.a.
const shadeHologram = `
vec4 storyHologram(vec4 texel, vec4 tint) {
    if (texel.a < 0.001) discard;
    float gray = dot(texel.rgb, vec3(0.30, 0.59, 0.11));
    return vec4(vec3(gray) * tint.rgb, texel.a);
}
`;

export const STORY_HOLOGRAM_BATCH_FRAGMENT = `precision highp float;
varying vec2 vTextureCoord;
varying vec4 vColor;
varying float vTextureId;
uniform sampler2D uSamplers[%count%];
${shadeHologram}
void main(void) {
    vec4 color;
    %forloop%
    gl_FragColor = storyHologram(color, vColor);
}
`;

export const STORY_HOLOGRAM_MESH_FRAGMENT = `precision highp float;
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
uniform vec4 uColor;
${shadeHologram}
void main(void) {
    gl_FragColor = storyHologram(texture2D(uSampler, vTextureCoord), uColor);
}
`;

/** Register on this story actor's renderer only; do not change Pixi extensions. */
export function ensureStoryHologramRenderer(pixi: PixiRuntime, renderer: Renderer): BatchRenderer {
  const existing = renderer.plugins[STORY_HOLOGRAM_BATCH_PLUGIN] as BatchRenderer | undefined;
  if (existing) return existing;
  const colors = new WeakMap<object, VertexColor>();
  rendererVertexColors.set(renderer, colors);
  class HologramBatchRenderer extends pixi.BatchRenderer {
    packInterleavedGeometry(...args: Parameters<BatchRenderer["packInterleavedGeometry"]>) {
      super.packInterleavedGeometry(...args);
      const [element, buffer, , start] = args;
      const color = colors.get(element);
      if (!color) return;
      const packed = (color[0] | color[1] << 8 | color[2] << 16 | color[3] << 24) >>> 0;
      for (let offset = start + 4; offset < start + element.vertexData.length / 2 * this.vertexSize; offset += this.vertexSize) {
        buffer.uint32View[offset] = packed;
      }
    }
  }
  const plugin = new HologramBatchRenderer(renderer);
  plugin.setShaderGenerator({ fragment: STORY_HOLOGRAM_BATCH_FRAGMENT });
  plugin.contextChange();
  renderer.plugins[STORY_HOLOGRAM_BATCH_PLUGIN] = plugin;
  return plugin;
}

/** Both small batched and large unbatched Spine meshes need the same material. */
export function createStoryHologramMeshMaterial(
  pixi: PixiRuntime, texture: Texture, getVertexColor?: () => VertexColor | undefined,
): MeshMaterial {
  const material = new pixi.MeshMaterial(texture);
  // Program.vertexSrc already contains a generated SHADER_NAME. Program.from
  // adds its own prefix, so remove the old name before reusing the vertex code.
  const vertex = material.program.vertexSrc.replace(/^#define SHADER_NAME[^\n]*$/gm, "");
  material.program = pixi.Program.from(vertex, STORY_HOLOGRAM_MESH_FRAGMENT,
    "story-hologram-material");
  material.pluginName = STORY_HOLOGRAM_BATCH_PLUGIN;
  material.batchable = true;
  const update = material.update.bind(material);
  material.update = () => {
    update();
    const color = getVertexColor?.();
    if (color) material.uniforms.uColor.set(color.map((value) => value / 255));
  };
  return material;
}

export type StoryHologramMaterialController = { setActive(value: boolean): void; destroy(): void };

export function createStoryHologramMaterialController(
  pixi: PixiRuntime,
  renderer: Renderer,
  root: Container,
  vertexSource?: StoryHologramVertexSource,
): StoryHologramMaterialController {
  let active = false;
  const sprites = new Map<Sprite, string>();
  const meshes = new Map<Mesh, { normal: MeshMaterial; hologram: MeshMaterial }>();
  let vertexColors: ReadonlyMap<Container, VertexColor> | undefined;
  let restoreVertices = false;

  const sync = (container: Container) => {
    if (container instanceof pixi.Mesh && container.shader instanceof pixi.MeshMaterial) {
      let entry = meshes.get(container);
      if (!entry) {
        entry = { normal: container.shader, hologram: createStoryHologramMeshMaterial(
          pixi, container.shader.texture, () => vertexColors?.get(container),
        ) };
        meshes.set(container, entry);
      }
      if (container.shader !== entry.hologram) {
        entry.hologram.texture = container.shader.texture;
        entry.hologram.tint = container.shader.tint;
        container.shader = entry.hologram;
      }
    } else if (container instanceof pixi.Sprite) {
      if (!sprites.has(container)) sprites.set(container, container.pluginName);
      container.pluginName = STORY_HOLOGRAM_BATCH_PLUGIN;
    }
    const color = vertexColors?.get(container);
    if (color) {
      rendererVertexColors.get(renderer)?.set(container, color);
      (container as Mesh | Sprite).blendMode = pixi.BLEND_MODES.NORMAL;
    }
    for (const child of container.children) {
      if (child instanceof pixi.Container) sync(child);
    }
  };
  const beforeRender = () => {
    // Face/attachment changes can create meshes after initial loading, including
    // while animation is paused. Resolve them just before the actual draw.
    if (active) {
      vertexColors = vertexSource?.sync();
      restoreVertices = !!vertexSource;
      sync(root);
    }
  };
  const restore = () => {
    for (const [sprite, pluginName] of sprites) sprite.pluginName = pluginName;
    for (const [mesh, entry] of meshes) {
      if (mesh.shader !== entry.hologram) continue;
      entry.normal.texture = entry.hologram.texture;
      entry.normal.tint = entry.hologram.tint;
      mesh.shader = entry.normal;
    }
    if (restoreVertices) vertexSource?.restore();
    restoreVertices = false;
  };
  renderer.on("prerender", beforeRender);
  return {
    setActive(value) {
      active = value;
      if (active) {
        ensureStoryHologramRenderer(pixi, renderer);
        beforeRender();
      } else restore();
    },
    destroy() {
      active = false;
      renderer.off("prerender", beforeRender);
      restore();
      for (const entry of meshes.values()) entry.hologram.destroy();
      meshes.clear();
      sprites.clear();
    },
  };
}
