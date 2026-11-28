import { DEFAULT_MEDIA_KIND_FILTER } from "@/lib/mediaFilter";
import { mediaIdFromPath } from "@/lib/mediaId";
import { MediaItem, MediaKind, MediaKindFilter, MediaSource } from "@/types/media";

export function parentDirectory(filePath: string): string {
  const norm = filePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/");
  return idx >= 0 ? norm.slice(0, idx) : filePath;
}

export function sourceLabelFromPath(rootPath: string): string {
  const norm = rootPath.replace(/\\/g, "/");
  const parts = norm.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? rootPath;
}

export function normalizeFolderPath(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/$/, "").toLowerCase();
}

/** パスが指定フォルダ配下（自身を含む）か */
export function isPathUnderScanRoot(filePath: string, scanRoot: string): boolean {
  const p = normalizeFolderPath(filePath);
  const root = normalizeFolderPath(scanRoot);
  return p === root || p.startsWith(`${root}/`);
}

/**
 * ディレクトリからスキャンルートまでの全階層（両端含む）。
 * 中間フォルダにファイルがなくてもナビ用ソースを作れるようにする。
 */
export function enumerateDirsToScanRoot(
  dirPath: string,
  scanRoot: string
): string[] {
  const root = scanRoot.replace(/\\/g, "/").replace(/\/$/, "");
  const rootKey = normalizeFolderPath(root);
  const chain: string[] = [];
  let current = dirPath.replace(/\\/g, "/").replace(/\/$/, "");

  for (let guard = 0; guard < 256; guard++) {
    const key = normalizeFolderPath(current);
    if (key !== rootKey && !key.startsWith(`${rootKey}/`)) break;
    chain.push(current);
    if (key === rootKey) break;
    const parent = parentDirectory(current);
    if (parent === current) break;
    current = parent.replace(/\\/g, "/").replace(/\/$/, "");
  }

  return chain;
}

function folderSourceId(rootPath: string): string {
  return `fld_${mediaIdFromPath(normalizeFolderPath(rootPath)).slice(2)}`;
}

export function createMediaSource(
  rootPath: string,
  kind: MediaSource["kind"],
  filter?: MediaKindFilter
): MediaSource {
  return {
    id: kind === "folder" ? folderSourceId(rootPath) : crypto.randomUUID(),
    rootPath,
    label: sourceLabelFromPath(rootPath),
    kind,
    filter: kind === "folder" ? (filter ?? { ...DEFAULT_MEDIA_KIND_FILTER }) : undefined,
  };
}

export interface GroupedLibrarySection {
  source: MediaSource;
  entries: { item: MediaItem; index: number }[];
}

/** プレイリストを読み込み元ごとにグループ化（登録順） */
export function groupPlaylistBySource(
  playlist: MediaItem[],
  sources: MediaSource[]
): GroupedLibrarySection[] {
  const sections = sources
    .map((source) => ({
      source,
      entries: playlist
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.sourceId === source.id),
    }))
    .filter(
      (s) => s.source.kind === "folder" || s.entries.length > 0
    );

  const knownIds = new Set(sources.map((s) => s.id));
  const orphan = playlist
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !knownIds.has(item.sourceId));

  if (orphan.length > 0) {
    sections.push({
      source: {
        id: "__orphan__",
        rootPath: "",
        label: "その他",
        kind: "files",
      },
      entries: orphan,
    });
  }

  return sections;
}

export function findParentFolderSource(
  source: MediaSource,
  sources: MediaSource[]
): MediaSource | undefined {
  if (source.kind !== "folder" || !source.rootPath) return undefined;
  const parentPath = normalizeFolderPath(parentDirectory(source.rootPath));
  return sources.find(
    (s) =>
      s.kind === "folder" &&
      normalizeFolderPath(s.rootPath) === parentPath
  );
}

/** 直下の子フォルダ（読み込み元） */
export function childFolderSources(
  parentRootPath: string,
  sources: MediaSource[]
): MediaSource[] {
  const parentNorm = normalizeFolderPath(parentRootPath);
  return sources
    .filter(
      (s) =>
        s.kind === "folder" &&
        normalizeFolderPath(parentDirectory(s.rootPath)) === parentNorm
    )
    .sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: "base" })
    );
}

/** ルート階層（読み込みライブラリ内に親フォルダがないもの）のみ */
export function filterTopLevelSections(
  sections: GroupedLibrarySection[],
  allSources: MediaSource[]
): GroupedLibrarySection[] {
  const folderSources =
    allSources.length > 0
      ? allSources.filter((s) => s.kind === "folder")
      : sections.filter((s) => s.source.kind === "folder").map((s) => s.source);
  return sections.filter((s) => {
    if (s.source.kind !== "folder") return true;
    const parent = findParentFolderSource(s.source, folderSources);
    return parent === undefined;
  });
}

export function buildSectionForSource(
  source: MediaSource,
  playlist: MediaItem[]
): GroupedLibrarySection {
  return {
    source,
    entries: playlist
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.sourceId === source.id),
  };
}

/** フォルダ自身と配下サブフォルダ内の全メディア */
export function itemsInFolderTree(
  source: MediaSource,
  sources: MediaSource[],
  playlist: MediaItem[]
): MediaItem[] {
  const direct = playlist.filter((i) => i.sourceId === source.id);
  const children = childFolderSources(source.rootPath, sources);
  return [
    ...direct,
    ...children.flatMap((c) => itemsInFolderTree(c, sources, playlist)),
  ];
}

export function countInFolderTree(
  source: MediaSource,
  sources: MediaSource[],
  playlist: MediaItem[]
): number {
  return itemsInFolderTree(source, sources, playlist).length;
}

/** 一覧内で最多のメディア種別（同数なら 動画 > 画像 > 音楽） */
export function dominantMediaKind(items: MediaItem[]): MediaKind {
  const counts: Record<MediaKind, number> = {
    video: 0,
    audio: 0,
    image: 0,
    unknown: 0,
  };
  for (const item of items) counts[item.kind] += 1;

  const order: MediaKind[] = ["video", "image", "audio", "unknown"];
  return order.reduce(
    (best, k) => (counts[k] > counts[best] ? k : best),
    order[0]
  );
}

/** フォルダカード用：画像 → 動画 → 先頭の順でカバーを選ぶ */
export function pickCoverItem(items: MediaItem[]): MediaItem | null {
  if (items.length === 0) return null;
  return (
    items.find((i) => i.kind === "image") ??
    items.find((i) => i.kind === "video") ??
    items[0]
  );
}

export function dedupeMediaItems(
  existing: MediaItem[],
  incoming: MediaItem[]
): MediaItem[] {
  const seen = new Set(existing.map((i) => i.path.toLowerCase()));
  return incoming.filter((i) => {
    const key = i.path.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}