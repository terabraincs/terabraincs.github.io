import type { Spine } from "@pixi-spine/runtime-3.7";
import type { SpineMesh, SpineSprite } from "@pixi-spine/base";
import type { BaseTexture, GLTexture, Mesh, MeshMaterial, Renderer, Texture } from "pixi.js";
import { sharedSpineEffectTextureUrl } from "./spineEffectAssetUrl";

type Pixi = typeof import("pixi.js");
type RenderedSlot = { currentMesh?: SpineMesh; currentSprite?: SpineSprite };

export type SpineEmissionFrame = {
  readonly strength: number;
  readonly color: readonly [number, number, number, number];
  readonly tintMask?: {
    readonly mix: number;
    readonly tint: readonly [number, number, number, number];
    readonly black: readonly [number, number, number, number];
  };
};

export type SpineEmissionTextureSource = {
  readonly files: readonly [string, ...string[]];
  readonly repeat: boolean;
};

export type SpineEmissionAssets = {
  readonly texture: SpineEmissionTextureSource;
  readonly mask?: SpineEmissionTextureSource;
};

type SpineEmissionTextures = { emission: Texture; mask?: Texture };

export function createSpineEmissionMaterial(pixi: Pixi, texture: Texture, emission: Texture, frame: SpineEmissionFrame, mask?: Texture) {
  const program = pixi.Program.from(`
    attribute vec2 aVertexPosition, aTextureCoord;
    uniform mat3 projectionMatrix, translationMatrix, uTextureMatrix;
    varying vec2 vUv;
    void main() {
      gl_Position = vec4((projectionMatrix * translationMatrix * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
      vUv = (uTextureMatrix * vec3(aTextureCoord, 1.0)).xy;
    }
  `, `
    precision mediump float;
    uniform sampler2D uSampler, uEmission;
    uniform vec4 uColor, uEmissionColor;
    uniform float uAdditiveSlot, uEmissionStrength;
    ${mask ? `uniform sampler2D uBlackMask;
    uniform vec4 uMaterialTint;
    uniform vec4 uBlackTint;
    uniform float uEmissiveMix;` : ""}
    varying vec2 vUv;
    void main() {
      vec4 light = vec4(uColor.rgb, uColor.a * (1.0 - uAdditiveSlot));
      ${mask ? `
      light *= vec4(uMaterialTint.rgb * uMaterialTint.a, uMaterialTint.a);
      ` : ""}
      vec4 texel = texture2D(uSampler, vUv);
      float glow = 2.0 * dot(light.rgb, vec3(0.30, 0.59, 0.11)) * texture2D(uEmission, vUv).r * uEmissionStrength;
      ${mask ? `
      // Spine/Skeleton TintMask Emissive, unkeyworded D3D11 pass.
      vec4 blackPoint = vec4((1.0 - texel.rgb) * uBlackTint.rgb * (texel.a * light.a * uMaterialTint.a), 0.0);
      vec4 tinted = texel * light + blackPoint;
      vec4 emissive = texel * light + blackPoint * texture2D(uBlackMask, vUv).r + uEmissionColor * glow;
      gl_FragColor = mix(tinted, emissive, uEmissiveMix);
      ` : `gl_FragColor = texel * light + uEmissionColor * glow;`}
    }
  `);
  return new pixi.MeshMaterial(texture, { program, uniforms: {
    uEmission: emission, uEmissionColor: new Float32Array(frame.color), uEmissionStrength: frame.strength, uAdditiveSlot: 0,
    ...(mask && { uBlackMask: mask, uMaterialTint: new Float32Array(4), uBlackTint: new Float32Array(4), uEmissiveMix: 0 }),
  } });
}

export function createSpineEmissionQuad(pixi: Pixi, material: MeshMaterial) {
  const geometry = new pixi.Geometry()
    .addAttribute("aVertexPosition", [0, 0, 0, 0, 0, 0, 0, 0], 2)
    .addAttribute("aTextureCoord", [0, 0, 1, 0, 1, 1, 0, 1], 2)
    .addIndex([0, 1, 2, 0, 2, 3]);
  return new pixi.Mesh(geometry, material);
}

export function fitSpineEmissionQuad(quad: Mesh<MeshMaterial>, sprite: SpineSprite) {
  const { orig, trim } = sprite.texture;
  const x = (trim?.x ?? 0) - sprite.anchor.x * orig.width;
  const y = (trim?.y ?? 0) - sprite.anchor.y * orig.height;
  const right = x + (trim?.width ?? orig.width), bottom = y + (trim?.height ?? orig.height);
  quad.geometry.getBuffer("aVertexPosition").update([x, y, right, y, right, bottom, x, bottom]);
  quad.shader.texture = sprite.texture;
}

export function loadSpineEmissionImages(source: SpineEmissionAssets, baseUrl: URL,
  signal: AbortSignal, loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>) {
  const loadLevels = (texture: SpineEmissionTextureSource) =>
    Promise.all(texture.files.map(file => loadImage(sharedSpineEffectTextureUrl(new URL(file, baseUrl)), signal)));
  return Promise.all([loadLevels(source.texture), source.mask && loadLevels(source.mask)]);
}

