import { characterEffectTextShader } from './characterSpineEffectText.ts';
const colorRampDissolve = "StudioBside/FX/SB-FX-PMA-Main-ColorRamp-Mask-Dissolve";
const straightDisplacedColorRampMaskDissolve = "StudioBside/FX/SB-FX-MainDs-ColorRamp-Mask-Dissolve";
const straightColorRampDissolve = "StudioBside/FX/SB-FX-Main-ColorRamp-Dissolve";
const pmaColorRampDissolve = "StudioBside/FX/SB-FX-PMA-Main-ColorRamp-Dissolve";
const colorRampMask = "StudioBside/FX/SB-FX-PMA-Main-ColorRamp-Mask";
const colorRamp = "StudioBside/FX/SB-FX-PMA-Main-ColorRamp";
const straightColorRamp = "StudioBside/FX/SB-FX-Main-ColorRamp";
const radialColorRampMask = "StudioBside/FX/SB-FX-Main-ColorRamp-Mask";
const displacedSubColorRampMask = "StudioBside/FX/SB-FX-MainDs-Sub-ColorRamp-Mask";
const subColorRampMask = "StudioBside/FX/SB-FX-Main-Sub-ColorRamp-Mask";
const pmaDisplacedSubColorRampMask = "StudioBside/FX/SB-FX-PMA-MainDs-Sub-ColorRamp-Mask";
const pmaSubColorRampMask = "StudioBside/FX/SB-FX-PMA-Main-Sub-ColorRamp-Mask";
const pmaDisplacedColorRampMask = "StudioBside/FX/SB-FX-PMA-MainDs-ColorRamp-Mask";
const pmaDisplacedColorRampMaskDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-ColorRamp-Mask-Dissolve";
export const straightMain = "StudioBside/FX/SB-FX-Main";
const pmaMain = "StudioBside/FX/SB-FX-PMA-Main";
const pmaMainDs = "StudioBside/FX/SB-FX-PMA-MainDs";
const pmaMainDsSub = "StudioBside/FX/SB-FX-PMA-MainDs-Sub";
const pmaMainMask = "StudioBside/FX/SB-FX-PMA-Main-Mask";
const pmaMainDsMask = "StudioBside/FX/SB-FX-PMA-MainDs-Mask";
const mainDsMask = "StudioBside/FX/SB-FX-MainDs-Mask";
const pmaMainDsMaskDs = "StudioBside/FX/SB-FX-PMA-MainDs-MaskDs";
const pmaMainSub = "StudioBside/FX/SB-FX-PMA-Main-Sub";
const pmaMainSubMask = "StudioBside/FX/SB-FX-PMA-Main-Sub-Mask";
const pmaSubColorRampDissolve = "StudioBside/FX/SB-FX-PMA-Main-Sub-ColorRamp-Dissolve";
const pmaDualDisplacedSubColorRampDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs-ColorRamp-Dissolve";
const pmaSubColorRampMaskDissolve = "StudioBside/FX/SB-FX-PMA-Main-Sub-ColorRamp-Mask-Dissolve";
const pmaMainSubMaskDs = "StudioBside/FX/SB-FX-PMA-Main-Sub-MaskDs";
const mainMask = "StudioBside/FX/SB-FX-Main-Mask";
const mainSubMask = "StudioBside/FX/SB-FX-Main-Sub-Mask";
const mainMaskDissolve = "StudioBside/FX/SB-FX-Main-Mask-Dissolve";
export const characterParticleMaskDissolveShader = "StudioBside/FX/SB-FX-Stream-Main-Mask-Dissolve";
export const characterParticlePmaMaskDissolveShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-Mask-Dissolve";
export const characterParticleRampDissolveShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-ColorRamp-Dissolve";
export const characterParticleLegacyRampShader = "NKC/(do not use)NKC_PTC_RAMP_VS";
export const characterParticleMainShader = "StudioBside/FX/SB-FX-Stream-PMA-Main";
export const characterParticleSubDissolveShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-Sub-Dissolve-NFGO";
const characterParticleStraightSubDissolveShader = "StudioBside/FX/SB-FX-Stream-Main-Sub-Dissolve";
const characterParticleSubDissolveNormalShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-Sub-Dissolve";
export const characterParticlePmaDisplacedMaskShader = "StudioBside/FX/SB-FX-Stream-PMA-MainDs-Mask";
export const characterParticlePmaMaskShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-Mask";
const characterParticleDissolveShader = "StudioBside/FX/SB-FX-Stream-PMA-Main-Dissolve";
const characterParticleStraightDissolveShader = "StudioBside/FX/SB-FX-Stream-Main-Dissolve";
export function isCharacterParticleDissolveShader(shader: string | undefined): boolean {
  return shader === characterParticleRampDissolveShader || shader === characterParticleDissolveShader
    || shader === characterParticleSubDissolveNormalShader || shader === characterParticleStraightSubDissolveShader
    || shader === characterParticleStraightDissolveShader
    || shader === characterParticleMaskDissolveShader || shader === characterParticlePmaMaskDissolveShader;
}
export function usesCharacterParticleFullMaskStreams(shader: string, properties: Readonly<Record<string, number | readonly number[]>>): boolean {
  const constantSoftDissolve = shader === characterParticlePmaMaskDissolveShader
    && properties._SoftDissolve === 1 && properties._MaskRef === 1 && properties._DissolveAmount === 0
    && Object.entries(properties).every(([name, value]) => !name.endsWith("_Stream") || value === 0);
  return (shader === characterParticleMaskDissolveShader || shader === characterParticlePmaMaskDissolveShader)
    && (constantSoftDissolve || Number(properties._DissolveAmount_Stream ?? 0) > 2
    || Number(properties._Intensity_Stream ?? 0) > 1
    || ['_MainTexTiling_Stream', '_MainTexOffset_Stream', '_MaskTiling_Stream', '_MaskOffset_Stream']
      .some(name => Number(properties[name] ?? 0) !== 0));
}
export function usesCharacterParticleMaskAtlasStreams(shader: string, properties: Readonly<Record<string, number | readonly number[]>>): boolean {
  return shader === characterParticlePmaMaskShader && properties._UVMask === 1
    && properties._MainTexTiling_Stream === 1 && properties._MainTexOffset_Stream === 2 && properties._BlendFactor_Stream === 5;
}
export function usesCharacterParticleMaskMeshStreams(shader: string, properties: Readonly<Record<string, number | readonly number[]>>): boolean {
  return shader === characterParticlePmaMaskShader && properties._UVMain === 0 && properties._UVMask === 0
    && properties._MainTexOffset_Stream === 1 && properties._BlendFactor_Stream === 6 && properties._Intensity_Stream === 7
    && properties._MaskRef === 1 && properties._MainTexChannel === 0 && properties._MaskChannel === 0
    && ['_MainTexTiling_Stream', '_MainTexAngle_Stream', '_MainTexAmount_Stream', '_MaskTiling_Stream',
      '_MaskOffset_Stream', '_MaskAngle_Stream', '_MaskAmount_Stream', '_MainTexPivot', '_MaskPivot',
      '_MainTexAngle', '_MaskAngle'].every(name => properties[name] === 0);
}
export function usesCharacterParticleFullStreams(shader: string, properties: Readonly<Record<string, number | readonly number[]>>): boolean {
  return (shader === characterParticleStraightSubDissolveShader
      && properties._DissolveAmount_Stream === 1 && properties._DissolveTiling_Stream === 2
      && properties._Intensity_Stream === 6 && properties._SubTexAngle_Stream === 7
      && properties._Subblend === 4 && properties._SubBlendAlpha === 0
      && properties._DissolveEdgeBlend === 1 && properties._DissolveEdgeSize === 0
      && properties._EdgeOnly === 0 && properties._SoftDissolve === 0
      && ['_UVMain', '_UVSub', '_UVDissolve', '_MainTexAngle', '_DissolveAngle', '_MainTexPivot',
        '_SubTexPivot', '_DissolvePivot', '_MainTexTiling_Stream', '_MainTexOffset_Stream',
        '_MainTexAngle_Stream', '_MainTexAmount_Stream', '_SubTexAmount_Stream',
        '_SubTexTiling_Stream', '_SubTexOffset_Stream', '_DissolveAngle_Stream',
        '_DissolveOffset_Stream', '_DissolveEdgeSize_Stream'].every(name => properties[name] === 0))
    || usesCharacterParticleFullMaskStreams(shader, properties)
    || usesCharacterParticleMaskAtlasStreams(shader, properties)
    || (shader === characterParticleDissolveShader && Number(properties._DissolveOffset_Stream ?? 0) === 3
      && Number(properties._DissolveEdgeSize_Stream ?? 0) === 4)
    || (shader === characterParticleRampDissolveShader
      && (Number(properties._RampRange_Stream ?? 0) !== 0 || Number(properties._RampOffset_Stream ?? 0) !== 0
        || (Number(properties._Intensity_Stream) === 2 && Number(properties._BlendFactor_Stream) === 1)));
}
const mainDsMaskDissolve = "StudioBside/FX/SB-FX-MainDs-Mask-Dissolve";
const pmaMainMaskDissolve = "StudioBside/FX/SB-FX-PMA-Main-Mask-Dissolve";
const pmaMainMaskDsDissolve = "StudioBside/FX/SB-FX-PMA-Main-MaskDs-Dissolve";
const pmaMainMaskDs = "StudioBside/FX/SB-FX-PMA-Main-MaskDs";
const pmaMainSubDsMaskDissolve = "StudioBside/FX/SB-FX-PMA-Main-SubDs-Mask-Dissolve";
const pmaMainDsMaskDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-Mask-Dissolve";
const pmaMainDsSubMaskDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-Sub-Mask-Dissolve";
const pmaMainDsSubMaskDsDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-Sub-MaskDs-Dissolve";
const pmaMainDsSubDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-Sub-Dissolve";
const pmaMainDsSubMask = "StudioBside/FX/SB-FX-PMA-MainDs-Sub-Mask";
const straightMainDsSubMask = "StudioBside/FX/SB-FX-MainDs-Sub-Mask";
const pmaMainDsSubDs = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs";
const pmaMainDsSubDsDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs-Dissolve";
const pmaMainDsSubDsMask = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs-Mask";
const pmaMainDsSubDsMaskDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs-Mask-Dissolve";
const pmaMainDsSubDsMaskDs = "StudioBside/FX/SB-FX-PMA-MainDs-SubDs-MaskDs";
const pmaMainDsDissolve = "StudioBside/FX/SB-FX-PMA-MainDs-Dissolve";
const pmaMainSubDissolve = "StudioBside/FX/SB-FX-PMA-Main-Sub-Dissolve";
const pmaMainSubMaskDissolve = "StudioBside/FX/SB-FX-PMA-Main-Sub-Mask-Dissolve";
const mainSubDissolve = "StudioBside/FX/SB-FX-Main-Sub-Dissolve";
const pmaSolidDissolve = "StudioBside/FX/SB-FX-PMA-Dissolve";
const pmaMainDissolve = "StudioBside/FX/SB-FX-PMA-Main-Dissolve";
const mainDissolve = "StudioBside/FX/SB-FX-Main-Dissolve";
const pmaRimDissolve = "StudioBside/FX/SB-FX-PMA-Rim-Dissolve";
const mainDsRimDissolve = "StudioBside/FX/SB-FX-MainDs-Rim-Dissolve";
const rasTransition = "StudioBside/Custom/RasTransition";
const rasConsole = "StudioBside/Custom/RasConsole";
const oceanWaveDissolve = "StudioBside/Custom/OceanWaveDissolve";
const oceanWaveDissolveExt = "StudioBside/Custom/OceanWaveDissolveExt";
export const characterUiParticlePmaShader = "UI/Particles/Premultiply Alpha";
export type CharacterEffectShaderName = "TextMeshPro/Mobile/Distance Field" | "NKC/NKC_FX_SPRITE" | "NKC/NKC_PTC_PMA" | typeof characterUiParticlePmaShader | "Sprites/Default" | typeof colorRampDissolve
  | typeof colorRamp | typeof colorRampMask | typeof straightMain | typeof pmaMain | typeof pmaMainDs | typeof pmaMainDsSub | typeof pmaMainMask
  | typeof mainMaskDissolve | typeof pmaMainMaskDissolve
  | typeof pmaMainMaskDsDissolve | typeof pmaMainMaskDs | typeof pmaMainSubDsMaskDissolve
  | typeof mainDsMask | typeof mainDsMaskDissolve | typeof pmaMainDsMaskDissolve | typeof pmaMainDsSubMaskDissolve | typeof pmaMainDsDissolve | typeof pmaMainSubDissolve
  | typeof pmaMainDsSubDissolve | typeof pmaMainDsSubMask | typeof straightMainDsSubMask | typeof pmaMainDsSubDs | typeof pmaMainDsSubDsDissolve | typeof pmaMainDsSubDsMask
  | typeof pmaMainDsSubDsMaskDissolve | typeof pmaMainDsSubDsMaskDs | typeof pmaMainDsSubMaskDsDissolve
  | typeof pmaSolidDissolve | typeof pmaMainDissolve | typeof mainDissolve | typeof mainSubDissolve | typeof pmaMainSubMaskDissolve | typeof mainMask | typeof mainSubMask | typeof radialColorRampMask
  | typeof displacedSubColorRampMask | typeof subColorRampMask | typeof pmaSubColorRampMask | typeof pmaDisplacedColorRampMask
  | typeof pmaDisplacedSubColorRampMask
  | typeof pmaDisplacedColorRampMaskDissolve | typeof straightDisplacedColorRampMaskDissolve
  | typeof straightColorRamp | typeof straightColorRampDissolve | typeof pmaColorRampDissolve | typeof pmaMainDsMask | typeof pmaMainDsMaskDs | typeof pmaMainSub
  | typeof pmaMainSubMask | typeof pmaSubColorRampDissolve | typeof pmaDualDisplacedSubColorRampDissolve
  | typeof pmaSubColorRampMaskDissolve | typeof pmaMainSubMaskDs | typeof characterParticleMaskDissolveShader | typeof characterParticlePmaMaskDissolveShader
  | typeof pmaRimDissolve | typeof mainDsRimDissolve | typeof rasTransition | typeof rasConsole | typeof oceanWaveDissolve | typeof oceanWaveDissolveExt
  | typeof characterParticleRampDissolveShader | typeof characterParticleDissolveShader | typeof characterParticleLegacyRampShader
  | typeof characterParticleMainShader | typeof characterParticleSubDissolveShader | typeof characterParticleSubDissolveNormalShader | typeof characterParticleStraightSubDissolveShader | typeof characterParticleStraightDissolveShader | typeof characterParticlePmaMaskShader | typeof characterParticlePmaDisplacedMaskShader;
export type EffectShaderVec2 = readonly [number, number];
export type EffectShaderVec4 = readonly [number, number, number, number];

export interface CharacterEffectShader {
  readonly shaderName: CharacterEffectShaderName;
  readonly vert: string;
  readonly frag: string;
  readonly requiredUniforms: Readonly<Record<string, "float" | "vec2" | "vec3" | "vec4" | "mat4" | "sampler2D">>;
  readonly attributes: Readonly<Record<string, number>>;
  readonly sourcePrograms: readonly string[];
  readonly renderState: {
    readonly sourceBlendProperty: "_Src";
    readonly destinationBlendProperty: "_Dst";
    readonly defaultSourceBlend: number;
    readonly defaultDestinationBlend: number;
    readonly blendOperation: "add";
    readonly separateAlphaBlend: false;
    readonly depthTest: "less-equal";
    readonly depthWrite: false;
    readonly cull: "none";
  };
}

/** Values must come from the actual source global/material state, not viewer opacity guesses. */
export interface CharacterEffectOpacityUniforms {
  readonly _BypassFGO: number;
  readonly _FxGlobalTransparency: number;
  readonly _FxGlobalTransparencyEnemy: number;
  readonly _IsMine: number;
}

export interface CharacterEffectParticleUniforms extends CharacterEffectOpacityUniforms {
  readonly _BypassStream: number;
  readonly _PMA: number;
}

const opacityUniforms = {
  _BypassFGO: "float",
  _FxGlobalTransparency: "float",
  _FxGlobalTransparencyEnemy: "float",
  _IsMine: "float",
} as const;

const opacityGlsl = `
uniform float _BypassFGO;
uniform float _FxGlobalTransparency;
uniform float _FxGlobalTransparencyEnemy;
uniform float _IsMine;
float sourceGlobalOpacity() {
  float transparency = _FxGlobalTransparencyEnemy
    + _IsMine * (_FxGlobalTransparency - _FxGlobalTransparencyEnemy);
  float opacity = 1.0 - transparency;
  return opacity + _BypassFGO * (1.0 - opacity);
}
`;

const selectChannelGlsl = `
vec4 selectChannel(vec4 color, float channel) {
  if (channel >= 4.0) return vec4(color.a);
  if (channel >= 3.0) return vec4(color.b);
  if (channel >= 2.0) return vec4(color.g);
  if (channel >= 1.0) return vec4(color.r);
  return color;
}
`;

// Position matrices are supplied by the renderer in its GL clip convention. Source local
// vertex coordinates, stream color, texture sampling/orientation and material blending must
// retain their original meaning. Do not premultiply aColor or apply RendererColor again.
const vertexHeader = `
precision highp float;
attribute vec3 aPosition;
attribute vec4 aColor;
attribute vec2 aUv0;
uniform mat4 uObjectToWorld;
uniform mat4 uViewProjection;
varying vec4 vSourceColor;
varying vec2 vUv0;
`;

const spriteVertex = `${vertexHeader}
uniform vec2 _Flip;
uniform vec4 _Color;
void main() {
  vec3 position = vec3(aPosition.xy * _Flip, aPosition.z);
  gl_Position = uViewProjection * (uObjectToWorld * vec4(position, 1.0));
  vSourceColor = aColor * vec4(_Color.rgb * _Color.a, _Color.a);
  vUv0 = aUv0;
}
`;

function spriteFragment(externalAlpha: boolean): string {
  return `
precision highp float;
uniform sampler2D _MainTex;
${externalAlpha ? "uniform sampler2D _AlphaTex;\nuniform float _EnableExternalAlpha;" : ""}
varying vec4 vSourceColor;
varying vec2 vUv0;
${opacityGlsl}
void main() {
  vec4 sampled = texture2D(_MainTex, vUv0);
  ${externalAlpha ? "sampled.a += _EnableExternalAlpha * (texture2D(_AlphaTex, vUv0).r - sampled.a);" : ""}
  vec4 color = 2.0 * sampled * vSourceColor;
  color.a = clamp(color.a, 0.0, 1.0);
  gl_FragColor = sourceGlobalOpacity() * color;
}
`;
}

const particleVertex = `${vertexHeader}
attribute vec2 aUv1;
uniform vec4 _MainTex_ST;
varying vec2 vStream;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vStream = aUv1;
}
`;

const particleFragment = `
precision highp float;
uniform sampler2D _MainTex;
uniform float _BypassStream;
uniform float _PMA;
varying vec4 vSourceColor;
varying vec2 vUv0;
varying vec2 vStream;
${opacityGlsl}
void main() {
  vec2 stream = vStream + _BypassStream * (vec2(1.0) - vStream);
  vec4 color;
  color.rgb = vSourceColor.rgb + _PMA
    * (stream.x * vSourceColor.rgb * vSourceColor.a - vSourceColor.rgb);
  color.a = vSourceColor.a + _PMA
    * (stream.y * stream.x * vSourceColor.a - vSourceColor.a);
  gl_FragColor = texture2D(_MainTex, vUv0) * color * sourceGlobalOpacity();
}
`;

const commonUniforms = {
  uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", ...opacityUniforms,
} as const;
const commonState = {
  sourceBlendProperty: "_Src", destinationBlendProperty: "_Dst", blendOperation: "add",
  separateAlphaBlend: false, depthTest: "less-equal", depthWrite: false, cull: "none",
} as const;

/**
 * Exact checked DXBC variants from source-audit-20260912T124817463780Z/shader-programs.
 * SPRITE vertex blobs 2/3 are identical; fragments 8/9 select external-alpha off/on.
 * Original common/shaders.asset D3D11 parameter entry 7 (offset 5220, length 204)
 * names UnityPerDrawSprite._EnableExternalAlpha at byte 24 = cb1[1].z, and
 * _AlphaTex at texture/sampler index 1. This metadata entry is not shader bytecode.
 * PTC_PMA vertex/fragment blobs 1/3 have no keywords. PixelSnap/stereo/other shaders
 * are deliberately unsupported until their source programs are translated and checked.
 * Texture defaults: source _MainTex and sprite _AlphaTex properties both specify white.
 */
export function getCharacterSpineEffectShader(
  shaderName: string,
  keywords: readonly string[] = [],
  subUvMode = 0,
  mainDisplacementUvMode = 0,
  mainUvMode = 0,
  fullParticleStreams = false,
  mainDisplacementActive = false,
  constantParticleTrailMask = false,
  particleMaskMeshStreams = false,
): CharacterEffectShader {
  if (shaderName === 'TextMeshPro/Mobile/Distance Field') {
    if (keywords.length !== 1 || keywords[0] !== 'OUTLINE_ON') throw new Error('Unsupported original world TMP shader keyword');
    return characterEffectTextShader();
  }
  if (shaderName === characterParticlePmaDisplacedMaskShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
attribute vec4 aParticleCustom;
uniform vec4 _MainTex_ST, _MainDs_ST, _Mask_ST;
uniform float _MainTexTiling_Stream, _MainTexOffset_Stream, _Intensity_Stream, _BlendFactor_Stream, _Intensity, _BlendFactor;
uniform float _MainTexAngle, _MainDsAngle, _MaskAngle;
varying vec2 vDisplacementUv, vMaskUv;
varying vec2 vIntensityBlend;
vec2 rotateUv(vec2 uv, float degreesValue) {
  float angle = radians(degreesValue);
  float c = cos(angle), s = sin(angle);
  return mat2(c, -s, s, c) * (uv - 0.5) + 0.5;
}
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vec2 mainTiling = _MainTexTiling_Stream == 1.0 ? aUv1 : _MainTex_ST.xy;
  vec2 mainOffset = _MainTexOffset_Stream == 2.0 ? aParticleData.xy : _MainTex_ST.zw;
  vUv0 = rotateUv(aUv0, _MainTexAngle) * mainTiling + mainOffset;
  vDisplacementUv = rotateUv(aUv0, _MainDsAngle) * _MainDs_ST.xy + _MainDs_ST.zw;
  vMaskUv = rotateUv(aParticleCustom.xy, _MaskAngle) * _Mask_ST.xy + _Mask_ST.zw;
  float intensity = _Intensity_Stream == 1.0 ? aUv1.x : _Intensity;
  if (_Intensity_Stream == 5.0) intensity = aParticleData.z;
  float blendFactor = _BlendFactor_Stream == 2.0 ? aUv1.y : _BlendFactor;
  vIntensityBlend = vec2(intensity, blendFactor);
}
`,
    frag: `precision highp float;
uniform sampler2D _MainTex, _MainDs, _Mask;
uniform vec4 _MainTexColor, _TintColor;
uniform float _MainTexAmount, _MainTexChannel, _MaskAmount;
uniform float _MainDsAmount, _MainDsU, _MainDsV;
varying vec2 vUv0, vDisplacementUv, vMaskUv;
varying vec4 vSourceColor;
varying vec2 vIntensityBlend;
${opacityGlsl}
${selectChannelGlsl}
void main() {
  float displacement = texture2D(_MainDs, vDisplacementUv).r;
  float shift = clamp(displacement * _MainDsAmount, 0.0, 1.0);
  vec4 texel = selectChannel(texture2D(_MainTex, vUv0 - shift * vec2(_MainDsU, _MainDsV)), _MainTexChannel);
  float attenuation = mix(1.0, texture2D(_Mask, vMaskUv).r, _MaskAmount);
  float gain = vIntensityBlend.x * _TintColor.a * vSourceColor.a;
  vec4 tint = vec4(_TintColor.rgb * vSourceColor.rgb, vIntensityBlend.y);
  gl_FragColor = mix(vec4(1.0), texel * _MainTexColor, _MainTexAmount) * tint * (attenuation * gain * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...commonUniforms, _MainTex_ST: "vec4", _Mask_ST: "vec4", _MainDs_ST: "vec4",
      _MainTexTiling_Stream: "float", _MainTexOffset_Stream: "float", _Intensity_Stream: "float", _BlendFactor_Stream: "float", _Intensity: "float",
      _MainTexAngle: "float", _MainDsAngle: "float", _MaskAngle: "float", _MainDs: "sampler2D", _Mask: "sampler2D",
      _MainTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float", _MainTexChannel: "float",
      _MaskAmount: "float", _MainDsAmount: "float", _MainDsU: "float", _MainDsV: "float", _BlendFactor: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3, aParticleCustom: 4 },
    sourcePrograms: ["aa2271322055b0560c08c83ac264ac6f2e4ac5e70af33b4c0d38ced303ee0e3f",
      "67e14e06f954b0be2f3e0cd23a58b3ac1055993e0a1ad8ecceeb845980c9b72e"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  // Straight-alpha stream pass with the source's hard dissolve and overlay Sub mode.
  if (shaderName === characterParticleStraightSubDissolveShader && !keywords.length && fullParticleStreams) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec4 aParticleCustom;
uniform vec4 _MainTex_ST, _SubTex_ST, _Dissolve_ST;
varying vec2 vSubUv, vDissolveUv, vDissolveIntensity;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  float roll = radians(aParticleCustom.w);
  vec2 rotatedSubUv = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * (aUv0 - 0.5) + 0.5;
  vSubUv = rotatedSubUv * _SubTex_ST.xy + _SubTex_ST.zw;
  vDissolveUv = aUv0 * aParticleCustom.xy + _Dissolve_ST.zw;
  vDissolveIntensity = vec2(aUv1.x, aParticleCustom.z);
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _SubTex, _Dissolve;
uniform vec4 _MainTexColor, _SubTexColor, _TintColor;
uniform float _MainTexAmount, _SubTexAmount, _MainTexChannel, _SubTexChannel, _DissolveChannel;
varying vec2 vUv0, vSubUv, vDissolveUv, vDissolveIntensity;
varying vec4 vSourceColor;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec4 mainLayer = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec4 subLayer = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  vec3 subRgb = subLayer.rgb * subLayer.a;
  vec3 overlay = mix(2.0 * mainLayer.rgb * subRgb,
    vec3(1.0) - 2.0 * (1.0 - mainLayer.rgb) * (1.0 - subRgb), step(vec3(0.5), mainLayer.rgb));
  vec3 color = mix(mainLayer.rgb, overlay, _SubTexAmount);
  float threshold = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, vec3(0.30, 0.59, 0.11));
  float coverage = step(clamp(vDissolveIntensity.x, 0.0, 1.0), threshold);
  gl_FragColor = vec4(color, mainLayer.a * coverage) * vDissolveIntensity.y * _TintColor * vSourceColor * sourceGlobalOpacity();
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D",
      _SubTex: "sampler2D", _Dissolve: "sampler2D", _MainTex_ST: "vec4", _SubTex_ST: "vec4", _Dissolve_ST: "vec4",
      _MainTexColor: "vec4", _SubTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float", _SubTexAmount: "float",
      _MainTexChannel: "float", _SubTexChannel: "float", _DissolveChannel: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleCustom: 4 },
    sourcePrograms: ["d396eb54eaea0f9bb23b3a40463e1dfe8618c2c174e1eb537cecf20cc284b41a",
      "93d510eabd47c150d138086dd2346c8e77d38778c02ba50be2554331f21ee1f6"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 10 },
  };
  // Source ICE: C1.xy supplies gain/blend, C1.zw supplies the sub UV offset,
  // and dissolve selector 5 reads C2.x. Sources with disabled C2 bind zero.
  const subDissolveNormal = shaderName === characterParticleSubDissolveNormalShader;
  if ((subDissolveNormal || shaderName === characterParticleSubDissolveShader) && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
uniform vec4 _MainTex_ST, _SubTex_ST, _Dissolve_ST;
varying vec2 vSubUv, vIntensityBlend, vDissolveUv;
varying float vDissolveAmount;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vSubUv = aUv0 * _SubTex_ST.xy + aParticleData.xy;
  vIntensityBlend = aUv1;
  vDissolveUv = aUv0 * _Dissolve_ST.xy + _Dissolve_ST.zw;
  vDissolveAmount = aParticleData.z;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _SubTex, _Dissolve;
uniform vec4 _MainTexColor, _SubTexColor, _TintColor;
uniform float _MainTexAmount, _SubTexAmount, _MainTexChannel, _SubTexChannel;
uniform float _DissolveChannel;
varying vec2 vUv0, vSubUv, vIntensityBlend, vDissolveUv;
varying float vDissolveAmount;
varying vec4 vSourceColor;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec4 mainColor = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec4 subLayer = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  vec3 color = ${subDissolveNormal
    ? "mix(mainColor.rgb, subLayer.rgb * subLayer.a, step(clamp(mainColor.a - subLayer.a, 0.0, 1.0), subLayer.a))"
    : "1.0 - (1.0 - mainColor.rgb) * (1.0 - subLayer.rgb * subLayer.a)"};
  mainColor = mix(mainColor, vec4(color, clamp(mainColor.a + subLayer.a, 0.0, 1.0)), _SubTexAmount);
  float threshold = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, vec3(0.30, 0.59, 0.11));
  float dissolve = step(clamp(vDissolveAmount, 0.0, 1.0), threshold);
  float gain = _TintColor.a * vIntensityBlend.x * vSourceColor.a * mainColor.a * dissolve * sourceGlobalOpacity();
  gl_FragColor = vec4(mainColor.rgb * _TintColor.rgb * vSourceColor.rgb, vIntensityBlend.y) * gain;
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", _SubTex: "sampler2D", _Dissolve: "sampler2D", _Dissolve_ST: "vec4", _DissolveChannel: "float",
      _MainTex_ST: "vec4", _SubTex_ST: "vec4", _MainTexColor: "vec4", _SubTexColor: "vec4", _TintColor: "vec4",
      _MainTexAmount: "float", _SubTexAmount: "float", _MainTexChannel: "float", _SubTexChannel: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3 },
    sourcePrograms: ["fc988ef67aee7e2983930a73b1b1bdae1039190c942f8cdb042375aa888eb897",
      "a2f67ed79cefafebb98a2bc0c6b7496bcd22e6376fc9ae3ded1b21398d56eae3"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === characterParticlePmaMaskShader && !keywords.length && constantParticleTrailMask) return {
    shaderName,
    vert: `${vertexHeader}
uniform vec4 _MainTex_ST, _Mask_ST;
uniform float _MaskAngle;
varying vec2 vMaskUv;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  float angle = radians(_MaskAngle);
  float c = cos(angle), s = sin(angle);
  vec2 maskUv = mat2(c, -s, s, c) * (aUv0 - 0.5) + 0.5;
  vMaskUv = maskUv * _Mask_ST.xy + _Mask_ST.zw;
}
`,
    frag: `precision highp float;
uniform sampler2D _MainTex, _Mask;
uniform vec4 _MainTexColor, _TintColor;
uniform float _MainTexAmount, _MaskAmount, _Intensity, _BlendFactor;
varying vec2 vUv0, vMaskUv;
varying vec4 vSourceColor;
${opacityGlsl}
void main() {
  vec4 color = mix(vec4(1.0), texture2D(_MainTex, vUv0) * _MainTexColor, _MainTexAmount);
  color *= mix(1.0, texture2D(_Mask, vMaskUv).r, _MaskAmount);
  vec4 tint = _TintColor * vSourceColor;
  gl_FragColor = color * vec4(tint.rgb, _BlendFactor) * (tint.a * _Intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", _Mask: "sampler2D",
      _MainTex_ST: "vec4", _Mask_ST: "vec4", _MainTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float", _MaskAmount: "float",
      _MaskAngle: "float", _Intensity: "float", _BlendFactor: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2 },
    sourcePrograms: ["c493627ebe75f0eaf4d10df2381bc27ae8b6f7f5acca17d666a550e620e8394f",
      "b88e5396bdecebec8a9eac9260d6f0c621e26e9d14ece7ddbc18ed6a90df995f"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === characterParticlePmaMaskShader && !keywords.length && particleMaskMeshStreams) {
    const base = getCharacterSpineEffectShader(shaderName);
    return {
      ...base,
      vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec4 aParticleCustom;
uniform vec4 _MainTex_ST, _Mask_ST;
varying vec2 vMaskUv, vCustom;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  // D3D11 selectors 1, 6, and 7 read Custom1.xy, Custom2.y, and Custom2.z.
  vUv0 = aUv0 * _MainTex_ST.xy + aUv1;
  vMaskUv = aUv0 * _Mask_ST.xy + _Mask_ST.zw;
  vCustom = aParticleCustom.wz;
}
`,
      attributes: { ...base.attributes, aParticleCustom: 4 },
    };
  }
  if (shaderName === characterParticlePmaMaskShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
uniform vec4 _Mask_ST;
${fullParticleStreams ? `attribute vec3 aParticleData;
attribute vec4 aParticleCustom;
uniform float _MainTexAngle, _Intensity;
` : "uniform vec4 _MainTex_ST;"}
varying vec2 vMaskUv, vCustom;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  ${fullParticleStreams ? `
  // Source TEXCOORD0/1 hold atlas/mesh UV. Custom1 holds tiling and offset; Custom2.x holds blend.
  float angle = radians(_MainTexAngle);
  float c = cos(angle), s = sin(angle);
  vUv0 = (mat2(c, -s, s, c) * (aUv0 - 0.5) + 0.5) * aUv1 + aParticleData.xy;
  vMaskUv = aParticleCustom.xy * _Mask_ST.xy + _Mask_ST.zw;
  vCustom = vec2(_Intensity, aParticleData.z);
  ` : `
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vMaskUv = aUv0 * _Mask_ST.xy + _Mask_ST.zw;
  vCustom = aUv1;
  `}
}
`,
    frag: `precision highp float;
uniform sampler2D _MainTex, _Mask;
uniform vec4 _MainTexColor, _TintColor;
uniform float _MainTexAmount, _MaskAmount;
varying vec2 vUv0, vMaskUv, vCustom;
varying vec4 vSourceColor;
${opacityGlsl}
void main() {
  vec4 color = mix(vec4(1.0), texture2D(_MainTex, vUv0) * _MainTexColor, _MainTexAmount);
  // Source MaskRef1 selects the sampled red channel as a scalar mask.
  color *= mix(1.0, texture2D(_Mask, vMaskUv).r, _MaskAmount);
  vec4 tint = _TintColor * vSourceColor;
  gl_FragColor = color * vec4(tint.rgb, vCustom.y) * (tint.a * vCustom.x * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", _Mask: "sampler2D",
      ...(fullParticleStreams ? { _MainTexAngle: "float", _Intensity: "float" } as const : { _MainTex_ST: "vec4" } as const), _Mask_ST: "vec4", _MainTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float", _MaskAmount: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, ...(fullParticleStreams ? { aParticleData: 3, aParticleCustom: 4 } : {}) },
    sourcePrograms: ["c493627ebe75f0eaf4d10df2381bc27ae8b6f7f5acca17d666a550e620e8394f",
      "b88e5396bdecebec8a9eac9260d6f0c621e26e9d14ece7ddbc18ed6a90df995f"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === characterParticleMainShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
uniform vec4 _MainTex_ST;
varying vec2 vCustom1;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vCustom1 = aUv1;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex;
uniform vec4 _MainTexColor, _TintColor;
uniform float _MainTexAmount, _MainTexChannel, _BlendFactor, _BlendFactor_Stream, _Intensity, _Intensity_Stream;
varying vec2 vUv0;
varying vec4 vSourceColor;
varying vec2 vCustom1;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec4 image = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec4 tint = _TintColor * vSourceColor;
  float intensity = mix(_Intensity, vCustom1.x, step(1.0, _Intensity_Stream));
  intensity = mix(intensity, vCustom1.y, step(2.0, _Intensity_Stream));
  float blendFactor = mix(_BlendFactor, vCustom1.y, step(2.0, _BlendFactor_Stream));
  gl_FragColor = image * vec4(tint.rgb, blendFactor) * (tint.a * intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D",
      _MainTex_ST: "vec4", _MainTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float",
      _MainTexChannel: "float", _BlendFactor: "float", _BlendFactor_Stream: "float", _Intensity: "float", _Intensity_Stream: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2 },
    sourcePrograms: ["bd1da30122aca1a2c229e93ce4107c19f0a51ec2448182fb97b28f006fc8c337",
      "263c409c40cb9eabea2c0daabddf175740a3f06af0e2a3c1805f225721b90bbd"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === characterParticleLegacyRampShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
uniform vec4 _MainTex_ST;
varying vec4 vRamp;
varying float vIntensity;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vRamp = vec4(aUv1, aParticleData.xy);
  vIntensity = aParticleData.z;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _RampTex;
varying vec4 vSourceColor;
varying vec2 vUv0;
varying vec4 vRamp;
varying float vIntensity;
void main() {
  vec4 image = texture2D(_MainTex, vUv0);
  vec3 graded = min(max(image.rgb, vec3(vRamp.z)), vec3(vRamp.w));
  vec2 rampUv = vec2(dot(graded, vec3(0.3, 0.59, 0.11)) / clamp(vRamp.x, 0.0, 10.0), 1.0 - vRamp.y);
  vec3 ramp = texture2D(_RampTex, rampUv).rgb;
  gl_FragColor = clamp(vSourceColor * vIntensity * vec4(graded * ramp, image.a), 0.0, 1.0);
}
`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", _RampTex: "sampler2D", _MainTex_ST: "vec4" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3 },
    sourcePrograms: ["4f9410d7b0f623bb4b1d340fc8f021790ad700927a83f8a2dd622c3eb3af9903",
      "63e4e89155986ea769925ffd0541af94ca0701bf55e5cb39d5cee5af19bdc715"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 1 },
  };
  // The exported variant takes main tiling and offset from Custom1.xy/zw and hard dissolve from Custom2.x.
  if (shaderName === characterParticleStraightDissolveShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
uniform vec4 _Dissolve_ST;
uniform float _DissolveAngle;
varying vec2 vDissolveUv;
varying float vDissolveAmount;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * aUv1 + aParticleData.xy;
  float c = cos(radians(_DissolveAngle)), s = sin(radians(_DissolveAngle));
  vec2 rotatedUv = mat2(c, -s, s, c) * (aUv0 - 0.5) + 0.5;
  vDissolveUv = rotatedUv * _Dissolve_ST.xy + _Dissolve_ST.zw;
  vDissolveAmount = aParticleData.z;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _Dissolve;
uniform vec4 _MainTexColor, _TintColor;
uniform float _MainTexAmount, _MainTexChannel, _DissolveChannel, _Intensity;
varying vec2 vUv0, vDissolveUv;
varying vec4 vSourceColor;
varying float vDissolveAmount;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec4 image = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec3 dissolve = selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb;
  image.a *= step(clamp(vDissolveAmount, 0.0, 1.0), dot(dissolve, vec3(0.3, 0.59, 0.11)));
  gl_FragColor = image * _TintColor * vSourceColor * (_Intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...commonUniforms, _Dissolve: "sampler2D", _Dissolve_ST: "vec4",
      _MainTexColor: "vec4", _TintColor: "vec4", _MainTexAmount: "float", _MainTexChannel: "float",
      _DissolveChannel: "float", _DissolveAngle: "float", _Intensity: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3 },
    sourcePrograms: ["747afb40c73ba153d3c0cced21f17e3c6b87892a1f5b4696e89d2fc926a74677",
      "ae3ad5d02eb1253b4c6ab6ed900539a8774c552071a16e835cc509a01886c3dc"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 1 },
  };
  if (shaderName === characterParticleDissolveShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
${fullParticleStreams ? "attribute vec4 aParticleCustom;\nuniform float _UVDissolve, _DissolveOffset_Stream;\nvarying vec4 vCustom1;" : ""}
uniform vec4 _MainTex_ST, _Dissolve_ST;
uniform float _MainTexAngle, _DissolveAngle;
varying vec2 vDissolveUv;
varying vec3 vStream;
vec2 rotateUv(vec2 uv, float angle) {
  float c = cos(radians(angle)), s = sin(radians(angle));
  return mat2(c, -s, s, c) * (uv - 0.5) + 0.5;
}
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = rotateUv(aUv0, _MainTexAngle) * _MainTex_ST.xy + _MainTex_ST.zw;
  ${fullParticleStreams ? `
  vCustom1 = vec4(aUv1, aParticleCustom.xy);
  // This original billboard layout omits NORMAL. World UV therefore uses XZ.
  vec2 dissolveUv = _UVDissolve == 3.0 ? (uObjectToWorld * vec4(aPosition, 1.0)).xz : aParticleData.xy;
  vec2 dissolveOffset = _DissolveOffset_Stream == 3.0 ? aParticleCustom.zw : _Dissolve_ST.zw;
  vDissolveUv = rotateUv(dissolveUv, _DissolveAngle) * _Dissolve_ST.xy + dissolveOffset;
  ` : "vDissolveUv = rotateUv(aParticleData.xy, _DissolveAngle) * _Dissolve_ST.xy + _Dissolve_ST.zw;"}
  vStream = vec3(aUv1, aParticleData.z);
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _Dissolve;
uniform vec4 _MainTexColor, _TintColor, _DissolveEdgeColor;
uniform float _MainTexAmount, _MainTexChannel, _DissolveChannel;
uniform float _Intensity, _Intensity_Stream, _BlendFactor, _BlendFactor_Stream;
uniform float _DissolveAmount, _DissolveAmount_Stream, _DissolveEdgeSize;
${fullParticleStreams ? "uniform float _DissolveEdgeSize_Stream, _DissolveEdgeBlend;\nvarying vec4 vCustom1;" : ""}
varying vec2 vUv0, vDissolveUv;
varying vec3 vStream;
varying vec4 vSourceColor;
${selectChannelGlsl}
${opacityGlsl}
float sourceCustomValue(float fallback, float channel) {
  float value = fallback;
  if (channel >= 1.0) value = ${fullParticleStreams ? "vCustom1.x" : "vStream.x"};
  if (channel >= 2.0) value = ${fullParticleStreams ? "vCustom1.y" : "vStream.y"};
  if (channel >= 3.0) value = ${fullParticleStreams ? "vCustom1.z" : "vStream.z"};
  ${fullParticleStreams ? "if (channel >= 4.0) value = vCustom1.w;" : ""}
  return value;
}
void main() {
  vec4 image = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec3 mask = selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb;
  float threshold = dot(mask, vec3(0.3, 0.59, 0.11));
  float amount = clamp(sourceCustomValue(_DissolveAmount, _DissolveAmount_Stream), 0.0, 1.0);
  float fade = step(amount, threshold);
  float edgeSize = ${fullParticleStreams ? "sourceCustomValue(_DissolveEdgeSize, _DissolveEdgeSize_Stream)" : "_DissolveEdgeSize"};
  float edge = fade - step(amount + step(0.001, amount) * edgeSize, threshold);
  vec3 color = mix(image.rgb, image.a * _DissolveEdgeColor.rgb, edge);
  ${fullParticleStreams ? "if (_DissolveEdgeBlend == 1.0) color = image.rgb + image.a * _DissolveEdgeColor.rgb * edge;" : ""}
  float coverage = fade * image.a;
  float intensity = sourceCustomValue(_Intensity, _Intensity_Stream);
  float blend = sourceCustomValue(_BlendFactor, _BlendFactor_Stream);
  vec4 tint = _TintColor * vSourceColor;
  gl_FragColor = vec4(color * tint.rgb, blend) * (coverage * tint.a * intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...commonUniforms, _Dissolve: "sampler2D", _MainTex_ST: "vec4", _Dissolve_ST: "vec4",
      _MainTexAngle: "float", _DissolveAngle: "float", _Intensity: "float", _BlendFactor: "float",
      _Intensity_Stream: "float", _BlendFactor_Stream: "float",
      _DissolveAmount: "float", _DissolveAmount_Stream: "float", _DissolveEdgeSize: "float", _DissolveEdgeColor: "vec4",
      ...(fullParticleStreams ? { _UVDissolve: "float", _DissolveOffset_Stream: "float", _DissolveEdgeSize_Stream: "float", _DissolveEdgeBlend: "float" } as const : {}) },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3, ...(fullParticleStreams ? { aParticleCustom: 4 } : {}) },
    sourcePrograms: ["6e735bb41184a965a9c498a824b6e9883595602d04e27096d5008c9880a59d57",
      "b78a8fc0ea170e37f20ec16d14213db3dc7f86363d9aff0f130075b9ab00d459"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === characterParticleRampDissolveShader && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec2 aUv1;
attribute vec3 aParticleData;
${fullParticleStreams ? "attribute vec4 aParticleCustom;\nvarying vec4 vCustom1;\nvarying float vCustom2X;" : ""}
uniform vec4 _MainTex_ST, _Dissolve_ST;
varying vec2 vDissolveUv, vIntensityBlend;
varying float vAge;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vDissolveUv = aParticleData.xy * _Dissolve_ST.xy + _Dissolve_ST.zw;
  vAge = aParticleData.z;
  vIntensityBlend = aUv1;
  ${fullParticleStreams ? "vCustom1 = vec4(aUv1, aParticleCustom.xy); vCustom2X = aParticleCustom.z;" : ""}
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _RampTex, _Dissolve;
uniform vec4 _MainTexColor, _TintColor, _DissolveEdgeColor;
uniform float _MainTexAmount, _MainTexChannel, _InputBlack, _InputWhite;
uniform float _RampRange, _RampOffset, _ReGrading, _ColorRampAmount, _DissolveChannel, _DissolveEdgeSize;
varying vec2 vUv0, vDissolveUv, vIntensityBlend;
varying vec4 vSourceColor;
varying float vAge;
${fullParticleStreams ? `
uniform float _Intensity, _BlendFactor, _DissolveAmount;
uniform float _Intensity_Stream, _BlendFactor_Stream, _DissolveAmount_Stream, _RampRange_Stream, _RampOffset_Stream;
varying vec4 vCustom1;
varying float vCustom2X;
// Original CustomData selection: Custom1.xyzw are 1..4, Custom2.x is 5 and AgePercent is 9.
float sourceRampStream(float materialValue, float channel) {
  if (channel == 1.0) return vCustom1.x;
  if (channel == 2.0) return vCustom1.y;
  if (channel == 3.0) return vCustom1.z;
  if (channel == 4.0) return vCustom1.w;
  if (channel == 5.0) return vCustom2X;
  if (channel == 9.0) return vAge;
  return materialValue;
}` : ""}
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec3 luminance = vec3(0.3, 0.59, 0.11);
  vec4 mainColor = mix(vec4(1.0), selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel) * _MainTexColor, _MainTexAmount);
  vec3 graded = min(max(mainColor.rgb, vec3(_InputBlack)), vec3(_InputWhite));
  vec3 ramp = texture2D(_RampTex, vec2(dot(graded, luminance) / clamp(${fullParticleStreams ? "sourceRampStream(_RampRange, _RampRange_Stream)" : "_RampRange"}, 0.01, 5.0), 1.0 - ${fullParticleStreams ? "sourceRampStream(_RampOffset, _RampOffset_Stream)" : "_RampOffset"})).rgb;
  vec3 color = mix(graded, mix(graded * ramp, ramp, _ReGrading), _ColorRampAmount);
  float threshold = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, luminance);
  float age = clamp(${fullParticleStreams ? "sourceRampStream(_DissolveAmount, _DissolveAmount_Stream)" : "vAge"}, 0.0, 1.0);
  float fade = step(age, threshold);
  float edge = fade - step(age + step(0.001, age) * _DissolveEdgeSize, threshold);
  color += _DissolveEdgeColor.rgb * mainColor.a * edge;
  vec4 tint = _TintColor * vSourceColor;
  float gain = mainColor.a * fade * tint.a * ${fullParticleStreams ? "sourceRampStream(_Intensity, _Intensity_Stream)" : "vIntensityBlend.x"} * sourceGlobalOpacity();
  gl_FragColor = vec4(color * tint.rgb, ${fullParticleStreams ? "sourceRampStream(_BlendFactor, _BlendFactor_Stream)" : "vIntensityBlend.y"}) * gain;
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D",
      _RampTex: "sampler2D", _Dissolve: "sampler2D", _MainTex_ST: "vec4", _Dissolve_ST: "vec4" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2, aParticleData: 3, ...(fullParticleStreams ? { aParticleCustom: 4 } : {}) },
    sourcePrograms: ["80a81e9eb66921d45b79b73262f0d39322fdbe13e9b748b9793cca0179279dcb",
      "634c5f243c13fa2dafa57dae05b8eaf4ad2329bcb5e0a977626826b907f2bf19"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === mainDsRimDissolve && !keywords.length && mainUvMode === 0 && mainDisplacementUvMode === 0) return {
    shaderName,
    vert: `${vertexHeader}
uniform vec4 _MainTex_ST, _MainDs_ST, _Dissolve_ST;
varying vec2 vMainDsUv, vDissolveUv;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _MainTex_ST.xy + _MainTex_ST.zw;
  vMainDsUv = aUv0 * _MainDs_ST.xy + _MainDs_ST.zw;
  vDissolveUv = aUv0 * _Dissolve_ST.xy + _Dissolve_ST.zw;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _MainDs, _Dissolve;
uniform vec4 _TintColor, _MainTexColor, _RimColor;
uniform float _Intensity, _MainTexAmount, _MainTexChannel, _MainDsAmount, _MainDsChannel, _MainDsU, _MainDsV;
uniform float _DissolveAmount, _DissolveChannel, _RimIntensity, _RimAmount;
varying vec2 vUv0, vMainDsUv, vDissolveUv;
varying vec4 vSourceColor;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  float displacement = clamp(selectChannel(texture2D(_MainDs, vMainDsUv), _MainDsChannel).r, 0.0, 1.0) * _MainDsAmount;
  vec4 sampled = selectChannel(texture2D(_MainTex, vUv0 - displacement * vec2(_MainDsU, _MainDsV)), _MainTexChannel);
  vec4 color = mix(vec4(1.0), sampled * _MainTexColor, _MainTexAmount);
  vec3 rim = _RimColor.rgb * _RimIntensity;
  color.rgb = mix(color.rgb, color.rgb * rim, _RimAmount);
  float threshold = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, vec3(0.3, 0.59, 0.11));
  float coverage = threshold > 0.0 ? clamp((threshold - _DissolveAmount) / threshold, 0.0, 1.0) : 0.0;
  color.a *= coverage * coverage * (3.0 - 2.0 * coverage);
  gl_FragColor = color * vSourceColor * _TintColor * (_Intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...commonUniforms, _TintColor: "vec4", _Intensity: "float",
      _MainTex_ST: "vec4", _MainDs: "sampler2D", _MainDs_ST: "vec4", _Dissolve: "sampler2D", _Dissolve_ST: "vec4",
      _MainTexColor: "vec4", _MainTexAmount: "float", _MainTexChannel: "float", _MainDsAmount: "float",
      _MainDsChannel: "float", _MainDsU: "float", _MainDsV: "float", _DissolveAmount: "float", _DissolveChannel: "float",
      _RimColor: "vec4", _RimAmount: "float", _RimIntensity: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2 },
    sourcePrograms: ["81fea257f3ef85ac71acbb532277d5712de5785fcce6914330d781cb5af568c3",
      "5d8d848dac1385dee75bb1fc4d7d48533ab7b8e3a614d79384b76e123d6abb8f"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 1 },
  };
  if (shaderName === pmaRimDissolve && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec3 aNormal;
uniform vec3 uObjectCamera;
uniform vec4 _Dissolve_ST;
varying vec3 vNormal, vViewDirection;
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = aUv0 * _Dissolve_ST.xy + _Dissolve_ST.zw;
  vNormal = aNormal;
  vViewDirection = normalize(uObjectCamera - aPosition);
}
`,
    frag: `
precision highp float;
uniform sampler2D _Dissolve;
uniform vec4 _RimColor, _TintColor;
uniform float _DissolveAmount, _DissolveChannel, _RimPower, _RimIntensity, _RimAmount, _Intensity, _BlendFactor;
varying vec2 vUv0;
varying vec4 vSourceColor;
varying vec3 vNormal, vViewDirection;
${selectChannelGlsl}
${opacityGlsl}
void main() {
  float threshold = dot(selectChannel(texture2D(_Dissolve, vUv0), _DissolveChannel).rgb, vec3(0.3, 0.59, 0.11));
  float facing = clamp(dot(vNormal, normalize(vViewDirection)), 0.0, 1.0);
  vec3 rim = _RimColor.rgb * _RimIntensity * pow(1.0 - facing, _RimPower);
  vec4 tint = _TintColor * vSourceColor;
  float coverage = step(_DissolveAmount, threshold) * tint.a * _Intensity * sourceGlobalOpacity();
  gl_FragColor = vec4(mix(vec3(1.0), rim, _RimAmount) * tint.rgb, _BlendFactor) * coverage;
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4", uObjectCamera: "vec3",
      _Dissolve: "sampler2D", _Dissolve_ST: "vec4", _DissolveAmount: "float", _DissolveChannel: "float",
      _RimColor: "vec4", _RimPower: "float", _RimIntensity: "float", _RimAmount: "float",
      _TintColor: "vec4", _Intensity: "float", _BlendFactor: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aNormal: 3 },
    sourcePrograms: ["a33516d76eaf8fb2c2d8ffd127df3d520d8abb948993dabcee5a100422755f7c",
      "24a7c274ea6aab21bc3f0fcf9d1b71917ca4ec41c3215d54bef69df72fea0376"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  const extendedWave = shaderName === oceanWaveDissolveExt;
  if ((shaderName === oceanWaveDissolve || extendedWave) && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
attribute vec3 aNormal;
uniform sampler2D _DisplacementMainTex, _DisplacementSubTex;
uniform vec4 _DisplacementMainTex_ST, _DisplacementSubTex_ST, _MainTex_ST, _Mask_ST, _Dissolve_ST;
uniform float _DisplacementMainAmount, _DisplacementSubAmount, _MainTexAngle, _MaskAngle, _DissolveAngle;
varying vec2 vMaskUv, vDissolveUv;
${extendedWave ? `uniform sampler2D _DisplacementMaskTex;
uniform vec4 _DisplacementMaskTex_ST, _DissolveExt_ST;
uniform float _DisplacementMaskAmount, _DissolveExtAngle, uEffectTime;
uniform float _DisplacementMain_Scroll_X, _DisplacementMain_Scroll_Y, _DisplacementSub_Scroll_X, _DisplacementSub_Scroll_Y;
uniform float _MainTex_Scroll_X, _MainTex_Scroll_Y, _Dissolve_Scroll_X, _Dissolve_Scroll_Y;
uniform float _DissolveExt_Scroll_X, _DissolveExt_Scroll_Y;
varying vec2 vDissolveExtUv;` : ""}
vec2 rotateCenteredUv(vec2 uv, float angle) {
  float radians = angle * 0.017453292519943295;
  float c = cos(radians), s = sin(radians);
  vec2 centered = uv - vec2(0.5);
  return vec2(dot(centered, vec2(c, s)), dot(centered, vec2(-s, c))) + vec2(0.5);
}
void main() {
  vec2 mainShiftUv = aUv0 * _DisplacementMainTex_ST.xy + _DisplacementMainTex_ST.zw;
  vec2 subShiftUv = aUv0 * _DisplacementSubTex_ST.xy + _DisplacementSubTex_ST.zw;
  ${extendedWave ? `mainShiftUv += vec2(_DisplacementMain_Scroll_X, _DisplacementMain_Scroll_Y) * uEffectTime;
  subShiftUv += vec2(_DisplacementSub_Scroll_X, _DisplacementSub_Scroll_Y) * uEffectTime;` : ""}
  float shift = texture2DLod(_DisplacementSubTex, subShiftUv, 0.0).r * _DisplacementSubAmount;
  shift += texture2DLod(_DisplacementMainTex, mainShiftUv, 0.0).r * _DisplacementMainAmount;
  ${extendedWave ? `vec2 displacementMaskUv = aUv0 * _DisplacementMaskTex_ST.xy + _DisplacementMaskTex_ST.zw;
  shift *= texture2DLod(_DisplacementMaskTex, displacementMaskUv, 0.0).r * _DisplacementMaskAmount;
  vDissolveExtUv = rotateCenteredUv(aUv0, _DissolveExtAngle) * _DissolveExt_ST.xy + _DissolveExt_ST.zw
    + vec2(_DissolveExt_Scroll_X, _DissolveExt_Scroll_Y) * uEffectTime;` : ""}
  gl_Position = uViewProjection * uObjectToWorld * vec4(aPosition + aNormal * shift, 1.0);
  vUv0 = rotateCenteredUv(aUv0, _MainTexAngle) * _MainTex_ST.xy + _MainTex_ST.zw;
  vMaskUv = rotateCenteredUv(aUv0, _MaskAngle) * _Mask_ST.xy + _Mask_ST.zw;
  vDissolveUv = rotateCenteredUv(aUv0, _DissolveAngle) * _Dissolve_ST.xy + _Dissolve_ST.zw;
  ${extendedWave ? `vUv0 += vec2(_MainTex_Scroll_X, _MainTex_Scroll_Y) * uEffectTime;
  vDissolveUv += vec2(_Dissolve_Scroll_X, _Dissolve_Scroll_Y) * uEffectTime;` : ""}
  vSourceColor = aColor;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex, _Mask, _Dissolve;
uniform vec4 _BaseColor, _MainTexColor, _TintColor, _DissolveEdgeColor;
uniform float _MainTexAmount, _MainTexChannel, _MaskAmount, _MaskChannel;
uniform float _DissolveAmount, _DissolveChannel, _DissolveEdgeSize, _Intensity, _BlendFactor;
varying vec2 vUv0, vMaskUv, vDissolveUv;
varying vec4 vSourceColor;
${extendedWave ? `uniform sampler2D _DissolveExt;
uniform float _DissolveExtAmount, _DissolveExtChannel, _Mainblend, _SoftDissolve;
varying vec2 vDissolveExtUv;
float softWaveCoverage(float sampleValue, float amount) {
  float baseline = mix(1.0, sampleValue, step(0.001, amount));
  float distance = baseline > 0.0 ? clamp(1.0 - amount / baseline, 0.0, 1.0) : 0.0;
  return distance * distance * (3.0 - 2.0 * distance);
}` : ""}
${selectChannelGlsl}
${opacityGlsl}
void main() {
  vec4 image = selectChannel(texture2D(_MainTex, vUv0), _MainTexChannel);
  vec4 mainLayer = image * _MainTexColor;
  vec3 screened = 1.0 - (1.0 - _BaseColor.rgb) * (1.0 - mainLayer.rgb * mainLayer.a);
  ${extendedWave ? `float textureWins = step(clamp(_BaseColor.a - image.a * _MainTexColor.a, 0.0, 1.0), mainLayer.a);
  vec3 layered = mix(_BaseColor.rgb, mainLayer.rgb * mainLayer.a, textureWins);
  screened = mix(layered, screened, step(2.0, _Mainblend));` : ""}
  vec4 wave = vec4(mix(_BaseColor.rgb, screened, _MainTexAmount), _BaseColor.a);
  float mask = selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r;
  wave *= mix(1.0, mask, _MaskAmount);
  float amount = clamp(_DissolveAmount, 0.0, 1.0);
  float sampleValue = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, vec3(0.30, 0.59, 0.11));
  float distanceFromDissolve = sampleValue - amount;
  float coverage = step(0.0, distanceFromDissolve);
  float interior = step(step(0.001, amount) * _DissolveEdgeSize, distanceFromDissolve);
  ${extendedWave ? `float extraAmount = clamp(_DissolveExtAmount, 0.0, 1.0);
  float extraSample = dot(selectChannel(texture2D(_DissolveExt, vDissolveExtUv), _DissolveExtChannel).rgb, vec3(0.30, 0.59, 0.11));
  float extraDistance = extraSample - extraAmount;
  coverage *= step(0.0, extraDistance);
  interior *= step(step(0.001, extraAmount) * _DissolveEdgeSize, extraDistance);` : ""}
  float edge = coverage - interior;
  ${extendedWave ? `if (_SoftDissolve > 0.0) {
    coverage = softWaveCoverage(sampleValue, amount) * softWaveCoverage(extraSample, extraAmount);
    edge = 0.0;
  }` : ""}
  float replaceEdge = step(clamp(wave.a - edge, 0.0, 1.0), edge);
  vec3 rgb = mix(wave.rgb, _DissolveEdgeColor.rgb * wave.a * edge, replaceEdge);
  vec4 tint = _TintColor * vSourceColor;
  gl_FragColor = vec4(rgb * tint.rgb, _BlendFactor) * (wave.a * coverage * tint.a * _Intensity * sourceGlobalOpacity());
}
`,
    requiredUniforms: { ...opacityUniforms, uObjectToWorld: "mat4", uViewProjection: "mat4",
      _DisplacementMainTex: "sampler2D", _DisplacementSubTex: "sampler2D",
      _MainTex: "sampler2D", _Mask: "sampler2D", _Dissolve: "sampler2D",
      ...(extendedWave ? { _DisplacementMaskTex: "sampler2D", _DissolveExt: "sampler2D" } as const : {}) },
    attributes: { aPosition: 3, aNormal: 3, aColor: 4, aUv0: 2 },
    sourcePrograms: extendedWave
      ? ["f6297f4bc78148bb674f8e7a6a12cc6566c09ae9756531bdf1ad5b9b29995f50",
         "d3d227541f70644bd33ddc5c8f9741326a2429426b3563b8d2160da1b5a4e6b7"]
      : ["b015412451824ea78943fa1083a49dc144e40484b838d29ac842f1e6075a2ef0",
         "2a4a6b9173682a4e4fbaff9733efcb335db7eea5d745ba588d45574861a041b5"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName === rasConsole && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vUv0 = aUv0;
}
`,
    frag: `
precision highp float;
uniform sampler2D _ConsoleTex, _ConsoleAnimateTex;
uniform vec4 _TintColor, _ConsoleTex_ST;
uniform float _Open, _G_Opacity, _ScanlineDensity, _ScanlineSpeed, _ScanlineContrast;
uniform float _ShinnyAmplitude, _BarLineDensity, _BarLineRandomTime, _BarLineLengthContrast, _BarLineLength, _BarLineWidth;
uniform float _B_ShakeStrength, _ViewOffsetX, _ViewOffsetY, _MainViewOpacity;
uniform float _WaveCycle, _WaveSpeed, _WaveAmplitude, _WaveWitdh, _WaveOpacity, uEffectTime;
varying vec2 vUv0;
vec3 permuteConsoleNoise(vec3 value) {
  return mod((34.0 * value + 1.0) * value, 289.0);
}
float consoleNoise(vec2 position) {
  vec2 lattice = floor(position + dot(position, vec2(0.366025418)));
  vec2 origin = position - lattice + dot(lattice, vec2(0.211324871));
  vec2 corner = origin.x > origin.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 first = origin + 0.211324871 - corner;
  vec2 last = origin - 0.577350259;
  lattice = mod(lattice, 289.0);
  vec3 hash = permuteConsoleNoise(permuteConsoleNoise(lattice.y + vec3(0.0, corner.y, 1.0))
    + lattice.x + vec3(0.0, corner.x, 1.0));
  vec3 x = 2.0 * fract(hash * 0.024390243) - 1.0;
  vec3 y = abs(x) - 0.5;
  x -= floor(x + 0.5);
  vec3 weight = max(vec3(0.0), 0.5 - vec3(dot(origin, origin), dot(first, first), dot(last, last)));
  weight *= weight;
  weight = weight * weight * (1.79284286 - 0.853734732 * (x * x + y * y));
  vec3 gradient = x * vec3(origin.x, first.x, last.x) + y * vec3(origin.y, first.y, last.y);
  return 0.5 + 65.0 * dot(weight, gradient);
}
float roundEvenPositive(float value) {
  float base = floor(value);
  float rest = value - base;
  return base + (rest == 0.5 ? mod(base, 2.0) : step(0.5, rest));
}
void main() {
  vec2 uv = vUv0;
  float flicker = step(0.9, 1.0 - _Open + consoleNoise(vec2(uEffectTime * 0.05, uEffectTime) * 30.0));
  float noise = consoleNoise(vec2(uEffectTime * 80.0));
  float scanline = _ScanlineContrast + step(0.1, 2.0 * fract(uv.y * _ScanlineDensity + uEffectTime * _ScanlineSpeed) - 1.0);
  vec2 panel = texture2D(_ConsoleTex, vec2(min(uv.x, 1.0 - uv.x) - 0.5 * _Open, uv.y)).rg;
  float lines = _G_Opacity * panel.g * scanline;
  float panelMask = texture2D(_ConsoleTex, uv * _ConsoleTex_ST.xy + _ConsoleTex_ST.zw).a;
  float alpha = clamp(panel.r + panelMask * panel.g + lines, 0.0, 1.0) * clamp(1.0 - _ShinnyAmplitude + noise, 0.0, 1.0) * flicker;
  float bar = floor(uv.x * _BarLineDensity) / _BarLineDensity + uEffectTime * 0.05 * _BarLineRandomTime;
  alpha += lines * step(uv.y + _BarLineLengthContrast * consoleNoise(vec2(4.0 * bar)), _BarLineLength)
    * step(fract(uv.x * _BarLineDensity), _BarLineWidth);
  float tile = 1.0 - mod(roundEvenPositive(2.0 * fract(uEffectTime)), 2.0);
  vec2 displayUv = uv + vec2(_ViewOffsetX, _ViewOffsetY) + vec2(noise * _B_ShakeStrength * 0.025);
  displayUv.y = 0.5 * (displayUv.y + tile);
  vec4 displayColor = texture2D(_ConsoleAnimateTex, displayUv) * lines * _MainViewOpacity;
  float wave = sin(uv.x * _WaveCycle * 6.28318548 + uEffectTime * _WaveSpeed) * _WaveAmplitude;
  gl_FragColor = vec4(_TintColor.rgb, alpha) + displayColor
    + vec4(step(abs(3.0 * (uv.y - 0.5) - wave), _WaveWitdh) * lines * _WaveOpacity);
}
`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _ConsoleTex: "sampler2D", _ConsoleAnimateTex: "sampler2D", _Open: "float" },
    attributes: { aPosition: 3, aUv0: 2 },
    sourcePrograms: ["735a8e9062551fdafca510a514fcfc80cd9cdee91841448822f5e1842f1aab2d",
      "be4bf4d278c697fda509604dc5d40eebe1dadcf9d05353122937d89515102005"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 1 },
  };
  if (shaderName === rasTransition && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
uniform vec4 _BgTex_ST, _MainTex_ST, _SubTex_ST, _MaskMain_ST, _MaskSub_ST, _DissolveMain_ST, _DissolveSub_ST;
uniform float _BgTexAngle, _MainTexAngle, _SubTexAngle, _MaskMainAngle, _MaskSubAngle, _DissolveMainAngle, _DissolveSubAngle;
varying vec4 vColorUvs, vMaskUvs, vDissolveUvs;
vec2 sourceUv(vec4 st, float angle) {
  vec2 uv = aUv0 - 0.5;
  float a = radians(angle);
  float c = cos(a), s = sin(a);
  return (vec2(c * uv.x + s * uv.y, c * uv.y - s * uv.x) + 0.5) * st.xy + st.zw;
}
void main() {
  gl_Position = uViewProjection * (uObjectToWorld * vec4(aPosition, 1.0));
  vSourceColor = aColor;
  vUv0 = sourceUv(_BgTex_ST, _BgTexAngle);
  vColorUvs = vec4(sourceUv(_MainTex_ST, _MainTexAngle), sourceUv(_SubTex_ST, _SubTexAngle));
  vMaskUvs = vec4(sourceUv(_MaskMain_ST, _MaskMainAngle), sourceUv(_MaskSub_ST, _MaskSubAngle));
  vDissolveUvs = vec4(sourceUv(_DissolveMain_ST, _DissolveMainAngle), sourceUv(_DissolveSub_ST, _DissolveSubAngle));
}
`,
    frag: `
precision highp float;
uniform sampler2D _BgTex, _MainTex, _SubTex, _MaskMain, _MaskSub, _DissolveMain, _DissolveSub;
uniform vec4 _BgColor, _MainTexColor, _SubTexColor, _TintColor;
uniform float _BgTexChannel, _MainTexChannel, _SubTexChannel, _MaskMainChannel, _MaskSubChannel;
uniform float _DissolveMainChannel, _DissolveSubChannel, _DissolveMainAmount, _DissolveSubAmount;
uniform float _MainTexAmount, _SubTexAmount, _MaskMainAmount, _MaskSubAmount, _Intensity;
varying vec4 vSourceColor, vColorUvs, vMaskUvs, vDissolveUvs;
varying vec2 vUv0;
${selectChannelGlsl}
void main() {
  vec4 mainColor = selectChannel(texture2D(_MainTex, vColorUvs.xy), _MainTexChannel) * _MainTexAmount;
  vec4 subColor = selectChannel(texture2D(_SubTex, vColorUvs.zw), _SubTexChannel) * _SubTexAmount;
  float mainMask = selectChannel(texture2D(_MaskMain, vMaskUvs.xy), _MaskMainChannel).r;
  float subMask = selectChannel(texture2D(_MaskSub, vMaskUvs.zw), _MaskSubChannel).r;
  float mainOpacity = mainColor.a * mix(1.0, mainMask, _MaskMainAmount);
  float subOpacity = subColor.a * mix(1.0, subMask, _MaskSubAmount);
  vec4 mainLayer = vec4(mainColor.rgb * _MainTexColor.rgb * mainOpacity, _MainTexColor.a * mainOpacity * mainOpacity);
  vec4 subLayer = vec4(subColor.rgb * _SubTexColor.rgb * subOpacity, _SubTexColor.a * subOpacity * subOpacity);
  vec4 backdrop = selectChannel(texture2D(_BgTex, vUv0), _BgTexChannel) + _BgColor;
  vec4 color = backdrop * (1.0 - _MainTexColor.a * mainOpacity) * (1.0 - subLayer.a) + mainLayer + subLayer;
  vec3 luminance = vec3(0.3, 0.59, 0.11);
  float mainDissolve = dot(selectChannel(texture2D(_DissolveMain, vDissolveUvs.xy), _DissolveMainChannel).rgb, luminance);
  float subDissolve = dot(selectChannel(texture2D(_DissolveSub, vDissolveUvs.zw), _DissolveSubChannel).rgb, luminance);
  color.a *= step(clamp(_DissolveMainAmount, 0.0, 1.0), mainDissolve)
    * step(clamp(_DissolveSubAmount, 0.0, 1.0), subDissolve);
  gl_FragColor = color * vSourceColor * _TintColor * _Intensity;
}
`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _BgTex: "sampler2D", _MainTex: "sampler2D",
      _SubTex: "sampler2D", _MaskMain: "sampler2D", _MaskSub: "sampler2D", _DissolveMain: "sampler2D", _DissolveSub: "sampler2D" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2 },
    sourcePrograms: ["56dc1cedb05d4f869f64508877ef796bdeb9f0e890c34c0ea5d20f4f60d31c8a",
      "07f0ec890fd988928fa04d3ac412bb77584a84a3810ff9a228c2c2b50480457c"],
    renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 10 },
  };
  if (shaderName === "Sprites/Default" && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
uniform vec2 _Flip;
uniform vec4 _Color, _RendererColor;
void main() {
  vec3 position = vec3(aPosition.xy * _Flip, aPosition.z);
  gl_Position = uViewProjection * (uObjectToWorld * vec4(position, 1.0));
  vSourceColor = aColor * _Color * _RendererColor;
  vUv0 = aUv0;
}
`,
    frag: `
precision highp float;
uniform sampler2D _MainTex;
varying vec4 vSourceColor;
varying vec2 vUv0;
void main() {
  vec4 color = texture2D(_MainTex, vUv0) * vSourceColor;
  gl_FragColor = vec4(color.rgb * color.a, color.a);
}
`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D",
      _Flip: "vec2", _Color: "vec4", _RendererColor: "vec4" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2 },
    sourcePrograms: ["7413dad8d31578e85e927f89eb79b07843d62ae4d32a1e7d3461c3192098acbd",
      "ee0947e1156c9b650fa9b0e080ead3408e065cac457f314131311a50375a431b"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  const rampDissolvePass = shaderName === colorRampDissolve;
  const straightDisplacedRampMaskDissolve = shaderName === straightDisplacedColorRampMaskDissolve;
  const straightRampDissolvePass = shaderName === straightColorRampDissolve || straightDisplacedRampMaskDissolve;
  const dualDisplacedSubRampDissolve = shaderName === pmaDualDisplacedSubColorRampDissolve;
  const unmaskedSubRampDissolvePass = shaderName === pmaSubColorRampDissolve || dualDisplacedSubRampDissolve;
  const pmaRampDissolvePass = shaderName === pmaColorRampDissolve || unmaskedSubRampDissolvePass;
  const unmaskedRampDissolvePass = straightRampDissolvePass || pmaRampDissolvePass;
  const straightDisplacedDissolve = shaderName === mainDsMaskDissolve;
  const straightSubDissolve = shaderName === mainSubDissolve;
  const pmaStreamMaskDissolvePass = shaderName === characterParticlePmaMaskDissolveShader;
  const streamMaskDissolvePass = shaderName === characterParticleMaskDissolveShader || pmaStreamMaskDissolvePass;
  const fullMaskStreams = streamMaskDissolvePass && fullParticleStreams;
  const straightDissolve = shaderName === mainDissolve || shaderName === mainMaskDissolve || straightDisplacedDissolve || straightSubDissolve
    || (streamMaskDissolvePass && !pmaStreamMaskDissolvePass);
  const straightRadialDissolve = shaderName === mainMaskDissolve;
  const dualDisplacedMaskDissolve = shaderName === pmaMainDsSubDsMaskDissolve;
  const displacedSubMaskDissolve = shaderName === pmaMainDsSubMaskDissolve || shaderName === pmaMainDsSubDsMaskDissolve;
  const dualDisplacedSubDissolve = shaderName === pmaMainDsSubDsDissolve;
  const singleDisplacedSubDissolve = shaderName === pmaMainDsSubDissolve;
  const displacedSubDissolve = singleDisplacedSubDissolve || dualDisplacedSubDissolve;
  const straightDisplacedSubMask = shaderName === straightMainDsSubMask;
  const displacedSubMask = shaderName === pmaMainDsSubMask || straightDisplacedSubMask;
  const displacedSubUvMaskDissolve = shaderName === pmaMainSubDsMaskDissolve;
  const displacedMainAndMaskDissolve = shaderName === pmaMainDsSubMaskDsDissolve;
  const tripleDisplacementMask = shaderName === pmaMainDsSubDsMaskDs;
  const dualDisplacementMask = shaderName === pmaMainDsSubDsMask || shaderName === pmaMainDsSubDsMaskDs;
  const subDisplacement = shaderName === pmaMainDsSubDs || dualDisplacementMask
    || dualDisplacedSubDissolve || dualDisplacedMaskDissolve || displacedSubUvMaskDissolve || dualDisplacedSubRampDissolve;
  const displacedPmaMaskDissolve = shaderName === pmaMainDsMaskDissolve;
  const displacedMaskDissolve = displacedSubMaskDissolve || displacedPmaMaskDissolve || straightDisplacedDissolve;
  const displacedDissolve = shaderName === pmaMainDsDissolve;
  const additiveDissolveEdge = displacedDissolve || displacedSubDissolve || displacedSubMaskDissolve;
  const displacedSubRampPass = shaderName === displacedSubColorRampMask;
  const pmaDisplacedSubRampPass = shaderName === pmaDisplacedSubColorRampMask;
  const displacedRampDissolvePass = shaderName === pmaDisplacedColorRampMaskDissolve;
  const maskedSubRampDissolvePass = shaderName === pmaSubColorRampMaskDissolve;
  const subRampDissolvePass = maskedSubRampDissolvePass || unmaskedSubRampDissolvePass;
  const pmaRampMaskDissolvePass = displacedRampDissolvePass || maskedSubRampDissolvePass;
  const pmaDisplacedRampPass = shaderName === pmaDisplacedColorRampMask || displacedRampDissolvePass;
  const pmaDisplacedRampMask = pmaDisplacedRampPass || pmaDisplacedSubRampPass;
  const pmaSubRampPass = shaderName === pmaSubColorRampMask;
  const straightSubRampPass = shaderName === subColorRampMask || displacedSubRampPass;
  const subRampPass = pmaSubRampPass || straightSubRampPass || pmaDisplacedSubRampPass;
  const displacedMainAndMask = shaderName === pmaMainDsMaskDs;
  const straightDisplacedMask = shaderName === mainDsMask;
  const displacedMaskPass = shaderName === pmaMainDsMask || straightDisplacedMask || displacedMainAndMask;
  const scrollsMainDsUv = shaderName === pmaMainDsMask || straightDisplacedMask || shaderName === pmaMainDsSubMask || displacedPmaMaskDissolve
    || shaderName === pmaMainDsSubMaskDissolve || singleDisplacedSubDissolve;
  const offsetsMainDsUv = shaderName === pmaMainDs || displacedMaskPass || displacedSubMaskDissolve || displacedSubDissolve || displacedPmaMaskDissolve;
  const displacedSubPass = shaderName === pmaMainDsSub;
  const displacedPlainPass = shaderName === pmaMainDs || displacedSubPass;
  const mainDisplacement = displacedPlainPass || displacedMaskDissolve || displacedDissolve || displacedSubRampPass || pmaDisplacedRampMask || straightDisplacedRampMaskDissolve
    || displacedMaskPass || displacedSubDissolve || displacedSubMask || dualDisplacementMask || dualDisplacedSubRampDissolve
    || displacedMainAndMaskDissolve
    || (shaderName === pmaMainDsSubDs && mainDisplacementActive);
  // Mode 2 samples displacement in projected coordinates instead of UV0.
  const projectsMainDisplacementUv = (displacedSubMaskDissolve || displacedPmaMaskDissolve || singleDisplacedSubDissolve)
    && mainDisplacementUvMode === 2;
  const pmaSubMaskDissolvePass = shaderName === pmaMainSubMaskDissolve;
  const pmaSubPass = shaderName === pmaMainSub;
  const projectedSubMaskDissolve = pmaSubMaskDissolvePass || shaderName === pmaMainDsSubMaskDissolve;
  const worldSubUvPass = projectedSubMaskDissolve || displacedSubPass || pmaSubPass;
  const projectsSubUv = worldSubUvPass && (subUvMode === 3 || (pmaSubMaskDissolvePass && subUvMode >= 3));
  const screenSubUv = (projectedSubMaskDissolve || displacedSubUvMaskDissolve) && subUvMode === 2;
  const usesSecondarySubUv = (pmaSubPass || pmaSubMaskDissolvePass) && subUvMode === 1;
  const offsetsSubUv = worldSubUvPass || shaderName === pmaMainSubDissolve || displacedSubUvMaskDissolve;
  const scrollsSubUv = pmaSubMaskDissolvePass || shaderName === pmaMainDsSubMask || shaderName === pmaMainDsSubMaskDissolve || singleDisplacedSubDissolve;
  const subUvSource = screenSubUv ? "gl_Position.xy * 0.5 + vec2(gl_Position.w * 0.5)"
    : projectsSubUv ? "worldUv" : usesSecondarySubUv ? "aUv1" : "aUv0";
  const projectsMainUv = (shaderName === pmaMainMask && mainUvMode === 3)
    || ((singleDisplacedSubDissolve || pmaSubMaskDissolvePass) && mainUvMode >= 3);
  const secondaryMainUv = (singleDisplacedSubDissolve && mainUvMode >= 1 && mainUvMode < 2)
    || ((shaderName === pmaMainMask || shaderName === pmaMainSubMaskDissolve || shaderName === colorRampMask || shaderName === pmaMainDsSubMask) && mainUvMode === 1);
  const screenMainUv = (singleDisplacedSubDissolve && mainUvMode >= 2 && mainUvMode < 3)
    || ((pmaSubMaskDissolvePass || shaderName === pmaMainMaskDissolve || displacedPmaMaskDissolve) && mainUvMode === 2);
  const mainUvSource = projectsMainUv ? "worldUv" : screenMainUv
    ? "gl_Position.xy * 0.5 + vec2(gl_Position.w * 0.5)" : secondaryMainUv ? "aUv1" : "aUv0";
  const projectsWorldUv = projectsMainUv || projectsSubUv;
  const displacedMaskUv = shaderName === pmaMainMaskDs;
  const displacedMaskUvDissolve = shaderName === pmaMainMaskDsDissolve;
  const maskDissolvePass = shaderName === mainMaskDissolve || shaderName === pmaMainMaskDissolve
    || displacedMaskDissolve || displacedMaskUvDissolve || displacedSubUvMaskDissolve || displacedMainAndMaskDissolve
    || pmaSubMaskDissolvePass || streamMaskDissolvePass;
  const supportsSoftDissolve = (maskDissolvePass && (!streamMaskDissolvePass || fullMaskStreams))
    || shaderName === pmaMainSubDissolve || shaderName === pmaMainDissolve || shaderName === mainDissolve || displacedDissolve || straightRampDissolvePass;
  const pmaSubDissolve = shaderName === pmaMainSubDissolve;
  const subDissolvePass = pmaSubDissolve || straightSubDissolve || displacedSubDissolve;
  const subMaskPass = shaderName === mainSubMask;
  const radialSubMaskPass = shaderName === pmaMainSubMask;
  const subMaskDisplacement = shaderName === pmaMainSubMaskDs;
  const maskDisplacement = subMaskDisplacement || displacedMainAndMask
    || displacedMaskUv || displacedMaskUvDissolve || tripleDisplacementMask || displacedMainAndMaskDissolve;
  const selectsDisplacedSubBlend = displacedSubPass || displacedSubDissolve || displacedSubMask || displacedSubMaskDissolve
    || shaderName === pmaMainDsSubDs;
  const fullSubBlend = pmaSubDissolve || displacedSubUvMaskDissolve || displacedMainAndMaskDissolve || maskedSubRampDissolvePass;
  const alphaSubBlend = fullSubBlend || selectsDisplacedSubBlend || (subDisplacement && !dualDisplacedSubRampDissolve);
  const usesSub = displacedSubMaskDissolve || subDissolvePass || subMaskPass || subRampPass || pmaSubMaskDissolvePass
    || pmaSubPass || subMaskDisplacement || radialSubMaskPass || subRampDissolvePass || displacedSubMask || subDisplacement
    || displacedSubPass || displacedMainAndMaskDissolve;
  const solidDissolvePass = shaderName === pmaSolidDissolve;
  const plainDissolvePass = solidDissolvePass || shaderName === pmaMainDissolve || shaderName === mainDissolve || displacedDissolve;
  const hardDissolvePass = maskDissolvePass || subDissolvePass || plainDissolvePass;
  const dissolvePass = rampDissolvePass || hardDissolvePass || unmaskedRampDissolvePass || pmaRampMaskDissolvePass;
  const plainPass = shaderName === pmaMain || displacedPlainPass;
  const straightMainPass = shaderName === straightMain;
  const mainMaskPass = shaderName === pmaMainMask || displacedMaskUv || displacedMaskPass || radialSubMaskPass || displacedSubMask;
  const straightMaskPass = shaderName === mainMask;
  // The original vertex pass adds _Time.y times the authored MainTex scroll after tiling.
  const scrollsMainUv = shaderName === pmaMainMask || shaderName === pmaMainMaskDissolve || pmaSubMaskDissolvePass
    || singleDisplacedSubDissolve;
  const radialRampPass = shaderName === radialColorRampMask;
  const pmaRampMaskPass = shaderName === colorRampMask;
  const radialDissolvePass = shaderName === pmaMainMaskDissolve;
  const pmaMaskedDissolve = radialDissolvePass || displacedPmaMaskDissolve || displacedMaskUvDissolve
    || displacedSubUvMaskDissolve || displacedMainAndMaskDissolve;
  const pmaEdgeDissolve = solidDissolvePass || pmaMaskedDissolve || pmaRampMaskDissolvePass || rampDissolvePass;
  const usesRadialMask = straightMaskPass || radialRampPass || straightRadialDissolve || pmaMaskedDissolve || pmaDisplacedRampMask
    || mainMaskPass || pmaRampMaskPass || pmaSubRampPass;
  const hasRadialMask = usesRadialMask || displacedSubMaskDissolve || maskedSubRampDissolvePass || pmaSubMaskDissolvePass
    || streamMaskDissolvePass || subMaskPass;
  const rotatesDissolveUv = hardDissolvePass || pmaRampMaskDissolvePass || rampDissolvePass || pmaSubMaskDissolvePass
    || shaderName === pmaColorRampDissolve || singleDisplacedSubDissolve;
  const offsetsDissolveUv = radialDissolvePass || rampDissolvePass || singleDisplacedSubDissolve;
  const straightRampOnlyPass = shaderName === straightColorRamp;
  const rampOnlyPass = shaderName === colorRamp || straightRampOnlyPass;
  const usesRamp = rampOnlyPass || rampDissolvePass || unmaskedRampDissolvePass
    || shaderName === colorRampMask || radialRampPass || subRampPass || pmaDisplacedRampPass || subRampDissolvePass;
  const usesOpacity = straightMainPass || mainMaskPass || subMaskPass || hardDissolvePass || rampDissolvePass || usesRadialMask
    || rampOnlyPass || subRampPass || unmaskedRampDissolvePass || pmaDisplacedRampPass || pmaSubPass || maskDisplacement
    || subRampDissolvePass || subDisplacement || displacedPlainPass;
  if ((usesRamp || plainPass || usesOpacity) && !keywords.length) return {
    shaderName,
    vert: `${vertexHeader}
uniform vec4 _MainTex_ST;
uniform float _MainTexAngle;
uniform vec4 _Mask_ST;
uniform vec4 _Dissolve_ST;
uniform float _MaskAngle;
${pmaSubMaskDissolvePass || usesSecondarySubUv || streamMaskDissolvePass || secondaryMainUv ? "attribute vec2 aUv1;" : ""}
${singleDisplacedSubDissolve || pmaSubMaskDissolvePass ? "uniform float _MainTexPivot;" : ""}
${streamMaskDissolvePass ? fullMaskStreams
  ? "attribute vec3 aParticleData;\nvarying vec4 vParticleCustom;\nvarying float vParticleCustom2;\nuniform float _MainTexTiling_Stream, _MainTexOffset_Stream, _MaskTiling_Stream, _MaskOffset_Stream;"
  : "varying vec2 vParticleCustom;" : ""}
${pmaSubMaskDissolvePass ? "uniform float _UVMask;" : ""}
${rotatesDissolveUv ? "uniform float _DissolveAngle;" : ""}
${singleDisplacedSubDissolve ? "uniform float _UVDissolve;" : ""}
${offsetsDissolveUv ? "uniform float _DissolvePivot;" : ""}
${mainDisplacement ? "uniform vec4 _MainDs_ST;\nuniform float _MainDsAngle;\nvarying vec2 vMainDsUv;" : ""}
${offsetsMainDsUv ? "uniform float _MainDsPivot;" : ""}
${scrollsMainDsUv || scrollsMainUv || scrollsSubUv ? "uniform float uEffectTime;" : ""}
${scrollsMainDsUv ? "uniform float _MainDs_Scroll_X;\nuniform float _MainDs_Scroll_Y;" : ""}
${scrollsMainUv ? "uniform float _MainTex_Scroll_X;\nuniform float _MainTex_Scroll_Y;" : ""}
${maskDisplacement ? "uniform vec4 _MaskDs_ST;\nuniform float _MaskDsAngle;\nvarying vec2 vMaskDsUv;" : ""}
${subDisplacement ? "uniform vec4 _SubDs_ST;\nuniform float _SubDsAngle;\nvarying vec2 vSubDsUv;" : ""}
${usesSub ? "uniform vec4 _SubTex_ST;\nuniform float _SubTexAngle;\nvarying vec2 vSubUv;" : ""}
${offsetsSubUv ? "uniform float _SubTexPivot;" : ""}
${scrollsSubUv ? "uniform float _SubTex_Scroll_X;\nuniform float _SubTex_Scroll_Y;" : ""}
${projectsWorldUv ? "attribute vec3 aNormal;" : ""}
varying vec2 vMaskUv;
varying vec2 vDissolveUv;
vec2 rotateCenteredUv(vec2 uv, float degreesValue) {
  float angle = radians(degreesValue);
  float s = sin(angle), c = cos(angle);
  return mat2(c, -s, s, c) * (uv - vec2(0.5)) + vec2(0.5);
}
${fullMaskStreams ? `
vec2 streamPair(float selection, vec2 materialValue) {
  return selection >= 2.0 ? aParticleData.xy : selection >= 1.0 ? aUv1 : materialValue;
}
` : ""}
void main() {
  gl_Position = uViewProjection * uObjectToWorld * vec4(aPosition, 1.0);
  ${projectsWorldUv ? `
  // The original vertex pass selects the world-position plane from the mesh normal.
  vec3 worldPosition = (uObjectToWorld * vec4(aPosition, 1.0)).xyz;
  vec2 worldUv = aNormal.x != 0.0 ? worldPosition.yz : (aNormal.z != 0.0 ? worldPosition.xy : worldPosition.xz);
  ` : ""}
  vec2 mainUv = rotateCenteredUv(${mainUvSource}, _MainTexAngle);
  vUv0 = mainUv * ${fullMaskStreams ? "streamPair(_MainTexTiling_Stream, _MainTex_ST.xy) + streamPair(_MainTexOffset_Stream, _MainTex_ST.zw)"
    : "_MainTex_ST.xy + _MainTex_ST.zw"}${singleDisplacedSubDissolve || pmaSubMaskDissolvePass ? " + vec2(0.5 * _MainTexPivot)" : ""}${scrollsMainUv ? " + vec2(_MainTex_Scroll_X, _MainTex_Scroll_Y) * uEffectTime" : ""};
  ${screenMainUv && mainUvMode === 2 ? "vUv0 /= gl_Position.w;" : ""}
  ${mainDisplacement ? projectsMainDisplacementUv && !singleDisplacedSubDissolve
    ? "vMainDsUv = gl_Position.xy / gl_Position.w * 0.5 + 0.5;"
    : `vMainDsUv = rotateCenteredUv(${projectsMainDisplacementUv ? "gl_Position.xy * 0.5 + vec2(gl_Position.w * 0.5)" : "aUv0"}, _MainDsAngle) * _MainDs_ST.xy + _MainDs_ST.zw${offsetsMainDsUv ? " + vec2(0.5 * _MainDsPivot)" : ""}${scrollsMainDsUv ? " + vec2(_MainDs_Scroll_X, _MainDs_Scroll_Y) * uEffectTime" : ""};
    ${projectsMainDisplacementUv ? "vMainDsUv /= gl_Position.w;" : ""}` : ""}
  vec2 maskUv = rotateCenteredUv(${pmaSubMaskDissolvePass ? "_UVMask == 1.0 ? aUv1 : aUv0" : "aUv0"}, _MaskAngle);
  vMaskUv = maskUv * ${fullMaskStreams ? "streamPair(_MaskTiling_Stream, _Mask_ST.xy) + streamPair(_MaskOffset_Stream, _Mask_ST.zw)"
    : "_Mask_ST.xy + _Mask_ST.zw"};
  ${maskDisplacement ? "vMaskDsUv = rotateCenteredUv(aUv0, _MaskDsAngle) * _MaskDs_ST.xy + _MaskDs_ST.zw;" : ""}
  vec2 dissolveUv = ${rotatesDissolveUv
    ? `rotateCenteredUv(${singleDisplacedSubDissolve ? "_UVDissolve == 2.0 ? (gl_Position.xy * 0.5 + vec2(gl_Position.w * 0.5)) : aUv0" : "aUv0"}, _DissolveAngle)` : "aUv0"};
  vDissolveUv = dissolveUv * _Dissolve_ST.xy + _Dissolve_ST.zw${offsetsDissolveUv ? " + vec2(0.5 * _DissolvePivot)" : ""};
  ${singleDisplacedSubDissolve ? "if (_UVDissolve == 2.0) vDissolveUv /= gl_Position.w;" : ""}
  ${usesSub ? `
  vSubUv = rotateCenteredUv(${subUvSource}, _SubTexAngle) * _SubTex_ST.xy + _SubTex_ST.zw
    ${offsetsSubUv ? "+ vec2(0.5 * _SubTexPivot)" : ""}
    ${scrollsSubUv ? "+ vec2(_SubTex_Scroll_X, _SubTex_Scroll_Y) * uEffectTime" : ""};
  ${screenSubUv ? "vSubUv /= gl_Position.w;" : ""}
  ` : ""}
  ${subDisplacement ? "vSubDsUv = rotateCenteredUv(aUv0, _SubDsAngle) * _SubDs_ST.xy + _SubDs_ST.zw;" : ""}
  ${streamMaskDissolvePass ? fullMaskStreams ? "vParticleCustom = vec4(aUv1, aParticleData.xy);\n  vParticleCustom2 = aParticleData.z;" : "vParticleCustom = aUv1;" : ""}
  vSourceColor = aColor;
}`,
    // Non-instanced original pass with UV0, texture mask and hard dissolve.
    frag: `precision highp float;
uniform sampler2D _MainTex, _Mask, _Dissolve, _RampTex;
uniform vec4 _MainTexColor, _TintColor, _DissolveEdgeColor;
uniform float _MainTexAmount, _InputBlack, _InputWhite, _RampRange, _RampOffset;
uniform float _ColorRampAmount, _ReGrading, _MaskAmount, _DissolveAmount, _Intensity, _BlendFactor;
uniform float _MainTexChannel, _MaskChannel, _DissolveChannel, _DissolveEdgeSize;
${straightRampDissolvePass || pmaEdgeDissolve || pmaSubDissolve || additiveDissolveEdge || pmaSubMaskDissolvePass
  || streamMaskDissolvePass ? "uniform float _DissolveEdgeBlend;" : ""}
${streamMaskDissolvePass ? "uniform float _DissolveAmount_Stream, _Intensity_Stream;\n"
  + (fullMaskStreams ? "varying vec4 vParticleCustom;\nvarying float vParticleCustom2;" : "varying vec2 vParticleCustom;") : ""}
${pmaStreamMaskDissolvePass ? "uniform float _BlendFactor_Stream;" : ""}
${pmaEdgeDissolve || pmaSubMaskDissolvePass ? "uniform float _EdgeOnly;" : ""}
${hasRadialMask || rampDissolvePass ? "uniform float _MaskInner, _MaskOuter, _MaskHardness, _MaskInverse;" : ""}
${hasRadialMask || rampDissolvePass ? "uniform float _MaskRef;" : ""}
${supportsSoftDissolve || pmaEdgeDissolve ? "uniform float _SoftDissolve;" : ""}
${mainDisplacement ? `
uniform sampler2D _MainDs;
uniform float _MainDsChannel, _MainDsAmount, _MainDsU, _MainDsV;
varying vec2 vMainDsUv;
` : ""}
${maskDisplacement ? `
uniform sampler2D _MaskDs;
uniform float _MaskDsChannel, _MaskDsAmount, _MaskDsU, _MaskDsV;
varying vec2 vMaskDsUv;
` : ""}
${usesSub ? `
uniform sampler2D _SubTex;
uniform vec4 _SubTexColor;
uniform float _SubTexAmount, _SubTexChannel;
${subRampPass || pmaSubMaskDissolvePass || radialSubMaskPass || selectsDisplacedSubBlend || fullSubBlend || pmaSubPass
  || subRampDissolvePass || subMaskPass ? "uniform float _Subblend;" : ""}
${radialSubMaskPass || pmaSubMaskDissolvePass || alphaSubBlend || subRampDissolvePass || pmaSubRampPass ? "uniform float _SubBlendAlpha;" : ""}
varying vec2 vSubUv;
` : ""}
${subDisplacement ? `
uniform sampler2D _SubDs;
uniform float _SubDsChannel, _SubDsAmount, _SubDsU, _SubDsV;
varying vec2 vSubDsUv;
` : ""}
varying vec2 vUv0, vMaskUv, vDissolveUv;
varying vec4 vSourceColor;
${usesOpacity ? opacityGlsl : ""}
${selectChannelGlsl}
${fullMaskStreams || pmaStreamMaskDissolvePass ? `
float streamScalar(float selection, float materialValue) {
${fullMaskStreams ? `
  if (selection >= 5.0) return vParticleCustom2;
  if (selection >= 4.0) return vParticleCustom.w;
  if (selection >= 3.0) return vParticleCustom.z;
` : ""}
  if (selection >= 2.0) return vParticleCustom.y;
  return selection >= 1.0 ? vParticleCustom.x : materialValue;
}
` : ""}
${hasRadialMask || rampDissolvePass ? `
float radialMask(vec2 uv) {
  ${radialRampPass ? `if (_MaskRef >= 1.0) {
    float mask = selectChannel(texture2D(_Mask, uv), _MaskChannel).r;
    return mix(1.0, mask, _MaskAmount);
  }` : ""}
  float center = (_MaskOuter + _MaskInner) * 0.5;
  float distanceFromRing = abs(length(uv - vec2(0.5)) - center);
  float mask = pow(clamp(distanceFromRing / (_MaskOuter - center), 0.0, 1.0), _MaskHardness);
  return mix(1.0, mix(1.0 - mask, mask, _MaskInverse), _MaskAmount);
}
` : ""}
${supportsSoftDissolve || pmaEdgeDissolve ? `
float softDissolve(float sampleValue, float distanceFromDissolve) {
  float threshold = ${fullMaskStreams ? `sampleValue < 1.0
    ? clamp((1.0 - distanceFromDissolve - sampleValue) / (1.0 - sampleValue), 0.0, 1.0) : 0.0`
    : `sampleValue > 0.0 ? clamp(distanceFromDissolve / sampleValue, 0.0, 1.0)
    : (distanceFromDissolve > 0.0 ? 1.0 : 0.0)`};
  return threshold * threshold * (3.0 - 2.0 * threshold);
}
` : ""}
${pmaEdgeDissolve ? `
vec4 applyPmaDissolve(vec4 color, float sampleValue) {
  float distanceFromDissolve = sampleValue - _DissolveAmount;
  float dissolve = step(0.0, distanceFromDissolve);
  float edge = dissolve - step(step(0.001, _DissolveAmount) * _DissolveEdgeSize, distanceFromDissolve);
  if (_SoftDissolve == 1.0) {
    dissolve = softDissolve(sampleValue, distanceFromDissolve);
    edge = 0.0;
  }
  vec3 edgeColor = _DissolveEdgeColor.rgb * color.a * edge;
  float replaceEdge = step(clamp(color.a - edge, 0.0, 1.0), edge);
  if (_DissolveEdgeBlend == 1.0) {
    color.rgb += edgeColor;
  ${displacedPmaMaskDissolve ? `} else if (_DissolveEdgeBlend == 2.0) {
    color.rgb = 1.0 - (1.0 - color.rgb) * (1.0 - edgeColor);
  ` : ""}${radialDissolvePass ? `} else if (_DissolveEdgeBlend == 4.0) {
    color.rgb = mix(1.0 - 2.0 * (1.0 - color.rgb) * (1.0 - edgeColor),
      2.0 * color.rgb * edgeColor, step(color.rgb, vec3(0.5)));
  ` : ""}} else if (_DissolveEdgeBlend == 3.0) {
    color.rgb *= edgeColor;
  } else {
    color.rgb = mix(color.rgb, edgeColor, replaceEdge);
  }
  color.a *= mix(dissolve, edge, _EdgeOnly);
  color.rgb *= color.a;
  return color;
}
` : ""}
void main() {
  const vec3 luminance = vec3(0.30, 0.59, 0.11);
  vec2 mainUv = vUv0;
  ${mainDisplacement ? `
  float displacement = clamp(selectChannel(texture2D(_MainDs, vMainDsUv), _MainDsChannel).r, 0.0, 1.0);
  mainUv -= displacement * _MainDsAmount * vec2(_MainDsU, _MainDsV);
  ` : ""}
  vec4 mainColor = ${solidDissolvePass ? "vec4(1.0)" : "mix(vec4(1.0), selectChannel(texture2D(_MainTex, mainUv), _MainTexChannel) * _MainTexColor, _MainTexAmount)"};
  ${alphaSubBlend || subRampDissolvePass ? `
  vec2 subUv = vSubUv;
  ${subDisplacement ? `
  float subShift = clamp(selectChannel(texture2D(_SubDs, vSubDsUv), _SubDsChannel).r, 0.0, 1.0);
  subUv -= subShift * _SubDsAmount * vec2(_SubDsU, _SubDsV);
  ` : ""}
  ` : ""}
  ${alphaSubBlend ? `
  vec4 subLayer = selectChannel(texture2D(_SubTex, subUv), _SubTexChannel) * _SubTexColor;
  ${selectsDisplacedSubBlend ? `
  bool multiplySub = _Subblend == 3.0;
  vec3 subRgb = subLayer.rgb * subLayer.a;
  vec3 blendedRgb = multiplySub ? mainColor.rgb * subRgb : mainColor.rgb + subRgb;
  ${displacedSubMaskDissolve || displacedSubDissolve || displacedSubMask || shaderName === pmaMainDsSubDs ? `if (_Subblend == 0.0) {
    blendedRgb = mix(mainColor.rgb, subRgb, step(clamp(mainColor.a - subLayer.a, 0.0, 1.0), subLayer.a));
  } else if (_Subblend == 2.0) {
    blendedRgb = 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb);
  } else if (_Subblend == 4.0) {
    blendedRgb = mix(1.0 - 2.0 * (1.0 - mainColor.rgb) * (1.0 - subRgb),
      2.0 * mainColor.rgb * subRgb, step(mainColor.rgb, vec3(0.5)));
  }` : ""}
  float blendedAlpha = clamp(multiplySub ? mainColor.a * subLayer.a : mainColor.a + subLayer.a, 0.0, 1.0);
  ${displacedSubMask || shaderName === pmaMainDsSubDs ? `if (_Subblend == 4.0) {
    blendedAlpha = mix(1.0 - 2.0 * (1.0 - mainColor.a) * (1.0 - subLayer.a),
      2.0 * mainColor.a * subLayer.a, step(mainColor.a, 0.5));
  }` : ""}
  ` : fullSubBlend ? `
  vec4 premultipliedSub = vec4(subLayer.rgb * subLayer.a, subLayer.a);
  vec4 blended = mainColor * premultipliedSub;
  if (_Subblend == 0.0) {
    float replace = step(clamp(mainColor.a - subLayer.a, 0.0, 1.0), subLayer.a);
    blended = vec4(mix(mainColor.rgb, premultipliedSub.rgb, replace), mainColor.a + subLayer.a);
  } else if (_Subblend == 1.0) {
    blended = mainColor + premultipliedSub;
  } else if (_Subblend == 2.0) {
    blended = vec4(1.0 - (1.0 - mainColor.rgb) * (1.0 - premultipliedSub.rgb), mainColor.a + premultipliedSub.a);
  } else if (_Subblend == 4.0) {
    blended = mix(1.0 - 2.0 * (1.0 - mainColor) * (1.0 - premultipliedSub),
      2.0 * mainColor * premultipliedSub, step(mainColor, vec4(0.5)));
  }
  vec3 blendedRgb = blended.rgb;
  float blendedAlpha = _Subblend == 4.0 ? blended.a : clamp(blended.a, 0.0, 1.0);
  ` : `
  vec3 blendedRgb = mainColor.rgb + subLayer.rgb * subLayer.a;
  float blendedAlpha = clamp(mainColor.a + subLayer.a, 0.0, 1.0);
  `}
  mainColor = mix(mainColor, vec4(blendedRgb, mix(mainColor.a, blendedAlpha, step(1.0, _SubBlendAlpha))), _SubTexAmount);
  ` : ""}
  ${subRampPass || subMaskDisplacement ? `
  vec4 sub = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  vec3 subRgb = sub.rgb * sub.a;
  vec3 multiplied = mainColor.rgb * subRgb;
  vec3 overlay = mix(2.0 * multiplied, 1.0 - 2.0 * (1.0 - mainColor.rgb) * (1.0 - subRgb),
    step(vec3(0.5), mainColor.rgb));
  mainColor.rgb = mix(mainColor.rgb, ${subMaskDisplacement ? "overlay"
    : pmaSubRampPass ? "_Subblend == 1.0 ? mainColor.rgb + subRgb : (_Subblend == 2.0 ? 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb) : (_Subblend >= 4.0 ? overlay : multiplied))"
    : "_Subblend >= 4.0 ? overlay : multiplied"}, _SubTexAmount);
  ${pmaSubRampPass ? `
  // Original Screen2/Alpha1 sums main alpha and the tinted sub alpha before mixing.
  if (_Subblend == 2.0 && _SubBlendAlpha >= 1.0)
    mainColor.a = mix(mainColor.a, clamp(mainColor.a + sub.a, 0.0, 1.0), _SubTexAmount);
  ` : ""}
  ` : pmaSubPass ? `
  // Source Subblend 2 uses screen and Subblend 3 multiplies, with main alpha preserved here.
  vec4 sub = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  vec3 subRgb = sub.rgb * sub.a;
  vec3 blended = _Subblend == 2.0 ? 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb) : mainColor.rgb * subRgb;
  mainColor.rgb = mix(mainColor.rgb, blended, _SubTexAmount);
  ` : radialSubMaskPass || unmaskedSubRampDissolvePass ? `
  vec4 sub = selectChannel(texture2D(_SubTex, ${unmaskedSubRampDissolvePass ? "subUv" : "vSubUv"}), _SubTexChannel) * _SubTexColor;
  vec3 subRgb = sub.rgb * sub.a;
  ${radialSubMaskPass ? `
  if (_Subblend == 4.0) {
    vec3 overlay = mix(2.0 * mainColor.rgb * subRgb, 1.0 - 2.0 * (1.0 - mainColor.rgb) * (1.0 - subRgb),
      step(vec3(0.5), mainColor.rgb));
    mainColor.rgb = mix(mainColor.rgb, overlay, _SubTexAmount);
    if (_SubBlendAlpha >= 1.0) {
      float overlayAlpha = mix(1.0 - 2.0 * (1.0 - mainColor.a) * (1.0 - sub.a),
        2.0 * mainColor.a * sub.a, step(mainColor.a, 0.5));
      mainColor.a = mix(mainColor.a, overlayAlpha, _SubTexAmount);
    }
  } else if (_Subblend == 0.0) {
    float replace = step(clamp(mainColor.a - sub.a, 0.0, 1.0), sub.a);
    float alpha = mix(mainColor.a, clamp(mainColor.a + sub.a, 0.0, 1.0), _SubBlendAlpha);
    mainColor = mix(mainColor, vec4(mix(mainColor.rgb, subRgb, replace), alpha), _SubTexAmount);
  } else if (_Subblend == 1.0 || _Subblend == 2.0) {
    vec3 blendedRgb = _Subblend == 1.0 ? mainColor.rgb + subRgb
      : 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb);
    float alpha = mix(mainColor.a, clamp(mainColor.a + sub.a, 0.0, 1.0), _SubBlendAlpha);
    mainColor = mix(mainColor, vec4(blendedRgb, alpha), _SubTexAmount);
  } else {
    mainColor.rgb = mix(mainColor.rgb, _Subblend == 3.0 ? mainColor.rgb * subRgb : mainColor.rgb + subRgb, _SubTexAmount);
  }
  ` : `
  bool multiplySub = _Subblend == 3.0;
  vec3 blendedRgb = multiplySub ? mainColor.rgb * subRgb : 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb);
  if (_Subblend == 0.0) {
    blendedRgb = mix(mainColor.rgb, subRgb, step(clamp(mainColor.a - sub.a, 0.0, 1.0), sub.a));
  }
  float blendedAlpha = clamp(multiplySub ? mainColor.a * sub.a : mainColor.a + sub.a, 0.0, 1.0);
  mainColor = mix(mainColor, vec4(blendedRgb, mix(mainColor.a, blendedAlpha, _SubBlendAlpha)), _SubTexAmount);
  `}
  ` : ""}
  ${subMaskPass ? `
  vec4 sub = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  if (_Subblend == 0.0) {
    // Source Subblend 0 / Alpha 0 selects RGB and keeps main alpha.
    float replace = step(clamp(mainColor.a - sub.a, 0.0, 1.0), sub.a);
    mainColor.rgb = mix(mainColor.rgb, mix(mainColor.rgb, sub.rgb * sub.a, replace), _SubTexAmount);
    mainColor.a *= radialMask(vMaskUv);
  } else {
    // Source Subblend 3 / Alpha 1 retains the existing texture-mask path.
    mainColor = mix(mainColor, mainColor * vec4(sub.rgb * sub.a, sub.a), _SubTexAmount);
    float mask = selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r;
    mainColor.a *= mix(1.0, mask, _MaskAmount);
  }
  gl_FragColor = mainColor * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : hardDissolvePass ? `
  ${straightSubDissolve ? `
  // Subblend 1 adds the tinted sub texture RGB weighted by its alpha.
  vec4 sub = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  mainColor.rgb += sub.rgb * sub.a * _SubTexAmount;
  ` : ""}
  ${pmaSubMaskDissolvePass ? `
  vec4 sub = selectChannel(texture2D(_SubTex, vSubUv), _SubTexChannel) * _SubTexColor;
  vec3 subRgb = sub.rgb * sub.a;
  vec3 blended = mainColor.rgb * subRgb;
  if (_Subblend == 0.0) {
    float replace = step(clamp(mainColor.a - sub.a, 0.0, 1.0), sub.a);
    blended = mix(mainColor.rgb, subRgb, replace);
  }
  if (_Subblend == 1.0) blended = mainColor.rgb + subRgb;
  if (_Subblend == 2.0) blended = 1.0 - (1.0 - mainColor.rgb) * (1.0 - subRgb);
  if (_Subblend == 4.0) blended = mix(1.0 - 2.0 * (1.0 - mainColor.rgb) * (1.0 - subRgb),
    2.0 * mainColor.rgb * subRgb, step(mainColor.rgb, vec3(0.5)));
  mainColor.rgb = mix(mainColor.rgb, blended, _SubTexAmount);
  if (_SubBlendAlpha == 1.0) {
    if (_Subblend == 0.0 || _Subblend == 1.0 || _Subblend == 2.0) {
      mainColor.a = mix(mainColor.a, clamp(mainColor.a + sub.a, 0.0, 1.0), _SubTexAmount);
    } else if (_Subblend == 3.0) {
      mainColor.a = mix(mainColor.a, clamp(mainColor.a * sub.a, 0.0, 1.0), _SubTexAmount);
    } else if (_Subblend == 4.0) {
      float aboveHalf = 1.0 - 2.0 * (1.0 - mainColor.a) * (1.0 - sub.a);
      float belowHalf = 2.0 * mainColor.a * sub.a;
      mainColor.a = mix(mainColor.a, mix(aboveHalf, belowHalf, step(mainColor.a, 0.5)), _SubTexAmount);
    }
  }
  ` : ""}
  ${pmaMaskedDissolve || pmaSubMaskDissolvePass ? `
  vec2 maskUv = vMaskUv;
  ${displacedMaskUvDissolve || displacedMainAndMaskDissolve ? `
  float maskShift = clamp(selectChannel(texture2D(_MaskDs, vMaskDsUv), _MaskDsChannel).r, 0.0, 1.0);
  maskUv -= maskShift * _MaskDsAmount * vec2(_MaskDsU, _MaskDsV);
  ` : ""}
  if (${pmaSubMaskDissolvePass ? "_MaskAmount != 0.0 && " : ""}_MaskRef < 1.0) {
    mainColor *= radialMask(maskUv);
  } else {
    vec4 mask = selectChannel(texture2D(_Mask, maskUv), _MaskChannel);
    mainColor *= mix(vec4(1.0), mask, _MaskAmount);
  }
  ` : straightRadialDissolve ? `
  mainColor.a *= _MaskRef == 0.0 ? radialMask(vMaskUv)
    : mix(1.0, selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r, _MaskAmount);
  ` : maskDissolvePass ? `
  ${streamMaskDissolvePass ? `${pmaStreamMaskDissolvePass ? "mainColor" : "mainColor.a"} *= _MaskRef < 1.0 ? radialMask(vMaskUv)
    : mix(1.0, texture2D(_Mask, vMaskUv).r, _MaskAmount);` : `
  vec4 mask = selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel);
  ${straightDissolve ? "mainColor.a *= mix(1.0, mask.r, _MaskAmount);"
    : displacedSubMaskDissolve ? "mainColor *= _MaskRef == 0.0 ? vec4(radialMask(vMaskUv)) : mix(vec4(1.0), mask, _MaskAmount);"
    : "mainColor *= mix(vec4(1.0), mask, _MaskAmount);"}
  `}
  ` : ""}
  float dissolveSample = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, luminance);
  ${pmaMaskedDissolve || solidDissolvePass ? `
  vec4 color = applyPmaDissolve(mainColor, dissolveSample);
  float gain = _TintColor.a * _Intensity * vSourceColor.a * sourceGlobalOpacity();
  gl_FragColor = color * vec4(_TintColor.rgb * vSourceColor.rgb, _BlendFactor) * gain;
  ` : `
  float dissolveAmount = ${fullMaskStreams ? "clamp(streamScalar(_DissolveAmount_Stream, _DissolveAmount), 0.0, 1.0)" : streamMaskDissolvePass ? `clamp(_DissolveAmount_Stream == 1.0 ? vParticleCustom.x
    : (_DissolveAmount_Stream == 2.0 ? vParticleCustom.y : _DissolveAmount), 0.0, 1.0)` : "_DissolveAmount"};
  float distanceFromDissolve = dissolveSample - dissolveAmount;
  float dissolve = step(0.0, distanceFromDissolve);
  float edge = dissolve - step(step(0.001, dissolveAmount) * _DissolveEdgeSize, distanceFromDissolve);
  ${supportsSoftDissolve ? `
  if (_SoftDissolve == 1.0) {
    dissolve = softDissolve(dissolveSample, ${fullMaskStreams ? "dissolveAmount" : "distanceFromDissolve"});
    edge = 0.0;
  }
  ` : ""}
  float useEdge = step(clamp(mainColor.a - edge, 0.0, 1.0), edge);
  vec3 edgeColor = _DissolveEdgeColor.rgb * mainColor.a * edge;
  vec3 rgb = mix(mainColor.rgb, edgeColor, useEdge);
  ${additiveDissolveEdge || pmaSubDissolve || pmaSubMaskDissolvePass || streamMaskDissolvePass ? `
  if (_DissolveEdgeBlend == 1.0) rgb = mainColor.rgb + edgeColor;
  ` : ""}
  ${pmaSubDissolve || displacedSubDissolve || dualDisplacedMaskDissolve || pmaSubMaskDissolvePass ? `
  if (_DissolveEdgeBlend == 2.0) {
    rgb = 1.0 - (1.0 - mainColor.rgb) * (1.0 - edgeColor);
  }${dualDisplacedMaskDissolve || pmaSubMaskDissolvePass ? "" : ` else if (_DissolveEdgeBlend == 4.0) {
    rgb = mix(1.0 - 2.0 * (1.0 - mainColor.rgb) * (1.0 - edgeColor),
      2.0 * mainColor.rgb * edgeColor, step(mainColor.rgb, vec3(0.5)));
  }`}
  ` : ""}
  float alpha = mainColor.a * ${pmaSubMaskDissolvePass ? "mix(dissolve, edge, _EdgeOnly)" : "dissolve"};
  ${straightDissolve ? `
  gl_FragColor = vec4(rgb, alpha) * _TintColor * vSourceColor
    * ${fullMaskStreams ? "streamScalar(_Intensity_Stream, _Intensity)" : streamMaskDissolvePass ? "(_Intensity_Stream == 1.0 ? vParticleCustom.x : _Intensity)" : "_Intensity"} * sourceGlobalOpacity();
  ` : `
  float gain = _TintColor.a * ${pmaStreamMaskDissolvePass ? "streamScalar(_Intensity_Stream, _Intensity)" : "_Intensity"} * vSourceColor.a * alpha;
  gl_FragColor = vec4(rgb * _TintColor.rgb * vSourceColor.rgb, ${pmaStreamMaskDissolvePass ? "streamScalar(_BlendFactor_Stream, _BlendFactor)" : "_BlendFactor"}) * gain * sourceGlobalOpacity();
  `}
  `}
  ` : straightDisplacedSubMask || straightDisplacedMask ? `
  // The straight displacement passes apply the mask to alpha before blending.
  float mask = ${straightDisplacedMask ? "_MaskRef < 0.0 || _MaskRef >= 1.0" : "_MaskRef >= 1.0"}
    ? mix(1.0, selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r, _MaskAmount) : radialMask(vMaskUv);
  mainColor.a *= mask;
  gl_FragColor = mainColor * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : straightMaskPass ? `
  // The original straight pass selects the texture mask at MaskRef 1 and applies it to alpha only.
  float mask = _MaskRef >= 1.0
    ? mix(1.0, selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r, _MaskAmount)
    : radialMask(vMaskUv);
  mainColor.a *= mask;
  gl_FragColor = mainColor * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : straightMainPass ? `
  gl_FragColor = mainColor * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : !usesRamp ? `
  vec2 maskUv = vMaskUv;
  ${maskDisplacement ? `
  float maskShift = clamp(selectChannel(texture2D(_MaskDs, vMaskDsUv), _MaskDsChannel).r, 0.0, 1.0);
  maskUv -= maskShift * _MaskDsAmount * vec2(_MaskDsU, _MaskDsV);
  ` : ""}
  ${subMaskDisplacement ? `
  vec4 mask = selectChannel(texture2D(_Mask, maskUv), _MaskChannel);
  mainColor *= mix(vec4(1.0), mask, _MaskAmount);
  ` : tripleDisplacementMask ? `
  vec4 mask = selectChannel(texture2D(_Mask, maskUv), _MaskChannel);
  mainColor *= mix(vec4(1.0), mask, _MaskAmount);
  ` : dualDisplacementMask ? `
  // MaskRef 1 uses the selected mask channel as a scalar multiplier.
  float mask = selectChannel(texture2D(_Mask, maskUv), _MaskChannel).r;
  mainColor *= mix(1.0, mask, _MaskAmount);
  ` : mainMaskPass ? `
  if (_MaskRef >= 1.0) {
    vec4 mask = selectChannel(texture2D(_Mask, maskUv), _MaskChannel);
    mainColor = mix(mainColor, mainColor * mask, _MaskAmount);
  } else {
    mainColor *= radialMask(maskUv);
  }
  ` : ""}
  float gain = _TintColor.a * _Intensity * vSourceColor.a;
  gl_FragColor = mainColor * vec4(_TintColor.rgb * vSourceColor.rgb, _BlendFactor) * gain${mainMaskPass || pmaSubPass || maskDisplacement || subDisplacement || displacedPlainPass ? " * sourceGlobalOpacity()" : ""};
  ` : `
  ${straightDisplacedRampMaskDissolve ? "mainColor.a *= mix(1.0, selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r, _MaskAmount);" : ""}
  vec3 inputColor = clamp(mainColor.rgb, vec3(_InputBlack), vec3(_InputWhite));
  vec3 ramp = texture2D(_RampTex, vec2(dot(inputColor, luminance) / clamp(_RampRange, 0.01, 5.0), 1.0 - _RampOffset)).rgb;
  vec3 rgb = mix(inputColor, mix(inputColor * ramp, ramp, _ReGrading), _ColorRampAmount);
  ${radialRampPass ? `
  gl_FragColor = vec4(rgb, mainColor.a * radialMask(vMaskUv)) * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : unmaskedRampDissolvePass ? `
  float dissolveSample = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, luminance);
  float distanceFromDissolve = dissolveSample - _DissolveAmount;
  float dissolve = step(0.0, distanceFromDissolve);
  ${straightRampDissolvePass ? `
  float edge = dissolve - step(step(0.001, _DissolveAmount) * _DissolveEdgeSize, distanceFromDissolve);
  if (_SoftDissolve == 1.0) {
    dissolve = softDissolve(dissolveSample, distanceFromDissolve);
    edge = 0.0;
  }
  vec3 edgeColor = _DissolveEdgeColor.rgb * mainColor.a * edge;
  // Original straight-alpha pass uses EdgeBlend 0 for replacement and 1 for addition.
  float replaceEdge = step(clamp(mainColor.a - edge, 0.0, 1.0), edge);
  rgb = _DissolveEdgeBlend == 1.0 ? rgb + edgeColor : mix(rgb, edgeColor, replaceEdge);
  ` : pmaRampDissolvePass ? `
  float edge = dissolve - step(step(0.001, _DissolveAmount) * _DissolveEdgeSize, distanceFromDissolve);
  float replaceEdge = step(clamp(mainColor.a - edge, 0.0, 1.0), edge);
  rgb = mix(rgb, _DissolveEdgeColor.rgb * mainColor.a * edge, replaceEdge);
  ` : ""}
  float alpha = mainColor.a * dissolve;
  ${pmaRampDissolvePass ? `
  float gain = _TintColor.a * _Intensity * vSourceColor.a * alpha * sourceGlobalOpacity();
  gl_FragColor = vec4(rgb * _TintColor.rgb * vSourceColor.rgb, _BlendFactor) * gain;
  ` : `
  gl_FragColor = vec4(rgb, alpha) * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  `}
  ` : pmaSubRampPass || pmaDisplacedRampMask || subRampDissolvePass ? `
  vec4 mask = selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel);
  vec4 color = vec4(rgb, mainColor.a) * ${pmaDisplacedRampMask || pmaSubRampPass || maskedSubRampDissolvePass
    ? "(_MaskRef < 1.0 ? vec4(radialMask(vMaskUv)) : mix(vec4(1.0), mask, _MaskAmount))"
    : "mix(vec4(1.0), mask, _MaskAmount)"};
  ${pmaRampMaskDissolvePass ? `
  float dissolveSample = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, luminance);
  color = applyPmaDissolve(color, dissolveSample);
  ` : ""}
  float gain = _TintColor.a * _Intensity * vSourceColor.a * sourceGlobalOpacity();
  gl_FragColor = color * vec4(_TintColor.rgb * vSourceColor.rgb, _BlendFactor) * gain;
  ` : straightSubRampPass ? `
  float mask = selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r;
  gl_FragColor = vec4(rgb, mainColor.a * mix(1.0, mask, _MaskAmount)) * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : straightRampOnlyPass ? `
  gl_FragColor = vec4(rgb, mainColor.a) * _TintColor * vSourceColor * _Intensity * sourceGlobalOpacity();
  ` : rampOnlyPass ? `
  float gain = _TintColor.a * _Intensity * vSourceColor.a;
  gl_FragColor = vec4(rgb * _TintColor.rgb * vSourceColor.rgb, mainColor.a * _BlendFactor) * gain * sourceGlobalOpacity();
  ` : rampDissolvePass ? `
  vec4 mask = _MaskRef == 0.0 ? vec4(radialMask(vMaskUv))
    : mix(vec4(1.0), selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel), _MaskAmount);
  vec4 color = vec4(rgb, mainColor.a) * mask;
  float dissolve = dot(selectChannel(texture2D(_Dissolve, vDissolveUv), _DissolveChannel).rgb, luminance);
  color = applyPmaDissolve(color, dissolve);
  float gain = _TintColor.a * _Intensity * vSourceColor.a * sourceGlobalOpacity();
  gl_FragColor = color * vec4(_TintColor.rgb * vSourceColor.rgb, _BlendFactor) * gain;
  ` : `
  float mask = ${pmaRampMaskPass ? "_MaskRef < 1.0 ? radialMask(vMaskUv) : " : ""}
    mix(1.0, selectChannel(texture2D(_Mask, vMaskUv), _MaskChannel).r, _MaskAmount);
  // Original color-ramp mask fragment, texture mask and full FX opacity.
  float gain = _TintColor.a * _Intensity * vSourceColor.a * mask;
  ${pmaRampMaskPass ? "if (_MaskRef < 1.0) gain *= sourceGlobalOpacity();" : ""}
  gl_FragColor = vec4(rgb * _TintColor.rgb * vSourceColor.rgb, mainColor.a * _BlendFactor) * gain;
  `}
  `}
}`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D",
      ...(maskDissolvePass || mainMaskPass || subMaskPass || maskDisplacement || dualDisplacementMask || straightDisplacedRampMaskDissolve || (usesRamp && !rampOnlyPass && !unmaskedRampDissolvePass) ? { _Mask: "sampler2D" as const } : {}),
      ...(usesSub ? { _SubTex: "sampler2D" as const } : {}),
      ...(mainDisplacement ? { _MainDs: "sampler2D" as const } : {}),
      ...(maskDisplacement ? { _MaskDs: "sampler2D" as const } : {}),
      ...(subDisplacement ? { _SubDs: "sampler2D" as const } : {}),
      ...(usesRamp ? { _RampTex: "sampler2D" as const } : {}),
      ...(dissolvePass ? { _Dissolve: "sampler2D" as const } : {}) },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, ...(pmaSubMaskDissolvePass || usesSecondarySubUv || streamMaskDissolvePass || secondaryMainUv ? { aUv1: 2 as const } : {}),
      ...(fullMaskStreams ? { aParticleData: 3 as const } : {}),
      ...(projectsWorldUv ? { aNormal: 3 as const } : {}) },
    sourcePrograms: pmaStreamMaskDissolvePass ? ["dbef3c069d5247eb22e4d6fa67925197438b361cee808eef63c0b838deec322a",
      "4a04e24ec1aeb07ab7ddd99cc38b47c8ce53ec27546ed91111a7eddcc26a775f"]
      : straightMainPass ? ["4a0bb1ed551b416bf8403c3b96e21bb25908b1ff3f78703cdf8c46da50eacc2e",
      "f665d41e9d7753977bcc6ad586a5dbcc38398dc0e0d4ed1bc4e95b91be75e79b"]
      : displacedPlainPass ? ["7eac9b1079fecfe47fd6cebfa819a70a94f10d9a6463d6d8b745812083535fb0",
        "b82dca98d14f43d2df7b9a949327b09fcbe2645b3c322d08d6e57ff928e0afac"]
      : plainPass ? ["4a0bb1ed551b416bf8403c3b96e21bb25908b1ff3f78703cdf8c46da50eacc2e",
      "ee4fc2da65cb46e6544de092e22e0f894554ed82864a4d547e47ede4e7f7044d"]
      : pmaSubPass ? ["49a93c30e11bc6b90116f78bc0e42c08b73ed4b8bb8867eff7680094022be4f3",
        "2fb4ba2640e86325bd387042e6d1411929e7622e715f55682c8066c521da76e4"]
      : radialSubMaskPass ? ["04e61b6de3f8a2cd9fa36498c54974386593904807de62776d6cba947db204a2",
        "69928f8441a1fad6a8576e7657a207d31638ce39c7dd7f118a4217eea5957d00"]
      : subMaskDisplacement ? ["777c89fedaab96f3ba07b2efe4f7d7152e67a21f2fa39036e90bcd59a9a37fc0",
        "4fbbe9498baf404b3aa7036770d4e6b7fd3e305d3876d049331c7aa2c1be691e"]
      : displacedMainAndMask ? ["081732c4e1be32b13103e27db144980cf6956ea00d844c549e5ea24c106d41e2",
        "65af5924a2ff1f18202361ea7d8d3072c9350675bd76ba5e4aeac0f49d981c1e"]
      : displacedMaskUv ? ["d3896fd5a730e15fb09ac783ad5e168468d24ce959d20234625307cde13193d5",
        "dcf4c2171751c32dcf471f928521a04dc5376d5828f78b735d9f1fd8dbdf5f55"]
      : straightDisplacedMask ? ["a242bc2db3798a2f46eac91a85b06ff18820d61e53c4719f3eb8580bf6dc0f3e",
        "f393aa566369b96fc8c49711bbfc8bb6f18b6860b30732668b3ad69fe5cdfe0d"]
      : displacedMaskPass ? ["a242bc2db3798a2f46eac91a85b06ff18820d61e53c4719f3eb8580bf6dc0f3e",
        "0de70fe563e4156d43c83f6d45db466f2ac34f083a4e24da704f1b5575921e19"]
      : displacedSubPass ? ["2042338366bb5cac49413a9935f31163ecbdf8cc77a2989b33284ce96cd040c3",
        "5984518411ad7ddd905de6d8e8c94a3eb26a7733476ad917f3727d1901e6d5b9"]
      : straightDisplacedSubMask ? ["8a5003a4f8729b16be076676c4524203cfd424b88645cb3c2f1307c83cd11a9b",
        "accb69b9bc07e19f3af8da1474c43a87a45d5e0f681ade49f2717043f7a97d87"]
      : displacedSubMask ? ["8a5003a4f8729b16be076676c4524203cfd424b88645cb3c2f1307c83cd11a9b",
        "4357dcde81bd38f65ed5b756dcd818ce8fca8a2817bc7badf35f7b12901a698b"]
      : mainMaskPass ? ["1e8cec7c5881d284816acd0f6f45c014febd78e78fbd788365d7a02358ca1d24",
        "ff8bdcdf2da6fb31c3917c205bd05e66cb222442869322e01c26cab0028f96b6"]
      : straightMaskPass ? ["1e8cec7c5881d284816acd0f6f45c014febd78e78fbd788365d7a02358ca1d24",
        "2186face13d270c1f9ed8f5dbd6c570ff00316005f5ccd84b6a1f1a90284dd2f"]
      : radialRampPass ? ["dc59c25928bf554376d33a2cbfb3f0d0b88a741924e02f5b6fe998443f8547fe",
        "28adceeff6405d4582ab70c3926c1d8d3c622202de9c52b58804e14b08b0650a"]
      : dualDisplacedMaskDissolve ? ["d91e004b2128165a124e79b1d429af74ff86b7bd1ce4316d374e71484270cc57",
        "8d0fac8e2cf84118abffaf54c55460d56bae5a8da8b57326241c92927685d8c2"]
      : displacedSubMaskDissolve ? ["8d6401e316699a4c5c812335666d9055021e8096a5e212012fb2651aad0d9a88",
        "68999270b6ddb8d26a775b26e1102f57deadcb13a65f0b4729556c4b009dee90"]
      : dualDisplacedSubDissolve ? ["e13481019b42290c3072cdea0e0794f6fb8bdd6ef4ab3ca90973ab7843b9a4a1",
        "e9116766dd7f60bfcf6c07a96c2d6a240cce1ed3fbc67e446a68280759d0edb9"]
      : displacedSubDissolve ? ["0b601f374c3e2862c359e9c4803f9baef59c2c843f3bd1c656831b3c14c5e7ca",
        "2f15c4d8c26bbf60cae618b048a5bd2125a71e9fa0120f00f5228c0412b0b9a8"]
      : displacedMainAndMaskDissolve ? ["6202a226c54259b78f3323766b40a1bf702e4d34c72af4e177835b9af3f097b6",
        "8bbc16781ab58e0fa5eac15c8d5e4a2fc13bed318477381a1e3862f586bd9bec"]
      : displacedSubUvMaskDissolve ? ["8b4ce5840213acf21fea5e810a07c5aaac16a40025bee41cee993dec94db27e9",
        "1c1cc55bea2537109038c2f5ea727dddf118a39b6bc38f9e08f0fc1bbb2eba0e"]
      : tripleDisplacementMask ? ["326a5edcf007ac7a6ab75943b6f69801984a97e2e9243f6e00deaeaa902614b5",
        "191a1a004efaea9c6324685d5d29c86b3891d261307a279d41bee70e95ab8e07"]
      : dualDisplacementMask ? ["dce9c19e7b450876623b30ff20c9def26623559c9fe9322d37bfcfd302065246",
        "81e21841b0bd71ad23b45bc55926cc225d3a1a9ae42136661aa28590573c4df6"]
      : subDisplacement ? ["a4071b972b8be98e2381522cc793b9a2b1a41c6a3f3d38d952f9a2ef80c5e7ea",
        "2f79bbc53b8c426c34e1d8e5732126214d4bda7e4a2f7156c6eee44511cdd1f5"]
      : pmaSubMaskDissolvePass ? ["c26ae6907e147ece0fc40dd5de8541d48ab50efff1e8db355c591159e6e76733",
        "9ad12b5cc63a439cd20539de81f389339c3944f8fd00890e7939b37297a53d83"]
      : straightSubDissolve ? ["0817f3ce07b737f2b2b8508103877846a13ffaa168e2bbc619a3df398ce55cc2",
        "918493cd0d34a8f07c74dee57baeb528b4960c373c285e99350754c34d248914"]
      : subDissolvePass ? ["0817f3ce07b737f2b2b8508103877846a13ffaa168e2bbc619a3df398ce55cc2",
        "aad61051664170d194e1176c7d0910d9e167876ee99bbb34b7d08886e8b57f81"]
      : subMaskPass ? ["04e61b6de3f8a2cd9fa36498c54974386593904807de62776d6cba947db204a2",
        "8c66d44de8f426cab01ad89d665220c95809b445437da8b20a4d7529880dd571"]
      : displacedDissolve ? ["3db77b3bd6bf29e92d9b2abae69c3af6f4d7f2b515c32e4ef1e0ee2ddaf646b7",
        "184eeff1bea463eb2808d15749f1fbee187512c00f7f69e3fec6dbf0d60b1d23"]
      : solidDissolvePass ? ["bc0daf3449d58a3de5773bb2a7485b733cf652de805592712042a94340bc5452",
        "21a13aaf3c0a600e098a2f47708b750a0b879b6a365ca74703cee59a428789d4"]
      : plainDissolvePass ? ["438a88ab0229617437f7d37c3f6937d32e3684913ab41bdf599413ee1afa93f5",
        shaderName === mainDissolve ? "12d7fc4a2ee0594b32925123f998ae34c06cd47d74983d65d0fdfb29e7c58ede"
          : "b371216e1ad2bf1d73504cc19f3f33da8058fceb330681e1908f7c1aea57e55b"]
      : pmaSubRampPass ? ["4334a8b619ce986704da27bacb1e498690b4206b3403ef551cf3356cdb33f9a9",
        "132c42c9b4be9053036c196786360aaadd66eaecffff6f50e656edd884ea1f8f"]
      : shaderName === subColorRampMask ? ["4334a8b619ce986704da27bacb1e498690b4206b3403ef551cf3356cdb33f9a9",
        "f3eaa4c09ce6d4052f52fffffed39afcd81c6c0ebf279e1f8f388f261b541c17"]
      : displacedSubRampPass ? ["a75ec31437f374a9f6f5e43978eed6ae68be69bad42459250b60d80de92a1026",
        "5c847d67b6646b328b2fc9333f835c1705099202b18688c1daab91f7a458db14"]
      : pmaDisplacedSubRampPass ? ["a75ec31437f374a9f6f5e43978eed6ae68be69bad42459250b60d80de92a1026",
        "fa71860871f94fb0444f4f61f6818ebdda0b18b1f2df95669df79ad141842f55"]
      : displacedRampDissolvePass ? ["6301898b3dd8be2377b6f26bc721d646254122d0ca891092fa93f6ceaed52b0f",
        "9b449698fbf30cf25deda656e82106110a1222fc8fbfb609047aa8f08172cdfe"]
      : dualDisplacedSubRampDissolve ? ["423c944ba202be43f4789337ae2ff9acc81d09d74a0a55cd8806f91e7759cd4c",
        "179a74945f9cacd10ce8b356cb474f3f692715bbd5bfe311530f174ab14e25f1"]
      : unmaskedSubRampDissolvePass ? ["8f0ed259f4d63b04750b9ade0371194d854e7aa92291c7c2982d6f8e04a39ace",
        "d3aea6c1bea27de4034c76f644808750b9bdfd9aaef725d563359ebdd6cd7b0e"]
      : maskedSubRampDissolvePass ? ["e35f010e041824398e9f71b5e00c865baeb9b5b09ab35a55390eb4a5d80e2cc7",
        "f7e7fda77771d214dbaf57c25ae6437f09a3a3ed41e712915e9e52bacaa812f3"]
      : pmaDisplacedRampPass ? ["df1883c8fada4123471329eb323de1cf2d7eecbd38ebc2e83ad334f528f3b404",
        "71e170edaf501e926d7458bd76f7de25e6d883982f6d498f4000640aabb2cb47"]
      : straightDisplacedRampMaskDissolve ? ["6301898b3dd8be2377b6f26bc721d646254122d0ca891092fa93f6ceaed52b0f",
        "e70d7fa514619c3474dadeaf247ef2e158792bb867ab91d2343d2a0812f42e9b"]
      : mainDisplacement ? ["4963511f6bef880c24e8132096cee0b2c053385029a847fffc865239618194b7", straightDisplacedDissolve
        ? "9e6de953f0204b00fac0d90171fc8bc9748866f1e6c1f845100ee7364c142645"
        : "89fde6b5d7ab5450a9f2df44716519d95eba7023e40bc2f92ac53b423106109d"]
      : streamMaskDissolvePass ? ["3a959349e3e4ce3f13231a140a0d970e351331e316743f0b5f687bc74308078a",
        "e0a2676cac9186647c54670a5e06f4b57a5be369e525fc8f6da1cbba0ea0196f"]
      : displacedMaskUvDissolve ? ["887481ae03d8baaef91f0114e455f4a6a9afa3c3ad652bf12b57a77146905b5c",
        "2ea81017245d4bf479b1f44659b71b08d88ab6482597b24e2224f09b204d4bad"]
      : maskDissolvePass ? ["b30d46d182244cd034836f05d0495eda1acc6ea0641c724bc2a3cf7423e6240c", straightDissolve
        ? "9f1f3cf0b8816140eee3d0223edcfeff89fe61cf411cfabf1b090ad986f3dc2e"
        : "90ee23eaaed4443bd2f8b09a9a6e25256027e4020c646fdeabaebe612b62a4c2"]
      : straightRampOnlyPass ? ["4a0bb1ed551b416bf8403c3b96e21bb25908b1ff3f78703cdf8c46da50eacc2e",
        "c724fe69eee1dba49a57fcb01d8fce96e430107ecb705ddc931c146a59cc8aad"]
      : rampOnlyPass ? ["4a0bb1ed551b416bf8403c3b96e21bb25908b1ff3f78703cdf8c46da50eacc2e",
        "3740e124b733db1631df23d7ce591ebfc4065ed8886eb3ab90c952e226d19cf8"]
      : straightRampDissolvePass ? ["978c36355dc84fc745081579342af2dfa28f1a00eebc7dc7900a06cf691cd0ef",
        "82e605a8441b8cec73bead70837edbdfef04e803ad64812e86bab3a15b253b61"]
      : pmaRampDissolvePass ? ["978c36355dc84fc745081579342af2dfa28f1a00eebc7dc7900a06cf691cd0ef",
        "88b73a832abbd6cfa9cbe03dc149d02a88bd6552f2afad2a365ac81a17fb417c"]
      : rampDissolvePass ? ["9955bd0085f9ca0520a031b30dc6362dd1c55461fcb6abaa5c85f67a61c409d0",
      "92f1357c223deac855185fefb73b8c4ce357f42fe5c7bbf838aa93517b528271"]
      : ["dc59c25928bf554376d33a2cbfb3f0d0b88a741924e02f5b6fe998443f8547fe",
        "8f8e6eee9e84ef193c40af51b1848421ca1b0adb56f9aea9fb8de1cb4bc43c4b"],
    renderState: { ...commonState, defaultSourceBlend: straightDissolve || straightRampDissolvePass || straightRampOnlyPass || straightMainPass
      || (usesRadialMask && !radialSubMaskPass && !pmaDisplacedRampMask && !displacedPmaMaskDissolve && !displacedMainAndMask) || subMaskPass || straightSubRampPass ? 5 : 1,
      defaultDestinationBlend: straightDissolve || straightMainPass || straightRampOnlyPass || straightDisplacedRampMaskDissolve || (usesRadialMask && !radialSubMaskPass && !pmaDisplacedRampMask && !displacedPmaMaskDissolve && !displacedMainAndMask)
        || straightSubRampPass ? 1 : 10 },
  };
  if (shaderName === characterUiParticlePmaShader && !keywords.length) return {
    shaderName,
    vert: particleVertex,
    frag: `precision highp float;
uniform sampler2D _MainTex;
uniform vec4 _TintColor;
varying vec4 vSourceColor;
varying vec2 vUv0;
varying vec2 vStream;
void main() {
  vec4 color = vec4(vSourceColor.rgb, vStream.y) * (vSourceColor.a * vStream.x);
  gl_FragColor = texture2D(_MainTex, vUv0) * _TintColor * color;
}
`,
    requiredUniforms: { uObjectToWorld: "mat4", uViewProjection: "mat4", _MainTex: "sampler2D", _MainTex_ST: "vec4", _TintColor: "vec4" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2 },
    sourcePrograms: ["cab-7d88f6e8e8dc8c3ad2408947cbebf8b8:2002214714096884584", "fragment-3"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
  if (shaderName !== "NKC/NKC_FX_SPRITE" && shaderName !== "NKC/NKC_PTC_PMA") {
    throw new Error(`Unsupported character effect shader: ${shaderName}`);
  }
  const unsupported = keywords.filter((keyword) => shaderName !== "NKC/NKC_FX_SPRITE"
    || keyword !== "ETC1_EXTERNAL_ALPHA");
  if (unsupported.length) throw new Error(`Unsupported ${shaderName} keywords: ${unsupported.join(", ")}`);
  if (shaderName === "NKC/NKC_FX_SPRITE") {
    const externalAlpha = keywords.includes("ETC1_EXTERNAL_ALPHA");
    return {
      shaderName,
      vert: spriteVertex,
      frag: spriteFragment(externalAlpha),
      requiredUniforms: {
        ...commonUniforms, _Color: "vec4", _Flip: "vec2",
        ...(externalAlpha ? { _AlphaTex: "sampler2D" as const, _EnableExternalAlpha: "float" as const } : {}),
      },
      attributes: { aPosition: 3, aColor: 4, aUv0: 2 },
      sourcePrograms: externalAlpha ? ["NKC_NKC_FX_SPRITE-3", "NKC_NKC_FX_SPRITE-9"]
        : ["NKC_NKC_FX_SPRITE-2", "NKC_NKC_FX_SPRITE-8"],
      renderState: { ...commonState, defaultSourceBlend: 5, defaultDestinationBlend: 1 },
    };
  }
  return {
    shaderName,
    vert: particleVertex,
    frag: particleFragment,
    requiredUniforms: { ...commonUniforms, _MainTex_ST: "vec4", _BypassStream: "float", _PMA: "float" },
    attributes: { aPosition: 3, aColor: 4, aUv0: 2, aUv1: 2 },
    sourcePrograms: ["NKC_NKC_PTC_PMA-1", "NKC_NKC_PTC_PMA-3"],
    renderState: { ...commonState, defaultSourceBlend: 1, defaultDestinationBlend: 10 },
  };
}

/** Numerical references for source-program regression, before framebuffer blending. */
export function evaluateCharacterEffectOpacity(uniforms: CharacterEffectOpacityUniforms): number {
  const transparency = uniforms._FxGlobalTransparencyEnemy + uniforms._IsMine
    * (uniforms._FxGlobalTransparency - uniforms._FxGlobalTransparencyEnemy);
  const opacity = 1 - transparency;
  return opacity + uniforms._BypassFGO * (1 - opacity);
}

export function evaluateCharacterEffectSpriteVertexColor(
  sourceColor: EffectShaderVec4,
  tint: EffectShaderVec4,
): EffectShaderVec4 {
  return [
    sourceColor[0] * tint[0] * tint[3], sourceColor[1] * tint[1] * tint[3],
    sourceColor[2] * tint[2] * tint[3], sourceColor[3] * tint[3],
  ];
}

export function evaluateCharacterEffectSpriteFragment(
  texture: EffectShaderVec4,
  varyingColor: EffectShaderVec4,
  uniforms: CharacterEffectOpacityUniforms,
  externalAlpha?: { readonly red: number; readonly _EnableExternalAlpha: number },
): EffectShaderVec4 {
  const opacity = evaluateCharacterEffectOpacity(uniforms);
  const alpha = texture[3] + (externalAlpha ? externalAlpha._EnableExternalAlpha * (externalAlpha.red - texture[3]) : 0);
  return [
    2 * texture[0] * varyingColor[0] * opacity,
    2 * texture[1] * varyingColor[1] * opacity,
    2 * texture[2] * varyingColor[2] * opacity,
    Math.max(0, Math.min(1, 2 * alpha * varyingColor[3])) * opacity,
  ];
}

export function evaluateCharacterEffectParticleFragment(
  texture: EffectShaderVec4,
  color: EffectShaderVec4,
  sourceUv1: EffectShaderVec2,
  uniforms: CharacterEffectParticleUniforms,
): EffectShaderVec4 {
  const streamX = sourceUv1[0] + uniforms._BypassStream * (1 - sourceUv1[0]);
  const streamY = sourceUv1[1] + uniforms._BypassStream * (1 - sourceUv1[1]);
  const opacity = evaluateCharacterEffectOpacity(uniforms);
  return [
    (color[0] + uniforms._PMA * (streamX * color[0] * color[3] - color[0])) * texture[0] * opacity,
    (color[1] + uniforms._PMA * (streamX * color[1] * color[3] - color[1])) * texture[1] * opacity,
    (color[2] + uniforms._PMA * (streamX * color[2] * color[3] - color[2])) * texture[2] * opacity,
    (color[3] + uniforms._PMA * (streamY * streamX * color[3] - color[3])) * texture[3] * opacity,
  ];
}
/** Unity SpriteRenderer's native UNorm8 color stream, before the source shader.
 * CharacterSpriteColorProbe: 782 original D3D11/Gamma float-framebuffer samples.
 * Both float operations matter at byte boundaries; managed Color32 rounding differs.
 */
export function nativeCharacterSpriteVertexColor(value: number): number {
  const f = Math.fround;
  const clamped = Math.max(0, Math.min(1, f(value)));
  return f(Math.floor(f(f(clamped * 255) + 0.5)) / 255);
}
