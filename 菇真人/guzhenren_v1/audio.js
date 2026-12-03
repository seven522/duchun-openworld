window.GzrAudio = (() => {
  'use strict';

  /* ============================================================================
   * 《蛊真人》程序化 WebAudio 声景与音效引擎（M1 独立重构版）
   * 听觉美学：南疆湿雾 × 宋韵古琴 D 羽调 × 孤冷魔道 × 阅读护耳母带
   * 兼容保证：100% 向下兼容 window.GzrAudio = { play, setMood, setEnabled, ... }
   * 零依赖、零外部音频资产报错、首次用户交互前零 Autoplay 报错
   * ========================================================================== */

  const WIN = typeof window !== 'undefined' ? window : globalThis;

  // Audio Graph Core Nodes
  let ctx = null;
  let masterPre = null;
  let earCareHpf = null;
  let earCareDip = null;
  let earCareWarm = null;
  let limiter = null;
  let masterGain = null;

  let ambBus = null;
  let ambDry = null;
  let ambReverbSend = null;
  let sfxBus = null;
  let sfxDry = null;
  let sfxReverbSend = null;
  let convolver = null;
  let reverbReturn = null;

  // Pre-baked Noise & Impulse Buffers
  let pinkBuf = null;
  let whiteBuf = null;
  let reverbBuf = null;

  // Engine State
  let enabled = true;
  let typeTickEnabled = true;
  let unlocked = false;
  let unlockListenersBound = false;
  let resumePromise = null;
  let pendingMoodStart = false;
  const pendingSfxQueue = [];
  const PENDING_SFX_TTL_MS = 380;

  // Volume Rails (0.0 ~ 1.0)
  const volumes = {
    master: 0.85,
    amb: 0.88,
    sfx: 0.78,
  };

  // Mood & Dynamic Context State
  let currentMood = 'silent';      // External canonical string, e.g. 'title' | 'map' | 'map:guyue' | 'rain' | 'cavern' | 'combat' | 'combat:4'
  let activeBaseMood = 'silent';   // 'silent' | 'title' | 'map' | 'rain' | 'cavern' | 'combat'
  let activeSubKey = '';           // loc id for map, tier string for combat
  const context = {
    loc: 'guyue',
    wanted: false,
    wantedClan: false,
    wantedTie: false,
    combatTier: 1,
    enemyId: '',
    bloodFrost: false,
  };

  // Active Layer Management (Zero-leak epoch & crossfade groups)
  let moodEpoch = 0;
  let moodLayerGroup = null;       // { gain, nodes: [], timers: Set }
  let wantedLayerGroup = null;     // Independent overlay so wanted state crossfades smoothly without breaking motifs
  let wantedEpoch = 0;

  // Lightweight SFX Throttling
  const lastSfxAt = Object.create(null);

  // D 羽调式五声音阶 (D - F - G - A - C) + 暗流/血霜专用微悬疑半音 (Eb)
  const NOTE = {
    D2: 73.42,  Eb2: 77.78,  F2: 87.31,  G2: 98.00,  A2: 110.00, C3: 130.81,
    D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.00, A3: 220.00, C4: 261.63,
    D4: 293.66, Eb4: 311.13, F4: 349.23, G4: 392.00, A4: 440.00, C5: 523.25,
    D5: 587.33, F5: 698.46,  A5: 880.00,
  };

  // 宋韵古琴短乐句动机库：{ n: 音名, m: 'san'|'fan'|'an', v: 力度, d: 延音(秒), wait: 下音间隔(ms), slide?: 起音滑率 }
  const MOTIFS = {
    // 主菜单《孤行》：空山散音起手，吟猱下沉，泛音悬留
    title: [
      [
        { n: 'D3', m: 'san', v: 0.070, d: 4.4, wait: 1350, slide: 0.99 },
        { n: 'A3', m: 'an',  v: 0.056, d: 3.6, wait: 1100, slide: 0.985 },
        { n: 'G3', m: 'an',  v: 0.048, d: 3.0, wait: 850 },
        { n: 'F3', m: 'an',  v: 0.052, d: 3.8, wait: 1650, slide: 1.015 },
        { n: 'D4', m: 'fan', v: 0.046, d: 4.2, wait: 900 },
        { n: 'A3', m: 'fan', v: 0.036, d: 4.6, wait: 0 },
      ],
      [
        { n: 'A2', m: 'san', v: 0.064, d: 4.6, wait: 1500 },
        { n: 'D3', m: 'san', v: 0.068, d: 4.2, wait: 1200, slide: 0.992 },
        { n: 'F3', m: 'an',  v: 0.052, d: 3.4, wait: 980 },
        { n: 'C4', m: 'fan', v: 0.044, d: 3.8, wait: 1150 },
        { n: 'A3', m: 'an',  v: 0.048, d: 4.4, wait: 0, slide: 1.014 },
      ],
      [
        { n: 'D4', m: 'fan', v: 0.046, d: 3.8, wait: 1050 },
        { n: 'C4', m: 'fan', v: 0.040, d: 3.2, wait: 900 },
        { n: 'A3', m: 'an',  v: 0.052, d: 3.8, wait: 1450, slide: 0.988 },
        { n: 'G3', m: 'an',  v: 0.044, d: 3.4, wait: 1250 },
        { n: 'D3', m: 'san', v: 0.066, d: 5.0, wait: 0 },
      ],
    ],
    // 青茅常态《山雾》：疏朗留白，宋画淡墨呼吸感
    map: [
      [
        { n: 'F3', m: 'an',  v: 0.040, d: 3.4, wait: 1400, slide: 0.99 },
        { n: 'G3', m: 'san', v: 0.042, d: 3.6, wait: 1550 },
        { n: 'A3', m: 'an',  v: 0.038, d: 4.0, wait: 2100 },
        { n: 'D4', m: 'fan', v: 0.034, d: 4.2, wait: 0 },
      ],
      [
        { n: 'D3', m: 'san', v: 0.048, d: 4.4, wait: 1750 },
        { n: 'A3', m: 'fan', v: 0.034, d: 3.6, wait: 1250 },
        { n: 'G3', m: 'an',  v: 0.036, d: 3.8, wait: 0, slide: 1.012 },
      ],
      [
        { n: 'C4', m: 'fan', v: 0.034, d: 3.6, wait: 1150 },
        { n: 'A3', m: 'fan', v: 0.032, d: 3.4, wait: 1350 },
        { n: 'F3', m: 'an',  v: 0.038, d: 3.8, wait: 1200 },
        { n: 'D3', m: 'san', v: 0.046, d: 4.6, wait: 0 },
      ],
    ],
    // 通缉 / 黑市 / 石关《暗流》：低沉按音 + 极克制半音张力
    dark: [
      [
        { n: 'D3',  m: 'san', v: 0.046, d: 3.8, wait: 1100 },
        { n: 'F3',  m: 'an',  v: 0.038, d: 2.9, wait: 920 },
        { n: 'Eb3', m: 'an',  v: 0.036, d: 3.2, wait: 1150, slide: 1.018 },
        { n: 'D3',  m: 'an',  v: 0.042, d: 4.0, wait: 1200 },
        { n: 'A2',  m: 'san', v: 0.052, d: 4.6, wait: 0 },
      ],
      [
        { n: 'A2',  m: 'san', v: 0.050, d: 4.2, wait: 1280 },
        { n: 'C3',  m: 'an',  v: 0.040, d: 3.2, wait: 980 },
        { n: 'D3',  m: 'san', v: 0.046, d: 3.6, wait: 1380 },
        { n: 'G3',  m: 'fan', v: 0.030, d: 3.6, wait: 0 },
      ],
    ],
    // 雨夜剧场《孤灯冷雨》：雨幕缝隙里极清冷的点睛泛音
    rain: [
      [
        { n: 'A3', m: 'fan', v: 0.036, d: 3.8, wait: 1350 },
        { n: 'G3', m: 'an',  v: 0.034, d: 3.4, wait: 1550, slide: 1.012 },
        { n: 'D3', m: 'san', v: 0.044, d: 4.5, wait: 0 },
      ],
      [
        { n: 'D4', m: 'fan', v: 0.034, d: 4.0, wait: 1200 },
        { n: 'F4', m: 'fan', v: 0.030, d: 3.8, wait: 1650 },
        { n: 'A3', m: 'an',  v: 0.036, d: 4.2, wait: 0 },
      ],
    ],
    // 血霜终战 / 血泉秘窟《血霜》：冷冽苍凉急拨
    bloodFrost: [
      [
        { n: 'D3',  m: 'san', v: 0.056, d: 3.0, wait: 680 },
        { n: 'A3',  m: 'an',  v: 0.050, d: 2.6, wait: 560, slide: 0.985 },
        { n: 'C4',  m: 'an',  v: 0.048, d: 2.5, wait: 520 },
        { n: 'A3',  m: 'an',  v: 0.046, d: 2.8, wait: 680, slide: 1.018 },
        { n: 'F3',  m: 'an',  v: 0.050, d: 3.2, wait: 760 },
        { n: 'D3',  m: 'san', v: 0.060, d: 4.2, wait: 0 },
      ],
      [
        { n: 'D4',  m: 'fan', v: 0.044, d: 3.0, wait: 620 },
        { n: 'Eb4', m: 'an',  v: 0.042, d: 2.6, wait: 580, slide: 1.02 },
        { n: 'D4',  m: 'an',  v: 0.044, d: 2.8, wait: 720 },
        { n: 'A3',  m: 'san', v: 0.054, d: 3.6, wait: 820 },
        { n: 'D2',  m: 'san', v: 0.062, d: 4.4, wait: 0 },
      ],
    ],
  };

  // 青茅 8 据点子声景预设
  const LOC_PROFILES = {
    guyue:       { windFreq: 310, windQ: 0.72, windGain: 0.024, revWet: 0.36, motif: 'map',        gap: [6800, 12500], flavor: 'bamboo_chime' },
    caravan:     { windFreq: 360, windQ: 0.65, windGain: 0.026, revWet: 0.32, motif: 'map',        gap: [6200, 11200], flavor: 'caravan_bell' },
    xiong:       { windFreq: 210, windQ: 1.15, windGain: 0.032, revWet: 0.44, motif: 'dark',       gap: [5800, 10800], flavor: 'iron_chain' },
    stele:       { windFreq: 195, windQ: 1.35, windGain: 0.034, revWet: 0.56, motif: 'rain',       gap: [7500, 13000], flavor: 'cave_drops' },
    bai:         { windFreq: 460, windQ: 1.10, windGain: 0.028, revWet: 0.42, motif: 'rain',       gap: [6200, 11400], flavor: 'frost_crystal' },
    wolfden:     { windFreq: 250, windQ: 1.05, windGain: 0.038, revWet: 0.46, motif: 'dark',       gap: [6500, 12000], flavor: 'wolf_thunder' },
    tiepost:     { windFreq: 410, windQ: 1.25, windGain: 0.034, revWet: 0.38, motif: 'dark',       gap: [5600, 10200], flavor: 'pass_iron' },
    bloodspring: { windFreq: 165, windQ: 1.45, windGain: 0.040, revWet: 0.60, motif: 'bloodFrost', gap: [6400, 11800], flavor: 'blood_crypt' },
  };

  // 敌人 ID -> 斗法四阶张力自动映射
  const ENEMY_TIER_MAP = {
    clan_genius: 1,
    market_bully: 1,
    jia_jinsheng: 1,
    demonic_raider: 1,
    wolf_pack: 2,
    wolf_king: 2,
    bone_elder: 2,
    clan_enforcer: 2,
    tie_ruonan: 3,
    tie_pursuer: 3,
    first_gen_guyue: 3,
    bai_ningbing: 4,
  };

  // 斗法四阶声景参数
  const COMBAT_TIERS = {
    1: { stepMs: 560, pattern: [1.0, 0, 0.42, 0.68, 0.92, 0, 0.35, 0.52], windFreq: 250, windGain: 0.032, ironProb: 0.14, drone: false, frost: false, qin: false },
    2: { stepMs: 470, pattern: [1.0, 0.32, 0.68, 0, 0.95, 0.48, 0.72, 0.36], windFreq: 280, windGain: 0.040, ironProb: 0.22, drone: true,  frost: false, qin: false, thunder: true },
    3: { stepMs: 410, pattern: [1.0, 0.38, 0.78, 0.30, 1.0, 0.55, 0.84, 0.42], windFreq: 310, windGain: 0.044, ironProb: 0.36, drone: true,  frost: false, qin: false },
    4: { stepMs: 365, pattern: [1.0, 0.48, 0.82, 0.42, 1.0, 0.62, 0.88, 0.55], windFreq: 340, windGain: 0.048, ironProb: 0.42, drone: true,  frost: true,  qin: true },
  };

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return Math.max(lo, Math.min(hi, n));
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function nowMs() {
    return Date.now();
  }

  function isWantedActive() {
    return Boolean(context.wanted || context.wantedClan || context.wantedTie);
  }

  function createPanner(panVal) {
    if (!ctx || typeof ctx.createStereoPanner !== 'function') return null;
    try {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(panVal, -0.95, 0.95);
      return p;
    } catch (_) {
      return null;
    }
  }

  function connectWithPan(srcNode, destNode, panVal) {
    if (!srcNode || !destNode) return;
    if (panVal && Math.abs(panVal) > 0.01) {
      const panner = createPanner(panVal);
      if (panner) {
        srcNode.connect(panner);
        panner.connect(destNode);
        return;
      }
    }
    srcNode.connect(destNode);
  }

  /* ==================== PROCEDURAL BUFFERS (NOISE & WET MIST IR) ==================== */

  function bakeBuffers(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;

    // 1. Stereo Pink-ish Noise Buffer (3.0s) for lush wind, rain & paper rustle
    const pinkLen = Math.floor(sr * 3.0);
    pinkBuf = audioCtx.createBuffer(2, pinkLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = pinkBuf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < pinkLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const sample = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.11;
        d[i] = Math.max(-1, Math.min(1, sample));
      }
      // Crossfade last 256 samples into start to eliminate loop clicks
      const xf = Math.min(256, Math.floor(pinkLen / 8));
      for (let i = 0; i < xf; i++) {
        const k = i / xf;
        d[pinkLen - xf + i] = d[pinkLen - xf + i] * (1 - k) + d[i] * k;
      }
    }

    // 2. Mono White Noise Buffer (1.5s) for crisp transients (silk pluck, sparks, bone crack)
    const whiteLen = Math.floor(sr * 1.5);
    whiteBuf = audioCtx.createBuffer(1, whiteLen, sr);
    const wd = whiteBuf.getChannelData(0);
    for (let i = 0; i < whiteLen; i++) wd[i] = Math.random() * 2 - 1;

    // 3. Stereo Low-Passed Wet-Mist Valley / Deep Cavern Impulse Response (2.35s)
    const irDur = 2.35;
    const irLen = Math.floor(sr * irDur);
    reverbBuf = audioCtx.createBuffer(2, irLen, sr);
    const earlyTaps = [
      [0.019, 0.34], [0.031, -0.28], [0.047, 0.24],
      [0.068, -0.19], [0.094, 0.15], [0.128, -0.11],
    ];
    for (let ch = 0; ch < 2; ch++) {
      const out = reverbBuf.getChannelData(ch);
      // Early mountain/cavern wall reflections with L/R decorrelation
      for (let t = 0; t < earlyTaps.length; t++) {
        const tapTime = earlyTaps[t][0] + (ch === 1 ? 0.0055 * (1 + (t % 2) * 0.4) : 0);
        const idx = Math.floor(tapTime * sr);
        if (idx > 0 && idx < irLen) out[idx] += earlyTaps[t][1];
      }
      // Late diffuse tail with progressive air-moisture low-pass damping
      let lp = 0;
      let lp2 = 0;
      for (let i = 0; i < irLen; i++) {
        const frac = i / irLen;
        const env = (0.58 * Math.exp(-frac * 4.4) + 0.42 * Math.exp(-frac * 2.15)) * (1 - frac);
        const fadeIn = i < sr * 0.025 ? i / (sr * 0.025) : 1;
        const raw = (Math.random() * 2 - 1) * env * fadeIn;
        // Progressive high-frequency absorption over time (wet mist acoustics)
        const alpha = 0.26 * (1 - frac * 0.72) + 0.04;
        lp += alpha * (raw - lp);
        lp2 += (alpha * 0.85) * (lp - lp2);
        out[i] = Math.max(-1, Math.min(1, out[i] * 0.65 + lp2 * 0.85));
      }
    }
  }

  /* ==================== AUDIO GRAPH & EAR-CARE MASTERING ==================== */

  function initGraph() {
    if (ctx) return true;
    const AC = WIN.AudioContext || WIN.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      bakeBuffers(ctx);

      // Master Pre-Bus
      masterPre = ctx.createGain();
      masterPre.gain.value = 1.0;

      // Ear-Care Mastering Chain:
      // 1) Clean sub-28Hz DC rumble
      earCareHpf = ctx.createBiquadFilter();
      earCareHpf.type = 'highpass';
      earCareHpf.frequency.value = 28;
      earCareHpf.Q.value = 0.707;

      // 2) Gentle Reading Fatigue Dip: attenuate 2kHz - 5kHz harsh band (-4.5dB @ 3200Hz)
      earCareDip = ctx.createBiquadFilter();
      earCareDip.type = 'peaking';
      earCareDip.frequency.value = 3200;
      earCareDip.Q.value = 0.85;
      earCareDip.gain.value = -4.5;

      // 3) Song-Paper Warmth High-Shelf (-3.2dB @ 6200Hz)
      earCareWarm = ctx.createBiquadFilter();
      earCareWarm.type = 'highshelf';
      earCareWarm.frequency.value = 6200;
      earCareWarm.gain.value = -3.2;

      // 4) Soft-Knee Dynamics Compressor / Limiter
      if (typeof ctx.createDynamicsCompressor === 'function') {
        limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.knee.value = 18;
        limiter.ratio.value = 4.2;
        limiter.attack.value = 0.008;
        limiter.release.value = 0.18;
      }

      // 5) Final Master Gain
      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? volumes.master : 0.0;

      // Wire mastering chain
      masterPre.connect(earCareHpf);
      earCareHpf.connect(earCareDip);
      earCareDip.connect(earCareWarm);
      if (limiter) {
        earCareWarm.connect(limiter);
        limiter.connect(masterGain);
      } else {
        earCareWarm.connect(masterGain);
      }
      masterGain.connect(ctx.destination);

      // Spatial Convolver Reverb Return
      reverbReturn = ctx.createGain();
      reverbReturn.gain.value = 0.75;
      if (typeof ctx.createConvolver === 'function' && reverbBuf) {
        try {
          convolver = ctx.createConvolver();
          convolver.buffer = reverbBuf;
          convolver.connect(reverbReturn);
          reverbReturn.connect(masterPre);
        } catch (_) {
          convolver = null;
        }
      }

      // Dual Rails: Ambience Bus & SFX Bus
      ambBus = ctx.createGain();
      ambBus.gain.value = volumes.amb;
      ambDry = ctx.createGain();
      ambDry.gain.value = 0.88;
      ambReverbSend = ctx.createGain();
      ambReverbSend.gain.value = 0.36;
      ambBus.connect(ambDry);
      ambDry.connect(masterPre);
      if (convolver) {
        ambBus.connect(ambReverbSend);
        ambReverbSend.connect(convolver);
      }

      sfxBus = ctx.createGain();
      sfxBus.gain.value = volumes.sfx;
      sfxDry = ctx.createGain();
      sfxDry.gain.value = 0.94;
      sfxReverbSend = ctx.createGain();
      sfxReverbSend.gain.value = 0.22;
      sfxBus.connect(sfxDry);
      sfxDry.connect(masterPre);
      if (convolver) {
        sfxBus.connect(sfxReverbSend);
        sfxReverbSend.connect(convolver);
      }

      // Auto-recover if OS / browser resumes interrupted context
      ctx.onstatechange = () => {
        if (!ctx) return;
        if (ctx.state === 'running') {
          unlocked = true;
          detachUnlockListeners();
          onContextReady();
        }
      };

      return true;
    } catch (_) {
      ctx = null;
      return false;
    }
  }

  function flushPendingSfx() {
    if (!ctx || ctx.state !== 'running' || !enabled) {
      pendingSfxQueue.length = 0;
      return;
    }
    const cutoff = nowMs() - PENDING_SFX_TTL_MS;
    const items = pendingSfxQueue.splice(0, pendingSfxQueue.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.ts >= cutoff) playNow(it.kind, it.opts);
    }
  }

  function onContextReady() {
    if (!ctx || ctx.state !== 'running') return;
    if (enabled && currentMood !== 'silent' && (pendingMoodStart || !moodLayerGroup)) {
      pendingMoodStart = false;
      startActiveMood();
    }
    flushPendingSfx();
  }

  /**
   * Ensure AudioContext is created (only after gesture!) and running.
   * Returns true if immediately ready to schedule nodes.
   * If suspended, asynchronously calls resume() and runs continuation when resolved.
   */
  function ensureContextRunning(opts) {
    const allowCreate = Boolean(opts && opts.fromGesture);
    if (!enabled) return false;
    if (!ctx) {
      if (!unlocked && !allowCreate) return false;
      if (!initGraph()) return false;
    }
    if (ctx.state === 'running') {
      unlocked = true;
      return true;
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      if (!unlocked && !allowCreate) return false;
      if (!resumePromise) {
        try {
          resumePromise = Promise.resolve(ctx.resume())
            .then(() => {
              resumePromise = null;
              if (ctx && ctx.state === 'running') {
                unlocked = true;
                detachUnlockListeners();
                onContextReady();
              }
            })
            .catch(() => {
              resumePromise = null;
            });
        } catch (_) {
          resumePromise = null;
        }
      }
      return false;
    }
    return false;
  }

  function handleUserGesture() {
    unlocked = true;
    if (!enabled) {
      // Do not detach listeners yet so a future setEnabled(true) can still recover if suspended
      return;
    }
    if (currentMood !== 'silent') pendingMoodStart = true;
    if (ensureContextRunning({ fromGesture: true })) {
      detachUnlockListeners();
      onContextReady();
    }
  }

  const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'];

  function attachUnlockListeners() {
    if (unlockListenersBound) return;
    if (typeof WIN.addEventListener !== 'function') return;
    unlockListenersBound = true;
    UNLOCK_EVENTS.forEach((evt) => {
      WIN.addEventListener(evt, handleUserGesture, { capture: true, passive: true });
    });
  }

  function detachUnlockListeners() {
    if (!unlockListenersBound) return;
    if (typeof WIN.removeEventListener !== 'function') return;
    unlockListenersBound = false;
    UNLOCK_EVENTS.forEach((evt) => {
      WIN.removeEventListener(evt, handleUserGesture, { capture: true });
    });
  }

  attachUnlockListeners();

  /* ==================== LAYER LIFECYCLE & SMOOTH CROSSFADE ==================== */

  function createLayerGroup(destBus, fadeInSec) {
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const dur = Math.max(0.05, fadeInSec || 0.7);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(1.0, now + dur);
    g.connect(destBus);
    return { gain: g, nodes: [g], timers: new Set() };
  }

  function releaseLayerGroup(group, fadeOutSec) {
    if (!group) return;
    group.timers.forEach((id) => clearTimeout(id));
    group.timers.clear();
    const nodes = group.nodes;
    const g = group.gain;
    const dur = Math.max(0.04, fadeOutSec || 0.45);
    if (ctx && g) {
      try {
        const now = ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.linearRampToValueAtTime(0.0001, now + dur);
      } catch (_) {}
      setTimeout(() => {
        nodes.forEach((n) => {
          try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
          try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
        });
      }, Math.ceil((dur + 0.08) * 1000));
    } else {
      nodes.forEach((n) => {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
      });
    }
  }

  function scheduleOnGroup(group, epochRefFn, expectedEpoch, delayMs, fn) {
    if (!group) return null;
    const id = setTimeout(() => {
      group.timers.delete(id);
      if (!enabled || !ctx || ctx.state !== 'running') return;
      if (epochRefFn() !== expectedEpoch) return;
      try { fn(); } catch (_) {}
    }, Math.max(10, Math.round(delayMs)));
    group.timers.add(id);
    return id;
  }

  function setAmbReverbWet(wetVal) {
    if (!ctx || !ambReverbSend) return;
    const now = ctx.currentTime;
    ambReverbSend.gain.cancelScheduledValues(now);
    ambReverbSend.gain.setValueAtTime(ambReverbSend.gain.value, now);
    ambReverbSend.gain.linearRampToValueAtTime(clamp(wetVal, 0, 0.85), now + 0.8);
  }

  /* ==================== INSTRUMENTS & PROCEDURAL SYNTHESIS ==================== */

  /**
   * 宋韵古琴发声核心：指肚触弦瞬态 + 散音/泛音/按音 + 吟猱微颤
   * 向下兼容旧签名 pluckQin(freq, vol, decay) 及新对象配置
   */
  function pluckQin(freq, volOrOpts, decayArg) {
    if (!ctx || !ambBus || !enabled || ctx.state !== 'running') return;
    let opts;
    if (volOrOpts && typeof volOrOpts === 'object') {
      opts = volOrOpts;
    } else {
      opts = { vol: volOrOpts, decay: decayArg };
    }

    const mode = opts.mode || 'san'; // 'san' | 'fan' | 'an'
    const vol = clamp(opts.vol != null ? opts.vol : 0.055, 0.002, 0.25);
    const decay = clamp((opts.decay != null ? opts.decay : 3.6) * (mode === 'fan' ? 1.12 : 1.0), 0.4, 7.5);
    const dest = opts.dest || (moodLayerGroup ? moodLayerGroup.gain : ambBus);
    const pan = opts.pan != null ? opts.pan : rand(-0.28, 0.28);
    const now = ctx.currentTime;

    const voiceOut = ctx.createGain();
    voiceOut.gain.setValueAtTime(0.0001, now);
    const atk = mode === 'fan' ? 0.008 : 0.016;
    voiceOut.gain.linearRampToValueAtTime(vol, now + atk);
    voiceOut.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    // Body low-pass warmth envelope (silk string decay dims harmonics naturally)
    const bodyFlt = ctx.createBiquadFilter();
    bodyFlt.type = 'lowpass';
    const startCut = mode === 'fan' ? Math.min(3600, freq * 5.5) : Math.min(1850, Math.max(760, freq * 4.8));
    const endCut = mode === 'fan' ? Math.max(520, freq * 1.6) : Math.max(240, freq * 1.25);
    bodyFlt.frequency.setValueAtTime(startCut, now);
    bodyFlt.frequency.exponentialRampToValueAtTime(endCut, now + decay * 0.92);
    bodyFlt.Q.value = mode === 'fan' ? 0.7 : 1.1;

    bodyFlt.connect(voiceOut);
    // Route strictly through dest (ambBus or sfxBus) so dual-rail volume controls never leak wet tail
    connectWithPan(voiceOut, dest, pan);

    // Fundamental + Harmonics
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = mode === 'fan' ? 'sine' : 'triangle';
    osc2.type = 'sine';

    const startMult = opts.slide || (mode === 'an' ? (Math.random() > 0.5 ? 0.988 : 1.012) : 1.0);
    const endMult = mode === 'an' ? 0.993 : 0.997;
    osc1.frequency.setValueAtTime(freq * startMult, now);
    if (startMult !== 1.0) {
      osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.11);
    }
    osc1.frequency.exponentialRampToValueAtTime(freq * endMult, now + decay);

    // Subtle inharmonic silk overtone
    const h2Ratio = mode === 'fan' ? 2.0 : 2.003;
    osc2.frequency.setValueAtTime(freq * h2Ratio * startMult, now);
    if (startMult !== 1.0) osc2.frequency.exponentialRampToValueAtTime(freq * h2Ratio, now + 0.11);
    osc2.frequency.exponentialRampToValueAtTime(freq * h2Ratio * endMult, now + decay);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.82;
    g2.gain.value = mode === 'fan' ? 0.18 : 0.26;

    osc1.connect(g1); g1.connect(bodyFlt);
    osc2.connect(g2); g2.connect(bodyFlt);

    // 3rd harmonic whisper for san/an resonance
    let osc3 = null;
    if (mode !== 'fan') {
      osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3.005, now);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.085, now);
      g3.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.42);
      osc3.connect(g3); g3.connect(bodyFlt);
      osc3.start(now);
      osc3.stop(now + decay * 0.46);
    }

    // 吟猱微颤 (Left-hand subtle vibrato for 'an' pressed notes)
    let vibOsc = null;
    if (mode === 'an' || opts.vibrato) {
      vibOsc = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vibOsc.type = 'sine';
      vibOsc.frequency.value = rand(3.8, 4.7);
      const depthHz = freq * 0.0032; // ~5.5 cents delicate silk quiver
      vibGain.gain.setValueAtTime(0.0001, now);
      vibGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      vibGain.gain.linearRampToValueAtTime(depthHz, now + 0.72);
      vibGain.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.9);
      vibOsc.connect(vibGain);
      vibGain.connect(osc1.frequency);
      vibOsc.start(now);
      vibOsc.stop(now + decay + 0.04);
    }

    // 指肚触弦瞬态 (Flesh-on-silk pluck micro-transient)
    if (whiteBuf && mode !== 'fan') {
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = whiteBuf;
      const pFlt = ctx.createBiquadFilter();
      pFlt.type = 'bandpass';
      pFlt.frequency.value = clamp(freq * 3.2, 650, 1450);
      pFlt.Q.value = 2.4;
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(vol * 0.42, now);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      pSrc.connect(pFlt); pFlt.connect(pGain); pGain.connect(dest);
      pSrc.start(now, Math.random() * 0.8, 0.028);
    }

    osc1.start(now); osc2.start(now);
    osc1.stop(now + decay + 0.06);
    osc2.stop(now + decay + 0.06);
  }

  /**
   * 调度一段有呼吸感的宋韵古琴短乐句
   */
  function scheduleMotifLoop(group, expectedEpoch, motifKey, gapRange, volScale) {
    const scale = volScale != null ? volScale : 1.0;
    const playPhrase = () => {
      const bank = MOTIFS[motifKey] || MOTIFS.map;
      const phrase = pick(bank);
      let offsetMs = 0;
      const phrasePan = rand(-0.26, 0.26);
      for (let i = 0; i < phrase.length; i++) {
        const step = phrase[i];
        const scheduledOffset = offsetMs;
        scheduleOnGroup(group, () => moodEpoch, expectedEpoch, scheduledOffset, () => {
          const f = NOTE[step.n] || NOTE.D3;
          pluckQin(f, {
            mode: step.m,
            vol: step.v * scale * rand(0.92, 1.08),
            decay: step.d * rand(0.94, 1.08),
            slide: step.slide,
            pan: clamp(phrasePan + rand(-0.1, 0.1), -0.45, 0.45),
            dest: group.gain,
          });
        });
        offsetMs += Math.round((step.wait || 0) * rand(0.92, 1.10));
      }
      const restMs = offsetMs + rand(gapRange[0], gapRange[1]);
      scheduleOnGroup(group, () => moodEpoch, expectedEpoch, restMs, playPhrase);
    };
    scheduleOnGroup(group, () => moodEpoch, expectedEpoch, rand(750, 1850), playPhrase);
  }

  /**
   * 带慢速 LFO 呼吸调制的自然底噪层（山雾/竹雨/深窟暗涌）
   */
  function addBreathingNoiseBed(group, cfg) {
    if (!ctx || !pinkBuf || !group) return;
    const src = ctx.createBufferSource();
    src.buffer = pinkBuf;
    src.loop = true;

    const flt = ctx.createBiquadFilter();
    flt.type = cfg.type || 'lowpass';
    flt.frequency.value = cfg.freq || 300;
    flt.Q.value = cfg.q != null ? cfg.q : 0.8;

    const g = ctx.createGain();
    g.gain.value = cfg.gain || 0.03;

    // Slow breath modulation on filter cutoff &/or volume
    if (cfg.lfoRate && cfg.lfoDepth) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = cfg.lfoRate;
      lfoGain.gain.value = cfg.lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(cfg.lfoTarget === 'gain' ? g.gain : flt.frequency);
      lfo.start();
      group.nodes.push(lfo, lfoGain);
    }

    src.connect(flt);
    flt.connect(g);
    connectWithPan(g, group.gain, cfg.pan || 0);
    src.start(0, Math.random() * 2.0);
    group.nodes.push(src, flt, g);
  }

  // 双音区石窟滴水（近景清脆高音滴 / 远景深潭低音滴）
  function triggerWaterDrop(dest, deepMode) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const isDeep = deepMode != null ? deepMode : Math.random() < 0.42;
    const base = isDeep ? rand(430, 620) : rand(980, 1420);
    const dur = isDeep ? 0.16 : 0.11;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * (isDeep ? 1.56 : 1.44), now + dur * 0.72);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isDeep ? 0.030 : 0.024, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    connectWithPan(g, dest, rand(-0.55, 0.55));
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  // 远雷低滚（青茅夜雨 / 狼潮雷云）
  function triggerDistantThunder(dest, intensity) {
    if (!ctx || !pinkBuf || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const dur = rand(2.6, 4.0);
    const src = ctx.createBufferSource();
    src.buffer = pinkBuf;
    src.loop = true;

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(rand(115, 165), now);
    flt.frequency.exponentialRampToValueAtTime(48, now + dur);
    flt.Q.value = 1.6;

    const g = ctx.createGain();
    const peak = (intensity || 1.0) * rand(0.042, 0.068);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + rand(0.32, 0.65));
    g.gain.linearRampToValueAtTime(peak * 0.62, now + dur * 0.48);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt); flt.connect(g);
    connectWithPan(g, dest, rand(-0.45, 0.45));
    src.start(now, Math.random() * 1.5);
    src.stop(now + dur + 0.06);
  }

  // 地底血泉 / 地脉低频双搏动
  function triggerSubterraneanPulse(dest, volScale) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const scale = volScale != null ? volScale : 1.0;
    [0, 0.34].forEach((offset, idx) => {
      const t = now + offset;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(idx === 0 ? 58 : 49, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.38);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime((idx === 0 ? 0.042 : 0.028) * scale, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.5);
    });
  }

  // 远山狼吟（极克制的带通滤波风嚎，氛围烘托绝不尖锐）
  function triggerDistantWolfHowl(dest) {
    if (!ctx || !pinkBuf || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const dur = rand(1.9, 2.8);
    const src = ctx.createBufferSource();
    src.buffer = pinkBuf;
    src.loop = true;

    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 14;
    const f0 = rand(250, 310);
    flt.frequency.setValueAtTime(f0 * 0.86, now);
    flt.frequency.linearRampToValueAtTime(f0 * 1.28, now + dur * 0.36);
    flt.frequency.exponentialRampToValueAtTime(f0 * 0.78, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + dur * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt); flt.connect(g);
    connectWithPan(g, dest, rand(-0.6, 0.6));
    src.start(now, Math.random());
    src.stop(now + dur + 0.05);
  }

  // 商队远铜铃 / 石关玄铁 / 冰魄晶铃 / 远竹轻碰 环境点缀
  function triggerAmbientFlavor(dest, flavor) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (flavor === 'caravan_bell') {
      // 柔和古铜商铃双微鸣
      [0, 0.22].forEach((off, i) => {
        const t = now + off;
        [880, 1345].forEach((f, hi) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.value = f * rand(0.99, 1.01);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime((i === 0 ? 0.011 : 0.007) / (hi + 1), t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          o.connect(g); connectWithPan(g, dest, rand(-0.5, 0.5));
          o.start(t); o.stop(t + 1.15);
        });
      });
    } else if (flavor === 'iron_chain' || flavor === 'pass_iron') {
      // 幽远锈铁链微颤 / 关口玄铁轻叩
      const clinks = flavor === 'pass_iron' ? 2 : 3;
      const pan = rand(-0.48, 0.48);
      for (let i = 0; i < clinks; i++) {
        const t = now + i * rand(0.11, 0.19);
        const o = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = rand(680, 1180);
        flt.type = 'bandpass';
        flt.frequency.value = 1150;
        flt.Q.value = 4.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.014, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(flt); flt.connect(g); connectWithPan(g, dest, pan);
        o.start(t); o.stop(t + 0.32);
      }
    } else if (flavor === 'frost_crystal') {
      // 北冥冰玉极轻高泛音
      const base = pick([1174.66, 1396.91, 1760.0]);
      [1, 1.504].forEach((mult, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = base * mult;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.010 / (idx + 1), now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
        o.connect(g); connectWithPan(g, dest, rand(-0.5, 0.5));
        o.start(now); o.stop(now + 1.75);
      });
    } else if (flavor === 'bamboo_chime') {
      // 青茅竹林远山石磬微鸣
      const f = pick([NOTE.D4, NOTE.A4]);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.013, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      o.connect(g); connectWithPan(g, dest, rand(-0.4, 0.4));
      o.start(now); o.stop(now + 2.5);
    } else if (flavor === 'cicada_distant') {
      // 主菜单极远春秋蝉空谷幽鸣
      [1174.66, 1760.0].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now);
        o.frequency.exponentialRampToValueAtTime(f * 0.992, now + 1.9);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.009 / (idx + 1), now + 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        o.connect(g); connectWithPan(g, dest, rand(-0.35, 0.35));
        o.start(now); o.stop(now + 2.15);
      });
    }
  }

  // 沉重战鼓（鼓皮下潜 + 鼓槌瞬态 + 鼓腔泛音）
  function strikeWarDrum(dest, accent) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const vel = clamp(accent, 0.2, 1.2);

    // Drum body membrane
    const o = ctx.createOscillator();
    const oSub = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(92 + vel * 16, now);
    o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    oSub.type = 'sine';
    oSub.frequency.setValueAtTime(64, now);
    oSub.frequency.exponentialRampToValueAtTime(36, now + 0.32);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(240 + vel * 140, now);
    flt.frequency.exponentialRampToValueAtTime(95, now + 0.28);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.068 * vel, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    o.connect(flt); oSub.connect(flt);
    flt.connect(g); g.connect(dest);
    o.start(now); oSub.start(now);
    o.stop(now + 0.38); oSub.stop(now + 0.38);

    // Beater skin impact transient
    if (pinkBuf) {
      const n = ctx.createBufferSource();
      n.buffer = pinkBuf;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = 320;
      nf.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.032 * vel, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      n.connect(nf); nf.connect(ng); ng.connect(dest);
      n.start(now, Math.random(), 0.055);
    }
  }

  // 寒铁锐鸣（斗法高阶切分点睛，严格避开刺耳尖峰）
  function strikeColdIron(dest, intensity) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const vel = clamp(intensity || 0.7, 0.2, 1.0);
    const ratios = [1.0, 1.47, 2.13];
    const base = rand(720, 920);
    const pan = rand(-0.42, 0.42);
    ratios.forEach((r, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(base * r, now);
      o.frequency.exponentialRampToValueAtTime(base * r * 0.985, now + 0.32);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((0.020 * vel) / (idx + 1), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34 / (idx * 0.4 + 1));
      o.connect(g); connectWithPan(g, dest, pan);
      o.start(now); o.stop(now + 0.38);
    });
  }

  /* ==================== WANTED / TENSION OVERLAY LAYER ==================== */

  function stopWantedOverlay() {
    wantedEpoch++;
    if (wantedLayerGroup) {
      releaseLayerGroup(wantedLayerGroup, 0.7);
      wantedLayerGroup = null;
    }
  }

  function syncWantedOverlay() {
    const shouldPlay =
      enabled &&
      ctx &&
      ctx.state === 'running' &&
      isWantedActive() &&
      (activeBaseMood === 'map' || activeBaseMood === 'rain');

    if (!shouldPlay) {
      stopWantedOverlay();
      return;
    }
    if (wantedLayerGroup) return; // Already playing smoothly

    wantedEpoch++;
    const myEpoch = wantedEpoch;
    const grp = createLayerGroup(ambBus, 1.3);
    wantedLayerGroup = grp;

    // Restrained low-frequency suspense bowed drone: D2 + subtle Eb2 tension beat
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const droneGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    o1.type = 'sawtooth';
    o1.frequency.value = NOTE.D2;
    o2.type = 'triangle';
    o2.frequency.value = context.wantedTie ? NOTE.Eb2 : NOTE.D2 * 1.006;

    flt.type = 'lowpass';
    flt.frequency.value = 215;
    flt.Q.value = 1.8;

    droneGain.gain.value = 0.022;
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 0.009;
    lfo.connect(lfoGain);
    lfoGain.connect(droneGain.gain);

    o1.connect(flt); o2.connect(flt);
    flt.connect(droneGain);
    droneGain.connect(grp.gain);

    o1.start(); o2.start(); lfo.start();
    grp.nodes.push(o1, o2, flt, droneGain, lfo, lfoGain);

    // Occasional soft tense low-string pluck
    const pulseAlertNote = () => {
      pluckQin(pick([NOTE.D2, NOTE.A2, NOTE.Eb3]), {
        mode: 'an',
        vol: 0.028,
        decay: 3.4,
        dest: grp.gain,
      });
      scheduleOnGroup(grp, () => wantedEpoch, myEpoch, rand(9500, 16500), pulseAlertNote);
    };
    scheduleOnGroup(grp, () => wantedEpoch, myEpoch, rand(4200, 7500), pulseAlertNote);
  }

  /* ==================== MOOD ENGINE (TITLE / MAP / RAIN / CAVERN / COMBAT) ==================== */

  function parseMoodInput(moodStr, opts) {
    const raw = String(moodStr || 'silent').trim().toLowerCase();
    const o = opts && typeof opts === 'object' ? opts : {};
    if (!raw || raw === 'silent' || raw === 'none') {
      return { base: 'silent', sub: '', canonical: 'silent' };
    }

    const parts = raw.split(':');
    const base = parts[0];
    const subRaw = parts[1] || '';

    if (base === 'map') {
      const loc = (o.loc && LOC_PROFILES[o.loc]) ? o.loc
        : (subRaw && LOC_PROFILES[subRaw]) ? subRaw
        : (LOC_PROFILES[context.loc] ? context.loc : 'guyue');
      return { base: 'map', sub: loc, canonical: subRaw ? `map:${loc}` : 'map' };
    }

    if (base === 'combat') {
      let tier = context.combatTier || 1;
      if (o.tier != null) {
        tier = clamp(Math.round(o.tier), 1, 4);
      } else if (o.enemyId && ENEMY_TIER_MAP[o.enemyId]) {
        tier = ENEMY_TIER_MAP[o.enemyId];
      } else if (subRaw) {
        if (/^[1-4]$/.test(subRaw)) tier = Number(subRaw);
        else if (subRaw === 'spar') tier = 1;
        else if (subRaw === 'wolf' || subRaw === 'beast') tier = 2;
        else if (subRaw === 'tie' || subRaw === 'pursuit' || subRaw === 'blood') tier = 3;
        else if (subRaw === 'boss' || subRaw === 'blood_frost' || subRaw === 'final') tier = 4;
        else if (ENEMY_TIER_MAP[subRaw]) tier = ENEMY_TIER_MAP[subRaw];
      } else if (context.bloodFrost) {
        tier = 4;
      } else if (context.enemyId && ENEMY_TIER_MAP[context.enemyId]) {
        tier = ENEMY_TIER_MAP[context.enemyId];
      }
      return { base: 'combat', sub: String(tier), canonical: subRaw ? `combat:${tier}` : 'combat' };
    }

    if (base === 'title' || base === 'rain' || base === 'cavern') {
      return { base, sub: subRaw, canonical: raw };
    }

    return { base: 'map', sub: context.loc || 'guyue', canonical: 'map' };
  }

  function stopMoodLayers(fadeSec) {
    moodEpoch++;
    if (moodLayerGroup) {
      releaseLayerGroup(moodLayerGroup, fadeSec != null ? fadeSec : 0.45);
      moodLayerGroup = null;
    }
    stopWantedOverlay();
  }

  function startActiveMood() {
    moodEpoch++;
    const myEpoch = moodEpoch;

    if (moodLayerGroup) {
      releaseLayerGroup(moodLayerGroup, 0.55);
      moodLayerGroup = null;
    }

    if (!ctx || !enabled || ctx.state !== 'running' || activeBaseMood === 'silent') {
      stopWantedOverlay();
      return;
    }

    const grp = createLayerGroup(ambBus, 0.95);
    moodLayerGroup = grp;

    // 1. 主标题 / 出身堂《孤行》
    if (activeBaseMood === 'title') {
      setAmbReverbWet(0.42);
      addBreathingNoiseBed(grp, { type: 'lowpass', freq: 310, q: 0.72, gain: 0.030, lfoRate: 0.09, lfoDepth: 85 });
      addBreathingNoiseBed(grp, { type: 'bandpass', freq: 620, q: 1.4, gain: 0.008, lfoRate: 0.06, lfoDepth: 110, pan: -0.25 });
      scheduleMotifLoop(grp, myEpoch, 'title', [4200, 7600], 1.0);
      const cicadaLoop = () => {
        triggerAmbientFlavor(grp.gain, 'cicada_distant');
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(18000, 30000), cicadaLoop);
      };
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(8500, 14000), cicadaLoop);
    }

    // 2. 青茅主舆图（支持 8 据点子声景映射）
    else if (activeBaseMood === 'map') {
      const locId = LOC_PROFILES[activeSubKey] ? activeSubKey : 'guyue';
      const prof = LOC_PROFILES[locId];
      setAmbReverbWet(prof.revWet);

      addBreathingNoiseBed(grp, {
        type: 'lowpass', freq: prof.windFreq, q: prof.windQ, gain: prof.windGain,
        lfoRate: 0.08, lfoDepth: prof.windFreq * 0.28,
      });

      const motifName = (isWantedActive() && prof.motif === 'map') ? 'dark' : prof.motif;
      scheduleMotifLoop(grp, myEpoch, motifName, prof.gap, 0.92);

      // Location-specific subtle environmental signatures
      if (prof.flavor === 'cave_drops') {
        const dropLoop = () => {
          triggerWaterDrop(grp.gain);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(2800, 5600), dropLoop);
        };
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(1200, 2500), dropLoop);
      } else if (prof.flavor === 'wolf_thunder') {
        const wildLoop = () => {
          if (Math.random() < 0.55) triggerDistantThunder(grp.gain, 0.72);
          else triggerDistantWolfHowl(grp.gain);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(11000, 21000), wildLoop);
        };
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(4200, 8800), wildLoop);
      } else if (prof.flavor === 'blood_crypt') {
        const pulseLoop = () => {
          triggerSubterraneanPulse(grp.gain, 0.92);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(3300, 4100), pulseLoop);
        };
        const dropLoop = () => {
          triggerWaterDrop(grp.gain, true);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(4200, 7600), dropLoop);
        };
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, 1100, pulseLoop);
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, 2400, dropLoop);
      } else {
        const flavorLoop = () => {
          triggerAmbientFlavor(grp.gain, prof.flavor);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(11000, 22000), flavorLoop);
        };
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(4500, 9500), flavorLoop);
      }
    }

    // 3. 雨夜剧场（动态起伏竹雨 + 远雷低滚 + 孤灯冷琴）
    else if (activeBaseMood === 'rain') {
      setAmbReverbWet(0.40);
      addBreathingNoiseBed(grp, { type: 'bandpass', freq: 1080, q: 0.65, gain: 0.048, lfoRate: 0.13, lfoDepth: 220, pan: -0.18 });
      addBreathingNoiseBed(grp, { type: 'bandpass', freq: 1320, q: 0.85, gain: 0.032, lfoRate: 0.10, lfoDepth: 180, pan: 0.22 });
      addBreathingNoiseBed(grp, { type: 'lowpass',  freq: 360,  q: 0.65, gain: 0.038, lfoRate: 0.07, lfoDepth: 65 });

      const thunderLoop = () => {
        triggerDistantThunder(grp.gain, 0.85);
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(18000, 34000), thunderLoop);
      };
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(7500, 15000), thunderLoop);

      scheduleMotifLoop(grp, myEpoch, 'rain', [8500, 15500], 0.88);
    }

    // 4. 花酒秘碑 / 地底秘窟（深窟暗涌 + 双音区滴水 + 地底脉动 + 高湿混响）
    else if (activeBaseMood === 'cavern') {
      setAmbReverbWet(0.62);
      addBreathingNoiseBed(grp, { type: 'lowpass', freq: 175, q: 1.45, gain: 0.052, lfoRate: 0.07, lfoDepth: 42 });

      const dropLoop = () => {
        triggerWaterDrop(grp.gain);
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(2100, 4800), dropLoop);
      };
      const pulseLoop = () => {
        triggerSubterraneanPulse(grp.gain, 0.85);
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(3400, 4400), pulseLoop);
      };
      const qinEcho = () => {
        pluckQin(pick([NOTE.D4, NOTE.A3, NOTE.F4]), { mode: 'fan', vol: 0.030, decay: 4.4, dest: grp.gain });
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(10500, 18500), qinEcho);
      };
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, 950, dropLoop);
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, 1600, pulseLoop);
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, 5500, qinEcho);
    }

    // 5. 斗法（四阶张力：沉重战鼓切分 + 寒铁锐鸣 + 冰裂血脉终战）
    else if (activeBaseMood === 'combat') {
      const tierNum = clamp(Number(activeSubKey) || context.combatTier || 1, 1, 4);
      const spec = COMBAT_TIERS[tierNum] || COMBAT_TIERS[1];
      setAmbReverbWet(tierNum >= 4 ? 0.30 : 0.22);

      addBreathingNoiseBed(grp, {
        type: 'lowpass', freq: spec.windFreq, q: 1.1, gain: spec.windGain,
        lfoRate: 0.16, lfoDepth: 65,
      });

      // Tension drone for Tier 2+
      if (spec.drone) {
        const d1 = ctx.createOscillator();
        const d2 = ctx.createOscillator();
        const df = ctx.createBiquadFilter();
        const dg = ctx.createGain();
        d1.type = 'sawtooth';
        d1.frequency.value = NOTE.D2;
        d2.type = 'triangle';
        d2.frequency.value = tierNum >= 4 ? NOTE.Eb2 : NOTE.A2;
        df.type = 'lowpass';
        df.frequency.value = tierNum >= 3 ? 250 : 190;
        dg.gain.value = tierNum >= 3 ? 0.028 : 0.018;
        d1.connect(df); d2.connect(df); df.connect(dg); dg.connect(grp.gain);
        d1.start(); d2.start();
        grp.nodes.push(d1, d2, df, dg);
      }

      // Syncopated War Drum & Cold Iron Sequencer
      let stepIdx = 0;
      const runBeat = () => {
        const accent = spec.pattern[stepIdx % spec.pattern.length];
        if (accent > 0) {
          strikeWarDrum(grp.gain, accent * (0.85 + tierNum * 0.08));
        }
        if ((stepIdx % 4 === 2 || stepIdx % 8 === 7) && Math.random() < spec.ironProb) {
          strikeColdIron(grp.gain, 0.52 + tierNum * 0.10);
        }
        if (spec.frost && stepIdx % 8 === 4 && Math.random() < 0.45) {
          triggerAmbientFlavor(grp.gain, 'frost_crystal');
        }
        stepIdx++;
        const swing = (stepIdx % 2 === 1) ? 1.04 : 0.96;
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, spec.stepMs * swing, runBeat);
      };
      scheduleOnGroup(grp, () => moodEpoch, myEpoch, 320, runBeat);

      if (spec.thunder) {
        const tLoop = () => {
          triggerDistantThunder(grp.gain, 0.65);
          scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(9000, 16000), tLoop);
        };
        scheduleOnGroup(grp, () => moodEpoch, myEpoch, rand(3500, 7500), tLoop);
      }

      if (spec.qin) {
        scheduleMotifLoop(grp, myEpoch, 'bloodFrost', [3800, 7200], 0.92);
      }
    }

    syncWantedOverlay();
  }

  /* ==================== SFX HELPERS (NO RAW ELECTRONIC WAVES) ==================== */

  function sfxNoise(cfg) {
    if (!ctx || !sfxBus) return;
    const buf = cfg.white ? whiteBuf : pinkBuf;
    if (!buf) return;
    const now = ctx.currentTime + (cfg.delay || 0);
    const dur = Math.max(0.015, cfg.dur || 0.12);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = cfg.type || 'bandpass';
    flt.frequency.setValueAtTime(cfg.f0 || 1200, now);
    if (cfg.f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.f1), now + dur);
    flt.Q.value = cfg.q != null ? cfg.q : 1.1;

    const g = ctx.createGain();
    const atk = Math.min(dur * 0.4, cfg.atk || 0.006);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(cfg.vol || 0.08, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt); flt.connect(g);
    connectWithPan(g, sfxBus, cfg.pan || 0);
    const maxOffset = Math.max(0.01, buf.duration - dur - 0.04);
    src.start(now, Math.random() * maxOffset, dur + 0.025);
  }

  function sfxTone(cfg) {
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime + (cfg.delay || 0);
    const dur = Math.max(0.02, cfg.dur || 0.2);

    const o = ctx.createOscillator();
    o.type = cfg.wave || 'sine';
    o.frequency.setValueAtTime(cfg.f0 || 440, now);
    if (cfg.f1) o.frequency.exponentialRampToValueAtTime(Math.max(24, cfg.f1), now + dur);

    const g = ctx.createGain();
    const atk = Math.min(dur * 0.4, cfg.atk || 0.008);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(cfg.vol || 0.08, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (cfg.lp || cfg.bp) {
      const flt = ctx.createBiquadFilter();
      flt.type = cfg.bp ? 'bandpass' : 'lowpass';
      flt.frequency.setValueAtTime(cfg.bp || cfg.lp, now);
      if (cfg.fltEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(60, cfg.fltEnd), now + dur);
      flt.Q.value = cfg.q != null ? cfg.q : 1.0;
      o.connect(flt); flt.connect(g);
    } else {
      o.connect(g);
    }

    connectWithPan(g, sfxBus, cfg.pan || 0);
    o.start(now);
    o.stop(now + dur + 0.03);
  }

  function resolveDaoStyle(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    if (o.vfx === 'thunder' || o.dao === 'thunder') return 'thunder';
    if (o.dao === 'blood' || o.vfx === 'blood') return 'blood';
    if (o.dao === 'strength' || o.vfx === 'crack') return 'strength';
    if (o.dao === 'ice' || o.vfx === 'ice' || o.vfx === 'jade') return 'ice';
    if (o.dao === 'bone' || o.dao === 'enslavement' || o.dao === 'poison') return 'bone';
    if (o.dao === 'soul' || o.vfx === 'soul') return 'soul';
    if (o.dao === 'rule') return 'rule';
    if (o.dao === 'sword' || o.vfx === 'moon') return 'sword';
    return 'default';
  }

  function playReactionSfx(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const raw = String(o.type || o.name || '').toLowerCase();
    // 1. 焦血断脉 (Scorch / Bleed + Sword/Thunder)
    if (raw.includes('scorch') || raw.includes('焦血')) {
      for (let i = 0; i < 4; i++) {
        sfxNoise({ white: true, delay: i * 0.032, dur: 0.045, f0: 2100 - i * 240, q: 2.2, vol: 0.085, pan: rand(-0.3, 0.3) });
      }
      sfxTone({ wave: 'triangle', f0: 155, f1: 44, lp: 460, dur: 0.36, vol: 0.17 });
      sfxNoise({ dur: 0.34, type: 'lowpass', f0: 1100, f1: 180, q: 2.8, vol: 0.13 });
      sfxTone({ wave: 'sine', delay: 0.06, f0: 660, f1: 220, dur: 0.34, vol: 0.075 });
      return;
    }
    // 2. 寒血碎甲 (Shatter / Freeze+Poison + Blood/Strength)
    if (raw.includes('shatter') || raw.includes('寒血')) {
      sfxTone({ wave: 'triangle', f0: 132, f1: 38, lp: 380, dur: 0.30, vol: 0.19 });
      [1180, 1590, 1980, 2480].forEach((f, idx) => {
        sfxTone({ wave: 'sine', delay: 0.02 + idx * 0.022, f0: f, f1: f * 0.86, dur: 0.24, vol: 0.055 / (idx * 0.35 + 1), pan: rand(-0.45, 0.45) });
      });
      sfxNoise({ white: true, delay: 0.015, dur: 0.22, f0: 1850, f1: 720, q: 1.4, vol: 0.11 });
      return;
    }
    // 3. 荡魂绝斩 (Soul Sever / Curse + Soul/Moon)
    if (raw.includes('soul') || raw.includes('荡魂')) {
      sfxTone({ wave: 'sine', f0: 587.33, f1: 572, dur: 0.72, vol: 0.085, pan: -0.18 });
      sfxTone({ wave: 'sine', f0: 880.0,  f1: 862, dur: 0.62, vol: 0.060, pan: 0.18 });
      sfxNoise({ delay: 0.04, dur: 0.24, f0: 2150, f1: 640, q: 2.2, vol: 0.10 });
      sfxTone({ wave: 'triangle', delay: 0.05, f0: 170, f1: 48, lp: 420, dur: 0.38, vol: 0.15 });
      return;
    }
    // Default reaction chord (e.g. 破招反噬)
    sfxTone({ wave: 'triangle', f0: 520, f1: 180, lp: 1300, dur: 0.26, vol: 0.12 });
    sfxNoise({ white: true, dur: 0.18, f0: 1600, f1: 540, q: 1.3, vol: 0.10 });
  }

  /* ==================== FULL SFX DISPATCHER ==================== */

  function playNow(kind, opts) {
    if (!ctx || !sfxBus || !enabled || ctx.state !== 'running') return;
    const o = opts && typeof opts === 'object' ? opts : {};
    const k = String(kind || '');
    const tMs = nowMs();

    // Throttle high-frequency UI/typewriter triggers
    if (k === 'type_tick') {
      if (!typeTickEnabled) return;
      if (tMs - (lastSfxAt.type_tick || 0) < 48) return;
      lastSfxAt.type_tick = tMs;
    } else if (k === 'hit' || k === 'cast') {
      if (tMs - (lastSfxAt[k] || 0) < 28) return;
      lastSfxAt[k] = tMs;
    }

    try {
      // ----- 1. 基础 UI 与剧场交互 -----
      if (k === 'click') {
        // 温润紫檀木筹轻叩（告别尖锐电子三角波）
        sfxTone({ wave: 'sine', f0: 360, f1: 185, lp: 920, dur: 0.048, atk: 0.003, vol: 0.068 });
        sfxNoise({ white: true, dur: 0.022, f0: 1150, q: 2.4, vol: 0.032 });
      } else if (k === 'page') {
        // 宋版宣纸轻翻（两段柔滑纸摩擦）
        sfxNoise({ dur: 0.13, f0: 1280, f1: 1860, q: 1.05, vol: 0.072, atk: 0.018 });
        sfxNoise({ delay: 0.045, dur: 0.11, f0: 1620, f1: 820, q: 1.2, vol: 0.046 });
      } else if (k === 'seal') {
        // 朱砂玉印沉落宣纸
        sfxTone({ wave: 'sine', f0: 112, f1: 42, dur: 0.22, atk: 0.004, vol: 0.18 });
        sfxTone({ wave: 'triangle', f0: 215, f1: 88, lp: 420, dur: 0.11, atk: 0.003, vol: 0.08 });
        sfxNoise({ delay: 0.012, dur: 0.075, f0: 880, f1: 420, q: 1.4, vol: 0.065 });
      } else if (k === 'cicada') {
        // 春秋蝉空谷金玉泛音（含细腻蝉翼微颤）
        const now = ctx.currentTime;
        [1174.66, 1760.0, 2349.32].forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const am = ctx.createOscillator();
          const amG = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.986, now + 1.35);
          const peak = 0.036 / (idx + 1);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(peak, now + 0.14);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 1.42);
          am.type = 'sine';
          am.frequency.value = 17 + idx * 2;
          amG.gain.value = peak * 0.18;
          am.connect(amG); amG.connect(g.gain);
          osc.connect(g); connectWithPan(g, sfxBus, (idx - 1) * 0.22);
          osc.start(now); am.start(now);
          osc.stop(now + 1.48); am.stop(now + 1.48);
        });
      }

      // ----- 2. 炼蛊与破转 -----
      else if (k === 'refine_ok') {
        // 宋韵古琴 D 羽上行琶音 + 青铜丹鼎清磬
        [NOTE.D4, NOTE.F4, NOTE.A4, NOTE.D5].forEach((f, idx) => {
          setTimeout(() => {
            pluckQin(f, { mode: idx === 3 ? 'fan' : 'san', vol: 0.062, decay: 1.7, dest: sfxBus, noExtraRev: true });
          }, idx * 65);
        });
        sfxTone({ delay: 0.18, wave: 'sine', f0: 880, f1: 876, dur: 1.3, vol: 0.038 });
      } else if (k === 'breakthrough') {
        // 真元海升腾 + 庄严编钟古琴破转大弦
        sfxNoise({ dur: 0.42, type: 'bandpass', f0: 320, f1: 1250, q: 1.2, vol: 0.075, atk: 0.12 });
        [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.A4].forEach((f, idx) => {
          sfxTone({ delay: idx * 0.06, wave: idx < 2 ? 'triangle' : 'sine', f0: f, lp: 1900, dur: 1.65, atk: 0.018, vol: 0.068 - idx * 0.006, pan: (idx - 2) * 0.16 });
        });
        sfxTone({ delay: 0.04, wave: 'sine', f0: 98, f1: 54, dur: 0.65, vol: 0.11 });
      } else if (k === 'refine_fail') {
        // 炉火反噬（去刺耳锯齿，换青铜鼎失谐闷炸 + 泄气灰烟）
        sfxTone({ wave: 'triangle', f0: 148, f1: 42, lp: 420, fltEnd: 110, dur: 0.38, vol: 0.15 });
        sfxTone({ wave: 'sine', f0: 155, f1: 58, dur: 0.34, vol: 0.08 });
        sfxNoise({ dur: 0.28, type: 'lowpass', f0: 920, f1: 220, q: 1.3, vol: 0.13 });
      }

      // ----- 3. 斗法核心与道痕差异音效 -----
      else if (k === 'cast') {
        const style = resolveDaoStyle(o);
        if (style === 'sword') {
          sfxNoise({ dur: 0.14, f0: 1450, f1: 2350, q: 1.8, vol: 0.075 });
          sfxTone({ wave: 'sine', f0: 620, f1: 1180, dur: 0.13, vol: 0.055 });
        } else if (style === 'thunder') {
          sfxNoise({ white: true, dur: 0.08, f0: 2300, f1: 1100, q: 2.0, vol: 0.075 });
          sfxTone({ wave: 'triangle', f0: 420, f1: 960, lp: 1650, dur: 0.11, vol: 0.062 });
        } else if (style === 'blood') {
          sfxNoise({ dur: 0.18, type: 'lowpass', f0: 420, f1: 920, q: 3.0, vol: 0.09 });
          sfxTone({ wave: 'triangle', f0: 190, f1: 310, lp: 620, dur: 0.17, vol: 0.07 });
        } else if (style === 'strength') {
          sfxTone({ wave: 'triangle', f0: 160, f1: 95, lp: 480, dur: 0.14, vol: 0.10 });
          sfxNoise({ dur: 0.11, f0: 540, f1: 260, q: 0.9, vol: 0.07 });
        } else if (style === 'ice') {
          sfxTone({ wave: 'sine', f0: 960, f1: 1480, dur: 0.15, vol: 0.05 });
          sfxNoise({ dur: 0.15, f0: 2100, f1: 1400, q: 1.6, vol: 0.06 });
        } else if (style === 'bone') {
          sfxNoise({ dur: 0.16, f0: 1100, f1: 580, q: 2.2, vol: 0.075 });
          sfxTone({ wave: 'triangle', f0: 510, f1: 320, lp: 1200, dur: 0.14, vol: 0.055 });
        } else if (style === 'soul') {
          sfxTone({ wave: 'sine', f0: 440, f1: 660, dur: 0.24, vol: 0.06 });
          sfxTone({ wave: 'sine', f0: 448, f1: 672, dur: 0.24, vol: 0.045 });
        } else {
          // 默认真元提气上扬
          sfxTone({ wave: 'triangle', f0: 340, f1: 780, lp: 1650, dur: 0.14, vol: 0.07 });
          sfxNoise({ dur: 0.11, f0: 1850, f1: 1100, q: 1.4, vol: 0.062 });
        }
      } else if (k === 'hit') {
        const style = resolveDaoStyle(o);
        const big = o.big ? 1.24 : 1.0;
        if (style === 'sword') {
          // 月刃寒鸣斩切
          sfxTone({ wave: 'triangle', f0: 175, f1: 54, lp: 640, dur: 0.16, vol: 0.11 * big });
          sfxTone({ wave: 'sine', f0: 1280, f1: 860, dur: 0.15, vol: 0.052 * big });
          sfxNoise({ white: true, dur: 0.09, f0: 2050, f1: 980, q: 1.7, vol: 0.075 * big });
        } else if (style === 'strength') {
          // 力道重拳闷击碎岳
          sfxTone({ wave: 'sine', f0: 118, f1: 34, dur: 0.24, atk: 0.003, vol: 0.19 * big });
          sfxTone({ wave: 'triangle', f0: 210, f1: 58, lp: 460, dur: 0.17, vol: 0.12 * big });
          sfxNoise({ dur: 0.11, type: 'lowpass', f0: 680, f1: 180, q: 1.1, vol: 0.10 * big });
        } else if (style === 'thunder') {
          // 雷翼古铜电弧劈啪
          sfxTone({ wave: 'triangle', f0: 150, f1: 46, lp: 580, dur: 0.18, vol: 0.13 * big });
          [0, 0.028, 0.06].forEach((d, i) => {
            sfxNoise({ white: true, delay: d, dur: 0.038, f0: 2350 - i * 320, q: 2.2, vol: 0.08 * big });
          });
        } else if (style === 'blood') {
          // 血爆粘稠重击
          sfxTone({ wave: 'sine', f0: 125, f1: 38, dur: 0.24, vol: 0.16 * big });
          sfxNoise({ dur: 0.19, type: 'lowpass', f0: 840, f1: 150, q: 3.4, vol: 0.13 * big });
        } else if (style === 'bone') {
          // 白骨穿甲脆裂 + 阴风
          sfxTone({ wave: 'triangle', f0: 165, f1: 56, lp: 520, dur: 0.15, vol: 0.11 * big });
          sfxNoise({ white: true, dur: 0.05, f0: 1750, q: 2.6, vol: 0.09 * big });
          sfxNoise({ delay: 0.03, dur: 0.11, f0: 980, f1: 420, q: 1.8, vol: 0.065 * big });
        } else if (style === 'ice') {
          // 冰魄寒刃裂霜
          sfxTone({ wave: 'sine', f0: 1580, f1: 1120, dur: 0.18, vol: 0.055 * big });
          sfxTone({ wave: 'sine', f0: 2120, f1: 1640, dur: 0.14, vol: 0.042 * big });
          sfxTone({ wave: 'triangle', f0: 145, f1: 48, lp: 480, dur: 0.17, vol: 0.11 * big });
        } else if (style === 'soul') {
          // 魂道空震
          sfxTone({ wave: 'sine', f0: 310, f1: 145, dur: 0.28, vol: 0.10 * big });
          sfxTone({ wave: 'sine', f0: 468, f1: 222, dur: 0.26, vol: 0.065 * big });
          sfxNoise({ dur: 0.16, f0: 760, f1: 320, q: 2.0, vol: 0.06 * big });
        } else if (style === 'rule') {
          // 律道玄铁镇压
          sfxTone({ wave: 'triangle', f0: 135, f1: 44, lp: 520, dur: 0.22, vol: 0.14 * big });
          sfxTone({ wave: 'triangle', f0: 840, f1: 790, bp: 1150, q: 3.0, dur: 0.22, vol: 0.065 * big });
        } else {
          // 默认温润厚重气劲命中（去锯齿裸波）
          sfxTone({ wave: 'sine', f0: 142, f1: 44, dur: 0.18, atk: 0.003, vol: 0.14 * big });
          sfxTone({ wave: 'triangle', f0: 240, f1: 72, lp: 620, dur: 0.13, vol: 0.08 * big });
          sfxNoise({ dur: 0.09, f0: 980, f1: 420, q: 1.1, vol: 0.08 * big });
        }
      } else if (k === 'shield') {
        // 青玉护体光膜
        sfxTone({ wave: 'sine', f0: NOTE.D5, f1: NOTE.D5 * 1.006, dur: 0.36, vol: 0.064 });
        sfxTone({ wave: 'sine', f0: NOTE.A5, f1: NOTE.A5 * 0.996, dur: 0.30, vol: 0.036 });
        sfxNoise({ dur: 0.16, f0: 820, f1: 1580, q: 1.6, vol: 0.042, atk: 0.025 });
      } else if (k === 'break') {
        // 破招崩盾（玉石金石碎裂 + 沉重截断，去廉价方波）
        sfxTone({ wave: 'triangle', f0: 195, f1: 52, lp: 680, dur: 0.25, vol: 0.16 });
        [1140, 1520, 1940].forEach((f, idx) => {
          sfxTone({ delay: idx * 0.018, wave: 'sine', f0: f, f1: f * 0.72, dur: 0.18, vol: 0.052 / (idx * 0.4 + 1) });
        });
        sfxNoise({ white: true, dur: 0.19, f0: 1680, f1: 620, q: 1.0, vol: 0.115 });
      } else if (k === 'km') {
        // 杀招电影级三层爆发：蓄气抽风 -> 深渊重鼓铜钟 -> 寒铁气浪
        sfxNoise({ dur: 0.14, f0: 420, f1: 1650, q: 1.4, vol: 0.075, atk: 0.05 });
        sfxTone({ delay: 0.06, wave: 'sine', f0: 118, f1: 36, dur: 0.62, atk: 0.008, vol: 0.20 });
        sfxTone({ delay: 0.06, wave: 'triangle', f0: 220, f1: 73.42, lp: 680, fltEnd: 180, dur: 0.56, vol: 0.13 });
        sfxTone({ delay: 0.08, wave: 'sine', f0: 587.33, f1: 440, dur: 0.48, vol: 0.055 });
        sfxNoise({ delay: 0.07, dur: 0.38, f0: 1380, f1: 380, q: 0.85, vol: 0.125 });
      }

      // ----- 4. 三大元素反应专属爽感音 -----
      else if (k === 'reaction') {
        playReactionSfx(o);
      } else if (k === 'reaction_scorch') {
        playReactionSfx({ type: 'scorch' });
      } else if (k === 'reaction_shatter') {
        playReactionSfx({ type: 'shatter' });
      } else if (k === 'reaction_soul') {
        playReactionSfx({ type: 'soul' });
      }

      // ----- 5. 剧场微演出与扩展 SFX -----
      else if (k === 'whisper') {
        // 内心独白 / 五百年先知暗线微音
        sfxNoise({ dur: 0.45, f0: 760, f1: 420, q: 2.2, vol: 0.036, atk: 0.12 });
        pluckQin(NOTE.A3, { mode: 'fan', vol: 0.044, decay: 2.6, dest: sfxBus });
        setTimeout(() => {
          pluckQin(NOTE.D4, { mode: 'fan', vol: 0.034, decay: 2.8, dest: sfxBus });
        }, 160);
      } else if (k === 'fx_shake') {
        // 剧场震屏地鸣
        sfxTone({ wave: 'sine', f0: 84, f1: 34, dur: 0.46, atk: 0.015, vol: 0.17 });
        sfxNoise({ dur: 0.42, type: 'lowpass', f0: 360, f1: 110, q: 1.3, vol: 0.13 });
        sfxNoise({ white: true, delay: 0.05, dur: 0.22, f0: 1150, f1: 520, q: 1.8, vol: 0.045 });
      } else if (k === 'fx_flash') {
        // 剧场闪白惊变（寒光清鸣 + 气浪，柔化不刺耳）
        sfxNoise({ dur: 0.26, f0: 1950, f1: 680, q: 1.3, vol: 0.095, atk: 0.008 });
        sfxTone({ wave: 'sine', f0: 880, f1: 587.33, dur: 0.38, vol: 0.055 });
        sfxTone({ wave: 'sine', f0: 1318.5, f1: 880, dur: 0.28, vol: 0.035 });
      } else if (k === 'coins') {
        // 元石落袋 / 商市交易（多枚玉石清脆错落碰击）
        const count = o.count ? clamp(o.count, 2, 6) : 4;
        for (let i = 0; i < count; i++) {
          const d = i * rand(0.055, 0.088);
          const f = rand(1480, 2050);
          sfxTone({ delay: d, wave: 'sine', f0: f, f1: f * 1.015, dur: 0.13, atk: 0.002, vol: 0.048, pan: rand(-0.35, 0.35) });
          sfxTone({ delay: d, wave: 'sine', f0: f * 1.52, dur: 0.09, atk: 0.002, vol: 0.024, pan: rand(-0.35, 0.35) });
        }
      } else if (k === 'stone_crack') {
        // 赌石解石 / 古碑龟裂
        sfxNoise({ white: true, dur: 0.055, f0: 1750, f1: 860, q: 2.0, vol: 0.12 });
        sfxTone({ wave: 'triangle', f0: 210, f1: 64, lp: 580, dur: 0.16, vol: 0.12 });
        [0.06, 0.11, 0.17].forEach((d) => {
          sfxNoise({ white: true, delay: d, dur: 0.04, f0: rand(1200, 1950), q: 2.6, vol: 0.045, pan: rand(-0.3, 0.3) });
        });
      } else if (k === 'alert') {
        // 执法合围 / 响箭铁哨警告
        [0, 0.19].forEach((d, idx) => {
          sfxTone({ delay: d, wave: 'triangle', f0: idx === 0 ? 520 : 620, f1: idx === 0 ? 495 : 590, lp: 1550, dur: 0.15, vol: 0.085 });
        });
        sfxNoise({ delay: 0.04, dur: 0.42, f0: 1320, f1: 1780, q: 6.5, vol: 0.065, atk: 0.05 });
      } else if (k === 'ice_crack') {
        // 白凝冰冰魄寒气（多层冰晶脆裂 + 寒风）
        [1340, 1780, 2190, 1620].forEach((f, idx) => {
          sfxTone({ delay: idx * 0.032, wave: 'sine', f0: f, f1: f * 0.92, dur: 0.26, atk: 0.003, vol: 0.044, pan: rand(-0.45, 0.45) });
        });
        sfxNoise({ dur: 0.34, f0: 2050, f1: 920, q: 1.5, vol: 0.075, atk: 0.02 });
      } else if (k === 'blood_pulse') {
        // 血颅共鸣 / 血祭搏动
        [0, 0.30].forEach((d, idx) => {
          sfxTone({ delay: d, wave: 'sine', f0: idx === 0 ? 78 : 64, f1: 34, dur: 0.36, atk: 0.02, vol: idx === 0 ? 0.18 : 0.12 });
        });
        sfxNoise({ dur: 0.48, type: 'lowpass', f0: 540, f1: 140, q: 3.2, vol: 0.095, atk: 0.06 });
        sfxTone({ delay: 0.08, wave: 'sine', f0: NOTE.Eb3, f1: NOTE.D3, dur: 0.65, vol: 0.042 });
      } else if (k === 'unsheathe') {
        // 剑拔弩张 / 寒刃出鞘
        sfxNoise({ dur: 0.24, f0: 1150, f1: 2350, q: 4.0, vol: 0.082, atk: 0.02 });
        sfxTone({ wave: 'sine', f0: 920, f1: 1580, dur: 0.26, vol: 0.042 });
      } else if (k === 'type_tick') {
        // 宣纸落笔微声（极轻、护耳）
        sfxNoise({ white: true, dur: 0.018, f0: rand(1250, 1680), q: 2.8, vol: 0.018, atk: 0.003 });
      }
    } catch (_) {}
  }

  /* ==================== PUBLIC API ==================== */

  function setMood(mood, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    if (o.loc && LOC_PROFILES[o.loc]) context.loc = o.loc;
    if (o.enemyId != null) context.enemyId = String(o.enemyId || '');
    if (o.wanted !== undefined) applyWantedField(o.wanted);

    const parsed = parseMoodInput(mood, o);
    if (parsed.base === 'map' && parsed.sub) context.loc = parsed.sub;
    if (parsed.base === 'combat' && parsed.sub) context.combatTier = clamp(Number(parsed.sub), 1, 4);

    const sameLayer =
      parsed.base === activeBaseMood &&
      parsed.sub === activeSubKey;

    currentMood = parsed.canonical;
    activeBaseMood = parsed.base;
    activeSubKey = parsed.sub;

    if (sameLayer && moodLayerGroup) {
      syncWantedOverlay();
      return;
    }

    if (activeBaseMood === 'silent') {
      pendingMoodStart = false;
      stopMoodLayers(0.45);
      return;
    }

    if (!enabled) {
      pendingMoodStart = true;
      return;
    }

    pendingMoodStart = true;
    if (ensureContextRunning()) {
      pendingMoodStart = false;
      startActiveMood();
    }
  }

  function applyWantedField(val) {
    if (val && typeof val === 'object') {
      context.wantedClan = Boolean(val.clan);
      context.wantedTie = Boolean(val.tie);
      context.wanted = context.wantedClan || context.wantedTie;
    } else {
      context.wanted = Boolean(val);
      if (!context.wanted) {
        context.wantedClan = false;
        context.wantedTie = false;
      }
    }
  }

  function setContext(patch) {
    if (!patch || typeof patch !== 'object') return getContext();
    let needMapRestart = false;
    let needCombatRestart = false;

    if (typeof patch.loc === 'string' && LOC_PROFILES[patch.loc]) {
      if (context.loc !== patch.loc) {
        context.loc = patch.loc;
        if (activeBaseMood === 'map') {
          activeSubKey = patch.loc;
          needMapRestart = true;
        }
      }
    }

    if (patch.wanted !== undefined) {
      applyWantedField(patch.wanted);
    }
    if (patch.wantedClan !== undefined) {
      context.wantedClan = Boolean(patch.wantedClan);
      context.wanted = context.wantedClan || context.wantedTie;
    }
    if (patch.wantedTie !== undefined) {
      context.wantedTie = Boolean(patch.wantedTie);
      context.wanted = context.wantedClan || context.wantedTie;
    }

    if (patch.bloodFrost !== undefined) {
      context.bloodFrost = Boolean(patch.bloodFrost);
    }

    if (patch.enemyId !== undefined) {
      context.enemyId = String(patch.enemyId || '');
      if (ENEMY_TIER_MAP[context.enemyId]) {
        const mappedTier = ENEMY_TIER_MAP[context.enemyId];
        if (context.combatTier !== mappedTier) {
          context.combatTier = mappedTier;
          if (activeBaseMood === 'combat') {
            activeSubKey = String(mappedTier);
            needCombatRestart = true;
          }
        }
      }
    }

    if (patch.combatTier !== undefined) {
      const t = clamp(Math.round(patch.combatTier), 1, 4);
      if (context.combatTier !== t) {
        context.combatTier = t;
        if (activeBaseMood === 'combat') {
          activeSubKey = String(t);
          needCombatRestart = true;
        }
      }
    }

    if (enabled && ctx && ctx.state === 'running') {
      if (needMapRestart || needCombatRestart) {
        startActiveMood();
      } else {
        syncWantedOverlay();
      }
    }
    return getContext();
  }

  function getContext() {
    return {
      loc: context.loc,
      wanted: isWantedActive(),
      wantedClan: context.wantedClan,
      wantedTie: context.wantedTie,
      combatTier: context.combatTier,
      enemyId: context.enemyId,
      bloodFrost: context.bloodFrost,
    };
  }

  function setEnabled(flag) {
    const next = Boolean(flag);
    enabled = next;
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(enabled ? volumes.master : 0.0, now + 0.16);
    }
    if (!enabled) {
      pendingSfxQueue.length = 0;
      stopMoodLayers(0.25);
    } else if (currentMood !== 'silent') {
      pendingMoodStart = true;
      if (ensureContextRunning()) {
        pendingMoodStart = false;
        startActiveMood();
      }
    }
  }

  function setVolumes(patch) {
    if (!patch || typeof patch !== 'object') return getVolumes();
    if (patch.master != null) volumes.master = clamp(patch.master, 0, 1);
    if (patch.amb != null) volumes.amb = clamp(patch.amb, 0, 1);
    if (patch.sfx != null) volumes.sfx = clamp(patch.sfx, 0, 1);
    if (patch.typeTick != null) typeTickEnabled = Boolean(patch.typeTick);

    if (ctx) {
      const now = ctx.currentTime;
      if (masterGain && enabled) {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(volumes.master, now + 0.12);
      }
      if (ambBus) {
        ambBus.gain.cancelScheduledValues(now);
        ambBus.gain.setValueAtTime(ambBus.gain.value, now);
        ambBus.gain.linearRampToValueAtTime(volumes.amb, now + 0.12);
      }
      if (sfxBus) {
        sfxBus.gain.cancelScheduledValues(now);
        sfxBus.gain.setValueAtTime(sfxBus.gain.value, now);
        sfxBus.gain.linearRampToValueAtTime(volumes.sfx, now + 0.08);
      }
    }
    return getVolumes();
  }

  function getVolumes() {
    return {
      master: volumes.master,
      amb: volumes.amb,
      sfx: volumes.sfx,
      enabled,
      typeTick: typeTickEnabled,
    };
  }

  function setTypeTickEnabled(flag) {
    typeTickEnabled = Boolean(flag);
  }

  function play(kind, opts) {
    if (!enabled || !kind) return;
    if (!unlocked) return;
    if (ensureContextRunning()) {
      playNow(kind, opts);
      return;
    }
    // If context is currently resuming asynchronously, queue short-TTL SFX for immediate continuation
    if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      if (pendingSfxQueue.length >= 6) pendingSfxQueue.shift();
      pendingSfxQueue.push({ kind, opts, ts: nowMs() });
    }
  }

  function stopAll() {
    pendingMoodStart = false;
    pendingSfxQueue.length = 0;
    stopMoodLayers(0.22);
  }

  function getMood() {
    return currentMood;
  }

  function isEnabled() {
    return enabled;
  }

  function isUnlocked() {
    return Boolean(unlocked && ctx && ctx.state === 'running');
  }

  function unlock() {
    handleUserGesture();
    return isUnlocked();
  }

  return {
    // 100% Backward-Compatible Core
    play,
    setMood,
    setEnabled,
    // Phase 2 & 3 Dynamic Audio Engine API
    setContext,
    getContext,
    setVolumes,
    getVolumes,
    setTypeTickEnabled,
    getMood,
    isEnabled,
    isUnlocked,
    stopAll,
    unlock,
  };
})();
