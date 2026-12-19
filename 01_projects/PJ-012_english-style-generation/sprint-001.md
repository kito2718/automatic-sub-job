# Sprint 001: [PJ-012] 海外(英語)向け文章構造解析＆再現生成(英語圏エッセイ・技術発信)

- **期間**: 2026-12-13 〜 2026-12-27 (2週間目安)
- **Sprint Goal(このスプリントで達成する目的)**: ターゲット英語媒体・参考英語コーパスの選定方針を確定し、英語一次記事(面白い vs 平凡)の定量分析と対照リバースエンジニアリングを通じて、英語圏向け構成パターン集・PO英語ボイスプロファイル初版および日本語話者PO向け検閲プロトコルを整備する。

---

## 1. 仮説(Hypothesis)
> このスプリント(調査・実装・検証)で何を検証するか。

「Medium・DEV.to等の英語圏読者向けに、日本語記事の直訳ではなく、英語圏の客観的評価指標(HNポイント・リアクション数・コメント数等)と文化的背景から選んだ全文無料一次記事の帰納的構造解析により『英語構成パターン＋PO英語ボイスプロファイル』と『文化的背景・意図の日本語解説付き検閲プロトコル』を構築すれば、英語ネイティブにとって自然で面白く、かつ英語話者でないPO自身も理屈で納得して品質判断できる英語記事を再現生成できる基盤が作れるはずだ」

---

## 2. Sprint Backlog(調査・実装タスク)
> 調査タスクも実装タスクもすべてここに並べます。

- [x] [調査・設計] ターゲット英語媒体・ジャンルと参考英語コーパスの選定方針策定(`PBI-001` — [02_CORPUS_AND_MEDIA_STRATEGY.md](02_CORPUS_AND_MEDIA_STRATEGY.md) v1.0確定)
  - [x] 投稿先(Medium / DEV.to / Substack)と参考コーパス源(全文無料記事限定: HN高評価ブログ・Substack無料記事・DEV.to体験記、Mediumはペイウォール多数のため除外)の役割分離を確定
  - [x] ~~POの好み擦り合わせ(6サンプルへの主観評価)~~ → 2026-12-17 PO方針修正により廃止。英語圏の**客観指標(アクセス・いいね・HNポイント・コメント数等)＋文化的背景**を主軸に評価する方針へ確定([02a_TONE_CALIBRATION_SAMPLES.md](02a_TONE_CALIBRATION_SAMPLES.md)はスタイル類型リファレンスへ位置づけ変更)
- [x] [実装・調査] 英語記事(面白さ vs 人間・平凡 vs ボット)の収集・定量分析スクリプト(`src/`)作成＆客観指標＋文化的背景による対照リバースエンジニアリング(`PBI-002` v2.0 — [03_ANALYSIS_METHODOLOGY_EN.md](03_ANALYSIS_METHODOLOGY_EN.md) / [04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md))
  - [x] HN Algolia(URL完全一致) / DEV.to / Substack無料記事・ユーモア個人ブログから`tier_funny`(24本)・`tier_human_flat`(26本)・`tier_bot_slop`(28本)の計78本＋コメント426件(反論分離済)を`corpus/`へ収集([src/collect_en_corpus.py](src/collect_en_corpus.py))
  - [x] 英語定量分析スクリプト([src/analyze_en_corpus.py](src/analyze_en_corpus.py))をv2化し、層A(人間vsボット)＋層B(面白さvs人間・平凡)と現代LLM癖を定量比較
  - [x] **`tier_funny` 16本＋`tier_human_flat` 10本の全文精読**を実施し、英語圏ユーモアの6大装置・人間平凡群の4大失速原因・著作権衛生遵守の対照分析レポート(v2.0)を作成
- [x] [設計] 英語向け構成パターン集([EN_ARTICLE_PATTERNS.md](EN_ARTICLE_PATTERNS.md) v2.0)＆PO英語ボイスプロファイル([EN_WRITING_STYLE.md](EN_WRITING_STYLE.md) v2.0)の作成(`PBI-003` — Opusレビュー反映済)
  - [x] 全文精読から帰納抽出した6パターン(`P-EN1`〜`P-EN6`)＋`PJ-010`コールバック4技法・二重ギアチェンジの英語移植＋層A/B失速対策を整理
  - [x] 層Aパスゲート・層B目標帯・**現代AI癖上限キャップ＆禁止リスト**・PO英語ボイスv2.0・**3本同時生成の安定性検証プロトコル**を定義
- [ ] [設計・実装] 日本語話者PO向けの英文品質・面白さ検閲プロトコル(`REVIEW_PROTOCOL.md`＋文化的背景・意図の日本語解説フォーマット＋AI臭/DEV.to規約チェッカー)の整備(`PBI-004`)

---

