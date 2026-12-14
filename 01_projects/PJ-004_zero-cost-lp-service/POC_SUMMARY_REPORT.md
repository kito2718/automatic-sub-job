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
| **`V-00`** | **Cloudflare Pages LP一式**<br/>*(Pages + Functions + Turnstile + Resend + 代理公開/解除)* | 実サイト [`get-the-gap.pages.dev`](https://get-the-gap.pages.dev) にて本番通電・通知メール受信・招待解除/再招待復帰を実証 | **◎** | 基盤構築済 *(案件あたり設定約20〜30分)* | **枠①・枠② 標準基盤** | **完了 (2026-12-13)** |
| **`V-01`** | **アカウント作成・メンバー招待の顧客向け説明ページ** | ガイド (`src/client-guide/index.html`) を Cloudflare Pages 無料枠へ公開し、スマホ/PC実機・PDF保存を確認 | **○** *(見込)* | 顧客案内 **約1分/件** *(実画面スクショ9枚＋日本語化補足1枚を撮影/モザイク/赤枠加工済・MD/HTML同期完了 → Pages公開確認待ち)* | **本体標準** | **実画面スクショ10枚配置＆UI表記同期済 (Cloudflare Pages 公開・実機表示確認待ち)** |
| **`V-02`** | **GAS＋スプレッドシート連携 (サンクス自動返信)** *(プラン③)* | 実 Google アカウントへ GAS 配備＋Cloudflare Pages から CORS 回避送信・シート記録・未確認アプリ警告突破を検証 | - | *(未計測)* | **本体標準 (条件付)** *(顧客自力Google設定時のみ)* | 未着手 |
| **`V-03`** | **内部SEO・高速化＋OGP画像/ファビコンのAI半自動生成** | Cloudflare Pages 上で `JSON-LD`/`sitemap.xml`/`robots.txt`/WebP/OGP/`favicon` 反映＆ PageSpeed・OGP確認 | - | *(未計測)* | **本体標準** | 未着手 |
| **`V-04`** | **LP制作一式＋埋め込み＋要相談UIのAI生成タイムトライアル** | 枠②一式＋マップ/動画埋め込み＋要相談UI (固定CTA/`tel:`/FAQ/404) を AI 生成→ Cloudflare Pages 本番公開して時間計測 | - | *(未計測)* | **枠②本体 / 一部要相談** *(75,000円採算確認)* | 未着手 |
| **`V-05`** | **独自ドメイン接続＋Resend DNS認証＋自動返信** | Cloudflare Custom Domain ＋ Resend `Domains` (TXT/MX/CNAME) 認証＋ `FROM_EMAIL` 自動返信を実ドメインで通電 | - | *(未計測)* | **`OP-2` (+10,000円)** | 未着手 |
| **`V-06`** | **アクセス解析 (Search Console＋GA4 / CF Analytics)** | Cloudflare Pages 実公開URLでタグ設置・所有権確認・計測発火を確認 | - | *(未計測)* | **`OP-7` (+10,000〜15,000円)** | 未着手 |
| **`V-07`** | **既存サイトからの0円お引っ越し代行** | 公開中サイト (ペライチ/STUDIO/WP等) からAI抽出→静的HTML化→ Cloudflare Pages 公開までの実工数計測 | - | *(未計測)* | **`OP-8` (工数検証後確定)** | 未着手 |
| **`V-08`** | **英語ページ追加 (日英2言語対応)** | 日英2言語＋言語切替＋`hreflang` を Cloudflare Pages 上で公開確認＆実工数計測 | - | *(未計測)* | **`OP-11` (工数検証後確定)** | 未着手 |
| **`V-09`** | **お急ぎ特急納品 (最短3〜5日)** | `V-03`・`V-04` の実測工数と顧客前提条件から成立性・価格を確定 | - | *(算出待ち)* | **`OP-12` (工数検証後確定)** | 未着手 |
| **`V-10`** | **独自ドメインメール受信転送 (Cloudflare Email Routing)** | 実ドメインで Cloudflare Email Routing 無料転送を設定・受信確認し、送信メール箱との境界線を整理 | - | *(未計測)* | **別途相談 (`OP-2`関連)** | 未着手 |

---

## 2. 各検証項目の詳細ログ (`V-01`〜`V-10`)

### V-01: アカウント作成・メンバー招待の顧客向け説明ページ作成
- **検証内容 (本番ネット無料枠でのテスト方法)**: 非エンジニアの顧客がパスワードを預けずに、Cloudflare 無料アカウント作成・メンバー招待 (`Administrator` のみON)・Resend 無料アカウント作成と APIキー (`Sending access`) 発行・納品後のメンバー削除まで自力で迷わず完了できる説明ページを作成する。先に [`./DESIGN.md`](./DESIGN.md) で見た目・ライト/ダーク・法務ルールを確定したうえで、Markdown 正本 ([`./src/client-guide/client-setup-guide.md`](./src/client-guide/client-setup-guide.md)) と [`./src/client-guide/index.html`](./src/client-guide/index.html) に9枚の画像スロット (`images/01_〜09_.png`) を整備し、実画面スクリーンショット配置後に **Cloudflare Pages 無料枠へ実公開したうえで、PC/スマホ実機表示・画像視認性・印刷/PDF保存・案内工数を検証する**。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: **`DESIGN.md`・MD/HTML・実画面スクリーンショット10枚 (`001_change_jp.png`＋`01_〜09_.png`) 撮影・モザイク・赤枠加工・UI表記同期完了 (`2026-12-14`) / Cloudflare Pages 実機公開確認待ち**
  - 整備成果物:
    - [`./DESIGN.md`](./DESIGN.md): `src/client-guide/index.html` の見た目ベース＋`PJ-006/DESIGN.md` 準拠ルール (ライト基本＋OS自動ダーク＆手動切替、FOUC防止、9枚画像スロット仕様、法務・誠実表記チェック) を明文化。
    - [`./src/client-guide/client-setup-guide.md`](./src/client-guide/client-setup-guide.md) & [`./src/client-guide/images/README.md`](./src/client-guide/images/README.md): 実機確認で取得した Cloudflare / Resend の正確な UI ラベルへ更新し、実画面スクショ `01_〜09_.png` (個人情報・APIキーモザイク＋赤枠強調済み)＋[`./src/client-guide/001_change_jp.png`](./src/client-guide/001_change_jp.png) を配置完了。
    - [`./src/client-guide/index.html`](./src/client-guide/index.html): `DESIGN.md` 準拠＆実画面日本語 UI ラベル・補助SVG・10枚のスクショ参照を同期完了 (テスト用 Resend APIキーは撮影直後に `Delete API key` で即時失効済み)。
  - 工数見通し: 案件ごとの案内はガイドURL共有またはPDF送付の **約1分/件** のみ (本体標準採用で問題なし)。
  - 残作業 (本番ネット無料枠テストまで): Cloudflare Pages テストプロジェクトへデプロイし、実URL (`https://*.pages.dev`) をスマホ・PCブラウザ・PDF保存で確認する。
- **再現手順 (確立状況 / 仮手順)**:
  1. 受注後、本番公開済みのガイドURL (`noindex`) またはブラウザから「印刷 / PDF保存」したPDFファイルを、制作者の招待用メールアドレスとあわせてココナラのトークルームへ送付する。
  2. お客さまにガイドの **Step 1〜3** (Cloudflare登録 → `Administrator` のみONでメンバー招待 → Resend登録と `Sending access` APIキー発行) を実施してもらい、ガイド内のコピペ枠でAPIキーと通知先メールを共有してもらう。
  3. 制作者が招待を承認し、[`./SERVICE_OPERATIONS_RUNBOOK.md`](./SERVICE_OPERATIONS_RUNBOOK.md) Phase 3〜6 に沿って構築・公開・テスト送信を完了する。
  4. 納品確認後、お客さまにガイドの **Step 4** (`Settings → Members → All members` から制作者を削除) を実施してもらい引き渡し完了。

### V-02: GAS＋スプレッドシート連携 (サンクス自動返信) 実機・手順検証
- **検証内容 (本番ネット無料枠でのテスト方法)**: `poc/gas/contact_form_handler.gs` を実 Google アカウントへ配備し、Cloudflare Pages 無料枠の本番URLから Turnstile 付きでフォーム送信し、CORS回避送信・スプレッドシート記録・運営者通知・**お客さん向けサンクス自動返信**・顧客側「未確認アプリ警告」突破手順と所要時間を検証する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-03: 内部SEO・高速化＋OGP画像/ファビコンのAI半自動生成
- **検証内容 (本番ネット無料枠でのテスト方法)**: `JSON-LD` / `sitemap.xml` / `robots.txt` / `canonical` / 画像WebP化 / OGP画像 (`1200x630px`) / `favicon` 一式をテンプレート・スクリプト化し、Cloudflare Pages 無料枠へ公開したテストURLで PageSpeed Insights と OGP プレビューを検証し、実測工数を記録する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

### V-04: LP制作一式＋埋め込み＋要相談UIのAI生成タイムトライアル (`75,000円` 採算確認)
- **検証内容 (本番ネット無料枠でのテスト方法)**: 1ページLP＋レスポンシブ＋定型ページ(最大2P)＋LINE/予約/ソーシャルボタン＋Googleマップ/YouTube・Vimeo埋め込み、および要相談UI (スマホ固定CTA・`tel:`・FAQアコーディオン・カスタム404) を AI で一気通貫生成し、Cloudflare Pages 無料枠へ公開して実作業時間・表示品質・手順を確立する。
- **検証結果 (実現性 / 実測工数 / 本体・OP判定)**: *(未実施)*
- **再現手順 (確立状況)**: *(未実施)*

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
| **Webホスティング** | Cloudflare Pages | **0円** | 商用利用OK、静的転送量・リクエスト無制限、ビルド月500回、独自ドメイン最大100 |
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
