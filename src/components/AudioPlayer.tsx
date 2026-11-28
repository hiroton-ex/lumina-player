import { useCallback, useEffect, useRef, useState } from "react";
import { Disc3 } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "@/stores/playerStore";
import { shouldPublishPlaybackTime } from "@/lib/playback";
import { pathToAssetUrl } from "@/lib/media";
import { WaveformVisualizer } from "./WaveformVisualizer";
import { PlaybackAmbient } from "./PlaybackAmbient";

function loopToStart(
  media: HTMLMediaElement,
  trimStart: number | undefined
) {
  media.currentTime = trimStart ?? 0;
  void media.play().catch(() => {});
}

type AudioPlayerProps = {
  variant?: "full" | "headless" | "dock";
};

export function AudioPlayer({ variant = "full" }: AudioPlayerProps) {
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playlist = usePlayerStore((s) => s.playlist);
  const item =
    currentIndex >= 0 ? playlist[currentIndex] ?? null : null;
  const transport = usePlayerStore(
    useShallow((s) => ({
      isPlaying: s.player.isPlaying,
      volume: s.player.volume,
      muted: s.player.muted,
      playbackRate: s.player.playbackRate,
      currentTime: s.player.currentTime,
    }))
  );
  const player = usePlayerStore((s) => s.player);
  const trimRange = usePlayerStore((s) => s.trimRange);
  const updatePlayer = usePlayerStore((s) => s.updatePlayer);
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastTimePublishRef = useRef(0);
  const [showWaveform, setShowWaveform] = useState(true);
  const mediaUrl =
    item?.url || (item?.path ? pathToAssetUrl(item.path) : "");

  const syncFromStore = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (Math.abs(a.currentTime - transport.currentTime) > 0.5) {
      a.currentTime = transport.currentTime;
    }
    a.volume = transport.volume;
    a.muted = transport.muted;
    a.playbackRate = transport.playbackRate;
    if (transport.isPlaying && a.paused) void a.play().catch(() => {});
    else if (!transport.isPlaying && !a.paused) a.pause();
  }, [transport]);

  useEffect(() => {
    syncFromStore();
  }, [syncFromStore]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a || !mediaUrl) return;

    const onTime = () => {
      if (trimRange && a.currentTime >= trimRange.end) {
        if (player.repeat) {
          loopToStart(a, trimRange.start);
          return;
        }
        a.pause();
        updatePlayer({ isPlaying: false, currentTime: trimRange.end });
        return;
      }
      const now = performance.now();
      if (!shouldPublishPlaybackTime(lastTimePublishRef.current, now)) return;
      lastTimePublishRef.current = now;
      updatePlayer({ currentTime: a.currentTime });
    };
    const onEnded = () => {
      if (player.repeat) {
        loopToStart(a, trimRange?.start);
        return;
      }
      updatePlayer({ isPlaying: false, currentTime: a.duration || 0 });
    };
    const onMeta = () => updatePlayer({ duration: a.duration || 0 });
    const onPlay = () => updatePlayer({ isPlaying: true });
    const onPause = () => updatePlayer({ isPlaying: false });

    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnded);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    if (trimRange) a.currentTime = trimRange.start;
    lastTimePublishRef.current = 0;

    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [mediaUrl, trimRange, player.repeat, updatePlayer]);

  if (!item || !mediaUrl) return null;

  return (
  <div
      className={
        variant === "headless"
          ? "sr-only"
          : variant === "dock"
            ? "w-full h-full flex items-center justify-center bg-gradient-to-br from-lumina-500/20 to-lumina-700/30"
            : "flex-1 flex flex-col items-center justify-center gap-8 p-8 relative overflow-hidden"
      }
      aria-hidden={variant === "headless" ? true : undefined}
    >
      {variant === "dock" && (
        <Disc3 className="w-12 h-12 text-lumina-500 opacity-80" />
      )}
      {variant === "full" && (
        <>
          <PlaybackAmbient active={player.isPlaying} />
          <MotionAlbumCard
            onClick={() => setShowWaveform((v) => !v)}
            itemName={item.name}
            ext={item.extension}
          />
          <div className="relative z-10 w-full">
            {showWaveform ? (
              <WaveformVisualizer isPlaying={player.isPlaying} />
            ) : (
              <p className="text-center text-sm text-[rgb(var(--text-secondary))]">
                タップで波形表示
              </p>
            )}
          </div>
        </>
      )}
      <audio ref={audioRef} src={mediaUrl} preload="metadata" />
    </div>
  );
}

function MotionAlbumCard({
  onClick,
  itemName,
  ext,
}: {
  onClick: () => void;
  itemName: string;
  ext: string;
}) {
  return (
    <div
      className="relative z-10 w-64 h-64 rounded-3xl glass-panel flex flex-col items-center justify-center p-8 cursor-pointer transition-transform hover:scale-[1.02]"
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      role="button"
      tabIndex={0}
    >
      <div className="w-40 h-40 rounded-full bg-gradient-to-br from-lumina-400 to-lumina-700 flex items-center justify-center shadow-inner">
        <Disc3 className="w-20 h-20 text-white/90" />
      </div>
      <p className="mt-4 text-center font-semibold truncate w-full">{itemName}</p>
      <p className="text-xs text-[rgb(var(--text-secondary))] uppercase">{ext}</p>
    </div>
  );
}