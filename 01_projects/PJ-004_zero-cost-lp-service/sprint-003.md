# Sprint 003: [PJ-004] 商品プラン単純化・販売チャネル再選定 (CW/ランサーズ含む)・初回やり取り簡略化

- **期間**: 2026-12-21 〜 2026-12-21
- **ステータス**: 完了 (再設計方針確定・ドキュメント反映済)
- **Sprint Goal (このスプリントで達成する目的)**: Sprint 002 で煩雑化したオプション・複数チャネル・初期運用の仕組みをゼロベースで見直し、**①「本体 + Option 1個 (実質2択)」への圧縮、②クラウドワークス・ランサーズ・MENTAを含めた販売チャネル再選定、③購入〜Cloudflare着手までの初回やり取りの大幅簡略化** を確定して、`SERVICE_OPERATIONS_RUNBOOK.md`・`01_BACKLOG.md`・`00_PROJECT_CHARTER.md`・`POC_SUMMARY_REPORT.md` をシンプルに再整備する。

---

## 1. 仮説 (Hypothesis)
プランを「本体 (HTML持込・ランニングコスト0円サイト構築代行) + Option (ゼロからLP制作丸投げ)」の2択に絞り込み、待ち型パッケージ出品が可能な3チャネル (ココナラ / ランサーズ パッケージ / BOOTH) を選定し、Cloudflare / Resend メンバー招待 (Googleログイン可・仮PW預かりは独自ドメイン管理会社のみ) で購入〜着工までを圧縮することで、顧客の迷いと作業者の運用負荷を同時に激減させ、出品準備と初受注テストへスムーズに進めるはずだ。

---

## 2. Sprint 002 からの引き継ぎ・既存資産の棚卸し (確定結果)

### 2-1. プロジェクト共通ルール・アカウント
- **3者の呼称ルール**:
  - **`依頼様[管理者]`**: サイトの依頼主・運営者 (Cloudflare / Resend / ドメイン管理会社 / Google アカウントの所有者)
  - **`作業者[弊社]`**: 制作・設置代行の担当者
  - **`お客様[消費者]`**: 公開サイトを閲覧し、フォームから問い合わせを行うエンドユーザー
- **共通アカウント**: `higash2026@gmail.com` (Google / Cloudflare `Account ID: d7bfaccd48922c8c46ec33f91c4dfaf6` / Resend / Bitwarden)

### 2-2. 作成済み資産一覧 (※コード・ツール・秘密鍵ファイルは削除せず保持)

| 資産名 | 場所 / URL | 現状 | Sprint 003 確定扱い |
| :--- | :--- | :--- | :--- |
| **実稼働デモ LP** | `https://get-the-gap.pages.dev` ([poc/](./poc/)) | V-00 で公開・通電実証済み | **残す (主力)** (ポートフォリオ / 制作ベーステンプレート) |
| **準備ガイド元データ** | `https://kito2718-lp-guide.pages.dev/` ([src/client-guide/](./src/client-guide/)) | `index.html` + 画像15枚 + 署名URL 403制御 (`_middleware.js`) + 暗号化APIキー通知 (`notify-key.js`) | **元データのみ流用** (画像15枚は簡易PDF作成元として流用可。`_middleware.js` / `notify-key.js` は通常運用対象外・アーカイブ) |
| **`+500円` 原本 `/copy` シート & GASガイド** | `https://docs.google.com/spreadsheets/d/1nD35wI1nevpaDdFbuA9_aBJCPqxIGZ3XvwN-nQ6kez8/copy` ([poc/gas/contact_form_handler.gs](./poc/gas/contact_form_handler.gs), `gas-setup.html`) | V-02 で作成・4点通電実証済み | **裏対応として保管** (個別相談時のみ利用 / 通常メニュー外) |
| **受注管理台帳 & GAS** | `PJ-004_受注管理台帳`: `https://docs.google.com/spreadsheets/d/1SF5dK9Gbv-sYzZ30zjIqdOGveKjpAaLHFCg52-iDsyI/edit?gid=0#gid=0` / `PJ-004_受注管理台帳GAS`: `https://script.google.com/u/0/home/projects/1jYEIhAGf3rLs_DBT8tvncfjJOWOnDjzk6t7CPr8EczlZJq2sb1x3UYp8/edit` / [tools/gas/order_ledger_handler.gs](./tools/gas/order_ledger_handler.gs) | A〜P列・数式ベース・Gmail手動取込み・連絡先URL自動生成まで実装済み | **裏ツール・任意利用として保管** (必須手順から外す) |
| **ローカルツール群** | [tools/make_guide_url.mjs](./tools/make_guide_url.mjs) / [tools/decrypt_client_key.mjs](./tools/decrypt_client_key.mjs) / [tools/generate_case_runbook.mjs](./tools/generate_case_runbook.mjs) / [tools/generate_case_runbook.bat](./tools/generate_case_runbook.bat) | 動作確認済み (単体テスト 11/11 PASS) | **通常運用対象外 (アーカイブ)** (ファイルは残す) |
| **ローカル秘密鍵** | `secrets/guide_signing_secret.txt`, `secrets/notify_key_private.pem` (`secrets/notify_key_public.b64` は未使用) | `.gitignore` 対象・Bitwarden直下に保管済み | **通常運用対象外** (署名・暗号化を停止するため未使用・値は絶対に公開しない) |
| **既存ドキュメント** | [00_PROJECT_CHARTER.md](./00_PROJECT_CHARTER.md) / [01_BACKLOG.md](./01_BACKLOG.md) / [POC_SUMMARY_REPORT.md](./POC_SUMMARY_REPORT.md) / [SERVICE_OPERATIONS_RUNBOOK.md](./SERVICE_OPERATIONS_RUNBOOK.md) | Sprint 002 時点の記録 | **Sprint 003 確定内容へ更新済** |

