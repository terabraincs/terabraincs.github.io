"use client";

import { setCloudflareImageSource } from "@/lib/cloudflareCatalogImages";
import { useEffect, useMemo, useRef } from "react";
import { sampleStoryWaveCurve, type StoryWaveFxmClock } from "@/lib/storyWaveFxm";
import type { StoryShaderClock } from "@/lib/storyShaderTime";
import { StoryCameraCapture } from "@/lib/storyCameraCapture";
import { getStoryWaveSurface, multiplyStoryWaveMatrices } from "@/lib/storyWaveViewport";
import { getStoryWaveDistortionAmountFactor } from "@/lib/storyWaveDistortionAmount";
import { getStoryWaveDistortionBatches } from "@/lib/storyWaveDistortionBatches";

import type {
  StoryWaveDistortionEffect as StoryWaveDistortionEffectData,
} from "@/lib/storyPlayback";

import { STORY_WAVE_DISTORTION_VERTEX_SHADER as VERTEX_SHADER, STORY_WAVE_DISTORTION_FRAGMENT_SHADER as FRAGMENT_SHADER } from "@/lib/storyWaveDistortionShader";

import { StoryWaveRotation } from "@/lib/storyWaveRotation";
import { getStoryWaveDistortionMatrix } from "@/lib/storyWaveDistortionTransform";

const SOURCE_SHADER = "NKC/NKC_DISTORTION";

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("WAVE distortion shader creation failed");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "WAVE distortion shader compile failed");
  }
  return shader;
}

function loadImage(path: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`WAVE distortion texture load failed: ${path}`));
    void setCloudflareImageSource(image, path);
  });
}

function createTexture(
  gl: WebGLRenderingContext,
  image: TexImageSource | null,
  wrapU: number,
  wrapV: number,
) {
  const texture = gl.createTexture();
  if (!texture) throw new Error("WAVE distortion texture creation failed");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  if (image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  const wrap = (value: number) => value === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap(wrapU));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap(wrapV));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return texture;
}


