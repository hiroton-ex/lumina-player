import type { ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Settings, Square, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { ThemeToggle } from "./ThemeToggle";

const appWindow = getCurrentWindow();

export function TitleBar() {
  const currentItem = usePlayerStore((s) => s.currentItem());
  const screen = usePlayerStore((s) => s.screen);
  const setShowSettingsMenu = usePlayerStore((s) => s.setShowSettingsMenu);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    appWindow.isMaximized().then(setMaximized);
  }, []);

  const title =
    currentItem && (screen === "player" || currentItem.kind === "audio" || currentItem.kind === "video")
      ? currentItem.name
      : "Lumina Player";

  return (
    <header
      data-tauri-drag-region
      className="h-10 flex items-center justify-between px-3 border-b border-black/5 dark:border-white/5 bg-[rgb(var(--bg-secondary))]/80 backdrop-blur-md shrink-0 z-50"
    >
      <div
        data-tauri-drag-region
        className="flex items-center gap-2 min-w-0 flex-1"
      >
        <img
          src="/app-icon.png"
          alt=""
          width={16}
          height={16}
          className="w-4 h-4 rounded shrink-0"
          draggable={false}
        />
        <span
          data-tauri-drag-region
          className="text-sm font-medium truncate text-[rgb(var(--text-secondary))]"
        >
          {title}
        </span>
      </div>

      <TitleBarActions>
        <button
          type="button"
          className="btn-icon w-9 h-9"
          onClick={() => setShowSettingsMenu(true)}
          aria-label="設定"
          title="設定"
        >
          <Settings className="w-4 h-4" />
        </button>
        <ThemeToggle />
      </TitleBarActions>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          className="titlebar-btn hover:bg-black/5 dark:hover:bg-white/10"
          onClick={() => appWindow.minimize()}
          aria-label="最小化"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          className="titlebar-btn hover:bg-black/5 dark:hover:bg-white/10"
          onClick={async () => {
            if (maximized) {
              await appWindow.unmaximize();
            } else {
              await appWindow.maximize();
            }
            setMaximized(!maximized);
          }}
          aria-label={maximized ? "元のサイズ" : "最大化"}
        >
          <Square className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          className="titlebar-btn titlebar-btn-close"
          onClick={() => {
            void (async () => {
              await usePlayerStore.getState().flushPersistedLibraryAsync();
              await appWindow.close();
            })();
          }}
          aria-label="閉じる"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

function TitleBarActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-1 mr-2">{children}</div>;
}