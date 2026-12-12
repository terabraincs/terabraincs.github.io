// STV-CHR-058: the single fixed Bg (1) Image in AB_UI_OPERATION_UI_SUB.
import source from "./storyChronicleFixedGradientData.json" with { type: "json" };
const f = Math.fround;
export const storyChronicleFixedGradientSource = source;

export function getStoryChronicleFixedGradient(width: number, height: number, canvasScale: number) {
  const scale = f(canvasScale), z = f(source.quaternion[2]), w = f(source.quaternion[3]);
  const a = f(1 - f(2 * f(z * z))), b = f(-2 * f(z * w)), c = f(2 * f(z * w)), d = a;
  const clipVertices = source.vertices.map(v => {
    const x = f(f(f(a * v[0]) + f(b * v[1])) + source.position[0]);
    const y = f(f(f(c * v[0]) + f(d * v[1])) + source.position[1]);
    return [f(f(x * scale) * 2 / width - 1), f(1 + f(y * scale) * 2 / height)];
  });
  return { scale, clipVertices, vertices: clipVertices.map(v => [(v[0] + 1) * width / 2, (1 - v[1]) * height / 2]) };
}
