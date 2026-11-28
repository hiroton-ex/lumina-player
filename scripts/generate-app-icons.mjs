import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = join(import.meta.dirname, "..");
const iconsDir = join(root, "src-tauri", "icons");
const pub = join(root, "public");

const candidates = ["app-icon-source.png", "app-icon-source.jpg"];
const source = candidates
  .map((name) => join(iconsDir, name))
  .find((p) => existsSync(p));

if (!source) {
  console.error(
    `マスター画像がありません。${iconsDir} に app-icon-source.png または .jpg を置いてください。`
  );
  process.exit(1);
}

const tauri = spawnSync(
  "npx",
  ["tauri", "icon", source, "-o", iconsDir],
  { cwd: root, stdio: "inherit", shell: true }
);

if (tauri.status !== 0) {
  process.exit(tauri.status ?? 1);
}

const map = [
  ["32x32.png", "favicon.png"],
  ["128x128.png", "app-icon.png"],
];
for (const [from, to] of map) {
  copyFileSync(join(iconsDir, from), join(pub, to));
}

console.log("アイコンを生成し public/ にコピーしました。");