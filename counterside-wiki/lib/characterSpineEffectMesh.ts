import { straightMain, characterParticleLegacyRampShader, characterParticleMainShader, characterParticlePmaDisplacedMaskShader, characterParticlePmaMaskShader, characterParticleSubDissolveShader, isCharacterParticleDissolveShader, usesCharacterParticleFullStreams, usesCharacterParticleMaskMeshStreams, characterUiParticlePmaShader, getCharacterSpineEffectShader, nativeCharacterSpriteVertexColor } from "./characterSpineEffectShaders";

import { sharedSpineEffectTextureUrl } from "./spineEffectAssetUrl";

type Vec = number[];
export type EffectGeometry = {
  name: string;
  positions: Vec[];
  uv: Vec[];
  indices: number[];
  texture: string;
  colors?: Vec[];
  uv1?: Vec[];
  normals?: Vec[];
  /** Secondary particle UV and normalized age for streamed dissolve. */
  particleData?: Vec[];
  /** Custom1.zw alongside the original secondary UV and normalized age. */
  particleCustomData?: Vec[];
};
export type EffectMaterial = {
  shader: string;
  keywords: string[];
  properties: Record<string, number | Vec>;
  renderQueue: number;
  constantParticleTrailMask?: true;
  directSpineOnly?: true;
  textureBindings?: Record<string, { texture: string; scaleOffset: Vec; sourceId: string; sourceRawSha256: string }>;
};
export type EffectTexture = {
  file: string;
  width: number;
  height: number;
  filterMode: string;
  wrapMode: string;
  wrapModeV?: string;
  mipFiles?: string[];
  directSpineOnly?: true;
};
export type CharacterEffectSpriteMask = {
  readonly geometry: string;
  readonly objectToWorld: number[];
  readonly alphaCutoff: number;
};
export type CharacterEffectDraw = {
  path: string;
  beforeRig?: true;
  geometry: string;
  material: string;
  objectToWorld: Vec;
  color: Vec;
  flip: Vec;
  sortingLayerId: number;
  sortingOrder: number;
  boundsCenter: Vec;
  sourceRendererOrder: number;
  sortingFudge?: number;
  materialProperties?: Record<string, number | Vec>;
  materialTextures?: Readonly<Record<string, string>>;
  /** Live source ParticleSystem mesh, in world space; never captured geometry. */
  particleGeometry?: EffectGeometry;
  /** Live SpriteRenderer Sliced geometry in the renderer's local coordinates. */
  spriteGeometry?: EffectGeometry;
  /** Live world TMP glyphs assembled from original font metrics and atlas. */
  textGeometry?: EffectGeometry;
  sourceText?: string;
  /** Live LineRenderer ribbon in world space. */
  lineGeometry?: EffectGeometry;
  spriteMask?: { readonly interaction: 1 | 2; readonly shapes: readonly CharacterEffectSpriteMask[] };
  sortingGroups?: { path: string; sortingLayerId: number; sortingOrder: number; depth: number; sourceOrder: number }[];
};
export type CharacterEffectFrame = { time: number; draws: CharacterEffectDraw[];
  /** Original axis-aligned orthographic camera for native sorting verification. */
  sortWorldToCamera?: number[] };
export type CharacterEffectMeshAssets = {
  schemaVersion: 1;
  geometries: Record<string, EffectGeometry>;
  materials: Record<string, EffectMaterial>;
  textures: Record<string, EffectTexture>;
  sortingLayerValues?: Record<string, number>;
};
export type CharacterEffectMeshTrace = {
  schemaVersion: 1;
  kind: "native-sprite-render-trace";
  name: string;
  fps: number;
  frames: CharacterEffectFrame[];
  geometries: Record<string, EffectGeometry>;
  materials: Record<string, EffectMaterial>;
  textures: Record<string, EffectTexture>;
  source: {
    native: { projectionColumnMajor: Vec; worldToCameraColumnMajor: Vec };
  };
};

export function multiplyCharacterEffectMatrices(a: ArrayLike<number>, b: ArrayLike<number>) {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      let value = 0;
      for (let k = 0; k < 4; k++) value += a[k * 4 + row] * b[column * 4 + k];
      result[column * 4 + row] = value;
    }
  }
  return result;
}

