import type { CharacterSpineMotionData } from "./characterSpineEffectMotion";

type ShipMotion = CharacterSpineMotionData & {
  readonly stageSkills?: Readonly<Record<string, readonly string[]>>;
  readonly viewerContext: CharacterSpineMotionData["viewerContext"] & { readonly shipSkillIds?: readonly string[] };
};

// An upgrade can change the effects on an existing state as well as the
// skill's name. Keep the full download cached and select the source skill IDs.
export function selectShipSpineStage(motion: ShipMotion, stage?: number): CharacterSpineMotionData {
  if (stage === undefined || !motion.stageSkills) return motion;
  const equipped = motion.stageSkills[`${motion.unitStrId}_${stage}`];
  const skills = motion.viewerContext.shipSkillIds;
  if (!equipped || !skills) return motion;
  const skillLevels = Object.fromEntries(skills.map(id => [id, Number(equipped.includes(id))]));
  return {
    ...motion,
    viewerContext: { ...motion.viewerContext, skillLevels },
    actions: motion.actions?.filter(action => {
      const id = action.nativeFields.m_ShipSkillStrID;
      return typeof id !== "string" || equipped.includes(id);
    }),
  };
}
