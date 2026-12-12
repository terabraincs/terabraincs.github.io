export interface NativeSoundPointNode {
  id: number;
  next: number;
  previous: number;
  position: number;
  value34: number;
  value36: number;
}
export interface NativeSoundPointList {
  parent: NativeSoundPointList | null;
  head: number | null;
  tail: number | null;
  count194: number;
  filterB0Present: boolean;
  valueC8: number;
}
export interface NativeSoundPointUpdateState {
  firstBackend: { sound: NativeSoundPointList | null } | null;
  nodes: NativeSoundPointNode[];
  cursor: number | null;
  previousPosition: number;
  frequencyBits: number;
  channelId: number;
  callbackPresent: boolean;
}
export interface NativeSoundPointUpdateDispatch {
  /** VtableD0(unit2). The raw output is required even on failure: the original
   * ignores that error and stores the output stack word as previousPosition. */
  readPosition(unit: number): { result: number; position: number };
  /** Channel298(channel110,type2,zero-extended node36,0). Return is ignored. */
  notify(channelId: number, type: number, value: number, extra: number): number;
}
const storage = new DataView(new ArrayBuffer(4));
function frequency(bits: number): number { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); }

/** Original16EABE0..16EAEDD. The resolved sound object and next/previous node
 * are retained across callbacks; frequency and filtering are read live. */
export function updateNativeSoundPoints(state: NativeSoundPointUpdateState, reset: number, dispatch: NativeSoundPointUpdateDispatch): 0 {
  if (!state.firstBackend) throw new Error("Native point update requires the first backend");
  const source = state.firstBackend.sound;
  if (!source) return 0;
  const sound = source.parent ?? source;
  const node = (id: number | null): NativeSoundPointNode => {
    const result = state.nodes.find(entry => entry.id === id);
    if (!result) throw new Error("Missing native sound point node");
    return result;
  };
  if (sound.head !== null && sound.count194 !== 0 && state.cursor === null) state.cursor = node(sound.head).next;
  if (state.cursor === null) return 0;
  const query = dispatch.readPosition(2);
  if (query.position === undefined) throw new Error("Missing native position output word");
  const position = query.position >>> 0;
  if (query.result) { state.previousPosition = position; return 0; }
  if (reset & 0xff) {
    const rate = frequency(state.frequencyBits);
    state.cursor = rate > 0 ? node(sound.head).next : node(sound.tail).previous;
    while (true) {
      const current = node(state.cursor);
      if (rate > 0) {
        if (position <= (current.position >>> 0)) break;
        state.cursor = current.next;
        if (state.cursor === sound.tail) break;
      } else if (!(rate >= 0)) {
        if (position >= (current.position >>> 0)) break;
        state.cursor = current.previous;
        if (state.cursor === sound.head) break;
      } else break;
    }
  } else {
    const rate = frequency(state.frequencyBits);
    let wrapped = rate > 0 ? position < (state.previousPosition >>> 0) : !(rate >= 0) && position > (state.previousPosition >>> 0);
    while (true) {
      const current = node(state.cursor), rate = frequency(state.frequencyBits);
      const crossed = rate > 0 ? position > (current.position >>> 0) : !(rate >= 0) && position < (current.position >>> 0);
      if (!crossed && !wrapped) break;
      if (rate > 0) {
        if (state.cursor !== sound.tail) {
          const next = current.next;
          if ((!sound.filterB0Present || (current.value34 & 0xffff) === (sound.valueC8 >>> 0)) && state.callbackPresent)
            dispatch.notify(state.channelId >>> 0, 2, current.value36 & 0xffff, 0);
          state.cursor = next;
        }
        if (wrapped && state.cursor === sound.tail) { state.cursor = node(sound.head).next; wrapped = false; }
      } else {
        if (state.cursor !== sound.head) {
          const previous = current.previous;
          if ((!sound.filterB0Present || (current.value34 & 0xffff) === (sound.valueC8 >>> 0)) && state.callbackPresent)
            dispatch.notify(state.channelId >>> 0, 2, current.value36 & 0xffff, 0);
          state.cursor = previous;
        }
        if (wrapped && state.cursor === sound.head) { state.cursor = node(sound.tail).previous; wrapped = false; }
      }
    }
  }
  state.previousPosition = position;
  return 0;
}
