"use client";

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import Image from "@/components/AssetImage";
import CharacterAwakenCircuit from "@/components/CharacterAwakenCircuit";
import { CharacterCollectionCard } from "@/components/CharacterSearchList";
import SearchInput from "@/components/SearchInput";
import { FilterOptionButton } from "@/components/FilterControls";
import { useBodyScrollLock } from "@/lib/useDialogEffects";
import type { ImageMakerAsset, ImageMakerCatalog, ImageMakerCategory } from "@/lib/imageMakerTypes";
import { drawMakerScene, getMakerOutputSize, loadMakerImage, makerCanvasBlob, readMakerFile, MAKER_CARD_SIZE, MAKER_ITEM_SIZE, type MakerLayer, type MakerLayerId, type MakerScene } from "@/lib/imageMakerCanvas";
import styles from "./ImageMaker.module.css";

const categoryLabels: Record<ImageMakerCategory, string> = { background: "배경", character: "사원 이미지", item: "아이템 이미지" };
const categories = ["background", "character", "item"] as const;
const pageSize = 36;
const placement = { x: 50, y: 50, scale: 100, rotation: 0, opacity: 100, flipX: false };

function initialScene(catalog: ImageMakerCatalog): MakerScene {
  const character = catalog.assets.find((asset) => asset.id === (catalog.initialCard?.imageId ?? "character-1001"))
    ?? catalog.assets.find((asset) => asset.category === "character");
  const background = catalog.assets.find((asset) => asset.id === (catalog.initialCard?.backgroundId ?? "character-background-SR"));
  return {
    ...MAKER_CARD_SIZE,
    layers: ["background", "base"].map((id) => {
      const asset = id === "base" ? character : background;
      return { id, role: id === "background" ? "background" : "image", src: asset?.imagePath ?? "", label: asset?.name ?? "", effect: asset?.effect, ...placement, fit: "fill", visible: true };
    }),
  };
}

function NumberControl({ label, value, min, max, suffix = "", onChange }: {
  label: string; value: number; min: number; max: number; suffix?: string; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  function change(raw: string) {
    if (!raw.trim()) return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
  }
  return (
    <div className={styles.numberControl}>
      <div><span>{label}</span><label><input type="number" aria-label={label} min={min} max={max} step="1" value={draft ?? Math.round(value)} onFocus={() => setDraft(String(Math.round(value)))} onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        const parsed = Number(raw);
        if (raw.trim() && Number.isFinite(parsed) && parsed >= min && parsed <= max) onChange(parsed);
      }} onBlur={() => { if (draft !== null) change(draft); setDraft(null); }} /><span>{suffix}</span></label></div>
      <input type="range" aria-label={`${label} 슬라이더`} min={min} max={max} step="1" value={value} onChange={(event) => change(event.target.value)} />
    </div>
  );
}

