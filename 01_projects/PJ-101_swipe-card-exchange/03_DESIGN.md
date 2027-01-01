# デザイン方針(Design Guide): [PJ-101] ShuttoMeish

- **プロジェクトID**: PJ-101
- **アプリ名**: ShuttoMeish
- **作成日**: 2027-01-01
- **関連ドキュメント**: [02_BRAINSTORM.md](02_BRAINSTORM.md) / [02_DISCOVERY_RESEARCH.md](02_DISCOVERY_RESEARCH.md)

---

## 1. デザイン基本コンセプト

1. **デフォルトは「明るめ(ライトモード基準)」**
   - 昼間のカフェ・オフィス・交流会など明るい場所で初対面の相手に画面を見せても、爽やかで安心感があり「変なアプリ感」が出ないトーンにする。
   - 明るい背景の上に**トレカ本体が主役としてくっきり浮き上がる**見せ方を狙う。
2. **ダークモードは端末設定に自動追従**
   - OSでダークモードを選択しているユーザーには自動で暗めの画面に切り替える(`isSystemInDarkTheme()` / `prefers-color-scheme: dark`)。
   - 将来的にアプリ内の手動切替(`システム連動 / ライト / ダーク`)を足せる構造にしておく。
3. **省電力グラフィック背景(デフォルトカメラなし)**
   - ブレスト[断片12](02_BRAINSTORM.md)の通り、デフォルト交換画面の背景にはカメラを使わず、軽快なグラデーション＋ほのかな光彩の「トレカフィールド背景」を採用する。
   - カメラは紙名刺の表・裏スキャンや任意のAR鑑賞など、ボタンを押した時だけオンデマンド起動する。

---

## 2. ライト(デフォルト) vs ダーク 画面イメージ

![ライトモード(デフォルト)とダークモードの画面比較](images/design_01_light_vs_dark.svg)

---

## 3. カラーパレット & デザイントークン(Android / Web 共通)

![カラーパレットとトレカテーマ見本](images/design_02_color_palette.svg)

| トークン名 | 用途 | Light Mode(デフォルト) | Dark Mode(設定連動) |
| :--- | :--- | :---: | :---: |
| `bg_canvas` | 画面全体のベース背景 | `#F8FAFC` | `#0B1020` |
| `bg_canvas_accent` | 交換画面グラデーション下端 | `#EEF2FF` → `#FCE7F3` | `#1E1B4B` → `#020617` |
| `surface_card` | 一覧・入力カード背景 | `#FFFFFF` | `#111827` |
| `surface_bar` | レーダーバー・下部ナビ | `#FFFFFF` (半透明白) | `#0F172A` (半透明紺) |
| `text_primary` | 見出し・本文 | `#0F172A` | `#F8FAFC` |
| `text_secondary` | 補足・未選択ラベル | `#475569` | `#94A3B8` |
| `accent_primary` | 選択状態・バッジ・リンク | `#4F46E5` | `#7DD3FC` |
| `accent_action` | `シュッと飛ばす` 主役ボタン | `#EC4899` | `#F472B6` |
| `status_live` | 実機レーダー検知・再会表示 | `#10B981` | `#34D399` |
| `status_demo` | デモ相手・注目ハイライト | `#F59E0B` | `#FDE047` |
| `border_subtle` | 枠線・区切り線 | `#CBD5E1` | `#334155` |

---

## 4. トレカ本体の見せ方(ライト背景で映える工夫)

- **柔らかい色付きドロップシャドウ**:
  - 明るい背景では真っ黒の影より、`#4F46E5` や枠テーマ色の薄い影を使うとカードが気持ちよく宙に浮いて見える。
- **パール / オーロラ虹色反射**:
  - 白〜淡いラベンダー基調の表面でも安っぽく見えないよう、斜めの白光沢(`white 55%` → 透明)とグラデーション枠(`ホロプリズム` / `サイバーブルー` / `サンセットゴールド`)で「キラ加工感」を出す。
- **視線誘導の優先順**:
  - **表面**: ① 表示名 & 16タイプ属性バッジ → ② 中央ビジュアル(写真/アバター/イニシャル) → ③ しょうもない好き/嫌い(フレーバーテキスト) → ④ 所有資格バッジ(今後追加)
  - **裏面**: ① Instagram / Facebook / X 等の直飛びボタン → ② 会話の糸口・名前エピソード・3秒音声 → ③ 交換日時・再会回数ログ

---

## 5. Android / Web での実装方針

### Android(Jetpack Compose)
- `ShuttoMeishTheme` で `lightColorScheme(...)` と `darkColorScheme(...)` の両方を定義し、`darkTheme: Boolean = isSystemInDarkTheme()` で自動切替する。
- 各画面(`ExchangeScreen` / `BinderScreen` / `MyCardEditScreen` / `TradingCardView`)に直書きしているダーク固定色(`Color(0xFF0B1020)` 等)は、`MaterialTheme.colorScheme` 参照へ置き換える。
- `themes.xml` のベースも `Theme.Material.Light.NoActionBar` のまま、エッジトゥエッジ時のステータスバー/ナビバーアイコン明暗(`WindowInsetsControllerCompat.isAppearanceLightStatusBars`)をモードに合わせて切り替える。

### Webアプリ(PWA / 将来実装)
- CSSカスタムプロパティ(`:root`)に **Light Mode(デフォルト)** のトークンを定義する。
- `@media (prefers-color-scheme: dark)` ブロックで **Dark Mode** のトークンだけを上書きする(JS不要でOS設定に自動追従)。

```css
:root {
  --bg-canvas: #f8fafc;
  --surface-card: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --accent-primary: #4f46e5;
  --accent-action: #ec4899;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-canvas: #0b1020;
    --surface-card: #111827;
    --text-primary: #f8fafc;
    --text-secondary: #94a3b8;
    --accent-primary: #7dd3fc;
    --accent-action: #f472b6;
  }
}
```

---

## 6. アプリアイコン(ShuttoMeish)

![ShuttoMeish アプリアイコン見本](images/design_03_app_icon.svg)

- **モチーフ**: 空へ「シュッ!」と飛んでいくホログラム加工のトレカ + 光の軌跡 + キラ星。
- **Android実装ファイル**:
  - `res/drawable/ic_launcher_background.xml` (インディゴ `#4F46E5` → スカイ `#38BDF8` → ピンク `#EC4899` グラデーション + 光彩)
  - `res/drawable/ic_launcher_foreground.xml` (残像カード・スピードライン・光沢トレカ・アバター/プロフィールライン・キラ星)
  - `res/drawable/ic_launcher_monochrome.xml` (Pixel Android 13〜17の Material You テーマアイコン対応)
  - `res/mipmap-anydpi-v26/ic_launcher.xml` / `ic_launcher_round.xml`
- ライト/ダークどちらの壁紙の上でも見分けやすく、ホーム画面の小さなサイズでも「カードが飛ぶアプリ」と一目で伝わる構成。

---

## 7. これから膨らませたいデザイン断片(未確定メモ)

- ロゴタイプ / ストア掲載用ビジュアル(アイコン自体は `v0.02` で試作済)
- マイバインダーの見た目(トレカらしい9ポケット・3列グリッド表示 vs 今のリスト表示)
- 紙の質感(和紙・活版印刷の凹凸・透明アクリル・蓄光)の再現方法
- カード着弾・同時空中合体・共鳴/衝突のパーティクル演出
- 16タイプ性格ごとの属性カラーやシンボルマーク
