import type { BirthdayProfile } from "./birthdayCalendar";

export function uniqueProfiles(profiles: BirthdayProfile[]) {
  // Choose one representative for the entire year before selecting the month.
  const people = new Map<string, BirthdayProfile>();
  for (const profile of profiles) {
    const key = profile.name.trim();
    const previous = people.get(key);
    if (!previous || (previous.type === "오퍼레이터" && profile.type !== "오퍼레이터")) {
      people.set(key, profile);
    }
  }
  return people.values();
}

export function calendarDays(profiles: BirthdayProfile[], enabled: string[], month: number, deduplicate: boolean) {
  const filtered = profiles.filter(profile => profile.month > 0 && enabled.includes(profile.type));
  const visible = deduplicate ? uniqueProfiles(filtered) : filtered;
  const days: BirthdayProfile[][] = Array.from({ length: 32 }, () => []);
  for (const profile of visible) {
    if (profile.month === month) days[profile.day].push(profile);
  }
  return days;
}
