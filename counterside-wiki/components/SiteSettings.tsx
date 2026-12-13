"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  getDefaultSiteAudioLevels,
  getSiteAudioLevels,
  setSiteAudioLevel,
  siteAudioCategories,
  subscribeToSiteAudio,
  type SiteAudioLevel,
} from "@/lib/siteAudioLevels";
import { registerSiteAudioGesture } from "@/lib/siteMediaVolume";
import { deleteSiteDownloadCache, getSiteDownloadBytes, type SiteDownloadCategory } from "@/lib/siteDownloadCache";
import { formatBytes } from "@/lib/formatBytes";
import styles from "./SiteSettings.module.css";

const labels: Record<SiteAudioLevel, string> = {
  master: "전체",
  bgm: "배경음",
  sfx: "효과음",
  voice: "음성",
  video: "영상",
};

const channelIcons: Record<SiteAudioLevel, string> = {
  master: "M11 5 6 9H3v6h3l5 4V5ZM15 9a4.3 4.3 0 0 1 0 6m3-9a8.6 8.6 0 0 1 0 12",
  bgm: "M9 17V6l11-2v11M9 10l11-2M9 17a3 2 0 1 1-3-2c1.7 0 3 .9 3 2Zm11-2a3 2 0 1 1-3-2c1.7 0 3 .9 3 2Z",
  sfx: "M3 12h3l2-5 3 11 3-14 2 8h5",
  voice: "M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V6ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v2m-3 0h6",
  video: "M3 6h18v12H3zM10 9l5 3-5 3z",
};

const volumeStep = 5;
const dataLabels = { spine: "스파인", story: "스토리", minigame: "미니게임" } satisfies Record<SiteDownloadCategory, string>;
const dataCategories = Object.keys(dataLabels) as SiteDownloadCategory[];

// Audio must still unlock on touch devices on pages without the site header.
export function SiteAudioGesture() {
  useEffect(registerSiteAudioGesture, []);
  return null;
}

