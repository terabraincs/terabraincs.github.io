import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";
import { getStoryChronicleFixedGradient, storyChronicleFixedGradientSource as source } from "./storyChronicleFixedGradient.ts";
let serial = 0;

// Keep this rotated Graphic outside the IMG filter/raster surface. CSS rotation
// alone differs by5 RGB levels at low scales; direct source-UV sampling passes
// the original white/blue framebuffer fixtures within1 level.
export function mountStoryChronicleFixedGradient(image: HTMLImageElement) {
  const host = image.parentElement!, canvas = document.createElement("canvas");
  canvas.id = `story-chronicle-gradient-${++serial}`;
  canvas.dataset.storyChronicleFixedGradientPixels = "STV-CHR-058"; canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;left:0;top:0;z-index:2;pointer-events:none;transform-origin:0 0";
  host.insertBefore(canvas, image); image.dataset.storyChronicleFixedGradientCanvas = canvas.id;
  const savedVisibility = image.style.visibility;
  let disposed = false, failed = false, loaded = false, signature = "";
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!context) {
    canvas.remove();
    delete image.dataset.storyChronicleFixedGradientCanvas;
    image.dataset.storyChronicleFixedGradientStatus = "image";
    return;
  }
  const gl = context;
  const compile = (type: number, text: string) => {
    const shader = gl.createShader(type)!; gl.shaderSource(shader, text); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Gradient shader failed");
    return shader;
  };
  const program = gl.createProgram()!;
  const vertex = compile(gl.VERTEX_SHADER, `#version 300 es
precision highp float;in vec2 position;in vec2 uv;out vec2 texCoord;
void main(){gl_Position=vec4(position,0.,1.);texCoord=uv;}`);
  const fragment = compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform sampler2D sprite;in vec2 texCoord;out vec4 frag;
void main(){frag=vec4(0.,0.,0.,texture(sprite,texCoord).a);}`);
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Gradient shader link failed");
  gl.useProgram(program);
  const buffer = gl.createBuffer()!, indices = gl.createBuffer()!, texture = gl.createTexture()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, offset] of [["position", 0], ["uv", 8]] as const) {
    const location = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 16, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(source.triangles), gl.STATIC_DRAW);
  gl.uniform1i(gl.getUniformLocation(program, "sprite"), 0); gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const fail = (error: unknown) => {
    if (disposed || failed) return;
    failed = true; canvas.style.display = "none"; image.style.visibility = savedVisibility;
    image.dataset.storyChronicleFixedGradientStatus = "error"; console.error("STV-CHR-058", error);
  };
  const update = () => {
    if (disposed || failed || !loaded) return;
    try {
      const ratio = devicePixelRatio, width = Math.round(host.clientWidth * ratio), height = Math.round(host.clientHeight * ratio);
      const scale = Number(image.dataset.storyChronicleFixedGradientScale) * ratio;
      if (!width || !height || !(scale > 0)) { canvas.style.display = "none"; signature = ""; return; }
      const next = [width, height, scale, ratio].join(); if (next === signature) return;
      signature = next; canvas.style.display = "block"; canvas.width = width; canvas.height = height;
      // Keep the surface integral in device pixels; convert to CSS once.
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; canvas.style.transform = `scale(${1 / ratio})`;
      const geometry = getStoryChronicleFixedGradient(width, height, scale), data: number[] = [];
      for (let i = 0; i < geometry.clipVertices.length; i++) data.push(...geometry.clipVertices[i], ...source.uv[i]);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, source.triangles.length, gl.UNSIGNED_SHORT, 0); gl.flush();
      if (gl.getError() !== gl.NO_ERROR) throw new Error("Fixed chronicle Gradient draw failed");
      image.style.visibility = "hidden";
      Object.assign(image.dataset, { storyChronicleFixedGradientStatus: "ready", storyChronicleFixedGradientVertices: JSON.stringify(geometry.vertices),
        storyChronicleFixedGradientDeviceScale: String(geometry.scale), storyChronicleFixedGradientFrame: JSON.stringify([width, height]) });
    } catch (error) { fail(error); }
  };
  const resize = new ResizeObserver(update), mutation = new MutationObserver(update);
  resize.observe(host); mutation.observe(image, { attributes: true, attributeFilter: ["style", "data-story-chronicle-fixed-gradient-scale"] });
  window.addEventListener("resize", update);
  const lost = (event: Event) => { event.preventDefault(); fail(new Error("Gradient WebGL context lost")); };
  canvas.addEventListener("webglcontextlost", lost);
  image.dataset.storyChronicleFixedGradientStatus = "loading";
  void (async () => {
    const response = await fetchCloudflareCatalogAsset(source.texture);
    if (!response.ok) throw new Error(`Gradient texture HTTP ${response.status}`);
    const png = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
    if (disposed) return;
    gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, png.width, png.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, png.rgba);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    loaded = true; update();
  })().catch(fail);
  return () => {
    disposed = true; resize.disconnect(); mutation.disconnect(); window.removeEventListener("resize", update); canvas.removeEventListener("webglcontextlost", lost);
    image.style.visibility = savedVisibility; canvas.remove();
    if (image.dataset.storyChronicleFixedGradientCanvas === canvas.id) delete image.dataset.storyChronicleFixedGradientCanvas;
    gl.deleteTexture(texture); gl.deleteBuffer(buffer); gl.deleteBuffer(indices); gl.deleteProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
