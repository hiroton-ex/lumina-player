import { useEffect } from "react";
import { usePlayerStore } from "@/stores/playerStore";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/** スペースキーで動画・音声の再生 / 一時停止 */
export function usePlaybackKeyboard() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (e.repeat) return;
      if (isTypingTarget(e.target)) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const store = usePlayerStore.getState();
      const current = store.currentItem();
      if (!current || (current.kind !== "video" && current.kind !== "audio")) {
        return;
      }

      e.preventDefault();
      store.updatePlayer({ isPlaying: !store.player.isPlaying });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}