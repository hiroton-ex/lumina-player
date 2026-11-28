/** 超解像後の Canvas に軽いブラー混合でノイズを抑える（フル解像度時は上限でスキップ） */
const MAX_DENOISE_PIXELS = 3840 * 2160;

let scratchCanvas: HTMLCanvasElement | null = null;

function getScratch(w: number, h: number): HTMLCanvasElement {
  if (!scratchCanvas) scratchCanvas = document.createElement("canvas");
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCanvas;
}

/** strength: 1（弱）〜 10（強） */
export function denoiseCanvas(
  canvas: HTMLCanvasElement,
  strength: number
): void {
  if (strength <= 0) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w < 2 || h < 2) return;
  if (w * h > MAX_DENOISE_PIXELS) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const blurPx = Math.min(2.5, 0.15 + strength * 0.28);
  const mix = Math.min(0.78, 0.22 + strength * 0.06);

  const scratch = getScratch(w, h);
  const sctx = scratch.getContext("2d");
  if (!sctx) return;

  sctx.drawImage(canvas, 0, 0);

  ctx.save();
  ctx.filter = `blur(${blurPx}px)`;
  ctx.drawImage(scratch, 0, 0);
  ctx.filter = "none";
  ctx.globalAlpha = 1 - mix;
  ctx.drawImage(scratch, 0, 0);
  ctx.restore();
}