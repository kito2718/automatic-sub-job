# Sprint 001: [PJ-004] ランニングコスト0円LPサイト 技術検証 (PoC)

- **期間**: 2026-12-07 〜 2026-12-14 (1週間目安)
- **ステータス**: 進行中 (`PO-1`〜`PO-5` 技術検証完了: `https://get-the-gap.pages.dev` にて Cloudflare Pages + Turnstile + Resend 通知メール受信まで実証済 → 招待解除テスト & ココナラ競合調査待ち)
- **Sprint Goal (このスプリントで達成する目的)**: まず **Cloudflare完結型 (Cloudflare Pages + Pages Functions + Turnstile + Resend)** を優先検証し、パスワード預かりなし (メンバー招待＋`wrangler`代理公開) で「月額維持費0円LP」がエラーなく通電・納品できることをクラウド実環境で確認する (GAS連携型の採否は検証後に判断)。

---

## 1. 仮説 (Hypothesis)
「ビルド不要の静的 HTML/CSS/JS テンプレートと、Cloudflare完結型 (`Pages Functions + Turnstile + Resend`) 構成を用いれば、お客さんに複雑な Google/GAS 設定をさせずに、初期投資・月額維持費0円の商用LP＋問い合わせ通知を代理構築して安全に引き渡せるはずだ」

---

## 1-2. サービス提供プランの結論整理

### 結論 (2026-12-09 時点)
- **今回 (`https://get-the-gap.pages.dev`) で本番通電・メール受信まで実証完了** (Cloudflare完結 / GASなし / 独自ドメインなし / 運営者通知メールあり)。
- **対応範囲の方針**:
  - **プラン① (基本)** と **プラン② (独自ドメイン＋自動返信オプション)** は同じ Cloudflare 完結基盤でそのまま対応可能 (あとから プラン① ⇔ プラン② の切り替えも可)。
  - **プラン③ (旧・技術パターンA: GAS＋スプレッドシート連携)** はPoCコード (`poc/gas/contact_form_handler.gs`) 自体は実装・テスト済みですが、お客さん側のGoogle作業負担が大きいため **商品メニューに含めるか (特注オプションにするか/見送るか) は現在 PO にて検討中 (未確定)** です。

| 比較項目 | **プラン①: Cloudflare完結・基本**<br>*(★今回実証済み / 旧技術パターンB・独自ドメインなし)* | **プラン②: Cloudflare完結・独自ドメイン**<br>*(有料オプション候補 / 旧技術パターンB・独自ドメインあり)* | **プラン③: GAS連携型**<br>*(保留・特注オプション検討中 / 旧技術パターンA)* |
| :--- | :--- | :--- | :--- |
| **ひとことで言うと** | Google作業ゼロ ＋ 運営者通知あり *(客への自動返信なし)* | Google作業ゼロ ＋ 独自ドメイン ＋ **客への自動返信あり** | Google作業あり ＋ スプレッドシート自動一覧記録 ＋ **客への自動返信あり** |
| **LP本体の置き場** | Cloudflare Pages (月額0円) | Cloudflare Pages (月額0円) | Cloudflare Pages (月額0円) |
| **問い合わせを受け取る裏方** | Cloudflare Pages Functions + Resend | Cloudflare Pages Functions + Resend (`Domains`認証追加) | Google Apps Script (GAS) ＋ スプレッドシート |
| **月額維持費** | **0円** | **0円** *(ドメイン実費のみ年1,500〜2,000円程度)* | **0円** *(独自ドメイン希望時のみ年額実費)* |
| **公開のやり方** | 制作者が `wrangler` コマンドで代理公開 | 制作者が `wrangler` コマンドで代理公開 (+DNS設定代行) | フォルダをドラッグ&ドロップするだけ *(静的ファイルのみ)* |
| **お客さんのGoogle作業** | **不要** (CloudflareとResendのみ) | **不要** (Cloudflare・Resend・ドメイン設定) | **必須** (スプレッドシート作成＋GAS権限承認) |
| **問い合わせが届くと?** | **運営者の普段のGmail等へ即時通知** (`Reply-To`付で返信可) | 運営者への即時通知 ＋ **送信者(客)への自動返信メール** | スプレッドシート自動一覧記録 ＋ 運営者通知 ＋ 自動返信 |
| **メール送信の無料上限** | 月 **3,000通** / 1日 **100通** まで | 月 **3,000通** / 1日 **100通** まで | 1日 **100通** まで (`MailApp`) |
| **プラン間の変更可否** | プラン① ⇔ プラン② ⇔ プラン③ へ後から変更可 *(LP本体のHTML/CSSデザインは共通のまま裏方だけ差替可)* | 同左 | 同左 |
| **現在のステータス** | **本番実証完了 (主力予定)** | **追加検証・オプション設計待ち** | **検討中 (採否をPO判断待ち)** |

---

## 2. Sprint Backlog (調査・実装タスク)

