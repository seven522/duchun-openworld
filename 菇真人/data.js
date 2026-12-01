(() => {
  "use strict";

  const MAP_W = 3600;
  const MAP_H = 2400;

  const PATHS = {
    rot: { id: "rot", name: "毒腐道", short: "毒腐", color: "#63d284", ink: "#295c38", desc: "以腐斑持续蚀血融盾，最擅长持久消耗与克制护罩。" },
    blood: { id: "blood", name: "血霉道", short: "血霉", color: "#de5260", ink: "#6e222b", desc: "残血狂怒、噬血续航、引爆血瘟，以血养战的魔道利刃。" },
    bone: { id: "bone", name: "骨癣道", short: "骨癣", color: "#dbd0b8", ink: "#5e5645", desc: "叠铸骨菌甲与尖刺反伤，硬抗首领杀招的铁壁重甲。" },
    thunder: { id: "thunder", name: "雷丝道", short: "雷丝", color: "#68b0ff", ink: "#244975", desc: "超频神经、极速突刺、强力打断敌方蓄力大招。" },
    illusion: { id: "illusion", name: "幻孢道", short: "幻孢", color: "#ba85ff", ink: "#4b2c75", desc: "洞悉敌方意图、致幻偏斜、替身菌茧无伤吃下致命一击。" },
    meta: { id: "meta", name: "仙窍秘道", short: "秘道", color: "#e5bc63", ink: "#6f5621", desc: "统合百病、敛息伪装、逆改资质与春秋逆命之法。" }
  };

  const REGIONS = [
    {
      id: "rot_mire",
      name: "第一域·腐沼湿林",
      short: "腐沼湿林",
      reqRank: 1,
      path: "rot",
      lvMin: 1,
      lvMax: 3,
      center: { x: 860, y: 1780 },
      tint: "#284031",
      accent: "#63d284",
      desc: "瘴雾长年不散的腐殖沼林，盛产毒伞菇、腐木灰与野生阴湿菌株。在此地炼制【毒腐道】菇成功率 +12%。"
    },
    {
      id: "bone_pine",
      name: "第二域·枯骨松窟",
      short: "枯骨松窟",
      reqRank: 2,
      path: "bone",
      lvMin: 4,
      lvMax: 6,
      center: { x: 880, y: 620 },
      tint: "#36332c",
      accent: "#dbd0b8",
      desc: "枯松与兽骸交错的寒骨地窟，藏有黑市鬼坊与白骨菌脉。需【二转·赤铁菌海】破障踏入；炼【骨癣道】菇 +12%。"
    },
    {
      id: "blood_salt",
      name: "第三域·血锈盐漠",
      short: "血锈盐漠",
      reqRank: 3,
      path: "blood",
      lvMin: 7,
      lvMax: 10,
      center: { x: 2720, y: 1760 },
      tint: "#42272a",
      accent: "#de5260",
      desc: "古战场血渍浸透的赤红盐原，魔道血修与万菌拍卖场盘踞此地。需【三转·白银菌海】破障；炼【血霉道】菇 +12%。"
    },
    {
      id: "thunder_ridge",
      name: "第四域·雷焦菌岭",
      short: "雷焦菌岭",
      reqRank: 4,
      path: "thunder",
      lvMin: 11,
      lvMax: 14,
      center: { x: 2700, y: 620 },
      tint: "#223045",
      accent: "#68b0ff",
      desc: "劫雷劈焦千年的雷丝绝岭，正道药宗执法堂与高转雷菇共栖。需【四转·黄金菌海】破障；炼【雷丝道】菇 +12%。"
    },
    {
      id: "mother_abyss",
      name: "第五域·太古母菌渊",
      short: "太古母菌渊",
      reqRank: 5,
      path: "illusion",
      lvMin: 15,
      lvMax: 20,
      center: { x: 1800, y: 1200 },
      radius: 400,
      tint: "#332547",
      accent: "#ba85ff",
      desc: "五域中央的太古真菌母巢禁地！五病交织、幻孢迷天，藏有六转仙菇残方与登仙菌劫。需【五转·紫晶菌海】破障！"
    }
  ];

  const SHICHEN = ["子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时"];

  const TIDES = [
    { id: "damp_bloom", name: "湿瘴潮", desc: "毒腐菌株疯长，腐木灰与毒沼泥便宜，血食微涨。", priceMod: { rot_ash: 0.78, mire_mud: 0.82, beast_blood: 1.25 } },
    { id: "blood_moon", name: "血霉潮", desc: "血锈盐漠翻涌血雾，精血浆与兽血囊紧俏，碎骨粉回落。", priceMod: { beast_blood: 1.38, blood_plasma: 1.32, bone_dust: 0.82 } },
    { id: "volt_storm", name: "雷孢潮", desc: "雷焦岭落雷频频，雷焦砂与紫雷晶灰大降，稳菌散暴涨。", priceMod: { thunder_ash: 0.72, violet_ash: 0.8, calm_powder: 1.35 } },
    { id: "pale_frost", name: "枯霜潮", desc: "寒霜封窟，阴潭露与清心草稀缺，玄岩骨粉高价收购。", priceMod: { yin_dew: 1.32, clear_herb: 1.35, rock_marrow: 0.82 } }
  ];

  const RANKS = [
    { rank: 1, name: "一转·青铜菌海", short: "一转", breakExp: 110, breakStones: 45, baseHp: 130, baseAtk: 13, maxEssence: 86, regen: 9.2, killerSlots: 1, unlockRegion: "rot_mire", perk: "初开青铜菌窍 · 可宿养 5 株战用病菌 + 1 杀招，寻稀菇诱捕二转病菌。" },
    { rank: 2, name: "二转·赤铁菌海", short: "二转", breakExp: 280, breakStones: 115, baseHp: 225, baseAtk: 21, maxEssence: 112, regen: 11.4, killerSlots: 2, unlockRegion: "bone_pine", perk: "破障入【枯骨松窟】 · 解锁双杀招槽位、稀菇福地扩张与鬼市拍卖。" },
    { rank: 3, name: "三转·白银菌海", short: "三转", breakExp: 580, breakStones: 250, baseHp: 375, baseAtk: 34, maxEssence: 142, regen: 14.0, killerSlots: 2, unlockRegion: "blood_salt", perk: "破障入【血锈盐漠】 · 可借稀菇炼制洗窍病菌逆改资质，纵横血漠。" },
    { rank: 4, name: "四转·黄金菌海", short: "四转", breakExp: 1120, breakStones: 480, baseHp: 610, baseAtk: 52, maxEssence: 176, regen: 17.0, killerSlots: 2, unlockRegion: "thunder_ridge", perk: "破障入【雷焦菌岭】 · 黄金真元统御高转病菌，正魔博弈白热化。" },
    { rank: 5, name: "五转·紫晶菌海", short: "五转", breakExp: 2050, breakStones: 920, baseHp: 980, baseAtk: 78, maxEssence: 215, regen: 20.5, killerSlots: 2, unlockRegion: "mother_abyss", perk: "破障入【太古母菌渊】 · 凡间五转极境，可循太古稀菇诱捕六转仙菌！" },
    { rank: 6, name: "六转·仙窍菌尊", short: "六转仙", breakExp: 99999, breakStones: 0, baseHp: 1520, baseAtk: 114, maxEssence: 265, regen: 25.0, killerSlots: 2, unlockRegion: "mother_abyss", perk: "化窍成仙！仙元厚重，全病菌杀招威力额外 +10%，迎战太古母菌尊！" }
  ];

  const APTITUDES = [
    { id: "D", name: "丁等·42%孢海", short: "丁等", essenceMult: 0.78, regenMult: 0.84, corrResist: 0.14, desc: "窍壁狭隘真元浅，但残躯对病菌畸变反噬多出 14% 抗性。" },
    { id: "C", name: "丙等·58%孢海", short: "丙等", essenceMult: 0.92, regenMult: 0.94, corrResist: 0.05, desc: "寒门散修常见资质，需靠寻稀菇诱菌与算计一步步逆天改命。" },
    { id: "B", name: "乙等·76%孢海", short: "乙等", essenceMult: 1.04, regenMult: 1.05, corrResist: 0, desc: "正道宗门内门门槛，真元充沛运转流畅。" },
    { id: "A", name: "甲等·94%孢海", short: "甲等", essenceMult: 1.18, regenMult: 1.16, corrResist: -0.04, desc: "万里挑一的天骄孢海，高转病菌连发游刃有余。" },
    { id: "S", name: "十绝菌体·115%", short: "十绝体", essenceMult: 1.34, regenMult: 1.28, corrResist: -0.14, desc: "逆天打破极境的十绝菌体！真元狂涌，但病菌侵蚀加快 14%。" }
  ];

  // 开局克制不写崩：各身世仅携 1 株一转初始病菌 + 1 株稀有伴生奇菇（用于诱菌/育苗），绝不白送现成杀招！
  const ORIGINS = [
    {
      id: "reborn_c",
      name: "寒门重活 · 丙等旧魂",
      tag: "推荐 · 步步算计",
      aptitude: "C",
      stones: 38,
      rep: 0,
      infamy: 4,
      startGu: ["toxic_umbrella"],
      startHerbs: { rot_spore_cap: 1 },
      startPathogen: null,
      startItems: { rot_ash: 3, clear_herb: 2, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_corrode_cap", "rec_decoy_cocoon", "rec_iron_bone_cap"],
      perk: "仅携一株一转【毒伞腐菌】与一株稀有【腐沼毒伞奇菇】起步；黑市买入 -10%，需亲手以菇诱菌、筹谋杀招。"
    },
    {
      id: "blood_slave",
      name: "血窟药奴 · 丁等残躯",
      tag: "硬核 · 险中求活",
      aptitude: "D",
      stones: 28,
      rep: -12,
      infamy: 16,
      startGu: ["blood_speck"],
      startHerbs: { blood_moss_cap: 1 },
      startPathogen: null,
      startItems: { beast_blood: 4, rot_ash: 1, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_leech_crimson", "rec_iron_bone_cap", "rec_blood_skull_cap"],
      perk: "丁等低资质起步，携一转【血斑噬菌】与【血窟红伞奇菇】及血颅残方，每一步皆须以战养菌。"
    },
    {
      id: "sect_exile",
      name: "药宗弃徒 · 乙等罪籍",
      tag: "稳健 · 资质略优",
      aptitude: "B",
      stones: 34,
      rep: 12,
      infamy: 4,
      startGu: ["bone_lichen"],
      startHerbs: { bone_bark_cap: 1 },
      startPathogen: null,
      startItems: { bone_dust: 3, clear_herb: 2, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_iron_bone_cap", "rec_shock_umbrella", "rec_essence_mother"],
      perk: "乙等资质真元略丰，携一转【白骨癣菌】与【枯松骨芝奇菇】，前期偏防需尽快寻稀菇诱捕攻伐病菌。"
    },
    {
      id: "black_broker",
      name: "鬼市菌贩 · 丙等重利",
      tag: "商战 · 以财买菇",
      aptitude: "C",
      stones: 82,
      rep: -4,
      infamy: 10,
      startGu: ["volt_thread"],
      startHerbs: { volt_twig_cap: 1 },
      startPathogen: null,
      startItems: { thunder_ash: 3, clear_herb: 2, calm_powder: 1, wild_cage: 3 },
      startRecipes: ["rec_shock_umbrella", "rec_corrode_cap", "rec_essence_mother"],
      perk: "手头宽裕（82 灵石）并携【电丝麻痹菌】与【雷焦电伞奇菇】，适合靠倒卖奇菇与菌材白手起家。"
    }
  ];

  // ==================== 稀世奇菇植物名录（菇 = 稀有植物，专门用于散发孢香吸引并滋养各式病菌！） ====================
  const RARE_HERBS = {
    rot_spore_cap: {
      id: "rot_spore_cap", name: "腐沼毒伞奇菇", rank: 1, path: "rot", region: "rot_mire", price: 32,
      lurePool: ["toxic_umbrella", "mist_spore", "skin_veil", "corrode_cap"],
      artKey: "gu_toxic_umbrella",
      desc: "生于毒沼阴根的稀有奇植。自身无战力，但其伞褶孢香最易吸引【毒腐/迷魂/伪肤】系活性病菌群聚！"
    },
    blood_moss_cap: {
      id: "blood_moss_cap", name: "血窟红伞奇菇", rank: 1, path: "blood", region: "rot_mire", price: 36,
      lurePool: ["blood_speck", "toxic_umbrella", "leech_crimson"],
      artKey: "gu_blood_speck",
      desc: "浸血腐木孕育的稀缺血植。栽于菌窍或野外焚香，可引来嗜血类病菌株寄生，亦是炼制血道病菌的药引。"
    },
    bone_bark_cap: {
      id: "bone_bark_cap", name: "枯松骨芝奇菇", rank: 1, path: "bone", region: "bone_pine", price: 36,
      lurePool: ["bone_lichen", "skin_veil", "iron_bone_cap"],
      artKey: "gu_bone_lichen",
      desc: "形如枯骨的硬质灵菇植物。散发寒骨气息，极易诱来【骨癣】护体病菌与隐息伪肤病菌。"
    },
    volt_twig_cap: {
      id: "volt_twig_cap", name: "雷焦电伞奇菇", rank: 2, path: "thunder", region: "bone_pine", price: 54,
      lurePool: ["volt_thread", "shock_umbrella", "essence_mother"],
      artKey: "gu_volt_thread",
      desc: "焦雷木裂隙偶生之稀有灵菇，能聚拢游离【雷丝神经病菌】与续元母菌。"
    },
    mist_bell_cap: {
      id: "mist_bell_cap", name: "幽潭迷铃奇菇", rank: 2, path: "illusion", region: "bone_pine", price: 56,
      lurePool: ["mist_spore", "decoy_cocoon", "thousand_face_cap"],
      artKey: "gu_mist_spore",
      desc: "终年吐雾的稀罕幽植，每逢阴湿潮汐便吸引大批【幻孢/替身】诡道病菌附生。"
    },
    plague_lotus_cap: {
      id: "plague_lotus_cap", name: "百瘴母莲奇菇", rank: 3, path: "rot", region: "blood_salt", price: 118,
      lurePool: ["corrode_cap", "plague_matriarch", "blood_skull_cap", "bone_king_cap"],
      artKey: "gu_plague_matriarch",
      desc: "三域极罕见的层叠奇菇植物，有此菇在手，三转凶戾病菌（万瘟/血颅/骨王）亦会被其奇香引出！"
    },
    thunder_crown_cap: {
      id: "thunder_crown_cap", name: "九霄雷冠奇菇", rank: 4, path: "thunder", region: "thunder_ridge", price: 210,
      lurePool: ["abyss_volt_web", "sky_volt_brain", "nightmare_cap", "abyss_rot_cap", "asura_blood_cap"],
      artKey: "gu_shock_umbrella",
      desc: "绝岭雷崖十年一绽的珍稀古植，能引来四转巅峰病菌株（灭世腐渊/修罗血海/天雷菌脑/梦魇孢尊）！"
    },
    primordial_mother_cap: {
      id: "primordial_mother_cap", name: "太古母芝仙菇", rank: 5, path: "meta", region: "mother_abyss", price: 420,
      lurePool: ["hundred_plague_cap", "immortal_bone_cap", "spring_autumn_cap", "mother_hive_cap"],
      artKey: "gu_mother_hive_cap",
      desc: "传说级的太古奇菇圣植！凡有此仙菇绽放之地，连五转百病与六转仙道病菌都会循香而来！"
    }
  };

  // ==================== 五大蘑菇病菌寄生体系（核心：病菌直接改造并强化主角！） ====================
  const PATHOGENS = {
    rot: {
      id: "rot",
      name: "腐朽噬灵菌",
      path: "rot",
      artKey: "pathogen_rot",
      tagline: "以腐烂血肉换取无尽腐斑侵蚀",
      stages: [
        {
          tier: 1,
          name: "初染·翠斑浮皮",
          costItem: "rot_ash",
          costQty: 3,
          stones: 30,
          daoGain: 60,
          mutationAdd: 12,
          corrosionAdd: 12,
          benefit: "所有攻伐额外叠加 1 层【腐斑】；毒腐道威力 +10%",
          drawback: "显性菌相 +12；自身常规回复效果 -8%"
        },
        {
          tier: 2,
          name: "脉融·腐液代髓",
          costItem: "mire_mud",
          costQty: 3,
          stones: 95,
          daoGain: 120,
          mutationAdd: 16,
          corrosionAdd: 18,
          benefit: "敌人攻击你时反沾 1 层【腐斑】；敌方每层腐斑额外削弱其护甲与回复 6%",
          drawback: "显性菌相 +16；基础气血上限 -5%"
        },
        {
          tier: 3,
          name: "菌化·万瘟活体",
          costItem: "five_poison_sap",
          costQty: 2,
          stones: 260,
          daoGain: 220,
          mutationAdd: 22,
          corrosionAdd: 25,
          benefit: "敌方腐斑叠满 6 层自动引爆【腐渊爆瘟】造成 180% 腐蚀爆发并融盾",
          drawback: "显性菌相 +22；进入正道山寨若无伪肤遮掩将遭盘查"
        }
      ]
    },
    blood: {
      id: "blood",
      name: "噬血红霉菌",
      path: "blood",
      artKey: "pathogen_blood",
      tagline: "血液化为活性菌浆，越伤越疯魔",
      stages: [
        {
          tier: 1,
          name: "初染·绯丝入血",
          costItem: "beast_blood",
          costQty: 3,
          stones: 30,
          daoGain: 60,
          mutationAdd: 10,
          corrosionAdd: 14,
          benefit: "全部伤害附带 10% 吸血；气血低于 55% 时伤害 +16%",
          drawback: "每 2 日消耗 1 份兽血囊供养菌血，断血会扣 12% 气血"
        },
        {
          tier: 2,
          name: "脉融·赤霉狂脉",
          costItem: "blood_plasma",
          costQty: 3,
          stones: 100,
          daoGain: 120,
          mutationAdd: 16,
          corrosionAdd: 20,
          benefit: "气血每损失 10%，全伤害额外 +4.5%（最高 +36%）；吸血提升至 16%",
          drawback: "显性菌相 +16，恶名 +10；每次出招菌蚀额外 +1"
        },
        {
          tier: 3,
          name: "菌化·修罗血躯",
          costItem: "five_poison_sap",
          costQty: 2,
          stones: 270,
          daoGain: 220,
          mutationAdd: 24,
          corrosionAdd: 26,
          benefit: "溢出吸血 100% 转为【血骨护盾】；残血触发【血瘟狂怒】暴击 +30%",
          drawback: "显性菌相 +24，恶名 +18；正道视为魔修头目"
        }
      ]
    },
    bone: {
      id: "bone",
      name: "铁皮骨癣菌",
      path: "bone",
      artKey: "pathogen_bone",
      tagline: "角质菌骨破皮而出，化血肉为铁壁",
      stages: [
        {
          tier: 1,
          name: "初染·灰癣生甲",
          costItem: "bone_dust",
          costQty: 3,
          stones: 30,
          daoGain: 60,
          mutationAdd: 12,
          corrosionAdd: 10,
          benefit: "战斗开局自带 16% 最大生命【骨菌甲】；受击减伤 8%",
          drawback: "显性菌相 +12；真元自然恢复 -5%"
        },
        {
          tier: 2,
          name: "脉融·骨刺反震",
          costItem: "rock_marrow",
          costQty: 3,
          stones: 95,
          daoGain: 120,
          mutationAdd: 15,
          corrosionAdd: 15,
          benefit: "持有护甲受击时，向敌方反刺 35% 伤害；最大气血 +14%",
          drawback: "显性菌相 +15；大世界移速略降 6%"
        },
        {
          tier: 3,
          name: "菌化·不朽骨躯",
          costItem: "ancient_marrow",
          costQty: 2,
          stones: 260,
          daoGain: 220,
          mutationAdd: 20,
          corrosionAdd: 20,
          benefit: "护甲被击碎时触发【骨爆震荡】反震敌方并打断蓄力；受击减伤升至 18%",
          drawback: "显性菌相 +20；面容枯白骨化，难以掩饰异相"
        }
      ]
    },
    thunder: {
      id: "thunder",
      name: "雷丝神经菌",
      path: "thunder",
      artKey: "pathogen_thunder",
      tagline: "高压荧光菌丝接管神经，夺先机破万招",
      stages: [
        {
          tier: 1,
          name: "初染·电丝织络",
          costItem: "thunder_ash",
          costQty: 3,
          stones: 35,
          daoGain: 60,
          mutationAdd: 8,
          corrosionAdd: 14,
          benefit: "技能冷却缩短 12%，真元回复速度 +12%",
          drawback: "每次释放杀招额外累积 +3 菌蚀度"
        },
        {
          tier: 2,
          name: "脉融·瞬雷反射",
          costItem: "violet_ash",
          costQty: 3,
          stones: 105,
          daoGain: 120,
          mutationAdd: 14,
          corrosionAdd: 18,
          benefit: "成功打断敌方蓄力时，立刻回复 24 点真元并造成额外 95% 雷丝追击",
          drawback: "显性菌相 +14；菌蚀 ≥ 75 时反噬概率额外 +5%"
        },
        {
          tier: 3,
          name: "菌化·九霄雷脑",
          costItem: "violet_ash",
          costQty: 5,
          stones: 270,
          daoGain: 220,
          mutationAdd: 18,
          corrosionAdd: 24,
          benefit: "技能冷却缩短 24%，每第 3 次出招必附带【雷丝麻痹】削减敌方读条 35%",
          drawback: "显性菌相 +18；高负荷易冲破菌蚀红线"
        }
      ]
    },
    illusion: {
      id: "illusion",
      name: "幻梦脑孢菌",
      path: "illusion",
      artKey: "pathogen_illusion",
      tagline: "脑沟寄生迷梦菌丝，洞穿先机欺天瞒地",
      stages: [
        {
          tier: 1,
          name: "初染·幽孢窥心",
          costItem: "yin_dew",
          costQty: 3,
          stones: 35,
          daoGain: 60,
          mutationAdd: 8,
          corrosionAdd: 12,
          benefit: "天生 12% 孢雾闪避；精准显示敌方蓄力弱点与反制提示",
          drawback: "最大气血上限 -6%"
        },
        {
          tier: 2,
          name: "脉融·迷魂重影",
          costItem: "ghost_spore",
          costQty: 3,
          stones: 105,
          daoGain: 120,
          mutationAdd: 13,
          corrosionAdd: 16,
          benefit: "敌方陷入【致幻】时有 40% 概率挥空或自伤；开局自带 1 层【孢子替身】",
          drawback: "显性菌相 +13；菌蚀突破 80 时反噬伤害略增"
        },
        {
          tier: 3,
          name: "菌化·梦魇真瞳",
          costItem: "mother_ichor",
          costQty: 1,
          stones: 280,
          daoGain: 220,
          mutationAdd: 18,
          corrosionAdd: 22,
          benefit: "闪避成功立刻偷取 18 点真元并叠 2 层致幻；杀招命中降低敌方伤害 20%",
          drawback: "显性菌相 +18；瞳孔化作苍紫菌轮"
        }
      ]
    }
  };

  // ==================== 18 种菌材、口粮、触媒与丹散 ====================
  const ITEMS = {
    rot_ash: { id: "rot_ash", name: "腐木灰", cat: "feed", path: "rot", price: 8, feedVal: 36, desc: "一转毒腐菇口粮 · 喂食 +36 饱食" },
    beast_blood: { id: "beast_blood", name: "兽血囊", cat: "feed", path: "blood", price: 10, feedVal: 36, desc: "一转血霉菇与血脉口粮 · 喂食 +36 饱食" },
    bone_dust: { id: "bone_dust", name: "碎骨粉", cat: "feed", path: "bone", price: 10, feedVal: 36, desc: "一转骨癣菇口粮 · 喂食 +36 饱食" },
    thunder_ash: { id: "thunder_ash", name: "雷焦砂", cat: "feed", path: "thunder", price: 14, feedVal: 38, desc: "一二转雷丝菇口粮与炼材" },
    yin_dew: { id: "yin_dew", name: "阴潭露", cat: "feed", path: "illusion", price: 14, feedVal: 38, desc: "一二转幻孢菇口粮与炼材" },
    clear_herb: { id: "clear_herb", name: "清心草", cat: "util", path: "meta", price: 12, feedVal: 40, corrDrop: 18, desc: "伪肤菇口粮 · 亦可直接吞服降 18 菌蚀" },
    mire_mud: { id: "mire_mud", name: "毒沼泥", cat: "feed", path: "rot", price: 26, feedVal: 46, desc: "二三转毒腐菇口粮与升转触媒" },
    blood_plasma: { id: "blood_plasma", name: "精血浆", cat: "battle", path: "blood", price: 32, feedVal: 46, healPct: 0.28, desc: "二三转血霉口粮 · 战斗服用瞬回 28% 气血" },
    rock_marrow: { id: "rock_marrow", name: "玄岩骨粉", cat: "feed", path: "bone", price: 30, feedVal: 46, desc: "二三转骨癣菇口粮与炼材" },
    spirit_marrow: { id: "spirit_marrow", name: "灵髓露", cat: "elixir", path: "meta", price: 42, feedVal: 55, expGain: 90, desc: "聚元母菇口粮 · 服用直接冲涨 +90 菌窍修为" },
    violet_ash: { id: "violet_ash", name: "紫雷晶灰", cat: "feed", path: "thunder", price: 48, feedVal: 52, desc: "三四转雷丝菇口粮与雷道高阶炼材" },
    ghost_spore: { id: "ghost_spore", name: "鬼面孢粉", cat: "feed", path: "illusion", price: 48, feedVal: 52, desc: "三四转幻孢菇口粮与幻道高阶炼材" },
    calm_powder: { id: "calm_powder", name: "稳菌散", cat: "battle", path: "meta", price: 28, corrDrop: 30, desc: "炼菇稳炉成功率 +18% · 战斗服用降 30 菌蚀" },
    spore_bomb: { id: "spore_bomb", name: "爆孢毒囊", cat: "battle", path: "rot", price: 24, desc: "战斗投掷：强破护盾并叠 3 层【腐斑】" },
    wild_cage: { id: "wild_cage", name: "收菌竹筒", cat: "tool", path: "meta", price: 22, desc: "战后搜刮残血野菇或敌修遗菇时大幅提高捕获率" },
    five_poison_sap: { id: "five_poison_sap", name: "五毒菌浆", cat: "feed", path: "rot", price: 95, feedVal: 65, expGain: 180, desc: "四五转高阶菇通用珍稀口粮 · 亦可冲涨 +180 修为" },
    ancient_marrow: { id: "ancient_marrow", name: "太古骨髓", cat: "elixir", path: "bone", price: 130, feedVal: 72, expGain: 260, desc: "五转骨皇口粮 · 亦可吞服冲涨 +260 菌窍修为" },
    mother_ichor: { id: "mother_ichor", name: "太古母菌液", cat: "elixir", path: "meta", price: 240, feedVal: 90, aptitudeUp: true, desc: "六转仙菇口粮 · 直接吞服可逆天冲破窍壁、提升一档菌窍资质！" }
  };

  // ==================== 25 株正统菇 + 4 株隐藏败炼畸变菇 ====================
  const MUSHROOMS = {
    // 一转 (6)
    toxic_umbrella: {
      id: "toxic_umbrella", name: "毒伞菇", rank: 1, path: "rot", role: "攻伐",
      feedItem: "rot_ash", hungerRate: 10, essenceCost: 16, corrAdd: 4, cd: 2.2, mult: 1.15,
      effect: "rot_stack", effVal: 2, price: 32, artKey: "gu_toxic_umbrella",
      desc: "喷吐翠绿腐孢造成伤害，附加 2 层【腐斑】持续蚀血融盾。",
      lore: "腐沼湿林最常见却最阴毒的一转野菇，伞褶渗出青黑菌液。"
    },
    blood_speck: {
      id: "blood_speck", name: "血斑菌", rank: 1, path: "blood", role: "攻伐",
      feedItem: "beast_blood", hungerRate: 11, essenceCost: 18, corrAdd: 5, cd: 2.4, mult: 1.25,
      effect: "lifesteal", effVal: 0.34, price: 36, artKey: "gu_blood_speck",
      desc: "血丝突刺造成伤害，并将 34% 伤害化作气血反哺宿主。",
      lore: "生于兽尸颈侧的暗红小菌，若三日不见血腥便会倒吸宿主指血。"
    },
    bone_lichen: {
      id: "bone_lichen", name: "白骨藓", rank: 1, path: "bone", role: "防御",
      feedItem: "bone_dust", hungerRate: 9, essenceCost: 17, corrAdd: 3, cd: 3.1, mult: 0.55,
      effect: "shield", effVal: 0.22, price: 34, artKey: "gu_bone_lichen",
      desc: "令体表瞬生 22% 最大生命【骨菌甲】，并轻微震击近身之敌。",
      lore: "像苍白苔藓般附着于前臂，受击时硬化如千年兽骨。"
    },
    volt_thread: {
      id: "volt_thread", name: "电丝菌", rank: 1, path: "thunder", role: "攻伐",
      feedItem: "thunder_ash", hungerRate: 10, essenceCost: 18, corrAdd: 5, cd: 2.0, mult: 1.10,
      effect: "interrupt_light", effVal: 0.45, price: 38, artKey: "gu_volt_thread",
      desc: "疾速射出幽蓝雷丝，削减敌方蓄力条 45%，可打断轻蓄力。",
      lore: "雷击枯木裂隙里窜出的细长菌丝，触之指尖发麻。"
    },
    mist_spore: {
      id: "mist_spore", name: "迷魂孢", rank: 1, path: "illusion", role: "诡道",
      feedItem: "yin_dew", hungerRate: 9, essenceCost: 16, corrAdd: 4, cd: 2.8, mult: 0.85,
      effect: "hallucinate", effVal: 2, price: 36, artKey: "gu_mist_spore",
      desc: "撒出苍紫迷孢，令敌方陷入 2 层【致幻】（攻击易偏斜自伤）。",
      lore: "轻轻一捏便炸开细密紫雾，吸入者眼前浮现万千重影。"
    },
    skin_veil: {
      id: "skin_veil", name: "伪肤菇", rank: 1, path: "meta", role: "辅助",
      feedItem: "clear_herb", hungerRate: 8, essenceCost: 14, corrAdd: -12, cd: 4.0, mult: 0,
      effect: "calm_veil", effVal: 14, price: 42, artKey: "gu_skin_veil",
      desc: "平时在菌窍内自动遮蔽 35 点显性菌相；战时催动立降 14 点菌蚀并回少许护甲。",
      lore: "魔道菌修混入正道坊市的保命圣物，薄如蝉翼贴合肌理。"
    },

    // 二转 (6)
    corrode_cap: {
      id: "corrode_cap", name: "蚀甲腐菌", rank: 2, path: "rot", role: "攻伐",
      feedItem: "mire_mud", hungerRate: 15, essenceCost: 26, corrAdd: 7, cd: 2.7, mult: 1.55,
      effect: "shred_detonate", effVal: 2, price: 96, artKey: "gu_corrode_cap",
      desc: "强力粉碎敌方护甲并叠 2 层【腐斑】，对已有腐斑目标额外追加蚀穿伤害。",
      lore: "二转毒腐精粹，所过之处连玄铁法盾都化为脓水。"
    },
    leech_crimson: {
      id: "leech_crimson", name: "吸血红伞", rank: 2, path: "blood", role: "攻伐",
      feedItem: "blood_plasma", hungerRate: 16, essenceCost: 24, corrAdd: 8, cd: 2.6, mult: 1.78,
      effect: "blood_pact", effVal: 0.45, price: 105, artKey: "gu_leech_crimson",
      desc: "自燃 6% 气血换取 1.78 倍血刃重击，吸血 45% 并叠 1 层【血瘟】。",
      lore: "伞面宛如凝血玛瑙，嗜饮强敌鲜血方肯安静。"
    },
    iron_bone_cap: {
      id: "iron_bone_cap", name: "铁皮骨菇", rank: 2, path: "bone", role: "防御",
      feedItem: "rock_marrow", hungerRate: 14, essenceCost: 25, corrAdd: 5, cd: 3.4, mult: 0.72,
      effect: "thorn_shield", effVal: 0.34, price: 98, artKey: "gu_iron_bone_cap",
      desc: "铸成 34% 最大生命重骨菌甲，并开启【骨刺反伤】持续 5 秒。",
      lore: "菇盖坚硬如黑铁铸盾，边缘密布锯齿状骨棱。"
    },
    shock_umbrella: {
      id: "shock_umbrella", name: "惊雷伞", rank: 2, path: "thunder", role: "攻伐",
      feedItem: "thunder_ash", hungerRate: 15, essenceCost: 27, corrAdd: 7, cd: 2.9, mult: 1.52,
      effect: "hard_interrupt", effVal: 1.4, price: 104, artKey: "gu_shock_umbrella",
      desc: "猛劈惊雷菌弧！强制打断敌方蓄力大招并麻痹晕眩 1.4 秒！",
      lore: "开伞刹那炸响焦雷，乃破除强敌杀招的二转利器。"
    },
    decoy_cocoon: {
      id: "decoy_cocoon", name: "替身菌茧", rank: 2, path: "illusion", role: "防御",
      feedItem: "yin_dew", hungerRate: 14, essenceCost: 26, corrAdd: 6, cd: 4.5, mult: 0,
      effect: "decoy", effVal: 1, price: 108, artKey: "gu_decoy_cocoon",
      desc: "织出 1 层【孢子替身】完全抵消下一次敌方攻击，并返还敌方 2 层致幻！",
      lore: "危急关头替宿主化作一团爆散孢丝，真身悄然退走三丈。"
    },
    essence_mother: {
      id: "essence_mother", name: "聚元母菇", rank: 2, path: "meta", role: "辅助",
      feedItem: "spirit_marrow", hungerRate: 15, essenceCost: 0, corrAdd: 6, cd: 5.2, mult: 0,
      effect: "restore_essence", effVal: 46, price: 120, artKey: "gu_essence_mother",
      desc: "零耗催动！瞬间榨取回复 46 点菌窍真元，并降低 8 点菌蚀。",
      lore: "低资质寒门菌修梦寐以求的续元重宝，菌腔内藏着微缩灵泉。"
    },

    // 三转 (5)
    plague_matriarch: {
      id: "plague_matriarch", name: "万瘟毒母", rank: 3, path: "rot", role: "攻伐",
      feedItem: "mire_mud", hungerRate: 21, essenceCost: 38, corrAdd: 10, cd: 3.1, mult: 1.95,
      effect: "plague_burst", effVal: 3, price: 245, artKey: "gu_plague_matriarch",
      desc: "铺天腐雾直叠 3 层【腐斑】并引爆所有腐斑造成巨额瘟毒真伤！",
      lore: "伞下垂落数百囊泡，每一枚皆蕴一城瘟疫。"
    },
    blood_skull_cap: {
      id: "blood_skull_cap", name: "血颅洗窍菇", rank: 3, path: "blood", role: "秘菇",
      feedItem: "blood_plasma", hungerRate: 22, essenceCost: 36, corrAdd: 12, cd: 3.3, mult: 2.10,
      effect: "blood_skull", effVal: 0.55, price: 290, artKey: "gu_blood_skull_cap",
      desc: "【可于菌窍内吞噬炼化，逆天提升一档资质！】战时催动亦能燃血暴斩并吸血 55%。",
      lore: "魔道禁方所炼之菇，形似赤玉骷髅，能强行冲破天生资质桎梏！"
    },
    bone_king_cap: {
      id: "bone_king_cap", name: "白骨菌王", rank: 3, path: "bone", role: "攻防",
      feedItem: "rock_marrow", hungerRate: 20, essenceCost: 36, corrAdd: 9, cd: 3.3, mult: 1.65,
      effect: "shield_slam", effVal: 1.15, price: 240, artKey: "gu_bone_king_cap",
      desc: "先叠 24% 骨菌甲，再附加当前护甲值 115% 的毁灭骨矛重击！",
      lore: "枯骨松窟千年骨脉孕育出的菌中王者，攻守一体。"
    },
    abyss_volt_web: {
      id: "abyss_volt_web", name: "九幽雷丝网", rank: 3, path: "thunder", role: "攻伐",
      feedItem: "violet_ash", hungerRate: 21, essenceCost: 38, corrAdd: 11, cd: 3.2, mult: 1.88,
      effect: "volt_web", effVal: 1.6, price: 255, artKey: "gu_abyss_volt_web",
      desc: "张开高压雷丝菌网：打断并麻痹 1.6 秒，且敌方每次行动反遭雷殛！",
      lore: "幽蓝雷丝结成天罗地网，猎物愈挣扎愈被高压烤焦。"
    },
    thousand_face_cap: {
      id: "thousand_face_cap", name: "千面幻菇", rank: 3, path: "illusion", role: "诡道",
      feedItem: "ghost_spore", hungerRate: 20, essenceCost: 35, corrAdd: 9, cd: 3.6, mult: 1.68,
      effect: "steal_mirror", effVal: 3, price: 250, artKey: "gu_thousand_face_cap",
      desc: "窃取敌方护盾、附加 3 层致幻，并生成 1 层替身菌茧！",
      lore: "菇伞表面不断浮现曾被它吞噬之修士的痛苦面孔。"
    },

    // 四转 (4)
    abyss_rot_cap: {
      id: "abyss_rot_cap", name: "灭世腐渊菇", rank: 4, path: "rot", role: "攻伐",
      feedItem: "five_poison_sap", hungerRate: 27, essenceCost: 52, corrAdd: 14, cd: 3.4, mult: 2.45,
      effect: "abyss_rot", effVal: 4, price: 520, artKey: "gu_abyss_rot_cap",
      desc: "撕裂敌方护罩并叠 4 层腐斑，每层腐斑直接融化敌方最大生命！",
      lore: "四转腐道凶物，连金丹护体罩都在呼吸间腐成黑泥。"
    },
    asura_blood_cap: {
      id: "asura_blood_cap", name: "修罗血海菇", rank: 4, path: "blood", role: "攻伐",
      feedItem: "five_poison_sap", hungerRate: 28, essenceCost: 50, corrAdd: 15, cd: 3.2, mult: 2.55,
      effect: "asura_drain", effVal: 0.65, price: 540, artKey: "gu_asura_blood_cap",
      desc: "卷起猩红血霉浪潮，吸血 65% 且溢出治疗全额化作血盾！",
      lore: "曾屠灭三座魔道盐寨方凝聚而成的四转血海魔菇。"
    },
    sky_volt_brain: {
      id: "sky_volt_brain", name: "天雷菌脑", rank: 4, path: "thunder", role: "攻伐",
      feedItem: "violet_ash", hungerRate: 27, essenceCost: 48, corrAdd: 14, cd: 3.0, mult: 2.38,
      effect: "overclock_stun", effVal: 2.0, price: 530, artKey: "gu_sky_volt_brain",
      desc: "神经超频：强断并麻痹 2.0 秒，同时立刻返还 30 点真元！",
      lore: "形似搏动的蓝紫脑髓，雷光顺着菌丝如思考般流窜。"
    },
    nightmare_cap: {
      id: "nightmare_cap", name: "梦魇孢尊", rank: 4, path: "illusion", role: "诡道",
      feedItem: "ghost_spore", hungerRate: 26, essenceCost: 50, corrAdd: 13, cd: 3.8, mult: 2.20,
      effect: "nightmare_lock", effVal: 2.4, price: 530, artKey: "gu_nightmare_cap",
      desc: "拉入孢梦死境：彻底清空敌方蓄力、定身 2.4 秒并叠 3 层致幻！",
      lore: "见者魂魄离窍，于幻境中反复经历自己最恐惧的死法。"
    },

    // 五转 (2)
    hundred_plague_cap: {
      id: "hundred_plague_cap", name: "苍生百病菇", rank: 5, path: "rot", role: "巅峰",
      feedItem: "five_poison_sap", hungerRate: 34, essenceCost: 66, corrAdd: 16, cd: 3.5, mult: 2.75,
      effect: "all_pathogens", effVal: 0.22, price: 1120, artKey: "gu_hundred_plague_cap",
      desc: "体内每接种 1 种不同流派病菌，伤害额外 +22% 并附带全流派复合减益！",
      lore: "五转巅峰魔道至宝，伞盖斑纹囊括世间百病之相。"
    },
    immortal_bone_cap: {
      id: "immortal_bone_cap", name: "骨皇不死菌", rank: 5, path: "bone", role: "巅峰",
      feedItem: "ancient_marrow", hungerRate: 33, essenceCost: 62, corrAdd: 12, cd: 4.0, mult: 2.25,
      effect: "undying_bone", effVal: 0.55, price: 1100, artKey: "gu_immortal_bone_cap",
      desc: "叠 55% 极厚不死骨甲并重砸反震；装配时每战自动抵挡一次致死并蜕壳回血 45%！",
      lore: "哪怕肉身碎成齑粉，只要骨髓里这株白菌尚存，便能破骨重生。"
    },

    // 六转仙菇 (2)
    spring_autumn_cap: {
      id: "spring_autumn_cap", name: "六转仙菇·春秋蜕菌", rank: 6, path: "meta", role: "仙菇",
      feedItem: "mother_ichor", hungerRate: 42, essenceCost: 72, corrAdd: -32, cd: 4.8, mult: 2.95,
      effect: "spring_autumn", effVal: 0.42, price: 2800, artKey: "gu_spring_autumn_cap",
      desc: "逆转光阴之仙菇！清减 32 菌蚀、回溯恢复 42% 气血、并轰出无视护甲的岁月蚀斩！",
      lore: "形如蝉蜕与枯荣菌伞交融，一岁一枯荣，可逆乱光阴长河。"
    },
    mother_hive_cap: {
      id: "mother_hive_cap", name: "六转仙菇·万菌母巢", rank: 6, path: "illusion", role: "仙菇",
      feedItem: "mother_ichor", hungerRate: 44, essenceCost: 78, corrAdd: 16, cd: 4.2, mult: 3.45,
      effect: "mother_hive", effVal: 4, price: 3200, artKey: "gu_mother_hive_cap",
      desc: "执掌五域母菌之威！融盾 + 4 腐斑 + 麻痹 + 吸血 + 巨额道痕共振！",
      lore: "吞尽太古腐潮本源所炼仙菇，一念之间万千菌丝听令而生。"
    },

    // 4 株隐藏败炼畸变异种菇（黑市买不到，唯有赌败炼方有奇缘！）
    mut_mad_laugh: {
      id: "mut_mad_laugh", name: "畸变·笑面疯孢", rank: 2, path: "illusion", role: "异种", mutated: true,
      feedItem: "yin_dew", hungerRate: 13, essenceCost: 22, corrAdd: 11, cd: 2.5, mult: 1.72,
      effect: "mad_laugh", effVal: 3, price: 240, artKey: "gu_mut_mad_laugh",
      desc: "【败炼异种】诡笑爆孢：叠 3 层致幻并令敌方下招反噬自身，菌蚀越高伤害越狂！",
      lore: "炼炉失控时由疯癫残魂与毒孢融合出的异端，伞面裂开一张咧嘴狂笑。"
    },
    mut_blood_bone: {
      id: "mut_blood_bone", name: "畸变·双生血骨菇", rank: 3, path: "blood", role: "异种", mutated: true,
      feedItem: "blood_plasma", hungerRate: 18, essenceCost: 32, corrAdd: 11, cd: 2.9, mult: 2.05,
      effect: "blood_bone_twin", effVal: 0.35, price: 420, artKey: "gu_mut_blood_bone",
      desc: "【败炼异种】双伞共生：同时享受血道与骨道双道痕增幅，吸血 35% 并叠 26% 骨甲！",
      lore: "红白双茎缠绕生长的禁忌畸变体，在黑市拍卖会被视作奇货。"
    },
    mut_reverse_volt: {
      id: "mut_reverse_volt", name: "畸变·倒流腐雷菌", rank: 3, path: "thunder", role: "异种", mutated: true,
      feedItem: "violet_ash", hungerRate: 19, essenceCost: 34, corrAdd: 12, cd: 2.6, mult: 2.08,
      effect: "reverse_volt", effVal: 2, price: 460, artKey: "gu_mut_reverse_volt",
      desc: "【败炼异种】同时触发雷丝打断与腐斑引爆，每爆 1 层腐斑返还 8 点真元！",
      lore: "翠毒与紫雷本应相斥，却在爆炉刹那坍缩成逆流放电的毒雷菌。"
    },
    mut_blind_eater: {
      id: "mut_blind_eater", name: "畸变·噬窍盲菇", rank: 4, path: "rot", role: "异种", mutated: true,
      feedItem: "five_poison_sap", hungerRate: 24, essenceCost: 42, corrAdd: 15, cd: 3.1, mult: 2.68,
      effect: "blind_eater", effVal: 0.25, price: 780, artKey: "gu_mut_blind_eater",
      desc: "【败炼异种】直接啃噬敌方 25% 当前蓄力并转化为自身真元，无视一半护甲！",
      lore: "无眼无伞，唯有一张不断吞咽灵机的菌丝盲口。"
    }
  };

  // ==================== 16 张正统炼菇方（含残方收集体系） ====================
  const REFINE_RECIPES = [
    { id: "rec_corrode_cap", outId: "corrode_cap", mainId: "toxic_umbrella", auxId: "toxic_umbrella", catalyst: "mire_mud", catQty: 1, baseRate: 0.78, stones: 30, desc: "双毒伞合毒沼泥，提纯二转【蚀甲腐菌】。" },
    { id: "rec_leech_crimson", outId: "leech_crimson", mainId: "blood_speck", auxId: "toxic_umbrella", catalyst: "blood_plasma", catQty: 1, baseRate: 0.76, stones: 34, desc: "血斑吞毒伞浸精血浆，炼成二转【吸血红伞】。" },
    { id: "rec_iron_bone_cap", outId: "iron_bone_cap", mainId: "bone_lichen", auxId: "bone_lichen", catalyst: "rock_marrow", catQty: 1, baseRate: 0.80, stones: 30, desc: "双白骨藓熔玄岩骨粉，铸成二转【铁皮骨菇】。" },
    { id: "rec_shock_umbrella", outId: "shock_umbrella", mainId: "volt_thread", auxId: "volt_thread", catalyst: "thunder_ash", catQty: 2, baseRate: 0.76, stones: 34, desc: "双电丝菌引双份雷焦砂，凝成二转【惊雷伞】。" },
    { id: "rec_decoy_cocoon", outId: "decoy_cocoon", mainId: "mist_spore", auxId: "skin_veil", catalyst: "yin_dew", catQty: 2, baseRate: 0.78, stones: 34, desc: "迷魂孢缠伪肤菇浸阴潭露，织成二转【替身菌茧】。" },
    { id: "rec_essence_mother", outId: "essence_mother", mainId: "skin_veil", auxId: "mist_spore", catalyst: "spirit_marrow", catQty: 1, baseRate: 0.74, stones: 40, desc: "伪肤化囊吸灵髓露，炼成续元重宝【聚元母菇】。" },

    { id: "rec_plague_matriarch", outId: "plague_matriarch", mainId: "corrode_cap", auxId: "toxic_umbrella", catalyst: "mire_mud", catQty: 3, baseRate: 0.62, stones: 85, desc: "蚀甲腐菌吞噬同源毒菇，升转三转【万瘟毒母】。" },
    { id: "rec_blood_skull_cap", outId: "blood_skull_cap", mainId: "leech_crimson", auxId: "bone_lichen", catalyst: "blood_plasma", catQty: 3, baseRate: 0.58, stones: 110, desc: "魔道禁方！以红伞融白骨精血，炼成逆改资质的【血颅洗窍菇】！" },
    { id: "rec_bone_king_cap", outId: "bone_king_cap", mainId: "iron_bone_cap", auxId: "bone_lichen", catalyst: "rock_marrow", catQty: 3, baseRate: 0.64, stones: 85, desc: "铁皮骨菇吞骸成王，炼成三转【白骨菌王】。" },
    { id: "rec_abyss_volt_web", outId: "abyss_volt_web", mainId: "shock_umbrella", auxId: "volt_thread", catalyst: "violet_ash", catQty: 2, baseRate: 0.60, stones: 92, desc: "惊雷伞织入紫雷晶灰，成三转【九幽雷丝网】。" },
    { id: "rec_thousand_face_cap", outId: "thousand_face_cap", mainId: "decoy_cocoon", auxId: "mist_spore", catalyst: "ghost_spore", catQty: 2, baseRate: 0.62, stones: 92, desc: "替身茧吞鬼面孢粉，化三转【千面幻菇】。" },

    { id: "rec_abyss_rot_cap", outId: "abyss_rot_cap", mainId: "plague_matriarch", auxId: "corrode_cap", catalyst: "five_poison_sap", catQty: 2, baseRate: 0.48, stones: 190, desc: "万瘟毒母吸五毒菌浆，晋升四转【灭世腐渊菇】。" },
    { id: "rec_asura_blood_cap", outId: "asura_blood_cap", mainId: "blood_skull_cap", auxId: "leech_crimson", catalyst: "five_poison_sap", catQty: 2, baseRate: 0.46, stones: 210, desc: "血颅融红伞，凝成四转魔宝【修罗血海菇】。" },
    { id: "rec_sky_volt_brain", outId: "sky_volt_brain", mainId: "abyss_volt_web", auxId: "shock_umbrella", catalyst: "violet_ash", catQty: 4, baseRate: 0.48, stones: 195, desc: "九幽雷网坍缩成四转【天雷菌脑】。" },
    { id: "rec_nightmare_cap", outId: "nightmare_cap", mainId: "thousand_face_cap", auxId: "decoy_cocoon", catalyst: "ghost_spore", catQty: 4, baseRate: 0.48, stones: 195, desc: "千面幻菇入梦成尊，炼成四转【梦魇孢尊】。" },

    { id: "rec_hundred_plague_cap", outId: "hundred_plague_cap", mainId: "abyss_rot_cap", auxId: "asura_blood_cap", catalyst: "five_poison_sap", catQty: 3, baseRate: 0.36, stones: 380, desc: "腐血双道合炉！炼就五转巅峰【苍生百病菇】！" },
    { id: "rec_immortal_bone_cap", outId: "immortal_bone_cap", mainId: "bone_king_cap", auxId: "iron_bone_cap", catalyst: "ancient_marrow", catQty: 2, baseRate: 0.38, stones: 360, desc: "白骨菌王浸太古骨髓，铸就五转不死【骨皇不死菌】！" },
    { id: "rec_spring_autumn_cap", outId: "spring_autumn_cap", mainId: "nightmare_cap", auxId: "essence_mother", catalyst: "mother_ichor", catQty: 2, baseRate: 0.28, stones: 680, desc: "逆天仙方！以梦魇孢尊合聚元母菇浸太古母菌液，炼六转仙菇【春秋蜕菌】！" },
    { id: "rec_mother_hive_cap", outId: "mother_hive_cap", mainId: "hundred_plague_cap", auxId: "sky_volt_brain", catalyst: "mother_ichor", catQty: 3, baseRate: 0.26, stones: 760, desc: "至高仙方！百病合天雷吞母菌液，炼成六转仙菇【万菌母巢】！" }
  ];

  // ==================== 12 套真传菌道杀招（自由拼装时命中真传即触发真名与特效！） ====================
  const SIGNATURE_KILLER_MOVES = [
    {
      id: "km_rot_mist", name: "杀招 · 腐雾蚀心岚", path: "rot",
      matchCore: ["toxic_umbrella", "corrode_cap", "plague_matriarch", "abyss_rot_cap"],
      matchAuxPaths: ["illusion"],
      multBonus: 0.65, corrDiscount: 4, effect: "rot_mist_storm",
      desc: "腐雾与迷孢交织：强力碎甲 + 叠 4 层腐斑 + 2 层致幻！"
    },
    {
      id: "km_blood_bone", name: "杀招 · 血骨修罗铠", path: "blood",
      matchCore: ["blood_speck", "leech_crimson", "blood_skull_cap", "asura_blood_cap", "mut_blood_bone"],
      matchAuxPaths: ["bone"],
      multBonus: 0.62, corrDiscount: 4, effect: "blood_bone_armor",
      desc: "以骨为铠、以血为刃：暴斩吸血 45% 并瞬铸 32% 骨菌甲！"
    },
    {
      id: "km_volt_rot", name: "杀招 · 雷毒穿神经", path: "thunder",
      matchCore: ["volt_thread", "shock_umbrella", "abyss_volt_web", "sky_volt_brain", "mut_reverse_volt"],
      matchAuxPaths: ["rot"],
      multBonus: 0.72, corrDiscount: 4, effect: "volt_rot_pierce",
      desc: "高压雷丝引爆腐斑！强制打断敌方蓄力，按敌方腐斑层数追加巨额雷穿伤！"
    },
    {
      id: "km_phantom_volt", name: "杀招 · 鬼孢惊雷闪", path: "illusion",
      matchCore: ["mist_spore", "decoy_cocoon", "thousand_face_cap", "nightmare_cap", "mut_mad_laugh"],
      matchAuxPaths: ["thunder"],
      multBonus: 0.62, corrDiscount: 5, effect: "phantom_volt_flash",
      desc: "留下一具替身菌茧后雷闪贯胸，强制打断并令敌方陷入致幻！"
    },
    {
      id: "km_bone_veil", name: "杀招 · 枯骨敛息阵", path: "bone",
      matchCore: ["bone_lichen", "iron_bone_cap", "bone_king_cap", "immortal_bone_cap"],
      matchAuxPaths: ["meta"],
      multBonus: 0.45, corrDiscount: 10, effect: "bone_calm_fortress",
      desc: "极稳防守杀招：铸就 42% 极厚骨甲、立降 20 点菌蚀并回复 25 真元！"
    },
    {
      id: "km_blood_plague", name: "杀招 · 血瘟爆髓诀", path: "blood",
      matchCore: ["leech_crimson", "blood_skull_cap", "asura_blood_cap", "blood_speck"],
      matchAuxPaths: ["rot"],
      multBonus: 0.85, corrDiscount: 3, effect: "blood_plague_detonate",
      desc: "引爆敌方全部腐斑化作血爆，将伤害 50% 吸回己身！"
    },
    {
      id: "km_bone_spear", name: "杀招 · 万骨穿云矛", path: "bone",
      matchCore: ["bone_king_cap", "iron_bone_cap", "immortal_bone_cap"],
      matchAuxPaths: ["thunder"],
      multBonus: 0.78, corrDiscount: 4, effect: "bone_thunder_spear",
      desc: "将当前骨菌甲化作雷骨长矛贯穿敌躯，无视一半护甲并晕眩 1.6 秒！"
    },
    {
      id: "km_volt_cage", name: "杀招 · 九幽雷孢狱", path: "thunder",
      matchCore: ["abyss_volt_web", "sky_volt_brain", "shock_umbrella"],
      matchAuxPaths: ["illusion"],
      multBonus: 0.75, corrDiscount: 4, effect: "volt_illusion_cage",
      desc: "雷丝幻牢锁死敌修！麻痹 1.8 秒 + 3 层致幻 + 高压反伤网！"
    },
    {
      id: "km_nightmare_mirror", name: "杀招 · 千面梦魇劫", path: "illusion",
      matchCore: ["nightmare_cap", "thousand_face_cap"],
      matchAuxPaths: ["rot"],
      multBonus: 0.72, corrDiscount: 5, effect: "nightmare_rot_mirror",
      desc: "窃取敌盾、定身 2.2 秒并让敌方在幻梦中自受腐斑剧毒！"
    },
    {
      id: "km_asura_abyss", name: "杀招 · 腐渊修罗潮", path: "rot",
      matchCore: ["abyss_rot_cap", "plague_matriarch"],
      matchAuxPaths: ["blood"],
      multBonus: 0.92, corrDiscount: 3, effect: "asura_abyss_tide",
      desc: "腐渊与血海同覆：融盾 + 5 层腐斑 + 55% 吸血转血盾！"
    },
    {
      id: "km_hundred_diseases", name: "杀招 · 苍生百病灭度", path: "rot",
      matchCore: ["hundred_plague_cap"],
      matchAuxPaths: ["blood", "bone", "thunder", "illusion"],
      multBonus: 1.05, corrDiscount: 5, effect: "hundred_plague_nova",
      desc: "五转灭世杀招：按主角已接种病菌流派数成倍爆发全状态瘟灾！"
    },
    {
      id: "km_mother_ascend", name: "仙道杀招 · 太古万菌归一", path: "meta",
      matchCore: ["mother_hive_cap", "spring_autumn_cap"],
      matchAuxPaths: ["rot", "blood", "bone", "thunder", "illusion", "meta"],
      multBonus: 1.35, corrDiscount: 12, effect: "immortal_convergence",
      desc: "六转仙道绝杀！回血降蚀 + 全流派道痕共振 + 强制镇压破招！"
    }
  ];

  // ==================== 5 域地标（山寨 / 鬼市 / 残碑 / 秘境 / 域主巢穴） ====================
  const LANDMARKS = [
    // 第一域：腐沼湿林
    { id: "town_qingshan", region: "rot_mire", type: "righteous_town", name: "青菌山寨", x: 560, y: 1860, radius: 52, desc: "正道小型菌寨。交易常规菇材、稳菌散与一二转正统菇方；显性菌相过高会被盘查加价。" },
    { id: "stele_rot", region: "rot_mire", type: "stele", name: "腐沼古菌碑", x: 1120, y: 1580, radius: 34, recipeId: "rec_plague_matriarch", expReward: 42, desc: "长满翠绿菌斑的残碑，参悟可拓印三转残方并领悟毒腐道痕。" },
    { id: "boss_rot", region: "rot_mire", type: "boss", name: "腐沼毒蛟潭", x: 1280, y: 2040, radius: 46, bossId: "mire_hydra", desc: "第一域霸主【腐沼毒蛟】盘踞之地，击杀夺取二转精材与突破契机。" },
    { id: "rift_mire", region: "rot_mire", type: "expedition", name: "腐根古菌窟", x: 640, y: 1460, radius: 38, tier: 1, desc: "五层分支随机古菌秘境（一~二转），暗藏野菇巢、毒祭坛与畸变泉。" },

    // 第二域：枯骨松窟
    { id: "town_bone_market", region: "bone_pine", type: "black_market", name: "枯骨鬼市", x: 620, y: 690, radius: 54, desc: "魔道与散修云集的地下鬼市！无视菌相盘查，收购高转菇、售卖三转禁方与畸变触媒。" },
    { id: "stele_bone", region: "bone_pine", type: "stele", name: "白骨炼菌碑", x: 1160, y: 460, radius: 34, recipeId: "rec_bone_king_cap", expReward: 75, desc: "刻满枯骨阵纹的古碑，参悟可得【白骨菌王】残方与骨道道痕。" },
    { id: "boss_bone", region: "bone_pine", type: "boss", name: "枯骨松王陵", x: 1240, y: 880, radius: 46, bossId: "bone_treant", desc: "第二域霸主【枯骨松王】所在，通体白骨反刺，切忌莽砍！" },
    { id: "rift_bone", region: "bone_pine", type: "expedition", name: "骸骨菌冢", x: 540, y: 420, radius: 38, tier: 2, desc: "五层随机古菌秘境（二~三转），盛产玄岩骨粉与三转残方。" },

    // 第三域：血锈盐漠
    { id: "town_blood_auction", region: "blood_salt", type: "auction_hub", name: "血锈万菌城", x: 2660, y: 1860, radius: 56, desc: "魔道血修与豪商共建的盐漠孤城，定期举办【五域万菌拍卖会】，流通四转秘方与洗窍重宝！" },
    { id: "stele_blood", region: "blood_salt", type: "stele", name: "血颅残碑", x: 2340, y: 1580, radius: 34, recipeId: "rec_asura_blood_cap", expReward: 125, desc: "浸满干涸暗血的邪碑，参悟可得四转【修罗血海菇】残方。" },
    { id: "boss_blood", region: "blood_salt", type: "boss", name: "赤煞血坛", x: 3120, y: 1960, radius: 48, bossId: "blood_fiend", desc: "第三域霸主【血锈魔修·厉煞】坐镇！嗜血狂斩威力绝伦，必带打断或替身！" },
    { id: "rift_blood", region: "blood_salt", type: "expedition", name: "血锈古战场", x: 2980, y: 1480, radius: 38, tier: 3, desc: "五层随机古菌秘境（三~四转），高风险高回报，可获五毒菌浆。" },

    // 第四域：雷焦菌岭
    { id: "town_thunder_sect", region: "thunder_ridge", type: "righteous_town", name: "青岚药宗外坊", x: 2640, y: 520, radius: 54, desc: "正道大宗药宗的执法外坊，囤积四五转高阶灵材与仙方线索；高恶名或高菌相者慎入！" },
    { id: "stele_thunder", region: "thunder_ridge", type: "stele", name: "九霄雷菌碑", x: 2320, y: 780, radius: 34, recipeId: "rec_sky_volt_brain", expReward: 180, desc: "焦黑雷石碑，参悟得四转【天雷菌脑】菇方与雷道道痕。" },
    { id: "boss_thunder", region: "thunder_ridge", type: "boss", name: "雷焦母伞崖", x: 3160, y: 680, radius: 48, bossId: "volt_matriarch", desc: "第四域霸主【雷焦母伞】盘踞绝巅，双相雷毒壳循环切换！" },
    { id: "rift_thunder", region: "thunder_ridge", type: "expedition", name: "焦雷菌峡", x: 2960, y: 920, radius: 38, tier: 4, desc: "五层随机古菌秘境（四~五转），直出五转珍材与四转野菇。" },

    // 第五域：太古母菌渊
    { id: "town_abyss_camp", region: "mother_abyss", type: "black_market", name: "母菌渊孤营", x: 1620, y: 1320, radius: 46, desc: "绝境求生者与疯癫散修搭起的最后补给营，流通太古母菌液与六转仙菇残方。" },
    { id: "stele_abyss", region: "mother_abyss", type: "stele", name: "太古仙菇碑", x: 1980, y: 1080, radius: 36, recipeId: "rec_spring_autumn_cap", expReward: 280, desc: "记录六转仙菇【春秋蜕菌】炼法的太古石碑！" },
    { id: "boss_abyss", region: "mother_abyss", type: "boss", name: "太古母菌王座", x: 1800, y: 1200, radius: 54, bossId: "ancient_mother", desc: "五域核心终极霸主【太古母菌尊】！战胜它将决定你踏入三大终极结局之一！" }
  ];

  // ==================== 野外采集菌点 ====================
  const HARVEST_NODES = [
    { id: "h_rot1", region: "rot_mire", name: "腐木菌堆", x: 740, y: 1680, item: "rot_ash", qty: [2, 4], bonusItem: "clear_herb" },
    { id: "h_rot2", region: "rot_mire", name: "阴湿孢潭", x: 1020, y: 1940, item: "yin_dew", qty: [1, 3], bonusItem: "mire_mud" },
    { id: "h_rot3", region: "rot_mire", name: "残兽血泥坑", x: 460, y: 1580, item: "beast_blood", qty: [2, 3], bonusItem: "bone_dust" },
    { id: "h_bone1", region: "bone_pine", name: "枯松骨冢", x: 760, y: 500, item: "bone_dust", qty: [2, 4], bonusItem: "rock_marrow" },
    { id: "h_bone2", region: "bone_pine", name: "玄岩寒缝", x: 1040, y: 740, item: "rock_marrow", qty: [1, 3], bonusItem: "yin_dew" },
    { id: "h_bone3", region: "bone_pine", name: "焦木雷裂", x: 480, y: 860, item: "thunder_ash", qty: [2, 3], bonusItem: "calm_powder" },
    { id: "h_blood1", region: "blood_salt", name: "赤锈血井", x: 2520, y: 1980, item: "blood_plasma", qty: [1, 3], bonusItem: "beast_blood" },
    { id: "h_blood2", region: "blood_salt", name: "毒盐腐洼", x: 2880, y: 1660, item: "mire_mud", qty: [2, 3], bonusItem: "five_poison_sap" },
    { id: "h_volt1", region: "thunder_ridge", name: "紫雷焦崖", x: 2480, y: 460, item: "violet_ash", qty: [1, 3], bonusItem: "thunder_ash" },
    { id: "h_volt2", region: "thunder_ridge", name: "鬼雾菌峡", x: 2860, y: 760, item: "ghost_spore", qty: [1, 3], bonusItem: "calm_powder" },
    { id: "h_abyss1", region: "mother_abyss", name: "太古骨脉泉", x: 1680, y: 1080, item: "ancient_marrow", qty: [1, 2], bonusItem: "five_poison_sap" },
    { id: "h_abyss2", region: "mother_abyss", name: "母菌渗液池", x: 1940, y: 1320, item: "mother_ichor", qty: [1, 1], bonusItem: "five_poison_sap" }
  ];

  // ==================== 5 大域首领（严格匹配收敛后战力曲线：每战 14~36s 真实意图博弈！） ====================
  const BOSSES = {
    mire_hydra: {
      id: "mire_hydra", name: "腐沼毒蛟", title: "第一域霸主 · 二转妖兽", rank: 2, region: "rot_mire",
      path: "rot", hp: 460, atk: 26, spd: 0.96, rewardStones: 115, rewardExp: 95,
      dropItem: "mire_mud", dropGu: "corrode_cap", dropHerb: "rot_spore_cap", artKey: "boss_mire_hydra",
      mech: "mire_regen_shell",
      mechName: "毒瘴回血壳",
      mechHint: "每两轮张开【毒瘴回血壳】并持续回血！用腐斑/碎甲病菌或杀招轰破护壳，否则它会越打越满血！"
    },
    bone_treant: {
      id: "bone_treant", name: "枯骨松王", title: "第二域霸主 · 三转菌木", rank: 3, region: "bone_pine",
      path: "bone", hp: 1080, atk: 36, spd: 0.92, rewardStones: 230, rewardExp: 180,
      dropItem: "rock_marrow", dropGu: "bone_king_cap", dropHerb: "bone_bark_cap", artKey: "boss_bone_treant",
      mech: "bone_thorn_stance",
      mechName: "百骨反刺阵",
      mechHint: "血量跌破阈值或周期竖起【百骨反刺】，此时硬砍遭 42% 反刺！趁反刺期叠骨甲/压菌蚀/致幻或惊雷打断！"
    },
    blood_fiend: {
      id: "blood_fiend", name: "血锈魔修·厉煞", title: "第三域霸主 · 三转巅峰魔修", rank: 3, region: "blood_salt",
      path: "blood", hp: 2450, atk: 68, spd: 1.04, rewardStones: 420, rewardExp: 320,
      dropItem: "blood_plasma", dropGu: "blood_skull_cap", dropHerb: "plague_lotus_cap", artKey: "boss_blood_fiend",
      mech: "blood_frenzy_cleave",
      mechName: "嗜血狂怒斩",
      mechHint: "蓄力【嗜血狂怒斩】造成 2.0 倍巨伤并吸血回命！看准头顶红条，务必留【雷丝打断】或开【替身菌茧】吃刀！"
    },
    volt_matriarch: {
      id: "volt_matriarch", name: "雷焦母伞", title: "第四域霸主 · 四转天菌", rank: 4, region: "thunder_ridge",
      path: "thunder", hp: 4650, atk: 112, spd: 1.06, rewardStones: 760, rewardExp: 540,
      dropItem: "violet_ash", dropGu: "sky_volt_brain", dropHerb: "thunder_crown_cap", artKey: "boss_volt_matriarch",
      mech: "dual_polarity",
      mechName: "双相雷毒壳",
      mechHint: "在【绝缘雷壳】与【抗毒血壳】间轮换！打被免疫的病菌流派反遭电击，顺克制流派进攻造成 1.38 倍破壳重创！"
    },
    ancient_mother: {
      id: "ancient_mother", name: "太古母菌尊", title: "终极霸主 · 六转准仙母巢", rank: 6, region: "mother_abyss",
      path: "illusion", hp: 6400, atk: 132, spd: 1.08, rewardStones: 1800, rewardExp: 1200,
      dropItem: "mother_ichor", dropGu: "mother_hive_cap", dropHerb: "primordial_mother_cap", artKey: "boss_ancient_mother",
      mech: "five_plague_cycle",
      mechName: "五病轮回劫",
      mechHint: "每跌破 72% / 44% / 20% 血量轮换五病领域，并散发全屏【菌蚀潮】！备足稳菌散、打断大招并以多流派病菌杀招逐层瓦解！"
    }
  };

  // ==================== 野外菌兽与敌修模板（同步严控不崩曲线） ====================
  const WILD_ENEMIES = [
    { id: "w_mire_toad", region: "rot_mire", name: "腐背菌蟾", rank: 1, path: "rot", hp: 112, atk: 13, stones: 24, exp: 28, dropItem: "rot_ash", dropHerb: "rot_spore_cap", wildGu: "toxic_umbrella", style: "毒孢慢喷" },
    { id: "w_blood_bat", region: "rot_mire", name: "血孢盲蝠", rank: 1, path: "blood", hp: 124, atk: 15, stones: 28, exp: 32, dropItem: "beast_blood", dropHerb: "blood_moss_cap", wildGu: "blood_speck", style: "吸血突袭" },
    { id: "w_rogue_1", region: "rot_mire", name: "劫道散修·黑三", rank: 1, path: "illusion", isCultivator: true, hp: 148, atk: 17, stones: 40, exp: 42, dropItem: "yin_dew", dropHerb: "mist_bell_cap", wildGu: "mist_spore", style: "迷孢偷袭" },

    { id: "w_bone_wolf", region: "bone_pine", name: "骨藓白狼", rank: 2, path: "bone", hp: 280, atk: 24, stones: 56, exp: 64, dropItem: "bone_dust", dropHerb: "bone_bark_cap", wildGu: "bone_lichen", style: "叠甲扑咬" },
    { id: "w_volt_mantis", region: "bone_pine", name: "雷丝菌螳", rank: 2, path: "thunder", hp: 265, atk: 27, stones: 62, exp: 70, dropItem: "thunder_ash", dropHerb: "volt_twig_cap", wildGu: "shock_umbrella", style: "高频雷斩" },
    { id: "w_rogue_2", region: "bone_pine", name: "盗墓菌修·阴九", rank: 2, path: "rot", isCultivator: true, hp: 325, atk: 29, stones: 84, exp: 84, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "iron_bone_cap", style: "腐甲反制" },

    { id: "w_salt_ghoul", region: "blood_salt", name: "血锈菌尸", rank: 3, path: "blood", hp: 560, atk: 44, stones: 118, exp: 125, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "leech_crimson", style: "残血狂吸" },
    { id: "w_rogue_3", region: "blood_salt", name: "血煞劫修·屠七", rank: 3, path: "blood", isCultivator: true, hp: 640, atk: 48, stones: 150, exp: 150, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "plague_matriarch", style: "狂怒血斩" },

    { id: "w_volt_ape", region: "thunder_ridge", name: "焦雷菌猿", rank: 4, path: "thunder", hp: 1080, atk: 74, stones: 225, exp: 230, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "abyss_volt_web", style: "蓄力雷砸" },
    { id: "w_enforcer_4", region: "thunder_ridge", name: "药宗执法巡使", rank: 4, path: "bone", isCultivator: true, hp: 1180, atk: 80, stones: 270, exp: 265, dropItem: "calm_powder", dropHerb: "thunder_crown_cap", wildGu: "thousand_face_cap", style: "正道护罩" },

    { id: "w_abyss_wraith", region: "mother_abyss", name: "太古菌魅", rank: 5, path: "illusion", hp: 1850, atk: 115, stones: 440, exp: 420, dropItem: "five_poison_sap", dropHerb: "primordial_mother_cap", wildGu: "nightmare_cap", style: "梦魇控心" },
    { id: "w_abyss_stalker", region: "mother_abyss", name: "疯魔五转老怪", rank: 5, path: "rot", isCultivator: true, hp: 2150, atk: 128, stones: 540, exp: 490, dropItem: "ancient_marrow", dropHerb: "primordial_mother_cap", wildGu: "abyss_rot_cap", style: "百毒灭生" }
  ];

  // ==================== 6 位暗黑江湖关键人物（三幕恩怨与真实利益博弈） ====================
  const NPCS = [
    {
      id: "guyue_han", name: "古月寒", title: "青菌山寨少主 · 正道伪君子", region: "rot_mire", faction: "righteous", artKey: "npc_guyue_han",
      bio: "表面风度翩翩、满口正道仁义，实则极度嫉妒散修奇遇，暗中囤积菇方并打压低资质者。",
      acts: [
        {
          title: "第一幕 · 坊市试探",
          text: "古月寒摇着白纸扇拦住去路：『道友不过寒门微末资质，怀里却隐隐透出异菌腥气。不如将手里残方低价让与山寨，我保你一月安稳？』",
          choices: [
            { label: "虚与委蛇，花 20 灵石打点套取消息", stonesDelta: -20, repDelta: 8, expDelta: 35, itemGive: { calm_powder: 1 }, log: "你低眉奉上灵石，反从他醉话里套出了腐沼古菌碑的方位。" },
            { label: "冷笑拒绝，当众揭穿他私囤稳菌散", repDelta: -8, infamyDelta: 10, expDelta: 45, daoPath: "rot", daoDelta: 30, log: "古月寒面色铁青拂袖而去，你在散修中立了威，却也结下死梁子。" }
          ]
        },
        {
          title: "第二幕 · 暗算夺菇",
          text: "你在松窟小径遇伏，古月寒带着两名随从冷笑现身：『正道不容你这种身染病菌的魔崽子！交出本命菇，留你全尸！』",
          choices: [
            { label: "硬拼杀退！顺手反抢他的菌囊", battleEnemy: { name: "青菌少主·古月寒", rank: 2, path: "bone", hp: 560, atk: 52, stones: 150, exp: 120, dropItem: "spirit_marrow", recipeDrop: "rec_thousand_face_cap", isCultivator: true }, infamyDelta: 14, log: "你毫不手软迎战古月寒！" },
            { label: "借地形撒出毒孢脱身，暗记此仇", stonesDelta: 0, corrDelta: 6, expDelta: 55, itemGive: { spore_bomb: 2 }, log: "你掷出烟孢借地形脱身，并将此仇刻入因果簿。" }
          ]
        },
        {
          title: "第三幕 · 因果清算",
          text: "昔日高高在上的古月寒如今已沦为药宗弃子，狼狈跪在血锈城外求你饶他一命，愿献出家族秘藏四转菇方。",
          choices: [
            { label: "收下残方，斩草除根（魔道铁腕）", infamyDelta: 22, stonesDelta: 240, recipeGive: "rec_abyss_rot_cap", itemGive: { five_poison_sap: 1 }, log: "江湖不留活口。你夺走四转【灭世腐渊菇】菇方，将旧怨彻底埋进盐沙。" },
            { label: "留他一命，强种腐斑奴印当内线", repDelta: 6, stonesDelta: 140, recipeGive: "rec_abyss_rot_cap", itemGive: { calm_powder: 3 }, log: "你收走残方并留他一命为你打探药宗动向。" }
          ]
        }
      ]
    },
    {
      id: "bone_granny", name: "白骨婆", title: "枯骨鬼市炼菇老怪", region: "bone_pine", faction: "neutral", artKey: "npc_bone_granny",
      bio: "满手骨癣瘢痕的独眼老妪，嘴毒心黑却最懂炼菇火候与败炼异变，只认筹码不认交情。",
      acts: [
        {
          title: "第一幕 · 炉火验货",
          text: "白骨婆眯着独眼打量你手背的菌斑：『嘿嘿，又是个拿命喂菇的小疯子。想学真本事？先拿点诚意来！』",
          choices: [
            { label: "支付 45 灵石求教「败炼生异种」秘诀", stonesDelta: -45, expDelta: 55, recipeGive: "rec_bone_king_cap", itemGive: { rock_marrow: 2 }, log: "白骨婆扔给你一张焦黑残方：『记住，不加稳菌散炸炉时，鬼知道会蹦出什么宝贝！』" },
            { label: "免费帮她试吃一碗未知菌汤", hpPctDelta: -0.18, corrDelta: 14, daoPath: "bone", daoDelta: 55, itemGive: { calm_powder: 2, rock_marrow: 1 }, log: "剧痛过后，你体内平白多出 55 点骨癣道痕，老太婆啧啧称奇。" }
          ]
        },
        {
          title: "第二幕 · 黑市暗拍",
          text: "白骨婆压低声音：『拍卖会前我截胡了一批四转残方，但药宗疯狗盯得紧。你出面替我压场，咱们五五分！』",
          choices: [
            { label: "合作压场，各取所需", stonesDelta: 160, infamyDelta: 8, recipeGive: "rec_nightmare_cap", log: "你与白骨婆联手镇住抢货魔修，分得【梦魇孢尊】残方与重金。" },
            { label: "黑吃黑！趁她炼炉虚弱强夺秘囊", battleEnemy: { name: "炼菇老怪·白骨婆", rank: 3, path: "bone", hp: 1080, atk: 84, stones: 320, exp: 210, dropItem: "ancient_marrow", recipeDrop: "rec_immortal_bone_cap", isCultivator: true }, infamyDelta: 24, log: "你彻底翻脸，对鬼市老怪亮出杀招！" }
          ]
        },
        {
          title: "第三幕 · 五转骨方",
          text: "白骨婆咳出一口白灰，递来一卷骨简：『老身快熬干了，这五转【骨皇不死菌】方带进棺材可惜，拿去搅翻正道吧。』",
          choices: [
            { label: "郑重接过五转骨方并奉上 120 灵石", stonesDelta: -120, recipeGive: "rec_immortal_bone_cap", itemGive: { ancient_marrow: 2 }, log: "你得到五转巅峰【骨皇不死菌】炼方与两份太古骨髓！" },
            { label: "以两份五毒菌浆换取她的炼菇心得", expDelta: 260, daoPath: "bone", daoDelta: 120, recipeGive: "rec_immortal_bone_cap", log: "骨道修为暴涨，你彻底悟透不死骨菌奥义。" }
          ]
        }
      ]
    },
    {
      id: "blood_butcher", name: "血屠子", title: "血锈盐漠魔道血修", region: "blood_salt", faction: "demonic", artKey: "npc_blood_butcher",
      bio: "浑身滴淌暗红菌液的疯魔散修，坚信『肉身与伦理皆是累赘，唯血与强菇永存』。",
      acts: [
        {
          title: "第一幕 · 血道引路",
          text: "血屠子舔了舔血红蘑菇伞沿：『丙等丁等废资质？笑话！炼一株【血颅洗窍菇】砸碎旧窍壁，天才也得跪你脚下！』",
          choices: [
            { label: "接下血道魔方，立誓不择手段", infamyDelta: 15, recipeGive: "rec_blood_skull_cap", itemGive: { blood_plasma: 2 }, log: "你收下三转禁方【血颅洗窍菇】与两瓶精血浆，魔道气息渐重。" },
            { label: "只换灵材，绝不受他血咒钳制", stonesDelta: -40, itemGive: { blood_plasma: 2, calm_powder: 1 }, expDelta: 65, log: "你用灵石买断交易，保住了自主权。" }
          ]
        },
        {
          title: "第二幕 · 血祭盐寨",
          text: "血屠子邀你联手屠灭一座走私盐寨，以整寨精血催熟四转血海菇：『干完这一票，咱俩一人半份血髓！』",
          choices: [
            { label: "入魔屠寨，榨取极致血道资源", infamyDelta: 30, repDelta: -25, stonesDelta: 320, daoPath: "blood", daoDelta: 110, itemGive: { five_poison_sap: 2 }, log: "盐寨化为血雾，你的血霉道痕狂涨，正道悬赏榜已挂上你的名字！" },
            { label: "反手诛杀血屠子，独吞他的血囊", battleEnemy: { name: "魔修·血屠子", rank: 3, path: "blood", hp: 1260, atk: 98, stones: 340, exp: 250, dropItem: "five_poison_sap", recipeDrop: "rec_asura_blood_cap", isCultivator: true }, repDelta: 18, log: "魔修之间本无信义，你反杀血屠子夺取全副身家！" }
          ]
        },
        {
          title: "第三幕 · 百病合流",
          text: "血锈尽头，留下一座五转血毒祭坛，唯有不惧反噬者能取走【苍生百病菇】真传残方。",
          choices: [
            { label: "硬抗菌蚀强取五转残方", corrDelta: 22, recipeGive: "rec_hundred_plague_cap", itemGive: { five_poison_sap: 2 }, log: "剧烈菌蚀窜遍经脉，但五转巅峰【苍生百病菇】配方已落入掌中！" },
            { label: "耗 2 份稳菌散稳妥拓印", itemCost: { calm_powder: 2 }, recipeGive: "rec_hundred_plague_cap", expDelta: 180, log: "你冷静稳住菌蚀，完美拓印了五转百病菇方。" }
          ]
        }
      ]
    },
    {
      id: "qinglan_warden", name: "青岚执事", title: "青岚药宗监察执法", region: "thunder_ridge", faction: "righteous", artKey: "npc_qinglan_warden",
      bio: "手握验菌青灯的正道女修，冷峻铁面，专门肃清感染失控、屠戮凡俗的魔道菌修。",
      acts: [
        {
          title: "第一幕 · 青灯验菌",
          text: "青岚执事提起苍白验菌灯照向你的瞳孔：『阁下菌相深重，报上出身。若是魔道余孽，今日便留在此岭！』",
          choices: [
            { label: "亮出正道善举/伪肤遮掩，接下清剿妖菌悬赏", repDelta: 16, stonesDelta: 180, itemGive: { calm_powder: 3, violet_ash: 2 }, log: "青岚执事暂且放行，并赐下药宗悬赏预支灵材。" },
            { label: "懒得演戏！直接硬闯雷焦药坊", battleEnemy: { name: "青岚执法·苏青岚", rank: 4, path: "thunder", hp: 2350, atk: 148, stones: 460, exp: 360, dropItem: "violet_ash", recipeDrop: "rec_sky_volt_brain", isCultivator: true }, infamyDelta: 20, repDelta: -22, log: "你与青岚执法正面交锋，雷丝与毒孢撕裂山崖！" }
          ]
        },
        {
          title: "第二幕 · 净菌之约",
          text: "青岚执事凝望中央渊口：『太古母菌即将苏醒，届时五域皆化腐土。你虽满身病菌，却能以毒攻毒——愿否联手封渊？』",
          choices: [
            { label: "立约合作，换取药宗绝密仙方线索", repDelta: 24, recipeGive: "rec_spring_autumn_cap", itemGive: { mother_ichor: 1 }, log: "她交付了一瓶珍稀【太古母菌液】与六转仙菇【春秋蜕菌】残方！" },
            { label: "冷言嘲讽：『我只为自己长生，不为苍生做嫁衣』", infamyDelta: 18, daoPath: "thunder", daoDelta: 95, itemGive: { five_poison_sap: 2 }, log: "你拒绝对苍生负责，独自步向太古母菌渊深处。" }
          ]
        },
        {
          title: "第三幕 · 渊前对峙",
          text: "母菌渊入口雾气滔天，青岚执事为你留下最后一份补给，眼神复杂：『是做救世净菌尊，还是百病魔尊，全在你一念。』",
          choices: [
            { label: "收下补给，奔赴太古母菌王座", itemGive: { calm_powder: 4, mother_ichor: 1 }, expDelta: 240, log: "终局将至，你调整好菌窍与杀招。" },
            { label: "留下誓言，誓要走出春秋独行之路", repDelta: 10, itemGive: { calm_powder: 3, ancient_marrow: 1 }, expDelta: 260, log: "不入正亦不入魔，唯己身大道独存。" }
          ]
        }
      ]
    },
    {
      id: "blind_achou", name: "盲眼菌奴·阿丑", title: "败炼畸变幸存者", region: "bone_pine", faction: "neutral", artKey: "npc_achou",
      bio: "双目被发光菌丝封死的底层药奴，因常年照看废炉竟听得懂畸变菌株的低语。",
      acts: [
        {
          title: "第一幕 · 废炉奇缘",
          text: "阿丑摸索着递来一团微微跳动的紫色菌团：『老爷们嫌它炼废了要烧掉……可它在哭。你身上味道和它们像，带走吧。』",
          choices: [
            { label: "赠他 15 灵石安身，收下异变菌种线索", stonesDelta: -15, repDelta: 10, itemGive: { ghost_spore: 2, calm_powder: 2 }, expDelta: 55, log: "阿丑千恩万谢，还悄悄告诉你败炼异变的火候秘辛。" },
            { label: "直接夺走菌团并逼问母菌渊捷径", infamyDelta: 12, itemGive: { ghost_spore: 2 }, daoPath: "illusion", daoDelta: 65, log: "你冷酷逼出幻孢秘径，阿丑缩进墙角不再作声。" }
          ]
        },
        {
          title: "第二幕 · 母巢低语",
          text: "你在母菌渊外再次撞见浑身已半菌化的阿丑，他微笑着指着渊心：『母菌醒了……把我的这株畸变核拿去炼仙菇吧，别白死。』",
          choices: [
            { label: "接过畸变核与【万菌母巢】仙方", recipeGive: "rec_mother_hive_cap", itemGive: { mother_ichor: 1 }, expDelta: 220, log: "你获得六转至高仙菇【万菌母巢】残方与太古母菌液！" },
            { label: "用稳菌散帮他最后清醒片刻再上路", itemCost: { calm_powder: 1 }, repDelta: 18, recipeGive: "rec_mother_hive_cap", itemGive: { mother_ichor: 1 }, log: "阿丑在最后一刻恢复了片刻清明，将终极仙方托付于你。" }
          ]
        }
      ]
    },
    {
      id: "mother_envoy", name: "太古残灵·母菌使", title: "母菌渊守渊残影", region: "mother_abyss", faction: "ancient", artKey: "npc_mother_envoy",
      bio: "三千年前初代菌仙留下的菌丝残影，冷眼旁观历代修者在贪欲与病痛间挣扎。",
      acts: [
        {
          title: "终幕叩问 · 何为菌道",
          text: "无数荧光菌丝聚成人形低声发问：『你以凡躯纳百病、养万菇、斩同道，走到五域尽头——究竟欲成何等真人？』",
          choices: [
            { label: "『众生皆病，唯我执掌百病权柄！』", infamyDelta: 15, daoPath: "rot", daoDelta: 120, itemGive: { mother_ichor: 1 }, log: "母菌使颔首消散，太古母菌王座为你敞开！" },
            { label: "『以毒攻毒，镇压腐潮重定秩序！』", repDelta: 15, daoPath: "bone", daoDelta: 120, itemGive: { mother_ichor: 1 }, log: "母菌使化作漫天荧光，指引你迎战太古母菌尊！" },
            { label: "『正魔皆棋局，我只要六转长生！』", daoPath: "illusion", daoDelta: 120, itemGive: { mother_ichor: 1 }, log: "母菌使大笑三声：『好一个春秋独行者！去罢！』" }
          ]
        }
      ]
    }
  ];

  // ==================== 首 15 分钟「入道五劫」丝滑引导（紧扣「以菇引菌 → 病菌强身 → 杀招 → 炼菌 → 破障」！） ====================
  const ONBOARDING_STEPS = [
    { id: "ob_lure", title: "第一劫 · 以菇引菌", goal: "在【菌窍养菌 → 稀菇引菌】用随身稀世奇菇散发孢香，诱捕你的第二株活性病菌（蛊）", rewardText: "+32 灵石 · 腐木灰×2", stones: 32, items: { rot_ash: 2 } },
    { id: "ob_pathogen", title: "第二劫 · 病菌入体", goal: "在【病菌异变】接种首阶母脉病菌，以病菌直接改造凡躯、刻下道痕", rewardText: "+42 灵石 · 稳菌散×1", stones: 42, items: { calm_powder: 1 } },
    { id: "ob_killer", title: "第三劫 · 拼装杀招", goal: "用两株病菌在【杀招推演】拼出菌道杀招，并在实战中轰出 1 次", rewardText: "+55 灵石 · 毒沼泥×1", stones: 55, items: { mire_mud: 1 } },
    { id: "ob_refine", title: "第四劫 · 菌鼎提纯", goal: "在【菌鼎炼菌】以病菌合奇菇药引尝试提纯二转病菌（成败或畸变皆计入）", rewardText: "+78 灵石 · 灵髓露×1", stones: 78, items: { spirit_marrow: 1 } },
    { id: "ob_rank2", title: "第五劫 · 破障二转", goal: "攒足修为或斩杀腐沼毒蛟，突破【二转·赤铁菌海】入枯骨松窟", rewardText: "+130 灵石 · 精血浆×2", stones: 130, items: { blood_plasma: 2 } }
  ];

  // ==================== 五层随机古菌秘境（保留并菌道化 10 种高张力房间 + 6 秘境遗物） ====================
  const EXPEDITION_MODS = [
    { id: "spore_thick", name: "浓孢毒潮", desc: "敌我每次出手额外叠 1 菌蚀，但战利灵石 +30%", corrAdd: 1, stoneMult: 1.30 },
    { id: "blood_thirst", name: "血霉嗜杀", desc: "敌方攻击 +15%，但战后自动回复 16% 气血", enemyAtkMult: 1.15, healWin: 0.16 },
    { id: "volt_static", name: "残雷乱脉", desc: "真元回复 +25%，所有秘境怪蓄力提速 12%", regenMult: 1.25, enemySpdMult: 1.12 },
    { id: "rot_abundance", name: "腐土丰饶", desc: "秘境掉落菌材翻倍，但所有菇每进一层额外 -6 饱食", doubleDrop: true, hungerDrain: 6 }
  ];

  const EXPEDITION_RELICS = [
    { id: "rel_bell", name: "镇蚀铜铃", desc: "本次秘境所有菌蚀增长 -25%" },
    { id: "rel_fang", name: "血菇毒牙", desc: "本次秘境杀招伤害 +24%" },
    { id: "rel_shell", name: "枯骨菌壳", desc: "每场开局自动获得 22% 骨菌甲" },
    { id: "rel_spark", name: "雷丝残核", desc: "开局直接满真元且回复 +20%" },
    { id: "rel_mirror", name: "幻孢残镜", desc: "每场开局自带 1 层孢子替身" },
    { id: "rel_pouch", name: "黑市贪囊", desc: "秘境灵石与材料收益 +45%" }
  ];

  // ==================== 三大终极结局 ====================
  const ENDINGS = {
    plague_demon: {
      id: "plague_demon",
      title: "结局一 · 【百病魔尊】",
      subtitle: "众生皆为菌土，唯吾独尊魔道",
      desc: "你彻底撕去伪装，强吞太古母菌本源。漫天血霉与腐孢席卷五域，正道药宗在你脚下崩塌。世人谈你色变，称你为『百病魔尊』——你不在乎骂名，因为长生与霸权尽在掌中。"
    },
    pure_immortal: {
      id: "pure_immortal",
      title: "结局二 · 【净菌真仙】",
      subtitle: "以毒攻毒，以残躯镇压千年腐潮",
      desc: "你顶住万千病菌反噬之痛，硬是以己身为炉锁死太古母菌灾源。千年腐潮自此退散，五域重见清气。后世本草典籍为你立传，称你为以病入圣的『净菌真仙』。"
    },
    spring_autumn_loner: {
      id: "spring_autumn_loner",
      title: "结局三 · 【春秋独行】",
      subtitle: "不入正魔棋局，执仙菇超脱菌海",
      desc: "炼成六转仙菇【春秋蜕菌】的那一刻，五域正魔纷争于你眼中已如尘埃。你斩断母菌枷锁，带着一窍仙菌与满身道痕踏出腐土苍穹，向更浩瀚无垠的大道彼岸独行而去。"
    }
  };

  // ==================== V2 菌窍福地生态链（以菌养菌 · 四大微型培养基） ====================
  const HABITATS = [
    {
      id: "rot_bed", name: "腐土菌槽", path: "rot", reqRank: 1,
      desc: "以腐朽灵泥铺就的湿暗菌床，每 2 日自动析出毒腐与调息口粮；委派同流派闲置菇作【菌母】驻守可增产并降低同道耗粮 30%。",
      levels: [
        { lv: 1, reqRank: 1, stones: 75, yields: { rot_ash: 2, clear_herb: 1 }, summary: "每2日：腐木灰×2 · 清心草×1" },
        { lv: 2, reqRank: 2, stones: 175, yields: { rot_ash: 3, mire_mud: 1 }, summary: "每2日：腐木灰×3 · 毒沼泥×1" },
        { lv: 3, reqRank: 4, stones: 350, yields: { mire_mud: 2, five_poison_sap: 1 }, summary: "每2日：毒沼泥×2 · 五毒菌浆×1" }
      ]
    },
    {
      id: "blood_pool", name: "血霉养池", path: "blood", reqRank: 1,
      desc: "以兽血与暗红菌丝蓄成的微型血池，彻底破解血霉道断血反噬困局，实现以池养血菇。",
      levels: [
        { lv: 1, reqRank: 1, stones: 95, yields: { beast_blood: 2 }, summary: "每2日：兽血囊×2" },
        { lv: 2, reqRank: 3, stones: 230, yields: { beast_blood: 2, blood_plasma: 1 }, summary: "每2日：兽血囊×2 · 精血浆×1" },
        { lv: 3, reqRank: 4, stones: 440, yields: { blood_plasma: 2, five_poison_sap: 1 }, summary: "每2日：精血浆×2 · 五毒菌浆×1" }
      ]
    },
    {
      id: "bone_pit", name: "枯骨菌冢", path: "bone", reqRank: 2,
      desc: "埋藏兽骸与寒潭石髓的阴骨坑，同步滋养骨癣道与幻孢道所需口粮与触媒。",
      levels: [
        { lv: 1, reqRank: 2, stones: 120, yields: { bone_dust: 2, yin_dew: 1 }, summary: "每2日：碎骨粉×2 · 阴潭露×1" },
        { lv: 2, reqRank: 3, stones: 255, yields: { rock_marrow: 2, ghost_spore: 1 }, summary: "每2日：玄岩骨粉×2 · 鬼面孢粉×1" },
        { lv: 3, reqRank: 5, stones: 480, yields: { rock_marrow: 2, ancient_marrow: 1 }, summary: "每2日：玄岩骨粉×2 · 太古骨髓×1" }
      ]
    },
    {
      id: "volt_altar", name: "雷焦菌床", path: "thunder", reqRank: 2,
      desc: "引残雷淬炼的高压菌台，产雷丝口粮与稳菌散；三阶满级时更有机会析出稀世【太古母菌液】！",
      levels: [
        { lv: 1, reqRank: 2, stones: 145, yields: { thunder_ash: 2, calm_powder: 1 }, summary: "每2日：雷焦砂×2 · 稳菌散×1" },
        { lv: 2, reqRank: 4, stones: 330, yields: { violet_ash: 2, spirit_marrow: 1 }, summary: "每2日：紫雷晶灰×2 · 灵髓露×1" },
        { lv: 3, reqRank: 5, stones: 600, yields: { violet_ash: 2, calm_powder: 2 }, bonusIchorChance: 0.30, summary: "每2日：紫雷晶灰×2 · 稳菌散×2（30%析出母菌液）" }
      ]
    }
  ];

  // ==================== V2 大世界「螳螂捕蝉」动态奇遇模板（同步严控不崩曲线） ====================
  const CONTEST_TEMPLATES = [
    {
      id: "contest_mire_cap", region: "rot_mire", rank: 1, path: "rot",
      title: "腐沼争菇 · 螳螂捕蝉",
      scene: "沼泽断木旁，一名青菌山寨外门弟子正与一名毒沼魔修死斗，只为争夺树洞中刚绽放的一株稀有【腐沼毒伞奇菇】以及被其孢香吸引而来的二转【蚀甲腐菌】！",
      rivalA: "青菌外门弟子", rivalB: "毒沼散修·烂指",
      enemyDef: { name: "负伤胜出者·烂指", rank: 1, path: "rot", isCultivator: true, hp: 175, atk: 17, stones: 68, exp: 52, dropItem: "mire_mud", dropHerb: "rot_spore_cap", wildGu: "corrode_cap", style: "残血毒拼" },
      helpEnemyDef: { name: "毒沼魔修·烂指", rank: 1, path: "rot", isCultivator: true, hp: 165, atk: 16, stones: 52, exp: 46, dropItem: "mire_mud", dropHerb: "rot_spore_cap", wildGu: "toxic_umbrella", style: "毒孢狂攻" },
      prizeText: "稀有奇菇 + 伴生二转【蚀甲腐菌】· 毒沼泥",
      prizeGu: "corrode_cap", prizeHerb: "rot_spore_cap", prizeItem: "mire_mud", prizeStones: 72
    },
    {
      id: "contest_bone_stele", region: "bone_pine", rank: 2, path: "bone",
      title: "松窟火并 · 夺奇菇残方",
      scene: "两伙盗墓菌修在古松骸坑里杀得鲜血淋漓，半截白骨匣滚落石缝——里面盛着【枯松骨芝奇菇】与伴生病菌残方！",
      rivalA: "枯骨盗修·白牙", rivalB: "鬼市劫匪·铁爪",
      enemyDef: { name: "血战余生·白牙", rank: 2, path: "bone", isCultivator: true, hp: 365, atk: 30, stones: 130, exp: 95, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "iron_bone_cap", recipeDrop: "rec_bone_king_cap", style: "骨甲拼死" },
      helpEnemyDef: { name: "鬼市劫匪·铁爪", rank: 2, path: "bone", isCultivator: true, hp: 350, atk: 28, stones: 98, exp: 80, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "bone_lichen", style: "铁骨冲撞" },
      prizeText: "【枯松骨芝奇菇】+ 伴生【铁皮骨菇】或三转残方",
      prizeGu: "iron_bone_cap", prizeHerb: "bone_bark_cap", prizeItem: "rock_marrow", prizeStones: 125
    },
    {
      id: "contest_blood_feud", region: "blood_salt", rank: 3, path: "blood",
      title: "盐漠内讧 · 血菇引菌",
      scene: "血锈盐井边，两名三转血修因分赃【百瘴母莲奇菇】反目成仇，奇菇孢香已招来稀世血道病菌盘旋！",
      rivalA: "血煞堂护法", rivalB: "叛逃血修·赤鳞",
      enemyDef: { name: "狂血余孽·赤鳞", rank: 3, path: "blood", isCultivator: true, hp: 720, atk: 52, stones: 230, exp: 175, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "blood_skull_cap", style: "燃血搏命" },
      helpEnemyDef: { name: "叛逃血修·赤鳞", rank: 3, path: "blood", isCultivator: true, hp: 690, atk: 50, stones: 175, exp: 145, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "leech_crimson", style: "血刃乱斩" },
      prizeText: "【百瘴母莲奇菇】+【血颅洗窍菌】· 精血浆",
      prizeGu: "blood_skull_cap", prizeHerb: "plague_lotus_cap", prizeItem: "blood_plasma", prizeStones: 220
    },
    {
      id: "contest_volt_hunt", region: "thunder_ridge", rank: 4, path: "thunder",
      title: "雷崖围剿 · 渔翁之利",
      scene: "青岚药宗执法队正围攻一名采得【九霄雷冠奇菇】的魔道雷修，漫天紫雷轰碎山石，双方真元俱已见底！",
      rivalA: "药宗执法小队", rivalB: "魔道雷修·雷疯子",
      enemyDef: { name: "孤注一掷·雷疯子", rank: 4, path: "thunder", isCultivator: true, hp: 1320, atk: 84, stones: 390, exp: 280, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "sky_volt_brain", style: "疯雷绝命" },
      helpEnemyDef: { name: "魔道雷修·雷疯子", rank: 4, path: "thunder", isCultivator: true, hp: 1260, atk: 80, stones: 290, exp: 225, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "abyss_volt_web", style: "雷丝截杀" },
      prizeText: "【九霄雷冠奇菇】+ 四转【天雷菌脑】· 紫雷晶灰",
      prizeGu: "sky_volt_brain", prizeHerb: "thunder_crown_cap", prizeItem: "violet_ash", prizeStones: 370
    },
    {
      id: "contest_abyss_ichor", region: "mother_abyss", rank: 5, path: "illusion",
      title: "渊畔互噬 · 夺太古仙芝",
      scene: "太古母菌渊裂隙旁，两名五转老怪为抢一株刚绽放的【太古母芝仙菇】打得菌躯残破，此刻正是黄雀出手绝佳良机！",
      rivalA: "五转幻魔·无面客", rivalB: "五转腐尊·黑沼公",
      enemyDef: { name: "残躯五转·黑沼公", rank: 5, path: "rot", isCultivator: true, hp: 2350, atk: 132, stones: 680, exp: 480, dropItem: "mother_ichor", dropHerb: "primordial_mother_cap", wildGu: "hundred_plague_cap", style: "百毒绝杀" },
      helpEnemyDef: { name: "五转腐尊·黑沼公", rank: 5, path: "rot", isCultivator: true, hp: 2220, atk: 126, stones: 490, exp: 390, dropItem: "five_poison_sap", dropHerb: "primordial_mother_cap", wildGu: "abyss_rot_cap", style: "腐渊吞噬" },
      prizeText: "【太古母芝仙菇】+【太古母菌液】· 五转病菌",
      prizeGu: "hundred_plague_cap", prizeHerb: "primordial_mother_cap", prizeItem: "mother_ichor", prizeStones: 620
    }
  ];

  // ==================== V2 二周目先知专属选项（仅春秋蜕菌重活后解锁！） ====================
  const PROPHET_CHOICES = {
    guyue_han: {
      actIdx: 0,
      label: "✦【先知破局】一语点破他私藏腐沼暗账，逼他乖乖吐出 110 灵石与二转残方！",
      stonesDelta: 110, repDelta: 6, expDelta: 80, recipeGive: "rec_plague_matriarch", itemGive: { calm_powder: 2, mire_mud: 2 },
      log: "【先知算计】你冷冷报出他私卖稳菌散的暗账与接货时辰，古月寒骇然失色，只得乖乖奉上重金与三转残方封口！"
    },
    bone_granny: {
      actIdx: 0,
      label: "✦【先知破局】直接道破她三十年前炸炉失目的火候秘辛，白嫖【白骨菌王】残方与骨髓！",
      stonesDelta: 40, expDelta: 90, daoPath: "bone", daoDelta: 75, recipeGive: "rec_bone_king_cap", itemGive: { rock_marrow: 3 },
      log: "【先知算计】白骨婆独眼圆睁，惊疑你莫非是老怪夺舍，当场奉上骨方与玄岩骨粉结交！"
    },
    blood_butcher: {
      actIdx: 0,
      label: "✦【先知破局】提前揭穿他想拿你当血祭炉鼎的阴谋，反勒索血颅禁方与精血浆×3！",
      infamyDelta: 8, expDelta: 110, daoPath: "blood", daoDelta: 80, recipeGive: "rec_blood_skull_cap", itemGive: { blood_plasma: 3 },
      log: "【先知算计】你洞悉了血屠子的阴狠后手，反以药宗暗哨行踪相胁，白白榨出禁方与三瓶精血浆！"
    },
    blind_achou: {
      actIdx: 0,
      label: "✦【先知破局】温和告知他母菌渊中那株畸变核的救命用法，提前获赠【万菌母巢】仙方线索与鬼面孢粉！",
      repDelta: 14, expDelta: 110, daoPath: "illusion", daoDelta: 85, recipeGive: "rec_mother_hive_cap", itemGive: { ghost_spore: 3, calm_powder: 2 },
      log: "【先知算计】阿丑热泪盈眶，提前将藏了一辈子的六转【万菌母巢】残方托付给你！"
    }
  };

  window.GzrData = {
    MAP_W, MAP_H, PATHS, REGIONS, SHICHEN, TIDES, RANKS, APTITUDES, ORIGINS, RARE_HERBS,
    PATHOGENS, ITEMS, MUSHROOMS, REFINE_RECIPES, SIGNATURE_KILLER_MOVES,
    LANDMARKS, HARVEST_NODES, BOSSES, WILD_ENEMIES, NPCS, ONBOARDING_STEPS,
    EXPEDITION_MODS, EXPEDITION_RELICS, ENDINGS,
    HABITATS, CONTEST_TEMPLATES, PROPHET_CHOICES
  };
})();
