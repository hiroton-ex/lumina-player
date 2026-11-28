import { memo, useMemo } from "react";
import { motion } from "framer-motion";

const BARS = 48;

interface Props {
  isPlaying: boolean;
}

/** インデックスから決定的な「ランダム」振幅（再レンダーごとに値が変わらない） */
function barAmplitude(i: number): number {
  return ((i * 17 + 11) % 40);
}

export const WaveformVisualizer = memo(function WaveformVisualizer({
  isPlaying,
}: Props) {
  const heights = useMemo(
    () =>
      Array.from({ length: BARS }, (_, i) =>
        isPlaying
          ? `${20 + Math.sin(i * 0.4) * 30 + barAmplitude(i)}%`
          : `${12 + Math.sin(i * 0.5) * 8}%`
      ),
    [isPlaying]
  );

  return (
    <div className="flex items-end justify-center gap-[3px] h-32 w-full max-w-md mx-auto">
      {heights.map((height, i) => (
        <motion.div
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-lumina-600 to-lumina-400"
          animate={{ height }}
          transition={{
            duration: 0.5 + (i % 5) * 0.1,
            repeat: Infinity,
            repeatType: "reverse",
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
});