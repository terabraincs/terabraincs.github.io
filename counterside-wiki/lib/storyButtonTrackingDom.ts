// STV-MAP-083: original button tracking and pointer lifetime, scoped by caller selectors.
import {
  createStoryButtonTracking, isStoryButtonTracking, setStoryButtonValue,
  stepStoryButtonTracking, stopStoryButtonTracking, trackStoryButtonScale,
  type StoryButtonTracking,
} from "./storyButtonTracking.ts";

export type StoryButtonTrackingTarget = {
  kind: string; selector: string; touch: number; select: number; duration: number;
  selectByClick: boolean; baseTransform?: string; persistenceKey?: string;
  scopeId?: string; selectedAttribute?: string; selectionImmediate?: boolean;
  dragOwnerSelector?: string;
};
type Entry = {
  node: HTMLElement; contract: StoryButtonTrackingTarget; state: StoryButtonTracking;
  selected: boolean; visible: boolean; eligible: boolean; gesture: boolean;
  painted: number; frame: number; raycaster: HTMLSpanElement | null; removeTimer: number;
  saved: { transform: string; transitionProperty: string; position: string; overflow: string };
};
let nextInstance = 1;

export function mountStoryButtonTracking(targets: StoryButtonTrackingTarget[], root: Document | HTMLElement = document) {
  const entries = new Map<HTMLElement, Entry>();
  const pointers = new Map<number, Entry>();
  const selector = targets.map(target => target.selector).join(",");
  let previous = performance.now(), animationFrame = 0, disposed = false;

  const publish = (entry: Entry, action: string, delta = 0, time = performance.now()) => {
    const { node, state } = entry;
    Object.assign(node.dataset, {
      storyButtonTracking: entry.contract.scopeId ?? "STV-MAP-083", storyButtonKind: entry.contract.kind,
      storyButtonTouch: String(entry.contract.touch), storyButtonDuration: String(entry.contract.duration),
      storyButtonSelect: String(entry.contract.select), storyButtonSelected: String(entry.selected),
      storyButtonAction: action, storyButtonScale: String(entry.painted),
      storyButtonNow: String(state.now), storyButtonBefore: String(state.before),
      storyButtonStart: String(state.start), storyButtonTarget: String(state.target),
      storyButtonTrackingDuration: String(state.duration),
      storyButtonElapsed: String(state.elapsed), storyButtonLastFrame: String(state.lastFrame),
      storyButtonDelta: String(delta), storyButtonFrame: String(entry.frame),
      storyButtonTime: String(time), storyButtonRaycaster: String(Boolean(entry.raycaster)),
    });
    // Test observers read the same published DOM values and actual CSS; no input is synthesized.
    document.dispatchEvent(new CustomEvent("story-button-tracking-snapshot", { detail: node }));
  };
  const paint = (entry: Entry, value: number) => {
    entry.painted = value;
    entry.node.style.transform = `${entry.contract.baseTransform ?? ""} scale(${value})`.trim();
  };
  const syncSelection = (entry: Entry) => {
    const attribute = entry.contract.selectedAttribute;
    if (!attribute) return;
    const selected = entry.node.getAttribute(attribute) === "true";
    if (entry.selected === selected) return;
    entry.selected = selected;
    // Chronicle Toggle.Select(..., bImmediate): pooled seasonal slots stop the
    // tracker; related/sort toggles retarget from the current value without reset.
    if (entry.contract.selectionImmediate) {
      stopStoryButtonTracking(entry.state);
      paint(entry, selected ? entry.contract.select : 1);
    } else trackStoryButtonScale(entry.state, selected ? entry.contract.select : 1, entry.contract.duration);
    publish(entry, entry.contract.selectionImmediate ? "select-immediate" : selected ? "select" : "unselect");
  };
  const removeRaycaster = (entry: Entry) => {
    window.clearTimeout(entry.removeTimer);
    entry.raycaster?.remove(); entry.raycaster = null;
    entry.node.style.overflow = entry.saved.overflow;
    entry.node.dataset.storyButtonRaycaster = "false";
  };
  const disable = (entry: Entry) => {
    stopStoryButtonTracking(entry.state); paint(entry, 1);
    entry.gesture = entry.eligible = false;
    for (const [id, current] of pointers) if (current === entry) pointers.delete(id);
    removeRaycaster(entry); publish(entry, "disable");
  };
  const unregister = (entry: Entry) => {
    disable(entry);
    Object.assign(entry.node.style, entry.saved);
    entries.delete(entry.node);
  };
  const visible = (node: HTMLElement) => node.getClientRects().length > 0 && getComputedStyle(node).visibility === "visible";
  const register = (node: HTMLElement) => {
    if (entries.has(node)) return;
    const contract = targets.find(target => node.matches(target.selector));
    if (!contract) return;
    const isVisible = visible(node);
    const carry = contract.persistenceKey ? Array.from(entries.values()).find(entry =>
      entry.contract.persistenceKey === contract.persistenceKey && !entry.node.isConnected && entry.visible && isVisible,
    ) : undefined;
    const saved = { transform: node.style.transform, transitionProperty: node.style.transitionProperty,
      position: node.style.position, overflow: node.style.overflow };
    let instance: string;
    if (carry) {
      // UpsideMenu.Open rebinds its action while the same active native button lives.
      // React may replace a Link with a button at this point; that is not OnDisable.
      instance = carry.node.dataset.storyButtonInstance!;
      removeRaycaster(carry); Object.assign(carry.node.style, carry.saved);
      entries.delete(carry.node);
      carry.node = node; carry.contract = contract; carry.saved = saved;
      carry.gesture = carry.eligible = false;
    } else instance = String(nextInstance++);
    const entry: Entry = carry ?? {
      node, contract, state: createStoryButtonTracking(),
      selected: contract.selectedAttribute ? node.getAttribute(contract.selectedAttribute) === "true" : false,
      visible: isVisible, eligible: false, gesture: false, painted: 1,
      frame: 0, raycaster: null, removeTimer: 0,
      saved,
    };
    entries.set(node, entry);
    node.dataset.storyButtonInstance = instance;
    // Inline tracking replaces the old CSS :active fallback, including keyboard :active.
    node.style.transitionProperty = "none";
    if (getComputedStyle(node).position === "static") node.style.position = "relative";
    paint(entry, entry.painted); publish(entry, carry ? "rebind" : "initial");
  };
  const scan = (node: ParentNode) => {
    if (node instanceof HTMLElement && node.matches(selector)) register(node);
    node.querySelectorAll<HTMLElement>(selector).forEach(register);
  };
  const find = (target: EventTarget | null) => {
    const node = target instanceof Element ? target.closest<HTMLElement>(selector) : null;
    return node ? entries.get(node) : undefined;
  };
  const down = (event: PointerEvent) => {
    const entry = find(event.target);
    if (!entry || entry.node.matches(":disabled") || !visible(entry.node)) return;
    window.clearTimeout(entry.removeTimer);
    entry.gesture = entry.eligible = true;
    setStoryButtonValue(entry.state, 1);
    trackStoryButtonScale(entry.state, entry.contract.touch, entry.contract.duration);
    pointers.set(event.pointerId, entry);
    if (entry.contract.touch < 1 && !entry.raycaster) {
      // Original MakeTempRayCaster adds a last child with offsets -/+ .2 * Rect size.
      const raycaster = document.createElement("span");
      raycaster.setAttribute("aria-hidden", "true");
      raycaster.dataset.storyButtonTempRaycaster = "STV-MAP-083";
      // A host's text-span rules must not resize/translate the empty hit child.
      Object.assign(raycaster.style, { position: "absolute", inset: "-20%", width: "auto", height: "auto", transform: "none", zIndex: "2147483647", pointerEvents: "auto" });
      entry.node.style.overflow = "visible";
      entry.node.append(raycaster); entry.raycaster = raycaster;
    }
    // The original pointer handler changes tracking state; UpdateScale paints next frame.
    publish(entry, "down");
  };
  const release = (entry: Entry, action: string) => {
    trackStoryButtonScale(entry.state, entry.selected ? entry.contract.select : 1, entry.contract.duration);
    publish(entry, action);
    // Unity Destroy runs after the same input cycle's PointerClick. Keep the hit child
    // through the browser's pointerup/mouseup/click cycle; never synthesize a click.
    entry.removeTimer = window.setTimeout(() => {
      removeRaycaster(entry); entry.gesture = false;
    }, 0);
  };
  const up = (event: PointerEvent) => {
    const entry = pointers.get(event.pointerId);
    if (!entry) return;
    pointers.delete(event.pointerId);
    if (event.type === "pointercancel") entry.eligible = false;
    // STV-INT-008: touch uses implicit capture, so pointerup may still target
    // the pressed child after the finger has left its (expanded) hit area.
    if (event.pointerType === "touch" && event.type !== "pointercancel" &&
        !entry.node.contains(document.elementFromPoint(event.clientX, event.clientY))) entry.eligible = false;
    release(entry, event.type === "pointercancel" ? "cancel" : "up");
  };
  const out = (event: PointerEvent) => {
    const entry = find(event.target);
    if (!entry || (event.relatedTarget instanceof Node && entry.node.contains(event.relatedTarget))) return;
    // A non-hover touch ends with pointerout BEFORE its compatibility click.
    // This terminal event is not a drag/exit; cancellation already cleared
    // eligibility above, and ScrollRect capture clears it independently.
    if (event.pointerType === "touch" && !pointers.has(event.pointerId)) return;
    entry.eligible = false;
    // Native OnPointerExit changes ButtonState/holding, but does not restart m_Scale.
    if (entry.gesture) publish(entry, "exit");
  };
  const capture = (event: PointerEvent) => {
    const entry = pointers.get(event.pointerId);
    if (!entry || (event.target instanceof Node && entry.node.contains(event.target))) return;
    // Unity PointerInputModule.ProcessDrag sends PointerUp and clears eligibleForClick
    // when the ScrollRect takes the drag from a child button. Existing drag owns capture.
    pointers.delete(event.pointerId); entry.eligible = false; release(entry, "drag-up");
  };
  const move = (event: PointerEvent) => {
    const entry = pointers.get(event.pointerId);
    const owner = entry?.node.closest<HTMLElement>(
      entry.contract.dragOwnerSelector ?? '[data-story-countercase-scroll-motion="drag"], [data-story-unity-scrollrect-pointer-phase="dragging"]',
    );
    // Reader ScrollRect owners run in window capture, before this document listener.
    // hasPointerCapture includes their pending capture, so PointerUp belongs to the
    // threshold-crossing event rather than the later gotpointercapture notification.
    if (!entry || !owner?.hasPointerCapture(event.pointerId)) return;
    pointers.delete(event.pointerId); entry.eligible = false; release(entry, "drag-up");
  };
  const click = (event: MouseEvent) => {
    const entry = find(event.target);
    if (!entry || event.detail === 0 || !entry.gesture) return;
    if (!entry.eligible) { event.preventDefault(); event.stopPropagation(); return; }
    if (entry.contract.selectByClick && !entry.selected) {
      entry.selected = true;
      trackStoryButtonScale(entry.state, entry.contract.select, entry.contract.duration);
      publish(entry, "select");
    }
  };
  const update = (time: number) => {
    if (disposed) return;
    // Original Update uses float Time.deltaTime; the source TimeManager caps it at 1s.
    // Pointer events do not reset this frame clock or subtract an intra-frame event time.
    const delta = Math.fround(Math.min(1, Math.max(0, (time - previous) / 1000)));
    previous = time;
    for (const entry of entries.values()) {
      if (!entry.node.isConnected) { unregister(entry); continue; }
      const isVisible = visible(entry.node);
      if (entry.visible && !isVisible) disable(entry);
      entry.visible = isVisible;
      syncSelection(entry);
      if (!isVisible || !isStoryButtonTracking(entry.state)) continue;
      stepStoryButtonTracking(entry.state, delta);
      if (isStoryButtonTracking(entry.state)) paint(entry, entry.state.now);
      entry.frame++; publish(entry, "frame", delta, time);
    }
    animationFrame = requestAnimationFrame(update);
  };
  scan(root);
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) scan(node);
    for (const entry of entries.values()) if (!entry.node.isConnected) unregister(entry);
    for (const entry of entries.values()) syncSelection(entry);
  });
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-expanded"] });
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("pointerup", up, true);
  document.addEventListener("pointercancel", up, true);
  document.addEventListener("pointerout", out, true);
  document.addEventListener("gotpointercapture", capture, true);
  document.addEventListener("pointermove", move, true);
  document.addEventListener("click", click, true);
  animationFrame = requestAnimationFrame(update);
  return () => {
    disposed = true; cancelAnimationFrame(animationFrame); observer.disconnect();
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("pointerup", up, true);
    document.removeEventListener("pointercancel", up, true);
    document.removeEventListener("pointerout", out, true);
    document.removeEventListener("gotpointercapture", capture, true);
    document.removeEventListener("pointermove", move, true);
    document.removeEventListener("click", click, true);
    for (const entry of entries.values()) unregister(entry);
  };
}