export default function ImageMaker({ catalog }: { catalog: ImageMakerCatalog }) {
  const [scene, setScene] = useState(() => initialScene(catalog));
  const [activeLayer, setActiveLayer] = useState<MakerLayerId | null>("base");
  const [images, setImages] = useState<ReadonlyMap<string, HTMLImageElement>>(new Map());
  const [imageError, setImageError] = useState("");
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);
  const [busyFile, setBusyFile] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fontReady, setFontReady] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [category, setCategory] = useState<ImageMakerCategory>("character");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLDialogElement>(null);
  const galleryTrigger = useRef<HTMLButtonElement>(null);
  const localUrls = useRef(new Map<MakerLayerId, string>());
  const nextLayerId = useRef(0);
  const mounted = useRef(true);
  const animationTime = useRef(0);
  const drawing = useRef({ scene, images });
  const drag = useRef<{ id: MakerLayerId; pointer: number; startX: number; startY: number; x: number; y: number } | null>(null);
  const id = useId();
  const selected = scene.layers.find((layer) => layer.id === activeLayer);
  const outputSize = getMakerOutputSize(scene);
  const canAnimate = scene.layers.some((layer) => layer.visible && layer.effect === "awaken" && images.has(layer.src));
  const sourceKey = JSON.stringify([...new Set(scene.layers.filter((layer) => layer.visible && layer.src).map((layer) => layer.src))].sort());
  const sources: string[] = JSON.parse(sourceKey);
  const ready = !imageError && sources.every((source) => images.has(source));
  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();
    return catalog.assets.filter((asset) => asset.category === category && (!keyword || `${asset.name} ${asset.searchText}`.toLocaleLowerCase().includes(keyword)));
  }, [catalog.assets, category, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleAssets = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  useBodyScrollLock(galleryOpen);
  useEffect(() => {
    mounted.current = true;
    const urls = localUrls.current;
    void document.fonts.ready.then(() => { if (mounted.current) setFontReady(true); });
    return () => {
      mounted.current = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    const requested: string[] = JSON.parse(sourceKey);
    void Promise.all(requested.map(async (src) => [src, await loadMakerImage(src)] as const)).then((loaded) => {
      if (cancelled) return;
      setImages(new Map(loaded));
      setImageError("");
    }).catch(() => {
      if (!cancelled) setImageError("이미지를 불러오지 못했습니다. 다시 불러오거나 다른 이미지를 선택해 주세요.");
    });
    return () => { cancelled = true; };
  }, [sourceKey, retry]);
  useEffect(() => {
    drawing.current = { scene, images };
    if (canvasRef.current) drawMakerScene(canvasRef.current, scene, images, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : animationTime.current);
  }, [scene, images, fontReady]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previousTime: number | null = null;
    function draw() {
      if (canvas) drawMakerScene(canvas, drawing.current.scene, drawing.current.images, motion.matches ? 0 : animationTime.current);
    }
    function tick(now: number) {
      if (previousTime !== null) animationTime.current += now - previousTime;
      previousTime = now;
      draw();
      frame = requestAnimationFrame(tick);
    }
    function updatePlayback() {
      cancelAnimationFrame(frame);
      previousTime = null;
      draw();
      if (canAnimate && !motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
    }
    updatePlayback();
    motion.addEventListener("change", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
    };
  }, [canAnimate]);
  useEffect(() => {
    if (galleryOpen) galleryRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  }, [galleryOpen]);

  function patchLayer(layerId: MakerLayerId | null, changes: Partial<MakerLayer>) {
    if (layerId === null) return;
    setScene((current) => ({ ...current, layers: current.layers.map((layer) => layer.id === layerId ? { ...layer, ...changes } : layer) }));
  }
  function releaseLocal(layerId: MakerLayerId) {
    const url = localUrls.current.get(layerId);
    if (url) URL.revokeObjectURL(url);
    localUrls.current.delete(layerId);
  }
  function addLayer(layer: MakerLayer) {
    setScene((current) => ({
      ...current,
      layers: [...current.layers, layer],
    }));
    setActiveLayer(layer.id);
    drag.current = null;
    setImageError("");
    setNotice(null);
  }
  function chooseAsset(asset: ImageMakerAsset) {
    addLayer({
      id: `layer-${++nextLayerId.current}`, role: asset.category === "background" ? "background" : "image",
      src: asset.imagePath, label: asset.name, effect: asset.effect,
      visible: true, fit: asset.category === "item" ? "contain" : "fill", ...placement,
    });
    galleryRef.current?.close();
  }
  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const layerId = `layer-${++nextLayerId.current}`;
    setBusyFile(true);
    setNotice(null);
    try {
      const result = await readMakerFile(file);
      if (!mounted.current) { URL.revokeObjectURL(result.url); return; }
      localUrls.current.set(layerId, result.url);
      addLayer({ id: layerId, role: "image", src: result.url, label: file.name, visible: true, fit: "contain", ...placement });
    } catch (error) {
      if (mounted.current) setNotice({ error: true, text: error instanceof Error ? error.message : "이미지 파일을 읽지 못했습니다." });
    } finally {
      if (mounted.current) setBusyFile(false);
    }
  }
  function removeLayer(layerId: MakerLayerId) {
    const index = scene.layers.findIndex((layer) => layer.id === layerId);
    releaseLocal(layerId);
    setScene((current) => ({ ...current, layers: current.layers.filter((layer) => layer.id !== layerId) }));
    if (activeLayer === layerId) setActiveLayer(scene.layers[index + 1]?.id ?? scene.layers[index - 1]?.id ?? null);
    if (drag.current?.id === layerId) drag.current = null;
    setImageError("");
    setNotice(null);
  }
  function moveLayer(layerId: MakerLayerId, offset: -1 | 1) {
    setScene((current) => {
      const index = current.layers.findIndex((layer) => layer.id === layerId);
      const destination = index + offset;
      if (index < 0 || destination < 0 || destination >= current.layers.length) return current;
      const layers = [...current.layers];
      [layers[index], layers[destination]] = [layers[destination], layers[index]];
      return { ...current, layers };
    });
  }
  function openGallery() {
    setSearch("");
    setPage(0);
    setGalleryOpen(true);
    galleryRef.current?.showModal();
  }
  function changePreset(square: boolean) {
    setScene((current) => ({
      ...current, ...(square ? MAKER_ITEM_SIZE : MAKER_CARD_SIZE),
    }));
    setNotice(null);
  }
  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (!selected?.src || !selected.visible || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientY - rect.top > rect.height * scene.height / outputSize.height) return;
    drag.current = { id: selected.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, x: selected.x, y: selected.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    patchLayer(start.id, {
      x: Math.max(-100, Math.min(200, start.x + (event.clientX - start.startX) / rect.width * 100)),
      y: Math.max(-100, Math.min(200, start.y + (event.clientY - start.startY) / (rect.height * scene.height / outputSize.height) * 100)),
    });
  }
  async function saveImage() {
    if (!canvasRef.current || !ready || busyFile || exporting) return;
    setExporting(true);
    setNotice(null);
    let url: string | undefined;
    try {
      await document.fonts.ready;
      drawMakerScene(canvasRef.current, scene, images, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : animationTime.current);
      const blob = await makerCanvasBlob(canvasRef.current);
      url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "my-counterside-image.png";
      anchor.click();
      setNotice({ error: false, text: "PNG 이미지를 저장했습니다." });
    } catch {
      setNotice({ error: true, text: "이미지를 저장하지 못했습니다. 이미지가 모두 불러와졌는지 확인해 주세요." });
    } finally {
      if (url) { const releasedUrl = url; setTimeout(() => URL.revokeObjectURL(releasedUrl), 1000); }
      if (mounted.current) setExporting(false);
    }
  }

  return (
    <div className={styles.maker}>
      <div className={styles.layout}>
        <section className={styles.previewPanel} aria-labelledby={`${id}-preview`}>
          <div className={styles.panelHeading}><h2 id={`${id}-preview`}>미리보기</h2><span>{outputSize.width} × {outputSize.height}</span></div>
          <div className={styles.canvasArea}>
            <canvas ref={canvasRef} width={outputSize.width} height={outputSize.height} className={styles.canvas} style={{ aspectRatio: `${outputSize.width} / ${outputSize.height}` }} aria-label="카드·아이템 미리보기" tabIndex={0}
              onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={(event) => {
                if (!selected?.src || !selected.visible || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                const amount = event.shiftKey ? 10 : 1;
                patchLayer(activeLayer, { x: Math.max(-100, Math.min(200, selected.x + (event.key === "ArrowLeft" ? -amount : event.key === "ArrowRight" ? amount : 0))), y: Math.max(-100, Math.min(200, selected.y + (event.key === "ArrowUp" ? -amount : event.key === "ArrowDown" ? amount : 0))) });
              }}>브라우저에서 조합한 이미지 미리보기입니다.</canvas>
          </div>
          {imageError ? <div className={styles.error} role="alert">{imageError}<button type="button" className={styles.button} onClick={() => { setImageError(""); setRetry((value) => value + 1); }}>다시 불러오기</button></div> : !ready ? <p role="status" className={styles.status}>이미지를 불러오는 중입니다.</p> : null}
          <button type="button" className={`${styles.button} ${styles.saveButton}`} disabled={!ready || busyFile || exporting} onClick={() => void saveImage()}>{exporting ? "저장 중…" : "PNG 저장"}</button>
          {notice ? <p role={notice.error ? "alert" : "status"} className={notice.error ? styles.error : styles.notice}>{notice.text}</p> : null}
        </section>

        <div className={styles.settings}>
          <section className={styles.panel} aria-labelledby={`${id}-layers`}>
            <h2 id={`${id}-layers`}>이미지 편집</h2>
            <div className={styles.optionRow} role="group" aria-label="이미지 형식">
              <FilterOptionButton selected={scene.height !== scene.width} onClick={() => changePreset(false)}>사원 카드</FilterOptionButton>
              <FilterOptionButton selected={scene.height === scene.width} onClick={() => changePreset(true)}>아이템</FilterOptionButton>
            </div>
            <div className={styles.sourceButtons}>
              <button ref={galleryTrigger} type="button" className={styles.button} aria-haspopup="dialog" onClick={openGallery}>기존 이미지 추가</button>
              <button type="button" className={styles.button} disabled={busyFile} onClick={() => fileRef.current?.click()}>{busyFile ? "이미지 읽는 중…" : "커스텀 이미지 추가"}</button>
              <input ref={fileRef} className={styles.fileInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label="커스텀 이미지 파일" onChange={(event) => void chooseFile(event)} />
            </div>
            <div className={styles.layerHeading}><h3>레이어</h3></div>
            <ul className={styles.layerList} aria-label="이미지 레이어">
              {[...scene.layers].reverse().map((layer, index) => <li key={layer.id} className={`${styles.layerRow} ${activeLayer === layer.id ? styles.layerSelected : ""}`}>
                <button type="button" className={styles.layerSelect} aria-pressed={activeLayer === layer.id} aria-label={`${layer.label} 레이어 선택`} onClick={() => { setActiveLayer(layer.id); drag.current = null; }}>
                  <span className={`${styles.layerThumbnail} ${!layer.visible ? styles.layerHidden : ""}`}>{layer.effect === "awaken" ? <span className={styles.effectThumbnail} style={{ backgroundImage: `url("${layer.src}")` }} /> : <Image src={layer.src} alt="" fill sizes="38px" className={styles.thumbnail} unoptimized />}</span>
                  <span className={styles.layerName}>{layer.label}</span>
                </button>
                <div className={styles.layerActions}>
                  <button type="button" className={styles.layerAction} aria-label={`${layer.label} ${layer.visible ? "숨기기" : "표시하기"}`} aria-pressed={layer.visible} title={layer.visible ? "레이어 숨기기" : "레이어 표시하기"} onClick={() => patchLayer(layer.id, { visible: !layer.visible })}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!layer.visible ? <path d="m3 3 18 18" /> : null}</svg>
                  </button>
                  <button type="button" className={styles.layerAction} disabled={index === 0} aria-label={`${layer.label} 레이어 위로`} title="레이어 위로" onClick={() => moveLayer(layer.id, 1)}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 14 6-6 6 6" /></svg></button>
                  <button type="button" className={styles.layerAction} disabled={index === scene.layers.length - 1} aria-label={`${layer.label} 레이어 아래로`} title="레이어 아래로" onClick={() => moveLayer(layer.id, -1)}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 10 6 6 6-6" /></svg></button>
                  <button type="button" className={styles.layerAction} aria-label={`${layer.label} 레이어 삭제`} title="레이어 삭제" onClick={() => removeLayer(layer.id)}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7" /></svg></button>
                </div>
              </li>)}
            </ul>
            {selected ? <div className={styles.layerEditor}>
            <div className={styles.selectedHeading}><h3>선택한 레이어</h3><span>{selected.label}</span></div>
            <div className={styles.controls}>
              <NumberControl label="가로 위치" value={selected.x} min={-100} max={200} suffix="%" onChange={(x) => patchLayer(activeLayer, { x })} />
              <NumberControl label="세로 위치" value={selected.y} min={-100} max={200} suffix="%" onChange={(y) => patchLayer(activeLayer, { y })} />
              <NumberControl label="크기" value={selected.scale} min={10} max={300} suffix="%" onChange={(scale) => patchLayer(activeLayer, { scale })} />
              <NumberControl label="회전" value={selected.rotation} min={-180} max={180} suffix="°" onChange={(rotation) => patchLayer(activeLayer, { rotation })} />
              <NumberControl label="불투명도" value={selected.opacity} min={0} max={100} suffix="%" onChange={(opacity) => patchLayer(activeLayer, { opacity })} />
            </div>
            <label className={styles.check}><input type="checkbox" checked={selected.flipX} onChange={(event) => patchLayer(activeLayer, { flipX: event.target.checked })} />좌우 반전</label>
            <div className={styles.optionRow}><button type="button" className={styles.button} onClick={() => patchLayer(activeLayer, placement)}>위치·크기 초기화</button></div>
            </div> : null}
          </section>

        </div>
      </div>

      <dialog ref={galleryRef} className={styles.gallery} aria-labelledby={`${id}-gallery`} onClose={() => { setGalleryOpen(false); galleryTrigger.current?.focus(); }} onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
      }}>
        <div className={styles.galleryHeader}><h2 id={`${id}-gallery`}>기존 이미지 추가</h2><button type="button" className={styles.button} onClick={() => galleryRef.current?.close()}>닫기</button></div>
        <div className={styles.galleryTools}>
          <SearchInput value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} ariaLabel="이미지 검색" placeholder="이름으로 검색" />
          <div className={styles.optionRow} role="group" aria-label="이미지 종류">{categories.map((kind) => <FilterOptionButton key={kind} selected={category === kind} onClick={() => { setCategory(kind); setPage(0); }}>{categoryLabels[kind]}</FilterOptionButton>)}</div>
        </div>
        <div className={styles.galleryBody}>
          {visibleAssets.length ? <div className={category === "character" ? "grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" : styles.assetGrid}>{visibleAssets.map((asset) => asset.characterCard ? (
            <CharacterCollectionCard
              key={asset.id}
              character={asset.characterCard}
              selectionLabel={`${asset.name} 선택`}
              onSelect={() => chooseAsset(asset)}
              artworkBackground={asset.cardBackgroundPath ? <Image src={asset.cardBackgroundPath} alt="" fill sizes="(max-width: 599px) 40vw, 160px" className="object-fill" /> : asset.id.startsWith("skin-") ? null : undefined}
            />
          ) : (
            <button key={asset.id} type="button" className={styles.asset} aria-label={`${asset.name} 선택`} onClick={() => chooseAsset(asset)}><span className={styles.assetImage}>{asset.effect === "awaken" && asset.grade ? <CharacterAwakenCircuit grade={asset.grade} isAwakened /> : <Image src={asset.thumbnailPath} alt="" fill sizes="(max-width: 599px) 40vw, 160px" className={styles.thumbnail} />}</span><span className={styles.assetName}>{asset.name}</span></button>
          ))}</div> : <p className={styles.empty}>검색 결과가 없습니다.</p>}
        </div>
        <div className={styles.pagination}><button type="button" className={styles.button} disabled={currentPage === 0} onClick={() => setPage((value) => value - 1)}>이전</button><span aria-live="polite">{currentPage + 1} / {pageCount}</span><button type="button" className={styles.button} disabled={currentPage + 1 >= pageCount} onClick={() => setPage((value) => value + 1)}>다음</button></div>
      </dialog>
    </div>
  );
}