### 2-3. 守るべき制約・原則 (Sprint 003 更新版)
- **誠実開示**: `*.pages.dev` 利用時は完全0円だが、独自ドメイン利用時の取得・更新実費 (年1,500〜2,000円程度) は顧客負担であることを明記する。
- **無料枠上限の事前説明**: Resend 無料枠上限 (月3,000通 / 1日100通)、GAS `MailApp` 上限 (裏対応時: 1日100通 / 通知+自動返信で実質50件)、サイトの更新・公開回数: 月500回まで無料 (閲覧数・アクセス数は無制限無料) を開示する。
- **プラットフォーム規約遵守**: ココナラ・ランサーズ等の外部連絡誘導・直接取引禁止ルールを遵守する (ココナラはトークルーム完結、ランサーズは仮払い完了後着工、BOOTHは購入後自動DLファイルからメール1通で受取)。
- **認証情報・仮パスワード預かり方針 (Sprint 003 改定)**:
  - **Cloudflare / Resend**: 原則パスワードは預からず (**Googleログイン可**)、依頼様に新規登録ついでに `higash2026@gmail.com` をメンバー招待 (Cloudflare: `Administrator` / Resend: `Settings → Team → Invite`) してもらい、納品後に削除してもらう。
  - **ドメイン管理会社 (独自ドメイン利用時のみ)**: **作業中だけ仮PWを預かる**。DNSレコード設定は作業者が一括代行し、**納品後に必ず依頼様で本パスワードへ変更**してもらう (作業者側も Bitwarden 案件フォルダから削除)。

---

## 3. 確定した再設計方針 (PO確定: 2026-12-21)

### PO-1: 商品プラン・価格・技術構成の単純化
- **商品名 / タイトル**: `ランニングコスト0円サイト構築します(HTML持込OK / ゼロから制作の丸投げ可)`
- **価格・2択構成** *(ブログで自力構築の無料手順を公開したうえで、時間を買いたい層へ提供する単価優先モデル)*:
  - **本体 (主軸)**: HTML持込・ランニングコスト0円サイト構築代行 — **68,000円 (税込)** *(表は静的HTMLデータ持込前提。既存サイトURLからの移行は、相談された時だけ裏対応)*
  - **有料オプション (1個のみ)**: ゼロからLP制作丸投げ — **+30,000円** (計 **98,000円 (税込)**)
  - 従来の細かいオプション表 (`OP-2〜14`) は廃止し、独自ドメイン接続等も標準対応範囲に統合 (範囲外は個別見積)。
- **標準技術構成 (Resend 1本統一) と GAS 裏対応の切り分け**:
  | ドメイン | お客様[消費者]へのサンクス自動返信 | 採用する仕組み | 扱い |
  | :--- | :---: | :--- | :---: |
  | **独自ドメインあり** | 不要 | Resend のみ (GAS不要) | **標準** |
  | **独自ドメインあり** | 必要 | Resend のみ (`RESEND_FROM_EMAIL` + `ENABLE_AUTOREPLY=true` / GAS不要) | **標準** |
  | **`*.pages.dev`** | 不要 | Resend のみ (`onboarding@resend.dev` / 管理者通知のみ) | **標準** |
  | **`*.pages.dev`** | 必要 | **GAS が必要** (Resend不要 / 依頼様Google承認操作3分前提 / 1日実質50件) | **裏対応 (相談時のみ)** |
  - ※スプレッドシート (`Inquiries`) 自動記録の要望も裏対応として GAS で受ける。

