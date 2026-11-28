import {
  ChevronLeft,
  Gauge,
  Home,
  ListMusic,
  Maximize,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCw,
  Scissors,
  Repeat,
  Repeat1,
  Captions,
  Camera,
  FileText,
  PictureInPicture2,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  Timer,
  Volume2,
  VolumeX,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { message, open } from "@tauri-apps/plugin-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "@/stores/playerStore";
import { formatTime } from "@/lib/media";
import { pipSupported, togglePictureInPicture } from "@/lib/pictureInPicture";
import { PLAYBACK_RATES } from "@/types/media";
import { useFullscreenActive } from "@/hooks/useFullscreenActive";
import { useAutoHideControlBar } from "@/hooks/useAutoHideControlBar";
import {
  clampImageZoom,
  formatImageZoomScale,
  IMAGE_ZOOM_MIN,
} from "@/lib/imageZoom";
import { saveVideoSnapshot } from "@/lib/videoSnapshot";

const barVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 16 },
};

export function ControlBar() {
  const screen = usePlayerStore((s) => s.screen);
  const playlist = usePlayerStore((s) => s.playlist);
  const setScreen = usePlayerStore((s) => s.setScreen);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const current =
    currentIndex >= 0 ? playlist[currentIndex] ?? null : null;
  const player = usePlayerStore(
    useShallow((s) => ({
      isPlaying: s.player.isPlaying,
      currentTime: s.player.currentTime,
      duration: s.player.duration,
      volume: s.player.volume,
      muted: s.player.muted,
      playbackRate: s.player.playbackRate,
      repeat: s.player.repeat,
    }))
  );
  const updatePlayer = usePlayerStore((s) => s.updatePlayer);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const togglePlaylist = usePlayerStore((s) => s.togglePlaylistPanel);
  const upscaleEnabled = usePlayerStore((s) => s.upscaleEnabled);
  const upscaleSupported = usePlayerStore((s) => s.upscaleSupported);
  const setUpscaleEnabled = usePlayerStore((s) => s.setUpscaleEnabled);
  const setShowEditPanel = usePlayerStore((s) => s.setShowEditPanel);
  const imageView = usePlayerStore((s) => s.imageView);
  const updateImageView = usePlayerStore((s) => s.updateImageView);
  const slideshow = usePlayerStore((s) => s.slideshow);
  const updateSlideshow = usePlayerStore((s) => s.updateSlideshow);
  const resetImageView = usePlayerStore((s) => s.resetImageView);
  const toggleRepeat = usePlayerStore((s) => s.toggleRepeat);
  const subtitleEnabled = usePlayerStore((s) => s.subtitleEnabled);
  const subtitlePath = usePlayerStore((s) => s.subtitlePath);
  const toggleSubtitleEnabled = usePlayerStore((s) => s.toggleSubtitleEnabled);
  const setSubtitlePath = usePlayerStore((s) => s.setSubtitlePath);
  const pipVideoElement = usePlayerStore((s) => s.pipVideoElement);
  const mediaFullscreenEl = usePlayerStore((s) => s.mediaFullscreenEl);
  const toggleMediaFullscreen = usePlayerStore((s) => s.toggleMediaFullscreen);
  const isMediaFullscreen = useFullscreenActive(mediaFullscreenEl);
  const appSettings = usePlayerStore((s) => s.appSettings);
  const seekByOffset = usePlayerStore((s) => s.seekByOffset);
  const showSettingsMenu = usePlayerStore((s) => s.showSettingsMenu);

  const kind = current?.kind ?? "unknown";
  const isTimeBased = kind === "video" || kind === "audio";

  const togglePlay = () => updatePlayer({ isPlaying: !player.isPlaying });

  const seek = (time: number) => updatePlayer({ currentTime: time });

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(player.playbackRate);
    const nextRate = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    updatePlayer({ playbackRate: nextRate });
  };

  const playbackSession = !!(
    currentIndex >= 0 &&
    current &&
    (current.kind === "audio" || current.kind === "video")
  );

  const skipSec = Math.max(1, appSettings.seekSkipSeconds);

  const autoHideEnabled =
    appSettings.controlBarAutoHide &&
    isTimeBased &&
    playbackSession &&
    !showSettingsMenu &&
    !isMediaFullscreen;
  const { visible: barVisible, reveal: revealBar } = useAutoHideControlBar(
    autoHideEnabled,
    appSettings.controlBarAutoHideDelaySec
  );

  if (screen === "home" && !playbackSession) {
    if (playlist.length === 0) {
      return (
        <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(520px,92vw)]">
          <div className="glass-control-bar px-6 py-4 flex items-center justify-center gap-4">
            <p className="text-sm text-[rgb(var(--text-secondary))]">
              ライブラリからメディアを選択するか、ドラッグ＆ドロップしてください
            </p>
          </div>
        </footer>
      );
    }
    return null;
  }

  return (
    <footer
      className={`absolute bottom-4 left-1/2 z-30 w-[min(720px,94vw)] transition-[opacity,transform] duration-300 ease-out ${
        barVisible
          ? "opacity-100 translate-x-[-50%] translate-y-0 pointer-events-auto"
          : "opacity-0 translate-x-[-50%] translate-y-4 pointer-events-none"
      }`}
      onMouseEnter={revealBar}
      onFocusCapture={revealBar}
    >
      <div className="glass-control-bar px-4 py-3">
        {isTimeBased && (
          <div className="flex items-center gap-3 mb-2 px-1">
            <span className="text-[10px] tabular-nums w-10 text-right text-[rgb(var(--text-secondary))]">
              {formatTime(player.currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={player.duration || 0}
              step={0.05}
              value={player.currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              className="flex-1 h-1 accent-lumina-500 cursor-pointer"
            />
            <span className="text-[10px] tabular-nums w-10 text-[rgb(var(--text-secondary))]">
              {formatTime(player.duration)}
            </span>
          </div>
        )}

        {kind === "image" && (
          <div className="flex items-center gap-3 mb-2 px-1">
            <span
              className="text-[10px] tabular-nums w-12 text-right text-[rgb(var(--text-secondary))]"
              title="現在の倍率"
            >
              {imageView.fitToScreen
                ? "フィット"
                : formatImageZoomScale(imageView.scale)}
            </span>
            <input
              type="range"
              min={IMAGE_ZOOM_MIN}
              max={appSettings.imageMaxZoom}
              step={0.05}
              value={
                imageView.fitToScreen
                  ? Math.min(1, appSettings.imageMaxZoom)
                  : imageView.scale
              }
              onChange={(e) =>
                updateImageView({
                  scale: clampImageZoom(
                    Number(e.target.value),
                    appSettings.imageMaxZoom
                  ),
                  fitToScreen: false,
                })
              }
              className="flex-1 h-1 accent-lumina-500 cursor-pointer"
              aria-label="ズーム倍率"
            />
            <span
              className="text-[10px] tabular-nums w-12 text-[rgb(var(--text-secondary))]"
              title="最大倍率（設定）"
            >
              {formatImageZoomScale(appSettings.imageMaxZoom)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 min-w-[100px]">
            {screen === "player" ? (
              <IconBtn icon={Home} label="ホーム" onClick={() => setScreen("home")} />
            ) : (
              <IconBtn
                icon={Maximize2}
                label="再生画面"
                onClick={() => setScreen("player")}
              />
            )}
            <IconBtn icon={ListMusic} label="プレイリスト" onClick={togglePlaylist} />
          </div>

          <div className="flex items-center gap-1 justify-center flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={kind}
                variants={barVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.22 }}
                className="flex items-center gap-1"
              >
                {kind === "image" && (
                  <>
                    <IconBtn
                      icon={ZoomOut}
                      label="縮小"
                      onClick={() =>
                        updateImageView({
                          scale: clampImageZoom(
                            imageView.scale - 0.25,
                            appSettings.imageMaxZoom
                          ),
                          fitToScreen: false,
                        })
                      }
                    />
                    <IconBtn
                      icon={ZoomIn}
                      label="拡大"
                      onClick={() =>
                        updateImageView({
                          scale: clampImageZoom(
                            imageView.scale + 0.25,
                            appSettings.imageMaxZoom
                          ),
                          fitToScreen: false,
                        })
                      }
                    />
                    <IconBtn
                      icon={Maximize2}
                      label="フィット"
                      onClick={() => resetImageView()}
                      active={imageView.fitToScreen}
                    />
                    <IconBtn
                      icon={isMediaFullscreen ? Minimize2 : Maximize}
                      label={
                        isMediaFullscreen ? "全画面を終了" : "全画面表示"
                      }
                      onClick={() => toggleMediaFullscreen()}
                      active={isMediaFullscreen}
                    />
                    <IconBtn
                      icon={RotateCw}
                      label="90°回転"
                      onClick={() =>
                        updateImageView({ rotation: (imageView.rotation + 90) % 360 })
                      }
                    />
                    <IconBtn
                      icon={Timer}
                      label="スライドショー"
                      onClick={() =>
                        updateSlideshow({ enabled: !slideshow.enabled })
                      }
                      active={slideshow.enabled}
                    />
                  </>
                )}

                {(kind === "video" || kind === "audio") && (
                  <>
                    <IconBtn
                      icon={player.repeat ? Repeat1 : Repeat}
                      label={player.repeat ? "リピート ON" : "リピート"}
                      onClick={toggleRepeat}
                      active={player.repeat}
                    />
                    <IconBtn icon={SkipBack} label="前のトラック" onClick={prev} />
                    <IconBtn
                      icon={Rewind}
                      label={`${skipSec}秒戻る`}
                      onClick={() => seekByOffset(-skipSec)}
                      text={`${skipSec}`}
                    />
                  </>
                )}

                {isTimeBased && (
                  <button
                    type="button"
                    className="w-11 h-11 rounded-full bg-lumina-500 hover:bg-lumina-600 text-white flex items-center justify-center active:scale-95 transition-all shadow-lg shadow-lumina-500/30"
                    onClick={togglePlay}
                    aria-label={player.isPlaying ? "一時停止" : "再生"}
                  >
                    {player.isPlaying ? (
                      <Pause className="w-5 h-5" />
                    ) : (
                      <Play className="w-5 h-5 ml-0.5" />
                    )}
                  </button>
                )}

                {kind === "image" && !slideshow.enabled && (
                  <button
                    type="button"
                    className="w-11 h-11 rounded-full bg-lumina-500 hover:bg-lumina-600 text-white flex items-center justify-center"
                    onClick={next}
                    aria-label="次の画像"
                  >
                    <ChevronLeft className="w-5 h-5 rotate-180" />
                  </button>
                )}

                {isTimeBased && (
                  <>
                    <IconBtn
                      icon={FastForward}
                      label={`${skipSec}秒進む`}
                      onClick={() => seekByOffset(skipSec)}
                      text={`${skipSec}`}
                    />
                    <IconBtn icon={SkipForward} label="次のトラック" onClick={next} />
                    <IconBtn
                      icon={Gauge}
                      label={`速度 ${player.playbackRate}x`}
                      onClick={cycleRate}
                      text={`${player.playbackRate}x`}
                    />
                  </>
                )}

                {kind === "video" && (
                  <>
                    <IconBtn
                      icon={isMediaFullscreen ? Minimize2 : Maximize}
                      label={
                        isMediaFullscreen ? "全画面を終了" : "全画面表示"
                      }
                      onClick={() => toggleMediaFullscreen()}
                      active={isMediaFullscreen}
                    />
                    <IconBtn
                      icon={Camera}
                      label="スナップショット"
                      onClick={() => {
                        void (async () => {
                          try {
                            if (!pipVideoElement || !current) return;
                            await saveVideoSnapshot(
                              pipVideoElement,
                              current.name,
                              player.currentTime,
                              appSettings.snapshotOutputFolder
                            );
                          } catch (e) {
                            const msg =
                              e instanceof Error ? e.message : "保存に失敗しました";
                            await message(msg, {
                              title: "スナップショット",
                              kind: "error",
                            });
                          }
                        })();
                      }}
                    />
                    <IconBtn
                      icon={Captions}
                      label={
                        subtitleEnabled
                          ? subtitlePath
                            ? "字幕 ON"
                            : "字幕（未検出）"
                          : "字幕 OFF"
                      }
                      onClick={toggleSubtitleEnabled}
                      active={subtitleEnabled && !!subtitlePath}
                    />
                    <IconBtn
                      icon={FileText}
                      label="字幕ファイル"
                      onClick={() => {
                        void (async () => {
                          const selected = await open({
                            multiple: false,
                            title: "字幕を選択",
                            filters: [
                              {
                                name: "字幕",
                                extensions: ["srt", "vtt", "ass"],
                              },
                            ],
                          });
                          if (typeof selected === "string") {
                            setSubtitlePath(selected);
                          }
                        })();
                      }}
                    />
                    {pipSupported() && (
                      <IconBtn
                        icon={PictureInPicture2}
                        label="ピクチャーインピクチャ"
                        onClick={() => {
                          void togglePictureInPicture(pipVideoElement);
                        }}
                      />
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <motion.div
            key={`tools-${kind}`}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-0.5 min-w-[120px] justify-end"
          >
            {isTimeBased && (
              <VolumeControl
                volume={player.volume}
                muted={player.muted}
                onVolume={(v) => updatePlayer({ volume: v })}
                onMute={() => updatePlayer({ muted: !player.muted })}
              />
            )}

            {kind === "image" && slideshow.enabled && (
              <select
                className="text-[10px] bg-transparent border border-black/10 dark:border-white/10 rounded-lg px-1 py-0.5"
                value={slideshow.intervalSec}
                onChange={(e) =>
                  updateSlideshow({ intervalSec: Number(e.target.value) })
                }
              >
                {[3, 5, 8, 10, 15].map((s) => (
                  <option key={s} value={s}>
                    {s}秒
                  </option>
                ))}
              </select>
            )}

            <IconBtn
              icon={Scissors}
              label="編集"
              onClick={() => setShowEditPanel(true)}
            />

            {(kind === "video" || kind === "image") && upscaleSupported && (
              <IconBtn
                icon={Wand2}
                label="超解像"
                onClick={() => setUpscaleEnabled(!upscaleEnabled)}
                active={upscaleEnabled}
              />
            )}
          </motion.div>
        </div>
      </div>
    </footer>
  );
}

function IconBtn({
  icon: Icon,
  label,
  onClick,
  active,
  text,
}: {
  icon: typeof Play;
  label: string;
  onClick: () => void;
  active?: boolean;
  text?: string;
}) {
  return (
    <button
      type="button"
      className={`btn-icon relative ${active ? "bg-lumina-500/20 text-lumina-500" : ""}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <Icon className="w-4 h-4" />
      {text && (
        <span className="absolute -bottom-0.5 text-[8px] font-medium">{text}</span>
      )}
    </button>
  );
}

function VolumeControl({
  volume,
  muted,
  onVolume,
  onMute,
}: {
  volume: number;
  muted: boolean;
  onVolume: (v: number) => void;
  onMute: () => void;
}) {
  return (
    <div className="group/vol flex items-center shrink-0">
      <button
        type="button"
        className="btn-icon shrink-0"
        onClick={onMute}
        aria-label="ミュート"
      >
        {muted || volume === 0 ? (
          <VolumeX className="w-4 h-4" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </button>
      <div className="grid grid-cols-[0fr] group-hover/vol:grid-cols-[1fr] transition-[grid-template-columns] duration-200 ease-out">
        <div className="overflow-hidden min-w-0">
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            className="w-16 ml-0.5 accent-lumina-500 h-1 block"
          />
        </div>
      </div>
    </div>
  );
}