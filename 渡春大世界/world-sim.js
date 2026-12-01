(() => {
  "use strict";

  const D = window.WorldData;
  const STORAGE_KEY = "duchun.openworld.v1";

  let uidSeq = 1;
  const uid = (p) => p + "_" + Date.now().toString(36) + "_" + (++uidSeq);

  function rollTalent(boost = 0) {
    const r = Math.random() + boost;
    if (r >= 0.94) return "primordial";
    if (r >= 0.80) return "prodigy";
    if (r >= 0.65) return "thunder_marrow";
    if (r >= 0.48) return "iron_bone";
    if (r >= 0.30) return "swift_eye";
    return "common";
  }

  function createBeast(speciesId, level = 1, opts = {}) {
    const sp = D.SPECIES[speciesId] || D.SPECIES.xi_otter;
    const maxHp = Math.round(sp.baseHp + (level - 1) * 16);
    const atk = Math.round(sp.baseAtk + (level - 1) * 4);
    const talentId = opts.talentId || rollTalent(opts.rare ? 0.62 : 0);
    const b = {
      uid: uid("beast"),
      speciesId: sp.id,
      name: sp.name,
      mark: sp.mark,
      elem: sp.elem,
      art: sp.art,
      tier: 1,
      talentId,
      isRare: !!opts.rare || talentId === "primordial",
      level,
      exp: 0,
      expReq: Math.round(45 + level * 20),
      hp: maxHp,
      maxHp,
      atk,
      speed: sp.speed,
      bond: 55,
      affinities: { water: 0, thunder: 0, wood: 0, earth: 0, [sp.elem]: 16 },
      gearId: null,
      gearRank: 1,
      gearAffix: null,
      evolvedId: null,
      traits: { ...(opts.inheritedTraits || {}) },
      evoHistory: [],
      skillLevels: {},
      skills: []
    };
    syncSkills(b);
    return b;
  }

  function ensureBeastSchema(b) {
    if (!b) return;
    if (typeof b.tier !== "number" || b.tier < 1) b.tier = b.evolvedId ? 4 : 1;
    const sp = D.SPECIES[b.speciesId];
    if (sp && b.speciesId !== "xi_otter") {
      b.art = b.tier >= 4 ? (sp.evoArt || sp.art) : sp.art;
    }
    if (!b.talentId || !D.TALENTS[b.talentId]) b.talentId = "common";
    if (typeof b.gearRank !== "number" || b.gearRank < 1) b.gearRank = 1;
    if (b.gearAffix === undefined) b.gearAffix = null;
    if (!b.traits || typeof b.traits !== "object") b.traits = {};
    if (!Array.isArray(b.evoHistory)) b.evoHistory = [];
    if (!b.skillLevels || typeof b.skillLevels !== "object") b.skillLevels = {};
    if (!Array.isArray(b.skills)) b.skills = [];
    syncSkills(b);
  }

  function syncSkills(b) {
    const sp = D.SPECIES[b.speciesId];
    if (!sp) return [];
    const newly = [];
    for (const sk of sp.skills) {
      if ((sk.unlockLv || 1) <= b.level && !b.skills.some((x) => x.id === sk.id)) {
        b.skills.push({ ...sk });
        b.skillLevels[sk.id] = 1;
        newly.push(sk.name);
      }
    }
    return newly;
  }

  function effectiveStats(b) {
    const g = b.gearId ? D.GEARS[b.gearId] : null;
    const grade = D.GEAR_GRADES?.[Math.max(0, Math.min(4, (b.gearRank || 1) - 1))] || { mult: 1 };
    const tal = D.TALENTS[b.talentId] || D.TALENTS.common;
    const bondMult = 1 + (b.bond / 100) * 0.18;
    const gHp = g ? Math.round((g.bonusHp || 0) * grade.mult) : 0;
    const gAtk = g ? Math.round((g.bonusAtk || 0) * grade.mult) : 0;
    const gSpd = g ? +((g.bonusSpd || 0) * (1 + (grade.mult - 1) * 0.5)).toFixed(2) : 0;
    return {
      maxHp: Math.round((b.maxHp + gHp) * bondMult * tal.hpMult),
      atk: Math.round((b.atk + gAtk) * bondMult * tal.atkMult),
      speed: +(b.speed + gSpd + tal.spdAdd).toFixed(2)
    };
  }

  function grantBeastExp(b, amount) {
    const tal = D.TALENTS[b.talentId] || D.TALENTS.common;
    b.exp += Math.round(amount * (tal.expMult || 1));
    let leveled = 0;
    const learned = [];
    while (b.exp >= b.expReq && b.level < 25) {
      b.exp -= b.expReq;
      b.level += 1;
      b.expReq = Math.round(45 + b.level * 22);
      b.maxHp += 17;
      b.atk += 4;
      b.hp = effectiveStats(b).maxHp;
      leveled += 1;
      learned.push(...syncSkills(b));
    }
    return { leveled, learned };
  }

  function getTierInfo(tier) {
    const idx = Math.max(0, Math.min(D.BEAST_TIERS.length - 1, (tier || 1) - 1));
    return D.BEAST_TIERS[idx];
  }

  function getNextTierInfo(b) {
    if (!b) return null;
    const cur = b.tier || 1;
    if (cur >= D.BEAST_TIERS.length) return null;
    return D.BEAST_TIERS[cur]; // tier 1 -> index 1 (tier 2) ... tier 9 -> index 9 (tier 10 Saint)
  }

  function catalystCost(cat, nextTierNum) {
    if (!cat) return 0;
    return nextTierNum >= 10 ? (cat.saintQty || 1) : 1;
  }

  function getDomainAt(x, y) {
    const qm = D.DOMAINS[4];
    if (Math.hypot(x - qm.center.x, y - qm.center.y) <= (qm.radius || 390)) return qm;
    if (x < 1800 && y >= 1200) return D.DOMAINS[0];
    if (x < 1800 && y < 1200) return D.DOMAINS[1];
    if (x >= 1800 && y >= 1200) return D.DOMAINS[2];
    return D.DOMAINS[3];
  }

  function isDomainUnlocked(state, domainOrId) {
    const dom = typeof domainOrId === "string"
      ? D.DOMAINS.find((d) => d.id === domainOrId)
      : domainOrId;
    if (!dom) return true;
    return (state.realm || 0) >= (dom.reqRealm || 1);
  }

  function isPointUnlocked(state, x, y) {
    return isDomainUnlocked(state, getDomainAt(x, y));
  }

  function unlockedDomainCount(state) {
    return D.DOMAINS.filter((d) => isDomainUnlocked(state, d)).length;
  }

  function getUnlockedBounds(state) {
    const r = state.realm || 1;
    // Progressive *Tale of Immortal* viewport bounds: never reveal locked continent upfront!
    if (r < 2) return { minX: 0, maxX: 1960, minY: 1120, maxY: 2400 };
    if (r < 3) return { minX: 0, maxX: 2020, minY: 0, maxY: 2400 };
    return { minX: 0, maxX: D.MAP_W, minY: 0, maxY: D.MAP_H };
  }

  function readyEvolution(b, state = null) {
    if (!b) return null;
    const next = getNextTierInfo(b);
    if (!next) return null;
    if (b.level < next.reqLv) return null;
    if (state && (state.realm || 0) < (next.reqRealm || 1)) return null;
    return next;
  }

  function buildEvolvedName(sp, b, nextTierNum, cat) {
    const orthodoxRoot = nextTierNum >= 4 && sp.evos?.[0]?.name ? sp.evos[0].name : sp.name;
    const prevPrefix = b?.lastSpecialPrefix || "";
    if (nextTierNum >= 10) {
      if (cat) return cat.saintTitle + "·" + orthodoxRoot;
      if (prevPrefix) return prevPrefix + "圣尊·" + orthodoxRoot;
      return "圣尊·" + orthodoxRoot;
    }
    if (cat) return cat.prefix + "·" + orthodoxRoot;
    if (prevPrefix) return prevPrefix + "·" + orthodoxRoot;
    return orthodoxRoot;
  }

  function previewEvolution(b, catalystId = null) {
    const next = getNextTierInfo(b);
    if (!b || !next) return null;
    const sp = D.SPECIES[b.speciesId] || D.SPECIES.xi_otter;
    const cat = catalystId ? D.SPECIAL_CATALYSTS.find((c) => c.id === catalystId) : null;
    const isSpecial = !!cat;
    const costQty = isSpecial ? catalystCost(cat, next.tier) : 0;

    const hpMult = next.hpMult * (cat ? cat.hpBonus : 1);
    const atkMult = next.atkMult * (cat ? cat.atkBonus : 1);
    const spdAdd = +(next.spdAdd + (cat ? cat.spdBonus : 0)).toFixed(2);

    const newMaxHp = Math.round(b.maxHp * hpMult);
    const newAtk = Math.round(b.atk * atkMult);
    const newSpeed = +(b.speed + spdAdd).toFixed(2);
    const newName = buildEvolvedName(sp, b, next.tier, cat);

    let skillPreview = null;
    if (cat) {
      skillPreview = next.tier >= 10 ? cat.saintSkill : cat.skill;
    } else if (next.tier === 4 && sp.evos?.[0]?.skill) {
      skillPreview = sp.evos[0].skill;
    } else if (next.tier === 7) {
      skillPreview = { id: "orth_7_" + sp.id, name: "通玄真灵破", elem: b.elem, mult: 2.25, effect: b.elem === "water" ? "wet" : b.elem === "thunder" ? "shock" : b.elem === "wood" ? "heal" : "shield", desc: "七阶通玄本命真技，威力极强！" };
    } else if (next.tier >= 10) {
      skillPreview = { id: "orth_saint_" + sp.id, name: "圣境·本命真灵灭", elem: b.elem, mult: 2.85, effect: "stun", desc: "圣阶本命神通：圣威降世重创并震慑强敌！" };
    }

    return {
      nextTier: next,
      isSpecial,
      catalyst: cat,
      costQty,
      newName,
      newMaxHp,
      newAtk,
      newSpeed,
      deltaHp: newMaxHp - b.maxHp,
      deltaAtk: newAtk - b.atk,
      deltaSpd: spdAdd,
      skillPreview,
      willSwitchArt: next.tier >= 4 && !!sp.evoArt && b.art !== sp.evoArt
    };
  }

  function evolveBeast(state, beastUid, catalystId = null) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到对应灵兽。" };
    ensureBeastSchema(b);
    const next = getNextTierInfo(b);
    if (!next) return { ok: false, text: b.name + "已登临【圣阶】巅峰！" };
    if ((state.realm || 0) < (next.reqRealm || 1)) {
      const reqR = D.REALMS[next.reqRealm]?.name || "更高境界";
      return { ok: false, text: "修士境界不足！需先突破至【" + reqR + "】方可驾驭「" + next.title + "」（并同步解封对应大域）！" };
    }
    if (b.level < next.reqLv) {
      return { ok: false, text: "升阶至「" + next.title + "」需达到 Lv." + next.reqLv + "（当前 Lv." + b.level + "）。" };
    }

    const plan = previewEvolution(b, catalystId);
    const sp = D.SPECIES[b.speciesId] || D.SPECIES.xi_otter;
    if (plan.isSpecial) {
      const needItem = plan.catalyst.itemId;
      if ((state.items[needItem] || 0) < plan.costQty) {
        return { ok: false, text: "特殊进化材料不足：需要「" + D.ITEMS[needItem].name + "」×" + plan.costQty + "（或改选【不耗材料·正常进化】）。" };
      }
      addItem(state, needItem, -plan.costQty);
    }

    const fromTier = b.tier;
    b.tier = next.tier;
    b.name = plan.newName;
    b.maxHp = plan.newMaxHp;
    b.atk = plan.newAtk;
    b.speed = plan.newSpeed;
    if (next.tier >= 4) {
      b.evolvedId = plan.isSpecial ? plan.catalyst.id : (sp.evos?.[0]?.id || "tier4");
      b.art = sp.evoArt || sp.art;
    }

    if (plan.isSpecial) {
      const cat = plan.catalyst;
      b.elem = cat.elem;
      b.lastSpecialPrefix = cat.prefix;
      b.traits[cat.traitId] = (b.traits[cat.traitId] || 0) + 1;
      if (cat.traitId === "saint") {
        for (const ek of ["water", "thunder", "wood", "earth"]) {
          b.affinities[ek] = (b.affinities[ek] || 0) + 25;
        }
      } else {
        b.affinities[cat.elem] = (b.affinities[cat.elem] || 0) + 24;
      }
    }

    let skillMsg = "";
    if (plan.skillPreview) {
      const existing = b.skills.find((s) => s.id === plan.skillPreview.id);
      if (existing) {
        b.skillLevels[existing.id] = Math.min(8, (b.skillLevels[existing.id] || 1) + 1);
        existing.mult = Math.min(3.2, +(existing.mult + 0.15).toFixed(2));
        skillMsg = " · 绝技「" + existing.name + "」升华强化！";
      } else {
        b.skills.push({ ...plan.skillPreview });
        b.skillLevels[plan.skillPreview.id] = 1;
        skillMsg = " · 领悟新绝技「" + plan.skillPreview.name + "」！";
      }
    }

    b.bond = Math.min(100, b.bond + (next.tier >= 10 ? 25 : plan.isSpecial ? 14 : 8));
    b.hp = effectiveStats(b).maxHp;

    const qiGain = Math.round(next.qiBonus * (plan.isSpecial ? 1.3 : 1));
    state.qi += qiGain;

    b.evoHistory.push({
      fromTier,
      toTier: next.tier,
      tierLabel: next.short,
      mode: plan.isSpecial ? "special" : "normal",
      catalystName: plan.isSpecial ? plan.catalyst.traitName : "自然血脉",
      itemName: plan.isSpecial ? D.ITEMS[plan.catalyst.itemId].name : "无材料",
      newName: b.name
    });

    const modeTag = plan.isSpecial
      ? "特殊进化【" + plan.catalyst.traitName + "】"
      : "正常进化";
    const headline = next.tier >= 10
      ? "✦【万兽登圣！】" + b.name + "（" + b.mark + "）突破九阶桎梏，成就【圣阶】" + (plan.isSpecial ? "（" + plan.catalyst.traitName + "）" : "") + "！反哺真元 +" + qiGain + "！"
      : "✦【" + next.title + "】" + b.name + "完成" + modeTag + "（气血+" + plan.deltaHp + " 攻+" + plan.deltaAtk + "）" + skillMsg + " 反哺真元 +" + qiGain + "！";
    addLog(state, headline);
    return { ok: true, plan, beast: b, text: headline };
  }

  function createWorld(originId = "dockhand") {
    const o = D.ORIGINS.find((x) => x.id === originId) || D.ORIGINS[0];
    const startLm = D.LANDMARKS.find((l) => l.id === o.start) || D.LANDMARKS[0];
    const starter = createBeast(o.beast, 1, { talentId: "prodigy" });

    const state = {
      version: 2,
      mapVersion: 3,
      originId: o.id,
      originName: o.name,
      // Real-time continuous clock: 1 in-game hour (1/12 day) = ~2.2 real seconds at 1x speed
      totalHours: 4.5, // starts Day 1 辰时 morning!
      speed: 1,        // 0=paused, 1, 2, 4
      meditating: false,
      stance: "beast_lord",
      rep: { baiyu: 20, xiyan: 0, beize: 0, qilei: 0 },
      towerFloor: 0, // highest cleared floor (0..10) in 青冥镇妖古塔!
      saintSkyTimer: 0, // golden saint sky phenomenon seconds after Saint Ascension!
      worldRumors: [], // 《渡春九州志》 living world rumors & deeds chronicle!
      allyNpcId: null, // recruited roaming NPC companion fighting beside you!
      partnerNpcId: null, // sworn Dao Partner / Soulmate NPC (affinity >= 85)!
      sosTimer: 7, // countdown in in-game hours until next Flying-Sword SOS dispatch!
      activeSos: null, // { uid, npcId, npcName, x, y, landmarkName, expiresHours }
      riftClears: 0,
      activeRift: null, // { stage: 1..5, blessings: [], hpScale }
      auctionState: null, // live auction house state
      npcAffinity: {}, // { npcId: 0..100 }
      npcSparsWon: {}, // { npcId: true }
      npcChatDay: {},  // { npcId: totalDays }
      player: {
        x: startLm.x,
        y: startLm.y + 42,
        targetX: null,
        targetY: null,
        moveSpeed: 155,
        facing: 1,
        hp: D.REALMS[o.realm].hp,
        maxHp: D.REALMS[o.realm].hp
      },
      realm: o.realm,
      qi: 24,
      stones: o.stones,
      items: { ...o.items },
      gears: [], // unequipped gear ids
      beasts: [starter],
      activeUids: [starter.uid],
      sanctuary: {
        soil: "plain",
        soilName: "寻常灵土",
        egg: null, // { speciesId, progress, maxProgress }
        plots: [null, null, null], // 3 real-time spirit farm plots! { itemId, progress, durationHours }
        workers: { farm: null, incubator: null, alchemy: null, patrol: null },
        workTimers: { alchemy: 0, patrol: 0 }
      },
      entities: [], // live roaming world entities on the big map!
      stats: { kills: 0, captures: 0, bossDefeated: false, omensDone: 0, elitesSlain: 0 },
      completedBounties: {},
      clearedArenas: {},
      logs: [
        "启程【白榆渡洲】· 点地/WASD移动 · 空格暂停"
      ]
    };

    populateEntities(state);
    return state;
  }

  function populateEntities(state) {
    state.entities = [];
    // 1. Spawn wild beasts around wild landmarks
    const wildLms = D.LANDMARKS.filter((l) => l.kind === "wild" || l.kind === "secret");
    for (const lm of wildLms) {
      for (let i = 0; i < 2; i++) {
        spawnWildNear(state, lm);
      }
      // Spawn gatherable spirit materials
      for (let i = 0; i < 2; i++) {
        spawnResourceNear(state, lm);
      }
    }
    // 2. Spawn roving merchant caravans between towns
    const routes = [
      ["baiyu", "xiyan", "西道盐商队"],
      ["baiyu", "beize", "阿棠渡运船队"],
      ["qilei", "baiyu", "栖雷雷砂商队"]
    ];
    for (const [fromId, toId, name] of routes) {
      const a = D.LANDMARKS.find((l) => l.id === fromId);
      const b = D.LANDMARKS.find((l) => l.id === toId);
      state.entities.push({
        uid: uid("caravan"),
        kind: "caravan",
        name,
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        fromId, toId,
        goingTo: toId,
        speed: 44
      });
    }
    // 3. Spawn 5 Domain-Scaled Roaming Outlaw Bandits (1 per Domain, well outside town safe zones!)
    const banditSpots = [
      { x: 1380, y: 2040, name: "白榆抢滩水匪", level: 3, elem: "water" },
      { x: 880, y: 840, name: "西道赤牙劫修", level: 7, elem: "earth" },
      { x: 2460, y: 1720, name: "北泽毒雾妖修", level: 11, elem: "wood" },
      { x: 2540, y: 740, name: "栖雷叛门剑修", level: 15, elem: "thunder" },
      { x: 1960, y: 1080, name: "青冥堕落圣使", level: 20, elem: "thunder" }
    ];
    for (const bs of banditSpots) {
      state.entities.push({
        uid: uid("bandit"),
        kind: "bandit",
        name: bs.name,
        elem: bs.elem,
        level: bs.level,
        homeX: bs.x,
        homeY: bs.y,
        x: bs.x,
        y: bs.y,
        tx: bs.x + 80,
        ty: bs.y - 40,
        speed: 52,
        cooldown: 0
      });
    }
    // 4. Secret Boss guardian at 青冥古秘境 (Domain 5 Central Sanctuary)
    const qm = D.LANDMARKS.find((l) => l.id === "qingming");
    state.entities.push({
      uid: uid("boss"),
      kind: "boss",
      name: "镇坛上古傀儡",
      elem: "earth",
      level: 19,
      x: qm.x + 115,
      y: qm.y - 68,
      homeX: qm.x + 115,
      homeY: qm.y - 68,
      speed: 24,
      cooldown: 0
    });
    // 5. Spawn Glowing Open-World Omens (2 guaranteed in Domain 1 + 4 across outer domains)
    for (let i = 0; i < 2; i++) spawnOmen(state, "baiyu_domain");
    for (let i = 0; i < 4; i++) spawnOmen(state);
    // 6. Spawn current season's roaming Elite King (天象妖王)
    spawnSeasonalElite(state, getClock(state).season.id);
    // 7. Spawn 6 Named Living Roaming Cultivator NPCs (活体江湖同行)
    spawnRoamingNpcs(state);
  }

  function spawnRoamingNpcs(state) {
    for (const cfg of (D.ROAMING_NPCS || [])) {
      if (state.entities.some((e) => e.kind === "npc" && e.npcId === cfg.id)) continue;
      const startLm = D.LANDMARKS.find((l) => l.id === cfg.route[0]) || D.LANDMARKS[0];
      state.entities.push({
        uid: "npc_ent_" + cfg.id,
        kind: "npc",
        npcId: cfg.id,
        domain: cfg.domain,
        name: cfg.name,
        title: cfg.title,
        elem: cfg.elem,
        level: cfg.level,
        route: cfg.route,
        routeIdx: 1 % cfg.route.length,
        x: startLm.x + (Math.random() - 0.5) * 90,
        y: startLm.y + (Math.random() - 0.5) * 90,
        speed: 42
      });
    }
  }

  function spawnOmen(state, forceDomainId = null) {
    const omen = D.OMENS[Math.floor(Math.random() * D.OMENS.length)];
    let x = 240 + Math.random() * (D.MAP_W - 480);
    let y = 200 + Math.random() * (D.MAP_H - 400);
    if (forceDomainId === "baiyu_domain") {
      x = 260 + Math.random() * 1240;
      y = 1420 + Math.random() * 760;
    }
    for (let tries = 0; tries < 10; tries++) {
      const tooClose = D.LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 125);
      const wrongDom = forceDomainId && getDomainAt(x, y).id !== forceDomainId;
      if (!tooClose && !wrongDom) break;
      if (forceDomainId === "baiyu_domain") {
        x = 260 + Math.random() * 1240;
        y = 1420 + Math.random() * 760;
      } else {
        x = 240 + Math.random() * (D.MAP_W - 480);
        y = 200 + Math.random() * (D.MAP_H - 400);
      }
    }
    state.entities.push({
      uid: uid("omen"),
      kind: "omen",
      omenId: omen.id,
      name: "奇遇·" + omen.title,
      x, y,
      cooldown: 0
    });
  }

  function spawnSeasonalElite(state, seasonId) {
    // Keep at most 1 live seasonal elite on the map
    if (state.entities.some((e) => e.kind === "elite")) return;
    const cfg = D.ELITE_KINGS[seasonId] || D.ELITE_KINGS.spring;
    state.entities.push({
      uid: uid("elite"),
      kind: "elite",
      speciesId: cfg.speciesId,
      dropItem: cfg.dropItem,
      name: cfg.name,
      elem: cfg.elem,
      level: cfg.level,
      homeX: cfg.x,
      homeY: cfg.y,
      x: cfg.x,
      y: cfg.y,
      tx: cfg.x + 90,
      ty: cfg.y - 60,
      wait: 0.5,
      speed: 32,
      cooldown: 0
    });
  }

  function spawnWildNear(state, lm) {
    const spId = lm.spawnSpecies[Math.floor(Math.random() * lm.spawnSpecies.length)];
    const sp = D.SPECIES[spId];
    const dom = D.DOMAINS.find((d) => d.id === lm.domain) || getDomainAt(lm.x, lm.y);
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 155;
    let x = Math.max(90, Math.min(D.MAP_W - 90, lm.x + Math.cos(angle) * dist));
    let y = Math.max(90, Math.min(D.MAP_H - 90, lm.y + Math.sin(angle) * dist));
    if (getDomainAt(x, y).id !== dom.id) { x = lm.x; y = lm.y + 40; }
    const lv = dom.lvMin + Math.floor(Math.random() * (dom.lvMax - dom.lvMin + 1));
    const isRare = Math.random() < 0.22; // 22% chance to spawn a shimmering ★异种 wild beast!
    state.entities.push({
      uid: uid("wild"),
      kind: "wild",
      domain: dom.id,
      speciesId: spId,
      isRare,
      name: (isRare ? "★异种·" : "野生") + sp.name,
      elem: sp.elem,
      level: isRare ? lv + 1 : lv,
      homeX: lm.x,
      homeY: lm.y,
      x, y,
      tx: x, ty: y,
      wait: Math.random() * 2,
      speed: 36 + Math.random() * 18,
      cooldown: 0
    });
  }

  function spawnResourceNear(state, lm) {
    const itemId = lm.spawnMats[Math.floor(Math.random() * lm.spawnMats.length)];
    const angle = Math.random() * Math.PI * 2;
    const dist = 55 + Math.random() * 170;
    const x = Math.max(90, Math.min(D.MAP_W - 90, lm.x + Math.cos(angle) * dist));
    const y = Math.max(90, Math.min(D.MAP_H - 90, lm.y + Math.sin(angle) * dist));
    state.entities.push({
      uid: uid("res"),
      kind: "resource",
      itemId,
      name: D.ITEMS[itemId].name,
      x, y
    });
  }

  function getClock(state) {
    const totalDays = Math.floor(state.totalHours / 12);
    const year = Math.floor(totalDays / 40) + 1;
    const dayOfYear = (totalDays % 40) + 1;
    const seasonIdx = Math.floor((dayOfYear - 1) / 10) % 4;
    const dayInSeason = ((dayOfYear - 1) % 10) + 1;
    const hourIdx = Math.floor(state.totalHours % 12);
    const hourFrac = state.totalHours % 12; // 0..12 (0=子, 6=午)
    // Night darkness 0 (noon) to 0.42 (midnight)
    const nightAlpha = Math.max(0, Math.min(0.42, (Math.cos((hourFrac / 12) * Math.PI * 2) * 0.5 + 0.5) * 0.44));
    return {
      year,
      totalDays: totalDays + 1,
      season: D.SEASONS[seasonIdx],
      dayInSeason,
      shichen: D.SHICHEN[hourIdx],
      isNight: hourIdx <= 2 || hourIdx >= 10,
      nightAlpha
    };
  }

  function getRealm(state) {
    return D.REALMS[Math.min(state.realm, D.REALMS.length - 1)];
  }

  function addItem(state, itemId, qty = 1) {
    if (!D.ITEMS[itemId]) return;
    state.items[itemId] = (state.items[itemId] || 0) + qty;
    if (state.items[itemId] <= 0) delete state.items[itemId];
  }

  function addLog(state, text) {
    const ck = getClock(state);
    state.logs.unshift("[" + ck.season.name + "·第" + ck.dayInSeason + "日 " + ck.shichen + "] " + text);
    if (state.logs.length > 36) state.logs.length = 36;
  }

  function recordWorldRumor(state, region, text) {
    const ck = getClock(state);
    state.worldRumors ||= [];
    const entry = {
      time: `第${ck.year}年·${ck.season.name}第${ck.dayInSeason}日`,
      region,
      text
    };
    state.worldRumors.unshift(entry);
    if (state.worldRumors.length > 24) state.worldRumors.length = 24;
    addLog(state, "📣【九州传闻·" + region + "】" + text);
    return entry;
  }

  // ==================== SAINT TIER TRIBULATION (九阶 -> 圣阶渡劫) ====================
  function prepareTribulation(state, beastUid, catalystId = null) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到对应灵兽。" };
    ensureBeastSchema(b);
    const next = getNextTierInfo(b);
    if (!next || next.tier !== 10) return { ok: false, text: "仅【九阶·至尊】灵兽可引动九霄登圣天劫！" };
    if ((state.realm || 0) < (next.reqRealm || 5)) {
      return { ok: false, text: "引动登圣天劫需修士先突破至【" + (D.REALMS[next.reqRealm]?.name || "元婴老祖") + "】（并解封第五域青冥圣域）！" };
    }
    if (b.level < next.reqLv) return { ok: false, text: "引动登圣天劫需达到 Lv." + next.reqLv + "（当前 Lv." + b.level + "）。" };

    const plan = previewEvolution(b, catalystId || null);
    if (plan.isSpecial) {
      const needItem = plan.catalyst.itemId;
      if ((state.items[needItem] || 0) < plan.costQty) {
        return { ok: false, text: "特殊渡圣材料不足：需「" + D.ITEMS[needItem].name + "」×" + plan.costQty + "（或改选【免材正常渡劫登圣】）。" };
      }
    }

    // Ensure the ascending beast is in active combat squad for its own Tribulation!
    if (!state.activeUids.includes(b.uid)) {
      const realm = getRealm(state);
      if (state.activeUids.length < realm.maxActive) state.activeUids.push(b.uid);
      else state.activeUids[0] = b.uid;
    }

    const st = effectiveStats(b);
    const rObj = getRealm(state);
    const activeList = state.activeUids.map((id) => state.beasts.find((x) => x.uid === id)).filter(Boolean);
    const squadAtk = rObj.atk + activeList.reduce((sum, x) => sum + effectiveStats(x).atk, 0);
    return {
      ok: true,
      encounter: {
        uid: uid("tribulation"),
        kind: "tribulation",
        name: "九霄心魔劫雷化身",
        elem: plan.isSpecial ? plan.catalyst.elem : b.elem,
        level: Math.max(18, b.level),
        beastUid: b.uid,
        beastName: b.name,
        beastMark: b.mark,
        catalystId: catalystId || null,
        plan,
        scaledHp: Math.max(4800, Math.round(squadAtk * 15.5)),
        scaledAtk: Math.max(260, Math.round((rObj.hp + st.maxHp) * 0.145)),
        armor: 5
      }
    };
  }

  function finalizeSaintAscension(state, beastUid, catalystId = null) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到渡劫灵兽。" };
    const beforeStats = {
      name: b.name,
      maxHp: b.maxHp,
      atk: b.atk,
      speed: b.speed
    };
    const evoRes = evolveBeast(state, beastUid, catalystId || null);
    if (!evoRes.ok) return evoRes;

    // Default Saint Epithet (player can customize right in the Ceremony Modal!)
    const defaultEpithet = D.SAINT_EPITHETS[Math.floor(Math.random() * D.SAINT_EPITHETS.length)];
    b.saintEpithet = defaultEpithet;

    // World-wide impact: All 4 regions revere the new Saint Master (+60 rep each!)
    for (const fid of ["baiyu", "xiyan", "beize", "qilei"]) {
      addRep(state, fid, 60);
    }

    // Generate 4 personalized regional dispatches referencing this exact beast!
    const pathName = evoRes.plan.isSpecial ? evoRes.plan.catalyst.traitName : "正统大道";
    const rumors = (D.SAINT_RUMOR_TEMPLATES || []).map((tpl) => {
      const txt = tpl.text
        .replace(/\{name\}/g, b.name)
        .replace(/\{mark\}/g, b.mark)
        .replace(/\{origin\}/g, state.originName)
        .replace(/\{path\}/g, pathName);
      return recordWorldRumor(state, tpl.region, txt);
    });

    // Trigger 30-second Golden Saint Sky Phenomenon across the entire overworld!
    state.saintSkyTimer = 30;
    // Also spawn a celebratory omen near player!
    state.entities.push({
      uid: uid("omen_saint"),
      kind: "omen",
      omenId: "wandering_elder",
      name: "奇遇·四方贺圣献礼",
      x: Math.max(120, Math.min(D.MAP_W - 120, state.player.x + 85)),
      y: Math.max(120, Math.min(D.MAP_H - 120, state.player.y - 45)),
      cooldown: 0
    });

    return {
      ok: true,
      beast: b,
      beforeStats,
      plan: evoRes.plan,
      rumors,
      defaultEpithet
    };
  }

  function setSaintEpithet(state, beastUid, epithet) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b || (b.tier || 1) < 10) return { ok: false, text: "仅圣阶灵兽可敕封九州圣号。" };
    const clean = String(epithet || "").trim().slice(0, 14);
    if (!clean) return { ok: false, text: "请输入有效的圣号。" };
    b.saintEpithet = clean;
    addLog(state, "👑【敕封圣号】「" + b.name + "」获封九州圣号【" + clean + "】！");
    return { ok: true, epithet: clean };
  }

  function getRep(state, factionId) {
    return (state.rep && state.rep[factionId]) || 0;
  }

  function addRep(state, factionId, amount) {
    if (!D.FACTIONS?.[factionId]) return;
    state.rep ||= { baiyu: 0, xiyan: 0, beize: 0, qilei: 0 };
    const before = state.rep[factionId] || 0;
    state.rep[factionId] = Math.min(400, before + amount);
    const perks = D.FACTIONS[factionId].perks;
    for (const pk of perks) {
      if (before < pk.rep && state.rep[factionId] >= pk.rep) {
        addLog(state, "✦【势力晋升】你在「" + D.FACTIONS[factionId].name + "」升至【" + pk.rank + "】——解锁：" + pk.desc);
      }
    }
  }

  function hasFactionPerk(state, factionId, tierIdx) {
    const f = D.FACTIONS?.[factionId];
    if (!f || !f.perks[tierIdx]) return false;
    return getRep(state, factionId) >= f.perks[tierIdx].rep;
  }

  function getPrice(state, itemId, landmarkId, mode = "buy") {
    const item = D.ITEMS[itemId];
    if (!item) return 10;
    const lm = D.LANDMARKS.find((l) => l.id === landmarkId);
    const season = getClock(state).season;
    let m = season.priceMod[itemId] || 1;
    if (lm?.specialties?.includes(itemId)) m *= 0.8;
    if (lm?.highDemand?.includes(itemId)) m *= 1.38;
    if (mode === "buy" && landmarkId === "baiyu" && hasFactionPerk(state, "baiyu", 0)) m *= 0.88;
    const p = Math.max(2, Math.round(item.price * m));
    const sellMult = hasFactionPerk(state, "xiyan", 0) ? 0.96 : 0.82;
    return mode === "sell" ? Math.max(2, Math.round(p * sellMult)) : p;
  }

  // ==================== REAL-TIME TICK (called at 60fps!) ====================
  function tick(state, dtReal, keys, callbacks) {
    if (state.speed <= 0) return;
    const dt = Math.min(0.08, dtReal) * state.speed;
    if (state.saintSkyTimer > 0) state.saintSkyTimer = Math.max(0, state.saintSkyTimer - dtReal);

    // 1. Advance Real-Time World Clock (1 in-game shichen every ~2.4s at 1x)
    const hoursDelta = dt / 2.4;
    const prevSeasonId = getClock(state).season.id;
    state.totalHours += hoursDelta;
    const nowClock = getClock(state);
    if (nowClock.season.id !== prevSeasonId) {
      addLog(state, "【节气轮转】进入「" + nowClock.season.name + "」——" + nowClock.season.desc);
      // Replace seasonal elite king when season shifts!
      state.entities = state.entities.filter((e) => e.kind !== "elite");
      spawnSeasonalElite(state, nowClock.season.id);
      const king = D.ELITE_KINGS[nowClock.season.id];
      if (king) addLog(state, "🔥【天象异动】" + king.name + "现世游荡，讨伐可夺珍稀进化灵材与海量大经验！");
      if (hasFactionPerk(state, "xiyan", 2)) {
        state.stones += 120;
        addLog(state, "💰【西道商会客卿分红】本季商队分红 +120 灵石已入账！");
      }
      callbacks?.onToast?.("节气切换 · " + nowClock.season.name + "（天象妖王现世！）", "major");
    }

    // 2. Player Movement (WASD overrides click waypoint)
    let vx = 0, vy = 0;
    if (keys.KeyW || keys.ArrowUp) vy -= 1;
    if (keys.KeyS || keys.ArrowDown) vy += 1;
    if (keys.KeyA || keys.ArrowLeft) vx -= 1;
    if (keys.KeyD || keys.ArrowRight) vx += 1;

    const p = state.player;
    const tryMoveTo = (nx, ny) => {
      const cx = Math.max(60, Math.min(D.MAP_W - 60, nx));
      const cy = Math.max(60, Math.min(D.MAP_H - 60, ny));
      if (isPointUnlocked(state, cx, cy)) {
        p.x = cx;
        p.y = cy;
        return true;
      }
      const blockedDom = getDomainAt(cx, cy);
      // Slide along boundary on single axis when moving diagonally into a barrier
      if (Math.abs(cx - p.x) > 0.01 && isPointUnlocked(state, cx, p.y)) {
        p.x = cx;
      } else if (Math.abs(cy - p.y) > 0.01 && isPointUnlocked(state, p.x, cy)) {
        p.y = cy;
      }
      callbacks?.onBoundaryBlocked?.(blockedDom);
      return false;
    };

    if (vx !== 0 || vy !== 0) {
      state.meditating = false;
      p.targetX = null;
      p.targetY = null;
      const len = Math.hypot(vx, vy);
      tryMoveTo(p.x + (vx / len) * p.moveSpeed * dt, p.y + (vy / len) * p.moveSpeed * dt);
      if (vx !== 0) p.facing = vx > 0 ? 1 : -1;
    } else if (p.targetX !== null && p.targetY !== null) {
      state.meditating = false;
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.moveSpeed * dt;
      if (dist <= step + 3) {
        if (!tryMoveTo(p.targetX, p.targetY)) {
          p.targetX = null;
          p.targetY = null;
        } else {
          p.targetX = null;
          p.targetY = null;
        }
      } else {
        const moved = tryMoveTo(p.x + (dx / dist) * step, p.y + (dy / dist) * step);
        if (!moved) {
          const blockedDom = getDomainAt(p.x + (dx / dist) * step, p.y + (dy / dist) * step);
          callbacks?.onBoundaryBlocked?.(blockedDom);
          p.targetX = null;
          p.targetY = null;
        }
        if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
      }
    }

    // 3. Real-Time Cultivation, Healing, Egg Hatching, and 3 Spirit Farm Plots!
    // Dao Partner Double-Cultivation Meditation gives 2.2x Qi & 2.2x Beast EXP (balanced!)
    const partnerMedMult = (state.meditating && state.partnerNpcId) ? 2.2 : 1.0;
    const qiRate = (state.meditating ? 9.5 : 1.1) * partnerMedMult;
    state.qi += qiRate * hoursDelta;
    const realmObj = getRealm(state);
    p.maxHp = realmObj.hp;
    const healRate = (state.meditating ? 14 : 3.5) * (state.partnerNpcId && state.meditating ? 1.8 : 1);
    p.hp = Math.min(p.maxHp, p.hp + healRate * hoursDelta);
    for (const b of state.beasts) {
      const st = effectiveStats(b);
      b.hp = Math.min(st.maxHp, b.hp + healRate * 0.85 * hoursDelta);
      if (state.meditating && state.activeUids.includes(b.uid)) {
        const res = grantBeastExp(b, 5.5 * partnerMedMult * hoursDelta);
        if (res.leveled > 0) {
          addLog(state, "✦ " + b.name + "随你打坐突破至 Lv." + b.level + "！");
          callbacks?.onToast?.("✦ " + b.name + " 升至 Lv." + b.level + "！", "major");
        }
      }
    }

    // 3b. Real-Time Flying-Sword SOS Dispatch from Roaming Peers!
    if (state.activeSos) {
      if (state.totalHours >= state.activeSos.expiresHours) {
        addLog(state, "✉「" + state.activeSos.npcName + "」已自行突围脱险，飞剑传书信号消散。");
        state.entities = state.entities.filter((e) => e.kind !== "sos");
        state.activeSos = null;
        state.sosTimer = 14;
      }
    } else {
      state.sosTimer = (state.sosTimer ?? 8) - hoursDelta;
      if (state.sosTimer <= 0) {
        triggerFlyingSwordSos(state, callbacks);
      }
    }

    // Helper to fetch valid assigned sanctuary worker beast
    const getWorker = (postId) => {
      const uidW = state.sanctuary.workers?.[postId];
      if (!uidW || state.activeUids.includes(uidW)) return null;
      return state.beasts.find((b) => b.uid === uidW) || null;
    };

    // Real-time egg incubation (Beize perk + Incubator worker!)
    if (state.sanctuary.egg) {
      const eggBoost = hasFactionPerk(state, "beize", 2) ? 1.5 : 1;
      const incW = getWorker("incubator");
      const incMult = incW ? (["wood", "earth"].includes(incW.elem) ? 2.1 : 1.75) : 1;
      state.sanctuary.egg.progress += hoursDelta * (state.meditating ? 14 : 7.5) * eggBoost * incMult;
      if (state.sanctuary.egg.progress >= state.sanctuary.egg.maxProgress) {
        const eggInfo = state.sanctuary.egg;
        state.sanctuary.egg = null;
        const workerTalBoost = incW ? 0.16 : 0;
        const nb = createBeast(eggInfo.speciesId, 1, {
          rare: !!eggInfo.bred,
          talentId: eggInfo.talentId || rollTalent((eggInfo.bred ? 0.38 : 0) + workerTalBoost),
          inheritedTraits: eggInfo.inheritedTraits || {}
        });
        nb.bond = 78;
        state.beasts.push(nb);
        if (state.activeUids.length < realmObj.maxActive) state.activeUids.push(nb.uid);
        const talName = D.TALENTS[nb.talentId]?.name || "";
        addLog(state, "✦【兽卵破壳！】孵出「" + nb.name + "」（" + talName + " · " + nb.mark + "）！");
        callbacks?.onToast?.("🥚 破壳出世：" + nb.name + "（" + talName + "）！", "major");
      }
    }

    // Real-time 3 farm plots (Beize perk + Farm worker auto-harvest & auto-replant!)
    const farmW = getWorker("farm");
    const farmMult = farmW ? (["water", "wood"].includes(farmW.elem) ? 1.9 : 1.55) : 1;
    for (let i = 0; i < state.sanctuary.plots.length; i++) {
      const pl = state.sanctuary.plots[i];
      if (!pl) continue;
      if (!pl.ready) {
        const soilMult = D.ITEMS[pl.itemId]?.elem === state.sanctuary.soil ? 1.5 : 1;
        const repMult = hasFactionPerk(state, "beize", 0) ? 1.3 : 1;
        pl.progress += hoursDelta * soilMult * repMult * farmMult;
        if (pl.progress >= pl.durationHours) {
          pl.progress = pl.durationHours;
          pl.ready = true;
          if (!farmW) {
            addLog(state, "🌱 空间灵田「" + D.ITEMS[pl.itemId].name + "」已成熟，可一键采收！");
            callbacks?.onToast?.("🌱 灵田成熟：" + D.ITEMS[pl.itemId].name, "gain");
          }
        }
      }
      // If a Farm Worker is stationed, auto-harvest & auto-replant seamlessly!
      if (pl.ready && farmW) {
        const itemId = pl.itemId;
        const qty = (D.ITEMS[itemId]?.elem === state.sanctuary.soil ? 3 : 2) + (hasFactionPerk(state, "beize", 1) ? 1 : 0);
        addItem(state, itemId, qty - 1); // harvest qty & replant 1 seed automatically!
        state.sanctuary.plots[i] = { itemId, progress: 0, durationHours: 14, ready: false };
        addLog(state, "🌱【护苗代管】" + farmW.name + "自动采收并补种「" + D.ITEMS[itemId].name + "」（净入库 +" + (qty - 1) + "）！");
        callbacks?.onToast?.("🌱 " + farmW.name + "自动采收「" + D.ITEMS[itemId].name + "」+" + (qty - 1), "gain");
      }
    }

    // Alchemy Furnace & Patrol Treasure Workers real-time automation!
    state.sanctuary.workTimers ||= { alchemy: 0, patrol: 0 };
    const alcW = getWorker("alchemy");
    if (alcW) {
      state.sanctuary.workTimers.alchemy += hoursDelta;
      if (state.sanctuary.workTimers.alchemy >= 8) {
        state.sanctuary.workTimers.alchemy -= 8;
        const pool = ["thunder_talisman", "frost_net", "capture_seal", "herb_dew", "spirit_pill"];
        const pick = pool[Math.floor(Math.random() * ((alcW.tier || 1) >= 4 ? pool.length : 4))];
        addItem(state, pick, 1);
        addLog(state, "⚗【丹炉代炼】" + alcW.name + "看火成丹，自动炼出「" + D.ITEMS[pick].name + "」×1！");
        callbacks?.onToast?.("⚗ " + alcW.name + "炼出「" + D.ITEMS[pick].name + "」×1", "gain");
      }
    }
    const patW = getWorker("patrol");
    if (patW) {
      state.sanctuary.workTimers.patrol += hoursDelta;
      if (state.sanctuary.workTimers.patrol >= 6) {
        state.sanctuary.workTimers.patrol -= 6;
        const sGain = 18 + (patW.tier || 1) * 5;
        state.stones += sGain;
        const lootPool = (patW.tier || 1) >= 4
          ? ["cold_algae", "thunder_sand", "herb_dew", "rock_core", "spirit_pill", "mystery_egg"]
          : ["cold_algae", "thunder_sand", "herb_dew", "rock_core", "fish"];
        const drop = lootPool[Math.floor(Math.random() * lootPool.length)];
        addItem(state, drop, 1);
        addLog(state, "🧭【寻宝归来】" + patW.name + "外出游历带回灵石 +" + sGain + "、「" + D.ITEMS[drop].name + "」×1！");
        callbacks?.onToast?.("🧭 " + patW.name + "寻宝带回 +" + sGain + "石 & " + D.ITEMS[drop].name, "major");
      }
    }

    // 4. Update Roaming World Entities (Wild Beasts, Caravans, Bandits, Resources)
    for (let i = state.entities.length - 1; i >= 0; i--) {
      const ent = state.entities[i];
      if (ent.cooldown > 0) ent.cooldown = Math.max(0, ent.cooldown - dt);

      if (ent.kind === "resource") {
        if (Math.hypot(p.x - ent.x, p.y - ent.y) < 34) {
          addItem(state, ent.itemId, 1);
          state.entities.splice(i, 1);
          addLog(state, "在途中采得「" + ent.name + "」×1");
          callbacks?.onGather?.(ent);
          continue;
        }
      } else if (ent.kind === "caravan") {
        const dest = D.LANDMARKS.find((l) => l.id === ent.goingTo);
        const dx = dest.x - ent.x;
        const dy = dest.y - ent.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 24) {
          ent.goingTo = ent.goingTo === ent.toId ? ent.fromId : ent.toId;
        } else {
          ent.x += (dx / dist) * ent.speed * dt;
          ent.y += (dy / dist) * ent.speed * dt;
        }
      } else if (ent.kind === "npc") {
        // Living Roaming Cultivator NPC patrols route across the world!
        const destId = ent.route?.[ent.routeIdx || 0];
        const dest = D.LANDMARKS.find((l) => l.id === destId) || D.LANDMARKS[0];
        const dx = dest.x - ent.x;
        const dy = dest.y - ent.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 26) {
          ent.routeIdx = ((ent.routeIdx || 0) + 1) % ent.route.length;
        } else {
          ent.x += (dx / dist) * ent.speed * dt;
          ent.y += (dy / dist) * ent.speed * dt;
        }
      } else if (ent.kind === "wild") {
        if (ent.wait > 0) {
          ent.wait -= dt;
        } else {
          const dx = ent.tx - ent.x;
          const dy = ent.ty - ent.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            const ang = Math.random() * Math.PI * 2;
            const r = 45 + Math.random() * 140;
            ent.tx = Math.max(80, Math.min(D.MAP_W - 80, ent.homeX + Math.cos(ang) * r));
            ent.ty = Math.max(80, Math.min(D.MAP_H - 80, ent.homeY + Math.sin(ang) * r));
            ent.wait = 1.2 + Math.random() * 2.5;
          } else {
            ent.x += (dx / dist) * ent.speed * dt;
            ent.y += (dy / dist) * ent.speed * dt;
          }
        }
        // Encounter wild beast on contact!
        if (ent.cooldown <= 0 && Math.hypot(p.x - ent.x, p.y - ent.y) < 32) {
          ent.cooldown = 8;
          callbacks?.onEncounter?.(ent);
          return;
        }
      } else if (ent.kind === "bandit") {
        const dPlayer = Math.hypot(p.x - ent.x, p.y - ent.y);
        const inTownSafe = D.LANDMARKS.some((l) => l.kind === "town" && Math.hypot(p.x - l.x, p.y - l.y) <= l.radius + 75);
        // Bandits actively chase you outside town safe zones!
        if (!inTownSafe && dPlayer < 175 && ent.cooldown <= 0) {
          ent.x += ((p.x - ent.x) / Math.max(1, dPlayer)) * (ent.speed * 1.35) * dt;
          ent.y += ((p.y - ent.y) / Math.max(1, dPlayer)) * (ent.speed * 1.35) * dt;
          if (dPlayer < 32) {
            ent.cooldown = 10;
            callbacks?.onEncounter?.(ent);
            return;
          }
        } else {
          const dx = ent.tx - ent.x;
          const dy = ent.ty - ent.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 12) {
            const ang = Math.random() * Math.PI * 2;
            ent.tx = Math.max(90, Math.min(D.MAP_W - 90, ent.homeX + Math.cos(ang) * 140));
            ent.ty = Math.max(90, Math.min(D.MAP_H - 90, ent.homeY + Math.sin(ang) * 120));
          } else {
            ent.x += (dx / dist) * ent.speed * dt;
            ent.y += (dy / dist) * ent.speed * dt;
          }
        }
      } else if (ent.kind === "boss") {
        if (ent.cooldown <= 0 && Math.hypot(p.x - ent.x, p.y - ent.y) < 42) {
          ent.cooldown = 12;
          callbacks?.onEncounter?.(ent);
          return;
        }
      } else if (ent.kind === "elite") {
        // Seasonal Elite King patrols its domain
        const dx = ent.tx - ent.x;
        const dy = ent.ty - ent.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 12) {
          const ang = Math.random() * Math.PI * 2;
          ent.tx = Math.max(90, Math.min(D.MAP_W - 90, ent.homeX + Math.cos(ang) * 130));
          ent.ty = Math.max(90, Math.min(D.MAP_H - 90, ent.homeY + Math.sin(ang) * 110));
        } else {
          ent.x += (dx / dist) * ent.speed * dt;
          ent.y += (dy / dist) * ent.speed * dt;
        }
        if (ent.cooldown <= 0 && Math.hypot(p.x - ent.x, p.y - ent.y) < 38) {
          ent.cooldown = 12;
          callbacks?.onEncounter?.(ent);
          return;
        }
      } else if (ent.kind === "omen") {
        if (ent.cooldown <= 0 && Math.hypot(p.x - ent.x, p.y - ent.y) < 34) {
          ent.cooldown = 14;
          callbacks?.onOmen?.(ent);
          return;
        }
      } else if (ent.kind === "sos") {
        if (ent.cooldown <= 0 && Math.hypot(p.x - ent.x, p.y - ent.y) < 40) {
          ent.cooldown = 10;
          callbacks?.onEncounter?.(ent);
          return;
        }
      }
    }

    // Periodically replenish wild beasts, resources & glowing omens across the 5-domain continent
    if (Math.random() < dt * 0.35) {
      const resCount = state.entities.filter((e) => e.kind === "resource").length;
      const wildCount = state.entities.filter((e) => e.kind === "wild").length;
      const omenCount = state.entities.filter((e) => e.kind === "omen").length;
      const wildLms = D.LANDMARKS.filter((l) => l.kind === "wild" || l.kind === "secret");
      if (resCount < 18) spawnResourceNear(state, wildLms[Math.floor(Math.random() * wildLms.length)]);
      if (wildCount < 20) spawnWildNear(state, wildLms[Math.floor(Math.random() * wildLms.length)]);
      if (omenCount < 6) {
        const unlockedOmens = state.entities.filter((e) => e.kind === "omen" && isPointUnlocked(state, e.x, e.y)).length;
        spawnOmen(state, unlockedOmens < 2 ? "baiyu_domain" : null);
      }
    }
  }

  // ==================== RAISING & CULTIVATION ACTIONS ====================
  function feedBeast(state, beastUid, itemId) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    const item = D.ITEMS[itemId];
    if (!b || !item || (state.items[itemId] || 0) <= 0) return { ok: false, text: "缺少对应灵材或灵兽。" };
    addItem(state, itemId, -1);
    const sp = D.SPECIES[b.speciesId];
    const fav = sp.fav.includes(itemId);

    if (itemId === "heaven_pill") {
      b.maxHp += 45; b.atk += 12; b.bond = Math.min(100, b.bond + 25);
      const r = grantBeastExp(b, 320);
      b.hp = effectiveStats(b).maxHp;
      addLog(state, "✦ " + b.name + "吞服【天品洗髓丹】，脱胎换骨，全属性暴涨！");
      return { ok: true, text: b.name + " 气血+45、攻+12、经验+320" + (r.leveled ? "，直升 " + r.leveled + " 级！" : "！"), leveled: r.leveled, learned: r.learned };
    }

    const repExpBonus = hasFactionPerk(state, "baiyu", 2) ? 1.2 : 1;
    const expGain = Math.round((item.exp || 20) * (fav ? 1.35 : 1) * repExpBonus);
    const bondGain = itemId === "grand_pill" ? 20 : itemId === "spirit_pill" ? 16 : fav ? 12 : 6;
    if (item.elem) b.affinities[item.elem] = (b.affinities[item.elem] || 0) + (item.price >= 15 ? 18 : 10);
    b.bond = Math.min(100, b.bond + bondGain);
    const { leveled, learned } = grantBeastExp(b, expGain);
    b.hp = Math.min(effectiveStats(b).maxHp, b.hp + (itemId === "spirit_pill" || itemId === "grand_pill" ? 999 : 35));

    let msg = b.name + " 经验 +" + expGain + "、亲密 +" + bondGain;
    if (leveled > 0) msg += " · 升至 Lv." + b.level + "！";
    if (learned.length) msg += " · 领悟「" + learned.join("、") + "」！";
    if (readyEvolution(b, state)) msg += " 【✦ 可破茧进化！】";
    addLog(state, "投喂「" + item.name + "」：" + msg);
    return { ok: true, text: msg, leveled, learned };
  }

  function batchFeedBeast(state, beastUid, itemId, maxCount = 5) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到灵兽。" };
    let fed = 0;
    let totalLv = 0;
    const nextTier = getNextTierInfo(b);
    while (fed < maxCount && (state.items[itemId] || 0) > 0 && b.level < 25) {
      const r = feedBeast(state, beastUid, itemId);
      if (!r.ok) break;
      fed += 1;
      totalLv += r.leveled || 0;
      // Stop right once we reach the next evolution tier level so no extra mats are wasted!
      if (nextTier && b.level >= nextTier.reqLv) break;
    }
    if (fed === 0) return { ok: false, text: "暂无可投喂材料或已达满级。" };
    return {
      ok: true,
      fed,
      leveled: totalLv,
      text: "连喂「" + D.ITEMS[itemId].name + "」×" + fed + (totalLv > 0 ? "，连升 " + totalLv + " 级至 Lv." + b.level + "！" : "，经验大幅提升！")
    };
  }

  // ==================== ACTIVE SQUAD FORMATION BONDS ====================
  function computeFormations(state) {
    const active = state.activeUids
      .map((id) => state.beasts.find((b) => b.uid === id))
      .filter(Boolean);
    const activeIds = [];
    const elems = new Set();
    const elemCounts = {};
    let hasSaint = false;

    for (const b of active) {
      ensureBeastSchema(b);
      elems.add(b.elem);
      elemCounts[b.elem] = (elemCounts[b.elem] || 0) + 1;
      for (const [tid, rk] of Object.entries(b.traits || {})) {
        if (rk > 0 && ["water", "thunder", "wood", "earth"].includes(tid)) elems.add(tid);
      }
      if ((b.tier || 1) >= 10) hasSaint = true;
    }

    if (elems.has("water") && elems.has("thunder")) activeIds.push("water_thunder");
    if (elems.has("earth") && elems.has("wood")) activeIds.push("earth_wood");
    if (active.length >= 3) activeIds.push("tri_squad");
    if (Object.values(elemCounts).some((c) => c >= 2)) activeIds.push("same_elem");
    if (hasSaint) activeIds.push("saint_aura");

    return activeIds.map((id) => D.FORMATIONS.find((f) => f.id === id)).filter(Boolean);
  }

  // ==================== RESOLVE OPEN-WORLD OMEN ENCOUNTER ====================
  function resolveOmenChoice(state, omenEnt, choiceIdx) {
    const omen = D.OMENS.find((o) => o.id === omenEnt?.omenId);
    const ch = omen?.choices?.[choiceIdx];
    if (!omen || !ch) return { ok: false, text: "奇遇已散去。" };
    if (ch.needItem && (state.items[ch.needItem] || 0) < (ch.needQty || 1)) {
      return { ok: false, text: "行囊缺少「" + D.ITEMS[ch.needItem].name + "」×" + (ch.needQty || 1) + "。" };
    }
    if (ch.needStones && state.stones < ch.needStones) {
      return { ok: false, text: "灵石不足（需 " + ch.needStones + " 灵石）。" };
    }
    if (ch.needItem) addItem(state, ch.needItem, -(ch.needQty || 1));
    if (ch.needStones) state.stones -= ch.needStones;

    // Remove omen from world map
    const eIdx = state.entities.findIndex((e) => e.uid === omenEnt.uid);
    if (eIdx !== -1) state.entities.splice(eIdx, 1);
    state.stats.omensDone = (state.stats.omensDone || 0) + 1;

    const active = state.activeUids.map((id) => state.beasts.find((b) => b.uid === id)).filter(Boolean);
    const realm = getRealm(state);
    let msg = "";
    let triggerBattle = null;

    switch (ch.effect) {
      case "adopt_beast": {
        if (state.beasts.length >= realm.maxRoster) {
          addItem(state, "spirit_pill", 2);
          msg = "御兽空间已满，幼兽依依不舍留下一对「聚灵兽丸」×2 离去！";
        } else {
          const rarePool = ["mist_fox", "gold_snake", "pine_squirrel", "thunder_deer", "salt_camel"];
          const spId = rarePool[Math.floor(Math.random() * rarePool.length)];
          const nb = createBeast(spId, Math.max(2, Math.floor((active[0]?.level || 1) * 0.85)));
          nb.bond = 78;
          state.beasts.push(nb);
          state.stats.captures += 1;
          if (state.activeUids.length < realm.maxActive) state.activeUids.push(nb.uid);
          msg = "✦ 奇遇结缘！收服受伤的「" + nb.name + "」（" + nb.mark + "，Lv." + nb.level + "）入队！";
        }
        break;
      }
      case "qi_bond":
        state.qi += 45;
        for (const b of active) b.bond = Math.min(100, b.bond + 12);
        msg = "善念生道心：真元 +45，出战灵兽亲密 +12！";
        break;
      case "thunder_temper":
        for (const b of active) {
          grantBeastExp(b, 115);
          b.affinities.thunder = (b.affinities.thunder || 0) + 15;
          b.hp = Math.max(10, Math.round(b.hp * 0.88));
        }
        msg = "⚡ 引雷淬体成功！出战全队经验 +115、雷亲和 +15！";
        break;
      case "stele_rub":
        state.qi += 38;
        addItem(state, "thunder_sand", 2);
        msg = "拓得古雷碑文：真元 +38、「雷砂」×2！";
        break;
      case "spring_wash":
        state.player.hp = realm.hp;
        for (const b of active) {
          grantBeastExp(b, 120);
          b.hp = effectiveStats(b).maxHp;
        }
        msg = "💧 灵泉洗髓：全队气血回满，出战灵兽经验 +120！";
        break;
      case "spring_bottle":
        addItem(state, "herb_dew", 2);
        addItem(state, "water_skin", 2);
        msg = "满载灵泉而归：「百草灵露」×2、「清水囊」×2！";
        break;
      case "ambush_reward":
        triggerBattle = {
          uid: uid("omen_bandit"),
          kind: "bandit",
          name: "劫商黑风双煞",
          elem: "thunder",
          level: Math.max(2, Math.min(8, Math.round((active[0]?.level || 2) * 0.8))),
          bonusStones: 95,
          bonusItem: "mystery_egg"
        };
        msg = "你仗剑拦下黑风双煞，护商恶战一触即发！（胜获 95灵石 + 裂纹兽卵×1！）";
        break;
      case "merchant_trade":
        addItem(state, "cold_algae", 2);
        addItem(state, "rock_core", 1);
        msg = "行商感激涕零，回赠「寒玉藻」×2、「岩心石」×1！";
        break;
      case "altar_pray": {
        addItem(state, "spirit_pill", 1);
        const gearPool = Object.keys(D.GEARS);
        if (Math.random() < 0.45) {
          const g = gearPool[Math.floor(Math.random() * gearPool.length)];
          state.gears.push(g);
          msg = "✦ 古坛显圣！赐下「聚灵兽丸」×1 与灵饰【" + D.GEARS[g].name + "】！";
        } else {
          addItem(state, "heaven_pill", 1);
          msg = "✦ 古坛显圣！赐下「聚灵兽丸」×1 与冲圣至宝【天品洗髓丹】×1！";
        }
        break;
      }
      case "altar_meditate":
        state.qi += 58;
        msg = "观古坛纹路悟道：真元 +58！";
        break;
      case "elder_teach":
        state.stones += 35;
        for (const b of active) {
          grantBeastExp(b, 145);
          b.bond = Math.min(100, b.bond + 15);
        }
        msg = "✦ 老翁传授御兽古诀：出战灵兽经验 +145、亲密 +15、赠灵石 +35！";
        break;
      case "elder_gift":
        addItem(state, "spirit_pill", 1);
        addItem(state, "capture_seal", 2);
        msg = "老翁笑赠「聚灵兽丸」×1、「灵契收兽符」×2！";
        break;
      case "take_egg":
        addItem(state, "mystery_egg", 1);
        msg = "小心捧得「裂纹兽卵」×1，可去御兽空间温槽孵化！";
        break;
      case "boost_sanctuary":
        if (state.sanctuary.egg) state.sanctuary.egg.progress = Math.min(state.sanctuary.egg.maxProgress, state.sanctuary.egg.progress + 60);
        for (const pl of state.sanctuary.plots) {
          if (pl && !pl.ready) {
            pl.progress = Math.min(pl.durationHours, pl.progress + pl.durationHours * 0.55);
            if (pl.progress >= pl.durationHours) pl.ready = true;
          }
        }
        addItem(state, "herb_dew", 1);
        msg = "✦ 灵巢暖气灌注御兽空间：孵卵与灵田进度大跃升，另得「百草灵露」×1！";
        break;
      case "buy_heaven_pill":
        addItem(state, "heaven_pill", 1);
        msg = "✦ 购得冲圣至宝【天品洗髓丹】×1！";
        break;
      case "broker_mats": {
        const mats = ["cold_algae", "thunder_sand", "herb_dew", "rock_core"];
        const m1 = mats[Math.floor(Math.random() * mats.length)];
        const m2 = mats[Math.floor(Math.random() * mats.length)];
        addItem(state, m1, 1);
        addItem(state, m2, 1);
        msg = "互通消息获赠进化灵材：「" + D.ITEMS[m1].name + "」×1、「" + D.ITEMS[m2].name + "」×1！";
        break;
      }
      default:
        msg = "奇遇已结。";
    }

    addLog(state, "【奇遇·" + omen.title + "】" + msg);
    return { ok: true, text: msg, triggerBattle };
  }

  function upgradeBeastSkill(state, beastUid, skillId) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到灵兽。" };
    const lv = b.skillLevels[skillId] || 1;
    if (lv >= 5) return { ok: false, text: "此招式已臻化境（满级 5 级）！" };
    const cost = Math.round(lv * 22 * (hasFactionPerk(state, "qilei", 0) ? 0.75 : 1));
    if (state.stones < cost) return { ok: false, text: "需 " + cost + " 灵石研习强化招式。" };
    state.stones -= cost;
    b.skillLevels[skillId] = lv + 1;
    const sk = b.skills.find((s) => s.id === skillId);
    if (sk) sk.mult = +(sk.mult + 0.22).toFixed(2);
    return { ok: true, text: "招式「" + (sk?.name || skillId) + "」升至 " + (lv + 1) + " 重，威力大增！" };
  }

  function equipGear(state, beastUid, gearId) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到灵兽。" };
    const idx = state.gears.indexOf(gearId);
    if (idx === -1) return { ok: false, text: "行囊里没有此灵饰。" };
    if (b.gearId) state.gears.push(b.gearId);
    state.gears.splice(idx, 1);
    b.gearId = gearId;
    b.hp = Math.min(effectiveStats(b).maxHp, b.hp + (D.GEARS[gearId]?.bonusHp || 0));
    return { ok: true, text: b.name + "已佩戴「" + D.GEARS[gearId].name + "」！" };
  }

  function toggleActiveBeast(state, beastUid) {
    const realm = getRealm(state);
    const idx = state.activeUids.indexOf(beastUid);
    if (idx !== -1) {
      if (state.activeUids.length <= 1) return { ok: false, text: "至少保留 1 只出战灵兽。" };
      state.activeUids.splice(idx, 1);
      return { ok: true, text: "已移出出战队列，留在御兽空间静养。" };
    }
    if (state.activeUids.length >= realm.maxActive) {
      return { ok: false, text: "当前境界最多同时出战 " + realm.maxActive + " 只灵兽（破境可扩展至 3 只）！" };
    }
    // Automatically release beast from any Sanctuary worker post when entering combat squad
    if (state.sanctuary.workers) {
      for (const k of Object.keys(state.sanctuary.workers)) {
        if (state.sanctuary.workers[k] === beastUid) state.sanctuary.workers[k] = null;
      }
    }
    state.activeUids.push(beastUid);
    return { ok: true, text: "已编入出战阵型，将在实时战场上齐出战！" };
  }

  function assignWorker(state, postId, beastUid) {
    state.sanctuary.workers ||= { farm: null, incubator: null, alchemy: null, patrol: null };
    if (!beastUid) {
      state.sanctuary.workers[postId] = null;
      return { ok: true, text: "已撤回该灵位驻守灵兽。" };
    }
    if (state.activeUids.includes(beastUid)) {
      return { ok: false, text: "此灵兽正在出战阵型中，请先在「灵兽养成」将其调入空间静养再派驻打工！" };
    }
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b) return { ok: false, text: "未找到该灵兽。" };
    // Clear from any previous worker post
    for (const k of Object.keys(state.sanctuary.workers)) {
      if (state.sanctuary.workers[k] === beastUid) state.sanctuary.workers[k] = null;
    }
    state.sanctuary.workers[postId] = beastUid;
    const post = D.WORKER_POSTS?.find((p) => p.id === postId);
    const bonusTag = post?.favElems?.includes(b.elem) ? "（✦契合属性效率翻倍！）" : "";
    addLog(state, "🏡【空间派驻】" + b.name + "已驻守「" + (post?.name || postId) + "」" + bonusTag);
    return { ok: true, text: b.name + " 已驻守「" + (post?.name || postId) + "」" + bonusTag };
  }

  function getNpcAffinity(state, npcId) {
    return (state.npcAffinity && state.npcAffinity[npcId]) || 0;
  }

  function chatNpc(state, npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg) return { ok: false, text: "未找到同行。" };
    const day = getClock(state).totalDays;
    state.npcChatDay ||= {};
    state.npcAffinity ||= {};
    if (state.npcChatDay[npcId] === day) {
      return { ok: false, text: "今日已与「" + cfg.name + "」论道，明日再聊或赠礼提升好感吧！" };
    }
    state.npcChatDay[npcId] = day;
    state.npcAffinity[npcId] = Math.min(100, (state.npcAffinity[npcId] || 0) + 14);
    state.qi += 18;
    const bonus = state.npcAffinity[npcId] >= 60;
    if (bonus) addItem(state, cfg.tradeItems[1] || "herb_dew", 1);
    return {
      ok: true,
      text: "与「" + cfg.name + "」饮茶论道：好感 +14（当前 " + state.npcAffinity[npcId] + "/100）、真元 +18" + (bonus ? "，莫逆赠礼「" + D.ITEMS[cfg.tradeItems[1] || "herb_dew"].name + "」×1！" : "！")
    };
  }

  function giftNpc(state, npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg) return { ok: false, text: "未找到同行。" };
    if ((state.items[cfg.favItem] || 0) < 1) {
      return { ok: false, text: "缺少「" + D.ITEMS[cfg.favItem].name + "」×1。" };
    }
    addItem(state, cfg.favItem, -1);
    state.npcAffinity ||= {};
    const before = state.npcAffinity[npcId] || 0;
    state.npcAffinity[npcId] = Math.min(100, before + 28);
    state.qi += 20;
    let extra = "";
    if (before < 60 && state.npcAffinity[npcId] >= 60) {
      extra = " ✦ 结为【莫逆道友】，现可邀其助战参战！";
      recordWorldRumor(state, "九州江湖", "你与「" + cfg.title + "·" + cfg.name + "」把酒结交为莫逆道友，同行相助共闯九州！");
    }
    return { ok: true, text: "赠出「" + D.ITEMS[cfg.favItem].name + "」：好感 +28（" + state.npcAffinity[npcId] + "/100）、真元 +20！" + extra };
  }

  function toggleAllyNpc(state, npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg) return { ok: false, text: "未找到同行。" };
    if (state.allyNpcId === npcId) {
      state.allyNpcId = null;
      return { ok: true, text: "已与「" + cfg.name + "」拱手作别，暂缓同行助战。" };
    }
    const aff = getNpcAffinity(state, npcId);
    if (aff < 60 && !state.npcSparsWon?.[npcId]) {
      return { ok: false, text: "需与「" + cfg.name + "」好感达 60（当前 " + aff + "）或切磋获胜折服对方，才可邀其助战！" };
    }
    state.allyNpcId = npcId;
    addLog(state, "🤝【道友助战】「" + cfg.title + "·" + cfg.name + "」已与你结伴同行，将在实时战斗中亲自出招助阵！");
    return { ok: true, text: "✦「" + cfg.name + "」已加入你的实时助战阵型！下次斗法将亲自出剑助阵！" };
  }

  function prepareNpcSpar(state, npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg) return null;
    const sp = D.SPECIES[cfg.speciesId] || D.SPECIES.xi_otter;
    return {
      uid: uid("npc_spar"),
      kind: "npc_spar",
      npcId: cfg.id,
      npcCfg: cfg,
      name: cfg.title + "·" + cfg.name,
      partnerName: cfg.name + "的" + sp.name,
      speciesId: sp.id,
      elem: cfg.elem,
      level: cfg.level
    };
  }

  function buyFromNpc(state, npcId, itemId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    const it = D.ITEMS[itemId];
    if (!cfg || !it) return { ok: false, text: "无效货品。" };
    const aff = getNpcAffinity(state, npcId);
    const price = Math.max(4, Math.round(it.price * (aff >= 60 ? 0.82 : 1.05)));
    if (state.stones < price) return { ok: false, text: "灵石不足（需 " + price + " 灵石）。" };
    state.stones -= price;
    addItem(state, itemId, 1);
    state.npcAffinity ||= {};
    state.npcAffinity[npcId] = Math.min(100, (state.npcAffinity[npcId] || 0) + 5);
    return { ok: true, text: "从「" + cfg.name + "」处购得「" + it.name + "」×1（-" + price + "石，好感+5）！" };
  }

  // ==================== #4: FLYING-SWORD SOS & DAO PARTNER ====================
  function triggerFlyingSwordSos(state, callbacks) {
    // Only dispatch SOS from peers & wild zones inside UNLOCKED domains!
    const unlockedNpcs = (D.ROAMING_NPCS || []).filter((n) => isDomainUnlocked(state, n.domain));
    const unlockedWilds = D.LANDMARKS.filter((l) => l.kind === "wild" && isDomainUnlocked(state, l.domain));
    if (!unlockedNpcs.length || !unlockedWilds.length) return null;
    const cfg = unlockedNpcs[Math.floor(Math.random() * unlockedNpcs.length)];
    const lm = unlockedWilds.find((l) => l.domain === cfg.domain) || unlockedWilds[Math.floor(Math.random() * unlockedWilds.length)];
    let x = Math.max(110, Math.min(D.MAP_W - 110, lm.x + (Math.random() - 0.5) * 120));
    let y = Math.max(110, Math.min(D.MAP_H - 110, lm.y + (Math.random() - 0.5) * 120));
    if (!isPointUnlocked(state, x, y)) { x = lm.x; y = lm.y + 40; }

    state.entities = state.entities.filter((e) => e.kind !== "sos");
    const sosUid = uid("sos");
    const sosEnt = {
      uid: sosUid,
      kind: "sos",
      npcId: cfg.id,
      npcName: cfg.name,
      npcTitle: cfg.title,
      landmarkName: lm.name,
      name: "围攻" + cfg.name + "的妖邪",
      elem: cfg.elem,
      level: Math.max(3, cfg.level),
      x, y,
      cooldown: 0
    };
    state.entities.push(sosEnt);
    state.activeSos = {
      uid: sosUid,
      npcId: cfg.id,
      npcName: cfg.name,
      npcTitle: cfg.title,
      landmarkName: lm.name,
      x, y,
      expiresHours: state.totalHours + 26
    };
    state.sosTimer = 18;
    const msg = "✉【飞剑传书！】" + cfg.title + "「" + cfg.name + "」在" + lm.name + "遭妖邪围攻求援！驰援救下可暴涨 +45 好感！";
    addLog(state, msg);
    callbacks?.onToast?.("✉ 飞剑传书：" + cfg.name + "在" + lm.name + "求救！", "major");
    return state.activeSos;
  }

  function bondDaoPartner(state, npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg) return { ok: false, text: "未找到道友。" };
    const aff = getNpcAffinity(state, npcId);
    if (aff < 85) return { ok: false, text: "需与「" + cfg.name + "」好感达到 85（当前 " + aff + "）才可结为双修道侣/生死挚友！" };
    state.partnerNpcId = npcId;
    state.allyNpcId = npcId;
    state.qi += 90;
    recordWorldRumor(state, "九州佳话", "你与「" + cfg.title + "·" + cfg.name + "」立下同道之誓结为双修道侣，双修打坐效率三倍、天地合击威震九州！");
    return { ok: true, text: "💑 与「" + cfg.name + "」结为双修道侣！解锁【3倍双修打坐】【道侣天地合击】与【跨主血脉繁育】！" };
  }

  function crossBreedWithPartner(state, myBeastUid) {
    if (!state.partnerNpcId) return { ok: false, text: "需先与任意同行结为双修道侣/生死挚友！" };
    if (state.sanctuary.egg) return { ok: false, text: "温槽已有兽卵孵化中，请待破壳后再共育。" };
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === state.partnerNpcId);
    const mine = state.beasts.find((x) => x.uid === myBeastUid) || state.beasts[0];
    if (!cfg || !mine) return { ok: false, text: "未找到可用灵兽。" };
    if (state.stones < 30) return { ok: false, text: "催动跨主双修灵巢需 30 灵石。" };
    state.stones -= 30;
    const inheritedTraits = {};
    for (const [tid, rk] of Object.entries(mine.traits || {})) {
      if (rk > 0 && Object.keys(inheritedTraits).length < 2) inheritedTraits[tid] = 1;
    }
    if (["water", "thunder", "wood", "earth"].includes(cfg.elem) && Object.keys(inheritedTraits).length < 2) {
      inheritedTraits[cfg.elem] = 1;
    }
    const talId = rollTalent(0.55); // High primordial/prodigy roll!
    state.sanctuary.egg = {
      speciesId: cfg.speciesId,
      bred: true,
      talentId: talId,
      inheritedTraits,
      progress: 0,
      maxProgress: 100
    };
    const spName = D.SPECIES[cfg.speciesId]?.name || "灵兽";
    addLog(state, "💑【跨主血脉共育】你的「" + mine.name + "」与道侣「" + cfg.name + "」的本命「" + spName + "」结出奇卵（预测资质：" + D.TALENTS[talId].name + "）！");
    return { ok: true, text: "✦ 跨主共育成功！「" + spName + "」传承灵卵已入温槽（预测资质【" + D.TALENTS[talId].name + "】）！" };
  }

  // ==================== #3: GEAR TEMPERING & AFFIX REFORGING ====================
  function upgradeBeastGear(state, beastUid) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b || !b.gearId) return { ok: false, text: "请先为该灵兽佩戴一件灵饰！" };
    ensureBeastSchema(b);
    const curRank = b.gearRank || 1;
    if (curRank >= 5) return { ok: false, text: "该灵饰已淬炼至【✦圣品】极致！" };
    const nextG = D.GEAR_GRADES[curRank];
    if (state.stones < nextG.costStones) return { ok: false, text: "熔炼升品需 " + nextG.costStones + " 灵石。" };
    state.stones -= nextG.costStones;
    b.gearRank = curRank + 1;
    // Automatically awaken a random affix when reaching 玄品+ if none yet!
    let extra = "";
    if (!b.gearAffix && D.GEAR_AFFIXES?.length) {
      const af = D.GEAR_AFFIXES[Math.floor(Math.random() * D.GEAR_AFFIXES.length)];
      b.gearAffix = af.id;
      extra = " · 觉醒实战词条【" + af.name + "】！";
    }
    b.hp = effectiveStats(b).maxHp;
    const msg = "🔥 灵饰「" + D.GEARS[b.gearId].name + "」熔炼升至【" + nextG.name + "】" + extra;
    addLog(state, msg);
    return { ok: true, text: msg };
  }

  function reforgeGearAffix(state, beastUid) {
    const b = state.beasts.find((x) => x.uid === beastUid);
    if (!b || !b.gearId) return { ok: false, text: "请先为该灵兽佩戴灵饰！" };
    ensureBeastSchema(b);
    const useRock = (state.items.rock_core || 0) > 0;
    if (!useRock && state.stones < 35) return { ok: false, text: "洗炼词条需 1 份「岩心石」或 35 灵石。" };
    if (useRock) addItem(state, "rock_core", -1);
    else state.stones -= 35;

    const pool = D.GEAR_AFFIXES.filter((a) => a.id !== b.gearAffix);
    const picked = pool[Math.floor(Math.random() * pool.length)] || D.GEAR_AFFIXES[0];
    b.gearAffix = picked.id;
    const msg = "✦ 洗炼出极品词条【" + picked.name + "】——" + picked.desc;
    addLog(state, "【灵饰洗炼】" + b.name + "的「" + D.GEARS[b.gearId].name + "」" + msg);
    return { ok: true, affix: picked, text: msg };
  }

  // ==================== #3: ROGUELIKE TAIXU RIFT (5-STAGE 3-CHOICE BLESSINGS) ====================
  function startRift(state) {
    state.activeRift = {
      stage: 1,
      blessings: [],
      pendingChoices: null
    };
    return state.activeRift;
  }

  function prepareRiftStage(state) {
    const rf = state.activeRift;
    if (!rf) return null;
    const active = state.activeUids.map((id) => state.beasts.find((b) => b.uid === id)).filter(Boolean);
    const avgLv = Math.max(3, Math.round(active.reduce((s, b) => s + b.level, 0) / Math.max(1, active.length)));
    const avgAtk = Math.max(20, Math.round(active.reduce((s, b) => s + effectiveStats(b).atk, 0) / Math.max(1, active.length)));
    const stageNames = ["", "第一隙·太虚幻影", "第二隙·碎星魔兽", "第三隙·裂空古将", "第四隙·幽冥双煞", "第五隙·太虚裂隙尊主"];
    const mult = 0.72 + rf.stage * 0.28;
    const elems = ["water", "thunder", "wood", "earth"];
    return {
      uid: uid("rift"),
      kind: "rift",
      riftStage: rf.stage,
      riftBlessings: [...rf.blessings],
      name: stageNames[rf.stage] || ("第" + rf.stage + "隙妖魔"),
      elem: elems[rf.stage % elems.length],
      level: avgLv + rf.stage - 1,
      scaledHp: Math.round((240 + avgAtk * 5.2) * mult),
      scaledAtk: Math.round((16 + avgLv * 4.5 + avgAtk * 0.25) * mult),
      armor: rf.stage >= 5 ? 4 : rf.stage >= 3 ? 3 : 2,
      isBoss: rf.stage === 5
    };
  }

  function rollRiftBlessings(state) {
    const rf = state.activeRift;
    if (!rf) return [];
    const avail = D.RIFT_BLESSINGS.filter((b) => !rf.blessings.includes(b.id));
    const shuffled = [...avail].sort(() => Math.random() - 0.5);
    rf.pendingChoices = shuffled.slice(0, 3).map((b) => b.id);
    return rf.pendingChoices;
  }

  function pickRiftBlessing(state, blessingId) {
    const rf = state.activeRift;
    if (!rf || !rf.pendingChoices?.includes(blessingId)) return { ok: false, text: "无效祝福。" };
    rf.blessings.push(blessingId);
    rf.pendingChoices = null;
    rf.stage += 1;
    const bObj = D.RIFT_BLESSINGS.find((x) => x.id === blessingId);
    return { ok: true, text: "✦ 获得太虚仙法祝福【" + (bObj?.name || blessingId) + "】！准备迎战第 " + rf.stage + " 隙！" };
  }

  // ==================== #2: AUCTION HOUSE & BLIND APPRAISAL ====================
  function openOrRefreshAuction(state, forceNew = false) {
    const seasonTag = getClock(state).year + "_" + getClock(state).season.id;
    if (!forceNew && state.auctionState && state.auctionState.seasonTag === seasonTag) {
      return state.auctionState;
    }
    const shuffled = [...D.AUCTION_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    state.auctionState = {
      seasonTag,
      lotIdx: 0,
      lots: shuffled.map((l) => ({
        ...l,
        currentBid: l.basePrice,
        leader: "拍卖行底价",
        sold: false,
        wonByPlayer: false,
        rounds: 0,
        chatter: "「起拍价 " + l.basePrice + " 灵石！诸位道友请出价！」"
      }))
    };
    return state.auctionState;
  }

  function grantAuctionLot(state, lot) {
    if (lot.kind === "chaos_egg") {
      const rarePool = ["abyss_dragon", "ember_crow", "ink_crane", "thunder_ape", "frost_carp"];
      const spId = rarePool[Math.floor(Math.random() * rarePool.length)];
      if (!state.sanctuary.egg) {
        state.sanctuary.egg = { speciesId: spId, bred: true, talentId: "primordial", inheritedTraits: { thunder: 1 }, progress: 15, maxProgress: 100 };
        return "✦ 太古混沌兽卵已直入温槽（必出【✦太古遗种·" + D.SPECIES[spId].name + "】）！";
      }
      addItem(state, "mystery_egg", 2);
      return "温槽已满，化作「裂纹兽卵」×2 收入行囊！";
    }
    if (lot.kind === "gear") {
      state.gears.push(lot.gearId);
      return "获传说灵饰【" + D.GEARS[lot.gearId].name + "】！";
    }
    if (lot.kind === "talisman_pack") {
      addItem(state, "thunder_talisman", 3);
      addItem(state, "frost_net", 3);
      return "获「引雷符」×3、「玄冰水网」×3！";
    }
    addItem(state, lot.itemId, lot.qty || 1);
    return "获「" + D.ITEMS[lot.itemId].name + "」×" + (lot.qty || 1) + "！";
  }

  function bidAuction(state, lotIdx, increment = 20, buyNow = false) {
    const auc = openOrRefreshAuction(state);
    const lot = auc.lots[lotIdx];
    if (!lot || lot.sold) return { ok: false, text: "此拍品已落槌成交。" };
    const offer = buyNow ? lot.buyNow : (lot.leader === "拍卖行底价" ? lot.basePrice : lot.currentBid + increment);
    if (state.stones < offer) return { ok: false, text: "灵石不足（需 " + offer + " 灵石）。" };

    if (buyNow) {
      state.stones -= offer;
      lot.currentBid = offer;
      lot.leader = "你";
      lot.sold = true;
      lot.wonByPlayer = true;
      const prizeMsg = grantAuctionLot(state, lot);
      lot.chatter = "「🔨 咚！一口价 " + offer + " 灵石落槌成交！全场哗然！」";
      addLog(state, "🔨【万宝拍卖会】以 " + offer + " 灵石拍下「" + lot.name + "」——" + prizeMsg);
      return { ok: true, won: true, text: "🔨 竞拍成功！" + prizeMsg };
    }

    lot.currentBid = offer;
    lot.leader = "你";
    lot.rounds += 1;

    // Simulate rival NPC counter-bid! Friendly peers yield much sooner!
    const rival = D.ROAMING_NPCS[Math.floor(Math.random() * D.ROAMING_NPCS.length)];
    const aff = getNpcAffinity(state, rival.id);
    const maxWilling = Math.round(lot.buyNow * (aff >= 60 ? 0.72 : 0.88));
    if (lot.currentBid < maxWilling && lot.rounds < 3 && Math.random() < (aff >= 60 ? 0.45 : 0.72)) {
      const counter = Math.min(lot.buyNow - 5, lot.currentBid + 15 + Math.floor(Math.random() * 15));
      lot.currentBid = counter;
      lot.leader = rival.name;
      lot.chatter = "「" + rival.name + " 举牌加价至 " + counter + " 灵石：『此宝合我心意，诸位承让！』」";
      return { ok: true, won: false, text: rival.name + " 竞价至 " + counter + " 灵石！继续加价或一口价秒拍！" };
    } else {
      // Hammer falls — YOU WIN!
      state.stones -= offer;
      lot.sold = true;
      lot.wonByPlayer = true;
      const prizeMsg = grantAuctionLot(state, lot);
      lot.chatter = "「" + rival.name + " 拱手放弃，🔨 " + offer + " 灵石落槌！恭喜你拍得此宝！」";
      addLog(state, "🔨【万宝拍卖会】以 " + offer + " 灵石拍得「" + lot.name + "」——" + prizeMsg);
      return { ok: true, won: true, text: "🔨 落槌成交！以 " + offer + " 灵石赢下「" + lot.name + "」——" + prizeMsg };
    }
  }

  function consignToAuction(state, kind, id) {
    if (kind === "gear") {
      const idx = state.gears.indexOf(id);
      if (idx === -1) return { ok: false, text: "行囊无此未佩戴灵饰。" };
      const g = D.GEARS[id];
      state.gears.splice(idx, 1);
      const soldFor = Math.round(g.price * (1.35 + Math.random() * 0.45));
      state.stones += soldFor;
      addLog(state, "🔨【寄拍大赚】灵饰「" + g.name + "」引发众修哄抢，拍出 " + soldFor + " 灵石高价！");
      return { ok: true, text: "🔨 众修争抢落槌！「" + g.name + "」寄拍卖出 +" + soldFor + " 灵石！" };
    }
    if ((state.items[id] || 0) < 1) return { ok: false, text: "行囊无此奇珍。" };
    const it = D.ITEMS[id];
    addItem(state, id, -1);
    const soldFor = Math.round(it.price * (1.4 + Math.random() * 0.45));
    state.stones += soldFor;
    addLog(state, "🔨【寄拍大赚】奇珍「" + it.name + "」拍出 " + soldFor + " 灵石高价！");
    return { ok: true, text: "🔨 寄拍落槌！「" + it.name + "」卖出 +" + soldFor + " 灵石！" };
  }

  function appraiseMysteryBox(state, tier = "stone") {
    const cost = tier === "cocoon" ? 95 : 45;
    if (state.stones < cost) return { ok: false, text: "灵石不足（需 " + cost + " 灵石）。" };
    state.stones -= cost;
    const r = Math.random();
    if (tier === "cocoon") {
      if (r < 0.28) {
        const gPool = ["moon_bell", "dragon_seal", "pine_pouch", "thunder_ring"];
        const g = gPool[Math.floor(Math.random() * gPool.length)];
        state.gears.push(g);
        return { ok: true, jackpot: true, text: "✦【切出大宝！】太古裂茧绽放金光，现出珍稀灵饰【" + D.GEARS[g].name + "】！" };
      } else if (r < 0.58) {
        addItem(state, "heaven_pill", 1);
        return { ok: true, jackpot: true, text: "✦【切出仙丹！】茧心竟藏有一枚【天品洗髓丹】×1！" };
      } else if (r < 0.85) {
        const rarePool = ["abyss_dragon", "ember_crow", "ink_crane", "thunder_ape"];
        const spId = rarePool[Math.floor(Math.random() * rarePool.length)];
        const realm = getRealm(state);
        if (state.beasts.length < realm.maxRoster) {
          const nb = createBeast(spId, 3, { rare: true });
          state.beasts.push(nb);
          return { ok: true, jackpot: true, text: "✦【古茧现灵兽！】竟破茧跃出一只【" + D.TALENTS[nb.talentId].name + "·" + nb.name + "】入队！" };
        }
        addItem(state, "spirit_pill", 3);
        return { ok: true, text: "开出「聚灵兽丸」×3（御兽空间已满）！" };
      }
      addItem(state, "mystery_egg", 1);
      addItem(state, "spirit_pill", 2);
      return { ok: true, text: "开出「裂纹兽卵」×1 与「聚灵兽丸」×2！" };
    } else {
      if (r < 0.25) {
        const gPool = ["water_bead", "thunder_ring", "stone_plate", "pine_pouch"];
        const g = gPool[Math.floor(Math.random() * gPool.length)];
        state.gears.push(g);
        return { ok: true, jackpot: true, text: "✦【玄石出绿！】一刀切出灵饰【" + D.GEARS[g].name + "】！" };
      } else if (r < 0.55) {
        addItem(state, "spirit_pill", 2);
        return { ok: true, text: "玄石切出「聚灵兽丸」×2！" };
      } else if (r < 0.82) {
        addItem(state, "thunder_sand", 2);
        addItem(state, "cold_algae", 2);
        return { ok: true, text: "切出双系进化奇材「雷砂」×2、「寒玉藻」×2！" };
      }
      addItem(state, "rock_core", 3);
      return { ok: true, text: "切出洗炼奇石「岩心石」×3（可用于灵饰洗炼极品词条）！" };
    }
  }

  function breakthrough(state) {
    const cur = getRealm(state);
    if (state.realm >= D.REALMS.length - 1) return { ok: false, text: "已达化神大尊巅峰！" };
    if (state.qi < cur.qiReq) return { ok: false, text: "真元尚差 " + Math.ceil(cur.qiReq - state.qi) + "，可打坐修炼或服破境固元丹。" };
    const sReq = cur.stoneReq || 0;
    if (state.stones < sReq) return { ok: false, text: "护法破境需 " + sReq + " 灵石（当前 " + state.stones + "），可跑商/打擂赚取！" };
    state.qi -= cur.qiReq;
    state.stones -= sReq;
    state.realm += 1;
    const next = getRealm(state);
    state.player.maxHp = next.hp;
    state.player.hp = next.hp;
    for (const b of state.beasts) {
      b.maxHp += 14; b.atk += 3; b.hp = effectiveStats(b).maxHp;
    }
    const unlockedDom = next.unlockDomain && next.unlockDomain !== cur.unlockDomain
      ? D.DOMAINS.find((d) => d.id === next.unlockDomain)
      : null;
    if (unlockedDom) {
      recordWorldRumor(state, unlockedDom.short, "✦【破境开疆！】" + state.originName + "踏入「" + next.name + "」，云海界障应声而裂，全新大域【" + unlockedDom.name + "】（Lv." + unlockedDom.lvMin + "~" + unlockedDom.lvMax + "）正式开放！");
    }
    addLog(state, "✦【境界突破！】成功踏入「" + next.name + "」——" + next.perk);
    return {
      ok: true,
      unlockedDom,
      text: "✦ 突破至「" + next.name + "」！" + (unlockedDom ? "已破开界障解封【" + unlockedDom.name + "】！" : next.perk)
    };
  }

  function plantPlot(state, plotIdx, itemId) {
    if (state.sanctuary.plots[plotIdx]) return { ok: false, text: "此块灵田正在生长中。" };
    if ((state.items[itemId] || 0) <= 0) return { ok: false, text: "缺少对应灵材。" };
    addItem(state, itemId, -1);
    state.sanctuary.plots[plotIdx] = { itemId, progress: 0, durationHours: 14, ready: false };
    return { ok: true, text: "种下「" + D.ITEMS[itemId].name + "」，随大地图时间流逝将自动成熟！" };
  }

  function harvestPlot(state, plotIdx) {
    const pl = state.sanctuary.plots[plotIdx];
    if (!pl || !pl.ready) return { ok: false, text: "尚未成熟。" };
    const qty = (D.ITEMS[pl.itemId]?.elem === state.sanctuary.soil ? 3 : 2) + (hasFactionPerk(state, "beize", 1) ? 1 : 0);
    addItem(state, pl.itemId, qty);
    state.sanctuary.plots[plotIdx] = null;
    return { ok: true, text: "采收「" + D.ITEMS[pl.itemId].name + "」×" + qty + "！" };
  }

  function breedBeasts(state, uidA, uidB) {
    if (state.sanctuary.egg) return { ok: false, text: "温槽已有兽卵孵化中，请待破壳后再繁育。" };
    if (!uidA || !uidB || uidA === uidB) return { ok: false, text: "请选择 2 只不同的灵兽进行血脉繁育。" };
    const a = state.beasts.find((x) => x.uid === uidA);
    const b = state.beasts.find((x) => x.uid === uidB);
    if (!a || !b) return { ok: false, text: "未找到所选灵兽。" };
    if ((a.tier || 1) < 2 && (b.tier || 1) < 2) return { ok: false, text: "至少需有 1 只灵兽达到【二阶】才可开启血脉繁育！" };
    if (state.stones < 25) return { ok: false, text: "催动繁育灵阵需 25 灵石。" };
    state.stones -= 25;

    // Offspring inherits species from one parent + up to 2 special bloodline traits + elevated talent!
    const pickParent = Math.random() < 0.5 ? a : b;
    const inheritedTraits = {};
    for (const parent of [a, b]) {
      for (const [tid, rk] of Object.entries(parent.traits || {})) {
        if (rk > 0 && Object.keys(inheritedTraits).length < 2) inheritedTraits[tid] = 1;
      }
    }
    const tierBoost = Math.min(0.48, ((a.tier || 1) + (b.tier || 1)) * 0.035);
    const talId = rollTalent(0.28 + tierBoost);
    state.sanctuary.egg = {
      speciesId: pickParent.speciesId,
      bred: true,
      talentId: talId,
      inheritedTraits,
      progress: 0,
      maxProgress: 100
    };
    const traitCount = Object.keys(inheritedTraits).length;
    addLog(state, "🧬【双兽血脉繁育】" + a.name + " 与 " + b.name + " 结出灵卵入温槽（先天资质：" + D.TALENTS[talId].name + (traitCount ? "，继承 " + traitCount + " 道异脉！" : "）"));
    return { ok: true, text: "繁育灵卵已入温槽！预测资质【" + D.TALENTS[talId].name + "】" + (traitCount ? "，已继承父母异化血脉！" : "！") };
  }

  function donateFaction(state, factionId) {
    const f = D.FACTIONS?.[factionId];
    if (!f) return { ok: false, text: "无效势力。" };
    if ((state.items[f.giftItem] || 0) < 1) {
      return { ok: false, text: "缺少「" + D.ITEMS[f.giftItem].name + "」×1，无法赠礼。" };
    }
    addItem(state, f.giftItem, -1);
    addRep(state, factionId, 30);
    state.qi += 12;
    return { ok: true, text: "向「" + f.name + "」献上「" + D.ITEMS[f.giftItem].name + "」：声望 +30、真元 +12！" };
  }

  function setStance(state, stanceId) {
    const s = D.STANCES?.find((x) => x.id === stanceId);
    if (!s) return { ok: false, text: "无效心法。" };
    state.stance = s.id;
    return { ok: true, text: "已切换修士秘传心法：「" + s.name + "」！" };
  }

  function placeEgg(state) {
    if (state.sanctuary.egg) return { ok: false, text: "温槽已有兽卵孵化中。" };
    if ((state.items.mystery_egg || 0) <= 0) return { ok: false, text: "行囊里没有裂纹兽卵（可去西盐大集购买）。" };
    addItem(state, "mystery_egg", -1);
    const pool = ["rock_turtle", "mist_fox", "gold_snake", "pine_squirrel", "river_yuan", "ink_crane", "frost_carp", "thunder_ape", "jade_mantis", "ember_crow", "abyss_dragon"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.sanctuary.egg = { speciesId: pick, progress: 0, maxProgress: 100 };
    return { ok: true, text: "裂纹兽卵已入温槽！随实时时间自动孵化，打坐时速度翻倍！" };
  }

  function craftRecipe(state, idx) {
    const r = D.RECIPES[idx];
    if (!r) return { ok: false, text: "配方无效。" };
    const [a, b] = r.inputs;
    if ((state.items[a] || 0) < 1 || (state.items[b] || 0) < 1) return { ok: false, text: "材料不足。" };
    addItem(state, a, -1);
    addItem(state, b, -1);
    // Check Alchemy Furnace Worker for double-yield proc!
    const alcUid = state.sanctuary.workers?.alchemy;
    const alcW = alcUid && !state.activeUids.includes(alcUid) ? state.beasts.find((x) => x.uid === alcUid) : null;
    const dblChance = alcW ? (["thunder", "earth"].includes(alcW.elem) ? 0.65 : 0.45) : 0;
    const qty = Math.random() < dblChance ? 2 : 1;
    addItem(state, r.output, qty);
    const msg = qty === 2
      ? "✦【丹炉双成！】" + alcW.name + "助火炼成「" + D.ITEMS[r.output].name + "」×2！"
      : "炼成「" + D.ITEMS[r.output].name + "」×1！";
    addLog(state, msg);
    return { ok: true, qty, text: msg };
  }

  function consumeElixir(state, itemId) {
    if ((state.items[itemId] || 0) <= 0) return { ok: false, text: "行囊无此丹药。" };
    addItem(state, itemId, -1);
    if (itemId === "break_elixir") {
      state.qi += 95;
      state.player.hp = state.player.maxHp;
      return { ok: true, text: "服下破境固元丹：真元 +95，气血回满！" };
    }
    if (itemId === "heaven_pill") {
      state.qi += 240;
      state.player.hp = state.player.maxHp;
      return { ok: true, text: "服下天品洗髓丹：真元暴涨 +240！" };
    }
    return { ok: false, text: "此物无法直接服用。" };
  }

  function completeBounty(state, bountyId) {
    const b = D.BOUNTIES.find((x) => x.id === bountyId);
    if (!b || state.completedBounties[b.id]) return { ok: false, text: "悬赏已结清。" };
    if (b.type === "item") {
      if ((state.items[b.itemId] || 0) < b.need) return { ok: false, text: "所需物件不足。" };
      addItem(state, b.itemId, -b.need);
    } else if (b.type === "kill" && state.stats.kills < b.need) {
      return { ok: false, text: "还需在野外击败妖兽/敌修。" };
    } else if (b.type === "capture" && state.stats.captures < b.need) {
      return { ok: false, text: "还需在战斗中残血捕获 1 只野生灵兽。" };
    } else if (b.type === "boss" && !state.stats.bossDefeated) {
      return { ok: false, text: "需先击败青冥古秘境的镇坛上古傀儡。" };
    } else if (b.type === "saint" && !state.beasts.some((x) => (x.tier || 1) >= 10)) {
      return { ok: false, text: "需先将任意 1 只灵兽一路升阶突破至【圣阶】！" };
    } else if (b.type === "friend" && !Object.values(state.npcAffinity || {}).some((v) => v >= 60)) {
      return { ok: false, text: "需与任意 1 位大地图游历江湖同行好感达到 60！" };
    } else if (b.type === "workers" && Object.values(state.sanctuary.workers || {}).filter(Boolean).length < b.need) {
      return { ok: false, text: "需派遣至少 " + b.need + " 只灵兽驻守御兽空间灵位打工！" };
    } else if (b.type === "dex" && new Set(state.beasts.map((x) => x.speciesId)).size < b.need) {
      return { ok: false, text: "需收录至少 " + b.need + " 种不同灵兽！" };
    } else if (b.type === "tower5" && (state.towerFloor || 0) < b.need) {
      return { ok: false, text: "需闯过青冥镇妖古塔第 " + b.need + " 层！" };
    }
    state.completedBounties[b.id] = true;
    state.stones += b.rewardStones;
    state.qi += b.rewardQi || 0;
    if (b.rewardItem) addItem(state, b.rewardItem, 1);
    if (b.rewardGear) state.gears.push(b.rewardGear);
    if (D.FACTIONS?.[b.town]) addRep(state, b.town, 45);
    addLog(state, "✦ 悬赏结清「" + b.title + "」，领赏 " + b.rewardStones + " 灵石！");
    return { ok: true, text: "悬赏结清！+" + b.rewardStones + "灵石、+" + (b.rewardQi || 0) + "真元" + (b.rewardItem ? "、" + D.ITEMS[b.rewardItem].name : "") + (b.rewardGear ? "、" + D.GEARS[b.rewardGear].name : "") };
  }

  function save(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (p && p.version === 2 && p.player) {
        if (Array.isArray(p.beasts)) p.beasts.forEach(ensureBeastSchema);
        if (!p.clearedArenas) p.clearedArenas = {};
        if (!p.stance) p.stance = "beast_lord";
        if (!p.rep) p.rep = { baiyu: 20, xiyan: 0, beize: 0, qilei: 0 };
        if (typeof p.towerFloor !== "number") p.towerFloor = 0;
        if (typeof p.saintSkyTimer !== "number") p.saintSkyTimer = 0;
        if (!Array.isArray(p.worldRumors)) p.worldRumors = [];
        if (p.allyNpcId === undefined) p.allyNpcId = null;
        if (p.partnerNpcId === undefined) p.partnerNpcId = null;
        if (typeof p.sosTimer !== "number") p.sosTimer = 7;
        if (p.activeSos === undefined) p.activeSos = null;
        if (typeof p.riftClears !== "number") p.riftClears = 0;
        if (p.activeRift === undefined) p.activeRift = null;
        if (p.auctionState === undefined) p.auctionState = null;
        // Migrate legacy 2400x1560 map saves cleanly to 3600x2400 5-Domain Continent!
        if (!p.mapVersion || p.mapVersion < 3) {
          p.mapVersion = 3;
          const baiyu = D.LANDMARKS[0];
          p.player.x = baiyu.x;
          p.player.y = baiyu.y + 44;
          p.player.targetX = null;
          p.player.targetY = null;
          p.activeSos = null;
          populateEntities(p);
          addLog(p, "🗺【九州五域大重铸】大陆已扩张为五重大域！突破修仙境界即可逐域破开云海界障！");
        }
        if (!p.npcAffinity) p.npcAffinity = {};
        if (!p.npcSparsWon) p.npcSparsWon = {};
        if (!p.npcChatDay) p.npcChatDay = {};
        if (p.sanctuary) {
          p.sanctuary.workers ||= { farm: null, incubator: null, alchemy: null, patrol: null };
          p.sanctuary.workTimers ||= { alchemy: 0, patrol: 0 };
        }
        if (p.stats) {
          p.stats.omensDone ||= 0;
          p.stats.elitesSlain ||= 0;
        }
        if (Array.isArray(p.entities)) {
          if (!p.entities.some((e) => e.kind === "omen")) {
            for (let i = 0; i < 4; i++) spawnOmen(p);
          }
          if (!p.entities.some((e) => e.kind === "elite")) {
            spawnSeasonalElite(p, getClock(p).season.id);
          }
          spawnRoamingNpcs(p);
        }
        return p;
      }
      return null;
    } catch { return null; }
  }

  window.WorldSim = {
    createWorld, createBeast, ensureBeastSchema, syncSkills, effectiveStats, grantBeastExp,
    getDomainAt, isDomainUnlocked, isPointUnlocked, unlockedDomainCount, getUnlockedBounds,
    getTierInfo, getNextTierInfo, catalystCost, readyEvolution, previewEvolution, evolveBeast,
    prepareTribulation, finalizeSaintAscension, setSaintEpithet, recordWorldRumor,
    getClock, getRealm, getRep, addRep, hasFactionPerk, addItem, addLog, getPrice,
    tick, feedBeast, batchFeedBeast, computeFormations, resolveOmenChoice,
    breedBeasts, donateFaction, setStance,
    assignWorker, getNpcAffinity, chatNpc, giftNpc, toggleAllyNpc, prepareNpcSpar, buyFromNpc,
    triggerFlyingSwordSos, bondDaoPartner, crossBreedWithPartner,
    upgradeBeastGear, reforgeGearAffix,
    startRift, prepareRiftStage, rollRiftBlessings, pickRiftBlessing,
    openOrRefreshAuction, bidAuction, consignToAuction, appraiseMysteryBox,
    upgradeBeastSkill, equipGear, toggleActiveBeast,
    breakthrough, plantPlot, harvestPlot, placeEgg, craftRecipe, consumeElixir,
    completeBounty, save, load
  };
})();
