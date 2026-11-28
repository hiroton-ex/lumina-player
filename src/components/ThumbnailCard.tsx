import { useEffect, useState } from "react";
import { Film, Image as ImageIcon, Music } from "lucide-react";
import { MediaItem } from "@/types/media";
import { kindLabel } from "@/lib/media";
import { resolveGalleryAspectCss } from "@/lib/galleryAspect";
import { usePlayerStore } from "@/stores/playerStore";
import { MediaThumbnail } from "./MediaThumbnail";

interface Props {
  item: MediaItem;
  active?: boolean;
  onClick: () => void;
  compact?: boolean;
  showDetails?: boolean;
}

function KindIcon({ kind }: { kind: MediaItem["kind"] }) {
  const cls = "w-5 h-5 opacity-70";
  switch (kind) {
    case "video":
      return <Film className={cls} />;
    case "audio":
      return <Music className={cls} />;
    case "image":
      return <ImageIcon className={cls} />;
    default:
      return null;
  }
}

export function ThumbnailCard({
  item,
  active,
  onClick,
  compact,
  showDetails = true,
}: Props) {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const [fileAspect, setFileAspect] = useState<number | null>(null);
  const thumbAspect = resolveGalleryAspectCss(
    appSettings,
    appSettings.galleryThumbAspectMode === "perFile" ? fileAspect : null
  );
  const reportAspect =
    appSettings.galleryThumbAspectMode === "perFile"
      ? setFileAspect
      : undefined;

  useEffect(() => {
    setFileAspect(null);
  }, [item.id]);

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-all ${
          active
            ? "bg-lumina-500/15 ring-1 ring-lumina-500/40"
            : "hover:bg-black/5 dark:hover:bg-white/5"
        }`}
      >
        <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 relative bg-black/5 dark:bg-white/5">
          <MediaThumbnail item={item} />
        </div>
        <div className="min-w-0 flex-1">
          {showDetails ? (
            <>
              <p className="text-sm font-medium truncate">{item.name}</p>
              <p className="text-xs text-[rgb(var(--text-secondary))]">
                {kindLabel(item.kind)} · {item.extension}
              </p>
            </>
          ) : (
            <p className="text-xs text-[rgb(var(--text-secondary))] sr-only">
              {item.name}
            </p>
          )}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full text-left rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl border border-black/5 dark:border-white/10 bg-[rgb(var(--bg-secondary))] ${
        active ? "ring-2 ring-lumina-500" : ""
      }`}
    >
      <div
        className="relative overflow-hidden bg-black/5 dark:bg-white/5"
        style={{ aspectRatio: thumbAspect }}
      >
        <MediaThumbnail
          item={item}
          grid
          onAspectRatio={reportAspect}
        />
        {item.kind === "audio" && (
          <div className="absolute inset-0 flex items-center justify-center z-0">
            <KindIcon kind={item.kind} />
          </div>
        )}
      </div>
      {showDetails && (
        <div className="p-3">
        <p
          className="text-sm font-medium truncate group-hover:text-lumina-500 transition-colors"
          title={`${item.name}\n${item.path}`}
        >
          {item.name}
        </p>
          <p className="text-xs text-[rgb(var(--text-secondary))] mt-0.5">
            {kindLabel(item.kind)}
            <span className="mx-1 opacity-60">·</span>
            <span className="uppercase">{item.extension}</span>
          </p>
        </div>
      )}
    </button>
  );
}