(() => {
  "use strict";

  const SEASONS = [
    { id: "spring", name: "春汛", desc: "春水涨渡，犁江鼋溯河寻旧巢，渡口水草丰茂、粮船紧俏。", priceMod: { cold_algae: 0.85, fish: 0.8, thunder_sand: 1.2, salt_brick: 1.15 } },
    { id: "thunder", name: "雷季", desc: "栖雷岭雷云密布，鹿群踏碎石壳，雷砂涌出山集，水囊紧缺。", priceMod: { thunder_sand: 0.72, water_skin: 1.35, herb_dew: 1.15, rock_core: 0.9 } },
    { id: "drought", name: "旱秋", desc: "西盐道甜水井枯，商队高价收水与灵露，旧河浅滩暗藏遗卵。", priceMod: { water_skin: 1.5, herb_dew: 1.35, salt_brick: 0.75, dry_grass: 1.2 } },
    { id: "winter", name: "寒冬", desc: "北泽薄冰初结，古巢藏宝浮现，灵兽食量见涨，鲜肉价贵。", priceMod: { fish: 1.35, cold_algae: 1.3, thunder_sand: 1.25, rock_core: 1.15 } }
  ];

  const REALMS = [
    { level: 0, name: "凡胎未入道", qiReq: 30, slots: 1, perk: "可先与幼兽同行，修满气机方可正式立契。" },
    { level: 1, name: "炼气一层", qiReq: 70, slots: 2, perk: "正式立契，解锁【借感声呐】与第二契约位。" },
    { level: 2, name: "炼气三层", qiReq: 130, slots: 2, perk: "御兽空间成型，可移栽灵材改造地脉水土。" },
    { level: 3, name: "炼气六层", qiReq: 210, slots: 3, perk: "临场【互渡真气】，斗法可替灵兽续气破甲，契约位增至三。" },
    { level: 4, name: "炼气九层", qiReq: 320, slots: 3, perk: "真元圆融，可借本命兽破境契机冲击筑基。" },
    { level: 5, name: "筑基初期", qiReq: 999, slots: 4, perk: "解锁【人兽合体】神通，名震四地，自由开宗或远游。" }
  ];

  const ITEMS = {
    dry_grass: { id: "dry_grass", name: "干蒲草", cat: "material", basePrice: 4, elem: "wood", desc: "白榆渡岸边蒲草。拖进河水可浸湿试底流，也可安抚水兽。" },
    wet_grass: { id: "wet_grass", name: "湿蒲草", cat: "material", basePrice: 5, elem: "water", desc: "浸透河水的沉草，拖到暗流或废井可测深水与地下暗脉。" },
    fish: { id: "fish", name: "鲜鱼肉", cat: "food", basePrice: 8, elem: "water", desc: "肥嫩河鱼。水属灵兽与幼兽最爱的口粮，驯兽抛食极佳。" },
    water_skin: { id: "water_skin", name: "清水囊", cat: "tool", basePrice: 7, elem: "water", desc: "装满甜水的牛皮囊。旱道高价货；战盘里可泼湿地形引连锁。" },
    thunder_sand: { id: "thunder_sand", name: "雷砂", cat: "material", basePrice: 16, elem: "thunder", desc: "栖雷岭鹿群踏碎的蓄雷石砂。喂兽诱雷变、改空间地脉、斗法引雷皆可。" },
    cold_algae: { id: "cold_algae", name: "寒玉藻", cat: "material", basePrice: 18, elem: "water", desc: "北泽深水寒藻。极佳的水系进阶灵材，亦能医治灼伤与燥热。" },
    herb_dew: { id: "herb_dew", name: "百草灵露", cat: "food", basePrice: 22, elem: "wood", desc: "陶娘秘制灵露。稳息疗伤、催化药灵演化，高价俏货。" },
    rock_core: { id: "rock_core", name: "岩心石", cat: "material", basePrice: 15, elem: "earth", desc: "沉实灵石髓。岩土类灵兽进阶必备，移栽入空间可厚土稳基。" },
    salt_brick: { id: "salt_brick", name: "粗盐砖", cat: "trade", basePrice: 12, elem: "earth", desc: "西盐道盐场压制的硬盐砖。运往白榆渡或北泽能赚一笔差价。" },
    storage_pouch: { id: "storage_pouch", name: "旧储物袋", cat: "special", basePrice: 28, elem: "none", desc: "三尺见方的旧储物袋。贪财囤宝的松叶灵鼠见了走不动道。" },
    mystery_egg: { id: "mystery_egg", name: "裂纹兽卵", cat: "egg", basePrice: 42, elem: "earth", desc: "带着一道淡金斜裂纹的沉重兽卵。拖进【御兽空间】并共息温养即可破壳！" },
    evo_scroll: { id: "evo_scroll", name: "残缺演化玉简", cat: "special", basePrice: 30, elem: "none", desc: "前人留下的育兽心得。拖到任意灵兽身上，即可窥见它的隐藏演化脉络！" },
    sect_pass: { id: "sect_pass", name: "栖雷外门青帖", cat: "special", basePrice: 36, elem: "thunder", desc: "栖雷岭外门招试帖子。带它去栖雷岭石脊可参加宗门试炼斗法。" },
    boat_deed: { id: "boat_deed", name: "白榆合伙船契", cat: "special", basePrice: 55, elem: "water", desc: "署着你与阿棠名字的半份船契：跨水路免体力，每换季自动分红灵石。" },
    breath_manual: { id: "breath_manual", name: "水兽调息录", cat: "special", basePrice: 26, elem: "wood", desc: "陶娘手抄秘法。拖给自己/空间研读后，共息同步更稳、稳息效果倍增。" },
    thunder_talisman: { id: "thunder_talisman", name: "引雷符", cat: "crafted", basePrice: 24, elem: "thunder", desc: "【炼制符箓】战盘里直接劈落 24 伤并令敌方与邻格转为蓄雷！也可高价售卖。" },
    frost_net: { id: "frost_net", name: "玄冰水网", cat: "crafted", basePrice: 26, elem: "water", desc: "【炼制符箓】战盘里令敌方僵直一回合伤害归零，并将地形化为深湿！" },
    spirit_pill: { id: "spirit_pill", name: "聚灵兽丸", cat: "crafted", basePrice: 32, elem: "wood", desc: "【炼制灵丹】拖给灵兽：熟练 +30、亲密 +20、气血回满，极速催熟进化！" },
    break_elixir: { id: "break_elixir", name: "破境固元丹", cat: "crafted", basePrice: 38, elem: "earth", desc: "【炼制灵丹】拖入御兽空间或自服：立增 +45 真元、体力回满，直冲瓶颈！" },
    jerky_bait: { id: "jerky_bait", name: "灵草兽肉干", cat: "crafted", basePrice: 14, elem: "wood", desc: "【炼制神饵】驯兽抛食百搭极品，对任何野生灵兽皆大降戒心并拉近两步！" },
    dual_dew: { id: "dual_dew", name: "水雷双息露", cat: "crafted", basePrice: 40, elem: "thunder", desc: "【炼制异变液】拖给灵兽：同时暴涨水+24与雷+24灵机，直接领悟第二招！" },
    secret_map: { id: "secret_map", name: "青冥秘境残图", cat: "special", basePrice: 40, elem: "wood", desc: "北泽墨婆婆珍藏的古兽遗迹残图。持有它即可在山河卷解锁第 5 地域【青冥古秘境】！" },
    fox_incense: { id: "fox_incense", name: "月狐引香", cat: "tool", basePrice: 24, elem: "wood", desc: "淡银冷香。驯服罕见的月印异变狐与如意小金蛇时奇效惊人。" },
    heaven_pill: { id: "heaven_pill", name: "天品洗髓丹", cat: "crafted", basePrice: 68, elem: "earth", desc: "青冥秘境镇坛至宝！服下立增 +85 真元、全队气血与攻击永久提升！" }
  };

  const ALCHEMY_RECIPES = [
    { inputs: ["thunder_sand", "dry_grass"], output: "thunder_talisman", title: "绘成【引雷符】！", desc: "雷砂磨粉敷在干蒲草脉络上，符成瞬间迸出一缕白电！" },
    { inputs: ["cold_algae", "water_skin"], output: "frost_net", title: "炼成【玄冰水网】！", desc: "寒玉藻浸入清甜水囊凝作冷雾丝网，战盘里一撒即可冻锁强敌！" },
    { inputs: ["herb_dew", "fish"], output: "spirit_pill", title: "搓成【聚灵兽丸】！", desc: "药香裹着鲜鱼精气凝作温润灵丸，喂给灵兽能令其突飞猛进！" },
    { inputs: ["rock_core", "herb_dew"], output: "break_elixir", title: "炼成【破境固元丹】！", desc: "岩心厚重灵髓与百草灵露相融，丹香四溢，正是冲关良药！" },
    { inputs: ["salt_brick", "fish"], output: "jerky_bait", title: "制成【灵草兽肉干】！", desc: "粗盐腌透鲜鱼肉，耐放诱兽，山野万兽闻着都走不动道！" },
    { inputs: ["salt_brick", "dry_grass"], output: "jerky_bait", title: "制成【灵草兽肉干】！", desc: "盐霜炙干草香，制成百搭驯兽干饵！" },
    { inputs: ["thunder_sand", "cold_algae"], output: "dual_dew", title: "合出【水雷双息露】！", desc: "寒藻压住狂暴雷砂，竟融成一滴银蓝双辉的罕见异变灵液！" }
  ];

  const EXTRA_SKILLS = {
    xi_otter: [
      { id: "xi_ambush", name: "潜渊奇袭", elem: "water", power: 18, unlockMastery: 25, desc: "借水雾绕后突袭，无视护盾直击要害！" },
      { id: "xi_guard", name: "回流护主", elem: "water", power: 10, unlockMastery: 45, desc: "击伤敌方的同时卷起水幕，为修士叠 +14 护盾！" }
    ],
    rock_turtle: [
      { id: "turtle_quake", name: "震砂裂地", elem: "earth", power: 17, unlockMastery: 25, desc: "震裂敌方脚下地形并令其下击伤害降低。" },
      { id: "turtle_shell", name: "玄甲反震", elem: "earth", power: 11, unlockMastery: 45, desc: "替全队加 +16 厚甲护盾并反震敌方！" }
    ],
    thunder_deer: [
      { id: "deer_arc", name: "裂角电弧", elem: "thunder", power: 20, unlockMastery: 25, desc: "断角虚影劈出穿透电弧，在蓄雷/湿润格额外暴击！" },
      { id: "deer_sprint", name: "雷影腾挪", elem: "thunder", power: 14, unlockMastery: 45, desc: "疾雷突刺并助修士回复气血 +8、护盾 +8。" }
    ],
    pine_squirrel: [
      { id: "sq_steal", name: "探囊取石", elem: "wood", power: 15, unlockMastery: 25, desc: "松针扰敌顺手偷走对方 8 枚灵石！" },
      { id: "sq_flurry", name: "千叶连射", elem: "wood", power: 21, unlockMastery: 45, desc: "高连击松针齐发，并替己方回气血 +8。" }
    ],
    river_yuan: [
      { id: "yuan_tide", name: "回潮压境", elem: "water", power: 19, unlockMastery: 25, desc: "掀翻河浪将敌方格强行转为湿润！" }
    ],
    salt_camel: [
      { id: "camel_oasis", name: "甘泉吐息", elem: "water", power: 14, unlockMastery: 25, desc: "润湿地形并替全队回复 +12 气血！" }
    ],
    fire_hound: [
      { id: "hound_blaze", name: "爆焰扑杀", elem: "thunder", power: 21, unlockMastery: 25, desc: "火牙燃爆干草/蓄雷地形，打出毁灭性暴击！" },
      { id: "hound_howl", name: "炽焰震慑", elem: "thunder", power: 14, unlockMastery: 45, desc: "狂吼震慑敌方令其伤害减半，并为己方加 +10 护盾。" }
    ],
    mist_fox: [
      { id: "fox_mirror", name: "月影迷踪", elem: "water", power: 16, unlockMastery: 25, desc: "幻雾绕身令敌方攻势落空减半，同时偷吸 10 点气血！" },
      { id: "fox_soul", name: "霜月噬魂", elem: "water", power: 23, unlockMastery: 45, desc: "高额寒月穿透冲击，令敌格转湿并大回真元气血！" }
    ],
    gold_snake: [
      { id: "snake_wing", name: "金翅掠空", elem: "thunder", power: 20, unlockMastery: 25, desc: "展开虚幻金翅疾斩，在蓄雷/湿润格额外破甲！" },
      { id: "snake_sync", name: "本命合鸣", elem: "earth", power: 16, unlockMastery: 45, desc: "与修士真元共振，全队回血 +10、护盾 +14！" }
    ]
  };

  const BOUNTY_TEMPLATES = [
    { id: "b_baiyu_fish", region: "baiyu", title: "灵兽坊急收鲜鱼", desc: "陶娘后院新收了几只水兽，急缺 2 份「鲜鱼肉」。", reqItem: "fish", reqCount: 2, rewardStones: 28, rewardQi: 10 },
    { id: "b_baiyu_croc", region: "baiyu", title: "清剿抢滩野水鳄", desc: "渡口粮船被野水鳄撞裂船舷，船行悬赏清剿这头恶妖！", reqCombat: true, rewardStones: 32, rewardQi: 16 },
    { id: "b_qilei_sand", region: "qilei", title: "山门外院收雷砂", desc: "栖雷外门炼器房急收 2 份「雷砂」，出价公道。", reqItem: "thunder_sand", reqCount: 2, rewardStones: 44, rewardQi: 14 },
    { id: "b_qilei_duel", region: "qilei", title: "石脊试招切磋榜", desc: "外门剑修悬赏能破他雷隼快攻的散修御兽师！", reqCombat: true, rewardStones: 40, rewardQi: 20 },
    { id: "b_xiyan_water", region: "xiyan", title: "商队重金求甜水", desc: "赶路盐队断水在即，重金悬赏 2 份「清水囊」！", reqItem: "water_skin", reqCount: 2, rewardStones: 36, rewardQi: 10 },
    { id: "b_xiyan_bandit", region: "xiyan", title: "平荡枯井劫道贼", desc: "商盟悬赏清剿盘踞西盐道的赤牙犬散修！", reqCombat: true, rewardStones: 38, rewardQi: 18 },
    { id: "b_beize_salt", region: "beize", title: "北泽泽民换粗盐", desc: "北泽深雾缺盐，泽民愿以高价和灵露换 2 份「粗盐砖」。", reqItem: "salt_brick", reqCount: 2, rewardStones: 38, rewardItem: "herb_dew", rewardQi: 12 },
    { id: "b_beize_snake", region: "beize", title: "击退护巢寒泽巨蛇", desc: "巨蛇挡住寒玉浅滩采藻路，泽民凑资悬赏高人出手！", reqCombat: true, rewardStones: 48, rewardItem: "cold_algae", rewardQi: 22 },
    { id: "b_qingming_boss", region: "qingming", title: "破阵镇坛上古傀儡", desc: "击败守在青冥祖碑前的镇坛古傀儡，夺取天品洗髓丹与秘境奇宝！", reqCombat: true, rewardStones: 80, rewardItem: "heaven_pill", rewardQi: 45 }
  ];

  const BEAST_SPECIES = {
    xi_otter: {
      speciesId: "xi_otter",
      name: "汐纹狸",
      defaultMark: "左耳缺了一角",
      elem: "water",
      artKey: "shop",
      rhythm: { speed: 1.55, shape: "tide", label: "潮汐绵长" },
      personality: "机警恋水，认准了人便会悄悄替你护背",
      favFood: ["fish", "cold_algae"],
      baseStats: { hp: 46, atk: 11, spd: 12 },
      skill: { name: "汐浪推击", elem: "water", power: 13, desc: "借水势冲击并击退目标；在湿润/急流格威力大增。" },
      evos: [
        { id: "river_dragon_otter", name: "溯江蛟狸", reqElem: "water", reqTendency: 45, reqMastery: 35, bonusHp: 26, bonusAtk: 9,
          skill: { name: "怒涛破浪", elem: "water", power: 22, desc: "掀动暗流贯穿地形，令目标所在格湿润并重创。" },
          flavor: "墨毛化出暗银鳞纹，尾尖月牙鳍拉长如蛟翼，惟独左耳那处缺角依旧清清楚楚。" },
        { id: "thunder_xi", name: "惊雷汐兽", reqElem: "thunder", reqTendency: 40, reqMastery: 30, bonusHp: 20, bonusAtk: 13,
          skill: { name: "水雷奔涌", elem: "thunder", power: 24, desc: "引电弧顺水漫延，若敌方处湿润格触发爆裂感电！" },
          flavor: "吞下雷砂熬过震荡，它肩上三道银纹转成劈啪跳动的白金电弧，左耳缺口处总缠着一缕细电。" },
        { id: "herb_tide_otter", name: "灵潮药狸", reqElem: "wood", reqTendency: 40, reqMastery: 30, bonusHp: 30, bonusAtk: 8,
          skill: { name: "清潮愈息", elem: "wood", power: 18, desc: "以灵潮冲敌的同时回护人兽气血，驱散反噬。" },
          flavor: "周身泛起清冽水薄荷香，三道银纹温和如月华，连宗门药堂见了都要礼让三分。" }
      ]
    },
    rock_turtle: {
      speciesId: "rock_turtle",
      name: "岩土龟",
      defaultMark: "背甲一道斜裂纹",
      elem: "earth",
      artKey: "yard",
      rhythm: { speed: 1.05, shape: "bell", label: "沉缓如钟" },
      personality: "性沉耐打，吃起岩心石像嚼豆子",
      favFood: ["rock_core", "herb_dew"],
      baseStats: { hp: 64, atk: 10, spd: 6 },
      skill: { name: "厚土顶撞", elem: "earth", power: 12, desc: "重击并替自己叠起石甲护盾，硬抗强招。" },
      evos: [
        { id: "mountain_turtle", name: "镇岳玄龟", reqElem: "earth", reqTendency: 45, reqMastery: 30, bonusHp: 42, bonusAtk: 10,
          skill: { name: "山岳压阵", elem: "earth", power: 22, desc: "震裂邻近地形并生成厚重玄甲，几乎不动如山。" },
          flavor: "原本掌心大的龟甲厚重如青石碑，那道出壳时的斜裂纹如今泛着古铜灵光。" },
        { id: "isle_turtle", name: "背洲灵龟", reqElem: "water", reqTendency: 40, reqMastery: 30, bonusHp: 34, bonusAtk: 11,
          skill: { name: "浮洲引潮", elem: "water", power: 20, desc: "引动暗水托起己方并冲散敌方站位。" },
          flavor: "龟背上竟长出一丛随水摇曳的青苔灵草，斜裂纹里渗出润泽水气。" }
      ]
    },
    thunder_deer: {
      speciesId: "thunder_deer",
      name: "断角雷鹿",
      defaultMark: "左角齐根断了半截",
      elem: "thunder",
      artKey: "thunder_deer",
      rhythm: { speed: 2.15, shape: "spark", label: "急促带顿" },
      personality: "孤傲矫健，对雷云与高处有天生直觉",
      favFood: ["thunder_sand", "dry_grass"],
      baseStats: { hp: 48, atk: 14, spd: 16 },
      skill: { name: "踏雷闪蹄", elem: "thunder", power: 15, desc: "疾步突刺并落下一道细雷，命中湿润或蓄雷格触发连锁感电！" },
      evos: [
        { id: "sky_thunder_lord", name: "踏霄雷君", reqElem: "thunder", reqTendency: 45, reqMastery: 35, bonusHp: 24, bonusAtk: 16,
          skill: { name: "九霄雷落", elem: "thunder", power: 27, desc: "引动高空落雷直劈目标及蓄雷格，威势惊人。" },
          flavor: "四蹄悬空半寸踏着白电，那截断掉的左角顶端凝出了一道虚幻银雷角影。" },
        { id: "azure_deer", name: "青雷灵鹿", reqElem: "wood", reqTendency: 40, reqMastery: 30, bonusHp: 28, bonusAtk: 12,
          skill: { name: "春雷生息", elem: "wood", power: 21, desc: "春雷惊蛰，震慑强敌的同时为修士反哺真元。" },
          flavor: "断角裂口竟抽出两片翡翠般的嫩叶，电光温润不再暴烈。" }
      ]
    },
    pine_squirrel: {
      speciesId: "pine_squirrel",
      name: "松叶灵鼠",
      defaultMark: "尾尖一撮雪毛",
      elem: "wood",
      artKey: "yard",
      rhythm: { speed: 2.35, shape: "hop", label: "灵巧双跳" },
      personality: "精明贪财爱囤灵石，暗地里想登一座大松峰",
      favFood: ["storage_pouch", "herb_dew", "thunder_sand"],
      baseStats: { hp: 40, atk: 12, spd: 17 },
      skill: { name: "松针暗袭", elem: "wood", power: 13, desc: "灵巧绕后射出锐利松针，顺带偷摸对方破绽与灵石。" },
      evos: [
        { id: "demon_pine_mouse", name: "天都魔松鼠", reqElem: "wood", reqTendency: 40, reqMastery: 30, bonusHp: 24, bonusAtk: 15,
          skill: { name: "魔松千针", elem: "wood", power: 25, desc: "借古松剑意倾泻漫天松针，穿透一切护甲。" },
          flavor: "经千年古松点化后毛色深碧如针，唯独那撮雪白尾尖依旧甩得神气活现。" },
        { id: "treasure_marten", name: "寻宝灵貂", reqElem: "earth", reqTendency: 40, reqMastery: 30, bonusHp: 22, bonusAtk: 12,
          skill: { name: "聚宝震地", elem: "earth", power: 20, desc: "重击敌方并震落额外灵石与灵材！" },
          flavor: "颊囊鼓得像两只聚宝袋，嗅一嗅就能闻出三里地外的灵石矿与异变蛋。" }
      ]
    },
    river_yuan: {
      speciesId: "river_yuan",
      name: "犁江幼鼋",
      defaultMark: "甲缘一点白斑",
      elem: "water",
      artKey: "dock",
      rhythm: { speed: 1.25, shape: "tide", label: "深沉长波" },
      personality: "憨厚执拗，天生认得百年前的老河道",
      favFood: ["cold_algae", "fish"],
      baseStats: { hp: 58, atk: 12, spd: 9 },
      skill: { name: "犁水沉压", elem: "water", power: 14, desc: "压低水势冲刷地形，将目标格变为湿润急流。" },
      evos: [
        { id: "ancient_yuan", name: "开江古鼋", reqElem: "water", reqTendency: 45, reqMastery: 30, bonusHp: 38, bonusAtk: 14,
          skill: { name: "江河改道", elem: "water", power: 25, desc: "一击涤荡全场水势，碾压敌方阵型。" },
          flavor: "巨甲覆满古水纹，唯甲缘那一点月牙白斑如旧，所过之处河床自通。" }
      ]
    },
    salt_camel: {
      speciesId: "salt_camel",
      name: "盐漠幼驼",
      defaultMark: "鼻梁一道白纹",
      elem: "earth",
      artKey: "dock",
      rhythm: { speed: 1.3, shape: "bell", label: "稳健均波" },
      personality: "踏实耐旱，隔着三丈沙土能闻出甜水脉",
      favFood: ["water_skin", "dry_grass"],
      baseStats: { hp: 56, atk: 11, spd: 10 },
      skill: { name: "踏沙重蹄", elem: "earth", power: 13, desc: "扬起沙尘重踏敌方，令其下回合命中下滑。" },
      evos: [
        { id: "spring_camel", name: "寻泉灵驼", reqElem: "water", reqTendency: 40, reqMastery: 30, bonusHp: 30, bonusAtk: 12,
          skill: { name: "地泉涌沙", elem: "water", power: 22, desc: "踏裂地脉喷出甘泉，湿润敌格并回复己方气血。" },
          flavor: "白纹鼻梁亮起玉色微光，旱季西盐道上商队愿出千金请它领路。" }
      ]
    },
    fire_hound: {
      speciesId: "fire_hound",
      name: "赤尾火牙狗",
      defaultMark: "右前爪一圈焦黑火痕",
      elem: "thunder",
      artKey: "thunder_deer",
      rhythm: { speed: 2.0, shape: "spark", label: "炽烈急拍" },
      personality: "好胜骄傲，最爱找强敌亮火牙比划两下",
      favFood: ["fish", "thunder_sand", "jerky_bait"],
      baseStats: { hp: 48, atk: 15, spd: 15 },
      skill: { name: "赤焰火牙", elem: "thunder", power: 16, desc: "烈火雷牙猛咬敌方，在干草或蓄雷格触发烈焰引爆！" },
      evos: [
        { id: "hell_hound", name: "炎狱赤獒", reqElem: "thunder", reqTendency: 45, reqMastery: 32, bonusHp: 30, bonusAtk: 16,
          skill: { name: "焚天雷火咬", elem: "thunder", power: 28, desc: "雷火交加撕碎一切防线，威震四方！" },
          flavor: "赤毛化作燃烧的火鬃，体格大如黑豹，右前爪那圈焦黑旧痕却像一枚战勋。" }
      ]
    },
    mist_fox: {
      speciesId: "mist_fox",
      name: "月印异变狐",
      defaultMark: "眉心淡银半月印",
      elem: "water",
      artKey: "pair",
      rhythm: { speed: 1.75, shape: "hop", label: "幽月轻盈" },
      personality: "高冷通灵，极抵抗强行魂约，认主后却生死不弃",
      favFood: ["fox_incense", "cold_algae", "herb_dew"],
      baseStats: { hp: 46, atk: 15, spd: 18 },
      skill: { name: "月弧寒爪", elem: "water", power: 16, desc: "银月幽光割裂敌方并令敌格湿润，同时回复自身气血。" },
      evos: [
        { id: "moon_nine_fox", name: "霜月灵狐", reqElem: "water", reqTendency: 45, reqMastery: 35, bonusHp: 28, bonusAtk: 16,
          skill: { name: "冷月倾世", elem: "water", power: 27, desc: "霜月领域笼罩全场，重创敌方并大回己方气血！" },
          flavor: "通体如冷雪织就，双尾生辉，眉心那枚淡银半月印愈发清晰动人。" }
      ]
    },
    gold_snake: {
      speciesId: "gold_snake",
      name: "如意小金蛇",
      defaultMark: "七寸一道细金环",
      elem: "earth",
      artKey: "sense",
      rhythm: { speed: 1.4, shape: "tide", label: "圆融金息" },
      personality: "通晓本命吐纳，最擅与修士合体共修",
      favFood: ["herb_dew", "rock_core", "fox_incense"],
      baseStats: { hp: 52, atk: 14, spd: 14 },
      skill: { name: "金鳞缠击", elem: "earth", power: 15, desc: "缠击破甲的同时反哺修士护盾 +10！" },
      evos: [
        { id: "gold_wing_wyrm", name: "金翅灵蛟", reqElem: "earth", reqTendency: 45, reqMastery: 35, bonusHp: 36, bonusAtk: 15,
          skill: { name: "金翅破空", elem: "thunder", power: 26, desc: "显化金翅金鳞掠空绝杀，合体威势倍增！" },
          flavor: "肋下生出两翼薄如蝉纱的淡金光翅，七寸那道细金环如玉带缠身。" }
      ]
    }
  };

  const ORIGINS = [
    {
      id: "dockhand",
      name: "白榆渡短工",
      subtitle: "白手起家 · 缺耳汐纹狸相伴",
      region: "baiyu",
      stones: 20,
      debt: 0,
      realm: 1,
      qi: 10,
      appraise: 1,
      beast: "xi_otter",
      items: ["dry_grass", "dry_grass", "fish", "water_skin"],
      desc: "在灵兽坊做过短工，身旁跟着左耳缺角的汐纹狸。手头紧，但懂白榆渡的水势与人情。"
    },
    {
      id: "clan",
      name: "没落兽族后人",
      subtitle: "怀揣裂纹兽卵 · 背着家族旧债",
      region: "baiyu",
      stones: 16,
      debt: 60,
      realm: 1,
      qi: 24,
      appraise: 2,
      beast: null,
      items: ["mystery_egg", "evo_scroll", "herb_dew", "rock_core"],
      desc: "家族衰落，只余一枚不知血脉的裂纹兽卵、一卷残缺玉简与六十灵石旧债。识货眼力极佳，拖蛋进御兽空间共息即可孵化！"
    },
    {
      id: "hunter",
      name: "栖雷岭山野猎户",
      subtitle: "身手矫健 · 开局自捕野生灵兽",
      region: "qilei",
      stones: 24,
      debt: 0,
      realm: 1,
      qi: 18,
      appraise: 1,
      beast: null,
      items: ["thunder_sand", "thunder_sand", "storage_pouch", "fish", "water_skin"],
      desc: "常年在雷岭拾雷砂的散修猎户，起手无兽，却揣着旧储物袋与诱饵，能直接驯服断角雷鹿或松叶灵鼠。"
    },
    {
      id: "merchant",
      name: "西盐道行商学徒",
      subtitle: "本钱厚实 · 携白鼻盐漠幼驼跑商",
      region: "xiyan",
      stones: 40,
      debt: 0,
      realm: 1,
      qi: 8,
      appraise: 2,
      beast: "salt_camel",
      items: ["salt_brick", "salt_brick", "water_skin", "water_skin", "dry_grass"],
      desc: "跟着盐队跑过两趟旱路，懂各地物价差，身旁一头白鼻盐漠幼驼能闻出地下甜水。"
    }
  ];

  const REGIONS = {
    baiyu: {
      id: "baiyu",
      name: "白榆渡",
      artKey: "bridge",
      mapPos: { x: 0.25, y: 0.62 },
      tagline: "水乡渡口 · 灵兽坊 · 船棚与鼋道",
      desc: "春汛拍打着旧石桥西墩。粮船等深水，阿棠在船棚算赎船账，陶娘守着灵兽坊与后院药炉。",
      specialties: ["dry_grass", "fish", "water_skin"],
      highDemand: ["thunder_sand", "salt_brick"],
      wildBeast: "river_yuan",
      enemyPool: [
        { name: "抢滩野水鳄", elem: "water", hp: 46, atk: 11, rewardStones: 16, rewardItem: "fish", desc: "盘踞旧河支流的凶戾水妖，仗着急流冲撞过往船只。" }
      ],
      tiles: [
        { name: "湿石堤", trait: "solid", desc: "地势略高，借力稳固" },
        { name: "浅水滩", trait: "wet", desc: "湿润：水招增威，遇雷触感电！" },
        { name: "急流涡", trait: "wet", desc: "湿润急流：击退撞石额外伤" },
        { name: "木船舷", trait: "solid", desc: "船头借势，修士护盾加厚" },
        { name: "干苇丛", trait: "dry", desc: "干草丛：可泼水或引燃" }
      ],
      slots: [
        { id: "baiyu_river", kind: "env", name: "石桥西墩与暗流", tag: "环境 · 可拖草/兽/水囊相碰", desc: "春水表流往东，西墩底下暗漩往西。可拖蒲草试水，或派水兽潜底捞物。" },
        { id: "npc_atang", kind: "npc", npcId: "atang", name: "船匠阿棠", tag: "人物 · 拖筹码上案台 / 拖灵兽帮忙", desc: "想攒钱买一条署自己名字的船，粮行正拿三年船期逼她。拖任意物件或点她拉开案台。" },
        { id: "npc_taoniang", kind: "npc", npcId: "taoniang", name: "掌柜陶娘", tag: "人物 · 灵兽坊治兽与秘法案台", desc: "懂水兽医理与调息法门，收鲜鱼灵藻，也卖百草灵露与调息手札。" },
        { id: "baiyu_wild", kind: "wild", name: "旧支流苇滩野踪", tag: "野踪 · 寻犁江幼鼋 / 斗水妖 / 捞草", desc: "老河床浅滩里常有犁江幼鼋爬痕，有时也撞见抢地盘的凶猛水妖。" }
      ]
    },
    qilei: {
      id: "qilei",
      name: "栖雷岭",
      artKey: "thunder_deer",
      mapPos: { x: 0.72, y: 0.28 },
      tagline: "雷砂石脊 · 宗门外门试场 · 断角鹿径",
      desc: "乌云压在青黑石脊上，雷鹿群踏碎蓄雷石壳，山民跟在后面拾雷砂；山门外门试场正悬赏招揽御兽散修。",
      specialties: ["thunder_sand", "rock_core"],
      highDemand: ["water_skin", "fish", "herb_dew"],
      wildBeast: "thunder_deer",
      enemyPool: [
        { name: "争名次的外门剑修与雷隼", elem: "thunder", hp: 58, atk: 14, rewardStones: 28, rewardItem: "thunder_sand", desc: "栖雷试场上的强敌，擅借蓄雷石脊打快攻。" }
      ],
      tiles: [
        { name: "高石脊", trait: "thunder", desc: "蓄雷：雷属招式伤害暴增！" },
        { name: "碎砂坡", trait: "dry", desc: "撒水囊或雷砂可改地形" },
        { name: "蓄雷洼", trait: "thunder", desc: "蓄雷低洼：湿润后必爆连锁感电" },
        { name: "避风岩缝", trait: "solid", desc: "可避落雷、稳固防线" },
        { name: "焦松下", trait: "dry", desc: "枯枝干松，易受雷火波及" }
      ],
      slots: [
        { id: "qilei_ridge", kind: "env", name: "蓄雷石脊", tag: "环境 · 拾雷砂 / 拖青帖打宗门试炼", desc: "雷鹿踏碎的石壳间闪着细碎雷砂。持外门青帖可在此立战盘打一场招试斗法。" },
        { id: "qilei_wild", kind: "wild", name: "断角鹿径野踪", tag: "野踪 · 驯服断角雷鹿 / 寻松叶鼠", desc: "断角老鹿常避开试场绕走这条背风小径，戒心极重，须以距离与屏息慢慢博弈。" },
        { id: "npc_shenmo", kind: "npc", npcId: "shenmo", name: "外门执事沈默", tag: "人物 · 宗门功法与青帖案台", desc: "栖雷宗外门执事，看重有灵性的契约兽，收罕见灵材与水属鲜物，手握吐纳正法。" },
        { id: "qilei_camp", kind: "env", name: "山民雷砂摊", tag: "坊市 · 买卖差价 / 听山中传闻", desc: "山民背着竹篓卖刚拾的雷砂与岩心石，常缺清水与鲜鱼。" }
      ]
    },
    xiyan: {
      id: "xiyan",
      name: "西盐道",
      artKey: "shed",
      mapPos: { x: 0.22, y: 0.24 },
      tagline: "盐湖商路 · 枯井绿洲 · 散修黑市",
      desc: "风里全是白碱味，最贵的是能喝的甜水。商队报称最后一口淡水井干了，牧人却见过怀胎驮兽夜里饮足了水回来。",
      specialties: ["salt_brick", "storage_pouch"],
      highDemand: ["water_skin", "cold_algae", "herb_dew"],
      wildBeast: "salt_camel",
      enemyPool: [
        { name: "黑市劫道散修与赤牙犬", elem: "earth", hp: 54, atk: 13, rewardStones: 26, rewardItem: "storage_pouch", desc: "专在盐道枯井外抢水抢蛋的亡命散修。" }
      ],
      tiles: [
        { name: "白盐壳", trait: "dry", desc: "干硬盐壳：易打滑，泼水成碱泥" },
        { name: "枯井沿", trait: "solid", desc: "掩体极佳，可守势传气" },
        { name: "暗水洼", trait: "wet", desc: "地下渗出的微湿沙洼" },
        { name: "破篷车", trait: "dry", desc: "商队废车，可供绕后伏击" },
        { name: "碱风坡", trait: "thunder", desc: "燥风生静电，雷招增伤" }
      ],
      slots: [
        { id: "xiyan_well", kind: "env", name: "干涸甜水废井", tag: "环境 · 探地下甜水脉", desc: "井口干裂，但深处似有潮气。用湿蒲草或带盐漠驼/水兽探井，或许能凿出大财路！" },
        { id: "npc_laogui", kind: "npc", npcId: "laogui", name: "黑市蛋贩老鬼", tag: "人物 · 赌蛋砍价 / 黑吃黑", desc: "袖里揣着裂纹兽卵与演化玉简，爱抬虚价，懂辨材便能狠砍，也能直接掀桌干他一票！" },
        { id: "npc_qinfeng", kind: "npc", npcId: "qinfeng", name: "豪爽镖头秦风", tag: "人物 · 金蛇秘法与高阶符箓", desc: "带着本命小金蛇护商西盐道的散修高手，极重义气，案台可换稀世符箓与引香。" },
        { id: "xiyan_wild", kind: "wild", name: "盐漠驼径与火牙野踪", tag: "野踪 · 驯盐漠幼驼 / 赤尾火牙狗", desc: "盐湖边缘常有幼驼寻泉，有时也能撞见傲气的野生赤尾火牙狗。" }
      ]
    },
    beize: {
      id: "beize",
      name: "北泽",
      artKey: "pair",
      mapPos: { x: 0.75, y: 0.72 },
      tagline: "芦苇孤岛 · 古巢浅滩 · 千年古松",
      desc: "大泽居民随巢群迁居，水面泛着冷雾。深水里有寒玉藻，孤岛崖顶立着一棵雷劈不倒的千年古松。",
      specialties: ["cold_algae", "herb_dew"],
      highDemand: ["thunder_sand", "salt_brick", "dry_grass"],
      wildBeast: "pine_squirrel",
      enemyPool: [
        { name: "护巢寒泽巨蛇", elem: "water", hp: 66, atk: 15, rewardStones: 34, rewardItem: "cold_algae", desc: "盘踞北泽古巢外围的大妖，寒毒凛冽，但守着丰厚灵材。" }
      ],
      tiles: [
        { name: "寒玉浅滩", trait: "wet", desc: "湿润寒水：水招与雷招双联动" },
        { name: "沉木浮桥", trait: "solid", desc: "狭窄浮桥，适合灵巧走位" },
        { name: "古松岩台", trait: "thunder", desc: "高处聚灵，灵兽招式增幅" },
        { name: "深芦苇荡", trait: "wet", desc: "水雾缭绕，隐蔽偷袭佳地" },
        { name: "浅泥洲", trait: "dry", desc: "松软泥洲，土招威力提升" }
      ],
      slots: [
        { id: "beize_pine", kind: "env", name: "崖顶千年古松", tag: "机缘 · 灵兽拜师顿悟", desc: "雷火劈不死的老魔松，自带古意。把灵兽带到松下，能得古松收徒点化！" },
        { id: "beize_shoal", kind: "env", name: "寒玉浅滩", tag: "环境 · 潜采寒玉藻", desc: "冷雾贴水，水底寒玉藻莹莹发亮，派水属灵兽潜采收获最丰。" },
        { id: "npc_mopo", kind: "npc", npcId: "mopo", name: "守巢老怪墨婆婆", tag: "人物 · 秘境残图与月狐引香", desc: "在北泽画了三代水痕图的隐世老修，手握【青冥秘境残图】与稀世引兽香。" },
        { id: "beize_wild", kind: "wild", name: "芦苇古巢野踪", tag: "野踪 · 驯松叶灵鼠 / 月印异变狐", desc: "树冠间常有松叶灵鼠囤宝，浓雾深处偶尔闪过眉心带月印的神秘幼狐！" }
      ]
    },
    qingming: {
      id: "qingming",
      name: "青冥古秘境",
      artKey: "evo_xi",
      mapPos: { x: 0.5, y: 0.46 },
      locked: true,
      tagline: "上古御兽祖地 · 灵雾秘潭 · 镇坛古傀儡",
      desc: "隐于四地交汇水脉之下的上古御兽宗遗迹！灵气浓郁如雾，秘潭栖着罕见的月印异变狐与如意小金蛇，古碑前镇守着上古傀儡。",
      specialties: ["herb_dew", "cold_algae", "thunder_sand"],
      highDemand: ["water_skin", "salt_brick"],
      wildBeast: "mist_fox",
      enemyPool: [
        { name: "青冥镇坛上古傀儡", elem: "earth", hp: 96, atk: 17, rewardStones: 80, rewardItem: "heaven_pill", isBoss: true, desc: "守护上古御兽祖碑的石甲战傀，极其凶悍，胜之必得【天品洗髓丹】！" }
      ],
      tiles: [
        { name: "灵雾古潭", trait: "wet", desc: "灵泉深湿：水雷连携威力暴涨！" },
        { name: "雷纹石坛", trait: "thunder", desc: "古阵蓄雷：雷属招式大增！" },
        { name: "祖碑高台", trait: "solid", desc: "厚重石台，修士护盾倍增" },
        { name: "玄草石缝", trait: "dry", desc: "藏有古阵灵眼，可改地形" },
        { name: "星落水阶", trait: "wet", desc: "上古灵水台阶，进退自如" }
      ],
      slots: [
        { id: "qm_stele", kind: "env", name: "上古御兽祖碑", tag: "机缘 · 顿悟真元 / 冲筑基", desc: "碑文刻着失传千年的《人兽合体篇》。消耗 1 体力参悟可直涨大量真元与灵兽熟练！" },
        { id: "qm_pool", kind: "wild", name: "灵雾秘潭（稀世异兽）", tag: "野踪 · 驯月印异变狐 / 如意小金蛇", desc: "唯有进得青冥秘境才能撞见的稀世珍兽！备好【月狐引香】或【灵草兽肉干】前去拉锯驯服！" },
        { id: "qm_boss", kind: "env", name: "镇坛上古傀儡（秘境首领）", tag: "强敌战盘 · 赢夺天品洗髓丹", desc: "双宠同场配引雷符/玄冰水网的最佳试金石！打穿古傀儡即可捧走天品洗髓丹！" },
        { id: "qm_ruins", kind: "env", name: "残破灵宝阁", tag: "搜宝 · 拾取稀世灵材", desc: "塌了半边的古宗库房，细细搜检常能捡到寒玉藻、雷砂与百草灵露。" }
      ]
    }
  };

  const NPCS = {
    atang: {
      id: "atang",
      name: "船匠阿棠",
      title: "白榆渡船匠",
      region: "baiyu",
      desire: "想凑足钱买一条署自己名字的船，不被粮行锁死三年船期。",
      deadlineDay: 12,
      bluff: 0.15,
      appraiseLine: "你扫了一眼她账本上的木料折损，指出粮行压低了旧船估价——她叹口气，顺势把合伙门槛降了下来。",
      favItems: ["thunder_sand", "salt_brick", "rock_core"],
      offers: [
        { id: "offer_deed", itemId: "boat_deed", value: 48, stock: 1, note: "凑够筹码帮她保住自由，签下署两人名字的合伙船契！" },
        { id: "offer_skin", itemId: "water_skin", value: 7, stock: 5, note: "渡口灌满的清水囊，跑西盐道能翻倍赚。" },
        { id: "offer_grass", itemId: "dry_grass", value: 4, stock: 6, note: "干爽蒲草，试水或引兽都顺手。" }
      ]
    },
    taoniang: {
      id: "taoniang",
      name: "掌柜陶娘",
      title: "灵兽坊掌柜",
      region: "baiyu",
      desire: "想把灵兽坊和后院守稳，多救几只春汛里失散的幼兽。",
      bluff: 0.1,
      appraiseLine: "你细看她药架上的水薄荷年份，报出三味配伍门道，她眉眼舒展，给了熟人价。",
      favItems: ["cold_algae", "fish", "dry_grass"],
      offers: [
        { id: "offer_manual", itemId: "breath_manual", value: 26, stock: 1, note: "手抄《水兽调息录》，永久提升共息同步与稳息收益。" },
        { id: "offer_dew", itemId: "herb_dew", value: 20, stock: 4, note: "百草灵露，稳息疗伤兼催药灵演化。" },
        { id: "offer_fish", itemId: "fish", value: 7, stock: 6, note: "新鲜河鱼，喂水狸或驯兽抛食最管用。" }
      ]
    },
    shenmo: {
      id: "shenmo",
      name: "外门执事沈默",
      title: "栖雷宗外门执事",
      region: "qilei",
      desire: "要在雷季招到真正能和灵兽默契协作的弟子，不只看纸面修为。",
      bluff: 0.2,
      appraiseLine: "你指出今年领路老鹿失踪、试场急缺能压阵的活人，沈默眼神一凝，把门坎松了三分。",
      favItems: ["cold_algae", "herb_dew", "water_skin"],
      offers: [
        { id: "offer_pass", itemId: "sect_pass", value: 32, stock: 1, note: "栖雷外门招试青帖，持之可在蓄雷石脊下场斗法夺重赏。" },
        { id: "offer_sand", itemId: "thunder_sand", value: 14, stock: 5, note: "成色极佳的栖雷砂。" },
        { id: "offer_scroll_s", itemId: "evo_scroll", value: 28, stock: 1, note: "宗门抄录的育兽演化玉简，可窥见灵兽隐藏进化路。" }
      ]
    },
    laogui: {
      id: "laogui",
      name: "黑市蛋贩老鬼",
      title: "西盐道黑市贩子",
      region: "xiyan",
      desire: "低收高卖发横财，手里压着一颗看不准血脉的裂纹兽卵想脱手。",
      bluff: 0.4,
      appraiseLine: "你屈指轻弹蛋壳听出闷音，又指出他拿盐霜充灵纹的猫腻！老鬼嘿嘿干笑，当场把虚价砍去四成！",
      favItems: ["water_skin", "herb_dew", "thunder_sand"],
      offers: [
        { id: "offer_egg", itemId: "mystery_egg", value: 46, stock: 1, note: "沉甸甸的裂纹兽卵！带进御兽空间共息温养即可孵出岩土龟。" },
        { id: "offer_pouch", itemId: "storage_pouch", value: 26, stock: 2, note: "旧储物袋，松叶灵鼠见了立刻动心。" },
        { id: "offer_scroll", itemId: "evo_scroll", value: 30, stock: 1, note: "来路不明的演化玉简，拖给灵兽即可揭晓其全部隐藏演化条件。" }
      ]
    },
    mopo: {
      id: "mopo",
      name: "守巢老怪墨婆婆",
      title: "北泽隐世老修",
      region: "beize",
      desire: "想替失落的青冥古祖地找一位真正善待灵兽的传人。",
      bluff: 0.12,
      appraiseLine: "你顺着她门前水痕图认出百年前的老岛方位，墨婆婆露出笑意，主动让了三分筹码。",
      favItems: ["salt_brick", "thunder_sand", "boat_deed"],
      offers: [
        { id: "offer_map", itemId: "secret_map", value: 36, stock: 1, note: "解锁隐藏第 5 地域【青冥古秘境】！内藏异变月狐、金蛇与天品洗髓丹！" },
        { id: "offer_incense", itemId: "fox_incense", value: 20, stock: 3, note: "月狐引香，驯服月印异变狐与如意小金蛇的神物。" },
        { id: "offer_dew_m", itemId: "herb_dew", value: 18, stock: 4, note: "北泽深雾采出的上等百草灵露。" }
      ]
    },
    qinfeng: {
      id: "qinfeng",
      name: "豪爽镖头秦风",
      title: "西盐道散修高手",
      region: "xiyan",
      desire: "正替本命小金蛇寻觅厚土灵材，爱交有血性的御兽同道。",
      bluff: 0.1,
      appraiseLine: "你一眼认出他袖口探头的小金蛇已修至真元相合之境，秦风大笑称遇到行家，立刻降价！",
      favItems: ["rock_core", "cold_algae", "herb_dew"],
      offers: [
        { id: "offer_talisman_q", itemId: "thunder_talisman", value: 22, stock: 3, note: "秦风亲绘的高威【引雷符】，战盘一出手直劈 24 伤！" },
        { id: "offer_incense_q", itemId: "fox_incense", value: 22, stock: 2, note: "能引出如意小金蛇与异变月狐的珍稀冷香。" },
        { id: "offer_pill_q", itemId: "spirit_pill", value: 28, stock: 2, note: "上好【聚灵兽丸】，催熟灵兽立竿见影。" }
      ]
    }
  };

  window.SandboxData = {
    SEASONS,
    REALMS,
    ITEMS,
    ALCHEMY_RECIPES,
    EXTRA_SKILLS,
    BOUNTY_TEMPLATES,
    BEAST_SPECIES,
    ORIGINS,
    REGIONS,
    NPCS
  };
})();
