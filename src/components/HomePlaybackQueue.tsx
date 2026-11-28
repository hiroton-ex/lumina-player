import { type ReactNode, useCallback, useEffect, useMemo, useRef } from "react";
import { GripHorizontal, X } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import {
  AUDIO_DOCK_ASPECT,
  clampQueueWidth,
  DEFAULT_VIDEO_ASPECT,
  homeQueuePanelHeight,
} from "@/lib/homeQueueLayout";
import { NowPlayingInfo } from "./NowPlayingInfo";

type Props = {
  children: ReactNode;
};

export function HomePlaybackQueue({ children }: Props) {
  const width = usePlayerStore((s) => s.appSettings.homeQueueWidth);
  const patch = usePlayerStore((s) => s.patchAppSettings);
  const endHomePlayback = usePlayerStore((s) => s.endHomePlayback);
  const videoAspect = usePlayerStore((s) => s.videoDisplayAspect);
  const current = usePlayerStore((s) => s.currentItem());
  const drag = useRef<{ startX: number; startW: number } | null>(null);

  const mediaAspect = useMemo(() => {
    if (current?.kind === "audio") return AUDIO_DOCK_ASPECT;
    if (current?.kind === "video") {
      return videoAspect > 0 ? videoAspect : DEFAULT_VIDEO_ASPECT;
    }
    return DEFAULT_VIDEO_ASPECT;
  }, [current?.kind, videoAspect]);

  const height = useMemo(
    () => homeQueuePanelHeight(width, mediaAspect),
    [width, mediaAspect]
  );

  useEffect(() => {
    const savedH = usePlayerStore.getState().appSettings.homeQueueHeight;
    if (Math.abs(savedH - height) > 2) {
      patch({ homeQueueHeight: height });
    }
  }, [height, patch]);

  const onResizeDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      drag.current = { startX: e.clientX, startW: width };
    },
    [width]
  );

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = drag.current;
      if (!d) return;
      const delta = e.clientX - d.startX;
      const nextW = clampQueueWidth(d.startW + delta);
      const nextH = homeQueuePanelHeight(nextW, mediaAspect);
      patch({ homeQueueWidth: nextW, homeQueueHeight: nextH });
    };
    const onUp = () => {
      drag.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [patch, mediaAspect]);

  return (
    <QueuePanelShell width={width} height={height}>
      <header className="flex items-center justify-between shrink-0 px-2 py-1 border-b border-black/5 dark:border-white/5">
        <span className="text-[10px] font-medium text-[rgb(var(--text-secondary))] uppercase tracking-wide">
          再生キュー
        </span>
        <button
          type="button"
          aria-label="キューを終了"
          className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 text-[rgb(var(--text-secondary))] hover:text-lumina-500"
          onClick={endHomePlayback}
        >
          <X className="w-4 h-4" />
        </button>
      </header>
      <div className="flex-1 min-h-0 flex flex-col gap-2 p-2 overflow-hidden">
        <div
          className="relative w-full shrink-0 rounded-lg overflow-hidden bg-black"
          style={{ aspectRatio: String(mediaAspect) }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            {children}
          </div>
        </div>
        <NowPlayingInfo compact />
      </div>
      <button
        type="button"
        aria-label="幅を変更（アスペクト比固定）"
        className="absolute bottom-0 right-0 w-8 h-8 flex items-center justify-center cursor-e-resize text-[rgb(var(--text-secondary))] hover:text-lumina-500"
        onMouseDown={onResizeDown}
      >
        <GripHorizontal className="w-4 h-4 rotate-[-45deg]" />
      </button>
    </QueuePanelShell>
  );
}

function QueuePanelShell({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <aside
      className="fixed z-40 flex flex-col glass-panel border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden pointer-events-auto"
      style={{
        width,
        height,
        right: 16,
        bottom: 88,
      }}
    >
      {children}
    </aside>
  );
}