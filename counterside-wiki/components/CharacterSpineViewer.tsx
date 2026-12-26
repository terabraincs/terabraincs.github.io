"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterSpineModels, CharacterSpineMode } from "@/lib/characterSpine";
import SpineNameSelect from "./SpineNameSelect";
import { useCharacterSkillPlayback, type CharacterSkillPlaybackRequest } from "./CharacterSkillPlayback";
import styles from "./CharacterSpineViewer.module.css";

const loadViewer = () => import("@/components/SpineViewer");
const EmbeddedSpineViewer = dynamic(loadViewer, {
  ssr: false,
  loading: () => <ViewerPlaceholder loading />,
});

type CharacterSpineViewerProps = {
  subject?: "character" | "ship" | "operator";
  name?: string;
  unitId?: number;
  unitStrId?: string;
  models: CharacterSpineModels;
};

type DownloadState =
  | { phase: "idle" }
  | { phase: "downloading"; progress: number }
  | { phase: "preparing"; download: typeof fetch }
  | { phase: "error"; message: string; detail?: string }
  | { phase: "ready"; download: typeof fetch };

function ViewerPlaceholder({ loading = false }: { loading?: boolean }) {
  return (
    <div
      className="flex min-h-[560px] items-center justify-center rounded-md border border-[#343844] bg-[#10131a] px-4 text-center text-sm text-[#9ca3af]"
      role={loading ? "status" : undefined}
    >
      {loading ? "스파인 뷰어를 불러오는 중입니다." : "스파인 뷰어"}
    </div>
  );
}

