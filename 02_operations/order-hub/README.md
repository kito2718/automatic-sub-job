# 横断 受注・運用 RunBook Hub (`02_operations/order-hub/`)

`PJ-007`・`PJ-004`・`PJ-005`・その他プロジェクトの受注案件を、**1つの受注一覧 ＋ チェックポイント** で横断管理するローカル運用ツールです。

---

## 1. 起動方法

1. **`RunBookHub.bat`** をダブルクリックします *(黒い画面を出さずに `pythonw` で静かに起動します。デスクトップにショートカットを置くと便利です。不具合調査でログを見たい時のみ `RunBookHub.bat --console` で起動)*。
2. ブラウザに自動で `RunBookHub.html` が開き、保存先フォルダ (`D:\temp\` など) 内の進行中案件が一覧表示されます。
3. 新しい購入・依頼が来たら、右上の **`＋ 新規受注 (フォルダ作成)`** を押してプロジェクト種別と案件名を入力すると、管理フォルダが作成されて一覧に即追加されます。
4. 作業が終わったら **ブラウザのタブを閉じるだけ** *(または右上の「サーバー終了」ボタン)* で、裏のミニサーバーも自動で終了します。

---

## 2. GitHub バックアップと別PCでの復元について

この仕組みは **「道具 (GitHub管理)」** と **「お客様の案件データ (ローカルのみ)」** を明確に分けています。

| 種別 | 場所 | GitHub 管理 | 別PCへの移行 |
| :--- | :--- | :---: | :--- |
| **ハブ本体・ワークフロー定義** | `02_operations/order-hub/` (`.bat` / `.html` / `.py` / `workflows/*.json`) | **管理する (バックアップ対象)** | `git clone` だけで即復元・実行可能 *(PC固有パスなし)* |
| **進行中の顧客案件フォルダ** | `D:\temp\` (または画面上部で指定したフォルダ) | **管理しない (機密保護)** | 複数PCで案件一覧も共有したい場合は、保存先を Google ドライブ / OneDrive 配下の非公開フォルダに変更する *(※認証情報・仮PWは引き続き Bitwarden のみ)* |

### 新しいPCでのセットアップ (初回のみ)
```powershell
git clone <このリポジトリのURL>
# 基本機能 (一覧・PJ-004・汎用PJ) は Python 標準ライブラリだけでそのまま動きます。
# PJ-007 の OGP生成・3サイズ自動スクショ撮影まで使う場合のみ追加:
python -m pip install pillow playwright
python -m playwright install chromium
```

---

## 3. 新しいプロジェクト (`PJ-0XX`) を追加する方法

`workflows/` フォルダに **JSONファイルを1枚追加するだけ** で、プルダウン・フィルタ・チェックポイント・案件作成モーダルに自動で反映されます (`workflows/GENERIC.json` をコピーして編集するのが簡単です)。

---

## 4. 主なファイル構成

- `RunBookHub.bat` — 起動入口 (純ASCII + CRLF)
- `RunBookHub.html` — 横断受注一覧 ＋ 動的ステップ実行画面 ＋ メンテナンスツール (下部折りたたみ)
- `RunBookHub_server.py` — `127.0.0.1` 専用ミニサーバー (自動終了・パストラバーサル防止・管理マーカー確認付き削除・メンテナンス実行API)
- `workflows/PJ-007.json` — LPサイト制作プラン (HTML納品 / `PJ-004` へ1クリック引き継ぎ対応)
- `workflows/PJ-004.json` — 0円LPサイト構築代行 (CF + Resend / PoC同期・公開前チェック・ZIP作成)
- `workflows/PJ-005.json` — 0円販売サイト構築 (Stripe)
- `workflows/GENERIC.json` — その他プロジェクト用汎用ワークフロー
- `tests/test_runbook_hub.py` — 自動テスト (`python -m unittest discover -s 02_operations\order-hub\tests -v`)
