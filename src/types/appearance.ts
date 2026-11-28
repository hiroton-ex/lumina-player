export type FontSizePreset = "small" | "medium" | "large";
export type FontWeightPreset = "normal" | "bold";

export type FontPresetId =
  | "system"
  | "noto-sans-jp"
  | "yu-gothic"
  | "meiryo"
  | "mincho"
  | "segoe"
  | "inter"
  | "georgia"
  | "custom";

export type ColorPresetId =
  | "default"
  | "violet"
  | "emerald"
  | "rose"
  | "cyan"
  | "amber"
  | "custom";

export interface TypographySettings {
  fontJa: FontPresetId;
  fontJaCustom: string;
  fontEn: FontPresetId;
  fontEnCustom: string;
  fontSize: FontSizePreset;
  fontWeight: FontWeightPreset;
}

export interface ColorSettings {
  preset: ColorPresetId;
  /** preset が custom のとき、または細かい調整用 */
  accentHex: string;
}

export function defaultTypographySettings(): TypographySettings {
  return {
    fontJa: "system",
    fontJaCustom: "",
    fontEn: "system",
    fontEnCustom: "",
    fontSize: "medium",
    fontWeight: "normal",
  };
}

export function defaultColorSettings(): ColorSettings {
  return {
    preset: "default",
    accentHex: "#6474f5",
  };
}