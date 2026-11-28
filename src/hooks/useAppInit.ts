import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { ensureLibraryRestored } from "@/lib/initLibrary";
import { openPathsFromShell } from "@/lib/openShellFiles";

const OPEN_FILES_EVENT = "lumina-open-files";

/**
 * ライブラリ復元 → エクスプローラー起動分のファイルを順に処理。
 * StrictMode でも pending を二重取得できるよう Rust 側はコピー返却。
 */
export function useAppInit() {
  useEffect(() => {
    let disposed = false;
    const queues: string[][] = [];
    let handling = false;

    const drain = async () => {
      if (handling) return;
      handling = true;
      try {
        while (!disposed && queues.length > 0) {
          const batch = queues.shift()!;
          await openPathsFromShell(batch);
          try {
            await invoke("ack_pending_opened_files");
          } catch {
            /* noop */
          }
        }
      } finally {
        handling = false;
      }
    };

    const enqueue = (paths: string[]) => {
      if (paths.length === 0) return;
      queues.push(paths);
      void drain();
    };

    void (async () => {
      await ensureLibraryRestored();
      if (disposed) return;
      try {
        const pending = await invoke<string[]>("take_pending_opened_files");
        if (pending.length > 0) enqueue(pending);
      } catch {
        /* Vite プレビュー */
      }
    })();

    const unlistenP = listen<string[]>(OPEN_FILES_EVENT, (e) => {
      enqueue(e.payload ?? []);
    });

    return () => {
      disposed = true;
      void unlistenP.then((fn) => fn());
    };
  }, []);
}