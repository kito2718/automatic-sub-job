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
    verifiedModels: 'samurai_verified_models'
  };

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

  const MAX_RECORD_SECONDS = 60;
  const HISTORY_LIMIT = 8; // last 4 turns

  const DEFAULT_SETTINGS = {
    model: 'gemini-flash-latest',
    customModel: '',
    micDeviceId: '',
    showJa: true,
    autoSpeak: false,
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
      }
    },
    required: [
      'heard_text',
      'reply_en',
      'reply_ja',
      'answer_to_question_ja',
      'better_phrase',
      'samurai_pronunciation',
      'saved_expressions'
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
    jaVisibilityMap: {}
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
        state.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
      }
      const rawMessages = localStorage.getItem(KEYS.messages);
      if (rawMessages) state.messages = JSON.parse(rawMessages);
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
        if (Array.isArray(parsedModels)) fetchedModels = parsedModels;
      }
    } catch {
      // Ignore corrupt storage
    }

    if (state.messages.length === 0) {
      state.messages.push(createWelcomeMessage());
    }
  }

  function saveMessages() {
    localStorage.setItem(KEYS.messages, JSON.stringify(state.messages));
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
        reply_en: "Hey! Nice to meet you. Don't worry about mistakes—let's chat together! What did you eat yesterday?",
        reply_ja: 'やあ、はじめまして！間違いは気にせず一緒に話そうね。昨日は何を食べたの？',
        answer_to_question_ja: '日本語交じりのままマイクで話してOKです。「『〇〇』って英語でなんて言うの？」とその場で質問しても大丈夫！上のお題チップを押しても始められます。',
        better_phrase: { en: '', ja: '', tip_ja: '' },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: []
      },
      isWelcome: true
    };
  }

  // Speech Synthesis (TTS)
  function pickEnglishVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return;
    selectedVoice =
      voices.find((v) => v.lang === 'en-US' && /natural|google|samantha|aria/i.test(v.name)) ||
      voices.find((v) => v.lang === 'en-US') ||
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang.startsWith('en')) ||
      null;
  }

  function speakText(text, rateOverride) {
    if (!text) return;
    if (!('speechSynthesis' in window)) {
      showToast('このブラウザは音声読み上げに対応していません');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = selectedVoice ? selectedVoice.lang : 'en-US';
    if (selectedVoice) utter.voice = selectedVoice;
    utter.rate = rateOverride || state.settings.speechRate || 0.9;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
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
    $('costPill').textContent = yen < 1 ? `今月 ¥${yen.toFixed(1)}` : `今月 ¥${Math.round(yen)}`;

    const learningCount = state.expressions.filter((e) => !e.mastered).length;
    $('memoCountBadge').textContent = String(learningCount);

    const brandSub = $('brandSub');
    if (brandSub) {
      brandSub.textContent = state.apiKey
        ? `本番AI: ${activeModelName()}`
        : 'Proto v0.1 / デモモード(APIキー未設定)';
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
      const meta = el('div', 'msg-meta', msg.role === 'user' ? `あなた · ${msg.time || ''}` : `相棒AI · ${msg.time || ''}${msg.isDemo ? ' (デモ)' : ''}`);

      if (msg.role === 'user') {
        const bubble = el('div', 'bubble bubble-user');
        if (msg.isAudio) {
          const sizeLabel = msg.sizeKB ? ` / ${msg.sizeKB}KB` : '';
          bubble.appendChild(el('div', 'user-audio-tag', `🎤 音声メッセージ (${msg.durationSec || 0}秒${sizeLabel})`));
          bubble.appendChild(el('div', '', msg.text || '音声を送信しました'));
        } else {
          bubble.textContent = msg.text;
        }
        row.appendChild(bubble);
        row.appendChild(meta);
        timeline.appendChild(row);
        return;
      }

      // AI Message
      const data = msg.data || {};
      const feedback = el('div', 'feedback-stack');

      // Show what AI heard for audio inputs
      if (msg.fromAudio && data.heard_text) {
        const heardCard = el('div', 'fb-card fb-heard');
        heardCard.appendChild(el('div', 'fb-title', '👂 聴き取った内容'));
        heardCard.appendChild(el('div', '', data.heard_text));
        feedback.appendChild(heardCard);
      }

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

      audioRow.appendChild(playBtn);
      audioRow.appendChild(slowBtn);
      if (data.reply_ja) audioRow.appendChild(jaToggleBtn);
      bubble.appendChild(audioRow);

      if (data.reply_ja && isJaShown) {
        bubble.appendChild(el('div', 'ai-reply-ja', data.reply_ja));
      }

      row.appendChild(bubble);

      // Samurai Pronunciation Card (no harsh red Xs!)
      const pron = data.samurai_pronunciation;
      if (pron && pron.status && pron.status !== 'text_only' && pron.note_ja) {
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

      // Answer to Japanese Question Card
      if (data.answer_to_question_ja) {
        const ansCard = el('div', 'fb-card fb-answer');
        ansCard.appendChild(el('div', 'fb-title', msg.isWelcome ? '💡 はじめに' : '🙋 日本語の質問への回答'));
        ansCard.appendChild(el('div', '', data.answer_to_question_ja));
        feedback.appendChild(ansCard);
      }

      // Better simple English phrase card
      const bp = data.better_phrase;
      if (bp && bp.en) {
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

      // Auto-saved expression notice
      if (Array.isArray(data.saved_expressions) && data.saved_expressions.length > 0) {
        const savedCard = el('div', 'fb-card fb-saved');
        savedCard.appendChild(el('div', 'fb-title', `📒 表現メモ帳に自動保存 (${data.saved_expressions.length}件)`));
        data.saved_expressions.forEach((expr) => {
          savedCard.appendChild(el('div', '', `・${expr.en} (${expr.ja})`));
        });
        feedback.appendChild(savedCard);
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
      card.appendChild(el('span', '', '相棒AIが聴いて考えています…'));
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

    const topicBlock = state.activeTopic ? `\n【現在のお題】${state.activeTopic}` : '';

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
7. 出力は指定されたJSONスキーマに厳密に従ってください。${topicBlock}${reviewBlock}`;
  }

  // Build recent conversation text context (last 8 messages)
  function buildHistoryContents(currentParts) {
    const history = state.messages
      .filter((m) => m.role === 'user' || m.role === 'ai')
      .filter((m) => !m.isWelcome)
      .slice(-HISTORY_LIMIT);

    const contents = history.map((m) => {
      if (m.role === 'user') {
        return {
          role: 'user',
          parts: [{ text: m.text || m.heardText || '(音声発話)' }]
        };
      }
      return {
        role: 'model',
        parts: [{ text: m.data && m.data.reply_en ? m.data.reply_en : '' }]
      };
    });

    contents.push({ role: 'user', parts: currentParts });
    return contents;
  }

  // Gemini REST API Call
  async function callGemini({ parts, allowThinkingRetry = true, useThinkingZero = true, allowModelRetry = true }) {
    const model = activeModelName();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey)}`;

    const generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      maxOutputTokens: 2048,
      temperature: 0.7
    };
    if (useThinkingZero) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const body = {
      systemInstruction: {
        parts: [{ text: buildSystemInstruction() }]
      },
      contents: buildHistoryContents(parts),
      generationConfig
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      let errText = '';
      try {
        const errJson = await res.json();
        errText = (errJson.error && errJson.error.message) || JSON.stringify(errJson);
      } catch {
        errText = await res.text().catch(() => '');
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
            allowThinkingRetry,
            useThinkingZero,
            allowModelRetry: false
          });
        }
      }

      // Auto-retry once without thinkingConfig if model rejects it
      if (
        res.status === 400 &&
        allowThinkingRetry &&
        useThinkingZero &&
        /thinking/i.test(errText)
      ) {
        return callGemini({
          parts,
          allowThinkingRetry: false,
          useThinkingZero: false,
          allowModelRetry
        });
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

    let parsed;
    try {
      parsed = JSON.parse(textPart.text);
    } catch {
      const cleaned = textPart.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      parsed = JSON.parse(cleaned);
    }

    return {
      data: parsed,
      inputTokens: usage.promptTokenCount || 0,
      outputTokens: usage.candidatesTokenCount || 0
    };
  }

  function formatApiError(status, detail, model) {
    if (status === 400) return `リクエスト形式エラー(400): モデル「${model}」や入力内容を確認してください。(${detail})`;
    if (status === 401 || status === 403) return `APIキーが無効または権限不足です(${status})。右上の⚙️設定からキーを確認してください。`;
    if (status === 404) return `モデル「${model}」が見つかりません(404)。右上の⚙️設定 →「🔍 使えるモデルだけを自動検出」を押してください。`;
    if (status === 429) return '無料枠の回数制限(429)に一時的に当たりました。少しだけ待って(30〜60秒後)もう一度話しかけてみてください。';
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
    if (id === 'gemini-flash-latest') return 0;
    if (/flash-lite/i.test(id)) return 1;
    if (/flash/i.test(id) && !/thinking/i.test(id)) return 2;
    if (/hydrogen/i.test(id)) return 3;
    if (/pro/i.test(id)) return 4;
    return 5;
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

  async function fetchAvailableModels(apiKey, { updateStatus = true, verifyEach = true } = {}) {
    const key = (apiKey || state.apiKey || '').trim();
    const statusEl = $('modelFetchStatus');
    const fetchBtn = $('fetchModelsBtn');
    const testBtn = $('testKeyBtn');

    if (!key) {
      if (updateStatus && statusEl) {
        statusEl.textContent = '先にGemini APIキーを入力(または保存)してください。';
        statusEl.className = 'test-status err';
      }
      return { ok: false, models: [], error: 'no_key' };
    }

    if (fetchBtn) fetchBtn.disabled = true;
    if (testBtn) testBtn.disabled = true;

    if (updateStatus && statusEl) {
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
        if (updateStatus && statusEl) {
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
        if (updateStatus && statusEl) {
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
          if (updateStatus && statusEl) {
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
          if (updateStatus && statusEl) {
            statusEl.textContent = `❌ テストした${toCheck.length}件すべて接続できませんでした。最後のエラー: ${lastErrorMsg || '不明なエラー'}`;
            statusEl.className = 'test-status err';
          }
          return { ok: false, models: [], error: lastErrorMsg || 'all_failed' };
        }
      }

      fetchedModels = usable;
      if (verifyEach) {
        try {
          localStorage.setItem(KEYS.verifiedModels, JSON.stringify(usable));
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

      if (updateStatus && statusEl) {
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
      if (updateStatus && statusEl) {
        statusEl.textContent = '❌ ネットワークエラーが発生しました。ネット接続を確認してください。';
        statusEl.className = 'test-status err';
      }
      return { ok: false, models: [], error: 'network' };
    } finally {
      if (fetchBtn) fetchBtn.disabled = false;
      if (testBtn) testBtn.disabled = false;
    }
  }

  // Demo Mode Mock Responses
  function buildDemoResponse({ text = '', isAudio = false, topic = '' }) {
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
          saved_expressions: []
        };
      }
    }

    if (topic && !text && !isAudio) {
      const openers = {
        '昨日の夕飯の話': {
          en: "Let's talk about dinner! What did you eat last night? You can mix Japanese!",
          ja: '夕飯の話をしよう！昨日の夜は何を食べた？日本語が混ざっていいよ！'
        },
        '最近ハマってること': {
          en: "What are you into these days? Games, anime, or food?",
          ja: '最近ハマってることは何？ゲーム、アニメ、それとも食べ物？'
        },
        'カフェで注文ごっこ': {
          en: "Welcome! What can I get for you today?",
          ja: 'いらっしゃいませ！今日は何になさいますか？'
        },
        '仕事・開発の話': {
          en: "How is your work or project going? Just tell me in simple words!",
          ja: 'お仕事や開発はどう？簡単な言葉で教えてね！'
        },
        '自由トーク': {
          en: "Hey! Tell me anything about your day. Japanese is totally welcome!",
          ja: 'やあ！今日のことを何でも話してね。日本語まじり大歓迎！'
        }
      };
      const picked = openers[topic] || openers['自由トーク'];
      return {
        heard_text: '',
        reply_en: picked.en,
        reply_ja: picked.ja,
        answer_to_question_ja: 'デモモードのお題スタートです。下の入力欄から「Yesterday 渋谷で ramen 食べて…『混んでた』って何て言うの？」と送ってみてください!',
        better_phrase: { en: '', ja: '', tip_ja: '' },
        samurai_pronunciation: { status: 'text_only', headline: '', note_ja: '' },
        saved_expressions: []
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
    updateSendAvailability();

    if (!options.hideUserBubble) {
      state.messages.push({
        id: uid(),
        role: 'user',
        text: trimmed,
        time: formatTime(),
        isAudio: false
      });
      saveMessages();
    }
    renderChat();

    try {
      let result;
      if (state.apiKey) {
        result = await callGemini({ parts: [{ text: trimmed }] });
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

      const aiMsg = {
        id: uid(),
        role: 'ai',
        time: formatTime(),
        fromAudio: false,
        isDemo: !!result.isDemo,
        data: result.data
      };
      state.messages.push(aiMsg);
      saveMessages();

      addSavedExpressions(result.data.saved_expressions);
      if (!result.isDemo) {
        recordTurnStats(result.inputTokens, result.outputTokens, true);
      } else {
        recordTurnStats(0, 0, !options.isTopicStarter);
      }

      if (state.settings.autoSpeak && result.data.reply_en) {
        speakText(result.data.reply_en);
      }
    } catch (err) {
      state.messages.push({
        id: uid(),
        role: 'error',
        text: err.message || '通信エラーが発生しました。'
      });
      saveMessages();
    } finally {
      state.isSending = false;
      updateSendAvailability();
      renderChat();
      renderHeader();
    }
  }

  async function handleSendAudio(blob, durationSec) {
    if (state.isSending) return;
    state.isSending = true;
    updateSendAvailability();

    const sizeKB = Math.max(1, Math.round((blob.size || 0) / 1024));
    const userMsg = {
      id: uid(),
      role: 'user',
      text: '日英ミックス音声を送信しました',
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
            inline_data: {
              mime_type: normalizedMime,
              data: base64Data
            }
          }
        ];
        result = await callGemini({ parts });
        if (result.data && result.data.heard_text) {
          userMsg.heardText = result.data.heard_text;
        }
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

      const aiMsg = {
        id: uid(),
        role: 'ai',
        time: formatTime(),
        fromAudio: true,
        isDemo: !!result.isDemo,
        data: result.data
      };
      state.messages.push(aiMsg);
      saveMessages();

      addSavedExpressions(result.data.saved_expressions);
      if (!result.isDemo) {
        recordTurnStats(result.inputTokens, result.outputTokens, true);
      } else {
        recordTurnStats(0, 0, true);
      }

      if (state.settings.autoSpeak && result.data.reply_en) {
        speakText(result.data.reply_en);
      }
    } catch (err) {
      state.messages.push({
        id: uid(),
        role: 'error',
        text: err.message || '音声の送信中にエラーが発生しました。'
      });
      saveMessages();
    } finally {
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
      mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);
    } catch {
      mediaRecorder = new MediaRecorder(mediaStream);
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

  // Topic Starter
  async function startTopic(topicName) {
    if (state.isSending) return;
    state.activeTopic = topicName;

    const learning = state.expressions.filter((e) => !e.mastered).slice(0, 3);
    let promptText = `今日のお題「${topicName}」で、超初心者向けに優しく1〜2文の英語＋日本語訳で会話をスタートしてください。日本語交じりOKと一言安心させてくれると嬉しいです。`;
    if (topicName === '前回詰まった表現をこっそり復習') {
      if (learning.length === 0) {
        showToast('まだ復習メモがありません。まずは普通にお話してみましょう!');
        promptText = 'まだ復習メモがないので、「自由トーク」で優しく1つ質問して会話をスタートしてください。';
      } else {
        promptText = `表現メモ帳にある「${learning.map((e) => `${e.en}(${e.ja})`).join(' / ')}」を自然に1つ使えるような、優しいお題で会話をスタートしてください。`;
      }
    }

    switchTab('chat');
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

  function openSettings() {
    $('apiKeyInput').value = state.apiKey;
    $('apiKeyInput').type = 'password';
    $('toggleKeyVisBtn').textContent = '表示';
    populateModelSelect(state.settings.model || 'gemini-flash-latest');
    $('customModelInput').value = state.settings.customModel || '';
    $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'custom');
    $('showJaToggle').checked = !!state.settings.showJa;
    $('autoSpeakToggle').checked = !!state.settings.autoSpeak;
    $('speechRateRange').value = String(state.settings.speechRate || 0.9);
    $('speechRateVal').textContent = `${Number(state.settings.speechRate || 0.9).toFixed(2).replace(/0$/, '')}x`;
    $('keyTestStatus').classList.add('hidden');
    $('modelFetchStatus').classList.add('hidden');
    $('micTestStatus').classList.add('hidden');
    refreshMicDevices(false);
    renderStatsModal();
    $('settingsModal').classList.remove('hidden');
  }

  function closeSettings() {
    stopMicTest();
    $('settingsModal').classList.add('hidden');
  }

  async function pingModel(key, model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Say OK in one word.' }] }],
        generationConfig: { maxOutputTokens: 16 }
      })
    });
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

    $('openSettingsBtn').addEventListener('click', openSettings);
    $('closeSettingsBtn').addEventListener('click', closeSettings);
    $('settingsModal').addEventListener('click', (e) => {
      if (e.target === $('settingsModal')) closeSettings();
    });

    $('bannerSetupBtn').addEventListener('click', openSettings);
    $('modeSetupLink').addEventListener('click', openSettings);
    $('bannerDemoBtn').addEventListener('click', () => {
      state.demoMode = true;
      localStorage.setItem(KEYS.demoMode, 'true');
      renderHeader();
      showToast('デモモードON! そのまま話しかけて試せます');
      handleSendText('Yesterday 渋谷で ramen 食べて…あ、「混んでた」って何て言うの？');
    });

    // Topic chips
    $('topicChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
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
    $('stopSendRecBtn').addEventListener('click', () => stopRecording(false));

    // Text form
    $('textForm').addEventListener('submit', (e) => {
      e.preventDefault();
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
        showToast(`APIキーを保存しました(モデル: ${activeModelName()})`);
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
      $('apiKeyInput').value = '';
      localStorage.removeItem(KEYS.apiKey);
      localStorage.removeItem(KEYS.verifiedModels);
      populateModelSelect('gemini-flash-latest');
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

    $('resetStatsBtn').addEventListener('click', () => {
      state.stats = createEmptyStats();
      saveStats();
      renderHeader();
      renderStatsModal();
      showToast('統計をリセットしました');
    });

    $('resetChatBtn').addEventListener('click', () => {
      if (!confirm('会話履歴をリセットしますか？(表現メモ帳とAPIキーは残ります)')) return;
      state.messages = [createWelcomeMessage()];
      state.jaVisibilityMap = {};
      state.activeTopic = '';
      saveMessages();
      renderChat();
      closeSettings();
      showToast('会話履歴をリセットしました');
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
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = pickEnglishVoice;
    }
    bindEvents();
    renderHeader();
    renderChat();
    renderMemos();
    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
