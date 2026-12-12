import { CharacterSpineSoundPcm } from "./characterSpineSoundPcm.ts";
import { CharacterSpineSoundSourceRamp } from "./characterSpineSoundSource.ts";

export type NativeSoundPlaybackControl = "play" | "stop" | "pause" | "unpause" | "close" | "open" | "listener-pause" | "listener-unpause";

/** Original SoundData's mono AudioSource at pitch1/pan0/spatial0. The host must
 * advance mainUpdate and DSP rendering separately; neither clock is inferred
 * from elapsed browser time. PCM/ramp state is retained across pause. */
export class CharacterSpineSoundPlayback {
  private readonly reader: CharacterSpineSoundPcm;
  private ramp: CharacterSpineSoundSourceRamp;
  private readonly length: number;
  private mode: "stopped" | "playing" | "paused" = "stopped";
  private active = true;
  private listenerPaused = false;
  private channelListenerPaused = false;
  private endedBeforeMainUpdate = false;
  private volume: number;
  private input = new Float32Array(0);
  constructor(pcm: Float32Array, sourceRate: number, outputRate: number, loop: boolean, volume: number) {
    this.reader = new CharacterSpineSoundPcm(pcm, sourceRate, outputRate, loop);
    this.length = pcm.length; this.volume = Math.fround(volume);
    this.ramp = new CharacterSpineSoundSourceRamp(1, volume);
  }
  get state(): { playing: boolean; timeSamples: number; active: boolean; listenerPaused: boolean } {
    return { playing: this.active && !this.channelListenerPaused && this.mode === "playing",
      timeSamples: this.mode === "stopped" ? (this.endedBeforeMainUpdate ? this.length : 0) : Math.floor(this.reader.sourcePosition),
      active: this.active, listenerPaused: this.listenerPaused };
  }
  /** Main-thread AudioSource update clears the completed channel's cached time. */
  mainUpdate(): void { this.endedBeforeMainUpdate = false; this.channelListenerPaused = this.listenerPaused; }
  setVolume(volume: number): void { this.ramp.setVolume(volume); this.volume = Math.fround(volume); }
  control(command: NativeSoundPlaybackControl): void {
    switch (command) {
      case "play":
        // Original inactive GameObject rejects Play without creating a channel.
        if (!this.active) break;
        // Play on an explicitly paused channel resumes it, like UnPause.
        if (this.mode === "paused" || (this.mode === "playing" && this.channelListenerPaused)) { this.mode = "playing"; break; }
        this.reader.restart(); this.ramp = new CharacterSpineSoundSourceRamp(1, this.volume);
        // A new original channel starts unpaused even while Listener.pause is
        // set. Its next source update applies that global flag. Existing paused
        // channels resume without creating/resetting a channel.
        this.mode = "playing"; this.channelListenerPaused = false; this.endedBeforeMainUpdate = false; break;
      case "stop": this.mode = "stopped"; this.channelListenerPaused = false; this.endedBeforeMainUpdate = false; this.reader.restart(); break;
      case "pause": if (this.mode === "playing") this.mode = "paused"; break;
      case "unpause": if (this.mode === "paused" && this.active) this.mode = "playing"; break;
      case "close": this.control("stop"); this.active = false; break;
      case "open": this.active = true; break;
      case "listener-pause":
        if (!this.listenerPaused) { this.listenerPaused = true; this.channelListenerPaused = this.mode !== "stopped"; }
        break;
      case "listener-unpause": this.listenerPaused = false; this.channelListenerPaused = false; break;
    }
  }
  process(output: Float32Array): void {
    if (output.length % 2) throw new Error("Original source playback requires stereo output");
    if (!this.active || this.channelListenerPaused || this.mode !== "playing") { output.fill(0); return; }
    const frames = output.length / 2;
    if (this.input.length !== frames) this.input = new Float32Array(frames);
    this.reader.process(this.input); this.ramp.process(this.input, output);
    if (this.reader.ended) { this.mode = "stopped"; this.endedBeforeMainUpdate = true; }
  }
}
