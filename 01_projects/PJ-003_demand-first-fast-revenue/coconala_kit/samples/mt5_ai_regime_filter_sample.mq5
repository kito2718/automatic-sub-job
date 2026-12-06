//+------------------------------------------------------------------+
//|                               mt5_ai_regime_filter_sample.mq5    |
//|                    kito2718 Lab - Reference Template (MQL5)      |
//|  ※クライアント指定仕様のシステム実装代行向け参考テンプレート      |
//+------------------------------------------------------------------+
#property copyright "kito2718 Lab"
#property version   "1.00"
#property strict

//--- 依頼者側で設定する外部パラメータ (APIキーはコードへ直書きしない)
input string   InpApiEndpoint   = "https://api.openai.com/v1/chat/completions"; // API Endpoint (MT5許可URL登録必須)
input string   InpModelName     = "gpt-4o-mini";                                // 使用モデル名
input string   InpApiKey        = "YOUR_API_KEY_HERE";                          // お客様ご自身のAPIキー
input int      InpFastMaPeriod  = 20;                                           // 短期移動平均線期間
input int      InpSlowMaPeriod  = 50;                                           // 長期移動平均線期間
input string   InpSystemPrompt  = "Analyze market regime and reply strictly with ALLOW or SKIP."; // 依頼者指定プロンプト
input int      InpTimeoutMs     = 5000;                                         // WebRequestタイムアウト(ms)

datetime g_lastBarTime = 0;
int      g_fastHandle  = INVALID_HANDLE;
int      g_slowHandle  = INVALID_HANDLE;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   if(StringLen(InpApiKey) == 0 || InpApiKey == "YOUR_API_KEY_HERE")
   {
      Print("[WARN] APIキーが未設定です。パラメータ欄にお客様のAPIキーを入力してください。");
   }

   g_fastHandle = iMA(_Symbol, PERIOD_CURRENT, InpFastMaPeriod, 0, MODE_SMA, PRICE_CLOSE);
   g_slowHandle = iMA(_Symbol, PERIOD_CURRENT, InpSlowMaPeriod, 0, MODE_SMA, PRICE_CLOSE);

   if(g_fastHandle == INVALID_HANDLE || g_slowHandle == INVALID_HANDLE)
   {
      Print("[ERROR] インジケーターハンドルの初期化に失敗しました。");
      return(INIT_FAILED);
   }

   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   if(g_fastHandle != INVALID_HANDLE) IndicatorRelease(g_fastHandle);
   if(g_slowHandle != INVALID_HANDLE) IndicatorRelease(g_slowHandle);
}

//+------------------------------------------------------------------+
//| JSON 文字列エスケープ用ヘルパー                                   |
//+------------------------------------------------------------------+
string EscapeJson(const string raw)
{
   string out = raw;
   StringReplace(out, "\\", "\\\\");
   StringReplace(out, "\"", "\\\"");
   StringReplace(out, "\r", "\\r");
   StringReplace(out, "\n", "\\n");
   StringReplace(out, "\t", "\\t");
   return(out);
}

//+------------------------------------------------------------------+
//| 足確定時のみ AI 判定を呼び出す (WebRequest同期処理による遅延対策)  |
//| 注意: WebRequest() はストラテジーテスターでは動作しません。       |
//|       無料デモ口座のリアルタイムチャート上で動作確認を行います。  |
//+------------------------------------------------------------------+
string QueryAiFilter(const double fastMa, const double slowMa, const double closePrice)
{
   if(MQLInfoInteger(MQL_TESTER))
   {
      // ストラテジーテスター上では外部HTTP通信不可のため安全側スキップ
      return("TESTER_SKIP");
   }

   string userContent = StringFormat(
      "Symbol=%s TF=%s Close=%.5f FastMA=%.5f SlowMA=%.5f",
      _Symbol, EnumToString((ENUM_TIMEFRAMES)_Period), closePrice, fastMa, slowMa
   );

   string body = StringFormat(
      "{\"model\":\"%s\",\"messages\":[{\"role\":\"system\",\"content\":\"%s\"},{\"role\":\"user\",\"content\":\"%s\"}],\"max_tokens\":16}",
      EscapeJson(InpModelName), EscapeJson(InpSystemPrompt), EscapeJson(userContent)
   );

   char postData[];
   char resultData[];
   string resultHeaders = "";
   StringToCharArray(body, postData, 0, StringLen(body), CP_UTF8);

   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + InpApiKey + "\r\n";

   ResetLastError();
   int status = WebRequest("POST", InpApiEndpoint, headers, InpTimeoutMs, postData, resultData, resultHeaders);
   if(status != 200)
   {
      PrintFormat("[WARN] WebRequest failed. status=%d err=%d (MT5許可URL設定を確認してください)", status, GetLastError());
      return("ERROR");
   }

   string responseText = CharArrayToString(resultData, 0, WHOLE_ARRAY, CP_UTF8);
   if(StringFind(responseText, "ALLOW") >= 0) return("ALLOW");
   return("SKIP");
}

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
{
   datetime barTime = iTime(_Symbol, PERIOD_CURRENT, 0);
   if(barTime == 0 || barTime == g_lastBarTime)
      return; // 足確定時のみ1回実行し、API課金と同期遅延を抑制

   g_lastBarTime = barTime;

   double fastBuf[2], slowBuf[2], closeBuf[2];
   if(CopyBuffer(g_fastHandle, 0, 1, 1, fastBuf) <= 0) return;
   if(CopyBuffer(g_slowHandle, 0, 1, 1, slowBuf) <= 0) return;
   if(CopyClose(_Symbol, PERIOD_CURRENT, 1, 1, closeBuf) <= 0) return;

   string decision = QueryAiFilter(fastBuf[0], slowBuf[0], closeBuf[0]);
   PrintFormat("[INFO] Bar=%s Decision=%s", TimeToString(barTime), decision);
}
//+------------------------------------------------------------------+
