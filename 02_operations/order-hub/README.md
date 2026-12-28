# 横断 受注・運用 RunBook Hub (`02_operations/order-hub/`)

全プロジェクトの受注案件を、**1つの受注一覧 ＋ チェックポイント** で横断管理する運用ツールです。

---

## 1. 起動方法

1. **`RunBookHub.bat`** をダブルクリックします *(不具合調査でログを見たい時は、`RunBookHub.bat --console` で起動)*。
2. ブラウザに自動で `RunBookHub.html` が開き、保存先フォルダ (`D:\temp\` など) 内の進行中案件が一覧表示されます。
3. 新しい購入・依頼が来たら、右上の **`＋ 新規受注 (フォルダ作成)`** を押してプロジェクト種別と案件名を入力すると、管理フォルダが作成されて一覧に即追加されます。
4. 作業が終わったら **ブラウザのタブを閉じるだけ**です。*(または右上の「サーバー終了」ボタン押下)*、裏で動作してたのミニサーバーも自動で終了します。

---

## 2. GitHub バックアップ & 別PCへの移行・復元手順(5ステップ)

この仕組みは `GitHub` でプログラムを Googleドライブ非公開フォルダで、`案件データ` を管理します。DBではなく **普通のフォルダ ＋ `_order_history.csv`** です。

| 種別 | 場所 | GitHub 管理 | 別PCへの移行 |
| :--- | :--- | :---: | :--- |
| **ハブ本体・ワークフロー定義・手順書** | `02_operations/order-hub/` (`.bat` / `.html` / `.py` / `workflows/*.json`) | **管理する(バックアップ対象)** | `git clone` だけで即復元 *(PC固有パスなし)* |
| **進行中の案件フォルダ・完了履歴(`_order_history.csv`)** | `G:\マイドライブ\higash-orders\` 等 *(画面上部で変更・自動記憶)* | **管理しない (機密保護)** | Googleドライブ同期でそのまま復活 *(仮PW・APIキーは Bitwarden のみ)* |

### ステップ1: 前提ツールをインストール
- [Git for Windows](https://git-scm.com/downloads/win)
- [Python 3](https://www.python.org/downloads/windows/) *(インストール時に `Add python.exe to PATH` へチェック)*
- [Node.js (LTS)](https://nodejs.org/) *(`PJ-004` の `wrangler` 公開やテストで使用)*
- [パソコン版 Google ドライブ](https://www.google.com/drive/download/) *(進行中案件・完了履歴を別PCと同期する場合)*

### ステップ2: GitHub からハブ・手順書・ツール一式を復元
```powershell
git clone https://github.com/kito2718/automatic-sub-job.git
```

### ステップ3: Python 追加パッケージを導入 (`PJ-007` の OGP生成・自動スクショを使う場合)
*(※基本一覧・`PJ-004`・汎用PJだけなら不要です)*
```powershell
python -m pip install pillow playwright
python -m playwright install chromium
```

### ステップ4: Google ドライブの同期フォルダを指定して起動
1. 復元したフォルダ内の `02_operations\order-hub\RunBookHub.bat` をダブルクリックして起動します。
2. 画面上部の「案件フォルダ保存先」に Google ドライブの非公開フォルダ (例: `G:\マイドライブ\higash-orders`) を入力して **「再読込」** を押します。
3. 進行中案件一覧・チェックポイント・完了履歴 (`_order_history.csv`) がそのまま復元され、次回起動時も保存先が自動記憶されます。

### ステップ5: 認証情報を復元・動作確認
- [Bitwarden](https://vault.bitwarden.com/) にログイン *(仮パスワード・APIキーは Bitwarden のみで管理)*。
- Cloudflare 公開作業 (`PJ-004` 等) を行う PC では PowerShell で `npx.cmd wrangler login` を実行。
- 任意で動作チェック:
  ```powershell
  python -m unittest discover -s 02_operations\order-hub\tests -v
  ```

---

## 3. 新しいプロジェクト (`PJ-0XX`) を追加する方法

`workflows/` フォルダに **JSONファイルを1枚追加するだけ** で、プルダウン・フィルタ・チェックポイント・案件作成モーダルに自動で反映されます (`workflows/GENERIC.json` をコピーして編集するのが簡単です)。

---

## 4. 主なファイル構成

- `RunBookHub.bat` — 起動入口 (純ASCII + CRLF)
- `RunBookHub.html` — 横断受注一覧 ＋ 動的ステップ実行画面 ＋ メンテナンスツール ＋ 完了履歴 (`_order_history.csv`) ＋ 別PC復元手順
- `RunBookHub_server.py` — `127.0.0.1` 専用ミニサーバー (自動終了・パストラバーサル防止・管理マーカー確認付き削除・完了履歴CSV記録・メンテナンス実行API)
- `workflows/PJ-007.json` — LPサイト制作プラン (HTML納品 / `PJ-004` へ1クリック引き継ぎ対応)
- `workflows/PJ-004.json` — 0円LPサイト構築代行 (CF + Resend / PoC同期・公開前チェック・ZIP作成)
- `workflows/PJ-005.json` — 0円販売サイト構築 (Stripe)
- `workflows/GENERIC.json` — その他プロジェクト用汎用ワークフロー
- `tests/test_runbook_hub.py` — 自動テスト (`python -m unittest discover -s 02_operations\order-hub\tests -v`)
