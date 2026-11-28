import { invoke } from "@tauri-apps/api/core";
import { usePlayerStore } from "@/stores/playerStore";
import { enumerateDirsToScanRoot, parentDirectory } from "@/lib/library";
import { pathToAssetUrl } from "@/lib/media";
import { mediaIdFromPath } from "@/lib/mediaId";
import { filterToKindList } from "@/lib/mediaFilter";
import type { MediaItem, MediaKindFilter } from "@/types/media";

interface ScannedFile {
  path: string;
  name: string;
  extension: string;
  kind: string;
}

function toMediaItems(files: ScannedFile[], sourceId: string): MediaItem[] {
  return files.map((f) => ({
    id: mediaIdFromPath(f.path),
    path: f.path,
    name: f.name,
    extension: f.extension,
    kind: f.kind as MediaItem["kind"],
    sourceId,
    url: pathToAssetUrl(f.path),
  }));
}

export async function scanFolderFiles(
  folderPath: string,
  filter: MediaKindFilter
): Promise<ScannedFile[]> {
  const kinds = filterToKindList(filter);
  if (kinds.length === 0) return [];
  return invoke<ScannedFile[]>("scan_media_folder", {
    folderPath,
    kinds,
  });
}

export function applyScanResult(
  folderPath: string,
  filter: MediaKindFilter,
  files: ScannedFile[]
): string {
  const { applyFolderScanTree, getOrCreateFolderSource } =
    usePlayerStore.getState();

  const byParent = new Map<string, ScannedFile[]>();
  const ensuredDirs = new Set<string>();
  for (const file of files) {
    const parent = parentDirectory(file.path);
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(file);
    for (const dir of enumerateDirsToScanRoot(parent, folderPath)) {
      const key = dir.toLowerCase();
      if (ensuredDirs.has(key)) continue;
      ensuredDirs.add(key);
      getOrCreateFolderSource(dir, filter);
    }
  }

  const rootSource = getOrCreateFolderSource(folderPath, filter);
  const allItems: ReturnType<typeof toMediaItems> = [];
  const primarySourceId: string = rootSource.id;

  for (const [parent, group] of byParent) {
    const source = getOrCreateFolderSource(parent, filter);
    allItems.push(...toMediaItems(group, source.id));
  }

  applyFolderScanTree(folderPath, filter, allItems);
  return primarySourceId;
}

export async function scanAndApplyFolder(
  folderPath: string,
  filter: MediaKindFilter
): Promise<string> {
  const files = await scanFolderFiles(folderPath, filter);
  if (files.length === 0) {
    throw new Error("選択した種類に一致するファイルが見つかりませんでした");
  }
  return applyScanResult(folderPath, filter, files);
}

export async function resyncFolderQuiet(
  folderPath: string,
  filter: MediaKindFilter
): Promise<void> {
  if (usePlayerStore.getState().folderScanModal) return;
  try {
    const files = await scanFolderFiles(folderPath, filter);
    if (files.length === 0) return;
    applyScanResult(folderPath, filter, files);
  } catch {
  }
}