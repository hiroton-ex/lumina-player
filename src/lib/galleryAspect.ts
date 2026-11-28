import type { AppSettings } from "@/types/settings";

export const GALLERY_ASPECT_PRESETS: {
  label: string;
  w: number;
  h: number;
}[] = [
  { label: "16:9", w: 16, h: 9 },
  { label: "4:3", w: 4, h: 3 },
  { label: "1:1", w: 1, h: 1 },
  { label: "3:2", w: 3, h: 2 },
  { label: "2:3", w: 2, h: 3 },
  { label: "21:9", w: 21, h: 9 },
];

export function fixedAspectRatio(settings: AppSettings): number {
  const w = Math.max(1, settings.galleryThumbAspectW);
  const h = Math.max(1, settings.galleryThumbAspectH);
  return w / h;
}

/** CSS aspect-ratio 用（幅/高さの文字列 or 数値比） */
export function resolveGalleryAspectCss(
  settings: AppSettings,
  fileAspect: number | null | undefined
): string {
  if (settings.galleryThumbAspectMode === "perFile" && fileAspect != null) {
    return String(Math.max(0.2, Math.min(5, fileAspect)));
  }
  return String(fixedAspectRatio(settings));
}

export function normalizeAspectPair(w: number, h: number): { w: number; h: number } {
  return {
    w: Math.min(999, Math.max(1, Math.round(w))),
    h: Math.min(999, Math.max(1, Math.round(h))),
  };
}