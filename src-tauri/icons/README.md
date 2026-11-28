# Lumina Player アイコン

## 現在のアイコン

- マスター画像: `app-icon-source.jpg` または `app-icon-source.png`（推奨 1024×1024 以上の正方形）
- `npm run icon` で各プラットフォーム用アセットを再生成

## 独自デザインに差し替える

1. **1024×1024** 以上の正方形 PNG（推奨）または高解像度 JPG を用意  
   - 透明背景があると Windows / macOS で見栄えが良いです
2. `src-tauri/icons/` に配置（例: `app-icon-source.png`）
3. プロジェクトルートで:

   ```bash
   npm run icon
   ```

4. 必要なら `tauri build` でインストーラーを再作成

`tauri.conf.json` の `bundle.icon` は CLI が上書きする主要ファイル（`icon.ico` / `icon.icns` など）を参照しています。