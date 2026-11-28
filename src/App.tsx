import { useCallback, useEffect } from "react";
import { TitleBar } from "@/components/TitleBar";
import { HomeView } from "@/components/HomeView";
import { VideoPlayer } from "@/components/VideoPlayer";
import { AudioPlayer } from "@/components/AudioPlayer";
import { ImageViewer } from "@/components/ImageViewer";
import { ControlBar } from "@/components/ControlBar";
import { PlaylistPanel } from "@/components/PlaylistPanel";
import { EditPanel } from "@/components/EditPanel";
import { LibraryToolbar } from "@/components/LibraryToolbar";
import { FolderFilterDialog } from "@/components/FolderFilterDialog";
import { SettingsMenu } from "@/components/SettingsMenu";
import { HomePlaybackQueue } from "@/components/HomePlaybackQueue";
import { useAppearanceInit } from "@/hooks/useAppearance";
import { useMediaLoader } from "@/hooks/useMediaLoader";
import { usePlayerStore } from "@/stores/playerStore";
import { checkUpscaleSupport } from "@/lib/upscale";
import { useAppInit } from "@/hooks/useAppInit";
import { usePlaybackKeyboard } from "@/hooks/usePlaybackKeyboard";

export default function App() {
  const screen = usePlayerStore((s) => s.screen);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playlist = usePlayerStore((s) => s.playlist);
  const setScreen = usePlayerStore((s) => s.setScreen);
  const current =
    currentIndex >= 0 ? playlist[currentIndex] ?? null : null;
  const playbackSession =
    currentIndex >= 0 &&
    current != null &&
    (current.kind === "audio" || current.kind === "video");
  const setUpscaleSupported = usePlayerStore((s) => s.setUpscaleSupported);
  const setMediaFullscreenEl = usePlayerStore((s) => s.setMediaFullscreenEl);
  const playerStageActive = screen === "player" && current != null;

  const bindPlayerStage = useCallback(
    (el: HTMLDivElement | null) => {
      if (playerStageActive && el) {
        setMediaFullscreenEl(el);
      } else if (
        el &&
        usePlayerStore.getState().mediaFullscreenEl === el
      ) {
        setMediaFullscreenEl(null);
      }
    },
    [playerStageActive, setMediaFullscreenEl]
  );

  useEffect(() => {
    if (!playerStageActive) {
      setMediaFullscreenEl(null);
    }
  }, [playerStageActive, setMediaFullscreenEl]);
  const { registerDragDrop } = useMediaLoader();
  const flushPersistedLibrary = usePlayerStore((s) => s.flushPersistedLibrary);
  const appSettings = usePlayerStore((s) => s.appSettings);
  const videoClearBar =
    appSettings.videoClearOfControlBar &&
    screen === "player" &&
    current?.kind === "video";

  useAppearanceInit();
  useAppInit();
  usePlaybackKeyboard();

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    registerDragDrop().then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, [registerDragDrop]);

  useEffect(() => {
    checkUpscaleSupport().then(setUpscaleSupported);
  }, [setUpscaleSupported]);

  useEffect(() => {
    const onPageHide = () => {
      void usePlayerStore.getState().flushPersistedLibraryAsync();
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [flushPersistedLibrary]);

  useEffect(() => {
    if (screen === "player" && !current) {
      setScreen("home");
    }
  }, [screen, current, setScreen]);

  const renderPlayerMain = () => {
    if (screen !== "player" || !current) {
      if (screen === "home") {
        return (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <HomeView />
          </div>
        );
      }
      return (
        <div className="flex-1 flex items-center justify-center text-[rgb(var(--text-secondary))]">
          メディアを選択してください
        </div>
      );
    }

    if (current.kind === "image") {
      return <ImageViewer />;
    }
    if (current.kind === "video") {
      return <VideoPlayer variant="full" />;
    }
    if (current.kind === "audio") {
      return <AudioPlayer variant="full" />;
    }
    return (
      <div className="flex-1 flex items-center justify-center text-[rgb(var(--text-secondary))]">
        非対応の形式です
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      <TitleBar />
      <LibraryToolbar />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden relative isolate">
        {playerStageActive ? (
          <div
            ref={bindPlayerStage}
            className="flex-1 min-h-0 flex flex-col relative z-[1] overflow-hidden"
          >
            <div
              className={`flex-1 min-h-0 flex flex-col relative ${
                videoClearBar ? "pb-[7.5rem]" : ""
              }`}
            >
              {renderPlayerMain()}
            </div>
            <ControlBar />
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col relative z-[1]">
            {renderPlayerMain()}
          </div>
        )}
        {screen === "home" && playbackSession && (
          <HomePlaybackQueue>
            {current?.kind === "video" ? (
              <VideoPlayer variant="dock" />
            ) : (
              <AudioPlayer variant="dock" />
            )}
          </HomePlaybackQueue>
        )}
        <PlaylistPanel />
        <EditPanel />
      </main>

      {!playerStageActive && <ControlBar />}
      <FolderFilterDialog />
      <SettingsMenu />
    </div>
  );
}