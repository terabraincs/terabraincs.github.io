import assert from "node:assert/strict";
import test from "node:test";
import { createSearchMatcher } from "./search.ts";

test("한글 초성 19개와 각 음절 범위의 양 끝을 구분한다", () => {
  const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  for (const [index, char] of [...initials].entries()) {
    const matches = createSearchMatcher(char);
    const start = 0xac00 + index * 588;
    for (const offset of [-1, 0, 587, 588]) {
      assert.equal(matches(String.fromCharCode(start + offset)), offset === 0 || offset === 587, char);
    }
  }
});

test("초성, 일부 음절, 띄어쓰기, 영문과 숫자를 함께 검색한다", () => {
  for (const term of ["ㅇㅁㄴ", "ᄋᄆᄂ", "유ㅁㄴ", "ㅁ나", "ㅇ ㅁ ㄴ"]) {
    assert.ok(createSearchMatcher(term)("각성 유미나"), term);
  }
  assert.ok(createSearchMatcher("ㅍㄹㅅㄷ")("펜릴 소대"));
  assert.ok(createSearchMatcher("sr ㅇㅁㄴ #1")("SR 유미나 #1"));
  assert.equal(createSearchMatcher("ㄱ")("까치"), false);
  assert.equal(createSearchMatcher("ㅇㅁㄴ")(["유미", "나"]), false);
});

test("일반 검색, 빈 검색, 특수문자 검색을 유지한다", () => {
  const fields = ["유미나", "NKM_UNIT_C_YOO_MI_NA", 127, undefined];
  for (const term of ["  ", "유미", "yoo_mi", "127", "１２７"]) {
    assert.ok(createSearchMatcher(term)(fields), term);
  }
  assert.equal(createSearchMatcher("ㅇ.*ㄴ")(fields), false);
  assert.ok(createSearchMatcher("[ㅇㅁㄴ]")("[유미나]"));
});
