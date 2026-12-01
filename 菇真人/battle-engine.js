(() => {
  'use strict';

  const D = window.GzrData;
  const S = window.GzrSystems;

  // 演出使用战斗时钟。队列有界，连击、顿帧与暂停共享同一时间基准。
  const performances = new WeakMap();
  function cue(session, kind, path, side, title) {
    let list = performances.get(session);
    if (!list) { list = []; performances.set(session, list); }
    while (list.length && (session.time - list[0].at > 1.6 || list.length >= 20)) list.shift();
    list.push({ kind, path, side, title, at: session.time });
  }

  function pickNextIntent(session) {
    const e = session.enemy;
    const mech = e.mech;
    e.turnCount = (e.turnCount || 0) + 1;
    if (mech === 'mire_regen_shell') {
      if (e.turnCount % 2 === 0 || (e.hp / e.maxHp < 0.65 && !e._shellUsedOnce)) {
        e._shellUsedOnce = true;
        return { id: 'mire_shell', name: '毒瘴回血壳', type: 'shell', castTime: 2.3, interruptible: true, hint: '⚡蓄力开回血罩！可打断或用腐斑/杀招轰碎', mult: 0.55 };
      }
      return { id: 'mire_spit', name: '腐潭酸吐', type: 'attack', castTime: 2.2, interruptible: false, hint: '附加菌蚀的腐酸喷吐', mult: 1.08 };
    }
    if (mech === 'bone_thorn_stance') {
      if (e.turnCount % 2 === 0 || (e.hp / e.maxHp < 0.68 && !e._thornPhase1)) {
        e._thornPhase1 = true;
        return { id: 'bone_thorns', name: '百骨反刺阵', type: 'thorns', castTime: 2.1, interruptible: true, hint: '⚠即将竖起 45% 反伤骨刺！可打断或趁机叠甲压蚀', mult: 0.65 };
      }
      return { id: 'bone_crush', name: '枯松骨砸', type: 'heavy', castTime: 2.5, interruptible: true, hint: '⚡沉重骨击，适合叠甲或惊雷打断', mult: 1.32 };
    }
    if (mech === 'blood_frenzy_cleave') {
      if (e.turnCount % 2 === 0 || (e.hp / e.maxHp < 0.62 && !e._cleavePhase)) {
        e._cleavePhase = true;
        return { id: 'blood_cleave', name: '嗜血狂怒斩', type: 'heavy_leech', castTime: 2.9, interruptible: true, hint: '🔥致命吸血大招！必用【打断】或【替身菌茧】化解！', mult: 2.15 };
      }
      return { id: 'blood_lash', name: '血霉鞭击', type: 'attack', castTime: 2.0, interruptible: false, hint: '快速吸血抽打', mult: 1.05 };
    }
    if (mech === 'dual_polarity') {
      if (e.turnCount % 2 === 1) {
        const nextPol = e.polarity === 'anti_thunder' ? 'anti_rot' : 'anti_thunder';
        return { id: 'shift_pol', name: nextPol === 'anti_thunder' ? '切换·绝缘雷壳' : '切换·抗毒血壳', type: 'polarity', nextPol, castTime: 2.0, interruptible: false, hint: nextPol === 'anti_thunder' ? '⚡切雷绝缘：改用【毒/血/骨】猛攻 +45% 破壳！' : '🧪切毒血绝缘：改用【雷/幻/骨】猛攻 +45% 破壳！', mult: 0.78 };
      }
      return { id: 'volt_drop', name: '焦雷菌轰', type: 'heavy', castTime: 2.4, interruptible: true, hint: '⚡蓄力落雷，可打断反制', mult: 1.38 };
    }
    if (mech === 'five_plague_cycle') {
      if (e.turnCount % 2 === 0) {
        return { id: 'plague_tide', name: '五病菌蚀潮', type: 'plague_tide', castTime: 2.8, interruptible: true, hint: '☠全屏叠菌蚀 + 巨伤！必打断或备稳菌散/替身！', mult: 1.65 };
      }
      return { id: 'mother_tendril', name: '母菌绞杀', type: 'heavy', castTime: 2.2, interruptible: false, hint: '高额多段菌丝鞭击', mult: 1.24 };
    }
    if (e.turnCount % 3 === 0) {
      return { id: 'wild_heavy', name: e.isCultivator ? '催动本命菌杀招' : '蓄力猛扑', type: 'heavy', castTime: 2.5, interruptible: true, hint: '⚡蓄力重击！用电丝/惊雷打断或叠骨甲硬抗', mult: 1.48 };
    }
    return { id: 'wild_basic', name: e.style || '菌丝扑击', type: 'attack', castTime: 2.1, interruptible: false, hint: '常规攻击', mult: 1.0 };
  }

  function createSession(state, enemyDef, opts) {
    const o = opts || {};
    const stats = S.calcPlayerStats(state);
    const relics = o.relics || [];
    const mod = o.expMod || null;
    const diffMult = state.difficulty === 'hard' ? 1.28 : 1.0;
    const equippedGu = (state.equippedGu || []).map(u => state.guBag.find(g => g.uid === u)).filter(Boolean).slice(0, 5);
    const hasUndyingBone = equippedGu.some(g => g.id === 'immortal_bone_cap' && !g.withered);
    const startShield = Math.round(stats.maxHp * (stats.startShieldPct + (relics.includes('rel_shell') ? 0.22 : 0)));
    const startEssence = relics.includes('rel_spark') ? stats.maxEssence : Math.round(stats.maxEssence * 0.72);
    const startDecoys = stats.startDecoys + (relics.includes('rel_mirror') ? 1 : 0);
    const enemyMaxHp = Math.round(enemyDef.hp * diffMult * (o.hpScale || 1));
    const enemyStartHp = o.startHpRatio ? Math.max(1, Math.round(enemyMaxHp * o.startHpRatio)) : enemyMaxHp;
    const enemyAtk = Math.round(enemyDef.atk * diffMult * (mod && mod.enemyAtkMult ? mod.enemyAtkMult : 1));
    const session = {
      id: S.uid('bat'), state, stats, relics, mod, opts: o,
      time: 0, done: false, won: false, fled: false, auto: Boolean(state.autoBattle), queuedAction: null,
      hitStop: 0, shake: 0, castCount: 0, killerUsedCount: 0, interruptCount: 0,
      hero: {
        hp: Math.min(stats.maxHp, Math.max(1, state.hp || stats.maxHp)), maxHp: stats.maxHp,
        shield: startShield, essence: startEssence, maxEssence: stats.maxEssence,
        essenceRegen: stats.essenceRegen * (mod && mod.regenMult ? mod.regenMult : 1) * (relics.includes('rel_spark') ? 1.2 : 1),
        corrosion: S.clamp(state.corrosion || 0, 0, 95), decoys: startDecoys,
        thornTimer: 0, overdriveTimer: 0, stunTimer: 0, gcd: 0, undyingReady: hasUndyingBone, boilTick: 0, lunge: 0, flash: 0
      },
      guSlots: equippedGu.map(g => {
        const tpl = D.MUSHROOMS[g.id];
        return { uid: g.uid, id: g.id, tpl, inst: g, cdLeft: 0 };
      }),
      killerSlots: (state.killerMoves || []).filter(Boolean).map(km => ({ km, cdLeft: 0 })),
      enemy: {
        id: enemyDef.id || 'wild', name: enemyDef.name,
        title: enemyDef.title || (enemyDef.isCultivator ? `${enemyDef.rank || 1}转敌修` : `${enemyDef.rank || 1}转菌兽`),
        rank: enemyDef.rank || 1, path: enemyDef.path || 'rot', artKey: enemyDef.artKey || null,
        isBoss: Boolean(enemyDef.mech), isCultivator: Boolean(enemyDef.isCultivator),
        mech: enemyDef.mech || null, mechName: enemyDef.mechName || '', mechHint: enemyDef.mechHint || '',
        hp: enemyStartHp, maxHp: enemyMaxHp, atk: enemyAtk,
        spd: (enemyDef.spd || 1.0) * (mod && mod.enemySpdMult ? mod.enemySpdMult : 1),
        shield: 0, rotStacks: o.startRotStacks || 0, bloodPlague: 0, hallucinate: 0, voltWebTimer: 0, stunTimer: 0,
        thornTimer: 0, regenShellTimer: 0, polarity: enemyDef.mech === 'dual_polarity' ? 'anti_thunder' : null,
        phaseIdx: 0, rotTick: 0, castProg: 0, lunge: 0, flash: 0, intent: null, turnCount: 0, rawDef: enemyDef
      },
      floats: [], particles: [], logs: [`遭遇【${enemyDef.name}】！${enemyDef.mechHint || '观察头顶意图，善用菌窍杀招与打断！'}`]
    };
    session.enemy.intent = pickNextIntent(session);
    return session;
  }

  function pushFloat(session, side, text, color, big) {
    session.floats.push({
      x: side === 'hero' ? 210 + (Math.random() - 0.5) * 60 : 570 + (Math.random() - 0.5) * 60,
      y: 165 + (Math.random() - 0.5) * 35, vy: big ? -42 : -30, text, color: color || '#f0e6d2', big: Boolean(big), life: 1.25, maxLife: 1.25
    });
  }

  function spawnParticles(session, side, color, count) {
    const cx = side === 'hero' ? 205 : 575;
    const cy = 220;
    for (let i = 0; i < (count || 12); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      session.particles.push({ x: cx + (Math.random() - 0.5) * 32, y: cy + (Math.random() - 0.5) * 32, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20, r: 2.5 + Math.random() * 4.5, color, life: 0.45 + Math.random() * 0.45, maxLife: 0.9 });
    }
  }

  function addLog(session, text) {
    session.logs.unshift(text);
    if (session.logs.length > 26) session.logs.length = 26;
  }

  function addCorrosion(session, delta) {
    const h = session.hero;
    let d = delta;
    if (d > 0) {
      d *= (1 - (session.stats.corrResist || 0));
      if (session.relics.includes('rel_bell')) d *= 0.75;
    }
    h.corrosion = S.clamp(h.corrosion + d, 0, 100);
    if (h.corrosion >= 100) {
      const dmg = Math.round(h.maxHp * 0.22);
      h.shield = 0;
      h.hp = Math.max(1, h.hp - dmg);
      h.stunTimer = Math.max(h.stunTimer, 1.4);
      h.corrosion = 52;
      session.shake = 12;
      cue(session, 'wave', 'blood', 'hero');
      pushFloat(session, 'hero', `菌爆失控! -${dmg}`, '#ff4466', true);
      spawnParticles(session, 'hero', '#ff3355', 22);
      addLog(session, `【菌爆失控！】体内病菌狂噬反爆，气血 -${dmg}、护甲震碎并晕眩 1.4 秒！`);
    }
  }

  function healHero(session, amount, allowOverShield) {
    const h = session.hero;
    const eff = Math.max(0.5, session.stats.healEfficiency || 1.0);
    const val = Math.max(1, Math.round(amount * eff));
    const missing = h.maxHp - h.hp;
    const healed = Math.min(missing, val);
    h.hp += healed;
    const overflow = val - healed;
    if (overflow > 0 && (allowOverShield || (session.state.pathogens.blood || 0) >= 3)) {
      h.shield += overflow;
      pushFloat(session, 'hero', `+${healed}血 +${overflow}血盾`, '#ff6b7a');
    } else if (healed > 0) {
      pushFloat(session, 'hero', `+${healed} 气血`, '#6de08c');
    }
  }

  function dealDamageToEnemy(session, rawAmt, pathId, opts) {
    const o = opts || {};
    const e = session.enemy;
    const h = session.hero;
    const inf = session.state.pathogens || {};
    if (!o.isDot) cue(session, 'slash', pathId, 'enemy');
    let mult = S.getPathMultiplier(session.state, pathId);
    if (h.corrosion >= 75) mult *= 1.20;
    else if (h.corrosion >= 40) mult *= 1.10;
    if (h.overdriveTimer > 0) mult *= 1.22;
    if ((inf.blood || 0) >= 1) {
      const missingPct = 1 - h.hp / h.maxHp;
      if (inf.blood >= 2) mult *= (1 + Math.min(0.22, missingPct * 0.28));
      else if (h.hp / h.maxHp < 0.55) mult *= 1.10;
    }
    mult = S.softCompressMult(mult);
    if (e.mech === 'dual_polarity' && e.polarity && !o.isDot) {
      const blocked = (e.polarity === 'anti_thunder' && (pathId === 'thunder' || pathId === 'illusion')) || (e.polarity === 'anti_rot' && (pathId === 'rot' || pathId === 'blood'));
      if (blocked) {
        mult *= 0.45;
        const zap = Math.round(e.atk * 0.30);
        damageHero(session, zap, '极性反击');
        pushFloat(session, 'enemy', '极性阻挡!', '#79b8ff');
      } else {
        mult *= 1.38;
        pushFloat(session, 'enemy', '克制破壳!', '#ffe07a');
      }
    }
    let dmg = Math.max(1, Math.round(rawAmt * mult));
    if (e.thornTimer > 0 && !o.isDot && !o.noReflect) {
      const refl = Math.round(dmg * 0.42);
      damageHero(session, refl, '百骨反刺');
      pushFloat(session, 'hero', `反刺 -${refl}`, '#e2d8c0');
    }
    if (e.shield > 0 && !o.ignoreShield) {
      const shieldBonus = o.shredShield ? 1.8 : (1 + Math.min(0.5, e.rotStacks * 0.08));
      const breakVal = Math.round(dmg * shieldBonus);
      if (breakVal >= e.shield) {
        const leftover = Math.max(0, Math.round((breakVal - e.shield) / shieldBonus));
        e.shield = 0;
        e.regenShellTimer = 0;
        pushFloat(session, 'enemy', '护壳崩碎!', '#7ef29d', true);
        addLog(session, `轰碎【${e.name}】护壳！`);
        dmg = leftover;
      } else {
        e.shield -= breakVal;
        pushFloat(session, 'enemy', `盾 -${breakVal}`, '#b7d8c2');
        return 0;
      }
    }
    e.hp = Math.max(0, e.hp - dmg);
    e.flash = 0.22;
    session.hitStop = Math.max(session.hitStop, o.big ? 0.07 : 0.03);
    if (o.big) session.shake = Math.max(session.shake, 7);
    const col = (D.PATHS[pathId] && D.PATHS[pathId].color) || '#f5ecd8';
    pushFloat(session, 'enemy', `${o.prefix || ''}-${dmg}`, col, o.big);
    spawnParticles(session, 'enemy', col, o.big ? 18 : 9);
    if (!o.isDot && (inf.rot || 0) >= 1) addEnemyRot(session, 1);
    const totalSteal = (session.stats.lifesteal || 0) + (o.lifesteal || 0);
    if (!o.isDot && totalSteal > 0 && dmg > 0) healHero(session, dmg * totalSteal, o.overShield);
    if (e.hp > 0 && e.isBoss) {
      const ratio = e.hp / e.maxHp;
      if (e.mech === 'blood_frenzy_cleave' && ratio <= 0.68 && !e._cleavePhase) {
        e._cleavePhase = true;
        e.intent = { id: 'blood_cleave', name: '嗜血狂怒斩', type: 'heavy_leech', castTime: 2.7, interruptible: true, hint: '🔥致命吸血大招！必用【打断】或【替身菌茧】化解！', mult: 2.15 };
        e.castProg = 0.25;
        pushFloat(session, 'enemy', '血煞狂怒蓄力!', '#ff5668', true);
      } else if (e.mech === 'dual_polarity' && ratio <= (e.phaseIdx === 0 ? 0.68 : 0.34) && e.phaseIdx < 2) {
        e.phaseIdx++;
        e.polarity = e.polarity === 'anti_thunder' ? 'anti_rot' : 'anti_thunder';
        pushFloat(session, 'enemy', e.polarity === 'anti_thunder' ? '切·雷幻绝缘!' : '切·毒血绝缘!', '#78beff', true);
      } else if (e.mech === 'five_plague_cycle') {
        const thresholds = [0.72, 0.44, 0.20];
        if (e.phaseIdx < thresholds.length && ratio <= thresholds[e.phaseIdx]) {
          e.phaseIdx++;
          e.shield += Math.round(e.maxHp * 0.10);
          addCorrosion(session, 14);
          pushFloat(session, 'enemy', `五病转相(${e.phaseIdx}/3)!`, '#d79eff', true);
          addLog(session, `【太古母菌尊】进入第 ${e.phaseIdx} 重五病轮回，散发菌蚀 +14 并凝起母巢护壳！`);
        }
      }
    }
    if (e.hp <= 0) finishBattle(session, true);
    return dmg;
  }

  function addEnemyRot(session, stacks) {
    const e = session.enemy;
    e.rotStacks = Math.min(9, (e.rotStacks || 0) + stacks);
    if ((session.state.pathogens.rot || 0) >= 3 && e.rotStacks >= 6 && e.hp > 0) {
      const n = e.rotStacks;
      e.rotStacks = 2;
      const burst = Math.round(session.stats.atk * 1.8 * (1 + n * 0.1));
      addLog(session, `【万瘟活体触发！】腐斑爆瘟重创 ${e.name}！`);
      dealDamageToEnemy(session, burst, 'rot', { isDot: true, shredShield: true, big: true, prefix: '爆瘟 ' });
    }
  }

  function tryInterruptEnemy(session, stunDur, cutRatio) {
    const e = session.enemy;
    if (e.intent && e.intent.interruptible && e.castProg > 0.12) {
      e.castProg = 0;
      e.stunTimer = Math.max(e.stunTimer, stunDur || 1.2);
      e.thornTimer = 0;
      session.interruptCount++;
      if (window.GzrAudio && window.GzrAudio.interrupt) window.GzrAudio.interrupt();
      cue(session, 'wave', 'thunder', 'enemy');
      pushFloat(session, 'enemy', '⚡破招打断!', '#7cc4ff', true);
      addLog(session, `精准打断【${e.name}】的「${e.intent.name}」并麻痹 ${(stunDur || 1.2).toFixed(1)} 秒！`);
      if ((session.state.pathogens.thunder || 0) >= 2) {
        session.hero.essence = Math.min(session.hero.maxEssence, session.hero.essence + 24);
        dealDamageToEnemy(session, session.stats.atk * 0.95, 'thunder', { isDot: true, prefix: '瞬雷追击 ' });
      }
      e.intent = pickNextIntent(session);
      return true;
    }
    if (cutRatio) e.castProg = Math.max(0, e.castProg - cutRatio);
    if (stunDur && stunDur >= 1.5) e.stunTimer = Math.max(e.stunTimer, stunDur * 0.7);
    return false;
  }

  function damageHero(session, rawAmt, sourceName) {
    const h = session.hero;
    const e = session.enemy;
    const inf = session.state.pathogens || {};
    if (session.done) return;
    if (h.decoys > 0 && sourceName !== '百骨反刺' && sourceName !== '菌蚀反噬') {
      h.decoys--;
      e.hallucinate = Math.min(6, e.hallucinate + 2);
      pushFloat(session, 'hero', '替身菌茧抵消!', '#c594ff', true);
      spawnParticles(session, 'hero', '#ba85ff', 16);
      addLog(session, `【孢子替身】替你挡下「${sourceName}」，并反泼 2 层致幻！`);
      return;
    }
    if (sourceName !== '百骨反刺' && sourceName !== '菌蚀反噬' && Math.random() < (session.stats.dodge || 0)) {
      pushFloat(session, 'hero', '孢雾闪避!', '#c594ff');
      if ((inf.illusion || 0) >= 3) {
        h.essence = Math.min(h.maxEssence, h.essence + 18);
        e.hallucinate = Math.min(6, e.hallucinate + 2);
      }
      return;
    }
    let dmg = Math.max(1, Math.round(rawAmt * (1 - (session.stats.dmgReduce || 0))));
    const hadShield = h.shield > 0;
    if (h.shield > 0) {
      const reflectPct = (h.thornTimer > 0 ? 0.35 : 0) + (session.stats.thornPct || 0);
      if (reflectPct > 0 && sourceName !== '百骨反刺' && sourceName !== '菌蚀反噬') {
        dealDamageToEnemy(session, Math.round(dmg * reflectPct), 'bone', { isDot: true, noReflect: true, prefix: '骨刺 ' });
      }
      if (h.shield >= dmg) {
        h.shield -= dmg;
        pushFloat(session, 'hero', `甲抗 -${dmg}`, '#ded4bd');
        dmg = 0;
      } else {
        dmg -= h.shield;
        h.shield = 0;
        if (hadShield && (inf.bone || 0) >= 3) {
          pushFloat(session, 'hero', '骨爆震荡!', '#fff0c4', true);
          tryInterruptEnemy(session, 1.3, 0.5);
          dealDamageToEnemy(session, session.stats.atk * 1.4, 'bone', { isDot: true, noReflect: true });
        }
      }
    }
    if (dmg > 0) {
      h.hp = Math.max(0, h.hp - dmg);
      h.flash = 0.22;
      session.shake = Math.max(session.shake, 5);
      pushFloat(session, 'hero', `-${dmg}`, '#ff6270');
      if ((inf.rot || 0) >= 2 && sourceName !== '百骨反刺' && sourceName !== '菌蚀反噬') addEnemyRot(session, 1);
    }
    if (h.hp <= 0 && h.undyingReady) {
      h.undyingReady = false;
      h.hp = Math.round(h.maxHp * 0.45);
      h.shield += Math.round(h.maxHp * 0.30);
      pushFloat(session, 'hero', '骨皇蜕壳重生!', '#f7e8b8', true);
      addLog(session, '【骨皇不死菌触发！】濒死破骨蜕壳，瞬回 45% 气血并铸骨甲！');
      dealDamageToEnemy(session, session.stats.atk * 2.2, 'bone', { isDot: true, big: true, noReflect: true });
      return;
    }
    if (h.hp <= 0) finishBattle(session, false);
  }

  function applyEffect(session, effect, effVal, pathId, baseAtk, isKiller) {
    const h = session.hero;
    const e = session.enemy;
    const mult = effVal || 1;
    switch (effect) {
      case 'rot_stack':
        addEnemyRot(session, Math.round(mult));
        break;
      case 'lifesteal':
        break;
      case 'shield':
        h.shield += Math.round(h.maxHp * mult);
        pushFloat(session, 'hero', `+${Math.round(h.maxHp * mult)} 骨甲`, '#e4dbc5');
        break;
      case 'interrupt_light':
        tryInterruptEnemy(session, 0.9, mult);
        break;
      case 'hallucinate':
        e.hallucinate = Math.min(6, (e.hallucinate || 0) + Math.round(mult));
        pushFloat(session, 'enemy', `致幻+${Math.round(mult)}`, '#c594ff');
        break;
      case 'calm_veil':
        addCorrosion(session, -mult);
        h.shield += Math.round(h.maxHp * 0.12);
        pushFloat(session, 'hero', `降蚀-${mult}`, '#7ce0a5');
        break;
      case 'shred_detonate':
        addEnemyRot(session, Math.round(mult));
        if (e.rotStacks >= 2) dealDamageToEnemy(session, baseAtk * 0.28 * e.rotStacks, 'rot', { isDot: true, shredShield: true, prefix: '蚀穿 ' });
        break;
      case 'blood_pact':
        h.hp = Math.max(1, h.hp - Math.round(h.maxHp * 0.06));
        e.bloodPlague = Math.min(5, (e.bloodPlague || 0) + 1);
        break;
      case 'thorn_shield':
        h.shield += Math.round(h.maxHp * mult);
        h.thornTimer = Math.max(h.thornTimer, 5.2);
        pushFloat(session, 'hero', '重骨反刺!', '#e8dfca');
        break;
      case 'hard_interrupt':
        tryInterruptEnemy(session, mult, 1.0);
        break;
      case 'decoy':
        h.decoys = Math.min(3, h.decoys + Math.round(mult));
        pushFloat(session, 'hero', `替身菌茧×${h.decoys}`, '#c594ff');
        break;
      case 'restore_essence':
        h.essence = Math.min(h.maxEssence, h.essence + mult);
        addCorrosion(session, -8);
        pushFloat(session, 'hero', `+${mult} 真元`, '#78c8ff', true);
        break;
      case 'plague_burst':
        addEnemyRot(session, Math.round(mult));
        dealDamageToEnemy(session, baseAtk * 0.42 * e.rotStacks, 'rot', { isDot: true, shredShield: true, big: true, prefix: '万瘟 ' });
        break;
      case 'blood_skull':
        h.hp = Math.max(1, h.hp - Math.round(h.maxHp * 0.08));
        break;
      case 'shield_slam':
        h.shield += Math.round(h.maxHp * 0.24);
        if (h.shield > 0) dealDamageToEnemy(session, h.shield * mult, 'bone', { isDot: true, big: true, prefix: '骨矛 ' });
        break;
      case 'volt_web':
        tryInterruptEnemy(session, mult, 1.0);
        e.voltWebTimer = Math.max(e.voltWebTimer, 7.5);
        pushFloat(session, 'enemy', '九幽雷网!', '#6cb4ff');
        break;
      case 'steal_mirror':
        if (e.shield > 0) {
          const stolen = Math.round(e.shield * 0.7);
          e.shield -= stolen;
          h.shield += stolen;
          pushFloat(session, 'hero', `窃盾+${stolen}`, '#c594ff');
        }
        e.hallucinate = Math.min(6, e.hallucinate + Math.round(mult));
        h.decoys = Math.min(3, h.decoys + 1);
        break;
      case 'abyss_rot':
        addEnemyRot(session, Math.round(mult));
        dealDamageToEnemy(session, Math.round(e.maxHp * (e.isBoss ? 0.012 : 0.025) * e.rotStacks), 'rot', { isDot: true, shredShield: true, big: true, prefix: '腐渊 ' });
        break;
      case 'asura_drain':
        e.bloodPlague = Math.min(5, e.bloodPlague + 2);
        break;
      case 'overclock_stun':
        tryInterruptEnemy(session, mult, 1.0);
        h.essence = Math.min(h.maxEssence, h.essence + 30);
        break;
      case 'nightmare_lock':
        e.castProg = 0;
        e.stunTimer = Math.max(e.stunTimer, mult);
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        pushFloat(session, 'enemy', '梦魇死境!', '#d29eff', true);
        break;
      case 'all_pathogens':
        addEnemyRot(session, 2);
        e.hallucinate = Math.min(6, e.hallucinate + 2);
        tryInterruptEnemy(session, 1.0, 0.5);
        break;
      case 'undying_bone':
        h.shield += Math.round(h.maxHp * mult);
        h.thornTimer = Math.max(h.thornTimer, 6.0);
        break;
      case 'spring_autumn':
        addCorrosion(session, -32);
        healHero(session, h.maxHp * mult, true);
        pushFloat(session, 'hero', '春秋逆命!', '#f4d47c', true);
        break;
      case 'mother_hive':
        addEnemyRot(session, 4);
        tryInterruptEnemy(session, 1.8, 1.0);
        healHero(session, h.maxHp * 0.22, true);
        break;
      case 'mad_laugh':
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        break;
      case 'blood_bone_twin':
        h.shield += Math.round(h.maxHp * 0.26);
        break;
      case 'reverse_volt':
        tryInterruptEnemy(session, 1.3, 0.8);
        if (e.rotStacks > 0) {
          h.essence = Math.min(h.maxEssence, h.essence + e.rotStacks * 8);
          dealDamageToEnemy(session, baseAtk * 0.35 * e.rotStacks, 'thunder', { isDot: true, prefix: '腐雷爆 ' });
          e.rotStacks = Math.max(0, e.rotStacks - 2);
        }
        break;
      case 'blind_eater': {
        const drained = Math.round(e.castProg * 36);
        e.castProg = Math.max(0, e.castProg - 0.35);
        h.essence = Math.min(h.maxEssence, h.essence + 16 + drained);
        break;
      }
      case 'rot_mist_storm':
        addEnemyRot(session, 4);
        e.hallucinate = Math.min(6, e.hallucinate + 2);
        break;
      case 'blood_bone_armor':
        h.shield += Math.round(h.maxHp * 0.32);
        break;
      case 'volt_rot_pierce':
        tryInterruptEnemy(session, 1.6, 1.0);
        if (e.rotStacks > 0) dealDamageToEnemy(session, baseAtk * 0.55 * e.rotStacks, 'thunder', { isDot: true, big: true, prefix: '雷毒引爆 ' });
        break;
      case 'phantom_volt_flash':
        h.decoys = Math.min(3, h.decoys + 1);
        tryInterruptEnemy(session, 1.5, 1.0);
        e.hallucinate = Math.min(6, e.hallucinate + 2);
        break;
      case 'bone_calm_fortress':
        h.shield += Math.round(h.maxHp * 0.42);
        addCorrosion(session, -20);
        h.essence = Math.min(h.maxEssence, h.essence + 25);
        break;
      case 'blood_plague_detonate':
        if (e.rotStacks > 0) {
          const b = dealDamageToEnemy(session, baseAtk * 0.62 * e.rotStacks, 'blood', { isDot: true, big: true, prefix: '血瘟爆髓 ' });
          healHero(session, b * 0.5, true);
          e.rotStacks = 0;
        }
        break;
      case 'bone_thunder_spear': {
        const bonus = Math.round(h.shield * 0.95);
        tryInterruptEnemy(session, 1.6, 1.0);
        if (bonus > 0) dealDamageToEnemy(session, bonus, 'bone', { isDot: true, ignoreShield: true, big: true, prefix: '雷骨矛 ' });
        break;
      }
      case 'volt_illusion_cage':
        tryInterruptEnemy(session, 1.8, 1.0);
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        e.voltWebTimer = Math.max(e.voltWebTimer, 8);
        break;
      case 'nightmare_rot_mirror':
        if (e.shield > 0) { h.shield += e.shield; e.shield = 0; }
        e.castProg = 0;
        e.stunTimer = Math.max(e.stunTimer, 2.2);
        addEnemyRot(session, 3);
        break;
      case 'asura_abyss_tide':
        addEnemyRot(session, 5);
        break;
      case 'hundred_plague_nova':
        addEnemyRot(session, 4);
        e.hallucinate = Math.min(6, e.hallucinate + 3);
        tryInterruptEnemy(session, 1.8, 1.0);
        break;
      case 'immortal_convergence':
        addCorrosion(session, -28);
        healHero(session, h.maxHp * 0.35, true);
        tryInterruptEnemy(session, 2.0, 1.0);
        addEnemyRot(session, 3);
        break;
      default: break;
    }
    if (isKiller) {
      session.killerUsedCount++;
      session.state.flags.usedKillerInBattle = true;
    }
  }

  function getGuEssenceCost(session, tpl) {
    const gap = tpl.rank - session.state.rank;
    if (gap > 0) return Math.round(tpl.essenceCost * (1 + gap * 0.35));
    if (gap < 0) return Math.max(6, Math.round(tpl.essenceCost * Math.max(0.55, 1 + gap * 0.15)));
    return tpl.essenceCost;
  }

  function checkHighCorrosionBacklash(session) {
    const h = session.hero;
    if (h.corrosion >= 75 && h.corrosion < 100) {
      const prob = 0.20 + ((session.state.pathogens.thunder || 0) >= 2 ? 0.05 : 0);
      if (Math.random() < prob) {
        const dmg = Math.round(h.maxHp * 0.09);
        damageHero(session, dmg, '菌蚀反噬');
        cue(session, 'wave', 'blood', 'hero');
        pushFloat(session, 'hero', `反噬断招 -${dmg}`, '#ff4c6a', true);
        addLog(session, `【菌蚀反噬！】菌蚀(${Math.round(h.corrosion)}%)过高导致催动断招，自损气血 -${dmg}！`);
        return true;
      }
    }
    return false;
  }

  function castGu(session, slotIdx) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    const h = session.hero;
    if (h.stunTimer > 0) return { ok: false, msg: '晕眩中无法催动！' };
    if (h.gcd > 0) return { ok: false, msg: '真元运转调息中...' };
    const slot = session.guSlots[slotIdx];
    if (!slot) return { ok: false, msg: '空槽位' };
    if (slot.inst.withered) return { ok: false, msg: `【${slot.tpl.name}】饥饿枯萎，无法催动！` };
    if (slot.cdLeft > 0) return { ok: false, msg: '冷却中' };
    const cost = getGuEssenceCost(session, slot.tpl);
    if (h.essence < cost) return { ok: false, msg: `真元不足（需 ${cost}）` };
    h.essence -= cost;
    h.gcd = +(0.72 * session.stats.cdMult).toFixed(2);
    slot.cdLeft = +(slot.tpl.cd * session.stats.cdMult).toFixed(2);
    session.castCount++;
    h.lunge = 1;
    const overGap = Math.max(0, slot.tpl.rank - session.state.rank);
    const bloodExtra = (session.state.pathogens.blood || 0) >= 2 ? 1 : 0;
    const modExtra = session.mod && session.mod.corrAdd ? session.mod.corrAdd : 0;
    addCorrosion(session, slot.tpl.corrAdd + overGap * 8 + bloodExtra + modExtra);
    if (checkHighCorrosionBacklash(session)) return { ok: true, backlashed: true };
    let hungerMult = slot.inst.hunger >= 85 ? 1.08 : (slot.inst.hunger < 45 ? 0.80 : 1.0);
    if (slot.inst.hunger < 45) {
      const nib = Math.max(4, Math.round(h.maxHp * 0.035));
      h.hp = Math.max(1, h.hp - nib);
      pushFloat(session, 'hero', `饿菇啃噬 -${nib}`, '#e38c5b');
    }
    const effRank = slot.inst.sealedByTime ? Math.min(slot.tpl.rank, session.state.rank) : slot.tpl.rank;
    const sealRatio = slot.inst.sealedByTime && slot.tpl.rank > session.state.rank ? (session.state.rank / slot.tpl.rank) : 1.0;
    const rankScale = 1 + (effRank - 1) * 0.05;
    let dmgMult = slot.tpl.mult * sealRatio * rankScale * hungerMult * (slot.inst.quality || 1);
    if (slot.tpl.id === 'hundred_plague_cap') dmgMult *= (1 + session.stats.pathogenTypes * 0.12);
    if (slot.tpl.id === 'mut_mad_laugh') dmgMult *= (1 + (h.corrosion / 100) * 0.28);
    const baseAtk = session.stats.atk;
    if (slot.tpl.mult > 0) {
      const extraLifesteal = ['lifesteal', 'blood_pact', 'blood_skull', 'asura_drain', 'blood_bone_twin'].includes(slot.tpl.effect) ? slot.tpl.effVal : 0;
      const shred = ['shred_detonate', 'plague_burst', 'abyss_rot', 'mother_hive'].includes(slot.tpl.effect);
      const ignoreShield = ['spring_autumn', 'blind_eater'].includes(slot.tpl.effect);
      const overShield = slot.tpl.effect === 'asura_drain';
      dealDamageToEnemy(session, baseAtk * dmgMult, slot.tpl.path, { lifesteal: extraLifesteal, shredShield: shred, ignoreShield, overShield, big: slot.tpl.rank >= 4 });
    }
    applyEffect(session, slot.tpl.effect, slot.tpl.effVal, slot.tpl.path, baseAtk, false);
    if ((session.state.pathogens.thunder || 0) >= 3 && session.castCount % 3 === 0) {
      session.enemy.castProg = Math.max(0, session.enemy.castProg - 0.35);
      pushFloat(session, 'enemy', '雷脑麻痹!', '#70baff');
    }
    addLog(session, `催动【${slot.tpl.name}】！`);
    return { ok: true };
  }

  function castKillerMove(session, kmIdx) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    const h = session.hero;
    if (h.stunTimer > 0) return { ok: false, msg: '晕眩中' };
    if (h.gcd > 0) return { ok: false, msg: '真元调息中...' };
    const slot = session.killerSlots[kmIdx];
    if (!slot) return { ok: false, msg: '未配置杀招' };
    if (slot.cdLeft > 0) return { ok: false, msg: '杀招冷却中' };
    const km = slot.km;
    if (h.essence < km.essenceCost) return { ok: false, msg: `真元不足（需 ${km.essenceCost}）` };
    h.essence -= km.essenceCost;
    h.gcd = +(0.95 * session.stats.cdMult).toFixed(2);
    slot.cdLeft = +(km.cd * session.stats.cdMult).toFixed(2);
    h.lunge = 1.3;
    const thunderExtra = (session.state.pathogens.thunder || 0) >= 1 ? 3 : 0;
    addCorrosion(session, km.corrAdd + thunderExtra);
    if (checkHighCorrosionBacklash(session)) return { ok: true, backlashed: true };
    const relicBoost = session.relics.includes('rel_fang') ? 1.18 : 1.0;
    const baseAtk = session.stats.atk;
    const totalMult = km.mult * relicBoost;
    const steal = ['blood_bone_armor', 'blood_plague_detonate', 'asura_abyss_tide'].includes(km.effect) ? 0.45 : 0;
    const shred = ['rot_mist_storm', 'asura_abyss_tide', 'hundred_plague_nova', 'immortal_convergence'].includes(km.effect);
    cue(session, 'banner', km.path, 'hero', km.name);
    pushFloat(session, 'hero', `✦ ${km.name}!`, '#f6d984', true);
    addLog(session, `轰出【${km.name}】！`);
    dealDamageToEnemy(session, baseAtk * totalMult, km.path, { lifesteal: steal, shredShield: shred, overShield: km.effect === 'asura_abyss_tide', big: true });
    applyEffect(session, km.effect, 1, km.path, baseAtk, true);
    return { ok: true };
  }

  function triggerOverdrive(session) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    const h = session.hero;
    if (h.overdriveTimer > 0) return { ok: false, msg: '已处于【病菌暴走】状态！' };
    if (h.corrosion < 40) return { ok: false, msg: '需菌蚀 ≥ 40% 方可引燃【病菌暴走】！' };
    h.overdriveTimer = 5.5;
    h.essence = Math.min(h.maxEssence, h.essence + 45);
    addCorrosion(session, 18);
    session.shake = 9;
    cue(session, 'wave', 'blood', 'hero');
    pushFloat(session, 'hero', '☠ 病菌暴走! +45真元', '#ff4d6d', true);
    spawnParticles(session, 'hero', '#ff3b5c', 22);
    addLog(session, '开启【病菌暴走】！瞬回 45 真元、全伤害 +22% 持续 5.5 秒（菌蚀 +18）！');
    return { ok: true };
  }

  // V2 战斗技能预输入队列（GCD 期间按键自动排队，调息完毕毫秒级顺滑触发！）
  function queueAction(session, kind, value) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    const h = session.hero;
    if (kind === 'item') return useBattleItem(session, value);

    // 若已在队列中点击同一动作，则取消预输入
    if (session.queuedAction && session.queuedAction.kind === kind && session.queuedAction.value === value) {
      session.queuedAction = null;
      return { ok: true, canceled: true };
    }

    // 校验目标是否合法
    if (kind === 'gu') {
      const slot = session.guSlots[value];
      if (!slot) return { ok: false, msg: '空槽位' };
      if (slot.inst.withered) return { ok: false, msg: `【${slot.tpl.name}】饥饿枯萎，无法催动！` };
      if (slot.cdLeft > 0.7) return { ok: false, msg: `冷却中 (${slot.cdLeft.toFixed(1)}s)` };
      const cost = getGuEssenceCost(session, slot.tpl);
      if (h.essence + h.essenceRegen * 0.7 < cost) return { ok: false, msg: `真元不足（需 ${cost}）` };
    } else if (kind === 'km') {
      const slot = session.killerSlots[value];
      if (!slot) return { ok: false, msg: '未配置杀招' };
      if (slot.cdLeft > 0.7) return { ok: false, msg: `杀招冷却中 (${slot.cdLeft.toFixed(1)}s)` };
      if (h.essence + h.essenceRegen * 0.7 < slot.km.essenceCost) return { ok: false, msg: `真元不足（需 ${slot.km.essenceCost}）` };
    } else if (kind === 'overdrive') {
      if (h.overdriveTimer > 0) return { ok: false, msg: '已处于【病菌暴走】状态！' };
      if (h.corrosion < 40) return { ok: false, msg: '需菌蚀 ≥ 40% 方可引燃【病菌暴走】！' };
      return triggerOverdrive(session);
    }

    // 若当前无 GCD 且无晕眩且已满足释放条件，直接立即释放！
    if (h.gcd <= 0 && h.stunTimer <= 0) {
      if (kind === 'gu') {
        const res = castGu(session, value);
        if (res.ok) { session.queuedAction = null; return res; }
      } else if (kind === 'km') {
        const res = castKillerMove(session, value);
        if (res.ok) { session.queuedAction = null; return res; }
      }
    }

    // 否则平滑挂入预输入队列，待调息完毕自动轰出！
    session.queuedAction = { kind, value, expiresAt: session.time + 1.45 };
    return { ok: true, queued: true };
  }

  function useBattleItem(session, itemId) {
    if (session.done) return { ok: false, msg: '战斗已结束' };
    if ((session.state.items[itemId] || 0) < 1) return { ok: false, msg: '背包中无此战备！' };
    const h = session.hero;
    if (itemId === 'calm_powder') {
      session.state.items.calm_powder--;
      addCorrosion(session, -30);
      pushFloat(session, 'hero', '稳菌散 菌蚀-30', '#7ee0a8', true);
      addLog(session, '吞服【稳菌散】，压降 30 点菌蚀！');
      return { ok: true };
    }
    if (itemId === 'blood_plasma') {
      session.state.items.blood_plasma--;
      healHero(session, h.maxHp * 0.28, false);
      addLog(session, '饮下【精血浆】，瞬回 28% 气血！');
      return { ok: true };
    }
    if (itemId === 'spore_bomb') {
      session.state.items.spore_bomb--;
      addEnemyRot(session, 3);
      dealDamageToEnemy(session, session.stats.atk * 1.15, 'rot', { shredShield: true, big: true, prefix: '爆孢 ' });
      addLog(session, '掷出【爆孢毒囊】破盾并叠 3 层腐斑！');
      return { ok: true };
    }
    return { ok: false, msg: '该物品无法于战斗中使用。' };
  }

  function executeEnemyIntent(session) {
    const e = session.enemy;
    const h = session.hero;
    const intent = e.intent;
    e.lunge = 1;
    if (e.voltWebTimer > 0) {
      dealDamageToEnemy(session, session.stats.atk * 0.58, 'thunder', { isDot: true, noReflect: true, prefix: '雷网反殛 ' });
      if (session.done) return;
    }
    if (e.hallucinate > 0) {
      e.hallucinate--;
      const missChance = (session.state.pathogens.illusion || 0) >= 2 ? 0.42 : 0.28;
      if (Math.random() < missChance) {
        const selfHit = Math.round(e.atk * 0.55);
        e.hp = Math.max(1, e.hp - selfHit);
        pushFloat(session, 'enemy', `致幻自伤 -${selfHit}!`, '#c996ff', true);
        addLog(session, `【${e.name}】受迷孢致幻影响，「${intent.name}」偏斜反伤自身！`);
        e.intent = pickNextIntent(session);
        return;
      }
    }
    cue(session, 'slash', e.path, 'hero');
    const dmg = Math.round(e.atk * (intent.mult || 1.0));
    if (intent.type === 'shell') {
      e.shield += Math.round(e.maxHp * 0.16);
      e.regenShellTimer = 6.5;
      pushFloat(session, 'enemy', '张开毒瘴回血壳!', '#68e08d', true);
      addLog(session, `【${e.name}】撑起毒瘴回血壳！若不速破将持续回血！`);
      damageHero(session, dmg, intent.name);
    } else if (intent.type === 'thorns') {
      e.thornTimer = 5.5;
      pushFloat(session, 'enemy', '百骨反刺激活!', '#e6dcc3', true);
      addLog(session, `【${e.name}】竖起百骨反刺（5.5 秒内硬砍将遭 42% 反刺）！`);
      damageHero(session, dmg, intent.name);
    } else if (intent.type === 'heavy_leech') {
      damageHero(session, dmg, intent.name);
      const heal = Math.round(e.maxHp * 0.11);
      e.hp = Math.min(e.maxHp, e.hp + heal);
      pushFloat(session, 'enemy', `嗜血回命 +${heal}`, '#ff596a', true);
      addLog(session, `【${e.name}】斩出嗜血狂怒斩并吸血 +${heal}！`);
    } else if (intent.type === 'polarity') {
      e.polarity = intent.nextPol;
      pushFloat(session, 'enemy', intent.name, '#78beff', true);
      addLog(session, `【${e.name}】切换为「${intent.name}」！`);
      damageHero(session, dmg, intent.name);
    } else if (intent.type === 'plague_tide') {
      addCorrosion(session, 18);
      damageHero(session, dmg, intent.name);
      addLog(session, `【${e.name}】掀起五病菌蚀潮！你承受巨伤并叠加 +18 菌蚀！`);
    } else {
      damageHero(session, dmg, intent.name);
      if (intent.id === 'mire_spit') addCorrosion(session, 7);
    }
    if (!session.done) e.intent = pickNextIntent(session);
  }

  function runAutoAI(session) {
    const h = session.hero;
    const e = session.enemy;
    if (h.corrosion >= 76 && (session.state.items.calm_powder || 0) > 0) {
      useBattleItem(session, 'calm_powder');
      return;
    }
    if (e.intent && e.intent.interruptible && e.castProg > 0.45) {
      const intIdx = session.guSlots.findIndex(s => !s.inst.withered && s.cdLeft <= 0 && ['interrupt_light', 'hard_interrupt', 'volt_web', 'overclock_stun', 'nightmare_lock', 'reverse_volt'].includes(s.tpl.effect) && h.essence >= getGuEssenceCost(session, s.tpl));
      if (intIdx >= 0) { castGu(session, intIdx); return; }
    }
    if (e.thornTimer > 0) {
      const safeIdx = session.guSlots.findIndex(s => !s.inst.withered && s.cdLeft <= 0 && ['shield', 'thorn_shield', 'decoy', 'calm_veil', 'restore_essence', 'hallucinate'].includes(s.tpl.effect) && h.essence >= getGuEssenceCost(session, s.tpl));
      if (safeIdx >= 0) { castGu(session, safeIdx); return; }
      return;
    }
    for (let i = 0; i < session.killerSlots.length; i++) {
      const ks = session.killerSlots[i];
      if (ks.cdLeft <= 0 && h.essence >= ks.km.essenceCost && h.corrosion < 72) { castKillerMove(session, i); return; }
    }
    const ready = session.guSlots.map((s, idx) => ({ s, idx })).filter(({ s }) => !s.inst.withered && s.cdLeft <= 0 && h.essence >= getGuEssenceCost(session, s.tpl));
    if (!ready.length) return;
    ready.sort((a, b) => {
      const aPolPen = e.polarity === 'anti_thunder' && ['thunder', 'illusion'].includes(a.s.tpl.path) ? -5 : (e.polarity === 'anti_rot' && ['rot', 'blood'].includes(a.s.tpl.path) ? -5 : 0);
      const bPolPen = e.polarity === 'anti_thunder' && ['thunder', 'illusion'].includes(b.s.tpl.path) ? -5 : (e.polarity === 'anti_rot' && ['rot', 'blood'].includes(b.s.tpl.path) ? -5 : 0);
      return (b.s.tpl.rank + b.s.tpl.mult + bPolPen) - (a.s.tpl.rank + a.s.tpl.mult + aPolPen);
    });
    castGu(session, ready[0].idx);
  }

  function finishBattle(session, won) {
    if (session.done) return;
    session.done = true;
    session.won = Boolean(won);
    session.state.corrosion = Math.round(session.hero.corrosion);
    if (won) {
      const healBonus = session.mod && session.mod.healWin ? Math.round(session.hero.maxHp * session.mod.healWin) : 0;
      session.state.hp = Math.min(session.hero.maxHp, Math.max(1, session.hero.hp + healBonus));
      addLog(session, `斩杀【${session.enemy.name}】！战斗胜利！`);
    } else {
      session.state.hp = Math.max(1, Math.round(session.hero.maxHp * 0.25));
      session.state.corrosion = S.clamp(session.state.corrosion + 10, 0, 90);
      addLog(session, `不敌【${session.enemy.name}】，拼死遁走保命（气血重创、菌蚀微增）！`);
    }
  }

  function step(session, dt) {
    if (session.done) return;
    const stepDt = Math.min(0.1, dt);
    if (session.hitStop > 0) {
      session.hitStop = Math.max(0, session.hitStop - stepDt);
      return;
    }
    session.time += stepDt;
    const h = session.hero;
    const e = session.enemy;
    h.lunge = Math.max(0, h.lunge - stepDt * 4.5);
    e.lunge = Math.max(0, e.lunge - stepDt * 4.5);
    h.flash = Math.max(0, h.flash - stepDt);
    e.flash = Math.max(0, e.flash - stepDt);
    session.shake = Math.max(0, session.shake - stepDt * 24);
    h.essence = Math.min(h.maxEssence, h.essence + h.essenceRegen * stepDt);
    if (h.gcd > 0) h.gcd = Math.max(0, h.gcd - stepDt);
    if (h.stunTimer > 0) h.stunTimer = Math.max(0, h.stunTimer - stepDt);
    if (h.thornTimer > 0) h.thornTimer = Math.max(0, h.thornTimer - stepDt);
    if (h.overdriveTimer > 0) h.overdriveTimer = Math.max(0, h.overdriveTimer - stepDt);
    for (const s of session.guSlots) if (s.cdLeft > 0) s.cdLeft = Math.max(0, s.cdLeft - stepDt);
    for (const k of session.killerSlots) if (k.cdLeft > 0) k.cdLeft = Math.max(0, k.cdLeft - stepDt);

    // 毫秒级消费技能预输入队列
    if (session.queuedAction) {
      if (session.time > session.queuedAction.expiresAt) {
        session.queuedAction = null;
      } else if (h.gcd <= 0 && h.stunTimer <= 0) {
        const qa = session.queuedAction;
        let fired = null;
        if (qa.kind === 'gu') fired = castGu(session, qa.value);
        else if (qa.kind === 'km') fired = castKillerMove(session, qa.value);
        if (fired && fired.ok) {
          session.queuedAction = null;
          if (window.GzrAudio) {
            if (qa.kind === 'km') window.GzrAudio.killer();
            else window.GzrAudio.cast();
          }
          if (session.done) return;
        }
      }
    }
    if (h.corrosion >= 40) {
      h.boilTick += stepDt;
      if (h.boilTick >= 3.0) {
        h.boilTick -= 3.0;
        const burn = Math.max(2, Math.round(h.maxHp * 0.014));
        h.hp = Math.max(1, h.hp - burn);
      }
    }
    if (e.rotStacks > 0) {
      e.rotTick += stepDt;
      if (e.rotTick >= 1.2) {
        e.rotTick -= 1.2;
        const rotDmg = Math.max(3, Math.round(session.stats.atk * 0.16 * e.rotStacks));
        dealDamageToEnemy(session, rotDmg, 'rot', { isDot: true, noReflect: true, prefix: '腐 ' });
        if (session.done) return;
      }
    }
    if (e.regenShellTimer > 0) {
      e.regenShellTimer = Math.max(0, e.regenShellTimer - stepDt);
      if (e.shield > 0) {
        const rotPenalty = (session.state.pathogens.rot || 0) >= 2 ? Math.max(0.35, 1 - e.rotStacks * 0.08) : 1;
        const healPerSec = e.maxHp * 0.032 * rotPenalty;
        e.hp = Math.min(e.maxHp, e.hp + healPerSec * stepDt);
      }
    }
    if (e.thornTimer > 0) e.thornTimer = Math.max(0, e.thornTimer - stepDt);
    if (e.voltWebTimer > 0) e.voltWebTimer = Math.max(0, e.voltWebTimer - stepDt);
    if (e.stunTimer > 0) {
      e.stunTimer = Math.max(0, e.stunTimer - stepDt);
    } else if (e.intent) {
      e.castProg += (stepDt * e.spd) / (e.intent.castTime || 2.2);
      if (e.castProg >= 1.0) {
        e.castProg = 0;
        executeEnemyIntent(session);
        if (session.done) return;
      }
    }
    if (session.auto && h.stunTimer <= 0) runAutoAI(session);
    for (let i = session.floats.length - 1; i >= 0; i--) {
      const f = session.floats[i];
      f.y += f.vy * stepDt;
      f.life -= stepDt;
      if (f.life <= 0) session.floats.splice(i, 1);
    }
    for (let i = session.particles.length - 1; i >= 0; i--) {
      const p = session.particles[i];
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      p.life -= stepDt;
      if (p.life <= 0) session.particles.splice(i, 1);
    }
  }

  // 舞台以 780 × 340 为构图基准。人物、命中粒子和浮字使用同一坐标系。
  const TAU = Math.PI * 2;
  const GOLD = '#c5a672';
  const BONE = '#e6d9ba';
  const styles = ['rot','blood','bone','thunder','illusion'];
  const pathColor = path => D.PATHS[path]?.color || '#d8bb7b';
  const bound = n => Math.max(0,Math.min(1,n));
  let scenery;
  let sceneryKey;

  function line(g, points, color, width, fill) {
    g.beginPath(); g.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) g.lineTo(points[i][0],points[i][1]);
    if(fill) { g.closePath(); g.fillStyle=fill; g.fill(); }
    if(color) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
  }

  function ellipse(g,x,y,rx,ry,color,width,fill,angle=0) {
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);
    if(fill) { g.fillStyle=fill;g.fill(); }
    if(color) { g.strokeStyle=color;g.lineWidth=width;g.stroke(); }
  }

  function arc(g,x,y,r,start,end,col,width) {
    g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=col;g.lineWidth=width;g.stroke();
  }

  function mist(g,x,y,rx,ry,col) {
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,col);grad.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }

  function drawScenery(g,col,tint,style) {
    g.fillStyle='#171b17';g.fillRect(0,0,780,340);
    mist(g,510,125,570,209,tint);mist(g,510,123,285,108,col+'23');
    const seed=(styles.indexOf(style)+2)*1.7;
    for(let layer=0;layer<3;layer++) {
      const edge=[];
      for(let x=-6;x<=792;x+=6) {
        const a=x*(.014+layer*.003)+seed+layer*1.8;
        const crest=Math.abs(Math.sin(a)+.44*Math.sin(a*2.7)+.14*Math.sin(a*8.2));
        const y=143+layer*37-crest*(20+layer*4+(style==='thunder'?16:0));
        edge.push([x,y]);
      }
      line(g,[...edge,[792,340],[-6,340]],null,0,['#343c33','#282f29','#1a211d'][layer]);
      line(g,edge,layer===1?'#9ca18a65':'#93978446',1);
      for(let j=1;j<edge.length-2;j+=2) {
        const [x,y]=edge[j], depth=9+7*Math.abs(Math.sin(j*4));
        line(g,[[x,y+1],[x-3,y+depth*.35],[x-2,y+depth*.6],[x-8,y+depth]],'#9da58b27',1);
      }
      mist(g,300+layer*70,151+layer*34,425,18,'#b8bba42a');
    }
    const ground=g.createLinearGradient(0,210,0,340);ground.addColorStop(0,'#1d251dd0');ground.addColorStop(1,'#101411');
    g.fillStyle=ground;g.fillRect(0,216,780,124);
    for(let i=0;i<20;i++) {
      const x=i*49-100;
      line(g,[[390+(x-390)*.16,217],[390+(x-390)*.47,239],[390+(x-390)*.56+8,256],[x,342]],'#9b9a7924',1.1);
    }
    for(const side of [1,-1]) {
      g.save(); g.translate(side===1?0:780,0);g.scale(side,1);
      line(g,[[0,306],[20,273],[30,244],[20,226],[21,209],[25,225],[40,240],[52,209],[50,189],[55,197],[56,211],[43,249],[31,273],[55,267],[75,248],[73,257],[62,271],[31,287],[16,315]],'#6a6d5668',1,'#101610');
      line(g,[[31,273],[42,258],[50,254],[61,241]],'#88897060',1.2);g.restore();
    }
    let grain=0x19ad41;
    for(let i=0;i<7600;i++) {
      grain=(Math.imul(grain,1664525)+1013904223)>>>0; const x=grain/4294967296*780;
      grain=(Math.imul(grain,1664525)+1013904223)>>>0; const y=grain/4294967296*340;
      g.fillStyle=i%3?'#d9d1ae0d':'#050a0829';g.fillRect(x,y,i%13===0?4:1,.8);
    }
  }

  function background(g,canvas,e) {
    const reg=D.REGIONS.find(r=>r.id===e.rawDef?.region);
    const style=reg?.path || e.path, col=pathColor(style), tint=reg?.tint || D.PATHS[style]?.ink || '#39362a';
    const key=style+tint;
    if(!scenery || sceneryKey!==key) {
      const doc=canvas.ownerDocument || (typeof document==='undefined'?null:document);
      if(doc) {
        scenery=doc.createElement('canvas');scenery.width=1170;scenery.height=510;
        const brush=scenery.getContext('2d');brush.scale(1.5,1.5);drawScenery(brush,col,tint,style);sceneryKey=key;
      }
    }
    if(scenery && sceneryKey===key) g.drawImage(scenery,0,0,canvas.width,canvas.height);
    else { g.save();g.scale(canvas.width/780,canvas.height/340);drawScenery(g,col,tint,style);g.restore(); }
    return col;
  }

  function sigil(g,x,col,t) {
    mist(g,x,271,100,20,col+'27');
    ellipse(g,x,271,99,16,col+'61',1);ellipse(g,x,271,87,12,GOLD+'6a',1.2);
    for(let i=0;i<12;i++) {
      const a=i*TAU/12+t*.08;
      line(g,[[x+Math.cos(a)*86,271+Math.sin(a)*12],[x+Math.cos(a+.04)*94,271+Math.sin(a+.04)*15]],col+'9e',1.3);
    }
  }

  function loaded(img) { return img && img.complete && img.naturalWidth>0 && img.naturalHeight>0; }

  function specimen(g,x,y,r,img,col,kind) {
    g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.clip();
    g.fillStyle='#1b221d';g.fillRect(-r,-r,r*2,r*2);
    if(loaded(img)) {
      const side=Math.min(img.naturalWidth,img.naturalHeight);
      g.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,-r,-r,r*2,r*2);
    } else {
      g.scale(r/50,r/50);mist(g,0,-12,48,58,col+'38');
      if(kind==='human') {
        line(g,[[-40,52],[-31,20],[-13,8],[-13,-14],[-7,-33],[8,-38],[22,-21],[19,-9],[13,2],[17,9],[37,24],[43,52]],'#aaa58b',1.3,'#222923');
        line(g,[[-9,-16],[0,-28],[14,-22],[15,-13],[20,-9],[14,-7],[11,1],[5,6],[-4,0]],null,0,'#b1a78e');
        line(g,[[-21,18],[-6,6],[15,10],[1,21],[-21,40]],col+'9c',1.5);line(g,[[4,-15],[13,-16],[9,-13]],'#222720',2);
      } else {
        line(g,[[-31,-4],[-43,-29],[-23,-18],[-27,-38],[-9,-24],[2,-32],[15,-21],[34,-34],[28,-14],[40,-18],[32,5],[14,17],[10,35],[1,41],[-11,28],[-14,15]],'#b7b099',1.2,'#34392d');
        line(g,[[-22,-8],[-6,-4],[-10,1]],null,0,col);line(g,[[21,-9],[6,-4],[11,0]],null,0,col);
        for(let j=-2;j<=2;j++) line(g,[[j*6,8],[j*5+2,15],[j*3,26]],'#a6a18988',1.4);
      }
    }
    g.restore();
  }

  function jadeFrame(g,x,y,r,col,flash) {
    ellipse(g,x,y,r+2,r+2,'#101610',5);ellipse(g,x,y,r,r,'#a8a48c',1.3);
    ellipse(g,x,y,r+5,r+5,'#677666',3);ellipse(g,x,y,r+7,r+7,GOLD,1.1);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8+.055;
      arc(g,x,y,r+5,a,a+.21,i%2?col:'#c9c9ac',1.6);
      const u=Math.cos(a),v=Math.sin(a);
      line(g,[[x+u*(r+4)-v*2,y+v*(r+4)+u*2],[x+u*(r+10),y+v*(r+10)],[x+u*(r+4)+v*2,y+v*(r+4)-u*2]],null,0,GOLD);
    }
    if(flash>0) {g.save();g.globalAlpha=.68*bound(flash/.22);ellipse(g,x,y,r,r,null,0,'#fffae8');g.restore();}
  }

  function slantPortrait(g,x,y,r,img,col,actor,direction,kind) {
    if(actor.lunge>.08) {
      g.save();g.globalAlpha=.15*bound(actor.lunge);
      specimen(g,x-direction*31,y+2,r,img,col,kind);g.globalAlpha=.29*bound(actor.lunge);
      specimen(g,x-direction*17,y,r,img,col,kind);g.restore();
    }
    specimen(g,x,y,r,img,col,kind);jadeFrame(g,x,y,r,col,actor.flash);
  }

  function folioOrb(g,x,y,r,col,img,dim) {
    g.save();g.globalAlpha=dim?.52:1;
    ellipse(g,x,y,r+1,r+1,GOLD,1,'#141a15');
    if(loaded(img)) specimen(g,x,y,r,img,col,'fungus');
    else {
      line(g,[[x-2,y+5],[x,y-2],[x+2,y-2],[x+1,y+5]],null,0,BONE);
      line(g,[[x-6,y],[x-4,y-4],[x,y-6],[x+4,y-4],[x+6,y-1],[x+1,y+1]],col,1,'#384537');
      line(g,[[x-4,y-1],[x,y],[x+3,y-2]],col,1);
    }
    ellipse(g,x,y,r,r,col,1.2);g.restore();
  }

  function boneShield(g,x,y,t,thorn) {
    for(let i=0;i<7;i++) {
      const a=-1.15+i*.36+Math.sin(t*1.4)*.035;
      g.save();g.translate(x,y);g.rotate(a);
      line(g,[[71,-14],[76,-10],[thorn?87:82,1],[76,12],[71,15],[73,2]],'#d5c8a8',1,'#787a68');
      line(g,[[74,-8],[77,1],[74,9]],'#f4e7ca',1.4);g.restore();
    }
  }

  function silk(g,x,y,rx,ry,t,col) {
    ellipse(g,x,y,rx,ry,col+'8a',1.3,col+'13');
    for(let i=0;i<7;i++) {
      const a=t*.5+i*.9;
      ellipse(g,x,y,rx*(.14+.83*Math.abs(Math.sin(a))),ry*.97,col+'65',1,Math.sin(a)*.24);
    }
  }

  function bossStage(g,e,x,y,hx,t) {
    const prog=bound(e.castProg);
    if(e.regenShellTimer>0 && e.shield>0) {
      silk(g,x,y,85,91,t,'#80c38b');
      for(let i=0;i<16;i++) {
        const p=(t*.42+i/16)%1, dx=Math.sin(i*4.2+p*2)*70;
        ellipse(g,x+dx,y+62-p*150,1.9,3.1,null,0,'#a4d594af');
      }
    }
    if(e.thornTimer>0) {
      for(let i=0;i<14;i++) {
        g.save();g.translate(x,y);g.rotate(t*.67+TAU*i/14);
        line(g,[[73,-4],[82,-3],[95,-10],[88,2],[74,7]],'#d4c8a9',1,'#817d69');g.restore();
      }
    }
    if(e.intent?.id==='blood_cleave' && e.stunTimer<=0) {
      g.save();g.globalAlpha=.24+prog*.7;
      const scar=[[x-41,y-25],[x-87,y-17],[x-108,y-23],[x-149,y-4],[x-166,y-8],[hx+58,y+19]];
      line(g,scar,'#8a29395e',4+prog*10);line(g,scar,'#da6068',1+prog*2);
      line(g,[[x-108,y-23],[x-118,y-39],[x-137,y-42]],'#e38481',1.2);g.restore();
    }
    if(e.polarity) {
      const active=e.polarity==='anti_thunder'?'#79b5eb':'#d86671', other=e.polarity==='anti_thunder'?'#a45966':'#6186af';
      for(let i=0;i<4;i++) {const a=i*TAU/4+t*.25;arc(g,x,y,84,a,a+1.34,i%2?other+'85':active,i%2?2:4);}
    }
    if(e.mech==='five_plague_cycle') {
      const stars=[];
      for(let i=0;i<5;i++) {
        const a=(t*.19+i*TAU/5)+e.phaseIdx*.34;
        const px=x+Math.cos(a)*91,py=y+Math.sin(a)*84,col=pathColor(styles[(i+e.phaseIdx)%5]);
        stars.push([px,py]);mist(g,px,py,10,10,col+'77');ellipse(g,px,py,3.4,3.4,col,1,'#dacdb1');
        arc(g,x,y,87,a-.19,a+.2,col+'a6',1.6);
      }
      line(g,[stars[0],stars[2],stars[4],stars[1],stars[3],stars[0]],'#c0a7cb32',1);
    }
  }

  function strike(g,fx,age,hx,ex) {
    const col=pathColor(fx.path),toHero=fx.side==='hero';
    const from=toHero?ex-45:hx+45, to=toHero?hx+36:ex-36, reach=Math.abs(to-from);
    const p=bound(age/.56);
    g.save();g.globalAlpha=(1-p*p)*.95;
    if(fx.kind==='wave') {
      const x=toHero?hx:ex;
      for(let k=0;k<3;k++) {
        const r=36+p*73+k*5;arc(g,x,211,r,p+k*2.08,p+k*2.08+1.72,col,3.3-p*2);
      }
      g.restore();return;
    }
    g.translate(from,210);g.scale(toHero?-1:1,1);
    const head=reach*Math.min(1,.28+p*2.9), tail=reach*Math.max(0,(p-.47)*1.7);
    const points=[];
    for(let j=0;j<=18;j++) {
      const u=tail+(head-tail)*j/18, f=u/Math.max(1,reach);
      let y=-Math.sin(f*Math.PI)*16;
      if(fx.path==='rot') y=-Math.sin(f*Math.PI)*39+2*Math.sin(f*12);
      if(fx.path==='thunder') y+=Math.sin(j*4.6+Math.floor(age*18)*1.7)*9*Math.sin(j*Math.PI/18);
      if(fx.path==='blood') y=18-f*44+Math.sin(f*Math.PI)*19;
      points.push([u,y]);
    }
    const tip=points[18];
    if(fx.path==='blood') {
      const blade=points.concat(points.slice().reverse().map(([x,y],j)=>[x,y+Math.sin(Math.PI*j/18)*10]));
      line(g,blade,null,0,'#a23948');line(g,points,'#f18b89',1.8);
    } else if(fx.path==='bone') {
      for(let i=0;i<5;i++) {
        const x=tail+(head-tail)*(i+1)/5,y=-Math.sin(x/reach*Math.PI)*16;
        line(g,[[x-30,y+3],[x-10,y-5],[x+9,y-2],[x-9,y+5]],'#a49e89',1,'#e4d7bd');
      }
    } else if(fx.path==='illusion') {
      line(g,points,col+'39',9);
      for(let j=2;j<points.length;j+=4) {const [x,y]=points[j];mist(g,x,y,18,11,col+'43');ellipse(g,x,y,5+p*8,10+p*14,col+'a9',1.4,null,-.3);}
    } else {
      line(g,points,col+'2f',9);line(g,points,col,fx.path==='rot'?3.2:2);
      for(let j=3;j<18;j+=4) {
        const [x,y]=points[j];
        if(fx.path==='thunder') line(g,[[x,y],[x-7,y-9],[x-9,y-6],[x-18,y-18]],'#b3d7ff',1.3);
        else ellipse(g,x,y+5+j%3+p*9,2+j%3,1.8+j%3,col,1,col+'56');
      }
    }
    if(p>.2) {
      for(let i=0;i<9;i++) {const a=i*2.4,r=(p-.2)*33;line(g,[[tip[0]+Math.cos(a)*r,tip[1]+Math.sin(a)*r],[tip[0]+Math.cos(a)*(r+5),tip[1]+Math.sin(a)*(r+5)]],col,1.7);}
    }
    g.restore();
  }

  function crimsonEdges(g,w,h,t,corrosion) {
    const beat=Math.pow(.5+.5*Math.sin(t*5.7),5), intensity=.48+(corrosion-70)/100+beat*.2;
    g.save();g.globalAlpha=bound(intensity);
    for(let edge=0;edge<4;edge++) {
      g.save();
      if(edge===1) {g.translate(w,0);g.rotate(Math.PI/2);}
      if(edge===2) {g.translate(w,h);g.rotate(Math.PI);}
      if(edge===3) {g.translate(0,h);g.rotate(-Math.PI/2);}
      const span=edge%2?h:w;
      const bloom=g.createLinearGradient(0,0,0,33+beat*9);
      bloom.addColorStop(0,'#aa344593');bloom.addColorStop(1,'#591e2c00');g.fillStyle=bloom;g.fillRect(0,0,span,45);
      for(let j=0;j<7;j++) {
        const root=(j+.26)*span/7, d=17+12*Math.sin(j*3.3+edge)+beat*4, sway=Math.sin(t*2+j)*2.7;
        const pts=[[root,-1],[root+5,4],[root+3+sway,9],[root+12+sway,d*.7],[root+11,d],[root+18+sway,d+5]];
        line(g,pts,'#792e39',3.6);line(g,pts,'#e261718e',1.15);
        line(g,[pts[3],[root+21+sway,d*.64],[root+27,d*.86]],'#c74b5e',1);
      }
      g.restore();
    }
    g.restore();
  }

  function warning(g,e,col) {
    if(!e.intent) return;
    const intent=e.intent,p=bound(e.castProg), stunned=e.stunTimer>0;
    const accent=stunned?'#90bed9':intent.interruptible?'#e2a079':GOLD;
    const x=423,y=17,w=337;
    line(g,[[x+7,y],[x+w,y],[x+w,y+71],[x+w-7,y+78],[x,y+78],[x,y+7]],'#8f7b57',1,'#131814f5');
    line(g,[[x+1,y+26],[x+1,y+8],[x+8,y+1],[x+51,y+1]],accent,2);
    g.textAlign='left';g.font='12px SimSun, serif';g.fillStyle='#c3baa4';g.fillText('敌方意图',x+13,y+17);
    g.font='bold 18px KaiTi, STKaiti, SimSun, serif';g.fillStyle='#efe5ce';g.fillText(intent.name,x+13,y+39,w-111);
    g.textAlign='right';g.font='bold 15px monospace';g.fillStyle=accent;
    const left=(1-p)*(intent.castTime || 2.2)/Math.max(.001,e.spd);
    g.fillText(stunned?`麻痹 ${e.stunTimer.toFixed(1)}s`:`${left.toFixed(1)}s`,x+w-13,y+37);
    g.fillStyle='#383b32';g.fillRect(x+13,y+46,w-26,5);g.fillStyle=accent;g.fillRect(x+13,y+46,(w-26)*p,5);
    const badges=[];
    if(stunned) badges.push(['蓄力暂停','#a2bdcf']);
    else if(intent.interruptible) badges.push([p>.12?'可打断 ⚡':'打断预备',accent]);
    if(e.thornTimer>0) badges.push(['反伤 ⚠','#d9cbb1']);
    else if(intent.type==='thorns') badges.push(['反刺将启 ⚠','#d9cbb1']);
    if(e.polarity) badges.push([e.polarity==='anti_thunder'?'破壳 🛡 毒·血·骨·秘':'破壳 🛡 雷·幻·骨·秘',col]);
    else if(e.shield>0) badges.push([e.regenShellTimer>0?'破壳 🛡 止愈':'破壳 🛡', '#9fc8a3']);
    else if(intent.type==='shell') badges.push(['即将结壳','#a0c69d']);
    if(!badges.length) badges.push(['常规应对',BONE]);
    let bx=x+13;g.font='12px SimSun, serif';g.textAlign='left';
    for(const [text,color] of badges) {
      const bw=g.measureText(text).width+12;
      g.fillStyle=color+'16';g.fillRect(bx,y+56,bw,17);g.strokeStyle=color+'77';g.lineWidth=.8;g.strokeRect(bx,y+56,bw,17);
      g.fillStyle=color;g.fillText(text,bx+6,y+69);bx+=bw+5;
    }
  }

  function banner(g,fx,age) {
    const alpha=bound((1.48-age)*4.1);
    g.save();g.globalAlpha=alpha;g.translate(-32*Math.max(0,1-age*5)+Math.max(0,age-1.2)*25,0);
    line(g,[[13,44],[36,38],[25,34],[129,31],[353,28],[384,33],[370,36],[402,38],[387,43],[403,46],[377,50],[383,58],[360,60],[371,64],[157,69],[22,73],[33,65],[8,64],[29,57]],null,0,'#10130ff2');
    for(let j=0;j<7;j++) line(g,[[26+j*3,36+j*.45],[129+j*4,33+j*.2],[372-j*5,30+j*.4]],j%3?'#9c815341':'#cfb3769e',1);
    line(g,[[28,70],[155,67],[357,62]],'#c1a1689c',1.2);
    g.fillStyle='#e4c486';g.textAlign='center';g.font='bold 26px KaiTi, STKaiti, FangSong, serif';g.fillText(fx.title,204,58,325);g.restore();
  }

  function render(session, canvas, imgCache) {
    if(!canvas) return;
    const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    if(!g || !W || !H) return;
    const e=session.enemy,h=session.hero,t=session.time, cache=imgCache || {};
    const scale=Math.min(W/780,H/340), col=pathColor(e.path);
    const hx=195+h.lunge*46, ex=585-e.lunge*46, hy=211,ey=210;
    const aura=h.overdriveTimer>0?'#db6477':h.corrosion>=40?'#b693cd':'#98bd9c';
    const heroImg=cache[session.stats.mutStage>=3?'hero_stage3':session.stats.mutStage>=1?'hero_stage2':'hero_stage1'];
    const portrait=e.artKey?cache[e.artKey]:null;
    g.save();
    const landColor=background(g,canvas,e);
    g.translate((W-scale*780)/2,(H-scale*340)/2);g.scale(scale,scale);g.lineCap='round';g.lineJoin='round';
    g.save();
    if(session.shake>.3) g.translate((Math.random()-.5)*session.shake,(Math.random()-.5)*session.shake);
    for(let i=0;i<36;i++) {
      const x=(i*107.47+t*(2+i%4))%788-4, y=275-((i*73.21+t*(3+i%6))%259);
      g.globalAlpha=.22+.26*(.5+.5*Math.sin(i+t));ellipse(g,x,y,1+i%3*.55,.8+i%3*.5,null,0,i%4?landColor:BONE);
    }
    g.globalAlpha=1;sigil(g,195,aura,t);sigil(g,585,col,-t);
    if(e.castProg>.3 && e.stunTimer<=0 && e.intent?.id!=='blood_cleave') {
      g.save();g.setLineDash([5,7]);g.lineDashOffset=-t*9;g.beginPath();g.moveTo(ex-60,ey-9);g.quadraticCurveTo(390,136,hx+60,hy-9);
      g.strokeStyle=e.intent?.interruptible?'#d3866985':'#baad8f55';g.lineWidth=1.5;g.stroke();g.restore();
    }
    if(h.decoys>0) {
      g.save();g.globalAlpha=.32;specimen(g,hx-52,hy+8,43,heroImg,'#aa83bb','human');g.restore();
      silk(g,hx-52,hy+8,38,54,t,'#b696d9');
    }
    arc(g,hx,hy,77,t*.24,t*.24+2.4,aura,2);arc(g,hx,hy,77,t*.24+Math.PI,t*.24+5.52,aura+'a0',1.5);
    const orbs=[];
    session.guSlots.forEach((slot,i)=>{
      const a=t*.64+i*TAU/session.guSlots.length;
      orbs.push({x:hx+Math.cos(a)*96,y:hy+Math.sin(a)*52,front:Math.sin(a)>0,r:9+Math.sin(a)*1.4,col:slot.inst.withered?'#8a897b':pathColor(slot.tpl.path),img:cache[slot.tpl.artKey],dim:slot.cdLeft>0 || slot.inst.withered});
    });
    const wild=D.MUSHROOMS[e.rawDef?.wildGu];
    if(wild) {
      const a=t*.59+1.3;
      orbs.push({x:ex+Math.cos(a)*82,y:ey+Math.sin(a)*49,front:Math.sin(a)>0,r:9,col:pathColor(wild.path),img:cache[wild.artKey],dim:false});
    }
    const paintOrb=o=>folioOrb(g,o.x,o.y,o.r,o.col,o.img,o.dim);
    orbs.filter(o=>!o.front).forEach(paintOrb);
    slantPortrait(g,hx,hy,61,heroImg,aura,h,1,'human');
    slantPortrait(g,ex,ey,e.isBoss?66:58,portrait,col,e,-1,e.isCultivator?'human':'fungus');
    if(h.shield>0) boneShield(g,hx,hy,t,h.thornTimer>0);
    bossStage(g,e,ex,ey,hx,t);
    orbs.filter(o=>o.front).forEach(paintOrb);
    const cues=performances.get(session) || [];
    let latestBanner;
    for(const fx of cues) {
      const age=t-fx.at;
      if(age<0) continue;
      if(fx.kind==='banner') {if(age<1.48) latestBanner=fx;}
      else if(age<.56) strike(g,fx,age,hx,ex);
    }
    for(const p of session.particles) {
      const life=bound(p.life/p.maxLife);g.globalAlpha=life*.9;
      ellipse(g,p.x,p.y,Math.max(.7,p.r*.68),Math.max(.6,p.r*.35),null,0,p.color,Math.atan2(p.vy,p.vx));
    }
    g.globalAlpha=1;g.textAlign='center';
    for(const f of session.floats) {
      if(latestBanner && f.text===`✦ ${latestBanner.title}!`) continue;
      g.globalAlpha=bound(f.life/f.maxLife);g.font=f.big?'bold 18px KaiTi, SimSun, serif':'bold 14px SimSun, serif';
      g.lineWidth=3;g.strokeStyle='#111611';g.strokeText(f.text,f.x,f.y);g.fillStyle=f.color;g.fillText(f.text,f.x,f.y);
    }
    g.restore();
    // 风险脉络贴合整个可见画幅，警示文字在镜头震动之外排版。
    if(h.corrosion>=70) {
      const w=W/scale,hh=H/scale;
      g.save();g.translate((780-w)/2,(340-hh)/2);crimsonEdges(g,w,hh,t,h.corrosion);g.restore();
    }
    g.textAlign='center';g.font='bold 16px KaiTi, STKaiti, SimSun, serif';g.fillStyle='#e4d9bf';
    const reg=D.REGIONS.find(r=>r.id===e.rawDef?.region);
    if(reg) {g.textAlign='left';g.font='15px KaiTi, SimSun, serif';g.fillStyle='#b7ad91';g.fillText(reg.short,23,22);}
    g.textAlign='center';g.fillStyle='#ece1c7';g.font='bold 16px KaiTi, SimSun, serif';
    g.fillText(e.name,585,307,294);
    const heroTags=[];
    if(h.shield>0) heroTags.push(`骨菌甲 ${Math.ceil(h.shield)}`);
    if(h.decoys>0) heroTags.push(`替身 ×${h.decoys}`);
    if(h.overdriveTimer>0) heroTags.push(`暴走 ${h.overdriveTimer.toFixed(1)}s`);
    if(heroTags.length) {g.fillStyle='#d4cbb3';g.font='14px SimSun, serif';g.fillText(heroTags.join(' · '),195,307,310);}
    const tags=[];
    if(e.rotStacks>0) tags.push(`腐斑×${e.rotStacks}`);
    if(e.hallucinate>0) tags.push(`致幻×${e.hallucinate}`);
    if(e.thornTimer>0) tags.push(`反刺 ${e.thornTimer.toFixed(1)}s`);
    if(e.voltWebTimer>0) tags.push(`雷网 ${e.voltWebTimer.toFixed(1)}s`);
    if(e.polarity) tags.push(e.polarity==='anti_thunder'?'雷幻绝缘':'毒血绝缘');
    if(e.regenShellTimer>0 && e.shield>0) tags.push(`回血壳 ${e.regenShellTimer.toFixed(1)}s`);
    if(e.mech==='five_plague_cycle') tags.push(`轮回 ${e.phaseIdx+1}/4`);
    g.font='13px SimSun, serif';g.fillStyle='#c4baa0';g.fillText(tags.length?tags.join(' · '):e.title,585,326,343);
    warning(g,e,col);
    if(latestBanner) banner(g,latestBanner,t-latestBanner.at);
    g.restore();
  }

  window.GzrBattle = { createSession, step, castGu, castKillerMove, triggerOverdrive, useBattleItem, queueAction, getGuEssenceCost, render };
})();
