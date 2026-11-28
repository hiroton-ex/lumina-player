import type { MediaItem } from "@/types/media";

function pathKey(path: string): string {
  return path.replace(/\\/g, "/").toLowerCase();
}

/** 同じファイルパスの重複を除去（最後に登場したエントリを優先） */
export function dedupePlaylistByPath(items: MediaItem[]): MediaItem[] {
  const map = new Map<string, MediaItem>();
  for (const item of items) {
    map.set(pathKey(item.path), item);
  }
  return Array.from(map.values());
}