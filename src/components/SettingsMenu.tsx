import { useState, type ReactNode } from "react";
import {
  BookOpen,
  ExternalLink,
  Film,
  Github,
  Image as ImageIcon,
  Monitor,
  Music,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { usePlayerStore } from "@/stores/playerStore";
import {
  filterLabel,
  isAllKinds,
  toggleFilterKind,
} from "@/lib/mediaFilter";
import { open } from "@tauri-apps/plugin-dialog";
import {
  GALLERY_ASPECT_PRESETS,
  normalizeAspectPair,
} from "@/lib/galleryAspect";
import { APP_VERSION } from "@/lib/settings";
import {
  COLOR_PRESET_OPTIONS,
  FONT_EN_OPTIONS,
  FONT_JA_OPTIONS,
} from "@/lib/appearance";
import {
  IMAGE_ZOOM_MAX_SETTING_MAX,
  IMAGE_ZOOM_MAX_SETTING_MIN,
} from "@/lib/imageZoom";
import type { FontPresetId } from "@/types/appearance";
import type { SettingsTab } from "@/types/settings";
import type { AppSettings } from "@/types/settings";
import type { UpscaleSettings } from "@/types/upscale";

const TABS: { id: SettingsTab; label: string; icon: typeof BookOpen }[] = [
  { id: "about", label: "概要", icon: BookOpen },
  { id: "display", label: "表示", icon: Monitor },
  { id: "playback", label: "再生", icon: SlidersHorizontal },
  { id: "library", label: "ライブラリ", icon: Sparkles },
];

export function SettingsMenu() {
  const open = usePlayerStore((s) => s.showSettingsMenu);
  const setOpen = usePlayerStore((s) => s.setShowSettingsMenu);
  const [tab, setTab] = useState<SettingsTab>("about");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            aria-label="設定を閉じる"
            onClick={() => setOpen(false)}
          />
          <motion.aside
            className="relative h-full w-full max-w-lg glass-panel border-l border-black/10 dark:border-white/10 flex flex-col shadow-2xl"
            initial={{ x: 420 }}
            animate={{ x: 0 }}
            exit={{ x: 420 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <header className="flex items-center justify-between px-5 py-4 border-b border-black/5 dark:border-white/5 shrink-0">
              <h2 className="text-lg font-semibold">設定</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="flex flex-1 min-h-0">
              <nav className="w-28 sm:w-36 shrink-0 border-r border-black/5 dark:border-white/5 p-2 space-y-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors ${
                      tab === t.id
                        ? "bg-lumina-500/15 text-lumina-600 dark:text-lumina-400 font-medium"
                        : "hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                  >
                    <t.icon className="w-4 h-4 shrink-0" />
                    {t.label}
                  </button>
                ))}
              </nav>

              <div className="flex-1 overflow-y-auto p-5">
                {tab === "about" && <AboutPanel />}
                {tab === "display" && <DisplayPanel />}
                {tab === "playback" && <PlaybackPanel />}
                {tab === "library" && <LibraryPanel />}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AboutPanel() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <img
          src="/app-icon.png"
          alt=""
          width={48}
          height={48}
          className="w-12 h-12 rounded-2xl shadow-md"
          draggable={false}
        />
        <div>
          <h3 className="text-xl font-semibold">Lumina Player</h3>
          <p className="text-xs text-[rgb(var(--text-secondary))]">
            バージョン {APP_VERSION}
          </p>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-[rgb(var(--text-secondary))]">
        Windows 向けのデザイン重視メディアプレーヤーです。動画・音楽・画像をローカルで快適に再生し、ライブラリの整理や簡易編集にも対応しています。
      </p>

      <SettingBlock title="主な機能">
        <ul className="text-sm space-y-1.5 text-[rgb(var(--text-secondary))] list-disc pl-5">
          <li>動画・音楽・画像の再生（シーク、速度変更、音量）</li>
          <li>フォルダ単位のライブラリとフォルダ別ギャラリー</li>
          <li>読み込み種類の指定（動画 / 音楽 / 画像）</li>
          <li>ダーク / ライトテーマ、グラス風コントロールバー</li>
          <li>画像ズーム・回転・スライドショー、簡易トリム</li>
          <li>設定で解像度フィルタ・出力解像度を指定できる超解像（実験的）</li>
          <li>
            インストール版：エクスプローラーからの「開く」・既定のアプリ（動画・音楽・画像）
          </li>
        </ul>
      </SettingBlock>

      <SettingBlock title="作者">
        <p className="text-sm leading-relaxed">
          <span className="text-[rgb(var(--text-secondary))]">作成者</span>{" "}
          <span className="font-medium">HirotonTV</span>
          <span className="text-[rgb(var(--text-secondary))]"> (@hiroton_ex)</span>
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <AuthorLink
            href="https://x.com/hiroton_ex"
            label="X @hiroton_ex"
            icon={<ExternalLink className="w-3.5 h-3.5 opacity-70" />}
          />
          <AuthorLink
            href="https://github.com/hiroton-ex"
            label="GitHub hiroton-ex"
            icon={<Github className="w-3.5 h-3.5 opacity-70" />}
          />
        </div>
      </SettingBlock>

      <SettingBlock title="技術構成">
        <p className="text-xs text-[rgb(var(--text-secondary))] leading-relaxed">
          Tauri v2 · React · TypeScript · Tailwind CSS · Lucide Icons
          <br />
          メディアは端末内のみで処理され、外部へ送信されません。
        </p>
      </SettingBlock>
    </div>
  );
}

