type TintSurface = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D | null;
};

// STV-PERF-013: retain the context handle of each private scratch canvas.
// Execute every original compositing operation, even for identical colors:
// reusing the raster changed production BREAK pixels in the browser oracle.
export function createStoryFxmTintCache() {
  const surfaces = new WeakMap<HTMLImageElement, TintSurface>();
  return (image: HTMLImageElement, color: [number, number, number], mode: "multiply" | "pma-additive" = "multiply") => {
    let surface = surfaces.get(image);
    if (!surface) {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      surface = { canvas, context: null };
      surfaces.set(image, surface);
    }
    const { canvas } = surface;
    const context = surface.context ?? (surface.context = canvas.getContext("2d"));
    if (!context) return image;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
    context.drawImage(image, 0, 0);
    context.fillStyle = `rgb(${color.map(channel => Math.round(Math.min(Math.max(channel, 0), 1) * 255)).join(" ")})`;
    if (mode === "pma-additive") {
      context.globalCompositeOperation = "source-in";
      context.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      context.globalCompositeOperation = "multiply";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = "destination-in";
      context.drawImage(image, 0, 0);
    }
    return canvas;
  };
}