export default function CharacterSpineViewer({ models, unitStrId, subject = "character", name }: CharacterSpineViewerProps) {
  const requestRef = useRef<AbortController | null>(null);
  const [assets, setAssets] = useState<DownloadState>({ phase: "idle" });
  const [mode, setMode] = useState<CharacterSpineMode>(() => {
    if (subject === "operator") return "illustration";
    if (models.combat.length) return "combat";
    if (models.sd.length) return "sd";
    return models.illustration.length ? "illustration" : "cutin";
  });
  const [variantIndex, setVariantIndex] = useState(0);
  const [costumeId, setCostumeId] = useState(0);
  const playback = useCharacterSkillPlayback();
  const skillRequest = playback?.request ?? null;
  const shipStage = subject === "ship" ? playback?.shipStage : undefined;
  const [lastSkillRequest, setLastSkillRequest] = useState<CharacterSkillPlaybackRequest | null>(null);
  const [pendingAction, setPendingAction] = useState<CharacterSkillPlaybackRequest | null>(null);
  const selectedCostume = models.costumes.find((costume) => costume.id === costumeId);
  const costumeModels = selectedCostume ?? models;
  const activeModels = costumeModels[mode];
  const selectedModel = activeModels[variantIndex] ?? activeModels[0];

  // Consume a new icon click before rendering the selected model. This keeps
  // the queued action and its combat model in the same render, even on cold load.
  if (skillRequest?.actionId === "cutin" && skillRequest !== lastSkillRequest && models.cutin.length) {
    setLastSkillRequest(skillRequest);
    setMode("cutin");
    setVariantIndex(0);
    setPendingAction(skillRequest);
  } else if (skillRequest && skillRequest !== lastSkillRequest) {
    setLastSkillRequest(skillRequest);
    setMode("combat");
    const requestedUnit = skillRequest.unitStrId ?? selectedModel?.combatUnitStrId ?? unitStrId;
    let requestedIndex = costumeModels.combat.findIndex(model => (model.combatUnitStrId ?? unitStrId) === requestedUnit);
    if (requestedIndex < 0) {
      setCostumeId(0);
      requestedIndex = models.combat.findIndex(model => (model.combatUnitStrId ?? unitStrId) === requestedUnit);
    }
    setVariantIndex(Math.max(0, requestedIndex));
    setPendingAction(requestedIndex >= 0 ? skillRequest : null);
  }

  const finishSkillRequest = useCallback((revision: number) => {
    setPendingAction(current => current?.revision === revision ? null : current);
  }, []);

  useEffect(() => () => {
    requestRef.current?.abort();
    requestRef.current = null;
  }, []);

  function cancelDownload() {
    requestRef.current?.abort();
    requestRef.current = null;
    setAssets({ phase: "idle" });
  }

  const finishPreparation = useCallback(() => {
    setAssets(current => current.phase === "preparing" ? { phase: "ready", download: current.download } : current);
  }, []);

  const failPreparation = useCallback((message: string) => {
    requestRef.current?.abort();
    requestRef.current = null;
    setAssets({ phase: "error", message: "스파인 재생을 준비하지 못했습니다.", detail: message });
  }, []);

  async function downloadAssets() {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setAssets({ phase: "downloading", progress: 0 });
    try {
      const { prepareCharacterSpineViewer } = await import("@/lib/prepareCharacterSpineViewer");
      controller.signal.throwIfAborted();
      const [download] = await Promise.all([
        prepareCharacterSpineViewer(models, unitStrId, controller.signal, progress => {
          if (!controller.signal.aborted) setAssets({ phase: "downloading", progress });
        }),
        loadViewer(),
        import("pixi.js"),
        import("@pixi-spine/base"),
        import("@pixi-spine/runtime-3.7"),
      ]);
      if (!controller.signal.aborted) setAssets({ phase: "preparing", download });
    } catch (error) {
      if (controller.signal.aborted) return;
      controller.abort();
      requestRef.current = null;
      console.info("[Character Spine download]", error);
      const message = error instanceof Error ? error.message : "";
      const file = /(?:^|\/)([^/?#\r\n]+\.(?:zip|json|atlas|png|webp|jpg|js))(?:[?#][^\s]*)?$/iu.exec(message)?.[1];
      setAssets({ phase: "error", message: "스파인 다운로드에 실패했습니다.", detail: file });
    }
  }

  const modelControls = ([
    ["combat", "인게임"],
    ["sd", "SD"],
    ["illustration", "스탠딩"],
    ["cutin", "컷인"],
  ] as const).filter(([value]) => subject === "character" || costumeModels[value].length > 0).map(([value, label]) => (
    <button
      key={value}
      type="button"
      aria-pressed={mode === value}
      disabled={costumeModels[value].length === 0}
      onClick={() => {
        setPendingAction(null);
        setMode(value);
        setVariantIndex(0);
      }}
      className={`rounded-md border px-4 py-2 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-[#9ca3af] disabled:cursor-not-allowed disabled:opacity-40 ${
        mode === value
          ? "border-white bg-white text-[#111318] shadow-[0_0_14px_rgba(255,255,255,0.22)]"
          : "border-[#4b5563] bg-black/35 text-[#9ca3af] enabled:hover:border-white enabled:hover:text-white"
      }`}
    >
      {label}
    </button>
  ));

  const modelSelector = activeModels.length > 1 ? (
    <SpineNameSelect
      label="모델"
      fitContent
      value={String(variantIndex)}
      onChange={(value) => { setPendingAction(null); setVariantIndex(Number(value)); }}
      testId="spine-model-select"
      options={activeModels.map((model, index) => {
        const name = model.displayName ?? model.variant ?? model.name;
        const parts = /^(.*) \(([^()]*)\)$/.exec(name);
        return { value: String(index), label: parts?.[1] ?? name, originalName: parts?.[2] ?? null };
      })}
    />
  ) : null;

  const preparing = assets.phase === "preparing";
  const download = "download" in assets ? assets.download : undefined;

  return (
    <div
      className={`mt-5 min-w-0 ${styles.shell}`}
      data-character-spine-download={assets.phase}
      data-character-spine-mode={mode}
      data-character-spine-model-id={selectedModel?.id ?? ""}
      data-character-spine-costume-id={costumeId}
    >
      {selectedModel ? (
        <>
          {download && (
            <div className={preparing ? styles.preparingViewer : undefined} inert={preparing} aria-hidden={preparing || undefined}>
              <EmbeddedSpineViewer
                embeddedModel={selectedModel}
                ariaLabel={name ? `${name} 스파인 뷰어` : undefined}
                download={download}
                onPrepared={preparing ? finishPreparation : undefined}
                onPreparationError={preparing ? failPreparation : undefined}
                initialState={selectedModel.initialState}
                fitAnimation={subject === "ship" && mode === "combat" ? selectedModel.initialState?.animation
                  : subject === "operator" && mode === "cutin" ? models.illustration[0]?.initialState?.animation : undefined}
                sdPlayback={mode === "sd" ? selectedModel.sdPlayback : undefined}
                backgroundLayers={mode === "illustration" ? selectedModel.backgroundLayers : undefined}
                modelControls={modelControls}
                modelSelector={modelSelector}
                characterUnitStrId={mode === "combat" ? selectedModel.combatUnitStrId ?? unitStrId : undefined}
                characterSkinId={selectedModel.combatSkinId ?? costumeId}
                shipStage={mode === "combat" ? shipStage : undefined}
                actionRequest={assets.phase === "ready" && pendingAction === skillRequest ? pendingAction : null}
                onActionRequestHandled={finishSkillRequest}
                costumeSelection={{
                  value: String(costumeId),
                  options: [
                    { value: "0", label: "기본", originalName: "default", disabled: models[mode].length === 0 },
                    ...models.costumes.map((costume) => ({
                      value: String(costume.id),
                      label: costume.label,
                      originalName: null,
                      disabled: costume[mode].length === 0,
                    })),
                  ],
                  onChange: (value) => {
                    setPendingAction(null);
                    setCostumeId(Number(value));
                    setVariantIndex(0);
                  },
                }}
              />
            </div>
          )}
          {assets.phase !== "ready" && (
            <div className={preparing ? `${styles.gate} ${styles.preparationOverlay}` : styles.gate}>
              {!preparing && <div className={styles.preview} aria-hidden="true">
                <div className={styles.previewBar}><i /><i /><i /><i /></div>
                <div className={styles.previewStage} />
                <div className={styles.previewBar}><i /><i /><i /></div>
              </div>}
              <div className={styles.prompt}>
                {assets.phase === "downloading" ? (
                  <>
                    <p role="status">다운로드 중 {assets.progress}%</p>
                    <progress aria-label="스파인 다운로드 진행률" value={assets.progress} max={100} />
                    <button className={styles.cancel} type="button" onClick={cancelDownload}>취소</button>
                  </>
                ) : preparing ? (
                  <>
                    <p role="status">{unitStrId ? "모델과 이펙트" : "모델"} 재생을 준비하는 중입니다.</p>
                    <button className={styles.cancel} type="button" onClick={cancelDownload}>취소</button>
                  </>
                ) : (
                  <>
                    {assets.phase === "error" && (
                      <p role="alert">{assets.message}{assets.detail && <small>{assets.detail}</small>}</p>
                    )}
                    <button type="button" onClick={downloadAssets}>
                      {assets.phase === "error" ? "다시 시도" : "스파인 다운로드"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-md border border-[#343844] bg-[#10131a] px-4 py-8 text-center text-sm text-[#9ca3af]">
          스파인 자료가 없습니다.
        </p>
      )}
    </div>
  );
}