async function openExternalUrl(url: string): Promise<void> {
  try {
    const { open } = await import("@tauri-apps/plugin-shell");
    await open(url);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function AuthorLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-lumina-500 hover:bg-lumina-500/10 transition-colors"
      onClick={() => void openExternalUrl(href)}
    >
      {icon}
      {label}
    </button>
  );
}

function DisplayPanel() {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const patch = usePlayerStore((s) => s.patchAppSettings);
  const applyDefaultViewSettings = usePlayerStore(
    (s) => s.applyDefaultViewSettings
  );

  return (
    <div className="space-y-5">
      <SettingBlock title="テーマ">
        <Segmented
          value={appSettings.theme}
          options={[
            { value: "dark", label: "ダーク" },
            { value: "light", label: "ライト" },
          ]}
          onChange={(v) => patch({ theme: v as AppSettings["theme"] })}
        />
      </SettingBlock>

      <SettingBlock title="フォント（日本語）">
        <select
          className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-secondary))] px-3 py-2 text-sm"
          value={appSettings.typography.fontJa}
          onChange={(e) =>
            patch({
              typography: {
                ...appSettings.typography,
                fontJa: e.target.value as FontPresetId,
              },
            })
          }
        >
          {FONT_JA_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {appSettings.typography.fontJa === "custom" && (
          <input
            type="text"
            className="mt-2 w-full rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-secondary))] px-3 py-2 text-sm"
            placeholder='例: "BIZ UDPGothic", "Meiryo"'
            value={appSettings.typography.fontJaCustom}
            onChange={(e) =>
              patch({
                typography: {
                  ...appSettings.typography,
                  fontJaCustom: e.target.value,
                },
              })
            }
          />
        )}
      </SettingBlock>

      <SettingBlock title="フォント（英語・欧文）">
        <select
          className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-secondary))] px-3 py-2 text-sm"
          value={appSettings.typography.fontEn}
          onChange={(e) =>
            patch({
              typography: {
                ...appSettings.typography,
                fontEn: e.target.value as FontPresetId,
              },
            })
          }
        >
          {FONT_EN_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {appSettings.typography.fontEn === "custom" && (
          <input
            type="text"
            className="mt-2 w-full rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-secondary))] px-3 py-2 text-sm"
            placeholder='例: Inter, "Segoe UI"'
            value={appSettings.typography.fontEnCustom}
            onChange={(e) =>
              patch({
                typography: {
                  ...appSettings.typography,
                  fontEnCustom: e.target.value,
                },
              })
            }
          />
        )}
        <p className="text-xs text-[rgb(var(--text-secondary))] mt-2">
          欧文は先に、日本語は後ろのフォントにフォールバックして適用されます。
        </p>
      </SettingBlock>

      <SettingBlock title="文字サイズ">
        <Segmented
          value={appSettings.typography.fontSize}
          options={[
            { value: "small", label: "小" },
            { value: "medium", label: "標準" },
            { value: "large", label: "大" },
          ]}
          onChange={(v) =>
            patch({
              typography: {
                ...appSettings.typography,
                fontSize: v as AppSettings["typography"]["fontSize"],
              },
            })
          }
        />
      </SettingBlock>

      <SettingBlock title="太字">
        <Segmented
          value={appSettings.typography.fontWeight}
          options={[
            { value: "normal", label: "標準" },
            { value: "bold", label: "太字" },
          ]}
          onChange={(v) =>
            patch({
              typography: {
                ...appSettings.typography,
                fontWeight: v as AppSettings["typography"]["fontWeight"],
              },
            })
          }
        />
      </SettingBlock>

      <SettingBlock title="アクセント配色">
        <Segmented
          value={appSettings.colors.preset}
          options={COLOR_PRESET_OPTIONS.map((o) => ({
            value: o.id,
            label: o.label,
          }))}
          onChange={(v) =>
            patch({
              colors: {
                ...appSettings.colors,
                preset: v as AppSettings["colors"]["preset"],
              },
            })
          }
        />
        {appSettings.colors.preset === "custom" && (
          <label className="flex items-center gap-3 mt-3 text-sm">
            <input
              type="color"
              value={appSettings.colors.accentHex}
              onChange={(e) =>
                patch({
                  colors: {
                    ...appSettings.colors,
                    accentHex: e.target.value,
                  },
                })
              }
              className="w-10 h-10 rounded-lg cursor-pointer border border-black/10 dark:border-white/10"
            />
            <input
              type="text"
              value={appSettings.colors.accentHex}
              onChange={(e) =>
                patch({
                  colors: {
                    ...appSettings.colors,
                    accentHex: e.target.value,
                  },
                })
              }
              className="flex-1 rounded-xl border border-black/10 dark:border-white/10 bg-[rgb(var(--bg-secondary))] px-3 py-2 text-sm font-mono"
              spellCheck={false}
            />
          </label>
        )}
        <p className="text-xs text-[rgb(var(--text-secondary))] mt-2">
          ボタン・強調色・チェックボックスのアクセントに反映されます。
        </p>
      </SettingBlock>

      <SettingBlock title="デフォルトのライブラリ表示">
        <Segmented
          value={appSettings.defaultLibraryGroupMode}
          options={[
            { value: "all", label: "すべて" },
            { value: "bySource", label: "フォルダ別" },
          ]}
          onChange={(v) =>
            patch({
              defaultLibraryGroupMode: v as AppSettings["defaultLibraryGroupMode"],
            })
          }
        />
      </SettingBlock>

      <SettingBlock title="ギャラリー">
        <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
          <span>ファイル名などの詳細を表示</span>
          <input
            type="checkbox"
            checked={appSettings.showGalleryDetails}
            onChange={(e) =>
              patch({ showGalleryDetails: e.target.checked })
            }
            className="accent-lumina-500 w-4 h-4"
          />
        </label>
      </SettingBlock>

      <SettingBlock title="ギャラリー・サムネイルのアスペクト比">
        <Segmented
          value={appSettings.galleryThumbAspectMode}
          options={[
            { value: "fixed", label: "固定" },
            { value: "perFile", label: "ファイルに従う" },
          ]}
          onChange={(v) =>
            patch({
              galleryThumbAspectMode: v as AppSettings["galleryThumbAspectMode"],
            })
          }
        />
        {appSettings.galleryThumbAspectMode === "fixed" && (
          <>
            <p className="text-xs text-[rgb(var(--text-secondary))] mt-3 mb-2">
              プリセットまたは幅・高さを指定（幅:高さ）
            </p>
            <GalleryAspectPresetChips
              currentW={appSettings.galleryThumbAspectW}
              currentH={appSettings.galleryThumbAspectH}
              onPick={(w, h) => {
                const p = normalizeAspectPair(w, h);
                patch({
                  galleryThumbAspectW: p.w,
                  galleryThumbAspectH: p.h,
                });
              }}
            />
            <GalleryAspectInputs
              w={appSettings.galleryThumbAspectW}
              h={appSettings.galleryThumbAspectH}
              onChange={(w, h) => {
                const p = normalizeAspectPair(w, h);
                patch({
                  galleryThumbAspectW: p.w,
                  galleryThumbAspectH: p.h,
                });
              }}
            />
          </>
        )}
        {appSettings.galleryThumbAspectMode === "perFile" && (
          <p className="text-xs text-[rgb(var(--text-secondary))] mt-3 leading-relaxed">
            画像・動画はメタデータの比率で枠を変えます。読み込み前は
            {appSettings.galleryThumbAspectW}:{appSettings.galleryThumbAspectH}{" "}
            を仮表示に使います。
          </p>
        )}
      </SettingBlock>

      <SettingBlock title="デフォルトのレイアウト">
        <Segmented
          value={appSettings.defaultHomeViewMode}
          options={[
            { value: "grid", label: "グリッド" },
            { value: "list", label: "リスト" },
          ]}
          onChange={(v) =>
            patch({
              defaultHomeViewMode: v as AppSettings["defaultHomeViewMode"],
            })
          }
        />
      </SettingBlock>

      <button
        type="button"
        className="w-full btn-primary text-sm py-2"
        onClick={applyDefaultViewSettings}
      >
        現在の表示にデフォルトを適用
      </button>

      <UpscaleSettingsBlock />
    </div>
  );
}

