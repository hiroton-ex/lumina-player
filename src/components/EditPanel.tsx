import { Scissors, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePlayerStore } from "@/stores/playerStore";
import { formatTime } from "@/lib/media";

export function EditPanel() {
  const show = usePlayerStore((s) => s.showEditPanel);
  const setShow = usePlayerStore((s) => s.setShowEditPanel);
  const player = usePlayerStore((s) => s.player);
  const trimRange = usePlayerStore((s) => s.trimRange);
  const setTrimRange = usePlayerStore((s) => s.setTrimRange);
  const current = usePlayerStore((s) => s.currentItem());

  const isTimeBased =
    current?.kind === "video" || current?.kind === "audio";

  const applyTrim = () => {
    if (!player.duration) return;
    setTrimRange({
      start: trimRange?.start ?? 0,
      end: trimRange?.end ?? player.duration,
    });
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-40 glass-control-bar px-6 py-4 w-[min(480px,90vw)]"
        >
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium flex items-center gap-2">
              <Scissors className="w-4 h-4" />
              簡易編集
            </p>
            <button type="button" className="btn-icon" onClick={() => setShow(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>

          {isTimeBased ? (
            <MotionTrim
              duration={player.duration}
              trimRange={trimRange}
              currentTime={player.currentTime}
              onChange={setTrimRange}
              onApply={applyTrim}
            />
          ) : (
            <p className="text-sm text-[rgb(var(--text-secondary))]">
              画像の回転・ズームはコントロールバーから操作できます。トリミングは今後のアップデートで対応予定です。
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MotionTrim({
  duration,
  trimRange,
  currentTime,
  onChange,
  onApply,
}: {
  duration: number;
  trimRange: { start: number; end: number } | null;
  currentTime: number;
  onChange: (r: { start: number; end: number } | null) => void;
  onApply: () => void;
}) {
  const start = trimRange?.start ?? 0;
  const end = trimRange?.end ?? (duration || 0);

  return (
    <div className="space-y-3">
      <label className="text-xs text-[rgb(var(--text-secondary))]">
        開始: {formatTime(start)}
      </label>
      <input
        type="range"
        min={0}
        max={duration}
        step={0.1}
        value={start}
        className="w-full accent-lumina-500"
        onChange={(e) =>
          onChange({ start: Number(e.target.value), end: Math.max(end, Number(e.target.value)) })
        }
      />
      <label className="text-xs text-[rgb(var(--text-secondary))]">
        終了: {formatTime(end)}
      </label>
      <input
        type="range"
        min={0}
        max={duration}
        step={0.1}
        value={end}
        className="w-full accent-lumina-500"
        onChange={(e) =>
          onChange({ start: Math.min(start, Number(e.target.value)), end: Number(e.target.value) })
        }
      />
      <p className="text-xs text-[rgb(var(--text-secondary))]">
        現在位置: {formatTime(currentTime)}
      </p>
      <button type="button" className="btn-primary w-full" onClick={onApply}>
        トリム範囲を適用
      </button>
    </div>
  );
}