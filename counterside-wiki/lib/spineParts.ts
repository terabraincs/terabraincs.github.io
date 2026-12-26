import type { Attachment, MeshAttachment, RegionAttachment, Slot, Spine } from "@pixi-spine/runtime-3.7";
import type { Container } from "pixi.js";

export type SpinePartImage = {
  id: string;
  name: string;
  attachment: RegionAttachment | MeshAttachment;
};

export type SpinePart = {
  name: string;
  slot: Slot;
  container: Container;
  images: SpinePartImage[];
};

export type SpinePartLayer = {
  id: string;
  label: string;
  parts: SpinePart[];
};

// Only these attachments have a drawable atlas region. In particular, a
// clipping slot may have the same sort of name as a visible eye or face.
function hasImage(value: Attachment | null): value is RegionAttachment | MeshAttachment {
  return !!value && "region" in value && !!value.region;
}

export function createSpinePartLayer(spine: Spine, modelId: string, label = "본체"): SpinePartLayer {
  const { skeleton, slotContainers } = spine;
  const fallback = skeleton.data.defaultSkin;
  const skin = skeleton.skin ?? fallback;
  const id = JSON.stringify([modelId, skin?.name, label]);
  const parts: SpinePart[] = [];
  for (const slot of skeleton.slots) {
    const { index, name } = slot.data;
    const container = slotContainers[index];
    if (!container) continue;
    // The skin dictionary key is what animation timelines look up. Neither
    // the atlas path nor attachment.name is guaranteed to be that key.
    const names = new Set([
      ...Object.keys(fallback?.attachments[index] ?? {}),
      ...Object.keys(skin?.attachments[index] ?? {}),
    ]);
    const images: SpinePartImage[] = [];
    for (const key of names) {
      const attachment = skeleton.getAttachment(index, key);
      if (hasImage(attachment)) {
        images.push({ id: JSON.stringify([id, index, key]), name: key, attachment });
      }
    }
    if (images.length) parts.push({ name, slot, container, images });
  }
  return { id, label, parts };
}

export function setSpinePartsHidden(previous: ReadonlySet<string>, images: SpinePartImage[], hide: boolean) {
  const next = new Set(previous);
  for (const image of images) {
    if (hide) next.add(image.id);
    else next.delete(image.id);
  }
  return next;
}

// Spine rewrites sprite visibility and reparents masked slots on every update.
// Filter the draw of the stable slot container only. This preserves animation,
// deformation, clipping, emission children and the original camera fit bounds.
export function applySpinePartVisibility(layers: SpinePartLayer[], hidden: ReadonlySet<string>) {
  const restore: (() => void)[] = [];
  if (!hidden.size) return;
  for (const layer of layers) {
    for (const { images, slot, container } of layer.parts) {
      const omitted = images.filter(image => hidden.has(image.id));
      if (!omitted.length) continue;
      const blocked = new Set<Attachment>(omitted.map(image => image.attachment));
      const render = container.render;
      const own = Object.getOwnPropertyDescriptor(container, "render");
      const filtered: Container["render"] = renderer => {
        if (!blocked.has(slot.getAttachment())) render.call(container, renderer);
      };
      container.render = filtered;
      restore.push(() => {
        if (container.render !== filtered) return;
        if (own) Object.defineProperty(container, "render", own);
        else Reflect.deleteProperty(container, "render");
      });
    }
  }
  return () => { for (const reset of restore) reset(); };
}
