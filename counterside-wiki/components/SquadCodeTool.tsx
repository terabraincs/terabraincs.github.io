"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import CharacterSearchList, { CharacterCollectionCard } from "@/components/CharacterSearchList";
import OperatorSearchList, { OperatorCollectionCard } from "@/components/OperatorSearchList";
import ShipSearchList, { ShipCollectionCard } from "@/components/ShipSearchList";
import { FilterOptionButton } from "@/components/FilterControls";
import type { SquadCatalog } from "@/lib/squadCatalog";
import { decodeSquadCode, encodeSquadCode, type SquadFormation } from "@/lib/squadCode";
import { useBodyScrollLock } from "@/lib/useDialogEffects";
import styles from "./SquadCodeTool.module.css";

type Picker = { kind: "unit"; index: number } | { kind: "ship" | "operator" };
type Notice = { kind: "error" | "success"; text: string };
type Confirmation = "reset" | "shrink";

const kindLabels = { unit: "사원", ship: "함선", operator: "오퍼레이터" };
const emptyFormation = (size = 8): SquadFormation => ({ shipId: 0, operatorId: 0, unitIds: Array(size).fill(0), leaderIndex: -1 });

function swapSlots(formation: SquadFormation, first: number, second: number): SquadFormation {
  const unitIds = [...formation.unitIds];
  [unitIds[first], unitIds[second]] = [unitIds[second], unitIds[first]];
  const leaderIndex = formation.leaderIndex === first ? second : formation.leaderIndex === second ? first : formation.leaderIndex;
  return { ...formation, unitIds, leaderIndex };
}

function EmptySlot({ kind, entryId, label, nameBadge, onClick }: {
  kind: Picker["kind"];
  entryId: number;
  label: string;
  nameBadge?: ReactNode;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button type="button" className={`${styles.emptyChoice} ${kind === "ship" ? styles.emptyShip : ""}`} aria-label={label} aria-haspopup="dialog" onClick={onClick}>
      <span className={styles.emptyArtwork} aria-hidden="true">{entryId ? "?" : "+"}</span>
      <span className={styles.caption}>
        <span className={styles.nameRow}>
          <span className={styles.name}>{entryId ? `알 수 없는 ${kindLabels[kind]}` : `${kindLabels[kind]} 선택`}</span>
          {nameBadge}
        </span>
        <span className={styles.subtitle}>{entryId ? `ID ${entryId}` : "선택하여 편성"}</span>
      </span>
    </button>
  );
}

