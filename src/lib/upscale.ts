import { invoke } from "@tauri-apps/api/core";
import {
  resolveUpscalePlan,
  upscaleAppliedLabel,
  upscaleSkipMessage,
} from "@/lib/upscalePolicy";
import { denoiseCanvas } from "@/lib/denoise";
import { imageBlobForProcessing } from "@/lib/fileUrl";
import type { UpscaleSettings } from "@/types/upscale";

let cachedGpuSupport: boolean | null = null;

const MAX_CANVAS_SIDE = 4096;

/** Detect GPU / upscale pipeline availability (extensible for ONNX/TensorRT hooks). */
export async function checkUpscaleSupport(): Promise<boolean> {
  if (cachedGpuSupport !== null) return cachedGpuSupport;

  try {
    const hasWebGL2 =
      typeof document !== "undefined" &&
      !!document.createElement("canvas").getContext("webgl2");
    const nativeOk = await invoke<boolean>("check_gpu_upscale_available");
    cachedGpuSupport = hasWebGL2 && nativeOk;
  } catch {
    cachedGpuSupport =
      typeof document !== "undefined" &&
      !!document.createElement("canvas").getContext("webgl2");
  }

  return cachedGpuSupport;
}

export function revokeUpscaledObjectUrl(url: string | null | undefined): void {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function clampCanvasSize(w: number, h: number): { w: number; h: number } {
  if (w <= MAX_CANVAS_SIDE && h <= MAX_CANVAS_SIDE) return { w, h };
  const f = Math.min(MAX_CANVAS_SIDE / w, MAX_CANVAS_SIDE / h, 1);
  return { w: Math.max(1, Math.round(w * f)), h: Math.max(1, Math.round(h * f)) };
}

async function drawBitmapScaled(
  bitmap: ImageBitmap,
  ctx: CanvasRenderingContext2D,
  outW: number,
  outH: number
): Promise<void> {
  ctx.drawImage(bitmap, 0, 0, outW, outH);
}

async function drawToCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  ctx: CanvasRenderingContext2D,
  outW: number,
  outH: number
): Promise<void> {
  if (typeof createImageBitmap === "function") {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(source);
      await drawBitmapScaled(bitmap, ctx, outW, outH);
      return;
    } finally {
      bitmap?.close();
    }
  }

  ctx.drawImage(source, 0, 0, outW, outH);
}

function canvasToObjectUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("画像のエンコードに失敗しました"));
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      "image/jpeg",
      0.88
    );
  });
}

async function upscaleBitmapToUrl(
  bitmap: ImageBitmap,
  outWidth: number,
  outHeight: number,
  settings?: Pick<UpscaleSettings, "denoiseEnabled" | "denoiseStrength">
): Promise<string> {
  const capped = clampCanvasSize(outWidth, outHeight);
  const outW = capped.w;
  const outH = capped.h;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D が使用できません");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  await drawBitmapScaled(bitmap, ctx, outW, outH);
  if (settings?.denoiseEnabled) {
    denoiseCanvas(canvas, settings.denoiseStrength);
  }
  return canvasToObjectUrl(canvas);
}

/** Blob 経由（Tauri asset でも Canvas 汚染しない） */
export async function upscaleImageFromBlob(
  blob: Blob,
  settings: UpscaleSettings
): Promise<UpscaleAttemptResult> {
  if (typeof createImageBitmap !== "function") {
    return { url: null, notice: "この環境では超解像を利用できません" };
  }

  const bitmap = await createImageBitmap(blob);
  try {
    const w = bitmap.width;
    const h = bitmap.height;
    const plan = resolveUpscalePlan(w, h, settings);
    if (!plan.apply) {
      return {
        url: null,
        notice: upscaleSkipMessage(plan.reason, w, h),
      };
    }

    const url = await upscaleBitmapToUrl(bitmap, plan.outW, plan.outH, {
      denoiseEnabled: settings.denoiseEnabled,
      denoiseStrength: settings.denoiseStrength,
    });
    return {
      url,
      notice: upscaleAppliedLabel(w, h, plan.outW, plan.outH),
    };
  } catch (e) {
    const msg =
      e instanceof Error ? e.message : "超解像の処理に失敗しました";
    return { url: null, notice: msg };
  } finally {
    bitmap.close();
  }
}

/**
 * Apply a lightweight upscale using high-quality canvas interpolation.
 */
export async function upscaleImageData(
  source: HTMLImageElement | HTMLVideoElement,
  outWidth: number,
  outHeight: number,
  settings?: Pick<UpscaleSettings, "denoiseEnabled" | "denoiseStrength">
): Promise<string> {
  const w = "naturalWidth" in source ? source.naturalWidth : source.videoWidth;
  const h = "naturalHeight" in source ? source.naturalHeight : source.videoHeight;
  if (!w || !h) throw new Error("メディアのサイズが取得できません");
  if (outWidth < 1 || outHeight < 1) {
    throw new Error("出力解像度が不正です");
  }

  const capped = clampCanvasSize(outWidth, outHeight);
  const outW = capped.w;
  const outH = capped.h;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D が使用できません");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  try {
    await drawToCanvas(source, ctx, outW, outH);
    if (settings?.denoiseEnabled) {
      denoiseCanvas(canvas, settings.denoiseStrength);
    }
    return await canvasToObjectUrl(canvas);
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "SecurityError") {
      throw new Error("セキュリティ制限により超解像できません");
    }
    throw err;
  }
}

