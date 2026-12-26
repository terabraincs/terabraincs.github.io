"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Application } from "pixi.js";
import type { Spine } from "@pixi-spine/runtime-3.7";
import type { TextureAtlas } from "@pixi-spine/base";
import type { characterSpineActorTransform } from "@/lib/characterSpineActorTransform";
import type { CharacterSpineVisualCompanion, CharacterSpineVisualLink } from "@/lib/characterSpineVisualLink";
import { readSpineAsset } from "@/lib/characterSpineAssetLoading";
import { createSpinePartLayer, type SpinePartLayer } from "@/lib/spineParts";
import { useCharacterSpineEffects } from "./useCharacterSpineEffects";

type Transform = ReturnType<typeof characterSpineActorTransform>;
type Bounds = { left: number; right: number; top: number; bottom: number };
type Runtime = { pixi: typeof import("pixi.js"); spineBase: typeof import("@pixi-spine/base");
  spineRuntime: typeof import("@pixi-spine/runtime-3.7") };
type Input = {
  definition?: CharacterSpineVisualCompanion;
  primaryTransform: Transform | null;
  primaryModelId: string;
  skinId: number;
  appRef: RefObject<Application | null>;
  primaryRef: RefObject<Spine | null>;
  runtimeRef: RefObject<Runtime | null>;
  linkRef: RefObject<CharacterSpineVisualLink>;
  actionId: string;
  actionRevision: number;
  playing: boolean;
  speed: number;
  enabled: boolean;
  hitEnabled: boolean;
  prepareLinkedEffects: boolean;
  background: string;
  loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>;
  download?: typeof fetch;
  normalizeTimelines: (json: unknown) => void;
};

/** Reuse the viewer's Spine loader and the same effect player for the approved
 * second character. Its body remains visible with FX disabled. */
