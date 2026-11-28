export const IMAGE_ZOOM_MIN = 0.2;
export const IMAGE_ZOOM_MAX_SETTING_MIN = 2;
export const IMAGE_ZOOM_MAX_SETTING_MAX = 32;
export const DEFAULT_IMAGE_MAX_ZOOM = 8;

export function clampImageZoom(scale: number, maxZoom: number): number {
  const max = Math.max(IMAGE_ZOOM_MIN, maxZoom);
  return Math.min(max, Math.max(IMAGE_ZOOM_MIN, scale));
}

export function formatImageZoomScale(scale: number): string {
  if (scale >= 10) return `${Math.round(scale)}×`;
  const rounded = Math.round(scale * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded}×`;
  return `${rounded.toFixed(1)}×`;
}