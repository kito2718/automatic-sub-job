# DESIGN.md: [PJ-004] 商用ゼロコストLPサービス | UI・ビジュアル・設計基準書

> **このドキュメントの位置づけ**: `PJ-004` の顧客向けガイド (`src/client-guide/`) および今後の商用LPテンプレート (`src/lp-template/` 予定) に共通する、画面の見た目・ライト/ダークモード仕様・コンポーネント構成・法務/セキュリティ基準を定めた設計書です。
> **作成経緯**: 見た目ルールは先行試作 `src/client-guide/index.html` をベースとし、ライト/ダーク仕様・ディレクトリ設計・誠実表記チェック項目は [`PJ-008/DESIGN.md`](../PJ-008_get-the-gap/DESIGN.md) を参考に統合しました (2026-12-13 / 2026-12-26 参照先を `PJ-008` へ更新)。

---

## 1. 基本コンセプト & ターゲット体験

- **ブランド名義**: `kito2718 Lab`
- **デザインコンセプト**: **「クリーン・誠実・非エンジニアでも迷わず操作できる安心感」**
  - 派手な装飾や過度なアニメーションは避け、ビジネス・個人事業主・小規模店舗のお客さまに信頼感を与える落ち着いたネイビーブルー基調 (`#0F4C81`) と高コントラストなカードUIを採用する。
  - パスワード共有不要・月額維持費0円という仕組みの透明性を、整理された情報階層と図解/スクリーンショットで直感的に伝える。
- **対象成果物**:
  1. **顧客向け準備・引き渡しガイド** (`src/client-guide/`): 受注後にお客さまへ渡す公開準備・メンバー招待・納品時解除マニュアル (`V-01`)
  2. **商用0円LPテンプレート** (`src/lp-template/` 予定): 枠①・枠②および各種オプション検証 (`V-03`〜`V-10`) の標準土台
- **ファーストビューで伝えること (ガイドページ)**:
  1. 所要時間目安 (`約10〜15分`)・パスワード共有不要・クレカ/SMS不要・月額0円の4つの安心バッジ
  2. 全体4ステップ (公開前 Step 1〜3 / 納品時 Step 4) の見通しと現在進捗

---

## 2. ライト / ダークモード仕様 (`PJ-006/DESIGN.md` 継承)

**「基本は明るいライトモードで表示し、端末 (OS/ブラウザ) をダークモードに設定している人だけ自動でダークモード表示になる」** 仕様を採用します。

1. **OS設定への自動追従 (`prefers-color-scheme`)**:
   - CSS のルート定義 (`:root`) を **ライトモード (白ベース)** にする。
   - `@media (prefers-color-scheme: dark)` ブロック (`html:not([data-theme="light"])`) でダークモード用のカラー変数を上書きする。
   - `<meta name="color-scheme" content="light dark">` と CSS `color-scheme: light dark;` を入れ、ブラウザ標準UI (スクロールバーやボタン) や読み込み直後のチラつきを防ぐ。
2. **手動切替ボタン (ツールバー / ヘッダー)**:
   - デフォルトは `OS自動 (auto)`。
   - ユーザーが任意に切り替えられるよう **`表示: 自動 / ライト / ダーク`** トグルを設置し、`localStorage` (`kito2718_pj004_theme_v1`) に保存する。
   - 初期描画時のチラつき (FOUC) を防ぐため、`<head>` 内の極小インラインスクリプトで `data-theme` 属性を即座に反映させる。
3. **印刷 / PDF保存時の強制ライトモード (`@media print`)**:
   - ダークモード表示中であっても、印刷・PDF保存時は必ず白背景・濃色文字のライト配色へ切り替える。

---

## 3. カラーパレット & タイポグラフィ (見た目ベース: `src/client-guide/index.html` 準拠)

背景・文字・強調色のコントラスト比 (WCAG AA 準拠目安) を確保します。

### 3-1. カラーシステム (Light / Dark 対比表)

| 役割 | Light モード (基本 / `client-guide` 準拠) | Dark モード (OS自動 / 手動切替) | 用途 |
| :--- | :--- | :--- | :--- |
| **ページ背景 (`--bg`)** | `#F6F8FB` (クールライトグレー) | `#0F172A` (深いスレート紺) | 画面全体のベース背景 |
| **カード背景 (`--surface`)** | `#FFFFFF` (純白) | `#1E293B` (濃紺グレー) | ステップカード・目次・ツールバー・FAQ |
| **サブ背景 (`--surface-muted`)** | `#F1F5F9` | `#334155` | 目次アイテム・チェック枠・UIパス背景 |
| **メイン文字 (`--text`)** | `#0F172A` | `#F1F5F9` | 見出し・本文・手順リスト |
| **補助文字 (`--text-muted`)** | `#475569` | `#94A3B8` | 注釈・所要時間・キャプション |
| **境界線 (`--border`)** | `#CBD5E1` | `#334155` | カード枠・区切り線・ボタン枠 |
| **ブランドプライマリ (`--primary`)** | `#0F4C81` (信頼のネイビー) | `#38BDF8` (視認性の高い水色) | ステップラベル・見出し強調・主要ボタン |
| **プライマリ薄背景 (`--primary-light`)** | `#E0F2FE` | `#0C4A6E` | ステップバッジ背景・ホバー強調 |
| **リンクアクセント (`--accent`)** | `#0284C7` | `#38BDF8` | 外部リンク・進捗バー始点 |
| **ヒーロー背景** | `linear-gradient(135deg, #0F172A 0%, #0F4C81 100%)` | 同左 (白文字固定) | ページ最上部のヒーロー帯 |
| **安心 / 完了 (`--ok-*`)** | 文字 `#065F46` / 背景 `#ECFDF5` / 枠 `#10B981` | 文字 `#6EE7B7` / 背景 `#064E3B` / 枠 `#10B981` | 安心ポイント・完了済みチェック状態 |
| **注意 (`--warn-*`)** | 文字 `#92400E` / 背景 `#FFFBEB` / 枠 `#F59E0B` | 文字 `#FDE68A` / 背景 `#451A03` / 枠 `#F59E0B` | APIキー1回表示などの重要注意喚起 |
| **絶対NG / 警告 (`--danger-*`)** | 文字 `#991B1B` / 背景 `#FEF2F2` / 枠 `#EF4444` | 文字 `#FCA5A5` / 背景 `#450A0A` / 枠 `#EF4444` | `Overall roles 33/33` 等絶対NG警告 |

### 3-2. タイポグラフィ・角丸・影ルール
- **日本語フォント**: `-apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic UI", Meiryo, sans-serif`
- **UIパス / コード表記**: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- **基本文字サイズ / 行間**: 本文 `16px` / `line-height: 1.7` (ガイド記事としての可読性重視)
- **数値幅揃え**: 進捗カウントや料金・表数値には `font-variant-numeric: tabular-nums;` を指定する。
- **角丸 / 影**: カード `border-radius: 12px;`、ヒーロー `16px`、`box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06)` (ダーク時は影を濃く調整)。

---

## 4. 画面レイアウト・コンポーネント・画像スロット仕様

### 4-1. レイアウト幅 & レスポンシブ
- **顧客向けガイド (`src/client-guide/`)**: 最大幅 **`860px`** (中央寄せ 1カラムで上から順に迷わず読める幅)
- **商用LPテンプレート (`src/lp-template/` 予定)**: 最大幅 **`1080px〜1120px`** (`PJ-006` 準拠)
- **スマホ版ブレイクポイント (`<= 600px`)**:
  - 余白・見出しサイズを圧縮し、ステップヘッダの所要時間バッジは縦積みへ切り替える。
  - タッチ操作しやすいボタン高・余白を確保する。

### 4-2. 共通コンポーネント構成 (ガイドページ)
1. **ヒーロー (`<header class="hero">`)**: ブランドバッジ・タイトル・概要・4つの安心バッジ
2. **操作ツールバー (`.toolbar`)**: 進捗プログレスバー (`0 / 4 完了`) ＋ **テーマ切替ボタン (`自動 / ライト / ダーク`)** ＋ チェックリセット ＋ 印刷 / PDF保存ボタン (`window.print()`)
3. **クイック目次 (`<nav class="toc">`)**: Step 1〜4 へのアンカー移動カード
4. **ステップカード (`<section class="card">`)**:
   - ステップヘッダ (ラベル・H2・目安時間)
   - 手順リスト (`<ol>`) ＋ UIパスハイライト (`.ui-path`)
   - **実画面スクリーンショット枠 (`.shot-figure`)**: `./images/01_〜09_.png` を配置
   - **補助SVG図解 (`.svg-box`)**: 権限設定の誤操作防止など図示が必要な箇所に併用
   - コールアウト3種 (`.callout-ok` / `.callout-warn` / `.callout-danger`)
   - コピーボタン付き返信テンプレート (`.share-template`)
   - 進捗チェックボックス (`.check-box`、`localStorage` 保存)
5. **FAQ アコーディオン (`<details class="faq-item">`)**: よくある質問の折りたたみ表示

### 4-3. 実画面スクリーンショット枠 (`.shot-figure`) と未配置時フォールバック仕様
POが後から実画面スクリーンショット (`./images/01_〜09_.png`) を差し込む運用に対応するため、HTML側は以下のルールで画像を表示する。
- 各手順箇所に `<figure class="shot-figure">` を設け、`<img src="./images/XX_....png" loading="lazy" alt="...">` とキャプションを配置する。
- **未配置時フォールバック**: 画像ファイルがまだ存在しない場合 (`onerror`)、壊れた画像アイコンを出さず `<img>` を非表示にして **`.shot-placeholder` (点線枠・予定ファイル名・対象画面・撮影時の赤枠/ぼかしポイント)** を表示する。
- POが `src/client-guide/images/` へ該当ファイル名で `.png` を保存すれば、HTMLコードを書き換えずそのまま実画面画像が表示される。

### 4-4. 印刷 / PDF保存仕様 (`@media print`)
- `.toolbar` と `.toc`、コピーボタンは印刷時に非表示 (`display: none`) とする。
- 未配置の `.shot-placeholder` も印刷レイアウト崩れを防ぐため整理し、`.card` と `.shot-figure`・`details.faq-item` には `break-inside: avoid` を適用する。

---

## 5. 運用ワークフロー & ディレクトリ設計 (`src/` 配下)

- **ビルド不要の静的構成**: 外部CDNの CSS / JS ライブラリには一切依存せず、素の `HTML / CSS / JS` だけで完結させる (Cloudflare Pages へそのまま配置可能)。
- **ガイド作成・更新ワークフロー**:
  1. 文言・手順構成の編集は **Markdown 正本 (`src/client-guide/client-setup-guide.md`)** で行う。
  2. 実画面スクリーンショットは **`src/client-guide/images/01_〜09_.png`** へ配置する。
  3. 正本の内容・画像ファイル名を **`src/client-guide/index.html`** へ反映し、Cloudflare Pages へ公開 (またはブラウザからPDF出力) して顧客へ案内する。

```text
01_projects/PJ-004_zero-cost-lp-service/
├── 00_PROJECT_CHARTER.md
├── 01_BACKLOG.md
├── DESIGN.md                       ← 本ファイル (UI・配色・設計基準)
├── POC_SUMMARY_REPORT.md           ← V-00〜V-10 の実現性・工数・採否まとめ
├── SERVICE_OPERATIONS_RUNBOOK.md   ← 確立済みの本番制作・公開・納品手順書
├── sprint-001.md
├── sprint-002.md
└── src/
    └── client-guide/
        ├── client-setup-guide.md   ← 文言修正・スクショ管理用のMarkdown正本
        ├── index.html              ← DESIGN.md 準拠の本番公開・PDF保存用HTML
        └── images/                 ← 実画面スクショ置き場 (01_〜09_.png)
            └── README.md
```

---

## 6. 法務・セキュリティ・誠実表記チェック項目 (`PJ-004` 憲章 & `PJ-006/DESIGN.md` 継承)

1. **検索インデックス回避・機密非露出**:
   - 顧客向け手順ガイド (`src/client-guide/index.html`) には `<meta name="robots" content="noindex, nofollow">` を必須とする。
   - 個人メールアドレス、APIキー、Account ID などの秘密情報は HTML / MD / スクリーンショット内に絶対に含めない (スクショ撮影時はぼかし・モザイク処理を必須とする)。
2. **「完全0円」誤認防止の誠実開示**:
   - `*.pages.dev` 利用時は月額・初期サーバー代0円だが、独自ドメイン利用時はドメイン取得・更新実費 (年1,500〜2,000円程度) がお客さま負担になることを明記する。
   - Resend 無料枠上限 (月3,000通 / 1日100通)・Cloudflare Pages ビルド上限 (月500回) を明記し、クレカ未登録なら勝手に課金されない点も正しく伝える。
3. **権限・セキュリティ事故防止**:
   - Cloudflare メンバー招待では **`Administrator` のみ ON** を明記し、`Overall roles 33/33` / `Super Administrator - All Privileges` を絶対NGとして赤枠警告する。
   - Resend APIキー発行では **`Sending access`** (最小権限) と **作成直後1回のみ表示** の注意喚起を必須とする。

---

## 7. 品質チェック・自動検証基準

`src/client-guide/index.html` の更新時は、Node.js による静的チェックで以下をすべて満たすことを確認する。

1. UTF-8 かつ外部CDN (`http://` / `https://` の `<script>` / `<link>`) 依存ゼロであること。
2. `<meta name="color-scheme" content="light dark">`、FOUC防止スクリプト、`@media (prefers-color-scheme: dark)`、手動テーマ切替ボタン、`tabular-nums` が実装されていること。
3. レスポンシブ `viewport` と `@media print` (強制ライトモード含む) が実装されていること。
4. 必須安全記載 (`Administrator` のみON、`Overall roles 33/33` / `Super Administrator - All Privileges` NG警告、`Sending access`、1回表示警告、納品時 `Remove` / 再招待再開案内、`noindex, nofollow`) が欠落していないこと。
5. 9枚の画像スロット (`01_〜09_.png`) が正本と一致して配置され、未配置時フォールバック表示があること。
6. 個人メールアドレス等の秘密情報および全角カッコ `[（）]` が含まれていないこと。
