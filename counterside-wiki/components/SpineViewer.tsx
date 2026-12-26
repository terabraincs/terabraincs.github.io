"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import NextImage from "next/image";
import AssetImage from "@/components/AssetImage";
import { getSpineAnimationLabel, getSpineSkinLabel } from "@/lib/spineDisplayNames";
import SpineNameSelect from "./SpineNameSelect";
import SpinePartSettings from "./SpinePartSettings";
import SpineZoomControl from "./SpineZoomControl";
import { createSpinePartLayer, type SpinePartLayer } from "@/lib/spineParts";
import SearchInput, { useSearchMatcher } from "./SearchInput";
import { useCharacterSpineEffects } from "./useCharacterSpineEffects";
import { characterSpineBodyDissolveTexture, createCharacterSpineDissolveBody } from "@/lib/characterSpineEffectRig";
import { useCharacterSpineCompanion } from "./useCharacterSpineCompanion";
import { CharacterSpineVisualLink } from "@/lib/characterSpineVisualLink";
import type { CharacterSkillPlaybackRequest } from "./CharacterSkillPlayback";
import { createSpineSdPlayback, type SpineSdPlaybackRules } from "@/lib/characterSpineSdPlayback";
import { attachSpineSdTicker, spineSdInitialGameOptions } from "@/lib/characterSpineSdClock";
import { loadSpineCardImage, loadSpineEffectImage, loadSpineModelAssets, loadSpinePreviewImage } from "@/lib/characterSpineAssetLoading";
import { createStorySpineAtlas } from "@/lib/storySpineAtlas";
import { pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import { formatBytes } from "@/lib/formatBytes";
import styles from "./SpineViewer.module.css";

type SpineCategory = {
  id: string;
  label: string;
  count: number;
};

export type SpineModel = {
  id: string;
  kind: "spine" | "image";
  category: string;
  categories?: string[];
  name: string;
  displayName?: string;
  bundle: string;
  variant: string;
  relativeDirectory: string;
  jsonUrl: string;
  atlasUrl: string;
  textureUrl: string;
  bytes: {
    json: number;
    atlas: number;
    texture: number;
  };
};

export type SpineBackgroundLayer = {
  model: SpineModel;
  // Original prefab background-to-character transform, in Spine pixels (Y down).
  transform: { a: number; b: number; c: number; d: number; tx: number; ty: number };
  animation?: string;
  skin?: string;
  loop?: boolean;
};

type SpineManifest = {
  version: number;
  spineVersion: string;
  count: number;
  categories: SpineCategory[];
  models: SpineModel[];
};

type RuntimeModules = {
  pixi: typeof import("pixi.js");
  spineBase: typeof import("@pixi-spine/base");
  spineRuntime: typeof import("@pixi-spine/runtime-3.7");
};

type PixiApplication = import("pixi.js").Application;
type PixiBaseTexture = import("pixi.js").BaseTexture;
type SpineDisplay = import("@pixi-spine/runtime-3.7").Spine;
type SpineAtlas = import("@pixi-spine/base").TextureAtlas;
type JsonObject = Record<string, unknown>;
type BodyBounds = { left: number; right: number; top: number; bottom: number };

const MIN_ZOOM = 0.001;
const MAX_ZOOM = 8;
const AUTO_FIT_DELAY_MS = 400;
const employeeAssetCategoryIds = [
  "card",
  "illustration",
  "combat",
  "sd",
] as const;
const operatorAssetCategoryIds = [
  "operator_card",
  "operator_illustration",
] as const;

const backgroundOptions = [
  { id: "grid", label: "격자" },
  { id: "dark", label: "어두운색" },
  { id: "light", label: "밝은색" },
  { id: "green", label: "그린스크린" },
] as const;

type BackgroundId = (typeof backgroundOptions)[number]["id"];

export type SpineInitialState = {
  animation?: string;
  animationLoop?: boolean;
  skin?: string;
  flipX?: boolean;
  flipY?: boolean;
  background?: BackgroundId;
  defaultMix?: number;
  animationMixes?: { from: string; to: string; duration: number }[];
};

function getModelBytes(model: SpineModel) {
  return model.bytes.json + model.bytes.atlas + model.bytes.texture;
}

function getModelDisplayName(model: SpineModel) {
  return model.displayName ?? model.name;
}

function getModelCategoryIds(model: SpineModel) {
  return model.categories?.length ? model.categories : [model.category];
}

function findDefaultAnimation(animationNames: string[]) {
  const priorities = ["IDLE", "ASTAND", "STAND", "LOOP", "INTRO"];

  for (const priority of priorities) {
    const exact = animationNames.find(
      (name) => name.toUpperCase() === priority,
    );

    if (exact) {
      return exact;
    }
  }

  return (
    animationNames.find((name) => /idle|stand|loop/i.test(name)) ??
    animationNames[0] ??
    ""
  );
}

function getSpineBodyBounds(spine: SpineDisplay, runtime: RuntimeModules, animation: string, visibleOnly = false): BodyBounds | null {
  const { Skeleton, AnimationState, AnimationStateData } = runtime.spineRuntime;
  const skeleton = new Skeleton(spine.skeleton.data);
  skeleton.scaleX = spine.skeleton.scaleX;
  skeleton.scaleY = spine.skeleton.scaleY;
  skeleton.setSkin(spine.skeleton.skin);
  skeleton.setSlotsToSetupPose();
  if (animation) {
    const state = new AnimationState(new AnimationStateData(skeleton.data));
    state.setAnimation(0, animation, false);
    state.apply(skeleton);
  }
  skeleton.updateWorldTransform();
  // A ship can have transparent projectiles far above its idle hull.
  // This is only the measuring skeleton. The playback skeleton keeps every slot.
  if (visibleOnly) skeleton.drawOrder = skeleton.drawOrder.filter(slot => slot.color.a > 0);
  // The 3.7 JSON loader leaves sprite offsets zeroed. Pixi renders the
  // sprites at their authored size, so include their actual corners in fit.
  for (const slot of skeleton.drawOrder) {
    const attachment = slot.getAttachment();
    if (attachment instanceof runtime.spineRuntime.RegionAttachment) attachment.updateOffset();
  }
  const offset = new runtime.spineBase.Vector2();
  const size = new runtime.spineBase.Vector2();
  skeleton.getBounds(offset, size, []);
  if (![offset.x, offset.y, size.x, size.y].every(Number.isFinite) || size.x <= 0 || size.y <= 0) return null;
  return { left: offset.x, right: offset.x + size.x, top: offset.y, bottom: offset.y + size.y };
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonObjectValues(value: unknown) {
  return isJsonObject(value) ? Object.values(value) : [];
}

function normalizeTimeline(value: unknown) {
  if (!Array.isArray(value)) {
    return;
  }

  for (const frame of value) {
    if (isJsonObject(frame) && !("time" in frame)) {
      frame.time = 0;
    }
  }
}

function normalizeSpineTimelineTimes(skeletonJson: unknown) {
  if (!isJsonObject(skeletonJson)) {
    return;
  }

  const animations = skeletonJson.animations;

  if (!isJsonObject(animations)) {
    return;
  }

  for (const animationValue of Object.values(animations)) {
    if (!isJsonObject(animationValue)) {
      continue;
    }

    for (const sectionName of ["slots", "bones"] as const) {
      for (const target of jsonObjectValues(animationValue[sectionName])) {
        for (const timeline of jsonObjectValues(target)) {
          normalizeTimeline(timeline);
        }
      }
    }

    for (const sectionName of ["ik", "transform"] as const) {
      for (const timeline of jsonObjectValues(animationValue[sectionName])) {
        normalizeTimeline(timeline);
      }
    }

    for (const constraint of jsonObjectValues(animationValue.paths)) {
      for (const timeline of jsonObjectValues(constraint)) {
        normalizeTimeline(timeline);
      }
    }

    for (const skin of jsonObjectValues(animationValue.deform)) {
      for (const slot of jsonObjectValues(skin)) {
        for (const timeline of jsonObjectValues(slot)) {
          normalizeTimeline(timeline);
        }
      }
    }

    normalizeTimeline(animationValue.drawOrder);
    normalizeTimeline(animationValue.draworder);
    normalizeTimeline(animationValue.events);
  }
}

export default function SpineViewer({
  embeddedModel,
  backgroundLayers,
  modelControls,
  modelSelector,
  characterUnitStrId,
  characterSkinId = 0,
  shipStage,
  fitAnimation,
  costumeSelection,
  initialState,
  sdPlayback,
  actionRequest,
  onActionRequestHandled,
  download,
  compact = false,
  ariaLabel,
  onError,
  onPrepared,
  onPreparationError,
}: {
  embeddedModel?: SpineModel;
  backgroundLayers?: readonly SpineBackgroundLayer[];
  modelControls?: ReactNode;
  modelSelector?: ReactNode;
  characterUnitStrId?: string;
  characterSkinId?: number;
  shipStage?: number;
  fitAnimation?: string;
  costumeSelection?: {
    value: string;
    options: { value: string; label: string; originalName?: string | null; disabled?: boolean }[];
    onChange: (value: string) => void;
  };
  initialState?: SpineInitialState;
  sdPlayback?: SpineSdPlaybackRules;
  actionRequest?: CharacterSkillPlaybackRequest | null;
  onActionRequestHandled?: (revision: number) => void;
  download?: typeof fetch;
  compact?: boolean;
  ariaLabel?: string;
  onError?: () => void;
  onPrepared?: () => void;
  onPreparationError?: (message: string) => void;
} = {}) {
  const isEmbedded = embeddedModel !== undefined;
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const manualViewRef = useRef(false);
  const runtimeRef = useRef<RuntimeModules | null>(null);
  const appRef = useRef<PixiApplication | null>(null);
  const spineRef = useRef<SpineDisplay | null>(null);
  const bodyBoundsRef = useRef<BodyBounds | null>(null);
  const bodyPoseAnimationRef = useRef("");
  const sdPlaybackRef = useRef<ReturnType<typeof createSpineSdPlayback> | null>(null);
  const sdClockCleanupRef = useRef<(() => void) | null>(null);
  const atlasRef = useRef<SpineAtlas | null>(null);
  const baseTextureRef = useRef<PixiBaseTexture | null>(null);
  const dissolveTextureRef = useRef<import("pixi.js").Texture | null>(null);
  const backgroundCleanupRef = useRef<(() => void) | null>(null);
  const backgroundClockSpineRef = useRef<SpineDisplay | null>(null);
  const backgroundEnabledRef = useRef(true);
  const loadSequenceRef = useRef(0);
  const lastActionRequestRef = useRef<CharacterSkillPlaybackRequest | null>(null);
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const speedRef = useRef(1);
  const playingRef = useRef(true);

  const [manifest, setManifest] = useState<SpineManifest | null>(null);
  const [manifestError, setManifestError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState("");
  const [loadedModel, setLoadedModel] = useState<{ id: string; parts?: SpinePartLayer }>();
  const loadedModelId = loadedModel?.id ?? "";
  const [fittedModelId, setFittedModelId] = useState("");
  const [cardImage, setCardImage] = useState<{ modelId: string; url: string }>();
  const [rendererReady, setRendererReady] = useState(false);
  const [loadState, setLoadState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [loadMessage, setLoadMessage] = useState(
    isEmbedded ? "모델을 준비하는 중입니다." : "왼쪽 목록에서 모델을 선택하세요.",
  );
  const [animations, setAnimations] = useState<string[]>([]);
  const [skins, setSkins] = useState<string[]>([]);
  const [selectedAnimation, setSelectedAnimation] = useState("");
  const [repeatAnimation, setRepeatAnimation] = useState(true);
  const [clipFinished, setClipFinished] = useState(false);
  const [selectedAction, setSelectedAction] = useState("");
  const [actionRevision, setActionRevision] = useState(0);
  const [selectedSkin, setSelectedSkin] = useState("");
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [background, setBackground] = useState<BackgroundId>(initialState?.background ?? "grid");
  const [backgroundEnabled, setBackgroundEnabled] = useState(true);
  const [backgroundResult, setBackgroundResult] = useState<"idle" | "loading" | "error" | SpinePartLayer[]>("idle");
  const backgroundLoadState = Array.isArray(backgroundResult) ? "ready" : backgroundResult;
  const loadImage = useCallback((url: string, signal: AbortSignal) => loadSpinePreviewImage(url, signal, download), [download]);
  const visualLinkRef = useRef(new CharacterSpineVisualLink());
  const primaryEffects = useCharacterSpineEffects({ unitStrId: characterUnitStrId,
    skinId: characterSkinId, shipStage, modelBundle: embeddedModel?.bundle,
    modelId: embeddedModel && embeddedModel.id !== loadedModelId ? "" : loadedModelId,
    actionId: selectedAction, actionRevision, appRef, spineRef,
    playing: isPlaying, speed, background, visualLinkRef, visualLinkRole: "primary",
    loadImage, download, normalizeTimelines: normalizeSpineTimelineTimes });
  const companion = useCharacterSpineCompanion({ definition: primaryEffects.visualCompanion,
    primaryTransform: primaryEffects.actorTransform, primaryModelId: loadState === "ready" ? loadedModelId : "",
    skinId: characterSkinId ?? 0, appRef, primaryRef: spineRef, runtimeRef, linkRef: visualLinkRef,
    actionId: selectedAction, actionRevision, playing: isPlaying, speed, enabled: primaryEffects.enabled,
    hitEnabled: primaryEffects.hitEnabled, prepareLinkedEffects: primaryEffects.actions.length > 0,
    background, loadImage, download, normalizeTimelines: normalizeSpineTimelineTimes });
  const effects = { ...primaryEffects, status: primaryEffects.status || companion.status };
  const companionBodyBoundsRef = useRef(companion.bodyBounds);

  const matchesSearch = useSearchMatcher(useDeferredValue(query));

  useEffect(() => {
    if (loadState === "error") {
      onError?.();
    }
  }, [loadState, onError]);

  const selectedModel = useMemo(() => {
    return (
      embeddedModel ??
      manifest?.models.find((model) => model.id === selectedModelId) ?? null
    );
  }, [embeddedModel, manifest, selectedModelId]);

  useEffect(() => {
    if (!onPrepared) return;
    if (loadState === "error") {
      onPreparationError?.(loadMessage);
      return;
    }
    if (!selectedModel || loadState !== "ready" || loadedModelId !== selectedModel.id) return;
    if (primaryEffects.preparationState === "error" || companion.preparationState === "error") {
      onPreparationError?.(effects.status || "전투 동작을 준비하지 못했습니다.");
      return;
    }
    if (backgroundLayers?.length && backgroundLoadState === "error") {
      onPreparationError?.("스탠딩 배경을 준비하지 못했습니다.");
      return;
    }
    const app = appRef.current;
    if (!app || (selectedModel.kind !== "image" && fittedModelId !== loadedModelId)
      || primaryEffects.preparationState !== "ready" || companion.preparationState !== "ready"
      || (backgroundLayers?.length && backgroundLoadState !== "ready")) return;

    app.renderer.once("postrender", onPrepared);
    return () => { app.renderer.off("postrender", onPrepared); };
  }, [onPrepared, onPreparationError, selectedModel, loadState, loadMessage, loadedModelId, fittedModelId,
    primaryEffects.preparationState, companion.preparationState, effects.status, backgroundLayers, backgroundLoadState]);

  const selectedCategorySet = useMemo(
    () => new Set(selectedCategoryIds),
    [selectedCategoryIds],
  );

  const filteredModels = useMemo(() => {
    if (!manifest) {
      return [];
    }

    return manifest.models.filter((model) => {
      if (
        selectedCategorySet.size > 0 &&
        !getModelCategoryIds(model).some((category) =>
          selectedCategorySet.has(category),
        )
      ) {
        return false;
      }

      return matchesSearch([
        model.displayName,
        model.name,
        model.bundle,
        model.variant,
        model.relativeDirectory,
        ...getModelCategoryIds(model),
      ]);
    });
  }, [matchesSearch, manifest, selectedCategorySet]);

  const disposeCurrentModel = useCallback(() => {
    sdClockCleanupRef.current?.();
    sdPlaybackRef.current?.dispose(); sdPlaybackRef.current = null;
    backgroundCleanupRef.current?.();
    const app = appRef.current;
    const spine = spineRef.current;

    if (spine && app) {
      app.stage.removeChild(spine);
      spine.destroy({ children: true });
    }

    spineRef.current = null;
    dissolveTextureRef.current?.destroy(true);
    dissolveTextureRef.current = null;
    bodyBoundsRef.current = null;
    bodyPoseAnimationRef.current = "";

    if (atlasRef.current) {
      atlasRef.current.dispose();
      atlasRef.current = null;
      baseTextureRef.current = null;
    } else if (baseTextureRef.current) {
      baseTextureRef.current.destroy();
      baseTextureRef.current = null;
    }
  }, []);

  const fitModel = useCallback(() => {
    const app = appRef.current;
    const spine = spineRef.current;

    if (!app || !spine) {
      return;
    }

    // The current combat pose can contain Spine attachments for beams and
    // flashes. Fit combat models to their initial body pose.
    let bounds = bodyBoundsRef.current;
    if (!bounds) {
      spine.scale.set(1);
      spine.position.set(0, 0);
      if (sdPlaybackRef.current) sdPlaybackRef.current.refreshMesh();
      else spine.update(0);
      const { x, y, right, bottom } = spine.getLocalBounds();
      bounds = { left: x, top: y, right, bottom };
    }
    const companionBounds = characterUnitStrId ? companionBodyBoundsRef.current : null;
    const left = Math.min(bounds.left, companionBounds?.left ?? bounds.left);
    const right = Math.max(bounds.right, companionBounds?.right ?? bounds.right);
    const top = Math.min(bounds.top, companionBounds?.top ?? bounds.top);
    const bottom = Math.max(bounds.bottom, companionBounds?.bottom ?? bounds.bottom);
    const width = Math.max(right - left, 1);
    const height = Math.max(bottom - top, 1);
    const availableWidth = Math.max(app.screen.width * 0.84, 1);
    const availableHeight = Math.max(app.screen.height * 0.84, 1);
    const nextZoom = Math.min(
      Math.max(Math.min(availableWidth / width, availableHeight / height), MIN_ZOOM),
      MAX_ZOOM,
    );
    const centerX = (left + right) / 2;
    const centerY = (top + bottom) / 2;

    manualViewRef.current = false;
    spine.scale.set(nextZoom);
    spine.position.set(
      app.screen.width / 2 - centerX * nextZoom,
      app.screen.height / 2 - centerY * nextZoom,
    );
    setZoom(nextZoom);
  }, [characterUnitStrId]);

  useEffect(() => {
    companionBodyBoundsRef.current = companion.bodyBounds;
    if ((selectedAction || companion.bodyBounds) && loadState === "ready") fitModel();
  }, [companion.bodyBounds, selectedAction, loadState, fitModel]);

  const zoomAroundPoint = useCallback(
    (nextZoom: number, clientX?: number, clientY?: number) => {
      const spine = spineRef.current;
      const stage = stageRef.current;

      if (!spine || !stage) {
        return;
      }

      manualViewRef.current = true;
      const clampedZoom = Math.min(Math.max(nextZoom, MIN_ZOOM), MAX_ZOOM);
      const rect = stage.getBoundingClientRect();
      const pointX = clientX === undefined ? rect.width / 2 : clientX - rect.left;
      const pointY = clientY === undefined ? rect.height / 2 : clientY - rect.top;
      const currentZoom = spine.scale.x || 1;
      const localX = (pointX - spine.position.x) / currentZoom;
      const localY = (pointY - spine.position.y) / currentZoom;

      spine.scale.set(clampedZoom);
      spine.position.set(
        pointX - localX * clampedZoom,
        pointY - localY * clampedZoom,
      );
      setZoom(clampedZoom);
    },
    [],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    function handleWheel(event: WheelEvent) {
      const spine = spineRef.current;
      if (!spine) return;

      event.preventDefault();
      if (event.deltaY === 0) return;

      const factor = event.deltaY > 0 ? 0.9 : 1.1;
      zoomAroundPoint(spine.scale.x * factor, event.clientX, event.clientY);
    }

    // React's passive wheel listener cannot cancel the page's native scroll.
    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [zoomAroundPoint]);

  const finishInitialFit = useCallback(() => {
    const spine = spineRef.current;

    if (!spine) {
      return;
    }

    fitModel();

    if (playingRef.current && !sdPlaybackRef.current) {
      const track = spine.state.getCurrent(0);
      const animationName = track?.animation.name;

      if (animationName) {
        spine.state.clearTrack(0);
        spine.skeleton.setToSetupPose();
        spine.state.setAnimation(0, animationName, track.loop);
        spine.update(0);
      }
    }

    spine.state.timeScale = sdPlaybackRef.current ? 1 : playingRef.current ? speedRef.current : 0;
    spine.alpha = 1;
  }, [fitModel]);

  useEffect(() => {
    if (!loadedModelId) {
      return;
    }

    let fitFrame = 0;
    const fitTimer = window.setTimeout(() => {
      fitFrame = requestAnimationFrame(() => {
        finishInitialFit();
        setFittedModelId(loadedModelId);
      });
    }, AUTO_FIT_DELAY_MS);

    return () => {
      window.clearTimeout(fitTimer);
      cancelAnimationFrame(fitFrame);
    };
  }, [finishInitialFit, loadedModelId, initialState]);

  useEffect(() => {
    if (isEmbedded) {
      return;
    }

    const controller = new AbortController();

    const manifestPath = "/spine/manifest.json";
    void fetch(process.env.NEXT_PUBLIC_SPINE_EFFECTS_LOCAL === "1" ? manifestPath : pagesRuntimeAssetUrl(manifestPath), {
      cache:
        process.env.NODE_ENV === "development" ? "no-store" : "force-cache",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`manifest 요청 실패: HTTP ${response.status}`);
        }

        return response.json() as Promise<SpineManifest>;
      })
      .then((data) => {
        setManifest(data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        setManifestError(
          error instanceof Error ? error.message : "manifest를 읽지 못했습니다.",
        );
      });

    return () => controller.abort();
  }, [isEmbedded]);

  useEffect(() => {
    const canvasHost = canvasHostRef.current;

    if (!canvasHost) {
      return;
    }

    let cancelled = false;
    let createdApp: PixiApplication | null = null;

    void Promise.all([
      import("pixi.js"),
      import("@pixi-spine/base"),
      import("@pixi-spine/runtime-3.7"),
    ])
      .then(([pixi, spineBase, spineRuntime]) => {
        if (cancelled) {
          return;
        }

        runtimeRef.current = { pixi, spineBase, spineRuntime };
        pixi.BaseTexture.defaultOptions.mipmap = pixi.MIPMAP_MODES.ON;

        const app = new pixi.Application({
          resizeTo: canvasHost,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          // Keep thin Spine edges smooth on 1x displays and when zooming.
          // The CSS size stays unchanged; only the backing buffer uses 2x.
          resolution: 2,
        });
        if (app.renderer instanceof pixi.Renderer) {
          // Large native FX use different atlas pages as the motion advances.
          // Release old GPU copies promptly; source images and resolution stay
          // intact, so Pixi can upload a page again when the motion repeats.
          app.renderer.textureGC.maxIdle = 60;
          app.renderer.textureGC.checkCountMax = 15;
        }

        createdApp = app;
        appRef.current = app;
        canvasHost.replaceChildren(app.view as HTMLCanvasElement);
        setRendererReady(true);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        runtimeRef.current = null;
        appRef.current = null;
        createdApp?.destroy(true, { children: true });
        createdApp = null;
        setLoadState("error");
        setLoadMessage(
          "모델 표시 기능을 시작하지 못했습니다. 페이지를 새로고침하거나 브라우저의 하드웨어 가속(WebGL) 설정을 확인해 주세요.",
        );
      });

    return () => {
      cancelled = true;
      loadSequenceRef.current += 1;
      disposeCurrentModel();
      setRendererReady(false);
      runtimeRef.current = null;
      appRef.current = null;
      createdApp?.destroy(true, { children: true });
    };
  }, [disposeCurrentModel]);

  useEffect(() => {
    const app = appRef.current;

    if (!app || !rendererReady) {
      return;
    }

    const renderer = app.renderer;
    let { width, height } = app.screen;
    const handleResize = () => {
      const spine = spineRef.current;
      if (spine && manualViewRef.current) {
        // Keep the user's point of interest centred when the panel opens.
        spine.x += (app.screen.width - width) / 2;
        spine.y += (app.screen.height - height) / 2;
      } else if (spine) {
        fitModel();
      }
      ({ width, height } = app.screen);
    };

    renderer.on("resize", handleResize);
    // Pixi's resizeTo listens for window resizes only. The panel can resize
    // the canvas independently, including inside the fullscreen frame.
    const host = canvasHostRef.current;
    const observer = new ResizeObserver(() => {
      if (host?.clientWidth && host.clientHeight &&
          (host.clientWidth !== app.screen.width || host.clientHeight !== app.screen.height)) app.resize();
    });
    if (host) observer.observe(host);

    return () => {
      observer.disconnect();
      renderer.off("resize", handleResize);
    };
  }, [fitModel, rendererReady]);

  useEffect(() => {
    if (!selectedModel || !rendererReady) {
      return;
    }

    const runtime = runtimeRef.current;
    const app = appRef.current;

    if (!runtime || !app) {
      return;
    }

    const controller = new AbortController();
    let cardObjectUrl: string | undefined;
    const sequence = loadSequenceRef.current + 1;
    loadSequenceRef.current = sequence;
    disposeCurrentModel();
    setLoadedModel(undefined);
    setFittedModelId("");
    setCardImage(undefined);
    setAnimations([]);
    setSkins([]);
    setSelectedAnimation("");
    setSelectedAction("");
    setClipFinished(false);
    setSelectedSkin("");
    setLoadState("loading");
    const modelDisplayName = isEmbedded
      ? selectedModel.displayName ?? "모델"
      : getModelDisplayName(selectedModel);

    setLoadMessage(download ? `${modelDisplayName} 표시를 준비하는 중입니다.` : `${modelDisplayName} 데이터를 불러오는 중입니다.`);

    void (async () => {
      let localBaseTexture: PixiBaseTexture | null = null;
      let localAtlas: SpineAtlas | null = null;
      let localDissolveTexture: import("pixi.js").Texture | undefined;

      try {
        if (selectedModel.kind === "image") {
          const { image, url, objectUrl } = await loadSpineCardImage(selectedModel.textureUrl, controller.signal, download);
          cardObjectUrl = objectUrl;

          if (
            controller.signal.aborted ||
            sequence !== loadSequenceRef.current
          ) {
            return;
          }

          setZoom(1);
          setCardImage({ modelId: selectedModel.id, url });
          setLoadedModel({ id: selectedModel.id });
          setLoadState("ready");
          setLoadMessage(
            isEmbedded
              ? `${modelDisplayName} 미리보기`
              : `${modelDisplayName} · PNG ${image.naturalWidth} × ${image.naturalHeight}`,
          );
          return;
        }

        const dissolveUrl = characterSpineBodyDissolveTexture(characterUnitStrId, selectedModel.jsonUrl);
        const [{ jsonText, atlasText, image }, dissolveImage] = await Promise.all([
          loadSpineModelAssets(selectedModel, controller.signal, download),
          dissolveUrl ? loadSpineEffectImage(dissolveUrl, controller.signal, download).catch(() => null) : null,
        ]);

        if (controller.signal.aborted || sequence !== loadSequenceRef.current) {
          return;
        }

        localBaseTexture = new runtime.pixi.BaseTexture(image, {
          scaleMode: runtime.pixi.SCALE_MODES.LINEAR,
          mipmap: runtime.pixi.MIPMAP_MODES.ON,
          alphaMode: runtime.pixi.ALPHA_MODES.PMA,
        });

        localAtlas = await createStorySpineAtlas(runtime.pixi, runtime.spineBase, atlasText, localBaseTexture);

        const attachmentLoader = new runtime.spineRuntime.AtlasAttachmentLoader(
          localAtlas,
        );
        const parser = new runtime.spineRuntime.SkeletonJson(attachmentLoader);
        parser.scale = 1;
        const skeletonJson: unknown = JSON.parse(jsonText);
        normalizeSpineTimelineTimes(skeletonJson);
        const skeletonData = parser.readSkeletonData(skeletonJson);
        const dissolve = dissolveImage && createCharacterSpineDissolveBody(runtime.pixi, runtime.spineRuntime.Spine,
          runtime.spineBase.SpineSprite, skeletonData, dissolveImage);
        const spine = dissolve ? dissolve.body : new runtime.spineRuntime.Spine(skeletonData);
        if (dissolve) localDissolveTexture = dissolve.noise;
        const animationNames = skeletonData.animations.map(
          (animation) => animation.name,
        );
        const skinNames = skeletonData.skins.map((skin) => skin.name);
        const defaultAnimation = initialState?.animation === ""
          ? ""
          : initialState?.animation && animationNames.includes(initialState.animation)
            ? initialState.animation
            : findDefaultAnimation(animationNames);
        const defaultSkin = initialState?.skin && skinNames.includes(initialState.skin)
          ? initialState.skin
          : skinNames.includes("default") ? "default" : skinNames[0] ?? "";

        if (controller.signal.aborted || sequence !== loadSequenceRef.current) {
          spine.destroy({ children: true });
          localAtlas.dispose();
          return;
        }

        spine.stateData.defaultMix = initialState?.defaultMix ?? 0.15;
        for (const mix of initialState?.animationMixes ?? []) {
          spine.stateData.setMix(mix.from, mix.to, mix.duration);
        }
        spine.autoUpdate = !sdPlayback;
        spine.state.timeScale = 1;
        spine.alpha = 0;
        spine.skeleton.scaleX = initialState?.flipX ? -1 : 1;
        spine.skeleton.scaleY = initialState?.flipY ? -1 : 1;

        if (defaultSkin) {
          spine.skeleton.setSkinByName(defaultSkin);
          spine.skeleton.setSlotsToSetupPose();
        }

        if (sdPlayback) {
          const sourceDefault = sdPlayback.animations[String(sdPlayback.defaultAnimationEnum)]?.animation;
          if (sourceDefault !== defaultAnimation || !animationNames.includes(sourceDefault))
            throw new Error("Original SD default animation differs from the selected model");
          sdPlaybackRef.current = createSpineSdPlayback(spine, sdPlayback, {
            onStart: entry => setSelectedAnimation(entry.animation.name),
          });
          sdPlaybackRef.current.initialize();
        } else if (defaultAnimation) {
          if (initialState?.animationLoop === false) {
            setIsPlaying(true);
            spine.state.addListener({
              complete(entry) {
                if (!entry.loop && spine === spineRef.current && spine.alpha && entry === spine.state.getCurrent(0)) {
                  setClipFinished(true);
                }
              },
            });
          }
          spine.state.setAnimation(0, defaultAnimation, initialState?.animationLoop ?? true);
        }

        if (characterUnitStrId || fitAnimation) {
          bodyPoseAnimationRef.current = fitAnimation ?? defaultAnimation;
          bodyBoundsRef.current = getSpineBodyBounds(spine, runtime, bodyPoseAnimationRef.current, Boolean(fitAnimation));
        }

        app.stage.addChild(spine);
        spineRef.current = spine;
        atlasRef.current = localAtlas;
        baseTextureRef.current = localBaseTexture;
        dissolveTextureRef.current = localDissolveTexture ?? null;
        setAnimations(animationNames);
        setSkins(skinNames);
        setSelectedAnimation(defaultAnimation);
        setRepeatAnimation(initialState?.animationLoop ?? true);
        setSelectedSkin(defaultSkin);
        setLoadedModel({ id: selectedModel.id, parts: createSpinePartLayer(spine, selectedModel.id) });
        setLoadState("ready");
        setLoadMessage(
          `${modelDisplayName} · 애니메이션 ${animationNames.length}개 · 스킨 ${skinNames.length}개`,
        );
      } catch (error) {
        localDissolveTexture?.destroy(true);
        if (controller.signal.aborted || sequence !== loadSequenceRef.current) {
          localAtlas?.dispose();
          if (!localAtlas) {
            localBaseTexture?.destroy();
          }
          return;
        }

        localAtlas?.dispose();
        if (!localAtlas) {
          localBaseTexture?.destroy();
        }
        setLoadState("error");
        setLoadMessage(
          !isEmbedded && error instanceof Error
            ? error.message
            : "모델을 불러오지 못했습니다. 페이지를 새로고침해 주세요.",
        );
      }
    })();

    return () => {
      controller.abort();
      if (cardObjectUrl) URL.revokeObjectURL(cardObjectUrl);
    };
  }, [characterUnitStrId, disposeCurrentModel, download, fitAnimation, fitModel, initialState, isEmbedded, rendererReady, selectedModel, sdPlayback]);

  useEffect(() => {
    const app = appRef.current, spine = spineRef.current;
    const playback = sdPlaybackRef.current, runtime = runtimeRef.current;
    if (!sdPlayback || !app || !spine || !playback || !runtime
      || loadState !== "ready" || loadedModelId !== selectedModel?.id) return;
    // Start a fresh viewer from the source Init values. Saved game preferences
    // are not available here. User speed is SkeletonGraphic.timeScale; the
    // AnimationState scale remains independent, as in the original component.
    const binding = attachSpineSdTicker(spine, playback, app.ticker,
      () => ({ playing: playingRef.current, speed: speedRef.current }),
      runtime.pixi.UPDATE_PRIORITY.HIGH, spineSdInitialGameOptions);
    const cleanup = () => {
      binding.dispose();
      if (sdClockCleanupRef.current === cleanup) sdClockCleanupRef.current = null;
    };
    sdClockCleanupRef.current = cleanup;
    return cleanup;
  }, [sdPlayback, loadState, loadedModelId, selectedModel?.id]);

  useEffect(() => {
    backgroundEnabledRef.current = backgroundEnabled;
  }, [backgroundEnabled]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    const app = appRef.current;
    const primary = spineRef.current;
    if (!backgroundLayers?.length || loadState !== "ready"
      || loadedModelId !== selectedModel?.id || !runtime || !app || !primary) {
      setBackgroundResult("idle");
      return;
    }

    const controller = new AbortController();
    const layerRoot = new runtime.pixi.Container();
    const resources: { spine: SpineDisplay; atlas: SpineAtlas; initialized: boolean }[] = [];
    const previousAutoUpdate = primary.autoUpdate;
    primary.autoUpdate = false;
    backgroundClockSpineRef.current = primary;
    let disposed = false;
    setBackgroundResult("loading");
    layerRoot.visible = false;
    app.stage.addChildAt(layerRoot, app.stage.getChildIndex(primary));

    function syncBackground(deltaFrames?: number) {
      if (disposed || primary!.destroyed || spineRef.current !== primary) return;
      // Use one uncapped clock for both skeletons. Mixing Spine's Date.now()
      // clock with Pixi's capped deltaMS would drift after a frame hitch/tab hide.
      const deltaSeconds = deltaFrames === undefined ? 0 : Math.max(0, app!.ticker.elapsedMS) / 1000;
      primary!.state.timeScale = playingRef.current ? speedRef.current : 0;
      primary!.update(deltaSeconds);
      primary!.transform.updateLocalTransform();
      layerRoot.transform.setFromMatrix(primary!.localTransform);
      layerRoot.alpha = primary!.alpha;
      layerRoot.visible = backgroundEnabledRef.current && primary!.alpha > 0;
      for (const resource of resources) {
        let initializedNow = false;
        if (!resource.initialized && primary!.alpha > 0) {
          // Both SkeletonGraphics begin together in the original prefab. A
          // slower background download must not restart its clip at zero.
          const track = resource.spine.state.getCurrent(0);
          if (track) track.trackTime = primary!.state.getCurrent(0)?.trackTime ?? 0;
          resource.initialized = true;
          initializedNow = true;
        }
        resource.spine.state.timeScale = primary!.alpha > 0 && playingRef.current ? speedRef.current : 0;
        // Advance hidden layers as well, so toggling visibility does not reset
        // or offset their animation relative to the illustration.
        resource.spine.update(initializedNow ? 0 : deltaSeconds);
      }
    }

    app.ticker.add(syncBackground, undefined, runtime.pixi.UPDATE_PRIORITY.HIGH);

    function cleanup() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      app!.ticker.remove(syncBackground);
      if (backgroundClockSpineRef.current === primary) {
        backgroundClockSpineRef.current = null;
        if (!primary!.destroyed && spineRef.current === primary) {
          // Spine resets its private wall clock when visibility is restored.
          // This synchronous reset prevents replaying time advanced manually.
          const visible = primary!.visible;
          primary!.visible = false;
          primary!.visible = visible;
          primary!.autoUpdate = previousAutoUpdate;
        }
      }
      layerRoot.removeFromParent();
      layerRoot.destroy({ children: true });
      for (const resource of resources) resource.atlas.dispose();
      if (backgroundCleanupRef.current === cleanup) backgroundCleanupRef.current = null;
    }
    backgroundCleanupRef.current = cleanup;

    async function loadLayer(layer: SpineBackgroundLayer) {
      let baseTexture: PixiBaseTexture | null = null;
      let atlas: SpineAtlas | null = null;
      let spine: SpineDisplay | null = null;
      let transferred = false;
      try {
        const { jsonText, atlasText, image } = await loadSpineModelAssets(layer.model, controller.signal, download);
        if (controller.signal.aborted) return;
        const skeletonJson: unknown = JSON.parse(jsonText);
        baseTexture = new runtime!.pixi.BaseTexture(image, {
          scaleMode: runtime!.pixi.SCALE_MODES.LINEAR,
          mipmap: runtime!.pixi.MIPMAP_MODES.ON,
          alphaMode: runtime!.pixi.ALPHA_MODES.PMA,
        });
        atlas = await createStorySpineAtlas(runtime!.pixi, runtime!.spineBase, atlasText, baseTexture);
        if (controller.signal.aborted) return;
        normalizeSpineTimelineTimes(skeletonJson);
        const parser = new runtime!.spineRuntime.SkeletonJson(new runtime!.spineRuntime.AtlasAttachmentLoader(atlas));
        parser.scale = 1;
        spine = new runtime!.spineRuntime.Spine(parser.readSkeletonData(skeletonJson));
        if (layer.skin) spine.skeleton.setSkinByName(layer.skin);
        spine.skeleton.setSlotsToSetupPose();
        if (layer.animation) spine.state.setAnimation(0, layer.animation, layer.loop ?? true);
        spine.state.timeScale = 0;
        spine.autoUpdate = false;
        const transform = layer.transform;
        spine.transform.setFromMatrix(new runtime!.pixi.Matrix(
          transform.a, transform.b, transform.c, transform.d, transform.tx, transform.ty,
        ));
        spine.update(0);
        layerRoot.addChild(spine);
        resources.push({ spine, atlas, initialized: false });
        transferred = true;
      } finally {
        if (!transferred) {
          spine?.destroy({ children: true });
          if (atlas) atlas.dispose();
          else baseTexture?.destroy();
        }
      }
    }

    // Preserve the original prefab sibling order even when downloads finish
    // in a different order. Backgrounds stay outside foreground fit bounds.
    void (async () => {
      for (const layer of backgroundLayers) {
        await loadLayer(layer);
        if (controller.signal.aborted) return;
      }
      syncBackground();
      setBackgroundResult(resources.map(({ spine }, index) => createSpinePartLayer(
        spine, backgroundLayers[index].model.id, resources.length === 1 ? "배경" : "배경 " + (index + 1),
      )));
    })().catch((error: unknown) => {
      if (controller.signal.aborted) return;
      console.info("[Standing background]", error);
      cleanup();
      setBackgroundResult("error");
    });

    return cleanup;
  }, [backgroundLayers, download, loadState, loadedModelId, selectedModel?.id]);

  useEffect(() => {
    speedRef.current = speed;
    playingRef.current = isPlaying;

    if (spineRef.current) {
      spineRef.current.state.timeScale = sdPlaybackRef.current ? 1 : isPlaying ? speed : 0;
    }
  }, [isPlaying, speed]);

  function cancelPendingActionRequest() {
    if (!actionRequest) return;
    lastActionRequestRef.current = actionRequest;
    onActionRequestHandled?.(actionRequest.revision);
  }

  function changeAnimation(animationName: string, repeat = repeatAnimation) {
    cancelPendingActionRequest();
    setClipFinished(false);
    setSelectedAction("");
    setSelectedAnimation(animationName);

    if (spineRef.current && animationName) {
      // A battle action can still be loading and have no cleanup callback yet.
      spineRef.current.autoUpdate = !sdPlaybackRef.current && backgroundClockSpineRef.current !== spineRef.current;
      spineRef.current.state.timeScale = sdPlaybackRef.current ? 1 : speed;
      if (sdPlaybackRef.current) sdPlaybackRef.current.playString(animationName, repeat);
      else spineRef.current.state.setAnimation(0, animationName, repeat);
      setIsPlaying(true);
    }
  }

  const changeAction = useCallback((actionId: string) => {
    if (spineRef.current) {
      spineRef.current.state.clearTracks();
      spineRef.current.autoUpdate = false;
    }
    setSelectedAnimation("");
    setSelectedAction(actionId);
    setActionRevision(revision => revision + 1);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (!actionRequest || actionRequest.actionId !== "cutin" || actionRequest === lastActionRequestRef.current
      || !initialState?.animation || !spineRef.current || !loadedModelId
      || fittedModelId !== loadedModelId || loadState !== "ready") return;
    lastActionRequestRef.current = actionRequest;
    spineRef.current.state.setAnimation(0, initialState.animation, initialState.animationLoop ?? true);
    setSelectedAnimation(initialState.animation);
    setClipFinished(false);
    setIsPlaying(true);
    onActionRequestHandled?.(actionRequest.revision);
  }, [actionRequest, initialState, fittedModelId, loadedModelId, loadState, onActionRequestHandled]);

  useEffect(() => {
    if (shipStage === undefined || !selectedAction || !effects.actions.length
      || effects.actions.some(action => action.id === selectedAction)) return;
    // An upgrade may replace the selected skill with another source state.
    // Drop the stale action without re-downloading the model.
    const idle = initialState?.animation;
    if (!spineRef.current || !idle) return;
    spineRef.current.autoUpdate = true;
    spineRef.current.state.setAnimation(0, idle, true);
    setSelectedAnimation(idle);
    setSelectedAction("");
  }, [shipStage, selectedAction, effects.actions, initialState]);

  useEffect(() => {
    if (!actionRequest || actionRequest === lastActionRequestRef.current
      || !characterUnitStrId || loadState !== "ready"
      || (actionRequest.unitStrId && actionRequest.unitStrId !== characterUnitStrId)
      || !loadedModelId || loadedModelId !== embeddedModel?.id
      || !effects.actions.some(action => action.id === actionRequest.actionId)) return;
    let frame = 0;
    const playWhenFitted = () => {
      if (lastActionRequestRef.current === actionRequest) return;
      const spine = spineRef.current;
      // Initial auto-fit resets the default track. Start the requested action
      // after that work, including a cold load or a switch from SD/cut-in.
      if (!spine || spine.alpha === 0) {
        frame = requestAnimationFrame(playWhenFitted);
        return;
      }
      lastActionRequestRef.current = actionRequest;
      changeAction(actionRequest.actionId);
      onActionRequestHandled?.(actionRequest.revision);
    };
    playWhenFitted();
    return () => cancelAnimationFrame(frame);
  }, [actionRequest, characterUnitStrId, loadState, loadedModelId, embeddedModel?.id,
    effects.actions, changeAction, onActionRequestHandled]);

  function changeSkin(skinName: string) {
    setSelectedSkin(skinName);

    if (spineRef.current && skinName) {
      spineRef.current.skeleton.setSkinByName(skinName);
      spineRef.current.skeleton.setSlotsToSetupPose();
      setLoadedModel({ id: loadedModelId, parts: createSpinePartLayer(spineRef.current, loadedModelId) });
      if (sdPlaybackRef.current) {
        spineRef.current.state.apply(spineRef.current.skeleton);
        sdPlaybackRef.current.refreshMesh();
      } else if ((characterUnitStrId || fitAnimation) && runtimeRef.current) {
        bodyBoundsRef.current = getSpineBodyBounds(spineRef.current, runtimeRef.current, bodyPoseAnimationRef.current, Boolean(fitAnimation));
      }
    }
  }

  function changeSkinSelection(value: string) {
    if (costumeSelection && value.startsWith("costume:")) {
      const costume = value.slice("costume:".length);
      if (costume === costumeSelection.value) {
        changeSkin(baseSkeletonSkin);
      } else {
        costumeSelection.onChange(costume);
      }
      return;
    }
    changeSkin(costumeSelection ? value.slice("skeleton:".length) : value);
  }

  function showSetupPose() {
    cancelPendingActionRequest();
    setClipFinished(false);
    setSelectedAnimation("");
    setSelectedAction("");
    const spine = spineRef.current;

    if (!spine) {
      return;
    }

    spine.state.clearTracks();
    spine.skeleton.setToSetupPose();
    spine.skeleton.updateWorldTransform();
    sdPlaybackRef.current?.refreshMesh();
    setIsPlaying(false);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!spineRef.current) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const spine = spineRef.current;

    if (!spine || !dragRef.current.active) {
      return;
    }

    const deltaX = event.clientX - dragRef.current.x;
    const deltaY = event.clientY - dragRef.current.y;
    manualViewRef.current = true;
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
    spine.position.set(spine.position.x + deltaX, spine.position.y + deltaY);
  }

  function stopDragging() {
    dragRef.current.active = false;
  }

  async function toggleFullscreen() {
    const stage = stageFrameRef.current;

    if (!stage) {
      return;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    await stage.requestFullscreen();
  }

  // A completed cut-in can be replayed, but it should not leave the next
  // standing pose paused. Only the pause button changes that preference.
  const playingClip = isPlaying && !clipFinished;
  const controlsDisabled =
    loadState !== "ready" || selectedModel?.kind === "image";
  const baseSkeletonSkin = initialState?.skin && skins.includes(initialState.skin)
    ? initialState.skin : skins.includes("default") ? "default" : skins[0] ?? "";
  const skinOptions = costumeSelection ? [
    ...costumeSelection.options.map((option) => ({ ...option, value: `costume:${option.value}` })),
    ...skins.filter((skin) => skin !== baseSkeletonSkin).map((skin) => ({
      value: `skeleton:${skin}`, label: getSpineSkinLabel(skin), originalName: skin,
    })),
  ] : skins.map((skin) => ({ value: skin, label: getSpineSkinLabel(skin) }));
  const skinValue = costumeSelection
    ? selectedSkin && selectedSkin !== baseSkeletonSkin
      ? `skeleton:${selectedSkin}` : `costume:${costumeSelection.value}`
    : selectedSkin;
  const selectedCategories =
    manifest?.categories.filter((item) => selectedCategorySet.has(item.id)) ??
    [];
  const selectedCategoryCount =
    selectedCategorySet.size === 0
      ? (manifest?.count ?? 0)
      : (manifest?.models.filter((model) =>
          getModelCategoryIds(model).some((category) =>
            selectedCategorySet.has(category),
          ),
        ).length ?? 0);
  const activeFilterLabel =
    selectedCategories.length === 0
      ? `전체 ${manifest?.count.toLocaleString("ko-KR") ?? 0}`
      : selectedCategories.length === 1
        ? `${selectedCategories[0].label} ${selectedCategoryCount.toLocaleString("ko-KR")}`
        : `${selectedCategories[0].label} 외 ${selectedCategories.length - 1}개 ${selectedCategoryCount.toLocaleString("ko-KR")}`;
  const selectedCategoryLabel = selectedModel
    ? getModelCategoryIds(selectedModel)
        .map(
          (category) =>
            manifest?.categories.find((item) => item.id === category)?.label ??
            category,
        )
        .join(" · ")
    : undefined;
  const employeeAssetCategories =
    manifest?.categories.filter((item) =>
      employeeAssetCategoryIds.includes(
        item.id as (typeof employeeAssetCategoryIds)[number],
      ),
    ) ?? [];
  const operatorAssetCategories =
    manifest?.categories.filter((item) =>
      operatorAssetCategoryIds.includes(
        item.id as (typeof operatorAssetCategoryIds)[number],
      ),
    ) ?? [];
  const otherCategories =
    manifest?.categories.filter(
      (item) =>
        !employeeAssetCategoryIds.includes(
          item.id as (typeof employeeAssetCategoryIds)[number],
        ) &&
        !operatorAssetCategoryIds.includes(
          item.id as (typeof operatorAssetCategoryIds)[number],
        ),
    ) ?? [];

  function toggleCategory(nextCategory: string) {
    setSelectedCategoryIds((current) =>
      current.includes(nextCategory)
        ? current.filter((item) => item !== nextCategory)
        : [...current, nextCategory],
    );
  }

  function resetCategories() {
    setSelectedCategoryIds([]);
  }

  return (
    <div
      className={`${styles.viewerLayout}${isEmbedded ? ` ${styles.embeddedLayout}` : ""}${compact ? ` ${styles.compactLayout}` : ""}`}
      data-spine-embedded={isEmbedded ? "true" : undefined}
      data-spine-model-id={loadedModelId || undefined}
      data-spine-load-state={loadState}
      data-spine-animation={selectedAnimation || undefined}
      data-spine-action={selectedAction || undefined}
      data-spine-action-revision={actionRevision}
      data-spine-skin={selectedSkin || undefined}
      data-spine-flip-x={initialState?.flipX ?? false}
      data-spine-flip-y={initialState?.flipY ?? false}
      data-spine-background-enabled={backgroundLayers?.length ? backgroundEnabled : undefined}
      data-spine-background-state={backgroundLayers?.length ? backgroundLoadState : undefined}
      data-spine-background-models={backgroundLayers?.map(layer => layer.model.id).join(",") || undefined}
    >
      {!isEmbedded ? (
      <aside className={styles.browserPanel} aria-label="게임 자산 목록">
        <div className={styles.browserHeader}>
          <div>
            <strong>{manifest?.count.toLocaleString("ko-KR") ?? "-"}</strong>
            <span>ASSETS</span>
          </div>
          <small>Spine {manifest?.spineVersion ?? "3.7"} · PNG</small>
        </div>

        <label className={styles.searchBox}>
          <span>자산 검색</span>
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            ariaLabel="자산 검색"
            placeholder="파일명 또는 폴더명"
            testId="spine-search"
          />
        </label>

        <div className={styles.filterSection}>
          <button
            type="button"
            className={styles.filterToggle}
            data-open={filtersOpen}
            aria-haspopup="dialog"
            onClick={() => setFiltersOpen(true)}
          >
            <span className={styles.filterToggleLabel}>필터</span>
            <span className={styles.filterToggleSelection}>
              {activeFilterLabel}
            </span>
          </button>

          {filtersOpen ? (
            <div
              className={styles.filterModalBackdrop}
              role="dialog"
              aria-modal="true"
              aria-labelledby="spine-filter-title"
            >
              <div className={styles.filterDialog}>
                <div className={styles.filterDialogHeader}>
                  <h2 id="spine-filter-title">필터</h2>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                  >
                    닫기
                  </button>
                </div>

                <div className={styles.filterDialogBody}>
                  <p className={styles.filterHint}>
                    여러 분류를 함께 선택할 수 있습니다.
                  </p>
                  <button
                    type="button"
                    className={styles.allCategoryButton}
                    data-active={selectedCategoryIds.length === 0}
                    aria-pressed={selectedCategoryIds.length === 0}
                    onClick={resetCategories}
                  >
                    전체 자산 <span>{manifest?.count ?? 0}</span>
                  </button>

                  <section className={styles.filterGroup}>
                    <h3>
                      <span />
                      사원 자산
                    </h3>
                    <div className={styles.categoryList} aria-label="사원 자산 분류">
                      {employeeAssetCategories.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          data-active={selectedCategorySet.has(item.id)}
                          aria-pressed={selectedCategorySet.has(item.id)}
                          onClick={() => toggleCategory(item.id)}
                        >
                          {item.label} <span>{item.count}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className={styles.filterGroup}>
                    <h3>
                      <span />
                      오퍼레이터 자산
                    </h3>
                    <div
                      className={styles.categoryList}
                      aria-label="오퍼레이터 자산 분류"
                    >
                      {operatorAssetCategories.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          data-active={selectedCategorySet.has(item.id)}
                          aria-pressed={selectedCategorySet.has(item.id)}
                          onClick={() => toggleCategory(item.id)}
                        >
                          {item.label} <span>{item.count}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {otherCategories.length > 0 ? (
                    <section className={styles.filterGroup}>
                      <h3>
                        <span />
                        기타 자산
                      </h3>
                      <div className={styles.categoryList} aria-label="기타 자산 분류">
                        {otherCategories.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            data-active={selectedCategorySet.has(item.id)}
                            aria-pressed={selectedCategorySet.has(item.id)}
                            onClick={() => toggleCategory(item.id)}
                          >
                            {item.label} <span>{item.count}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>

                <div className={styles.filterDialogFooter}>
                  <button type="button" onClick={resetCategories}>
                    초기화
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                  >
                    확인
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className={styles.resultSummary}>
          <span>검색 결과</span>
          <strong>{filteredModels.length.toLocaleString("ko-KR")}개</strong>
        </div>

        <div className={styles.modelList}>
          {manifestError ? (
            <p className={styles.listMessage}>{manifestError}</p>
          ) : null}
          {!manifest && !manifestError ? (
            <p className={styles.listMessage}>자산 목록을 읽는 중입니다.</p>
          ) : null}
          {manifest && filteredModels.length === 0 ? (
            <p className={styles.listMessage}>검색 결과가 없습니다.</p>
          ) : null}
          {filteredModels.map((model) => (
            <button
              key={model.id}
              type="button"
              className={styles.modelButton}
              data-active={selectedModelId === model.id}
              onClick={() => setSelectedModelId(model.id)}
              data-testid="spine-model-item"
            >
              <span className={styles.modelType}>
                {getModelCategoryIds(model)
                  .map(
                    (category) =>
                      manifest?.categories.find((item) => item.id === category)
                        ?.label ?? category,
                  )
                  .join(" · ")}
              </span>
              <strong>{getModelDisplayName(model)}</strong>
              <small>{model.relativeDirectory}</small>
              <span className={styles.modelSize}>
                {formatBytes(getModelBytes(model))}
              </span>
            </button>
          ))}
        </div>
      </aside>
      ) : null}

      <section
        className={styles.viewerPanel}
        aria-label={ariaLabel ?? (isEmbedded ? "사원 모델 미리보기 화면" : "게임 자산 미리보기 화면")}
      >
        <div className={styles.stageToolbar}>
          {modelControls && (
            <div className={styles.modelSelection} role="group" aria-label="스파인 종류">
              {modelControls}
            </div>
          )}
          {!isEmbedded && <span className={styles.modelCategory}>{selectedCategoryLabel ?? "MODEL PREVIEW"}</span>}
          <div className={styles.toolbarButtons}>
            {characterUnitStrId ? (
              <div className={styles.toolbarGroup} role="group" aria-label="이펙트">
                <button type="button" aria-pressed={effects.enabled}
                  data-active={effects.enabled} data-testid="spine-effects-toggle"
                  disabled={controlsDisabled || !selectedAction} onClick={() => effects.setEnabled(!effects.enabled)}>
                  스킬 이펙트 {effects.enabled ? "ON" : "OFF"}
                </button>
                <button type="button" aria-pressed={effects.hitEnabled}
                  data-active={effects.hitEnabled} data-testid="spine-hit-effects-toggle"
                  disabled={controlsDisabled || !selectedAction} onClick={() => effects.setHitEnabled(!effects.hitEnabled)}>
                  피격 이펙트 {effects.hitEnabled ? "ON" : "OFF"}
                </button>
              </div>
            ) : null}
            {backgroundLayers?.length ? (
              <button type="button" aria-pressed={backgroundEnabled}
                data-active={backgroundEnabled} data-testid="spine-background-toggle"
                disabled={controlsDisabled || backgroundLoadState !== "ready"}
                onClick={() => setBackgroundEnabled(!backgroundEnabled)}>
                배경 {backgroundEnabled ? "ON" : "OFF"}
              </button>
            ) : null}
            <div className={`${styles.toolbarGroup} ${styles.zoomGroup}`} role="group" aria-label="확대 배율">
              <button type="button" disabled={controlsDisabled}
                onClick={() => zoomAroundPoint(zoom / 1.15)} aria-label="축소">
                −
              </button>
              <SpineZoomControl
                key={loadedModelId}
                zoom={zoom}
                disabled={controlsDisabled}
                minZoom={MIN_ZOOM}
                maxZoom={MAX_ZOOM}
                onChange={zoomAroundPoint}
              />
              <button type="button" disabled={controlsDisabled}
                onClick={() => zoomAroundPoint(zoom * 1.15)} aria-label="확대">
                +
              </button>
            </div>
            <div className={styles.toolbarGroup} role="group" aria-label="화면 표시">
              <button type="button" disabled={controlsDisabled} onClick={fitModel}>
                화면 맞춤
              </button>
              <button type="button" onClick={toggleFullscreen}>
                전체 화면
              </button>
            </div>
          </div>
        </div>

        <div className={styles.stageFrame} ref={stageFrameRef}>
          <div
            ref={stageRef}
            className={styles.stage}
            data-background={background}
            data-testid="spine-stage"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onPointerLeave={stopDragging}
          >
            <div ref={canvasHostRef} className={styles.canvasHost} />

            {clipFinished && (
              <button type="button" className={styles.replayClip}
                onPointerDown={event => event.stopPropagation()}
                onClick={() => changeAnimation(selectedAnimation)}>
                다시 재생
              </button>
            )}

            {selectedModel?.kind === "image" && loadState === "ready" && cardImage?.modelId === selectedModel.id ? (
              <NextImage
                src={cardImage.url}
                alt={`${getModelDisplayName(selectedModel)} 카드 일러스트`}
                fill
                sizes="(max-width: 820px) 100vw, 70vw"
                className={styles.staticImagePreview}
                loading="eager"
              />
            ) : null}

            {loadState !== "ready" ? (
              <div className={styles.stageMessage} data-state={loadState}>
                {loadState === "loading" ? <span className={styles.spinner} /> : null}
                <strong>
                  {loadState === "error"
                    ? "모델 로딩 실패"
                    : isEmbedded
                      ? "모델 미리보기"
                      : "SPINE VIEWER"}
                </strong>
                <p>{loadMessage}</p>
              </div>
            ) : null}

            <div className={styles.stageHint}>
              {selectedModel?.kind === "image"
                ? "정적 PNG 미리보기"
                : "드래그 이동 · 휠 확대/축소"}
            </div>
          </div>
          <SpinePartSettings
            primary={controlsDisabled || loadedModelId !== selectedModel?.id ? undefined : loadedModel?.parts}
            companion={companion.parts}
            backgrounds={Array.isArray(backgroundResult) ? backgroundResult : undefined}
          />
        </div>

        {!isEmbedded ? (
          <div className={styles.statusBar} data-state={loadState}>
            <span data-testid="spine-status">{loadMessage}</span>
            {selectedModel ? (
              <small>
                {selectedModel.kind === "image"
                  ? `PNG ${formatBytes(selectedModel.bytes.texture)}`
                  : `JSON ${formatBytes(selectedModel.bytes.json)} · PNG ${formatBytes(selectedModel.bytes.texture)}`}
              </small>
            ) : null}
          </div>
        ) : null}

        <div className={styles.controlGrid} data-has-action={Boolean(characterUnitStrId)} data-has-model={Boolean(modelSelector)} data-has-costumes={Boolean(costumeSelection && costumeSelection.options.length > 1)}>
          <div className={styles.playbackButtons}>
            <button
              type="button"
              className={styles.playbackToggle}
              aria-label={playingClip ? "일시정지" : "재생"}
              title={playingClip ? "일시정지" : "재생"}
              disabled={controlsDisabled}
              onClick={() => clipFinished ? changeAnimation(selectedAnimation) : setIsPlaying((current) => !current)}
              data-testid="spine-play-toggle"
            >
              <AssetImage
                src={playingClip ? "/ui/AB_UI_COLLECTION_ICON_PAUSE.png" : "/ui/AB_UI_COLLECTION_ICON_PLAY.png"}
                alt=""
                width={playingClip ? 22 : 20}
                height={22}
              />
            </button>
            <button type="button" disabled={controlsDisabled} onClick={showSetupPose}>
              기본 포즈
            </button>
            {sdPlayback ? <label className="flex items-center gap-2 text-xs text-[#aab1bf]">
              <input type="checkbox" aria-label="SD 선택 동작 반복" data-testid="spine-sd-repeat"
                checked={repeatAnimation} disabled={controlsDisabled}
                onChange={event => {
                  const repeat = event.currentTarget.checked; setRepeatAnimation(repeat);
                  if (selectedAnimation) changeAnimation(selectedAnimation, repeat);
                }} />
              <span>{repeatAnimation ? "선택 동작 반복" : "1회 후 기본 동작"}</span>
            </label> : null}
          </div>

          <SpineNameSelect
            key={`${loadedModelId}:animations`}
            label="애니메이션"
            className={styles.animationSelector}
            fitContent
            value={selectedAnimation}
            onChange={changeAnimation}
            disabled={controlsDisabled}
            testId="spine-animation-select"
            emptyLabel={animations.length ? "선택 안 함" : "없음"}
            options={animations.map((animation) => ({
              value: animation,
              label: getSpineAnimationLabel(animation, selectedModel?.category),
            }))}
          />

          {characterUnitStrId ? (
            <SpineNameSelect label="전투 동작" fitContent value={selectedAction}
              options={effects.actions.map(action => ({ value: action.id, label: action.label,
                originalName: primaryEffects.visualCompanion?.actions.find(entry => entry.id === action.id)?.companionState ?? action.stateName }))}
              onChange={(value) => { cancelPendingActionRequest(); changeAction(value); }}
              disabled={controlsDisabled || effects.loading || Boolean(download && effects.preparationState === "loading")}
              emptyLabel={effects.loading ? "불러오는 중" : effects.actions.length ? "선택 안 함" : "없음"}
              testId="spine-action-select" />
          ) : null}

          {modelSelector}

          <label>
            <span>재생 속도</span>
            <select
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              disabled={controlsDisabled}
            >
              <option value={0.25}>0.25x</option>
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>
          </label>

          <label>
            <span>배경</span>
            <select
              value={background}
              onChange={(event) => setBackground(event.target.value as BackgroundId)}
            >
              {backgroundOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <SpineNameSelect
            key={`${loadedModelId}:skins`}
            label="스킨"
            className={styles.skinSelector}
            fitContent={Boolean(costumeSelection && costumeSelection.options.length > 1)}
            value={skinValue}
            onChange={changeSkinSelection}
            disabled={!costumeSelection && controlsDisabled}
            testId="spine-skin-select"
            options={skinOptions}
          />
        </div>

        {characterUnitStrId && effects.status && (selectedAction || effects.loading || effects.loadError) ? (
          <p className={styles.effectStatus} role="status" data-testid="spine-effects-status">
            {effects.status}
          </p>
        ) : null}
        {backgroundLayers?.length && (backgroundLoadState === "loading" || backgroundLoadState === "error") ? (
          <p className={styles.effectStatus} role="status" data-testid="spine-background-status">
            {backgroundLoadState === "loading" ? "스탠딩 배경을 준비하는 중입니다." : "스탠딩 배경을 준비하지 못했습니다."}
          </p>
        ) : null}

        {!isEmbedded && loadedModelId && selectedModel ? (
          <details className={styles.pathDetails}>
            <summary>현재 파일 경로</summary>
            <dl>
              {selectedModel.kind === "spine" ? (
                <>
                  <div>
                    <dt>JSON</dt>
                    <dd>{selectedModel.jsonUrl}</dd>
                  </div>
                  <div>
                    <dt>Atlas</dt>
                    <dd>{selectedModel.atlasUrl}</dd>
                  </div>
                </>
              ) : null}
              <div>
                <dt>PNG</dt>
                <dd>{selectedModel.textureUrl}</dd>
              </div>
            </dl>
          </details>
        ) : null}
      </section>
    </div>
  );
}
