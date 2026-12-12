import { setCloudflareImageSource } from "@/lib/cloudflareCatalogImages";
import { AWAKEN_CIRCUIT, CARD_ARTWORK } from "./characterCardAppearance";

export type MakerLayerId = string;

export const MAKER_CARD_SIZE = { width: CARD_ARTWORK.width * 3, height: CARD_ARTWORK.height * 3 } as const;
export const MAKER_ITEM_SIZE = { width: 768, height: 768 } as const;

export type MakerLayer = {
  id: MakerLayerId;
  role?: "background" | "image";
  src: string;
  label: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  flipX: boolean;
  visible: boolean;
  fit?: "fill" | "contain" | "cover";
  effect?: "awaken";
};

export type MakerScene = {
  width: number;
  height: number;
  layers: MakerLayer[];
};

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 32_000_000;
const ACCEPTED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function finiteOr(value: number, fallback: number) {
  return Number.isFinite(value) ? value : fallback;
}

export function getMakerOutputSize(scene: MakerScene): { width: number; height: number } {
  return { width: scene.width, height: scene.height };
}

/** Mirrors CharacterAwakenCircuit's clipped mirror, centered plane and repeating UV offset. */
function drawAwakenCircuit(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  timeMs: number,
) {
  const planeWidth = width * AWAKEN_CIRCUIT.planeWidth;
  const planeHeight = height * AWAKEN_CIRCUIT.planeHeight;
  const tileHeight = planeHeight * AWAKEN_CIRCUIT.tileHeight;
  const phase = ((finiteOr(timeMs, 0) % AWAKEN_CIRCUIT.durationMs) + AWAKEN_CIRCUIT.durationMs) % AWAKEN_CIRCUIT.durationMs / AWAKEN_CIRCUIT.durationMs;
  const pattern = context.createPattern(image, "repeat");
  if (!pattern) return;
  pattern.setTransform(new DOMMatrix()
    .translate(-AWAKEN_CIRCUIT.travelX * planeWidth * phase, -tileHeight * phase)
    .scale(planeWidth / image.naturalWidth, tileHeight / image.naturalHeight));

  context.save();
  context.beginPath();
  context.rect(-width / 2, -height / 2, width, height);
  context.clip();
  context.scale(-1, 1);
  context.rotate(AWAKEN_CIRCUIT.rotationDegrees * Math.PI / 180);
  context.scale(AWAKEN_CIRCUIT.scale, AWAKEN_CIRCUIT.scale);
  context.translate(-planeWidth / 2, -planeHeight / 2);
  context.fillStyle = pattern;
  context.fillRect(0, 0, planeWidth, planeHeight);
  context.restore();
}

/** Image loading never sends local files to a server or uses an image proxy. */
export function loadMakerImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }
    image.decoding = "async";
    image.onload = () => {
      image.onload = null;
      image.onerror = null;
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error("이미지의 크기를 확인할 수 없습니다."));
        return;
      }
      resolve(image);
    };
    image.onerror = () => {
      image.onload = null;
      image.onerror = null;
      reject(new Error("이미지를 불러오지 못했습니다. 다른 이미지를 선택해 주세요."));
    };
    void setCloudflareImageSource(image, src);
  });
}

/** The caller owns the returned object URL and must revoke it when no longer used. */
export async function readMakerFile(file: File): Promise<{ url: string; width: number; height: number }> {
  if (!ACCEPTED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    throw new Error("PNG, JPG, WebP 이미지만 사용할 수 있습니다.");
  }
  if (file.size === 0) {
    throw new Error("비어 있는 파일은 사용할 수 없습니다.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("25MB 이하의 이미지를 선택해 주세요.");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadMakerImage(url);
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (width * height > MAX_IMAGE_PIXELS) {
      throw new Error("이미지 해상도가 너무 큽니다. 3,200만 화소 이하로 줄여 주세요.");
    }
    return { url, width, height };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Uses scene dimensions as output pixels, without device-pixel-ratio scaling. */
export function drawMakerScene(
  canvas: HTMLCanvasElement,
  scene: MakerScene,
  images: ReadonlyMap<string, HTMLImageElement>,
  timeMs = 0,
): void {
  if (!Number.isSafeInteger(scene.width) || !Number.isSafeInteger(scene.height) || scene.width < 1 || scene.height < 1) {
    throw new Error("올바른 이미지 크기를 지정해 주세요.");
  }
  const output = getMakerOutputSize(scene);
  if (canvas.width !== output.width) canvas.width = output.width;
  if (canvas.height !== output.height) canvas.height = output.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("이 브라우저에서 이미지 편집을 시작할 수 없습니다.");

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.clearRect(0, 0, output.width, output.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.save();
  context.beginPath();
  context.rect(0, 0, scene.width, scene.height);
  context.clip();
  for (const layer of scene.layers) {
    if (!layer.visible || !layer.src) continue;
    const image = images.get(layer.src);
    if (!image || !image.complete || !image.naturalWidth || !image.naturalHeight) continue;
    const isBackground = layer.role === "background" || (!layer.role && layer.id === "background");
    const fit = layer.fit ?? (isBackground ? "cover" : "contain");
    const inset = isBackground ? 1 : 0.8;
    const fitScale = fit === "cover"
      ? Math.max(scene.width / image.naturalWidth, scene.height / image.naturalHeight)
      : Math.min((scene.width * inset) / image.naturalWidth, (scene.height * inset) / image.naturalHeight);
    const scale = Math.max(0, finiteOr(layer.scale, 100)) / 100;
    if (scale === 0) continue;
    const width = (fit === "fill" ? scene.width : image.naturalWidth * fitScale) * scale;
    const height = (fit === "fill" ? scene.height : image.naturalHeight * fitScale) * scale;
    context.save();
    context.globalAlpha = Math.max(0, Math.min(1, finiteOr(layer.opacity, 100) / 100));
    context.translate(scene.width * finiteOr(layer.x, 50) / 100, scene.height * finiteOr(layer.y, 50) / 100);
    context.rotate(finiteOr(layer.rotation, 0) * Math.PI / 180);
    context.scale(layer.flipX ? -1 : 1, 1);
    if (layer.effect === "awaken") {
      drawAwakenCircuit(context, image, scene.width * scale, scene.height * scale, timeMs);
    } else {
      context.drawImage(image, -width / 2, -height / 2, width, height);
    }
    context.restore();
  }

  context.restore();
  context.restore();
}

export function makerCanvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG 파일을 만들지 못했습니다. 이미지 크기를 줄여 다시 시도해 주세요."));
      }, "image/png");
    } catch {
      reject(new Error("이미지를 저장할 수 없습니다. 외부 이미지의 접근 권한을 확인하거나 직접 선택한 파일을 사용해 주세요."));
    }
  });
}
