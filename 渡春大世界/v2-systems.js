(() => {
  "use strict";

  const D = window.WorldData;
  const Sim = window.WorldSim;

  // ==================== 1. 功法秘籍 & 灵兽打书系统 (12 Build-Defining Manuals) ====================
  const BEAST_BOOKS = {
    book_venom_fang: {
      id: "book_venom_fang", name: "《万毒蚀骨诀》", icon: "herb_dew", elem: "wood", price: 110,
      short: "叠毒·蚀血", desc: "灵兽招式附加 2 层【☠蚀毒】(可叠至5层持续掉血)，对中毒目标额外 +18% 伤害。",
      activeSkill: { id: "bk_venom_mist", name: "蚀骨毒瘴", elem: "wood", mult: 1.55, manaCost: 2, status: "poison", stacks: 2, desc: "喷吐剧毒瘴雾，叠加2层蚀毒并引爆旧毒！" }
    },
    book_frost_heart: {
      id: "book_frost_heart", name: "《玄冰凝心诀》", icon: "cold_algae", elem: "water", price: 115,
      short: "冻敌·碎冰", desc: "水招命中【💧潮湿】敌方必触发【❄冰封】2.4秒，配合土/重击可打出碎冰爆伤！",
      activeSkill: { id: "bk_frost_lance", name: "玄冰凝枪", elem: "water", mult: 1.65, manaCost: 2, status: "freeze", desc: "寒枪贯敌，若目标潮湿直接冰封2.5秒！" }
    },
    book_chain_bolt: {
      id: "book_chain_bolt", name: "《九霄连锁诀》", icon: "thunder_sand", elem: "thunder", price: 125,
      short: "感电回蓝", desc: "触发【⚡感电】时回复 +2 灵力，并对所有其他敌方弹射 50% 连锁雷伤！",
      activeSkill: { id: "bk_chain_arc", name: "连锁雷弧", elem: "thunder", mult: 1.75, manaCost: 3, status: "shock", breakArmor: 1, desc: "跃动雷弧裂甲+1，对潮湿目标引发全屏感电链爆！" }
    },
    book_ember_burn: {
      id: "book_ember_burn", name: "《赤阳焚天诀》", icon: "spirit_pill", elem: "thunder", price: 120,
      short: "灼烧暴击", desc: "攻击附加【🔥灼烧】，对灼烧目标暴击率 +30%；配合木招可引爆【🔥焚风爆燃】！",
      activeSkill: { id: "bk_solar_wave", name: "赤阳火浪", elem: "thunder", mult: 1.7, manaCost: 2, status: "burn", desc: "炽浪灼烧敌阵，与木系毒雾触发焚风爆燃！" }
    },
    book_iron_counter: {
      id: "book_iron_counter", name: "《玄岳反震诀》", icon: "rock_core", elem: "earth", price: 115,
      short: "碎冰反震", desc: "土系招式可击碎【❄冰封】触发 +55% 碎冰真伤；受击时反震并回 +1 灵力！",
      activeSkill: { id: "bk_mountain_slam", name: "崩岳碎冰击", elem: "earth", mult: 1.75, manaCost: 2, effect: "shatter", breakArmor: 2, desc: "重击碎甲+2，命中冰封目标触发巨额碎冰爆破！" }
    },
    book_blood_siphon: {
      id: "book_blood_siphon", name: "《青冥噬灵诀》", icon: "heaven_pill", elem: "wood", price: 145,
      short: "绝技吸血", desc: "释放灵力绝技吸取 22% 伤害回复自身气血，并立即推进自身 20% 行动条！",
      activeSkill: { id: "bk_soul_reap", name: "青冥噬魂斩", elem: "spirit", mult: 1.9, manaCost: 3, effect: "siphon", desc: "凌厉灵斩吸取大量气血并加速下次行动！" }
    }
  };

  const DAO_MANUALS = {
    art_tide_mirror: {
      id: "art_tide_mirror", name: "《沧江映月录》", icon: "water_bead", price: 130,
      tag: "潮湿控场流", desc: "开战自动为全体敌方施加【💧潮湿】，战场灵力上限 +2（至12点），水招额外 +20%。"
    },
    art_thunder_script: {
      id: "art_thunder_script", name: "《紫霄御雷真经》", icon: "thunder_ring", price: 145,
      tag: "感电爆发流", desc: "雷系与【⚡感电】伤害 +28%，每次破招打断或碎甲额外回复 +3 点灵力！"
    },
    art_hundred_herbs: {
      id: "art_hundred_herbs", name: "《百草毒圣经》", icon: "pine_pouch", price: 135,
      tag: "毒火焚风流", desc: "全队【☠蚀毒】与【🔥灼烧】及【焚风爆燃】伤害 +45%，每 4 秒为全队回血 6%。"
    },
    art_shatter_mountain: {
      id: "art_shatter_mountain", name: "《镇岳碎甲功》", icon: "stone_plate", price: 140,
      tag: "冰土碎甲流", desc: "【💎碎冰重创】与【💔破甲】增伤额外 +35%，全队开局获得 +70 坚壁护盾。"
    },
    art_beast_bond: {
      id: "art_beast_bond", name: "《万兽同心诀》", icon: "tri_squad", price: 150,
      tag: "高频连招流", desc: "每次消耗灵力施放灵兽绝技，全队蓄力速度永久 +5%（本战最多6层）且怒气 +10%！"
    },
    art_sword_immortal: {
      id: "art_sword_immortal", name: "《太虚剑心诀》", icon: "moon_bell", price: 165,
      tag: "人兽协战剑流", desc: "修士自身攻击 +45%，且每当你手动释放灵兽绝技，修士立刻补射一道【太虚飞剑】！"
    }
  };

  // ==================== 2. 五章主线剧情《渡春志》(Branching Dialogue & Karma) ====================
  const STORY_CHAPTERS = [
    {
      id: "ch1", num: 1, title: "第一章 · 白榆潮信", domain: "baiyu_domain", reqRealm: 1,
      speaker: "白榆坊主 · 陶娘", speakerCrest: "npc_bai", art: "dock",
      goalHint: "听陶娘道破沉舟古渡异动，抉择渡口盗丹案",
      beats: [
        { speaker: "陶娘", text: "春汛刚起，沉舟古渡底下便传来古铜钟鸣。昨夜一名落魄散修潜入灵兽坊偷走三枚聚灵丸，被白小满截在渡口，说只是为了救自己濒死的幼鼋。" },
        { speaker: "白小满", text: "道友方才启灵，却眼明心清。按渡口旧例，盗丹当废其灵契；可那散修怀中幼鼋的确气息奄奄。此案我愿听你一言定夺。" }
      ],
      choices: [
        {
          id: "mercy", label: "【侠义】饶其一命，赠鱼救鼋并令其交出古渡线索", karma: "righteous",
          outcome: "那散修叩首谢恩，献出一卷从沉舟残骸捞出的《沧江映月录》残本与古渡地图！白榆渡众人对你交口称赞。",
          rewards: { stones: 65, qi: 45, manual: "art_tide_mirror", rep: { baiyu: 40 }, npcAff: { npc_bai: 20 } }
        },
        {
          id: "strict", label: "【霸道】依法严惩夺回灵丹，顺势立威灵兽坊", karma: "bold",
          outcome: "你出手利落夺回丹丸，震慑了渡口宵小。坊主陶娘敬你果决，另赠一本《赤阳焚天诀》兽诀与重金酬劳！",
          rewards: { stones: 110, qi: 35, book: "book_ember_burn", items: { spirit_pill: 2 }, rep: { baiyu: 25 } }
        },
        {
          id: "free", label: "【逍遥】与他做笔交易：放他走，但换他身上全部寒玉藻与秘闻", karma: "free",
          outcome: "散修大喜过望，留下稀罕寒玉藻与一卷《玄冰凝心诀》，并悄悄告诉你西盐荒域黑市藏着古碑残片。",
          rewards: { stones: 75, qi: 40, book: "book_frost_heart", items: { cold_algae: 2, capture_seal: 2 }, npcAff: { npc_jin: 18 } }
        }
      ]
    },
    {
      id: "ch2", num: 2, title: "第二章 · 盐道暗市", domain: "xiyan_domain", reqRealm: 2,
      speaker: "西盐镖首 · 铁无锋", speakerCrest: "npc_tie", art: "shed",
      goalHint: "破入【炼气圆满】踏入西盐荒域，追查商队劫灵案",
      beats: [
        { speaker: "铁无锋", text: "好身手！能劈开北境界障走进西盐荒域，果然不是寻常散修。近来盐道上冒出一伙蒙面御兽客，专劫携有古碑残印的商队。" },
        { speaker: "金算盘", text: "嘿嘿，老金打听到——那些残印全指向九州中央被封印的「青冥圣域」！眼下黑市老鬼愿出高价暗收残印，而铁镖首想当众焚毁暗市账册……你怎么选？" }
      ],
      choices: [
        {
          id: "expose", label: "【侠义】联手铁无锋揭发暗市，护住盐道商路", karma: "righteous",
          outcome: "暗市宵小四散奔逃！西盐商会尊你为上宾，铁无锋亲自传授《玄岳反震诀》并送上破境灵石！",
          rewards: { stones: 150, qi: 95, book: "book_iron_counter", rep: { xiyan: 50 }, npcAff: { npc_tie: 25 } }
        },
        {
          id: "deal", label: "【逍遥】借金算盘渠道暗中抄录古印，左右逢源", karma: "free",
          outcome: "你不动声色拓印下青冥古印，并从老鬼处换来珍稀《万毒蚀骨诀》与裂纹兽卵！",
          rewards: { stones: 185, qi: 80, book: "book_venom_fang", items: { mystery_egg: 1, thunder_talisman: 2 }, npcAff: { npc_jin: 25 } }
        },
        {
          id: "seize", label: "【霸道】直闯红砂裂谷强夺古印与秘库", karma: "bold",
          outcome: "一番雷霆震慑，劫灵匪首俯首献宝！你夺得《镇岳碎甲功》本命功法与大批岩心石！",
          rewards: { stones: 165, qi: 105, manual: "art_shatter_mountain", items: { rock_core: 3 }, rep: { xiyan: 30 } }
        }
      ]
    },
    {
      id: "ch3", num: 3, title: "第三章 · 雾泽古碑", domain: "beize_domain", reqRealm: 3,
      speaker: "北泽守夜人 · 墨离", speakerCrest: "npc_mo", art: "bridge",
      goalHint: "成就【筑基大道】踏入北泽雾域，探寻千年古松岛雾变",
      beats: [
        { speaker: "墨离", text: "筑基气机清越，看来西盐那块古印已经认主了。北泽幽莲古沼下镇着第二块「青冥引路碑」，可惜灵雾暴走，泽中异兽躁动不安。" },
        { speaker: "墨婆婆", text: "若以温和木水灵露安抚古碑，可护住全泽生灵；若强行抽取碑中残留太古灵气，则能令你与灵兽修为暴涨。年轻人，道心由你自己选。" }
      ],
      choices: [
        {
          id: "soothe", label: "【侠义】以灵气安抚古碑，平息北泽雾患", karma: "righteous",
          outcome: "古碑发出清越鹤鸣，北泽雾患尽消！墨婆婆感念仁心，赠你绝学《百草毒圣经》与北泽至高礼遇！",
          rewards: { stones: 240, qi: 160, manual: "art_hundred_herbs", rep: { beize: 55 }, npcAff: { npc_mo: 28 } }
        },
        {
          id: "absorb", label: "【霸道】汲取太古残韵，强催灵兽与己身修为", karma: "bold",
          outcome: "滚滚太古灵韵涌入识海！你不仅真元大涨，更悟出高阶功法《万兽同心诀》！",
          rewards: { stones: 220, qi: 240, manual: "art_beast_bond", items: { grand_pill: 2 }, rep: { beize: 25 } }
        },
        {
          id: "study", label: "【逍遥】携墨离细察碑纹，参悟上古噬灵秘术", karma: "free",
          outcome: "你与墨离在雾亭对坐三日，从碑背拓出失传兽诀《青冥噬灵诀》与珍稀灵材！",
          rewards: { stones: 250, qi: 170, book: "book_blood_siphon", items: { herb_dew: 3, cold_algae: 3 }, npcAff: { npc_mo: 22 } }
        }
      ]
    },
    {
      id: "ch4", num: 4, title: "第四章 · 栖雷问剑", domain: "qilei_domain", reqRealm: 4,
      speaker: "栖雷真传 · 沈清秋", speakerCrest: "npc_shen", art: "thunder_deer",
      goalHint: "证道【金丹真君】登临栖雷仙域，赴断云剑崖问剑",
      beats: [
        { speaker: "沈清秋", text: "我等这一日已久。四域古印合鸣，中央「青冥圣域」的封印已松动三分。但栖雷宗规在前：欲取「开界玉印」，必先过我栖雷剑道这一关！" },
        { speaker: "执事沈默", text: "雷季将至，断云剑崖雷煞肆虐。道友可选择与清秋论道合演剑兽之术，或是独入落雷深谷以雷淬心。" }
      ],
      choices: [
        {
          id: "sword_way", label: "【逍遥】与沈清秋剑崖论道，共研人兽合剑之法", karma: "free",
          outcome: "剑气与兽鸣响彻云海！沈清秋慨然相赠栖雷镇宗功法《太虚剑心诀》与开界玉印！",
          rewards: { stones: 380, qi: 280, manual: "art_sword_immortal", rep: { qilei: 55 }, npcAff: { npc_shen: 30 } }
        },
        {
          id: "thunder_trial", label: "【霸道】独步落雷深谷，引九霄劫雷淬炼灵兽", karma: "bold",
          outcome: "紫雷加身而不倒！你从雷崖石刻领悟《紫霄御雷真经》与《九霄连锁诀》，威震栖雷仙域！",
          rewards: { stones: 360, qi: 310, manual: "art_thunder_script", book: "book_chain_bolt", rep: { qilei: 45 } }
        },
        {
          id: "protect_sect", label: "【侠义】助山门加固护山雷阵，守护外宗弟子", karma: "righteous",
          outcome: "护山大阵重归稳固，栖雷全宗敬服，奉上天品洗髓丹与海量丹药助你直冲元婴！",
          rewards: { stones: 420, qi: 300, items: { heaven_pill: 1, grand_pill: 2, thunder_talisman: 3 }, rep: { qilei: 65 }, npcAff: { npc_shen: 22 } }
        }
      ]
    },
    {
      id: "ch5", num: 5, title: "第五章 · 青冥登圣", domain: "qingming_domain", reqRealm: 5,
      speaker: "青冥散仙 · 风无尘", speakerCrest: "npc_feng", art: "qingming_sanctuary",
      goalHint: "破入【元婴老祖】步入青冥圣域，共启太古祖坛",
      beats: [
        { speaker: "风无尘", text: "哈哈，千年来终有一位御兽修士走到青冥祖坛前！镇坛上古傀儡仍守着太古契约，而九霄登圣天劫只在圣域方能圆满。" },
        { speaker: "风无尘", text: "今日祖坛既开，你欲以何道立名九州？无论仁御万灵、剑荡五域，或是逍遥山河，这方天地都已记下你的名讳！" }
      ],
      choices: [
        {
          id: "ending_sage", label: "【侠义】立「万灵共春契」——护五域生灵，以仁德登圣", karma: "righteous",
          outcome: "青冥祖碑金光冲霄！四城同鸣钟鼓，风无尘奉上圣阶至宝「青冥祖龙印」与天品洗髓丹，祝你登临化神！",
          rewards: { stones: 680, qi: 520, items: { heaven_pill: 2, grand_pill: 2 }, gear: "dragon_seal", npcAff: { npc_feng: 35 } }
        },
        {
          id: "ending_sovereign", label: "【霸道】立「太古圣兽盟」——执掌祖坛，号令天下异兽", karma: "bold",
          outcome: "万兽俯首朝宗！你的御兽威名震彻九州，获赠《九霄连锁诀》、《青冥噬灵诀》与海量灵石真元！",
          rewards: { stones: 760, qi: 580, book: "book_blood_siphon", items: { heaven_pill: 2 }, npcAff: { npc_feng: 25 } }
        },
        {
          id: "ending_wanderer", label: "【逍遥】不拘宗盟，携挚爱灵兽与知己共游五域山河", karma: "free",
          outcome: "风无尘抚掌大笑：「好一个渡春逍遥客！」赠你全套秘宝与仙丹，五域山河任你纵横！",
          rewards: { stones: 700, qi: 540, manual: "art_beast_bond", items: { heaven_pill: 2, mystery_egg: 2 }, npcAff: { npc_feng: 35, npc_bai: 15, npc_shen: 15 } }
        }
      ]
    }
  ];

  // ==================== 3. 五域多房间分支古迹秘境探险 (Slay-the-Spire Style Node Graph!) ====================
  const EXPEDITION_DEFS = {
    baiyu: {
      id: "exp_baiyu", town: "baiyu", name: "沉舟古水府", domain: "baiyu_domain", lv: 3, elem: "water",
      desc: "白榆江底沉没百年的御兽水府，含分支暗道、水闸机关与水府守灵。",
      bossName: "水府沧浪妖将", bossSpecies: "frost_carp", bossArt: "frost_carp",
      rewardBook: "book_frost_heart", rewardManual: "art_tide_mirror", stones: 120, qi: 80
    },
    xiyan: {
      id: "exp_xiyan", town: "xiyan", name: "枯井古盐陵", domain: "xiyan_domain", lv: 7, elem: "earth",
      desc: "西盐荒原底下的古商陵寝，布满流沙机关、鬼市商亭与石陵镇兽。",
      bossName: "盐陵赤焰石狮", bossSpecies: "fire_hound", bossArt: "fire_hound",
      rewardBook: "book_ember_burn", rewardManual: "art_shatter_mountain", stones: 220, qi: 145
    },
    beize: {
      id: "exp_beize", town: "beize", name: "寒雾灵松窟", domain: "beize_domain", lv: 11, elem: "wood",
      desc: "北泽千年古松盘根而成的迷雾石窟，藏有百草毒泉与古鹤灵碑。",
      bossName: "松窟玄雾鹤尊", bossSpecies: "ink_crane", bossArt: "ink_crane",
      rewardBook: "book_venom_fang", rewardManual: "art_hundred_herbs", stones: 340, qi: 220
    },
    qilei: {
      id: "exp_qilei", town: "qilei", name: "落雷古剑冢", domain: "qilei_domain", lv: 15, elem: "thunder",
      desc: "栖雷仙宗初代弃剑之地，雷锁重重，唯有通雷御兽者方能直达剑心。",
      bossName: "剑冢紫霄猿魔", bossSpecies: "thunder_ape", bossArt: "thunder_ape",
      rewardBook: "book_chain_bolt", rewardManual: "art_thunder_script", stones: 480, qi: 320
    },
    qingming: {
      id: "exp_qingming", town: "qingming", name: "青冥太古祖殿", domain: "qingming_domain", lv: 20, elem: "earth",
      desc: "中央圣域尘封万载的太古御兽祖殿，机关凶险而秘宝遍地！",
      bossName: "祖殿青冥龙傀", bossSpecies: "abyss_dragon", bossArt: "golem_boss",
      rewardBook: "book_blood_siphon", rewardManual: "art_sword_immortal", stones: 720, qi: 480
    }
  };

  function generateExpedition(state, townId) {
    const def = EXPEDITION_DEFS[townId] || EXPEDITION_DEFS.baiyu;
    const lv = def.lv;
    // 4-Layer Branching Graph:
    // L0: n0 (Entry) -> L1: n1, n2 -> L2: n3, n4, n5 -> L3: n6 (Boss)
    const nodes = [
      { id: "n0", layer: 0, row: 1, kind: "entry", name: "秘境入口", desc: "水墨石门缓缓开启，灵气扑面而来。择一条岔路深入探索！", cleared: true, next: ["n1", "n2"] },
      {
        id: "n1", layer: 1, row: 0, kind: "battle", name: "前殿伏兵",
        desc: "一队躁动的古迹守兽挡在石阶前，击败它们夺取灵石与秘符！",
        enemyName: def.name + "·巡殿妖兽", level: Math.max(1, lv - 1), elem: def.elem,
        cleared: false, next: ["n3", "n4"]
      },
      {
        id: "n2", layer: 1, row: 2, kind: "puzzle", name: "五行锁灵机关",
        desc: "刻着古老五行纹路的巨石闸门。若队中携带对应属性灵兽可直接巧解机关夺重宝，亦可强行破门！",
        reqElem: def.elem, cleared: false, next: ["n4", "n5"]
      },
      {
        id: "n3", layer: 2, row: 0, kind: "stele", name: "残破古功法碑",
        desc: "半截泛着微光的青石古碑，记录着残缺的御兽心法与打书秘诀。",
        cleared: false, next: ["n6"]
      },
      {
        id: "n4", layer: 2, row: 1, kind: "spring", name: "清心灵泉",
        desc: "一泓温润灵泉，饮之可回满全队气血并获本次探险【攻血+15%】祝福！",
        cleared: false, next: ["n6"]
      },
      {
        id: "n5", layer: 2, row: 2, kind: "merchant", name: "秘境行脚鬼商",
        desc: "背着大铜炉的神秘游商，低价售卖秘籍残卷与保命灵丹！",
        cleared: false, next: ["n6"]
      },
      {
        id: "n6", layer: 3, row: 1, kind: "boss", name: def.bossName,
        desc: "秘境最深处的守关灵主！击破即可开启秘境主宝箱，必得珍稀功法/兽诀与海量真元！",
        enemyName: def.bossName, speciesId: def.bossSpecies, art: def.bossArt, level: lv + 1, elem: def.elem,
        cleared: false, next: []
      }
    ];

    state.activeExpedition = {
      defId: def.id,
      townId: def.town,
      name: def.name,
      lv,
      elem: def.elem,
      currentNodeId: "n0",
      buffAtk: 1,
      log: ["踏入「" + def.name + "」，请从前方岔路选择前进方向！"],
      nodes,
      finished: false
    };
    return state.activeExpedition;
  }

  // ==================== 4. 定期盛事：五域御兽大比 (3-Round Elimination Bracket) ====================
  const TOURNAMENT_CONTENDERS = [
    { name: "白小满", title: "白榆驭水女修", elem: "water", speciesId: "frost_carp", npcId: "npc_bai" },
    { name: "金算盘", title: "四城奇货商", elem: "earth", speciesId: "gold_snake", npcId: "npc_jin" },
    { name: "铁无锋", title: "西盐黑衣镖首", elem: "earth", speciesId: "thunder_ape", npcId: "npc_tie" },
    { name: "墨离", title: "北泽守夜人", elem: "wood", speciesId: "ink_crane", npcId: "npc_mo" },
    { name: "沈清秋", title: "栖雷剑宗真传", elem: "thunder", speciesId: "thunder_deer", npcId: "npc_shen" },
    { name: "风无尘", title: "青冥逍遥散仙", elem: "wood", speciesId: "abyss_dragon", npcId: "npc_feng" },
    { name: "赤岩散人", title: "红砂炎兽客", elem: "thunder", speciesId: "fire_hound" },
    { name: "青松道童", title: "松岛御灵童", elem: "wood", speciesId: "jade_mantis" }
  ];

  function startTournament(state) {
    const realm = state.realm || 1;
    const baseLv = Math.max(3, realm * 4 - 1);
    const pool = [...TOURNAMENT_CONTENDERS].sort(() => Math.random() - 0.5).slice(0, 7);
    const matches = [
      { round: 1, title: "八强初赛", foe: pool[0], level: baseLv, won: false },
      { round: 2, title: "四强半决赛", foe: pool[1], level: baseLv + 2, won: false },
      { round: 3, title: "九州巅峰决赛", foe: pool[2], level: baseLv + 4, won: false }
    ];
    state.activeTournament = {
      edition: (state.tournamentsWon || 0) + 1,
      roundIdx: 0,
      matches,
      bracketsOther: [pool[3].name, pool[4].name, pool[5].name, pool[6].name],
      finished: false,
      champion: false
    };
    return state.activeTournament;
  }

  // ==================== 5. 探索战争迷雾网格 (72 × 48 = 3456 cells, 50px each!) ====================
  const FOG_COLS = 72;
  const FOG_ROWS = 48;
  const FOG_CELL = 50;

  function makeFreshFog() {
    return "0".repeat(FOG_COLS * FOG_ROWS);
  }

  function revealFogAt(state, wx, wy, radius = 270) {
    ensureV2State(state);
    const c0 = Math.max(0, Math.floor((wx - radius) / FOG_CELL));
    const c1 = Math.min(FOG_COLS - 1, Math.floor((wx + radius) / FOG_CELL));
    const r0 = Math.max(0, Math.floor((wy - radius) / FOG_CELL));
    const r1 = Math.min(FOG_ROWS - 1, Math.floor((wy + radius) / FOG_CELL));
    const arr = state.fogGrid.split("");
    let changed = false;
    const rSq = radius * radius;
    for (let r = r0; r <= r1; r++) {
      const cy = (r + 0.5) * FOG_CELL;
      const dy = cy - wy;
      for (let c = c0; c <= c1; c++) {
        const idx = r * FOG_COLS + c;
        if (arr[idx] === "1") continue;
        const cx = (c + 0.5) * FOG_CELL;
        const dx = cx - wx;
        if (dx * dx + dy * dy <= rSq) {
          arr[idx] = "1";
          changed = true;
        }
      }
    }
    if (changed) {
      state.fogGrid = arr.join("");
      state._fogDirty = true;
    }
    return changed;
  }

  function isPointExplored(state, wx, wy) {
    ensureV2State(state);
    const c = Math.max(0, Math.min(FOG_COLS - 1, Math.floor(wx / FOG_CELL)));
    const r = Math.max(0, Math.min(FOG_ROWS - 1, Math.floor(wy / FOG_CELL)));
    return state.fogGrid[r * FOG_COLS + c] === "1";
  }

  function getExplorationPct(state) {
    ensureV2State(state);
    let totalUnlocked = 0;
    let explored = 0;
    for (let r = 0; r < FOG_ROWS; r++) {
      const cy = (r + 0.5) * FOG_CELL;
      for (let c = 0; c < FOG_COLS; c++) {
        const cx = (c + 0.5) * FOG_CELL;
        if (!Sim.isPointUnlocked(state, cx, cy)) continue;
        totalUnlocked++;
        if (state.fogGrid[r * FOG_COLS + c] === "1") explored++;
      }
    }
    return totalUnlocked > 0 ? Math.min(100, Math.round((explored / totalUnlocked) * 100)) : 100;
  }

  // ==================== 6. NPC 自主江湖演化 & 飞剑传书 ====================
  const LETTER_POOL = [
    {
      npcId: "npc_bai", title: "白榆春潮手札",
      body: "道友别来无恙？今日我在白榆渡浅滩又采得两株鲜嫩寒玉藻，灵气甚足，已托驿舟顺流捎去，聊备灵兽打书修炼之用。",
      giftItem: "cold_algae", giftQty: 2, stones: 30,
      replyLabel: "回信致谢并邀下次同游 (+12好感)"
    },
    {
      npcId: "npc_jin", title: "四城行商密报",
      body: "老金刚从西盐道倒腾完一批盐砖，赚得盆满钵满！顺手分你一袋灵石外加一枚收兽符——记住，旱秋清水翻倍、雷季雷砂抄底，别说我没提醒你！",
      giftItem: "capture_seal", giftQty: 2, stones: 55,
      replyLabel: "收下商报并互换货讯 (+12好感)"
    },
    {
      npcId: "npc_tie", title: "西道镖局飞剑书",
      body: "哈哈，前日我携雷纹石猿击退三名劫道散修，痛快！从他们身上搜出两块上好岩心石，道友拿去给灵饰洗词条正合适！",
      giftItem: "rock_core", giftQty: 2, stones: 45,
      replyLabel: "飞剑回礼共赞豪情 (+12好感)"
    },
    {
      npcId: "npc_mo", title: "北泽雾亭夜书",
      body: "今夜古松岛星月明净，我那玄鹤竟衔回两瓶百草灵露。闻道友近来勤修不辍，特封瓶寄上，莫负这大好渡春光景。",
      giftItem: "herb_dew", giftQty: 2, stones: 40,
      replyLabel: "回书邀约雾亭煮茶 (+12好感)"
    },
    {
      npcId: "npc_shen", title: "栖雷试剑帖",
      body: "近日于断云剑崖观雷悟剑，剑意又进一分。附赠两张自绘「引雷符」，望道友早日携灵兽破境而来，与我痛快一战！",
      giftItem: "thunder_talisman", giftQty: 2, stones: 65,
      replyLabel: "接下试剑帖以武会友 (+14好感)"
    },
    {
      npcId: "npc_feng", title: "青冥云中鹤信",
      body: "老夫云游五域，偶见道友御兽行迹颇具太古风骨。赠你一枚聚灵兽丸与些许灵石，静候青冥祖坛重逢！",
      giftItem: "spirit_pill", giftQty: 1, stones: 80,
      replyLabel: "拜谢前辈点拨 (+14好感)"
    }
  ];

  // ==================== 7. 状态初始化 & 兼容迁移 ====================
  function ensureV2State(state) {
    if (!state) return;
    if (!Array.isArray(state.ownedManuals)) state.ownedManuals = [];
    if (!Array.isArray(state.equippedManuals)) state.equippedManuals = [];
    if (!state.ownedBooks || typeof state.ownedBooks !== "object") state.ownedBooks = {};
    if (!state.story || typeof state.story !== "object") {
      state.story = { completed: {}, choices: {}, karma: { righteous: 0, free: 0, bold: 0 } };
    }
    if (!state.discoveredLandmarks || typeof state.discoveredLandmarks !== "object") {
      state.discoveredLandmarks = { baiyu: true };
    }
    if (typeof state.fogGrid !== "string" || state.fogGrid.length !== FOG_COLS * FOG_ROWS) {
      state.fogGrid = makeFreshFog();
      // Reveal starting town Baiyu + current player location!
      revealFogAt(state, 740, 1800, 310);
      if (state.player) revealFogAt(state, state.player.x, state.player.y, 280);
    }
    if (!Array.isArray(state.letters)) {
      state.letters = [{
        uid: "lt_welcome",
        npcId: "npc_bai",
        title: "白榆渡启程手札",
        body: "道友初入渡春大世界！灵兽坊陶娘正有沉舟古渡要事相商（点左侧「主线」可随时启幕）。另外每场斗法中皆可积攒【灵力】亲自指挥灵兽施放绝技、触发元素连携！",
        giftItem: "fish", giftQty: 2, stones: 25,
        replyLabel: "收下嘱托，启程渡春 (+10好感)",
        read: false, claimed: false
      }];
    }
    if (typeof state.npcSimTimer !== "number") state.npcSimTimer = 18;
    if (typeof state.tournamentsWon !== "number") state.tournamentsWon = 0;
    if (typeof state.lastTournamentYear !== "number") state.lastTournamentYear = 0;
    if (!state.expeditionsCleared || typeof state.expeditionsCleared !== "object") state.expeditionsCleared = {};
    for (const b of (state.beasts || [])) {
      if (!Array.isArray(b.books)) b.books = [];
    }
  }

  function nextAvailableChapter(state) {
    ensureV2State(state);
    for (const ch of STORY_CHAPTERS) {
      if (!state.story.completed[ch.id]) {
        return { chapter: ch, unlocked: (state.realm || 1) >= ch.reqRealm };
      }
    }
    return null;
  }

  function resolveStoryChoice(state, chapterId, choiceId) {
    ensureV2State(state);
    const ch = STORY_CHAPTERS.find((c) => c.id === chapterId);
    const choice = ch?.choices.find((x) => x.id === choiceId);
    if (!ch || !choice) return { ok: false, text: "剧情章节无效。" };
    if (state.story.completed[ch.id]) return { ok: false, text: "此章剧情已完成。" };

    state.story.completed[ch.id] = true;
    state.story.choices[ch.id] = choice.id;
    state.story.karma[choice.karma] = (state.story.karma[choice.karma] || 0) + 1;

    const rw = choice.rewards || {};
    if (rw.stones) state.stones += rw.stones;
    if (rw.qi) state.qi += rw.qi;
    if (rw.manual && !state.ownedManuals.includes(rw.manual)) {
      state.ownedManuals.push(rw.manual);
      if (state.equippedManuals.length < 2) state.equippedManuals.push(rw.manual);
    }
    if (rw.book) state.ownedBooks[rw.book] = (state.ownedBooks[rw.book] || 0) + 1;
    if (rw.gear) state.gears.push(rw.gear);
    if (rw.items) {
      for (const [iid, qty] of Object.entries(rw.items)) Sim.addItem(state, iid, qty);
    }
    if (rw.rep) {
      for (const [tid, val] of Object.entries(rw.rep)) Sim.addRep(state, tid, val);
    }
    if (rw.npcAff) {
      state.npcAffinity ||= {};
      for (const [nid, val] of Object.entries(rw.npcAff)) {
        state.npcAffinity[nid] = Math.min(100, (state.npcAffinity[nid] || 0) + val);
      }
    }

    const rText = "✦ 完成主线【" + ch.title + "】：" + choice.outcome;
    Sim.addLog(state, rText);
    Sim.recordWorldRumor?.(state, D.DOMAINS.find((d) => d.id === ch.domain)?.short || "九州", ch.title + "尘埃落定，" + state.originName + "的抉择传遍四邻！");
    return { ok: true, text: choice.outcome, chapter: ch, choice };
  }

  function toggleManual(state, manualId) {
    ensureV2State(state);
    if (!state.ownedManuals.includes(manualId)) return { ok: false, text: "尚未习得此功法。" };
    const idx = state.equippedManuals.indexOf(manualId);
    if (idx !== -1) {
      state.equippedManuals.splice(idx, 1);
      return { ok: true, text: "已卸下功法" + DAO_MANUALS[manualId].name };
    }
    if (state.equippedManuals.length >= 2) {
      state.equippedManuals.shift();
    }
    state.equippedManuals.push(manualId);
    return { ok: true, text: "✦ 已运功装备" + DAO_MANUALS[manualId].name + "！" };
  }

  function imprintBook(state, beastUid, bookId) {
    ensureV2State(state);
    const b = state.beasts.find((x) => x.uid === beastUid);
    const bk = BEAST_BOOKS[bookId];
    if (!b || !bk) return { ok: false, text: "未找到灵兽或兽诀。" };
    if ((state.ownedBooks[bookId] || 0) <= 0) return { ok: false, text: "行囊中没有此兽诀。" };
    b.books ||= [];
    if (b.books.includes(bookId)) return { ok: false, text: b.name + "已铭刻" + bk.name + "！" };
    if (b.books.length >= 2) {
      const replaced = b.books.shift();
      b.skills = b.skills.filter((s) => s.id !== BEAST_BOOKS[replaced]?.activeSkill?.id);
    }
    state.ownedBooks[bookId] -= 1;
    b.books.push(bookId);
    if (bk.activeSkill && !b.skills.some((s) => s.id === bk.activeSkill.id)) {
      b.skills.push({ ...bk.activeSkill });
      b.skillLevels[bk.activeSkill.id] = 1;
    }
    Sim.addLog(state, "✦【打书成功】" + b.name + "铭刻" + bk.name + "，习得绝技「" + bk.activeSkill.name + "」！");
    return { ok: true, text: "✦ " + b.name + "成功打书" + bk.name + "，习得「" + bk.activeSkill.name + "」！" };
  }

  function claimLetter(state, letterUid) {
    ensureV2State(state);
    const lt = state.letters.find((x) => x.uid === letterUid);
    if (!lt || lt.claimed) return { ok: false, text: "该传书已处理。" };
    lt.read = true;
    lt.claimed = true;
    if (lt.stones) state.stones += lt.stones;
    if (lt.giftItem && lt.giftQty) Sim.addItem(state, lt.giftItem, lt.giftQty);
    if (lt.giftBook) state.ownedBooks[lt.giftBook] = (state.ownedBooks[lt.giftBook] || 0) + 1;
    if (lt.npcId) {
      state.npcAffinity ||= {};
      state.npcAffinity[lt.npcId] = Math.min(100, (state.npcAffinity[lt.npcId] || 0) + 12);
    }
    const npc = D.ROAMING_NPCS.find((n) => n.id === lt.npcId);
    Sim.addLog(state, "✉ 已回信「" + (npc?.name || "道友") + "」，获赠灵石+" + (lt.stones || 0) + (lt.giftItem ? "与「" + D.ITEMS[lt.giftItem].name + "」×" + lt.giftQty : "") + "！");
    return { ok: true, text: "已收礼回信，与「" + (npc?.name || "道友") + "」好感 +12！" };
  }

  function isTournamentOpen(state) {
    ensureV2State(state);
    const ck = Sim.getClock(state);
    // Open every even year (Year 2, 4, 6...) OR anytime once player reaches Realm 2+ and hasn't won current year's edition!
    return ((ck.year >= 2 && ck.year % 2 === 0) || (state.realm || 1) >= 2) && state.lastTournamentYear < ck.year;
  }

  function tickLivingWorld(state, dt, callbacks = {}) {
    ensureV2State(state);
    if (state.speed <= 0) return;

    // 1. Real Exploration Fog Reveal & Landmark Discovery Rewards!
    const p = state.player;
    revealFogAt(state, p.x, p.y, 265);
    for (const lm of D.LANDMARKS) {
      if (state.discoveredLandmarks[lm.id]) continue;
      if (!Sim.isPointUnlocked(state, lm.x, lm.y)) continue;
      if (Math.hypot(p.x - lm.x, p.y - lm.y) <= lm.radius + 170) {
        state.discoveredLandmarks[lm.id] = true;
        state.qi += 25;
        state.stones += 18;
        const msg = "✦ 拓图发现新地标「" + lm.name + "」！真元 +25 · 灵石 +18";
        Sim.addLog(state, msg);
        callbacks?.onDiscover?.(lm, msg);
      }
    }

    // 2. Autonomous NPC Living World Events & Flying-Sword Letters!
    state.npcSimTimer -= dt * state.speed;
    if (state.npcSimTimer <= 0) {
      state.npcSimTimer = 34 + Math.random() * 24;
      const unlockedNpcs = D.ROAMING_NPCS.filter((n) => {
        const dom = D.DOMAINS.find((d) => d.id === n.domain);
        return !dom || Sim.isDomainUnlocked(state, dom);
      });
      if (unlockedNpcs.length) {
        const pickNpc = unlockedNpcs[Math.floor(Math.random() * unlockedNpcs.length)];
        const roll = Math.random();
        if (roll < 0.52 && state.letters.filter((l) => !l.claimed).length < 4) {
          // Send a Flying-Sword Letter from an unlocked peer NPC!
          const tmpl = LETTER_POOL.find((x) => x.npcId === pickNpc.id) || LETTER_POOL[0];
          const newLt = { ...tmpl, uid: "lt_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 999), read: false, claimed: false };
          state.letters.unshift(newLt);
          if (state.letters.length > 14) state.letters.length = 14;
          const lMsg = "✉ 收到「" + pickNpc.name + "」寄来的飞剑传书：" + newLt.title;
          Sim.addLog(state, lMsg);
          callbacks?.onLetter?.(newLt, lMsg);
        } else {
          // Autonomous NPC world evolution event!
          const sp = D.SPECIES[pickNpc.speciesId];
          const deeds = [
            pickNpc.name + "在游历途中与妖王激战三百回合，携「" + (sp?.name || "本命灵兽") + "」险胜夺宝！",
            pickNpc.name + "于山崖顿悟一式御兽绝学，修为精进一层！",
            pickNpc.name + "在集市与游商论价半日，低价淘得一枚稀世古兽诀！"
          ];
          const deed = deeds[Math.floor(Math.random() * deeds.length)];
          const r = Sim.recordWorldRumor?.(state, D.DOMAINS.find((d) => d.id === pickNpc.domain)?.short || "九州", deed);
          if (r) callbacks?.onNpcDeed?.(r);
        }
      }
    }
  }

  window.WorldV2 = {
    BEAST_BOOKS,
    DAO_MANUALS,
    STORY_CHAPTERS,
    EXPEDITION_DEFS,
    FOG_COLS,
    FOG_ROWS,
    FOG_CELL,
    ensureV2State,
    revealFogAt,
    isPointExplored,
    getExplorationPct,
    nextAvailableChapter,
    resolveStoryChoice,
    toggleManual,
    imprintBook,
    claimLetter,
    generateExpedition,
    startTournament,
    isTournamentOpen,
    tickLivingWorld
  };
})();