export function inverseTransformPoint(matrix: readonly number[] | Float32Array, point: readonly number[]): [number, number, number] | undefined {
  const [a, b, c, , d, e, f, , g, h, i, , tx, ty, tz] = matrix;
  const [x, y, z] = [point[0] - tx, point[1] - ty, point[2] - tz];
  const first = [e * i - f * h, f * g - d * i, d * h - e * g];
  const determinant = a * first[0] + b * first[1] + c * first[2];
  if (!determinant || !Number.isFinite(determinant)) return undefined;
  return [
    (first[0] * x + first[1] * y + first[2] * z) / determinant,
    ((c * h - b * i) * x + (a * i - c * g) * y + (b * g - a * h) * z) / determinant,
    ((b * f - c * e) * x + (c * d - a * f) * y + (a * e - b * d) * z) / determinant,
  ];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not allocate character effect shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Character effect shader compile failed: ${error}`);
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vertex);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!program) throw new Error("Could not allocate character effect program");
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Character effect shader link failed: ${error}`);
  }
  return program;
}

function originalBlend(gl: WebGLRenderingContext, value: number) {
  // UnityEngine.Rendering.BlendMode numeric values from the original runtime.
  const modes = [gl.ZERO, gl.ONE, gl.DST_COLOR, gl.SRC_COLOR, gl.ONE_MINUS_DST_COLOR,
    gl.SRC_ALPHA, gl.ONE_MINUS_SRC_COLOR, gl.DST_ALPHA, gl.ONE_MINUS_DST_ALPHA,
    gl.SRC_ALPHA_SATURATE, gl.ONE_MINUS_SRC_ALPHA];
  if (!Number.isInteger(value) || modes[value] === undefined) throw new Error(`Unsupported native blend mode ${value}`);
  return modes[value];
}

type ReadTexture = (url: URL, signal: AbortSignal) => Promise<Blob | undefined>;

export function characterEffectTextureFiles(texture: EffectTexture) {
  return texture.directSpineOnly ? [] : [texture.file, ...(texture.mipFiles ?? [])];
}

async function readLocalTexture(url: URL, signal: AbortSignal) {
  const response = await fetch(sharedSpineEffectTextureUrl(url), { signal });
  if (!response.ok) throw new Error(`Character effect texture HTTP ${response.status}`);
  return response.blob();
}

/** Native mesh playback renderer. Scheduling and attachment belong to the unit runtime.
 * The caller owns the framebuffer, viewport, and ordering with character geometry.
 * Render into that same framebuffer to preserve the source additive/PMA blending.
 */
