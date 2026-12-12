import { CharacterSpineSoundFrameQueue } from "./characterSpineSoundFrameQueue.ts";
export interface NativeSoundMixerUpdate {
  frame: number;
  sourcesStarted: number;
  hasPlayingSource: boolean;
}
/** Integer-frame transport shared by standalone and complete mixer graphs. */
export class CharacterSpineSoundMixerClock<T extends NativeSoundMixerUpdate = NativeSoundMixerUpdate> extends CharacterSpineSoundFrameQueue<T> {
  schedule(updates: readonly T[]): void {
    for (const update of updates) {
      if (!Number.isSafeInteger(update.sourcesStarted) || update.sourcesStarted < 0 || typeof update.hasPlayingSource !== "boolean")
        throw new Error("Invalid or late native mixer update");
    }
    super.schedule(updates);
  }
  apply(frame: number, suspension: { wake: () => void; update: (playing: boolean) => void }, beforeUpdate?: (update: T) => void): void {
    let update: T | undefined;
    while ((update = this.take(frame)) !== undefined) {
      beforeUpdate?.(update);
      for (let start = 0; start < update.sourcesStarted; start++) suspension.wake();
      suspension.update(update.hasPlayingSource);
    }
  }
}
