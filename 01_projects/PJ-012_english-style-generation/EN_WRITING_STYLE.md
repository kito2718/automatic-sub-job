# EN_WRITING_STYLE: 英語圏文体・AI癖上限・PO英語ボイス＆安定性検証ガイド(v2.0)

> **出自(v2.0改訂)**: [04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md)(v2.0)の実測78記事(2層分離＋16＋10本全文精読)、Claude Opusレビュー([05_REVIEW_OPUS.md](05_REVIEW_OPUS.md))の指摘、および`PJ-701`([WRITING_STYLE.md](../PJ-701_2to-making-media/WRITING_STYLE.md) Section 10)のPOボイス仕様を統合したスタイルガイドです。
> **著作権衛生**: 第三者の原文フレーズ・見出し・末尾文は一切含まず、自作例のみで記載しています。

---

## 1. 2層アーキテクチャ: 「自然さ(層A)」と「面白さ(層B)」の分離基準

`PBI-002` v2の検証により、**「人間らしく自然な英語(層A)」を満たしても、それだけでは「面白い記事(層B)」にならない**ことが実測で証明されました。よって生成時は2段階の基準を使い分けます。

### 1.1 層A: 自然な人間英語のパスゲート(足切り基準)
`tier_human_flat` vs `tier_bot_slop`の比較から、以下を下回ると「ボット/無記名マニュアル臭」が確定するため**必須合格条件**とします。

| 指標 | ボット群(`tier_bot_slop`) | 層A 必須パス基準 |
| :--- | :---: | :--- |
| **一人称率(`I/me/my`)** | 0.38% (中央 0.02%) | **2.0%〜5.0%** (`1.0%`未満は即NG) |
| **短縮形(`/1,000語`)** | 2.72 (中央 0.49) | **18回以上 / 1,000語** (`12回`未満は硬直警報) |
| **古典AI定型語(`/1,000語`)** | 0.47 | **0回(完全禁止)** |

### 1.2 層B: 「面白い・引き込まれる英語」の目標帯(`tier_funny` vs `tier_human_flat`)

| 指標 | `tier_funny` 実測(平均/中央) | `tier_human_flat` 実測(平均/中央) | 層B 設計ターゲット |
| :--- | :---: | :---: | :--- |
| **本文語数** | 1,925 / 1,371語 | 1,146 / 885語 | Medium: 1,000〜2,200語 / DEV.to: 900〜1,800語 |
| **1文平均語数＆緩急(標準偏差)** | **16.1語 / SD 10.2** | 13.0語 / SD 8.4 | 平均**14〜17語**・SD**9〜12** (長い助走のあとに短文オチ) |
| **長文(25語超)比率** | **17.9%** | 8.8% | **13〜20%** (状況を溜める複文を惜しまない) |
| **二人称率(`you/your`)** | **2.48% / 2.17%** | 1.58% / 1.12% | **1.8%〜3.0%** (自分語り日記に閉じず読者を部屋に呼ぶ) |
| **語り括弧`()`(3語以上/1k)** | **1.98 / 1.29** | 1.24 / 0.00 | **1.0〜3.0回 / 1,000語** (略称展開ではなく本音・小声ツッコミ) |
| **引用・セリフ(`/1,000語`)** | **7.72 / 3.88** | 4.95 / 3.07 | **3.5〜8.0回 / 1,000語** (会話劇・常識人との掛け合い) |
| **疑問符`?`(本文中 / 末尾)** | 中 **5.03** / 末尾 **0.0%** | 中 3.01 / 末尾 **7.7%** | **本文中 3〜6回 / 末尾質問締めは0回(厳禁)** |
| **感嘆符`!`** | **1.20 / 0.59** | 0.50 / 0.00 | **0.5〜1.8回 / 1,000語** (Deadpan維持) |

---

## 2. 現代LLM特有の「AI文章の癖」上限ルール＆禁止リスト(Opus指摘反映)

`tier_human_flat`の実測で、**現代LLMが書きがちなカッコつけ構文は`tier_funny`の約1.8倍多く出現していた**ことが判明しました。人間が読んだ瞬間に「またLLMが書いた文体だ」と見抜かれる癖に対し、**禁止と上限キャップ**を設けます。

