# Sprint 001: [PJ-004] ランニングコスト0円LPサイト 技術検証 (PoC)

- **期間**: 2026-12-07 〜 2026-12-14 (1週間目安)
- **ステータス**: 進行中 (PoC コード・単体テスト作成完了 → POによるクラウド実環境での通電検証待ち)
- **Sprint Goal (このスプリントで達成する目的)**: `Cloudflare Pages` (商用利用OK・転送量無制限) + `Cloudflare Turnstile` + `GAS Webアプリ` の「月額維持費0円LP」構成を実際にクラウド上で動かしてエラーなく通電確認し、クライアントへの安全な引き渡し手順を検証する。

---

## 1. 仮説 (Hypothesis)
「ビルド不要の静的 HTML/CSS/JS テンプレートと、`text/plain` 送信で CORS プリフライトを回避する GAS Webアプリ + Turnstile 構成を用いれば、初期投資・月額維持費0円で商用利用可能な LP + 問い合わせフォームを 30分以内にデプロイでき、非エンジニアのクライアントへも再現性高く引き渡せるはずだ」

---

## 1-2. パターンA vs パターンB 整理比較表

問い合わせフォームを「どの仕組みで動かすか」の違いです。LP画面そのもの (見た目・文章) は共通で、**裏方(送信データの受け取り役)** だけが違います。

| 比較項目 | パターンA (GAS連携型) | パターンB (Cloudflare完結型) |
| :--- | :--- | :--- |
| **ひとことで言うと** | **Googleスプレッドシート連携型** (自分で公開もしやすい) | **Cloudflare完結型** (丸投げ公開代行向け) |
| **LP本体の置き場** | Cloudflare Pages (月額0円) | Cloudflare Pages (月額0円) |
| **問い合わせを受け取る裏方** | Google Apps Script (GAS) | Cloudflare Pages Functions + Resend |
| **月額維持費** | **0円** (独自ドメイン希望時のみ年1,500〜2,000円程度が実費) | **0円** (独自ドメイン希望時のみ年1,500〜2,000円程度が実費) |
| **公開のやり方** | フォルダを**ドラッグ&ドロップ**するだけ | **GitHub連携** または **コマンド (`wrangler`)** 必須 (ドラッグ&ドロップ不可) |
| **お客さんのGoogle作業** | あり (スプレッドシート＋GAS設定) | **不要** (CloudflareとResendのみ) |
| **問い合わせが届くと?** | **スプレッドシートに自動一覧記録 ＋ メール通知** | **メール通知のみ** (シート自動記録なし) |
| **送信者(客)への自動返信メール** | 独自ドメインなしでも可 | **独自ドメインのDNS認証が必須** (未認証時は自分の登録メアド宛て通知のみ可) |
| **メール送信の無料上限** | 1日 **100通** まで | 月 **3,000通** / 1日 **100通** まで |
| **向いているお客さん / 提案先** | 問い合わせ一覧をシート管理したい人・安くデータ納品で済ませたい人 | 設定を丸投げしたい人・独自ドメインから本格自動返信を送りたい人 |

---

## 2. Sprint Backlog (調査・実装タスク)

### Dev作業・PoC構築 (`PBI-001`)
- [x] [設計・実装] Cloudflare Pages そのまま公開可能な静的LPテンプレート作成 (`poc/public/index.html`, `styles.css`, `form.js`)
- [x] [設計・実装] Cloudflare Turnstile 検証・スプレッドシート記録・`MailApp` 通知対応 GAS バックエンド作成 (`poc/gas/contact_form_handler.gs`)
- [x] [設計・実装] パターンB: Google不要の Cloudflare Pages Functions + Resend バックエンド作成 & `form.js` 両対応化 (`poc/functions/api/contact.js`, `poc/public/form.js`)
- [x] [テスト] Node 標準テスト (`node:test`) による両バックエンド・バリデーション・Resend自動返信ガードの自動検証 (`poc/tests/test_lp_form.mjs`)
- [x] [ドキュメント] クラウド実環境デプロイ手順 & パターンA/B比較・引き渡し手順書の整備 (`poc/DEPLOYMENT_AND_HANDOVER_GUIDE.md`)

