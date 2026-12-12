import type { EffectGeometry } from './characterSpineEffectMesh';
import type { CharacterEffectShader } from './characterSpineEffectShaders';

type V4 = readonly [number, number, number, number];
export type CharacterEffectTextFont = {
  readonly id: string; readonly texture: string; readonly material: string;
  readonly face: { readonly pointSize: number; readonly scale: number; readonly ascent: number; readonly descent: number; readonly lineHeight: number };
  readonly atlas: readonly [number, number]; readonly padding: number;
  readonly characters: Readonly<Record<string, { readonly glyph: number; readonly scale: number }>>;
  readonly glyphs: Readonly<Record<string, { readonly metrics: readonly [number, number, number, number, number]; readonly rect: readonly [number, number, number, number]; readonly scale: number }>>;
};
export type CharacterEffectTextSource = {
  readonly componentId: string; readonly randomId: string;
  readonly fonts: readonly CharacterEffectTextFont[];
  readonly lists: readonly (readonly { readonly value: string; readonly weight: number }[])[];
  readonly settings: { readonly fontSize: number; readonly characterSpacing: number; readonly wordSpacing: number;
    readonly lineSpacing: number; readonly paragraphSpacing: number; readonly width: number; readonly height: number;
    readonly pivot: readonly [number, number]; readonly horizontal: 2; readonly vertical: 256 | 512; readonly orthographic: false;
    readonly axisHolderY: 0 };
};
const f = Math.fround, add = (a: number, b: number) => f(f(a) + f(b)), mul = (a: number, b: number) => f(f(a) * f(b));

/** NKC_FX_TMPRO_RANDOM_TEXT.Choose: original float sum, Random.value and subtract walk. */
export function characterEffectRandomText(source: CharacterEffectTextSource, random: () => number) {
  return source.lists.map(list => {
    if (!list.length || list.some(entry => !Number.isFinite(entry.weight) || entry.weight <= 0)) throw new Error('Invalid original world text weights');
    const sample = random();
    if (!Number.isFinite(sample) || sample < 0 || sample > 1) throw new Error('Invalid original text random value');
    let remaining = mul(sample, list.reduce((sum, entry) => add(sum, entry.weight), 0));
    for (const entry of list) { if (remaining < entry.weight) return entry.value; remaining = f(remaining - entry.weight); }
    return list[list.length - 1].value;
  }).join('');
}

/** Original unlit, non-bold SDF GetPadding, with no underlay/glow/extra padding. */
export function characterEffectTextPadding(properties: Readonly<Record<string, number | readonly number[]>>) {
  const n = (key: string) => Number(properties[key]);
  const gradient = n('_GradientScale'), amount = Math.max(1, add(add(add(Math.max(n('_WeightNormal'), n('_WeightBold')) / 4, n('_FaceDilate')), n('_OutlineWidth')), n('_OutlineSoftness')));
  const ratio = f(f(gradient - 1) / mul(gradient, amount));
  const spread = add(add(mul(n('_OutlineWidth'), ratio), mul(n('_OutlineSoftness'), ratio)), mul(n('_FaceDilate'), ratio));
  return { ratio, padding: add(mul(Math.min(1, spread), gradient), 1.25) };
}

type Letter = { code: number; color: V4; font: CharacterEffectTextFont; fontIndex: number; glyph: CharacterEffectTextFont['glyphs'][string]; scale: number; advance: number; ascender: number; descender: number };
const cache = new WeakMap<CharacterEffectTextSource, Map<string, readonly { material: string; geometry: EffectGeometry }[]>>();

/** Authored fixed-size, centered/top world TMP. All sourced choices fit the original rect;
 * this path rejects strings needing an unimplemented wrapping/rich-text branch. */
export function characterEffectTextGeometry(source: CharacterEffectTextSource, value: string) {
  let layouts = cache.get(source); if (!layouts) cache.set(source, layouts = new Map());
  const cached = layouts.get(value); if (cached) return cached;
  const s = source.settings;
  if (s.orthographic !== false || s.horizontal !== 2 || (s.vertical !== 256 && s.vertical !== 512) || s.axisHolderY !== 0
    || !(s.width > 0 && s.height > 0 && s.fontSize > 0) || source.fonts.length !== 2) throw new Error('Unsupported original world TMP layout');
  const em = mul(mul(s.fontSize, .01), .1), spacing = mul(s.characterSpacing, em);
  const rows: Letter[][] = [[]], white: V4 = [1, 1, 1, 1]; let color = white;
  for (let i = 0; i < value.length;) {
    const rest = value.slice(i), tag = /^<#([0-9a-f]{6})>/i.exec(rest);
    if (tag) { color = [0, 2, 4].map(offset => parseInt(tag[1].slice(offset, offset + 2), 16) / 255).concat(1) as unknown as V4; i += tag[0].length; continue; }
    if (rest.startsWith('</color>')) { color = white; i += 8; continue; }
    if (rest.startsWith('<br>')) { rows.push([]); i += 4; continue; }
    const code = value.codePointAt(i)!; i += code > 65535 ? 2 : 1;
    if (code === 10) { rows.push([]); continue; }
    if (code === 13) continue;
    if (rest.startsWith('<') && /^<\/?[a-z#][^>]*>/i.test(rest)) throw new Error('Unsupported authored world text tag');
    const fontIndex = source.fonts.findIndex(font => Boolean(font.characters[code]));
    if (fontIndex < 0) throw new Error(`Original world text glyph missing: ${code}`);
    const font = source.fonts[fontIndex], ch = font.characters[code], glyph = font.glyphs[ch.glyph];
    if (!glyph) throw new Error('Original world text glyph index missing');
    const scale = mul(mul(mul(f(s.fontSize / font.face.pointSize), font.face.scale), .1), mul(ch.scale, glyph.scale));
    const advance = add(add(mul(glyph.metrics[4], scale), spacing), code === 32 ? mul(s.wordSpacing, em) : 0);
    rows[rows.length - 1].push({ code, color, font, fontIndex, glyph, scale, advance, ascender: mul(font.face.ascent, scale), descender: mul(font.face.descent, scale) });
  }
  const primary = source.fonts[0], primaryScale = mul(mul(f(s.fontSize / primary.face.pointSize), primary.face.scale), .1);
  const lineGap = mul(f(primary.face.lineHeight - f(primary.face.ascent - primary.face.descent)), primaryScale);
  const metrics = rows.map(row => ({ ascent: Math.max(...row.map(c => c.ascender), 0), descent: Math.min(...row.map(c => c.descender), 0), width: f(row.reduce((sum, c) => add(sum, c.advance), 0) - (row.length ? spacing : 0)) }));
  if (metrics.some(line => line.width > s.width)) throw new Error('Original world text requires an unsupported wrap');
  const groups = new Map<number, { material: string; geometry: EffectGeometry }>();
  if (s.vertical === 512 && rows.length !== 1) throw new Error('Original middle world text requires a single sourced line');
  let baseline = s.vertical === 512
    ? f(mul(.5 - s.pivot[1], s.height) - f(add(metrics[0].ascent, metrics[0].descent) / 2))
    : f(mul(1 - s.pivot[1], s.height) - metrics[0].ascent);
  rows.forEach((row, line) => {
    if (line) baseline = f(baseline - add(add(add(f(-metrics[line - 1].descent), metrics[line].ascent), lineGap), add(mul(s.lineSpacing, em), mul(s.paragraphSpacing, em))));
    let origin = f(mul(.5 - s.pivot[0], s.width) - metrics[line].width / 2);
    for (const c of row) {
      const [width, height, bearingX, bearingY] = c.glyph.metrics, [gx, gy, gw, gh] = c.glyph.rect, pad = c.font.padding;
      if (width > 0 && height > 0 && c.code !== 32) {
        let group = groups.get(c.fontIndex);
        if (!group) { group = { material: c.font.material, geometry: { name: 'Original live world TMP glyphs', texture: c.font.texture, positions: [], uv: [], uv1: [], colors: [], indices: [] } }; groups.set(c.fontIndex, group); }
        const g = group.geometry, start = g.positions.length;
        const left = add(origin, mul(f(bearingX - pad), c.scale)), top = add(baseline, mul(add(bearingY, pad), c.scale));
        const right = add(left, mul(add(width, mul(pad, 2)), c.scale)), bottom = f(top - mul(add(height, mul(pad, 2)), c.scale));
        g.positions.push([left, bottom, 0], [left, top, 0], [right, top, 0], [right, bottom, 0]);
        const u0 = (gx - pad) / c.font.atlas[0], u1 = (gx + gw + pad) / c.font.atlas[0], v0 = (gy - pad) / c.font.atlas[1], v1 = (gy + gh + pad) / c.font.atlas[1];
        g.uv.push([u0, v0], [u0, v1], [u1, v1], [u1, v0]); g.uv1!.push(...Array.from({length: 4}, () => [0, c.scale])); g.colors!.push(...Array.from({length: 4}, () => Array.from(c.color)));
        g.indices.push(start, start + 1, start + 2, start + 2, start + 3, start);
      }
      origin = add(origin, c.advance);
    }
  });
  const result = [...groups.values()]; layouts.set(value, result); return result;
}

/** Source NKC_FX_AXIS_HOLDER LockY=1/Rotation.y=0 on an otherwise untilted text hierarchy. */
export function characterEffectTextWorldMatrix(world: ArrayLike<number>) {
  if ([1, 2, 4, 6, 8, 9].some(i => Math.abs(world[i]) > 1e-4)) throw new Error('Unsupported tilted world text axis holder');
  return [Math.abs(world[0]), 0, 0, 0, 0, Math.abs(world[5]), 0, 0, 0, 0, Math.abs(world[10]), 0, world[12], world[13], world[14], 1];
}

/** Original Mobile SDF DXBC vertex2 and OUTLINE_ON fragment12. The viewer's
 * orthographic projection skips the source perspective-filter branch. */
export function characterEffectTextShader(): CharacterEffectShader {
  return { shaderName: 'TextMeshPro/Mobile/Distance Field', attributes: {aPosition: 3, aUv0: 2, aUv1: 2, aColor: 4}, requiredUniforms: {},
    sourcePrograms: ['cab-19021d5cbe0fc67e804dc00b67c74d69:-9155214179205432183 vertex2 sha256:6a357f5ee88f0bb91d629817eaaa707cd846d38e98b4ba0bbe6a3ef44a7e13b6', 'cab-19021d5cbe0fc67e804dc00b67c74d69:-9155214179205432183 fragment12 sha256:8e2933e0b694fe4aacd19074bff2e608b9cb97d3bc77ca3095d63664aa04dc2e'],
    renderState: {sourceBlendProperty: '_Src', destinationBlendProperty: '_Dst', defaultSourceBlend: 1, defaultDestinationBlend: 10, blendOperation: 'add', separateAlphaBlend: false, depthTest: 'less-equal', depthWrite: false, cull: 'none'},
    vert: `attribute vec3 aPosition; attribute vec2 aUv0,aUv1; attribute vec4 aColor;
uniform mat4 uObjectToWorld,uViewProjection; uniform vec2 uTextViewport; uniform vec4 uTextColor;
uniform float _ScaleX,_ScaleY,_GradientScale,_Sharpness,_WeightNormal,_FaceDilate,_ScaleRatioA,_OutlineWidth,_OutlineSoftness,_VertexOffsetX,_VertexOffsetY;
uniform vec4 _FaceColor,_OutlineColor; varying vec2 vUv; varying vec4 vFace,vEdge,vSdf;
void main(){ vec4 clip=uViewProjection*uObjectToWorld*vec4(aPosition+vec3(_VertexOffsetX,_VertexOffsetY,0.),1.);gl_Position=clip;
vec2 pixel=vec2(clip.w)/(vec2(_ScaleX,_ScaleY)*abs(vec2(uViewProjection[0][0],uViewProjection[1][1]))*uTextViewport);
float scale=inversesqrt(dot(pixel,pixel))*abs(aUv1.y)*length(uObjectToWorld[1].xyz)*_GradientScale*(_Sharpness+1.);
scale/=1.+_OutlineSoftness*_ScaleRatioA*scale;
float weight=(_WeightNormal*.25+_FaceDilate)*_ScaleRatioA*.5;
float bias=(.5-weight)*scale-.5,outline=_OutlineWidth*_ScaleRatioA*.5*scale;
vec4 color=aColor*uTextColor;vFace=color*_FaceColor;vFace.rgb*=vFace.a;
vec4 edge=_OutlineColor;edge.a*=color.a;edge.rgb*=edge.a;vEdge=mix(vFace,edge,sqrt(min(1.,outline*2.)));
vSdf=vec4(scale,bias-outline,bias+outline,bias);vUv=aUv0;}`,
    frag: `precision highp float;uniform sampler2D _MainTex;varying vec2 vUv;varying vec4 vFace,vEdge,vSdf;
void main(){float d=texture2D(_MainTex,vec2(vUv.x,1.-vUv.y)).a*vSdf.x;
gl_FragColor=mix(vEdge,vFace,clamp(d-vSdf.z,0.,1.))*clamp(d-vSdf.y,0.,1.);}` };
}
