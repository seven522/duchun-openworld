(() => {
  "use strict";

  const MAP_W = 3600;
  const MAP_H = 2400;

  // ==================== 鬼谷八荒式 · 五重大域（突破境界逐步解封！） ====================
  const DOMAINS = [
    { id: "baiyu_domain", name: "第一域·白榆渡洲", short: "白榆渡洲", reqRealm: 1, lvMin: 1, lvMax: 4, maxBeastTier: 3, center: { x: 900, y: 1800 }, desc: "水乡初境，百川汇渡，适合炼气初期修士游历启灵。" },
    { id: "xiyan_domain", name: "第二域·西盐荒域", short: "西盐荒域", reqRealm: 2, lvMin: 5, lvMax: 8, maxBeastTier: 5, center: { x: 900, y: 600 }, desc: "黄沙盐道与黑市拍卖场所在，需【炼气圆满】方可破障踏入！" },
    { id: "beize_domain", name: "第三域·北泽雾域", short: "北泽雾域", reqRealm: 3, lvMin: 9, lvMax: 12, maxBeastTier: 7, center: { x: 2700, y: 1800 }, desc: "烟芦迷泽与千年古松雾岛，需【筑基大道】方可破障踏入！" },
    { id: "qilei_domain", name: "第四域·栖雷仙域", short: "栖雷仙域", reqRealm: 4, lvMin: 13, lvMax: 17, maxBeastTier: 9, center: { x: 2700, y: 600 }, desc: "雷云绝岭与剑修仙宗所在，需【金丹真君】方可破障踏入！" },
    { id: "qingming_domain", name: "第五域·青冥圣域", short: "青冥圣域", reqRealm: 5, lvMin: 18, lvMax: 24, maxBeastTier: 10, center: { x: 1800, y: 1200 }, radius: 390, desc: "九州中央太古禁地！藏有青冥幼蛟、十层镇妖古塔与登圣天劫，需【元婴老祖】破开圣域界障！" }
  ];

  const SHICHEN = ["子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时"];
  const SEASONS = [
    { id: "spring", name: "春汛", desc: "春水涨渡，水兽活跃，寒玉藻与鲜鱼丰产。", priceMod: { fish: 0.8, cold_algae: 0.85, thunder_sand: 1.25 } },
    { id: "thunder", name: "雷季", desc: "栖雷岭雷云聚顶，雷砂大量震落，清水涨价。", priceMod: { thunder_sand: 0.72, water_skin: 1.35, rock_core: 0.9 } },
    { id: "drought", name: "旱秋", desc: "西盐道干裂，淡水与灵露暴涨，盐砖便宜。", priceMod: { water_skin: 1.55, herb_dew: 1.35, salt_brick: 0.75 } },
    { id: "winter", name: "寒冬", desc: "北泽凝薄冰，秘境灵气外泄，鲜肉与灵丹热销。", priceMod: { fish: 1.35, spirit_pill: 1.25, cold_algae: 1.25 } }
  ];

  // 7重修仙境界（每破一境：解封更大新域 + 提升灵兽阶位上限 + 修士战力成倍跃升！）
  const REALMS = [
    { level: 0, name: "凡胎未入道", qiReq: 50, stoneReq: 0, maxActive: 1, maxRoster: 4, maxBeastTier: 2, hp: 110, atk: 14, unlockDomain: "baiyu_domain", perk: "可携 1 只幼兽在白榆渡洲初试灵途。" },
    { level: 1, name: "炼气初期", qiReq: 120, stoneReq: 45, maxActive: 2, maxRoster: 5, maxBeastTier: 3, hp: 165, atk: 24, unlockDomain: "baiyu_domain", perk: "开放【第一域·白榆渡洲】 · 双宠出战 · 灵兽最高晋升【三阶】！" },
    { level: 2, name: "炼气圆满", qiReq: 320, stoneReq: 120, maxActive: 2, maxRoster: 6, maxBeastTier: 5, hp: 310, atk: 48, unlockDomain: "xiyan_domain", perk: "破障解封【第二域·西盐荒域】 · 灵兽最高晋升【五阶】！" },
    { level: 3, name: "筑基大道", qiReq: 680, stoneReq: 260, maxActive: 3, maxRoster: 7, maxBeastTier: 7, hp: 580, atk: 92, unlockDomain: "beize_domain", perk: "破障解封【第三域·北泽雾域】 · 解锁【三宠齐阵】 · 灵兽最高【七阶】！" },
    { level: 4, name: "金丹真君", qiReq: 1350, stoneReq: 520, maxActive: 3, maxRoster: 8, maxBeastTier: 9, hp: 1080, atk: 175, unlockDomain: "qilei_domain", perk: "破障解封【第四域·栖雷仙域】 · 解锁高阶合体必杀 · 灵兽最高【九阶】！" },
    { level: 5, name: "元婴老祖", qiReq: 2500, stoneReq: 980, maxActive: 3, maxRoster: 10, maxBeastTier: 10, hp: 1980, atk: 320, unlockDomain: "qingming_domain", perk: "破障解封【第五域·青冥圣域】 · 解锁【✦圣阶登圣天劫】与镇妖古塔！" },
    { level: 6, name: "化神大尊", qiReq: 99999, stoneReq: 0, maxActive: 3, maxRoster: 12, maxBeastTier: 10, hp: 3450, atk: 540, unlockDomain: "qingming_domain", perk: "九州至高大尊！统御五域万兽，全队战斗攻血额外 +15%！" }
  ];

  const ITEMS = {
    dry_grass: { id: "dry_grass", name: "干蒲草", cat: "mat", elem: "wood", price: 5, exp: 14, desc: "炼符/种田 · 喂+14经" },
    fish: { id: "fish", name: "鲜鱼肉", cat: "food", elem: "water", price: 9, exp: 28, desc: "水兽口粮 · 喂+28经" },
    water_skin: { id: "water_skin", name: "清水囊", cat: "tool", elem: "water", price: 8, exp: 12, desc: "战斗润场 · 跑商俏货" },
    thunder_sand: { id: "thunder_sand", name: "雷砂", cat: "mat", elem: "thunder", price: 16, exp: 34, desc: "雷脉进化 · 炼引雷符" },
    cold_algae: { id: "cold_algae", name: "寒玉藻", cat: "mat", elem: "water", price: 18, exp: 38, desc: "寒脉进化 · 炼冰水网" },
    herb_dew: { id: "herb_dew", name: "百草灵露", cat: "food", elem: "wood", price: 22, exp: 42, desc: "木脉进化 · 喂+42经" },
    rock_core: { id: "rock_core", name: "岩心石", cat: "mat", elem: "earth", price: 16, exp: 34, desc: "土脉进化 · 洗灵饰词条" },
    salt_brick: { id: "salt_brick", name: "粗盐砖", cat: "trade", elem: "earth", price: 12, exp: 10, desc: "跑商特产 · 跨域赚差价" },
    mystery_egg: { id: "mystery_egg", name: "裂纹兽卵", cat: "egg", elem: "earth", price: 45, exp: 0, desc: "温槽孵化稀有灵兽" },
    thunder_talisman: { id: "thunder_talisman", name: "引雷符", cat: "battle", elem: "thunder", price: 25, exp: 0, desc: "战斗落雷 · 全场蓄雷" },
    frost_net: { id: "frost_net", name: "玄冰水网", cat: "battle", elem: "water", price: 26, exp: 0, desc: "战斗冰封打断 · 全场水润" },
    spirit_pill: { id: "spirit_pill", name: "聚灵兽丸", cat: "food", elem: "wood", price: 42, exp: 95, desc: "喂+95经回血 · 纯阳进化材" },
    grand_pill: { id: "grand_pill", name: "大还灵兽丹", cat: "food", elem: "earth", price: 96, exp: 260, desc: "高阶兽丹 · 喂+260经回血" },
    break_elixir: { id: "break_elixir", name: "破境固元丹", cat: "elixir", elem: "earth", price: 52, exp: 0, desc: "修士服用 · 真元+95" },
    capture_seal: { id: "capture_seal", name: "灵契收兽符", cat: "battle", elem: "wood", price: 20, exp: 0, desc: "战斗捕兽 · 成功率大增" },
    heaven_pill: { id: "heaven_pill", name: "天品洗髓丹", cat: "elixir", elem: "earth", price: 145, exp: 320, desc: "真元+240 或 兽+320经/圣材" }
  };

  // 灵兽可穿戴灵饰装备！
  const GEARS = {
    water_bead: { id: "water_bead", name: "避水灵珠", price: 38, bonusHp: 28, bonusAtk: 6, bonusSpd: 0.12, desc: "血+28 攻+6 速+12%" },
    thunder_ring: { id: "thunder_ring", name: "聚雷铜环", price: 44, bonusHp: 12, bonusAtk: 13, bonusSpd: 0.16, desc: "攻+13 血+12 速+16%" },
    stone_plate: { id: "stone_plate", name: "玄岩护心甲", price: 42, bonusHp: 56, bonusAtk: 5, bonusSpd: 0, desc: "血+56 攻+5 · 抗伤" },
    pine_pouch: { id: "pine_pouch", name: "聚灵古松佩", price: 48, bonusHp: 24, bonusAtk: 9, bonusSpd: 0.18, desc: "血+24 攻+9 速+18%" },
    moon_bell: { id: "moon_bell", name: "霜月灵铃", price: 64, bonusHp: 38, bonusAtk: 16, bonusSpd: 0.22, desc: "血+38 攻+16 速+22%" },
    dragon_seal: { id: "dragon_seal", name: "青冥祖龙印", price: 140, bonusHp: 95, bonusAtk: 32, bonusSpd: 0.28, desc: "圣饰 · 血+95 攻+32 速+28%" },
    chaos_crown: { id: "chaos_crown", name: "混沌御兽冠", price: 220, bonusHp: 160, bonusAtk: 52, bonusSpd: 0.36, desc: "终极圣饰 · 血+160 攻+52 速+36%" }
  };

  const RECIPES = [
    { inputs: ["thunder_sand", "dry_grass"], output: "thunder_talisman", desc: "战斗直劈落雷并令全场蓄雷" },
    { inputs: ["cold_algae", "water_skin"], output: "frost_net", desc: "战斗冰封打断敌方并湿润全场" },
    { inputs: ["herb_dew", "fish"], output: "spirit_pill", desc: "喂兽涨 95 经验 + 16 亲密，亦可用于纯阳特殊进化" },
    { inputs: ["rock_core", "herb_dew"], output: "break_elixir", desc: "修士直增 +95 真元冲境" },
    { inputs: ["dry_grass", "fish"], output: "capture_seal", desc: "战斗残血收服野生灵兽神符" },
    { inputs: ["spirit_pill", "cold_algae"], output: "grand_pill", desc: "炼成【大还灵兽丹】：高阶兽丹，喂兽暴涨 260 经验冲九阶！" },
    { inputs: ["spirit_pill", "break_elixir"], output: "heaven_pill", desc: "炼成【天品洗髓丹】：+240 真元或冲圣阶必备至宝！" }
  ];

  // ==================== 一阶 → 九阶 → 圣阶（与修士七重境界同步的精细数值曲线！） ====================
  const BEAST_TIERS = [
    { tier: 1, short: "一阶", title: "一阶·幼生", reqLv: 1, reqRealm: 1, hpMult: 1, atkMult: 1, spdAdd: 0, qiBonus: 0, desc: "初结灵契的幼生形态。" },
    { tier: 2, short: "二阶", title: "二阶·启灵", reqLv: 2, reqRealm: 1, hpMult: 1.10, atkMult: 1.10, spdAdd: 0.02, qiBonus: 20, desc: "灵窍初开，可不耗材自然启灵，或择灵材开启异脉！" },
    { tier: 3, short: "三阶", title: "三阶·蜕凡", reqLv: 4, reqRealm: 1, hpMult: 1.11, atkMult: 1.11, spdAdd: 0.02, qiBonus: 30, desc: "洗筋伐髓，称霸第一域白榆渡洲！" },
    { tier: 4, short: "四阶", title: "四阶·真形", reqLv: 6, reqRealm: 2, hpMult: 1.12, atkMult: 1.12, spdAdd: 0.03, qiBonus: 48, desc: "真形初成（需修士【炼气圆满】）！体态大蜕并领悟本命真技。" },
    { tier: 5, short: "五阶", title: "五阶·灵魄", reqLv: 8, reqRealm: 2, hpMult: 1.13, atkMult: 1.13, spdAdd: 0.03, qiBonus: 68, desc: "灵魄凝实，纵横第二域西盐荒域！" },
    { tier: 6, short: "六阶", title: "六阶·化灵", reqLv: 10, reqRealm: 3, hpMult: 1.14, atkMult: 1.14, spdAdd: 0.03, qiBonus: 95, desc: "半步妖王之境（需修士【筑基大道】），灵气自成周天。" },
    { tier: 7, short: "七阶", title: "七阶·通玄", reqLv: 12, reqRealm: 3, hpMult: 1.15, atkMult: 1.15, spdAdd: 0.03, qiBonus: 130, desc: "通晓天地玄机，威镇第三域北泽雾域！" },
    { tier: 8, short: "八阶", title: "八阶·破虚", reqLv: 14, reqRealm: 4, hpMult: 1.16, atkMult: 1.16, spdAdd: 0.04, qiBonus: 180, desc: "步虚御风（需修士【金丹真君】），踏足栖雷仙域！" },
    { tier: 9, short: "九阶", title: "九阶·至尊", reqLv: 16, reqRealm: 4, hpMult: 1.17, atkMult: 1.17, spdAdd: 0.04, qiBonus: 250, desc: "九阶极境大圆满！破【元婴老祖】即可引动九霄登圣天劫！" },
    { tier: 10, short: "圣阶", title: "✦ 圣阶·万兽圣尊", reqLv: 18, reqRealm: 5, hpMult: 1.28, atkMult: 1.28, spdAdd: 0.08, qiBonus: 420, isSaint: true, desc: "破九阶天锁、登临【圣阶】（需修士【元婴老祖】）！周身显化金墨圣环，横扫青冥圣域！" }
  ];

  // 每一次升阶均可自选的 6 种【特殊进化】灵材触媒（平衡加成：重在血脉机制与绝技差异，不破坏后期数值！）
  const SPECIAL_CATALYSTS = [
    {
      id: "water_evo",
      itemId: "cold_algae",
      saintQty: 2,
      traitId: "water",
      traitName: "玄冰寒脉",
      elem: "water",
      prefix: "玄冰",
      saintTitle: "太阴圣",
      hpBonus: 1.07,
      atkBonus: 1.04,
      spdBonus: 0.03,
      desc: "以寒玉藻催化寒渊异变：气血与攻击额外微增，战斗攻击附带【寒渊润场＆压制敌方读条】！",
      skill: { id: "sp_ice_surge", name: "玄冰寒潮", elem: "water", mult: 1.85, effect: "wet", desc: "寒脉特化技：巨浪冰潮席卷并令全场水润！" },
      saintSkill: { id: "st_ice_domain", name: "圣境·太阴玄冰寂", elem: "water", mult: 2.65, effect: "stun", desc: "圣阶绝技：太阴寒潮冻结震晕强敌并润湿全场！" }
    },
    {
      id: "thunder_evo",
      itemId: "thunder_sand",
      saintQty: 2,
      traitId: "thunder",
      traitName: "紫霄劫雷脉",
      elem: "thunder",
      prefix: "劫雷",
      saintTitle: "紫霄圣",
      hpBonus: 1.03,
      atkBonus: 1.09,
      spdBonus: 0.05,
      desc: "以雷砂引紫霄劫火淬体：强化攻击与蓄力速度，战斗攻击附带【额外劫雷追击伤】！",
      skill: { id: "sp_violet_bolt", name: "紫霄劫雷闪", elem: "thunder", mult: 1.95, effect: "shock", desc: "雷脉特化技：极速紫雷贯顶，对湿润目标触发巨额感电！" },
      saintSkill: { id: "st_thunder_judgement", name: "圣境·九霄紫雷灭", elem: "thunder", mult: 2.85, effect: "thunder_field", desc: "圣阶绝技：九霄神雷灭世轰落，令全场蓄雷！" }
    },
    {
      id: "wood_evo",
      itemId: "herb_dew",
      saintQty: 2,
      traitId: "wood",
      traitName: "青木长生脉",
      elem: "wood",
      prefix: "青木",
      saintTitle: "长生圣",
      hpBonus: 1.09,
      atkBonus: 1.04,
      spdBonus: 0.03,
      desc: "以百草灵露滋养长生生机：提升气血，战斗每次出招自动【为伤势最重队友回血】！",
      skill: { id: "sp_evergreen", name: "青木长生阵", elem: "wood", mult: 1.75, effect: "heal", desc: "木脉特化技：青木灵风斩敌并大幅回复己方气血！" },
      saintSkill: { id: "st_wood_revive", name: "圣境·万木长生诀", elem: "wood", mult: 2.55, effect: "heal", desc: "圣阶绝技：万木逢春重创敌阵并令全队大回春！" }
    },
    {
      id: "earth_evo",
      itemId: "rock_core",
      saintQty: 2,
      traitId: "earth",
      traitName: "镇岳玄岩脉",
      elem: "earth",
      prefix: "玄岩",
      saintTitle: "镇岳圣",
      hpBonus: 1.12,
      atkBonus: 1.03,
      spdBonus: 0.01,
      desc: "以岩心石铸就玄岩霸体：强化气血，战斗出招自动【为全队叠加厚重岩甲护盾】！",
      skill: { id: "sp_titan_guard", name: "玄岩镇岳压", elem: "earth", mult: 1.8, effect: "shield", desc: "土脉特化技：山岳沉压重伤敌方并赐全队护盾！" },
      saintSkill: { id: "st_earth_mountain", name: "圣境·厚土不动山", elem: "earth", mult: 2.6, effect: "shield", desc: "圣阶绝技：太古神山镇压，全队获巨厚圣盾！" }
    },
    {
      id: "fire_evo",
      itemId: "spirit_pill",
      saintQty: 2,
      traitId: "fire",
      traitName: "纯阳烈罡脉",
      elem: "thunder",
      prefix: "纯阳",
      saintTitle: "焚天圣",
      hpBonus: 1.06,
      atkBonus: 1.08,
      spdBonus: 0.04,
      desc: "以聚灵兽丸炼入纯阳丹火：攻血速均衡强化，战斗出招【额外积攒怒气与纯阳补伤】！",
      skill: { id: "sp_yang_flare", name: "纯阳烈罡破", elem: "thunder", mult: 2.0, effect: "shock", desc: "丹火特化技：炽烈纯阳罡气轰穿敌阵！" },
      saintSkill: { id: "st_solar_flame", name: "圣境·大日焚天罡", elem: "thunder", mult: 2.9, effect: "shock", desc: "圣阶绝技：大日圣焰焚空，毁天灭地！" }
    },
    {
      id: "saint_evo",
      itemId: "heaven_pill",
      saintQty: 1,
      traitId: "saint",
      traitName: "混沌无极圣脉",
      elem: "thunder",
      prefix: "混沌",
      saintTitle: "混沌无极圣",
      hpBonus: 1.14,
      atkBonus: 1.14,
      spdBonus: 0.08,
      desc: "【至高异化】消耗天品洗髓丹洗净凡血：全属性跃升，战斗触发【攻防回血压条四重圣威】！",
      skill: { id: "sp_chaos_strike", name: "混沌破界斩", elem: "thunder", mult: 2.2, effect: "stun", desc: "混沌至高技：破界一击震晕强敌并爆发巨伤！" },
      saintSkill: { id: "st_chaos_genesis", name: "圣境·混沌开天灭", elem: "thunder", mult: 3.15, effect: "stun", desc: "终极圣阶神通：混沌开天，一念镇灭万邪！" }
    }
  ];

  // 9种鲜活灵兽（每只自带永久外貌印记、成长曲线、多招式、可视化演化树！）
  const SPECIES = {
    xi_otter: {
      id: "xi_otter", name: "汐纹狸", mark: "左耳缺了一角", elem: "water", art: "shop", evoArt: "evo_xi",
      baseHp: 78, baseAtk: 16, speed: 1.05, fav: ["fish", "cold_algae"],
      skills: [
        { id: "tide_push", name: "汐浪推击", elem: "water", mult: 1.25, cd: 1, effect: "wet", desc: "掀浪冲击并令敌方湿润。" },
        { id: "abyss_strike", name: "潜渊破浪", elem: "water", mult: 1.65, unlockLv: 3, effect: "crit_wet", desc: "对湿润目标造成高额穿透暴击！" }
      ],
      evos: [
        { id: "river_dragon", name: "溯江蛟狸", reqLv: 4, reqElem: "water", reqAff: 45, hpMult: 1.48, atkMult: 1.42, skill: { id: "dragon_tide", name: "怒涛化蛟", elem: "water", mult: 2.15, effect: "wet", desc: "巨浪滔天贯穿敌阵！" }, flavor: "墨毛生出银白蛟鳞，月牙双尾修长如翼，左耳那处缺角依旧清晰。" },
        { id: "thunder_xi", name: "惊雷汐兽", reqLv: 4, reqElem: "thunder", reqAff: 40, hpMult: 1.38, atkMult: 1.56, skill: { id: "water_bolt", name: "水雷奔涌", elem: "thunder", mult: 2.25, effect: "shock", desc: "水雷连爆，对湿润目标触发双倍感电！" }, flavor: "肩上三道银纹化作跳动电弧，左耳缺口缠着一缕细白电光。" }
      ]
    },
    rock_turtle: {
      id: "rock_turtle", name: "岩土龟", mark: "背甲一道斜裂纹", elem: "earth", art: "rock_turtle", evoArt: "rock_turtle",
      baseHp: 118, baseAtk: 14, speed: 0.78, fav: ["rock_core", "herb_dew"],
      skills: [
        { id: "earth_ram", name: "厚土顶撞", elem: "earth", mult: 1.15, effect: "shield", desc: "重撞并为全队叠起岩甲护盾。" },
        { id: "quake_stomp", name: "震岳压阵", elem: "earth", mult: 1.55, unlockLv: 3, effect: "stun", desc: "震晕敌方打断其蓄力！" }
      ],
      evos: [
        { id: "mountain_turtle", name: "镇岳玄龟", reqLv: 4, reqElem: "earth", reqAff: 45, hpMult: 1.65, atkMult: 1.38, skill: { id: "mount_crush", name: "山岳镇压", elem: "earth", mult: 2.0, effect: "shield", desc: "玄甲压阵，重伤并赐全队巨厚护盾！" }, flavor: "龟甲厚重如古碑，斜裂纹泛起玄金古光。" }
      ]
    },
    thunder_deer: {
      id: "thunder_deer", name: "断角雷鹿", mark: "左角断了半截", elem: "thunder", art: "thunder_deer", evoArt: "thunder_deer",
      baseHp: 82, baseAtk: 21, speed: 1.24, fav: ["thunder_sand", "dry_grass"],
      skills: [
        { id: "spark_hoof", name: "踏雷闪蹄", elem: "thunder", mult: 1.35, effect: "shock", desc: "极速雷踢，命中湿润目标触发感电连爆！" },
        { id: "antler_bolt", name: "断角天雷", elem: "thunder", mult: 1.8, unlockLv: 3, effect: "thunder_field", desc: "断角凝雷劈落，令全场蓄雷！" }
      ],
      evos: [
        { id: "sky_deer", name: "踏霄雷君", reqLv: 4, reqElem: "thunder", reqAff: 45, hpMult: 1.42, atkMult: 1.6, skill: { id: "nine_thunder", name: "九霄神雷", elem: "thunder", mult: 2.35, effect: "shock", desc: "漫天银雷倾泻，感电毁天灭地！" }, flavor: "四蹄踏电凌空，断角处凝出一根璀璨银雷虚角。" }
      ]
    },
    pine_squirrel: {
      id: "pine_squirrel", name: "松叶灵鼠", mark: "尾尖一撮雪毛", elem: "wood", art: "pine_squirrel", evoArt: "pine_squirrel",
      baseHp: 72, baseAtk: 18, speed: 1.32, fav: ["herb_dew", "thunder_sand"],
      skills: [
        { id: "pine_dart", name: "松针连袭", elem: "wood", mult: 1.3, effect: "steal", desc: "迅捷连射并顺手震落灵石！" },
        { id: "wood_heal", name: "青松回春", elem: "wood", mult: 1.45, unlockLv: 3, effect: "heal", desc: "伤敌同时为己方回复气血！" }
      ],
      evos: [
        { id: "demon_pine", name: "天都魔松鼠", reqLv: 4, reqElem: "wood", reqAff: 40, hpMult: 1.4, atkMult: 1.55, skill: { id: "thousand_pine", name: "魔松千针", elem: "wood", mult: 2.2, effect: "heal", desc: "古松剑意万针齐发并大回气血！" }, flavor: "毛色碧青如铁松针，雪白尾尖甩出凌厉剑风。" }
      ]
    },
    river_yuan: {
      id: "river_yuan", name: "犁江幼鼋", mark: "甲缘一点白斑", elem: "water", art: "rock_turtle", evoArt: "rock_turtle",
      baseHp: 108, baseAtk: 17, speed: 0.88, fav: ["cold_algae", "fish"],
      skills: [
        { id: "river_plow", name: "犁水沉压", elem: "water", mult: 1.35, effect: "wet", desc: "沉重水压冲刷全场转为湿润。" },
        { id: "grand_flood", name: "开江奔流", elem: "water", mult: 1.75, unlockLv: 3, effect: "shield", desc: "巨浪压敌兼护己方。" }
      ],
      evos: [
        { id: "ancient_yuan", name: "开江古鼋", reqLv: 4, reqElem: "water", reqAff: 45, hpMult: 1.58, atkMult: 1.48, skill: { id: "old_river_wrath", name: "沧江改道", elem: "water", mult: 2.25, effect: "wet", desc: "百丈洪波碾压一切敌手！" }, flavor: "巨甲铭刻古老水纹，甲缘那点白斑如月。" }
      ]
    },
    salt_camel: {
      id: "salt_camel", name: "盐漠幼驼", mark: "鼻梁一道白纹", elem: "earth", art: "salt_camel", evoArt: "salt_camel",
      baseHp: 102, baseAtk: 16, speed: 0.92, fav: ["water_skin", "dry_grass"],
      skills: [
        { id: "sand_stomp", name: "踏沙重蹄", elem: "earth", mult: 1.3, effect: "shield", desc: "稳健重踏并扬沙护主。" },
        { id: "spring_gush", name: "地泉涌沙", elem: "water", mult: 1.5, unlockLv: 3, effect: "heal", desc: "引地下甘泉回血并润湿敌方！" }
      ],
      evos: [
        { id: "spring_camel", name: "寻泉灵驼", reqLv: 4, reqElem: "water", reqAff: 40, hpMult: 1.5, atkMult: 1.42, skill: { id: "oasis_surge", name: "绿洲甘霖", elem: "water", mult: 2.0, effect: "heal", desc: "甘泉涤荡，大回全队气血！" }, flavor: "白纹鼻梁泛玉光，踏过旱漠自涌清泉。" }
      ]
    },
    fire_hound: {
      id: "fire_hound", name: "赤尾火牙狗", mark: "右爪焦黑火痕", elem: "thunder", art: "fire_hound", evoArt: "fire_hound",
      baseHp: 84, baseAtk: 22, speed: 1.2, fav: ["fish", "thunder_sand"],
      skills: [
        { id: "fire_fang", name: "赤焰火牙", elem: "thunder", mult: 1.42, effect: "shock", desc: "凶猛火牙撕咬，暴击率极高！" },
        { id: "flame_burst", name: "爆焰狂扑", elem: "thunder", mult: 1.85, unlockLv: 3, effect: "stun", desc: "烈焰扑咬震断敌方施法！" }
      ],
      evos: [
        { id: "hell_hound", name: "炎狱赤獒", reqLv: 4, reqElem: "thunder", reqAff: 45, hpMult: 1.45, atkMult: 1.62, skill: { id: "inferno_bite", name: "焚天雷火咬", elem: "thunder", mult: 2.4, effect: "shock", desc: "炽烈雷火吞噬强敌！" }, flavor: "烈焰披鬃如狮獒，右爪焦痕闪耀金红火光。" }
      ]
    },
    mist_fox: {
      id: "mist_fox", name: "月印异变狐", mark: "眉心淡银半月印", elem: "water", art: "mist_fox", evoArt: "mist_fox",
      baseHp: 80, baseAtk: 21, speed: 1.35, fav: ["cold_algae", "herb_dew"],
      skills: [
        { id: "moon_claw", name: "月弧寒爪", elem: "water", mult: 1.4, effect: "wet", desc: "幽月快袭并湿润敌方。" },
        { id: "soul_drain", name: "冷月噬魂", elem: "water", mult: 1.8, unlockLv: 3, effect: "heal", desc: "高额寒月冲击并吸血回己！" }
      ],
      evos: [
        { id: "moon_fox", name: "霜月九尾狐", reqLv: 4, reqElem: "water", reqAff: 45, hpMult: 1.45, atkMult: 1.62, skill: { id: "frost_moon", name: "冷月倾世", elem: "water", mult: 2.4, effect: "heal", desc: "霜月领域重创强敌并大回己血！" }, flavor: "雪毛映月生辉，眉心银月印宛若天成。" }
      ]
    },
    gold_snake: {
      id: "gold_snake", name: "如意小金蛇", mark: "七寸一道细金环", elem: "earth", art: "gold_snake", evoArt: "gold_snake",
      baseHp: 90, baseAtk: 20, speed: 1.18, fav: ["rock_core", "herb_dew"],
      skills: [
        { id: "gold_coil", name: "金鳞缠击", elem: "earth", mult: 1.35, effect: "shield", desc: "金鳞缠咬并反哺修士护盾。" },
        { id: "wing_slash", name: "金翅掠空", elem: "thunder", mult: 1.85, unlockLv: 3, effect: "shock", desc: "显化虚幻金翅雷斩！" }
      ],
      evos: [
        { id: "gold_wyrm", name: "金翅灵蛟", reqLv: 4, reqElem: "earth", reqAff: 45, hpMult: 1.55, atkMult: 1.55, skill: { id: "golden_sky", name: "金翅破苍穹", elem: "thunder", mult: 2.35, effect: "shield", desc: "金翅蔽空，攻防兼备！" }, flavor: "双翼金光熠熠，七寸金环如玉带灵纹。" }
      ]
    },
    // ==================== 6 种全新山海异兽（扩充至 15 兽图鉴！） ====================
    ink_crane: {
      id: "ink_crane", name: "墨羽玄鹤", mark: "右翼三根雪白长羽", elem: "wood", art: "ink_crane", evoArt: "ink_crane",
      baseHp: 86, baseAtk: 21, speed: 1.38, fav: ["herb_dew", "cold_algae"],
      skills: [
        { id: "crane_gale", name: "玄羽风刃", elem: "wood", mult: 1.38, effect: "heal", desc: "极速墨羽连斩并为队友拂风回血。" },
        { id: "cloud_soar", name: "九皋凌云", elem: "water", mult: 1.82, unlockLv: 3, effect: "wet", desc: "引九天云气润湿全场并高额打击！" }
      ],
      evos: [
        { id: "immortal_crane", name: "九霄玄仙鹤", reqLv: 4, reqElem: "wood", reqAff: 45, hpMult: 1.46, atkMult: 1.56, skill: { id: "celestial_feather", name: "青冥仙羽落", elem: "wood", mult: 2.32, effect: "heal", desc: "漫天墨雪仙羽重创强敌并大回己血！" }, flavor: "墨羽流转仙雾，右翼三根雪羽长如利剑。" }
      ]
    },
    frost_carp: {
      id: "frost_carp", name: "寒潭锦鲤", mark: "额顶一点朱砂墨斑", elem: "water", art: "frost_carp", evoArt: "frost_carp",
      baseHp: 96, baseAtk: 17, speed: 1.12, fav: ["cold_algae", "fish"],
      skills: [
        { id: "carp_leap", name: "跃渊潮涌", elem: "water", mult: 1.32, effect: "wet", desc: "跃浪溅水润场并凝聚水灵护盾。" },
        { id: "dragon_gate", name: "龙门化浪", elem: "water", mult: 1.78, unlockLv: 3, effect: "shield", desc: "龙门古势冲击兼护全队！" }
      ],
      evos: [
        { id: "frost_dragon", name: "跃门寒玉龙", reqLv: 4, reqElem: "water", reqAff: 45, hpMult: 1.58, atkMult: 1.52, skill: { id: "jade_dragon_roar", name: "寒渊真龙吟", elem: "water", mult: 2.38, effect: "stun", desc: "真龙咆哮震断蓄力并掀起滔天寒潮！" }, flavor: "一跃龙门化玉鳞寒龙，额顶朱砂墨斑宛若龙印。" }
      ]
    },
    thunder_ape: {
      id: "thunder_ape", name: "雷纹石猿", mark: "左臂缠绕暗银雷疤", elem: "thunder", art: "thunder_ape", evoArt: "thunder_ape",
      baseHp: 112, baseAtk: 23, speed: 1.06, fav: ["thunder_sand", "rock_core"],
      skills: [
        { id: "ape_smash", name: "奔雷碎岩拳", elem: "thunder", mult: 1.45, breakArmor: 1, effect: "shock", desc: "霸道雷拳直碎敌方玄甲 +1 并引爆感电！" },
        { id: "thunder_roar", name: "裂山狂雷吼", elem: "earth", mult: 1.88, unlockLv: 3, breakArmor: 1, effect: "stun", desc: "狂雷震晕敌方并重创护甲！" }
      ],
      evos: [
        { id: "vajra_ape", name: "紫电通臂猿王", reqLv: 4, reqElem: "thunder", reqAff: 45, hpMult: 1.54, atkMult: 1.62, skill: { id: "heaven_breaker_fist", name: "通臂碎天拳", elem: "thunder", mult: 2.48, breakArmor: 2, effect: "shock", desc: "一拳震碎双格玄甲，感电毁天灭地！" }, flavor: "通臂生紫电石甲，左臂雷疤化作霸道雷链。" }
      ]
    },
    jade_mantis: {
      id: "jade_mantis", name: "翠玉刀螂", mark: "右镰一处冰裂古纹", elem: "wood", art: "jade_mantis", evoArt: "jade_mantis",
      baseHp: 76, baseAtk: 24, speed: 1.45, fav: ["herb_dew", "dry_grass"],
      skills: [
        { id: "jade_slash", name: "玉镰疾斩", elem: "wood", mult: 1.44, effect: "steal", desc: "天下极速连斩，顺势斩落灵石！" },
        { id: "mirror_cut", name: "冰裂破势斩", elem: "wood", mult: 1.9, unlockLv: 3, breakArmor: 1, effect: "stun", desc: "精准切入破绽震晕并碎甲！" }
      ],
      evos: [
        { id: "sword_mantis", name: "青冥斩虚螂", reqLv: 4, reqElem: "wood", reqAff: 45, hpMult: 1.4, atkMult: 1.68, skill: { id: "void_twin_blade", name: "斩虚双镰破", elem: "wood", mult: 2.45, breakArmor: 1, effect: "stun", desc: "青玉双镰斩断虚空，暴击无双！" }, flavor: "双镰晶莹如古玉剑，右镰冰裂纹寒芒刺骨。" }
      ]
    },
    ember_crow: {
      id: "ember_crow", name: "三足赤乌", mark: "尾羽燃着一缕淡银火", elem: "thunder", art: "ember_crow", evoArt: "ember_crow",
      baseHp: 88, baseAtk: 24, speed: 1.28, fav: ["thunder_sand", "spirit_pill"],
      skills: [
        { id: "solar_flare", name: "赤乌阳火羽", elem: "thunder", mult: 1.46, effect: "thunder_field", desc: "撒落阳火雷羽令全场蓄雷！" },
        { id: "sun_dive", name: "焚空俯冲", elem: "thunder", mult: 1.92, unlockLv: 3, effect: "shock", desc: "炽烈阳雷俯冲引爆感电！" }
      ],
      evos: [
        { id: "golden_crow", name: "大日金乌圣影", reqLv: 4, reqElem: "thunder", reqAff: 45, hpMult: 1.48, atkMult: 1.66, skill: { id: "ten_suns_fall", name: "大日焚天坠", elem: "thunder", mult: 2.52, effect: "shock", desc: "大日虚影坠落战场，焚尽万敌！" }, flavor: "三足踏金焰，尾羽那缕淡银圣火耀如大日。" }
      ]
    },
    abyss_dragon: {
      id: "abyss_dragon", name: "青冥幼蛟", mark: "颈侧逆生一片银鳞", elem: "water", art: "abyss_dragon", evoArt: "abyss_dragon",
      baseHp: 118, baseAtk: 25, speed: 1.24, fav: ["cold_algae", "thunder_sand"],
      skills: [
        { id: "wyrm_breath", name: "沧溟龙息", elem: "water", mult: 1.5, breakArmor: 1, effect: "wet", desc: "太古龙息横扫并润湿全场、裂甲 +1！" },
        { id: "sky_coil", name: "青冥雷龙舞", elem: "thunder", mult: 1.95, unlockLv: 3, effect: "shock", desc: "水雷双绝龙舞，直爆感电巨伤！" }
      ],
      evos: [
        { id: "qingming_dragon", name: "青冥太古真龙", reqLv: 4, reqElem: "water", reqAff: 45, hpMult: 1.62, atkMult: 1.65, skill: { id: "primordial_dragon_wrath", name: "太古青冥龙怒", elem: "thunder", mult: 2.6, breakArmor: 2, effect: "shock", desc: "青冥真龙降世，碎甲感电双绝！" }, flavor: "角生古云、鳞泛墨金，颈侧逆生银鳞威严无比。" }
      ]
    }
  };

  // 15 大地理节点分布于五重大域（3600 × 2400 超巨型水墨九州大陆！）
  const LANDMARKS = [
    // 第一域 · 白榆渡洲 (SW, 炼气初期 Lv.1~4)
    { id: "baiyu", domain: "baiyu_domain", name: "白榆渡", kind: "town", x: 740, y: 1800, radius: 64, npc: "阿棠 & 陶娘", desc: "【第一域主城】水乡大渡口，灵兽坊、船棚与集市所在。卖便宜鲜鱼与清水，高价收雷砂、粗盐。", specialties: ["fish", "dry_grass", "water_skin"], highDemand: ["thunder_sand", "salt_brick"], shopGears: ["water_bead", "stone_plate"] },
    { id: "old_river", domain: "baiyu_domain", name: "老河麦田", kind: "wild", x: 400, y: 2080, radius: 48, desc: "白榆渡洲入门历练地（Lv.1~3），汐纹狸、犁江幼鼋与翠玉刀螂常在此出没。", spawnSpecies: ["xi_otter", "river_yuan", "jade_mantis"], spawnMats: ["fish", "dry_grass"] },
    { id: "sunken_ruin", domain: "baiyu_domain", name: "沉舟古渡", kind: "wild", x: 1220, y: 2040, radius: 48, desc: "半沉江底的古船残骸（Lv.2~4），栖息寒潭锦鲤与幼鼋，偶拾裂纹兽卵。", spawnSpecies: ["frost_carp", "river_yuan", "jade_mantis"], spawnMats: ["cold_algae", "fish", "water_skin"] },
    { id: "willow_shoal", domain: "baiyu_domain", name: "青柳浅滩", kind: "wild", x: 1080, y: 1520, radius: 46, desc: "紧邻界障的浅滩湿原（Lv.3~4），适合冲击三阶与炼气圆满前最后历练！", spawnSpecies: ["xi_otter", "rock_turtle", "frost_carp"], spawnMats: ["fish", "dry_grass", "rock_core"] },

    // 第二域 · 西盐荒域 (NW, 炼气圆满解封 Lv.5~8)
    { id: "xiyan", domain: "xiyan_domain", name: "西盐大集", kind: "town", x: 760, y: 580, radius: 64, npc: "老鬼 & 秦风", desc: "【第二域主城】西盐道商队大集、万宝拍卖会与黑市所在！旱季清水价格翻倍。", specialties: ["salt_brick", "mystery_egg", "capture_seal"], highDemand: ["water_skin", "cold_algae", "herb_dew"], shopGears: ["stone_plate", "thunder_ring"] },
    { id: "dry_well", domain: "xiyan_domain", name: "枯井绿洲", kind: "wild", x: 360, y: 880, radius: 48, desc: "盐壳荒原废井（Lv.5~7），盐漠幼驼、火牙狗与三足赤乌盘踞其间。", spawnSpecies: ["salt_camel", "fire_hound", "ember_crow"], spawnMats: ["salt_brick", "rock_core"] },
    { id: "red_canyon", domain: "xiyan_domain", name: "红砂裂谷", kind: "wild", x: 1180, y: 400, radius: 48, desc: "西盐荒域深处险谷（Lv.7~8），炽热红岩间栖息三足赤乌与如意小金蛇！", spawnSpecies: ["ember_crow", "gold_snake", "fire_hound"], spawnMats: ["rock_core", "thunder_sand"] },

    // 第三域 · 北泽雾域 (SE, 筑基大道解封 Lv.9~12)
    { id: "beize", domain: "beize_domain", name: "北泽水乡", kind: "town", x: 2780, y: 1800, radius: 64, npc: "守巢墨婆婆", desc: "【第三域主城】烟芦大泽聚落，盛产寒玉藻、百草灵露、大还灵兽丹与古松佩。", specialties: ["cold_algae", "herb_dew", "grand_pill"], highDemand: ["salt_brick", "thunder_sand"], shopGears: ["pine_pouch", "water_bead"] },
    { id: "cold_shoal", domain: "beize_domain", name: "寒玉深潭", kind: "wild", x: 2240, y: 2040, radius: 48, desc: "北泽冷雾深潭（Lv.9~11），寒玉藻遍布，栖息寒潭锦鲤与月印异变狐。", spawnSpecies: ["frost_carp", "mist_fox", "river_yuan"], spawnMats: ["cold_algae", "herb_dew"] },
    { id: "pine_isle", domain: "beize_domain", name: "千年古松岛", kind: "wild", x: 3200, y: 1580, radius: 48, desc: "雷劈古松雾岛（Lv.10~12），松叶灵鼠、墨羽玄鹤与月印狐在此修行。", spawnSpecies: ["pine_squirrel", "ink_crane", "mist_fox"], spawnMats: ["herb_dew", "cold_algae"] },
    { id: "lotus_marsh", domain: "beize_domain", name: "幽莲古沼", kind: "wild", x: 2560, y: 1460, radius: 46, desc: "大泽深处幽莲沼（Lv.11~12），盛产灵露与灵丹材料，常现高阶木水异兽。", spawnSpecies: ["ink_crane", "jade_mantis", "mist_fox"], spawnMats: ["herb_dew", "cold_algae"] },

    // 第四域 · 栖雷仙域 (NE, 金丹真君解封 Lv.13~17)
    { id: "qilei", domain: "qilei_domain", name: "栖雷山门", kind: "town", x: 2760, y: 580, radius: 64, npc: "执事沈默", desc: "【第四域主城】栖雷仙宗山门大集！盛产雷砂、岩心石、大还灵兽丹与聚雷环。", specialties: ["thunder_sand", "rock_core", "grand_pill"], highDemand: ["water_skin", "fish", "herb_dew"], shopGears: ["thunder_ring", "moon_bell"] },
    { id: "thunder_valley", domain: "qilei_domain", name: "落雷深谷", kind: "wild", x: 3220, y: 860, radius: 50, desc: "九天雷云险谷（Lv.13~15），高阶断角雷鹿与雷纹石猿横行！", spawnSpecies: ["thunder_deer", "thunder_ape", "ember_crow"], spawnMats: ["thunder_sand", "rock_core"] },
    { id: "jade_peak", domain: "qilei_domain", name: "断云剑崖", kind: "wild", x: 2260, y: 380, radius: 50, desc: "剑气凌霄绝壁（Lv.15~17），九阶前终极试锋地，墨羽玄鹤与雷纹石猿守护雷矿。", spawnSpecies: ["ink_crane", "thunder_ape", "thunder_deer"], spawnMats: ["thunder_sand", "rock_core", "herb_dew"] },

    // 第五域 · 青冥圣域 (中央禁地, 元婴老祖解封 Lv.18~24)
    { id: "qingming", domain: "qingming_domain", name: "青冥古秘境", kind: "secret", x: 1800, y: 1200, radius: 66, npc: "上古祖碑", desc: "【第五域圣境核心】太古御兽祖地！十层镇妖古塔、太虚肉鸽灵隙、天品洗髓丹与九霄登圣祖坛尽在此处！", spawnSpecies: ["abyss_dragon", "mist_fox", "gold_snake"], spawnMats: ["herb_dew", "thunder_sand", "cold_algae"], shopGears: ["moon_bell"] },
    { id: "dragon_abyss", domain: "qingming_domain", name: "太古龙渊", kind: "wild", x: 1620, y: 1080, radius: 46, desc: "青冥圣域深渊（Lv.18~23），传说【青冥幼蛟】与高阶太古异兽的终极栖息地！", spawnSpecies: ["abyss_dragon", "ember_crow", "thunder_ape"], spawnMats: ["cold_algae", "thunder_sand", "herb_dew"] }
  ];

  // 所有出身皆从【第一域·白榆渡洲】启程，按鬼谷八荒式破境逐步开疆五域！
  const ORIGINS = [
    { id: "dockhand", name: "白榆渡短工", sub: "携缺耳汐纹狸 · 启程白榆渡洲", start: "baiyu", stones: 55, realm: 1, beast: "xi_otter", items: { fish: 3, dry_grass: 2, water_skin: 2, cold_algae: 1, thunder_sand: 1, capture_seal: 2 }, desc: "在灵兽坊练出好水感，携左耳缺角的汐纹狸自白榆渡洲起航，破境开疆五域！" },
    { id: "clan", name: "御兽世家遗孤", sub: "怀裂纹兽卵 + 灵材 · 启程白榆渡洲", start: "baiyu", stones: 68, realm: 1, beast: "rock_turtle", items: { mystery_egg: 1, rock_core: 2, herb_dew: 2, spirit_pill: 1, capture_seal: 2 }, desc: "带耐打的岩土龟、裂纹兽卵与多系进化灵材起步，稳扎稳打冲破五域登圣！" },
    { id: "hunter", name: "栖雷猎兽散修", sub: "携断角雷鹿 · 启程白榆渡洲", start: "baiyu", stones: 58, realm: 1, beast: "thunder_deer", items: { thunder_sand: 3, fish: 2, dry_grass: 2, thunder_talisman: 1, capture_seal: 3 }, desc: "携疾速强攻的断角雷鹿南下白榆渡洲历练，立志破境金丹重返栖雷仙域！" },
    { id: "merchant", name: "西道游商镖师", sub: "携如意小金蛇 · 启程白榆渡洲", start: "baiyu", stones: 95, realm: 1, beast: "gold_snake", items: { salt_brick: 3, water_skin: 2, fish: 2, rock_core: 1, herb_dew: 1, capture_seal: 2 }, desc: "本钱厚实，携稀有的如意小金蛇从渡口起家，破境打通五域商路！" }
  ];

  const BOUNTIES = [
    { id: "bq1", town: "baiyu", title: "清剿老河凶鳄", desc: "击败在白榆渡与老河麦田游荡的妖兽/敌修 1 次", type: "kill", need: 1, rewardStones: 55, rewardQi: 35, rewardItem: "spirit_pill" },
    { id: "bq2", town: "baiyu", title: "收购 3 份雷砂", desc: "白榆渡船行高价收 3 份「雷砂」", type: "item", itemId: "thunder_sand", need: 3, rewardStones: 72, rewardQi: 25 },
    { id: "bq3", town: "baiyu", title: "收服 1 只新灵兽", desc: "御兽入门考验：在野外战斗中残血捕获任意野生灵兽入队", type: "capture", need: 1, rewardStones: 68, rewardQi: 45, rewardItem: "thunder_talisman" },
    { id: "bq4", town: "xiyan", title: "西道急送 3 份清水囊", desc: "盐队断水告急，交付 3 份「清水囊」领厚赏", type: "item", itemId: "water_skin", need: 3, rewardStones: 64, rewardQi: 25, rewardItem: "capture_seal" },
    { id: "bq5", town: "beize", title: "运送 3 份粗盐砖入泽", desc: "北泽深雾缺盐，交付 3 份「粗盐砖」换珍稀灵露", type: "item", itemId: "salt_brick", need: 3, rewardStones: 68, rewardQi: 30, rewardItem: "herb_dew" },
    { id: "bq6", town: "qingming", title: "破阵青冥镇坛古傀儡", desc: "击败青冥古秘境强敌，夺取【天品洗髓丹】与【霜月灵铃】", type: "boss", need: 1, rewardStones: 160, rewardQi: 90, rewardItem: "heaven_pill", rewardGear: "moon_bell" },
    { id: "bq7", town: "qingming", title: "万兽登圣 · 培育圣阶灵兽", desc: "将任意 1 只灵兽从一阶一路进化突破至【圣阶】！", type: "saint", need: 1, rewardStones: 300, rewardQi: 180, rewardItem: "heaven_pill" },
    { id: "bq8", town: "baiyu", title: "结交莫逆道友", desc: "与大地图任意 1 位游历江湖同行结为【莫逆道友】(好感≥60)", type: "friend", need: 1, rewardStones: 120, rewardQi: 60, rewardItem: "spirit_pill" },
    { id: "bq9", town: "beize", title: "御兽空间人尽其才", desc: "派遣至少 2 只未出战灵兽驻守御兽空间灵位打工", type: "workers", need: 2, rewardStones: 95, rewardQi: 45, rewardItem: "herb_dew" },
    { id: "bq10", town: "xiyan", title: "九州万兽博物志", desc: "在 15 兽图鉴中收录至少 6 种不同灵兽", type: "dex", need: 6, rewardStones: 180, rewardQi: 80, rewardItem: "mystery_egg" },
    { id: "bq11", town: "qingming", title: "古塔半山试锋", desc: "闯过青冥古秘境「十层镇妖古塔」第 5 层", type: "tower5", need: 5, rewardStones: 260, rewardQi: 130, rewardItem: "heaven_pill", rewardGear: "moon_bell" }
  ];

  // ==================== 5 种出战阵法羁绊 ====================
  const FORMATIONS = [
    { id: "water_thunder", name: "⚡ 水雷双绝阵", desc: "出战阵含水+雷属性（或水雷双脉灵兽）：感电暴击升至 1.65×，全队蓄力 +8%！" },
    { id: "earth_wood", name: "🛡 岩木长生阵", desc: "出战阵含土+木属性（或土/木血脉）：开战赐全队 +48 护盾，每 4 秒自动回春！" },
    { id: "tri_squad", name: "🔥 三才御兽大阵", desc: "同时出战 3 只灵兽：全队攻击 +12%，人兽合体怒气积攒 +12%！" },
    { id: "same_elem", name: "✦ 同脉共鸣阵", desc: "2 只及以上出战灵兽主属相同：全队攻击额外 +10%！" },
    { id: "saint_aura", name: "👑 圣威镇世阵", desc: "阵中坐镇【圣阶】灵兽：全队攻 +15%、血 +18%，敌方读条速度 -18%！" }
  ];

  // ==================== 四大城镇阶梯演武擂台（精准对标五域战力梯度！） ====================
  const ARENAS = {
    baiyu: {
      id: "baiyu", town: "baiyu", name: "渡口灵兽擂台", tierHint: "第一域 · 推荐二~三阶",
      enemyName: "白榆渡守擂教头", enemyElem: "water", level: 4, hp: 480, atk: 44, partnerName: "踏浪铁壳龟", partnerHp: 320, partnerAtk: 34,
      rewardStones: 85, rewardQi: 55, rewardExp: 145, dropItem: "spirit_pill", firstGear: "water_bead",
      desc: "白榆渡灵兽坊水乡擂台，首通赠【避水灵珠】，练手冲破炼气圆满！"
    },
    xiyan: {
      id: "xiyan", town: "xiyan", name: "盐道镖局演武", tierHint: "第二域 · 推荐四~五阶",
      enemyName: "西道铁沙总镖头", enemyElem: "earth", level: 8, hp: 1240, atk: 98, partnerName: "荒沙赤焰犬", partnerHp: 820, partnerAtk: 74,
      rewardStones: 165, rewardQi: 115, rewardExp: 290, dropItem: "rock_core", firstItem: "mystery_egg",
      desc: "西盐荒域镖局大擂，首通赠【裂纹兽卵】，冲筑基与五阶的绝佳试炼！"
    },
    beize: {
      id: "beize", town: "beize", name: "泽畔古巢试炼", tierHint: "第三域 · 推荐六~七阶",
      enemyName: "北泽护巢墨长老", enemyElem: "wood", level: 12, hp: 3350, atk: 215, partnerName: "冷月九尾影狐", partnerHp: 2250, partnerAtk: 165,
      rewardStones: 290, rewardQi: 220, rewardExp: 520, dropItem: "grand_pill", firstGear: "pine_pouch",
      desc: "北泽雾域古巢大阵，首通赠【聚灵古松佩】，掉落【大还灵兽丹】冲金丹与七阶！"
    },
    qilei: {
      id: "qilei", town: "qilei", name: "栖雷外门剑阵", tierHint: "第四域 · 推荐八~九阶",
      enemyName: "栖雷宗执剑师兄", enemyElem: "thunder", level: 17, hp: 7200, atk: 390, partnerName: "九霄踏电灵鹿", partnerHp: 4800, partnerAtk: 305,
      rewardStones: 480, rewardQi: 390, rewardExp: 860, dropItem: "grand_pill", firstItem: "heaven_pill",
      desc: "栖雷仙域顶级剑阵！首通直赠【天品洗髓丹】，助你冲破元婴与九阶极境！"
    }
  };

  // ==================== 四季天象妖王（分布在对应大域！） ====================
  const ELITE_KINGS = {
    spring: { domain: "baiyu_domain", name: "春汛·潮汐古鼋王", speciesId: "river_yuan", elem: "water", level: 4, x: 1140, y: 1860, dropItem: "cold_algae" },
    drought: { domain: "xiyan_domain", name: "旱秋·赤砂炎獒王", speciesId: "fire_hound", elem: "earth", level: 8, x: 580, y: 740, dropItem: "rock_core" },
    winter: { domain: "beize_domain", name: "寒冬·霜月玄狐王", speciesId: "mist_fox", elem: "water", level: 12, x: 2940, y: 1680, dropItem: "herb_dew" },
    thunder: { domain: "qilei_domain", name: "雷季·紫电雷鹿王", speciesId: "thunder_deer", elem: "thunder", level: 16, x: 3020, y: 740, dropItem: "thunder_sand" }
  };

  // ==================== 8 种大地图随机江湖奇遇 ====================
  const OMENS = [
    {
      id: "injured_beast", title: "竹林负伤异兽",
      desc: "你在水雾林间偶遇一只腿伤瑟缩的稀有幼兽，它睁着清亮的眼望着你的行囊。",
      choices: [
        { label: "喂「鲜鱼肉」×1 疗伤结契收服", needItem: "fish", needQty: 1, effect: "adopt_beast" },
        { label: "渡一缕真气助它疗伤离去（+45真元、全队亲密+12）", effect: "qi_bond" }
      ]
    },
    {
      id: "lightning_stele", title: "雷劈焦木古碑",
      desc: "一株枯松下立着半截焦黑古碑，碑纹间噼啪游走着细碎银电。",
      choices: [
        { label: "令出战灵兽引雷淬体（出战全队 +115经验、雷亲和+15，扣12%气血）", effect: "thunder_temper" },
        { label: "拓印碑文收拢雷砂（+38真元、雷砂×2）", effect: "stele_rub" }
      ]
    },
    {
      id: "spirit_spring", title: "地脉涌泉古眼",
      desc: "荒石缝间忽然渗出乳白清冽的灵泉，水汽浓郁得几乎凝成露珠。",
      choices: [
        { label: "带全队畅饮洗髓（全队回满气血、出战兽 +120经验）", effect: "spring_wash" },
        { label: "装满瓶罐带走（百草灵露×2、清水囊×2）", effect: "spring_bottle" }
      ]
    },
    {
      id: "lost_merchant", title: "遇劫孤行商旅",
      desc: "一架断轴货车被两名劫修堵在路口，车夫冲你大喊愿以重金相谢！",
      choices: [
        { label: "拔剑相助击退劫匪（直入战斗，胜获 95灵石 + 裂纹兽卵×1！）", effect: "ambush_reward" },
        { label: "赠 1 份清水囊换取行商私藏（寒玉藻×2、岩心石×1）", needItem: "water_skin", needQty: 1, effect: "merchant_trade" }
      ]
    },
    {
      id: "ancient_altar", title: "荒野残破祈灵坛",
      desc: "半埋土中的古石坛微微发光，坛心凹槽正好能嵌入一捧灵石。",
      choices: [
        { label: "投入 35 灵石祈灵（必得聚灵兽丸×1 + 随机稀材或灵饰！）", needStones: 35, effect: "altar_pray" },
        { label: "盘坐坛前静观古纹（+58真元）", effect: "altar_meditate" }
      ]
    },
    {
      id: "wandering_elder", title: "蓑衣御兽老翁",
      desc: "一名肩蹲雪尾灵鼠的老翁正笑眯眯打量你身旁的灵兽：「小友这只灵宠脉象倒有意思。」",
      choices: [
        { label: "请老翁点拨驯兽心法（出战兽 +145经验、亲密+15、灵石+35）", effect: "elder_teach" },
        { label: "向老翁讨一枚灵丹（聚灵兽丸×1、灵契收兽符×2）", effect: "elder_gift" }
      ]
    },
    {
      id: "glowing_egg", title: "云崖异光灵巢",
      desc: "崖缝灵雾里躺着一枚温热的灵气光茧，似乎正与你的御兽空间遥相呼应。",
      choices: [
        { label: "收入囊中带走（获「裂纹兽卵」×1）", effect: "take_egg" },
        { label: "引巢中暖气灌注空间（温槽孵蛋+60%进度 & 灵田催熟+50%！）", effect: "boost_sanctuary" }
      ]
    },
    {
      id: "mystery_broker", title: "斗笠奇材换物客",
      desc: "树荫下站着一名蒙面黑市客，摊开黑布露出几味罕见的进阶灵材。",
      choices: [
        { label: "以 45 灵石抢购「天品洗髓丹」×1（冲圣阶至宝！）", needStones: 45, effect: "buy_heaven_pill" },
        { label: "免费交换江湖传闻（随机珍稀进化灵材×2）", effect: "broker_mats" }
      ]
    }
  ];

  // ==================== 6 种灵兽先天灵体资质 ====================
  const TALENTS = {
    common: { id: "common", name: "凡骨灵胎", rarity: 1, hpMult: 1, atkMult: 1, spdAdd: 0, expMult: 1, desc: "稳健平和的寻常灵胎。" },
    swift_eye: { id: "swift_eye", name: "迅捷灵瞳", rarity: 2, hpMult: 1.02, atkMult: 1.06, spdAdd: 0.14, expMult: 1, desc: "灵眸迅疾：蓄力提速 +0.14×、攻击 +6%！" },
    iron_bone: { id: "iron_bone", name: "金刚厚骨", rarity: 2, hpMult: 1.2, atkMult: 1.04, spdAdd: 0, expMult: 1, desc: "铜筋铁骨：气血上限 +20%、攻击 +4%！" },
    thunder_marrow: { id: "thunder_marrow", name: "天生雷骨", rarity: 3, hpMult: 1.06, atkMult: 1.18, spdAdd: 0.08, expMult: 1, desc: "骨含雷纹：攻击暴增 +18%、蓄力 +0.08×！" },
    prodigy: { id: "prodigy", name: "天妒奇才", rarity: 3, hpMult: 1.12, atkMult: 1.12, spdAdd: 0.08, expMult: 1.32, desc: "悟性绝佳：获经验 +32%、攻血全 +12%！" },
    primordial: { id: "primordial", name: "✦太古遗种", rarity: 4, hpMult: 1.24, atkMult: 1.24, spdAdd: 0.16, expMult: 1.25, desc: "【极品异种】返祖太古真血：全属性 +24%、蓄力 +0.16×、获经验 +25%！" }
  };

  // ==================== 修士四大秘传心法 ====================
  const STANCES = [
    { id: "beast_lord", name: "御兽灵诀", desc: "正统御兽心法：全体出战灵兽攻击 +15%，合体怒气积攒 +15%！" },
    { id: "thunder_sword", name: "引雷剑诀", desc: "栖雷剑修秘传：修士普攻化作雷剑（可触发感电＆破甲+1）且攻击 +35%！" },
    { id: "water_screen", name: "长生水幕", desc: "水乡护体道法：开战全队获 +38 护盾，修士每次出招为最伤队友回血！" },
    { id: "hunter_net", name: "万兽捕猎诀", desc: "荒野猎兽秘术：野生灵兽收服成功率永久 +18%，战利灵石与经验 +20%！" }
  ];

  // ==================== 四大城镇势力声望与特权 ====================
  const FACTIONS = {
    baiyu: {
      id: "baiyu", name: "白榆渡·灵兽坊", giftItem: "thunder_sand",
      perks: [
        { rep: 50, rank: "友善", desc: "白榆渡买货享 88 折优惠" },
        { rep: 140, rank: "敬重", desc: "解锁【⛵ 渡口驿舟瞬移】：寻路菜单一键瞬移至四城与秘境！" },
        { rep: 260, rank: "客卿", desc: "全队灵兽投喂额外享 +20% 经验加成！" }
      ]
    },
    xiyan: {
      id: "xiyan", name: "西盐大集·西道商会", giftItem: "water_skin",
      perks: [
        { rep: 50, rank: "友善", desc: "四地卖货售价永久提高 +18%" },
        { rep: 140, rank: "敬重", desc: "西盐黑市开放直购【天品洗髓丹】与全套珍稀灵饰！" },
        { rep: 260, rank: "客卿", desc: "每逢节气轮转，商会自动分红 +120 灵石！" }
      ]
    },
    beize: {
      id: "beize", name: "北泽水乡·墨巢隐脉", giftItem: "salt_brick",
      perks: [
        { rep: 50, rank: "友善", desc: "御兽空间灵田生长提速 +30%" },
        { rep: 140, rank: "敬重", desc: "灵田采收产量永久额外 +1 份！" },
        { rep: 260, rank: "客卿", desc: "温槽孵卵提速 1.5×，且野生灵兽收服率永久 +15%！" }
      ]
    },
    qilei: {
      id: "qilei", name: "栖雷山门·栖雷外宗", giftItem: "fish",
      perks: [
        { rep: 50, rank: "友善", desc: "灵兽招式升重花费永久 75 折" },
        { rep: 140, rank: "敬重", desc: "战斗破招打断与破甲伤害额外 +25%！" },
        { rep: 260, rank: "客卿", desc: "四城擂台与古塔战斗获灵兽经验永久 +30%！" }
      ]
    }
  };

  // ==================== 青冥古秘境·十层镇妖古塔（第五域元婴/圣阶终局梯度！） ====================
  const TOWER_FLOORS = [
    { floor: 1, name: "第一层·青铜守门傀", elem: "earth", level: 16, hp: 7200, atk: 290, armor: 3, stones: 240, qi: 180, exp: 520, rewardItem: "grand_pill" },
    { floor: 2, name: "第二层·玄水镇渊兽", elem: "water", level: 17, hp: 8600, atk: 330, armor: 3, stones: 290, qi: 220, exp: 640, rewardItem: "cold_algae" },
    { floor: 3, name: "第三层·紫电雷鸣将", elem: "thunder", level: 18, hp: 10200, atk: 375, armor: 3, stones: 340, qi: 260, exp: 760, rewardItem: "thunder_sand" },
    { floor: 4, name: "第四层·古木枯荣妖", elem: "wood", level: 19, hp: 12200, atk: 420, armor: 4, stones: 400, qi: 310, exp: 900, rewardItem: "herb_dew" },
    { floor: 5, name: "第五层·镇坛赤金傀王", elem: "earth", level: 20, hp: 14500, atk: 470, armor: 4, stones: 480, qi: 380, exp: 1080, rewardItem: "heaven_pill" },
    { floor: 6, name: "第六层·沧江化蛟龙影", elem: "water", level: 21, hp: 22000, atk: 580, armor: 4, stones: 560, qi: 440, exp: 1280, rewardGear: "dragon_seal" },
    { floor: 7, name: "第七层·九霄天雷圣鹿", elem: "thunder", level: 22, hp: 28500, atk: 660, armor: 5, stones: 660, qi: 520, exp: 1500, rewardItem: "heaven_pill" },
    { floor: 8, name: "第八层·太阴霜月妖尊", elem: "water", level: 23, hp: 36500, atk: 750, armor: 5, stones: 780, qi: 600, exp: 1760, rewardItem: "heaven_pill" },
    { floor: 9, name: "第九层·万兽古碑剑灵", elem: "thunder", level: 24, hp: 46500, atk: 860, armor: 5, stones: 920, qi: 700, exp: 2080, rewardItem: "heaven_pill" },
    { floor: 10, name: "第十层·太古圣龙残影", elem: "thunder", level: 26, hp: 64000, atk: 980, armor: 6, stones: 1450, qi: 1100, exp: 3000, rewardGear: "chaos_crown", rewardItem: "heaven_pill" }
  ];

  // ==================== 登圣敕封圣号 & 九州传闻模板 ====================
  const SAINT_EPITHETS = [
    "渡春镇江圣尊",
    "紫霄灭世圣君",
    "沧溟踏浪圣王",
    "太古玄灵祖兽",
    "九霄破劫圣灵",
    "万兽朝宗圣主"
  ];

  const SAINT_RUMOR_TEMPLATES = [
    { region: "白榆渡·灵兽坊", speaker: "阿棠与陶娘", text: "渡口浪涌三尺！那只「{mark}」的【{name}】竟渡过九霄天劫登临圣阶，整座白榆渡都在传颂你的御兽大名！" },
    { region: "栖雷山门·外宗", speaker: "执事沈默", text: "九霄劫云惊动山门钟鼓！执事沈默亲自记档：「{origin}」麾下【{name}】成就{path}圣尊，栖雷宗愿以重礼相待！" },
    { region: "西盐大集·商会", speaker: "黑市老鬼", text: "西盐道商队沿途奔走相告：亲眼看见金墨圣环照亮天际，【{name}】威压荒漠，商会声望骤涨！" },
    { region: "北泽水乡·墨巢", speaker: "守巢墨婆婆", text: "芦苇荡万兽齐鸣俯首！墨婆婆抚掌长叹：「没想到有生之年，真能见到携带『{mark}』的圣阶灵兽现世！」" }
  ];

  // ==================== 6 位大地图活体江湖同行 NPC（分布于五重大域！） ====================
  const ROAMING_NPCS = [
    {
      id: "npc_bai", name: "白小满", title: "白榆驭水女修", elem: "water", speciesId: "frost_carp", domain: "baiyu_domain",
      level: 3, favItem: "cold_algae", route: ["baiyu", "sunken_ruin", "willow_shoal"],
      quote: "江水涨落有信，灵兽亦有灵心。破入炼气圆满前，且先在白榆渡洲打牢根基！",
      allySkill: { id: "npc_sk_bai", name: "沧江润生诀", elem: "water", mult: 1.5, effect: "wet", desc: "润湿全场并回复己方伤势！" },
      tradeItems: ["frost_net", "cold_algae", "fish"]
    },
    {
      id: "npc_jin", name: "金算盘", title: "四城游走奇货商", elem: "earth", speciesId: "gold_snake", domain: "baiyu_domain",
      level: 4, favItem: "thunder_sand", route: ["baiyu", "old_river", "willow_shoal"],
      quote: "稀世兽卵、天品丹药，老金这儿啥都有——等你破境入了西盐荒域，拍卖会更是大开眼界！",
      allySkill: { id: "npc_sk_jin", name: "撒豆成金斩", elem: "earth", mult: 1.5, effect: "steal", desc: "灵石飞剑伤敌兼夺敌方灵石！" },
      tradeItems: ["mystery_egg", "spirit_pill", "capture_seal"]
    },
    {
      id: "npc_tie", name: "铁无锋", title: "西盐道黑衣镖首", elem: "earth", speciesId: "thunder_ape", domain: "xiyan_domain",
      level: 7, favItem: "fish", route: ["xiyan", "dry_well", "red_canyon"],
      quote: "哈哈！能破障踏入西盐荒域的修士个个是好汉！跟我比划两招再谈买卖！",
      allySkill: { id: "npc_sk_tie", name: "玄铁镇岳盾", elem: "earth", mult: 1.6, breakArmor: 1, effect: "shield", desc: "铁拳碎甲并为全队叠起巨盾！" },
      tradeItems: ["rock_core", "salt_brick", "break_elixir"]
    },
    {
      id: "npc_mo", name: "墨离", title: "北泽芦巢守夜人", elem: "wood", speciesId: "ink_crane", domain: "beize_domain",
      level: 11, favItem: "salt_brick", route: ["beize", "pine_isle", "lotus_marsh"],
      quote: "踏入筑基、初见北泽雾域方知天地广阔。雾深处常藏古木异兽，带点灵露自然亲近你。",
      allySkill: { id: "npc_sk_mo", name: "青冥甘露阵", elem: "wood", mult: 1.55, effect: "heal", desc: "鹤羽风刃伤敌并令全队回春！" },
      tradeItems: ["herb_dew", "grand_pill", "capture_seal"]
    },
    {
      id: "npc_shen", name: "沈清秋", title: "栖雷剑宗真传", elem: "thunder", speciesId: "thunder_deer", domain: "qilei_domain",
      level: 15, favItem: "water_skin", route: ["qilei", "jade_peak", "thunder_valley"],
      quote: "既成金丹真君踏入栖雷仙域，便有资格与我试剑！剑意与雷兽相合，一剑破万甲！",
      allySkill: { id: "npc_sk_shen", name: "清秋紫电剑", elem: "thunder", mult: 1.75, breakArmor: 1, effect: "shock", desc: "紫电剑罡碎甲并引爆感电！" },
      tradeItems: ["thunder_talisman", "grand_pill", "thunder_sand"]
    },
    {
      id: "npc_feng", name: "风无尘", title: "青冥逍遥散仙", elem: "wood", speciesId: "abyss_dragon", domain: "qingming_domain",
      level: 20, favItem: "herb_dew", route: ["qingming", "dragon_abyss"],
      quote: "能破元婴界障入青冥圣域者，万中无一。九阶之上便是圣阶，且让我试一试你的道心！",
      allySkill: { id: "npc_sk_feng", name: "逍遥破虚斩", elem: "thunder", mult: 1.95, breakArmor: 2, effect: "stun", desc: "一剑破双甲并震晕强敌！" },
      tradeItems: ["heaven_pill", "grand_pill", "thunder_talisman"]
    }
  ];

  // ==================== 御兽空间 4 大灵兽驻守打工灵位 ====================
  const WORKER_POSTS = [
    { id: "farm", name: "🌱 灵田护苗岗", favElems: ["water", "wood"], desc: "加速三块灵田生长（+55%，水/木兽+90%）且成熟自动采收并自动补种！" },
    { id: "incubator", name: "🥚 温槽孵育岗", favElems: ["wood", "earth"], desc: "加速温槽孵蛋（+75%，木/土兽+110%）并提升破壳幼兽极品资质概率！" },
    { id: "alchemy", name: "⚗ 丹炉看火岗", favElems: ["thunder", "earth"], desc: "炼丹制符 45%~65% 概率【✦双倍成丹】，且每 8 时辰自动炼出 1 份符箓/丹材！" },
    { id: "patrol", name: "🧭 外出寻宝岗", favElems: ["thunder", "water"], desc: "随时间流逝外出游历：每 6 时辰自动带回灵石与稀有进化灵材（高阶可捡兽丸/兽卵）！" }
  ];

  // ==================== 8 种灵饰实战极品词条 & 五品阶 ====================
  const GEAR_GRADES = [
    { rank: 1, name: "凡品", mult: 1.0, costStones: 0 },
    { rank: 2, name: "玄品", mult: 1.35, costStones: 45 },
    { rank: 3, name: "地品", mult: 1.75, costStones: 85 },
    { rank: 4, name: "天品", mult: 2.2, costStones: 145 },
    { rank: 5, name: "✦圣品", mult: 2.75, costStones: 240 }
  ];

  const GEAR_AFFIXES = [
    { id: "full_rage", name: "开局聚怒", desc: "开战立即为己方注入 +45% 合体怒气！" },
    { id: "vampiric", name: "嗜血灵爪", desc: "每次出招吸取 22% 伤害值回复自身气血！" },
    { id: "armor_pierce", name: "破甲锋芒", desc: "每次攻击额外击碎敌方玄甲 +1！" },
    { id: "undying", name: "不灭护心", desc: "每场战斗首次遭遇致命伤时锁血保命并回复 35% 气血！" },
    { id: "double_hit", name: "迅雷连击", desc: "28% 概率在出手后立即补发一次 70% 威力连击！" },
    { id: "crit_bolt", name: "暴击天雷", desc: "触发暴击或感电时，额外劈落一道苍白天雷补伤！" },
    { id: "team_aegis", name: "护主玄盾", desc: "每次出手自动为全队叠起 +22 护盾！" },
    { id: "chaos_fury", name: "✦混沌暴虐", desc: "【极品红词条】暴击率 +30% 且暴击伤害跃升至 1.85×！" }
  ];

  // ==================== 12 种「太虚肉鸽灵隙」三选一仙法祝福 ====================
  const RIFT_BLESSINGS = [
    { id: "b_chain_shock", name: "⚡ 感电连锁", desc: "触发水雷感电时额外溅射全体敌方并回复 +15% 合体怒气！" },
    { id: "b_break_heal", name: "🛡 破甲回春", desc: "打碎敌方玄甲时全队立回 35% 气血并叠 +60 护盾！" },
    { id: "b_haste", name: "⚔ 疾风骤雨", desc: "本局全队蓄力速度永久 +28%！" },
    { id: "b_crit_thunder", name: "🔥 暴击引雷", desc: "任意我方触发暴击时，天降一道 45% 攻击力的真实雷伤！" },
    { id: "b_bloodlust", name: "🩸 浴血战神", desc: "本局全队攻击 +35%，并附带 16% 普攻吸血！" },
    { id: "b_rage_refund", name: "👑 怒火焚天", desc: "释放【人兽合体必杀】后立即返还 45% 合体怒气！" },
    { id: "b_ice_break", name: "❄ 寒冰破招", desc: "成功破招打断时造成双倍破招伤害并冻结全体敌方 2 秒！" },
    { id: "b_fortune", name: "💎 天降横财", desc: "本局太虚灵隙通关灵石与灵兽经验奖励额外 +60%！" },
    { id: "b_aegis_start", name: "🛡 不动明王", desc: "每场灵隙战斗开局全队直接获得 +160 巨厚护盾！" },
    { id: "b_saint_vital", name: "✦ 圣血觉醒", desc: "本局全队气血上限 +45%，每 3 秒自动回复 8% 气血！" },
    { id: "b_shatter_pro", name: "🌪 碎甲狂飙", desc: "全队每次攻击有 45% 概率额外裂甲 +1！" },
    { id: "b_echo_cast", name: "🌟 双倍连招", desc: "出战灵兽释放技能后有 30% 概率立刻再放一次！" }
  ];

  // ==================== 九州万宝拍卖会珍品池 ====================
  const AUCTION_POOL = [
    { id: "lot_chaos_egg", name: "✦ 太古混沌兽卵", kind: "chaos_egg", basePrice: 120, buyNow: 260, desc: "封存太古真血的奇异古卵！拍下立即入温槽，高概率孵出【✦太古遗种·青冥幼蛟/三足赤乌/墨羽玄鹤】！" },
    { id: "lot_heaven_pair", name: "天品洗髓丹礼盒 (×2)", kind: "item", itemId: "heaven_pill", qty: 2, basePrice: 130, buyNow: 270, desc: "冲圣阶与混沌圣化的无上仙丹，一盒两枚！" },
    { id: "lot_dragon_seal", name: "传说圣饰·青冥祖龙印", kind: "gear", gearId: "dragon_seal", basePrice: 150, buyNow: 310, desc: "传说级灵饰（攻+32、血+95、蓄力+28%），灵兽战力一步登天！" },
    { id: "lot_moon_bell", name: "秘境珍饰·霜月灵铃", kind: "gear", gearId: "moon_bell", basePrice: 80, buyNow: 175, desc: "秘境灵饰（攻+16、血+38、蓄力+22%），可进一步熔炼至圣品！" },
    { id: "lot_pill_chest", name: "聚灵兽丸宝匣 (×4)", kind: "item", itemId: "spirit_pill", qty: 4, basePrice: 95, buyNow: 205, desc: "四枚上品聚灵兽丸，一口气催升灵兽多个大阶位！" },
    { id: "lot_talisman_box", name: "雷冰秘符锦囊 (引雷×3+冰网×3)", kind: "talisman_pack", basePrice: 90, buyNow: 190, desc: "渡圣劫与闯古塔必备豪华战斗符箓套装！" }
  ];

  window.WorldData = {
    MAP_W, MAP_H, DOMAINS, SHICHEN, SEASONS, REALMS, ITEMS, GEARS, GEAR_GRADES, GEAR_AFFIXES, RIFT_BLESSINGS, AUCTION_POOL, RECIPES, BEAST_TIERS, SPECIAL_CATALYSTS, TALENTS, STANCES, FACTIONS, TOWER_FLOORS, SAINT_EPITHETS, SAINT_RUMOR_TEMPLATES, ROAMING_NPCS, WORKER_POSTS, SPECIES, LANDMARKS, ORIGINS, BOUNTIES, FORMATIONS, ARENAS, ELITE_KINGS, OMENS
  };
})();
