import type { NativeObject } from "./characterSpineEffects";

const categories = [
  ["Attack", "기본 공격"], ["AirAttack", "대공 기본 공격"],
  ["Skill", "특수기"], ["AirSkill", "대공 특수기"],
  ["HyperSkill", "궁극기"], ["AirHyperSkill", "대공 궁극기"],
  ["PassiveAttack", "패시브 공격"], ["AirPassiveAttack", "대공 패시브 공격"],
] as const;

export interface CharacterSpineAction {
  readonly id: string;
  readonly label: string;
  readonly stateName: string;
  readonly nativeFields: NativeObject;
  readonly sourceLayers: readonly { readonly fields: NativeObject }[];
}

/** NKMUnitTemplet.LoadFromLUA: indexed list overlays, then legacy singleton appends,
 * on EACH inherited layer. An absent/shorter list never truncates inherited entries.
 * Entry points come from these declarations, never from clip/state name guesses. */
export function compileCharacterSpineActions(layers: readonly { readonly fields: NativeObject }[]): CharacterSpineAction[] {
  const lists = categories.map(() => [] as { fields: NativeObject; layers: { fields: NativeObject }[] }[]);
  const object = (value: unknown): value is NativeObject => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const overlay = (entry: typeof lists[number][number], fields: NativeObject) => {
    entry.fields = { ...entry.fields, ...fields };
    entry.layers.push({ fields });
  };
  for (const layer of layers) {
    categories.forEach(([key], category) => {
      const value = layer.fields[`m_list${key}StateData`];
      const rows = Array.isArray(value) ? value : object(value)
        ? Object.keys(value).filter(k => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b)).map(k => value[k]) : [];
      for (let index = 0; index < rows.length; index++) {
        const row = rows[index];
        if (!object(row)) break;
        const entry = lists[category][index] ??= { fields: {}, layers: [] };
        overlay(entry, row);
      }
    });
    categories.forEach(([key], category) => {
      const value = layer.fields[`m_${key}StateData`];
      if (!object(value)) return;
      const entry = { fields: {}, layers: [] } as typeof lists[number][number];
      overlay(entry, value);
      lists[category].push(entry);
    });
  }
  return lists.flatMap((entries, category) => entries.flatMap((entry, index) => {
    const stateName = entry.fields.m_StateName;
    if (typeof stateName !== "string" || !stateName) return [];
    return [{ id: `${categories[category][0]}:${index}`, stateName,
      label: categories[category][1] + (entries.length > 1 ? ` ${index + 1}` : ""),
      nativeFields: entry.fields, sourceLayers: entry.layers }];
  }));
}

