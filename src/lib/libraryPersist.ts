import { isTauri } from "@tauri-apps/api/core";
import { appDataDir, join } from "@tauri-apps/api/path";
import { exists, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import type { MediaItem, MediaSource } from "@/types/media";
import { mediaIdFromPath } from "@/lib/mediaId";

export const LIBRARY_STORAGE_KEY = "lumina-library-v2";
const LIBRARY_FILE = "lumina-library.json";

let libraryFilePathPromise: Promise<string | null> | null = null;

async function getLibraryFilePath(): Promise<string | null> {
  if (!isTauri()) return null;
  if (!libraryFilePathPromise) {
    libraryFilePathPromise = appDataDir()
      .then((dir) => join(dir, LIBRARY_FILE))
      .catch(() => null);
  }
  return libraryFilePathPromise;
}

export type PersistedPlaylistEntry = {
  path: string;
  name: string;
  extension: string;
  kind: MediaItem["kind"];
  sourceId: string;
};

export interface PersistedLibrary {
  sources: MediaSource[];
  fileEntries: PersistedPlaylistEntry[];
  playlistSnapshot: PersistedPlaylistEntry[];
  savedAt?: number;
}

export function serializeLibrary(
  sources: MediaSource[],
  playlist: MediaItem[]
): PersistedLibrary {
  const folderSourceIds = new Set(
    sources.filter((s) => s.kind === "folder").map((s) => s.id)
  );

  const snapshot: PersistedPlaylistEntry[] = playlist.map((i) => ({
    path: i.path,
    name: i.name,
    extension: i.extension,
    kind: i.kind,
    sourceId: i.sourceId,
  }));

  const fileEntries = playlist
    .filter((i) => !folderSourceIds.has(i.sourceId))
    .map((i) => ({
      path: i.path,
      name: i.name,
      extension: i.extension,
      kind: i.kind,
      sourceId: i.sourceId,
    }));

  return {
    sources,
    fileEntries,
    playlistSnapshot: snapshot,
    savedAt: Date.now(),
  };
}

function libraryScore(lib: PersistedLibrary): number {
  const sources = lib.sources?.length ?? 0;
  const items =
    lib.playlistSnapshot?.length ?? lib.fileEntries?.length ?? 0;
  return sources * 1_000_000 + items;
}

function mergeSources(
  a: MediaSource[],
  b: MediaSource[]
): MediaSource[] {
  const byId = new Map<string, MediaSource>();
  for (const s of [...a, ...b]) {
    byId.set(s.id, s);
  }
  return [...byId.values()];
}

function mergePlaylistEntries(
  primary: PersistedPlaylistEntry[],
  secondary: PersistedPlaylistEntry[]
): PersistedPlaylistEntry[] {
  const seen = new Set<string>();
  const out: PersistedPlaylistEntry[] = [];
  for (const e of [...primary, ...secondary]) {
    const key = e.path.replace(/\\/g, "/").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

function mergeLibraries(
  a: PersistedLibrary,
  b: PersistedLibrary
): PersistedLibrary {
  const primary = libraryScore(a) >= libraryScore(b) ? a : b;
  const secondary = primary === a ? b : a;
  const sources = mergeSources(a.sources, b.sources);
  const playlistSnapshot = mergePlaylistEntries(
    primary.playlistSnapshot,
    secondary.playlistSnapshot
  );
  const fileEntries = mergePlaylistEntries(
    primary.fileEntries.length > 0 ? primary.fileEntries : a.fileEntries,
    secondary.fileEntries
  );
  return {
    sources,
    fileEntries,
    playlistSnapshot,
    savedAt: Math.max(a.savedAt ?? 0, b.savedAt ?? 0, Date.now()),
  };
}

function parsePersisted(raw: string): PersistedLibrary | null {
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedLibrary>;
    const sources = Array.isArray(parsed.sources) ? parsed.sources : [];
    const fileEntries = Array.isArray(parsed.fileEntries)
      ? parsed.fileEntries
      : [];
    let playlistSnapshot = Array.isArray(parsed.playlistSnapshot)
      ? parsed.playlistSnapshot
      : [];

    if (playlistSnapshot.length === 0 && fileEntries.length > 0) {
      playlistSnapshot = fileEntries;
    }

    return {
      sources,
      fileEntries,
      playlistSnapshot,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function loadPersistedLibrary(): PersistedLibrary | null {
  const v2 = localStorage.getItem(LIBRARY_STORAGE_KEY);
  if (v2) {
    const parsed = parsePersisted(v2);
    if (parsed) return parsed;
  }

  const v1 = localStorage.getItem("lumina-library-v1");
  if (v1) {
    const parsed = parsePersisted(v1);
    if (parsed) return parsed;
  }

  return null;
}

async function readPersistedFromAppFile(): Promise<PersistedLibrary | null> {
  try {
    const path = await getLibraryFilePath();
    if (!path || !(await exists(path))) return null;
    const raw = await readTextFile(path);
    return parsePersisted(raw);
  } catch {
    return null;
  }
}

/** ファイルと localStorage を統合して復元 */
export async function loadPersistedLibraryAsync(): Promise<PersistedLibrary | null> {
  const fromFile = await readPersistedFromAppFile();
  const fromLocal = loadPersistedLibrary();

  if (!fromFile && !fromLocal) return null;
  if (!fromFile) return fromLocal;
  if (!fromLocal) return fromFile;

  const merged = mergeLibraries(fromFile, fromLocal);
  if (libraryScore(merged) > libraryScore(fromFile)) {
    await savePersistedLibraryAsync(merged);
  } else if (libraryScore(merged) > libraryScore(fromLocal)) {
    savePersistedLibrary(merged);
  }
  return merged;
}

function withSavedAt(data: PersistedLibrary): PersistedLibrary {
  return { ...data, savedAt: data.savedAt ?? Date.now() };
}

export function savePersistedLibrary(data: PersistedLibrary): void {
  const payload = withSavedAt(data);
  const json = JSON.stringify(payload);
  try {
    localStorage.setItem(LIBRARY_STORAGE_KEY, json);
  } catch {
  }

  void writeLibraryFile(json);
}

async function writeLibraryFile(json: string): Promise<void> {
  if (!isTauri()) return;
  try {
    const path = await getLibraryFilePath();
    if (!path) return;
    await writeTextFile(path, json);
  } catch {
  }
}

/** 終了時・フォルダ読み込み後など、ファイル書き込み完了を待つ */
export async function savePersistedLibraryAsync(
  data: PersistedLibrary
): Promise<void> {
  const payload = withSavedAt(data);
  const json = JSON.stringify(payload);
  try {
    localStorage.setItem(LIBRARY_STORAGE_KEY, json);
  } catch {
  }
  await writeLibraryFile(json);
}

export function snapshotToMediaItems(
  entries: PersistedPlaylistEntry[] | undefined
): MediaItem[] {
  if (!entries?.length) return [];
  return entries.map((e) => ({
    id: mediaIdFromPath(e.path),
    path: e.path,
    name: e.name,
    extension: e.extension,
    kind: e.kind,
    sourceId: e.sourceId,
  }));
}

export function fileEntriesToItems(
  entries: PersistedPlaylistEntry[] | undefined
): MediaItem[] {
  return snapshotToMediaItems(entries);
}