import { create } from "zustand";
import { pathToAssetUrl } from "@/lib/media";
import { createMediaSource, dedupeMediaItems } from "@/lib/library";
import { dedupePlaylistByPath } from "@/lib/playlist";
import {
  enumerateDirsToScanRoot,
  isPathUnderScanRoot,
  normalizeFolderPath,
  parentDirectory,
} from "@/lib/library";
import {
  savePersistedLibrary,
  savePersistedLibraryAsync,
  serializeLibrary,
} from "@/lib/libraryPersist";
import { exitMediaFullscreen, toggleElementFullscreen } from "@/lib/fullscreen";
import { revokeUpscaledObjectUrl } from "@/lib/upscale";
import { applyAppearance } from "@/lib/appearance";
import { clampImageZoom } from "@/lib/imageZoom";
import { loadAppSettings, saveAppSettings } from "@/lib/settings";
import type { AppSettings } from "@/types/settings";
import {
  AppScreen,
  HomeViewMode,
  ImageViewState,
  LibraryGroupMode,
  MediaItem,
  MediaKindFilter,
  MediaSource,
  PlayerState,
  SlideshowState,
  ThemeMode,
  TrimRange,
} from "@/types/media";

interface PlayerStore {
  theme: ThemeMode;
  screen: AppScreen;
  homeViewMode: HomeViewMode;
  libraryGroupMode: LibraryGroupMode;
  /** フォルダ別表示で開いているソース（null = フォルダ一覧） */
  selectedSourceId: string | null;
  playlist: MediaItem[];
  sources: MediaSource[];
  currentIndex: number;
  showPlaylistPanel: boolean;
  upscaleEnabled: boolean;
  upscaleSupported: boolean;
  showEditPanel: boolean;
  trimRange: TrimRange | null;

  player: PlayerState;
  imageView: ImageViewState;
  slideshow: SlideshowState;
  upscaledUrl: string | null;

  subtitleEnabled: boolean;
  subtitlePath: string | null;
  pipVideoElement: HTMLVideoElement | null;
  /** 動画の実際の幅/高さ比（ホームキューのリサイズ用） */
  videoDisplayAspect: number;
  mediaFullscreenEl: HTMLElement | null;
  libraryHydrated: boolean;
  /** ライブラリ一覧の検索語（表示フィルタのみ） */
  librarySearchQuery: string;

  folderScanModal: {
    folderPath: string;
    filter: MediaKindFilter;
  } | null;

  appSettings: AppSettings;
  showSettingsMenu: boolean;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setScreen: (screen: AppScreen) => void;
  setHomeViewMode: (mode: HomeViewMode) => void;
  setLibraryGroupMode: (mode: LibraryGroupMode) => void;
  setLibrarySearchQuery: (query: string) => void;
  setSelectedSourceId: (id: string | null) => void;
  addMediaBatch: (items: MediaItem[], source: MediaSource) => void;
  resyncFolderSource: (
    sourceId: string,
    items: MediaItem[],
    filter: MediaKindFilter
  ) => void;
  /** フォルダスキャン結果を「ファイルの親フォルダ」ごとにソース分割して反映 */
  applyFolderScanTree: (
    scanRoot: string,
    filter: MediaKindFilter,
    items: MediaItem[]
  ) => void;
  findFolderSourceByPath: (folderPath: string) => MediaSource | undefined;
  getOrCreateFolderSource: (
    folderPath: string,
    filter?: MediaKindFilter
  ) => MediaSource;
  getOrCreateFilesSource: (rootPath: string, label?: string) => MediaSource;
  openFolderScanModal: (folderPath: string) => void;
  closeFolderScanModal: () => void;
  setFolderScanFilter: (filter: MediaKindFilter) => void;
  setShowSettingsMenu: (open: boolean) => void;
  patchAppSettings: (patch: Partial<AppSettings>) => void;
  applyDefaultViewSettings: () => void;
  clearLibrary: () => void;
  flushPersistedLibrary: () => void;
  flushPersistedLibraryAsync: () => Promise<void>;
  setCurrentIndex: (index: number) => void;
  playItem: (index: number, options?: { keepScreen?: boolean }) => void;
  next: () => void;
  prev: () => void;
  /** 現在位置から秒単位でシーク（トリム範囲内にクランプ） */
  seekByOffset: (deltaSeconds: number) => void;
  togglePlaylistPanel: () => void;
  toggleRepeat: () => void;
  setUpscaleEnabled: (v: boolean) => void;
  setUpscaleSupported: (v: boolean) => void;
  setShowEditPanel: (v: boolean) => void;
  setTrimRange: (range: TrimRange | null) => void;
  setUpscaledUrl: (url: string | null) => void;
  toggleSubtitleEnabled: () => void;
  setSubtitlePath: (path: string | null) => void;
  setPipVideoElement: (el: HTMLVideoElement | null) => void;
  setVideoDisplayAspect: (aspect: number) => void;
  setMediaFullscreenEl: (el: HTMLElement | null) => void;
  toggleMediaFullscreen: () => void;
  endHomePlayback: () => void;

