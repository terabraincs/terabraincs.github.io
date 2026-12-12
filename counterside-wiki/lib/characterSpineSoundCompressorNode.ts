import type { NativeSoundCompressorParameters } from "./characterSpineSoundCompressor";

const loaded = new WeakMap<BaseAudioContext, Promise<void>>();
export interface NativeSoundMixerStateSample {
  frame: number;
  suspension: { active: boolean; energy: number; countdown: number };
  compressor: { envelope: number; peak: number };
}
/** Receives the prepared stereo mixer input. Source mixing, volume and transport
 * are separate; this node applies only the original compressor DSP. */
export async function loadCharacterSpineSoundWorklet(context: BaseAudioContext): Promise<void> {
  let loading = loaded.get(context);
  if (!loading) {
    loading = context.audioWorklet.addModule("/spine/audio/character-spine-compressor-worklet.js");
    loaded.set(context, loading);
    loading.catch(() => { if (loaded.get(context) === loading) loaded.delete(context); });
  }
  await loading;
}
export async function createCharacterSpineCompressorNode(
  context: BaseAudioContext, parameters: NativeSoundCompressorParameters, rootSuspensionGain?: number,
  reportState = false,
): Promise<AudioWorkletNode> {
  await loadCharacterSpineSoundWorklet(context);
  return new AudioWorkletNode(context, "character-spine-compressor", {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
    channelCount: 2, channelCountMode: "explicit", channelInterpretation: "speakers",
    processorOptions: { ...parameters, rootSuspensionGain, reportState },
  });
}
