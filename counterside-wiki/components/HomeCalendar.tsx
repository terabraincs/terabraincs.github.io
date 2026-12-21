"use client";

import Link from "next/link";
import DetailLink from "@/components/DetailLink";
import Image from "@/components/AssetImage";
import { birthdayWeek, dDay, type HomeBirthday } from "@/lib/calendarDates";
import { useKoreanDate } from "@/lib/useKoreanDate";
import styles from "./HomeCalendar.module.css";

const serviceDates = [
  { label: "출시일", date: "2020-02-04" },
  { label: "서비스 종료일", date: "2026-08-26" },
];

function monthDay(date: string) {
  return date.slice(5).replace("-", ".");
}

export default function HomeCalendar({ birthdays }: { birthdays: HomeBirthday[] }) {
  const today = useKoreanDate();
  const week = today ? birthdayWeek(today, birthdays) : [];
  const entries = week.flatMap(({ date, people }) => people.map(person => ({ date, person })));

  return (
    <div className={styles.panels}>
      <section className={styles.panel} aria-labelledby="service-title">
        <h2 id="service-title" className={styles.heading}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 4v5h5M3.7 8.5a9 9 0 1 1-.4 6M12 7v5l3 2" />
          </svg>
          카운터사이드
        </h2>
        <dl className={styles.dates}>
          {serviceDates.map(({ label, date }) => (
            <div key={date}>
              <dt>{label}</dt>
              <dd><time dateTime={date}>{date.replaceAll("-", ".")}</time></dd>
              <dd className={styles.count}>{today ? dDay(today, date) : "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.panel} aria-labelledby="birthdays-title">
        <div className={styles.header}>
          <h2 id="birthdays-title" className={styles.heading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 20h18M4 20v-8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8M4 14q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0M8 10V7m4 3V7m4 3V7M8 4V3m4 1V2m4 2V3" />
            </svg>
            생일
          </h2>
          <Link href="/tools/birthday-calendar" prefetch={false} className={styles.calendarLink}>
            달력 보기
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </Link>
        </div>
        <ul className={styles.people} aria-busy={!today}>
          {entries.map(({ date, person }) => (
            <li key={person.href}>
              <DetailLink
                href={person.href}
                detailUrl={person.detailUrl}
                prefetch={false}
                className={styles.person}
                aria-current={date === today ? "date" : undefined}
                title={`${monthDay(date)} · ${person.occasion}`}
              >
                <span className={styles.portrait}>
                  {person.portrait && <Image src={person.portrait} alt="" fill sizes="(max-width: 639px) 76px, 88px" className="object-cover object-top" />}
                </span>
                <span className={styles.details}>
                  <strong>{person.name}</strong>
                  <time className={styles.countdown} dateTime={date}>{dDay(today, date)}</time>
                </span>
              </DetailLink>
            </li>
          ))}
          {today && !entries.length && <li className={styles.empty}>이 기간에는 생일인 캐릭터가 없어요.</li>}
        </ul>
      </section>
    </div>
  );
}
