# 外部サービス・認証情報マップ (Bitwarden対応表)

> **絶対ルール: このファイルにパスワード、APIキー、シークレット、個人の電話番号、個人メールアドレスなどの秘密情報・個人情報は絶対に書かないでください。**
> 秘密情報の実体はすべて **Bitwarden** に保存し、このファイルは「どのプロジェクトで何のアカウントを使い、Bitwardenのどのアイテムを見ればよいか」を示す地図 (インベントリ) として運用します。

---

## 1. Bitwarden 運用ルール

1. **フォルダ分け**
   - Bitwarden 内に `automatic-sub-job` フォルダを作成し、ラボ関連のアカウントをまとめます。
2. **アイテム名の命名規則**
   - 先頭にプロジェクトIDを付けて検索しやすくします (例: `[PJ-001] サービス名`)。
   - 複数プロジェクトで共用するアカウントは `[共通]` を付けます (例: `[共通] GitHub (kito2718)`)。
3. **APIキー・トークンの保存方法**
   - ログインID・パスワード・管理画面URLに加えて、APIキー類は Bitwarden の **カスタムフィールド (非表示 / Hidden)** に `.env` と同じキー名で保存します (例: `YAHOO_CLIENT_ID`)。
4. **メモ欄の活用**
   - 「SMS認証に使った回線(例: メイン携帯 / サブ回線)」「連絡用メールアドレスの種別」「登録したサイトURL」「アフィリエイト登録順位」をメモ欄に書いておくと、ログインや再確認時に迷いません。


---

## 2. 外部サービス・認証情報マップ

