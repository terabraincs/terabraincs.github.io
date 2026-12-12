const styles = new WeakMap<HTMLElement, CSSStyleDeclaration>();

// STV-PERF-018: CSSOM computed declarations are live. Cache the wrapper only;
// never cache a property value or a DOM pose between frames.
export function getStoryLiveStyle(node: HTMLElement) {
  let style = styles.get(node);
  if (!style) { style = getComputedStyle(node); styles.set(node, style); }
  return style;
}
