"use client";

import { useRef, useState } from "react";
import DetailLink from "@/components/DetailLink";
import Image from "@/components/AssetImage";
import CharacterAwakenCircuit from "@/components/CharacterAwakenCircuit";
import { FilterOptionButton, FilterSectionHeading } from "@/components/FilterControls";
import FilterDialog from "@/components/FilterDialog";
import TileImageGrid from "@/components/TileImageGrid";
import UnitCollectionCard from "@/components/UnitCollectionCard";
import type { BirthdayProfile } from "@/lib/birthdayCalendar";
import { calendarDays } from "@/lib/birthdayCalendarFilters";
import { toggleSelectedValue } from "@/lib/listFilters";
import { useBodyScrollLock } from "@/lib/useDialogEffects";
import { useKoreanDate } from "@/lib/useKoreanDate";
import styles from "./BirthdayCalendar.module.css";

const types = [
  ["카운터", "COUNTER"], ["솔저", "SOLDIER"], ["메카닉", "MECHANIC"], ["오퍼레이터", "OPERATOR"],
];
const allTypes = types.map(([name]) => name);
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const yearRange = 25;

function Portrait({ profile }: { profile: BirthdayProfile }) {
  return (
    <span className={styles.portrait}>
      {profile.portrait && <Image src={profile.portrait} alt="" fill sizes="52px" className="object-cover object-top" />}
    </span>
  );
}

function VariantLabel({ person, profiles }: { person: BirthdayProfile; profiles: BirthdayProfile[] }) {
  const others = profiles.filter(other => other !== person && other.name === person.name);
  if (!others.length) return null;
  const label = others.some(other => other.title === person.title) ? person.type : person.title;
  return <span className="block text-xs text-[#b3bbca]">{label}</span>;
}

function CalendarDay({ day, month, today, profiles }: {
  day: number;
  month: number;
  today: boolean;
  profiles: BirthdayProfile[];
}) {
  return (
    <div className={styles.day} aria-current={today ? "date" : undefined}>
      <span className={styles.date}>{day}</span>
      {profiles.map(person => (
        <DetailLink
          key={person.href}
          href={person.href}
          detailUrl={person.detailUrl}
          prefetch={false}
          className={styles.person}
          aria-label={`${month}월 ${day}일 · ${person.type} ${person.title} ${person.name} ${person.occasion}`}
          title={`${person.title} ${person.name} · ${person.type}`}
        >
          <Portrait profile={person} />
          <span className={styles.name}>
            <span className={styles.characterName}>
              <VariantLabel person={person} profiles={profiles} />
              {person.name}
            </span>
            <span className={styles.occasion}>{person.occasion}</span>
          </span>
        </DetailLink>
      ))}
    </div>
  );
}

