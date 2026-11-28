import { useState } from "react";
import { Film, Image as ImageIcon, Music, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { usePlayerStore } from "@/stores/playerStore";
import { useFolderScan } from "@/hooks/useFolderScan";
import {
  filterLabel,
  isAllKinds,
  toggleFilterKind,
} from "@/lib/mediaFilter";
import { sourceLabelFromPath } from "@/lib/library";
import type { MediaKindFilter } from "@/types/media";

export function FolderFilterDialog() {
  const modal = usePlayerStore((s) => s.folderScanModal);
  const closeFolderScanModal = usePlayerStore((s) => s.closeFolderScanModal);
  const setFolderScanFilter = usePlayerStore((s) => s.setFolderScanFilter);
  const setScreen = usePlayerStore((s) => s.setScreen);
  const { scanAndApply } = useFolderScan();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onConfirm = async () => {
    if (!modal) return;
    setError(null);
    setLoading(true);
    try {
      await scanAndApply(modal.folderPath, modal.filter);
      setScreen("home");
      closeFolderScanModal();
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {modal && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            aria-label="閉じる"
            onClick={() => closeFolderScanModal()}
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-labelledby="folder-filter-title"
            className="relative w-full max-w-md glass-control-bar p-6"
            initial={{ scale: 0.95, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 id="folder-filter-title" className="text-lg font-semibold">
                  読み込むファイルの種類
                </h3>
                <p
                  className="text-xs text-[rgb(var(--text-secondary))] mt-1 truncate"
                  title={modal.folderPath}
                >
                  {sourceLabelFromPath(modal.folderPath)}
                </p>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => closeFolderScanModal()}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <FilterOptions
              filter={modal.filter}
              onChange={setFolderScanFilter}
            />

            {!isAllKinds(modal.filter) && (
              <p className="text-xs text-lumina-500 mt-3">
                対象: {filterLabel(modal.filter)}
              </p>
            )}

            {error && <p className="text-xs text-red-500 mt-2">{error}</p>}

            <div className="flex gap-2 mt-6">
              <button
                type="button"
                className="flex-1 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10"
                onClick={() => closeFolderScanModal()}
              >
                キャンセル
              </button>
              <button
                type="button"
                className="flex-1 btn-primary"
                disabled={loading}
                onClick={() => void onConfirm()}
              >
                {loading ? "スキャン中…" : "読み込む"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function FilterOptions({
  filter,
  onChange,
}: {
  filter: MediaKindFilter;
  onChange: (f: MediaKindFilter) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <FilterToggle
        active={filter.video}
        icon={Film}
        label="動画"
        hint="MP4, WebM, MKV など"
        onClick={() => onChange(toggleFilterKind(filter, "video"))}
      />
      <FilterToggle
        active={filter.audio}
        icon={Music}
        label="音楽"
        hint="MP3, WAV, FLAC など"
        onClick={() => onChange(toggleFilterKind(filter, "audio"))}
      />
      <FilterToggle
        active={filter.image}
        icon={ImageIcon}
        label="画像"
        hint="JPG, PNG, WebP など"
        onClick={() => onChange(toggleFilterKind(filter, "image"))}
      />
    </div>
  );
}

function FilterToggle({
  active,
  icon: Icon,
  label,
  hint,
  onClick,
}: {
  active: boolean;
  icon: typeof Film;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
        active
          ? "border-lumina-500/50 bg-lumina-500/10"
          : "border-black/10 dark:border-white/10 opacity-60"
      }`}
    >
      <Icon className="w-5 h-5 text-lumina-500 shrink-0" />
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[10px] text-[rgb(var(--text-secondary))]">{hint}</p>
      </div>
    </button>
  );
}