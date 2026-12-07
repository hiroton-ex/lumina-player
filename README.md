# Lumina Player

Windows 向け総合メディアプレーヤー（Tauri v2 + React + TypeScript + Tailwind CSS）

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

## スクリーンショット
<img width="3840" height="2064" alt="image" src="https://github.com/user-attachments/assets/978e0a6f-a5f2-4d23-ba82-3003bc5fc8e9" />

<img width="3840" height="2064" alt="image" src="https://github.com/user-attachments/assets/e41d8350-d8ac-4210-9c35-b4d2a20429da" />