### PO-2: 販売チャネル再選定 (3チャネル採用・2チャネル不採用)
| チャネル | 採否 | 受注者手数料 | 手取り目安 (68,000円 / 98,000円) | 役割・選定理由 |
| :--- | :---: | :--- | :---: | :--- |
| **ココナラ** *(開設済)* | **採用** | 一律 **22% (税込)** | 53,040円 / 76,440円 | 検索流入の主戦場①。個人事業主・小規模店舗向け。トークルーム完結・ZIP添付100MB迄可 |
| **ランサーズ (パッケージ)** *(未開設)* | **採用** | 一律 **19.8% (税込)** *(2026/12改定)* | 54,536円 / 78,596円 | 検索流入の主戦場②。法人・中堅寄り。仮払い後着工・ZIP添付100MB迄可・NDAマーク活用可 |
| **BOOTH** *(開設済)* | **採用** | **5.6% + 45円** *(2025/10改定)* | 64,147円 / 92,467円 | ブログ・SNS経由の低手数料直販窓口。メッセージZIP添付不可のため `はじめに.pdf` からメール1通受取 |
| **クラウドワークス** | 不採用 | 段階制 (10万以下22%) | - | 本体に出品・パッケージ機能なし / 関連のスキルEC「PARK」も終了済のため |
| **MENTA** | 不採用 | 20%税別 (実質約22%+振込300円) | - | 単発相場 (1,000〜5,000円) が低く、単価優先方針に合わないため |

### PO-3: 購入〜Cloudflare着手までの最小受注フローと既存資産整理
- **依頼様の事前作業 (2点のみ)**: ①Cloudflare 新規登録 (Googleログイン可) + `higash2026@gmail.com` を `Administrator` 招待、②Resend 新規登録 (Googleログイン可) + `Settings → Team → Invite` から `higash2026@gmail.com` をメンバー招待。
- **購入時の一括回収4項目**:
  1. 問い合わせ通知先メールアドレス (Resend 登録アドレスと同一 / パスワード共有不要)
  2. 希望サイト英語名 (URL用 例: `tanaka-salon`)
  3. 持ち込みHTML一式 (ZIP) *(※Option時は原稿・画像)*
  4. 独自ドメイン希望時のみ: ドメイン名 + ドメイン管理会社のログインID/仮PW *(納品後に本PWへ変更必須)*
- **チャネル別受取経路**:
  - ココナラ: トークルーム完結 (添付100MB迄) / 外部URL誘導なし
  - ランサーズ: 仮払い完了確認後にメッセージボードで受取 (添付100MB迄)
  - BOOTH: 自動DL固定ファイル `はじめに.pdf` の案内に従い、窓口メール (`higash2026@gmail.com`) へ「BOOTH注文番号 + 上記4項目 + HTML ZIP添付」を1通で送信
- **不採用方式**: 「作業者側または依頼様側で新規Gmail作成→完了後引き渡し」は、GoogleのSMS番号回数上限・別IPログインブロックリスクが高いため不採用。
- **既存資産整理**: 署名URL・暗号化APIキー通知・ローカル復号・個別HTML手順書生成は必須手順から外し、アーカイブ扱いとする。GAS顧客フォームと受注管理台帳GASは削除せず裏対応・任意利用ツールとして保管する。

---

## 4. Sprint Backlog (PO確認・決定チェックリスト & Devタスク)

### 🔴 PO確認・決定チェックリスト (あなたのアクション)
- [x] **PO-1 (プラン構成確定)**: 「本体 `68,000円` (HTML持込・ランニングコスト0円サイト構築代行) + Option `+30,000円` (ゼロからLP制作丸投げ / 計 `98,000円`)」の2択構成、および Resend 標準 / GAS 裏対応の切り分けを確定 *(2026-12-21)*
- [x] **PO-2 (販売チャネル選定)**: ココナラ / ランサーズ (パッケージ) / BOOTH の3チャネルを採用、クラウドワークス / MENTA を不採用として確定 *(2026-12-21)*
- [x] **PO-3 (初回やり取りフロー確定)**: Cloudflare・Resend ともに GoogleログインOK + メンバー招待 (`higash2026@gmail.com` / 納品後削除)、仮PW預かりは独自ドメイン利用時のドメイン管理会社のみ (納品後PW変更)、購入時4項目一括回収、および既存資産の扱い (残す / 裏対応保管 / アーカイブ) を確定 *(2026-12-21)*

