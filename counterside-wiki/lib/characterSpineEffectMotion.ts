import type { NativeObject } from "./characterSpineEffects";
import type { CharacterSpineAction } from "./characterSpineActions";
import type { CharacterSpineRuntimeDamageEffect, CharacterSpineRuntimeEvent, CharacterSpineRuntimeState } from "./characterSpineEffectData";
import type { CompiledEffectCondition, EffectConditionContext } from "./characterSpineEffectConditions";
import { compileCharacterSpineEffectCondition, evaluateCharacterSpineEffectCondition } from "./characterSpineEffectConditions.ts";
import { CharacterSpineEffectTimeline, type CharacterEffectClock } from "./characterSpineEffectTimeline.ts";
import { CharacterSpineEffectAttack, nativeUnitAttackCollision, type NativeUnitAttackActor, type NativeUnitAttackTarget, type NativeUnitAttackCommand, type NativeUnitAttackContext } from "./characterSpineEffectAttack.ts";
import { CharacterSpineDamageEffect, getNativeDamageEffectMainEffectName, resolveNativeDamageEffectSpawn, resolveNativeChildDamageEffectSpawn, type NativeDamageEffectPosition, type NativeDamageEffectSpawn, type NativeDamageEffectCommand, type NativeDamageEffectSnapshot, type NativeDamageEffectTarget } from "./characterSpineDamageEffect.ts";
import { CharacterSpineHitRandom } from "./characterSpineEffectRandom";
import { CharacterSpineDamageEffectQueue } from "./characterSpineDamageEffectQueue.ts";
import { NativeReattackClock, resolveNativeHitEffect, type NativeHitContext, type NativeHitSpawn, type NativeHitTemplateFields } from "./characterSpineEffectHit.ts";
import { nativeSoundEventTimer, processNativeSoundEvents } from "./characterSpineSoundEvents.ts";
import { readNativeSoundEvent, resolveNativeAppliedSound, resolveNativeDeathSound, type NativeSoundPlaybackPlan } from "./characterSpineSound.ts";
import { nativeDamageEffectHomingStopDistance } from "./characterSpineDamageEffectPhysics.ts";
import { CharacterSpineTrackingFloat } from "./characterSpineTracking.ts";
import type { CharacterSpineVisualCompanion } from "./characterSpineVisualLink";

export interface CharacterMotionEvent extends CharacterSpineRuntimeEvent {
  readonly type?: string;
  readonly nativeIndex?: number;
  readonly condition?: CompiledEffectCondition;
  readonly objectFieldLayers?: Readonly<Record<string, readonly unknown[]>>;
  readonly skinEffectNames?: Readonly<Record<string, string>> | null;
}
export interface CharacterMotionState extends CharacterSpineRuntimeState {
  readonly name: string;
  readonly animationName: string | null;
  readonly events: Readonly<Record<string, readonly CharacterMotionEvent[]>>;
}
export interface CharacterSpineMotionData {
  readonly visualCompanion?: CharacterSpineVisualCompanion;
  readonly actions?: readonly CharacterSpineAction[];
  readonly prefabNames?: readonly string[];
  readonly spineContract?: {
    readonly defaultMix: number;
    readonly fromAnimation: readonly string[];
    readonly toAnimation: readonly string[];
    readonly duration: readonly number[];
    readonly skeletonScale: number;
    readonly skeletonObjectScale: readonly number[];
    readonly skeletonObjectPosition: readonly number[];
    readonly skeletonObjectRotation: readonly number[];
    readonly prefabScale: readonly number[];
    readonly prefabRotation: readonly number[];
    readonly sourcePointer: string;
  };
  readonly unitStrId: string;
  readonly animationAssetName: string;
  readonly animationBundleName: string;
  readonly unit: { readonly nativeFields: NativeObject; readonly objectFieldLayers?: Readonly<Record<string, readonly unknown[]>> };
  readonly viewerContext: Pick<EffectConditionContext, "skillLevels" | "isLeader" | "isPve" | "isPvp" | "isAir" | "buffDefinitions">;
  readonly statesByName: Readonly<Record<string, CharacterMotionState>>;
  readonly clipStates: Readonly<Record<string, readonly string[]>>;
  readonly damageEffects: Readonly<Record<string, CharacterSpineRuntimeDamageEffect>>;
  readonly damageTemplates: Readonly<Record<string, { readonly nativeFields: NativeObject }>>;
}
export interface CharacterSpineMotionOptions {
  readonly actor: NativeUnitAttackActor;
  readonly target: NativeUnitAttackTarget | null;
  readonly skinId: number;
  readonly hitSeed: number;
  readonly mapMinZ: number;
  /** Explicit viewer unit identity and original sprite world X, before camera projection. */
  readonly getUnitSoundContext: () => { readonly gameUnitUid: number; readonly positionX: number };
  readonly getAnimationDuration: (bundle: string, asset: string, animation: string) => number;
  readonly onDiagnostic: (message: string) => void;
  readonly repeatMotion?: boolean;
  readonly bodyDissolve?: boolean;
  /** Only a fixed, explicitly displayed companion may receive source state cues. */
  readonly visualLinkedUnitIds?: readonly number[];
  /** Explicit equipment/buff-free viewer defaults are zero, not guessed native final stats. */
  readonly attackSpeedStat?: number;
  readonly runSpeedStat?: number;
  readonly getTrackedHitEffectCount?: () => number;
  readonly viewSkillCutIn?: boolean;
  readonly hitVisualContext?: () => Pick<NativeHitContext, "powerSave" | "barrier" | "useHitEffect">;
  readonly attackContext?: Partial<NativeUnitAttackContext>;
  /** External game stop state, when a caller implements the full source stop scheduler. */
  readonly getStopState?: () => { readonly actorStopped: boolean; readonly worldStopped: boolean };
}
export type CharacterSpineMotionCommand =
  | { readonly kind: "hit"; readonly spawn: NativeHitSpawn }
  | ({ readonly kind: "effect-event"; readonly action: "spawn" | "follow" | "stop";
    readonly instanceId: number; readonly event: CharacterMotionEvent; readonly clock: CharacterEffectClock;
    readonly actor: NativeUnitAttackActor; readonly force?: boolean } & (
      | { readonly source: "unit"; readonly damageEffectId?: never; readonly damageEffectClock?: never; readonly definitionName?: never }
      | { readonly source: "damage-effect"; readonly damageEffectId: number; readonly damageEffectClock: NativeDamageEffectSnapshot; readonly definitionName: string }
    ))
  | { readonly kind: "damage-effect"; readonly id: number; readonly definitionName: string; readonly renderKey?: string;
    readonly command: NativeDamageEffectCommand | { readonly kind: "update"; readonly clock: NativeDamageEffectSnapshot } }
  | { readonly kind: "sound"; readonly owner: NativeMotionSoundOwner; readonly plan: NativeSoundPlaybackPlan }
  | { readonly kind: "sound-stop"; readonly owner: NativeMotionSoundOwner }
  | { readonly kind: "linked-unit-state"; readonly targetUnitId: number; readonly state: string;
    readonly event: CharacterMotionEvent; readonly clock: CharacterEffectClock }
  | { readonly kind: "reset" };
export type NativeMotionSoundOwner = { readonly source: "unit" } | { readonly source: "damage-effect"; readonly id: number };

/** Keep fast projectile FX from skipping their hit cue when a viewer frame arrives late. */
export function advanceCharacterSpineEffectFrame(delta: number, update: (step: number) => void): void {
  if (delta <= 0) return;
  const steps = Math.ceil(delta / Math.fround(1 / 60));
  const step = delta / steps;
  for (let index = 0; index < steps; index++) update(step);
}

/** Identify the original unit, state and event that launch the effect. */
export function characterSpineDamageEffectRenderKey(unit: string, state: string, event: CharacterMotionEvent): string | undefined {
  return Number.isInteger(event.nativeIndex) && event.nativeIndex! > 0
    ? `${unit}/${state}/NKMEventDamageEffect:${event.nativeIndex}` : undefined;
}

/** Select the invisible preview point's type from the original action category. */
export function characterSpineEffectPreviewTargetIsAir(data: CharacterSpineMotionData, actionId: string): boolean {
  if (data.unitStrId === 'NKM_UNIT_PUPPET_C_WHIP') {
    // The source declares these in AttackStateData, then unconditionally
    // forwards them to its declared AirAttack motions at animation time zero.
    const entry = data.actions?.find(action => action.id === actionId)?.stateName;
    if (entry === 'USN_ATTACK1_AIR_ALLY' || entry === 'USN_ATTACK2_AIR_ALLY') return true;
  }
  if (data.unitStrId === 'NKM_UNIT_C_DELTA_KYLE_AP') {
    const entry = data.actions?.find(action => action.id === actionId)?.stateName;
    if (entry === 'USN_PASSIVE_AIR' || entry === 'USN_PASSIVE_DETECTER_AIR') return true;
  }
  if (data.unitStrId === 'NKM_UNIT_ALT_C_SEO_YOON_PR'
    && data.actions?.find(action => action.id === actionId)?.stateName === 'USN_HYPER1_AIR') return true;
  if (data.unitStrId === 'NKM_UNIT_CANARY_S_SHIELD_PR'
    && /^USN_SKILL1_AIR(?:_HALF)?$/.test(data.actions?.find(action => action.id === actionId)?.stateName ?? '')) return true;
  return actionId.startsWith('Air') || data.unit.nativeFields.m_NKM_FIND_TARGET_TYPE === 'NFTT_NEAR_ENEMY_AIR';
}

/** Evolve One's authored shot sequence uses the existing animation playlist;
 * battle event variables remain outside the viewer. */
function evolveAttackPreviewCycles(data: CharacterSpineMotionData, state: string, event: CharacterMotionEvent): number {
  if (data.unitStrId !== 'NKM_UNIT_SCAVENGER_MA_EVOLVE'
    || !['USN_ATTACK1_LOOP', 'USN_ATTACK1_AIR_LOOP'].includes(state)
    || event.type !== 'NKMEventChangeState'
    || event.nativeFields.m_ChangeState !== state.replace(/_LOOP$/, '_END')
    || event.nativeFields.m_bAnimTime !== true || event.nativeFields.m_bStateEndTime
    || Number(event.nativeFields.m_TargetUnitID ?? 0) > 0 || event.nativeFields.m_CheckCooltime) return 0;
  const condition = event.condition ?? compileCharacterSpineEffectCondition(event.sourceLayers);
  if (Object.keys(condition.legacy).length || !Array.isArray(condition.v2) || condition.v2.length !== 1) return 0;
  const detail = condition.v2[0];
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)
    || Object.keys(detail).length !== 3
    || detail.Type !== 'EventVariable' || detail.m_Name !== 'VAR_ATTACK_COUNT') return 0;
  const range = detail.m_Value;
  return Array.isArray(range) && range.length === 2 && typeof range[0] === 'number'
    && Number.isInteger(range[0]) && range[0] > 0 && range[0] === range[1] ? range[0] : 0;
}

function violetAttackPreviewEnding(data: CharacterSpineMotionData, state: CharacterMotionState): string | undefined {
  if (data.unitStrId === 'NKM_UNIT_GAMECIRCLE_C_VIOLET' && state.name === 'USN_ATTACK1_LOOP'
    && state.nativeFields.m_TargetLostOrDieState === 'USN_ATTACK1_END') return state.nativeFields.m_TargetLostOrDieState;
}

function yenikaPreviewContinuation(data: CharacterSpineMotionData, state: CharacterMotionState): string | undefined {
  if (data.unitStrId !== 'NKM_UNIT_REAPER_C_SAW') return;
  if (state.name === 'USN_ATTACK1_LOOP' && state.nativeFields.m_StateTimeChangeState === 'USN_ATTACK1_END') {
    return state.nativeFields.m_StateTimeChangeState;
  }
  if (state.name === 'USN_PHASECHANGE') {
    const ending = state.events.m_listNKMEventChangeState?.find(event =>
      event.nativeFields.m_bStateEndTime === true && event.nativeFields.m_ChangeState === 'USN_PHASECHANGE_LOOP');
    if (ending) return 'USN_PHASECHANGE_LOOP';
  }
}

function judyPreviewEnding(unit: string, state: string, event: CharacterMotionEvent): boolean {
  return unit === 'NKM_UNIT_ADMIN_C_RABBIT' && state === 'USN_ATTACK2' && event.type === 'NKMEventChangeState'
    && event.nativeFields.m_ChangeState === 'USN_ASTAND2_END' && event.nativeFields.m_fEventTime === 79 / 30;
}

function mavkaAttackPreviewEnding(data: CharacterSpineMotionData, state: CharacterMotionState): string | undefined {
  if (data.unitStrId === 'NKM_UNIT_SABOTAGE_CA_SWORD' && state.name === 'USN_ATTACK3_LOOP'
    && state.nativeFields.m_TargetLostOrDieState === 'USN_ATTACK_END') return state.nativeFields.m_TargetLostOrDieState;
}

function firingLoopPreviewEnding(data: CharacterSpineMotionData, state: CharacterMotionState): string | undefined {
  const ending = state.nativeFields.m_TargetLostOrDieState;
  if ((data.unitStrId === 'NKM_UNIT_CORRUPTED_C_MIMIC' || data.unitStrId === 'NKM_UNIT_BAR_S_BARTENDER_PR')
    && state.name === 'USN_ATTACK1_LOOP' && ending === 'USN_ATTACK1_END') return ending;
  if (data.unitStrId === 'NKM_UNIT_CORRUPTED_C_MIMIC'
    && state.name === 'USN_ATTACK1_AIR_LOOP' && ending === 'USN_ATTACK1_AIR_END') return ending;
}

/** Include original follow-up clips when fitting the selected motion's effects. */
export function characterSpineEffectPreviewStates(data: CharacterSpineMotionData, entry: string): readonly CharacterMotionState[] {
  const pending = [entry], seen = new Set<string>(), result: CharacterMotionState[] = [];
  for (let index = 0; index < pending.length; index++) {
    const name = pending[index], state = data.statesByName[name];
    if (!state || seen.has(name)) continue;
    seen.add(name); result.push(state);
    for (const key of ['m_AnimEndChangeState', 'm_StateTimeChangeState', 'm_AnimTimeChangeState', 'm_AnimTimeRateChangeState']) {
      const next = state.nativeFields[key];
      if (typeof next === 'string' && next) pending.push(next);
    }
    if (data.unitStrId === 'NKM_UNIT_MILITIA_C_SCISSOR' && name === 'USN_PASSIVE1_LOOP'
      && state.nativeFields.m_TargetLostOrDieState === 'USN_PASSIVE1_END') pending.push('USN_PASSIVE1_END');
    const violetEnding = violetAttackPreviewEnding(data, state);
    if (violetEnding) pending.push(violetEnding);
    const yenikaContinuation = yenikaPreviewContinuation(data, state);
    if (yenikaContinuation) pending.push(yenikaContinuation);
    const mavkaEnding = mavkaAttackPreviewEnding(data, state);
    if (mavkaEnding) pending.push(mavkaEnding);
    const firingEnding = firingLoopPreviewEnding(data, state);
    if (firingEnding) pending.push(firingEnding);
    if (data.unitStrId === "NKM_UNIT_SECURITY_CA_SERGEANT" && entry === "USN_ATTACK1_AIR"
      && name === "USN_ATTACK1_LOOP" && state.nativeFields.m_AirTargetLoopChangeState === "USN_ATTACK1_LOOP_AIR") {
      pending.push(state.nativeFields.m_AirTargetLoopChangeState);
    }
    if (data.unitStrId === 'NKM_UNIT_RAS_MA_TOWER' && name === 'USN_PASSIVE_AIR'
      && state.nativeFields.m_AnimEndFootOnLandChangeState === 'USN_LANDING') pending.push('USN_LANDING');
    // Authored zero-time aliases select another motion directly; no battle
    // predicate is needed to include that motion and its connected clips.
    for (const event of state.events.m_listNKMEventChangeState ?? []) {
      if (judyPreviewEnding(data.unitStrId, name, event)) {
        pending.push('USN_ASTAND2_END');
        continue;
      }
      if (evolveAttackPreviewCycles(data, state.name, event) > 0) {
        pending.push(String(event.nativeFields.m_ChangeState));
        continue;
      }
      const condition = event.condition ?? compileCharacterSpineEffectCondition(event.sourceLayers);
      // These passive previews include an authored timed continuation.
      const yooMiNaFollowup = data.unitStrId === 'NKM_UNIT_C_YOO_MI_NA_RA'
        && ['USN_ATTACK1', 'USN_ATTACK1_AIR', 'USN_SKILL1'].includes(state.name)
        && event.nativeFields.m_ChangeState === state.name + '_END';
      const orcaEnding = data.unitStrId === 'NKM_UNIT_C_ORCA_RA' && state.name === 'USN_HYPER1'
        && event.nativeFields.m_ChangeState === 'USN_HYPER1_END';
      const timedFollowup = yooMiNaFollowup || orcaEnding || data.unitStrId === 'NKM_UNIT_ZODIAC_C_SCISSORS' && state.name === 'USN_SKILL1_CHARGE'
        && event.nativeFields.m_ChangeState === 'USN_SKILL1' || state.name === 'USN_PASSIVE' && (
        data.unitStrId === 'NKM_UNIT_GUILTY_S_MILLIA' && event.nativeFields.m_ChangeState === 'USN_DODGE'
        || data.unitStrId === 'NKM_UNIT_ESPR_C_SWORD' && event.nativeFields.m_ChangeState === 'USN_PASSIVE_ATTACK1'
      );
      if ((Number(event.nativeFields.m_fEventTime ?? 0) === 0 || timedFollowup) && !event.nativeFields.m_bStateEndTime
        && Number(event.nativeFields.m_TargetUnitID ?? 0) <= 0 && !event.nativeFields.m_CheckCooltime
        && condition.v2 === null && Object.keys(condition.legacy).length === 0
        && typeof event.nativeFields.m_ChangeState === 'string') pending.push(event.nativeFields.m_ChangeState);
    }
  }
  return result;
}

/** Original homing stops within 40 units, which can leave a zero-width preview
 * point outside a narrow hit range at high frame rates. Derive only the missing
 * contact width; the original flight and hit presentation point stay fixed. */
export function characterSpineEffectPreviewDamageTargetSizeX(definition: CharacterSpineRuntimeDamageEffect): number {
  const fields = definition.nativeFields;
  if (fields.m_bUseTargetDir !== true) return 0;
  let width = 0;
  for (const state of Object.values(definition.statesByName)) {
    for (const event of state.events.m_listNKMEventAttack ?? []) {
      const min = Number(event.nativeFields.m_fRangeMin ?? 100), max = Number(event.nativeFields.m_fRangeMax ?? 100);
      if (!Number.isFinite(min) || !Number.isFinite(max) || min > 0 || max < 0) continue;
      width = Math.max(width, 2 * Math.max(0, nativeDamageEffectHomingStopDistance - Math.min(-min, max)));
    }
  }
  return width;
}

/** Orochi's weapon is an original held effect, rather than another battle unit.
 * Reuse its START declaration when directly selecting a motion that controls it. */
function orochiPreviewWeapon(data: CharacterSpineMotionData, entry: string): { event: CharacterMotionEvent; renderState: string } | undefined {
  if (data.unitStrId !== 'NKM_UNIT_JAPAN_C_OROCHI' || entry === 'USN_START') return;
  const id = 'DE_UNIT_JAPAN_C_OROCHI_SNAKE';
  if (!characterSpineEffectPreviewStates(data, entry).some(state =>
    state.events.m_listNKMEventDEStateChange?.some(event => event.nativeFields.m_DamageEffectID === id))) return;
  const event = data.statesByName.USN_START?.events.m_listNKMEventDamageEffect?.find(event =>
    event.nativeFields.m_DEName === id && event.nativeFields.m_bHold === true);
  if (event) return { event, renderState: `USN_START/preview:${entry}` };
}

/** Nequitia controls original held musician FX during her ultimate. A direct
 * preview starts with those effects present, without earlier map/buff milestones. */
function nequitiaPreviewMusicians(data: CharacterSpineMotionData, entry: string): readonly { event: CharacterMotionEvent; renderState: string }[] {
  if (data.unitStrId !== 'NKM_UNIT_HARMONY_CA_CONDUCT' || entry !== 'USN_HYPER1_START') return [];
  return (data.statesByName.USN_PASSIVE2?.events.m_listNKMEventDamageEffect ?? [])
    .filter(event => event.nativeFields.m_bHold === true
      && ['DE_UNIT_HARMONY_CA_CONDUCT_SUMMON1', 'DE_UNIT_HARMONY_CA_CONDUCT_SUMMON2'].includes(String(event.nativeFields.m_DEName)))
    .map(event => ({ event, renderState: `USN_PASSIVE2/preview:${entry}` }));
}

/** Noel's two distinct held prefabs can finish in a direct skill or passive selection.
 * Use one original ground launch and one original ultimate launch for the source cues. */
function noelHeldEnding(data: CharacterSpineMotionData, state: string, cue: CharacterMotionEvent,
  target: NativeUnitAttackTarget, right: boolean) {
  if (data.unitStrId !== "NKM_UNIT_FENRIR_C_INTERN" || (state !== "USN_SKILL" && state !== "USN_PASSIVE1")) return;
  const definitionId = name(cue.nativeFields, "m_DamageEffectID");
  const ground = definitionId === "DE_NKM_UNIT_FENRIR_C_INTERN_ATTACK1";
  if (!ground && definitionId !== "DE_NKM_UNIT_FENRIR_C_INTERN_HYPER1") return;
  const launchState = ground ? "USN_ATTACK1" : "USN_HYPER";
  const event = data.statesByName[launchState]?.events.m_listNKMEventDamageEffect?.find(row =>
    row.nativeFields.m_DEName === definitionId && row.nativeFields.m_bHold === true);
  const initialState = name(cue.nativeFields, "m_ChangeState");
  const definition = data.damageEffects[definitionId];
  if (!event || !definition?.statesByName[initialState]) return;
  const move = definition.statesByName.DES_BASE?.events.m_listNKMEventMove?.[0]?.nativeFields;
  if (ground && (move?.m_MoveBase !== "TARGET_UNIT" || typeof move.m_OffsetX !== "number"
    || typeof move.m_OffsetJumpYPos !== "number")) return;
  // The ultimate uses its first launch's measured resting offset at the viewer's fixed target.
  const offsetX = ground ? num(move ?? {}, "m_OffsetX") : 148.3333740234375;
  const jumpYPos = ground ? target.jumpYPos + num(move ?? {}, "m_OffsetJumpYPos") : 199.49998474121094;
  const position = { posX: f(target.posX + (right ? offsetX : -offsetX)), posZ: target.posZ, jumpYPos: f(jumpYPos) };
  return { event, renderState: `${launchState}/preview:${state}`, initialState, position };
}

function rebeccaGroundEnding(data: CharacterSpineMotionData, state: string, cue: CharacterMotionEvent) {
  if (data.unitStrId !== "NKM_UNIT_REPLACER_C_KNIGHT_AP" || state !== "USN_PASSIVE_END"
    || cue.nativeFields.m_DamageEffectID !== "DE_UNIT_REPLACER_C_KNIGHT_AP_PASSIVE1"
    || cue.nativeFields.m_ChangeState !== "DES_END") return;
  const event = data.statesByName.USN_SKILL1?.events.m_listNKMEventDamageEffect?.find(row =>
    row.nativeIndex === 1 && row.nativeFields.m_DEName === cue.nativeFields.m_DamageEffectID);
  if (event) return { event, renderState: "USN_SKILL1/preview:USN_PASSIVE_END", initialState: "DES_END" };
}

function deploymentDevicePreview(data: CharacterSpineMotionData, state: string, cue: CharacterMotionEvent) {
  const definition = cue.nativeFields.m_DamageEffectID;
  const initialState = cue.nativeFields.m_ChangeState;
  const spencer = data.unitStrId === 'NKM_UNIT_CHAMBER_S_ENGINEER' && definition === 'DE_NKM_UNIT_CHAMBER_S_ENGINEER'
    && ((state === 'USN_SKILL1' && initialState === 'DES_SKILL1') || (state === 'USN_PASSIVE' && initialState === 'DES_PASSIVE1'));
  const kestrel = data.unitStrId === 'NKM_UNIT_C_ALT_XIAOLIN_RA' && definition === 'DE_UNIT_C_ALT_XIAOLIN_RA_DRONE'
    && ((state === 'USN_SKILL' && initialState === 'DES_SKILL1') || (state === 'USN_HYPER' && initialState === 'DES_HYPER1'));
  const elizabeth = data.unitStrId === 'NKM_UNIT_C_BD_ELIZABETH_RA' && definition === 'DE_UNIT_C_BD_ELIZABETH_RA_WING'
    && ((['USN_ATTACK1', 'USN_ATTACK1_AIR'].includes(state) && initialState === 'DES_ATTACK')
      || (state === 'USN_SKILL1' && initialState === 'DES_SKILL') || (state === 'USN_HYPER1' && initialState === 'DES_HYPER'));
  const edith = data.unitStrId === 'NKM_UNIT_C_SCHOOL_CHAIR_RA_AIR' && definition === 'DE_UNIT_C_SCHOOL_CHAIR_RA_PENGUIN'
    && ((state === 'USN_PASSIVE1' && initialState === 'DES_PASSIVE1')
      || (state === 'USN_SKILL1' && initialState === 'DES_RA_SKILL1') || (state === 'USN_HYPER1' && initialState === 'DES_HYPER1'));
  if ((!spencer && !kestrel && !elizabeth && !edith) || typeof initialState !== 'string') return;
  const event = data.statesByName.USN_START?.events.m_listNKMEventDamageEffect?.find(row =>
    row.nativeFields.m_DEName === definition && row.nativeFields.m_bHold === true);
  if (event) return { event, renderState: `USN_START/preview:${state}`, initialState };
}

// The preview's fixed point supplies the player's selected X. Use the practice
// map depth span (LUA_MAP_TEMPLET, AB_MAP_GAME_PRACTICE) in viewer coordinates.
function previewShipSkill(data: CharacterSpineMotionData, point: { readonly posX: number } | null, minZ: number) {
  if (!point || !data.unitStrId.startsWith("NKM_SHIP_")) return undefined;
  return { posX: point.posX, mapMaxZ: Math.fround(minZ + (-219.75 - -220.25)) };
}

function displayMapX(data: CharacterSpineMotionData, event: CharacterMotionEvent, right: boolean): number | undefined {
  // Agnes's invisible map-position carrier creates one authored visual group.
  // Anchor that group in the viewer; retain its source rate and child offsets.
  if (data.unitStrId === 'NKM_UNIT_ESPR_C_SNIPER'
    && event.nativeFields.m_DEName === 'DE_ESPR_C_SNIPER_HYPER'
    && event.nativeFields.m_bUseMapPos === true && event.nativeFields.m_fMapPosRate === .7) return 0;
  if (data.unitStrId === 'NKM_UNIT_REAPER_SA_COMMANDER' && event.nativeFields.m_DEName === 'DE_NKM_UNIT_REAPER_SA_COMMANDER_HYPER1'
    && event.nativeFields.m_bUseMapPos === true && typeof event.nativeFields.m_fMapPosRate === 'number') {
    // AB_MAP_GAME_PRACTICE uses [-600, 600]. Match GetMapRatePos over that span.
    const offset = Math.fround(1200 * Math.fround(event.nativeFields.m_fMapPosRate));
    return Math.fround(right ? -600 + offset : 600 - offset);
  }
  return undefined;
}

function anapilisProjectileCreation(data: CharacterSpineMotionData, state: string, event: CharacterMotionEvent): boolean {
  return data.unitStrId === 'NKM_UNIT_ANAPILIS_CA_SCYTHE' && !!data.statesByName.PREVIEW_ANAPILIS_PROJECTILES
    && event.type === 'NKMEventDamageEffect'
    && event.nativeFields.m_DEName === 'DE_UNIT_ANAPILIS_CA_SCYTHE_PASSIVE1_1'
    && event.nativeFields.m_bHold === true && event.nativeFields.m_fEventTime === 0
    && ['USN_START', 'USN_SKILL1_START', 'USN_HYPER_SKILL1'].includes(state);
}

/** These held ornaments show self-buff stacks, without attack events. */
function omittedSelfStatusEffect(data: CharacterSpineMotionData, state: string, event: CharacterMotionEvent): boolean {
  if (event.type !== 'NKMEventDamageEffect' || event.nativeFields.m_bHold !== true) return false;
  const unit = data.unitStrId;
  const name = String(event.nativeFields.m_DEName);
  if (unit === 'NKM_UNIT_JAPAN_CA_SENHIME') {
    return ['DE_UNIT_JAPAN_CA_SENHIME_TOMOE', 'DE_UNIT_JAPAN_CA_SENHIME_TOMOE_AURA'].includes(name);
  }
  // Jack-O' has a separate visual for the defense status applied at the loop cue.
  if (unit === 'NKM_UNIT_GUILTY_CA_JACKO') return name === 'DE_NKM_UNIT_GUILTY_CA_JACKO_PASSIVE2';
  if (unit === 'NKM_UNIT_ANAPILIS_CA_SCYTHE') return /^DE_UNIT_ANAPILIS_CA_SCYTHE_PASSIVE1_[1-6]$/.test(name)
    && !anapilisProjectileCreation(data, state, event);
  return unit === 'NKM_UNIT_FALLEN_CA_ROSARIA'
    && ['DE_UNIT_FALLEN_CA_ROSARIA_FLAME1', 'DE_UNIT_FALLEN_CA_ROSARIA_FLAME2', 'DE_UNIT_FALLEN_CA_ROSARIA_FLAME3'].includes(name);
}

/** Original initial placements let screen fitting include effects created by other effects. */
export function characterSpineEffectPreviewDamageEffects(data: CharacterSpineMotionData, entry: string,
  actor: NativeUnitAttackActor, point: NativeUnitAttackTarget): readonly { spawn: NativeDamageEffectSpawn; renderKey?: string }[] {
  const result: { spawn: NativeDamageEffectSpawn; renderKey?: string }[] = [];
  const target: NativeDamageEffectTarget = { ...point, isBossOrShip: false, statType66: 0, penetrateDefence: 0 };
  const visit = (spawn: NativeDamageEffectSpawn, renderKey: string | undefined, ancestors: ReadonlySet<string>) => {
    if (ancestors.has(spawn.damageEffectName)) return;
    const definition = data.damageEffects[spawn.damageEffectName];
    if (!definition) return;
    result.push({ spawn, ...(renderKey ? { renderKey } : {}) });
    const seen = new Set(ancestors); seen.add(spawn.damageEffectName);
    for (const [stateName, state] of Object.entries(definition.statesByName)) for (const event of state.events.m_listNKMEventDamageEffect ?? []) {
      try {
        const child = resolveNativeChildDamageEffectSpawn(event, { parent: { ...spawn.position, right: spawn.right }, target: spawn.target,
          lastTargetPosition: target, isPvp: data.viewerContext.isPvp, mapMinZ: 0, mapRateZeroX: 0 });
        if (child.kind === 'spawn') visit(child,
          characterSpineDamageEffectRenderKey(data.unitStrId, `${spawn.damageEffectName}/${stateName}`, event), seen);
      } catch { /* The runtime reports unsupported source placement; fitting remains available. */ }
    }
  };
  const placements: { event: CharacterMotionEvent; renderState: string; position?: NativeDamageEffectPosition }[] = characterSpineEffectPreviewStates(data, entry).flatMap(state =>
    (state.events.m_listNKMEventDamageEffect ?? []).filter(event => !omittedSelfStatusEffect(data, state.name, event))
      .map(event => ({ event, renderState: state.name })));
  const weapon = orochiPreviewWeapon(data, entry);
  if (weapon) placements.push(weapon);
  placements.push(...nequitiaPreviewMusicians(data, entry));
  for (const cue of data.statesByName[entry]?.events.m_listNKMEventDEStateChange ?? []) {
    const ending = rebeccaGroundEnding(data, entry, cue) ?? deploymentDevicePreview(data, entry, cue)
      ?? noelHeldEnding(data, entry, cue, point, actor.right);
    if (ending) placements.push(ending);
  }
  for (const { event, renderState, position } of placements) {
    try {
      const spawn = resolveNativeDamageEffectSpawn(event, { master: { calculated: actor, syncPosZ: actor.posZ, right: actor.right },
        target, subTarget: null, lastTarget: target, isPvp: data.viewerContext.isPvp, mapMinZ: 0, mapRateZeroX: 0,
        shipSkill: previewShipSkill(data, point, 0), displayMapX: displayMapX(data, event, actor.right) });
      if (spawn.kind === 'spawn') visit(position ? { ...spawn, position } : spawn,
        characterSpineDamageEffectRenderKey(data.unitStrId, renderState, event), new Set());
    } catch { /* The runtime reports unsupported source placement; fitting remains available. */ }
  }
  return result;
}

/** Place the invisible preview point so the authored attack and projectile effects can play. */
export function characterSpineEffectPreviewTargetX(state: CharacterMotionState, actor: NativeUnitAttackActor, target: NativeUnitAttackTarget,
  data?: CharacterSpineMotionData): number {
  if (state.events.m_listNKMEventDamageEffect?.length) {
    if (data?.unitStrId === 'NKM_UNIT_C_DELTA_SYLVIA_RB' && state.name === 'USN_SKILL1') {
      const launch = characterSpineEffectPreviewDamageEffects(data, state.name, actor, target)
        .find(({ spawn }) => spawn.damageEffectName === 'DE_UNIT_C_DELTA_SYLVIA_RB_SKILL')?.spawn;
      const near = Number(data.damageEffects.DE_UNIT_C_DELTA_SYLVIA_RB_SKILL?.statesByName.DES_BASE
        ?.nativeFields.m_TargetDistNearChangeStateDist);
      const range = Number(data.unit.nativeFields.m_TargetNearRange);
      if (launch && Number.isFinite(near) && near > 0 && Number.isFinite(range)) {
        const direction = launch.right ? 1 : -1;
        const distance = direction * (target.posX - launch.position.posX);
        const launchDistance = direction * (launch.position.posX - actor.posX);
        // Its original child spawns200 units ahead, within50 of the default240 point.
        // Use the source unit's target-range boundary so the preview shows the flight.
        if (distance >= 0 && distance <= near && range > launchDistance + near)
          return actor.posX + direction * range;
      }
    }
    if (data?.unitStrId === 'NKM_UNIT_ZODIAC_C_ARROW' && state.name === 'USN_HYPER1') {
      const direction = actor.right ? 1 : -1;
      const max = Number(state.events.m_listNKMEventAttack?.[0]?.nativeFields.m_fRangeMax);
      const launch = characterSpineEffectPreviewDamageEffects(data, state.name, actor, target)
        .find(({ spawn }) => spawn.damageEffectName === 'DE_UNIT_ZODIAC_C_ARROW_HYPER_SKILL1');
      if (launch) {
        const distance = direction * (launch.spawn.position.posX - actor.posX);
        if (max > distance && direction * (target.posX - actor.posX) <= distance) {
          return actor.posX + direction * (distance + max) / 2;
        }
      }
    }
    const rivetLaunch = state.events.m_listNKMEventDamageEffect.map(event => String(event.nativeFields.m_DEName)).find(id =>
      (data?.unitStrId === 'NKM_UNIT_S_ESPR_PILE_RA' && /^DE_UNIT_S_ESPR_PILE_RA_PASSIVE1(?:_AIR)?_10LV$/.test(id))
      || (data?.unitStrId === 'NKM_UNIT_S_ESPR_PILE' && /^DE_UNIT_S_ESPR_PILE_SKILL1(?:_AIR)?$/.test(id)));
    const tallyShot = data?.unitStrId === 'NKM_UNIT_SHARKS_C_CANNON'
      ? state.events.m_listNKMEventDamageEffect.map(event => String(event.nativeFields.m_DEName))
        .find(name => name === 'DE_UNIT_SHARKS_C_CANNON_ATTACK1' || name === 'DE_UNIT_SHARKS_C_CANNON_SKILL1')
      : undefined;
    const kestrelShot = data?.unitStrId === 'NKM_UNIT_C_ALT_XIAOLIN_RA'
      ? state.events.m_listNKMEventDamageEffect.map(event => String(event.nativeFields.m_DEName))
        .find(name => name === 'DE_NKM_UNIT_C_XIAOLIN_RA_ATTACK' || name === 'DE_UNIT_C_ALT_XIAOLIN_RA_SKILL1')
      : undefined;
    const effectName = data?.unitStrId === 'NKM_UNIT_ADMIN_C_RABBIT' && state.name === 'USN_HYPER1'
      ? 'DE_NKM_UNIT_ADMIN_C_RABBIT_HYPER1'
      : data?.unitStrId === 'NKM_UNIT_GAMECIRCLE_C_VIOLET' && state.name === 'USN_SKILL'
        ? 'DE_UNIT_GAMECIRCLE_C_VIOLET_SKILL1'
        : data?.unitStrId === 'NKM_UNIT_RAS_C_RIBBON' && state.name === 'USN_HYPER'
          ? 'DE_NKM_UNIT_RAS_C_RIBBON_HYPER1' : rivetLaunch ?? tallyShot ?? kestrelShot;
    if (data && effectName) {
      const attack = data.damageEffects[effectName]?.statesByName.DES_BASE?.events.m_listNKMEventAttack?.[0];
      const launch = characterSpineEffectPreviewDamageEffects(data, state.name, actor, target)
        .find(({ spawn }) => spawn.damageEffectName === effectName)?.spawn;
      const back = Number(attack?.nativeFields.m_fRangeMin);
      const front = Number(attack?.nativeFields.m_fRangeMax);
      if (launch && back < 0 && front > 0) {
        const direction = launch.right ? 1 : -1;
        const distance = direction * (target.posX - launch.position.posX);
        if (kestrelShot) {
          // Leave one source hit-range width between launch and the first contact.
          const placement = launch.position.posX + direction * (front + (front - back));
          const offset = direction * (placement - actor.posX);
          if (distance < front + (front - back) && offset > 0 && offset <= Number(data.unit.nativeFields.m_TargetNearRange))
            return placement;
        }
        // At the default preview point the launch and impact land inside one draw frame.
        // Move the invisible point one original hit-range width forward to show the flight.
        if ((distance >= back || rivetLaunch) && distance <= front) {
          // Distance emission needs to travel one source hit-range width before entering the front edge.
          const previewDistance = front - back + (rivetLaunch ? front : 0);
          return launch.position.posX + direction * previewDistance;
        }
      }
    }
    // A source-declared far-point search can launch a homing child ahead of the
    // caster. Put the fixed preview point at that declared range so its flight
    // is visible, without implementing enemy selection or a battlefield.
    for (const event of state.events.m_listNKMEventDamageEffect) {
      const definition = data?.damageEffects[String(event.nativeFields.m_DEName)];
      const range = Number(definition?.nativeFields.m_fSeeRange ?? 0);
      if (definition?.nativeFields.m_NKM_FIND_TARGET_TYPE === 'NFTT_FAR_ENEMY' && Number.isFinite(range) && range > 0)
        return actor.posX + (actor.right ? range : -range);
      // A nontracking START vehicle can pass the default marker before crashing.
      // Derive a fixed marker from its original speed windows to show both hits.
      // This only chooses a display position; the original DE motion is unchanged.
      const first = definition?.statesByName.DES_BASE;
      const stopTime = Number(first?.nativeFields.m_StateTimeChangeStateTime ?? 0);
      const speeds = first?.events.m_listNKMEventSpeedX ?? [];
      if (data && state.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_START'
        && definition?.nativeFields.m_bSeeTarget === false && stopTime > 0 && speeds.length
        && speeds.every(speed => speed.nativeFields.m_bAnimTime === false && speed.nativeFields.m_bFade !== true)) {
        const distance = speeds.reduce((sum, speed) => sum + Number(speed.nativeFields.m_SpeedX ?? 0)
          * Math.max(0, Math.min(stopTime, Number(speed.nativeFields.m_fEventTimeMax ?? 0))
            - Math.max(0, Number(speed.nativeFields.m_fEventTimeMin ?? 0))), 0);
        const placement = characterSpineEffectPreviewDamageEffects(data, state.name, actor, target)
          .find(entry => entry.spawn.damageEffectName === definition.id);
        if (placement && Number.isFinite(distance) && distance > 0)
          return placement.spawn.position.posX + (placement.spawn.right ? distance : -distance);
      }
    }
    return target.posX;
  }
  const event = state.events.m_listNKMEventAttack?.[0];
  if (!event) return target.posX;
  const min = Number(event.nativeFields.m_fRangeMin ?? 100);
  const max = Number(event.nativeFields.m_fRangeMax ?? 100) + actor.addAttackRange;
  if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return target.posX;
  const low = min - (min < 0 ? actor.unitSizeX * .5 : 0);
  const high = max + (max > 0 ? actor.unitSizeX * .5 : 0);
  const fallback = nativeUnitAttackCollision(actor, target, event.nativeFields) ? target.posX
    : actor.posX + (actor.right ? 1 : -1) * (low + high) * .5;
  const events = (state.events.m_listNKMEventAttack ?? []).filter(entry =>
    ['NDTT_ENEMY', 'NDTT_ALL', 0, 1].includes(entry.nativeFields.m_NKM_DAMAGE_TARGET_TYPE as string | number ?? 'NDTT_ENEMY')
    && (target.isAirUnit ? entry.nativeFields.m_bHitAir !== false : entry.nativeFields.m_bHitLand !== false));
  if (events.length < 2 || events.every(entry => nativeUnitAttackCollision(actor, { ...target, posX: fallback }, entry.nativeFields))) return fallback;
  // Keep one stationary display point when the source's front/back hits share
  // an interval. This shows both hit effects without simulating actor movement.
  let commonLow = -Infinity, commonHigh = Infinity;
  for (const entry of events) {
    const start = Number(entry.nativeFields.m_fRangeMin ?? 100);
    const end = Number(entry.nativeFields.m_fRangeMax ?? 100) + actor.addAttackRange;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return fallback;
    commonLow = Math.max(commonLow, start - (start < 0 ? actor.unitSizeX * .5 : 0));
    commonHigh = Math.min(commonHigh, end + (end > 0 ? actor.unitSizeX * .5 : 0));
  }
  if (commonHigh <= commonLow) return fallback;
  const x = actor.posX + (actor.right ? 1 : -1) * (commonLow + commonHigh) * .5;
  return events.every(entry => nativeUnitAttackCollision(actor, { ...target, posX: x }, entry.nativeFields)) ? x : fallback;
}

const f = Math.fround;
const nearZero = (value: number) => Math.abs(value) < f(1e-5);
const num = (fields: Readonly<Record<string, unknown>>, name: string, ctor = 0) => {
  const value = fields[name] ?? ctor;
  if (typeof value !== "number" || !Number.isFinite(f(value))) throw new Error(`Invalid native ${name}`);
  return f(value);
};
const flag = (fields: Readonly<Record<string, unknown>>, name: string, ctor = false) => {
  const value = fields[name] ?? ctor;
  if (typeof value !== "boolean") throw new Error(`Invalid native ${name}`);
  return value;
};
const name = (fields: Readonly<Record<string, unknown>>, key: string, ctor = "") => {
  const value = fields[key] ?? ctor;
  if (typeof value !== "string") throw new Error(`Invalid native ${key}`);
  return value;
};
const reactionTypes: Record<string, number> = { NRT_INVALID: 0, NRT_INVINCIBLE: 1, NRT_NO: 2, NRT_NO_ACTION: 3, NRT_REVENGE: 4,
  NRT_DAMAGE_CATCH: 5, NRT_DAMAGE_A: 6, NRT_DAMAGE_B: 7, NRT_DAMAGE_DOWN: 8, NRT_DAMAGE_UP: 9, NRT_DAMAGE_FLY: 10 };
type PendingDE = { id: number; definitionName: string; renderKey?: string; runtime: CharacterSpineDamageEffect };
type PendingDERepeat = { runtime: NativeReattackClock; fields: NativeHitTemplateFields; inst: NativeHitContext["damageInst"]; reaction: number };
type EffectSpawnCommand = Extract<CharacterSpineMotionCommand, { kind: "effect-event" }>;

/** Source motion events for a stationary, equipment/buff-free viewer actor and explicit logical point. */
export class CharacterSpineEffectMotion {
  private readonly data: CharacterSpineMotionData;
  private readonly options: CharacterSpineMotionOptions;
  private readonly time: CharacterSpineEffectTimeline;
  private readonly attack: CharacterSpineEffectAttack;
  private readonly random: CharacterSpineHitRandom;
  private readonly diagnostics = new Set<string>();
  private readonly stamps = [new Map<number, boolean>(), new Map<number, boolean>()];
  private readonly damageEffects = new CharacterSpineDamageEffectQueue<PendingDE>();
  /** NKMUnit.m_linklistDamageEffect preserves AddLast order independently of manager slots. */
  private readonly unitDamageEffects = new Map<number, PendingDE>();
  private readonly childDamageEffects = new Map<number, Map<number, PendingDE>>();
  private readonly deRepeats: PendingDERepeat[] = [];
  private readonly pendingFx = new Map<number, EffectSpawnCommand>();
  private readonly liveFx = new Map<number, EffectSpawnCommand>();
  private readonly trackedSoundOwners = new Set<string>();
  private nextId = 1;
  private currentState: CharacterMotionState | null = null;
  private currentStateName = "";
  private currentAnimationName = "";
  private duration = 0;
  private speed = 1;
  private originalSpeed = 1;
  private running = false;
  private simpleHitFrame = false;
  private pendingState = "";
  private entryState = "";
  private entryAction = "";
  private pendingPriority = -1;
  private readonly colorTracks = [new CharacterSpineTrackingFloat(), new CharacterSpineTrackingFloat(), new CharacterSpineTrackingFloat()] as const;
  private readonly baseColor: readonly [number, number, number];
  private colorEventTime = 0;
  private readonly bodyDissolveTrack = new CharacterSpineTrackingFloat();
  private bodyDissolveActive = false;

  constructor(data: CharacterSpineMotionData, options: CharacterSpineMotionOptions) {
    this.data = data; this.options = options;
    this.baseColor = [num(data.unit.nativeFields, "m_ColorR", 1), num(data.unit.nativeFields, "m_ColorG", 1), num(data.unit.nativeFields, "m_ColorB", 1)];
    this.resetColor();
    this.random = new CharacterSpineHitRandom(options.hitSeed);
    this.time = new CharacterSpineEffectTimeline([], { checkEventCondition: () => true, getSkinId: () => options.skinId,
      viewSkillCutIn: () => options.viewSkillCutIn === true, isEffectLive: (id) => this.liveFx.has(id) });
    this.attack = new CharacterSpineEffectAttack({ isGamePlaying: () => true, getDamageTemplate: (key) => this.template(key),
      checkEventCondition: (event) => this.condition(event), checkTargetInteraction: (event) => this.targetCondition(event),
      checkTargetFilters: (event, target) => this.targetFilters(event, target), getDefenderStatType66: () => 0,
      damageReact: (hit) => this.reaction(hit.templateFields), ...options.attackContext });
  }
  get clock(): CharacterEffectClock { return this.time.clock; }
  get stateName(): string { return this.currentStateName; }
  get animationName(): string { return this.currentAnimationName; }
  get animationSpeed(): number { return this.speed; }
  get animationDuration(): number { return this.duration; }
  /** Viewer playlist completion, including finite clips without an explicit
   * ASTAND transition. This is the same ending used by repeatMotion below. */
  get presentationFinished(): boolean {
    if (!this.currentState || !this.running) return true;
    if (this.pendingState) return false;
    if (this.currentState.nativeFields.m_NKM_UNIT_STATE_TYPE === "NUST_ASTAND") return true;
    const awaitsTimedTransition = ["m_AnimTimeChangeState", "m_AnimTimeRateChangeState", "m_StateTimeChangeState"]
      .some(key => name(this.currentState!.nativeFields, key).length > 1 && num(this.currentState!.nativeFields, `${key}Time`, -1) >= 0);
    return !awaitsTimedTransition && !flag(this.currentState.nativeFields, "m_bAnimLoop") && this.clock.animationTime >= this.duration;
  }
  get unitColor(): readonly [number, number, number] {
    return [this.colorTracks[0].nowValue, this.colorTracks[1].nowValue, this.colorTracks[2].nowValue];
  }

  get unitDissolve(): number | null {
    return this.bodyDissolveActive ? this.bodyDissolveTrack.nowValue : null;
  }

  start(stateName: string, actionId = ""): CharacterSpineMotionCommand[] {
    this.diagnostics.clear();
    this.entryState = stateName;
    this.resetColor();
    this.resetBodyDissolve();
    const commands = this.enterState(stateName, actionId);
    const weapon = orochiPreviewWeapon(this.data, stateName);
    if (this.running && weapon && ![...this.unitDamageEffects.values()].some(effect =>
      !effect.runtime.clock.dead && effect.definitionName === weapon.event.nativeFields.m_DEName)) {
      this.safe(() => {
        this.spawnDE(weapon.event, commands, weapon.renderState);
        const effect = [...this.unitDamageEffects.values()].find(effect => effect.definitionName === weapon.event.nativeFields.m_DEName);
        const definition = effect && this.data.damageEffects[effect.definitionName];
        const rest = definition?.statesByName.DES_BASE?.nativeFields.m_AnimEndChangeState;
        if (effect && typeof rest === 'string' && definition?.statesByName[rest]?.nativeFields.m_bAnimLoop === true) {
          // A directly selected attack starts with its existing weapon at rest;
          // the deployment clip and its elapsed battle time are not replayed.
          effect.runtime.changeStateByUnit(rest);
          this.deCommands(effect, effect.runtime.advance(0, { worldStopped: false, masterStopped: false, masterAnimationSpeed: this.speed }), commands);
        }
      });
    }
    if (this.running) for (const appearance of nequitiaPreviewMusicians(this.data, stateName)) {
      this.safe(() => {
        const key = characterSpineDamageEffectRenderKey(this.data.unitStrId, appearance.renderState, appearance.event);
        if ([...this.unitDamageEffects.values()].some(effect => !effect.runtime.clock.dead && effect.renderKey === key)) return;
        this.spawnDE(appearance.event, commands, appearance.renderState);
        const effect = [...this.unitDamageEffects.values()].find(effect => effect.renderKey === key);
        const cue = this.currentState?.events.m_listNKMEventDEStateChange?.find(event =>
          event.nativeFields.m_DamageEffectID === appearance.event.nativeFields.m_DEName
          && num(event.nativeFields, 'm_fEventTime') === 0);
        // enterState already dispatched the source's time-zero cue before the
        // held appearance existed. Apply that exact cue to its original FX now.
        if (effect && cue) {
          const initialState = effect.runtime.clock.stateName;
          effect.runtime.changeStateByUnit(name(cue.nativeFields, 'm_ChangeState'));
          this.deCommands(effect, effect.runtime.advance(0, { worldStopped: false, masterStopped: false, masterAnimationSpeed: this.speed }), commands);
          // No frame of the earlier entrance is displayed in this direct
          // ultimate selection; the source time-zero cue already supersedes it.
          for (let index = commands.length - 1; index >= 0; index--) {
            const command = commands[index];
            if (command.kind === 'damage-effect' && command.id === effect.id && command.command.kind === 'state-start'
              && command.command.clock.stateName === initialState) commands.splice(index, 1);
          }
        }
      });
    }
    return commands;
  }

  private enterState(stateName: string, actionId?: string): CharacterSpineMotionCommand[] {
    const commands: CharacterSpineMotionCommand[] = [];
    if (this.running) this.endState(commands);
    if (actionId !== undefined) this.entryAction = actionId;
    const state = this.data.statesByName[stateName];
    if (!state) { this.report(`Missing exact source state ${stateName}`); this.running = false; return commands; }
    this.currentState = state; this.currentStateName = stateName; this.currentAnimationName = state.animationName ?? name(state.nativeFields, "m_AnimName");
    try { this.duration = this.options.getAnimationDuration(this.data.animationBundleName, this.data.animationAssetName, this.currentAnimationName); }
    catch (error) { this.report(error instanceof Error ? error.message : String(error)); this.running = false; return commands; }
    if (!Number.isFinite(this.duration) || nearZero(this.duration) || this.duration < 0) {
      this.report(`Missing source animation duration ${this.data.animationAssetName}/${this.currentAnimationName}`); this.running = false; return commands;
    }
    this.duration = f(this.duration);
    this.stopOwnerSound({ source: "unit" }, commands);
    this.pendingState = ""; this.pendingPriority = -1; this.stamps.forEach((stamp) => stamp.clear()); this.running = true;
    // FindZeroFrameAnimSpeedEvent picks FIRST exact time==0 row whose condition passes.
    const zero = (state.events.m_listNKMEventAnimSpeed ?? []).find((event) => num(event.nativeFields, "m_fEventTime") === 0 && this.condition(event));
    this.changeSpeed(zero ? num(zero.nativeFields, "m_fAnimSpeed", 1) : num(state.nativeFields, "m_fAnimSpeed", 1));
    this.time.restart({ m_fAnimStartTime: num(state.nativeFields, "m_fAnimStartTime") });
    this.checkFamilies(state);
    this.actorEvents(commands, false);
    return commands;
  }

  /** Caller first advances its EffectManager; this method runs actor -> repeats -> DE manager. */
  advance(delta: number): CharacterSpineMotionCommand[] {
    const dt = f(delta);
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Motion delta must be nonnegative float32");
    if (!this.running || !this.currentState) return [];
    const commands: CharacterSpineMotionCommand[] = [];
    const stops = this.options.getStopState?.() ?? { actorStopped: false, worldStopped: false };
    if (!stops.actorStopped) {
      this.advanceColor(dt);
      if (this.bodyDissolveActive) {
        this.bodyDissolveTrack.update(dt);
        if (!this.bodyDissolveTrack.tracking && this.bodyDissolveTrack.nowValue === 0) this.bodyDissolveActive = false;
      }
      const idle = this.currentStateName !== this.entryState && this.currentState.nativeFields.m_NKM_UNIT_STATE_TYPE === "NUST_ASTAND";
      const awaitsTimedTransition = ["m_AnimTimeChangeState", "m_AnimTimeRateChangeState", "m_StateTimeChangeState"]
        .some(key => name(this.currentState!.nativeFields, key).length > 1 && num(this.currentState!.nativeFields, `${key}Time`, -1) >= 0);
      // Viewer replay must not cut off an authored continuation just because
      // the clip finishes before its transition is processed on a later update.
      if (this.pendingState || (this.options.repeatMotion && (idle || (!awaitsTimedTransition && !flag(this.currentState.nativeFields, "m_bAnimLoop") && this.clock.animationTime >= this.duration)))) {
        if (!this.pendingState && (this.data.unitStrId === "NKM_UNIT_FENRIR_C_INTERN"
          || (this.data.unitStrId === "NKM_UNIT_C_BD_ELIZABETH_RA" && this.entryState === "USN_START"))) {
          for (const effect of this.unitDamageEffects.values()) {
            const definition = this.data.damageEffects[effect.definitionName];
            const noelLoop = definition?.statesByName.DES_LOOP1?.nativeFields.m_LifeTime === 999
              && ["DES_BASE", "DES_LOOP1"].includes(effect.runtime.clock.stateName);
            if (noelLoop || effect.definitionName === "DE_UNIT_C_BD_ELIZABETH_RA_WING") {
              // Independent viewer repeats retire the previous launch without
              // firing a death event or simulating a later skill.
              this.deCommands(effect, effect.runtime.setDie(false), commands);
            }
          }
        }
        if (!this.pendingState) this.resetBodyDissolve();
        commands.push(...this.enterState(this.pendingState || this.entryState));
      } else {
        if (this.clock.animationTime >= this.duration && flag(this.currentState.nativeFields, "m_bAnimLoop")) this.changeSpeed(0);
        this.time.advance(dt, this.speed, this.duration, flag(this.currentState.nativeFields, "m_bAnimLoop"));
        if (this.clock.animationLoopReset) this.stamps[1].clear();
        this.actorEvents(commands, false);
        this.stateTransitions();
      }
    }
    this.attackCommands(this.attack.tickReattacks(dt, this.clock, () => this.options.target, stops), commands);
    if (!stops.worldStopped) this.tickDERepeats(dt, commands);
    this.damageEffects.update((effect) => {
      this.safe(() => this.deCommands(effect, effect.runtime.advance(dt, { worldStopped: stops.worldStopped, masterStopped: stops.actorStopped, masterAnimationSpeed: this.speed }), commands));
      commands.push({ kind: "damage-effect", id: effect.id, definitionName: effect.definitionName, command: { kind: "update", clock: effect.runtime.clock } });
      if (effect.runtime.clock.dead) this.childDamageEffects.delete(effect.id);
    }, (effect) => effect.runtime.clock.dead, (effect) => effect.runtime.canManagerUpdate(stops.worldStopped, stops.actorStopped));
    return commands;
  }
  /** Viewer reset: all owned presentation instances are cleared, not a fabricated game death. */
  stop(): CharacterSpineMotionCommand[] {
    this.resetColor();
    this.resetBodyDissolve();
    this.running = false; this.time.end(); this.attack.reset(); this.damageEffects.clear(); this.unitDamageEffects.clear(); this.childDamageEffects.clear(); this.deRepeats.length = 0;
    this.liveFx.clear(); this.pendingFx.clear(); this.trackedSoundOwners.clear(); return [{ kind: "reset" }];
  }
  /** Renderer calls only after native-equivalent effect creation succeeds. */
  trackEffect(instanceId: number): void {
    const spawn = this.pendingFx.get(instanceId); if (!spawn) return;
    this.pendingFx.delete(instanceId);
    if (flag(spawn.event.nativeFields, "m_bHold") || flag(spawn.event.nativeFields, "m_bStateEndStop")) this.liveFx.set(instanceId, spawn);
  }
  forgetEffect(instanceId: number): void { this.liveFx.delete(instanceId); this.pendingFx.delete(instanceId); }

