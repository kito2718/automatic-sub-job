# PJ-004 PoC 検証まとめ

検証一覧の各項目について、実現性と工数と手順をまとめます。
その結果は、本体内容に含めるかオプションにするかの検討材料にします。
ローカルのPC上で完結せず、本番と同じインターネット上の無料枠を使ってテストします。

- **確立済みの本番公開・納品手順書**: [`./SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md)
- **競合調査・価格/オプション設計**: [`./sprint-002.md`](./sprint-002.md)

---

## 1. PoC 検証一覧表 (実現性・工数・本体/OP採否サマリー)

| ID | 検証項目 | 本番ネット無料枠でのテスト対象 | 実現性 | 実測工数 | 本体 / OP 採否 | ステータス |
| :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| ~~**`V-00`**~~ | ~~**Cloudflare Pages LP一式**~~<br/>~~*(Pages + Functions + Turnstile + Resend + 代理公開/解除)*~~ | ~~実サイト [`get-the-gap.pages.dev`](https://get-the-gap.pages.dev) にて本番通電・通知メール受信・招待解除/再招待復帰を実証~~ | ~~**◎**~~ | ~~基盤構築済 *(案件あたり設定約20〜30分)*~~ | ~~**標準基盤** *(Sprint 003 確定)*~~ | ~~**完了 (2026-12-13)**~~ |
| ~~**`V-01`**~~ | ~~**アカウント作成・メンバー招待の顧客向け説明ページ**~~ | ~~ガイド (`src/client-guide/index.html`) を Cloudflare Pages 無料枠へ公開し、スマホ/PC実機・PDF保存を確認~~ | ~~**◎**~~ | ~~案内 **約1分/件** *(画像15枚・PC/スマホ確認済)*~~ | ~~**簡易ガイドPDF元データとして流用** *(署名URL・暗号化通知はアーカイブ)*~~ | ~~**完了 (2026-12-14)**~~ |
| ~~**`V-02`**~~ | ~~**GAS+スプレッドシート連携 (サンクス自動返信)**~~ | ~~実 Google アカウントへ GAS 配備+Cloudflare Pages から CORS 回避送信・シート記録・未確認アプリ警告突破を検証~~ | ~~**◎**~~ | ~~顧客Google作業 **約3分** *(制作者作業約10分・本番4点通電確認済)*~~ | ~~**裏対応 (相談時のみ)** *(`*.pages.dev` 自動返信 or シート記録希望時)*~~ | ~~**完了 (2026-12-15)**~~ |
| ~~**`V-03`**~~ | ~~**内部SEO・高速化+OGP画像/ファビコンのAI半自動生成**~~ | ~~[`pj004-lp-trial.pages.dev`](https://pj004-lp-trial.pages.dev) 上で `JSON-LD`/`sitemap.xml`/`robots.txt`/WebP/OGP/`favicon` 反映&ライブ検証~~ | ~~**◎**~~ | ~~**約5秒/案件** *(スクリプト再利用時 / 初回スクリプト作成込み約3分)*~~ | ~~**本体標準** *(出品前検証クリア)*~~ | ~~**完了 (2026-12-21)**~~ |
| ~~**`V-04`**~~ | ~~**LP制作一式+埋め込み+要相談UIのAI生成タイムトライアル**~~ | ~~ゼロからLP制作 (Option `+30,000円`) 一式+埋め込み+要相談UIを AI 生成→ [`pj004-lp-trial.pages.dev`](https://pj004-lp-trial.pages.dev) 本番公開&計測~~ | ~~**◎**~~ | ~~**約3分** *(生成〜公開・検証まで 2分46秒 / 手戻り修正込み)*~~ | ~~**Option `+30,000円` (計98,000円) 採算◎**~~ | ~~**完了 (2026-12-21)**~~ |
| **`V-05`** | **独自ドメイン接続+Resend DNS認証+自動返信** | Cloudflare Custom Domain + Resend `Domains` (TXT/MX/CNAME) 認証+ `RESEND_FROM_EMAIL` & `ENABLE_AUTOREPLY="true"` 自動返信を実ドメインで通電 | - | *(ロジック単体11/11 PASS)* | **標準仕様** *(初回独自ドメイン案件で検証)* | 保留 (初回独自ドメイン案件/ドメイン取得時に実機確認) |
| **`V-06`** | **アクセス解析 (Search Console+GA4 / CF Analytics)** | Cloudflare Pages 実公開URLでタグ設置・所有権確認・計測発火を確認 | - | *(未計測)* | **保留・個別見積対応** *(Sprint 003)* | 保留 |
| **`V-07`** | **既存サイトからの0円お引っ越し代行** | 公開中サイト (ペライチ/STUDIO/WP等) からAI抽出→静的HTML化→ Cloudflare Pages 公開までの実工数計測 | - | *(未計測)* | **保留・裏対応/個別見積** *(相談時のみ)* | 保留 |
| **`V-08`** | **英語ページ追加 (日英2言語対応)** | 日英2言語+言語切替+`hreflang` を Cloudflare Pages 上で公開確認&実工数計測 | - | *(未計測)* | **保留・個別見積対応** *(Sprint 003)* | 保留 |
| **`V-09`** | **お急ぎ特急納品 (最短3〜5日)** | `V-03`・`V-04` の実測工数と顧客前提条件から成立性・価格を確定 | - | *(算出待ち)* | **保留・個別見積対応** *(Sprint 003)* | 保留 |
| **`V-10`** | **独自ドメインメール受信転送 (Cloudflare Email Routing)** | 実ドメインで Cloudflare Email Routing 無料転送を設定・受信確認し、送信メール箱との境界線を整理 | - | *(未計測)* | **保留・個別見積対応** *(Sprint 003)* | 保留 |

---

## 2. 各検証項目の詳細ログ (`V-01`〜`V-10`)

### ~~V-01: アカウント作成・メンバー招待の顧客向け説明ページ作成~~ *(完了)*
- **検証内容 (本番ネット無料枠でのテスト方法)**: 非エンジニアの顧客がパスワードを預けずに、Cloudflare 無料アカウント作成・メンバー招待 (`Administrator` のみON)・Resend 無料アカウント作成と APIキー (`Sending access`) 発行・納品後のメンバー削除まで自力で迷わず完了できる説明ページを作成する。先に [`./DESIGN.md`](./DESIGN.md) で見た目・ライト/ダーク・法務ルールを確定したうえで、Markdown 正本 ([`./src/client-guide/client-setup-guide.md`](./src/client-guide/client-setup-guide.md)) と [`./src/client-guide/index.html`](./src/client-guide/index.html) に9枚の画像スロット (`images/01_〜09_.png`) を整備し、実画面スクリーンショット配置後に **Cloudflare Pages 無料枠へ実公開したうえで、PC/スマホ実機表示・画像視認性・印刷/PDF保存・案内工数を検証する**。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: **完了 (`2026-12-14` / 本番URL [`https://kito2718-lp-guide.pages.dev/`](https://kito2718-lp-guide.pages.dev/) で全項目確認済・本体標準採用)**
  - 公開・検証結果:
    - Cloudflare Pages 無料枠 (`kito2718-lp-guide` / 16ファイル) へデプロイ完了 (`2026-12-14`)。
    - 実URL [`https://kito2718-lp-guide.pages.dev/`](https://kito2718-lp-guide.pages.dev/) にて、HTML内 **全15枚の画像** 読み込み (HTTP 200 / `.is-missing` 0件)、`#themeBtn` (`auto → light → dark → auto`)、進捗チェック＆リセット、`#copyTemplateBtn`、および PC (`1280x800`)・スマホ (`390x844`) での横はみ出しゼロを確認。
    - [`./DESIGN.md`](./DESIGN.md)・[`./src/client-guide/client-setup-guide.md`](./src/client-guide/client-setup-guide.md)・[`./src/client-guide/index.html`](./src/client-guide/index.html) に実画面スクショ15枚と「2つの無料サービス説明」「準備するもの (Resend 12文字以上・英数記号3種パスワード条件)」「操作サイト別カラー区切り」を反映済み (テスト用アカウントは検証後に後片付け実施)。
  - 実測工数: 案件ごとの案内はガイドURL共有またはPDF送付の **約1分/件** のみ (更新再デプロイも約20秒)。
- **再現手順 (確立済)**:
  1. 受注後、本番公開済みのガイドURL (`https://kito2718-lp-guide.pages.dev/` / `noindex`) またはブラウザの「印刷 / PDF保存」で出力したPDFを、制作者の招待用メールアドレスとあわせてお客様へ送付する。
  2. お客様にガイドの **Step 1〜3** (Cloudflare登録・メール認証 → `Administrator` のみONでメンバー招待 → Resend登録と `Sending access` APIキー発行) を実施してもらい、ガイド内の返信テンプレートで APIキーと通知先メールを共有してもらう。
  3. 制作者が招待を承認し、[`./SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) Phase 3〜6 に沿って構築・公開・テスト送信を完了する。
  4. 納品確認後、お客様にガイドの **Step 4** (`アカウントを管理 → 設定 → Access management → Account members` から制作者を削除) を実施してもらい引き渡し完了。

### ~~V-02: GAS＋スプレッドシート連携 (サンクス自動返信) 実機・手順検証~~ *(完了)*
- **検証内容 (本番ネット無料枠でのテスト方法)**: `poc/gas/contact_form_handler.gs` を実 Google アカウントへ配備し、Cloudflare Pages 無料枠の本番URLから Turnstile 付きでフォーム送信し、CORS回避送信・スプレッドシート (`Inquiries` シート) 自動記録・運営者通知・**送信者向けサンクス自動返信**・顧客側「未確認アプリ警告」突破手順と所要時間を検証する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: **完了 (`2026-12-15` / Cloudflare Pages 無料枠 × 実 Google アカウントで本番4点通電確認済・オプション/条件付対応)**
  - 実機確認結果 (`4/4` 合格):
    1. Turnstile 認証＋`text/plain;charset=utf-8` 送信により、Cloudflare Pages 本番URLから CORS エラーなしで GAS (`doPost`) へ正常到達。
    2. 対象スプレッドシート内にシート名 **`Inquiries`** が初回送信時に自動生成され、6列 (`受付日時` / `お名前` / `メールアドレス` / `屋号・会社名` / `ご相談内容` / `送信元`) で1行記録されることを確認。
    3. 管理者メール宛ての通知受信(`Reply-To` に問い合わせ者アドレス設定)を確認。
    4. 送信者別アドレス宛ての **サンクス自動返信メール** 受信を確認。
  - 実測工数・現場での注意点:
    - 顧客側 Google 操作の実測時間は **約3分** (`コード貼付 → スクリプトプロパティ5項目 → ウェブアプリデプロイ → 未確認アプリ承認`)。単体テストも `11/11 PASS`。
    - 顧客がつまずきやすい3点を確認: ①「新しい説明文」は任意メモでよい旨の明記 / ②未確認アプリ警告が英語表示 (`Go to <プロジェクト名> (unsafe)`) になる点 / ③権限選択画面 (`Select what ... can access`) で Sheets・外部サービス接続・メール送信の **3つすべてにチェック** が必要な点。
    - 無料 Gmail 枠の `MailApp` 上限は **1日100通 (通知＋自動返信で実質50件/日)**。送信元 (`From`) は GAS 配備アカウントになる。
- **再現手順 (確立済 → Runbook 昇格)**:
  - 手順書の正本は [`./SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) 「9. プラン③ (オプション / 条件付): GAS＋スプレッドシート連携＆サンクス自動返信 手動導入手順」へ昇格・記載済み。

### ~~V-03: 内部SEO・高速化＋OGP画像/ファビコンのAI半自動生成~~ *(完了)*
- **検証内容 (本番ネット無料枠でのテスト方法)**: `JSON-LD` / `sitemap.xml` / `robots.txt` / `canonical` / 画像WebP化 / OGP画像 (`1200x630px`) / `favicon` 一式をテンプレート・スクリプト化し、Cloudflare Pages 無料枠へ公開したテストURLで配信・画像サイズ・XML妥当性を検証し、実測工数を記録する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: **完了 (`2026-12-21` / 本番URL [`https://pj004-lp-trial.pages.dev`](https://pj004-lp-trial.pages.dev) で全項目合格・本体標準採用)**
  - 作成ツール: [`./tools/generate_seo_assets.py`](./tools/generate_seo_assets.py) (Python + Pillow / Windows日本語フォント `YuGothB.ttc` 等を自動探索)
  - 生成物・実測サイズ:
    - `assets/ogp.png`: **59.0 KB** (`PNG 1200x630` 実機DL検証OK)
    - `assets/hero.webp`: **21.3 KB** (`WEBP 1200x800` 実機DL検証OK)
    - `assets/feature-1.webp`: **15.4 KB** / `assets/feature-2.webp`: **15.2 KB** (`WEBP 800x540`)
    - `favicon.svg`: **0.4 KB** / `favicon.ico`: **5.3 KB** (16/32/48px) / `apple-touch-icon.png`: **13.6 KB** (180x180)
    - `sitemap.xml`: **0.5 KB** (XMLパースOK・3 URLすべて直接 HTTP 200) / `robots.txt`: **0.1 KB** (HTTP 200)
  - ライブ検証知見:
    - **Cloudflare Pages は `/privacy.html`・`/tokushoho.html` を拡張子なしURL (`/privacy`・`/tokushoho`) へ HTTP `308 Permanent Redirect` する仕様**。`canonical` と `sitemap.xml` は最初から拡張子なしURLにしておくとクローラーに 308 を踏ませず直接 HTTP 200 を返せる (`generate_seo_assets.py` に反映済)。
    - `ogp.png`・`hero.webp`・`feature-1.webp` を画像目視確認済み (初回 `feature-1.webp` の左下バッジ文字はみ出しをテキスト幅自動計算に修正済)。
    - PageSpeed Insights の実スコア計測は未実施 (必要に応じて PO ブラウザで確認)。
- **再現手順 (確立済)**:
  ```powershell
  python tools/generate_seo_assets.py --out-dir <案件フォルダ>/public --base-url https://<公開URL> --site-name "<サイト名>" --tagline "<タグライン>"
  ```

### ~~V-04: LP制作一式＋埋め込み＋要相談UIのAI生成タイムトライアル (`98,000円` 採算確認)~~ *(完了)*
- **検証内容 (本番ネット無料枠でのテスト方法)**: 1ページLP＋レスポンシブ＋定型ページ(最大2P)＋LINE/予約/ソーシャルボタン＋Googleマップ/YouTube埋め込み、および要相談UI (スマホ固定CTA・`tel:`・FAQアコーディオン・カスタム404) を AI で一気通貫生成し、Cloudflare Pages 無料枠へ公開して実作業時間・表示品質・手順を確立する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: **完了 (`2026-12-21` / 本番URL [`https://pj004-lp-trial.pages.dev`](https://pj004-lp-trial.pages.dev) で全項目合格・Option `+30,000円` 計 `98,000円` の採算◎)**
  - 構築先: `poc/trial-lp/` (架空モデル店舗「こもれび整体スタジオ」 / 既存 `poc/functions/api/contact.js` & `poc/public/form.js` を流用)
  - **実測所要時間**: **約3分 (2分46秒: `22:37:35`〜`22:40:21`)** *(SEO生成スクリプト作成・LP一式生成・Cloudflare Pages作成/初回公開・画像バッジ修正・拡張子なしURL最適化・ライブ検証まで含む)*
  - ライブ検証結果 (`13/13` + サブページ + 404 合格 / 単体テスト `11/11 PASS`):
    - `/` (HTTP 200 / 19.6 KB): `JSON-LD` (`LocalBusiness` & `FAQPage`), `canonical`, `og:image 1200x630`, `favicon svg+ico`, `loading="lazy"`, `tel:`, `<details>` FAQ, Google Maps `iframe`, YouTube `iframe`, `mobile-fixed-cta`, `form /api/contact`, `form.js` すべて PASS。
    - `/privacy` (HTTP 200), `/tokushoho` (HTTP 200)。
    - `/non-existent-page-check` (HTTP 404 / カスタム `404.html` 配信確認 OK)。
  - **採算所感**: ベースLP＋定型2P＋カスタム404＋SEO/OGP/WebP一式の初期生成は数分〜十数分で完了し、`98,000円` プランの主な工数は「顧客ヒアリング・素材反映・修正対応」に集中できるため、採算性は非常に高い。
- **再現手順 (確立済)**:
  - `poc/trial-lp/` をモデル雛形として、案件フォルダへ `poc/functions/api/contact.js` と `poc/public/form.js` をコピーし、`tools/generate_seo_assets.py` で SEO/画像アセットを生成したうえで `SERVICE_OPERATIONS_RUNBOOK.md` 手順 `3-2`〜`3-6` に沿って `npx.cmd wrangler pages deploy public` で公開する。

### V-05: 独自ドメイン接続＋Resend DNS認証＋自動返信の実機検証
- **検証内容 (本番ネット無料枠でのテスト方法)**: 実ドメインを用いて Cloudflare Custom Domain 設定 ＋ Resend `Domains` (TXT/MX/CNAME) DNS認証 ＋ `FROM_EMAIL` による送信者向け自動返信メール送信を本番環境で通し検証し、所要時間を計測する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-06: アクセス解析 (Search Console＋GA4 / CF Analytics) 手順確立
- **検証内容 (本番ネット無料枠でのテスト方法)**: Cloudflare Pages 無料枠上の公開URLに対して Search Console 所有権確認・サイトマップ送信および GA4 (または Cloudflare Web Analytics) タグ設置を実機で行い、計測発火と引き渡し手順・所要時間を検証する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-07: 既存サイトからの0円お引っ越し代行 工数検証 → 価格確定
- **検証内容 (本番ネット無料枠でのテスト方法)**: インターネット上で公開されている既存サイト (ペライチ/STUDIO/WordPress等) から AI で内容・画像を抽出して静的HTML化し、Cloudflare Pages 無料枠へ移行公開する実測テストを行い、工数に見合う `OP-8` 価格を確定する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-08: 英語ページ追加 (日英2言語対応) 工数検証 → 価格確定
- **検証内容 (本番ネット無料枠でのテスト方法)**: AI翻訳＋言語切替UI＋`hreflang` / SEOタグ対応のテンプレートを用いて日英2言語LPを生成し、Cloudflare Pages 無料枠へ公開確認して実測工数から `OP-11` 価格を確定する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-09: お急ぎ特急納品 (最短3〜5日) の成立性・価格確定
- **検証内容 (本番ネット無料枠でのテスト方法)**: `V-03`・`V-04` の実測工数と顧客レスポンス前提条件 (素材支給即納時のみ等) を踏まえ、無理のない特急条件と `OP-12` 価格を確定する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-10: 独自ドメインメール受信転送 (Cloudflare Email Routing) 手順・境界線検証
- **検証内容 (本番ネット無料枠でのテスト方法)**: 実ドメインで Cloudflare Email Routing による無料受信転送設定・実メール受信テストを行い、所要時間と「送信もできるメール箱 (Google Workspace等) との境界線案内」を確立する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

---

## 3. 基盤PoC (完了済 `V-00`) の技術知見・無料枠仕様リファレンス

*(※確立済みの本番公開・納品手順の本体は [`./SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) に集約しています。以下は基盤PoCの仕様・技術メモです。)*

### 3-1. 3プランと無料枠上限 (2026年時点の確認値)
本 PoC では、`poc/public/form.js` が設定されたエンドポイント (`/api/contact` vs GAS URL) を自動判別して切り替えられます。

| 比較項目 | **プラン①: Cloudflare完結・基本** *(実証済 `V-00`)* | **プラン②: Cloudflare完結・独自ドメイン** *(`OP-2`)* | **プラン③: GAS連携型** *(条件付本体)* |
| :--- | :--- | :--- | :--- |
| **月額固定費** | **0円** | **0円** *(ドメイン年額実費のみ)* | **0円** *(独自ドメイン時のみ年額実費)* |
| **顧客側のGoogle作業** | **不要** | **不要** | **必要** (シート＋GAS承認操作) |
| **問い合わせの保存** | メール受信のみ | メール受信のみ | **スプレッドシートへ自動蓄積** |
| **無料枠の上限** | Resend **月3,000通・日100通** / Functions 10万req/日 | 同左 | `MailApp` **100通/日** / `UrlFetch` 2万回/日 |
| **Pages デプロイ方法** | **Wrangler CLI (`npx wrangler pages deploy`)** 必須 *(ドラッグ&ドロップ不可)* | 同左 | 管理画面ドラッグ&ドロップまたは Wrangler |
| **送信先・自動返信** | `onboarding@resend.dev` 固定・**Resend登録アドレス宛のみ送信可** | 独自ドメインDNS認証により **客への自動返信可** | 送信先制約なし (**客への自動返信可**) |

| 共通コンポーネント | 採用サービス | 月額固定費 | 無料枠の上限・注意点 |
| :--- | :--- | :---: | :--- |
| **Webホスティング** | Cloudflare Pages | **0円** | 商用利用OK、静的転送量・リクエスト無制限 (閲覧数・アクセス数は無制限無料)、サイト更新・公開 (ビルド) 月500回まで無料、独自ドメイン最大100 |
| **スパム対策** | Cloudflare Turnstile | **0円** | 認証リクエスト無制限、ウィジェット最大20個/アカウント |
| **ドメイン (任意)** | `*.pages.dev` サブドメイン | **0円** | 独自ドメイン (`example.com` 等) を使う場合のみ年1,500〜2,000円程度が実費 |

### 3-2. ローカル事前テスト (コード単体確認)
```powershell
node --test "01_projects/PJ-004_zero-cost-lp-service/poc/tests/test_lp_form.mjs"
```

### 3-3. 実装済みの技術的落とし穴と対策
1. **CORS プリフライト (`OPTIONS`) エラー (GAS連携時)**:
   - GAS Webアプリはブラウザからの `Content-Type: application/json` によるプリフライトリクエストを正常処理できないため、`poc/public/form.js` では `Content-Type: text/plain;charset=utf-8` として JSON 文字列を送信し、GAS 側で `JSON.parse(e.postData.contents)` して回避しています。
2. **GAS のコールドスタート (1〜3秒待ち)**:
   - 送信ボタンを連打されないよう、送信中はボタンを無効化 (`disabled`) して「送信中...」を表示する制御を実装済みです。
3. **メール送信上限 (1日100通) 超過時の安全策 (GAS連携時)**:
   - `MailApp.getRemainingDailyQuota()` チェックと `try/catch` 分離により、メール上限到達時もスプレッドシート記録が失敗しない設計にしています。
4. **`V-02` (GAS) 実機検証時の最小配備メモ (`poc/gas/contact_form_handler.gs`)**:
   - スプレッドシートの `拡張機能 → Apps Script` へ貼付し、スクリプトプロパティ (`SPREADSHEET_ID`, `NOTIFY_EMAIL`, `TURNSTILE_SECRET_KEY`) を設定後、`ウェブアプリ (実行: 自分 / アクセス: 全員)` でデプロイし、発行URLを `index.html` の `data-gas-endpoint` へ反映して本番ネット経由で疎通確認します。
