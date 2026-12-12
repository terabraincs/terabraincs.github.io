import type { Renderer, Sprite } from "pixi.js";
import type { Spine } from "@pixi-spine/runtime-3.7";
import type { NativeObject } from "./characterSpineEffects";

/** NKC2DMotionAfterImage: snapshot the actor behind itself, then fade the images.
 * Defaults come from NKMEventMotionBlur's constructor; no combat state is needed.
 */
export function createCharacterSpineAfterimage(pixi: typeof import("pixi.js"), renderer: Renderer, spine: Spine) {
  const layer = new pixi.Container();
  const frames: { sprite: Sprite; remaining: number; alpha: number }[] = [];
  let gap = 0;
  function clear() {
    for (const frame of frames) if (!frame.sprite.destroyed) frame.sprite.destroy({ texture: true, baseTexture: true });
    frames.length = 0;
    gap = 0;
  }
  function advance(dt: number, event: NativeObject | null, visible: boolean) {
    layer.visible = visible;
    layer.position.copyFrom(spine.position);
    layer.scale.copyFrom(spine.scale);
    layer.rotation = spine.rotation;
    if (!dt) return;
    const fade = Number(event?.m_fFadeSpeed ?? 1.5);
    gap -= dt;
    if (event && gap < 0) {
      gap = Number(event.m_fGapTime ?? .1);
      const maximum = Math.max(0, Math.trunc(Number(event.m_maxImageCount ?? 10)));
      if (maximum > 0) {
        while (frames.length >= maximum) frames.shift()!.sprite.destroy({ texture: true, baseTexture: true });
        const bounds = spine.getLocalBounds().clone();
        const texture = renderer.generateTexture(spine, { region: bounds, resolution: 256 / Math.max(1, bounds.width, bounds.height) });
        const sprite = new pixi.Sprite(texture);
        sprite.position.set(bounds.x, bounds.y);
        sprite.tint = new pixi.Color([Number(event.m_fColorR ?? .5), Number(event.m_fColorG ?? .5), Number(event.m_fColorB ?? 1)]).toNumber();
        layer.addChild(sprite);
        frames.push({ sprite, remaining: Number(event.m_fLifeTime ?? 2), alpha: 1 });
      }
    }
    for (let index = frames.length - 1; index >= 0; index--) {
      const frame = frames[index];
      frame.remaining -= dt;
      frame.alpha -= fade * dt;
      frame.sprite.alpha = Math.max(0, frame.alpha);
      if (frame.remaining <= 0 || frame.alpha <= 0) {
        frame.sprite.destroy({ texture: true, baseTexture: true });
        frames.splice(index, 1);
      }
    }
  }
  return { layer, advance, clear, get count() { return frames.length; }, dispose() { clear(); if (!layer.destroyed) layer.destroy(); } };
}
