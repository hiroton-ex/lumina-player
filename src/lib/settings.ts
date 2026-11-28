import { DEFAULT_MEDIA_KIND_FILTER } from "@/lib/mediaFilter";
import { DEFAULT_IMAGE_MAX_ZOOM } from "@/lib/imageZoom";
import {
  defaultColorSettings,
  defaultTypographySettings,
} from "@/types/appearance";
import { defaultUpscaleSettings } from "@/types/upscale";
import {
  APP_VERSION,
  AppSettings,
  SETTINGS_STORAGE_KEY,
} from "@/types/settings";

export function defaultAppSettings(): AppSettings {
  const savedTheme = localStorage.getItem("lumina-theme") as
    | AppSettings["theme"]
    | null;

  return {
    theme: savedTheme ?? "dark",
    defaultLibraryGroupMode: "all",
    defaultHomeViewMode: "grid",
    defaultFolderFilter: { ...DEFAULT_MEDIA_KIND_FILTER },
    defaultVolume: 0.85,
    slideshowIntervalSec: 5,
    showPlaylistPanelOnStart: false,
    playbackGradientColors: ["#6474f5", "#9333ea", "#22d3ee"],
    defaultRepeat: false,
    upscale: defaultUpscaleSettings(),
    showGalleryDetails: true,
    homeQueueWidth: 300,
    homeQueueHeight: 220,
    videoClearOfControlBar: true,
    controlBarAutoHide: true,
    controlBarAutoHideDelaySec: 4,
    seekSkipSeconds: 10,
    imageMaxZoom: DEFAULT_IMAGE_MAX_ZOOM,
    snapshotOutputFolder: "",
    galleryThumbAspectMode: "fixed",
    galleryThumbAspectW: 16,
    galleryThumbAspectH: 9,
    typography: defaultTypographySettings(),
    colors: defaultColorSettings(),
  };
}

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaultAppSettings();
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const base = defaultAppSettings();
    return {
      ...base,
      ...parsed,
      upscale: { ...base.upscale, ...parsed.upscale },
      typography: { ...base.typography, ...parsed.typography },
      colors: { ...base.colors, ...parsed.colors },
    };
  } catch {
    return defaultAppSettings();
  }
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export { APP_VERSION };