export async function loadSpineEmissionTextures(pixi: Pixi, source: SpineEmissionAssets, baseUrl: URL,
  signal: AbortSignal, loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>) {
  const [emissionLevels, maskLevels] = await loadSpineEmissionImages(source, baseUrl, signal, loadImage);
  signal.throwIfAborted();
  function createTexture([image, ...mips]: HTMLImageElement[], repeat: boolean) {
    class EmissionResource extends pixi.ImageResource {
      override upload(renderer: Renderer, base: BaseTexture, texture: GLTexture) {
        if (!super.upload(renderer, base, texture)) return false;
        const { gl } = renderer;
        mips.forEach((mip, index) => {
          gl.texImage2D(base.target, index + 1, texture.internalFormat, base.format, texture.type, mip);
        });
        return true;
      }

      override style(renderer: Renderer, base: BaseTexture, texture: GLTexture) {
        renderer.texture.setStyle(base, texture);
        if (mips.length) {
          // Unity's Bilinear mode uses bilinear sampling within the nearest mip.
          const { gl } = renderer;
          gl.texParameteri(base.target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
        }
        return true;
      }
    }
    return new pixi.Texture(new pixi.BaseTexture(new EmissionResource(image, { autoLoad: false, createBitmap: false }), {
      alphaMode: pixi.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
      scaleMode: pixi.SCALE_MODES.LINEAR,
      wrapMode: repeat ? pixi.WRAP_MODES.REPEAT : pixi.WRAP_MODES.CLAMP,
      mipmap: mips.length ? pixi.MIPMAP_MODES.ON_MANUAL : pixi.MIPMAP_MODES.OFF,
    }));
  }
  const emission = createTexture(emissionLevels, source.texture.repeat);
  const mask = maskLevels && createTexture(maskLevels, source.mask!.repeat);
  return { emission, mask, dispose() { emission.destroy(true); mask?.destroy(true); } };
}

export function createSpineEmissionRenderer(pixi: Pixi, spine: Spine, { emission, mask }: SpineEmissionTextures) {
  const sprites = new Map<SpineSprite, Mesh<MeshMaterial>>();
  const meshes = new Map<SpineMesh, MeshMaterial>();
  const visibleSprites = new Set<SpineSprite>();
  const originalMaterials = new Map<SpineMesh, { shader: MeshMaterial; blend: SpineMesh["blendMode"] }>();
  const slots = spine.skeleton.slots as readonly RenderedSlot[];

  function clearFrame() {
    for (const sprite of visibleSprites) {
      if (!sprite.destroyed) sprite.renderable = true;
      sprites.get(sprite)!.visible = false;
    }
    for (const [mesh, { shader, blend }] of originalMaterials) {
      if (mesh.destroyed) continue;
      mesh.shader = shader;
      mesh.blendMode = blend;
    }
    visibleSprites.clear();
    originalMaterials.clear();
  }

  function update(frame: SpineEmissionFrame | undefined) {
    if (!frame) return;
    for (const slot of slots) {
      const attachment = slot.currentMesh ?? slot.currentSprite;
      if (!attachment?.parent?.visible || !attachment.visible || !attachment.renderable) continue;
      const blend = attachment.blendMode;
      if (blend !== pixi.BLEND_MODES.NORMAL && blend !== pixi.BLEND_MODES.ADD) continue;
      let shader: MeshMaterial;
      if (slot.currentMesh) {
        const mesh = slot.currentMesh;
        shader = meshes.get(mesh) ?? createSpineEmissionMaterial(pixi, mesh.texture, emission, frame, mask);
        meshes.set(mesh, shader);
        shader.texture = mesh.texture;
        shader.tint = mesh.tint;
        originalMaterials.set(mesh, { shader: mesh.shader, blend });
        mesh.shader = shader;
        mesh.blendMode = pixi.BLEND_MODES.NORMAL;
      } else {
        const sprite = slot.currentSprite!;
        let quad = sprites.get(sprite);
        if (!quad) {
          quad = createSpineEmissionQuad(pixi, createSpineEmissionMaterial(pixi, sprite.texture, emission, frame, mask));
          quad.transform = sprite.transform;
          sprite.parent.addChildAt(quad, sprite.parent.getChildIndex(sprite) + 1);
          sprites.set(sprite, quad);
          fitSpineEmissionQuad(quad, sprite);
        } else if (quad.shader.texture !== sprite.texture) {
          fitSpineEmissionQuad(quad, sprite);
        }
        quad.visible = true;
        quad.alpha = sprite.alpha;
        shader = quad.shader;
        shader.tint = sprite.tint;
        sprite.renderable = false;
        visibleSprites.add(sprite);
      }
      shader.uniforms.uAdditiveSlot = blend === pixi.BLEND_MODES.ADD ? 1 : 0;
      shader.uniforms.uEmissionStrength = frame.strength;
      shader.uniforms.uEmissionColor.set(frame.color);
      if (frame.tintMask) {
        shader.uniforms.uEmissiveMix = frame.tintMask.mix;
        shader.uniforms.uMaterialTint.set(frame.tintMask.tint);
        shader.uniforms.uBlackTint.set(frame.tintMask.black);
      }
    }
  }

  return { clearFrame, update, dispose() {
    clearFrame();
    for (const quad of sprites.values()) {
      if (!quad.destroyed) quad.destroy();
    }
  } };
}

export async function loadSpineBodyEmission(pixi: Pixi, spine: Spine, source: SpineEmissionAssets, baseUrl: URL,
  signal: AbortSignal, loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>) {
  const textures = await loadSpineEmissionTextures(pixi, source, baseUrl, signal, loadImage);
  const renderer = createSpineEmissionRenderer(pixi, spine, textures);
  return { ...renderer, dispose() { renderer.dispose(); textures.dispose(); } };
}
