import { exists, readTextFile } from "@tauri-apps/plugin-fs";

export const SUBTITLE_EXTENSIONS = ["vtt", "srt", "ass"] as const;

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

const videoExtPattern = /\.[^.\\/]+$/;

export function subtitleCandidatesForVideo(videoPath: string): string[] {
  const base = videoPath.replace(videoExtPattern, "");
  return SUBTITLE_EXTENSIONS.map((ext) => `${base}.${ext}`);
}

export async function findSubtitleForVideo(
  videoPath: string
): Promise<string | null> {
  for (const candidate of subtitleCandidatesForVideo(videoPath)) {
    try {
      if (await exists(candidate)) return candidate;
    } catch {
      /* FS unavailable */
    }
  }
  return null;
}

export async function loadSubtitleCues(
  path: string
): Promise<SubtitleCue[]> {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const text = await readTextFile(path);
  if (ext === "vtt") return parseVtt(text);
  if (ext === "srt") return parseSrt(text);
  if (ext === "ass") return parseAss(text);
  return parseSrt(text);
}

function parseTimeToSec(raw: string): number {
  const t = raw.trim().replace(",", ".");
  const parts = t.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return Number(t) || 0;
}

export function parseSrt(content: string): SubtitleCue[] {
  const blocks = content.trim().split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim());
    const timeLine = lines.find((l) => l.includes("-->"));
    if (!timeLine) continue;
    const [a, b] = timeLine.split("-->").map((s) => s.trim());
    const textLines = lines.slice(lines.indexOf(timeLine) + 1);
    const text = textLines.join("\n").replace(/<[^>]+>/g, "");
    if (!text) continue;
    cues.push({
      start: parseTimeToSec(a),
      end: parseTimeToSec(b),
      text,
    });
  }
  return cues;
}

export function parseVtt(content: string): SubtitleCue[] {
  const body = content.replace(/^\uFEFF?WEBVTT[^\n]*\n/i, "");
  return parseSrt(body.replace(/\./g, ","));
}

/** ASS は簡易対応（Dialogue 行のみ） */
export function parseAss(content: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  for (const line of content.split("\n")) {
    if (!line.startsWith("Dialogue:")) continue;
    const parts = line.slice("Dialogue:".length).split(",");
    if (parts.length < 10) continue;
    const start = parseAssTime(parts[1].trim());
    const end = parseAssTime(parts[2].trim());
    const text = parts
      .slice(9)
      .join(",")
      .replace(/\{[^}]*\}/g, "")
      .replace(/\\N/g, "\n");
    cues.push({ start, end, text });
  }
  return cues;
}

function parseAssTime(t: string): number {
  const [h, m, rest] = t.split(":");
  return Number(h) * 3600 + Number(m) * 60 + Number(rest);
}

export function cueAtTime(
  cues: SubtitleCue[],
  time: number
): SubtitleCue | null {
  return (
    cues.find((c) => time >= c.start && time < c.end) ?? null
  );
}