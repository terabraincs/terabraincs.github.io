
import { minigameAssetUrl } from "@/lib/minigameAssets";
import { getSiteAudioGain, subscribeToSiteAudio } from "@/lib/siteAudioLevels";
export type CafeAudioManifestV2 = {
  clips: Record<string, { webPath: string; kind: 'music' | 'sound' }>;
  bgmBinding: { BgmAssetID: string; BgmVolume: number };
  gainEvidence: { master: number; music: number; sound: number };
  bindings: { path: string; type: string; value: { AssetName: string; Volume: number; Delay: number; PlayStartPos: number; Loop: number; StopOnDisable: number; PlayOnEnable: number } }[];
};

const CAFE_STREGA_RUNTIME_AUDIO_PATHS: Readonly<Record<string, string>> =
  Object.freeze({
    // STV-AUD-004: keep the extracted client-source WAV/hash as evidence while
    // serving the independently derived web playback copy as Ogg Opus.
    CUTSCENE_TALK_03:
      "/minigames/cafe-strega/audio/bgm/CUTSCENE_TALK_03.ogg",
  });

export function cafeStregaRuntimeAudioPath(
  key: string,
  clip: CafeAudioManifestV2["clips"][string],
) {
  return CAFE_STREGA_RUNTIME_AUDIO_PATHS[key] ?? clip.webPath;
}

export class CafeStregaAudioV2 {
  private mixer: { context: AudioContext; music: GainNode; sound: GainNode; unsubscribe: () => void } | null = null;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private sources = new Set<AudioBufferSourceNode>();
  private disposed = false;
  private musicPendingOrPlaying = false;
  private errors = new Map<string, string>();
  constructor(readonly manifest: CafeAudioManifestV2, private readonly report: (message: string | null) => void) {}
  private setError(key: string, error?: unknown) {
    if (this.disposed) return;
    if (error !== undefined) this.errors.set(key, String(error));
    else if (!this.errors.delete(key)) return;
    this.report([...this.errors.values()].join('\n') || null);
  }
  private engine() {
    if (this.mixer) return this.mixer;

    const context = new AudioContext();
    const music = context.createGain();
    const sound = context.createGain();
    music.connect(context.destination);
    sound.connect(context.destination);
    const update = () => {
      music.gain.value = getSiteAudioGain("bgm");
      sound.gain.value = getSiteAudioGain("sfx");
    };
    update();
    this.mixer = { context, music, sound, unsubscribe: subscribeToSiteAudio(update) };
    return this.mixer;
  }
  private buffer(key: string) {
    let pending = this.buffers.get(key);
    if (!pending) {
      const clip = this.manifest.clips[key];
      if (!clip) throw new Error(`Original Cafe audio key missing: ${key}`);
      pending = fetch(minigameAssetUrl(cafeStregaRuntimeAudioPath(key, clip))).then(response => {
        if (!response.ok) throw new Error(`Original Cafe audio failed: ${key} / ${response.status}`);
        return response.arrayBuffer();
      }).then(bytes => { if (this.disposed) throw new Error('Disposed Cafe audio instance'); return this.engine().context.decodeAudioData(bytes); }).catch(error => {
        this.buffers.delete(key);
        throw error;
      });
      this.buffers.set(key, pending);
    }
    return pending;
  }
  async preload(keys: Iterable<string>) {
    await Promise.all(Array.from(new Set(keys), async key => {
      try {
        await this.buffer(key);
        this.setError(key);
      } catch (error) {
        this.setError(key, error);
        throw error;
      }
    }));
  }
  /** Browser user-gesture permission is the only platform adapter. */
  unlock() {
    if (this.disposed) return;
    void this.engine().context.resume().then(async () => {
      this.setError('AudioContext');
      if (this.musicPendingOrPlaying || this.disposed) return;
      this.musicPendingOrPlaying = true;
      const started = await this.play(this.manifest.bgmBinding.BgmAssetID, { loop: true, volume: this.manifest.bgmBinding.BgmVolume / 100 });
      if (!started) this.musicPendingOrPlaying = false;
    }).catch(error => this.setError('AudioContext', error));
  }
  async play(key: string, options: { loop?: boolean; volume?: number; delay?: number; offset?: number } = {}) {
    if (this.disposed) return false;
    try {
      const mixer = this.engine();
      const { context } = mixer;
      const scheduled = context.currentTime + (options.delay ?? 0);
      const buffer = await this.buffer(key);
      if (this.disposed) return false;
      const source = context.createBufferSource(), gain = context.createGain();
      const defaults = this.manifest.gainEvidence, kind = this.manifest.clips[key].kind;
      // The original mixer category is 0 dB at these defaults; do not apply it twice.
      gain.gain.value = defaults.master / 100 * defaults[kind] / 100 * (options.volume ?? 1);
      source.buffer = buffer; source.loop = options.loop ?? false;
      source.connect(gain); gain.connect(mixer[kind]);
      source.onended = () => { this.sources.delete(source); source.disconnect(); gain.disconnect(); };
      source.start(Math.max(context.currentTime, scheduled), options.offset ?? 0);
      this.sources.add(source);
      this.setError(key);
      return true;
    } catch (error) {
      this.setError(key, error);
      return false;
    }
  }
  /** Serialized NKCComSoundPlayer arguments, with no inferred replacement sounds. */
  activate(path: string, explicitPlay = false) {
    for (const binding of this.manifest.bindings.filter(binding => binding.path === path)) {
      const source = binding.value;
      if (!explicitPlay && !source.PlayOnEnable) continue;
      this.play(source.AssetName, { volume: source.Volume, loop: Boolean(source.Loop), delay: source.Delay, offset: source.PlayStartPos });
    }
  }
  dispose() {
    this.disposed = true;
    for (const source of this.sources) source.stop();
    this.sources.clear();
    this.mixer?.unsubscribe();
    if (this.mixer) void this.mixer.context.close();
    this.mixer = null;
  }
}