### Devタスク (`PBI-007`)
- [x] [調査] クラウドワークス (スキルマーケット有無・PARK終了)・ランサーズ (2026/12手数料改定)・ココナラ・MENTA・BOOTH の規約 / 手数料 / 出品形式 / 相場を比較整理完了 *(2026-12-21)*
- [x] [設計] 「本体 `68,000円` + Option `+30,000円`」の商品案と、Resend 標準 / GAS 裏対応の技術切り分けを確定 *(2026-12-21)*
- [x] [運用簡略化] 購入〜Cloudflare着手までを最小化した3チャネル別受注フローと、既存資産の整理一覧を確定 *(2026-12-21)*
- [x] [反映] 確定内容を [SERVICE_OPERATIONS_RUNBOOK.md](./SERVICE_OPERATIONS_RUNBOOK.md) / [01_BACKLOG.md](./01_BACKLOG.md) / [00_PROJECT_CHARTER.md](./00_PROJECT_CHARTER.md) / [POC_SUMMARY_REPORT.md](./POC_SUMMARY_REPORT.md) へ反映完了 *(2026-12-21)*

---

## 5. 作業ログ・参考ソース
- 2026-12-21 (追記): Resend の「GoogleログインNG・仮PW作成必須」は顧客側の壁になるため、案① (**Cloudflare・Resend ともに GoogleログインOK + メンバー招待 / 納品後削除、仮PW預かりは独自ドメイン管理会社のみ**) へ切替決定し、`SERVICE_OPERATIONS_RUNBOOK.md`・`sprint-003.md`・`00_PROJECT_CHARTER.md`・`01_BACKLOG.md` を更新 (`PBI-003b` で Resend 無料枠招待・APIキー発行・解除の実機確認も実施予定)。
- 2026-12-21 (完了): PO との協議により `PO-1`〜`PO-3` を確定。実コード `poc/functions/api/contact.js` の環境変数名を確認し、`SERVICE_OPERATIONS_RUNBOOK.md` の旧記載 (`FROM_EMAIL`) を実際のコード仕様 (`RESEND_FROM_EMAIL` / `ENABLE_AUTOREPLY="true"`) へ合わせて是正したうえで、関連ドキュメント5ファイル (`sprint-003.md`, `SERVICE_OPERATIONS_RUNBOOK.md`, `01_BACKLOG.md`, `00_PROJECT_CHARTER.md`, `POC_SUMMARY_REPORT.md`) を更新し、クローズ。
- 2026-12-21: [sprint-002.md](./sprint-002.md) クローズに伴い新規起票。

---

## 6. 学びとふりかえり (Review, Learn & KPT)
- **判定**: 完了 (再設計方針確定・ドキュメント反映完了 → 次フェーズは `PBI-003b` 最小3項目検証 `V-03`〜`V-05` と `PBI-004` 3チャネル出品準備)
- **できたこと / 得られた学び**:
  - クラウドワークスのスキルマーケット不在 (PARK終了済) や MENTA の低単価相場、ランサーズの手数料改定 (2026/12〜19.8%)、BOOTH メッセージのZIP添付不可仕様を踏まえた現実的な3チャネル構成を確定できた。
  - **Cloudflare・Resend ともに GoogleログインOK + メンバー招待** としたことで、顧客のパスワード作成の壁をゼロにしつつ、暗号化通知・復号・署名URL・個別HTML生成の運用負荷も解消できた (仮PW預かりは独自ドメイン利用時のドメイン管理会社のみ)。
  - 「Resend 1本を標準、GAS は `*.pages.dev` 自動返信またはシート記録の相談時のみ裏対応」という明確な線引きができた。
  - `poc/functions/api/contact.js` との突き合わせで、手順書の環境変数名漏れ (`RESEND_FROM_EMAIL` / `ENABLE_AUTOREPLY`) を本番前に発見・是正できた。
- **Keep / Problem / Try**:
  - Keep: ランニングコスト0円技術基盤 (`Cloudflare Pages + Turnstile + Resend`)、実稼働デモ (`get-the-gap.pages.dev`)、既存資産を消さずに裏対応/アーカイブとして活かす判断。
  - Problem: Sprint 002 で手順書・ツール側が肥大化し、コードの環境変数名と手順書にズレが生じていた。
  - Try: 次スプリントでは出品前検証を `V-03`〜`V-05` の3点だけに絞り込み、最速で3チャネル出品キット (`PBI-004`) と初受注テストへ進む。
