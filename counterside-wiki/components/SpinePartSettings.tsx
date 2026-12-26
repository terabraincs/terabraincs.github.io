"use client";

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { drawSpinePartPreview } from "@/lib/spinePartPreview";
import {
  applySpinePartVisibility, setSpinePartsHidden,
  type SpinePart, type SpinePartImage, type SpinePartLayer,
} from "@/lib/spineParts";
import SettingsIcon from "./SettingsIcon";
import SearchInput, { useSearchMatcher } from "./SearchInput";
import styles from "./SpinePartSettings.module.css";

// A large model can have hundreds of slots. Only follow animations for the
// rows in view, and draw a thumbnail just once per change of atlas image.
function createPartObserver() {
  const entriesByTarget = new WeakMap<Element, { update: () => void; once: boolean }>();
  const visible = new Set<() => void>();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const entry = entriesByTarget.get(target);
      if (!entry) continue;
      if (!isIntersecting) {
        visible.delete(entry.update);
        continue;
      }
      entry.update();
      if (entry.once) observer.unobserve(target);
      else visible.add(entry.update);
    }
  }, { rootMargin: "80px 0px" });
  function watch(target: Element, update: () => void, once = false) {
    entriesByTarget.set(target, { update, once });
    observer.observe(target);
    return () => {
      visible.delete(update);
      observer.unobserve(target);
      entriesByTarget.delete(target);
    };
  }
  return { watch, tick: () => visible.forEach(update => update()) };
}

const Preview = memo(function Preview({ image, watch }: {
  image: SpinePartImage;
  watch: ReturnType<typeof createPartObserver>["watch"];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.hidden = false;
    return watch(canvas, () => {
      canvas.hidden = !drawSpinePartPreview(canvas, image.attachment);
    }, true);
  }, [image, watch]);
  return (
    <span className={styles.preview} aria-hidden="true">
      <canvas ref={ref} width={80} height={80} />
    </span>
  );
});

function VisibilityIcon({ visible }: { visible: boolean | "mixed" }) {
  return (
    <svg className={styles.eye} aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {visible === false ? (
        <path d="m3 3 18 18M9.5 4.9a10 10 0 0 1 2.5-.3C18 4.6 22 12 22 12a19 19 0 0 1-3.1 4.1M6 6.4A21 21 0 0 0 2 12s4 7.4 10 7.4a10 10 0 0 0 5.3-1.6M10 10a3 3 0 0 0 4 4" />
      ) : (
        <>
          <path d="M2 12s4-7.4 10-7.4S22 12 22 12s-4 7.4-10 7.4S2 12 2 12Z" />
          {visible === "mixed" ? <path d="M9 12h6" /> : <circle cx="12" cy="12" r="3" />}
        </>
      )}
    </svg>
  );
}

function currentImage(part: SpinePart) {
  const active = part.slot.getAttachment();
  if (!active || part.slot.color.a <= 0) return;
  return part.images.find(image => image.attachment === active && image.attachment.color.a > 0);
}

type ChangeVisibility = (images: SpinePartImage[], hide: boolean) => void;

