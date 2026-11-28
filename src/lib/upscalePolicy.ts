import type {
  UpscaleSettings,
  UpscaleSkipReason,
} from "@/types/upscale";

export type UpscalePlan =
  | { apply: true; outW: number; outH: number; sourceW: number; sourceH: number }
  | { apply: false; reason: UpscaleSkipReason; sourceW: number; sourceH: number };

function clampOutputToCaps(
  w: number,
  h: number,
  cfg: UpscaleSettings
): { w: number; h: number } {
  let outW = w;
  let outH = h;

  if (cfg.outputMaxWidth > 0 && outW > cfg.outputMaxWidth) {
    const f = cfg.outputMaxWidth / outW;
    outW = Math.round(outW * f);
    outH = Math.round(outH * f);
  }
  if (cfg.outputMaxHeight > 0 && outH > cfg.outputMaxHeight) {
    const f = cfg.outputMaxHeight / outH;
    outW = Math.round(outW * f);
    outH = Math.round(outH * f);
  }

  if (cfg.maxOutputPixels > 0 && outW * outH > cfg.maxOutputPixels) {
    const f = Math.sqrt(cfg.maxOutputPixels / (outW * outH));
    outW = Math.max(1, Math.round(outW * f));
    outH = Math.max(1, Math.round(outH * f));
  }

  return { w: outW, h: outH };
}

export function resolveUpscalePlan(
  sourceW: number,
  sourceH: number,
  cfg: UpscaleSettings
): UpscalePlan {
  const source = { sourceW, sourceH };

  if (!sourceW || !sourceH) {
    return { apply: false, reason: "invalid_size", ...source };
  }

  if (cfg.sourceMaxWidth > 0 && sourceW > cfg.sourceMaxWidth) {
    return { apply: false, reason: "too_large", ...source };
  }
  if (cfg.sourceMaxHeight > 0 && sourceH > cfg.sourceMaxHeight) {
    return { apply: false, reason: "too_large", ...source };
  }
  if (cfg.maxSourcePixels > 0 && sourceW * sourceH > cfg.maxSourcePixels) {
    return { apply: false, reason: "too_large", ...source };
  }
  if (cfg.sourceMinWidth > 0 && sourceW < cfg.sourceMinWidth) {
    return { apply: false, reason: "too_small", ...source };
  }
  if (cfg.sourceMinHeight > 0 && sourceH < cfg.sourceMinHeight) {
    return { apply: false, reason: "too_small", ...source };
  }

  let outW: number;
  let outH: number;

  if (cfg.outputMode === "targetBounds") {
    const tw = cfg.outputMaxWidth > 0 ? cfg.outputMaxWidth : sourceW;
    const th = cfg.outputMaxHeight > 0 ? cfg.outputMaxHeight : sourceH;
    const factor = Math.min(tw / sourceW, th / sourceH);
    if (factor <= 1) {
      return { apply: false, reason: "no_upscale_needed", ...source };
    }
    outW = Math.round(sourceW * factor);
    outH = Math.round(sourceH * factor);
  } else {
    const factor = cfg.scale;
    if (factor <= 1) {
      return { apply: false, reason: "no_upscale_needed", ...source };
    }
    outW = Math.round(sourceW * factor);
    outH = Math.round(sourceH * factor);
    const capped = clampOutputToCaps(outW, outH, cfg);
    outW = capped.w;
    outH = capped.h;
  }

  const cappedFinal = clampOutputToCaps(outW, outH, cfg);
  outW = cappedFinal.w;
  outH = cappedFinal.h;

  if (outW <= sourceW && outH <= sourceH) {
    return { apply: false, reason: "no_upscale_needed", ...source };
  }

  if (outW === sourceW && outH === sourceH) {
    return { apply: false, reason: "output_capped", ...source };
  }

  const procCap =
    cfg.maxProcessingPixels > 0
      ? cfg.maxProcessingPixels
      : cfg.maxOutputPixels;
  if (procCap > 0 && outW * outH > procCap) {
    return { apply: false, reason: "processing_limit", ...source };
  }

  return { apply: true, outW, outH, ...source };
}

export function upscaleSkipMessage(
  reason: UpscaleSkipReason,
  sourceW: number,
  sourceH: number
): string {
  switch (reason) {
    case "too_large":
      return `元解像度が大きいため未適用（${sourceW}×${sourceH}）`;
    case "too_small":
      return `元解像度が小さすぎるため未適用（${sourceW}×${sourceH}）`;
    case "no_upscale_needed":
      return `すでに目標解像度以上（${sourceW}×${sourceH}）`;
    case "output_capped":
      return `出力上限により拡大できません`;
    case "invalid_size":
      return `解像度を取得できません`;
    case "processing_limit":
      return `処理上限（ピクセル数）のため未適用（元 ${sourceW}×${sourceH}）`;
    default:
      return "超解像の条件を満たしません";
  }
}

export function upscaleAppliedLabel(
  sourceW: number,
  sourceH: number,
  outW: number,
  outH: number
): string {
  return `超解像 ${sourceW}×${sourceH} → ${outW}×${outH}`;
}