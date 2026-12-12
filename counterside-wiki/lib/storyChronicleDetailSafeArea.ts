import data from "./storyChronicleDetailSafeAreaData.json" with { type: "json" };
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
const f = Math.fround;
export type StoryChronicleDetailPart = keyof typeof data.rects;

/** Source common root2 lives below FRONT Canvas. Its SafeArea stretches over
 * the actual Canvas, while the five children keep their original anchors. */
export function getStoryChronicleDetailSafeArea(viewWidth: number, viewHeight: number) {
  const scale = getStoryFrontCanvasScale(viewWidth, viewHeight);
  const width = f(viewWidth / scale), height = f(viewHeight / scale);
  const rects = {} as Record<StoryChronicleDetailPart, { left: number; top: number; width: number; height: number; right: "auto"; bottom: "auto" }>;
  for (const name of Object.keys(data.rects) as StoryChronicleDetailPart[]) {
    const r = data.rects[name];
    rects[name] = {
      left: f(f(f(width * r.anchorMin[0]) + r.position[0]) - f(r.size[0] * r.pivot[0])),
      top: f(f(f(height * f(1 - r.anchorMin[1])) - r.position[1]) - f(r.size[1] * f(1 - r.pivot[1]))),
      width: r.size[0], height: r.size[1], right: "auto", bottom: "auto",
    };
  }
  return { scale, width, height, rects };
}
