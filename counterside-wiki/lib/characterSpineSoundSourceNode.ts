import { loadCharacterSpineSoundWorklet } from "./characterSpineSoundCompressorNode";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";
import type { NativeSourceVolumeUpdate } from "./characterSpineSoundSourceStream";
export interface NativeSoundSourceStateSample {
  frame: number;
  volume: number;
  currentGain: number;
  step: number;
  rampRemaining: number;
}
/** One original mono/stereo source, with explicit sample-position start and volume updates. */
export async function createCharacterSpineSoundSourceNode(
  context: BaseAudioContext, channels: 1 | 2, initialVolume: number, startFrame: number,
  onState?: (state: NativeSoundSourceStateSample) => void,
): Promise<{ node: AudioWorkletNode; queueVolumeUpdates: (updates: readonly NativeSourceVolumeUpdate[]) => Promise<void>; dispose: () => void }> {
  if ((channels !== 1 && channels !== 2) || !Number.isFinite(Math.fround(initialVolume)) || !Number.isSafeInteger(startFrame) || startFrame < 0)
    throw new Error("Invalid original source options");
  await loadCharacterSpineSoundWorklet(context);
  const node = new AudioWorkletNode(context, "character-spine-source", {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: channels,
    channelCountMode: "explicit", channelInterpretation: "discrete",
    processorOptions: { channels, initialVolume, startFrame, reportState: onState !== undefined },
  });
  const transport = attachCharacterSpineSoundMixerTransport<NativeSoundSourceStateSample, NativeSourceVolumeUpdate>(node, true, onState);
  return { node, queueVolumeUpdates: transport.queueMixerUpdates, dispose: () => { node.disconnect(); transport.dispose(); } };
}
