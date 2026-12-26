"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Application, Graphics, Renderer } from "pixi.js";
import type { AnimationStateListener, Spine } from "@pixi-spine/runtime-3.7";
import { CharacterSpineEffectMotion, advanceCharacterSpineEffectFrame, characterSpineEffectPreviewTargetX, characterSpineEffectPreviewTargetIsAir } from "@/lib/characterSpineEffectMotion";
import { CharacterSpineEffectScene, type CharacterSpineEffectMain, type CharacterSpineEffectCategory } from "@/lib/characterSpineEffectScene";
import { loadCharacterSpinePreviewMotion, loadCharacterSpinePreviewScene, readCharacterSpinePreviewPrefab,
  type CharacterSpineRigEventProfile } from "@/lib/characterSpinePreviewData";
import { readSpinePreviewTexture } from "@/lib/characterSpineAssetLoading";
import { characterSpineEffectPrefabDirectory, loadCharacterSpineEffectTexture } from "@/lib/cloudflareSpineEffects";
import { createCharacterSpineEffectMeshRenderer, type CharacterEffectFrame, type CharacterEffectSpriteMask } from "@/lib/characterSpineEffectMesh";
import { characterSpineActorTransform, characterSpineActorBone } from "@/lib/characterSpineActorTransform";
import { resolveNativeEffectSpawn, resolveNativeDeathEffectSpawn, type NativeEffectOwner } from "@/lib/characterSpineEffectSpawn";
import { createCharacterSpineAfterimage } from "@/lib/characterSpineAfterimage";
import { nativeHitDepthScale } from "@/lib/characterSpineEffectHit";
import { characterSpineEffectAssetSize } from "@/lib/characterSpineEffectAssets";
import { selectShipSpineStage } from "@/lib/shipSpineStage";
import type { CharacterSpineVisualLink } from "@/lib/characterSpineVisualLink";
import { CharacterSpineEventEffects, type CharacterSpineEventEffectCatalog } from "@/lib/characterSpineEventEffects";
import { loadSpineBodyEmission } from "@/lib/characterSpineEmission";
import { characterSpineEffectRigsForUnit, createCharacterSpineEffectMain, loadCharacterSpineEffectRig,
  characterSpineHasDissolveBody, setCharacterSpineBodyDissolve } from "@/lib/characterSpineEffectRig";

type MotionData = ConstructorParameters<typeof CharacterSpineEffectMotion>[0];
const MIN_HIT_PREVIEW_DISTANCE = 340;
const HIT_PREVIEW_HORIZONTAL_LIMIT = 0.8;

type Input = {
  unitStrId?: string;
  skinId?: number;
  shipStage?: number;
  modelBundle?: string;
  modelId: string;
  actionId: string;
  actionRevision: number;
  appRef: RefObject<Application | null>;
  spineRef: RefObject<Spine | null>;
  playing: boolean;
  speed: number;
  background: string;
  loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>;
  download?: typeof fetch;
  normalizeTimelines: (json: unknown) => void;
  visualLinkRef?: RefObject<CharacterSpineVisualLink>;
  visualLinkRole?: "primary" | "companion";
  actorX?: number;
  effectsEnabled?: boolean;
  hitEffectsEnabled?: boolean;
  prepareLinkedEffects?: boolean;
};

function drawBackground(graphics: Graphics, width: number, height: number, background: string) {
  graphics.clear();
  const color = background === "light" ? 0xd9dde4 : background === "green" ? 0x00b140 : background === "dark" ? 0x08090d : 0x171c26;
  graphics.beginFill(color).drawRect(0, 0, width, height).endFill();
  if (background === "grid") {
    graphics.beginFill(0x212735);
    for (let y = 0; y < height; y += 12) for (let x = (y / 12) % 2 ? 12 : 0; x < width; x += 24) graphics.drawRect(x, y, 12, 12);
    graphics.endFill();
  }
}

function createBodyMotionDisplay(spine: Spine, data: MotionData) {
  let displayedRevision = -1;
  let displayedPlayCount = 0;
  return (motion: CharacterSpineEffectMotion, restart: boolean, delta: number) => {
    let track = spine.state.getCurrent(0);
    const state = data.statesByName[motion.stateName];
    const stateChanged = displayedRevision !== motion.clock.stateRevision;
    const loopAdvanced = !stateChanged && motion.clock.animationPlayCount > displayedPlayCount
      && state?.nativeFields.m_bAnimLoop === true;
    if (motion.animationName && (restart || stateChanged || loopAdvanced || !track)) {
      // NKCAnimSpine.Play initializes the pose and evaluates .001 sec at play speed.
      spine.skeleton.setToSetupPose();
      track = spine.state.setAnimation(0, motion.animationName, false);
      track.trackTime = loopAdvanced ? 0 : Number(state?.nativeFields.m_fAnimStartTime ?? 0);
      spine.state.timeScale = motion.animationSpeed;
      spine.update(.001);
    }
    if (track && delta > 0 && track.trackTime < track.animationEnd) {
      spine.state.timeScale = motion.animationSpeed;
      spine.update(delta);
    }
    spine.state.timeScale = 0;
    displayedRevision = motion.clock.stateRevision;
    displayedPlayCount = motion.clock.animationPlayCount;
    return track;
  };
}

