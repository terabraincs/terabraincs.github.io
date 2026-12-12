import material from "./storyWaveDistortionMaterial.json" with { type: "json" };

// STV-GO-008: CB0[6].z is _Deltatime, independent of _IsPixel.
// Ordinary story scenes reset both global FX transparency values to zero,
// so the shader's separate visibility factor is one in this renderer.
export function getStoryWaveDistortionAmountFactor(deltaTime = material.deltaTime) {
  return deltaTime <= 0 ? 0.1 : 1;
}
