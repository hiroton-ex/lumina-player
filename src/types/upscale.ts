/** 超解像の出力の決め方 */
export type UpscaleOutputMode = "scale" | "targetBounds";

export interface UpscaleSettings {
  /** ソース幅がこれを超える場合は適用しない（0 = 制限なし） */
  sourceMaxWidth: number;
  /** ソース高さがこれを超える場合は適用しない */
  sourceMaxHeight: number;
  /** ソース幅がこれ未満の場合は適用しない（極小画像の除外） */
  sourceMinWidth: number;
  sourceMinHeight: number;
  outputMode: UpscaleOutputMode;
  /** `scale` モード時の倍率 */
  scale: number;
  /** 出力の最大幅（0 = 制限なし） */
  outputMaxWidth: number;
  outputMaxHeight: number;
  /** 出力ピクセル数の上限（安全弁） */
  maxOutputPixels: number;
  /** 処理時の出力ピクセル上限（Canvas 確保前・0 = maxOutputPixels と同値扱い） */
  maxProcessingPixels: number;
  /** 元画像のピクセル数上限（デコード負荷の安全弁・0 = 制限なし） */
  maxSourcePixels: number;
  /** 超解像後にノイズ除去をかける */
  denoiseEnabled: boolean;
  /** ノイズ除去の強さ 1〜10 */
  denoiseStrength: number;
}

export type UpscaleSkipReason =
  | "too_large"
  | "too_small"
  | "no_upscale_needed"
  | "output_capped"
  | "invalid_size"
  | "processing_limit";

export function defaultUpscaleSettings(): UpscaleSettings {
  return {
    sourceMaxWidth: 1920,
    sourceMaxHeight: 1080,
    sourceMinWidth: 32,
    sourceMinHeight: 32,
    outputMode: "scale",
    scale: 2,
    outputMaxWidth: 3840,
    outputMaxHeight: 2160,
    maxOutputPixels: 3840 * 2160,
    maxProcessingPixels: 3840 * 2160,
    maxSourcePixels: 3840 * 2160,
    denoiseEnabled: true,
    denoiseStrength: 4,
  };
}