  updatePlayer: (patch: Partial<PlayerState>) => void;
  updateImageView: (patch: Partial<ImageViewState>) => void;
  updateSlideshow: (patch: Partial<SlideshowState>) => void;
  resetImageView: () => void;

  currentItem: () => MediaItem | null;
}

const initialSettings = loadAppSettings();
if (typeof document !== "undefined") {
  applyAppearance(
    initialSettings.theme,
    initialSettings.typography,
    initialSettings.colors
  );
}

const defaultPlayer: PlayerState = {
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.85,
  playbackRate: 1,
  muted: false,
  repeat: false,
};

const defaultImageView: ImageViewState = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  fitToScreen: true,
};

const defaultSlideshow: SlideshowState = {
  enabled: false,
  intervalSec: 5,
};

function withPlaybackUrls(items: MediaItem[]): MediaItem[] {
  return items.map((item) => ({
    ...item,
    url: pathToAssetUrl(item.path),
  }));
}

let libraryPersistTimer: ReturnType<typeof setTimeout> | null = null;

function persistLibraryPayload(get: () => PlayerStore) {
  const { sources, playlist } = get();
  return serializeLibrary(sources, playlist);
}

function persistLibraryNow(get: () => PlayerStore): void {
  savePersistedLibrary(persistLibraryPayload(get));
}

