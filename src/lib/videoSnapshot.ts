import { join } from "@tauri-apps/api/path";
import { message, save } from "@tauri-apps/plugin-dialog";
import { exists, mkdir, writeFile } from "@tauri-apps/plugin-fs";

export async function captureVideoFrame(
  video: HTMLVideoElement
): Promise<Blob> {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h || video.readyState < 2) {
    throw new Error("動画フレームを取得できません（読み込み完了後に試してください）");
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("スナップショットの描画に失敗しました");
  ctx.drawImage(video, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("PNG の生成に失敗しました")),
      "image/png"
    );
  });
}

function snapshotFileName(mediaName: string, timeSec: number): string {
  const stem = mediaName.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "_");
  const t = Math.floor(timeSec);
  return `${stem}_${t}s.png`;
}

export async function saveVideoSnapshot(
  video: HTMLVideoElement,
  mediaName: string,
  timeSec: number,
  outputFolder?: string
): Promise<void> {
  const blob = await captureVideoFrame(video);
  const fileName = snapshotFileName(mediaName, timeSec);
  const data = new Uint8Array(await blob.arrayBuffer());

  const folder = outputFolder?.trim();
  if (folder) {
    if (!(await exists(folder))) {
      await mkdir(folder, { recursive: true });
    }
    const fullPath = await join(folder, fileName);
    await writeFile(fullPath, data);
    await message(`保存しました:\n${fullPath}`, {
      title: "スナップショット",
      kind: "info",
    });
    return;
  }

  const path = await save({
    defaultPath: fileName,
    title: "スナップショットの保存先",
    filters: [{ name: "PNG 画像", extensions: ["png"] }],
  });
  if (!path) return;

  await writeFile(path, data);
  await message(`保存しました:\n${path}`, {
    title: "スナップショット",
    kind: "info",
  });
}