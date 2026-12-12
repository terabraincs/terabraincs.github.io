import { setNativeSoundRealBackendGroup } from "./characterSpineSoundChannelLifecycle.ts";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";
import type { NativeSoundChannelSettingsState, NativeSoundChannelSettingsDispatch } from "./characterSpineSoundChannelSettings";
import type { NativeSoundSpeakerLevelsState } from "./characterSpineSoundSpeakerLevels";

export interface NativeSoundSettingsGraphBackend {
  id: number;
  kind: "real" | "virtual";
  auxiliaryId: number | null;
  directConnectionId: number | null;
}
export interface NativeSoundSettingsGraphGroup { id: number; dsp: number | null }

/** Resolve group allocation identities before original17680B0. Backend4C0 is
 * updated only on success; subsequent volume/matrix calls read that same field.
 * The virtual backend table's group slot is original523A0. */
export function bindNativeSoundSettingsGraph(channel: NativeSoundChannelSettingsState, backends: NativeSoundSettingsGraphBackend[],
  groups: NativeSoundSettingsGraphGroup[], graph: CharacterSpineSoundGraphCommands): Pick<NativeSoundChannelSettingsDispatch, "setBackendGroup"> {
  const group = (id: number) => { const value = groups.find(entry => entry.id === id); if (!value) throw new Error("Missing native settings graph group"); return value; };
  return {
    setBackendGroup(index, oldId, newId, force) {
      const slot = channel.slots[index];
      const backend = slot && backends.find(entry => entry.id === slot.id);
      if (!backend) throw new Error("Missing native settings graph backend");
      if (backend.kind === "virtual") return 0;
      return setNativeSoundRealBackendGroup({
        get auxiliary() { return backend.auxiliaryId; },
        get directConnection() { return backend.directConnectionId; }, set directConnection(value) { backend.directConnectionId = value; },
      }, oldId === null ? null : group(oldId), group(newId), force, graph);
    },
  };
}

/** Speaker traversal reads the raw source pointer, including a reserved edge
 * not yet attached by the queue. Matrices/gains/ramp remain graph-owned objects.
 * Read this view again after allocations; native pool expansion may add edges. */
export function nativeSoundSettingsGraphConnections(graph: CharacterSpineSoundGraphCommands): NativeSoundSpeakerLevelsState["connections"] {
  const connections = graph.state.connections;
  if (!connections?.endpoints || !connections.settings) throw new Error("Native graph mix requires endpoint and settings metadata");
  return connections.settings.edges.map(entry => ({
    id: entry.id,
    get sourceId() {
      const endpoint = connections.endpoints!.find(endpoint => endpoint.id === entry.id);
      if (!endpoint) throw new Error("Missing native graph mix endpoint");
      return endpoint.source;
    },
    get settings() { return entry.value; },
  }));
}
