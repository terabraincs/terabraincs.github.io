import { loadCharacterSpineSoundWorklet } from "./characterSpineSoundCompressorNode";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";
import type { NativeSourceVolumeUpdate } from "./characterSpineSoundSourceStream";
import type { NativeSoundSourceStateSample } from "./characterSpineSoundSourceNode";

export interface NativeSoundPcmStateSample extends NativeSoundSourceStateSample {
  pcmEnded: boolean;
  sourcePosition: number;
}

/** A mono decoded clip; retains original sample rate instead of AudioBuffer resampling.
 * Start is an explicit output frame. Game-clock scheduling remains the caller's job. */
export async function createCharacterSpineSoundPcmNode(
  context: BaseAudioContext, pcm: Float32Array, sourceRate: number, loop: boolean,
  initialVolume: number, startFrame: number, onState?: (state: NativeSoundPcmStateSample) => void,
): Promise<{ node: AudioWorkletNode; queueVolumeUpdates: (updates: readonly NativeSourceVolumeUpdate[]) => Promise<void>; dispose: () => void }> {
  if (!(pcm instanceof Float32Array) || !pcm.length || pcm.some(value => !Number.isFinite(value)) ||
      !Number.isSafeInteger(sourceRate) || sourceRate < 3642 || sourceRate > 48000 ||
      (context.sampleRate !== 44100 && context.sampleRate !== 48000) || typeof loop !== "boolean" ||
      !Number.isFinite(Math.fround(initialVolume)) || !Number.isSafeInteger(startFrame) || startFrame < 0)
    throw new Error("Invalid original PCM node options");
  await loadCharacterSpineSoundWorklet(context);
  const node = new AudioWorkletNode(context, "character-spine-pcm", {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2,
    channelCountMode: "explicit", channelInterpretation: "discrete",
    processorOptions: { pcm, sourceRate, loop, initialVolume, startFrame, reportState: onState !== undefined },
  });
  const transport = attachCharacterSpineSoundMixerTransport<NativeSoundPcmStateSample, NativeSourceVolumeUpdate>(node, true, onState);
  let disposed = false;
  return { node, queueVolumeUpdates: transport.queueMixerUpdates, dispose: () => {
    if (disposed) return;
    disposed = true; node.port.postMessage({ type: "dispose" }); node.disconnect(); transport.dispose();
  } };
}
