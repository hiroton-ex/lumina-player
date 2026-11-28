import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  classifyKind,
  createMediaItem,
  getExtension,
  pathToAssetUrl,
} from "@/lib/media";
import { parentDirectory, sourceLabelFromPath } from "@/lib/library";
import { ensureLibraryRestored } from "@/lib/initLibrary";
import { mediaIdFromPath } from "@/lib/mediaId";
import { normalizePathKey } from "@/lib/pathNorm";
import { usePlayerStore } from "@/stores/playerStore";

function playlistIndexForPath(
  playlist: { id: string; path: string }[],
  filePath: string
): number {
  const id = mediaIdFromPath(filePath);
  const byId = playlist.findIndex((i) => i.id === id);
  if (byId >= 0) return byId;
  const key = normalizePathKey(filePath);
  return playlist.findIndex((i) => normalizePathKey(i.path) === key);
}

/** エクスプローラー／関連付け起動で渡されたパスを開く */
export async function openPathsFromShell(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  await ensureLibraryRestored();

  const store = usePlayerStore.getState();
  const mediaPaths: string[] = [];

  for (const raw of paths) {
    const p = raw.trim();
    if (!p) continue;
    const ext = getExtension(p);
    if (!ext) {
      store.openFolderScanModal(p.replace(/\/$/, ""));
      continue;
    }
    if (classifyKind(ext) === "unknown") continue;
    mediaPaths.push(p);
  }

  const byParent = new Map<string, string[]>();
  for (const p of mediaPaths) {
    const parent = parentDirectory(p);
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(p);
  }

  for (const [parent, filePaths] of byParent) {
    const source = store.getOrCreateFilesSource(
      parent,
      sourceLabelFromPath(parent)
    );
    const items = filePaths.map((fp) =>
      createMediaItem(fp, source.id, pathToAssetUrl(fp))
    );
    store.addMediaBatch(items, source);
  }

  const playTarget =
    mediaPaths.find((p) => normalizePathKey(p) === normalizePathKey(paths[0])) ??
    mediaPaths[0];
  if (playTarget) {
    const newIdx = playlistIndexForPath(
      usePlayerStore.getState().playlist,
      playTarget
    );
    if (newIdx >= 0) {
      usePlayerStore.getState().playItem(newIdx);
    }
  } else if (mediaPaths.length === 0 && paths.length > 0) {
    usePlayerStore.getState().setScreen("home");
  }

  try {
    const win = getCurrentWindow();
    await win.unminimize();
    await win.show();
    await win.setFocus();
  } catch {
    /* ブラウザプレビュー等 */
  }
}