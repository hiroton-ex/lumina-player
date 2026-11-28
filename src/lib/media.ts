import { pathToAssetUrl as assetUrlFromPath } from "@/lib/fileUrl";
import { mediaIdFromPath } from "@/lib/mediaId";
import {
  AUDIO_EXTENSIONS,
  IMAGE_EXTENSIONS,
  MediaItem,
  MediaKind,
  VIDEO_EXTENSIONS,
} from "@/types/media";

export function getExtension(path: string): string {
  const parts = path.split(/[\\/]/).pop()?.split(".") ?? [];
  return (parts.length > 1 ? parts.pop() : "")?.toLowerCase() ?? "";
}

export function classifyKind(ext: string): MediaKind {
  if (VIDEO_EXTENSIONS.includes(ext)) return "video";
  if (AUDIO_EXTENSIONS.includes(ext)) return "audio";
  if (IMAGE_EXTENSIONS.includes(ext)) return "image";
  return "unknown";
}

export function fileNameFromPath(path: string): string {
  const base = path.split(/[\\/]/).pop() ?? path;
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(0, dot) : base;
}

export function createMediaItem(
  path: string,
  sourceId: string,
  url?: string
): MediaItem {
  const extension = getExtension(path);
  return {
    id: mediaIdFromPath(path),
    path,
    name: fileNameFromPath(path),
    extension,
    kind: classifyKind(extension),
    sourceId,
    url,
  };
}

export function pathToAssetUrl(path: string): string {
  return assetUrlFromPath(path);
}

export { blobUrlFromPath } from "@/lib/fileUrl";

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function kindLabel(kind: MediaKind): string {
  switch (kind) {
    case "video":
      return "動画";
    case "audio":
      return "音楽";
    case "image":
      return "画像";
    default:
      return "メディア";
  }
}