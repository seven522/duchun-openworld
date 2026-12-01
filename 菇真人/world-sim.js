(() => {
  "use strict";

  const D = window.GzrData;
  const S = window.GzrSystems;

  function createWorld(originId) {
    const origin = D.ORIGINS.find(o => o.id === originId) || D.ORIGINS[0];
    const guBag = origin.startGu.map(id => S.createGuInstance(id, { day: 1, hunger: 86 }));
    const equippedGu = guBag.slice(0, 5).map(g => g.uid);
    const items = Object.assign({
      rot_ash: 2, beast_blood: 1, bone_dust: 1, thunder_ash: 1, yin_dew: 1,
      clear_herb: 2, calm_powder: 1, wild_cage: 2
    }, origin.startItems || {});

    const pathogens = { rot: 0, blood: 0, bone: 0, thunder: 0, illusion: 0 };
    const daoMarks = { rot: 15, blood: 10, bone: 10, thunder: 10, illusion: 10 };
    let mutation = 0;
    if (origin.startPathogen) {
      pathogens[origin.startPathogen] = 1;
      daoMarks[origin.startPathogen] += 60;
      mutation += 12;
    }

    const state = {
      version: 2,
      originId: origin.id,
      originName: origin.name,
      rebirthCount: 0,
      difficulty: "normal",
      autoBattle: false,
      day: 1,
      shichenIdx: 3, // 卯时
      timeAccum: 0,
      speed: 1,
      rank: 1,
      aptitude: origin.aptitude,
      exp: 12,
      stones: origin.stones,
      rep: origin.rep || 0,
      infamy: origin.infamy || 0,
      mutation,
      corrosion: 4,
      hp: 130,
      pathogens,
      daoMarks,
      guBag,
      equippedGu,
      killerMoves: [],
      rareHerbs: Object.assign({}, origin.startHerbs || { rot_spore_cap: 1 }),
      habitats: null,
      items,
      recipes: (origin.startRecipes || []).slice(),
      defeatedBosses: {},
      readSteles: {},
      npcActs: {},
      onboardingClaimed: {},
      flags: {
        luredOnce: false,
        fedOnce: false,
        inoculatedOnce: Boolean(origin.startPathogen),
        composedKillerOnce: false,
        usedKillerInBattle: false,
        refinedOnce: false,
        endingUnlocked: null
      },
      stats: {
        battlesWon: 0,
        caravansRobbed: 0,
        contestsSchemed: 0,
        refinedSuccess: 0,
        mutatedBorn: 0,
        expeditionsCleared: 0
      },
      player: {
        x: 630,
        y: 1855,
        tx: 630,
        ty: 1855,
        vx: 0,
        vy: 0
      },
      harvestCd: {},
      roamers: [],
      caravans: [],
      contests: [],
      chronicle: [
        `第1日 · 以【${origin.name}】苏醒于腐沼湿林。凡有稀世奇菇处，必招各式病菌——以菇引菌，病菌入体方成大道！`
      ],
      _upkeepAccum: 0,
      _bountyCd: 0
    };

    S.ensureHabitats(state);
    const pStats = S.calcPlayerStats(state);
    state.hp = pStats.maxHp;

    spawnWorldEntities(state);
    spawnContest(state, "rot_mire");
    return state;
  }

  function spawnContest(state, preferRegion) {
    state.contests = (state.contests || []).filter(c => !c.resolved && (c.expireDay || 999) >= state.day);
    if (state.contests.length >= 2) return null;
    const unlockedRegs = D.REGIONS.filter(r => state.rank >= r.reqRank).map(r => r.id);
    const pool = D.CONTEST_TEMPLATES.filter(t =>
      unlockedRegs.includes(t.region) &&
      (!preferRegion || t.region === preferRegion) &&
      !state.contests.some(c => c.tplId === t.id)
    );
    const tpl = pool[Math.floor(Math.random() * pool.length)] ||
      D.CONTEST_TEMPLATES.find(t => unlockedRegs.includes(t.region) && !state.contests.some(c => c.tplId === t.id));
    if (!tpl) return null;
    const reg = D.REGIONS.find(r => r.id === tpl.region);
    const ang = 0.85 + Math.random() * 4.5;
    const rad = reg.radius ? 210 : 285;
    const x = S.clamp(reg.center.x + Math.cos(ang) * rad, 220, D.MAP_W - 220);
    const y = S.clamp(reg.center.y + Math.sin(ang) * rad, 220, D.MAP_H - 220);
    const inst = {
      uid: S.uid("cnt"),
      tplId: tpl.id,
      region: tpl.region,
      rank: tpl.rank,
      path: tpl.path,
      title: tpl.title,
      x, y,
      expireDay: state.day + 5,
      resolved: false
    };
    state.contests.push(inst);
    return inst;
  }

  function addChronicle(state, text) {
    state.chronicle = state.chronicle || [];
    state.chronicle.unshift(`第${state.day}日 · ${text}`);
    if (state.chronicle.length > 48) state.chronicle.length = 48;
  }

  function spawnWorldEntities(state) {
    state.roamers = [];
    D.REGIONS.forEach(reg => {
      const pool = D.WILD_ENEMIES.filter(w => w.region === reg.id);
      if (!pool.length) return;
      const count = reg.id === "mother_abyss" ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const tpl = pool[i % pool.length];
        const ang = (i * 1.7 + 0.6);
        const rad = reg.id === "mother_abyss" ? 190 : 260 + (i % 2) * 140;
        const x = S.clamp(reg.center.x + Math.cos(ang) * rad, 180, D.MAP_W - 180);
        const y = S.clamp(reg.center.y + Math.sin(ang) * rad, 180, D.MAP_H - 180);
        state.roamers.push({
          uid: S.uid("roam"),
          enemyId: tpl.id,
          region: reg.id,
          name: tpl.name,
          rank: tpl.rank,
          path: tpl.path,
          isCultivator: Boolean(tpl.isCultivator),
          x, y, homeX: x, homeY: y,
          tx: x, ty: y,
          wait: Math.random() * 2
        });
      }
    });

    // 3 支在五域行走的菌材商队（可合法交易，也可魔道劫杀夺菇！）
    state.caravans = [
      { uid: "car_1", name: "青菌运材商队", rank: 1, region: "rot_mire", x: 920, y: 1760, route: [{ x: 580, y: 1850 }, { x: 1180, y: 1620 }, { x: 920, y: 2020 }], idx: 0, hp: 260, atk: 24, lootStones: 95, lootItem: "mire_mud", lootGu: "blood_speck" },
      { uid: "car_2", name: "鬼市走私菌队", rank: 2, region: "bone_pine", x: 900, y: 650, route: [{ x: 640, y: 700 }, { x: 1180, y: 500 }, { x: 960, y: 860 }], idx: 0, hp: 540, atk: 48, lootStones: 185, lootItem: "rock_marrow", lootGu: "iron_bone_cap" },
      { uid: "car_3", name: "盐漠运血豪商", rank: 3, region: "blood_salt", x: 2680, y: 1700, route: [{ x: 2640, y: 1860 }, { x: 2360, y: 1560 }, { x: 2980, y: 1580 }], idx: 0, hp: 1080, atk: 84, lootStones: 360, lootItem: "five_poison_sap", lootGu: "plague_matriarch" }
    ];
  }

  function getTide(state) {
    return D.TIDES[Math.floor((state.day - 1) / 5) % D.TIDES.length];
  }

  function isRegionUnlocked(state, regionId) {
    const reg = D.REGIONS.find(r => r.id === regionId);
    return !reg || state.rank >= reg.reqRank;
  }

  function stepWorld(state, dt, keys) {
    const events = [];
    const speedMult = state.speed || 0;
    if (speedMult <= 0) return events;

    const simDt = Math.min(0.1, dt) * speedMult;
    const pStats = S.calcPlayerStats(state);
    const moveSpd = (178 * ((state.pathogens.bone || 0) >= 2 ? 0.94 : 1.0));

    // WASD / 方向键 或 鼠标点击寻路
    let dx = 0, dy = 0;
    if (keys) {
      if (keys.w || keys.ArrowUp) dy -= 1;
      if (keys.s || keys.ArrowDown) dy += 1;
      if (keys.a || keys.ArrowLeft) dx -= 1;
      if (keys.d || keys.ArrowRight) dx += 1;
    }
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      state.player.tx = state.player.x + dx * 40;
      state.player.ty = state.player.y + dy * 40;
    } else {
      const toX = state.player.tx - state.player.x;
      const toY = state.player.ty - state.player.y;
      const dist = Math.hypot(toX, toY);
      if (dist > 6) {
        dx = toX / dist;
        dy = toY / dist;
      }
    }

    if (dx !== 0 || dy !== 0) {
      const nx = S.clamp(state.player.x + dx * moveSpd * simDt, 60, D.MAP_W - 60);
      const ny = S.clamp(state.player.y + dy * moveSpd * simDt, 60, D.MAP_H - 60);
      const targetReg = S.getRegionAt(nx, ny);
      if (isRegionUnlocked(state, targetReg.id)) {
        state.player.x = nx;
        state.player.y = ny;
      } else {
        state.player.tx = state.player.x;
        state.player.ty = state.player.y;
        if (!state._lastLockWarn || Date.now() - state._lastLockWarn > 2500) {
          state._lastLockWarn = Date.now();
          events.push({ type: "toast", text: `界障阻隔！需突破【${S.getRankDef(targetReg.reqRank).name}】方可踏入${targetReg.short}！` });
        }
      }
    }

    // 野外游荡菌兽与商队移动
    for (const r of state.roamers) {
      if (r.respawn && r.respawn > 0) {
        r.respawn -= simDt;
        continue;
      }
      if (r.wait > 0) {
        r.wait -= simDt;
        continue;
      }
      const d = Math.hypot(r.tx - r.x, r.ty - r.y);
      if (d < 8) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 50 + Math.random() * 140;
        r.tx = S.clamp(r.homeX + Math.cos(ang) * rad, 120, D.MAP_W - 120);
        r.ty = S.clamp(r.homeY + Math.sin(ang) * rad, 120, D.MAP_H - 120);
        r.wait = 1.2 + Math.random() * 2.2;
      } else {
        r.x += ((r.tx - r.x) / d) * 38 * simDt;
        r.y += ((r.ty - r.y) / d) * 38 * simDt;
      }
    }

    for (const c of state.caravans) {
      if (c.respawn && c.respawn > 0) {
        c.respawn -= simDt;
        continue;
      }
      const pt = c.route[c.idx % c.route.length];
      const d = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (d < 10) {
        c.idx = (c.idx + 1) % c.route.length;
      } else {
        c.x += ((pt.x - c.x) / d) * 52 * simDt;
        c.y += ((pt.y - c.y) / d) * 52 * simDt;
      }
    }

    // 采集点冷却恢复
    for (const k of Object.keys(state.harvestCd || {})) {
      state.harvestCd[k] = Math.max(0, state.harvestCd[k] - simDt);
    }

    // 时间与时辰流逝（每 4.5 秒过一个时辰，12 时辰 = 1 日）
    state.timeAccum += simDt;
    if (state.timeAccum >= 4.5) {
      state.timeAccum -= 4.5;
      state.shichenIdx++;
      // 自然微回血与微降菌蚀
      state.hp = Math.min(pStats.maxHp, state.hp + Math.round(pStats.maxHp * 0.03));
      state.corrosion = Math.max(0, (state.corrosion || 0) - 1);

      if (state.shichenIdx >= 12) {
        state.shichenIdx = 0;
        state.day++;
        const upkeepMsgs = S.tickUpkeep(state, 1);
        upkeepMsgs.forEach(m => {
          addChronicle(state, m);
          events.push({ type: "toast", text: m });
        });

        // 每隔 2~3 日刷新大世界「螳螂捕蝉」动态奇遇
        if (state.day % 2 === 0 || !(state.contests && state.contests.some(c => !c.resolved))) {
          const spawned = spawnContest(state);
          if (spawned) {
            const reg = D.REGIONS.find(r => r.id === spawned.region);
            const msg = `【动态奇遇】${reg ? reg.short : "荒野"}爆发「${spawned.title}」！可速往螳螂捕蝉！`;
            addChronicle(state, msg);
            events.push({ type: "toast", text: msg });
          }
        }

        // 高恶名/高显性菌相在正道域触发正道执法追杀！
        state._bountyCd = Math.max(0, (state._bountyCd || 0) - 1);
        const curReg = S.getRegionAt(state.player.x, state.player.y);
        if (state._bountyCd <= 0 && (state.infamy >= 42 || pStats.visibleMutation >= 58) && (curReg.id === "rot_mire" || curReg.id === "thunder_ridge")) {
          if (Math.random() < 0.42) {
            state._bountyCd = 4;
            events.push({ type: "bounty_ambush", region: curReg });
          }
        }
      }
    }

    return events;
  }

  function getShopInventory(landmark, state) {
    const tide = getTide(state);
    const stats = S.calcPlayerStats(state);
    const isRighteous = landmark.type === "righteous_town";
    const isBlack = landmark.type === "black_market" || landmark.type === "auction_hub";

    // 价格倍率：寒门重活黑市 -10%，高恶名黑市 -10%，高显性菌相正道 +30% 盘查加价！
    let priceFactor = 1.0;
    let statusNote = "";
    if (isRighteous && stats.visibleMutation >= 45) {
      priceFactor = 1.32;
      statusNote = "⚠ 你显性菌相深重且未以【伪肤菇】遮掩，正道坊市盘查加价 +32%！";
    } else if (isBlack) {
      if (state.originId === "reborn_c") priceFactor -= 0.10;
      if ((state.infamy || 0) >= 30) {
        priceFactor -= 0.10;
        statusNote = "☠ 魔名震慑鬼市！黑市商贩对你额外让利 -10%！";
      }
    }

    const itemMap = {
      town_qingshan: ["rot_ash", "beast_blood", "bone_dust", "thunder_ash", "yin_dew", "clear_herb", "calm_powder", "wild_cage", "spore_bomb", "mire_mud"],
      town_bone_market: ["bone_dust", "rock_marrow", "thunder_ash", "yin_dew", "blood_plasma", "mire_mud", "calm_powder", "wild_cage", "spirit_marrow", "spore_bomb"],
      town_blood_auction: ["beast_blood", "blood_plasma", "mire_mud", "rock_marrow", "violet_ash", "ghost_spore", "calm_powder", "spirit_marrow", "five_poison_sap"],
      town_thunder_sect: ["thunder_ash", "violet_ash", "ghost_spore", "clear_herb", "calm_powder", "spirit_marrow", "five_poison_sap", "ancient_marrow"],
      town_abyss_camp: ["five_poison_sap", "ancient_marrow", "mother_ichor", "calm_powder", "blood_plasma", "violet_ash", "ghost_spore"]
    };

    const guMap = {
      town_qingshan: ["toxic_umbrella", "blood_speck", "bone_lichen", "volt_thread", "mist_spore", "skin_veil"],
      town_bone_market: ["blood_speck", "bone_lichen", "volt_thread", "iron_bone_cap", "decoy_cocoon", "corrode_cap"],
      town_blood_auction: ["leech_crimson", "shock_umbrella", "essence_mother", "plague_matriarch", "bone_king_cap"],
      town_thunder_sect: ["shock_umbrella", "essence_mother", "abyss_volt_web", "thousand_face_cap"],
      town_abyss_camp: ["abyss_rot_cap", "asura_blood_cap", "sky_volt_brain", "nightmare_cap"]
    };

    const recMap = {
      town_qingshan: ["rec_corrode_cap", "rec_iron_bone_cap", "rec_decoy_cocoon", "rec_essence_mother"],
      town_bone_market: ["rec_leech_crimson", "rec_shock_umbrella", "rec_bone_king_cap", "rec_plague_matriarch", "rec_blood_skull_cap"],
      town_blood_auction: ["rec_blood_skull_cap", "rec_abyss_volt_web", "rec_thousand_face_cap", "rec_asura_blood_cap"],
      town_thunder_sect: ["rec_abyss_volt_web", "rec_sky_volt_brain", "rec_nightmare_cap", "rec_abyss_rot_cap"],
      town_abyss_camp: ["rec_hundred_plague_cap", "rec_immortal_bone_cap", "rec_spring_autumn_cap", "rec_mother_hive_cap"]
    };

    const items = (itemMap[landmark.id] || itemMap.town_qingshan).map(id => {
      const it = D.ITEMS[id];
      const tideMod = (tide.priceMod && tide.priceMod[id]) || 1.0;
      return { id, item: it, price: Math.max(4, Math.round(it.price * tideMod * priceFactor)), tideMod };
    });

    const gus = (guMap[landmark.id] || []).map(id => {
      const tpl = D.MUSHROOMS[id];
      return { id, tpl, price: Math.round(tpl.price * priceFactor) };
    });

    const recipes = (recMap[landmark.id] || [])
      .filter(rid => !state.recipes.includes(rid))
      .map(rid => {
        const rec = D.REFINE_RECIPES.find(r => r.id === rid);
        const out = D.MUSHROOMS[rec.outId];
        return { id: rid, rec, out, price: Math.round((45 + out.rank * 55) * priceFactor) };
      });

    const herbMap = {
      town_qingshan: ["rot_spore_cap", "blood_moss_cap", "bone_bark_cap"],
      town_bone_market: ["bone_bark_cap", "volt_twig_cap", "mist_bell_cap", "rot_spore_cap"],
      town_blood_auction: ["plague_lotus_cap", "blood_moss_cap", "mist_bell_cap", "volt_twig_cap"],
      town_thunder_sect: ["thunder_crown_cap", "volt_twig_cap", "plague_lotus_cap"],
      town_abyss_camp: ["primordial_mother_cap", "thunder_crown_cap", "plague_lotus_cap"]
    };

    const herbs = (herbMap[landmark.id] || herbMap.town_qingshan).map(id => {
      const h = D.RARE_HERBS[id];
      return { id, herb: h, price: Math.round(h.price * priceFactor) };
    });

    return { items, herbs, gus, recipes, priceFactor, statusNote, sellRate: isBlack ? 0.72 : 0.58 };
  }

  function harvestNode(state, nodeId) {
    const node = D.HARVEST_NODES.find(n => n.id === nodeId);
    if (!node) return { ok: false, msg: "采集点不存在。" };
    if ((state.harvestCd[nodeId] || 0) > 0) {
      return { ok: false, msg: `【${node.name}】菌丝尚在再生（剩余 ${Math.ceil(state.harvestCd[nodeId])} 秒）。` };
    }
    const qty = node.qty[0] + Math.floor(Math.random() * (node.qty[1] - node.qty[0] + 1));
    state.items[node.item] = (state.items[node.item] || 0) + qty;
    let extraText = "";
    if (node.bonusItem && Math.random() < 0.35) {
      state.items[node.bonusItem] = (state.items[node.bonusItem] || 0) + 1;
      extraText += `，掘出【${D.ITEMS[node.bonusItem].name}】×1`;
    }
    // 野外菌点核心产出：52% 概率采获当地【稀世奇菇植物】，用来散发孢香诱捕各式病菌！
    if (Math.random() < 0.52) {
      const regHerbs = Object.values(D.RARE_HERBS).filter(h => h.region === node.region);
      const pick = regHerbs[Math.floor(Math.random() * regHerbs.length)] || D.RARE_HERBS.rot_spore_cap;
      S.ensureRareHerbs(state)[pick.id] = (state.rareHerbs[pick.id] || 0) + 1;
      extraText += `，并采得稀有奇植【${pick.name}】×1（可用于以菇引菌）`;
    }
    state.harvestCd[nodeId] = 28;
    state.exp += 8;
    return { ok: true, msg: `于【${node.name}】采得【${D.ITEMS[node.item].name}】×${qty}${extraText}！` };
  }

  function generateAuctionLots(state) {
    const unlearned = D.REFINE_RECIPES.filter(r => !state.recipes.includes(r.id) && D.MUSHROOMS[r.outId].rank <= Math.min(6, state.rank + 2));
    const lots = [];
    // Lot 1: 高阶或稀缺菇
    const guPool = Object.values(D.MUSHROOMS).filter(m => !m.mutated && m.rank >= Math.min(2, state.rank) && m.rank <= Math.min(5, state.rank + 1));
    const g1 = guPool[Math.floor(Math.random() * guPool.length)] || D.MUSHROOMS.corrode_cap;
    lots.push({ id: "lot_gu", kind: "gu", refId: g1.id, name: `${g1.rank}转【${g1.name}】（极品）`, desc: g1.desc, bid: Math.round(g1.price * 0.9), step: Math.max(20, Math.round(g1.price * 0.14)), rivalMax: Math.round(g1.price * 1.45), sold: false });

    // Lot 2: 残方
    if (unlearned.length) {
      const rec = unlearned[Math.floor(Math.random() * unlearned.length)];
      const out = D.MUSHROOMS[rec.outId];
      const base = 70 + out.rank * 65;
      lots.push({ id: "lot_rec", kind: "recipe", refId: rec.id, name: `残方 · 【${out.name}】`, desc: rec.desc, bid: base, step: 25, rivalMax: Math.round(base * 1.55), sold: false });
    }

    // Lot 3: 洗窍/珍稀触媒
    const rareItem = state.rank >= 3 ? "mother_ichor" : "five_poison_sap";
    const it = D.ITEMS[rareItem];
    lots.push({ id: "lot_item", kind: "item", refId: rareItem, qty: 1, name: `压轴珍材 · 【${it.name}】`, desc: it.desc, bid: Math.round(it.price * 0.85), step: 30, rivalMax: Math.round(it.price * 1.45), sold: false });

    return lots;
  }

  window.GzrWorld = {
    createWorld, addChronicle, spawnContest, getTide, isRegionUnlocked, stepWorld,
    getShopInventory, harvestNode, generateAuctionLots
  };
})();
