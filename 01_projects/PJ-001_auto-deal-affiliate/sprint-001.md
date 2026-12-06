# Sprint 001: [PJ-001] セール・値下げ監視 × 自動配信アフィリエイトBot

- **期間**: 2026-12-01 〜 2026-12-08 (1週間目安)
- **ステータス**: 完了・アーカイブ (2026-12-06: 楽天503・Yahoo!アカウント制約の外部ブロッカーおよび収益見込みの低さから、PO判断で `Archived (撤退・学び完了)` としクローズ)
- **Sprint Goal (このスプリントで達成する目的)**: 利用規約をクリアし、初期コストゼロで自動取得・自動配信が可能な「EC API × 配信先」の組み合わせを確定させ、テスト投稿まで動かす。

---

## 1. 仮説 (Hypothesis)
「楽天ウェブサービスAPI等のオープンな公式APIと無料枠の配信チャネル（X API Free枠等）を組み合わせれば、初期費用ゼロ・審査待ち最小限で、規約遵守のルールベース自動アフィリエイト配信パイプラインを1週間以内に構築できるはずだ」

---

## 2. Sprint Backlog (調査・実装タスク)
- [x] [調査] EC・アフィリエイトAPIの調査（楽天API・Yahoo!ショッピングAPI・Amazon PA-API・もしもアフィリエイト等について、API取得のハードル・初期売上条件・SNS自動投稿の規約可否を比較）
- [x] [調査] 配信チャネルの調査（X API Freeプランの月間投稿上限・自動化ポリシー、および代替手段としてのBluesky / Threads / Web自動更新等の比較）
- [x] [設計] 最初に狙うニッチジャンル（ガジェット・PC周辺機器）と判定ルールの決定
- [x] [実装] `src/` にデータ取得＋フィルタリング＋テスト出力スクリプトを作成
- [x] [PO作業 / 最優先ブロッカー] PJ-001 用の公開URL (GitHub Pages) の準備 (公開完了: `https://kito2718.github.io/today-sale-info/`)
- [x] [PO作業] 楽天アフィリエイト管理画面のサイト情報登録 (`Today Sale Info` / `https://kito2718.github.io/today-sale-info/` / 1位)

### Yahoo!ショッピング API (v3) 先行ルート (案A・最優先)
- [ ] [PO作業 / 最優先ブロッカー] Yahoo!デベロッパーネットワークでのアプリ登録・Client ID (`appid`) 発行 (`https://kito2718.github.io/today-sale-info/` を登録、審査なし・即時発行) と Bitwarden / `src/.env` 設定 (`PBI-013`)
- [x] [Dev作業] `src/deal_watcher.py` の Yahoo!ショッピング API (v3) 対応 (`--source yahoo` / `rakuten` 切替、`affiliate_type=vc` 対応、必須クレジット表記 `Web Services by Yahoo! JAPAN` 対応) (`PBI-014`)
- [ ] [検証 / Blocked] Yahoo!ショッピング API (v3) 実疎通確認・`today-sale-info` (`docs/index.html`) への実商品データ公開 (`PBI-013` / `PBI-014` 完了後)
- [ ] [PO作業 / Blocked] バリューコマース (ASP) 登録および Yahoo!ショッピング提携申請・`affiliate_id` 取得と Bitwarden / `src/.env` 設定 (実商品公開後に申請) (`PBI-015`)

### SNS 配信・認証管理・最終検証
- [ ] [PO作業] 配信先SNS (Bluesky) の専用アカウント準備・アプリパスワード発行 (SNSテスト投稿を行う場合) (`PBI-012`)
- [ ] [PO作業] Bitwarden への認証情報・パスワード登録と `src/.env` 設定 (Yahoo! Client ID / バリューコマース ID / 楽天キー / Bluesky 認証情報等を随時管理) (`PBI-009`)
- [ ] [実装 / Blocked] `src/deal_watcher.py` への Bluesky 実投稿機能追加 (SNS自動投稿を行う場合)
- [ ] [検証 / Blocked] アフィリエイトリンク付きでの最終テスト公開・テスト投稿の実施

### 楽天ルート (503 復旧待ち・継続監視)
- [ ] [PO & Dev継続監視] 楽天ウェブサービス (`webservice.rakuten.co.jp`) の 503 復旧チェック (PO・Google Antigravity 双方で随時確認、必要に応じて `webservice.faq.rakuten.net` へ問い合わせ) (`PBI-016`)
- [ ] [PO作業 / 保留(楽天503待ち)] Rakuten Developers へのアプリ登録・認証情報取得 (`applicationId` / `accessKey` および `affiliateId` 確認) ※503復旧次第再開 (`PBI-008` / `PBI-011` 残)

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-01: プロジェクト憲章 (`00_PROJECT_CHARTER.md`) およびバックログ策定完了。PO承認 (Go) を受けて調査・実装を開始。
- 2026-12-01: **EC・アフィリエイトAPI調査結果**
  - **Amazon Creators API**: 旧PA-API 5.0は2026年に完全廃止。後継のCreators APIは「直近30日間に発送済み適格売上10件以上」が必須条件となっており、ゼロスタートの初期APIとしては不適（見送り）。
  - **楽天ウェブサービス API (新基盤 `openapi.rakuten.co.jp`)**: 旧 `app.rakuten.co.jp` は2026年5月に廃止済み。新仕様では `applicationId` + `accessKey` の併用および許可ドメイン (`Referer` / `Origin`) またはIP登録が必須だが、初期売上条件なし・無料で利用可能。閉鎖ツール（LINE/メール/DM）への自動送信やスパム的な大量自動投稿、楽天ROOM全自動投稿、他社アフィリエイトとの不適切な混在は規約禁止。
  - **Yahoo!ショッピング API + 公式アフィリエイト / バリューコマース**: 2026年1月開始の公式アフィリエイトは審査なし・無料（PayPayポイント報酬）。バリューコマース経由でのAPI連携も可能であり、第2候補として位置づけ。
- 2026-12-01: **配信チャネル調査結果**
  - **X API**: 従来の無料Freeプランは事実上終了し、Pay-Per-Use（従量課金・最低約5ドル〜チャージ）へ移行。初期0円検証の次の拡大フェーズ向け。
  - **Bluesky API (AT Protocol)**: 完全無料（アプリパスワード発行のみで即自動投稿可能）。アフィリエイト自体は禁止されていないが、スパム連投は厳禁（1日1〜3件の厳選配信が必須）。
  - **静的Webページ (GitHub Pages等)**: 完全無料。楽天新APIの `Referer`（許可ドメイン）要件とも相性が良く、SEO資産にもなる。
- 2026-12-01: **初期アーキテクチャ & 判定ルール設計**
  - 採用構成: `楽天ウェブサービス新API (IchibaItem Search)` → ルールベース厳選フィルタ → `静的HTMLページ生成 (output/index.html)` ＋ `SNS投稿文生成 (output/posts.txt / Bluesky連携想定)`。
  - 初期ジャンル（暫定デフォルト）: ガジェット・PC周辺機器（高単価・高ポイント還元・レビュー数フィルタが効きやすいため）。
  - 判定ルール: 価格 `2,000円〜30,000円` / レビュー `20件以上` / 評価 `★4.0以上` / ポイント `5倍以上` / 重複 `itemCode` 除外 / 1回最大3件。
- 2026-12-01: `src/deal_watcher.py` 実装完了。`--mock --dry-run` にて5件のサンプルから条件合致の2件を正常抽出し、`#PR` 表記付き投稿テキスト（167文字・149文字）および静的HTML生成を確認（終了コード0）。
- 2026-12-02: PO作業(楽天ウェブサービスへのアプリ登録)をブロッカータスクとしてスプリントバックログおよび `01_BACKLOG.md` に追加。
- 2026-12-02: 認証情報・パスワード管理のため、Bitwarden への登録作業を POタスク (`PBI-009`) としてスプリントバックログおよび `01_BACKLOG.md` に追加。
- 2026-12-02: Sprint 001 完了までの前提タスクの抜け漏れを棚卸しし、GitHub Pages 公開URL準備 (`PBI-010`)、楽天アフィリエイトのサイト情報登録 (`PBI-011`)、Blueskyアカウント準備 (`PBI-012`)、および `deal_watcher.py` のBluesky実投稿実装を依存関係順にバックログへ反映。
- 2026-12-02: PBI-010 完了。GitHub Pages 公開URL (https://kito2718.github.io/today-sale-info/) の公開を確認。
- 2026-12-02: 楽天アフィリエイト管理画面にて `Today Sale Info` (`https://kito2718.github.io/today-sale-info/` / 1位) のサイト情報登録を完了。一方、`webservice.rakuten.co.jp` が 503 エラーでアクセス不可。
- 2026-12-03: `webservice.rakuten.co.jp` の 503 が継続しているため、PO判断で「案A」を採用。楽天 503 は PO・Google Antigravity 双方で継続監視 (`PBI-016`) しつつ、先行して Yahoo!ショッピング API (v3) ルート (`PBI-013`〜`PBI-015`) で実データ取得・サイト公開・バリューコマース申請へ進める方針に変更。
- 2026-12-03: PBI-014 完了。`src/deal_watcher.py` に Yahoo!ショッピング API (v3) 対応 (`--source yahoo` / `rakuten` 切替、`--min-point-rate`、`--output-html`、`affiliate_type=vc`、Yahoo!規定クレジット表記、モック検証) を実装し、`src/.env.example` と `src/README.md` を更新。
- 2026-12-04: 楽天ウェブサービス (503) および Yahoo! JAPAN ID の確認を実施したが、本日も解消せず。Sprint 001 は継続チェックしつつ一時停止とし、新規フロー用として `sprint-002.md` を立ち上げ。
- 2026-12-04: 代替フロー候補①〜③ (①他EC/ASP APIルート、②認証不要公開セールAPI/RSS×Web自動公開、③GitHub Actions自動デプロイ＋Bluesky自動投稿基盤先行) は Sprint 001 系のアイデア候補として保持する方針に決定。新規プロジェクトは PJ-002 / PJ-701 として別途起票。
- 2026-12-06: PO判断により `PJ-001` を `Archived (撤退・学び完了)` としてクローズ決定。楽天503長期継続およびYahoo! JAPAN IDの携帯番号縛りにより実API疎通が進められない点に加え、フォロワー0の自動配信×低料率アフィリエイトでは月3万円規模の収益見込みが低いと評価。得られた知見をふりかえりに記録して他プロジェクトへリソース集中。

### 実験・計測結果 (MVP公開時など)
- **現在のAI依存度**: 構築のみAI（運用は完全ルールベース）

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | 0円 | 0円 (確認済み) | 標準ライブラリのみ・無料枠構成で維持費ゼロ |
| 反応 (PV / DL / CV) | - | - | APIキー設定・公開後に計測 |
| 収益 (円) | - | - | APIキー設定・公開後に計測 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Archive (撤退・学び完了)`
- **できたこと / 得られた学び (失敗からの知見含む)**:
  - 2026年時点の主要EC API(Amazon Creators API の直近30日売上10件条件、楽天新API `openapi.rakuten.co.jp` 仕様および503障害リスク、Yahoo! JAPAN ID の携帯番号1回線1ID制約とASP審査)およびSNS API(X無料枠終了、Bluesky AT Protocol無料自動化)の一次情報を把握できた。
  - 「外部プラットフォームのアカウント・API・審査に強く依存する構成」は初期検証で容易にブロックされるという学びを得て、`PJ-002` の「外部APIゼロ・完全ローカル完結」方針へ即座に活かせた。
  - 規約配慮のフィルタリング・HTML/投稿生成スクリプト (`src/deal_watcher.py`)、GitHub Pages 公開手順、Bitwarden + `accounts-inventory.md` による認証情報管理の共通基盤を整備できた。
  - 単純なセール情報自動抽出Botは既存ツール(Keepa等)との差別化が難しく、低料率(1〜4%)×ゼロ集客状態では収益化ハードルが高いことも確認できた。
- **ルールベース化への課題**:
  - ロジック自体は完全ルールベース化(`deal_watcher.py`)できたが、データ供給元(外部EC API)と集客チャネル(SNS/SEO)がプラットフォーム規約・障害・認証制約の単一障害点になる。
- **Keep (続けること) / Problem (課題) / Try (次に試すこと)**:
  - Keep: 実装前にAPI規約・アカウント要件を調査し、モック検証で早く動かす進め方。詰まったら早めに撤退判断して学びを回収する姿勢。
  - Problem: 収益試算(必要CV数・集客導線)と外部アカウント制約の検証が十分でないままAPI依存案件に着手した点。
  - Try: 次期プロジェクトでは「外部API・審査に依存しない構成」や「需要・集客導線・単価が先に見える商材」を優先する(`PJ-002` / `PJ-701` や `ideas.md` の需要調査 `[付箋A-01]` を活用)。