export function readSourceDimensions(
  source: HTMLImageElement | HTMLVideoElement
): { w: number; h: number } {
  const w =
    "naturalWidth" in source ? source.naturalWidth : source.videoWidth;
  const h =
    "naturalHeight" in source ? source.naturalHeight : source.videoHeight;
  return { w, h };
}

/** 動画の videoWidth が取れるまで待機 */
export function waitForVideoDimensions(
  video: HTMLVideoElement,
  timeoutMs = 8000
): Promise<void> {
  if (video.videoWidth > 0 && video.videoHeight > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const done = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        cleanup();
        resolve();
      }
    };
    const cleanup = () => {
      clearTimeout(timer);
      video.removeEventListener("loadedmetadata", done);
      video.removeEventListener("loadeddata", done);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("動画の解像度を取得できませんでした"));
    }, timeoutMs);
    video.addEventListener("loadedmetadata", done);
    video.addEventListener("loadeddata", done);
    done();
  });
}

export type UpscaleAttemptResult = {
  url: string | null;
  /** バッジ表示用（適用時・スキップ時） */
  notice: string | null;
};

/** 動画のライブ超解像用プラン（エクスポート不要） */
export function getVideoUpscalePlan(
  video: HTMLVideoElement,
  settings: UpscaleSettings
): UpscaleAttemptResult & { outW?: number; outH?: number } {
  const { w, h } = readSourceDimensions(video);
  if (!w || !h) {
    return { url: null, notice: "解像度を取得できません" };
  }
  const plan = resolveUpscalePlan(w, h, settings);
  if (!plan.apply) {
    return {
      url: null,
      notice: upscaleSkipMessage(plan.reason, w, h),
    };
  }
  const capped = clampCanvasSize(plan.outW, plan.outH);
  return {
    url: "live",
    outW: capped.w,
    outH: capped.h,
    notice: upscaleAppliedLabel(w, h, capped.w, capped.h),
  };
}

/** 動画フレームを拡大して Canvas に描画（表示専用・toDataURL 不要） */
export function paintVideoUpscaleFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  outW: number,
  outH: number,
  settings?: Pick<UpscaleSettings, "denoiseEnabled" | "denoiseStrength">
): boolean {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return false;
  if (video.videoWidth < 1 || video.videoHeight < 1) return false;

  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return false;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  try {
    ctx.drawImage(video, 0, 0, outW, outH);
    if (settings?.denoiseEnabled) {
      denoiseCanvas(canvas, settings.denoiseStrength);
    }
    return true;
  } catch {
    return false;
  }
}

export type UpscaleSourceOptions = {
  /** `convertFileSrc` / blob URL — fetch して Canvas 汚染を防ぐ */
  sourceUrl?: string;
  sourcePath?: string;
};

/** 設定に基づき超解像を試行する（フィルタ不一致時は url=null と理由を返す） */
export async function tryUpscaleWithSettings(
  source: HTMLImageElement | HTMLVideoElement | null,
  settings: UpscaleSettings,
  opts?: UpscaleSourceOptions
): Promise<UpscaleAttemptResult> {
  if (opts?.sourceUrl && !(source instanceof HTMLVideoElement)) {
    try {
      const blob = await imageBlobForProcessing(opts.sourceUrl, opts.sourcePath);
      return await upscaleImageFromBlob(blob, settings);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "超解像の処理に失敗しました";
      return { url: null, notice: msg };
    }
  }

  if (!source) {
    return { url: null, notice: "画像ソースがありません" };
  }

  if (source instanceof HTMLVideoElement) {
    try {
      await waitForVideoDimensions(source);
    } catch {
      return { url: null, notice: "解像度を取得できません" };
    }
  }

  const { w, h } = readSourceDimensions(source);
  const plan = resolveUpscalePlan(w, h, settings);

  if (!plan.apply) {
    return {
      url: null,
      notice: upscaleSkipMessage(plan.reason, w, h),
    };
  }

  try {
    const url = await upscaleImageData(source, plan.outW, plan.outH, {
      denoiseEnabled: settings.denoiseEnabled,
      denoiseStrength: settings.denoiseStrength,
    });
    return {
      url,
      notice: upscaleAppliedLabel(w, h, plan.outW, plan.outH),
    };
  } catch (e) {
    const msg =
      e instanceof Error ? e.message : "超解像の処理に失敗しました";
    return { url: null, notice: msg };
  }
}