export function useCharacterSpineCompanion(input: Input) {
  const spineRef = useRef<Spine | null>(null);
  const latest = useRef(input);
  useEffect(() => { latest.current = input; });
  const [loaded, setLoaded] = useState<{ key: string; bounds: Bounds; parts: SpinePartLayer } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const definition = input.definition;
  const selection = definition?.skins[String(input.skinId)];
  const key = JSON.stringify([input.primaryModelId, selection?.model.id]);
  const ready = loaded?.key === key;
  const effects = useCharacterSpineEffects({ unitStrId: definition?.unitStrId,
    skinId: selection?.skinId, modelBundle: selection?.model.bundle,
    modelId: ready ? selection?.model.id ?? "" : "", actionId: input.actionId,
    actionRevision: input.actionRevision, appRef: input.appRef, spineRef,
    playing: input.playing, speed: input.speed, background: input.background,
    visualLinkRef: input.linkRef, visualLinkRole: "companion", actorX: definition?.offsetX,
    effectsEnabled: input.enabled, hitEffectsEnabled: input.hitEnabled, prepareLinkedEffects: input.prepareLinkedEffects,
    loadImage: input.loadImage, download: input.download, normalizeTimelines: input.normalizeTimelines });
  const effectsTransform = useRef(effects.actorTransform);
  useEffect(() => { effectsTransform.current = effects.actorTransform; });
  const { primaryModelId, primaryTransform, appRef, primaryRef, runtimeRef, linkRef, loadImage, normalizeTimelines, download } = input;

  useEffect(() => {
    const app = appRef.current, primary = primaryRef.current, runtime = runtimeRef.current;
    if (!definition || !selection || !primaryModelId || !primaryTransform || !app || !primary || !runtime) return;
    const controller = new AbortController();
    const source = primaryTransform;
    const link = linkRef.current;
    let atlas: TextureAtlas | null = null;
    let spine: Spine | null = null;
    let baseTexture: import("pixi.js").BaseTexture | null = null;
    let managed = false;
    link.hold();
    link.reset(definition, "");
    const sync = () => {
      if (controller.signal.aborted || !spine || spine.destroyed || primary.destroyed) return;
      const transform = effectsTransform.current;
      if (!transform) return;
      primary.transform.updateLocalTransform();
      const matrix = primary.localTransform;
      const sx = transform.scaleX / source.scaleX, sy = transform.scaleY / source.scaleY;
      const x = (definition.offsetX + transform.offsetX - source.offsetX) / source.scaleX;
      const y = (source.offsetY - transform.offsetY) / source.scaleY;
      spine.transform.setFromMatrix(new runtime.pixi.Matrix(matrix.a * sx, matrix.b * sx,
        matrix.c * sy, matrix.d * sy, matrix.a * x + matrix.c * y + matrix.tx, matrix.b * x + matrix.d * y + matrix.ty));
      spine.alpha = primary.alpha;
      spine.autoUpdate = false;
      const controls = latest.current;
      if (!controls.actionId) {
        if (managed) { spine.skeleton.setToSetupPose(); spine.state.setAnimation(0, definition.idleAnimation, true); }
        spine.state.timeScale = controls.playing ? controls.speed : 0;
        spine.update(controls.playing ? Math.fround(app.ticker.deltaMS / 1000) : 0);
      }
      managed = Boolean(controls.actionId);
    };
    app.ticker.add(sync, undefined, runtime.pixi.UPDATE_PRIORITY.HIGH + 1);
    void (async () => {
      const model = selection.model;
      const [jsonResponse, atlasResponse, image] = await Promise.all([
        readSpineAsset(model.jsonUrl, controller.signal, download), readSpineAsset(model.atlasUrl, controller.signal, download),
        loadImage(model.textureUrl, controller.signal),
      ]);
      const [json, text] = await Promise.all([jsonResponse.json(), atlasResponse.text()]);
      if (controller.signal.aborted) return;
      baseTexture = new runtime.pixi.BaseTexture(image, { scaleMode: runtime.pixi.SCALE_MODES.LINEAR,
        mipmap: runtime.pixi.MIPMAP_MODES.ON, alphaMode: runtime.pixi.ALPHA_MODES.PMA });
      atlas = await new Promise<TextureAtlas>((resolve, reject) => {
        try { new runtime.spineBase.TextureAtlas(text, (_path, callback) => callback(baseTexture!), resolve); }
        catch (failure) { reject(failure); }
      });
      if (controller.signal.aborted) { atlas.dispose(); return; }
      normalizeTimelines(json);
      const parser = new runtime.spineRuntime.SkeletonJson(new runtime.spineRuntime.AtlasAttachmentLoader(atlas));
      parser.scale = 1;
      spine = new runtime.spineRuntime.Spine(parser.readSkeletonData(json));
      spine.autoUpdate = false; spine.alpha = 0; spine.state.setAnimation(0, definition.idleAnimation, true); spine.state.timeScale = 0; spine.update(0);
      app.stage.addChildAt(spine, app.stage.getChildIndex(primary));
      spineRef.current = spine;
      const bounds = spine.getLocalBounds();
      setLoaded({ key, bounds: { left: bounds.x, right: bounds.right, top: bounds.y, bottom: bounds.bottom },
        parts: createSpinePartLayer(spine, selection.model.id, "동반 캐릭터") });
      sync();
    })().catch(error => {
      if (!controller.signal.aborted) { console.info("[Character companion]", error); setFailure({ key, message: "함께 표시할 캐릭터를 불러오지 못했습니다." }); }
    });
    return () => {
      controller.abort(); link.hold();
      app.ticker?.remove(sync);
      if (spineRef.current === spine) spineRef.current = null;
      setLoaded(null);
      if (spine && !spine.destroyed) { spine.removeFromParent(); spine.destroy({ children: true }); }
      if (atlas) atlas.dispose(); else baseTexture?.destroy();
    };
  }, [definition, selection, key, primaryModelId, primaryTransform, appRef, primaryRef,
    runtimeRef, linkRef, loadImage, normalizeTimelines, download]);

  const bodyBounds = useMemo(() => {
    const primary = input.primaryTransform, child = effects.actorTransform;
    if (!ready || !definition || !primary || !child) return null;
    const x = (definition.offsetX + child.offsetX - primary.offsetX) / primary.scaleX;
    const y = (primary.offsetY - child.offsetY) / primary.scaleY;
    const sx = child.scaleX / primary.scaleX, sy = child.scaleY / primary.scaleY;
    const { left, right, top, bottom } = loaded.bounds;
    return { left: x + left * sx, right: x + right * sx, top: y + top * sy, bottom: y + bottom * sy };
  }, [input.primaryTransform, effects.actorTransform, definition, ready, loaded]);
  const error = failure?.key === key ? failure.message : "";
  const preparationState = !selection ? "ready" : error ? "error" : !ready ? "loading" : effects.preparationState;
  const status = selection ? error || effects.status || (!ready ? "캐릭터를 불러오는 중입니다." : "") : "";
  return { bodyBounds, preparationState, status, parts: ready ? loaded.parts : undefined };
}
