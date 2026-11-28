import { useCallback, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "@/stores/playerStore";
import { shouldPublishPlaybackTime } from "@/lib/playback";
import { pathToAssetUrl } from "@/lib/media";
import {
  findSubtitleForVideo,
  loadSubtitleCues,
  type SubtitleCue,
} from "@/lib/subtitles";
import {
  getVideoUpscalePlan,
  paintVideoUpscaleFrame,
} from "@/lib/upscale";
import { SubtitleOverlay } from "./SubtitleOverlay";
import { UpscaleBadge } from "./UpscaleBadge";

function loopToStart(
  media: HTMLMediaElement,
  trimStart: number | undefined
) {
  media.currentTime = trimStart ?? 0;
  void media.play().catch(() => {});
}

type VideoPlayerProps = {
  variant?: "full" | "headless" | "dock";
};

export function VideoPlayer({ variant = "full" }: VideoPlayerProps) {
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
  const upscaleEnabled = usePlayerStore((s) => s.upscaleEnabled);
  const upscaleSettings = usePlayerStore((s) => s.appSettings.upscale);
  const setUpscaledUrl = usePlayerStore((s) => s.setUpscaledUrl);
  const [upscaleNotice, setUpscaleNotice] = useState<string | null>(null);
  const [liveUpscale, setLiveUpscale] = useState<{
    outW: number;
    outH: number;
  } | null>(null);
  const updatePlayer = usePlayerStore((s) => s.updatePlayer);
  const subtitleEnabled = usePlayerStore((s) => s.subtitleEnabled);
  const subtitlePath = usePlayerStore((s) => s.subtitlePath);
  const setSubtitlePath = usePlayerStore((s) => s.setSubtitlePath);
  const setPipVideoElement = usePlayerStore((s) => s.setPipVideoElement);
  const setVideoDisplayAspect = usePlayerStore((s) => s.setVideoDisplayAspect);
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const upscaleCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mediaUrl =
    item?.url || (item?.path ? pathToAssetUrl(item.path) : "");
  const lastTimePublishRef = useRef(0);

  const syncFromStore = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;

    if (Math.abs(v.currentTime - transport.currentTime) > 0.5) {
      v.currentTime = transport.currentTime;
    }
    v.volume = transport.volume;
    v.muted = transport.muted;
    v.playbackRate = transport.playbackRate;

    if (transport.isPlaying && v.paused) {
      void v.play().catch(() => {});
    } else if (!transport.isPlaying && !v.paused) {
      v.pause();
    }
  }, [transport]);

  useEffect(() => {
    syncFromStore();
  }, [syncFromStore]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !mediaUrl) return;

    const onTime = () => {
      if (trimRange && v.currentTime >= trimRange.end) {
        if (player.repeat) {
          loopToStart(v, trimRange.start);
          return;
        }
        v.pause();
        updatePlayer({ isPlaying: false, currentTime: trimRange.end });
        return;
      }
      const now = performance.now();
      if (!shouldPublishPlaybackTime(lastTimePublishRef.current, now)) return;
      lastTimePublishRef.current = now;
      updatePlayer({ currentTime: v.currentTime });
    };
    const onEnded = () => {
      if (player.repeat) {
        loopToStart(v, trimRange?.start);
        return;
      }
      updatePlayer({ isPlaying: false, currentTime: v.duration || 0 });
    };
    const onMeta = () => {
      updatePlayer({ duration: v.duration || 0 });
      if (v.videoWidth > 0 && v.videoHeight > 0) {
        setVideoDisplayAspect(v.videoWidth / v.videoHeight);
      }
    };
    const onPlay = () => updatePlayer({ isPlaying: true });
    const onPause = () => updatePlayer({ isPlaying: false });

    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);

    if (trimRange) v.currentTime = trimRange.start;
    lastTimePublishRef.current = 0;

    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
  }, [mediaUrl, trimRange, player.repeat, updatePlayer, setVideoDisplayAspect]);

  useEffect(() => {
    if (!item?.path) return;
    void findSubtitleForVideo(item.path).then((path) => {
      setSubtitlePath(path);
    });
  }, [item?.path, setSubtitlePath]);

  useEffect(() => {
    if (!subtitleEnabled || !subtitlePath) {
      setSubtitleCues([]);
      return;
    }
    let cancelled = false;
    void loadSubtitleCues(subtitlePath)
      .then((cues) => {
        if (!cancelled) setSubtitleCues(cues);
      })
      .catch(() => {
        if (!cancelled) setSubtitleCues([]);
      });
    return () => {
      cancelled = true;
    };
  }, [subtitleEnabled, subtitlePath]);

  useEffect(() => {
    if (variant === "headless") return;
    const el = videoRef.current;
    setPipVideoElement(el);
    return () => {
      if (usePlayerStore.getState().pipVideoElement === el) {
        setPipVideoElement(null);
      }
    };
  }, [variant, mediaUrl, setPipVideoElement]);

  useEffect(() => {
    if (variant !== "full") {
      setLiveUpscale(null);
      setUpscaleNotice(null);
      setUpscaledUrl(null);
      return;
    }
    if (!upscaleEnabled) {
      setLiveUpscale(null);
      setUpscaleNotice(null);
      setUpscaledUrl(null);
      return;
    }

    const v = videoRef.current;
    if (!v) return;

    const refreshPlan = () => {
      const plan = getVideoUpscalePlan(v, upscaleSettings);
      setUpscaleNotice(plan.notice);
      if (plan.outW && plan.outH) {
        setLiveUpscale({ outW: plan.outW, outH: plan.outH });
      } else {
        setLiveUpscale(null);
      }
    };

    v.addEventListener("loadedmetadata", refreshPlan);
    refreshPlan();

    return () => {
      v.removeEventListener("loadedmetadata", refreshPlan);
    };
  }, [upscaleEnabled, upscaleSettings, mediaUrl, variant, setUpscaledUrl]);

  useEffect(() => {
    if (variant !== "full" || !upscaleEnabled || !liveUpscale) return;

    const v = videoRef.current;
    const canvas = upscaleCanvasRef.current;
    if (!v || !canvas) return;

    const { outW, outH } = liveUpscale;
    let rafId = 0;

    const paint = () => {
      paintVideoUpscaleFrame(v, canvas, outW, outH, upscaleSettings);
    };

    type VFC = HTMLVideoElement & {
      requestVideoFrameCallback?: (
        cb: () => void
      ) => number;
      cancelVideoFrameCallback?: (id: number) => void;
    };

    const video = v as VFC;
    if (typeof video.requestVideoFrameCallback === "function") {
      let handle = 0;
      const onFrame = () => {
        paint();
        handle = video.requestVideoFrameCallback!(onFrame);
      };
      handle = video.requestVideoFrameCallback(onFrame);
      return () => {
        if (handle && video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(handle);
        }
      };
    }

    const loop = () => {
      paint();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [variant, upscaleEnabled, liveUpscale, mediaUrl, upscaleSettings]);

  if (!item || !mediaUrl) return null;

  const showLiveUpscale =
    variant === "full" && upscaleEnabled && liveUpscale != null;

  const videoClass = showLiveUpscale
    ? "absolute w-px h-px opacity-0 pointer-events-none"
    : variant === "headless"
      ? "hidden"
      : variant === "dock"
        ? "w-full h-full max-w-full max-h-full object-contain"
        : "w-full h-full max-w-full max-h-full object-contain relative z-10";

  const shellClass =
    variant === "headless"
      ? "sr-only"
      : variant === "dock"
        ? "w-full h-full min-h-0 min-w-0 flex items-center justify-center"
        : "flex-1 min-h-0 min-w-0 w-full h-full flex items-center justify-center relative overflow-hidden bg-black";

  return (
    <div
      ref={stageRef}
      className={shellClass}
      aria-hidden={variant === "headless" ? true : undefined}
    >
      {variant === "full" && (
        <UpscaleBadge active={upscaleEnabled} notice={upscaleNotice} />
      )}
      {showLiveUpscale && (
        <canvas
          ref={upscaleCanvasRef}
          className="w-full h-full max-w-full max-h-full object-contain relative z-10"
          style={{
            aspectRatio: `${liveUpscale.outW} / ${liveUpscale.outH}`,
          }}
        />
      )}
      <video
        ref={videoRef}
        src={mediaUrl}
        className={videoClass}
        playsInline
        preload="auto"
      />
      {(variant === "full" || variant === "dock") &&
        subtitleEnabled &&
        subtitleCues.length > 0 && (
          <SubtitleOverlay
            cues={subtitleCues}
            currentTime={transport.currentTime}
            className={
              variant === "dock"
                ? "bottom-2 text-[10px] pointer-events-none"
                : "pointer-events-none"
            }
          />
        )}
    </div>
  );
}