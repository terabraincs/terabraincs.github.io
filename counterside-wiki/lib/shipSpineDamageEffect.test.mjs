import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const hooks = registerHooks({ resolve(name, context, next) {
  return next(/^\.\/\w+$/.test(name) ? name + ".ts" : name, context);
} });
const { resolveNativeDamageEffectSpawn } = await import("./characterSpineDamageEffect.ts");
const { characterSpineEffectPreviewDamageEffects } = await import("./characterSpineEffectMotion.ts");
hooks.deregister();

const actor = { posX: 0, posZ: 0, jumpYPos: 200, right: true };
const point = { uid: 1, posX: 240, posZ: 17, jumpYPos: 120, isAirUnit: false, unitSizeX: 0, unitSizeY: 0 };
const fields = { m_DEName: "DE_SS_NKM_SHIP_COFFIN_OBITAL_BEAM_STRIKE", m_bShipSkillPos: true };
const event = { type: "NKMEventDamageEffect", nativeFields: fields, sourceLayers: [{ fields }] };
const context = {
  master: { calculated: actor, syncPosZ: 0, right: true }, target: null, subTarget: null, lastTarget: point,
  mapMinZ: -220.25, isPvp: false, shipSkill: { posX: 75, mapMaxZ: -219.75 },
};

test("ship skill uses requested X, ground and map midpoint independently of target coordinates", () => {
  assert.deepEqual(resolveNativeDamageEffectSpawn(event, context).position, { posX: 75, posZ: -220, jumpYPos: 0 });
  assert.throws(() => resolveNativeDamageEffectSpawn(event, { ...context, shipSkill: undefined }), /Unimplemented native/);
  const row = { ...fields, m_bUseMyZPos: true, m_OffsetZ: 5 };
  assert.equal(resolveNativeDamageEffectSpawn({ nativeFields: row, sourceLayers: [] }, context).position.posZ, 5);
});

test("only ship previews supply the fixed target X to skill placement during frame fitting", () => {
  const data = {
    unitStrId: "NKM_SHIP_A_COFFIN", viewerContext: { isPvp: false },
    statesByName: { USN_SKILL1: { name: "USN_SKILL1", nativeFields: {}, events: { m_listNKMEventDamageEffect: [event] } } },
    damageEffects: { [fields.m_DEName]: { statesByName: {}, nativeFields: {} } },
  };
  const fit = unit => characterSpineEffectPreviewDamageEffects(unit, "USN_SKILL1", actor, point);
  assert.deepEqual(fit(data)[0].spawn.position, { posX: point.posX, posZ: .25, jumpYPos: 0 });
  assert.deepEqual(fit({ ...data, unitStrId: "NKM_UNIT_C_YOO_MI_NA" }), []);
});
