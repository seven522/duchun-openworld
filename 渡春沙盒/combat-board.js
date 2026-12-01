(() => {
  "use strict";

  const Data = window.SandboxData;
  const Engine = window.SandboxEngine;
  const Audio = window.SandboxAudio;

  function toFighter(b, pos) {
    Engine.syncBeastSkills(b);
    return {
      uid: b.uid,
      name: b.name,
      mark: b.mark,
      elem: b.elem,
      hp: b.hp,
      maxHp: b.maxHp,
      atk: b.atk,
      bond: b.bond,
      forced: b.forced,
      skills: b.skills.map((sk) => ({ ...sk })),
      activeSkillIdx: b.activeSkillIdx || 0,
      skill: { ...(b.skills[b.activeSkillIdx] || b.skill) },
      pos,
      intentPos: 3,
      assignedPos: 3,
      overridden: false
    };
  }

  function createCombatSession(state, enemyDef, wildSpeciesId = null) {
    const reg = Data.REGIONS[state.regionId];
    const tiles = reg.tiles.map((t, idx) => ({ idx, name: t.name, trait: t.trait, desc: t.desc }));

    // Up to 2 beasts deploy simultaneously! Main beast + partner beast!
    const activeMain = Engine.getBeast(state, state.activeBeastUid);
    const partner = state.beasts.find((b) => activeMain && b.uid !== activeMain.uid && b.hp > 0) || null;
    const fighters = [];
    if (activeMain) fighters.push(toFighter(activeMain, 2));
    if (partner) fighters.push(toFighter(partner, 0));

    const playerMaxHp = 45 + state.realm * 14;
    const session = {
      turn: 1,
      tiles,
      wildSpeciesId,
      enemyDef: { ...enemyDef },
      player: { hp: playerMaxHp, maxHp: playerMaxHp, shield: 0, pos: 1, action: "steady", targetTile: 3 },
      fighters,
      beast: fighters[0] || null, // primary ref for backward compatibility
      partner: fighters[1] || null,
      enemy: {
        name: enemyDef.name,
        elem: enemyDef.elem,
        hp: enemyDef.hp,
        maxHp: enemyDef.hp,
        atk: enemyDef.atk,
        pos: 3,
        intentTile: 2,
        intentDmg: enemyDef.atk
      },
      ended: false,
      victory: false,
      lastPulse: null,
      log: [
        fighters.length >= 2
          ? "【双宠同场布阵！】" + fighters[0].name + "与" + fighters[1].name + "齐齐入阵！顺应双兽意图可打出跨属性连携绝杀！"
          : "五格势场展开！每回合先看自家灵兽的【自主意图】，顺意铺地形打连携，也可抛出炼制符箓扭转战局！"
      ]
    };

    planIntents(session);
    return session;
  }

  function planIntents(s) {
    const alive = s.fighters.filter((f) => f.hp > 0);
    const targets = [...alive.map((f) => f.pos), s.player.pos];
    s.enemy.intentTile = targets[s.turn % targets.length];
    s.enemy.intentDmg = s.enemy.atk + (s.tiles[s.enemy.pos].trait === s.enemy.elem ? 4 : 0);

    for (let i = 0; i < s.fighters.length; i++) {
      const f = s.fighters[i];
      if (f.hp <= 0) continue;
      let best = s.enemy.pos;
      if (f.elem === "thunder") {
        const match = s.tiles.find((t) => (t.trait === "wet" || t.trait === "thunder") && Math.abs(t.idx - s.enemy.pos) <= 1);
        if (match) best = match.idx;
      } else if (f.elem === "water") {
        const match = s.tiles.find((t) => t.trait === "wet" && Math.abs(t.idx - s.enemy.pos) <= 1);
        if (match) best = match.idx;
      } else if (i === 1) {
        best = Math.max(0, s.enemy.pos - 1);
      }
      f.intentPos = best;
      f.assignedPos = best;
      f.overridden = false;
    }
    s.player.targetTile = s.enemy.pos;
  }

  function switchFighterSkill(state, s, fighterIdx, skillIdx) {
    const f = s.fighters[fighterIdx];
    if (!f || skillIdx < 0 || skillIdx >= f.skills.length) return;
    f.activeSkillIdx = skillIdx;
    f.skill = { ...f.skills[skillIdx] };
    Engine.switchBeastSkill(state, f.uid, skillIdx);
  }

  function getCultivatorActions(state) {
    const list = [
      { id: "steady", label: "稳息传气", cost: null, desc: "自身+10护盾；若顺应灵兽意图，触发【默契合击】威力+35%！" },
      { id: "splash", label: Engine.hasItem(state, "water_skin") ? "泼清水囊润地" : "引水微润", cost: Engine.hasItem(state, "water_skin") ? "water_skin" : null, desc: "将敌方所在格变为【湿润】！接雷属招式必爆【连锁感电】！" },
      { id: "sand", label: "撒雷砂引雷", cost: "thunder_sand", disabled: !Engine.hasItem(state, "thunder_sand"), desc: "消耗1份雷砂令敌格转为【蓄雷】，立即劈落 12 点雷伤（湿格爆20）！" },
      { id: "spot", label: "识破破绽", cost: null, desc: "看穿敌方起手套路：敌方本回合伤害减半，且额外承受 +6 破防伤。" }
    ];
    if (Engine.hasItem(state, "thunder_talisman")) {
      list.push({ id: "talisman_thunder", label: "✦ 祭出【引雷符】", cost: "thunder_talisman", desc: "炼制符箓：劈落 24 点贯穿雷伤，令敌格与邻格齐转【蓄雷】！" });
    }
    if (Engine.hasItem(state, "frost_net")) {
      list.push({ id: "talisman_frost", label: "✦ 撒出【玄冰水网】", cost: "frost_net", desc: "炼制符箓：彻底冻锁敌方一回合（伤害归零）并将敌格化为【湿润】！" });
    }
    if (state.realm >= 3) {
      list.push({ id: "infuse", label: "临场渡真气", cost: null, desc: "炼气六层秘法：全队灵兽回血 +14，本回合招式威力额外 +50%！" });
    }
    if (state.realm >= 5) {
      list.push({ id: "fusion", label: "人兽合体神通", cost: null, desc: "筑基神通：人兽合一，打出毁天灭地的 36 点贯穿合击！" });
    }
    return list;
  }

  function getDualCombo(s) {
    const alive = s.fighters.filter((f) => f.hp > 0);
    if (alive.length < 2) return null;
    if (alive[0].overridden || alive[1].overridden) return null;
    const elems = new Set([alive[0].skill.elem, alive[1].skill.elem]);
    if (elems.has("water") && elems.has("thunder")) {
      return { name: "双宠绝杀 · 惊涛引雷", bonusDmg: 18, bonusShield: 0, desc: "水雷双宠同拍齐发，爆出 +18 跨宠感电绝杀！" };
    }
    if (elems.has("earth") && elems.has("wood")) {
      return { name: "双宠合阵 · 山林护主", bonusDmg: 12, bonusShield: 14, desc: "岩木双宠默契布阵，额外 +12 伤并为修士加 +14 护盾！" };
    }
    return { name: "双宠夹击 · 默契合围", bonusDmg: 11, bonusShield: 0, desc: "两只灵兽南北合击，额外打出 +11 夹击伤！" };
  }

  function getSynergyPreview(state, s) {
    const notes = [];
    const enemyTile = s.tiles[s.enemy.pos];
    const nextTrait = (s.player.action === "splash" || s.player.action === "talisman_frost") ? "wet"
      : (s.player.action === "sand" || s.player.action === "talisman_thunder") ? "thunder"
      : enemyTile.trait;

    const duo = getDualCombo(s);
    if (duo) notes.push("🔥 " + duo.name + "：" + duo.desc);

    for (const f of s.fighters) {
      if (f.hp <= 0) continue;
      if (!f.overridden) {
        notes.push("✦ 顺应" + f.name + "意图 → 默契增伤" + (s.player.action === "steady" ? " +35%" : " +15%"));
      } else {
        notes.push(f.forced || f.bond < 35
          ? "⚠ 强令改位：" + f.name + "亲密偏低/强契，有抗命风险！"
          : "✓ 改令调位至 [" + (f.assignedPos + 1) + "号·" + s.tiles[f.assignedPos].name + "]");
      }
      if (f.skill.elem === "thunder" && nextTrait === "wet") {
        notes.push("⚡ 地形连锁：【湿润】× " + f.name + "雷招 → 【水雷感电 +12】");
      } else if (f.skill.elem === "water" && nextTrait === "thunder") {
        notes.push("⚡ 地形连锁：【蓄雷】× " + f.name + "水招 → 【导雷激荡 +10】");
      } else if (f.skill.elem === "water" && nextTrait === "wet") {
        notes.push("〰 水势增幅：【湿润】× 水招 +7");
      }
    }

    if (s.player.action === "talisman_frost") {
      notes.push("❄ 玄冰水网生效：敌方本回合彻底僵直无法出手！");
    } else if (s.player.pos === s.enemy.intentTile) {
      notes.push("⚠ 你正站在敌方目标格 [" + (s.enemy.intentTile + 1) + "号]，点击其他格可躲避！");
    }
    return notes;
  }

  function resolveTurn(state, s) {
    if (s.ended) return s;
    const lines = [];
    let enemyFrozen = false;
    let enemyDebuffHalf = false;
    let enemyVulnerable = 0;
    let infuseBonus = 0;
    s.lastPulse = "hit";

    const act = s.player.action;
    const eTile = s.tiles[s.enemy.pos];

    // 1. Cultivator Action
    if (act === "steady") {
      const sh = s.tiles[s.player.pos].trait === "solid" ? 14 : 10;
      s.player.shield += sh;
      Audio.play("breath");
      lines.push("你稳住吐纳渡出护体真气（护盾 +" + sh + "），全力呼应灵兽。");
    } else if (act === "splash") {
      if (Engine.hasItem(state, "water_skin")) Engine.addItem(state, "water_skin", -1);
      eTile.trait = "wet";
      Audio.play("water");
      lines.push("你反手泼水润透 [" + eTile.name + "]，地形立刻转为【湿润】！");
    } else if (act === "sand" && Engine.hasItem(state, "thunder_sand")) {
      Engine.addItem(state, "thunder_sand", -1);
      const wasWet = eTile.trait === "wet";
      eTile.trait = "thunder";
      const sandDmg = wasWet ? 20 : 12;
      s.enemy.hp = Math.max(0, s.enemy.hp - sandDmg);
      Audio.play("spark");
      lines.push("雷砂撒向 [" + eTile.name + "]" + (wasWet ? "，借湿水当场爆出感电，劈掉敌方 " + sandDmg + " 气血！" : "，电花炸开 " + sandDmg + " 伤，地形转为【蓄雷】！"));
    } else if (act === "talisman_thunder" && Engine.hasItem(state, "thunder_talisman")) {
      Engine.addItem(state, "thunder_talisman", -1);
      const wasWet = eTile.trait === "wet";
      eTile.trait = "thunder";
      if (s.tiles[s.enemy.pos - 1]) s.tiles[s.enemy.pos - 1].trait = "thunder";
      const dmg = wasWet ? 32 : 24;
      s.enemy.hp = Math.max(0, s.enemy.hp - dmg);
      s.lastPulse = "combo";
      Audio.play("combo");
      lines.push("【引雷符燃灰！】一道炽白惊雷直劈 [" + eTile.name + "]，狂削 " + dmg + " 气血，连带邻格尽数蓄雷！");
    } else if (act === "talisman_frost" && Engine.hasItem(state, "frost_net")) {
      Engine.addItem(state, "frost_net", -1);
      enemyFrozen = true;
      eTile.trait = "wet";
      s.enemy.hp = Math.max(0, s.enemy.hp - 8);
      Audio.play("water");
      lines.push("【玄冰水网罩落！】寒丝死死缠住" + s.enemy.name + "，本回合彻底动弹不得，脚下地形化作【湿润】！");
    } else if (act === "spot") {
      enemyDebuffHalf = true;
      enemyVulnerable = 6;
      Audio.play("card");
      lines.push("你盯穿敌方破绽！本回合敌方威力减半并额外受创！");
    } else if (act === "infuse" && state.realm >= 3) {
      infuseBonus = 0.5;
      for (const f of s.fighters) { if (f.hp > 0) f.hp = Math.min(f.maxHp, f.hp + 14); }
      Audio.play("combo");
      lines.push("你以炼气六层法门临场渡真气，出战灵兽齐齐精神大振！");
    } else if (act === "fusion" && state.realm >= 5) {
      s.enemy.hp = Math.max(0, s.enemy.hp - 36);
      s.lastPulse = "combo";
      Audio.play("combo");
      lines.push("【筑基 · 人兽合体神通！】银纹真元化形合击，贯穿敌方 36 点气血！");
    }

    // 2. Dual/Single Beast Turns
    const duo = getDualCombo(s);
    const aliveFighters = s.fighters.filter((f) => f.hp > 0);

    if (s.enemy.hp > 0 && aliveFighters.length) {
      for (const f of aliveFighters) {
        if (s.enemy.hp <= 0) break;
        let defied = false;
        if (f.overridden && (f.forced || f.bond < 35) && Math.random() < 0.55) {
          defied = true;
          f.pos = f.intentPos;
          Audio.play("alert");
          lines.push("【灵兽抗命！】" + f.name + "甩开改令，仍扑向自己盯住的 [" + s.tiles[f.pos].name + "]！");
        } else {
          f.pos = f.assignedPos;
        }

        let dmg = f.skill.power + Math.floor(f.atk * 0.45) + enemyVulnerable;
        if (!f.overridden && !defied) dmg = Math.round(dmg * (act === "steady" ? 1.35 : 1.15));
        if (infuseBonus > 0) dmg = Math.round(dmg * (1 + infuseBonus));

        let comboNote = "";
        if (f.skill.elem === "thunder" && eTile.trait === "wet") {
          dmg += 12; comboNote = "【水雷感电 +12】"; s.lastPulse = "combo"; Audio.play("combo");
        } else if (f.skill.elem === "water" && eTile.trait === "thunder") {
          dmg += 10; comboNote = "【水导雷涌 +10】"; s.lastPulse = "combo"; Audio.play("combo");
        } else if (f.skill.elem === "water" && eTile.trait === "wet") {
          dmg += 7; comboNote = "【湿流借势 +7】"; Audio.play("water");
        } else if (f.skill.elem === "thunder" && eTile.trait === "thunder") {
          dmg += 8; comboNote = "【蓄雷共鸣 +8】"; Audio.play("spark");
        } else {
          Audio.play("hit");
        }

        // Extra skill special effects
        const skId = f.skill.id || "";
        if (skId === "xi_guard" || skId === "turtle_shell" || skId === "snake_sync") {
          const sh = skId === "turtle_shell" ? 16 : 14;
          s.player.shield += sh;
          if (skId === "snake_sync") s.player.hp = Math.min(s.player.maxHp, s.player.hp + 10);
          comboNote += "【护主 +" + sh + "盾】";
        } else if (skId === "sq_steal") {
          state.stones += 8;
          comboNote += "【顺手偷得 +8灵石】";
        } else if (skId === "yuan_tide" || skId === "camel_oasis" || skId === "fox_soul") {
          eTile.trait = "wet";
          if (skId === "camel_oasis" || skId === "fox_soul") s.player.hp = Math.min(s.player.maxHp, s.player.hp + 12);
          comboNote += "【地形转湿】";
        } else if (skId === "turtle_quake" || skId === "hound_howl" || skId === "fox_mirror") {
          enemyDebuffHalf = true;
          if (skId === "hound_howl") s.player.shield += 10;
          if (skId === "fox_mirror") s.player.hp = Math.min(s.player.maxHp, s.player.hp + 10);
          comboNote += "【削敌威势】";
        } else if (skId === "hound_blaze" && (eTile.trait === "dry" || eTile.trait === "thunder")) {
          dmg += 10;
          comboNote += "【烈焰引爆 +10】";
        } else if (skId === "deer_sprint" || skId === "sq_flurry") {
          s.player.hp = Math.min(s.player.maxHp, s.player.hp + 8);
          if (skId === "deer_sprint") s.player.shield += 8;
        } else if (f.skill.elem === "wood") {
          s.player.hp = Math.min(s.player.maxHp, s.player.hp + 6);
          f.hp = Math.min(f.maxHp, f.hp + 6);
        } else if (f.skill.elem === "earth") {
          s.player.shield += 6;
        }

        s.enemy.hp = Math.max(0, s.enemy.hp - dmg);
        lines.push(f.name + "施放「" + f.skill.name + "」" + comboNote + "，打出 " + dmg + " 伤！");

        const realB = Engine.getBeast(state, f.uid);
        if (realB) {
          realB.mastery = Math.min(100, realB.mastery + 4);
          Engine.syncBeastSkills(realB);
          if (!f.overridden && !defied) realB.bond = Math.min(100, realB.bond + 2);
        }
      }

      // Dual-Beast Combo Payoff!
      if (duo && s.enemy.hp > 0) {
        s.enemy.hp = Math.max(0, s.enemy.hp - duo.bonusDmg);
        if (duo.bonusShield) s.player.shield += duo.bonusShield;
        s.lastPulse = "combo";
        Audio.play("combo");
        lines.push("🔥【" + duo.name + "！】两只灵兽默契呼应，再轰出 " + duo.bonusDmg + " 点连携绝杀！");
      }
    } else if (s.enemy.hp > 0 && !aliveFighters.length) {
      const solo = 9 + state.realm * 3 + enemyVulnerable;
      s.enemy.hp = Math.max(0, s.enemy.hp - solo);
      Audio.play("hit");
      lines.push("你独身欺近挥刃反击，斩落敌方 " + solo + " 点气血！");
    }

    // Check Victory
    if (s.enemy.hp <= 0) {
      s.ended = true;
      s.victory = true;
      Audio.play("bell");
      state.stones += s.enemyDef.rewardStones;
      state.qi += 22;
      if (s.enemyDef.rewardItem) Engine.addItem(state, s.enemyDef.rewardItem, 1);
      for (const f of s.fighters) {
        const rb = Engine.getBeast(state, f.uid);
        if (rb) {
          rb.hp = Math.max(8, f.hp);
          rb.mastery = Math.min(100, rb.mastery + 10);
          Engine.syncBeastSkills(rb);
        }
      }
      if (s.enemyDef.bountyId) {
        Engine.completeBounty(state, s.enemyDef.bountyId);
      }
      if (s.enemyDef.isHeist) {
        state.notoriety = (state.notoriety || 0) + 1;
        const lootId = Engine.hasItem(state, "mystery_egg") || state.sanctuary.egg ? "evo_scroll" : "mystery_egg";
        Engine.addItem(state, lootId, 1);
        window.SandboxEvents?.addGrudge(state, "black_market_hunters", "黑市赏金猎人", "你在西盐道黑吃黑掀了老鬼的摊子抢走秘宝");
        Engine.addNews(state, "【黑市悬赏通缉！】西盐道黑市老鬼遭人黑吃黑劫走重宝，悬赏众散修捉拿这名凶徒！");
        Engine.addChronicle(state, "黑市黑吃黑 · 悍然夺宝", "你不甘心被黑市漫天要价，直接立阵掀翻老鬼护卫抢走「" + Data.ITEMS[lootId].name + "」与大笔灵石，从此背上黑市通缉恶名！");
      }
      if (s.enemyDef.isSectTrial) {
        Engine.addChronicle(state, "栖雷宗试场扬名", "凭青帖登蓄雷石脊与外门首席斗法获胜，满场散修记住了你与灵兽的默契！");
      }
      if (window.SandboxEvents) {
        window.SandboxEvents.onCombatVictory(state, Engine, s.enemyDef);
      }
      lines.push("【大获全胜！】夺得 " + s.enemyDef.rewardStones + " 灵石、+22 真元" + (s.enemyDef.rewardItem ? "及「" + Data.ITEMS[s.enemyDef.rewardItem].name + "」！" : "！"));
      s.log = lines.concat(s.log).slice(0, 8);
      return s;
    }

    // 3. Enemy Turn
    if (enemyFrozen) {
      lines.push("寒冰水网死死困住" + s.enemy.name + "，它这一回合根本挣脱不开！");
    } else {
      let eDmg = enemyDebuffHalf ? Math.ceil(s.enemy.intentDmg * 0.5) : s.enemy.intentDmg;
      const hitPlayer = s.player.pos === s.enemy.intentTile;
      const hitBeasts = aliveFighters.filter((f) => f.pos === s.enemy.intentTile);

      if (!hitPlayer && !hitBeasts.length) {
        lines.push(s.enemy.name + "猛扑 [" + s.tiles[s.enemy.intentTile].name + "]，被你们灵巧走位躲了个空！");
      } else {
        if (hitPlayer) {
          const blocked = Math.min(s.player.shield, eDmg);
          s.player.shield -= blocked;
          const remain = eDmg - blocked;
          s.player.hp = Math.max(0, s.player.hp - remain);
          Audio.play("hit");
          lines.push(s.enemy.name + "重击 [" + s.tiles[s.enemy.intentTile].name + "]，你受创 " + remain + " 伤" + (blocked ? "（盾挡 " + blocked + "）" : "") + "！");
        }
        for (const hb of hitBeasts) {
          const bDmg = Math.max(3, eDmg - (hb.elem === "earth" ? 4 : 0));
          hb.hp = Math.max(0, hb.hp - bDmg);
          lines.push(hb.name + "在 [" + s.tiles[s.enemy.intentTile].name + "] 硬扛了 " + bDmg + " 点伤害！");
        }
      }
    }

    s.enemy.pos = Math.max(0, Math.min(4, s.enemy.pos + (s.turn % 2 === 0 ? -1 : 1)));

    if (s.player.hp <= 0) {
      s.ended = true;
      s.victory = false;
      Audio.play("alert");
      const lost = Math.min(state.stones, 8);
      state.stones -= lost;
      for (const f of s.fighters) {
        const rb = Engine.getBeast(state, f.uid);
        if (rb) rb.hp = Math.max(6, Math.round(rb.maxHp * 0.3));
      }
      lines.push("【暂避锋芒】伤势过重，你带着灵兽借地形脱身退回安全处（散落 " + lost + " 灵石）。");
    } else {
      s.turn += 1;
      planIntents(s);
    }

    s.log = lines.concat(s.log).slice(0, 8);
    return s;
  }

  window.SandboxCombat = {
    createCombatSession,
    switchFighterSkill,
    getCultivatorActions,
    getSynergyPreview,
    resolveTurn
  };
})();
