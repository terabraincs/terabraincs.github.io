import { loadCharacterSpineSoundWorklet } from "./characterSpineSoundCompressorNode";
import { attachCharacterSpineSoundMixerTransport } from "./characterSpineSoundMixerTransport";
import { validateNativeSoundGraphRoutes } from "./characterSpineSoundGraph";
import type { NativeSoundMixerGroupName, NativeSoundGraphUpdate, NativeSoundGraphSourceRoute } from "./characterSpineSoundGraph";

export interface NativeSoundGraphStateSample {
  frame: number;
  suspension: { active: boolean; energy: number; countdown: number };
  compressors: { envelope: number; peak: number }[];
}
/** Independently prepared source ports, eleven original groups,
 * and one shared root meter/suspension. Source preparation and game transport are separate. */
export async function createCharacterSpineSoundGraphNode(
  context: BaseAudioContext, volumes: Partial<Record<NativeSoundMixerGroupName, number>> = {},
  onState?: (sample: NativeSoundGraphStateSample) => void,
  sources: { inputCount: number; sourceRoutes: readonly NativeSoundGraphSourceRoute[] } = {
    inputCount: 6, sourceRoutes: Array.from({ length: 6 }, (_, input) => ({ input, group: input })),
  },
): Promise<{ node: AudioWorkletNode; queueMixerUpdates: (updates: readonly NativeSoundGraphUpdate[]) => Promise<void>; dispose: () => void }> {
  validateNativeSoundGraphRoutes(sources.inputCount, sources.sourceRoutes);
  await loadCharacterSpineSoundWorklet(context);
  const node = new AudioWorkletNode(context, "character-spine-mixer-graph", {
    numberOfInputs: sources.inputCount, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2,
    channelCountMode: "explicit", channelInterpretation: "speakers", processorOptions: { volumes, ...sources, reportState: onState !== undefined },
  });
  const transport = attachCharacterSpineSoundMixerTransport<NativeSoundGraphStateSample, NativeSoundGraphUpdate>(node, true, onState);
  return { node, queueMixerUpdates: transport.queueMixerUpdates, dispose: () => { node.disconnect(); transport.dispose(); } };
}
