// STV-MAP-088: front/back/front-low UI CanvasScaler only. The scene's MID
// WorldSpace Canvas and world camera projection are separate consumers.
const f = Math.fround;
export const storyFrontCanvasAspectSwitch = f(1.777);

export function getStoryFrontCanvasScale(
  width: number, height: number, cameraAspect = width / height,
) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 1;
  // NKCUIManager.SetAspect selects height at/above1.777f, not min(width,height).
  const match = f(cameraAspect) >= storyFrontCanvasAspectSwitch ? 1 : 0;
  const logWidth = f(Math.log(f(width / 1920)) / Math.log(2));
  const logHeight = f(Math.log(f(height / 1080)) / Math.log(2));
  const logScale = f(logWidth + f(f(logHeight - logWidth) * match));
  const scale = f(Math.pow(2, logScale));
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}
