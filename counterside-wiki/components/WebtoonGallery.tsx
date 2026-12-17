"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { ResolvedCloudflareImage } from "@/components/CloudflareImage";
import { loadCloudflareWebtoonPage, preloadWebtoon } from "@/lib/cloudflareWebtoons";
import { loadWebtoonThumbnail } from "@/lib/webtoonThumbnails";
import TileImageGrid from "@/components/TileImageGrid";
import CollectionSortButtons from "@/components/CollectionSortButtons";
import { FilterOptionButton, FilterSectionHeading } from "@/components/FilterControls";
import FilterDialog from "@/components/FilterDialog";
import ListResultCount from "@/components/ListResultCount";
import SearchInput, { useSearchMatcher } from "@/components/SearchInput";
import { matchesOptionalSelectedFilter, matchesSelectedFilter, toggleSelectedValue } from "@/lib/listFilters";
import { useBodyScrollLock } from "@/lib/useDialogEffects";
import { WEBTOON_COLLECTIONS, WEBTOON_LANGUAGES, type WebtoonEntry, type WebtoonPage } from "@/lib/webtoonTypes";
import styles from "./WebtoonGallery.module.css";

const collectionLabels = new Map(WEBTOON_COLLECTIONS.map(({ value, label }) => [value, label]));
const languageLabels = new Map(WEBTOON_LANGUAGES.map(({ value, label }) => [value, label]));
const languageOrder = new Map(WEBTOON_LANGUAGES.map(({ value }, index) => [value, index]));
const hoverDelayMs = 60;

type FilterState = { languages: string[]; collections: string[]; authors: string[] };
const createEmptyFilters = (): FilterState => ({ languages: [], collections: [], authors: [] });

