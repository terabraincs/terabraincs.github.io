/** A fixed, source-authored second actor in the viewer. This is not a unit lookup
 * or a summon/AI controller: only the explicitly published actor receives cues. */
export interface CharacterSpineVisualCompanion {
  readonly unitStrId: string;
  readonly unitId: number;
  readonly offsetX: number;
  readonly idleState: string;
  readonly idleAnimation: string;
  readonly linkedActions: Readonly<Record<string, string>>;
  readonly skins: Readonly<Record<string, {
    readonly skinId: number;
    readonly model: { readonly id: string; readonly bundle: string; readonly jsonUrl: string;
      readonly atlasUrl: string; readonly textureUrl: string };
  }>>;
  readonly actions: readonly { readonly id: string; readonly label: string;
    readonly primaryState: string; readonly companionState: string }[];
}

/** One presentation clock and source state cues shared by the two existing
 * motion players. No independent combat timing or state-entry conditions. */
export class CharacterSpineVisualLink {
  ready = false;
  preparedActionId = "";
  activeActionId = "";
  activeActionRevision = 0;
  enabled = true;
  delta = 0;
  frame = 0;
  revision = 0;
  state = "";
  finished = true;

  hold(): void { this.ready = false; }

  reset(definition: CharacterSpineVisualCompanion, actionId: string, actionRevision = 0): void {
    const action = definition.actions.find(entry => entry.id === actionId);
    this.state = action?.companionState ?? definition.idleState;
    this.finished = !action;
    this.activeActionId = actionId;
    this.activeActionRevision = actionRevision;
    this.revision++;
  }

  cue(state: string): void { this.state = state; this.finished = false; this.revision++; }
  tick(delta: number, enabled: boolean): void {
    this.delta = delta;
    this.enabled = enabled;
    this.frame++;
  }
}