### ~~Dev作業・PoC構築 (`PBI-001`)~~ 完了
- [x] ~~[設計・実装] Cloudflare Pages そのまま公開可能な静的LPテンプレート作成 (`poc/public/index.html`, `styles.css`, `form.js`)~~
- [x] ~~[設計・実装] Cloudflare Turnstile 検証・スプレッドシート記録・`MailApp` 通知対応 GAS バックエンド作成 (`poc/gas/contact_form_handler.gs`)~~
- [x] ~~[設計・実装] パターンB: Google不要の Cloudflare Pages Functions + Resend バックエンド作成 & `form.js` 両対応化 (`poc/functions/api/contact.js`, `poc/public/form.js`)~~
- [x] ~~[テスト] Node 標準テスト (`node:test`) による両バックエンド・バリデーション・Resend自動返信ガードの自動検証 (`poc/tests/test_lp_form.mjs`)~~
- [x] ~~[ドキュメント] クラウド実環境デプロイ手順 & パターンA/B比較・引き渡し手順書の整備 ([`poc/POC_SUMMARY_REPORT.md`](./poc/POC_SUMMARY_REPORT.md) ※2026-12-13 `DEPLOYMENT_AND_HANDOVER_GUIDE.md` から改称)~~
- [x] ~~[ドキュメント] 2026年最新UI対応の商用公開・引き渡し実戦手順書作成 ([`SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md))~~

### ~~🔴 PO実環境検証チェックリスト (`PBI-002` / Cloudflare完結型・あなたのアクション)~~ 完了
*~~(詳細手順は最新の実戦版 [`SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) または [`poc/POC_SUMMARY_REPORT.md`](./poc/POC_SUMMARY_REPORT.md) を参照してください)~~*

#### ~~PO作業の目的・全体像 (なぜこの順番でやるのか?)~~

| 番号 | ひとことで言うと | 何のためにやるのか? |
| :--- | :--- | :--- |
| ~~**PO-1**~~ | ~~**代理作業できる環境を開通させる**~~ | ~~お客さんのパスワードを預からず、Cloudflare の「メンバー招待」だけでこちらからサイト公開できるようになるかを本番同様に試すため (**完了済**)。~~ |
| ~~**PO-2**~~ | ~~**LP画面をネットに公開して「住所(URL)」を決める**~~ | ~~スパム対策の設定には「どのURLのサイトを守るか」の登録が必要なため、まず中身を公開して `https://xxx.pages.dev` のURLを確定させる~~。 |
| ~~**PO-3**~~ | ~~**スパム対策の「合鍵」を発行する**~~ | ~~迷惑ボットの大量送信を防ぐ無料機能 (`Turnstile`) の鍵を2本発行する (`Site Key` = 表のLP画面に貼る鍵 / `Secret Key` = 裏方に隠す鍵)。~~ |
| ~~**PO-4**~~ | ~~**メール送信の裏方 (Resend) を準備する**~~ | ~~お客さんのスマホ/Gmailへ通知メールを届ける送信エンジン (無料枠: 月3,000通) と APIキーを用意する。~~ |
| ~~**PO-5**~~ | ~~**「表(LP)」と「裏方(Resend)」を繋いでテスト送信する**~~ | ~~表のHTMLに鍵と送信先 (`/api/contact`) を入れ、コマンド (`wrangler`) で再公開。実際に送信してスマホ/Gmailへ通知が届くことを通電確認する。~~ |
| ~~**PO-6**~~ | ~~**納品完了 (招待解除) と次フェーズ判断**~~ | ~~お客さん役の画面から開発者役の招待を削除して安全な納品完了を再現し、ココナラ競合調査 (`PBI-003`) へ進む。~~ |