### 🔴 PO実環境検証チェックリスト (`PBI-002` / あなたのアクション)
*(手順の詳細は `poc/DEPLOYMENT_AND_HANDOVER_GUIDE.md` を参照してください)*
- [ ] **PO-1**: Cloudflare 無料アカウントを作成 (または既存ログイン) し、`poc/public/` フォルダを Cloudflare Pages へ Direct Upload デプロイして `https://xxx.pages.dev` URL を確認する
- [ ] **PO-2**: Cloudflare 管理画面で Turnstile ウィジェット (Managed) を発行し、公開URLのホスト名を登録して Site Key / Secret Key を取得する
- [ ] **PO-3**: Google スプレッドシートと GAS プロジェクトを作成し、`poc/gas/contact_form_handler.gs` を貼り付けて `ScriptProperties` (`TURNSTILE_SECRET_KEY`, `SPREADSHEET_ID`, `NOTIFY_EMAIL`) を設定後、Webアプリとしてデプロイ (`全員` アクセス許可) する
- [ ] **PO-4**: `poc/public/index.html` に Site Key、`poc/public/form.js` に GAS WebアプリURLを入れて再デプロイし、実ブラウザからテスト送信して「スプレッドシートへの行追加」と「通知メール受信」を確認する
- [ ] **PO-5**: 手順全体の所要時間・クライアント引き渡し時のつまずきポイントを振り返りに記録する

### 🔴 PO実環境検証チェックリスト: パターンB (`PBI-005` / Google不要・Pages Functions + Resend)
*(手順の詳細は `poc/DEPLOYMENT_AND_HANDOVER_GUIDE.md` の「5-B」を参照してください)*
- [ ] **PO-6**: Resend 無料アカウントを作成し、APIキー (`re_...`) を発行する
- [ ] **PO-7**: `poc/public/index.html` の `data-gas-endpoint` を `/api/contact` に変更し、`npx wrangler pages deploy public` (または GitHub連携) でデプロイして環境変数 (`RESEND_API_KEY`, `NOTIFY_EMAIL`, 任意で `TURNSTILE_SECRET_KEY`) を設定する
- [ ] **PO-8**: 公開URLから実送信し、Resend経由で通知メールが届くこと、および「独自ドメイン未認証時は登録アドレス宛のみ送信可」等の顧客説明ポイントを検証する
- [ ] **PO-9**: パターンA / パターンB の感触を比較し、ココナラ競合調査 (`PBI-003`) とオプション設計へ進む

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・技術メモ
- 2026-12-08: Cloudflare アカウント招待の手順: Cloudflare home(https://dash.cloudflare.com/53cfce9fdaf73f5d05171ba5329e175c/home) → Settings → Members → all members → Invite Members
- 2026-12-07: `PJ-004` 憲章・バックログ・スプリント起票。
- 2026-12-07: PoC 実装のポイント整理:
  - `Vercel Hobby` は商用禁止、`GitHub Pages` は商用制約ありのため、2026年時点で商用利用OK・静的帯域無制限の `Cloudflare Pages` を採用。
  - ブラウザから GAS Webアプリへ `fetch` する際、`application/json` だと CORS プリフライト (`OPTIONS`) が発生して GAS 側でエラーになるため、`Content-Type: text/plain;charset=utf-8` で JSON 文字列を送る実装で回避。
  - GAS エンドポイント未設定時はローカルで安全にモック送信動作を確認できるようフォールバック実装済み。

### 実験・計測結果
- **自動テスト (`node --test`)**: 2026-12-07 実施 (`poc/tests/test_lp_form.mjs` **11/11 PASS** / パターンA・B両ロジック検証済み)
- **クラウド実環境通電 (`PBI-002` / `PBI-005`)**:

| 確認項目 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| Cloudflare Pages 公開 | エラーなくHTTPS表示 | 未実施 (`PO-1`) | `*.pages.dev` でSSL自動有効化 |
| パターンA: Turnstile + GAS 疎通 | 送信→シート記録→メール受信 | 未実施 (`PO-4`) | CORS回避・コールドスタート体感も確認 |
| パターンB: Pages Functions + Resend 疎通 | `/api/contact` 送信→メール受信 | 未実施 (`PO-8`) | Git連携または `wrangler` デプロイ必須 |
| 月額ランニングコスト | 0円 | 0円 (確認中) | 独自ドメイン希望時のみ年額実費 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue (継続)` / `Pivot (改善・方針転換)` / `Archive (撤退・学び完了)`
- **できたこと / 得られた学び**:
  - *(実環境検証後に記入)*
- **Keep / Problem / Try**:
  - Keep:
  - Problem:
  - Try:
