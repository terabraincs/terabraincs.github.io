import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";
import type { StoryCustomDrawImage, StoryCustomTexture } from "./storyOperationCustomNodes.ts";

// A single WebGL context paints all story nodes; retained Canvas2D tiles keep
// each original normal/additive draw group in sibling order over the map.
export function createStoryCustomNodeRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!context) throw new Error("Story custom-node WebGL2 unavailable");
  const gl = context;
  function shader(type: number, source: string) {
    const value = gl.createShader(type)!;
    gl.shaderSource(value, source); gl.compileShader(value);
    if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(value) ?? "Story shader compilation failed");
    return value;
  }
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `#version 300 es
precision highp float;
in vec2 position;in vec2 uv;in vec4 color;
out vec2 texCoord;out vec4 vertexColor;
void main(){gl_Position=vec4(position,0.,1.);texCoord=uv;vertexColor=color;}`));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;
uniform vec2 resolution;uniform float maskCoefficient;uniform sampler2D image;
uniform int mode;uniform vec4 tint;uniform bool clipped;uniform vec4 clipRect;
in vec2 texCoord;in vec4 vertexColor;out vec4 frag;
void main(){vec4 value=texture(image,texCoord)*vertexColor;
 if(mode==2){value*=2.*tint;}
 if(clipped){vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
  if(mode==0){vec2 d=min(p-clipRect.xy,clipRect.zw-p);vec2 a=clamp(d*maskCoefficient,0.,1.);value.a*=a.x*a.y;}
  else{value.a*=float(all(greaterThanEqual(p,clipRect.xy))&&all(lessThanEqual(p,clipRect.zw)));}}
 if(mode==0){value.rgb*=value.a;}frag=value;}`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Story shader link failed");
  gl.useProgram(program);
  const buffer = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, size, offset] of [["position", 2, 0], ["uv", 2, 8], ["color", 4, 16]] as const) {
    const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, offset);
  }
  gl.uniform1i(gl.getUniformLocation(program, "image"), 0);
  gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const textures = new Map<string, WebGLTexture>();
  async function texture(meta: StoryCustomTexture, base: string) {
    const url = `${base}/${meta.filename}`, cached = textures.get(url);
    if (cached) { textures.delete(url); textures.set(url, cached); return cached; }
    const response = await fetchCloudflareCatalogAsset(url);
    if (!response.ok) throw new Error(`Story custom-node image HTTP ${response.status}: ${url}`);
    const png = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
    const value = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, value);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, png.width, png.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, png.rgba);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures.set(url, value);
    if (textures.size > 128) { const oldest = textures.keys().next().value!; gl.deleteTexture(textures.get(oldest)!); textures.delete(oldest); }
    return value;
  }
  type Tile = { x: number; y: number; width: number; height: number };
  function draw(images: StoryCustomDrawImage[], base: string, width: number, height: number, scale: number, additive: boolean, tile?: Tile) {
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.uniform2f(gl.getUniformLocation(program, "resolution"), width, height);
    gl.uniform1f(gl.getUniformLocation(program, "maskCoefficient"), height / (1080 * scale));
    gl.viewport(0, 0, width, height);
    if (tile) { gl.enable(gl.SCISSOR_TEST); gl.scissor(tile.x, height - tile.y - tile.height, tile.width, tile.height); }
    else gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, additive ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const image of images) {
      const mode = image.shader === "UI/Default" ? 0 : image.shader === "NKC/Mobile/Particles/Additive" ? 1 : image.shader === "UI/Particles/Additive" ? 2 : -1;
      if (mode < 0 || image.texture.mipmaps !== 1) throw new Error(`Uninspected original story material: ${image.shader}`);
      const meta = image.texture; gl.bindTexture(gl.TEXTURE_2D, textures.get(`${base}/${meta.filename}`)!);
      const data: number[] = [];
      for (const index of image.triangles) {
        const p = image.clipVertices[index], uv = image.uv[index], c = image.colors[index];
        data.push(p[0], p[1], (uv[0] * meta.atlasWidth - meta.origin[0]) / meta.width,
          (meta.origin[1] + meta.height - uv[1] * meta.atlasHeight) / meta.height, ...c.map(v => v / 255));
      }
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW);
      gl.uniform1i(gl.getUniformLocation(program, "mode"), mode); gl.uniform4fv(gl.getUniformLocation(program, "tint"), image.uniforms.tint ?? [1, 1, 1, 1]);
      gl.uniform1i(gl.getUniformLocation(program, "clipped"), Number(image.clip));
      if (image.clip) gl.uniform4fv(gl.getUniformLocation(program, "clipRect"), image.clipMasks[0].rect);
      if (mode === 0) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 8);
    }
    gl.flush();
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Story custom-node WebGL draw failed");
  }
  return (images: StoryCustomDrawImage[], base: string, width: number, height: number, scale: number, additive: boolean, tile?: Tile) => {
    const missing = Array.from(new Map(images.filter(image => !textures.has(`${base}/${image.texture.filename}`))
      .map(image => [image.texture.filename, image])).values());
    if (missing.length) return Promise.all(missing.map(image => texture(image.texture, base)))
      .then(() => draw(images, base, width, height, scale, additive, tile));
    draw(images, base, width, height, scale, additive, tile);
  };
}
