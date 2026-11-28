import { useCallback } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { usePlayerStore } from "@/stores/playerStore";
import { createMediaItem, getExtension, pathToAssetUrl } from "@/lib/media";
import { parentDirectory, sourceLabelFromPath } from "@/lib/library";
export function useMediaLoader() {
  const addMediaBatch = usePlayerStore((s) => s.addMediaBatch);
  const getOrCreateFilesSource = usePlayerStore((s) => s.getOrCreateFilesSource);
  const openFolderScanModal = usePlayerStore((s) => s.openFolderScanModal);

  const pickFolder = useCallback(async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "メディアフォルダを選択",
    });

    if (!selected || Array.isArray(selected)) return;
    openFolderScanModal(selected);
  }, [openFolderScanModal]);

  const pickFiles = useCallback(async () => {
    const selected = await open({
      multiple: true,
      title: "メディアファイルを選択",
      filters: [
        {
          name: "メディア",
          extensions: [
            "mp4", "webm", "mkv", "avi", "mov",
            "mp3", "wav", "flac", "ogg", "aac", "m4a",
            "jpg", "jpeg", "png", "webp", "gif", "svg", "bmp",
          ],
        },
      ],
    });

    if (!selected) return;

    const paths = Array.isArray(selected) ? selected : [selected];
    const byParent = new Map<string, string[]>();
    for (const p of paths) {
      const parent = parentDirectory(p);
      if (!byParent.has(parent)) byParent.set(parent, []);
      byParent.get(parent)!.push(p);
    }

    for (const [parent, filePaths] of byParent) {
      const source = getOrCreateFilesSource(
        parent,
        sourceLabelFromPath(parent)
      );
      const items = filePaths.map((p) =>
        createMediaItem(p, source.id, pathToAssetUrl(p))
      );
      addMediaBatch(items, source);
    }

    usePlayerStore.getState().setScreen("home");
  }, [addMediaBatch, getOrCreateFilesSource]);

  const handleDropPaths = useCallback(
    async (paths: string[]) => {
      for (const p of paths) {
        const ext = getExtension(p);
        if (!ext) {
          openFolderScanModal(p.replace(/\/$/, ""));
        } else {
          const parent = parentDirectory(p);
          const source = getOrCreateFilesSource(
            parent,
            sourceLabelFromPath(parent)
          );
          addMediaBatch(
            [createMediaItem(p, source.id, pathToAssetUrl(p))],
            source
          );
        }
      }

      if (usePlayerStore.getState().playlist.length > 0) {
        usePlayerStore.getState().setScreen("home");
      }
    },
    [addMediaBatch, getOrCreateFilesSource, openFolderScanModal]
  );

  const registerDragDrop = useCallback(() => {
    const webview = getCurrentWebview();
    return webview.onDragDropEvent((event) => {
      if (event.payload.type === "drop") {
        void handleDropPaths(event.payload.paths);
      }
    });
  }, [handleDropPaths]);

  return {
    loadFolder: pickFolder,
    pickFiles,
    handleDropPaths,
    registerDragDrop,
    openFolderScanModal,
  };
}