### 2.1 回数上限キャップ(超えたら即リライト)
1. **対比の決め台詞(`"X isn't Y. It's Z."` / `"It's not just X — it's Y."`)**: **1記事あたり最大1回まで**(`0回`推奨)。連打すると即座にAI臭くなる。
2. **emダッシュ(`—`)**: **1,000語あたり2回以下**。思考転換のここぞの1箇所だけに使い、各段落へばら撒かない。
3. **独立1行段落でのタメ演出**: **全段落の20%以下**。毎文改行してスッカスカの意識高い系スレッド風にしない。
4. **3点並べ(機械的Rule-of-Three)**: 「形容詞3連」「短文3連」を続けてリズムを作らない。
5. **末尾の読者誘導質問(`"What do you think? Let me know in the comments!"`)**: **0回(完全禁止)**。余韻または自虐オチで終わる。

### 2.2 禁止ワード・禁止フレーズ一覧
- **古典AI語彙(禁止)**: `delve`, `tapestry`, `testament`, `landscape`, `realm`, `robust`, `seamless`, `seamlessly`, `leverage`, `foster`, `crucial`, `embark`, `elevate`, `harness`, `pivotal`, `paramount`, `nuanced`, `myriad`, `ever-evolving`, `fast-paced`, `game-changer`, `transformative`, `unlock the power of`
- **現代LLM・SNSスロップ語彙(禁止)**: `Here's the thing`, `Let that sink in`, `The truth is`, `Spoiler alert:`, `Plot twist:`, `quietly`(比喩的擬人化としての連用), `At the end of the day`, `In today's fast-paced world`, `Let's dive in`, `It's worth noting`, `In conclusion`, `In summary`, `Not only X, but also Y`(多用禁止)

### 2.3 現代AI癖 → 自然な英語ボイス変換例(100%自作例)

| 現代AI癖あり(NG) | PO英語ボイス変換(OK) | 修正の要点 |
| :--- | :--- | :--- |
| *The bug wasn't in the API. It was in my assumptions. Let that sink in.* | *I spent forty minutes blaming the API before noticing I'd pointed it at yesterday's folder.* | 気取った対比と決め台詞を捨て、時間(`forty minutes`)とマヌケな事実を淡々と置く |
| *Here's the thing: building a tool quietly taught me a crucial lesson.* | *Halfway through week two, I realized I wouldn't use my own app even if someone paid me.* | `Here's the thing`/`quietly`/`crucial`を削除し、等身大の自虐に転換 |
| *What tools do you use to stay organized? Share your thoughts below!* | *The reminder script still runs every morning, mostly to remind me I haven't touched it.* | コメント乞食質問を廃止し、小さな現実皮肉で閉じる |

---

## 3. 英語圏で笑いを生む4大修辞エンジン(全文精読版)

1. **Setup-then-Punchline(長文助走→極短パンチライン)**:
   - 20〜35語の複文で状況・理屈・言い訳を真顔で積み上げた直後に、3〜6語の短い断定や3語以上の括弧ツッコミ`(...)`を落として落差を作る。
2. **Deadpan Literalism & Escalation(真顔で文字通りに暴走する)**:
   - 困った状況でも「大変だった！」と騒がず、淡々と細かい単位・条件・仮想ルールを1段階ずつ過剰に押し進める。
3. **Personification & Straight-Man Contrast(擬人化キャラ×常識人の衝突)**:
   - 自分の怠惰やAIの頑固さを人格・キャラクターとして扱い、真面目な側(または困っている自分)との温度差で見せる。
4. **Anti-Hype Concrete Receipts & Self-Arrow(実数レシート＋自虐95%)**:
   - 抽象形容詞を使わず回数・金額・時刻を出し、笑いの矢印は95%以上「見栄・忘れっぽさ・勘違いする自分」へ折り返す。他者やツールを腐して終わらない。

---

## 4. PO専用英語ボイスプロファイル(v2.0)

**基準トーン**: **"Conversational, understated, dry-wit indie builder"**

`00_PROJECT_CHARTER.md`の判断基準#2に基づき、特定英語地域の方言コスプレは行わず、[WRITING_STYLE.md](../PJ-701_2to-making-media/WRITING_STYLE.md) Section 10にあるPO本人の人柄(柔らかい人当たり・正直な迷い・軽やかな括弧ツッコミ・素直な自虐)を自然な英語へ写像します。

