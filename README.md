# Lumina Player

Windows 向けプレミアムメディアプレーヤー（Tauri v2 + React + TypeScript + Tailwind CSS）

## 必要環境

- [Node.js](https://nodejs.org/) 20+
- [Rust](https://www.rust-lang.org/tools/install)（rustup）
- [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)（C++ ワークロード）
- WebView2（Windows 10/11 では通常プリインストール）

## 初期構築コマンド

```powershell
# 1. Rust をインストール（未導入の場合）
winget install Rustlang.Rustup

# 2. プロジェクトへ移動
cd C:\Users\[users]\Projects\lumina-player

# 3. 依存関係をインストール
npm install

# 4. Tauri アイコンを生成（初回のみ・任意）
# npm run tauri icon path\to\icon.png

# 5. 開発サーバー起動
npm run tauri:dev

# 6. リリースビルド（NSIS インストーラー）
npm run tauri:build

# ログを詳しく見る場合
npm run tauri:build:verbose
```

## 配布用インストーラー（NSIS）

ビルドが成功すると、次に **セットアップ EXE** ができます。

```
src-tauri\target\release\bundle\nsis\Lumina Player_0.1.0_x64-setup.exe
```

（バージョン・アーキは `tauri.conf.json` によります）

### NSIS が作成されないとき

1. **Rust / ビルドが通っているか**  
   `src-tauri\target\release\lumina-player.exe` があるだけでは不十分です。最後まで `Bundle` が成功している必要があります。

2. **MSI だけ失敗していないか**  
   `targets: "all"` だと WiX（`.msi`）の失敗で **全体が止まり、NSIS まで進まない** ことがあります。  
   本プロジェクトは **`targets: ["nsis"]`** にしているため、通常は `.msi` は作りません。

3. **Windows の VBScript（MSI を使う場合のみ）**  
   `targets` に `msi` を含める場合、[オプション機能で VBScript を有効化](https://v2.tauri.app/distribute/windows-installer/) が必要なことがあります。

4. **詳細ログ**  
   ```powershell
   npm run tauri:build:verbose
   ```
   末尾の `failed to bundle project` 行を確認してください。

5. **NSIS の手動インストール（任意）**  
   自動ダウンロードがファイアウォール等で失敗する場合:
   ```powershell
   winget install NSIS.NSIS
   ```
   インストール後、ターミナルを開き直してから再ビルド。

6. **クリーンビルド**  
   ```powershell
   Remove-Item -Recurse -Force src-tauri\target\release\bundle, src-tauri\target\release\wix -ErrorAction SilentlyContinue
   npm run tauri:build
   ```

## 機能概要

| カテゴリ | 対応 |
|---------|------|
| 動画 | MP4, WebM, MKV など — 再生/シーク/音量/速度/超解像 |
| 音楽 | MP3, WAV, FLAC など — アルバムアート風 UI + 波形 |
| 画像 | JPG, PNG, WebP, GIF など — ズーム/移動/回転/スライドショー/超解像 |
| UI | フレームレスタイトルバー、グラスモーフィズムコントロールバー、ダーク/ライト切替 |
| 入力 | D&D、ファイル選択、フォルダ一括スキャン |
| 編集 | 動画・音楽の簡易トリム |

## 超解像について

現バージョンは Canvas ベースの 2x 高品質補間を実装しています。GPU 対応環境では WebGL2 を検出し、コントロールバーの「超解像」ボタンが有効になります。将来的に ONNX Runtime + DirectML モデルを `src-tauri` に統合する拡張ポイントを用意しています。

## プロジェクト構成

```
lumina-player/
├── src/                 # React フロントエンド
│   ├── components/      # UI コンポーネント
│   ├── stores/          # Zustand 状態管理
│   ├── hooks/           # カスタムフック
│   └── lib/             # ユーティリティ
└── src-tauri/           # Rust バックエンド
    └── src/lib.rs       # フォルダスキャン等
```