function UpscaleSettingsBlock() {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const patch = usePlayerStore((s) => s.patchAppSettings);
  const u = appSettings.upscale;

  const patchUpscale = (partial: Partial<UpscaleSettings>) => {
    patch({ upscale: { ...u, ...partial } });
  };

  return (
    <SettingBlock title="超解像">
      <p className="text-xs text-[rgb(var(--text-secondary))] mb-3 leading-relaxed">
        再生中にコントロールバーの超解像を ON にしたとき、元ファイルの解像度で適用可否を判定し、指定した出力解像度へ拡大します（Canvas 補間・実験的）。
      </p>

      <p className="text-xs font-medium mb-2">適用する元解像度（フィルタ）</p>
      <p className="text-[10px] text-[rgb(var(--text-secondary))] mb-2">
        幅・高さが上限を超えるファイルは対象外。0 は制限なし。
      </p>
      <div className="grid grid-cols-2 gap-2 mb-2">
        <ResolutionField
          label="最大幅 (px)"
          value={u.sourceMaxWidth}
          onChange={(v) => patchUpscale({ sourceMaxWidth: v })}
        />
        <ResolutionField
          label="最大高さ (px)"
          value={u.sourceMaxHeight}
          onChange={(v) => patchUpscale({ sourceMaxHeight: v })}
        />
        <ResolutionField
          label="最小幅 (px)"
          value={u.sourceMinWidth}
          onChange={(v) => patchUpscale({ sourceMinWidth: v })}
        />
        <ResolutionField
          label="最小高さ (px)"
          value={u.sourceMinHeight}
          onChange={(v) => patchUpscale({ sourceMinHeight: v })}
        />
      </div>
      <PresetChips
        items={[
          { label: "FHD以下のみ", w: 1920, h: 1080 },
          { label: "HD以下のみ", w: 1280, h: 720 },
          { label: "上限なし", w: 0, h: 0 },
        ]}
        onPick={(w, h) =>
          patchUpscale({ sourceMaxWidth: w, sourceMaxHeight: h })
        }
      />

      <p className="text-xs font-medium mt-4 mb-2">出力解像度</p>
      <Segmented
        value={u.outputMode}
        options={[
          { value: "scale", label: "倍率" },
          { value: "targetBounds", label: "目標枠内" },
        ]}
        onChange={(v) =>
          patchUpscale({ outputMode: v as UpscaleSettings["outputMode"] })
        }
      />

      {u.outputMode === "scale" ? (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span>拡大倍率</span>
            <span className="tabular-nums text-lumina-500">{u.scale}×</span>
          </div>
          <input
            type="range"
            min={1.25}
            max={4}
            step={0.25}
            value={u.scale}
            onChange={(e) => patchUpscale({ scale: Number(e.target.value) })}
            className="w-full accent-lumina-500"
          />
        </div>
      ) : (
        <p className="text-[10px] text-[rgb(var(--text-secondary))] mt-2">
          元画像のアスペクト比を保ち、下記の枠に収まるまで拡大します（すでに枠内なら適用しません）。
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 mt-3">
        <ResolutionField
          label="出力最大幅 (px)"
          value={u.outputMaxWidth}
          onChange={(v) => patchUpscale({ outputMaxWidth: v })}
        />
        <ResolutionField
          label="出力最大高さ (px)"
          value={u.outputMaxHeight}
          onChange={(v) => patchUpscale({ outputMaxHeight: v })}
        />
      </div>
      <PresetChips
        items={[
          { label: "1080p枠", w: 1920, h: 1080 },
          { label: "1440p枠", w: 2560, h: 1440 },
          { label: "4K枠", w: 3840, h: 2160 },
        ]}
        onPick={(w, h) =>
          patchUpscale({ outputMaxWidth: w, outputMaxHeight: h })
        }
      />

      <p className="text-[10px] text-[rgb(var(--text-secondary))] mt-3">
        安全上限: 出力ピクセル数 {u.maxOutputPixels.toLocaleString()} まで
        （処理上限{" "}
        {(u.maxProcessingPixels > 0
          ? u.maxProcessingPixels
          : u.maxOutputPixels
        ).toLocaleString()}
        ）
      </p>

      <label className="flex items-center justify-between gap-3 mt-4 text-xs">
        <span>超解像後のノイズ除去</span>
        <input
          type="checkbox"
          className="accent-lumina-500"
          checked={u.denoiseEnabled}
          onChange={(e) => patchUpscale({ denoiseEnabled: e.target.checked })}
        />
      </label>
      {u.denoiseEnabled && (
        <div className="mt-2">
          <div className="flex items-center justify-between text-xs mb-1">
            <span>ノイズ除去の強さ</span>
            <span className="tabular-nums text-lumina-500">
              {u.denoiseStrength}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={u.denoiseStrength}
            onChange={(e) =>
              patchUpscale({ denoiseStrength: Number(e.target.value) })
            }
            className="w-full accent-lumina-500"
          />
        </div>
      )}
    </SettingBlock>
  );
}

function ResolutionField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="text-xs flex flex-col gap-1">
      <span className="text-[rgb(var(--text-secondary))]">{label}</span>
      <input
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(e) =>
          onChange(Math.max(0, Math.round(Number(e.target.value) || 0)))
        }
        className="px-2 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-transparent text-sm tabular-nums"
      />
    </label>
  );
}

