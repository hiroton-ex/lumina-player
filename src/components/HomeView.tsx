import {
  ArrowLeft,
  Settings2,
  Film,
  Files,
  Folder,
  Folders,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutGrid,
  List,
  Music,
  Upload,
} from "lucide-react";
import { useMemo } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { useMediaLoader } from "@/hooks/useMediaLoader";
import {
  buildSectionForSource,
  childFolderSources,
  dominantMediaKind,
  filterTopLevelSections,
  findParentFolderSource,
  groupPlaylistBySource,
} from "@/lib/library";
import {
  filterPlaylistEntries,
  matchesLibrarySearch,
  matchesSourceSearch,
  searchTokens,
} from "@/lib/librarySearch";
import { filterLabel, isAllKinds } from "@/lib/mediaFilter";
import type { MediaItem, MediaKind } from "@/types/media";
import { ThumbnailCard } from "./ThumbnailCard";
import { GallerySection } from "./GallerySection";
import { FolderSourceCard } from "./FolderSourceCard";

export function HomeView() {
  const playlist = usePlayerStore((s) => s.playlist);
  const sources = usePlayerStore((s) => s.sources);
  const homeViewMode = usePlayerStore((s) => s.homeViewMode);
  const libraryGroupMode = usePlayerStore((s) => s.libraryGroupMode);
  const selectedSourceId = usePlayerStore((s) => s.selectedSourceId);
  const setSelectedSourceId = usePlayerStore((s) => s.setSelectedSourceId);
  const playItem = usePlayerStore((s) => s.playItem);
  const showGalleryDetails = usePlayerStore(
    (s) => s.appSettings.showGalleryDetails
  );
  const openFolderScanModal = usePlayerStore((s) => s.openFolderScanModal);
  const librarySearchQuery = usePlayerStore((s) => s.librarySearchQuery);
  const { loadFolder, pickFiles } = useMediaLoader();

  const grouped = useMemo(() => {
    const sections = groupPlaylistBySource(playlist, sources);
    return [...sections].sort((a, b) =>
      a.source.label.localeCompare(b.source.label, undefined, {
        sensitivity: "base",
      })
    );
  }, [playlist, sources]);

  const showBySource = libraryGroupMode === "bySource";
  const searchActive = searchTokens(librarySearchQuery).length > 0;

  const filteredGrouped = useMemo(() => {
    if (!searchActive) return grouped;
    return grouped
      .map((section) => {
        const filtered = filterPlaylistEntries(
          section.entries,
          librarySearchQuery,
          section.source.label,
          section.source.rootPath
        );
        if (filtered.length > 0) {
          return { ...section, entries: filtered };
        }
        if (matchesSourceSearch(section.source, librarySearchQuery)) {
          return section;
        }
        return { ...section, entries: [] };
      })
      .filter((section) => section.entries.length > 0);
  }, [grouped, librarySearchQuery, searchActive]);

  const flatVisible = useMemo(() => {
    const rows = playlist.map((item, index) => ({ item, index }));
    if (!searchActive) return rows;
    return rows.filter(({ item }) =>
      matchesLibrarySearch(item, librarySearchQuery)
    );
  }, [playlist, librarySearchQuery, searchActive]);

  const selectedSource = useMemo(
    () => sources.find((s) => s.id === selectedSourceId) ?? null,
    [sources, selectedSourceId]
  );

  const activeSection = useMemo(() => {
    if (!selectedSourceId || !selectedSource) return null;
    const hit = filteredGrouped.find((g) => g.source.id === selectedSourceId);
    if (hit) return hit;
    return buildSectionForSource(selectedSource, playlist);
  }, [filteredGrouped, selectedSource, selectedSourceId, playlist]);

  const parentSource = useMemo(
    () =>
      activeSection?.source.kind === "folder"
        ? findParentFolderSource(activeSection.source, sources)
        : undefined,
    [activeSection, sources]
  );

  const topLevelSections = useMemo(
    () => filterTopLevelSections(filteredGrouped, sources),
    [filteredGrouped, sources]
  );

  const childSections = useMemo(() => {
    if (!activeSection || activeSection.source.kind !== "folder") return [];
    const children = childFolderSources(
      activeSection.source.rootPath,
      sources
    );
    return children
      .map((source) => {
        const hit = filteredGrouped.find((g) => g.source.id === source.id);
        const section = hit ?? buildSectionForSource(source, playlist);
        if (!searchActive) return section;
        const filtered = filterPlaylistEntries(
          section.entries,
          librarySearchQuery,
          section.source.label,
          section.source.rootPath
        );
        if (filtered.length > 0) {
          return { ...section, entries: filtered };
        }
        if (matchesSourceSearch(section.source, librarySearchQuery)) {
          return section;
        }
        const hasVisibleChild = childFolderSources(
          section.source.rootPath,
          sources
        ).some((c) =>
          filteredGrouped.some((g) => g.source.id === c.id && g.entries.length > 0)
        );
        return hasVisibleChild ? section : { ...section, entries: [] };
      })
      .filter((section) => {
        if (!searchActive) return true;
        return (
          section.entries.length > 0 ||
          matchesSourceSearch(section.source, librarySearchQuery) ||
          childFolderSources(section.source.rootPath, sources).length > 0
        );
      });
  }, [
    activeSection,
    sources,
    playlist,
    filteredGrouped,
    searchActive,
    librarySearchQuery,
  ]);

  const visibleMatchCount = useMemo(() => {
    if (!searchActive) return playlist.length;
    if (showBySource && !selectedSourceId) {
      return filteredGrouped.reduce((n, s) => n + s.entries.length, 0);
    }
    if (showBySource && selectedSourceId && activeSection) {
      const self = activeSection.entries.length;
      const kids = childSections.reduce((n, s) => n + s.entries.length, 0);
      return self + kids;
    }
    return flatVisible.length;
  }, [
    searchActive,
    playlist.length,
    showBySource,
    selectedSourceId,
    filteredGrouped,
    flatVisible.length,
    activeSection,
    childSections,
  ]);

  const inFolderDetail = showBySource && selectedSourceId && activeSection;

  return (
    <div className="flex-1 min-h-0 flex flex-col px-4 py-3">
      <div className="shrink-0 mb-3">
        <MotionFolderNav
          inFolderDetail={!!inFolderDetail}
          onBack={() =>
            setSelectedSourceId(parentSource?.id ?? null)
          }
          backLabel={
            parentSource
              ? `「${parentSource.label}」に戻る`
              : "フォルダ一覧に戻る"
          }
          folderSource={inFolderDetail ? activeSection.source : undefined}
          onEditFilter={
            inFolderDetail && activeSection.source.kind === "folder"
              ? () => openFolderScanModal(activeSection.source.rootPath)
              : undefined
          }
        />
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <GalleryTitleIcon
            playlistEmpty={playlist.length === 0}
            showBySource={showBySource}
            inFolderDetail={!!inFolderDetail}
            homeViewMode={homeViewMode}
            folderKind={inFolderDetail ? activeSection.source.kind : undefined}
            items={
              inFolderDetail
                ? activeSection.entries.map((e) => e.item)
                : playlist
            }
          />
          {inFolderDetail ? activeSection.source.label : "ギャラリー"}
        </h2>
        {playlist.length === 0 && sources.length === 0 ? (
          <p className="text-sm text-[rgb(var(--text-secondary))] mt-1">
            フォルダ・ファイルを追加すると、すべてまとめてまたはフォルダ別に表示できます
          </p>
        ) : (
          <p className="text-sm text-[rgb(var(--text-secondary))] mt-1 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            {searchActive
              ? `検索結果 ${visibleMatchCount} 件 / 全 ${playlist.length} 件`
              : inFolderDetail
                ? `${activeSection.entries.length} 件${
                    activeSection.source.filter &&
                    !isAllKinds(activeSection.source.filter)
                      ? `（${filterLabel(activeSection.source.filter)}）`
                      : ""
                  }`
                : showBySource
                  ? `${topLevelSections.length} フォルダ · 合計 ${playlist.length} 件 — フォルダを開いて階層表示`
                  : `合計 ${playlist.length} 件`}
          </p>
        )}
      </div>

      {playlist.length === 0 && sources.length === 0 ? (
        <EmptyDropZone onPick={pickFiles} onFolder={loadFolder} />
      ) : searchActive && visibleMatchCount === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-[rgb(var(--text-secondary))] pb-24">
          「{librarySearchQuery.trim()}」に一致するメディアはありません
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-24 pr-1 relative z-[1]">
          {showBySource && !selectedSourceId ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {topLevelSections.map((section) => (
                <FolderSourceCard
                  key={section.source.id}
                  section={section}
                  onOpen={() => setSelectedSourceId(section.source.id)}
                />
              ))}
            </div>
          ) : inFolderDetail && activeSection ? (
            <div className="space-y-6">
              {childSections.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-3 text-[rgb(var(--text-secondary))]">
                    サブフォルダ
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {childSections.map((section) => (
                      <FolderSourceCard
                        key={section.source.id}
                        section={section}
                        onOpen={() => setSelectedSourceId(section.source.id)}
                      />
                    ))}
                  </div>
                </div>
              )}
              {activeSection.entries.length > 0 && (
                <div>
                  {childSections.length > 0 && (
                    <h3 className="text-sm font-medium mb-3 text-[rgb(var(--text-secondary))]">
                      このフォルダ内のファイル
                    </h3>
                  )}
                  <GallerySection
                    section={activeSection}
                    homeViewMode={homeViewMode}
                    onPlay={playItem}
                    showHeader={false}
                    showDetails={showGalleryDetails}
                  />
                </div>
              )}
              {childSections.length === 0 &&
                activeSection.entries.length === 0 && (
                  <p className="text-sm text-[rgb(var(--text-secondary))] py-8 text-center">
                    このフォルダに直接含まれるファイルはありません。サブフォルダを開いてください。
                  </p>
                )}
            </div>
          ) : homeViewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {flatVisible.map(({ item, index }) => (
                <ThumbnailCard
                  key={item.id}
                  item={item}
                  showDetails={showGalleryDetails}
                  onClick={() => playItem(index)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-1 max-w-3xl w-full">
              {flatVisible.map(({ item, index }) => (
                <ThumbnailCard
                  key={item.id}
                  item={item}
                  compact
                  showDetails={showGalleryDetails}
                  onClick={() => playItem(index)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MotionFolderNav({
  inFolderDetail,
  onBack,
  backLabel,
  folderSource,
  onEditFilter,
}: {
  inFolderDetail: boolean;
  onBack: () => void;
  backLabel: string;
  folderSource?: import("@/types/media").MediaSource;
  onEditFilter?: () => void;
}) {
  if (!inFolderDetail) return null;
  return (
    <div className="flex items-center justify-between gap-2 mb-2">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-lumina-500 hover:text-lumina-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {backLabel}
      </button>
      {onEditFilter && folderSource && (
        <button
          type="button"
          onClick={onEditFilter}
          className="flex items-center gap-1.5 text-xs btn-icon border border-black/10 dark:border-white/10 px-2.5 py-1.5 rounded-lg"
        >
          <Settings2 className="w-3.5 h-3.5" />
          読み込み種類
        </button>
      )}
    </div>
  );
}

function GalleryTitleIcon({
  playlistEmpty,
  showBySource,
  inFolderDetail,
  homeViewMode,
  folderKind,
  items,
}: {
  playlistEmpty: boolean;
  showBySource: boolean;
  inFolderDetail: boolean;
  homeViewMode: "grid" | "list";
  folderKind?: "folder" | "files";
  items: MediaItem[];
}) {
  const cls = "w-5 h-5 text-lumina-500 shrink-0";

  if (playlistEmpty) {
    return <Images className={cls} />;
  }

  if (inFolderDetail) {
    const inner = dominantMediaKind(items);
    if (inner !== "unknown") {
      return mediaKindIcon(inner, cls);
    }
    return folderKind === "files" ? (
      <Files className={cls} />
    ) : (
      <Folder className={cls} />
    );
  }

  if (showBySource && !inFolderDetail) {
    return <Folders className={cls} />;
  }

  const dominant = dominantMediaKind(items);
  const kindIcon = mediaKindIcon(dominant, cls);
  if (dominant !== "unknown" && items.length > 0) {
    return kindIcon;
  }

  return homeViewMode === "grid" ? (
    <LayoutGrid className={cls} />
  ) : (
    <List className={cls} />
  );
}

function mediaKindIcon(kind: MediaKind, cls: string) {
  switch (kind) {
    case "video":
      return <Film className={cls} />;
    case "audio":
      return <Music className={cls} />;
    case "image":
      return <ImageIcon className={cls} />;
    default:
      return <LayoutGrid className={cls} />;
  }
}

function EmptyDropZone({
  onPick,
  onFolder,
}: {
  onPick: () => void | Promise<void>;
  onFolder: () => void | Promise<void>;
}) {
  return (
    <div className="flex-1 min-h-[200px] flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/10 dark:border-white/10 p-6">
      <Upload className="w-12 h-12 text-lumina-400 mb-4" />
      <p className="text-lg font-medium mb-1">メディアをドロップ</p>
      <p className="text-sm text-[rgb(var(--text-secondary))] mb-6 text-center max-w-sm">
        フォルダ別ではフォルダカードを開くとファイル一覧が表示されます
      </p>
      <div className="flex gap-3">
        <button type="button" className="btn-primary" onClick={() => void onFolder()}>
          フォルダを開く
        </button>
        <button
          type="button"
          className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
          onClick={() => void onPick()}
        >
          ファイルを選択
        </button>
      </div>
    </div>
  );
}