function PartRow({ part, watch, hidden, change, showImages }: {
  part: SpinePart;
  watch: ReturnType<typeof createPartObserver>["watch"];
  hidden: ReadonlySet<string>;
  change: ChangeVisibility;
  showImages: boolean;
}) {
  const { name, images } = part;
  const row = useRef<HTMLLIElement>(null);
  const [expanded, setExpanded] = useState(showImages);
  const [current, setCurrent] = useState(() => currentImage(part));
  const multiple = images.length > 1;
  useEffect(() => {
    if (row.current) return watch(row.current, () => setCurrent(currentImage(part)));
  }, [part, watch]);
  const count = images.filter(image => hidden.has(image.id)).length;
  const visible = !count ? true : count === images.length ? false : "mixed";
  const preview = current ?? images.find(image => image.name === part.slot.data.attachmentName) ?? images[0];
  return (
    <li className={styles.item} data-spine-part={name} ref={row}>
      <div className={styles.row}>
        <button type="button" className={styles.toggle} aria-pressed={visible} aria-label={name}
          title={name + (visible === true ? " 숨기기" : " 표시")}
          onClick={() => change(images, visible === true)}>
          <Preview image={preview} watch={watch} />
          <span className={styles.name}>{name}</span>
          {!current && visible !== false && <span className={styles.waiting}>대기</span>}
          <VisibilityIcon visible={visible} />
        </button>
        {multiple && (
          <button type="button" className={styles.expand} aria-expanded={expanded}
            title={name + " 세부 이미지"} aria-label={name + " 세부 이미지"}
            onClick={() => setExpanded(value => !value)}>
            {images.length}
            <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="m2 4 4 4 4-4" />
            </svg>
          </button>
        )}
      </div>
      {expanded && (
        <div className={styles.variants} role="group" aria-label={name + " 세부 이미지"}>
          {images.map(image => (
            <button type="button" key={image.id} className={styles.toggle} aria-pressed={!hidden.has(image.id)}
              title={image.name + (hidden.has(image.id) ? " 표시" : " 숨기기")}
              onClick={() => change([image], !hidden.has(image.id))}>
              <Preview image={image} watch={watch} />
              <span className={styles.name}>{image.name}</span>
              {image === current && <span className={styles.current}>현재</span>}
              <VisibilityIcon visible={!hidden.has(image.id)} />
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

function PartList({ layer, hidden, change }: {
  layer: SpinePartLayer;
  hidden: ReadonlySet<string>;
  change: ChangeVisibility;
}) {
  const [{ watch, tick }] = useState(createPartObserver);
  useEffect(() => {
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [tick]);
  const [query, setQuery] = useState("");
  const [onlyHidden, setOnlyHidden] = useState(false);
  const matches = useSearchMatcher(query);
  const parts = layer.parts;
  const images = parts.flatMap(part => part.images);
  const hiddenParts = parts.filter(part => part.images.some(image => hidden.has(image.id)));
  const filtered = (onlyHidden ? hiddenParts : parts).filter(part =>
    matches([part.name, part.slot.bone.data.name]) || part.images.some(image =>
      matches([image.name, image.attachment.name, image.attachment.path])),
  );
  const listRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => { listRef.current?.scrollTo(0, 0); }, [query, onlyHidden]);
  return (
    <>
      <div className={styles.tools}>
        <SearchInput ariaLabel="파츠 검색" placeholder="파츠 검색" value={query}
          onChange={event => setQuery(event.target.value)} containerClassName={styles.search} />
        <button type="button" className={styles.filter} aria-pressed={onlyHidden}
          onClick={() => setOnlyHidden(value => !value)}>숨김 {hiddenParts.length}</button>
      </div>
      <ul ref={listRef} className={styles.list} aria-label="파츠 목록">
        {filtered.map(part => {
          const showImages = part.images.length > 1 && !matches([part.name, part.slot.bone.data.name]);
          return <PartRow key={part.slot.data.index + (showImages ? "-detail" : "")}
            part={part} watch={watch} hidden={hidden} change={change} showImages={showImages} />;
        })}
        {!filtered.length && <li className={styles.empty}>{query.trim() ? "검색 결과가 없습니다." : "숨긴 파츠가 없습니다."}</li>}
      </ul>
      <div className={styles.actions}>
        <button type="button" disabled={images.every(image => hidden.has(image.id))}
          onClick={() => { setOnlyHidden(false); change(images, true); }}>모두 숨기기</button>
        <button type="button" disabled={!hiddenParts.length}
          onClick={() => { setOnlyHidden(false); change(images, false); }}>모두 표시</button>
      </div>
      <p className={styles.hint}>대기 중인 파츠는 해당 동작에서 나타납니다.</p>
    </>
  );
}

export default function SpinePartSettings({ primary, companion, backgrounds }: {
  primary?: SpinePartLayer;
  companion?: SpinePartLayer;
  backgrounds?: SpinePartLayer[];
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState("");
  // Store identifiers only. The viewer releases old atlases on a model change.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const layers = useMemo(() => primary
    ? [primary, ...(companion ? [companion] : []), ...(backgrounds ?? [])]
    : [], [primary, companion, backgrounds]);
  useLayoutEffect(() => applySpinePartVisibility(layers, hidden), [layers, hidden]);
  const layer = layers.find(item => item.id === selection) ?? layers[0];
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }, []);
  useLayoutEffect(() => {
    if (open && !document.fullscreenElement) {
      panel.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
  }, [open]);
  useEffect(() => {
    if (!open || !layer) return;
    const viewer = trigger.current?.closest("[data-spine-load-state]");
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing || !viewer) return;
      if (event.target !== document.body && !viewer.contains(event.target as Node)) return;
      // Close the innermost control before the trophy dialog.
      event.stopPropagation();
      if (!event.defaultPrevented) close();
    }
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [open, layer, close]);
  if (!layer) return null;
  const hiddenCount = layers.reduce((total, item) =>
    total + item.parts.filter(part => part.images.some(image => hidden.has(image.id))).length, 0);
  return (
    <>
      <button className={styles.trigger} ref={trigger} type="button" hidden={open} aria-expanded={open}
        aria-controls={open ? id : undefined} aria-label="파츠 설정" data-testid="spine-parts-toggle"
        onClick={() => setOpen(true)}>
        <SettingsIcon size={18} /> 파츠 설정
        {hiddenCount > 0 && <span title="숨긴 파츠">{hiddenCount}</span>}
      </button>
      {open && (
        <section className={styles.panel} ref={panel} id={id} aria-label="파츠 설정" data-spine-parts-panel="">
          <div className={styles.header}>
            <SettingsIcon size={18} />
            <strong>파츠 설정</strong>
            <span>{layer.parts.length}</span>
            {layers.length > 1 && (
              <select aria-label="파츠 대상" value={layer.id} onChange={event => setSelection(event.target.value)}>
                {layers.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            )}
            <button type="button" aria-label="파츠 설정 닫기" autoFocus onClick={close}>
              <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" strokeWidth="1.8">
                <path d="m4 4 12 12M16 4 4 16" />
              </svg>
            </button>
          </div>
          {layer.parts.length ? (
            <PartList key={layer.id} layer={layer} hidden={hidden}
              change={(images, hide) => setHidden(previous => setSpinePartsHidden(previous, images, hide))} />
          ) : (
            <p className={styles.empty}>현재 스킨에는 파츠가 없습니다.<br />다른 스킨을 선택해 주세요.</p>
          )}
        </section>
      )}
    </>
  );
}
