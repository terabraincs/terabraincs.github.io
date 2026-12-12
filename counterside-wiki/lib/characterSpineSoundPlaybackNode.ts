import { loadCharacterSpineSoundWorklet } from "./characterSpineSoundCompressorNode";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";
import type { NativeSoundPlaybackObservation, NativeSoundPlaybackState, NativeSoundPlaybackUpdate } from "./characterSpineSoundPlaybackStream";

export type NativeSoundPlaybackNodeState = { readonly frame: number } & (
  { readonly observation: NativeSoundPlaybackObservation } | { readonly source: NativeSoundPlaybackState }
);
/** Prepared mono PCM with acknowledged future control frames. The caller owns
 * the mapping from game updates to output frames; no late command is retimed. */
export async function createCharacterSpineSoundPlaybackNode(context: BaseAudioContext, pcm: Float32Array,
  sourceRate: number, loop: boolean, volume: number, onState?: (state: NativeSoundPlaybackNodeState) => void,
): Promise<{ node: AudioWorkletNode; queueUpdates: (updates: readonly NativeSoundPlaybackUpdate[]) => Promise<void>; dispose: () => void }> {
  if (!(pcm instanceof Float32Array) || !pcm.length || pcm.some(value => !Number.isFinite(value)) ||
      !Number.isSafeInteger(sourceRate) || sourceRate < 3642 || sourceRate > 48000 ||
      (context.sampleRate !== 44100 && context.sampleRate !== 48000) || typeof loop !== "boolean" || !Number.isFinite(Math.fround(volume)))
    throw new Error("Invalid original source playback node options");
  await loadCharacterSpineSoundWorklet(context);
  const node = new AudioWorkletNode(context, "character-spine-playback", {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2,
    channelCountMode: "explicit", channelInterpretation: "discrete",
    processorOptions: { pcm, sourceRate, loop, volume, reportState: onState !== undefined },
  });
  const transport = attachCharacterSpineSoundMixerTransport<NativeSoundPlaybackNodeState, NativeSoundPlaybackUpdate>(node, true, onState);
  let disposed = false;
  return { node, queueUpdates: transport.queueMixerUpdates, dispose: () => {
    if (disposed) return;
    disposed = true; node.port.postMessage({ type: "dispose" }); node.disconnect(); transport.dispose();
  } };
}