#### ~~作業チェックリスト~~ 完了
- [x] ~~**PO-1**: お客さん役 (`tokuoshi2011@gmail.com`) で Cloudflare 無料アカウントを作成し、開発者役 (`higash2026@gmail.com`) を `Administrator` で招待して承認・開通させる *(2026-12-08 完了)*~~
- [x] ~~**PO-2**: 開発者役から Cloudflare Pages へ実サイト (`PJ-006: Get the Gap`) を `wrangler` Direct Upload で公開し、`https://get-the-gap.pages.dev` の正常稼働を確認する *(2026-12-09 完了)*~~
- [x] ~~**PO-3**: Cloudflare 管理画面で Turnstile ウィジェット (`ウィジェットを手動で追加` / `Managed`) を発行し、公開URLホスト名 (`get-the-gap.pages.dev`) を登録して `Site Key` / `Secret Key` を取得する *(2026-12-09 完了)*~~
- [x] ~~**PO-4**: Resend 無料アカウントを作成し、APIキー (`re_...`) を発行して Bitwarden へ保存する *(2026-12-09 完了)*~~
- [x] ~~**PO-5**: `index.html` に `Site Key` を反映し、Cloudflare 環境変数 (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY` はシークレット / `NOTIFY_EMAIL` はテキスト) を設定後、`npx wrangler pages deploy public` で再デプロイし、実送信→通知メール受信を確認する *(2026-12-09 完了: `https://get-the-gap.pages.dev` にて実証)*~~
- [x] ~~**PO-6**: お客さん役の `Members` 画面から開発者役の招待を削除して納品完了を再現し、所要時間・つまずきを記録してココナラ競合調査 (`PBI-003`) へ進む~~

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・技術メモ
- 2026-12-09: 実戦公開手順書 [`SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) を新規作成 *(※2026-12-13 に `PRODUCTION_DEPLOY_RUNBOOK.md` から改称)*。また「パターンA/B」表記の重複混乱を解消するため **`プラン① (Cloudflare完結・基本 / 実証済)` / `プラン② (独自ドメイン＋自動返信OP)` / `プラン③ (GAS連携・検討中)`** へ名称統一。
- 2026-12-09: **`PO-3`〜`PO-5` 完了 (`PJ-006` 実サイトにて全通電実証)**。実戦で判明した顧客/自分向けマニュアル化の重要ポイント:
  - Turnstile 新UIは「Spin でセットアップ」ではなく右上の白いボタン **「ウィジェットを手動で追加」** を選ぶ。
  - Cloudflare 環境変数の `RESEND_API_KEY` と `TURNSTILE_SECRET_KEY` は必ずタイプ **`シークレット`** で保存し、再デプロイもダッシュボードの「デプロイを作成する」(静的専用) ではなく **`npx wrangler pages deploy public`** を使う (`functions/` を活かすため)。
  - 複数アカウントに所属している場合、PowerShell で `$env:CLOUDFLARE_ACCOUNT_ID` を指定すると狙ったアカウント (お客さん側 vs 自分側) へ確実に公開できる。
- 2026-12-09: `PO-2` 完了。`PJ-006` 実サイト (`https://get-the-gap.pages.dev`) を使い、`npx wrangler pages deploy public --project-name=get-the-gap` (`Create a new project` 選択) で GitHub 連携なしの Direct Upload 本番公開およびリアルタイム動作確認を実証。
- 2026-12-08: `PJ-006` (速報・価格監視サイト) を起票。ダミーLPではなく `PJ-006` の実収益サイト公開・運用を通じて、Cloudflare Pages + Resend の実環境ノウハウと稼働実績を本PJへフィードバックする連携方針を整理。
- 2026-12-08: まず **Cloudflare完結型 (Pages Functions + Resend)** から先行検証を進める方針へ整理 (**GAS連携型を含めるか・見送るかは PO にて継続検討中**)。
- 2026-12-08: `PO-1` 完了。お客さん役 (`tokuoshi2011@gmail.com`) → 開発者役 (`higash2026@gmail.com`) を `Administrator` で招待・承認開通。
- 2026-12-08: Cloudflare アカウント招待の手順: Cloudflare home(https://dash.cloudflare.com/53cfce9fdaf73f5d05171ba5329e175c/home) → Settings → Members → all members → Invite Members
- 2026-12-07: `PJ-004` 憲章・バックログ・スプリント起票。
- 2026-12-07: PoC 実装のポイント整理:
  - `Vercel Hobby` は商用禁止、`GitHub Pages` は商用制約ありのため、2026年時点で商用利用OK・静的帯域無制限の `Cloudflare Pages` を採用。
  - ブラウザから GAS Webアプリへ `fetch` する際、`application/json` だと CORS プリフライト (`OPTIONS`) が発生して GAS 側でエラーになるため、`Content-Type: text/plain;charset=utf-8` で JSON 文字列を送る実装で回避。
  - GAS エンドポイント未設定時はローカルで安全にモック送信動作を確認できるようフォールバック実装済み。

### 実験・計測結果
- **自動テスト (`node --test`)**: 2026-12-07 実施 (`poc/tests/test_lp_form.mjs` **11/11 PASS** / パターンA・B両ロジック検証済み)
- **クラウド実環境通電 (`PBI-002`)**:

| 確認項目 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| Cloudflare 2アカウント招待 (`PO-1`) | パスワード共有なしで代理権限開通 | **完了 (2026-12-08)** | `Administrator` 権限で `Active` 確認 |
| Cloudflare Pages LP公開 (`PO-2`) | エラーなくHTTPS表示 | **完了 (2026-12-09)** | `https://get-the-gap.pages.dev` 稼働確認 (GitHub非連携 Direct Upload) |
| Pages Functions + Resend 疎通 (`PO-5`) | `/api/contact` 送信→メール受信 | **完了 (2026-12-09 / メール受信確認済)** | Turnstile + Resend (Secret設定) + `wrangler` 再デプロイで実証 |
| 招待解除・納品再現 (`PO-6`) | 権限削除で安全に引き渡し完了 | 未実施 | |
| 月額ランニングコスト | 0円 | **0円 (実証済)** | 独自ドメイン希望時のみ年額実費 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue (継続)` / `Pivot (改善・方針転換)` / `Archive (撤退・学び完了)`
- **できたこと / 得られた学び**:
  - *(実環境検証後に記入)*
- **Keep / Problem / Try**:
  - Keep:
  - Problem:
  - Try:
