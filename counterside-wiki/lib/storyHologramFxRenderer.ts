import { storyHologramFxData, storyHologramFxQuads, type StoryHologramFxNode } from "./storyHologramFx";

const VERTEX = `attribute vec2 aPosition;attribute vec2 aUv;varying vec2 vUv;uniform vec2 uViewport;
void main(){gl_Position=vec4(aPosition*2.0/uViewport,0.0,1.0);vUv=aUv;}`;
export const STORY_HOLOGRAM_FX_FRAGMENT = `precision highp float;varying vec2 vUv;uniform sampler2D uTexture;uniform vec4 uColor;
void main(){gl_FragColor=clamp(2.0*uColor*texture2D(uTexture,vUv),0.0,1.0);}`;

export function createStoryHologramFxRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true,
    depth: false, stencil: false,
  });
  if (!gl) throw new Error("Hologram WebGL unavailable");
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Hologram shader failed");
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX), fragment = compile(gl.FRAGMENT_SHADER, STORY_HOLOGRAM_FX_FRAGMENT);
  const program = gl.createProgram()!; gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Hologram program failed");
  const buffer = gl.createBuffer()!, indices = gl.createBuffer()!;
  const textures = new Map<string, WebGLTexture>();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 2, 3, 0]), gl.STATIC_DRAW);
  gl.useProgram(program); gl.uniform1i(gl.getUniformLocation(program, "uTexture"), 0);
  const position = gl.getAttribLocation(program, "aPosition"), uv = gl.getAttribLocation(program, "aUv");
  const viewport = gl.getUniformLocation(program, "uViewport"), color = gl.getUniformLocation(program, "uColor");
  // STV-PERF-005: bufferData copies these CPU values before the next quad.
  const values = new Float32Array(16);
  let destroyed = false;
  return {
    async load(resolve: (file: string) => string | HTMLImageElement) {
      await Promise.all(Object.entries(storyHologramFxData.textures).map(async ([id, descriptor]) => {
        const source = resolve(descriptor.file);
        const image = typeof source === "string" ? new Image() : source;
        if (typeof source === "string") image.src = source;
        await image.decode();
        if (destroyed) return;
        const texture = gl.createTexture()!; textures.set(id, texture); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }));
    },
    render(nodes: StoryHologramFxNode[], width: number, height: number, alpha = 1) {
      if (destroyed) return;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program); gl.uniform2f(viewport, width, height);
      gl.enable(gl.BLEND);
      // Preserve additive RGB with zero coverage alpha. The browser's PMA
      // compositor then adds the light without occluding the story backdrop.
      // This canvas must be outside CSS filters, which discard alpha-zero RGB.
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.enableVertexAttribArray(position); gl.enableVertexAttribArray(uv);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 16, 8);
      for (const quad of storyHologramFxQuads(nodes, alpha)) {
        for (let index = 0; index < 4; index++) {
          const source = index * 2, target = index * 4;
          values[target] = quad.positions[source]; values[target + 1] = quad.positions[source + 1];
          values[target + 2] = quad.uv[source]; values[target + 3] = quad.uv[source + 1];
        }
        gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW); gl.uniform4fv(color, quad.color);
        gl.bindTexture(gl.TEXTURE_2D, textures.get(quad.texture)!); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      }

    },
    readPixels() {
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels;
    },
    getError() { return gl.getError(); },
    destroy() {
      destroyed = true;
      textures.forEach(texture => gl.deleteTexture(texture)); textures.clear();
      gl.deleteBuffer(buffer); gl.deleteBuffer(indices); gl.deleteProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