function FormationCard({ children, leaderAction, removeLabel, onRemove }: {
  children: ReactNode;
  leaderAction?: ReactNode;
  removeLabel: string;
  onRemove?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={cardRef} className={styles.cardSlot}>
      <div className={styles.placedCard}>{children}</div>
      {leaderAction || onRemove ? (
        <div className={styles.cardActions}>
          {leaderAction}
          {onRemove ? (
            <button type="button" className={styles.removeButton} aria-label={removeLabel} onClick={() => {
              onRemove();
              requestAnimationFrame(() => cardRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')?.focus({ preventScroll: true }));
            }}>해제</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function SquadCodeTool({ catalog }: { catalog: SquadCatalog }) {
  const [formation, setFormation] = useState<SquadFormation>(() => emptyFormation());
  const [inputCode, setInputCode] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const pickerRef = useRef<HTMLDialogElement>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const outputRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const unitMap = useMemo(() => new Map(catalog.units.map((entry) => [entry.id, entry])), [catalog.units]);
  const shipMap = useMemo(() => new Map(catalog.ships.map((entry) => [entry.id, entry])), [catalog.ships]);
  const operatorMap = useMemo(() => new Map(catalog.operators.map((entry) => [entry.id, entry])), [catalog.operators]);
  const characterCards = useMemo(() => new Map(catalog.lists.characters.map((entry) => [entry.unitId, entry])), [catalog.lists.characters]);
  const ship = shipMap.get(catalog.shipIdAliases[String(formation.shipId)] ?? formation.shipId);
  const operator = operatorMap.get(formation.operatorId);
  const shipCard = catalog.lists.ships.find((entry) => entry.href === ship?.href);
  const operatorCard = catalog.lists.operators.find((entry) => entry.href === operator?.href);
  const isRaid = formation.unitIds.length === 16;
  const unitCount = formation.unitIds.filter(Boolean).length;
  const hasFormation = Boolean(formation.shipId || formation.operatorId || unitCount);
  const unknownCount = formation.unitIds.filter((unitId) => unitId && !unitMap.has(unitId)).length
    + (formation.shipId && !ship ? 1 : 0) + (formation.operatorId && !operator ? 1 : 0);
  const generated = useMemo(() => {
    try { return { code: encodeSquadCode(formation), error: "" }; }
    catch (error) { return { code: "", error: error instanceof Error ? error.message : "코드를 생성하지 못했습니다." }; }
  }, [formation]);

  useBodyScrollLock(picker !== null || confirmation !== null);
  useEffect(() => {
    if (picker) pickerRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  }, [picker]);

  function updateFormation(next: SquadFormation) {
    setFormation(next);
    setNotice(null);
  }

  function openPicker(next: Picker, trigger: HTMLElement) {
    triggerRef.current = trigger;
    setPicker(next);
    pickerRef.current?.showModal();
  }

  function selectEntry(entryId: number) {
    if (!picker) return;
    if (picker.kind === "unit") {
      if (formation.unitIds[picker.index] === entryId) {
        pickerRef.current?.close();
        return;
      }
      const currentIndex = formation.unitIds.findIndex((unitId, index) => unitId === entryId && index !== picker.index);
      if (currentIndex >= 0) {
        updateFormation(swapSlots(formation, currentIndex, picker.index));
      } else {
        const unitIds = [...formation.unitIds];
        unitIds[picker.index] = entryId;
        updateFormation({ ...formation, unitIds });
      }
    } else {
      updateFormation({ ...formation, [picker.kind === "ship" ? "shipId" : "operatorId"]: entryId });
    }
    pickerRef.current?.close();
  }

  function removeUnit(index: number) {
    const unitIds = [...formation.unitIds];
    unitIds[index] = 0;
    updateFormation({ ...formation, unitIds, leaderIndex: formation.leaderIndex === index ? -1 : formation.leaderIndex });
  }

  function askConfirmation(value: Confirmation, trigger: HTMLElement) {
    triggerRef.current = trigger;
    setConfirmation(value);
    confirmRef.current?.showModal();
  }

  function changeSize(size: number, trigger: HTMLElement) {
    if (size === formation.unitIds.length) return;
    if (size === 8 && formation.unitIds.slice(8).some(Boolean)) {
      askConfirmation("shrink", trigger);
      return;
    }
    updateFormation({
      ...formation,
      unitIds: Array.from({ length: size }, (_, index) => formation.unitIds[index] ?? 0),
      leaderIndex: formation.leaderIndex < size ? formation.leaderIndex : -1,
    });
  }

  function confirmAction() {
    if (confirmation === "reset") {
      updateFormation(emptyFormation(formation.unitIds.length));
      setInputCode("");
    } else if (confirmation === "shrink") {
      updateFormation({ ...formation, unitIds: formation.unitIds.slice(0, 8), leaderIndex: formation.leaderIndex < 8 ? formation.leaderIndex : -1 });
    }
    confirmRef.current?.close();
  }

  function importCode() {
    try {
      const imported = decodeSquadCode(inputCode);
      setFormation(imported);
      setNotice({ kind: "success", text: `${imported.unitIds.length === 16 ? "레이드" : "일반"} 소대를 불러왔습니다.` });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "소대 코드를 불러오지 못했습니다." });
    }
  }

  async function copyCode() {
    if (!generated.code) return;
    try {
      await navigator.clipboard.writeText(generated.code);
      setNotice({ kind: "success", text: "소대 코드를 복사했습니다." });
    } catch {
      outputRef.current?.focus();
      outputRef.current?.select();
      setNotice({ kind: "error", text: "자동 복사를 사용할 수 없어 코드를 선택했습니다. 직접 복사해주세요." });
    }
  }

  function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
  }

  function restoreFocus() {
    triggerRef.current?.focus({ preventScroll: true });
  }

  function closeOnEscape(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Escape") return;
    // Search inputs can consume Escape to clear text before the dialog closes.
    event.preventDefault();
    event.currentTarget.close();
  }

  function selectionLabel(entry: { name: string; title: string }, position = -1) {
    return `${entry.title ? `${entry.title} ` : ""}${entry.name} 선택${position >= 0 ? `, ${position + 1}번 배치 중` : ""}`;
  }

  return (
    <section className={styles.tool} aria-labelledby={`${id}-title`}>
      <div className={styles.heading}>
        <div>
          <h2 id={`${id}-title`}>소대 편성</h2>
          <p>소대를 편성하거나 인게임에서 복사한 코드를 불러올 수 있습니다.</p>
        </div>
        <button type="button" className={styles.button} disabled={!hasFormation && !inputCode} onClick={(event) => askConfirmation("reset", event.currentTarget)}>전체 초기화</button>
      </div>

      <div className={styles.editor}>
        <div className={styles.toolbar}>
          <div className={styles.modeButtons} role="group" aria-label="소대 종류">
            <FilterOptionButton selected={!isRaid} onClick={(event) => changeSize(8, event.currentTarget)}>일반 · 8칸</FilterOptionButton>
            <FilterOptionButton selected={isRaid} onClick={(event) => changeSize(16, event.currentTarget)}>레이드 · 16칸</FilterOptionButton>
          </div>
          <span className={styles.count}>사원 {unitCount} / {formation.unitIds.length}</span>
        </div>

        <div className={styles.formationPreview}>
          <div className={styles.supportGrid}>
            {([{ kind: "ship", entry: ship, entryId: formation.shipId }, { kind: "operator", entry: operator, entryId: formation.operatorId }] as const).map(({ kind, entry, entryId }) => (
              <div className={styles.supportSlot} key={kind}>
                <div className={styles.slotHeading}><h3>{kindLabels[kind]}</h3></div>
                <FormationCard removeLabel={`${kindLabels[kind]} 해제`} onRemove={entryId ? () => updateFormation({ ...formation, [kind === "ship" ? "shipId" : "operatorId"]: 0 }) : undefined}>
                  {kind === "ship" && shipCard ? (
                    <ShipCollectionCard ship={shipCard} selectionHasPopup="dialog" selectionLabel={`함선 ${shipCard.name} 교체`} onSelect={(event) => openPicker({ kind }, event.currentTarget)} />
                  ) : kind === "operator" && operatorCard ? (
                    <OperatorCollectionCard operator={operatorCard} selectionHasPopup="dialog" selectionLabel={`오퍼레이터 ${operatorCard.name} 교체`} onSelect={(event) => openPicker({ kind }, event.currentTarget)} />
                  ) : (
                    <EmptySlot kind={kind} entryId={entryId} label={`${kindLabels[kind]} ${entryId ? `${entry?.name ?? `ID ${entryId}`} 교체` : "선택"}`} onClick={(event) => openPicker({ kind }, event.currentTarget)} />
                  )}
                </FormationCard>
              </div>
            ))}
          </div>

          <ol className={styles.unitGrid} aria-label="사원 편성">
            {formation.unitIds.map((unitId, index) => {
              const entry = characterCards.get(unitId);
              const isLeader = formation.leaderIndex === index;
              const leaderBadge = isLeader ? <span className={styles.leaderBadge}>리더</span> : undefined;
              return (
                <li className={styles.unitSlot} key={index}>
                  <div className={styles.slotHeading}>
                    <span className={styles.slotNumber}>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <FormationCard
                    removeLabel={`${index + 1}번 사원 해제`}
                    onRemove={unitId ? () => removeUnit(index) : undefined}
                    leaderAction={unitId ? (
                      <button type="button" className={`${styles.leaderButton} ${isLeader ? styles.selected : ""}`} aria-label={`${index + 1}번 사원 리더 ${isLeader ? "해제" : "선택"}`} aria-pressed={isLeader} onClick={() => updateFormation({ ...formation, leaderIndex: isLeader ? -1 : index })}>리더</button>
                    ) : undefined}
                  >
                    {entry ? (
                      <CharacterCollectionCard character={entry} nameBadge={leaderBadge} selected={isLeader} selectionHasPopup="dialog" selectionLabel={`${index + 1}번 사원 ${entry.name} 교체`} onSelect={(event) => openPicker({ kind: "unit", index }, event.currentTarget)} />
                    ) : (
                      <EmptySlot kind="unit" entryId={unitId} nameBadge={leaderBadge} label={`${index + 1}번 사원 ${unitId ? `ID ${unitId} 교체` : "선택"}`} onClick={(event) => openPicker({ kind: "unit", index }, event.currentTarget)} />
                    )}
                  </FormationCard>
                </li>
              );
            })}
          </ol>
        </div>
        {unknownCount > 0 ? <p className={styles.note} role="status">목록에서 찾지 못한 항목 {unknownCount}개가 있습니다. 해당 ID는 코드에 그대로 유지됩니다.</p> : null}
      </div>

      <div className={styles.codeGrid}>
        <div className={styles.codePanel}>
          <label htmlFor={`${id}-input`}>소대 코드 입력</label>
          <textarea id={`${id}-input`} value={inputCode} onChange={(event) => { setInputCode(event.target.value); setNotice(null); }} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="복사한 소대 코드를 입력해주세요." rows={4} />
          <button type="button" className={styles.button} disabled={!inputCode.trim()} onClick={importCode}>불러오기</button>
        </div>
        <div className={styles.codePanel}>
          <label htmlFor={`${id}-output`}>현재 소대 코드</label>
          <textarea ref={outputRef} id={`${id}-output`} value={generated.code} readOnly spellCheck={false} placeholder="편성을 선택하면 코드가 표시됩니다." rows={4} />
          <button type="button" className={`${styles.button} ${styles.primaryButton}`} disabled={!generated.code} onClick={copyCode}>코드 복사</button>
          {hasFormation && generated.error ? <p className={styles.error}>{generated.error}</p> : null}
        </div>
      </div>
      {notice ? <p className={`${styles.notice} ${notice.kind === "error" ? styles.error : ""}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</p> : null}

      <dialog ref={pickerRef} className={styles.pickerDialog} aria-labelledby={`${id}-picker-title`} onClick={closeOnBackdrop} onKeyDown={closeOnEscape} onClose={() => { setPicker(null); restoreFocus(); }}>
        <div className={styles.dialogHeader}>
          <h2 id={`${id}-picker-title`}>{picker?.kind === "unit" ? `${picker.index + 1}번 사원 선택` : `${kindLabels[picker?.kind ?? "unit"]} 선택`}</h2>
          <button type="button" className={styles.button} onClick={() => pickerRef.current?.close()}>닫기</button>
        </div>
        {picker?.kind === "unit" ? <p className={styles.pickerHint}>이미 배치한 사원을 선택하면 두 자리의 사원이 서로 바뀝니다.</p> : null}
        {picker ? <div className={styles.pickerBody}>
          {picker.kind === "unit" ? (
            <CharacterSearchList
              characters={catalog.lists.characters}
              selection={{
                onSelect: (entry) => { if (entry.unitId) selectEntry(entry.unitId); },
                isSelected: (entry) => formation.unitIds[picker.index] === entry.unitId,
                getBadge: (entry) => {
                  const position = formation.unitIds.indexOf(entry.unitId ?? -1);
                  return position >= 0 ? `${position + 1}번 배치 중` : undefined;
                },
                getLabel: (entry) => selectionLabel(entry, formation.unitIds.indexOf(entry.unitId ?? -1)),
              }}
            />
          ) : picker.kind === "ship" ? (
            <ShipSearchList
              ships={catalog.lists.ships}
              selection={{
                onSelect: (entry) => {
                  const item = catalog.ships.find((item) => item.href === entry.href);
                  if (item) selectEntry(item.id);
                },
                isSelected: (entry) => ship?.href === entry.href,
                getBadge: (entry) => ship?.href === entry.href ? "선택 중" : undefined,
                getLabel: selectionLabel,
              }}
            />
          ) : (
            <OperatorSearchList
              operators={catalog.lists.operators}
              selection={{
                onSelect: (entry) => {
                  const item = catalog.operators.find((item) => item.href === entry.href);
                  if (item) selectEntry(item.id);
                },
                isSelected: (entry) => operator?.href === entry.href,
                getBadge: (entry) => operator?.href === entry.href ? "선택 중" : undefined,
                getLabel: selectionLabel,
              }}
            />
          )}
        </div> : null}
      </dialog>

      <dialog ref={confirmRef} className={styles.confirmDialog} aria-labelledby={`${id}-confirm-title`} aria-describedby={`${id}-confirm-description`} onClick={closeOnBackdrop} onKeyDownCapture={closeOnEscape} onClose={() => { setConfirmation(null); restoreFocus(); }}>
        <h2 id={`${id}-confirm-title`}>{confirmation === "reset" ? "소대를 초기화할까요?" : "일반 소대로 전환할까요?"}</h2>
        <p id={`${id}-confirm-description`}>{confirmation === "reset" ? "현재 편성과 입력한 코드가 모두 지워집니다." : "9~16번 사원이 편성에서 해제됩니다. 1~8번 사원과 함선, 오퍼레이터는 유지됩니다."}</p>
        <div className={styles.confirmActions}>
          <button type="button" className={styles.button} autoFocus onClick={() => confirmRef.current?.close()}>취소</button>
          <button type="button" className={`${styles.button} ${styles.primaryButton}`} onClick={confirmAction}>{confirmation === "reset" ? "초기화" : "전환"}</button>
        </div>
      </dialog>
    </section>
  );
}
