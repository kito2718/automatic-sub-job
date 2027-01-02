(() => {
  'use strict';

  // LocalStorage keys
  const KEYS = {
    apiKey: 'samurai_api_key',
    settings: 'samurai_settings',
    messages: 'samurai_messages',
    expressions: 'samurai_expressions',
    stats: 'samurai_stats',
    demoMode: 'samurai_demo_mode',
    verifiedModels: 'samurai_verified_models',
    verifiedTtsModel: 'samurai_verified_tts_model',
    clearedMissions: 'samurai_cleared_missions',
    threads: 'samurai_threads',
    activeThread: 'samurai_active_thread'
  };

  const MISSIONS = [
    {
      id: 'fukuoka_airport',
      label: '✈️ 福岡空港にて',
      goalJa: '国際線から地下鉄(空港線)や博多駅への行き方を教えてあげよう',
      openingEn: 'Excuse me! I just arrived at Fukuoka Airport. How can I go to Hakata Station?',
      openingJa: 'すみません！福岡空港に着いたばかりなんです。博多駅へはどうやって行けますか？',
      rolePrompt: 'あなたは福岡空港の国際線ターミナルに着いたばかりの外国人観光客。博多駅へ行きたい(無料連絡バスで国内線→地下鉄空港線2駅約5分、または直通バス/タクシー)。'
    },
    {
      id: 'fukuoka_subway',
      label: '🚇 福岡市営地下鉄にて',
      goalJa: '切符の買い方や天神・博多への乗り方を教えてあげよう',
      openingEn: 'Hi, sorry to bother you. I want to go to Tenjin by subway. How do I buy a ticket?',
      openingJa: 'すみません、お邪魔します。地下鉄で天神へ行きたいのですが、切符はどうやって買いますか？',
      rolePrompt: 'あなたは福岡市営地下鉄の券売機前で困っている外国人観光客。天神へ行きたいが切符の買い方(またはクレカタッチ/ICカード乗車、ホームの方向)が分からない。'
    },
    {
      id: 'hakata_station',
      label: '🚆 博多駅にて',
      goalJa: 'コインロッカーや新幹線/JR乗り場の方向を案内してあげよう',
      openingEn: 'Excuse me! My suitcase is very heavy. Where can I find a coin locker in Hakata Station?',
      openingJa: 'すみません！スーツケースがとても重くて…。博多駅でコインロッカーはどこにありますか？',
      rolePrompt: 'あなたは大きなスーツケースを持って博多駅でコインロッカーや乗り場を探している外国人観光客。'
    },
    {
      id: 'nakasu_yatai',
      label: '🍜 中洲・天神の屋台にて',
      goalJa: '屋台の注文方法やおすすめ料理を教えてあげよう',
      openingEn: "Hello! I really want to try a yatai food stall, but I'm nervous. What should I order first?",
      openingJa: 'こんにちは！屋台に行ってみたいんですが緊張して…。最初に何を注文したらいいですか？',
      rolePrompt: 'あなたは福岡の屋台(中洲・天神)に初めて挑戦したい外国人観光客。豚骨ラーメン・焼き鳥・明太子などおすすめや、並び方・現金払いなどのコツを聞きたい。'
    },
    {
      id: 'konbini_help',
      label: '🏪 コンビニにて',
      goalJa: 'おにぎりの具や温め方・会計のコツを助けてあげよう',
      openingEn: "Excuse me! I want to buy an onigiri, but I can't read Japanese. Which one is salmon or tuna?",
      openingJa: 'すみません！おにぎりを買いたいんですが日本語が読めなくて…。鮭かツナはどれですか？',
      rolePrompt: 'あなたは福岡のコンビニでおにぎりの具(鮭/ツナ/明太子など)やお弁当の温め方が分からず困っている外国人観光客。'
    },
    {
      id: 'dazaifu_way',
      label: '⛩️ 太宰府への行き方',
      goalJa: '天神から西鉄電車で太宰府天満宮へ行くヒントを伝えよう',
      openingEn: 'Hi! I want to visit Dazaifu Shrine today. Which train should I take from Tenjin?',
      openingJa: 'こんにちは！今日、太宰府天満宮に行きたいんです。天神からどの電車に乗ればいいですか？',
      rolePrompt: 'あなたは天神周辺で太宰府天満宮への行き方(西鉄福岡(天神)駅から西鉄電車、二日市で乗り換え等)に迷っている外国人観光客。'
    }
  ];

  const FALLBACK_TTS_MODELS = [
    'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
    'gemini-2.5-flash-preview-tts'
  ];
  const MAX_TTS_CACHE = 40;

  // Estimated paid-tier pricing (reference only, JPY/USD = 155)
  const USD_TO_JPY = 155;
  const MODEL_RATES = {
    'gemini-flash-latest': { inputPer1M: 0.30, outputPer1M: 2.50 },
    'gemini-3.5-flash-lite': { inputPer1M: 0.10, outputPer1M: 0.40 },
    'gemini-3.8-flash': { inputPer1M: 0.30, outputPer1M: 2.50 },
    'gemini-2.5-flash': { inputPer1M: 0.30, outputPer1M: 2.50 },
    'gemini-2.5-flash-lite': { inputPer1M: 0.10, outputPer1M: 0.40 }
  };

  const DEFAULT_MODEL_OPTIONS = [
    { value: 'gemini-flash-latest', label: 'gemini-flash-latest (初期値 / 自動検出で更新)' }
  ];

  const MAX_VERIFY_CANDIDATES = 15;
  const MODEL_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  const MAX_RECORD_SECONDS = 60;
  const HISTORY_LIMIT = 8; // last 4 turns
  const API_TIMEOUT_MS = 20000; // 20s per Gemini chat attempt
  const PING_TIMEOUT_MS = 10000; // 10s for model ping
  const TTS_TIMEOUT_MS = 15000; // 15s for Gemini TTS

  const DEFAULT_SETTINGS = {
    model: 'gemini-flash-latest',
    customModel: '',
    micDeviceId: '',
    voiceURI: '',
    ttsEngine: 'auto',
    ttsVoice: 'Zephyr',
    ttsModel: '',
    showJa: true,
    showFeedback: true,
    autoSpeak: true,
    autoSpeakMigratedV1: true,
    speechRate: 0.9
  };

  const RESPONSE_SCHEMA = {
    type: 'OBJECT',
    properties: {
      heard_text: {
        type: 'STRING',
        description: 'ユーザーの音声またはテキストから聞き取った内容(日英ミックスそのまま)。テキスト入力時もそのまま返す。'
      },
      reply_en: {
        type: 'STRING',
        description: '中学英語ベースで短め(1〜2文)の優しい英語返答。最後に必ず会話が続く簡単な質問を1つ添える。'
      },
      reply_ja: {
        type: 'STRING',
        description: 'reply_en の自然な日本語訳。'
      },
      answer_to_question_ja: {
        type: 'STRING',
        description: 'ユーザーが日本語で英語の表現や文法を質問していた場合の優しい回答(日本語)。質問がない場合は空文字。'
      },
      better_phrase: {
        type: 'OBJECT',
        properties: {
          en: { type: 'STRING', description: '中学英語で言える自然な言い換え(不要なら空文字)。' },
          ja: { type: 'STRING', description: 'その日本語訳。' },
          tip_ja: { type: 'STRING', description: '短いワンポイント解説。' }
        },
        required: ['en', 'ja', 'tip_ja']
      },
      samurai_pronunciation: {
        type: 'OBJECT',
        properties: {
          status: {
            type: 'STRING',
            enum: ['pass', 'minor_tip', 'fatal', 'text_only'],
            description: '音声入力時は通じれば迷わず pass。少しだけ気になる時は minor_tip。別単語に取り違えられる致命傷のみ fatal。テキスト入力時は text_only。'
          },
          headline: {
            type: 'STRING',
            description: '短い見出し(例: 侍イングリッシュ合格! / ワンポイント / ここだけ注意)。'
          },
          note_ja: {
            type: 'STRING',
            description: '日本語なまりは100%スルーし、優しい口調で書いたフィードバック(最大2文)。'
          }
        },
        required: ['status', 'headline', 'note_ja']
      },
      saved_expressions: {
        type: 'ARRAY',
        description: 'ユーザーが詰まった表現や日本語で質問した単語・フレーズ(最大2件)。特になければ空配列。',
        items: {
          type: 'OBJECT',
          properties: {
            en: { type: 'STRING' },
            ja: { type: 'STRING' },
            example_en: { type: 'STRING' },
            reason_ja: { type: 'STRING' }
          },
          required: ['en', 'ja', 'example_en', 'reason_ja']
        }
      },
      mission_cleared: {
        type: 'BOOLEAN',
        description: 'お助けミッション挑戦中で、ユーザーが観光客の困りごとを解決するヒントを少しでも伝えられたら true。それ以外は false。'
      },
      mission_clear_message_ja: {
        type: 'STRING',
        description: 'mission_cleared が true のときのお祝い一言メッセージ(日本語)。false なら空文字。'
      }
    },
    required: [
      'heard_text',
      'reply_en',
      'reply_ja',
      'answer_to_question_ja',
      'better_phrase',
      'samurai_pronunciation',
      'saved_expressions',
      'mission_cleared',
      'mission_clear_message_ja'
    ]
  };

  // App state
  let state = {
    apiKey: '',
    settings: { ...DEFAULT_SETTINGS },
    messages: [],
    expressions: [],
    stats: createEmptyStats(),
    demoMode: false,
    memoFilter: 'all',
    isSending: false,
    activeTopic: '',
    activeMissionId: '',
    activeThreadKey: 'free',
    threads: {},
    clearedMissions: [],
    jaVisibilityMap: {},
    feedbackVisibilityMap: {}
  };

  // Recording & level meter state
  let mediaRecorder = null;
  let mediaStream = null;
  let audioChunks = [];
  let recordTimerId = null;
  let recordSeconds = 0;
  let recordCancelled = false;
  let recAudioCtx = null;
  let recRafId = null;

  // Mic test state (settings modal)
  let testStream = null;
  let testAudioCtx = null;
  let testRafId = null;
  let isMicTesting = false;

  // Dynamic model options fetched from API
  let fetchedModels = [];
  let verifiedModelsUpdatedAt = '';
  let isVerifyingModels = false;
  const modelThinkingMode = new Map();

  // Live sending elapsed timer & abort controller
  let sendingStartedAt = 0;
  let sendingTimerId = null;
  let activeRequestController = null;
  let sendingStatusPrefix = '相棒AIが聴いて考えています…';
  let sendingAttemptModel = '';

  // Gemini TTS state & in-memory audio cache
  let verifiedTtsModel = '';
  let discoveredTtsModels = [];
  let currentAudioEl = null;
  let sharedAudioEl = null;
  let audioUnlocked = false;
  const ttsAudioCache = new Map();
  const SILENT_WAV_DATA_URL = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  let selectedVoice = null;
  let toastTimer = null;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function currentMonthKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function todayDateKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function yesterdayDateKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createEmptyStats() {
    return {
      month: currentMonthKey(),
      turns: 0,
      inputTokens: 0,
      outputTokens: 0,
      streak: 0,
      lastStudyDate: ''
    };
  }

  function uid() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function formatTime(dateObj = new Date()) {
    return dateObj.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  }

  function showToast(msg, duration = 2600) {
    const toast = $('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
  }

  // Persistence
  function loadState() {
    try {
      state.apiKey = localStorage.getItem(KEYS.apiKey) || '';
      const rawSettings = localStorage.getItem(KEYS.settings);
      if (rawSettings) {
        const parsedSettings = JSON.parse(rawSettings);
        state.settings = { ...DEFAULT_SETTINGS, ...parsedSettings };
        // One-time migration: turn on autoSpeak by default for existing browsers
        if (!parsedSettings.autoSpeakMigratedV1) {
          state.settings.autoSpeak = true;
          state.settings.autoSpeakMigratedV1 = true;
          localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
        }
      }
      const rawThreads = localStorage.getItem(KEYS.threads);
      if (rawThreads) {
        const parsedThreads = JSON.parse(rawThreads);
        if (parsedThreads && typeof parsedThreads === 'object') {
          state.threads = parsedThreads;
        }
      } else {
        // Migrate legacy single-timeline messages into the 'free' thread
        const rawMessages = localStorage.getItem(KEYS.messages);
        if (rawMessages) {
          const parsedMsgs = JSON.parse(rawMessages);
          if (Array.isArray(parsedMsgs) && parsedMsgs.length > 0) {
            state.threads.free = parsedMsgs;
          }
        }
      }

      const savedThread = localStorage.getItem(KEYS.activeThread) || 'free';
      state.activeThreadKey = savedThread;
      if (getMissionById(savedThread)) {
        const m = getMissionById(savedThread);
        state.activeMissionId = m.id;
        state.activeTopic = m.label;
      } else if (savedThread === 'review') {
        state.activeMissionId = '';
        state.activeTopic = '前回詰まった表現をこっそり復習';
      } else {
        state.activeThreadKey = 'free';
        state.activeMissionId = '';
        state.activeTopic = '自由トーク';
      }

      const rawExpr = localStorage.getItem(KEYS.expressions);
      if (rawExpr) state.expressions = JSON.parse(rawExpr);
      const rawStats = localStorage.getItem(KEYS.stats);
      if (rawStats) {
        const parsed = JSON.parse(rawStats);
        if (parsed.month !== currentMonthKey()) {
          state.stats = {
            ...createEmptyStats(),
            streak: parsed.streak || 0,
            lastStudyDate: parsed.lastStudyDate || ''
          };
        } else {
          state.stats = { ...createEmptyStats(), ...parsed };
        }
      }
      state.demoMode = localStorage.getItem(KEYS.demoMode) === 'true';
      const rawVerified = localStorage.getItem(KEYS.verifiedModels);
      if (rawVerified) {
        const parsedModels = JSON.parse(rawVerified);
        if (Array.isArray(parsedModels)) {
          // Legacy format compatibility
          fetchedModels = parsedModels;
          verifiedModelsUpdatedAt = '';
        } else if (parsedModels && Array.isArray(parsedModels.models)) {
          fetchedModels = parsedModels.models;
          verifiedModelsUpdatedAt = parsedModels.updatedAt || '';
        }
      }
      verifiedTtsModel = localStorage.getItem(KEYS.verifiedTtsModel) || '';
      const rawCleared = localStorage.getItem(KEYS.clearedMissions);
      if (rawCleared) {
        const parsedCleared = JSON.parse(rawCleared);
        if (Array.isArray(parsedCleared)) state.clearedMissions = parsedCleared;
      }
    } catch {
      // Ignore corrupt storage
    }

    if (!Array.isArray(state.threads[state.activeThreadKey]) || state.threads[state.activeThreadKey].length === 0) {
      const m = getMissionById(state.activeThreadKey);
      if (m) {
        state.threads[state.activeThreadKey] = [createMissionStarterMessage(m)];
      } else if (state.activeThreadKey === 'review') {
        state.threads.review = [];
      } else {
        state.threads.free = [createWelcomeMessage()];
      }
    }
    state.messages = state.threads[state.activeThreadKey];
  }

  function createMissionStarterMessage(mission) {
    return {
      id: uid(),
      role: 'ai',
      time: formatTime(),
      isMissionStarter: true,
      data: {
        heard_text: '',
        reply_en: mission.openingEn,
        reply_ja: mission.openingJa,
        answer_to_question_ja: `🎯 ミッション: ${mission.goalJa}(完璧な英語じゃなくてOK！日本語交じりや「〇〇って何て言うの？」と聞きながら助けてあげよう)`,
        better_phrase: { en: '', ja: '', tip_ja: '' },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [],
        mission_cleared: false,
        mission_clear_message_ja: ''
      }
    };
  }

  function saveMessages() {
    state.threads[state.activeThreadKey] = state.messages;
    try {
      localStorage.setItem(KEYS.threads, JSON.stringify(state.threads));
      localStorage.setItem(KEYS.activeThread, state.activeThreadKey);
    } catch {
      // Ignore storage quota issues
    }
  }

  function switchThread(threadKey) {
    const key = threadKey || 'free';
    // Persist current active thread first
    state.threads[state.activeThreadKey] = state.messages;

    state.activeThreadKey = key;
    const mission = getMissionById(key);
    let createdFresh = false;

    if (mission) {
      state.activeMissionId = mission.id;
      state.activeTopic = mission.label;
      if (!Array.isArray(state.threads[key]) || state.threads[key].length === 0) {
        state.threads[key] = [createMissionStarterMessage(mission)];
        createdFresh = true;
      }
    } else if (key === 'review') {
      state.activeMissionId = '';
      state.activeTopic = '前回詰まった表現をこっそり復習';
      if (!Array.isArray(state.threads[key])) {
        state.threads[key] = [];
        createdFresh = true;
      } else if (state.threads[key].length === 0) {
        createdFresh = true;
      }
    } else {
      state.activeThreadKey = 'free';
      state.activeMissionId = '';
      state.activeTopic = '自由トーク';
      if (!Array.isArray(state.threads.free) || state.threads.free.length === 0) {
        state.threads.free = [createWelcomeMessage()];
        createdFresh = true;
      }
    }

    state.messages = state.threads[state.activeThreadKey];
    saveMessages();
    renderTopicChips();
    renderChat();
    renderHeader();
    return createdFresh;
  }

  function resetCurrentThread() {
    if (state.isSending) return;
    const key = state.activeThreadKey;
    const mission = getMissionById(key);

    if (mission) {
      state.threads[key] = [createMissionStarterMessage(mission)];
      state.messages = state.threads[key];
      saveMessages();
      renderTopicChips();
      renderChat();
      showToast(`「${mission.label}」を最初からやり直します`);
      if (state.settings.autoSpeak) speakText(mission.openingEn);
      return;
    }

    if (key === 'review') {
      state.threads.review = [];
      state.messages = state.threads.review;
      saveMessages();
      startTopic('前回詰まった表現をこっそり復習');
      return;
    }

    state.threads.free = [createWelcomeMessage()];
    state.messages = state.threads.free;
    saveMessages();
    renderTopicChips();
    renderChat();
    showToast('自由トークを最初からやり直します');
  }

  function saveExpressions() {
    localStorage.setItem(KEYS.expressions, JSON.stringify(state.expressions));
  }

  function saveSettings() {
    localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
  }

  function saveStats() {
    localStorage.setItem(KEYS.stats, JSON.stringify(state.stats));
  }

  function saveClearedMissions() {
    localStorage.setItem(KEYS.clearedMissions, JSON.stringify(state.clearedMissions));
  }

  function getMissionById(id) {
    return MISSIONS.find((m) => m.id === id) || null;
  }

  function markMissionCleared(missionId) {
    if (!missionId) return false;
    if (!state.clearedMissions.includes(missionId)) {
      state.clearedMissions.push(missionId);
      saveClearedMissions();
      renderTopicChips();
      const mission = getMissionById(missionId);
      showToast(`🎉 ミッションクリア! ${mission ? mission.label : ''}`, 3600);
      return true;
    }
    renderTopicChips();
    return false;
  }

  function renderTopicChips() {
    const container = $('topicChips');
    const progressEl = $('missionProgressLabel');
    const goalBar = $('missionGoalBar');
    if (!container) return;

    container.innerHTML = '';
    const clearedCount = MISSIONS.filter((m) => state.clearedMissions.includes(m.id)).length;
    if (progressEl) {
      progressEl.textContent = `${clearedCount} / ${MISSIONS.length} クリア`;
    }

    MISSIONS.forEach((m) => {
      const isCleared = state.clearedMissions.includes(m.id);
      const isActive = state.activeMissionId === m.id;
      const cls = ['chip'];
      if (isCleared) cls.push('chip-cleared');
      if (isActive) cls.push('chip-active');
      const btn = el('button', cls.join(' '), `${isCleared ? '✅ ' : ''}${m.label}`);
      btn.type = 'button';
      btn.dataset.missionId = m.id;
      btn.title = m.goalJa;
      container.appendChild(btn);
    });

    const reviewBtn = el(
      'button',
      `chip chip-review${state.activeThreadKey === 'review' ? ' chip-active' : ''}`,
      '🔁 前回詰まった表現を復習'
    );
    reviewBtn.type = 'button';
    reviewBtn.dataset.topic = '前回詰まった表現をこっそり復習';
    container.appendChild(reviewBtn);

    const freeBtn = el(
      'button',
      `chip${state.activeThreadKey === 'free' ? ' chip-active' : ''}`,
      '🌱 自由トーク'
    );
    freeBtn.type = 'button';
    freeBtn.dataset.topic = '自由トーク';
    container.appendChild(freeBtn);

    if (goalBar) {
      goalBar.innerHTML = '';
      const activeMission = getMissionById(state.activeMissionId);
      if (activeMission) {
        const doneTag = state.clearedMissions.includes(activeMission.id) ? ' [クリア済]' : '';
        const textSpan = el('span', '', `🎯 挑戦中${doneTag}: ${activeMission.label} — ${activeMission.goalJa}(日本語交じり・質問OK!)`);
        const resetBtn = el('button', 'goal-reset-btn', '🔄 やり直す');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', resetCurrentThread);
        goalBar.appendChild(textSpan);
        goalBar.appendChild(resetBtn);
        goalBar.classList.remove('hidden');
      } else if (state.activeThreadKey === 'review') {
        const textSpan = el('span', '', '🔁 復習モード: 表現メモ帳の言葉を会話でこっそり練習中');
        const resetBtn = el('button', 'goal-reset-btn', '🔄 やり直す');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', resetCurrentThread);
        goalBar.appendChild(textSpan);
        goalBar.appendChild(resetBtn);
        goalBar.classList.remove('hidden');
      } else {
        goalBar.classList.add('hidden');
      }
    }
  }

  function activeModelName() {
    if (state.settings.model === 'custom') {
      return (state.settings.customModel || 'gemini-flash-latest').trim();
    }
    return state.settings.model || 'gemini-flash-latest';
  }

  function estimateCostJPY() {
    const model = activeModelName();
    const rate = MODEL_RATES[model] || MODEL_RATES['gemini-flash-latest'];
    const usd =
      (state.stats.inputTokens / 1_000_000) * rate.inputPer1M +
      (state.stats.outputTokens / 1_000_000) * rate.outputPer1M;
    return usd * USD_TO_JPY;
  }

  function createWelcomeMessage() {
    return {
      id: uid(),
      role: 'ai',
      time: formatTime(),
      data: {
        heard_text: '',
        reply_en: "Hi! Ready to help some lost tourists in Fukuoka? Pick a mission above and let's try!",
        reply_ja: 'やあ！福岡で困っている外国人観光客を助ける準備はいい？上のお助けミッションから1つ選んでみよう！',
        answer_to_question_ja: '「✈️ 福岡空港にて」「🚇 福岡市営地下鉄にて」などをタップすると観光客が話しかけてきます。日本語交じりでも、途中で「〇〇って何て言うの？」と質問してもOKです！',
        better_phrase: { en: '', ja: '', tip_ja: '' },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [],
        mission_cleared: false,
        mission_clear_message_ja: ''
      },
      isWelcome: true
    };
  }

  // Speech Synthesis (TTS)
  function scoreEnglishVoice(v) {
    const name = v.name || '';
    const lang = v.lang || '';
    let score = 0;
    if (/online.*natural|natural.*online/i.test(name)) score += 100;
    else if (/google\s*(us|uk)\s*english/i.test(name)) score += 80;
    else if (/samantha|daniel|alex|karen|moira|serena|martha/i.test(name)) score += 60;
    if (/aria|jenny|guy|ava|andrew|emma|brian|steffan|natural/i.test(name)) score += 40;
    if (/^en[-_]US$/i.test(lang)) score += 15;
    else if (/^en[-_]GB$/i.test(lang)) score += 10;
    else if (/^en[-_]/i.test(lang)) score += 5;
    if (/desktop/i.test(name)) score -= 5;
    return score;
  }

  function getEnglishVoices() {
    if (!('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    return voices
      .filter((v) => /^en[-_]/i.test(v.lang || ''))
      .sort((a, b) => scoreEnglishVoice(b) - scoreEnglishVoice(a) || a.name.localeCompare(b.name));
  }

  function pickEnglishVoice() {
    if (!('speechSynthesis' in window)) return;
    const enVoices = getEnglishVoices();
    if (enVoices.length === 0) {
      selectedVoice = null;
      return;
    }
    const savedUri = state.settings.voiceURI || '';
    if (savedUri) {
      const matched = enVoices.find((v) => v.voiceURI === savedUri);
      if (matched) {
        selectedVoice = matched;
        return;
      }
    }
    selectedVoice = enVoices[0];
  }

  function populateVoiceSelect() {
    const sel = $('voiceSelect');
    const hint = $('voiceStatusHint');
    if (!sel) return;

    const enVoices = getEnglishVoices();
    sel.innerHTML = '';

    if (enVoices.length === 0) {
      const opt = el('option', '', '英語音声が見つかりません(OS既定で再生)');
      opt.value = '';
      sel.appendChild(opt);
      if (hint) {
        hint.textContent = 'このブラウザには英語音声が入っていないため日本語訛りになる場合があります。Microsoft Edge や Google Chrome を使うと無料の自然な英語音声(Online Natural / Google US English)が使えます。';
      }
      return;
    }

    const best = enVoices[0];
    const autoOpt = el('option', '', `自動選択 (おすすめ: ${best.name})`);
    autoOpt.value = '';
    sel.appendChild(autoOpt);

    enVoices.forEach((v) => {
      const tag = /online.*natural|natural.*online/i.test(v.name)
        ? ' [自然◎]'
        : /google/i.test(v.name)
          ? ' [自然○]'
          : '';
      const opt = el('option', '', `${v.name} (${v.lang})${tag}`);
      opt.value = v.voiceURI;
      sel.appendChild(opt);
    });

    const savedUri = state.settings.voiceURI || '';
    sel.value = enVoices.some((v) => v.voiceURI === savedUri) ? savedUri : '';

    if (hint) {
      const hasNatural = enVoices.some((v) => /online.*natural|google/i.test(v.name));
      hint.textContent = hasNatural
        ? `検出した英語音声: ${enVoices.length}件。「▶ 試聴」で好みの声を選べます(Microsoft Online Natural や Google US English がネイティブに近くておすすめです)。`
        : `検出した英語音声: ${enVoices.length}件(標準音声のみ)。より自然なネイティブ発音で聴くなら Microsoft Edge の「Online (Natural)」音声や Google Chrome がおすすめです。`;
    }
  }

  function clearTtsAudioCache() {
    ttsAudioCache.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    ttsAudioCache.clear();
  }

  function stopAllSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (currentAudioEl) {
      try {
        currentAudioEl.pause();
        currentAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      currentAudioEl = null;
    }
  }

  function rankTtsModelId(id) {
    if (/flash-lite-tts/i.test(id)) return 0;
    if (/flash-tts/i.test(id)) return 1;
    if (/flash.*preview.*tts/i.test(id)) return 2;
    if (/tts/i.test(id)) return 3;
    return 9;
  }

  function renderTtsModelHint() {
    const hint = $('ttsModelHint');
    if (!hint) return;
    const engine = state.settings.ttsEngine || 'auto';
    const hasBrowserEn = getEnglishVoices().length > 0;
    const modelLabel = verifiedTtsModel ? `検出済みモデル: ${verifiedTtsModel}` : 'モデル: 初回再生時に自動検出';
    const cacheLabel = `キャッシュ: ${ttsAudioCache.size}件`;

    if (!state.apiKey) {
      hint.textContent = '※ APIキー未設定のため、現在はブラウザ標準音声で再生します。';
      return;
    }
    if (engine === 'browser') {
      hint.textContent = `現在はブラウザ標準を使用中(API消費0)。${modelLabel}`;
      return;
    }
    if (engine === 'auto') {
      hint.textContent = hasBrowserEn
        ? `自動判定: このブラウザは英語音声があるため「ブラウザ標準(0秒・API消費0)」を使用中。AI音声を試すなら上を「常にGemini AIネイティブ音声」に変更できます。`
        : `自動判定: このブラウザに英語音声がないため「Gemini AIネイティブ音声(無料枠)」を自動使用します! (${modelLabel} / ${cacheLabel})`;
      return;
    }
    hint.textContent = `同じ文の再再生や「ゆっくり」はキャッシュから0秒・API消費0で再生されます。(${modelLabel} / ${cacheLabel})`;
  }

  function base64ToUint8Array(b64) {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function pcm16ToWavBlob(pcmBytes, sampleRate = 24000, numChannels = 1) {
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const header = new ArrayBuffer(44);
    const view = new DataView(header);

    const writeAscii = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + pcmBytes.byteLength, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeAscii(36, 'data');
    view.setUint32(40, pcmBytes.byteLength, true);

    return new Blob([header, pcmBytes], { type: 'audio/wav' });
  }

  function audioInlineToBlobUrl(inlineData) {
    const mimeRaw = String(inlineData.mimeType || inlineData.mime_type || 'audio/pcm');
    const b64 = String(inlineData.data || '');
    const bytes = base64ToUint8Array(b64);

    if (/audio\/(wav|x-wav|mpeg|mp3|ogg|webm|mp4|aac|flac)/i.test(mimeRaw)) {
      const cleanMime = mimeRaw.split(';')[0].trim();
      return URL.createObjectURL(new Blob([bytes], { type: cleanMime }));
    }

    const rateMatch = mimeRaw.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const wavBlob = pcm16ToWavBlob(bytes, sampleRate, 1);
    return URL.createObjectURL(wavBlob);
  }

  async function resolveTtsModelCandidates(apiKey) {
    const list = [];
    const pushUnique = (id) => {
      if (id && !list.includes(id)) list.push(id);
    };

    if (verifiedTtsModel) pushUnique(verifiedTtsModel);
    discoveredTtsModels.forEach(pushUnique);

    if (discoveredTtsModels.length === 0 && apiKey) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
        if (res.ok) {
          const json = await res.json();
          const raw = Array.isArray(json.models) ? json.models : [];
          discoveredTtsModels = raw
            .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
            .map((m) => String(m.name || '').replace(/^models\//, ''))
            .filter((id) => /gemini/i.test(id) && /tts/i.test(id))
            .sort((a, b) => rankTtsModelId(a) - rankTtsModelId(b) || a.localeCompare(b));
          discoveredTtsModels.forEach(pushUnique);
        }
      } catch {
        // Use fallback list below
      }
    }

    FALLBACK_TTS_MODELS.forEach(pushUnique);
    return list;
  }

  async function generateGeminiTtsUrl(text, voiceOverride = '') {
    const voiceName = voiceOverride || state.settings.ttsVoice || 'Zephyr';
    const cacheKey = `${voiceName}::${text}`;
    if (ttsAudioCache.has(cacheKey)) {
      return { url: ttsAudioCache.get(cacheKey), cached: true };
    }

    const candidates = await resolveTtsModelCandidates(state.apiKey);
    let lastError = null;

    for (const model of candidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey)}`;
        const body = {
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName }
              }
            }
          }
        };

        let res;
        try {
          res = await fetchWithTimeout(
            url,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body)
            },
            TTS_TIMEOUT_MS
          );
        } catch (err) {
          lastError = err && err.isTimeout
            ? new Error(`${model}: タイムアウト(${Math.round(TTS_TIMEOUT_MS / 1000)}秒)`)
            : new Error(`${model}: ${(err && err.message) || 'ネットワークエラー'}`);
          break;
        }

        if (res.ok) {
          const json = await res.json();
          const cand = json.candidates && json.candidates[0];
          const parts = (cand && cand.content && cand.content.parts) || [];
          const audioPart = parts.find((p) => p.inlineData || p.inline_data);
          const inlineData = audioPart && (audioPart.inlineData || audioPart.inline_data);

          if (!inlineData || !inlineData.data) {
            lastError = new Error(`音声データが返りませんでした(${model})`);
            break;
          }

          const objUrl = audioInlineToBlobUrl(inlineData);

          if (ttsAudioCache.size >= MAX_TTS_CACHE) {
            const oldestKey = ttsAudioCache.keys().next().value;
            const oldestUrl = ttsAudioCache.get(oldestKey);
            ttsAudioCache.delete(oldestKey);
            try {
              URL.revokeObjectURL(oldestUrl);
            } catch {
              // ignore
            }
          }
          ttsAudioCache.set(cacheKey, objUrl);

          if (verifiedTtsModel !== model) {
            verifiedTtsModel = model;
            state.settings.ttsModel = model;
            saveSettings();
            localStorage.setItem(KEYS.verifiedTtsModel, model);
          }

          const usage = json.usageMetadata || {};
          recordTtsTokens(usage.promptTokenCount || 0, usage.candidatesTokenCount || 0);
          renderTtsModelHint();
          return { url: objUrl, cached: false, model };
        }

        if ((res.status === 503 || res.status === 500) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }

        let errMsg = '';
        try {
          const j = await res.json();
          errMsg = (j.error && j.error.message) || '';
        } catch {
          errMsg = '';
        }
        lastError = new Error(`${model}: HTTP ${res.status} ${errMsg}`);

        // If rate-limited on all keys or unauthorized, stop cycling immediately
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          if (res.status === 429) break; // try next TTS model just in case it has separate quota
          throw lastError;
        }
        // Move on to next candidate model for 404/400/503
        break;
      }
    }

    throw lastError || new Error('Gemini TTSモデルが見つかりませんでした');
  }

  function speakWithBrowser(text, rateOverride) {
    if (!('speechSynthesis' in window)) {
      showToast('このブラウザは音声読み上げに対応していません');
      return;
    }
    if (!selectedVoice) pickEnglishVoice();
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = selectedVoice ? selectedVoice.lang : 'en-US';
    if (selectedVoice) utter.voice = selectedVoice;
    utter.rate = rateOverride || state.settings.speechRate || 0.9;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  }

  async function speakText(text, rateOverride, options = {}) {
    if (!text) return;
    stopAllSpeech();

    const engine = options.forceEngine || state.settings.ttsEngine || 'auto';
    const hasBrowserEn = getEnglishVoices().length > 0;
    const useGemini =
      !!state.apiKey &&
      (engine === 'gemini_tts' || (engine === 'auto' && !hasBrowserEn));

    if (!useGemini) {
      speakWithBrowser(text, rateOverride);
      return;
    }

    const voiceName = options.voiceOverride || state.settings.ttsVoice || 'Zephyr';
    const isCached = ttsAudioCache.has(`${voiceName}::${text}`);
    if (!isCached) {
      showToast('🔊 ネイティブ音声を生成中…', 2000);
    }

    try {
      const { url } = await generateGeminiTtsUrl(text, voiceName);
      const audio = sharedAudioEl || new Audio();
      sharedAudioEl = audio;
      audio.src = url;
      audio.playbackRate = rateOverride || state.settings.speechRate || 0.9;
      currentAudioEl = audio;
      audio.onended = () => {
        if (currentAudioEl === audio) currentAudioEl = null;
      };
      try {
        await audio.play();
      } catch (playErr) {
        if (playErr && playErr.name === 'NotAllowedError') {
          showToast('🔇 ブラウザの制限で自動再生できませんでした(「🔊 再生」ボタンから聴けます)', 3200);
          return;
        }
        throw playErr;
      }
    } catch {
      showToast('AI音声の生成に失敗したためブラウザ標準で再生します', 2600);
      speakWithBrowser(text, rateOverride);
    }
  }

  function unlockAudioPlayback() {
    if (audioUnlocked) return;
    try {
      if (!sharedAudioEl) sharedAudioEl = new Audio();
      sharedAudioEl.src = SILENT_WAV_DATA_URL;
      const p = sharedAudioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          sharedAudioEl.pause();
          sharedAudioEl.currentTime = 0;
          audioUnlocked = true;
        }).catch(() => {});
      }
    } catch {
      // Ignore unlock errors on restricted environments
    }
  }

  function getLastAiReplyEn() {
    for (let i = state.messages.length - 1; i >= 0; i--) {
      const m = state.messages[i];
      if (m.role === 'ai' && m.data && m.data.reply_en) return m.data.reply_en;
    }
    return '';
  }

  // Header & Mode Rendering
  function renderHeader() {
    const today = todayDateKey();
    const isTodayDone = state.stats.lastStudyDate === today;
    $('streakPill').textContent = `🔥 ${state.stats.streak}日`;

    const todayPill = $('todayPill');
    if (isTodayDone) {
      todayPill.textContent = '今日: 達成!';
      todayPill.classList.add('done');
    } else {
      todayPill.textContent = '今日: あと1往復';
      todayPill.classList.remove('done');
    }

    const yen = estimateCostJPY();
    $('costPill').textContent = yen < 1 ? `換算 ¥${yen.toFixed(1)}` : `換算 ¥${Math.round(yen)}`;

    const learningCount = state.expressions.filter((e) => !e.mastered).length;
    $('memoCountBadge').textContent = String(learningCount);

    const fbToggle = $('feedbackToggle');
    if (fbToggle) {
      fbToggle.checked = !!state.settings.showFeedback;
    }

    const brandSub = $('brandSub');
    if (brandSub) {
      brandSub.textContent = state.apiKey
        ? `Loser English · ${activeModelName()}`
        : 'Loser English · デモモード';
    }

    // Banner / Mode bar
    if (!state.apiKey) {
      if (state.demoMode) {
        $('apiKeyBanner').classList.add('hidden');
        $('modeBadgeBar').classList.remove('hidden');
        $('modeBadgeText').textContent = '✨ デモモード体験中(APIキー不要・モック応答)';
      } else {
        $('apiKeyBanner').classList.remove('hidden');
        $('modeBadgeBar').classList.add('hidden');
      }
    } else {
      $('apiKeyBanner').classList.add('hidden');
      $('modeBadgeBar').classList.add('hidden');
    }
  }

  // Chat Rendering (safe DOM creation, no untrusted innerHTML)
  function renderChat() {
    const timeline = $('chatTimeline');
    timeline.innerHTML = '';

    state.messages.forEach((msg) => {
      if (msg.role === 'error') {
        const err = el('div', 'error-card', msg.text);
        timeline.appendChild(err);
        return;
      }

      const row = el('div', `msg-row ${msg.role}`);
      const elapsedTag = msg.elapsedSec
        ? ` (${msg.elapsedSec}秒${msg.model ? ` · ${msg.model}` : ''})`
        : '';
      const meta = el(
        'div',
        'msg-meta',
        msg.role === 'user'
          ? `あなた · ${msg.time || ''}`
          : `相棒AI · ${msg.time || ''}${msg.isDemo ? ' (デモ)' : ''}${elapsedTag}`
      );

      if (msg.role === 'user') {
        if (msg.isAudio) {
          const idx = state.messages.indexOf(msg);
          const nextMsg = idx >= 0 ? state.messages[idx + 1] : null;
          const fallbackHeard =
            nextMsg && nextMsg.role === 'ai' && nextMsg.fromAudio && nextMsg.data && nextMsg.data.heard_text
              ? nextMsg.data.heard_text.trim()
              : '';
          const heardText = (msg.heardText || fallbackHeard || '').trim();
          const isPending = state.isSending && idx === state.messages.length - 1 && !heardText && !msg.heardError;

          const bubble = el('div', 'bubble bubble-user');
          if (heardText) {
            bubble.textContent = heardText;
          } else if (isPending) {
            bubble.textContent = '聴き取り中…';
          } else {
            bubble.textContent = '音声メッセージ(聴き取りできませんでした)';
          }
          row.appendChild(bubble);
        } else {
          const bubble = el('div', 'bubble bubble-user');
          bubble.textContent = msg.text;
          row.appendChild(bubble);
        }
        row.appendChild(meta);
        timeline.appendChild(row);
        return;
      }

      // AI Message
      const data = msg.data || {};
      const feedback = el('div', 'feedback-stack');

      // Main English reply bubble
      const bubble = el('div', 'bubble bubble-ai');
      const replyP = el('p', 'ai-reply-en', data.reply_en || '');
      bubble.appendChild(replyP);

      const audioRow = el('div', 'ai-audio-row');
      const playBtn = el('button', 'audio-btn', '🔊 再生');
      playBtn.type = 'button';
      playBtn.addEventListener('click', () => speakText(data.reply_en));

      const slowBtn = el('button', 'audio-btn', '🐢 ゆっくり');
      slowBtn.type = 'button';
      slowBtn.addEventListener('click', () => speakText(data.reply_en, 0.7));

      const isJaShown =
        state.jaVisibilityMap[msg.id] !== undefined
          ? state.jaVisibilityMap[msg.id]
          : state.settings.showJa;

      const jaToggleBtn = el('button', 'ja-toggle-btn', isJaShown ? '訳を隠す' : '日本語訳を見る');
      jaToggleBtn.type = 'button';
      jaToggleBtn.addEventListener('click', () => {
        state.jaVisibilityMap[msg.id] = !isJaShown;
        renderChat();
      });

      // Determine whether this AI message has optional explanation cards
      const pron = data.samurai_pronunciation;
      const hasPronCard = !!(pron && pron.status && pron.status !== 'text_only' && pron.note_ja);
      const isGuideHint = !!(msg.isWelcome || msg.isMissionStarter) && !!data.answer_to_question_ja;
      const isQuestionAnswer = !msg.isWelcome && !msg.isMissionStarter && !!data.answer_to_question_ja;
      const bp = data.better_phrase;
      const hasBetterCard = !!(bp && bp.en);
      const hasSavedCard = Array.isArray(data.saved_expressions) && data.saved_expressions.length > 0;
      const hasClearCard = !!data.mission_cleared;
      const hasExtraFeedback = hasPronCard || isGuideHint || hasBetterCard || hasSavedCard || hasClearCard;

      const isFeedbackShown =
        state.feedbackVisibilityMap[msg.id] !== undefined
          ? state.feedbackVisibilityMap[msg.id]
          : state.settings.showFeedback !== false;

      audioRow.appendChild(playBtn);
      audioRow.appendChild(slowBtn);
      if (data.reply_ja) audioRow.appendChild(jaToggleBtn);
      if (hasExtraFeedback) {
        const fbToggleBtn = el('button', 'ja-toggle-btn', isFeedbackShown ? '解説を隠す' : '💡 解説を見る');
        fbToggleBtn.type = 'button';
        fbToggleBtn.addEventListener('click', () => {
          state.feedbackVisibilityMap[msg.id] = !isFeedbackShown;
          renderChat();
        });
        audioRow.appendChild(fbToggleBtn);
      }
      bubble.appendChild(audioRow);

      if (data.reply_ja && isJaShown) {
        bubble.appendChild(el('div', 'ai-reply-ja', data.reply_ja));
      }

      row.appendChild(bubble);

      // Samurai Pronunciation Card (toggleable)
      if (isFeedbackShown && hasPronCard) {
        const isPass = pron.status === 'pass';
        const pronCard = el('div', `fb-card ${isPass ? 'fb-pron-pass' : 'fb-pron-tip'}`);
        const icon = isPass ? '✅' : pron.status === 'fatal' ? '💡' : '✨';
        const defaultTitle = isPass
          ? '侍イングリッシュ合格!'
          : pron.status === 'fatal'
            ? '意味が伝わりやすくなる1ポイント'
            : 'ちょこっとヒント';
        pronCard.appendChild(el('div', 'fb-title', `${icon} ${pron.headline || defaultTitle}`));
        pronCard.appendChild(el('div', '', pron.note_ja));
        feedback.appendChild(pronCard);
      }

      // Direct Japanese Q&A Answer (always shown) OR Welcome/Mission Guide Hint (toggleable)
      if (isQuestionAnswer || (isFeedbackShown && isGuideHint)) {
        const ansCard = el('div', 'fb-card fb-answer');
        ansCard.appendChild(el('div', 'fb-title', msg.isWelcome ? '💡 はじめに' : msg.isMissionStarter ? '🎯 ミッションのヒント' : '🙋 日本語の質問への回答'));
        ansCard.appendChild(el('div', '', data.answer_to_question_ja));
        feedback.appendChild(ansCard);
      }

      // Better simple English phrase card (toggleable)
      if (isFeedbackShown && hasBetterCard) {
        const bpCard = el('div', 'fb-card fb-better');
        bpCard.appendChild(el('div', 'fb-title', '📝 中学英語でこうも言えるよ'));
        const enLine = el('div', 'fb-en-line');
        enLine.appendChild(el('span', '', bp.en));
        const bpPlay = el('button', 'audio-btn', '🔊');
        bpPlay.type = 'button';
        bpPlay.addEventListener('click', () => speakText(bp.en));
        enLine.appendChild(bpPlay);
        bpCard.appendChild(enLine);
        if (bp.ja) bpCard.appendChild(el('div', '', bp.ja));
        if (bp.tip_ja) bpCard.appendChild(el('div', '', bp.tip_ja));
        feedback.appendChild(bpCard);
      }

      // Auto-saved expression notice (toggleable; expression memo saving still happens in background)
      if (isFeedbackShown && hasSavedCard) {
        const savedCard = el('div', 'fb-card fb-saved');
        savedCard.appendChild(el('div', 'fb-title', `📒 表現メモ帳に自動保存 (${data.saved_expressions.length}件)`));
        data.saved_expressions.forEach((expr) => {
          savedCard.appendChild(el('div', '', `・${expr.en} (${expr.ja})`));
        });
        feedback.appendChild(savedCard);
      }

      // Mission Clear Celebration Card (follows 解説 toggle)
      if (isFeedbackShown && hasClearCard) {
        const clearCard = el('div', 'fb-card fb-clear');
        clearCard.appendChild(el('div', 'fb-title', '🎉 お助けミッション クリア!'));
        clearCard.appendChild(
          el('div', '', data.mission_clear_message_ja || 'バッチリ伝わって観光客が助かりました！次のミッションにも挑戦してみよう！')
        );
        feedback.appendChild(clearCard);
      }

      if (feedback.childNodes.length > 0) {
        row.appendChild(feedback);
      }
      row.appendChild(meta);
      timeline.appendChild(row);
    });

    if (state.isSending) {
      const loadRow = el('div', 'msg-row ai');
      const card = el('div', 'thinking-card');
      card.appendChild(el('div', 'spinner'));
      const elapsedNow = sendingStartedAt ? ((Date.now() - sendingStartedAt) / 1000).toFixed(1) : '0.0';
      const modelTag = sendingAttemptModel ? ` · ${sendingAttemptModel}` : '';
      const label = el('span', '', `${sendingStatusPrefix} (${elapsedNow}秒${modelTag})`);
      label.id = 'sendingElapsedLabel';
      card.appendChild(label);
      const cancelBtn = el('button', 'thinking-cancel-btn', '中止');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', () => cancelActiveRequest());
      card.appendChild(cancelBtn);
      loadRow.appendChild(card);
      timeline.appendChild(loadRow);
    }

    requestAnimationFrame(() => {
      timeline.scrollTop = timeline.scrollHeight;
    });
  }

  // Expression Memo Rendering
  function renderMemos() {
    const list = $('memoList');
    list.innerHTML = '';

    const filtered = state.expressions.filter((e) => {
      if (state.memoFilter === 'learning') return !e.mastered;
      if (state.memoFilter === 'mastered') return e.mastered;
      return true;
    });

    if (filtered.length === 0) {
      const empty = el('div', 'memo-empty');
      empty.textContent =
        state.expressions.length === 0
          ? 'まだメモはありません。会話の中で「『〇〇』って英語でなんて言うの？」と聞くと、ここに自動でたまります!'
          : 'この条件に合う表現はありません。';
      list.appendChild(empty);
      return;
    }

    filtered.forEach((expr) => {
      const card = el('div', `memo-card${expr.mastered ? ' mastered' : ''}`);
      const top = el('div', 'memo-card-top');
      const titleBox = el('div');
      titleBox.appendChild(el('div', 'memo-en', expr.en));
      titleBox.appendChild(el('div', 'memo-ja', expr.ja));
      top.appendChild(titleBox);

      const playBtn = el('button', 'audio-btn', '🔊 再生');
      playBtn.type = 'button';
      playBtn.addEventListener('click', () => speakText(expr.en));
      top.appendChild(playBtn);
      card.appendChild(top);

      if (expr.example_en) {
        const exBox = el('div', 'memo-example');
        exBox.textContent = `例: ${expr.example_en}`;
        card.appendChild(exBox);
      }

      if (expr.reason_ja) {
        card.appendChild(el('div', 'memo-reason', `メモ理由: ${expr.reason_ja}`));
      }

      const actions = el('div', 'memo-card-actions');
      const toggleBtn = el('button', expr.mastered ? 'btn btn-soft btn-sm' : 'btn btn-primary btn-sm', expr.mastered ? '↩ 復習に戻す' : '✓ 言えた!');
      toggleBtn.type = 'button';
      toggleBtn.addEventListener('click', () => {
        expr.mastered = !expr.mastered;
        saveExpressions();
        renderMemos();
        renderHeader();
      });

      const delBtn = el('button', 'btn btn-ghost btn-sm', '削除');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => {
        state.expressions = state.expressions.filter((x) => x.id !== expr.id);
        saveExpressions();
        renderMemos();
        renderHeader();
      });

      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  // Stats / Streak update
  function recordTurnStats(inputTokens = 0, outputTokens = 0, countAsStudy = true) {
    const month = currentMonthKey();
    if (state.stats.month !== month) {
      state.stats.month = month;
      state.stats.turns = 0;
      state.stats.inputTokens = 0;
      state.stats.outputTokens = 0;
    }
    state.stats.turns += 1;
    state.stats.inputTokens += inputTokens;
    state.stats.outputTokens += outputTokens;

    if (countAsStudy) {
      const today = todayDateKey();
      if (state.stats.lastStudyDate !== today) {
        if (state.stats.lastStudyDate === yesterdayDateKey()) {
          state.stats.streak = (state.stats.streak || 0) + 1;
        } else {
          state.stats.streak = 1;
        }
        state.stats.lastStudyDate = today;
      }
    }

    saveStats();
    renderHeader();
    renderStatsModal();
  }

  function recordTtsTokens(inputTokens = 0, outputTokens = 0) {
    if (!inputTokens && !outputTokens) return;
    const month = currentMonthKey();
    if (state.stats.month !== month) {
      state.stats.month = month;
      state.stats.turns = 0;
      state.stats.inputTokens = 0;
      state.stats.outputTokens = 0;
    }
    state.stats.inputTokens += inputTokens;
    state.stats.outputTokens += outputTokens;
    saveStats();
    renderHeader();
    renderStatsModal();
  }

  function addSavedExpressions(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    let added = 0;
    items.slice(0, 2).forEach((item) => {
      if (!item || !item.en) return;
      const norm = item.en.trim().toLowerCase();
      const exists = state.expressions.some((e) => e.en.trim().toLowerCase() === norm);
      if (!exists) {
        state.expressions.unshift({
          id: uid(),
          en: item.en.trim(),
          ja: (item.ja || '').trim(),
          example_en: (item.example_en || '').trim(),
          reason_ja: (item.reason_ja || '会話中に気になった表現').trim(),
          mastered: false,
          createdAt: new Date().toISOString()
        });
        added++;
      }
    });
    if (added > 0) {
      saveExpressions();
      renderMemos();
      renderHeader();
    }
  }

  // System Instruction Builder
  function buildSystemInstruction() {
    const reviewItems = state.expressions.filter((e) => !e.mastered).slice(0, 3);
    const reviewBlock =
      reviewItems.length > 0
        ? `\n\n【できれば今回の会話で自然に再登場させたい復習リスト】\n${reviewItems.map((e) => `- ${e.en} (${e.ja})`).join('\n')}\n※ 無理に全部使わなくてよいので、文脈に合う時だけ1つこっそり使うか「この前出てきた表現を使ってみよう」と優しく促してください。`
        : '';

    const activeMission = getMissionById(state.activeMissionId);
    const missionBlock = activeMission
      ? `\n\n【お助けミッション(ロールプレイ中)】\n- 場所・お題: ${activeMission.label}\n- あなたの役: ${activeMission.rolePrompt}\n- 達成ゴール: ${activeMission.goalJa}\n※ あなたは「困っている外国人観光客役」として reply_en / reply_ja を返してください。\n※ ユーザーが日本語で表現を質問した場合は、観光客役とは別に先生として answer_to_question_ja で優しく日本語回答してください。\n※ クリア判定は超甘め(心折れない基準)にしてください。完璧な英語でなくても、日本語交じりや単語だけでも観光客が助かるヒントをもらえたら(早ければ1〜2往復でも)躊躇せず mission_cleared=true にして、reply_en でも "Thank you so much! You saved me!" のように喜んで感謝し、mission_clear_message_ja に短いお祝いメッセージを日本語で書いてください。\n※ ただの質問だけのターンはまだ mission_cleared=false にしてください。`
      : `\n\n【現在のお題】${state.activeTopic || '自由トーク'}\n※ お助けミッション挑戦中ではないので mission_cleared=false、mission_clear_message_ja="" にしてください。`;

    const conciseNote =
      state.settings.showFeedback === false
        ? '\n※ 解説表示がOFFのため、samurai_pronunciation・better_phrase・mission_clear_message_ja はごく短く(20〜35文字以内)返してください。'
        : '';

    return `あなたは日本の英語超初心者を応援する、心折れない・優しい英会話相棒です。

【基本ルール】
1. ユーザーは「日本語交じり(ルー語)」で話したり、途中で日本語のまま「『〇〇』って英語でなんて言うの？」と質問したりします。それを大歓迎し、絶対に否定せず褒めて受け止めてください。
2. 返答の英語(reply_en)は中学1〜2年レベルの簡単な英語で、短く(1〜2文)、最後に必ず会話が続く優しい質問を1つ添えてください。
3. 発音は「侍イングリッシュ公認」です。日本語なまり・カタカナっぽさは100%スルーしてください。ネイティブ発音は絶対に求めません。
   - 音声入力のとき: 普通の日本人の発音として意味が通じるなら、迷わず status="pass" で「侍イングリッシュ合格!」と安心させてください。
   - 少し聞き取りにくい・語尾の母音が強い程度なら status="minor_tip" で優しく1点だけヒント。
   - 意味が別単語に取り違えられる致命傷(例: L/RやB/Vの混同、単語の切れ目崩壊で全く別単語に聞こえた等)がある時だけ status="fatal" で「意味が伝わりやすくなる1ポイント」として優しく伝えてください。
   - テキスト入力のときは status="text_only"、headline=""、note_ja=""。
4. ユーザーが日本語で質問している場合は answer_to_question_ja に分かりやすく短く日本語で答えてください。質問がない場合は空文字。
5. ユーザーが言いたかったけど詰まった表現・日本語で質問した単語があれば saved_expressions に最大2件まで抽出してください(英語・日本語訳・短い例文・メモ理由)。特になければ空配列。
6. better_phrase は「もっと自然な中学英語の言い換え」が役立つ時だけ入れてください。不要ならすべて空文字。
7. 各JSON値はできる限り短く簡潔に書いて、次のJSON形式のみを返してください(前後に余計な説明やマークダウンは書かない):
{"heard_text":"","reply_en":"","reply_ja":"","answer_to_question_ja":"","better_phrase":{"en":"","ja":"","tip_ja":""},"samurai_pronunciation":{"status":"pass","headline":"","note_ja":""},"saved_expressions":[],"mission_cleared":false,"mission_clear_message_ja":""}${conciseNote}${missionBlock}${reviewBlock}`;
  }

  // Build recent conversation text context (strictly alternating user/model, ending with current user turn)
  function buildHistoryContents(currentParts, excludeMessageId = '') {
    const rawHistory = state.messages
      .filter((m) => (m.role === 'user' || m.role === 'ai') && !m.isWelcome)
      .filter((m) => !excludeMessageId || m.id !== excludeMessageId)
      .slice(-HISTORY_LIMIT);

    const normalized = [];
    for (const m of rawHistory) {
      const role = m.role === 'user' ? 'user' : 'model';
      const text = (
        role === 'user'
          ? m.heardText || m.text || ''
          : (m.data && m.data.reply_en) || ''
      ).trim();

      if (!text) continue;

      if (normalized.length > 0 && normalized[normalized.length - 1].role === role) {
        // Merge consecutive same-role turns so API never receives invalid role sequence
        normalized[normalized.length - 1].parts[0].text += `\n${text}`;
      } else {
        normalized.push({ role, parts: [{ text }] });
      }
    }

    // Gemini API requires conversation history to start with 'user'
    while (normalized.length > 0 && normalized[0].role === 'model') {
      normalized.shift();
    }
    // Drop dangling trailing 'user' turns (e.g. previous turn failed with an error)
    while (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
      normalized.pop();
    }

    normalized.push({ role: 'user', parts: currentParts });
    return normalized;
  }

  function parseJsonSafely(rawText) {
    const cleaned = String(rawText || '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      }
      throw new Error('AIの返答(JSON)を読み取れませんでした。もう一度試してみてください。');
    }
  }

  function normalizeAiResponse(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const bp = src.better_phrase && typeof src.better_phrase === 'object' ? src.better_phrase : {};
    const pron = src.samurai_pronunciation && typeof src.samurai_pronunciation === 'object' ? src.samurai_pronunciation : {};
    const validStatuses = ['pass', 'minor_tip', 'fatal', 'text_only'];
    const status = validStatuses.includes(pron.status) ? pron.status : 'text_only';

    return {
      heard_text: typeof src.heard_text === 'string' ? src.heard_text : '',
      reply_en: typeof src.reply_en === 'string' ? src.reply_en : '',
      reply_ja: typeof src.reply_ja === 'string' ? src.reply_ja : '',
      answer_to_question_ja: typeof src.answer_to_question_ja === 'string' ? src.answer_to_question_ja : '',
      better_phrase: {
        en: typeof bp.en === 'string' ? bp.en : '',
        ja: typeof bp.ja === 'string' ? bp.ja : '',
        tip_ja: typeof bp.tip_ja === 'string' ? bp.tip_ja : ''
      },
      samurai_pronunciation: {
        status,
        headline: typeof pron.headline === 'string' ? pron.headline : '',
        note_ja: typeof pron.note_ja === 'string' ? pron.note_ja : ''
      },
      saved_expressions: Array.isArray(src.saved_expressions)
        ? src.saved_expressions
            .filter((item) => item && typeof item.en === 'string' && item.en.trim())
            .slice(0, 2)
            .map((item) => ({
              en: item.en.trim(),
              ja: typeof item.ja === 'string' ? item.ja : '',
              example_en: typeof item.example_en === 'string' ? item.example_en : '',
              reason_ja: typeof item.reason_ja === 'string' ? item.reason_ja : ''
            }))
        : [],
      mission_cleared: !!src.mission_cleared,
      mission_clear_message_ja: typeof src.mission_clear_message_ja === 'string' ? src.mission_clear_message_ja : ''
    };
  }

  function getThinkingChain(model) {
    if (/2\.5/i.test(model)) {
      return ['budget0', 'minimal', 'none'];
    }
    return ['minimal', 'budget0', 'low', 'none'];
  }

  function buildThinkingConfigForMode(mode) {
    if (mode === 'budget0') return { thinkingBudget: 0 };
    if (mode === 'minimal') return { thinkingLevel: 'MINIMAL' };
    if (mode === 'low') return { thinkingLevel: 'LOW' };
    return null;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS, externalSignal = null) {
    if (externalSignal && externalSignal.aborted) {
      const cErr = new Error('送信をキャンセルしました');
      cErr.isUserCancel = true;
      throw cErr;
    }

    const controller = new AbortController();
    let timedOut = false;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
      if (externalSignal && externalSignal.aborted) {
        const cErr = new Error('送信をキャンセルしました');
        cErr.isUserCancel = true;
        throw cErr;
      }
      if (timedOut) {
        const tErr = new Error('REQUEST_TIMEOUT');
        tErr.isTimeout = true;
        throw tErr;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  function cancelActiveRequest() {
    if (activeRequestController) {
      activeRequestController.abort();
    }
  }

  function updateSendingLabel() {
    const lbl = $('sendingElapsedLabel');
    if (lbl && sendingStartedAt) {
      const sec = ((Date.now() - sendingStartedAt) / 1000).toFixed(1);
      const modelTag = sendingAttemptModel ? ` · ${sendingAttemptModel}` : '';
      lbl.textContent = `${sendingStatusPrefix} (${sec}秒${modelTag})`;
    }
  }

  function startSendingTimer() {
    stopSendingTimer();
    sendingStartedAt = Date.now();
    sendingTimerId = setInterval(() => {
      updateSendingLabel();
    }, 200);
  }

  function stopSendingTimer() {
    if (sendingTimerId) {
      clearInterval(sendingTimerId);
      sendingTimerId = null;
    }
  }

  // Gemini REST API Call (timeout + failover, thinking fallback chain, schema fallback, 404 model switch, 503 retry)
  async function callGemini({
    parts,
    excludeMessageId = '',
    schemaMode = 'full',
    thinkingModeOverride = '',
    allowModelRetry = true,
    overloadAttempt = 0,
    modelOverride = '',
    signal = null
  }) {
    const model = modelOverride || activeModelName();
    sendingAttemptModel = model;
    updateSendingLabel();

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey)}`;

    const chain = getThinkingChain(model);
    const thinkingMode = thinkingModeOverride || modelThinkingMode.get(model) || chain[0];
    const generationConfig = {
      maxOutputTokens: 640,
      temperature: 0.7
    };
    const thinkingCfg = buildThinkingConfigForMode(thinkingMode);
    if (thinkingCfg) {
      generationConfig.thinkingConfig = thinkingCfg;
    }
    if (schemaMode === 'full') {
      generationConfig.responseMimeType = 'application/json';
      generationConfig.responseSchema = RESPONSE_SCHEMA;
    } else if (schemaMode === 'json_only') {
      generationConfig.responseMimeType = 'application/json';
    }

    const body = {
      systemInstruction: {
        parts: [{ text: buildSystemInstruction() }]
      },
      contents: buildHistoryContents(parts, excludeMessageId),
      generationConfig
    };

    let res;
    try {
      res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        },
        API_TIMEOUT_MS,
        signal
      );
    } catch (err) {
      if (err && err.isUserCancel) {
        throw err;
      }
      if (err && err.isTimeout) {
        if (overloadAttempt === 0) {
          const alt = fetchedModels
            .filter((m) => m.id && m.id !== model)
            .sort((a, b) => rankModelId(a.id) - rankModelId(b.id))[0];
          if (alt) {
            sendingStatusPrefix = '応答が遅いため別モデルへ切替中…';
            sendingAttemptModel = alt.id;
            updateSendingLabel();
            return callGemini({
              parts,
              excludeMessageId,
              schemaMode: 'full',
              thinkingModeOverride: '',
              allowModelRetry: false,
              overloadAttempt: 1,
              modelOverride: alt.id,
              signal
            });
          }
        }
        throw new Error(
          `タイムアウト(${Math.round(API_TIMEOUT_MS / 1000)}秒): モデル「${model}」から応答が返りませんでした。混雑中の可能性があるため、もう一度送るか⚙️設定の「🤖 AI・API」から別モデルへ切り替えてみてください。`
        );
      }
      throw err;
    }

    if (!res.ok) {
      let errText = '';
      try {
        const errJson = await res.json();
        errText = (errJson.error && errJson.error.message) || JSON.stringify(errJson);
      } catch {
        errText = await res.text().catch(() => '');
      }

      // On HTTP 503 / 500 (temporary overload), retry once after 1.5s, then try an alternate verified model once
      if (res.status === 503 || res.status === 500) {
        if (overloadAttempt === 0) {
          sendingStatusPrefix = '混雑中のため再試行中…';
          updateSendingLabel();
          await new Promise((r) => setTimeout(r, 1500));
          return callGemini({
            parts,
            excludeMessageId,
            schemaMode,
            thinkingModeOverride,
            allowModelRetry,
            overloadAttempt: 1,
            modelOverride,
            signal
          });
        }
        if (overloadAttempt === 1) {
          const alt = fetchedModels
            .filter((m) => m.id && m.id !== model)
            .sort((a, b) => rankModelId(a.id) - rankModelId(b.id))[0];
          if (alt) {
            sendingStatusPrefix = '混雑中のため別モデルへ切替中…';
            sendingAttemptModel = alt.id;
            updateSendingLabel();
            return callGemini({
              parts,
              excludeMessageId,
              schemaMode: 'full',
              thinkingModeOverride: '',
              allowModelRetry: false,
              overloadAttempt: 2,
              modelOverride: alt.id,
              signal
            });
          }
        }
      }

      // On HTTP 400, first step through thinkingConfig chain (and remember per model), then step down schema constraints
      if (res.status === 400 && thinkingMode !== 'none') {
        const curIdx = chain.indexOf(thinkingMode);
        const nextMode = curIdx >= 0 && curIdx + 1 < chain.length ? chain[curIdx + 1] : 'none';
        modelThinkingMode.set(model, nextMode);
        return callGemini({
          parts,
          excludeMessageId,
          schemaMode,
          thinkingModeOverride: nextMode,
          allowModelRetry,
          overloadAttempt,
          modelOverride,
          signal
        });
      }
      if (res.status === 400 && schemaMode === 'full') {
        return callGemini({
          parts,
          excludeMessageId,
          schemaMode: 'json_only',
          thinkingModeOverride,
          allowModelRetry,
          overloadAttempt,
          modelOverride,
          signal
        });
      }
      if (res.status === 400 && schemaMode === 'json_only') {
        return callGemini({
          parts,
          excludeMessageId,
          schemaMode: 'plain',
          thinkingModeOverride,
          allowModelRetry,
          overloadAttempt,
          modelOverride,
          signal
        });
      }

      // Auto-retry once with an available model if current model returns 404 or model-unsupported 400
      if (
        allowModelRetry &&
        (res.status === 404 || (res.status === 400 && /model|not found|unsupported/i.test(errText)))
      ) {
        const fetched = await fetchAvailableModels(state.apiKey, { updateStatus: false });
        if (fetched.ok && fetched.bestModel && fetched.bestModel !== model) {
          state.settings.model = fetched.bestModel;
          saveSettings();
          populateModelSelect(fetched.bestModel);
          renderHeader();
          showToast(`使えるモデル(${fetched.bestModel})に自動で切り替えました`);
          return callGemini({
            parts,
            excludeMessageId,
            schemaMode: 'full',
            thinkingModeOverride: '',
            allowModelRetry: false,
            signal
          });
        }
      }

      const error = new Error(formatApiError(res.status, errText, model));
      error.status = res.status;
      throw error;
    }

    const json = await res.json();
    const usage = json.usageMetadata || {};
    const candidate = json.candidates && json.candidates[0];
    const textPart = candidate && candidate.content && candidate.content.parts && candidate.content.parts.find((p) => p.text);

    if (!textPart || !textPart.text) {
      throw new Error('AIから有効な返答が返ってきませんでした。もう一度試してみてください。');
    }

    modelThinkingMode.set(model, thinkingMode);
    const parsed = normalizeAiResponse(parseJsonSafely(textPart.text));

    if (modelOverride && modelOverride !== activeModelName()) {
      showToast(`混雑中のため別モデル(${modelOverride})で返答しました`);
    }

    return {
      data: parsed,
      inputTokens: usage.promptTokenCount || 0,
      outputTokens: usage.candidatesTokenCount || 0,
      usedModel: model
    };
  }

  function formatApiError(status, detail, model) {
    if (status === 400) return `リクエスト形式エラー(400): モデル「${model}」や入力内容を確認してください。(${detail})`;
    if (status === 401 || status === 403) return `APIキーが無効または権限不足です(${status})。右上の⚙️設定からキーを確認してください。`;
    if (status === 404) return `モデル「${model}」が見つかりません(404)。右上の⚙️設定 →「🔍 使えるモデルだけを自動検出」を押してください。`;
    if (status === 429) return '無料枠の回数制限(429)に一時的に当たりました。少しだけ待って(30〜60秒後)もう一度話しかけてみてください。';
    if (status === 503 || status === 500) return 'GoogleのAIサーバーが一時的に混み合っています(503)。数秒待ってもう一度送るか、⚙️設定の「🤖 AI・API」から別モデルへ切り替えてみてください。';
    return `API通信エラー(${status}): ${detail || '不明なエラー'}`;
  }

  function isChatCapableModelId(id) {
    if (!/gemini/i.test(id)) return false;
    // Exclude non-chat / specialized models that shouldn't appear in conversation dropdown
    if (/(image|imagen|tts|live|native-audio|embedding|aqa|veo|lyria|robotics|computer-use|deep-research|vision|bisheng|gemma)/i.test(id)) {
      return false;
    }
    return true;
  }

  function rankModelId(id) {
    if (id === 'gemini-flash-lite-latest') return 0;
    if (/flash-lite/i.test(id)) return 1;
    if (id === 'gemini-flash-latest') return 2;
    if (/flash/i.test(id) && !/thinking/i.test(id)) return 3;
    if (/hydrogen/i.test(id)) return 4;
    if (/pro/i.test(id)) return 5;
    return 6;
  }

  function pickBestModelFromList(models) {
    if (!Array.isArray(models) || models.length === 0) return '';
    const sorted = [...models].sort((a, b) => rankModelId(a.id) - rankModelId(b.id));
    return sorted[0].id;
  }

  function populateModelSelect(selectedValue) {
    const sel = $('modelSelect');
    if (!sel) return;

    const target = selectedValue || state.settings.model || 'gemini-flash-latest';
    const hasVerified = fetchedModels.length > 0;
    const items = hasVerified
      ? fetchedModels.map((m) => ({
          value: m.id,
          label: m.displayName && m.displayName !== m.id ? `${m.id} (${m.displayName})` : m.id
        }))
      : [...DEFAULT_MODEL_OPTIONS];

    // Before verification, ensure current setting is selectable; after verification, only keep verified models
    if (!hasVerified && target !== 'custom' && !items.some((it) => it.value === target)) {
      items.unshift({ value: target, label: `${target} (未確認)` });
    }

    sel.innerHTML = '';
    items.forEach((it) => {
      const opt = el('option', '', it.label);
      opt.value = it.value;
      sel.appendChild(opt);
    });
    const customOpt = el('option', '', 'カスタム入力');
    customOpt.value = 'custom';
    sel.appendChild(customOpt);

    if (target === 'custom') {
      sel.value = 'custom';
    } else if (items.some((it) => it.value === target)) {
      sel.value = target;
    } else {
      sel.value = items[0].value;
    }
    $('customModelInput').classList.toggle('hidden', sel.value !== 'custom');
  }

  function renderModelVerifiedMeta() {
    const metaEl = $('modelVerifiedMeta');
    if (!metaEl) return;
    if (isVerifyingModels) {
      metaEl.textContent = '🔄 使えるモデルを背後で確認しています…';
      return;
    }
    if (fetchedModels.length === 0) {
      metaEl.textContent = '保持中の検出結果: まだ自動検出していません(APIキー設定後に自動で実行されます)。';
      return;
    }
    if (verifiedModelsUpdatedAt) {
      const dt = new Date(verifiedModelsUpdatedAt);
      const formatted = Number.isNaN(dt.getTime())
        ? verifiedModelsUpdatedAt
        : dt.toLocaleString('ja-JP', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          });
      metaEl.textContent = `保持中の検出結果: ${formatted} (${fetchedModels.length}件確認済 / 24時間以内は起動時の再検出をスキップ)`;
    } else {
      metaEl.textContent = `保持中の検出結果: ${fetchedModels.length}件確認済`;
    }
  }

  function isModelCacheStale() {
    if (fetchedModels.length === 0) return true;
    if (!verifiedModelsUpdatedAt) return true;
    const t = new Date(verifiedModelsUpdatedAt).getTime();
    if (Number.isNaN(t)) return true;
    return Date.now() - t >= MODEL_CACHE_TTL_MS;
  }

  async function fetchAvailableModels(apiKey, { updateStatus = true, verifyEach = true, background = false } = {}) {
    const key = (apiKey || state.apiKey || '').trim();
    const statusEl = $('modelFetchStatus');
    const fetchBtn = $('fetchModelsBtn');
    const testBtn = $('testKeyBtn');
    const showUi = updateStatus && !background && statusEl;

    if (!key) {
      if (showUi) {
        statusEl.textContent = '先にGemini APIキーを入力(または保存)してください。';
        statusEl.className = 'test-status err';
      }
      return { ok: false, models: [], error: 'no_key' };
    }

    if (isVerifyingModels) {
      return { ok: false, models: [], error: 'already_running' };
    }
    isVerifyingModels = true;
    renderModelVerifiedMeta();

    if (!background) {
      if (fetchBtn) fetchBtn.disabled = true;
      if (testBtn) testBtn.disabled = true;
    }

    if (showUi) {
      statusEl.textContent = 'モデル候補を取得中…';
      statusEl.className = 'test-status ok';
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
      const res = await fetch(url);
      if (!res.ok) {
        let msg = '';
        try {
          const j = await res.json();
          msg = (j.error && j.error.message) || '';
        } catch {
          msg = '';
        }
        const errText = formatApiError(res.status, msg, 'models.list');
        if (showUi) {
          statusEl.textContent = `❌ ${errText}`;
          statusEl.className = 'test-status err';
        }
        return { ok: false, models: [], error: errText };
      }

      const json = await res.json();
      const rawModels = Array.isArray(json.models) ? json.models : [];
      const candidates = rawModels
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => ({
          id: String(m.name || '').replace(/^models\//, ''),
          displayName: String(m.displayName || '')
        }))
        .filter((m) => isChatCapableModelId(m.id))
        .sort((a, b) => rankModelId(a.id) - rankModelId(b.id) || a.id.localeCompare(b.id));

      if (candidates.length === 0) {
        if (showUi) {
          statusEl.textContent = '⚠️ 英会話に使える Gemini モデル候補が見つかりませんでした。';
          statusEl.className = 'test-status err';
        }
        return { ok: false, models: [], error: 'empty' };
      }

      const excludedByPreFilter = rawModels.length - candidates.length;
      let usable = candidates;
      let skippedCount = excludedByPreFilter;
      let lastErrorMsg = '';

      if (verifyEach) {
        const toCheck = candidates.slice(0, MAX_VERIFY_CANDIDATES);
        const notCheckedCount = Math.max(0, candidates.length - toCheck.length);
        const verified = [];

        for (let i = 0; i < toCheck.length; i++) {
          const m = toCheck[i];
          if (showUi) {
            statusEl.textContent = `確認中 (${i + 1}/${toCheck.length}): ${m.id} / 現在 ${verified.length}件OK`;
            statusEl.className = 'test-status ok';
          }
          const ping = await pingModel(key, m.id);
          if (ping.ok) {
            verified.push(m);
          } else {
            lastErrorMsg = formatApiError(ping.status, ping.message, m.id);
          }
          if (i < toCheck.length - 1) {
            await new Promise((r) => setTimeout(r, 180));
          }
        }

        usable = verified;
        skippedCount = rawModels.length - verified.length - notCheckedCount;

        if (usable.length === 0) {
          if (showUi) {
            statusEl.textContent = `❌ テストした${toCheck.length}件すべて接続できませんでした。最後のエラー: ${lastErrorMsg || '不明なエラー'}`;
            statusEl.className = 'test-status err';
          }
          return { ok: false, models: [], error: lastErrorMsg || 'all_failed' };
        }
      }

      fetchedModels = usable;
      if (verifyEach) {
        verifiedModelsUpdatedAt = new Date().toISOString();
        try {
          localStorage.setItem(
            KEYS.verifiedModels,
            JSON.stringify({ updatedAt: verifiedModelsUpdatedAt, models: usable })
          );
        } catch {
          // Ignore storage quota issues
        }
      }

      const current = state.settings.model === 'custom' ? state.settings.customModel.trim() : state.settings.model;
      let nextModel = current;
      let switched = false;
      if (!usable.some((m) => m.id === current)) {
        nextModel = pickBestModelFromList(usable);
        state.settings.model = nextModel;
        saveSettings();
        switched = true;
      }

      populateModelSelect(state.settings.model === 'custom' ? 'custom' : nextModel);
      renderHeader();
      renderStatsModal();

      if (showUi) {
        if (verifyEach) {
          statusEl.textContent = `✅ 実際に使える ${usable.length}件 のモデルだけをリストに表示しました(有料専用・非対応など ${skippedCount}件 は非表示 / 現在: ${activeModelName()}${switched ? '・自動切替済' : ''})`;
        } else {
          statusEl.textContent = switched
            ? `✅ ${usable.length}件取得! 今のモデルが使えなかったため「${nextModel}」に自動切り替えしました。`
            : `✅ ${usable.length}件のモデル候補を取得しました(現在: ${activeModelName()})。`;
        }
        statusEl.className = 'test-status ok';
      }

      return { ok: true, models: usable, bestModel: nextModel, switched };
    } catch {
      if (showUi) {
        statusEl.textContent = '❌ ネットワークエラーが発生しました。ネット接続を確認してください。';
        statusEl.className = 'test-status err';
      }
      return { ok: false, models: [], error: 'network' };
    } finally {
      isVerifyingModels = false;
      renderModelVerifiedMeta();
      if (fetchBtn) fetchBtn.disabled = false;
      if (testBtn) testBtn.disabled = false;
    }
  }

  // Demo Mode Mock Responses
  function buildDemoResponse({ text = '', isAudio = false, topic = '' }) {
    const activeMission = getMissionById(state.activeMissionId);
    if (activeMission && (text || isAudio) && !/なんて言う|教えて/.test(text)) {
      return {
        heard_text: text || `(${activeMission.label} で案内した音声)`,
        reply_en: 'Thank you so much! That really helps me! Have a great day!',
        reply_ja: '本当にありがとうございます！すごく助かりました！良い一日を！',
        answer_to_question_ja: 'デモモードの応答です。APIキーを設定すると、あなたの案内内容に合わせて本物の観光客AIがリアルに反応します。',
        better_phrase: {
          en: 'You can take the subway from there.',
          ja: 'そこから地下鉄に乗れますよ。',
          tip_ja: '"You can take 〜" は道案内で万能に使えます!'
        },
        samurai_pronunciation: isAudio
          ? {
              status: 'pass',
              headline: '侍イングリッシュ合格!',
              note_ja: '観光客にバッチリ伝わりました(デモ判定)。'
            }
          : { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [
          {
            en: 'You can take the subway.',
            ja: '地下鉄に乗れますよ。',
            example_en: 'You can take the subway to Hakata Station.',
            reason_ja: `${activeMission.label} で使える定番案内フレーズ(デモ)`
          }
        ],
        mission_cleared: true,
        mission_clear_message_ja: `${activeMission.label} クリア! 完璧じゃなくても気持ちが伝われば大成功です!`
      };
    }

    if (topic === '前回詰まった表現をこっそり復習' || /復習/.test(text)) {
      const learning = state.expressions.filter((e) => !e.mastered);
      const target = learning[0];
      if (target) {
        return {
          heard_text: text || topic,
          reply_en: `Let's try using "${target.en}" today! Can you make a short sentence with it?`,
          reply_ja: `今日は「${target.en}」(${target.ja})を使ってみよう！短い文で言えるかな？`,
          answer_to_question_ja: 'デモモードの復習モードです。日本語交じりで「昨日 I went to 渋谷, and it was…」みたいに言ってみてね！',
          better_phrase: { en: '', ja: '', tip_ja: '' },
          samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
          saved_expressions: [],
          mission_cleared: false,
          mission_clear_message_ja: ''
        };
      }
    }

    if (topic && !text && !isAudio) {
      return {
        heard_text: '',
        reply_en: "Hey! Tell me anything about your day. Japanese is totally welcome!",
        reply_ja: 'やあ！今日のことを何でも話してね。日本語まじり大歓迎！',
        answer_to_question_ja: 'デモモードのお題スタートです。下の入力欄から日本語交じりで何でも送ってみてください!',
        better_phrase: { en: '', ja: '', tip_ja: '' },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [],
        mission_cleared: false,
        mission_clear_message_ja: ''
      };
    }

    if (isAudio || /混んで|ramen|ラーメン|渋谷/.test(text)) {
      return {
        heard_text: text || 'Yesterday 渋谷で ramen 食べて…あ、「混んでた」って何て言うの？',
        reply_en: "Oh nice! I love ramen too! Was it crowded there? What kind of ramen did you eat?",
        reply_ja: 'いいね！僕もラーメン大好き！そこは混んでた？どんな種類のラーメンを食べたの？',
        answer_to_question_ja: '「混んでた」はシンプルに "It was crowded." でOKです！crowded(クラウデッド)だけ覚えると旅行でも日常でもすごく使えます。',
        better_phrase: {
          en: 'I ate ramen in Shibuya yesterday, and it was crowded.',
          ja: '昨日渋谷でラーメンを食べたんだけど、混んでました。',
          tip_ja: '短い文を "and" でつなぐだけでバッチリ会話になります!'
        },
        samurai_pronunciation: isAudio
          ? {
              status: 'pass',
              headline: '侍イングリッシュ合格!',
              note_ja: 'バッチリ意味が通じました! 日本語なまりはそのままで全然OKです(デモ判定)。本番APIキーを入れると実際の音声を聴いて判定します。'
            }
          : { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [
          {
            en: 'It was crowded.',
            ja: '混んでいました。',
            example_en: 'The train was crowded this morning.',
            reason_ja: '「混んでた」の言い方を質問したため自動メモ(デモ)'
          }
        ]
      };
    }

    if (/出張/.test(text)) {
      return {
        heard_text: text,
        reply_en: "A business trip! Where are you going? Sounds busy!",
        reply_ja: '出張なんだね！どこへ行くの？忙しそうだね！',
        answer_to_question_ja: '「出張」は "business trip" です。「出張に行く」なら "go on a business trip" が定番です。',
        better_phrase: {
          en: 'I will go on a business trip next week.',
          ja: '来週、出張に行きます。',
          tip_ja: 'go on a trip の形に business を挟むだけです。'
        },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: [
          {
            en: 'go on a business trip',
            ja: '出張に行く',
            example_en: 'I went on a business trip to Osaka.',
            reason_ja: '日本語で「出張」と質問したため自動メモ(デモ)'
          }
        ]
      };
    }

    if (/簡単な|言い方/.test(text)) {
      return {
        heard_text: text,
        reply_en: "Sure! You can just say: 'It was super busy!' Easy, right? Want to try saying it?",
        reply_ja: 'もちろん！「It was super busy!」だけでもOKだよ。簡単でしょ？言ってみる？',
        answer_to_question_ja: 'crowded が思い浮かばない時は、中学英語の "busy" でも「混んでた」の雰囲気はちゃんと伝わります！',
        better_phrase: {
          en: 'It was super busy!',
          ja: 'すごく混んでた！(忙しかった！)',
          tip_ja: '単語に詰まったら、知ってる簡単な言葉に逃げてOKです。'
        },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: []
      };
    }

    return {
      heard_text: text,
      reply_en: "Got it! That sounds fun. Can you tell me one more thing about it?",
      reply_ja: 'なるほど！楽しそうだね。それについてもう1つだけ教えてくれる？',
      answer_to_question_ja: '今はデモモード(APIキーなし)で返答しています。右上の⚙️から無料のGemini APIキーを登録すると、どんな日英ミックスの質問にも本物のAIが答えます!',
      better_phrase: {
        en: 'I really like it.',
        ja: 'それがすごく好きです。',
        tip_ja: 'like の前に really を置くだけで気持ちが入ります。'
      },
      samurai_pronunciation: isAudio
        ? {
            status: 'minor_tip',
            headline: 'ちょこっとヒント(デモ)',
            note_ja: '全体的によく伝わります! 本番キーを設定すると、実際の音声を聴いて L/R や単語の切れ目を優しくチェックします。'
          }
        : { status: 'text_only', headline: '', note_ja: '' },
      saved_expressions: []
    };
  }

  // Send Handlers
  async function handleSendText(text, options = {}) {
    const trimmed = (text || '').trim();
    if (!trimmed || state.isSending) return;

    state.isSending = true;
    activeRequestController = new AbortController();
    sendingStatusPrefix = '相棒AIが聴いて考えています…';
    sendingAttemptModel = state.apiKey ? activeModelName() : '';
    startSendingTimer();
    updateSendAvailability();

    let currentUserMsgId = '';
    if (!options.hideUserBubble) {
      const userMsg = {
        id: uid(),
        role: 'user',
        text: trimmed,
        time: formatTime(),
        isAudio: false
      };
      currentUserMsgId = userMsg.id;
      state.messages.push(userMsg);
      saveMessages();
    }
    renderChat();

    try {
      let result;
      if (state.apiKey) {
        result = await callGemini({
          parts: [{ text: trimmed }],
          excludeMessageId: currentUserMsgId,
          signal: activeRequestController.signal
        });
      } else {
        // Auto-enter demo mode cleanly when user tries chatting without a key
        if (!state.demoMode) {
          state.demoMode = true;
          localStorage.setItem(KEYS.demoMode, 'true');
        }
        await new Promise((r) => setTimeout(r, 450));
        result = {
          data: buildDemoResponse({ text: trimmed, isAudio: false, topic: options.topic || '' }),
          inputTokens: 0,
          outputTokens: 0,
          isDemo: true
        };
      }

      const elapsedSec = sendingStartedAt ? ((Date.now() - sendingStartedAt) / 1000).toFixed(1) : '';
      const aiMsg = {
        id: uid(),
        role: 'ai',
        time: formatTime(),
        fromAudio: false,
        isDemo: !!result.isDemo,
        elapsedSec,
        model: result.usedModel || '',
        data: result.data
      };
      state.messages.push(aiMsg);
      saveMessages();

      addSavedExpressions(result.data.saved_expressions);
      if (result.data.mission_cleared && state.activeMissionId) {
        markMissionCleared(state.activeMissionId);
      }
      if (!result.isDemo) {
        recordTurnStats(result.inputTokens, result.outputTokens, true);
      } else {
        recordTurnStats(0, 0, !options.isTopicStarter);
      }

      if (state.settings.autoSpeak && result.data.reply_en) {
        speakText(result.data.reply_en);
      }
    } catch (err) {
      if (err && err.isUserCancel) {
        showToast('送信をキャンセルしました');
      } else {
        state.messages.push({
          id: uid(),
          role: 'error',
          text: err.message || '通信エラーが発生しました。'
        });
        saveMessages();
      }
    } finally {
      stopSendingTimer();
      activeRequestController = null;
      sendingAttemptModel = '';
      sendingStatusPrefix = '相棒AIが聴いて考えています…';
      sendingStartedAt = 0;
      state.isSending = false;
      updateSendAvailability();
      renderChat();
      renderHeader();
    }
  }

  async function handleSendAudio(blob, durationSec) {
    if (state.isSending) return;
    state.isSending = true;
    activeRequestController = new AbortController();
    sendingStatusPrefix = '相棒AIが聴いて考えています…';
    sendingAttemptModel = state.apiKey ? activeModelName() : '';
    startSendingTimer();
    updateSendAvailability();

    const sizeKB = Math.max(1, Math.round((blob.size || 0) / 1024));
    const userMsg = {
      id: uid(),
      role: 'user',
      text: '聴き取り中…',
      heardText: '',
      heardError: false,
      isAudio: true,
      durationSec,
      sizeKB,
      time: formatTime()
    };
    state.messages.push(userMsg);
    saveMessages();
    renderChat();

    try {
      let result;
      if (state.apiKey) {
        const base64Data = await blobToBase64(blob);
        const normalizedMime = (blob.type || 'audio/webm').split(';')[0].trim() || 'audio/webm';
        const parts = [
          {
            text: '添付したユーザーの音声(日本語と英語が混ざっている可能性あり)を直接聴き、ルールに従ってJSONで返答・発音フィードバック・表現メモ抽出を行ってください。'
          },
          {
            inlineData: {
              mimeType: normalizedMime,
              data: base64Data
            }
          }
        ];
        result = await callGemini({
          parts,
          excludeMessageId: userMsg.id,
          signal: activeRequestController.signal
        });
      } else {
        if (!state.demoMode) {
          state.demoMode = true;
          localStorage.setItem(KEYS.demoMode, 'true');
        }
        await new Promise((r) => setTimeout(r, 650));
        result = {
          data: buildDemoResponse({ isAudio: true }),
          inputTokens: 0,
          outputTokens: 0,
          isDemo: true
        };
      }

      const heardText = result.data && typeof result.data.heard_text === 'string'
        ? result.data.heard_text.trim()
        : '';
      if (heardText) {
        userMsg.heardText = heardText;
        userMsg.text = heardText;
      }

      const elapsedSec = sendingStartedAt ? ((Date.now() - sendingStartedAt) / 1000).toFixed(1) : '';
      const aiMsg = {
        id: uid(),
        role: 'ai',
        time: formatTime(),
        fromAudio: true,
        isDemo: !!result.isDemo,
        elapsedSec,
        model: result.usedModel || '',
        data: result.data
      };
      state.messages.push(aiMsg);
      saveMessages();

      addSavedExpressions(result.data.saved_expressions);
      if (result.data.mission_cleared && state.activeMissionId) {
        markMissionCleared(state.activeMissionId);
      }
      if (!result.isDemo) {
        recordTurnStats(result.inputTokens, result.outputTokens, true);
      } else {
        recordTurnStats(0, 0, true);
      }

      if (state.settings.autoSpeak && result.data.reply_en) {
        speakText(result.data.reply_en);
      }
    } catch (err) {
      if (err && err.isUserCancel) {
        const i = state.messages.indexOf(userMsg);
        if (i >= 0) state.messages.splice(i, 1);
        saveMessages();
        showToast('送信をキャンセルしました');
      } else {
        userMsg.heardError = true;
        userMsg.text = '音声メッセージ(聴き取りできませんでした)';
        state.messages.push({
          id: uid(),
          role: 'error',
          text: err.message || '音声の送信中にエラーが発生しました。'
        });
        saveMessages();
      }
    } finally {
      stopSendingTimer();
      activeRequestController = null;
      sendingAttemptModel = '';
      sendingStatusPrefix = '相棒AIが聴いて考えています…';
      sendingStartedAt = 0;
      state.isSending = false;
      updateSendAvailability();
      renderChat();
      renderHeader();
    }
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('音声データの変換に失敗しました。'));
      reader.readAsDataURL(blob);
    });
  }

  function updateSendAvailability() {
    $('micBtn').disabled = state.isSending;
    $('sendBtn').disabled = state.isSending;
  }

  // Audio Recording (MediaRecorder)
  function pickSupportedMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg'
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  function stopMediaTracks() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
  }

  function formatTimer(sec) {
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss} / 01:00`;
  }

  function stopLevelMeter(isTest = false) {
    if (isTest) {
      if (testRafId) {
        cancelAnimationFrame(testRafId);
        testRafId = null;
      }
      if (testAudioCtx) {
        testAudioCtx.close().catch(() => {});
        testAudioCtx = null;
      }
      const fill = $('testLevelFill');
      if (fill) fill.style.width = '0%';
    } else {
      if (recRafId) {
        cancelAnimationFrame(recRafId);
        recRafId = null;
      }
      if (recAudioCtx) {
        recAudioCtx.close().catch(() => {});
        recAudioCtx = null;
      }
      const fill = $('recLevelFill');
      if (fill) fill.style.width = '0%';
    }
  }

  function startLevelMeter(stream, fillEl, isTest = false) {
    stopLevelMeter(isTest);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !fillEl) return;

    try {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const pct = Math.min(100, Math.round(rms * 320));
        fillEl.style.width = `${pct}%`;

        const nextId = requestAnimationFrame(tick);
        if (isTest) testRafId = nextId;
        else recRafId = nextId;
      };

      if (isTest) testAudioCtx = ctx;
      else recAudioCtx = ctx;
      tick();
    } catch {
      // Ignore AudioContext errors; recording can still proceed
    }
  }

  function formatMicError(err) {
    const name = (err && err.name) || 'UnknownError';
    const message = (err && err.message) || '';

    if (location.protocol === 'file:') {
      return 'file:// で直接開いているためマイクが使えません。start_local.bat をダブルクリックして http://localhost:8765 から開いてください。';
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return `マイクの使用が許可されていません(${name})。①ブラウザURLバー左のアイコンからマイクを「許可」に変更 ②Windows「設定 → プライバシーとセキュリティ → マイク」でブラウザのアクセスがONか確認してください。`;
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return `マイクが見つかりません(${name})。PCにマイク/ヘッドセットが接続・有効化されているか確認してください。`;
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return `マイクを開始できませんでした(${name})。Zoom・Teams・他タブなど別アプリがマイクを使用中かもしれません。閉じてからもう一度試してください。`;
    }
    return `マイクエラー(${name}): ${message || '原因不明のエラーが発生しました。'} (⚙️設定の「マイク設定・テスト」から機器を切り替えて確認できます)`;
  }

  async function getMicStream(preferredDeviceId) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const e = new Error('getUserMedia APIが利用できません');
      e.name = 'NotSupportedError';
      throw e;
    }

    if (preferredDeviceId) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { exact: preferredDeviceId } }
        });
      } catch (err) {
        if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
          return await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        throw err;
      }
    }
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  }

  async function refreshMicDevices(showFeedback = false) {
    const sel = $('micDeviceSelect');
    if (!sel || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      if (showFeedback) {
        const statusEl = $('micTestStatus');
        statusEl.textContent = 'この環境ではマイク一覧の取得に対応していません。';
        statusEl.className = 'test-status err';
      }
      return;
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const mics = devices.filter((d) => d.kind === 'audioinput');
      const prev = state.settings.micDeviceId || '';

      sel.innerHTML = '';
      const defOpt = el('option', '', '既定のマイク(自動選択)');
      defOpt.value = '';
      sel.appendChild(defOpt);

      mics.forEach((d, idx) => {
        const opt = el('option', '', d.label || `マイク ${idx + 1} (テスト許可後に名前表示)`);
        opt.value = d.deviceId;
        sel.appendChild(opt);
      });

      sel.value = mics.some((m) => m.deviceId === prev) ? prev : '';

      if (showFeedback) {
        const statusEl = $('micTestStatus');
        statusEl.textContent =
          mics.length > 0
            ? `✅ ${mics.length}台のマイクを検出しました。「マイクテスト開始」で声が入るか確認できます。`
            : '⚠️ マイク機器が見つかりませんでした。接続とWindows設定を確認してください。';
        statusEl.className = mics.length > 0 ? 'test-status ok' : 'test-status err';
      }
    } catch (err) {
      if (showFeedback) {
        const statusEl = $('micTestStatus');
        statusEl.textContent = `❌ ${formatMicError(err)}`;
        statusEl.className = 'test-status err';
      }
    }
  }

  function stopMicTest() {
    isMicTesting = false;
    stopLevelMeter(true);
    if (testStream) {
      testStream.getTracks().forEach((t) => t.stop());
      testStream = null;
    }
    const btn = $('micTestBtn');
    if (btn) btn.textContent = '🎤 マイクテスト開始';
  }

  async function toggleMicTest() {
    const statusEl = $('micTestStatus');
    if (isMicTesting) {
      stopMicTest();
      statusEl.textContent = 'マイクテストを停止しました。';
      statusEl.className = 'test-status ok';
      return;
    }

    statusEl.textContent = 'マイクにアクセス中…';
    statusEl.className = 'test-status ok';

    try {
      testStream = await getMicStream(state.settings.micDeviceId || '');
      isMicTesting = true;
      $('micTestBtn').textContent = '■ マイクテスト停止';
      startLevelMeter(testStream, $('testLevelFill'), true);
      await refreshMicDevices(false);
      statusEl.textContent = '✅ マイク接続OK! 声を出して下の音量バーが動くか確認してください。';
      statusEl.className = 'test-status ok';
    } catch (err) {
      stopMicTest();
      statusEl.textContent = `❌ ${formatMicError(err)}`;
      statusEl.className = 'test-status err';
    }
  }

  async function startRecording() {
    if (state.isSending) return;
    if (location.protocol === 'file:' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = formatMicError({ name: 'NotSupportedError', message: 'localhost または HTTPS が必要です' });
      state.messages.push({ id: uid(), role: 'error', text: msg });
      saveMessages();
      renderChat();
      showToast('マイクが使えません(チャット欄に原因を表示しました)', 3600);
      return;
    }

    if (isMicTesting) stopMicTest();

    try {
      mediaStream = await getMicStream(state.settings.micDeviceId || '');
    } catch (err) {
      const msg = formatMicError(err);
      state.messages.push({ id: uid(), role: 'error', text: msg });
      saveMessages();
      renderChat();
      showToast('マイクの開始に失敗しました(詳細を確認してください)', 3600);
      return;
    }

    const mimeType = pickSupportedMimeType();
    try {
      const opts = { audioBitsPerSecond: 32000 };
      if (mimeType) opts.mimeType = mimeType;
      mediaRecorder = new MediaRecorder(mediaStream, opts);
    } catch {
      try {
        mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);
      } catch {
        mediaRecorder = new MediaRecorder(mediaStream);
      }
    }

    audioChunks = [];
    recordCancelled = false;
    recordSeconds = 0;

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
    };

    mediaRecorder.onstop = () => {
      clearInterval(recordTimerId);
      recordTimerId = null;
      stopLevelMeter(false);
      $('recordingBar').classList.add('hidden');
      $('dockControls').classList.remove('hidden');

      const finalDuration = recordSeconds;
      const finalType = (mediaRecorder && mediaRecorder.mimeType) || mimeType || 'audio/webm';
      stopMediaTracks();
      mediaRecorder = null;

      if (recordCancelled) {
        audioChunks = [];
        return;
      }
      if (audioChunks.length === 0) {
        showToast('音声がうまく録音できませんでした。もう一度試してください。');
        return;
      }
      const blob = new Blob(audioChunks, { type: finalType });
      audioChunks = [];
      handleSendAudio(blob, Math.max(1, finalDuration));
    };

    mediaRecorder.start(250);
    $('dockControls').classList.add('hidden');
    $('recordingBar').classList.remove('hidden');
    $('recTimer').textContent = formatTimer(0);
    startLevelMeter(mediaStream, $('recLevelFill'), false);

    recordTimerId = setInterval(() => {
      recordSeconds += 1;
      $('recTimer').textContent = formatTimer(recordSeconds);
      if (recordSeconds >= MAX_RECORD_SECONDS) {
        stopRecording(false);
        showToast('60秒に達したため自動で送信します');
      }
    }, 1000);
  }

  function stopRecording(cancel = false) {
    recordCancelled = cancel;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    } else {
      clearInterval(recordTimerId);
      recordTimerId = null;
      stopLevelMeter(false);
      stopMediaTracks();
      $('recordingBar').classList.add('hidden');
      $('dockControls').classList.remove('hidden');
    }
  }

  // Mission / Topic Starter (each topic has its own persistent thread)
  async function startMission(missionId) {
    if (state.isSending) return;
    const mission = getMissionById(missionId);
    if (!mission) return;

    const createdFresh = switchThread(mission.id);
    switchTab('chat');

    if (createdFresh && state.settings.autoSpeak) {
      speakText(mission.openingEn);
    }
  }

  async function startTopic(topicName) {
    if (state.isSending) return;
    const targetKey = topicName === '前回詰まった表現をこっそり復習' ? 'review' : 'free';
    const createdFresh = switchThread(targetKey);
    switchTab('chat');

    if (targetKey !== 'review') return;
    if (!createdFresh && state.messages.length > 0) return;

    const learning = state.expressions.filter((e) => !e.mastered).slice(0, 3);
    let promptText;
    if (learning.length === 0) {
      showToast('まだ復習メモがありません。まずは普通にお話してみましょう!');
      promptText = 'まだ復習メモがないので、「自由トーク」で優しく1つ質問して会話をスタートしてください。';
    } else {
      promptText = `表現メモ帳にある「${learning.map((e) => `${e.en}(${e.ja})`).join(' / ')}」を自然に1つ使えるような、優しいお題で会話をスタートしてください。`;
    }

    if (state.apiKey) {
      await handleSendText(promptText, { hideUserBubble: true, topic: topicName, isTopicStarter: true });
    } else {
      state.demoMode = true;
      localStorage.setItem(KEYS.demoMode, 'true');
      const data = buildDemoResponse({ topic: topicName });
      state.messages.push({
        id: uid(),
        role: 'ai',
        time: formatTime(),
        isDemo: true,
        data
      });
      saveMessages();
      renderChat();
      renderHeader();
      if (state.settings.autoSpeak && data.reply_en) {
        speakText(data.reply_en);
      }
    }
  }

  // Tab Switching
  function switchTab(target) {
    const isChat = target === 'chat';
    $('tabChatBtn').classList.toggle('active', isChat);
    $('tabChatBtn').setAttribute('aria-selected', String(isChat));
    $('tabMemoBtn').classList.toggle('active', !isChat);
    $('tabMemoBtn').setAttribute('aria-selected', String(!isChat));
    $('chatPanel').classList.toggle('active', isChat);
    $('memoPanel').classList.toggle('active', !isChat);
    if (!isChat) renderMemos();
  }

  // Settings Modal
  function renderStatsModal() {
    $('statsMonthLabel').textContent = state.stats.month;
    $('statTurns').textContent = `${state.stats.turns}回`;
    $('statInputTokens').textContent = state.stats.inputTokens.toLocaleString('ja-JP');
    $('statOutputTokens').textContent = state.stats.outputTokens.toLocaleString('ja-JP');
    $('statEstCost').textContent = `¥${estimateCostJPY().toFixed(2)}`;
  }

  function switchSettingsTab(tabName) {
    const target = tabName || 'api';
    if (target !== 'audio' && isMicTesting) {
      stopMicTest();
    }
    document.querySelectorAll('.modal-tab-btn').forEach((btn) => {
      const active = btn.dataset.settingsTab === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.settings-tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.settingsPanel === target);
    });
    if (target === 'audio') {
      refreshMicDevices(false);
      populateVoiceSelect();
      renderTtsModelHint();
    }
  }

  function openSettings(defaultTab = 'api') {
    $('apiKeyInput').value = state.apiKey;
    $('apiKeyInput').type = 'password';
    $('toggleKeyVisBtn').textContent = '表示';
    populateModelSelect(state.settings.model || 'gemini-flash-latest');
    renderModelVerifiedMeta();
    $('customModelInput').value = state.settings.customModel || '';
    $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'custom');
    $('showJaToggle').checked = !!state.settings.showJa;
    $('autoSpeakToggle').checked = !!state.settings.autoSpeak;
    $('ttsEngineSelect').value = state.settings.ttsEngine || 'auto';
    $('ttsVoiceSelect').value = state.settings.ttsVoice || 'Zephyr';
    $('speechRateRange').value = String(state.settings.speechRate || 0.9);
    $('speechRateVal').textContent = `${Number(state.settings.speechRate || 0.9).toFixed(2).replace(/0$/, '')}x`;
    $('keyTestStatus').classList.add('hidden');
    $('modelFetchStatus').classList.add('hidden');
    $('micTestStatus').classList.add('hidden');
    renderStatsModal();
    switchSettingsTab(defaultTab);
    $('settingsModal').classList.remove('hidden');
  }

  function closeSettings() {
    stopMicTest();
    $('settingsModal').classList.add('hidden');
  }

  async function pingModel(key, model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    let res;
    try {
      res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Say OK in one word.' }] }],
            generationConfig: { maxOutputTokens: 16 }
          })
        },
        PING_TIMEOUT_MS
      );
    } catch (err) {
      if (err && err.isTimeout) {
        return { ok: false, status: 408, message: 'タイムアウト(10秒)' };
      }
      return { ok: false, status: 0, message: (err && err.message) || 'ネットワークエラー' };
    }
    if (!res.ok) {
      let msg = '';
      try {
        const j = await res.json();
        msg = (j.error && j.error.message) || '';
      } catch {
        msg = '';
      }
      return { ok: false, status: res.status, message: msg };
    }
    return { ok: true, status: res.status, message: '' };
  }

  async function testApiConnection() {
    const key = $('apiKeyInput').value.trim();
    const statusEl = $('keyTestStatus');
    if (!key) {
      statusEl.textContent = '先にAPIキーを入力してください。';
      statusEl.className = 'test-status err';
      return;
    }

    let model =
      $('modelSelect').value === 'custom'
        ? ($('customModelInput').value.trim() || 'gemini-flash-latest')
        : $('modelSelect').value;

    statusEl.textContent = `接続テスト中(${model})…`;
    statusEl.className = 'test-status ok';

    try {
      const first = await pingModel(key, model);
      if (first.ok) {
        statusEl.textContent = `✅ 接続成功! モデル「${model}」がそのまま使えます。`;
        statusEl.className = 'test-status ok';
        return;
      }

      // On 404 or model-related 400, auto-detect verified working models and switch
      if (first.status === 404 || (first.status === 400 && /model|not found|unsupported/i.test(first.message))) {
        statusEl.textContent = `モデル「${model}」で接続不可のため、実際に使えるモデルだけを自動検出しています…`;
        statusEl.className = 'test-status ok';
        const fetched = await fetchAvailableModels(key, { updateStatus: true, verifyEach: true });
        if (fetched.ok && fetched.bestModel) {
          model = fetched.bestModel;
          state.settings.model = model;
          saveSettings();
          populateModelSelect(model);
          statusEl.textContent = `✅ 自動切り替えで接続成功! モデル「${model}」を設定しました(使える${fetched.models.length}件のみ表示中)。`;
          statusEl.className = 'test-status ok';
          renderHeader();
          renderStatsModal();
          return;
        }
      }

      statusEl.textContent = `❌ ${formatApiError(first.status, first.message, model)}`;
      statusEl.className = 'test-status err';
    } catch {
      statusEl.textContent = '❌ ネットワークエラーが発生しました。ネット接続を確認してください。';
      statusEl.className = 'test-status err';
    }
  }

  // Event Binding
  function bindEvents() {
    $('tabChatBtn').addEventListener('click', () => switchTab('chat'));
    $('tabMemoBtn').addEventListener('click', () => switchTab('memo'));

    $('openSettingsBtn').addEventListener('click', () => openSettings('api'));
    $('closeSettingsBtn').addEventListener('click', closeSettings);
    $('settingsModal').addEventListener('click', (e) => {
      if (e.target === $('settingsModal')) closeSettings();
    });
    document.querySelectorAll('.modal-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchSettingsTab(btn.dataset.settingsTab || 'api'));
    });

    $('bannerSetupBtn').addEventListener('click', () => openSettings('api'));
    $('modeSetupLink').addEventListener('click', () => openSettings('api'));
    $('bannerDemoBtn').addEventListener('click', () => {
      state.demoMode = true;
      localStorage.setItem(KEYS.demoMode, 'true');
      renderHeader();
      showToast('デモモードON! そのまま話しかけて試せます');
      handleSendText('Yesterday 渋谷で ramen 食べて…あ、「混んでた」って何て言うの？');
    });

    // Mission & Topic chips
    $('topicChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      unlockAudioPlayback();
      if (btn.dataset.missionId) {
        startMission(btn.dataset.missionId);
        return;
      }
      startTopic(btn.dataset.topic || '');
    });

    // Quick escape chips
    document.querySelectorAll('.quick-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (chip.dataset.action === 'slow-replay') {
          const lastEn = getLastAiReplyEn();
          if (lastEn) speakText(lastEn, 0.7);
          else showToast('読み上げる返答がありません');
          return;
        }
        if (chip.dataset.send) {
          handleSendText(chip.dataset.send);
          return;
        }
        if (chip.dataset.template) {
          const input = $('textInput');
          input.value = chip.dataset.template;
          input.focus();
          const pos = input.value.indexOf('〇〇');
          if (pos >= 0) input.setSelectionRange(pos, pos + 2);
        }
      });
    });

    // Mic & Recording
    $('micBtn').addEventListener('click', () => startRecording());
    $('cancelRecBtn').addEventListener('click', () => stopRecording(true));
    $('stopSendRecBtn').addEventListener('click', () => {
      unlockAudioPlayback();
      stopRecording(false);
    });

    // Text form
    $('textForm').addEventListener('submit', (e) => {
      e.preventDefault();
      unlockAudioPlayback();
      const input = $('textInput');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      input.style.height = 'auto';
      handleSendText(val);
    });

    $('textInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        $('textForm').requestSubmit();
      }
    });

    $('textInput').addEventListener('input', (e) => {
      const t = e.target;
      t.style.height = 'auto';
      t.style.height = `${Math.min(t.scrollHeight, 110)}px`;
    });

    // Memo filters & review button
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.memoFilter = chip.dataset.filter || 'all';
        renderMemos();
      });
    });

    $('startReviewChatBtn').addEventListener('click', () => {
      startTopic('前回詰まった表現をこっそり復習');
    });

    // Settings controls
    $('toggleKeyVisBtn').addEventListener('click', () => {
      const inp = $('apiKeyInput');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      $('toggleKeyVisBtn').textContent = show ? '隠す' : '表示';
    });

    $('saveKeyBtn').addEventListener('click', () => {
      const val = $('apiKeyInput').value.trim();
      const keyChanged = val !== state.apiKey;
      state.apiKey = val;
      state.settings.model = $('modelSelect').value || state.settings.model || 'gemini-flash-latest';
      if (state.settings.model === 'custom') {
        state.settings.customModel = $('customModelInput').value.trim();
      }
      saveSettings();
      if (val) {
        localStorage.setItem(KEYS.apiKey, val);
        state.demoMode = false;
        localStorage.setItem(KEYS.demoMode, 'false');
        if (keyChanged) {
          fetchedModels = [];
          verifiedModelsUpdatedAt = '';
          localStorage.removeItem(KEYS.verifiedModels);
          renderModelVerifiedMeta();
          showToast('APIキーを保存しました。使えるモデルを背後で自動検出します…', 3200);
          setTimeout(() => {
            fetchAvailableModels(val, { updateStatus: false, verifyEach: true, background: true });
          }, 300);
        } else {
          showToast(`APIキーを保存しました(モデル: ${activeModelName()})`);
        }
      } else {
        localStorage.removeItem(KEYS.apiKey);
        showToast('APIキーを空にしました(デモモード利用可)');
      }
      renderHeader();
    });

    $('testKeyBtn').addEventListener('click', testApiConnection);
    $('fetchModelsBtn').addEventListener('click', () => {
      fetchAvailableModels($('apiKeyInput').value.trim() || state.apiKey, { updateStatus: true, verifyEach: true });
    });

    $('micDeviceSelect').addEventListener('change', () => {
      state.settings.micDeviceId = $('micDeviceSelect').value || '';
      saveSettings();
      if (isMicTesting) {
        stopMicTest();
        toggleMicTest();
      }
    });
    $('refreshMicsBtn').addEventListener('click', () => refreshMicDevices(true));
    $('micTestBtn').addEventListener('click', toggleMicTest);

    $('deleteKeyBtn').addEventListener('click', () => {
      state.apiKey = '';
      fetchedModels = [];
      verifiedModelsUpdatedAt = '';
      verifiedTtsModel = '';
      discoveredTtsModels = [];
      clearTtsAudioCache();
      $('apiKeyInput').value = '';
      localStorage.removeItem(KEYS.apiKey);
      localStorage.removeItem(KEYS.verifiedModels);
      localStorage.removeItem(KEYS.verifiedTtsModel);
      populateModelSelect('gemini-flash-latest');
      renderModelVerifiedMeta();
      renderTtsModelHint();
      $('keyTestStatus').classList.add('hidden');
      $('modelFetchStatus').classList.add('hidden');
      renderHeader();
      showToast('APIキーを削除しました');
    });

    $('modelSelect').addEventListener('change', () => {
      const val = $('modelSelect').value;
      state.settings.model = val;
      $('customModelInput').classList.toggle('hidden', val !== 'custom');
      saveSettings();
      renderHeader();
      renderStatsModal();
    });

    $('customModelInput').addEventListener('input', () => {
      state.settings.customModel = $('customModelInput').value.trim();
      saveSettings();
      renderHeader();
      renderStatsModal();
    });

    $('showJaToggle').addEventListener('change', () => {
      state.settings.showJa = $('showJaToggle').checked;
      state.jaVisibilityMap = {};
      saveSettings();
      renderChat();
    });

    $('feedbackToggle').addEventListener('change', () => {
      const shown = $('feedbackToggle').checked;
      state.settings.showFeedback = shown;
      state.feedbackVisibilityMap = {};
      saveSettings();
      renderChat();
      showToast(shown ? '解説: 表示モード' : '解説: 非表示(会話テンポ優先)', 2000);
    });

    $('autoSpeakToggle').addEventListener('change', () => {
      state.settings.autoSpeak = $('autoSpeakToggle').checked;
      saveSettings();
    });

    $('speechRateRange').addEventListener('input', () => {
      const rate = Number($('speechRateRange').value);
      state.settings.speechRate = rate;
      $('speechRateVal').textContent = `${rate.toFixed(2).replace(/0$/, '')}x`;
      saveSettings();
    });

    $('ttsEngineSelect').addEventListener('change', () => {
      state.settings.ttsEngine = $('ttsEngineSelect').value || 'auto';
      saveSettings();
      renderTtsModelHint();
    });

    $('ttsVoiceSelect').addEventListener('change', () => {
      state.settings.ttsVoice = $('ttsVoiceSelect').value || 'Zephyr';
      saveSettings();
      renderTtsModelHint();
    });

    $('testAiVoiceBtn').addEventListener('click', () => {
      if (!state.apiKey) {
        showToast('AIネイティブ音声を試すには先にAPIキーを設定してください');
        return;
      }
      speakText("Hey! Nice to meet you. Let's enjoy speaking English together!", null, {
        forceEngine: 'gemini_tts',
        voiceOverride: $('ttsVoiceSelect').value || 'Zephyr'
      });
    });

    $('voiceSelect').addEventListener('change', () => {
      state.settings.voiceURI = $('voiceSelect').value || '';
      saveSettings();
      pickEnglishVoice();
    });

    $('testVoiceBtn').addEventListener('click', () => {
      pickEnglishVoice();
      speakText("Hey! Nice to meet you. Let's enjoy speaking English together!", null, {
        forceEngine: 'browser'
      });
    });

    $('resetStatsBtn').addEventListener('click', () => {
      state.stats = createEmptyStats();
      saveStats();
      renderHeader();
      renderStatsModal();
      showToast('統計をリセットしました');
    });

    $('resetChatBtn').addEventListener('click', () => {
      if (!confirm('全お題の会話履歴をリセットしますか？(表現メモ帳・クリア実績・APIキーは残ります)')) return;
      state.threads = {};
      state.jaVisibilityMap = {};
      const mission = getMissionById(state.activeThreadKey);
      if (mission) {
        state.threads[state.activeThreadKey] = [createMissionStarterMessage(mission)];
      } else if (state.activeThreadKey === 'review') {
        state.activeThreadKey = 'free';
        state.activeMissionId = '';
        state.activeTopic = '自由トーク';
        state.threads.free = [createWelcomeMessage()];
      } else {
        state.threads.free = [createWelcomeMessage()];
      }
      state.messages = state.threads[state.activeThreadKey];
      localStorage.removeItem(KEYS.messages);
      saveMessages();
      renderTopicChips();
      renderChat();
      closeSettings();
      showToast('全お題の会話履歴をリセットしました');
    });
  }

  // Service Worker Registration
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // Init
  function init() {
    loadState();
    if (location.protocol === 'file:') {
      const warn = $('fileProtocolBanner');
      if (warn) warn.classList.remove('hidden');
    }
    populateModelSelect(state.settings.model || 'gemini-flash-latest');
    pickEnglishVoice();
    populateVoiceSelect();
    renderTtsModelHint();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        pickEnglishVoice();
        populateVoiceSelect();
        renderTtsModelHint();
      };
    }
    bindEvents();
    renderHeader();
    renderTopicChips();
    renderChat();
    renderMemos();
    renderModelVerifiedMeta();
    registerServiceWorker();

    // Background model verification on startup (only if never checked or cache > 24h)
    if (state.apiKey && isModelCacheStale()) {
      setTimeout(() => {
        fetchAvailableModels(state.apiKey, { updateStatus: false, verifyEach: true, background: true });
      }, 800);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
