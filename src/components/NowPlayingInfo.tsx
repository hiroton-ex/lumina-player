import { Film, Music } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "@/stores/playerStore";
import { formatTime, kindLabel } from "@/lib/media";

export function NowPlayingInfo({ compact }: { compact?: boolean }) {
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playlist = usePlayerStore((s) => s.playlist);
  const current =
    currentIndex >= 0 ? playlist[currentIndex] ?? null : null;
  const player = usePlayerStore(
    useShallow((s) => ({
      isPlaying: s.player.isPlaying,
      currentTime: s.player.currentTime,
      duration: s.player.duration,
    }))
  );

  if (
    !current ||
    (current.kind !== "video" && current.kind !== "audio")
  ) {
    return null;
  }

  return (
    <div
      className={`min-w-0 flex flex-col justify-center gap-0.5 ${
        compact ? "px-1 pb-1" : "flex-1 py-1"
      }`}
    >
      <div className="flex items-center gap-1.5 text-lumina-500">
        {current.kind === "video" ? (
          <Film className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Music className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="text-[9px] uppercase tracking-wide">
          {kindLabel(current.kind)}
          {!compact && " · 再生中"}
        </span>
      </div>
      <p
        className={`font-semibold truncate ${compact ? "text-xs" : "text-sm"}`}
        title={current.name}
      >
        {current.name}
      </p>
      {!compact && (
        <p
          className="text-[10px] text-[rgb(var(--text-secondary))] truncate font-mono"
          title={current.path}
        >
          {current.path}
        </p>
      )}
      <p className="text-[10px] tabular-nums text-[rgb(var(--text-secondary))]">
        {formatTime(player.currentTime)} / {formatTime(player.duration)}
        {player.isPlaying ? " · ▶" : " · ⏸"}
      </p>
    </div>
  );
}