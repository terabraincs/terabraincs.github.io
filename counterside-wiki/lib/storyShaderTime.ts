// STV-GO-006: NKC/NKC_DISTORTION reads UnityPerCamera _Time.y, measured from
// scene load. It is independent of NKC_FXM_PLAYER and each child start time.
export const STORY_SHADER_MAX_DELTA_SECONDS = 1;
let sceneSequence = 0;

export class StoryShaderClock {
  readonly sceneId = String(++sceneSequence);
  private seconds: number;
  private previousTimestamp: number | undefined;

  constructor(initialSeconds = 0) {
    this.seconds = initialSeconds;
  }

  get time() { return Math.fround(this.seconds); }

  step(deltaSeconds: number) {
    // Original TimeManager maximumDeltaTime is 1, distinct from FXM's .1 cap.
    this.seconds += Math.min(Math.max(deltaSeconds, 0), STORY_SHADER_MAX_DELTA_SECONDS);
    return this.time;
  }

  advance(timestamp: number) {
    const previous = this.previousTimestamp;
    this.previousTimestamp = timestamp;
    if (previous === undefined || previous === timestamp) return this.time;
    return this.step((timestamp - previous) / 1000);
  }
}
