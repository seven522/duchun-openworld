(() => {
  "use strict";

  const D = window.WorldData;
  const Sim = window.WorldSim;

  // ==================== 1. 功法秘籍 & 灵兽打书系统 (20 Build-Defining Manuals!) ====================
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
      short: "感电回蓝", desc: "触发【⚡感电】时回复 +2 灵力，并对所有其他敌方弹射 48% 连锁雷伤！",
      activeSkill: { id: "bk_chain_arc", name: "连锁雷弧", elem: "thunder", mult: 1.75, manaCost: 3, status: "shock", breakArmor: 1, desc: "跃动雷弧裂甲+1，对潮湿目标引发全屏感电链爆！" }
    },
    book_ember_burn: {
      id: "book_ember_burn", name: "《赤阳焚天诀》", icon: "spirit_pill", elem: "thunder", price: 120,
      short: "灼烧暴击", desc: "攻击附加【🔥灼烧】，对灼烧目标暴击率 +30%；配合木招可引爆【🔥焚风爆燃】！",
      activeSkill: { id: "bk_solar_wave", name: "赤阳火浪", elem: "thunder", mult: 1.7, manaCost: 2, status: "burn", desc: "炽浪灼烧敌阵，与木系毒雾触发焚风爆燃！" }
    },
    book_iron_counter: {
      id: "book_iron_counter", name: "《玄岳反震诀》", icon: "rock_core", elem: "earth", price: 115,
      short: "碎冰反震", desc: "土系招式击碎【❄冰封】触发巨额碎冰真伤；受击时反震并回 +1 灵力！",
      activeSkill: { id: "bk_mountain_slam", name: "崩岳碎冰击", elem: "earth", mult: 1.75, manaCost: 2, effect: "shatter", breakArmor: 2, desc: "重击碎甲+2，命中冰封目标触发巨额碎冰爆破！" }
    },
    book_blood_siphon: {
      id: "book_blood_siphon", name: "《青冥噬灵诀》", icon: "heaven_pill", elem: "wood", price: 145,
      short: "绝技吸血", desc: "释放灵力绝技吸取 22% 伤害回复自身气血，并立即推进自身 20% 行动条！",
      activeSkill: { id: "bk_soul_reap", name: "青冥噬魂斩", elem: "spirit", mult: 1.9, manaCost: 3, effect: "siphon", desc: "凌厉灵斩吸取大量气血并加速下次行动！" }
    },
    // V3 New Build-Defining Beast Skill Books (+4 -> 10 total!)
    book_aegis_vow: {
      id: "book_aegis_vow", name: "《不动明王誓》", icon: "stone_plate", elem: "earth", price: 115,
      short: "护主嘲讽", desc: "坦护流核心！被动仇恨大幅提高且受击减伤 18%；主动开【护主嘲讽】硬扛敌方杀招！",
      activeSkill: { id: "bk_aegis_taunt", name: "明王护主", elem: "earth", mult: 1.25, manaCost: 1, effect: "taunt", desc: "自获厚盾并强制【🛡护主嘲讽】6秒，替残血后排承伤！" }
    },
    book_gale_step: {
      id: "book_gale_step", name: "《踏云追风诀》", icon: "pine_pouch", elem: "wood", price: 120,
      short: "压条提速", desc: "速攻控场流核心！普攻顺手压制目标 8% 读条；主动技大幅打退敌方并推进全队！",
      activeSkill: { id: "bk_gale_push", name: "追风断势", elem: "wood", mult: 1.5, manaCost: 2, effect: "push_atb", desc: "疾风压制打退目标 35% 行动条并推进全队 18% 读条！" }
    },
    book_berserk_claw: {
      id: "book_berserk_claw", name: "《血煞狂兽诀》", icon: "fire_hound", elem: "thunder", price: 130,
      short: "残血狂战", desc: "卖血核爆流核心！自身每损失 10% 气血伤害 +6%(最高+48%)；主动技自损 10% 血重创碎甲！",
      activeSkill: { id: "bk_blood_rend", name: "血煞狂裂", elem: "thunder", mult: 2.15, manaCost: 2, effect: "berserk", breakArmor: 1, desc: "自损 10% 当前气血，爆出 2.15× 破甲撕裂重创！" }
    },
    book_spirit_well: {
      id: "book_spirit_well", name: "《聚灵纳元诀》", icon: "water_bead", elem: "water", price: 125,
      short: "回蓝续航", desc: "灵力引擎核心！每当本兽普攻额外 +0.6 灵力；主动技立刻回 +3 灵力并治疗重伤队友！",
      activeSkill: { id: "bk_spirit_spring", name: "纳元灵泉", elem: "water", mult: 1.15, manaCost: 1, effect: "mana_heal", desc: "引灵入泉：立刻回复 +3 灵力并为最危急队友疗伤！" }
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
    },
    // V3 New Build-Defining Dao Manuals (+4 -> 10 total!)
    art_iron_bulwark: {
      id: "art_iron_bulwark", name: "《玄武护道经》", icon: "stone_plate", price: 135,
      tag: "坦护反伤流", desc: "任意队友处于【🛡护主嘲讽】时全队减伤 25%、反震伤害翻倍，护盾上限 +120！"
    },
    art_tempo_blade: {
      id: "art_tempo_blade", name: "《流光逐影录》", icon: "thunder_ring", price: 145,
      tag: "极速破招流", desc: "每次破招打断或碎甲，全队行动条立刻推进 +35%；普攻有 30% 概率额外 +1 灵力！"
    },
    art_blood_covenant: {
      id: "art_blood_covenant", name: "《赤血灵契法》", icon: "heaven_pill", price: 150,
      tag: "残血狂战流", desc: "气血低于 60% 的友方伤害 +35%，每次释放手动指令牌额外吸取 16% 伤害回复气血！"
    },
    art_five_elements: {
      id: "art_five_elements", name: "《五行归元大典》", icon: "dragon_seal", price: 160,
      tag: "五行连携流", desc: "触发任意元素反应后，5秒内下次手动指令牌灵力消耗 -1（最低1点），专克【太古五行灵枢】！"
    }
  };

  // Town Pavilion Stock Mapping (all 20 manuals distributed cleanly across the 5 realms!)
  const TOWN_PAVILION_STOCK = {
    baiyu: { books: ["book_frost_heart", "book_aegis_vow"], manuals: ["art_tide_mirror", "art_iron_bulwark"] },
    xiyan: { books: ["book_ember_burn", "book_iron_counter"], manuals: ["art_shatter_mountain", "art_blood_covenant"] },
    beize: { books: ["book_venom_fang", "book_gale_step"], manuals: ["art_hundred_herbs", "art_tempo_blade"] },
    qilei: { books: ["book_chain_bolt", "book_berserk_claw"], manuals: ["art_thunder_script", "art_beast_bond"] },
    qingming: { books: ["book_blood_siphon", "book_spirit_well"], manuals: ["art_sword_immortal", "art_five_elements"] }
  };

  // ==================== 2. 五大差异化 Boss 机制档案 (True Mechanical Counterplay!) ====================
  const BOSS_MECHS = {
    bubble: {
      id: "bubble", name: "沧浪护盾泡", icon: "💧",
      short: "半血展开水泡护罩（减伤60%并持续回血）",
      counter: "以 ⚡雷系感电 / 引雷符[3] / 破招[1] 击破水泡，触发【电爆破罩】直扣16%血并眩晕！"
    },
    inferno: {
      id: "inferno", name: "焚沙狂怒印", icon: "🔥",
      short: "每次出手叠加炽沙怒印，满3层轰出全队焦土烈焰",
      counter: "用 💧水润[2] / ❄冰封 / 玄冰水网[4] 浇灭炽沙印，击退35%读条并造成爆破伤害！"
    },
    mist: {
      id: "mist", name: "玄雾幻影", icon: "🌫",
      short: "潜入迷雾令普通攻击 55% 闪避失手",
      counter: "施放 手动灵力绝技[Q~Y] / 🔥焚风爆燃 / 破招[1] 吹散玄雾并裂甲2层！"
    },
    reflect: {
      id: "reflect", name: "紫霄反伤剑阵", icon: "⚔",
      short: "开启 4.5 秒剑阵，贪刀直攻会受 28% 剑气反伤",
      counter: "剑阵亮红时忌盲打！先按 [1 护主破盾] 稳住血线，或用 ❄冰封/破招 击碎剑阵！"
    },
    element_shift: {
      id: "element_shift", name: "太古五行灵枢", icon: "🌀",
      short: "每 11 秒切换五行灵枢，吸收同属性伤害",
      counter: "看清头顶灵枢弱点（水弱⚡雷/雷弱🪨土/土弱🌿木/木弱💧水）出对应指令牌轰碎灵枢！"
    }
  };

  // ==================== 3. 难度档位 (Normal vs Hard Decision Tension) ====================
  const DIFFICULTIES = {
    normal: {
      id: "normal", name: "寻常修途", badge: "标准",
      enemyHpMult: 1.0, enemyAtkMult: 1.0, mechCdMult: 1.0, rewardMult: 1.0,
      desc: "标准均衡曲线：体验完整水墨御兽成长、破招连携与五域Boss机制。"
    },
    hard: {
      id: "hard", name: "险途渡劫", badge: "高难·掉宝+35%",
      enemyHpMult: 1.28, enemyAtkMult: 1.22, mechCdMult: 0.82, rewardMult: 1.35,
      desc: "极致博弈模式：敌血+28%、敌攻+22%、Boss机制更凶猛；战斗灵石与真元收益 +35%！"
    }
  };

  // ==================== 4. 五章主线剧情《渡春志》 ====================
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
          outcome: "万兽俯首朝宗！你的御兽威名震彻九州，获赠《青冥噬灵诀》与海量灵石真元！",
          rewards: { stones: 760, qi: 580, book: "book_blood_siphon", items: { heaven_pill: 2 }, npcAff: { npc_feng: 25 } }
        },
        {
          id: "ending_wanderer", label: "【逍遥】不拘宗盟，携挚爱灵兽与知己共游五域山河", karma: "free",
          outcome: "风无尘抚掌大笑：「好一个渡春逍遥客！」赠你全套秘宝与仙丹，五域山河任你纵横！",
          rewards: { stones: 700, qi: 540, manual: "art_five_elements", items: { heaven_pill: 2, mystery_egg: 2 }, npcAff: { npc_feng: 35, npc_bai: 15, npc_shen: 15 } }
        }
      ]
    }
  ];

  // ==================== 5. V3 真随机多分支古迹秘境 + 秘境灵象 + 临时遗物 ====================
  const EXPEDITION_MODS = [
    { id: "mod_mana_surge", name: "灵潮涌动", desc: "全员灵力恢复 +35%，敌方攻击 +12%" },
    { id: "mod_thunder_sky", name: "雷云低垂", desc: "⚡感电反应伤害 +25%，敌方读条 +10%" },
    { id: "mod_shatter_chill", name: "玄冰蚀骨", desc: "破甲虚弱延长至 7 秒，全队入场气血上限 -10%" },
    { id: "mod_fierce_armor", name: "煞气凝甲", desc: "秘境敌方玄甲 +1，但每次碎甲立刻回复 +3 灵力！" },
    { id: "mod_ancient_ward", name: "古阵庇佑", desc: "护盾效果 +35%，每场战后全队额外回血 12%" },
    { id: "mod_greedy_gold", name: "险中求富", desc: "秘境灵石收益 +50%，所有敌怪攻击 +18%" }
  ];

  const EXPEDITION_RELICS = {
    rel_thunder_jade: { id: "rel_thunder_jade", name: "雷纹古佩", desc: "本趟秘境：触发⚡感电或💎碎冰额外回复 +1 灵力！" },
    rel_turtle_shell: { id: "rel_turtle_shell", name: "玄龟残甲", desc: "本趟秘境：每场开战全队直接获得 +95 坚壁护盾！" },
    rel_sword_tassel: { id: "rel_sword_tassel", name: "噬魂剑穗", desc: "本趟秘境：每次施放手动指令牌额外 +12% 怒气且攻 +12%！" },
    rel_armor_awl: { id: "rel_armor_awl", name: "破阵古锥", desc: "本趟秘境：开战瞬间震碎全体敌方 1 层玄甲！" },
    rel_spirit_dew: { id: "rel_spirit_dew", name: "聚灵玉露", desc: "本趟秘境：灵力上限 +2 且恢复速度 +25%！" },
    rel_qingming_seal: { id: "rel_qingming_seal", name: "青冥猎主印", desc: "本趟秘境：对精锐与守关灵主造成 +22% 额外伤害！" }
  };

  const EXPEDITION_DEFS = {
    baiyu: {
      id: "exp_baiyu", town: "baiyu", name: "沉舟古水府", domain: "baiyu_domain", lv: 3, elem: "water",
      desc: "白榆江底沉没百年的御兽水府，每次踏入暗道与灵象皆会变幻。",
      bossName: "水府沧浪妖将", bossSpecies: "frost_carp", bossArt: "frost_carp", bossMech: "bubble",
      rewardBook: "book_frost_heart", rewardManual: "art_tide_mirror", stones: 120, qi: 80
    },
    xiyan: {
      id: "exp_xiyan", town: "xiyan", name: "枯井古盐陵", domain: "xiyan_domain", lv: 7, elem: "earth",
      desc: "西盐荒原底下的古商陵寝，布满流沙机关、祭坛与炎沙领主。",
      bossName: "盐陵赤焰石狮", bossSpecies: "fire_hound", bossArt: "fire_hound", bossMech: "inferno",
      rewardBook: "book_ember_burn", rewardManual: "art_shatter_mountain", stones: 220, qi: 145
    },
    beize: {
      id: "exp_beize", town: "beize", name: "寒雾灵松窟", domain: "beize_domain", lv: 11, elem: "wood",
      desc: "北泽千年古松盘根而成的迷雾石窟，藏有百草毒泉与玄雾鹤尊。",
      bossName: "松窟玄雾鹤尊", bossSpecies: "ink_crane", bossArt: "ink_crane", bossMech: "mist",
      rewardBook: "book_venom_fang", rewardManual: "art_hundred_herbs", stones: 340, qi: 220
    },
    qilei: {
      id: "exp_qilei", town: "qilei", name: "落雷古剑冢", domain: "qilei_domain", lv: 15, elem: "thunder",
      desc: "栖雷仙宗初代弃剑之地，剑阵反伤步步惊心，唯有沉着破招方能登顶。",
      bossName: "剑冢紫霄猿魔", bossSpecies: "thunder_ape", bossArt: "thunder_ape", bossMech: "reflect",
      rewardBook: "book_chain_bolt", rewardManual: "art_thunder_script", stones: 480, qi: 320
    },
    qingming: {
      id: "exp_qingming", town: "qingming", name: "青冥太古祖殿", domain: "qingming_domain", lv: 20, elem: "earth",
      desc: "中央圣域尘封万载的太古御兽祖殿，五行灵枢轮转不息！",
      bossName: "祖殿青冥龙傀", bossSpecies: "abyss_dragon", bossArt: "golem_boss", bossMech: "element_shift",
      rewardBook: "book_blood_siphon", rewardManual: "art_sword_immortal", stones: 720, qi: 480
    }
  };

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function makeRoomNode(id, layer, row, kind, def) {
    const lv = def.lv;
    if (kind === "battle") {
      const names = ["前殿伏兵", "幽廊巡妖", "残壁兽巢", "古阵守灵"];
      return {
        id, layer, row, kind, name: pickRandom(names),
        desc: "一队躁动的古迹守兽挡在石阶前，击败它们夺取灵石与秘符！",
        enemyName: def.name + "·巡殿妖兽", level: Math.max(1, lv - 1 + (layer >= 2 ? 1 : 0)), elem: def.elem,
        cleared: false, next: []
      };
    }
    if (kind === "elite") {
      return {
        id, layer, row, kind, name: "凶煞精锐守将",
        desc: "煞气缠身的秘境精锐！战力凶险，但击败必爆【秘境古遗物】与高额灵石！",
        enemyName: def.name + "·凶煞精锐", level: lv + 1, elem: def.elem, isElite: true,
        cleared: false, next: []
      };
    }
    if (kind === "puzzle") {
      return {
        id, layer, row, kind, name: "五行锁灵机关",
        desc: "刻着古老五行纹路的巨石闸门。队中带对应属性兽可无伤巧解夺兽诀，亦可强行破闸！",
        reqElem: def.elem, cleared: false, next: []
      };
    }
    if (kind === "cursed_altar") {
      return {
        id, layer, row, kind, name: "太古血祭坛",
        desc: "渗出金墨灵雾的残破古坛。是否以全队 25% 气血为祭，换取一件强力【秘境遗物】？",
        cleared: false, next: []
      };
    }
    if (kind === "trap_vault") {
      return {
        id, layer, row, kind, name: "机关藏宝暗库",
        desc: "石壁布满机簧毒箭，但最深处闪着灵石与古诀微光。贪入深处搏大奖，还是稳取外层？",
        cleared: false, next: []
      };
    }
    if (kind === "mimic_chest") {
      return {
        id, layer, row, kind, name: "朱漆无主古匣",
        desc: "一尊布满符印的朱漆秘匣。可能是前辈遗宝，也可能潜伏着凶戾【拟态匣妖】！",
        level: lv, elem: def.elem, cleared: false, next: []
      };
    }
    if (kind === "shrine") {
      return {
        id, layer, row, kind, name: "前辈残魂道碑",
        desc: "一缕古修残魂盘坐石台。虔诚拜谒可得护身遗物；迎战残魂试炼则可赢取秘宝与真元！",
        level: lv, elem: def.elem, cleared: false, next: []
      };
    }
    if (kind === "stele") {
      return {
        id, layer, row, kind, name: "残破古功法碑",
        desc: "半截泛着微光的青石古碑，深读可悟兽诀但伤神耗血，浅拓则稳赚真元与灵石。",
        cleared: false, next: []
      };
    }
    if (kind === "spring") {
      return {
        id, layer, row, kind, name: "清心灵泉",
        desc: "一泓温润灵泉——抉择：饮泉回满全队气血，或以泉淬炼锋芒（本趟攻+20%但只微回血）！",
        cleared: false, next: []
      };
    }
    return {
      id, layer, row, kind: "merchant", name: "秘境行脚鬼商",
      desc: "背着大铜炉的神秘游商，低价售卖秘籍残卷、秘境遗物与保命灵丹！",
      cleared: false, next: []
    };
  }

  function generateExpedition(state, townId) {
    ensureV2State(state);
    const def = EXPEDITION_DEFS[townId] || EXPEDITION_DEFS.baiyu;
    const lv = def.lv;
    state.expRunCount = (state.expRunCount || 0) + 1;
    const mod = pickRandom(EXPEDITION_MODS);

    // True Procedural 5-Layer Branching Graph (8~9 nodes, randomized topology & rooms every run!)
    const l1Pool = ["battle", "puzzle", "trap_vault", "mimic_chest"].sort(() => Math.random() - 0.5);
    const l2Pool = ["stele", "cursed_altar", "merchant", "elite", "shrine", "battle"].sort(() => Math.random() - 0.5);
    const l3Pool = ["spring", "elite", "merchant", "cursed_altar"].sort(() => Math.random() - 0.5);
    // Ensure Layer 3 always offers at least 1 recovery/utility node ("spring" or "merchant") vs 1 high-risk node!
    const l3Kinds = [Math.random() < 0.72 ? "spring" : "merchant", l3Pool.find((k) => k !== "spring" && k !== "merchant") || "elite"];
    if (Math.random() < 0.5) l3Kinds.reverse();

    const n0 = {
      id: "n0", layer: 0, row: 1, kind: "entry", name: "秘境入口",
      desc: "水墨石门开启，感应到本趟灵象【" + mod.name + "】：" + mod.desc,
      cleared: true, next: ["n1", "n2"]
    };
    const n1 = makeRoomNode("n1", 1, 0, l1Pool[0], def);
    const n2 = makeRoomNode("n2", 1, 2, l1Pool[1], def);
    const n3 = makeRoomNode("n3", 2, 0, l2Pool[0], def);
    const n4 = makeRoomNode("n4", 2, 1, l2Pool[1], def);
    const n5 = makeRoomNode("n5", 2, 2, l2Pool[2], def);
    const n6 = makeRoomNode("n6", 3, 0, l3Kinds[0], def);
    const n7 = makeRoomNode("n7", 3, 2, l3Kinds[1], def);
    const mech = BOSS_MECHS[def.bossMech] || null;
    const n8 = {
      id: "n8", layer: 4, row: 1, kind: "boss", name: def.bossName,
      desc: "守关灵主【" + def.bossName + "】！" + (mech ? " 机制「" + mech.name + "」：" + mech.counter : ""),
      enemyName: def.bossName, speciesId: def.bossSpecies, art: def.bossArt, bossMech: def.bossMech,
      level: lv + 1, elem: def.elem, cleared: false, next: []
    };

    // Randomize valid forward edges while guaranteeing full reachability!
    n1.next = Math.random() < 0.5 ? ["n3", "n4"] : ["n3", "n4", "n5"].slice(0, 2);
    n2.next = Math.random() < 0.5 ? ["n4", "n5"] : ["n3", "n5"];
    n3.next = Math.random() < 0.6 ? ["n6"] : ["n6", "n7"];
    n4.next = ["n6", "n7"];
    n5.next = Math.random() < 0.6 ? ["n7"] : ["n6", "n7"];
    n6.next = ["n8"];
    n7.next = ["n8"];

    const nodes = [n0, n1, n2, n3, n4, n5, n6, n7, n8];
    state.activeExpedition = {
      runNo: state.expRunCount,
      defId: def.id,
      townId: def.town,
      name: def.name,
      lv,
      elem: def.elem,
      mod,
      relics: [],
      currentNodeId: "n0",
      buffAtk: 1,
      log: ["第 " + state.expRunCount + " 次踏入「" + def.name + "」 · 灵象【" + mod.name + "】(" + mod.desc + ")"],
      nodes,
      finished: false
    };
    return state.activeExpedition;
  }

  function grantExpeditionRelic(exp) {
    if (!exp) return null;
    exp.relics ||= [];
    const avail = Object.keys(EXPEDITION_RELICS).filter((id) => !exp.relics.includes(id));
    if (!avail.length) return null;
    const pick = pickRandom(avail);
    exp.relics.push(pick);
    return EXPEDITION_RELICS[pick];
  }

  // ==================== 6. 开局前 15 分钟渐进式心流「启灵五步」 ====================
  const ONBOARDING_STEPS = [
    {
      id: "ob_story", num: 1, title: "步一 · 白榆初遇",
      goal: "启幕第一章《白榆潮信》，抉择盗丹案获首本秘籍",
      action: "story", btnLabel: "开启第一章",
      check: (s) => !!s.story?.completed?.ch1,
      rewardText: "灵石+20 · 引雷符×1",
      grant: (s) => { s.stones += 20; Sim.addItem(s, "thunder_talisman", 1); }
    },
    {
      id: "ob_battle", num: 2, title: "步二 · 破招试锋",
      goal: "野外赢下首场斗法，体验灵力绝技[Q]与红条破招[1]",
      action: "wild", btnLabel: "寻敌实战",
      check: (s) => (s.stats?.kills || 0) >= 1 || (s.stats?.captures || 0) >= 1,
      rewardText: "灵石+25 · 收兽符×1",
      grant: (s) => { s.stones += 25; Sim.addItem(s, "capture_seal", 1); }
    },
    {
      id: "ob_capture", num: 3, title: "步三 · 结契第二兽",
      goal: "压低野兽气血按[6]收服第2只灵兽，解锁双兽阵法",
      action: "wild", btnLabel: "寻兽收服",
      check: (s) => (s.beasts?.length || 0) >= 2,
      rewardText: "鲜鱼肉×3 · 聚灵兽丸×1",
      grant: (s) => { Sim.addItem(s, "fish", 3); Sim.addItem(s, "spirit_pill", 1); }
    },
    {
      id: "ob_evolve", num: 4, title: "步四 · 启灵进化与打书",
      goal: "在「灵兽」面板进化二阶，并铭刻兽诀或装备功法",
      action: "beasts", btnLabel: "灵兽养成",
      check: (s) => s.beasts.some((b) => (b.tier || 1) >= 2) && ((s.equippedManuals?.length || 0) >= 1 || s.beasts.some((b) => (b.books?.length || 0) >= 1)),
      rewardText: "寒玉藻×2 · 雷砂×2",
      grant: (s) => { Sim.addItem(s, "cold_algae", 2); Sim.addItem(s, "thunder_sand", 2); }
    },
    {
      id: "ob_expedition", num: 5, title: "步五 · 初破沉舟古水府",
      goal: "入白榆渡探险随机秘境，用雷/破招击破水府领主",
      action: "expedition_baiyu", btnLabel: "进古水府",
      check: (s) => (s.expeditionsCleared?.baiyu || 0) >= 1 || (s.realm || 1) >= 2,
      rewardText: "灵石+80 · 引雷符×2 · 冰水网×2",
      grant: (s) => { s.stones += 80; Sim.addItem(s, "thunder_talisman", 2); Sim.addItem(s, "frost_net", 2); }
    }
  ];

  function checkOnboardingProgress(state) {
    ensureV2State(state);
    const ob = state.onboarding;
    if (ob.skipped || ob.finished) return [];
    const newlyDone = [];
    for (const st of ONBOARDING_STEPS) {
      if (ob.done[st.id]) continue;
      if (st.check(state)) {
        ob.done[st.id] = true;
        st.grant(state);
        newlyDone.push(st);
        Sim.addLog(state, "✦【启灵五步完成】" + st.title + "！获心流赏赐：" + st.rewardText);
      }
    }
    if (ONBOARDING_STEPS.every((st) => ob.done[st.id])) {
      ob.finished = true;
      Sim.addLog(state, "✦【初窥御兽大道】启灵五步圆满！五域大世界已全面为你敞开！");
    }
    return newlyDone;
  }

  function getOnboardingCurrent(state) {
    ensureV2State(state);
    const ob = state.onboarding;
    if (ob.skipped || ob.finished) return null;
    const doneCount = ONBOARDING_STEPS.filter((st) => ob.done[st.id]).length;
    const cur = ONBOARDING_STEPS.find((st) => !ob.done[st.id]) || null;
    return cur ? { step: cur, doneCount, total: ONBOARDING_STEPS.length } : null;
  }

  // ==================== 7. 3 槽多存档系统 (Safe, Backward-Compatible!) ====================
  const SLOT_PREFIX = "duchun.v3.slot.";

  function listSaveSlots() {
    const out = [];
    for (let i = 1; i <= 3; i++) {
      try {
        const raw = localStorage.getItem(SLOT_PREFIX + i);
        if (!raw) {
          out.push({ slot: i, empty: true });
        } else {
          const parsed = JSON.parse(raw);
          const s = parsed.state || parsed;
          const realmName = D.REALMS?.[s.realm || 1]?.name || "炼气初期";
          out.push({
            slot: i,
            empty: false,
            savedAt: parsed.savedAt || "",
            originName: s.originName || "白榆渡短工",
            realmName,
            difficulty: s.difficulty || "normal",
            stones: s.stones || 0,
            beastCount: (s.beasts || []).length,
            explorePct: typeof s.fogGrid === "string" ? getExplorationPct(s) : 0
          });
        }
      } catch {
        out.push({ slot: i, empty: true });
      }
    }
    return out;
  }

  function saveToSlot(state, slotNum) {
    if (slotNum < 1 || slotNum > 3) return { ok: false, text: "无效档位。" };
    try {
      state.saveSlot = slotNum;
      const now = new Date();
      const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      localStorage.setItem(SLOT_PREFIX + slotNum, JSON.stringify({ savedAt: stamp, state }));
      Sim.save(state);
      return { ok: true, text: `✦ 已保存至【存档槽 ${slotNum}】(${stamp})！` };
    } catch {
      return { ok: false, text: "浏览器存储空间不足，存档失败。" };
    }
  }

  function loadFromSlot(slotNum) {
    if (slotNum < 1 || slotNum > 3) return null;
    try {
      const raw = localStorage.getItem(SLOT_PREFIX + slotNum);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const s = parsed.state || parsed;
      if (!s || !s.player) return null;
      if (Array.isArray(s.beasts)) s.beasts.forEach(Sim.ensureBeastSchema);
      ensureV2State(s);
      s.saveSlot = slotNum;
      Sim.save(s);
      return s;
    } catch {
      return null;
    }
  }

  function deleteSaveSlot(slotNum) {
    try {
      localStorage.removeItem(SLOT_PREFIX + slotNum);
      return { ok: true, text: `已清空存档槽 ${slotNum}。` };
    } catch {
      return { ok: false, text: "清空失败。" };
    }
  }

  // ==================== 8. 定期盛事：五域御兽大比 ====================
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

  // ==================== 9. 探索战争迷雾网格 (72 × 48) ====================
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
    if (!state || typeof state.fogGrid !== "string") return 0;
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

  // ==================== 10. NPC 自主江湖演化 & 飞剑传书 ====================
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

  // ==================== 11. 状态初始化 & 兼容迁移 ====================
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
      revealFogAt(state, 740, 1800, 310);
      if (state.player) revealFogAt(state, state.player.x, state.player.y, 280);
    }
    if (!Array.isArray(state.letters)) {
      state.letters = [{
        uid: "lt_welcome",
        npcId: "npc_bai",
        title: "白榆渡启程手札",
        body: "道友初入渡春大世界！灵兽坊陶娘正有沉舟古渡要事相商（可循「启灵五步」开启第一章）。斗法时留意敌方头顶【锁定意图】，前排可开护主嘲讽，攒灵力按 [Q~Y] 打出元素连携！",
        giftItem: "fish", giftQty: 2, stones: 25,
        replyLabel: "收下嘱托，启程渡春 (+10好感)",
        read: false, claimed: false
      }];
    }
    if (typeof state.npcSimTimer !== "number") state.npcSimTimer = 18;
    if (typeof state.tournamentsWon !== "number") state.tournamentsWon = 0;
    if (typeof state.lastTournamentYear !== "number") state.lastTournamentYear = 0;
    if (!state.expeditionsCleared || typeof state.expeditionsCleared !== "object") state.expeditionsCleared = {};
    if (typeof state.expRunCount !== "number") state.expRunCount = 0;
    if (!state.difficulty || !DIFFICULTIES[state.difficulty]) state.difficulty = "normal";
    if (typeof state.saveSlot !== "number") state.saveSlot = 1;
    if (!state.onboarding || typeof state.onboarding !== "object") {
      state.onboarding = { done: {}, skipped: false, finished: (state.realm || 1) >= 2 };
    }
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
    return ((ck.year >= 2 && ck.year % 2 === 0) || (state.realm || 1) >= 2) && state.lastTournamentYear < ck.year;
  }

  function tickLivingWorld(state, dt, callbacks = {}) {
    ensureV2State(state);
    if (state.speed <= 0) return;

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
          const tmpl = LETTER_POOL.find((x) => x.npcId === pickNpc.id) || LETTER_POOL[0];
          const newLt = { ...tmpl, uid: "lt_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 999), read: false, claimed: false };
          state.letters.unshift(newLt);
          if (state.letters.length > 14) state.letters.length = 14;
          const lMsg = "✉ 收到「" + pickNpc.name + "」寄来的飞剑传书：" + newLt.title;
          Sim.addLog(state, lMsg);
          callbacks?.onLetter?.(newLt, lMsg);
        } else {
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
    TOWN_PAVILION_STOCK,
    BOSS_MECHS,
    DIFFICULTIES,
    STORY_CHAPTERS,
    EXPEDITION_MODS,
    EXPEDITION_RELICS,
    EXPEDITION_DEFS,
    ONBOARDING_STEPS,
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
    grantExpeditionRelic,
    checkOnboardingProgress,
    getOnboardingCurrent,
    listSaveSlots,
    saveToSlot,
    loadFromSlot,
    deleteSaveSlot,
    startTournament,
    isTournamentOpen,
    tickLivingWorld
  };
})();