export default function SiteSettings({ overlay = false }: { overlay?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const downloadSizeRead = useRef(0);
  const title = useId();
  const levels = useSyncExternalStore(subscribeToSiteAudio, getSiteAudioLevels, getDefaultSiteAudioLevels);
  const [edit, setEdit] = useState<{ category: SiteAudioLevel; text: string } | null>(null);
  const [clearing, setClearing] = useState<SiteDownloadCategory | null>(null);
  const [dataMessage, setDataMessage] = useState("");
  const [downloadSizes, setDownloadSizes] = useState<Partial<Record<SiteDownloadCategory, number | null>>>({});

  function applyValue(category: SiteAudioLevel, text: string) {
    const number = text.trim();
    if (/^[+-]?\d+(?:\.\d+)?$/u.test(number) && Number.isFinite(Number(number))) {
      setSiteAudioLevel(category, Math.round(Number(number)) / 100);
    }
    setEdit(null);
  }

  async function refreshDownloadSizes() {
    const read = ++downloadSizeRead.current;
    const sizes = await Promise.all(dataCategories.map(async category => [
      category, await getSiteDownloadBytes(category).catch(() => null),
    ] as const));
    if (read === downloadSizeRead.current) setDownloadSizes(Object.fromEntries(sizes));
  }

  async function clearDownloads(category: SiteDownloadCategory) {
    if (clearing) return;
    const label = dataLabels[category];
    setClearing(category);
    setDataMessage("");
    try {
      const deleted = await deleteSiteDownloadCache(category);
      setDataMessage(deleted ? `${label} 다운로드 데이터를 삭제했습니다.` : `저장된 ${label} 다운로드 데이터가 없습니다.`);
    } catch {
      setDataMessage(`${label} 다운로드 데이터를 삭제하지 못했습니다.`);
    } finally {
      setClearing(null);
      void refreshDownloadSizes();
    }
  }

  return (
    <div className={overlay ? styles.overlay : styles.settings}>
      <button
        type="button"
        className={styles.trigger}
        aria-label="설정"
        aria-haspopup="dialog"
        title="설정"
        onClick={(event) => {
          event.stopPropagation();
          dialog.current?.showModal();
          void refreshDownloadSizes();
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.5 4.8 10 2h4l.5 2.8 2 .9 2.5-1.4 2 3.5-2.1 1.9v2.6l2.1 1.9-2 3.5-2.5-1.4-2 .9L14 20h-4l-.5-2.8-2-.9L5 17.7l-2-3.5 2.1-1.9V9.7L3 7.8l2-3.5 2.5 1.4 2-.9Z" transform="translate(0 1)" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={title}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        onKeyUp={(event) => event.stopPropagation()}
        onClose={() => setEdit(null)}
      >
        <div className={styles.heading}>
          <h2 id={title}>설정</h2>
          <button type="button" className={styles.close} aria-label="설정 닫기" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <section aria-labelledby={`${title}-audio`}>
          <h3 id={`${title}-audio`} className={styles.sectionTitle}>음량 설정</h3>
          <div className={styles.rows}>
            {(["master", ...siteAudioCategories] as const).map((category) => {
              const value = Math.round(levels[category] * 100);
              const label = labels[category];
              const inputId = `${title}-${category}`;
              const editing = edit?.category === category;
              return (
                <div key={category} className={styles.row} data-master={category === "master"}>
                  <label htmlFor={inputId}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d={channelIcons[category]} />
                    </svg>
                    {label}
                  </label>
                  <div className={styles.adjustment}>
                    <button
                      type="button"
                      className={styles.step}
                      aria-label={`${label} 음량 줄이기`}
                      disabled={value === 0}
                      onClick={() => setSiteAudioLevel(category, (value - volumeStep) / 100)}
                    >
                      −
                    </button>
                    <input
                      id={inputId}
                      className={styles.slider}
                      type="range"
                      min={0}
                      max={100}
                      value={value}
                      aria-valuetext={`${value}%`}
                      style={{ "--volume-fill": `${value}%` } as CSSProperties}
                      onChange={(event) => setSiteAudioLevel(category, event.currentTarget.valueAsNumber / 100)}
                    />
                    <button
                      type="button"
                      className={styles.step}
                      aria-label={`${label} 음량 높이기`}
                      disabled={value === 100}
                      onClick={() => setSiteAudioLevel(category, (value + volumeStep) / 100)}
                    >
                      +
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${label} 음량 직접 입력`}
                    title="클릭해서 직접 입력"
                    className={styles.value}
                    value={editing ? edit.text : String(value)}
                    onFocus={(event) => {
                      setEdit({ category, text: String(value) });
                      event.currentTarget.select();
                    }}
                    onChange={(event) => setEdit({ category, text: event.currentTarget.value })}
                    onBlur={(event) => {
                      if (editing) applyValue(category, event.currentTarget.value);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyValue(category, event.currentTarget.value);
                      } else if (event.key === "Escape" && editing) {
                        event.preventDefault();
                        setEdit(null);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </section>
        <section className={styles.data} aria-labelledby={`${title}-data`}>
          <h3 id={`${title}-data`} className={styles.sectionTitle}>데이터 관리</h3>
          <p className={styles.dataDescription}>이 브라우저에 저장된 다운로드를 삭제합니다. 다시 열면 필요한 파일을 받습니다.</p>
          <div className={styles.dataActions}>
            {dataCategories.map(category => {
              const bytes = downloadSizes[category];
              const sizeId = `${title}-${category}-download-size`;
              return (
                <div key={category} className={styles.dataAction}>
                  <button
                    type="button"
                    className={styles.deleteData}
                    aria-describedby={sizeId}
                    disabled={clearing !== null}
                    onClick={() => void clearDownloads(category)}
                  >
                    {clearing === category ? `${dataLabels[category]} 데이터 삭제 중` : `${dataLabels[category]} 데이터 삭제`}
                  </button>
                  <span id={sizeId} className={styles.dataSize}>
                    {bytes === undefined ? "계산 중…" : bytes === null ? "확인 불가" : formatBytes(bytes)}
                  </span>
                </div>
              );
            })}
          </div>
          <p className={styles.dataStatus} role="status">{dataMessage}</p>
        </section>
      </dialog>
    </div>
  );
}
