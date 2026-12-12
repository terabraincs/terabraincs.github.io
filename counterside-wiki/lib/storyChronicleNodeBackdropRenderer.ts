import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import data from "./storyChronicleNodeBackdropData.json" with { type: "json" };
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";
import { getStorySlicePixelBounds } from "./storySlicedSurface.ts";

export type ChronicleBackdropQuad = { sprite: keyof typeof data.sprites; points: number[][]; uv: number[][] };

// STV-PERF-006: atlas coordinates belong to the fixed source mesh, not its pose.
// Return fresh UV arrays below so callers retain the original ownership contract.
const uvTemplates = new Map<keyof typeof data.meshes, number[][][]>();
function backdropUvs(kind: keyof typeof data.meshes) {
  let quads = uvTemplates.get(kind);
  if (!quads) {
    const mesh = data.meshes[kind], sprite = data.sprites[mesh.sprite as keyof typeof data.sprites];
    quads = [];
    for (let first = 0; first < mesh.uv.length; first += 4) {
      quads.push(mesh.uv.slice(first, first + 4).map(v => [
        (v[0] * sprite.atlasWidth - sprite.origin[0]) / sprite.width,
        (sprite.origin[1] + sprite.height - v[1] * sprite.atlasHeight) / sprite.height,
      ]));
    }
    uvTemplates.set(kind, quads);
  }
  return quads;
}

/** The original fixed Rects generate one Simple quad or nine Sliced quads.
 * Keep the native float vertices and fractional atlas UVs, including padding. */
export function getStoryChronicleBackdropQuads(kind: keyof typeof data.meshes, matrix: Pick<DOMMatrix, "a" | "d" | "e" | "f">) {
  const mesh = data.meshes[kind];
  const quads: ChronicleBackdropQuad[] = [];
  for (let first = 0; first < mesh.vertices.length; first += 4) {
    const points = mesh.vertices.slice(first, first + 4).map(v => [
      matrix.e + (v[0] - mesh.rect[0]) * matrix.a,
      matrix.f + (mesh.rect[1] + mesh.rect[3] - v[1]) * matrix.d,
    ]);
    const uv = backdropUvs(kind)[first / 4].map(v => [...v]);
    quads.push({ sprite: mesh.sprite as keyof typeof data.sprites, points, uv });
  }
  return quads;
}

// STV-PERF-011: retain decoded bytes for the finite source sprite catalog.
// GPU textures remain renderer/context-owned; a failed load is always retryable.
const decodedSprites = new Map<string, ReturnType<typeof decodeStorySlicedPng>>();
function loadBackdropSprite(src: string) {
  let loading = decodedSprites.get(src);
  if (!loading) {
    loading = (async () => {
      const response = await fetchCloudflareCatalogAsset(src);
      if (!response.ok) throw new Error(`Chronicle backdrop HTTP ${response.status}: ${src}`);
      return decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
    })().catch(error => { decodedSprites.delete(src); throw error; });
    decodedSprites.set(src, loading);
  }
  return loading;
}

/** One temporary WebGL surface, copied at1:1 into separately ordered tiles. */
export async function createStoryChronicleBackdropRenderer() {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) {
    const sprites = new Map<string, HTMLCanvasElement>();
    for (const [name, sprite] of Object.entries(data.sprites)) {
      const png = await loadBackdropSprite(sprite.src);
      const tile = document.createElement("canvas");
      tile.width = png.width;
      tile.height = png.height;
      const context = tile.getContext("2d")!;
      const pixels = context.createImageData(tile.width, tile.height);
      pixels.data.set(png.rgba);
      context.putImageData(pixels, 0, 0);
      sprites.set(name, tile);
    }
    return {
      dispose: () => sprites.clear(),
      paint(context: CanvasRenderingContext2D, quads: ChronicleBackdropQuad[], x: number, y: number, width: number, height: number) {
        context.clearRect(0, 0, width, height);
        for (const quad of quads) {
          const tile = sprites.get(quad.sprite)!;
          const xs = quad.points.map(p => p[0]), ys = quad.points.map(p => p[1]);
          const us = quad.uv.map(p => p[0] * tile.width), vs = quad.uv.map(p => p[1] * tile.height);
          const left = Math.min(...xs), top = Math.min(...ys), u = Math.min(...us), v = Math.min(...vs);
          if (Math.max(...us) > u && Math.max(...vs) > v) {
            context.drawImage(tile, u, v, Math.max(...us) - u, Math.max(...vs) - v,
              left - x, top - y, Math.max(...xs) - left, Math.max(...ys) - top);
          }
        }
      },
    };
  }
  const shaders: WebGLShader[] = [], textures = new Map<string, WebGLTexture>();
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!; shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Backdrop shader failed");
    return shader;
  };
  const program = gl.createProgram()!, buffer = gl.createBuffer()!;
  const dispose = () => {
    for (const texture of textures.values()) gl.deleteTexture(texture);
    gl.deleteBuffer(buffer); gl.deleteProgram(program); for (const shader of shaders) gl.deleteShader(shader);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
precision highp float;in vec2 position;in vec2 uv;out vec2 texCoord;
void main(){gl_Position=vec4(position,0.,1.);texCoord=uv;}`));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform sampler2D sprite;in vec2 texCoord;out vec4 frag;
void main(){vec4 c=texture(sprite,texCoord);frag=vec4(c.rgb*c.a,c.a);}`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Backdrop link failed");
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, offset] of [["position", 0], ["uv", 8]] as const) {
      const location = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 16, offset);
    }
    gl.uniform1i(gl.getUniformLocation(program, "sprite"), 0); gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    for (const [name, sprite] of Object.entries(data.sprites)) {
      const png = await loadBackdropSprite(sprite.src);
      const texture = gl.createTexture()!; textures.set(name, texture); gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, png.width, png.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, png.rgba);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  } catch (error) { dispose(); throw error; }
  // STV-PERF-005: reuse CPU storage; upload all vertices for every draw.
  const values = new Float32Array(24);
  return {
    dispose,
    paint(context: CanvasRenderingContext2D, quads: ChronicleBackdropQuad[], x: number, y: number, width: number, height: number) {
      // STV-PERF-008: avoid reallocating an unchanged GPU drawing buffer.
      // Clear and draw every tile, including an empty tile, exactly as before.
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const quad of quads) {
        const xs = quad.points.map(v => v[0] - x), ys = quad.points.map(v => v[1] - y);
        const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
        if (!(right > left && bottom > top)) continue;
        const bounds = getStorySlicePixelBounds(left, top, right, bottom);
        const us = quad.uv.map(v => v[0]), vs = quad.uv.map(v => v[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        let offset = 0;
        for (const [px, py] of [[bounds.left, bounds.top], [bounds.left, bounds.bottom], [bounds.right, bounds.bottom],
          [bounds.left, bounds.top], [bounds.right, bounds.bottom], [bounds.right, bounds.top]]) {
          values[offset++] = px / width * 2 - 1;
          values[offset++] = 1 - py / height * 2;
          values[offset++] = u0 + (px - left) / (right - left) * (u1 - u0);
          values[offset++] = v0 + (py - top) / (bottom - top) * (v1 - v0);
        }
        gl.bindTexture(gl.TEXTURE_2D, textures.get(quad.sprite)!); gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("Chronicle backdrop draw failed");
      context.clearRect(0, 0, width, height); context.drawImage(surface, 0, 0, width, height, 0, 0, width, height);
    },
  };
}
