# 負け組英語の悪あがき。 (Loser English)

心折れない・月数百円・侍イングリッシュ公認。
日本語交じりでそのまま話して、詰まった表現だけが勝手にメモ・再登場する超初心者向け英会話アプリの最小プロトタイプ(PWA)です。

- **維持費 0円構成**: 静的 HTML / CSS / JS のみ。サーバー・DB不要(すべてブラウザ内 `localStorage` に保存)。
- **音声直接理解**: 文字起こし(STT)を挟まず、録音音声を直接 Gemini Flash 系 API に送信。日英ミックスの理解と、実音ベースの侍イングリッシュ判定を行います。

## 1. 起動手順(PCローカル)

ブラウザのマイク権限を許可するため、`index.html` を直接ダブルクリックするのではなく、`localhost` 経由で開きます。

1. 同じフォルダの **`start_local.bat`** をダブルクリックする
2. ブラウザで `http://localhost:8765` が自動で開く

コマンドで起動する場合:

```powershell
cd "d:\BizOwn\000_Biw2\53_SideJob-with-AI_2xx\automatic-sub-job\01_projects\PJ-201_samurai-english-app\src"
python -m http.server 8765 --bind 127.0.0.1
```

## 2. Gemini API キーの設定(まずは無料枠でOK)

1. Google AI Studio APIキー作成画面を開く: https://aistudio.google.com/apikey
   - (参考) 無料枠上限の確認: https://aistudio.google.com/rate-limit
   - (参考) 公式料金表: https://ai.google.dev/gemini-api/docs/pricing
2. Googleアカウントでログインし、「APIキーを作成(Create API key)」をクリック
3. アプリ右上の ⚙️(設定) を開き、発行されたキーを貼り付けて保存

> **セキュリティ注意**
> - APIキーはお使いのブラウザ(`localStorage`)にのみ保存され、ソースコードや Git には含まれません。
> - 無料枠では送信内容(音声・テキスト)がサービス改善に利用される場合があります。機密情報や個人情報は話さない前提でご試用ください。

## 3. キーなしでのデモ体験

APIキーをまだ取得していなくても、画面上部の「まずはキーなしでデモ体験」を押すか、そのまま会話することでモック応答を使ってUI・侍イングリッシュ判定カード・自動表現メモ・音声読み上げを試せます。

## 4. 主な機能(Proto v0.1)

- **日英ミックス録音 / テキスト入力**: マイクボタンで録音(最大60秒・キャンセル可)またはテキスト送信
- **今日のゆるいお題チップ**: 「何を話せばいいか分からない」沈黙を回避
- **侍イングリッシュ判定カード**: 訛りはスルー、意味が取り違えられる致命傷だけ優しく1点指摘(赤い✕や赤点はなし)
- **日本語質問の専用回答カード**: 分からない表現はその場で日本語で聞いて吸収
- **詰まった表現の自動メモ帳**: 会話中に詰まった表現が自動保存され、「このメモを混ぜて会話スタート」で再登場させられる
- **音声読み上げ(TTS)**: 通常再生 / 🐢ゆっくり再生(0.7x)
- **今月の概算コスト表示**: ターン数・トークン数・有料枠換算の概算円表示

## 5. テスト公開(Cloudflare Pages / 無料・自動HTTPS)

- **公開URL**: https://samurai-english-app.pages.dev
- **Cloudflare Pages 管理画面**: https://dash.cloudflare.com/
- **構成**: 静的6ファイル(`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon.svg`)＋検索避け用 `robots.txt`(`Disallow: /`)のみ公開。`start_local.bat` / `README.md` / APIキーは未公開。

### スマホで使い始める手順
1. スマホのブラウザ(Brave / Chrome / Safari)で https://samurai-english-app.pages.dev を開く
2. 右上の ⚙️(設定) → `🤖 AI・API` タブに自分の Gemini API キーを貼り付けて「キーを保存」(ブラウザ内 `localStorage` のみに保存)
3. ブラウザメニューから「ホーム画面に追加」を押す

### 再デプロイコマンド(更新時)

```powershell
$src = "d:\BizOwn\000_Biw2\53_SideJob-with-AI_2xx\automatic-sub-job\01_projects\PJ-201_samurai-english-app\src"
$stage = Join-Path $env:TEMP "pj201-pages-deploy"
if (Test-Path $stage) { Remove-Item -Path $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
foreach ($f in @("index.html","styles.css","app.js","manifest.json","sw.js","icon.svg")) {
  Copy-Item -Path (Join-Path $src $f) -Destination (Join-Path $stage $f) -Force
}
[System.IO.File]::WriteAllText((Join-Path $stage "robots.txt"), "User-agent: *`nDisallow: /`n", [System.Text.Encoding]::UTF8)
npx.cmd --yes wrangler pages deploy $stage --project-name=samurai-english-app --branch=main
Remove-Item -Path $stage -Recurse -Force
```

- 注意: 公開URLを第三者へ広く配布する場合は、課金保護・キー管理(Workerプロキシ等)を別途設計します。
