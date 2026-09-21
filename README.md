# GeminiTools 🕒

**GeminiTools** は、[gemini.google.com](https://gemini.google.com/app) 上でのチャット履歴に、各メッセージの正確な送信・出力タイムスタンプ (JST) を綺麗に差し込んで表示する Chrome 拡張機能です。

---

## ✨ 主な機能

- **正確なサーバタイムスタンプの取得**: Gemini の内部通信 (`batchexecute`) を安全にフックし、メッセージの正確な日時データを取り出して表示します。
- **ホバー表示 (ユーザー側)**: プロンプト（発言バブル）のタイムスタンプは、マウスホバーした時のみスムーズに領域が展開されて表示されます。
- **スマートなUI調整**: 長いテキストの折りたたみ用ボタンとの重複表示を自動で回避するマージン処理を搭載しています。
- **JST (日本標準時) 対応**: `YYYY/MM/DD HH:mm:ss JST` 形式で可読性の高い等幅フォント表記を行います。

---

## 🛠️ インストール手順 (デベロッパーモード)

1. このリポジトリをクローンするか、ZIP ファイルでダウンロードして解凍します。
```bash
   git clone https://github.com/TomokiTajiri/gemini-tools.git  
```
2. Google Chrome を開き、アドレスバーに `chrome://extensions/` と入力して移動します。
3. 右上の **「デベロッパー モード」** スイッチをオンにします。
4. 左上に表示される **「パッケージ化されていない拡張機能を読み込む」** ボタンをクリックします。
5. 解凍した `gemini-tools` フォルダを選択します。
6. [gemini.google.com/app](https://gemini.google.com/app?utm_source=gemini) にアクセス（既に開いている場合は再読み込み）すると機能が有効化されます。

---

## 🏗️ 動作の仕組み

1. **`document_start` によるスクリプト注入**: ページの初期通信が発生する前に `content.js` からページコンテキストへ `injected.js` を注入します。
2. **Fetch / XHR のフック**: `injected.js` が Gemini の通信 (`rpcids=hNvQHb`) をインターセプトし、レスポンスから Unix タイムスタンプ配列を抽出します。
3. **イベント連携**: `CustomEvent` を利用して拡張機能側 (`content.js`) へタイムスタンプを安全に渡します。
4. **DOM へのリアルタイム差し込み**: `MutationObserver` が画面の構造変化を常時監視し、新しいメッセージ要素へタイムスタンプを割り当てます。

---

## 📄 ライセンス

このプロジェクトは [MIT License](https://www.google.com/search?q=LICENSE&utm_source=gemini) のもとで公開されています。