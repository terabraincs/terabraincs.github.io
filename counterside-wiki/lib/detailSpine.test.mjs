import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getOperatorSpineModels, getShipSpineModels } from "./characterSpine.ts";
import { selectShipSpineStage } from "./shipSpineStage.ts";
import { getSpineAnimationLabel, getSpineSkinLabel } from "./spineDisplayNames.ts";

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8").replace(/^\uFEFF/, ""));

test("all public ship IDs resolve the original hull, SD rules and distinct standing poses", () => {
  const rows = read("../json/ship/136_LUA_SHIP_BUILD_TEMPLET_g.json").data;
  const ids = new Set(rows.map(row => row.m_ShipName.replace(/_\d+$/, "")));
  ids.delete("NKM_SHIP_PATROL_VEHCLE");
  assert.deepEqual(new Set(Object.keys(read("./data/ship-spine-bindings.json"))), ids);
  let sd = 0;
  for (const id of ids) {
    const models = getShipSpineModels(id);
    assert.equal(models.combat.length, 1, id);
    assert.equal(models.combat[0].initialState.animation, "ASTAND", id);
    assert.equal(models.cutin.length, 0);
    if (models.sd.length) {
      const { initialState, sdPlayback } = models.sd[0];
      assert.equal(initialState.animation, sdPlayback.animations[sdPlayback.defaultAnimationEnum].animation);
      sd++;
    }
    if (models.illustration.length) {
      assert.equal(id, "NKM_SHIP_ETC_PANDA");
      assert.equal(models.illustration[0].id, models.combat[0].id);
      assert.equal(models.illustration[0].initialState.flipX, true);
    }
  }
  assert.equal(sd, 7);
});

test("operator cut-ins reuse standing assets without importing separate units or backgrounds", () => {
  const rows = read("../json/operator/011_LUA_UNIT_TEMPLET_BASE_OPR_a.json").data;
  const ids = rows.map(row => row.m_UnitStrID);
  assert.deepEqual(new Set(Object.keys(read("./data/operator-spine-bindings.json"))), new Set(ids));
  const layered = [];
  for (const id of ids) {
    const { illustration, cutin, combat, sd } = getOperatorSpineModels(id);
    const base = illustration[0];
    assert.equal(base.initialState.animation, "IDLE", id);
    assert.equal(cutin[0].id, base.id, id);
    assert.equal(cutin[0].initialState.animation, "BASE", id);
    assert.equal(cutin[0].initialState.animationLoop, false, id);
    assert.equal(cutin[0].backgroundLayers, undefined);
    assert.equal(combat.length, 0);
    if (sd.length) {
      assert.equal(id, "OPR_HESTIA");
      assert.equal(sd[0].initialState.animation, "IDLE");
      assert.equal(sd[0].sdPlayback, undefined);
    }
    for (const layer of base.backgroundLayers ?? []) {
      assert.equal(layer.model.id, illustration[1].id);
      assert.ok(Object.values(layer.transform).every(Number.isFinite));
      layered.push(id);
    }
  }
  assert.deepEqual(layered.sort(), ["OPR_AGNES", "OPR_BOOK", "OPR_DAIN", "OPR_ROOT_DRUID"]);
  assert.equal(getOperatorSpineModels("OPR_SERINA_SUMMER").illustration[1].displayName, "배경 없음");
  assert.match(getOperatorSpineModels("OPR_LEE_SUYEON").illustration[0].bundle, /npc_lee_soo_yeon/);
});

test("upgrading replaces ship skills and their effect conditions without mutating the download", () => {
  const actions = [
    { id: "Attack:0", nativeFields: {} },
    { id: "ShipSkill:basic", nativeFields: { m_ShipSkillStrID: "basic" } },
    { id: "ShipSkill:enhanced", nativeFields: { m_ShipSkillStrID: "enhanced" } },
  ];
  const motion = {
    unitStrId: "NKM_SHIP_A_COFFIN",
    stageSkills: { NKM_SHIP_A_COFFIN_1: ["basic"], NKM_SHIP_A_COFFIN_6: ["enhanced"] },
    viewerContext: { shipSkillIds: ["basic", "enhanced"], skillLevels: { basic: 0, enhanced: 1 } },
    actions,
  };
  const early = selectShipSpineStage(motion, 1);
  const late = selectShipSpineStage(motion, 6);
  assert.deepEqual(early.actions, [actions[0], actions[1]]);
  assert.deepEqual(late.actions, [actions[0], actions[2]]);
  assert.deepEqual(early.viewerContext.skillLevels, { basic: 1, enhanced: 0 });
  assert.deepEqual(late.viewerContext.skillLevels, { basic: 0, enhanced: 1 });
  assert.equal(motion.actions.length, 3);
  assert.equal(selectShipSpineStage(motion), motion);
  const employee = { unitStrId: "NKM_UNIT_C_YOO_MI_NA", actions };
  assert.equal(selectShipSpineStage(employee, 1), employee);
});

test("ship skills, SD poses, operator expressions and alternate skins have distinct labels", () => {
  assert.equal(getSpineAnimationLabel("SHIP_SKILL3"), "함선 스킬 3");
  assert.equal(getSpineAnimationLabel("ASTAND", "other_sd"), "기본 대기");
  assert.equal(getSpineAnimationLabel("SERIOUS2"), "진지함 2");
  assert.equal(getSpineAnimationLabel("IDLE_NO_BG"), "대기 동작 · 배경 없음");
  assert.equal(getSpineSkinLabel("ONLY_UNIT"), "본체만");
});
