# 管理対象一覧 (Managed Assets & Operational Links)

> 全プロジェクト横断で「運用・保守・定期確認すべき対象(公開URL・管理画面・配布アセット・経理/法務・計測チャネル)」を一元管理するための台帳です。
> ※パスワードやAPIキー、個人の電話番号・メールアドレス・口座番号・T番号などの秘密情報・個人情報はここには書かず、[外部サービス・認証情報マップ](accounts-inventory.md) と **Bitwarden** で管理します。

---

## 1. Web公開サイト・GitHub リポジトリ

| 対象PJ | 名称 | 公開URL | リポジトリ・管理URL | 運用メモ |
| :--- | :--- | :--- | :--- | :--- |
| `共通` | ラボ本体 (`automatic-sub-job` / Private) | - | `https://github.com/kito2718/automatic-sub-job` | ローカル作業場所: `D:\BizOwn\000_Biw2\53_SideJob-with-AI_0xx\automatic-sub-job` |
| `PJ-007` | 配色確認用サイト (`6配置×12スタイル×100配色` ブラウザ完結着せ替え) | `https://higash-lp-palette.pages.dev` | Cloudflare Pages (`Direct Upload` via `wrangler` / ソース: `01_projects/PJ-007_lp-creation-service/palette-previewer/public/`) | 月額0円・BOOTH/自社サイト案内用＆集客無料ツール (2026-12-28 公開 / 2026-12-29 `L01`〜`L06` 反映再公開済) |
| `PJ-008` (兼 `PJ-004` 稼働実績) | Get the Gap (暗号資産取引所リアルタイム価格差モニター) | `https://get-the-gap.pages.dev` | Cloudflare Pages (`Direct Upload` via `wrangler` / ソース: `01_projects/PJ-008_get-the-gap/src/`) | 月額0円・3銘柄×4取引所リアルタイム稼働確認済 (2026-12-09 / 2026-12-26 `PJ-006` より独立) |
| `PJ-002` | LocalBox Tools (PJ-002 失敗終了・維持費0円静置) | `https://kito2718.github.io/localbox-tools/` | `https://github.com/kito2718/localbox-tools` | `main` / `/docs` で GitHub Pages 公開 (維持費0円のため静置) |
| `PJ-001` | Today Sale Info (Archived・静置) | `https://kito2718.github.io/today-sale-info/` | `https://github.com/kito2718/today-sale-info` | `main` / `/docs` で公開。PJ-001撤退済み (維持費0円のため静置・不要時に削除可) |

---

## 2. 販売チャネル・商品管理 (BOOTH)

| 対象PJ | 項目 | URL | 用途・注意点 |
| :--- | :--- | :--- | :--- |
| `共通 (汎用 / PJ-003再利用可)` | BOOTH<br/>ショップ公開ページ (`kito2718 Lab`) | `https://kito2718.booth.pm/` | 汎用ショップ (サブドメインは公開後変更不可) |
| `PJ-007` | BOOTH<br/>商品公開ページ (`LPサイト制作プラン` / HTMLデータ納品) | `https://kito2718.booth.pm/items/9570008` | 58,000円 / 日英2言語 78,000円 (自動DL `はじめに.pdf` → メール1通で受取 / 2026-12-30 公開済) |
| `PJ-004` | BOOTH<br/>商品公開ページ (`ランニングコスト0円LPサイト制作`) | `https://kito2718.booth.pm/items/9513779` | 88,000円 / 丸投げ 118,000円 (自動DL `はじめに.pdf` → メール1通で受取 / 2026-12-25 公開済) |
| `PJ-002` | BOOTH<br/>商品公開ページ (`LocalBox Batch Image Pack v1.0`) | `https://kito2718.booth.pm/items/9305439` | ダウンロード販売 (500円 / 現行 `v1.0` / PJ-002 失敗終了・維持費0円静置) |
| `共通` | BOOTH<br/>管理画面トップ (商品管理・ショップ設定・メッセージ) | `https://manage.booth.pm/` | 商品編集、ZIP 差し替え(アップデート配布)、購入者メッセージ確認 |
| `共通` | BOOTH<br/>売上管理・振込申請 | `https://manage.booth.pm/sales` | 5,000円以上は自動振込 / 5,000円未満は手動振込申請・失効確認 |
| `共通` | BOOTH<br/>売上 CSV 発行 | `https://manage.booth.pm/sales/csv_requests` | 確定申告・収支台帳 (`revenue-tracker.md`) 転記用 |

---

## 2-2. 販売チャネル・出品管理 (ココナラ)

