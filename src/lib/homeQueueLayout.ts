export const QUEUE_PAD = 8;
export const QUEUE_HEADER = 32;
export const QUEUE_INFO = 56;
export const QUEUE_GAP = 8;

export const QUEUE_MIN_WIDTH = 200;
export const QUEUE_MAX_WIDTH = 520;

export const DEFAULT_VIDEO_ASPECT = 16 / 9;
export const AUDIO_DOCK_ASPECT = 1;

export function clampQueueWidth(width: number): number {
  return Math.min(QUEUE_MAX_WIDTH, Math.max(QUEUE_MIN_WIDTH, Math.round(width)));
}

/** パネル全体の高さ（動画領域のアスペクト比を維持） */
export function homeQueuePanelHeight(
  width: number,
  mediaAspect: number
): number {
  const innerW = Math.max(1, width - QUEUE_PAD * 2);
  const mediaH = innerW / Math.max(0.25, mediaAspect);
  return Math.round(
    QUEUE_HEADER + QUEUE_PAD + mediaH + QUEUE_GAP + QUEUE_INFO + QUEUE_PAD
  );
}