| サービス | 対象PJ | 用途・登録URL / 設定内容 | ステータス | Bitwarden アイテム名 | 対応 `.env` / Secret キー |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **ココナラ** (`kito2718｜自動化ツール開発`) | `[共通]` / `PJ-003` | `higash2026@gmail.com` / 受託出品 (`https://coconala.com/services/4561268`, `https://coconala.com/services/4561325`) / 本人確認・振込先口座・プロフィール設定済み | 公開済み (2サービス稼働中) | `[PJ-003] ココナラ (kito2718)` | - |
| **Cloudflare** (Pages / Turnstile) | `[共通]` / `PJ-004` / `PJ-005` / `PJ-006` / `PJ-008` | 公開サイト (`https://get-the-gap.pages.dev`) / 2アカウント間のメンバー招待 (`Administrator`)・`wrangler` Direct Upload 開通済み | 稼働中 (Direct Upload / 招待開通済) | `[共通] Cloudflare` | `TURNSTILE_SECRET_KEY` (Pages環境変数) |
| **Resend** | `[共通]` / `PJ-004` / `PJ-006` / `PJ-008` | 問い合わせ通知メール送信API (`https://resend.com/` / 無料枠: 月3,000通・日100通) | 稼働中 (`get-the-gap` 通電確認済) | `[共通] Resend` | `RESEND_API_KEY` (Pages環境変数) |
| **GitHub Pages** (`today-sale-info`) | `PJ-001` | 公開Webサイト (`https://kito2718.github.io/today-sale-info/`) | 公開済み (PJ-001 Archived・静置) | `[共通] GitHub (kito2718)` | - |
| **Yahoo! JAPAN / Developer Network** | `PJ-001` | 商品検索 API (v3) 用 Client ID 発行 (`https://developer.yahoo.co.jp/`) / 登録URL: `https://kito2718.github.io/today-sale-info/` | 終了 (PJ-001 Archived / 登録見送り) | `[PJ-001] Yahoo! JAPAN / Developer Network` | `YAHOO_CLIENT_ID` |
| **バリューコマース (ASP)** | `PJ-001` | Yahoo!ショッピング提携・アフィリエイトID発行 (`affiliate_type=vc`) | 終了 (PJ-001 Archived / 未申請) | `[PJ-001] ValueCommerce (Yahoo! Affiliate)` | `YAHOO_VC_AFFILIATE_ID` |
| **楽天アフィリエイト** | `PJ-001` | サイト情報登録 (`Today Sale Info` / `https://kito2718.github.io/today-sale-info/` / 1位) | サイト登録済み (PJ-001 Archived) | `[PJ-001] Rakuten / Developers & Affiliate` | `RAKUTEN_AFFILIATE_ID` |
| **Rakuten Developers** | `PJ-001` | 楽天市場API用アプリ登録 (`https://webservice.rakuten.co.jp/`) / 許可ドメイン: `kito2718.github.io` | 終了 (PJ-001 Archived / 503のまま終了) | `[PJ-001] Rakuten / Developers & Affiliate` | `RAKUTEN_APPLICATION_ID`, `RAKUTEN_ACCESS_KEY`, `RAKUTEN_REFERER` |
| **Bluesky** | `PJ-001` | 自動SNS配信用アカウント・アプリパスワード | 終了 (PJ-001 Archived / 未着手) | `[PJ-001] Bluesky (Today Sale Info)` | `BSKY_HANDLE`, `BSKY_APP_PASSWORD` |
| **GitHub Pages** (`localbox-tools`) | `PJ-002` | 公開Webツール (`https://kito2718.github.io/localbox-tools/`) / Repo: `https://github.com/kito2718/localbox-tools` | 公開済み | `[共通] GitHub (kito2718)` | - |
| **BOOTH** (`kito2718 Lab`) | `PJ-002` (汎用) | ショップ (`https://kito2718.booth.pm/`) / 商品: LocalBox Batch Pack (`https://kito2718.booth.pm/items/9305439`, 500円) / 銀行振込・インボイス媒介者交付特例適用 | 公開済み | `[共通] BOOTH / pixiv (kito2718 Lab)` | - |
| **もしもアフィリエイト** | `PJ-008` (汎用) | 物販「かんたんリンク」用 (`https://get-the-gap.pages.dev`) / 個人アカウント / ログイン: `https://af.moshimo.com/af/shop/login` / かんたんリンク: `https://af.moshimo.com/af/shop/promotion/easy-link` | 稼働中 (2026-12-26 承認・books.html 7枠本番開通済) | `[PJ-008] もしもアフィリエイト (旧PJ-006)` | - |
| **アクセストレード (AccessTrade)** | `PJ-008` (汎用) | 暗号資産取引所・ネット銀行アフィリエイト用 (`https://get-the-gap.pages.dev`) / 公式: `https://www.accesstrade.ne.jp/` / パートナーログイン: `https://member.accesstrade.net/` | パートナー承認済 (2026-12-28 / 個別プログラム提携申請中) | `[PJ-008] アクセストレード` | - |
| **A8.net** | `[共通]` / `PJ-008` | 総合ASP (`https://get-the-gap.pages.dev` 登録済 / 公式・ログイン: `https://www.a8.net/`) | 登録済 (2026-12-29 / 金融・周辺案件確認中) | `[共通] A8.net` | - |

確認終了 (PJ-001 Archived により確認打ち切り)
- 楽天WebService
   https://webservice.rakuten.co.jp/
- yahoo Japan ID
  https://login.yahoo.co.jp/config/login?.src=www&.done=https://www.yahoo.co.jp/

---

## 3. 紐づけ・規約メモ (秘密情報なし)

- **楽天会員ID**: 規約上「1人1アカウント厳守」のため、既存の個人メインIDで統一する。
- **Yahoo! JAPAN ID**: 1つの携帯電話番号につき1IDのSMS認証制約があるため、別回線がない限り既存IDを活用する (連絡先メールアドレスは Developer Network 側で別途指定可)。
- **GitHub Actions 自動化時 (`PBI-004`)**: Bitwarden に保存した値を対象リポジトリの `Settings > Secrets and variables > Actions` に転記する。
- **BOOTH (pixiv)**: サブドメイン (`kito2718.booth.pm`) は汎用名義として運用し、将来別ジャンルを展開する際は商品リスト機能または別ショップ・別サービスで棲み分ける。インボイス媒介者交付特例により発行される領収書の写しは法定年数(原則7年間)保存対象。
