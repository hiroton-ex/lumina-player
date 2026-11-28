import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { useFullscreenActive } from "@/hooks/useFullscreenActive";
import {
  clampImageZoom,
  formatImageZoomScale,
} from "@/lib/imageZoom";
import {
  loadImageForDisplay,
  revokeSafeObjectUrl,
} from "@/lib/mediaSafety";
import { tryUpscaleWithSettings } from "@/lib/upscale";
import { UpscaleBadge } from "./UpscaleBadge";

export function ImageViewer() {
  const item = usePlayerStore((s) => s.currentItem());
  const imageView = usePlayerStore((s) => s.imageView);
  const slideshow = usePlayerStore((s) => s.slideshow);
  const upscaleEnabled = usePlayerStore((s) => s.upscaleEnabled);
  const upscaleSettings = usePlayerStore((s) => s.appSettings.upscale);
  const imageMaxZoom = usePlayerStore((s) => s.appSettings.imageMaxZoom);
  const upscaledUrl = usePlayerStore((s) => s.upscaledUrl);
  const setUpscaledUrl = usePlayerStore((s) => s.setUpscaledUrl);
  const [upscaleNotice, setUpscaleNotice] = useState<string | null>(null);
  const [loadHint, setLoadHint] = useState<string | null>(null);
  const [displayUrl, setDisplayUrl] = useState<string | null>(null);
  const updateImageView = usePlayerStore((s) => s.updateImageView);
  const next = usePlayerStore((s) => s.next);

  const containerRef = useRef<HTMLDivElement>(null);
  const mediaFullscreenEl = usePlayerStore((s) => s.mediaFullscreenEl);
  const isFullscreen = useFullscreenActive(mediaFullscreenEl);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [zoomHudPulse, setZoomHudPulse] = useState(false);
  const safeUrlRef = useRef<string | null>(null);

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      updateImageView({
        scale: clampImageZoom(imageView.scale + delta, imageMaxZoom),
        fitToScreen: false,
      });
    },
    [imageMaxZoom, imageView.scale, updateImageView]
  );

  useEffect(() => {
    if (imageView.fitToScreen) return;
    setZoomHudPulse(true);
    const t = window.setTimeout(() => setZoomHudPulse(false), 400);
    return () => window.clearTimeout(t);
  }, [imageView.scale, imageView.fitToScreen]);

  const onMouseDown = (e: React.MouseEvent) => {
    if (imageView.fitToScreen) return;
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      ox: imageView.offsetX,
      oy: imageView.offsetY,
    };
    setDragging(true);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragStart.current || !dragging) return;
    updateImageView({
      offsetX: dragStart.current.ox + (e.clientX - dragStart.current.x),
      offsetY: dragStart.current.oy + (e.clientY - dragStart.current.y),
    });
  };

  const onMouseUp = () => {
    dragStart.current = null;
    setDragging(false);
  };

  useEffect(() => {
    if (!slideshow.enabled || !item) return;
    const id = setInterval(() => next(), slideshow.intervalSec * 1000);
    return () => clearInterval(id);
  }, [slideshow.enabled, slideshow.intervalSec, item, next]);

  useEffect(() => {
    const mediaUrl = item?.url;
    const path = item?.path;
    if (!mediaUrl) {
      setDisplayUrl(null);
      setLoadHint(null);
      return;
    }

    let cancelled = false;
    revokeSafeObjectUrl(safeUrlRef.current);
    safeUrlRef.current = null;
    setDisplayUrl(null);
    setLoadHint(null);
    setUpscaledUrl(null);
    setUpscaleNotice(null);

    void (async () => {
      const loaded = await loadImageForDisplay(path ?? "", mediaUrl);
      if (cancelled) return;

      const url = loaded.objectUrl ?? loaded.directUrl ?? mediaUrl;
      if (loaded.objectUrl) {
        safeUrlRef.current = loaded.objectUrl;
      }
      setDisplayUrl(url);
      setLoadHint(loaded.hint);

      if (!upscaleEnabled) return;

      const result = await tryUpscaleWithSettings(null, upscaleSettings, {
        sourceUrl: url,
        sourcePath: path ?? undefined,
      });
      if (cancelled) return;
      setUpscaledUrl(result.url);
      setUpscaleNotice(result.notice);
    })().catch(() => {
      if (!cancelled) {
        setDisplayUrl(mediaUrl);
      }
    });

    return () => {
      cancelled = true;
      revokeSafeObjectUrl(safeUrlRef.current);
      safeUrlRef.current = null;
    };
  }, [
    upscaleEnabled,
    item?.url,
    item?.path,
    item?.id,
    upscaleSettings,
    setUpscaledUrl,
  ]);

  if (!item?.url) return null;

  if (!displayUrl) {
    return (
      <div
        ref={containerRef}
        className={`flex-1 min-h-0 w-full h-full flex items-center justify-center ${
          isFullscreen ? "bg-black" : "bg-black/5 dark:bg-black/30"
        }`}
      >
        <p className="text-sm text-[rgb(var(--text-secondary))]">画像を読み込み中…</p>
      </div>
    );
  }

  const src = upscaleEnabled && upscaledUrl ? upscaledUrl : displayUrl;
  const badgeNotice = [loadHint, upscaleNotice].filter(Boolean).join(" · ") || null;
  const fitFrame = imageView.fitToScreen || isFullscreen;
  const transform = fitFrame
    ? "none"
    : `translate(${imageView.offsetX}px, ${imageView.offsetY}px) scale(${imageView.scale}) rotate(${imageView.rotation}deg)`;

  return (
    <div
      ref={containerRef}
      className={`flex-1 min-h-0 w-full h-full flex items-center justify-center overflow-hidden relative select-none ${
        isFullscreen ? "bg-black" : "bg-black/5 dark:bg-black/30"
      }`}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      style={{ cursor: dragging ? "grabbing" : fitFrame ? "default" : "grab" }}
    >
      <UpscaleBadge active={upscaleEnabled} notice={badgeNotice} />
      {!imageView.fitToScreen && (
        <span
          className={`absolute top-4 right-4 z-10 text-sm tabular-nums px-2.5 py-1 rounded-lg glass-panel pointer-events-none transition-transform duration-200 ${
            zoomHudPulse ? "scale-105 ring-1 ring-lumina-500/40" : ""
          }`}
          aria-live="polite"
        >
          {formatImageZoomScale(imageView.scale)}
        </span>
      )}
      <img
        src={src}
        alt={item.name}
        className={
          fitFrame
            ? "w-full h-full object-contain"
            : "max-w-full max-h-full transition-transform duration-150 ease-out"
        }
        style={
          fitFrame
            ? { transform: `rotate(${imageView.rotation}deg)` }
            : { transform }
        }
        draggable={false}
      />
    </div>
  );
}