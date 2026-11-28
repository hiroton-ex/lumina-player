import type { MediaItem, MediaSource } from "@/types/media";

export function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase();
}

export function searchTokens(query: string): string[] {
  const q = normalizeSearchQuery(query);
  if (!q) return [];
  return q.split(/\s+/).filter(Boolean);
}

function haystackForItem(
  item: MediaItem,
  extra?: { sourceLabel?: string; folderPath?: string }
): string {
  return [
    item.name,
    item.extension,
    item.path,
    extra?.sourceLabel ?? "",
    extra?.folderPath ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesLibrarySearch(
  item: MediaItem,
  query: string,
  extra?: { sourceLabel?: string; folderPath?: string }
): boolean {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return true;
  const hay = haystackForItem(item, extra);
  return tokens.every((t) => hay.includes(t));
}

export function matchesSourceSearch(
  source: MediaSource,
  query: string
): boolean {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return true;
  const hay = [source.label, source.rootPath].join(" ").toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

export function filterPlaylistEntries(
  entries: { item: MediaItem; index: number }[],
  query: string,
  sourceLabel?: string,
  folderPath?: string
): { item: MediaItem; index: number }[] {
  return entries.filter((e) =>
    matchesLibrarySearch(e.item, query, {
      sourceLabel,
      folderPath,
    })
  );
}