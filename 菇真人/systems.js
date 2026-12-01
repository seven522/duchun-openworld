(() => {
  "use strict";

  const D = window.GzrData;
  const SAVE_PREFIX = "guzhenren.v1.slot.";
  const ACTIVE_SLOT_KEY = "guzhenren.v1.activeSlot";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function uid(prefix) {
    return prefix + "_" + Math.random().toString(36).slice(2, 9);
  }

  // 软压缩防数值爆炸（保持终局操作与破招博弈张力）
  function softCompressMult(raw) {
    if (raw <= 2.35) return raw;
    return Math.min(3.85, 2.35 + (raw - 2.35) * 0.44);
  }

  function createGuInstance(guId, opts) {
    const tpl = D.MUSHROOMS[guId];
    if (!tpl) return null;
    const o = opts || {};
    return {
      uid: uid("gu"),
      id: tpl.id,
      hunger: o.hunger !== undefined ? o.hunger : 88,
      quality: o.quality || (tpl.mutated ? 1.12 : 1.0), // 极品菌株可达 1.12
      withered: false,
      bornDay: o.day || 1
    };
  }

  function getRankDef(rank) {
    return D.RANKS[clamp((rank || 1) - 1, 0, D.RANKS.length - 1)];
  }

  function getAptitudeDef(aptId) {
    return D.APTITUDES.find(a => a.id === aptId) || D.APTITUDES[1];
  }

  function getRegionAt(x, y) {
    const abyss = D.REGIONS.find(r => r.id === "mother_abyss");
    if (abyss && Math.hypot(x - abyss.center.x, y - abyss.center.y) <= (abyss.radius || 400)) {
      return abyss;
    }
    if (x < 1800 && y >= 1200) return D.REGIONS[0]; // rot_mire
    if (x < 1800 && y < 1200) return D.REGIONS[1];  // bone_pine
    if (x >= 1800 && y >= 1200) return D.REGIONS[2]; // blood_salt
    return D.REGIONS[3]; // thunder_ridge
  }

  // 计算主角总战斗面板（融合转数 + 资质 + 病菌异变利弊 + 菌道道痕 + 显性菌相）
  function calcPlayerStats(state) {
    const r = getRankDef(state.rank);
    const apt = getAptitudeDef(state.aptitude);
    const inf = state.pathogens || {};

    let hpMult = 1.0;
    let dmgReduce = 0;
    let lifesteal = 0;
    let cdMult = 1.0;
    let regenMult = apt.regenMult;
    let dodge = 0.04;
    let startShieldPct = 0;
    let startDecoys = 0;
    let thornPct = 0;
    let healEfficiency = 1.0;
    let lowHpBonusMax = 0;
    let pathogenTypes = 0;

    if ((inf.rot || 0) >= 1) { pathogenTypes++; healEfficiency -= 0.08; }
    if ((inf.rot || 0) >= 2) { hpMult -= 0.05; }
    if ((inf.blood || 0) >= 1) { pathogenTypes++; lifesteal += 0.10; lowHpBonusMax = 0.16; }
    if ((inf.blood || 0) >= 2) { lifesteal += 0.06; lowHpBonusMax = 0.36; }
    if ((inf.bone || 0) >= 1) { pathogenTypes++; startShieldPct += 0.16; dmgReduce += 0.08; regenMult -= 0.05; }
    if ((inf.bone || 0) >= 2) { hpMult += 0.14; thornPct += 0.35; }
    if ((inf.bone || 0) >= 3) { dmgReduce += 0.10; }
    if ((inf.thunder || 0) >= 1) { pathogenTypes++; cdMult -= 0.12; regenMult += 0.12; }
    if ((inf.thunder || 0) >= 3) { cdMult -= 0.12; }
    if ((inf.illusion || 0) >= 1) { pathogenTypes++; dodge += 0.12; hpMult -= 0.06; }
    if ((inf.illusion || 0) >= 2) { startDecoys += 1; }

    // 菌道总道痕也略微滋养体魄
    const totalDao = Object.values(state.daoMarks || {}).reduce((s, v) => s + (v || 0), 0);
    const daoHpBonus = Math.min(0.45, totalDao * 0.00035);
    const maxHp = Math.round(r.baseHp * Math.max(0.75, hpMult + daoHpBonus));
    const atk = Math.round(r.baseAtk * (state.rank >= 6 ? 1.18 : 1.0));
    const maxEssence = Math.round(r.maxEssence * apt.essenceMult);
    const essenceRegen = +(r.regen * Math.max(0.65, regenMult)).toFixed(1);

    // 显性菌相：若菌窍装配了非枯萎的【伪肤菇】，遮蔽 35 点菌相
    const hasVeil = (state.equippedGu || []).some(u => {
      const g = state.guBag.find(x => x.uid === u);
      return g && g.id === "skin_veil" && !g.withered && g.hunger > 0;
    });
    const rawMutation = clamp(state.mutation || 0, 0, 100);
    const visibleMutation = clamp(rawMutation - (hasVeil ? 35 : 0), 0, 100);

    // 异变视觉阶段（0=凡躯 1=初染浮斑 2=脉融异化 3=菌化魔身）
    let mutStage = 0;
    if (rawMutation >= 65) mutStage = 3;
    else if (rawMutation >= 35) mutStage = 2;
    else if (rawMutation >= 12) mutStage = 1;

    return {
      maxHp, atk, maxEssence, essenceRegen, dmgReduce, lifesteal,
      cdMult: Math.max(0.68, cdMult), dodge, startShieldPct, startDecoys,
      thornPct, healEfficiency, lowHpBonusMax, pathogenTypes,
      rawMutation, visibleMutation, hasVeil, mutStage, totalDao,
      corrResist: apt.corrResist || 0
    };
  }

  // 道痕增幅（每 100 道痕 +12%，采用软压缩防数值膨胀）
  function getPathMultiplier(state, pathId) {
    const marks = (state.daoMarks && state.daoMarks[pathId]) || 0;
    const infTier = (state.pathogens && state.pathogens[pathId]) || 0;
    let raw = 1.0 + (marks / 100) * 0.12 + infTier * 0.08;
    return softCompressMult(raw);
  }

  // ==================== 【养菇】日常消耗与喂养 ====================
  function tickUpkeep(state, daysPassed) {
    const events = [];
    const steps = Math.max(1, Math.floor(daysPassed));
    state._upkeepAccum = (state._upkeepAccum || 0) + steps;
    if (state._upkeepAccum < 2) return events;

    const cycles = Math.floor(state._upkeepAccum / 2);
    state._upkeepAccum %= 2;

    for (let c = 0; c < cycles; c++) {
      // 血霉菌脉日常供血
      if ((state.pathogens.blood || 0) >= 1) {
        if ((state.items.beast_blood || 0) > 0) {
          state.items.beast_blood--;
        } else {
          const loss = Math.max(10, Math.round(calcPlayerStats(state).maxHp * 0.10));
          state.hp = Math.max(1, state.hp - loss);
          state.corrosion = clamp((state.corrosion || 0) + 6, 0, 99);
          events.push("【血霉断供】缺乏兽血囊供养体内噬血红霉菌，反噬气血 -" + loss + "、菌蚀 +6！");
        }
      }

      // 每株菇的供养消耗
      for (const g of state.guBag) {
        const tpl = D.MUSHROOMS[g.id];
        if (!tpl) continue;
        const drain = tpl.hungerRate || 10;
        g.hunger = Math.max(0, g.hunger - drain);
        if (g.hunger === 0) {
          g.withered = true;
          const backlash = Math.min(25, 4 + tpl.rank * 3);
          state.hp = Math.max(1, state.hp - backlash);
          state.corrosion = clamp((state.corrosion || 0) + Math.min(10, tpl.rank * 2), 0, 99);
          events.push(`【${tpl.name}】饥饿枯萎反噬！气血 -${backlash}，请尽快喂养或变卖！`);
        } else if (g.hunger < 45) {
          const nib = 3 + tpl.rank * 2;
          state.hp = Math.max(1, state.hp - nib);
          events.push(`【${tpl.name}】饱食不足(${g.hunger}%)，啃噬宿主气血 -${nib}。`);
        }
      }
    }
    return events;
  }

  function feedGu(state, guUid) {
    const g = state.guBag.find(x => x.uid === guUid);
    if (!g) return { ok: false, msg: "未找到该菌株。" };
    const tpl = D.MUSHROOMS[g.id];
    const foodId = tpl.feedItem;
    const food = D.ITEMS[foodId];
    const needQty = g.withered ? 2 : 1;
    if ((state.items[foodId] || 0) < needQty) {
      return { ok: false, msg: `缺少【${food.name}】×${needQty}（${g.withered ? "枯萎救活需双倍口粮" : "常规喂养"}）。` };
    }
    state.items[foodId] -= needQty;
    g.withered = false;
    g.hunger = clamp(g.hunger + (food.feedVal || 38) * (needQty > 1 ? 1.4 : 1), 0, 100);
    // 喂养顺带微涨修为与对应道痕
    state.exp += 6 + tpl.rank * 3;
    if (D.PATHS[tpl.path] && tpl.path !== "meta") {
      state.daoMarks[tpl.path] = (state.daoMarks[tpl.path] || 0) + 3 + tpl.rank;
    }
    state.flags.fedOnce = true;
    return { ok: true, msg: `喂食【${food.name}】×${needQty}，${tpl.name} 饱食恢复至 ${Math.round(g.hunger)}%，修为微增。` };
  }

  function feedAllHungry(state) {
    let count = 0;
    let skipped = 0;
    for (const g of state.guBag) {
      if (g.hunger >= 80 && !g.withered) continue;
      const res = feedGu(state, g.uid);
      if (res.ok) count++;
      else skipped++;
    }
    if (count === 0 && skipped === 0) return { ok: false, msg: "菌窍内所有菌株皆饱食充沛，无需喂养。" };
    return {
      ok: count > 0,
      msg: count > 0
        ? `共喂养 ${count} 株菌株${skipped ? `（另有 ${skipped} 株口粮不足）` : ""}！`
        : `口粮不足，无法喂养这 ${skipped} 株饥饿菌株！`
    };
  }

  // ==================== 【病菌寄生异变】接种蘑菇病菌强身 ====================
  function inoculatePathogen(state, pathId) {
    const p = D.PATHOGENS[pathId];
    if (!p) return { ok: false, msg: "未知病菌流派。" };
    const curTier = state.pathogens[pathId] || 0;
    if (curTier >= 3) return { ok: false, msg: `【${p.name}】已达三阶菌化真身，无可再深。` };
    const next = p.stages[curTier];
    const itemDef = D.ITEMS[next.costItem];
    if ((state.items[next.costItem] || 0) < next.costQty) {
      return { ok: false, msg: `接种需要【${itemDef.name}】×${next.costQty}。` };
    }
    if (state.stones < next.stones) {
      return { ok: false, msg: `需要灵石 ${next.stones}（当前 ${state.stones}）。` };
    }
    state.items[next.costItem] -= next.costQty;
    state.stones -= next.stones;
    state.pathogens[pathId] = curTier + 1;
    state.daoMarks[pathId] = (state.daoMarks[pathId] || 0) + next.daoGain;
    state.mutation = clamp((state.mutation || 0) + next.mutationAdd, 0, 100);
    state.corrosion = clamp((state.corrosion || 0) + next.corrosionAdd, 0, 96);
    if (pathId === "blood" && curTier >= 1) state.infamy += curTier === 1 ? 10 : 18;
    const stats = calcPlayerStats(state);
    state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.15));
    state.flags.inoculatedOnce = true;
    return {
      ok: true,
      msg: `成功接种【${p.name} · ${next.name}】！${D.PATHS[pathId].name}道痕 +${next.daoGain}，菌相 +${next.mutationAdd}。`
    };
  }

  // ==================== 【炼菇】成功率计算 + 高危升转 + 败炼生异种 ====================
  function calcRefineChance(state, recipeId, useCalmPowder) {
    const rec = D.REFINE_RECIPES.find(r => r.id === recipeId);
    if (!rec) return null;
    const outTpl = D.MUSHROOMS[rec.outId];
    const region = getRegionAt(state.player.x, state.player.y);
    const daoMarks = (state.daoMarks && state.daoMarks[outTpl.path]) || 0;
    const daoBonus = Math.min(0.18, (daoMarks / 100) * 0.045);
    const regionBonus = region && region.path === outTpl.path ? 0.12 : 0;
    const calmBonus = useCalmPowder ? 0.18 : 0;
    const rankPenalty = outTpl.rank > state.rank + 1 ? -0.18 : 0;
    const total = clamp(rec.baseRate + daoBonus + regionBonus + calmBonus + rankPenalty, 0.12, 0.95);
    return {
      base: rec.baseRate,
      daoBonus,
      regionBonus,
      calmBonus,
      rankPenalty,
      total,
      mutChanceOnFail: useCalmPowder ? 0 : 0.28
    };
  }

  function findRefineIngredients(state, rec) {
    // 优先挑选未装备的，若不够则用已装备的（避免误删唯一本命菇需至少留1株）
    const matchesMain = state.guBag.filter(g => g.id === rec.mainId && !g.withered);
    if (!matchesMain.length) return { ok: false, msg: `缺少活性主菇【${D.MUSHROOMS[rec.mainId].name}】。` };
    matchesMain.sort((a, b) => (state.equippedGu.includes(a.uid) ? 1 : 0) - (state.equippedGu.includes(b.uid) ? 1 : 0));
    const mainGu = matchesMain[0];

    const matchesAux = state.guBag.filter(g => g.id === rec.auxId && g.uid !== mainGu.uid && !g.withered);
    if (!matchesAux.length) return { ok: false, msg: `缺少活性辅菇【${D.MUSHROOMS[rec.auxId].name}】。` };
    matchesAux.sort((a, b) => (state.equippedGu.includes(a.uid) ? 1 : 0) - (state.equippedGu.includes(b.uid) ? 1 : 0));
    const auxGu = matchesAux[0];

    const cat = D.ITEMS[rec.catalyst];
    if ((state.items[rec.catalyst] || 0) < rec.catQty) {
      return { ok: false, msg: `缺少病菌触媒【${cat.name}】×${rec.catQty}。` };
    }
    if (state.stones < rec.stones) {
      return { ok: false, msg: `炼菇需灵石 ${rec.stones}（当前 ${state.stones}）。` };
    }
    return { ok: true, mainGu, auxGu };
  }

  function removeGuByUid(state, guUid) {
    state.guBag = state.guBag.filter(x => x.uid !== guUid);
    state.equippedGu = state.equippedGu.filter(u => u !== guUid);
    state.killerMoves = (state.killerMoves || []).filter(km => km.coreUid !== guUid && !(km.auxUids || []).includes(guUid));
  }

  function refineGu(state, recipeId, useCalmPowder, rngFn) {
    const rng = rngFn || Math.random;
    const rec = D.REFINE_RECIPES.find(r => r.id === recipeId);
    if (!rec) return { ok: false, outcome: "error", msg: "未知菇方。" };
    if (useCalmPowder && (state.items.calm_powder || 0) < 1) {
      return { ok: false, outcome: "error", msg: "没有【稳菌散】可稳炉！" };
    }
    const check = findRefineIngredients(state, rec);
    if (!check.ok) return { ok: false, outcome: "error", msg: check.msg };

    const chance = calcRefineChance(state, recipeId, useCalmPowder);
    state.stones -= rec.stones;
    state.items[rec.catalyst] -= rec.catQty;
    if (useCalmPowder) state.items.calm_powder--;
    state.flags.refinedOnce = true;

    const outTpl = D.MUSHROOMS[rec.outId];
    const roll = rng();

    if (roll < chance.total) {
      // 炼成！
      const wasEquipped = state.equippedGu.includes(check.mainGu.uid);
      removeGuByUid(state, check.mainGu.uid);
      removeGuByUid(state, check.auxGu.uid);
      const isPrime = rng() < 0.24;
      const newGu = createGuInstance(rec.outId, { day: state.day, quality: isPrime ? 1.12 : 1.0 });
      state.guBag.push(newGu);
      if ((wasEquipped || state.equippedGu.length < 5) && state.equippedGu.length < 5) {
        state.equippedGu.push(newGu.uid);
      }
      state.exp += 24 + outTpl.rank * 22;
      if (outTpl.path !== "meta") {
        state.daoMarks[outTpl.path] = (state.daoMarks[outTpl.path] || 0) + 12 + outTpl.rank * 6;
      }
      state.stats.refinedSuccess = (state.stats.refinedSuccess || 0) + 1;
      return {
        ok: true,
        outcome: "success",
        newGu,
        isPrime,
        msg: `菌鼎嗡鸣！成功炼成${isPrime ? "【极品】" : ""}${outTpl.rank}转【${outTpl.name}】！`
      };
    }

    // 炼制失败：判断是否触发【败炼生异种】！
    removeGuByUid(state, check.auxGu.uid);
    const stats = calcPlayerStats(state);
    if (!useCalmPowder && rng() < chance.mutChanceOnFail) {
      // 奇迹畸变！保留主菇或化作畸变异种！
      removeGuByUid(state, check.mainGu.uid);
      const pool = ["mut_mad_laugh", "mut_blood_bone", "mut_reverse_volt", "mut_blind_eater"]
        .filter(id => D.MUSHROOMS[id].rank <= Math.max(2, state.rank + 1));
      const mutId = pool[Math.floor(rng() * pool.length)] || "mut_mad_laugh";
      const mutGu = createGuInstance(mutId, { day: state.day, quality: 1.14 });
      state.guBag.push(mutGu);
      if (state.equippedGu.length < 5) state.equippedGu.push(mutGu.uid);
      state.corrosion = clamp((state.corrosion || 0) + 16, 0, 96);
      state.mutation = clamp((state.mutation || 0) + 6, 0, 100);
      state.stats.mutatedBorn = (state.stats.mutatedBorn || 0) + 1;
      return {
        ok: true,
        outcome: "mutated",
        newGu: mutGu,
        msg: `【败炼生异种！】菌鼎炸裂黑雾中竟爬出一株绝世异种【${D.MUSHROOMS[mutId].name}】！菌蚀 +16！`
      };
    }

    // 普通爆炉反噬：若用稳菌散保住主菇（仅掉饱食），否则主菇可能重创枯萎
    const dmg = Math.round(stats.maxHp * (useCalmPowder ? 0.08 : 0.16));
    state.hp = Math.max(1, state.hp - dmg);
    state.corrosion = clamp((state.corrosion || 0) + (useCalmPowder ? 8 : 18), 0, 98);
    if (useCalmPowder) {
      check.mainGu.hunger = Math.max(15, check.mainGu.hunger - 35);
      return {
        ok: true,
        outcome: "fail_saved",
        msg: `炼菇失败！稳菌散护住了主菇【${D.MUSHROOMS[rec.mainId].name}】，辅菇与触媒化为焦灰，反噬气血 -${dmg}。`
      };
    }
    check.mainGu.hunger = 0;
    check.mainGu.withered = true;
    return {
      ok: true,
      outcome: "fail_backlash",
      msg: `爆炉反噬！辅菇毁损、主菇重创枯萎！自身气血 -${dmg}、菌蚀 +18！`
    };
  }

  // ==================== 【用菇 · 菌道杀招自由拼装与推演】 ====================
  function previewKillerMove(state, coreUid, auxUids) {
    const core = state.guBag.find(g => g.uid === coreUid);
    if (!core) return null;
    const coreTpl = D.MUSHROOMS[core.id];
    const auxList = (auxUids || [])
      .filter(u => u && u !== coreUid)
      .slice(0, 2)
      .map(u => state.guBag.find(g => g.uid === u))
      .filter(Boolean);
    if (!auxList.length) return null;

    const auxTpls = auxList.map(g => D.MUSHROOMS[g.id]);
    const auxPaths = auxTpls.map(t => t.path);

    // 检索 12 套真传杀招
    const sig = D.SIGNATURE_KILLER_MOVES.find(s =>
      s.matchCore.includes(coreTpl.id) &&
      s.matchAuxPaths.some(p => auxPaths.includes(p))
    );

    const samePathCount = auxTpls.filter(t => t.path === coreTpl.path).length;
    const crossConflict = auxTpls.filter(t => t.path !== coreTpl.path && t.path !== "meta").length;

    const baseMult = Math.max(1.3, coreTpl.mult) + auxTpls.reduce((s, t) => s + Math.max(0.38, t.mult * 0.42), 0);
    const mult = +(baseMult + (sig ? sig.multBonus : 0.25 + samePathCount * 0.14)).toFixed(2);
    const essenceCost = Math.round(coreTpl.essenceCost * 1.15 + auxTpls.reduce((s, t) => s + t.essenceCost * 0.55, 0));
    const corrAdd = Math.max(4, Math.round(coreTpl.corrAdd + auxTpls.reduce((s, t) => s + Math.max(2, t.corrAdd * 0.65), 0) + crossConflict * 4 - (sig ? sig.corrDiscount : 0)));
    const cd = +(Math.max(4.2, coreTpl.cd + 2.2 + auxTpls.length * 0.7)).toFixed(1);

    const customNames = {
      rot: "腐毒", blood: "血霉", bone: "白骨", thunder: "惊雷", illusion: "迷孢", meta: "秘菌"
    };
    const name = sig
      ? sig.name
      : `自创杀招 · ${customNames[coreTpl.path] || "菌道"}${customNames[auxTpls[0].path] || ""}合击`;

    const desc = sig
      ? sig.desc
      : `以【${coreTpl.name}】为主核，借【${auxTpls.map(t => t.name).join(" + ")}】增幅打出 ${mult}x 复合菌道杀招！`;

    return {
      id: sig ? sig.id : uid("km"),
      signatureId: sig ? sig.id : null,
      isSignature: Boolean(sig),
      name,
      path: sig ? sig.path : coreTpl.path,
      coreUid: core.uid,
      auxUids: auxList.map(g => g.uid),
      mult,
      essenceCost,
      corrAdd,
      cd,
      effect: sig ? sig.effect : coreTpl.effect,
      auxEffects: auxTpls.map(t => t.effect),
      desc
    };
  }

  function saveKillerMove(state, slotIdx, coreUid, auxUids) {
    const r = getRankDef(state.rank);
    if (slotIdx < 0 || slotIdx >= r.killerSlots) {
      return { ok: false, msg: `当前【${r.name}】最多装备 ${r.killerSlots} 记菌道杀招（二转解锁第二槽位）。` };
    }
    const km = previewKillerMove(state, coreUid, auxUids);
    if (!km) return { ok: false, msg: "请至少选择 1 株核心菇 + 1 株辅菇。" };
    state.killerMoves = state.killerMoves || [];
    state.killerMoves[slotIdx] = km;
    state.flags.composedKillerOnce = true;
    return {
      ok: true,
      km,
      msg: km.isSignature
        ? `悟得真传【${km.name}】！已铭刻至杀招槽 ${slotIdx + 1}！`
        : `推演【${km.name}】成功！已铭刻至杀招槽 ${slotIdx + 1}。`
    };
  }

  // ==================== 境界突破 & 逆天洗窍 ====================
  function canBreakthrough(state) {
    const r = getRankDef(state.rank);
    if (state.rank >= 6) return { ok: false, reason: "已登临六转仙窍菌尊极境！" };
    if (state.exp < r.breakExp) return { ok: false, reason: `菌窍修为不足（${Math.floor(state.exp)} / ${r.breakExp}）` };
    if (state.stones < r.breakStones) return { ok: false, reason: `灵石不足（${state.stones} / ${r.breakStones}）` };
    return { ok: true, nextRank: getRankDef(state.rank + 1) };
  }

  function breakthrough(state) {
    const chk = canBreakthrough(state);
    if (!chk.ok) return { ok: false, msg: chk.reason };
    const r = getRankDef(state.rank);
    state.stones -= r.breakStones;
    state.exp = Math.max(0, state.exp - r.breakExp);
    state.rank += 1;
    const stats = calcPlayerStats(state);
    state.hp = stats.maxHp;
    state.corrosion = Math.max(0, (state.corrosion || 0) - 20);
    const next = getRankDef(state.rank);
    return { ok: true, msg: `菌海轰鸣！成功突破至【${next.name}】！${next.perk}` };
  }

  function upgradeAptitude(state, sourceType, guUid) {
    const idx = D.APTITUDES.findIndex(a => a.id === state.aptitude);
    if (idx < 0 || idx >= D.APTITUDES.length - 1) {
      return { ok: false, msg: "你已成就逆天【十绝菌体】，窍壁无从再破！" };
    }
    if (sourceType === "blood_skull") {
      const g = state.guBag.find(x => x.uid === guUid && x.id === "blood_skull_cap");
      if (!g) return { ok: false, msg: "菌窍内没有【血颅洗窍菇】。" };
      removeGuByUid(state, g.uid);
      state.infamy += 14;
      state.corrosion = clamp((state.corrosion || 0) + 18, 0, 96);
    } else if (sourceType === "mother_ichor") {
      if ((state.items.mother_ichor || 0) < 1) return { ok: false, msg: "缺少【太古母菌液】。" };
      state.items.mother_ichor--;
      state.corrosion = clamp((state.corrosion || 0) + 10, 0, 96);
    } else {
      return { ok: false, msg: "无效的洗窍方式。" };
    }
    state.aptitude = D.APTITUDES[idx + 1].id;
    const nextApt = D.APTITUDES[idx + 1];
    const stats = calcPlayerStats(state);
    state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.25));
    return { ok: true, msg: `剧痛撕裂丹田！菌窍资质逆天晋升为【${nextApt.name}】！` };
  }

  // ==================== 5 层随机分支古菌秘境生成 ====================
  function generateExpedition(tier, rngFn) {
    const rng = rngFn || Math.random;
    const mod = D.EXPEDITION_MODS[Math.floor(rng() * D.EXPEDITION_MODS.length)];
    const poolTypes = ["combat", "wild_nest", "poison_altar", "stele_room", "black_peddler", "mut_spring", "ambush_elite", "trap_vault"];

    const layers = [];
    // Layer 0: 入口 (1 节点)
    layers.push([{ id: "L0_0", layer: 0, idx: 0, type: "combat", name: "腐道哨口", cleared: false, next: ["L1_0", "L1_1"] }]);
    // Layers 1..3: 每层 2 个分支节点
    const roomNames = {
      combat: "菌兽巢径", wild_nest: "活体野菇窝", poison_altar: "献血毒祭坛",
      stele_room: "古残方碑室", black_peddler: "地窟黑商", mut_spring: "畸变菌泉",
      ambush_elite: "劫修埋伏点", trap_vault: "毒雾秘库"
    };
    for (let l = 1; l <= 3; l++) {
      const picked = [];
      const row = [];
      for (let i = 0; i < 2; i++) {
        let t = poolTypes[Math.floor(rng() * poolTypes.length)];
        if (picked.includes(t)) t = poolTypes[(poolTypes.indexOf(t) + 3) % poolTypes.length];
        picked.push(t);
        const nextIds = l < 3 ? [`L${l + 1}_0`, `L${l + 1}_1`] : ["L4_0"];
        row.push({ id: `L${l}_${i}`, layer: l, idx: i, type: t, name: roomNames[t], cleared: false, next: nextIds });
      }
      layers.push(row);
    }
    // Layer 4: 秘境魔首
    layers.push([{ id: "L4_0", layer: 4, idx: 0, type: "boss", name: "秘境古菌魔首", cleared: false, next: [] }]);

    return {
      id: uid("exp"),
      tier: clamp(tier || 1, 1, 5),
      mod,
      relics: [],
      layers,
      currentLayer: 0,
      availableIds: ["L0_0"],
      clearedIds: [],
      finished: false
    };
  }

  // ==================== 引导任务检查 & 结局判定 ====================
  function checkOnboarding(state) {
    const claimed = state.onboardingClaimed || {};
    const status = {
      ob_feed: Boolean(state.flags.fedOnce),
      ob_pathogen: Boolean(state.flags.inoculatedOnce),
      ob_killer: Boolean(state.flags.usedKillerInBattle),
      ob_refine: Boolean(state.flags.refinedOnce),
      ob_rank2: state.rank >= 2
    };
    const nextStep = D.ONBOARDING_STEPS.find(s => !claimed[s.id]);
    return { status, nextStep, allDone: !nextStep };
  }

  function claimOnboarding(state, stepId) {
    const step = D.ONBOARDING_STEPS.find(s => s.id === stepId);
    if (!step) return { ok: false, msg: "无此引导目标。" };
    const { status } = checkOnboarding(state);
    if (!status[stepId]) return { ok: false, msg: "尚未达成该劫目标。" };
    state.onboardingClaimed = state.onboardingClaimed || {};
    if (state.onboardingClaimed[stepId]) return { ok: false, msg: "已领取过该奖励。" };
    state.onboardingClaimed[stepId] = true;
    state.stones += step.stones || 0;
    for (const [k, v] of Object.entries(step.items || {})) {
      state.items[k] = (state.items[k] || 0) + v;
    }
    return { ok: true, msg: `完成【${step.title}】！获得 ${step.rewardText}！` };
  }

  function evaluateEnding(state) {
    const hasSpringAutumn = state.guBag.some(g => g.id === "spring_autumn_cap");
    if (hasSpringAutumn) return D.ENDINGS.spring_autumn_loner;
    if ((state.infamy || 0) >= 45 || (state.rep || 0) < -10) return D.ENDINGS.plague_demon;
    return D.ENDINGS.pure_immortal;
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
      const payload = Object.assign({}, state, { _savedAt: Date.now(), _slot: s });
      localStorage.setItem(SAVE_PREFIX + s, JSON.stringify(payload));
      setActiveSlot(s);
      return true;
    } catch { return false; }
  }

  function loadSlot(slot) {
    const s = clamp(slot || getActiveSlot(), 1, 3);
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + s);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }

  function listSlots() {
    return [1, 2, 3].map(s => {
      const d = loadSlot(s);
      if (!d) return { slot: s, empty: true };
      const r = getRankDef(d.rank);
      const apt = getAptitudeDef(d.aptitude);
      return {
        slot: s,
        empty: false,
        day: d.day || 1,
        rankName: r.short,
        aptName: apt.short,
        stones: d.stones || 0,
        guCount: (d.guBag || []).length,
        savedAt: d._savedAt || 0
      };
    });
  }

  window.GzrSystems = {
    clamp, uid, softCompressMult, createGuInstance, getRankDef, getAptitudeDef,
    getRegionAt, calcPlayerStats, getPathMultiplier,
    tickUpkeep, feedGu, feedAllHungry, inoculatePathogen,
    calcRefineChance, findRefineIngredients, removeGuByUid, refineGu,
    previewKillerMove, saveKillerMove, canBreakthrough, breakthrough, upgradeAptitude,
    generateExpedition, checkOnboarding, claimOnboarding, evaluateEnding,
    getActiveSlot, setActiveSlot, saveSlot, loadSlot, listSlots
  };
})();
