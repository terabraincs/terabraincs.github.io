import { fetchCloudflareCatalogAsset, setCloudflareImageSource } from "@/lib/cloudflareCatalogImages";
import data from "./storyChronicleCloseIconData.json" with { type: "json" };
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";

export function getStoryChronicleCloseVertices(matrix: { a: number; b: number; c: number; d: number; e: number; f: number }) {
  return data.sprite.vertices.map(v => {
    const x = v[0] + 55, y = 55 - v[1];
    return [matrix.a * x + matrix.c * y + matrix.e, matrix.b * x + matrix.d * y + matrix.f];
  });
}

/** Original UI/Default samples straight RGBA, then multiplies alpha. A browser
 * Image first premultiplies translucent texels, which changes this sprite.
 * Paint a device-aligned tile beside the transformed popup, in the same nav
 * stacking context, to avoid resampling its bitmap during INTRO/press. */
export function mountStoryChronicleCloseIcon(marker: HTMLElement) {
  const host = marker.closest<HTMLElement>("[data-story-chronicle-safearea-navigation]");
  const svg = marker.querySelector("svg");
  if (!host || !svg) throw new Error("Story close icon original host absent");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.storyChronicleClosePixels = "STV-CHR-062";
  canvas.style.cssText = "position:absolute;left:0;top:0;z-index:2;pointer-events:none;display:none;transform-origin:0 0";
  host.append(canvas);
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) {
    canvas.remove();
    const image = new Image();
    image.alt = "";
    image.style.cssText = "width:100%;height:100%;object-fit:contain";
    marker.append(image);
    marker.dataset.storyChronicleCloseStatus = "image";
    void setCloudflareImageSource(image, data.src);
    return () => image.remove();
  }
  const shaders: WebGLShader[] = [];
  const program = gl.createProgram()!, buffer = gl.createBuffer()!, texture = gl.createTexture()!;
  let stopped = false, frame = 0, signature = "";
  const dispose = () => {
    gl.deleteBuffer(buffer); gl.deleteTexture(texture); gl.deleteProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!; shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Close shader failed");
    return shader;
  };
  const fail = (error: unknown) => {
    marker.dataset.storyChronicleCloseStatus = "error";
    marker.dataset.storyChronicleCloseError = String(error);
    canvas.style.display = "none";
  };
  marker.dataset.storyChronicleCloseStatus = "loading";
  void (async () => {
    try {
      const response = await fetchCloudflareCatalogAsset(data.src);
      if (!response.ok) throw new Error(`Close icon HTTP ${response.status}`);
      const png = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
      if (stopped) return;
      gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
in vec2 position;in vec2 uv;out vec2 texCoord;
void main(){gl_Position=vec4(position,0.,1.);texCoord=uv;}`));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform sampler2D sprite;uniform float alpha;in vec2 texCoord;out vec4 frag;
void main(){vec4 c=texture(sprite,texCoord);c.a*=alpha;frag=vec4(c.rgb*c.a,c.a);}`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Close shader link failed");
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, offset] of [["position", 0], ["uv", 8]] as const) {
        const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 16, offset);
      }
      gl.uniform1i(gl.getUniformLocation(program, "sprite"), 0);
      const alphaLocation = gl.getUniformLocation(program, "alpha");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, png.width, png.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, png.rgba);
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
      for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
      const paint = () => {
        if (stopped) return;
        try {
          const matrix = svg.getScreenCTM(), ratio = window.devicePixelRatio || 1, box = marker.getBoundingClientRect();
          let alpha = 1;
          for (let node: HTMLElement | null = marker; node && node !== host; node = node.parentElement) alpha *= Number(getComputedStyle(node).opacity);
          canvas.dataset.storyChronicleCloseAlpha = String(alpha);
          if (!matrix || !box.width || !box.height || alpha <= 0) {
            canvas.style.display = "none"; signature = "";
          } else {
            const points = getStoryChronicleCloseVertices(matrix);
            const xs = points.map(p => p[0] * ratio), ys = points.map(p => p[1] * ratio);
            const x = Math.floor(Math.min(...xs)) - 1, y = Math.floor(Math.min(...ys)) - 1;
            const width = Math.ceil(Math.max(...xs)) + 1 - x, height = Math.ceil(Math.max(...ys)) + 1 - y;
            const origin = host.getBoundingClientRect();
            const next = JSON.stringify([xs, ys, alpha, ratio, origin.x, origin.y]);
            if (next !== signature) {
              signature = next; canvas.width = width; canvas.height = height;
              canvas.style.display = "block";
              // Keep native bitmap dimensions in CSS, then counter the DPR.
              // Fractional CSS width makes Chrome resample an odd95px tile.
              canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
              canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio - origin.x},${y / ratio - origin.y})`;
              const values: number[] = [];
              for (const index of data.sprite.triangles) values.push((xs[index] - x) / width * 2 - 1, 1 - (ys[index] - y) / height * 2,
                (data.sprite.uv[index][0] * data.sprite.atlasWidth - data.sprite.origin[0]) / data.sprite.width,
                (data.sprite.origin[1] + data.sprite.height - data.sprite.uv[index][1] * data.sprite.atlasHeight) / data.sprite.height);
              gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
              gl.uniform1f(alphaLocation, alpha); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, data.sprite.triangles.length);
              if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("Close icon GPU draw failed");
              canvas.dataset.storyChronicleClosePoints = JSON.stringify(points);
            }
          }
          marker.dataset.storyChronicleCloseStatus = "ready";
          frame = requestAnimationFrame(paint);
        } catch (error) { fail(error); }
      };
      paint();
    } catch (error) { if (!stopped) fail(error); }
  })();
  return () => { stopped = true; cancelAnimationFrame(frame); canvas.remove(); dispose(); };
}
