import { stat } from "@tauri-apps/plugin-fs";

/** フルデコードを避け、縮小デコードする閾値 */
const LARGE_FILE_BYTES = 14 * 1024 * 1024;
/** ピクセル数がこれを超えると表示用に縮小 */
export const MAX_SAFE_DECODE_PIXELS = 20_000_000;
const MAX_SAFE_SIDE = 4096;

export type SafeImageLoadResult = {
  objectUrl: string | null;
  width: number;
  height: number;
  /** 元のまま表示できる URL（縮小不要時） */
  directUrl: string | null;
  hint: string | null;
};

function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function capDimensions(w: number, h: number): { w: number; h: number } {
  let tw = w;
  let th = h;
  const pixels = w * h;
  if (pixels > MAX_SAFE_DECODE_PIXELS) {
    const f = Math.sqrt(MAX_SAFE_DECODE_PIXELS / pixels);
    tw = Math.max(1, Math.round(w * f));
    th = Math.max(1, Math.round(h * f));
  }
  if (tw > MAX_SAFE_SIDE || th > MAX_SAFE_SIDE) {
    const f = Math.min(MAX_SAFE_SIDE / tw, MAX_SAFE_SIDE / th, 1);
    tw = Math.max(1, Math.round(tw * f));
    th = Math.max(1, Math.round(th * f));
  }
  return { w: tw, h: th };
}

async function bitmapToObjectUrl(bitmap: ImageBitmap): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas 2D が使用できません");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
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
      0.9
    );
  });
}

/**
 * 巨大ファイルは fetch + createImageBitmap のリサイズデコードでメモリ爆発を避ける。
 */
export async function loadImageForDisplay(
  path: string,
  assetUrl: string
): Promise<SafeImageLoadResult> {
  let preferDownscale = false;
  if (isTauri() && path) {
    try {
      const info = await stat(path);
      if (info.size > LARGE_FILE_BYTES) preferDownscale = true;
    } catch {
      /* stat 不可 */
    }
  }

  if (preferDownscale && typeof createImageBitmap === "function") {
    try {
      const res = await fetch(assetUrl);
      const blob = await res.blob();
      const probe = await createImageBitmap(blob);
      const srcW = probe.width;
      const srcH = probe.height;
      probe.close();
      const { w: capW, h: capH } = capDimensions(srcW, srcH);

      if (capW < srcW || capH < srcH) {
        const bitmap = await createImageBitmap(blob, {
          resizeWidth: capW,
          resizeHeight: capH,
          resizeQuality: "high",
        });
        const objectUrl = await bitmapToObjectUrl(bitmap);
        return {
          objectUrl,
          width: capW,
          height: capH,
          directUrl: null,
          hint: `大きなファイルのため表示用に ${capW}×${capH} へ縮小しました`,
        };
      }
    } catch {
      /* 通常ロードへ */
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const finish = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) {
        resolve({
          objectUrl: null,
          width: 0,
          height: 0,
          directUrl: assetUrl,
          hint: null,
        });
        return;
      }

      if (
        w * h <= MAX_SAFE_DECODE_PIXELS &&
        w <= MAX_SAFE_SIDE &&
        h <= MAX_SAFE_SIDE
      ) {
        resolve({
          objectUrl: null,
          width: w,
          height: h,
          directUrl: assetUrl,
          hint: null,
        });
        return;
      }

      void (async () => {
        const { w: capW, h: capH } = capDimensions(w, h);
        try {
          if (typeof createImageBitmap === "function") {
            const bitmap = await createImageBitmap(img, {
              resizeWidth: capW,
              resizeHeight: capH,
              resizeQuality: "high",
            });
            const objectUrl = await bitmapToObjectUrl(bitmap);
            resolve({
              objectUrl,
              width: capW,
              height: capH,
              directUrl: null,
              hint: `超大画像のため表示用に ${capW}×${capH} へ縮小しました`,
            });
            return;
          }
        } catch {
          /* fallthrough */
        }
        resolve({
          objectUrl: null,
          width: w,
          height: h,
          directUrl: assetUrl,
          hint: "超大画像です。超解像はオフにすることを推奨します",
        });
      })();
    };

    img.onload = finish;
    img.onerror = () => {
      const plain = new Image();
      plain.onload = finish;
      plain.onerror = () =>
        resolve({
          objectUrl: null,
          width: 0,
          height: 0,
          directUrl: assetUrl,
          hint: null,
        });
      plain.src = assetUrl;
    };
    img.src = assetUrl;
  });
}

export function revokeSafeObjectUrl(url: string | null | undefined): void {
  if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
}