import {
  HomeViewMode,
  LibraryGroupMode,
  MediaKindFilter,
  ThemeMode,
} from "@/types/media";
import type { UpscaleSettings } from "@/types/upscale";
import type { ColorSettings, TypographySettings } from "@/types/appearance";
export type GalleryThumbAspectMode = "fixed" | "perFile";

export type SettingsTab = "about" | "display" | "playback" | "library";

export interface AppSettings {
  theme: ThemeMode;
  defaultLibraryGroupMode: LibraryGroupMode;
  defaultHomeViewMode: HomeViewMode;
  defaultFolderFilter: MediaKindFilter;
  defaultVolume: number;
  slideshowIntervalSec: number;
  showPlaylistPanelOnStart: boolean;
  /** 再生中背景グラデーション（3色） */
  playbackGradientColors: [string, string, string];
  defaultRepeat: boolean;
  /** 超解像の適用条件と出力解像度 */
  upscale: UpscaleSettings;
  /** ギャラリーでファイル名などの詳細を表示 */
  showGalleryDetails: boolean;
  /** ホーム画面・右下ミニプレーヤーのサイズ（px） */
  homeQueueWidth: number;
  homeQueueHeight: number;
  /** 動画再生時、コントロールバーと重ならないよう下余白を確保 */
  videoClearOfControlBar: boolean;
  /** 操作がないときコントロールバーを隠す */
  controlBarAutoHide: boolean;
  /** 自動非表示までの秒 */
  controlBarAutoHideDelaySec: number;
  /** 巻き戻し・早送りの秒数 */
  seekSkipSeconds: number;
  /** 画像ビューアの最大ズーム倍率 */
  imageMaxZoom: number;
  /** 動画スナップショットの保存先（空なら保存ダイアログ） */
  snapshotOutputFolder: string;
  /** ギャラリー・サムネ枠のアスペクト比モード */
  galleryThumbAspectMode: GalleryThumbAspectMode;
  galleryThumbAspectW: number;
  galleryThumbAspectH: number;
  typography: TypographySettings;
  colors: ColorSettings;
}

export const APP_VERSION = "0.1.0";
export const SETTINGS_STORAGE_KEY = "lumina-app-settings";