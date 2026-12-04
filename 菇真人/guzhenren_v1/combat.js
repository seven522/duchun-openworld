window.GzrCombat = (() => {
  'use strict';

  const D = window.GzrData;
  const STATUS_META = {
    bleed: { name: '流血', img: `${D.ART}/icons/icon_status_bleed_v01.png` },
    poison: { name: '蛊毒', img: `${D.ART}/icons/icon_status_poison_v01.png` },
    freeze: { name: '冰封', img: `${D.ART}/icons/icon_status_freeze_v01.png` },
    curse: { name: '反噬', img: `${D.ART}/icons/icon_status_curse_v01.png` },
  };
  const VFX_PATHS = {
    moon: `${D.ART}/vfx/vfx_moonblade_slash_v01.png`,
    blood: `${D.ART}/vfx/vfx_blood_burst_v01.png`,
    ice: `${D.ART}/vfx/vfx_ice_frost_shatter_v01.png`,
    thunder: `${D.ART}/vfx/vfx_thunder_arc_v01.png`,
    gold: `${D.ART}/vfx/vfx_refine_success_gold_v01.png`,
    crack: `${D.ART}/vfx/vfx_refine_backlash_crack_v01.png`,
    soul: `${D.ART}/vfx/vfx_soul_mist_v01.png`,
    jade: `${D.ART}/vfx/vfx_shield_jade_barrier_v01.png`,
    pillar: `${D.ART}/vfx/vfx_tribulation_pillar_v01.png`,
  };
  const vfxImgs = {};
  if (typeof Image !== 'undefined') {
    Object.entries(VFX_PATHS).forEach(([k, src]) => { const im = new Image(); im.src = src; vfxImgs[k] = im; });
  }

  /* 2A 前世残招雏形通用杀招表 */
  const KILLER_MOVES_BY_RANK = {
    1: {
      name: '寒月三连刃', shortName: '三连月',
      img: `${D.ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
      desc: '以全窍青铜真元连催三道寒青月刃，凭五百年实战准头撕碎同阶敌盾！',
      hits: 3, mult: 48, vfx: 'moon', dao: 'moon', shieldGain: 45,
    },
    2: {
      name: '残招 · 雷月指剑', shortName: '雷月剑',
      img: `${D.ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
      desc: '借雷月凡蛊摹仿前世剑道残意，五道疾电月芒穿透护体真元！',
      hits: 5, mult: 42, vfx: 'moon', dao: 'moon', shieldGain: 60,
    },
    3: {
      name: '残招 · 兽影撼岳拳', shortName: '兽影拳',
      img: `${D.ART}/killer_moves/km_myriad_self_v01.png`,
      desc: '激荡气血兽影重重轰落，暗合前世力道大宗师残意雏形，碎盾破甲！',
      hits: 4, mult: 70, vfx: 'crack', dao: 'strength', shieldGain: 95,
    },
    4: {
      name: '残招 · 逆势护元印', shortName: '逆元印',
      img: `${D.ART}/killer_moves/km_reverse_flow_seal_v01.png`,
      desc: '借前世逆转借力法门以凡蛊强行推演，周身凝出墨玉护元涡流反震来敌！',
      hits: 4, mult: 90, vfx: 'pillar', dao: 'defense', shieldGain: 180,
    },
  };

  /* 差异化敌人 AI 默认原型（若 data.js 中 enemyDef 已显式指定同名字段，一律以 data.js 为准） */
  const DEFAULT_ENEMY_AI = {
    gao_wan: {
      archetype: 'brawler_tutorial', meleeAll: true, phaseThreshold: 0,
      surgeBadge: '凡武死斗',
    },
    hunter_wanger: {
      archetype: 'brawler', meleeAll: true, phaseThreshold: 0,
    },
    market_bully: {
      archetype: 'brawler', phaseThreshold: 0,
    },
    clan_genius: {
      archetype: 'duelist_combo', phaseThreshold: 0, comboChance: 0.34,
    },
    jia_jinsheng: {
      archetype: 'warden_counter', phaseThreshold: 0.55,
      surgeBadge: '重金护身',
      surgeLine: '贾金生面色铁青，催动商玉护罩死守空窍、蓄势反扑！',
      surgeEffect: 'shield_counter',
    },
    stone_monkey_pack: {
      archetype: 'pack_frenzy', meleeAll: true, phaseThreshold: 0, multiHits: 2,
    },
    wang_da: {
      archetype: 'ambusher_stealth', phaseThreshold: 0.52,
      surgeBadge: '毒影藏形',
      surgeLine: '王大身形骤淡没入毒瘴，森寒杀机锁死咽喉！',
      surgeEffect: 'stealth_ambush',
    },
    fang_zheng_exam: {
      archetype: 'warden_counter', phaseThreshold: 0.55,
      surgeBadge: '甲等玉皮',
      surgeLine: '“我站起来了，哥哥！这一次我一定要堂堂正正击败你！”',
      surgeEffect: 'jade_counter',
    },
    guyue_manshi: {
      archetype: 'brawler', meleeAll: true, phaseThreshold: 0.45,
      surgeBadge: '蛮劲横冲',
      surgeLine: '古月蛮石怒目圆睁，双拳筋骨炸响横撞而来！',
      surgeEffect: 'brawler_rush',
    },
    jade_monkey_king: {
      archetype: 'ambusher_stealth', meleeAll: true, phaseThreshold: 0.58,
      surgeBadge: '隐石藏影',
      surgeLine: '玉眼石猴王催动隐石气息，巨躯骤然隐入石柱阴影！',
      surgeEffect: 'stealth_ambush',
    },
    xiong_jiang: {
      archetype: 'ambusher_stealth', phaseThreshold: 0.50,
      surgeBadge: '影殇死契',
      surgeLine: '熊姜冷笑沉入黑雾，暗道影链悄然绕向空窍！',
      surgeEffect: 'stealth_ambush',
    },
    wolf_pack: {
      archetype: 'pack_frenzy', meleeAll: true, phaseThreshold: 0, multiHits: 2,
    },
    demonic_raider: {
      archetype: 'ambusher_stealth', phaseThreshold: 0,
    },
    corpse_elder: {
      archetype: 'plague_leech', phaseThreshold: 0.55, drainEss: 10,
      surgeBadge: '阴尸噬元',
      surgeLine: '阴尸散人拍开黑漆尸罐，滚滚毒煞直抽空窍真元！',
      surgeEffect: 'plague_drain',
    },
    wild_chainsaw: {
      archetype: 'berserk_shredder', meleeAll: true, phaseThreshold: 0.60, multiHits: 2,
      surgeBadge: '银齿狂旋',
      surgeLine: '野生锯齿金蜈双排银齿骤然提速，裂石尖啸直扑而来！',
      surgeEffect: 'overdrive_spin',
    },
    wolf_king: {
      archetype: 'pack_frenzy', meleeAll: true, phaseThreshold: 0.55, multiHits: 2,
      surgeBadge: '雷冠狂啸',
      surgeLine: '雷冠头狼额前电冠炸裂紫芒，狂雷群扑势如破竹！',
      surgeEffect: 'frenzy_howl',
    },
    tie_ruonan: {
      archetype: 'enforcer_seal', phaseThreshold: 0.48, sealDur: 2.8,
      surgeBadge: '玄铁缉凶',
      surgeLine: '铁若男碎面厉喝，玄铁拘链横空封锁空窍蛊槽！',
      surgeEffect: 'seal_pressure',
    },
    clan_enforcer: {
      archetype: 'enforcer_seal', phaseThreshold: 0, sealDur: 2.2,
    },
    tie_pursuer: {
      archetype: 'enforcer_seal', phaseThreshold: 0, sealDur: 2.4,
    },
    bai_ningbing_mid: {
      archetype: 'frost_ten_extreme', phaseThreshold: 0.55,
      surgeBadge: '独臂霜意',
      surgeLine: '白凝冰独臂提剑轻笑，寒霜自足下蔓成冰原！',
      surgeEffect: 'frost_surge',
    },
    first_gen_guyue: {
      archetype: 'blood_sovereign', phaseThreshold: 0.62, secondThreshold: 0.34, leechRatio: 0.16,
      surgeBadge: '五转血煞',
      surgeLine: '古月一代老祖血眸暴睁，五转血煞挣得镇魔铁索铮然作响！',
      surgeEffect: 'blood_feast',
    },
    bai_ningbing: {
      archetype: 'frost_ten_extreme', phaseThreshold: 0.58,
      surgeBadge: '北冥冰魄',
      surgeLine: '白凝冰眸泛幽蓝，北冥冰魄寒意骤泄，十丈霜潮压台！',
      surgeEffect: 'frost_surge',
    },
  };

  const INTERRUPT_CD = 8.5;
  const SHIELD_CD = 7.0;
  const STUN_DUR = 2.4;
  const REACT_ICD = 3.2;

  let audioCtx = null;
  let sfxEnabled = true;
  let defaultSpeedPref = 1;

  function setPrefs(p = {}) {
    if (typeof p.sfx === 'boolean') {
      sfxEnabled = p.sfx;
      if (window.GzrAudio && window.GzrAudio.setEnabled) window.GzrAudio.setEnabled(p.sfx);
    }
    if (p.defaultSpeed === 1 || p.defaultSpeed === 2) defaultSpeedPref = p.defaultSpeed;
  }

  function playSfx(kind, opts) {
    if (!sfxEnabled) return;
    if (window.GzrAudio && window.GzrAudio.play) {
      window.GzrAudio.play(kind, opts);
      return;
    }
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.connect(g); g.connect(audioCtx.destination);
      if (kind === 'cast') { osc.type = 'triangle'; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(720, now + 0.12); g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14); osc.start(now); osc.stop(now + 0.15); }
      else if (kind === 'hit') { osc.type = 'triangle'; osc.frequency.setValueAtTime(160, now); osc.frequency.exponentialRampToValueAtTime(48, now + 0.15); g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16); osc.start(now); osc.stop(now + 0.17); }
      else if (kind === 'shield') { osc.type = 'sine'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(780, now + 0.2); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22); osc.start(now); osc.stop(now + 0.23); }
      else if (kind === 'break') { osc.type = 'triangle'; osc.frequency.setValueAtTime(840, now); osc.frequency.exponentialRampToValueAtTime(210, now + 0.26); g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28); osc.start(now); osc.stop(now + 0.29); }
      else if (kind === 'km') { osc.type = 'triangle'; osc.frequency.setValueAtTime(110, now); osc.frequency.exponentialRampToValueAtTime(55, now + 0.5); g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.54); osc.start(now); osc.stop(now + 0.55); }
    } catch (_) {}
  }

  let active = null;
  let rafId = null;
  let lastTs = 0;
  let speedMult = 1;
  let autoCast = true;
  let paused = false;
  let hitStop = 0;
  let cutInTimer = 0;
  let cutInOnDone = null;
  let projectiles = [], impacts = [], particles = [], floats = [];
  let shockwaves = [], slashes = [], bolts = [], pillars = [];
  const floatTrack = {
    hero: { lastMs: 0, slot: 0 },
    enemy: { lastMs: 0, slot: 0 },
  };
  let wired = false;

  const $ = (id) => document.getElementById(id);

  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) { return false; }
  }

  function scheduleSim(delaySec, fn) {
    if (!active) return;
    if (delaySec <= 0) {
      fn();
      return;
    }
    active.timers.push({ delay: delaySec, fn });
  }

  function stepTimers(dt) {
    if (!active || !active.timers.length) return;
    for (let i = active.timers.length - 1; i >= 0; i--) {
      const tm = active.timers[i];
      tm.delay -= dt;
      if (tm.delay <= 0) {
        active.timers.splice(i, 1);
        if (active && !active.over) tm.fn();
      }
    }
  }

  function addShield(u, amt) {
    if (!u || amt <= 0) return 0;
    const cap = Math.round(u.maxHp * 0.45);
    const prev = u.shield || 0;
    u.shield = Math.min(cap, prev + Math.round(amt));
    return Math.max(0, Math.round(u.shield - prev));
  }

  function addKmGauge(h, amt) {
    if (!h || amt <= 0) return;
    const prev = h.kmGauge;
    h.kmGauge = Math.min(100, h.kmGauge + amt);
    if (prev < 100 && h.kmGauge >= 100) {
      playSfx('unsheathe');
    }
  }

  function resizeCanvas() {
    const stage = $('cb-stage'), cv = $('cb-vfx-canvas');
    if (!stage || !cv) return;
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = cv.getContext('2d');
    if (ctx && ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const CUTOUT_PORTRAIT_FILES = new Set([
    'portrait_fangyuan_v01.png',
    'portrait_fangyuan_blood_battle_v01.png',
    'portrait_fangyuan_disguise_v01.png',
    'portrait_fangyuan_sovereign_v01.png',
    'portrait_bai_ningbing_v01.png',
    'portrait_bai_ningbing_frost_fury_v01.png',
    'portrait_bai_ningbing_female_v01.png',
    'portrait_tie_ruonan_v01.png',
    'portrait_tie_ruonan_unmasked_v01.png',
    'portrait_tie_xueleng_v01.png',
    'portrait_npc_southern_clan_genius_v01.png',
    'portrait_jia_jinsheng_v01.png',
    'portrait_bone_elder_v01.png',
    'portrait_npc_clan_elder_v01.png',
    'portrait_first_gen_guyue_v01.png',
    'portrait_guyue_bo_v01.png',
    'portrait_fang_zheng_v01.png',
    'portrait_fang_zheng_hardened_v01.png',
    'portrait_flower_wine_monk_v01.png',
    'portrait_npc_merchant_v01.png',
    'portrait_guyue_dongtu_v01.png',
    'portrait_jia_fu_v01.png',
    'portrait_gao_wan_v01.png',
    'portrait_shen_cui_v01.png',
    'portrait_guyue_mochen_v01.png',
    'portrait_guyue_qingshu_v01.png',
    'portrait_sky_crane_v01.png',
    'portrait_guyue_manshi_v01.png',
    'portrait_wang_da_v01.png',
    'portrait_npc_rogue_gu_master_v01.png',
    'portrait_npc_demonic_blood_cultist_v01.png',
    'portrait_npc_northern_wolf_rider_v01.png',
    'portrait_npc_western_caravan_guard_v01.png',
  ]);

  const BATTLE_UNIT_BY_ENEMY = new Map([
    ['wolf_pack', 'unit_wolf_king_full_v01.png'],
    ['wolf_king', 'unit_wolf_king_full_v01.png'],
    ['demonic_raider', 'unit_demonic_raider_full_v01.png'],
    ['stone_monkey_pack', 'unit_jade_monkey_king_full_v01.png'],
    ['jade_monkey_king', 'unit_jade_monkey_king_full_v01.png'],
    ['wild_chainsaw', 'unit_chainsaw_centipede_full_v01.png'],
  ]);

  const COMBAT_ART_MODES = ['is-cutout', 'is-unit-rgba', 'is-opaque-fallback'];

  function resolveCombatArt(rawSrc, enemyId = '') {
    const unitFile = BATTLE_UNIT_BY_ENEMY.get(enemyId);
    if (unitFile) {
      return { src: `${D.ART}/battle_units/${unitFile}`, mode: 'is-unit-rgba' };
    }

    const src = String(rawSrc || '');
    const file = src.split(/[?#]/, 1)[0].split(/[\\/]/).pop();
    if (CUTOUT_PORTRAIT_FILES.has(file)) {
      return { src: `${D.ART}/portraits_cutout/${file}`, mode: 'is-cutout' };
    }

    return { src, mode: 'is-opaque-fallback' };
  }

  function applyFighterArt(side, rawSrc, enemyId = '', resetClasses = false) {
    const img = $(`cb-${side}-img`);
    const wrap = $(`cb-${side}-wrap`);
    const art = resolveCombatArt(rawSrc, enemyId);

    if (wrap) {
      if (resetClasses) {
        wrap.className = `avatar-wrap ${art.mode}`;
        wrap.style.opacity = '';
      } else {
        wrap.classList.remove(...COMBAT_ART_MODES);
        wrap.classList.add(art.mode);
      }

      if (art.mode === 'is-opaque-fallback') {
        wrap.style.removeProperty('--cb-silhouette');
      } else {
        wrap.style.setProperty('--cb-silhouette', `url(${JSON.stringify(art.src)})`);
      }
    }

    if (!img) return;
    img.onerror = null;

    if (!art.src) {
      img.removeAttribute('src');
      return;
    }

    if (art.mode !== 'is-opaque-fallback' && rawSrc && rawSrc !== art.src) {
      img.onerror = () => {
        img.onerror = null;
        if (wrap) {
          wrap.classList.remove(...COMBAT_ART_MODES);
          wrap.classList.add('is-opaque-fallback');
          wrap.style.removeProperty('--cb-silhouette');
        }
        img.src = rawSrc;
      };
    }

    img.src = art.src;
  }

  function avatarCenter(side) {
    const st = $('cb-stage');
    const wr = $(side === 'hero' ? 'cb-hero-wrap' : 'cb-enemy-wrap');
    if (!st || !wr) return { x: side === 'hero' ? 220 : 680, y: 240 };
    const sr = st.getBoundingClientRect();
    const r = wr.getBoundingClientRect();
    return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height * 0.44 };
  }

  /* ==================== WAAPI 角色动作动力学（打破静态纸片平移） ==================== */
  function animateFighter(side, kind, opts = {}) {
    const wrap = $(side === 'hero' ? 'cb-hero-wrap' : 'cb-enemy-wrap');
    if (!wrap || typeof wrap.animate !== 'function' || prefersReducedMotion()) return;
    const dir = side === 'hero' ? 1 : -1;
    const heavy = Boolean(opts.heavy);
    try {
      if (kind === 'melee_dash') {
        const reach = heavy ? 168 : 132;
        wrap.animate([
          { transform: 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)', offset: 0 },
          { transform: `translate3d(${-dir * 20}px, 5px, 0) scale(0.96, 1.04) rotate(${-dir * 2.4}deg)`, offset: 0.16 },
          { transform: `translate3d(${dir * reach}px, -6px, 0) scale(1.09, 0.95) rotate(${dir * 4.8}deg)`, offset: 0.48 },
          { transform: `translate3d(${dir * (reach - 10)}px, -2px, 0) scale(1.05, 0.98) rotate(${dir * 2.8}deg)`, offset: 0.66 },
          { transform: 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)', offset: 1 },
        ], { duration: heavy ? 420 : 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      } else if (kind === 'cast_strike') {
        wrap.animate([
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', offset: 0 },
          { transform: `translate3d(${-dir * 8}px, 2px, 0) scale(0.98) rotate(${-dir * 1.2}deg)`, offset: 0.18 },
          { transform: `translate3d(${dir * 30}px, -4px, 0) scale(1.05) rotate(${dir * 2.4}deg)`, offset: 0.45 },
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', offset: 1 },
        ], { duration: 250, easing: 'cubic-bezier(0.25, 0.9, 0.35, 1)' });
      } else if (kind === 'cast_channel') {
        wrap.animate([
          { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', offset: 0 },
          { transform: 'translate3d(0, -10px, 0) scale(1.045)', filter: 'brightness(1.24)', offset: 0.4 },
          { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', offset: 1 },
        ], { duration: 310, easing: 'ease-out' });
      } else if (kind === 'hit_recoil') {
        const push = heavy ? 34 : 20;
        const tilt = heavy ? 5.2 : 3.2;
        wrap.animate([
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', filter: 'brightness(1)', offset: 0 },
          { transform: `translate3d(${-dir * push}px, -4px, 0) scale(0.95, 1.05) rotate(${-dir * tilt}deg)`, filter: 'brightness(2.15) contrast(1.18)', offset: 0.22 },
          { transform: `translate3d(${-dir * Math.round(push * 0.55)}px, 2px, 0) scale(1.02, 0.98) rotate(${-dir * (tilt * 0.45)}deg)`, filter: 'brightness(1.28)', offset: 0.52 },
          { transform: `translate3d(${dir * 5}px, 0, 0) scale(1) rotate(${dir * 0.8}deg)`, filter: 'brightness(1)', offset: 0.78 },
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', filter: 'brightness(1)', offset: 1 },
        ], { duration: heavy ? 360 : 275, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' });
      } else if (kind === 'surge_burst') {
        wrap.animate([
          { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', offset: 0 },
          { transform: 'translate3d(0, 6px, 0) scale(0.94, 1.05)', filter: 'brightness(0.75) contrast(1.25)', offset: 0.24 },
          { transform: 'translate3d(0, -12px, 0) scale(1.11)', filter: 'brightness(1.95) contrast(1.15)', offset: 0.55 },
          { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', offset: 1 },
        ], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      } else if (kind === 'evade_step') {
        wrap.animate([
          { transform: 'translate3d(0, 0, 0)', opacity: 0.5, offset: 0 },
          { transform: `translate3d(${-dir * 34}px, -8px, 0) skewX(${dir * 6}deg)`, opacity: 0.24, offset: 0.45 },
          { transform: 'translate3d(0, 0, 0)', opacity: 0.45, offset: 1 },
        ], { duration: 280, easing: 'ease-out' });
      }
    } catch (_) {}
  }

  function setMiniLog(msg) {
    if (active) active.lastLog = msg;
    const el = $('cb-mini-log');
    if (el) el.textContent = paused ? '斗法已暂停 · 按空格或点击继续恢复' : msg;
  }

  function showCallout(side, guImg, pathImg, txt) {
    const box = $(`cb-${side}-callout`);
    if (!box) return;
    const gEl = $(`cb-${side}-call-gu`);
    const pEl = $(`cb-${side}-call-path`);
    const tEl = $(`cb-${side}-call-txt`);
    if (gEl && guImg) gEl.src = guImg;
    if (pEl && pathImg) pEl.src = pathImg;
    if (tEl) tEl.textContent = txt;
    box.classList.add('show');
    if (active) active.calloutTimers[side] = 0.9;
  }

  function showReaction(name, sub) {
    const el = $('cb-reaction');
    if (!el) return;
    const nEl = $('cb-react-name');
    const sEl = $('cb-react-sub');
    if (nEl) nEl.textContent = name;
    if (sEl) sEl.textContent = sub;
    el.classList.add('show');
    if (active) active.reactionTimer = 1.4;
  }

  function shake(big) {
    const st = $('cb-stage');
    if (!st) return;
    st.classList.remove('shake-sm', 'shake-lg');
    void st.offsetWidth;
    st.classList.add(big ? 'shake-lg' : 'shake-sm');
  }

  function spawnFloat(side, text, color = '#f7ebd2', big = false) {
    const c = avatarCenter(side);
    const key = side === 'enemy' ? 'enemy' : 'hero';
    const tr = floatTrack[key];
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let slot = 0;
    if (now - tr.lastMs <= 450) {
      slot = (tr.slot + 1) % 4;
    }
    tr.slot = slot;
    tr.lastMs = now;
    const sideShift = key === 'hero' ? -34 : 34;
    const xStagger = (slot > 0 ? (slot % 2 === 0 ? -10 : 10) : 0) + (Math.random() - 0.5) * 14;
    const yPos = Math.max(76, c.y - 84 - slot * 24);
    floats.push({ x: c.x + sideShift + xStagger, y: yPos, vy: big ? -46 : -32, text, color, big, life: 1.1, maxLife: 1.1 });
  }

  /* ==================== 按道途分化的笔触 VFX 映射与生成器 ==================== */
  function resolveAttackStyle(meta = {}) {
    if (meta.style) return meta.style;
    if (meta.melee) return 'melee';
    const dao = String(meta.dao || '').toLowerCase();
    const vfx = String(meta.vfx || '').toLowerCase();
    if (vfx === 'pillar') return 'pillar';
    if (dao === 'strength' || vfx === 'crack') return 'melee';
    if (dao === 'moon' || dao === 'sword' || dao === 'metal' || vfx === 'moon') return 'crescent';
    if (dao === 'blood' || vfx === 'blood') return 'blood';
    if (dao === 'ice' || vfx === 'ice') return 'ice';
    if (dao === 'thunder' || vfx === 'thunder') return 'thunder';
    if (dao === 'poison' || dao === 'dark' || dao === 'soul' || dao === 'zombie' || vfx === 'soul') return 'miasma';
    if (dao === 'rule' || vfx === 'gold') return 'crescent';
    return 'crescent';
  }

  function buildLightningPoints(p0, p2, segs = 8, jitter = 28) {
    const pts = [{ x: p0.x, y: p0.y }];
    const dx = p2.x - p0.x, dy = p2.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const env = Math.sin(f * Math.PI);
      const off = (Math.random() - 0.5) * 2 * jitter * env;
      pts.push({ x: p0.x + dx * f + nx * off, y: p0.y + dy * f + ny * off });
    }
    pts.push({ x: p2.x, y: p2.y });
    return pts;
  }

  function spawnShockwave(x, y, color, maxR = 88, opts = {}) {
    shockwaves.push({
      x, y, color,
      inkColor: opts.inkColor || 'rgba(20,16,14,0.78)',
      r0: opts.r0 || 12,
      maxR,
      width: opts.width || 5,
      flatY: opts.flatY || 1.0,
      life: opts.dur || 0.34,
      maxLife: opts.dur || 0.34,
      ringCount: opts.ringCount || 2,
    });
  }

  function spawnSlash(x, y, color, opts = {}) {
    slashes.push({
      x, y, color,
      kind: opts.kind || 'crescent', // 'crescent' | 'cross' | 'blood' | 'frost_star'
      ang: typeof opts.ang === 'number' ? opts.ang : ((Math.random() - 0.5) * 0.65 - 0.45),
      size: opts.size || 68,
      life: opts.dur || 0.30,
      maxLife: opts.dur || 0.30,
    });
  }

  function spawnImpact(side, key, color, count = 16, scale = 1, meta = {}) {
    const c = avatarCenter(side);
    const style = meta.style || resolveAttackStyle({ vfx: key, dao: meta.dao, melee: meta.melee });
    const dir = side === 'enemy' ? 1 : -1;
    impacts.push({ x: c.x, y: c.y, key, life: 0.38, maxLife: 0.38, scale: scale * 0.92, rot: (Math.random() - 0.5) * 0.25 });

    if (key === 'jade' || key === 'gold') {
      spawnShockwave(c.x, c.y, color, 74 * scale, { width: 3.5, dur: 0.38, ringCount: 2 });
      for (let i = 0; i < Math.max(8, count); i++) {
        const ang = (Math.PI * 2 * i) / Math.max(8, count) + (Math.random() - 0.5) * 0.25;
        const spd = 34 + Math.random() * 88;
        particles.push({
          x: c.x + Math.cos(ang) * 16, y: c.y + Math.sin(ang) * 16,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 36,
          r: 3 + Math.random() * 3.5, color, shape: 'diamond',
          rot: ang, vrot: (Math.random() - 0.5) * 5,
          life: 0.34 + Math.random() * 0.26, maxLife: 0.60, gravity: -30,
        });
      }
      return;
    }

    if (style === 'melee') {
      spawnShockwave(c.x, c.y, color, 96 * scale, { width: 6.5, dur: 0.34, ringCount: 2 });
      for (let i = 0; i < count; i++) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.55 + (dir > 0 ? 0 : Math.PI);
        const spd = 110 + Math.random() * 210;
        particles.push({
          x: c.x, y: c.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 12,
          r: 12 + Math.random() * 14, color: i % 3 === 0 ? '#f4e0b2' : color,
          shape: 'streak', life: 0.20 + Math.random() * 0.16, maxLife: 0.36, gravity: 40,
        });
      }
    } else if (style === 'crescent') {
      spawnSlash(c.x, c.y, color, { kind: scale > 1.05 ? 'cross' : 'crescent', size: 78 * scale, dur: 0.28 });
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2, spd = 75 + Math.random() * 175;
        particles.push({
          x: c.x, y: c.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          r: 3.5 + Math.random() * 4, color: i % 3 === 0 ? '#f6ffff' : color,
          shape: i % 2 === 0 ? 'diamond' : 'streak', rot: ang, vrot: (Math.random() - 0.5) * 6,
          life: 0.22 + Math.random() * 0.22, maxLife: 0.44, gravity: 15,
        });
      }
    } else if (style === 'blood') {
      spawnSlash(c.x, c.y, color, { kind: 'blood', size: 84 * scale, dur: 0.34 });
      for (let i = 0; i < count + 4; i++) {
        const spread = (Math.random() - 0.5) * 1.65;
        const ang = (dir > 0 ? 0 : Math.PI) + spread;
        const spd = 80 + Math.random() * 210;
        particles.push({
          x: c.x + (Math.random() - 0.5) * 18, y: c.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 35,
          r: 5 + Math.random() * 6, color: i % 4 === 0 ? '#3b0908' : color,
          shape: 'droplet', life: 0.30 + Math.random() * 0.28, maxLife: 0.58, gravity: 240,
        });
      }
    } else if (style === 'ice') {
      spawnSlash(c.x, c.y, color, { kind: 'frost_star', size: 76 * scale, dur: 0.34 });
      spawnShockwave(c.x, c.y, '#c8f2fa', 78 * scale, { width: 3, dur: 0.30, ringCount: 1 });
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2, spd = 65 + Math.random() * 165;
        particles.push({
          x: c.x, y: c.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20,
          r: 5 + Math.random() * 6.5, color: i % 3 === 0 ? '#eefcff' : color,
          shape: 'shard', rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 9,
          life: 0.32 + Math.random() * 0.28, maxLife: 0.60, gravity: 110,
        });
      }
    } else if (style === 'miasma') {
      spawnShockwave(c.x, c.y, color, 74 * scale, { width: 4, dur: 0.42, ringCount: 2, inkColor: 'rgba(18,32,26,0.75)' });
      for (let i = 0; i < Math.max(10, count); i++) {
        const ang = Math.random() * Math.PI * 2, spd = 24 + Math.random() * 82;
        particles.push({
          x: c.x + (Math.random() - 0.5) * 24, y: c.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 42,
          r: 12 + Math.random() * 14, color: i % 3 === 0 ? '#1b2b24' : color,
          shape: 'mist', life: 0.42 + Math.random() * 0.34, maxLife: 0.76, gravity: -38,
        });
      }
    } else {
      spawnShockwave(c.x, c.y, color, 84 * scale, { width: 4.5, dur: 0.30, ringCount: 2 });
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2, spd = 95 + Math.random() * 195;
        particles.push({
          x: c.x, y: c.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          r: 10 + Math.random() * 12, color: i % 3 === 0 ? '#fff6d4' : color,
          shape: 'streak', life: 0.18 + Math.random() * 0.18, maxLife: 0.36, gravity: 20,
        });
      }
    }
  }

  function launchProj(fromSide, toSide, color, vfxKey, onHit, meta = {}) {
    const p0 = avatarCenter(fromSide), p2 = avatarCenter(toSide);
    const style = resolveAttackStyle({ ...meta, vfx: vfxKey });
    const heavy = Boolean(meta.heavy || meta.charge);
    const dir = fromSide === 'hero' ? 1 : -1;

    if (style === 'melee') {
      animateFighter(fromSide, 'melee_dash', { heavy });
      const streaks = Array.from({ length: heavy ? 5 : 3 }, (_, idx) => ({
        yOff: (idx - (heavy ? 2 : 1)) * 18 + (Math.random() - 0.5) * 8,
        delay: idx * 0.04,
      }));
      projectiles.push({
        style: 'melee', fromSide, toSide, p0, p1: p0, p2, dir,
        t: 0, dur: heavy ? 0.34 : 0.27, hitAt: 0.54, fired: false,
        color, vfxKey, heavy, streaks, onHit, trail: [],
      });
      return;
    }

    if (style === 'thunder') {
      animateFighter(fromSide, 'cast_strike', { heavy });
      const mainPts = buildLightningPoints(p0, p2, heavy ? 11 : 8, heavy ? 34 : 24);
      const forks = [];
      for (let b = 0; b < (heavy ? 3 : 2); b++) {
        const pivot = mainPts[2 + Math.floor(Math.random() * Math.max(1, mainPts.length - 4))];
        const forkEnd = {
          x: pivot.x + dir * (46 + Math.random() * 68),
          y: pivot.y + (Math.random() - 0.5) * 95,
        };
        forks.push(buildLightningPoints(pivot, forkEnd, 4, 14));
      }
      bolts.push({
        p0, p2, mainPts, forks, color, heavy, dir,
        life: heavy ? 0.28 : 0.22, maxLife: heavy ? 0.28 : 0.22, reseedCd: 0.045,
      });
      scheduleSim(0.08, () => { if (onHit) onHit(); });
      return;
    }

    if (style === 'pillar') {
      animateFighter(fromSide, 'cast_channel', { heavy: true });
      pillars.push({
        x: p2.x, y: p2.y, color, width: heavy ? 82 : 64,
        life: 0.42, maxLife: 0.42,
      });
      spawnShockwave(p2.x, p2.y + 52, color, heavy ? 112 : 88, { width: 5, flatY: 0.36, dur: 0.42, ringCount: 2 });
      scheduleSim(0.14, () => { if (onHit) onHit(); });
      return;
    }

    animateFighter(fromSide, 'cast_strike', { heavy });
    const arcLift = style === 'ice' ? (16 + Math.random() * 20)
      : style === 'blood' ? (24 + Math.random() * 28)
      : (38 + Math.random() * 40);
    const p1 = { x: (p0.x + p2.x) / 2, y: Math.min(p0.y, p2.y) - arcLift };
    const shardCount = style === 'ice' ? (heavy ? 5 : 3) : 1;
    const shards = Array.from({ length: shardCount }, (_, idx) => ({
      lag: idx * 0.08,
      yOff: (idx - (shardCount - 1) / 2) * 16,
      scale: idx === 0 ? 1.05 : 0.78 + Math.random() * 0.18,
    }));
    projectiles.push({
      style, fromSide, toSide, p0, p1, p2, dir,
      t: 0, dur: style === 'crescent' ? 0.21 : style === 'ice' ? 0.23 : 0.26,
      hitAt: 1.0, fired: false,
      color, vfxKey, heavy, shards, seed: Math.random() * 10, onHit, trail: [],
    });
  }

  function finishCutIn() {
    const ov = $('cb-cutin');
    if (ov) ov.classList.remove('show');
    const fn = cutInOnDone;
    cutInOnDone = null;
    if (fn && active && !active.over) fn();
  }

  function triggerCutIn(who, name, desc, imgSrc, onDone, dao) {
    playSfx('km', { dao });
    cutInTimer = 0.85;
    cutInOnDone = onDone || null;
    const whoEl = $('cb-cutin-who');
    const nameEl = $('cb-cutin-name');
    const descEl = $('cb-cutin-desc');
    const imgEl = $('cb-cutin-img');
    const ov = $('cb-cutin');
    if (whoEl) whoEl.textContent = who;
    if (nameEl) nameEl.textContent = name;
    if (descEl) descEl.textContent = desc;
    if (imgEl && imgSrc) imgEl.src = imgSrc;
    if (ov) ov.classList.add('show');
  }

  /* ==================== 差异化敌人 AI：破势觉醒 / 战法状态机 ==================== */
  function resolveEnemyAI(enemyDef) {
    const base = DEFAULT_ENEMY_AI[enemyDef.id] || {};
    return {
      archetype: enemyDef.aiArchetype || base.archetype || 'standard',
      meleeAll: Boolean(enemyDef.meleeAll || base.meleeAll),
      phaseThreshold: typeof enemyDef.phaseThreshold === 'number'
        ? enemyDef.phaseThreshold
        : (typeof base.phaseThreshold === 'number' ? base.phaseThreshold : (enemyDef.phase2 ? 0.50 : 0)),
      secondThreshold: typeof enemyDef.secondThreshold === 'number' ? enemyDef.secondThreshold : (base.secondThreshold || 0),
      surgeBadge: enemyDef.phaseBadge || base.surgeBadge || '杀意炽盛',
      surgeLine: enemyDef.phaseLine || base.surgeLine || enemyDef.damagedLine || '',
      surgeEffect: enemyDef.phaseEffect || base.surgeEffect || 'default',
      comboChance: typeof enemyDef.comboChance === 'number' ? enemyDef.comboChance : (base.comboChance || 0),
      multiHits: enemyDef.multiHits || base.multiHits || 1,
      sealDur: enemyDef.sealDur || base.sealDur || 0,
      drainEss: enemyDef.drainEss || base.drainEss || 0,
      leechRatio: enemyDef.leechRatio || base.leechRatio || 0,
    };
  }

  function sealRandomHeroSlot(h, dur, sourceName) {
    if (!h || !h.slots || h.slots.length <= 1) return false;
    const candidates = h.slots
      .map((sl, idx) => ({ sl, idx }))
      .filter(({ sl }) => !sl.locked && sl.sealTimer <= 0);
    if (candidates.length <= 1) return false;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    pick.sl.sealTimer = dur;
    const guName = (D.GU_DB[pick.sl.id] && D.GU_DB[pick.sl.id].name) || '蛊槽';
    spawnFloat('hero', `${guName}被封 ${dur.toFixed(1)}s`, '#e2a467', true);
    setMiniLog(`${sourceName}锁住【${guName}】${dur.toFixed(1)}s · 改催其余战槽破局`);
    return true;
  }

  function triggerPhaseShiftIfNeeded(e) {
    if (!active || active.over || !e || e.hp <= 0) return;
    const ratio = e.hp / Math.max(1, e.maxHp);
    const ai = e.ai || {};

    /* 古月一代老祖：34% HP 铁索挣动二次绝杀窗口 */
    if (e.phaseShiftDone && ai.secondThreshold > 0 && !e.secondShiftDone && ratio <= ai.secondThreshold) {
      e.secondShiftDone = true;
      e.surgeBadge = '铁索困兽';
      animateFighter('enemy', 'surge_burst', { heavy: true });
      const chargeSk = e.skills.find((s) => s.charge);
      if (chargeSk && !e.charging && e.stunTimer <= 0) {
        e.charging = true;
        e.chargeSkill = chargeSk;
        e.pendingSkill = chargeSk;
        e.actMax = chargeSk.charge;
        e.actTimer = chargeSk.charge;
        playSfx('alert');
        spawnFloat('enemy', '铁索挣鸣 · 绝杀将落', '#e57c68', true);
        setMiniLog(`${e.name}血煞沸腾挣动铁索，蓄势${chargeSk.name} · Q 破招`);
      }
      return;
    }

    const th = ai.phaseThreshold || 0;
    if (!th || e.phaseShiftDone || ratio > th) return;

    e.phaseShiftDone = true;
    e.phase2Triggered = true;
    e.surgeBadge = ai.surgeBadge || '杀意炽盛';
    animateFighter('enemy', 'surge_burst', { heavy: true });

    if (!e.transformed && e.damagedImg && e.damagedImg !== e.img) {
      e.transformed = true;
      const wrap = $('cb-enemy-wrap');
      applyFighterArt('enemy', e.damagedImg, wrap?.dataset.enemyId || e.id || '');
      if (wrap) {
        wrap.classList.add('transform-flash');
        scheduleSim(0.55, () => { const w = $('cb-enemy-wrap'); if (w) w.classList.remove('transform-flash'); });
      }
    }

    /* 按原型分化破势演出与机制，彻底摒弃全员统一 "+9%盾 + 立刻蓄力" 公式 */
    const eff = ai.surgeEffect || 'default';
    if (eff === 'stealth_ambush') {
      e.cdSpeedMult = 0.88;
      e.stealthTimer = 2.6;
      spawnImpact('enemy', 'soul', '#7ca896', 14, 1.05, { style: 'miasma' });
      spawnFloat('enemy', '敛息隐匿 · 难中', '#9ac6be', true);
      setMiniLog(ai.surgeLine || `${e.name}身形骤淡没入暗影 · 破招 [Q] 或杀招可破隐`);
      return;
    }
    if (eff === 'jade_counter' || eff === 'shield_counter') {
      e.cdSpeedMult = 0.90;
      const sh = addShield(e, Math.round(e.maxHp * 0.10));
      e.counterTimer = 2.4;
      spawnImpact('enemy', 'jade', '#9ee3c8', 14, 1.1);
      spawnFloat('enemy', sh > 0 ? `+${sh} 玉皮反震` : '玉皮反震', '#9ee3c8', true);
      setMiniLog(ai.surgeLine || `${e.name}凝盾反震 · 破招 [Q] 可震碎反制架势`);
      return;
    }
    if (eff === 'overdrive_spin' || eff === 'frenzy_howl' || eff === 'brawler_rush') {
      e.cdSpeedMult = 0.80;
      e.frenzyTimer = 6.5;
      spawnImpact('enemy', 'crack', '#ebca7b', 16, 1.1, { style: 'melee' });
      spawnFloat('enemy', ai.surgeBadge || '攻势骤急', '#f2cf68', true);
      setMiniLog(ai.surgeLine || `${e.name}凶势骤起，连击节拍陡然加快！`);
      return;
    }
    if (eff === 'seal_pressure') {
      e.cdSpeedMult = 0.88;
      const sh = addShield(e, Math.round(e.maxHp * 0.08));
      spawnImpact('enemy', 'gold', '#d8b464', 14, 1.05);
      if (sh > 0) spawnFloat('enemy', `+${sh} 玄铁护身`, '#ebca7b', true);
      sealRandomHeroSlot(active.hero, ai.sealDur || 2.8, e.name);
      if (ai.surgeLine) setMiniLog(ai.surgeLine);
      return;
    }
    if (eff === 'plague_drain') {
      e.cdSpeedMult = 0.88;
      const drained = Math.min(active.hero.ess, 18);
      active.hero.ess = Math.max(0, active.hero.ess - drained);
      e.ess = Math.min(e.maxEss, e.ess + drained);
      spawnImpact('hero', 'soul', '#8ab89a', 14, 1.0, { style: 'miasma' });
      if (drained > 0) spawnFloat('hero', `-${drained} 真元被抽`, '#8fd1a6', true);
      setMiniLog(ai.surgeLine || `${e.name}催动煞雾抽元，空窍真元骤减！`);
      return;
    }
    if (eff === 'frost_surge') {
      e.cdSpeedMult = 0.86;
      const sh = addShield(e, Math.round(e.maxHp * 0.09));
      active.hero.frostStacks = Math.min(3, (active.hero.frostStacks || 0) + 1);
      spawnImpact('enemy', 'ice', '#b4e8f4', 16, 1.12, { style: 'ice' });
      spawnFloat('enemy', sh > 0 ? `+${sh} 寒冰护体` : '寒意压台', '#b4e8f4', true);
      setMiniLog(ai.surgeLine || `${e.name}寒意骤盛，霜气漫卷战台！`);
      return;
    }
    if (eff === 'blood_feast') {
      e.cdSpeedMult = 0.85;
      const sh = addShield(e, Math.round(e.maxHp * 0.08));
      spawnImpact('enemy', 'blood', '#cf483b', 16, 1.12, { style: 'blood' });
      if (sh > 0) spawnFloat('enemy', `+${sh} 血煞护躯`, '#e88b7c', true);
      const chargeSk = e.skills.find((s) => s.charge);
      if (chargeSk && !e.charging && e.stunTimer <= 0) {
        e.charging = true;
        e.chargeSkill = chargeSk;
        e.pendingSkill = chargeSk;
        e.actMax = chargeSk.charge;
        e.actTimer = chargeSk.charge;
        playSfx('alert');
      }
      setMiniLog(ai.surgeLine || `${e.name}血煞大盛，挥动铁索催发绝杀！`);
      return;
    }

    e.cdSpeedMult = 0.88;
    const p2Shield = addShield(e, Math.round(e.maxHp * 0.08));
    if (p2Shield > 0) {
      spawnImpact('enemy', 'jade', '#d8b464', 12, 1.05);
      spawnFloat('enemy', `+${p2Shield} 破釜护体`, '#ebca7b', true);
    }
    const chargeSk = e.skills.find((s) => s.charge);
    if (chargeSk && !e.charging && e.stunTimer <= 0) {
      e.charging = true;
      e.chargeSkill = chargeSk;
      e.pendingSkill = chargeSk;
      e.actMax = chargeSk.charge;
      e.actTimer = chargeSk.charge;
      playSfx('alert');
      setMiniLog(ai.surgeLine || `${e.name}杀意骤盛，蓄势${chargeSk.name} · Q 破招`);
    } else if (ai.surgeLine) {
      setMiniLog(ai.surgeLine);
    }
  }

  function selectNextEnemySkill(e, h) {
    if (!e || !e.skills || !e.skills.length) return null;
    const skills = e.skills;
    const ai = e.ai || {};

    /* 首战高碗保持清晰可读节奏（先普攻热身，再蓄力教学） */
    if (ai.archetype === 'brawler_tutorial') {
      const sk = skills[e.skillIdx % skills.length];
      e.skillIdx += 1;
      return sk;
    }

    const chargeSk = skills.find((s) => s.charge);
    const shieldSk = skills.find((s) => s.shield && !s.dmg);
    const applySk = skills.find((s) => !s.charge && !s.shield && s.apply);
    const normalSkills = skills.filter((s) => !s.charge && !s.shield);
    const baseStrike = normalSkills[0] || skills[0];

    /* 1. 守势反制 / 寒冰 / 血煞：面对玩家杀招将满或自身掉盾时择机补盾 */
    if (shieldSk && e.lastSkillName !== shieldSk.name && e.shield < e.maxHp * 0.14 && e.turnsSinceShield >= 2) {
      const heroNearKm = h && h.kmGauge >= 68;
      const hurtMuch = e.hp / e.maxHp < 0.78;
      if ((ai.archetype === 'warden_counter' && (heroNearKm || hurtMuch))
        || ((ai.archetype === 'frost_ten_extreme' || ai.archetype === 'blood_sovereign' || ai.archetype === 'plague_leech') && heroNearKm && Math.random() < 0.75)
        || (hurtMuch && e.turnsSinceShield >= 3 && Math.random() < 0.55)) {
        e.turnsSinceShield = 0;
        e.turnsSinceCharge += 1;
        return shieldSk;
      }
    }

    /* 2. 蓄力绝杀：按非僵硬节拍（间隔 2~3 回合，遇玩家低盾或已破势时提前压迫） */
    if (chargeSk && e.lastSkillName !== chargeSk.name) {
      const needTurns = e.phaseShiftDone ? 2 : 2;
      const eager = e.turnsSinceCharge >= needTurns + 1
        || (e.turnsSinceCharge >= needTurns && ((h && h.shield <= 0) || Math.random() < 0.62));
      if (eager && e.ess >= chargeSk.cost * 0.8) {
        e.turnsSinceCharge = 0;
        e.turnsSinceShield += 1;
        return chargeSk;
      }
    }

    /* 3. 暗袭/毒尸/执法：优先挂异常或上封槽 */
    if (ai.archetype === 'plague_leech' && applySk && h && !h.statuses[applySk.apply]) {
      e.turnsSinceCharge += 1; e.turnsSinceShield += 1;
      return applySk;
    }
    if (ai.archetype === 'enforcer_seal' && h && h.slots.length > 1 && !h.slots.some((s) => s.sealTimer > 0)) {
      const chainSk = skills.find((s) => !s.charge && (s.sealSlot || /链|锁/.test(s.name)));
      if (chainSk && e.lastSkillName !== chainSk.name) {
        e.turnsSinceCharge += 1; e.turnsSinceShield += 1;
        return chainSk;
      }
    }

    /* 4. 其余攻势在非蓄力招式间轮换，避免机械同序号死循环 */
    e.turnsSinceCharge += 1;
    e.turnsSinceShield += 1;
    if (normalSkills.length > 1) {
      const alt = normalSkills.filter((s) => s.name !== e.lastSkillName);
      if (alt.length > 0 && Math.random() < 0.72) {
        return alt[Math.floor(Math.random() * alt.length)];
      }
      return normalSkills[e.skillIdx++ % normalSkills.length];
    }
    return baseStrike;
  }

  function triggerStrengthShock(h, e, baseRaw) {
    if (!active || active.over) return;
    const extra = Math.max(18, Math.round(baseRaw * 0.35));
    const shGain = addShield(h, 45 + h.rank * 15);
    if (e.stunTimer <= 0) {
      e.actTimer = Math.min(e.actMax + 0.55, e.actTimer + 0.55);
    }
    e.hp = Math.max(0, e.hp - extra);
    spawnImpact('enemy', 'crack', '#ebca7b', 14, 1.08, { style: 'melee' });
    spawnFloat('enemy', `-${extra} 震荡`, '#ffcf6e', true);
    if (shGain > 0) spawnFloat('hero', `+${shGain} 气血盾`, '#9ee3c8');
    setMiniLog(`力道震荡 · 追伤 ${extra}、震退敌势并凝盾 +${shGain}`);
    if (e.hp <= 0) conclude('victory');
  }

  function applyDamage(targetSide, rawDmg, opts = {}) {
    if (!active || active.over) return 0;
    const tgt = active[targetSide];
    const atk = active[targetSide === 'enemy' ? 'hero' : 'enemy'];

    /* 隐匿闪避（普通攻势有概率落空；破招/杀招/无视护盾一击破隐） */
    if (targetSide === 'enemy' && tgt.stealthTimer > 0) {
      if (opts.ignoreShield || opts.big || opts.breakStealth) {
        tgt.stealthTimer = 0;
        spawnFloat('enemy', '破隐现形！', '#ebca7b', true);
      } else if (Math.random() < 0.42) {
        animateFighter('enemy', 'evade_step');
        spawnFloat('enemy', '隐影闪避', '#9ac6be');
        setMiniLog(`${tgt.name}隐入暗影避过此击 · 按 [Q] 破招或杀招可破隐`);
        return 0;
      }
    }

    let dmg = Math.round(rawDmg * (0.94 + Math.random() * 0.12));

    /* 首行快照状态，供流派被动读取，防止元素反应自毁流派常驻增伤 */
    const had = { ...tgt.statuses };

    /* 三大元素反应：3.2s 独立 ICD + 削余时保底 1.5s，绝不暴力 delete 状态 */
    if (opts.dao) {
      const cd = tgt.reactCd;
      const isScorchTrigger = opts.dao === 'thunder' || opts.dao === 'metal' || opts.dao === 'sword' || opts.vfx === 'thunder';
      const isShatterTrigger = opts.dao === 'blood' || opts.dao === 'strength';
      const isSoulTrigger = opts.dao === 'dark' || opts.dao === 'moon' || opts.dao === 'zombie' || opts.dao === 'soul' || opts.vfx === 'moon';

      if (had.bleed && (!cd.scorch || cd.scorch <= 0) && isScorchTrigger) {
        cd.scorch = REACT_ICD;
        tgt.statuses.bleed = Math.max(1.5, tgt.statuses.bleed - 2.0);
        const extra = Math.round(dmg * 0.30);
        dmg += extra;
        const drain = Math.round(tgt.maxEss * 0.18);
        tgt.ess = Math.max(0, tgt.ess - drain);
        playSfx('reaction', { type: 'scorch' });
        showReaction('焦血断脉', `追伤 +${extra} · 真元损失 ${drain}`);
        setMiniLog(`焦血断脉 · 追加 ${extra} 伤害，削去 ${drain} 真元`);
      } else if ((had.freeze || had.poison) && (!cd.shatter || cd.shatter <= 0) && isShatterTrigger) {
        cd.shatter = REACT_ICD;
        if (tgt.statuses.freeze) tgt.statuses.freeze = Math.max(1.5, tgt.statuses.freeze - 2.0);
        if (tgt.statuses.poison) tgt.statuses.poison = Math.max(1.5, tgt.statuses.poison - 2.0);
        const broken = Math.round(tgt.shield * 0.55);
        tgt.shield = Math.max(0, tgt.shield - broken);
        dmg = Math.round(dmg * 1.25);
        playSfx('reaction', { type: 'shatter' });
        showReaction('寒毒碎甲', `碎盾 ${broken} · 暴击 1.25×`);
        setMiniLog(`寒毒碎甲 · 击碎 ${broken} 护盾`);
      } else if (had.curse && (!cd.soul || cd.soul <= 0) && isSoulTrigger) {
        cd.soul = REACT_ICD;
        tgt.statuses.curse = Math.max(1.5, tgt.statuses.curse - 2.0);
        dmg = Math.round(dmg * 1.32);
        if (targetSide === 'enemy' && tgt.stunTimer <= 0) {
          tgt.actTimer = Math.min(tgt.actMax + 0.85, tgt.actTimer + 0.85);
        }
        playSfx('reaction', { type: 'soul' });
        showReaction('荡魂绝斩', '穿透 1.32× · 震退蓄势');
        setMiniLog('荡魂绝斩 · 趁反噬重创对手并震退蓄势');
      }
    }

    const syn = targetSide === 'enemy' ? atk.synergy : null;
    if (syn) {
      if (syn.id === 'strength') dmg = Math.round(dmg * 1.16);
      else if (syn.id === 'blood' && had.bleed) dmg = Math.round(dmg * 1.14);
      else if (syn.id === 'ghost_poison' && (had.poison || had.curse)) dmg = Math.round(dmg * 1.22);
    }

    /* 我方减伤窗：[W] 玉皮瞬盾 1.8s 格挡 -35% / 雷月电身闪避 2.0s -28% */
    if (targetSide === 'hero') {
      if (tgt.blockTimer > 0) dmg = Math.round(dmg * 0.65);
      if (tgt.evadeTimer > 0) dmg = Math.round(dmg * 0.72);
    }

    if (tgt.stunTimer > 0) dmg = Math.round(dmg * 1.25);

    /* 玉皮/商玉反震架势：未破势前反弹少量震劲，破招 [Q] 可直接震碎 */
    if (targetSide === 'enemy' && tgt.counterTimer > 0 && !opts.ignoreShield && !opts.fromShock) {
      const refl = Math.max(8, Math.round(dmg * 0.16));
      atk.hp = Math.max(1, atk.hp - refl);
      spawnFloat('hero', `-${refl} 反震`, '#9ee3c8');
    }

    const prevShield = tgt.shield;
    let absorbed = 0;
    if (!opts.ignoreShield && tgt.shield > 0) {
      let shMult = 1.0;
      if (syn && syn.id === 'strength') shMult = 1.8;
      else if (targetSide === 'hero' && opts.shieldBreak && opts.shieldBreak > 1) shMult = opts.shieldBreak;
      const effShDmg = Math.round(dmg * shMult);
      if (effShDmg <= tgt.shield) {
        absorbed = effShDmg;
        tgt.shield -= effShDmg;
        dmg = 0;
      } else {
        absorbed = tgt.shield;
        const usedRaw = Math.ceil(tgt.shield / shMult);
        tgt.shield = 0;
        dmg = Math.max(0, dmg - usedRaw);
      }
    }

    tgt.hp = Math.max(0, tgt.hp - dmg);

    if (opts.apply && STATUS_META[opts.apply]) {
      tgt.statuses[opts.apply] = opts.statusDur || 7.2;
      if (opts.apply === 'bleed') tgt.bleedAtkRank = atk.rank || 1;
      if (opts.apply === 'poison') {
        tgt.poisonAtkRank = atk.rank || 1;
        tgt.poisonMult = (syn && syn.id === 'ghost_poison') ? 1.40 : 1.0;
      }
    }

    /* 血道共鸣仅对流血目标触发 6% 噬血，杜绝无脑永动机；血煞强敌自身带少量噬血 */
    const bloodSynLeech = (syn && syn.id === 'blood' && (had.bleed || opts.apply === 'bleed')) ? 0.06 : 0;
    const totalLeech = (opts.leech || 0) + bloodSynLeech;
    if (totalLeech > 0 && dmg > 0) {
      const heal = Math.round(dmg * totalLeech);
      if (heal > 0) {
        atk.hp = Math.min(atk.maxHp, atk.hp + heal);
        spawnFloat(targetSide === 'enemy' ? 'hero' : 'enemy', `+${heal} 噬血`, '#96d9a8');
      }
    }

    const isHeavyHit = Boolean(opts.big || dmg >= 130 || opts.melee);
    playSfx('hit', { dao: opts.dao, vfx: opts.vfx, big: isHeavyHit });
    hitStop = opts.big ? 0.085 : opts.melee ? 0.060 : 0.042;
    shake(Boolean(opts.big || dmg >= 130));
    animateFighter(targetSide, 'hit_recoil', { heavy: Boolean(opts.big || dmg >= 130) });

    const label = absorbed > 0 && dmg === 0 ? `格挡 (${absorbed})` : `-${dmg}${opts.big ? '!' : ''}`;
    spawnFloat(targetSide, label, dmg === 0 ? '#a8d6be' : opts.big ? '#ffcf6e' : '#ff7b6b', Boolean(opts.big || dmg >= 120));

    /* 力道共鸣【破盾震荡】 */
    if (targetSide === 'enemy' && syn && syn.id === 'strength' && prevShield > 0 && tgt.shield === 0 && tgt.hp > 0 && !opts.fromShock) {
      triggerStrengthShock(atk, tgt, rawDmg);
    }

    /* 半血变身 & 按原型触发破势觉醒 */
    const wrap = $(`cb-${targetSide}-wrap`);
    if (targetSide === 'enemy') {
      if (tgt.ai && tgt.ai.phaseThreshold > 0) {
        triggerPhaseShiftIfNeeded(tgt);
      } else if (!tgt.transformed && tgt.hp > 0 && tgt.hp / tgt.maxHp <= 0.48 && tgt.damagedImg && tgt.damagedImg !== tgt.img) {
        tgt.transformed = true;
        applyFighterArt('enemy', tgt.damagedImg, wrap?.dataset.enemyId || tgt.id || '');
        animateFighter('enemy', 'surge_burst');
        if (tgt.damagedLine) setMiniLog(`${tgt.name}：${tgt.damagedLine}`);
      }
    } else if (!tgt.transformed && tgt.hp > 0 && tgt.hp / tgt.maxHp <= 0.48 && tgt.damagedImg && tgt.damagedImg !== tgt.img) {
      tgt.transformed = true;
      applyFighterArt('hero', tgt.damagedImg);
      animateFighter('hero', 'surge_burst');
    }

    if (tgt.hp <= 0) conclude(targetSide === 'enemy' ? 'victory' : 'defeat');
    return dmg;
  }

  function castSlot(idx, manual = false) {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero;
    const sl = h.slots[idx];
    if (!sl || sl.locked || sl.sealTimer > 0 || sl.cdLeft > 0) {
      if (manual && sl && sl.locked) spawnFloat('hero', '极饥罢工', '#d87d6c');
      else if (manual && sl && sl.sealTimer > 0) spawnFloat('hero', '蛊槽被封', '#e2a467');
      return false;
    }
    const gu = D.GU_DB[sl.id];
    if (!gu) return false;

    const rankDiff = gu.rank - h.rank;
    const effCost = rankDiff === 1 ? Math.round(gu.cost * 1.45) : gu.cost;
    const injuredMult = sl.injured ? 0.75 : 1.0;
    const boarMarkMult = (h.boarStrengthMark && gu.dao === 'strength') ? 1.05 : 1.0;
    const rankDmgMult = rankDiff === 1 ? 0.80 : 1.0;
    const effDmg = Math.round(gu.dmg * rankDmgMult * h.dmgMult * injuredMult * boarMarkMult);
    const effShield = gu.shield ? Math.round(gu.shield * injuredMult) : 0;

    if (h.ess < effCost) {
      if (manual) spawnFloat('hero', '真元不足', '#ebca7b');
      return false;
    }

    h.ess -= effCost;
    sl.cdLeft = sl.maxCd;
    h.globalCd = (h.synergy && h.synergy.id === 'thunder_moon') ? 0.72 : 0.95;
    addKmGauge(h, 9);
    playSfx(gu.selfBuff ? 'shield' : 'cast', { dao: gu.dao, vfx: gu.vfx });

    showCallout('hero', gu.img, gu.pathImg, gu.name);

    if (effShield > 0) {
      animateFighter('hero', 'cast_channel');
      const gained = addShield(h, effShield);
      spawnImpact('hero', 'jade', gu.color, 12, 1.0);
      spawnFloat('hero', gained > 0 ? `+${gained} 护罩` : '护罩已满', '#9ee3c8');
    }
    if (gu.essGain) {
      if (effShield <= 0) animateFighter('hero', 'cast_channel');
      h.ess = Math.min(h.maxEss, h.ess + gu.essGain);
      spawnImpact('hero', 'gold', gu.color, 12, 0.9);
      spawnFloat('hero', `+${gu.essGain} 提纯真元`, '#7ce0eb');
    }

    /* 统计流派计数触发 */
    const isStrengthGu = gu.dao === 'strength' || gu.id === 'canopy';
    const isThunderMoonGu = gu.dao === 'thunder' || gu.dao === 'moon' || gu.dao === 'metal' || gu.id === 'blood_moon';
    let procStrength3 = false;
    let procThunder3 = false;
    if (h.synergy && h.synergy.id === 'strength' && isStrengthGu) {
      h.synCounter = (h.synCounter || 0) + 1;
      if (h.synCounter >= 3) { h.synCounter = 0; procStrength3 = true; }
    } else if (h.synergy && h.synergy.id === 'thunder_moon' && isThunderMoonGu) {
      h.synCounter = (h.synCounter || 0) + 1;
      if (h.synCounter >= 3) { h.synCounter = 0; procThunder3 = true; }
    }

    if (effDmg > 0) {
      const isMelee = gu.dao === 'strength' || gu.vfx === 'crack';
      launchProj('hero', 'enemy', gu.color, gu.vfx, () => {
        if (!active || active.over) return;
        spawnImpact('enemy', gu.vfx, gu.color, 16, 1.0, { dao: gu.dao, melee: isMelee });
        if (h.synergy && h.synergy.id === 'ghost_poison') {
          active.enemy.ess = Math.max(0, active.enemy.ess - 9);
        }
        const dealt = applyDamage('enemy', effDmg, { dao: gu.dao, vfx: gu.vfx, apply: gu.apply, leech: gu.leech, melee: isMelee });
        if (active && !active.over) {
          if (dealt > 0) setMiniLog(`${gu.name}命中${active.enemy.name} · 伤害 ${dealt}`);
          if (procStrength3) {
            triggerStrengthShock(h, active.enemy, effDmg);
          } else if (procThunder3) {
            const arcDmg = Math.max(24, Math.round(effDmg * 0.45));
            addKmGauge(h, 6);
            h.evadeTimer = 2.0;
            const shGain = addShield(h, 48 + h.rank * 16);
            spawnFloat('hero', `电身闪避 +${shGain}盾`, '#e5b857');
            scheduleSim(0.10, () => {
              if (!active || active.over) return;
              launchProj('hero', 'enemy', '#e5b857', 'thunder', () => {
                if (!active || active.over) return;
                spawnImpact('enemy', 'thunder', '#e5b857', 14, 1.0, { style: 'thunder' });
                applyDamage('enemy', arcDmg, { dao: 'thunder', vfx: 'thunder' });
                setMiniLog(`疾电连击 · 追加雷芒并获电身闪避`);
              }, { dao: 'thunder' });
            });
          }
        }
      }, { dao: gu.dao, melee: isMelee });
    } else {
      if (h.synergy && h.synergy.id === 'ghost_poison' && active && !active.over) {
        active.enemy.ess = Math.max(0, active.enemy.ess - 9);
      }
      setMiniLog(`催动${gu.name} · 稳固空窍`);
    }
    return true;
  }

  function doInterrupt() {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero, e = active.enemy;
    if (h.interruptCd > 0) return false;
    h.interruptCd = INTERRUPT_CD;
    playSfx('break');
    launchProj('hero', 'enemy', '#f2cf68', 'thunder', () => {
      if (!active || active.over) return;
      spawnImpact('enemy', 'thunder', '#f2cf68', 22, 1.15, { style: 'thunder' });
      if (e.charging) {
        const sn = e.chargeSkill ? e.chargeSkill.name : '蓄力绝杀';
        e.charging = false; e.chargeSkill = null;
        e.frenzyTimer = 0;
        e.stealthTimer = 0;
        e.counterTimer = 0;
        e.stunTimer = STUN_DUR; e.actTimer = STUN_DUR; e.actMax = STUN_DUR;
        const bk = Math.min(260, Math.round(e.maxHp * 0.075));
        e.ess = Math.max(0, e.ess - 25);
        showReaction('破招反噬', `打断${sn} · 易伤 ${STUN_DUR.toFixed(1)} 秒`);
        applyDamage('enemy', bk, { ignoreShield: true, breakStealth: true, apply: 'curse', statusDur: 5.0, big: true, dao: 'thunder', vfx: 'thunder' });
        addKmGauge(h, 22);
        setMiniLog(`打断${sn} · 对手眩晕易伤 ${STUN_DUR.toFixed(1)}s`);
      } else if (e.stealthTimer > 0 || e.counterTimer > 0) {
        const brokeTag = e.stealthTimer > 0 ? '破隐现形' : '震碎反震';
        e.stealthTimer = 0;
        e.counterTimer = 0;
        e.stunTimer = 1.4; e.actTimer = Math.max(e.actTimer, 1.4);
        showReaction(brokeTag, '强行破开架势 · 追伤易伤');
        applyDamage('enemy', 58, { ignoreShield: true, breakStealth: true, big: true, dao: 'thunder', vfx: 'thunder' });
        addKmGauge(h, 14);
        setMiniLog(`${brokeTag} · 识破${e.name}变招破绽！`);
      } else {
        h.interruptCd = Math.min(h.interruptCd, 4.0);
        applyDamage('enemy', 36, { dao: 'thunder', vfx: 'thunder' });
        setMiniLog('敌方尚未蓄力 · 待红条蓄势或隐匿/反震时再按 [Q]（4s 后就绪）');
      }
    }, { dao: 'thunder', heavy: true });
    return true;
  }

  function doQuickShield() {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero;
    if (h.shieldCd > 0 || h.ess < 14) return false;
    h.ess -= 14;
    h.shieldCd = SHIELD_CD;
    h.blockTimer = 1.8;
    const rawSh = 110 + h.rank * 40;
    const gained = addShield(h, rawSh);
    playSfx('shield');
    animateFighter('hero', 'cast_channel');
    spawnImpact('hero', 'jade', '#9ee3c8', 15, 1.1);
    spawnFloat('hero', `+${gained} 玉皮瞬盾 · 格挡`, '#9ee3c8', true);
    setMiniLog(`玉皮瞬盾 · 护盾 +${gained} · 1.8s 格挡减伤 35%`);
    return true;
  }

  function doCrushStone() {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero;
    const stoneCost = 8 * h.rank;
    if (h.crushLeft <= 0 || h.gameStones < stoneCost) return false;
    h.crushLeft -= 1;
    h.gameStones -= stoneCost;
    h.stonesSpent += stoneCost;
    const gain = Math.round(h.maxEss * 0.5);
    h.ess = Math.min(h.maxEss, h.ess + gain);
    h.globalCd = 0;
    playSfx('shield');
    animateFighter('hero', 'cast_channel');
    spawnImpact('hero', 'gold', '#ebca7b', 16, 0.95);
    spawnFloat('hero', `捏碎 ${stoneCost} 元石 +${gain} 真元`, '#7ce0eb', true);
    setMiniLog(`捏碎 ${stoneCost} 元石 · 真元 +${gain} · 轮转即刻就绪`);
    return true;
  }

  function doKillerMove() {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero;
    if (h.kmGauge < 100) return false;
    h.kmGauge = 0;
    const km = h.km;
    setMiniLog(`催动杀招 · ${km.name}`);
    triggerCutIn(`${h.name} · 杀招`, km.name, km.desc, km.img, () => {
      if (!active || active.over) return;
      if (km.shieldGain > 0) {
        const gained = addShield(h, km.shieldGain);
        spawnImpact('hero', 'jade', '#ebca7b', 18, 1.15);
        spawnFloat('hero', `+${gained} 护体`, '#9ee3c8', true);
      }
      if (km.drainEss > 0) {
        active.enemy.ess = Math.max(0, active.enemy.ess - km.drainEss);
        spawnFloat('enemy', `-${km.drainEss} 真元`, '#84cad4');
      }
      if (km.delayEnemy > 0 && active.enemy.stunTimer <= 0) {
        active.enemy.actTimer = Math.min(active.enemy.actMax + km.delayEnemy, active.enemy.actTimer + km.delayEnemy);
      }
      const isMeleeKm = km.dao === 'strength' || km.vfx === 'crack';
      for (let i = 0; i < km.hits; i++) {
        scheduleSim(i * 0.165, () => {
          if (!active || active.over) return;
          launchProj('hero', 'enemy', '#ebca7b', km.vfx, () => {
            if (!active || active.over) return;
            spawnImpact('enemy', km.vfx, '#ebca7b', 20, 1.2, { dao: km.dao, melee: isMeleeKm });
            applyDamage('enemy', Math.round(km.mult * h.dmgMult), {
              ignoreShield: true,
              breakStealth: true,
              big: i === km.hits - 1,
              leech: km.leech || 0,
              dao: km.dao || null,
              vfx: km.vfx,
              melee: isMeleeKm,
              apply: i === 0 ? (km.apply || null) : null,
            });
          }, { dao: km.dao, melee: isMeleeKm, heavy: i === km.hits - 1 });
        });
      }
    }, km.dao);
    return true;
  }

  function getEnemyCutInDesc(e, sk) {
    if (sk.cutInDesc) return sk.cutInDesc;
    if (e.id === 'first_gen_guyue') return '五转血煞镇压 · W 瞬盾格挡或 Q 破招';
    if (sk.vfx === 'ice') return '北冥寒霜倾泻 · W 瞬盾格挡或 Q 破招';
    if (sk.vfx === 'thunder') return '狂雷破空而下 · W 瞬盾格挡或 Q 破招';
    if (sk.vfx === 'blood') return '血煞杀招将至 · W 瞬盾格挡或 Q 破招';
    return '强敌绝杀将至 · W 瞬盾格挡或 Q 破招';
  }

  function runEnemySkill(sk) {
    const e = active.enemy;
    const h = active.hero;
    const ai = e.ai || {};
    e.lastSkillName = sk.name;

    const go = () => {
      if (!active || active.over) return;
      showCallout('enemy', sk.guImg, sk.pathImg, sk.name);

      /* 隐匿突袭脱离隐身 */
      const ambushBonus = e.stealthTimer > 0 ? 1.15 : 1.0;
      if (e.stealthTimer > 0) e.stealthTimer = 0;

      if (sk.shield && !sk.dmg) {
        animateFighter('enemy', 'cast_channel');
        const gained = addShield(e, sk.shield);
        playSfx('shield');
        spawnImpact('enemy', 'jade', sk.color, 12, 1.0);
        spawnFloat('enemy', `+${gained} 护罩`, '#9ee3c8');
        if (ai.archetype === 'warden_counter' && !sk.charge) {
          e.counterTimer = 1.8;
          setMiniLog(`${e.name}催动${sk.name} · 护盾 +${gained}（含 1.8s 反震）`);
        } else {
          setMiniLog(`${e.name}催动${sk.name} · 护盾 +${gained}`);
        }
        return;
      }

      const isMelee = Boolean(sk.melee || ai.meleeAll || e.enemyKind === 'mortal' || sk.dao === 'strength' || sk.vfx === 'crack');
      let hitCount = Number(sk.hits) || 1;
      if (hitCount === 1 && !sk.charge) {
        if (ai.archetype === 'pack_frenzy' && ai.multiHits > 1) hitCount = ai.multiHits;
        else if (ai.archetype === 'berserk_shredder' && e.phaseShiftDone) hitCount = 2;
        else if (ai.archetype === 'duelist_combo' && Math.random() < (ai.comboChance || 0.34)) hitCount = 2;
      }
      const perHitRaw = hitCount > 1 ? Math.round((sk.dmg * 1.08 * ambushBonus) / hitCount) : Math.round(sk.dmg * ambushBonus);

      for (let i = 0; i < hitCount; i++) {
        scheduleSim(i * 0.24, () => {
          if (!active || active.over) return;
          playSfx('cast', { dao: sk.dao, vfx: sk.vfx });
          launchProj('enemy', 'hero', sk.color, sk.vfx, () => {
            if (!active || active.over) return;
            spawnImpact('hero', sk.vfx, sk.color, sk.charge ? 20 : 14, sk.charge ? 1.2 : 0.98, { dao: sk.dao, melee: isMelee });
            const leech = sk.leech || (ai.archetype === 'blood_sovereign' && !h.blockTimer ? (ai.leechRatio || 0.16) : 0);
            const dealt = applyDamage('hero', perHitRaw, {
              dao: sk.dao,
              vfx: sk.vfx,
              apply: i === 0 ? sk.apply : null,
              big: Boolean(sk.charge && i === hitCount - 1),
              shieldBreak: sk.shieldBreak || 1.0,
              melee: isMelee,
              leech,
            });
            if (!active || active.over) return;

            /* 差异化命中附加机制（封槽 / 抽元 / 叠霜爆） */
            if (i === 0) {
              const sealDur = sk.sealSlot || ((ai.archetype === 'enforcer_seal' && !sk.charge && /链|锁/.test(sk.name)) ? (ai.sealDur || 2.4) : 0);
              if (sealDur > 0 && h.blockTimer <= 0) {
                sealRandomHeroSlot(h, sealDur, sk.name);
              }
              const drain = sk.drainEss || ((ai.archetype === 'plague_leech' && !sk.charge && h.blockTimer <= 0) ? (ai.drainEss || 8) : 0);
              if (drain > 0) {
                h.ess = Math.max(0, h.ess - drain);
                spawnFloat('hero', `-${drain} 真元`, '#8fd1a6');
              }
              if (ai.archetype === 'frost_ten_extreme' && (sk.dao === 'ice' || sk.vfx === 'ice')) {
                h.frostStacks = (h.frostStacks || 0) + 1;
                if (h.frostStacks >= 3) {
                  h.frostStacks = 0;
                  const burst = Math.round(e.rank * 28);
                  spawnImpact('hero', 'ice', '#d8f7fc', 18, 1.15, { style: 'ice' });
                  showReaction('北冥霜爆', `三层寒霜骤裂 · 寒伤 ${burst}`);
                  applyDamage('hero', burst, { dao: 'ice', vfx: 'ice', big: true });
                }
              }
              if (ai.archetype === 'ambusher_stealth' && !sk.charge && e.hp / e.maxHp < 0.80 && Math.random() < 0.24) {
                e.stealthTimer = 2.0;
                spawnImpact('enemy', 'soul', '#7ca896', 10, 0.9, { style: 'miasma' });
                spawnFloat('enemy', '遁入暗影', '#9ac6be');
              }
            }
            if (active && !active.over) {
              setMiniLog(hitCount > 1
                ? `${e.name}连出${sk.name}（${i + 1}/${hitCount}） · 伤害 ${dealt}`
                : `${e.name}使出${sk.name} · 伤害 ${dealt}`);
            }
          }, { dao: sk.dao, melee: isMelee, heavy: Boolean(sk.charge) });
        });
      }
    };
    if (sk.cutIn) triggerCutIn(`${e.name} · 绝杀`, sk.name, getEnemyCutInDesc(e, sk), sk.cutIn, go, sk.dao);
    else go();
  }

  function conclude(outcome) {
    if (!active || active.over) return;
    active.over = true;
    paused = false;
    cutInTimer = 0;
    cutInOnDone = null;
    const ov = $('cb-cutin');
    if (ov) ov.classList.remove('show');
    const cb = active.onFinish;
    const res = {
      outcome,
      enemyId: active.enemy.id,
      heroHp: outcome === 'defeat' ? 0 : Math.max(1, Math.round(active.hero.hp)),
      heroMaxHp: active.hero.maxHp,
      heroEss: Math.max(0, Math.round(active.hero.ess)),
      heroMaxEss: active.hero.maxEss,
      stonesSpent: active.hero.stonesSpent,
      elapsed: Math.round(active.elapsed),
    };
    if (outcome !== 'flee') {
      const loser = outcome === 'victory' ? 'enemy' : 'hero';
      const w = $(`cb-${loser}-wrap`);
      if (w) { w.style.opacity = ''; w.classList.add('defeated'); }
      playSfx('break'); shake(true);
    }
    setTimeout(() => {
      const modal = $('combat-modal');
      if (modal) modal.classList.remove('open');
      if (rafId && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = null; }
      active = null;
      if (cb) cb(res);
    }, outcome === 'flee' ? 120 : 950);
  }

  function renderSlotsDOM() {
    const h = active.hero;
    const wrap = $('cb-rot-slots');
    if (!wrap) return;
    let html = '';
    for (let i = 0; i < 5; i++) {
      const sl = h.slots[i];
      if (!sl) {
        html += `<button type="button" class="gu-slot empty" disabled aria-label="第${i + 1}槽，未装备">${i + 1}</button>`;
      } else {
        const gu = D.GU_DB[sl.id];
        const cost = gu.rank === h.rank + 1 ? Math.round(gu.cost * 1.45) : gu.cost;
        const badge = sl.locked ? '极饥罢工' : sl.hungrySlow ? '饿倦' : sl.injured ? '受创' : `${cost}元 · ${sl.maxCd}s`;
        html += `
          <button type="button" class="gu-slot ${sl.locked ? 'locked' : ''}" data-cbs="${i}" ${sl.locked ? 'disabled' : ''} aria-keyshortcuts="${i + 1}" aria-label="第${i + 1}槽，${gu.name}，${badge}" title="${i + 1} · ${gu.name}（${gu.daoLabel || ''}）">
            <span class="gu-slot-index" aria-hidden="true">${i + 1}</span>
            <span class="gu-slot-art">
              <img class="gu-pic" src="${gu.img}" alt="" />
              <img class="gu-path-icon" src="${gu.pathImg}" alt="" />
              <span class="gu-cd-veil" id="cb-cd-${i}"></span>
            </span>
            <span class="gu-slot-name">${gu.name}</span>
            <span class="gu-slot-cost">${badge}</span>
          </button>`;
      }
    }
    wrap.innerHTML = html;
    wrap.querySelectorAll('.gu-slot[data-cbs]').forEach((el) => {
      el.addEventListener('click', () => { el.blur(); castSlot(Number(el.dataset.cbs), true); });
    });
  }

  function step(dt) {
    if (!active || active.over) return;
    active.elapsed += dt;
    stepTimers(dt);
    if (!active || active.over) return;

    /* 暂停联动 UI 气泡计时器 */
    ['hero', 'enemy'].forEach((side) => {
      if (active.calloutTimers[side] > 0) {
        active.calloutTimers[side] -= dt;
        if (active.calloutTimers[side] <= 0) {
          const box = $(`cb-${side}-callout`);
          if (box) box.classList.remove('show');
        }
      }
    });
    if (active.reactionTimer > 0) {
      active.reactionTimer -= dt;
      if (active.reactionTimer <= 0) {
        const el = $('cb-reaction');
        if (el) el.classList.remove('show');
      }
    }

    const h = active.hero, e = active.enemy;
    /* 蛊毒状态压制真元回复 -18% */
    const hRegenEff = h.essRegen * (h.statuses.poison > 0 ? 0.82 : 1.0);
    const eRegenEff = e.essRegen * (e.statuses.poison > 0 ? 0.82 : 1.0);
    h.ess = Math.min(h.maxEss, h.ess + hRegenEff * dt);
    e.ess = Math.min(e.maxEss, e.ess + eRegenEff * dt);

    h.globalCd = Math.max(0, h.globalCd - dt);
    h.interruptCd = Math.max(0, h.interruptCd - dt);
    h.shieldCd = Math.max(0, h.shieldCd - dt);
    h.blockTimer = Math.max(0, h.blockTimer - dt);
    h.evadeTimer = Math.max(0, h.evadeTimer - dt);
    h.slots.forEach((s) => {
      s.cdLeft = Math.max(0, s.cdLeft - dt);
      if (s.sealTimer > 0) s.sealTimer = Math.max(0, s.sealTimer - dt);
    });

    e.stealthTimer = Math.max(0, (e.stealthTimer || 0) - dt);
    e.counterTimer = Math.max(0, (e.counterTimer || 0) - dt);
    e.frenzyTimer = Math.max(0, (e.frenzyTimer || 0) - dt);

    /* 独立 DoT 计时器（bleed / poison 彻底分离）+ 元素反应 ICD 倒计时 */
    [h, e].forEach((u, idx) => {
      if (!active || active.over) return;
      const side = idx === 0 ? 'hero' : 'enemy';
      Object.keys(u.reactCd).forEach((rk) => {
        u.reactCd[rk] = Math.max(0, u.reactCd[rk] - dt);
      });
      Object.keys(u.statuses).forEach((k) => {
        if (!active || active.over) return;
        u.statuses[k] -= dt;
        if (k === 'bleed' || k === 'poison') {
          u.dotTimers[k] = (u.dotTimers[k] || 0) + dt;
          if (u.dotTimers[k] >= 1.25) {
            u.dotTimers[k] -= 1.25;
            const d = k === 'bleed'
              ? (10 + (u.bleedAtkRank || 1) * 4)
              : Math.round((8 + (u.poisonAtkRank || 1) * 3) * (u.poisonMult || 1.0));
            u.hp = Math.max(0, u.hp - d);
            spawnFloat(side, `-${d} ${STATUS_META[k].name}`, k === 'bleed' ? '#e27b70' : '#8fd1a6');
            if (side === 'enemy' && u.ai && u.ai.phaseThreshold > 0) triggerPhaseShiftIfNeeded(u);
            if (u.hp <= 0) {
              conclude(side === 'enemy' ? 'victory' : 'defeat');
              return;
            }
          }
        }
        if (u.statuses[k] <= 0) {
          delete u.statuses[k];
          if (k === 'bleed' || k === 'poison') u.dotTimers[k] = 0;
        }
      });
    });

    if (!active || active.over) return;

    if (autoCast) {
      // QA-026: On first-fight tutorial bout (gao_wan), assist new players with basic defensive reactions & killer move
      if (e.id === 'gao_wan' && !e.stunTimer) {
        if (e.charging && e.actTimer <= 0.72) {
          if (h.interruptCd <= 0) {
            doInterrupt();
            setMiniLog('自动破招示范 · 敌方蓄力时按 [Q] 可打断重击！');
          } else if (h.shieldCd <= 0 && h.ess >= 14) {
            doQuickShield();
            setMiniLog('自动护身示范 · [Q] 冷却中可按 [W] 瞬盾硬抗！');
          }
        } else if (h.kmGauge >= 100 && cutInTimer <= 0) {
          doKillerMove();
        }
      }
      if (h.globalCd <= 0 && h.slots.length > 0) {
        let fired = false;
        for (let off = 0; off < h.slots.length; off++) {
          const idx = (h.rotIdx + off) % h.slots.length;
          if (castSlot(idx, false)) { h.rotIdx = (idx + 1) % h.slots.length; fired = true; break; }
        }
        if (!fired && h.ess < 10) {
          h.globalCd = 1.3;
          launchProj('hero', 'enemy', '#c7b595', 'crack', () => {
            if (!active || active.over) return;
            spawnImpact('enemy', 'crack', '#c7b595', 8, 0.72, { style: 'melee' });
            applyDamage('enemy', 22, { melee: true });
          }, { style: 'melee' });
        }
      }
    }

    if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); return; }
    e.actTimer -= dt;
    if (e.actTimer <= 0) {
      const frenzyMult = e.frenzyTimer > 0 ? 0.88 : 1.0;
      const cdSpeed = (e.cdSpeedMult || 1.0) * frenzyMult;
      const jitter = (e.ai && e.ai.archetype === 'brawler_tutorial') ? 1.0 : (0.93 + Math.random() * 0.14);
      if (e.charging && e.chargeSkill) {
        const sk = e.chargeSkill; e.charging = false; e.chargeSkill = null;
        runEnemySkill(sk);
        e.pendingSkill = selectNextEnemySkill(e, h);
        const nextCd = Number((2.15 * cdSpeed * jitter).toFixed(2));
        e.actMax = nextCd; e.actTimer = nextCd;
      } else {
        const sk = e.pendingSkill || selectNextEnemySkill(e, h);
        if (!sk) return;
        if (e.ess < sk.cost) {
          e.ess = Math.min(e.maxEss, e.ess + 30);
          spawnFloat('enemy', e.isCultivator ? '敌调息回元' : (e.enemyKind === 'mortal' ? '敌换气蓄劲' : '凶兽蓄势'), '#84cad4');
          const restCd = Number((1.95 * cdSpeed).toFixed(2));
          e.actMax = restCd; e.actTimer = restCd;
        } else {
          e.ess -= sk.cost;
          if (sk.charge) {
            e.charging = true; e.chargeSkill = sk; e.actMax = sk.charge; e.actTimer = sk.charge;
            playSfx('alert');
            setMiniLog(`${e.name}蓄势${sk.name} · Q 破招`);
          } else {
            runEnemySkill(sk);
            e.pendingSkill = selectNextEnemySkill(e, h);
            const nextCd = Number((sk.cd * cdSpeed * jitter).toFixed(2));
            e.actMax = nextCd; e.actTimer = nextCd;
          }
        }
      }
    }
  }

  /* ==================== 按道途分化的高精 Canvas 水墨矿物笔触渲染 ==================== */
  function drawTaperedRibbon(ctx, pts, maxW, fillStyle) {
    if (pts.length < 2) return;
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - prev.x, dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const w = maxW * (i / (pts.length - 1));
      left.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
      right.push({ x: pts[i].x - nx * w, y: pts[i].y - ny * w });
    }
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function renderUnitAuras(ctx, ts) {
    if (!active || active.over) return;
    const e = active.enemy;
    const c = avatarCenter('enemy');
    const t = (ts || performance.now()) * 0.001;

    /* 蓄力压迫气场：红条越近落点，收束越紧、笔触越炽烈 */
    if (e.charging && e.chargeSkill) {
      const sk = e.chargeSkill;
      const prog = Math.max(0, Math.min(1, 1 - e.actTimer / Math.max(0.1, e.actMax)));
      const style = resolveAttackStyle({ dao: sk.dao, vfx: sk.vfx, melee: sk.melee || (e.ai && e.ai.meleeAll) });
      const auraCol = sk.color || '#d95547';
      const rOuter = 96 - prog * 34;

      ctx.save();
      ctx.translate(c.x, c.y + 10);
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, rOuter + 26);
      grad.addColorStop(0, 'rgba(20, 14, 12, 0)');
      grad.addColorStop(0.55, `${auraCol}30`);
      grad.addColorStop(1, 'rgba(20, 14, 12, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rOuter + 26, 0, Math.PI * 2);
      ctx.fill();

      /* 旋转残墨断环 */
      ctx.rotate(t * (2.2 + prog * 3.5));
      ctx.strokeStyle = auraCol;
      ctx.globalAlpha = 0.45 + prog * 0.45;
      ctx.lineWidth = 2 + prog * 2.2;
      for (let k = 0; k < 3; k++) {
        const a0 = k * ((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, rOuter, a0, a0 + 1.15);
        ctx.stroke();
      }

      /* 收束气丝（按道途：冰棱/血丝/雷芒/刚劲） */
      const rayCount = style === 'ice' ? 6 : 8;
      for (let i = 0; i < rayCount; i++) {
        const ang = (Math.PI * 2 * i) / rayCount - t * 1.4;
        const r1 = rOuter + 22 - ((t * 95 + i * 19) % 44);
        const r2 = Math.max(16, r1 - (18 + prog * 18));
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.strokeStyle = i % 2 === 0 ? '#f8e6bd' : auraCol;
        ctx.lineWidth = style === 'ice' ? 2.4 : 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 反震架势弧光 */
    if (e.counterTimer > 0) {
      ctx.save();
      ctx.translate(c.x - 42, c.y + 4);
      ctx.strokeStyle = '#9ee3c8';
      ctx.globalAlpha = 0.65 + Math.sin(t * 9) * 0.2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 62, Math.PI * 0.68, Math.PI * 1.32);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#eafcf3';
      ctx.beginPath();
      ctx.arc(0, 0, 56, Math.PI * 0.74, Math.PI * 1.26);
      ctx.stroke();
      ctx.restore();
    }

    /* 隐匿暗雾 */
    if (e.stealthTimer > 0) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ox = Math.sin(t * 2.2 + i * 1.7) * 34;
        const oy = Math.cos(t * 1.6 + i * 2.1) * 28;
        const g = ctx.createRadialGradient(c.x + ox, c.y + oy, 4, c.x + ox, c.y + oy, 48);
        g.addColorStop(0, 'rgba(30, 48, 42, 0.42)');
        g.addColorStop(1, 'rgba(18, 24, 22, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x + ox, c.y + oy, 48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function renderVfx(dt, ts) {
    const cv = $('cb-vfx-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const W = cv.clientWidth || 900, H = cv.clientHeight || 480;
    ctx.clearRect(0, 0, W, H);

    renderUnitAuras(ctx, ts);

    /* 1. 天降镇压气柱（律道 / 狂锯 / 万狼嚎） */
    for (let i = pillars.length - 1; i >= 0; i--) {
      const pl = pillars[i];
      if (dt > 0) pl.life -= dt;
      if (pl.life <= 0) { pillars.splice(i, 1); continue; }
      const prog = 1 - pl.life / pl.maxLife;
      const alpha = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      const curW = pl.width * (prog < 0.25 ? (0.55 + prog * 2.2) : (1.1 - prog * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createLinearGradient(pl.x - curW / 2, 0, pl.x + curW / 2, 0);
      g.addColorStop(0, 'rgba(20,16,14,0)');
      g.addColorStop(0.22, 'rgba(20,16,14,0.78)');
      g.addColorStop(0.45, pl.color);
      g.addColorStop(0.5, '#fff4d6');
      g.addColorStop(0.55, pl.color);
      g.addColorStop(0.78, 'rgba(20,16,14,0.78)');
      g.addColorStop(1, 'rgba(20,16,14,0)');
      ctx.fillStyle = g;
      ctx.fillRect(pl.x - curW / 2, 0, curW, pl.y + 68);
      ctx.restore();
    }

    /* 2. 道途分化弹道与近身残影（彻底消灭通用 6px 彩球！） */
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (dt > 0) p.t += dt / p.dur;
      const u = Math.min(1, p.t);

      if (p.style === 'melee') {
        /* 近身武夫/力道猛兽突进残影：水墨风压长拖尾，绝不飞彩球 */
        const fade = u < 0.55 ? (u / 0.55) : Math.max(0, (1 - u) / 0.45);
        ctx.save();
        ctx.globalAlpha = fade * 0.82;
        p.streaks.forEach((st, idx) => {
          const su = Math.max(0, Math.min(1, (u - st.delay) / 0.65));
          const sx0 = p.p0.x + (p.p2.x - p.p0.x) * Math.max(0, su - 0.52);
          const sx1 = p.p0.x + (p.p2.x - p.p0.x) * su;
          const sy = p.p0.y + (p.p2.y - p.p0.y) * su + st.yOff;
          const g = ctx.createLinearGradient(sx0, sy, sx1, sy);
          g.addColorStop(0, 'rgba(20,16,14,0)');
          g.addColorStop(0.65, idx % 2 === 0 ? 'rgba(26,21,17,0.85)' : `${p.color}bb`);
          g.addColorStop(1, '#f4e0b6');
          ctx.strokeStyle = g;
          ctx.lineWidth = (p.heavy ? 8 : 5) - idx * 0.6;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(sx0, sy);
          ctx.lineTo(sx1, sy);
          ctx.stroke();
        });
        ctx.restore();
      } else {
        const x = (1 - u) * (1 - u) * p.p0.x + 2 * (1 - u) * u * p.p1.x + u * u * p.p2.x;
        const y = (1 - u) * (1 - u) * p.p0.y + 2 * (1 - u) * u * p.p1.y + u * u * p.p2.y;
        const tx = 2 * (1 - u) * (p.p1.x - p.p0.x) + 2 * u * (p.p2.x - p.p1.x);
        const ty = 2 * (1 - u) * (p.p1.y - p.p0.y) + 2 * u * (p.p2.y - p.p1.y);
        const ang = Math.atan2(ty, tx);

        if (dt > 0) {
          p.trail.push({ x, y });
          if (p.trail.length > 14) p.trail.shift();
          if (p.style === 'blood' && Math.random() < 0.55) {
            particles.push({
              x, y, vx: -tx * 0.08 + (Math.random() - 0.5) * 35, vy: 20 + Math.random() * 45,
              r: 3.5 + Math.random() * 4, color: Math.random() < 0.35 ? '#3b0908' : p.color,
              shape: 'droplet', life: 0.22, maxLife: 0.22, gravity: 180,
            });
          } else if (p.style === 'miasma' && Math.random() < 0.45) {
            particles.push({
              x, y, vx: (Math.random() - 0.5) * 28, vy: -18 - Math.random() * 24,
              r: 9 + Math.random() * 10, color: Math.random() < 0.4 ? '#1b2c25' : p.color,
              shape: 'mist', life: 0.34, maxLife: 0.34, gravity: -20,
            });
          }
        }

        if (p.style === 'crescent') {
          /* 月道 / 剑道：弯月寒刃弧光 + 渐细锋芒残影 */
          if (p.trail.length > 2) {
            drawTaperedRibbon(ctx, p.trail, p.heavy ? 12 : 8, 'rgba(18, 22, 24, 0.58)');
            drawTaperedRibbon(ctx, p.trail, p.heavy ? 6.5 : 4.2, p.color);
          }
          const sz = p.heavy ? 44 : 32;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(sz * 0.48, 0);
          ctx.quadraticCurveTo(sz * 0.05, -sz * 0.88, -sz * 0.46, -sz * 0.72);
          ctx.quadraticCurveTo(sz * 0.04, -sz * 0.12, -sz * 0.08, 0);
          ctx.quadraticCurveTo(sz * 0.04, sz * 0.12, -sz * 0.46, sz * 0.72);
          ctx.quadraticCurveTo(sz * 0.05, sz * 0.88, sz * 0.48, 0);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(18, 16, 15, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.fill();
          /* 内缘冷白刃锋 */
          ctx.beginPath();
          ctx.moveTo(sz * 0.44, 0);
          ctx.quadraticCurveTo(sz * 0.12, -sz * 0.62, -sz * 0.32, -sz * 0.62);
          ctx.quadraticCurveTo(sz * 0.16, 0, -sz * 0.32, sz * 0.62);
          ctx.quadraticCurveTo(sz * 0.12, sz * 0.62, sz * 0.44, 0);
          ctx.fillStyle = '#f2ffff';
          ctx.fill();
          ctx.restore();
        } else if (p.style === 'blood') {
          /* 血道：泼墨血刃长锋 + 飞溅血滴 */
          if (p.trail.length > 2) {
            drawTaperedRibbon(ctx, p.trail, p.heavy ? 14 : 9.5, 'rgba(42, 8, 8, 0.82)');
            drawTaperedRibbon(ctx, p.trail, p.heavy ? 7 : 4.5, p.color);
          }
          const sz = p.heavy ? 42 : 30;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(sz * 0.85, 0);
          ctx.lineTo(-sz * 0.18, -sz * 0.34);
          ctx.lineTo(-sz * 0.55, -sz * 0.14);
          ctx.lineTo(-sz * 0.32, 0);
          ctx.lineTo(-sz * 0.60, sz * 0.20);
          ctx.lineTo(-sz * 0.14, sz * 0.30);
          ctx.closePath();
          ctx.fillStyle = '#360707';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = p.color;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sz * 0.72, 0);
          ctx.lineTo(-sz * 0.20, -sz * 0.12);
          ctx.lineTo(-sz * 0.20, sz * 0.12);
          ctx.closePath();
          ctx.fillStyle = '#f49a86';
          ctx.fill();
          ctx.restore();
        } else if (p.style === 'ice') {
          /* 冰道：多棱冰锥齐射 */
          p.shards.forEach((sh) => {
            const su = Math.max(0, Math.min(1, (u - sh.lag) / (1 - sh.lag * 0.6)));
            if (su <= 0) return;
            const sx = (1 - su) * (1 - su) * p.p0.x + 2 * (1 - su) * su * p.p1.x + su * su * p.p2.x;
            const sy = (1 - su) * (1 - su) * p.p0.y + 2 * (1 - su) * su * p.p1.y + su * su * p.p2.y + sh.yOff;
            const sz = (p.heavy ? 32 : 24) * sh.scale;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(sz * 0.9, 0);
            ctx.lineTo(sz * 0.05, -sz * 0.28);
            ctx.lineTo(-sz * 0.75, 0);
            ctx.lineTo(sz * 0.05, sz * 0.28);
            ctx.closePath();
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#1b3540';
            ctx.lineWidth = 1.8;
            ctx.fill();
            ctx.stroke();
            /* 亮晶棱面 */
            ctx.beginPath();
            ctx.moveTo(sz * 0.85, 0);
            ctx.lineTo(sz * 0.05, -sz * 0.24);
            ctx.lineTo(-sz * 0.65, 0);
            ctx.closePath();
            ctx.fillStyle = '#ecfcff';
            ctx.globalAlpha = 0.78;
            ctx.fill();
            ctx.restore();
          });
        } else if (p.style === 'miasma') {
          /* 毒道 / 暗道 / 尸魂：翻涌墨绿毒瘴卷须 + 细骨毒针 */
          if (p.trail.length > 2) {
            ctx.save();
            for (let s = 0; s < 3; s++) {
              ctx.beginPath();
              p.trail.forEach((pt, idx) => {
                const wave = Math.sin(idx * 0.75 + p.seed + s * 2.1) * (4 + idx * 0.55);
                const wx = pt.x;
                const wy = pt.y + wave;
                if (idx === 0) ctx.moveTo(wx, wy);
                else ctx.lineTo(wx, wy);
              });
              ctx.strokeStyle = s === 0 ? 'rgba(20, 32, 28, 0.82)' : p.color;
              ctx.lineWidth = s === 0 ? 7 : 2.6;
              ctx.globalAlpha = s === 0 ? 0.75 : 0.85;
              ctx.lineCap = 'round';
              ctx.stroke();
            }
            ctx.restore();
          }
          /* 毒针尖锋 */
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(-14, -4.5);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-14, 4.5);
          ctx.closePath();
          ctx.fillStyle = '#d4f0df';
          ctx.strokeStyle = '#17251f';
          ctx.lineWidth = 1.6;
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      if (dt > 0 && !p.fired && p.t >= p.hitAt) {
        p.fired = true;
        const cb = p.onHit;
        if (cb) cb();
      }
      if (dt > 0 && p.t >= 1) {
        projectiles.splice(i, 1);
      }
    }

    /* 3. 多段折线分叉电弧（雷道 / 破招 [Q]） */
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      if (dt > 0) {
        b.life -= dt;
        b.reseedCd -= dt;
        if (b.reseedCd <= 0 && b.life > 0.04) {
          b.reseedCd = 0.045;
          b.mainPts = buildLightningPoints(b.p0, b.p2, b.heavy ? 11 : 8, b.heavy ? 32 : 22);
        }
      }
      if (b.life <= 0) { bolts.splice(i, 1); continue; }
      const alpha = Math.min(1, (b.life / b.maxLife) * 1.35);
      const drawPoly = (pts, w, col, a) => {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
        ctx.restore();
      };
      drawPoly(b.mainPts, b.heavy ? 11 : 8, 'rgba(22, 18, 14, 0.85)', alpha * 0.85);
      drawPoly(b.mainPts, b.heavy ? 5.5 : 3.8, b.color, alpha);
      drawPoly(b.mainPts, b.heavy ? 2.2 : 1.5, '#fffce8', alpha);
      b.forks.forEach((fk) => {
        drawPoly(fk, 3.2, b.color, alpha * 0.8);
        drawPoly(fk, 1.1, '#fffce8', alpha * 0.85);
      });
    }

    /* 4. 命中水墨贴图底层 */
    for (let i = impacts.length - 1; i >= 0; i--) {
      const im = impacts[i];
      if (dt > 0) im.life -= dt;
      if (im.life <= 0) { impacts.splice(i, 1); continue; }
      const prog = 1 - im.life / im.maxLife, img = vfxImgs[im.key];
      if (img && img.complete && img.naturalWidth > 0) {
        const sz = (148 + prog * 56) * im.scale;
        ctx.save(); ctx.globalAlpha = (prog < 0.25 ? prog / 0.25 : (1 - prog) / 0.75) * 0.86;
        ctx.translate(im.x, im.y); ctx.rotate(im.rot); ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz); ctx.restore();
      }
    }

    /* 5. 环形气浪冲击波 */
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      if (dt > 0) sw.life -= dt;
      if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
      const prog = 1 - sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - prog, 3);
      const r = sw.r0 + (sw.maxR - sw.r0) * ease;
      const alpha = Math.max(0, 1 - prog);
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.scale(1, sw.flatY);
      ctx.globalAlpha = alpha * 0.88;
      ctx.strokeStyle = sw.inkColor;
      ctx.lineWidth = sw.width * (1 - prog * 0.55) + 3;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1.2, sw.width * (1 - prog * 0.65));
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      if (sw.ringCount >= 2 && r > 22) {
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = '#f8e6bd';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    /* 6. 刀芒斩痕 / 泼墨血痕 / 冰晶星爆 */
    for (let i = slashes.length - 1; i >= 0; i--) {
      const sl = slashes[i];
      if (dt > 0) sl.life -= dt;
      if (sl.life <= 0) { slashes.splice(i, 1); continue; }
      const prog = 1 - sl.life / sl.maxLife;
      const alpha = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      const len = sl.size * (0.72 + prog * 0.45);
      const drawCut = (angle, w) => {
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.quadraticCurveTo(0, -w, len, 0);
        ctx.quadraticCurveTo(0, w * 0.35, -len, 0);
        ctx.closePath();
        ctx.fillStyle = sl.color;
        ctx.strokeStyle = 'rgba(18, 14, 12, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-len * 0.78, 0);
        ctx.quadraticCurveTo(0, -w * 0.35, len * 0.78, 0);
        ctx.quadraticCurveTo(0, w * 0.12, -len * 0.78, 0);
        ctx.fillStyle = sl.kind === 'blood' ? '#f7b29e' : '#f4ffff';
        ctx.fill();
        ctx.restore();
      };
      if (sl.kind === 'cross') {
        drawCut(sl.ang, 12);
        drawCut(sl.ang + Math.PI * 0.52, 10);
      } else if (sl.kind === 'frost_star') {
        for (let k = 0; k < 6; k++) drawCut(sl.ang + (Math.PI * k) / 3, 7);
      } else {
        drawCut(sl.ang, sl.kind === 'blood' ? 16 : 11);
      }
    }

    /* 7. 笔触微粒（刀芒/冰棱/血滴/墨雾，零单调圆点彩屑） */
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      if (dt > 0) {
        pt.life -= dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (typeof pt.gravity === 'number' ? pt.gravity : 90) * dt;
        if (pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
      }
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'streak') {
        const ang = Math.atan2(pt.vy, pt.vx);
        const len = pt.r * (0.6 + alpha * 0.6);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len * 0.5, 0); ctx.stroke();
      } else if (pt.shape === 'diamond') {
        const s = pt.r * (0.6 + alpha * 0.5);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.5); ctx.lineTo(s * 0.55, 0); ctx.lineTo(0, s * 1.5); ctx.lineTo(-s * 0.55, 0);
        ctx.closePath(); ctx.fill();
      } else if (pt.shape === 'droplet') {
        const ang = Math.atan2(pt.vy, pt.vx);
        const s = pt.r * (0.55 + alpha * 0.55);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(s * 1.4, 0);
        ctx.quadraticCurveTo(0, -s * 0.55, -s * 1.2, 0);
        ctx.quadraticCurveTo(0, s * 0.55, s * 1.4, 0);
        ctx.closePath(); ctx.fill();
      } else if (pt.shape === 'shard') {
        const s = pt.r * (0.65 + alpha * 0.45);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = 'rgba(22, 42, 52, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s * 1.2, 0); ctx.lineTo(-s * 0.4, -s * 0.65); ctx.lineTo(-s * 0.9, s * 0.45);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (pt.shape === 'mist') {
        const rad = pt.r * (1.45 - alpha * 0.45);
        const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, rad);
        g.addColorStop(0, pt.color);
        g.addColorStop(1, 'rgba(18, 26, 22, 0)');
        ctx.globalAlpha = alpha * 0.52;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.moveTo(pt.x, pt.y - pt.r); ctx.lineTo(pt.x + pt.r, pt.y); ctx.lineTo(pt.x, pt.y + pt.r); ctx.lineTo(pt.x - pt.r, pt.y); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    /* 8. 飘字 */
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      if (dt > 0) {
        f.life -= dt;
        f.y += f.vy * dt; f.vy *= 0.96;
      }
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = `900 ${f.big ? 24 : 16}px "Songti SC", "SimSun", serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18,14,12,0.92)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.restore();
    }
  }

  function renderMiniSea(ts) {
    const cv = $('cb-sea-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const ratio = active ? Math.max(0, Math.min(1, active.hero.ess / active.hero.maxEss)) : 1;
    const W = cv.width, H = cv.height, t = ts * 0.0014;
    ctx.fillStyle = '#181411'; ctx.fillRect(0, 0, W, H);
    const by = H * (1 - ratio * 0.84) - 4;
    ctx.fillStyle = ratio < 0.22 ? '#8f3028' : '#3d7c86';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 5) ctx.lineTo(x, by + Math.sin(x * 0.05 + t * 2.2) * 5);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }

  function syncUI() {
    if (!active) return;
    const h = active.hero, e = active.enemy;
    const lockAction = paused || active.over || cutInTimer > 0;

    const upd = (side, u) => {
      const hpBar = $(`cb-${side}-hp`);
      const shBar = $(`cb-${side}-sh`);
      const hpTxt = $(`cb-${side}-hp-t`);
      const essBar = $(`cb-${side}-ess`);
      const essTxt = $(`cb-${side}-ess-t`);
      const wrap = $(`cb-${side}-wrap`);
      const stBox = $(`cb-${side}-statuses`);
      if (hpBar) hpBar.style.width = `${(u.hp / u.maxHp) * 100}%`;
      if (shBar) shBar.style.width = `${Math.min(100, (u.shield / u.maxHp) * 100)}%`;
      if (hpTxt) hpTxt.textContent = `${Math.ceil(u.hp)} / ${u.maxHp}${u.shield > 0 ? ` +${Math.ceil(u.shield)}盾` : ''}`;
      if (essBar) essBar.style.width = `${(u.ess / u.maxEss) * 100}%`;
      if (essTxt) essTxt.textContent = `${Math.floor(u.ess)} / ${u.maxEss}`;
      if (wrap) {
        wrap.classList.toggle('has-shield', u.shield > 0);
        if (side === 'enemy') {
          wrap.style.opacity = u.stealthTimer > 0 ? '0.38' : '';
        }
      }
      if (stBox) {
        let chips = Object.entries(u.statuses).map(([k, rem]) => `<span class="status-chip"><img src="${STATUS_META[k].img}" alt="" />${STATUS_META[k].name} ${rem.toFixed(0)}s</span>`).join('');
        if (u.stunTimer > 0) chips += `<span class="status-chip">眩晕 ${u.stunTimer.toFixed(1)}s</span>`;
        if (side === 'hero') {
          if (u.hungerDays >= 3) chips += '<span class="status-chip">极饥 -35%</span>';
          else if (u.hungerDays === 2) chips += '<span class="status-chip">中饥 -24%</span>';
          else if (u.hungerDays === 1) chips += '<span class="status-chip">轻饥 -12%</span>';
          if (u.blockTimer > 0) chips += `<span class="status-chip">格挡 ${u.blockTimer.toFixed(1)}s</span>`;
          if (u.evadeTimer > 0) chips += `<span class="status-chip">电闪 ${u.evadeTimer.toFixed(1)}s</span>`;
          if (u.frostStacks > 0) chips += `<span class="status-chip">寒霜 ${u.frostStacks}/3</span>`;
        } else {
          if (u.phaseShiftDone) chips += `<span class="status-chip">${u.surgeBadge || '杀意炽盛'}</span>`;
          if (u.stealthTimer > 0) chips += `<span class="status-chip">隐匿 ${u.stealthTimer.toFixed(1)}s</span>`;
          if (u.counterTimer > 0) chips += `<span class="status-chip">反震 ${u.counterTimer.toFixed(1)}s</span>`;
          if (u.frenzyTimer > 0) chips += `<span class="status-chip">疾势 ${u.frenzyTimer.toFixed(1)}s</span>`;
        }
        stBox.innerHTML = chips;
      }
    };
    upd('hero', h); upd('enemy', e);

    const apPct = $('cb-ap-pct');
    if (apPct) apPct.textContent = `${Math.round((h.ess / h.maxEss) * 100)}%`;
    const stoneCost = 8 * h.rank;
    const cb = $('cb-crush-btn');
    if (cb) cb.disabled = h.crushLeft <= 0 || h.gameStones < stoneCost || lockAction;
    const ct = $('cb-crush-txt');
    if (ct) ct.textContent = `${h.crushLeft}/${h.crushMax}`;

    h.slots.forEach((sl, i) => {
      const card = document.querySelector(`.gu-slot[data-cbs="${i}"]`);
      const veil = $(`cb-cd-${i}`);
      if (!card || !veil) return;
      const sealed = sl.sealTimer > 0;
      const dis = sl.locked || sealed || sl.cdLeft > 0 || lockAction;
      card.disabled = sl.locked || sealed || lockAction;
      card.classList.toggle('locked', sl.locked || sealed);
      card.classList.toggle('next-up', i === h.rotIdx && !lockAction && !sl.locked && !sealed);
      card.classList.toggle('on-cd', sl.cdLeft > 0);
      card.setAttribute('aria-disabled', String(dis));
      veil.style.height = (sl.locked || sealed) ? '100%' : sl.cdLeft > 0 ? `${(sl.cdLeft / sl.maxCd) * 100}%` : '0%';
      veil.textContent = sl.locked ? '锁' : sealed ? `封 ${sl.sealTimer.toFixed(1)}` : sl.cdLeft > 0 ? sl.cdLeft.toFixed(1) : '';
    });

    const tele = $('cb-telegraph');
    if (tele) tele.classList.toggle('charging', e.charging);
    const stunned = e.stunTimer > 0;
    const nextSkill = e.charging && e.chargeSkill ? e.chargeSkill : (e.pendingSkill || e.skills[e.skillIdx % e.skills.length]);
    const tn = $('cb-tele-name');
    if (tn) tn.textContent = paused ? '斗法已暂停' : stunned ? '反噬 · 眩晕易伤' : e.charging ? `${nextSkill.name}蓄势 · Q 破招` : `将出 · ${nextSkill.name}`;
    const tc = $('cb-tele-cd');
    if (tc) tc.textContent = `${(stunned ? e.stunTimer : Math.max(0, e.actTimer)).toFixed(1)}s`;
    const tf = $('cb-tele-fill');
    if (tf) tf.style.width = `${Math.max(0, Math.min(100, (stunned ? e.stunTimer / STUN_DUR : 1 - e.actTimer / Math.max(0.1, e.actMax)) * 100))}%`;

    const ib = $('cb-interrupt');
    const canBreakSpecial = e.charging || e.stealthTimer > 0 || e.counterTimer > 0;
    if (ib) {
      ib.disabled = h.interruptCd > 0 || lockAction;
      ib.classList.toggle('interrupt-alert', canBreakSpecial && h.interruptCd <= 0 && !lockAction);
      ib.style.setProperty('--cb-recovery', `${(1 - h.interruptCd / INTERRUPT_CD) * 100}%`);
    }
    const ic = $('cb-int-cd');
    if (ic) ic.textContent = h.interruptCd > 0 ? `${h.interruptCd.toFixed(1)}s` : (e.charging ? '可断' : (e.stealthTimer > 0 ? '破隐' : e.counterTimer > 0 ? '破反' : '就绪'));

    const sb = $('cb-shield');
    if (sb) {
      sb.disabled = h.shieldCd > 0 || h.ess < 14 || lockAction;
      sb.classList.toggle('is-charge-alert', e.charging && h.shieldCd <= 0 && h.ess >= 14 && !lockAction);
      sb.style.setProperty('--cb-recovery', `${(1 - h.shieldCd / SHIELD_CD) * 100}%`);
    }
    const sc = $('cb-sh-cd');
    if (sc) sc.textContent = h.shieldCd > 0 ? `${h.shieldCd.toFixed(1)}s` : (h.ess < 14 ? '缺元' : '就绪');

    const kb = $('cb-km');
    if (kb) {
      kb.disabled = h.kmGauge < 100 || lockAction;
      kb.classList.toggle('km-ready', h.kmGauge >= 100 && !lockAction);
    }
    const kp = $('cb-km-pct');
    if (kp) kp.textContent = `${Math.round(h.kmGauge)}%`;
    const kf = $('cb-km-fill');
    if (kf) kf.style.width = `${h.kmGauge}%`;
  }

  function loop(ts) {
    if (!active) return;
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    if (!paused) {
      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - rawDt);
      } else if (cutInTimer > 0) {
        cutInTimer = Math.max(0, cutInTimer - rawDt);
        if (cutInTimer <= 0) finishCutIn();
      } else if (!active.over) {
        step(rawDt * speedMult);
      }
    }
    renderVfx(paused ? 0 : rawDt * (hitStop > 0 ? 0.15 : 1), ts);
    if (!paused) renderMiniSea(ts);
    syncUI();
    rafId = requestAnimationFrame(loop);
  }

  function syncPlaybackControls() {
    function setPressed(button, pressed) {
      if (!button) return;
      button.classList.toggle('active', pressed);
      button.setAttribute('aria-pressed', String(pressed));
    }
    const pBtn = $('cb-pause');
    if (pBtn) pBtn.textContent = paused ? '继续' : '暂停';
    setPressed(pBtn, paused);
    setPressed($('cb-auto'), autoCast);
    document.querySelectorAll('[data-cbspd]').forEach((button) => {
      setPressed(button, Number(button.dataset.cbspd) === speedMult);
    });
    const logEl = $('cb-mini-log');
    if (logEl && active) {
      logEl.textContent = paused ? '斗法已暂停 · 按空格或点击继续恢复' : (active.lastLog || '斗法进行中');
    }
  }

  function pulseCombatKey(el, denied = false) {
    if (!el || !el.classList) return;
    const cls = denied ? 'ux-key-deny' : 'ux-key-pulse';
    el.classList.remove('ux-key-pulse', 'ux-key-deny');
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 180);
  }

  function wireControlsOnce() {
    if (wired) return;
    wired = true;
    const pauseBtn = $('cb-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', () => { pauseBtn.blur(); paused = !paused; syncPlaybackControls(); syncUI(); });
    document.querySelectorAll('[data-cbspd]').forEach((b) => b.addEventListener('click', () => {
      b.blur();
      speedMult = Number(b.dataset.cbspd);
      syncPlaybackControls();
    }));
    const autoBtn = $('cb-auto');
    if (autoBtn) autoBtn.addEventListener('click', () => { autoBtn.blur(); autoCast = !autoCast; syncPlaybackControls(); });
    const fleeBtn = $('cb-flee');
    if (fleeBtn) fleeBtn.addEventListener('click', () => { fleeBtn.blur(); conclude('flee'); });
    const intBtn = $('cb-interrupt');
    if (intBtn) intBtn.addEventListener('click', () => { intBtn.blur(); doInterrupt(); });
    const shBtn = $('cb-shield');
    if (shBtn) shBtn.addEventListener('click', () => { shBtn.blur(); doQuickShield(); });
    const crBtn = $('cb-crush-btn');
    if (crBtn) crBtn.addEventListener('click', () => { crBtn.blur(); doCrushStone(); });
    const kmBtn = $('cb-km');
    if (kmBtn) kmBtn.addEventListener('click', () => { kmBtn.blur(); doKillerMove(); });

    window.addEventListener('resize', () => { if (active) resizeCanvas(); });
    window.addEventListener('keydown', (ev) => {
      if (!active || active.over) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.code === 'Space' || ev.key === ' ') {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.repeat) return;
        paused = !paused;
        syncPlaybackControls();
        syncUI();
        pulseCombatKey($('cb-pause'), false);
        return;
      }
      const k = ev.key.toLowerCase();
      if (k === 'a') {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.repeat) return;
        autoCast = !autoCast;
        syncPlaybackControls();
        pulseCombatKey($('cb-auto'), false);
        return;
      }
      /* 暂停期间彻底锁死一切斗法技能快捷键，杜绝白嫖输出 */
      if (paused || cutInTimer > 0) return;
      if (ev.repeat) return;
      if (k === 'q') {
        ev.preventDefault(); ev.stopPropagation();
        pulseCombatKey($('cb-interrupt'), !doInterrupt());
      } else if (k === 'w') {
        ev.preventDefault(); ev.stopPropagation();
        pulseCombatKey($('cb-shield'), !doQuickShield());
      } else if (k === 'e') {
        ev.preventDefault(); ev.stopPropagation();
        pulseCombatKey($('cb-crush-btn'), !doCrushStone());
      } else if (k === 'r') {
        ev.preventDefault(); ev.stopPropagation();
        pulseCombatKey($('cb-km'), !doKillerMove());
      } else if (k >= '1' && k <= '5') {
        ev.preventDefault(); ev.stopPropagation();
        const idx = Number(k) - 1;
        const ok = castSlot(idx, true);
        const slotEl = $('cb-rot-slots')?.children[idx] || null;
        pulseCombatKey(slotEl, !ok);
      }
    });
  }

  function start(gameState, enemyId, onFinish) {
    wireControlsOnce();
    const enemyDef = (D.resolveEnemy ? D.resolveEnemy(enemyId) : null) || D.ENEMIES[enemyId];
    if (!enemyDef) {
      if (onFinish) onFinish({ outcome: 'flee', enemyId, heroHp: Math.max(1, Math.round(gameState.hp || 1)), heroMaxHp: gameState.maxHp, heroEss: 0, heroMaxEss: 86, stonesSpent: 0, elapsed: 0 });
      return;
    }
    const origin = D.ORIGINS.find((o) => o.id === gameState.originId) || D.ORIGINS[0];
    const rkDef = D.RANKS[gameState.rank] || D.RANKS[1];
    const aptDef = D.APTITUDES[gameState.apt] || D.APTITUDES.C;
    const legacyMap = D.LEGACY_GU_MAP || {};
    const equipIds = (gameState.equippedGu || [])
      .map((id) => legacyMap[id] || id)
      .filter((id) => D.GU_DB[id] && !D.GU_DB[id].dormant);
    if (equipIds.length === 0) equipIds.push('moonlight');

    const syn = D.resolveSynergy ? D.resolveSynergy(equipIds, gameState.rank, gameState.preferredSynergy || null) : null;
    const km = syn ? syn.km : (KILLER_MOVES_BY_RANK[gameState.rank] || KILLER_MOVES_BY_RANK[1]);

    projectiles = []; impacts = []; particles = []; floats = [];
    shockwaves = []; slashes = []; bolts = []; pillars = [];
    floatTrack.hero.lastMs = 0; floatTrack.hero.slot = 0;
    floatTrack.enemy.lastMs = 0; floatTrack.enemy.slot = 0;
    hitStop = 0; cutInTimer = 0; cutInOnDone = null; paused = false; lastTs = 0;
    speedMult = defaultSpeedPref || 1;
    syncPlaybackControls();

    const hardMult = gameState.difficulty === 'hard' ? 1.25 : 1.0;
    const scaledEnemyHp = Math.round(enemyDef.hp * hardMult);
    const feedMult = 1 + (gameState.guFeedBonus || 0);

    /* 连续挨饿 3 阶惩罚（0/1/2/3+） */
    const hungerDays = typeof gameState.hungerDays === 'number'
      ? Math.max(0, gameState.hungerDays)
      : (gameState.guHungry ? 1 : 0);
    const hungerDmgMult = [1.0, 0.88, 0.76, 0.65][Math.min(3, hungerDays)];
    const hungerRegenMult = [1.0, 0.90, 0.80, 0.70][Math.min(3, hungerDays)];

    const cdMult = (syn && syn.id === 'thunder_moon') ? 0.80 : 1.0;
    const heroMaxEss = Math.round(rkDef.maxEss * (aptDef.essMult || 1));
    const heroRegen = Number((rkDef.regen * (aptDef.regenMult || 1) * feedMult * hungerRegenMult).toFixed(2));
    const heroDmgMult = (origin.bonus.dmgMult || 1.0) * (aptDef.dmgBonus || 1.0) * feedMult * hungerDmgMult;
    const isBai = enemyDef.id === 'bai_ningbing' || enemyDef.id === 'bai_ningbing_mid';
    const scoutShield = (isBai && gameState.flags && (gameState.flags.scouted_bai || gameState.flags.bai_saw_flaw)) ? 130 : 0;
    const injuredMap = gameState.guInjured || {};

    /* 找出战槽中最高转 1 格，用于中饥 (+30% CD) 与极饥 (锁槽，至少留 1 槽) */
    let highestSlotIdx = -1;
    let highestRank = -1;
    equipIds.forEach((id, i) => {
      const r = D.GU_DB[id].rank || 1;
      if (r > highestRank) { highestRank = r; highestSlotIdx = i; }
    });

    const slots = equipIds.map((id, i) => {
      const baseCd = D.GU_DB[id].cd * cdMult;
      const hungrySlow = hungerDays === 2 && i === highestSlotIdx;
      const locked = hungerDays >= 3 && equipIds.length > 1 && i === highestSlotIdx;
      const maxCd = Number((baseCd * (hungrySlow ? 1.30 : 1.0)).toFixed(2));
      return {
        id,
        cdLeft: 0,
        maxCd,
        hungrySlow,
        locked,
        sealTimer: 0,
        injured: Boolean(injuredMap[id] && injuredMap[id] > 0),
      };
    });

    const crushMax = (enemyDef.rank >= 5 || enemyDef.isBloodSkullBoss) ? 3 : 2;
    const startShieldCap = Math.round(gameState.maxHp * 0.45);
    const startShield = Math.min(startShieldCap, (gameState.startShieldBonus || 0) + scoutShield);
    const enemyAI = resolveEnemyAI(enemyDef);

    if (window.GzrAudio && window.GzrAudio.setMood) {
      window.GzrAudio.setMood('combat', { enemyId: enemyDef.id, tier: enemyDef.audioTier });
    }

    active = {
      over: false,
      elapsed: 0,
      onFinish,
      timers: [],
      calloutTimers: { hero: 0, enemy: 0 },
      reactionTimer: 0,
      lastLog: '斗法开始',
      hero: {
        name: gameState.heroName, rank: gameState.rank,
        img: origin.img, damagedImg: origin.damagedImg, transformed: false,
        hp: Math.max(40, gameState.hp), maxHp: gameState.maxHp,
        ess: heroMaxEss, maxEss: heroMaxEss, essRegen: heroRegen,
        shield: startShield,
        statuses: {}, dotTimers: { bleed: 0, poison: 0 }, reactCd: {},
        dmgMult: heroDmgMult, synergy: syn, synCounter: 0,
        boarStrengthMark: Boolean(gameState.flags && gameState.flags.boar_strength_mark),
        hungerDays, blockTimer: 0, evadeTimer: 0, frostStacks: 0,
        slots, rotIdx: 0, globalCd: 0.65,
        interruptCd: 0, shieldCd: 0, kmGauge: 15, km,
        crushLeft: crushMax, crushMax, gameStones: gameState.stones, stonesSpent: 0,
      },
      enemy: {
        ...enemyDef,
        ai: enemyAI,
        hp: scaledEnemyHp, maxHp: scaledEnemyHp,
        ess: enemyDef.ess, maxEss: enemyDef.ess,
        shield: 0,
        statuses: {}, dotTimers: { bleed: 0, poison: 0 }, reactCd: {},
        transformed: false, phaseShiftDone: false, secondShiftDone: false, phase2Triggered: false,
        surgeBadge: enemyAI.surgeBadge,
        cdSpeedMult: 1.0,
        stealthTimer: 0, counterTimer: 0, frenzyTimer: 0,
        skillIdx: 0, lastSkillName: '', turnsSinceCharge: 1, turnsSinceShield: 1,
        pendingSkill: null,
        actTimer: 1.75, actMax: 2.35,
        charging: false, chargeSkill: null, stunTimer: 0,
      },
    };
    active.enemy.pendingSkill = selectNextEnemySkill(active.enemy, active.hero);
    gameState.startShieldBonus = 0;

    const setElText = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    const setElSrc = (id, src) => { const el = $(id); if (el) el.src = src; };
    setElText('cb-heading', `斗法 · ${active.hero.name} 对阵 ${enemyDef.name}`);
    setElSrc('cb-stage-bg', enemyDef.stage);
    setElText('cb-stage-badge', enemyDef.stageName);

    const combatEnemyId = enemyDef.id || enemyId || '';
    const enemyArtWrap = $('cb-enemy-wrap');
    if (enemyArtWrap) enemyArtWrap.dataset.enemyId = combatEnemyId;

    applyFighterArt('hero', origin.img, '', true);
    setElText('cb-hero-title', syn ? `${rkDef.short} · ${syn.short}` : rkDef.short);
    setElText('cb-hero-name', active.hero.name);

    applyFighterArt('enemy', enemyDef.img, combatEnemyId, true);
    setElText('cb-enemy-title', enemyDef.title);
    setElText('cb-enemy-name', enemyDef.name);
    setElText('cb-enemy-ess-label', enemyDef.isCultivator ? '真元' : (enemyDef.enemyKind === 'mortal' ? '气力' : '凶劲'));

    for (const frameId of ['cb-hero-frame', 'cb-enemy-frame']) {
      const frame = $(frameId);
      if (frame) frame.hidden = true;
    }

    setElText('cb-km-label', km.shortName || '杀招');
    if ($('cb-km')) $('cb-km').title = syn ? `R · ${km.name}（${syn.name}：${syn.passive}）` : `R · ${km.name}`;
    if ($('cb-crush-btn')) $('cb-crush-btn').title = `E · 每次消耗 ${8 * gameState.rank} 元石，回复半数真元并重置轮转（限 ${crushMax} 次）`;

    const hungerTag = hungerDays >= 3 ? '群蛊极饥（-35%伤 · 锁最高槽）'
      : hungerDays === 2 ? '群蛊中饥（-24%伤 · 最高蛊慢30%）'
      : hungerDays === 1 ? '群蛊轻饥（-12%伤）' : '';
    if (syn && hungerTag) setMiniLog(`共鸣【${syn.name}】· ${hungerTag}`);
    else if (syn) setMiniLog(`共鸣【${syn.name}】· ${syn.passive}`);
    else if (hungerTag) setMiniLog(`空窍${hungerTag}`);
    else if (enemyDef.id === 'gao_wan') setMiniLog('首战指引：敌方红条蓄力时按 [Q] 破招打断或 [W] 瞬盾硬抗 · [Space] 可随时暂停');
    else setMiniLog('斗法开始');

    renderSlotsDOM();
    const modal = $('combat-modal');
    if (modal) modal.classList.add('open');
    const stage = $('cb-stage');
    if (stage) stage.focus({ preventScroll: true });
    resizeCanvas();
    syncUI();
    if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(loop);
  }

  return {
    start,
    setPrefs,
    KILLER_MOVES_BY_RANK,
    /* 供无头测试与调试只读接口 */
    _debug: {
      step,
      renderVfx,
      castSlot,
      doInterrupt,
      doQuickShield,
      doCrushStone,
      doKillerMove,
      resolveAttackStyle,
      resolveEnemyAI,
      setPaused: (v) => { paused = Boolean(v); syncPlaybackControls(); syncUI(); },
      isPaused: () => paused,
      getActive: () => active,
      getProjectiles: () => projectiles,
      getVfxState: () => ({
        projectiles: projectiles.length,
        shockwaves: shockwaves.length,
        slashes: slashes.length,
        bolts: bolts.length,
        pillars: pillars.length,
        particles: particles.length,
      }),
      advanceFrame: (dtSec) => {
        if (!active) return;
        if (!paused) {
          if (hitStop > 0) hitStop = Math.max(0, hitStop - dtSec);
          else if (cutInTimer > 0) {
            cutInTimer = Math.max(0, cutInTimer - dtSec);
            if (cutInTimer <= 0) finishCutIn();
          } else if (!active.over) {
            step(dtSec * speedMult);
          }
        }
        renderVfx(paused ? 0 : dtSec * (hitStop > 0 ? 0.15 : 1));
      },
    },
  };
})();