/** Expose source-defined attack variants without running battle entry conditions. */
export function characterSpineEffectPreviewActions(data: {
  readonly unitStrId?: string;
  readonly visualCompanion?: import("./characterSpineVisualLink").CharacterSpineVisualCompanion;
  readonly actions?: readonly CharacterSpineAction[];
  readonly unit: { readonly objectFieldLayers?: Readonly<Record<string, readonly unknown[]>> };
  readonly statesByName: Readonly<Record<string, { readonly nativeFields: NativeObject; readonly events: Readonly<Record<string, readonly unknown[]>> }>>;
  readonly damageEffects?: Readonly<Record<string, {
    readonly statesByName: Readonly<Record<string, { readonly events: Readonly<Record<string, readonly unknown[]>> }>>;
  }>>;
}): CharacterSpineAction[] {
  const object = (value: unknown): value is NativeObject => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const motionKey = (state: typeof data.statesByName[string]) => JSON.stringify([
    state.nativeFields.m_AnimName, state.nativeFields.m_fAnimSpeed ?? 1, state.nativeFields.m_bAnimLoop ?? false,
    state.events.m_listNKMEventAnimSpeed ?? [],
  ]);
  const actions = [...data.actions ?? []].filter(action => {
    const state = data.statesByName[action.stateName];
    if (!state?.events.m_listNKMEventRespawn?.length) return true;
    const hasEffect = ['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length);
    // An idle pose that only creates independent units adds no caster motion
    // or linked effect. Summoned units are outside this viewer's scope.
    return hasEffect || !Object.values(data.statesByName).some(candidate =>
      candidate.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ASTAND'
      && candidate.nativeFields.m_AnimName === state.nativeFields.m_AnimName);
  });
  if (data.unitStrId === 'NKM_UNIT_SHARKS_C_KNIFE') {
    const death = data.statesByName.USN_DAMAGE_DIE;
    if (death?.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_DIE' && death.nativeFields.m_AnimName === 'DAMAGE_DIE') {
      actions.push({ id: 'Death:0', label: '사망', stateName: 'USN_DAMAGE_DIE',
        nativeFields: death.nativeFields, sourceLayers: [{ fields: death.nativeFields }] });
    }
  }
  const anapilisLaunch = data.statesByName.PREVIEW_ANAPILIS_PROJECTILES;
  if (data.unitStrId === 'NKM_UNIT_ANAPILIS_CA_SCYTHE' && anapilisLaunch) {
    const start = data.statesByName.USN_START;
    if (start?.nativeFields.m_AnimName === 'START' && !actions.some(action => action.stateName === 'USN_START')) {
      actions.push({ id: 'StartAttack:0', label: '출격 동작', stateName: 'USN_START',
        nativeFields: start.nativeFields, sourceLayers: [{ fields: start.nativeFields }] });
    }
    actions.push({ id: 'FollowUpAttack:0', label: '해방된 사념 발사', stateName: 'PREVIEW_ANAPILIS_PROJECTILES',
      nativeFields: anapilisLaunch.nativeFields, sourceLayers: [{ fields: anapilisLaunch.nativeFields }] });
  }
  if (data.unitStrId === 'NKM_UNIT_C_ALT_YOO_JIN_RB') {
    const passive = data.statesByName.USN_PASSIVE;
    if (passive?.nativeFields.m_AnimName === 'RB_SKILL1' && passive.nativeFields.m_fAnimStartTime === 1.5) {
      actions.push({ id: 'FollowUpAttack:0', label: '패시브 추가 공격', stateName: 'USN_PASSIVE',
        nativeFields: passive.nativeFields, sourceLayers: [{ fields: passive.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_C_ALT_XIAOLIN_RA' || data.unitStrId === 'NKM_UNIT_C_ORCA_RA'
    || data.unitStrId === 'NKM_UNIT_M_FUTURE_TITAN_RA' || data.unitStrId === 'NKM_UNIT_C_HB_GAEUN_RA'
    || data.unitStrId === 'NKM_UNIT_C_HB_MIYA_RA' || data.unitStrId === 'NKM_UNIT_C_KIM_CHEOLSU_RA'
    || data.unitStrId === 'NKM_UNIT_C_DELTA_SYLVIA_RB' || data.unitStrId === 'NKM_UNIT_C_STREGA_LAURA_RA'
    || data.unitStrId === 'NKM_UNIT_C_JAPAN_SETSUNA_RA' || data.unitStrId === 'NKM_UNIT_C_SCHOOL_CHAIR_RA'
    || data.unitStrId === 'NKM_UNIT_C_BD_ELIZABETH_RA'
    || data.unitStrId === 'NKM_UNIT_C_SCHOOL_CHAIR_AIR'
    || data.unitStrId === 'NKM_UNIT_SCAVENGER_C_COLLECT_RA' || data.unitStrId === 'NKM_UNIT_GEASS_M_LANCELOT_RA'
    || data.unitStrId === 'NKM_UNIT_DREAM_C_WRITER' || data.unitStrId === 'NKM_UNIT_C_ADMIN_GREATSWORD'
    || data.unitStrId === 'NKM_UNIT_GUILTY_S_MAY' || data.unitStrId === 'NKM_UNIT_BAR_S_BARTENDER'
    || data.unitStrId === 'NKM_UNIT_JAPAN_C_OROCHI' || data.unitStrId === 'NKM_UNIT_ALT_C_SEO_YOON_PR'
    || data.unitStrId === 'NKM_UNIT_REPLACER_CA_KING') {
    const start = data.statesByName.USN_START;
    if (start?.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_START' && !actions.some(action => action.stateName === 'USN_START')) {
      actions.push({ id: 'StartAttack:0', label: '출격 동작', stateName: 'USN_START',
        nativeFields: start.nativeFields, sourceLayers: [{ fields: start.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_C_KIM_CHEOLSU_RA') {
    const attack = actions.find(action => action.stateName === 'USN_ATTACK1');
    if (attack) actions.push({ ...attack, id: 'AttackVariant:0', label: '기본 공격 (레이지 모드)' });
  }
  if (data.unitStrId === 'NKM_UNIT_C_HB_GAEUN_RA') {
    const passive = data.statesByName.USN_PASSIVE_AIR;
    if (passive?.nativeFields.m_AnimName === 'PASSIVE_AIR' && passive.events.m_listNKMEventAttack?.length) {
      actions.push({ id: 'AirFollowUpAttack:0', label: '대공 패시브 공격', stateName: 'USN_PASSIVE_AIR',
        nativeFields: passive.nativeFields, sourceLayers: [{ fields: passive.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_RAS_MA_DINO') {
    const index = actions.findIndex(action => action.stateName === 'USN_ATTACK1_BRANCH');
    const attack = data.statesByName.USN_ATTACK1;
    const enhanced = data.statesByName.USN_ATTACK1_HYPER;
    if (index >= 0 && attack?.nativeFields.m_AnimName === 'ATTACK1'
      && enhanced?.nativeFields.m_AnimName === 'ATTACK1_HYPER') {
      actions.splice(index, 1,
        { id: actions[index].id, label: '기본 공격', stateName: 'USN_ATTACK1',
          nativeFields: attack.nativeFields, sourceLayers: [{ fields: attack.nativeFields }] },
        { id: 'AttackVariant:0', label: '기본 공격 (강화)', stateName: 'USN_ATTACK1_HYPER',
          nativeFields: enhanced.nativeFields, sourceLayers: [{ fields: enhanced.nativeFields }] });
      const run = actions.findIndex(action => action.stateName === 'USN_RUN_TARGET_BACK');
      if (run >= 0) actions.splice(run, 1);
    }
    const skill = actions.find(action => action.id === 'Skill:0' && action.stateName === 'USN_SKILL1');
    if (skill && !actions.some(action => action.id === 'SkillVariant:0')) {
      actions.push({ ...skill, id: 'SkillVariant:0', label: '특수기 (강화)' });
    }
    const start = data.statesByName.USN_START;
    if (start?.nativeFields.m_AnimName === 'START' && !actions.some(action => action.stateName === 'USN_START')) {
      actions.push({ id: 'StartAttack:0', label: '출격 동작', stateName: 'USN_START',
        nativeFields: start.nativeFields, sourceLayers: [{ fields: start.nativeFields }] });
    }
  }
  for (const entry of data.visualCompanion?.actions ?? []) {
    const state = data.statesByName[entry.primaryState];
    if (!state || actions.some(action => action.id === entry.id)) continue;
    actions.push({ id: entry.id, label: entry.label, stateName: entry.primaryState,
      nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
  }
  if (data.unitStrId === 'NKM_UNIT_ESPR_CA_FROZEN') {
    const index = actions.findIndex(action => action.stateName === 'USN_ATTACK2');
    const air = data.statesByName.USN_ATTACK2_AIR;
    // This authored air motion has its own clip and FX but no attack-list row.
    // Expose the exact source state directly without reproducing entry rules.
    if (index >= 0 && air?.nativeFields.m_AnimName === 'ATTACK2_AIR'
      && air.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ATTACK') {
      actions.splice(index + 1, 0, { id: 'AirAttack:1', label: '대공 기본 공격 2', stateName: 'USN_ATTACK2_AIR',
        nativeFields: air.nativeFields, sourceLayers: [{ fields: air.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_ALPHA_C_CHESS') {
    const index = actions.findIndex(action => action.id === 'Skill:0' && action.stateName === 'USN_SKILL1_HUB');
    const hub = data.statesByName.USN_SKILL1_HUB;
    const variants = (hub?.events.m_listNKMEventChangeState ?? []).flatMap(event => {
      if (!object(event) || !object(event.nativeFields) || event.nativeFields.m_fEventTime !== 0) return [];
      const stateName = event.nativeFields.m_ChangeState;
      if (typeof stateName !== 'string') return [];
      const state = data.statesByName[stateName];
      if (state?.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName) return [];
      return [{ stateName, state, eventFields: event.nativeFields }];
    });
    // The idle hub only chooses between two authored casts. Expose both casts
    // directly without rolling ROOK_TRIGGER or recreating battle conditions.
    if (index >= 0 && hub?.nativeFields.m_AnimName === 'ASTAND' && variants.length === 2) {
      actions.splice(index, 1, ...variants.map(({ stateName, state, eventFields }, variant) => ({
        id: variant === 0 ? 'Skill:0' : 'SkillVariant:0', label: `특수기 ${variant + 1}`, stateName,
        nativeFields: state.nativeFields, sourceLayers: [{ fields: hub.nativeFields }, { fields: eventFields }],
      })));
    }
  }
  const seen = new Set(actions.map(action => action.stateName));
  // Some original units declare their attacks on NUST_ATTACK states without
  // an attack-list entry. Expose those authored motions and their visual events.
  const fallbackEffects = new Set<string>();
  if (!data.actions?.length) {
    for (const [stateName, state] of Object.entries(data.statesByName)) {
      if (state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName
        || !['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length)) continue;
      const id = `Attack:${actions.length}`;
      actions.push({ id, label: '공격 동작', stateName, nativeFields: state.nativeFields,
        sourceLayers: [{ fields: state.nativeFields }] });
      seen.add(stateName);
      for (const event of state.events.m_listNKMEventDamageEffect ?? []) {
        if (object(event) && object(event.nativeFields) && typeof event.nativeFields.m_DEName === 'string')
          fallbackEffects.add(event.nativeFields.m_DEName);
      }
    }
    if (actions.length > 1) actions.forEach((action, index) => { actions[index] = { ...action, label: `${action.label} ${index + 1}` }; });
  }
  let index = 0;
  for (const layer of data.unit.objectFieldLayers?.m_listAccumStateChangePack ?? []) {
    if (!Array.isArray(layer)) continue;
    for (const pack of layer) {
      if (!object(pack) || !Array.isArray(pack.m_listAccumStateChange)) continue;
      for (const row of pack.m_listAccumStateChange) {
        if (!object(row)) continue;
        for (const field of ['m_TargetStateName', 'm_AirTargetStateName'] as const) {
          const stateName = row[field];
          if (typeof stateName !== 'string' || seen.has(stateName)) continue;
          const state = data.statesByName[stateName], air = field === 'm_AirTargetStateName';
          if (!state || state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName) continue;
          const hasEffect = ['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length);
          // A declared passive can have its own weapon motion without a separate
          // FX event. Avoid duplicating an already exposed, visually identical clip
          // when its only other events apply support buffs or resources.
          if (!hasEffect && actions.some(action => {
            const existing = data.statesByName[action.stateName];
            return existing && motionKey(existing) === motionKey(state);
          })) continue;
          seen.add(stateName);
          actions.push({ id: `${air ? 'AirAccumulatedAttack' : 'AccumulatedAttack'}:${index++}`,
            label: `${air ? '대공 ' : ''}${hasEffect ? '패시브 공격' : '패시브 동작'}`, stateName,
            nativeFields: row, sourceLayers: [{ fields: pack }, { fields: row }] });
        }
      }
    }
  }
  let phaseIndex = 0;
  for (const layer of data.unit.objectFieldLayers?.m_listPhaseChangeData ?? []) {
    if (!Array.isArray(layer)) continue;
    for (const row of layer) {
      if (!object(row)) continue;
      const stateName = row.m_ChangeStateName;
      if (typeof stateName !== 'string' || seen.has(stateName)) continue;
      const state = data.statesByName[stateName];
      if (!state || state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName) continue;
      const hasEffect = ['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length);
      // A buff-only phase that reuses the normal idle clip has no caster combat
      // motion or connected FX to add, even if that phase changes playback speed.
      if (!hasEffect && Object.values(data.statesByName).some(candidate =>
        candidate.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ASTAND'
        && candidate.nativeFields.m_AnimName === state.nativeFields.m_AnimName)) continue;
      if (!hasEffect && actions.some(action => {
        const existing = data.statesByName[action.stateName];
        return existing && motionKey(existing) === motionKey(state);
      })) continue;
      // Select the declared caster motion directly; phase/HP conditions and buffs
      // are outside this viewer's presentation scope.
      seen.add(stateName);
      actions.push({ id: `PhaseMotion:${phaseIndex++}`, label: '패시브 동작', stateName,
        nativeFields: row, sourceLayers: [{ fields: row }] });
    }
  }
  let feedbackIndex = 0;
  const criticalFeedback = ['NKM_UNIT_HARMONY_C_VIOLIN', 'NKM_UNIT_FALLEN_CA_ROSARIA'].includes(data.unitStrId ?? '')
    ? data.unit.objectFieldLayers?.m_listHitCriticalFeedBack ?? [] : [];
  const evadeFeedback = data.unitStrId === 'NKM_UNIT_JAPAN_S_KUNOICHI'
    ? data.unit.objectFieldLayers?.m_listHitEvadeFeedBack ?? [] : [];
  for (const layer of [...data.unit.objectFieldLayers?.m_listHitFeedBack ?? [], ...criticalFeedback, ...evadeFeedback]) {
    if (!Array.isArray(layer)) continue;
    for (const row of layer) {
      if (!object(row)) continue;
      const stateName = row.m_StateName;
      if (typeof stateName !== 'string' || seen.has(stateName)) continue;
      const state = data.statesByName[stateName];
      if (!state || state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName) continue;
      const hasEffect = ['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length);
      if (!hasEffect) continue;
      // The authored counter motion can be selected directly. No received-hit
      // counter, damage event or natural entry condition is executed here.
      seen.add(stateName);
      actions.push({ id: `HitFeedbackAttack:${feedbackIndex++}`, label: '패시브 공격', stateName,
        nativeFields: row, sourceLayers: [{ fields: row }] });
    }
  }
  let counterIndex = 0;
  for (const source of Object.values(data.statesByName)) {
    const stateName = source.nativeFields.m_RevengeChangeState;
    if (typeof stateName !== 'string' || seen.has(stateName)) continue;
    const state = data.statesByName[stateName];
    if (!state || state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_ATTACK' || !state.nativeFields.m_AnimName) continue;
    const hasEffect = ['m_listNKMEventAttack', 'm_listNKMEventDamageEffect', 'm_listNKMEventEffect'].some(key => state.events[key]?.length);
    if (!hasEffect && actions.some(action => {
      const existing = data.statesByName[action.stateName];
      return existing && motionKey(existing) === motionKey(state);
    })) continue;
    // Follow the authored counter reference only to expose its motion. The
    // viewer does not receive a hit or execute the defensive trigger logic.
    seen.add(stateName);
    actions.push({ id: `CounterAttack:${counterIndex++}`, label: hasEffect ? '반격 공격' : '반격 동작', stateName,
      nativeFields: state.nativeFields, sourceLayers: [{ fields: source.nativeFields }] });
  }
  if (data.unitStrId === 'NKM_UNIT_GUILTY_C_SOL' && !seen.has('USN_PASSIVE')) {
    const state = data.statesByName.USN_PASSIVE;
    const declared = actions.some(action =>
      (data.statesByName[action.stateName]?.events.m_listNKMEventChangeState ?? []).some(event =>
        object(event) && object(event.nativeFields) && event.nativeFields.m_ChangeState === 'USN_PASSIVE'));
    // Select Sol's authored follow-up directly; no buff stacks or automatic
    // transition are needed to view its separate attack motion and effects.
    if (declared && state?.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ATTACK'
      && state.nativeFields.m_AnimName && state.events.m_listNKMEventAttack?.length) {
      seen.add('USN_PASSIVE');
      actions.push({ id: 'FollowUpAttack:0', label: '패시브 공격', stateName: 'USN_PASSIVE',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_RAS_MA_TOWER') {
    for (const [entry, stateName, id, label] of [
      ['USN_ATTACK1', 'USN_PASSIVE', 'FollowUpAttack:0', '추가 공격'],
      ['USN_ATTACK1_AIR', 'USN_PASSIVE_AIR', 'AirFollowUpAttack:0', '대공 추가 공격'],
      ['USN_SKILL1', 'USN_PASSIVE_SKILL', 'FollowUpAttack:1', '특수기 추가 공격'],
    ]) {
      const state = data.statesByName[stateName];
      const declared = data.statesByName[entry]?.events.m_listNKMEventChangeState?.some(event =>
        object(event) && object(event.nativeFields) && event.nativeFields.m_ChangeState === stateName);
      // Expose Sigma's own authored continuations directly. No allied unit or
      // applied buff is needed to select these separate visual clips.
      if (declared && !seen.has(stateName) && state?.nativeFields.m_AnimName
        && state.events.m_listNKMEventAttack?.length) {
        seen.add(stateName);
        actions.push({ id, label, stateName, nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
      }
    }
  }
  if (data.unitStrId === 'NKM_UNIT_MILITIA_C_SCISSOR' && !seen.has('USN_PASSIVE1_ATTACK')) {
    const state = data.statesByName.USN_PASSIVE1_ATTACK;
    const declared = (data.unit.objectFieldLayers?.m_dicTriggerSet ?? []).some(layer => Array.isArray(layer)
      && layer.some(trigger => object(trigger) && trigger.m_Name === 'PASSIVE1_ATTACK_TRIGGER'
        && Array.isArray(trigger.m_listNKMEventChangeState) && trigger.m_listNKMEventChangeState.some(event =>
          object(event) && event.m_ChangeState === 'USN_PASSIVE1_ATTACK')));
    // Select the authored counter directly; no received-hit or buff trigger is run.
    if (declared && state?.nativeFields.m_AnimName === 'PASSIVE1_ATTACK'
      && state.events.m_listNKMEventDamageEffect?.length) {
      seen.add('USN_PASSIVE1_ATTACK');
      actions.push({ id: 'FollowUpAttack:0', label: '패시브 반격', stateName: 'USN_PASSIVE1_ATTACK',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_REAPER_M_CYBORG' && !seen.has('USN_PASSIVE')) {
    const state = data.statesByName.USN_PASSIVE;
    if (state?.nativeFields.m_AnimName === 'PASSIVE1' && state.events.m_listNKMEventAttack?.length) {
      seen.add('USN_PASSIVE');
      actions.push({ id: 'FollowUpAttack:0', label: '패시브 공격', stateName: 'USN_PASSIVE',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_BAR_C_CEO' && !seen.has('USN_MOVE')) {
    const state = data.statesByName.USN_MOVE;
    const declared = data.statesByName.USN_START?.events.m_listNKMEventChangeState?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_ChangeState === 'USN_MOVE');
    // The original departure gesture and its DE are independently viewable;
    // choosing it does not run the ally-buff branch or move the actor.
    if (declared && state?.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ATTACK'
      && state.nativeFields.m_AnimName && state.events.m_listNKMEventDamageEffect?.length) {
      seen.add('USN_MOVE');
      actions.push({ id: 'FollowUpAttack:0', label: '이탈 동작', stateName: 'USN_MOVE',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_REAPER_SA_COMMANDER' && !seen.has('USN_ATTACK1_AIR')) {
    const state = data.statesByName.USN_ATTACK1_AIR;
    if (state?.nativeFields.m_AnimName === 'PASSIVE' && state.events.m_listNKMEventDamageEffect?.length) {
      seen.add('USN_ATTACK1_AIR');
      actions.push({ id: 'AirAttack:0', label: '대공 공격', stateName: 'USN_ATTACK1_AIR',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_ESPR_CA_BLUE' && !seen.has('USN_PASSIVE1')) {
    const state = data.statesByName.USN_PASSIVE1;
    if (state?.nativeFields.m_AnimName === 'PASSIVE1' && state.events.m_listNKMEventAttack?.length) {
      seen.add('USN_PASSIVE1');
      actions.push({ id: 'FollowUpAttack:0', label: '패시브 공격', stateName: 'USN_PASSIVE1',
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_CORRUPTED_C_MIMIC' && !seen.has('USN_ATTACK1_AIR_LOOP')) {
    const stateName = 'USN_ATTACK1_AIR_LOOP';
    const state = data.statesByName[stateName];
    if (data.statesByName.USN_ATTACK1_LOOP?.nativeFields.m_AirTargetLoopChangeState === stateName
      && state?.events.m_listNKMEventDamageEffect?.length) {
      seen.add(stateName);
      actions.push({ id: 'AirAttack:0', label: '대공 공격', stateName,
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_BORDER_SA_HORSE' && !actions.some(action => action.id === 'AirAttack:0')) {
    const stateName = 'USN_ATTACK1_LOOP_AIR', state = data.statesByName[stateName];
    if (state?.nativeFields.m_AnimName === 'ATTACK1_LOOP_AIR') {
      seen.add(stateName);
      actions.push({ id: 'AirAttack:0', label: '대공 사격', stateName,
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
  }
  let startIndex = 0, moveIndex = 0;
  const attacksEnemy = (event: unknown) => {
    if (!object(event) || !object(event.nativeFields)) return false;
    return ['NDTT_ENEMY', 'NDTT_ALL', 0, 1].includes(event.nativeFields.m_NKM_DAMAGE_TARGET_TYPE as string | number ?? 'NDTT_ENEMY');
  };
  for (const [stateName, state] of Object.entries(data.statesByName)) {
    const directAttack = (state.events.m_listNKMEventAttack ?? []).some(attacksEnemy);
    // A START can own the damaging visual through a DE instead of a direct hit
    // (Kang So Young's vehicle). Read that source reference without spawning troops.
    const linkedAttack = (state.events.m_listNKMEventDamageEffect ?? []).some(event => {
      if (!object(event) || !object(event.nativeFields)) return false;
      const definition = data.damageEffects?.[String(event.nativeFields.m_DEName)];
      return Object.values(definition?.statesByName ?? {}).some(deState =>
        (deState.events.m_listNKMEventAttack ?? []).some(attacksEnemy));
    });
    const declaredAttack = state.nativeFields.m_NKM_SKILL_TYPE === 'NST_ATTACK'
      && ["m_listNKMEventAttack", "m_listNKMEventDamageEffect"].some(key => state.events[key]?.length);
    const sharedAttackEffect = (state.events.m_listNKMEventDamageEffect ?? []).some(event =>
      object(event) && object(event.nativeFields) && fallbackEffects.has(String(event.nativeFields.m_DEName)));
    // Stronghold's authored RUN fires a bullet. Select that existing motion
    // directly; locomotion, target acquisition and battle entry are not needed.
    if (!seen.has(stateName) && state.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_MOVE'
      && state.nativeFields.m_NKM_SKILL_TYPE === 'NST_ATTACK' && state.nativeFields.m_AnimName
      && (directAttack || linkedAttack)) {
      seen.add(stateName);
      actions.push({ id: `MoveAttack:${moveIndex++}`, label: '이동 사격', stateName,
        nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
    }
    const entryAttack = stateName === 'USN_START' && state.nativeFields.m_NKM_UNIT_STATE_TYPE === 'NUST_ATTACK' && directAttack;
    if (seen.has(stateName) || (state.nativeFields.m_NKM_UNIT_STATE_TYPE !== 'NUST_START' && !entryAttack)
      || !state.nativeFields.m_AnimName || !(directAttack || linkedAttack || declaredAttack || sharedAttackEffect)) continue;
    seen.add(stateName);
    actions.push({ id: `StartAttack:${startIndex++}`, label: '출격 공격', stateName,
      nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
  }
  if (data.unitStrId === 'NKM_UNIT_HORIZON_M_LOAN' && !actions.some(action => action.id === 'SkillVariant:0')) {
    const skill = actions.find(action => action.stateName === 'USN_SKILL1');
    const hasRedEffect = data.statesByName.USN_SKILL1?.events.m_listNKMEventEffect?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_EffectName === 'AB_FX_HORIZON_M_LOAN_SKILL1_RED');
    // Both source effects share this motion. Select the red cast directly;
    // no phase change or recipient buff state is required to view it.
    if (skill && hasRedEffect) actions.push({ ...skill, id: 'SkillVariant:0', label: '특수기 (강화)' });
  }
  if (data.unitStrId === 'NKM_UNIT_HARMONY_C_VIOLIN' && !actions.some(action => action.id === 'SkillVariant:0')) {
    const skill = actions.find(action => action.stateName === 'USN_SKILL1');
    const hasProjectile = data.statesByName.USN_SKILL1?.events.m_listNKMEventDamageEffect?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_DEName === 'DE_HARMONY_C_VIOLIN_PASSIVE');
    // The additional note is a damaging projectile, with its own source
    // visuals. Select it directly without a conductor or a buff snapshot.
    if (skill && hasProjectile) actions.push({ ...skill, id: 'SkillVariant:0', label: '특수기 (추가 효과)' });
  }
  if (data.unitStrId === 'NKM_UNIT_HARMONY_C_BASS' && !actions.some(action => action.id === 'SkillVariant:0')) {
    const skill = actions.find(action => action.stateName === 'USN_SKILL1');
    const hasProjectile = data.statesByName.USN_SKILL1?.events.m_listNKMEventDamageEffect?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_DEName === 'DE_HARMONY_C_BASS_SKILL1');
    if (skill && hasProjectile) actions.push({ ...skill, id: 'SkillVariant:0', label: '특수기 (추가 효과)' });
  }
  if (data.unitStrId === 'NKM_UNIT_HARMONY_C_TRUMPET' && !actions.some(action => action.id === 'SkillVariant:0')) {
    const skill = actions.find(action => action.stateName === 'USN_SKILL1');
    const hasProjectile = data.statesByName.USN_SKILL1?.events.m_listNKMEventDamageEffect?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_DEName === 'DE_NKM_UNIT_HARMONY_C_TRUMPET_SKILL1_SECOND');
    if (skill && hasProjectile) actions.push({ ...skill, id: 'SkillVariant:0', label: '특수기 (추가 효과)' });
  }
  if (data.unitStrId === 'NKM_UNIT_JAPAN_C_OROCHI' && !actions.some(action => action.id === 'AttackVariant:0')) {
    const attack = actions.find(action => action.stateName === 'USN_ATTACK1');
    const hasExtraStrike = data.statesByName.USN_ATTACK1_LOOP?.events.m_listNKMEventDamageEffect?.some(event =>
      object(event) && object(event.nativeFields) && event.nativeFields.m_DEName === 'DE_UNIT_JAPAN_C_OROCHI_PASSIVE');
    if (attack && hasExtraStrike) actions.push({ ...attack, id: 'AttackVariant:0', label: '기본 공격 (추가 효과)' });
  }
  if (data.unitStrId === 'NKM_UNIT_CANARY_S_ASSAULT' && !actions.some(action => action.id === 'AttackVariant:0')) {
    const index = actions.findIndex(action => action.stateName === 'USN_PASSIVE1');
    const events = data.statesByName.USN_PASSIVE1?.events.m_listNKMEventDamageEffect ?? [];
    const volley = events.filter(event => object(event) && object(event.nativeFields)
      && event.nativeFields.m_DEName === 'DE_UNIT_CANARY_S_ASSAULT_PASSIVE1' && [7, 8, 9].includes(Number(event.nativeIndex)));
    if (index >= 0 && volley.length === 3) {
      const passive = actions[index];
      actions.splice(index, 1, { ...passive, label: '패시브 공격 (2발)' },
        { ...passive, id: 'AttackVariant:0', label: '패시브 공격 (3발)' });
    }
  }
  if (data.unitStrId === 'NKM_UNIT_BETA_S_REPLICA') {
    for (let index = actions.length - 1; index >= 0; index--) {
      const action = actions[index];
      if (!/^(Air)?AccumulatedAttack:/.test(action.id)) continue;
      const effects = data.statesByName[action.stateName]?.events.m_listNKMEventDamageEffect;
      if (!effects || effects.length < 3) continue;
      const variants = effects.slice(0, 3);
      if (!variants.every((event, variant) => object(event) && object(event.nativeFields)
        && event.nativeIndex === variant + 1
        && event.nativeFields.m_DEName === `DE_UNIT_BETA_S_REPLICA_PASSIVE1_${variant + 1}${action.id.startsWith('Air') ? '_AIR' : ''}`)) continue;
      actions.splice(index, 1, ...variants.map((_, variant) => ({ ...action,
        id: `${action.id}:Visual:${variant + 1}`, label: `${action.label} ${action.stateName === 'USN_PASSIVE2' ? '2' : '1'} · 효과 ${variant + 1}`,
      })));
    }
  }
  if (data.unitStrId === 'NKM_UNIT_RAS_MA_DINO' && !actions.some(action => action.id === 'AttackVariant:1')) {
    const passive = actions.find(action => action.id === 'AccumulatedAttack:0' && action.stateName === 'USN_PASSIVE1');
    if (passive) actions.push({ ...passive, id: 'AttackVariant:1', label: '패시브 공격 (강화)' });
  }
  if (data.unitStrId === 'NKM_UNIT_ATELIER_C_TIMEBLADE') {
    const index = actions.findIndex(action => action.stateName === 'USN_PASSIVE1');
    if (index >= 0) {
      const passive = actions[index];
      actions.splice(index, 1, ...[1, 2, 3, 4].map(count => ({ ...passive,
        id: `${passive.id}:Hits:${count}`, label: `${passive.label} (${count}회 명중)`,
      })));
    }
  }
  if (data.unitStrId === 'NKM_UNIT_HARMONY_CA_CONDUCT') {
    const state = data.statesByName.USN_PASSIVE2;
    const notes = state?.events.m_listNKMEventDamageEffect ?? [];
    // These are four original held effect placements on the same cast clip.
    // Expose the appearances directly instead of simulating map/buff milestones.
    if (state?.nativeFields.m_AnimName === 'PASSIVE2' && notes.length === 4) {
      for (let index = 0; index < notes.length; index++) {
        const event = notes[index];
        if (!object(event) || !object(event.nativeFields)
          || !['DE_UNIT_HARMONY_CA_CONDUCT_SUMMON1', 'DE_UNIT_HARMONY_CA_CONDUCT_SUMMON2'].includes(String(event.nativeFields.m_DEName))
          || event.nativeFields.m_bHold !== true || actions.some(action => action.id === `FollowUpAttack:${index}`)) continue;
        actions.push({ id: `FollowUpAttack:${index}`, label: `연주 동작 ${index + 1}`, stateName: 'USN_PASSIVE2',
          nativeFields: state.nativeFields, sourceLayers: [{ fields: state.nativeFields }] });
      }
    }
  }
  return actions;
}
