# Sprint 001: [PJ-004] ランニングコスト0円LPサイト 技術検証 (PoC)

- **期間**: 2026-12-07 〜 2026-12-14 (1週間目安)
- **ステータス**: 進行中 (PoC コード・単体テスト作成完了 → POによるクラウド実環境での通電検証待ち)
- **Sprint Goal (このスプリントで達成する目的)**: `Cloudflare Pages` (商用利用OK・転送量無制限) + `Cloudflare Turnstile` + `GAS Webアプリ` の「月額維持費0円LP」構成を実際にクラウド上で動かしてエラーなく通電確認し、クライアントへの安全な引き渡し手順を検証する。

---

## 1. 仮説 (Hypothesis)
「ビルド不要の静的 HTML/CSS/JS テンプレートと、`text/plain` 送信で CORS プリフライトを回避する GAS Webアプリ + Turnstile 構成を用いれば、初期投資・月額維持費0円で商用利用可能な LP + 問い合わせフォームを 30分以内にデプロイでき、非エンジニアのクライアントへも再現性高く引き渡せるはずだ」

---

## 2. Sprint Backlog (調査・実装タスク)

### Dev作業・PoC構築 (`PBI-001`)
- [x] [設計・実装] Cloudflare Pages そのまま公開可能な静的LPテンプレート作成 (`poc/public/index.html`, `styles.css`, `form.js`)
- [x] [設計・実装] Cloudflare Turnstile 検証・スプレッドシート記録・`MailApp` 通知対応 GAS バックエンド作成 (`poc/gas/contact_form_handler.gs`)
- [x] [テスト] Node 標準テスト (`node:test`) によるフォームバリデーション・送信ペイロード・エラー処理・構成ファイルの自動検証 (`poc/tests/test_lp_form.mjs`)
- [x] [ドキュメント] クラウド実環境デプロイ手順 & クライアント引き渡し手順書の整備 (`poc/DEPLOYMENT_AND_HANDOVER_GUIDE.md`)

### 🔴 PO実環境検証チェックリスト (`PBI-002` / あなたのアクション)
*(手順の詳細は `poc/DEPLOYMENT_AND_HANDOVER_GUIDE.md` を参照してください)*
- [ ] **PO-1**: Cloudflare 無料アカウントを作成 (または既存ログイン) し、`poc/public/` フォルダを Cloudflare Pages へ Direct Upload デプロイして `https://xxx.pages.dev` URL を確認する
- [ ] **PO-2**: Cloudflare 管理画面で Turnstile ウィジェット (Managed) を発行し、公開URLのホスト名を登録して Site Key / Secret Key を取得する
- [ ] **PO-3**: Google スプレッドシートと GAS プロジェクトを作成し、`poc/gas/contact_form_handler.gs` を貼り付けて `ScriptProperties` (`TURNSTILE_SECRET_KEY`, `SPREADSHEET_ID`, `NOTIFY_EMAIL`) を設定後、Webアプリとしてデプロイ (`全員` アクセス許可) する
- [ ] **PO-4**: `poc/public/index.html` に Site Key、`poc/public/form.js` に GAS WebアプリURLを入れて再デプロイし、実ブラウザからテスト送信して「スプレッドシートへの行追加」と「通知メール受信」を確認する
- [ ] **PO-5**: 手順全体の所要時間・クライアント引き渡し時のつまずきポイントを振り返りに記録し、ココナラ競合調査 (`PBI-003`) へ進むか判断する

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・技術メモ
- 2026-12-07: `PJ-004` 憲章・バックログ・スプリント起票。
- 2026-12-07: PoC 実装のポイント整理:
  - `Vercel Hobby` は商用禁止、`GitHub Pages` は商用制約ありのため、2026年時点で商用利用OK・静的帯域無制限の `Cloudflare Pages` を採用。
  - ブラウザから GAS Webアプリへ `fetch` する際、`application/json` だと CORS プリフライト (`OPTIONS`) が発生して GAS 側でエラーになるため、`Content-Type: text/plain;charset=utf-8` で JSON 文字列を送る実装で回避。
  - GAS エンドポイント未設定時はローカルで安全にモック送信動作を確認できるようフォールバック実装済み。

### 実験・計測結果
- **自動テスト (`node --test`)**: 実装直後に実施・記録予定。
- **クラウド実環境通電 (`PBI-002`)**:

| 確認項目 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| Cloudflare Pages 公開 | エラーなくHTTPS表示 | 未実施 (`PO-1`) | `*.pages.dev` でSSL自動有効化 |
| Turnstile + GAS 疎通 | 送信→シート記録→メール受信 | 未実施 (`PO-4`) | CORS回避・コールドスタート体感も確認 |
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
