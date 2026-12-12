// STV-MAP-094: instance descendants can keep a fixed size while their slot
// stretches. Preserve the source anchors; do not infer their size from padding.
import source from "./storyOperationSelectionRects.json" with { type: "json" };

export function getStoryOperationSelectionRects(stageId: number, width: number, height: number) {
  const entry = source.stages[String(stageId) as keyof typeof source.stages];
  if (!entry) return null;
  const size = (rect: typeof entry.select) => ({
    width: width * (rect.anchors[1][0] - rect.anchors[0][0]) + rect.sizeDelta[0],
    height: height * (rect.anchors[1][1] - rect.anchors[0][1]) + rect.sizeDelta[1],
  });
  return { select: size(entry.select), fx: size(entry.fx) };
}
