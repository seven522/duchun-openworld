(() => {
  "use strict";

  const Data = window.SandboxData;
  const STORAGE_KEY = "duchun.sandbox.v1";

  let uidCounter = 1;
  function nextUid(prefix) {
    uidCounter += 1;
    return prefix + "_" + Date.now().toString(36) + "_" + uidCounter;
  }

  function createBeast(speciesId, opts = {}) {
    const sp = Data.BEAST_SPECIES[speciesId];
    if (!sp) throw new Error("Unknown species: " + speciesId);
    return {
      uid: nextUid("b"),
      speciesId: sp.speciesId,
      name: opts.name || sp.name,
      mark: opts.mark || sp.defaultMark,
      elem: sp.elem,
      artKey: sp.artKey,
      hp: sp.baseStats.hp,
      maxHp: sp.baseStats.hp,
      atk: sp.baseStats.atk,
      spd: sp.baseStats.spd,
      bond: opts.forced ? 22 : (opts.bond ?? 55),
      forced: Boolean(opts.forced),
      mastery: opts.mastery ?? 12,
      tendencies: { water: 0, thunder: 0, wood: 0, earth: 0, [sp.elem]: 14 },
      evolvedId: null,
      revealedEvos: false,
      mentor: null,
      skill: { ...sp.skill },
      skills: [{ id: "base", ...sp.skill }],
      activeSkillIdx: 0,
      lastReaction: "正伏在你脚边打量四周。"
    };
  }

  function syncBeastSkills(beast) {
    if (!beast) return [];
    if (!Array.isArray(beast.skills)) {
      beast.skills = [{ id: "base", ...beast.skill }];
      beast.activeSkillIdx = 0;
    }
    const extras = Data.EXTRA_SKILLS?.[beast.speciesId] || [];
    const learned = [];
    for (const sk of extras) {
      if (beast.mastery >= sk.unlockMastery && !beast.skills.some((s) => s.id === sk.id)) {
        beast.skills.push({ ...sk });
        learned.push(sk.name);
      }
    }
    beast.skill = beast.skills[beast.activeSkillIdx] || beast.skills[0];
    return learned;
  }

  function switchBeastSkill(state, beastUid, idx) {
    const b = getBeast(state, beastUid);
    if (!b) return;
    syncBeastSkills(b);
    if (idx >= 0 && idx < b.skills.length) {
      b.activeSkillIdx = idx;
      b.skill = { ...b.skills[idx] };
    }
  }

  function createGame(originId = "dockhand") {
    const origin = Data.ORIGINS.find((o) => o.id === originId) || Data.ORIGINS[0];
    const beasts = origin.beast ? [createBeast(origin.beast, { bond: 60 })] : [];
    const items = {};
    for (const id of origin.items) items[id] = (items[id] || 0) + 1;

    const npcState = {};
    for (const [id, npc] of Object.entries(Data.NPCS)) {
      npcState[id] = {
        region: npc.region,
        relation: 0,
        appraised: false,
        stock: Object.fromEntries(npc.offers.map((o) => [o.id, o.stock]))
      };
    }

    const state = {
      version: 1,
      started: true,
      originId: origin.id,
      originName: origin.name,
      day: 1,
      half: 0, // 0=上午 1=傍晚
      regionId: origin.region,
      stones: origin.stones,
      debt: origin.debt,
      realm: origin.realm,
      qi: origin.qi,
      stamina: 4,
      maxStamina: 4,
      appraise: origin.appraise,
      hasBreathManual: false,
      beasts,
      activeBeastUid: beasts[0]?.uid || null,
      items,
      sanctuary: {
        soil: "plain", // plain | water | thunder | earth | wood
        soilName: "寻常青土",
        egg: null, // { speciesId: "rock_turtle", progress: 0 }
        cauldron: null, // itemId waiting in cauldron
        farm: null // { seedId, daysLeft, totalDays }
      },
      completedBounties: {},
      notoriety: 0,
      flags: {},
      npcState,
      arcs: window.SandboxEvents ? window.SandboxEvents.initArcState() : {},
      relations: window.SandboxEvents ? window.SandboxEvents.initRelations() : { grudges: [], allies: [], letters: [], seenEncounters: {} },
      pendingEvent: null,
      unreadEvents: 0,
      sonarDiscovered: {}, // regionId -> string clue
      news: [
        "【春汛初至】白榆渡春水涨过石阶，第一只犁江母鼋绕开官滩爬向旧支流；栖雷岭已发招试帖子，西盐道报称枯井见底。"
      ],
      chronicle: [
        {
          day: 1,
          title: "起笔 · " + origin.name,
          text: origin.desc
        }
      ],
      lastToast: {
        title: "初入" + Data.REGIONS[origin.region].name,
        text: "把底部灵牌直接拖到上方任意人物、灵兽或环境槽试试看（也可先点牌再点槽）。"
      }
    };
    return state;
  }

  function getSeason(state) {
    const idx = Math.floor((state.day - 1) / 10) % Data.SEASONS.length;
    return Data.SEASONS[idx];
  }

  function getRealm(state) {
    return Data.REALMS[Math.min(state.realm, Data.REALMS.length - 1)];
  }

  function addItem(state, itemId, count = 1) {
    if (!Data.ITEMS[itemId]) return;
    state.items[itemId] = (state.items[itemId] || 0) + count;
    if (state.items[itemId] <= 0) delete state.items[itemId];
  }

  function hasItem(state, itemId) {
    return (state.items[itemId] || 0) > 0;
  }

  function addChronicle(state, title, text) {
    state.chronicle.unshift({ day: state.day, title, text });
    if (state.chronicle.length > 40) state.chronicle.length = 40;
  }

  function addNews(state, line) {
    state.news.unshift(line);
    if (state.news.length > 16) state.news.length = 16;
  }

  function getItemPrice(state, itemId, regionId = state.regionId, mode = "buy") {
    const item = Data.ITEMS[itemId];
    if (!item) return 10;
    const region = Data.REGIONS[regionId];
    const season = getSeason(state);
    let mult = season.priceMod[itemId] || 1;
    if (region.specialties.includes(itemId)) mult *= 0.8;
    if (region.highDemand.includes(itemId)) mult *= 1.38;
    const raw = Math.max(2, Math.round(item.basePrice * mult));
    return mode === "sell" ? Math.max(2, Math.round(raw * 0.85)) : raw;
  }

  function getBeast(state, uid) {
    return state.beasts.find((b) => b.uid === uid) || state.beasts[0] || null;
  }

  function readyEvolution(beast) {
    if (!beast || beast.evolvedId) return null;
    const sp = Data.BEAST_SPECIES[beast.speciesId];
    if (!sp) return null;
    for (const evo of sp.evos) {
      if ((beast.tendencies[evo.reqElem] || 0) >= evo.reqTendency && beast.mastery >= evo.reqMastery) {
        return evo;
      }
    }
    return null;
  }

  function triggerEvolution(state, beast) {
    const evo = readyEvolution(beast);
    if (!evo) return null;
    beast.evolvedId = evo.id;
    beast.name = evo.name;
    beast.elem = evo.reqElem;
    beast.maxHp += evo.bonusHp;
    beast.hp = beast.maxHp;
    beast.atk += evo.bonusAtk;
    if (!Array.isArray(beast.skills)) beast.skills = [{ id: "base", ...beast.skill }];
    const evoSkill = { id: "evo_" + evo.id, ...evo.skill };
    beast.skills.push(evoSkill);
    beast.activeSkillIdx = beast.skills.length - 1;
    beast.skill = { ...evoSkill };
    if (beast.speciesId === "xi_otter") beast.artKey = "evo_xi";
    beast.bond = Math.min(100, beast.bond + 15);
    beast.forced = false;
    beast.lastReaction = "破茧蜕变，灵纹大成！";
    state.qi += 45;
    addChronicle(state, "灵兽破茧 · " + evo.name, evo.flavor + " 蜕变之际反哺精纯真元入体。");
    return evo;
  }

  function advanceHalfDay(state, steps = 1) {
    const alerts = [];
    for (let i = 0; i < steps; i++) {
      const prevSeason = getSeason(state).id;
      if (state.half === 0) {
        state.half = 1;
      } else {
        state.half = 0;
        state.day += 1;
        state.stamina = state.maxStamina;
        for (const b of state.beasts) {
          b.hp = Math.min(b.maxHp, b.hp + Math.ceil(b.maxHp * 0.25));
          if (state.sanctuary.soil === b.elem) {
            b.mastery = Math.min(100, b.mastery + 3);
            b.tendencies[b.elem] = (b.tendencies[b.elem] || 0) + 4;
            syncBeastSkills(b);
          }
        }
        // Tick sanctuary spirit farm crop!
        if (state.sanctuary.farm && state.sanctuary.farm.daysLeft > 0) {
          state.sanctuary.farm.daysLeft -= 1;
          if (state.sanctuary.farm.daysLeft === 0) {
            alerts.push("御兽空间灵田里种下的「" + Data.ITEMS[state.sanctuary.farm.seedId].name + "」已经成熟，可随时去采收！");
          }
        }
        // Day 12 Living NPC Event: 阿棠船契期限
        const atangDeadline = state.flags.atangDeadline || Data.NPCS.atang.deadlineDay || 12;
        if (state.day >= atangDeadline && !hasItem(state, "boat_deed") && !state.flags.atangBound) {
          state.flags.atangBound = true;
          state.npcState.atang.region = "beize";
          const line = "【白榆渡传闻】阿棠终究没凑齐赎船钱，签了粮行三年船期，今晨已驾粮船北上北泽。";
          addNews(state, line);
          addChronicle(state, "世事自转 · 阿棠北去", "你忙着自己的日子，白榆渡的阿棠没等来救兵，只得签下粮行船期北上运粮。日后去北泽，或许还能再见。");
          alerts.push(line);
        }
        // Tick dynamic world arcs, visitors & novel encounters on each new day!
        if (window.SandboxEvents) {
          window.SandboxEvents.tickWorldArcs(state, window.SandboxEngine);
        }
        // Day 18 Clan Origin Debt
        if (state.day === 18 && state.debt > 0 && !state.flags.debtHandled) {
          state.flags.debtHandled = true;
          if (state.stones >= state.debt) {
            state.stones -= state.debt;
            state.debt = 0;
            const line = "【旧债了结】族中债主寻上门来，你当场点清六十灵石结清旧账，从此一身轻快！";
            addNews(state, line);
            addChronicle(state, "债清身轻", "按期还清了没落家族留下的六十灵石旧债，往后再无牵绊。");
            alerts.push(line);
          } else {
            const took = Math.min(state.stones, 20);
            state.stones -= took;
            state.debt = Math.max(0, state.debt - took);
            const line = "【催债风波】债主堵门收走 " + took + " 灵石，仍余 " + state.debt + " 灵石未清，放话十日后再来。";
            addNews(state, line);
            alerts.push(line);
          }
        }
      }
      const nextSeason = getSeason(state);
      if (nextSeason.id !== prevSeason) {
        addNews(state, "【换季 · " + nextSeason.name + "】" + nextSeason.desc);
        if (hasItem(state, "boat_deed")) {
          state.stones += 32;
          addNews(state, "【船契分红】阿棠托人捎来本季合伙分红 32 灵石！");
          alerts.push("换季进入" + nextSeason.name + "，收到阿棠船契分红 32 灵石！");
        } else {
          alerts.push("时节轮转，进入「" + nextSeason.name + "」，四地物价与兽道已变！");
        }
      }
    }
    return alerts;
  }

  function isRegionUnlocked(state, regionId) {
    const reg = Data.REGIONS[regionId];
    if (!reg) return false;
    if (!reg.locked) return true;
    return Boolean(state.flags.qingmingUnlocked || hasItem(state, "secret_map") || state.realm >= 2 || state.day >= 9);
  }

  function travelTo(state, targetRegionId, exploreMidway = false) {
    if (!Data.REGIONS[targetRegionId] || targetRegionId === state.regionId) {
      return { ok: false, title: "已在当地", text: "你此刻正身处此地。" };
    }
    if (!isRegionUnlocked(state, targetRegionId)) {
      return { ok: false, title: "秘境尚未开启", text: "【青冥古秘境】需第 9 日自然现世、修至炼气三层，或去北泽找墨婆婆换取【青冥秘境残图】方可踏入！" };
    }
    const freeWater = hasItem(state, "boat_deed") &&
      ["baiyu", "beize"].includes(state.regionId) && ["baiyu", "beize"].includes(targetRegionId);
    const staminaCost = freeWater ? 0 : 1;
    if (state.stamina < staminaCost) {
      advanceHalfDay(state, 1);
      state.stamina = state.maxStamina;
    } else {
      state.stamina -= staminaCost;
      advanceHalfDay(state, 1);
    }
    state.regionId = targetRegionId;
    const reg = Data.REGIONS[targetRegionId];

    // Midway exploration encounter chance
    if (exploreMidway) {
      const roll = Math.random();
      if (roll < 0.42) {
        const findId = reg.specialties[Math.floor(Math.random() * reg.specialties.length)];
        addItem(state, findId, 1);
        return {
          ok: true,
          audio: "water",
          title: "半路驻足 · 意外收获",
          text: "行至" + reg.name + "岔路时你停步细察兽痕，竟在草石缝里捡到一份「" + Data.ITEMS[findId].name + "」！随后顺利抵达" + reg.name + "。"
        };
      } else if (roll < 0.78) {
        return {
          ok: true,
          audio: "alert",
          title: "半路遇野踪！",
          text: "赴" + reg.name + "途中，草丛忽然一动——竟撞见一只落单的野生「" + Data.BEAST_SPECIES[reg.wildBeast].name + "」！",
          openOverlay: { type: "taming", speciesId: reg.wildBeast }
        };
      } else {
        const enemy = reg.enemyPool[0];
        return {
          ok: true,
          audio: "alert",
          title: "途中遭截！",
          text: "刚进" + reg.name + "地界，便撞上「" + enemy.name + "」拦路！直接铺开势场战盘应战！",
          openOverlay: { type: "combat", enemy }
        };
      }
    }

    return {
      ok: true,
      audio: "water",
      title: "抵达" + reg.name,
      text: (freeWater ? "凭合伙船契顺水疾行，未耗半点体力。" : "一路风尘赶到" + reg.name + "。") + reg.desc
    };
  }

  // ==================== 万物相碰核心解析器 ====================
  function describeCollisionPreview(state, cardRef, targetId) {
    if (!cardRef) return "";
    if (cardRef.kind === "item") {
      const item = Data.ITEMS[cardRef.itemId];
      if (!item) return "";
      if (targetId.startsWith("beast:")) {
        if (cardRef.itemId === "evo_scroll") return "以玉简窥探它的隐藏演化路径";
        return "将「" + item.name + "」喂给/交予这只灵兽";
      }
      if (targetId === "sanctuary_soil") {
        if (cardRef.itemId === "mystery_egg") return "将裂纹兽卵放入御兽空间温养孵化";
        if (cardRef.itemId === "breath_manual") return "在空间静室研读《水兽调息录》";
        if (cardRef.itemId === "break_elixir") return "服下【破境固元丹】立增 +45 真元并回满体力！";
        return "移栽「" + item.name + "」改造御兽空间地脉";
      }
      if (targetId === "sanctuary_cauldron") {
        if (!state.sanctuary.cauldron) return "将「" + item.name + "」作为主材投入炼丹制符炉";
        return "以「" + item.name + "」与炉中「" + Data.ITEMS[state.sanctuary.cauldron].name + "」两材相合炼制！";
      }
      if (targetId === "sanctuary_farm") {
        return state.sanctuary.farm
          ? (state.sanctuary.farm.daysLeft <= 0 ? "灵田已熟，先点击采收再种新灵草！" : "灵田正在生长中，还剩 " + state.sanctuary.farm.daysLeft + " 日")
          : "在空间灵田种下「" + item.name + "」（2~3日收获多份灵材）";
      }
      if (targetId.startsWith("npc_")) return "携「" + item.name + "」拉开案台摆筹码交涉";
      if (targetId === "baiyu_river") {
        if (cardRef.itemId === "dry_grass") return "浸湿干蒲草并探西桥墩暗流";
        if (cardRef.itemId === "wet_grass") return "放沉草测暗流，顺道寻河底遗物";
        return "将「" + item.name + "」投入河水试探";
      }
      if (targetId === "qilei_ridge") {
        if (cardRef.itemId === "sect_pass") return "凭青帖在蓄雷石脊下场打宗门试炼";
        return "在蓄雷石脊试探「" + item.name + "」与雷气反应";
      }
      if (targetId === "xiyan_well") return "用「" + item.name + "」探干涸废井深处水脉";
      if (targetId === "beize_pine") return "在千年古松下试探「" + item.name + "」灵机";
      if (targetId === "qilei_camp" || targetId === "xiyan_post" || targetId === "beize_wharf") {
        return "按当地时价出手「" + item.name + "」（约 " + getItemPrice(state, cardRef.itemId, state.regionId, "sell") + " 灵石）";
      }
      if (targetId === "arc_old_river") return "携此牌介入【旧河封堤 · 犁江母鼋】大局势";
      if (targetId === "arc_thunder_trial") return "携此牌踏入【栖雷岭外门招试大比】";
      if (targetId === "arc_my_well") return "照看自家西盐道甜水井";
      if (targetId.endsWith("_wild")) return "拿「" + item.name + "」设饵诱出当地野生灵兽";
      return "拿「" + item.name + "」碰触此处试试反应";
    }

    // cardRef.kind === "beast"
    const b = getBeast(state, cardRef.beastUid);
    if (!b) return "";
    if (targetId.startsWith("beast:")) {
      const other = getBeast(state, targetId.slice(6));
      if (other && other.uid !== b.uid) return "让「" + b.name + "」与「" + other.name + "」切磋偷师、增进默契！";
      return "这是它自己";
    }
    if (targetId.startsWith("npc_")) return "带「" + b.name + "」上案台展露本事 / 帮忙挣灵石";
    if (targetId === "baiyu_river") return "派「" + b.name + "」潜入西桥墩暗流探水寻物";
    if (targetId === "qilei_ridge") return "带「" + b.name + "」上蓄雷石脊拾雷砂、练招";
    if (targetId === "xiyan_well") return "让「" + b.name + "」嗅探枯井深处的地下甜水脉";
    if (targetId === "beize_shoal") return "派「" + b.name + "」下寒玉浅滩潜采寒玉藻";
    if (targetId === "arc_old_river") return "派「" + b.name + "」踏入麦田老河道查水线或斗母鼋";
    if (targetId === "arc_thunder_trial") return "携「" + b.name + "」入栖雷招试场迎战或追鹿";
    if (targetId === "beize_pine") return "带「" + b.name + "」去千年古松下求点化拜师！";
    if (targetId.endsWith("_wild")) return "带「" + b.name + "」进野踪追寻异兽或迎战大妖";
    if (targetId === "sanctuary_soil") return "与「" + b.name + "」开启实时节律共息";
    return "遣「" + b.name + "」上前试探此处";
  }

  function resolveCollision(state, cardRef, targetId) {
    // 0. 世界大事件活槽位优先处理
    if (targetId.startsWith("arc_") && window.SandboxEvents) {
      const arcRes = window.SandboxEvents.resolveArcSlot(state, window.SandboxEngine, targetId, cardRef);
      if (arcRes) return arcRes;
    }

    // 0.5 灵兽 × 灵兽 切磋偷师互动！
    if (cardRef.kind === "beast" && targetId.startsWith("beast:")) {
      const b1 = getBeast(state, cardRef.beastUid);
      const b2 = getBeast(state, targetId.slice(6));
      if (!b1 || !b2 || b1.uid === b2.uid) {
        return { ok: false, title: "同一只灵兽", text: "把一张灵兽牌拖到另一只伙伴身上，它们才会切磋偷师。" };
      }
      if (state.stamina <= 0) return { ok: false, title: "今日气力已尽", text: "先歇息半日恢复体力，再安排两只灵兽切磋吧。" };
      state.stamina -= 1;
      b1.mastery = Math.min(100, b1.mastery + 11);
      b2.mastery = Math.min(100, b2.mastery + 11);
      b1.bond = Math.min(100, b1.bond + 8);
      b2.bond = Math.min(100, b2.bond + 8);
      if (b1.forced && b2.bond >= 60) { b1.forced = false; }
      if (b2.forced && b1.bond >= 60) { b2.forced = false; }
      const new1 = syncBeastSkills(b1);
      const new2 = syncBeastSkills(b2);
      b1.lastReaction = "刚和" + b2.name + "切磋过招，神采奕奕！";
      b2.lastReaction = "记下了" + b1.name + "的步法，跃跃欲试！";
      const learnedMsg = [...new1.map((n) => b1.name + "领悟新招「" + n + "」"), ...new2.map((n) => b2.name + "领悟新招「" + n + "」")];
      return {
        ok: true,
        audio: "combo",
        title: "双兽切磋 · 互相偷师！",
        text: b1.name + "与" + b2.name + "在御兽空间里过了一通招，各自熟练 +11、亲密 +8" +
          (learnedMsg.length ? "！更有奇喜：" + learnedMsg.join("；") + "！" : "！（若其中有强契桀骜兽，在老伙伴安抚下也顺服了许多！）")
      };
    }

    // 0.6 两材相合 · 炼丹制符炉
    if (targetId === "sanctuary_cauldron") {
      if (cardRef.kind !== "item") return { ok: false, title: "丹炉只纳灵材", text: "把随身灵材拖进炼丹制符炉，两材相合即可炼制符箓与灵丹！" };
      const item = Data.ITEMS[cardRef.itemId];
      if (!item || !hasItem(state, item.id)) return { ok: false, title: "手边无此物", text: "行囊里没有此物。" };
      if (["boat_deed", "sect_pass", "mystery_egg", "evo_scroll", "breath_manual", "storage_pouch"].includes(item.id)) {
        return { ok: false, title: "贵重之物不宜入炉", text: "此物并非炼材，还是留着另作他用吧。" };
      }
      if (!state.sanctuary.cauldron) {
        addItem(state, item.id, -1);
        state.sanctuary.cauldron = item.id;
        return { ok: true, audio: "drop", title: "投入主材「" + item.name + "」", text: "丹炉微温，再拖入另一份灵材（如雷砂+干蒲草、寒玉藻+清水囊、百草灵露+鲜鱼肉）即可当场合成！" };
      }
      const firstId = state.sanctuary.cauldron;
      addItem(state, item.id, -1);
      state.sanctuary.cauldron = null;
      const pair = [firstId, item.id].sort().join("+");
      const recipe = Data.ALCHEMY_RECIPES.find((r) => [...r.inputs].sort().join("+") === pair);
      if (recipe) {
        addItem(state, recipe.output, 1);
        addChronicle(state, "炉火丹成 · " + Data.ITEMS[recipe.output].name, "你以「" + Data.ITEMS[firstId].name + "」合「" + item.name + "」，" + recipe.desc);
        return { ok: true, audio: "bell", title: recipe.title, text: recipe.desc + "（已收入底部手牌托盘！）" };
      }
      state.qi += 16;
      return {
        ok: true, audio: "breath",
        title: "炼成一缕杂灵元气",
        text: "「" + Data.ITEMS[firstId].name + "」与「" + item.name + "」未成特定丹方，但在炉火中化作精纯灵雾吸入丹田（真元 +16）。"
      };
    }

    // 0.7 御兽空间灵田种植
    if (targetId === "sanctuary_farm") {
      if (cardRef.kind !== "item") return { ok: false, title: "灵田可种灵材", text: "拖入【干蒲草】【寒玉藻】【雷砂】【岩心石】或【百草灵露】在空间种养！" };
      const plantable = ["dry_grass", "cold_algae", "thunder_sand", "rock_core", "herb_dew"];
      if (!plantable.includes(cardRef.itemId)) return { ok: false, title: "无法入土培育", text: "试试种下干蒲草、寒玉藻、雷砂、岩心石或百草灵露！" };
      if (state.sanctuary.farm) return { ok: false, title: "灵田已有灵植", text: state.sanctuary.farm.daysLeft <= 0 ? "当前灵植已成熟，先点灵田采收吧！" : "当前灵植还剩 " + state.sanctuary.farm.daysLeft + " 日成熟。" };
      if (!hasItem(state, cardRef.itemId)) return { ok: false, title: "缺少灵材", text: "手边没有此物。" };
      addItem(state, cardRef.itemId, -1);
      const item = Data.ITEMS[cardRef.itemId];
      const matchSoil = state.sanctuary.soil === item.elem;
      const days = matchSoil ? 2 : 3;
      state.sanctuary.farm = { seedId: item.id, daysLeft: days, totalDays: days };
      return {
        ok: true, audio: "water",
        title: "空间灵田种下「" + item.name + "」",
        text: (matchSoil ? "恰与空间水土【" + state.sanctuary.soilName + "】相合，生长极快！" : "已埋入灵土滋养。") + "再过 " + days + " 日即可采收 2~3 份高品质「" + item.name + "」！"
      };
    }

    // 1. 物品拖到灵兽身上
    if (cardRef.kind === "item" && targetId.startsWith("beast:")) {
      const beastUid = targetId.slice(6);
      const b = getBeast(state, beastUid);
      const item = Data.ITEMS[cardRef.itemId];
      if (!b || !item || !hasItem(state, item.id)) return { ok: false, title: "无法相碰", text: "物件或灵兽不在手边。" };

      if (item.id === "evo_scroll") {
        addItem(state, item.id, -1);
        b.revealedEvos = true;
        b.lastReaction = "歪头盯着玉简微光，似有所感。";
        addChronicle(state, "玉简窥脉 · " + b.name, "展开残缺玉简对照" + b.name + "的气机，终于看清它体内的隐藏演化路径。");
        return {
          ok: true, audio: "bell",
          title: "窥破隐藏演化脉络！",
          text: "玉简光晕扫过「" + b.name + "」（" + b.mark + "），它的全部隐藏进化条件已显现在灵兽页中！"
        };
      }

      if (item.id === "spirit_pill") {
        addItem(state, item.id, -1);
        b.mastery = Math.min(100, b.mastery + 30);
        b.bond = Math.min(100, b.bond + 20);
        b.hp = b.maxHp;
        b.forced = false;
        const learned = syncBeastSkills(b);
        const evoReady = readyEvolution(b);
        b.lastReaction = "吞下聚灵兽丸，浑身毛发银光流转！";
        return {
          ok: true, audio: "bell",
          title: "服下【聚灵兽丸】！",
          text: b.name + "气血回满、熟练 +30、亲密 +20！" +
            (learned.length ? "当场领悟新招「" + learned.join("、") + "」！" : "") +
            (evoReady ? " 【进化征兆已满，共息即可破茧！】" : "")
        };
      }
      if (item.id === "dual_dew") {
        addItem(state, item.id, -1);
        b.tendencies.water += 24;
        b.tendencies.thunder += 24;
        b.mastery = Math.min(100, b.mastery + 20);
        const learned = syncBeastSkills(b);
        const evoReady = readyEvolution(b);
        b.lastReaction = "水雷双辉在体内激荡，眼神锐利非凡！";
        return {
          ok: true, audio: "spark",
          title: "吞服【水雷双息露】！",
          text: b.name + "水脉 +24、雷电 +24、熟练 +20！" +
            (learned.length ? "领悟新招「" + learned.join("、") + "」！" : "") +
            (evoReady ? " 【破茧征兆已满，共息即可进化！】" : "")
        };
      }

      const sp = Data.BEAST_SPECIES[b.speciesId];
      addItem(state, item.id, -1);
      const fav = sp.favFood.includes(item.id);
      const elem = item.elem;
      let react = "";

      if (elem !== "none") {
        b.tendencies[elem] = (b.tendencies[elem] || 0) + (item.id === "thunder_sand" || item.id === "cold_algae" || item.id === "herb_dew" || item.id === "rock_core" ? 26 : 12);
      }
      b.bond = Math.min(100, b.bond + (fav ? 14 : 6));
      b.mastery = Math.min(100, b.mastery + (fav ? 10 : 5));
      b.hp = Math.min(b.maxHp, b.hp + (item.id === "herb_dew" ? 30 : 12));
      if (b.forced && b.bond >= 50) b.forced = false;
      const newSkills = syncBeastSkills(b);

      if (item.id === "thunder_sand" && b.speciesId === "xi_otter") {
        react = b.name + "嗅了嗅一口舔下雷砂，浑身墨毛瞬间炸开，打了个喷嚏吐出一串噼啪电花！肩上银纹竟微微染上一缕电芒（雷系异变倾向大涨）。";
        b.lastReaction = "嘴角还冒着细电花，眼里却亮得惊人。";
        return { ok: true, audio: "spark", title: "雷砂入腹 · 异变征兆！", text: react };
      }
      if (item.id === "storage_pouch" && b.speciesId === "pine_squirrel") {
        b.bond = Math.min(100, b.bond + 25);
        b.tendencies.earth += 22;
        b.lastReaction = "把整个脑袋埋进储物袋里舍不得出来。";
        return { ok: true, audio: "coin", title: "正中下怀！", text: "松叶灵鼠一把抱住旧储物袋在地上打了三个滚，亲密暴涨，开始往里头藏你掉下的灵石屑！" };
      }
      if (fav) {
        react = b.name + "眼睛一亮，三两口吃干抹净，满足地拿脑袋蹭了蹭你的手背。气血、亲密与招式熟练度齐升！";
        b.lastReaction = "刚吃过合口的灵物，正舒坦地舔爪。";
      } else {
        react = b.name + "低头试探着碰了碰「" + item.name + "」，慢慢咽了下去，周身气机隐隐朝「" + elemName(elem) + "」偏转。";
        b.lastReaction = "消化着刚吞下的" + item.name + "，气息略有变化。";
      }
      const evoReady = readyEvolution(b);
      if (newSkills.length) {
        react += " 【领悟新招：「" + newSkills.join("、") + "」！】";
      }
      if (evoReady) {
        react += " 【破茧征兆已显！去与它节律共息即可当场进化！】";
      }
      return { ok: true, audio: elem === "thunder" ? "spark" : "drop", title: "投喂「" + item.name + "」", text: react };
    }

    // 2. 拖到御兽空间地脉
    if (targetId === "sanctuary_soil") {
      if (cardRef.kind === "beast") {
        return {
          ok: true, audio: "breath",
          title: "准备节律共息",
          text: "盘膝入静，准备合上灵兽的气机波纹。",
          openOverlay: { type: "breath", beastUid: cardRef.beastUid }
        };
      }
      const item = Data.ITEMS[cardRef.itemId];
      if (!item || !hasItem(state, item.id)) return { ok: false, title: "缺少物件", text: "手边没有此物。" };

      if (item.id === "mystery_egg") {
        if (state.sanctuary.egg) return { ok: false, title: "已有兽卵温养中", text: "空间里已经温着一枚兽卵，先共息将它孵出来吧。" };
        addItem(state, "mystery_egg", -1);
        state.sanctuary.egg = { speciesId: "rock_turtle", progress: 25 };
        addChronicle(state, "空间温卵", "将带有淡金斜裂纹的神秘兽卵安放进御兽空间水土里，蛋壳微微传来心跳般的回响。");
        return { ok: true, audio: "bell", title: "裂纹兽卵入空间！", text: "兽卵稳稳嵌入空间灵土，进度已达 25%。去进行【节律共息】温养气机，即可亲眼看着它破壳出世！" };
      }
      if (item.id === "breath_manual") {
        addItem(state, "breath_manual", -1);
        state.hasBreathManual = true;
        state.qi += 20;
        addChronicle(state, "研读《水兽调息录》", "在御兽空间静室参透了陶娘手抄的调息法门，往后与灵兽共息如鱼得水。");
        return { ok: true, audio: "bell", title: "领悟调息秘法！", text: "共息波纹同步容错与真元反哺大幅提升，真元增长 +20！" };
      }
      if (item.id === "break_elixir") {
        addItem(state, "break_elixir", -1);
        state.qi += 45;
        state.stamina = state.maxStamina;
        return { ok: true, audio: "bell", title: "服下【破境固元丹】！", text: "磅礴药力直冲丹田：真元 +45，体力尽数回满！" };
      }
      if (item.id === "heaven_pill") {
        addItem(state, "heaven_pill", -1);
        state.qi += 85;
        state.stamina = state.maxStamina;
        for (const b of state.beasts) {
          b.maxHp += 12; b.hp = b.maxHp; b.atk += 4; b.mastery = Math.min(100, b.mastery + 15);
          syncBeastSkills(b);
        }
        addChronicle(state, "吞服天品洗髓丹", "服下青冥秘境镇坛至宝，经脉洗练如玉，真元激增八十五点，随行灵兽亦同步脱胎换骨！");
        return { ok: true, audio: "bell", title: "✦ 吞服【天品洗髓丹】！", text: "真元暴涨 +85、体力回满，全队灵兽永久气血 +12、攻击 +4！" };
      }
      if (["thunder_sand", "cold_algae", "rock_core", "herb_dew"].includes(item.id)) {
        addItem(state, item.id, -1);
        const map = {
          thunder_sand: { soil: "thunder", name: "蓄雷石地" },
          cold_algae: { soil: "water", name: "寒潭灵水" },
          rock_core: { soil: "earth", name: "厚土石脉" },
          herb_dew: { soil: "wood", name: "百草灵泽" }
        }[item.id];
        state.sanctuary.soil = map.soil;
        state.sanctuary.soilName = map.name;
        if (state.sanctuary.egg) state.sanctuary.egg.progress = Math.min(95, state.sanctuary.egg.progress + 30);
        return {
          ok: true, audio: map.soil === "thunder" ? "spark" : "water",
          title: "御兽空间改造为「" + map.name + "」",
          text: "灵材化入空间地脉！往后同属灵兽每日自动涨熟练度与演化倾向" + (state.sanctuary.egg ? "，兽卵孵化进度也跃升 30%！" : "。")
        };
      }
      return { ok: false, title: "未起地脉反应", text: "「" + item.name + "」灵气偏淡，难以改写御兽空间水土（试试雷砂、寒玉藻、岩心石、百草灵露或裂纹兽卵）。" };
    }

    // 3. 拖到任意 NPC 槽位 -> 直接拉开世情案台（自动预放所拖筹码！）
    if (targetId.startsWith("npc_")) {
      const npcId = targetId.slice(4);
      if (cardRef.kind === "beast" && npcId === "atang") {
        const b = getBeast(state, cardRef.beastUid);
        if (b && b.elem === "water" && state.stamina > 0) {
          state.stamina -= 1;
          const earn = 14 + Math.floor(b.mastery / 8);
          state.stones += earn;
          b.mastery = Math.min(100, b.mastery + 8);
          b.bond = Math.min(100, b.bond + 5);
          state.npcState.atang.relation += 1;
          return {
            ok: true, audio: "coin",
            title: "携" + b.name + "替阿棠领水一趟",
            text: b.name + "潜入春汛回流精准标出暗滩，阿棠痛快结了 " + earn + " 灵石工钱，还多记了你一分交情！（点击阿棠可随时拉开案台谈合伙船契）"
          };
        }
      }
      return {
        ok: true, audio: "card",
        title: "拉开世情案台",
        text: "把筹码摆上案台，与对方面对面谈条件。",
        openOverlay: { type: "negotiate", npcId, preloadCard: cardRef }
      };
    }

    // 4. 拖到坊市摊位 -> 快速按当地时价变卖！
    if (["qilei_camp", "xiyan_post", "beize_wharf"].includes(targetId)) {
      if (cardRef.kind === "item") {
        const item = Data.ITEMS[cardRef.itemId];
        if (!hasItem(state, item.id)) return { ok: false, title: "手边无此物", text: "行囊里没有此物。" };
        if (["boat_deed", "sect_pass"].includes(item.id)) {
          return { ok: false, title: "贵重信物", text: "这是难得的信物，摊贩不敢乱收。" };
        }
        const price = getItemPrice(state, item.id, state.regionId, "sell");
        addItem(state, item.id, -1);
        state.stones += price;
        const reg = Data.REGIONS[state.regionId];
        const bonusNote = reg.highDemand.includes(item.id) ? "正逢当地紧缺，卖了个漂亮高价！" : "货银两讫。";
        return { ok: true, audio: "coin", title: "市集出手「" + item.name + "」", text: "换得 " + price + " 灵石。" + bonusNote };
      }
      return { ok: true, audio: "card", title: "逛本地坊市", text: "打开当地市集，按季节时价低买高卖。", openOverlay: { type: "market" } };
    }

    // 5. 各地特色环境槽位的【万物相碰】惊喜反应！
    if (targetId === "baiyu_river") {
      if (cardRef.kind === "item" && cardRef.itemId === "dry_grass") {
        addItem(state, "dry_grass", -1);
        addItem(state, "wet_grass", 1);
        state.flags.testedRiver = true;
        const b = getBeast(state, state.activeBeastUid);
        if (b) { b.bond = Math.min(100, b.bond + 6); b.mastery = Math.min(100, b.mastery + 6); }
        return {
          ok: true, audio: "water",
          title: "沉草探出西墩暗流！",
          text: "你把干蒲草浸入河水化成「湿蒲草」——它沉下半尺后竟逆着表流钻向西桥墩底下！你顺手捞起几颗沉在水底的灵石屑（+6 灵石），身旁灵兽也记住了你试水的动作。" + (state.stones += 6, "")
        };
      }
      if (cardRef.kind === "beast") {
        const b = getBeast(state, cardRef.beastUid);
        if (state.stamina <= 0) return { ok: false, title: "今日气力已尽", text: "先点击右上或底部「歇息过半日」恢复气力吧。" };
        state.stamina -= 1;
        b.mastery = Math.min(100, b.mastery + 10);
        b.tendencies.water += 12;
        addItem(state, "fish", 1);
        state.stones += 5;
        return {
          ok: true, audio: "water",
          title: b.name + "潜底捞鱼练水感",
          text: b.name + "扎进西桥墩暗流练了一回水势，叼回一尾「鲜鱼肉」和 5 枚沉河灵石，招式熟练度大涨！"
        };
      }
    }

    if (targetId === "qilei_ridge") {
      if (cardRef.kind === "item" && cardRef.itemId === "sect_pass") {
        const enemy = { name: "栖雷外门首席弟子与银雷隼", elem: "thunder", hp: 64, atk: 15, rewardStones: 55, rewardItem: "herb_dew", isSectTrial: true, desc: "栖雷宗招试擂台强敌，胜之可得重赏与宗门吐纳心法！" };
        return {
          ok: true, audio: "spark",
          title: "凭青帖登栖雷试场！",
          text: "山门铜钟轰鸣，栖雷宗外门招试就此开场！铺开 5 格势场战盘，与灵兽合手破敌！",
          openOverlay: { type: "combat", enemy }
        };
      }
      if (cardRef.kind === "beast") {
        const b = getBeast(state, cardRef.beastUid);
        if (state.stamina <= 0) return { ok: false, title: "气力不足", text: "先歇息恢复气力再来拾雷砂。" };
        state.stamina -= 1;
        addItem(state, "thunder_sand", 1);
        b.tendencies.thunder += 14;
        b.mastery = Math.min(100, b.mastery + 8);
        return {
          ok: true, audio: "spark",
          title: "携" + b.name + "石脊拾雷砂",
          text: "借着" + b.name + "的警觉避开落雷，你在碎石壳间拾得一份「雷砂」，它也在雷气里磨炼了招式（雷倾向 +14）！"
        };
      }
    }

    if (targetId === "xiyan_well") {
      if ((cardRef.kind === "item" && cardRef.itemId === "wet_grass") || cardRef.kind === "beast") {
        if (state.flags.foundSweetWell) {
          if (state.stamina <= 0) return { ok: false, title: "气力不足", text: "歇息后再来汲甜水吧。" };
          state.stamina -= 1;
          addItem(state, "water_skin", 2);
          return { ok: true, audio: "water", title: "秘密甜水脉汲水", text: "顺着你早前凿出的暗井眼，灌满两只「清水囊」！西盐道商队正高价求水。" };
        }
        if (cardRef.kind === "item") addItem(state, "wet_grass", -1);
        state.flags.foundSweetWell = true;
        if (state.arcs?.saltWell && state.arcs.saltWell.stage === 0) {
          state.arcs.saltWell.stage = 1;
          state.arcs.saltWell.triggeredDay = state.day;
          addNews(state, "【西盐道暗流】你凿出废井甜水脉的消息传开了，大盐商严掌柜已盯上这口井！");
        }
        addItem(state, "water_skin", 2);
        state.stones += 28;
        state.qi += 18;
        addChronicle(state, "西盐道凿出甜水脉", "借湿草与灵兽敏锐感官，你在商队认定干涸的废井侧壁凿出了清冽甜水，商队当场重金买下头一批水！");
        return {
          ok: true, audio: "bell",
          title: "凿出地下甜水脉！",
          text: "废井石缝底下竟藏着一道未干的暗甜水！你灌满两囊清水，盐队头领震惊不已，当场奉上 28 灵石重谢（往后可随时免费来汲水）！"
        };
      }
    }

    if (targetId === "beize_shoal" && cardRef.kind === "beast") {
      const b = getBeast(state, cardRef.beastUid);
      if (state.stamina <= 0) return { ok: false, title: "气力不足", text: "先歇息恢复气力吧。" };
      state.stamina -= 1;
      addItem(state, "cold_algae", 1);
      b.tendencies.water += 16;
      b.mastery = Math.min(100, b.mastery + 9);
      return {
        ok: true, audio: "water",
        title: b.name + "潜采寒玉藻",
        text: b.name + "顶着北泽寒雾潜入深滩，稳稳衔回一株「寒玉藻」，自身水气也更加凝实！"
      };
    }

    if (targetId === "beize_pine" && cardRef.kind === "beast") {
      const b = getBeast(state, cardRef.beastUid);
      if (b.mentor === "千年古松") {
        if (state.stamina <= 0) return { ok: false, title: "气力不足", text: "先歇息再来松下练招。" };
        state.stamina -= 1;
        b.mastery = Math.min(100, b.mastery + 16);
        state.qi += 14;
        return { ok: true, audio: "breath", title: "古松下悟招", text: b.name + "在师父千年古松枝影下演练招式，熟练度暴涨 +16，反哺你 +14 真元！" };
      }
      b.mentor = "千年古松";
      b.mastery = Math.min(100, b.mastery + 22);
      b.tendencies.wood += 26;
      b.atk += 3;
      state.qi += 24;
      addChronicle(state, "灵兽拜师 · 千年古松", "在北泽崖顶，你的「" + b.name + "」（" + b.mark + "）竟得了雷劈不倒的千年古松认可，松针落肩点化灵性！");
      return {
        ok: true, audio: "bell",
        title: "奇遇！千年古松收徒点化！",
        text: "崖顶古松无风自动，三根青黑古松针飘落「" + b.name + "」肩头！它得了古松师承，攻击 +3、木系灵机 +26、招式熟练度 +22！"
      };
    }

    // 6. 拖任何牌到野踪槽 -> 进入野外驯兽拉锯或战盘！
    if (targetId.endsWith("_wild")) {
      const reg = Data.REGIONS[state.regionId];
      if (cardRef.kind === "item") {
        return {
          ok: true, audio: "alert",
          title: "以「" + Data.ITEMS[cardRef.itemId].name + "」引出野兽！",
          text: "林草轻动，一只野生「" + Data.BEAST_SPECIES[reg.wildBeast].name + "」循味现身！进入距离与戒心拉锯博弈！",
          openOverlay: { type: "taming", speciesId: reg.wildBeast, baitItemId: cardRef.itemId }
        };
      }
      if (cardRef.kind === "beast") {
        return {
          ok: true, audio: "alert",
          title: "带" + getBeast(state, cardRef.beastUid).name + "闯野踪斗法",
          text: "刚踏入深处，当地盘踞的「" + reg.enemyPool[0].name + "」迎面扑来！展开 5 格势场战盘！",
          openOverlay: { type: "combat", enemy: reg.enemyPool[0] }
        };
      }
    }

    return {
      ok: true, audio: "drop",
      title: "试探了一下",
      text: "你试着把牌碰向此处，风过水面起了点涟漪，暂时没生出特别异变（试试拖到人物、灵兽、御兽空间、或对应生态槽位）。"
    };
  }

  function elemName(elem) {
    return { water: "水脉", thunder: "雷电", wood: "草木", earth: "岩土", none: "无属" }[elem] || "灵机";
  }

  // ==================== 世情案台筹码估值 ====================
  function evaluateNegotiation(state, npcId, selectedOfferId, offerStones, offerItems, showcaseBeastUid) {
    const npc = Data.NPCS[npcId];
    const nState = state.npcState[npcId];
    const targetOffer = npc.offers.find((o) => o.id === selectedOfferId) || npc.offers[0];
    const bluffFactor = nState.appraised ? 1 : (1 + npc.bluff);
    const relationDiscount = Math.max(0.8, 1 - nState.relation * 0.05);
    const needed = Math.max(3, Math.round(targetOffer.value * bluffFactor * relationDiscount));

    let offered = Math.max(0, offerStones);
    for (const [itemId, count] of Object.entries(offerItems)) {
      if (count <= 0) continue;
      let val = getItemPrice(state, itemId, state.regionId, "sell");
      if (npc.favItems.includes(itemId)) val = Math.round(val * 1.35);
      offered += val * count;
    }

    let beastBonus = 0;
    if (showcaseBeastUid) {
      const b = getBeast(state, showcaseBeastUid);
      if (b) {
        beastBonus = 8 + Math.floor(b.bond / 12) + (b.evolvedId ? 10 : 0);
        if (npcId === "shenmo" && b.mastery >= 30) beastBonus += 8;
        if (npcId === "atang" && b.elem === "water") beastBonus += 8;
      }
    }
    const total = offered + beastBonus;
    const ratio = needed > 0 ? total / needed : 1;

    let mood = "冷笑摇头 · 差得远";
    if (ratio >= 1) mood = "拍案松口 · 可以成交！";
    else if (ratio >= 0.78) mood = "眼神微动 · 再添一点筹码就松口";
    else if (ratio >= 0.45) mood = "端茶思量 · 诚意尚欠火候";

    return { targetOffer, needed, offered, beastBonus, total, ratio: Math.min(1.25, ratio), canDeal: total >= needed, mood };
  }

  function attemptAppraiseNpc(state, npcId) {
    const npc = Data.NPCS[npcId];
    const nState = state.npcState[npcId];
    if (nState.appraised) return { ok: false, text: "方才已经戳破过他的底牌了。" };
    nState.appraised = true;
    state.appraise += 1;
    return { ok: true, text: npc.appraiseLine };
  }

  function commitNegotiation(state, npcId, selectedOfferId, offerStones, offerItems, showcaseBeastUid) {
    const evalRes = evaluateNegotiation(state, npcId, selectedOfferId, offerStones, offerItems, showcaseBeastUid);
    if (!evalRes.canDeal) return { ok: false, text: "对方还没松口，多加些灵石、紧俏灵材，或用「辨材/察言」压价！" };
    if (offerStones > state.stones) return { ok: false, text: "手头灵石不够。" };
    const nState = state.npcState[npcId];
    if ((nState.stock[selectedOfferId] || 0) <= 0) return { ok: false, text: "对方手里这件东西已经换光了。" };

    state.stones -= offerStones;
    for (const [itemId, count] of Object.entries(offerItems)) {
      if (count > 0) addItem(state, itemId, -count);
    }
    nState.stock[selectedOfferId] -= 1;
    nState.relation += 1;
    addItem(state, evalRes.targetOffer.itemId, 1);

    const gotItem = Data.ITEMS[evalRes.targetOffer.itemId];
    if (gotItem.id === "boat_deed") {
      addChronicle(state, "案台拍板 · 与阿棠共署船契", "你在案台上凑齐筹码帮阿棠挡住了粮行逼债，两人共同署下船契，白榆渡与北泽水路从此畅通！");
    } else if (gotItem.id === "mystery_egg") {
      addChronicle(state, "黑市捡漏 · 裂纹兽卵", "在西盐道老鬼的案台上拼筹码换走神秘裂纹兽卵，正待收入御兽空间共息孵化。");
    }
    return {
      ok: true,
      audio: "coin",
      title: "案台成交 · 获「" + gotItem.name + "」",
      text: "对方爽快拍案，将「" + gotItem.name + "」推到你手边！" + (evalRes.beastBonus > 0 ? "（你的灵兽在旁露了一手，省下不少本钱！）" : "")
    };
  }

  function completeBreathSession(state, beastUid, scoreRatio) {
    const b = getBeast(state, beastUid);
    const mult = state.hasBreathManual ? 1.3 : 1;
    const qiGain = Math.max(8, Math.round((14 + scoreRatio * 34) * mult));
    const masteryGain = Math.max(4, Math.round((6 + scoreRatio * 18) * mult));
    const bondGain = Math.max(3, Math.round((4 + scoreRatio * 12) * mult));

    state.qi += qiGain;
    let eggMsg = "";
    let evoMsg = "";
    let sonarMsg = "";

    if (b) {
      b.mastery = Math.min(100, b.mastery + masteryGain);
      b.bond = Math.min(100, b.bond + bondGain);
      b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.35));
      if (b.forced && b.bond >= 50) b.forced = false;
      syncBeastSkills(b);
      b.lastReaction = scoreRatio >= 0.65 ? "肩纹余光未散，呼吸与你几乎同拍。" : "晃了晃脑袋，喘匀了这口气。";
      const evo = triggerEvolution(state, b);
      if (evo) {
        evoMsg = "【惊世破茧！】" + b.name + "借此番共息完成蜕变：" + evo.flavor;
      }
    }

    if (state.sanctuary.egg) {
      state.sanctuary.egg.progress += Math.round(45 + scoreRatio * 55);
      if (state.sanctuary.egg.progress >= 100) {
        const hatched = createBeast(state.sanctuary.egg.speciesId, { bond: 78, mastery: 14 });
        state.beasts.push(hatched);
        if (!state.activeBeastUid) state.activeBeastUid = hatched.uid;
        state.sanctuary.egg = null;
        addChronicle(state, "裂纹兽卵破壳 · " + hatched.name, "御兽空间里咔嚓一声脆响，背甲带着一道斜裂纹的幼小岩土龟顶开蛋壳，睁眼先嗅了嗅你的手指。");
        eggMsg = "【破壳出世！】裂纹兽卵在共息温养下咔嚓裂开，一只「" + hatched.name + "」（" + hatched.mark + "）认主入队！";
      } else {
        eggMsg = "空间里的裂纹兽卵轻轻一颤，孵化进度升至 " + state.sanctuary.egg.progress + "%！";
      }
    }

    // 借感声呐显影
    if (scoreRatio >= 0.4) {
      const reg = Data.REGIONS[state.regionId];
      const clues = {
        baiyu: "借感声呐扫过河底：西桥墩暗流下藏着顺水沉来的灵石与鲜鱼，老河床浅滩有犁江幼鼋爬痕！",
        qilei: "借感声呐掠过石脊：背风鹿径里那头断角雷鹿正低头啃食雷草，此时去驯兽最稳！",
        xiyan: "借感声呐穿透沙层：干涸废井底三丈处分明涌动着活甜水，拿湿草或灵兽去探必有重获！",
        beize: "借感声呐映出古岛：崖顶千年古松灵气冲霄，带灵兽登松可求前辈点化！"
      };
      state.sonarDiscovered[state.regionId] = clues[reg.id];
      sonarMsg = clues[reg.id];
    } else {
      sonarMsg = "同步率达 40% 以上即可借兽感声呐显影当地暗踪（按住贴合波峰、松开顺波谷滑落）。";
    }

    return { qiGain, masteryGain, bondGain, eggMsg, evoMsg, sonarMsg };
  }

  function attemptBreakthrough(state) {
    const cur = getRealm(state);
    if (state.realm >= Data.REALMS.length - 1) return { ok: false, title: "已至当前试演顶峰", text: "你已踏入筑基初期，可自由游历四地或归隐写本纪。" };
    if (state.qi < cur.qiReq) return { ok: false, title: "真元尚欠火候", text: "当前真元 " + state.qi + " / " + cur.qiReq + "，多与灵兽节律共息或斗法积累真元吧。" };
    state.qi -= cur.qiReq;
    state.realm += 1;
    const next = getRealm(state);
    state.maxStamina = Math.min(6, state.maxStamina + (state.realm === 2 || state.realm === 5 ? 1 : 0));
    state.stamina = state.maxStamina;
    for (const b of state.beasts) {
      b.maxHp += 6;
      b.hp = b.maxHp;
      b.atk += 2;
    }
    addChronicle(state, "境界突破 · " + next.name, "人兽真元相融破开瓶颈，踏入「" + next.name + "」——" + next.perk);
    return { ok: true, audio: "bell", title: "破境成功 · " + next.name + "！", text: next.perk + "（全队灵兽受反哺，气血与攻击同步提升！）" };
  }

  function recruitBeast(state, speciesId, forced = false) {
    const maxSlots = getRealm(state).slots;
    if (state.beasts.length >= maxSlots) {
      return { ok: false, text: "当前境界（" + getRealm(state).name + "）最多携带 " + maxSlots + " 只灵兽，先破境扩充御兽空间吧！" };
    }
    const nb = createBeast(speciesId, { forced, bond: forced ? 24 : 64 });
    state.beasts.push(nb);
    if (!state.activeBeastUid) state.activeBeastUid = nb.uid;
    addChronicle(
      state,
      (forced ? "斗法强契 · " : "同行结契 · ") + nb.name,
      forced
        ? "在势场战盘里硬生生打服了「" + nb.name + "」（" + nb.mark + "）强行立契。它眼神仍带桀骜，须好生喂养共息才能化去反噬隐患。"
        : "历经步步耐心的距离博弈，野生「" + nb.name + "」（" + nb.mark + "）终于肯低下头，与你并肩同行！"
    );
    return { ok: true, beast: nb };
  }

  function save(state) {
    try {
      const clone = { ...state, pendingEvent: null };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
    } catch {}
  }
  function harvestFarm(state) {
    const f = state.sanctuary.farm;
    if (!f || f.daysLeft > 0) return { ok: false, title: "灵植未熟", text: f ? "还需 " + f.daysLeft + " 日才熟。" : "灵田空着，拖灵材进来种吧。" };
    const item = Data.ITEMS[f.seedId];
    const qty = state.sanctuary.soil === item.elem ? 3 : 2;
    addItem(state, f.seedId, qty);
    const bonusDew = state.sanctuary.soil === "wood";
    if (bonusDew) addItem(state, "herb_dew", 1);
    state.sanctuary.farm = null;
    return {
      ok: true, audio: "bell",
      title: "灵田丰收 · 采得「" + item.name + "」×" + qty + "！",
      text: "御兽空间灵气滋养有成，一口气收获 " + qty + " 份「" + item.name + "」" + (bonusDew ? "，百草灵泽还额外凝出一滴「百草灵露」！" : "！")
    };
  }

  function clearCauldron(state) {
    if (!state.sanctuary.cauldron) return null;
    const id = state.sanctuary.cauldron;
    addItem(state, id, 1);
    state.sanctuary.cauldron = null;
    return id;
  }

  function getRegionBounties(state, regionId = state.regionId) {
    return (Data.BOUNTY_TEMPLATES || []).filter((b) => b.region === regionId && !state.completedBounties?.[b.id]);
  }

  function completeBounty(state, bountyId) {
    const b = (Data.BOUNTY_TEMPLATES || []).find((x) => x.id === bountyId);
    if (!b || state.completedBounties?.[b.id]) return { ok: false, text: "此悬赏已结清。" };
    if (b.reqItem) {
      if ((state.items[b.reqItem] || 0) < b.reqCount) {
        return { ok: false, text: "手头「" + Data.ITEMS[b.reqItem].name + "」不足 " + b.reqCount + " 份。" };
      }
      addItem(state, b.reqItem, -b.reqCount);
    }
    state.completedBounties = state.completedBounties || {};
    state.completedBounties[b.id] = true;
    state.stones += b.rewardStones;
    state.qi += b.rewardQi || 10;
    if (b.rewardItem) addItem(state, b.rewardItem, 1);
    addChronicle(state, "揭榜成事 · " + b.title, "接下当地悬赏办妥了「" + b.title + "」，领回 " + b.rewardStones + " 灵石赏金与真元历练。");
    return {
      ok: true, audio: "coin",
      title: "悬赏结清 · +" + b.rewardStones + " 灵石！",
      text: "交付「" + b.title + "」，领得 " + b.rewardStones + " 灵石、真元 +" + (b.rewardQi || 10) + (b.rewardItem ? " 及「" + Data.ITEMS[b.rewardItem].name + "」！" : "！")
    };
  }

  function quickCraftRecipe(state, recipeIdx) {
    const r = (Data.ALCHEMY_RECIPES || [])[recipeIdx];
    if (!r) return { ok: false, title: "配方无效", text: "未找到该丹方。" };
    const [a, b] = r.inputs;
    const needSame = a === b;
    if (needSame ? (state.items[a] || 0) < 2 : (!hasItem(state, a) || !hasItem(state, b))) {
      return { ok: false, title: "灵材不足", text: "需要「" + Data.ITEMS[a].name + "」+「" + Data.ITEMS[b].name + "」。" };
    }
    addItem(state, a, -1);
    addItem(state, b, -1);
    addItem(state, r.output, 1);
    addChronicle(state, "炉火丹成 · " + Data.ITEMS[r.output].name, "以「" + Data.ITEMS[a].name + "」合「" + Data.ITEMS[b].name + "」，" + r.desc);
    return { ok: true, audio: "bell", title: r.title, text: r.desc + "（已放入手牌托盘！）" };
  }

  function getSmartSlotActions(state, slot) {
    const acts = [];
    const activeB = getBeast(state, state.activeBeastUid);

    if (slot.id === "baiyu_river") {
      if (hasItem(state, "dry_grass")) {
        acts.push({ label: "💧 浸干草探底流", primary: true, card: { kind: "item", itemId: "dry_grass" } });
      }
      if (activeB) {
        acts.push({ label: "🐾 派" + activeB.name + "潜底捞鱼", card: { kind: "beast", beastUid: activeB.uid } });
      }
    } else if (slot.id === "qilei_ridge") {
      if (hasItem(state, "sect_pass")) {
        acts.push({ label: "⚡ 凭青帖登台试炼", primary: true, card: { kind: "item", itemId: "sect_pass" } });
      }
      if (activeB) {
        acts.push({ label: "⚡ 携" + activeB.name + "拾雷砂", card: { kind: "beast", beastUid: activeB.uid } });
      }
    } else if (slot.id === "xiyan_well") {
      if (!state.flags.foundSweetWell && hasItem(state, "wet_grass")) {
        acts.push({ label: "💧 用湿草凿甜水脉！", primary: true, card: { kind: "item", itemId: "wet_grass" } });
      } else if (activeB) {
        acts.push({ label: state.flags.foundSweetWell ? "💧 汲两囊甜水" : "🐾 派" + activeB.name + "探废井水脉", primary: !state.flags.foundSweetWell, card: { kind: "beast", beastUid: activeB.uid } });
      }
    } else if (slot.id === "beize_shoal" && activeB) {
      acts.push({ label: "🌿 派" + activeB.name + "潜采寒玉藻", primary: true, card: { kind: "beast", beastUid: activeB.uid } });
    } else if (slot.id === "beize_pine" && activeB) {
      acts.push({ label: activeB.mentor ? "🌲 古松下悟招" : "🌲 带" + activeB.name + "拜师古松！", primary: true, card: { kind: "beast", beastUid: activeB.uid } });
    } else if (slot.id === "npc_atang" && activeB && activeB.elem === "water") {
      acts.push({ label: "⛵ 携" + activeB.name + "领水挣钱", card: { kind: "beast", beastUid: activeB.uid } });
    } else if (slot.id === "xiyan_wild") {
      acts.push({ label: "🐾 驯赤尾火牙狗", custom: { type: "taming", speciesId: "fire_hound" } });
    } else if (slot.id === "beize_wild") {
      acts.push({ label: "🌙 寻月印异变狐", custom: { type: "taming", speciesId: "mist_fox" } });
    } else if (slot.id === "qm_pool") {
      acts.push({ label: "🌙 驯月印异变狐", primary: true, custom: { type: "taming", speciesId: "mist_fox" } });
      acts.push({ label: "🐍 驯如意小金蛇", custom: { type: "taming", speciesId: "gold_snake" } });
    } else if (slot.id === "qm_boss") {
      acts.push({ label: "⚔ 迎战镇坛古傀儡！", primary: true, custom: { type: "combat", enemy: Data.REGIONS.qingming.enemyPool[0] } });
    }
    return acts;
  }

  function handleSecretRegionSlot(state, slotId) {
    if (slotId === "qm_stele") {
      if (state.stamina <= 0) return { ok: false, title: "气力已尽", text: "先歇息半日恢复体力再来参悟上古祖碑。" };
      state.stamina -= 1;
      state.qi += 32;
      for (const b of state.beasts) {
        b.mastery = Math.min(100, b.mastery + 14);
        syncBeastSkills(b);
      }
      return { ok: true, audio: "bell", title: "参悟上古御兽祖碑！", text: "碑上银字化光入识海：真元大涨 +32，全队灵兽熟练度 +14！" };
    }
    if (slotId === "qm_ruins") {
      if (state.stamina <= 0) return { ok: false, title: "气力已尽", text: "先歇息恢复气力再来搜宝吧。" };
      state.stamina -= 1;
      const loot = ["cold_algae", "thunder_sand", "herb_dew", "fox_incense", "rock_core"];
      const got = loot[Math.floor(Math.random() * loot.length)];
      addItem(state, got, 1);
      state.stones += 12;
      return { ok: true, audio: "coin", title: "搜检灵宝阁遗珍！", text: "在断壁古柜里翻出一份「" + Data.ITEMS[got].name + "」和 12 枚古灵石！" };
    }
    if (slotId === "qm_boss") {
      return { ok: true, audio: "alert", title: "惊动镇坛上古傀儡！", text: "石甲巨傀双目亮起白光踏步迎战，铺开五格势场！", openOverlay: { type: "combat", enemy: Data.REGIONS.qingming.enemyPool[0] } };
    }
    return null;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.regionId) return null;
      if (!parsed.arcs && window.SandboxEvents) parsed.arcs = window.SandboxEvents.initArcState();
      if (parsed.arcs && !parsed.arcs.qingming) parsed.arcs.qingming = { stage: 0 };
      if (!parsed.relations && window.SandboxEvents) parsed.relations = window.SandboxEvents.initRelations();
      if (!parsed.completedBounties) parsed.completedBounties = {};
      if (parsed.sanctuary && parsed.sanctuary.cauldron === undefined) parsed.sanctuary.cauldron = null;
      if (parsed.sanctuary && parsed.sanctuary.farm === undefined) parsed.sanctuary.farm = null;
      for (const [id, npc] of Object.entries(Data.NPCS)) {
        if (!parsed.npcState[id]) {
          parsed.npcState[id] = { region: npc.region, relation: 0, appraised: false, stock: Object.fromEntries(npc.offers.map((o) => [o.id, o.stock])) };
        }
      }
      for (const b of parsed.beasts || []) syncBeastSkills(b);
      parsed.pendingEvent = null;
      parsed.unreadEvents = parsed.unreadEvents || 0;
      return parsed;
    } catch { return null; }
  }

  window.SandboxEngine = {
    createGame,
    createBeast,
    syncBeastSkills,
    switchBeastSkill,
    isRegionUnlocked,
    getSeason,
    getRealm,
    addItem,
    hasItem,
    addChronicle,
    addNews,
    getItemPrice,
    getBeast,
    readyEvolution,
    triggerEvolution,
    advanceHalfDay,
    travelTo,
    describeCollisionPreview,
    resolveCollision,
    quickCraftRecipe,
    getSmartSlotActions,
    handleSecretRegionSlot,
    harvestFarm,
    clearCauldron,
    getRegionBounties,
    completeBounty,
    evaluateNegotiation,
    attemptAppraiseNpc,
    commitNegotiation,
    completeBreathSession,
    attemptBreakthrough,
    recruitBeast,
    elemName,
    save,
    load
  };
})();
