import { loadCharacterSpineSoundWorklet } from "./characterSpineSoundCompressorNode";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";
import type { NativeSoundSessionObservation, NativeSoundSessionStreamOptions, NativeSoundSessionUpdate } from "./characterSpineSoundSessionStream";
/** Prepared session in one processor. Source count grows inside the processor;
 * no fixed Web Audio port count or delayed per-source isPlaying feedback. */
export async function createCharacterSpineSoundSessionNode(context: BaseAudioContext, options: NativeSoundSessionStreamOptions,
  onState?: (observation: NativeSoundSessionObservation) => void,
): Promise<{ node: AudioWorkletNode; queueUpdates: (updates: readonly NativeSoundSessionUpdate[]) => Promise<void>; dispose: () => void }> {
  if (context.sampleRate !== 44100 && context.sampleRate !== 48000) throw new Error("Unsupported original output rate");
  await loadCharacterSpineSoundWorklet(context);
  const node = new AudioWorkletNode(context, "character-spine-sound-session", {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2,
    channelCountMode: "explicit", channelInterpretation: "discrete", processorOptions: { ...options, reportState: onState !== undefined },
  });
  const transport = attachCharacterSpineSoundMixerTransport<NativeSoundSessionObservation, NativeSoundSessionUpdate>(node, true, onState);
  let disposed = false;
  return { node, queueUpdates: transport.queueMixerUpdates, dispose: () => {
    if (disposed) return; disposed = true;
    node.port.postMessage({ type: "dispose" }); node.disconnect(); transport.dispose();
  } };
}
