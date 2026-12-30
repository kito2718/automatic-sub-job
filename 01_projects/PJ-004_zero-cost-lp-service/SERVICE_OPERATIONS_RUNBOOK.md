# [PJ-004/PJ-005共用] ランニングコスト0円サイト 作業手順書 (`SERVICE_OPERATIONS_RUNBOOK`)

本番設置・納品の作業手順書です。

## ●定義
- **依頼様[管理者]**: サイトの依頼主・運営者 (Cloudflare / Resend / ドメイン管理会社 / Google アカウントの所有者)
- **作業者[弊社]**: 制作・設置代行の担当者 (本手順書の実行者)
- **お客様[消費者]**: 公開サイトを閲覧し、フォームから問い合わせを行うエンドユーザー
- **作業者[弊社]アカウント**: `higash2026@gmail.com`
  - Google
  - Cloudflare (`Account ID: d7bfaccd48922c8c46ec33f91c4dfaf6`)
  - Bitwarden
  - BOOTH窓口メール

---

## 1. 提供プラン・販売チャネル・技術選定

### 1-1. 提供プラン (実質2択 / 単価優先)
- **商品名 / タイトル**: `ランニングコスト0円サイト構築します(HTML持込OK／ゼロから制作の丸投げ可)`
- **価格 (税込)**:
  - **本体 (主軸)**: HTML持込・ランニングコスト0円サイト構築代行 — **88,000円** *(ココナラのみ5,000円刻み制約のため **90,000円**)*
    - 表向きは静的HTML一式の持ち込み前提。既存サイトURLからの移行は相談された時だけ裏対応。
  - **有料オプション (1個のみ)**: ゼロからLP制作丸投げ — **+30,000円** (計 **118,000円** / ココナラ **120,000円**)
  - *(独立起案済: [PJ-007](../PJ-007_lp-creation-service/00_PROJECT_CHARTER.md))* LP制作のみ(設置なし) — **58,000円** *(ココナラ **60,000円**)*
- **誠実開示 (出品文・事前案内で必須)**:
  - `*.pages.dev` サブドメイン利用時は完全0円だが、独自ドメイン利用時の取得・更新実費 (年1,500〜2,000円程度) は依頼様負担。
  - 無料枠上限: Resend 月3,000通 / 1日100通、サイトの更新・公開回数: 月500回まで無料 (閲覧数・アクセス数は無制限無料)。

