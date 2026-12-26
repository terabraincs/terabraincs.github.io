import assert from "node:assert/strict";
import test from "node:test";
import {
  getStoryDialogueWidth,
  layoutStoryDialogue,
  layoutStoryStageTitle,
  layoutStoryTextRuns,
  STORY_LOG_TEXT_WIDTH,
  STORY_SPEAKER_TEXT_WIDTH,
} from "./storyDialogueLayout.ts";
import { parseStoryStageDescription } from "./storyStageDescription.ts";

function visibleText(parts, visible = Infinity) {
  return parts.filter(part => part.start < visible).map(part =>
    (part.breakBefore ? "\n" : "") + part.characters.slice(0, visible - part.start).join("")
  ).join("");
}

test("일반 대사의 폭은 가로로 긴 화면에서만 늘어난다", () => {
  assert.equal(getStoryDialogueWidth(1024, 768), 1320);
  assert.equal(getStoryDialogueWidth(1280, 720), 1320);
  assert.equal(getStoryDialogueWidth(2560, 1080), 1960);
});

test("어절 전체를 기준으로 다음 줄 첫 글자를 정하고 타이핑 인덱스는 그대로 둔다", () => {
  const parts = layoutStoryDialogue("가나 <color=#ff3636>다라</color>마", 144);
  assert.equal(visibleText(parts, 3), "가나 ");
  assert.equal(visibleText(parts, 4), "가나 \n다");
  assert.equal(visibleText(parts), "가나 \n다라마");
  assert.equal(parts.find(part => part.start === 3).style.color, "#ff3636");
  assert.equal(visibleText(layoutStoryDialogue("가나 다라마", 240)), "가나 다라마");
});

test("긴 단어와 굵은 글자는 원본 글자 폭과 굵기별 자간을 사용한다", () => {
  assert.equal(visibleText(layoutStoryDialogue("가나다라마바", 100)), "가나다\n라마바");
  assert.equal(visibleText(layoutStoryDialogue("가나다라", 135)), "가나다라");
  assert.equal(visibleText(layoutStoryDialogue("<b>가나다라</b>", 135)), "가나다\n라");
});

test("개행과 연속 공백은 실제 글자로 세고 일반 대사와 기록의 줄 제한을 구분한다", () => {
  const value = "가  나\n\n다\n라";
  const parts = layoutStoryDialogue(value, 1320);
  assert.equal(visibleText(parts, 5), "가  나\n");
  assert.equal(visibleText(parts), "가  나\n\n다");
  assert.equal(visibleText(layoutStoryDialogue(value, STORY_LOG_TEXT_WIDTH, "log")), value);
  assert.equal(visibleText(layoutStoryDialogue("", 1320)), "");
});

test("폰트에 없는 글자와 다른 크기의 서식은 기존 브라우저 표시 경로에 넘긴다", () => {
  assert.equal(layoutStoryDialogue("가\u{10ffff}", 1320), null);
  assert.equal(layoutStoryDialogue("<size=44>나</size>", 1320), null);
});

test("화자명은 긴 이름과 색상 사이의 공백을 유지하고 자동으로 줄을 나누지 않는다", () => {
  const value = "<color=#ffd34c>리플레이서 폰 분열체</color>";
  const parts = layoutStoryDialogue(value, STORY_SPEAKER_TEXT_WIDTH, "speaker");
  assert.equal(visibleText(parts), "리플레이서 폰 분열체");
  assert.equal(parts.filter(part => part.space).length, 2);
  assert.ok(parts.every(part => part.style.color === "#ffd34c"));
});

test("일반 작전 제목은 TMP의 0.05 단위로 맞추고 짧은 이름은 그대로 둔다", () => {
  for (const floor of ["저층부", "중층부", "상층부"]) {
    const title = `제프티 바이오테크 본사 ${floor}`;
    const layout = layoutStoryStageTitle(title, "battle");
    assert.equal(layout.fontSize, 34.55);
    assert.equal(layoutStoryStageTitle(title, "story").fontSize, 36.05);
    assert.equal(visibleText(layout.parts), title);
  }
  assert.equal(layoutStoryStageTitle("교복, 고양이, 그리고 침식체", "battle").fontSize, 38.35);
  assert.equal(layoutStoryStageTitle("프롤로그", "story").fontSize, 40);
  assert.equal(visibleText(layoutStoryStageTitle("", "story").parts), "");
});

test("작전 설명에서는 6자리 색상만 해석하고 강조와 줄바꿈은 함께 유지한다", () => {
  const value = "가 <color=#Ff3636>나 다</color>\n\n라\n마\n바";
  const runs = parseStoryStageDescription(value).map(({ text, color }, index) => ({
    index, characters: Array.from(text), style: { color },
  }));
  for (const width of [440, 460]) {
    const parts = layoutStoryTextRuns(runs, width, "description");
    assert.equal(visibleText(parts), "가 나 다\n\n라\n마\n바");
    assert.equal(parts.filter(part => part.style.color === "#Ff3636").length, 3);
  }
  const literal = "<b>가</b> <color=#ff3636cc>나</color>";
  assert.deepEqual(parseStoryStageDescription(literal), [{ text: literal }]);
});
