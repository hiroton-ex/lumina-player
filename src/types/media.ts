export type MediaKind = "video" | "audio" | "image" | "unknown";
export type AppScreen = "home" | "player";
export type HomeViewMode = "grid" | "list";
/** all = 全メディアを一覧 / bySource = 読み込み元フォルダごと */
export type LibraryGroupMode = "all" | "bySource";
export type PlaybackRate = 0.5 | 0.75 | 1 | 1.25 | 1.5 | 1.75 | 2;
export type ThemeMode = "light" | "dark";

/** フォルダスキャン時に読み込む種別 */
export interface MediaKindFilter {
  video: boolean;
  audio: boolean;
  image: boolean;
}

export interface MediaSource {
  id: string;
  /** フォルダパス、またはファイル群の代表パス */
  rootPath: string;
  label: string;
  kind: "folder" | "files";
  /** フォルダ読み込み時の種別フィルター */
  filter?: MediaKindFilter;
}

export interface MediaItem {
  id: string;
  path: string;
  name: string;
  extension: string;
  kind: MediaKind;
  sourceId: string;
  /** Runtime blob/object URL for local playback */
  url?: string;
  thumbnailUrl?: string;
}

export interface TrimRange {
  start: number;
  end: number;
}

export interface ImageViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  fitToScreen: boolean;
}

export interface SlideshowState {
  enabled: boolean;
  intervalSec: number;
}

export interface PlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: PlaybackRate;
  muted: boolean;
  /** 1曲リピート（動画・音楽） */
  repeat: boolean;
}

export const PLAYBACK_RATES: PlaybackRate[] = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const VIDEO_EXTENSIONS = ["mp4", "webm", "mkv", "avi", "mov"];
export const AUDIO_EXTENSIONS = ["mp3", "wav", "flac", "ogg", "aac", "m4a"];
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "svg", "bmp"];