### 1-2. 販売チャネル (4チャネル)
| チャネル | 受注者手数料 | 手取り目安 (本体 / Option込) | 役割・主なルール |
| :--- | :--- | :---: | :--- |
| **ココナラ** ([公開済](https://coconala.com/services/4615547)) | 一律 22% (税込) | 70,200円 / 93,600円 *(90,000 / 120,000)* | 検索流入① (個人事業主・小規模店舗向け)。トークルーム完結・外部URL誘導NG・ZIP添付100MB迄可 |
| **ランサーズ (パッケージ)** ([公開済](https://www.lancers.jp/menu/detail/1365553)) | 一律 19.8% (税込) *(2026/12改定)* | 70,576円 / 94,636円 *(88,000 / 118,000)* | 検索流入② (法人・中堅寄り)。仮払い完了確認まで着工NG・メッセージ添付100MB迄可・NDAマーク活用可 |
| **BOOTH** ([公開済](https://kito2718.booth.pm/items/9513779)) | 5.6% + 45円 *(2025/10改定)* | 83,027円 / 111,347円 *(88,000 / 118,000)* | ブログ・SNS経由の低手数料直販窓口。メッセージZIP添付不可のため、自動DL固定ファイル `はじめに.pdf` からメール1通で受取 |
| **自社サイト** (未開設) | 0 | 68,000円 / 98,000円 *(他チャネルより -20,000円)* | ブログ・SNS経由・Google検索。あとから検討する |

### 1-3. 標準技術構成 (Resend 1本統一) と GAS 裏対応の切り分け
|No| ドメイン | お客様[消費者]へのサンクス自動返信 | 採用する仕組み | 扱い |
|---| :--- | :---: | :--- | :---: |
|1| **独自ドメインあり** (`example.com`) | 不要 | **Resend のみ** (GAS不要) | 標準 |
|2| **独自ドメインあり** (`example.com`) | 必要 | **Resend のみ** (`RESEND_FROM_EMAIL` + `ENABLE_AUTOREPLY=true` / GAS不要) | 標準 |
|3| **`*.pages.dev`** (独自ドメインなし) | 不要 | **Resend のみ** (`onboarding@resend.dev` / 管理者通知のみ) | 標準 |
|4| **`*.pages.dev`** (独自ドメインなし) | 必要 | **GAS が必要** (Resend不要 / 依頼様Google承認操作3分前提 / 1日実質50件) | **裏対応 (付録A)** |

- 独自ドメインの有無に関わらず「問い合わせを Google スプレッドシートに自動記録したい」と希望された場合も、**裏対応 (付録A: GAS構成)** で対応する。

---

## 2. 購入〜Cloudflare着手までフロー

### 2-1. 依頼様[管理者]の事前作業(2点)
1. **Cloudflare 新規登録 + メンバー招待**
   - [Cloudflare](https://dash.cloudflare.com/) へアカウント登録 (**Googleログイン可**) し、`アカウントを管理 → 設定 → Access management → Account members` から **`higash2026@gmail.com`** を **`Administrator`** (最小必要権限) で招待する。
2. **Resend 新規登録 + メンバー招待**
   - [Resend](https://resend.com/) へアカウント登録 (**Googleログイン可**) し、`Settings → Team → Invite` から **`higash2026@gmail.com`** をメンバー招待 (`Admin` または `Member`) する。
   - *(※独自ドメインなし時は、お問い合わせを受信したいメールアドレスで登録していただくよう事前案内する。Resend の仕様上、アカウント登録時メールアドレス以外へは送信できず 403 エラーになるため。)*
   - *(注)* 新規Gmail作成→引き渡し方式は、GoogleのSMS番号回数上限・別IPログインブロックリスクが高いため不採用とする。

### 2-2. 購入時に一括回収する必須4項目
1. **お問合せ通知先メールアドレス** (独自ドメインなし時は Resendアカウント登録時メールアドレスと一致必須 / パスワード共有不要)
2. **独自ドメイン(希望時のみ)**: ドメイン名 + ドメイン管理会社のログインID / 仮パスワード *(納品後に本PWへ変更必須)*
3. (2じゃないときのみ)**希望サイト英語名** (`https://<サイト英語名>.pages.dev` 用 / 英小文字・数字・`-` / 例: `tanaka-salon-lp`)
4. **持ち込みHTML一式 (ZIP)** *(※Option「ゼロから制作」の場合は原稿・画像・参考URL)*

*(※簡易図解が必要な場合のみ、[src/client-guide/](./src/client-guide/) の画像15枚から書き出したPDFを添付して案内する。)*

### 2-3. 販売チャネル別の購入〜Cloudflare着手フロー

#### 2-3-1. ココナラ (トークルーム完結)

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant CC as ココナラ (トークルーム)
    participant Op as 作業者[弊社]
    participant Prod as Cloudflare / Resend

    Client->>CC: 商品購入 (「購入にあたってのお願い」確認)
    CC-->>Client: 「購入にあたってのお願い」自動表示
    Op->>CC: 購入後初回メッセージを手動送信 (48時間以内 / 招待先 higash2026@gmail.com・簡易ガイドPDF添付)
    Client->>Prod: Cloudflare新規登録 (Googleログイン可) + higash2026@gmail.com を Administrator 招待
    Client->>Prod: Resend新規登録 (Googleログイン可) + higash2026@gmail.com をメンバー招待
    Client->>CC: 必須4項目 + HTML ZIP (100MB迄) を送信
    CC->>Op: 送信
    Prod->>Op: Cloudflare / Resend 招待
    Op->>Prod: Cloudflare / Resend 招待を承認
    Op->>Op: Bitwarden案件フォルダへ案件情報 (独自ドメイン時はドメイン管理会社仮PW等) を一時保管
    Note over Op,Prod: Cloudflare着手! (手順 3 へ)
```

- ココナラには購入時の自動メッセージ送信機能がないため、購入通知から **48時間以内** にPCからトークルームへ手動で初回メッセージ([01_COCONALA_LISTING.md](./listing_kit/01_COCONALA_LISTING.md)の8章からコピペ)＋[04_CLIENT_QUICK_GUIDE.pdf](./listing_kit/04_CLIENT_QUICK_GUIDE.pdf)を送付する(定型文機能はテキストのみでPDF同梱不可のため不使用)。「購入にあたってのお願い」に事前準備2点・必要情報4点を記載しておき、購入後のトークルーム内で ZIP (100MB迄) と合わせて受け取る。
- **禁止事項**: 外部URL誘導・Googleフォーム誘導・メール誘導は一切行わない。
- 通知メールに本文の一部が載る仕様が気になる場合は、独自ドメイン利用時の仮PW (ドメイン管理会社) を「メモのスクショ画像」で添付してもらう案内を添える。

#### 2-3-2. ランサーズ (パッケージ / メッセージボード完結)

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant LC as ランサーズ (メッセージボード)
    participant Op as 作業者[弊社]
    participant Prod as Cloudflare / Resend

    Client->>LC: パッケージ相談
    Op->>LC: 見積もり・納期回答
    Client->>LC: 注文・仮払い完了
    Note over LC,Op: ★仮払い完了確認までPW受取・着工NG
    Op->>LC: 初回定型メッセージ1通を送付 (事前作業2点 + 必須4項目テンプレ)
    Client->>Prod: Cloudflare新規登録 (Googleログイン可) + higash2026@gmail.com を Administrator 招待
    Client->>Prod: Resend新規登録 (Googleログイン可) + higash2026@gmail.com をメンバー招待
    Client->>LC: 必須4項目 + HTML ZIP (100MB迄) を送信
    LC->>Op: 送信
    Prod->>Op: Cloudflare / Resend 招待
    Op->>Prod: Cloudflare / Resend 招待を承認
    Op->>Op: Bitwarden案件フォルダへ案件情報 (独自ドメイン時はドメイン管理会社仮PW等) を一時保管
    Note over Op,Prod: Cloudflare着手! (手順 3 へ)
```

- 見積もり相談 → 回答 → **「仮払い完了」を必ず確認してから** 初回定型メッセージ (事前作業2点 + 必須4項目) を送付し、メッセージボードで ZIP (100MB迄) と合わせて受け取る。
- **仮払い完了前は絶対にパスワード受取・着工をしない。** 法人顧客には必要に応じて NDA マークを活用する。

#### 2-3-3. BOOTH (自動DL `はじめに.pdf` → メール1通完結)

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant BT as BOOTH
    participant Op as 作業者[弊社] (higash2026@gmail.com)
    participant Prod as Cloudflare / Resend

    Client->>BT: バリエーション選択して購入 (即時決済)
    BT-->>Client: 固定ファイル「はじめに.pdf」を自動DL表示
    Note over Client: 事前作業2点・必須4項目・送付先メールを確認
    Client->>Prod: Cloudflare新規登録 (Googleログイン可) + higash2026@gmail.com を Administrator 招待
    Client->>Prod: Resend新規登録 (Googleログイン可) + higash2026@gmail.com をメンバー招待
    Client->>Op: メールで「BOOTH注文番号 + 必須4項目 + HTML ZIP添付」を送信
    Op->>Client: 受付確認メール返信
    Op->>Prod: Cloudflare / Resend 招待を承認
    Op->>Op: Bitwarden案件フォルダへ案件情報 (独自ドメイン時はドメイン管理会社仮PW等) を一時保管
    Note over Op,Prod: Cloudflare着手! (手順 3 へ)
```

- BOOTH のメッセージ機能は **ZIP添付不可 (画像4枚迄)** のため、商品ファイルに固定の `はじめに.pdf` (事前作業2点・必須4項目・送付先 `higash2026@gmail.com` を記載) を登録する。
- 依頼様から **`higash2026@gmail.com` 宛のメール1通** で「BOOTH注文番号 + 必須4項目 + HTML ZIP添付」を受領する。
- 商品説明欄に「即時決済のためキャンセル条件・納期目安・納品後のパスワード変更必須」を明記する。

#### 2-3-4. 自社サイト (あとから検討)
*(未開設 / あとから検討する)*

### 2-4. Bitwarden 一時保管ルール
作業中に預かった仮パスワードやAPIキーは、Bitwarden (`higash2026@gmail.com`) で案件単位に分離管理し、納品後にフォルダごと完全削除する。
- **作業者[弊社]系情報**: Bitwarden 直下に保管
- **依頼様[管理者]系情報**: 案件フォルダ (例: `CC-20261221-tanaka` / `LC-...` / `BT-...`) を作成して、発行した `RESEND_API_KEY` および独自ドメイン利用時のドメイン管理会社ログインID・仮PWを保管

---

## 3. 本番構築・公開手順

### 3-1. 業務フロー

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant PF as 販売PF (ココナラ/ランサーズ/BOOTH)
    participant Op as 作業者[弊社] (PC + Bitwarden)
    participant Prod as 本番環境 (CF / Resend / ドメイン)

    Note over Client,Op: 2. 購入〜Cloudflare着手まで(購入・必須4項目一括回収(ランサーズは仮払い完了後))

    Note over Op,Prod: 3 本番構築・公開・通電確認
    opt Option (ゼロからLP制作) の場合のみ
        Op->>PF: LP制作 → 仮プレビュー確認 → 修正反映
    end
    Op->>Op: 案件ローカルフォルダ準備 (public/ + functions/)
    Op->>Prod: Resend (招待先チーム) へ切替 → APIキー (Sending access) 発行
    opt 独自ドメインありの場合
        Op->>Prod: Resend Domains登録 + ドメイン管理会社DNS設定 + Verify
    end
    Op->>Prod: wrangler pages deploy + Turnstile作成 + 環境変数登録 + 再デプロイ
    Op->>Prod: 本番URLでテスト送信・通知 (独自ドメイン時は自動返信も) 確認

    Note over Client,Op: 4: 納品・後片付け
    Op->>PF: 完成URL + 納品ZIP + 完了後お願いを送付
    Client->>Prod: Cloudflare / Resend から作業者メンバーを削除
    opt 独自ドメインありの場合
        Client->>Prod: ドメイン管理会社の仮PWを本PWへ変更
    end
    Op->>Op: Bitwarden案件フォルダを削除して取引完了
```

### 3-2. 案件ローカルフォルダの準備 (ローカルPC)
- **GitHub ではなく、作業者[弊社]の Windows PC 上に案件ごとに作成するローカル作業フォルダ** です (顧客データのため GitHub には上げません)。
- `wrangler pages deploy public` を実行した際、`wrangler` が **同じ階層にある `functions/` を自動検出して問い合わせ API (`/api/contact`) も一緒に公開する** 仕組みのため、以下の並びで準備します:
  ```text
  <案件のローカルプロジェクトフォルダ> (例: D:\temp\tanaka-salon-lp\)
  ├── public/                ← 公開するサイト本体 (持ち込みHTML一式 + form.js)
  │   ├── index.html
  │   ├── CSS・画像など
  │   └── form.js            ← poc/public/form.js(from github)
  └── functions/             ← お問い合わせ送信の裏方API (そのまま使い回し)
      └── api/
          └── contact.js     ← poc/functions/api/contact.js(from github)
  ```
- **準備手順**:
  1. 作業者 PC 上に案件フォルダ (例: `D:\temp\<プロジェクト名>\`) と、その直下に `public/`・`functions/api/` を新規作成する。
  2. GitHub (`kito2718/automatic-sub-job`) から [`./poc/functions/api/contact.js`](./poc/functions/api/contact.js) を `functions/api/` へ、[`./poc/public/form.js`](./poc/public/form.js) を `public/` へコピーする。
  3. `public/` に依頼様[管理者]の持ち込み HTML 一式 (または Option で制作した LP 一式) を配置し、問い合わせフォームへ `form.js` と Turnstile の設置枠を組み込む (`data-sitekey` は手順 3-5 発行後に反映)。
  4. そのまま手順 3-3〜3-6 へ進む (手順 3-6 完了後、手順 4-1 の納品 ZIP 作成時もこのフォルダを使用する)。

### 3-3. Resend APIキー発行 (独自ドメイン時は DNS 認証も実施)
1. 作業者アカウント (`higash2026@gmail.com`) で [Resend](https://resend.com/) へログインし、招待承認済みの依頼様チームへ切り替える。
   - *(※2026-12-21 Resend 無料枠でのメンバー招待→Join承認→API Keys 作成→解除を実機確認済。Join 承認後、管理画面への反映まで少し時間がかかる場合あり)*
2. **(独自ドメインありの場合のみ)**:
   - 左メニュー `Domains` で独自ドメインを追加し、表示された DNS レコード (TXT / MX / CNAME) をドメイン管理会社の管理画面 (仮PWでログイン) へ登録する。
   - Resend 側で **`Verify`** を押し、認証完了 (`Verified`) を確認する。
   - *(※ぶっつけ本番時の重要注意: 依頼様がその独自ドメインで既にメール受信を使っている場合、既存MXレコードとの衝突を防ぐため Resend `Domains` にはルートドメインではなくサブドメイン 例: `mail.example.com` を登録し、`RESEND_FROM_EMAIL=noreply@mail.example.com` とする。また DNS 反映・SSL 発行に数分〜数時間かかるため余裕を持って実施する)*
3. 左メニュー `API keys` → **`Create API Key`** をクリックする。
   - 権限: **`Sending access`** (送信専用 / 最小権限)
   - 発行された `re_xxxxxxxx...` をコピーし、Bitwarden の案件フォルダへ一時保存する。

### 3-4. Cloudflare Pages 初回公開 (`wrangler` 必須)
1. Windows PowerShell を開き、作業者アカウントで認証済みであること・招待された依頼様の `Account ID` が見えていることを確認する *(PowerShell は作業完了まで閉じない)*:
   ```powershell
   npx.cmd wrangler whoami
   > ┌────────────────────────────────┬──────────────────────────────────┐
   > │ Account Name                   │ Account ID                       │
   > ├────────────────────────────────┼──────────────────────────────────┤
   > │ 依頼様[管理者]@xx.com's Account │ d7bfaccd48922c8c46ec33f91c4dfaf6 │
   > └────────────────────────────────┴──────────────────────────────────┘
   ```
   - `Account Name` が依頼様[管理者]のメールアドレスになっている行の 32 桁 `Account ID` をコピーしてセットする:
   ```powershell
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
   ```
2. 手順 3-2 で作成した案件フォルダ (`public/` と `functions/` が並んでいるフォルダ) へ移動して初回デプロイする:
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler pages project list
   > ┌───────────────────┬─────────────────────────────┬──────────────┬───────────────┐
   > │ Project Name      │ Project Domains             │ Git Provider │ Last Modified │
   > ├───────────────────┼─────────────────────────────┼──────────────┼───────────────┤
   > │ kito2718-lp-guide │ kito2718-lp-guide.pages.dev │ No           │ 9 hours ago   │
   > └───────────────────┴─────────────────────────────┴──────────────┴───────────────┘
   npx.cmd wrangler pages deploy public --project-name="<プロジェクト名>" --branch=main
   ```
   - 初回は `? The project you specified does not exist ...` と出るため **`> Create a new project`** を選択し、本番ブランチ名は `main` のまま Enter を押す。
   - *(※独自ドメイン利用時はドメイン名由来の英小文字・ハイフン名を作業者側で決めてOK。例: `example-com`)*
   - 表示された `https://<プロジェクト名>.pages.dev` がブラウザで開くことを確認する。
   - *(独自ドメインありの場合)* Cloudflare ダッシュボードの対象 Pages プロジェクト → `カスタム ドメイン` でドメインを接続する。

> **❌ 絶対NGトラップ**: [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の `Workers & Pages` 右上にある青いボタン **「デプロイを作成する」** からフォルダを手動アップロードしてはいけません。
> - **どうなるか**: ブラウザアップロードは静的ファイル専用となり、`functions/` (バックエンドAPI) が無効化されます。HTML 自体は表示されますが、フォーム送信時だけ `404 / 405` エラーになって動かなくなります。
> - **リカバリ手段**: 上記の **`npx.cmd wrangler pages deploy ...` コマンドを PowerShell から再実行** すれば数秒で上書き復旧できます (またはダッシュボードの `デプロイ` 履歴から直前の成功デプロイをロールバックします)。

### 3-5. Turnstile (無料スパム対策) の設定
1. [Cloudflare ダッシュボード](https://dash.cloudflare.com/) 左上が依頼様アカウントになっていることを確認し、左メニュー **`Turnstile`** を開く。
2. 画面右上の白いボタン **「ウィジェットを手動で追加」** をクリックする。
   > **⚠️ 2026年UI注意点**: 大きく目立つ青いボタン **「Spin でセットアップ」** は AI コーディングエージェント自動連携用の別機能なので押しません。必ず白い **「ウィジェットを手動で追加」** を選びます。
   > **リカバリ手段**: 万が一「Spin でセットアップ」を押してしまっても設定は壊れません。ブラウザの「戻る」または左メニュー **`Turnstile`** を押し直し、白い **「ウィジェットを手動で追加」** を選び直せば復旧できます。
3. 以下を入力して作成する:
   - **ウィジェット名**: 分かりやすい識別名 (CLI 実行時は英数字推奨 / 例: `tanaka-salon-lp-turnstile`)
   - **ホスト名**: `<プロジェクト名>.pages.dev` *(独自ドメイン使用時はそれも追加)*
   - **ウィジェットモード**: `Managed` (管理対象 / 推奨)
4. 発行された 2 つのキーを控える:
   - **`Site Key`** (公開鍵): `public/index.html` の `data-sitekey="..."` に設定する。
   - **`Secret Key`** (秘密鍵): 次の「3-6. Cloudflare 環境変数の設定」へ貼り付ける。

### 3-6. Cloudflare 環境変数の設定 & 再デプロイ & 通電確認
実際のフォーム処理スクリプト [`./poc/functions/api/contact.js`](./poc/functions/api/contact.js) が参照する環境変数名に正確に合わせて登録する。

1. [Cloudflare ダッシュボード](https://dash.cloudflare.com/) (`Workers & Pages` → 対象プロジェクト → **`設定`** タブ → **`変数とシークレット`** / `プロダクション`) を開く。
2. 右側の **`+ 追加`** から以下を登録する:

| 変数名 | タイプ選択 | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| ★★★<br/>`NOTIFY_EMAIL` | **`テキスト`** | `<依頼様[管理者]の受信メールアドレス>` | 通知先アドレス (※独自ドメインなし時は Resendアカウント登録時メールアドレスと一致必須 / 不一致だと403エラー) |
| `RESEND_API_KEY` | **`シークレット`** | `re_xxxxxxxx...` | 手順 3-3 で発行したキー。**必ず「シークレット」を選択!** |
| `TURNSTILE_SECRET_KEY` | **`シークレット`** | `0x4AAAAAAA...` | 手順 3-5 の Secret Key。**必ず「シークレット」を選択!** |
| `RESEND_FROM_EMAIL` *(独自ドメイン時のみ)* | **`テキスト`** | `noreply@独自ドメイン` | Resend `Domains` 認証完了後のみ追加 (省略時は `onboarding@resend.dev`) |
| `ENABLE_AUTOREPLY` *(独自ドメインで自動返信時のみ)* | **`テキスト`** | `true` | `"true"` 設定かつ `RESEND_FROM_EMAIL` が認証済み独自ドメインの時のみ自動返信実行 |

> **⚠️ 必須チェック**: ドロップダウンの初期値は「テキスト」になっています。`RESEND_API_KEY` と `TURNSTILE_SECRET_KEY` は**必ず「シークレット」へ変更**して保存してください。

3. `public/index.html` の `data-sitekey` を本番 `Site Key` に更新済みであることを確認し、再デプロイする:
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler pages deploy public --project-name="<プロジェクト名>" --branch=main
   ```
   *(※PowerShell を閉じていた場合は手順 3-4 の `$env:CLOUDFLARE_ACCOUNT_ID = "..."` を再設定する。)*
4. 本番URLを開き、テスト送信して以下を確認する:
   - Turnstile ウィジェットが正常表示・認証され、送信完了表示になること
   - `NOTIFY_EMAIL` 宛に通知メールが届き、`Reply-To` にお客様[消費者]のアドレスが入っていること
   - *(独自ドメイン + `ENABLE_AUTOREPLY=true` 時)* お客様[消費者]役の別アドレスにサンクス自動返信が届くこと

---

## 4. 納品・クロージング & 緊急セキュリティ対応

### 4-1. 納品クロージング手順
1. 取引経路 (ココナラのトークルーム / ランサーズのメッセージボード / BOOTH はメール) で以下を送付する:
   - 完成サイトURL (`https://<プロジェクト名>.pages.dev` または独自ドメイン)
   - 納品用ソースコード一式 (ZIP)
   - **完了後にお願いする 2 点**:
     1. Cloudflare (`アカウントを管理 → 設定 → Access management → Account members`) および Resend (`Settings → Team`) から作業者アカウント (`higash2026@gmail.com`) を削除する
     2. *(独自ドメイン利用時のみ)* **ドメイン管理会社の仮パスワードを、必ず本パスワードへ変更する**
2. 依頼様の確認完了後、Bitwarden の案件フォルダ (仮PW・APIキー) を完全削除する (必要に応じてローカル一時フォルダ `D:\temp\<プロジェクト名>\` も削除)。

### 4-2. 緊急セキュリティ対応 (画面共有やスクショでキーが露出した場合)
万が一、作業中に `RESEND_API_KEY` または `TURNSTILE_SECRET_KEY` が平文で見えてしまった場合は、以下でローテーションする:
1. **Resend**: [Resend API keys](https://resend.com/api-keys) で新キーを作成 → 古いキーを `Delete API key`
2. **Turnstile**: [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の左メニュー `Turnstile` → 対象ウィジェットで **`Rotate Secret Key`**
3. **Cloudflare Pages**: `設定 → 変数とシークレット` で新しいキーを必ず **`シークレット`** として上書き保存 → PowerShell から再デプロイ:
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler pages deploy public --project-name="<プロジェクト名>" --branch=main
   ```

---

## 付録A (裏対応 / 相談時のみ): GAS + スプレッドシート連携 & サンクス自動返信

**通常メニュー外**。依頼様から **「`*.pages.dev` のままお客様[消費者]へのサンクス自動返信を付けたい」** または **「問い合わせを Google スプレッドシート (`Inquiries`) に自動記録したい」** と相談された場合のみ実施する (V-02 実証済 / 2026-12-15)。

### 前提・仕様
- **Resend 登録は不要**。代わりに **依頼様[管理者]ご自身の Google アカウントでの操作 (約3分〜15分 / パスワード預かり不要)** が必要。
- 送信された内容はシート **`Inquiries`** (`受付日時` / `お名前` / `メールアドレス` / `屋号・会社名` / `ご相談内容` / `送信元`) へ自動追記される。
- 無料 Gmail (`MailApp`) 上限は **1日100通** (通知 + 自動返信で **実質1日50件まで**。超過時はメール送信のみスキップし、シート記録は継続)。
- **配布用原本 `/copy` URL** (作成済・全案件使い回し):
  - `https://docs.google.com/spreadsheets/d/1nD35wI1nevpaDdFbuA9_aBJCPqxIGZ3XvwN-nQ6kez8/copy`
  - ソースコード: [`./poc/gas/contact_form_handler.gs`](./poc/gas/contact_form_handler.gs)
  - 画像付き顧客ガイド元データ: [`./src/client-guide/gas-setup.html`](./src/client-guide/gas-setup.html) *(PDF化または案内文として利用)*

### 手順 A: Turnstile 発行 (作業者[弊社])
```powershell
npx.cmd wrangler whoami
$env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
npx.cmd wrangler turnstile widget create "<案件名>" --domain "<プロジェクト名>.pages.dev" --mode managed
```
- **`Site Key`**: 作業者の手元に控える (手順 C で `public/index.html` に設定)。
- **`Secret Key`**: 原本 `/copy` URL (および GAS設定ガイド) とあわせて依頼様へ送る。

### 手順 B: 依頼様[管理者]側 Google 作業 (パスワード預かり不要)
1. 案内された「配布用 `/copy` URL」を開き、**「コピーを作成」** をクリックする (GAS コード入りのシートが複製される)。
2. **`拡張機能 → Apps Script`** を開き、左メニュー歯車 (**プロジェクトの設定**) → **スクリプト プロパティ** に以下 **3項目** を登録して保存する:
   - `NOTIFY_EMAIL`: 依頼様[管理者]の通知受信用メールアドレス
   - `BRAND_NAME`: 自動返信メールの件名・署名に表示する屋号/サイト名
   - `TURNSTILE_SECRET_KEY`: 作業者から共有された Turnstile `Secret Key`
   - *(※`contact_form_handler.gs` は `SpreadsheetApp.getActiveSpreadsheet()` 自動取得と `AUTO_REPLY_ENABLED = 'true'` 既定に対応済みのため、`SPREADSHEET_ID` と `AUTO_REPLY_ENABLED` の入力は不要。返信先を変えたい場合のみ `REPLY_TO_EMAIL` を追加可。)*
3. 右上の **`デプロイ → 新しいデプロイ`** → 種類の選択 **ウェブアプリ** で設定し、アクセスを承認する:
   - `新しい説明文`: 任意 (空欄可)
   - `次のユーザーとして実行`: **`自分`**
   - `アクセスできるユーザー`: **`全員`** *(一番下の「全員」)*
   - 「このアプリは Google で確認されていません」→ **`詳細 (Advanced)` → `Go to <プロジェクト名> (unsafe)`** をクリックする。
   - **`Select what <プロジェクト名> can access`** で **3項目すべてにチェック** を入れて `Continue` (`許可`) をクリックする:
     - `See, edit, create, and delete all your Google Sheets spreadsheets`
     - `Connect to an external service`
     - `Send email as you`
4. 表示された **ウェブアプリ URL (`https://script.google.com/macros/s/.../exec`)** を作業者へ共有する。

### 手順 C: Cloudflare Pages 公開・4点通電確認 (作業者[弊社])
1. 納品用 LP の `public/index.html` に以下2点を設定する (`functions/` や `RESEND_API_KEY` は不要):
   - **`data-gas-endpoint`**: 依頼様から共有された GAS ウェブアプリ URL
   - **`data-sitekey`**: 手順 A で控えた Turnstile `Site Key`
2. PowerShell からデプロイする:
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler whoami
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
   npx.cmd wrangler pages deploy public --project-name="<プロジェクト名>" --branch=main
   ```
3. 本番URLから別メールアドレスで1件テスト送信し、**4点すべて** を確認する:
   1. ブラウザ上で CORS エラーが出ず完了表示になること
   2. スプレッドシート内に **`Inquiries`** シートが自動作成され、1行追記されること
   3. `NOTIFY_EMAIL` 宛に通知メール (`Reply-To` がお客様アドレス) が届くこと
   4. お客様役の別アドレス宛に **`【自動返信】お問い合わせありがとうございます (<BRAND_NAME>)`** が届くこと

---

## 付録B (任意利用の裏ツール / 通常運用対象外・アーカイブ資産)

ファイルは削除せず保管していますが、Sprint 003 以降の通常フローでは必須としません。

- **任意利用の裏ツール (受注管理台帳)**:
  - スプレッドシート (`PJ-004_受注管理台帳`): `https://docs.google.com/spreadsheets/d/1SF5dK9Gbv-sYzZ30zjIqdOGveKjpAaLHFCg52-iDsyI/edit?gid=0#gid=0`
  - Apps Script (`PJ-004_受注管理台帳GAS`): `https://script.google.com/u/0/home/projects/1jYEIhAGf3rLs_DBT8tvncfjJOWOnDjzk6t7CPr8EczlZJq2sb1x3UYp8/edit`
  - ソースコード: [`./tools/gas/order_ledger_handler.gs`](./tools/gas/order_ledger_handler.gs)
  - 案件数が増えた時など必要に応じ任意で利用する。
- **通常運用対象外 (アーカイブ扱い)**:
  - 署名付きURL 403制御ミドルウェア: `src/client-guide/functions/_middleware.js`
  - 暗号化キー通知API: `src/client-guide/functions/api/notify-key.js`
  - ローカルツール群: `tools/make_guide_url.mjs` / `tools/decrypt_client_key.mjs` / `tools/generate_case_runbook.mjs` / `tools/generate_case_runbook.bat`
  - ローカル秘密鍵: `secrets/guide_signing_secret.txt` / `secrets/notify_key_private.pem` (Bitwarden直下に保管・未使用・絶対に公開しない)
