import { useState } from "react";
import {
  FolderOpen,
  Grid3X3,
  Home,
  Layers,
  List,
  Plus,
  Search,
  Trash2,
  Folders,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useMediaLoader } from "@/hooks/useMediaLoader";

export function LibraryToolbar() {
  const screen = usePlayerStore((s) => s.screen);
  const setScreen = usePlayerStore((s) => s.setScreen);
  const homeViewMode = usePlayerStore((s) => s.homeViewMode);
  const setHomeViewMode = usePlayerStore((s) => s.setHomeViewMode);
  const libraryGroupMode = usePlayerStore((s) => s.libraryGroupMode);
  const setLibraryGroupMode = usePlayerStore((s) => s.setLibraryGroupMode);
  const setSelectedSourceId = usePlayerStore((s) => s.setSelectedSourceId);
  const playlist = usePlayerStore((s) => s.playlist);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const player = usePlayerStore((s) => s.player);
  const sources = usePlayerStore((s) => s.sources);
  const clearLibrary = usePlayerStore((s) => s.clearLibrary);
  const showGalleryDetails = usePlayerStore(
    (s) => s.appSettings.showGalleryDetails
  );
  const patchAppSettings = usePlayerStore((s) => s.patchAppSettings);
  const librarySearchQuery = usePlayerStore((s) => s.librarySearchQuery);
  const setLibrarySearchQuery = usePlayerStore((s) => s.setLibrarySearchQuery);
  const { loadFolder, pickFiles } = useMediaLoader();
  const [loadError, setLoadError] = useState<string | null>(null);

  const onLoadFolder = async () => {
    setLoadError(null);
    setScreen("home");
    try {
      await loadFolder();
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : "フォルダの読み込みに失敗しました"
      );
    }
  };

  const onPickFiles = async () => {
    setLoadError(null);
    setScreen("home");
    try {
      await pickFiles();
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : "ファイルの読み込みに失敗しました"
      );
    }
  };

  return (
    <header className="shrink-0 z-40 border-b border-black/5 dark:border-white/5 bg-[rgb(var(--bg-secondary))]/95 backdrop-blur-md px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`btn-icon flex items-center gap-1.5 px-3 ${
            screen === "home"
              ? "bg-lumina-500/15 text-lumina-600 dark:text-lumina-400"
              : ""
          }`}
          onClick={() => setScreen("home")}
          title="ライブラリ（ギャラリー）"
        >
          <Home className="w-4 h-4" />
          <span className="text-sm font-medium">ライブラリ</span>
        </button>

        <div className="w-px h-6 bg-black/10 dark:bg-white/10 mx-1 hidden sm:block" />

        <button
          type="button"
          className={`btn-icon flex items-center gap-1 px-2.5 ${
            libraryGroupMode === "all" ? "bg-lumina-500/15" : ""
          }`}
          onClick={() => {
            setLibraryGroupMode("all");
            setSelectedSourceId(null);
            setScreen("home");
          }}
          title="すべてまとめて表示"
        >
          <Layers className="w-4 h-4" />
          <span className="text-xs hidden md:inline">すべて</span>
        </button>
        <button
          type="button"
          className={`btn-icon flex items-center gap-1 px-2.5 ${
            libraryGroupMode === "bySource" ? "bg-lumina-500/15" : ""
          }`}
          onClick={() => {
            setLibraryGroupMode("bySource");
            setSelectedSourceId(null);
            setScreen("home");
          }}
          title="フォルダ・読み込み元別に表示"
        >
          <Folders className="w-4 h-4" />
          <span className="text-xs hidden md:inline">フォルダ別</span>
        </button>

        <div className="w-px h-6 bg-black/10 dark:bg-white/10 mx-1 hidden sm:block" />

        <label className="flex items-center gap-2 min-w-[140px] flex-1 max-w-md rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-primary))]/50 px-2.5 py-1 focus-within:ring-2 focus-within:ring-lumina-500/30">
          <Search className="w-4 h-4 shrink-0 text-[rgb(var(--text-secondary))]" />
          <input
            type="search"
            value={librarySearchQuery}
            onChange={(e) => setLibrarySearchQuery(e.target.value)}
            placeholder="ライブラリを検索…"
            className="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:text-[rgb(var(--text-secondary))]"
            aria-label="ライブラリを検索"
          />
          {librarySearchQuery.trim() !== "" && (
            <button
              type="button"
              className="btn-icon p-1 shrink-0"
              onClick={() => setLibrarySearchQuery("")}
              aria-label="検索をクリア"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </label>

        <button
          type="button"
          className={`btn-icon flex items-center gap-1 px-2.5 ${
            showGalleryDetails ? "bg-lumina-500/15" : ""
          }`}
          onClick={() =>
            patchAppSettings({ showGalleryDetails: !showGalleryDetails })
          }
          title="ギャラリーの詳細表示"
        >
          {showGalleryDetails ? (
            <Eye className="w-4 h-4" />
          ) : (
            <EyeOff className="w-4 h-4" />
          )}
          <span className="text-xs hidden md:inline">詳細</span>
        </button>

        <button
          type="button"
          className={`btn-icon ${homeViewMode === "grid" ? "bg-lumina-500/15" : ""}`}
          onClick={() => {
            setHomeViewMode("grid");
            setScreen("home");
          }}
          aria-label="グリッド表示"
          title="グリッド"
        >
          <Grid3X3 className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={`btn-icon ${homeViewMode === "list" ? "bg-lumina-500/15" : ""}`}
          onClick={() => {
            setHomeViewMode("list");
            setScreen("home");
          }}
          aria-label="リスト表示"
          title="リスト"
        >
          <List className="w-4 h-4" />
        </button>

        <div className="w-px h-6 bg-black/10 dark:bg-white/10 mx-1" />

        <button
          type="button"
          className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
          onClick={onLoadFolder}
          title="フォルダをライブラリに追加"
        >
          <FolderOpen className="w-4 h-4" />
          フォルダ
        </button>
        <button
          type="button"
          className="btn-icon border border-black/10 dark:border-white/10 px-3 py-1.5 flex items-center gap-1.5"
          onClick={onPickFiles}
          title="ファイルをライブラリに追加"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm">追加</span>
        </button>

        {playlist.length > 0 && (
          <button
            type="button"
            className="btn-icon text-red-500/80 hover:bg-red-500/10"
            onClick={() => {
              if (confirm("ライブラリのすべてのメディアを削除しますか？")) {
                clearLibrary();
              }
            }}
            title="ライブラリをクリア"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <ToolbarMeta
          count={playlist.length}
          sourceCount={sources.length}
          loadError={loadError}
          playing={currentIndex >= 0 && player.isPlaying}
        />
      </div>
    </header>
  );
}

function ToolbarMeta({
  count,
  sourceCount,
  loadError,
  playing,
}: {
  count: number;
  sourceCount: number;
  loadError: string | null;
  playing: boolean;
}) {
  return (
    <div className="ml-auto flex flex-col items-end gap-0.5 min-w-0 max-w-[45%]">
      {count > 0 && (
        <span className="text-xs font-medium text-lumina-500 whitespace-nowrap">
          {count} 件
          {sourceCount > 1 ? ` · ${sourceCount} ソース` : ""}
          {playing ? " · 再生中" : ""}
        </span>
      )}
      {loadError && (
        <span className="text-[10px] text-red-500 truncate max-w-full">
          {loadError}
        </span>
      )}
    </div>
  );
}