function flushLibraryPersist(get: () => PlayerStore): void {
  if (libraryPersistTimer) {
    clearTimeout(libraryPersistTimer);
    libraryPersistTimer = null;
  }
  persistLibraryNow(get);
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  theme: initialSettings.theme,
  screen: "home",
  homeViewMode: initialSettings.defaultHomeViewMode,
  libraryGroupMode: initialSettings.defaultLibraryGroupMode,
  selectedSourceId: null,
  playlist: [],
  sources: [],
  currentIndex: -1,
  showPlaylistPanel: initialSettings.showPlaylistPanelOnStart,
  upscaleEnabled: false,
  upscaleSupported: false,
  showEditPanel: false,
  trimRange: null,
  player: {
    ...defaultPlayer,
    volume: initialSettings.defaultVolume,
    repeat: initialSettings.defaultRepeat,
  },
  imageView: { ...defaultImageView },
  slideshow: {
    ...defaultSlideshow,
    intervalSec: initialSettings.slideshowIntervalSec,
  },
  upscaledUrl: null,
  subtitleEnabled: true,
  subtitlePath: null,
  pipVideoElement: null,
  videoDisplayAspect: 16 / 9,
  mediaFullscreenEl: null,
  libraryHydrated: true,
  librarySearchQuery: "",
  folderScanModal: null,
  appSettings: initialSettings,
  showSettingsMenu: false,

  setTheme: (theme) => {
    localStorage.setItem("lumina-theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
    const appSettings = { ...get().appSettings, theme };
    saveAppSettings(appSettings);
    set({ theme, appSettings });
  },

  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },

  setScreen: (screen) =>
    set({
      screen,
      ...(screen === "home" ? { showPlaylistPanel: false } : {}),
    }),
  setHomeViewMode: (mode) => set({ homeViewMode: mode }),
  setLibraryGroupMode: (mode) =>
    set({
      libraryGroupMode: mode,
      selectedSourceId: mode === "all" ? null : get().selectedSourceId,
    }),
  setLibrarySearchQuery: (query) => set({ librarySearchQuery: query }),
  setSelectedSourceId: (id) => set({ selectedSourceId: id }),

  findFolderSourceByPath: (folderPath) => {
    const norm = normalizeFolderPath(folderPath);
    const matches = get().sources.filter(
      (s) => s.kind === "folder" && normalizeFolderPath(s.rootPath) === norm
    );
    return matches[0];
  },

  getOrCreateFolderSource: (folderPath, filter) => {
    const existing = get().findFolderSourceByPath(folderPath);
    if (existing) {
      if (filter) {
        set((s) => ({
          sources: s.sources.map((src) =>
            src.id === existing.id ? { ...src, filter } : src
          ),
        }));
        flushLibraryPersist(get);
        void get().flushPersistedLibraryAsync();
      }
      return existing;
    }
    const source = createMediaSource(folderPath, "folder", filter);
    set((s) => ({ sources: [...s.sources, source] }));
    flushLibraryPersist(get);
    void get().flushPersistedLibraryAsync();
    return source;
  },

  resyncFolderSource: (sourceId, items, filter) => {
    const urls = withPlaybackUrls(items);
    set((s) => {
      const playing = s.currentIndex >= 0 ? s.playlist[s.currentIndex] : null;
      const playlist = dedupePlaylistByPath([
        ...s.playlist.filter((i) => i.sourceId !== sourceId),
        ...urls,
      ]);
      let currentIndex = s.currentIndex;
      if (playing) {
        const idx = playlist.findIndex((i) => i.id === playing.id);
        currentIndex = idx >= 0 ? idx : -1;
      }
      return {
        sources: s.sources.map((src) =>
          src.id === sourceId ? { ...src, filter } : src
        ),
        playlist,
        currentIndex,
      };
    });
    flushLibraryPersist(get);
    void get().flushPersistedLibraryAsync();
  },

  applyFolderScanTree: (scanRoot, filter, items) => {
    const urls = withPlaybackUrls(items);
    const usedSourceIds = new Set(items.map((i) => i.sourceId));
    const folderPathsToKeep = new Set<string>();
    folderPathsToKeep.add(normalizeFolderPath(scanRoot));
    for (const item of items) {
      for (const dir of enumerateDirsToScanRoot(
        parentDirectory(item.path),
        scanRoot
      )) {
        folderPathsToKeep.add(normalizeFolderPath(dir));
      }
    }

    set((s) => {
      const playing = s.currentIndex >= 0 ? s.playlist[s.currentIndex] : null;
      const kept = s.playlist.filter(
        (i) => !isPathUnderScanRoot(i.path, scanRoot)
      );
      const playlist = dedupePlaylistByPath([...kept, ...urls]);
      let currentIndex = s.currentIndex;
      if (playing) {
        const idx = playlist.findIndex((i) => i.id === playing.id);
        currentIndex = idx >= 0 ? idx : -1;
      }

      const sources = s.sources
        .map((src) =>
          usedSourceIds.has(src.id) ? { ...src, filter } : src
        )
        .filter((src) => {
          if (src.kind !== "folder") return true;
          if (!isPathUnderScanRoot(src.rootPath, scanRoot)) return true;
          return folderPathsToKeep.has(normalizeFolderPath(src.rootPath));
        });

      return { sources, playlist, currentIndex };
    });
    flushLibraryPersist(get);
    void get().flushPersistedLibraryAsync();
  },

  toggleSubtitleEnabled: () =>
    set((s) => ({ subtitleEnabled: !s.subtitleEnabled })),
  setSubtitlePath: (path) => set({ subtitlePath: path }),
  setPipVideoElement: (el) => {
    if (get().pipVideoElement === el) return;
    set({ pipVideoElement: el });
  },

  setVideoDisplayAspect: (aspect) => {
    if (!Number.isFinite(aspect) || aspect <= 0) return;
    if (Math.abs(get().videoDisplayAspect - aspect) < 0.001) return;
    set({ videoDisplayAspect: aspect });
  },

  setMediaFullscreenEl: (el) => {
    if (get().mediaFullscreenEl === el) return;
    set({ mediaFullscreenEl: el });
  },

  toggleMediaFullscreen: () => {
    void toggleElementFullscreen(get().mediaFullscreenEl);
  },

  endHomePlayback: () => {
    void exitMediaFullscreen();
    set((s) => ({
      currentIndex: -1,
      pipVideoElement: null,
      mediaFullscreenEl: null,
      player: {
        ...s.player,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
      },
    }));
  },

  openFolderScanModal: (folderPath) => {
    const existing = get().findFolderSourceByPath(folderPath);
    const defaults = get().appSettings.defaultFolderFilter;
    set({
      folderScanModal: {
        folderPath,
        filter: existing?.filter ?? { ...defaults },
      },
    });
  },

  setShowSettingsMenu: (open) => set({ showSettingsMenu: open }),

  patchAppSettings: (patch) => {
    if (patch.theme !== undefined) {
      get().setTheme(patch.theme);
      const { theme: _t, ...rest } = patch;
      if (Object.keys(rest).length === 0) return;
      patch = rest;
    }
    const prev = get().appSettings;
    const appSettings = {
      ...prev,
      ...patch,
      upscale: patch.upscale
        ? { ...prev.upscale, ...patch.upscale }
        : prev.upscale,
      typography: patch.typography
        ? { ...prev.typography, ...patch.typography }
        : prev.typography,
      colors: patch.colors
        ? { ...prev.colors, ...patch.colors }
        : prev.colors,
    };
    saveAppSettings(appSettings);
    set({ appSettings });
    if (patch.imageMaxZoom !== undefined) {
      const iv = get().imageView;
      const scale = clampImageZoom(iv.scale, appSettings.imageMaxZoom);
      if (scale !== iv.scale) {
        set({ imageView: { ...iv, scale } });
      }
    }
    if (patch.defaultVolume !== undefined) {
      set((s) => ({ player: { ...s.player, volume: patch.defaultVolume! } }));
    }
    if (patch.slideshowIntervalSec !== undefined) {
      set((s) => ({
        slideshow: { ...s.slideshow, intervalSec: patch.slideshowIntervalSec! },
      }));
    }
    if (patch.showPlaylistPanelOnStart !== undefined) {
      set({ showPlaylistPanel: patch.showPlaylistPanelOnStart });
    }
    if (patch.defaultRepeat !== undefined) {
      set((s) => ({
        player: { ...s.player, repeat: patch.defaultRepeat! },
      }));
    }
  },

  applyDefaultViewSettings: () => {
    const { appSettings } = get();
    set({
      homeViewMode: appSettings.defaultHomeViewMode,
      libraryGroupMode: appSettings.defaultLibraryGroupMode,
      selectedSourceId:
        appSettings.defaultLibraryGroupMode === "all"
          ? null
          : get().selectedSourceId,
    });
  },

  closeFolderScanModal: () => set({ folderScanModal: null }),

  setFolderScanFilter: (filter) =>
    set((s) =>
      s.folderScanModal
        ? { folderScanModal: { ...s.folderScanModal, filter } }
        : {}
    ),

  getOrCreateFilesSource: (rootPath, label) => {
    const norm = rootPath.replace(/\\/g, "/");
    const existing = get().sources.find(
      (s) => s.kind === "files" && s.rootPath.replace(/\\/g, "/") === norm
    );
    if (existing) return existing;
    const source = createMediaSource(rootPath, "files");
    if (label) source.label = label;
    set((s) => ({ sources: [...s.sources, source] }));
    flushLibraryPersist(get);
    return source;
  },

  addMediaBatch: (items, source) => {
    const unique = dedupeMediaItems(get().playlist, withPlaybackUrls(items));
    if (unique.length === 0) return;
    set((s) => {
      const hasSource = s.sources.some((x) => x.id === source.id);
      return {
        sources: hasSource ? s.sources : [...s.sources, source],
        playlist: dedupePlaylistByPath([...s.playlist, ...unique]),
      };
    });
    flushLibraryPersist(get);
    void get().flushPersistedLibraryAsync();
  },

  flushPersistedLibrary: () => flushLibraryPersist(get),

  flushPersistedLibraryAsync: async () => {
    await savePersistedLibraryAsync(persistLibraryPayload(get));
  },

  clearLibrary: () => {
    savePersistedLibrary({
      sources: [],
      fileEntries: [],
      playlistSnapshot: [],
    });
    set({
      playlist: [],
      sources: [],
      selectedSourceId: null,
      folderScanModal: null,
      currentIndex: -1,
      screen: "home",
      librarySearchQuery: "",
    });
  },

  setCurrentIndex: (index) => set({ currentIndex: index }),
  togglePlaylistPanel: () =>
    set((s) => ({ showPlaylistPanel: !s.showPlaylistPanel })),

  toggleRepeat: () =>
    set((s) => ({
      player: { ...s.player, repeat: !s.player.repeat },
    })),
  setUpscaleEnabled: (v) => set({ upscaleEnabled: v }),
  setUpscaleSupported: (v) => set({ upscaleSupported: v }),
  setShowEditPanel: (v) => set({ showEditPanel: v }),
  setTrimRange: (range) => set({ trimRange: range }),
  setUpscaledUrl: (url) => {
    const prev = get().upscaledUrl;
    if (prev && prev !== url) revokeUpscaledObjectUrl(prev);
    set({ upscaledUrl: url });
  },

  playItem: (index, options) => {
    const { playlist, player, screen } = get();
    if (index < 0 || index >= playlist.length) return;
    const playlistWithUrls = withPlaybackUrls(playlist);
    const item = playlistWithUrls[index];
    const sameTrack = index === get().currentIndex;
    const autoPlay =
      item?.kind === "video" || item?.kind === "audio";
    const nextPlayer = sameTrack
      ? {
          ...player,
          isPlaying: autoPlay ? true : player.isPlaying,
        }
      : {
          ...defaultPlayer,
          repeat: player.repeat,
          volume: player.volume,
          muted: player.muted,
          playbackRate: player.playbackRate,
          isPlaying: autoPlay,
        };
    set({
      playlist: playlistWithUrls,
      currentIndex: index,
      screen: options?.keepScreen ? screen : "player",
      player: nextPlayer,
      imageView: sameTrack ? get().imageView : { ...defaultImageView },
      upscaledUrl: sameTrack ? get().upscaledUrl : null,
      trimRange: sameTrack ? get().trimRange : null,
    });
  },

  next: () => {
    const { currentIndex, playlist, screen } = get();
    if (playlist.length === 0) return;
    const next = (currentIndex + 1) % playlist.length;
    get().playItem(next, { keepScreen: screen === "home" });
  },

  prev: () => {
    const { currentIndex, playlist, screen } = get();
    if (playlist.length === 0) return;
    const prev = (currentIndex - 1 + playlist.length) % playlist.length;
    get().playItem(prev, { keepScreen: screen === "home" });
  },

  seekByOffset: (deltaSeconds) => {
    const { player, trimRange } = get();
    const duration = player.duration || 0;
    if (duration <= 0 && deltaSeconds === 0) return;
    const min = trimRange?.start ?? 0;
    const max = trimRange?.end ?? duration;
    const next = Math.max(min, Math.min(max, player.currentTime + deltaSeconds));
    set((s) => ({ player: { ...s.player, currentTime: next } }));
  },

  updatePlayer: (patch) =>
    set((s) => ({ player: { ...s.player, ...patch } })),

  updateImageView: (patch) =>
    set((s) => ({ imageView: { ...s.imageView, ...patch } })),

  updateSlideshow: (patch) =>
    set((s) => ({ slideshow: { ...s.slideshow, ...patch } })),

  resetImageView: () => set({ imageView: { ...defaultImageView } }),

  currentItem: () => {
    const { playlist, currentIndex } = get();
    return currentIndex >= 0 ? playlist[currentIndex] ?? null : null;
  },
}));