- **ユーモア特化エッセイとの距離感(構造だけ借りて芸風は借りない)**: 擬人化や段階エスカレーションといった「構造の装置」は積極的に取り入れる一方、語り口自体はコメディ作家の大仰なキャラ芝居に寄せず、等身大のインディー開発者(Julia Evans / Dynomight系の控えめで飾らない温度感)を維持します。

| PO日本語ボイスの特性(Sec.10) | 英語圏での表現方針 | 自然な自作英語フレーズ例 | 避けるべきNG表現 |
| :--- | :--- | :--- | :--- |
| **柔らかい呼びかけ**<br>(`いやさ、Gemini君〜`) | 角の立たない対話的導入 | `So I asked my AI helper...` / `To be fair,` | 攻撃的呼びかけ、過剰スラング連発 |
| **等身大の迷いを残す**<br>(`ぐずぐず迷うだけ迷ったんですけど`) | 正直なためらい・控えめな言い回し | `I put it off for three days.` / `I still wasn't sure why.` | `I immediately crushed it`, 100%断定煽り |
| **1拍遅れの括弧自虐**<br>(`(いや、持たんのですけど。)`) | 3〜8語の軽い括弧で小声の本音 | `(I had no idea what I was doing.)` / `(It did not help.)` | 長すぎる括弧解説、冷笑的な攻撃 |
| **素直な自虐と優しい着地**<br>(`そげん広がらんやったとです`) | 悲劇ぶらず肩の力を抜いた事実着地 | `Four people clicked it, and two were me.` | 被害者意識の愚痴、自己啓発まとめ調 |

---

## 5. プラットフォーム制約(DEV.to / Medium 共通確認)

- **Medium(エッセイ主軸)**: 1段落35〜55語目安。コードブロックや過剰な技術見出しを控え、会話・情景・コールバック中心の読み物にする。
- **DEV.to(技術記事・Build Log)**:
  - Mermaid図は生コード不可(`mermaid.ink/img/<base64url>`経由PNG＋GitHub RAW URLへ変換)。
  - GitHubアラート(`> [!WARNING]`等)不可(`⚠️`/`🔴`＋通常引用`>`)。
  - 丸付き数字(`①`〜`⑳`)不可(`(1)`〜`(20)`)。
  - `series`・`tags`付きFront Matter＋1200x630px PNGアイキャッチ。API連続時は30秒以上Sleep・PowerShell UTF-8読み込み厳守。

---

## 6. 「安定的に面白い」を測る安定性検証プロトコル(Opus指摘反映)

1回たまたま面白い英文が書けても「安定生成」にはなりません。新しい素材・パターンで検証する際は、以下の**3〜5本同時生成・多面評価ループ**を回します。

1. **同一素材からの複数案生成**: 1つの日本語一次メモ(制作日記・ログ)から、`Stage 1 ブループリント`を変えずに(または異なるパターンを当てて)**独立して3本**ドラフトを生成する。
2. **層A＋現代AI癖チェック(自動)**: 3本すべてに対し、`src/`チェッカーで以下を確認する:
   - 一人称`2.0〜5.0%` / 短縮形`18回/1k語以上` / 二人称`1.5%以上`
   - 現代AI癖上限(`対比決め台詞 <= 1` / `emダッシュ <= 2/1k` / `末尾質問 = 0` / 禁止語彙 = `0`)
3. **層Bルーブリック評価(PO＋AI審査)**: 3本すべてについて以下4項目の安定性を採点し、**3本中3本が合格点**に達するまでガイド・ブループリントを微調整する:
   - ① 冒頭4文以内に「違和感・葛藤・奇妙な場面」が立っているか？
   - ② 中盤で「キャラ対比」または「エスカレーション / 異分野翻訳」のギアチェンジがあるか？
   - ③ 冒頭の種が末尾で回収されているか(コールバック成立)？
   - ④ 日本語の文化的背景解説を読んで、POが「なぜこれが面白いか」に納得し、嘘・誇張・過剰攻撃がないと判断できるか？