## 3. 作業ログ・計測結果(Progress & Measure)
### 進捗・調査メモ
- 2026-12-13: POより憲章承認を受領。`01_PROJECTS_DASHBOARD.md`を`Discovery & Build (調査・実装)`へ更新し、`sprint-001`を開始。著作権遵守のため`.gitignore`へ`01_projects/*/corpus/`を追加。`PBI-001`として[02_CORPUS_AND_MEDIA_STRATEGY.md](02_CORPUS_AND_MEDIA_STRATEGY.md)(v0.1ドラフト)を作成し、PO確認待ち。
- 2026-12-13: POとの認識合わせにより、「投稿先(出口: Medium・DEV.to・Substack)」と「参考コーパス源(全文無料記事に限定: HN高評価個人ブログ・Substack無料記事・DEV.to体験記、Mediumはペイウォール多数のためメインコーパス源から除外)」を分離する方針を確認。POの好み・トーン擦り合わせ用として全文無料6サンプル([02a_TONE_CALIBRATION_SAMPLES.md](02a_TONE_CALIBRATION_SAMPLES.md))を作成・提示。
- 2026-12-17: PO指摘を受け、`sprint-001.md`のSprint Backlogにサブタスクを明記して進行内容が一目で分かる構成へ修正。またPO方針修正(英語圏の笑いをPO主観で判定する比重を下げ、アクセス数・いいね数・HNポイント・コメント数などの**客観指標**と**文化的背景**から評価する方式へ変更)を反映し、`02_CORPUS_AND_MEDIA_STRATEGY.md`をv1.0確定(`PBI-001`完了)。次は`PBI-002`へ進む。
- 2026-12-17: 5層・4ステップ解析手順([03_ANALYSIS_METHODOLOGY_EN.md](03_ANALYSIS_METHODOLOGY_EN.md))を確定し、`PBI-002`を実行。全文無料コーパス80本(`tier_best`=28 / `tier_good`=24 / `tier_generic`=28)と読者コメント924件を収集・定量分析し、[04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md)を作成(`PBI-002`完了)。主な発見: 一人称率(中央値3.18% vs 0.02%)・短縮形率(中央値20.91 vs 0.49/1k語)・引用率・Deadpan表現・反LinkedInスロップ文化の決定的差異と5つの英語構成パターン(`P-EN1`〜`P-EN5`)を特定。次は`PBI-003`へ進む。
- 2026-12-17: `PBI-003`として[EN_ARTICLE_PATTERNS.md](EN_ARTICLE_PATTERNS.md) v1.0および[EN_WRITING_STYLE.md](EN_WRITING_STYLE.md) v1.0を作成後、Claude Opusによるクロスレビュー([05_REVIEW_OPUS.md](05_REVIEW_OPUS.md))を実施。「人間vsボットに留まり面白さの差別化が弱い」「HN誤マッチ/スレッド重複」「全文精読不足」「現代LLM癖の助長リスク」「一部著作権表現の残存」「安定性ループ不在」の重大指摘を受領。
- 2026-12-17: Opusレビュー指摘を全件反映し、`PBI-002`再分析＆`PBI-003`改訂(v2.0)を完遂。`tier_funny`(24本) vs `tier_human_flat`(26本) vs `tier_bot_slop`(28本)の2層分離収集(HN完全URL一致・重複ゼロ)と16＋10本の全文精読を実施。結果、`tier_human_flat`は現代AI癖が`tier_funny`の1.8倍(`0.64` vs `0.35`)・末尾質問締め`7.7%` vs `0.0%`・語り括弧ゼロ偏重という決定的差分を特定し、[04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md)・[EN_ARTICLE_PATTERNS.md](EN_ARTICLE_PATTERNS.md)・[EN_WRITING_STYLE.md](EN_WRITING_STYLE.md)をv2.0へ全面改訂(自作例100%化・現代AI癖上限キャップ・`PJ-010`コールバック4技法移植・安定性検証プロトコル追加)。次は`PBI-004`または再レビューへ進む。
- 2026-12-17: PO合意に基づき、2点(①層5コメント評価を笑い単語単体ではなく「笑い反応＋体験談連鎖＋定番言及」の複合軸としDry Wit取りこぼしを防止、②ユーモア特化エッセイからは構造のみを学び語り口は等身大のインディー開発者トーンを守る線引き)を[03_ANALYSIS_METHODOLOGY_EN.md](03_ANALYSIS_METHODOLOGY_EN.md)・[04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md)・[EN_ARTICLE_PATTERNS.md](EN_ARTICLE_PATTERNS.md)・[EN_WRITING_STYLE.md](EN_WRITING_STYLE.md)へ反映。Opus再レビュー待ち。

### 実験・計測結果(MVP公開時など)
- **現在のAI依存度**: 解析スクリプトはPythonルールベース＋記事生成・解説はAI活用・最終検閲はPO

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト(時間 / 円) | 0円 | 0円(予定) | 無料API・公開プラットフォーム活用 |
| 反応(PV / リアクション / コメント) | - | - | テスト記事公開(`PBI-005`)後に計測 |
| 収益(円) | - | - | 海外導線展開後に計測 |

---

## 4. 学びとふりかえり(Review, Learn & KPT)
- **判定**: *(スプリント終了時に記載: `Continue (継続)` / `Scale (拡大)` / `Pivot (改善・方針転換)` / `Archive (撤退・学び完了)`)*
- **できたこと / 得られた学び(失敗からの知見含む)**:
  - *(未記載)*
- **ルールベース化への課題**:
  - *(未記載)*
- **Keep(続けること) / Problem(課題) / Try(次に試すこと)**:
  - Keep:
  - Problem:
  - Try:
