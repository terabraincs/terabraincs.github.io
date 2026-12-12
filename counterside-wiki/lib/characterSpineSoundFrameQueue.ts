/** Ordered integer sample positions shared by source and mixer worklets. */
export class CharacterSpineSoundFrameQueue<T extends { frame: number }> {
  private updates: T[] = [];
  private nextUpdate = 0;
  private lastScheduledFrame = -1;
  private processedFrames: number;
  constructor(firstFrame = 0) {
    if (!Number.isSafeInteger(firstFrame) || firstFrame < 0) throw new Error("Invalid native audio origin");
    this.processedFrames = firstFrame;
  }
  get nextScheduledFrame(): number | undefined { return this.updates[this.nextUpdate]?.frame; }
  schedule(updates: readonly T[]): void {
    let previous = this.lastScheduledFrame;
    for (const update of updates) {
      if (!Number.isSafeInteger(update.frame) || update.frame < this.processedFrames || update.frame < previous)
        throw new Error("Invalid or late native audio update");
      previous = update.frame;
    }
    this.lastScheduledFrame = previous;
    for (const update of updates) this.updates.push({ ...update });
  }
  begin(firstFrame: number): void {
    if (!Number.isSafeInteger(firstFrame) || firstFrame < this.processedFrames) throw new Error("Native audio clock moved backwards");
    if (firstFrame > this.processedFrames && this.nextUpdate < this.updates.length && this.updates[this.nextUpdate].frame < firstFrame)
      throw new Error("Native audio update missed its audio frame");
    this.processedFrames = firstFrame;
  }
  drain(frame: number, apply: (update: T) => void): void {
    let update: T | undefined;
    while ((update = this.take(frame)) !== undefined) apply(update);
  }
  protected take(frame: number): T | undefined {
    return this.nextUpdate < this.updates.length && this.updates[this.nextUpdate].frame <= frame ? this.updates[this.nextUpdate++] : undefined;
  }
  end(frames: number): void {
    this.processedFrames += frames;
    if (this.nextUpdate === this.updates.length) { this.updates.length = 0; this.nextUpdate = 0; }
  }
}
