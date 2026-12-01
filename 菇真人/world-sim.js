(() => {
  "use strict";

  const D = window.GzrData;
  const S = window.GzrSystems;

  function createWorld(originId) {
    const origin = D.ORIGINS.find(o => o.id === originId) || D.ORIGINS[0];
    const guBag = origin.startGu.map((id, idx) => S.createGuInstance(id, { day: 1, hunger: 86, isVital: idx === 0 }));
    const equippedGu = guBag.slice(0, 3).map(g => g.uid);
    const items = Object.assign({
      rot_ash: 2, beast_blood: 1, bone_dust: 1, thunder_ash: 1, yin_dew: 1,
      clear_herb: 2, calm_powder: 1, wild_cage: 2
    }, origin.startItems || {});

    const state = {
      version: 3,
      originId: origin.id,
      originName: origin.name,
      rebirthCount: 0,
      difficulty: "normal",
      autoBattle: false,
      fastBattle: false,
      autoFeed: true,
      day: 1,
      shichenIdx: 3,
      timeAccum: 0,
      speed: 1,
      rank: 1,
      aptitude: origin.aptitude,
      wallProgress: 12,
      relicCapBoost: 0,
      dewCapBoost: 0,
      breakTenacity: 0,
      stones: origin.stones,
      rep: origin.rep || 0,
      infamy: origin.infamy || 0,
      mutation: 0,
      corrosion: 4,
      hp: 122,
      pathogens: { rot: 0, blood: 0, bone: 0, thunder: 0, illusion: 0 },
      organs: {},
      daoMarks: { rot: 15, blood: 10, bone: 10, thunder: 10, illusion: 10 },
      guBag,
      equippedGu,
      equippedFunc: [],
      killerMoves: [],
      herbStash: [],
      rareHerbs: {},
      drawPity: 0,
      discoveredReactions: [],
      discoveredSignatures: [],
      clearedTrials: {},
      claimedHazards: {},
      bloodSprouts: [],
      pendingBloodSites: [],
      bloodDebt: null,
      habitats: null,
      items,
      recipes: (origin.startRecipes || []).slice(),
      defeatedBosses: {},
      readSteles: {},
      npcActs: {},
      story: { completed: {}, flags: {}, heavenCutCount: 0, chosenLog: {} },
      onboardingClaimed: {},
      flags: {
        drawnOnce: false,
        luredOnce: false,
        fedOnce: false,
        brokeCeilingOnce: false,
        fusedOrganOnce: false,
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
      player: { x: 630, y: 1855, tx: 630, ty: 1855, vx: 0, vy: 0 },
      harvestCd: {},
      roamers: [],
      caravans: [],
      contests: [],
      chronicle: [
        `第1日 · 以【${origin.name}】苏醒于腐沼湿林。稀菇带保鲜期、窍壁有天花板——快用随身新鲜奇菇散香抽菌，自己摸出独门菌道体系！`
      ],
      _upkeepAccum: 0,
      _bountyCd: 0,
      _hazardTick: 0
    };

    for (const [hid, qty] of Object.entries(origin.startHerbs || { rot_spore_cap: 1 })) {
      S.addHerb(state, hid, qty);
    }
    S.ensureHabitats(state);
    const pStats = S.calcPlayerStats(state);
    state.hp = pStats.maxHp;

    spawnWorldEntities(state);
    spawnContest(state, "rot_mire");
    spawnAncientSprout(state, "rot_mire");
    return state;
  }

  function addChronicle(state, text) {
    state.chronicle = state.chronicle || [];
    state.chronicle.unshift(`第${state.day}日 · ${text}`);
    if (state.chronicle.length > 48) state.chronicle.length = 48;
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
      uid: S.uid("cnt"), tplId: tpl.id, region: tpl.region, rank: tpl.rank, path: tpl.path,
      title: tpl.title, x, y, expireDay: state.day + 5, resolved: false
    };
    state.contests.push(inst);
    return inst;
  }

  // 血沃生奇菇：恶战染血处 2 日后长出野生新鲜奇菇！
  function markBloodGround(state, x, y, regionId) {
    state.pendingBloodSites = state.pendingBloodSites || [];
    const regHerbs = Object.values(D.RARE_HERBS).filter(h => h.region === regionId);
    const pick = regHerbs[Math.floor(Math.random() * regHerbs.length)] || D.RARE_HERBS.rot_spore_cap;
    state.pendingBloodSites.push({
      x: S.clamp(x + (Math.random() - 0.5) * 60, 180, D.MAP_W - 180),
      y: S.clamp(y + (Math.random() - 0.5) * 60, 180, D.MAP_H - 180),
      region: regionId,
      herbId: pick.id,
      sproutDay: state.day + 2
    });
    if (state.pendingBloodSites.length > 6) state.pendingBloodSites.shift();
  }

  function spawnAncientSprout(state, preferRegion) {
    state.bloodSprouts = (state.bloodSprouts || []).filter(s => !s.picked && (s.expireDay || 999) >= state.day);
    if (state.bloodSprouts.filter(s => s.isAncient).length >= 1) return null;
    const regId = preferRegion || D.REGIONS.filter(r => state.rank >= r.reqRank).slice(-1)[0]?.id || "rot_mire";
    const bossLm = D.LANDMARKS.find(l => l.region === regId && l.type === "boss");
    const regHerbs = Object.values(D.RARE_HERBS).filter(h => h.region === regId);
    const pick = regHerbs[Math.floor(Math.random() * regHerbs.length)] || D.RARE_HERBS.rot_spore_cap;
    const bx = bossLm ? bossLm.x + 88 : 1180;
    const by = bossLm ? bossLm.y - 68 : 1960;
    const sp = {
      uid: S.uid("anc"), herbId: pick.id, name: `千年老菇 · ${pick.name}`,
      x: S.clamp(bx, 180, D.MAP_W - 180), y: S.clamp(by, 180, D.MAP_H - 180),
      region: regId, isAncient: true, expireDay: state.day + 6, picked: false
    };
    state.bloodSprouts.push(sp);
    return sp;
  }

  function pickBloodSprout(state, sproutUid) {
    const sp = (state.bloodSprouts || []).find(s => s.uid === sproutUid && !s.picked);
    if (!sp) return { ok: false, msg: "此奇菇已枯萎或被人抢先摘走。" };
    sp.picked = true;
    const herb = D.RARE_HERBS[sp.herbId];
    const caps = S.getActiveFuncCapabilities(state);
    // 偷千年老菇：未配伪肤菇有 30% 概率惊动巡逻野怪！
    const alerted = sp.isAncient && !caps.hasVeil && Math.random() < 0.30;
    S.addHerb(state, sp.herbId, 1, { quality: sp.isAncient ? "ancient" : "normal" });
    return {
      ok: true,
      alerted,
      herb,
      isAncient: sp.isAncient,
      msg: sp.isAncient
        ? `惊险偷采【千年老菇 · ${herb.name}】！（拿去散香抽菌保底极品/异种起步！）${alerted ? " ⚠ 惊动巢穴护卫！" : ""}`
        : `于染血腐土采获新鲜【${herb.name}】×1！`
    };
  }

  function claimHazardTreasure(state, hzId) {
    const hz = D.HAZARD_ZONES.find(h => h.id === hzId);
    if (!hz) return { ok: false, msg: "未知险地。" };
    const caps = S.getActiveFuncCapabilities(state);
    if (!caps[hz.reqFunc]) {
      return { ok: false, msg: `地貌险峻无法深入！需在机能槽装配【${hz.reqLabel}】方可探取【${hz.treasureName}】！` };
    }
    state.claimedHazards = state.claimedHazards || {};
    const nextDay = state.claimedHazards[hz.id] || 0;
    if (state.day < nextDay) {
      return { ok: false, msg: `【${hz.treasureName}】尚在孕育（第 ${nextDay} 日后再生）。` };
    }
    state.claimedHazards[hz.id] = state.day + 8;
    state.stones += hz.stones;
    S.addHerb(state, hz.herbId, 1, { quality: "ancient" });
    let extra = "";
    if (hz.relicId && D.ITEMS[hz.relicId]) {
      state.items[hz.relicId] = (state.items[hz.relicId] || 0) + 1;
      extra = `、破壁至宝【${D.ITEMS[hz.relicId].name}】×1`;
    }
    addChronicle(state, `凭【${hz.reqLabel}】勇闯${hz.name}，夺得【千年·${D.RARE_HERBS[hz.herbId].name}】${extra}与 ${hz.stones} 元石！`);
    return { ok: true, msg: `成功探取【${hz.treasureName}】！获 ${hz.stones} 元石、【千年·${D.RARE_HERBS[hz.herbId].name}】${extra}！` };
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
          uid: S.uid("roam"), enemyId: tpl.id, region: reg.id, name: tpl.name, rank: tpl.rank,
          path: tpl.path, isCultivator: Boolean(tpl.isCultivator),
          x, y, homeX: x, homeY: y, tx: x, ty: y, wait: Math.random() * 2
        });
      }
    });

    state.caravans = [
      { uid: "car_1", name: "青菌运材商队", rank: 1, region: "rot_mire", x: 920, y: 1760, route: [{ x: 580, y: 1850 }, { x: 1180, y: 1620 }, { x: 920, y: 2020 }], idx: 0, hp: 135, atk: 17, maxEssence: 58, turnRegen: 12, lootStones: 88, lootItem: "mire_mud", lootHerb: "rot_spore_cap", lootGu: "wind_spore_gu" },
      { uid: "car_2", name: "鬼市走私菌队", rank: 2, region: "bone_pine", x: 900, y: 650, route: [{ x: 640, y: 700 }, { x: 1180, y: 500 }, { x: 960, y: 860 }], idx: 0, hp: 275, atk: 27, maxEssence: 92, turnRegen: 16, lootStones: 175, lootItem: "rock_marrow", lootHerb: "volt_twig_cap", lootGu: "bone_wing_gu" },
      { uid: "car_3", name: "盐漠运血豪商", rank: 3, region: "blood_salt", x: 2680, y: 1700, route: [{ x: 2640, y: 1860 }, { x: 2360, y: 1560 }, { x: 2980, y: 1580 }], idx: 0, hp: 480, atk: 45, maxEssence: 130, turnRegen: 21, lootStones: 340, lootItem: "five_poison_sap", lootHerb: "plague_lotus_cap", lootGu: "cold_fire_gu" }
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
    const caps = pStats.funcCaps;
    const moveSpd = 178 * (caps.moveMult || 1.0);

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
      if (dist > 6) { dx = toX / dist; dy = toY / dist; }
    }

    if (dx !== 0 || dy !== 0) {
      const nx = S.clamp(state.player.x + dx * moveSpd * simDt, 60, D.MAP_W - 60);
      const ny = S.clamp(state.player.y + dy * moveSpd * simDt, 60, D.MAP_H - 60);
      const targetReg = S.getRegionAt(nx, ny);
      // 校验高山绝崖与沉渊暗河硬地形屏障！
      let blockedHazard = null;
      for (const hz of D.HAZARD_ZONES) {
        if ((hz.type === "cliff" || hz.type === "dive") && !caps[hz.reqFunc]) {
          if (Math.hypot(nx - hz.x, ny - hz.y) < hz.radius * 0.72) {
            blockedHazard = hz;
            break;
          }
        }
      }
      if (!isRegionUnlocked(state, targetReg.id)) {
        state.player.tx = state.player.x;
        state.player.ty = state.player.y;
        if (!state._lastLockWarn || Date.now() - state._lastLockWarn > 2500) {
          state._lastLockWarn = Date.now();
          events.push({ type: "toast", text: `界障阻隔！需晋升【${S.getRankDef(targetReg.reqRank).name}】方可踏入${targetReg.short}！` });
        }
      } else if (blockedHazard) {
        state.player.tx = state.player.x;
        state.player.ty = state.player.y;
        if (!state._lastLockWarn || Date.now() - state._lastLockWarn > 2400) {
          state._lastLockWarn = Date.now();
          events.push({ type: "toast", text: `${blockedHazard.name}阻路！需在机能槽装配【${blockedHazard.reqLabel}】方可闯入！` });
        }
      } else {
        state.player.x = nx;
        state.player.y = ny;
      }
    }

    // 绝毒浓瘴 & 地火焦缝环境持续伤害（无防毒/防火机能菌时！）
    state._hazardTick = (state._hazardTick || 0) + simDt;
    if (state._hazardTick >= 1.6) {
      state._hazardTick = 0;
      for (const hz of D.HAZARD_ZONES) {
        if ((hz.type === "poison" || hz.type === "fire") && !caps[hz.reqFunc]) {
          if (Math.hypot(state.player.x - hz.x, state.player.y - hz.y) < hz.radius * 0.85) {
            const dmg = Math.max(5, Math.round(pStats.maxHp * 0.06));
            state.hp = Math.max(1, state.hp - dmg);
            if (hz.type === "poison") state.corrosion = S.clamp((state.corrosion || 0) + 5, 0, 95);
            events.push({ type: "toast", text: `${hz.name}侵袭！气血 -${dmg}（装【${hz.reqLabel}】可完全免疫）` });
          }
        }
      }
    }

    for (const r of state.roamers) {
      if (r.respawn && r.respawn > 0) { r.respawn -= simDt; continue; }
      if (r.wait > 0) { r.wait -= simDt; continue; }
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
      if (c.respawn && c.respawn > 0) { c.respawn -= simDt; continue; }
      const pt = c.route[c.idx % c.route.length];
      const d = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (d < 10) c.idx = (c.idx + 1) % c.route.length;
      else { c.x += ((pt.x - c.x) / d) * 52 * simDt; c.y += ((pt.y - c.y) / d) * 52 * simDt; }
    }

    for (const k of Object.keys(state.harvestCd || {})) {
      state.harvestCd[k] = Math.max(0, state.harvestCd[k] - simDt);
    }

    state.timeAccum += simDt;
    if (state.timeAccum >= 4.5) {
      state.timeAccum -= 4.5;
      state.shichenIdx++;
      state.hp = Math.min(pStats.maxHp, state.hp + Math.round(pStats.maxHp * 0.03));
      state.corrosion = Math.max(0, (state.corrosion || 0) - 1);

      if (state.shichenIdx >= 12) {
        state.shichenIdx = 0;
        state.day++;
        const upkeepMsgs = S.tickUpkeep(state, 1);
        upkeepMsgs.forEach(m => { addChronicle(state, m); events.push({ type: "toast", text: m }); });

        // 血沃生奇菇发芽！
        const pending = state.pendingBloodSites || [];
        for (let i = pending.length - 1; i >= 0; i--) {
          if (state.day >= pending[i].sproutDay) {
            const site = pending.splice(i, 1)[0];
            const herb = D.RARE_HERBS[site.herbId];
            state.bloodSprouts = state.bloodSprouts || [];
            state.bloodSprouts.push({
              uid: S.uid("bld"), herbId: site.herbId, name: `血沃新菇 · ${herb.name}`,
              x: site.x, y: site.y, region: site.region, isAncient: false, expireDay: state.day + 4, picked: false
            });
            const msg = `【血沃生奇菇】昔日染血之处绽放出新鲜【${herb.name}】，速往采摘！`;
            addChronicle(state, msg);
            events.push({ type: "toast", text: msg });
          }
        }
        if (state.day % 5 === 0) spawnAncientSprout(state);

        // 螳螂捕蝉奇遇刷新 + 过期被仇家抢先播报
        for (const c of (state.contests || [])) {
          if (!c.resolved && (c.expireDay || 999) < state.day) {
            c.resolved = true;
            const rival = ["古月寒", "血屠子", "纪清霜"][state.day % 3];
            addChronicle(state, `【失之交臂】${rival}抢先一步截走了「${c.title}」的稀菇机缘！`);
          }
        }
        if (state.day % 2 === 0 || !(state.contests && state.contests.some(c => !c.resolved))) {
          const spawned = spawnContest(state);
          if (spawned) {
            const reg = D.REGIONS.find(r => r.id === spawned.region);
            const msg = `【动态奇遇】${reg ? reg.short : "荒野"}爆发「${spawned.title}」！可速往螳螂捕蝉！`;
            addChronicle(state, msg);
            events.push({ type: "toast", text: msg });
          }
        }

        // 鬼市血债契逾期追杀！
        if (state.bloodDebt && state.day > state.bloodDebt.dueDay) {
          state.bloodDebt.dueDay = state.day + 3;
          events.push({ type: "debt_hunter" });
        }

        // 高恶名/高显性菌相触发正道围剿
        state._bountyCd = Math.max(0, (state._bountyCd || 0) - 1);
        const curReg = S.getRegionAt(state.player.x, state.player.y);
        if (state._bountyCd <= 0 && (state.infamy >= 42 || pStats.visibleMutation >= 58) && (curReg.id === "rot_mire" || curReg.id === "thunder_ridge")) {
          if (Math.random() < 0.40) {
            state._bountyCd = 4;
            events.push({ type: "bounty_ambush", region: curReg });
          }
        }
      }
    }
    return events;
  }

  // 跨域新鲜稀菇跑商收购价（非产地卖新鲜奇菇最高 165% 暴利，萎蔫暴跌至 60%！）
  function getHerbSellPrice(herbId, freshState, landmark, state) {
    const herb = D.RARE_HERBS[herbId];
    if (!herb) return 10;
    const isForeign = landmark && landmark.region !== herb.region;
    const freshMult = freshState === "fresh" ? (isForeign ? 1.65 : 1.05) : 0.60;
    const isBlack = landmark && (landmark.type === "black_market" || landmark.type === "auction_hub");
    return Math.max(8, Math.round(herb.price * freshMult * (isBlack ? 1.08 : 0.96)));
  }

  function getShopInventory(landmark, state) {
    const tide = getTide(state);
    const stats = S.calcPlayerStats(state);
    const isRighteous = landmark.type === "righteous_town";
    const isBlack = landmark.type === "black_market" || landmark.type === "auction_hub";

    let priceFactor = 1.0;
    let statusNote = "";
    if (isRighteous && stats.visibleMutation >= 45) {
      priceFactor = 1.32;
      statusNote = "⚠ 你显性菌相深重且未配【伪肤菇】，正道【照菌碑】示警加价 +32%！";
    } else if (isBlack) {
      if (state.originId === "reborn_c") priceFactor -= 0.10;
      if ((state.infamy || 0) >= 30) {
        priceFactor -= 0.10;
        statusNote = "☠ 魔名震慑鬼市！黑市商贩对你让利 -10%！";
      }
    }

    const itemMap = {
      town_qingshan: ["rot_ash", "beast_blood", "bone_dust", "thunder_ash", "yin_dew", "clear_herb", "calm_powder", "wild_cage", "jade_box", "spore_bomb", "mire_mud", "relic_bronze"],
      town_bone_market: ["bone_dust", "rock_marrow", "thunder_ash", "yin_dew", "blood_plasma", "mire_mud", "calm_powder", "wild_cage", "jade_box", "spirit_marrow", "relic_bronze", "relic_iron"],
      town_blood_auction: ["beast_blood", "blood_plasma", "mire_mud", "rock_marrow", "violet_ash", "ghost_spore", "calm_powder", "jade_box", "spirit_marrow", "five_poison_sap", "relic_silver"],
      town_thunder_sect: ["thunder_ash", "violet_ash", "ghost_spore", "clear_herb", "calm_powder", "spirit_marrow", "five_poison_sap", "ancient_marrow", "relic_gold"],
      town_abyss_camp: ["five_poison_sap", "ancient_marrow", "mother_ichor", "calm_powder", "blood_plasma", "violet_ash", "ghost_spore", "relic_amethyst"]
    };

    const guMap = {
      town_qingshan: ["toxic_umbrella", "blood_speck", "bone_lichen", "volt_thread", "mist_spore", "skin_veil", "wind_spore_gu", "filter_moss_gu", "cold_sac_gu", "wine_yeast_gu"],
      town_bone_market: ["bone_wing_gu", "gill_dive_gu", "cold_fire_gu", "earth_ear_gu", "brew_rot_gu", "iron_bone_cap", "decoy_cocoon", "corrode_cap"],
      town_blood_auction: ["leech_crimson", "shock_umbrella", "essence_mother", "blood_wine_gu", "plague_matriarch", "bone_king_cap"],
      town_thunder_sect: ["shock_umbrella", "essence_mother", "volt_brew_gu", "thunder_wing_gu", "abyss_volt_web", "thousand_face_cap"],
      town_abyss_camp: ["abyss_rot_cap", "asura_blood_cap", "sky_volt_brain", "nightmare_cap"]
    };

    const recMap = {
      town_qingshan: ["rec_corrode_cap", "rec_iron_bone_cap", "rec_decoy_cocoon", "rec_essence_mother"],
      town_bone_market: ["rec_leech_crimson", "rec_shock_umbrella", "rec_bone_king_cap", "rec_plague_matriarch", "rec_blood_skull_cap"],
      town_blood_auction: ["rec_blood_skull_cap", "rec_abyss_volt_web", "rec_thousand_face_cap", "rec_asura_blood_cap"],
      town_thunder_sect: ["rec_abyss_volt_web", "rec_sky_volt_brain", "rec_nightmare_cap", "rec_abyss_rot_cap"],
      town_abyss_camp: ["rec_hundred_plague_cap", "rec_immortal_bone_cap", "rec_spring_autumn_cap", "rec_mother_hive_cap"]
    };

    const herbMap = {
      town_qingshan: ["rot_spore_cap", "blood_moss_cap", "bone_bark_cap"],
      town_bone_market: ["bone_bark_cap", "volt_twig_cap", "mist_bell_cap", "rot_spore_cap"],
      town_blood_auction: ["plague_lotus_cap", "blood_moss_cap", "mist_bell_cap", "volt_twig_cap"],
      town_thunder_sect: ["thunder_crown_cap", "volt_twig_cap", "plague_lotus_cap"],
      town_abyss_camp: ["primordial_mother_cap", "thunder_crown_cap", "plague_lotus_cap"]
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
    const herbs = (herbMap[landmark.id] || herbMap.town_qingshan).map(id => {
      const h = D.RARE_HERBS[id];
      return { id, herb: h, price: Math.round(h.price * priceFactor) };
    });

    return { items, herbs, gus, recipes, priceFactor, statusNote, sellRate: isBlack ? 0.72 : 0.58, isBlack };
  }

  function harvestNode(state, nodeId) {
    const node = D.HARVEST_NODES.find(n => n.id === nodeId);
    if (!node) return { ok: false, msg: "采集点不存在。" };
    if ((state.harvestCd[nodeId] || 0) > 0) {
      return { ok: false, msg: `【${node.name}】菌丝尚在再生（余 ${Math.ceil(state.harvestCd[nodeId])} 秒）。` };
    }
    const qty = node.qty[0] + Math.floor(Math.random() * (node.qty[1] - node.qty[0] + 1));
    state.items[node.item] = (state.items[node.item] || 0) + qty;
    let extraText = "";
    if (node.bonusItem && Math.random() < 0.35) {
      state.items[node.bonusItem] = (state.items[node.bonusItem] || 0) + 1;
      extraText += `，掘出【${D.ITEMS[node.bonusItem].name}】×1`;
    }
    if (Math.random() < 0.56) {
      const regHerbs = Object.values(D.RARE_HERBS).filter(h => h.region === node.region);
      const pick = regHerbs[Math.floor(Math.random() * regHerbs.length)] || D.RARE_HERBS.rot_spore_cap;
      S.addHerb(state, pick.id, 1);
      extraText += `，并采得新鲜【${pick.name}】×1（速去抽菌或跨域售卖！）`;
    }
    state.harvestCd[nodeId] = 28;
    return { ok: true, msg: `于【${node.name}】采得【${D.ITEMS[node.item].name}】×${qty}${extraText}！` };
  }

  function generateAuctionLots(state) {
    const unlearned = D.REFINE_RECIPES.filter(r => !state.recipes.includes(r.id) && D.MUSHROOMS[r.outId].rank <= Math.min(6, state.rank + 2));
    const lots = [];
    const relicId = ["relic_bronze", "relic_iron", "relic_silver", "relic_gold", "relic_amethyst"][S.clamp(state.rank - 1, 0, 4)];
    const rel = D.ITEMS[relicId];
    lots.push({ id: "lot_relic", kind: "item", refId: relicId, qty: 1, name: `破壁至宝 · 【${rel.name}】`, desc: rel.desc, bid: Math.round(rel.price * 0.85), step: 25, rivalMax: Math.round(rel.price * 1.45), sold: false });

    const guPool = Object.values(D.MUSHROOMS).filter(m => !m.isUniqueImmortal && m.rank >= Math.min(2, state.rank) && m.rank <= Math.min(5, state.rank + 1));
    const g1 = guPool[Math.floor(Math.random() * guPool.length)] || D.MUSHROOMS.ks_pain_core;
    lots.push({ id: "lot_gu", kind: "gu", refId: g1.id, name: `${g1.rank}转【${g1.name}】（极品）`, desc: g1.desc, bid: Math.round(g1.price * 0.9), step: Math.max(20, Math.round(g1.price * 0.14)), rivalMax: Math.round(g1.price * 1.45), sold: false });

    if (unlearned.length) {
      const rec = unlearned[Math.floor(Math.random() * unlearned.length)];
      const out = D.MUSHROOMS[rec.outId];
      const base = 70 + out.rank * 65;
      lots.push({ id: "lot_rec", kind: "recipe", refId: rec.id, name: `残方 · 【${out.name}】`, desc: rec.desc, bid: base, step: 25, rivalMax: Math.round(base * 1.55), sold: false });
    }
    return lots;
  }

  window.GzrWorld = {
    createWorld, addChronicle, spawnContest, markBloodGround, spawnAncientSprout, pickBloodSprout,
    claimHazardTreasure, getTide, isRegionUnlocked, stepWorld, getHerbSellPrice,
    getShopInventory, harvestNode, generateAuctionLots
  };
})();
