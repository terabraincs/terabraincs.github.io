import assert from "node:assert/strict";
import test from "node:test";
import { birthdayWeek, dDay, koreanDate } from "./calendarDates.ts";

test("한국 자정에 날짜와 D-Day가 바뀐다", () => {
  const end = "2026-08-26";
  assert.equal(dDay(koreanDate(Date.parse("2026-08-25T14:59:59Z")), end), "D-1");
  assert.equal(dDay(koreanDate(Date.parse("2026-08-25T15:00:00Z")), end), "D-Day");
  assert.equal(dDay(koreanDate(Date.parse("2026-08-26T15:00:00Z")), end), "D+1");
  assert.equal(dDay("2026-12-17", "2020-02-04"), "D+2508");
  assert.equal(dDay("2026-12-17", end), "D+113");
});

test("연말에 오늘 앞뒤 3일의 양 끝과 같은 날짜의 여러 명을 포함한다", () => {
  const birthdays = [
    { month: 1, day: 3 }, { month: 12, day: 27 }, { month: 1, day: 4 },
    { month: 12, day: 28 }, { month: 12, day: 31 }, { month: 12, day: 31 },
  ];
  const week = birthdayWeek("2026-12-31", birthdays);
  assert.equal(week.length, 7);
  assert.equal(week[0].date, "2026-12-28");
  assert.equal(week[6].date, "2027-01-03");
  assert.deepEqual(week.flatMap(item => item.people), [birthdays[3], birthdays[4], birthdays[5], birthdays[0]]);
});

test("2월 29일은 윤년에만 실제 날짜로 포함한다", () => {
  const leap = [{ month: 2, day: 29 }];
  assert.deepEqual(birthdayWeek("2028-03-01", leap)[2].people, leap);
  assert.deepEqual(birthdayWeek("2027-03-01", leap).flatMap(item => item.people), []);
});