export default function BirthdayCalendar({ profiles }: { profiles: BirthdayProfile[] }) {
  const today = useKoreanDate();
  const [target, setTarget] = useState<number | null>(null);
  const [enabled, setEnabled] = useState(allTypes);
  const [deduplicate, setDeduplicate] = useState(true);
  const [leapDayOpen, setLeapDayOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useBodyScrollLock(leapDayOpen);
  if (!today) return <div aria-busy="true" className="min-h-[70vh]" />;

  const [thisYear, thisMonth, thisDay] = today.split("-").map(Number);
  const current = thisYear * 12 + thisMonth - 1;
  const cursor = target ?? current;
  const year = Math.floor(cursor / 12);
  const month = cursor % 12 + 1;
  const start = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Math.ceil((start + length) / 7) * 7;
  const days = calendarDays(profiles, enabled, month, deduplicate);
  const leapDay = length === 28 ? days[29] : [];
  const activeFilterCount = allTypes.length - enabled.length + (deduplicate ? 0 : 1);

  function resetFilters() {
    setEnabled(allTypes);
    setDeduplicate(true);
  }

  function openLeapDay() {
    setLeapDayOpen(true);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <div className="mt-6">
      <div className={styles.toolbar}>
        <div className={styles.navigation}>
          <button type="button" aria-label="이전 달" onClick={() => setTarget(cursor - 1)}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="m13 3-7 7 7 7" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
          <h2 className="flex items-center gap-1 text-lg font-black text-white tabular-nums min-[380px]:text-xl sm:text-2xl">
            <select
              aria-label="연도 선택" value={year}
              onChange={event => setTarget(Number(event.target.value) * 12 + month - 1)}
            >
              {Array.from({ length: yearRange * 2 + 1 }, (_, i) => {
                const option = year - yearRange + i;
                return <option key={option} value={option}>{option}년</option>;
              })}
            </select>
            <select
              aria-label="월 선택" value={month}
              onChange={event => setTarget(cursor - month + Number(event.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
            </select>
          </h2>
          <button type="button" aria-label="다음 달" onClick={() => setTarget(cursor + 1)}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="m7 3 7 7-7 7" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
          <button type="button" className="px-2 min-[380px]:px-4" onClick={() => setTarget(null)}>오늘</button>
        </div>
        <div className="flex flex-col sm:w-40">
          <FilterDialog activeCount={activeFilterCount} onReset={resetFilters}>
            <section aria-label="타입">
              <FilterSectionHeading>타입</FilterSectionHeading>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {types.map(([name, icon]) => (
                  <FilterOptionButton
                    key={name}
                    selected={enabled.includes(name)}
                    onClick={() => setEnabled(previous => toggleSelectedValue(previous, name))}
                  >
                    <span className="flex items-center justify-center gap-1.5 whitespace-nowrap max-[360px]:text-xs">
                      <Image src={`/unit/unit_type/NKM_UI_COMMON_UNIT_TYPE_${icon}.png`} alt="" loading="eager" width={22} height={22}
                        className={`h-[22px] w-[22px] shrink-0 object-contain ${enabled.includes(name) ? "brightness-[.25]" : ""}`} />
                      {name}
                    </span>
                  </FilterOptionButton>
                ))}
              </div>
            </section>
            <section aria-label="표시 설정">
              <FilterSectionHeading>표시 설정</FilterSectionHeading>
              <div className="grid sm:grid-cols-2 sm:gap-2">
                <FilterOptionButton
                  aria-label="중복 제거"
                  selected={deduplicate}
                  onClick={() => setDeduplicate(previous => !previous)}
                >
                  중복 제거 <span className="inline-block w-8">{deduplicate ? "ON" : "OFF"}</span>
                </FilterOptionButton>
              </div>
            </section>
          </FilterDialog>
        </div>
      </div>
      <div className={styles.calendar} role="group" aria-label={`${year}년 ${month}월 생일 달력`}>
        {weekdays.map(day => <div key={day} className={styles.weekday}>{day}</div>)}
        {Array.from({ length: cells }, (_, i) => {
          const day = i + 1 - start;
          return day < 1 || day > length ? <div key={i} className={styles.blank} /> : (
            <CalendarDay key={i} day={day} month={month} today={current === cursor && thisDay === day}
              profiles={days[day]} />
          );
        })}
      </div>
      <div className="mt-4 text-sm text-[#9ca3af] empty:hidden" aria-live="polite">
        {!enabled.length && <p>표시할 유형을 선택해 주세요.</p>}
        {leapDay.length > 0 && (
          <button type="button" className={styles.more} aria-haspopup="dialog" onClick={openLeapDay}>
            2월 29일 · 윤년
          </button>
        )}
      </div>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="birthday-title"
        onClose={() => setLeapDayOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#343844] bg-[#111318] px-4 py-4 sm:px-8 sm:py-6">
          <h2 id="birthday-title" className="text-2xl font-black text-white sm:text-3xl">2월 29일 · 윤년</h2>
          <button type="button" className={styles.more} onClick={() => dialog.current?.close()}>닫기</button>
        </header>
        {leapDayOpen && (
          <TileImageGrid className={styles.tiles}>
            {leapDay.map(profile => (
              <UnitCollectionCard
                key={profile.href}
                href={profile.href}
                detailUrl={profile.detailUrl}
                prefetch={false}
                name={profile.name}
                nameSize="large"
                title={profile.title}
                imagePath={profile.imagePath}
                grade={profile.grade}
                gradeColor={profile.gradeColor}
                artworkBackground={profile.isAwakened && <CharacterAwakenCircuit grade={profile.grade} isAwakened />}
                footer={<span className="text-xs font-bold text-[#c7cbd1]">{profile.type}</span>}
              />
            ))}
          </TileImageGrid>
        )}
      </dialog>
    </div>
  );
}
