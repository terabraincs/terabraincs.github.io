import fs from "node:fs";
import path from "node:path";
import actionsByUnit from "./data/character-skill-actions.json" with { type: "json" };

type SkillSpineCatalog = { actions?: readonly { id: string }[] };

const actionCategories = new Map<string, readonly string[]>([
  ["NST_ATTACK", ["Attack", "AirAttack"]],
  ["NST_SKILL", ["Skill", "AirSkill"]],
  ["NST_HYPER", ["HyperSkill", "AirHyperSkill"]],
]);
const skillActions: Readonly<Record<string, readonly string[]>> = actionsByUnit;

/** Choose existing battle dropdown entries by skill category, preserving their
 * display order. Passive and leader icons have no category-wide shortcut. */
export function matchCharacterSkillSpineActions(catalog: SkillSpineCatalog, skillType: string): readonly string[] {
  const categories = actionCategories.get(skillType);
  if (!categories) return [];
  return (catalog.actions ?? []).filter(action =>
    typeof action.id === "string" && categories.includes(action.id.split(":")[0]),
  ).map(action => action.id);
}

/** The archived motion data also supplies these IDs to the browser dropdown. */
export function getCharacterSkillSpineActions(unitStrId: string, skillType: string): readonly string[] {
  const categories = actionCategories.get(skillType);
  if (!categories || !/^[A-Z0-9_]{1,128}$/.test(unitStrId)) return [];
  return (skillActions[unitStrId] ?? []).filter(id => categories.includes(id.split(":")[0]));
}

/** The icon is a shortcut to the first existing dropdown entry of its type. */
export function getCharacterSkillSpineAction(unitStrId: string, skillType: string): string | undefined {
  return getCharacterSkillSpineActions(unitStrId, skillType)[0];
}

let cachedForms: Record<string, { forms: { unitStrId: string }[] }> | undefined;

/** A skill absent from the base form can use an explicitly bound own form.
 * Keep its unit context with the action ID, since dropdown IDs repeat per form. */
export function getCharacterSkillSpinePlayback(unitStrId: string, skillType: string): { actionId: string; unitStrId: string } | undefined {
  const actionId = getCharacterSkillSpineAction(unitStrId, skillType);
  if (actionId) return { actionId, unitStrId };
  if (!/^[A-Z0-9_]{1,128}$/.test(unitStrId) || !actionCategories.has(skillType)) return undefined;
  if (!cachedForms) {
    try {
      const file = path.join(process.cwd(), "json", "spine-combat-form-bindings.json");
      const bindings = JSON.parse(fs.readFileSync(file, "utf8"));
      cachedForms = bindings.schemaVersion === 1 ? bindings.units : {};
    } catch { cachedForms = {}; }
  }
  for (const form of cachedForms?.[unitStrId]?.forms ?? []) {
    const actionId = getCharacterSkillSpineAction(form.unitStrId, skillType);
    if (actionId) return { actionId, unitStrId: form.unitStrId };
  }
  return undefined;
}