export default function StoryWaveDistortionEffect({
  effect,
  processId,
  paused,
  sourceClock,
  shaderClock,
  className,
}: {
  effect: StoryWaveDistortionEffectData;
  processId: string;
  paused: boolean;
  sourceClock?: StoryWaveFxmClock;
  shaderClock: StoryShaderClock;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  const rotation = useMemo(() => sourceClock?.distortionRotation ?? new StoryWaveRotation(effect), [effect, sourceClock]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: false,
    });
    if (!canvas || !gl) return;
    const vertexTextureUnits = Number(gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS));
    if (vertexTextureUnits < 3) {
      canvas.dataset.storyWaveDistortionError = `vertex-texture-units-${vertexTextureUnits}`;
      return;
    }

    const projectionOutput = new Float32Array(9), matrixOutput = new Float32Array(9);
    let disposed = false;
    let errorCheckTimer = 0;
    let animationFrame = 0;
    let elapsed = 0;
    let previous = performance.now();
    const capture = new StoryCameraCapture();
    let captureFrames=0, captureDraws=0, captureBatches=0;
    let screenWidth=1,screenHeight=1;
    const resources: Array<WebGLBuffer | WebGLProgram | WebGLShader | WebGLTexture> = [];
    const captureCanvas = document.createElement("canvas");
    captureCanvas.width = 1920;
    captureCanvas.height = 1080;

    const unsubscribe = rotation.subscribe(() => {
      canvas.dataset.storyWaveRotation = "STV-GO-009";
      canvas.dataset.storyWaveRotationPath = rotation.profile.path;
      canvas.dataset.storyWaveRotationQuaternion = rotation.quaternion.join(",");
      canvas.dataset.storyWaveRotationFrame = String(rotation.frame);
      canvas.dataset.storyWaveRotationInput = String(sourceClock?.inputDelta ?? rotation.delta);
      canvas.dataset.storyWaveRotationPlayerTime = String(rotation.playerTime);
      canvas.dataset.storyWaveRotationCompleted = String(rotation.completed);
      canvas.dataset.storyWaveRotationStopped = String(rotation.stopped);
      document.dispatchEvent(new CustomEvent("story-wave-rotation-snapshot", { detail: canvas }));
    });
    Promise.all([
      loadImage(effect.textures.noise.path),
      loadImage(effect.textures.base.path),
      loadImage(effect.textures.mask.path),
    ]).then(([noiseImage, baseImage, maskImage]) => {
      if (disposed) return;
      const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = gl.createProgram();
      if (!program) throw new Error("WAVE distortion program creation failed");
      resources.push(vertexShader, fragmentShader, program);
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "WAVE distortion program link failed");
      }
      gl.useProgram(program);

      const position = gl.createBuffer();
      const uv = gl.createBuffer();
      const index = gl.createBuffer();
      if (!position || !uv || !index) throw new Error("WAVE distortion mesh buffer creation failed");
      resources.push(position, uv, index);
      gl.bindBuffer(gl.ARRAY_BUFFER, position);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(effect.mesh.positions), gl.STATIC_DRAW);
      const positionLocation = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, uv);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(effect.mesh.uvs), gl.STATIC_DRAW);
      const uvLocation = gl.getAttribLocation(program, "a_uv");
      gl.enableVertexAttribArray(uvLocation);
      gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(effect.mesh.indices), gl.STATIC_DRAW);

      const screenTexture = createTexture(gl, null, 1, 1);
      const noiseTexture = createTexture(
        gl,
        noiseImage,
        effect.textures.noise.wrapU,
        effect.textures.noise.wrapV,
      );
      const baseTexture = createTexture(
        gl,
        baseImage,
        effect.textures.base.wrapU,
        effect.textures.base.wrapV,
      );
      const maskTexture = createTexture(
        gl,
        maskImage,
        effect.textures.mask.wrapU,
        effect.textures.mask.wrapV,
      );
      resources.push(screenTexture, noiseTexture, baseTexture, maskTexture);
      const uniforms = new Map<string, WebGLUniformLocation | null>();
      const location = (name: string) => {
        if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
        return uniforms.get(name)!;
      };
      [screenTexture, noiseTexture, baseTexture, maskTexture].forEach((texture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      });
      gl.uniform1i(location("u_screen"), 0);
      gl.uniform1i(location("u_noise"), 1);
      gl.uniform1i(location("u_base"), 2);
      gl.uniform1i(location("u_mask"), 3);
      gl.uniform1f(location("u_amount_factor"), getStoryWaveDistortionAmountFactor(effect.material.deltaTime));

      canvas.width = 1920;
      canvas.height = 1080;
      gl.viewport(0, 0, 1920, 1080);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      canvas.dataset.storyWaveDistortionReady = "true";

      const render = (now: number) => {
        if (disposed) return;
        const shaderTime = shaderClock.advance(now);
        const delta = Math.min(Math.max((now - previous) / 1000, 0), 0.1);
        previous = now;
        if (sourceClock) elapsed = sourceClock.advance(now, pausedRef.current);
        else if (!pausedRef.current) {
          elapsed = Math.min(elapsed + delta, 3.2);
          rotation.step(elapsed, delta);
        }
        gl.clear(gl.COLOR_BUFFER_BIT);

        const surface = getStoryWaveSurface(canvas, sourceClock?.instanceId, projectionOutput);
        if (!surface) {
          if (!sourceClock?.stopped) animationFrame=requestAnimationFrame(render);
          return;
        }
        const ratio=window.devicePixelRatio||1;
        const width=Math.max(1,Math.round(surface.bounds.width*ratio));
        const height=Math.max(1,Math.round(surface.bounds.height*ratio));
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
        if(captureCanvas.width!==width||captureCanvas.height!==height){captureCanvas.width=width;captureCanvas.height=height;}
        gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT);
        const upload = () => {
          gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,screenTexture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);
          if(screenWidth!==width||screenHeight!==height){
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            screenWidth=width;screenHeight=height;
          }
          gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,captureCanvas);
        };

        canvas.dataset.storyWaveRotationProjection = Array.from(surface.projection).join(",");
        const activeLayers = effect.layers.filter((layer) => {
          const localTime = elapsed - layer.startTime;
          return !sourceClock?.stopped && localTime >= 0 && localTime <= layer.duration;
        });
        const activeBatches = getStoryWaveDistortionBatches(activeLayers);
        if(activeLayers.length){
          const roots=[
            surface.camera.querySelector<HTMLElement>('[data-story-layer="background-manager"]'),
            surface.camera.querySelector<HTMLElement>('[data-story-layer="actor-stage"]'),
            surface.camera.querySelector<HTMLCanvasElement>(`[data-story-wave-aura-mesh][data-story-wave-clock-id="${sourceClock?.instanceId}"]`),
            surface.camera.querySelector<HTMLCanvasElement>(`[data-story-fxm-player-duration][data-story-wave-clock-id="${sourceClock?.instanceId}"]`),
          ].filter((node):node is HTMLElement=>node!==null);
          try {
            capture.capture(roots,captureCanvas,surface.bounds);
            delete canvas.dataset.storyWaveDistortionError;
            captureFrames++;
            canvas.dataset.storyGrabPassSources=String(capture.drawn);
          } catch(error){
            canvas.dataset.storyWaveDistortionError=error instanceof Error?error.message:String(error);
            if(!sourceClock?.stopped)animationFrame=requestAnimationFrame(render);
            return;
          }
          upload();
        }
        activeBatches.forEach((batch, batchIndex) => {
          captureBatches++;
          batch.forEach((layer) => {
          const localTime = elapsed - layer.startTime;
          const progress = layer.duration > 0 ? Math.min(localTime / layer.duration, 1) : 1;
          canvas.dataset.storyWaveRotationDrawPath = layer.path;
          gl.uniformMatrix3fv(
            location("u_matrix"),
            false,
            multiplyStoryWaveMatrices(surface.projection, getStoryWaveDistortionMatrix(
              layer.transformChain,
              elapsed,
              rotation.forPath(layer.path),
            ), matrixOutput),
          );
          gl.uniform2fv(location("u_noise_scale"), layer.noiseScale);
          gl.uniform2fv(location("u_base_scale"), layer.baseScale);
          gl.uniform2fv(location("u_base_offset"), layer.baseOffset);
          // All layers share Unity _Time.y. Their evaluators still use FXM time.
          gl.uniform1f(location("u_shader_time"), shaderTime);
          gl.uniform1f(location("u_speed"), layer.speed);
          gl.uniform1f(
            location("u_distortion"),
            sampleStoryWaveCurve(layer.distortionCurve, progress, 0) * layer.distortionMultiplier,
          );
          gl.drawElements(gl.TRIANGLES, effect.mesh.indices.length, gl.UNSIGNED_SHORT, 0);
          captureDraws++;
          });
          if (batchIndex < activeBatches.length - 1) {
            gl.flush();
            const context = captureCanvas.getContext("2d");
            context?.drawImage(canvas, 0, 0, captureCanvas.width, captureCanvas.height);
            upload();
          }
        });
        canvas.dataset.storyGrabPassFrames=String(captureFrames);
        canvas.dataset.storyGrabPassDraws=String(captureDraws);
        canvas.dataset.storyGrabPassBatches=String(captureBatches);
        canvas.dataset.storyGrabPassWidth=String(width);
        canvas.dataset.storyGrabPassHeight=String(height);
        // getError is diagnostic only and can synchronously wait on the GPU.
        // Coalesce health checks outside rendering; keep every draw and clock
        // update, including all GrabPass batches, at its original frequency.
        if (!errorCheckTimer) errorCheckTimer = window.setTimeout(() => {
          errorCheckTimer = 0;
          if (disposed) return;
          const glError = gl.getError();
          if (glError !== gl.NO_ERROR) canvas.dataset.storyWaveDistortionError = `webgl-${glError}`;
        }, 250);
        canvas.dataset.storyWaveDistortionElapsed = elapsed.toFixed(3);
        canvas.dataset.storyShaderTime = String(shaderTime);
        canvas.dataset.storyWaveClockTime = String(elapsed);
        canvas.dataset.storyWaveClockStopped = String(sourceClock?.stopped ?? false);
        if (!sourceClock?.stopped) animationFrame = requestAnimationFrame(render);
      };
      animationFrame = requestAnimationFrame(render);
    }).catch((error) => {
      canvas.dataset.storyWaveDistortionError = error instanceof Error ? error.message : "unknown-error";
    });

    return () => {
      disposed = true;
      window.clearTimeout(errorCheckTimer);
      unsubscribe();
      cancelAnimationFrame(animationFrame);
      resources.forEach((resource) => {
        if (resource instanceof WebGLTexture) gl.deleteTexture(resource);
        else if (resource instanceof WebGLBuffer) gl.deleteBuffer(resource);
        else if (resource instanceof WebGLProgram) gl.deleteProgram(resource);
        else if (resource instanceof WebGLShader) gl.deleteShader(resource);
      });
    };
  }, [effect, processId, sourceClock, shaderClock, rotation]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      data-story-grabpass="STV-GO-004"
      data-story-distortion-amount="STV-GO-008"
      data-story-distortion-amount-factor={getStoryWaveDistortionAmountFactor(effect.material.deltaTime)}
      data-story-wave-distortion-mesh={effect.mesh.name}
      data-story-wave-distortion-shader={effect.shader.name}
      data-story-wave-distortion-source-shader={SOURCE_SHADER}
      data-story-wave-distortion-layers={effect.layers.length}
      data-story-wave-clock={sourceClock ? "STV-GO-003" : undefined}
      data-story-wave-clock-id={sourceClock?.instanceId}
      data-story-wave-time-scale={sourceClock?.player.timeScale}
      data-story-shader-clock="STV-GO-006"
      data-story-shader-scene-id={shaderClock.sceneId}
      aria-hidden="true"
    />
  );
}