export async function createCharacterSpineEffectMeshRenderer(
  gl: WebGLRenderingContext,
  trace: CharacterEffectMeshAssets,
  assetBaseUrl: string,
  signal: AbortSignal,
  sourceWorldToCamera?: readonly number[],
  readTexture?: ReadTexture,
) {
  if (trace.schemaVersion !== 1) throw new Error("Unsupported character effect asset schema");
  const programs = new Map<string, WebGLProgram>();
  const cameraMaterials = new Set<string>();
  const worldCamera = sourceWorldToCamera && inverseTransformPoint(sourceWorldToCamera, [0, 0, 0]);
  const textures = new Map<string, WebGLTexture>();
  const buffers: WebGLBuffer[] = [];
  const vertex = gl.createBuffer();
  const index = gl.createBuffer();
  if (!vertex || !index) throw new Error("Could not allocate character effect geometry");
  buffers.push(vertex, index);
  // Keep raw attribute/index writes out of the host renderer's cached VAOs.
  const gl2 = gl as WebGL2RenderingContext;
  const vaoExtension = typeof gl2.createVertexArray === "function" ? null : gl.getExtension("OES_vertex_array_object");
  const vao = typeof gl2.createVertexArray === "function" ? gl2.createVertexArray() : vaoExtension?.createVertexArrayOES();
  const bindVao = () => {
    if (typeof gl2.bindVertexArray === "function") gl2.bindVertexArray(vao ?? null);
    else if (vaoExtension) vaoExtension.bindVertexArrayOES(vao ?? null);
  };
  const maxAttributes = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number;
  let disposed = false;
  let maskProgram: WebGLProgram | undefined;
  let outsideMaskProgram: WebGLProgram | undefined;

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const program of programs.values()) gl.deleteProgram(program);
    if (maskProgram) gl.deleteProgram(maskProgram);
    if (outsideMaskProgram) gl.deleteProgram(outsideMaskProgram);
    for (const texture of textures.values()) gl.deleteTexture(texture);
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    if (vao) {
      if (typeof gl2.deleteVertexArray === "function") gl2.deleteVertexArray(vao);
      else vaoExtension?.deleteVertexArrayOES(vao);
    }
  }

  try {
    for (const [key, material] of Object.entries(trace.materials)) {
      // Spine rigs create their own shader programs and upload their atlas textures.
      if (material.directSpineOnly) continue;
      const shader = getCharacterSpineEffectShader(material.shader, material.keywords,
        Number(material.properties._UVSub ?? 0), Number(material.properties._UVMainDs ?? 0),
        Number(material.properties._UVMain ?? 0), usesCharacterParticleFullStreams(material.shader, material.properties),
        Boolean(material.textureBindings?._MainDs?.texture), material.constantParticleTrailMask === true,
        usesCharacterParticleMaskMeshStreams(material.shader, material.properties));
      if (shader.requiredUniforms.uObjectCamera) {
        if (!worldCamera?.every(Number.isFinite)) throw new Error("Missing source camera position for character mesh lighting");
        cameraMaterials.add(key);
      }
      programs.set(key, createProgram(gl, shader.vert, shader.frag));
    }
    for (const [key, texture] of Object.entries(trace.textures)) {
      if (texture.directSpineOnly) continue;
      textures.set(key, await uploadTexture(key));
    }
  } catch (error) { dispose(); throw error; }

  async function uploadTexture(key: string) {
      const source = trace.textures[key];
      if (!source) throw new Error(`Missing native texture ${key}`);
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const levels: ImageBitmap[] = [];
      let previousTexture: WebGLTexture | null | undefined;
      let texture: WebGLTexture | null = null;
      try {
        for (const file of characterEffectTextureFiles(source)) {
          const url = new URL(file, assetBaseUrl);
          const bytes = await readTexture?.(url, signal) ?? await readLocalTexture(url, signal);
          levels.push(await createImageBitmap(bytes, { premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: "flipY" }));
        }
        const [base] = levels;
        if (levels.length > 1 && (levels.length !== Math.floor(Math.log2(Math.max(base.width, base.height))) + 1
            || [base.width, base.height].some(size => (size & (size - 1)) !== 0)
            || levels.some((level, i) => level.width !== Math.max(1, base.width >> i)
              || level.height !== Math.max(1, base.height >> i)))) throw new Error(`Invalid native texture mip chain ${key}`);
        if (signal.aborted || disposed) throw new DOMException("Aborted", "AbortError");
        previousTexture = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
        texture = gl.createTexture();
        if (!texture) throw new Error("Could not allocate character effect texture");
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        levels.forEach((bitmap, level) => gl.texImage2D(gl.TEXTURE_2D, level, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap));
        const { filterMode } = source;
        if (filterMode !== "Point" && filterMode !== "Bilinear" && filterMode !== "Trilinear")
          throw new Error(`Unsupported native texture filter ${filterMode}`);
        const filter = filterMode === "Point" ? gl.NEAREST : gl.LINEAR;
        const wrap = (mode: string) => {
          if (mode === "Clamp") return gl.CLAMP_TO_EDGE;
          if (mode === "Repeat") return gl.REPEAT;
          if (mode === "Mirror") return gl.MIRRORED_REPEAT;
          throw new Error(`Unsupported native texture wrap ${mode}`);
        };
        const minFilter = levels.length === 1 ? filter : {
          Point: gl.NEAREST_MIPMAP_NEAREST, Bilinear: gl.LINEAR_MIPMAP_NEAREST, Trilinear: gl.LINEAR_MIPMAP_LINEAR,
        }[filterMode];
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap(source.wrapMode));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap(source.wrapModeV ?? source.wrapMode));
        return texture;
      } catch (error) {
        if (texture) gl.deleteTexture(texture);
        throw error;
      } finally {
        if (previousTexture !== undefined) gl.bindTexture(gl.TEXTURE_2D, previousTexture);
        for (const bitmap of levels) bitmap.close();
      }
  }

  function uniform(program: WebGLProgram, name: string, value: number | ArrayLike<number>) {
    const location = gl.getUniformLocation(program, name);
    if (location === null) return;
    if (typeof value === "number") gl.uniform1f(location, value);
    else if (value.length === 16) gl.uniformMatrix4fv(location, false, new Float32Array(value));
    else if (value.length === 4) gl.uniform4fv(location, new Float32Array(value));
    else if (value.length === 3) gl.uniform3fv(location, new Float32Array(value));
    else if (value.length === 2) gl.uniform2fv(location, new Float32Array(value));
    else throw new Error(`Unsupported shader uniform shape for ${name}`);
  }

  function bindGeometry(program: WebGLProgram, geometry: EffectGeometry, color: Vec, textureId = geometry.texture) {
    const normalLocation = gl.getAttribLocation(program, "aNormal");
    const particleDataLocation = gl.getAttribLocation(program, "aParticleData");
    const particleCustomLocation = gl.getAttribLocation(program, "aParticleCustom");
    const normals = normalLocation >= 0 ? geometry.normals : undefined;
    const particleData = particleDataLocation >= 0 ? geometry.particleData : undefined;
    const particleCustom = particleCustomLocation >= 0 ? geometry.particleCustomData : undefined;
    if (normalLocation >= 0 && normals?.length !== geometry.positions.length)
      throw new Error("Missing original mesh normal stream");
    if (particleDataLocation >= 0 && particleData?.length !== geometry.positions.length)
      throw new Error("Missing original particle UV2 and age streams");
    const particleCustomSize = particleCustom?.[0]?.length ?? 2;
    if (particleCustomLocation >= 0 && (particleCustom?.length !== geometry.positions.length
      || ![2, 4].includes(particleCustomSize)
      || particleCustom.some(value => value.length !== particleCustomSize || !value.every(Number.isFinite))))
      throw new Error("Missing original particle Custom1 Z/W streams");
    const particleDataOffset = normals ? 14 : 11;
    const particleCustomOffset = particleDataOffset + (particleData ? 3 : 0);
    const stride = particleCustomOffset + (particleCustom ? particleCustomSize : 0);
    const packed = new Float32Array(geometry.positions.length * stride);
    for (let i = 0; i < geometry.positions.length; i++) {
      packed.set([geometry.positions[i][0], geometry.positions[i][1], geometry.positions[i][2] ?? 0,
        ...geometry.colors?.[i] ?? color, geometry.uv[i][0], geometry.uv[i][1],
        geometry.uv1?.[i][0] ?? 0, geometry.uv1?.[i][1] ?? 0], i * stride);
      if (normals) packed.set(normals[i], i * stride + 11);
      if (particleData) packed.set(particleData[i], i * stride + particleDataOffset);
      if (particleCustom) packed.set(particleCustom[i], i * stride + particleCustomOffset);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, vertex);
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.DYNAMIC_DRAW);
    for (const [name, size, offset] of [["aPosition", 3, 0], ["aColor", 4, 3], ["aUv0", 2, 7], ["aUv1", 2, 9]] as const) {
      const location = gl.getAttribLocation(program, name);
      if (location < 0) continue;
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
    }
    if (normals) {
      gl.enableVertexAttribArray(normalLocation);
      gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, stride * 4, 44);
    }
    if (particleData) {
      gl.enableVertexAttribArray(particleDataLocation);
      gl.vertexAttribPointer(particleDataLocation, 3, gl.FLOAT, false, stride * 4, particleDataOffset * 4);
    }
    if (particleCustom) {
      gl.enableVertexAttribArray(particleCustomLocation);
      gl.vertexAttribPointer(particleCustomLocation, particleCustomSize, gl.FLOAT, false, stride * 4, particleCustomOffset * 4);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geometry.indices), gl.DYNAMIC_DRAW);
    gl.activeTexture(gl.TEXTURE0);
    const texture = textures.get(textureId);
    if (!texture) throw new Error(`Native frame texture is not ready: ${textureId}`);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, "_MainTex"), 0);
  }

  function renderSpriteMaskShapes(shapes: readonly CharacterEffectSpriteMask[], viewProjection: Float32Array) {
    maskProgram ??= createProgram(gl, `
      attribute vec3 aPosition;
      attribute vec2 aUv0;
      uniform mat4 uObjectToWorld, uViewProjection;
      varying vec2 vUv;
      void main() { vUv = aUv0; gl_Position = uViewProjection * uObjectToWorld * vec4(aPosition, 1.0); }
    `, `
      precision highp float;
      uniform sampler2D _MainTex;
      uniform float uAlphaCutoff;
      varying vec2 vUv;
      void main() {
        if (texture2D(_MainTex, vUv).a < uAlphaCutoff) discard;
        gl_FragColor = vec4(0.0);
      }
    `);
    const program = maskProgram;
    gl.useProgram(program);
    uniform(program, "uViewProjection", viewProjection);
    for (const shape of shapes) {
      const geometry = trace.geometries[shape.geometry];
      if (!geometry) throw new Error(`Missing original mask sprite: ${shape.geometry}`);
      uniform(program, "uObjectToWorld", shape.objectToWorld);
      uniform(program, "uAlphaCutoff", shape.alphaCutoff);
      bindGeometry(program, geometry, [1, 1, 1, 1]);
      gl.drawElements(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_SHORT, 0);
    }
  }

  function prepareGeometry() {
    if (disposed) throw new Error("Character effect renderer was disposed");
    bindVao();
    for (let attribute = 0; attribute < maxAttributes; attribute++) gl.disableVertexAttribArray(attribute);
  }

  // The host stencil pass owns the stencil function, writes and color mask.
  function drawSpriteMaskShapes(shapes: readonly CharacterEffectSpriteMask[], viewProjection: Float32Array) {
    if (!shapes.length) return;
    prepareGeometry();
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    renderSpriteMaskShapes(shapes, viewProjection);
  }

  // Pixi allocates one stencil depth per mask. Mark the parent area first,
  // then restore the source silhouette to its original depth.
  function drawSpriteMaskOutside(shapes: readonly CharacterEffectSpriteMask[], viewProjection: Float32Array) {
    const operation = gl.getParameter(gl.STENCIL_PASS_DEPTH_PASS) as number;
    if (operation !== gl.INCR && operation !== gl.DECR)
      throw new Error("Outside Spine mask requires an active stencil push/pop");
    prepareGeometry();
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    outsideMaskProgram ??= createProgram(gl,
      "attribute vec2 aPosition; void main() { gl_Position = vec4(aPosition, 0., 1.); }",
      "precision mediump float; void main() { gl_FragColor = vec4(0.); }");
    gl.useProgram(outsideMaskProgram);
    const position = gl.getAttribLocation(outsideMaskProgram, "aPosition");
    gl.bindBuffer(gl.ARRAY_BUFFER, vertex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (operation === gl.INCR && shapes.length) {
      const parentDepth = gl.getParameter(gl.STENCIL_REF) as number;
      const mask = gl.getParameter(gl.STENCIL_VALUE_MASK) as number;
      gl.stencilFunc(gl.EQUAL, parentDepth + 1, mask);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.DECR);
      try { drawSpriteMaskShapes(shapes, viewProjection); }
      finally {
        gl.stencilFunc(gl.EQUAL, parentDepth, mask);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      }
    }
  }

  function writeSpriteMasks(shapes: readonly CharacterEffectSpriteMask[], viewProjection: Float32Array, bit: number) {
    gl.stencilMask(bit);
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    gl.stencilFunc(gl.ALWAYS, bit, bit);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    renderSpriteMaskShapes(shapes, viewProjection);
    gl.colorMask(true, true, true, true);
    gl.stencilMask(0);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }

  function draw(frame: CharacterEffectFrame, viewProjection: Float32Array) {
    prepareGeometry();
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    // The checked orthographic native camera sorts by Z after layer/order.
    // Non-default sorting layers need their original order table before use.
    const sortDepth = (z: number, fudge = 0) => {
      const camera = frame.sortWorldToCamera;
      if (!camera) {
        if (fudge) throw new Error("Particle sorting requires the original camera");
        return z;
      }
      if (camera.length !== 16 || camera[2] !== 0 || camera[6] !== 0 || camera[10] !== -1)
        throw new Error("Unverified transparent sort camera orientation");
      // UnityPlayer 42007D..4200B7: orthographic view-space Z minus the
      // renderer sortingFudge. Negation retains this renderer's far-first key.
      return -Math.fround(Math.fround(Math.fround(z * camera[10]) + camera[14]) - Math.fround(fudge));
    };
    const draws = frame.draws.slice().sort((a, b) => {
      const aKeys = [...a.sortingGroups?.map(group => ({ ...group, depth: sortDepth(group.depth) })) ?? [], { path: a.path, sortingLayerId: a.sortingLayerId, sortingOrder: a.sortingOrder, depth: sortDepth(a.boundsCenter[2], a.sortingFudge), sourceOrder: a.sourceRendererOrder }];
      const bKeys = [...b.sortingGroups?.map(group => ({ ...group, depth: sortDepth(group.depth) })) ?? [], { path: b.path, sortingLayerId: b.sortingLayerId, sortingOrder: b.sortingOrder, depth: sortDepth(b.boundsCenter[2], b.sortingFudge), sourceOrder: b.sourceRendererOrder }];
      let index = 0;
      while (index < aKeys.length - 1 && index < bKeys.length - 1 && aKeys[index].path === bKeys[index].path) index++;
      const left = aKeys[index], right = bKeys[index];
      let layerDifference = 0;
      if (left.sortingLayerId !== right.sortingLayerId) {
        const leftValue = trace.sortingLayerValues?.[left.sortingLayerId];
        const rightValue = trace.sortingLayerValues?.[right.sortingLayerId];
        if (leftValue === undefined || rightValue === undefined) throw new Error("Native sorting layer order is unavailable");
        layerDifference = leftValue - rightValue;
      }
      return layerDifference || left.sortingOrder - right.sortingOrder ||
        trace.materials[a.material].renderQueue - trace.materials[b.material].renderQueue ||
        // Native SortingGroup orders its contents by layer/order, independently
        // of each child's camera distance. Only the external group uses depth.
        (index === 0 ? right.depth - left.depth : 0) || left.sourceOrder - right.sourceOrder;
    });
    let stencilBit = 0;
    let previousShapes: readonly CharacterEffectSpriteMask[] | undefined;
    let previousCull: { winding: number; face: number } | undefined;
    try {
      for (const command of draws) {
        const mask = command.spriteMask;
        if (mask) {
          if (!stencilBit) {
            const bits = gl.getParameter(gl.STENCIL_BITS) as number;
            if (!bits) throw new Error('Character SpriteMask needs a stencil buffer');
            stencilBit = 1 << (bits - 1);
          }
          gl.enable(gl.STENCIL_TEST);
          if (previousShapes?.length !== mask.shapes.length || !mask.shapes.every((shape, index) => shape === previousShapes?.[index]))
            writeSpriteMasks(mask.shapes, viewProjection, stencilBit);
          previousShapes = mask.shapes;
          gl.stencilFunc(mask.interaction === 1 ? gl.EQUAL : gl.NOTEQUAL, stencilBit, stencilBit);
        } else if (stencilBit) gl.disable(gl.STENCIL_TEST);
        const geometry = command.textGeometry ?? command.particleGeometry ?? command.spriteGeometry ?? command.lineGeometry ?? trace.geometries[command.geometry];
        const material = trace.materials[command.material];
        if (material.directSpineOnly) throw new Error(`Direct Spine material used in mesh draw: ${command.material}`);
        if (command.spriteGeometry && (command.particleGeometry || material.shader !== 'NKC/NKC_FX_SPRITE'
          || geometry.uv.length !== geometry.positions.length || geometry.positions.length > 65535))
          throw new Error('Incomplete original Sliced Sprite vertex streams');
        if (command.particleGeometry && ((material.shader !== "NKC/NKC_PTC_PMA" && material.shader !== characterUiParticlePmaShader && material.shader !== straightMain
          && material.shader !== characterParticleLegacyRampShader && material.shader !== characterParticleMainShader
          && material.shader !== characterParticleSubDissolveShader && material.shader !== characterParticlePmaDisplacedMaskShader
          && material.shader !== characterParticlePmaMaskShader && !isCharacterParticleDissolveShader(material.shader))
          || geometry.colors?.length !== geometry.positions.length || geometry.uv1?.length !== geometry.positions.length
          || geometry.uv.length !== geometry.positions.length || geometry.positions.length > 65535))
          throw new Error("Incomplete source particle vertex streams");
        const mainUv = Number(command.materialProperties?._UVMain ?? material.properties._UVMain ?? 0);
        const subUv = Number(command.materialProperties?._UVSub ?? material.properties._UVSub ?? 0);
        const programKey = mainUv === Number(material.properties._UVMain ?? 0) && subUv === Number(material.properties._UVSub ?? 0)
          ? command.material : `${command.material}/uv:${mainUv}:${subUv}`;
        let program = programs.get(programKey);
        if (!program) {
          if (!Number.isFinite(mainUv) || !Number.isFinite(subUv)) throw new Error("Invalid animated texture UV mode");
          const shader = getCharacterSpineEffectShader(material.shader, material.keywords,
            subUv, Number(material.properties._UVMainDs ?? 0), mainUv,
            usesCharacterParticleFullStreams(material.shader, material.properties),
            Boolean(material.textureBindings?._MainDs?.texture), material.constantParticleTrailMask === true,
        usesCharacterParticleMaskMeshStreams(material.shader, material.properties));
          program = createProgram(gl, shader.vert, shader.frag);
          programs.set(programKey, program);
        }
        const needsCamera = cameraMaterials.has(command.material);
        const objectCamera = needsCamera ? inverseTransformPoint(command.objectToWorld, worldCamera!) : undefined;
        if (needsCamera && !objectCamera) continue;
        gl.useProgram(program);
        gl.blendFunc(originalBlend(gl, Number(material.properties._Src)), originalBlend(gl, Number(material.properties._Dst)));
        for (const [name, value] of Object.entries(material.properties)) {
          if (name === "_Flip") continue;
          const property = command.materialProperties?.[name] ?? value;
          // A source FXM Z/W track can address this scalar. Only the X lane is read by the shader.
          uniform(program, name, name === "_BypassFGO" && Array.isArray(property) ? property[0] : property);
        }
        uniform(program, "uObjectToWorld", command.objectToWorld);
        uniform(program, "uViewProjection", viewProjection);
        if (objectCamera) uniform(program, "uObjectCamera", objectCamera);
        uniform(program, "uEffectTime", frame.time);
        if (command.textGeometry) {
          if (material.shader !== 'TextMeshPro/Mobile/Distance Field' || viewProjection[15] !== 1 || geometry.colors?.length !== geometry.positions.length || geometry.uv1?.length !== geometry.positions.length) throw new Error('Incomplete original world TMP streams');
          uniform(program, 'uTextViewport', [gl.drawingBufferWidth, gl.drawingBufferHeight]);
          uniform(program, 'uTextColor', command.color.map(nativeCharacterSpriteVertexColor));
        }
        uniform(program, "_Flip", command.flip);
        // Viewer opacity settings: display the source effect at full strength.
        uniform(program, "_FxGlobalTransparency", 0);
        uniform(program, "_FxGlobalTransparencyEnemy", 0);
        uniform(program, "_IsMine", 1);
        const color = material.shader === "NKC/NKC_FX_SPRITE"
          ? command.color.map(nativeCharacterSpriteVertexColor) : command.color;
        bindGeometry(program, geometry, color, command.materialTextures?._MainTex);
        let slot = 1;
        for (const [name, binding] of Object.entries(material.textureBindings ?? {})) {
          if (name === "_MainTex") continue;
          const location = gl.getUniformLocation(program, name);
          if (location === null) continue;
          const textureId = command.materialTextures?.[name] ?? binding.texture;
          const sampler = textures.get(textureId);
          if (!sampler) throw new Error(`Native effect sampler is not ready: ${textureId}`);
          gl.activeTexture(gl.TEXTURE0 + slot);
          gl.bindTexture(gl.TEXTURE_2D, sampler);
          gl.uniform1i(location, slot++);
        }
        const cull = Number(material.properties._Cull ?? 0);
        if (cull !== 0) {
          if (cull !== 1 && cull !== 2) throw new Error(`Unsupported native cull mode ${cull}`);
          previousCull ??= { winding: gl.getParameter(gl.FRONT_FACE), face: gl.getParameter(gl.CULL_FACE_MODE) };
          // Unity mesh front faces use clockwise winding.
          gl.frontFace(gl.CW);
          gl.cullFace(cull === 1 ? gl.FRONT : gl.BACK);
          gl.enable(gl.CULL_FACE);
        }
        gl.drawElements(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_SHORT, 0);
        if (cull !== 0) gl.disable(gl.CULL_FACE);
        gl.activeTexture(gl.TEXTURE0);
      }
    } finally {
      if (previousCull) {
        gl.disable(gl.CULL_FACE);
        gl.frontFace(previousCull.winding);
        gl.cullFace(previousCull.face);
      }
      if (stencilBit) {
        gl.colorMask(true, true, true, true);
        gl.stencilMask(stencilBit);
        gl.clear(gl.STENCIL_BUFFER_BIT);
        gl.stencilMask(0xff);
        gl.disable(gl.STENCIL_TEST);
      }
    }
  }

  return { draw, drawSpriteMaskShapes, drawSpriteMaskOutside, dispose };
}
