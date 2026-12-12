// STV-GO-007: original LDR SrcAlpha/One contribution, carried to the browser
// as additive RGB with zero coverage. The opaque camera keeps its own alpha.
export const STORY_WAVE_AURA_CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
};

export function configureStoryWaveAuraBlend(gl: WebGLRenderingContext) {
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
}
