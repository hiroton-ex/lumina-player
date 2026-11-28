import { ChevronLeft, ChevronRight, ListMusic } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { usePlayerStore } from "@/stores/playerStore";
import { ThumbnailCard } from "./ThumbnailCard";

export function PlaylistPanel() {
  const show = usePlayerStore((s) => s.showPlaylistPanel);
  const toggle = usePlayerStore((s) => s.togglePlaylistPanel);
  const playlist = usePlayerStore((s) => s.playlist);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playItem = usePlayerStore((s) => s.playItem);
  const screen = usePlayerStore((s) => s.screen);

  if (playlist.length === 0) return null;

  if (screen === "home") return null;

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-30 glass-panel rounded-l-xl py-4 px-1"
        aria-label={show ? "プレイリストを閉じる" : "プレイリストを開く"}
      >
        {show ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>

      <AnimatePresence>
        {show && (
          <motion.aside
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 280 }}
            className="absolute right-0 top-10 bottom-24 w-72 glass-panel border-r-0 rounded-l-2xl z-30 flex flex-col pointer-events-auto"
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-black/5 dark:border-white/5">
              <ListMusic className="w-4 h-4 text-lumina-500" />
              <span className="text-sm font-medium">プレイリスト</span>
              <span className="text-xs text-[rgb(var(--text-secondary))] ml-auto">
                {playlist.length} 件
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {playlist.map((item, i) => (
                <ThumbnailCard
                  key={item.id}
                  item={item}
                  compact
                  active={i === currentIndex}
                  onClick={() =>
                    playItem(i)
                  }
                />
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}