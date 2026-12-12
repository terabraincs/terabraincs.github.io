import type { CharacterSpineMotionCommand, NativeMotionSoundOwner } from "./characterSpineEffectMotion";
import { NativeDamageEffectSoundUids } from "./characterSpineSoundManager.ts";
import type { CharacterSpineSoundQueue } from "./characterSpineSoundQueue.ts";
import type { CharacterSpineSoundRequests } from "./characterSpineSoundRequests.ts";

export type NativeSoundMotionCommand = Extract<CharacterSpineMotionCommand, { kind: "sound" | "sound-stop" | "reset" }>;
/** Preserve motion call order while omitting visual payloads from audio transport. */
export function nativeSoundMotionCommands(commands: readonly CharacterSpineMotionCommand[]): NativeSoundMotionCommand[] {
  return commands.filter((command): command is NativeSoundMotionCommand =>
    command.kind === "sound" || command.kind === "sound-stop" || command.kind === "reset");
}

/** Connect motion calls to the original request queue, retaining returned UIDs
 * even when a missing bundle or duplicate returns0. Backend owns actual audio. */
export class CharacterSpineSoundMotion<TClip> {
  private readonly owners = new Map<string, NativeDamageEffectSoundUids>();
  private readonly requests: CharacterSpineSoundRequests<TClip>;
  private readonly queue: CharacterSpineSoundQueue;
  private readonly names: { bundleFor(asset: string): string };
  constructor(requests: CharacterSpineSoundRequests<TClip>, queue: CharacterSpineSoundQueue,
    names: { bundleFor(asset: string): string }) {
    this.requests = requests; this.queue = queue; this.names = names;
  }
  private key(owner: NativeMotionSoundOwner): string { return owner.source === "unit" ? "unit" : `de:${owner.id}`; }
  trackedUids(owner: NativeMotionSoundOwner): readonly number[] { return this.owners.get(this.key(owner))?.uids ?? []; }
  trackedOwners(): readonly { owner: string; uids: readonly number[] }[] {
    return [...this.owners].map(([owner, handles]) => ({ owner, uids: [...handles.uids] }));
  }
  process(commands: readonly CharacterSpineMotionCommand[]): void {
    for (const command of commands) {
      if (command.kind === "reset") { this.reset(); continue; }
      if (command.kind === "sound-stop") {
        const key = this.key(command.owner);
        this.owners.get(key)?.stop(uid => this.queue.stop(uid)); this.owners.delete(key); continue;
      }
      if (command.kind !== "sound") continue;
      const plan = command.plan, bundle = this.names.bundleFor(plan.soundName);
      const uid = bundle ? this.requests.play({ bundle, asset: plan.soundName, track: plan.track,
        gameUnitUid: plan.voice?.gameUnitUid ?? 0, clearVoice: plan.voice?.clearVoice ?? false,
        ignoreSameVoice: plan.voice?.ignoreSameVoice ?? false, localVolume: plan.localVolume,
        positionX: plan.positionX, focusRange: plan.focusRange, loop: plan.loop,
        reserveTime: plan.reserveTime, startTime: plan.startTime, delay: 0 }) : 0;
      if (plan.trackUid) {
        const key = this.key(command.owner);
        let handles = this.owners.get(key);
        if (!handles) { handles = new NativeDamageEffectSoundUids(); this.owners.set(key, handles); }
        handles.track(uid);
      }
    }
  }
  /** Viewer reset/disposal, separate from a native DE death or Close. */
  reset(): void {
    for (const sound of [...this.queue.active, ...this.queue.reserved]) this.queue.stop(sound.uid);
    this.owners.clear();
  }
}