function WebtoonImage({ page, entry, number = 1, label = "", reader = false, eager = false, onReady }: {
  page: WebtoonPage;
  entry: Pick<WebtoonEntry, "id" | "language">;
  number?: number;
  label?: string;
  reader?: boolean;
  eager?: boolean;
  onReady?: (url: string) => void;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const { id, language } = entry;
  const load = useCallback((download?: typeof fetch) => reader
    ? loadCloudflareWebtoonPage(id, language, number)
    : loadWebtoonThumbnail(id, download), [reader, id, language, number]);
  const artworkStyle = {
    "--image-width": `${page.width}px`,
    "--image-ratio": page.width / page.height,
    aspectRatio: reader ? `${page.width} / ${page.height}` : "1024 / 520",
  } as CSSProperties;
  const clip = page.clipInsets;
  // SimpleSprite uses the original texture rect; pixels beyond it are atlas extrusion.
  const imageStyle: CSSProperties | undefined = clip ? {
    clipPath: `inset(${clip.top / page.height * 100}% ${clip.right / page.width * 100}% ${clip.bottom / page.height * 100}% ${clip.left / page.width * 100}%)`,
  } : undefined;

  return (
    <div
      className={`${styles.artwork} ${reader ? styles.readerArtwork : styles.thumbnailArtwork}`}
      style={artworkStyle}
      aria-busy={status === "loading"}
    >
      <ResolvedCloudflareImage
        key={attempt}
        src={reader ? page.imagePath : ""}
        load={load}
        alt={reader ? label : ""}
        width={page.width}
        height={page.height}
        sizes={reader ? "100vw" : "(min-width: 768px) 50vw, 100vw"}
        loading={eager ? "eager" : "lazy"}
        className={`${styles.image} ${status !== "ready" ? styles.hiddenImage : ""}`}
        style={imageStyle}
        onLoad={(event) => {
          setStatus("ready");
          onReady?.(event.currentTarget.currentSrc);
        }}
        onError={() => setStatus("error")}
        onUnavailable={() => setStatus("error")}
        draggable={false}
      />
      {status !== "ready" ? (
        <div className={styles.imageStatus} role={reader ? (status === "error" ? "alert" : "status") : undefined}>
          <span>{status === "error" ? "이미지를 불러오지 못했습니다." : "이미지를 불러오는 중입니다."}</span>
          {reader && status === "error" ? (
            <button type="button" className={styles.button} onClick={() => {
              setStatus("loading");
              setAttempt((value) => value + 1);
            }}>다시 시도</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function WebtoonGallery({ entries }: { entries: WebtoonEntry[] }) {
  const [query, setQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<FilterState>(createEmptyFilters);
  const [sortMode, setSortMode] = useState<"order" | "name">("order");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visiblePage, setVisiblePage] = useState(0);
  const [originalUrls, setOriginalUrls] = useState<Partial<Record<number, string>>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const titleId = useId();
  const matchesSearch = useSearchMatcher(query);
  const availableSeries = useMemo(() => Array.from(new Set(entries
    .flatMap((entry) => entry.series ? [entry.series] : [])))
    .sort((first, second) => first.localeCompare(second, "ko-KR", { numeric: true })), [entries]);
  const filterSections: { key: keyof FilterState; title: string; options: { value: string; label: string }[] }[] = [
    { key: "languages", title: "언어", options: [...WEBTOON_LANGUAGES] },
    { key: "collections", title: "분류", options: [...WEBTOON_COLLECTIONS] },
    { key: "authors", title: "작가", options: availableSeries.map((value) => ({ value, label: value })) },
  ];
  const activeFilterCount = Object.values(selectedFilters).reduce((total, values) => total + values.length, 0);
  const filteredEntries = useMemo(() => entries
    .filter((entry) => matchesSelectedFilter(selectedFilters.collections, entry.collection)
      && matchesOptionalSelectedFilter(selectedFilters.authors, entry.series)
      && matchesSelectedFilter(selectedFilters.languages, entry.language)
      && matchesSearch(entry.searchText))
    .sort((first, second) => (sortMode === "name" ? first.title.localeCompare(second.title, "ko-KR", { numeric: true }) : 0)
      || first.order - second.order
      || (languageOrder.get(first.language) ?? 0) - (languageOrder.get(second.language) ?? 0)),
  [entries, selectedFilters, matchesSearch, sortMode]);
  const selectedIndex = filteredEntries.findIndex((entry) => entry.id === selectedId);
  const selected = filteredEntries[selectedIndex];
  const previousEntry = selected && filteredEntries[selectedIndex - 1];
  const nextEntry = selected && filteredEntries[selectedIndex + 1];
  const clientPage = selected?.collection === "client" && selected.pages.length === 1 ? selected.pages[0] : undefined;
  const clientSizing = clientPage ? {
    "--client-aspect-ratio": clientPage.width / clientPage.height,
    "--client-image-height": `${clientPage.height}px`,
  } as CSSProperties : undefined;
  const titleParts = selected?.series ? /^(.+?)\s+[-–]\s+(.+)$/u.exec(selected.title) : null;
  const author = titleParts?.[1];
  const displayTitle = titleParts?.[2] ?? selected?.title ?? "웹툰";
  const imageUrl = originalUrls[visiblePage];
  const originalUrl = selected && imageUrl?.startsWith("blob:")
    ? `/webtoons/original/?${new URLSearchParams({ id: selected.id, language: selected.language, page: String(visiblePage + 1) })}`
    : imageUrl;

  useBodyScrollLock(selectedId !== null);

  function cancelPendingHover() {
    window.clearTimeout(hoverTimer.current);
  }

  function scheduleHover(pointerType: string, entry: WebtoonEntry | undefined) {
    if (pointerType !== "mouse") return;
    cancelPendingHover();
    if (!entry) return;
    hoverTimer.current = window.setTimeout(() => {
      void preloadWebtoon(entry.id, entry.language);
    }, hoverDelayMs);
  }

  useEffect(() => cancelPendingHover, [filteredEntries]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const stage = stageRef.current;
    if (!dialog || !stage) return;

    const scrollReader = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY) return;
      // Leave scrolling over the artwork to the browser, including trackpad momentum.
      if (event.composedPath().includes(stage) || stage.scrollHeight <= stage.clientHeight) return;

      // In a short window, let the controls scroll into view first.
      const footer = event.target instanceof Element ? event.target.closest("footer") : null;
      if (footer && (event.deltaY < 0 ? footer.scrollTop > 0 : footer.scrollTop + footer.clientHeight < footer.scrollHeight)) return;

      const unit = event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? stage.clientHeight
        : event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? Number.parseFloat(getComputedStyle(stage).lineHeight) || 16
          : 1;
      event.preventDefault();
      stage.scrollBy({ top: event.deltaY * unit, behavior: "instant" });
    };

    dialog.addEventListener("wheel", scrollReader, { passive: false });
    return () => dialog.removeEventListener("wheel", scrollReader);
  }, []);

  function toggleFilterValue(key: keyof FilterState, value: string) {
    setSelectedFilters((current) => ({
      ...current,
      [key]: toggleSelectedValue(current[key], value),
    }));
  }

  function selectWebtoon(entry: WebtoonEntry | undefined) {
    cancelPendingHover();
    if (!entry) return;
    setSelectedId(entry.id);
    setVisiblePage(0);
    setOriginalUrls({});
    stageRef.current?.scrollTo({ left: 0, top: 0, behavior: "instant" });
  }

  function updateVisiblePage() {
    const stage = stageRef.current;
    const pages = stage?.firstElementChild?.children;
    if (!stage || !pages || pages.length < 2) return;

    const viewport = stage.getBoundingClientRect();
    let bestPage = 0;
    let mostVisible = 0;
    for (let index = 0; index < pages.length; index++) {
      const page = pages[index].getBoundingClientRect();
      const visibleHeight = Math.min(page.bottom, viewport.bottom) - Math.max(page.top, viewport.top);
      if (visibleHeight > mostVisible) {
        mostVisible = visibleHeight;
        bestPage = index;
      }
    }
    setVisiblePage(bestPage);
  }

  return (
    <>
      <section className="mt-8 flex flex-col gap-3 rounded-md border border-[#343844] bg-[#171a21] p-4 lg:flex-row lg:items-end lg:justify-between" aria-label="웹툰 검색 및 분류">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
          <label className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-sm font-bold text-white">웹툰 검색</span>
            <SearchInput value={query} onChange={(event) => setQuery(event.target.value)} ariaLabel="웹툰 검색" />
          </label>
          <div className="flex items-end gap-3 sm:shrink-0">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:w-40 sm:flex-none">
              <span className="text-sm font-bold text-white">조건 필터</span>
              <FilterDialog activeCount={activeFilterCount} onReset={() => setSelectedFilters(createEmptyFilters())}>
                {filterSections.filter((section) => section.options.length > 0).map((section) => (
                  <section key={section.key} aria-label={`웹툰 ${section.title}`}>
                    <FilterSectionHeading>{section.title}</FilterSectionHeading>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {section.options.map(({ value, label }) => (
                        <FilterOptionButton
                          key={value}
                          selected={selectedFilters[section.key].includes(value)}
                          onClick={() => toggleFilterValue(section.key, value)}
                        >{label}</FilterOptionButton>
                      ))}
                    </div>
                  </section>
                ))}
              </FilterDialog>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between gap-3 lg:justify-end">
          <CollectionSortButtons label="웹툰" value={sortMode} onChange={setSortMode} />
          <div aria-live="polite" aria-atomic="true">
            <ListResultCount label="웹툰" count={filteredEntries.length} total={entries.length} />
          </div>
        </div>
      </section>

      {filteredEntries.length ? (
        <TileImageGrid as="ul" className={styles.grid} aria-label="웹툰 목록">
          {filteredEntries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                className={styles.card}
                aria-haspopup="dialog"
                aria-label={`${entry.title} · ${languageLabels.get(entry.language)} 보기`}
                onPointerEnter={(event) => scheduleHover(event.pointerType, entry)}
                onPointerLeave={cancelPendingHover}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  selectWebtoon(entry);
                  dialogRef.current?.showModal();
                }}
              >
                <WebtoonImage page={entry} entry={entry} />
                <span className={styles.caption}>
                  <span>{entry.title}</span>
                  <span className={styles.badges}>
                    <span className={styles.badge}>{languageLabels.get(entry.language)}</span>
                    <span className={styles.badge}>{collectionLabels.get(entry.collection)}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </TileImageGrid>
      ) : (
        <div className={styles.empty} role="status">
          <p>검색 조건에 맞는 웹툰이 없습니다.</p>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className={clientPage ? `${styles.dialog} ${styles.clientDialog}` : styles.dialog}
        style={clientSizing}
        aria-labelledby={titleId}
        onClose={() => {
          cancelPendingHover();
          setSelectedId(null);
          triggerRef.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            selectWebtoon(event.key === "ArrowLeft" ? previousEntry : nextEntry);
          }
        }}
      >
        <header className={styles.dialogHeader}>
          <div className={styles.dialogHeading}>
            <div className={styles.dialogTitle}>
              <h2 id={titleId}>{displayTitle}</h2>
              {author ? <p className={styles.dialogAuthor}>{author}</p> : null}
            </div>
            {selected ? <span className={styles.badge}>{languageLabels.get(selected.language)}</span> : null}
            {selected ? <span className={styles.badge}>{collectionLabels.get(selected.collection)}</span> : null}
          </div>
          <button type="button" className={styles.button} onClick={() => dialogRef.current?.close()}>닫기</button>
        </header>
        <div ref={stageRef} className={styles.stage} tabIndex={0} aria-label="웹툰 이미지" onScroll={updateVisiblePage}>
          {selected ? (
            <div key={selected.id} className={styles.pages}>
              {selected.pages.map((page, index) => (
                <WebtoonImage
                  key={`${selected.id}:${index}`}
                  page={page}
                  entry={selected}
                  number={index + 1}
                  label={selected.pages.length > 1 ? `${selected.title} ${index + 1}페이지` : selected.title}
                  reader
                  eager={index === 0}
                  onReady={(url) => setOriginalUrls((current) => current[index] === url ? current : { ...current, [index]: url })}
                />
              ))}
            </div>
          ) : null}
        </div>
        <footer className={styles.dialogFooter}>
          <div className={styles.controls}>
            <div className={styles.pager} aria-label="웹툰 이동">
              <button
                type="button" className={styles.button} disabled={!previousEntry} aria-label="이전 웹툰"
                onPointerEnter={(event) => scheduleHover(event.pointerType, previousEntry)}
                onPointerLeave={cancelPendingHover}
                onClick={() => selectWebtoon(previousEntry)}
              >이전</button>
              <span aria-live="polite" aria-atomic="true">{selectedIndex + 1} / {filteredEntries.length}</span>
              <button
                type="button" className={styles.button} disabled={!nextEntry} aria-label="다음 웹툰"
                onPointerEnter={(event) => scheduleHover(event.pointerType, nextEntry)}
                onPointerLeave={cancelPendingHover}
                onClick={() => selectWebtoon(nextEntry)}
              >다음</button>
            </div>
            {originalUrl ? (
              <a className={`${styles.button} ${styles.originalLink}`} href={originalUrl} target="_blank" rel="noopener noreferrer">
                원본 보기<span className="sr-only"> (새 탭)</span>
              </a>
            ) : (
              <button type="button" className={`${styles.button} ${styles.originalLink}`} disabled>원본 보기</button>
            )}
          </div>
        </footer>
      </dialog>
    </>
  );
}
