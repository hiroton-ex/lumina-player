import type {
  ColorPresetId,
  ColorSettings,
  FontPresetId,
  FontSizePreset,
  TypographySettings,
} from "@/types/appearance";
import type { ThemeMode } from "@/types/media";

const FONT_JA: Record<FontPresetId, string> = {
  system:
    '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif',
  "noto-sans-jp": '"Noto Sans JP", "Hiragino Sans", "Meiryo", sans-serif',
  "yu-gothic": '"Yu Gothic UI", "Yu Gothic", "Meiryo", sans-serif',
  meiryo: '"Meiryo", "Yu Gothic UI", sans-serif',
  mincho: '"Yu Mincho", "Hiragino Mincho ProN", "MS PMincho", serif',
  segoe: '"Segoe UI", sans-serif',
  inter: 'Inter, "Segoe UI", sans-serif',
  georgia: "Georgia, serif",
  custom: "sans-serif",
};

const FONT_EN: Record<FontPresetId, string> = {
  system: '"Segoe UI", system-ui, -apple-system, sans-serif',
  segoe: '"Segoe UI", system-ui, sans-serif',
  inter: 'Inter, "Segoe UI", system-ui, sans-serif',
  georgia: 'Georgia, "Times New Roman", serif',
  "noto-sans-jp": '"Segoe UI", system-ui, sans-serif',
  "yu-gothic": '"Segoe UI", system-ui, sans-serif',
  meiryo: '"Segoe UI", system-ui, sans-serif',
  mincho: 'Georgia, "Times New Roman", serif',
  custom: "sans-serif",
};

const FONT_SIZE_PX: Record<FontSizePreset, string> = {
  small: "14px",
  medium: "16px",
  large: "18px",
};

const ACCENT_PRESETS: Record<Exclude<ColorPresetId, "custom">, string> = {
  default: "#6474f5",
  violet: "#8b5cf6",
  emerald: "#10b981",
  rose: "#f43f5e",
  cyan: "#06b6d4",
  amber: "#f59e0b",
};

export const FONT_JA_OPTIONS: { id: FontPresetId; label: string }[] = [
  { id: "system", label: "システム標準" },
  { id: "noto-sans-jp", label: "Noto Sans JP" },
  { id: "yu-gothic", label: "游ゴシック / Yu Gothic" },
  { id: "meiryo", label: "メイリオ" },
  { id: "mincho", label: "明朝体" },
  { id: "custom", label: "カスタム" },
];

export const FONT_EN_OPTIONS: { id: FontPresetId; label: string }[] = [
  { id: "system", label: "システム標準" },
  { id: "segoe", label: "Segoe UI" },
  { id: "inter", label: "Inter" },
  { id: "georgia", label: "Georgia（セリフ）" },
  { id: "custom", label: "カスタム" },
];

export const COLOR_PRESET_OPTIONS: {
  id: ColorPresetId;
  label: string;
}[] = [
  { id: "default", label: "Lumina（既定）" },
  { id: "violet", label: "バイオレット" },
  { id: "emerald", label: "エメラルド" },
  { id: "rose", label: "ローズ" },
  { id: "cyan", label: "シアン" },
  { id: "amber", label: "アンバー" },
  { id: "custom", label: "カスタム" },
];

function resolveFontFamily(
  preset: FontPresetId,
  custom: string,
  map: Record<FontPresetId, string>
): string {
  if (preset === "custom" && custom.trim()) {
    const parts = custom
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.includes(" ") && !s.startsWith('"') ? `"${s}"` : s));
    return parts.length > 0 ? parts.join(", ") : map.system;
  }
  return map[preset] ?? map.system;
}

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const raw = hex.replace("#", "").trim();
  const n =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(n)) return null;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return [r, g, b];
}

function mixRgb(
  [r, g, b]: [number, number, number],
  factor: number,
  toward: "light" | "dark"
): string {
  const t = toward === "light" ? 255 : 0;
  const mix = (c: number) => Math.round(c + (t - c) * factor);
  return `${mix(r)} ${mix(g)} ${mix(b)}`;
}

function resolveAccentHex(colors: ColorSettings): string {
  if (colors.preset === "custom") {
    return colors.accentHex || ACCENT_PRESETS.default;
  }
  return ACCENT_PRESETS[colors.preset] ?? ACCENT_PRESETS.default;
}

function applyAccentScale(root: HTMLElement, hex: string): void {
  const rgb = hexToRgbTuple(hex);
  if (!rgb) return;
  const [r, g, b] = rgb;
  root.style.setProperty("--accent", `${r} ${g} ${b}`);
  root.style.setProperty("--accent-400", mixRgb(rgb, 0.25, "light"));
  root.style.setProperty("--accent-500", `${r} ${g} ${b}`);
  root.style.setProperty("--accent-600", mixRgb(rgb, 0.15, "dark"));
  root.style.setProperty("--accent-700", mixRgb(rgb, 0.3, "dark"));
}

export function applyTypography(
  root: HTMLElement,
  typography: TypographySettings
): void {
  const ja = resolveFontFamily(typography.fontJa, typography.fontJaCustom, FONT_JA);
  const en = resolveFontFamily(typography.fontEn, typography.fontEnCustom, FONT_EN);

  root.style.setProperty("--font-family-ja", ja);
  root.style.setProperty("--font-family-en", en);
  root.style.setProperty(
    "--font-family-app",
    `${en}, ${ja}, system-ui, sans-serif`
  );
  root.style.setProperty("--root-font-size", FONT_SIZE_PX[typography.fontSize]);

  const bold = typography.fontWeight === "bold";
  root.dataset.fontWeight = typography.fontWeight;
  root.style.setProperty("--font-weight-body", bold ? "500" : "400");
  root.style.setProperty("--font-weight-strong", bold ? "700" : "600");
  root.style.setProperty("--font-weight-heading", bold ? "700" : "600");
}

export function applyColors(root: HTMLElement, colors: ColorSettings): void {
  const hex = resolveAccentHex(colors);
  applyAccentScale(root, hex);
}

export function applyAppearance(
  theme: ThemeMode,
  typography: TypographySettings,
  colors: ColorSettings
): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  applyTypography(root, typography);
  applyColors(root, colors);
}