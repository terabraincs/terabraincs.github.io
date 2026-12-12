import type { NativeSoundMixerUpdate } from "./characterSpineSoundMixerClock.ts";

/** Ordered, acknowledged update delivery shared by both mixer worklet entry points. */
export function attachCharacterSpineSoundMixerTransport<T extends object, TUpdate extends { frame: number } = NativeSoundMixerUpdate>(
  node: AudioWorkletNode, enabled: boolean, onState?: (sample: T) => void,
): { queueMixerUpdates: (updates: readonly TUpdate[]) => Promise<void>; dispose: () => void } {
  const pending = new Map<number, { resolve: () => void; reject: (error: Error) => void }>();
  let requestId = 0, disposed = false, processingFailure: Error | undefined;
  const fail = (error: Error) => {
    processingFailure ??= error;
    for (const request of pending.values()) request.reject(processingFailure); pending.clear();
  };
  const onError = () => fail(new Error("Mixer processor failed"));
  node.addEventListener("processorerror", onError);
  node.port.onmessage = (event: MessageEvent<T | { type: "updatesQueued"; id: number; error?: string } | { type: "processingError"; error: string }>) => {
    if ("type" in event.data) {
      if (event.data.type === "processingError") {
        fail(new Error(event.data.error)); node.dispatchEvent(new ErrorEvent("processorerror", { message: event.data.error })); return;
      }
      const request = pending.get(event.data.id);
      if (request) { pending.delete(event.data.id); if (event.data.error) request.reject(new Error(event.data.error)); else request.resolve(); }
    } else onState?.(event.data);
  };
  return { queueMixerUpdates: updates => {
    if (processingFailure) return Promise.reject(processingFailure);
    if (disposed || !enabled) return Promise.reject(new Error("Automatic root mixer is unavailable"));
    const id = ++requestId;
    return new Promise<void>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      try { node.port.postMessage({ type: "mixerUpdates", id, updates }); }
      catch (error) { pending.delete(id); reject(error); }
    });
  }, dispose: () => {
    disposed = true;
    for (const request of pending.values()) request.reject(new Error("Mixer group disposed")); pending.clear();
    node.removeEventListener("processorerror", onError); node.port.onmessage = null; node.port.close();
  } };
}