export function useCharacterSpineEffects(input: Input) {
  const [ownEnabled, setEnabled] = useState(true);
  const [ownHitEnabled, setHitEnabled] = useState(true);
  const enabled = input.effectsEnabled ?? ownEnabled;
  const hitEnabled = input.hitEffectsEnabled ?? ownHitEnabled;
  const visibility = { skill: enabled, hit: hitEnabled };
  const [loaded, setLoaded] = useState<{ key: string; data: MotionData } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState("");
  const [preparedScene, setPreparedScene] = useState<{ data: MotionData; state: "ready" | "error" } | null>(null);
  const failedScene = useRef<MotionData | null>(null);
  const [sceneAttempt, setSceneAttempt] = useState(0);
  const latest = useRef({ ...input, enabled, visibility });
  useEffect(() => { latest.current = { ...input, enabled, visibility }; });
  const skinId = input.skinId ?? 0;
  const dataKey = JSON.stringify([input.unitStrId, input.modelId, skinId, input.modelBundle]);
  const data = useMemo(() => loaded?.key === dataKey ? selectShipSpineStage(loaded.data, input.shipStage) : null,
    [loaded, dataKey, input.shipStage]);
  const { loadImage, normalizeTimelines, download } = input;
  const needsScene = download
    ? Boolean(input.visualLinkRole === "companion" ? input.prepareLinkedEffects : data?.actions?.length)
    : Boolean(input.actionId);
  const preparationState = !input.unitStrId ? "ready" : loadError ? "error"
    : !data ? "loading" : !needsScene ? "ready"
    : preparedScene?.data === data ? preparedScene.state : "loading";

  // Retain successful renderers across action changes. A new selection or an
  // FX toggle retries initialization only after this model's last attempt failed.
  useEffect(() => {
    if (data && failedScene.current === data) setSceneAttempt(attempt => attempt + 1);
  }, [input.actionRevision, enabled, hitEnabled, data]);

  useEffect(() => {
    const abort = new AbortController();
    setLoaded(null);
    setStatus("");
    setLoadError(false);
    if (!input.unitStrId || !input.modelId) { setLoading(false); return; }
    setLoading(true);
    void loadCharacterSpinePreviewMotion(input.unitStrId, skinId, input.modelBundle, abort.signal, download).then(value => {
      if (!abort.signal.aborted) setLoaded({ key: dataKey, data: value });
    }).catch(error => {
      if (!abort.signal.aborted) {
        console.info("[Character actions]", error);
        setLoadError(true);
        setStatus("전투 동작에 필요한 원본 자료를 불러오지 못했습니다.");
      }
    }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [input.unitStrId, input.modelId, input.modelBundle, skinId, dataKey, download]);

  useEffect(() => {
    const app = input.appRef.current;
    const spine = input.spineRef.current;
    if (!input.unitStrId || !input.modelId || !app || !spine || !data || !needsScene) return;
    const motionData = data;
    const abort = new AbortController();
    let cleanup: (() => void) | undefined;
    let stopBodyOnly: (() => void) | undefined;
    setPreparedScene(null);
    setStatus(download ? "이펙트 재생을 준비하는 중입니다." : "이펙트를 불러오는 중입니다.");

    // A missing visual resource cannot own the body's animation clock. Drive
    // its original action and transitions from the clips already in this model.
    function startBodyOnly() {
      if (stopBodyOnly || input.visualLinkRole === "companion" || !app || !spine) return;
      const body = spine;
      const ticker = app.ticker;
      const canvas = app.view as HTMLCanvasElement;
      const actor = { posX: input.actorX ?? 0, beforeX: input.actorX ?? 0, posZ: 0,
        jumpYPos: Number(motionData.unit.nativeFields.m_fAirHigh ?? 0), right: true,
        unitSizeX: Number(motionData.unit.nativeFields.m_UnitSizeX ?? 0), addAttackRange: 0, addAttackUnitCount: 0 };
      const target = { uid: 1, posX: actor.posX + 240, posZ: 0, jumpYPos: 120, unitSizeX: 0, unitSizeY: 0,
        right: false, isAirUnit: false };
      const motion = new CharacterSpineEffectMotion(motionData, {
        actor, target, skinId, hitSeed: 12345, mapMinZ: 0, repeatMotion: true,
        getUnitSoundContext: () => ({ gameUnitUid: 2, positionX: actor.posX }),
        getAnimationDuration(bundle, asset, name) {
          if (bundle === motionData.animationBundleName && asset === motionData.animationAssetName) {
            const clip = body.spineData.findAnimation(name);
            if (clip) return clip.duration;
          }
          throw new Error(`Unavailable effect clip: ${bundle}/${asset}/${name}`);
        },
        onDiagnostic: () => {},
      });
      const display = createBodyMotionDisplay(body, motionData);
      const discardVisuals = (commands: ReturnType<typeof motion.start>) => {
        for (const command of commands) {
          if (command.kind === "effect-event" && command.action === "spawn") motion.forgetEffect(command.instanceId);
        }
      };
      let revision = -1;
      const tick = () => {
        if (abort.signal.aborted || body.destroyed || input.spineRef.current !== body || body.alpha === 0) return;
        const controls = latest.current;
        if (!controls.actionId) {
          if (revision !== -1) {
            revision = -1;
            delete canvas.dataset.spineMotionState;
            body.autoUpdate = true;
            body.state.timeScale = controls.playing ? controls.speed : 0;
          }
          return;
        }
        const restart = controls.actionRevision !== revision;
        if (restart) {
          const action = motionData.actions?.find(action => action.id === controls.actionId);
          if (!action) return;
          target.isAirUnit = characterSpineEffectPreviewTargetIsAir(motionData, controls.actionId);
          target.posX = characterSpineEffectPreviewTargetX(motionData.statesByName[action.stateName], actor,
            { ...target, posX: actor.posX + 240 }, motionData);
          discardVisuals(motion.start(action.stateName, action.id));
          revision = controls.actionRevision;
        }
        const delta = controls.playing ? Math.fround(ticker.deltaMS / 1000 * controls.speed) : 0;
        if (delta > 0) advanceCharacterSpineEffectFrame(delta, step => discardVisuals(motion.advance(step)));
        body.autoUpdate = false;
        if (!body.spineData.findAnimation(motion.animationName)) return;
        display(motion, restart, delta);
        canvas.dataset.spineMotionState = motion.stateName;
      };
      ticker.add(tick);
      stopBodyOnly = () => {
        ticker.remove(tick);
        delete canvas.dataset.spineMotionState;
        if (!body.destroyed) {
          body.autoUpdate = true;
          body.state.timeScale = latest.current.playing ? latest.current.speed : 0;
        }
        stopBodyOnly = undefined;
      };
    }
    if (failedScene.current === data) startBodyOnly();

    const prefabDirectory = characterSpineEffectPrefabDirectory;
    const assetBaseUrl = (path: string) => new URL(path, window.location.href);
    const readTexture = download
      ? (url: URL, signal: AbortSignal) => readSpinePreviewTexture(url, signal, download)
      : loadCharacterSpineEffectTexture;
    async function loadEffectImage(url: string, signal: AbortSignal) {
      const texture = await loadCharacterSpineEffectTexture(assetBaseUrl(url), signal, download);
      if (!texture) return loadImage(url, signal);
      const blobUrl = URL.createObjectURL(texture);
      try { return await loadImage(blobUrl, signal); }
      finally { URL.revokeObjectURL(blobUrl); }
    }

    void (async () => {
      const [assets, pixi] = await Promise.all([
        loadCharacterSpinePreviewScene(motionData, input.unitStrId!, skinId, abort.signal, download),
        import("pixi.js"),
      ]);
      if (abort.signal.aborted) return;
      const { catalog, durations, eventFile, eventCatalog } = assets;
      let { eventLoadError } = assets;
      const contract = motionData.spineContract;
      if (!contract?.sourcePointer) throw new Error("Missing original SkeletonDataAsset playback contract");
      const actorTransform = characterSpineActorTransform(motionData);
      const eventSpriteScale = Math.fround(Number(motionData.unit.nativeFields.m_SpriteScale ?? 1) * nativeHitDepthScale(0, 0));
      for (let index = 0; index < contract.fromAnimation.length; index++) {
        // SkeletonDataAsset.FillStateData skips an empty name on either side.
        if (!contract.fromAnimation[index] || !contract.toAnimation[index]) continue;
        if (!spine!.spineData.findAnimation(contract.fromAnimation[index]) || !spine!.spineData.findAnimation(contract.toAnimation[index])) {
          throw new Error("Original animation mix refers to a missing Spine clip");
        }
      }
      const renderer = app!.renderer as Renderer;
      const originalTint = spine!.tintRgb;
      const bodyTint = new Float32Array(3);
      const cameraTransform = catalog.nativeParticleEnvironment?.viewerWorldToCamera;
      const meshes = await createCharacterSpineEffectMeshRenderer(renderer.gl, catalog,
        assetBaseUrl(prefabDirectory).href, abort.signal, cameraTransform, readTexture);
      if (abort.signal.aborted) { meshes.dispose(); return; }
      let eventMeshes: Awaited<ReturnType<typeof createCharacterSpineEffectMeshRenderer>> | null = null;
      if (eventCatalog && eventFile) {
        try {
          eventMeshes = await createCharacterSpineEffectMeshRenderer(renderer.gl,
            { ...eventCatalog, sortingLayerValues: catalog.sortingLayerValues },
            assetBaseUrl(prefabDirectory + eventFile).href, abort.signal, cameraTransform, readTexture);
        } catch (error) {
          eventLoadError = String(error);
        }
      }
      if (abort.signal.aborted) { meshes.dispose(); eventMeshes?.dispose(); return; }
      const rigSources = Object.entries(characterSpineEffectRigsForUnit(motionData.unitStrId, skinId));
      const rigs = new Map<string, Awaited<ReturnType<typeof loadCharacterSpineEffectRig>>>();
      const rigEventProfiles = new Map<string, CharacterSpineEventEffectCatalog>();
      const rigErrors = new Map<string, string>();
      const emissionSource = eventCatalog?.bodyEmission;
      const [bodyEmission] = await Promise.all([
        emissionSource && eventFile ? loadSpineBodyEmission(pixi, spine, emissionSource,
          assetBaseUrl(prefabDirectory + eventFile), abort.signal, loadEffectImage).catch(error => {
          eventLoadError ??= String(error);
          return undefined;
        }) : undefined,
        ...rigSources.map(async ([name, source]) => {
          try {
            const file = catalog.spineRigEventEffects?.[name];
            const profile = file && await readCharacterSpinePreviewPrefab<CharacterSpineRigEventProfile>(file, abort.signal, download);
            if (profile) rigEventProfiles.set(name, { ...catalog, ...profile });
            const animatedEmission = file && profile && profile.bodyEmission
              ? { assets: profile.bodyEmission, baseUrl: assetBaseUrl(prefabDirectory + file) } : undefined;
            rigs.set(name, await loadCharacterSpineEffectRig(source, pixi, abort.signal, loadEffectImage, normalizeTimelines, animatedEmission, download));
          }
          catch (error) { rigErrors.set(name, String(error)); }
        }),
      ]);
      if (abort.signal.aborted) {
        for (const rig of rigs.values()) rig.dispose();
        bodyEmission?.dispose(); meshes.dispose(); eventMeshes?.dispose(); return;
      }
      const rigLayer = rigs.size ? new pixi.Container() : null;
      const hasRearRig = [...rigs.values()].some(rig => rig.source.frontSlot || rig.source.behindActor)
        || Object.values(catalog.directSpineCues ?? {}).some(cues => ('rig' in cues ? [cues] : cues)
          .some(cue => cue.behindActor && rigs.has(cue.rig)))
        || Object.values(eventCatalog?.worldSpineCues ?? {}).some(cues => cues.some(cue => cue.behindActor));
      const rearRigLayer = hasRearRig ? new pixi.Container() : null;
      const rigLayers = [rigLayer, rearRigLayer];
      const rigMatrix = rigLayer ? new pixi.Matrix() : null;
      renderer.reset();
      const animationData = spine!.state.data;
      const originalDefaultMix = animationData.defaultMix;
      const originalMixes = animationData.animationToMixTime;
      animationData.defaultMix = contract.defaultMix;
      animationData.animationToMixTime = {};
      for (let index = 0; index < contract.fromAnimation.length; index++) {
        if (!contract.fromAnimation[index] || !contract.toAnimation[index]) continue;
        animationData.setMix(contract.fromAnimation[index], contract.toAnimation[index], contract.duration[index]);
      }
      const getAnimationDuration = (bundle: string, asset: string, animation: string) => {
        const value = durations[bundle.toLowerCase()]?.[asset]?.[animation];
        if (value === undefined) throw new Error(`Missing original animation duration: ${bundle}/${asset}/${animation}`);
        return value;
      };
      const actor = { posX: input.actorX ?? 0, beforeX: input.actorX ?? 0, posZ: 0, jumpYPos: actorTransform.airHeight, right: true,
        unitSizeX: Number(motionData.unit.nativeFields.m_UnitSizeX ?? 0), addAttackRange: 0, addAttackUnitCount: 0 };
      const effectProjection = () => {
        const { width, height } = app!.screen;
        const transform = spine!.worldTransform;
        const { scaleX, scaleY, offsetX, offsetY } = actorTransform;
        const originX = transform.tx - transform.a * (offsetX + actor.posX) / scaleX + transform.c * offsetY / scaleY;
        const originY = transform.ty - transform.b * (offsetX + actor.posX) / scaleX + transform.d * offsetY / scaleY;
        return new Float32Array([
          2 * transform.a / width / scaleX, -2 * transform.b / height / scaleX, 0, 0,
          -2 * transform.c / width / scaleY, 2 * transform.d / height / scaleY, 0, 0,
          0, 0, 0, 0,
          2 * originX / width - 1, 1 - 2 * originY / height, 0, 1,
        ]);
      };
      class RigSpriteMask extends pixi.Container {
        shapes: readonly CharacterEffectSpriteMask[] = [];

        constructor(private readonly outside: boolean, private readonly maskMeshes = meshes) { super(); }

        protected _render(pixiRenderer: Renderer) {
          if (this.outside) this.maskMeshes.drawSpriteMaskOutside(this.shapes, effectProjection());
          else this.maskMeshes.drawSpriteMaskShapes(this.shapes, effectProjection());
          // Invalidate the raw WebGL bindings while Pixi owns the stencil stack.
          pixiRenderer.shader.reset();
          pixiRenderer.geometry.reset();
          pixiRenderer.texture.reset();
          pixiRenderer.state.reset();
        }
      }
      const rigVisibility = new Map<CharacterSpineEffectMain, CharacterSpineEffectCategory>();
      const createRig = (name: string, behindActor = false, insideSpriteMask = false, outsideSpriteMask = false,
        category: CharacterSpineEffectCategory = "skill"): CharacterSpineEffectMain | null => {
        const error = rigErrors.get(name);
        if (error) throw new Error(error);
        const rig = rigs.get(name);
        const renderBehind = behindActor || rig?.source.behindActor;
        const layer = renderBehind ? rearRigLayer : rigLayer;
        if (!rig || !layer || !rigMatrix) return null;
        const rigSpine = rig.create();
        const mask = insideSpriteMask || outsideSpriteMask ? new RigSpriteMask(outsideSpriteMask) : undefined;
        if (mask) {
          const maskData = new pixi.MaskData(mask);
          maskData.autoDetect = false;
          maskData.type = pixi.MASK_TYPES.STENCIL;
          rigSpine.mask = maskData;
        }
        const main = createCharacterSpineEffectMain(
          rigSpine, layer, rigMatrix, actorTransform, input.actorX ?? 0, rig.source,
          !renderBehind && rearRigLayer && rig.source.frontSlot ? { spine: rig.create(), layer: rearRigLayer } : undefined,
          rigEventProfiles.get(name), catalog.nativeParticleEnvironment, rig.createEmission,
          (nestedName, nestedBehindActor, outsideSpriteMask) => {
            const nested = createRig(nestedName, nestedBehindActor, false, outsideSpriteMask, category);
            if (!nested) throw new Error(`Missing Spine event effect: ${nestedName}`);
            return nested;
          },
        );
        rigVisibility.set(main, category);
        main.setDisplayVisible?.(latest.current.visibility[category]);
        return {
          ...main,
          ...(mask && (outsideSpriteMask
            ? { setOutsideSpriteMask(shapes: readonly CharacterEffectSpriteMask[]) { mask.shapes = shapes; } }
            : { setInsideSpriteMask(shapes: readonly CharacterEffectSpriteMask[]) { mask.shapes = shapes; } })),
          destroy() {
            rigVisibility.delete(main);
            main.destroy();
            mask?.destroy();
          },
        };
      };
      const scene = new CharacterSpineEffectScene(catalog, { seed: 12345, getAnimationDuration,
        particleContext: catalog.nativeParticleEnvironment, createSpineMain: createRig,
        claimVisualTag: tag => eventEffects?.claimVisualTag(tag, eventPlacement),
        getCasterPosition: () => [Math.fround(actor.posX + actorTransform.offsetX),
          Math.fround(actor.posZ + actorTransform.offsetY), actor.posZ],
      });
      const eventEffects = eventCatalog ? new CharacterSpineEventEffects(eventCatalog, (name, behindActor, outsideSpriteMask) => {
        const rig = createRig(name, behindActor, false, outsideSpriteMask);
        if (!rig) throw new Error(`Missing Spine event effect: ${name}`);
        return rig;
      }, catalog.nativeParticleEnvironment) : null;
      let hasUnsupported = false;
      const diagnostics = new Set<string>();
      const diagnose = (message: string) => {
        if (abort.signal.aborted) return;
        if (!diagnostics.has(message)) { diagnostics.add(message); console.info("[Character effects]", message); }
        if (!hasUnsupported) { hasUnsupported = true; setStatus("일부 효과는 아직 표시할 수 없습니다."); }
      };
      const eventPlacement = () => ({
        position: [actor.posX + Number(motionData.unit.nativeFields.m_SpriteOffsetX ?? 0),
          actor.posZ + actor.jumpYPos + Number(motionData.unit.nativeFields.m_SpriteOffsetY ?? 0), actor.posZ] as [number, number, number],
        spriteScale: eventSpriteScale,
        actorFacingRight: actor.right === (spine!.skeleton.scaleX >= 0),
      });
      class BodyOutsideMask extends pixi.Graphics {
        private previousBounds?: number[];

        protected override _render(pixiRenderer: Renderer) {
          const bounds = eventEffects?.bodyOutsideMaskBounds;
          if (!bounds) return;
          const [left, bottom, right, top] = bounds;
          const { width, height } = app!.screen;
          const { position: [x, y], spriteScale } = eventPlacement();
          const projection = effectProjection();
          const screenX = (value: number) => ((x + value * spriteScale) * projection[0] + projection[12] + 1) * width / 2;
          const screenY = (value: number) => (1 - (y + value * spriteScale) * projection[5] - projection[13]) * height / 2;
          const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
          const [leftX, rightX] = [screenX(left), screenX(right)];
          const [bottomY, topY] = [screenY(bottom), screenY(top)];
          const x1 = clamp(Math.min(leftX, rightX), width), x2 = clamp(Math.max(leftX, rightX), width);
          const y1 = clamp(Math.min(bottomY, topY), height), y2 = clamp(Math.max(bottomY, topY), height);
          const current = [width, height, x1, x2, y1, y2];
          if (current.some((value, index) => value !== this.previousBounds?.[index])) {
            this.previousBounds = current;
            // Pixi increments the stencil for visible pixels. Fill the four
            // strips outside the original opaque mask rectangle.
            this.clear().beginFill(0xffffff);
            for (const [rx, ry, rw, rh] of [[0, 0, width, y1], [0, y2, width, height - y2],
              [0, y1, x1, y2 - y1], [x2, y1, width - x2, y2 - y1]]) {
              if (rw > 0 && rh > 0) this.drawRect(rx, ry, rw, rh);
            }
            this.endFill();
          }
          super._render(pixiRenderer);
        }
      }
      const bodyMaskSource = eventCatalog?.bodyOutsideMask;
      const bodySpriteMask = bodyMaskSource?.sprite && eventMeshes ? new RigSpriteMask(true, eventMeshes) : null;
      const bodyMask = bodyMaskSource?.bounds ? new BodyOutsideMask() : bodySpriteMask;
      const bodyMaskData = bodyMask && new pixi.MaskData(bodyMask);
      const originalBodyMask = spine.mask;
      if (bodyMask && bodyMaskData) {
        bodyMaskData.autoDetect = false;
        bodyMaskData.type = pixi.MASK_TYPES.STENCIL;
        bodyMask.renderable = false;
        app!.stage.addChild(bodyMask);
      }
      const updateBodyMask = (show: boolean) => {
        if (!bodyMask || !bodyMaskData) return;
        const shape = show && bodySpriteMask ? eventEffects?.bodyOutsideSpriteMask(eventPlacement()) : undefined;
        if (bodySpriteMask) bodySpriteMask.shapes = shape ? [shape] : [];
        if (show && (shape || eventEffects?.bodyOutsideMaskBounds)) spine!.mask = bodyMaskData;
        else {
          if (spine!.mask === bodyMaskData) spine!.mask = originalBodyMask;
          bodyMask.renderable = false;
        }
      };
      const eventListener: AnimationStateListener = {
        start(entry) {
          if (entry.trackIndex !== 0 || !latest.current.actionId) return;
          try { eventEffects?.startAnimation(entry.animation.name, eventPlacement()); }
          catch (error) { diagnose(String(error)); }
        },
        interrupt(entry) { eventEffects?.interrupt(entry.animation.name); },
        event(entry, event) {
          if (entry !== spine!.state.getCurrent(0) || !latest.current.actionId) return;
          try { eventEffects?.activate(event.data.name, event.stringValue ?? "", eventPlacement()); }
          catch (error) { diagnose(String(error)); }
        },
      };
      if (eventEffects && eventMeshes) spine.state.addListener(eventListener);
      const boneGetter = (name: string) => {
        const skeleton = spine!.skeleton;
        const bone = skeleton.findBone(name);
        return bone ? { ...characterSpineActorBone(bone, actorTransform, actor),
          localScale: [bone.scaleX, bone.scaleY] as const,
          skeletonFlip: skeleton.scaleX * skeleton.scaleY < 0 ? -1 as const : 1 as const } : null;
      };
      const unitOwner: NativeEffectOwner = { variant: "unit", actor, skinId, boneGetter,
        missingBonePosition: name => {
          if (name !== "BIP01_SPINE2" ||
            (motionData.unitStrId !== "NKM_UNIT_ESPR_CA_SHADOW" && motionData.unitStrId !== "NKM_UNIT_ADMIN_CA_CAT"
              && motionData.unitStrId !== "NKM_UNIT_ESPR_CA_BLUE")) return;
          // These rigs lack the authored cast bone. The client retains the
          // position SetDataObject_Shadow wrote using MOVE's world X.
          const move = boneGetter("MOVE");
          if (!move) return;
          const source = motionData.unit.nativeFields;
          const direction = actor.right ? 1 : -1;
          const x = Math.fround(move.position[0] - direction * Number(source.m_SpriteOffsetX ?? 0));
          return [Math.fround(x + direction * Number(source.m_fShadowOffsetX ?? 0)),
            Math.fround(actor.posZ + Number(source.m_fShadowOffsetY ?? 0)), actor.posZ];
        },
      };
      const target = { uid: 1, posX: 240, posZ: 0, jumpYPos: 120, unitSizeX: 0, unitSizeY: 0, right: false, isAirUnit: false };
      const motionOptions = {
        actor,
        // This is the viewer's invisible point, with no defender size or model.
        target,
        skinId, getAnimationDuration, hitSeed: 12345, mapMinZ: 0,
        // This isolated viewer assigns UID2 to its stationary actor; UID1 is
        // the invisible target point. Camera/canvas scaling is not sound space.
        getUnitSoundContext: () => ({ gameUnitUid: 2, positionX: actor.posX }),
        repeatMotion: input.visualLinkRole !== "companion", onDiagnostic: diagnose,
        bodyDissolve: characterSpineHasDissolveBody(spine!),
        visualLinkedUnitIds: motionData.visualCompanion ? [motionData.visualCompanion.unitId] : undefined,
        getTrackedHitEffectCount: () => scene.trackedHitCount,
      };
      const motion = new CharacterSpineEffectMotion(motionData, motionOptions);
      let elapsed = 0;
      let previewElapsed = 0;
      const background = new pixi.Graphics();
      background.visible = false;
      // The native PMA/additive shader must blend with the background in this
      // framebuffer, including colors whose alpha is zero but RGB is nonzero.
      if (input.visualLinkRole !== "companion") app!.stage.addChildAt(background, 0);
      const beforeRig = !!rigLayer && (catalog.nodes.some(node => node.renderers?.some(renderer => renderer.beforeRig))
        || eventCatalog?.nodes.some(node => node.renderers?.some(renderer => renderer.beforeRig)));
      let foregroundFrames: { direct: CharacterEffectFrame; body: CharacterEffectFrame | undefined } | undefined;
      class EffectLayer extends pixi.Container {
        constructor(private readonly pass: "behindActor" | "beforeRig" | "front" = "front") { super(); }

        protected _render(pixiRenderer: Renderer) {
          const { actionId, visibility } = latest.current;
          if (abort.signal.aborted || spine!.destroyed || input.spineRef.current !== spine
            || !actionId || (!visibility.skill && !visibility.hit) || spine!.alpha === 0) return;
          pixiRenderer.batch.flush();
          const projection = effectProjection();
          try {
            const bodyFrame = (layer: "behind" | "front") => {
              if (!visibility.skill || !eventEffects || !eventMeshes) return;
              const { position, spriteScale } = eventPlacement();
              return eventEffects.frame(elapsed, ...position, spriteScale, boneGetter, projection, layer);
            };
            if (this.pass === "behindActor") {
              const frame = bodyFrame("behind");
              if (frame) eventMeshes!.draw(frame, projection);
              writeData("spineRearEventEffectDraws", String(frame?.draws.length ?? 0));
            } else {
              const frames = foregroundFrames ?? {
                direct: scene.frame(elapsed, catalog.nativeParticleEnvironment?.viewerWorldToCamera,
                  2 / Math.abs(projection[0]), projection, visibility),
                body: bodyFrame("front"),
              };
              const renderBeforeRig = this.pass === "beforeRig";
              foregroundFrames = renderBeforeRig ? frames : undefined;
              const selectPass = (frame: CharacterEffectFrame): CharacterEffectFrame => beforeRig
                ? { ...frame, draws: frame.draws.filter(draw => Boolean(draw.beforeRig) === renderBeforeRig) }
                : frame;
              meshes.draw(selectPass(frames.direct), projection);
              if (frames.body) eventMeshes!.draw(selectPass(frames.body), projection);
              if (!renderBeforeRig) writeData("spineEventEffectDraws", String(frames.body?.draws.length ?? 0));
            }
          }
          catch (error) { diagnose(String(error)); }
          // External WebGL programs/buffers/blending invalidate Pixi's state cache.
          // RenderTextureSystem.reset uploads projection uniforms before this
          // Pixi build reaches ShaderSystem.reset. Invalidate the old shader
          // first so that upload cannot target the external effect program.
          pixiRenderer.shader.reset();
          pixiRenderer.reset();
        }
      }
      const layer = new EffectLayer();
      app!.stage.addChild(layer);
      const rearEventLayer = eventMeshes && (eventCatalog?.orthographicFits || eventCatalog?.behindActorPaths)
        ? new EffectLayer("behindActor") : null;
      if (rearEventLayer) app!.stage.addChildAt(rearEventLayer, app!.stage.getChildIndex(spine!));
      if (rigLayer) app!.stage.addChildAt(rigLayer, app!.stage.getChildIndex(layer));
      const beforeRigLayer = beforeRig && rigLayer ? new EffectLayer("beforeRig") : null;
      if (beforeRigLayer && rigLayer) app!.stage.addChildAt(beforeRigLayer, app!.stage.getChildIndex(rigLayer));
      if (rearRigLayer) app!.stage.addChildAt(rearRigLayer, app!.stage.getChildIndex(spine!));
      const afterimages = createCharacterSpineAfterimage(pixi, renderer, spine!);
      app!.stage.addChildAt(afterimages.layer, app!.stage.getChildIndex(spine!));
      const canvas = app!.view as HTMLCanvasElement;
      const writeData = (key: string, value: string) => {
        canvas.dataset[input.visualLinkRole === "companion" ? key.replace(/^spine/, "spineCompanion") : key] = value;
      };
      const removeData = (key: string) => {
        delete canvas.dataset[input.visualLinkRole === "companion" ? key.replace(/^spine/, "spineCompanion") : key];
      };
      const clearMotionData = () => {
        for (const key of ["spineMotionState", "spineMotionSkinId", "spineMotionColor", "spineEffectNames",
          "spineEventEffectDraws", "spineRearEventEffectDraws", "spineAfterimageCount", "spineEffectPreviewTime"]) removeData(key);
      };
      const meshAssetSize = characterSpineEffectAssetSize(catalog);
      writeData("spineEffectTextureCount", String(meshAssetSize.textures));
      writeData("spineEffectTextureBytes", String(meshAssetSize.rgbaBytes));
      let previousBackground = "";
      let previousState = "";
      let previousRevision = -1;
      let previousActionKey = "";
      let previousLinkFrame = -1;
      const displayBody = createBodyMotionDisplay(spine, motionData);
      const originalLoops = new WeakMap<object, boolean>();
      const effectHandles = new Map<number, number>();
      const damageOwners = new Map<number, NativeEffectOwner>();
      const loadedDamageMains = new Set<number>();
      let managed = false;
      const process = (commands: ReturnType<CharacterSpineEffectMotion["advance"]>, delta: number) => {
        for (const command of commands) {
          try {
            if (command.kind === "linked-unit-state") input.visualLinkRef?.current.cue(command.state);
            else if (command.kind === "hit") {
              // Keep the attack target and timing intact when offsetting the preview graphic.
              const targetOffset = target.posX - actor.posX;
              const requestedDistance = Math.max(0, MIN_HIT_PREVIEW_DISTANCE - Math.abs(targetOffset));
              const direction = Math.sign(targetOffset) || (actor.right ? 1 : -1);
              const spawn = command.spawn;
              const projection = effectProjection();
              const viewStep = direction * projection[0];
              const viewX = projection[0] * spawn.position.x + projection[4] * spawn.position.y + projection[12];
              const availableDistance = viewStep
                ? Math.max(0, (HIT_PREVIEW_HORIZONTAL_LIMIT - Math.sign(viewStep) * viewX) / Math.abs(viewStep))
                : 0;
              const extraDistance = Math.min(requestedDistance, availableDistance);
              scene.spawnHit(extraDistance === 0 ? spawn : {
                ...spawn,
                position: { ...spawn.position, x: Math.fround(spawn.position.x + direction * extraDistance) },
              }, delta);
            }
            else if (command.kind === "reset") {
              scene.clear(); effectHandles.clear(); damageOwners.clear(); loadedDamageMains.clear();
              afterimages.clear();
            } else if (command.kind === "effect-event") {
              const ownerKey = command.source === "unit" ? "unit" : `de:${command.damageEffectId}`;
              const owner = command.source === "unit" ? { ...unitOwner, actor: command.actor }
                : damageOwners.get(command.damageEffectId!);
              if (!owner) throw new Error(`Missing exact effect owner ${ownerKey}`);
              const currentOwner = command.damageEffectClock
                ? { ...owner, actor: { ...command.damageEffectClock.position, right: command.damageEffectClock.right } } : owner;
              if (command.action === "spawn") {
                const plan = resolveNativeEffectSpawn(command.event, currentOwner);
                const handle = scene.spawnEffect(plan, delta, { ownerKey, owner: currentOwner,
                  masterAnimationSpeed: motion.animationSpeed, mapMinZ: 0 });
                effectHandles.set(command.instanceId, handle);
                motion.trackEffect(command.instanceId);
              } else if (command.action === "follow") {
                scene.followOwner(ownerKey, currentOwner, motion.animationSpeed);
              } else {
                const handle = effectHandles.get(command.instanceId);
                if (handle !== undefined) scene.stop(handle, command.force === true);
              }
            } else if (command.kind === "damage-effect") {
              const event = command.command;
              const ownerKey = `de:${command.id}`;
              if (event.kind === "main-effect") {
                const definition = motionData.damageEffects[command.definitionName];
                if (!definition) throw new Error(`Missing exact DE definition ${command.definitionName}`);
                const owner: NativeEffectOwner = { variant: "damage-effect", skinId,
                  actor: { ...event.clock.position, right: event.clock.right }, hasMainEffect: false, boneGetter: () => null,
                  damageTemplate: { useMasterAnimSpeed: definition.nativeFields.m_UseMasterAnimSpeed === true,
                    canIgnoreStopTime: definition.nativeFields.m_CanIgnoreStopTime === true } };
                // Keep the source cue clock and positions for effects linked to a separate character.
                const separatePenguin = (motionData.unitStrId === "NKM_UNIT_C_SCHOOL_CHAIR_RA"
                  || motionData.unitStrId === "NKM_UNIT_C_SCHOOL_CHAIR_RA_AIR")
                  && (event.effectName === "AB_FX_DE_C_SCHOOL_CHAIR_RA_PENGUIN"
                    || event.effectName === "AB_FX_DE_C_SCHOOL_CHAIR_RA_SKILL1_PENGUIN");
                const separateArtillerySoldiers = motionData.unitStrId === "NKM_UNIT_ADMIN_CA_ARTILLERY"
                  && event.effectName === "AB_FX_DE_ADMIN_CA_ARTILLERY_HYPER_SKILL1";
                if (!separatePenguin && !separateArtillerySoldiers
                  && !catalog.unsupportedDamageEffectVisuals?.[event.effectName.toUpperCase()]?.main) {
                  damageOwners.set(command.id, owner);
                  scene.spawnDamageEffectMain(command.id, event, { ownerKey, owner,
                    masterAnimationSpeed: motion.animationSpeed, mapMinZ: 0, lookDir: definition.nativeFields.m_bLookDir === true }, delta);
                  loadedDamageMains.add(command.id);
                }
                damageOwners.set(command.id, { ...owner, hasMainEffect: true });
              } else if (event.kind === "state-start") {
                scene.endOwnerState(ownerKey);
                if (loadedDamageMains.has(command.id)) scene.startDamageEffectState(command.id, event, delta);
              } else if (event.kind === "update") {
                const owner = damageOwners.get(command.id);
                if (owner) {
                  const currentOwner = { ...owner, actor: { ...event.clock.position, right: event.clock.right } };
                  damageOwners.set(command.id, currentOwner);
                  scene.followOwner(ownerKey, currentOwner, motion.animationSpeed);
                }
                if (loadedDamageMains.has(command.id)) scene.followDamageEffect(command.id, event.clock);
              } else if (event.kind === "dissolve") {
                if (loadedDamageMains.has(command.id)) scene.dissolveDamageEffect(command.id, event);
              } else if (event.kind === "death-effect") {
                const owner = damageOwners.get(command.id);
                if (owner?.variant !== "damage-effect") throw new Error(`Missing original dying DE owner ${command.id}`);
                const currentOwner = { ...owner, actor: { ...event.clock.position, right: event.clock.right } };
                const plan = resolveNativeDeathEffectSpawn(event.event, currentOwner);
                scene.spawnEffect(plan, delta, { ownerKey, owner: currentOwner,
                  masterAnimationSpeed: motion.animationSpeed, mapMinZ: 0 });
              } else if (event.kind === "die") {
                if (loadedDamageMains.has(command.id)) scene.dieDamageEffect(command.id);
                else scene.endOwnerState(ownerKey);
                damageOwners.delete(command.id); loadedDamageMains.delete(command.id);
              }
            }
          } catch (error) {
            if (command.kind === "effect-event" && command.action === "spawn") motion.forgetEffect(command.instanceId);
            diagnose(String(error));
          }
        }
      };
      const tick = () => {
        // Model disposal happens before React runs this hook's effect cleanup.
        // The old Pixi ticker must not touch its destroyed Spine in that gap.
        if (abort.signal.aborted || spine!.destroyed || !spine!.state || input.spineRef.current !== spine) return;
        const controls = latest.current;
        background.visible = Boolean(controls.actionId);
        if (!controls.actionId && !managed) return;
        bodyEmission?.clearFrame();
        const link = input.visualLinkRef?.current;
        const companion = input.visualLinkRole === "companion";
        const backgroundKey = `${controls.background}:${app!.screen.width}:${app!.screen.height}`;
        if (backgroundKey !== previousBackground) {
          if (!companion) drawBackground(background, app!.screen.width, app!.screen.height, controls.background);
          previousBackground = backgroundKey;
        }
        if (spine!.alpha === 0) return;
        for (const [rig, category] of rigVisibility) {
          rig.setDisplayVisible?.(controls.visibility[category]);
        }
        for (const effectLayer of rigLayers) if (effectLayer) {
          effectLayer.visible = controls.visibility.skill || controls.visibility.hit;
          effectLayer.position.copyFrom(spine!.position);
          effectLayer.scale.copyFrom(spine!.scale);
        }
        const currentTrack = spine!.state.getCurrent(0);
        let changedMotion = false;
        const state = companion && controls.actionId ? link?.state ?? ""
          : motionData.actions?.find(action => action.id === controls.actionId)?.stateName ?? "";
        const revision = companion ? link?.revision ?? 0 : controls.actionRevision;
        if (!companion && motionData.visualCompanion && state && (!link?.ready || link.preparedActionId !== controls.actionId)) {
          spine!.autoUpdate = false; spine!.state.timeScale = 0;
          link?.tick(0, controls.enabled);
          return;
        }
        if (!state) {
          spine!.tintRgb = originalTint;
          setCharacterSpineBodyDissolve(spine!, null);
          if (managed) { process(motion.stop(), 0); scene.clear(); }
          eventEffects?.clear();
          updateBodyMask(false);
          afterimages.clear();
          foregroundFrames = undefined;
          clearMotionData();
          managed = false; previousState = "";
          spine!.autoUpdate = !companion;
          if (currentTrack && originalLoops.has(currentTrack)) currentTrack.loop = originalLoops.get(currentTrack)!;
          spine!.state.timeScale = controls.playing ? controls.speed : 0;
          return;
        }
        if (companion && link) { link.ready = true; link.preparedActionId = controls.actionId; }
        if (companion && link && (link.activeActionId !== controls.actionId || link.activeActionRevision !== controls.actionRevision)) {
          // Wait until the primary starts the same selection.
          spine!.autoUpdate = false; spine!.state.timeScale = 0;
          return;
        }
        if (state !== previousState || revision !== previousRevision) {
          const actionKey = JSON.stringify([controls.actionId, controls.actionRevision]);
          // A source cue ends only the companion's current state. It must not
          // erase an already launched projectile or its ending explosion.
          if (!companion || actionKey !== previousActionKey) {
            if (managed) process(motion.stop(), 0);
            scene.clear();
            eventEffects?.clear();
          }
          hasUnsupported = false;
          setStatus("");
          if (eventLoadError) diagnose(eventLoadError);
          try {
            target.isAirUnit = characterSpineEffectPreviewTargetIsAir(motionData, controls.actionId);
            target.posX = characterSpineEffectPreviewTargetX(motionData.statesByName[state], actor, { ...target, posX: actor.posX + 240 }, motionData);
            if (!companion && motionData.visualCompanion && link) link.reset(motionData.visualCompanion, controls.actionId, controls.actionRevision);
            previewElapsed = 0;
            process(motion.start(state, controls.actionId), Math.fround(1 / 60));
          }
          catch (error) { diagnose(String(error)); return; }
          previousState = state; managed = true;
          previousRevision = revision;
          previousActionKey = actionKey;
          changedMotion = true;
        }
        spine!.autoUpdate = false;
        spine!.state.timeScale = 0;
        if (currentTrack) {
          if (!originalLoops.has(currentTrack)) originalLoops.set(currentTrack, currentTrack.loop);
          currentTrack.loop = false;
        }
        // A linked actor can finish after the primary clip. Repeat the viewer
        // selection only after both source motions finish their authored clips.
        if (!companion && controls.playing && motionData.visualCompanion && link?.finished && managed && !changedMotion
          && motion.presentationFinished) {
          link.reset(motionData.visualCompanion, controls.actionId, controls.actionRevision);
          process(motion.start(state, controls.actionId), 0);
          changedMotion = true;
        }
        const delta = companion ? (link && link.frame !== previousLinkFrame ? link.delta : 0)
          : controls.playing ? Math.fround(app!.ticker.deltaMS / 1000 * controls.speed) : 0;
        if (companion && link) previousLinkFrame = link.frame;
        if (link && !companion) link.tick(delta, controls.enabled);
        if (delta > 0) {
          elapsed += delta;
          try {
            const projection = eventEffects && effectProjection();
            advanceCharacterSpineEffectFrame(delta, step => {
              previewElapsed += step;
              scene.advance(step);
              eventEffects?.advance(step, eventPlacement(), boneGetter, projection ?? undefined);
              for (const [id, handle] of effectHandles) if (!scene.isLive(handle)) {
                motion.forgetEffect(id); effectHandles.delete(id);
              }
              const beforeRevision = motion.clock.stateRevision;
              motionOptions.repeatMotion = !companion && !motionData.visualCompanion && !scene.hasLiveDamageEffectVisual;
              const commands = motion.advance(step);
              if (beforeRevision !== motion.clock.stateRevision && motion.stateName === state) previewElapsed = 0;
              if (!companion && motionData.visualCompanion && link && beforeRevision !== motion.clock.stateRevision && motion.stateName === state)
                link.reset(motionData.visualCompanion, controls.actionId, controls.actionRevision);
              process(commands, step);
              scene.followOwner("unit", unitOwner, motion.animationSpeed);
            });
          }
          catch (error) { diagnose(String(error)); }
        }
        const unitColor = motion.unitColor;
        for (let index = 0; index < 3; index++) bodyTint[index] = originalTint[index] * unitColor[index];
        spine!.tintRgb = bodyTint;
        setCharacterSpineBodyDissolve(spine!, controls.enabled ? motion.unitDissolve : null);
        const displayedTrack = displayBody(motion, changedMotion, delta);
        if (displayedTrack && displayedTrack !== currentTrack) originalLoops.set(displayedTrack, true);
        updateBodyMask(controls.enabled);
        if (companion && link) link.finished = motion.presentationFinished;
        afterimages.advance(delta, motion.afterimage, controls.enabled);
        if (controls.enabled) bodyEmission?.update(eventEffects?.bodyEmissionFrame);
        writeData("spineAfterimageCount", String(afterimages.count));
        writeData("spineMotionState", motion.stateName);
        writeData("spineEffectPreviewTime", String(previewElapsed));
        writeData("spineMotionSkinId", String(skinId));
        writeData("spineMotionColor", JSON.stringify(unitColor));
        writeData("spineEffectNames", JSON.stringify(scene.liveEffectNames));
      };
      stopBodyOnly?.();
      failedScene.current = null;
      app!.ticker.add(tick, undefined, pixi.UPDATE_PRIORITY.HIGH - (input.visualLinkRole === "companion" ? 1 : 0));
      if (input.visualLinkRole === "companion" && input.visualLinkRef) input.visualLinkRef.current.ready = true;
      setPreparedScene({ data: motionData, state: "ready" });
      setStatus("");
      cleanup = () => {
        if (input.visualLinkRole === "companion" && input.visualLinkRef) input.visualLinkRef.current.ready = false;
        app!.ticker?.remove(tick);
        clearMotionData();
        removeData("spineEffectTextureCount");
        removeData("spineEffectTextureBytes");
        scene.clear(); meshes.dispose();
        eventEffects?.clear(); eventMeshes?.dispose();
        if (!spine!.destroyed) updateBodyMask(false);
        bodyMask?.destroy();
        bodyEmission?.dispose();
        rigLayer?.destroy();
        rearRigLayer?.destroy();
        for (const rig of rigs.values()) rig.dispose();
        spine!.state?.removeListener(eventListener);
        app!.stage?.removeChild(afterimages.layer);
        afterimages.dispose();
        animationData.defaultMix = originalDefaultMix;
        animationData.animationToMixTime = originalMixes;
        app!.stage?.removeChild(layer, background);
        if (!layer.destroyed) layer.destroy();
        beforeRigLayer?.destroy();
        rearEventLayer?.destroy();
        if (!background.destroyed) background.destroy();
        if (!spine!.destroyed && spine!.state) {
          spine!.tintRgb = originalTint;
          setCharacterSpineBodyDissolve(spine!, null);
          const track = spine!.state.getCurrent(0);
          if (track && originalLoops.has(track)) track.loop = originalLoops.get(track)!;
          spine!.autoUpdate = input.visualLinkRole !== "companion";
          spine!.state.timeScale = latest.current.playing ? latest.current.speed : 0;
        }
      };
    })().catch((error: unknown) => {
      if (abort.signal.aborted) return;
      failedScene.current = motionData;
      startBodyOnly();
      console.info("[Character effects]", error);
      setPreparedScene({ data: motionData, state: "error" });
      setStatus("이펙트를 불러오지 못했습니다.");
    });
    return () => { abort.abort(); stopBodyOnly?.(); cleanup?.(); };
  }, [input.unitStrId, input.modelId, input.appRef, input.spineRef, input.visualLinkRef, input.visualLinkRole, input.actorX, data, needsScene, skinId, dataKey, loadImage, normalizeTimelines, sceneAttempt, download]);

  const actorTransform = useMemo(() => data?.spineContract && (data.visualCompanion || input.visualLinkRole === "companion")
    ? characterSpineActorTransform(data) : null, [data, input.visualLinkRole]);
  return { enabled, setEnabled, hitEnabled, setHitEnabled, status, actions: data?.actions ?? [], loading, loadError, preparationState,
    visualCompanion: data?.visualCompanion, actorTransform };
}
