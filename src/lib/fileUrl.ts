import { convertFileSrc } from "@tauri-apps/api/core";
import { readFile, stat } from "@tauri-apps/plugin-fs";
import { getExtension } from "@/lib/media";
import type { MediaKind } from "@/types/media";

const blobCache = new Map<string, string>();
const MAX_BLOB_BYTES = 8 * 1024 * 1024;

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
};

function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Sync URL for streaming playback (&lt;video&gt;/&lt;audio&gt;). */
export function pathToAssetUrl(path: string): string {
  if (!isTauri()) return "";
  try {
    return convertFileSrc(path);
  } catch {
    return "";
  }
}

/**
 * Blob fallback for small images only — never loads whole video/audio into RAM.
 */
export async function blobUrlFromPath(
  path: string,
  kind: MediaKind
): Promise<string | null> {
  if (kind !== "image") return null;

  const cached = blobCache.get(path);
  if (cached) return cached;

  try {
    const info = await stat(path);
    if (info.size > MAX_BLOB_BYTES) return null;

    const data = await readFile(path);
    const mime = MIME[getExtension(path)] ?? "image/jpeg";
    const url = URL.createObjectURL(new Blob([data], { type: mime }));
    blobCache.set(path, url);
    return url;
  } catch {
    return null;
  }
}

export function revokeBlobUrl(path: string): void {
  const url = blobCache.get(path);
  if (url) {
    URL.revokeObjectURL(url);
    blobCache.delete(path);
  }
}

/** Canvas 汚染を避けるため asset URL は fetch 経由で Blob 化する */
const MAX_UPSCALE_READ_BYTES = 80 * 1024 * 1024;

export async function imageBlobForProcessing(
  url: string,
  path?: string
): Promise<Blob> {
  try {
    const res = await fetch(url);
    if (res.ok) {
      return await res.blob();
    }
  } catch {
    /* readFile へ */
  }

  if (!isTauri() || !path) {
    throw new Error("画像を取得できません");
  }

  const info = await stat(path);
  if (info.size > MAX_UPSCALE_READ_BYTES) {
    throw new Error("超解像用に読み込むにはファイルが大きすぎます");
  }

  const data = await readFile(path);
  const mime = MIME[getExtension(path)] ?? "image/jpeg";
  return new Blob([data], { type: mime });
}