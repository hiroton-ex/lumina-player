import { cueAtTime } from "@/lib/subtitles";
import type { SubtitleCue } from "@/lib/subtitles";

interface Props {
  cues: SubtitleCue[];
  currentTime: number;
  className?: string;
}

export function SubtitleOverlay({ cues, currentTime, className = "" }: Props) {
  const cue = cueAtTime(cues, currentTime);
  if (!cue) return null;

  return (
    <div
      className={`pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 max-w-[min(92%,720px)] text-center ${className}`}
    >
      <span className="inline-block px-3 py-1.5 rounded-lg text-sm leading-snug bg-black/75 text-white shadow-lg">
        {cue.text}
      </span>
    </div>
  );
}