  private actorEvents(commands: CharacterSpineMotionCommand[], end: boolean): void {
    const state = this.currentState!;
    if (!end) this.safe(() => this.attackCommands(this.attack.process(state.events.m_listNKMEventAttack ?? [], this.clock, this.options.actor, this.options.target), commands));
    // Source ProcessStateEvents: Attack -> Sound -> Effect -> DamageEffect -> AnimSpeed.
    processNativeSoundEvents(state.events.m_listNKMEventSound ?? [], {
      stateEnd: end, animationLoop: flag(state.nativeFields, "m_bAnimLoop"),
      getSkinId: () => this.options.skinId, checkCondition: event => this.condition(event),
      eventTimer: (event, oneTime) => this.timer(event, oneTime),
    }, (_, sound) => this.safe(() => {
      const context = this.options.getUnitSoundContext();
      this.emitSound(resolveNativeAppliedSound(sound, { owner: "unit", ...context,
        skinId: this.options.skinId, random: this.random }), { source: "unit" }, commands);
    }));
    if (this.options.bodyDissolve) for (const event of state.events.m_listNKMEventDissolve ?? []) {
      if (!this.condition(event) || !this.eventDue(event, end)) continue;
      const amount = num(event.nativeFields, "m_fDissolve");
      const duration = num(event.nativeFields, "m_fTrackTime");
      // The audited body uses the original material glow (-1 keeps its channel).
      if (amount < 0 || amount > 1 || duration <= 0
        || ["R", "G", "B"].some(channel => num(event.nativeFields, `m_fColor${channel}`, -1) !== -1)) {
        this.report(`${state.name}: unsupported body dissolve parameters`);
        continue;
      }
      this.bodyDissolveActive = true;
      this.bodyDissolveTrack.setTracking(amount, duration, 1);
    }
    // NKMUnit.ProcessStateEvents IL0069: Color follows Sound, before Effect.
    // ApplyEventColor changes only the actor's RGB; recipient buff colors are omitted.
    for (const event of state.events.m_listNKMEventColor ?? []) {
      if (!this.condition(event) || !this.eventDue(event, end)) continue;
      this.colorEventTime = num(event.nativeFields, "m_fColorTime");
      for (const [index, channel] of ["R", "G", "B"].entries()) {
        this.colorTracks[index].setTracking(num(event.nativeFields, `m_fColor${channel}`, 1), num(event.nativeFields, "m_fTrackTime"), 3);
      }
    }
    for (const effect of this.liveFx.values()) {
      if (effect.source !== "unit") continue;
      if (end && flag(effect.event.nativeFields, "m_bStateEndStop")) commands.push({ ...effect, action: "stop", force: flag(effect.event.nativeFields, "m_bStateEndStopForce"), clock: this.clock });
      else if (!end) commands.push({ ...effect, action: "follow", clock: this.clock, actor: { ...this.options.actor } });
    }
    for (const event of state.events.m_listNKMEventEffect ?? []) {
      if (!this.condition(event) || (flag(event.nativeFields, "m_bCutIn") && !this.options.viewSkillCutIn)) continue;
      const skin = num(event.nativeFields, "m_SkinID", -1);
      if (skin >= 0 && skin !== this.options.skinId) continue;
      if (this.eventDue(event, end)) this.emitEffect(event, commands);
    }
    // Original ProcessEventDamageEffect processes the owned list before creating new DEs.
    for (const effect of this.unitDamageEffects.values()) {
      if (!end && !this.damageEffects.has(effect)) { this.unitDamageEffects.delete(effect.id); continue; }
      if (end && effect.runtime.stateEndStop) this.deCommands(effect, effect.runtime.endByUnit(), commands);
      else if (!end) effect.runtime.followUnit(this.options.actor, this.options.actor.right);
    }
    for (const event of state.events.m_listNKMEventDamageEffect ?? []) if (this.condition(event) && this.eventDue(event, end)) this.safe(() => this.spawnDE(event, commands));
    for (const event of state.events.m_listNKMEventDEStateChange ?? []) {
      if (!this.condition(event) || !this.eventDue(event, end)) continue;
      let applied = false;
      for (const effect of this.unitDamageEffects.values()) {
        if (!effect.runtime.trackedByUnit || effect.runtime.clock.dead || (flag(event.nativeFields, "m_bStateEndTime") && effect.runtime.stateEndStop)) continue;
        const definition = this.data.damageEffects[effect.definitionName];
        if (name(definition.nativeFields, "m_DamageEffectID", definition.id) !== name(event.nativeFields, "m_DamageEffectID")) continue;
        this.safe(() => effect.runtime.changeStateByUnit(name(event.nativeFields, "m_ChangeState")));
        applied = true;
      }
      if (applied) continue;
      const ending = rebeccaGroundEnding(this.data, state.name, event)
        ?? deploymentDevicePreview(this.data, state.name, event)
        ?? (this.options.target ? noelHeldEnding(this.data, state.name, event, this.options.target, this.options.actor.right) : undefined);
      if (ending) this.safe(() => this.spawnDE(ending.event, commands, ending.renderState, ending));
    }
    if (!end) for (const event of state.events.m_listNKMEventAnimSpeed ?? []) if (this.condition(event) && this.timer(event)) this.changeSpeed(num(event.nativeFields, "m_fAnimSpeed", 1));
    for (const event of state.events.m_listNKMEventChangeState ?? []) {
      const targetUnitId = num(event.nativeFields, "m_TargetUnitID");
      // The caster preview only dispatches cues to actors it displays.
      if (targetUnitId > 0 && !this.options.visualLinkedUnitIds?.includes(targetUnitId)) continue;
      if (!this.condition(event) || !this.eventDue(event, end)) continue;
      if (targetUnitId > 0) {
        commands.push({ kind: "linked-unit-state",
          targetUnitId, state: name(event.nativeFields, "m_ChangeState"), event, clock: this.clock });
        continue;
      }
      if (flag(event.nativeFields, "m_CheckCooltime")) { this.report("ChangeState requires original cooldown context"); continue; }
      this.queueState(name(event.nativeFields, "m_ChangeState"));
    }
    for (const stamp of this.stamps) for (const time of stamp.keys()) stamp.set(time, true);
  }
  private endState(commands: CharacterSpineMotionCommand[]): void { this.actorEvents(commands, true); this.time.end(); }
  private emitEffect(event: CharacterMotionEvent, commands: CharacterSpineMotionCommand[], owner?: {
    readonly id: number; readonly definitionName: string; readonly clock: NativeDamageEffectSnapshot;
  }): void {
    const origin = owner
      ? { source: "damage-effect" as const, damageEffectId: owner.id, definitionName: owner.definitionName, damageEffectClock: owner.clock }
      : { source: "unit" as const };
    const command: EffectSpawnCommand = { kind: "effect-event", ...origin, action: "spawn", instanceId: this.nextId++, event, clock: this.clock,
      actor: { ...this.options.actor } };
    this.pendingFx.set(command.instanceId, command); commands.push(command);
  }
  private attackCommands(input: readonly NativeUnitAttackCommand[], output: CharacterSpineMotionCommand[]): void {
    for (const command of input) {
      if (command.kind === "hit") this.hitPlan(command.hit.templateFields, command.hit.damageInst, command.reactionResult, output);
      else if (command.kind === "state-change") this.queueState(command.stateName);
      else this.report(`Unimplemented unit ProcessAttackHitEffect ${name(command.event.nativeFields, "m_EffectName")}`);
    }
  }
  private spawnDE(event: CharacterMotionEvent, commands: CharacterSpineMotionCommand[], renderState = this.currentState!.name,
    opening?: { position?: NativeDamageEffectPosition; initialState: string }): void {
    const a = this.options.actor; const target = this.deTarget();
    const spawn = resolveNativeDamageEffectSpawn(event, { master: { calculated: a, syncPosZ: a.posZ, right: a.right }, target, subTarget: null,
      lastTarget: target ?? a, isPvp: this.data.viewerContext.isPvp, mapMinZ: this.options.mapMinZ, mapRateZeroX: 0,
      shipSkill: previewShipSkill(this.data, this.options.target, this.options.mapMinZ),
      displayMapX: displayMapX(this.data, event, a.right) });
    if (spawn.kind !== "spawn") return;
    this.createDE(opening?.position ? { ...spawn, position: opening.position } : spawn, commands, false, undefined,
      characterSpineDamageEffectRenderKey(this.data.unitStrId, renderState, event), opening?.initialState);
  }
  private createDE(spawn: NativeDamageEffectSpawn, commands: CharacterSpineMotionCommand[], nextFrame: boolean, parentId?: number,
    renderKey?: string, initialState?: string): void {
    const source = this.data.damageEffects[spawn.damageEffectName];
    if (!source) throw new Error(`Missing exact source DE ${spawn.damageEffectName}`);
    const base = source.statesByName.DES_BASE;
    const fields = base?.nativeFields;
    // Rebecca's ground skill keeps its authored start interval. The original
    // transition time closes the preview before the sustained status loop.
    let definition = this.data.unitStrId === "NKM_UNIT_REPLACER_C_KNIGHT_AP" && source.id === "DE_UNIT_REPLACER_C_KNIGHT_AP_PASSIVE1"
      && fields?.m_StateTimeChangeState === "DES_LOOP" && typeof fields.m_StateTimeChangeStateTime === "number"
      ? { ...source, statesByName: { ...source.statesByName, DES_BASE: { ...base, nativeFields: { ...fields,
        m_StateTimeChangeState: "", m_StateTimeChangeStateTime: -1, m_LifeTime: fields.m_StateTimeChangeStateTime } } } }
      : source;
    if (this.data.unitStrId === "NKM_UNIT_ACADEMY_CA_TWINTAIL") {
      if (source.id === "DE_UNIT_ACADEMY_CA_TWINTAIL_HYPER_RANGE" && fields?.m_AnimEndChangeState === "DES_LOOP") {
        // The ground strike uses BASE. Omit the lingering debuff field clip.
        definition = { ...source, statesByName: { ...source.statesByName, DES_BASE: { ...base, nativeFields: { ...fields,
          m_AnimEndChangeState: "", m_bAnimLoop: false, m_NKM_LIFE_TIME_TYPE: "NLTT_ANIM_COUNT", m_LifeTimeAnimCount: 1 } } } };
      }
      if (source.id === "DE_UNIT_ACADEMY_CA_TWINTAIL_HYPER_DUMMY") {
        const loop = source.statesByName.DES_LOOP;
        const ground = this.data.damageEffects.DE_UNIT_ACADEMY_CA_TWINTAIL_HYPER_RANGE;
        const prefab = ground?.nativeFields.m_MainEffectName;
        const clip = ground?.statesByName.DES_BASE?.nativeFields.m_AnimName;
        const seconds = typeof prefab === "string" && typeof clip === "string" ? this.options.getAnimationDuration(prefab, prefab, clip) : undefined;
        if (loop && seconds && seconds > 0) {
          // Close at the strike's visual ending to play the original BASE_END cue.
          definition = { ...source, statesByName: { ...source.statesByName, DES_LOOP: { ...loop, nativeFields: { ...loop.nativeFields,
            m_StateTimeChangeState: "", m_StateTimeChangeStateTime: -1, m_LifeTime: seconds } } } };
        }
      }
    }
    if (this.data.unitStrId === "NKM_UNIT_S_MILITIA_SEONGTAE" && source.id === "DE_UNIT_S_MILITIA_SEONGTAE_SKILL1") {
      const loop = source.statesByName.DES_LOOP;
      const prefab = source.nativeFields.m_MainEffectName;
      if (loop?.nativeFields.m_AnimName === "LOOP" && loop.nativeFields.m_StateTimeChangeState === "DES_END"
        && typeof prefab === "string") {
        const duration = this.options.getAnimationDuration(prefab, prefab, "LOOP");
        // Play one authored hold cycle, then show the original explosion.
        if (duration && duration > 0) definition = { ...source, statesByName: { ...source.statesByName,
          DES_LOOP: { ...loop, nativeFields: { ...loop.nativeFields, m_StateTimeChangeStateTime: duration } },
        } };
      }
    }
    if (fields?.m_AnimEndChangeState === 'DES_LOOP' && (
      this.data.unitStrId === 'NKM_UNIT_ALT_C_SEO_YOON_PR' && /^DE_UNIT_ALT_C_SEO_YOON_PR_PASSIVE1_[1-4]$/.test(source.id)
      || this.data.unitStrId === 'NKM_UNIT_ANAPILIS_CA_SCYTHE' && source.id === 'DE_UNIT_ANAPILIS_CA_SCYTHE_PASSIVE1_1')) {
      // Show the skill's authored creation clip before the held ally-buff visual.
      definition = { ...source, statesByName: { ...source.statesByName, DES_BASE: { ...base, nativeFields: { ...fields,
        m_AnimEndChangeState: '' } } } };
    }
    if (this.data.unitStrId === 'NKM_UNIT_C_ALT_XIAOLIN_RA' && source.id === 'DE_UNIT_C_ALT_XIAOLIN_RA_DRONE') {
      // Each direct selection plays the drone's original active clip.
      // The persistent idle drone belongs to the earlier deployment.
      const state = initialState ?? 'DES_BASE';
      const phase = source.statesByName[state];
      if (phase?.nativeFields.m_AnimEndChangeState === 'DES_ASTAND') {
        definition = { ...source, statesByName: { ...source.statesByName, [state]: { ...phase,
          nativeFields: { ...phase.nativeFields, m_AnimEndChangeState: '' },
        } } };
      }
    }
    const suriyaChakram = this.data.unitStrId === 'NKM_UNIT_VARUNA_CA_CHAKRAM'
      && definition.id.startsWith('DE_UNIT_VARUNA_CA_CHAKRAM_SKILL1_');
    const returnsToCaster = suriyaChakram && definition.id === 'DE_UNIT_VARUNA_CA_CHAKRAM_SKILL1_COLLECT';
    const gaeunUltimatePreview = this.data.unitStrId === 'NKM_UNIT_C_HB_GAEUN_RA' && this.stateName === 'USN_HYPER'
      && definition.id === 'DE_NKM_UNIT_C_HB_GAEUN_RA_HYPER_START';
    const flightHit = gaeunUltimatePreview ? base?.events.m_listNKMEventAttack?.find(event =>
      event.nativeFields.m_DamageTempletName === 'DT_DUMMY_HYPER')?.nativeFields : undefined;
    const flightDistance = flightHit ? 3 * Math.max(-num(flightHit, 'm_fRangeMin'), num(flightHit, 'm_fRangeMax')) : 0;
    // The last shot spawns over the preview point. Give it a second visual
    // target three hit radii away, within the original sight range, so
    // the authored movement can start before the hit radius is reached.
    const previewPoint = flightDistance > 0 && flightDistance <= num(definition.nativeFields, 'm_fSeeRange') ? this.deTarget(definition) : null;
    const flightTarget = previewPoint ? { ...previewPoint,
      posX: f(spawn.position.posX + (spawn.right ? flightDistance : -flightDistance)) } : null;
    const runtime = new CharacterSpineDamageEffect(definition, spawn, {
      getMainEffectName: (value) => getNativeDamageEffectMainEffectName(value, this.options.skinId),
      getMasterSkinId: () => this.options.skinId,
      getMasterPosition: () => this.options.actor,
      getSubTargetPosition: this.currentStateName === "PREVIEW_ANAPILIS_PROJECTILES" ? () => this.deTarget() : undefined,
      getAnimationDuration: (main, animation) => this.options.getAnimationDuration(main, main, animation),
      checkEventCondition: (entry) => this.condition(entry, true),
      canHitTarget: (entry) => returnsToCaster && entry.nativeFields.m_NKM_DAMAGE_TARGET_TYPE === 'NDTT_SELF_ONLY'
        ? entry.nativeFields.m_DamageTempletName === 'DT_DUMMY_HYPER'
        : !!this.options.target && this.targetFilters(entry, this.options.target) && this.targetCondition(entry),
      damageReact: (hit) => this.reaction(this.template(hit.damageTemplateName)),
      // Source-declared selectors use the fixed preview point. Neither ally
      // search nor the furthest-enemy battle selection is recreated here.
      findTarget: (_, current) => flightTarget ?? current ?? (
        ['NFTT_FAR_ENEMY_BOSS_LAST', 'NFTT_FAR_ENEMY_LAND_BOSS_LAST', 'NFTT_FAR_ENEMY', 'NFTT_NEAR_ENEMY_AIR_FIRST'].includes(String(definition.nativeFields.m_NKM_FIND_TARGET_TYPE)) ||
        suriyaChakram && definition.nativeFields.m_NKM_FIND_TARGET_TYPE === 'NFTT_NEAR_ENEMY' ||
        definition.nativeFields.m_MainEffectName === "AB_FX_DUMMY" && definition.nativeFields.m_NKM_FIND_TARGET_TYPE === "NFTT_NEAR_MY_TEAM_LAND"
          ? this.deTarget() : null),
      isATeam: true,
      getMapBounds: () => null,
      getTargetByUid: (uid) => { const target = flightTarget ?? this.deTarget(definition); return target?.uid === uid ? target : null; },
      getAttackTargets: () => {
        if (returnsToCaster) {
          // The source return cue switches to BASE_END2 on arrival at the caster.
          const actor = this.options.actor;
          return [{ ...actor, uid: 2, isAirUnit: this.data.viewerContext.isAir, isBossOrShip: false, statType66: 0, penetrateDefence: 0 }];
        }
        const target = flightTarget ?? this.deTarget(definition);
        return target ? [target] : [];
      },
    });
    const initial = runtime.start(initialState);
    const effect = { id: this.nextId++, definitionName: spawn.damageEffectName, runtime, ...(renderKey ? { renderKey } : {}) };
    this.damageEffects.add(effect, nextFrame);
    if (!nextFrame && runtime.trackedByUnit) this.unitDamageEffects.set(effect.id, effect);
    if (parentId !== undefined && runtime.trackedByUnit) {
      let owned = this.childDamageEffects.get(parentId);
      if (!owned) { owned = new Map(); this.childDamageEffects.set(parentId, owned); }
      owned.set(effect.id, effect);
    }
    this.deCommands(effect, initial, commands);
  }
  private deCommands(owner: Pick<PendingDE, "id" | "definitionName" | "renderKey">, input: readonly NativeDamageEffectCommand[], output: CharacterSpineMotionCommand[]): void {
    for (const command of input) {
      if (command.kind === "sound") this.safe(() => {
        const event = readNativeSoundEvent(command.event);
        const plan = command.death ? resolveNativeDeathSound(event, {
          checkCondition: () => this.condition(command.event, true), masterSkinId: this.options.skinId,
          positionX: command.clock.position.posX, random: this.random,
        }) : resolveNativeAppliedSound(event, { owner: "damage-effect", skinId: this.options.skinId,
          positionX: command.clock.position.posX, random: this.random });
        this.emitSound(plan, { source: "damage-effect", id: owner.id }, output);
      });
      else if (command.kind === "state-start") {
        this.stopOwnerSound({ source: "damage-effect", id: owner.id }, output);
        output.push({ kind: "damage-effect", ...owner, command });
      }
      else if (command.kind === "effect") this.emitEffect(command.event, output, { ...owner, clock: command.clock });
      else if (command.kind === "children") {
        const children = this.childDamageEffects.get(owner.id);
        if (!children) continue;
        for (const child of children.values()) {
          if (!command.stateEnd && !this.damageEffects.has(child)) { children.delete(child.id); continue; }
          if (command.stateEnd && child.runtime.stateEndStop) this.deCommands(child, child.runtime.endByUnit(), output);
          else if (!command.stateEnd) child.runtime.followUnit(command.clock.position, command.clock.right);
        }
      }
      else if (command.kind === "death-child" || command.kind === "child") this.safe(() => {
        const spawn = resolveNativeChildDamageEffectSpawn(command.event, {
          parent: { ...command.clock.position, right: command.clock.right }, target: command.target,
          targetUid: command.targetUid, lastTargetPosition: command.lastTargetPosition,
          isPvp: this.data.viewerContext.isPvp, mapMinZ: this.options.mapMinZ, mapRateZeroX: 0,
        }, command.kind === "death-child");
        if (spawn.kind === "spawn") this.createDE(spawn, output, true, command.kind === "child" ? owner.id : undefined,
          characterSpineDamageEffectRenderKey(this.data.unitStrId,
            `${owner.definitionName}/${command.kind === "death-child" ? "death" : command.clock.stateName}`, command.event));
      });
      else if (command.kind === "hit") {
        const fields = this.template(command.hit.damageTemplateName);
        const inst: NativeHitContext["damageInst"] = { reAttackCount: 0, attackCount: command.hit.attackCount,
          attackUnitCount: num(command.hit.event.nativeFields, "m_AttackUnitCount", 1), attackerAddAttackUnitCount: this.options.actor.addAttackUnitCount,
          reAttackCountOver: false, hitUnitListCount: command.hit.hitUnitListCount };
        this.hitPlan(fields, inst, command.reactionResult, output);
        const repeat = new NativeReattackClock(fields, { initialHitUnitListCount: inst.hitUnitListCount, repeatedHitUnitListCount: inst.hitUnitListCount + 1 });
        repeat.initial();
        if (!repeat.state.done) this.deRepeats.push({ runtime: repeat, fields, reaction: command.reactionResult, inst: { ...inst,
          attackCount: command.attackCountAfter, hitUnitListCount: inst.hitUnitListCount + 1,
          reAttackCountOver: (inst.attackUnitCount ?? 0) + this.options.actor.addAttackUnitCount <= inst.attackCount } });
      } else output.push({ kind: "damage-effect", ...owner, command });
    }
  }
  private tickDERepeats(delta: number, output: CharacterSpineMotionCommand[]): void {
    for (const entry of this.deRepeats) entry.runtime.tick(delta, { targetAvailable: this.options.target !== null, damageReact: (repeat) => {
      this.hitPlan(entry.fields, { ...entry.inst, reAttackCount: repeat.reAttackCount, hitUnitListCount: repeat.hitUnitListCount }, entry.reaction, output); return entry.reaction;
    } });
    for (let index = this.deRepeats.length - 1; index >= 0; index -= 1) if (this.deRepeats[index].runtime.state.done) this.deRepeats.splice(index, 1);
  }
  private soundOwnerKey(owner: NativeMotionSoundOwner): string { return owner.source === "unit" ? "unit" : `de:${owner.id}`; }
  private emitSound(plan: NativeSoundPlaybackPlan | null, owner: NativeMotionSoundOwner, commands: CharacterSpineMotionCommand[]): void {
    if (!plan) return;
    commands.push({ kind: "sound", owner, plan });
    // The presentation layer keeps actual returned UIDs, including UID0. This
    // flag only suppresses no-op stop commands before an owner has any handles.
    if (plan.trackUid) this.trackedSoundOwners.add(this.soundOwnerKey(owner));
  }
  private stopOwnerSound(owner: NativeMotionSoundOwner, commands: CharacterSpineMotionCommand[]): void {
    if (this.trackedSoundOwners.delete(this.soundOwnerKey(owner))) commands.push({ kind: "sound-stop", owner });
  }
  private hitPlan(fields: NativeHitTemplateFields, inst: NativeHitContext["damageInst"], reaction: number, output: CharacterSpineMotionCommand[]): void {
    if (!this.options.target) return;
    if (!this.options.getTrackedHitEffectCount) { this.report("Live detailed hit-effect count is required for native hit rendering"); return; }
    const visual = this.options.hitVisualContext?.() ?? { powerSave: false, barrier: null, useHitEffect: true };
    const target = { ...this.options.target, jumpYPos: this.previewTargetHeight(this.options.target) };
    const result = resolveNativeHitEffect({ templateFields: fields, target, mapMinZ: this.options.mapMinZ,
      randomRange: (min, max) => this.random.range(min, max), context: { hitConfirmed: true, reactionResult: reaction, damageInst: inst,
        ...visual, simpleHitEffectFrame: this.simpleHitFrame, trackedHitEffectCountAfterPrune: this.options.getTrackedHitEffectCount() } });
    this.simpleHitFrame = result.nextSimpleHitEffectFrame;
    if (result.kind === "spawn") output.push({ kind: "hit", spawn: result });
  }
  private previewTargetHeight(target: NativeUnitAttackTarget): number {
    return this.data.unitStrId === 'NKM_UNIT_ALT_C_SEO_YOON_PR' && this.stateName === 'USN_HYPER1' && !target.isAirUnit
      ? 0 : target.jumpYPos;
  }
  private deTarget(definition?: CharacterSpineRuntimeDamageEffect): NativeDamageEffectTarget | null {
    const target = this.options.target;
    return target ? { ...target,
      jumpYPos: this.previewTargetHeight(target),
      unitSizeX: definition ? Math.max(target.unitSizeX, characterSpineEffectPreviewDamageTargetSizeX(definition)) : target.unitSizeX,
      isDyingOrDie: false, isBossOrShip: false, statType66: 0, penetrateDefence: 0 } : null;
  }
  private template(key: string): NativeObject {
    const template = this.data.damageTemplates[key]; if (!template) throw new Error(`Missing exact source DT ${key}`); return template.nativeFields;
  }
  private reaction(fields: NativeHitTemplateFields): number {
    // NKMDamageTemplet ctor IL000C-000D initializes NRT_NO_ACTION(3).
    const source = fields.m_ReActType ?? "NRT_NO_ACTION";
    const result = typeof source === "number" ? source : reactionTypes[String(source)];
    if (result === undefined) throw new Error(`Unknown source reaction ${String(source)}`);
    return result;
  }
  private condition(event: CharacterMotionEvent, damageEffect = false): boolean {
    if (!damageEffect && omittedSelfStatusEffect(this.data, this.stateName, event)) return false;
    if (!damageEffect && anapilisProjectileCreation(this.data, this.stateName, event)) return true;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_C_ALT_YOO_JIN_RB' && this.stateName === 'USN_ATTACK1'
      && event.type === 'NKMEventChangeState') {
      const legacy = event.condition?.legacy;
      const stack = 'BUFF_YOO_JIN_RB_PASSIVE_STACK';
      if (event.nativeFields.m_ChangeState === 'USN_PASSIVE' && legacy?.m_NeedBuffStrID === stack) return false;
      if (event.nativeFields.m_ChangeState === 'USN_ASTAND' && legacy?.m_IgnoreBuffStrID === stack) {
        return event.nativeIndex === 1;
      }
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ZODIAC_C_SCISSORS') {
      if (event.type === 'NKMEventDamageEffect' && /^DE_NKM_UNIT_ZODIAC_C_SCISSORS_PASSIVE_PV[EP]_[12]$/.test(String(event.nativeFields.m_DEName))) {
        // The entry hit rows only mark recipients and have no rendered impact.
        return false;
      }
      if (this.stateName === 'USN_SKILL1' && event.type === 'NKMEventSound' && event.nativeFields.m_bVoice === true
        && [6, 7].includes(event.nativeIndex ?? 0)) return event.nativeIndex === 6;
    }
    if (this.data.unitStrId === 'NKM_UNIT_CANARY_S_SHIELD_PR') {
      if (!damageEffect && event.type === 'NKMEventDamageEffect' && /^USN_PASSIVE1(?:_AIR)?$/.test(this.stateName)) {
        // The numbered source entries select one bomb on the shared throw clip.
        const tier = /^USN_PASSIVE([123])(?:_AIR)?$/.exec(this.entryState)?.[1];
        if (tier && /^DE_UNIT_CANARY_S_SHIELD_PR_PASSIVE[123](?:_AIR)?$/.test(String(event.nativeFields.m_DEName))) {
          return event.nativeIndex === Number(tier);
        }
      }
      if (damageEffect && event.type === 'NKMEventMove' && Array.isArray(event.condition?.v2)
        && event.condition.v2.some(row => row && typeof row === 'object' && !Array.isArray(row) && row.Type === 'UnitCount')) {
        // Use the source placement for a bomb aimed at the viewer's fixed point.
        return event.nativeFields.m_MoveBase === 'TARGET_UNIT';
      }
    }
    // Keep the timed weapon-folding clip in the fixed preview.
    if (!damageEffect && judyPreviewEnding(this.data.unitStrId, this.stateName, event)) return true;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ZODIAC_C_ARROW' && this.stateName === 'USN_HYPER1'
      && event.type === 'NKMEventDamageEffect') {
      // The same spear prefab has two source paths. Use its aimed path at the fixed preview point.
      if (event.nativeFields.m_DEName === 'DE_UNIT_ZODIAC_C_ARROW_HYPER_SKILL1') return true;
      if (event.nativeFields.m_DEName === 'DE_UNIT_ZODIAC_C_ARROW_HYPER_SKILL1_NO_TARGET') return false;
    }
    // Minha's normal and enhanced selections use different source effects.
    // Each has the same trajectory and main prefab as its boss-target variant.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_G1_C_TAOIST' && event.type === 'NKMEventDamageEffect'
      && ['USN_SKILL1', 'USN_SKILL1_HYPER'].includes(this.stateName)
      && /^DE_NKM_UNIT_G1_C_TAOIST_SKILL[12](?:_BOSS)?$/.test(String(event.nativeFields.m_DEName))) {
      return event.nativeFields.m_DEName === (this.stateName === 'USN_SKILL1'
        ? 'DE_NKM_UNIT_G1_C_TAOIST_SKILL1' : 'DE_NKM_UNIT_G1_C_TAOIST_SKILL2');
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ADMIN_CA_CLOUD' && event.type === 'NKMEventAttack') {
      // The source tiers use the same hit effect and times on the same clip.
      const template = String(event.nativeFields.m_DamageTempletName);
      if (this.stateName === 'USN_PASSIVE1' && /^DT_NKM_UNIT_ADMIN_CA_CLOUD_PASSIVE[1-5]$/.test(template)) {
        return template === 'DT_NKM_UNIT_ADMIN_CA_CLOUD_PASSIVE1';
      }
      if (this.stateName === 'USN_HYPER1' && /^DT_NKM_UNIT_ADMIN_CA_CLOUD_HYPER[1-4](?:_LOOP[12]|_END)?$/.test(template)) {
        return template.startsWith('DT_NKM_UNIT_ADMIN_CA_CLOUD_HYPER1');
      }
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ADMIN_CA_CLOUD' && event.type === 'NKMEventChangeState'
      && event.nativeFields.m_TargetUnitID === 10070 && event.nativeFields.m_ChangeState === 'USN_DAMAGE_DIE') {
      // The source's visual helper closes immediately and has no ending effect.
      return false;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ATELIER_C_TIMEBLADE' && this.stateName === 'USN_PASSIVE1'
      && event.type === 'NKMEventAttack') {
      const tier = /^DT_NKM_UNIT_ATELIER_C_TIMEBLADE_PASSIVE1(?:_([234]))?$/.exec(String(event.nativeFields.m_DamageTempletName));
      if (tier) return (tier[1] ?? '1') === (/:Hits:([1-4])$/.exec(this.entryAction)?.[1] ?? '1');
    }
    if (damageEffect && this.data.unitStrId === 'NKM_UNIT_GAMECIRCLE_C_STAR_PR' && event.type === 'NKMEventAttack') {
      // Both attack tiers use the same impact and cue for the single preview point.
      if (event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_GAMECIRCLE_C_STAR_PR_ATTACK1') return true;
      if (event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_GAMECIRCLE_C_STAR_PR_ATTACK2') return false;
    }
    // Drekavac's reactor uses the same visible hit as the ordinary attack.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_REAPER_M_CYBORG'
      && event.nativeFields.m_DEName === 'DE_NKM_UNIT_REAPER_M_CYBORG_ATTACK1_REACTOR') return false;
    // These device effects mark the support status applied at the same cue.
    if (this.data.unitStrId === 'NKM_UNIT_CHAMBER_S_ENGINEER' && event.type === 'NKMEventEffect') {
      const effect = String(event.nativeFields.m_EffectName);
      if (damageEffect && /^AB_FX_BUFF_CHAMBER_S_ENGINEER_SKILL1_[123]$/.test(effect)) return false;
      if (!damageEffect && (this.stateName === 'USN_SKILL1' || this.stateName === 'USN_PASSIVE')
        && effect === 'AB_FX_BUFF_START_BLUE') return false;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_REAPER_SA_COMMANDER' && this.stateName === 'USN_HYPER_SKILL1') {
      if (event.type === 'NKMEventAttack' && event.nativeFields.m_DamageTempletName === 'DT_UNIT_REAPER_SA_COMMANDER_HYPER1') {
        // Both skill tiers use the same four impact cues in the single-point preview.
        return (event.nativeIndex ?? 0) >= 5;
      }
      if ((event.type === 'NKMEventDamageEffect' && event.nativeFields.m_DEName === 'DE_NKM_UNIT_REAPER_SA_COMMANDER_HYPER1'
        || event.type === 'NKMEventSound' && event.nativeIndex === 6)
        && Array.isArray(event.condition?.v2) && event.condition.v2.some(row =>
          row && typeof row === 'object' && !Array.isArray(row) && row.Type === 'UnitExist')) return false;
    }
    // Morgana's reactor variant shares the ordinary projectile and impact.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ROOT_C_DEMON' && this.stateName === 'USN_ATTACK1') {
      if (event.nativeFields.m_DEName === 'DE_NKM_UNIT_ROOT_C_DEMON_ATTACK1') return true;
      if (event.nativeFields.m_DEName === 'DE_NKM_UNIT_ROOT_C_DEMON_ATTACK1_REACTOR') return false;
    }
    const previewCycles = damageEffect ? 0 : evolveAttackPreviewCycles(this.data, this.stateName, event);
    if (previewCycles) {
      // Select the original ending on the authored final clip, using the
      // animation clock already in use; no battle counter is created or read.
      const completed = this.clock.animationPlayCount - Number(this.clock.animationTime >= this.duration);
      return completed + 1 >= previewCycles;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_C_DELTA_KYLE_AP' && this.stateName === 'USN_PASSIVE_LOOP') {
      // Display the two authored shot variants once each, then the authored
      // ending. This is a preview playlist, not VAR_PASSIVE_REACT_ONCE or a
      // target-count/status simulation. All selected events keep source times,
      // speeds, positions and DE definitions; original condition data stays intact.
      const completed = this.clock.animationPlayCount - Number(this.clock.animationTime >= this.duration);
      const firstClip = completed <= 0;
      const enhanced = (this.data.viewerContext.skillLevels.NKM_UNIT_C_DELTA_KYLE_AP_PASSIVE ?? 0) >= 5;
      if (event.type === 'NKMEventAnimSpeed' && event.nativeIndex === 1) return firstClip && enhanced;
      if (event.type === 'NKMEventDamageEffect') {
        const air = this.entryState === 'USN_PASSIVE_AIR' || this.entryState === 'USN_PASSIVE_DETECTER_AIR';
        // Original rows 4/6 are enhanced ground/air; 7/9 are normal ground/air.
        // Rows 1/3 provide the same initial branch below the authored skill level.
        const selected = firstClip ? (enhanced ? (air ? 6 : 4) : (air ? 3 : 1)) : (air ? 9 : 7);
        return event.nativeIndex === selected;
      }
      if (event.type === 'NKMEventChangeState') return !firstClip && event.nativeIndex === 1;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_CANARY_S_ASSAULT' && this.stateName === 'USN_PASSIVE1'
      && event.type === 'NKMEventDamageEffect' && event.nativeFields.m_DEName === 'DE_UNIT_CANARY_S_ASSAULT_PASSIVE1'
      && event.nativeFields.m_fEventTime === 58 / 60 && [1, 2, 3, 4, 5, 6, 7, 8, 9].includes(event.nativeIndex ?? 0)) {
      // Both visual volleys are selectable. Reuse their original shot timing,
      // height and rotation without an ally roster or a skill predicate.
      const rows = this.entryAction === 'AttackVariant:0' ? [7, 8, 9] : [5, 6];
      return rows.includes(event.nativeIndex ?? 0);
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_BETA_S_REPLICA'
      && /^USN_PASSIVE(?:1|2|1_AIR2)$/.test(this.stateName) && event.type === 'NKMEventDamageEffect'
      && /^DE_UNIT_BETA_S_REPLICA_PASSIVE1_[123](?:_AIR)?$/.test(String(event.nativeFields.m_DEName))) {
      // Select one authored visual at the first source placement.
      const variant = /:Visual:([123])$/.exec(this.entryAction)?.[1] ?? '1';
      return event.nativeIndex === Number(variant);
    }
    // The skill already creates this ground effect at its authored animation cue.
    // The state-end fallback is only for an absent applied status in the client.
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_REPLACER_C_KNIGHT_AP" && this.stateName === "USN_SKILL1"
      && event.type === "NKMEventDamageEffect" && event.nativeIndex === 2
      && event.nativeFields.m_DEName === "DE_UNIT_REPLACER_C_KNIGHT_AP_PASSIVE1" && event.nativeFields.m_bStateEndTime === true
      && event.condition?.legacy.m_IgnoreBuffStrID === "BUFF_REPLACER_C_KNIGHT_AP_PASSIVE_TRIGGER") return false;
    const base = this.data.viewerContext;
    const context: EffectConditionContext = { ...base, hasMaster: damageEffect, master: damageEffect ? base : null, target: null, buffs: [] };
    let compiled = event.condition ?? compileCharacterSpineEffectCondition(event.sourceLayers);
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_C_STREGA_LAURA_RA" && this.stateName === "USN_START"
      && event.type === "NKMEventChangeState" && event.nativeFields.m_TargetUnitID === 10049
      && event.nativeFields.m_ChangeState === "USN_DIE") return false;
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_C_BD_ELIZABETH_RA" && this.stateName === "USN_START"
      && event.type === "NKMEventEffect" && event.nativeFields.m_bHold === true
      && event.nativeFields.m_EffectName === "AB_FX_BUFF_LEADER_BLUE") return false;
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_JUNIOR_C_POLEARM_RA" && this.stateName === "USN_START"
      && event.type === "NKMEventChangeState" && event.nativeFields.m_TargetUnitID === 10055
      && event.nativeFields.m_ChangeState === "USN_DAMAGE_DOWN") return false;
    if (!damageEffect && this.stateName === "USN_HYPER1" && event.type === "NKMEventEffect"
      && (this.data.unitStrId === "NKM_UNIT_C_JAPAN_SETSUNA" || this.data.unitStrId === "NKM_UNIT_C_JAPAN_SETSUNA_RA")
      && (event.nativeFields.m_EffectName === "AB_FX_BUFF_MAP_GREEN" || event.nativeFields.m_EffectName === "AB_FX_BUFF_START_GREEN"))
      return false;
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_C_JAPAN_SETSUNA_RA") {
      if (this.stateName === "USN_HYPER1" && event.type === "NKMEventChangeState"
        && event.nativeFields.m_TargetUnitID === 10054 && event.nativeFields.m_ChangeState === "USN_HYPER_START") return false;
      if (event.type === "NKMEventEffect" && this.stateName === "USN_START"
        && event.nativeFields.m_EffectName === "AB_FX_BUFF_MAP_BLUE") return false;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_SCAVENGER_C_COLLECT_RA' && event.type === 'NKMEventEffect') {
      const effect = event.nativeFields.m_EffectName;
      if (this.stateName === 'USN_START' && effect === 'AB_FX_BUFF_MAP_RED') return false;
      if ((this.stateName === 'USN_START' || this.stateName === 'USN_PASSIVE1') && effect === 'AB_FX_BUFF_START_RED') return false;
    }
    if (!damageEffect && this.stateName === 'USN_PASSIVE1'
      && ['NKM_UNIT_SCAVENGER_C_COLLECT', 'NKM_UNIT_HORIZON_M_LOAN'].includes(this.data.unitStrId)
      && event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_START_RED') return false;
    // This effect plays at the same source cue as Spira's three status applications.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_CORRUPTED_C_SHADOW' && this.stateName === 'USN_PASSIVE'
      && event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_START_RED') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ACADEMY_S_HANDGUN' && event.type === 'NKMEventEffect'
      && (this.stateName === 'USN_START' || this.stateName === 'USN_DAMAGE_DIE')
      && (event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_BLUE' || event.nativeFields.m_EffectName === 'AB_FX_BUFF_START_BLUE')) return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_GEASS_C_LELOUCH_RA' && this.stateName === 'USN_START'
      && event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_RED') return false;
    if (!damageEffect && this.stateName === 'USN_HYPER1'
      && ['NKM_UNIT_JAPAN_C_OROCHI', 'NKM_UNIT_DELTA_CA_JAKE'].includes(this.data.unitStrId)
      && event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_RED') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_JAPAN_C_CRAFTER' && event.type === 'NKMEventEffect') {
      const effect = event.nativeFields.m_EffectName;
      if (this.stateName === 'USN_SKILL1' && effect === 'AB_FX_BUFF_START_BLUE') return false;
      if (this.stateName === 'USN_HYPER_SKILL1' && effect === 'AB_FX_BUFF_MAP_ORANGE') return false;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_C_DELTA_SYLVIA_RB' && this.stateName === 'USN_START'
      && event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_ORANGE') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ESPR_S_DOCTOR' && this.stateName === 'USN_PHASECHANGE'
      && event.type === 'NKMEventEffect' && (event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_RED'
        || event.nativeFields.m_EffectName === 'AB_FX_BUFF_START_RED')) return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_C_ALT_XIAOLIN_RB'
      && event.type === 'NKMEventChangeState' && event.nativeFields.m_TargetUnitID === 10047) return false;
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_C_ZODIAC_CHARLOTTE_RA") {
      // These source rows share the same hit effect and time window.
      if (event.type === "NKMEventAttack" && compiled.v2 === null) {
        const template = event.nativeFields.m_DamageTempletName;
        if (this.stateName === "USN_SKILL1" && template === "DT_UNIT_C_ZODIAC_CHARLOTTE_RA_SKILL1") {
          return event.nativeIndex === 3;
        }
        if ((this.stateName === "USN_ATTACK1" && template === "DT_UNIT_C_ZODIAC_CHARLOTTE_RA_ATTACK1")
          || (this.stateName === "USN_HYPER1" && template === "DT_UNIT_C_ZODIAC_CHARLOTTE_RA_HYPER1")) {
          return compiled.legacy.m_IgnoreBuffStrID === "BUFF_CHARLOTTE_PASSIVE";
        }
      }
      if (this.stateName === "USN_LEADER" && event.type === "NKMEventEffect"
        && event.nativeFields.m_bHold === true && event.nativeFields.m_EffectName === "AB_FX_BUFF_LEADER_BLUE") return false;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_C_KIM_CHEOLSU_RA' && Array.isArray(compiled.v2)
      && compiled.v2.length === 1) {
      const predicate = compiled.v2[0];
      if (predicate && typeof predicate === 'object' && !Array.isArray(predicate) && predicate.Type === 'Buff'
        && predicate.m_BuffStrID === 'BUFF_KIM_CHEOLSU_RA_PASSIVE') {
        if (this.stateName === 'USN_ATTACK1' && event.type === 'NKMEventDamageEffect'
          && ['DE_NKM_UNIT_C_KIM_CHEOLSU_RA_ATTACK1', 'DE_NKM_UNIT_C_KIM_CHEOLSU_RA_ATTACK1_MODE'].includes(String(event.nativeFields.m_DEName))) {
          return (predicate.m_bIgnore !== true) === (this.entryAction === 'AttackVariant:0');
        }
        if (this.stateName === 'USN_PHASECHANGE' && event.type === 'NKMEventEffect'
          && event.nativeFields.m_EffectName === 'AB_FX_KIM_CHEOLSU_RA_PASSIVE1') return predicate.m_bIgnore === true;
      }
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_BAR_S_BARTENDER_PR' && this.stateName === 'USN_ATTACK1_LOOP'
      && event.type === 'NKMEventChangeState' && event.nativeFields.m_ChangeState === 'USN_PASSIVE1'
      && Array.isArray(compiled.v2) && compiled.v2.length === 1 && compiled.v2[0] === 'IS_PASSIVE1_COOLTIME_ING_NOT') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ESPR_CA_BLUE' && Object.keys(compiled.legacy).length === 0) {
      if (event.type === 'NKMEventChangeState' && this.stateName === 'USN_HYPER_SKILL1_LOOP'
        && event.nativeFields.m_ChangeState === 'USN_HYPER_SKILL1_FORCE_END' && compiled.v2 === 'HYPER_KILL') return false;
      if (event.type === 'NKMEventAttack'
        && ['DT_UNIT_ESPR_CA_BLUE_ATTACK1', 'DT_UNIT_ESPR_CA_BLUE_PASSIVE1'].includes(String(event.nativeFields.m_DamageTempletName))
        && (compiled.v2 === 'PASSIVE_LEVEL_1to4' || compiled.v2 === 'PASSIVE_LEVEL_5')) {
        return compiled.v2 === 'PASSIVE_LEVEL_5';
      }
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ALT_C_SEO_YOON_PR'
      && (this.stateName === 'USN_HYPER1' || this.stateName === 'USN_HYPER1_AIR')
      && event.type === 'NKMEventAttack' && Object.keys(compiled.legacy).length === 0
      && Array.isArray(compiled.v2) && compiled.v2.length === 1) {
      // Both source variants have the same hit effect and event window.
      const template = event.nativeFields.m_DamageTempletName;
      if (template === 'DT_UNIT_ALT_C_SEO_YOON_PR_HYPER1_END_ONEKILL' && compiled.v2[0] === 'IS_HYPER_LEVEL_LESS_4') return false;
      if (template === 'DT_UNIT_ALT_C_SEO_YOON_PR_HYPER1_END_ONEKILL_LV5' && compiled.v2[0] === 'IS_HYPER_LEVEL_OVER_5') return true;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_DANMACHI_CA_AIS' && this.stateName === 'USN_HYPER1'
      && event.type === 'NKMEventAttack' && Object.keys(compiled.legacy).length === 0
      && ['DT_UNIT_DANMACHI_CA_AIS_HYPER1', 'DT_UNIT_DANMACHI_CA_AIS_HYPER1_END'].includes(String(event.nativeFields.m_DamageTempletName))
      && (compiled.v2 === 'HYPER_LEVEL_1to4' || compiled.v2 === 'HYPER_LEVEL_5')) {
      // The two rows at each source time differ only in how many targets they hit.
      return compiled.v2 === 'HYPER_LEVEL_5';
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ADMIN_C_AURA'
      && event.type === 'NKMEventSound' && event.nativeFields.m_bVoice === true
      && Object.keys(compiled.legacy).length === 0 && Array.isArray(compiled.v2) && compiled.v2.length === 1) {
      const row = compiled.v2[0];
      if (row && typeof row === 'object' && !Array.isArray(row) && row.Type === 'EventVariable'
        && row.m_Name === 'VALUE_RANDOM_VOICE_SELECT' && Array.isArray(row.m_Value)
        && row.m_Value.length === 2 && row.m_Value[0] === row.m_Value[1]) return row.m_Value[0] === 0;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_VATICAN_C_CINDY_PR'
      && (this.stateName === 'USN_PASSIVE1' || this.stateName === 'USN_PASSIVE1_AIR')
      && event.type === 'NKMEventSound' && event.nativeFields.m_bVoice === true
      && Object.keys(compiled.legacy).length === 0 && Array.isArray(compiled.v2) && compiled.v2.length === 1) {
      const row = compiled.v2[0];
      if (row && typeof row === 'object' && !Array.isArray(row) && row.Type === 'EventVariable'
        && row.m_Name === 'COOLDOWN' && Array.isArray(row.m_Value) && row.m_Value.length === 2) {
        // Use the original always-play voice row in the isolated preview.
        return row.m_Value[0] === 0 && row.m_Value[1] === 39;
      }
    }
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_RAS_MA_DINO" && Object.keys(compiled.legacy).length === 0
      && Array.isArray(compiled.v2) && compiled.v2.length === 1) {
      const detail = compiled.v2[0];
      if (detail && typeof detail === "object" && !Array.isArray(detail) && detail.Type === "Buff") {
        // Preview both original casts through the action selector.
        if (detail.m_BuffStrID === "BUFF_UNIT_RAS_MA_DINO_HYPER1"
          && ["USN_SKILL1", "USN_PASSIVE1"].includes(this.stateName)) {
          const enhanced = this.entryAction === "SkillVariant:0" || this.entryAction === "AttackVariant:1";
          return detail.Inverse === true ? !enhanced : enhanced;
        }
        if (this.stateName === "USN_HYPER1" && detail.m_BuffStrID === "BUFF_UNIT_RAS_MA_DINO_KID"
          && event.type === "NKMEventEffect" && event.nativeFields.m_EffectName === "AB_FX_RAS_MA_DINO_KID_HYPER1") return true;
      }
    }
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_HARMONY_C_BASSOON"
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1) {
      const buff = compiled.legacy.m_NeedBuffStrID;
      // Keep the authored attack cue and let the passive be selected directly.
      if (this.stateName === "USN_ATTACK1_LOOP") {
        if (event.type === "NKMEventChangeState" && event.nativeFields.m_ChangeState === "USN_PASSIVE1"
          && buff === "BUFF_HARMONY_C_BASSOON_PASSIVE_TRIGGER") return false;
        if (event.type === "NKMEventDamageEffect" && event.nativeFields.m_DEName === "DE_UNIT_HARMONY_C_BASSON_ATTACK1"
          && buff === "BUFF_HARMONY_C_BASSOON_ATTACK1_2") return true;
      }
      // The conductor bonus repeats the same skill visual at a later time.
      if (this.stateName === "USN_SKILL1" && event.type === "NKMEventDamageEffect"
        && event.nativeFields.m_DEName === "DE_UNIT_HARMONY_C_BASSON_SKILL1"
        && buff === "BUFF_HARMONY_CA_CONDUCT_PASSIVE2") return false;
    }
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_HARMONY_C_BASSOON" && event.type === "NKMEventChangeState"
      && event.nativeFields.m_TargetUnitID === 10061 && compiled.v2 === null && Object.keys(compiled.legacy).length === 0
      && ((this.stateName === "USN_PASSIVE1" && event.nativeFields.m_ChangeState === "USN_DIE1")
        || (this.stateName === "USN_SKILL1" && event.nativeFields.m_ChangeState === "USN_SKILL1"))) return false;
    // A selected enhanced Christina attack plays through its own ending.
    // The separate HYPER_END action displays the form's exit motion.
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_SECURITY_CA_SERGEANT" && event.type === "NKMEventChangeState"
      && ["USN_ATTACK1_LOOP_HYPER", "USN_ATTACK1_LOOP_AIR_HYPER"].includes(this.stateName)
      && event.nativeFields.m_ChangeState === "USN_HYPER_END" && compiled.v2 === null
      && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_IgnoreBuffStrID === "BUFF_SECURITY_CA_SERGEANT_HYPER1") return false;
    // Lambda's five target-selection rows share the same visible cue. Use the
    // original ordinary target-position row at the viewer's fixed target.
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_ESPR_C_SWORD" && event.type === "NKMEventDamageEffect"
      && ["USN_ATTACK1_LOOP", "USN_SKILL1", "USN_HYPER1"].includes(this.stateName)
      && Array.isArray(compiled.v2) && compiled.v2.length === 1) {
      const macro = compiled.v2[0];
      if (macro === "IS_FAR_STRIKER_ATTACK_NOT") return event.nativeIndex === 1 && event.nativeFields.m_bTargetPos === true;
      if (["IS_FAR_STRIKER_ATTACK", "IS_FAR_STRIKER_ATTACK_EXCEPT_CLOCKING", "IS_FAR_STRIKER_ATTACK_DETECTER",
        "IS_FAR_STRIKER_ATTACK_DETECTER_NO_STRIKER"].includes(String(macro))) return false;
    }
    // Chifuyu's three buff-stack branches have identical hit visuals and times.
    // Display the first source row once without modeling stacks or debuffs.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_JAPAN_CA_SENHIME' && this.stateName === 'USN_SKILL1'
      && event.type === 'NKMEventAttack' && [1, 2, 3].includes(event.nativeIndex ?? 0)
      && ['DT_NKM_UNIT_CA_JAPAN_SENHIME_SKILL1', 'DT_NKM_UNIT_CA_JAPAN_SENHIME_SKILL1_LV5']
        .includes(String(event.nativeFields.m_DamageTempletName))) return event.nativeIndex === 1;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_RAS_MA_TOWER' && compiled.v2 === null) {
      const continuations: Readonly<Record<string, string>> = { USN_ATTACK1: 'USN_PASSIVE', USN_ATTACK1_AIR: 'USN_PASSIVE_AIR', USN_SKILL1: 'USN_PASSIVE_SKILL' };
      const continuation = continuations[this.stateName];
      // These continuations are explicit viewer choices; no roster or buff
      // predicate is evaluated while showing the ordinary selected motion.
      if (event.type === 'NKMEventChangeState' && continuation && event.nativeFields.m_ChangeState === continuation
        && ((compiled.legacy.m_ReqUnitCond === 'ANY' && Array.isArray(compiled.legacy.m_listReqUnit)
          && compiled.legacy.m_listReqUnit.length === 1 && compiled.legacy.m_listReqUnit[0] === 10053)
          || compiled.legacy.m_NeedBuffStrID === 'BUFF_RAS_MA_TOWER_PASSIVE_LV5')) return false;
      const template = this.stateName === 'USN_PASSIVE_SKILL' ? 'DT_UNIT_RAS_MA_TOWER_SKILL1_PASSIVE' : 'DT_UNIT_RAS_MA_TOWER_PASSIVE';
      if (['USN_PASSIVE', 'USN_PASSIVE_AIR', 'USN_PASSIVE_SKILL'].includes(this.stateName)
        && event.type === 'NKMEventAttack' && event.nativeFields.m_DamageTempletName === template
        && Object.keys(compiled.legacy).length === 1) {
        // Both source rows have the same hit visual and timing. The second
        // changes only forced critical damage, which this viewer does not run.
        if (event.nativeIndex === 1 && compiled.legacy.m_IgnoreBuffStrID === 'BUFF_RAS_MA_TOWER_HYPER_LV5') return true;
        if (event.nativeIndex === 2 && compiled.legacy.m_NeedBuffStrID === 'BUFF_RAS_MA_TOWER_HYPER_LV5'
          && event.nativeFields.m_bForceCritical === true) return false;
      }
    }
    // Levia's counter is an independent visual selection. The skill playlist
    // shows the source stance and exit without a received-hit or buff snapshot.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_MILITIA_C_SCISSOR'
      && this.stateName === 'USN_PASSIVE1_LOOP' && event.type === 'NKMEventChangeState'
      && event.nativeFields.m_ChangeState === 'USN_PASSIVE1_ATTACK') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_BORDER_SA_HORSE' && event.type === 'NKMEventChangeState') {
      const fields = event.nativeFields;
      // The caster's own command motion remains visible. Orders to other
      // soldiers do not start a squad or require an allied combat simulation.
      if (this.stateName === 'USN_PASSIVE1' && [1224, 10052, 10057].includes(Number(fields.m_TargetUnitID))
        && ['USN_PASSIVE1', 'USN_PASSIVE1_END'].includes(String(fields.m_ChangeState))) return false;
      // Keep the source ordinary firing transition at its authored time;
      // no FORCEHIT buff registry or buff lifetime is needed for this preview.
      if (compiled.v2 === null && Object.keys(compiled.legacy).length === 1
        && compiled.legacy.m_IgnoreBuffStrID === 'BUFF_BORDER_SA_HORSE_PASSIVE_FORCEHIT'
        && fields.m_fEventTime === 1.2
        && ((this.stateName === 'USN_ATTACK1_LOOP_RANGEUP' && fields.m_ChangeState === 'USN_ATTACK1_LOOP')
          || (this.stateName === 'USN_ATTACK1_LOOP_AIR_RANGEUP' && fields.m_ChangeState === 'USN_ATTACK1_LOOP_AIR'))) return true;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_VATICAN_C_BOOK' && event.type === 'NKMEventChangeState'
      && ['USN_PASSIVE_LOOP', 'USN_PASSIVE_LOOP_AIR'].includes(this.stateName)
      && event.nativeFields.m_ChangeState === 'USN_PASSIVE_END'
      && event.nativeFields.m_bAnimTime === true && event.nativeFields.m_fEventTime === 1 / 30
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_IgnoreBuffStrID === 'BUFF_VATICAN_C_BOOK_PASSIVE') {
      // Show one complete authored firing clip and its original ending.
      // The viewer needs neither a buff snapshot nor its 99-second fallback.
      return this.clock.animationPlayCount > 0;
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_HARMONY_CA_CONDUCT') {
      // Map milestones and buff cleanup are battle transitions. The original
      // cast and held appearances are independently selectable in this viewer.
      if (event.type === 'NKMEventChangeState'
        && ((this.stateName === 'USN_ATTACK1' && event.nativeFields.m_ChangeState === 'USN_PASSIVE2')
          || (this.stateName === 'USN_HYPER1_END2' && event.nativeFields.m_ChangeState === 'USN_HYPER1_END3'))) return false;
      if (this.stateName === 'USN_PASSIVE2' && compiled.v2 === null
        && (compiled.legacy.m_NeedBuffStrID === 'BUFF_HARMONY_CA_CONDUCT_SUMMON_TRIGGER'
          || compiled.legacy.m_IgnoreBuffStrID === 'BUFF_HARMONY_CA_CONDUCT_SUMMON_TRIGGER')) {
        const index = /^FollowUpAttack:([0-3])$/.exec(this.entryAction)?.[1] ?? '0';
        const selected = Number(index);
        // Corresponding effect, instrument sound and voice retain source times.
        if (event.type === 'NKMEventDamageEffect') {
          const key = characterSpineDamageEffectRenderKey(this.data.unitStrId, this.stateName, event);
          return event.nativeIndex === selected + 1 && ![...this.unitDamageEffects.values()]
            .some(effect => !effect.runtime.clock.dead && effect.renderKey === key);
        }
        if (event.type === 'NKMEventSound') return event.nativeIndex === selected + 4 || event.nativeIndex === selected + 8;
      }
    }
    // Mors's two skill-ending rows have identical hit visuals and event times;
    // only the omitted recipient debuff overlap differs. Keep that source hit
    // once and retain the skill-level predicate without an EventVariable store.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_CORRUPTED_M_ARMOR'
      && event.type === 'NKMEventAttack' && Object.keys(compiled.legacy).length === 0
      && Array.isArray(compiled.v2) && compiled.v2.length === 2
      && ['DT_NKM_UNIT_CORRUPTED_M_ARMOR_SKILL1_END_LV5_VER2', 'DT_NKM_UNIT_CORRUPTED_M_ARMOR_SKILL1_END_LV5_UP']
        .includes(String(event.nativeFields.m_DamageTempletName))) {
      const nodes = compiled.v2.filter((node): node is NativeObject => node !== null && typeof node === 'object' && !Array.isArray(node));
      const variable = nodes.find(node => node.Type === 'EventVariable');
      const skill = nodes.find(node => node.Type === 'SkillLevel');
      const enhanced = event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_CORRUPTED_M_ARMOR_SKILL1_END_LV5_UP';
      if (variable?.m_Name === 'VAR_SKILL1_STACK_UP' && Array.isArray(variable.m_Value)
        && variable.m_Value.length === 2 && variable.m_Value.every(value => value === (enhanced ? 1 : 0))
        && skill?.m_SkillStrID === 'NKM_UNIT_CORRUPTED_M_ARMOR_SKILL') {
        if (enhanced) return false;
        compiled = { ...compiled, v2: [skill] };
      }
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_JAPAN_C_OROCHI' && this.stateName === 'USN_ATTACK1_LOOP'
      && event.type === 'NKMEventDamageEffect' && event.nativeFields.m_DEName === 'DE_UNIT_JAPAN_C_OROCHI_PASSIVE'
      && compiled.v2 === null && compiled.legacy.m_NeedBuffStrID === 'BUFF_JAPAN_OROCHI_PASSIVE_STACK') {
      // The optional strike is a direct visual choice on the first authored
      // loop. No hit stacks or applied buffs are created or counted.
      const level = this.data.viewerContext.skillLevels.NKM_UNIT_JAPAN_C_OROCHI_PASSIVE ?? 0;
      return this.entryAction === 'AttackVariant:0' && this.clock.animationPlayCount === 0
        && event.nativeIndex === (level >= 5 ? 3 : 2);
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_HARMONY_C_VIOLIN' && this.stateName === 'USN_SKILL1'
      && event.type === 'NKMEventDamageEffect' && event.nativeFields.m_DEName === 'DE_HARMONY_C_VIOLIN_PASSIVE'
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_NeedBuffStrID === 'BUFF_HARMONY_CA_CONDUCT_PASSIVE2') {
      // This explicit visual choice reuses the original projectile event.
      // No roster, critical-hit counter or applied-buff state is simulated.
      return this.entryAction === 'SkillVariant:0';
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_HARMONY_C_BASS' && compiled.v2 === null
      && Object.keys(compiled.legacy).length === 1) {
      // These sounds belong to the omitted recipient-heal trigger, while the
      // original caster's own instrument and motion sounds remain available.
      if (this.stateName === 'USN_ATTACK1_LOOP' && event.type === 'NKMEventSound'
        && compiled.legacy.m_NeedBuffStrID === 'BUFF_HARMONY_C_BASS_PASSIVE_STACK') return false;
      // As with the violin's note, show the optional original projectile through
      // a direct selection without requiring another musician or a buff state.
      if (this.stateName === 'USN_SKILL1' && event.type === 'NKMEventDamageEffect'
        && event.nativeFields.m_DEName === 'DE_HARMONY_C_BASS_SKILL1'
        && compiled.legacy.m_NeedBuffStrID === 'BUFF_HARMONY_CA_CONDUCT_PASSIVE2') return this.entryAction === 'SkillVariant:0';
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_HARMONY_C_TRUMPET' && this.stateName === 'USN_SKILL1'
      && event.type === 'NKMEventDamageEffect' && event.nativeIndex === 2
      && event.nativeFields.m_DEName === 'DE_NKM_UNIT_HARMONY_C_TRUMPET_SKILL1_SECOND'
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_NeedBuffStrID === 'BUFF_HARMONY_CA_CONDUCT_PASSIVE2') {
      // Reuse the optional-projectile selection for the second authored cast.
      return this.entryAction === 'SkillVariant:0';
    }
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_HORIZON_M_LOAN' && this.stateName === 'USN_SKILL1'
      && compiled.v2 === null) {
      const red = this.entryAction === 'SkillVariant:0';
      // The three original attack rows share their hit visuals and timing;
      // their damage/reaction upgrades do not need separate viewer hits.
      if (event.type === 'NKMEventAttack' && [1, 2, 3].includes(event.nativeIndex ?? 0)
        && ['DT_UNIT_HORIZON_M_LOAN_SKILL1', 'DT_UNIT_HORIZON_M_LOAN_SKILL1_PHASE',
          'DT_UNIT_HORIZON_M_LOAN_SKILL1_PHASE_LV5'].includes(String(event.nativeFields.m_DamageTempletName))) return event.nativeIndex === 1;
      if (['NKMEventEffect', 'NKMEventSound'].includes(event.type ?? '') && Object.keys(compiled.legacy).length === 1) {
        if (compiled.legacy.m_NeedBuffStrID === 'BUFF_HORIZON_M_LOAN_PHASECHANGE') return red;
        if (compiled.legacy.m_IgnoreBuffStrID === 'BUFF_HORIZON_M_LOAN_PHASECHANGE') return !red;
      }
    }
    // Gremory's original departure is a separate visual selection. START keeps
    // its authored ending without evaluating the omitted ally-buff snapshot.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_BAR_C_CEO' && this.stateName === 'USN_START'
      && event.type === 'NKMEventChangeState' && event.nativeFields.m_ChangeState === 'USN_MOVE'
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_IgnoreBuffStrID === 'BUFF_BAR_C_CEO_ALLY') return false;
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_ALPHA_CA_JIA' && this.stateName === 'USN_HYPER1') {
      // The orange map cue leads into the team buff and hidden field callback.
      if (event.type === 'NKMEventEffect' && event.nativeFields.m_EffectName === 'AB_FX_BUFF_MAP_ORANGE') return false;
      if (event.type === 'NKMEventChangeState' && event.nativeFields.m_TargetUnitID === 10048
        && event.nativeFields.m_ChangeState === 'USN_HYPER1'
        && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
        && compiled.legacy.m_NeedBuffStrID === 'BUFF_ALPHA_CA_JIA_HYPER_TRIGGER') return false;
    }
    // Sol's stack-dependent follow-up is a separate viewer selection. Keep
    // each selected motion intact without a buff registry or stack counter.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_GUILTY_C_SOL'
      && event.type === 'NKMEventChangeState' && event.nativeFields.m_ChangeState === 'USN_PASSIVE'
      && compiled.v2 === null && compiled.legacy.m_NeedBuffStrID === 'BUFF_GUILTY_SOL_PASSIVE_STACK'
      && Array.isArray(compiled.legacy.m_NeedBuffOverlapCount)
      && compiled.legacy.m_NeedBuffOverlapCount[0] === 5 && compiled.legacy.m_NeedBuffOverlapCount[1] === 5) return false;
    // Rosaria's ordinary/forced-critical rows share the same hit template and
    // timing. Select the ordinary source row without an applied-buff registry.
    if (damageEffect && this.data.unitStrId === 'NKM_UNIT_FALLEN_CA_ROSARIA'
      && event.type === 'NKMEventAttack' && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && ['DT_NKM_UNIT_FALLEN_CA_ROSARIA_ATTACK1', 'DT_NKM_UNIT_FALLEN_CA_ROSARIA_PASSIVE1']
        .includes(String(event.nativeFields.m_DamageTempletName))) {
      if (event.nativeIndex === 1 && compiled.legacy.m_IgnoreBuffStrID === 'BUFF_FALLEN_CA_ROSARIA_HYPER_FORCECRITICAL') return true;
      if (event.nativeIndex === 2 && compiled.legacy.m_NeedBuffStrID === 'BUFF_FALLEN_CA_ROSARIA_HYPER_FORCECRITICAL'
        && event.nativeFields.m_bForceCritical === true) return false;
    }
    // Zwei's three master-skill/buff branches have identical visual payloads;
    // the third only adds true damage. Show the first source visual once.
    if (damageEffect && this.data.unitStrId === "NKM_UNIT_BARCODE_C_CHILDREN_SUMMON"
      && event.type === "NKMEventAttack" && compiled.v2 === null
      && event.nativeFields.m_DamageTempletName === "DT_UNIT_BARCODE_C_CHIDREN_SUMMON_SKILL1"
      && compiled.legacy.m_MasterSkillStrID === "NKM_UNIT_BARCODE_C_CHILDREN_SKILL"
      && [1, 2, 3].includes(event.nativeIndex ?? 0)) return event.nativeIndex === 1;
    // Rita's passive tiers share the same four hit visuals and source timing.
    // Display that original visual once; damage, stun and reactor counters are
    // outside the viewer. Keep the original conditions in the source data.
    if (damageEffect && this.data.unitStrId === "NKM_UNIT_HORIZON_C_STAND" && event.type === "NKMEventAttack"
      && ["DT_UNIT_HORIZON_C_STAND_PASSIVE", "DT_UNIT_HORIZON_C_STAND_PASSIVE_REACTOR1",
        "DT_UNIT_HORIZON_C_STAND_PASSIVE_LV5"].includes(String(event.nativeFields.m_DamageTempletName))
      && [1, 2, 3].includes(event.nativeIndex ?? 0)) return event.nativeIndex === 1;
    // Veronica's two damage branches use identical cast/hit visuals. Display
    // the original ordinary pair once; buff state and true damage stay omitted.
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_MAID_S_LEADER" && this.stateName === "USN_SKILL1"
      && event.type === "NKMEventAttack" && compiled.v2 === null && Object.keys(compiled.legacy).length === 3
      && compiled.legacy.m_SkillStrID === "NKM_UNIT_MAID_S_LEADER_SKILL"
      && Array.isArray(compiled.legacy.m_SkillLevel) && compiled.legacy.m_SkillLevel[0] === 5 && compiled.legacy.m_SkillLevel[1] === 99) {
      const template = event.nativeFields.m_DamageTempletName;
      if (((event.nativeIndex === 5 && template === "DT_UNIT_MAID_S_LEADER_SKILL1_REACTOR")
        || (event.nativeIndex === 6 && template === "DT_UNIT_MAID_S_LEADER_SKILL1_REACTOR_END"))
        && compiled.legacy.m_NeedBuffStrID === "BUFF_MAID_LEADER_PASSIVE2") return false;
      if (((event.nativeIndex === 3 && template === "DT_UNIT_MAID_S_LEADER_SKILL1")
        || (event.nativeIndex === 4 && template === "DT_UNIT_MAID_S_LEADER_SKILL1_END"))
        && compiled.legacy.m_IgnoreBuffStrID === "BUFF_MAID_LEADER_PASSIVE2") {
        const legacy = { ...compiled.legacy }; delete legacy.m_IgnoreBuffStrID;
        compiled = { ...compiled, legacy };
      }
    }
    // Explicitly selected Alex phase motions retain their original one-shot
    // casting charge and sound. Buff application remains outside the viewer.
    if (!damageEffect && this.data.unitStrId === "NKM_UNIT_C_ADMIN_GREATSWORD"
      && ["USN_PASSIVE_ATTACK1", "USN_SKILL1_PHASE", "USN_HYPER_SKILL1_PHASE"].includes(this.stateName)
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_IgnoreBuffStrID === "BUFF_ADMIN_GREATSWORD_PASSIVE"
      && ((event.type === "NKMEventEffect" && event.nativeFields.m_EffectName === "AB_FX_NKM_UNIT_C_ADMIN_GREATSWORD_PASSIVE_CHARGE")
        || (event.type === "NKMEventSound" && !flag(event.nativeFields, "m_bVoice")
          && readNativeSoundEvent(event).names.includes("FX_COMBAT_ALL_MAGIC_SPELL_DARK_09")))) return true;
    // Hilde's ordinary ultimate line and the line addressed to Rosaria share
    // a cue. Use the ordinary line in the standalone preview.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_FENRIR_CA_HILDE_PR' && this.stateName === 'USN_HYPER1'
      && event.type === 'NKMEventSound' && flag(event.nativeFields, 'm_bVoice') && Array.isArray(compiled.v2)) {
      const [condition] = compiled.v2;
      if (compiled.v2.length === 1 && condition && typeof condition === 'object' && !Array.isArray(condition)
        && condition.Type === 'UnitExist' && condition.m_bReqUnitEnemy === true
        && Array.isArray(condition.m_listReqUnit) && condition.m_listReqUnit.length === 1
        && condition.m_listReqUnit[0] === 1239) return condition.m_ReqUnitCond === 'NOT_ALL';
    }
    // Kyra's voice alternatives depend on battle-only stacks. The ordinary
    // skill line and unconditional ultimate line accompany the preview.
    if (!damageEffect && this.data.unitStrId === 'NKM_UNIT_FRONTBAY_C_HARPOON' && event.type === 'NKMEventSound'
      && flag(event.nativeFields, 'm_bVoice') && Array.isArray(compiled.v2)) {
      if (compiled.v2.some(row => row === 'IS_PASSIVE1_BUFF_EXIST' || row === 'IS_PASSIVE1_BUFF_FULL'
        || row === 'IS_HYPER_SKILL1_LV5_COUNT_EXIST')) return false;
      if (compiled.v2.length === 1 && compiled.v2[0] === 'IS_PASSIVE1_BUFF_FULL_NOT') return true;
    }
    // Roster- or buff-dependent voice lines require omitted battle state. Skip
    // those voice rows while preserving ordinary sounds and visual events.
    if (event.type === "NKMEventSound" && flag(event.nativeFields, "m_bVoice") && compiled.v2 === null
      && (Object.hasOwn(compiled.legacy, "m_ReqUnitCond") || Object.hasOwn(compiled.legacy, "m_listReqUnit")
        || Object.hasOwn(compiled.legacy, "m_NeedBuffStrID"))) return false;
    const result = evaluateCharacterSpineEffectCondition(compiled, context);
    for (const item of result.diagnostics) this.report(`${item.field}: ${item.message}`);
    return result.passes;
  }
  private targetCondition(event: CharacterMotionEvent): boolean {
    if (this.data.unitStrId === 'NKM_UNIT_ZODIAC_C_SCISSORS'
      && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_ZODIAC_C_SCISSORS_SKILL1_PASSIVE') {
      // The linked visual uses a single preview point; the PvE source rows carry the impacts.
      const conditions = event.objectFieldLayers?.m_ConditionTargetV2?.at(-1);
      if (Array.isArray(conditions)) return conditions.some(row => row && typeof row === 'object' && !Array.isArray(row) && row.Type === 'PVE');
    }
    if (this.data.unitStrId === 'NKM_UNIT_ADMIN_CA_CLOUD'
      && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_ADMIN_CA_CLOUD_SKILL1'
      && event.objectFieldLayers?.m_ConditionTargetV2?.length) return false;
    if (this.data.unitStrId === 'NKM_UNIT_ZODIAC_C_ARROW'
      && event.nativeFields.m_DamageTempletName === 'DT_UNIT_ZODIAC_C_ARROW_SKILL1_DUMMY') {
      // The source preview data already places the linked follow-up at the authored cue.
      return false;
    }
    // Judy's reactor row applies a buff at zero damage. Her ultimate has a separate projectile.
    if (this.data.unitStrId === 'NKM_UNIT_ADMIN_C_RABBIT' && this.stateName === 'USN_HYPER1'
      && event.nativeFields.m_DamageTempletName === 'DT_UNIT_ADMIN_C_RABBIT_HYPER1_REACTOR') return false;
    // The explosion's damaging row already plays the same hit visual as its buff-only row.
    if (this.data.unitStrId === 'NKM_UNIT_REAPER_M_CYBORG'
      && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_REAPER_M_CYBORG_SKILL1_DUMMY') return false;
    // Mordred's later hold cue applies a status at zero damage.
    if (this.data.unitStrId === 'NKM_UNIT_ROOT_CA_HUNTRESS'
      && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_ROOT_CA_HUNTRESS_ATTACK1_HOLD') return false;
    // Ecclesia's count cue has only a ground dummy hit and changes a status.
    if (this.data.unitStrId === "NKM_UNIT_HARMONY_CA_ARMOR" && this.stateName === "USN_HYPER1"
      && !this.options.target?.isAirUnit && event.nativeFields.m_NKM_DAMAGE_TARGET_TYPE === "NDTT_ALL_NOT_SELF"
      && event.nativeFields.m_DamageTempletName === "DT_NKM_UNIT_HARMONY_CA_ARMOR_HYPER1_COUNT") return false;
    // Titan's deployment row applies a status. Its source ground hit has no renderer.
    if (this.data.unitStrId === "NKM_UNIT_M_FUTURE_TITAN_RA" && this.stateName === "USN_START"
      && !this.options.target?.isAirUnit && event.nativeFields.m_NKM_DAMAGE_TARGET_TYPE === "NDTT_ALL_NOT_SELF"
      && event.nativeFields.m_DamageTempletName === "DT_NKM_UNIT_M_FUTURE_TITAN_PASSIVE1_LV5_RA") return false;
    // Applying support buffs to recipients is outside this viewer. The caster's
    // own skill effects still play independently of these application events.
    if (String(event.nativeFields.m_NKM_DAMAGE_TARGET_TYPE ?? "").startsWith("NDTT_MY_TEAM")) return false;
    // Nicole's extra percentage-HP damage row has only a DUMMY ground hit.
    // Keep the original projectile, ending and primary hits without requesting
    // a boss profile for this invisible damage-only row in the ground preview.
    if (this.data.unitStrId === "NKM_UNIT_BAR_S_BARTENDER" && !this.options.target?.isAirUnit
      && ["DT_UNIT_S_BARTENDER_SKILL1_HP", "DT_UNIT_S_BARTENDER_SKILL1_HP_LV5"]
        .includes(String(event.nativeFields.m_DamageTempletName))) return false;
    if (this.data.unitStrId === 'NKM_UNIT_BAR_S_BARTENDER_PR' && this.stateName === 'USN_SKILL1'
      && ['DT_UNIT_BAR_S_BARTENDER_PR_SKILL1_DEBUFF', 'DT_UNIT_BAR_S_BARTENDER_PR_SKILL1_DEBUFF_UP']
        .includes(String(event.nativeFields.m_DamageTempletName))) return false;
    // Regina's freeze-dependent extra damage rows have no ground hit visual.
    // Keep her original casting/mains and ordinary hits without recipient status.
    if (this.data.unitStrId === "NKM_UNIT_ESPR_CA_FROZEN" && !this.options.target?.isAirUnit
      && ["DT_UNIT_ESPR_CA_FROZEN_HYPER1_FREEZE_EXTRA", "DT_UNIT_ESPR_CA_FROZEN_SKILL1_LV5",
        "DT_UNIT_ESPR_CA_FROZEN_SKILL1_FREEZE_EXTRA"].includes(String(event.nativeFields.m_DamageTempletName))) return false;
    const compiled = compileCharacterSpineEffectCondition(event.sourceLayers, "m_ConditionTarget");
    // Macy's two later hits use the same impact as the first two at distinct
    // source times. The standalone preview has no recipient buff or HP state.
    if (this.data.unitStrId === 'NKM_UNIT_ADMIN_C_RAT' && event.type === 'NKMEventAttack'
      && ['USN_ATTACK1', 'USN_ATTACK1_AIR'].includes(this.stateName)
      && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_ADMIN_C_RAT_ATTACK1_UPPER50') return true;
    if (this.data.unitStrId === 'NKM_UNIT_G1_C_TAOIST' && event.type === 'NKMEventAttack'
      && /^DT_NKM_UNIT_G1_C_TAOIST_SKILL1(?:_NOFURY|_WHEN_HYPER)?$/.test(String(event.nativeFields.m_DamageTempletName))
      && Array.isArray(compiled.v2)) {
      const [enemy, boss] = compiled.v2;
      if (compiled.v2.length === 2 && enemy && typeof enemy === 'object' && !Array.isArray(enemy) && enemy.Type === 'Enemy'
        && boss && typeof boss === 'object' && !Array.isArray(boss) && boss.Type === 'Boss' && boss.Inverse === true) return true;
    }
    // All three Fatima finishers use the same impact and source timing.
    if (this.data.unitStrId === 'NKM_UNIT_LOTUS_C_KNUCKLE' && this.stateName === 'USN_HYPER'
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1) {
      const template = String(event.nativeFields.m_DamageTempletName);
      if (compiled.legacy.m_IgnoreBuffStrID === 'DEBUFF_COMMON_FREEZE' && template === 'DT_NKM_UNIT_LOTUS_C_KNUCKLE_HYPER1_END_NOFREEZE') return true;
      if (compiled.legacy.m_NeedBuffStrID === 'DEBUFF_COMMON_FREEZE' && /^DT_NKM_UNIT_LOTUS_C_KNUCKLE_HYPER1_END(_LV5)?$/.test(template)) return false;
    }
    if (this.data.unitStrId === 'NKM_UNIT_REAPER_M_CYBORG' && this.stateName === 'USN_PASSIVE'
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1) {
      const buff = 'BUFF_UNIT_REAPER_M_CYBORG_SKILL1';
      if (compiled.legacy.m_IgnoreBuffStrID === buff && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_REAPER_M_CYBORG_PASSIVE2') return true;
      if (compiled.legacy.m_NeedBuffStrID === buff && event.nativeFields.m_DamageTempletName === 'DT_NKM_UNIT_REAPER_M_CYBORG_PASSIVE1') return false;
    }
    // Lenore's debuff rows use a dummy ground hit. The ordinary rows carry the visible hits.
    const lenoreTemplate = String(event.nativeFields.m_DamageTempletName);
    if (this.data.unitStrId === "NKM_UNIT_REAPER_C_ARMS" && !this.options.target?.isAirUnit
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && compiled.legacy.m_IgnoreBuffStrID === "DEBUFF_UNIT_REAPER_C_ARMS_PASSIVE2"
      && /^DT_UNIT_REAPER_C_ARMS_(ATTACK1_END|PASSIVE1|SKILL1|HYPER_SKILL1(_END)?)_DEBUFF$/.test(lenoreTemplate)
      && this.data.damageTemplates[lenoreTemplate]?.nativeFields.m_HitEffect === "AB_FX_DUMMY") return false;
    // Lambda's conditional execution and stun rows have no ground hit sprite.
    // Their ordinary effect cue and timed passive motion play independently.
    const lambdaHit = String(event.nativeFields.m_DamageTempletName);
    if (this.data.unitStrId === "NKM_UNIT_ESPR_C_SWORD" && !this.options.target?.isAirUnit && compiled.v2 !== null
      && ["DT_UNIT_ESPR_C_SWORD_PASSIVE1_END", "DT_UNIT_ESPR_C_SWORD_SKILL1_STUN", "DT_UNIT_ESPR_C_SWORD_SKILL1_STUN_STRIKER"].includes(lambdaHit)
      && this.data.damageTemplates[lambdaHit]?.nativeFields.m_HitEffect === "AB_FX_DUMMY") return false;
    // Titan's finisher has a separate blue impact cue. Play it at its source
    // time in the preview without evaluating the target's execution criteria.
    if (this.data.unitStrId === 'NKM_UNIT_FUTURE_M_TITAN_PR' && event.type === 'NKMEventAttack'
      && /^USN_PASSIVE1(?:_LAND[1-3])?$/.test(this.stateName)
      && event.nativeFields.m_DamageTempletName === 'DT_UNIT_FUTURE_M_TITAN_PR_PASSIVE1_END') return true;
    // Ciel's two skill hit sets differ only in HP gating and forced criticals.
    // Both use the same source visual and timestamps.
    if (this.data.unitStrId === "NKM_UNIT_SCHOOL_C_STAFF" && this.stateName === "USN_SKILL1"
      && event.type === "NKMEventAttack" && event.nativeFields.m_DamageTempletName === "DT_NKM_UNIT_SCHOOL_C_STAFF_SKILL1"
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1 && Array.isArray(compiled.legacy.m_fHPRate)) {
      const range = compiled.legacy.m_fHPRate;
      if (range.length === 2 && range[0] === .5 && range[1] === 1 && event.nativeFields.m_bForceCritical !== true) return true;
      if (range.length === 2 && range[0] === 0 && range[1] === .5 && event.nativeFields.m_bForceCritical === true) return false;
    }
    // Agnes's six rows share one source hit visual and timing. They only select
    // damage/debuff tiers and duplicate them for PvE/PvP. Show the ordinary row
    // once without constructing a recipient buff profile or overlap counters.
    if (this.data.unitStrId === 'NKM_UNIT_ESPR_C_SNIPER' && event.type === 'NKMEventAttack'
      && event.nativeFields.m_AttackTargetUnit === false
      && ['DT_NKM_UNIT_ESPR_C_SNIPER_ATTACK1', 'DT_NKM_UNIT_ESPR_C_SNIPER_ATTACK2', 'DT_NKM_UNIT_ESPR_C_SNIPER_ATTACK3']
        .includes(String(event.nativeFields.m_DamageTempletName))
      && [1, 2, 3, 4, 5, 6].includes(event.nativeIndex ?? 0)) return event.nativeIndex === 2;
    // Rion's extra HP-damage row has a real transient blue hit visual. Preview
    // that authored hit without creating recipient HP or damage state. Keep
    // the original predicate in the source data and its original event time.
    if (this.data.unitStrId === "NKM_UNIT_OZ_C_SWORD"
      && event.nativeFields.m_DamageTempletName === "DT_UNIT_OZ_C_SWORD_PASSIVE_HP"
      && event.nativeFields.m_AttackUnitCountOnly === true && compiled.v2 === null
      && Object.keys(compiled.legacy).length === 1 && Array.isArray(compiled.legacy.m_fHPRate)
      && compiled.legacy.m_fHPRate.length === 2
      && compiled.legacy.m_fHPRate[0] === .5 && compiled.legacy.m_fHPRate[1] === 1) return true;
    // Lulu's HP branches share one hit visual; only its time and buff removal
    // differ. Display the ordinary source hit at its authored later time once.
    if (this.data.unitStrId === "NKM_UNIT_DREAM_C_NIGHTMARE"
      && compiled.v2 === null && Object.keys(compiled.legacy).length === 1
      && Array.isArray(compiled.legacy.m_fHPRate)) {
      const name = String(event.nativeFields.m_DamageTempletName), range = compiled.legacy.m_fHPRate;
      if (range.length === 2 && range[0] === .2 && range[1] === 1
        && name === "DT_NKM_UNIT_DREAM_C_NIGHTMARE_SKILL1_UPPER20") return true;
      if (range.length === 2 && range[0] === 0 && range[1] === .2
        && ["DT_NKM_UNIT_DREAM_C_NIGHTMARE_SKILL1_LOWER20", "DT_NKM_UNIT_DREAM_C_NIGHTMARE_SKILL1_LOWER20_LV5"].includes(name)) return false;
    }
    // A point has no skill/leader/buff profile. Empty target predicates need none.
    if (Object.keys(compiled.legacy).length || compiled.v2 !== null) { this.report("Logical target condition requires an explicit target combat profile"); return false; }
    const fields = event.nativeFields; const type = fields.m_NKM_DAMAGE_TARGET_TYPE ?? "NDTT_ENEMY";
    if (!["NDTT_ENEMY", "NDTT_ALL", 0, 1].includes(type as string | number)) { this.report(`Logical enemy target does not implement ${String(type)}`); return false; }
    return true;
  }
  private targetFilters(event: CharacterMotionEvent, target: NativeUnitAttackTarget): boolean {
    const fields = event.nativeFields;
    // A ground preview point cannot receive an air-only hit (or vice versa).
    // Do not request omitted combat details for a hit already excluded here.
    if (!(target.isAirUnit ? flag(fields, "m_bHitAir", true) : flag(fields, "m_bHitLand", true))) return false;
    // Rebecca's Mechanic and ordinary rows have identical hit visuals and timing.
    // Use the ordinary row once for the viewer's fixed target point.
    const template = String(fields.m_DamageTempletName);
    if (this.data.unitStrId === 'NKM_UNIT_CHAMBER_S_ENGINEER' && template === 'DT_NKM_UNIT_CHAMBER_S_ENGINEER_PASSIVE2_DUMMY') return false;
    if (this.data.unitStrId === "NKM_UNIT_HARMONY_C_BASSOON" && event.type === "NKMEventAttack"
      && template === "DT_UNIT_HARMONY_C_BASSOON_SKILL1_MYTEAM" && fields.m_NKM_DAMAGE_TARGET_TYPE === "NDTT_MY_TEAM") return false;
    const rebeccaHit = this.data.unitStrId === "NKM_UNIT_REPLACER_C_KNIGHT_AP" && event.type === "NKMEventAttack"
      && /^DT_UNIT_REPLACER_C_KNIGHT_AP_(ATTACK1|SKILL1|HYPER1)(_MECHANIC)?$/.test(template);
    const drekavacHit = this.data.unitStrId === 'NKM_UNIT_REAPER_M_CYBORG' && event.type === 'NKMEventAttack'
      && /^DT_NKM_UNIT_REAPER_M_CYBORG_(ATTACK1|SKILL1)(_CORRUPTED)?$/.test(template);
    const spencerHit = this.data.unitStrId === 'NKM_UNIT_CHAMBER_S_ENGINEER' && event.type === 'NKMEventAttack'
      && /^DT_NKM_UNIT_CHAMBER_S_ENGINEER_ATTACK1(_END)?(_CORRUPTED)?$/.test(template);
    const ozymandiasHit = this.data.unitStrId === "NKM_UNIT_CHARADE_C_CRIMSON" && event.type === "NKMEventAttack";
    for (const layer of event.sourceLayers) for (const [key, value] of Object.entries(layer.fields)) {
      if (!/^m_list(Allow|Ignore)(Style|Role)$/.test(key)) continue;
      if (rebeccaHit && Array.isArray(value) && value.length === 1 && value[0] === "NUST_MECHANIC") {
        if (key === "m_listAllowStyle" && template.endsWith("_MECHANIC")) return false;
        if (key === "m_listIgnoreStyle" && !template.endsWith("_MECHANIC")) continue;
      }
      // Both target styles use the same hit effect at the same time.
      if ((drekavacHit || spencerHit) && Array.isArray(value) && value.length === 1 && value[0] === 'NUST_CORRUPTED') {
        if (key === 'm_listAllowStyle' && template.endsWith('_CORRUPTED')) return false;
        if (key === 'm_listIgnoreStyle' && !template.endsWith('_CORRUPTED')) continue;
      }
      // Ozymandias's role branches share their hit visuals and timing. Show the
      // ordinary pull hit and the original unrestricted entry hit once each.
      if (ozymandiasHit && this.stateName === "USN_SKILL1" && Array.isArray(value)
        && value.length === 1 && value[0] === "NURT_SNIPER") {
        if (key === "m_listAllowRole" && template === "DT_NKM_UNIT_CHARADE_C_CRIMSON_SKILL1_PULL_SNIPER") return false;
        if (key === "m_listIgnoreRole" && template === "DT_NKM_UNIT_CHARADE_C_CRIMSON_SKILL1_PULL_IGNORE") continue;
      }
      if (ozymandiasHit && this.stateName === "USN_START" && key === "m_listAllowRole"
        && template === "DT_NKM_UNIT_CHARADE_C_CRIMSON_START_CLOSE" && Array.isArray(value)
        && value.length === 2 && value.includes("NURT_DEFENDER") && value.includes("NURT_STRIKER")) return false;
      this.report(`Logical target requires explicit ${key}`); return false;
    }
    // May's two cost branches share the same transient hit visual and timing;
    // only their stun durations differ. Show the first source visual once.
    const maySharedHit = this.data.unitStrId === 'NKM_UNIT_GUILTY_S_MAY'
      && ['USN_SKILL1', 'USN_SKILL1_AIR'].includes(this.stateName) && event.type === 'NKMEventAttack'
      && ((event.nativeIndex === 3 && fields.m_DamageTempletName === 'DT_UNIT_GUILTY_S_MAY_SKILL1_DOWN_3COST'
        && fields.m_TargetCostLess === 4)
        || (event.nativeIndex === 4 && fields.m_DamageTempletName === 'DT_UNIT_GUILTY_S_MAY_SKILL1_DOWN'
          && fields.m_TargetCostOver === 3));
    if (maySharedHit && event.nativeIndex === 4) return false;
    const morganaSharedHit = this.data.unitStrId === 'NKM_UNIT_ROOT_C_DEMON' && this.stateName === 'USN_PASSIVE1'
      && template === 'DT_NKM_UNIT_ROOT_C_DEMON_PASSIVE1' && fields.m_TargetCostOver === 4;
    if (this.data.unitStrId === 'NKM_UNIT_ROOT_C_DEMON' && this.stateName === 'USN_PASSIVE1'
      && template === 'DT_NKM_UNIT_ROOT_C_DEMON_PASSIVE1_COST4' && fields.m_TargetCostLess === 5) return false;
    if (!maySharedHit && !morganaSharedHit && (num(fields, "m_TargetCostLess", -1) !== -1 || num(fields, "m_TargetCostOver", -1) !== -1)) { this.report("Logical target requires an explicit respawn cost"); return false; }
    // Viewer point is explicitly a normal nonsummon, nonboss enemy. Its air flag comes from caller.
    if (flag(fields, "m_bHitSummonOnly") || !flag(fields, "m_bHitNormalUnit", true)) return false;
    return true;
  }
  private timer(event: CharacterSpineRuntimeEvent, oneTime = true): boolean {
    const animation = flag(event.nativeFields, "m_bAnimTime", true); const time = num(event.nativeFields, "m_fEventTime");
    const clock = this.clock;
    const previous = animation ? clock.animationTimeBack : clock.stateTimeBack, current = animation ? clock.animationTime : clock.stateTime;
    return nativeSoundEventTimer(time, previous, current, nearZero(current), oneTime, this.stamps[animation ? 1 : 0]);
  }
  private eventDue(event: CharacterSpineRuntimeEvent, end: boolean): boolean {
    const atEnd = flag(event.nativeFields, "m_bStateEndTime"); return atEnd && end ? true : this.timer(event) && !atEnd;
  }
  private changeSpeed(requested: number): void {
    if (requested > 0) this.originalSpeed = requested;
    // NKMUnit.ChangeAnimSpeed IL0023..0030 keeps the current speed here.
    // The viewer starts at 1 and preserves the preceding authored state speed.
    if (flag(this.currentState!.nativeFields, "m_bAnimSpeedFix")) return;
    let speed = this.originalSpeed;
    const state = this.currentState!.nativeFields; const type = state.m_NKM_UNIT_STATE_TYPE;
    if (["NUST_ATTACK", "NUST_SKILL", 5, 6].includes(type as string | number)) {
      if (!flag(state, "m_bNotUseAttackSpeedStat")) speed = f(speed + speed * f(this.options.attackSpeedStat ?? 0));
    } else if (flag(state, "m_bRun")) speed = f(speed + speed * f(this.options.runSpeedStat ?? 0));
    this.speed = speed;
  }
  get afterimage(): NativeObject | null {
    if (this.data.unit.nativeFields.m_bUseMotionBlur === false) return null;
    let result: NativeObject | null = null;
    for (const event of this.data.statesByName[this.stateName]?.events.m_listNKMEventMotionBlur ?? []) {
      const now = flag(event.nativeFields, "m_bAnimTime", true) ? this.clock.animationTime : this.clock.stateTime;
      if (this.condition(event) && now >= num(event.nativeFields, "m_fEventTimeMin")
        && now <= num(event.nativeFields, "m_fEventTimeMax")) result = event.nativeFields;
    }
    return result;
  }

  private resetBodyDissolve(): void {
    this.bodyDissolveTrack.setNowValue(0);
    this.bodyDissolveActive = false;
  }

  private resetColor(): void {
    this.colorEventTime = 0;
    this.colorTracks.forEach((track, index) => track.setNowValue(this.baseColor[index]));
  }
  private advanceColor(delta: number): void {
    // NKCUnitClient.ProcessEventColor: advance the existing tracks before new
    // events, then return to the unit template color using the same track time.
    if (!(this.colorEventTime > 0)) return;
    this.colorEventTime = f(this.colorEventTime - delta);
    this.colorTracks.forEach(track => track.update(delta));
    if (this.colorEventTime <= 0) {
      const time = this.colorTracks[0].snapshot.time;
      this.colorEventTime = f(time + f(.1));
      this.colorTracks.forEach((track, index) => track.setTracking(this.baseColor[index], track.snapshot.time, 3));
    }
  }

  private checkFamilies(state: CharacterMotionState): void {
    const handled = new Set(["m_listNKMEventAttack", "m_listNKMEventEffect", "m_listNKMEventDamageEffect", "m_listNKMEventDEStateChange", "m_listNKMEventAnimSpeed", "m_listNKMEventSound", "m_listNKMEventChangeState", "m_listNKMEventMotionBlur", "m_listNKMEventColor"]);
    // Status visuals, battle resources, trigger counters, damage modifiers and battle placement are outside the viewer's scope.
    // Keep the source data, but do not report intentionally omitted events as missing FX.
    const omitted = new Set(["m_listNKMEventBuff", "m_listNKMEventStatus", "m_listNKMEventInvincible",
      "m_listNKMEventCameraCrash", "m_listNKMEventCameraMove", "m_listNKMEventFadeWorld",
      "m_listNKMEventHyperSkillCutIn", "m_listNKMEventSkillCutIn", "m_listNKMEventStopTime", "m_listNKMEventSpeedX", "m_listNKMEventMove", "m_listNKMEventDefence",
      "m_listNKMEventChangeCooltime", "m_listNKMEventRespawn", "m_listNKMEventHeal", "m_listNKMEventConsume",
      "m_listNKMEventDispel", "m_listNKMEventSpeedY", "m_listNKMEventCost", "m_listNKMEventFindTarget", "m_listNKMEventAgro",
      // NKMUnit.ProcessStateEvents IL0182..0188 dispatches reactions through
      // ProcessStateEventServerOnly; they register/remove battle reactions.
      "m_listNKMEventTrigger", "m_listNKMEventVariable", "m_listNKMEventReaction"]);
    for (const [list, values] of Object.entries(state.events)) {
      if (this.options.bodyDissolve && list === "m_listNKMEventDissolve") continue;
      // Minha's passive body material transition is baked with its source Spine clip.
      if (this.data.unitStrId === 'NKM_UNIT_G1_C_TAOIST' && list === 'm_listNKMEventDissolve'
        && ['USN_PASSIVE1_START', 'USN_PASSIVE1'].includes(state.name)) continue;
      if (values.length && !handled.has(list) && !omitted.has(list)) this.report(`${this.stateName}: unimplemented source ${list}`);
    }
  }

  /** NKMUnit.StateEvent IL030E..05C8, after StateUpdate. StateChange reserves
   * the next update; it does not relabel or restart the viewer's selected action. */
  private stateTransitions(): void {
    const state = this.currentState!, fields = state.nativeFields;
    // Play the original ending after one complete firing loop.
    const violetEnding = violetAttackPreviewEnding(this.data, state);
    if (violetEnding && this.clock.animationPlayCount > 0) {
      this.queueState(violetEnding); return;
    }
    // A single complete sawing cycle and the original phase-change follow-up.
    const yenikaContinuation = yenikaPreviewContinuation(this.data, state);
    if (yenikaContinuation) {
      if (this.clock.animationPlayCount > 0) this.queueState(yenikaContinuation);
      return;
    }
    const mavkaEnding = mavkaAttackPreviewEnding(this.data, state);
    if (mavkaEnding && this.clock.animationPlayCount > 0) {
      this.queueState(mavkaEnding); return;
    }
    const firingEnding = firingLoopPreviewEnding(this.data, state);
    if (firingEnding && this.clock.animationPlayCount > 0) {
      this.queueState(firingEnding); return;
    }
    if (this.data.unitStrId === "NKM_UNIT_HARMONY_C_BASSOON" && state.name === "USN_ATTACK1_LOOP"
      && fields.m_TargetLostOrDieState === "USN_ATTACK1_END" && this.clock.animationPlayCount > 0) {
      this.queueState(fields.m_TargetLostOrDieState); return;
    }
    // Preview one firing cycle in Christina's selected form, then play the
    // authored ending. The normal air attack first uses its source air switch.
    if (this.data.unitStrId === "NKM_UNIT_SECURITY_CA_SERGEANT" && this.clock.animationPlayCount > 0
      && /^USN_ATTACK1_LOOP(?:_AIR)?(?:_HYPER)?$/.test(state.name)
      && ["USN_ATTACK1_END", "USN_ATTACK1_END_HYPER"].includes(String(fields.m_TargetLostOrDieState))
      && !(this.entryState === "USN_ATTACK1_AIR" && state.name === "USN_ATTACK1_LOOP"
        && this.options.target?.isAirUnit && fields.m_AirTargetLoopChangeState === "USN_ATTACK1_LOOP_AIR")) {
      this.queueState(String(fields.m_TargetLostOrDieState)); return;
    }
    // Keep Sigma's authored landing clip and its landing FX after the selected
    // air continuation, without reproducing jump movement or terrain checks.
    if (this.data.unitStrId === 'NKM_UNIT_RAS_MA_TOWER' && this.stateName === 'USN_PASSIVE_AIR'
      && fields.m_AnimEndFootOnLandChangeState === 'USN_LANDING' && this.clock.animationPlayCount > 0) {
      this.queueState('USN_LANDING'); return;
    }
    // A finite preview of Levia's original two-second stance and authored exit.
    // Its counter is selected separately; no target loss or buff timer is modeled.
    if (this.data.unitStrId === 'NKM_UNIT_MILITIA_C_SCISSOR' && this.stateName === 'USN_PASSIVE1_LOOP'
      && fields.m_TargetLostOrDieState === 'USN_PASSIVE1_END'
      && fields.m_TargetLostOrDieStateDurationTime === 2 && this.clock.animationPlayCount > 0) {
      this.queueState('USN_PASSIVE1_END'); return;
    }
    for (const [key, time] of [
      ["m_AnimTimeChangeState", this.clock.animationTime],
      ["m_AnimTimeRateChangeState", f(this.clock.animationTime / this.duration)],
      ["m_StateTimeChangeState", this.clock.stateTime],
    ] as const) {
      const threshold = num(fields, `${key}Time`, -1);
      if (threshold >= 0 && time >= threshold) { this.queueState(name(fields, key)); return; }
    }
    const target = this.options.target;
    if (target) {
      const distance = f(Math.abs(f(target.posX - this.options.actor.posX)) - f(f(target.unitSizeX * 0.5) + f(this.options.actor.unitSizeX * 0.5)));
      for (const [key, passes] of [
        ["m_TargetDistOverChangeState", distance > num(fields, "m_TargetDistOverChangeStateDist")],
        ["m_TargetDistLessChangeState", distance < num(fields, "m_TargetDistLessChangeStateDist")],
      ] as const) if (name(fields, key).length > 1 && passes) { this.queueState(name(fields, key)); return; }
    }
    const end = name(fields, "m_AnimEndChangeState");
    if (end.length > 1 && !flag(fields, "m_bAnimLoop") && num(fields, "m_AnimEndChangeStatePlayCount", 1) <= this.clock.animationPlayCount) {
      this.queueState(end); return;
    }
    // Original loop branch is evaluated on the frame which increments count,
    // before the animation clock resets on the following update.
    if (target && flag(fields, "m_bAnimLoop") && this.clock.animationTime >= this.duration) {
      const key = target.isAirUnit ? "m_AirTargetLoopChangeState" : "m_LandTargetLoopChangeState";
      if (name(fields, key)) this.queueState(name(fields, key));
    }
  }

  private queueState(stateName: string): void {
    if (!stateName) return;
    const state = this.data.statesByName[stateName];
    if (!state) { this.report(`Missing exact source state ${stateName}`); return; }
    // NKMUnit.GetStateChangePriority: initial invincibility outranks armor;
    // equal priorities overwrite the earlier reservation.
    const invincible = flag(state.nativeFields, "m_bInvincibleState") ||
      (state.events.m_listNKMEventInvincible ?? []).some(event => num(event.nativeFields, "m_fEventTimeMin") <= 0) ||
      (state.events.m_listNKMEventInvincibleGlobal ?? []).some(event => num(event.nativeFields, "m_fEventTime") <= 0);
    const armor = state.nativeFields.m_SuperArmorLevel ?? "NSAL_INVALID";
    const levels: Record<string, number> = { NSAL_INVALID: 0, NSAL_NO: 1, NSAL_SKILL: 2, NSAL_HYPER: 3, NSAL_SUPER: 4 };
    const level = typeof armor === "number" ? armor : levels[String(armor)];
    if (level === undefined) { this.report(`Unknown original armor priority ${String(armor)}`); return; }
    const priority = invincible ? 9 : level === 0 ? 0 : level * 2 - 1;
    if (priority < this.pendingPriority) return;
    this.pendingState = stateName; this.pendingPriority = priority;
  }
  private safe(run: () => void): void { try { run(); } catch (error) { this.report(error instanceof Error ? error.message : String(error)); } }
  private report(message: string): void { if (!this.diagnostics.has(message)) { this.diagnostics.add(message); this.options.onDiagnostic(message); } }
}
