import { createCharacterSpineCompressorNode } from "./characterSpineSoundCompressorNode";
import type { NativeSoundMixerStateSample } from "./characterSpineSoundCompressorNode";
import { createCharacterSpineSoundGroupGain, nativeSoundGroupGain, nativeSoundSteadyGroupMultiplier } from "./characterSpineSoundGroupGain";
import type { NativeSoundCompressorParameters } from "./characterSpineSoundCompressor";
import type { NativeSoundMixerUpdate } from "./characterSpineSoundSuspendedGroup";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";

/** One persistent group: prepared source sum -> original compressor -> group gain.
 * Create once per group, connect voices to input, and keep it across voice changes. */
export async function createCharacterSpineSoundMixerGroup(
  context: BaseAudioContext, parameters: NativeSoundCompressorParameters, decibels: number,
  // Enable only when this prepared group is the sole root branch.
  automaticRootSuspension = false,
  onState?: (sample: NativeSoundMixerStateSample) => void,
): Promise<{ input: GainNode; output: GainNode; processingEnabled: AudioParam;
  queueMixerUpdates: (updates: readonly NativeSoundMixerUpdate[]) => Promise<void>; dispose: () => void }> {
  const input = context.createGain();
  input.channelCount = 2;
  input.channelCountMode = "explicit";
  input.channelInterpretation = "speakers";
  const compressor = await createCharacterSpineCompressorNode(context, parameters,
    automaticRootSuspension ? nativeSoundSteadyGroupMultiplier(nativeSoundGroupGain(decibels)) : undefined, onState !== undefined);
  const transport = attachCharacterSpineSoundMixerTransport(compressor, automaticRootSuspension, onState);
  // Manual DSP mode accepts processingEnabled; automatic root mode uses the original
  // output-energy policy and the explicit source/update timeline instead.
  const controls = new Map<string, AudioParam>();
  compressor.parameters.forEach((parameter, name) => controls.set(name, parameter));
  const processingEnabled = controls.get("processingEnabled");
  if (!processingEnabled) throw new Error("Compressor processing controls are unavailable");
  const output = createCharacterSpineSoundGroupGain(context, automaticRootSuspension ? 0 : decibels);
  input.connect(compressor).connect(output);
  return { input, output, processingEnabled, queueMixerUpdates: transport.queueMixerUpdates, dispose: () => {
    input.disconnect(); compressor.disconnect(); transport.dispose(); output.disconnect();
  } };
}
