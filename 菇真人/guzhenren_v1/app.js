(() => {
  'use strict';

  const D = window.GzrData;
  const S = window.GzrStory;
  const C = window.GzrCombat;
  const W = window.GzrWorld;
  const SAVE_KEY = 'gzr_v1_slot_auto';
  const LEGACY_KEYS = ['gzr_v1_qingmao_save_v2', 'gzr_v1_qingmao_save_v1'];
  const META_KEY = 'gzr_v1_meta_v1';
  const SLOT_DEFS = [
    { id: 'auto', key: 'gzr_v1_slot_auto', label: '自动密录卷', isAuto: true },
    { id: 'slot1', key: 'gzr_v1_slot_1', label: '手录卷 · 壹', isAuto: false },
    { id: 'slot2', key: 'gzr_v1_slot_2', label: '手录卷 · 贰', isAuto: false },
    { id: 'slot3', key: 'gzr_v1_slot_3', label: '手录卷 · 叁', isAuto: false },
  ];
  const $ = (id) => document.getElementById(id);

  let G = null;
  let selectedNodeId = 'guyue';
  let inspectedGame = null;
  let deskNote = null;
  let notePinned = false;
  let selectedDifficulty = 'normal';
  let wsTab = 'aperture';
  let wsRefineView = 'mortal';
  let wsRefineUseIncense = true;
  let wsSeaRaf = null;
  let codexTab = 'chars';
  let titleFxRaf = null;
  let wipeArmed = false;
  let hasUnsavedProgress = false;
  let unreadChronicleCount = 0;
  let unreadChronicleWarn = false;
  let lastChronicleFreshCount = 0;
  let hudSnapshotBeforeTheater = null;
  let hudGlintTimers = {};
  let thAudioMoodBefore = null;
  let lastTypeTickMs = 0;

  const TH_TEXT_COLORS = { ivory: '#fcfaf4', paper: '#efe2c8', mist: '#e4eff2' };

  function mapLegacyGuId(id) {
    if (!id) return id;
    if (D.LEGACY_GU_MAP && D.LEGACY_GU_MAP[id]) return D.LEGACY_GU_MAP[id];
    if (id === 'hope') return 'cicada_dormant';
    return id;
  }

  function mapLegacyEnemyId(id) {
    if (!id) return id;
    if (D.LEGACY_ENEMY_MAP && D.LEGACY_ENEMY_MAP[id]) return D.LEGACY_ENEMY_MAP[id];
    return id;
  }

  function sanitizeDisplayText(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2600-\u27BF\u{1F300}-\u{1FAFF}\uFE0F]/gu, '')
      .replace(/^[✦★📜💥⚠☠\s]+/u, '')
      .replace(/\s*☠\s*/g, '')
      .trim();
  }

  // Cross-run Meta & Settings (Collection + Ending Gallery + Preferences)
  function loadMeta() {
    const def = {
      guSeen: ['cicada_dormant'],
      endingsSeen: [],
      whatIfSeen: [],
      seenRenzuIntro: false,
      readConcepts: [],
      settings: {
        typeSpeed: 'fast',
        cbSpeed: 1,
        sfx: 'on',
        ambVol: 0.88,
        sfxVol: 0.78,
        typeTick: 'on',
        thAmbMute: 'off',
        thFontScale: '1',
        thTextColor: 'ivory',
        thVeilScale: '1',
        transPace: 'normal',
      },
    };
    try {
      const raw = JSON.parse(localStorage.getItem(META_KEY) || 'null');
      if (!raw) return def;
      const seen = Array.isArray(raw.guSeen)
        ? [...new Set(raw.guSeen.map(mapLegacyGuId).filter((id) => D.GU_DB[id]))]
        : def.guSeen;
      return {
        guSeen: seen.length ? seen : def.guSeen,
        endingsSeen: Array.isArray(raw.endingsSeen) ? [...new Set(raw.endingsSeen)] : [],
        whatIfSeen: Array.isArray(raw.whatIfSeen) ? [...new Set(raw.whatIfSeen)] : [],
        seenRenzuIntro: Boolean(raw.seenRenzuIntro),
        readConcepts: Array.isArray(raw.readConcepts) ? raw.readConcepts : [],
        settings: { ...def.settings, ...(raw.settings || {}) },
      };
    } catch (_) { return def; }
  }
  let META = loadMeta();
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (_) {} }
  function recordGuSeen(gid) {
    const mid = mapLegacyGuId(gid);
    if (!mid || !D.GU_DB[mid]) return;
    if (!META.guSeen.includes(mid)) { META.guSeen.push(mid); saveMeta(); }
  }
  function recordEndingSeen(kind) {
    if (!kind) return;
    if (!META.endingsSeen.includes(kind)) { META.endingsSeen.push(kind); saveMeta(); }
  }
  function recordWhatIfSeen(id) {
    if (!id) return;
    if (!Array.isArray(META.whatIfSeen)) META.whatIfSeen = [];
    if (!META.whatIfSeen.includes(id)) { META.whatIfSeen.push(id); saveMeta(); }
    if (G) {
      if (!Array.isArray(G.whatIfSeen)) G.whatIfSeen = [];
      if (!G.whatIfSeen.includes(id)) G.whatIfSeen.push(id);
    }
  }
  function recordMetChar(charKey) {
    if (!G || !charKey) return;
    if (!G.metChars) G.metChars = {};
    G.metChars[charKey] = true;
  }

  const A = window.GzrAudio;
  const AUDIO_CUE_ALIAS = {
    cicada_hum: 'cicada',
    gain_gu: 'refine_ok',
    unlock: 'breakthrough',
    fate_draw: 'seal',
    fate_break: 'break',
    warning: 'alert',
    eat_food: 'refine_ok',
    day_pass: 'page',
    pursuit_horn: 'alert',
    blood_surge: 'blood_pulse',
    map_move: 'click',
    ending_eternal: 'breakthrough',
    ending_demonic: 'blood_pulse',
    ending_righteous: 'seal',
    ending_shatter: 'break',
    fx_slap: 'stone_crack',
    fx_choke_pulse: 'blood_pulse',
    fx_slash: 'cast',
    fx_heavy_hit: 'hit',
    night_bell: 'whisper',
    ink_wipe: 'page',
  };
  const AUDIO_MOOD_ALIAS = {
    world: 'map',
    wolf_tide: 'rain',
    frost_finale: 'cavern',
  };
  function playAudio(kind, opts) {
    if (!A || !A.play || !kind) return;
    const hasNative = Boolean(typeof A.hasCue === 'function' && A.hasCue(kind));
    const mapped = hasNative ? kind : (AUDIO_CUE_ALIAS[kind] || kind);
    A.play(mapped, opts);
  }
  function setAudioMood(mood, opts) {
    if (!A || !A.setMood) return;
    const mapped = AUDIO_MOOD_ALIAS[mood] || mood;
    A.setMood(mapped, opts);
  }
  function syncAudioContext() {
    if (!A || !A.setContext || !G) return;
    const isWanted = Boolean(G.wanted && (G.wanted.clan || G.wanted.tie));
    const bloodFrost = Boolean((G.mainStep || 0) >= 13 || (G.unlockedFog && G.unlockedFog.bloodspring));
    A.setContext({ loc: G.loc, wanted: isWanted, bloodFrost });
  }

  function applySettings() {
    const on = META.settings.sfx !== 'off';
    const ambBase = Number.isFinite(Number(META.settings.ambVol)) ? Number(META.settings.ambVol) : 0.88;
    const sfxBase = Number.isFinite(Number(META.settings.sfxVol)) ? Number(META.settings.sfxVol) : 0.78;
    const thSilenceAmb = Boolean(TH && TH.open && META.settings.thAmbMute === 'on');
    if (A && A.setEnabled) A.setEnabled(on);
    if (A && A.setVolumes) {
      A.setVolumes({
        amb: thSilenceAmb ? 0 : ambBase,
        sfx: sfxBase,
        typeTick: META.settings.typeTick !== 'off',
      });
    }
    if (C && C.setPrefs) C.setPrefs({ sfx: on, defaultSpeed: Number(META.settings.cbSpeed) || 1 });
    const root = document.documentElement.style;
    root.setProperty('--th-font-scale', String(META.settings.thFontScale || '1'));
    root.setProperty('--th-text-color', TH_TEXT_COLORS[META.settings.thTextColor] || TH_TEXT_COLORS.ivory);
    root.setProperty('--th-veil-scale', String(META.settings.thVeilScale || '1'));
  }

  function pulseKeyFeedback(el, denied = false) {
    if (!el || !el.classList) return;
    const cls = denied ? 'ux-key-deny' : 'ux-key-pulse';
    el.classList.remove('ux-key-pulse', 'ux-key-deny');
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), denied ? 180 : 200);
  }

  function bindScrollFade(scrollEl, hostEl) {
    if (!scrollEl || scrollEl.dataset.fadeBound === '1') return;
    scrollEl.dataset.fadeBound = '1';
    const targetHost = hostEl || scrollEl;
    const sync = () => {
      const canUp = scrollEl.scrollTop > 6;
      const canDown = scrollEl.scrollHeight - scrollEl.clientHeight - scrollEl.scrollTop > 8;
      scrollEl.classList.toggle('can-scroll-up', canUp);
      scrollEl.classList.toggle('can-scroll-down', canDown);
      if (targetHost !== scrollEl) {
        targetHost.classList.toggle('can-scroll-up', canUp);
        targetHost.classList.toggle('can-scroll-down', canDown);
      }
    };
    scrollEl.addEventListener('scroll', sync, { passive: true });
    scrollEl.addEventListener('toggle', () => requestAnimationFrame(sync), true);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => requestAnimationFrame(sync));
      ro.observe(scrollEl);
    }
    scrollEl._syncScrollFade = sync;
    requestAnimationFrame(sync);
  }

  function captureHudSnapshot() {
    if (!G) return null;
    return {
      rank: G.rank,
      apt: G.apt,
      stones: G.stones,
      hp: G.hp,
      day: G.day,
      wall: G.wall,
      infamy: G.infamy,
      merit: G.merit,
    };
  }

  function flashHudGlint(elId) {
    const raw = $(elId);
    const el = raw?.closest?.('details.hud-reading') || raw;
    if (!el) return;
    el.classList.remove('is-hud-changed');
    void el.offsetWidth;
    el.classList.add('is-hud-changed');
    if (hudGlintTimers[elId]) clearTimeout(hudGlintTimers[elId]);
    hudGlintTimers[elId] = setTimeout(() => el.classList.remove('is-hud-changed'), 920);
  }

  function applyHudDiffGlint(prev) {
    if (!prev || !G) return;
    if (prev.day !== G.day) flashHudGlint('hud-day');
    if (prev.hp !== G.hp) flashHudGlint('hud-hp');
    if (prev.stones !== G.stones) flashHudGlint('hud-stones');
    if (prev.infamy !== G.infamy || prev.merit !== G.merit) flashHudGlint('hud-rep');
    if (prev.rank !== G.rank || prev.apt !== G.apt || prev.wall !== G.wall) flashHudGlint('btn-open-workshop');
  }

  // Story Theater Runtime State
  const TH = {
    open: false,
    scene: null,
    beatIdx: 0,
    phase: 'beat', // 'beat' | 'ritual' | 'micro_choice' | 'micro_reply' | 'final_choice' | 'after_beat' | 'verdict'
    fullText: '',
    shownLen: 0,
    typeTimer: null,
    typeTarget: null,
    typeContainer: null,
    typeNodes: [],
    typeHeadNode: null,
    afterType: null,
    onClose: null,
    pendingCombat: null,
    pendingWhatIf: null,
    replyQueue: [],
    afterQueue: [],
    selectedChoice: null,
    selectedDelta: '',
    backlog: [],
    flowBeats: [],
    activeBeat: null,
    currentBg: '',
    lastRenderedBg: '',
    lastRenderedLens: '',
    ritualCleanup: null,
    ritualPreGranted: new Set(),
    timeCardActive: false,
    timeCardState: null,
    prevLoc: null,
  };
  applySettings();

  /* ==================== HELPERS & MULTI-SLOT SAVE ==================== */
  function toast(msg) {
    const stack = $('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = sanitizeDisplayText(msg);
    while (stack.childElementCount >= 3) stack.firstElementChild.remove();
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function syncChronicleBadge() {
    const btn = $('btn-open-chronicle');
    if (!btn) return;
    const drawer = $('chronicle-drawer');
    const isOpen = drawer && drawer.open;
    if (isOpen) {
      unreadChronicleCount = 0;
      unreadChronicleWarn = false;
    }
    btn.classList.toggle('has-unread', unreadChronicleCount > 0);
    btn.classList.toggle('is-warn', unreadChronicleCount > 0 && unreadChronicleWarn);
  }

  function addLog(msg, tone = '') {
    if (!G) return;
    const clean = sanitizeDisplayText(msg);
    if (!clean) return;
    G.logs.unshift({ day: G.day, msg: clean, tone });
    const drawer = $('chronicle-drawer');
    if (!drawer || !drawer.open) {
      unreadChronicleCount += 1;
      if (tone === 'warn') unreadChronicleWarn = true;
    }
    hasUnsavedProgress = true;
    syncChronicleBadge();
    renderLogs();
  }

  function migrateSave(raw) {
    if (!raw) return null;
    raw.logs = Array.isArray(raw.logs)
      ? raw.logs
        .filter((entry) => entry && typeof entry.msg === 'string')
        .map((entry) => ({ ...entry, msg: sanitizeDisplayText(entry.msg) }))
      : [];
    if (!raw.difficulty) raw.difficulty = 'normal';
    if (!raw.savedAt) raw.savedAt = Date.now();
    if (!raw.flags) raw.flags = {};
    if (!raw.defeated) raw.defeated = {};
    raw.gauntletBest = normalizeGauntletBest(raw.gauntletBest);
    if (!raw.sparRecords || typeof raw.sparRecords !== 'object' || Array.isArray(raw.sparRecords)) raw.sparRecords = {};
    if (!raw.encounteredEnemies || typeof raw.encounteredEnemies !== 'object') raw.encounteredEnemies = {};
    if (!raw.killed) raw.killed = {};
    if (!raw.items) raw.items = {};
    if (!raw.unlockedFog) raw.unlockedFog = { stele: false, bloodspring: false };
    if (!raw.bloodClues) raw.bloodClues = { flower: Boolean(raw.flags.got_flower_vault), record: false, key: false };
    if (typeof raw.guFeedBonus !== 'number') raw.guFeedBonus = 0;
    if (typeof raw.guHungry !== 'boolean') raw.guHungry = false;
    if (typeof raw.hungerDays !== 'number') raw.hungerDays = raw.guHungry ? 1 : 0;
    if (!raw.foodBuffer || typeof raw.foodBuffer !== 'object') raw.foodBuffer = {};
    if (!raw.foodStock || typeof raw.foodStock !== 'object') raw.foodStock = { ...raw.foodBuffer };
    if (!raw.guInjured || typeof raw.guInjured !== 'object') raw.guInjured = {};
    if (!raw.refineHeat || typeof raw.refineHeat !== 'object') raw.refineHeat = {};
    if (typeof raw.preferredSynergy === 'undefined') raw.preferredSynergy = null;
    if (!raw.claimedMicroRewards || typeof raw.claimedMicroRewards !== 'object') raw.claimedMicroRewards = {};
    if (!raw.claimedSceneRewards || typeof raw.claimedSceneRewards !== 'object') raw.claimedSceneRewards = {};
    if (!raw.resolvedEnemies || typeof raw.resolvedEnemies !== 'object') raw.resolvedEnemies = {};
    if (typeof raw.gambleTotal !== 'number') raw.gambleTotal = 0;
    if (typeof raw.gambleWins !== 'number') raw.gambleWins = 0;
    if (typeof raw.lastGambleDay !== 'number') raw.lastGambleDay = 0;
    if (typeof raw.gambleLuckyDay !== 'number') raw.gambleLuckyDay = 0;
    if (typeof raw.gambleLuckyIdx !== 'number') raw.gambleLuckyIdx = 0;
    if (typeof raw.lastBaiScoutDay !== 'number') raw.lastBaiScoutDay = -99;
    if (typeof raw.baiScoutCount !== 'number') raw.baiScoutCount = 0;
    if (!raw.steleMedCountByRank || typeof raw.steleMedCountByRank !== 'object') raw.steleMedCountByRank = {};
    if (typeof raw.lastCheckpointDay !== 'number') raw.lastCheckpointDay = 0;
    if (typeof raw.wolfPackWins !== 'number') raw.wolfPackWins = 0;
    if (typeof raw.autoFeed !== 'boolean') raw.autoFeed = true;
    if (!raw.metChars || typeof raw.metChars !== 'object') raw.metChars = { fangyuan: true };
    if (!Array.isArray(raw.whatIfSeen)) raw.whatIfSeen = [];
    if (typeof raw.checkpoint === 'undefined') raw.checkpoint = null;
    if (typeof raw.pendingPursuitReward === 'undefined') raw.pendingPursuitReward = null;
    const pendingEnemy = D.ENEMIES[raw.pendingStoryCombatEffect?.enemyId];
    if (raw.activeEncounter === undefined && pendingEnemy && raw.checkpoint?.label === `战前 · ${pendingEnemy.name}`) {
      raw.activeEncounter = pendingEnemy.id;
    }
    raw.activeEncounter = D.ENEMIES[raw.activeEncounter]?.id || null;
    if (!raw.activeEncounter) raw.worldEncounter = null;
    if (raw.pendingStoryCombatEffect?.enemyId !== raw.activeEncounter) raw.pendingStoryCombatEffect = null;
    if (raw.flags.mochen_crippled && !raw.flags.mobei_crippled) {
      raw.flags.mobei_crippled = true;
    }
    if (!raw.wanted) raw.wanted = { clan: false, tie: false };
    if (typeof raw.publicPraise !== 'number') raw.publicPraise = 0;
    if (!raw.unlocks) {
      raw.unlocks = {
        aperture: Boolean(raw.flags.did_awakening || raw.flags.got_flower_vault),
        clanMarket: Boolean(raw.flags.did_awakening || raw.flags.got_flower_vault || raw.flags.caravan_resolved),
        fates: Boolean(raw.flags.got_flower_vault),
        workshopFull: Boolean(raw.flags.caravan_resolved),
      };
    } else {
      if (raw.flags.caravan_resolved && !raw.unlocks.workshopFull) raw.unlocks.workshopFull = true;
      raw.unlocks.clanMarket = Boolean(raw.unlocks.clanMarket || raw.unlocks.aperture || raw.unlocks.workshopFull);
    }
    if (!raw.guMastery || typeof raw.guMastery !== 'object') raw.guMastery = {};
    if (typeof raw.lastCombatRecap === 'undefined') raw.lastCombatRecap = null;
    if (Array.isArray(raw.guBag)) {
      raw.guBag = [...new Set(raw.guBag.map(mapLegacyGuId).filter((id) => D.GU_DB[id]))];
      if (raw.originId === 'reborn_c' && !raw.guBag.includes('cicada_dormant')) raw.guBag.unshift('cicada_dormant');
    } else {
      raw.guBag = ['cicada_dormant'];
    }
    if (Array.isArray(raw.equippedGu)) {
      raw.equippedGu = [...new Set(raw.equippedGu.map(mapLegacyGuId).filter((id) => D.GU_DB[id] && !D.GU_DB[id].dormant))];
      if (raw.equippedGu.length === 0 && raw.guBag.includes('moonlight')) raw.equippedGu = ['moonlight'];
    } else {
      raw.equippedGu = raw.guBag.includes('moonlight') ? ['moonlight'] : [];
    }
    // Migrate legacy defeated / killed enemy keys
    Object.keys(raw.defeated).forEach((eid) => {
      const nid = mapLegacyEnemyId(eid);
      if (nid !== eid && raw.defeated[eid]) raw.defeated[nid] = true;
    });
    Object.keys(raw.killed).forEach((eid) => {
      const nid = mapLegacyEnemyId(eid);
      if (nid !== eid && raw.killed[eid]) raw.killed[nid] = true;
    });
    // Strip retired market/blood record items if any stale key existed
    delete raw.items.guts_gu;
    if (raw.flags.got_heavenly_lotus || raw.guBag.includes('heavenly_lotus')) {
      raw.flags.has_heavenly_lotus = true;
    }
    if (raw.flags.opened_vault_layer2 && !raw.flags.got_flower_vault) {
      raw.flags.got_flower_vault = true;
    }
    if (typeof raw.maxRankReached !== 'number') {
      raw.maxRankReached = Math.max(1, Number(raw.rank) || 1);
    }
    if (typeof raw.flags.liquor_wall_unlocked !== 'boolean') {
      raw.flags.liquor_wall_unlocked = Boolean(
        raw.guBag.includes('liquor') || raw.guBag.includes('four_liquor') || (raw.wall || 0) > 72
      );
    }
    {
      const rkDef = D.RANKS[raw.rank] || D.RANKS[1];
      const st = D.resolveWallStage ? D.resolveWallStage(raw.wall || 0) : { code: 'early', hpM: 1 };
      const stageMaxHp = Math.round(rkDef.maxHp * (st.hpM || 1)) + (raw.bonusHp || 0);
      if (!Number.isFinite(raw.maxHp) || raw.maxHp < stageMaxHp) {
        raw.maxHp = stageMaxHp;
      }
      if (!raw._lastWallStageCode) raw._lastWallStageCode = st.code;
    }
    if (!Number.isFinite(raw.hp) || raw.hp <= 0) {
      raw.hp = Math.max(20, Math.round(raw.maxHp * 0.25));
    }
    if (raw.flags.did_awakening && !raw.flags.refined_moonlight && raw.guBag.includes('moonlight')) {
      raw.flags.refined_moonlight = true;
    }
    // Map legacy 10-step (v1) & 14-step (v2) saves smoothly onto 15-step canon arc (v3)
    const maxStep = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS.length - 1 : 14;
    if (typeof raw.mainStep !== 'number') {
      if (raw.flags.ascended_class_a || raw.flags.spared_clan_blood) raw.mainStep = Math.min(14, maxStep);
      else if (raw.unlockedFog.bloodspring) raw.mainStep = Math.min(13, maxStep);
      else if (raw.flags.tie_resolved) raw.mainStep = Math.min(12, maxStep);
      else if (raw.flags.wolf_started) raw.mainStep = Math.min(11, maxStep);
      else if (raw.flags.got_flower_vault) raw.mainStep = Math.min(8, maxStep);
      else if (raw.flags.did_family_inheritance) raw.mainStep = Math.min(6, maxStep);
      else if (raw.flags.caravan_resolved) raw.mainStep = Math.min(5, maxStep);
      else if (raw.flags.did_awakening && raw.flags.refined_moonlight) raw.mainStep = Math.min(2, maxStep);
      else if (raw.flags.did_awakening) raw.mainStep = 1;
      else raw.mainStep = 0;
    } else if (!raw.saveVersion && maxStep >= 14) {
      const oldV1ToV3 = [0, 2, 3, 5, 6, 8, 9, 11, 13, 14];
      if (raw.mainStep >= 0 && raw.mainStep < oldV1ToV3.length) {
        raw.mainStep = oldV1ToV3[raw.mainStep];
      }
    } else if (raw.saveVersion === 2 && maxStep >= 14) {
      if (raw.mainStep >= 1) {
        raw.mainStep = Math.min(maxStep, raw.mainStep + 1);
      } else if (raw.flags.did_awakening && !raw.flags.refined_moonlight) {
        raw.mainStep = 1;
      }
    }
    raw.mainStep = Math.max(0, Math.min(raw.mainStep, maxStep));
    const curStepDef = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS[raw.mainStep] : null;
    if (curStepDef && Array.isArray(curStepDef.unlockNodes)) {
      if (curStepDef.unlockNodes.includes('stele')) raw.unlockedFog.stele = true;
      if (curStepDef.unlockNodes.includes('bloodspring')) raw.unlockedFog.bloodspring = true;
    }
    raw.saveVersion = 3;
    return raw;
  }

  function readSlot(slotDef) {
    try {
      let str = localStorage.getItem(slotDef.key);
      if (!str && slotDef.isAuto) {
        for (const lk of LEGACY_KEYS) {
          const leg = localStorage.getItem(lk);
          if (leg) { str = leg; break; }
        }
      }
      return str ? migrateSave(JSON.parse(str)) : null;
    } catch (_) { return null; }
  }

  function writeSlot(slotDef, silent = false) {
    if (!G) return;
    // Never persist a dead 0-HP corpse into auto-save (prevents 0/320 zombie reload on map)
    if (slotDef.isAuto && (!Number.isFinite(G.hp) || G.hp <= 0)) return;
    G.savedAt = Date.now();
    try {
      localStorage.setItem(slotDef.key, JSON.stringify(G));
      if (slotDef.isAuto) hasUnsavedProgress = false;
      if (!silent) toast(`已铭刻至【${slotDef.label}】`);
    } catch (_) {}
  }

  function deleteSlot(slotDef) {
    try {
      localStorage.removeItem(slotDef.key);
      if (slotDef.isAuto) LEGACY_KEYS.forEach((lk) => localStorage.removeItem(lk));
    } catch (_) {}
  }

  function saveGame(silent = true) {
    writeSlot(SLOT_DEFS[0], silent);
  }

  function saveCheckpoint(label = '') {
    if (!G) return;
    const clone = JSON.parse(JSON.stringify({ ...G, checkpoint: null }));
    G.checkpoint = { label, savedAt: Date.now(), state: clone };
  }

  function rollbackCheckpoint(opts = {}) {
    const autoCombat = opts.autoCombat !== false;
    const openTab = opts.openTab || null;
    let rawState = (G && G.checkpoint && G.checkpoint.state) ? G.checkpoint.state : null;
    let label = (G && G.checkpoint && G.checkpoint.label) || '';
    if (!rawState) {
      const liveAuto = readSlot(SLOT_DEFS[0]);
      if (liveAuto && liveAuto.hp > 0) {
        rawState = liveAuto;
        label = '战前密录';
      }
    }
    if (!rawState) {
      toast('春秋蝉息微弱，未找到可回溯的前序节点。');
      return false;
    }
    const snapshot = JSON.parse(JSON.stringify(rawState));
    // Older checkpoints stored the opponent only in their label and deferred story choice.
    if (!snapshot.activeEncounter && label.startsWith('战前 · ')) {
      const opponent = Object.values(D.ENEMIES).find(enemy => label === `战前 · ${enemy.name}`);
      snapshot.activeEncounter = opponent?.id;
    }
    const restored = migrateSave(snapshot);
    const keepWhatIf = [...new Set([...((G && G.whatIfSeen) || []), ...(META.whatIfSeen || [])])];
    restored.whatIfSeen = keepWhatIf;
    restored.endingSeen = false;
    if (!restored.hp || restored.hp <= 0) restored.hp = Math.max(40, Math.round((restored.maxHp || 320) * 0.5));
    G = restored;
    selectedNodeId = G.loc || 'guyue';
    resetEndRestartArm(false);
    $('ending-modal').classList.remove('open');
    playAudio('cicada');
    const note = label ? `春秋蝉微鸣逆流半息，光阴重返【${label}】之前。` : '春秋蝉微鸣逆流半息，光阴重返岔路之前。';
    addLog(note, 'fate');
    toast(label ? `春秋蝉微鸣 · 已回溯至【${label}】之前` : '春秋蝉微鸣 · 已回溯至岔路之前');
    syncAudioContext();
    setAudioMood('map');
    const grace = !autoCombat && G.worldEncounter?.kind;
    if (!autoCombat) {
      G.activeEncounter = null;
      G.worldEncounter = null;
      G.pendingStoryCombatEffect = null;
    }
    syncHeroMaxHpFromWall({ healDelta: false, announce: false });
    renderAll();
    if (grace) W.grantGrace(grace);
    if (autoCombat && G.activeEncounter) {
      launchWorldCombat(G.activeEncounter, G.worldEncounter);
    } else {
      saveGame(true);
      if (openTab) openWorkshop(openTab);
    }
    return true;
  }

  function getLatestSave() {
    let best = null;
    SLOT_DEFS.forEach((sd) => {
      const data = readSlot(sd);
      if (data && (!best || (data.savedAt || 0) >= (best.data.savedAt || 0))) {
        best = { slot: sd, data };
      }
    });
    return best;
  }

  function formatSaveTime(ts) {
    if (!ts) return '未知时辰';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getOrigin() { return D.ORIGINS.find((o) => o.id === G.originId) || D.ORIGINS[0]; }
  function getRankDef() { return D.RANKS[G.rank] || D.RANKS[1]; }
  function getCurrentMainStep() {
    if (!G || G.endingSeen || !S || !Array.isArray(S.MAIN_STEPS) || !S.MAIN_STEPS.length) return null;
    const idx = Math.max(0, Math.min(G.mainStep || 0, S.MAIN_STEPS.length - 1));
    return S.MAIN_STEPS[idx];
  }
  function getUnlockedNodeSet() {
    const ms = getCurrentMainStep();
    const set = new Set(ms && Array.isArray(ms.unlockNodes) ? ms.unlockNodes : D.LANDMARKS.map((l) => l.id));
    if (G.unlockedFog && G.unlockedFog.stele) set.add('stele');
    if (G.unlockedFog && G.unlockedFog.bloodspring) set.add('bloodspring');
    if (G.unlocks && G.unlocks.workshopFull) {
      set.add('caravan'); set.add('xiong');
    }
    if ((G.mainStep || 0) >= 9 || G.flags.saw_bai_ten_extreme || G.flags.saw_bai_physique) set.add('bai');
    if ((G.mainStep || 0) >= 10 || G.flags.got_heavenly_lotus) set.add('wolfden');
    if ((G.mainStep || 0) >= 10 || G.flags.tie_resolved) set.add('tiepost');
    return set;
  }

  function hasFlowerVault() {
    if (!G) return false;
    return Boolean((G.flags && (G.flags.got_flower_vault || G.flags.opened_vault_layer2)) || (G.mainStep || 0) >= 6);
  }

  function getWallCap() {
    const apt = D.APTITUDES[G.apt] || D.APTITUDES.C;
    let cap = apt.baseCap;
    if ((G.guBag.includes('liquor') || G.guBag.includes('four_liquor')) && G.flags && G.flags.liquor_wall_unlocked) {
      cap = Math.min(100, cap + 30);
    }
    if (G.relicBoostRank >= G.rank) cap = 100;
    return cap;
  }

  function canLiquorWallBreak(g = G) {
    if (!g || g.apt !== 'C') return false;
    const hasLiq = Boolean(g.guBag && (g.guBag.includes('liquor') || g.guBag.includes('four_liquor')));
    if (!hasLiq) return false;
    if (g.flags && g.flags.liquor_wall_unlocked) return false;
    if ((g.relicBoostRank || 0) >= (g.rank || 1)) return false;
    return true;
  }

  function performLiquorWallBreak() {
    if (!canLiquorWallBreak(G)) return false;
    let payDesc = '';
    if ((G.items.bamboo_mash || 0) >= 1) {
      addItem('bamboo_mash', -1);
      payDesc = '耗【青竹陈酿糟】×1';
    } else if ((G.items.bamboo_wine || 0) >= 1) {
      addItem('bamboo_wine', -1);
      payDesc = '耗【青竹酒葫芦】×1';
    } else if (G.stones >= 10) {
      G.stones -= 10;
      payDesc = '耗 10 元石';
    } else {
      toast('酒虫酿窍破壁需备 1 份酒糟/竹酒，或 10 块元石。');
      return false;
    }
    if (!G.flags) G.flags = {};
    G.flags.liquor_wall_unlocked = true;
    playAudio('breakthrough');
    toast('酒虫酿窍破壁！丙等壁垒松动，本转上限 72% → 100%！');
    addLog(`以酒虫提纯真元反冲窍壁（${payDesc}），丙等四成四死局应声而开，窍壁上限自 72% 升至 100%！`, 'fate');
    renderAll();
    if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
    saveGame(true);
    return true;
  }

  const WALL_STAGE_ORDER = { early: 0, mid: 1, high: 2, peak: 3 };
  const WALL_NEXT_NAME = { 40: '中阶', 70: '高阶', 100: '巅峰' };

  function calcHeroCombatStats(g = G) {
    const rk = D.RANKS[g.rank] || D.RANKS[1];
    const apt = D.APTITUDES[g.apt] || D.APTITUDES.C;
    const ori = D.ORIGINS.find((o) => o.id === g.originId) || D.ORIGINS[0];
    const stage = D.resolveWallStage ? D.resolveWallStage(g.wall || 0) : { code: 'early', name: '初阶', hpM: 1, essM: 1, dmgM: 1, nextThreshold: 40 };
    const hasLotus = Boolean(
      (g.guBag && g.guBag.includes('heavenly_lotus'))
      || (g.flags && (g.flags.has_heavenly_lotus || g.flags.got_heavenly_lotus))
    );
    const hungerDays = typeof g.hungerDays === 'number' ? Math.max(0, g.hungerDays) : (g.guHungry ? 1 : 0);
    const feedMult = 1 + (g.guFeedBonus || 0) + (g.flags && g.flags.boar_strength_mark ? 0.05 : 0);
    const hungerDmgMult = [1.0, 0.88, 0.76, 0.65][Math.min(3, hungerDays)];
    const hungerRegenMult = [1.0, 0.90, 0.80, 0.70][Math.min(3, hungerDays)];
    const maxHp = Math.round(rk.maxHp * stage.hpM) + (g.bonusHp || 0);
    const maxEss = Math.max(1, Math.round((rk.maxEss || rk.turnMaxEss || 46) * (apt.essMult || 1) * stage.essM));
    const regenMult = stage.essM * (1 + ((rk.rank || 1) - 1) * 0.025) * hungerRegenMult * (apt.regenMult || 1) * (hasLotus ? 1.45 : 1);
    const regenPctSec = Math.round(11 * regenMult * 10) / 10;
    const dmgMult = (ori.bonus.dmgMult || 1.0) * (apt.dmgBonus || 1.0) * stage.dmgM * feedMult * hungerDmgMult;
    return { rk, apt, stage, maxHp, maxEss, regenMult, regenPctSec, turnMaxEss: maxEss, turnRegen: regenPctSec, dmgMult, hasLotus, hungerDays };
  }

  function syncHeroMaxHpFromWall(opts = {}) {
    if (!G) return null;
    const healDelta = opts.healDelta !== false;
    const announce = opts.announce !== false;
    const stats = calcHeroCombatStats(G);
    const prevMax = Number.isFinite(G.maxHp) ? G.maxHp : stats.maxHp;
    const prevStage = G._lastWallStageCode || stats.stage.code;
    const newMax = stats.maxHp;
    G.maxHp = newMax;
    if (newMax > prevMax && healDelta && G.hp > 0) {
      G.hp = Math.min(newMax, Math.round(G.hp + (newMax - prevMax)));
    } else if (G.hp > newMax) {
      G.hp = newMax;
    }
    const crossedUp = (WALL_STAGE_ORDER[stats.stage.code] || 0) > (WALL_STAGE_ORDER[prevStage] || 0);
    if (announce && crossedUp) {
      const dHp = Math.max(0, newMax - prevMax);
      addLog(`窍壁精进踏入【${stats.rk.short}${stats.stage.name}】！气血上限 +${dHp}（${newMax}），空窍真元海 ${stats.maxEss}（回元 ${stats.regenPctSec}%/秒），全蛊威能立涨！`, 'fate');
      toast(`踏入【${stats.rk.short}${stats.stage.name}】！气血 +${dHp} · 真元与全蛊威能同步跃升`);
    }
    G._lastWallStageCode = stats.stage.code;
    return stats;
  }

  function getGuMasteryPts(guId) {
    return (G && G.guMastery && Number(G.guMastery[guId])) || 0;
  }

  function addGuMasteryPts(guId, delta = 1) {
    if (!G || !guId || !D.GU_DB[guId] || D.GU_DB[guId].dormant || guId === 'heavenly_lotus') return;
    if (!G.guMastery) G.guMastery = {};
    const prevPts = Number(G.guMastery[guId] || 0);
    const nextPts = Math.min(12, prevPts + delta);
    G.guMastery[guId] = nextPts;
    if (D.resolveGuMasteryStage) {
      const prevSt = D.resolveGuMasteryStage(prevPts);
      const nextSt = D.resolveGuMasteryStage(nextPts);
      if (nextSt.stage > prevSt.stage) {
        const gu = D.GU_DB[guId];
        addLog(`【${gu.name}】日久通灵，升入【${nextSt.label}】（威能与护盾 +${Math.round(nextSt.bonus * 100)}%）！`, 'good');
        toast(`【${gu.name}】升入${nextSt.label}（+${Math.round(nextSt.bonus * 100)}%）`);
      }
    }
  }

  const GU_RESELL_BY_RANK = { 1: 35, 2: 55, 3: 85, 4: 110 };
  const PROTECTED_GU_IDS = new Set(['cicada_dormant', 'heavenly_lotus', 'blood_skull']);

  function getActiveMortalGuCount(g = G) {
    if (!g || !Array.isArray(g.guBag)) return 0;
    return g.guBag.filter((id) => D.GU_DB[id] && !D.GU_DB[id].dormant && id !== 'heavenly_lotus').length;
  }

  function getGuResellPrice(guId) {
    const gu = D.GU_DB[guId];
    if (!gu) return 35;
    return GU_RESELL_BY_RANK[gu.rank] || 35;
  }

  function canResellGu(guId) {
    if (!G || !guId || PROTECTED_GU_IDS.has(guId)) return false;
    const gu = D.GU_DB[guId];
    if (!gu || gu.dormant) return false;
    if (!G.guBag.includes(guId)) return false;
    if (G.equippedGu.includes(guId)) return false;
    return getActiveMortalGuCount(G) > 2;
  }

  function resellIdleGu(guId) {
    if (!canResellGu(guId)) return false;
    const gu = D.GU_DB[guId];
    const price = getGuResellPrice(guId);
    G.guBag = G.guBag.filter((id) => id !== guId);
    G.equippedGu = G.equippedGu.filter((id) => id !== guId);
    if (G.guInjured) delete G.guInjured[guId];
    if (G.guMastery) delete G.guMastery[guId];
    G.stones += price;
    playAudio('coins');
    toast(`商行转售闲置【${gu.name}】，折现 +${price} 元石`);
    addLog(`于商行转售闲置凡蛊【${gu.name}】（${gu.rank}转），折现 +${price} 元石并减免空窍日耗。`, 'good');
    wsDetailGu = G.equippedGu[0] || G.guBag[0] || null;
    renderAll();
    if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
    saveGame(true);
    return true;
  }

  const STORY_EVOLVED_GU_SPEC = {
    white_jade:     { mothers: ['jade_skin', 'white_boar'], fallbackStones: 105, fallbackItem: 'jade_eye', markBoar: true },
    four_liquor:    { mothers: ['liquor'], fallbackStones: 95, fallbackItem: 'bamboo_mash' },
    stealth_scales: { mothers: [], fallbackStones: 100, fallbackItem: 'wild_herb' },
    canopy:         { mothers: ['white_jade'], fallbackStones: 135, fallbackItem: 'ice_lotus' },
    blood_moon:     { mothers: ['moon_blade'], fallbackStones: 140, fallbackItem: 'blood_vial' },
  };

  function grantStoryEvolvedGu(outId, motherIds, fallbackStones, fallbackItem) {
    const gid = mapLegacyGuId(outId);
    const outDef = D.GU_DB[gid];
    if (!outDef) return false;
    if (G.guBag.includes(gid)) {
      const stonesGain = fallbackStones || 100;
      G.stones += stonesGain;
      if (fallbackItem && D.ITEMS[fallbackItem]) addItem(fallbackItem, 2);
      const itemTxt = (fallbackItem && D.ITEMS[fallbackItem]) ? `与【${D.ITEMS[fallbackItem].name}】×2` : '';
      playAudio('coins');
      toast(`早先已自炼【${outDef.name}】！折赏 +${stonesGain} 石${itemTxt}`);
      addLog(`空窍早已提前自炼【${outDef.name}】，此番造化改折为 +${stonesGain} 元石${itemTxt}！`, 'fate');
      return false;
    }
    const mothers = Array.isArray(motherIds) ? motherIds : [];
    let inheritedPts = 0;
    let inheritSlot = -1;
    const removedNames = [];
    mothers.forEach((mid) => {
      if (!G.guBag.includes(mid)) return;
      inheritedPts = Math.max(inheritedPts, getGuMasteryPts(mid));
      const idx = G.equippedGu.indexOf(mid);
      if (idx >= 0 && inheritSlot < 0) inheritSlot = idx;
      if (D.GU_DB[mid]) removedNames.push(D.GU_DB[mid].name);
      G.guBag = G.guBag.filter((id) => id !== mid);
      G.equippedGu = G.equippedGu.filter((id) => id !== mid);
      if (G.guInjured) delete G.guInjured[mid];
      if (G.guMastery) delete G.guMastery[mid];
    });
    if (gid === 'white_jade' && G.flags) G.flags.boar_strength_mark = true;
    addGu(gid);
    if (inheritedPts > 0) {
      if (!G.guMastery) G.guMastery = {};
      G.guMastery[gid] = Math.max(G.guMastery[gid] || 0, inheritedPts);
    }
    const maxSlots = getRankDef().slots;
    if (inheritSlot >= 0 && !G.equippedGu.includes(gid) && G.equippedGu.length < maxSlots && outDef.rank <= G.rank + 1) {
      G.equippedGu.splice(Math.min(inheritSlot, G.equippedGu.length), 0, gid);
    }
    if (removedNames.length > 0) {
      addLog(`以【${removedNames.join('、')}】原地升炼替入【${outDef.name}】${inheritedPts > 0 ? '，并继承原有奇蛊灵蕴' : ''}！`, 'fate');
    }
    return true;
  }

  function getBloodClueCount() {
    if (!G || !G.bloodClues) return 0;
    return ['flower', 'record', 'key'].filter((k) => G.bloodClues[k]).length;
  }

  function canTriggerHiddenBloodSkull() {
    if (!G || G.flags.ascended_class_a) return false;
    const total = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS.length : 15;
    const threshold = total >= 15 ? 13 : (total >= 12 ? 12 : 8);
    return (G.mainStep || 0) >= threshold || Boolean(G.unlockedFog && G.unlockedFog.bloodspring);
  }

  function addItem(itemId, qty = 1) {
    if (!D.ITEMS[itemId]) return;
    G.items[itemId] = (G.items[itemId] || 0) + qty;
    if (G.items[itemId] <= 0) delete G.items[itemId];
  }

  function addGu(guId) {
    const gid = mapLegacyGuId(guId);
    if (!D.GU_DB[gid]) return false;
    // Prevent duplicate +40 stone resell exploit when same-scene ritual already placed the Gu in bag
    if (TH.open && TH.ritualPreGranted && TH.ritualPreGranted.has(gid) && G.guBag.includes(gid)) {
      TH.ritualPreGranted.delete(gid);
      if (gid === 'heavenly_lotus' && G.flags) G.flags.has_heavenly_lotus = true;
      return false;
    }
    if (G.guBag.includes(gid)) {
      G.stones += 40;
      addLog(`已拥有【${D.GU_DB[gid].name}】，重得之虫转售换得 +40 元石`, 'good');
      playAudio('coins');
      return false;
    }
    G.guBag.push(gid);
    if (gid === 'heavenly_lotus' && G.flags) G.flags.has_heavenly_lotus = true;
    recordGuSeen(gid);
    const maxSlots = getRankDef().slots;
    if (!D.GU_DB[gid].dormant && G.equippedGu.length < maxSlots && D.GU_DB[gid].rank <= G.rank + 1) {
      G.equippedGu.push(gid);
    }
    playAudio('refine_ok');
    toast(`获得蛊虫【${D.GU_DB[gid].name}】`);
    addLog(`获得【${D.GU_DB[gid].name}】（${D.GU_DB[gid].rank}转）纳入空窍！`, 'good');
    return true;
  }

  /* ==================== NEW GAME CREATION ==================== */
  function createNewGame(originId) {
    let ori = D.ORIGINS.find((o) => o.id === originId) || D.ORIGINS[0];
    if (!ori.playable) {
      toast('此路线暂未开放，当前版本请游玩【古月方源 · 五百年重生】主线！');
      return;
    }
    const rk = D.RANKS[1];
    const startGu = (ori.gu || ['cicada_dormant']).map(mapLegacyGuId).filter((id) => D.GU_DB[id]);
    startGu.forEach(recordGuSeen);
    G = {
      saveVersion: 3,
      originId: ori.id,
      difficulty: selectedDifficulty,
      savedAt: Date.now(),
      heroName: ori.heroName || '古月方源',
      apt: ori.apt,
      rank: 1,
      maxRankReached: 1,
      hp: rk.maxHp,
      maxHp: rk.maxHp,
      bonusHp: 0,
      wall: 25,
      relicBoostRank: 0,
      stones: ori.stones,
      merit: ori.merit,
      infamy: ori.infamy,
      day: 1,
      loc: 'guyue',
      mainStep: 0,
      unlocks: {
        aperture: false,
        clanMarket: false,
        fates: false,
        workshopFull: false,
      },
      guMastery: {},
      lastCombatRecap: null,
      _lastWallStageCode: 'early',
      bloodClues: { flower: false, record: false, key: false },
      guBag: [...startGu],
      equippedGu: startGu.filter((id) => D.GU_DB[id] && !D.GU_DB[id].dormant).slice(0, rk.slots),
      items: { ...ori.items },
      unlockedFog: { stele: false, bloodspring: false },
      flags: {},
      defeated: {},
      sparRecords: {},
      gauntletBest: normalizeGauntletBest(),
      encounteredEnemies: {},
      resolvedEnemies: {},
      fates: [],
      brokenFates: 0,
      refinesSucceeded: 0,
      logs: [],
      endingSeen: false,
      startShieldBonus: 0,
      guFeedBonus: 0,
      guHungry: false,
      hungerDays: 0,
      foodBuffer: {},
      foodStock: {},
      autoFeed: true,
      guInjured: {},
      refineHeat: {},
      preferredSynergy: null,
      claimedMicroRewards: {},
      claimedSceneRewards: {},
      gambleTotal: 0,
      gambleWins: 0,
      lastGambleDay: 0,
      gambleLuckyDay: 0,
      gambleLuckyIdx: 0,
      lastBaiScoutDay: -99,
      baiScoutCount: 0,
      steleMedCountByRank: {},
      lastCheckpointDay: 0,
      wolfPackWins: 0,
      metChars: { fangyuan: true },
      whatIfSeen: [...(META.whatIfSeen || [])],
      checkpoint: null,
      pendingPursuitReward: null,
      pendingStoryCombatEffect: null,
      wanted: { clan: false, tie: false },
      publicPraise: 0,
      killed: {},
      lastPatrolDay: 0,
    };
    selectedNodeId = 'guyue';
    unreadChronicleCount = 0;
    unreadChronicleWarn = false;
    lastChronicleFreshCount = 0;
    addLog(`五百年光阴逆流——你以【${ori.name}】（${selectedDifficulty === 'hard' ? '魔道修罗' : '正统宿命'}）重临南疆青茅山！`, 'fate');
    enterGameView();
    saveGame(true);
    // Launch FULLSCREEN Rebirth Prologue immediately before unveiling Qing Mao Map & Awakening Ceremony!
    openTheater(S.SCENES.act0_rebirth ? 'act0_rebirth' : 'act1_prologue', () => { centerMap(); });
  }

  /* ==================== PROGRESSIVE SYSTEM UNLOCKS ==================== */
  function triggerSystemUnlock(sysKey) {
    if (!sysKey || !G) return;
    if (sysKey === 'aperture' && !G.unlocks.aperture) {
      G.unlocks.aperture = true;
      G.unlocks.clanMarket = true;
      playAudio('breakthrough');
      toast('空窍工坊与族堂初阶商肆已开启（可温养破壁、购白豕/玉皮与食料）');
      addLog('空窍温养、战槽与族堂初阶商肆已开启：可在商市添置第 3 只战蛊与常备食料。', 'fate');
    } else if (sysKey === 'fates' && !G.unlocks.fates) {
      G.unlocks.fates = true;
      playAudio('seal');
      ensureFateDrawn('fate_inherit', 8);
      ensureFateDrawn('fate_scheme', 9);
      ensureFateDrawn('fate_cultivate', 10);
      toast('天意垂落：宿命牌已启封');
      addLog('天意垂落，宿命牌正式启封。限期内破除宿命可得重赏。', 'fate');
    } else if ((sysKey === 'workshop_full' || sysKey === 'workshopFull') && !G.unlocks.workshopFull) {
      G.unlocks.workshopFull = true;
      G.unlocks.clanMarket = true;
      playAudio('breakthrough');
      ensureFateDrawn('fate_refine', 10);
      toast('完整商队行市与三足青铜蛊鼎已开放！');
      addLog('贾家商队大营既入：三足青铜蛊鼎炼蛊、完整行市与熊家黑坊全面开放。', 'fate');
    }
  }

  /* ==================== FATE CARD ENGINE ==================== */
  function ensureFateDrawn(fateId, extraDays) {
    if (!G.unlocks.fates) return;
    if (G.fates.some((f) => f.id === fateId)) return;
    const def = D.FATE_DECK.find((d) => d.id === fateId);
    if (!def) return;
    G.fates.push({ id: fateId, dueDay: G.day + (extraDays || def.duration), status: 'active' });
    playAudio('seal');
    addLog(`宿命牌落入案头：【${def.title}】（限期第 ${G.day + (extraDays || def.duration)} 日前破除）`, 'fate');
  }

  function breakFate(fateId) {
    const slot = G.fates.find((f) => f.id === fateId && f.status === 'active');
    if (!slot) return;
    const def = D.FATE_DECK.find((d) => d.id === fateId);
    slot.status = 'broken';
    G.brokenFates += 1;
    if (def.reward.stones) G.stones += def.reward.stones;
    if (def.reward.item) addItem(def.reward.item, 1);
    playAudio('break');
    toast(`破除宿命牌【${def.short}】，获赏 ${fateRewardText(def)}`);
    addLog(`逆命成功，破除宿命牌【${def.title}】，获赏 ${fateRewardText(def)}。`, 'fate');
  }

  function checkAutoFates() {
    if (!G.unlocks.fates) return;
    if (G.rank >= 2) breakFate('fate_cultivate');
    if (hasFlowerVault()) breakFate('fate_inherit');
    if (G.flags.caravan_resolved) breakFate('fate_scheme');
    if (G.refinesSucceeded > 0) breakFate('fate_refine');
    if (G.defeated.wolf_king || G.defeated.bai_ningbing || G.defeated.bai_ningbing_mid) breakFate('fate_conquer');

    if (G.unlocks.workshopFull || G.rank >= 2) ensureFateDrawn('fate_refine', 10);
    if ((G.mainStep || 0) >= 10 || G.flags.got_heavenly_lotus) ensureFateDrawn('fate_conquer', 9);
  }

  function processFateExpiries() {
    if (!G.unlocks.fates) return;
    G.fates.forEach((slot) => {
      if (slot.status === 'active' && G.day > slot.dueDay) {
        const def = D.FATE_DECK.find((d) => d.id === slot.id);
        slot.status = 'expired';
        G.hp = Math.max(40, G.hp - 55);
        G.infamy += 12;
        G.stones = Math.max(0, G.stones - 35);
        playAudio('alert');
        addLog(`宿命牌【${def.title}】超期未破，天意反噬：气血 -55、恶名 +12、元石 -35。`, 'warn');
        toast(`宿命牌【${def.short}】超期未破，遭天意反噬`);
      }
    });
  }

  /* ==================== ORIGINAL-NOVEL FOOD FEEDING & DAY PROGRESSION ==================== */
  function getFoodBuffer() {
    if (!G.foodBuffer || typeof G.foodBuffer !== 'object') G.foodBuffer = {};
    G.foodStock = G.foodBuffer;
    return G.foodBuffer;
  }

  function autoStockFoodFromItems() {
    if (!G || !D.FOOD_SPECS) return;
    const buf = getFoodBuffer();
    const activeGu = (G.guBag || []).filter((id) => D.GU_DB[id] && !D.GU_DB[id].dormant);
    Object.entries(D.FOOD_SPECS).forEach(([foodKey, spec]) => {
      const needed = activeGu.some((gid) => D.GU_DB[gid].foodKey === foodKey);
      if (!needed) return;
      const curDays = Number(buf[foodKey] || 0);
      if (curDays <= 0 && (G.items[foodKey] || 0) > 0) {
        addItem(foodKey, -1);
        const gainDays = spec.days || 5;
        buf[foodKey] = curDays + gainDays;
        addLog(`行囊自动拆封【${spec.name}】，添入 ${gainDays} 日对应蛊食料缓冲。`, 'good');
      }
    });
  }

  function feedItemFood(itemId) {
    const spec = D.FOOD_SPECS && D.FOOD_SPECS[itemId];
    if (!spec || (G.items[itemId] || 0) <= 0) return false;
    const buf = getFoodBuffer();
    addItem(itemId, -1);
    const gainDays = spec.days || 5;
    buf[itemId] = Number(buf[itemId] || 0) + gainDays;
    let repairedChainsaw = false;
    if (itemId === 'raw_iron_gu' && G.guInjured && G.guInjured.chainsaw) {
      delete G.guInjured.chainsaw;
      repairedChainsaw = true;
    }
    playAudio('refine_ok');
    const repairNote = repairedChainsaw ? '，并修复【锯齿金蜈】折断银齿' : '';
    toast(`已投饲【${spec.name}】，对应蛊虫添 ${gainDays} 日食料${repairNote}`);
    addLog(`投饲【${spec.name}】，${spec.desc || '添足食料'}（缓冲 +${gainDays} 日${repairNote}）。`, 'good');
    renderAll();
    if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
    saveGame(true);
    return true;
  }

  function advanceDay(reason = '光阴流转', opts = {}) {
    const oldDay = G.day;
    const totalDays = Math.max(1, Number(opts.days) || 1);
    const skipHeal = Boolean(opts.skipHeal);
    let totalHeal = 0;
    let stipendTotal = 0;
    let hitHunger = false;

    for (let step = 0; step < totalDays; step += 1) {
      G.day += 1;
      const ori = getOrigin();
      if (!skipHeal) {
        const heal = Math.round(G.maxHp * 0.26);
        const beforeHp = G.hp;
        G.hp = Math.min(G.maxHp, G.hp + heal);
        totalHeal += Math.max(0, G.hp - beforeHp);
      }
      if (ori.bonus.dailyDrain) {
        G.hp = Math.max(25, G.hp - ori.bonus.dailyDrain);
        addLog(`十绝体煞气反噬：气血 -${ori.bonus.dailyDrain}（当前 ${G.hp}/${G.maxHp}）`, 'warn');
      }
      // Recover injured Gu from failed refinement
      if (G.guInjured && typeof G.guInjured === 'object') {
        Object.keys(G.guInjured).forEach((gid) => {
          G.guInjured[gid] -= 1;
          if (G.guInjured[gid] <= 0) {
            delete G.guInjured[gid];
            if (D.GU_DB[gid]) addLog(`受创母蛊【${D.GU_DB[gid].name}】已彻底平复，威能恢复如常。`, 'good');
          }
        });
      }
      // Every 5 days: Clan stipend check (stopped when wanted by either Clan or Tie)
      if (G.day % 5 === 0) {
        if (G.wanted && (G.wanted.clan || G.wanted.tie)) {
          addLog(`第 ${G.day} 日 · 通缉令高悬，族堂已彻底停发你的例俸！`, 'warn');
        } else if (G.infamy < 45) {
          const stip = 20 + G.rank * 15;
          G.stones += stip;
          stipendTotal += stip;
          playAudio('coins');
          addLog(`第 ${G.day} 日 · 领取古月家族例俸 +${stip} 元石`, 'good');
        } else {
          addLog(`第 ${G.day} 日 · 恶名过重（${G.infamy}），族堂克扣了你的例俸！`, 'warn');
        }
      }
      // Daily Gu upkeep with original-novel food buffer & uncapped tiered cost + 3-tier hunger backlash
      if (G.unlocks && G.unlocks.aperture && D.calcGuUpkeepDetail) {
        if (G.autoFeed !== false) autoStockFoodFromItems();
        const detail = D.calcGuUpkeepDetail(G);
        const buf = getFoodBuffer();
        if (Array.isArray(detail.usedFoodKeys)) {
          detail.usedFoodKeys.forEach((fk) => {
            if (buf[fk] > 0) buf[fk] = Math.max(0, buf[fk] - 1);
          });
          if (detail.usedFoodKeys.length > 0) {
            const usedSet = new Set(detail.usedFoodKeys);
            G.guBag.forEach((gid) => {
              const gDef = D.GU_DB[gid];
              if (gDef && gDef.foodKey && usedSet.has(gDef.foodKey)) addGuMasteryPts(gid, 1);
            });
          }
        }
        const cost = detail.finalCost;
        if (cost > 0) {
          if (G.stones >= cost) {
            G.stones -= cost;
            if (G.guHungry || (G.hungerDays || 0) > 0) {
              G.guHungry = false;
              G.hungerDays = 0;
              addLog(`以 ${cost} 元石${detail.saved > 0 ? `（食料省 ${detail.saved} 石）` : ''}足额饲喂空窍群蛊，蛊虫战力恢复如初。`, 'good');
            }
          } else {
            G.guHungry = true;
            hitHunger = true;
            G.hungerDays = (G.hungerDays || 0) + 1;
            if (G.hungerDays >= 3) {
              const bite = Math.max(18, Math.round(G.maxHp * 0.08));
              G.hp = Math.max(20, G.hp - bite);
              playAudio('alert');
              addLog(`连饿第 ${G.hungerDays} 日（日需 ${cost} 石），群蛊躁动噬主：气血 -${bite}，斗法威能骤降 -35%！`, 'warn');
            } else if (G.hungerDays === 2) {
              playAudio('alert');
              addLog(`元石告急连饿 2 日（日需 ${cost} 石），群蛊焦躁，斗法战力 -24%、耗元加重！`, 'warn');
            } else {
              addLog(`元石告急（日需 ${cost} 石养蛊），空窍群蛊陷入饥乏，斗法战力 -12%！`, 'warn');
            }
          }
        } else if (G.guHungry || (G.hungerDays || 0) > 0) {
          G.guHungry = false;
          G.hungerDays = 0;
          addLog('食料与天元宝莲足抵今日饲耗，空窍群蛊复常。', 'good');
        }
      }
      processFateExpiries();
    }

    const willTriggerInterlude = Boolean(G.day >= 8 && G.unlocks.fates && !G.flags.seen_rules && !TH.open && S.SCENES && S.SCENES.interlude_rules);
    const showDayVeil = !TH.open && !opts.suppressDayVeil && !willTriggerInterlude;
    playAudio(showDayVeil ? 'night_bell' : 'page');
    checkAutoFates();
    syncAudioContext();
    renderAll();
    saveGame(true);

    // Optional mid-game 《人祖传》 interlude once sandbox is open
    if (stipendTotal) toast(`族堂例俸入账 · 元石 +${stipendTotal}`);
    if (willTriggerInterlude) {
      G.flags.seen_rules = true;
      openTheater('interlude_rules');
      return;
    }
    if (showDayVeil) {
      playMapDayTransition(oldDay, G.day, reason, {
        totalDays,
        gotStipend: stipendTotal > 0,
        hitHunger,
        durationMs: opts.dayVeilMs,
      });
    }
    if (reason === '温养空窍') toast(`温养至第 ${G.day} 日 · 窍壁 ${G.wall}%`);
    else if (skipHeal) toast(`${reason} · 已至第 ${G.day} 日`);
    else toast(`${reason} · 进入第 ${G.day} 日（恢复 ${totalHeal} 气血）`);

    if (reason !== '受罚出狱' && reason !== '击溃追兵' && !TH.open && !$('event-modal').classList.contains('open')) {
      maybeTriggerWantedPatrol();
    }
  }

  function maybeTriggerWantedPatrol() {
    if (!G || !G.wanted || G.endingSeen) return false;
    if (G.lastPatrolDay && G.day - G.lastPatrolDay < 2) return false;
    const clanRisk = G.wanted.clan && (G.loc === 'guyue' || G.loc === 'caravan');
    const tieRisk = G.wanted.tie && (G.loc === 'tiepost' || G.loc === 'guyue' || G.loc === 'caravan');
    if (!clanRisk && !tieRisk) return false;
    if (Math.random() > 0.58) return false;
    G.lastPatrolDay = G.day;
    const key = tieRisk ? 'tie' : 'clan';
    openWantedPatrolAmbush(key);
    return true;
  }

  function openWantedPatrolAmbush(wantedKey) {
    // Close workshop modal first to prevent z-index overlap (QA-010)
    if ($('workshop-modal').classList.contains('open')) closeWorkshop();
    const isTie = wantedKey === 'tie';
    const pursuerId = isTie ? 'tie_pursuer' : 'clan_enforcer';
    const pursuerName = isTie ? '铁家缉凶卫' : '古月执法队';
    const diff = isTie ? 70 : 58;
    const ctx = {
      kind: isTie ? 'public_authority' : 'clan_arena',
      where: isTie ? '山道关卡 · 铁家暗哨截路' : '青茅山径 · 古月执法巡逻队围堵',
      backing: isTie ? '铁家缉拿通缉令' : '古月执法堂通缉令',
      pursuitDiff: diff,
      wantedKey,
      streetCover: !isTie,
    };
    const aptDef = D.APTITUDES[G.apt] || D.APTITUDES.C;
    const realMaxEss = Math.round(getRankDef().maxEss * (aptDef.essMult || 1));
    const esc = D.calcEscapeCapability
      ? D.calcEscapeCapability(G, { heroHp: G.hp, heroMaxHp: G.maxHp, heroEss: Math.round(realMaxEss * 0.65), heroMaxEss: realMaxEss }, ctx)
      : { total: 45, hpPct: 60, essPct: 65, tools: [], primaryMove: null, praiseBonus: 0 };

    $('ev-title').textContent = isTie ? '通缉截路 · 铁家缉凶卫' : '通缉围堵 · 古月执法队';
    $('ev-tag').textContent = '通缉追捕 · 突围抉择';
    $('ev-img').src = isTie ? `${D.ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png` : `${D.ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`;
    $('ev-verdict').textContent = '';
    $('ev-close-btn').classList.add('hidden');
    $('ev-seal').classList.remove('stamped');
    const ctxEl = $('ev-ctx');
    if (ctxEl) {
      const moveTxt = esc.tools.length > 0 ? esc.tools.map((t) => `${t.name}${t.equipped ? '' : '(未入槽)'}`).join(' / ') : '无身法蛊';
      ctxEl.innerHTML = `
        <div class="ev-ctx-line"><span class="ctx-k">局势</span><span class="ctx-v warn">${ctx.where}</span></div>
        <div class="ev-ctx-line"><span class="ctx-k">自身</span><span class="ctx-v ${esc.hpPct < 50 ? 'warn' : ''}">余血 ${esc.hpPct}% · 真元估 ${esc.essPct}% · 脱身：${moveTxt}${esc.praiseBonus > 0 ? ' · 市井暗助' : ''}</span></div>`;
      ctxEl.classList.remove('hidden');
    }
    $('ev-body').textContent = isTie
      ? '寒风骤紧，数名身着玄甲的铁家缉凶卫骤然自林间跃出，玄铁拘链寒光闪烁，将你的去路死死封死：“通缉魔头古月方源，束手就擒吧！”'
      : '竹林小径前后同时响起急促哨声，一队古月执法堂蛊师提灯合围而来，为首执事冷喝道：“通缉逆贼竟还敢在山寨附近露面，拿下！”';

    const choices = [
      {
        t: '催动身法强行脱身，甩开巡捕追击', s: '遁走',
        fn: () => {
          if (esc.total >= diff) {
            const moveTxt = esc.primaryMove ? `催动【${esc.primaryMove.name}】${esc.primaryMove.move}` : '凭借充沛气力疾掠穿林';
            const praiseLine = esc.praiseBonus > 0 ? '路旁街坊悄悄替你指了条隐蔽暗巷、挡了追兵半息，' : '';
            return { seal: '脱身', voidS: false, text: `${praiseLine}你果断${moveTxt}，抢在围阵彻底合拢前消失在山雾深处！`, delta: '成功摆脱巡捕追击' };
          }
          const dmg = Math.max(30, Math.round(G.hp * 0.28));
          G.hp = Math.max(20, G.hp - dmg);
          const drop = Math.min(G.stones, 30);
          G.stones -= drop;
          return { seal: '负伤', voidS: true, text: '你强行突围却受制于气力与身法不足，肩背挨了一记月刃，抛下散碎元石才勉强钻入荒林逃生！', delta: `气血 -${dmg}${drop ? ` · 遗失 ${drop} 元石` : ''}` };
        },
      },
      {
        t: `拔蛊迎战，正面击溃这支${pursuerName}`, s: '拒捕', combat: pursuerId,
        fn: () => {
          // QA-004: Do NOT grant infamy/loot before winning combat; defer via pendingPursuitReward
          G.pendingPursuitReward = { kind: 'patrol', enemyId: pursuerId, wantedKey, stones: isTie ? 85 : 55, infamy: isTie ? 18 : 14 };
          return { seal: '死战', voidS: false, text: `既然追上门来送死，便拿你们这支${pursuerName}祭我手中奇蛊！`, delta: `进入${pursuerName}死战（胜后搜刮战利）` };
        },
      },
      {
        t: '暗中奉上重金买通带队执事，放你过关', s: '买路', reqStones: 65,
        fn: () => {
          G.stones -= 65;
          playAudio('coins');
          return { seal: '买路', voidS: false, text: '你随手抛出一袋沉甸甸的元石。带队执事冷冷掂了掂分量，挥手令部下佯装搜查别处，放你从阴影中离去。', delta: '元石 -65 · 暂免交锋' };
        },
      },
    ];

    const chWrap = $('ev-choices');
    chWrap.innerHTML = choices.map((c, idx) => {
      const cant = c.reqStones && G.stones < c.reqStones;
      const costLine = c.reqStones ? `<span class="cd">${cant ? `需 ${c.reqStones} 元石 · 不足` : `耗 ${c.reqStones} 元石`}</span>` : '';
      return `<button type="button" class="choice-btn" data-pi="${idx}" ${cant ? 'disabled' : ''}><span class="th-key-hint">${idx + 1}</span><span class="ct">${c.t}</span>${costLine}</button>`;
    }).join('');
    chWrap.querySelectorAll('.choice-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const c = choices[Number(b.dataset.pi)];
        chWrap.querySelectorAll('.choice-btn').forEach((x) => { x.disabled = true; });
        const out = c.fn();
        addLog(`通缉截路 · ${out.text}`, out.voidS ? 'warn' : 'good');
        renderVerdictWithDelta($('ev-verdict'), out.text, out.delta);
        $('ev-seal-img').src = out.voidS ? `${D.ART}/ui/ui_seal_cinnabar_void_v01.png` : `${D.ART}/ui/ui_cinnabar_seal_v01.png`;
        $('ev-seal-txt').textContent = out.seal || c.s;
        $('ev-seal').dataset.ink = out.voidS ? 'soot' : 'cinnabar';
        $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
        playAudio('seal');
        renderAll(); saveGame(true);
        const closeBtn = $('ev-close-btn');
        closeBtn.textContent = c.combat ? '拔蛊迎战' : '收卷归图';
        closeBtn.classList.remove('hidden');
        closeBtn.focus({ preventScroll: true });
        closeBtn.onclick = () => {
          $('event-modal').classList.remove('open');
          if (c.combat) launchWorldCombat(c.combat);
        };
      });
    });
    showNarrativeFolio('event-modal');
    playAudio('alert');
  }

  function meditateOneDay() {
    if (G.loc === 'guyue' && G.wanted && G.wanted.clan) {
      toast('古月执法堂正四处缉拿你，无法在山寨公开温养！请前往山外密窟或熊家黑坊。');
      addLog('遭古月执法堂通缉，族堂大门紧闭盘查，无法公开静修温养！', 'warn');
      return;
    }
    const isXiong = G.loc === 'xiong';
    if (isXiong && G.stones < 10) {
      toast('熊家黑坊借静室需付 10 元石房资（当前元石不足）。');
      return;
    }
    const cap = getWallCap();
    const apt = D.APTITUDES[G.apt] || D.APTITUDES.C;
    if (G.wall >= cap) {
      if (cap < 100) {
        toast(`窍壁已触及 ${cap}% 资质天花板！先随主线夺【酒虫】或吞对应【舍利蛊】撬开上限！`);
        addLog(`温养受阻于 ${cap}% 天花板！需借酒虫或舍利蛊破限。`, 'warn');
      } else {
        toast('窍壁已达 100% 巅峰！打开【空窍与工坊】即可冲窍破转！');
      }
      return;
    }
    const prev = G.wall;
    const gain = Math.max(4, isXiong ? apt.medGain - 2 : apt.medGain);
    if (isXiong) {
      G.stones -= 10;
      playAudio('coins');
    }
    G.wall = Math.min(cap, G.wall + gain);
    addLog(`${isXiong ? '黑坊暗室借地温养（耗 10 元石）' : '静坐温养空窍'}：窍壁 ${prev}% → ${G.wall}%（当前上限 ${cap}%）`, 'good');
    syncHeroMaxHpFromWall({ healDelta: true, announce: true });
    advanceDay('温养空窍');
  }

  function attemptBreakthrough() {
    if (G.rank >= 4) { toast('已达卷一巅峰【四转 · 黄金海】！'); return; }
    const rk = getRankDef();
    if (G.wall < 100) { toast(`需将窍壁温养至 100% 巅峰方可破转（当前 ${G.wall}%）`); return; }
    if (G.stones < rk.breakCost) { toast(`冲窍破转需消耗 ${rk.breakCost} 元石（当前 ${G.stones}）`); return; }

    G.stones -= rk.breakCost;
    G.rank += 1;
    G.maxRankReached = Math.max(G.maxRankReached || 1, G.rank);
    G.wall = 15;
    G._lastWallStageCode = 'early';
    const nrk = getRankDef();
    syncHeroMaxHpFromWall({ healDelta: false, announce: false });
    G.hp = G.maxHp;
    playAudio('breakthrough');
    toast(`破转成功 · ${nrk.name}，战槽 ${nrk.slots} 格。`);
    addLog(`冲窍破转，晋升${nrk.name}，气血上限升至 ${G.maxHp}。`, 'fate');
    checkAutoFates();
    renderAll();
    if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
    saveGame(true);
  }

  /* ==================== MULTI-BEAT STORY THEATER ENGINE (演义剧场) ==================== */
  function resolveActorVisual(actor) {
    if (!actor) return null;
    if (G && S && S.CAST && (actor === S.CAST.fy_calm || actor === S.CAST.fy_stealth)) {
      const ori = getOrigin();
      return {
        name: G.heroName,
        title: actor === S.CAST.fy_stealth ? '夜行潜踪' : getRankDef().short,
        rank: G.rank,
        img: G.originId === 'reborn_c' ? actor.img : ori.img,
      };
    }
    if (G && S && S.CAST && actor === S.CAST.fy_blood) {
      const ori = getOrigin();
      return {
        name: G.heroName,
        title: '血战魔锋',
        rank: G.rank,
        img: G.originId === 'reborn_c' ? actor.img : (ori.damagedImg || ori.img),
      };
    }
    return actor;
  }

  function inferCharKeyFromActor(actor) {
    if (!actor || !actor.name) return '';
    const n = String(actor.name);
    if (n.includes('方正')) return 'fangzheng';
    if (n.includes('白凝冰')) return 'bainingbing';
    if (n.includes('古月博')) return 'guyuebo';
    if (n.includes('漠北') || n.includes('漠尘')) return 'mobei';
    if (n.includes('赤山')) return 'chishan';
    if (n.includes('贾金生') || n.includes('贾富')) return 'jiajinsheng';
    if (n.includes('铁若男')) return 'tieruonan';
    if (n.includes('铁血冷')) return 'tiexueleng';
    if (n.includes('冻土') || n.includes('舅父')) return 'dongtu';
    if (n.includes('花酒')) return 'flower_wine';
    if (n.includes('游僵') || n.includes('阴尸')) return 'corpse_elder';
    if (n.includes('一代') || n.includes('血鬼')) return 'firstgen';
    return '';
  }

  const TW_CLOSE_Q = /[”’」』）》】"']/;
  const TW_OPEN_OR_SP = /[“‘「『（【《\s]/;
  const TW_SHORT_P = /[，、；：,;:]/;
  const TW_LONG_P = /[。！？!?]/;
  const TW_DRAG_P = /[…—]/;

  function calcTypewriterDelay(ch, nextCh, prevCh, base, factor) {
    if (ch === '\n') return base + Math.round(160 * factor);
    if (TW_OPEN_OR_SP.test(ch)) return Math.round(base * 0.5);
    if (TW_SHORT_P.test(ch)) return base + Math.round(105 * factor);
    if (TW_LONG_P.test(ch)) {
      if (nextCh && TW_CLOSE_Q.test(nextCh)) return base;
      return base + Math.round(210 * factor);
    }
    if (TW_CLOSE_Q.test(ch) && prevCh && TW_LONG_P.test(prevCh)) {
      return base + Math.round(210 * factor);
    }
    if (TW_DRAG_P.test(ch)) return base + Math.round(115 * factor);
    return base;
  }

  function isTypewriterSilentChar(ch) {
    return ch === '\n' || TW_OPEN_OR_SP.test(ch) || TW_SHORT_P.test(ch)
      || TW_LONG_P.test(ch) || TW_DRAG_P.test(ch) || TW_CLOSE_Q.test(ch);
  }

  function stopTypewriter() {
    if (TH.typeTimer) { clearTimeout(TH.typeTimer); TH.typeTimer = null; }
    if (TH.typeHeadNode) {
      TH.typeHeadNode.classList.remove('is-head');
      TH.typeHeadNode = null;
    }
    $('th-box')?.classList.remove('is-typing');
    $('th-actor-left')?.classList.remove('is-talking');
    $('th-actor-right')?.classList.remove('is-talking');
    TH.typeContainer?.classList.remove('is-typing');
    TH.typeTarget?.classList.remove('is-typing');
    if (TH.typeTarget && TH.typeNodes.length > 0) {
      TH.typeTarget.textContent = TH.fullText;
    }
    TH.typeNodes = [];
    TH.afterType = null;
  }

  function completeTheaterText() {
    const targetEl = TH.typeTarget || $('th-text');
    const onComplete = TH.afterType;
    stopTypewriter();
    TH.shownLen = TH.fullText.length;
    if (targetEl) targetEl.textContent = TH.fullText;
    TH.typeTarget = null;
    TH.typeContainer = null;
    if (onComplete) onComplete();
  }

  function followTypewriterViewport(node) {
    if (!node) return;
    const inner = $('th-box-inner');
    if (!inner || typeof node.getBoundingClientRect !== 'function') return;
    const innerRect = inner.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    if (!innerRect.height || !nodeRect.height) return;
    const relBottom = nodeRect.bottom - innerRect.top + inner.scrollTop;
    const limit = inner.scrollTop + inner.clientHeight - 28;
    if (relBottom > limit) {
      const nextTop = Math.min(inner.scrollHeight - inner.clientHeight, relBottom - inner.clientHeight + 36);
      if (nextTop > inner.scrollTop) inner.scrollTop = nextTop;
      if (typeof inner._syncScrollFade === 'function') inner._syncScrollFade();
    }
  }

  function alignTheaterScrollOnStart(targetEl) {
    const inner = $('th-box-inner');
    if (!inner) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const cur = $('th-current');
      if (targetEl === $('th-text') && cur && cur.offsetHeight > inner.clientHeight - 12) {
        inner.scrollTop = Math.max(0, cur.offsetTop - 6);
        if (typeof inner._syncScrollFade === 'function') inner._syncScrollFade();
      } else {
        scrollTheaterFlowBottom();
      }
    }));
  }

  function startTypewriter(text, isInner = false, onComplete = null, opts = {}) {
    stopTypewriter();
    const raw = String(text || '');
    const targetEl = opts.targetEl || $('th-text');
    const containerEl = opts.containerEl || targetEl;
    TH.fullText = raw;
    TH.shownLen = 0;
    TH.typeTarget = targetEl;
    TH.typeContainer = containerEl;
    TH.afterType = onComplete;

    if (targetEl === $('th-text')) {
      targetEl.className = 'th-text' + (isInner ? ' inner-style' : '');
    }

    const mode = META.settings.typeSpeed || 'fast';
    const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (mode === 'instant' || reduced || !raw || !targetEl) {
      completeTheaterText();
      return;
    }

    const chars = Array.from(raw);
    const frag = document.createDocumentFragment();
    const nodes = new Array(chars.length);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        frag.appendChild(document.createTextNode('\n'));
        nodes[i] = null;
      } else {
        const sp = document.createElement('span');
        sp.className = 'tw-ch';
        sp.textContent = ch;
        frag.appendChild(sp);
        nodes[i] = sp;
      }
    }
    targetEl.replaceChildren(frag);
    TH.typeNodes = nodes;

    $('th-box')?.classList.add('is-typing');
    containerEl?.classList.add('is-typing');
    if (targetEl !== containerEl) targetEl.classList.add('is-typing');
    if (opts.talkingSide === 'left' || opts.talkingSide === 'right') {
      const talkActor = $(opts.talkingSide === 'left' ? 'th-actor-left' : 'th-actor-right');
      if (talkActor && !talkActor.classList.contains('hidden')) {
        talkActor.classList.add('is-talking');
      }
    }

    alignTheaterScrollOnStart(targetEl);

    const base = mode === 'slow' ? 46 : 28;
    const factor = mode === 'slow' ? 1.25 : 1;
    const tickGap = mode === 'slow' ? 88 : 68;
    let idx = 0;

    const stepChar = () => {
      if (idx >= chars.length) {
        completeTheaterText();
        return;
      }
      const ch = chars[idx];
      const prevCh = idx > 0 ? chars[idx - 1] : '';
      const nextCh = idx + 1 < chars.length ? chars[idx + 1] : '';
      const node = nodes[idx];
      idx += 1;
      TH.shownLen = idx;

      if (node) {
        node.classList.add('is-shown');
        if (TH.typeHeadNode && TH.typeHeadNode !== node) {
          TH.typeHeadNode.classList.remove('is-head');
        }
        node.classList.add('is-head');
        TH.typeHeadNode = node;
        followTypewriterViewport(node);
      }

      if (!isTypewriterSilentChar(ch)) {
        const now = performance.now();
        if (META.settings.typeTick !== 'off' && now - lastTypeTickMs >= tickGap) {
          lastTypeTickMs = now;
          playAudio('type_tick');
        }
      }

      if (idx >= chars.length) {
        TH.typeTimer = setTimeout(completeTheaterText, Math.max(base, 90));
        return;
      }
      const wait = calcTypewriterDelay(ch, nextCh, prevCh, base, factor);
      TH.typeTimer = setTimeout(stepChar, wait);
    };

    TH.typeTimer = setTimeout(stepChar, Math.round(base * 0.45));
  }

  function pushBacklog(who, text) {
    TH.backlog.push({ who, text });
  }

  function renderBacklog() {
    const list = $('th-backlog-list');
    list.replaceChildren(...TH.backlog.map(({ who, text }) => {
      const entry = document.createElement('div');
      entry.className = 'th-bl-item';
      const speaker = document.createElement('strong');
      speaker.className = 'bl-who';
      speaker.textContent = who;
      const line = document.createElement('p');
      line.className = 'bl-txt';
      line.textContent = text;
      entry.append(speaker, line);
      return entry;
    }));
  }

  function finishTypewriterNow() {
    if (!TH.typeTimer) return false;
    completeTheaterText();
    return true;
  }

  /* ==================== 剧场微表情差分映射表 + 10 套情绪微姿态 + 180ms 叠化引擎 ==================== */
  const ACTOR_EXPR_MAP = {
    'portrait_fangyuan_v01.png': {
      smirk: `${D.ART}/portraits_cutout/portrait_fangyuan_expr_smirk_v01.png`,
      cold: `${D.ART}/portraits_cutout/portrait_fangyuan_expr_cold_v01.png`,
      pensive: `${D.ART}/portraits_cutout/portrait_fangyuan_expr_pensive_v01.png`,
    },
    'portrait_fang_zheng_v01.png': {
      timid: `${D.ART}/portraits_cutout/portrait_fang_zheng_expr_timid_v01.png`,
      shock: `${D.ART}/portraits_cutout/portrait_fang_zheng_expr_shock_v01.png`,
      proud: `${D.ART}/portraits_cutout/portrait_fang_zheng_expr_proud_v01.png`,
    },
    'portrait_bai_ningbing_v01.png': {
      cold: `${D.ART}/portraits_cutout/portrait_bai_ningbing_expr_cold_v01.png`,
      smirk: `${D.ART}/portraits_cutout/portrait_bai_ningbing_expr_smirk_v01.png`,
      shock: `${D.ART}/portraits_cutout/portrait_bai_ningbing_expr_shock_v01.png`,
    },
    'portrait_tie_ruonan_v01.png': {
      stern: `${D.ART}/portraits_cutout/portrait_tie_ruonan_expr_stern_v01.png`,
      shock: `${D.ART}/portraits_cutout/portrait_tie_ruonan_expr_shock_v01.png`,
      cold: `${D.ART}/portraits_cutout/portrait_tie_ruonan_expr_cold_v01.png`,
    },
    'portrait_jia_jinsheng_v02.png': {
      smirk: `${D.ART}/portraits_cutout/portrait_jia_jinsheng_expr_smirk_v02.png`,
      cold: `${D.ART}/portraits_cutout/portrait_jia_jinsheng_expr_cold_v02.png`,
      shock: `${D.ART}/portraits_cutout/portrait_jia_jinsheng_expr_shock_v02.png`,
    },
  };
  const TH_ACTOR_POSES = [
    'bow', 'startle', 'lean_in', 'sneer', 'tremble',
    'rage', 'sigh', 'nod', 'turn_away', 'step_back',
  ];
  const TH_ACTOR_POSE_CLASSES = TH_ACTOR_POSES.map((p) => `pose-${p}`);
  const TH_ONESHOT_POSES = new Set(['startle', 'nod', 'rage']);

  const TH_ACTOR_STATE = {
    left: { baseKey: '', charKey: '', actorName: '', expr: null, pose: null, fadeTimer: null, enterTimer: null, fadeSeq: 0, bound: false },
    right: { baseKey: '', charKey: '', actorName: '', expr: null, pose: null, fadeTimer: null, enterTimer: null, fadeSeq: 0, bound: false },
  };
  const exprPreloadCache = new Map();
  const exprLoadedSet = new Set();
  const exprFailedSet = new Set();

  function getPortraitBasename(imgPath) {
    if (!imgPath) return '';
    const clean = String(imgPath).split('?')[0].split('#')[0];
    const idx = clean.lastIndexOf('/');
    return idx >= 0 ? clean.slice(idx + 1) : clean;
  }

  const EXPR_TO_BASE_MAP = {};
  Object.entries(ACTOR_EXPR_MAP).forEach(([baseName, variants]) => {
    Object.values(variants).forEach((url) => {
      EXPR_TO_BASE_MAP[getPortraitBasename(url)] = baseName;
    });
  });

  function normalizePortraitBaseKey(imgPath) {
    const file = getPortraitBasename(imgPath);
    if (!file) return '';
    return EXPR_TO_BASE_MAP[file] || file.replace(/_expr_[a-z0-9_]+(?=_v\d+\.[a-z]+$)/i, '');
  }

  function resolveActorExpressionImg(actor, exprKey) {
    if (!actor || !actor.img) return '';
    if (!exprKey) return actor.img;
    const baseName = normalizePortraitBaseKey(actor.img);
    const map = ACTOR_EXPR_MAP[baseName];
    if (!map) return actor.img;
    const candidate = map[exprKey];
    if (!candidate || exprFailedSet.has(candidate)) return actor.img;
    return candidate;
  }

  function preloadExprUrl(url) {
    if (!url || exprPreloadCache.has(url)) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { exprLoadedSet.add(url); exprFailedSet.delete(url); };
    img.onerror = () => { exprFailedSet.add(url); };
    img.src = url;
    exprPreloadCache.set(url, img);
  }

  function preloadTheaterExpressions(scene) {
    Object.values(ACTOR_EXPR_MAP).forEach((variants) => {
      Object.values(variants).forEach((url) => preloadExprUrl(url));
    });
    if (!scene) return;
    const scanBeat = (b, fallback) => {
      if (!b) return;
      const lActor = resolveActorVisual(b.left !== undefined ? b.left : (fallback ? fallback.left : null));
      const rActor = resolveActorVisual(b.right !== undefined ? b.right : (fallback ? fallback.right : null));
      if (lActor && b.leftExpr) {
        const u = resolveActorExpressionImg(lActor, b.leftExpr);
        if (u) preloadExprUrl(u);
      }
      if (rActor && b.rightExpr) {
        const u = resolveActorExpressionImg(rActor, b.rightExpr);
        if (u) preloadExprUrl(u);
      }
    };
    const beats = Array.isArray(scene.beats) ? scene.beats : [];
    const lastBeat = beats.length ? beats[beats.length - 1] : null;
    beats.forEach((b) => {
      scanBeat(b, null);
      if (Array.isArray(b.microChoices)) {
        b.microChoices.forEach((mc) => {
          if (Array.isArray(mc.replyBeats)) {
            mc.replyBeats.forEach((rb) => scanBeat(rb, b));
          }
        });
      }
    });
    if (Array.isArray(scene.choices)) {
      scene.choices.forEach((ch) => {
        if (Array.isArray(ch.afterBeats)) {
          ch.afterBeats.forEach((ab) => scanBeat(ab, lastBeat));
        }
      });
    }
  }

  function clearSideCrossfade(sideKey, opts = {}) {
    const st = TH_ACTOR_STATE[sideKey];
    if (!st) return;
    st.fadeSeq += 1;
    if (st.fadeTimer) {
      clearTimeout(st.fadeTimer);
      st.fadeTimer = null;
    }
    const currImg = $(`th-${sideKey}-img`);
    const prevImg = $(`th-${sideKey}-prev`);
    if (currImg) currImg.classList.remove('is-crossfading', 'is-crossfade-wait');
    if (prevImg && !(opts && opts.keepPrevVisible)) {
      prevImg.classList.remove('is-showing');
    }
  }

  function clearActorCrossfades() {
    clearSideCrossfade('left');
    clearSideCrossfade('right');
  }

  function clearSideEnter(sideKey) {
    const st = TH_ACTOR_STATE[sideKey];
    if (!st) return;
    if (st.enterTimer) {
      clearTimeout(st.enterTimer);
      st.enterTimer = null;
    }
    const wrap = $(sideKey === 'left' ? 'th-actor-left' : 'th-actor-right');
    if (wrap) wrap.classList.remove('is-entering');
  }

  function resetTheaterActors() {
    ['left', 'right'].forEach((sideKey) => {
      clearSideCrossfade(sideKey);
      clearSideEnter(sideKey);
      const wrap = $(sideKey === 'left' ? 'th-actor-left' : 'th-actor-right');
      const poseEl = $(`th-${sideKey}-pose`);
      if (poseEl) poseEl.classList.remove(...TH_ACTOR_POSE_CLASSES);
      if (wrap) {
        wrap.classList.remove('speaking', 'dimmed', 'is-talking', 'is-entering');
        wrap.classList.add('hidden');
      }
      const st = TH_ACTOR_STATE[sideKey];
      st.baseKey = '';
      st.charKey = '';
      st.actorName = '';
      st.expr = null;
      st.pose = null;
    });
  }

  function ensureActorImgHandlers(sideKey) {
    const st = TH_ACTOR_STATE[sideKey];
    if (!st || st.bound) return;
    const currImg = $(`th-${sideKey}-img`);
    const prevImg = $(`th-${sideKey}-prev`);
    if (!currImg) return;
    st.bound = true;
    currImg.addEventListener('error', () => {
      const failedSrc = currImg.getAttribute('src') || '';
      const baseSrc = currImg.dataset.baseSrc || '';
      if (failedSrc && failedSrc !== baseSrc) {
        exprFailedSet.add(failedSrc);
        clearSideCrossfade(sideKey);
        if (baseSrc) currImg.src = baseSrc;
      } else if (prevImg) {
        prevImg.classList.remove('is-showing');
      }
    });
    if (prevImg) {
      prevImg.addEventListener('error', () => {
        prevImg.classList.remove('is-showing');
      });
    }
  }

  function applyActorPose(sideKey, poseKey) {
    const poseEl = $(`th-${sideKey}-pose`);
    const st = TH_ACTOR_STATE[sideKey];
    if (!poseEl || !st) return;
    const validPose = (poseKey && TH_ACTOR_POSES.includes(poseKey)) ? poseKey : null;
    if (validPose && !TH_ONESHOT_POSES.has(validPose) && st.pose === validPose && poseEl.classList.contains(`pose-${validPose}`)) {
      return;
    }
    poseEl.classList.remove(...TH_ACTOR_POSE_CLASSES);
    if (!validPose) {
      st.pose = null;
      return;
    }
    if (TH_ONESHOT_POSES.has(validPose)) {
      void poseEl.offsetWidth;
    }
    poseEl.classList.add(`pose-${validPose}`);
    st.pose = validPose;
  }

  function applyTheaterActor(side, rawActor, isSpeaking, opts = {}) {
    const sideKey = side === 'right' ? 'right' : 'left';
    const wrap = $(sideKey === 'left' ? 'th-actor-left' : 'th-actor-right');
    const currImg = $(`th-${sideKey}-img`);
    const prevImg = $(`th-${sideKey}-prev`);
    const poseEl = $(`th-${sideKey}-pose`);
    if (!wrap || !currImg) return;
    ensureActorImgHandlers(sideKey);

    const st = TH_ACTOR_STATE[sideKey];
    const actor = resolveActorVisual(rawActor);
    if (!actor) {
      clearSideCrossfade(sideKey);
      clearSideEnter(sideKey);
      if (poseEl) poseEl.classList.remove(...TH_ACTOR_POSE_CLASSES);
      wrap.classList.remove('speaking', 'dimmed', 'is-talking');
      wrap.classList.add('hidden');
      st.baseKey = '';
      st.charKey = '';
      st.actorName = '';
      st.expr = null;
      st.pose = null;
      return;
    }

    const ck = inferCharKeyFromActor(actor);
    if (ck && G) recordMetChar(ck);

    const exprKey = opts && typeof opts.expr === 'string' ? opts.expr : null;
    const poseKey = opts && typeof opts.pose === 'string' ? opts.pose : null;
    const baseSrc = actor.img || '';
    const targetSrc = resolveActorExpressionImg(actor, exprKey);
    const nextBaseKey = normalizePortraitBaseKey(baseSrc);
    const nextName = String(actor.name || '');

    const wasVisible = !wrap.classList.contains('hidden');
    const sameBase = Boolean(st.baseKey && nextBaseKey && st.baseKey === nextBaseKey);
    const samePerson = wasVisible && (
      sameBase
      || Boolean(
        st.actorName && nextName && st.actorName === nextName
        && ((st.charKey && ck && st.charKey === ck)
          || nextName.includes('方源')
          || (G && G.heroName && nextName === G.heroName))
      )
    );

    const reducedMotion = Boolean(
      typeof window !== 'undefined' && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    wrap.classList.remove('hidden', 'speaking', 'dimmed');
    wrap.classList.add(isSpeaking ? 'speaking' : 'dimmed');
    if (!isSpeaking) wrap.classList.remove('is-talking');

    const prevDisplayedSrc = (currImg.classList.contains('is-crossfade-wait') && prevImg && prevImg.classList.contains('is-showing'))
      ? (prevImg.getAttribute('src') || '')
      : (currImg.getAttribute('src') || '');

    currImg.dataset.baseSrc = baseSrc;
    currImg.alt = nextName;

    if (samePerson) {
      if (targetSrc && prevDisplayedSrc && prevDisplayedSrc !== targetSrc && prevImg && !reducedMotion) {
        clearSideCrossfade(sideKey, { keepPrevVisible: true });
        const seq = ++st.fadeSeq;
        if (prevImg.getAttribute('src') !== prevDisplayedSrc) {
          prevImg.src = prevDisplayedSrc;
        }
        prevImg.classList.add('is-showing');
        currImg.classList.remove('is-crossfading', 'is-crossfade-wait');

        const beginFade = () => {
          if (st.fadeSeq !== seq) return;
          currImg.classList.remove('is-crossfade-wait', 'is-crossfading');
          void currImg.offsetWidth;
          currImg.classList.add('is-crossfading');
          st.fadeTimer = setTimeout(() => {
            st.fadeTimer = null;
            if (st.fadeSeq !== seq) return;
            currImg.classList.remove('is-crossfading');
            prevImg.classList.remove('is-showing');
          }, 200);
        };

        currImg.classList.add('is-crossfade-wait');
        currImg.src = targetSrc;
        if (currImg.complete && currImg.naturalWidth > 0) {
          beginFade();
        } else {
          const onLoad = () => {
            currImg.removeEventListener('load', onLoad);
            beginFade();
          };
          currImg.addEventListener('load', onLoad, { once: true });
        }
      } else {
        clearSideCrossfade(sideKey);
        if (targetSrc && currImg.getAttribute('src') !== targetSrc) {
          currImg.src = targetSrc;
        }
      }
    } else {
      clearSideCrossfade(sideKey);
      if (targetSrc && currImg.getAttribute('src') !== targetSrc) {
        currImg.src = targetSrc;
      }
      if (!reducedMotion) {
        clearSideEnter(sideKey);
        void wrap.offsetWidth;
        wrap.classList.add('is-entering');
        st.enterTimer = setTimeout(() => {
          st.enterTimer = null;
          wrap.classList.remove('is-entering');
        }, 280);
      } else {
        clearSideEnter(sideKey);
      }
    }

    applyActorPose(sideKey, poseKey);

    st.baseKey = nextBaseKey;
    st.charKey = ck;
    st.actorName = nextName;
    st.expr = exprKey;
  }

  window.GzrTheaterActor = {
    apply: applyTheaterActor,
    resolveExpr: resolveActorExpressionImg,
    preload: preloadTheaterExpressions,
    clearCrossfades: clearActorCrossfades,
    reset: resetTheaterActors,
    exprMap: ACTOR_EXPR_MAP,
    poses: TH_ACTOR_POSES.slice(),
    state: TH_ACTOR_STATE,
  };

  /* 剧场水墨冲击资源表（Codex 新贴图落盘并通过美术质检后将 slapSweep/fistShock 填为路径即可零改逻辑切换，未落盘前零 404 安全兜底） */
  const TH_VFX_ASSETS = {
    moonSlash: `${D.ART}/vfx/vfx_moonblade_slash_v01.png`,
    shatterCrack: `${D.ART}/vfx/vfx_refine_backlash_crack_v01.png`,
    slapSweep: `${D.ART}/vfx/vfx_ink_slap_sweep_v01.png`,
    fistShock: `${D.ART}/vfx/vfx_fist_shockwave_v01.png`,
  };
  const TH_RESERVED_TABLEAU_CG = {
    sunsetCliff: `${D.ART}/events/event_sunset_cliff_standoff_v01.png`,
    cicadaMidnight: `${D.ART}/events/event_cicada_awakening_midnight_v01.png`,
    gaowanMoonblade: `${D.ART}/events/event_gaowan_alley_moonblade_v01.png`,
    yearendShatterJade: `${D.ART}/events/event_yearend_shatter_jade_v01.png`,
    bloodSkullRefinement: `${D.ART}/events/event_blood_skull_refinement_v01.png`,
  };
  const TH_STAGE_FX_CLASSES = [
    'fx-shake', 'fx-flash', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy', 'fx-shake-subtle',
    'fx-bg-press', 'fx-bg-zoom',
  ];
  const TH_ACTOR_FX_CLASSES = [
    'fx-actor-lunge-r', 'fx-actor-lunge-backhand', 'fx-actor-recoil-r', 'fx-actor-slump-r',
    'fx-actor-approach-r', 'fx-actor-tremble', 'fx-actor-slash-r', 'fx-actor-heavy-rush',
    'fx-actor-knockback',
  ];
  let thFxTimers = [];

  function scheduleThFx(delayMs, fn) {
    const id = setTimeout(() => {
      thFxTimers = thFxTimers.filter((t) => t !== id);
      if (TH.open) fn();
    }, delayMs);
    thFxTimers.push(id);
    return id;
  }

  function clearStageFx(opts = {}) {
    thFxTimers.forEach((id) => clearTimeout(id));
    thFxTimers = [];
    if (!opts || !opts.preserveCrossfade) {
      clearActorCrossfades();
    }
    const st = $('th-stage');
    if (st) st.classList.remove(...TH_STAGE_FX_CLASSES);
    ['th-actor-left', 'th-actor-right'].forEach((id) => {
      const el = $(id);
      if (el) el.classList.remove(...TH_ACTOR_FX_CLASSES);
    });
    const layer = $('th-fx-layer');
    if (layer) layer.replaceChildren();
  }

  function restartClass(el, cls, clearOthers = null) {
    if (!el) return;
    if (clearOthers) el.classList.remove(...clearOthers);
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function appendThFxNode(cls, innerHtml = '', removeAfterMs = 0) {
    const layer = $('th-fx-layer');
    if (!layer) return null;
    const el = document.createElement('div');
    el.className = cls;
    if (innerHtml) el.innerHTML = innerHtml;
    layer.appendChild(el);
    if (removeAfterMs > 0) {
      scheduleThFx(removeAfterMs, () => { if (el.parentNode) el.remove(); });
    }
    return el;
  }

  function buildSlapInkVisual() {
    if (TH_VFX_ASSETS.slapSweep) {
      return `<img src="${TH_VFX_ASSETS.slapSweep}" alt="" />`;
    }
    return `<svg viewBox="0 0 420 260" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M24 218 C118 170, 232 98, 392 42 C328 84, 224 148, 86 226 Z" fill="#16110e" fill-opacity="0.88"/>
      <path d="M36 202 C132 152, 248 88, 404 34 C336 74, 230 132, 92 208 Z" fill="#b84232" fill-opacity="0.72"/>
      <path d="M62 184 C154 134, 266 78, 396 36 C324 72, 222 122, 108 188 Z" fill="#f3e6cb" fill-opacity="0.92"/>
      <path d="M18 176 C106 132, 212 80, 336 32" stroke="#18120f" stroke-width="5" stroke-linecap="round" stroke-opacity="0.76"/>
      <path d="M92 232 C186 184, 286 126, 392 78" stroke="#d5b173" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.72"/>
    </svg>`;
  }

  function triggerStageFx(fx) {
    clearStageFx({ preserveCrossfade: true });
    const st = $('th-stage');
    if (!st || !fx) return;
    const leftActor = $('th-actor-left');
    const rightActor = $('th-actor-right');
    const leftVisible = leftActor && !leftActor.classList.contains('hidden');
    const rightVisible = rightActor && !rightActor.classList.contains('hidden');
    void st.offsetWidth;

    if (fx === 'shake') {
      st.classList.add('fx-shake');
      playAudio('fx_shake');
      return;
    }
    if (fx === 'flash') {
      st.classList.add('fx-flash');
      playAudio('fx_flash');
      return;
    }

    if (fx === 'slap_double') {
      /* 0ms 正手耳光 */
      if (leftVisible) restartClass(leftActor, 'fx-actor-lunge-r', TH_ACTOR_FX_CLASSES);
      appendThFxNode('th-fx-slap', buildSlapInkVisual(), 340);
      appendThFxNode('th-fx-flash-snap', '', 140);
      restartClass(st, 'fx-shake-x', ['fx-shake', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy']);
      if (rightVisible) restartClass(rightActor, 'fx-actor-recoil-r', TH_ACTOR_FX_CLASSES);
      playAudio('fx_slap');

      /* 540ms 反手耳光 */
      scheduleThFx(540, () => {
        if (leftVisible) restartClass(leftActor, 'fx-actor-lunge-backhand', TH_ACTOR_FX_CLASSES);
        appendThFxNode('th-fx-slap is-backhand', buildSlapInkVisual(), 340);
        appendThFxNode('th-fx-flash-snap', '', 140);
        restartClass(st, 'fx-shake-x', ['fx-shake', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy']);
        if (rightVisible) restartClass(rightActor, 'fx-actor-slump-r', TH_ACTOR_FX_CLASSES);
        playAudio('fx_slap');
      });
      return;
    }

    if (fx === 'choke_press') {
      st.classList.add('fx-bg-press');
      appendThFxNode('th-vignette-press');
      if (leftVisible) restartClass(leftActor, 'fx-actor-approach-r', TH_ACTOR_FX_CLASSES);
      if (rightVisible) restartClass(rightActor, 'fx-actor-tremble', TH_ACTOR_FX_CLASSES);
      playAudio('fx_choke_pulse');
      return;
    }

    if (fx === 'slash_moon') {
      if (leftVisible) restartClass(leftActor, 'fx-actor-slash-r', TH_ACTOR_FX_CLASSES);
      appendThFxNode('th-fx-moon-slash', `<img src="${TH_VFX_ASSETS.moonSlash}" alt="" />`, 420);
      appendThFxNode('th-fx-flash-cold', '', 180);
      restartClass(st, 'fx-shake-diag', ['fx-shake', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy']);
      if (rightVisible) restartClass(rightActor, 'fx-actor-recoil-r', TH_ACTOR_FX_CLASSES);
      playAudio('fx_slash', { dao: 'moon', vfx: 'moon' });
      return;
    }

    if (fx === 'heavy_hit') {
      const shockSrc = TH_VFX_ASSETS.fistShock || TH_VFX_ASSETS.shatterCrack;
      if (leftVisible) restartClass(leftActor, 'fx-actor-heavy-rush', TH_ACTOR_FX_CLASSES);
      appendThFxNode('th-fx-shockwave', `<img src="${shockSrc}" alt="" />`, 420);
      appendThFxNode('th-fx-flash-snap', '', 150);
      restartClass(st, 'fx-shake-heavy', ['fx-shake', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy']);
      if (rightVisible) restartClass(rightActor, 'fx-actor-knockback', TH_ACTOR_FX_CLASSES);
      playAudio('fx_heavy_hit', { dao: 'strength', big: true });
      playAudio('fx_shake');
      return;
    }

    if (fx === 'pressure_zoom') {
      st.classList.add('fx-bg-zoom');
      restartClass(st, 'fx-shake-subtle', ['fx-shake', 'fx-shake-subtle']);
      appendThFxNode('th-vignette-pressure');
      playAudio('fx_choke_pulse');
      return;
    }

    if (fx === 'shatter_flash') {
      appendThFxNode('th-fx-shatter-crack', `<img src="${TH_VFX_ASSETS.shatterCrack}" alt="" />`, 620);
      appendThFxNode('th-fx-flash-shatter', '', 540);
      restartClass(st, 'fx-shake-heavy', ['fx-shake', 'fx-shake-x', 'fx-shake-diag', 'fx-shake-heavy']);
      playAudio('fx_flash');
      playAudio('fx_shake');
    }
  }
  window.GzrTheaterFx = {
    trigger: triggerStageFx,
    clear: clearStageFx,
    assets: TH_VFX_ASSETS,
    reservedCg: TH_RESERVED_TABLEAU_CG,
  };

  /* ==================== 3-LAYER SONG-INK TIME & TRAVEL TRANSITIONS ==================== */
  const TIME_TRANS_ASSETS = {
    inkMist: `${D.ART}/ui/ui_ink_mist_curtain_v01.png`,
    sundial: `${D.ART}/ui/ui_sundial_moon_medallion_v01.png`,
    rainPassage: `${D.ART}/events/event_time_passage_rain_v01.png`,
  };
  let thTimeCardSeq = 0;
  let mapDayState = { seq: 0, timers: [] };

  function isMinimalTransPace() {
    return Boolean(META && META.settings && META.settings.transPace === 'minimal');
  }

  function inferTimeCardMode(card) {
    if (card && (card.mode === 'night' || card.mode === 'days' || card.mode === 'season')) {
      return card.mode;
    }
    const span = String((card && card.span) || '');
    if (/夜|更|子时|丑时|寅时|拂晓|晨/.test(span)) return 'night';
    if (/月|季|春|夏|秋|冬|载|年/.test(span)) return 'season';
    return 'days';
  }

  function clearTheaterTimeCard() {
    thTimeCardSeq += 1;
    if (TH.timeCardState && Array.isArray(TH.timeCardState.timers)) {
      TH.timeCardState.timers.forEach((id) => clearTimeout(id));
      TH.timeCardState.timers = [];
    }
    TH.timeCardActive = false;
    TH.timeCardState = null;
    const curtain = $('th-time-curtain');
    if (curtain) {
      curtain.classList.add('hidden');
      curtain.classList.remove('is-active', 'is-exiting', 'is-skipping', 'is-minimal', 'is-night');
      curtain.setAttribute('aria-hidden', 'true');
    }
  }

  function showTheaterTimeCard(card, onMidpointSwap, onDone) {
    clearTheaterTimeCard();
    const curtain = $('th-time-curtain');
    if (!card || typeof card !== 'object' || !curtain) {
      if (onMidpointSwap) onMidpointSwap();
      if (onDone) onDone();
      return false;
    }

    const minimal = isMinimalTransPace();
    const mode = inferTimeCardMode(card);
    const span = sanitizeDisplayText(card.span || '光阴流转');
    const place = sanitizeDisplayText(card.place || '');
    const note = sanitizeDisplayText(card.note || '');
    const sfx = card.sfx || (mode === 'night' ? 'night_bell' : 'ink_wipe');
    const rotDeg = mode === 'night' ? '18deg' : (mode === 'season' ? '90deg' : '48deg');
    const totalMs = minimal ? 520 : 1350;
    const enterMs = minimal ? 110 : 240;
    const holdEndMs = minimal ? 360 : 980;

    const spanEl = $('th-tc-span');
    const placeEl = $('th-tc-place');
    const noteEl = $('th-tc-note');
    if (spanEl) spanEl.textContent = span;
    if (placeEl) {
      placeEl.textContent = place;
      placeEl.classList.toggle('hidden', !place);
    }
    if (noteEl) {
      noteEl.textContent = note;
      noteEl.classList.toggle('hidden', !note);
    }

    curtain.style.setProperty('--tc-rot', rotDeg);
    curtain.style.setProperty('--tc-total-ms', `${totalMs}ms`);
    curtain.style.setProperty('--tc-hold-ms', `${Math.max(220, holdEndMs - 140)}ms`);
    curtain.classList.remove('hidden', 'is-active', 'is-exiting', 'is-skipping', 'is-minimal', 'is-night');
    if (mode === 'night') curtain.classList.add('is-night');
    if (minimal) curtain.classList.add('is-minimal');
    curtain.setAttribute('aria-hidden', 'false');
    void curtain.offsetWidth;
    curtain.classList.add('is-active');

    playAudio(sfx);

    const seq = ++thTimeCardSeq;
    const state = {
      seq,
      timers: [],
      swapped: false,
      finished: false,
      skipping: false,
      mode,
      minimal,
      totalMs,
      runSwapOnce() {
        if (state.swapped || state.seq !== thTimeCardSeq) return;
        state.swapped = true;
        if (onMidpointSwap) onMidpointSwap();
      },
      runDoneOnce() {
        if (state.finished || state.seq !== thTimeCardSeq) return;
        state.finished = true;
        TH.timeCardActive = false;
        if (onDone) onDone();
      },
    };
    TH.timeCardActive = true;
    TH.timeCardState = state;

    const pushTimer = (delay, fn) => {
      const id = setTimeout(() => {
        state.timers = state.timers.filter((t) => t !== id);
        if (state.seq !== thTimeCardSeq) return;
        fn();
      }, delay);
      state.timers.push(id);
      return id;
    };

    pushTimer(enterMs, () => {
      state.runSwapOnce();
    });
    pushTimer(holdEndMs, () => {
      curtain.classList.add('is-exiting');
    });
    pushTimer(totalMs, () => {
      state.runSwapOnce();
      curtain.classList.add('hidden');
      curtain.classList.remove('is-active', 'is-exiting', 'is-skipping');
      curtain.setAttribute('aria-hidden', 'true');
      if (TH.timeCardState === state) TH.timeCardState = null;
      state.runDoneOnce();
    });
    return true;
  }

  function skipTheaterTimeCard() {
    if (!TH.timeCardActive || !TH.timeCardState) return false;
    const state = TH.timeCardState;
    if (state.skipping) return false;
    state.skipping = true;
    state.timers.forEach((id) => clearTimeout(id));
    state.timers = [];

    // Ensure bg/flow swap and line start immediately so subsequent clicks are never eaten
    state.runSwapOnce();
    state.runDoneOnce();

    const curtain = $('th-time-curtain');
    if (curtain) {
      curtain.classList.remove('is-exiting');
      curtain.classList.add('is-skipping');
      const seq = state.seq;
      const hideId = setTimeout(() => {
        if (seq !== thTimeCardSeq) return;
        curtain.classList.add('hidden');
        curtain.classList.remove('is-active', 'is-exiting', 'is-skipping');
        curtain.setAttribute('aria-hidden', 'true');
        if (TH.timeCardState === state) TH.timeCardState = null;
      }, 160);
      state.timers.push(hideId);
    } else if (TH.timeCardState === state) {
      TH.timeCardState = null;
    }
    return true;
  }

  function clearMapDayTransition() {
    mapDayState.seq += 1;
    mapDayState.timers.forEach((id) => clearTimeout(id));
    mapDayState.timers = [];
    const veil = $('map-day-veil');
    if (veil) veil.classList.remove('is-active');
    $('hud-day')?.classList.remove('is-day-flip');
    $('hud-stones')?.closest?.('details.hud-reading')?.classList.remove('is-day-stipend');
    $('hud-hp')?.closest?.('details.hud-reading')?.classList.remove('is-day-hunger');
    $('mini-aperture-panel')?.classList.remove('is-day-hunger');
  }

  function playMapDayTransition(oldDay, newDay, reason = '光阴流转', opts = {}) {
    clearMapDayTransition();
    const veil = $('map-day-veil');
    if (!veil) return 0;

    const seq = ++mapDayState.seq;
    const minimal = isMinimalTransPace();
    const fromD = Number.isFinite(Number(oldDay)) ? Number(oldDay) : Math.max(1, (G ? G.day : 1) - 1);
    const toD = Number.isFinite(Number(newDay)) ? Number(newDay) : (G ? G.day : fromD + 1);
    const totalDays = Math.max(1, Number(opts.totalDays) || Math.max(1, toD - fromD));
    const durationMs = Number(opts.durationMs) || (minimal ? 360 : (totalDays > 1 ? 1150 : 850));

    veil.style.setProperty('--day-veil-ms', `${durationMs}ms`);
    veil.style.setProperty('--day-dial-rot', totalDays > 1 ? '84deg' : '42deg');

    const textEl = $('map-day-text');
    const cleanReason = sanitizeDisplayText(reason || '光阴流转');
    const pushTimer = (delay, fn) => {
      const id = setTimeout(() => {
        mapDayState.timers = mapDayState.timers.filter((t) => t !== id);
        if (mapDayState.seq !== seq) return;
        fn();
      }, delay);
      mapDayState.timers.push(id);
      return id;
    };

    if (textEl) {
      if (totalDays > 1) {
        const steps = Math.min(totalDays, minimal ? 3 : 8);
        const rollSpan = Math.round(durationMs * 0.44);
        textEl.textContent = `第 ${fromD} 日 … 第 ${fromD} 日（越 ${totalDays} 日）`;
        for (let i = 1; i <= steps; i += 1) {
          const val = i === steps ? toD : Math.min(toD, fromD + Math.round((totalDays * i) / steps));
          pushTimer(Math.round((rollSpan * i) / steps), () => {
            textEl.textContent = `第 ${fromD} 日 … 第 ${val} 日（越 ${totalDays} 日）`;
          });
        }
      } else {
        textEl.textContent = `第 ${fromD} 日 → 第 ${toD} 日 · ${cleanReason}`;
      }
    }

    void veil.offsetWidth;
    veil.classList.add('is-active');

    const dayReadout = $('hud-day');
    if (dayReadout) {
      restartClass(dayReadout, 'is-day-flip');
      pushTimer(300, () => dayReadout.classList.remove('is-day-flip'));
    }
    if (opts.gotStipend) {
      const stonesWrap = $('hud-stones')?.closest?.('details.hud-reading');
      if (stonesWrap) {
        restartClass(stonesWrap, 'is-day-stipend');
        pushTimer(640, () => stonesWrap.classList.remove('is-day-stipend'));
      }
    }
    if (opts.hitHunger) {
      const hpWrap = $('hud-hp')?.closest?.('details.hud-reading');
      const miniAp = $('mini-aperture-panel');
      if (hpWrap) {
        restartClass(hpWrap, 'is-day-hunger');
        pushTimer(640, () => hpWrap.classList.remove('is-day-hunger'));
      }
      if (miniAp && !miniAp.classList.contains('hidden')) {
        restartClass(miniAp, 'is-day-hunger');
        pushTimer(640, () => miniAp.classList.remove('is-day-hunger'));
      }
    }

    pushTimer(durationMs + 40, () => {
      veil.classList.remove('is-active');
    });
    return durationMs;
  }

  function clearMapTravelTransition() { W.clearTravel(); }

  function playMapTravelTransition(fromNodeId, toNodeId) {
    if (!W.teleportTo(toNodeId, { notify: false })) return false;
    delete G.worldPosition;
    return true;
  }

  window.GzrTimeFx = {
    showTimeCard: showTheaterTimeCard,
    skipTimeCard: skipTheaterTimeCard,
    clearTimeCard: clearTheaterTimeCard,
    playDayVeil: playMapDayTransition,
    clearDayVeil: clearMapDayTransition,
    playTravel: playMapTravelTransition,
    clearTravel: clearMapTravelTransition,
    assets: TIME_TRANS_ASSETS,
  };

  function scrollTheaterFlowBottom(focusTarget = null) {
    const inner = $('th-box-inner');
    if (!inner) return;
    const syncNow = () => {
      inner.scrollTop = inner.scrollHeight;
      if (focusTarget && typeof focusTarget.getBoundingClientRect === 'function' && inner.contains(focusTarget)) {
        const innerRect = inner.getBoundingClientRect();
        const targetRect = focusTarget.getBoundingClientRect();
        if (innerRect.height > 0 && targetRect.height > 0) {
          if (targetRect.bottom > innerRect.bottom) {
            inner.scrollTop = Math.min(inner.scrollHeight - inner.clientHeight, inner.scrollTop + (targetRect.bottom - innerRect.bottom) + 8);
          } else if (targetRect.top < innerRect.top) {
            inner.scrollTop = Math.max(0, inner.scrollTop - (innerRect.top - targetRect.top) - 8);
          }
        }
      }
      inner.scrollLeft = 0;
      const boxEl = $('th-box');
      if (boxEl) boxEl.scrollLeft = 0;
      const stEl = $('th-stage');
      if (stEl) stEl.scrollLeft = 0;
      if (typeof inner._syncScrollFade === 'function') inner._syncScrollFade();
    };
    requestAnimationFrame(() => requestAnimationFrame(syncNow));
  }

  function cleanTheaterSpeakerName(rawName = '', speaker = '') {
    if (!rawName || speaker === 'narrator' || speaker === 'inner') return '';
    let name = String(rawName).replace('古月方源', G.heroName).trim();
    if (name.startsWith('族长 · ')) return name.slice('族长 · '.length).trim();
    const sep = name.indexOf(' · ');
    if (sep > 0) name = name.slice(0, sep).trim();
    return name;
  }

  function renderTheaterFlowHistory(maxPast = 2) {
    const wrap = $('th-history');
    if (!wrap) return;
    wrap.replaceChildren();
    const recent = TH.flowBeats.slice(-maxPast);
    recent.forEach((b, idx) => {
      const dist = recent.length - idx;
      const item = document.createElement('article');
      item.className = `th-flow-item is-past-${Math.min(dist, 3)}`
        + (b.speaker === 'narrator' ? ' is-narrator' : '')
        + (b.speaker === 'inner' ? ' is-inner' : '');
      if (b.name) {
        const who = document.createElement('div');
        who.className = 'th-flow-who';
        who.textContent = b.name;
        item.append(who);
      }
      const p = document.createElement('p');
      p.className = 'th-flow-txt';
      p.textContent = b.text;
      item.append(p);
      wrap.append(item);
    });
  }

  function archiveActiveBeatToFlow() {
    if (!TH.activeBeat || !TH.activeBeat.text) return;
    TH.flowBeats.push(TH.activeBeat);
    TH.activeBeat = null;
  }

  function clearTheaterFlow() {
    TH.flowBeats = [];
    TH.activeBeat = null;
    $('th-history')?.replaceChildren();
  }

  function resolveBeatVisualKey(beat, fallbackBg) {
    const isBlack = Boolean(beat && (beat.lens === 'black' || beat.bg === null));
    const lens = isBlack ? 'black' : (beat && beat.lens === 'tableau' ? 'tableau' : 'stage');
    const bg = isBlack ? '__black__' : ((beat && beat.bg) || fallbackBg || (TH.scene && TH.scene.bg) || '');
    return { bg, lens, isBlack };
  }

  function setTheaterPhase(phase) {
    TH.phase = phase;
    $('th-box').dataset.phase = phase;
    const choicesEl = $('th-choices');
    choicesEl.classList.add('hidden');
    choicesEl.classList.remove('is-awaiting-type');
    choicesEl.removeAttribute('aria-hidden');
    choicesEl.replaceChildren();
    $('th-speaker-badge').hidden = true;
    $('th-current').className = 'th-current';
    $('th-renzu-film').classList.add('hidden');
    $('th-seal').classList.remove('stamped');
    const next = $('th-next-btn');
    next.classList.remove('hidden', 'is-awaiting-type');
    next.textContent = '续卷 ▸';
    next.setAttribute('aria-label', '继续剧情');
  }

  function renderSpokenLine(beat, speaker, name, text, onComplete) {
    archiveActiveBeatToFlow();
    renderTheaterFlowHistory(2);
    const badge = $('th-speaker-badge');
    const cur = $('th-current');
    const cleanName = cleanTheaterSpeakerName(name, speaker);
    cur.className = 'th-current'
      + (speaker === 'narrator' ? ' is-narrator' : '')
      + (speaker === 'inner' ? ' is-inner' : '');
    badge.hidden = !cleanName;
    badge.classList.toggle('inner', speaker === 'inner');
    badge.textContent = cleanName;
    applyTheaterActor('left', beat.left, speaker === 'left' || speaker === 'inner', {
      expr: beat.leftExpr || null,
      pose: beat.leftPose || null,
    });
    applyTheaterActor('right', beat.right, speaker === 'right', {
      expr: beat.rightExpr || null,
      pose: beat.rightPose || null,
    });
    if (speaker === 'inner') playAudio('whisper');
    if (beat.sfx) playAudio(beat.sfx);
    if (beat.mood) setAudioMood(beat.mood);
    TH.activeBeat = { speaker, name: cleanName, text };
    pushBacklog(cleanName || (speaker === 'inner' ? G.heroName : '旁白'), text);
    startTypewriter(text, speaker === 'inner', () => {
      if (onComplete) onComplete();
      scrollTheaterFlowBottom();
    }, { talkingSide: (speaker === 'left' || speaker === 'right') ? speaker : null });
  }

  function focusTheaterAction(action) {
    const current = document.activeElement;
    if ($('th-backlog').open || !$('th-menu-actions').hidden) return;
    if (current === $('th-stage') || current === $('theater-modal') || $('th-box').contains(current)) {
      action?.focus({ preventScroll: true });
    }
  }

  function formatEffectSummary(ef = {}) {
    if (!ef) return '';
    const parts = [];
    if (ef.stones) parts.push(`元石 ${ef.stones > 0 ? '+' : ''}${ef.stones}`);
    if (ef.merit) parts.push(`族功 ${ef.merit > 0 ? '+' : ''}${ef.merit}`);
    if (ef.wall) parts.push(`窍壁 +${ef.wall}%`);
    if (ef.infamy) parts.push(`恶名 ${ef.infamy > 0 ? '+' : ''}${ef.infamy}`);
    if (ef.praise) parts.push(`市井民望 ${ef.praise > 0 ? '+' : ''}${ef.praise}`);
    if (ef.fullHeal) parts.push('气血回满 · 起手护盾 +150');
    if (ef.feedBuff) parts.push(`养蛊精纯 +${Math.round(ef.feedBuff * 100)}%`);
    const g1 = ef.addGu ? mapLegacyGuId(ef.addGu) : null;
    const g2 = ef.addGu2 ? mapLegacyGuId(ef.addGu2) : null;
    if (g1 && D.GU_DB[g1]) parts.push(`得【${D.GU_DB[g1].name}】`);
    if (g2 && D.GU_DB[g2]) parts.push(`得【${D.GU_DB[g2].name}】`);
    [ef.addItem, ef.addItem2, ef.addItem3].forEach((id) => {
      if (id && D.ITEMS[id]) parts.push(`得【${D.ITEMS[id].name}】`);
    });
    if (ef.ascendClassA) parts.push('空窍蜕变甲等九成');
    return parts.join(' · ');
  }

  function inventorySnapshot() {
    return { stones: G.stones, merit: G.merit, infamy: G.infamy, wall: G.wall,
      gu: [...G.guBag], items: { ...G.items } };
  }

  function inventoryChanges(before) {
    const parts = [];
    const signed = n => n > 0 ? `+${n}` : String(n);
    for (const [key, label] of [['stones', '元石'], ['merit', '族功'], ['infamy', '恶名'], ['wall', '窍壁']]) {
      const delta = G[key] - before[key];
      if (delta) parts.push(`${label} ${signed(delta)}${key === 'wall' ? '%' : ''}`);
    }
    for (const id of G.guBag) if (!before.gu.includes(id)) parts.push(`得【${D.GU_DB[id].name}】`);
    for (const id of new Set([...Object.keys(G.items), ...Object.keys(before.items)])) {
      const delta = (G.items[id] || 0) - (before.items[id] || 0);
      if (delta && D.ITEMS[id]) parts.push(`${D.ITEMS[id].name} ${signed(delta)}`);
    }
    return parts;
  }

  let purseFrame = 0;
  function updateTheaterPurse() {
    const before = TH.inventory;
    TH.inventory = inventorySnapshot();
    const changes = before ? inventoryChanges(before) : [];
    if (!changes.length) return;
    const purse = $('th-purse');
    const total = $('th-stone-total');
    const gain = $('th-gain');
    purse.hidden = false;
    gain.textContent = changes.join(' · ');
    clearTimeout(TH.gainTimer);
    TH.gainTimer = setTimeout(() => { gain.textContent = ''; }, 4200);
    cancelAnimationFrame(purseFrame);
    const start = before.stones;
    const end = G.stones;
    total.textContent = end;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Carry the receipt from the dialogue folio to its persistent balance.
    const folio = $('th-box').getBoundingClientRect();
    const target = gain.getBoundingClientRect();
    const x = folio.left + folio.width * .35 - target.left;
    const y = folio.top - target.bottom;
    gain.getAnimations().forEach(animation => animation.cancel());
    gain.animate([
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.93)` },
      { opacity: 1, offset: .24 },
      { opacity: 1, transform: 'none' },
    ], { duration: 600, easing: 'ease-out' });
    if (start === end) return;
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / 520);
      total.textContent = Math.round(start + (end - start) * t);
      if (t < 1) purseFrame = requestAnimationFrame(tick);
    };
    purseFrame = requestAnimationFrame(tick);
  }

  function settleStoryBeat(beat) {
    const entry = beat.settlement;
    if (!entry || G.claimedSceneRewards[entry.id]) return;
    if (entry.id === 'caravan_sell_toad' && G.flags && G.flags.did_canon_toad_gamble) {
      G.claimedSceneRewards[entry.id] = true;
      return;
    }
    const effect = { ...entry.effect };
    let creditNote = '';
    if (entry.creditKey) {
      G.storyCredit ||= {};
      if (effect.stones < -G.stones) {
        const owed = -effect.stones - G.stones;
        G.storyCredit[entry.creditKey] = owed;
        effect.stones = -G.stones;
        creditNote = `余款 ${owed} 石记账`;
      } else if (effect.stones > 0 && G.storyCredit[entry.creditKey]) {
        const owed = G.storyCredit[entry.creditKey];
        effect.stones -= owed;
        delete G.storyCredit[entry.creditKey];
        creditNote = `抵清赊款 ${owed} 石`;
      }
    }
    G.claimedSceneRewards[entry.id] = true;
    applyEventEffect(effect);
    const detail = [formatEffectSummary(effect), creditNote].filter(Boolean).join(' · ');
    addLog(`${beat.speakerName || TH.scene.title}（${detail}）`, 'fate');
    renderAll();
    saveGame(true);
  }

  function renderVerdictWithDelta(el, text, delta) {
    el.textContent = '';
    const line = document.createElement('span');
    line.textContent = folioText(text);
    el.append(line);
    if (delta) {
      const note = document.createElement('span');
      note.className = 'verdict-delta';
      note.textContent = delta;
      el.append(note);
    }
  }

  function renderTheaterChoices(choices, dataKey, select, opts = {}) {
    const list = $('th-choices');
    const phase = TH.phase;
    const awaitType = Boolean(opts && opts.awaitType);
    list.replaceChildren();
    for (const [index, choice] of choices.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-btn';
      button.dataset[dataKey] = index;
      button.disabled = Boolean(choice.reqStones && G.stones < choice.reqStones);
      const hint = document.createElement('span');
      hint.className = 'th-key-hint';
      hint.textContent = String(index + 1);
      const title = document.createElement('strong');
      title.className = 'ct';
      title.textContent = folioText(choice.title);
      button.append(hint, title);
      if (choice.reqStones) {
        const detail = document.createElement('span');
        detail.className = 'cd';
        detail.textContent = button.disabled ? `需 ${choice.reqStones} 元石 · 不足` : `耗 ${choice.reqStones} 元石`;
        button.append(detail);
      }
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        if (list.classList.contains('is-awaiting-type')) return;
        if (TH.open && TH.phase === phase && !button.disabled) select(choice, index);
      });
      list.append(button);
    }
    list.classList.remove('hidden');
    $('th-next-btn').classList.add('hidden');
    if (awaitType) {
      list.classList.add('is-awaiting-type');
      list.setAttribute('aria-hidden', 'true');
    } else {
      list.classList.remove('is-awaiting-type');
      list.removeAttribute('aria-hidden');
      focusTheaterAction(list.querySelector('button:not(:disabled)'));
      scrollTheaterFlowBottom(list.lastElementChild);
    }
  }

  function cleanupTheaterRitual() {
    if (typeof TH.ritualCleanup === 'function') {
      const fn = TH.ritualCleanup;
      TH.ritualCleanup = null;
      fn();
    }
  }

  function applyTheaterLens(beat, fallbackBg, preserveFlow = false) {
    const bgEl = $('th-bg');
    const stageEl = $('th-stage');
    if (!bgEl) return;
    const { bg, lens, isBlack } = resolveBeatVisualKey(beat, fallbackBg);
    if (stageEl) stageEl.dataset.lens = lens;

    const prevBg = TH.lastRenderedBg || TH.currentBg || '';
    const prevLens = TH.lastRenderedLens || '';
    const hadPrev = prevBg !== '' || prevLens !== '';
    const bgChanged = hadPrev && bg !== prevBg;
    const tableauCrossed = hadPrev && (
      lens === 'tableau' || lens === 'black'
      || prevLens === 'tableau' || prevLens === 'black'
    );
    if (!preserveFlow && (bgChanged || tableauCrossed)) {
      clearTheaterFlow();
    }
    TH.currentBg = bg;
    TH.lastRenderedBg = bg;
    TH.lastRenderedLens = lens;

    if (isBlack) {
      bgEl.style.opacity = '0';
      return;
    }
    const src = bg;
    if (src && bgEl.getAttribute('src') !== src) {
      const revealBg = () => {
        if (bgEl.getAttribute('src') !== src) return;
        requestAnimationFrame(() => { bgEl.style.opacity = ''; });
      };
      bgEl.style.transition = 'none';
      bgEl.style.opacity = '0.16';
      bgEl.onload = revealBg;
      bgEl.onerror = revealBg;
      bgEl.src = src;
      void bgEl.offsetWidth;
      bgEl.style.transition = '';
      if (bgEl.complete && bgEl.naturalWidth > 0) revealBg();
    } else {
      bgEl.style.opacity = '';
    }
  }

  function finishAndAdvanceRitual() {
    cleanupTheaterRitual();
    TH.beatIdx += 1;
    if (TH.beatIdx >= TH.scene.beats.length) renderTheaterFinalDecision();
    else renderTheaterBeat();
  }

  /* ==================== 4 TACTILE MICRO-INTERACTIONS (宋版无框极简 · 720p 防裁切) ==================== */
  function mountTheaterRitual(ritualKey, beat) {
    if (ritualKey === 'refine_moonlight' || ritualKey === 'cicada_refine_dual') {
      mountRefineMoonlightRitual(beat);
    } else if (ritualKey === 'gamble_stone' || ritualKey === 'gamble_purple_stone') {
      mountGambleStoneRitual(beat);
    } else if (ritualKey === 'bamboo_gentleman' || ritualKey === 'bamboo_lie_detector') {
      mountBambooGentlemanRitual(beat);
    } else if (ritualKey === 'blood_skull_ascend' || ritualKey === 'blood_skull_ascend_throw') {
      mountBloodSkullAscendRitual(beat);
    }
  }

  // Ritual 1: Act 1 Canon Order — Subdue Liquor Worm (5-rank Flower Wine backlash -> Cicada wakes!) -> Instant Moonlight Gu
  function mountRefineMoonlightRitual() {
    cleanupTheaterRitual();
    setTheaterPhase('ritual');
    $('th-next-btn').classList.add('hidden');
    const list = $('th-choices');
    list.replaceChildren();

    const liquorImg = (D.GU_DB.liquor && D.GU_DB.liquor.img) || `${D.ART}/gu_specimens/gu_liquor_worm_v01.png`;
    const cicadaImg = (D.GU_DB.cicada_dormant && D.GU_DB.cicada_dormant.img) || `${D.ART}/gu_specimens/gu_spring_autumn_cicada_v01.png`;
    const moonImg = (D.GU_DB.moonlight && D.GU_DB.moonlight.img) || `${D.ART}/gu_specimens/gu_moonlight_v02.png`;

    const panel = document.createElement('div');
    panel.className = 'th-ritual-panel';
    panel.innerHTML = `
      <div class="th-ritual-head" id="rt-head">子夜炼酒虫 · 五转残意反噬</div>
      <div class="th-ritual-vis" id="rt-vis">
        <span class="th-ritual-ring"></span>
        <img id="rt-img" src="${liquorImg}" alt="酒虫" />
      </div>
      <div class="th-ritual-bar"><div class="th-ritual-fill" id="rt-fill"></div></div>
      <div class="th-ritual-strain-wrap" id="rt-strain-wrap" hidden>
        <div class="th-ritual-strain-head" id="rt-strain-head"><span>一转窍壁承压</span><span id="rt-strain-pct">0%</span></div>
        <div class="th-ritual-strain-bar"><div class="th-ritual-strain-fill" id="rt-strain-fill"></div></div>
      </div>
      <div class="th-ritual-meter" id="rt-meter">青铜真元 44% · 酒虫炼化 0%</div>
      <p class="th-ritual-hint" id="rt-note">竹林所得白胖酒虫隐含五转花酒残意，先催动青铜真元试探冲刷。</p>
      <button type="button" class="th-ritual-btn" id="rt-act-btn">催动青铜真元 · 炼化酒虫</button>
    `;
    list.appendChild(panel);
    list.classList.remove('hidden');

    const headEl = panel.querySelector('#rt-head');
    const visEl = panel.querySelector('#rt-vis');
    const imgEl = panel.querySelector('#rt-img');
    const fillEl = panel.querySelector('#rt-fill');
    const strainWrap = panel.querySelector('#rt-strain-wrap');
    const strainHead = panel.querySelector('#rt-strain-head');
    const strainPctEl = panel.querySelector('#rt-strain-pct');
    const strainFill = panel.querySelector('#rt-strain-fill');
    const meterEl = panel.querySelector('#rt-meter');
    const noteEl = panel.querySelector('#rt-note');
    const actBtn = panel.querySelector('#rt-act-btn');

    // 1: mortal clicks on Liquor Worm (stalled at 1% by Rank-5 will), 2: Cicada wakes & subdues Liquor Worm, 3: 5-min Moonlight Gu, 4: done
    let stage = 1;
    let essence = 44;
    let tame = 0;
    let strain = 0;
    let clicks = 0;
    let holding = false;
    let requireKeyRelease = false;
    let rafId = null;
    let lastTs = 0;

    function sync() {
      fillEl.style.width = `${Math.max(0, Math.min(100, tame))}%`;
      const showStrain = stage === 2 || stage === 3;
      if (strainWrap) strainWrap.hidden = !showStrain;
      const clampedStrain = Math.max(0, Math.min(100, strain));
      if (strainFill) {
        strainFill.style.width = `${clampedStrain}%`;
        strainFill.classList.toggle('is-hot', clampedStrain >= 70);
      }
      if (strainHead) strainHead.classList.toggle('is-hot', clampedStrain >= 70);
      if (strainPctEl) strainPctEl.textContent = `${Math.round(clampedStrain)}%`;
      if (stage === 1) meterEl.textContent = `青铜真元 ${Math.round(essence)}% · 酒虫炼化 ${Math.round(tame)}%`;
      else if (stage === 2) meterEl.textContent = `春秋蝉威镇酒虫 ${Math.round(tame)}% · 一转窍壁承压 ${Math.round(clampedStrain)}%`;
      else if (stage === 3) meterEl.textContent = `本命月光认主 ${Math.round(tame)}% · 窍壁承压 ${Math.round(clampedStrain)}%`;
      else meterEl.textContent = '酒虫与本命月光蛊俱已俯首认主';
      visEl.classList.toggle('active', holding || stage === 4);
      visEl.classList.toggle('cicada-awake', stage === 2);
      actBtn.classList.toggle('holding', holding);
    }

    function runHoldLoop() {
      lastTs = performance.now();
      const tick = (now) => {
        if ((stage !== 2 && stage !== 3) || !TH.open) { rafId = null; return; }
        const dt = Math.min(0.08, (now - lastTs) / 1000);
        lastTs = now;
        if (holding) {
          const gainRate = stage === 2 ? 42 : 58;
          const strainRate = stage === 2 ? 50 : 38;
          tame = Math.min(100, tame + gainRate * dt);
          strain = Math.min(104, strain + strainRate * dt);
          if (strain >= 100) {
            holding = false;
            requireKeyRelease = true;
            strain = 30;
            tame = Math.max(18, tame - 12);
            triggerStageFx('shake');
            playAudio('alert');
            noteEl.textContent = '一转窍壁险些龟裂！松手泄压半息，再续六转蝉威！';
          } else if (tame >= 100) {
            holding = false;
            requireKeyRelease = true;
            if (stage === 2) enterStage3();
            else finishDual();
            return;
          } else if (strain >= 76) {
            noteEl.textContent = '窍壁嗡鸣发紧！趁未崩裂前松手缓气半息再按！';
          } else {
            noteEl.textContent = stage === 2
              ? '六转洪荒残息骤现！五转花酒残意如霜雪遇阳，节节溃散！'
              : '趁六转余威未散，野生月光蛊战栗俯首，片刻间便欲认主！';
          }
        } else if (strain > 0) {
          strain = Math.max(0, strain - 56 * dt);
        }
        sync();
        rafId = requestAnimationFrame(tick);
      };
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    function enterStage2() {
      stage = 2;
      holding = false;
      requireKeyRelease = true;
      tame = 1;
      strain = 0;
      imgEl.src = cicadaImg;
      imgEl.alt = '春秋蝉';
      headEl.textContent = '空窍骤醒 · 六转本命春秋蝉！';
      noteEl.textContent = '原本以为春秋蝉早已消散，它竟沉睡在空窍最深处！长按泄出一丝六转洪荒残息震碎花酒意志，须控压防一转窍壁龟裂（可按空格）！';
      actBtn.textContent = '按住 · 泄蝉息镇碎残意';
      playAudio('cicada');
      triggerStageFx('flash');
      sync();
      scrollTheaterFlowBottom(actBtn);
      runHoldLoop();
    }

    function enterStage3() {
      stage = 3;
      holding = false;
      requireKeyRelease = true;
      tame = 0;
      strain = 0;
      imgEl.src = moonImg;
      imgEl.alt = '月光蛊';
      headEl.textContent = '余威未散 · 瞬息炼化月光蛊';
      noteEl.textContent = '五转花酒残意彻底震碎，白胖酒虫俯首认主！趁六转蝉威未散，短促长按一举瞬息炼化本命月光蛊！';
      actBtn.textContent = '按住 · 瞬息炼化月光蛊';
      playAudio('cicada');
      triggerStageFx('flash');
      sync();
      scrollTheaterFlowBottom(actBtn);
      runHoldLoop();
    }

    function finishDual() {
      stage = 4;
      holding = false;
      requireKeyRelease = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      tame = 100;
      strain = 0;
      imgEl.src = moonImg;
      imgEl.alt = '月光蛊';
      headEl.textContent = '一夜双成 · 酒虫与月光认主';
      noteEl.textContent = '白胖酒虫蜷入空窍青铜海，掌心弯月青芒流转——初炼遇险反证春秋蝉尚在，一夜双成胜过甲等天骄数日苦功！';
      actBtn.textContent = '收蛊入窍 · 续卷 ▸';
      G.flags.refined_moonlight = true;
      G.flags.got_liquor_worm = true;
      G.flags.discovered_cicada_awake = true;
      if (!G.guBag.includes('liquor')) { G.guBag.push('liquor'); recordGuSeen('liquor'); TH.ritualPreGranted.add('liquor'); }
      if (!G.guBag.includes('moonlight')) { G.guBag.push('moonlight'); recordGuSeen('moonlight'); TH.ritualPreGranted.add('moonlight'); }
      if (!G.equippedGu.includes('moonlight')) G.equippedGu.unshift('moonlight');
      const maxSlots = getRankDef().slots;
      if (!G.equippedGu.includes('liquor') && G.equippedGu.length < maxSlots) G.equippedGu.push('liquor');
      addLog('子夜初炼酒虫遭五转花酒残意反噬，空窍深处六转【春秋蝉】骤醒镇魂，一夜双成【酒虫】与本命【月光蛊】！', 'fate');
      playAudio('breakthrough');
      triggerStageFx('flash');
      renderAll();
      saveGame(true);
      sync();
      actBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(actBtn);
    }

    const onDown = (e) => {
      e.stopPropagation();
      requireKeyRelease = false;
      if (stage === 2 || stage === 3) { holding = true; sync(); }
    };
    const onUp = () => {
      requireKeyRelease = false;
      if (holding) { holding = false; sync(); }
    };
    const onClick = (e) => {
      e.stopPropagation();
      if (stage === 1) {
        clicks += 1;
        essence = Math.max(6, essence - 18);
        tame = 1; // Dead-stalled at 1% by Rank-5 Flower Wine residual will!
        if (clicks >= 2) {
          triggerStageFx('shake');
          playAudio('alert');
          enterStage2();
        } else {
          playAudio('page');
          triggerStageFx('shake');
          noteEl.textContent = '青铜真元骤耗！一股五转狂傲残意死死压住酒虫，炼化进度卡死在 1% 剧震反噬——再催一击！';
          sync();
        }
      } else if (stage === 4) {
        finishAndAdvanceRitual();
      }
    };
    const onKeyDown = (e) => {
      if (!TH.open || TH.phase !== 'ritual') return;
      if ($('th-backlog')?.open || $('th-prefs')?.open || $('renzu-film')?.open || !$('th-menu-actions').hidden) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (requireKeyRelease && e.repeat) return;
        if (!e.repeat) requireKeyRelease = false;
        if (stage === 1 && !e.repeat) onClick(e);
        else if ((stage === 2 || stage === 3) && !requireKeyRelease) { holding = true; sync(); }
        else if (stage === 4 && !e.repeat) onClick(e);
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        requireKeyRelease = false;
        if (holding) { holding = false; sync(); }
      }
    };

    actBtn.addEventListener('pointerdown', onDown);
    actBtn.addEventListener('click', onClick);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);

    TH.ritualCleanup = () => {
      holding = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
    sync();
    actBtn.focus({ preventScroll: true });
    scrollTheaterFlowBottom(actBtn);
  }

  // Ritual 2: Act 3 Five Purple-Gold Stones -> Crack Toad Mud for 500 Stones + 6th Stone
  function mountGambleStoneRitual() {
    cleanupTheaterRitual();
    setTheaterPhase('ritual');
    $('th-next-btn').classList.add('hidden');
    const list = $('th-choices');
    list.replaceChildren();

    const labels = ['顶棱', '左脊', '底棱', '石腹', '右脊'];
    const stoneHints = ['石皮青褐', '纹裂微涩', '触手沉实', '隐有微温', '砂粒粗哑'];
    const targetIdx = 3; // The warm face of the fifth fossil.
    let solved = false;

    const panel = document.createElement('div');
    panel.className = 'th-ritual-panel';
    panel.innerHTML = `
      <div class="th-ritual-head" id="rt-head">第五块紫金石 · 择处下刀</div>
      <div class="th-ritual-stones" id="rt-stones">
        ${labels.map((lb, idx) => `<button type="button" class="rt-stone-btn" data-si="${idx}"><span class="th-key-hint">${idx + 1}</span><span>${lb}</span><small>${stoneHints[idx] || '皮色沉晦'}</small></button>`).join('')}
      </div>
      <p class="th-ritual-hint" id="rt-note">指腹沿石皮摸过。循着蛊虫的体温，从最暖的一处薄薄磨开。</p>
      <button type="button" class="th-ritual-btn hidden" id="rt-act-btn">收住月光 · 细看石心 ▸</button>
    `;
    list.appendChild(panel);
    list.classList.remove('hidden');

    const noteEl = panel.querySelector('#rt-note');
    const actBtn = panel.querySelector('#rt-act-btn');
    const btns = [...panel.querySelectorAll('.rt-stone-btn')];

    btns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (solved || btn.disabled) return;
        const idx = Number(btn.dataset.si);
        playAudio('stone_crack');
        if (idx === targetIdx) {
          solved = true;
          btn.classList.add('cut-hit');
          btn.querySelector('small').textContent = '温热泥心';
          btns.forEach((b) => { b.disabled = true; });
          triggerStageFx('flash');
          noteEl.textContent = '石皮应声裂开，露出一团温热的黄泥。案边的折扇停了，贾金生正盯着你指间的石心。';
          actBtn.classList.remove('hidden');
          actBtn.focus({ preventScroll: true });
          scrollTheaterFlowBottom(actBtn);
        } else {
          btn.disabled = true;
          btn.classList.add('cut-empty');
          btn.querySelector('small').textContent = '石皮冰凉';
          noteEl.textContent = '刀尖挑起少许冷石粉。你停住手，再探这块紫金石的别处。';
        }
      });
    });

    actBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finishAndAdvanceRitual();
    });
    const onKeyDown = (e) => {
      if (!TH.open || TH.phase !== 'ritual') return;
      if ($('th-backlog')?.open || $('th-prefs')?.open || $('renzu-film')?.open || !$('th-menu-actions').hidden) return;
      if (solved && (e.code === 'Space' || e.key === 'Enter')) {
        if (e.repeat) return;
        e.preventDefault(); e.stopPropagation();
        finishAndAdvanceRitual();
      } else if (!solved && /^[1-5]$/.test(e.key) && !e.repeat) {
        e.preventDefault(); e.stopPropagation();
        const b = btns[Number(e.key) - 1];
        if (b && !b.disabled) b.click();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    TH.ritualCleanup = () => window.removeEventListener('keydown', onKeyDown, true);
    btns[0].focus({ preventScroll: true });
    scrollTheaterFlowBottom(panel);
  }

  // Ritual 3: Act 4 Bamboo Gentleman Gu Dual-Track Duel (3 Rounds of Interrogation Rhetoric × Cicada Aura Control)
  function mountBambooGentlemanRitual() {
    cleanupTheaterRitual();
    setTheaterPhase('ritual');
    $('th-next-btn').classList.add('hidden');
    const list = $('th-choices');
    list.replaceChildren();

    const cicadaImg = (D.GU_DB.cicada_dormant && D.GU_DB.cicada_dormant.img) || `${D.ART}/gu_specimens/gu_spring_autumn_cicada_v01.png`;
    const bambooImg = `${D.ART}/gu_specimens/gu_bamboo_gentleman_v01.png`;
    const ROUNDS = [
      {
        label: '第一问 · 酒虫来路',
        question: '贾富眯眼冷问：「你一介丙等少年，这只稀罕酒虫究竟从何而来？」',
        opts: [
          {
            text: '「正是昨日在商队赌石坊顺手买下的第六块紫金石里解出来的。」',
            good: true, rate: 64, bandMin: 36, bandMax: 68, startPos: 24, jitter: 0,
            hint: '先知布局天衣无缝！按住微泄一丝蝉息，稳住四转竹君子通体澄绿！',
          },
          {
            text: '「前些日子在后山竹林里无意撞见的。」',
            good: false, rate: 48, bandMin: 38, bandMax: 66, startPos: 10, jitter: 12,
            hint: '托词露怯惹起贾富微疑！竹君子骤颤，快泄蝉息强稳碧绿带！',
          },
        ],
      },
      {
        label: '第二问 · 贾金生失踪',
        question: '贾富语气骤寒：「昨夜你与舍弟因酒虫起过争执，他究竟去了何处？！」',
        opts: [
          {
            text: '「贾金生公子临别神色焦躁，口中念叨着什么家族分产、怕被兄长抢先……学生不懂商帮弯绕，不敢妄言。」',
            good: true, flag: 'bamboo_diverted_jiagui', rate: 72, bandMin: 34, bandMax: 70, startPos: 26, jitter: 0,
            hint: '精准戳中贾富忌惮【贾贵】的心病！趁其失神半息，稳泄蝉威压服竹君子！',
          },
          {
            text: '「他离开酒棚后去了哪儿，关我什么事？」',
            good: false, rate: 46, bandMin: 39, bandMax: 65, startPos: 8, jitter: 20,
            hint: '硬顶四转巨商惹来凛冽杀意！游标剧晃，稳控蝉息死守碧绿带！',
          },
        ],
      },
      {
        label: '第三问 · 四转逼问杀机',
        question: '四转威压轰然落堂：「敢问古月小友，你可曾谋害舍弟贾金生性命？！」',
        opts: [
          {
            text: '「学生不过刚晋一转中阶的学堂班头，怎可能悄无声息抹杀带满商蛊的二转公子？大当家若有疑，不妨让竹君子听个分明。」',
            good: true, rate: 64, bandMin: 36, bandMax: 68, startPos: 24, jitter: 0,
            hint: '一转修为铁证如山，却终究瞒天过海！稳住最后一息，令竹君子碧绿如初！',
          },
          {
            text: '「我、我连二转护身蛊都打不破，怎么敢动贾家二公子……」',
            good: false, rate: 46, bandMin: 40, bandMax: 64, startPos: 10, jitter: 16,
            hint: '语声露怯令竹君子躁动欲黑！稳域收紧，屏息控稳蝉威莫逾界！',
          },
        ],
      },
    ];

    const panel = document.createElement('div');
    panel.className = 'th-ritual-panel is-bamboo-duel';
    panel.innerHTML = `
      <div class="rt-qa-status">
        <span class="rt-qa-progress" id="rt-qa-progress">第 1 / 3 问 · 酒虫来路</span>
        <span class="rt-qa-susp" id="rt-qa-susp">贾富神色：平静</span>
      </div>
      <div class="th-ritual-head" id="rt-head">公堂对质 · 四转竹君子三问</div>
      <div class="rt-qa-ask" id="rt-qa-ask">
        <div class="rt-qa-lead">
          <div class="rt-bamboo-badge" id="rt-ask-bamboo" title="四转至诚测谎奇蛊 · 竹君子">
            <img src="${bambooImg}" alt="四转竹君子" />
          </div>
          <p class="rt-qa-prompt" id="rt-qa-prompt"></p>
        </div>
        <div class="rt-qa-opts" id="rt-qa-opts"></div>
      </div>
      <div class="rt-qa-hold hidden" id="rt-qa-hold">
        <div class="th-ritual-vis is-bamboo-pair" id="rt-vis">
          <div class="rt-pair-node is-cicada">
            <span class="th-ritual-ring"></span>
            <img src="${cicadaImg}" alt="六转春秋蝉" />
            <small>春秋蝉</small>
          </div>
          <span class="rt-pair-bridge" aria-hidden="true"></span>
          <div class="rt-pair-node is-bamboo">
            <span class="th-ritual-ring"></span>
            <img src="${bambooImg}" alt="四转竹君子" />
            <small>竹君子</small>
          </div>
        </div>
        <div class="th-ritual-bar bamboo">
          <div class="th-ritual-zone" id="rt-zone"></div>
          <div class="th-ritual-needle" id="rt-needle" style="left:22%"></div>
        </div>
        <div class="th-ritual-meter" id="rt-meter">竹身稳绿 0%</div>
        <p class="th-ritual-hint" id="rt-note"></p>
        <button type="button" class="th-ritual-btn" id="rt-act-btn">按住 · 微泄蝉息稳绿带</button>
      </div>
      <div class="rt-qa-crisis hidden" id="rt-qa-crisis">
        <p class="rt-qa-prompt is-warn" id="rt-crisis-msg"></p>
        <div class="rt-qa-opts" id="rt-crisis-opts">
          <button type="button" class="rt-qa-opt" id="rt-crisis-recover"><span class="th-key-hint">1</span><span>咬牙咬破舌尖强敛心神，稳住此问</span></button>
          <button type="button" class="rt-qa-opt is-danger" id="rt-crisis-defy"><span class="th-key-hint">2</span><span>索性掀翻公堂，硬突四转贾富！</span></button>
        </div>
      </div>
    `;
    list.appendChild(panel);
    list.classList.remove('hidden');

    const progEl = panel.querySelector('#rt-qa-progress');
    const suspEl = panel.querySelector('#rt-qa-susp');
    const headEl = panel.querySelector('#rt-head');
    const askBox = panel.querySelector('#rt-qa-ask');
    const askBambooEl = panel.querySelector('#rt-ask-bamboo');
    const promptEl = panel.querySelector('#rt-qa-prompt');
    const optsEl = panel.querySelector('#rt-qa-opts');
    const holdBox = panel.querySelector('#rt-qa-hold');
    const visEl = panel.querySelector('#rt-vis');
    const zoneEl = panel.querySelector('#rt-zone');
    const needleEl = panel.querySelector('#rt-needle');
    const meterEl = panel.querySelector('#rt-meter');
    const noteEl = panel.querySelector('#rt-note');
    const actBtn = panel.querySelector('#rt-act-btn');
    const crisisBox = panel.querySelector('#rt-qa-crisis');
    const crisisMsgEl = panel.querySelector('#rt-crisis-msg');
    const recoverBtn = panel.querySelector('#rt-crisis-recover');
    const defyBtn = panel.querySelector('#rt-crisis-defy');

    let roundIdx = 0;
    let subPhase = 'ask'; // 'ask' | 'hold' | 'crisis' | 'done'
    let activeOpt = ROUNDS[0].opts[0];
    let suspicion = 0;
    let pos = 22;
    let steady = 0;
    let holding = false;
    let overWarnCd = 0;
    let wobblePhase = 0;
    let rafId = null;
    let lastTs = performance.now();

    function stopLoop() {
      holding = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }

    function syncHeader() {
      const r = ROUNDS[Math.min(roundIdx, ROUNDS.length - 1)];
      progEl.textContent = subPhase === 'done'
        ? '三问已过 · 竹身澄绿'
        : `第 ${roundIdx + 1} / ${ROUNDS.length} 问 · ${r.label.split(' · ')[1] || r.label}`;
      const suspText = suspicion <= 0
        ? '贾富神色：平静'
        : (suspicion === 1 ? '贾富神色：微凝（疑 1/3）' : (suspicion === 2 ? '贾富神色：森寒（疑 2/3）' : '贾富杀机毕露！（疑 3/3）'));
      suspEl.textContent = suspText;
      suspEl.classList.toggle('is-warn', suspicion >= 1);
      suspEl.classList.toggle('is-danger', suspicion >= 3);
      if (askBambooEl) {
        askBambooEl.classList.toggle('is-warn', suspicion >= 1);
        askBambooEl.classList.toggle('is-danger', suspicion >= 2);
      }
    }

    function syncHold() {
      const bMin = activeOpt.bandMin || 36;
      const bMax = activeOpt.bandMax || 68;
      zoneEl.style.left = `${bMin}%`;
      zoneEl.style.width = `${bMax - bMin}%`;
      needleEl.style.left = `${Math.max(2, Math.min(98, pos))}%`;
      const inBand = pos >= bMin && pos <= bMax;
      visEl.classList.toggle('holding', holding && subPhase === 'hold');
      visEl.classList.toggle('bamboo-ok', inBand || subPhase === 'done');
      visEl.classList.toggle('bamboo-warn', pos > bMax + 6 && subPhase === 'hold');
      actBtn.classList.toggle('holding', holding);
      meterEl.textContent = subPhase === 'done'
        ? (suspicion === 0 ? '竹君子通体澄绿 · 贾富颔首放行（完美无瑕）' : '竹君子通体澄绿 · 贾富颔首放行')
        : `竹身稳绿 ${Math.round(steady)}% · ${pos < bMin ? '蝉息偏弱' : (pos > bMax ? '仙威逼近阈值！松手！' : '恰在碧绿稳态')}`;
      syncHeader();
    }

    function enterCrisis(reasonText) {
      stopLoop();
      subPhase = 'crisis';
      askBox.classList.add('hidden');
      holdBox.classList.add('hidden');
      crisisBox.classList.remove('hidden');
      headEl.textContent = '四转威压骤降 · 破绽临界！';
      crisisMsgEl.textContent = reasonText || '竹君子骤现黑斑、贾富四转杀气轰然压落！立刻择路自救！';
      syncHeader();
      triggerStageFx('shake');
      playAudio('alert');
      recoverBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(crisisBox);
    }

    function startHoldRound() {
      subPhase = 'hold';
      pos = activeOpt.startPos || 22;
      steady = 0;
      overWarnCd = 0;
      wobblePhase = 0;
      askBox.classList.add('hidden');
      crisisBox.classList.add('hidden');
      holdBox.classList.remove('hidden');
      headEl.textContent = `控蝉息镇竹君子 · 第 ${roundIdx + 1} 问`;
      noteEl.textContent = activeOpt.hint;
      actBtn.textContent = '按住 · 微泄蝉息稳绿带';
      syncHold();
      actBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(actBtn);

      lastTs = performance.now();
      const tick = (now) => {
        if (subPhase !== 'hold' || !TH.open) { rafId = null; return; }
        const dt = Math.min(0.08, (now - lastTs) / 1000);
        lastTs = now;
        if (overWarnCd > 0) overWarnCd = Math.max(0, overWarnCd - dt);
        wobblePhase += dt * 8.5;
        const drift = activeOpt.jitter ? Math.sin(wobblePhase) * activeOpt.jitter * dt : 0;
        pos += (holding ? 56 : -44) * dt + drift;
        pos = Math.max(4, Math.min(96, pos));

        const bMin = activeOpt.bandMin || 36;
        const bMax = activeOpt.bandMax || 68;
        if (pos >= bMin && pos <= bMax) {
          steady = Math.min(100, steady + (activeOpt.rate || 62) * dt);
          noteEl.textContent = '竹君子被半丝六转仙威慑得动弹不得，通体碧绿澄明！';
        } else if (pos > 84) {
          steady = Math.max(0, steady - 24 * dt);
          if (overWarnCd <= 0) {
            overWarnCd = 0.85;
            suspicion += 1;
            pos = 54;
            holding = false;
            triggerStageFx('shake');
            playAudio('alert');
            noteEl.textContent = '蝉威过重！险些震死竹君子并惊动四转贾富！';
            if (suspicion >= 3) {
              enterCrisis('蝉威外泄惊动四转神识，竹君子剧烈震颤！再无退路，须即刻决断！');
              return;
            }
          }
        } else if (pos < bMin - 10) {
          steady = Math.max(0, steady - 10 * dt);
        }

        if (steady >= 100) {
          stopLoop();
          playAudio('seal');
          if (roundIdx + 1 < ROUNDS.length) {
            roundIdx += 1;
            renderAskRound();
          } else {
            finishBambooDuel();
          }
          return;
        }
        syncHold();
        rafId = requestAnimationFrame(tick);
      };
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    function renderAskRound() {
      stopLoop();
      subPhase = 'ask';
      const r = ROUNDS[roundIdx];
      holdBox.classList.add('hidden');
      crisisBox.classList.add('hidden');
      askBox.classList.remove('hidden');
      headEl.textContent = `公堂对质 · ${r.label}`;
      promptEl.textContent = r.question;
      optsEl.replaceChildren();
      r.opts.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rt-qa-opt';
        b.dataset.qai = String(idx);
        b.innerHTML = `<span class="th-key-hint">${idx + 1}</span><span>${opt.text}</span>`;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (subPhase !== 'ask') return;
          activeOpt = opt;
          if (opt.flag) G.flags[opt.flag] = true;
          if (!opt.good) {
            suspicion += 1;
            playAudio('alert');
            triggerStageFx('shake');
            if (suspicion >= 3) {
              enterCrisis('连番措辞露怯，竹君子隐现黑气、贾富四转杀气轰然压堂！');
              return;
            }
          } else {
            playAudio('page');
          }
          startHoldRound();
        });
        optsEl.appendChild(b);
      });
      syncHeader();
      const firstBtn = optsEl.querySelector('button');
      if (firstBtn) firstBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(askBox);
    }

    function finishBambooDuel() {
      stopLoop();
      subPhase = 'done';
      askBox.classList.add('hidden');
      crisisBox.classList.add('hidden');
      holdBox.classList.remove('hidden');
      pos = 52;
      steady = 100;
      G.flags.passed_bamboo_test = true;
      const isPerfect = suspicion === 0;
      if (isPerfect) {
        G.flags.bamboo_perfect = true;
        if (!G.claimedSceneRewards) G.claimedSceneRewards = {};
        if (!G.claimedSceneRewards.bamboo_perfect_bonus) {
          G.claimedSceneRewards.bamboo_perfect_bonus = true;
          G.merit += 15;
          G.stones += 25;
          addLog('竹君子三问皆绿，族功 +15 · 元石 +25。', 'fate');
        }
        headEl.textContent = '三问皆绿 · 瞒天过海';
        noteEl.textContent = '“并无虚言。”贾富收回澄绿竹君子，反被你祸水东引牵扯心神——当堂三问滴水不漏，满堂暗自侧目。';
      } else {
        headEl.textContent = '竹君子通体澄绿 · 贾富颔首放行';
        noteEl.textContent = '虽几度险象环生惹起微疑，你终究以六转蝉息死死镇住竹君子——贾富冷哼收回测谎蛊，颔首放行！';
        addLog('公堂三问惊险稳住四转【竹君子】，洗脱贾金生失踪嫌疑。', 'fate');
      }
      playAudio('breakthrough');
      triggerStageFx('flash');
      renderAll();
      saveGame(true);
      actBtn.textContent = '收息敛容 · 续卷 ▸';
      syncHold();
      actBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(actBtn);
    }

    recoverBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (subPhase !== 'crisis') return;
      G.hp = Math.max(20, G.hp - 15);
      suspicion = 2;
      playAudio('cicada');
      addLog('公堂危急关头咬破舌尖强敛心神（气血 -15），重稳春秋蝉息！', 'warn');
      renderAll();
      startHoldRound();
    });

    defyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (subPhase !== 'crisis') return;
      stopLoop();
      if (!G.checkpoint || !G.checkpoint.state) saveCheckpoint('公堂对质 · 竹君子三问');
      TH.pendingWhatIf = 'whatif_defy_jiafu';
      TH.pendingCombat = null;
      closeTheater();
    });

    const onDown = (e) => { e.stopPropagation(); if (subPhase === 'hold') { holding = true; playAudio('cicada'); syncHold(); } };
    const onUp = () => { if (holding) { holding = false; syncHold(); } };
    const onClick = (e) => { e.stopPropagation(); if (subPhase === 'done') finishAndAdvanceRitual(); };
    const onKeyDown = (e) => {
      if (!TH.open || TH.phase !== 'ritual') return;
      if ($('th-backlog')?.open || $('th-prefs')?.open || $('renzu-film')?.open || !$('th-menu-actions').hidden) return;
      if (subPhase === 'ask' && (e.key === '1' || e.key === '2')) {
        if (e.repeat) return;
        e.preventDefault(); e.stopPropagation();
        const btn = optsEl.querySelector(`[data-qai="${Number(e.key) - 1}"]`);
        if (btn) btn.click();
        return;
      }
      if (subPhase === 'crisis' && (e.key === '1' || e.key === '2')) {
        if (e.repeat) return;
        e.preventDefault(); e.stopPropagation();
        if (e.key === '1') recoverBtn.click();
        else defyBtn.click();
        return;
      }
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (subPhase === 'done' && !e.repeat) finishAndAdvanceRitual();
        else if (subPhase === 'hold') { holding = true; syncHold(); }
      }
    };
    const onKeyUp = (e) => { if ((e.code === 'Space' || e.key === 'Enter') && holding) { holding = false; syncHold(); } };

    actBtn.addEventListener('pointerdown', onDown);
    actBtn.addEventListener('click', onClick);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);

    TH.ritualCleanup = () => {
      stopLoop();
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };

    renderAskRound();
  }

  // Ritual 4: Act 13 Hurl First-Gen Ancestor + Blood Skull Wash Aperture 43% -> 90% Class A
  function mountBloodSkullAscendRitual() {
    cleanupTheaterRitual();
    setTheaterPhase('ritual');
    $('th-next-btn').classList.add('hidden');
    const list = $('th-choices');
    list.replaceChildren();

    const boarImg = (D.GU_DB.white_boar && D.GU_DB.white_boar.img) || `${D.ART}/gu_specimens/gu_white_boar_v01.png`;
    const skullImg = (D.GU_DB.blood_skull && D.GU_DB.blood_skull.img) || `${D.ART}/gu_specimens/gu_blood_skull_v01.png`;

    const panel = document.createElement('div');
    panel.className = 'th-ritual-panel';
    panel.innerHTML = `
      <div class="th-ritual-head" id="rt-head">白霜罩内 · 双猪之力抛尸出阵</div>
      <div class="th-ritual-vis" id="rt-vis">
        <span class="th-ritual-ring"></span>
        <img id="rt-img" src="${boarImg}" alt="力道蓄劲" />
      </div>
      <div class="th-ritual-bar blood"><div class="th-ritual-fill" id="rt-fill"></div></div>
      <div class="th-ritual-meter" id="rt-meter">双猪气力蓄劲 0%</div>
      <p class="th-ritual-hint" id="rt-note">铁血冷已牵制血鬼飞僵！长按催动双猪之力，将古月一代老祖残躯掷出白霜防护罩！</p>
      <button type="button" class="th-ritual-btn" id="rt-act-btn">按住 · 双猪蓄力掷出</button>
    `;
    list.appendChild(panel);
    list.classList.remove('hidden');

    const headEl = panel.querySelector('#rt-head');
    const visEl = panel.querySelector('#rt-vis');
    const imgEl = panel.querySelector('#rt-img');
    const fillEl = panel.querySelector('#rt-fill');
    const meterEl = panel.querySelector('#rt-meter');
    const noteEl = panel.querySelector('#rt-note');
    const actBtn = panel.querySelector('#rt-act-btn');

    let stage = 1; // 1: throw ancestor (0->100), 2: blood skull wash (43%->90%), 3: done
    let val = 0;
    let holding = false;
    let requireKeyRelease = false;
    let rafId = null;
    let lastTs = performance.now();

    function sync() {
      if (stage === 1) {
        fillEl.style.width = `${Math.min(100, val)}%`;
        meterEl.textContent = `双猪蓄劲 ${Math.round(val)}%`;
      } else {
        fillEl.style.width = `${Math.min(100, val)}%`;
        const grade = val >= 90 ? '甲等' : (val >= 80 ? '甲等初阶' : (val >= 60 ? '乙等' : '丙等'));
        meterEl.textContent = `空窍资质 ${Math.round(val)}% · ${grade}`;
      }
      visEl.classList.toggle('active', holding || stage === 3);
      visEl.classList.toggle('blood-glow', stage >= 2);
      actBtn.classList.toggle('holding', holding);
    }

    function enterStage2() {
      stage = 2;
      holding = false;
      requireKeyRelease = true;
      val = 43;
      imgEl.src = skullImg;
      imgEl.alt = '血颅蛊';
      headEl.textContent = '四转血颅蛊 · 血泉洗窍冲甲等';
      noteEl.textContent = '老祖残躯抛入冰潮！血颅蛊落入手中——松手后再次长按催动血幕浇灌空窍，冲破丙等枷锁！';
      actBtn.textContent = '按住 · 催动血颅洗窍';
      playAudio('blood_pulse');
      triggerStageFx('shake');
      sync();
      scrollTheaterFlowBottom(actBtn);
    }

    function finishWash() {
      stage = 3;
      holding = false;
      requireKeyRelease = true;
      val = 90;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      headEl.textContent = '血光冲壁 · 甲等九成近在咫尺';
      noteEl.textContent = '血幕轰然冲刷四壁，丙等四成三的凡资寸寸染红、九成甲等契机已至——此刻全凭你一念决断！';
      actBtn.textContent = '凝视血颅 · 续卷决断 ▸';
      playAudio('breakthrough');
      triggerStageFx('flash');
      sync();
      actBtn.focus({ preventScroll: true });
      scrollTheaterFlowBottom(actBtn);
    }

    const tick = (now) => {
      if (stage === 3 || !TH.open) { rafId = null; return; }
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      if (holding) {
        if (stage === 1) {
          val = Math.min(100, val + 68 * dt);
          if (val >= 100) enterStage2();
        } else if (stage === 2) {
          val = Math.min(90, val + 26 * dt);
          if (val >= 90) { finishWash(); return; }
        }
      }
      sync();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const onDown = (e) => {
      e.stopPropagation();
      requireKeyRelease = false;
      if (stage < 3) { holding = true; sync(); }
    };
    const onUp = () => {
      requireKeyRelease = false;
      if (holding) { holding = false; sync(); }
    };
    const onClick = (e) => { e.stopPropagation(); if (stage === 3) finishAndAdvanceRitual(); };
    const onKeyDown = (e) => {
      if (!TH.open || TH.phase !== 'ritual') return;
      if ($('th-backlog')?.open || $('th-prefs')?.open || $('renzu-film')?.open || !$('th-menu-actions').hidden) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (requireKeyRelease && e.repeat) return;
        if (!e.repeat) requireKeyRelease = false;
        if (stage === 3 && !e.repeat) finishAndAdvanceRitual();
        else if (stage < 3 && !requireKeyRelease) { holding = true; sync(); }
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        requireKeyRelease = false;
        if (holding) { holding = false; sync(); }
      }
    };

    actBtn.addEventListener('pointerdown', onDown);
    actBtn.addEventListener('click', onClick);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);

    TH.ritualCleanup = () => {
      holding = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
    sync();
    actBtn.focus({ preventScroll: true });
    scrollTheaterFlowBottom(actBtn);
  }

  function playQueuedTheaterBeat(nextBeat, phase, fallbackBeat) {
    setTheaterMenu(false);
    clearStageFx();
    clearTheaterTimeCard();
    setTheaterPhase(phase);
    const isTableau = nextBeat.lens === 'tableau' || nextBeat.lens === 'black';
    const visualBeat = {
      left: isTableau ? null : (nextBeat.left !== undefined ? nextBeat.left : (fallbackBeat ? fallbackBeat.left : null)),
      right: isTableau ? null : (nextBeat.right !== undefined ? nextBeat.right : (fallbackBeat ? fallbackBeat.right : null)),
      leftExpr: isTableau ? null : (nextBeat.leftExpr !== undefined ? nextBeat.leftExpr : (nextBeat.left === undefined && fallbackBeat ? (fallbackBeat.leftExpr || null) : null)),
      rightExpr: isTableau ? null : (nextBeat.rightExpr !== undefined ? nextBeat.rightExpr : (nextBeat.right === undefined && fallbackBeat ? (fallbackBeat.rightExpr || null) : null)),
      leftPose: isTableau ? null : (nextBeat.leftPose !== undefined ? nextBeat.leftPose : null),
      rightPose: isTableau ? null : (nextBeat.rightPose !== undefined ? nextBeat.rightPose : null),
      sfx: nextBeat.sfx,
      mood: nextBeat.mood,
    };
    const commitVisuals = () => {
      applyTheaterLens(nextBeat, fallbackBeat && fallbackBeat.bg);
    };
    const startLine = () => {
      if (!TH.open) return;
      renderSpokenLine(visualBeat, nextBeat.speaker, nextBeat.speakerName, nextBeat.text);
      triggerStageFx(nextBeat.fx);
      $('th-next-btn').focus({ preventScroll: true });
    };
    if (nextBeat && nextBeat.timeCard) {
      stopTypewriter();
      showTheaterTimeCard(nextBeat.timeCard, () => {
        if (!TH.open) return;
        clearTheaterFlow();
        commitVisuals();
        applyTheaterActor('left', visualBeat.left, false, { expr: visualBeat.leftExpr, pose: null });
        applyTheaterActor('right', visualBeat.right, false, { expr: visualBeat.rightExpr, pose: null });
      }, startLine);
      return;
    }
    commitVisuals();
    startLine();
  }

  function showTheaterVerdict() {
    const choice = TH.selectedChoice;
    if (!choice) { closeTheater(); return; }
    setTheaterMenu(false);
    stopTypewriter();
    archiveActiveBeatToFlow();
    renderTheaterFlowHistory(2);
    setTheaterPhase('verdict');
    const isWhatIf = Boolean(TH.pendingWhatIf || choice.whatIfEnd);
    const isPreCombat = Boolean((TH.pendingCombat || choice.combat) && !isWhatIf);
    const displayVerdict = isPreCombat
      ? folioText(choice.preCombatVerdict || '杀机已至，拔蛊迎敌，胜负就在眼前。')
      : folioText(choice.verdict || '');
    const displaySeal = isPreCombat
      ? folioText(choice.combatSeal || '迎战')
      : folioText(choice.seal || '');
    pushBacklog(displaySeal, displayVerdict);
    const verdictEl = $('th-verdict');
    renderVerdictWithDelta(verdictEl, displayVerdict, TH.selectedDelta);
    const verdictSpan = verdictEl ? verdictEl.firstElementChild : null;
    $('th-seal-txt').textContent = displaySeal;
    $('th-seal').classList.add('stamped');
    playAudio('seal');
    const next = $('th-next-btn');
    next.textContent = isWhatIf
      ? '观此偏锋命轨'
      : (isPreCombat
        ? '拔蛊迎战'
        : (TH.scene && TH.scene.id === 'act0_rebirth'
          ? '踏入青茅山'
          : (TH.scene && (TH.scene.id === 'epilogue_qingmao_fall' || TH.scene.id === 'act14_ice_seal_river' || TH.scene.id === 'act14_yin_yang_escape') ? '揭晓卷一终局' : '收卷归图')));
    next.removeAttribute('aria-label');
    const mode = META.settings.typeSpeed || 'fast';
    const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const awaitVerdictType = Boolean(verdictSpan && displayVerdict && mode !== 'instant' && !reduced);
    if (verdictSpan && displayVerdict) {
      if (awaitVerdictType) {
        next.classList.add('is-awaiting-type');
        $('th-stage')?.focus({ preventScroll: true });
      }
      startTypewriter(displayVerdict, false, () => {
        if (verdictEl) verdictEl.classList.remove('is-typing');
        next.classList.remove('is-awaiting-type');
        next.focus({ preventScroll: true });
        scrollTheaterFlowBottom(next);
      }, { targetEl: verdictSpan, containerEl: verdictEl });
    } else {
      next.classList.remove('is-awaiting-type');
      next.focus({ preventScroll: true });
      scrollTheaterFlowBottom(next);
    }
  }

  function renderTheaterBeat() {
    setTheaterMenu(false);
    cleanupTheaterRitual();
    clearTheaterTimeCard();
    const beat = TH.scene.beats[TH.beatIdx];
    if (!beat) { renderTheaterFinalDecision(); return; }
    TH.replyQueue = [];
    setTheaterPhase(beat.microChoices ? 'micro_choice' : 'beat');
    const isRenzuBeat = beat.cinematic === 'renzu';
    if (isRenzuBeat && !META.seenRenzuIntro) {
      META.seenRenzuIntro = true;
      saveMeta();
    }
    clearStageFx();
    const isTableau = beat.lens === 'tableau' || beat.lens === 'black';
    const visualBeat = isTableau
      ? { left: null, right: null, leftExpr: null, rightExpr: null, leftPose: null, rightPose: null, sfx: beat.sfx, mood: beat.mood }
      : beat;
    const microRewardKey = `${TH.scene.id}_b${TH.beatIdx}`;
    const afterLine = beat.ritual
      ? () => mountTheaterRitual(beat.ritual, beat)
      : (beat.microChoices && (() => {
        renderTheaterChoices(beat.microChoices, 'mci', (choice) => {
          // QA-004: Claim micro-choice reward at most once per scene+beat to block flee-loop farming
          if (choice.effect && !G.claimedMicroRewards[microRewardKey]) {
            G.claimedMicroRewards[microRewardKey] = true;
            applyEventEffect(choice.effect);
            renderAll();
            saveGame(true);
          }
          pushBacklog(G.heroName, folioText(choice.title));
          const replies = Array.isArray(choice.replyBeats) && choice.replyBeats.length > 0
            ? choice.replyBeats.slice()
            : [{
              speaker: choice.replySpeaker,
              speakerName: choice.replyName,
              text: choice.replyText,
              leftExpr: choice.replyLeftExpr,
              rightExpr: choice.replyRightExpr,
              leftPose: choice.replyLeftPose,
              rightPose: choice.replyRightPose,
            }];
          TH.replyQueue = replies;
          const first = TH.replyQueue.shift();
          playQueuedTheaterBeat(first, 'micro_reply', beat);
        });
      }));
    const onLineDone = isRenzuBeat
      ? () => {
        const filmBtn = $('th-renzu-film');
        if (filmBtn) {
          filmBtn.classList.remove('hidden');
          scrollTheaterFlowBottom(filmBtn);
        }
        if (afterLine) afterLine();
      }
      : afterLine;

    const startLine = () => {
      if (!TH.open) return;
      settleStoryBeat(beat);
      renderSpokenLine(visualBeat, beat.speaker, beat.speakerName, beat.text, onLineDone);
      triggerStageFx(beat.fx);
    };

    if (beat.timeCard) {
      stopTypewriter();
      showTheaterTimeCard(beat.timeCard, () => {
        if (!TH.open) return;
        clearTheaterFlow();
        applyTheaterLens(beat, TH.scene.bg);
        applyTheaterActor('left', visualBeat.left, false, { expr: visualBeat.leftExpr || null, pose: null });
        applyTheaterActor('right', visualBeat.right, false, { expr: visualBeat.rightExpr || null, pose: null });
      }, startLine);
      return;
    }

    applyTheaterLens(beat, TH.scene.bg);
    startLine();
  }

  function renderTheaterFinalDecision(opts = {}) {
    setTheaterMenu(false);
    if (!TH.open || TH.phase === 'final_choice' || TH.phase === 'after_beat' || TH.phase === 'verdict') return;
    clearStageFx();
    clearTheaterTimeCard();
    cleanupTheaterRitual();
    if (TH.scene && (TH.scene.id === 'act2_cicada_liquor' || TH.scene.id === 'act1_awakening_wine' || TH.scene.id === 'act1_prologue') && G && !G.flags.refined_moonlight) {
      G.flags.refined_moonlight = true;
    }
    stopTypewriter();
    TH.replyQueue = [];
    const fromSkip = Boolean(opts && opts.fromSkip);
    if (fromSkip) TH.scene.beats.forEach(settleStoryBeat);
    const lastBeat = TH.scene.beats.at(-1);
    const finalVis = lastBeat ? resolveBeatVisualKey(lastBeat, TH.scene.bg) : null;
    const prevBg = TH.lastRenderedBg || TH.currentBg || '';
    const prevLens = TH.lastRenderedLens || '';
    const bgJumped = Boolean(finalVis && prevBg && finalVis.bg !== prevBg);
    const lensJumped = Boolean(finalVis && prevLens && (
      finalVis.lens === 'tableau' || finalVis.lens === 'black'
      || prevLens === 'tableau' || prevLens === 'black'
    ));
    const largeSkip = fromSkip && (TH.scene.beats.length - TH.beatIdx > 2);
    if (bgJumped || lensJumped || largeSkip) {
      clearTheaterFlow();
    } else {
      archiveActiveBeatToFlow();
      renderTheaterFlowHistory(2);
    }
    setTheaterPhase('final_choice');
    if (lastBeat) {
      applyTheaterLens(lastBeat, TH.scene.bg, true);
      const isTableau = lastBeat.lens === 'tableau' || lastBeat.lens === 'black';
      applyTheaterActor('left', isTableau ? null : lastBeat.left, false, {
        expr: isTableau ? null : (lastBeat.leftExpr || null),
        pose: isTableau ? null : (lastBeat.leftPose && !TH_ONESHOT_POSES.has(lastBeat.leftPose) ? lastBeat.leftPose : null),
      });
      applyTheaterActor('right', isTableau ? null : lastBeat.right, false, {
        expr: isTableau ? null : (lastBeat.rightExpr || null),
        pose: isTableau ? null : (lastBeat.rightPose && !TH_ONESHOT_POSES.has(lastBeat.rightPose) ? lastBeat.rightPose : null),
      });
    }
    $('th-current').className = 'th-current is-narrator';
    $('th-text').className = 'th-text';
    const finalPrompt = TH.scene.finalPrompt || '';
    TH.activeBeat = finalPrompt ? { speaker: 'narrator', name: '', text: finalPrompt } : null;
    $('th-skip-btn').classList.add('hidden');
    // Save checkpoint if any final choice branches into a What-If ending
    if ((TH.scene.choices || []).some((ch) => ch.whatIfEnd)) {
      saveCheckpoint(TH.scene.title || TH.scene.id);
    }
    const mode = META.settings.typeSpeed || 'fast';
    const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const awaitPromptType = Boolean(finalPrompt && mode !== 'instant' && !reduced);

    renderTheaterChoices(TH.scene.choices, 'fci', (choice, choiceIdx) => {
      stopTypewriter();
      TH.pendingCombat = choice.combat ? mapLegacyEnemyId(choice.combat) : null;
      TH.pendingWhatIf = choice.whatIfEnd || (choice.effect && choice.effect.whatIfEnd) || null;
      const delta = formatEffectSummary(choice.effect);
      const beforeChoice = inventorySnapshot();
      const sceneId = (TH.scene && TH.scene.id) ? TH.scene.id : 'scene';
      const claimKey = `${sceneId}_c${choiceIdx}`;

      if (TH.pendingCombat && !TH.pendingWhatIf) {
        // QA-004: Defer rewards, unlocks, verdict & advanceMainStep until the combat is actually WON!
        const effClone = choice.effect ? JSON.parse(JSON.stringify(choice.effect)) : {};
        G.pendingStoryCombatEffect = {
          enemyId: TH.pendingCombat,
          sceneId,
          sceneTitle: TH.scene.title || sceneId,
          choiceTitle: folioText(choice.title),
          delta,
          postVictoryVerdict: folioText(choice.verdict || ''),
          postVictorySeal: folioText(choice.seal || ''),
          effect: effClone,
        };
        addLog(`${TH.scene.title} · ${folioText(choice.title)}（克敌后兑现战果）`, 'fate');
      } else if (!TH.pendingWhatIf) {
        const eff = choice.effect || {};
        const hasAdvance = typeof eff.advanceMainStep === 'number';
        const hasRepeatableReward = Boolean(
          eff.stones || eff.merit || eff.wall || eff.hp || eff.fullHeal || eff.feedBuff
          || eff.addGu || eff.addGu2 || eff.addItem || eff.addItem2 || eff.addItem3
          || eff.ascendClassA
        );
        if (!G.claimedSceneRewards || typeof G.claimedSceneRewards !== 'object') G.claimedSceneRewards = {};
        if (!hasAdvance && hasRepeatableReward && G.claimedSceneRewards[claimKey]) {
          // QA-004: Prevent repeatable prep choices (e.g. Act 13 c1 +40 stones) from farming infinitely
          const flagOnly = {};
          if (eff.flag) flagOnly.flag = eff.flag;
          if (Array.isArray(eff.flags)) flagOnly.flags = eff.flags;
          if (Object.keys(flagOnly).length > 0) applyEventEffect(flagOnly);
          addLog(`${TH.scene.title} · ${folioText(choice.title)}（整备筹码此前已领）`, 'fate');
        } else {
          if (!hasAdvance && hasRepeatableReward) G.claimedSceneRewards[claimKey] = true;
          applyEventEffect(eff);
          addLog(TH.scene.title + ' · ' + folioText(choice.title) + (delta ? `（${delta}）` : ''), 'fate');
        }
        checkAutoFates();
        renderAll();
        saveGame(true);
      } else {
        addLog(`${TH.scene.title} · ${folioText(choice.title)}`, 'fate');
      }

      pushBacklog(G.heroName, folioText(choice.title));
      TH.selectedChoice = choice;
      TH.selectedDelta = TH.pendingCombat || TH.pendingWhatIf ? '' : inventoryChanges(beforeChoice).join(' · ');
      if (Array.isArray(choice.afterBeats) && choice.afterBeats.length > 0) {
        TH.afterQueue = choice.afterBeats.slice();
        const first = TH.afterQueue.shift();
        playQueuedTheaterBeat(first, 'after_beat', lastBeat);
      } else {
        showTheaterVerdict();
      }
    }, { awaitType: awaitPromptType });

    const onPromptDone = () => {
      if (!TH.open || TH.phase !== 'final_choice') return;
      const list = $('th-choices');
      if (list) {
        list.classList.remove('is-awaiting-type');
        list.removeAttribute('aria-hidden');
        focusTheaterAction(list.querySelector('button:not(:disabled)'));
        scrollTheaterFlowBottom(list.lastElementChild || list);
      } else {
        scrollTheaterFlowBottom();
      }
    };
    if (awaitPromptType) {
      $('th-stage')?.focus({ preventScroll: true });
      startTypewriter(finalPrompt, false, onPromptDone);
    } else {
      startTypewriter(finalPrompt, false);
      onPromptDone();
    }
  }

  function advanceTheater() {
    if (!TH.open || TH.phase === 'ritual') return;
    if (TH.timeCardActive) { skipTheaterTimeCard(); return; }
    if (finishTypewriterNow()) return;
    if (TH.phase === 'verdict') { closeTheater(); return; }
    if (TH.phase === 'micro_reply' && TH.replyQueue.length > 0) {
      const next = TH.replyQueue.shift();
      playQueuedTheaterBeat(next, 'micro_reply', TH.scene.beats[TH.beatIdx]);
      return;
    }
    if (TH.phase === 'after_beat') {
      if (TH.afterQueue.length > 0) {
        const next = TH.afterQueue.shift();
        playQueuedTheaterBeat(next, 'after_beat', TH.scene.beats.at(-1));
      } else {
        showTheaterVerdict();
      }
      return;
    }
    if (TH.phase === 'beat' || TH.phase === 'micro_reply') {
      TH.beatIdx += 1;
      if (TH.beatIdx >= TH.scene.beats.length) renderTheaterFinalDecision();
      else renderTheaterBeat();
    }
  }

  function closeTheater() {
    clearStageFx();
    resetTheaterActors();
    clearTheaterTimeCard();
    cleanupTheaterRitual();
    stopTypewriter();
    TH.open = false;
    setTheaterMenu(false);
    $('theater-modal').classList.remove('open');
    if ($('theater-modal').open) $('theater-modal').close();
    applySettings();
    syncAudioContext();
    setAudioMood('map');
    const combatId = TH.pendingCombat;
    const whatIfId = TH.pendingWhatIf;
    const cb = TH.onClose;
    const prevLoc = TH.prevLoc || (G ? G.loc : null);
    const prevSnap = hudSnapshotBeforeTheater;
    TH.pendingCombat = null;
    TH.pendingWhatIf = null;
    TH.onClose = null;
    TH.prevLoc = null;

    if (whatIfId) {
      renderAll();
      openWhatIfEnding(whatIfId);
      return;
    }

    // Canon Act 14 completion -> resolve and reveal Volume 1 Ending!
    if (G && G.flags && G.flags.vol1_completed && !G.endingSeen && !combatId) {
      const peakRank = Math.max(G.maxRankReached || 1, G.rank || 1);
      const endingKind = (G.brokenFates >= 4 && peakRank >= 3)
        ? 'eternal'
        : (G.infamy >= 35 ? 'demonic' : 'righteous');
      G.flags.vol1_ending = endingKind;
      G.endingSeen = true;
      renderAll();
      applyHudDiffGlint(prevSnap);
      hudSnapshotBeforeTheater = null;
      saveGame(true);
      showEnding(endingKind);
      return;
    }

    const nextMs = getCurrentMainStep();
    const dayDelta = (prevSnap && G) ? Math.max(0, (G.day || 0) - (prevSnap.day || 0)) : 0;
    if (nextMs && !combatId) {
      const targetLoc = nextMs.nodeId;
      const locChanged = Boolean(prevLoc && targetLoc && targetLoc !== prevLoc);
      selectedNodeId = targetLoc;
      G.loc = targetLoc;
      if (locChanged) delete G.worldPosition;
      renderAll();
      if (locChanged) {
        const minimal = isMinimalTransPace();
        if (dayDelta > 0) {
          const duskMs = minimal ? 260 : 600;
          playAudio('night_bell');
          playMapDayTransition(prevSnap.day, G.day, '岁序迁流', {
            totalDays: dayDelta,
            durationMs: duskMs,
          });
          const chainSeq = mapDayState.seq;
          const chainId = setTimeout(() => {
            if (TH.open || mapDayState.seq !== chainSeq) return;
            playMapTravelTransition(prevLoc, targetLoc, {
              frameFromFirst: true,
              holdMs: minimal ? 30 : 80,
              panMs: minimal ? 300 : 700,
            });
          }, duskMs);
          mapDayState.timers.push(chainId);
        } else {
          playMapTravelTransition(prevLoc, targetLoc, {
            frameFromFirst: true,
            holdMs: minimal ? 40 : 140,
            panMs: minimal ? 350 : 680,
          });
        }
      } else {
        if (dayDelta > 0) {
          playAudio('night_bell');
          playMapDayTransition(prevSnap.day, G.day, '岁序迁流', { totalDays: dayDelta });
        }
      }
    } else {
      renderAll();
    }
    applyHudDiffGlint(prevSnap);
    hudSnapshotBeforeTheater = null;
    if (combatId) {
      launchWorldCombat(combatId);
      return;
    }
    saveGame(true);
    if (cb) cb();
  }

  function openTheater(sceneId, onCloseCb = null) {
    const sc = S && S.resolveScene ? S.resolveScene(sceneId, G) : (S && S.SCENES ? S.SCENES[sceneId] : null);
    if (!sc) return;
    clearTheaterTimeCard();
    clearMapDayTransition();
    clearMapTravelTransition();
    resetTheaterActors();
    preloadTheaterExpressions(sc);
    hudSnapshotBeforeTheater = captureHudSnapshot();
    TH.prevLoc = G ? G.loc : null;
    TH.open = true;
    TH.scene = sc;
    TH.beatIdx = 0;
    TH.phase = 'beat';
    TH.onClose = onCloseCb;
    TH.pendingCombat = null;
    TH.pendingWhatIf = null;
    TH.replyQueue = [];
    TH.afterQueue = [];
    TH.selectedChoice = null;
    TH.selectedDelta = '';
    TH.backlog = [];
    TH.flowBeats = [];
    TH.activeBeat = null;
    TH.currentBg = '';
    TH.lastRenderedBg = '';
    TH.lastRenderedLens = '';
    TH.ritualPreGranted = new Set();
    if (sc.id === 'act2_cicada_liquor' && G.flags.discovered_cicada_awake) {
      for (const id of ['liquor', 'moonlight']) if (G.guBag.includes(id)) TH.ritualPreGranted.add(id);
    }
    if (sc.id === 'act4_caravan_jinsheng' && G && G.unlocks && !G.unlocks.workshopFull) {
      triggerSystemUnlock('workshop_full');
    }
    TH.inventory = inventorySnapshot();
    clearTimeout(TH.gainTimer);
    cancelAnimationFrame(purseFrame);
    $('th-purse').hidden = sc.id === 'act0_rebirth';
    $('th-stone-total').textContent = G.stones;
    $('th-gain').textContent = '';
    if ($('th-history')) $('th-history').replaceChildren();

    $('th-title').textContent = `${(sc.kicker || '').split(' · ')[0]} · ${(sc.title || '').split(' · ')[0]}`;
    setTheaterMenu(false);
    $('th-seal').classList.remove('stamped');
    $('th-skip-btn').classList.remove('hidden');
    $('th-backlog').classList.add('hidden');
    if ($('th-prefs')) $('th-prefs').classList.add('hidden');
    $('theater-modal').classList.add('open');
    if (!$('theater-modal').open) $('theater-modal').showModal();
    const boxInnerEl = $('th-box-inner');
    const boxEl = $('th-box');
    const stEl = $('th-stage');
    if (boxInnerEl) boxInnerEl.scrollLeft = 0;
    if (boxEl) boxEl.scrollLeft = 0;
    if (stEl) stEl.scrollLeft = 0;
    bindScrollFade(boxInnerEl, boxEl);
    applySettings();
    $('th-stage').focus({ preventScroll: true });

    const mood = sc.mood || (/flower_vault|blood_skull|act7|act13/.test(sceneId)
      ? 'cavern'
      : (/wolf|act10|act11/.test(sceneId) ? 'wolf_tide' : (/act14|epilogue/.test(sceneId) ? 'frost_finale' : 'rain')));
    setAudioMood(mood);
    if (sceneId === 'act0_rebirth' || sceneId === 'act1_prologue') playAudio('cicada');
    else playAudio('page');
    renderTheaterBeat();
  }

  function applyEventEffect(ef) {
    if (!ef || !G) return;
    if (ef.stones) { G.stones = Math.max(0, G.stones + ef.stones); if (ef.stones > 0) playAudio('coins'); }
    if (ef.merit) G.merit = Math.max(0, G.merit + ef.merit);
    if (ef.infamy) G.infamy = Math.max(0, G.infamy + ef.infamy);
    if (ef.praise) G.publicPraise = Math.max(0, (G.publicPraise || 0) + ef.praise);
    if (ef.wall) {
      G.wall = Math.min(getWallCap(), G.wall + ef.wall);
      syncHeroMaxHpFromWall({ healDelta: true, announce: true });
    }
    if (typeof ef.hp === 'number') G.hp = Math.max(1, Math.min(G.maxHp, Math.round(G.hp + ef.hp)));
    if (ef.apt && D.APTITUDES[ef.apt]) G.apt = ef.apt;
    if (ef.fullHeal) { G.hp = G.maxHp; G.startShieldBonus = Math.max(G.startShieldBonus || 0, 150); }
    if (ef.startShieldBonus) { G.startShieldBonus = Math.max(G.startShieldBonus || 0, ef.startShieldBonus); }
    if (ef.feedBuff) {
      G.guFeedBonus = Number(((G.guFeedBonus || 0) + ef.feedBuff).toFixed(2));
      toast(`养蛊精纯：全神通威能与回元永久 +${Math.round(ef.feedBuff * 100)}%`);
      addLog(`精材滋养空窍群蛊，永久获得【养蛊精纯】（全神通与回元 +${Math.round(G.guFeedBonus * 100)}%）！`, 'fate');
    }
    if (ef.unlockStele) { G.unlockedFog.stele = true; addLog('拨开迷雾：已锁定【花酒传承秘碑】坐标！', 'good'); }
    if (ef.unlockBloodSpring) { G.unlockedFog.bloodspring = true; addLog('地底震动：【地底血泉秘窟】终局决战坐标已显现！', 'fate'); }
    const grantOrEvolve = (rawId) => {
      const gid = mapLegacyGuId(rawId);
      const spec = STORY_EVOLVED_GU_SPEC[gid];
      if (spec) grantStoryEvolvedGu(gid, spec.mothers, spec.fallbackStones, spec.fallbackItem);
      else addGu(gid);
    };
    if (ef.addGu) grantOrEvolve(ef.addGu);
    if (ef.addGu2) grantOrEvolve(ef.addGu2);
    if (ef.removeGu) {
      const rg = mapLegacyGuId(ef.removeGu);
      G.guBag = G.guBag.filter((id) => id !== rg);
      G.equippedGu = G.equippedGu.filter((id) => id !== rg);
    }
    if (ef.addItem) {
      if (ef.addItem === 'toad_mud' && G.flags && (G.flags.did_canon_toad_gamble || G.flags.caravan_resolved)) {
        addLog('紫金蛤蟆前番已当场售得五百元石，不作重复缴获。', 'good');
      } else {
        addItem(ef.addItem, ef.addItemQty || 1);
      }
    }
    if (ef.addItem2) addItem(ef.addItem2, 1);
    if (ef.addItem3) addItem(ef.addItem3, 1);
    if (ef.removeItem) addItem(ef.removeItem, -(ef.removeItemQty || 1));
    if (ef.flag) G.flags[ef.flag] = true;
    if (Array.isArray(ef.flags)) ef.flags.forEach((f) => { G.flags[f] = true; });
    if (G.flags.got_heavenly_lotus) G.flags.has_heavenly_lotus = true;
    if (G.flags.opened_vault_layer2) G.flags.got_flower_vault = true;
    if (ef.metChar) recordMetChar(ef.metChar);
    if (ef.setWanted && G.wanted) G.wanted[ef.setWanted] = true;
    if (ef.clearWanted && G.wanted) G.wanted[ef.clearWanted] = false;
    if (ef.bloodClue) {
      if (!G.bloodClues) G.bloodClues = { flower: false, record: false, key: false };
      if (!G.bloodClues[ef.bloodClue]) {
        G.bloodClues[ef.bloodClue] = true;
        const cnt = getBloodClueCount();
        toast(`青茅暗秘 · 血脉疑云 (${cnt}/3) 已记录`);
        addLog(`【青茅暗秘】记入地底疑云 (${cnt}/3)——前路踏入秘窟时，必有先机。`, 'fate');
      }
    }
    if (ef.ascendClassA && !G.flags._appliedClassA) {
      G.flags._appliedClassA = true;
      G.maxRankReached = Math.max(G.maxRankReached || 1, G.rank || 1);
      G.apt = 'A';
      G.wall = 100;
      G.bonusHp = (G.bonusHp || 0) + 150;
      syncHeroMaxHpFromWall({ healDelta: false, announce: false });
      G.hp = G.maxHp;
      if (!G.guBag.includes('blood_skull')) addGu('blood_skull');
      playAudio('breakthrough');
      toast('逆天改命！血颅炼族大成，空窍永久晋升【甲等 · 90%】！');
      addLog('逆天改命！催动四转血颅蛊洗窍，丙等凡资永久蜕变【甲等 90%】！', 'fate');
    }
    if (ef.unlockSystem) triggerSystemUnlock(ef.unlockSystem);
    if (ef.breakFate) breakFate(ef.breakFate);
    if (typeof ef.advanceMainStep === 'number' && G.mainStep < ef.advanceMainStep) {
      const maxStep = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS.length - 1 : 14;
      G.mainStep = Math.min(maxStep, ef.advanceMainStep);
      const nextStepDef = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS[G.mainStep] : null;
      if (nextStepDef && Array.isArray(nextStepDef.unlockNodes)) {
        if (nextStepDef.unlockNodes.includes('stele')) G.unlockedFog.stele = true;
        if (nextStepDef.unlockNodes.includes('bloodspring')) G.unlockedFog.bloodspring = true;
      }
    }
  }

  /* ==================== LIGHT SANDBOX DOSSIER EVENTS & REBUILT STONE GAMBLING (QA-003) ==================== */
  function launchMainStep(ms) {
    if (!ms) return;
    if (ms.sceneId === 'act4_caravan_jinsheng') {
      if (G && G.unlocks && !G.unlocks.workshopFull) {
        triggerSystemUnlock('workshop_full');
        renderAll();
        saveGame(true);
      }
      const brief = $('caravan-brief');
      if (brief.open) return;
      const enemy = D.ENEMIES.jia_jinsheng;
      const v4Mult = enemy.aiArchetype === 'brawler_tutorial' ? 3.2 : (enemy.rank >= 5 ? 7.2 : enemy.rank >= 3 ? 6.0 : enemy.rank === 2 ? 5.0 : 4.2);
      const hardHp = ['hard', 'asura'].includes(G.difficulty) ? 1.22 : 1;
      const enemyHp = Math.round(enemy.hp * v4Mult * hardHp);
      const stats = calcHeroCombatStats(G);
      const slots = G.equippedGu.map(id => D.GU_DB[id]?.name).filter(Boolean).join('、');
      $('caravan-brief-stats').textContent = `我方：${stats.rk.short}${stats.stage.name} · 气血 ${Math.round(G.hp)}/${stats.maxHp} · 已配 ${G.equippedGu.length}/${stats.rk.slots} 蛊（${slots || '月光蛊'}） | 敌方：${enemy.title} · 气血 ${enemyHp}`;
      if ($('caravan-brief-hint')) {
        $('caravan-brief-hint').textContent = `破局签：贾金生起商玉反震罩时，可贴近朝他按 [Q] 破招，或侧向走位避开扇形金钱镖。完整商队行市与三足蛊鼎已开启，点「回图备战」可先配第 3 蛊或温养！`;
      }
      brief.returnValue = '';
      brief.onclose = () => { if (brief.returnValue === 'enter') openTheater(ms.sceneId); };
      brief.showModal();
      return;
    }
    if (ms.eventId) openEvent(ms.eventId);
    else openTheater(ms.sceneId);
  }

  function folioText(value) {
    return String(value ?? '')
      .replace(/[#*0-9]\uFE0F?\u20E3|[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D]/gu, '')
      .replace(/☠/g, '')
      .trim();
  }

  function showNarrativeFolio(id, view = '') {
    const modal = $(id);
    modal.dataset.view = view;
    const sheet = modal.firstElementChild;
    modal.classList.add('open');
    sheet.tabIndex = -1;
    sheet.focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }

  function openEvent(eventId) {
    const ev = D.resolveEvent ? D.resolveEvent(eventId, G) : D.EVENTS[eventId];
    if (!ev) return;
    $('ev-title').textContent = folioText(ev.title);
    $('ev-tag').textContent = folioText(ev.tag);
    $('ev-img').src = ev.img;
    if ($('ev-ctx')) { $('ev-ctx').classList.add('hidden'); $('ev-ctx').textContent = ''; }
    $('ev-body').textContent = folioText(ev.body);
    $('ev-verdict').textContent = '';
    $('ev-close-btn').classList.add('hidden');
    $('ev-seal').classList.remove('stamped');

    const chWrap = $('ev-choices');
    chWrap.innerHTML = ev.choices.map((c, idx) => {
      const cant = c.reqStones && G.stones < c.reqStones;
      const costLine = c.reqStones
        ? `<span class="cd">${cant ? `需 ${c.reqStones} 元石 · 不足` : `耗 ${c.reqStones} 元石`}</span>`
        : '';
      return `
        <button type="button" class="choice-btn" data-eci="${idx}" ${cant ? 'disabled' : ''}>
          <span class="th-key-hint">${idx + 1}</span>
          <span class="ct">${folioText(c.title)}</span>
          ${costLine}
        </button>`;
    }).join('');

    chWrap.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = ev.choices[Number(btn.dataset.eci)];
        chWrap.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });
        const delta = formatEffectSummary(ch.effect);
        if (ch.combat) {
          const eid = mapLegacyEnemyId(ch.combat);
          if (ch.effect && Object.keys(ch.effect).length > 0) {
            G.pendingStoryCombatEffect = {
              enemyId: eid,
              sceneId: eventId,
              sceneTitle: ev.title || eventId,
              choiceTitle: folioText(ch.title),
              delta,
              effect: JSON.parse(JSON.stringify(ch.effect)),
            };
          }
          addLog(`${ev.title} · ${ch.verdict}`, 'good');
          renderVerdictWithDelta($('ev-verdict'), ch.verdict, '');
        } else {
          applyEventEffect(ch.effect || {});
          addLog(`${ev.title} · ${ch.verdict}${delta ? `（${delta}）` : ''}`, 'good');
          renderVerdictWithDelta($('ev-verdict'), ch.verdict, delta);
        }
        $('ev-seal-img').src = `${D.ART}/ui/ui_cinnabar_seal_v01.png`;
        $('ev-seal-txt').textContent = folioText(ch.seal);
        $('ev-seal').dataset.ink = 'cinnabar';
        $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
        playAudio('seal');

        const closeBtn = $('ev-close-btn');
        closeBtn.textContent = ch.combat ? '拔蛊迎战' : '收卷归图';
        closeBtn.classList.remove('hidden');
        closeBtn.focus({ preventScroll: true });
        closeBtn.onclick = () => {
          $('event-modal').classList.remove('open');
          checkAutoFates();
          const nextMs = getCurrentMainStep();
          if (nextMs && !ch.combat) {
            selectedNodeId = nextMs.nodeId;
            G.loc = nextMs.nodeId;
            delete G.worldPosition;
          }
          renderAll(); saveGame(true);
          if (ch.combat) launchWorldCombat(ch.combat);
        };
      });
    });
    showNarrativeFolio('event-modal');
    playAudio('page');
  }

  function openStoneGambling() {
    // 1. One-time canon highlight (QA-045: only fallback post-caravan_resolved so Ch4 pre-combat prep never double-dips toad sale!)
    if (G.flags.caravan_resolved && !G.flags.did_canon_toad_gamble) {
      $('ev-title').textContent = '赌石坊 · 五块紫金石截胡';
      $('ev-tag').textContent = '贾家商队 · 先知奇石局（仅此一次）';
      $('ev-img').src = `${D.ART}/events/event_caravan_stone_gambling_v01.png`;
      if ($('ev-ctx')) {
        $('ev-ctx').innerHTML = `
          <div class="ev-ctx-line"><span class="ctx-k">局势</span><span class="ctx-v">五块紫金石打包价 160 元石 · 耗 1 日 · 贾金生正盯梢</span></div>
          <div class="ev-ctx-line"><span class="ctx-k">先知</span><span class="ctx-v">第四石内藏二转【癞土蛤蟆】，可当场高价转手并顺势洗白酒虫来源</span></div>`;
        $('ev-ctx').classList.remove('hidden');
      }
      $('ev-body').textContent = '赌石帐案头赫然摆着前世记忆中那五块紫金原石，贾金生正负手在旁端详。只需抢先拍下整组五石，剖出二转【癞土蛤蟆】即可狠赚一笔，更可借第六石洗净酒虫来历。';
      $('ev-verdict').textContent = '';
      $('ev-seal').classList.remove('stamped');
      $('ev-close-btn').classList.remove('hidden');
      $('ev-close-btn').textContent = '改日再议';
      $('ev-close-btn').onclick = () => $('event-modal').classList.remove('open');

      const cant = G.stones < 160;
      const choices = [
        {
          t: '拍下五石剖出癞土蛤蟆，当场高价售予贾金生',
          cd: cant ? '需 160 元石 · 不足' : '耗 160 元石 · 耗 1 日',
          disabled: cant,
          fn: () => {
            G.stones += 340;
            G.flags.did_canon_toad_gamble = true;
            G.flags.laundered_liquor = true;
            playAudio('stone_crack');
            setTimeout(() => playAudio('coins'), 220);
            return { seal: '大涨', text: '解石刀落，泥黄霞光冲账！二转【癞土蛤蟆】刚一露面，贾金生便按捺不住拍下五百元石收走；你顺手带走第六块石料，酒虫来源从此天衣无缝。', delta: '净赚 +340 元石 · 酒虫来历已洗白' };
          },
        },
        {
          t: '拍下五石自留【癞土蛤蟆】入囊待沽',
          cd: cant ? '需 160 元石 · 不足' : '耗 160 元石 · 耗 1 日',
          disabled: cant,
          fn: () => {
            G.stones -= 160;
            addItem('toad_mud', 1);
            G.flags.did_canon_toad_gamble = true;
            G.flags.laundered_liquor = true;
            playAudio('stone_crack');
            return { seal: '收蛊', text: '你力排众议将活生生的二转【癞土蛤蟆】收入行囊，引得满帐商贾侧目——随时可在行囊按 360 元石原价出手，亦顺手借第六石洗白了酒虫。', delta: '元石 -160 · 得【癞土蛤蟆】' };
          },
        },
      ];
      const chWrap = $('ev-choices');
      chWrap.innerHTML = choices.map((c, idx) => `
        <button type="button" class="choice-btn" data-gi="${idx}" ${c.disabled ? 'disabled' : ''}>
          <span class="th-key-hint">${idx + 1}</span><span class="ct">${c.t}</span><span class="cd">${c.cd}</span>
        </button>`).join('');
      chWrap.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const c = choices[Number(btn.dataset.gi)];
          if (c.disabled) return;
          chWrap.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });
          const out = c.fn();
          addLog(`紫金石截胡 · ${out.text}`, 'fate');
          renderVerdictWithDelta($('ev-verdict'), out.text, out.delta);
          $('ev-seal-img').src = `${D.ART}/ui/ui_cinnabar_seal_v01.png`;
          $('ev-seal-txt').textContent = out.seal;
          $('ev-seal').dataset.ink = 'cinnabar';
          $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
          playAudio('seal');
          $('ev-close-btn').textContent = '收卷离开';
          $('ev-close-btn').focus({ preventScroll: true });
          $('ev-close-btn').onclick = () => { $('event-modal').classList.remove('open'); advanceDay('紫金赌石'); };
          renderAll(); saveGame(true);
        });
      });
      showNarrativeFolio('event-modal');
      playAudio('page');
      return;
    }

    // 2. Regular Gambling with 4 Hard Locks (QA-003): lifetime 6, 1/day + advanceDay, daily locked luckyIdx, suspicion -8%/win
    const MAX_LIFETIME = 6;
    if ((G.gambleTotal || 0) >= MAX_LIFETIME) {
      toast('赌石坊掌柜已对你生出戒心，本季石料全数封盘（生涯限 6 次）。');
      addLog('赌石坊掌柜见你眼光毒辣，已婉拒再售封蛊原石。', 'warn');
      return;
    }
    if (G.lastGambleDay === G.day) {
      toast('赌石坊每日仅开一盘，明日再来挑石。');
      return;
    }

    const GAMBLE_HINTS = {
      green_skin: '石皮泛着微潮青气，隐隐有蛊虫振翅余温',
      old_pit: '裂纹深处渗出极淡的古铜与赤金灵韵',
      purple_gold: '沉重如铅，内部传来极其沉稳的灵虫脉动',
    };
    const tiers = Array.isArray(D.GAMBLE_TIERS) && D.GAMBLE_TIERS.length ? D.GAMBLE_TIERS : [
      { id: 'green_skin', name: '青皮顽石', cost: 36, luckyBase: 0.60, blindRate: 0.24, stoneWin: 58, foodPool: ['zhixin_grass', 'boar_meat', 'bamboo_mash'], guPool: ['white_boar', 'black_boar', 'jade_skin'], fallbackRelic: 'bronze_relic' },
      { id: 'old_pit', name: '斑驳老坑石', cost: 64, luckyBase: 0.64, blindRate: 0.25, stoneWin: 106, matPool: ['calm_incense', 'blood_vial', 'iron_ore'], guPool: ['love_parting', 'shadow_wound', 'moon_blade'], fallbackRelic: 'iron_relic' },
      { id: 'purple_gold', name: '紫金奇石', cost: 100, luckyBase: 0.68, blindRate: 0.26, stoneWin: 170, matPool: ['ice_lotus', 'blood_vial', 'calm_incense'], guPool: ['white_jade', 'hairy_zombie', 'canopy'], fallbackRelic: 'iron_relic' },
    ];
    // Daily lock lucky index so closing & reopening cannot reroll
    if (G.gambleLuckyDay !== G.day) {
      G.gambleLuckyDay = G.day;
      G.gambleLuckyIdx = Math.floor(Math.random() * tiers.length);
      saveGame(true);
    }
    const luckyIdx = G.gambleLuckyIdx % tiers.length;
    const suspPen = Math.min(0.40, (G.gambleWins || 0) * 0.08);
    const remainQuota = MAX_LIFETIME - (G.gambleTotal || 0);

    $('ev-title').textContent = '商队赌石坊 · 剖石见蛊';
    $('ev-tag').textContent = `贾家商队 · 余次 ${remainQuota}/${MAX_LIFETIME}`;
    $('ev-img').src = `${D.ART}/events/event_caravan_stone_gambling_v01.png`;
    if ($('ev-ctx')) {
      $('ev-ctx').innerHTML = `
        <div class="ev-ctx-line"><span class="ctx-k">规则</span><span class="ctx-v">每日限解 1 石 · 耗 1 日 · 本局余 ${remainQuota} 次机会</span></div>
        <div class="ev-ctx-line"><span class="ctx-k">警觉</span><span class="ctx-v ${suspPen > 0 ? 'warn' : ''}">连赢起疑：已中 ${G.gambleWins || 0} 次（成率 -${Math.round(suspPen * 100)}%）</span></div>`;
      $('ev-ctx').classList.remove('hidden');
    }
    const luckyTier = tiers[luckyIdx];
    const luckyHint = luckyTier.hint || GAMBLE_HINTS[luckyTier.id] || '内藏一线生机';
    $('ev-body').textContent = `贾家赌石帐内人声鼎沸，今日案上摆着三块刚开箱的封蛊原石。\n\n【五百年先知洞察】：凭前世辨石绝艺，你隐约感应到【${luckyTier.name}】——${luckyHint}。`;
    $('ev-verdict').textContent = '';
    $('ev-close-btn').classList.remove('hidden');
    $('ev-close-btn').textContent = '暂离赌坊';
    $('ev-close-btn').onclick = () => $('event-modal').classList.remove('open');
    $('ev-seal').classList.remove('stamped');

    const chWrap = $('ev-choices');
    chWrap.innerHTML = tiers.map((st, idx) => {
      const cant = G.stones < st.cost;
      return `
        <button type="button" class="choice-btn" data-gi="${idx}" ${cant ? 'disabled' : ''}>
          <span class="th-key-hint">${idx + 1}</span>
          <span class="ct">${st.name}</span>
          <span class="cd">${cant ? `需 ${st.cost} 元石 · 不足` : `耗 ${st.cost} 元石 · 耗 1 日`}</span>
        </button>`;
    }).join('');

    chWrap.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.gi);
        const st = tiers[idx];
        if (G.stones < st.cost) return;
        chWrap.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });
        G.stones -= st.cost;
        G.gambleTotal = (G.gambleTotal || 0) + 1;
        G.lastGambleDay = G.day;
        playAudio('stone_crack');

        const baseChance = idx === luckyIdx ? (st.luckyBase ?? st.luckyHit ?? 0.62) : (st.blindRate ?? st.baseHit ?? 0.25);
        const hitChance = Math.max(0.18, baseChance - suspPen);
        const roll = Math.random();
        let seal = '空石';
        let verdict = '';
        let delta = `元石 -${st.cost}`;

        if (roll < hitChance) {
          seal = '大涨';
          G.gambleWins = (G.gambleWins || 0) + 1;
          playAudio('coins');
          const p = Math.random();
          const guPool = (Array.isArray(st.guPool) ? st.guPool : []).filter((id) => D.GU_DB[id] && !G.guBag.includes(id));
          const foodPool = (Array.isArray(st.foodPool) ? st.foodPool : []).filter((id) => D.ITEMS[id]);
          const matPool = (Array.isArray(st.matPool) ? st.matPool : []).filter((id) => D.ITEMS[id]);
          const relicId = (st.fallbackRelic === 'iron_relic' && G.rank < 2 && D.ITEMS.bronze_relic)
            ? 'bronze_relic'
            : (st.fallbackRelic && D.ITEMS[st.fallbackRelic] ? st.fallbackRelic : 'bronze_relic');
          const winSt = Number(st.stoneWin) || Math.round(st.cost * 1.65);

          if (p < 0.36 && guPool.length > 0) {
            const won = guPool[Math.floor(Math.random() * guPool.length)];
            addGu(won);
            verdict = `刀锋入石三寸，幽光暴涨！竟从【${st.name}】中剖出一只活生生的【${D.GU_DB[won].name}】！`;
            delta = `得奇蛊【${D.GU_DB[won].name}】`;
          } else if (p < 0.68 && foodPool.length > 0) {
            const foodPick = foodPool[Math.floor(Math.random() * foodPool.length)];
            const backSt = Math.max(18, Math.round(winSt * 0.58));
            addItem(foodPick, 1);
            G.stones += backSt;
            verdict = `石皮脆裂，竟剖出新鲜【${D.ITEMS[foodPick].name}】与玉髓碎料，当场回笼 +${backSt} 元石！`;
            delta = `得【${D.ITEMS[foodPick].name}】 · 回笼 +${backSt} 元石`;
          } else if (p < 0.68 && matPool.length > 0) {
            const matPick = matPool[Math.floor(Math.random() * matPool.length)];
            const backSt = Math.max(24, Math.round(winSt * 0.56));
            addItem(matPick, 1);
            G.stones += backSt;
            verdict = `老坑见喜！从【${st.name}】剖出【${D.ITEMS[matPick].name}】并售出边角玉髓，回笼 +${backSt} 元石！`;
            delta = `得【${D.ITEMS[matPick].name}】 · 回笼 +${backSt} 元石`;
          } else if (p < 0.84 && D.ITEMS[relicId]) {
            addItem(relicId, 1);
            verdict = `宝光溢帐！从【${st.name}】剖出一枚价值连城的【${D.ITEMS[relicId].name}】！`;
            delta = `得【${D.ITEMS[relicId].name}】`;
          } else {
            G.stones += winSt;
            const net = winSt - st.cost;
            verdict = `赌石大涨！【${st.name}】石芯玉髓成色上佳，当场转手卖出 +${winSt} 元石！`;
            delta = net >= 0 ? `收回 +${winSt} 元石（净赚 +${net}）` : `收回 +${winSt} 元石`;
          }
          addLog(`赌石大涨：${verdict}`, 'fate');
        } else {
          verdict = '解石刀剖开只见一团早已死绝风化的废石死虫，白白亏了本钱。';
          addLog(`赌石失利：剖开【${st.name}】仅得废石（-${st.cost} 元石）`, 'warn');
        }

        renderVerdictWithDelta($('ev-verdict'), verdict, delta);
        $('ev-seal-img').src = seal === '大涨' ? `${D.ART}/ui/ui_cinnabar_seal_v01.png` : `${D.ART}/ui/ui_seal_cinnabar_void_v01.png`;
        $('ev-seal-txt').textContent = seal;
        $('ev-seal').dataset.ink = seal === '大涨' ? 'cinnabar' : 'soot';
        $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
        playAudio('seal');
        $('ev-close-btn').textContent = '收卷离开';
        $('ev-close-btn').focus({ preventScroll: true });
        $('ev-close-btn').onclick = () => { $('event-modal').classList.remove('open'); advanceDay('赌石解石'); };
        renderAll(); saveGame(true);
      });
    });
    showNarrativeFolio('event-modal');
    playAudio('page');
  }

  /* ==================== WHAT-IF SHORT ENDINGS & CHECKPOINT ROLLBACK ==================== */
  const FALLBACK_WHAT_IF = {
    whatif_kill_fangzheng: {
      kicker: '偏锋命轨 · 年末大比戮弟',
      title: '同室操戈 · 执法堂镇压伏诛',
      img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
      desc: '你在年末演武台上众目睽睽之下痛下杀手，甲等天骄古月方正毙命当场。古月博震怒之下亲手祭出四转月旋蛊封锁山寨，你纵有五百年魔道心计，在一转微末修为下终究无力抗衡全族倾力围杀。',
    },
    whatif_defy_jiafu: {
      kicker: '偏锋命轨 · 竹君子泄密',
      title: '公堂败露 · 四转贾富雷霆拿人',
      img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
      desc: '竹君子骤然枯黄，贾金生死因当堂败露！四转巨商贾富含怒出手，三寨家老无一敢替丙等少年出头。商队铁牢锁尽前程，南疆五百年大计未及展开便已折戟青茅。',
    },
    whatif_abandon_bloodskull: {
      kicker: '偏锋命轨 · 弃血颅守庸资',
      title: '丙等困顿 · 冰海之下无路登仙',
      img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
      desc: '你放过了血颅洗窍的唯一契机，携残缺丙等四成三空窍狼狈遁出冰封青茅。此后数载虽苟活南疆，却因资质天花板死锁终生无望高转，终在一场寻常魔修截杀中陨落荒谷。',
    },
    whatif_refuse_yinyang: {
      kicker: '偏锋命轨 · 弃阳蛊绝冰魄',
      title: '十绝爆灭 · 青茅山同归于尽',
      img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
      desc: '你不愿交出阳蛊换取联手，临死反扑的白凝冰引爆北冥冰魄体！百里霜潮顷刻吞没整座青茅山脉，无论一代老祖、铁血冷还是你，皆在无尽寒渊中化作冰雕。',
    },
  };
  FALLBACK_WHAT_IF.whatif_bamboo_expose = FALLBACK_WHAT_IF.whatif_defy_jiafu;
  FALLBACK_WHAT_IF.whatif_spared_blood_skull = FALLBACK_WHAT_IF.whatif_abandon_bloodskull;
  FALLBACK_WHAT_IF.whatif_kill_bai_no_yang = FALLBACK_WHAT_IF.whatif_refuse_yinyang;

  function openWhatIfEnding(whatIfId) {
    const dict = (S && S.WHAT_IF_ENDINGS) || {};
    const info = dict[whatIfId] || FALLBACK_WHAT_IF[whatIfId] || {
      kicker: '偏锋命轨 · 歧路折戟',
      title: '一念之差 · 逆天路断',
      img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
      desc: '此步偏离求生正轨，强敌环伺之下终究无力回天。好在春秋蝉尚留一丝微鸣，可逆流光阴重回抉择之前。',
    };
    recordWhatIfSeen(whatIfId);
    playAudio('break');
    $('end-img').src = info.bg || info.img || `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`;
    $('end-kicker').textContent = folioText(info.badge || info.kicker || '偏锋命轨');
    $('end-title').textContent = folioText(info.title || '歧路折戟');
    const descEl = $('end-desc');
    const mainText = folioText(info.text || info.desc || info.body || '');
    descEl.replaceChildren(document.createTextNode(mainText));
    if (info.note) {
      descEl.append(document.createElement('br'), document.createElement('br'), document.createTextNode(folioText(info.note)));
    }
    $('end-stats').innerHTML = `
      <span><small>历时</small><strong>${G.day}日</strong></span>
      <span><small>境界</small><strong>${getRankDef().name}</strong></span>
      <span><small>已观偏锋</small><strong>${(META.whatIfSeen || []).length} / 4</strong></span>
      <span><small>恶名</small><strong>${G.infamy}</strong></span>
    `;
    $('btn-end-keep').hidden = true;
    const rb = $('btn-end-rollback');
    const showRb = Boolean(G && G.checkpoint && G.checkpoint.state);
    if (rb) {
      rb.textContent = '春秋蝉微鸣 · 逆流回溯';
      rb.classList.remove('hidden');
      rb.hidden = !showRb;
    }
    resetEndRestartArm(showRb);
    showNarrativeFolio('ending-modal');
    if (rb && showRb) rb.focus({ preventScroll: true });
  }

  /* ==================== COMBAT BRIDGE & POST-BATTLE 3-TIER VERDICT ==================== */
  function openBattleReceipt() {
    const report = G.battleReceipt;
    const enemy = report && D.ENEMIES[report.enemyId];
    if (!enemy) return;
    const { res, next } = report;
    if (report.pendingDisposition) {
      openPostBattleVerdict(enemy, next.baseStones, res, next.advanced);
      return;
    }
    $('ev-title').textContent = `斗法结算 · ${enemy.name}`;
    $('ev-tag').textContent = res.outcome === 'flee' ? '遁离战场' : '胜';
    $('ev-img').src = enemy.stage;
    $('ev-seal').classList.remove('stamped');
    $('ev-choices').replaceChildren();
    $('ev-ctx').classList.add('hidden');
    const rc = res.recap || {};
    const duration = res.elapsedSec ?? rc.elapsedSec;
    const time = Number.isFinite(duration) ? duration + ' 秒' : '旧战报';
    const grade = res.grade || rc.grade;
    const highlights = [rc.reflects && '借力打力 ' + rc.reflects + ' 次', rc.executes && '断脉处决 ' + rc.executes + ' 次'].filter(Boolean);
    $('ev-body').textContent = `交手　${time}　·　最高连击　${rc.maxCombo || 0}\n破招　${rc.breaks || 0} 次　·　极限闪避　${rc.dodges || 0} 次${highlights.length ? '\n' + highlights.join('　·　') : ''}${grade ? '\n战评　' + grade + '印\n连携　' + (rc.reactions || 0) + ' 次　·　机关　' + (rc.terrainTriggers || 0) + ' 次' + ((res.gradeTags || rc.gradeTags || []).length ? '\n勋签　' + (res.gradeTags || rc.gradeTags).join(' · ') : '') : ''}\n余血　${res.heroHp} / ${res.heroMaxHp}\n余元　${res.heroEss} / ${res.heroMaxEss}\n耗石　${res.stonesSpent || 0}`;
    $('ev-verdict').textContent = report.changes.length ? report.changes.join('　·　') : (next.baseStones !== undefined ? '处置败者后清点余财' : '此战无额外收获');
    const btn = $('ev-close-btn');
    btn.textContent = next.baseStones !== undefined ? '处置败者' : (next.scene || next.ending ? '续读章回' : '收卷归图');
    btn.classList.remove('hidden');
    btn.onclick = () => {
      $('event-modal').classList.remove('open');
      btn.onclick = null;
      if (next.baseStones !== undefined) {
        report.pendingDisposition = true;
        saveGame(true);
        openPostBattleVerdict(enemy, next.baseStones, res, next.advanced);
        return;
      }
      delete G.battleReceipt;
      saveGame(true);
      if (next.scene) openTheater(next.scene, next.ending ? () => showEnding(next.ending) : null);
      else if (next.ending) showEnding(next.ending);
      else if (next.day) advanceDay(next.day);
      else renderAll();
    };
    showNarrativeFolio('event-modal', 'battle-receipt');
    btn.focus({ preventScroll: true });
  }

  function launchWorldCombat(rawEnemyId, field = null) {
    const enemyId = mapLegacyEnemyId(rawEnemyId);
    const edefCheck = D.ENEMIES[enemyId];
    if (!edefCheck) return;
    W.pause();
    G.worldEncounter = field || null;
    // QA-024: Always snapshot pre-battle checkpoint & live auto-save before ANY combat so defeat can retry cleanly
    (G.encounteredEnemies ||= {})[enemyId] = true;
    G.activeEncounter = enemyId;
    saveCheckpoint(`战前 · ${edefCheck.name}`);
    saveGame(true);

    const prevMainStep = G.mainStep || 0;
    const pendingStory = (!field && G.pendingStoryCombatEffect && G.pendingStoryCombatEffect.enemyId === enemyId)
      ? G.pendingStoryCombatEffect
      : null;
    const prevStartShield = G.startShieldBonus || 0;
    const tempCombatShield = (pendingStory && pendingStory.effect && Number(pendingStory.effect.startShieldBonus)) || 0;
    if (tempCombatShield > 0) {
      G.startShieldBonus = Math.max(prevStartShield, tempCombatShield);
    }

    C.start(G, enemyId, (res) => {
      G.activeEncounter = null;
      G.worldEncounter = null;
      if (field) {
        W.grantGrace(field.kind);
        if (field.kind === 'patrol' && res.outcome !== 'defeat') G.worldPatrolDay = G.day;
      }
      syncAudioContext();
      setAudioMood('map');
      G.stones = Math.max(0, G.stones - (res.stonesSpent || 0));
      const beforeRewards = inventorySnapshot();
      const finishWithReceipt = next => {
        G.battleReceipt = { enemyId, res, changes: inventoryChanges(beforeRewards), next };
        renderAll();
        saveGame(true);
        openBattleReceipt();
      };
      const edef = D.ENEMIES[enemyId];

      if (res.outcome === 'flee') {
        G.hp = Math.max(30, Math.round(res.heroHp || 0));
        // QA-004: Clear deferred story & pursuit rewards on flee; restore any temp pre-combat shield
        G.pendingStoryCombatEffect = null;
        if (tempCombatShield > 0) G.startShieldBonus = prevStartShield;
        if (edef.isPursuer || G.pendingPursuitReward || field?.kind === 'patrol') {
          G.pendingPursuitReward = null;
          const wound = Math.max(24, Math.round(G.maxHp * 0.22));
          const drop = Math.min(35, G.stones);
          G.hp = Math.max(20, G.hp - wound);
          G.stones -= drop;
          addLog(`你在【${edef.name}】合围中仓皇遁逃，背负追击伤势（气血 -${wound}${drop ? `、遗失 ${drop} 元石` : ''}），先前战利品全数落空！`, 'warn');
          toast(`遁逃负伤 -${wound} 气血，战利落空`);
        } else {
          addLog(`你施展身法从【${edef.name}】手中抽身退避，可先备战再战。`, 'warn');
        }
        finishWithReceipt({});
        return;
      }
      if (res.outcome === 'defeat') {
        G.hp = 0;
        G.pendingPursuitReward = null;
        G.pendingStoryCombatEffect = null;
        if (tempCombatShield > 0) G.startShieldBonus = prevStartShield;
        const rkCur = getRankDef();
        G.lastCombatRecap = {
          ...(res.recap || {}),
          turns: res.turns || (res.recap && res.recap.turns) || 1,
          enemyName: edef.name,
          enemyRank: edef.rank,
          tacticHint: edef.tacticHint || '',
          hungerDays: G.hungerDays || (G.guHungry ? 1 : 0),
          emptySlots: Math.max(0, rkCur.slots - G.equippedGu.length),
          wall: G.wall,
          wallCap: getWallCap(),
          canLiquorBreak: canLiquorWallBreak(G),
          hasAperture: Boolean(G.unlocks && G.unlocks.aperture),
          hasMarket: Boolean(G.unlocks && (G.unlocks.clanMarket || G.unlocks.workshopFull)),
        };
        addLog(`败于【${edef.name}】之手，空窍震裂！`, 'warn');
        renderAll();
        // Do NOT overwrite auto-save with dead hp=0 state; keep pre-battle live save intact!
        showEnding('shatter');
        return;
      }

      // VICTORY! Strictly floor surviving HP >= 1 & grant +1 Gu mastery to equipped Gu
      G.hp = Math.max(1, Math.round(res.heroHp || 0));
      if (field) {
        if (field.kind === 'roam' && field.day === G.day) {
          const record = G.worldRoam?.day === G.day ? G.worldRoam
            : (G.worldRoam = { day: G.day, clearedIds: [], rewardedCount: 0 });
          if (!record.clearedIds.includes(field.id)) {
            record.clearedIds.push(field.id);
            if (record.rewardedCount < 2) {
              record.rewardedCount++;
              const reward = [0, 15, 27, 44][Math.min(3, G.rank)] || 15;
              G.stones += reward;
              if (field.food) addItem(field.food);
              addLog('野外猎获 · 元石 +' + reward, 'good');
            }
          }
        }
        G.equippedGu.forEach(gid => addGuMasteryPts(gid, 1));
        finishWithReceipt({});
        return;
      }
      G.defeated[enemyId] = (G.defeated[enemyId] || 0) + 1;
      G.equippedGu.forEach((gid) => addGuMasteryPts(gid, 1));

      // QA-004: Settle deferred story-choice rewards / unlocks / advanceMainStep ONLY on genuine victory!
      if (G.pendingStoryCombatEffect && G.pendingStoryCombatEffect.enemyId === enemyId) {
        const settled = G.pendingStoryCombatEffect;
        G.pendingStoryCombatEffect = null;
        const eff = settled.effect ? { ...settled.effect } : {};
        if (tempCombatShield > 0) {
          G.startShieldBonus = prevStartShield;
          delete eff.startShieldBonus;
        }
        applyEventEffect(eff);
        addLog(`克敌定局 · ${settled.sceneTitle}（${settled.choiceTitle}${settled.delta ? ` · ${settled.delta}` : ''}）`, 'fate');
        if (settled.postVictoryVerdict) {
          const sealPrefix = settled.postVictorySeal ? `【${settled.postVictorySeal}】` : '';
          addLog(`${sealPrefix}${settled.postVictoryVerdict}`, 'fate');
          toast(settled.postVictoryVerdict);
        }
        if ((G.mainStep || 0) > prevMainStep && G.hp < G.maxHp) {
          const missing = Math.max(0, G.maxHp - G.hp);
          const recoverTarget = Math.min(
            G.maxHp,
            Math.max(G.hp + Math.round(missing * 0.45), Math.max(G.hp, Math.round(G.maxHp * 0.65))),
          );
          if (recoverTarget > G.hp) {
            const healed = recoverTarget - G.hp;
            G.hp = recoverTarget;
            addLog(`战后包扎调息，气血略复（+${healed}，当前 ${G.hp}/${G.maxHp}）。`, 'good');
          }
        }
      } else if (tempCombatShield > 0) {
        G.startShieldBonus = prevStartShield;
      }

      const lootMult = getOrigin().bonus.lootMult || 1.0;
      let baseStones = Math.round((edef.stones || 50) * lootMult);

      // Diminishing return for repeatable wolf pack hunt (QA-009)
      if (enemyId === 'wolf_pack') {
        G.wolfPackWins = (G.wolfPackWins || 0) + 1;
        const factor = G.wolfPackWins === 1 ? 1.0 : (G.wolfPackWins === 2 ? 0.65 : 0.35);
        baseStones = Math.max(12, Math.round(baseStones * factor));
      }

      if (edef.merit) G.merit += edef.merit;
      if (edef.lootItem) addItem(edef.lootItem, 1);
      if (edef.lootGu) addGu(edef.lootGu);

      // Auto-harvest blood food buffer (+3 days) for blood-path Gu when slaying beasts or rogue cultivators
      const hasBloodGu = G.guBag.some((gid) => D.GU_DB[gid] && D.GU_DB[gid].foodKey === 'blood_vial');
      if (hasBloodGu && (!edef.isCultivator || enemyId === 'corpse_elder' || enemyId === 'wandering_rogue')) {
        const buf = getFoodBuffer();
        buf.blood_vial = (buf.blood_vial || 0) + 3;
        addLog('战后顺手采集新鲜精血，血道奇蛊食料缓冲 +3 日。', 'good');
      }

      // Story milestone unlocks triggered on defeating key opponents
      if ((enemyId === 'clan_genius' || enemyId === 'mobei') && G.mainStep <= 2) {
        G.mainStep = 3;
        triggerSystemUnlock('aperture');
        addLog(`演武立威大胜【${edef.name}】！全学堂噤若寒蝉，你顺利开启【空窍温养与配蛊】！`, 'fate');
      }
      if (enemyId === 'wolf_king') {
        G.killed.wolf_king = true;
        if (S && Array.isArray(S.MAIN_STEPS) && S.MAIN_STEPS.length <= 10 && G.mainStep <= 7) {
          G.unlockedFog.bloodspring = true;
          G.mainStep = 8;
        }
        if (G.wanted && G.wanted.clan) {
          G.wanted.clan = false;
          G.infamy = Math.max(0, G.infamy - 12);
          G.stones += 300;
          playAudio('coins');
          addLog('斩杀雷冠头狼解古月围寨之危，古月博当众兑现诺言：销去【古月执法堂通缉】并拨付 +300 元石重赏！', 'fate');
          toast('雷冠头狼伏诛 · 销案并获赏 +300 元石');
        }
      }

      checkAutoFates();

      // Blood Spring Crypt Boss (First Gen Gu Yue) -> Auto-trigger Iconic Blood Skull Ascend Scene!
      if (edef.isBloodSkullBoss) {
        G.stones += baseStones;
        const skullScene = (S && S.SCENES && S.SCENES.hidden_blood_skull_ascend) ? 'hidden_blood_skull_ascend' : 'act13_blood_skull_ascend';
        finishWithReceipt({ scene: skullScene });
        return;
      }

      // Bai Ningbing battles: Act 12 3rd Blood Lake Clash vs Early Outpost Skirmish vs Post-Ending Replay
      if (edef.isFinalBoss) {
        G.stones += baseStones;
        if (G.endingSeen) {
          const epScene = (S && S.SCENES && S.SCENES.act14_ice_seal_river)
            ? 'act14_ice_seal_river'
            : ((S && S.SCENES && S.SCENES.epilogue_qingmao_fall) ? 'epilogue_qingmao_fall' : null);
          const endingKind = G.flags.vol1_ending || 'demonic';
          finishWithReceipt({ scene: epScene, ending: endingKind });
          return;
        }
        if (G.flags.fought_bai_third || (G.mainStep || 0) >= 13) {
          G.unlockedFog.bloodspring = true;
          const nextMs = getCurrentMainStep();
          if (nextMs) {
            selectedNodeId = nextMs.nodeId;
            G.loc = nextMs.nodeId;
            delete G.worldPosition;
          }
          addLog(`血湖三战白相仙蛇，以石窍巅峰正面压制【白凝冰】！（+${baseStones} 元石）地底血幕轰然合拢，五转古月一代老祖破血而出！`, 'fate');
          toast(`压制白相仙蛇！+${baseStones} 石 · 前往血幕终战`);
          finishWithReceipt({ day: '血湖退敌' });
          return;
        }
        G.flags.sparred_bai_early = true;
        addLog(`交锋逼退【白凝冰】！他冰剑崩缺、十绝寒气隐隐反噬，冷眸扫你一眼便转身入雾（+${baseStones} 元石）。`, 'fate');
        toast(`逼退白凝冰！+${baseStones} 石`);
        finishWithReceipt({ day: '试探白家退敌' });
        return;
      }

      // Pursuer victory: now award deferred pursuit rewards cleanly (QA-004)
      if (edef.isPursuer) {
        const pending = G.pendingPursuitReward;
        G.pendingPursuitReward = null;
        let bonusSt = 0;
        let bonusWall = 0;
        if (pending) {
          bonusSt = pending.stones || 0;
          bonusWall = pending.wall || 0;
          if (pending.infamy) G.infamy += pending.infamy;
        } else {
          G.infamy += 16;
        }
        G.stones += baseStones + bonusSt;
        if (bonusWall) G.wall = Math.min(getWallCap(), G.wall + bonusWall);
        playAudio('coins');
        addLog(`血战击溃【${edef.name}】，杀出重围！（元石 +${baseStones + bonusSt}${bonusWall ? `、窍壁 +${bonusWall}%` : ''}）`, 'warn');
        toast(`杀出重围！击溃 ${edef.name}（+${baseStones + bonusSt}石）`);
        finishWithReceipt({ day: '击溃追兵' });
        return;
      }

      if (edef.isCultivator) {
        finishWithReceipt({ baseStones, advanced: (G.mainStep || 0) > prevMainStep });
      } else {
        G.stones += baseStones;
        playAudio('coins');
        const isMortal = edef.enemyKind === 'mortal';
        addLog(`${isMortal ? '击毙' : '斩杀荒兽'}【${edef.name}】，缴获 +${baseStones} 元石${edef.merit ? `、+${edef.merit} 族功` : ''}！`, 'good');
        toast(`${isMortal ? '击毙' : '斩杀'} ${edef.name} · +${baseStones} 元石`);
        if ((G.mainStep || 0) > prevMainStep) {
          const nextMs = getCurrentMainStep();
          if (nextMs) {
            selectedNodeId = nextMs.nodeId;
            G.loc = nextMs.nodeId;
            delete G.worldPosition;
          }
        }
        finishWithReceipt({ day: '凯旋休整' });
      }
    });
  }

  function openPursuitCrisis(payload) {
    const { ctx, esc, opts, wantedKey, wantedLabel, condReason, lackReason } = payload;
    const isTie = wantedKey === 'tie';
    const pursuerId = isTie ? 'tie_pursuer' : 'clan_enforcer';
    const pursuerName = isTie ? '铁家缉凶卫' : '古月执法队';

    $('ev-title').textContent = isTie ? '执法合围 · 铁家卫队截路' : '执法合围 · 退路已断';
    $('ev-tag').textContent = '围捕危机 · 生死突围';
    $('ev-verdict').textContent = '';
    $('ev-close-btn').classList.add('hidden');
    $('ev-seal').classList.remove('stamped');
    const ctxEl = $('ev-ctx');
    if (ctxEl) {
      const moveTxt = esc.tools.length > 0 ? esc.tools.map((t) => `${t.name}${t.equipped ? '' : '(未入槽)'}`).join(' / ') : '无身法蛊';
      ctxEl.innerHTML = `
        <div class="ev-ctx-line"><span class="ctx-k">危机</span><span class="ctx-v warn">${pursuerName}已封锁出口 · 脱身检定未过</span></div>
        <div class="ev-ctx-line"><span class="ctx-k">状态</span><span class="ctx-v warn">余血 ${esc.hpPct}% · 余元 ${esc.essPct}% · 脱身：${moveTxt}</span></div>`;
      ctxEl.classList.remove('hidden');
    }
    $('ev-body').textContent = `${opts.failPrefix || ''}四方追兵骤然合拢封死退路！${condReason}${lackReason}——此刻你已被${pursuerName}死死围住，必须立刻决断如何活命！`;

    const crisisChoices = [
      {
        t: `血战硬闯，带伤正面击溃${pursuerName}`, s: '死战', combat: pursuerId,
        fn: () => {
          // QA-004: Defer reward until pursuer is actually defeated!
          G.pendingPursuitReward = {
            kind: 'crisis',
            enemyId: pursuerId,
            wantedKey,
            stones: opts.successStones || 0,
            wall: opts.successWall || 0,
            infamy: 16,
          };
          return { seal: '拒捕', voidS: false, text: `你强提一口真元迎面杀向${pursuerName}——唯有正面击溃追兵，方能把战利品稳稳带走！`, delta: `迎战${pursuerName}（胜后兑现战利 · 余血 ${Math.round(G.hp)}）` };
        },
      },
      {
        t: '弃财断尾，抛下元石与战利品拼死突围', s: '受挫',
        fn: () => {
          const hpLoss = Math.max(30, Math.round(G.hp * 0.28));
          G.hp = Math.max(20, G.hp - hpLoss);
          const fine = Math.min(G.stones, opts.failFine || 45);
          G.stones -= fine;
          return { seal: '受挫', voidS: true, text: '你反手抛出一袋元石与器物扰乱追兵阵脚，肩背硬挨一记重击才撞破缺口逃入荒林——人虽活了下来，通缉令却已传遍青茅！', delta: `负伤 -${hpLoss} 气血${fine ? ` · 遗失 ${fine} 元石` : ''} · 遭【${wantedLabel}】` };
        },
      },
      isTie
        ? {
            t: '燃尽身上元石震开铁链，强行撞破石关逃命', s: '焚石', reqStones: 60,
            fn: () => {
              const burn = Math.min(G.stones, 80);
              G.stones -= burn;
              const hpLoss = Math.max(20, Math.round(G.hp * 0.16));
              G.hp = Math.max(20, G.hp - hpLoss);
              return { seal: '脱险', voidS: false, text: '你一口气捏碎整袋元石催爆真元，强行震断铁家拘链翻下崖坡，借浓雾捡回一命！', delta: `消耗 ${burn} 元石 · 气血 -${hpLoss} · 遭【${wantedLabel}】` };
            },
          }
        : {
            t: '暂避锋芒，束手就擒受家族刑罚以销案', s: '受刑', isPrison: true,
            fn: () => {
              // QA-009: Zero-stone cannot freely clear wanted; impose heavier whip wound + merit penalty, advance 2 real days without heal
              const fine = Math.min(G.stones, 85);
              const shortPenalty = fine < 50;
              G.stones -= fine;
              const meritLoss = shortPenalty ? 55 : 30;
              G.merit = Math.max(0, G.merit - meritLoss);
              const hpLoss = Math.max(shortPenalty ? 55 : 35, Math.round(G.hp * (shortPenalty ? 0.45 : 0.30)));
              G.hp = Math.max(20, G.hp - hpLoss);
              G.wanted.clan = false;
              return {
                seal: '受刑',
                voidS: true,
                text: shortPenalty
                  ? '你囊中元石不足以抵罚，执法堂加倍鞭笞并严扣族功关押两日——虽保住性命销去通缉，却元气大损、两日间养蛊与宿命亦未停步。'
                  : '能屈能伸方为枭雄。你冷冷收蛊任由执法堂押入刑室——罚没元石、受鞭笞并关押两日，换得销去通缉重获自由。',
                delta: `罚没 ${fine} 元石 · 族功 -${meritLoss} · 气血 -${hpLoss} · 关押2日（不回血） · 通缉解除`,
              };
            },
          },
    ];

    const chWrap = $('ev-choices');
    chWrap.innerHTML = crisisChoices.map((c, idx) => {
      const cant = c.reqStones && G.stones < c.reqStones;
      const costLine = c.reqStones ? `<span class="cd">${cant ? `需 ${c.reqStones} 元石 · 不足` : `耗 ${c.reqStones} 元石`}</span>` : '';
      return `<button type="button" class="choice-btn" data-ci="${idx}" ${cant ? 'disabled' : ''}><span class="th-key-hint">${idx + 1}</span><span class="ct">${c.t}</span>${costLine}</button>`;
    }).join('');
    chWrap.querySelectorAll('.choice-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const c = crisisChoices[Number(b.dataset.ci)];
        chWrap.querySelectorAll('.choice-btn').forEach((x) => { x.disabled = true; });
        const out = c.fn();
        addLog(`执法合围 · ${out.text}`, out.voidS ? 'warn' : 'fate');
        renderVerdictWithDelta($('ev-verdict'), out.text, out.delta);
        $('ev-seal-img').src = out.voidS ? `${D.ART}/ui/ui_seal_cinnabar_void_v01.png` : `${D.ART}/ui/ui_cinnabar_seal_v01.png`;
        $('ev-seal-txt').textContent = out.seal || c.s;
        $('ev-seal').dataset.ink = out.voidS ? 'soot' : 'cinnabar';
        $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
        playAudio('seal');
        renderAll(); saveGame(true);
        const closeBtn = $('ev-close-btn');
        closeBtn.textContent = c.combat ? '血战突围' : '收卷归图';
        closeBtn.classList.remove('hidden');
        closeBtn.focus({ preventScroll: true });
        closeBtn.onclick = () => {
          $('event-modal').classList.remove('open');
          if (c.combat) launchWorldCombat(c.combat);
          else if (c.isPrison) advanceDay('受罚出狱', { days: 2, skipHeal: true });
          else advanceDay('带伤脱险');
        };
      });
    });
  }

  function resolvePursuitEscape(ctx, esc, opts = {}) {
    if (!G.wanted) G.wanted = { clan: false, tie: false };
    const wantedKey = ctx.wantedKey || 'clan';
    const wantedLabel = wantedKey === 'tie' ? '铁家通缉' : '古月执法堂通缉';
    G.wanted[wantedKey] = true;
    playAudio('alert');

    const diff = opts.diff || ctx.pursuitDiff || 60;
    const escaped = esc.total >= diff;
    const moveDesc = esc.primaryMove
      ? `催动【${esc.primaryMove.name}】${esc.primaryMove.move}`
      : '仗着尚充沛的气力与真元强行撞开缺口';

    if (opts.infamy) G.infamy = Math.max(0, G.infamy + opts.infamy);
    if (opts.merit) G.merit = Math.max(0, G.merit + opts.merit);
    if (opts.praise) G.publicPraise = (G.publicPraise || 0) + opts.praise;

    if (escaped) {
      const gainSt = opts.successStones || 0;
      const gainWall = opts.successWall || 0;
      G.stones += gainSt;
      if (gainWall) G.wall = Math.min(getWallCap(), G.wall + gainWall);
      const praiseCover = esc.praiseBonus > 0 ? '市井百姓感念你除恶之恩，暗中替你指路挡住追兵半息，' : '';
      toast(`已遭【${wantedLabel}】，凭身法成功脱逃！`);
      addLog(`公然破禁遭【${wantedLabel}】！你以余血 ${esc.hpPct}%、余元 ${esc.essPct}% ${moveDesc}，成功脱出重围。`, 'warn');
      const dParts = [
        gainSt ? `元石 +${gainSt}` : '',
        gainWall ? `窍壁 +${gainWall}%` : '',
        opts.infamy ? `恶名 ${opts.infamy > 0 ? '+' : ''}${opts.infamy}` : '',
        opts.merit ? `族功 ${opts.merit > 0 ? '+' : ''}${opts.merit}` : '',
        opts.praise ? `市井民望 +${opts.praise}` : '',
        `遭【${wantedLabel}】`,
      ].filter(Boolean);
      return {
        seal: '遁逃',
        voidS: false,
        text: `${opts.escapePrefix || ''}四方执法者闻变合围！${praiseCover}你尚余 ${esc.hpPct}% 气血与 ${esc.essPct}% 空窍真元，果断${moveDesc}，抢在彻底合拢前掠入竹林深处脱身——但通缉令已随之传遍青茅！`,
        delta: dParts.join(' · '),
      };
    }

    const condReason = (esc.hpPct < 55 && esc.essPct < 45)
      ? `方才恶战耗损过巨，你仅余 ${esc.hpPct}% 气血、空窍真元也只剩 ${esc.essPct}%`
      : esc.hpPct < 55
        ? `方才激战令你气力耗损过重（仅余 ${esc.hpPct}% 气血），纵然空窍尚存 ${esc.essPct}% 真元`
        : esc.essPct < 45
          ? `你虽尚存 ${esc.hpPct}% 气血，空窍真元却已几近干涸（仅余 ${esc.essPct}%）`
          : `你虽尚余 ${esc.hpPct}% 气血与 ${esc.essPct}% 真元，却受合围阵势死死压制`;
    const lackReason = esc.tools.length === 0 ? '，手头又无脱身身法奇蛊相助' : '，终究难以甩开重围';
    toast(`退路已断！遭【${wantedLabel}】合围拦截！`);
    addLog(`公然破禁遭【${wantedLabel}】合围！战后余血 ${esc.hpPct}%、余元 ${esc.essPct}% 未能直接甩脱追兵。`, 'warn');
    return { cornered: true, ctx, esc, opts, wantedKey, wantedLabel, condReason, lackReason };
  }

  function openPostBattleVerdict(edef, baseStones, combatRes = {}, mainStepAdvanced = false) {
    const ctx = edef.sceneCtx || {
      kind: 'secluded_noble',
      where: edef.stageName || '青茅山野 · 四下无人',
      backing: edef.title || '散修',
      pursuitDiff: 0,
      wantedKey: null,
    };
    const esc = D.calcEscapeCapability ? D.calcEscapeCapability(G, combatRes, ctx) : {
      total: 50, hpPct: Math.round((G.hp / G.maxHp) * 100), essPct: 50, tools: [], primaryMove: null, praiseBonus: 0,
    };
    const tier = edef.tier || 2;
    const tierLabel = tier === 3 ? '青茅重角 · 战后处置' : (tier === 1 ? '荒野除害 · 战后处置' : '因果分叉 · 战后处置');

    $('ev-title').textContent = folioText(`胜局裁决 · ${edef.name} 败伏`);
    $('ev-tag').textContent = folioText(tierLabel);
    $('ev-img').src = edef.stage;
    $('ev-verdict').textContent = '';
    $('ev-close-btn').classList.add('hidden');
    $('ev-seal').classList.remove('stamped');

    // UX C4: Compact 2-line #ev-ctx summary
    const ctxEl = $('ev-ctx');
    if (ctxEl) {
      const lowCond = esc.hpPct < 45 || esc.essPct < 35;
      const moveTxt = esc.tools.length > 0 ? esc.tools.map((t) => `${t.name}${t.equipped ? '' : '(未入槽)'}`).join(' / ') : '无身法蛊';
      ctxEl.innerHTML = `
        <div class="ev-ctx-line"><span class="ctx-k">局势</span><span class="ctx-v">${ctx.where} · ${ctx.backing}</span></div>
        <div class="ev-ctx-line"><span class="ctx-k">自身</span><span class="ctx-v ${lowCond ? 'warn' : ''}">余血 ${esc.hpPct}% · 余元 ${esc.essPct}% · 脱身：${moveTxt}${G.guHungry ? '（群蛊饥乏）' : ''}</span></div>`;
      ctxEl.classList.remove('hidden');
    }

    const lootName = edef.lootItem && D.ITEMS[edef.lootItem] ? D.ITEMS[edef.lootItem].name : '随身奇材';
    let bodyText = '';
    let choices = [];

    if (tier === 3 && edef.id === 'fang_zheng_exam') {
      bodyText = `年末演武石坪鸦雀无声，甲等天骄古月方正倒地吐血、满脸难以置信。古月博与诸位家老正冷冷注视高台——胜负已分，若执意补刀取他性命，便是当众与全古月山寨决裂。`;
      choices = [
        {
          t: '收手立威，取走年末大比头名彩头与族堂重赏', s: '夺魁', voidS: false,
          fn: () => {
            G.stones += baseStones; G.merit += 35; G.flags.beat_fangzheng_exam = true;
            return { text: '你收蛊转身，冷漠走下演武石坪。诸位家老神色复杂地记下丙等逆袭甲等的战果，大比头名元石尽入囊中。', delta: `元石 +${baseStones} · 族功 +35` };
          },
        },
        {
          t: '暗震其窍壁留伤，顺手搜刮其身侧元石袋', s: '立狠', voidS: false,
          fn: () => {
            const st = baseStones + 35;
            G.stones += st; G.infamy += 14; G.flags.fangzheng_humiliated = true;
            return { text: '你以脚尖压住方正胸口，在众人惊愕目光中取走彩头与赌注，令这位甲等少年道心蒙尘。', delta: `元石 +${st} · 恶名 +14` };
          },
        },
        {
          t: '无视古月博与执法家老，当众补刀斩杀亲弟', s: '逆杀', voidS: true, whatIfEnd: 'whatif_kill_fangzheng',
          fn: () => ({ text: '杀机已决，月刃悍然斩落——演武坪刹那大乱！', delta: '进入偏锋命轨' }),
        },
      ];
    } else if (ctx.kind === 'clan_arena') {
      bodyText = `${edef.name}胸口中刃、踉跄倒在湿冷演武石坪上，${lootName}已落入你手。四周数十名族学同窗鸦雀无声，屋檐下学堂家老正冷冷注视着场中一举一动——按古月族规，学堂切磋严禁公然残杀同族。`;
      choices = [
        {
          t: '当众收手立威，逼其依约交出彩头元石', s: '守矩', voidS: false,
          fn: () => {
            G.stones += baseStones; G.merit += 20; G.flags.mochen_beaten_mercy = true;
            return { text: `你收起月光蛊冷眼退开半步。${edef.name}羞愤难当却不敢违逆众人目光，只得咬牙抛下元石；檐下家老微微颔首。`, delta: `元石 +${baseStones} · 族功 +20` };
          },
        },
        {
          t: '暗下重手震伤其窍壁，当众狠踩漠脉颜面', s: '立狠', voidS: false,
          fn: () => {
            const st = baseStones + 28;
            G.stones += st; G.wall = Math.min(getWallCap(), G.wall + 5); G.infamy += 12; G.merit = Math.max(0, G.merit - 12); G.flags.mochen_crippled = true; G.flags.mobei_crippled = true;
            return { text: '你一脚踏在其腕骨上顺势暗震空窍，既未取他性命让执法堂无从拿人，又令漠脉颜面扫地。', delta: `元石 +${st} · 窍壁 +5% · 恶名 +12 · 族功 -12` };
          },
        },
        {
          t: '无视族规与旁观家老，当众斩杀并剥窍夺宝', s: '破禁', voidS: false, kills: true,
          fn: () => resolvePursuitEscape(ctx, esc, {
            successStones: baseStones + 75,
            successWall: 12,
            infamy: 32,
            merit: -35,
            failFine: 45,
            escapePrefix: `寒芒掠过咽喉，${edef.name}当场毙命于演武石坪！满坪少年尖叫四散，檐下家老暴怒大喝“速速拿下”！`,
            failPrefix: `你公然在演武坪斩杀同族子弟，学堂家老勃然大怒，当即祭出禁锢蛊联合巡山执法者封锁石坪！`,
          }),
        },
      ];
    } else if (ctx.kind === 'street_official_son') {
      bodyText = `嚣张一时的药堂执事之子【${edef.name}】被你打得满嘴是血、狼狈跪倒在青石长街上，${lootName}滚落脚边。被欺凌的老药农与街坊百姓纷纷围拢过来叫好，可古月霸仍嘶吼着以药堂执法相胁。`;
      choices = [
        {
          t: '当街斩杀此僚，替市井百姓彻底除害', s: '除恶', voidS: false, kills: true,
          fn: () => resolvePursuitEscape(ctx, esc, {
            successStones: baseStones + 35,
            successWall: 6,
            infamy: -12,
            merit: -20,
            praise: 2,
            failFine: 40,
            escapePrefix: '你一记冷刃了结了这横行西街的官宦恶少！街坊暗暗拍手称快，药堂护卫与执法堂却已闻讯扑来！',
            failPrefix: '恶少伏诛，药堂执事暴跳如雷，立刻调动执法堂精锐封堵西街巷口！',
          }),
        },
        {
          t: '打断双腿示警放行，夺走其身上元石分润药农', s: '惩戒', voidS: false,
          fn: () => {
            const st = baseStones + 15;
            G.stones += st; G.infamy = Math.max(0, G.infamy - 6); G.publicPraise = (G.publicPraise || 0) + 1;
            return { text: '你利落震断恶少膝骨却留他一命，随手掷出碎石赔给药农。药堂执事理亏在先，只能暗吃哑巴亏。', delta: `元石 +${st} · 恶名 -6 · 市井民望 +1` };
          },
        },
        {
          t: '借此敲诈药堂封口费，拿钱放人了事', s: '索贿', voidS: false,
          fn: () => {
            const st = baseStones + 55;
            G.stones += st; G.infamy += 10;
            return { text: '古月霸吓破了胆，当街写下欠契交出随身全部元石买命。实打实的元石才是真章。', delta: `元石 +${st} · 恶名 +10` };
          },
        },
      ];
    } else if (ctx.kind === 'public_villain') {
      bodyText = `作恶多端的【${edef.name}】空窍重创、瘫倒在山道泥地，${lootName}已落入你手。此人毫无靠山，素来为正魔两道所厌。`;
      choices = [
        {
          t: '当场斩杀此僚，替过路行商与山民除害', s: '除暴', voidS: false, kills: true,
          fn: () => {
            const st = baseStones + 30;
            G.stones += st; G.infamy = Math.max(0, G.infamy - 14); G.merit += 30; G.publicPraise = (G.publicPraise || 0) + 2;
            return { text: '恶徒伏诛，路人拱手称谢并凑出谢礼。无靠山的恶徒，杀之非但无祸，反得赞誉！', delta: `元石 +${st} · 族功 +30 · 恶名 -14 · 市井民望 +2` };
          },
        },
        {
          t: '逼其交出暗藏赃款，放他带伤滚出青茅', s: '劫财', voidS: false,
          fn: () => {
            const st = baseStones + 45;
            G.stones += st; G.infamy += 6;
            return { text: '对方如蒙大赦，抖着手交出鞋底私藏元石连滚带爬逃入荒山。', delta: `元石 +${st} · 恶名 +6` };
          },
        },
        {
          t: '拖入暗处剥窍搜蛊，连同赃物一并席卷', s: '魔行', voidS: false, kills: true,
          fn: () => {
            const st = baseStones + 80;
            G.stones += st; G.wall = Math.min(getWallCap(), G.wall + 8); G.infamy += 22;
            return { text: '你面不改色斩草除根，搜尽其空窍遗财与暗袋横财！', delta: `元石 +${st} · 窍壁 +8% · 恶名 +22` };
          },
        },
      ];
    } else if (ctx.kind === 'secluded_villain') {
      const clanWanted = Boolean(G.wanted && G.wanted.clan);
      bodyText = clanWanted
        ? `黑坊地下密室烛火昏暗，正道悬赏多年的魔修【${edef.name}】终于气竭倒地，${lootName}已被你收入囊中。你眼下身负古月执法通缉不便露面族堂，此地密闭无人知晓，你打算如何收尾？`
        : `黑坊地下密室烛火昏暗，正道悬赏多年的魔修【${edef.name}】终于气竭倒地，${lootName}已被你收入囊中。此地密闭无人知晓，你打算如何收尾？`;
      choices = [
        clanWanted
          ? {
              t: '托黑坊暗桩暗销悬赏首级，秘密换取暗市赏石', s: '暗销', voidS: false, kills: true,
              fn: () => {
                const st = baseStones + 40;
                G.stones += st;
                return { text: `你避开古月耳目，将三转魔修【${edef.name}】首级托黑坊暗桩转交南疆悬赏掮客，不留行迹便悄然换回一笔赏石。`, delta: `元石 +${st}（通缉态不计族功）` };
              },
            }
          : {
              t: '斩下首级送交族堂，换取正道除魔重赏', s: '除魔', voidS: false, kills: true,
              fn: () => {
                const st = baseStones + 35;
                G.stones += st; G.merit += 55; G.infamy = Math.max(0, G.infamy - 16);
                return { text: `三转魔修【${edef.name}】伏诛的消息传回山寨，族堂拨下除魔悬赏与高额族功。`, delta: `元石 +${st} · 族功 +55 · 恶名 -16` };
              },
            },
        {
          t: '趁密室无人，搜蛊剥窍独吞全数尸毒遗藏', s: '独吞', voidS: false, kills: true,
          fn: () => {
            const st = baseStones + 70;
            G.stones += st; G.wall = Math.min(getWallCap(), G.wall + 12); G.infamy += 6;
            return { text: '幽闭密室既无目击者，便无需顾忌正道规矩。你仔细搜刮暗格元石、汲取空窍残悟后悄然离去。', delta: `元石 +${st} · 窍壁 +12% · 恶名 +6` };
          },
        },
        {
          t: '留其一命远遁，换取黑市稳蛊香与买命重金', s: '交易', voidS: false,
          fn: () => {
            const st = baseStones + 50;
            G.stones += st; addItem('calm_incense', 1); G.infamy += 8;
            return { text: `${edef.name}留得残命，乖乖献出私藏元石与一匣【稳蛊安神香】仓皇遁出青茅。`, delta: `元石 +${st} · 得【稳蛊安神香】 · 恶名 +8` };
          },
        },
      ];
    } else if (ctx.kind === 'public_authority') {
      bodyText = `铁家神捕【${edef.name}】铁面崩裂、单膝跪在古道青石之上，${lootName}已被你震落夺走。石关高墙与马车周围，十余名铁家精锐护卫已齐齐拔蛊蓄势——她是南疆名捕铁血冷之女，若当众取其性命必引来五转级震怒。`;
      choices = [
        {
          t: '点到即止，冷言震慑铁家卫队后从容离关', s: '震慑', voidS: false,
          fn: () => {
            G.stones += baseStones; G.infamy += 6;
            return { text: '你收住杀势，在铁家卫队惊惧的目光中从容收走战利品步入山雾。此战既扬威三寨，亦未结下不死血仇。', delta: `元石 +${baseStones} · 恶名 +6` };
          },
        },
        {
          t: '夺走铁家查案密卷与军资，强闯石关脱身', s: '夺卷', voidS: false,
          fn: () => resolvePursuitEscape(ctx, esc, {
            diff: Math.max(48, ctx.pursuitDiff - 14),
            successStones: baseStones + 55,
            successWall: 6,
            infamy: 18,
            failFine: 55,
            escapePrefix: '你冷笑一把夺走马车里的查案密卷与军资！铁家护卫齐声怒喝着祭出玄铁锁链合围拦截！',
            failPrefix: '你企图顺手劫走铁家密卷，关口精锐卫队瞬间结阵合拢！',
          }),
        },
        {
          t: '重创逼退铁若男，顺势栽赃山外魔修脱身', s: '重创', voidS: false,
          fn: () => {
            G.flags.tie_gravely_wounded = true;
            return resolvePursuitEscape(ctx, esc, {
              diff: ctx.pursuitDiff,
              successStones: baseStones + 110,
              successWall: 14,
              infamy: 38,
              merit: -30,
              failFine: 75,
              escapePrefix: '你悍然斩出重击逼退铁若男，铁家卫队目眦欲裂、倾巢而出死命合围古道石关！',
              failPrefix: '你竟敢当众重创铁血冷之女！铁家十余名护卫怒吼结阵，杀气如铁壁般压来！',
            });
          },
        },
      ];
    } else if (edef.id === 'jia_jinsheng') {
      // QA-036: Chapter 4 canon death & cremation cleanup — never offer contradictory spare branch
      bodyText = `${edef.name}在瀑布秘洞中彻底伏诛，${lootName}已尽入囊中。山缝幽深四下绝密，你须趁贾富尚未察觉前处置尸骸与现场痕迹。`;
      choices = [
        {
          t: '搜尽财货后以火油彻底焚尸扬灰，不留半点把柄', s: '焚迹', voidS: false, kills: true,
          fn: () => {
            const st = baseStones + 55;
            G.stones += st; G.wall = Math.min(getWallCap(), G.wall + 10); G.infamy += 14;
            return { text: '无人秘洞正合魔道行事！你剖窍搜尽财货、汲取一丝感悟，随即焚尽尸骨并引溪水冲净血迹。', delta: `元石 +${st} · 窍壁 +10% · 恶名 +14` };
          },
        },
        {
          t: '焚尸灭迹并在洞口暗留寒霜伪痕，引祸水指向白家', s: '嫁祸', voidS: true, kills: true,
          fn: () => {
            const st = Math.round(baseStones * 0.85);
            G.stones += st; G.infamy = Math.max(0, G.infamy - 10);
            G.flags.jia_framed_bai = true;
            return { text: '尸骸化灰之际，你顺手在洞口石壁刻下几道仿白家寒霜裂痕与衣角——纵有追查，祸水也会先涌向白家寨！', delta: `元石 +${st} · 恶名 -10` };
          },
        },
      ];
    } else {
      // secluded_noble (other secluded encounters)
      bodyText = `${edef.name}空窍重创、无力倒在荒僻山径泥地里，${lootName}已收入囊中。四下无人目击，山风吹散血气。`;
      choices = [
        {
          t: '趁荒野无人，剖窍斩草除根并焚尸灭迹', s: '剥窍', voidS: false, kills: true,
          fn: () => {
            const st = baseStones + 55;
            G.stones += st; G.wall = Math.min(getWallCap(), G.wall + 10); G.infamy += 14;
            return { text: '无人荒林正合魔道行事！你剖窍夺尽财货、汲取一丝感悟，随即焚尽尸骸不留把柄。', delta: `元石 +${st} · 窍壁 +10% · 恶名 +14` };
          },
        },
        {
          t: '夺尽随身元石，打晕抛入山涧暂留其命', s: '放生', voidS: false,
          fn: () => {
            G.stones += baseStones; G.infamy += 4; G.merit += 15;
            return { text: '利字当头却未惹死仇。你收走元石转身离去，留他自己在冷夜里挨到天亮。', delta: `元石 +${baseStones} · 族功 +15 · 恶名 +4` };
          },
        },
        {
          t: '搜刮元石后刻意遗留假线索，顺手嫁祸外寨', s: '嫁祸', voidS: true,
          fn: () => {
            const st = Math.round(baseStones * 0.78);
            G.stones += st; G.infamy = Math.max(0, G.infamy - 10);
            return { text: '你在现场刻意布下几道寒冰划痕与外寨衣角，日后追查也只会先怀疑旁人！', delta: `元石 +${st} · 恶名 -10` };
          },
        },
      ];
    }

    $('ev-body').textContent = folioText(bodyText);
    const chWrap = $('ev-choices');
    chWrap.innerHTML = choices.map((c, i) => `<button type="button" class="choice-btn" data-vi="${i}"><span class="th-key-hint">${i + 1}</span><span class="ct">${c.t}</span></button>`).join('');
    chWrap.querySelectorAll('.choice-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const c = choices[Number(b.dataset.vi)];
        delete G.battleReceipt;
        chWrap.querySelectorAll('.choice-btn').forEach((x) => { x.disabled = true; });
        if (!G.resolvedEnemies) G.resolvedEnemies = {};
        G.resolvedEnemies[edef.id] = true;
        // QA-017: Only mark did_market_bully after actually resolving market_bully!
        if (edef.id === 'market_bully') G.flags.did_market_bully = true;
        if (c.kills) {
          if (!G.killed) G.killed = {};
          G.killed[edef.id] = true;
        }
        const out = c.fn();
        if (c.whatIfEnd) {
          $('event-modal').classList.remove('open');
          openWhatIfEnding(c.whatIfEnd);
          return;
        }
        if (out && out.cornered) {
          renderAll(); saveGame(true);
          openPursuitCrisis(out);
          return;
        }
        const finalSeal = out.seal || c.s;
        const isVoid = typeof out.voidS === 'boolean' ? out.voidS : c.voidS;
        addLog(`${edef.name} · ${c.t}。 ${out.text}`);
        renderVerdictWithDelta($('ev-verdict'), out.text, out.delta);
        $('ev-seal-img').src = isVoid ? `${D.ART}/ui/ui_seal_cinnabar_void_v01.png` : `${D.ART}/ui/ui_cinnabar_seal_v01.png`;
        $('ev-seal-txt').textContent = finalSeal;
        $('ev-seal').dataset.ink = isVoid ? 'soot' : 'cinnabar';
        $('ev-seal').classList.remove('stamped'); void $('ev-seal').offsetWidth; $('ev-seal').classList.add('stamped');
        playAudio('seal');
        renderAll(); saveGame(true);
        const closeBtn = $('ev-close-btn');
        closeBtn.textContent = '收卷归图';
        closeBtn.classList.remove('hidden');
        closeBtn.focus({ preventScroll: true });
        closeBtn.onclick = () => {
          $('event-modal').classList.remove('open');
          if (mainStepAdvanced) {
            const nextMs = getCurrentMainStep();
            if (nextMs) {
              selectedNodeId = nextMs.nodeId;
              G.loc = nextMs.nodeId;
              delete G.worldPosition;
            }
          }
          advanceDay('战后整顿');
        };
      });
    });
    showNarrativeFolio('event-modal');
    playAudio('page');
  }

  /* ==================== ENDING CG MODAL ==================== */
  let endRestartArmTimer = null;
  function resetEndRestartArm(isSecondary) {
    if (endRestartArmTimer) { clearTimeout(endRestartArmTimer); endRestartArmTimer = null; }
    const btn = $('btn-end-cicada');
    if (!btn) return;
    btn.classList.remove('is-armed');
    if (typeof isSecondary === 'boolean') btn.classList.toggle('is-secondary', isSecondary);
    const sec = btn.classList.contains('is-secondary');
    btn.textContent = sec ? '放弃本局 · 重启' : '催动春秋蝉 · 重启一局';
  }

  function showEnding(kind) {
    const MAP = {
      eternal: {
        img: `${D.ART}/scenes/scene_ending_eternal_life_v01.png`,
        kicker: '卷一 · 隐藏真结局（先知破局）',
        title: '逆命先知 · 踏出青茅望五域',
        desc: '你在限期内破除了几乎所有天意宿命牌，以惊世修为与冰山霜潮之中夺得血颅洗窍、携阳蛊联手女身白凝冰踏出青茅！青茅山不过五域棋盘的第一粒黑子——商家城、三叉山、北原王庭与中洲天庭，正静候这位魔道巨擘踏足！',
        canKeep: true,
        audio: 'breakthrough',
      },
      demonic: {
        img: `${D.ART}/scenes/scene_ending_demonic_overlord_v01.png`,
        kicker: '卷一 · 魔道结局（血海破茧）',
        title: '魔头破茧 · 焚尽青茅远遁商家城',
        desc: '漫天血雾与千丈冰潮之中，古月、白家、熊家三寨百年基业化作焦土冰骸！你踩着累累白骨杀出重围，冷漠回望冰封的青茅山——从此正魔两道皆知南疆出了一位只问利弊、不问正邪的绝世狠人！',
        canKeep: true,
        audio: 'blood_pulse',
      },
      righteous: {
        img: `${D.ART}/scenes/scene_ending_righteous_patriarch_v01.png`,
        kicker: '卷一 · 权谋结局（借势脱身）',
        title: '权谋远遁 · 借势破局出青茅',
        desc: '你一路披着正道人皮以极高族功与精妙权谋借势布局、暗中敛尽三寨遗财。纵使青茅三寨终归化作万里冰骸，你仍借算计全身而退、踏出山门——世人皆叹乱局难测，唯有你自己知道，这不过是通往五域棋盘的第一步落子。',
        canKeep: true,
        audio: 'seal',
      },
      shatter: {
        img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png`,
        kicker: '卷一 · 败亡结局（空窍崩碎）',
        title: '空窍崩碎 · 催动春秋蝉逆流光阴',
        desc: '强敌环伺之下你的空窍轰然龟裂，命牌断折散落案头。濒死刹那，沉睡在空窍深处的【春秋蝉】发出清越蝉鸣——再活一世，你定会更早夺得酒虫、精算每一块元石、于敌方蓄力瞬间精准破招！',
        canKeep: false,
        audio: 'break',
      },
    };
    const info = MAP[kind] || MAP.demonic;
    recordEndingSeen(kind);
    playAudio(info.audio || 'break');
    $('end-img').src = info.img;
    $('end-kicker').textContent = folioText(info.kicker);
    $('end-title').textContent = folioText(info.title);
    // QA-012: Shatter / defeat ending MUST NEVER append victory epilogue!
    let epilogue = '';
    if (kind !== 'shatter' && S && typeof S.resolveEndingEpilogue === 'function') {
      try {
        epilogue = S.resolveEndingEpilogue(kind, G) || '';
      } catch (_) { epilogue = ''; }
    }
    const descEl = $('end-desc');
    descEl.replaceChildren(document.createTextNode(folioText(info.desc)));
    if (epilogue) {
      epilogue.split('\n').filter(Boolean).forEach((line) => {
        descEl.append(document.createElement('br'), document.createElement('br'), document.createTextNode(folioText(line)));
      });
    }
    $('end-stats').innerHTML = `
      <span><small>历时</small><strong>${G.day}日</strong></span>
      <span><small>境界</small><strong>${getRankDef().name}</strong></span>
      <span><small>宿命</small><strong>${G.brokenFates} / ${D.FATE_DECK.length}</strong></span>
      <span><small>奇蛊</small><strong>${G.guBag.length}只</strong></span>
      <span><small>恶名</small><strong>${G.infamy}</strong></span>
      <span><small>族功</small><strong>${G.merit}</strong></span>
    `;
    const recapEl = $('end-recap');
    if (recapEl) {
      if (kind === 'shatter' && G.lastCombatRecap) {
        const rc = G.lastCombatRecap;
        const bullets = [];
        if ((rc.unguardedHeavyHits || 0) > 0) {
          bullets.push(`本场吃下了 ${rc.unguardedHeavyHits} 次蓄势重击。红墨亮起时先横移出预警区，也可在临身时按 Space 闪避或朝来招按 Q 防反。`);
        }
        if ((rc.breaks || 0) === 0) {
          bullets.push(`本场未触发破招反噬。等红墨蓄力将满，以 Q 或右键截断来招，再乘破防追击。`);
        }
        if (rc.hungerDays > 0) {
          bullets.push(`空窍群蛊正处饥乏第 ${rc.hungerDays} 日（战力与回元受创），请先回空窍补饲或投喂对应食料再战。`);
        }
        if (rc.canLiquorBreak) {
          bullets.push('窍壁仍锁在 72% 丙等壁垒——回空窍点击「以酒虫酿窍破壁」冲破上限至 100%，温养跨阶即刻涨血涨伤！');
        }
        if ((rc.emptySlots || 0) > 0) {
          bullets.push(`战槽尚空余 ${rc.emptySlots} 格未填满，前往商市购置奇蛊补足护体、身法或输出。`);
        }
        if ((rc.enemyRank || 1) > (rc.heroRank || G.rank || 1) && bullets.length < 2) {
          bullets.push(`敌将【${rc.enemyName || '强敌'}】境界高于我方（${rc.heroStageName || getRankDef().short}），建议先回空窍温养跨入下一小阶或破转后再战。`);
        }
        if (bullets.length === 0) {
          bullets.push('拉开距离停手回元，危急时用 [E] 碎元石。等对手破防再按 [R] 释放已蓄满的杀招。');
        }
        const topTwo = bullets.slice(0, 2);
        recapEl.innerHTML = `
          <div class="end-recap-title">春秋蝉复盘 · 败因诊断（对阵 ${rc.enemyName || '强敌'} · ${Number.isFinite(rc.elapsedSec) ? rc.elapsedSec + ' 秒' : '旧战报'}）</div>
          <ul class="end-recap-list">${topTwo.map((b) => `<li>${b}</li>`).join('')}</ul>
          <div class="end-recap-hint">走位避开红墨，留一次闪避应对追击。</div>`;
        recapEl.classList.remove('hidden');
      } else {
        recapEl.innerHTML = '';
        recapEl.classList.add('hidden');
      }
    }

    $('btn-end-keep').hidden = !info.canKeep;
    const rb = $('btn-end-rollback');
    const rbWs = $('btn-end-workshop');
    const rbMk = $('btn-end-market');
    const liveFallback = readSlot(SLOT_DEFS[0]);
    const hasRetryState = Boolean((G && G.checkpoint && G.checkpoint.state) || (liveFallback && liveFallback.hp > 0));
    const showRb = Boolean(kind === 'shatter' && hasRetryState);
    if (rb) {
      rb.textContent = '回溯再战';
      rb.classList.remove('hidden');
      rb.hidden = !showRb;
    }
    if (rbWs) {
      const canWs = Boolean(showRb && G.unlocks && G.unlocks.aperture);
      rbWs.hidden = !canWs;
    }
    if (rbMk) {
      const canMk = Boolean(showRb && G.unlocks && (G.unlocks.clanMarket || G.unlocks.workshopFull));
      rbMk.hidden = !canMk;
    }
    resetEndRestartArm(showRb);
    showNarrativeFolio('ending-modal');
    if (rb && showRb) rb.focus({ preventScroll: true });
  }

  /* ==================== WORKSHOP MODAL (PROGRESSIVE TABS & SYSTEM 2.0) ==================== */
  let workshopOpener = null;
  let wsDetailGu = null;
  const wsRankName = (rank) => `${'一二三四五六七八九'[rank - 1] || rank}转`;
  const wsItemSummary = {
    bamboo_wine: '饮用回复 120 气血并顺赠 5 日酒虫食料；双坛可合炼二转四味酒虫。',
    bronze_relic: '一转专用：窍壁 +35%，本转上限拉满 100%。',
    iron_relic: '二转专用赤铁舍利蛊：窍壁 +35%，二转上限拉满 100%。',
    calm_incense: '起炉燃香，当炉炼蛊成率 +22%。',
    blood_vial: '血道炼材，合炼血月蛊核心；亦可投饲血道奇蛊（5日减半）。',
    wolf_eye: '青茅狼潮战利品，可上缴族堂兑换战功，或售予商队换石。',
    iron_ore: '南疆深脉玄铁沉矿，合炼三转棕熊本力蛊必备主材。',
    bone_jar: '熊家暗坊阴寒硬货，合炼三转毛僵蛊的关键主材。',
    ice_lotus: '吞服回满气血且窍壁 +14%，亦为合炼三转天蓬蛊奇材。',
    ancient_recipe: '随身持有，所有凡蛊合炼基础成率 +10%。',
    clan_tally: '古月族堂青铜虎符（未遭通缉时可换恶名 -15、族功 +45）。',
    iron_token: '铁家查案玄铁令牌，可借势周旋洗刷恶名 -18。',
    wild_herb: '阴苔毒灵芝：服用回复 90 气血，亦可作隐鳞蛊、毛僵蛊毒草辅材。',
    lifespan_gu: '吞服回满气血，永久气血上限 +120。',
    toad_mud: '二转紫金石奇蛊货品，商行可按 360 元石收购。',
    stealth_stone: '斩杀石林隐身猴王所得一转母蛊，合炼二转隐鳞蛊核心主蛊（不可出售）。',
    zhixin_grass: '月光、月芒蛊辅草，投饲后 10 日日耗减半；亦为合炼月芒蛊辅材。',
    bamboo_mash: '酒虫、四味酒虫食料，投饲后 5 日免耗饲喂。',
    boar_meat: '白豕、黑豕、棕熊本力食料，投饲后 5 日减耗 4 石/日。',
    jade_eye: '玉皮、白玉、天蓬食料，投饲后 8 日减耗 4 石/日。',
    raw_iron_gu: '二转消耗疗伤蛊，投饲后 6 日全免锯齿金蜈开销并修复折断银齿。',
    jade_skin: '一转玉石防道，凝玉皮护盾抵御强攻。',
    white_boar: '一转力道，猛力冲撞并击碎护盾。',
    black_boar: '一转力道，可与白豕叠力，蓄劲破甲。',
    stealth_scales: '二转暗袭与脱身身法奇蛊，破敌并附蛊毒。',
    shadow_wound: '二转魂影奇蛊，伤魂反震。',
  };

  function closeWorkshop() {
    if (wsSeaRaf) { cancelAnimationFrame(wsSeaRaf); wsSeaRaf = null; }
    const modal = $('workshop-modal');
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    document.body.appendChild($('toast-stack'));
    const opener = workshopOpener?.isConnected && workshopOpener.getClientRects().length && workshopOpener !== document.body
      ? workshopOpener
      : $('btn-open-workshop');
    workshopOpener = null;
    if (opener && !$('event-modal').classList.contains('open')) opener.focus({ preventScroll: true });
  }

  function openWorkshop(tab = 'aperture') {
    const modal = $('workshop-modal');
    const entering = !modal.classList.contains('open');
    const hasMarket = Boolean(G.unlocks.clanMarket || G.unlocks.workshopFull);
    if (tab === 'refine' && !G.unlocks.workshopFull) {
      toast('第四章踏入贾家商队大营后，开放三足青铜蛊鼎炼蛊。');
      if (entering) return;
      tab = 'aperture';
    }
    if (tab === 'market' && !hasMarket) {
      toast('第三章开启空窍后，开放族堂初阶商肆。');
      if (entering) return;
      tab = 'aperture';
    }
    if (entering) {
      workshopOpener = document.activeElement;
      wsDetailGu = null;
      $('ws-body').before($('toast-stack'));
    }
    const newPage = entering || wsTab !== tab;
    wsTab = tab;
    modal.querySelectorAll('[data-ws]').forEach((button) => {
      const key = button.dataset.ws;
      button.hidden = (key === 'refine' && !G.unlocks.workshopFull) || (key === 'market' && !hasMarket);
      button.classList.toggle('hidden', button.hidden);
      button.classList.toggle('active', key === tab);
      button.setAttribute('aria-pressed', String(key === tab));
    });
    renderWorkshopBody();
    modal.classList.add('open');
    if (entering) playAudio('page');
    if (newPage) $('ws-body').scrollTop = 0;
    if (entering) modal.querySelector(`[data-ws="${tab}"]`).focus({ preventScroll: true });
  }

  function renderWorkshopBody() {
    $('btn-ws-dojo').title = C.describeSynergies(G.equippedGu).map(recipe => recipe.name + ' · ' + recipe.hint).join('\n') || '以当前实蛊登台试招';
    const body = $('ws-body');
    const scrollTop = body.scrollTop;
    const gridScroll = body.querySelector('.ws-gu-grid')?.scrollTop || 0;
    const benchScroll = body.querySelector('.aperture-bench')?.scrollTop || 0;
    const previous = document.activeElement;
    let selector = '';
    if (body.contains(previous)) {
      const hook = ['data-gid', 'data-slot-gu', 'data-eject-gu', 'data-rec', 'data-buy', 'data-use', 'data-sell', 'data-feed'].find((key) => previous.hasAttribute(key));
      if (previous.id) selector = `#${previous.id}`;
      else if (hook) selector = `[${hook}="${previous.getAttribute(hook)}"]`;
    }
    if (wsSeaRaf) { cancelAnimationFrame(wsSeaRaf); wsSeaRaf = null; }
    $('ws-stones').textContent = `元石 ${G.stones}`;
    renderWorkshopPage(body);
    body.scrollTop = scrollTop;
    if (wsTab === 'aperture') {
      body.querySelector('.ws-gu-grid').scrollTop = gridScroll;
      body.querySelector('.aperture-bench').scrollTop = benchScroll;
    }
    if (selector && !document.querySelector('dialog[open]')) {
      const replacement = body.querySelector(selector);
      const nextFocus = replacement && !replacement.disabled ? replacement : $('workshop-modal').querySelector(`[data-ws="${wsTab}"]`);
      nextFocus.focus({ preventScroll: true });
    }
  }

  function renderWorkshopPage(body) {
    const rk = getRankDef();
    const cap = getWallCap();
    const clueCnt = getBloodClueCount();
    const revealBloodName = Boolean(G.flags.saw_blood_lake || (G.mainStep || 0) >= 13 || G.flags.ascended_class_a);

    if (wsTab === 'aperture') {
      const canBreak = G.rank < 4 && G.wall >= 100 && G.stones >= rk.breakCost;
      let breakTip = '';
      if (G.rank >= 4) {
        breakTip = '已达当前版本最高四转';
      } else if (canBreak) {
        breakTip = '窍壁圆满、元石充足，可即刻冲窍破转';
      } else if (canLiquorWallBreak(G)) {
        breakTip = `丙等壁垒止步 ${cap}%，请先点上方「以酒虫酿窍破壁」撬开 100% 上限`;
      } else if (G.wall >= cap && cap < 100) {
        breakTip = `窍壁受限于 ${cap}% 资质上限，须凭酒虫或对应舍利蛊破限`;
      } else if (G.wall < 100) {
        breakTip = `冲窍破转条件：窍壁须温养至 100%（当前 ${G.wall}%）且备 ${rk.breakCost} 元石`;
      } else {
        breakTip = `窍壁已圆满，尚缺 ${rk.breakCost - G.stones} 元石方可冲窍破转`;
      }
      const aptDef = D.APTITUDES[G.apt] || D.APTITUDES.C;
      const allSyns = D.resolveAllSynergies ? D.resolveAllSynergies(G.equippedGu, G.rank) : [];
      const syn = D.resolveSynergy ? D.resolveSynergy(G.equippedGu, G.rank, G.preferredSynergy) : null;
      const canSwitchSyn = allSyns.length > 1;
      const upDetail = D.calcGuUpkeepDetail
        ? D.calcGuUpkeepDetail(G)
        : { finalCost: D.calcGuUpkeep ? D.calcGuUpkeep(G.guBag) : 0, raw: 0, overload: 0, saved: 0, lotusOffset: 0 };
      const upkeep = upDetail.finalCost;
      const hDays = G.hungerDays || (G.guHungry ? 1 : 0);
      const feedMult = hDays >= 3 ? 2.0 : (hDays === 2 ? 1.5 : 1.0);
      const feedCost = Math.max(1, Math.round(upkeep * feedMult));
      const hasDormant = G.guBag.some((gid) => D.GU_DB[gid] && D.GU_DB[gid].dormant);
      const hasLiquor = G.guBag.includes('liquor') || G.guBag.includes('four_liquor');
      const buf = getFoodBuffer();
      const foodEntries = Object.entries(buf)
        .filter(([k, d]) => d > 0 && D.FOOD_SPECS && D.FOOD_SPECS[k])
        .map(([k, d]) => `${D.FOOD_SPECS[k].name} ${d}日`);

      const apertureGu = (gid) => {
        const gu = D.GU_DB[gid];
        if (!gu) return null;
        if (gid !== 'blood_skull' || revealBloodName) return gu;
        return { ...gu, name: '未鉴血蛊', img: `${D.ART}/ui/ui_icon_gu_box_v01.png`, desc: '四转血道奇蛊，噬血回生，来历待考。' };
      };
      const slotName = (idx) => `槽${'壹贰叁肆伍'[idx] || idx + 1}`;
      const selectedGu = (wsDetailGu && G.guBag.includes(wsDetailGu)) ? wsDetailGu : (G.equippedGu[0] || G.guBag[0]);
      const slotChange = body.wsSlotChange;
      delete body.wsSlotChange;
      const hungerPenTxt = hDays >= 3 ? '-35%·噬主' : (hDays === 2 ? '-24%' : '-12%');
      const upSummary = G.guHungry
        ? `群蛊饥乏第 ${hDays} 日 · 战力 ${hungerPenTxt}（补饲 ${feedCost} 石）`
        : `日耗养蛊 ${upkeep} 石${upDetail.overload > 0 ? `（含超载 +${upDetail.overload}）` : ''}${upDetail.saved > 0 ? ` · 食料省 ${upDetail.saved}` : ''}${upDetail.lotusOffset > 0 ? ` · 宝莲抵 ${upDetail.lotusOffset}` : ''}${hasDormant ? ' · 仙蛊免饲' : ''}`;

      const cStats = calcHeroCombatStats(G);
      const showLiquorBreak = canLiquorWallBreak(G);
      const liquorBreakCostLabel = (G.items.bamboo_mash || 0) >= 1 ? '耗酒糟×1'
        : ((G.items.bamboo_wine || 0) >= 1 ? '耗竹酒×1' : '耗 10 元石');
      const canPayLiquorBreak = (G.items.bamboo_mash || 0) >= 1 || (G.items.bamboo_wine || 0) >= 1 || G.stones >= 10;

      const guidanceItems = [];
      if (G.guHungry && upkeep > 0) {
        guidanceItems.push({ urgent: true, text: `【紧急】群蛊饥乏第 ${hDays} 日（战力 ${hungerPenTxt}），立即补饲消除惩罚`, cta: `补饲 ${feedCost}石`, act: 'feed' });
      }
      if (showLiquorBreak) {
        guidanceItems.push({ urgent: true, text: '丙等壁垒卡在 72%，可立即以酒虫酿窍撬开至 100%', cta: '酿窍破壁', act: 'liquor_break' });
      }
      if (G.equippedGu.length < rk.slots) {
        const spare = G.guBag.some((id) => D.GU_DB[id] && !D.GU_DB[id].dormant && !G.equippedGu.includes(id) && D.GU_DB[id].rank <= G.rank + 1);
        const hasMkt = Boolean(G.unlocks.clanMarket || G.unlocks.workshopFull);
        guidanceItems.push({
          urgent: false,
          text: `战槽空余 ${rk.slots - G.equippedGu.length} 格，${spare ? '将背包奇蛊装入战槽立即提战' : (hasMkt ? '前往商市购置奇蛊填满轮转' : '随主线收服更多奇蛊')}`,
          cta: spare ? '装入奇蛊' : (hasMkt ? '逛商市' : '查战槽'),
          act: spare ? 'equip_spare' : (hasMkt ? 'market' : 'noop'),
        });
      }
      if (canBreak) {
        guidanceItems.push({ urgent: false, text: `窍壁已达巅峰，立即冲窍破入${wsRankName(G.rank + 1)}！`, cta: '立即破转', act: 'breakthrough' });
      } else if (G.wall < cap && cStats.stage.nextThreshold && (cStats.stage.nextThreshold - G.wall) <= aptDef.medGain) {
        const nextNm = WALL_NEXT_NAME[cStats.stage.nextThreshold] || '下一小阶';
        guidanceItems.push({ urgent: false, text: `再温养 1 日即可跨入【${nextNm}】，气血、真元与全蛊威能立涨！`, cta: '温养 1 日', act: 'meditate' });
      }
      if (guidanceItems.length < 3) {
        const unbufGu = G.guBag
          .map((id) => D.GU_DB[id])
          .find((gu) => gu && !gu.dormant && gu.foodKey && !(buf[gu.foodKey] > 0) && D.FOOD_SPECS && D.FOOD_SPECS[gu.foodKey]);
        if (unbufGu) {
          const fk = unbufGu.foodKey;
          const hasInBag = (G.items[fk] || 0) > 0;
          const hasMkt = Boolean(G.unlocks.clanMarket || G.unlocks.workshopFull);
          guidanceItems.push({
            urgent: false,
            text: `【${unbufGu.name}】未投饲【${D.FOOD_SPECS[fk].name}】，投饲大省元石并每日养出灵蕴`,
            cta: hasInBag ? '去行囊投饲' : (hasMkt ? '商市备食料' : '查行囊'),
            act: hasInBag ? 'bag' : (hasMkt ? 'market' : 'bag'),
          });
        }
      }
      const topGuides = guidanceItems.slice(0, 3);
      const dmgPctBonus = Math.round((cStats.dmgMult - 1) * 100);

      body.innerHTML = `
        <div class="ws-v3-top">
          <div class="ws-power-strip" aria-label="当前实战战力">
            <span class="is-stage">境界 <strong>${rk.short}${cStats.stage.name}</strong></span>
            <span>实战气血 <strong>${Math.round(G.hp)} / ${cStats.maxHp}</strong></span>
            <span>空窍真元海 <strong>${cStats.maxEss}（回元 ${cStats.regenPctSec}%/秒）</strong></span>
            <span>威能乘区 <strong>${dmgPctBonus >= 0 ? `+${dmgPctBonus}%` : `${dmgPctBonus}%`}</strong></span>
            <span>共鸣 <strong>${syn ? syn.name : '未激活'}</strong></span>
          </div>
          ${topGuides.length > 0 ? `<div class="ws-guidance" aria-label="破局指路">
            ${topGuides.map((gItem, idx) => `<div class="ws-guide-item ${gItem.urgent ? 'is-urgent' : ''}">
              <span>${gItem.text}</span>
              ${gItem.act !== 'noop' ? `<button type="button" class="ws-guide-btn" data-guide-act="${gItem.act}" data-guide-i="${idx}">${gItem.cta}</button>` : ''}
            </div>`).join('')}
          </div>` : ''}
        </div>
        <div class="ws-grid-2">
          <section class="aperture-bench" aria-label="空窍修行">
            <h3 class="ws-rank">${rk.name} · ${cStats.stage.name}</h3>
            <div class="aperture-ring-big">
              <canvas id="ws-sea-canvas" width="200" height="200" aria-hidden="true"></canvas>
              <img src="${D.ART}/ui/ui_aperture_vessel_v01.png" alt="" />
              <div class="aperture-ring-pct"><strong>${G.wall}%</strong><small>上限 ${cap}%</small></div>
            </div>
            <p class="ws-aptitude">${aptDef.name}${hasLiquor && G.flags.liquor_wall_unlocked ? ' <span class="ws-bonus">酒虫破壁 +30%</span>' : (hasLiquor && showLiquorBreak ? ' <span class="ws-bonus">酒虫初驯·待酿窍</span>' : '')}${G.guFeedBonus > 0 ? ` <span class="ws-bonus">养蛊精纯 +${Math.round(G.guFeedBonus * 100)}%</span>` : ''}</p>
            ${showLiquorBreak ? `<div class="ws-liquor-break-card">
              <p>丙等四成四壁垒止步 72%！催动【酒虫】提纯青铜真元反冲窍壁，亲手撬开 100% 上限。</p>
              <button type="button" class="ws-liquor-break-btn" id="ws-btn-liquor-break" ${canPayLiquorBreak ? '' : 'disabled'}>以酒虫酿窍破壁（72% → 100% · ${liquorBreakCostLabel}）</button>
            </div>` : ''}
            ${(upkeep > 0 || upDetail.raw > 0) ? `<p class="ws-upkeep ${G.guHungry ? 'hungry' : ''}">${upSummary}</p>` : ''}
            ${foodEntries.length > 0 ? `<p class="ws-food-strip"><strong>食料缓冲</strong> · ${foodEntries.join(' · ')}</p>` : ''}
            ${G.apt === 'C' && clueCnt > 0 ? `<p class="ws-clue">${revealBloodName ? `先知暗线 · 血泉秘辛 ${clueCnt}/3` : `青茅暗秘 · 血脉疑云 ${clueCnt}/3`}</p>` : ''}
            <div class="ws-actions">
              <button type="button" class="ws-action" id="ws-btn-med">温养 <small>(+1日)</small></button>
              <button type="button" class="ws-action" id="ws-btn-break" title="${breakTip}" aria-describedby="ws-action-hint" ${canBreak ? '' : 'disabled'}>冲窍破转 <small>${rk.breakCost}石</small></button>
              ${G.guHungry && upkeep > 0 ? `<button type="button" class="ws-action" id="ws-btn-feed" ${G.stones >= feedCost ? '' : 'disabled'}>补饲 <small>${feedCost}石</small></button>` : ''}
            </div>
            <p class="ws-break-hint${canBreak ? ' is-ready' : ''}" id="ws-action-hint">${breakTip}</p>
          </section>
          <section class="ws-roster" aria-label="蛊虫战槽">
            <div class="ws-roster-head">
              <div class="ws-roster-title-group">
                <strong>战槽已配 ${G.equippedGu.length} / ${rk.slots}</strong>
                <span class="ws-roster-tip">单击检视 · 双击或点底栏装卸</span>
              </div>
              <div class="ws-syn-control"><button type="button" class="ws-syn-tag ${syn ? 'active' : ''} ${canSwitchSyn ? 'can-switch' : ''}" id="ws-syn-tag" aria-describedby="ws-syn-note">${syn ? `共鸣 · ${syn.name}「${syn.km.shortName}」${canSwitchSyn ? '（点切主修）' : ''}` : '同道双蛊可激前世残招'}</button><div class="ws-syn-note" id="ws-syn-note" role="tooltip"></div></div>
            </div>
            <div class="ws-active-slots" role="group" aria-label="出战战槽" style="--ws-slot-count: ${rk.slots}">
              ${Array.from({ length: rk.slots }, (_, idx) => {
                const gid = G.equippedGu[idx];
                const gu = apertureGu(gid);
                const changed = slotChange?.idx === idx;
                return `<div class="ws-slot-pill ${gu ? 'is-filled' : 'is-empty'} ${changed ? 'is-just-changed' : ''}" data-slot-idx="${idx}">
                  ${gu ? `<button type="button" class="ws-slot-inspect" data-slot-gu="${gid}" aria-pressed="false" aria-describedby="ws-gu-detail">
                    <img src="${gu.img}" alt="" /><span class="ws-slot-label">${slotName(idx)}</span><strong>${gu.name}</strong>
                  </button>
                  <span class="ws-slot-warning" hidden>待替</span>
                  <button type="button" class="ws-slot-eject" data-eject-gu="${gid}" aria-label="卸出${gu.name}" ${G.equippedGu.length <= 1 ? 'disabled title="战槽须留一蛊"' : ''}>卸</button>`
                    : `<span>${slotName(idx)} · 待配</span>`}
                </div>`;
              }).join('')}
            </div>
            <div class="ws-gu-grid">
              ${G.guBag.filter((gid) => D.GU_DB[gid]).map((gid) => {
                const gu = apertureGu(gid), eqIdx = G.equippedGu.indexOf(gid);
                const tooHigh = !gu.dormant && gu.rank >= G.rank + 2;
                const injDays = (G.guInjured && G.guInjured[gid]) || 0;
                const mStage = (!gu.dormant && D.resolveGuMasteryStage) ? D.resolveGuMasteryStage(getGuMasteryPts(gid)) : { stage: 0, label: '' };
                const status = gu.dormant ? '休眠' : tooHigh ? '越阶' : eqIdx >= 0 ? slotName(eqIdx) : '未装配';
                const isInsp = selectedGu === gid;
                return `<button type="button" class="ws-gu-card ${eqIdx >= 0 ? 'equipped' : ''} ${isInsp ? 'inspected' : ''} ${tooHigh || gu.dormant ? 'locked' : ''} ${gu.dormant ? 'dormant' : ''} ${injDays > 0 ? 'injured' : ''} ${slotChange?.gid === gid ? 'is-just-changed' : ''}" data-gid="${gid}" aria-pressed="${isInsp}" aria-describedby="ws-gu-detail">
                    ${gu.dormant || tooHigh ? `<span class="ws-gu-lock-badge">${status}</span>` : ''}
                    ${eqIdx >= 0 ? `<span class="ws-gu-slot-badge">${slotName(eqIdx)}</span>` : ''}
                    <span class="ws-gu-art">${injDays > 0 ? `<span class="ws-gu-injured-tag">受创${injDays}日</span>` : ''}<img class="g" src="${gu.img}" alt="" /><img class="p" src="${gu.pathImg}" alt="" /></span>
                    <strong class="ws-gu-name">${gu.name}</strong>
                    ${mStage.stage > 0 ? `<span class="ws-gu-mastery">${mStage.label}</span>` : ''}
                    <span class="ws-gu-caption">${gu.dormant
                      ? `<small class="ws-gu-meta">${wsRankName(gu.rank)}${gid === 'heavenly_lotus' ? '元泉' : '仙蛊'}</small>`
                      : `${eqIdx < 0 && !tooHigh ? `<span class="ws-gu-status">${status} ·</span>` : ''} <small class="ws-gu-meta">${wsRankName(gu.rank)} · ${gu.daoLabel}</small>`}</span>
                  </button>`;
              }).join('')}
            </div>
            <div class="ws-gu-detail" id="ws-gu-detail"></div>
          </section>
        </div>`;

      $('ws-btn-med').addEventListener('click', () => { meditateOneDay(); renderWorkshopBody(); });
      $('ws-btn-break').addEventListener('click', attemptBreakthrough);
      if ($('ws-btn-liquor-break')) {
        $('ws-btn-liquor-break').addEventListener('click', performLiquorWallBreak);
      }
      body.querySelectorAll('[data-guide-act]').forEach((gb) => {
        gb.addEventListener('click', () => {
          const act = gb.dataset.guideAct;
          if (act === 'feed' && $('ws-btn-feed')) $('ws-btn-feed').click();
          else if (act === 'liquor_break') performLiquorWallBreak();
          else if (act === 'breakthrough') attemptBreakthrough();
          else if (act === 'meditate') { meditateOneDay(); renderWorkshopBody(); }
          else if (act === 'market') openWorkshop('market');
          else if (act === 'bag') openWorkshop('bag');
          else if (act === 'equip_spare') {
            const spareId = G.guBag.find((id) => D.GU_DB[id] && !D.GU_DB[id].dormant && !G.equippedGu.includes(id) && D.GU_DB[id].rank <= G.rank + 1);
            if (spareId && G.equippedGu.length < rk.slots) toggleEquipGu(spareId);
          }
        });
      });
      if ($('ws-btn-feed')) {
        $('ws-btn-feed').addEventListener('click', () => {
          if (G.stones < feedCost) { toast(`元石不足 ${feedCost} 块，无力补饲群蛊。`); return; }
          G.stones -= feedCost;
          G.guHungry = false;
          G.hungerDays = 0;
          playAudio('refine_ok');
          addLog(`耗费 ${feedCost} 元石即时补饲空窍群蛊，饥乏尽消！`, 'good');
          toast(`已补饲群蛊（-${feedCost}石），战力恢复如初`);
          renderAll(); renderWorkshopBody(); saveGame(true);
        });
      }

      const detail = $('ws-gu-detail');
      const grid = body.querySelector('.ws-gu-grid');
      const slots = body.querySelector('.ws-active-slots');
      const slotPills = slots.querySelectorAll('.ws-slot-pill');
      const cards = grid.querySelectorAll('[data-gid]');
      const toggleEquipGu = (gid) => {
        const gu = apertureGu(gid);
        if (!gu) return;
        if (gu.dormant) { toast(`${gu.name}逆流光阴后元气耗尽，沉睡空窍，凡人境无法催动。`); return; }
        if (gu.rank >= G.rank + 2) { toast(`${gu.name}为${wsRankName(gu.rank)}蛊，当前真元无法驾驭。`); return; }
        const idx = G.equippedGu.indexOf(gid);
        if (idx >= 0) {
          if (G.equippedGu.length <= 1) { toast('战槽须留一蛊。'); return; }
          G.equippedGu.splice(idx, 1);
          toast(`已将【${gu.name}】卸出战槽`);
        } else {
          if (G.equippedGu.length >= rk.slots) G.equippedGu.shift();
          G.equippedGu.push(gid);
          const slotCn = '壹贰叁肆伍'[G.equippedGu.length - 1] || G.equippedGu.length;
          toast(`已将【${gu.name}】装入槽${slotCn}`);
        }
        const wsLastChangedGu = gid;
        body.wsSlotChange = { gid: wsLastChangedGu, idx: idx >= 0 ? idx : G.equippedGu.indexOf(gid) };
        wsDetailGu = gid;
        playAudio('click');
        renderAll(); renderWorkshopBody(); saveGame(true);
      };
      const showDetail = (gid) => {
        const gu = apertureGu(gid);
        const replace = Boolean(gu && !gu.dormant && gu.rank <= G.rank + 1 &&
          !G.equippedGu.includes(gid) && G.equippedGu.length >= rk.slots);
        slots.classList.remove('is-preview-replace');
        slotPills.forEach((pill, idx) => {
          const inspect = pill.querySelector('[data-slot-gu]');
          const inspected = Boolean(inspect && inspect.dataset.slotGu === gid);
          pill.classList.toggle('is-inspected', inspected);
          inspect?.setAttribute('aria-pressed', String(inspected));
          pill.classList.toggle('is-replace-target', replace && idx === 0);
          const warning = pill.querySelector('.ws-slot-warning');
          if (warning) warning.hidden = !(replace && idx === 0);
        });
        if (!gu) { detail.textContent = '空窍中尚无蛊虫。'; return; }
        const injDays = (G.guInjured && G.guInjured[gid]) || 0;
        const eqIdx = G.equippedGu.indexOf(gid);
        const tooHigh = !gu.dormant && gu.rank >= G.rank + 2;
        const foodNote = gu.foodKey && D.FOOD_SPECS && D.FOOD_SPECS[gu.foodKey] ? ` · 食料：${D.FOOD_SPECS[gu.foodKey].name}` : '';
        const mPts = getGuMasteryPts(gid);
        const mStage = (!gu.dormant && D.resolveGuMasteryStage) ? D.resolveGuMasteryStage(mPts) : { stage: 0, label: '', bonus: 0, nextPts: 2 };
        const statBits = [];
        if (!gu.dormant && gid !== 'heavenly_lotus') {
          statBits.push(`${wsRankName(gu.rank)} · ${gu.daoLabel}`);
          statBits.push(mStage.stage > 0 ? `${mStage.label}（实战威能 +${Math.round(mStage.bonus * 100)}%，点 ${mPts}）` : `灵蕴 0 阶（${mPts}/2 点升壹阶）`);
        }
        const statNote = statBits.length ? ` [${statBits.join(' · ')}] ` : ' ';
        const nameEl = document.createElement('strong');
        nameEl.textContent = `【${gu.name}】`;
        detail.replaceChildren(nameEl, document.createTextNode(`${statNote}${gu.desc}${foodNote}`));
        const actRow = document.createElement('div');
        actRow.className = 'ws-detail-actions';
        if (!gu.dormant && !tooHigh) {
          const eqBtn = document.createElement('button');
          eqBtn.type = 'button';
          eqBtn.className = `ws-eq-btn ws-slot-toggle-btn ${eqIdx >= 0 ? 'is-unequip' : ''}`;
          if (eqIdx >= 0) {
            eqBtn.disabled = G.equippedGu.length <= 1;
            eqBtn.textContent = eqBtn.disabled ? '卸出战槽（须留一蛊）' : '卸出战槽';
            if (eqBtn.disabled) eqBtn.title = '战槽至少须保留一只可催动蛊虫';
          } else {
            const replacedGu = replace ? apertureGu(G.equippedGu[0]) : null;
            eqBtn.textContent = replacedGu ? `装入战槽（替换槽壹 · ${replacedGu.name}）` : '装入战槽';
            if (replacedGu) {
              const preview = () => slots.classList.toggle('is-preview-replace', eqBtn.matches(':hover, :focus-visible'));
              ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((event) => eqBtn.addEventListener(event, preview));
            }
          }
          eqBtn.addEventListener('click', (ev) => { ev.stopPropagation(); wsDetailGu = gid; toggleEquipGu(gid); });
          actRow.append(eqBtn);
        } else {
          const lockNote = document.createElement('span');
          lockNote.className = 'ws-roster-tip';
          lockNote.textContent = gu.dormant ? '沉睡空窍 · 凡人境不可入战槽' : `需先突破至${wsRankName(Math.max(1, gu.rank - 1))}方可入战槽`;
          actRow.append(lockNote);
        }
        if (injDays > 0) {
          const injSpan = document.createElement('span');
          injSpan.textContent = `炸炉受创余 ${injDays} 日 · 威能 -25%`;
          const healBtn = document.createElement('button');
          healBtn.type = 'button';
          healBtn.className = 'ws-heal-btn';
          healBtn.textContent = '20石即时疗复';
          healBtn.disabled = G.stones < 20;
          healBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (G.stones < 20) return;
            G.stones -= 20;
            delete G.guInjured[gid];
            playAudio('refine_ok');
            toast(`已以 20 元石疗复【${gu.name}】`);
            addLog(`耗 20 元石温养疗复受创母蛊【${gu.name}】。`, 'good');
            renderAll(); renderWorkshopBody(); saveGame(true);
          });
          actRow.append(injSpan, healBtn);
        }
        if (canResellGu(gid)) {
          const sellBtn = document.createElement('button');
          sellBtn.type = 'button';
          sellBtn.className = 'ws-sell-btn';
          const price = getGuResellPrice(gid);
          sellBtn.textContent = `商行转售（+${price}石）`;
          sellBtn.title = '折现淘汰闲置凡蛊，同步减免每日养蛊与超载开销';
          sellBtn.addEventListener('click', (ev) => { ev.stopPropagation(); resellIdleGu(gid); });
          actRow.append(sellBtn);
        }
        if (actRow.childNodes.length > 0) detail.append(actRow);
      };
      const synNote = $('ws-syn-note');
      if (syn) {
        const allTxt = allSyns.length > 1 ? `（当前双共鸣：${allSyns.map((s) => s.name).join(' / ')}，点此切换主修）` : '';
        synNote.textContent = `【${syn.name}】${syn.passive}。斗法 [R] 杀招为「${syn.km.name}」：${syn.km.desc}${allTxt}`;
      } else {
        synNote.textContent = '【前世残招雏形】战槽同配两只同道蛊（血道/力道/毒尸/雷月），可激活流派被动并解锁专属 [R] 杀招。';
      }
      showDetail(selectedGu);
      const synBtn = $('ws-syn-tag');
      if (synBtn) {
        synBtn.addEventListener('blur', () => synBtn.classList.remove('is-open'));
        synBtn.addEventListener('pointerleave', () => synBtn.classList.remove('is-open'));
        synBtn.addEventListener('click', () => {
          if (allSyns.length > 1) {
            const curIdx = allSyns.findIndex((s) => s.id === (syn && syn.id));
            const nextSyn = allSyns[(curIdx + 1) % allSyns.length];
            G.preferredSynergy = nextSyn.id;
            playAudio('click');
            toast(`主修共鸣已切换为【${nextSyn.name} · ${nextSyn.km.shortName}】`);
            renderWorkshopBody();
            saveGame(true);
          } else {
            synBtn.classList.toggle('is-open');
          }
        });
      }
      // QA-029: Single-click ONLY selects & inspects Gu (never silently unequips); explicit button or dblclick toggles equip!
      const inspectGu = (gid) => {
        wsDetailGu = gid;
        cards.forEach((card) => {
          const inspected = card.dataset.gid === gid;
          card.classList.toggle('inspected', inspected);
          card.setAttribute('aria-pressed', String(inspected));
        });
        showDetail(gid);
        playAudio('click');
      };
      cards.forEach((card) => {
        card.addEventListener('click', () => inspectGu(card.dataset.gid));
        card.addEventListener('dblclick', () => toggleEquipGu(card.dataset.gid));
      });
      slots.querySelectorAll('[data-slot-gu]').forEach((button) => {
        button.addEventListener('click', () => inspectGu(button.dataset.slotGu));
      });
      slots.querySelectorAll('[data-eject-gu]').forEach((button) => {
        button.addEventListener('click', () => toggleEquipGu(button.dataset.ejectGu));
      });

      const cv = $('ws-sea-canvas'), ctx = cv.getContext('2d');
      const drawSea = (ts) => {
        const t = ts * 0.0014, W = cv.width, H = cv.height, ratio = Math.max(0.12, G.wall / 100);
        ctx.fillStyle = '#171310'; ctx.fillRect(0, 0, W, H);
        const by = H * (1 - ratio * 0.82) - 4;
        ctx.fillStyle = rk.seaColor;
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) ctx.lineTo(x, by + Math.sin(x * 0.04 + t * 2) * 6);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        wsSeaRaf = requestAnimationFrame(drawSea);
      };
      wsSeaRaf = requestAnimationFrame(drawSea);
      return;
    }

    if (wsTab === 'refine') {
      const hasIncense = (G.items.calm_incense || 0) > 0;
      const masterBonus = getOrigin().bonus.refineMaster || 0;
      const hasRecipeBonus = (G.items.ancient_recipe || 0) > 0 ? 10 : 0;
      if (!G.refineHeat) G.refineHeat = {};
      body.innerHTML = `
        <div class="ws-refine-head">
          <div class="ws-mastery"><img src="${D.ART}/ui/ui_refinement_cauldron_v01.png" alt="" /><strong>宗师成率 +${masterBonus}%</strong></div>
          <div class="ws-ref-switch" role="group" aria-label="蛊方">
            <button type="button" class="ws-tab ${wsRefineView === 'mortal' ? 'active' : ''}" id="ws-ref-mortal" aria-pressed="${wsRefineView === 'mortal'}">凡蛊秘方</button>
            <button type="button" class="ws-tab ${wsRefineView === 'immortal' ? 'active' : ''}" id="ws-ref-immortal" aria-pressed="${wsRefineView === 'immortal'}">仙蛊古方</button>
          </div>
          ${wsRefineView === 'mortal' ? `<label class="ws-incense"><input type="checkbox" id="ws-incense-chk" ${wsRefineUseIncense && hasIncense ? 'checked' : ''} ${hasIncense ? '' : 'disabled'} />稳蛊香 +22% <small>×${G.items.calm_incense || 0}</small></label>` : ''}
        </div>
        ${wsRefineView === 'immortal' ? `
          <div class="recipe-list ws-scrolls">
            ${D.IMMORTAL_RECIPES.map((im) => {
              const bloodRevealed = Boolean(
                G.flags.saw_blood_lake || G.flags.ascended_class_a || (G.defeated && G.defeated.first_gen_guyue)
              );
              const lotusRevealed = Boolean(
                G.flags.has_heavenly_lotus || G.flags.got_heavenly_lotus || G.guBag.includes('heavenly_lotus')
              );
              const isRevealed = im.id === 'im_blood_asset'
                ? bloodRevealed
                : (im.id === 'im_lotus' ? lotusRevealed : (im.revealFlag ? Boolean(G.flags[im.revealFlag]) : true));
              const sealed = Boolean(im.masked && !isRevealed);
              const artSrc = sealed ? `${D.ART}/ui/ui_icon_gu_box_v01.png` : im.img;
              const titleTxt = sealed ? (im.name || '秘传仙蛊残卷') : (im.trueName || im.name);
              const formulaTxt = sealed ? (im.formula || '真传残篇 × 佚失仙材（字迹漫漶）') : (im.trueFormula || im.formula);
              const noteTxt = isRevealed && im.revealedNote ? im.revealedNote : im.note;
              return `<article class="recipe-card immortal-recipe-card">
                <img class="ws-art" src="${artSrc}" alt="" />
                <div class="ws-entry-copy">
                  <h3 class="ws-entry-name">${titleTxt} <small>${wsRankName(im.rank)}</small></h3>
                  <p class="ws-entry-meta">${im.dao} · ${sealed ? '五百年残方 · 残缺封卷' : im.status}</p>
                  <p class="ws-formula">${formulaTxt}</p>
                  <p class="ws-scroll-note">${noteTxt}</p>
                </div>
              </article>`;
            }).join('')}
          </div>
        ` : `
        <div class="recipe-list">
          ${D.RECIPES.filter((rc) => rc.outGu !== 'blood_skull' && D.GU_DB[rc.outGu]).map((rc) => {
            const out = D.GU_DB[rc.outGu];
            const ownOut = G.guBag.includes(rc.outGu);
            const materials = [];
            if (rc.reqGu && D.GU_DB[rc.reqGu]) materials.push({ name: `母蛊·${D.GU_DB[rc.reqGu].name}`, ready: G.guBag.includes(rc.reqGu) });
            if (rc.reqGu2 && D.GU_DB[rc.reqGu2]) materials.push({ name: `副蛊·${D.GU_DB[rc.reqGu2].name}`, ready: G.guBag.includes(rc.reqGu2) });
            const reqQty = rc.reqItemQty || 1;
            if (rc.reqItem && D.ITEMS[rc.reqItem]) {
              materials.push({ name: `${D.ITEMS[rc.reqItem].name}${reqQty > 1 ? `×${reqQty}` : ''}`, ready: (G.items[rc.reqItem] || 0) >= reqQty });
            }
            if (rc.reqItem2 && D.ITEMS[rc.reqItem2]) {
              materials.push({ name: D.ITEMS[rc.reqItem2].name, ready: (G.items[rc.reqItem2] || 0) > 0 });
            }
            const heat = G.refineHeat[rc.id] || 0;
            const rate = Math.min(100, rc.baseRate + masterBonus + hasRecipeBonus + heat + (wsRefineUseIncense && hasIncense ? 22 : 0));
            const canGo = !ownOut && materials.every((m) => m.ready) && G.stones >= rc.stones;
            return `<article class="recipe-card ${canGo ? 'is-ready' : ''}">
              <img class="ws-art" src="${out.img}" alt="" />
              <div class="ws-entry-copy">
                <h3 class="ws-entry-name">${out.name} <small>${wsRankName(out.rank)}</small>${heat > 0 ? `<span class="ws-heat-tag">火候 +${heat}%</span>` : ''}</h3>
                <p class="ws-entry-meta">成率 ${rate}% · 需 ${rc.stones}石${rc.reqGu ? ' · 功成消耗母蛊升炼' : ''}</p>
                <div class="ws-materials">${materials.map((m) => `<span class="${m.ready ? '' : 'missing'}" aria-label="${m.name}，${m.ready ? '已备' : '缺少'}">${m.ready ? '已备' : '缺少'} ${m.name}</span>`).join('')}</div>
              </div>
              <div class="ws-entry-actions"><button type="button" class="ws-action" data-rec="${rc.id}" ${canGo ? '' : 'disabled'}>${ownOut ? '已入窍' : '起炉'}</button></div>
            </article>`;
          }).join('')}
        </div>`}`;

      for (const view of ['mortal', 'immortal']) {
        $(`ws-ref-${view}`).addEventListener('click', () => {
          if (wsRefineView === view) return;
          wsRefineView = view;
          renderWorkshopBody();
          body.scrollTop = 0;
        });
      }
      const chk = $('ws-incense-chk');
      if (chk) chk.addEventListener('change', () => { wsRefineUseIncense = chk.checked; renderWorkshopBody(); });
      body.querySelectorAll('[data-rec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rc = D.RECIPES.find((r) => r.id === btn.dataset.rec);
          if (!rc || G.stones < rc.stones) return;
          const reqQty = rc.reqItemQty || 1;
          const useInc = wsRefineUseIncense && (G.items.calm_incense || 0) > 0;
          const heat = (G.refineHeat && G.refineHeat[rc.id]) || 0;
          const rate = Math.min(100, rc.baseRate + masterBonus + ((G.items.ancient_recipe || 0) > 0 ? 10 : 0) + heat + (useInc ? 22 : 0));
          G.stones -= rc.stones;
          if (rc.reqItem) addItem(rc.reqItem, -reqQty);
          if (rc.reqItem2) addItem(rc.reqItem2, -1);
          if (useInc) addItem('calm_incense', -1);

          if (rate >= 100 || Math.random() * 100 < rate) {
            G.refinesSucceeded += 1;
            if (G.refineHeat) delete G.refineHeat[rc.id];
            // Consume mother Gu(s) on successful升炼, preserving slot position & highest Gu mastery!
            const inheritedMastery = Math.max(getGuMasteryPts(rc.reqGu), getGuMasteryPts(rc.reqGu2));
            let inheritSlot = -1;
            if (rc.reqGu) {
              inheritSlot = G.equippedGu.indexOf(rc.reqGu);
              G.guBag = G.guBag.filter((id) => id !== rc.reqGu);
              G.equippedGu = G.equippedGu.filter((id) => id !== rc.reqGu);
              if (G.guInjured) delete G.guInjured[rc.reqGu];
              if (G.guMastery) delete G.guMastery[rc.reqGu];
            }
            if (rc.reqGu2) {
              G.guBag = G.guBag.filter((id) => id !== rc.reqGu2);
              G.equippedGu = G.equippedGu.filter((id) => id !== rc.reqGu2);
              if (G.guInjured) delete G.guInjured[rc.reqGu2];
              if (G.guMastery) delete G.guMastery[rc.reqGu2];
            }
            if (rc.outGu === 'white_jade') G.flags.boar_strength_mark = true;
            addGu(rc.outGu);
            if (inheritedMastery > 0) {
              if (!G.guMastery) G.guMastery = {};
              G.guMastery[rc.outGu] = Math.max(G.guMastery[rc.outGu] || 0, inheritedMastery);
            }
            if (inheritSlot >= 0 && !G.equippedGu.includes(rc.outGu) && G.equippedGu.length < rk.slots && D.GU_DB[rc.outGu].rank <= G.rank + 1) {
              G.equippedGu.splice(Math.min(inheritSlot, G.equippedGu.length), 0, rc.outGu);
            }
            checkAutoFates();
            playAudio('refine_ok');
            toast(`炼蛊大成！母蛊升炼为【${D.GU_DB[rc.outGu].name}】！`);
            addLog(`三足蛊鼎玄金大盛，成功合炼出【${D.GU_DB[rc.outGu].name}】！`, 'fate');
          } else {
            const outRank = (D.GU_DB[rc.outGu] && D.GU_DB[rc.outGu].rank) || 2;
            const hpLoss = outRank >= 3 ? 75 : (outRank === 2 ? 50 : 30);
            const wallLoss = outRank >= 3 ? 9 : (outRank === 2 ? 6 : 4);
            G.hp = Math.max(20, G.hp - hpLoss);
            G.wall = Math.max(0, G.wall - wallLoss);
            if (rc.reqGu) {
              if (!G.guInjured) G.guInjured = {};
              G.guInjured[rc.reqGu] = 2;
            }
            if (!G.refineHeat) G.refineHeat = {};
            G.refineHeat[rc.id] = Math.min(42, (G.refineHeat[rc.id] || 0) + 14);
            playAudio('refine_fail');
            const injMsg = rc.reqGu && D.GU_DB[rc.reqGu] ? `、母蛊【${D.GU_DB[rc.reqGu].name}】受创2日` : '';
            toast(`炼蛊炸炉！气血 -${hpLoss}、窍壁 -${wallLoss}%（火候 +14%）`);
            addLog(`合炼【${D.GU_DB[rc.outGu].name}】炸炉反噬：气血 -${hpLoss}、窍壁 -${wallLoss}%${injMsg}，下次成率 +${G.refineHeat[rc.id]}%！`, 'warn');
          }
          renderAll(); renderWorkshopBody(); saveGame(true);
        });
      });
      return;
    }

    if (wsTab === 'market') {
      const isBlack = G.loc === 'xiong';
      const originDisc = getOrigin().bonus.marketDiscount || 1.0;
      const praiseDisc = (!isBlack && (G.publicPraise || 0) >= 2) ? 0.88 : 1.0;
      const wantedActive = Boolean(G.wanted && (G.wanted.clan || G.wanted.tie));
      const marketMult = isBlack ? 1.15 : (wantedActive ? 1.25 : 1.0);
      const disc = originDisc * praiseDisc * marketMult;
      const priceNotes = [];
      if (isBlack) priceNotes.push('熊家黑坊行市（1.15× 固定价 · 避通缉溢价 · 售禁材奇蛊）');
      else {
        if (originDisc < 1) priceNotes.push(`世家折价 ${Math.round(originDisc * 100)}%`);
        if (praiseDisc < 1) priceNotes.push('市井民望好评 · 商贩暗折 -12%');
        if (wantedActive) priceNotes.push('通缉在身 · 正道商市溢价 +25%（赴熊家黑坊可避）');
      }
      const isBlackItem = (st) => Boolean(st.blackOnly || st.scope === 'black');
      const isClanBasicOnly = !G.unlocks.workshopFull;
      const stock = D.MARKET_STOCK
        .map((st, origIdx) => ({ st, origIdx }))
        .filter(({ st }) => {
          if (isClanBasicOnly && !st.clanBasic) return false;
          if (isBlackItem(st) && !isBlack) return false;
          if (st.minRank && G.rank < st.minRank) return false;
          const obj = st.kind === 'gu' ? D.GU_DB[st.id] : D.ITEMS[st.id];
          return Boolean(obj);
        });
      const tierNote = isClanBasicOnly
        ? '<p class="ws-market-tier-note">族堂初阶商肆（第三章开放）· 先供一转白豕、玉皮奇蛊与常备食料；第四章踏入贾家商队大营（迎战贾金生前）即解锁完整行市与三足青铜蛊鼎。</p>'
        : '';
      body.innerHTML = `
        ${tierNote}
        ${priceNotes.length ? `<p class="ws-entry-meta">${priceNotes.join(' · ')}</p>` : ''}
        <div class="market-list">
          ${stock.map(({ st, origIdx }) => {
            const p = Math.round(st.price * disc);
            const isGu = st.kind === 'gu';
            const obj = isGu ? D.GU_DB[st.id] : D.ITEMS[st.id];
            const ownedGu = isGu && G.guBag.includes(st.id);
            const canBuy = !ownedGu && G.stones >= p;
            return `<article class="market-card">
              <img class="ws-art ${isGu ? '' : 'ws-item-art'}" src="${obj.img}" alt="" />
              <div class="ws-entry-copy">
                <h3 class="ws-entry-name">${obj.name}${isGu ? ` <small>${wsRankName(obj.rank)}</small>` : ''}${isBlackItem(st) ? ' <small>黑坊</small>' : ''}</h3>
                <p class="ws-desc">${wsItemSummary[st.id] || obj.desc}</p>
              </div>
              <div class="ws-entry-actions"><small class="ws-price">${p}石</small><button type="button" class="ws-action" data-buy="${origIdx}" ${canBuy ? '' : 'disabled'}>${ownedGu ? '已入窍' : '购入'}</button></div>
            </article>`;
          }).join('')}
        </div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => {
        b.addEventListener('click', () => {
          const st = D.MARKET_STOCK[Number(b.dataset.buy)];
          if (!st) return;
          const p = Math.round(st.price * disc);
          if (G.stones < p) return;
          G.stones -= p;
          playAudio('coins');
          if (st.kind === 'gu') addGu(st.id);
          else { addItem(st.id, 1); toast(`购得【${D.ITEMS[st.id].name}】`); addLog(`商市购入【${D.ITEMS[st.id].name}】（-${p} 元石）`, 'good'); }
          renderAll(); renderWorkshopBody(); saveGame(true);
        });
      });
      return;
    }

    if (wsTab === 'bag') {
      const entries = Object.entries(G.items).filter(([id, count]) => count > 0 && D.ITEMS[id]);
      const buf = getFoodBuffer();
      const bufSummary = Object.entries(buf)
        .filter(([k, d]) => d > 0 && D.FOOD_SPECS && D.FOOD_SPECS[k])
        .map(([k, d]) => `${D.FOOD_SPECS[k].name} 余 ${d} 日`)
        .join(' · ');
      body.innerHTML = (bufSummary ? `<p class="ws-entry-meta ws-bag-summary">当前食料缓冲：${bufSummary}</p>` : '') + (entries.length === 0
        ? '<p class="ws-empty">行囊尚空，游历青茅或赴商市可添置食料与奇材。</p>'
        : `<div class="item-grid${entries.length === 1 ? ' is-single' : ''}">${entries.map(([id, cnt]) => {
            const it = D.ITEMS[id];
            const isFood = Boolean(D.FOOD_SPECS && D.FOOD_SPECS[id]);
            const unsellable = Boolean(it.unsellable || id === 'stealth_stone');
            const sellVal = typeof it.sellPrice === 'number' ? it.sellPrice : (id === 'toad_mud' ? 360 : Math.round((it.price || 20) * 0.65));
            return `<article class="item-tile">
                <img class="ws-art ws-item-art" src="${it.img}" alt="" />
                <div class="ws-entry-copy">
                  <h3 class="ws-entry-name">${it.name} <small>×${cnt}</small></h3>
                  <p class="ws-desc">${wsItemSummary[id] || it.desc}</p>
                </div>
                <div class="ws-entry-actions">
                  ${isFood ? `<button type="button" class="ws-action" data-feed="${id}">投饲</button>` : ''}
                  ${(!isFood && it.usable) ? `<button type="button" class="ws-action" data-use="${id}">使用</button>` : ''}
                  ${unsellable ? '' : `<button type="button" class="ws-action is-secondary" data-sell="${id}">售 ${sellVal}石</button>`}
                </div>
              </article>`;
          }).join('')}</div>`);
      body.querySelectorAll('[data-feed]').forEach((b) => b.addEventListener('click', () => feedItemFood(b.dataset.feed)));
      body.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', () => useItem(b.dataset.use)));
      body.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.sell;
        const it = D.ITEMS[id];
        if (!it || it.unsellable || id === 'stealth_stone') return;
        const val = typeof it.sellPrice === 'number' ? it.sellPrice : (id === 'toad_mud' ? 360 : Math.round((it.price || 20) * 0.65));
        addItem(id, -1); G.stones += val;
        playAudio('coins');
        toast(`售出【${it.name}】换得 +${val} 元石`);
        renderAll(); renderWorkshopBody(); saveGame(true);
      }));
    }
  }

  function useItem(id) {
    if ((G.items[id] || 0) <= 0) return;
    // QA-021: Forward pure food items to feedItemFood so they are never silently consumed with zero effect
    if (D.FOOD_SPECS && D.FOOD_SPECS[id]) return feedItemFood(id);
    // Rank-locked relics & wanted-blocked clan tally checks BEFORE consuming item!
    if (id === 'bronze_relic' && G.rank !== 1) {
      toast('青铜舍利蛊仅限【一转】蛊师服用，二转以上已无效果（可转售换石）。');
      return;
    }
    if (id === 'iron_relic' && G.rank !== 2) {
      toast('赤铁舍利蛊仅限【二转】蛊师服用，一转承受不住、三转已无效果。');
      return;
    }
    if (id === 'clan_tally' && G.wanted && G.wanted.clan) {
      toast('遭古月执法堂通缉在身，无法向族堂上缴青铜虎符！请先于熊家黑坊销案。');
      return;
    }

    if (id === 'bamboo_wine') {
      addItem(id, -1);
      G.hp = Math.min(G.maxHp, G.hp + 120);
      const buf = getFoodBuffer();
      buf.bamboo_mash = Number(buf.bamboo_mash || 0) + 5;
      playAudio('refine_ok');
      toast('饮下青竹酒葫芦，气血 +120，并顺赠 5 日酒虫食料');
      addLog('饮下【青竹酒葫芦】，气血 +120，余糟顺赠 5 日酒虫食料缓冲。', 'good');
    } else if (id === 'wild_herb') {
      addItem(id, -1);
      G.hp = Math.min(G.maxHp, G.hp + 90);
      playAudio('refine_ok');
      toast('服食阴苔毒灵芝，气血 +90');
    } else if (id === 'bronze_relic') {
      addItem(id, -1);
      G.relicBoostRank = Math.max(G.relicBoostRank, 1);
      G.wall = Math.min(100, G.wall + 35);
      syncHeroMaxHpFromWall({ healDelta: true, announce: true });
      playAudio('breakthrough');
      toast(`吞服青铜舍利蛊！一转窍壁直冲 ${G.wall}%（上限拉满 100%）`);
      addLog(`吞服【青铜舍利蛊】硬砸一转窍壁至 ${G.wall}%，上限拉满 100%！`, 'fate');
    } else if (id === 'iron_relic') {
      addItem(id, -1);
      G.relicBoostRank = Math.max(G.relicBoostRank, 2);
      G.wall = Math.min(100, G.wall + 35);
      syncHeroMaxHpFromWall({ healDelta: true, announce: true });
      playAudio('breakthrough');
      toast(`吞服赤铁舍利蛊！二转窍壁直冲 ${G.wall}%（上限拉满 100%）`);
      addLog(`吞服【赤铁舍利蛊】硬砸二转窍壁至 ${G.wall}%，上限拉满 100%！`, 'fate');
    } else if (id === 'ice_lotus') {
      addItem(id, -1);
      G.wall = Math.min(getWallCap(), G.wall + 14);
      syncHeroMaxHpFromWall({ healDelta: true, announce: true });
      G.hp = G.maxHp;
      playAudio('refine_ok');
      toast('吞服寒玉冰莲！气血全满且窍壁 +14%');
    } else if (id === 'clan_tally') {
      addItem(id, -1);
      G.infamy = Math.max(0, G.infamy - 15); G.merit += 45;
      playAudio('seal');
      toast('上缴家族青铜虎符！恶名 -15，族功 +45');
    } else if (id === 'iron_token') {
      addItem(id, -1);
      G.infamy = Math.max(0, G.infamy - 18);
      playAudio('seal');
      toast('借铁家玄铁令牌暗中周旋，恶名 -18');
      addLog('凭【铁家玄铁令牌】压下风言风语，恶名 -18。', 'good');
    } else if (id === 'lifespan_gu') {
      addItem(id, -1);
      G.bonusHp = (G.bonusHp || 0) + 120;
      syncHeroMaxHpFromWall({ healDelta: false, announce: false });
      G.hp = G.maxHp;
      playAudio('breakthrough');
      toast('吞服百年寿蛊！永久气血上限 +120 且生机全满');
      addLog('吞服五域至宝【百年寿蛊】！气血上限永久 +120！', 'fate');
    } else {
      return;
    }
    renderAll(); renderWorkshopBody(); saveGame(true);
  }

  /* ==================== MAP & FOCUSED INSPECTOR RENDERING (UX C1-C3) ==================== */
  function centerMap() { W.focusOnHero(); }

  function setFolioCollapsed(collapsed) {
    const root = $('game-root');
    const folio = root.querySelector('.right-column');
    const tab = $('btn-toggle-folio');
    root.classList.toggle('is-folio-collapsed', collapsed);
    folio.classList.toggle('is-folio-collapsed', collapsed);
    folio.inert = collapsed;
    tab.textContent = collapsed ? '展卷' : '收卷';
    tab.title = collapsed ? '展开据点卷宗' : '收起据点卷宗';
    tab.setAttribute('aria-expanded', String(!collapsed));
  }


  function moveToNode(nodeId) {
    setFolioCollapsed(false);
    if (!W.teleportTo(nodeId)) return;
    selectWorldNode(nodeId);
    $('world-canvas').focus({ preventScroll: true });
  }

  function selectWorldNode(nodeId) {
    if (selectedNodeId === nodeId && G.loc === nodeId) return;
    selectedNodeId = nodeId;
    G.loc = nodeId;
    delete G.worldPosition;
    syncAudioContext();
    renderMap();
    renderInspector();
  }

  function renderMap() {
    const host = $('map-viewport');
    W.mount(host, {
      canRun: isWorldMapInteractable,
      insets() {
        const r = host.getBoundingClientRect();
        const folio = $('world-folio').getBoundingClientRect();
        const tray = $('fate-tray').getBoundingClientRect();
        return {
          right: folio.width && !$('game-root').classList.contains('is-folio-collapsed') && folio.left > r.left
            ? r.right - folio.left + 24 : 0,
          top: $('quest-banner').getBoundingClientRect().bottom - r.top,
          bottom: tray.height ? r.bottom - tray.top : 26,
        };
      },
      onNearby: selectWorldNode,
      onInteract(nodeId) {
        selectWorldNode(nodeId);
        setFolioCollapsed(false);
        const primary = $('insp-primary').querySelector('button:not(:disabled)');
        const action = $('insp-extra-box').querySelector('button.act-btn:not(:disabled)');
        (primary || action)?.click();
      },
      onForage(pickup, slotIds) {
        const record = G.worldForage?.day === G.day ? G.worldForage
          : (G.worldForage = { day: G.day, takenIds: [] });
        if (record.takenIds.includes(pickup.id)) return false;
        record.slotIds = [...new Set([...(record.slotIds || []), ...slotIds])];
        record.takenIds.push(pickup.id);
        if (pickup.item) addItem(pickup.item);
        else G.stones += pickup.cost;
        playAudio('click');
        addLog(pickup.item ? '野外拾得【' + D.ITEMS[pickup.item].name + '】' : '拾得碎元石 +' + pickup.cost, 'good');
        renderAll();
        saveGame(true);
        return true;
      },
      onEncounter(encounter, kind, groupIds) {
        if (!isWorldMapInteractable()) return;
        if (kind === 'roam') {
          const record = G.worldRoam?.day === G.day ? G.worldRoam
            : (G.worldRoam = { day: G.day, clearedIds: [], rewardedCount: 0 });
          record.groupIds ||= [...new Set([...record.clearedIds, ...groupIds])].slice(0, 3);
        }
        G.worldPosition = W.getPosition();
        toast(kind === 'patrol' ? '被执法卫识破！' : '狭路相逢！');
        launchWorldCombat(encounter.enemy, { id: encounter.id, kind, food: encounter.food, day: G.day });
      },
    });
    const ms = getCurrentMainStep();
    W.sync({ game: G, unlockedSet: getUnlockedNodeSet(), mainTarget: ms?.nodeId, mainStep: G.mainStep || 0, selectedNodeId });
    W.resume();
  }

  function isMainStepHighRisk(ms) {
    if (!ms) return false;
    if (ms.sceneId && S) {
      const sc = S.resolveScene ? S.resolveScene(ms.sceneId, G) : (S.SCENES ? S.SCENES[ms.sceneId] : null);
      if (sc && Array.isArray(sc.choices) && sc.choices.some((c) => c && c.combat && !c.whatIfEnd)) {
        return true;
      }
    }
    if (ms.eventId && D && D.EVENTS && D.EVENTS[ms.eventId]) {
      const ev = D.EVENTS[ms.eventId];
      if (Array.isArray(ev.choices) && ev.choices.some((c) => c && c.combat)) return true;
    }
    return false;
  }

  function renderInspector() {
    const lm = D.LANDMARKS.find((l) => l.id === selectedNodeId) || D.LANDMARKS[0];
    const inspector = $('node-inspector');
    if (inspectedGame !== G || inspector.dataset.node !== lm.id) {
      $('insp-lore-box').open = false;
      $('insp-extra-box').open = false;
      inspector.dataset.node = lm.id;
      inspectedGame = G;
    }
    const unlockedSet = getUnlockedNodeSet();
    const fogLocked = lm.fogKey && !G.unlockedFog[lm.fogKey];
    const storyVeiled = !fogLocked && !unlockedSet.has(lm.id);
    const ms = getCurrentMainStep();
    const hasMainHere = ms && ms.nodeId === lm.id;
    const isUnopened = (fogLocked || storyVeiled) && !hasMainHere;

    if (isUnopened) $('insp-lore-box').open = true;

    $('insp-name').textContent = isUnopened ? '未探之地' : lm.name;
    const tag = $('insp-tag');
    tag.textContent = fogLocked ? '云雾深锁' : isUnopened ? '尚未启封' : lm.tag;
    tag.className = 'tag-badge' + (!isUnopened && (hasMainHere || /魔道|凶险|终局|铁血/.test(lm.tag)) ? ' danger' : '');
    $('insp-thumb').innerHTML = isUnopened
      ? `<img class="insp-silhouette" src="${lm.img}" alt="" /><span class="insp-mystery-q" aria-hidden="true">?</span>`
      : `<img src="${lm.img}" alt="" />`;
    $('insp-desc').textContent = fogLocked
      ? '云雾深锁，地脉隐匿。随左上主线寻踪推进，或可窥见此间秘径。'
      : isUnopened
        ? '山道犹闭，风声未至。随章回流转推进，自会揭晓此地真容。'
        : lm.desc;

    // 1. Primary Main-Quest Action (Sole lacquer primary CTA on screen!)
    const primWrap = $('insp-primary');
    primWrap.innerHTML = '';
    if (hasMainHere) {
      const btn = document.createElement('button');
      btn.className = 'act-btn main-story';
      btn.textContent = ms.ctaText.replace(/\s*→\s*$/, '');
      btn.addEventListener('click', () => launchMainStep(ms));
      primWrap.appendChild(btn);
      if (isMainStepHighRisk(ms) && G.hp < G.maxHp * 0.65) {
        const tip = document.createElement('p');
        tip.className = 'insp-hp-caution';
        tip.textContent = `气血仅余 ${G.hp}/${G.maxHp}，宜先在据点休整再赴险`;
        primWrap.appendChild(tip);
      }
    }

    // 2. Three-Tier Grouped Sandbox Actions (UX C1: urgent / daily / combat)
    const acts = [];
    const resMap = G.resolvedEnemies || {};
    let blockedNotice = null;
    if (!fogLocked && !storyVeiled) {
      if (lm.id === 'guyue') {
        if (G.wanted && G.wanted.clan) {
          const xiongOpen = unlockedSet.has('xiong');
          if (!xiongOpen) {
            acts.push({
              group: 'urgent',
              bribeAction: true,
              label: '暗赂执法堂暗线消去通缉',
              sub: '耗 85 元石 · 暗中销案',
              fn: () => {
                if (G.stones < 85) { toast('元石不足 85 块！'); return; }
                G.stones -= 85; G.wanted.clan = false; G.infamy = Math.max(0, G.infamy - 10);
                playAudio('seal');
                addLog('暗中重金打点古月执法堂暗线，山寨通缉令已悄然撤销。', 'good');
                toast('已撤销【古月执法堂通缉】');
                renderAll(); saveGame(true);
              },
            });
          }
          blockedNotice = {
            text: xiongOpen
              ? '古月执法堂正四处缉拿你，族堂静室已封锁盘查。可转往山外密窟或熊家黑坊温养与销案。'
              : '古月执法堂正四处缉拿你，族堂静室已封锁盘查。可先于下方急务暗赂暗线销案，或转往山外密窟暂避温养。',
            links: [
              !xiongOpen ? { label: '定位销案门路', node: '__bribe__' } : null,
              G.unlockedFog && G.unlockedFog.stele ? { label: '赴花酒密窟', node: 'stele' } : null,
              xiongOpen ? { label: '赴熊家黑坊', node: 'xiong' } : null,
            ].filter(Boolean),
          };
        }
        if ((G.mainStep || 0) >= 10 && G.bloodClues && !G.bloodClues.key) {
          acts.push({ group: 'urgent', label: '青茅暗秘 · 潜入宗祠暗阁', sub: '宗祠秘钥', fn: () => openEvent('clan_blood_key') });
        }
        if ((G.mainStep || 0) >= 11 && !G.flags.did_extort_mochen && !G.flags.extorted_mochen_iron && D.EVENTS.wolf_medicine_extort) {
          acts.push({ group: 'urgent', label: '狼潮暗算 · 敲诈漠脉伤药', sub: '狼潮暗算', fn: () => openEvent('wolf_medicine_extort') });
        }
        if (G.unlocks.aperture && !G.flags.did_market_bully) {
          acts.push({ group: 'urgent', label: '青茅西街 · 当街强抢风波', sub: '市井风波', fn: () => openEvent('market_bully_clash') });
        }
        if (G.flags.did_market_bully && ((G.publicPraise || 0) >= 1 || (G.killed && G.killed.market_bully)) && !G.flags.did_street_gratitude) {
          acts.push({ group: 'urgent', label: '青茅西街 · 药农暗报', sub: (G.wanted && G.wanted.clan) ? '通缉暗助' : '市井回响', fn: () => openEvent('street_gratitude_whisper') });
        }
        if (G.unlocks.aperture && !G.flags.did_midterm_bet) {
          acts.push({ group: 'urgent', label: (G.wanted && G.wanted.clan) ? '西街暗盘 · 缉拿赌局' : '学堂年中考核 · 暗设盘口', sub: (G.wanted && G.wanted.clan) ? '漠脉暗盘' : '学堂风波', fn: () => openEvent('academy_midterm_bet') });
        }
        if ((G.mainStep || 0) >= 5 && !G.flags.did_clan_attitude) {
          const attSub = G.flags.ascended_class_a ? '血颅震慑' : ((G.wanted && G.wanted.clan) ? '暗巷偶遇' : '族人眼色');
          acts.push({ group: 'urgent', label: '古月族街 · 世态冷暖', sub: attSub, fn: () => openEvent('clan_attitude_shift') });
        }
        if ((G.mainStep || 0) >= 5 && !G.flags.did_gu_feeding) {
          acts.push({ group: 'urgent', label: '古月药库 · 精材养蛊', sub: '药库新货', fn: () => openEvent('gu_feeding_harvest') });
        }
        if (G.unlocks.aperture && !(G.wanted && G.wanted.clan)) {
          acts.push({ group: 'daily', label: '族堂静室温养空窍', sub: '+1日 · 推进窍壁并回血', fn: meditateOneDay });
        }
        if (G.unlocks.clanMarket && !G.unlocks.workshopFull) {
          acts.push({ group: 'daily', label: '逛族堂初阶商肆添置奇蛊与食料', sub: '族堂商肆', fn: () => openWorkshop('market') });
        }
        if (G.unlocks.workshopFull) {
          acts.push({ group: 'daily', label: '开启三足蛊鼎合炼奇蛊', sub: '炼蛊工坊', fn: () => openWorkshop('refine') });
        }
        if (G.unlocks.aperture && !(G.wanted && G.wanted.clan) && !G.defeated.clan_genius && !resMap.clan_genius && (!G.killed || !G.killed.clan_genius)) {
          acts.push({ group: 'combat', label: '演武石坪 · 切磋古月漠北', sub: '1转斗法 · 族学演武', combat: true, fn: () => launchWorldCombat('clan_genius') });
        }
      } else if (lm.id === 'stele') {
        if (hasFlowerVault() && !G.flags.did_flower_mural) {
          acts.push({ group: 'urgent', label: '研读花酒残壁手记', sub: '秘窟残壁', fn: () => openEvent('flower_mural_study') });
        }
        if (hasFlowerVault()) {
          const used = (G.steleMedCountByRank && G.steleMedCountByRank[G.rank]) || 0;
          const rem = Math.max(0, 2 - used);
          acts.push({
            group: 'daily',
            label: '借密窟灵泉静修温养',
            sub: rem > 0 ? `+1日 · 窍壁 +20%（本转余 ${rem}/2 次）` : '本转灵泉已竭 · 改常速温养',
            fn: () => {
              const cap = getWallCap();
              if (G.wall >= cap) {
                toast(cap < 100 ? `窍壁已达 ${cap}% 天花板，须借酒虫或舍利蛊破限！` : '窍壁已满 100%，可于工坊冲窍破转！');
                return;
              }
              if (!G.steleMedCountByRank) G.steleMedCountByRank = {};
              const cnt = G.steleMedCountByRank[G.rank] || 0;
              if (cnt < 2) {
                G.steleMedCountByRank[G.rank] = cnt + 1;
                G.wall = Math.min(cap, G.wall + 20);
                syncHeroMaxHpFromWall({ healDelta: true, announce: true });
                addLog(`借花酒密窟灵泉苦修（本转第 ${cnt + 1}/2 次），窍壁大进至 ${G.wall}%！`, 'good');
                advanceDay('密窟苦修');
              } else {
                meditateOneDay();
              }
            },
          });
        }
      } else if (lm.id === 'caravan') {
        if (G.unlocks.workshopFull && !G.flags.did_caravan_recipe) {
          acts.push({ group: 'urgent', label: '商队夜市 · 识破废纸古材', sub: '夜市散摊', fn: () => openEvent('caravan_night_recipe') });
        }
        if (G.unlocks.workshopFull) {
          acts.push({ group: 'daily', label: '商队赌石坊 · 剖石见蛊', sub: (G.flags.caravan_resolved && !G.flags.did_canon_toad_gamble) ? '紫金五石先知局' : `余 ${Math.max(0, 6 - (G.gambleTotal || 0))}/6 次`, fn: openStoneGambling });
          acts.push({ group: 'daily', label: '进入商队行市买卖蛊材', sub: '商队行市', fn: () => openWorkshop('market') });
        }
        if (G.flags.caravan_resolved && !G.defeated.jia_jinsheng && !resMap.jia_jinsheng && (!G.killed || !G.killed.jia_jinsheng)) {
          acts.push({ group: 'combat', label: '暗巷伏杀二转商修 · 贾金生', sub: '2转斗法', combat: true, fn: () => launchWorldCombat('jia_jinsheng') });
        }
      } else if (lm.id === 'xiong') {
        if (G.wanted && G.wanted.clan) {
          acts.push({
            group: 'urgent',
            label: '黑坊买通门路消去古月通缉',
            sub: '耗 85 元石 · 暗中销案',
            fn: () => {
              if (G.stones < 85) { toast('元石不足 85 块！'); return; }
              G.stones -= 85; G.wanted.clan = false; G.infamy = Math.max(0, G.infamy - 10);
              playAudio('seal');
              addLog('借熊家黑坊暗线重金打点古月执法堂，通缉令已暗中撤销。', 'good');
              toast('已撤销【古月执法堂通缉】');
              renderAll(); saveGame(true);
            },
          });
        }
        if (G.wanted && G.wanted.tie) {
          acts.push({
            group: 'urgent',
            label: '黑坊易容伪造死讯抹去铁家通缉',
            sub: '耗 110 元石 · 撤销通缉',
            fn: () => {
              if (G.stones < 110) { toast('元石不足 110 块！'); return; }
              G.stones -= 110; G.wanted.tie = false; G.infamy = Math.max(0, G.infamy - 12);
              playAudio('seal');
              addLog('借黑坊替身假证瞒过铁家线人，【铁家通缉】暂告解除。', 'good');
              toast('已撤销【铁家通缉】');
              renderAll(); saveGame(true);
            },
          });
        }
        if (G.bloodClues && !G.bloodClues.record) {
          acts.push({ group: 'urgent', label: '青茅暗秘 · 暗坊寻古月残卷', sub: '古摊异卷', fn: () => openEvent('xiong_blood_secret') });
        }
        if (!G.flags.did_xiong_wager) {
          acts.push({ group: 'urgent', label: '黑坊斗蛊坛 · 暗庄赌局', sub: '地下斗坛', fn: () => openEvent('xiong_pit_wager') });
        }
        if (G.unlocks.workshopFull && !G.flags.did_xiong_broker) {
          acts.push({ group: 'urgent', label: '熊家黑坊 · 鬼面掮客', sub: '正邪交易', fn: () => openEvent('xiong_broker_deal') });
        }
        if ((G.mainStep || 0) >= 9 && !G.flags.did_corpse_rogue && D.EVENTS.corpse_rogue_hunt) {
          acts.push({ group: 'urgent', label: '黑坊阴窖 · 游僵散人异动', sub: '魔修支线', fn: () => openEvent('corpse_rogue_hunt') });
        }
        acts.push({ group: 'daily', label: '黑坊暗室隐匿温养', sub: '+1日 · 耗 10 石房资 · 通缉可潜修', fn: meditateOneDay });
        acts.push({ group: 'daily', label: '进入黑坊交易禁材与奇蛊', sub: '黑坊行市（1.15×）', fn: () => openWorkshop('market') });
        if (!resMap.demonic_raider && (!G.killed || !G.killed.demonic_raider)) {
          acts.push({ group: 'combat', label: '截杀血笠魔道劫修', sub: '2转斗法', combat: true, fn: () => launchWorldCombat('demonic_raider') });
        }
        if (!resMap.corpse_elder && (!G.killed || !G.killed.corpse_elder)) {
          acts.push({ group: 'combat', label: '闯阴窖死斗 · 阴尸散人', sub: '3转尸毒魔修', combat: true, fn: () => launchWorldCombat('corpse_elder') });
        }
      } else if (lm.id === 'bai') {
        if (((G.mainStep || 0) >= 9 || G.flags.saw_bai_ten_extreme || G.flags.saw_bai_physique) && !G.flags.scouted_bai) {
          acts.push({ group: 'urgent', label: '夜探白家前哨 · 窥探冰魄异象', sub: '暗探白家', fn: () => openEvent('bai_outpost_scout') });
        }
        if (G.unlocks.workshopFull && !G.flags.did_bai_gate_friction) {
          acts.push({ group: 'urgent', label: '白家寨门 · 截矿争锋', sub: '三寨冲突', fn: () => openEvent('bai_gate_friction') });
        }
        const scoutCnt = G.baiScoutCount || 0;
        const cdRem = Math.max(0, 3 - (G.day - (G.lastBaiScoutDay || -99)));
        if (scoutCnt < 3) {
          const rewardSt = [25, 20, 15][scoutCnt] || 15;
          acts.push({
            group: 'daily',
            label: '暗中侦察白家布防',
            sub: cdRem > 0 ? `戒备中（余 ${cdRem} 日）` : `+1日 · 获 ${rewardSt} 石（余 ${3 - scoutCnt}/3 次）`,
            fn: () => {
              if (cdRem > 0) { toast(`白家哨塔戒备森严，需 ${cdRem} 日后方可再探。`); return; }
              G.lastBaiScoutDay = G.day;
              G.baiScoutCount = scoutCnt + 1;
              G.stones += rewardSt;
              const isClanWanted = Boolean(G.wanted && G.wanted.clan);
              if (!isClanWanted) G.merit += Math.max(12, 26 - scoutCnt * 6);
              if (!G.guBag.includes('stealth_scales') && Math.random() < 0.35) {
                const dmg = Math.max(18, Math.round(G.maxHp * 0.14));
                G.hp = Math.max(20, G.hp - dmg);
                addLog(`潜行侦察时遭白家暗哨冰刃擦伤（气血 -${dmg}），仍带回情报换得 +${rewardSt} 元石。`, 'warn');
              } else {
                addLog(isClanWanted
                  ? `暗探白家布防转卖黑坊线人，换得 +${rewardSt} 元石。`
                  : `暗探白家布防上呈族堂，获赏 +${rewardSt} 元石、族功精进。`, 'good');
              }
              advanceDay('潜行侦察');
            },
          });
        }
        if (!G.flags.sparred_bai_early && !G.endingSeen && (G.mainStep || 0) >= 9 && (G.mainStep || 0) < 13) {
          acts.push({ group: 'combat', label: '试探北冥冰魄 · 白凝冰', sub: '3转高危试探 · 逼退夺冰莲', combat: true, fn: () => launchWorldCombat('bai_ningbing') });
        }
      } else if (lm.id === 'wolfden') {
        acts.push({ group: 'combat', label: '猎杀豪电狼群', sub: '2转兽群 · 刷豪电狼眼', combat: true, fn: () => launchWorldCombat('wolf_pack') });
        if (!G.killed || !G.killed.wolf_king) {
          acts.push({ group: 'combat', label: '斩杀【雷冠头狼】', sub: '3转万兽王 · 唯一首杀', combat: true, fn: () => launchWorldCombat('wolf_king') });
        }
      } else if (lm.id === 'tiepost') {
        if ((G.mainStep || 0) >= 11 && !G.flags.did_tiepost_smuggler) {
          acts.push({ group: 'urgent', label: '古道石关 · 雾涧截货', sub: '关口暗流', fn: () => openEvent('tiepost_smuggler_net') });
        }
        acts.push({
          group: 'daily',
          label: '暗赂驿官转移铁家视线',
          sub: '耗 50 元石 · 恶名 -22',
          fn: () => {
            if (G.stones < 50) { toast('元石不足 50 块！'); return; }
            G.stones -= 50; G.infamy = Math.max(0, G.infamy - 22);
            playAudio('coins');
            addLog('重金打点古道驿官，铁家搜查方向被成功误导（恶名 -22）', 'good');
            renderAll(); saveGame(true);
          },
        });
        if (G.flags.tie_gravely_wounded) {
          acts.push({ group: 'combat', label: '强闯铁家封锁关口 · 血战缉凶卫', sub: '3转铁卫守关', combat: true, fn: () => launchWorldCombat('tie_pursuer') });
        } else if (!resMap.tie_ruonan) {
          acts.push({ group: 'combat', label: '迎战铁家神捕 · 铁若男', sub: '3转强敌 · 夺铁家玄铁令', combat: true, fn: () => launchWorldCombat('tie_ruonan') });
        }
      } else if (lm.id === 'bloodspring' && G.endingSeen) {
        const s13 = (S && S.SCENES && S.SCENES.act13_blood_curtain_rebirth) ? 'act13_blood_curtain_rebirth' : 'act8_blood_frost';
        const s14 = (S && S.SCENES && S.SCENES.act14_ice_seal_river) ? 'act14_ice_seal_river' : 'epilogue_qingmao_fall';
        acts.push({ group: 'combat', label: '重温卷一高潮 · 血霜大决战', sub: '再历血泉之变', combat: true, fn: () => openTheater(s13) });
        acts.push({ group: 'daily', label: '重温卷一尾声 · 冰封青茅', sub: '阴阳契成 · 踏向南疆', fn: () => openTheater(s14, () => showEnding(G.flags.vol1_ending || 'demonic')) });
      }
    }

    const extraBox = $('insp-extra-box');
    const wrap = $('insp-actions');
    if (acts.length === 0 && !blockedNotice) {
      extraBox.classList.add('hidden');
      extraBox.open = false;
      wrap.replaceChildren();
    } else {
      extraBox.classList.remove('hidden');
      const urgentCnt = acts.filter((a) => a.group === 'urgent').length;
      $('insp-extra-summary').innerHTML = `自由筹谋<span class="action-count">${acts.length}</span>${urgentCnt > 0 ? `<span class="action-urgent-tag">急务 ${urgentCnt}</span>` : ''}`;
      wrap.replaceChildren();
      if (blockedNotice) {
        const strip = document.createElement('div');
        strip.className = 'insp-blocked-strip';
        strip.innerHTML = `<p>${blockedNotice.text}</p>${blockedNotice.links.length ? `<div class="insp-divert-row">${blockedNotice.links.map((lk) => `<button type="button" class="insp-divert-link" data-divert="${lk.node}">${lk.label} ▸</button>`).join('')}</div>` : ''}`;
        strip.querySelectorAll('[data-divert]').forEach((db) => {
          db.addEventListener('click', () => {
            const dest = db.dataset.divert;
            if (dest === '__bribe__') {
              extraBox.open = true;
              const bribeBtn = wrap.querySelector('[data-bribe-action="1"]');
              if (bribeBtn) {
                bribeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                bribeBtn.focus({ preventScroll: true });
                pulseKeyFeedback(bribeBtn, false);
              }
              return;
            }
            moveToNode(dest, false);

            const nextBox = $('insp-extra-box');
            if (nextBox && !nextBox.classList.contains('hidden')) nextBox.open = true;
            const rc = document.querySelector('.right-column');
            if (rc && typeof rc._syncScrollFade === 'function') requestAnimationFrame(rc._syncScrollFade);
          });
        });
        wrap.append(strip);
      }
      const GROUP_META = [
        { key: 'urgent', title: '急务与暗线', urgent: true },
        { key: 'daily', title: '日常行止', urgent: false },
        { key: 'combat', title: '试剑斗法', urgent: false },
      ];
      const nonEmptyGroups = GROUP_META.filter((gm) => acts.some((a) => (a.group || 'daily') === gm.key)).length;
      const showGroupHeads = nonEmptyGroups >= 2 || acts.length >= 4;
      GROUP_META.forEach((gm) => {
        const list = acts.filter((a) => (a.group || 'daily') === gm.key);
        if (!list.length) return;
        if (showGroupHeads) {
          const head = document.createElement('div');
          head.className = `insp-group-head${gm.urgent ? ' is-urgent' : ''}`;
          head.textContent = gm.title;
          wrap.append(head);
        }
        list.forEach((a) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `act-btn ${a.combat ? 'combat' : ''}`;
          if (a.bribeAction) btn.dataset.bribeAction = '1';
          btn.innerHTML = `<span>${a.label}</span><small>${a.sub}</small>`;
          btn.addEventListener('click', a.fn);
          wrap.append(btn);
        });
      });
    }
    const rightCol = document.querySelector('.right-column');
    if (rightCol) {
      bindScrollFade(rightCol, rightCol);
      if (typeof rightCol._syncScrollFade === 'function') requestAnimationFrame(rightCol._syncScrollFade);
    }
  }

  function renderFateTray() {
    const lockedStrip = $('fate-locked-strip');
    const unlockedWrap = $('fate-unlocked-wrap');
    if (deskNote?.closest('#fate-tray')) closeDeskNote();
    if (!G.unlocks.fates) {
      lockedStrip.classList.remove('hidden');
      unlockedWrap.classList.add('hidden');
      return;
    }
    lockedStrip.classList.add('hidden');
    unlockedWrap.classList.remove('hidden');

    const row = $('fate-sockets-row');
    $('fate-broken-count').textContent = `已破 ${G.brokenFates} / ${D.FATE_DECK.length}`;
    row.innerHTML = G.fates.map((f) => {
      const def = D.FATE_DECK.find((d) => d.id === f.id);
      if (!def) return '';
      const rem = f.dueDay - G.day;
      const cls = f.status === 'broken' ? 'broken' : f.status === 'expired' ? 'expired' : rem <= 2 ? 'urgent' : '';
      const due = f.status === 'broken' ? '已破除' : f.status === 'expired' ? '已逾期' : rem > 0 ? `剩${rem}日` : '今日到期';
      return `<div class="desk-disclosure fate-socket ${cls}">
        <button type="button" class="fate-trigger" aria-expanded="false" aria-controls="note-${def.id}">
          <span class="fate-card-mini framed-card" aria-hidden="true">
            <span class="card-art-slot"><img src="${def.img}" alt="" /></span>
            <img class="card-frame-overlay" src="${D.FRAMES[def.rank]}" alt="" />
            ${f.status === 'broken' ? `<img class="card-shatter-overlay" src="${D.ART}/vfx/vfx_card_shatter_overlay_v01.png" alt="" />` : ''}
          </span>
          <span class="fate-meta"><strong class="fm-t">${def.short}</strong><span class="fm-due">${due}</span></span>
        </button>
        <div class="desk-note fate-note" id="note-${def.id}" hidden>
          <strong>${def.title}</strong><p>${fateGoalText(def)}</p><p class="fate-reward">破牌赏　${fateRewardText(def)}</p>
        </div>
      </div>`;
    }).join('');
  }

  function fateGoalText(def) {
    return def.id === 'fate_scheme' ? '在贾家商队大营完成与贾金生的抉择。' : def.goalText;
  }

  function fateRewardText(def) {
    const reward = def.reward;
    return [reward.stones && `${reward.stones} 元石`, reward.item && D.ITEMS[reward.item] && `${D.ITEMS[reward.item].name} ×1`].filter(Boolean).join(' · ');
  }

  function makeLogEntry(entry, idx = -1, freshCount = 0) {
    const item = document.createElement('div');
    item.className = 'wlog-item';
    if (['good', 'warn', 'fate'].includes(entry.tone)) item.classList.add(entry.tone);
    if (freshCount > 0 && idx >= 0 && idx < freshCount) {
      item.classList.add('is-fresh');
      if (idx === 0) item.classList.add('is-fresh-head');
    }
    const day = document.createElement('span');
    day.className = 'log-day';
    day.textContent = `第${entry.day}日`;
    const message = document.createElement('span');
    message.className = 'log-msg';
    message.textContent = sanitizeDisplayText(entry.msg).replace(/^第\s*\d+\s*日\s*·\s*/, '');
    item.append(day, message);
    return item;
  }

  function renderLogs() {
    $('world-log').replaceChildren(...G.logs.slice(0, 2).map((e) => makeLogEntry(e)));
    $('btn-open-chronicle').disabled = G.logs.length === 0;
    syncChronicleBadge();
    if ($('chronicle-drawer').open) renderChronicle();
  }

  function renderChronicle() {
    const entries = document.createDocumentFragment();
    G.logs.forEach((entry, idx) => entries.append(makeLogEntry(entry, idx, lastChronicleFreshCount)));
    $('chronicle-entries').replaceChildren(entries);
  }

  function renderQuestBanner() {
    const ms = getCurrentMainStep();
    const total = (S && Array.isArray(S.MAIN_STEPS)) ? S.MAIN_STEPS.length : 14;
    if (!ms) {
      $('act-badge').textContent = '卷一已通关';
      $('quest-title').textContent = '青茅山自由游历 · 静候卷二商家城';
      $('act-objective').textContent = '你已主宰卷一青茅山结局！可继续在舆图切磋宿敌、合炼奇蛊、破除剩余宿命牌。';
      $('quest-pips').innerHTML = Array.from({ length: total }, () => '<span class="quest-pip done"></span>').join('');
      $('btn-go-main-quest').classList.add('hidden');
      return;
    }
    $('act-badge').textContent = ms.actLabel.replace(' · ', ' ');
    $('quest-title').textContent = ms.title;
    $('act-objective').textContent = ms.hint;
    $('quest-pips').innerHTML = (S.MAIN_STEPS || []).map((_, idx) => {
      const cls = idx < G.mainStep ? 'done' : idx === G.mainStep ? 'curr' : '';
      return `<span class="quest-pip ${cls}"></span>`;
    }).join('');
    const goBtn = $('btn-go-main-quest');
    goBtn.classList.remove('hidden');
    goBtn.title = ms.ctaText.replace(/\s*→\s*$/, '');
  }

  function renderConceptSlip() {
    const concepts = [
      ['day', '日数', '休整、温养和部分剧情会推进日数。宿命牌启封后，先看牌上的期限再安排下一天。'],
      ['infamy', '恶名', '杀人、勒索会积下恶名，影响遇到的事件。若遭通缉，顶栏会标出追捕你的势力。'],
      ['aperture', '空窍', '点顶栏「空窍工坊」可温养窍壁、调配战槽。放进战槽的蛊才能在斗法中催动。'],
      ['fates', '宿命', '点舆图下方宿命牌可看破命条件。限期内达成条件可领赏，逾期将损失气血和元石。'],
    ];
    const next = concepts.find(([key]) => !META.readConcepts.includes(key) &&
      (key === 'day' || key === 'infamy' || G.unlocks[key]));
    const slip = $('concept-slip');
    slip.hidden = !next;
    if (next && slip.dataset.concept !== next[0]) {
      slip.dataset.concept = next[0];
      $('concept-copy').textContent = `${next[1]} · ${next[2]}`;
    }
  }

  function renderAll() {
    if (!G) return;
    syncHeroMaxHpFromWall({ healDelta: false, announce: false });
    if (TH.open) updateTheaterPurse();
    const rk = getRankDef();
    const cStage = D.resolveWallStage ? D.resolveWallStage(G.wall || 0) : { name: '初阶' };
    const cap = getWallCap();
    const ms = getCurrentMainStep();

    const SHICHEN = ['卯时', '辰时', '巳时', '午时', '申时', '酉时', '戌时'];
    const day = `第${G.day}日`;
    const health = `${Math.round(G.hp)}/${G.maxHp}`;
    const reputation = G.infamy >= 45 ? '通缉魔头' : G.infamy >= 20 ? '魔道暗涌' : '正道潜锋';
    setHudReading('hud-day', day, `${day} · ${SHICHEN[G.day % SHICHEN.length]} · ${ms ? ms.actLabel : '自由游历'}。休整和温养会消耗日数。`);
    setHudReading('hud-hp', health, `气血 ${health} · ${rk.name} · ${D.APTITUDES[G.apt].name}`);
    const upDetail = G.unlocks.aperture && D.calcGuUpkeepDetail ? D.calcGuUpkeepDetail(G) : { finalCost: 0, saved: 0 };
    const upkeep = upDetail.finalCost;
    const hDays = G.hungerDays || (G.guHungry ? 1 : 0);
    const stonesDetail = `元石 ${G.stones} · 家族功勋 ${G.merit}${upkeep > 0 ? ` · 日养蛊 ${upkeep} 石${upDetail.saved > 0 ? `（食料省${upDetail.saved}）` : ''}${G.guHungry ? `（连饿${hDays}日）` : ''}` : ''}`;
    setHudReading('hud-stones', `${G.stones}石${G.guHungry ? '·饥' : ''}`, stonesDetail);
    const wantedList = [];
    if (G.wanted && G.wanted.clan) wantedList.push('古月执法堂通缉');
    if (G.wanted && G.wanted.tie) wantedList.push('铁家神捕通缉');
    const praiseTxt = G.publicPraise > 0 ? ` · 市井民望 +${G.publicPraise}` : '';
    const repLabel = wantedList.length > 0 ? `${G.infamy}·通缉` : String(G.infamy);
    const repDetail = wantedList.length > 0
      ? `遭【${wantedList.join(' / ')}】 · 恶名 ${G.infamy}${praiseTxt}`
      : `恶名 ${G.infamy} · ${reputation}${praiseTxt}`;
    setHudReading('hud-rep', repLabel, repDetail + '。恶名会改变沿途的遭遇。');
    renderConceptSlip();

    // Progressive Topbar & Sidebar Visibility
    $('btn-open-workshop').classList.toggle('hidden', !G.unlocks.aperture);
    $('hud-gu').textContent = `空窍工坊 · ${G.guBag.length}蛊`;
    $('btn-open-workshop').title = `窍壁 ${G.wall}%（${cStage.name}） · ${G.unlocks.workshopFull ? '温养、配蛊、炼蛊、商市与行囊' : (G.unlocks.clanMarket ? '温养、配蛊、族堂商肆与行囊' : '温养、配蛊与行囊')}`;
    $('hud-day-btn').classList.toggle('hidden', !G.unlocks.aperture);
    $('mini-aperture-panel').classList.toggle('hidden', !G.unlocks.aperture);

    $('mini-rank-label').textContent = `${rk.short}${cStage.name}`;
    $('mini-wall-txt').textContent = `${G.wall}% / ${cap}%`;
    $('mini-apt-txt').textContent = D.APTITUDES[G.apt].name.split(' · ')[0];
    const wallFill = $('mini-wall-fill');
    if (wallFill) {
      wallFill.style.width = `${G.wall}%`;
      wallFill.classList.toggle('is-capped', G.wall >= cap && cap < 100);
      wallFill.classList.toggle('is-ready', G.wall >= 100 && G.rank < 4);
    }
    // UX C3: Aperture ceiling notch + status pass-through
    const miniBar = $('mini-bar');
    if (miniBar) {
      miniBar.style.setProperty('--wall-cap', `${cap}%`);
      miniBar.dataset.cap = cap < 100 ? 'capped' : 'open';
    }
    const apStatus = $('mini-ap-status');
    if (apStatus) {
      apStatus.classList.remove('hidden', 'is-warn', 'is-ready');
      apStatus.onclick = null;
      const rows = [];
      if (G.guHungry) {
        rows.push({
          tone: 'warn',
          text: `群蛊饥乏第 ${hDays} 日（战力 ${hDays >= 3 ? '-35%' : (hDays === 2 ? '-24%' : '-12%')}）`,
          cta: '入坊补饲',
          tab: 'aperture',
        });
      }
      if (G.wall >= 100 && G.rank < 4) {
        rows.push({
          tone: 'gold',
          text: G.stones >= rk.breakCost
            ? `窍壁圆满 · 可冲窍破转（${rk.breakCost}石）`
            : `窍壁圆满 · 破转尚需 ${rk.breakCost} 石`,
          cta: '入坊破转',
          tab: 'aperture',
        });
      } else if (canLiquorWallBreak(G)) {
        rows.push({
          tone: 'gold',
          text: `丙等壁垒止步 ${cap}% · 可凭酒虫酿窍破壁至 100%`,
          cta: '入坊破壁',
          tab: 'aperture',
        });
      } else if (G.wall >= cap && cap < 100) {
        const relicId = G.rank === 1 ? 'bronze_relic' : (G.rank === 2 ? 'iron_relic' : '');
        const hasRelic = Boolean(relicId && G.items && (G.items[relicId] || 0) > 0);
        rows.push({
          tone: 'warn',
          text: hasRelic
            ? `窍壁触及 ${cap}% 上限 · 行囊有舍利可用`
            : `窍壁触及 ${cap}% 上限 · 需酒虫或舍利破限`,
          cta: hasRelic ? '赴行囊吞服' : '查空窍',
          tab: hasRelic ? 'bag' : 'aperture',
        });
      }
      const shown = rows.slice(0, 2);
      if (!shown.length) {
        apStatus.replaceChildren();
        apStatus.hidden = true;
      } else {
        apStatus.replaceChildren(...shown.map((r) => {
          const row = document.createElement('div');
          row.className = `mas-row ${r.tone}`;
          const msg = document.createElement('span');
          const dot = document.createElement('span');
          dot.className = 'mas-dot';
          dot.setAttribute('aria-hidden', 'true');
          msg.append(dot, document.createTextNode(r.text));
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mas-link';
          btn.textContent = r.cta;
          btn.addEventListener('click', () => openWorkshop(r.tab));
          row.append(msg, btn);
          return row;
        }));
        apStatus.hidden = false;
      }
    }
    $('wolf-threat-txt').textContent = (G.mainStep || 0) < 10 ? `第 ${G.day} 日` : (G.killed && G.killed.wolf_king ? '头狼已伏诛' : '狼潮压境');

    const guStrip = $('mini-gu-strip');
    if (guStrip) guStrip.classList.toggle('is-hungry', Boolean(G.guHungry));
    let stripHtml = '';
    for (let i = 0; i < 5; i++) {
      const gid = G.equippedGu[i];
      if (gid && D.GU_DB[gid]) {
        stripHtml += `<button type="button" class="mini-gu-cell" title="${D.GU_DB[gid].name}" aria-label="调整${D.GU_DB[gid].name}"><img src="${D.GU_DB[gid].img}" alt="" /></button>`;
      } else {
        const isOpenSlot = i < rk.slots;
        stripHtml += `<div class="mini-gu-cell empty" data-slot-state="${isOpenSlot ? 'open' : 'locked'}" aria-label="${isOpenSlot ? '空战槽' : '未解锁战槽'}"></div>`;
      }
    }
    guStrip.innerHTML = stripHtml;
    guStrip.querySelectorAll('.mini-gu-cell').forEach((el) => el.addEventListener('click', () => openWorkshop('aperture')));

    renderQuestBanner();
    renderMap();
    renderInspector();
    renderFateTray();
    renderLogs();
  }

  /* ==================== TITLE AMBIENT PARTICLES (GOLD DUST & EMBERS) ==================== */
  function stopTitleFx() {
    if (titleFxRaf) { cancelAnimationFrame(titleFxRaf); titleFxRaf = null; }
  }

  function startTitleFx() {
    stopTitleFx();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('title-fx-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const resize = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
    resize();
    const motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * cv.width,
      y: Math.random() * cv.height,
      r: 1.1 + Math.random() * 2.4,
      vy: -(0.18 + Math.random() * 0.42),
      vx: (Math.random() - 0.5) * 0.28,
      a: 0.2 + Math.random() * 0.55,
      ember: Math.random() < 0.3,
      ph: Math.random() * 6.28,
    }));
    const tick = (ts) => {
      if ($('title-screen').classList.contains('hidden')) { stopTitleFx(); return; }
      if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) resize();
      ctx.clearRect(0, 0, cv.width, cv.height);
      const t = ts * 0.001;
      for (const m of motes) {
        m.x += m.vx + Math.sin(t + m.ph) * 0.16;
        m.y += m.vy;
        if (m.y < -10) { m.y = cv.height + 10; m.x = Math.random() * cv.width; }
        if (m.x < -10) m.x = cv.width + 10;
        if (m.x > cv.width + 10) m.x = -10;
        const alpha = m.a * (0.65 + 0.35 * Math.sin(t * 2 + m.ph));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.ember ? `rgba(217, 92, 68, ${alpha})` : `rgba(235, 202, 123, ${alpha})`;
        ctx.fill();
      }
      titleFxRaf = requestAnimationFrame(tick);
    };
    titleFxRaf = requestAnimationFrame(tick);
  }

  /* ==================== 3-SLOT SAVE BOOK MODAL ==================== */
  function setHudReading(id, value, description) {
    const label = $(id);
    label.textContent = value;
    label.closest('summary').title = description;
    $(id + '-detail').textContent = description;
  }

  // A detail sheet entered from the scroll menu returns to the same command.
  const menuTrail = [];
  function openMenuSheet(id, initialFocus) {
    const sheet = $(id);
    if (sheet.classList.contains('open')) return;
    const parent = menuTrail.at(-1);
    const opener = id === 'scroll-menu-modal' ? $('btn-scroll-menu') : document.activeElement;
    if (parent) parent.sheet.classList.remove('open');
    menuTrail.push({ sheet, opener });
    $('title-screen').inert = true;
    $('game-root').inert = true;
    sheet.classList.add('open');
    $('btn-scroll-menu').setAttribute('aria-expanded', String(menuTrail[0].sheet.id === 'scroll-menu-modal'));
    $(initialFocus).focus({ preventScroll: true });
  }

  function closeMenuSheet() {
    const current = menuTrail.pop();
    if (!current) return;
    current.sheet.classList.remove('open');
    const parent = menuTrail.at(-1);
    if (parent) parent.sheet.classList.add('open');
    else {
      $('title-screen').inert = false;
      $('game-root').inert = false;
      $('btn-scroll-menu').setAttribute('aria-expanded', 'false');
    }
    current.opener?.focus({ preventScroll: true });
  }

  function leaveMenuSheets() {
    while (menuTrail.length) closeMenuSheet();
  }

  function openSaveBook() {
    renderSaveBook();
    openMenuSheet('savebook-modal', 'btn-close-savebook');
  }

  function renderSaveBook() {
    const inGame = Boolean(G && !$('game-root').classList.contains('hidden'));
    $('savebook-hint').textContent = inGame
      ? '择手录卷铭刻此刻，或读取旧卷。'
      : '择一卷，续写前尘。';

    const grid = $('save-slots-grid');
    grid.innerHTML = SLOT_DEFS.map((sd) => {
      const data = readSlot(sd);
      if (!data) {
        return `
          <div class="save-slot-card empty ${sd.isAuto ? 'auto-slot' : ''}">
            <div class="save-slot-thumb" aria-hidden="true"></div>
            <div class="save-slot-info">
              <strong>${sd.label}</strong>
              <div class="ss-time">尚未铭刻</div>
            </div>
            <div class="save-slot-acts">
              ${inGame && !sd.isAuto ? `<button type="button" class="ws-action" data-ssave="${sd.id}">铭刻当前进度</button>` : ''}
            </div>
          </div>`;
      }
      const ori = D.ORIGINS.find((o) => o.id === data.originId) || D.ORIGINS[0];
      const rk = D.RANKS[data.rank] || D.RANKS[1];
      const stepObj = S.MAIN_STEPS[Math.min(data.mainStep || 0, S.MAIN_STEPS.length - 1)];
      return `
        <div class="save-slot-card ${sd.isAuto ? 'auto-slot' : ''}">
          <div class="save-slot-thumb"><img src="${ori.img}" alt="" /></div>
          <div class="save-slot-info">
            <strong>${sd.label} · ${data.heroName}（${ori.name}）</strong>
            <div class="ss-meta">第 ${data.day} 日 · ${rk.name} · ${data.endingSeen ? '卷一已通关' : stepObj.actLabel} · 元石 ${data.stones} · 宿命 ${data.brokenFates || 0}/${D.FATE_DECK.length}</div>
            <div class="ss-time">${formatSaveTime(data.savedAt)} · ${data.difficulty === 'hard' ? '魔道修罗' : '正统宿命'}</div>
          </div>
          <div class="save-slot-acts">
            <button type="button" class="ws-action" data-sload="${sd.id}">读取此卷</button>
            ${inGame && !sd.isAuto ? `<button type="button" class="ws-action" data-ssave="${sd.id}">覆写</button>` : ''}
            <button type="button" class="ws-action danger" data-sdel="${sd.id}">抹除</button>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-sload]').forEach((b) => {
      b.addEventListener('click', () => {
        const sd = SLOT_DEFS.find((x) => x.id === b.dataset.sload);
        const data = readSlot(sd);
        if (!data) return;
        G = data;
        leaveMenuSheets();
        enterGameView();
        $('btn-scroll-menu').focus({ preventScroll: true });
        toast(`已读取${sd.label} · 第 ${G.day} 日`);
      });
    });
    grid.querySelectorAll('[data-ssave]').forEach((b) => {
      b.addEventListener('click', () => {
        const sd = SLOT_DEFS.find((x) => x.id === b.dataset.ssave);
        writeSlot(sd, false);
        renderSaveBook();
        grid.querySelector(`[data-ssave="${sd.id}"]`).focus({ preventScroll: true });
      });
    });
    grid.querySelectorAll('[data-sdel]').forEach((b) => {
      b.addEventListener('click', () => {
        const sd = SLOT_DEFS.find((x) => x.id === b.dataset.sdel);
        deleteSlot(sd);
        toast(`已抹除【${sd.label}】`);
        renderSaveBook();
        (grid.querySelector(`[data-ssave="${sd.id}"]`) || $('btn-close-savebook')).focus({ preventScroll: true });
        refreshTitleMeta();
      });
    });
  }

  /* ==================== IN-GAME CODEX & GALLERY MODAL (全量防泄底 · QA-008) ==================== */
  const CODEX_CHARS = [
    { key: 'fangyuan', name: '古月方源', faction: '古月山寨', role: '五百年重生魔头', rank: 6, alwaysOpen: true, img: `${D.ART}/portraits/portrait_fangyuan_v01.png`, desc: '以六转春秋蝉逆流五百年归来，冷峻算计、只问利弊，誓于五域求得永生。' },
    { key: 'fangzheng', name: '古月方正', faction: '古月山寨', maskedTitle: '古月同脉 · 待逢', maskedSub: '古月山寨 · 同辈少年', maskedNote: '青茅春雨初歇，同居古月寨中的血脉近亲，静候开窍大典一线分流。', role: '胞弟 · 甲等天骄', rank: 1, minStep: 1, img: `${D.ART}/portraits/portrait_fang_zheng_v01.png`, desc: '开窍大典测出甲等资质，集家族宠爱于一身，与方源理念截然相悖。' },
    { key: 'guyuebo', name: '古月博', faction: '古月山寨', maskedTitle: '山寨执印 · 待逢', maskedSub: '古月山寨 · 族中尊长', maskedNote: '家主阁青灯常明，统领古月一族数千口生计，正待今岁大典新秀涌现。', role: '古月山寨族长', rank: 4, minStep: 1, img: `${D.ART}/portraits/portrait_guyue_bo_v01.png`, desc: '四转正道族长，城府深沉，在三寨鼎立与狼潮压境中力图保族存续。' },
    { key: 'dongtu', name: '古月冻土', faction: '古月外戚', maskedTitle: '宅门掌事 · 待逢', maskedSub: '古月山寨 · 族内旁支', maskedNote: '深宅账簿算珠轻响，掌管族中旧产与家事往来，待大典之后方见冷暖。', role: '舅父 · 执掌家产', rank: 2, minStep: 3, img: D.PORTRAIT_ASSETS ? D.PORTRAIT_ASSETS.guyueDongtu : `${D.ART}/portraits/portrait_guyue_dongtu_v01.png`, desc: '古月山寨外戚掌事，刻薄寡恩、精于算计，早年侵吞方源父母遗留产业。' },
    { key: 'jiajinsheng', name: '贾金生', faction: '南疆商帮', maskedTitle: '行商贵客 · 待逢', maskedSub: '山外商队 · 随队少主', maskedNote: '山脚商道铃声渐近，随南疆巨商车队入青茅采买奇材，行止尚在山雾之外。', role: '贾家二转商修', rank: 2, minStep: 4, img: `${D.ART}/portraits/portrait_jia_jinsheng_v02.png`, desc: '南疆贾氏商队少主，贪婪倨傲，因强买酒虫引出青茅山命案风云。' },
    { key: 'flower_wine', name: '花酒行者', faction: '青茅旧闻', maskedTitle: '百载遗影 · 尘封', maskedSub: '青茅旧志 · 魔道残闻', maskedNote: '族史秘卷间偶见墨迹涂抹，百年前曾震动青茅一时的山野旧事，仍锁于后山岩雾之中。', role: '五转魔道先辈', rank: 5, minStep: 7, img: `${D.ART}/portraits/portrait_flower_wine_monk_v02.png`, desc: '百年前重创古月四代族长的传奇魔修，临终布下秘碑遗藏【酒虫】与影璧残录。' },
    { key: 'corpse_elder', name: '阴尸散人', faction: '熊家黑坊', maskedTitle: '暗坊怪客 · 待逢', maskedSub: '熊家暗市 · 散修传闻', maskedNote: '黑坊暗灯深处偶传异响，有流亡南疆的散修潜迹其间，非入暗市难窥其影。', role: '熊家暗坊三转魔修', rank: 3, minStep: 9, img: `${D.ART}/portraits/portrait_bone_elder_v01.png`, desc: '盘踞熊家黑坊深处的毒尸魔修，精通爱别离毒烟与游僵横练之术。' },
    { key: 'bainingbing', name: '白凝冰', faction: '白家山寨', maskedTitle: '北麓奇才 · 待逢', maskedSub: '青茅北麓 · 白家新秀', maskedNote: '北麓寒青石瓦之间风雪独盛，听闻白家近年出了一位惊才绝艳的冰道少年，尚未照面。', role: '北冥冰魄 · 十绝体', rank: 3, minStep: 10, img: D.PORTRAIT_ASSETS ? D.PORTRAIT_ASSETS.baiMale : `${D.ART}/portraits/portrait_bai_ningbing_v01.png`, femaleImg: D.PORTRAIT_ASSETS ? D.PORTRAIT_ASSETS.baiFemale : `${D.ART}/portraits_variants/portrait_bai_ningbing_female_v01.png`, desc: '白家寨绝世奇才，身负随时可能自爆冰封山河的十绝体，视生死如儿戏。' },
    { key: 'tieruonan', name: '铁若男', faction: '南疆铁家', maskedTitle: '玄铁行客 · 待逢', maskedSub: '山外名门 · 缉查使者', maskedNote: '古道石关之外似有玄铁车辙南来，此人素以明察追缉闻名南疆，风波未至前犹在千里之外。', role: '铁家神捕之女', rank: 3, minStep: 12, img: `${D.ART}/portraits/portrait_tie_ruonan_v01.png`, desc: '嫉恶如仇、明察秋毫，携铁家查案蛊深入青茅山追缉命案真凶。' },
    { key: 'tiexueleng', name: '铁血冷', faction: '南疆铁家', maskedTitle: '南疆名宿 · 尘封', maskedSub: '山外铁家 · 五转传说', maskedNote: '五域南疆妇孺皆闻其威名，唯以青铜铁面示人，非惊天大案不轻易踏入群山。', role: '南疆第一神捕 · 五转', rank: 5, minStep: 13, img: `${D.ART}/portraits/portrait_tie_xueleng_v01.png`, desc: '南疆闻名丧胆的铁家五转神捕，头戴青铜铁面镇压魔道数十载，于青茅血湖殉道托孤、以镇魔铁索锁住一代老祖。' },
    { key: 'firstgen', name: '古月一代老祖', faction: '青茅初代', maskedTitle: '青茅初代 · 尘封秘闻', maskedSub: '古月祖志 · 百年旧卷', maskedNote: '宗祠族谱首叶泛黄残缺，开山立寨的初代旧事早已湮没于百载烟云，唯待地脉异动方显端倪。', role: '古月开创者 · 五转血鬼飞僵', rank: 5, minStep: 13, img: `${D.ART}/portraits/portrait_first_gen_guyue_v01.png`, desc: '古月山寨创族先祖，五转修为暗藏地底血海之中，布下百年大局以图破境重登巅峰。' },
  ];

  const CODEX_ENDINGS = [
    { id: 'eternal', kind: 'main', title: '逆命先知 · 踏出青茅望五域', hint: '破除诸多天意宿命，于高转之境踏破卷一终局。', img: `${D.ART}/scenes/scene_ending_eternal_life_v01.png` },
    { id: 'demonic', kind: 'main', title: '魔头破茧 · 焚尽青茅远遁商家城', hint: '以魔道之姿无所顾忌地踏出卷一终局。', img: `${D.ART}/scenes/scene_ending_demonic_overlord_v01.png` },
    { id: 'righteous', kind: 'main', title: '权谋远遁 · 借势破局出青茅', hint: '以低恶名与深沉权谋走至卷一终局。', img: `${D.ART}/scenes/scene_ending_righteous_patriarch_v01.png` },
    { id: 'shatter', kind: 'main', title: '空窍崩碎 · 春秋蝉逆流', hint: '斗法败亡时触发的逆流回溯结局。', img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png` },
    { id: 'whatif_kill_fangzheng', kind: 'whatif', title: '偏锋 · 同室操戈伏诛', hint: '年末大比之时，踏出一念之差的歧路。', img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png` },
    { id: 'whatif_defy_jiafu', kind: 'whatif', title: '偏锋 · 公堂败露折戟', hint: '商队风波的对质席间，走入一招错棋。', img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png` },
    { id: 'whatif_abandon_bloodskull', kind: 'whatif', title: '偏锋 · 丙等困顿终老', hint: '地底绝境的终局前夕，放手舍弃关键机缘。', img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png` },
    { id: 'whatif_refuse_yinyang', kind: 'whatif', title: '偏锋 · 十绝爆灭冰渊', hint: '青茅将倾的生死之际，拒绝那桩涉险交易。', img: `${D.ART}/scenes/scene_ending_aperture_shatter_v01.png` },
  ];

  function openCodex(tab = 'chars') {
    codexTab = tab;
    document.querySelectorAll('#codex-tabs [data-cx]').forEach((button) => {
      const selected = button.dataset.cx === tab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    renderCodex();
    $('codex-body').scrollTop = 0;
    openMenuSheet('codex-modal', 'btn-close-codex');
  }

  function isCodexCharUnlocked(c) {
    if (c.alwaysOpen) return true;
    if (META.endingsSeen.some((k) => k !== 'shatter')) return true;
    if (!G) return false;
    if (G.endingSeen) return true;
    if (G.metChars && G.metChars[c.key]) return true;
    if (typeof c.minStep === 'number' && (G.mainStep || 0) >= c.minStep) return true;
    return false;
  }

  function renderCodex() {
    const body = $('codex-body');
    const clearedVol1 = Boolean((G && G.endingSeen) || META.endingsSeen.some((k) => k !== 'shatter'));
    const filmBtn = $('btn-codex-renzu-film');
    if (filmBtn) {
      const filmUnlocked = Boolean(META.seenRenzuIntro || clearedVol1 || (G && (G.mainStep || 0) >= 1));
      filmBtn.disabled = !filmUnlocked;
      filmBtn.title = filmUnlocked ? '观人祖传 · 把心交给希望' : '第一章「希望花海」后解锁';
    }
    if (codexTab === 'chars') {
      const unlockedCnt = CODEX_CHARS.filter(isCodexCharUnlocked).length;
      body.innerHTML = `<p class="codex-summary">卷一人物已录 <strong>${unlockedCnt} / ${CODEX_CHARS.length}</strong>（未遇人物暂隐真容）</p>
        <div class="codex-grid" data-kind="chars">${CODEX_CHARS.map((c) => {
          const open = isCodexCharUnlocked(c);
          if (!open) {
            const mTitle = c.maskedTitle || (c.faction ? `${c.faction} · 未逢` : '未遇人物');
            const mRank = c.faction || '未录';
            const mSub = c.maskedSub || '行迹未明';
            const mDesc = c.maskedNote || '青茅山风云渐起，随主线相逢后方揭晓其名讳与来历。';
            return `<div class="codex-card locked is-masked">
              <div class="cx-art"><img src="${c.img}" alt="" /></div>
              <div class="cx-name"><span>${mTitle}</span><span class="cx-rank">${mRank}</span></div>
              <div class="cx-sub">${mSub}</div>
              <div class="cx-desc">${mDesc}</div>
            </div>`;
          }
          const showBaiFemale = c.key === 'bainingbing' && (clearedVol1 || Boolean(G && (G.endingSeen || G.flags.bai_turned_female)));
          const portraitSrc = showBaiFemale && c.femaleImg ? c.femaleImg : c.img;
          const desc = showBaiFemale
            ? `${c.desc} 卷一末章服阴蛊逆转阴阳、方源扣阳蛊作制，化作绝美银发女身与方源踏出青茅。`
            : c.desc;
          return `<div class="codex-card ${c.shrouded ? 'is-shrouded' : ''}">
            <div class="cx-art"><img src="${portraitSrc}" alt="" /></div>
            <div class="cx-name"><span>${c.name}</span><span class="cx-rank">${c.rank}转</span></div>
            <div class="cx-sub">${c.role}</div>
            <div class="cx-desc">${desc}</div>
          </div>`;
        }).join('')}</div>`;
      return;
    }
    if (codexTab === 'gu') {
      const list = Object.values(D.GU_DB);
      const collected = new Set([...META.guSeen, ...(G?.guBag || [])]);
      body.innerHTML = `<p class="codex-summary">奇蛊已录 <strong>${list.filter((gu) => collected.has(gu.id)).length} / ${list.length}</strong>（未得奇蛊封匣不泄底）</p>
        <div class="codex-grid" data-kind="gu">${list.map((gu) => {
          const seen = collected.has(gu.id);
          if (!seen) {
            return `<div class="codex-card locked">
              <div class="cx-art sealed"><img src="${D.ART}/ui/ui_icon_gu_box_v01.png" alt="" /></div>
              <div class="cx-name"><span>封匣奇蛊</span><span class="cx-rank">${gu.rank}转 · 未得</span></div>
              <div class="cx-sub">${gu.daoLabel || '奇道未明'}</div>
              <div class="cx-desc">行历青茅、炼蛊寻缘，纳入空窍后方揭晓其真容与妙用。</div>
            </div>`;
          }
          return `
            <div class="codex-card">
              <div class="cx-art specimen"><img src="${gu.img}" alt="" /></div>
              <div class="cx-name"><span>${gu.name}</span><span class="cx-rank">${gu.rank}转 · 已录</span></div>
              <div class="cx-sub">${gu.dormant ? '六转仙蛊 · 休眠中' : `耗元 ${gu.cost} · ${gu.dmg > 0 ? `威能 ${gu.dmg}` : `护盾 ${gu.shield}`} · 轮转 ${gu.cd}s`}</div>
              <div class="cx-desc">${gu.desc}</div>
            </div>`;
        }).join('')}</div>`;
      return;
    }
    if (codexTab === 'fates') {
      const drawnIds = new Set((G?.fates || []).map((f) => f.id));
      body.innerHTML = `<p class="codex-summary">天意宿命牌 · 随章回启封后显露牌面</p>
        <div class="codex-grid" data-kind="fates">${D.FATE_DECK.map((f) => {
          const open = clearedVol1 || drawnIds.has(f.id);
          if (!open) {
            return `<div class="codex-card locked is-masked">
              <div class="cx-art sealed"><img src="${D.ART}/ui/ui_icon_gu_box_v01.png" alt="" /></div>
              <div class="cx-name"><span>未启宿命牌</span><span class="cx-rank">封卷</span></div>
              <div class="cx-sub">天意未垂</div>
              <div class="cx-desc">随章回推进启封宿命牌后，方显其限期与破命重赏。</div>
            </div>`;
          }
          return `<div class="codex-card">
            <div class="cx-art"><img src="${f.img}" alt="" /></div>
            <div class="cx-name"><span>${f.title}</span><span class="cx-rank">限 ${f.duration} 日</span></div>
            <div class="cx-sub">破命赏 · ${fateRewardText(f)}</div>
            <div class="cx-desc">${fateGoalText(f)}</div>
          </div>`;
        }).join('')}</div>`;
      return;
    }
    if (codexTab === 'endings') {
      const seenAll = new Set([...(META.endingsSeen || []), ...(META.whatIfSeen || []), ...(G?.whatIfSeen || [])]);
      const mainSeen = CODEX_ENDINGS.filter((e) => e.kind === 'main' && seenAll.has(e.id)).length;
      const wiSeen = CODEX_ENDINGS.filter((e) => e.kind === 'whatif' && seenAll.has(e.id)).length;
      body.innerHTML = `<p class="codex-summary">青茅终局 <strong>${mainSeen} / 4</strong> · 偏锋命轨 <strong>${wiSeen} / 4</strong></p>
        <div class="codex-grid" data-kind="endings">${CODEX_ENDINGS.map((e) => {
          const unlocked = seenAll.has(e.id);
          const wiInfo = (e.kind === 'whatif' && S && S.WHAT_IF_ENDINGS && S.WHAT_IF_ENDINGS[e.id]) || null;
          const canonTitle = (wiInfo && wiInfo.title) || e.title;
          const canonImg = (wiInfo && (wiInfo.bg || wiInfo.img)) || e.img;
          return `
            <div class="codex-card ${unlocked ? '' : 'locked is-masked'}">
              <div class="cx-art wide"><img src="${canonImg}" alt="" /></div>
              <div class="cx-name"><span>${unlocked ? canonTitle : (e.kind === 'whatif' ? '未观偏锋命轨' : '未揭卷一终局')}</span><span class="cx-rank">${unlocked ? '已录' : '封卷'}</span></div>
              <div class="cx-desc">${unlocked ? '此卷已收入五域蛊录。' : e.hint}</div>
            </div>`;
        }).join('')}</div>`;
    }
  }

  /* ==================== SETTINGS MODAL ==================== */
  function openSettings() {
    wipeArmed = false;
    $('btn-wipe-all').textContent = '清空数据';
    syncSettingsUI();
    openMenuSheet('settings-modal', 'btn-close-settings');
  }

  function syncSettingsUI() {
    const groups = {
      'set-cb-speed': META.settings.cbSpeed,
      'set-sfx': META.settings.sfx,
      'set-type-tick': META.settings.typeTick || 'on',
    };
    Object.entries(groups).forEach(([id, value]) => {
      document.querySelectorAll(`#${id} button[data-val]`).forEach((button) => {
        const selected = button.dataset.val === String(value);
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    });
    const ambSlider = $('set-amb-vol');
    const ambVal = $('set-amb-vol-val');
    if (ambSlider) {
      const pct = Math.round((Number.isFinite(Number(META.settings.ambVol)) ? Number(META.settings.ambVol) : 0.88) * 100);
      ambSlider.value = String(pct);
      if (ambVal) ambVal.textContent = `${pct}%`;
    }
    const sfxSlider = $('set-sfx-vol');
    const sfxVal = $('set-sfx-vol-val');
    if (sfxSlider) {
      const pct = Math.round((Number.isFinite(Number(META.settings.sfxVol)) ? Number(META.settings.sfxVol) : 0.78) * 100);
      sfxSlider.value = String(pct);
      if (sfxVal) sfxVal.textContent = `${pct}%`;
    }
    ['typeSpeed', 'thFontScale', 'thTextColor', 'thVeilScale', 'thAmbMute', 'transPace'].forEach((key) => {
      const value = String(META.settings[key] ?? '');
      document.querySelectorAll(`[data-pref-group="${key}"] button[data-val]`).forEach((button) => {
        const selected = button.dataset.val === value;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    });
  }

  /* ==================== TITLE SCREEN & ORIGIN HALL ==================== */
  function refreshTitleMeta() {
    const latest = getLatestSave();
    const contBtn = $('btn-continue-game');
    const newBtn = $('btn-new-game');
    if (latest) {
      contBtn.classList.remove('hidden');
      contBtn.classList.add('primary');
      if (newBtn) newBtn.classList.remove('primary');
      const d = latest.data;
      const rk = D.RANKS[d.rank] || D.RANKS[1];
      $('btn-continue-sub').textContent = `第${d.day}日 · ${rk.name.split(' · ')[0]}`;
    } else {
      contBtn.classList.add('hidden');
      contBtn.classList.remove('primary');
      if (newBtn) newBtn.classList.add('primary');
    }
    $('meta-gu-count').textContent = `${META.guSeen.length}/${Object.keys(D.GU_DB).length}`;
    const mainEndCount = META.endingsSeen.filter((id) => CODEX_ENDINGS.some((e) => e.kind === 'main' && e.id === id)).length;
    $('meta-end-count').textContent = `${mainEndCount}/4`;
  }
  const previewCutouts = {
    clan_a: `${D.ART}/portraits_cutout/portrait_fang_zheng_v01.png`,
    extreme_x: `${D.ART}/portraits_cutout/portrait_bai_ningbing_v01.png`,
  };
  let selectedOriginId = D.ORIGINS[0].id;
  let originFolioOpener = null;

  function originDisplayName(origin) {
    return origin.id === 'rogue_b' ? '夺舍野修' : origin.heroName;
  }

  function selectOrigin(id) {
    const origin = D.ORIGINS.find((o) => o.id === id);
    if (!origin) return;
    selectedOriginId = origin.id;
    const locked = !origin.playable;
    $('origin-picker').dataset.locked = String(locked);
    for (const tab of $('origin-grid').children) {
      const chosen = tab.dataset.oid === id;
      tab.setAttribute('aria-checked', String(chosen));
      tab.tabIndex = chosen ? 0 : -1;
    }
    const cutout = origin.cutoutImg || previewCutouts[id];
    $('origin-stage').dataset.mounted = String(Boolean(cutout));
    const portrait = $('origin-portrait');
    portrait.src = cutout || origin.img;
    portrait.alt = originDisplayName(origin);
    $('origin-glance').hidden = locked;
    $('origin-gu-list').innerHTML = locked ? '' : origin.gu.map((gid) => {
      const gu = D.GU_DB[mapLegacyGuId(gid)];
      if (!gu) return '';
      return `<button type="button" class="origin-gu-trigger" data-gu="${gu.id}" aria-haspopup="dialog" aria-controls="origin-folio">${gu.name}${gu.dormant ? '（休眠）' : ''}</button>`;
    }).join('');
    $('diff-toggle').hidden = locked;
    $('diff-toggle').querySelectorAll('button').forEach((button) => { button.disabled = locked; });
    $('btn-confirm-origin').disabled = locked;
    $('origin-start-label').textContent = locked ? '未开放' : '入局';
  }

  function openOriginFolio(trigger) {
    const origin = D.ORIGINS.find((o) => o.id === selectedOriginId);
    const folio = $('origin-folio');
    if (!origin?.playable || folio.open) return;
    const gid = trigger.dataset.gu;
    if (gid && !origin.gu.map(mapLegacyGuId).includes(gid)) return;
    const gu = gid ? D.GU_DB[gid] : null;
    const body = $('origin-folio-body');
    const image = $('origin-folio-image');
    const subtitle = $('origin-folio-subtitle');
    folio.dataset.kind = gu ? 'gu' : 'fate';
    image.hidden = !gu;
    if (gu) {
      const rank = '一二三四五六七八九'[gu.rank - 1] + '转';
      $('origin-folio-title').textContent = gu.name;
      subtitle.textContent = [rank, (gu.statusLabel || '').replace(rank, '')].filter(Boolean).join(' · ');
      image.src = gu.img;
      image.alt = gu.name + '标本';
      const desc = document.createElement('p');
      desc.textContent = gu.desc + (gid === 'moonlight' ? '首战即可催动。' : '');
      body.replaceChildren(desc);
    } else {
      $('origin-folio-title').textContent = '命格';
      subtitle.textContent = `${origin.heroName} · 丙等四成四`;
      image.removeAttribute('src');
      image.alt = '';
      body.innerHTML = `<p class="origin-folio-stats">元石 ${origin.stones} · 炼蛊 +${origin.bonus.refineMaster}% · 仙蛊古方 ${D.IMMORTAL_RECIPES.length}卷</p>
        <dl class="origin-folio-talents">${origin.talents.map((talent) => `<dt>${talent.name}</dt><dd>${talent.desc}</dd>`).join('')}</dl>`;
    }
    originFolioOpener = trigger;
    folio.showModal();
    $('origin-folio-close').focus({ preventScroll: true });
  }

  function initOriginGrid() {
    const grid = $('origin-grid');
    grid.innerHTML = D.ORIGINS.map((o) => `
      <button type="button" class="origin-tab${o.playable ? '' : ' is-locked'}" data-oid="${o.id}" role="radio" aria-checked="false" tabindex="-1">
        <strong>${originDisplayName(o)}</strong>${o.playable ? '' : '<small>未开放</small>'}
      </button>`).join('');
    grid.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-oid]');
      if (tab) selectOrigin(tab.dataset.oid);
    });
    grid.addEventListener('keydown', (event) => {
      const steps = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(event.key in steps) && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const count = D.ORIGINS.length;
      const current = D.ORIGINS.findIndex((o) => o.id === selectedOriginId);
      let next = (current + (steps[event.key] || 0) + count) % count;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = count - 1;
      selectOrigin(D.ORIGINS[next].id);
      grid.children[next].focus();
    });

    $('origin-glance').addEventListener('click', (event) => {
      const trigger = event.target.closest('#origin-apt-trigger, .origin-gu-trigger');
      if (trigger) openOriginFolio(trigger);
    });
    const folio = $('origin-folio');
    $('origin-folio-close').addEventListener('click', () => folio.close());
    folio.addEventListener('click', (event) => {
      if (event.target !== folio) return;
      const rect = folio.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX >= rect.right || event.clientY < rect.top || event.clientY >= rect.bottom) folio.close();
    });
    folio.addEventListener('close', () => {
      if (folio.open) return;
      if (originFolioOpener?.isConnected && !$('origin-picker').classList.contains('hidden')) {
        originFolioOpener.focus({ preventScroll: true });
      }
      originFolioOpener = null;
    });
  }

  function openOriginPicker() {
    $('title-screen').classList.add('in-origin');
    $('title-menu-view').classList.add('hidden');
    $('origin-picker').classList.remove('hidden');
    selectOrigin(D.ORIGINS[0].id);
    $('origin-grid').firstElementChild.focus({ preventScroll: true });
  }

  $('btn-new-game').addEventListener('click', openOriginPicker);
  $('btn-origin-back').addEventListener('click', () => {
    if ($('origin-folio').open) $('origin-folio').close();
    $('title-screen').classList.remove('in-origin');
    $('origin-picker').classList.add('hidden');
    $('title-menu-view').classList.remove('hidden');
    $('btn-new-game').focus({ preventScroll: true });
  });
  $('origin-picker').addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
    if ($('origin-folio').open) $('origin-folio').close();
    else $('btn-origin-back').click();
  });
  $('btn-confirm-origin').addEventListener('click', () => {
    if (D.ORIGINS.some((origin) => origin.id === selectedOriginId && origin.playable)) {
      $('title-screen').classList.remove('in-origin');
      $('origin-picker').classList.add('hidden');
      createNewGame(selectedOriginId);
    }
  });
  $('title-meta-plaque').addEventListener('click', () => openCodex('gu'));
  document.querySelectorAll('#diff-toggle button[data-diff]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedDifficulty = b.dataset.diff;
      document.querySelectorAll('#diff-toggle button[data-diff]').forEach((x) => {
        x.classList.toggle('active', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
    });
  });

  // QA-013: Clean transient UI state every time we load/enter game view
  function enterGameView() {
    stopTitleFx();
    closeDeskNote();
    closeWorkshop();
    $('event-modal').classList.remove('open');
    $('ending-modal').classList.remove('open');
    if ($('chronicle-drawer').open) $('chronicle-drawer').close();
    document.querySelectorAll('.hud-reading[open]').forEach((d) => { d.open = false; });
    wsRefineView = 'mortal';
    wsDetailGu = null;
    inspectedGame = null;
    unreadChronicleCount = 0;
    unreadChronicleWarn = false;
    lastChronicleFreshCount = 0;
    hasUnsavedProgress = false;
    if (G && (!Number.isFinite(G.hp) || G.hp <= 0)) {
      G.hp = Math.max(20, Math.round((G.maxHp || 320) * 0.25));
    }
    if (G && !G.activeEncounter) G.pendingStoryCombatEffect = null;
    selectedNodeId = G.loc || 'guyue';
    $('title-screen').classList.remove('in-origin');
    $('title-screen').classList.add('hidden');
    $('game-root').classList.remove('hidden');
    setFolioCollapsed(false);
    syncAudioContext();
    setAudioMood('map');
    renderAll();
    centerMap();
    if (G.activeEncounter) launchWorldCombat(G.activeEncounter, G.worldEncounter);
    else if (G.battleReceipt) openBattleReceipt();
  }

  function showTitleScreen() {
    W.pause();
    clearTheaterTimeCard();
    clearMapDayTransition();
    clearMapTravelTransition();
    closeDeskNote();
    closeWorkshop();
    $('event-modal').classList.remove('open');
    $('ending-modal').classList.remove('open');
    $('game-root').classList.add('hidden');
    $('title-screen').classList.remove('hidden', 'in-origin');
    $('origin-picker').classList.add('hidden');
    $('title-menu-view').classList.remove('hidden');
    setAudioMood('title');
    refreshTitleMeta();
    startTitleFx();
  }

  $('btn-continue-game').addEventListener('click', () => {
    const latest = getLatestSave();
    if (latest) { G = latest.data; enterGameView(); toast(`续写前尘：第 ${G.day} 日`); }
  });

  const DOJO_KEY = 'gzr_dojo_records_v1';
  const GAUNTLET_KEY = 'gzr_gauntlet_best_v1';
  const GAUNTLET_ROUNDS = [
    {scale: .55, pool: ['gao_wan', 'clan_genius', 'market_bully', 'hunter_wanger']},
    {scale: .70, pool: ['stone_monkey_pack', 'wolf_pack']},
    {scale: .78, pool: ['jia_jinsheng', 'wang_da', 'fang_zheng_exam', 'xiong_jiang', 'jade_monkey_king']},
    {scale: .85, pool: ['tie_ruonan', 'wolf_king', 'wild_chainsaw', 'corpse_elder']},
    {scale: .92, pool: ['first_gen_guyue', 'bai_ningbing']}
  ];
  const GAUNTLET_AWARDS = [0, 20, 55];
  const gauntletTier = round => round >= 5 ? 2 : Number(round >= 3);
  function normalizeGauntletBest(raw) {
    const count = value => Math.max(0, Math.trunc(Number(value) || 0));
    return {
      maxRound: Math.min(5, count(raw?.maxRound)),
      rewardTier: Math.min(2, count(raw?.rewardTier)),
      clears: count(raw?.clears)
    };
  }
  const DOJO_GRADE = { 丙: 0, 乙: 1, 甲: 2 };
  const DOJO_AWARDS = [0, 15, 25];
  const DOJO_RESIDENTS = new Set(['gao_wan', 'wolf_pack', 'jia_jinsheng']);
  const DOJO_BUILDS = {
    lotus: { rank: 2, apt: 'B', ids: ['moon_blade', 'four_liquor', 'jade_skin', 'stealth_scales'] },
    bone: { rank: 2, apt: 'B', ids: ['white_boar', 'black_boar', 'love_parting', 'white_jade'] },
    chain: { rank: 3, apt: 'B', ids: ['shadow_wound', 'love_parting', 'hairy_zombie', 'thunder_wings', 'four_liquor'] },
    eclipse: { rank: 3, apt: 'A', ids: ['blood_moon', 'blood_skull', 'love_parting', 'canopy', 'thunder_wings'] }
  };
  let dojo;
  function dojoRecords() {
    if (dojo.game) return dojo.game.sparRecords || {};
    try { return JSON.parse(localStorage.getItem(DOJO_KEY)) || {}; } catch { return {}; }
  }
  function dojoUnlocked(id) {
    const game = dojo.game;
    return !game || DOJO_RESIDENTS.has(id) || game.encounteredEnemies?.[id] ||
      game.defeated?.[id] || game.killed?.[id] || game.resolvedEnemies?.[id];
  }
  function openDojo(opener, game) {
    if (dojo?.run && dojo.game === game) {
      dojo.opener = opener;
      dojo.mode = 'gauntlet';
    } else dojo = {
      opener, game, rankFilter: 0, enemyId: 'gao_wan', free: false,
      build: game ? 'real' : 'lotus', custom: [], difficulty: game?.difficulty === 'asura' || game?.difficulty === 'hard' ? 'asura' : 'normal',
      result: null, lastFight: null, mode: 'single', run: null, gauntletResult: null
    };
    renderDojo();
    $('dojo-modal').showModal();
    $('dojo-close').focus();
  }
  function dojoBuild() {
    if (dojo.build === 'real') {
      const {equippedGu, rank, wall, apt} = dojo.game;
      return {ids: equippedGu, rank, wall, apt};
    }
    const preset = DOJO_BUILDS[dojo.build] || {rank: 3, apt: 'A', ids: dojo.custom};
    return {...preset, wall: 100};
  }
  function dojoGuIcon(id) {
    const icon = document.createElement('img');
    icon.className = 'dojo-gu-icon';
    icon.src = D.GU_DB[id].img;
    icon.alt = '';
    return icon;
  }
  function grantDojoMastery(game, records, equippedGu) {
    const gauntletCount = game.gauntletMastery?.day === game.day ? game.gauntletMastery.count : 0;
    const earnedToday = Object.values(records).filter(item => item?.lastMasteryDay === game.day).length;
    if (gauntletCount + earnedToday >= 2) return;
    const masteryId = equippedGu.filter(id => D.GU_DB[id] && !D.GU_DB[id].dormant && id !== 'heavenly_lotus' && getGuMasteryPts(id) < 12)
      .sort((first, second) => getGuMasteryPts(first) - getGuMasteryPts(second))[0];
    if (masteryId) addGuMasteryPts(masteryId);
    return masteryId;
  }

  function getGauntletBest() {
    if (dojo.game) return normalizeGauntletBest(dojo.game.gauntletBest);
    try { return normalizeGauntletBest(JSON.parse(localStorage.getItem(GAUNTLET_KEY))); }
    catch { return normalizeGauntletBest(); }
  }

  function renderGauntlet(run, report) {
    const cleared = run?.cleared ?? report?.cleared ?? 0;
    const route = run?.route ?? report?.route;
    $('dojo-route').replaceChildren(...GAUNTLET_ROUNDS.map(({scale}, i) => {
      const node = document.createElement('li'), title = document.createElement('strong'), info = document.createElement('small');
      node.dataset.state = i < cleared ? 'clear' : run && i === cleared ? 'next' : 'waiting';
      if (node.dataset.state === 'next') node.setAttribute('aria-current', 'step');
      title.textContent = '第 ' + (i + 1) + ' 关' + (i < cleared ? ' · 已破' : '');
      info.textContent = (route ? D.ENEMIES[route[i]].name + ' · ' : '') + scale.toFixed(2) + '× 气血';
      node.append(title, info);
      return node;
    }));
    $('dojo-run-note').textContent = run
      ? '续战气血 ' + run.hp + ' / ' + run.maxHp + (run.boons.length ? ' ｜ ' + run.boons.map(id => C.BOONS.find(card => card.id === id).name).join(' · ') : '')
      : '每过一关回复 35% 最大气血。三关刻破阵印，五关刻血战魁首印。';
    $('dojo-boons').replaceChildren(...(run?.offers || []).map(card => {
      const button = document.createElement('button'), name = document.createElement('strong');
      const tag = document.createElement('small'), detail = document.createElement('span');
      button.type = 'button'; button.dataset.boon = card.id;
      name.textContent = card.name; tag.textContent = card.tag; detail.textContent = card.desc;
      button.append(tag, name, detail);
      return button;
    }));
    if (!report) return;
    $('dojo-gauntlet-title').textContent = '连斗终局 · ' + ({victory: '闯关告捷', defeat: '战败', flee: '遁走'}[report.outcome]);
    $('dojo-gauntlet-stats').textContent = '已破 ' + cleared + ' / 5 关 ｜ 累计 ' + report.seconds.toFixed(1) + ' 秒';
    $('dojo-gauntlet-picks').textContent = '本局残招　' + (report.picks.join(' · ') || '无');
    const gains = [];
    if (cleared >= 3) gains.push('破阵印');
    if (cleared === 5) gains.push('血战魁首印');
    if (report.award) gains.push('首通赏 +' + report.award + ' 元石');
    if (report.masteryId) gains.push(D.GU_DB[report.masteryId].name + ' 灵蕴 +1');
    $('dojo-gauntlet-awards').textContent = gains.join(' · ') || '本局无印赏';
  }

  function renderDojo(focusSelector) {
    const gauntlet = dojo.mode === 'gauntlet';
    const run = gauntlet ? dojo.run : null, report = gauntlet ? dojo.gauntletResult : null;
    for (const button of $('dojo-tabs').children) button.setAttribute('aria-pressed', String(button.dataset.mode === dojo.mode));
    $('dojo-roster').hidden = gauntlet;
    $('dojo-route-panel').hidden = !gauntlet;
    $('dojo-boon-panel').hidden = !run?.offers.length;
    $('dojo-build-panel').hidden = Boolean(run);
    $('dojo-difficulty').hidden = $('dojo-difficulty-label').hidden = Boolean(run);
    $('dojo-gauntlet-result').hidden = !report;
    if (gauntlet) renderGauntlet(run, report);
    const records = dojoRecords();
    $('dojo-progress').textContent = '甲印 ' + Object.keys(D.ENEMIES).filter(id => records[id]?.grade === '甲').length + ' / 22';
    if (gauntlet) $('dojo-progress').textContent = '纪录 ' + getGauntletBest().maxRound + ' / 5 关';
    $('dojo-mode').textContent = dojo.game ? (gauntlet ? '主线连斗' : '主线切磋') : '自由试招';
    $('dojo-free-label').hidden = !dojo.game;
    $('dojo-free').checked = dojo.free;
    $('dojo-difficulty').value = dojo.difficulty;
    for (const button of $('dojo-filters').children) button.setAttribute('aria-pressed', String(Number(button.dataset.rank) === dojo.rankFilter));
    for (const button of $('dojo-builds').children) {
      button.hidden = button.dataset.build === 'real' && !dojo.game;
      button.setAttribute('aria-pressed', String(button.dataset.build === dojo.build));
    }
    const roster = $('dojo-enemies');
    const scroll = roster.scrollTop;
    const enemies = Object.values(D.ENEMIES).filter(e => !dojo.rankFilter || Math.min(3, e.rank) === dojo.rankFilter);
    const available = enemies.filter(e => dojo.free || dojoUnlocked(e.id));
    if (!available.some(e => e.id === dojo.enemyId)) dojo.enemyId = available[0]?.id;
    roster.replaceChildren(...enemies.map(enemy => {
      const record = records[enemy.id], terrain = C.describeTerrain(enemy.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.enemy = enemy.id;
      button.disabled = !dojo.free && !dojoUnlocked(enemy.id);
      button.setAttribute('aria-pressed', String(enemy.id === dojo.enemyId));
      const img = document.createElement('img');
      img.src = enemy.img; img.alt = ''; img.loading = 'lazy';
      const name = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = enemy.id === 'bai_ningbing_mid' ? '白凝冰 · 独臂' : enemy.id === 'bai_ningbing' ? '白凝冰 · 终战' : enemy.name;
      const detail = document.createElement('small');
      const rankTag = D.RANKS[enemy.rank]?.name.split(' · ')[0] || (enemy.rank === 5 ? '五转' : enemy.rank + '转');
      detail.textContent = [rankTag, terrain?.hint, button.disabled ? '未遭遇' : ''].filter(Boolean).join(' · ');
      name.append(title, detail);
      const score = document.createElement('span');
      score.className = 'dojo-record';
      if (record?.grade) {
        const seal = document.createElement('b');
        seal.className = 'battle-grade'; seal.dataset.grade = seal.textContent = record.grade;
        score.append(seal);
        if (Number.isFinite(record.bestSec)) score.append(record.bestSec + ' 秒');
      }
      button.append(img, name, score);
      return button;
    }));
    roster.scrollTop = scroll;
    const {ids, rank, wall, apt} = dojoBuild();
    $('dojo-build-note').textContent = D.RANKS[rank].name + ' · ' + D.resolveWallStage(wall).name + ' · ' +
      (apt === 'A' ? '甲等 · ' : '') + (dojo.build === 'custom' ? '已选 ' + ids.length + ' / 5' : '出战 ' + ids.length + ' 蛊');
    const guGrid = $('dojo-gu');
    guGrid.classList.toggle('is-custom', dojo.build === 'custom');
    guGrid.replaceChildren(...(dojo.build === 'custom' ? Object.keys(D.GU_DB) : ids).filter(id => D.GU_DB[id]).map(id => {
      const cell = document.createElement(dojo.build === 'custom' ? 'button' : 'span');
      const label = document.createElement('small');
      label.textContent = D.GU_DB[id].name;
      if (cell.tagName === 'BUTTON') {
        cell.type = 'button'; cell.dataset.gu = id;
        cell.setAttribute('aria-pressed', String(ids.includes(id)));
        cell.setAttribute('aria-disabled', String(ids.length === 5 && !ids.includes(id)));
      }
      cell.append(dojoGuIcon(id), label);
      return cell;
    }));
    const recipes = C.describeSynergies(ids);
    $('dojo-synergies').replaceChildren(...(recipes.length ? recipes : [{name: '暂无已激活连携'}]).map(recipe => {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = recipe.name;
      item.append(name);
      if (recipe.hint) item.append('　' + recipe.hint);
      return item;
    }));
    $('dojo-start').textContent = !gauntlet ? '登台试招' : run ? '再赴第 ' + (run.cleared + 1) + ' 关' : report ? '再开一局连斗' : '开启血战连斗';
    $('dojo-start').disabled = gauntlet ? Boolean(run?.offers.length) : !dojo.enemyId;
    $('dojo-result').hidden = gauntlet || !dojo.result;
    if (!gauntlet && dojo.result) {
      const {res, enemyId, award, masteryId} = dojo.result, rc = res.recap;
      const seal = $('dojo-grade');
      seal.dataset.grade = seal.textContent = res.grade;
      $('dojo-result-title').textContent = D.ENEMIES[enemyId].name + ' · ' + ({victory:'胜', defeat:'败', flee:'离场'}[res.outcome]) + ' · ' + res.gradeScore + ' 分';
      $('dojo-result-stats').textContent = res.elapsedSec + ' 秒　最高连击 ' + rc.maxCombo +
        '　破招 ' + rc.breaks + '　极限闪避 ' + rc.dodges + '　连携 ' + rc.reactions + '　机关 ' + rc.terrainTriggers;
      $('dojo-result-tags').textContent = [...res.gradeTags, ...(award ? ['首通赏 +' + award + ' 元石'] : []),
        ...(masteryId ? [D.GU_DB[masteryId].name + ' 灵蕴 +1'] : [])].join(' · ');
    }
    if (focusSelector) $('dojo-modal').querySelector(focusSelector)?.focus({preventScroll:true});
  }
  function settleDojo(fight, res) {
    const {enemyId, eligible, equippedGu} = fight;
    const records = dojoRecords();
    let award = 0, masteryId;
    if (res.outcome !== 'flee') {
      const previous = records[enemyId] || {};
      const record = {...previous};
      if (eligible || !dojo.game) {
        if (!record.grade || DOJO_GRADE[res.grade] > DOJO_GRADE[record.grade]) record.grade = res.grade;
        if (res.outcome === 'victory') record.bestSec = Math.min(record.bestSec ?? Infinity, res.elapsedSec);
      }
      if (eligible && res.outcome === 'victory') {
        const game = dojo.game;
        const oldTier = DOJO_AWARDS[record.rewardTier] === undefined ? 0 : record.rewardTier;
        const newTier = Math.max(oldTier, DOJO_GRADE[res.grade]);
        award = DOJO_AWARDS[newTier] - DOJO_AWARDS[oldTier];
        if (award) game.stones += award;
        record.rewardTier = newTier;
        if (record.lastMasteryDay !== game.day) {
          masteryId = grantDojoMastery(game, records, equippedGu);
          if (masteryId) record.lastMasteryDay = game.day;
        }
      }
      records[enemyId] = record;
      if (dojo.game) {
        dojo.game.sparRecords = records;
        saveGame(true);
        if (award || masteryId) {
          renderAll();
          if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
        }
      } else {
        try { localStorage.setItem(DOJO_KEY, JSON.stringify(records)); } catch {}
      }
    }
    dojo.result = {res, enemyId, award, masteryId};
    setAudioMood(dojo.game ? 'map' : 'title');
    renderDojo();
    $('dojo-modal').showModal();
    $('dojo-retry').focus();
  }
  function makeDojoHero(difficulty) {
    const {ids, rank, wall, apt} = dojoBuild();
    const equippedGu = [...ids];
    return {...(dojo.build === 'real' ? dojo.game : {rank, wall, apt, guBag: equippedGu}), equippedGu, difficulty};
  }

  function recordGauntletRound(run) {
    const {game} = dojo;
    const best = getGauntletBest();
    best.maxRound = Math.max(best.maxRound, run.cleared);
    if (run.cleared === 5) best.clears++;
    if (!game) {
      try { localStorage.setItem(GAUNTLET_KEY, JSON.stringify(best)); } catch {}
      return;
    }
    if (!run.eligible) return;
    const tier = Math.max(best.rewardTier, gauntletTier(run.cleared));
    const award = GAUNTLET_AWARDS[tier] - GAUNTLET_AWARDS[best.rewardTier];
    game.stones += award; run.award += award;
    best.rewardTier = tier;
    game.gauntletBest = best;
    if (run.cleared === 3) {
      run.masteryId = grantDojoMastery(game, dojoRecords(), run.hero.equippedGu);
      if (run.masteryId) {
        const previous = game.gauntletMastery?.day === game.day ? game.gauntletMastery.count : 0;
        game.gauntletMastery = {day: game.day, count: previous + 1};
      }
    }
    saveGame(true);
    if (award || run.masteryId && run.cleared === 3) {
      renderAll();
      if ($('workshop-modal').classList.contains('open')) renderWorkshopBody();
    }
  }

  function settleGauntlet(run, res) {
    run.seconds += res.elapsedSec;
    if (res.outcome === 'victory') {
      run.cleared++;
      recordGauntletRound(run);
    }
    if (res.outcome === 'victory' && run.cleared < GAUNTLET_ROUNDS.length) {
      run.maxHp = res.heroMaxHp;
      run.hp = Math.min(run.maxHp, res.heroHp + Math.round(run.maxHp * .35));
      run.carriedIronBody = run.boons.includes('iron_body');
      const pool = C.BOONS.filter(card => !run.seen.has(card.id));
      run.offers = Array.from({length: 3}, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      for (const card of run.offers) run.seen.add(card.id);
    } else {
      dojo.gauntletResult = {route: run.route, cleared: run.cleared, outcome: res.outcome,
        seconds: run.seconds, award: run.award, masteryId: run.masteryId,
        picks: run.boons.map(id => C.BOONS.find(card => card.id === id).name)};
      run.boons.length = run.offers.length = 0;
      run.seen.clear();
      dojo.run = null;
    }
    setAudioMood(dojo.game ? 'map' : 'title');
    renderDojo();
    $('dojo-modal').showModal();
    ($('dojo-boons').firstElementChild || $('dojo-start')).focus({preventScroll: true});
  }

  function launchGauntlet() {
    const run = dojo.run || {
      hero: makeDojoHero(dojo.difficulty), eligible: Boolean(dojo.game && dojo.build === 'real'),
      route: GAUNTLET_ROUNDS.map(({pool}) => pool[Math.floor(Math.random() * pool.length)]),
      cleared: 0, seconds: 0, award: 0, boons: [], offers: [], seen: new Set()
    };
    if (run.offers.length) return;
    const round = run.cleared;
    if (C.start(run.hero, run.route[round], res => settleGauntlet(run, res), {
      spar: true, hpScale: GAUNTLET_ROUNDS[round].scale, startHp: run.hp, boons: run.boons,
      carriedIronBody: run.carriedIronBody, roundLabel: '血战连斗 · 第 ' + (round + 1) + ' / 5 关'
    })) {
      dojo.run = run;
      dojo.gauntletResult = null;
      $('dojo-modal').close();
      $('cb-field').focus({preventScroll: true});
    }
  }

  function launchDojo(fight = null) {
    if (!fight) {
      const {enemyId, difficulty, build, game, free} = dojo;
      if (!enemyId || !free && !dojoUnlocked(enemyId)) return;
      const hero = makeDojoHero(difficulty);
      fight = {enemyId, equippedGu: hero.equippedGu, hero,
        eligible: Boolean(game && build === 'real' && !free && dojoUnlocked(enemyId))};
    }
    if (C.start(fight.hero, fight.enemyId, res => settleDojo(fight, res), {spar:true})) {
      dojo.lastFight = fight;
      $('dojo-modal').close();
      $('cb-field').focus({preventScroll:true});
    }
  }
  for (const id of ['btn-open-dojo', 'btn-open-dojo-map', 'btn-ws-dojo']) {
    $(id).addEventListener('click', event => openDojo(event.currentTarget, id === 'btn-open-dojo' ? null : G));
  }
  $('dojo-close').addEventListener('click', () => $('dojo-modal').close());
  $('dojo-modal').addEventListener('close', () => {
    if (!C._debug.getActive() && !$('dojo-modal').open) dojo.opener?.focus({preventScroll:true});
  });
  $('dojo-filters').addEventListener('click', event => {
    const button = event.target.closest('[data-rank]');
    if (button) { dojo.rankFilter = Number(button.dataset.rank); renderDojo(); }
  });
  $('dojo-builds').addEventListener('click', event => {
    const button = event.target.closest('[data-build]');
    if (button) { dojo.build = button.dataset.build; renderDojo(); }
  });
  $('dojo-enemies').addEventListener('click', event => {
    const button = event.target.closest('[data-enemy]');
    if (button) { dojo.enemyId = button.dataset.enemy; renderDojo('[data-enemy="' + dojo.enemyId + '"]'); }
  });
  $('dojo-gu').addEventListener('click', event => {
    const button = event.target.closest('[data-gu]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const id = button.dataset.gu;
    dojo.custom = dojo.custom.includes(id) ? dojo.custom.filter(gu => gu !== id) : [...dojo.custom, id];
    renderDojo('[data-gu="' + id + '"]');
  });
  $('dojo-free').addEventListener('change', event => { dojo.free = event.target.checked; renderDojo(); });
  $('dojo-difficulty').addEventListener('change', event => { dojo.difficulty = event.target.value; });
  $('dojo-tabs').addEventListener('click', event => {
    const button = event.target.closest('button[data-mode]');
    if (!button) return;
    dojo.mode = button.dataset.mode;
    renderDojo();
  });
  $('dojo-boons').addEventListener('click', event => {
    const id = event.target.closest('button[data-boon]')?.dataset.boon;
    const run = dojo.run;
    if (!run?.offers.some(card => card.id === id)) return;
    run.boons.push(id);
    run.offers = [];
    renderDojo();
    $('dojo-start').focus({preventScroll: true});
  });
  $('dojo-start').addEventListener('click', () => dojo.mode === 'gauntlet' ? launchGauntlet() : launchDojo());
  $('dojo-retry').addEventListener('click', () => launchDojo(dojo.lastFight));

  $('btn-open-saves').addEventListener('click', openSaveBook);
  $('btn-open-codex').addEventListener('click', () => openCodex('chars'));
  $('btn-open-settings').addEventListener('click', openSettings);

  // Wire In-Game Topbar
  $('btn-scroll-menu').addEventListener('click', () => {
    if (!G || TH.open || document.querySelector('.modal-backdrop.open, dialog[open]')) return;
    openMenuSheet('scroll-menu-modal', 'btn-resume-game');
  });
  $('btn-resume-game').addEventListener('click', closeMenuSheet);
  // QA-013: Only write auto-save on return-to-title if player actually made unsaved progress since loading!
  $('btn-return-title').addEventListener('click', () => {
    if (hasUnsavedProgress) saveGame(true);
    leaveMenuSheets();
    showTitleScreen();
    $('btn-continue-game').focus({ preventScroll: true });
  });
  $('btn-save-now').addEventListener('click', openSaveBook);
  $('btn-ingame-codex').addEventListener('click', () => openCodex('chars'));
  $('btn-ingame-settings').addEventListener('click', openSettings);
  $('hud-day-btn').addEventListener('click', () => advanceDay('主动休整'));
  $('concept-dismiss').addEventListener('click', () => {
    const key = $('concept-slip').dataset.concept;
    if (!META.readConcepts.includes(key)) META.readConcepts.push(key);
    saveMeta();
    renderConceptSlip();
  });
  $('btn-open-workshop').addEventListener('click', () => openWorkshop('aperture'));
  $('btn-quick-aperture').addEventListener('click', () => openWorkshop('aperture'));

  // Wire Modals Close & Tabs
  $('btn-close-savebook').addEventListener('click', closeMenuSheet);
  $('btn-close-codex').addEventListener('click', closeMenuSheet);
  document.querySelectorAll('#codex-tabs [data-cx]').forEach((b) => b.addEventListener('click', () => openCodex(b.dataset.cx)));
  $('btn-close-settings').addEventListener('click', closeMenuSheet);
  document.querySelectorAll('#set-cb-speed button[data-val]').forEach((b) => b.addEventListener('click', () => {
    META.settings.cbSpeed = Number(b.dataset.val); saveMeta(); applySettings(); syncSettingsUI(); toast(`斗法默认倍速已设为 ${META.settings.cbSpeed}×`);
  }));
  document.querySelectorAll('#set-sfx button[data-val]').forEach((b) => b.addEventListener('click', () => {
    META.settings.sfx = b.dataset.val; saveMeta(); applySettings(); syncSettingsUI(); toast(META.settings.sfx === 'on' ? '已开启全域声效' : '已全域静音');
  }));
  document.querySelectorAll('#set-type-tick button[data-val]').forEach((b) => b.addEventListener('click', () => {
    META.settings.typeTick = b.dataset.val; saveMeta(); applySettings(); syncSettingsUI();
    toast(META.settings.typeTick === 'on' ? '已开启宣纸落笔微声' : '已关闭打字机微声');
  }));
  if ($('set-amb-vol')) {
    $('set-amb-vol').addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      META.settings.ambVol = Math.max(0, Math.min(1, pct / 100));
      if ($('set-amb-vol-val')) $('set-amb-vol-val').textContent = `${pct}%`;
      applySettings();
    });
    $('set-amb-vol').addEventListener('change', () => saveMeta());
  }
  if ($('set-sfx-vol')) {
    $('set-sfx-vol').addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      META.settings.sfxVol = Math.max(0, Math.min(1, pct / 100));
      if ($('set-sfx-vol-val')) $('set-sfx-vol-val').textContent = `${pct}%`;
      applySettings();
    });
    $('set-sfx-vol').addEventListener('change', () => { saveMeta(); playAudio('click'); });
  }
  const PREF_LABELS = { typeSpeed: '已更新对白显字速度', thFontScale: '已更新剧场字号', thTextColor: '已更新剧场字色', thVeilScale: '已更新书页墨幕', thAmbMute: '已更新剧场环境声景', transPace: '已更新过场节奏' };
  document.querySelectorAll('[data-pref-group] button[data-val]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const key = b.closest('[data-pref-group]')?.dataset.prefGroup;
    if (!key) return;
    META.settings[key] = b.dataset.val;
    saveMeta();
    applySettings();
    syncSettingsUI();
    if (!TH.open && PREF_LABELS[key]) toast(PREF_LABELS[key]);
  }));
  $('btn-wipe-all').addEventListener('click', () => {
    if (!wipeArmed) {
      wipeArmed = true;
      $('btn-wipe-all').textContent = '再点一次确认清空';
      return;
    }
    SLOT_DEFS.forEach(deleteSlot);
    try { localStorage.removeItem(META_KEY); } catch (_) {}
    META = loadMeta();
    applySettings();
    G = null;
    leaveMenuSheets();
    showTitleScreen();
    $('btn-new-game').focus({ preventScroll: true });
    toast('已抹除全部本地存档与图鉴数据');
  });

  function closeDeskNote() {
    if (!deskNote) return;
    deskNote.querySelector('.desk-note').hidden = true;
    deskNote.querySelector('button').setAttribute('aria-expanded', 'false');
    deskNote = null;
    notePinned = false;
  }

  function showDeskNote(wrap) {
    if (wrap === deskNote) return;
    closeDeskNote();
    deskNote = wrap;
    wrap.querySelector('.desk-note').hidden = false;
    wrap.querySelector('button').setAttribute('aria-expanded', 'true');
  }

  const desktop = $('game-root');
  desktop.addEventListener('pointerover', (e) => {
    const wrap = e.target.closest('.desk-disclosure');
    if (wrap && e.pointerType === 'mouse' && !notePinned) showDeskNote(wrap);
  });
  desktop.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'mouse' && deskNote && !notePinned && deskNote.contains(e.target) &&
        !deskNote.contains(e.relatedTarget) && !deskNote.contains(document.activeElement)) closeDeskNote();
  });
  desktop.addEventListener('focusin', (e) => {
    const wrap = e.target.closest('.desk-disclosure');
    if (wrap && e.target.matches('button:focus-visible')) showDeskNote(wrap);
  });
  desktop.addEventListener('focusout', (e) => {
    if (deskNote?.contains(e.target) && !deskNote.contains(e.relatedTarget)) closeDeskNote();
  });
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.desk-disclosure button');
    if (trigger) {
      const wrap = trigger.closest('.desk-disclosure');
      if (deskNote === wrap && notePinned) closeDeskNote();
      else { showDeskNote(wrap); notePinned = true; }
    } else if (!deskNote?.contains(e.target)) closeDeskNote();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !deskNote || $('dojo-modal').open) return;
    e.preventDefault();
    e.stopPropagation();
    closeDeskNote();
  });
  const chronicle = $('chronicle-drawer');
  $('btn-open-chronicle').addEventListener('click', () => {
    lastChronicleFreshCount = unreadChronicleCount;
    unreadChronicleCount = 0;
    unreadChronicleWarn = false;
    syncChronicleBadge();
    renderChronicle();
    chronicle.showModal();
    $('chronicle-entries').scrollTop = 0;
  });
  $('btn-close-chronicle').addEventListener('click', () => chronicle.close());
  chronicle.addEventListener('keydown', (e) => {
    if ((e.key === 'Escape' || e.key === 'm' || e.key === 'M') && !e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      chronicle.close();
    }
  });
  chronicle.addEventListener('click', (e) => {
    if (e.target === chronicle) {
      const bounds = chronicle.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX >= bounds.right || e.clientY < bounds.top || e.clientY >= bounds.bottom) chronicle.close();
    }
  });

  $('btn-toggle-folio').addEventListener('click', () => {
    setFolioCollapsed(!$('game-root').classList.contains('is-folio-collapsed'));
  });

  // 1-Click Golden Main Quest Navigation CTA!
  $('btn-go-main-quest').addEventListener('click', () => {
    setFolioCollapsed(false);
    const ms = getCurrentMainStep();
    if (!ms) return;
    moveToNode(ms.nodeId);
  });

  // Fullscreen Story Theater Interactions (QA-016 + UX B2/B3 + P1-1)
  const renzuFilm = $('renzu-film');
  const renzuVideo = $('renzu-film-video');
  const filmError = $('renzu-film-error');
  const filmMutedNote = $('renzu-film-muted-note');
  const filmCloseBtn = $('renzu-film-close');
  let renzuFilmOpener = null;
  document.querySelectorAll('[data-renzu-film]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      renzuFilmOpener = button;
      if (TH.open) finishTypewriterNow();
      filmError.hidden = true;
      if (filmCloseBtn) {
        filmCloseBtn.textContent = '收卷';
        filmCloseBtn.classList.remove('is-ended');
      }
      renzuFilm.showModal();
      A?.setEnabled(false);
      const globalMuted = META.settings.sfx === 'off';
      const ambV = Number.isFinite(Number(META.settings.ambVol)) ? Number(META.settings.ambVol) : 0.88;
      const sfxV = Number.isFinite(Number(META.settings.sfxVol)) ? Number(META.settings.sfxVol) : 0.78;
      renzuVideo.muted = globalMuted;
      renzuVideo.volume = Math.min(1, Math.max(ambV, sfxV, 0.65));
      if (filmMutedNote) filmMutedNote.hidden = !globalMuted;
      renzuVideo.src = renzuVideo.dataset.src;
      renzuVideo.focus({ preventScroll: true });
      renzuVideo.play().catch((err) => {
        if (renzuFilm.open && err.name !== 'AbortError' && err.name !== 'NotAllowedError') filmError.hidden = false;
      });
    });
  });
  if (filmCloseBtn) filmCloseBtn.addEventListener('click', () => renzuFilm.close());
  renzuVideo.addEventListener('volumechange', () => {
    if (filmMutedNote && !renzuVideo.muted) filmMutedNote.hidden = true;
  });
  renzuVideo.addEventListener('error', () => { if (renzuFilm.open) filmError.hidden = false; });
  renzuVideo.addEventListener('ended', () => {
    if (!renzuFilm.open) return;
    if (filmCloseBtn) {
      filmCloseBtn.textContent = '观毕收卷';
      filmCloseBtn.classList.add('is-ended');
      filmCloseBtn.focus({ preventScroll: true });
    }
  });
  renzuFilm.addEventListener('click', (e) => {
    if (e.target !== renzuFilm) return;
    const rect = renzuFilm.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX >= rect.right || e.clientY < rect.top || e.clientY >= rect.bottom) renzuFilm.close();
  });
  renzuFilm.addEventListener('close', () => {
    if (renzuFilm.open) return;
    renzuVideo.pause();
    renzuVideo.removeAttribute('src');
    renzuVideo.load();
    if (filmMutedNote) filmMutedNote.hidden = true;
    if (filmCloseBtn) {
      filmCloseBtn.textContent = '收卷';
      filmCloseBtn.classList.remove('is-ended');
    }
    applySettings();
    const opener = renzuFilmOpener;
    renzuFilmOpener = null;
    if (TH.open) restoreTheaterStageFocus();
    else if (opener && opener.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
  });

  function restoreTheaterStageFocus() {
    if (!TH.open) return;
    const choicesEl = $('th-choices');
    const firstChoice = choicesEl && !choicesEl.classList.contains('hidden') && !choicesEl.classList.contains('is-awaiting-type')
      ? choicesEl.querySelector('button:not(:disabled)')
      : null;
    (firstChoice || $('th-stage')).focus({ preventScroll: true });
  }

  function setTheaterMenu(open) {
    $('th-menu-actions').hidden = !open;
    $('th-menu-toggle').setAttribute('aria-expanded', String(open));
  }

  $('th-menu-toggle').addEventListener('click', (e) => {
    e.stopPropagation();
    const open = $('th-menu-actions').hidden;
    setTheaterMenu(open);
    if (open && e.detail === 0) $('th-log-btn').focus();
  });
  $('th-tools').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || $('th-menu-actions').hidden) return;
    requestAnimationFrame(() => {
      if (!$('th-tools').contains(document.activeElement)) setTheaterMenu(false);
    });
  });
  if ($('th-time-curtain')) {
    $('th-time-curtain').addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      skipTheaterTimeCard();
    });
  }
  $('th-stage').addEventListener('click', (e) => {
    if (e.target.closest('button, #th-tools, #th-backlog, #th-prefs')) return;
    if (TH.timeCardActive) {
      e.preventDefault();
      e.stopPropagation();
      skipTheaterTimeCard();
      return;
    }
    if ((TH.phase === 'final_choice' || TH.phase === 'verdict') && TH.typeTimer) {
      finishTypewriterNow();
      return;
    }
    if (TH.phase === 'beat' || TH.phase === 'micro_reply' || TH.phase === 'micro_choice' || TH.phase === 'after_beat') advanceTheater();
  });
  $('th-stage').addEventListener('click', (e) => {
    if ($('th-menu-actions').hidden || e.target.closest('#th-tools, #th-backlog, #th-prefs')) return;
    setTheaterMenu(false);
    restoreTheaterStageFocus();
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  $('theater-modal').addEventListener('cancel', (e) => { e.preventDefault(); });
  $('th-next-btn').addEventListener('click', (e) => { e.stopPropagation(); advanceTheater(); });
  $('th-skip-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    setTheaterMenu(false);
    $('th-stage').focus({ preventScroll: true });
    renderTheaterFinalDecision({ fromSkip: true });
  });
  $('th-log-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    setTheaterMenu(false);
    renderBacklog();
    const drawer = $('th-backlog');
    drawer.classList.remove('hidden');
    drawer.showModal();
    $('th-backlog-close').focus({ preventScroll: true });
    const list = $('th-backlog-list');
    list.scrollTop = list.scrollHeight;
  });
  $('th-backlog-close').addEventListener('click', () => $('th-backlog').close());
  // QA-016: Never return focus to #th-menu-toggle when closing backlog/prefs!
  $('th-backlog').addEventListener('close', () => {
    $('th-backlog').classList.add('hidden');
    restoreTheaterStageFocus();
  });
  $('th-backlog').addEventListener('click', (e) => {
    if (e.target !== $('th-backlog')) return;
    const rect = e.target.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX >= rect.right || e.clientY < rect.top || e.clientY >= rect.bottom) e.target.close();
  });
  if ($('th-prefs-btn') && $('th-prefs')) {
    $('th-prefs-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      setTheaterMenu(false);
      syncSettingsUI();
      const drawer = $('th-prefs');
      drawer.classList.remove('hidden');
      drawer.showModal();
      $('th-prefs-close').focus({ preventScroll: true });
    });
    $('th-prefs-close').addEventListener('click', () => $('th-prefs').close());
    $('th-prefs').addEventListener('close', () => {
      $('th-prefs').classList.add('hidden');
      restoreTheaterStageFocus();
    });
    $('th-prefs').addEventListener('click', (e) => {
      if (e.target !== $('th-prefs')) return;
      const rect = e.target.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX >= rect.right || e.clientY < rect.top || e.clientY >= rect.bottom) e.target.close();
    });
  }

  // Theater Keyboard Shortcuts (1-4 choices, L backlog, Esc close menu/drawers, Space/Enter advance)
  window.addEventListener('keydown', (e) => {
    if (!TH.open || renzuFilm.open || e.defaultPrevented) return;
    const backlogOpen = $('th-backlog').open;
    const prefsOpen = Boolean($('th-prefs') && $('th-prefs').open);
    if (e.key === 'Escape') {
      e.preventDefault();
      if (backlogOpen) { $('th-backlog').close(); return; }
      if (prefsOpen) { $('th-prefs').close(); return; }
      const menu = $('th-menu-actions');
      if (!menu.hidden) {
        setTheaterMenu(false);
        restoreTheaterStageFocus();
      }
      return;
    }
    if (backlogOpen || prefsOpen) {
      if ((e.key === 'l' || e.key === 'L') && backlogOpen && !e.repeat) {
        e.preventDefault();
        $('th-backlog').close();
      }
      return;
    }
    const menu = $('th-menu-actions');
    if ((e.key === 'l' || e.key === 'L') && !e.repeat && TH.phase !== 'ritual') {
      e.preventDefault();
      $('th-log-btn').click();
      return;
    }
    if (!menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const commands = [...menu.querySelectorAll('button')].filter((b) => b.getClientRects().length);
      if (e.key === 'ArrowUp') commands.reverse();
      const next = (commands.indexOf(document.activeElement) + 1) % commands.length;
      commands[next]?.focus();
      return;
    }
    if (/^[1-4]$/.test(e.key) && !e.repeat && (TH.phase === 'micro_choice' || TH.phase === 'final_choice') && !$('th-choices').classList.contains('hidden') && !$('th-choices').classList.contains('is-awaiting-type')) {
      const idx = Number(e.key) - 1;
      const btns = [...$('th-choices').querySelectorAll('button.choice-btn')];
      const target = btns[idx];
      if (target) {
        e.preventDefault();
        if (target.disabled) {
          pulseKeyFeedback(target, true);
          playAudio('alert');
        } else {
          pulseKeyFeedback(target, false);
          target.click();
        }
      }
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (TH.timeCardActive) {
        e.preventDefault();
        if (!e.repeat) skipTheaterTimeCard();
        return;
      }
      if (TH.phase === 'ritual') return;
      if (e.repeat) { e.preventDefault(); return; }
      if (!menu.hidden || e.target.closest?.('button, summary, a[href], input, select, textarea')) return;
      e.preventDefault();
      advanceTheater();
    }
  });

  $('btn-close-workshop').addEventListener('click', closeWorkshop);
  document.querySelectorAll('#workshop-modal [data-ws]').forEach((b) => b.addEventListener('click', () => openWorkshop(b.dataset.ws)));
  $('workshop-modal').addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const buttons = [...$('workshop-modal').querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter((el) => el.getClientRects().length);
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
  });
  $('btn-end-keep').addEventListener('click', () => { resetEndRestartArm(false); $('ending-modal').classList.remove('open'); });
  if ($('btn-end-rollback')) {
    $('btn-end-rollback').addEventListener('click', () => rollbackCheckpoint({ autoCombat: true }));
  }
  if ($('btn-end-workshop')) {
    $('btn-end-workshop').addEventListener('click', () => rollbackCheckpoint({ autoCombat: false, openTab: 'aperture' }));
  }
  if ($('btn-end-market')) {
    $('btn-end-market').addEventListener('click', () => rollbackCheckpoint({ autoCombat: false, openTab: 'market' }));
  }
  document.addEventListener('click', (e) => {
    const reading = document.querySelector('.hud-reading[open]');
    if (reading && !reading.contains(e.target)) reading.open = false;
    if (e.target === menuTrail.at(-1)?.sheet) closeMenuSheet();
  });

  // Event Modal & World Map Global Keyboard Shortcuts (UX B1 + B2)
  function isWorldMapInteractable() {
    if (!G || TH.open || G.activeEncounter || document.hidden) return false;
    if ($('game-root').classList.contains('hidden')) return false;
    if (menuTrail.length > 0) return false;
    if (document.querySelector('.modal-backdrop.open, dialog[open]')) return false;
    return true;
  }
  window.addEventListener('keydown', (e) => {
    if ($('dojo-modal').open || $('combat-modal').classList.contains('open') || e.defaultPrevented || TH.open || document.querySelector('dialog[open]')) return;
    const current = menuTrail.at(-1);
    if (current && e.key === 'Tab') {
      const controls = [...current.sheet.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled)')].filter((el) => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (e.shiftKey && (document.activeElement === first || !current.sheet.contains(document.activeElement))) {
        e.preventDefault(); last?.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !current.sheet.contains(document.activeElement))) {
        e.preventDefault(); first?.focus();
      }
      return;
    }

    // Event Dossier Keyboard Shortcuts (1-4 choice, Enter/Space confirm close)
    const evModal = $('event-modal');
    if (evModal && evModal.classList.contains('open')) {
      if (/^[1-4]$/.test(e.key) && !e.repeat) {
        const btns = [...$('ev-choices').querySelectorAll('button.choice-btn')];
        const target = btns[Number(e.key) - 1];
        if (target) {
          e.preventDefault();
          if (target.disabled) { pulseKeyFeedback(target, true); playAudio('alert'); }
          else { pulseKeyFeedback(target, false); target.click(); }
        }
        return;
      }
      const evClose = $('ev-close-btn');
      if ((e.key === 'Enter' || e.code === 'Space' || e.key === 'Escape') && !e.repeat && evClose && !evClose.classList.contains('hidden')) {
        if (e.target.closest?.('button.choice-btn')) return;
        e.preventDefault();
        pulseKeyFeedback(evClose, false);
        evClose.click();
        return;
      }
      return;
    }

    if ((e.key === 'g' || e.key === 'G') && !e.repeat && !current && G && !$('game-root').classList.contains('hidden')) {
      const wsModal = $('workshop-modal');
      if (wsModal && wsModal.classList.contains('open')) {
        e.preventDefault();
        closeWorkshop();
        return;
      }
    }

    if (e.key === 'Escape' && !e.repeat) {
      if (current) { e.preventDefault(); closeMenuSheet(); return; }
      if (!G || $('game-root').classList.contains('hidden')) return;
      const overlay = document.querySelector('.modal-backdrop.open');
      if (overlay) {
        if (overlay.id === 'workshop-modal') { e.preventDefault(); closeWorkshop(); }
        return;
      }
      e.preventDefault();
      const reading = document.querySelector('.hud-reading[open]');
      if (reading) {
        reading.open = false;
        reading.querySelector('summary').focus({ preventScroll: true });
      } else {
        $('btn-scroll-menu').click();
      }
      return;
    }

    // World Map Full Keyboard Controls (WASD/Arrows walk, +/- zoom, 0/Home center, G workshop, M chronicle)
    if (!isWorldMapInteractable()) return;
    if (e.target.closest?.('input, select, textarea')) return;

    if (W.keydown(e)) return;
    if ((e.key === '+' || e.key === '=') && !e.repeat) {
      e.preventDefault(); zoomAtCenter(1.16); pulseKeyFeedback($('zoom-in')); return;
    }
    if ((e.key === '-' || e.key === '_') && !e.repeat) {
      e.preventDefault(); zoomAtCenter(0.86); pulseKeyFeedback($('zoom-out')); return;
    }
    if ((e.key === '0' || e.key === 'Home') && !e.repeat) {
      e.preventDefault(); centerMap(); pulseKeyFeedback($('zoom-reset')); return;
    }
    if ((e.key === 'g' || e.key === 'G') && !e.repeat) {
      e.preventDefault();
      if (G.unlocks.aperture) { pulseKeyFeedback($('btn-open-workshop')); openWorkshop('aperture'); }
      else toast('尚未开启空窍工坊，请先推进主线。');
      return;
    }
    if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
      e.preventDefault();
      if (G.logs.length > 0) { pulseKeyFeedback($('btn-open-chronicle')); $('btn-open-chronicle').click(); }
      return;
    }
  });

  $('btn-end-cicada').addEventListener('click', () => {
    const btn = $('btn-end-cicada');
    if (btn.classList.contains('is-secondary') && !btn.classList.contains('is-armed')) {
      btn.classList.add('is-armed');
      btn.textContent = '确认放弃本局 · 重启';
      playAudio('click');
      toast('再次点击将抹除当前自动档并重开；建议先点右侧回溯战前');
      if (endRestartArmTimer) clearTimeout(endRestartArmTimer);
      endRestartArmTimer = setTimeout(() => resetEndRestartArm(true), 3500);
      return;
    }
    resetEndRestartArm(false);
    playAudio('cicada');
    $('ending-modal').classList.remove('open');
    deleteSlot(SLOT_DEFS[0]);
    showTitleScreen();
    openOriginPicker();
  });

  function zoomAtCenter(factor) { if (isWorldMapInteractable()) W.zoomBy(factor); }
  $('world-canvas').addEventListener('wheel', e => {
    if (!isWorldMapInteractable()) return;
    e.preventDefault();
    zoomAtCenter(e.deltaY < 0 ? 1.1 : .91);
  }, { passive: false });
  $('zoom-in').addEventListener('click', () => zoomAtCenter(1.16));
  $('zoom-out').addEventListener('click', () => zoomAtCenter(0.86));
  $('zoom-reset').addEventListener('click', centerMap);
  $('map-compass-reset').addEventListener('click', centerMap);

  initOriginGrid();
  showTitleScreen();
})();
