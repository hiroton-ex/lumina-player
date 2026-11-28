import { usePlayerStore } from "@/stores/playerStore";

interface Props {
  active: boolean;
  className?: string;
}

export function PlaybackAmbient({ active, className = "" }: Props) {
  const colors = usePlayerStore((s) => s.appSettings.playbackGradientColors);
  const [a, b, c] = colors;

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
      aria-hidden
    >
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          active ? "opacity-100 playback-ambient-active" : "opacity-35"
        }`}
        style={{
          background: `linear-gradient(-45deg, ${a}, ${b}, ${c}, ${a})`,
          backgroundSize: "400% 400%",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.08), transparent 55%)",
        }}
      />
    </div>
  );
}