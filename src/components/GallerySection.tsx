import { Folder, Files } from "lucide-react";
import { HomeViewMode } from "@/types/media";
import { GroupedLibrarySection } from "@/lib/library";
import { ThumbnailCard } from "./ThumbnailCard";

interface Props {
  section: GroupedLibrarySection;
  homeViewMode: HomeViewMode;
  onPlay: (index: number) => void;
  showHeader: boolean;
  showDetails?: boolean;
}

export function GallerySection({
  section,
  homeViewMode,
  onPlay,
  showHeader,
  showDetails = true,
}: Props) {
  const { source, entries } = section;

  return (
    <section className="mb-8 last:mb-0">
      {showHeader && (
        <header className="flex items-center gap-2 mb-3 sticky top-0 z-10 py-2 bg-[rgb(var(--bg-primary))]/90 backdrop-blur-sm">
          {source.kind === "folder" ? (
            <Folder className="w-4 h-4 text-lumina-500 shrink-0" />
          ) : (
            <Files className="w-4 h-4 text-lumina-500 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold truncate">{source.label}</h3>
            <p
              className="text-[10px] text-[rgb(var(--text-secondary))] truncate"
              title={source.rootPath}
            >
              {source.rootPath || "—"}
            </p>
          </div>
          <span className="text-xs text-lumina-500 font-medium shrink-0">
            {entries.length} 件
          </span>
        </header>
      )}

      {homeViewMode === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {entries.map(({ item, index }) => (
            <ThumbnailCard
              key={item.id}
              item={item}
              showDetails={showDetails}
              onClick={() => onPlay(index)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-1 max-w-3xl">
          {entries.map(({ item, index }) => (
            <ThumbnailCard
              key={item.id}
              item={item}
              compact
              showDetails={showDetails}
              onClick={() => onPlay(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}