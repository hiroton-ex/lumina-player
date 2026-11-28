import { MediaKindFilter } from "@/types/media";

export const DEFAULT_MEDIA_KIND_FILTER: MediaKindFilter = {
  video: true,
  audio: true,
  image: true,
};

export function filterToKindList(filter: MediaKindFilter): string[] {
  const kinds: string[] = [];
  if (filter.video) kinds.push("video");
  if (filter.audio) kinds.push("audio");
  if (filter.image) kinds.push("image");
  return kinds;
}

export function isAllKinds(filter: MediaKindFilter): boolean {
  return filter.video && filter.audio && filter.image;
}

export function filterLabel(filter: MediaKindFilter): string {
  const parts: string[] = [];
  if (filter.video) parts.push("動画");
  if (filter.audio) parts.push("音楽");
  if (filter.image) parts.push("画像");
  return parts.length ? parts.join(" · ") : "なし";
}

export function toggleFilterKind(
  filter: MediaKindFilter,
  key: keyof MediaKindFilter
): MediaKindFilter {
  const next = { ...filter, [key]: !filter[key] };
  if (!next.video && !next.audio && !next.image) {
    return filter;
  }
  return next;
}