(() => {
  'use strict';

  const D = window.GzrData;
  const S = window.GzrSystems;

  const performances = new WeakMap();
  function cue(session, kind, path, side, title) {
    let list = performances.get(session);
    if (!list) { list = []; performances.set(session, list); }
    while (list.length && (session.time - list[0].at > 1.8 || list.length >= 24)) list.shift();
    list.push({ kind, path, side, title, at: session.time });
    if (window.GzrVfx && typeof window.GzrVfx.cueCast === 'function') {
      const vfxSide = (side === 'hero' && (kind === 'slash' || kind === 'backlash')) || (side === 'enemy' && kind === 'backlash')
        ? 'enemy'
        : (side === 'enemy' ? 'hero' : 'hero');
      window.GzrVfx.cueCast(session, { kind, path, side: vfxSide, title });
    }
  }

  function pushFloat(session, side, text, color, big) {
    session.floats.push({
      x: side === 'hero' ? 205 + (Math.random() - 0.5) * 64 : 575 + (Math.random() - 0.5) * 64,
      y: 162 + (Math.random() - 0.5) * 36, vy: big ? -42 : -30, text, color: color || '#f0e6d2', big: Boolean(big), life: 1.35, maxLife: 1.35
    });
  }

  function spawnParticles(session, side, color, count) {
    const cx = side === 'hero' ? 205 : 575;
    const cy = 216;
    for (let i = 0; i < (count || 12); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      session.particles.push({ x: cx + (Math.random() - 0.5) * 32, y: cy + (Math.random() - 0.5) * 32, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20, r: 2.5 + Math.random() * 4.5, color, life: 0.45 + Math.random() * 0.45, maxLife: 0.9 });
    }
  }

  function addLog(session, text) {
    session.logs.unshift(`[T${session.turn}] ${text}`);
    if (session.logs.length > 34) session.logs.length = 34;
  }

  // ==================== 敌方回合意图（预告制 + 敌方真元消耗 + 可破招蓄力！） ====================
  function pickNextIntent(session) {
    const e = session.enemy;
    const mech = e.mech;
    e.turnCount = (e.turnCount || 0) + 1;
    const eCost = Math.max(12, Math.round((e.maxEssence || 50) * 0.28));

    if (mech === 'mire_regen_shell') {
      if (e.turnCount % 2 === 0 || (e.hp / e.maxHp < 0.65 && !e._shellOnce)) {
        e._shellOnce = true;
        return { id: 'mire_shell', name: '蓄力 · 毒瘴回血壳', type: 'shell', mult: 0.65, essenceCost: eCost, interruptible: true, hint: '⚡蓄力开回血壳！可雷丝打断触发破招反噬，或用腐斑+血霉反转回血' };
      }
      return { id: 'mire_spit', name: '腐潭酸吐', type: 'attack', mult: 1.05, essenceCost: Math.round(eCost * 0.45), interruptible: false, hint: '附加菌蚀的酸腐喷吐' };
    }
    if (mech === 'bone_thorn_stance') {
      if (e.turnCount % 2 === 0) {
        return { id: 'bone_thorns', name: '蓄力 · 百骨反刺阵', type: 'thorns', mult: 0.72, essenceCost: eCost, interruptible: true, hint: '⚠即将竖起 45% 反伤骨刺！可雷丝打断，或用【雷滞+骨癣】震骨崩阵！' };
      }
      return { id: 'bone_crush', name: '枯松重砸', type: 'heavy', mult: 1.28, essenceCost: Math.round(eCost * 0.7), interruptible: true, hint: '⚡重骨蓄砸，可叠甲、替身或破招打断' };
    }
    if (mech === 'blood_frenzy_cleave') {
      if (e.turnCount % 2 === 0 || (e.hp / e.maxHp < 0.62 && !e._cleaveOnce)) {
        e._cleaveOnce = true;
        return { id: 'blood_cleave', name: '蓄力 · 嗜血狂怒斩', type: 'heavy_leech', mult: 1.95, essenceCost: Math.round(eCost * 1.15), interruptible: true, hint: '🔥致命吸血大招！必用打断引其破招反噬、替身吃刀或抽干其真元！' };
      }
      return { id: 'blood_lash', name: '血霉鞭击', type: 'attack', mult: 1.04, essenceCost: Math.round(eCost * 0.45), interruptible: false, hint: '嗜血抽击' };
    }
    if (mech === 'dual_polarity') {
      if (e.turnCount % 2 === 1) {
        const nextPol = e.polarity === 'anti_thunder' ? 'anti_rot' : 'anti_thunder';
        return { id: 'shift_pol', name: nextPol === 'anti_thunder' ? '切换·绝缘雷壳' : '切换·抗毒血壳', type: 'polarity', nextPol, mult: 0.78, essenceCost: eCost, interruptible: false, hint: nextPol === 'anti_thunder' ? '⚡雷幻绝缘：改用毒/血/骨猛攻 +38% 破壳！' : '🧪毒血绝缘：改用雷/幻/骨猛攻 +38% 破壳！' };
      }
      return { id: 'volt_drop', name: '蓄力 · 焦雷菌轰', type: 'heavy', mult: 1.35, essenceCost: eCost, interruptible: true, hint: '⚡蓄力落雷，可破招打断' };
    }
    if (mech === 'five_plague_cycle') {
      if (e.turnCount % 2 === 0) {
        return { id: 'plague_tide', name: '蓄力 · 五病菌蚀潮', type: 'plague_tide', mult: 1.55, essenceCost: Math.round(eCost * 1.1), interruptible: true, hint: '☠全屏菌蚀巨浪！务必破招、稳菌或替身抵挡！' };
      }
      return { id: 'mother_tendril', name: '母菌绞杀', type: 'heavy', mult: 1.20, essenceCost: Math.round(eCost * 0.65), interruptible: false, hint: '多段菌丝绞杀' };
    }
    if (e.turnCount % 3 === 0) {
      return { id: 'wild_heavy', name: e.isCultivator ? '蓄力 · 敌修菌杀招' : '蓄力 · 凶猛扑噬', type: 'heavy', mult: 1.42, essenceCost: eCost, interruptible: true, hint: '⚡蓄力重击！可打断触发破招反噬或叠骨甲硬抗' };
    }
    return { id: 'wild_basic', name: e.style || '菌丝扑击', type: 'attack', mult: 1.0, essenceCost: Math.round(eCost * 0.4), interruptible: false, hint: '常规攻击' };
  }

  function createSession(state, enemyDef, opts) {
    const o = opts || {};
    const stats = S.calcPlayerStats(state);
    const diffMult = state.difficulty === 'hard' ? 1.24 : 1.0;
    const equippedGu = (state.equippedGu || []).map(u => state.guBag.find(g => g.uid === u)).filter(Boolean).slice(0, 5);
    const hasUndyingBone = equippedGu.some(g => g.id === 'immortal_bone_cap' && !g.withered);
    const startShield = Math.round(stats.maxHp * stats.startShieldPct);
    const startEssence = o.carryEssence !== undefined ? Math.min(stats.maxEssence, o.carryEssence) : Math.round(stats.maxEssence * 0.85);
    const startCorr = o.carryCorr !== undefined ? o.carryCorr : S.clamp((state.corrosion || 0) + stats.load.overload * 4, 0, 95);
    const startHp = o.carryHp !== undefined ? Math.min(stats.maxHp, Math.max(1, o.carryHp)) : Math.min(stats.maxHp, Math.max(1, state.hp || stats.maxHp));

    const enemyMaxHp = Math.round(enemyDef.hp * diffMult * (o.hpScale || 1));
    const enemyStartHp = o.startHpRatio ? Math.max(1, Math.round(enemyMaxHp * o.startHpRatio)) : enemyMaxHp;
    const enemyAtk = Math.round(enemyDef.atk * diffMult);
    const enemyMaxEss = enemyDef.maxEssence || Math.round(45 + (enemyDef.rank || 1) * 32);
    const enemyRegen = enemyDef.turnRegen || Math.round(8 + (enemyDef.rank || 1) * 4);

    const session = {
      id: S.uid('bat'), state, stats, opts: o,
      time: 0, turn: 1, phase: 'player', enemyDelay: 0,
      done: false, won: false, fled: false,
      auto: Boolean(state.autoBattle), fast: Boolean(state.fastBattle),
      hitStop: 0, shake: 0, castCount: 0, killerUsedCount: 0, interruptCount: 0, reactionCount: 0,
      turnLimit: o.turnLimit || 0,
      isDummy: Boolean(enemyDef.isDummy),
      hero: {
        hp: startHp, maxHp: stats.maxHp,
        shield: startShield, essence: startEssence, maxEssence: stats.maxEssence,
        turnRegen: stats.turnRegen,
        ap: 2, maxAp: 2,
        pinchLeft: 2,
        corrosion: startCorr, decoys: stats.startDecoys,
        thornTurns: 0, overdriveTurns: 0, stunTurns: 0,
        frenzyNextReact: 0, breakerUsed: false,
        channelingKm: null,
        undyingReady: hasUndyingBone, lunge: 0, flash: 0,
        firstAtkUsed: false
      },
      guSlots: equippedGu.map(g => {
        const tpl = D.MUSHROOMS[g.id];
        return { uid: g.uid, id: g.id, tpl, inst: g, cdLeft: 0 };
      }),
      killerSlots: (state.killerMoves || []).filter(Boolean).map(km => ({ km, cdLeft: 0 })),
      enemy: {
        id: enemyDef.id || 'wild', name: enemyDef.name,
        title: enemyDef.title || (enemyDef.isCultivator ? `${enemyDef.rank || 1}转敌修` : `${enemyDef.rank || 1}转菌兽`),
        rank: enemyDef.rank || 1, path: enemyDef.path || 'rot',
        artKey: enemyDef.artKey || (enemyDef.isDummy ? 'wild_training_dummy' : enemyDef.isCultivator ? 'wild_rogue_cultivator' : ({ rot: 'wild_rot_toad', blood: 'wild_blood_bat', bone: 'wild_bone_wolf', thunder: 'wild_volt_mantis', illusion: 'wild_abyss_wraith', meta: 'wild_abyss_wraith' }[enemyDef.path] || 'wild_rot_toad')),
        isBoss: Boolean(enemyDef.mech && !enemyDef.isDummy), isCultivator: Boolean(enemyDef.isCultivator),
        mech: enemyDef.mech || null, mechName: enemyDef.mechName || '', mechHint: enemyDef.mechHint || '',
        hp: enemyStartHp, maxHp: enemyMaxHp, atk: enemyAtk,
        essence: enemyMaxEss, maxEssence: enemyMaxEss, turnRegen: enemyRegen, pinchLeft: enemyDef.isCultivator ? 1 : 0,
        shield: 0,
        rotStacks: o.startRotStacks || 0, bloodPlague: 0, voltLag: 0, boneMark: 0, hallucinate: 0,
        breakArmorTurns: 0, healInvertTurns: 0, frenzyTurns: 0, weakenTurns: 0, noRegenTurns: 0,
        voltWebTurns: 0, stunTurns: 0, thornTurns: 0, regenShellTurns: 0,
        polarity: enemyDef.mech === 'dual_polarity' ? 'anti_thunder' : null,
        phaseIdx: 0, lunge: 0, flash: 0, intent: null, turnCount: 0, rawDef: enemyDef
      },
      floats: [], particles: [],
      logs: [`[T1] 遭遇【${enemyDef.name}】！${enemyDef.mechHint || '双真元回合博弈：每回合 2 AP，观察敌方意图并善用跨道反应破局！'}`],
      diagnostics: { ranOutEssence: 0, corrBooms: 0, hitThorns: 0, shellHealed: 0 },
      postLootChoiceDone: false
    };
    session.enemy.intent = pickNextIntent(session);
    if (stats.load.overload > 0) {
      addLog(session, `⚠ 菌窍超载 +${stats.load.overload}，开局菌蚀额外 +${stats.load.overload * 4}！`);
    }
    return session;
  }

  function getSurgeMult(session) {
    const th = session.enemy.isBoss ? 14 : 10;
    if (session.turn < th) return 1.0;
    return +(1 + (session.turn - th + 1) * 0.12).toFixed(2);
  }

  function getGuEssenceCost(session, slotOrTpl, instOpt) {
    const tpl = slotOrTpl.tpl || slotOrTpl;
    const inst = slotOrTpl.inst || instOpt;
    const cmd = inst ? S.canCommandGu(session.state, inst) : { costMult: 1 };
    let cost = Math.round((tpl.essenceCost || 0) * (cmd.costMult || 1));
    if (inst && inst.affixId === 'cheap') cost = Math.max(0, cost - 3);
    return cost;
  }

  function addCorrosion(session, delta) {
    const h = session.hero;
    let d = delta;
    if (d > 0) {
      d *= (1 - (session.stats.corrResist || 0));
      if (session.stats.funcCaps?.antiPoison) d *= 0.85;
    }
    h.corrosion = S.clamp(Math.round(h.corrosion + d), 0, 100);
    if (h.corrosion >= 100) {
      const hasMadEye = session.stats.keystones.has('mad_eye');
      const dmg = Math.round(h.maxHp * (hasMadEye ? 0.50 : 0.25));
      h.shield = 0;
      h.hp = Math.max(1, h.hp - dmg);
      h.stunTurns = Math.max(h.stunTurns, 1);
      h.corrosion = 52;
      session.shake = 12;
      session.diagnostics.corrBooms++;
      cue(session, 'backlash', 'blood', 'hero');
      pushFloat(session, 'hero', `菌爆失控! -${dmg}`, '#ff4466', true);
      spawnParticles(session, 'hero', '#ff3355', 22);
      addLog(session, `【菌爆失控！】体内病菌狂噬反爆，气血 -${dmg}、碎甲并晕眩 1 回合！`);
      if (window.GzrAudio) window.GzrAudio.backlash?.();
    }
  }

  function healHero(session, amount, allowOverShield) {
    const h = session.hero;
    if (session.stats.keystones.has('pain_core')) {
      pushFloat(session, 'hero', '噬痛禁疗', '#de5260');
      return;
    }
    const eff = Math.max(0.5, session.stats.healEfficiency || 1.0);
    const val = Math.max(1, Math.round(amount * eff));
    const missing = h.maxHp - h.hp;
    const healed = Math.min(missing, val);
    h.hp += healed;
    const overflow = val - healed;
    if (overflow > 0 && allowOverShield) {
      h.shield += overflow;
      pushFloat(session, 'hero', `+${healed}血 +${overflow}盾`, '#ff6b7a');
    } else if (healed > 0) {
      pushFloat(session, 'hero', `+${healed} 气血`, '#6de08c');
    }
  }

  function gainHeroShield(session, rawAmt) {
    const h = session.hero;
    const surgePenalty = getSurgeMult(session) > 1 ? 0.85 : 1.0;
    const val = Math.max(1, Math.round(rawAmt * surgePenalty));
    h.shield += val;
    pushFloat(session, 'hero', `+${val} 骨甲`, '#e6dcc4');
  }

  function applyHeroSelfDamage(session, amount, label) {
    const h = session.hero;
    const val = Math.max(1, Math.round(amount));
    h.hp = Math.max(1, h.hp - val);
    pushFloat(session, 'hero', `${label || '自损'} -${val}`, '#e38c5b');
    if (session.stats.keystones.has('pain_core')) {
      h.shield += val;
      h.essence = Math.min(h.maxEssence, h.essence + 6);
      pushFloat(session, 'hero', `噬痛转盾+${val} +6元`, '#ff6b7a', true);
    }
  }

  function damageHero(session, rawAmt, sourceLabel, opts) {
    const h = session.hero;
    const o = opts || {};
    if (h.decoys > 0 && !o.ignoreDecoy) {
      h.decoys--;
      session.enemy.hallucinate = Math.min(6, session.enemy.hallucinate + 2);
      cue(session, 'wave', 'illusion', 'hero');
      pushFloat(session, 'hero', '替身菌茧挡杀!', '#c996ff', true);
      addLog(session, `【替身菌茧】化作漫天孢丝无伤吞下【${sourceLabel}】，反致幻敌人！`);
      return 0;
    }
    if (!o.noDodge && Math.random() < (session.stats.dodge || 0.04)) {
      pushFloat(session, 'hero', '孢影闪避!', '#c496ff', true);
      addLog(session, `凭幻影闪避了【${sourceLabel}】！`);
      return 0;
    }
    let dmg = Math.max(1, Math.round(rawAmt * (1 - (session.stats.dmgReduce || 0)) * getSurgeMult(session)));
    if (session.stats.funcCaps?.antiFire && o.isBurst) dmg = Math.max(1, Math.round(dmg * 0.75));
    const hadShield = h.shield > 0;
    let absorbed = 0;
    if (h.shield > 0) {
      absorbed = Math.min(h.shield, dmg);
      h.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      h.hp = Math.max(0, h.hp - dmg);
      h.flash = 0.24;
      session.shake = Math.max(session.shake, dmg > h.maxHp * 0.16 ? 8 : 4);
      pushFloat(session, 'hero', `-${dmg}`, '#ff5d6c', dmg > h.maxHp * 0.18);
      // 噬痛疯核：受击转等量血骨盾 + 6 元！
      if (session.stats.keystones.has('pain_core')) {
        h.shield += dmg;
        h.essence = Math.min(h.maxEssence, h.essence + 6);
        pushFloat(session, 'hero', `噬痛+${dmg}盾 +6元`, '#ff8a96');
      }
      // 若正在结阵蓄力重型杀招且破盾吃下重伤 -> 杀招溃散反噬！
      if (h.channelingKm && dmg > h.maxHp * 0.12) {
        const back = Math.round(h.maxHp * 0.12);
        h.hp = Math.max(1, h.hp - back);
        addCorrosion(session, 15);
        addLog(session, `【杀招溃散反噬！】结阵期间遭重创，【${h.channelingKm.km.name}】崩散反噬 -${back} 血、菌蚀 +15！`);
        h.channelingKm = null;
      }
    } else if (absorbed > 0) {
      pushFloat(session, 'hero', `骨甲抵挡 ${absorbed}`, '#e4dac2');
    }
    if ((hadShield || h.thornTurns > 0) && !o.noReflect && session.enemy.hp > 0) {
      const pct = (h.thornTurns > 0 ? 0.30 : 0) + (session.stats.thornPct || 0);
      if (pct > 0) {
        const refl = Math.max(2, Math.round((dmg + absorbed) * pct));
        session.enemy.hp = Math.max(0, session.enemy.hp - refl);
        pushFloat(session, 'enemy', `反刺 -${refl}`, '#e5dbc2');
        if (session.enemy.hp <= 0) finishBattle(session, true);
      }
    }
    if (h.hp <= 0) {
      if (h.undyingReady) {
        h.undyingReady = false;
        h.hp = Math.round(h.maxHp * 0.45);
        h.shield += Math.round(h.maxHp * 0.25);
        pushFloat(session, 'hero', '骨皇蜕壳重生!', '#f5e8cc', true);
        addLog(session, '【骨皇不死菌】触发蜕壳重生！');
      } else {
        finishBattle(session, false);
      }
    }
    return dmg;
  }

  // ==================== 敌方破招打断（触发【破招反噬】！） ====================
  function tryInterruptEnemy(session, multBonus) {
    const e = session.enemy;
    if (!e.intent || !e.intent.interruptible || e.stunTurns > 0) return false;
    e.stunTurns = Math.max(e.stunTurns, 1);
    e.breakArmorTurns = Math.max(e.breakArmorTurns, 1);
    const backlash = Math.max(8, Math.round(e.maxHp * 0.10 * (multBonus || 1)));
    const manaLoss = Math.round(20 * (multBonus || 1));
    e.hp = Math.max(1, e.hp - backlash);
    e.essence = Math.max(0, e.essence - manaLoss);
    session.interruptCount++;
    cue(session, 'interrupt', 'thunder', 'enemy', '⚡ 破招反噬');
    pushFloat(session, 'enemy', `⚡破招反噬 -${backlash}!`, '#ffe47a', true);
    addLog(session, `【破招反噬！】强行击溃敌方「${e.intent.name}」：敌方自炸 -${backlash} 血、真元 -${manaLoss} 并陷 1 回合易伤！`);
    if (session.state.organs?.brain) {
      session.hero.essence = Math.min(session.hero.maxEssence, session.hero.essence + 14);
      pushFloat(session, 'hero', '雷脑 +14元', '#74c2ff');
    }
    if (window.GzrAudio) window.GzrAudio.interrupt?.();
    return true;
  }

  // ==================== 十大跨道病菌变异反应引擎（盲试解锁《菌道实验录》！） ====================
  function findMatchingReaction(enemy, attackPath) {
    if (!attackPath || attackPath === 'meta') return null;
    const activeStatuses = [];
    if (enemy.rotStacks > 0) activeStatuses.push('rot');
    if (enemy.bloodPlague > 0) activeStatuses.push('blood');
    if (enemy.voltLag > 0) activeStatuses.push('volt');
    if (enemy.boneMark > 0) activeStatuses.push('bone');
    for (const st of activeStatuses) {
      const rx = D.CROSS_REACTIONS.find(r => r.statusReq === st && r.triggerPath === attackPath);
      if (rx) return rx;
    }
    return null;
  }

  function tryCrossReaction(session, attackPath, baseAtk) {
    const e = session.enemy;
    const h = session.hero;
    if (session.done || e.hp <= 0) return null;
    const rx = findMatchingReaction(e, attackPath);
    if (!rx) return null;

    session.reactionCount++;
    const isNew = S.recordDiscovery(session.state, rx.id);
    if (isNew) {
      cue(session, 'banner', attackPath, 'enemy', `悟律 · ${rx.name}`);
      cue(session, 'reaction', attackPath, 'enemy', rx.name);
      addLog(session, `✦【《菌道实验录》新载！】你自行盲试参悟未知跨道反应【${rx.name}】：${rx.desc}`);
    } else {
      cue(session, 'reaction', attackPath, 'enemy', rx.name);
      pushFloat(session, 'enemy', `✦ ${rx.short}!`, '#ffe082', true);
      addLog(session, `触发跨道反应【${rx.name}】！`);
    }
    if (window.GzrAudio) window.GzrAudio.reaction?.();

    let rxMult = 1.0 + (h.frenzyNextReact || 0);
    if (session.stats.keystones.has('mad_eye') && h.corrosion >= 75) {
      rxMult += Math.min(0.24, Math.floor((h.corrosion - 70) / 10) * 0.08);
    }
    rxMult = S.softCompressMult(rxMult);
    h.frenzyNextReact = 0;

    switch (rx.id) {
      case 'rx_rot_thunder': {
        const consumed = Math.min(3, e.rotStacks);
        e.rotStacks = Math.max(0, e.rotStacks - consumed);
        e.noRegenTurns = Math.max(e.noRegenTurns, 1);
        dealDamageToEnemy(session, baseAtk * (0.48 * consumed) * rxMult, 'thunder', { isReaction: true, ignoreShield: true, big: true, prefix: '腐雷 ' });
        break;
      }
      case 'rx_rot_blood': {
        e.healInvertTurns = Math.max(e.healInvertTurns, 2);
        pushFloat(session, 'enemy', '溃血烂疮(2T禁疗反转)!', '#ff6477', true);
        dealDamageToEnemy(session, baseAtk * 0.45 * rxMult, 'blood', { isReaction: true, prefix: '溃血 ' });
        break;
      }
      case 'rx_rot_bone': {
        const shred = Math.round(e.shield * 0.60);
        e.shield = Math.max(0, e.shield - shred);
        e.breakArmorTurns = Math.max(e.breakArmorTurns, 2);
        if (shred > 0) pushFloat(session, 'enemy', `朽骨碎盾 -${shred}!`, '#e4d8bd', true);
        dealDamageToEnemy(session, baseAtk * 0.42 * rxMult, 'bone', { isReaction: true, prefix: '裂甲 ' });
        break;
      }
      case 'rx_rot_illusion': {
        const gain = Math.min(3, Math.max(1, e.rotStacks));
        e.hallucinate = Math.min(6, e.hallucinate + gain);
        pushFloat(session, 'enemy', `毒瘴迷心 +${gain}幻!`, '#cfa0ff', true);
        break;
      }
      case 'rx_blood_thunder': {
        const drained = Math.max(10, Math.round(e.essence * 0.25));
        e.essence = Math.max(0, e.essence - drained);
        pushFloat(session, 'enemy', `焦血断脉 -${drained}元!`, '#70baff', true);
        dealDamageToEnemy(session, baseAtk * (0.35 + e.bloodPlague * 0.25) * rxMult, 'thunder', { isReaction: true, prefix: '焦血 ' });
        break;
      }
      case 'rx_blood_bone': {
        const n = Math.min(3, e.bloodPlague);
        e.bloodPlague = Math.max(0, e.bloodPlague - n);
        gainHeroShield(session, h.maxHp * (0.09 * n));
        healHero(session, h.maxHp * (0.06 * n), false);
        break;
      }
      case 'rx_blood_illusion': {
        e.shield = 0;
        e.frenzyTurns = Math.max(e.frenzyTurns, 2);
        e.breakArmorTurns = Math.max(e.breakArmorTurns, 2);
        pushFloat(session, 'enemy', '血梦疯癫(弃防)!', '#d49cff', true);
        break;
      }
      case 'rx_volt_bone': {
        e.voltLag = Math.max(0, e.voltLag - 1);
        e.thornTurns = 0;
        e.regenShellTurns = 0;
        e.polarity = null;
        pushFloat(session, 'enemy', '⚡震骨崩阵(姿态溃散)!', '#ffe07a', true);
        dealDamageToEnemy(session, baseAtk * 0.65 * rxMult, 'bone', { isReaction: true, big: true, prefix: '崩阵 ' });
        break;
      }
      case 'rx_volt_illusion': {
        e.voltLag = Math.max(0, e.voltLag - 1);
        if (!tryInterruptEnemy(session, 1.8)) {
          const loss = 24;
          e.essence = Math.max(0, e.essence - loss);
          pushFloat(session, 'enemy', `错乱 -${loss}元`, '#c699ff', true);
        }
        break;
      }
      case 'rx_bone_illusion': {
        e.boneMark = Math.max(0, e.boneMark - 1);
        h.decoys = Math.min(3, h.decoys + 1);
        e.weakenTurns = Math.max(e.weakenTurns, 2);
        pushFloat(session, 'hero', '虚实骨牢 +1替身!', '#cfa0ff', true);
        break;
      }
    }
    return rx;
  }

  function dealDamageToEnemy(session, rawAmt, pathId, opts) {
    const o = opts || {};
    const e = session.enemy;
    const h = session.hero;
    if (!o.isDot && !o.isReaction) cue(session, 'slash', pathId, 'enemy');

    let mult = S.getPathMultiplier(session.state, pathId);
    if (h.corrosion >= 75) mult *= 1.24;
    else if (h.corrosion >= 40) mult *= 1.12;
    if (h.overdriveTurns > 0) mult *= 1.22;
    if (e.breakArmorTurns > 0) mult *= 1.18;
    mult *= getSurgeMult(session);
    mult = S.softCompressMult(mult);

    if (e.mech === 'dual_polarity' && e.polarity && !o.isDot && !o.isReaction) {
      const blocked = (e.polarity === 'anti_thunder' && (pathId === 'thunder' || pathId === 'illusion')) ||
        (e.polarity === 'anti_rot' && (pathId === 'rot' || pathId === 'blood'));
      if (blocked) {
        mult *= 0.45;
        damageHero(session, Math.round(e.atk * 0.28), '极性反击', { noReflect: true });
        pushFloat(session, 'enemy', '极性阻挡!', '#79b8ff');
      } else {
        mult *= 1.38;
        pushFloat(session, 'enemy', '克制破壳!', '#ffe07a');
      }
    }

    let dmg = Math.max(1, Math.round(rawAmt * mult));
    if (e.thornTurns > 0 && !o.isDot && !o.noReflect && !o.isReaction) {
      const refl = Math.round(dmg * 0.45);
      session.diagnostics.hitThorns++;
      damageHero(session, refl, '百骨反刺', { noReflect: true, noDodge: true });
      pushFloat(session, 'hero', `反刺 -${refl}`, '#e2d8c0');
    }

    if (e.shield > 0 && !o.ignoreShield) {
      const shieldBonus = o.shredShield ? 1.8 : 1.0;
      const breakVal = Math.round(dmg * shieldBonus);
      if (breakVal >= e.shield) {
        const leftover = Math.max(0, Math.round((breakVal - e.shield) / shieldBonus));
        e.shield = 0;
        e.regenShellTurns = 0;
        pushFloat(session, 'enemy', '护壳崩碎!', '#7ef29d', true);
        addLog(session, `轰碎【${e.name}】护壳！`);
        if (o.affixId === 'breaker' && !h.breakerUsed) {
          h.breakerUsed = true;
          h.ap = Math.min(4, h.ap + 1);
          pushFloat(session, 'hero', '连震 +1 AP!', '#ffe07a', true);
        }
        dmg = leftover;
      } else {
        e.shield -= breakVal;
        pushFloat(session, 'enemy', `盾 -${breakVal}`, '#b7d8c2');
        return 0;
      }
    }

    e.hp = Math.max(0, e.hp - dmg);
    e.flash = 0.22;
    session.shake = Math.max(session.shake, o.big ? 7 : 3);
    const col = (D.PATHS[pathId] && D.PATHS[pathId].color) || '#f5ecd8';
    pushFloat(session, 'enemy', `${o.prefix || ''}-${dmg}`, col, o.big);
    spawnParticles(session, 'enemy', col, o.big ? 18 : 9);

    // 融脉毒肺：每回合首攻自动叠加 1 层腐斑
    if (!o.isDot && !o.isReaction && !h.firstAtkUsed && session.state.organs?.lung) {
      h.firstAtkUsed = true;
      e.rotStacks = Math.min(9, e.rotStacks + 1);
    }
    const totalSteal = (session.stats.lifesteal || 0) + (o.lifesteal || 0);
    if (!o.isDot && totalSteal > 0 && dmg > 0) healHero(session, dmg * totalSteal, o.overShield);

    // 阶段阈值触发（仅 Boss）
    if (e.hp > 0 && e.isBoss) {
      const ratio = e.hp / e.maxHp;
      if (e.mech === 'dual_polarity' && ratio <= (e.phaseIdx === 0 ? 0.66 : 0.33) && e.phaseIdx < 2) {
        e.phaseIdx++;
        e.polarity = e.polarity === 'anti_thunder' ? 'anti_rot' : 'anti_thunder';
        pushFloat(session, 'enemy', e.polarity === 'anti_thunder' ? '切·雷幻绝缘!' : '切·毒血绝缘!', '#78beff', true);
      } else if (e.mech === 'five_plague_cycle') {
        const thresholds = [0.72, 0.44, 0.20];
        if (e.phaseIdx < thresholds.length && ratio <= thresholds[e.phaseIdx]) {
          e.phaseIdx++;
          e.shield += Math.round(e.maxHp * 0.10);
          addCorrosion(session, 12);
          pushFloat(session, 'enemy', `五病转相(${e.phaseIdx}/3)!`, '#d79eff', true);
        }
      }
    }

    if (e.hp <= 0) {
      if (o.affixId === 'corpseborn') {
        h.essence = Math.min(h.maxEssence, h.essence + Math.round(h.maxEssence * 0.35));
      }
      finishBattle(session, true);
    }
    return dmg;
  }

  function applyGuStatusAndEffect(session, tpl, inst, baseAtk) {
    const h = session.hero;
    const e = session.enemy;
    // 基础流派状态印记（驱动十大跨道反应！）
    if (tpl.path === 'rot') e.rotStacks = Math.min(9, e.rotStacks + 1);
    if (tpl.path === 'blood') e.bloodPlague = Math.min(5, e.bloodPlague + 1);
    if (tpl.path === 'thunder') e.voltLag = Math.min(4, e.voltLag + 1);
    if (tpl.path === 'bone') e.boneMark = Math.min(4, e.boneMark + 1);

    switch (tpl.effect) {
      case 'rot_stack': e.rotStacks = Math.min(9, e.rotStacks + Math.max(1, Math.round(tpl.effVal) - 1)); break;
      case 'shield': gainHeroShield(session, h.maxHp * tpl.effVal); break;
      case 'interrupt_light': tryInterruptEnemy(session, 0.9); break;
      case 'hallucinate': e.hallucinate = Math.min(6, e.hallucinate + Math.round(tpl.effVal)); break;
      case 'calm_veil':
        addCorrosion(session, -tpl.effVal);
        gainHeroShield(session, h.maxHp * 0.14);
        break;
      case 'shred_detonate':
        e.rotStacks = Math.min(9, e.rotStacks + Math.round(tpl.effVal));
        if (e.rotStacks >= 3) dealDamageToEnemy(session, baseAtk * 0.24 * e.rotStacks, 'rot', { isDot: true, shredShield: true, prefix: '蚀穿 ' });
        break;
      case 'blood_pact':
        applyHeroSelfDamage(session, h.maxHp * 0.06, '燃血');
        break;
      case 'thorn_shield':
        gainHeroShield(session, h.maxHp * tpl.effVal);
        h.thornTurns = Math.max(h.thornTurns, 2);
        break;
      case 'hard_interrupt':
        tryInterruptEnemy(session, 1.15);
        break;
      case 'decoy':
        h.decoys = Math.min(3, h.decoys + Math.round(tpl.effVal));
        pushFloat(session, 'hero', `替身菌茧×${h.decoys}`, '#c594ff');
        break;
      case 'restore_essence':
        h.essence = Math.min(h.maxEssence, h.essence + Math.round(tpl.effVal * 0.72));
        addCorrosion(session, -8);
        pushFloat(session, 'hero', `+${Math.round(tpl.effVal * 0.72)} 真元`, '#78c8ff', true);
        break;
      case 'plague_burst':
        e.rotStacks = Math.min(9, e.rotStacks + 2);
        dealDamageToEnemy(session, baseAtk * 0.34 * e.rotStacks, 'rot', { isDot: true, shredShield: true, big: true, prefix: '万瘟 ' });
        break;
      case 'blood_skull':
        applyHeroSelfDamage(session, h.maxHp * 0.08, '血颅');
        break;
      case 'shield_slam':
        gainHeroShield(session, h.maxHp * 0.22);
        if (h.shield > 0) dealDamageToEnemy(session, h.shield * 0.9, 'bone', { isDot: true, big: true, prefix: '骨矛 ' });
        break;
      case 'volt_web':
        tryInterruptEnemy(session, 1.2);
        e.voltWebTurns = Math.max(e.voltWebTurns, 2);
        break;
      case 'steal_mirror':
        if (e.shield > 0) {
          const st = Math.round(e.shield * 0.65);
          e.shield -= st; h.shield += st;
          pushFloat(session, 'hero', `窃盾+${st}`, '#c594ff');
        }
        e.hallucinate = Math.min(6, e.hallucinate + 2);
        h.decoys = Math.min(3, h.decoys + 1);
        break;
      case 'abyss_rot':
        e.rotStacks = Math.min(9, e.rotStacks + 3);
        dealDamageToEnemy(session, Math.round(e.maxHp * (e.isBoss ? 0.015 : 0.03) * e.rotStacks), 'rot', { isDot: true, shredShield: true, big: true, prefix: '腐渊 ' });
        break;
      case 'overclock_stun':
        tryInterruptEnemy(session, 1.3);
        h.essence = Math.min(h.maxEssence, h.essence + 22);
        break;
      case 'nightmare_lock':
        tryInterruptEnemy(session, 1.25);
        e.stunTurns = Math.max(e.stunTurns, 1);
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        break;
      case 'undying_bone':
        gainHeroShield(session, h.maxHp * 0.45);
        break;
      case 'spring_autumn':
        addCorrosion(session, -32);
        healHero(session, h.maxHp * 0.42, true);
        break;
      case 'mother_hive':
        e.rotStacks = Math.min(9, e.rotStacks + 3);
        tryInterruptEnemy(session, 1.2);
        break;
      case 'mad_laugh':
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        break;
      case 'blood_bone_twin':
        gainHeroShield(session, h.maxHp * 0.24);
        break;
      case 'reverse_volt':
        tryInterruptEnemy(session, 1.1);
        if (e.rotStacks > 0) {
          h.essence = Math.min(h.maxEssence, h.essence + e.rotStacks * 6);
        }
        break;
      case 'blind_eater': {
        const stolen = Math.min(e.essence, 18);
        e.essence -= stolen;
        h.essence = Math.min(h.maxEssence, h.essence + stolen);
        break;
      }
      default: break;
    }

    // 野生基因词条额外效果
    if (inst && inst.affixId) {
      if (inst.affixId === 'plated') gainHeroShield(session, h.maxHp * 0.08);
      else if (inst.affixId === 'corrosive') e.rotStacks = Math.min(9, e.rotStacks + 1);
      else if (inst.affixId === 'siphon') {
        const st = Math.min(e.essence, 4);
        e.essence -= st; h.essence = Math.min(h.maxEssence, h.essence + st);
      } else if (inst.affixId === 'serene') addCorrosion(session, -4);
      else if (inst.affixId === 'frenzy') h.frenzyNextReact = 0.18;
      else if (inst.affixId === 'bloodgreed' && e.shield > 0) {
        const st = Math.round(e.shield * 0.12);
        e.shield -= st; h.shield += st;
      }
    }
  }

  function checkHighCorrosionBacklash(session) {
    const h = session.hero;
    if (session.stats.keystones.has('mad_eye')) return false;
    if (h.corrosion >= 75 && h.corrosion < 100) {
      if (Math.random() < 0.24) {
        const dmg = Math.round(h.maxHp * 0.09);
        applyHeroSelfDamage(session, dmg, '菌蚀反噬');
        cue(session, 'backlash', 'blood', 'hero');
        addLog(session, `【菌蚀反噬！】菌蚀(${h.corrosion}%)临界导致催动断招，自损 -${dmg}！`);
        if (window.GzrAudio) window.GzrAudio.backlash?.();
        return true;
      }
    }
    return false;
  }

  // ==================== 玩家回合指令 ====================
  function castGu(session, slotIdx) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    if (session.phase !== 'player') return { ok: false, msg: '敌方行动中...' };
    const h = session.hero;
    if (h.ap < 1) return { ok: false, msg: '本回合行动点（AP）已耗尽，请按 [Space] 结束回合！' };
    const slot = session.guSlots[slotIdx];
    if (!slot) return { ok: false, msg: '空战槽' };
    const cmd = S.canCommandGu(session.state, slot.inst);
    if (!cmd.ok) return { ok: false, msg: cmd.reason };
    if (slot.cdLeft > 0) return { ok: false, msg: `冷却中（余 ${slot.cdLeft} 回合）` };
    const cost = getGuEssenceCost(session, slot);
    if (h.essence < cost) {
      session.diagnostics.ranOutEssence++;
      return { ok: false, msg: `真元不足（需 ${cost}，现 ${Math.floor(h.essence)}）！可捏元石或用 0元【敛息/菌拳】！` };
    }

    h.ap -= 1;
    h.essence -= cost;
    slot.cdLeft = slot.tpl.rank >= 4 ? 2 : (slot.tpl.effect === 'decoy' || slot.tpl.effect === 'restore_essence' ? 2 : 1);
    session.castCount++;
    h.lunge = 1;

    const frenzyAdd = slot.inst.affixId === 'frenzy' ? 5 : 0;
    addCorrosion(session, (slot.tpl.corrAdd || 0) + (cmd.extraCorr || 0) + frenzyAdd);
    if (checkHighCorrosionBacklash(session)) return { ok: true, backlashed: true };

    // 先检查是否引爆已有跨道变异反应！（后手命中触发）
    const baseAtk = session.stats.atk;
    const hungerMult = slot.inst.hunger >= 85 ? 1.06 : (slot.inst.hunger < 45 ? 0.82 : 1.0);
    const loneMult = slot.inst.affixId === 'lone' && session.guSlots.length <= 2 ? 1.22 : 1.0;
    const effRank = slot.inst.sealedByTime ? Math.min(slot.tpl.rank, session.state.rank) : slot.tpl.rank;
    const sealRatio = slot.inst.sealedByTime && slot.tpl.rank > session.state.rank ? (session.state.rank / slot.tpl.rank) : 1.0;
    const rankScale = 1 + (effRank - 1) * 0.05;

    if (slot.tpl.mult > 0) {
      const dmgMult = slot.tpl.mult * sealRatio * rankScale * hungerMult * loneMult * (cmd.dmgMult || 1) * (slot.inst.quality || 1);
      const extraLifesteal = (['lifesteal', 'blood_pact', 'blood_skull', 'asura_drain', 'blood_bone_twin'].includes(slot.tpl.effect) ? slot.tpl.effVal : 0) + (slot.inst.affixId === 'bloodgreed' ? 0.18 : 0);
      const shred = ['shred_detonate', 'plague_burst', 'abyss_rot', 'mother_hive'].includes(slot.tpl.effect);
      const ignoreShield = ['spring_autumn', 'blind_eater'].includes(slot.tpl.effect);
      dealDamageToEnemy(session, baseAtk * dmgMult, slot.tpl.path, {
        lifesteal: extraLifesteal, shredShield: shred, ignoreShield,
        overShield: slot.tpl.effect === 'asura_drain', big: slot.tpl.rank >= 4, affixId: slot.inst.affixId
      });
    }

    if (!session.done) tryCrossReaction(session, slot.tpl.path, baseAtk);
    if (!session.done) applyGuStatusAndEffect(session, slot.tpl, slot.inst, baseAtk);
    addLog(session, `催动【${slot.tpl.name}】${cmd.note ? `(${cmd.note})` : ''}！`);
    return { ok: true };
  }

  function executeKillerMoveNow(session, km) {
    const h = session.hero;
    const e = session.enemy;
    const baseAtk = session.stats.atk;
    h.lunge = 1;
    session.killerUsedCount++;
    session.state.flags.usedKillerInBattle = true;
    cue(session, 'banner', km.path, 'enemy', km.name);
    cue(session, 'killer', km.path, 'enemy', km.name);

    let mult = km.mult;
    let extraTrueDmg = 0;
    // 阵眼引信触发！
    if (km.fuseId === 'fuse_corr' && h.corrosion >= 55) {
      addCorrosion(session, -15);
      pushFloat(session, 'hero', '蚀渊降蚀-15', '#7ee0a8');
    } else if (km.fuseId === 'fuse_armor' && h.shield > 0) {
      extraTrueDmg = Math.round(h.shield * 1.2);
      h.shield = 0;
      pushFloat(session, 'enemy', `碎甲真伤 -${extraTrueDmg}!`, '#f3e6ca', true);
    } else if (km.fuseId === 'fuse_drain') {
      const debuffs = (e.rotStacks > 0 ? 1 : 0) + (e.bloodPlague > 0 ? 1 : 0) + (e.hallucinate > 0 ? 1 : 0) + (e.voltLag > 0 ? 1 : 0) + (e.breakArmorTurns > 0 ? 1 : 0);
      if (debuffs > 0) {
        const dr = Math.min(e.essence, debuffs * 8);
        e.essence -= dr;
        h.essence = Math.min(h.maxEssence, h.essence + debuffs * 6);
        pushFloat(session, 'enemy', `榨元 -${dr}`, '#72bfff');
      }
    } else if (km.fuseId === 'fuse_organs') {
      mult *= (1 + session.stats.organTypes * 0.12);
    }

    dealDamageToEnemy(session, baseAtk * mult, km.path, { shredShield: true, big: true, lifesteal: km.path === 'blood' ? 0.35 : 0 });
    if (extraTrueDmg > 0 && !session.done) {
      e.hp = Math.max(0, e.hp - extraTrueDmg);
      if (e.hp <= 0) finishBattle(session, true);
    }
    if (!session.done) tryCrossReaction(session, km.path, baseAtk);
    if (!session.done) {
      if (['volt_rot_pierce', 'phantom_volt_flash', 'bone_thunder_spear', 'volt_illusion_cage', 'immortal_convergence'].includes(km.effect)) {
        tryInterruptEnemy(session, 1.2);
      }
      if (km.effect === 'rot_mist_storm') { e.rotStacks = Math.min(9, e.rotStacks + 3); e.hallucinate = Math.min(6, e.hallucinate + 2); }
      else if (km.effect === 'blood_bone_armor') gainHeroShield(session, h.maxHp * 0.32);
      else if (km.effect === 'bone_calm_fortress') { gainHeroShield(session, h.maxHp * 0.42); addCorrosion(session, -20); h.essence = Math.min(h.maxEssence, h.essence + 22); }
      else if (km.effect === 'phantom_volt_flash') { h.decoys = Math.min(3, h.decoys + 1); e.hallucinate = Math.min(6, e.hallucinate + 2); }
      else if (km.effect === 'immortal_convergence') { healHero(session, h.maxHp * 0.25, true); addCorrosion(session, -18); }
    }
    addLog(session, `轰出杀招【${km.name}】！`);
  }

  function castKillerMove(session, kmIdx) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    if (session.phase !== 'player') return { ok: false, msg: '敌方行动中...' };
    const h = session.hero;
    const slot = session.killerSlots[kmIdx];
    if (!slot) return { ok: false, msg: '未配置此杀招槽' };
    if (slot.cdLeft > 0) return { ok: false, msg: `杀招冷却中（余 ${slot.cdLeft} 回合）` };
    if (h.channelingKm) return { ok: false, msg: '已有杀招正在结阵蓄力！' };

    const km = slot.km;
    const apNeed = km.needsChannel ? 1 : 2;
    if (h.ap < apNeed) return { ok: false, msg: `需要 ${apNeed} AP（当前 ${h.ap} AP）！` };
    const halfCost = km.fuseId === 'fuse_corr' && h.corrosion >= 55;
    const cost = halfCost ? Math.round(km.essenceCost * 0.5) : km.essenceCost;
    if (h.essence < cost) return { ok: false, msg: `真元不足（需 ${cost}）！` };

    h.ap -= apNeed;
    h.essence -= cost;
    slot.cdLeft = km.cd || 3;
    addCorrosion(session, km.corrAdd || 10);
    if (checkHighCorrosionBacklash(session)) return { ok: true, backlashed: true };

    if (km.needsChannel) {
      h.channelingKm = { km, slotIdx: kmIdx };
      cue(session, 'wave', km.path, 'hero');
      pushFloat(session, 'hero', `结阵蓄力 · ${km.name}!`, '#ffe082', true);
      addLog(session, `起手结阵蓄力重型杀招【${km.name}】！（下回合自动轰出，护好自身防破阵反噬！）`);
      return { ok: true, channeling: true };
    }
    executeKillerMoveNow(session, km);
    return { ok: true };
  }

  function basicFist(session) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可出招' };
    const h = session.hero;
    if (h.ap < 1) return { ok: false, msg: '本回合 AP 已用尽' };
    h.ap -= 1;
    h.lunge = 0.7;
    h.essence = Math.min(h.maxEssence, h.essence + 6);
    dealDamageToEnemy(session, session.stats.atk * 0.58, 'bone', { prefix: '菌拳 ' });
    pushFloat(session, 'hero', '+6 真元', '#78c8ff');
    addLog(session, '打出【菌拳袭扰】(0元)，顺势回气 +6 真元！');
    return { ok: true };
  }

  function meditate(session) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可调息' };
    const h = session.hero;
    if (h.ap < 1) return { ok: false, msg: '本回合 AP 已用尽' };
    h.ap -= 1;
    h.essence = Math.min(h.maxEssence, h.essence + 14);
    addCorrosion(session, -8);
    cue(session, 'wave', 'meta', 'hero');
    pushFloat(session, 'hero', '敛息 +14元 -8蚀', '#8de4ad', true);
    addLog(session, '行【敛息提元】(0元)：回复 +14 真元并压降 -8 菌蚀！');
    return { ok: true };
  }

  function pinchStone(session) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可捏元石' };
    const h = session.hero;
    if (h.pinchLeft <= 0) return { ok: false, msg: '本场战斗最多捏碎 2 次元石（再捏窍壁不支）！' };
    const cost = S.getRankDef(session.state.rank).pinchCost || 8;
    if (session.state.stones < cost) return { ok: false, msg: `元石不足（需 ${cost} 元石，当前 ${session.state.stones}）！` };
    session.state.stones -= cost;
    h.pinchLeft--;
    const gain = Math.round(h.maxEssence * 0.45);
    h.essence = Math.min(h.maxEssence, h.essence + gain);
    cue(session, 'wave', 'meta', 'hero');
    pushFloat(session, 'hero', `捏元石 +${gain}元!`, '#ffd97a', true);
    addLog(session, `狠心捏碎 ${cost} 块【元石】强吸真元 +${gain}！（余 ${h.pinchLeft} 次）`);
    if (window.GzrAudio) window.GzrAudio.pinch?.();
    return { ok: true };
  }

  function triggerOverdrive(session) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可暴走' };
    const h = session.hero;
    if (h.overdriveTurns > 0) return { ok: false, msg: '已处于【病菌暴走】状态！' };
    if (h.corrosion < 40) return { ok: false, msg: '需菌蚀 ≥ 40% 方可引燃【病菌暴走】！' };
    h.overdriveTurns = 2;
    h.essence = Math.min(h.maxEssence, h.essence + 32);
    addCorrosion(session, 16);
    session.shake = 8;
    cue(session, 'wave', 'blood', 'hero');
    pushFloat(session, 'hero', '☠ 病菌暴走! +32元', '#ff4d6d', true);
    addLog(session, '引燃【病菌暴走】(0AP)！瞬回 +32 真元、2 回合增伤 +22%（菌蚀 +16）！');
    return { ok: true };
  }

  function useBattleItem(session, itemId) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可用药' };
    if ((session.state.items[itemId] || 0) < 1) return { ok: false, msg: '行囊中无此战备！' };
    const h = session.hero;
    if (itemId === 'calm_powder') {
      session.state.items.calm_powder--;
      addCorrosion(session, -30);
      pushFloat(session, 'hero', '稳菌散 -30蚀', '#7ee0a8', true);
      addLog(session, '吞服【稳菌散】，压降 30 菌蚀！');
      return { ok: true };
    }
    if (itemId === 'blood_plasma') {
      session.state.items.blood_plasma--;
      healHero(session, h.maxHp * 0.28, false);
      addLog(session, '饮下【精血浆】急救回血！');
      return { ok: true };
    }
    if (itemId === 'spore_bomb') {
      session.state.items.spore_bomb--;
      session.enemy.rotStacks = Math.min(9, session.enemy.rotStacks + 3);
      dealDamageToEnemy(session, session.stats.atk * 1.10, 'rot', { shredShield: true, big: true, prefix: '爆孢 ' });
      addLog(session, '掷出【爆孢毒囊】破盾并叠 3 层【腐斑】！');
      return { ok: true };
    }
    return { ok: false, msg: '此物不可于战中使用。' };
  }

  // ==================== 悬停预演（不剧透未知反应，仅提示已点亮规律与红线！） ====================
  function previewAction(session, kind, val) {
    if (!session || session.done) return null;
    const h = session.hero;
    const e = session.enemy;
    const disc = session.state.discoveredReactions || [];
    if (kind === 'gu') {
      const slot = session.guSlots[val];
      if (!slot) return null;
      const cmd = S.canCommandGu(session.state, slot.inst);
      const cost = getGuEssenceCost(session, slot);
      const rx = findMatchingReaction(e, slot.tpl.path);
      const knownRx = rx && disc.includes(rx.id) ? rx : null;
      let estDmg = 0;
      if (slot.tpl.mult > 0 && cmd.ok) {
        let m = S.getPathMultiplier(session.state, slot.tpl.path) * (h.corrosion >= 75 ? 1.24 : h.corrosion >= 40 ? 1.12 : 1) * (h.overdriveTurns > 0 ? 1.22 : 1) * (e.breakArmorTurns > 0 ? 1.18 : 1);
        m = S.softCompressMult(m * getSurgeMult(session));
        estDmg = Math.round(session.stats.atk * slot.tpl.mult * (cmd.dmgMult || 1) * m);
      }
      return {
        name: slot.tpl.name, apCost: 1, cost,
        corrDelta: (slot.tpl.corrAdd || 0) + (cmd.extraCorr || 0) + (slot.inst.affixId === 'frenzy' ? 5 : 0),
        estDmg, lockedReason: cmd.ok ? null : cmd.reason,
        knownReaction: knownRx ? knownRx.short : null
      };
    }
    if (kind === 'km') {
      const slot = session.killerSlots[val];
      if (!slot) return null;
      const km = slot.km;
      const rx = findMatchingReaction(e, km.path);
      const knownRx = rx && disc.includes(rx.id) ? rx : null;
      const estDmg = Math.round(session.stats.atk * km.mult * S.softCompressMult(S.getPathMultiplier(session.state, km.path)));
      return {
        name: km.name, apCost: km.needsChannel ? 1 : 2,
        cost: (km.fuseId === 'fuse_corr' && h.corrosion >= 55) ? Math.round(km.essenceCost * 0.5) : km.essenceCost,
        corrDelta: km.corrAdd, estDmg, needsChannel: km.needsChannel,
        knownReaction: knownRx ? knownRx.short : null
      };
    }
    return null;
  }

  // ==================== 敌方回合与下一回合结算 ====================
  function endPlayerTurn(session, immediate) {
    if (session.done || session.phase !== 'player') return { ok: false, msg: '当前不可结束回合' };
    session.phase = 'enemy_delay';
    session.enemyDelay = immediate ? 0 : (session.fast ? 0.16 : 0.42);
    if (immediate) runEnemyTurn(session);
    return { ok: true };
  }

  function runEnemyTurn(session) {
    if (session.done) return;
    const e = session.enemy;
    const h = session.hero;

    // 1. 敌方回合初腐斑结算（支持规则核【倒流腐囊】抽真元！）
    if (e.rotStacks > 0) {
      if (session.stats.keystones.has('mana_rot')) {
        const stolen = Math.min(e.essence, e.rotStacks * 4);
        e.essence -= stolen;
        h.essence = Math.min(h.maxEssence, h.essence + stolen);
        pushFloat(session, 'enemy', `倒流窃元 -${stolen}`, '#63d284');
      } else {
        const rotDmg = Math.max(4, Math.round(session.stats.atk * 0.18 * e.rotStacks));
        dealDamageToEnemy(session, rotDmg, 'rot', { isDot: true, noReflect: true, prefix: '腐 ' });
        if (session.done) return;
      }
    }

    // 2. 敌方回血壳结算（支持【溃血烂疮】反转回血变掉血！）
    if (e.regenShellTurns > 0 && e.shield > 0) {
      const amt = Math.round(e.maxHp * 0.14);
      if (e.healInvertTurns > 0) {
        e.hp = Math.max(0, e.hp - amt);
        pushFloat(session, 'enemy', `溃血反噬 -${amt}!`, '#ff5568', true);
        addLog(session, `【溃血烂疮】生效！敌方回血壳反转为掉血 -${amt}！`);
        if (e.hp <= 0) { finishBattle(session, true); return; }
      } else {
        e.hp = Math.min(e.maxHp, e.hp + amt);
        session.diagnostics.shellHealed += amt;
        pushFloat(session, 'enemy', `毒壳回血 +${amt}`, '#6de08c');
      }
    }

    // 3. 敌方真元自然回复（受腐雷麻痹封锁）
    if (e.noRegenTurns > 0) {
      e.noRegenTurns--;
      pushFloat(session, 'enemy', '雷痹禁回元!', '#78beff');
    } else {
      e.essence = Math.min(e.maxEssence, e.essence + e.turnRegen);
    }

    // 4. 雷网反殛
    if (e.voltWebTurns > 0) {
      e.voltWebTurns--;
      dealDamageToEnemy(session, session.stats.atk * 0.55, 'thunder', { isDot: true, noReflect: true, prefix: '雷网 ' });
      if (session.done) return;
    }

    // 5. 敌方行动判定
    if (e.stunTurns > 0) {
      e.stunTurns--;
      pushFloat(session, 'enemy', '晕眩跳过!', '#9ad0ff', true);
      addLog(session, `【${e.name}】受创晕眩，错失行动！`);
    } else if (e.intent) {
      const intent = e.intent;
      // 致幻偏斜自伤检查
      let halluSelf = false;
      if (e.hallucinate > 0) {
        e.hallucinate--;
        const missP = session.state.organs?.eye ? 0.42 : 0.28;
        if (Math.random() < missP) {
          halluSelf = true;
          const selfHit = Math.round(e.atk * 0.58);
          e.hp = Math.max(1, e.hp - selfHit);
          pushFloat(session, 'enemy', `致幻自伤 -${selfHit}!`, '#c996ff', true);
          addLog(session, `【${e.name}】致幻失智，「${intent.name}」挥空反伤自身 -${selfHit}！`);
        }
      }

      if (!halluSelf) {
        // 双真元条核心机制：敌方真元不足时的窘境！
        if (e.essence < (intent.essenceCost || 0)) {
          if (e.isCultivator && e.pinchLeft > 0) {
            e.pinchLeft--;
            const gain = Math.round(e.maxEssence * 0.45);
            e.essence = Math.min(e.maxEssence, e.essence + gain);
            e.breakArmorTurns = Math.max(e.breakArmorTurns, 1);
            pushFloat(session, 'enemy', `敌捏元石 +${gain}元(破绽!)`, '#ffd97a', true);
            addLog(session, `【${e.name}】真元枯竭被迫捏碎元石急补 +${gain}，露出 1 回合破甲破绽！`);
          } else {
            e.lunge = 0.6;
            const weakDmg = Math.round(e.atk * 0.55 * (e.weakenTurns > 0 ? 0.82 : 1));
            damageHero(session, weakDmg, '气竭扑击');
            addLog(session, `【${e.name}】真元枯竭，仅能打出虚弱扑击！`);
          }
        } else {
          e.essence -= (intent.essenceCost || 0);
          e.lunge = 1;
          cue(session, 'slash', e.path, 'hero');
          let atkMod = (e.weakenTurns > 0 ? 0.82 : 1) * (e.frenzyTurns > 0 ? 1.12 : 1);
          if (session.stats.keystones.has('mana_rot') && e.rotStacks > 0) {
            atkMod *= Math.max(0.72, 1 - e.rotStacks * 0.04);
          }
          const dmg = Math.round(e.atk * (intent.mult || 1.0) * atkMod);

          if (intent.type === 'shell') {
            e.shield += Math.round(e.maxHp * 0.16);
            e.regenShellTurns = 2;
            pushFloat(session, 'enemy', '张开毒瘴回血壳!', '#68e08d', true);
            damageHero(session, dmg, intent.name);
          } else if (intent.type === 'thorns') {
            e.thornTurns = 2;
            pushFloat(session, 'enemy', '百骨反刺(45%)!', '#e6dcc3', true);
            damageHero(session, dmg, intent.name);
          } else if (intent.type === 'heavy_leech') {
            damageHero(session, dmg, intent.name, { isBurst: true });
            const heal = Math.round(e.maxHp * 0.12);
            if (e.healInvertTurns > 0) {
              e.hp = Math.max(1, e.hp - heal);
              pushFloat(session, 'enemy', `溃血反伤 -${heal}!`, '#ff596a', true);
            } else {
              e.hp = Math.min(e.maxHp, e.hp + heal);
              pushFloat(session, 'enemy', `嗜血 +${heal}`, '#ff596a', true);
            }
          } else if (intent.type === 'polarity') {
            e.polarity = intent.nextPol;
            pushFloat(session, 'enemy', intent.name, '#78beff', true);
            damageHero(session, dmg, intent.name);
          } else if (intent.type === 'plague_tide') {
            addCorrosion(session, 16);
            damageHero(session, dmg, intent.name, { isBurst: true });
          } else {
            damageHero(session, dmg, intent.name, { isBurst: intent.type === 'heavy' });
            if (intent.id === 'mire_spit') addCorrosion(session, 6);
          }
        }
      }
    }

    if (session.done) return;

    // 递减敌方回合计时
    if (e.thornTurns > 0) e.thornTurns--;
    if (e.regenShellTurns > 0) e.regenShellTurns--;
    if (e.breakArmorTurns > 0) e.breakArmorTurns--;
    if (e.healInvertTurns > 0) e.healInvertTurns--;
    if (e.frenzyTurns > 0) e.frenzyTurns--;
    if (e.weakenTurns > 0) e.weakenTurns--;

    e.intent = pickNextIntent(session);
    startPlayerTurn(session);
  }

  function startPlayerTurn(session) {
    if (session.done) return;
    session.turn++;
    if (session.turnLimit > 0 && session.turn > session.turnLimit) {
      addLog(session, `【试炼超时！】已超过 ${session.turnLimit} 回合死限，炉火合拢败北！`);
      finishBattle(session, false);
      return;
    }
    const h = session.hero;
    session.phase = 'player';
    h.ap = h.maxAp;
    h.firstAtkUsed = false;
    h.frenzyNextReact = 0;

    // 护甲跨回合衰减 35%（绝壁菌锁免疫衰减！）
    if (h.shield > 0 && !session.stats.keystones.has('iron_lock')) {
      h.shield = Math.floor(h.shield * 0.65);
    }
    h.essence = Math.min(h.maxEssence, h.essence + h.turnRegen);
    if (h.overdriveTurns > 0) h.overdriveTurns--;
    if (h.thornTurns > 0) h.thornTurns--;
    for (const s of session.guSlots) if (s.cdLeft > 0) s.cdLeft--;
    for (const k of session.killerSlots) if (k.cdLeft > 0) k.cdLeft--;

    // 血霉心脏融脉：回合初自损 3% 换 +6 真元
    if (session.state.organs?.heart) {
      applyHeroSelfDamage(session, h.maxHp * 0.03, '血心');
      h.essence = Math.min(h.maxEssence, h.essence + 6);
    }
    if (h.corrosion >= 40) {
      const burn = Math.max(2, Math.round(h.maxHp * 0.03));
      h.hp = Math.max(1, h.hp - burn);
    }
    if (getSurgeMult(session) > 1.0 && session.turn === (session.enemy.isBoss ? 14 : 10)) {
      addLog(session, '⚠【腐瘴狂潮！】战局持久引发瘴潮，双方每回合伤害 +12%、护甲获取 -15%！');
    }

    // 若上回合在结阵蓄力重型杀招 -> 本回合自动轰出！
    if (h.channelingKm && h.stunTurns <= 0) {
      const ch = h.channelingKm;
      h.channelingKm = null;
      executeKillerMoveNow(session, ch.km);
      if (session.done) return;
    }

    if (h.stunTurns > 0) {
      h.stunTurns--;
      addLog(session, '你处于晕眩状态，本回合无法行动！');
      endPlayerTurn(session, false);
    }
  }

  function finishBattle(session, won) {
    if (session.done) return;
    session.done = true;
    session.phase = 'done';
    session.won = Boolean(won);
    if (session.isDummy) {
      addLog(session, won ? '【演武木桩击碎！】零消耗测演圆满结束。' : '【演武终止】状态完全恢复无损。');
      return;
    }
    session.state.corrosion = Math.round(session.hero.corrosion);
    if (won) {
      session.state.hp = Math.min(session.hero.maxHp, Math.max(1, session.hero.hp));
      addLog(session, `第 ${session.turn} 回合斩落【${session.enemy.name}】！胜出！`);
    } else {
      session.state.hp = Math.max(1, Math.round(session.hero.maxHp * 0.25));
      session.state.corrosion = S.clamp(session.state.corrosion + 10, 0, 90);
      addLog(session, `不敌【${session.enemy.name}】，重伤遁走！`);
    }
  }

  function diagnoseDefeat(session) {
    const d = session.diagnostics;
    if (session.turnLimit > 0 && session.turn > session.turnLimit) return `败因诊断：超出 ${session.turnLimit} 回合死限，请强化跨道爆发或破阵效率！`;
    if (d.corrBooms > 0) return '败因诊断：菌蚀冲破 100% 引发菌爆自炸，请善用【敛息提元】或稳菌散控蚀！';
    if (d.hitThorns >= 2) return '败因诊断：反复硬砍敌方 45%【百骨反刺】，试试用【雷滞+骨癣】震骨崩阵或反刺期敛息！';
    if (d.shellHealed > session.enemy.maxHp * 0.2) return '败因诊断：敌方回血壳未被压制（提示：毒腐配血霉或可反转敌方回血！）。';
    if (d.ranOutEssence > 0) return '败因诊断：真元续航断链，可适时战中【捏元石】、装聚元母菌或打【敛息提元】！';
    return '败因诊断：敌势凶猛，建议回菌窍用【腐木桩】调校跨道反应与融脉体系再战！';
  }

  // ==================== 回合制托管 AI（供手动托管 & 自动化全维压测使用！） ====================
  function runAutoTurnStep(session) {
    if (session.done || session.phase !== 'player') return;
    const h = session.hero;
    const e = session.enemy;

    if (h.corrosion >= 76 && (session.state.items.calm_powder || 0) > 0) {
      useBattleItem(session, 'calm_powder');
      return;
    }
    if (h.hp < h.maxHp * 0.42 && (session.state.items.blood_plasma || 0) > 0 && !session.stats.keystones.has('pain_core')) {
      useBattleItem(session, 'blood_plasma');
      return;
    }
    if (h.ap <= 0) { endPlayerTurn(session, false); return; }

    // 若真元不足以催动任何技能且有元石，且打 Boss 时才捏元石
    const usableGu = session.guSlots.map((s, idx) => ({ s, idx }))
      .filter(({ s }) => s.cdLeft <= 0 && S.canCommandGu(session.state, s.inst).ok && h.essence >= getGuEssenceCost(session, s));

    if (!usableGu.length && e.isBoss && h.pinchLeft > 0 && session.state.stones >= (S.getRankDef(session.state.rank).pinchCost || 8) && h.essence < 18) {
      pinchStone(session);
      return;
    }

    // 1. 优先打断蓄力大招
    if (e.intent && e.intent.interruptible && e.stunTurns <= 0) {
      const intItem = usableGu.find(({ s }) => ['interrupt_light', 'hard_interrupt', 'volt_web', 'overclock_stun', 'nightmare_lock', 'reverse_volt'].includes(s.tpl.effect));
      if (intItem) { castGu(session, intItem.idx); return; }
    }

    // 2. 敌方反刺期间：若能打【震骨崩阵】则先崩阵，否则只打非直伤防御/敛息
    if (e.thornTurns > 0) {
      const breakStance = usableGu.find(({ s }) => e.voltLag > 0 && s.tpl.path === 'bone');
      if (breakStance) { castGu(session, breakStance.idx); return; }
      const safe = usableGu.find(({ s }) => s.tpl.mult === 0 || ['shield', 'thorn_shield', 'decoy', 'calm_veil', 'restore_essence', 'hallucinate'].includes(s.tpl.effect));
      if (safe) { castGu(session, safe.idx); return; }
      meditate(session);
      return;
    }

    // 3. 优先释放杀招
    for (let i = 0; i < session.killerSlots.length; i++) {
      const ks = session.killerSlots[i];
      const apNeed = ks.km.needsChannel ? 1 : 2;
      if (ks.cdLeft <= 0 && !h.channelingKm && h.ap >= apNeed && h.essence >= ks.km.essenceCost && h.corrosion < 72) {
        castKillerMove(session, i);
        return;
      }
    }

    // 4. 优先引爆跨道变异反应！
    if (usableGu.length) {
      usableGu.sort((a, b) => {
        const aRx = findMatchingReaction(e, a.s.tpl.path) ? 6 : 0;
        const bRx = findMatchingReaction(e, b.s.tpl.path) ? 6 : 0;
        const aPol = e.polarity === 'anti_thunder' && ['thunder', 'illusion'].includes(a.s.tpl.path) ? -10 : (e.polarity === 'anti_rot' && ['rot', 'blood'].includes(a.s.tpl.path) ? -10 : 0);
        const bPol = e.polarity === 'anti_thunder' && ['thunder', 'illusion'].includes(b.s.tpl.path) ? -10 : (e.polarity === 'anti_rot' && ['rot', 'blood'].includes(b.s.tpl.path) ? -10 : 0);
        return (bRx + bPol + b.s.tpl.mult + b.s.tpl.rank) - (aRx + aPol + a.s.tpl.mult + a.s.tpl.rank);
      });
      castGu(session, usableGu[0].idx);
      return;
    }

    // 5. 无技能可用：低元则敛息，否则菌拳
    if (h.essence < h.maxEssence * 0.55 || h.corrosion > 55) meditate(session);
    else basicFist(session);
  }

  function step(session, dt) {
    const stepDt = Math.min(0.1, dt);
    session.time += stepDt;
    if (window.GzrVfx && typeof window.GzrVfx.stepBattleVfx === 'function') {
      window.GzrVfx.stepBattleVfx(session, session.hitStop > 0 ? stepDt * 0.35 : stepDt);
    }
    if (session.hitStop > 0) {
      session.hitStop = Math.max(0, session.hitStop - stepDt);
      session.shake = Math.max(0, session.shake - stepDt * 10);
      return;
    }
    const h = session.hero;
    const e = session.enemy;
    h.lunge = Math.max(0, h.lunge - stepDt * 2.25);
    e.lunge = Math.max(0, e.lunge - stepDt * 2.25);
    h.flash = Math.max(0, h.flash - stepDt);
    e.flash = Math.max(0, e.flash - stepDt);
    session.shake = Math.max(0, session.shake - stepDt * 24);

    for (let i = session.floats.length - 1; i >= 0; i--) {
      const f = session.floats[i];
      f.y += f.vy * stepDt; f.life -= stepDt;
      if (f.life <= 0) session.floats.splice(i, 1);
    }
    for (let i = session.particles.length - 1; i >= 0; i--) {
      const p = session.particles[i];
      p.x += p.vx * stepDt; p.y += p.vy * stepDt; p.life -= stepDt;
      if (p.life <= 0) session.particles.splice(i, 1);
    }

    if (session.done) return;
    if (session.phase === 'enemy_delay') {
      session.enemyDelay -= stepDt;
      if (session.enemyDelay <= 0) runEnemyTurn(session);
      return;
    }
    if (session.phase === 'player' && session.auto) {
      session._autoCd = (session._autoCd || 0) - stepDt;
      if (session._autoCd <= 0) {
        session._autoCd = session.fast ? 0.14 : 0.36;
        runAutoTurnStep(session);
      }
    }
  }

  // ==================== 电影级暗黑本草水墨战台渲染（升级双真元与回合意图徽章！） ====================
  const TAU = Math.PI * 2;
  const GOLD = '#c5a672';
  const BONE = '#e6d9ba';
  const styles = ['rot', 'blood', 'bone', 'thunder', 'illusion'];
  const pathColor = path => D.PATHS[path]?.color || '#d8bb7b';
  const bound = n => Math.max(0, Math.min(1, n));
  let scenery, sceneryKey;

  function line(g, points, color, width, fill) {
    g.beginPath(); g.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]);
    if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
    if (color) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
  }
  function ellipse(g, x, y, rx, ry, color, width, fill, angle = 0) {
    g.beginPath(); g.ellipse(x, y, rx, ry, angle, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (color) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
  }
  function arc(g, x, y, r, start, end, col, width) {
    g.beginPath(); g.arc(x, y, r, start, end); g.strokeStyle = col; g.lineWidth = width; g.stroke();
  }
  function mist(g, x, y, rx, ry, col) {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(-1, -1, 2, 2); g.restore();
  }

  function drawScenery(g, col, tint, style) {
    g.fillStyle = '#171b17'; g.fillRect(0, 0, 780, 340);
    mist(g, 510, 125, 570, 209, tint); mist(g, 510, 123, 285, 108, col + '23');
    const seed = (styles.indexOf(style) + 2) * 1.7;
    for (let layer = 0; layer < 3; layer++) {
      const edge = [];
      for (let x = -6; x <= 792; x += 6) {
        const a = x * (.014 + layer * .003) + seed + layer * 1.8;
        const crest = Math.abs(Math.sin(a) + .44 * Math.sin(a * 2.7) + .14 * Math.sin(a * 8.2));
        edge.push([x, 143 + layer * 37 - crest * (20 + layer * 4 + (style === 'thunder' ? 16 : 0))]);
      }
      line(g, [...edge, [792, 340], [-6, 340]], null, 0, ['#343c33', '#282f29', '#1a211d'][layer]);
      line(g, edge, layer === 1 ? '#9ca18a65' : '#93978446', 1);
      mist(g, 300 + layer * 70, 151 + layer * 34, 425, 18, '#b8bba42a');
    }
    const ground = g.createLinearGradient(0, 210, 0, 340);
    ground.addColorStop(0, '#1d251dd0'); ground.addColorStop(1, '#101411');
    g.fillStyle = ground; g.fillRect(0, 216, 780, 124);
    for (let i = 0; i < 20; i++) {
      const x = i * 49 - 100;
      line(g, [[390 + (x - 390) * .16, 217], [390 + (x - 390) * .47, 239], [x, 342]], '#9b9a7924', 1.1);
    }
  }

  const BG_BY_PATH = { rot: 'bg_rot_mire', bone: 'bg_bone_pine', blood: 'bg_blood_salt', thunder: 'bg_thunder_ridge', illusion: 'bg_mother_abyss', meta: 'bg_mother_abyss' };

  function coverImage(g, img, W, H, t = 0) {
    const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
    const zoom = 1.045 + Math.sin(t * 0.42) * 0.015;
    const sc = Math.max(W / iw, H / ih) * zoom, dw = iw * sc, dh = ih * sc;
    const panX = Math.sin(t * 0.31) * Math.max(0, (dw - W) * 0.38);
    const panY = Math.cos(t * 0.24) * Math.max(0, (dh - H) * 0.32);
    g.drawImage(img, (W - dw) / 2 + panX, (H - dh) / 2 + panY, dw, dh);
  }

  function background(g, canvas, e, cache, t = 0) {
    const reg = D.REGIONS.find(r => r.id === e.rawDef?.region);
    const style = reg?.path || e.path, col = pathColor(style), tint = reg?.tint || D.PATHS[style]?.ink || '#39362a';
    const bgKey = reg ? `bg_${reg.id}` : (BG_BY_PATH[e.path] || 'bg_rot_mire');
    const bgImg = cache && loaded(cache[bgKey]) ? cache[bgKey] : null;
    if (bgImg) {
      coverImage(g, bgImg, canvas.width, canvas.height, t);
      const veil = g.createLinearGradient(0, 0, 0, canvas.height);
      veil.addColorStop(0, '#0a0e0a34');
      veil.addColorStop(0.55, '#0a0e0a14');
      veil.addColorStop(1, '#090d098e');
      g.fillStyle = veil; g.fillRect(0, 0, canvas.width, canvas.height);
      if (style === 'thunder' && Math.sin(t * 7.3) * Math.sin(t * 19.1) > 0.92) {
        g.fillStyle = 'rgba(136, 206, 255, 0.14)';
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
      return col;
    }
    const key = style + tint;
    if (!scenery || sceneryKey !== key) {
      const doc = canvas.ownerDocument || (typeof document === 'undefined' ? null : document);
      if (doc) {
        scenery = doc.createElement('canvas'); scenery.width = 1170; scenery.height = 510;
        const brush = scenery.getContext('2d'); brush.scale(1.5, 1.5); drawScenery(brush, col, tint, style); sceneryKey = key;
      }
    }
    if (scenery && sceneryKey === key) g.drawImage(scenery, 0, 0, canvas.width, canvas.height);
    else { g.save(); g.scale(canvas.width / 780, canvas.height / 340); drawScenery(g, col, tint, style); g.restore(); }
    return col;
  }

  function sigil(g, x, col, t) {
    mist(g, x, 271, 100, 20, col + '27');
    ellipse(g, x, 271, 99, 16, col + '61', 1); ellipse(g, x, 271, 87, 12, GOLD + '6a', 1.2);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + t * .08;
      line(g, [[x + Math.cos(a) * 86, 271 + Math.sin(a) * 12], [x + Math.cos(a + .04) * 94, 271 + Math.sin(a + .04) * 15]], col + '9e', 1.3);
    }
  }

  function loaded(img) { return img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0; }
  function specimen(g, x, y, r, img, col, kind) {
    g.save(); g.translate(x, y);
    g.beginPath(); g.ellipse(0, 0, r * 0.94, r * 1.06, 0, 0, TAU); g.clip();
    g.fillStyle = '#151b15'; g.fillRect(-r, -r * 1.1, r * 2, r * 2.2);
    if (loaded(img)) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, -r * 1.06, -r * 1.08, r * 2.12, r * 2.16);
    } else {
      g.scale(r / 50, r / 50); mist(g, 0, -12, 48, 58, col + '38');
      if (kind === 'human') {
        line(g, [[-40, 52], [-31, 20], [-13, 8], [-13, -14], [-7, -33], [8, -38], [22, -21], [19, -9], [13, 2], [17, 9], [37, 24], [43, 52]], '#aaa58b', 1.3, '#222923');
        line(g, [[-9, -16], [0, -28], [14, -22], [15, -13], [11, 1], [5, 6], [-4, 0]], null, 0, '#b1a78e');
      } else {
        line(g, [[-31, -4], [-43, -29], [-23, -18], [-9, -24], [2, -32], [15, -21], [34, -34], [40, -18], [32, 5], [10, 35], [1, 41], [-14, 15]], '#b7b099', 1.2, '#34392d');
        line(g, [[-22, -8], [-6, -4], [-10, 1]], null, 0, col); line(g, [[21, -9], [6, -4], [11, 0]], null, 0, col);
      }
    }
    const feather = g.createRadialGradient(0, -r * 0.08, r * 0.48, 0, 0, r * 1.08);
    feather.addColorStop(0, 'rgba(18, 22, 18, 0)');
    feather.addColorStop(0.76, 'rgba(18, 22, 18, 0.25)');
    feather.addColorStop(1, 'rgba(14, 18, 14, 0.94)');
    g.fillStyle = feather; g.fillRect(-r, -r * 1.1, r * 2, r * 2.2);
    g.restore();
  }

  function jadeFrame(g, x, y, r, col, flash, rimAlpha) {
    const glow = Math.max(0.28, Math.min(0.95, rimAlpha || 0.28));
    g.save();
    g.globalAlpha = glow;
    g.beginPath(); g.ellipse(x, y, r * 0.94, r * 1.06, 0, 0, TAU);
    g.strokeStyle = col; g.lineWidth = rimAlpha > 0.35 ? 2.6 : 1.3; g.stroke();
    g.globalAlpha = glow * 0.45;
    g.beginPath(); g.ellipse(x, y, r * 0.99, r * 1.11, 0, 0, TAU);
    g.strokeStyle = GOLD; g.lineWidth = 0.9; g.stroke();
    if (flash > 0) {
      g.globalAlpha = .72 * bound(flash / .24);
      g.beginPath(); g.ellipse(x, y, r * 0.94, r * 1.06, 0, 0, TAU);
      g.fillStyle = '#fff5dc'; g.fill();
    }
    g.restore();
  }

  function slantPortrait(g, x, y, r, img, col, actor, direction, kind, vfxTr, t = 0) {
    const tr = vfxTr || { scale: 1, rot: 0, rimAlpha: 0, rimColor: col };
    const phase = direction > 0 ? 0.3 : 2.1;
    const breath = Math.sin(t * 2.5 + phase);
    const hover = Math.sin(t * 1.9 + phase) * 4.2;
    const sway = Math.sin(t * 1.35 + phase) * 0.024;
    const dashCurve = Math.sin(bound(actor.lunge) * Math.PI);
    const lean = dashCurve * direction * 0.16 + (tr.rot || 0) * 0.14;

    if (actor.lunge > .06) {
      for (let k = 1; k <= 3; k++) {
        g.save();
        g.globalAlpha = (0.28 / k) * bound(actor.lunge);
        g.translate(x - direction * k * 24, y + hover);
        g.rotate(lean * 0.6);
        specimen(g, 0, 0, r * 0.98, img, col, kind);
        g.restore();
      }
    }
    g.save();
    g.translate(x, y + hover);
    g.rotate(sway + lean);
    const sc = tr.scale || 1;
    g.scale(sc * (1 - breath * 0.015), sc * (1 + breath * 0.028));
    if (tr.rimAlpha > 0.02) {
      g.save(); g.globalAlpha = Math.min(0.85, tr.rimAlpha * 0.65);
      ellipse(g, 0, 0, r * 1.06, r * 1.18, tr.rimColor || col, 4.5);
      g.restore();
    }
    specimen(g, 0, 0, r, img, col, kind);
    jadeFrame(g, 0, 0, r, tr.rimAlpha > 0.2 ? (tr.rimColor || col) : col, actor.flash, tr.rimAlpha);
    g.restore();
  }

  function folioOrb(g, x, y, r, col, img, dim) {
    g.save(); g.globalAlpha = dim ? .48 : 1;
    ellipse(g, x, y, r + 1, r + 1, GOLD, 1, '#141a15');
    if (loaded(img)) specimen(g, x, y, r, img, col, 'fungus');
    ellipse(g, x, y, r, r, col, 1.2); g.restore();
  }

  function boneShield(g, x, y, t, thorn) {
    for (let i = 0; i < 7; i++) {
      const a = -1.15 + i * .36 + Math.sin(t * 1.4) * .035;
      g.save(); g.translate(x, y); g.rotate(a);
      line(g, [[71, -14], [76, -10], [thorn ? 87 : 82, 1], [76, 12], [71, 15], [73, 2]], '#d5c8a8', 1, '#787a68');
      g.restore();
    }
  }

  function silk(g, x, y, rx, ry, t, col) {
    ellipse(g, x, y, rx, ry, col + '8a', 1.3, col + '13');
    for (let i = 0; i < 5; i++) {
      const a = t * .5 + i * 1.1;
      ellipse(g, x, y, rx * (.2 + .78 * Math.abs(Math.sin(a))), ry * .97, col + '65', 1);
    }
  }

  function bossStage(g, e, x, y, t) {
    if (e.regenShellTurns > 0 && e.shield > 0) silk(g, x, y, 85, 91, t, '#80c38b');
    if (e.thornTurns > 0) {
      for (let i = 0; i < 14; i++) {
        g.save(); g.translate(x, y); g.rotate(t * .67 + TAU * i / 14);
        line(g, [[73, -4], [82, -3], [95, -10], [88, 2], [74, 7]], '#d4c8a9', 1, '#817d69'); g.restore();
      }
    }
    if (e.polarity) {
      const active = e.polarity === 'anti_thunder' ? '#79b5eb' : '#d86671';
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * .25; arc(g, x, y, 84, a, a + 1.34, active, i % 2 ? 2 : 4); }
    }
  }

  function strike(g, fx, age, hx, ex) {
    const col = pathColor(fx.path), toHero = fx.side === 'hero';
    const from = toHero ? ex - 45 : hx + 45, to = toHero ? hx + 36 : ex - 36, reach = Math.abs(to - from);
    const p = bound(age / .52);
    g.save(); g.globalAlpha = (1 - p * p) * .95;
    if (fx.kind === 'wave') {
      const x = toHero ? hx : ex;
      for (let k = 0; k < 3; k++) arc(g, x, 211, 36 + p * 73 + k * 5, p + k * 2.08, p + k * 2.08 + 1.72, col, 3.2 - p * 2);
      g.restore(); return;
    }
    g.translate(from, 210); g.scale(toHero ? -1 : 1, 1);
    const head = reach * Math.min(1, .3 + p * 2.8), tail = reach * Math.max(0, (p - .47) * 1.7);
    const points = [];
    for (let j = 0; j <= 16; j++) {
      const u = tail + (head - tail) * j / 16, f = u / Math.max(1, reach);
      let y = -Math.sin(f * Math.PI) * 18;
      if (fx.path === 'thunder') y += Math.sin(j * 4.6 + Math.floor(age * 18) * 1.7) * 9;
      points.push([u, y]);
    }
    line(g, points, col + '35', 8); line(g, points, col, 2.6);
    g.restore();
  }

  function warning(g, session, e, col) {
    if (!e.intent) return;
    const intent = e.intent, stunned = e.stunTurns > 0;
    const lowMana = e.essence < (intent.essenceCost || 0);
    const accent = stunned ? '#90bed9' : lowMana ? '#7ee0a8' : intent.interruptible ? '#e2a079' : GOLD;
    const x = 420, y = 14, w = 342;
    line(g, [[x + 7, y], [x + w, y], [x + w, y + 74], [x + w - 7, y + 81], [x, y + 81], [x, y + 7]], '#8f7b57', 1, '#131814f5');
    line(g, [[x + 1, y + 26], [x + 1, y + 8], [x + 8, y + 1], [x + 51, y + 1]], accent, 2);
    g.textAlign = 'left'; g.font = '12px SimSun, serif'; g.fillStyle = '#c3baa4';
    g.fillText(`第 ${session.turn} 回合 · 敌方下拍意图${session.turnLimit ? `（死限 ${session.turn}/${session.turnLimit}）` : ''}`, x + 13, y + 17);
    g.font = 'bold 17px KaiTi, STKaiti, SimSun, serif'; g.fillStyle = '#efe5ce';
    g.fillText(stunned ? '晕眩失衡' : lowMana ? '真元告急（将捏元石/虚弱扑击）' : intent.name, x + 13, y + 39, w - 105);
    g.textAlign = 'right'; g.font = 'bold 14px monospace'; g.fillStyle = accent;
    const est = Math.round(e.atk * (intent.mult || 1));
    g.fillText(stunned ? '跳过' : `攻约 ${est}`, x + w - 13, y + 38);

    const badges = [];
    if (stunned) badges.push(['晕眩 1T', '#a2bdcf']);
    else if (intent.interruptible) badges.push(['⚡可打断·破招反噬', accent]);
    if (e.thornTurns > 0) badges.push([`反刺45% (${e.thornTurns}T)`, '#e5d8bc']);
    if (e.healInvertTurns > 0) badges.push([`溃血禁疗 (${e.healInvertTurns}T)`, '#ff6b7a']);
    if (e.polarity) badges.push([e.polarity === 'anti_thunder' ? '雷幻绝缘' : '毒血绝缘', col]);
    if (e.regenShellTurns > 0 && e.shield > 0) badges.push([`回血壳 (${e.regenShellTurns}T)`, '#80d494']);
    if (!badges.length) badges.push([`耗敌元 ${intent.essenceCost || 0}`, BONE]);

    let bx = x + 13; g.font = '12px SimSun, serif'; g.textAlign = 'left';
    for (const [text, color] of badges.slice(0, 3)) {
      const bw = g.measureText(text).width + 11;
      g.fillStyle = color + '18'; g.fillRect(bx, y + 52, bw, 19);
      g.strokeStyle = color + '77'; g.lineWidth = .8; g.strokeRect(bx, y + 52, bw, 19);
      g.fillStyle = color; g.fillText(text, bx + 5, y + 66); bx += bw + 5;
    }
  }

  function banner(g, fx, age) {
    const alpha = bound((1.55 - age) * 3.8);
    g.save(); g.globalAlpha = alpha;
    line(g, [[13, 44], [384, 30], [398, 52], [22, 70]], null, 0, '#10130ff2');
    line(g, [[24, 68], [360, 56]], '#cfb376aa', 1.4);
    g.fillStyle = '#efd290'; g.textAlign = 'center'; g.font = 'bold 24px KaiTi, STKaiti, SimSun, serif';
    g.fillText(fx.title, 206, 56, 330); g.restore();
  }

  function render(session, canvas, imgCache) {
    if (!canvas) return;
    const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    if (!g || !W || !H) return;
    const e = session.enemy, h = session.hero, t = session.time, cache = imgCache || {};
    const vfx = window.GzrVfx;
    const hTr = vfx?.getActorTransform ? vfx.getActorTransform(session, 'hero') : { dx: 0, dy: 0, scale: 1, rimAlpha: 0, rimColor: '#e5bc63' };
    const eTr = vfx?.getActorTransform ? vfx.getActorTransform(session, 'enemy') : { dx: 0, dy: 0, scale: 1, rimAlpha: 0, rimColor: '#e5bc63' };
    const scale = Math.min(W / 780, H / 340), col = pathColor(e.path);
    const hDash = Math.sin(bound(h.lunge) * Math.PI) * 112;
    const eDash = Math.sin(bound(e.lunge) * Math.PI) * 112;
    const hx = 195 + hDash + (hTr.dx || 0), ex = 585 - eDash + (eTr.dx || 0), hy = 202 + (hTr.dy || 0), ey = 202 + (eTr.dy || 0);
    const aura = h.overdriveTurns > 0 ? '#db6477' : h.corrosion >= 40 ? '#b693cd' : '#98bd9c';
    const heroImg = cache[session.stats.mutStage >= 3 ? 'hero_stage3' : session.stats.mutStage >= 1 ? 'hero_stage2' : 'hero_stage1'];
    const portrait = e.artKey ? cache[e.artKey] : null;

    g.save();
    const landColor = background(g, canvas, e, cache, t);
    g.translate((W - scale * 780) / 2, (H - scale * 340) / 2); g.scale(scale, scale); g.lineCap = 'round'; g.lineJoin = 'round';
    g.save();
    if (session.shake > .3) g.translate((Math.random() - .5) * session.shake, (Math.random() - .5) * session.shake);

    for (let i = 0; i < 32; i++) {
      const x = (i * 107.47 + t * (2 + i % 4)) % 788 - 4, y = 275 - ((i * 73.21 + t * (3 + i % 6)) % 259);
      g.globalAlpha = .2 + .24 * (.5 + .5 * Math.sin(i + t));
      ellipse(g, x, y, 1 + i % 3 * .55, .8 + i % 3 * .5, null, 0, i % 4 ? landColor : BONE);
    }
    g.globalAlpha = 1; sigil(g, 195, aura, t); sigil(g, 585, col, -t);
    vfx?.renderBattleBackFx?.(g, session, hx, hy, ex, ey, t);

    if (h.decoys > 0) {
      g.save(); g.globalAlpha = .32; specimen(g, hx - 52, hy + 8, 42, heroImg, '#aa83bb', 'human'); g.restore();
      silk(g, hx - 52, hy + 8, 36, 52, t, '#b696d9');
    }
    if (h.channelingKm) silk(g, hx, hy, 78, 78, t * 2, '#e8c46e');

    const orbs = [];
    session.guSlots.forEach((slot, i) => {
      const a = t * .92 + i * TAU / Math.max(1, session.guSlots.length);
      orbs.push({ x: hx + Math.cos(a) * 102, y: hy + Math.sin(a) * 52 + Math.sin(t * 3 + i) * 5, front: Math.sin(a) > 0, r: 10.5, col: pathColor(slot.tpl.path), img: cache[slot.tpl.artKey], dim: slot.cdLeft > 0 || !S.canCommandGu(session.state, slot.inst).ok });
    });
    const drawGuTether = o => {
      g.save();
      g.globalAlpha = o.dim ? 0.2 : 0.45;
      g.strokeStyle = o.col; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(hx, hy + 10);
      g.quadraticCurveTo((hx + o.x) / 2, (hy + o.y) / 2 - 14 * Math.sin(t * 3), o.x, o.y);
      g.stroke(); g.restore();
    };
    orbs.filter(o => !o.front).forEach(o => { drawGuTether(o); folioOrb(g, o.x, o.y, o.r, o.col, o.img, o.dim); });
    slantPortrait(g, hx, hy, 70, heroImg, aura, h, 1, 'human', hTr, t);
    slantPortrait(g, ex, ey, e.isBoss ? 75 : 68, portrait, col, e, -1, e.isCultivator ? 'human' : 'fungus', eTr, t);
    if (h.shield > 0) boneShield(g, hx, hy, t, h.thornTurns > 0);
    bossStage(g, e, ex, ey, t);
    orbs.filter(o => o.front).forEach(o => { drawGuTether(o); folioOrb(g, o.x, o.y, o.r, o.col, o.img, o.dim); });

    const cues = performances.get(session) || [];
    let latestBanner;
    for (const fx of cues) {
      const age = t - fx.at;
      if (age < 0) continue;
      if (fx.kind === 'banner') { if (age < 1.55) latestBanner = fx; }
      else if (!vfx && age < .52) strike(g, fx, age, hx, ex);
    }
    for (const p of session.particles) {
      g.globalAlpha = bound(p.life / p.maxLife) * .9;
      ellipse(g, p.x, p.y, Math.max(.7, p.r * .65), Math.max(.6, p.r * .35), null, 0, p.color, Math.atan2(p.vy, p.vx));
    }
    vfx?.renderBattleFrontFx?.(g, session, hx, hy, ex, ey, t);
    if (vfx?.renderSpringFloats) {
      vfx.renderSpringFloats(g, session);
    } else {
      g.globalAlpha = 1; g.textAlign = 'center';
      for (const f of session.floats) {
        g.globalAlpha = bound(f.life / f.maxLife);
        g.font = f.big ? 'bold 17px KaiTi, SimSun, serif' : 'bold 14px SimSun, serif';
        g.lineWidth = 3; g.strokeStyle = '#111611'; g.strokeText(f.text, f.x, f.y); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
      }
    }
    g.restore();

    // 左上角：回合行动点 AP 印记
    g.textAlign = 'left'; g.font = 'bold 14px KaiTi, SimSun, serif'; g.fillStyle = '#e4c486';
    const apDots = '●'.repeat(h.ap) + '○'.repeat(Math.max(0, h.maxAp - h.ap));
    g.fillText(`回合 T${session.turn} · 行动点 ${apDots} (${h.ap}/${h.maxAp})${session.phase === 'player' ? '' : ' · 敌方回合'}`, 20, 24);
    if (h.channelingKm) {
      g.fillStyle = '#ffe082'; g.fillText(`✦ 结阵中：${h.channelingKm.km.name}（下回合自动轰出）`, 20, 44);
    }

    g.textAlign = 'center'; g.fillStyle = '#ece1c7'; g.font = 'bold 16px KaiTi, STKaiti, SimSun, serif';
    g.fillText(e.name, 585, 305, 294);
    const heroTags = [];
    if (h.shield > 0) heroTags.push(`骨菌甲 ${Math.ceil(h.shield)}`);
    if (h.decoys > 0) heroTags.push(`替身×${h.decoys}`);
    if (h.overdriveTurns > 0) heroTags.push(`暴走 ${h.overdriveTurns}T`);
    if (heroTags.length) { g.fillStyle = '#d4cbb3'; g.font = '13px SimSun, serif'; g.fillText(heroTags.join(' · '), 195, 305, 310); }

    const eTags = [];
    if (e.rotStacks > 0) eTags.push(`腐斑×${e.rotStacks}`);
    if (e.bloodPlague > 0) eTags.push(`血瘟×${e.bloodPlague}`);
    if (e.voltLag > 0) eTags.push(`雷滞×${e.voltLag}`);
    if (e.boneMark > 0) eTags.push(`骨压×${e.boneMark}`);
    if (e.hallucinate > 0) eTags.push(`致幻×${e.hallucinate}`);
    if (e.breakArmorTurns > 0) eTags.push(`破甲 ${e.breakArmorTurns}T`);
    g.font = '13px SimSun, serif'; g.fillStyle = '#c4baa0';
    g.fillText(eTags.length ? eTags.join(' · ') : e.title, 585, 325, 343);

    warning(g, session, e, col);
    if (latestBanner) banner(g, latestBanner, t - latestBanner.at);
    g.restore();
  }

  window.GzrBattle = {
    createSession, step, castGu, castKillerMove, basicFist, meditate, pinchStone,
    triggerOverdrive, useBattleItem, endPlayerTurn, runEnemyTurn, runAutoTurnStep,
    previewAction, diagnoseDefeat, getGuEssenceCost, findMatchingReaction, render
  };
})();