function PresetChips({
  items,
  onPick,
}: {
  items: { label: string; w: number; h: number }[];
  onPick: (w: number, h: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {items.map((p) => (
        <button
          key={p.label}
          type="button"
          className="text-[10px] px-2 py-1 rounded-lg border border-black/10 dark:border-white/10 hover:bg-lumina-500/10"
          onClick={() => onPick(p.w, p.h)}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

function GalleryAspectPresetChips({
  currentW,
  currentH,
  onPick,
}: {
  currentW: number;
  currentH: number;
  onPick: (w: number, h: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {GALLERY_ASPECT_PRESETS.map((p) => {
        const active = p.w === currentW && p.h === currentH;
        return (
          <button
            key={p.label}
            type="button"
            className={`text-[10px] px-2 py-1 rounded-lg border transition-colors ${
              active
                ? "border-lumina-500/60 bg-lumina-500/15 text-lumina-500"
                : "border-black/10 dark:border-white/10 hover:bg-lumina-500/10"
            }`}
            onClick={() => onPick(p.w, p.h)}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

function GalleryAspectInputs({
  w,
  h,
  onChange,
}: {
  w: number;
  h: number;
  onChange: (w: number, h: number) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 mt-3">
      <ResolutionField
        label="幅"
        value={w}
        onChange={(v) => onChange(v, h)}
      />
      <span className="pb-2 text-[rgb(var(--text-secondary))]">:</span>
      <ResolutionField
        label="高さ"
        value={h}
        onChange={(v) => onChange(w, v)}
      />
    </div>
  );
}

function PlaybackPanel() {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const patch = usePlayerStore((s) => s.patchAppSettings);

  return (
    <div className="space-y-5">
      <SettingBlock title="デフォルト音量">
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={appSettings.defaultVolume}
            onChange={(e) =>
              patch({ defaultVolume: Number(e.target.value) })
            }
            className="flex-1 accent-lumina-500"
          />
          <span className="text-xs tabular-nums w-10 text-right">
            {Math.round(appSettings.defaultVolume * 100)}%
          </span>
        </div>
      </SettingBlock>

      <SettingBlock title="スライドショー間隔（秒）">
        <select
          className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-transparent px-3 py-2 text-sm"
          value={appSettings.slideshowIntervalSec}
          onChange={(e) =>
            patch({ slideshowIntervalSec: Number(e.target.value) })
          }
        >
          {[3, 5, 8, 10, 15, 20].map((s) => (
            <option key={s} value={s}>
              {s} 秒
            </option>
          ))}
        </select>
      </SettingBlock>

      <SettingBlock title="画像の最大ズーム倍率">
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={IMAGE_ZOOM_MAX_SETTING_MIN}
            max={IMAGE_ZOOM_MAX_SETTING_MAX}
            step={0.5}
            value={appSettings.imageMaxZoom}
            onChange={(e) =>
              patch({ imageMaxZoom: Number(e.target.value) })
            }
            className="flex-1 accent-lumina-500"
          />
          <span className="text-xs tabular-nums w-12 text-right text-lumina-500">
            {appSettings.imageMaxZoom}×
          </span>
        </div>
        <p className="text-xs text-[rgb(var(--text-secondary))] mt-2">
          ホイール・コントロールバーの拡大操作の上限です（
          {IMAGE_ZOOM_MAX_SETTING_MIN}×〜{IMAGE_ZOOM_MAX_SETTING_MAX}×）。
        </p>
      </SettingBlock>

      <SettingBlock title="コントロールバー（動画・音楽）">
        <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
          <span>動画とコントロールバーを重ねない（下に余白）</span>
          <input
            type="checkbox"
            checked={appSettings.videoClearOfControlBar}
            onChange={(e) =>
              patch({ videoClearOfControlBar: e.target.checked })
            }
            className="accent-lumina-500 w-4 h-4"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm cursor-pointer mt-3">
          <span>操作がないときバーを自動的に隠す</span>
          <input
            type="checkbox"
            checked={appSettings.controlBarAutoHide}
            onChange={(e) =>
              patch({ controlBarAutoHide: e.target.checked })
            }
            className="accent-lumina-500 w-4 h-4"
          />
        </label>
        {appSettings.controlBarAutoHide && (
          <label className="flex flex-col gap-1 mt-3 text-sm">
            <span className="text-[rgb(var(--text-secondary))] text-xs">
              自動非表示までの時間（秒）
            </span>
            <select
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-transparent px-3 py-2 text-sm"
              value={appSettings.controlBarAutoHideDelaySec}
              onChange={(e) =>
                patch({ controlBarAutoHideDelaySec: Number(e.target.value) })
              }
            >
              {[2, 3, 4, 5, 8, 10, 15].map((s) => (
                <option key={s} value={s}>
                  {s} 秒
                </option>
              ))}
            </select>
          </label>
        )}
      </SettingBlock>

      <SettingBlock title="動画スナップショット">
        <p className="text-xs text-[rgb(var(--text-secondary))] mb-2 leading-relaxed">
          保存先フォルダを指定すると、スナップショットは毎回そのフォルダへ自動保存されます。未指定のときは保存ダイアログが開きます。
        </p>
        <p
          className="text-xs font-mono truncate mb-2 text-[rgb(var(--text-secondary))]"
          title={appSettings.snapshotOutputFolder}
        >
          {appSettings.snapshotOutputFolder || "（未設定）"}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="flex-1 text-sm py-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-lumina-500/10"
            onClick={() => {
              void (async () => {
                const dir = await open({
                  directory: true,
                  multiple: false,
                  title: "スナップショットの保存フォルダ",
                });
                if (typeof dir === "string") {
                  patch({ snapshotOutputFolder: dir });
                }
              })();
            }}
          >
            フォルダを選択
          </button>
          {appSettings.snapshotOutputFolder && (
            <button
              type="button"
              className="px-3 text-sm rounded-xl border border-black/10 dark:border-white/10"
              onClick={() => patch({ snapshotOutputFolder: "" })}
            >
              クリア
            </button>
          )}
        </div>
      </SettingBlock>

      <SettingBlock title="シーク（巻き戻し・早送り）">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[rgb(var(--text-secondary))] text-xs">
            コントロールバーの早送り／巻き戻し秒数
          </span>
          <select
            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-transparent px-3 py-2 text-sm"
            value={appSettings.seekSkipSeconds}
            onChange={(e) =>
              patch({ seekSkipSeconds: Number(e.target.value) })
            }
          >
            {[5, 10, 15, 30, 60, 90].map((s) => (
              <option key={s} value={s}>
                {s} 秒
              </option>
            ))}
          </select>
        </label>
      </SettingBlock>

      <SettingBlock title="再生画面">
        <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
          <span>再生時にプレイリストパネルを表示</span>
          <input
            type="checkbox"
            checked={appSettings.showPlaylistPanelOnStart}
            onChange={(e) =>
              patch({ showPlaylistPanelOnStart: e.target.checked })
            }
            className="accent-lumina-500 w-4 h-4"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm cursor-pointer mt-3">
          <span>デフォルトでリピート再生を ON</span>
          <input
            type="checkbox"
            checked={appSettings.defaultRepeat}
            onChange={(e) => patch({ defaultRepeat: e.target.checked })}
            className="accent-lumina-500 w-4 h-4"
          />
        </label>
      </SettingBlock>

      <SettingBlock title="再生中の背景グラデーション（音楽）">
        <p className="text-xs text-[rgb(var(--text-secondary))] mb-3">
          音楽再生中に、背景がゆっくり色変化します（3色）。動画では表示しません。
        </p>
        <div className="grid grid-cols-3 gap-3">
          {([0, 1, 2] as const).map((i) => (
            <label key={i} className="flex flex-col gap-1 text-xs">
              <span className="text-[rgb(var(--text-secondary))]">
                色 {i + 1}
              </span>
              <input
                type="color"
                value={appSettings.playbackGradientColors[i]}
                onChange={(e) => {
                  const next = [...appSettings.playbackGradientColors] as [
                    string,
                    string,
                    string,
                  ];
                  next[i] = e.target.value;
                  patch({ playbackGradientColors: next });
                }}
                className="w-full h-10 rounded-lg border border-black/10 dark:border-white/10 cursor-pointer bg-transparent"
              />
            </label>
          ))}
        </div>
        <MotionGradientPreview colors={appSettings.playbackGradientColors} />
      </SettingBlock>
    </div>
  );
}

function MotionGradientPreview({
  colors,
}: {
  colors: [string, string, string];
}) {
  const [a, b, c] = colors;
  return (
    <div
      className="mt-3 h-14 rounded-xl playback-ambient-active border border-black/5 dark:border-white/10"
      style={{
        background: `linear-gradient(-45deg, ${a}, ${b}, ${c}, ${a})`,
        backgroundSize: "400% 400%",
      }}
    />
  );
}

function LibraryPanel() {
  const appSettings = usePlayerStore((s) => s.appSettings);
  const patch = usePlayerStore((s) => s.patchAppSettings);
  const filter = appSettings.defaultFolderFilter;

  const setFilter = (next: AppSettings["defaultFolderFilter"]) => {
    patch({ defaultFolderFilter: next });
  };

  return (
    <div className="space-y-5">
      <SettingBlock title="ライブラリの保持">
        <p className="text-xs text-[rgb(var(--text-secondary))] leading-relaxed">
          追加したフォルダ・ファイル一覧は端末に保存され、次回起動時にフォルダを再スキャンして復元します。
        </p>
      </SettingBlock>

      <SettingBlock title="新規フォルダ読み込みのデフォルト種類">
        <p className="text-xs text-[rgb(var(--text-secondary))] mb-3">
          フォルダを初めて読み込むとき、ダイアログに最初に表示される選択状態です。
        </p>
        <DefaultFilterList filter={filter} onChange={setFilter} />
        {!isAllKinds(filter) && (
          <p className="text-xs text-lumina-500 mt-2">
            現在: {filterLabel(filter)}
          </p>
        )}
      </SettingBlock>

      <SettingBlock title="対応フォーマット（参考）">
        <div className="text-xs text-[rgb(var(--text-secondary))] space-y-2">
          <p className="flex items-center gap-2">
            <Film className="w-3.5 h-3.5" /> MP4, WebM, MKV, AVI, MOV
          </p>
          <p className="flex items-center gap-2">
            <Music className="w-3.5 h-3.5" /> MP3, WAV, FLAC, OGG, AAC, M4A
          </p>
          <p className="flex items-center gap-2">
            <ImageIcon className="w-3.5 h-3.5" /> JPG, PNG, WebP, GIF, SVG, BMP
          </p>
        </div>
      </SettingBlock>
    </div>
  );
}

function DefaultFilterList({
  filter,
  onChange,
}: {
  filter: AppSettings["defaultFolderFilter"];
  onChange: (f: AppSettings["defaultFolderFilter"]) => void;
}) {
  return (
    <div className="space-y-2">
      {(
        [
          ["video", Film, "動画"],
          ["audio", Music, "音楽"],
          ["image", ImageIcon, "画像"],
        ] as const
      ).map(([key, Icon, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(toggleFilterKind(filter, key))}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${
            filter[key]
              ? "border-lumina-500/40 bg-lumina-500/10"
              : "border-black/10 dark:border-white/10 opacity-60"
          }`}
        >
          <Icon className="w-4 h-4 text-lumina-500" />
          {label}
        </button>
      ))}
    </div>
  );
}

function SettingBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h4 className="text-sm font-semibold mb-2">{title}</h4>
      {children}
    </section>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex p-1 rounded-xl bg-black/5 dark:bg-white/5 gap-1">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            value === opt.value
              ? "bg-[rgb(var(--bg-secondary))] shadow-sm text-lumina-600 dark:text-lumina-400"
              : "text-[rgb(var(--text-secondary))]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}