/** Word offsets, not byte offsets. Views may overlap and must retain identity. */
export interface NativeSoundWordView { words: number[]; offset: number }

function read(view: NativeSoundWordView, index: number): number {
  const word = view.words[view.offset + index];
  if (word === undefined) throw new Error("Missing native channel attribute storage");
  return word >>> 0;
}
function write(view: NativeSoundWordView, index: number, word: number): void {
  read(view, index);
  view.words[view.offset + index] = word >>> 0;
}
const storage = new DataView(new ArrayBuffer(4));
function value(bits: number): number {
  storage.setUint32(0, bits, true); return storage.getFloat32(0, true);
}
export interface NativeSoundChannelAttributesState {
  firstBackendPresent: boolean;
  firstBackendMode: number;
  backendCount: number;
  channelFlags: number;
  vector214: NativeSoundWordView;
  vector220: NativeSoundWordView;
}

/** Original16E79E0. UCOMISS/JNE regards unordered operands as equal. Copying
 * each vector is one 8-byte move followed by a live 4-byte read/write; the
 * second vector is compared only after the first vector has been stored. */
export function setNativeSoundChannelAttributes(state: NativeSoundChannelAttributesState, vector214: NativeSoundWordView | null, vector220: NativeSoundWordView | null, notifyBackend: (index: number) => number): number {
  if (!state.firstBackendPresent) return 36;
  if (!(state.firstBackendMode & 0x10)) return 47;
  for (const [source, destination] of [[vector214, state.vector214], [vector220, state.vector220]]) {
    if (!source || !destination) continue;
    for (let index = 0; index < 3; index++) {
      const a = value(read(source, index)), b = value(read(destination, index));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a !== b) {
        state.channelFlags = (state.channelFlags | 0x10) >>> 0;
        break;
      }
    }
    const first = read(source, 0), second = read(source, 1);
    write(destination, 0, first); write(destination, 1, second);
    write(destination, 2, read(source, 2));
  }
  if (!(state.firstBackendMode & 0x10)) return 0;
  let result = 0;
  for (let index = 0; index < state.backendCount; index++) {
    const next = notifyBackend(index);
    if (!result) result = next;
  }
  return result;
}

export interface NativeSoundBackendRestoreFields {
  /** Live view of channel168..17C; nullable only when no target is present. */
  channel: NativeSoundWordView | null;
  /** View of backend270's1F8..20C. */
  primary270: NativeSoundWordView | null;
  /** Each target's248 points to a live six-word destination. */
  preferred4b8: { fields248: NativeSoundWordView } | null;
  fallback498: { fields248: NativeSoundWordView } | null;
}

/** Original1768200. The order1,0,3,2,5,4 is observable with overlapping views.
 * Preserve live channel/target reads rather than snapshotting the six words. */
export function copyNativeSoundBackendRestoreFields(state: NativeSoundBackendRestoreFields): number {
  const primary = state.primary270;
  if (primary) for (const index of [1, 0, 3, 2, 5, 4]) {
    if (!state.channel) throw new Error("Missing native backend restore channel");
    write(primary, index, read(state.channel, index));
  }
  const target = state.preferred4b8 ?? state.fallback498;
  if (target) for (const index of [1, 0, 3, 2, 5, 4]) {
    if (!state.channel) throw new Error("Missing native backend restore channel");
    const channel = state.channel, destination = target.fields248;
    write(destination, index, read(channel, index));
  }
  return 0;
}
