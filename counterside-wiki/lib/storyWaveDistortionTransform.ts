import { getStoryWaveScale } from "./storyWaveFxm.ts";
import type { StoryFxmTransformNode } from "./storyPlayback";
import type { StoryWaveQuaternion } from "./storyWaveRotation";

/** Existing scale/parent composition; only the final mesh rotation is owned. */
export function getStoryWaveDistortionMatrix(
  chain: StoryFxmTransformNode[], playerTime: number, quaternion: StoryWaveQuaternion,
) {
  let matrix = [1, 0, 0, 1, 0, 0];
  chain.forEach((node, index) => {
    const [scaleX, scaleY] = getStoryWaveScale(node, playerTime, 0);
    const radians = node.rotation * Math.PI / 180;
    let cosine = Math.cos(radians), sine = Math.sin(radians);
    if (index === chain.length - 1 && (quaternion[2] !== 0 || quaternion[3] !== 1)) {
      const f = Math.fround, z = quaternion[2], w = quaternion[3];
      const c = f(1 - f(2 * f(z * z))), s = f(2 * f(z * w));
      [cosine, sine] = [cosine * c - sine * s, sine * c + cosine * s];
    }
    const right = [cosine * scaleX, sine * scaleX, -sine * scaleY, cosine * scaleY, node.x, node.y];
    const left = matrix;
    matrix = [
      left[0] * right[0] + left[2] * right[1], left[1] * right[0] + left[3] * right[1],
      left[0] * right[2] + left[2] * right[3], left[1] * right[2] + left[3] * right[3],
      left[0] * right[4] + left[2] * right[5] + left[4], left[1] * right[4] + left[3] * right[5] + left[5],
    ];
  });
  return new Float32Array([matrix[0], matrix[1], 0, matrix[2], matrix[3], 0, matrix[4], matrix[5], 1]);
}
