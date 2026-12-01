(() => {
  "use strict";

  const D = window.GzrData;
  const SAVE_PREFIX = "guzhenren.v3.slot.";
  const ACTIVE_SLOT_KEY = "guzhenren.v3.activeSlot";
  const RARITY_ORDER = { common: 0, good: 1, prime: 2, variant: 3, keystone: 4 };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function uid(prefix) {
    return prefix + "_" + Math.random().toString(36).slice(2, 9);
  }

  // 严格防战力写崩软压缩（全局最高乘区硬锁 2.15×）
  function softCompressMult(raw) {
    if (raw <= 1.55) return raw;
    return Math.min(2.15, 1.55 + (raw - 1.55) * 0.35);
  }

  function getRankDef(rank) {
    return D.RANKS[clamp((rank || 1) - 1, 0, D.RANKS.length - 1)];
  }

  function getAptitudeDef(aptId) {
    return D.APTITUDES.find(a => a.id === aptId) || D.APTITUDES[1];
  }

  function createGuInstance(guId, opts) {
    const tpl = D.MUSHROOMS[guId];
    if (!tpl) return null;
    const o = opts || {};
    const rarity = o.rarity || (tpl.isKeystone ? "keystone" : tpl.mutated ? "variant" : "common");
    return {
      uid: uid("gu"),
      id: tpl.id,
      hunger: o.hunger !== undefined ? o.hunger : 86,
      quality: o.quality || (rarity === "keystone" ? 1.12 : rarity === "variant" ? 1.08 : rarity === "prime" ? 1.06 : 1.0),
      rarity,
      affixId: o.affixId || null,
      withered: false,
      isVital: Boolean(o.isVital),
      enemyImprint: Boolean(o.enemyImprint),
      sealedByTime: Boolean(o.sealedByTime),
      bornDay: o.day || 1
    };
  }

  function getRegionAt(x, y) {
    const abyss = D.REGIONS.find(r => r.id === "mother_abyss");
    if (abyss && Math.hypot(x - abyss.center.x, y - abyss.center.y) <= (abyss.radius || 400)) {
      return abyss;
    }
    if (x < 1800 && y >= 1200) return D.REGIONS[0];
    if (x < 1800 && y < 1200) return D.REGIONS[1];
    if (x >= 1800 && y >= 1200) return D.REGIONS[2];
    return D.REGIONS[3];
  }

  // ==================== 机能槽能力汇总 & 负荷系统 ====================
  function getActiveFuncCapabilities(state) {
    const caps = {
      moveMult: 1.0,
      canFly: false,
      antiPoison: false,
      antiFire: false,
      canDive: false,
      freshBonus: 0,
      scout: false,
      fleeBonus: 0,
      dodgeBonus: 0,
      purifierRanks: [],
      hasVeil: false
    };
    const funcUids = state.equippedFunc || [];
    const combatUids = state.equippedGu || [];
    for (const u of [...funcUids, ...combatUids]) {
      const g = (state.guBag || []).find(x => x.uid === u);
      if (!g || g.withered || g.hunger <= 0 || g.enemyImprint) continue;
      const t = D.MUSHROOMS[g.id];
      if (!t) continue;
      if (t.id === "skin_veil") caps.hasVeil = true;
      if (t.moveMult && t.moveMult > caps.moveMult) caps.moveMult = t.moveMult;
      if (t.canFly) caps.canFly = true;
      if (t.antiPoison) caps.antiPoison = true;
      if (t.antiFire) caps.antiFire = true;
      if (t.canDive) caps.canDive = true;
      if (t.freshBonus) caps.freshBonus = Math.max(caps.freshBonus, t.freshBonus);
      if (t.scout) caps.scout = true;
      if (t.fleeBonus) caps.fleeBonus = Math.max(caps.fleeBonus, t.fleeBonus);
      if (t.dodgeBonus) caps.dodgeBonus += t.dodgeBonus;
      if (t.isPurifier) caps.purifierRanks.push(t.purifyRank || t.rank);
    }
    return caps;
  }

  function hasPurifierForRank(state, rank) {
    const r = rank || state.rank || 1;
    const caps = getActiveFuncCapabilities(state);
    return caps.purifierRanks.some(pr => pr >= r || (pr >= 4 && r === 5));
  }

  function getGuLoadCost(state, inst) {
    const tpl = D.MUSHROOMS[inst.id];
    if (!tpl) return 1;
    let base;
    if (tpl.loadCost) {
      base = tpl.loadCost;
    } else {
      const effRank = inst.sealedByTime ? Math.min(tpl.rank, state.rank || 1) : tpl.rank;
      base = getRankDef(effRank).guLoadCost || 2;
    }
    if (inst.affixId === "light") base = Math.max(1, base - 1);
    return base;
  }

  function calcApertureLoad(state) {
    const r = getRankDef(state.rank);
    const apt = getAptitudeDef(state.aptitude);
    const cap = Math.max(4, (r.loadCap || 6) + (apt.loadBonus || 0));
    let used = 0;
    const seen = new Set();
    for (const u of [...(state.equippedGu || []), ...(state.equippedFunc || [])]) {
      if (seen.has(u)) continue;
      seen.add(u);
      const g = (state.guBag || []).find(x => x.uid === u);
      if (g) used += getGuLoadCost(state, g);
    }
    return { used, cap, overload: Math.max(0, used - cap), maxOverload: 3 };
  }

  // ==================== 真元品阶硬压制（晋升不到下一转，绝难驾驭高阶病菌！） ====================
  function canCommandGu(state, inst) {
    if (!inst) return { ok: false, locked: true, reason: "空槽位" };
    const tpl = D.MUSHROOMS[inst.id];
    if (!tpl) return { ok: false, locked: true, reason: "未知病菌" };
    if (inst.enemyImprint) return { ok: false, locked: true, reason: "残留敌修意志，需洗印驯服" };
    if (inst.withered) return { ok: false, locked: true, reason: "饥饿枯萎，需双倍口粮救活" };
    if (tpl.funcSlot) return { ok: true, gap: 0, costMult: 1, dmgMult: 1, extraCorr: 0 };

    const effRank = inst.sealedByTime ? Math.min(tpl.rank, state.rank) : tpl.rank;
    const gap = effRank - state.rank;
    if (gap <= 0) return { ok: true, gap: 0, costMult: 1, dmgMult: 1, extraCorr: 0 };
    if (gap === 1) {
      const atPeak = (state.wallProgress || 0) >= 95;
      const hasPur = hasPurifierForRank(state, state.rank);
      if (!atPeak && !hasPur) {
        return { ok: false, locked: true, gap: 1, reason: `真元品阶不足（需${getRankDef(state.rank).short}巅峰或装提纯奇菌方可勉强越 1 转强催）` };
      }
      return { ok: true, gap: 1, costMult: 1.8, dmgMult: 0.75, extraCorr: 14, note: "越转强催" };
    }
    return { ok: false, locked: true, gap, reason: `真元悬殊（越 ${gap} 转锁死）！晋升至${getRankDef(effRank - 1).short}前绝难驾驭！` };
  }

  // ==================== 真元品阶天花板 & 温窍破转系统 ====================
  function getWallStage(progress) {
    const p = progress || 0;
    if (p >= 100) return "巅峰";
    if (p >= 65) return "高阶";
    if (p >= 30) return "中阶";
    return "初阶";
  }

  function getWallCap(state) {
    const apt = getAptitudeDef(state.aptitude);
    const purBonus = hasPurifierForRank(state, state.rank) ? 30 : 0;
    const relicBonus = state.relicCapBoost || 0;
    const dewBonus = state.dewCapBoost || 0;
    return clamp((apt.wallCap || 72) + purBonus + relicBonus + dewBonus, 50, 100);
  }

  function addWallProgress(state, delta, ignoreCap) {
    const cap = ignoreCap ? 100 : getWallCap(state);
    const before = state.wallProgress || 0;
    if (before >= cap && !ignoreCap) return { gained: 0, capped: true, cap };
    state.wallProgress = clamp(+(before + delta).toFixed(1), 0, cap);
    return { gained: +(state.wallProgress - before).toFixed(1), capped: state.wallProgress >= cap && cap < 100, cap };
  }

  function temperApertureWithStones(state) {
    if (state.rank >= 6) return { ok: false, msg: "已化六转仙窍，无需再磨凡壁。" };
    const cap = getWallCap(state);
    if ((state.wallProgress || 0) >= cap) {
      return {
        ok: false,
        msg: cap < 100
          ? `受【${getAptitudeDef(state.aptitude).short}】资质所限，窍壁卡死在 ${cap}%！必须装入【提纯奇菌(如酒糟酵菌)】或吞服【破壁菌舍利】撬开天花板！`
          : "窍壁已达 100% 巅峰，可立即发起【冲窍破转劫】！"
      };
    }
    const cost = 10 * state.rank;
    if (state.stones < cost) return { ok: false, msg: `炼化元石冲窍需 ${cost} 元石（当前 ${state.stones}）。` };
    state.stones -= cost;
    const res = addWallProgress(state, 7, false);
    return { ok: true, msg: `炼化 ${cost} 元石冲刷窍壁，进度 +${res.gained}%（现 ${Math.floor(state.wallProgress)}% / 上限 ${cap}%）！` };
  }

  function useBreakthroughRelic(state, itemId) {
    const it = D.ITEMS[itemId];
    if (!it || !it.isRelic) return { ok: false, msg: "此物并非破壁菌舍利。" };
    if ((state.items[itemId] || 0) < 1) return { ok: false, msg: `行囊中缺少【${it.name}】。` };
    if (it.relicRank !== state.rank) {
      return { ok: false, msg: `【${it.name}】仅适用于 ${it.relicRank}转菌窍（当前 ${state.rank}转）！` };
    }
    state.items[itemId]--;
    state.relicCapBoost = 100;
    addWallProgress(state, 32, true);
    state.flags.brokeCeilingOnce = true;
    return { ok: true, msg: `吞服【${it.name}】！无视资质天花板，窍壁轰然拉满上限至 100%，当前进度飙升至 ${Math.floor(state.wallProgress)}%！` };
  }

  function getBreakthroughInfo(state, opts) {
    const o = opts || {};
    if (state.rank >= 6) return { ok: false, reason: "已证六转仙窍菌尊" };
    const cur = getRankDef(state.rank);
    const next = getRankDef(state.rank + 1);
    const cap = getWallCap(state);
    if ((state.wallProgress || 0) < 100) {
      return {
        ok: false,
        cap,
        reason: cap < 100
          ? `窍壁卡死 ${cap}% 天花板！需装提纯奇菌或吞服${cur.short}菌舍利破顶`
          : `窍壁进度 ${Math.floor(state.wallProgress || 0)}%/100%（需至巅峰）`
      };
    }
    const extraStones = o.boostStones ? cur.breakStones : 0;
    const needStones = cur.breakStones + extraStones;
    const apt = getAptitudeDef(state.aptitude);
    const tenacity = (state.breakTenacity || 0) * 0.15;
    const calmBonus = o.useCalm && (state.items.calm_powder || 0) > 0 ? 0.18 : 0;
    const stoneBonus = o.boostStones ? 0.14 : 0;
    const totalChance = clamp(apt.breakBase + tenacity + calmBonus + stoneBonus, 0.35, 0.96);
    if (state.stones < needStones) {
      return { ok: false, cap, chance: totalChance, needStones, nextRank: next, reason: `冲窍需 ${needStones} 元石（余 ${state.stones}）` };
    }
    return { ok: true, cap, chance: totalChance, needStones, nextRank: next, calmBonus, stoneBonus, tenacity };
  }

  function attemptBreakthrough(state, opts, rngFn) {
    const o = opts || {};
    const rng = rngFn || Math.random;
    const info = getBreakthroughInfo(state, o);
    if (!info.ok) return { ok: false, msg: info.reason };
    state.stones -= info.needStones;
    if (o.useCalm && (state.items.calm_powder || 0) > 0) state.items.calm_powder--;

    if (rng() <= info.chance) {
      state.rank++;
      state.wallProgress = 0;
      state.relicCapBoost = 0;
      state.dewCapBoost = 0;
      state.breakTenacity = 0;
      const stats = calcPlayerStats(state);
      state.hp = stats.maxHp;
      state.corrosion = Math.max(0, (state.corrosion || 0) - 22);
      return { ok: true, success: true, msg: `破壁登阶！晋升【${info.nextRank.name}】！${info.nextRank.perk}` };
    } else {
      const stats = calcPlayerStats(state);
      state.hp = Math.max(1, Math.round(state.hp - stats.maxHp * 0.35));
      state.wallProgress = 82;
      state.breakTenacity = (state.breakTenacity || 0) + 1;
      state.corrosion = clamp((state.corrosion || 0) + 14, 0, 95);
      return { ok: true, success: false, msg: `冲窍受阻、窍壁震裂！气血 -35%，进度退至 82%，但永久刻下 1 道【破壁韧纹】（下次冲窍成率 +15%）！` };
    }
  }

  // ==================== 五脏活菌融脉系统（免口粮、腾负荷、永久器官异变，支持以高吞低覆脉！） ====================
  function ensureOrgans(state) {
    if (!state.organs) state.organs = {};
    return state.organs;
  }

  function getOrganCount(state) {
    return Object.keys(ensureOrgans(state)).filter(k => Boolean(state.organs[k])).length;
  }

  function fuseGuToOrgan(state, organId, guUid) {
    const organDef = D.ORGANS.find(o => o.id === organId);
    if (!organDef) return { ok: false, msg: "未知身体器官槽。" };
    const rankDef = getRankDef(state.rank);
    if (state.rank < organDef.reqRank || rankDef.organSlots <= 0) {
      return { ok: false, msg: "需晋升【二转·赤铁菌海】后方可开启五脏活菌融脉！" };
    }
    const g = (state.guBag || []).find(x => x.uid === guUid);
    if (!g) return { ok: false, msg: "未找到该活性病菌。" };
    const tpl = D.MUSHROOMS[g.id];
    if (!tpl || tpl.path !== organDef.path) {
      return { ok: false, msg: `【${organDef.name}】仅能融入【${D.PATHS[organDef.path].short}】系病菌！` };
    }
    if (g.isVital) return { ok: false, msg: "本命病菌与宿主性命交修，不可直接融脉销毁！" };
    if (g.enemyImprint) return { ok: false, msg: "未洗印敌菌不可融脉，请先洗印驯服！" };
    if (g.withered) return { ok: false, msg: "枯萎病菌已失活性，请先喂活后再融脉。" };
    const combatCount = (state.guBag || []).filter(x => !D.MUSHROOMS[x.id]?.funcSlot).length;
    if (!tpl.funcSlot && combatCount <= 1) return { ok: false, msg: "菌窍至少需保留 1 株出战病菌！" };

    const organs = ensureOrgans(state);
    const existing = organs[organId];
    const isOverwrite = Boolean(existing);
    if (!isOverwrite && getOrganCount(state) >= rankDef.organSlots) {
      return { ok: false, msg: `当前${rankDef.short}最多融脉 ${rankDef.organSlots} 处脏腑（可选择已有槽位【以高吞低】覆盖，或破转解锁新槽）！` };
    }
    if (isOverwrite) {
      const betterRank = tpl.rank > existing.rank;
      const betterRarity = tpl.rank === existing.rank && (RARITY_ORDER[g.rarity] || 0) > (RARITY_ORDER[existing.rarity] || 0);
      if (!betterRank && !betterRarity) {
        return { ok: false, msg: `【以高吞低】覆脉需投入更高转数或更高品阶的同道病菌（当前已融 ${existing.rank}转 ${existing.guName}）！` };
      }
      if ((state.items.calm_powder || 0) < 1 && (state.items.mother_ichor || 0) < 1) {
        return { ok: false, msg: "换脉重铸极其凶险，必须消耗 1 份【稳菌散】或【太古母菌液】稳住心脉！" };
      }
      if ((state.items.calm_powder || 0) >= 1) state.items.calm_powder--;
      else state.items.mother_ichor--;
    }

    removeGuByUid(state, g.uid);
    const daoGain = 45 + tpl.rank * 35;
    const mutGain = isOverwrite ? 10 : (10 + tpl.rank * 7);
    organs[organId] = {
      organId,
      guId: tpl.id,
      guName: tpl.name,
      rank: tpl.rank,
      rarity: g.rarity || "common",
      affixId: g.affixId || null
    };
    state.daoMarks[organDef.path] = (state.daoMarks[organDef.path] || 0) + daoGain;
    state.mutation = clamp((state.mutation || 0) + mutGain, 0, 100);
    state.pathogens = state.pathogens || { rot: 0, blood: 0, bone: 0, thunder: 0, illusion: 0 };
    state.pathogens[organDef.path] = Math.max(state.pathogens[organDef.path] || 0, Math.min(3, tpl.rank));
    if (isOverwrite) {
      const st = calcPlayerStats(state);
      state.hp = Math.max(1, Math.round(st.maxHp * 0.22));
      state.corrosion = clamp((state.corrosion || 0) + 18, 0, 95);
    }
    state.flags.fusedOrganOnce = true;
    return {
      ok: true,
      msg: isOverwrite
        ? `【以高吞低 · 覆脉重铸！】以 ${tpl.rank}转【${tpl.name}】吞噬重铸【${organDef.name}】！释放负荷、永久免口粮，道痕 +${daoGain}（换脉反噬气血骤跌！）`
        : `活菌融脉成功！【${tpl.name}】彻底融入【${organDef.name}】！永久腾出负荷、免除口粮，道痕 +${daoGain}、显性菌相 +${mutGain}！`
    };
  }

  function cleanseEnemyGu(state, guUid, useCalm) {
    const g = (state.guBag || []).find(x => x.uid === guUid);
    if (!g || !g.enemyImprint) return { ok: false, msg: "此病菌无需洗印。" };
    const tpl = D.MUSHROOMS[g.id];
    if (useCalm) {
      if ((state.items.calm_powder || 0) < 1) return { ok: false, msg: "缺少【稳菌散】。" };
      state.items.calm_powder--;
    } else {
      const cost = 18 * (tpl ? tpl.rank : 1);
      if (state.stones < cost) return { ok: false, msg: `洗印需 ${cost} 元石（或消耗 1 份稳菌散）。` };
      state.stones -= cost;
    }
    g.enemyImprint = false;
    let autoNote = "";
    const rDef = getRankDef(state.rank);
    const loadNow = calcApertureLoad(state);
    const addLoad = getGuLoadCost(state, g);
    if (tpl && tpl.funcSlot) {
      state.equippedFunc = state.equippedFunc || [];
      if (state.equippedFunc.length < rDef.funcSlots && loadNow.used + addLoad <= loadNow.cap) {
        state.equippedFunc.push(g.uid);
        autoNote = "（已自动装入机能槽）";
      }
    } else if (tpl && (state.equippedGu || []).length < rDef.combatSlots && loadNow.used + addLoad <= loadNow.cap && canCommandGu(state, g).ok) {
      state.equippedGu.push(g.uid);
      autoNote = "（已自动装入战槽）";
    }
    return { ok: true, msg: `洗去前主残留意志！【${tpl.name}】现已完全臣服${autoNote}！` };
  }

  // ==================== 主角面板与生态诊断仪 ====================
  function getActiveKeystones(state) {
    const set = new Set();
    for (const u of (state.equippedGu || [])) {
      const g = (state.guBag || []).find(x => x.uid === u);
      if (!g || g.withered || g.enemyImprint) continue;
      const t = D.MUSHROOMS[g.id];
      if (t && t.isKeystone && t.keystoneId && canCommandGu(state, g).ok) set.add(t.keystoneId);
    }
    return set;
  }

  function calcPlayerStats(state) {
    const r = getRankDef(state.rank);
    const apt = getAptitudeDef(state.aptitude);
    const organs = ensureOrgans(state);
    const funcCaps = getActiveFuncCapabilities(state);
    const keystones = getActiveKeystones(state);

    let hpMult = 1.0;
    let dmgReduce = 0;
    let lifesteal = 0;
    let regenBonus = 0;
    let dodge = 0.04 + (funcCaps.dodgeBonus || 0);
    let startShieldPct = 0;
    let startDecoys = 0;
    let thornPct = 0;
    let healEfficiency = 1.0;
    let organTypes = 0;

    if (organs.lung) {
      organTypes++;
      healEfficiency -= 0.10;
    }
    if (organs.heart) {
      organTypes++;
      lifesteal += 0.08 + organs.heart.rank * 0.03;
    }
    if (organs.spine) {
      organTypes++;
      startShieldPct += 0.14 + organs.spine.rank * 0.05;
      dmgReduce += 0.06 + organs.spine.rank * 0.03;
      thornPct += 0.18 + organs.spine.rank * 0.06;
      dodge = Math.max(0, dodge - 0.03);
    }
    if (organs.brain) {
      organTypes++;
      regenBonus += 2 + organs.brain.rank;
    }
    if (organs.eye) {
      organTypes++;
      startDecoys += 1;
      dodge += 0.08 + organs.eye.rank * 0.02;
      hpMult -= 0.05;
    }
    if (funcCaps.canDive) regenBonus += 3;

    const totalDao = Object.values(state.daoMarks || {}).reduce((s, v) => s + (v || 0), 0);
    const daoHpBonus = Math.min(0.20, totalDao * 0.00018);
    const maxHp = Math.round(r.baseHp * Math.max(0.78, hpMult + daoHpBonus));
    const atk = Math.round(r.baseAtk * (state.rank >= 6 ? 1.10 : 1.0));
    const maxEssence = Math.round(r.maxEssence * apt.essenceMult);
    let turnRegen = Math.round(r.turnRegen * apt.regenMult) + regenBonus;
    if (keystones.has("iron_lock")) turnRegen = Math.max(6, Math.round(turnRegen * 0.75));
    if (keystones.has("pain_core")) healEfficiency = 0;

    const rawMutation = clamp(state.mutation || 0, 0, 100);
    const visibleMutation = clamp(rawMutation - (funcCaps.hasVeil ? 35 : 0), 0, 100);
    let mutStage = 0;
    if (rawMutation >= 65) mutStage = 3;
    else if (rawMutation >= 35) mutStage = 2;
    else if (rawMutation >= 12) mutStage = 1;

    // 单道专精正面共鸣（若所有已装战菌≥2株且为同一流派，享 +10% 专精增幅）
    const combatPaths = (state.equippedGu || [])
      .map(u => (state.guBag || []).find(g => g.uid === u))
      .filter(Boolean)
      .map(g => D.MUSHROOMS[g.id]?.path)
      .filter(p => p && p !== "meta");
    const purePath = combatPaths.length >= 2 && new Set(combatPaths).size === 1 ? combatPaths[0] : null;

    return {
      maxHp, atk, maxEssence, turnRegen, dmgReduce, lifesteal, dodge,
      startShieldPct, startDecoys, thornPct, healEfficiency,
      organTypes, pathogenTypes: organTypes,
      rawMutation, visibleMutation, hasVeil: funcCaps.hasVeil, mutStage, totalDao,
      corrResist: apt.corrResist || 0,
      funcCaps, keystones, purePath,
      load: calcApertureLoad(state)
    };
  }

  function getPathMultiplier(state, pathId) {
    const marks = (state.daoMarks && state.daoMarks[pathId]) || 0;
    const organ = Object.values(ensureOrgans(state)).find(o => o && D.ORGANS.find(d => d.id === o.organId)?.path === pathId);
    const organBonus = organ ? organ.rank * 0.05 : 0;
    const stats = calcPlayerStats(state);
    const pureBonus = stats.purePath === pathId ? 0.10 : 0;
    const raw = 1.0 + (marks / 100) * 0.06 + organBonus + pureBonus;
    return softCompressMult(raw);
  }

  function diagnoseAperture(state) {
    const stats = calcPlayerStats(state);
    const eq = (state.equippedGu || []).map(u => state.guBag.find(g => g.uid === u)).filter(Boolean);
    let avgCost = 0, avgCorr = 0;
    const paths = new Set();
    for (const g of eq) {
      const t = D.MUSHROOMS[g.id];
      if (!t) continue;
      avgCost += Math.max(0, t.essenceCost - (g.affixId === "cheap" ? 3 : 0));
      avgCorr += Math.max(0, t.corrAdd - (g.affixId === "serene" ? 4 : 0) + (g.affixId === "frenzy" ? 5 : 0));
      if (t.path !== "meta") paths.add(t.path);
    }
    const perTurnSpend = eq.length ? Math.round((avgCost / eq.length) * 1.8) : 0;
    const netEssence = stats.turnRegen - perTurnSpend;
    const estCorrPerTurn = eq.length ? Math.round((avgCorr / eq.length) * 1.6) + stats.load.overload * 4 : 0;
    return {
      load: stats.load,
      netEssence,
      estCorrPerTurn,
      distinctPaths: paths.size,
      purePath: stats.purePath,
      keystones: [...stats.keystones],
      discoveredCount: (state.discoveredReactions || []).length,
      totalReactions: D.CROSS_REACTIONS.length
    };
  }

  // ==================== V3 稀世奇菇保鲜堆 & 稀菇散香抽菌盲盒（3选1 + 随机词条！） ====================
  function syncLegacyHerbsMap(state) {
    const map = {};
    for (const h of (state.herbStash || [])) {
      if (h.freshLeft > 0) map[h.id] = (map[h.id] || 0) + 1;
    }
    state.rareHerbs = map;
    return map;
  }

  function ensureHerbStash(state) {
    if (!Array.isArray(state.herbStash)) {
      state.herbStash = [];
      if (state.rareHerbs) {
        for (const [hid, qty] of Object.entries(state.rareHerbs)) {
          const def = D.RARE_HERBS[hid];
          if (!def) continue;
          for (let i = 0; i < (qty || 0); i++) {
            state.herbStash.push({ uid: uid("hrb"), id: hid, freshLeft: def.freshDays || 4, maxFresh: def.freshDays || 4, quality: "normal" });
          }
        }
      }
    }
    syncLegacyHerbsMap(state);
    return state.herbStash;
  }

  function ensureRareHerbs(state) {
    ensureHerbStash(state);
    return state.rareHerbs;
  }

  function addHerb(state, herbId, qty, opts) {
    const def = D.RARE_HERBS[herbId];
    if (!def) return 0;
    const o = opts || {};
    const stash = ensureHerbStash(state);
    const caps = getActiveFuncCapabilities(state);
    const maxFresh = (def.freshDays || 4) + (caps.freshBonus || 0);
    const n = qty || 1;
    for (let i = 0; i < n; i++) {
      stash.push({
        uid: uid("hrb"),
        id: herbId,
        freshLeft: o.freshLeft !== undefined ? o.freshLeft : maxFresh,
        maxFresh,
        quality: o.quality || "normal"
      });
    }
    syncLegacyHerbsMap(state);
    return n;
  }

  function getHerbFreshState(entry) {
    if (!entry || entry.freshLeft <= 0) return "spoiled";
    if (entry.freshLeft <= 2) return "wilted";
    return "fresh";
  }

  function getHerbGroups(state) {
    const stash = ensureHerbStash(state);
    const byId = new Map();
    for (const e of stash) {
      if (e.freshLeft <= 0) continue;
      if (!byId.has(e.id)) {
        byId.set(e.id, { id: e.id, herb: D.RARE_HERBS[e.id], total: 0, freshCount: 0, wiltedCount: 0, ancientCount: 0, minFreshLeft: 99, entries: [] });
      }
      const g = byId.get(e.id);
      g.total++;
      if (getHerbFreshState(e) === "fresh") g.freshCount++;
      else g.wiltedCount++;
      if (e.quality === "ancient") g.ancientCount++;
      g.minFreshLeft = Math.min(g.minFreshLeft, e.freshLeft);
      g.entries.push(e);
    }
    return [...byId.values()];
  }

  function consumeOneHerb(state, herbId, preferFresh) {
    const stash = ensureHerbStash(state);
    const matches = stash.filter(e => e.id === herbId && e.freshLeft > 0);
    if (!matches.length) return null;
    matches.sort((a, b) => {
      if (preferFresh) return (b.quality === "ancient" ? 10 : 0) + b.freshLeft - ((a.quality === "ancient" ? 10 : 0) + a.freshLeft);
      return a.freshLeft - b.freshLeft;
    });
    const picked = matches[0];
    const idx = stash.findIndex(e => e.uid === picked.uid);
    if (idx >= 0) stash.splice(idx, 1);
    syncLegacyHerbsMap(state);
    return picked;
  }

  function countExpiringHerbs(state) {
    return ensureHerbStash(state).filter(e => e.freshLeft === 1).length;
  }

  function extendAllHerbsFreshness(state, days) {
    const stash = ensureHerbStash(state);
    let cnt = 0;
    for (const e of stash) {
      if (e.freshLeft > 0) {
        e.freshLeft += days;
        e.maxFresh = Math.max(e.maxFresh, e.freshLeft);
        cnt++;
      }
    }
    return cnt;
  }

  function tickHerbDecay(state, days, extraDecay) {
    const stash = ensureHerbStash(state);
    const msgs = [];
    const dec = (days || 1) + (extraDecay || 0);
    let spoiled = 0;
    for (let i = stash.length - 1; i >= 0; i--) {
      stash[i].freshLeft -= dec;
      if (stash[i].freshLeft <= 0) {
        stash.splice(i, 1);
        spoiled++;
      }
    }
    if (spoiled > 0) {
      state.items.rot_ash = (state.items.rot_ash || 0) + spoiled;
      msgs.push(`【稀菇枯败】${spoiled} 株未及时处理的稀世奇菇腐坏贬值为腐木灰 ×${spoiled}！`);
    }
    syncLegacyHerbsMap(state);
    return msgs;
  }

  function refineHerbToDew(state, herbId) {
    const entry = consumeOneHerb(state, herbId, false);
    if (!entry) return { ok: false, msg: "行囊中缺少该稀世奇菇。" };
    const def = D.RARE_HERBS[herbId];
    const isFresh = getHerbFreshState(entry) === "fresh";
    const gain = isFresh ? 16 : 9;
    // 新鲜奇菇露最多可微撬 +8% 窍壁天花板（仍不足以让丙丁等绕过提纯菌/舍利！）
    if (isFresh && (state.dewCapBoost || 0) < 8) {
      state.dewCapBoost = Math.min(8, (state.dewCapBoost || 0) + 4);
    }
    const res = addWallProgress(state, gain, false);
    return {
      ok: true,
      msg: `以${isFresh ? "新鲜" : "萎蔫"}【${def.name}】炼成淬窍菌露服下，窍壁进度 +${res.gained}%（现 ${Math.floor(state.wallProgress)}% / 上限 ${res.cap}%）！`
    };
  }

  function rollRarity(isFresh, mode, isAncient, allowKeystone, pityCount, rng) {
    if (isAncient) return rng() < 0.25 && allowKeystone ? "keystone" : (rng() < 0.45 ? "variant" : "prime");
    if (isFresh && pityCount >= 4) return rng() < 0.35 ? "variant" : "prime";
    let wCommon = isFresh ? 40 : 62;
    let wGood = isFresh ? 35 : 28;
    let wPrime = isFresh ? 16 : 8;
    let wVariant = isFresh ? 7 : 2;
    let wKeystone = allowKeystone ? (isFresh ? 2 : 0) : 0;

    if (mode === "blood") { wCommon = 12; wGood = 44; wPrime = 28; wVariant = 13; wKeystone = allowKeystone ? 3 : 0; }
    else if (mode === "corpse") { wCommon = 8; wGood = 34; wPrime = 34; wVariant = 20; wKeystone = allowKeystone ? 4 : 0; }
    else if (mode === "forbidden") { wCommon = 16; wGood = 24; wPrime = 28; wVariant = 22; wKeystone = allowKeystone ? 10 : 0; }

    const total = wCommon + wGood + wPrime + wVariant + wKeystone;
    let r = rng() * total;
    if ((r -= wCommon) < 0) return "common";
    if ((r -= wGood) < 0) return "good";
    if ((r -= wPrime) < 0) return "prime";
    if ((r -= wVariant) < 0) return "variant";
    return "keystone";
  }

  function pickAffixForRarity(rarity, mode, rng) {
    if (rarity === "common" || rarity === "keystone") return null;
    if (mode === "corpse" && (rarity === "variant" || rng() < 0.5)) return "corpseborn";
    const pool = Object.values(D.GU_AFFIXES).filter(a => a.tier === rarity && (mode === "corpse" || a.id !== "corpseborn"));
    if (!pool.length) return null;
    return pool[Math.floor(rng() * pool.length)].id;
  }

  function rollHerbDraw(state, herbId, mode, rngFn) {
    const rng = rngFn || Math.random;
    const m = mode || "normal";
    const def = D.RARE_HERBS[herbId];
    if (!def) return { ok: false, msg: "未知稀世奇菇。" };
    const stats = calcPlayerStats(state);

    if (m === "blood") {
      if (state.hp <= Math.round(stats.maxHp * 0.22)) return { ok: false, msg: "气血过低，无法承受血引加注！" };
    } else if (m === "forbidden") {
      if (state.stones < 22) return { ok: false, msg: "禁忌腐引需耗 22 元石催动偏门触媒！" };
    }

    const entry = consumeOneHerb(state, herbId, true);
    if (!entry) return { ok: false, msg: `菌囊中暂无可用【${def.name}】！` };

    if (m === "blood") {
      state.hp = Math.max(1, state.hp - Math.round(stats.maxHp * 0.15));
      state.corrosion = clamp((state.corrosion || 0) + 8, 0, 95);
    } else if (m === "forbidden") {
      state.stones -= 22;
      state.corrosion = clamp((state.corrosion || 0) + 10, 0, 95);
    }

    const freshState = getHerbFreshState(entry);
    const isFresh = freshState === "fresh";
    const isAncient = entry.quality === "ancient";
    const cardCount = isFresh || m === "corpse" ? 3 : 2;
    const allowKeystone = state.rank >= 2 || m === "forbidden" || isAncient;
    const maxAllowRank = Math.min(5, state.rank + 1);
    const basePool = def.lurePool.filter(id => D.MUSHROOMS[id] && D.MUSHROOMS[id].rank <= maxAllowRank && !D.MUSHROOMS[id].isUniqueImmortal);
    const pool = basePool.length ? basePool : ["toxic_umbrella", "volt_thread", "blood_speck"];
    const keystones = Object.values(D.MUSHROOMS).filter(x => x.isKeystone && x.rank <= Math.max(2, state.rank + 1));

    const cards = [];
    const usedIds = new Set();
    const isFirstDraw = !state.flags.drawnOnce;
    const vitalGu = (state.guBag || []).find(g => g.isVital) || state.guBag[0];
    const vitalPath = vitalGu ? D.MUSHROOMS[vitalGu.id]?.path : "rot";

    for (let i = 0; i < cardCount; i++) {
      let rarity = rollRarity(isFresh, m, isAncient, allowKeystone, state.drawPity || 0, rng);
      let pickedId;
      if (rarity === "keystone" && keystones.length) {
        pickedId = keystones[Math.floor(rng() * keystones.length)].id;
      } else {
        if (rarity === "keystone") rarity = "variant";
        // 首抽第 1 张保证是异道攻伐菌，让玩家第 1 场战斗就能亲手撞出未知跨道反应！
        if (isFirstDraw && i === 0) {
          const crossPool = pool.filter(id => {
            const t = D.MUSHROOMS[id];
            return t && !t.funcSlot && t.rank <= state.rank && t.path !== vitalPath && t.path !== "meta";
          });
          pickedId = crossPool.length ? crossPool[Math.floor(rng() * crossPool.length)] : "volt_thread";
          if (rarity === "common") rarity = "good";
        } else {
          const avail = pool.filter(id => !usedIds.has(id) && !D.MUSHROOMS[id].isKeystone);
          const pickFrom = avail.length ? avail : pool;
          pickedId = pickFrom[Math.floor(rng() * pickFrom.length)];
        }
      }
      usedIds.add(pickedId);
      const tpl = D.MUSHROOMS[pickedId];
      if (tpl.isKeystone) rarity = "keystone";
      const affixId = pickAffixForRarity(rarity, m, rng);
      cards.push({
        idx: i,
        guId: pickedId,
        rarity,
        affixId,
        revealed: false,
        claimed: false
      });
    }

    const hitHigh = cards.some(c => ["prime", "variant", "keystone"].includes(c.rarity));
    state.drawPity = isFresh ? (hitHigh ? 0 : (state.drawPity || 0) + 1) : (state.drawPity || 0);

    let ambushEnemy = null;
    if (m === "forbidden" && rng() < 0.25) {
      const reg = getRegionAt(state.player.x, state.player.y);
      const wPool = D.WILD_ENEMIES.filter(w => w.region === reg.id);
      const baseE = wPool[Math.floor(rng() * wPool.length)] || D.WILD_ENEMIES[0];
      ambushEnemy = Object.assign({}, baseE, { name: `嗅香截胡·${baseE.name}`, hp: Math.round(baseE.hp * 1.1) });
    }

    return {
      ok: true,
      session: {
        id: uid("draw"),
        herbId,
        herbName: def.name,
        freshState,
        isAncient,
        mode: m,
        cards,
        freeRemaining: 1,
        ambushEnemy,
        ambushCleared: !ambushEnemy
      },
      msg: `以${isAncient ? "千年老菇" : isFresh ? "新鲜" : "萎蔫"}【${def.name}】散香聚菌，引出 ${cardCount} 团跃动病菌影！点击翻牌揭晓！`
    };
  }

  function claimDrawPick(state, drawSession, idx, useCage) {
    if (!drawSession) return { ok: false, msg: "抽菌会已结束。" };
    if (!drawSession.ambushCleared) return { ok: false, msg: "须先击退嗅香而来的截胡者方可捕菌！" };
    const card = drawSession.cards[idx];
    if (!card) return { ok: false, msg: "无效菌影。" };
    if (card.claimed) return { ok: false, msg: "该病菌已收入菌窍。" };

    const isSecond = drawSession.freeRemaining <= 0;
    if (isSecond) {
      if (!useCage) return { ok: false, msg: "免费捕菌机会已用尽（可用 1 只收菌竹筒+15菌蚀强抢第 2 株）。" };
      if ((state.items.wild_cage || 0) < 1) return { ok: false, msg: "缺少【收菌竹筒】，无法强抢第 2 株！" };
      state.items.wild_cage--;
      state.corrosion = clamp((state.corrosion || 0) + 15, 0, 95);
    } else {
      drawSession.freeRemaining--;
    }

    card.revealed = true;
    card.claimed = true;
    const inst = createGuInstance(card.guId, { day: state.day, hunger: 88, rarity: card.rarity, affixId: card.affixId });
    state.guBag.push(inst);
    const tpl = D.MUSHROOMS[card.guId];
    const rDef = getRankDef(state.rank);
    const loadNow = calcApertureLoad(state);
    const addLoad = getGuLoadCost(state, inst);
    // 仅在负荷充裕、不越转且有空槽时自动装配
    if (tpl.funcSlot) {
      state.equippedFunc = state.equippedFunc || [];
      if (state.equippedFunc.length < rDef.funcSlots && loadNow.used + addLoad <= loadNow.cap) {
        state.equippedFunc.push(inst.uid);
      }
    } else if (state.equippedGu.length < rDef.combatSlots && loadNow.used + addLoad <= loadNow.cap && canCommandGu(state, inst).ok) {
      state.equippedGu.push(inst.uid);
    }

    if (tpl.path !== "meta") {
      state.daoMarks[tpl.path] = (state.daoMarks[tpl.path] || 0) + 6 + tpl.rank * 3;
    }
    state.flags.drawnOnce = true;
    state.flags.luredOnce = true;
    if (tpl.isPurifier) state.flags.brokeCeilingOnce = true;

    const rarName = D.GU_RARITIES[card.rarity]?.name || "凡株";
    const afx = card.affixId ? `·【${D.GU_AFFIXES[card.affixId].name}】` : "";
    return { ok: true, gu: inst, msg: `捕得${rarName}${tpl.rank}转病菌【${tpl.name}】${afx}！` };
  }

  // 兼容快速调用：一键抽并默认选最佳卡
  function lurePathogenWithHerb(state, herbId, rngFn) {
    const r = rollHerbDraw(state, herbId, "normal", rngFn);
    if (!r.ok) return r;
    const best = r.session.cards.slice().sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0))[0];
    return claimDrawPick(state, r.session, best.idx, false);
  }

  // ==================== 菌窍福地生态链 & 日常供养（高转赤字 + 保鲜 + 血债 + 自然温窍） ====================
  function ensureHabitats(state) {
    if (!state.habitats) {
      state.habitats = {};
      for (const h of D.HABITATS) state.habitats[h.id] = { level: 0, stewardUid: null, plantedHerb: null };
    }
    for (const h of D.HABITATS) {
      const slot = state.habitats[h.id] || (state.habitats[h.id] = { level: 0, stewardUid: null, plantedHerb: null });
      if (slot.stewardUid) {
        const g = (state.guBag || []).find(x => x.uid === slot.stewardUid);
        if (!g || g.withered || (state.equippedGu || []).includes(g.uid) || (state.equippedFunc || []).includes(g.uid)) {
          slot.stewardUid = null;
        }
      }
    }
    return state.habitats;
  }

  function plantHerbInHabitat(state, habId, herbId) {
    ensureHabitats(state);
    const slot = state.habitats[habId];
    const tpl = D.HABITATS.find(h => h.id === habId);
    if (!slot || !tpl || slot.level < 1) return { ok: false, msg: "请先开辟此菌窍福地培养基。" };
    const entry = consumeOneHerb(state, herbId, true);
    if (!entry) return { ok: false, msg: "菌囊中缺少可用稀世奇菇。" };
    const herb = D.RARE_HERBS[herbId];
    slot.plantedHerb = herbId;
    return { ok: true, msg: `已在【${tpl.name}】栽活稀植【${herb.name}】！永久保鲜且每 2 日有 28% 概率自动引来野生病菌！` };
  }

  function upgradeHabitat(state, habId) {
    ensureHabitats(state);
    const tpl = D.HABITATS.find(h => h.id === habId);
    if (!tpl) return { ok: false, msg: "未知福地培养基。" };
    const slot = state.habitats[habId];
    if (slot.level >= tpl.levels.length) return { ok: false, msg: `【${tpl.name}】已达三阶圆满！` };
    const next = tpl.levels[slot.level];
    if (state.rank < next.reqRank) return { ok: false, msg: `升阶至 ${next.lv}阶需突破【${getRankDef(next.reqRank).name}】！` };
    if (state.stones < next.stones) return { ok: false, msg: `需要元石 ${next.stones}（当前 ${state.stones}）。` };
    state.stones -= next.stones;
    slot.level = next.lv;
    addWallProgress(state, 5, false);
    return { ok: true, msg: `【${tpl.name}】升至 ${next.lv}阶！${next.summary}。` };
  }

  function assignHabitatSteward(state, habId, guUid) {
    ensureHabitats(state);
    const tpl = D.HABITATS.find(h => h.id === habId);
    if (!tpl) return { ok: false, msg: "未知福地培养基。" };
    const slot = state.habitats[habId];
    if (slot.level < 1) return { ok: false, msg: `请先开辟【${tpl.name}】。` };
    if (!guUid) { slot.stewardUid = null; return { ok: true, msg: `已撤回【${tpl.name}】驻守菌母。` }; }
    const g = state.guBag.find(x => x.uid === guUid);
    if (!g) return { ok: false, msg: "未找到该病菌。" };
    if (g.withered) return { ok: false, msg: "枯萎病菌不可任菌母，请先喂活。" };
    if (g.enemyImprint) return { ok: false, msg: "未洗印敌菌不可驻守福地。" };
    if ((state.equippedGu || []).includes(g.uid) || (state.equippedFunc || []).includes(g.uid)) {
      return { ok: false, msg: "已装配病菌不可兼任菌母，请先卸下或选用闲置病菌。" };
    }
    const gTpl = D.MUSHROOMS[g.id];
    if (gTpl.path !== tpl.path && gTpl.path !== "meta") {
      return { ok: false, msg: `【${tpl.name}】需委派【${D.PATHS[tpl.path].short}】或秘道病菌驻守！` };
    }
    for (const k of Object.keys(state.habitats)) {
      if (state.habitats[k].stewardUid === guUid) state.habitats[k].stewardUid = null;
    }
    slot.stewardUid = guUid;
    return { ok: true, msg: `委派【${gTpl.name}】驻守【${tpl.name}】！口粮增产、同道耗粮 -30% 且持续滋养道痕！` };
  }

  function getStewardedPaths(state) {
    const habs = ensureHabitats(state);
    const set = new Set();
    for (const h of D.HABITATS) {
      const slot = habs[h.id];
      if (slot && slot.level > 0 && slot.stewardUid) set.add(h.path);
    }
    return set;
  }

  function tickUpkeep(state, daysPassed) {
    const events = [];
    const days = daysPassed || 1;
    // 1. 每日自然吐纳温窍（严格受资质天花板限制！）
    const apt = getAptitudeDef(state.aptitude);
    addWallProgress(state, (apt.dailyWallRate || 3.5) * days, false);

    // 2. 稀世奇菇保鲜腐败（盐漠炽热额外加速！）
    const curReg = getRegionAt(state.player.x, state.player.y);
    const saltExtra = curReg && curReg.id === "blood_salt" ? 1 : 0;
    events.push(...tickHerbDecay(state, days, saltExtra));

    state._upkeepAccum = (state._upkeepAccum || 0) + days;
    if (state._upkeepAccum < 2) return events;
    const cycles = Math.floor(state._upkeepAccum / 2);
    state._upkeepAccum %= 2;

    const habs = ensureHabitats(state);
    const stats = calcPlayerStats(state);

    for (let c = 0; c < cycles; c++) {
      // 超载负荷撕裂窍壁惩罚
      if (stats.load.overload > 0) {
        const tear = Math.max(4, Math.round(stats.maxHp * 0.04 * stats.load.overload));
        state.hp = Math.max(1, state.hp - tear);
        events.push(`【菌窍超载】超出承载负荷 +${stats.load.overload}，窍壁撕裂气血 -${tear}！`);
      }

      // 福地生态产粮 + 栽种稀菇自引野生病菌
      const yielded = {};
      for (const h of D.HABITATS) {
        const slot = habs[h.id];
        if (!slot || slot.level < 1) continue;
        const lvDef = h.levels[slot.level - 1];
        if (!lvDef) continue;
        const hasSteward = Boolean(slot.stewardUid);
        for (const [itemId, qty] of Object.entries(lvDef.yields || {})) {
          const total = qty + (hasSteward ? 1 : 0);
          state.items[itemId] = (state.items[itemId] || 0) + total;
          yielded[itemId] = (yielded[itemId] || 0) + total;
        }
        if (hasSteward && D.PATHS[h.path]) {
          state.daoMarks[h.path] = (state.daoMarks[h.path] || 0) + 4 + slot.level * 2;
        }
        if (lvDef.bonusIchorChance && Math.random() < lvDef.bonusIchorChance) {
          state.items.mother_ichor = (state.items.mother_ichor || 0) + 1;
          yielded.mother_ichor = (yielded.mother_ichor || 0) + 1;
        }
        if (slot.plantedHerb && D.RARE_HERBS[slot.plantedHerb] && Math.random() < 0.28) {
          const herb = D.RARE_HERBS[slot.plantedHerb];
          const maxR = Math.min(5, state.rank + 1);
          const pool = herb.lurePool.filter(id => D.MUSHROOMS[id] && D.MUSHROOMS[id].rank <= maxR && !D.MUSHROOMS[id].isUniqueImmortal);
          const pickId = pool[Math.floor(Math.random() * pool.length)] || "toxic_umbrella";
          const lured = createGuInstance(pickId, { day: state.day, hunger: 80, rarity: Math.random() < 0.35 ? "good" : "common", affixId: Math.random() < 0.35 ? "frugal" : null });
          state.guBag.push(lured);
          events.push(`【福地引菌】所栽【${herb.name}】引来野生【${D.MUSHROOMS[pickId].name}】落入菌窍！`);
        }
      }
      const yieldStr = Object.entries(yielded).map(([id, q]) => `${D.ITEMS[id].name}×${q}`).join("、");
      if (yieldStr) events.push(`【菌窍福地】生态产粮：${yieldStr}。`);

      // 血霉心脏融脉：每 2 日消耗 1 兽血囊
      if (ensureOrgans(state).heart) {
        if ((state.items.beast_blood || 0) > 0) {
          state.items.beast_blood--;
        } else {
          const loss = Math.max(8, Math.round(stats.maxHp * 0.10));
          state.hp = Math.max(1, state.hp - loss);
          state.corrosion = clamp((state.corrosion || 0) + 6, 0, 95);
          events.push(`【血心断供】缺少兽血囊滋养血霉心脏，反噬气血 -${loss}、菌蚀 +6！`);
        }
      }

      // 每株活菌的供养消耗（高转赤字张力 + 节食/贪血词条 + 菌母减耗 30% + V3.6 后台自动供养！）
      const stewardPaths = getStewardedPaths(state);
      const stewardUids = new Set(Object.values(habs).map(x => x.stewardUid).filter(Boolean));
      const isFrost = (Math.floor((state.day - 1) / 5) % D.TIDES.length) === 3;
      const autoFeedOn = state.autoFeed !== false;
      let autoFedCount = 0;
      for (const g of state.guBag) {
        const tpl = D.MUSHROOMS[g.id];
        if (!tpl) continue;
        if (stewardUids.has(g.uid)) {
          g.hunger = clamp(g.hunger + 4, 65, 100);
          continue;
        }
        let factor = stewardPaths.has(tpl.path) ? 0.70 : 1.0;
        if (g.affixId === "frugal") factor *= 0.75;
        if (g.affixId === "bloodgreed") factor *= 1.40;
        if (isFrost) factor *= 1.20;
        const drain = Math.max(4, Math.round((tpl.hungerRate || 10) * factor));
        g.hunger = Math.max(0, g.hunger - drain);
        if (autoFeedOn && (g.hunger < 62 || g.withered)) {
          if (feedGu(state, g.uid).ok) {
            autoFedCount++;
            continue;
          }
        }
        if (g.hunger === 0) {
          g.withered = true;
          const backlash = Math.min(24, 4 + tpl.rank * 3);
          state.hp = Math.max(1, state.hp - backlash);
          state.corrosion = clamp((state.corrosion || 0) + Math.min(10, tpl.rank * 2), 0, 95);
          events.push(`【缺粮反噬】${tpl.name} 饥饿休眠、气血 -${backlash}（缺少${D.ITEMS[tpl.feedItem]?.name || "口粮"}）！`);
        } else if (g.hunger < 45) {
          const nib = 3 + tpl.rank * 2;
          state.hp = Math.max(1, state.hp - nib);
          events.push(`【缺粮预警】${tpl.name} 饱食 ${g.hunger}% 啃噬气血 -${nib}（请补【${D.ITEMS[tpl.feedItem]?.name || "口粮"}】）。`);
        }
      }
      if (autoFedCount > 0) {
        events.push(`【后台供养】已自动扣粮喂饱 ${autoFedCount} 株病菌。`);
      }
    }
    return events;
  }

  function feedGu(state, guUid) {
    const g = state.guBag.find(x => x.uid === guUid);
    if (!g) return { ok: false, msg: "未找到该病菌。" };
    const tpl = D.MUSHROOMS[g.id];
    const foodId = tpl.feedItem;
    const food = D.ITEMS[foodId];
    const needQty = g.withered ? 2 : 1;
    if ((state.items[foodId] || 0) < needQty) {
      return { ok: false, msg: `缺少【${food.name}】×${needQty}（${g.withered ? "休眠救活需双倍口粮" : "常规供养"}）。` };
    }
    state.items[foodId] -= needQty;
    g.withered = false;
    g.hunger = clamp(g.hunger + (food.feedVal || 38) * (needQty > 1 ? 1.4 : 1), 0, 100);
    if (D.PATHS[tpl.path] && tpl.path !== "meta") {
      state.daoMarks[tpl.path] = (state.daoMarks[tpl.path] || 0) + 3 + tpl.rank;
    }
    state.flags.fedOnce = true;
    return { ok: true, msg: `喂食【${food.name}】×${needQty}，${tpl.name} 饱食恢复至 ${Math.round(g.hunger)}%。` };
  }

  function feedAllHungry(state) {
    let count = 0, skipped = 0;
    for (const g of state.guBag) {
      if (g.hunger >= 80 && !g.withered) continue;
      if (feedGu(state, g.uid).ok) count++;
      else skipped++;
    }
    if (count === 0 && skipped === 0) return { ok: false, msg: "菌窍内全部病菌饱食充沛。" };
    return {
      ok: count > 0,
      msg: count > 0 ? `共供养 ${count} 株病菌${skipped ? `（另有 ${skipped} 株口粮不足）` : ""}！` : `口粮不足，无法喂养这 ${skipped} 株饥饿病菌！`
    };
  }

  // ==================== 极硬核防死档救济线：苦力采腐 / 鬼市血债契 ====================
  function doHardLabor(state) {
    const stats = calcPlayerStats(state);
    state.day++;
    state.hp = Math.max(1, state.hp - Math.round(stats.maxHp * 0.22));
    state.stones += 12;
    const vital = (state.guBag || []).find(g => g.isVital) || state.guBag[0];
    const feedId = vital ? D.MUSHROOMS[vital.id]?.feedItem || "rot_ash" : "rot_ash";
    state.items[feedId] = (state.items[feedId] || 0) + 1;
    const decayMsgs = tickHerbDecay(state, 1, 0);
    return {
      ok: true,
      msg: `忍辱做了一日苦力采腐放血（耗时 1 日、气血 -22%），换得 12 元石与【${D.ITEMS[feedId].name}】×1！${decayMsgs[0] ? " " + decayMsgs[0] : ""}`
    };
  }

  function takeBloodDebt(state) {
    if (state.bloodDebt) return { ok: false, msg: `身上已背负鬼市血债契（第 ${state.bloodDebt.dueDay} 日前须还 ${state.bloodDebt.owe} 元石）！` };
    state.stones += 80;
    state.infamy = (state.infamy || 0) + 4;
    state.bloodDebt = { owe: 120, dueDay: state.day + 6 };
    return { ok: true, msg: "咬指签下鬼市【血债契】！立刻到手 80 元石，但须于第 " + state.bloodDebt.dueDay + " 日前连本带利还清 120 元石，逾期必遭追债杀手围杀！" };
  }

  function repayBloodDebt(state) {
    if (!state.bloodDebt) return { ok: false, msg: "目前无欠鬼市血债。" };
    if (state.stones < state.bloodDebt.owe) return { ok: false, msg: `需 ${state.bloodDebt.owe} 元石方可销契！` };
    state.stones -= state.bloodDebt.owe;
    state.bloodDebt = null;
    return { ok: true, msg: "还清 120 元石，当场撕毁【血债契】！" };
  }

  // ==================== 菌鼎炼菌（支持本命保护 + 55% 词条遗传 + 败炼生异种 + 仙菌唯一！） ====================
  function calcRefineChance(state, recipeId, useCalm) {
    const rec = D.REFINE_RECIPES.find(r => r.id === recipeId);
    if (!rec) return null;
    const out = D.MUSHROOMS[rec.outId];
    const reg = getRegionAt(state.player.x, state.player.y);
    const dao = (state.daoMarks && state.daoMarks[out.path]) || 0;
    const daoBonus = Math.min(0.18, (dao / 100) * 0.045);
    const regionBonus = reg && reg.path === out.path ? 0.12 : 0;
    const calmBonus = useCalm && (state.items.calm_powder || 0) > 0 ? 0.18 : 0;
    const rankPenalty = out.rank > state.rank + 1 ? -0.16 : 0;
    const rebirthBonus = Math.min(0.15, (state.rebirthCount || 0) * 0.05);
    const total = clamp(rec.baseRate + daoBonus + regionBonus + calmBonus + rebirthBonus + rankPenalty, 0.12, 0.95);
    return { base: rec.baseRate, daoBonus, regionBonus, calmBonus, rebirthBonus, rankPenalty, total, mutChanceOnFail: useCalm ? 0 : 0.28 };
  }

  function findRefineIngredients(state, rec) {
    const out = D.MUSHROOMS[rec.outId];
    if (out.isUniqueImmortal && (state.guBag || []).some(g => g.id === out.id)) {
      return { ok: false, msg: `【凡菌万千，仙菌唯一】你已持有天地唯一【${out.name}】，无法再炼第二株！` };
    }
    const bag = state.guBag.filter(g => !g.withered && !g.enemyImprint);
    const main = bag.find(g => g.id === rec.mainId);
    if (!main) return { ok: false, msg: `缺少活性主菌【${D.MUSHROOMS[rec.mainId].name}】。` };
    const aux = bag.find(g => g.id === rec.auxId && g.uid !== main.uid);
    if (!aux) return { ok: false, msg: `缺少活性辅菌【${D.MUSHROOMS[rec.auxId].name}】。` };
    const cat = D.ITEMS[rec.catalyst];
    if ((state.items[rec.catalyst] || 0) < rec.catQty) return { ok: false, msg: `缺少触媒【${cat.name}】×${rec.catQty}。` };
    if (state.stones < rec.stones) return { ok: false, msg: `需要元石 ${rec.stones}。` };
    return { ok: true, main, aux };
  }

  function removeGuByUid(state, guUid) {
    state.guBag = (state.guBag || []).filter(g => g.uid !== guUid);
    state.equippedGu = (state.equippedGu || []).filter(u => u !== guUid);
    state.equippedFunc = (state.equippedFunc || []).filter(u => u !== guUid);
    if (state.killerMoves) {
      state.killerMoves = state.killerMoves.map(km => (km && (km.coreUid === guUid || (km.auxUids || []).includes(guUid))) ? null : km);
    }
  }

  function refineGu(state, recipeId, useCalm, rngFn) {
    const rng = rngFn || Math.random;
    const rec = D.REFINE_RECIPES.find(r => r.id === recipeId);
    if (!rec) return { ok: false, outcome: "error", msg: "未知菌方。" };
    const ing = findRefineIngredients(state, rec);
    if (!ing.ok) return { ok: false, outcome: "error", msg: ing.msg };

    const ch = calcRefineChance(state, recipeId, useCalm);
    const reallyCalm = Boolean(useCalm && (state.items.calm_powder || 0) > 0);
    state.stones -= rec.stones;
    state.items[rec.catalyst] -= rec.catQty;
    if (reallyCalm) state.items.calm_powder--;
    state.flags.refinedOnce = true;

    const inheritAffix = (ing.main.affixId || ing.aux.affixId) && rng() < 0.55 ? (ing.main.affixId || ing.aux.affixId) : null;
    const inheritVital = Boolean(ing.main.isVital);

    if (rng() <= ch.total) {
      removeGuByUid(state, ing.main.uid);
      removeGuByUid(state, ing.aux.uid);
      const outTpl = D.MUSHROOMS[rec.outId];
      const newGu = createGuInstance(rec.outId, {
        day: state.day,
        rarity: inheritAffix ? (D.GU_AFFIXES[inheritAffix]?.tier || "good") : "good",
        affixId: inheritAffix,
        isVital: inheritVital
      });
      state.guBag.push(newGu);
      state.stats.refinedSuccess = (state.stats.refinedSuccess || 0) + 1;
      addWallProgress(state, 6 + outTpl.rank * 3, false);
      if (outTpl.path !== "meta") state.daoMarks[outTpl.path] = (state.daoMarks[outTpl.path] || 0) + 15 + outTpl.rank * 8;
      return {
        ok: true,
        outcome: "success",
        newGu,
        msg: `菌鼎霞起！炼成 ${outTpl.rank}转【${outTpl.name}】${inheritAffix ? `（遗传基因【${D.GU_AFFIXES[inheritAffix].name}】！）` : ""}！`
      };
    }

    // 失败处理：本命病菌绝不损毁！
    const stats = calcPlayerStats(state);
    if (reallyCalm) {
      if (!ing.aux.isVital) removeGuByUid(state, ing.aux.uid);
      const dmg = Math.round(stats.maxHp * 0.08);
      state.hp = Math.max(1, state.hp - dmg);
      state.corrosion = clamp((state.corrosion || 0) + 8, 0, 95);
      return { ok: true, outcome: "fail_safe", msg: `炼菌失败！幸得稳菌散护住主菌，损失辅菌与气血 -${dmg}。` };
    }

    if (!ing.aux.isVital) removeGuByUid(state, ing.aux.uid);
    if (!ing.main.isVital) removeGuByUid(state, ing.main.uid);
    if (rng() < 0.28) {
      const mutPool = Object.values(D.MUSHROOMS).filter(m => m.mutated);
      const pick = mutPool[Math.floor(rng() * mutPool.length)];
      const mutGu = createGuInstance(pick.id, { day: state.day, rarity: pick.isKeystone ? "keystone" : "variant", affixId: pick.isKeystone ? null : "frenzy" });
      state.guBag.push(mutGu);
      state.stats.mutatedBorn = (state.stats.mutatedBorn || 0) + 1;
      state.corrosion = clamp((state.corrosion || 0) + 16, 0, 95);
      return { ok: true, outcome: "mutated", newGu: mutGu, msg: `【败炼生异种！】菌鼎炸裂化出禁忌【${pick.name}】！` };
    }

    const dmg = Math.round(stats.maxHp * 0.18);
    state.hp = Math.max(1, state.hp - dmg);
    state.corrosion = clamp((state.corrosion || 0) + 16, 0, 95);
    return {
      ok: true,
      outcome: "fail_boom",
      msg: `菌鼎炸炉！${ing.main.isVital ? "本命主菌性命交修未毁，但你遭受重创" : "主辅菌俱焚"}，气血 -${dmg}、菌蚀 +16！`
    };
  }

  // ==================== 发现式《菌道实验录》 & 条件杀招推演（二转解锁，三转开阵眼引信！） ====================
  function recordDiscovery(state, rxId) {
    state.discoveredReactions = state.discoveredReactions || [];
    if (!state.discoveredReactions.includes(rxId)) {
      state.discoveredReactions.push(rxId);
      return true;
    }
    return false;
  }

  function recordSignatureDiscovery(state, sigId) {
    state.discoveredSignatures = state.discoveredSignatures || [];
    if (!state.discoveredSignatures.includes(sigId)) {
      state.discoveredSignatures.push(sigId);
      return true;
    }
    return false;
  }

  function previewKillerMove(state, coreUid, auxUids, fuseId) {
    const coreInst = state.guBag.find(g => g.uid === coreUid);
    if (!coreInst) return null;
    const core = D.MUSHROOMS[coreInst.id];
    const auxInsts = (auxUids || []).map(u => state.guBag.find(g => g.uid === u)).filter(Boolean);
    const auxTpls = auxInsts.map(g => D.MUSHROOMS[g.id]);
    const auxPaths = auxTpls.map(t => t.path);

    let matchedSig = null;
    for (const sig of D.SIGNATURE_KILLER_MOVES) {
      if (sig.matchCore.includes(core.id) && sig.matchAuxPaths.some(p => auxPaths.includes(p))) {
        matchedSig = sig;
        break;
      }
    }

    const fuseDef = (state.rank >= 3 && D.KILLER_FUSES.find(f => f.id === fuseId)) || D.KILLER_FUSES[0];
    const baseMult = Math.max(1.15, core.mult || 1.25);
    const auxBonus = auxTpls.reduce((s, t) => s + 0.20 + t.rank * 0.04, 0);
    const mult = matchedSig
      ? +Math.min(2.45, baseMult + matchedSig.multBonus + (auxTpls.length > 1 ? 0.14 : 0)).toFixed(2)
      : +Math.min(2.25, baseMult + auxBonus).toFixed(2);
    const essenceCost = Math.round(core.essenceCost * 1.32 + auxTpls.reduce((s, t) => s + Math.round(t.essenceCost * 0.42), 0));
    const pathSet = new Set([core.path, ...auxPaths]);
    const conflictCorr = Math.max(0, (pathSet.size - 1) * 4);
    const corrAdd = Math.max(5, Math.round(core.corrAdd + auxTpls.reduce((s, t) => s + Math.max(0, t.corrAdd * 0.45), 0) + conflictCorr - (matchedSig ? matchedSig.corrDiscount : 0)));
    const needsChannel = mult >= 2.05; // 威力≥2.05× 的重型杀招需 1 回合结阵蓄力！

    return {
      isSignature: Boolean(matchedSig),
      signatureId: matchedSig ? matchedSig.id : null,
      name: matchedSig ? matchedSig.name : `自创·${D.PATHS[core.path].short}${auxTpls[0] ? D.PATHS[auxTpls[0].path].short : ""}绝杀`,
      path: matchedSig ? matchedSig.path : core.path,
      coreUid,
      auxUids: auxInsts.map(g => g.uid),
      coreId: core.id,
      auxIds: auxTpls.map(t => t.id),
      fuseId: fuseDef.id,
      fuseName: fuseDef.name,
      mult,
      essenceCost,
      corrAdd,
      cd: 3, // 回合冷却
      needsChannel,
      effect: matchedSig ? matchedSig.effect : core.effect,
      desc: (matchedSig ? matchedSig.desc : `以【${core.name}】为阵心驱动的独门自创杀招。`) + (fuseDef.id !== "none" ? ` ✦ ${fuseDef.name}：${fuseDef.desc}` : "")
    };
  }

  function saveKillerMove(state, slotIdx, coreUid, auxUids, fuseId) {
    const r = getRankDef(state.rank);
    if (r.killerSlots <= 0) return { ok: false, msg: "一转青铜菌海尚无法承载杀招！请先晋升【二转·赤铁菌海】解锁第 1 杀招槽！" };
    if (slotIdx >= r.killerSlots) return { ok: false, msg: `当前${r.short}仅开放 ${r.killerSlots} 个杀招槽（三转开启第 2 槽）！` };
    if (!auxUids || auxUids.length < 1) return { ok: false, msg: "杀招至少需 1 株核心病菌 + 1 株辅菌！" };
    const km = previewKillerMove(state, coreUid, auxUids, fuseId);
    if (!km) return { ok: false, msg: "核心病菌无效。" };
    state.killerMoves = state.killerMoves || [];
    state.killerMoves[slotIdx] = km;
    state.flags.composedKillerOnce = true;
    if (km.isSignature) recordSignatureDiscovery(state, km.signatureId);
    return { ok: true, km, msg: `铭刻${km.isSignature ? "【真传杀招】" : "【自创杀招】"}${km.name}${km.needsChannel ? "（重型·需1回合结阵）" : ""}！` };
  }

  // ==================== 资质逆改 ====================
  function upgradeAptitude(state, method, guUid) {
    const order = ["D", "C", "B", "A", "S"];
    const idx = order.indexOf(state.aptitude);
    if (idx < 0 || idx >= order.length - 1) return { ok: false, msg: "已达十绝菌体巅峰！" };
    if (method === "blood_skull") {
      const g = state.guBag.find(x => x.uid === guUid && x.id === "blood_skull_cap");
      if (!g) return { ok: false, msg: "需持有【血颅洗窍菇】方可行魔道洗窍！" };
      removeGuByUid(state, g.uid);
      state.infamy = (state.infamy || 0) + 18;
      state.mutation = clamp((state.mutation || 0) + 12, 0, 100);
      state.corrosion = clamp((state.corrosion || 0) + 20, 0, 95);
    } else if (method === "mother_ichor") {
      if ((state.items.mother_ichor || 0) < 1) return { ok: false, msg: "缺少【太古母菌液】！" };
      state.items.mother_ichor--;
    } else return { ok: false, msg: "未知洗窍法门。" };

    state.aptitude = order[idx + 1];
    const nextApt = getAptitudeDef(state.aptitude);
    return { ok: true, msg: `逆天改命成功！资质晋升【${nextApt.name}】，窍壁自然天花板跃升至 ${nextApt.wallCap}%！` };
  }

  // ==================== 新手五劫 & 终局 & 春秋二周目（继承实验录 + 菌方 + 光阴封印！） ====================
  function checkOnboarding(state) {
    const status = {
      ob_draw: Boolean(state.flags && state.flags.drawnOnce),
      ob_react: (state.discoveredReactions || []).length >= 1,
      ob_cap: getWallCap(state) >= 100 || Boolean(state.flags && state.flags.brokeCeilingOnce) || state.rank >= 2,
      ob_rank2: state.rank >= 2,
      ob_trial: Boolean(state.clearedTrials && state.clearedTrials.trial_mire)
    };
    const nextStep = D.ONBOARDING_STEPS.find(s => !(state.onboardingClaimed && state.onboardingClaimed[s.id])) || null;
    return { status, nextStep, allDone: !nextStep };
  }

  function claimOnboarding(state, stepId) {
    const step = D.ONBOARDING_STEPS.find(s => s.id === stepId);
    if (!step) return { ok: false, msg: "未知引导。" };
    state.onboardingClaimed = state.onboardingClaimed || {};
    if (state.onboardingClaimed[stepId]) return { ok: false, msg: "该劫赏赐已领取。" };
    if (!checkOnboarding(state).status[stepId]) return { ok: false, msg: "尚未达成此劫条件。" };
    state.onboardingClaimed[stepId] = true;
    state.stones += step.stones || 0;
    for (const [k, v] of Object.entries(step.items || {})) state.items[k] = (state.items[k] || 0) + v;
    if (step.herb) addHerb(state, step.herb, 1);
    return { ok: true, msg: `渡过【${step.title}】！获赏 ${step.rewardText}！` };
  }

  // V3.6 后台自动结算已达成的入道五劫赏赐，绝不烦前台手动领奖！
  function autoClaimOnboarding(state) {
    const ob = checkOnboarding(state);
    const msgs = [];
    for (const step of D.ONBOARDING_STEPS) {
      if (ob.status[step.id] && !(state.onboardingClaimed && state.onboardingClaimed[step.id])) {
        const res = claimOnboarding(state, step.id);
        if (res.ok) msgs.push(res.msg);
      }
    }
    return msgs;
  }

  // ==================== V3.5 五卷主线引擎、人物后账与四结局判定 ====================
  function ensureStory(state) {
    if (!state.story || typeof state.story !== "object") {
      state.story = { completed: {}, flags: {}, heavenCutCount: 0, chosenLog: {} };
    }
    state.story.completed = state.story.completed || {};
    state.story.flags = state.story.flags || {};
    state.story.chosenLog = state.story.chosenLog || {};
    if (typeof state.story.heavenCutCount !== "number") state.story.heavenCutCount = 0;
    return state.story;
  }

  function isChapterUnlocked(state, ch) {
    if (!ch) return false;
    const st = ensureStory(state);
    const u = ch.unlock || { type: "always" };
    if (u.type === "always") return true;
    if (u.type === "prev") return Boolean(st.completed[u.prev]);
    if (u.type === "prev_and_flag") return Boolean(st.completed[u.prev]) && Boolean(state.flags && state.flags[u.flag]);
    if (u.type === "prev_and_rank") return Boolean(st.completed[u.prev]) && (state.rank || 1) >= (u.rank || 1);
    if (u.type === "prev_and_boss_or_rank") {
      return Boolean(st.completed[u.prev]) && (Boolean(state.defeatedBosses && state.defeatedBosses[u.bossId]) || (state.rank || 1) >= (u.rank || 2));
    }
    if (u.type === "prev_and_boss") {
      return Boolean(st.completed[u.prev]) && Boolean(state.defeatedBosses && state.defeatedBosses[u.bossId]);
    }
    return false;
  }

  function isStoryChoiceAvailable(state, chDef) {
    if (!chDef) return false;
    const st = ensureStory(state);
    if (!chDef.reqFlag) return true;
    if (chDef.reqFlagVal !== undefined) return st.flags[chDef.reqFlag] === chDef.reqFlagVal;
    return Boolean(st.flags[chDef.reqFlag]);
  }

  function getStoryProgress(state) {
    const st = ensureStory(state);
    const chapters = D.STORY_CHAPTERS || [];
    let completedCount = 0;
    let nextAvailable = null;
    let nextLocked = null;
    for (const ch of chapters) {
      const done = Boolean(st.completed[ch.id]);
      if (done) {
        completedCount++;
      } else if (isChapterUnlocked(state, ch)) {
        if (!nextAvailable) nextAvailable = ch;
      } else if (!nextLocked) {
        nextLocked = ch;
      }
    }
    return {
      total: chapters.length,
      completedCount,
      nextAvailable,
      nextLocked,
      allDone: chapters.length > 0 && completedCount >= chapters.length,
      heavenCutCount: st.heavenCutCount || 0
    };
  }

  function resolveStoryChoice(state, chId, choiceKey) {
    const st = ensureStory(state);
    const ch = (D.STORY_CHAPTERS || []).find(c => c.id === chId);
    if (!ch) return { ok: false, msg: "未知主线章节。" };
    if (st.completed[chId]) return { ok: false, msg: "此幕已刻入菌史，因果不可逆转。" };
    if (!isChapterUnlocked(state, ch)) return { ok: false, msg: `尚未满足启卷条件：${ch.unlockDesc}` };

    let picked = null;
    if (choiceKey === "prophet") {
      if ((state.rebirthCount || 0) < 1 || !ch.prophetChoice) {
        return { ok: false, msg: "需经【春秋蜕菌】逆流二周目方可识破天意诱导！" };
      }
      picked = ch.prophetChoice;
    } else {
      picked = (ch.choices || []).find(c => c.key === choiceKey);
    }
    if (!picked) return { ok: false, msg: "无效抉择。" };
    if (!isStoryChoiceAvailable(state, picked)) {
      return { ok: false, msg: "前置人物后账未满足，此分支已封锁！" };
    }
    if ((picked.stonesDelta || 0) < 0 && state.stones < -picked.stonesDelta) {
      return { ok: false, msg: `元石不足，需 ${-picked.stonesDelta} 元石！` };
    }
    for (const [k, qty] of Object.entries(picked.itemCost || {})) {
      if ((state.items[k] || 0) < qty) {
        return { ok: false, msg: `缺少【${D.ITEMS[k]?.name || k}】×${qty}！` };
      }
    }

    for (const [k, qty] of Object.entries(picked.itemCost || {})) state.items[k] -= qty;
    state.stones = Math.max(0, (state.stones || 0) + (picked.stonesDelta || 0));
    state.rep = (state.rep || 0) + (picked.repDelta || 0);
    state.infamy = Math.max(0, (state.infamy || 0) + (picked.infamyDelta || 0));
    if (picked.hpPctDelta) {
      const pStats = calcPlayerStats(state);
      state.hp = clamp(Math.round(state.hp + pStats.maxHp * picked.hpPctDelta), 1, pStats.maxHp);
    }
    if (picked.wallGain) addWallProgress(state, picked.wallGain, false);
    if (picked.daoPath && picked.daoDelta) {
      state.daoMarks[picked.daoPath] = (state.daoMarks[picked.daoPath] || 0) + picked.daoDelta;
    }
    if (picked.recipeGive && !state.recipes.includes(picked.recipeGive)) {
      state.recipes.push(picked.recipeGive);
    }
    if (picked.herbGive) addHerb(state, picked.herbGive, 1);
    for (const [k, qty] of Object.entries(picked.itemGive || {})) {
      state.items[k] = (state.items[k] || 0) + qty;
    }
    if (picked.heavenCut) {
      st.heavenCutCount = (st.heavenCutCount || 0) + picked.heavenCut;
    }
    if (picked.setFlags) {
      Object.assign(st.flags, picked.setFlags);
    }
    st.completed[chId] = choiceKey;
    st.chosenLog[chId] = picked.tag || (choiceKey === "prophet" ? "识破天意" : ch.title);

    let battleEnemy = null;
    if (picked.battleEnemy) {
      battleEnemy = Object.assign({}, picked.battleEnemy);
      if (battleEnemy.allyReducedHp && st.flags.ji_final_stance === "ally") {
        battleEnemy.hp = battleEnemy.allyReducedHp;
      }
    }

    return {
      ok: true,
      msg: picked.log || `完成【${ch.title}】！`,
      battleEnemy,
      openEnding: Boolean(picked.openEnding),
      chapter: ch
    };
  }

  function evaluateEnding(state) {
    const st = ensureStory(state);
    const cutHeaven = (st.heavenCutCount || 0) >= 2 || ((state.rebirthCount || 0) >= 1 && (st.heavenCutCount || 0) >= 1 && st.flags.ji_final_stance === "ally");
    if (cutHeaven && D.ENDINGS.chessmaster_true) return D.ENDINGS.chessmaster_true;
    const hasSpringAutumn = (state.guBag || []).some(g => g.id === "spring_autumn_cap");
    if (hasSpringAutumn) return D.ENDINGS.spring_autumn_loner;
    if ((state.infamy || 0) >= 45 || (state.rep || 0) < -10) return D.ENDINGS.plague_demon;
    return D.ENDINGS.pure_immortal;
  }

  function canRebirth(state) {
    const hasCicada = (state.guBag || []).some(g => g.id === "spring_autumn_cap" && !g.withered);
    const hasEnding = Boolean(state.flags && state.flags.endingUnlocked);
    if (!hasCicada && !hasEnding) return { ok: false, reason: "需炼成六转唯一仙菌【春秋蜕菌】或达成终局后方可逆流轮回！" };
    return { ok: true, nextLife: (state.rebirthCount || 0) + 1 };
  }

  function performSpringAutumnRebirth(oldState, carryGuUid) {
    const chk = canRebirth(oldState);
    if (!chk.ok) return { ok: false, msg: chk.reason };
    const W = window.GzrWorld;
    const nextLife = chk.nextLife;
    const fresh = W.createWorld(oldState.originId || "reborn_c");
    fresh.rebirthCount = nextLife;
    fresh.difficulty = oldState.difficulty || "normal";

    // 100% 保留菌方 & 亲手试出来的《菌道实验录》规律！
    fresh.recipes = [...new Set([...(fresh.recipes || []), ...(oldState.recipes || [])])];
    fresh.discoveredReactions = [...new Set([...(oldState.discoveredReactions || [])])];
    fresh.discoveredSignatures = [...new Set([...(oldState.discoveredSignatures || [])])];

    // 仅保留 12% 道痕（单道封顶 60），绝不写崩二周目
    for (const p of Object.keys(fresh.daoMarks)) {
      const legacy = Math.min(60, Math.round(((oldState.daoMarks && oldState.daoMarks[p]) || 0) * 0.12));
      fresh.daoMarks[p] = (fresh.daoMarks[p] || 0) + legacy;
    }

    const picked = (oldState.guBag || []).find(g => g.uid === carryGuUid) ||
      (oldState.guBag || []).slice().sort((a, b) => D.MUSHROOMS[b.id].rank - D.MUSHROOMS[a.id].rank)[0];
    if (picked && !fresh.guBag.some(g => g.id === picked.id)) {
      const carried = createGuInstance(picked.id, {
        day: 1, hunger: 90, rarity: picked.rarity || "prime", affixId: picked.affixId || null, sealedByTime: true
      });
      fresh.guBag.push(carried);
    }
    fresh.stones += 24;
    fresh.items.calm_powder = (fresh.items.calm_powder || 0) + 1;
    fresh.story = { completed: {}, flags: {}, heavenCutCount: 0, chosenLog: {} };
    const carryName = picked ? D.MUSHROOMS[picked.id].name : "前世道心";
    fresh.chronicle = [
      `第1日 · 【春秋逆命 · 第${nextLife + 1}世】你携 ${fresh.discoveredReactions.length} 条实验录规律、${fresh.recipes.length} 张菌方与光阴封印态【${carryName}】重回腐沼！主线五卷已觉醒【✦识破天意】隐藏真结局分支！`
    ];
    return { ok: true, state: fresh, msg: `春秋逆流！已继承《菌道实验录》(${fresh.discoveredReactions.length}条)与光阴封印【${carryName}】，五卷主线已觉醒【识破天意】分支！` };
  }

  // ==================== 3 槽位独立存档 ====================
  function getActiveSlot() {
    try { return clamp(parseInt(localStorage.getItem(ACTIVE_SLOT_KEY) || "1", 10) || 1, 1, 3); }
    catch { return 1; }
  }
  function setActiveSlot(slot) {
    const s = clamp(slot, 1, 3);
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(s)); } catch {}
    return s;
  }
  function saveSlot(state, slot) {
    const s = clamp(slot || getActiveSlot(), 1, 3);
    try {
      localStorage.setItem(SAVE_PREFIX + s, JSON.stringify(Object.assign({}, state, { _savedAt: Date.now(), _slot: s })));
      setActiveSlot(s);
      return true;
    } catch { return false; }
  }
  function loadSlot(slot) {
    const s = clamp(slot || getActiveSlot(), 1, 3);
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + s);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function listSlots() {
    return [1, 2, 3].map(s => {
      const d = loadSlot(s);
      if (!d) return { slot: s, empty: true };
      const r = getRankDef(d.rank);
      const apt = getAptitudeDef(d.aptitude);
      return {
        slot: s, empty: false, day: d.day || 1,
        rankName: `${r.short}${getWallStage(d.wallProgress)}`,
        aptName: apt.short, stones: d.stones || 0, guCount: (d.guBag || []).length, savedAt: d._savedAt || 0
      };
    });
  }

  window.GzrSystems = {
    clamp, uid, softCompressMult, getRankDef, getAptitudeDef, createGuInstance, getRegionAt,
    getActiveFuncCapabilities, hasPurifierForRank, getGuLoadCost, calcApertureLoad, canCommandGu,
    getWallStage, getWallCap, addWallProgress, temperApertureWithStones, useBreakthroughRelic,
    getBreakthroughInfo, attemptBreakthrough,
    ensureOrgans, getOrganCount, fuseGuToOrgan, cleanseEnemyGu,
    getActiveKeystones, calcPlayerStats, getPathMultiplier, diagnoseAperture,
    ensureHerbStash, ensureRareHerbs, addHerb, getHerbFreshState, getHerbGroups,
    consumeOneHerb, countExpiringHerbs, extendAllHerbsFreshness, tickHerbDecay, refineHerbToDew,
    rollHerbDraw, claimDrawPick, lurePathogenWithHerb,
    ensureHabitats, plantHerbInHabitat, upgradeHabitat, assignHabitatSteward, getStewardedPaths,
    tickUpkeep, feedGu, feedAllHungry, doHardLabor, takeBloodDebt, repayBloodDebt,
    calcRefineChance, findRefineIngredients, removeGuByUid, refineGu,
    recordDiscovery, recordSignatureDiscovery, previewKillerMove, saveKillerMove, upgradeAptitude,
    checkOnboarding, claimOnboarding, autoClaimOnboarding, ensureStory, isChapterUnlocked, isStoryChoiceAvailable, getStoryProgress, resolveStoryChoice,
    evaluateEnding, canRebirth, performSpringAutumnRebirth,
    getActiveSlot, setActiveSlot, saveSlot, loadSlot, listSlots
  };
})();
