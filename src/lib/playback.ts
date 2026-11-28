/** UI 向けに再生位置をストアへ書き込む間隔（ms） */
export const PLAYBACK_TIME_PUBLISH_MS = 250;

export function shouldPublishPlaybackTime(
  lastPublishedMs: number,
  nowMs = performance.now()
): boolean {
  return nowMs - lastPublishedMs >= PLAYBACK_TIME_PUBLISH_MS;
}