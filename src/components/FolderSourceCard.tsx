import { useState } from "react";
import { Folder, Files, Settings2 } from "lucide-react";
import {
  countInFolderTree,
  GroupedLibrarySection,
  itemsInFolderTree,
  pickCoverItem,
} from "@/lib/library";
import { resolveGalleryAspectCss } from "@/lib/galleryAspect";
import { filterLabel, isAllKinds } from "@/lib/mediaFilter";
import { usePlayerStore } from "@/stores/playerStore";
import { MediaThumbnail } from "./MediaThumbnail";

interface Props {
  section: GroupedLibrarySection;
  onOpen: () => void;
}

export function FolderSourceCard({ section, onOpen }: Props) {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const playlist = usePlayerStore((s) => s.playlist);
  const sources = usePlayerStore((s) => s.sources);
  const [coverAspect, setCoverAspect] = useState<number | null>(null);
  const thumbAspect = resolveGalleryAspectCss(
    appSettings,
    appSettings.galleryThumbAspectMode === "perFile" ? coverAspect : null
  );
  const { source, entries } = section;
  const treeItems =
    source.kind === "folder"
      ? itemsInFolderTree(source, sources, playlist)
      : entries.map((e) => e.item);
  const cover = pickCoverItem(treeItems);
  const reportCoverAspect =
    appSettings.galleryThumbAspectMode === "perFile"
      ? setCoverAspect
      : undefined;
  const count =
    source.kind === "folder"
      ? countInFolderTree(source, sources, playlist)
      : entries.length;
  const openFolderScanModal = usePlayerStore((s) => s.openFolderScanModal);
  const showFilter =
    source.kind === "folder" &&
    source.filter &&
    !isAllKinds(source.filter);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onOpen}
        className="group w-full text-left rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl border border-black/5 dark:border-white/10 bg-[rgb(var(--bg-secondary))] focus:outline-none focus-visible:ring-2 focus-visible:ring-lumina-500"
      >
        <div
          className="relative overflow-hidden bg-gradient-to-br from-lumina-500/20 to-lumina-700/10"
          style={{ aspectRatio: thumbAspect }}
        >
          {cover ? (
            <MediaThumbnail
              item={cover}
              grid
              onAspectRatio={reportCoverAspect}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              {source.kind === "folder" ? (
                <Folder className="w-16 h-16 text-lumina-400/80" />
              ) : (
                <Files className="w-16 h-16 text-lumina-400/80" />
              )}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/50 text-white backdrop-blur-sm">
            {count} 件
          </span>
          {showFilter && (
            <span className="absolute top-2 left-2 text-[9px] font-medium px-2 py-0.5 rounded-full bg-lumina-500/90 text-white max-w-[70%] truncate">
              {filterLabel(source.filter!)}
            </span>
          )}
        </div>
        <div className="p-3">
          <p className="text-sm font-semibold truncate group-hover:text-lumina-500 transition-colors">
            {source.label}
          </p>
          <p
            className="text-[10px] text-[rgb(var(--text-secondary))] mt-1 truncate"
            title={source.rootPath}
          >
            {source.rootPath || "個別ファイル"}
          </p>
        </div>
      </button>
      {source.kind === "folder" && (
        <button
          type="button"
          className="absolute bottom-3 right-3 btn-icon glass-panel p-1.5 rounded-lg shadow-md"
          title="読み込み種類を変更"
          onClick={() => openFolderScanModal(source.rootPath)}
        >
          <Settings2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}