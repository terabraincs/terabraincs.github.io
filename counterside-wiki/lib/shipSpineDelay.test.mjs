import test from "node:test";
import assert from "node:assert/strict";
import { CharacterSpineEffectDelay } from "./characterSpineEffectDelay.ts";

const host = "SEQUENCE/SHOT_1";
const listeners = ["BEAM", "EXPLOSION", "RAY_SEQ"].map(path => host + "/" + path);
const shot = { type: 8, enabled: true, start: 0.1, target: host, restartTargets: listeners };
const make = (sequence, log) => new CharacterSpineEffectDelay({
  duration: 1, timeScale: 1, gameTimeScale: 1, autoStart: true, autoDisable: false,
  loop: false, enabled: true, sequence,
}, {
  isActive: () => true,
  setActive: (path, active) => log.push(["set", path, active]),
  restart: (path, onlyIfStopped) => log.push(["restart", path, onlyIfStopped]),
  disableHost: () => assert.fail("unexpected disable"),
});

test("a single delayed shot restarts all listeners in order before consuming the next cue", () => {
  const log = [];
  const delay = make([shot, { type: 3, target: "particle", start: 0.1, enabled: true }], log);
  delay.init();
  delay.onEnable();
  delay.update(0.05);
  assert.equal(log.length, 0);
  delay.update(0.05);
  assert.deepEqual(log, listeners.map(path => ["restart", path, undefined]));
  assert.deepEqual(delay.snapshot().pending, [1]);
  delay.update(0.05);
  assert.deepEqual(log.at(-1), ["restart", "particle", undefined]);
  delay.restart();
  delay.update(0.11);
  assert.deepEqual(log.slice(4), log.slice(0, 3));
});

test("unbound or ambiguous grouped restarts fail while prior single calls keep their behavior", () => {
  for (const invalid of [{ restartTargets: [] }, { restartTargets: ["unrelated/event"] },
    { restartMode: "activate" }, { type: 3 }]) assert.throws(() => make([{ ...shot, ...invalid }], []));
  for (const restartMode of ["activate", "if-stopped"]) {
    const log = [];
    const delay = make([{ ...shot, restartTargets: undefined, restartMode }], log);
    delay.init();
    delay.onEnable();
    delay.update(0.15);
    assert.deepEqual(log, restartMode === "activate"
      ? [["set", host, true], ["restart", host, false]]
      : [["restart", host, true]]);
  }
});
