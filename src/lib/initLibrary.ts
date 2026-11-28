import { usePlayerStore } from "@/stores/playerStore";
import { resyncFolderQuiet } from "@/lib/folderScanApi";
import {
  loadPersistedLibraryAsync,
  snapshotToMediaItems,
} from "@/lib/libraryPersist";
import { DEFAULT_MEDIA_KIND_FILTER } from "@/lib/mediaFilter";
import { pathToAssetUrl } from "@/lib/media";
import { dedupePlaylistByPath } from "@/lib/playlist";

let restoreStarted = false;
let restoreDone = false;

function withUrls(
  items: ReturnType<typeof snapshotToMediaItems>
) {
  return items.map((item) => ({
    ...item,
    url: pathToAssetUrl(item.path),
  }));
}

/** アプリ全体で一度だけライブラリを復元 */
export async function ensureLibraryRestored(): Promise<void> {
  if (restoreDone) return;
  if (restoreStarted) {
    while (!restoreDone) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return;
  }
  restoreStarted = true;

  try {
    const data = await loadPersistedLibraryAsync();
    if (!data || data.sources.length === 0) {
      restoreDone = true;
      return;
    }

    const snapshotItems = dedupePlaylistByPath(
      withUrls(
        snapshotToMediaItems(
          data.playlistSnapshot.length > 0
            ? data.playlistSnapshot
            : [...data.fileEntries]
        )
      )
    );

    usePlayerStore.setState({
      sources: data.sources,
      playlist: snapshotItems,
      screen: "home",
      currentIndex: -1,
      showPlaylistPanel: false,
      libraryHydrated: true,
      player: {
        ...usePlayerStore.getState().player,
        isPlaying: false,
      },
    });

    const folderSources = data.sources.filter((s) => s.kind === "folder");
    for (const src of folderSources) {
      if (usePlayerStore.getState().folderScanModal) break;
      const filter = src.filter ?? { ...DEFAULT_MEDIA_KIND_FILTER };
      await resyncFolderQuiet(src.rootPath, filter);
    }

    await usePlayerStore.getState().flushPersistedLibraryAsync();
  } catch {
  } finally {
    restoreDone = true;
  }
}