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
  let wired = false;

  const $ = (id) => document.getElementById(id);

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
    floats.push({ x: c.x + (Math.random() - 0.5) * 40, y: c.y - 36, vy: big ? -46 : -32, text, color, big, life: 1.1, maxLife: 1.1 });
  }

  function spawnImpact(side, key, color, count = 16, scale = 1) {
    const c = avatarCenter(side);
    impacts.push({ x: c.x, y: c.y, key, life: 0.4, maxLife: 0.4, scale, rot: (Math.random() - 0.5) * 0.25 });
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 40 + Math.random() * 140;
      particles.push({ x: c.x, y: c.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 16, r: 2 + Math.random() * 3.5, color, life: 0.35 + Math.random() * 0.32, maxLife: 0.67 });
    }
  }

  function launchProj(fromSide, toSide, color, vfxKey, onHit) {
    const p0 = avatarCenter(fromSide), p2 = avatarCenter(toSide);
    const p1 = { x: (p0.x + p2.x) / 2, y: Math.min(p0.y, p2.y) - (46 + Math.random() * 48) };
    projectiles.push({ p0, p1, p2, t: 0, dur: 0.25, color, vfxKey, onHit, trail: [] });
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

  function triggerPhase2IfNeeded(e) {
    if (!active || active.over || !e || !e.phase2 || e.phase2Triggered) return;
    if (e.hp <= 0 || e.hp / e.maxHp > 0.50) return;

    e.phase2Triggered = true;
    e.cdSpeedMult = 0.86;
    const p2Shield = addShield(e, Math.round(e.maxHp * 0.09));
    if (p2Shield > 0) {
      spawnImpact('enemy', 'jade', '#d8b464', 14, 1.1);
      spawnFloat('enemy', `+${p2Shield} 狂暴护盾`, '#ebca7b', true);
    }

    if (!e.transformed && e.damagedImg && e.damagedImg !== e.img) {
      e.transformed = true;
      const wrap = $('cb-enemy-wrap');
      applyFighterArt('enemy', e.damagedImg, wrap?.dataset.enemyId || e.id || '');
      if (wrap) {
        wrap.classList.add('transform-flash');
        scheduleSim(0.55, () => { const w = $('cb-enemy-wrap'); if (w) w.classList.remove('transform-flash'); });
      }
    }

    const chargeSk = e.skills.find((s) => s.charge);
    if (chargeSk && !e.charging && e.stunTimer <= 0) {
      e.charging = true;
      e.chargeSkill = chargeSk;
      e.actMax = chargeSk.charge;
      e.actTimer = chargeSk.charge;
      playSfx('alert');
      setMiniLog(`${e.name}进入二阶段！蓄力${chargeSk.name} · Q 破招`);
    } else if (e.damagedLine) {
      setMiniLog(`${e.name}：${e.damagedLine}`);
    }
  }

  function triggerStrengthShock(h, e, baseRaw) {
    if (!active || active.over) return;
    const extra = Math.max(18, Math.round(baseRaw * 0.35));
    const shGain = addShield(h, 45 + h.rank * 15);
    if (e.stunTimer <= 0) {
      e.actTimer = Math.min(e.actMax + 0.55, e.actTimer + 0.55);
    }
    e.hp = Math.max(0, e.hp - extra);
    spawnImpact('enemy', 'crack', '#ebca7b', 14, 1.05);
    spawnFloat('enemy', `-${extra} 震荡`, '#ffcf6e', true);
    if (shGain > 0) spawnFloat('hero', `+${shGain} 气血盾`, '#9ee3c8');
    setMiniLog(`力道震荡 · 追伤 ${extra}、震退敌势并凝盾 +${shGain}`);
    if (e.hp <= 0) conclude('victory');
  }

  function applyDamage(targetSide, rawDmg, opts = {}) {
    if (!active || active.over) return 0;
    const tgt = active[targetSide];
    const atk = active[targetSide === 'enemy' ? 'hero' : 'enemy'];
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

    /* 血道共鸣仅对流血目标触发 6% 噬血，杜绝无脑永动机 */
    const bloodSynLeech = (syn && syn.id === 'blood' && (had.bleed || opts.apply === 'bleed')) ? 0.06 : 0;
    const totalLeech = (opts.leech || 0) + bloodSynLeech;
    if (totalLeech > 0 && dmg > 0) {
      const heal = Math.round(dmg * totalLeech);
      if (heal > 0) {
        atk.hp = Math.min(atk.maxHp, atk.hp + heal);
        spawnFloat(targetSide === 'enemy' ? 'hero' : 'enemy', `+${heal} 噬血`, '#96d9a8');
      }
    }

    playSfx('hit', { dao: opts.dao, vfx: opts.vfx, big: Boolean(opts.big || dmg >= 130) });
    hitStop = opts.big ? 0.075 : 0.045;
    shake(Boolean(opts.big || dmg >= 130));
    const wrap = $(`cb-${targetSide}-wrap`);
    if (wrap) {
      wrap.classList.remove('hit-left', 'hit-right');
      void wrap.offsetWidth;
      wrap.classList.add(targetSide === 'hero' ? 'hit-left' : 'hit-right');
    }

    const label = absorbed > 0 && dmg === 0 ? `格挡 (${absorbed})` : `-${dmg}${opts.big ? '!' : ''}`;
    spawnFloat(targetSide, label, dmg === 0 ? '#a8d6be' : opts.big ? '#ffcf6e' : '#ff7b6b', Boolean(opts.big || dmg >= 120));

    /* 力道共鸣【破盾震荡】 */
    if (targetSide === 'enemy' && syn && syn.id === 'strength' && prevShield > 0 && tgt.shield === 0 && tgt.hp > 0 && !opts.fromShock) {
      triggerStrengthShock(atk, tgt, rawDmg);
    }

    /* 半血变身 & 强敌二阶段狂暴 */
    if (targetSide === 'enemy') {
      if (tgt.phase2) {
        triggerPhase2IfNeeded(tgt);
      } else if (!tgt.transformed && tgt.hp > 0 && tgt.hp / tgt.maxHp <= 0.48 && tgt.damagedImg && tgt.damagedImg !== tgt.img) {
        tgt.transformed = true;
        applyFighterArt('enemy', tgt.damagedImg, wrap?.dataset.enemyId || tgt.id || '');
        if (wrap) {
          wrap.classList.add('transform-flash');
          scheduleSim(0.55, () => { const w = $('cb-enemy-wrap'); if (w) w.classList.remove('transform-flash'); });
        }
        if (tgt.damagedLine) setMiniLog(`${tgt.name}：${tgt.damagedLine}`);
      }
    } else if (!tgt.transformed && tgt.hp > 0 && tgt.hp / tgt.maxHp <= 0.48 && tgt.damagedImg && tgt.damagedImg !== tgt.img) {
      tgt.transformed = true;
      applyFighterArt('hero', tgt.damagedImg);
      if (wrap) {
        wrap.classList.add('transform-flash');
        scheduleSim(0.55, () => { const w = $('cb-hero-wrap'); if (w) w.classList.remove('transform-flash'); });
      }
    }

    if (tgt.hp <= 0) conclude(targetSide === 'enemy' ? 'victory' : 'defeat');
    return dmg;
  }

  function castSlot(idx, manual = false) {
    if (!active || active.over || paused || cutInTimer > 0) return false;
    const h = active.hero;
    const sl = h.slots[idx];
    if (!sl || sl.locked || sl.cdLeft > 0) {
      if (manual && sl && sl.locked) spawnFloat('hero', '极饥罢工', '#d87d6c');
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

    const wrap = $('cb-hero-wrap');
    if (wrap) {
      wrap.classList.add('lunge-right');
      scheduleSim(0.17, () => { const w = $('cb-hero-wrap'); if (w) w.classList.remove('lunge-right'); });
    }
    showCallout('hero', gu.img, gu.pathImg, gu.name);

    if (effShield > 0) {
      const gained = addShield(h, effShield);
      spawnImpact('hero', 'jade', gu.color, 12, 1.0);
      spawnFloat('hero', gained > 0 ? `+${gained} 护罩` : '护罩已满', '#9ee3c8');
    }
    if (gu.essGain) {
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
      launchProj('hero', 'enemy', gu.color, gu.vfx, () => {
        if (!active || active.over) return;
        spawnImpact('enemy', gu.vfx, gu.color, 16, 1.0);
        if (h.synergy && h.synergy.id === 'ghost_poison') {
          active.enemy.ess = Math.max(0, active.enemy.ess - 9);
        }
        const dealt = applyDamage('enemy', effDmg, { dao: gu.dao, vfx: gu.vfx, apply: gu.apply, leech: gu.leech });
        if (active && !active.over) {
          setMiniLog(`${gu.name}命中${active.enemy.name} · 伤害 ${dealt}`);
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
              spawnImpact('enemy', 'thunder', '#e5b857', 14, 1.0);
              applyDamage('enemy', arcDmg, { dao: 'thunder', vfx: 'thunder' });
              setMiniLog(`疾电连击 · 追加雷芒并获电身闪避`);
            });
          }
        }
      });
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
    const wrap = $('cb-hero-wrap');
    if (wrap) {
      wrap.classList.add('lunge-right');
      scheduleSim(0.17, () => { const w = $('cb-hero-wrap'); if (w) w.classList.remove('lunge-right'); });
    }
    launchProj('hero', 'enemy', '#f2cf68', 'thunder', () => {
      if (!active || active.over) return;
      spawnImpact('enemy', 'thunder', '#f2cf68', 22, 1.15);
      if (e.charging) {
        const sn = e.chargeSkill ? e.chargeSkill.name : '蓄力绝杀';
        e.charging = false; e.chargeSkill = null;
        e.stunTimer = STUN_DUR; e.actTimer = STUN_DUR; e.actMax = STUN_DUR;
        const bk = Math.min(260, Math.round(e.maxHp * 0.075));
        e.ess = Math.max(0, e.ess - 25);
        showReaction('破招反噬', `打断${sn} · 易伤 ${STUN_DUR.toFixed(1)} 秒`);
        applyDamage('enemy', bk, { ignoreShield: true, apply: 'curse', statusDur: 5.0, big: true, dao: 'thunder', vfx: 'thunder' });
        addKmGauge(h, 22);
        setMiniLog(`打断${sn} · 对手眩晕易伤 ${STUN_DUR.toFixed(1)}s`);
      } else {
        applyDamage('enemy', 36, { dao: 'thunder', vfx: 'thunder' });
        setMiniLog('雷丝命中 · 对手尚未蓄力');
      }
    });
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
      for (let i = 0; i < km.hits; i++) {
        scheduleSim(i * 0.155, () => {
          if (!active || active.over) return;
          launchProj('hero', 'enemy', '#ebca7b', km.vfx, () => {
            if (!active || active.over) return;
            spawnImpact('enemy', km.vfx, '#ebca7b', 20, 1.2);
            applyDamage('enemy', Math.round(km.mult * h.dmgMult), {
              ignoreShield: true,
              big: i === km.hits - 1,
              leech: km.leech || 0,
              dao: km.dao || null,
              vfx: km.vfx,
              apply: i === 0 ? (km.apply || null) : null,
            });
          });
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
    const go = () => {
      if (!active || active.over) return;
      const wrap = $('cb-enemy-wrap');
      if (wrap) {
        wrap.classList.add('lunge-left');
        scheduleSim(0.17, () => { const w = $('cb-enemy-wrap'); if (w) w.classList.remove('lunge-left'); });
      }
      showCallout('enemy', sk.guImg, sk.pathImg, sk.name);
      if (sk.shield) {
        const gained = addShield(e, sk.shield);
        playSfx('shield');
        spawnImpact('enemy', 'jade', sk.color, 12, 1.0);
        spawnFloat('enemy', `+${gained} 护罩`, '#9ee3c8');
        setMiniLog(`${e.name}催动${sk.name} · 护盾 +${gained}`);
      } else {
        playSfx('cast', { dao: sk.dao, vfx: sk.vfx });
        launchProj('enemy', 'hero', sk.color, sk.vfx, () => {
          if (!active || active.over) return;
          spawnImpact('hero', sk.vfx, sk.color, 18, sk.charge ? 1.2 : 1.0);
          const dealt = applyDamage('hero', sk.dmg, {
            dao: sk.dao,
            vfx: sk.vfx,
            apply: sk.apply,
            big: Boolean(sk.charge),
            shieldBreak: sk.shieldBreak || 1.0,
          });
          setMiniLog(`${e.name}使出${sk.name} · 伤害 ${dealt}`);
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
      if (w) w.classList.add('defeated');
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
    h.slots.forEach((s) => { s.cdLeft = Math.max(0, s.cdLeft - dt); });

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
            if (side === 'enemy' && u.phase2) triggerPhase2IfNeeded(u);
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

    if (autoCast && h.globalCd <= 0 && h.slots.length > 0) {
      let fired = false;
      for (let off = 0; off < h.slots.length; off++) {
        const idx = (h.rotIdx + off) % h.slots.length;
        if (castSlot(idx, false)) { h.rotIdx = (idx + 1) % h.slots.length; fired = true; break; }
      }
      if (!fired && h.ess < 10) {
        h.globalCd = 1.3;
        launchProj('hero', 'enemy', '#9aa3a6', 'crack', () => {
          if (!active || active.over) return;
          spawnImpact('enemy', 'crack', '#9aa3a6', 8, 0.7);
          applyDamage('enemy', 22, {});
        });
      }
    }

    if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); return; }
    e.actTimer -= dt;
    if (e.actTimer <= 0) {
      const cdSpeed = e.cdSpeedMult || 1.0;
      if (e.charging && e.chargeSkill) {
        const sk = e.chargeSkill; e.charging = false; e.chargeSkill = null;
        runEnemySkill(sk);
        const nextCd = Number((2.2 * cdSpeed).toFixed(2));
        e.actMax = nextCd; e.actTimer = nextCd;
      } else {
        const sk = e.skills[e.skillIdx % e.skills.length]; e.skillIdx += 1;
        if (e.ess < sk.cost) {
          e.ess = Math.min(e.maxEss, e.ess + 30);
          spawnFloat('enemy', '敌调息回元', '#84cad4');
          const restCd = Number((2.0 * cdSpeed).toFixed(2));
          e.actMax = restCd; e.actTimer = restCd;
        } else {
          e.ess -= sk.cost;
          if (sk.charge) {
            e.charging = true; e.chargeSkill = sk; e.actMax = sk.charge; e.actTimer = sk.charge;
            playSfx('alert');
            setMiniLog(`${e.name}蓄力${sk.name} · Q 破招`);
          } else {
            runEnemySkill(sk);
            const nextCd = Number((sk.cd * cdSpeed).toFixed(2));
            e.actMax = nextCd; e.actTimer = nextCd;
          }
        }
      }
    }
  }

  function renderVfx(dt) {
    const cv = $('cb-vfx-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const W = cv.clientWidth || 900, H = cv.clientHeight || 480;
    ctx.clearRect(0, 0, W, H);
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (dt > 0) p.t += dt / p.dur;
      const u = Math.min(1, p.t);
      const x = (1 - u) * (1 - u) * p.p0.x + 2 * (1 - u) * u * p.p1.x + u * u * p.p2.x;
      const y = (1 - u) * (1 - u) * p.p0.y + 2 * (1 - u) * u * p.p1.y + u * u * p.p2.y;
      if (dt > 0) {
        p.trail.push({ x, y });
        if (p.trail.length > 13) p.trail.shift();
      }
      if (p.trail.length > 2) {
        ctx.save(); ctx.lineCap = 'round'; ctx.beginPath();
        p.trail.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.strokeStyle = 'rgba(20,16,14,0.8)'; ctx.lineWidth = 10; ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
      }
      ctx.save(); ctx.fillStyle = '#1b1816'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (dt > 0 && p.t >= 1) { const cb = p.onHit; projectiles.splice(i, 1); if (cb) cb(); }
    }
    for (let i = impacts.length - 1; i >= 0; i--) {
      const im = impacts[i];
      if (dt > 0) im.life -= dt;
      if (im.life <= 0) { impacts.splice(i, 1); continue; }
      const prog = 1 - im.life / im.maxLife, img = vfxImgs[im.key];
      if (img && img.complete && img.naturalWidth > 0) {
        const sz = (165 + prog * 65) * im.scale;
        ctx.save(); ctx.globalAlpha = prog < 0.25 ? prog / 0.25 : (1 - prog) / 0.75;
        ctx.translate(im.x, im.y); ctx.rotate(im.rot); ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz); ctx.restore();
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      if (dt > 0) {
        pt.life -= dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 120 * dt;
      }
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = pt.life / pt.maxLife; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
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
      if (wrap) wrap.classList.toggle('has-shield', u.shield > 0);
      if (stBox) {
        let chips = Object.entries(u.statuses).map(([k, rem]) => `<span class="status-chip"><img src="${STATUS_META[k].img}" alt="" />${STATUS_META[k].name} ${rem.toFixed(0)}s</span>`).join('');
        if (u.stunTimer > 0) chips += `<span class="status-chip">眩晕 ${u.stunTimer.toFixed(1)}s</span>`;
        if (side === 'hero') {
          if (u.hungerDays >= 3) chips += '<span class="status-chip">极饥 -35%</span>';
          else if (u.hungerDays === 2) chips += '<span class="status-chip">中饥 -24%</span>';
          else if (u.hungerDays === 1) chips += '<span class="status-chip">轻饥 -12%</span>';
          if (u.blockTimer > 0) chips += `<span class="status-chip">格挡 ${u.blockTimer.toFixed(1)}s</span>`;
          if (u.evadeTimer > 0) chips += `<span class="status-chip">电闪 ${u.evadeTimer.toFixed(1)}s</span>`;
        } else if (u.phase2Triggered) {
          chips += '<span class="status-chip">二阶段狂暴</span>';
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
      const dis = sl.locked || sl.cdLeft > 0 || lockAction;
      card.disabled = sl.locked || lockAction;
      card.classList.toggle('next-up', i === h.rotIdx && !lockAction && !sl.locked);
      card.classList.toggle('on-cd', sl.cdLeft > 0);
      card.setAttribute('aria-disabled', String(dis));
      veil.style.height = sl.locked ? '100%' : sl.cdLeft > 0 ? `${(sl.cdLeft / sl.maxCd) * 100}%` : '0%';
      veil.textContent = sl.locked ? '锁' : sl.cdLeft > 0 ? sl.cdLeft.toFixed(1) : '';
    });

    const tele = $('cb-telegraph');
    if (tele) tele.classList.toggle('charging', e.charging);
    const stunned = e.stunTimer > 0;
    const nextSkill = e.charging && e.chargeSkill ? e.chargeSkill : e.skills[e.skillIdx % e.skills.length];
    const tn = $('cb-tele-name');
    if (tn) tn.textContent = paused ? '斗法已暂停' : stunned ? '反噬 · 眩晕易伤' : e.charging ? `${nextSkill.name}蓄力 · Q 破招` : `将出 · ${nextSkill.name}`;
    const tc = $('cb-tele-cd');
    if (tc) tc.textContent = `${(stunned ? e.stunTimer : Math.max(0, e.actTimer)).toFixed(1)}s`;
    const tf = $('cb-tele-fill');
    if (tf) tf.style.width = `${Math.max(0, Math.min(100, (stunned ? e.stunTimer / STUN_DUR : 1 - e.actTimer / Math.max(0.1, e.actMax)) * 100))}%`;

    const ib = $('cb-interrupt');
    if (ib) {
      ib.disabled = h.interruptCd > 0 || lockAction;
      ib.classList.toggle('interrupt-alert', e.charging && h.interruptCd <= 0 && !lockAction);
      ib.style.setProperty('--cb-recovery', `${(1 - h.interruptCd / INTERRUPT_CD) * 100}%`);
    }
    const ic = $('cb-int-cd');
    if (ic) ic.textContent = h.interruptCd > 0 ? `${h.interruptCd.toFixed(1)}s` : (e.charging ? '可断' : '就绪');

    const sb = $('cb-shield');
    if (sb) {
      sb.disabled = h.shieldCd > 0 || h.ess < 14 || lockAction;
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
    renderVfx(paused ? 0 : rawDt * (hitStop > 0 ? 0.15 : 1));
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
        paused = !paused;
        syncPlaybackControls();
        syncUI();
        return;
      }
      const k = ev.key.toLowerCase();
      if (k === 'a') {
        ev.preventDefault();
        autoCast = !autoCast;
        syncPlaybackControls();
        return;
      }
      /* 暂停期间彻底锁死一切斗法技能快捷键，杜绝白嫖输出 */
      if (paused || cutInTimer > 0) return;
      if (k === 'q') doInterrupt();
      else if (k === 'w') doQuickShield();
      else if (k === 'e') doCrushStone();
      else if (k === 'r') doKillerMove();
      else if (k >= '1' && k <= '5') castSlot(Number(k) - 1, true);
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
        injured: Boolean(injuredMap[id] && injuredMap[id] > 0),
      };
    });

    const crushMax = (enemyDef.rank >= 5 || enemyDef.isBloodSkullBoss) ? 3 : 2;
    const startShieldCap = Math.round(gameState.maxHp * 0.45);
    const startShield = Math.min(startShieldCap, (gameState.startShieldBonus || 0) + scoutShield);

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
        hungerDays, blockTimer: 0, evadeTimer: 0,
        slots, rotIdx: 0, globalCd: 0.65,
        interruptCd: 0, shieldCd: 0, kmGauge: 15, km,
        crushLeft: crushMax, crushMax, gameStones: gameState.stones, stonesSpent: 0,
      },
      enemy: {
        ...enemyDef,
        hp: scaledEnemyHp, maxHp: scaledEnemyHp,
        ess: enemyDef.ess, maxEss: enemyDef.ess,
        shield: 0,
        statuses: {}, dotTimers: { bleed: 0, poison: 0 }, reactCd: {},
        transformed: false, phase2Triggered: false, cdSpeedMult: 1.0,
        skillIdx: 0, actTimer: 1.8, actMax: 2.4,
        charging: false, chargeSkill: null, stunTimer: 0,
      },
    };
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
    else setMiniLog('斗法开始');

    renderSlotsDOM();
    const modal = $('combat-modal');
    if (modal) modal.classList.add('open');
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
      setPaused: (v) => { paused = Boolean(v); syncPlaybackControls(); syncUI(); },
      isPaused: () => paused,
      getActive: () => active,
      getProjectiles: () => projectiles,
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
