import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import data from "./storyEnterSpriteData.json" with { type: "json" };
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";

export function getStoryEnterSpriteVertices(box: { x: number; y: number; width: number; height: number }) {
  return data.sprite.vertices.map(v => [
    box.x + (v[0] + data.normalSize[0] / 2) / data.normalSize[0] * box.width,
    box.y + (data.normalSize[1] / 2 - v[1]) / data.normalSize[1] * box.height,
  ]);
}

/** STV-CHR-069. Keep atlas UV interpolation and straight RGBA sampling in
 * UI/Default order. The device tile lives outside the button's transforms. */
export function mountStoryEnterSprite(marker: HTMLElement, image: HTMLImageElement, host: HTMLElement, before: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.storyEnterPixels = "STV-CHR-069";
  canvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;display:none;transform-origin:0 0";
  host.insertBefore(canvas, before);
  const originalOpacity = image.style.opacity;
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) { canvas.remove(); marker.dataset.storyEnterStatus = "error"; return () => {}; }
  const shaders: WebGLShader[] = [], program = gl.createProgram()!, buffer = gl.createBuffer()!, texture = gl.createTexture()!;
  let stopped = false, failed = false, frame = 0, signature = "";
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!; shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Enter shader failed");
    return shader;
  };
  const fail = (error: unknown) => { failed = true; cancelAnimationFrame(frame); marker.dataset.storyEnterStatus = "error"; marker.dataset.storyEnterError = String(error); canvas.style.display = "none"; image.style.opacity = originalOpacity; };
  const contextLost = () => { if (!stopped) fail("Enter GPU context lost"); };
  canvas.addEventListener("webglcontextlost", contextLost);
  marker.dataset.storyEnterStatus = "loading";
  void (async () => {
    try {
      const response = await fetchCloudflareCatalogAsset(data.src); if (!response.ok) throw new Error(`Enter texture HTTP ${response.status}`);
      const png = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer())); if (stopped) return;
      if (failed) return;
      if (png.width !== data.patchSize[0] || png.height !== data.patchSize[1]) throw new Error("Enter texture dimensions changed");
      const bottomUp = new Uint8Array(png.rgba.length);
      for (let y = 0; y < png.height; y++) bottomUp.set(png.rgba.subarray(y * png.width * 4, (y + 1) * png.width * 4), (png.height - 1 - y) * png.width * 4);
      gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
in vec2 position;in vec2 uv;out vec2 texCoord;
void main(){gl_Position=vec4(position,0.,1.);texCoord=uv;}`));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform sampler2D sprite;uniform float alpha;in vec2 texCoord;out vec4 frag;
void main(){vec4 c=texture(sprite,texCoord*vec2(2.,8.)-vec2(0.,2.5));c.a*=alpha;frag=vec4(c.rgb*c.a,c.a);}`));
      gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Enter shader link failed");
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, offset] of [["position", 0], ["uv", 8]] as const) { const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 16, offset); }
      gl.uniform1i(gl.getUniformLocation(program, "sprite"), 0); const alphaLocation = gl.getUniformLocation(program, "alpha");
      gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, png.width, png.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, bottomUp);
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
      for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
      const paint = () => {
        if (stopped || failed) return;
        try {
          const box = image.getBoundingClientRect(); let alpha = 1, visible = box.width > 0 && box.height > 0;
          for (let node = image.parentElement; node && node !== host; node = node.parentElement) { const style = getComputedStyle(node); alpha *= Number(style.opacity); if (style.visibility === "hidden" || style.display === "none") visible = false; }
          if (!visible) { canvas.style.display = "none"; signature = ""; }
          else {
            const ratio = window.devicePixelRatio || 1, points = getStoryEnterSpriteVertices(box), xs = points.map(p => p[0] * ratio), ys = points.map(p => p[1] * ratio);
            const left = Math.floor(Math.min(...xs)) - 1, top = Math.floor(Math.min(...ys)) - 1, width = Math.ceil(Math.max(...xs)) + 1 - left, height = Math.ceil(Math.max(...ys)) + 1 - top, origin = host.getBoundingClientRect();
            const next = JSON.stringify([xs, ys, alpha, ratio, origin.x, origin.y]);
            if (signature !== next) {
              signature = next; canvas.width = width; canvas.height = height; canvas.style.display = "block";
              canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${left / ratio - origin.x},${top / ratio - origin.y})`;
              const values: number[] = []; for (const i of data.sprite.triangles) values.push((xs[i] - left) / width * 2 - 1, 1 - (ys[i] - top) / height * 2, data.sprite.uv[i][0], data.sprite.uv[i][1]);
              gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(alphaLocation, alpha); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, data.sprite.triangles.length);
              if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("Enter GPU draw failed");
              const tile = canvas.getBoundingClientRect();
              if (Math.abs(tile.x * ratio - left) > .01 || Math.abs(tile.y * ratio - top) > .01 || Math.abs(tile.width * ratio - width) > .01 || Math.abs(tile.height * ratio - height) > .01) throw new Error("Enter paint host transforms the device tile");
              canvas.dataset.storyEnterPoints = JSON.stringify(points); canvas.dataset.storyEnterAlpha = String(alpha);
            }
            image.style.opacity = "0"; marker.dataset.storyEnterStatus = "ready";
          }
          frame = requestAnimationFrame(paint);
        } catch (error) { fail(error); }
      }; paint();
    } catch (error) { if (!stopped) fail(error); }
  })();
  return () => { stopped = true; cancelAnimationFrame(frame); canvas.removeEventListener("webglcontextlost", contextLost); image.style.opacity = originalOpacity; canvas.remove(); gl.deleteBuffer(buffer); gl.deleteTexture(texture); gl.deleteProgram(program); for (const shader of shaders) gl.deleteShader(shader); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}
