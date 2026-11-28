import { useCallback, useEffect, useRef, useState } from "react";
import { Film, Image as ImageIcon, Music } from "lucide-react";
import { MediaItem } from "@/types/media";
import { blobUrlFromPath, pathToAssetUrl } from "@/lib/media";

interface Props {
  item: MediaItem;
  grid?: boolean;
  onAspectRatio?: (ratio: number) => void;
}

function KindIcon({ kind }: { kind: MediaItem["kind"] }) {
  const cls = "w-8 h-8 opacity-60";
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

function resolveAssetUrl(item: MediaItem): string {
  return item.url || pathToAssetUrl(item.path);
}

/** 画面内に入ったときだけ動画メタデータを読む（大量フォルダで UI が固まらないように） */
function useInView(rootMargin = "80px") {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin, threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}

export function MediaThumbnail({ item, grid, onAspectRatio }: Props) {
  const [src, setSrc] = useState<string>(() => resolveAssetUrl(item));
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { ref: viewRef, inView } = useInView();

  useEffect(() => {
    const next = resolveAssetUrl(item);
    setSrc(next);
    setFailed(false);
  }, [item.id, item.path, item.url]);

  const tryBlobFallback = useCallback(async () => {
    if (item.kind !== "image") {
      setFailed(true);
      return;
    }
    const blob = await blobUrlFromPath(item.path, item.kind);
    if (blob) {
      setSrc(blob);
      setFailed(false);
    } else {
      setFailed(true);
    }
  }, [item.kind, item.path]);

  const handleError = () => {
    if (!failed) {
      void tryBlobFallback();
    } else {
      setFailed(true);
    }
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v || item.kind !== "video" || failed || !src || !inView) return;

    const primeFrame = () => {
      try {
        if (v.duration > 0.2) {
          v.currentTime = Math.min(0.25, v.duration * 0.05);
        }
      } catch {
        /* seek may fail before metadata */
      }
    };

    v.addEventListener("loadeddata", primeFrame);
    return () => v.removeEventListener("loadeddata", primeFrame);
  }, [item.kind, failed, src, inView]);

  useEffect(() => {
    if (!onAspectRatio) return;
    if (item.kind === "audio") {
      onAspectRatio(1);
    }
  }, [item.kind, item.id, onAspectRatio]);

  const placeholder = (
    <div
      className={`flex items-center justify-center w-full h-full bg-gradient-to-br from-lumina-500/15 to-lumina-600/5 ${
        grid ? "min-h-[120px]" : ""
      }`}
    >
      <KindIcon kind={item.kind} />
    </div>
  );

  if (!src || failed) {
    return (
      <div ref={viewRef} className="absolute inset-0">
        {placeholder}
      </div>
    );
  }

  if (item.kind === "image") {
    return (
      <img
        src={src}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        loading="lazy"
        onError={handleError}
        onLoad={(e) => {
          const el = e.currentTarget;
          if (el.naturalWidth > 0 && el.naturalHeight > 0 && onAspectRatio) {
            onAspectRatio(el.naturalWidth / el.naturalHeight);
          }
        }}
        draggable={false}
      />
    );
  }

  if (item.kind === "video") {
    return (
      <div ref={viewRef} className="absolute inset-0">
        {inView ? (
          <video
            ref={videoRef}
            src={src}
            className="absolute inset-0 w-full h-full object-cover"
            muted
            playsInline
            preload="metadata"
            onError={handleError}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth > 0 && v.videoHeight > 0 && onAspectRatio) {
                onAspectRatio(v.videoWidth / v.videoHeight);
              }
            }}
          />
        ) : (
          placeholder
        )}
      </div>
    );
  }

  return <div className="absolute inset-0">{placeholder}</div>;
}