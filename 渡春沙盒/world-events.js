(() => {
  "use strict";

  const Data = window.SandboxData;

  function initArcState() {
    return {
      // 大线一：白榆渡旧河封堤 · 犁江母鼋踏麦
      oldRiver: {
        stage: 0, // 0=未爆发, 1=母鼋踏麦僵持(Day 2+), 2=已开沟护巢, 3=已帮官府强驱, 4=已夜运幼鼋, 5=逾期官府强封
        deadlineDay: 10,
        followUpSent: false
      },
      // 大线二：西盐道甜水井 · 商盟压境
      saltWell: {
        stage: 0, // 0=未发觉, 1=已凿井(待商盟盯上), 2=商盟上门威逼中, 3=高价卖断, 4=硬刚打赢自营, 5=三方合伙共营
        triggeredDay: null,
        lastDividendDay: 0
      },
      // 大线三：栖雷岭招试 · 断角老鹿与雷谷救人
      thunderTrial: {
        stage: 0, // 0=未开, 1=榜文预告(Day 4+), 2=开试进行中(Day 6-14), 3=弃赛救出陆青衣, 4=留场夺魁, 5=大比落幕错过
        luVisited: false
      },
      // 大线四：青冥古秘境现世（第 9 日或持残图开启）
      qingming: {
        stage: 0 // 0=隐没, 1=现世可闯, 2=破阵夺天品洗髓丹名震天下
      }
    };
  }

  function initRelations() {
    return {
      // 江湖恩怨：记录活生生的恩人、盟友与仇家
      grudges: [],   // { id, name, reason, resolved }
      allies: [],    // { id, name, note }
      letters: [],   // { day, from, title, text }
      seenEncounters: {}
    };
  }

  function addGrudge(state, id, name, reason) {
    if (!state.relations.grudges.some((g) => g.id === id)) {
      state.relations.grudges.push({ id, name, reason, resolved: false });
    }
  }

  function resolveGrudge(state, id) {
    const g = state.relations.grudges.find((x) => x.id === id);
    if (g) g.resolved = true;
  }

  function addAlly(state, id, name, note) {
    if (!state.relations.allies.some((a) => a.id === id)) {
      state.relations.allies.push({ id, name, note });
    }
  }

  function addLetter(state, from, title, text) {
    state.relations.letters.unshift({ day: state.day, from, title, text });
    if (state.relations.letters.length > 20) state.relations.letters.length = 20;
    state.unreadEvents = (state.unreadEvents || 0) + 1;
  }

  // ==================== 每日推进世界大局势 & 触发登门事件 ====================
  function tickWorldArcs(state, Engine) {
    const arcs = state.arcs;
    const queuedEvents = [];

    // --- 1. 旧河封堤大线 ---
    if (arcs.oldRiver.stage === 0 && state.day >= 2) {
      arcs.oldRiver.stage = 1;
      const line = "【大事爆发 · 白榆渡】第一只犁江母鼋绕开官设产卵滩，顺百年前干涸的老河床爬进了麦田！治水官要筑死堤强驱，守巢人求开水沟护幼，第 10 日前必见分晓！";
      Engine.addNews(state, line);
      addLetter(state, "白榆渡急讯", "母鼋爬进麦田了", "田主逼着佃户赔青苗，治水官已带人扛桩往旧支流去。去白榆渡【麦田老河道】可借湿草/水兽找旧水线、帮官府强驱、或邀阿棠夜运幼鼋！");
    }
    if (arcs.oldRiver.stage === 1 && state.day >= arcs.oldRiver.deadlineDay) {
      arcs.oldRiver.stage = 5;
      Engine.addNews(state, "【旧河结局 · 官堤合拢】无人居中周旋，治水官强行打桩封死了老河道。犁江母鼋带伤北退，白榆渡米价涨了三成，北泽古巢怨气渐重。");
      Engine.addChronicle(state, "旁观旧河封堤", "你忙着自己的事，白榆渡的老河道终究被官堤彻底封死。后来在茶棚听闻，那窝没能入河的幼鼋让北泽泽民记恨了整整一季。");
    }
    // 护巢成功 2 日后，农户托人送新麦与河底灵珠！
    if ((arcs.oldRiver.stage === 2 || arcs.oldRiver.stage === 4) && !arcs.oldRiver.followUpSent && state.day >= (arcs.oldRiver.resolvedDay || 2) + 2) {
      arcs.oldRiver.followUpSent = true;
      queuedEvents.push(buildFarmerThankEvent(state));
    }

    // --- 2. 西盐道甜水井 · 商盟压境 ---
    if (state.flags.foundSweetWell && arcs.saltWell.stage === 0) {
      arcs.saltWell.stage = 1;
      arcs.saltWell.triggeredDay = state.day;
      Engine.addNews(state, "【西盐道暗流】你凿出废井甜水脉的消息在商队里炸开了锅，西道大盐商严掌柜已派人四处打听你的下落！");
    }
    if (arcs.saltWell.stage === 1 && state.day >= (arcs.saltWell.triggeredDay || 1) + 2) {
      arcs.saltWell.stage = 2;
      queuedEvents.push(buildSaltGuildEvent(state));
    }
    // 自营甜水井每 4 天自动分红
    if ((arcs.saltWell.stage === 4 || arcs.saltWell.stage === 5) && state.day - (arcs.saltWell.lastDividendDay || 0) >= 4) {
      arcs.saltWell.lastDividendDay = state.day;
      const gain = arcs.saltWell.stage === 4 ? 22 : 14;
      state.stones += gain;
      Engine.addItem(state, "water_skin", 1);
      addLetter(state, "西盐道小盐队", "甜水井分红送到", "这几日旱风紧，来废井打水的商队排起长队。按约定捎来 " + gain + " 灵石与一囊清甜水！");
    }

    // --- 3. 栖雷岭外门招试 · 断角老鹿 ---
    if (arcs.thunderTrial.stage === 0 && state.day >= 4) {
      arcs.thunderTrial.stage = 1;
      Engine.addNews(state, "【栖雷岭榜文】栖雷宗招试帖子已贴满山集，第 6 日至第 14 日开试！奇怪的是，往年领路的断角老鹿今年始终没现身试场。");
      addLetter(state, "栖雷山门告示", "雷季招试将开", "第 6 日起栖雷岭【蓄雷石脊】正式开试（不持青帖亦可现场报名观战）。传闻断角老鹿在雷谷深处焦躁徘徊，似有蹊跷。");
    }
    if (arcs.thunderTrial.stage === 1 && state.day >= 6) {
      arcs.thunderTrial.stage = 2;
      Engine.addNews(state, "【栖雷大比开场！】各路散修携灵兽齐聚栖雷岭蓄雷石脊！若想入场角逐或一探究竟，第 14 日前速往栖雷岭！");
    }
    if (arcs.thunderTrial.stage === 2 && state.day > 14) {
      arcs.thunderTrial.stage = 5;
      Engine.addNews(state, "【栖雷大比落幕】今年栖雷岭外门招试已揭榜，听说落雷谷曾有一名候补弟子遇险，险些丧命。");
    }
    // 弃赛救出陆青衣 2 日后，他主动登门报恩！
    if (arcs.thunderTrial.stage === 3 && !arcs.thunderTrial.luVisited && state.day >= (arcs.thunderTrial.resolvedDay || 6) + 2) {
      arcs.thunderTrial.luVisited = true;
      queuedEvents.push(buildLuQingyiVisitEvent(state));
    }

    // --- 3.5 青冥古秘境现世 ---
    if (!arcs.qingming) arcs.qingming = { stage: 0 };
    if (arcs.qingming.stage === 0 && (state.day >= 9 || state.realm >= 2 || Engine.hasItem(state, "secret_map"))) {
      arcs.qingming.stage = 1;
      state.flags.qingmingUnlocked = true;
      Engine.addNews(state, "【天地异动 · 青冥古秘境现世！】四地水脉交汇处浮现上古御兽祖地入口，现已在【山河活卷】中心显现！传闻秘潭有月印异变狐、如意小金蛇与天品洗髓丹！");
      addLetter(state, "四方秘闻", "青冥古秘境入口已开！", "点开【山河活卷】即可直赴正中「青冥古秘境」参悟祖碑、驯服稀世异兽、挑战镇坛古傀儡！");
    }

    // --- 4. 活人主动登门事件（阿棠求助 / 陶娘夜托 / 仇家寻仇 / 家族债主） ---
    // 阿棠第 7 日登门求助（若还没签船契且未过期）
    if (state.day >= 7 && state.day < 12 && !Engine.hasItem(state, "boat_deed") && !state.flags.atangVisited) {
      state.flags.atangVisited = true;
      queuedEvents.push(buildAtangVisitEvent(state));
    }

    // 陶娘托付病危异兽（第 5 日后，若玩家在白榆渡或已过第 6 日）
    if (state.day >= 5 && !state.flags.taoEmergency && Math.random() < 0.45) {
      state.flags.taoEmergency = true;
      queuedEvents.push(buildTaoEmergencyEvent(state));
    }

    // 仇家主动寻仇（如果有未化解的仇家，35%概率半路堵人！）
    const activeGrudge = state.relations.grudges.find((g) => !g.resolved);
    if (activeGrudge && !queuedEvents.length && state.day >= 4 && Math.random() < 0.32) {
      queuedEvents.push(buildGrudgeAmbushEvent(state, activeGrudge));
    }

    // 没落兽族第 14 日债主亲自带恶奴堵门（比干扣钱爽一百倍！）
    if (state.originId === "clan" && state.debt > 0 && state.day >= 14 && !state.flags.debtCollectorVisited) {
      state.flags.debtCollectorVisited = true;
      queuedEvents.push(buildDebtCollectorEvent(state));
    }

    // --- 5. 若今天没排上大登门，低概率触发鲜活随机小说奇遇或灵兽自己搞事！ ---
    if (!queuedEvents.length && state.day >= 2 && Math.random() < 0.34) {
      const randEv = pickRandomNovelEncounter(state, Engine);
      if (randEv) queuedEvents.push(randEv);
    }

    if (queuedEvents.length) {
      state.pendingEvent = queuedEvents[0];
    }
  }

  // ==================== 地域动态大事件场景槽（直接出现在眼前桌面，支持万物拖拽！） ====================
  function getDynamicArcSlots(state) {
    const slots = [];
    const arcs = state.arcs;

    // 白榆渡：旧河封堤 · 麦田母鼋活事件槽
    if (state.regionId === "baiyu" && arcs.oldRiver.stage === 1) {
      slots.push({
        id: "arc_old_river",
        kind: "arc",
        name: "【大局势】麦田老河道 · 犁江母鼋",
        tag: "剩 " + Math.max(1, arcs.oldRiver.deadlineDay - state.day) + " 日 · 可拖湿草/灵兽/船契",
        desc: "一只巨型犁江母鼋爬进待收的麦田产卵！治水官举桩要封死老河，守巢人急得团团转。拖【湿蒲草】或【水兽】来找旧水线，或点开直接定夺！"
      });
    }

    // 栖雷岭：外门招试大比活事件槽
    if (state.regionId === "qilei" && arcs.thunderTrial.stage === 2) {
      slots.push({
        id: "arc_thunder_trial",
        kind: "arc",
        name: "【大局势】栖雷岭外门招试大比",
        tag: "第 14 日闭幕 · 断角老鹿异动",
        desc: "石脊擂台鼓声震天，各路散修与灵兽齐聚夺名次。奇怪的是，你的灵兽却焦躁地频频回头望向雷云滚滚的深谷……点开入场一探究竟！"
      });
    }

    // 西盐道：自营甜水井分红点
    if (state.regionId === "xiyan" && (arcs.saltWell.stage === 4 || arcs.saltWell.stage === 5)) {
      slots.push({
        id: "arc_my_well",
        kind: "arc",
        name: "【自家产业】西道活甜水井",
        tag: arcs.saltWell.stage === 4 ? "独资经营 · 每4日分红" : "三方共营 · 声望稳固",
        desc: "你守住的地下甜水脉已搭起木辘轳，来往小盐队皆按规矩交水费，也可随时免费灌满清水囊。"
      });
    }

    return slots;
  }

  // 处理对大事件槽位的点击或拖拽相碰！
  function resolveArcSlot(state, Engine, slotId, cardRef) {
    if (slotId === "arc_old_river") {
      return {
        ok: true,
        audio: "alert",
        title: "踏入麦田老河道",
        text: "水田泥泞，犁江母鼋缩在倒伏的麦浪里护着一窝白卵，官差与守巢人剑拔弩张。",
        openEvent: buildOldRiverDecisionEvent(state, Engine, cardRef)
      };
    }
    if (slotId === "arc_thunder_trial") {
      return {
        ok: true,
        audio: "spark",
        title: "步入栖雷岭招试场！",
        text: "雷声贴着山脊滚过，试场号角刚响，山谷里却突然传来一阵急促的鹿鸣与雷劈巨响！",
        openEvent: buildThunderTrialEvent(state, Engine)
      };
    }
    if (slotId === "arc_my_well") {
      Engine.addItem(state, "water_skin", 1);
      return {
        ok: true,
        audio: "water",
        title: "自家井口汲甜水",
        text: "守井的牧人笑着替你摇上一满囊清甜井水（获得「清水囊」×1），说道这几日严掌柜再不敢派人来寻晦气了。"
      };
    }
    return null;
  }

  // ==================== 具体交互事件构造器 ====================
  function buildOldRiverDecisionEvent(state, Engine, cardRef) {
    const hasWaterHint = state.flags.testedRiver || Engine.hasItem(state, "wet_grass") || (cardRef?.kind === "item" && cardRef.itemId === "wet_grass") || state.beasts.some((b) => b.elem === "water");
    const hasDeed = Engine.hasItem(state, "boat_deed");
    const choices = [];

    choices.push({
      id: "river_ditch",
      label: hasWaterHint
        ? "借水感与旧水线替守巢人开水沟，自掏 20 灵石赔青苗"
        : "先摸清老河暗水线（需湿蒲草或水属灵兽），再替农户赔 20 灵石开沟",
      disabled: !hasWaterHint || state.stones < 20,
      note: !hasWaterHint ? "先在白榆渡试湿蒲草或带水属灵兽来。" : state.stones < 20 ? "手头不足 20 灵石赔青苗。" : "第一只幼鼋将循你家灵兽气味入河，北泽与农户铭记大恩！",
      run(st, Eng) {
        st.stones -= 20;
        if (Eng.hasItem(st, "wet_grass")) Eng.addItem(st, "wet_grass", -1);
        st.arcs.oldRiver.stage = 2;
        st.arcs.oldRiver.resolvedDay = st.day;
        st.qi += 26;
        const b = Eng.getBeast(st, st.activeBeastUid);
        if (b) { b.bond = Math.min(100, b.bond + 14); b.tendencies.water += 18; }
        addAlly(st, "nest_keeper", "白榆渡守巢人与农户", "你自掏船钱赔青苗、开水沟送幼鼋入河，全村念你的情。");
        Eng.addNews(st, "【旧河新沟 · 幼鼋归江】有人找出百年前老水线并自垫青苗赔偿，第一窝犁江幼鼋已平安顺沟入河！");
        Eng.addChronicle(st, "开沟护巢 · 幼鼋入河", "你陪被全村埋怨的守巢人找出旧水线，自掏二十灵石压下青苗赔账。月色下，第一只幼鼋循着你家灵兽留下的气味滑进了大江。");
        return { title: "新沟引水，幼鼋归江！", text: "官差见青苗账已清、水沟又不伤主堤，只得收桩离去。守巢人红着眼向你深揖一礼，真元受此天地灵机激荡增长 +26！（两日后将有后续回响）", audio: "bell" };
      }
    });

    if (hasDeed) {
      choices.push({
        id: "river_night_boat",
        label: "凭【白榆合伙船契】请阿棠连夜改船底，悄声夜运幼鼋回北泽！",
        note: "不花冤枉钱、不得罪官府，阿棠与北泽双双欠你大人情！",
        run(st, Eng) {
          st.arcs.oldRiver.stage = 4;
          st.arcs.oldRiver.resolvedDay = st.day;
          st.qi += 30;
          st.npcState.atang.relation += 2;
          addAlly(st, "beize_elders", "北泽古巢泽民", "你与阿棠在吃水与安静之间改出夜渡船，悄悄送回了一窝犁江幼鼋。");
          Eng.addNews(st, "【白榆夜渡】封堤前夜，一艘吃水极稳的无声篷船悄然离开麦田河汊，满载幼鼋安抵北泽！");
          Eng.addChronicle(st, "夜运幼鼋", "你和阿棠连夜在船底垫麻减震，借春雾把一窝犁江幼鼋悄悄送回了北泽祖滩。次日官堤合拢，却空无一兽可伤。");
          return { title: "无声夜渡，满船生机！", text: "阿棠拍拍你的肩笑称这才是合伙买船的痛快！北泽泽民重谢你一份「寒玉藻」与 +30 真元！", audio: "bell", bonusItem: "cold_algae" };
        }
      });
    }

    choices.push({
      id: "river_official",
      label: "替治水官出头：展开五格战盘强驱暴怒的犁江母鼋（赏 45 灵石）",
      note: "立刻拿官府丰厚重赏，但守巢人与北泽泽民将与你结下梁子！",
      run(st, Eng) {
        return {
          title: "挥手迎战护卵母鼋！",
          text: "治水官大喜让开前路，怒目圆睁的巨型犁江母鼋掀翻麦浪扑了过来！",
          audio: "alert",
          openCombat: {
            enemy: {
              name: "护卵犁江母鼋", elem: "water", hp: 62, atk: 14, rewardStones: 45, rewardItem: "rock_core",
              onWinArc: "oldRiver_official",
              desc: "百岁水灵巨鼋，为护麦田里的幼卵寸步不让。"
            }
          }
        };
      }
    });

    choices.push({
      id: "river_leave",
      label: "暂不表态，退回渡口再想对策",
      note: "第 10 日前随时可回来介入。",
      run() {
        return { title: "暂观局势", text: "你站在田埂外把治水官与守巢人的争执尽收眼底，决定先备好手头筹码再说。", audio: "card" };
      }
    });

    return {
      eyebrow: "世界大事件 · 白榆渡旧河封堤",
      title: "麦田里的犁江母鼋",
      body: [
        "百年前官府把白榆渡河道裁直，老河床早已种满麦子、埋了三代祖坟。今年第一只犁江母鼋偏偏拖着沉重甲壳爬进了将熟的麦田产卵。",
        "治水官扛着木桩要即刻封死旧支流强驱巨鼋；守巢人拦在田埂前苦苦哀求开一条窄水沟。田主住在县城，种田的佃户还欠着去年租子——你怎么落子？"
      ],
      choices
    };
  }

  function buildFarmerThankEvent(state) {
    return {
      eyebrow: "江湖回响 · 有人托人捎来谢礼",
      title: "门前那袋带着水珠的新麦",
      body: [
        "清晨推开门，白榆渡那户被母鼋踩过麦田的佃户正站在廊下，憨厚地递来一袋刚脱壳的新麦与一枚温润发亮的「河底寒玉藻」。",
        "「昨晚我亲眼见着第一只小鼋顺着你家灵兽留下的味儿游进大江了！」他压低声音塞给你 18 灵石和一张旧水痕条，「北泽那帮老船头也听说了你的名字，往后去北泽，有事只管报你名号！」"
      ],
      choices: [
        {
          id: "accept_thanks",
          label: "收下新麦、寒玉藻与 18 灵石，记下这份善缘",
          note: "白榆渡与北泽声望提升，并得灵材回馈。",
          run(st, Eng) {
            st.stones += 18;
            Eng.addItem(st, "cold_algae", 1);
            st.qi += 12;
            addLetter(st, "白榆渡佃户", "新麦与幼鼋的消息", "麦田补种了晚豆，第一窝幼鼋已全数平安入江，乡邻都在传你与灵兽的义气。");
            return { title: "善缘得报", text: "收获 18 灵石、「寒玉藻」×1、真元 +12！这才是活在世道里的滋味。", audio: "bell" };
          }
        }
      ]
    };
  }

  function buildSaltGuildEvent(state) {
    return {
      eyebrow: "人物主动登门 · 西盐道大盐商压境",
      title: "严掌柜的铁马盐队堵住了去路",
      body: [
        "蹄声急骤！西盐道首富严掌柜派来的大管事带着两名佩刀散修找上了你，抬手便往桌上砸下一袋沉甸甸的灵石。",
        "「听说你靠自家兽在废井里凿出了活甜水？严东家出 85 灵石买断这口井的契书！你拿钱走人，咱们交个朋友；要是不识抬举硬留着自己卖水——西盐道的风沙大，可别怪走夜路不稳当！」"
      ],
      choices: [
        {
          id: "salt_sellout",
          label: "签字卖断甜水路，当场拿走 85 灵石暴利！",
          note: "一夜暴富！但西盐道淡水被商盟垄断涨价，小盐队与牧民心寒。",
          run(st, Eng) {
            st.stones += 85;
            st.arcs.saltWell.stage = 3;
            addAlly(st, "salt_guild", "西道大盐商严掌柜", "你高价把甜水井卖给了商盟，他把你奉作明白人。");
            Eng.addNews(st, "【西盐道垄断】神秘甜水井已被严掌柜高价买断，散商淡水价大涨，几支小盐队被迫散伙。");
            Eng.addChronicle(st, "一纸卖断甜水井", "你在严掌柜的威胁与厚利前点了头，揣着八十五枚沉甸甸的灵石离开盐道。后来收到牧人托人递来的空水囊，里面没剩半滴水。");
            return { title: "落袋 85 灵石", text: "大管事满意收起水契扬长而去。你手头骤然宽裕，足以买蛋、赎船或狂吞灵材冲击境界！", audio: "coin" };
          }
        },
        {
          id: "salt_fight",
          label: "掀翻灵石袋！铺开五格战盘硬刚商盟打手，水路归我自己经营！",
          note: "打赢后立住西道威名，甜水井每 4 日自动分红 22 灵石 + 清水囊！",
          run(st) {
            return {
              title: "寸步不让，拔阵迎敌！",
              text: "大管事脸色铁青一挥手，两名黑衣散修放出凶戾的铁甲鬣兽扑上前来！",
              audio: "alert",
              openCombat: {
                enemy: {
                  name: "严氏商盟打手与铁甲鬣兽", elem: "earth", hp: 64, atk: 14, rewardStones: 30, rewardItem: "salt_brick",
                  onWinArc: "saltWell_defend",
                  desc: "大盐商豢养的护队狠角色，皮糙肉厚，擅用重击压阵。"
                }
              }
            };
          }
        },
        {
          id: "salt_share",
          label: "以眼力斡旋：提议把甜水井划给小盐队与阿棠/老鬼三方共营，让严掌柜占三成干股",
          note: "不流血化险为夷！每 4 日稳拿 14 灵石分红，同时保住西道散商生计。",
          run(st, Eng) {
            st.arcs.saltWell.stage = 5;
            st.arcs.saltWell.lastDividendDay = st.day;
            st.appraise += 1;
            addAlly(st, "small_caravan", "西盐道小盐队联盟", "你既没向商盟低头也没玉石俱焚，替大家保住了活命的甜水。");
            Eng.addNews(st, "【西道新约】废井甜水路定下三方共营之约，严掌柜见各方抱团只得退步占三成干股。");
            Eng.addChronicle(st, "盐道三方共营", "面对商盟威逼，你把甜水脉摊成三份拉拢小盐队与地头蛇入伙，硬生生逼得严掌柜坐下来签了分利契。");
            return { title: "化险为夷，定下共营契！", text: "大管事权衡利弊咬牙签字。往后每 4 日井口自动给你捎来 14 灵石与清水囊，辨材察言造诣 +1！", audio: "bell" };
          }
        }
      ]
    };
  }

  function buildThunderTrialEvent(state, Engine) {
    const hasPass = Engine.hasItem(state, "sect_pass");
    const beast = Engine.getBeast(state, state.activeBeastUid);
    const beastName = beast ? beast.name : "试场旁的一只幼兽";
    return {
      eyebrow: "世界大事件 · 栖雷岭外门招试",
      title: "众目睽睽下，你的兽逃离了赛道！",
      body: [
        "栖雷宗外门试场钟鼓齐鸣！" + (hasPass ? "你凭外门青帖站上了最前排赛道。" : "沈默执事见你气度不凡，破例准你替补下场。"),
        "刚要开赛，深谷忽然滚下一道劈山惊雷！原本领路的断角老鹿竟在远处山崖急鸣两声——" + beastName + "猛地挣开灵线，头也不回往落雷谷狂奔而去！场边传出惊呼：刚才提前探路的候补弟子陆青衣被塌石与落雷困在谷底了！"
      ],
      choices: [
        {
          id: "trial_rescue",
          label: "弃赛！立刻跟上灵兽冲进落雷谷救人",
          note: "丢掉当场名次，先战谷底抢食妖豹救出陆青衣——两日后将获宗门秘法厚报与深厚羁绊！",
          run() {
            return {
              title: "弃赛奔谷，人兽同心！",
              text: "满场哄笑声甩在身后！你与灵兽扎进雷雾，果然看见重伤的陆青衣背靠焦岩，一头蓄雷黑豹正朝他扑去！",
              audio: "spark",
              openCombat: {
                enemy: {
                  name: "落雷谷蓄雷黑豹", elem: "thunder", hp: 60, atk: 15, rewardStones: 24, rewardItem: "thunder_sand",
                  onWinArc: "thunderTrial_rescue",
                  desc: "趁雷季落石捕猎受伤修士的凶猛雷兽。"
                }
              }
            };
          }
        },
        {
          id: "trial_compete",
          label: "死死勒住灵兽留场！拼尽全力拿下栖雷外门大比头名！",
          note: "赢下擂台可获 70 灵石与百草灵露，但灵兽亲密受损，谷底弟子生死难料。",
          run(st, Eng) {
            const b = Eng.getBeast(st, st.activeBeastUid);
            if (b) { b.bond = Math.max(10, b.bond - 15); b.lastReaction = "虽随你登台，眼神却一直不安地望向雷谷。"; }
            return {
              title: "强按兽意，登台夺魁！",
              text: "你喝令灵兽回头迎战！外门首席弟子冷笑一声，放出银雷隼扑向势场！",
              audio: "alert",
              openCombat: {
                enemy: {
                  name: "外门首席与银雷隼", elem: "thunder", hp: 66, atk: 15, rewardStones: 70, rewardItem: "herb_dew",
                  onWinArc: "thunderTrial_win",
                  desc: "栖雷宗本届招试最强对手，擅借蓄雷石脊先声夺人。"
                }
              }
            };
          }
        }
      ]
    };
  }

  function buildLuQingyiVisitEvent(state) {
    return {
      eyebrow: "人物主动登门 · 同道报恩",
      title: "陆青衣寻来，替你留了一张习术席位",
      body: [
        "刚歇下脚，一位肩缠绷带的青衫修士叩响了门扉——正是那天你在落雷谷拼命拖出来的竞争对手陆青衣。",
        "「那天满场都在争名次，只有你和你家灵兽肯弃赛冲进雷谷。」他郑重奉上一卷《栖雷引气诀》与 35 灵石，「我已经跟沈执事保举了你。往后山门讲道，我桌旁永远给你留一张席位；你若在江湖上撞了仇家，随时发信叫我！」"
      ],
      choices: [
        {
          id: "accept_lu",
          label: "收下《栖雷引气诀》与 35 灵石，结为生死同道",
          note: "真元 +40、灵石 +35、随机化解一名仇家恩怨（或提升栖雷关系）！",
          run(st, Eng) {
            st.stones += 35;
            st.qi += 40;
            st.npcState.shenmo.relation += 2;
            const g = st.relations.grudges.find((x) => !x.resolved);
            if (g) g.resolved = true;
            addAlly(st, "lu_qingyi", "栖雷外门弟子陆青衣", "雷谷救命之恩，他在宗门替你留着同桌习术席位。");
            Eng.addChronicle(st, "青衫报恩 · 同桌席位", "曾与你争大比名次的陆青衣亲手送来《栖雷引气诀》，并在栖雷宗替你留下一张席位。当年弃赛那一奔，换来比头名更重的情义。");
            return { title: "得《栖雷引气诀》与同道重义！", text: "真元大涨 +40、灵石 +35" + (g ? "，陆青衣还顺手替你摆平了「" + g.name + "」的寻仇风波！" : "！"), audio: "bell" };
          }
        }
      ]
    };
  }

  function buildAtangVisitEvent(state) {
    return {
      eyebrow: "人物主动登门 · 深夜叩门",
      title: "阿棠提着一壶浊酒寻来了",
      body: [
        "暮色深沉，船匠阿棠风尘仆仆寻到你落脚处，把粮行那张盖着红印的三年卖身船契拍在桌上，指节捏得发白。",
        "「第 12 日前要是还凑不够买船的定金，我这半辈子盼的自由就得押给粮行了。」她直盯着你的眼睛，「你手头有门路——要么拉我一把合伙买船，要么咱俩合手干一票跑商；你要是不方便，我也绝不怪你。」"
      ],
      choices: [
        {
          id: "atang_lend",
          label: "当场拿 32 灵石入股帮她赎船，立下【白榆合伙船契】！",
          disabled: state.stones < 32,
          note: state.stones < 32 ? "手头不足 32 灵石（也可去白榆渡案台拿物件和灵兽凑筹码）。" : "比正常案台便宜不少！立刻签下合伙船契，水路免体力 + 每季分红！",
          run(st, Eng) {
            st.stones -= 32;
            Eng.addItem(st, "boat_deed", 1);
            st.npcState.atang.stock.offer_deed = 0;
            st.npcState.atang.relation += 3;
            addAlly(st, "atang", "船匠阿棠（合伙船东）", "你雪中送炭帮她守住了自由，往后白榆渡到北泽的水路她永远替你留舱。");
            Eng.addChronicle(st, "雪中送炭 · 共署船契", "粮行催逼前夕，你拿出三十二灵石替阿棠挡住了卖身船期。灯下两人共署船契，她笑着把新船第一趟的舵交到你手里。");
            return { title: "共署【白榆合伙船契】！", text: "阿棠一口干了碗里浊酒，郑重将合伙船契推给你！往后白榆渡↔北泽赶路免体力，每换季自动分红 32 灵石！", audio: "bell" };
          }
        },
        {
          id: "atang_cargo",
          label: "手头也紧——给她 2 份紧俏货物/清水囊，帮她跑一趟短途缓口气",
          disabled: (state.items.water_skin || 0) + (state.items.salt_brick || 0) + (state.items.thunder_sand || 0) < 1,
          note: "延缓粮行期限 5 天（推迟至第 17 日），并增进阿棠交情！",
          run(st, Eng) {
            const pick = ["thunder_sand", "salt_brick", "water_skin"].find((id) => Eng.hasItem(st, id));
            Eng.addItem(st, pick, -1);
            st.npcState.atang.relation += 2;
            st.flags.atangDeadline = 17;
            return { title: "暂缓粮行逼债", text: "阿棠收下「" + Data.ITEMS[pick].name + "」抵了头一期利息，松了口气说又能多撑五天，等你攒够筹码再回白榆渡找她！", audio: "coin" };
          }
        },
        {
          id: "atang_decline",
          label: "实话实说各自保重，先顾好自己的修行路",
          note: "你完全自由，但第 12 日后阿棠将签给粮行并北上北泽。",
          run() {
            return { title: "各自谋生", text: "阿棠点点头没多说一句怨话，起身收起文书走进夜雾里。「江湖路远，若日后在北泽看见粮行的大船，说不定掌舵的还是我。」", audio: "card" };
          }
        }
      ]
    };
  }

  function buildTaoEmergencyEvent(state) {
    return {
      eyebrow: "人物主动登门 · 灵兽坊急叩",
      title: "陶娘抱来一只惊雷受创的幼兽",
      body: [
        "门外急叩三声，陶娘袖口沾满药灰，怀里裹着一只抽搐不止的幼水兽：「铺里同时送来两只急症，我分身乏术！你跟灵兽共息手稳，能不能替我用节律稳住它这口气？」"
      ],
      choices: [
        {
          id: "tao_help_breath",
          label: "立刻盘膝助阵：展开【实时节律共息】稳住幼兽性命！",
          note: "出手相助，陶娘必以秘制「百草灵露」与重谢相报！",
          run(st, Eng) {
            Eng.addItem(st, "herb_dew", 1);
            st.stones += 16;
            st.npcState.taoniang.relation += 2;
            addAlly(st, "taoniang", "灵兽坊掌柜陶娘", "急症之夜你出手稳住了幼兽性命，她在坊里永远给你留着熟人价。");
            return {
              title: "入静稳息，救回一命！",
              text: "你接过发抖的幼兽即刻起息！陶娘激动地塞来「百草灵露」×1 与 16 灵石诊金——趁势完成一轮节律共息吧！",
              audio: "breath",
              openOverlay: { type: "breath", beastUid: st.activeBeastUid }
            };
          }
        },
        {
          id: "tao_skip",
          label: "实在抽不开身，让陶娘另请老药工搭手",
          note: "不耗时不冒险，但错过陶娘的重谢。",
          run() {
            return { title: "婉拒急诊", text: "陶娘急匆匆抱着幼兽往邻街老药工家跑去。", audio: "card" };
          }
        }
      ]
    };
  }

  function buildDebtCollectorEvent(state) {
    return {
      eyebrow: "没落兽族恩怨 · 债主堵门",
      title: "族中旧债主带恶奴寻上门了！",
      body: [
        "四名凶神恶煞的催债恶奴一脚踹开客栈门，领头的青袍管事甩出泛黄的家族借据：「六十灵石旧债到期了！今天要么点清现银，要么把你那只宝贝灵兽留下抵债！」"
      ],
      choices: [
        {
          id: "debt_pay",
          label: "当场点清 " + state.debt + " 灵石，撕掉家族借据！",
          disabled: state.stones < state.debt,
          note: state.stones < state.debt ? "手头灵石不足。" : "从此债清身轻，家族旧案一笔勾销！",
          run(st, Eng) {
            st.stones -= st.debt;
            st.debt = 0;
            st.flags.debtHandled = true;
            Eng.addChronicle(st, "当场撕据 · 债清身轻", "你一文不少地将六十灵石砸在债主桌上，亲手撕碎了压在家族头上的旧借据。");
            return { title: "债清身轻！", text: "青袍管事验完灵石冷哼一声带人离去。压在心头的家族旧债彻底了结！", audio: "coin" };
          }
        },
        {
          id: "debt_fight",
          label: "掀翻借据！铺开五格战盘把催债恶奴统统打出去！",
          note: "打赢当场赖掉一半债务并缴获战利品，但会与青袍管事结仇！",
          run() {
            return {
              title: "少拿旧债压人，战盘上说话！",
              text: "你冷笑一声唤出灵兽，青袍管事怒喝一声放出护院恶犬扑了上来！",
              audio: "alert",
              openCombat: {
                enemy: {
                  name: "青袍催债恶奴与赤牙恶犬", elem: "earth", hp: 56, atk: 13, rewardStones: 28, rewardItem: "rock_core",
                  onWinArc: "debt_rebel",
                  desc: "仗势欺人的催债恶奴，以为落魄子弟好拿捏。"
                }
              }
            };
          }
        }
      ]
    };
  }

  function buildGrudgeAmbushEvent(state, grudge) {
    return {
      eyebrow: "江湖寻仇 · 恩怨找上门来",
      title: "仇家「" + grudge.name + "」半路截杀！",
      body: [
        "冷风忽起，几道黑影拦在必经之路前！领头的正是早前与你结下梁子的「" + grudge.name + "」——",
        "「" + grudge.reason + "——你以为躲到别处就没事了？今天不把这笔账算清，休想跨过这条道！」"
      ],
      choices: [
        {
          id: "grudge_fight",
          label: "正面开五格战盘，打到他再不敢来寻仇！",
          note: "打赢彻底化解这段恩怨，并反抢一笔灵石与灵材！",
          run() {
            return {
              title: "恩怨当场了断！",
              text: "你拍了拍身旁灵兽，直接展开五格势场迎战！",
              audio: "alert",
              openCombat: {
                enemy: {
                  name: grudge.name, elem: "thunder", hp: 58, atk: 14, rewardStones: 30, rewardItem: "thunder_sand",
                  onWinGrudgeId: grudge.id,
                  desc: "怀恨追踪而来的江湖仇家。"
                }
              }
            };
          }
        },
        {
          id: "grudge_bribe",
          label: "甩出 22 灵石买路钱，花钱消灾化解恩怨",
          disabled: state.stones < 22,
          note: state.stones < 22 ? "手头不足 22 灵石。" : "免去一场恶战，彻底了结这段仇怨。",
          run(st) {
            st.stones -= 22;
            resolveGrudge(st, grudge.id);
            return { title: "破财消灾", text: "对方掂了掂灵石袋冷哼一声收兵退走，这段梁子就此揭过。", audio: "coin" };
          }
        }
      ]
    };
  }

  // ==================== 鲜活随机小说奇遇库（含灵兽自己搞事！） ====================
  function pickRandomNovelEncounter(state, Engine) {
    const pool = [];
    const seen = state.relations.seenEncounters;

    // 1. 松叶灵鼠半夜偷藏灵石却叼回奇物！
    const squirrel = state.beasts.find((b) => b.speciesId === "pine_squirrel");
    if (squirrel && !seen.squirrel_stash && state.stones >= 5) {
      pool.push(() => {
        seen.squirrel_stash = true;
        return {
          eyebrow: "灵兽自己搞事 · 活物性情",
          title: squirrel.name + "半夜偷走了你的五枚灵石！",
          body: [
            "天刚亮，你发现钱袋松了一截——少了 5 枚灵石！正四下寻找，尾尖一撮雪毛的「" + squirrel.name + "」忽然鬼鬼祟祟从瓦檐滑下来，满嘴灰尘，啪嗒把一块拳头大的「岩心石」和半袋雷砂堆到你鞋面上，还仰头冲你甩尾巴讨夸！"
          ],
          choices: [
            {
              id: "sq_praise",
              label: "又气又笑，夸它有眼光（-5 灵石，获岩心石 + 雷砂 + 亲密大涨！）",
              note: "放手让它发挥寻宝天性！",
              run(st, Eng) {
                st.stones -= 5;
                Eng.addItem(st, "rock_core", 1);
                Eng.addItem(st, "thunder_sand", 1);
                squirrel.bond = Math.min(100, squirrel.bond + 14);
                squirrel.tendencies.earth += 16;
                Eng.addChronicle(st, "灵鼠私换奇材", squirrel.name + "半夜偷摸走你五枚灵石，不知从哪只老妖洞口换回岩心石与雷砂，乐得在桌上打滚。");
                return { title: "小财迷立大功！", text: "收获「岩心石」×1、「雷砂」×1，" + squirrel.name + "亲密 +14！", audio: "coin" };
              }
            }
          ]
        };
      });
    }

    // 2. 路边疯癫散修三蛋赌局
    if (!seen.three_eggs && state.stones >= 15) {
      pool.push(() => {
        seen.three_eggs = true;
        const canSpot = state.appraise >= 2;
        return {
          eyebrow: "江湖奇遇 · 黑市野摊",
          title: "疯癫散修的三枚蒙泥石蛋",
          body: [
            "路角一块油布上摆着三枚裹满河泥的灰蛋，卖蛋的独眼散修醉醺醺喊价：「十五灵石任挑一颗，开出死石头别哭，开出活异宝别笑！」",
            canSpot ? "【辨材眼力发动！】你一眼看穿左数第二颗蛋壳气孔里正透着极微弱的温润心跳，另外两颗分明是灌泥假蛋！" : "三颗蛋沾满干泥，凭肉眼极难分辨真假。"
          ],
          choices: [
            {
              id: "egg_pick_real",
              label: canSpot ? "花 15 灵石精准拿走左数第二颗活蛋！" : "花 15 灵石凭直觉赌一颗！",
              note: canSpot ? "必得真货「裂纹兽卵」或「演化玉简」！" : "看手气，可能捡大漏也可能亏钱。",
              run(st, Eng) {
                st.stones -= 15;
                if (canSpot || Math.random() < 0.55) {
                  const prize = Eng.hasItem(st, "mystery_egg") || st.sanctuary.egg ? "evo_scroll" : "mystery_egg";
                  Eng.addItem(st, prize, 1);
                  Eng.addChronicle(st, "野摊捡漏", "在疯癫散修的破布摊上花十五灵石挑走了真货「" + Data.ITEMS[prize].name + "」，摊主酒醒后拍肿了大腿。");
                  return { title: "捡了天大的漏！", text: "擦去干泥竟是货真价实的「" + Data.ITEMS[prize].name + "」！独眼散修酒醒一半，悔得直跺脚！", audio: "bell" };
                }
                Eng.addItem(st, "rock_core", 1);
                return { title: "蛋是空的，石头倒挺实诚", text: "敲开只是颗裹泥的空壳，好在底下压着一块「岩心石」，总算没全打水漂。", audio: "drop" };
              }
            },
            {
              id: "egg_walk",
              label: "摆手离开，不赌来路不明的野摊",
              note: "稳妥省钱。",
              run() { return { title: "一笑置之", text: "你摇摇头跨过破布摊，继续赶路。", audio: "card" }; }
            }
          ]
        };
      });
    }

    // 3. 火牙狗散修约战切磋
    if (!seen.fire_dog_duel) {
      pool.push(() => {
        seen.fire_dog_duel = true;
        return {
          eyebrow: "江湖奇遇 · 同道切磋",
          title: "牵着火牙狗的傲气少年拦路邀战",
          body: [
            "一名背着剑匣的年轻散修领着一只嘴角冒火星的火牙狗迎面走来。那火牙狗在宗门基地总被同类让着，傲得鼻孔朝天，一眼就盯上了你的灵兽呜呜低吼。",
            "少年抱拳笑道：「道友，我家火牙狗正想找个旗鼓相当的对手练练招！可敢立五格势场切磋一场？赢家拿 24 灵石与心得，点到为止！」"
          ],
          choices: [
            {
              id: "duel_accept",
              label: "欣然应战！展开五格势场切磋一场",
              note: "实战狂涨招式熟练度与灵石，赢了还能交个朋友！",
              run() {
                return {
                  title: "同道切磋，请赐教！",
                  text: "火牙狗兴奋地喷出一口火星跃进势场！点到为止，正好拿它练练地形连携！",
                  audio: "spark",
                  openCombat: {
                    enemy: {
                      name: "傲气火牙狗与年轻散修", elem: "thunder", hp: 50, atk: 12, rewardStones: 24, rewardItem: "herb_dew",
                      onWinArc: "fire_dog_friend",
                      desc: "招式刚猛但有点轻敌的年轻御兽师与火牙狗。"
                    }
                  }
                };
              }
            },
            {
              id: "duel_chat",
              label: "不打架，坐下各掏一口粮互换半日育兽心得",
              note: "和平涨真元 +12、辨材 +1！",
              run(st) {
                st.qi += 12;
                st.appraise += 1;
                return { title: "以兽会友", text: "两人蹲在路边聊起灵兽疲倦与对空练招的法门，你大受启发（真元 +12、辨材造诣 +1）！", audio: "breath" };
              }
            }
          ]
        };
      });
    }

    // 4. 破庙遇落难北泽药童
    if (!seen.temple_boy) {
      pool.push(() => {
        seen.temple_boy = true;
        return {
          eyebrow: "江湖奇遇 · 雨夜破庙",
          title: "山神庙里发抖的北泽小药童",
          body: [
            "阵雨急落，你在避雨的山神庙里撞见一名淋透的北泽小药童，他怀里死死护着一篮采来的珍稀水草，冻得嘴唇发青，却不肯生火怕烤坏灵草。"
          ],
          choices: [
            {
              id: "boy_give_water",
              label: "分他一份随身吃食或灵露，再帮他护住草篮",
              disabled: !Engine.hasItem(state, "fish") && !Engine.hasItem(state, "water_skin") && !Engine.hasItem(state, "herb_dew"),
              note: "小药童感恩，当场赠你「寒玉藻」与一份北泽隐秘情报！",
              run(st, Eng) {
                const give = ["fish", "water_skin", "herb_dew"].find((id) => Eng.hasItem(st, id));
                Eng.addItem(st, give, -1);
                Eng.addItem(st, "cold_algae", 1);
                st.sonarDiscovered.beize = "小药童偷偷相告：北泽崖顶千年古松极通灵性，把灵兽带到松下能得古松点化收徒！";
                addAlly(st, "beize_boy", "北泽小药童", "雨夜破庙的一份温情，他把北泽古松的秘密全告诉了你。");
                return { title: "破庙结善缘", text: "小药童千恩万谢塞给你一株「寒玉藻」，还悄悄把北泽崖顶千年古松能替灵兽点化拜师的秘密画给了你！", audio: "bell" };
              }
            },
            {
              id: "boy_rest",
              label: "各守半边屋檐避完这场雨便走",
              note: "无损无耗。",
              run() { return { title: "雨歇各行", text: "半炷香后雨停雾散，两人互相点了点头，各自踏上泥路。", audio: "water" }; }
            }
          ]
        };
      });
    }

    // 5. 栖雷岭天降紫电淬炼奇遇
    if (state.regionId === "qilei" && !seen.purple_lightning && state.beasts.length) {
      pool.push(() => {
        seen.purple_lightning = true;
        const b = Engine.getBeast(state, state.activeBeastUid);
        return {
          eyebrow: "天地异象 · 栖雷岭奇遇",
          title: "山脊凝起一道细如银丝的紫电！",
          body: [
            "头顶雷云骤压，一道罕见的「淬灵细紫电」正往面前青石尖缓缓垂落！" + b.name + "毛发倒竖，既紧张又隐隐透出渴望——若敢借这道细雷淬身，虽会受创，却能暴涨雷系异变灵机与真元！"
          ],
          choices: [
            {
              id: "bolt_take",
              label: "赌一把！与" + b.name + "并肩硬接这道淬灵细雷！",
              note: "灵兽受轻微雷伤，但雷倾向 +32、熟练 +15、真元 +28！",
              run(st, Eng) {
                b.hp = Math.max(8, b.hp - 12);
                b.tendencies.thunder += 32;
                b.mastery = Math.min(100, b.mastery + 15);
                st.qi += 28;
                Eng.addChronicle(st, "雷脊接紫电", "栖雷岭雷云压顶时，你与" + b.name + "没有躲进岩缝，反而迎着那道淬灵细紫电硬接了下来，焦糊味散后浑身灵脉大通！");
                return { title: "紫电入脉，灵机暴涨！", text: "噼啪一声巨响！" + b.name + "抖落一身电花，雷系异变倾向飙升 +32、熟练 +15，你丹田真元暴涨 +28！", audio: "spark" };
              }
            },
            {
              id: "bolt_dodge",
              label: "拉着灵兽躲进避风岩缝，顺手捡落雷震碎的雷砂",
              note: "零受伤，稳拿「雷砂」×1。",
              run(st, Eng) {
                Eng.addItem(st, "thunder_sand", 1);
                return { title: "稳避落雷，顺拾雷砂", text: "紫电劈碎青石后散落一地碎砂，你从容收起一份「雷砂」。", audio: "drop" };
              }
            }
          ]
        };
      });
    }

    // 6. 缺耳汐纹狸从浅水私叼沉船旧牌！
    const otter = state.beasts.find((b) => b.speciesId === "xi_otter");
    if (otter && !seen.otter_wood_token) {
      pool.push(() => {
        seen.otter_wood_token = true;
        return {
          eyebrow: "灵兽自己搞事 · 活物灵性",
          title: otter.name + "从河底叼回一块浸油旧木牌！",
          body: [
            "你刚在岸边歇气，「" + otter.name + "」忽然自己噗通扎进浅滩，片刻后湿漉漉爬回来，把一块刻着北泽古岛水痕的桐油旧木牌郑重推到你脚背上——木牌背面还嵌着两颗圆润河珠！"
          ],
          choices: [
            {
              id: "otter_keep_clue",
              label: "抚摸它的缺耳，收下木牌与 16 灵石（解开秘境线索！）",
              note: "收获 16 灵石 + 亲密 +12，并提前解锁【青冥古秘境】！",
              run(st, Eng) {
                st.stones += 16;
                otter.bond = Math.min(100, otter.bond + 12);
                st.flags.qingmingUnlocked = true;
                if (st.arcs?.qingming && st.arcs.qingming.stage === 0) st.arcs.qingming.stage = 1;
                Eng.addChronicle(st, "小狸献牌 · 秘境初现", otter.name + "独自潜入水底叼回一块古岛旧木牌，竟替你指出了青冥古秘境的隐秘入口！");
                return { title: "提前解锁【青冥古秘境】！", text: "收获 16 灵石，山河卷正中已显现「青冥古秘境」坐标！", audio: "bell" };
              }
            }
          ]
        };
      });
    }

    // 7. 白榆渡夜间鬼市游商
    if (!seen.ghost_market && Object.keys(state.items).length >= 2) {
      pool.push(() => {
        seen.ghost_market = true;
        return {
          eyebrow: "江湖奇遇 · 雾夜鬼市",
          title: "戴斗笠的鬼市游商拦路换宝",
          body: [
            "浓雾里飘来一盏青灯，戴破斗笠的游商不收灵石，只沙哑开口：「给我 12 灵石，或拿你手里寻常吃食换我一瓶秘制『聚灵兽丸』与『引雷符』，过村无店！」"
          ],
          choices: [
            {
              id: "gm_buy",
              label: "掏 12 灵石爽快换走【聚灵兽丸 + 引雷符】！",
              disabled: state.stones < 12,
              note: state.stones < 12 ? "手头不足 12 灵石。" : "血赚超值鬼市漏，直接武装战盘与灵兽！",
              run(st, Eng) {
                st.stones -= 12;
                Eng.addItem(st, "spirit_pill", 1);
                Eng.addItem(st, "thunder_talisman", 1);
                return { title: "鬼市淘得双宝！", text: "青灯一灭游商已隐入雾中，你手里多出一枚「聚灵兽丸」与一张「引雷符」！", audio: "bell" };
              }
            },
            {
              id: "gm_pass",
              label: "提防有诈，拱手绕道而行",
              note: "稳妥无损。",
              run() { return { title: "避开青灯", text: "你按住灵兽绕开青灯鬼市，稳稳走回大路。", audio: "card" }; }
            }
          ]
        };
      });
    }

    // 8. 苍穹大妖掠过 · 威压顿悟
    if (!seen.sky_leviathan && state.day >= 4) {
      pool.push(() => {
        seen.sky_leviathan = true;
        return {
          eyebrow: "天地奇观 · 大灵兽迁徙",
          title: "百丈雷云巨禽掠过头顶苍穹！",
          body: [
            "整片天幕骤然一暗！一头翼展百丈、浑身缠绕银雷的太古巨禽顺着千年兽道缓缓掠过云层，漫天威压震得四野草木伏倒。你的灵兽瑟瑟发抖，却又死死仰望苍穹！"
          ],
          choices: [
            {
              id: "sky_gaze",
              label: "拉紧灵兽并肩直视苍穹威压，强记那一缕太古气机！",
              note: "真元 +32，全队灵兽熟练 +12、亲密 +10！",
              run(st, Eng) {
                st.qi += 32;
                for (const b of st.beasts) {
                  b.mastery = Math.min(100, b.mastery + 12);
                  b.bond = Math.min(100, b.bond + 10);
                  Eng.syncBeastSkills(b);
                }
                Eng.addChronicle(st, "直视太古兽威", "百丈雷禽掠过天幕时你没有伏地避让，而是握紧灵兽直视那缕苍穹神意，人兽气机同时大进！");
                return { title: "仰观兽道 · 气机大涨！", text: "丹田真元暴涨 +32，随行灵兽皆有所悟（熟练 +12）！", audio: "spark" };
              }
            },
            {
              id: "sky_pick",
              label: "护住灵兽伏低身形，待威压散后拾取震落的灵材",
              note: "稳妥收下「雷砂」×1 与「百草灵露」×1！",
              run(st, Eng) {
                Eng.addItem(st, "thunder_sand", 1);
                Eng.addItem(st, "herb_dew", 1);
                return { title: "拾得大妖遗泽", text: "巨禽远去后，你从林间草石里拾得震落的「雷砂」与「百草灵露」！", audio: "drop" };
              }
            }
          ]
        };
      });
    }

    // 9. 双宠空间日常抢食（拥有>=2只灵兽时触发！）
    if (state.beasts.length >= 2 && !seen.duo_feast) {
      pool.push(() => {
        seen.duo_feast = true;
        const [b1, b2] = state.beasts;
        return {
          eyebrow: "空间日常 · 双兽活人感",
          title: b1.name + "和" + b2.name + "在御兽空间里拌嘴了！",
          body: [
            "刚探神识进御兽空间，就见「" + b1.name + "」和「" + b2.name + "」正为一块灵气最足的青石卧位互相呲牙，谁也不肯让半寸，齐齐扭头拿湿漉漉的眼睛告状般望着你！"
          ],
          choices: [
            {
              id: "duo_fair",
              label: "把青石挪大一圈铺两床干草，赏它们一人一口吃食",
              note: "双兽冰释前嫌：各自亲密 +12、熟练 +8！",
              run(st, Eng) {
                b1.bond = Math.min(100, b1.bond + 12); b1.mastery = Math.min(100, b1.mastery + 8);
                b2.bond = Math.min(100, b2.bond + 12); b2.mastery = Math.min(100, b2.mastery + 8);
                Eng.syncBeastSkills(b1); Eng.syncBeastSkills(b2);
                return { title: "双兽和好如初", text: b1.name + "和" + b2.name + "挤在一起打了个盹，双宠斗法默契更上一层楼！", audio: "breath" };
              }
            },
            {
              id: "duo_spar_fun",
              label: "干脆画个圈让它们当场比划两招，赢的睡大石！",
              note: "以战代练：两只兽攻击永久 +2、熟练 +12！",
              run(st, Eng) {
                b1.atk += 2; b1.mastery = Math.min(100, b1.mastery + 12);
                b2.atk += 2; b2.mastery = Math.min(100, b2.mastery + 12);
                Eng.syncBeastSkills(b1); Eng.syncBeastSkills(b2);
                return { title: "不打不相识！", text: "两只小家伙滚成一团过足了瘾，双双攻击 +2、熟练 +12，打完反而贴着鼻子睡着了！", audio: "combo" };
              }
            }
          ]
        };
      });
    }

    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)]();
  }

  // ==================== 战盘胜负回调：把斗法结果真实写回大世界恩怨！ ====================
  function onCombatVictory(state, Engine, enemyDef) {
    if (enemyDef.onWinArc === "oldRiver_official") {
      state.arcs.oldRiver.stage = 3;
      state.arcs.oldRiver.resolvedDay = state.day;
      state.npcState.taoniang.relation = Math.max(-2, state.npcState.taoniang.relation - 1);
      addGrudge(state, "nest_avengers", "北泽守巢泽民", "你在白榆渡帮官府强驱护卵母鼋、封死了老河道");
      Engine.addNews(state, "【官堤落成】治水官重金雇人驱走了麦田母鼋，河堤合拢、粮价回稳，但北泽泽民放出狠话要找那帮凶算账！");
      Engine.addChronicle(state, "驱鼋封堤 · 得赏结怨", "你帮治水官打退护卵母鼋拿到四十五灵石重赏，从此官道畅行，却也与北泽泽民结下了梁子。");
    } else if (enemyDef.onWinArc === "saltWell_defend") {
      state.arcs.saltWell.stage = 4;
      state.arcs.saltWell.lastDividendDay = state.day;
      addGrudge(state, "yan_assassins", "严氏商盟暗桩", "你在西盐道打跑了严掌柜的铁马打手，硬生生抢下甜水路");
      addAlly(state, "salt_herders", "西盐道牧人与小盐队", "你硬刚商盟保住了甜水井，大家推你作甜水东家。");
      Engine.addNews(state, "【西道震动】严掌柜的打手竟在废井前吃了瘪！那位带着灵兽的散修硬生生守住了地下甜水路！");
      Engine.addChronicle(state, "硬刚商盟 · 独掌甜水路", "你没有向严掌柜低头，一战打退商盟打手。此后西盐道废井立起你的水旗，每四日自生灵石分红。");
    } else if (enemyDef.onWinArc === "thunderTrial_rescue") {
      state.arcs.thunderTrial.stage = 3;
      state.arcs.thunderTrial.resolvedDay = state.day;
      const b = Engine.getBeast(state, state.activeBeastUid);
      if (b) b.bond = Math.min(100, b.bond + 18);
      Engine.addNews(state, "【雷谷义举】栖雷招试上有人弃赛跟着自家灵兽冲进落雷谷，硬生生从雷豹口中救下了重伤弟子陆青衣！");
      Engine.addChronicle(state, "弃赛救人 · 雷谷击豹", "众目睽睽下你弃了外门名次，跟着灵兽冲进落雷谷击退雷豹，把原本和你争名次的陆青衣背了出来。");
    } else if (enemyDef.onWinArc === "thunderTrial_win") {
      state.arcs.thunderTrial.stage = 4;
      state.npcState.shenmo.relation += 2;
      Engine.addNews(state, "【栖雷揭榜】外门大比新科头名诞生！那位狠人硬压住躁动的灵兽在石脊连破强敌，只是落雷谷有弟子重伤未归。");
      Engine.addChronicle(state, "栖雷夺魁", "你强按下躁动的灵兽留在石脊死战，一举挑落外门首席夺得头名重赏，但那晚灵兽独自背对着你趴了许久。");
    } else if (enemyDef.onWinArc === "debt_rebel") {
      state.debt = Math.max(0, state.debt - 30);
      addGrudge(state, "clan_collectors", "家族债主死士", "你掀翻借据把上门催债的恶奴统统打飞了出去");
      Engine.addChronicle(state, "掀桌打跑债主", "面对嚣张堵门的家族债主，你直接展开势场把恶奴打得抱头鼠窜，痛快归痛快，也知道他们绝不会善罢甘休。");
    } else if (enemyDef.onWinArc === "fire_dog_friend") {
      addAlly(state, "fire_dog_youth", "火牙狗与年轻散修", "路边势场切磋不打不相识，约好日后大比再见。");
    }

    if (enemyDef.isBoss && state.arcs?.qingming) {
      state.arcs.qingming.stage = 2;
      state.qi += 40;
      Engine.addNews(state, "【震动四地！】青冥古秘境的镇坛上古傀儡已被人携灵兽联手击破，天品洗髓丹落入那位御兽强人之手！");
      Engine.addChronicle(state, "破阵青冥 · 名动天下", "你在青冥古秘境祖碑前击败镇坛上古傀儡，捧走天品洗髓丹，从此四地散修与宗门无人不晓你与爱兽之名！");
    }

    if (enemyDef.onWinGrudgeId) {
      resolveGrudge(state, enemyDef.onWinGrudgeId);
      Engine.addChronicle(state, "了断仇怨 · " + enemyDef.name, "昔日仇家「" + enemyDef.name + "」半路截杀，被你与灵兽在五格势场里彻底打服，从此不敢再犯。");
    }
  }

  function getArcSummaries(state) {
    const a = state.arcs;
    return [
      {
        title: "一 · 白榆渡旧河封堤（犁江母鼋踏麦）",
        status: [
          "风平浪静（第 2 日爆发）",
          "⚡ 僵持中！第 " + a.oldRiver.deadlineDay + " 日前速往【白榆渡 · 麦田老河道】介入",
          "✓ 已开沟护巢，第一窝幼鼋循你家灵兽气味归江",
          "✓ 已帮官府强驱封堤，获重赏但与北泽结怨",
          "✓ 已邀阿棠夜运幼鼋安抵北泽祖滩",
          "✕ 已逾期，官府强封老河，白榆渡粮价动荡"
        ][a.oldRiver.stage]
      },
      {
        title: "二 · 西盐道甜水脉（大盐商压境）",
        status: [
          "传闻废井见底（带湿草或灵兽去西盐道【干涸废井】一探）",
          "⚡ 甜水已凿出！严掌柜的铁马盐队正在打听你的去向……",
          "⚡ 商盟威逼进行中！",
          "✓ 已高价 85 灵石卖断水路，严掌柜垄断盐道",
          "✓ 已硬刚打跑商盟，甜水井每 4 日自动分红 22 灵石 + 清水囊",
          "✓ 已促成三方共营，每 4 日稳拿 14 灵石分红"
        ][a.saltWell.stage]
      },
      {
        title: "三 · 栖雷岭外门招试（断角老鹿失踪）",
        status: [
          "尚未发榜（第 4 日预告，第 6 日开试）",
          "榜文已出，第 6 日起栖雷岭【蓄雷石脊】开试",
          "⚡ 招试激战中！第 14 日前可赴【栖雷岭】入场",
          "✓ 已弃赛跟灵兽冲进雷谷救出陆青衣，得宗门同桌席位",
          "✓ 已压住灵兽夺得外门大比头名重赏",
          "✕ 本届招试已落幕"
        ][a.thunderTrial.stage]
      },
      {
        title: "四 · 青冥古秘境（上古御兽祖地）",
        status: [
          "隐于四地水脉深处（第 9 日 / 炼气三层 / 找北泽墨婆婆换残图开启）",
          "⚡ 秘境入口已在【山河活卷】中心现世！内有异变月狐、金蛇与古傀儡！",
          "✓ 已击破镇坛上古傀儡夺得天品洗髓丹，名震四地！"
        ][(a.qingming?.stage) || 0]
      }
    ];
  }

  function buildNovelBiography(state, Engine) {
    const realm = Engine.getRealm(state);
    const season = Engine.getSeason(state);
    const beastsText = state.beasts.length
      ? state.beasts.map((b) => "「" + b.name + "」（" + b.mark + (b.evolvedId ? "，已破茧高阶蜕变" : "") + (b.mentor ? "，拜师" + b.mentor : "") + "）").join("、")
      : "尚独身游历，正待有缘灵兽";
    const allies = state.relations?.allies?.length
      ? state.relations.allies.map((a) => a.name).join("、")
      : "尚未广结深交";
    const grudges = state.relations?.grudges?.length
      ? state.relations.grudges.map((g) => g.name + (g.resolved ? "（已了）" : "（未了）")).join("、")
      : "江湖无宿敌";

    const chapters = [...state.chronicle].reverse().map((c, i) => "第" + (i + 1) + "回 · " + c.title + "（第" + c.day + "日）\n" + c.text);
    return {
      title: "《渡春 · " + state.originName + "御兽本纪》",
      summary: "游历至第 " + state.day + " 日（" + season.name + "），修至【" + realm.name + "】，身怀 " + state.stones + " 灵石，现居" + Data.REGIONS[state.regionId].name + "。",
      beastsText,
      allies,
      grudges,
      chapters
    };
  }

  window.SandboxEvents = {
    initArcState,
    initRelations,
    addGrudge,
    resolveGrudge,
    addAlly,
    addLetter,
    tickWorldArcs,
    getDynamicArcSlots,
    resolveArcSlot,
    onCombatVictory,
    getArcSummaries,
    buildNovelBiography
  };
})();