| 対象PJ | 項目 | URL | 用途・注意点 |
| :--- | :--- | :--- | :--- |
| `PJ-007` | LPサイト制作プラン (HTMLデータ納品) | `https://coconala.com/services/4626542` | 60,000円 / 英語OP +20,000円 (外部URL誘導NG・`配色見本HTML.zip` 添付 / 2026-12-30 公開済) |
| `PJ-004` | ランニングコスト0円LPサイト制作 (構築代行・丸投げ) | `https://coconala.com/services/4615547` | 90,000円 / 丸投げOP +30,000円 (外部URL誘導NG / 2026-12-25 公開済) |
| `PJ-003` | 出品①: Googleスプレッドシート × GAS 業務自動化 | `https://coconala.com/services/4561268` | 基本料金 3,000円〜 / 見積相談必須・受託出品 (`Lv1`) |
| `PJ-003` | 出品②: MT4 / MT5 EA・インジケーター作成・改修・AI連携 | `https://coconala.com/services/4561325` | 基本料金 5,000円〜 / 仕様受託限定・金商法遵守 (`Lv1`) |

---

## 2-3. 販売チャネル・出品管理 (ランサーズ パッケージ)

| 対象PJ | 項目 | URL | 用途・注意点 |
| :--- | :--- | :--- | :--- |
| `PJ-007` | LPサイト制作プラン (3プラン: HTML納品 / 丸投げ / 日英2言語) | `https://www.lancers.jp/menu/detail/1366760` | 58,000円 / 118,000円 / 138,000円 (仮払い完了まで着工厳禁 / 2026-12-30 公開済) |
| `PJ-004` | ランニングコスト0円LPサイト制作 (2プラン: 構築代行 / 丸投げ) | `https://www.lancers.jp/menu/detail/1365553` | 88,000円 / 118,000円 (仮払い完了まで着工厳禁 / 2026-12-25 公開済) |

---

## 2-4. ブログ・集客記事 (Zenn / note)

| 対象PJ | 媒体 | URL | 公開日・備考 |
| :--- | :--- | :--- | :--- |
| `PJ-007` | Zenn | `https://zenn.dev/rg687076/articles/b0f687eddae969` | 2026-12-30 公開済 (配色確認用サイト解説・3チャネル導線反映済) |
| `PJ-007` | note | `https://note.com/kito2718/n/n0f702cd54052` | 2026-12-30 公開済 (配色確認用サイト紹介・3チャネル導線反映済) |
| `PJ-004` | Zenn | `https://zenn.dev/rg687076/articles/8f5eae87955745` | 公開済 (`PJ-007` 相互リンク反映元: `article_zenn/zero-cost-lp-guide.md`) |

---

## 3. 配布アセット・バージョン管理対象 (ローカル保管物)

- **`PJ-002` 有料配布パック元ソース (Archived)**: `01_projects/old/PJ-002_local-web-tools/src/batch_pack/`
  - 配布4ファイル: `localbox_batch_image.py`, `run_windows.bat`, `requirements.txt`, `README_USER.md`
  - 現行配布 ZIP 名: `localbox_batch_image_v1.0.zip`
  - ⚠️ `test_batch_image.py` と `SALES_PAGE_DRAFT.md` は配布 ZIP に含めない (除外)
- **`PJ-002` BOOTH 商品サムネイル画像 (Archived)**: 生成済み `1:1` 画像
  - リポジトリ内 `01_projects/old/PJ-002_local-web-tools/assets/` 等への長期保管を推奨

---

## 4. 経理・法務・サポート保守 (見落とし防止チェック)

| 管理項目 | 確認頻度 | 対応内容 |
| :--- | :--- | :--- |
| **ココナラ見積相談・メッセージ確認 (`PJ-003`)** | **随時 / 当日即レス目標** | 通知をONにし、相談到着時は [03_HEARING_AND_COMPLIANCE_CHECKLIST.md](../01_projects/PJ-003_demand-first-fast-revenue/coconala_kit/03_HEARING_AND_COMPLIANCE_CHECKLIST.md) の連携テンプレで迅速に対応する |
| **インボイス領収書の写し保存 (BOOTH 媒介者交付特例)** | 月次〜確定申告時 | BOOTH 管理画面から領収書の写しをダウンロードし、法定年数 (原則7年間) 保存する |
| **BOOTH メッセージ受信確認 (不具合連絡・特商法開示請求窓口)** | 週1回 / 通知時 | 問い合わせや特商法に基づく開示請求を見落とさないよう確認する |
| **売上・振込の収支記録** | 月1回 | BOOTH 売上管理を確認し、[収支・自律レベルトラッカー](revenue-tracker.md) へ反映する |
| **アカウント・認証情報の棚卸し** | サービス追加・変更時 | 詳細は [外部サービス・認証情報マップ](accounts-inventory.md) と **Bitwarden** (`automatic-sub-job` フォルダ) で一元管理する |

---

## 5. 今後増える管理対象 (未設定・準備中)

- **検索・アクセス解析**:
  - Google Search Console (`https://kito2718.github.io/localbox-tools/` のインデックス登録・検索クエリ監視)
  - Google アナリティクス (GA4 / Web版・BOOTH 測定ID)
- **集客・告知チャネル**: Zenn / Qiita / note / X / Bluesky 等の記事・告知投稿 URL
- **定期自動実行 (GitHub Actions)**: 将来の定期実行ジョブ (`PJ-001` は `Archived`)
