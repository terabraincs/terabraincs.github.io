import type { BirthdayProfile } from "./birthdayCalendar";

export type HomeBirthday = Pick<BirthdayProfile, "name" | "href" | "detailUrl" | "portrait" | "occasion" | "month" | "day">;

const dayMs = 86_400_000;
const koreaOffsetMs = 9 * 3_600_000;

export function koreanDate(now = Date.now()) {
  return new Date(now + koreaOffsetMs).toISOString().slice(0, 10);
}

// Both arguments are calendar dates (YYYY-MM-DD), independent of the browser's timezone.
export function dDay(today: string, event: string) {
  const difference = (Date.parse(today) - Date.parse(event)) / dayMs;
  if (difference === 0) return "D-Day";
  return difference > 0 ? `D+${difference}` : `D${difference}`;
}

export function birthdayWeek(today: string, birthdays: HomeBirthday[]) {
  const center = Date.parse(today);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(center + (index - 3) * dayMs);
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    return {
      date: date.toISOString().slice(0, 10),
      people: birthdays.filter(person => person.month === month && person.day === day),
    };
  });
}
