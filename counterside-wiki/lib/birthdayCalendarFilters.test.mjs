import assert from "node:assert/strict";
import test from "node:test";
import { calendarDays } from "./birthdayCalendarFilters.ts";

test("중복 제거를 끄면 유형과 이름이 같은 버전도 개별 표시한다", () => {
  const base = { name: "주시윤", type: "카운터", title: "펜릴 소대", month: 12, day: 26 };
  const awakened = { ...base, title: "아라한" };
  const profiles = [base, awakened];
  assert.deepEqual(calendarDays(profiles, ["카운터"], 12, false)[26], profiles);
  assert.deepEqual(calendarDays(profiles, ["카운터"], 12, true)[26], [base]);
});

test("유형 필터를 먼저 적용하고 중복 제거를 켰을 때만 사원을 우선한다", () => {
  const employee = { name: "이수연", type: "카운터", month: 9, day: 9 };
  const operator = { ...employee, type: "오퍼레이터" };
  const profiles = [operator, employee];
  const both = ["카운터", "오퍼레이터"];
  assert.deepEqual(calendarDays(profiles, both, 9, false)[9], profiles);
  assert.deepEqual(calendarDays(profiles, both, 9, true)[9], [employee]);
  assert.deepEqual(calendarDays(profiles, ["오퍼레이터"], 9, true)[9], [operator]);
});

test("중복 제거 여부와 관계없이 날짜가 없는 버전은 제외한다", () => {
  const hidden = { name: "힐데", type: "카운터", month: 0, day: 0 };
  const dated = { ...hidden, month: 12, day: 20 };
  const profiles = [hidden, dated];
  for (const deduplicate of [true, false]) {
    assert.deepEqual(calendarDays(profiles, ["카운터"], 12, deduplicate).flat(), [dated]);
    assert.deepEqual(calendarDays(profiles, ["카운터"], 1, deduplicate).flat(), []);
  }
});
