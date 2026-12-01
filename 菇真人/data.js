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
    { rank: 1, name: "一转·青铜菌海", short: "一转", breakStones: 48, baseHp: 122, baseAtk: 13, maxEssence: 58, turnRegen: 12, pinchCost: 8, loadCap: 6, guLoadCost: 2, combatSlots: 3, funcSlots: 2, killerSlots: 0, organSlots: 0, unlockRegion: "rot_mire", perk: "青铜真元初开 · 负荷 6 · 3 战槽 + 2 机能槽（零杀招零融脉），需抢酒糟酵菌或青铜菌舍利破天花板。" },
    { rank: 2, name: "二转·赤铁菌海", short: "二转", breakStones: 115, baseHp: 215, baseAtk: 21, maxEssence: 88, turnRegen: 16, pinchCost: 16, loadCap: 11, guLoadCost: 4, combatSlots: 4, funcSlots: 2, killerSlots: 1, organSlots: 1, unlockRegion: "bone_pine", perk: "赤铁真元破障入【枯骨松窟】 · 负荷 11 · 解锁首枚杀招槽与首个五脏融脉槽！" },
    { rank: 3, name: "三转·白银菌海", short: "三转", breakStones: 240, baseHp: 360, baseAtk: 33, maxEssence: 124, turnRegen: 21, pinchCost: 24, loadCap: 17, guLoadCost: 6, combatSlots: 5, funcSlots: 3, killerSlots: 2, organSlots: 2, unlockRegion: "blood_salt", perk: "白银真元入【血锈盐漠】 · 负荷 17 · 解锁 5 战槽、双杀招、阵眼引信与第二脏腑融脉！" },
    { rank: 4, name: "四转·黄金菌海", short: "四转", breakStones: 460, baseHp: 580, baseAtk: 50, maxEssence: 168, turnRegen: 27, pinchCost: 32, loadCap: 24, guLoadCost: 9, combatSlots: 5, funcSlots: 3, killerSlots: 2, organSlots: 3, unlockRegion: "thunder_ridge", perk: "黄金真元入【雷焦菌岭】 · 负荷 24 · 规则改写核全面发威，直面青岚药宗执法大阵！" },
    { rank: 5, name: "五转·紫晶菌海", short: "五转", breakStones: 880, baseHp: 920, baseAtk: 74, maxEssence: 220, turnRegen: 34, pinchCost: 40, loadCap: 33, guLoadCost: 12, combatSlots: 5, funcSlots: 4, killerSlots: 2, organSlots: 4, unlockRegion: "mother_abyss", perk: "紫晶真元破障入【太古母菌渊】 · 负荷 33 · 凡间极境，谋夺天地唯一六转仙菌！" },
    { rank: 6, name: "六转·仙窍菌尊", short: "六转仙", breakStones: 0, baseHp: 1450, baseAtk: 108, maxEssence: 285, turnRegen: 44, pinchCost: 52, loadCap: 45, guLoadCost: 16, combatSlots: 5, funcSlots: 4, killerSlots: 2, organSlots: 5, unlockRegion: "mother_abyss", perk: "化窍成仙！青提仙元厚重，全病菌威力 +10%，五脏全融迎战太古母菌尊！" }
  ];

  const APTITUDES = [
    { id: "D", name: "丁等·42%孢海", short: "丁等", essenceMult: 0.78, regenMult: 0.84, corrResist: 0.14, wallCap: 55, dailyWallRate: 2.2, loadBonus: -1, breakBase: 0.45, desc: "窍壁自磨卡死 55%（中阶顶），负荷 -1；必夺提纯菌/舍利或血颅洗窍方可破转！" },
    { id: "C", name: "丙等·58%孢海", short: "丙等", essenceMult: 0.94, regenMult: 0.94, corrResist: 0.05, wallCap: 72, dailyWallRate: 3.6, loadBonus: 0, breakBase: 0.62, desc: "窍壁自磨卡死 72%（高阶初），需寻酒糟酵菌等提纯奇菌或菌舍利撬开天花板。" },
    { id: "B", name: "乙等·76%孢海", short: "乙等", essenceMult: 1.06, regenMult: 1.04, corrResist: 0, wallCap: 88, dailyWallRate: 5.5, loadBonus: 1, breakBase: 0.78, desc: "宗门内门门槛，负荷 +1，自磨可达 88%，仍需提纯奇菌或稀菇露冲顶。" },
    { id: "A", name: "甲等·94%孢海", short: "甲等", essenceMult: 1.20, regenMult: 1.14, corrResist: -0.05, wallCap: 96, dailyWallRate: 8.0, loadBonus: 2, breakBase: 0.92, desc: "百年一遇天骄！负荷 +2，自磨直抵 96%，真元浑厚。" },
    { id: "S", name: "十绝菌体·115%", short: "十绝体", essenceMult: 1.35, regenMult: 1.24, corrResist: -0.12, wallCap: 100, dailyWallRate: 11.0, loadBonus: 3, breakBase: 0.98, desc: "逆天打破窍壁枷锁！天生直冲 100% 巅峰且负荷 +3，但病菌侵蚀加快 12%。" }
  ];

  // 开局克制不写崩：各身世仅携 1 株一转本命病菌 + 1 株新鲜稀有奇菇（带4日保鲜，开局即可抽菌3选1！）
  const ORIGINS = [
    {
      id: "reborn_c",
      name: "寒门重活 · 丙等旧魂",
      tag: "推荐 · 步步算计",
      aptitude: "C",
      stones: 42,
      rep: 0,
      infamy: 4,
      startGu: ["toxic_umbrella"],
      startHerbs: { rot_spore_cap: 1 },
      startItems: { rot_ash: 3, clear_herb: 2, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_corrode_cap", "rec_decoy_cocoon", "rec_iron_bone_cap"],
      perk: "携本命一转【毒伞腐菌】与 1 株新鲜【腐沼毒伞奇菇】起步；黑市买入 -10%，需亲手抽菌试规律、破窍登阶。"
    },
    {
      id: "blood_slave",
      name: "血窟药奴 · 丁等残躯",
      tag: "硬核 · 险中求活",
      aptitude: "D",
      stones: 32,
      rep: -12,
      infamy: 16,
      startGu: ["blood_speck"],
      startHerbs: { blood_moss_cap: 1 },
      startItems: { beast_blood: 4, rot_ash: 1, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_leech_crimson", "rec_iron_bone_cap", "rec_blood_skull_cap"],
      perk: "丁等残躯（自磨卡死55%），携本命【血斑噬菌】与新鲜【血窟红伞奇菇】，每步皆须以战养菌、夺舍利改命。"
    },
    {
      id: "sect_exile",
      name: "药宗弃徒 · 乙等罪籍",
      tag: "稳健 · 资质略优",
      aptitude: "B",
      stones: 36,
      rep: 12,
      infamy: 4,
      startGu: ["bone_lichen"],
      startHerbs: { bone_bark_cap: 1 },
      startItems: { bone_dust: 3, clear_herb: 2, calm_powder: 1, wild_cage: 2 },
      startRecipes: ["rec_iron_bone_cap", "rec_shock_umbrella", "rec_essence_mother"],
      perk: "乙等资质（负荷+1、真元略丰），携本命【白骨癣菌】与新鲜【枯松骨芝奇菇】，前期偏防需靠抽菌补足攻伐。"
    },
    {
      id: "black_broker",
      name: "鬼市菌贩 · 丙等重利",
      tag: "商战 · 鲜菇倒爷",
      aptitude: "C",
      stones: 78,
      rep: -4,
      infamy: 10,
      startGu: ["volt_thread"],
      startHerbs: { rot_spore_cap: 1 },
      startItems: { thunder_ash: 3, clear_herb: 2, calm_powder: 1, wild_cage: 3 },
      startRecipes: ["rec_shock_umbrella", "rec_corrode_cap", "rec_essence_mother"],
      perk: "手头宽裕（78 元石）携本命【电丝麻痹菌】与 1 株新鲜奇菇，适合靠倒卖新鲜奇菇与抽菌起家。"
    }
  ];

  // ==================== 稀世奇菇植物名录（带3~6日保鲜腐败周期！散香3选1抽随机词条病菌！） ====================
  const RARE_HERBS = {
    rot_spore_cap: {
      id: "rot_spore_cap", name: "腐沼毒伞奇菇", rank: 1, path: "rot", region: "rot_mire", price: 32, freshDays: 4,
      lurePool: ["toxic_umbrella", "mist_spore", "volt_thread", "blood_speck", "skin_veil", "filter_moss_gu", "wind_spore_gu", "cold_sac_gu", "wine_yeast_gu", "corrode_cap"],
      artKey: "herb_rot_spore",
      desc: "腐沼阴根稀植（保鲜 4 日）。散香必引 3 团跃动病菌影（含异道菌、滤瘴/保鲜/酒糟酵菌等），可 3 选 1 捕菌！"
    },
    blood_moss_cap: {
      id: "blood_moss_cap", name: "血窟红伞奇菇", rank: 1, path: "blood", region: "rot_mire", price: 36, freshDays: 4,
      lurePool: ["blood_speck", "toxic_umbrella", "bone_lichen", "volt_thread", "wind_spore_gu", "wine_yeast_gu", "leech_crimson"],
      artKey: "herb_blood_moss",
      desc: "浸血腐木孕育的稀缺血植（保鲜 4 日）。散香诱引嗜血、毒腐与破壁酒糟酵菌，亦可炼作淬窍菌露。"
    },
    bone_bark_cap: {
      id: "bone_bark_cap", name: "枯松骨芝奇菇", rank: 1, path: "bone", region: "bone_pine", price: 38, freshDays: 5,
      lurePool: ["bone_lichen", "volt_thread", "mist_spore", "skin_veil", "bone_wing_gu", "cold_fire_gu", "earth_ear_gu", "wine_yeast_gu", "iron_bone_cap"],
      artKey: "herb_bone_bark",
      desc: "硬质枯骨奇植（保鲜 5 日）。最易诱出骨癣、骨翼滑翔飞行菌、避火菌与地听菌须！"
    },
    volt_twig_cap: {
      id: "volt_twig_cap", name: "雷焦电伞奇菇", rank: 2, path: "thunder", region: "bone_pine", price: 54, freshDays: 4,
      lurePool: ["volt_thread", "shock_umbrella", "bone_wing_gu", "gill_dive_gu", "brew_rot_gu", "essence_mother", "ks_mana_rot"],
      artKey: "herb_volt_twig",
      desc: "焦雷木裂隙偶生之二转奇菇（保鲜 4 日）。可诱出惊雷伞、飞行/潜水机能菌、百腐精酿提纯菌与天选核！"
    },
    mist_bell_cap: {
      id: "mist_bell_cap", name: "幽潭迷铃奇菇", rank: 2, path: "illusion", region: "bone_pine", price: 56, freshDays: 4,
      lurePool: ["mist_spore", "decoy_cocoon", "gill_dive_gu", "cold_sac_gu", "brew_rot_gu", "thousand_face_cap", "ks_pain_core"],
      artKey: "herb_mist_bell",
      desc: "幽潭吐雾稀植（保鲜 4 日）。常聚替身菌茧、鱼鳃潜水菌与二转提纯菌，极罕见惊出畸变核！"
    },
    plague_lotus_cap: {
      id: "plague_lotus_cap", name: "百瘴母莲奇菇", rank: 3, path: "rot", region: "blood_salt", price: 118, freshDays: 5,
      lurePool: ["corrode_cap", "plague_matriarch", "blood_skull_cap", "bone_king_cap", "blood_wine_gu", "cold_fire_gu", "ks_iron_lock", "ks_mad_eye"],
      artKey: "herb_plague_lotus",
      desc: "三域极罕见层叠奇菇（保鲜 5 日，盐漠失水加速！）。能引三转万瘟/血颅/骨王、三转血醴提元菌与规则改写核！"
    },
    thunder_crown_cap: {
      id: "thunder_crown_cap", name: "九霄雷冠奇菇", rank: 4, path: "thunder", region: "thunder_ridge", price: 210, freshDays: 3,
      lurePool: ["abyss_volt_web", "sky_volt_brain", "nightmare_cap", "abyss_rot_cap", "asura_blood_cap", "thunder_wing_gu", "volt_brew_gu", "ks_mad_eye"],
      artKey: "herb_thunder_crown",
      desc: "雷崖劫雷催生的极短花期珍植（仅保鲜 3 日！）。引来四转巅峰病菌、雷翼裂空菌与四转紫雷淬元菌！"
    },
    primordial_mother_cap: {
      id: "primordial_mother_cap", name: "太古母芝仙菇", rank: 5, path: "meta", region: "mother_abyss", price: 420, freshDays: 6,
      lurePool: ["hundred_plague_cap", "immortal_bone_cap", "sky_volt_brain", "nightmare_cap", "abyss_rot_cap", "asura_blood_cap", "thunder_wing_gu"],
      artKey: "herb_primordial_mother",
      desc: "太古母菌探出渊表的无上仙植（保鲜 6 日）！凡此菇绽放处，五转百病与诸道绝品病菌蜂拥而至！"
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
    spirit_marrow: { id: "spirit_marrow", name: "灵髓露", cat: "elixir", path: "meta", price: 42, feedVal: 55, wallGain: 16, desc: "聚元母菌口粮 · 服用直接冲刷窍壁 +16%（受天花板限制）" },
    violet_ash: { id: "violet_ash", name: "紫雷晶灰", cat: "feed", path: "thunder", price: 48, feedVal: 52, desc: "三四转雷丝病菌口粮与雷道高阶炼材" },
    ghost_spore: { id: "ghost_spore", name: "鬼面孢粉", cat: "feed", path: "illusion", price: 48, feedVal: 52, desc: "三四转幻孢病菌口粮与幻道高阶炼材" },
    calm_powder: { id: "calm_powder", name: "稳菌散", cat: "battle", path: "meta", price: 28, corrDrop: 30, desc: "炼菌稳炉 +18% · 冲窍护壁 · 战时吞服降 30 菌蚀 · 亦可一键洗印敌菌" },
    spore_bomb: { id: "spore_bomb", name: "爆孢毒囊", cat: "battle", path: "rot", price: 24, desc: "战斗投掷(0AP)：强破护盾并叠 3 层【腐斑】" },
    wild_cage: { id: "wild_cage", name: "收菌竹筒", cat: "tool", path: "meta", price: 22, desc: "稀菇抽菌 3 选 1 时可消耗 1 只硬抢第 2 株心仪病菌！" },
    jade_box: { id: "jade_box", name: "阴寒玉匣", cat: "tool", path: "meta", price: 45, desc: "使用后为背包中全部未枯败【稀世奇菇】延长保鲜期 +3 日！" },
    five_poison_sap: { id: "five_poison_sap", name: "五毒菌浆", cat: "feed", path: "rot", price: 95, feedVal: 65, wallGain: 18, desc: "四五转高阶病菌口粮 · 亦可冲刷窍壁 +18%" },
    ancient_marrow: { id: "ancient_marrow", name: "太古骨髓", cat: "elixir", path: "bone", price: 130, feedVal: 72, wallGain: 24, desc: "五转骨皇口粮 · 亦可冲刷窍壁 +24%" },
    mother_ichor: { id: "mother_ichor", name: "太古母菌液", cat: "elixir", path: "meta", price: 240, feedVal: 90, aptitudeUp: true, desc: "六转仙菌口粮 · 直接吞服可逆天冲破窍壁、提升一档菌窍资质！" },
    relic_bronze: { id: "relic_bronze", name: "青铜菌舍利", cat: "relic", path: "meta", price: 95, isRelic: true, relicRank: 1, desc: "【破壁至宝】一转吞服无视资质天花板，直砸窍壁 +32% 并永久拉满一转上限至 100%！" },
    relic_iron: { id: "relic_iron", name: "赤铁菌舍利", cat: "relic", path: "meta", price: 210, isRelic: true, relicRank: 2, desc: "【破壁至宝】二转吞服无视资质天花板，直砸窍壁 +32% 并永久拉满二转上限至 100%！" },
    relic_silver: { id: "relic_silver", name: "白银菌舍利", cat: "relic", path: "meta", price: 420, isRelic: true, relicRank: 3, desc: "【破壁至宝】三转吞服无视资质天花板，直砸窍壁 +32% 并永久拉满三转上限至 100%！" },
    relic_gold: { id: "relic_gold", name: "黄金菌舍利", cat: "relic", path: "meta", price: 780, isRelic: true, relicRank: 4, desc: "【破壁至宝】四转吞服无视资质天花板，直砸窍壁 +32% 并永久拉满四转上限至 100%！" },
    relic_amethyst: { id: "relic_amethyst", name: "紫晶菌舍利", cat: "relic", path: "meta", price: 1350, isRelic: true, relicRank: 5, desc: "【破壁至宝】五转吞服无视资质天花板，直砸窍壁 +32% 并永久拉满五转上限至 100%！" }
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

    // 六转仙菌（凡菌万千，仙菌唯一！）
    spring_autumn_cap: {
      id: "spring_autumn_cap", name: "六转仙菌·春秋蜕菌", rank: 6, path: "meta", role: "仙菌", isUniqueImmortal: true,
      feedItem: "mother_ichor", hungerRate: 42, essenceCost: 62, corrAdd: -32, cd: 3, mult: 2.35,
      effect: "spring_autumn", effVal: 0.42, price: 2800, artKey: "gu_spring_autumn_cap",
      desc: "【天地唯一】逆转光阴之仙菌！清减 32 菌蚀、回溯恢复 42% 气血、并轰出无视护甲的岁月蚀斩！",
      lore: "形如蝉蜕与枯荣菌伞交融，一岁一枯荣，可逆乱光阴长河。"
    },
    mother_hive_cap: {
      id: "mother_hive_cap", name: "六转仙菌·万菌母巢", rank: 6, path: "illusion", role: "仙菌", isUniqueImmortal: true,
      feedItem: "mother_ichor", hungerRate: 44, essenceCost: 68, corrAdd: 16, cd: 3, mult: 2.65,
      effect: "mother_hive", effVal: 4, price: 3200, artKey: "gu_mother_hive_cap",
      desc: "【天地唯一】执掌五域母菌之威！融盾 + 4 腐斑 + 麻痹 + 吸血 + 巨额道痕共振！",
      lore: "吞尽太古腐潮本源所炼仙菌，一念之间万千菌丝听令而生。"
    },

    // ==================== V3 真元提纯奇菌链（对标《蛊真人》酒虫：强行撬开本转窍壁天花板 +30%！） ====================
    wine_yeast_gu: {
      id: "wine_yeast_gu", name: "酒糟酵菌", rank: 1, path: "meta", role: "提纯", funcSlot: true, isPurifier: true, purifyRank: 1, loadCost: 1,
      feedItem: "rot_ash", hungerRate: 9, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "purify", effVal: 30, price: 72, artKey: "gu_essence_mother",
      desc: "【一转提纯奇菌 · 装入机能槽】将青铜真元提纯高出一小阶，直接撬开一转窍壁天花板 +30%（直达 100% 巅峰），并令一转即可勉强撬动二转病菌！",
      lore: "生于千年腐酒糟中的乳白活性酵菌，寒门丙丁等打破一转死限的第一重宝。"
    },
    brew_rot_gu: {
      id: "brew_rot_gu", name: "百腐精酿菌", rank: 2, path: "meta", role: "提纯", funcSlot: true, isPurifier: true, purifyRank: 2, loadCost: 2,
      feedItem: "mire_mud", hungerRate: 14, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "purify", effVal: 30, price: 165, artKey: "gu_corrode_cap",
      desc: "【二转提纯奇菌 · 装入机能槽】提纯赤铁真元，撬开二转窍壁天花板 +30% 直达巅峰，并允许二转撬动三转病菌！",
      lore: "以百种腐菇发酵而成的浓醇菌精，饮之窍壁生津、赤铁真元凝若液铁。"
    },
    blood_wine_gu: {
      id: "blood_wine_gu", name: "血醴提元菌", rank: 3, path: "meta", role: "提纯", funcSlot: true, isPurifier: true, purifyRank: 3, loadCost: 2,
      feedItem: "blood_plasma", hungerRate: 20, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "purify", effVal: 30, price: 340, artKey: "gu_blood_skull_cap",
      desc: "【三转提纯奇菌 · 装入机能槽】提纯白银真元，撬开三转窍壁天花板 +30% 直达巅峰！",
      lore: "血锈盐漠秘传提元奇菌，能以精血催生白银高阶真元。"
    },
    volt_brew_gu: {
      id: "volt_brew_gu", name: "紫雷淬元菌", rank: 4, path: "meta", role: "提纯", funcSlot: true, isPurifier: true, purifyRank: 4, loadCost: 3,
      feedItem: "violet_ash", hungerRate: 26, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "purify", effVal: 30, price: 620, artKey: "gu_sky_volt_brain",
      desc: "【四转提纯奇菌 · 装入机能槽】以劫雷淬炼黄金真元，撬开四~五转窍壁天花板 +30%！",
      lore: "雷焦绝岭凝出的雷酿活菌，连五转紫晶窍壁都能被其电弧震松。"
    },

    // ==================== V3 七大功能病菌（装入独立机能槽 · 打破高山/绝毒/地火/沉渊四大险地屏障！） ====================
    wind_spore_gu: {
      id: "wind_spore_gu", name: "风孢疾足菌", rank: 1, path: "thunder", role: "机能", funcSlot: true, funcType: "flight_light", loadCost: 1,
      moveMult: 1.35, fleeBonus: 0.22, feedItem: "thunder_ash", hungerRate: 8, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_speed", effVal: 0.35, price: 48, artKey: "gu_volt_thread",
      desc: "【一转移速机能菌】寄生双足筋膜：大世界移速 +35%，战斗遁走成率 +22%，抢救稀菇保鲜期利器！",
      lore: "每踏一步便在脚踝爆开一缕轻烟孢气，日行三百里而不喘。"
    },
    bone_wing_gu: {
      id: "bone_wing_gu", name: "骨翼滑翔菌", rank: 2, path: "bone", role: "机能", funcSlot: true, funcType: "flight", loadCost: 2,
      moveMult: 1.55, canFly: true, fleeBonus: 0.38, feedItem: "rock_marrow", hungerRate: 13, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_flight", effVal: 0.55, price: 118, artKey: "gu_bone_lichen",
      desc: "【二转飞行机能菌】背生半透明骨膜孢翼：大世界移速 +55% 并可直接【翻越⛰险峰绝崖】偷采悬崖千年老菇！战时闪避 +6%、遁走 +38%。",
      lore: "枯骨松窟独有飞菌，迎风张翼时发出枯叶般的沙沙轻响。"
    },
    thunder_wing_gu: {
      id: "thunder_wing_gu", name: "雷翼裂空菌", rank: 4, path: "thunder", role: "机能", funcSlot: true, funcType: "flight", loadCost: 3,
      moveMult: 1.90, canFly: true, fleeBonus: 0.55, dodgeBonus: 0.12, feedItem: "violet_ash", hungerRate: 24, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_flight_hi", effVal: 0.90, price: 480, artKey: "gu_abyss_volt_web",
      desc: "【四转极速飞行菌】大世界移速 +90%、无视一切⛰高山险崖，战时常驻 +12% 闪避与极高逃遁率！",
      lore: "四转雷道至宝，振翅如紫电划破长空，半日可横穿五域。"
    },
    filter_moss_gu: {
      id: "filter_moss_gu", name: "滤瘴白苔菌", rank: 1, path: "rot", role: "机能", funcSlot: true, funcType: "antidote", loadCost: 1,
      antiPoison: true, feedItem: "clear_herb", hungerRate: 8, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_antidote", effVal: 0.15, price: 52, artKey: "gu_toxic_umbrella",
      desc: "【一转防毒机能菌】免疫【☠绝毒浓瘴渊】环境蚀血与涨蚀，可安全深入毒渊采奇菇；战时每回合降 15% 菌蚀涨幅并净毒！",
      lore: "贴附于喉鼻间的苍白苔丝，将剧毒瘴雾过滤成微苦凉气。"
    },
    cold_fire_gu: {
      id: "cold_fire_gu", name: "寒髓避火菌", rank: 2, path: "bone", role: "机能", funcSlot: true, funcType: "fireproof", loadCost: 2,
      antiFire: true, feedItem: "yin_dew", hungerRate: 13, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_fireproof", effVal: 0.25, price: 115, artKey: "gu_iron_bone_cap",
      desc: "【二转防火机能菌】体表渗出冰凉寒菌膜：可踏入【🔥地火焦炎缝】采火脉奇菇与触媒；战时受火系/大净火/高爆发伤害 -25%！",
      lore: "越遇烈火越散寒雾，是魔修对抗青岚药宗大净火的保命奇菌。"
    },
    gill_dive_gu: {
      id: "gill_dive_gu", name: "鱼鳃闭气菌", rank: 2, path: "illusion", role: "机能", funcSlot: true, funcType: "diving", loadCost: 2,
      canDive: true, feedItem: "yin_dew", hungerRate: 13, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_diving", effVal: 0.20, price: 112, artKey: "gu_decoy_cocoon",
      desc: "【二转潜水机能菌】耳后生出微细菌鳃：可下潜【🌊沉渊暗河潭】打捞沉船元石、水底残方与水生奇菇！战斗每回合额外回元 +3。",
      lore: "能在最阴冷缺氧的沉渊泥底吐纳水气，打捞三百年沉船宝藏。"
    },
    cold_sac_gu: {
      id: "cold_sac_gu", name: "寒囊保鲜菌", rank: 1, path: "meta", role: "机能", funcSlot: true, funcType: "storage", loadCost: 1,
      freshBonus: 3, feedItem: "clear_herb", hungerRate: 8, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_storage", effVal: 3, price: 58, artKey: "gu_skin_veil",
      desc: "【一转储藏保鲜菌】行囊中所有新采【稀世奇菇】保鲜期直接 +3 日！跨五域倒卖新鲜稀菇赚暴利必备神菌！",
      lore: "腹侧生出一只冰凉软囊，塞入其中的奇菇数日不萎、孢香如初。"
    },
    earth_ear_gu: {
      id: "earth_ear_gu", name: "地听菌须", rank: 1, path: "illusion", role: "机能", funcSlot: true, funcType: "scout", loadCost: 1,
      scout: true, feedItem: "yin_dew", hungerRate: 8, essenceCost: 0, corrAdd: 0, cd: 0, mult: 0,
      effect: "func_scout", effVal: 1, price: 54, artKey: "gu_mist_spore",
      desc: "【一转侦察机能菌】大世界高亮全图隐藏【千年老菇 / 血沃新菇 / 暗河入口】；战前直接透视敌修真元上限与隐藏意图！",
      lore: "细如发丝的苍紫菌须探入泥土，十里之外奇菇绽放皆可听闻。"
    },

    // ==================== V3 四枚「规则改写型天选畸变核」（打破底层规则的核心拼图！） ====================
    ks_pain_core: {
      id: "ks_pain_core", name: "畸变·噬痛疯核", rank: 2, path: "blood", role: "规则核", mutated: true, isKeystone: true, keystoneId: "pain_core",
      feedItem: "blood_plasma", hungerRate: 16, essenceCost: 22, corrAdd: 8, cd: 2, mult: 1.45,
      effect: "blood_pact", effVal: 0.25, price: 380, artKey: "gu_mut_blood_bone",
      desc: "【规则改写核】装备后：你彻底无法被治疗，但每次受击或自损血立刻转化为等量【血骨护盾】并回复 6 点真元！",
      lore: "彻底抛弃血肉愈合本能的疯魔之核，将一切痛苦瞬间凝固为狰狞血骨。"
    },
    ks_mana_rot: {
      id: "ks_mana_rot", name: "畸变·倒流腐囊", rank: 2, path: "rot", role: "规则核", mutated: true, isKeystone: true, keystoneId: "mana_rot",
      feedItem: "mire_mud", hungerRate: 16, essenceCost: 20, corrAdd: 7, cd: 2, mult: 1.35,
      effect: "rot_stack", effVal: 3, price: 380, artKey: "gu_mut_blind_eater",
      desc: "【规则改写核】装备后：敌方【腐斑】不再掉血，改为每层每回合窃取敌方 4 点真元反哺己身并降敌 4% 攻击！",
      lore: "逆向吞噬灵机的怪诞腐囊，能把高转老怪活活吸成空蓝木桩。"
    },
    ks_iron_lock: {
      id: "ks_iron_lock", name: "畸变·绝壁菌锁", rank: 3, path: "bone", role: "规则核", mutated: true, isKeystone: true, keystoneId: "iron_lock",
      feedItem: "rock_marrow", hungerRate: 21, essenceCost: 28, corrAdd: 8, cd: 2, mult: 1.25,
      effect: "thorn_shield", effVal: 0.34, price: 560, artKey: "gu_immortal_bone_cap",
      desc: "【规则改写核】装备后：你的【骨菌甲】跨回合不再衰减 35%（可无限叠成铁壁！），代价是自然回元降低 25%！",
      lore: "死死锁住钙化骨甲的僵硬死核，配合碎甲引信可攒出毁天灭地的一击。"
    },
    ks_mad_eye: {
      id: "ks_mad_eye", name: "畸变·狂蚀之瞳", rank: 3, path: "illusion", role: "规则核", mutated: true, isKeystone: true, keystoneId: "mad_eye",
      feedItem: "ghost_spore", hungerRate: 21, essenceCost: 26, corrAdd: 12, cd: 2, mult: 1.65,
      effect: "mad_laugh", effVal: 3, price: 580, artKey: "gu_mut_mad_laugh",
      desc: "【规则改写核】装备后：菌蚀 75–99% 时不再反噬失败，反而每多 10 蚀使跨道反应威力 +8%；但触碰 100% 菌爆直接自损 50% 血！",
      lore: "刀尖起舞的疯癫之瞳，越濒临彻底失控，杀招越璀璨致命。"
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

  // ==================== 5 大域首领（严格匹配 V3 回合制双真元条与 6~12 回合博弈！） ====================
  const BOSSES = {
    mire_hydra: {
      id: "mire_hydra", name: "腐沼毒蛟", title: "第一域霸主 · 二转妖兽", rank: 2, region: "rot_mire",
      path: "rot", hp: 340, atk: 22, maxEssence: 72, turnRegen: 14, rewardStones: 110, dropRelic: "relic_bronze",
      dropItem: "mire_mud", dropGu: "corrode_cap", dropHerb: "rot_spore_cap", artKey: "boss_mire_hydra",
      mech: "mire_regen_shell",
      mechName: "毒瘴回血壳",
      mechHint: "每两回合张开【毒瘴回血壳】回血！用【腐斑+血霉(溃血烂疮)】反转其治疗，或【雷丝打断】破招反噬！"
    },
    bone_treant: {
      id: "bone_treant", name: "枯骨松王", title: "第二域霸主 · 三转无智菌尸", rank: 3, region: "bone_pine",
      path: "bone", hp: 720, atk: 36, maxEssence: 105, turnRegen: 18, rewardStones: 220, dropRelic: "relic_iron",
      dropItem: "rock_marrow", dropGu: "bone_king_cap", dropHerb: "bone_bark_cap", artKey: "boss_bone_treant",
      mech: "bone_thorn_stance",
      mechName: "百骨反刺阵",
      mechHint: "周期竖起【百骨反刺(45%反伤)】！硬砍必反死自己，用【雷滞+骨癣(震骨崩阵)】掀翻阵势，或敛息叠甲避锋！"
    },
    blood_fiend: {
      id: "blood_fiend", name: "血锈魔修·厉煞", title: "第三域霸主 · 三转巅峰魔修", rank: 3, region: "blood_salt",
      path: "blood", hp: 1280, atk: 54, maxEssence: 140, turnRegen: 22, isCultivator: true, rewardStones: 410, dropRelic: "relic_silver",
      dropItem: "blood_plasma", dropGu: "blood_skull_cap", dropHerb: "plague_lotus_cap", artKey: "boss_blood_fiend",
      mech: "blood_frenzy_cleave",
      mechName: "嗜血狂怒斩",
      mechHint: "蓄力一回合轰出【嗜血狂怒斩】巨伤回血！看准头顶蓄力必用【雷丝打断】触发破招反噬，或抽干其真元！"
    },
    volt_matriarch: {
      id: "volt_matriarch", name: "雷焦母伞", title: "第四域霸主 · 四转天菌", rank: 4, region: "thunder_ridge",
      path: "thunder", hp: 2650, atk: 84, maxEssence: 185, turnRegen: 28, rewardStones: 740, dropRelic: "relic_gold",
      dropItem: "violet_ash", dropGu: "sky_volt_brain", dropHerb: "thunder_crown_cap", artKey: "boss_volt_matriarch",
      mech: "dual_polarity",
      mechName: "双相雷毒壳",
      mechHint: "在【绝缘雷壳】与【抗毒血壳】间轮换！顺克制流派进攻造成 1.38 倍破壳重创，或用【震骨崩阵】强破极性！"
    },
    ancient_mother: {
      id: "ancient_mother", name: "太古母菌尊", title: "终极霸主 · 六转准仙母巢", rank: 6, region: "mother_abyss",
      path: "illusion", hp: 4400, atk: 118, maxEssence: 260, turnRegen: 38, rewardStones: 1800, dropRelic: "relic_amethyst",
      dropItem: "mother_ichor", dropGu: "mother_hive_cap", dropHerb: "primordial_mother_cap", artKey: "boss_ancient_mother",
      mech: "five_plague_cycle",
      mechName: "五病轮回劫",
      mechHint: "每跌破 72% / 44% / 20% 血量轮换五病领域并掀起【菌蚀潮】！以多流派跨道反应、规则核与精准控蚀斩杀棋手！"
    }
  };

  // ==================== 野外菌兽与敌修模板（严格匹配 V3 回合制 3~6 回合防崩曲线） ====================
  const WILD_ENEMIES = [
    { id: "w_mire_toad", region: "rot_mire", name: "腐背菌蟾", rank: 1, path: "rot", artKey: "wild_rot_toad", hp: 64, atk: 12, maxEssence: 40, turnRegen: 8, stones: 18, dropItem: "rot_ash", dropHerb: "rot_spore_cap", wildGu: "toxic_umbrella", style: "毒孢慢喷" },
    { id: "w_blood_bat", region: "rot_mire", name: "血孢盲蝠", rank: 1, path: "blood", artKey: "wild_blood_bat", hp: 72, atk: 14, maxEssence: 44, turnRegen: 9, stones: 22, dropItem: "beast_blood", dropHerb: "blood_moss_cap", wildGu: "blood_speck", style: "吸血突袭" },
    { id: "w_rogue_1", region: "rot_mire", name: "劫道散修·黑三", rank: 1, path: "illusion", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 86, atk: 15, maxEssence: 52, turnRegen: 11, stones: 32, dropItem: "yin_dew", dropHerb: "rot_spore_cap", wildGu: "mist_spore", style: "迷孢偷袭" },

    { id: "w_bone_wolf", region: "bone_pine", name: "骨藓白狼", rank: 2, path: "bone", artKey: "wild_bone_wolf", hp: 148, atk: 21, maxEssence: 68, turnRegen: 13, stones: 44, dropItem: "bone_dust", dropHerb: "bone_bark_cap", wildGu: "bone_lichen", style: "叠甲扑咬" },
    { id: "w_volt_mantis", region: "bone_pine", name: "雷丝菌螳", rank: 2, path: "thunder", artKey: "wild_volt_mantis", hp: 138, atk: 24, maxEssence: 74, turnRegen: 15, stones: 48, dropItem: "thunder_ash", dropHerb: "volt_twig_cap", wildGu: "shock_umbrella", style: "高频雷斩" },
    { id: "w_rogue_2", region: "bone_pine", name: "盗墓菌修·阴九", rank: 2, path: "rot", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 175, atk: 25, maxEssence: 86, turnRegen: 16, stones: 68, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "iron_bone_cap", style: "腐甲反制" },

    { id: "w_salt_ghoul", region: "blood_salt", name: "血锈菌尸", rank: 3, path: "blood", artKey: "wild_salt_ghoul", hp: 295, atk: 38, maxEssence: 100, turnRegen: 18, stones: 98, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "leech_crimson", style: "残血狂吸" },
    { id: "w_rogue_3", region: "blood_salt", name: "血煞劫修·屠七", rank: 3, path: "blood", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 335, atk: 42, maxEssence: 118, turnRegen: 20, stones: 125, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "plague_matriarch", style: "狂怒血斩" },

    { id: "w_volt_ape", region: "thunder_ridge", name: "焦雷菌猿", rank: 4, path: "thunder", artKey: "wild_volt_ape", hp: 540, atk: 62, maxEssence: 140, turnRegen: 24, stones: 195, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "abyss_volt_web", style: "蓄力雷砸" },
    { id: "w_enforcer_4", region: "thunder_ridge", name: "药宗执法巡使", rank: 4, path: "bone", artKey: "npc_qinglan_warden", isCultivator: true, hp: 590, atk: 68, maxEssence: 160, turnRegen: 26, stones: 235, dropItem: "calm_powder", dropHerb: "thunder_crown_cap", wildGu: "thousand_face_cap", style: "正道护罩" },

    { id: "w_abyss_wraith", region: "mother_abyss", name: "太古菌魅", rank: 5, path: "illusion", artKey: "wild_abyss_wraith", hp: 920, atk: 96, maxEssence: 200, turnRegen: 32, stones: 380, dropItem: "five_poison_sap", dropHerb: "primordial_mother_cap", wildGu: "nightmare_cap", style: "梦魇控心" },
    { id: "w_abyss_stalker", region: "mother_abyss", name: "疯魔五转老怪", rank: 5, path: "rot", artKey: "npc_mother_envoy", isCultivator: true, hp: 2150, atk: 128, stones: 540, exp: 490, dropItem: "ancient_marrow", dropHerb: "primordial_mother_cap", wildGu: "abyss_rot_cap", style: "百毒灭生" }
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
    },
    {
      id: "ji_qingshuang", name: "纪清霜", title: "青岚药宗净火圣女 · 一号宿敌", region: "rot_mire", faction: "righteous", artKey: "npc_ji_qingshuang",
      bio: "甲等 94% 孢海的『正道版沈晦』——极度自律、聪慧冷绝，绝非天真温室花朵。她真心欲以大净火焚尽腐潮救世，却在层层真相中与你展开贯穿五域的棋手级博弈。",
      acts: [
        {
          title: "第一幕 · 开窍霜眸",
          text: "开窍大典高台之上，纪清霜袖间跃动一朵寒蓝净火莲，冷眸却越过人群死死锁住丙等席上的你：『你方才被古月寒折辱时，眼底竟无半点少年忿怒——倒像活了四百年的老怪物。』",
          choices: [
            { label: "平静拱手：『圣女眼毒，寒门命贱，早学会把怒气换成元石了』", repDelta: 6, stonesDelta: 18, daoPath: "illusion", daoDelta: 22, log: "纪清霜唇角微勾，抛下一瓶稳菌散记住了你的名字。" },
            { label: "冷笑反问：『药宗高台之上，可曾闻见山脚下腐土的血腥味？』", infamyDelta: 8, daoPath: "rot", daoDelta: 28, itemGive: { calm_powder: 1 }, log: "纪清霜眸色骤冷，指尖霜火吞吐，将你列为头号可疑散修！" }
          ]
        },
        {
          title: "第二幕 · 霜火试锋",
          text: "枯骨鬼市暗巷中，微服查探叛徒的纪清霜与你狭路相逢。她掌心霜火未散：『我查的是药宗私流黑市的血霉残方——你若肯交出古月寒暗账，今日便算两清。』",
          choices: [
            { label: "各取所需：交出暗账副本，换取药宗四转雷方线索与稳菌散", repDelta: 10, stonesDelta: 55, itemGive: { calm_powder: 2, rock_marrow: 1 }, log: "你与纪清霜各自留了三成后手，冷淡成交，却默契记下彼此路数。" },
            { label: "正面试招！亲自称量甲等圣女【大净霜火】的斤两！", battleEnemy: { name: "净火圣女·纪清霜", rank: 2, path: "thunder", isCultivator: true, hp: 255, atk: 26, maxEssence: 92, turnRegen: 17, stones: 95, dropItem: "calm_powder", dropHerb: "volt_twig_cap", wildGu: "shock_umbrella", style: "大净霜火" }, infamyDelta: 10, log: "霜蓝火莲与毒腐孢雾轰然对撞，你与宿敌初分高下！" }
          ]
        },
        {
          title: "第三幕 · 断枷成棋",
          text: "雷焦绝巅风雪扑面，纪清霜亲手捏碎了腰间象征药宗圣女的净火玉佩，寒声道：『师门以万修为皿，地底母菌视众生为棋。从今日起，我既不跪天祖，也不臣你——太古母菌渊中，各凭本事掀翻这盘死棋！』",
          choices: [
            { label: "敬她是个清醒对手，赠出一枚稀菇线索缔结渊心暂盟", repDelta: 16, daoPath: "thunder", daoDelta: 70, itemGive: { violet_ash: 2, calm_powder: 2 }, log: "纪清霜微不可察地颔首：『渊心见。』你们成为互相忌惮却能背靠背杀棋手的双骄！" },
            { label: "『既为同路棋手，先分个高下再入渊！』", battleEnemy: { name: "断枷圣女·纪清霜", rank: 4, path: "thunder", isCultivator: true, hp: 1580, atk: 78, maxEssence: 185, turnRegen: 28, stones: 280, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "sky_volt_brain", style: "霜火焚世" }, infamyDelta: 14, log: "雷焦绝巅一战震动四域，你与纪清霜以命试锋！" }
          ]
        }
      ]
    }
  ];

  // ==================== V3 入道五劫（紧扣：稀菇3选1抽菌 → 实战盲试悟反应 → 夺提纯/舍利破天花板 → 冲二转开融脉杀招 → 拆困难副本！） ====================
  const ONBOARDING_STEPS = [
    { id: "ob_draw", title: "第一劫 · 稀菇抽菌", goal: "在【菌窍养菌 → 稀菇抽菌台】用随身新鲜奇菇散香开盒，3 选 1 捕得你的第二株随机词条病菌！", rewardText: "+30 元石 · 腐木灰×2", stones: 30, items: { rot_ash: 2 } },
    { id: "ob_react", title: "第二劫 · 盲试悟律", goal: "携带两株不同流派病菌实战（或在【腐木桩演武】试招），亲手撞出并点亮你的第 1 条未知跨道菌变反应！", rewardText: "+38 元石 · 稳菌散×1", stones: 38, items: { calm_powder: 1 } },
    { id: "ob_cap", title: "第三劫 · 破窍天花板", goal: "单靠打坐元石会卡死在窍壁天花板！寻得【酒糟酵菌】装入机能槽或夺取【青铜菌舍利】将一转上限推至 100%！", rewardText: "+48 元石 · 毒沼泥×1", stones: 48, items: { mire_mud: 1 } },
    { id: "ob_rank2", title: "第四劫 · 破转开窍", goal: "窍壁臻至巅峰后发起【冲窍破转劫】，晋升【二转·赤铁菌海】解锁杀招槽、首处五脏融脉与枯骨松窟！", rewardText: "+75 元石 · 精血浆×1", stones: 75, items: { blood_plasma: 1 } },
    { id: "ob_trial", title: "第五劫 · 拆穿死窟", goal: "围绕自研体系（融脉 + 杀招 + 反应）攻克首座机制困难副本【腐根古菌窟 · 双生蛟试炼】！", rewardText: "+120 元石 · 枯松骨芝奇菇×1", stones: 120, items: { calm_powder: 2 }, herb: "bone_bark_cap" }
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

  // ==================== 四大终极结局（含二周目斩天隐藏真结局！） ====================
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
    },
    chessmaster_true: {
      id: "chessmaster_true",
      title: "终局·真 · 【执棋斩天】",
      subtitle: "既不做药宗药皿，亦不做天意猎犬——今日换吾执子！",
      desc: "二周目中你亲手斩断识海深处太古母菌埋下的天意丝线，借药宗天祖【大净火】烧穿母菌真核，再于两败俱伤刹那尽诛双棋手！断枷后的纪清霜于渊畔冷眼颔首，五域自此无天意亦无伪道，唯余你化百病为舟、执掌苍穹真界棋局！"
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
      scene: "沼泽断木旁，一名青菌山寨外门弟子正与一名毒沼魔修死斗，只为争夺树洞中刚绽放的一株稀有【腐沼毒伞奇菇】以及伴生奇菌！",
      rivalA: "青菌外门弟子", rivalB: "毒沼散修·烂指",
      enemyDef: { name: "负伤胜出者·烂指", rank: 1, path: "rot", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 105, atk: 15, maxEssence: 54, turnRegen: 11, stones: 58, dropItem: "mire_mud", dropHerb: "rot_spore_cap", wildGu: "wine_yeast_gu", style: "残血毒拼" },
      helpEnemyDef: { name: "毒沼魔修·烂指", rank: 1, path: "rot", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 96, atk: 14, maxEssence: 50, turnRegen: 10, stones: 44, dropItem: "mire_mud", dropHerb: "rot_spore_cap", wildGu: "toxic_umbrella", style: "毒孢狂攻" },
      prizeText: "新鲜奇菇 + 概率夺一转提纯【酒糟酵菌】· 毒沼泥",
      prizeGu: "wine_yeast_gu", prizeHerb: "rot_spore_cap", prizeItem: "mire_mud", prizeStones: 58
    },
    {
      id: "contest_bone_stele", region: "bone_pine", rank: 2, path: "bone",
      title: "松窟火并 · 夺奇菇残方",
      scene: "两伙盗墓菌修在古松骸坑里杀得鲜血淋漓，半截白骨匣滚落石缝——里面盛着【枯松骨芝奇菇】与伴生病菌残方！",
      rivalA: "枯骨盗修·白牙", rivalB: "鬼市劫匪·铁爪",
      enemyDef: { name: "血战余生·白牙", rank: 2, path: "bone", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 205, atk: 24, maxEssence: 86, turnRegen: 16, stones: 115, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "bone_wing_gu", recipeDrop: "rec_bone_king_cap", style: "骨甲拼死" },
      helpEnemyDef: { name: "鬼市劫匪·铁爪", rank: 2, path: "bone", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 192, atk: 23, maxEssence: 80, turnRegen: 15, stones: 88, dropItem: "rock_marrow", dropHerb: "bone_bark_cap", wildGu: "bone_lichen", style: "铁骨冲撞" },
      prizeText: "【枯松骨芝奇菇】+ 伴生【骨翼滑翔菌】或三转残方",
      prizeGu: "bone_wing_gu", prizeHerb: "bone_bark_cap", prizeItem: "rock_marrow", prizeStones: 115
    },
    {
      id: "contest_blood_feud", region: "blood_salt", rank: 3, path: "blood",
      title: "盐漠内讧 · 血菇引菌",
      scene: "血锈盐井边，两名三转血修因分赃【百瘴母莲奇菇】反目成仇，奇菇孢香已招来稀世血道病菌盘旋！",
      rivalA: "血煞堂护法", rivalB: "叛逃血修·赤鳞",
      enemyDef: { name: "狂血余孽·赤鳞", rank: 3, path: "blood", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 380, atk: 42, maxEssence: 120, turnRegen: 20, stones: 210, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "blood_skull_cap", style: "燃血搏命" },
      helpEnemyDef: { name: "叛逃血修·赤鳞", rank: 3, path: "blood", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 355, atk: 40, maxEssence: 114, turnRegen: 19, stones: 160, dropItem: "blood_plasma", dropHerb: "plague_lotus_cap", wildGu: "leech_crimson", style: "血刃乱斩" },
      prizeText: "【百瘴母莲奇菇】+【血颅洗窍菌】· 精血浆",
      prizeGu: "blood_skull_cap", prizeHerb: "plague_lotus_cap", prizeItem: "blood_plasma", prizeStones: 200
    },
    {
      id: "contest_volt_hunt", region: "thunder_ridge", rank: 4, path: "thunder",
      title: "雷崖围剿 · 渔翁之利",
      scene: "青岚药宗执法队正围攻一名采得【九霄雷冠奇菇】的魔道雷修，漫天紫雷轰碎山石，双方真元俱已见底！",
      rivalA: "药宗执法小队", rivalB: "魔道雷修·雷疯子",
      enemyDef: { name: "孤注一掷·雷疯子", rank: 4, path: "thunder", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 660, atk: 68, maxEssence: 164, turnRegen: 26, stones: 360, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "sky_volt_brain", style: "疯雷绝命" },
      helpEnemyDef: { name: "魔道雷修·雷疯子", rank: 4, path: "thunder", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 620, atk: 64, maxEssence: 156, turnRegen: 25, stones: 270, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "abyss_volt_web", style: "雷丝截杀" },
      prizeText: "【九霄雷冠奇菇】+ 四转【天雷菌脑】· 紫雷晶灰",
      prizeGu: "sky_volt_brain", prizeHerb: "thunder_crown_cap", prizeItem: "violet_ash", prizeStones: 350
    },
    {
      id: "contest_abyss_ichor", region: "mother_abyss", rank: 5, path: "illusion",
      title: "渊畔互噬 · 夺太古仙芝",
      scene: "太古母菌渊裂隙旁，两名五转老怪为抢一株刚绽放的【太古母芝仙菇】打得菌躯残破，此刻正是黄雀出手绝佳良机！",
      rivalA: "五转幻魔·无面客", rivalB: "五转腐尊·黑沼公",
      enemyDef: { name: "残躯五转·黑沼公", rank: 5, path: "rot", artKey: "npc_mother_envoy", isCultivator: true, hp: 1120, atk: 102, maxEssence: 215, turnRegen: 34, stones: 640, dropItem: "mother_ichor", dropHerb: "primordial_mother_cap", wildGu: "hundred_plague_cap", style: "百毒绝杀" },
      helpEnemyDef: { name: "五转腐尊·黑沼公", rank: 5, path: "rot", artKey: "npc_mother_envoy", isCultivator: true, hp: 1050, atk: 96, maxEssence: 205, turnRegen: 32, stones: 460, dropItem: "five_poison_sap", dropHerb: "primordial_mother_cap", wildGu: "abyss_rot_cap", style: "腐渊吞噬" },
      prizeText: "【太古母芝仙菇】+【太古母菌液】· 五转病菌",
      prizeGu: "hundred_plague_cap", prizeHerb: "primordial_mother_cap", prizeItem: "mother_ichor", prizeStones: 600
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
    },
    ji_qingshuang: {
      actIdx: 0,
      label: "✦【先知破局】低声吐出「赤煞血坛·朱红密令」七字，令纪清霜霜眸剧震，提前奉上稳菌散与雷道秘闻！",
      repDelta: 12, stonesDelta: 45, daoPath: "thunder", daoDelta: 55, itemGive: { calm_powder: 2, thunder_ash: 2 },
      log: "【先知算计】纪清霜指尖霜火骤然熄灭半分，深深望了你一眼，悄然塞来药宗密记与灵材！"
    }
  };

  // ==================== V3 十大跨道病菌变异反应（开局全隐藏为 ???，实战盲试或读残卷悟出载入《菌道实验录》！） ====================
  const CROSS_REACTIONS = [
    { id: "rx_rot_thunder", statusReq: "rot", triggerPath: "thunder", name: "腐雷菌爆", short: "⚡腐雷菌爆", clue: "腐斑未散，复引焦雷劈落……", desc: "消耗至多 3 层腐斑引爆穿透真伤，并令敌方下回合真元回复归零（麻痹）！" },
    { id: "rx_rot_blood", statusReq: "rot", triggerPath: "blood", name: "溃血烂疮", short: "🩸溃血烂疮", clue: "毒腐入血，生机反作死血……", desc: "令敌方陷入 2 回合【溃疮】：一切回血与吸血全部反转为等额掉血！（专克回血壳/厉煞）" },
    { id: "rx_rot_bone", statusReq: "rot", triggerPath: "bone", name: "朽骨裂甲", short: "🦴朽骨裂甲", clue: "以重骨压碎腐朽之壳……", desc: "立碎敌方 60% 当前护盾，并附加 2 回合【破甲（受击伤害 +18%）】！" },
    { id: "rx_rot_illusion", statusReq: "rot", triggerPath: "illusion", name: "毒瘴迷心", short: "🌀毒瘴迷心", clue: "腐雾化迷烟，令敌自斩……", desc: "按腐斑层数转化为额外【致幻】层数，下回合敌方攻击有极高概率反伤自身！" },
    { id: "rx_blood_thunder", statusReq: "blood", triggerPath: "thunder", name: "焦血断脉", short: "⚡焦血断脉", clue: "血瘟缠窍，雷丝可一击抽干其真元……", desc: "强抽敌方 25% 当前真元，并按血瘟层数引爆流失生命比例雷伤！" },
    { id: "rx_blood_bone", statusReq: "blood", triggerPath: "bone", name: "血骨噬心", short: "🩸血骨噬心", clue: "骨癣吞血瘟，反铸血骨重铠……", desc: "消耗敌方血瘟层数，为主角瞬间铸就等比例【血骨护盾】并吸血回命！" },
    { id: "rx_blood_illusion", statusReq: "blood", triggerPath: "illusion", name: "血梦疯癫", short: "🌀血梦疯癫", clue: "红霉入梦，敌必失智弃防……", desc: "令敌陷入 2 回合【狂乱】：护甲清零、受击 +20%，但敌攻略涨 12%！" },
    { id: "rx_volt_bone", statusReq: "volt", triggerPath: "bone", name: "震骨崩阵", short: "⚡震骨崩阵", clue: "雷滞缠身时猛施骨击，可掀翻反刺与极性壳……", desc: "强制解除敌方【百骨反刺 / 双相极性壳 / 回血壳】姿态并追加骨震真伤！" },
    { id: "rx_volt_illusion", statusReq: "volt", triggerPath: "illusion", name: "神经错乱", short: "🌀神经错乱", clue: "雷乱脑脉再叠幻梦，蓄力大招必自炸……", desc: "强制打断敌方蓄力触发【双倍破招反噬】，抽扣敌方 24 点真元！" },
    { id: "rx_bone_illusion", statusReq: "bone", triggerPath: "illusion", name: "虚实骨牢", short: "🦴虚实骨牢", clue: "重骨压阵、幻影成牢……", desc: "主角立刻获得 1 层【替身菌茧】，并附加敌方 2 回合虚弱（伤害 -18%）！" }
  ];

  // ==================== V3 稀菇抽菌五档品阶 & 野生变异词条（株型基因） ====================
  const GU_RARITIES = {
    common:  { id: "common",  name: "凡株", color: "#9da297", weight: 42, desc: "常规白板活菌，适合过渡、炼菌或鬼市变现。" },
    good:    { id: "good",    name: "良株", color: "#63d284", weight: 34, desc: "携带 1 条实用基因词条。" },
    prime:   { id: "prime",   name: "极品", color: "#e5bc63", weight: 16, desc: "携带 1 条核心构筑引擎词条！" },
    variant: { id: "variant", name: "异种", color: "#ba85ff", weight: 6.5, desc: "携带 1 强效变招 + 1 真实代价的双刃异种基因！" },
    keystone:{ id: "keystone",name: "天选核", color: "#ff6b6b", weight: 1.5, desc: "可改写底层战斗规则的稀世天选畸变核！" }
  };

  const GU_AFFIXES = {
    frugal:    { id: "frugal",    tier: "good",    name: "节食", desc: "日常供养耗粮 -25%" },
    light:     { id: "light",     tier: "good",    name: "轻载", desc: "所占菌窍负荷 -1（最低 1）" },
    cheap:     { id: "cheap",     tier: "good",    name: "省元", desc: "催动真元消耗 -3" },
    plated:    { id: "plated",    tier: "good",    name: "厚壳", desc: "催动时附赠 8% 最大生命骨甲" },
    corrosive: { id: "corrosive", tier: "prime",   name: "附腐", desc: "命中额外叠加 +1 层【腐斑】" },
    siphon:    { id: "siphon",    tier: "prime",   name: "汲元", desc: "命中窃取敌方 4 点真元反哺己身" },
    serene:    { id: "serene",    tier: "prime",   name: "清心", desc: "催动时额外降低 4 点菌蚀" },
    breaker:   { id: "breaker",   tier: "prime",   name: "连震", desc: "击碎敌方护盾时返还 1 AP（每战限 1 次）" },
    bloodgreed:{ id: "bloodgreed",tier: "variant", name: "贪血", desc: "耗粮 +40%，但命中偷取敌方 12% 护盾并吸血 18%" },
    frenzy:    { id: "frenzy",    tier: "variant", name: "疯殖", desc: "每次催动菌蚀 +5，但本回合跨道反应威力 +18%" },
    lone:      { id: "lone",      tier: "variant", name: "孤鸣", desc: "战槽仅装 ≤2 株战菌时威力 +22%" },
    corpseborn:{ id: "corpseborn",tier: "variant", name: "尸生", desc: "以尸肥菇专属：击杀目标立刻返还 35% 最大真元！" }
  };

  // ==================== V3 五脏活菌融脉槽（二转起逐转解锁，免口粮腾负荷化作永久器官异变！） ====================
  const ORGANS = [
    { id: "lung",  name: "肺腑 · 毒腐菌肺", path: "rot",      artKey: "pathogen_rot",      reqRank: 2, bonusDesc: "每回合首攻自动附 1 层腐斑 + 永久毒腐道痕（随融入转数递升）", drawbackDesc: "永久显性菌相上涨，常规治疗效率 -10%" },
    { id: "heart", name: "心脏 · 血霉狂心", path: "blood",    artKey: "pathogen_blood",    reqRank: 2, bonusDesc: "每回合初自损 3% 气血换取 +6 真元与吸血加成（绝佳自残引擎！）", drawbackDesc: "永久显性菌相上涨，每 3 日需 1 兽血囊供养" },
    { id: "spine", name: "脊骨 · 铁骨菌脊", path: "bone",     artKey: "pathogen_bone",     reqRank: 2, bonusDesc: "开战自带高额【骨菌甲】+ 受击减伤 + 反刺（随融入转数递升）", drawbackDesc: "永久显性菌相上涨，微降基础闪避" },
    { id: "brain", name: "脑脉 · 雷丝神经", path: "thunder",  artKey: "pathogen_thunder",  reqRank: 2, bonusDesc: "每回合自然回元 +3，破招打断额外返还 14 点真元！", drawbackDesc: "永久显性菌相上涨，杀招菌蚀微增" },
    { id: "eye",   name: "眼肌 · 幻梦重瞳", path: "illusion", artKey: "pathogen_illusion", reqRank: 2, bonusDesc: "开战自带 1 层【替身菌茧】+ 闪避提升 + 致幻自伤概率大涨", drawbackDesc: "永久显性菌相上涨，最大气血微降 5%" }
  ];

  // ==================== V3 杀招「阵眼引信」（三转起解锁，自由镶嵌至杀招打造独门引擎！） ====================
  const KILLER_FUSES = [
    { id: "none",        name: "无阵眼引信", reqRank: 2, desc: "常规杀招形态，无额外条件修饰。" },
    { id: "fuse_corr",   name: "蚀渊引信",   reqRank: 3, desc: "自身菌蚀 ≥ 55% 时，本杀招耗元减半并立刻压降 15 点菌蚀！" },
    { id: "fuse_armor",  name: "碎甲引信",   reqRank: 3, desc: "消耗自身全部当前骨菌甲，将护甲值的 120% 转化为无视防御的骨爆真伤！" },
    { id: "fuse_drain",  name: "榨元引信",   reqRank: 3, desc: "敌方每存在 1 种负面状态，额外抽干敌修 8 点真元并返还自身 6 点！" },
    { id: "fuse_organs", name: "百病引信",   reqRank: 3, desc: "自身每融脉 1 处不同脏腑器官，杀招威力 +12% 且附带随机减益！" }
  ];

  // ==================== V3 四阶机制困难副本 & 零耗演武腐木桩 ====================
  const TRIAL_DUNGEONS = [
    {
      id: "trial_mire", tier: 1, reqRank: 1, region: "rot_mire", name: "一阶死窟 · 腐根双生试炼",
      inscription: "【碑文考题】关底【腐骨双生蛟】每 2 回合回血 18% 并叠厚壳！纯平砍必被耗干真元——试试毒腐配血霉反转回血，或雷丝破招！",
      waves: [
        { name: "瘴窟巡卫·双腐蟾", rank: 1, path: "rot", artKey: "wild_rot_toad", hp: 92, atk: 14, maxEssence: 48, turnRegen: 10, style: "双毒合吐" },
        { name: "腐骨双生蛟（试炼首领）", rank: 2, path: "rot", artKey: "boss_mire_hydra", hp: 310, atk: 21, maxEssence: 76, turnRegen: 14, mech: "mire_regen_shell", mechName: "双生回血壳", mechHint: "每 2 回合强行回血 18% 并叠壳！用【溃血烂疮】反转回血或【腐雷菌爆】封锁！" }
      ],
      carryOver: false, turnLimit: 12,
      rewardStones: 115, rewardRelic: "relic_bronze", rewardHerb: "bone_bark_cap", rewardKeystone: "ks_mana_rot"
    },
    {
      id: "trial_bone", tier: 2, reqRank: 2, region: "bone_pine", name: "二阶死窟 · 枯骨十回合炉",
      inscription: "【碑文考题】限定 10 回合内破局！敌方高频开启 45%【百骨反刺】，无脑莽砍必反死自己——需靠【震骨崩阵】掀翻反刺或间伤/骨爆破防！",
      waves: [
        { name: "炉中骨卫", rank: 2, path: "bone", artKey: "wild_bone_wolf", hp: 175, atk: 22, maxEssence: 72, turnRegen: 14, mech: "bone_thorn_stance", mechName: "小反刺阵", mechHint: "反刺期间切勿硬砍！" },
        { name: "白骨炼炉主（试炼首领）", rank: 3, path: "bone", artKey: "boss_bone_treant", hp: 410, atk: 30, maxEssence: 108, turnRegen: 18, mech: "bone_thorn_stance", mechName: "百骨反刺炉", mechHint: "10 回合死限 + 高频反刺！用【雷滞+骨癣(震骨崩阵)】掀翻反刺姿态！" }
      ],
      carryOver: false, turnLimit: 10,
      rewardStones: 230, rewardRelic: "relic_iron", rewardHerb: "volt_twig_cap", rewardKeystone: "ks_pain_core"
    },
    {
      id: "trial_blood", tier: 3, reqRank: 3, region: "blood_salt", name: "三阶血渊 · 血锈三连死战",
      inscription: "【碑文考题】三场连续血战，【战间绝不回血、不回真元、不消菌蚀】！检验你自研体系的真实续航引擎！",
      waves: [
        { name: "血渊先锋·残煞", rank: 3, path: "blood", artKey: "wild_salt_ghoul", isCultivator: true, hp: 270, atk: 36, maxEssence: 100, turnRegen: 18, style: "嗜血突袭" },
        { name: "血渊护法·赤骨", rank: 3, path: "bone", artKey: "wild_rogue_cultivator", isCultivator: true, hp: 320, atk: 39, maxEssence: 112, turnRegen: 20, style: "血骨合围" },
        { name: "血坛魔首（试炼首领）", rank: 3, path: "blood", artKey: "boss_blood_fiend", isCultivator: true, hp: 520, atk: 46, maxEssence: 136, turnRegen: 22, mech: "blood_frenzy_cleave", mechName: "连战狂怒斩", mechHint: "战间不回血回元！控好菌蚀并打断其吸血大招！" }
      ],
      carryOver: true, turnLimit: 16,
      rewardStones: 420, rewardRelic: "relic_silver", rewardHerb: "plague_lotus_cap", rewardKeystone: "ks_iron_lock"
    },
    {
      id: "trial_volt", tier: 4, reqRank: 4, region: "thunder_ridge", name: "四阶绝境 · 雷焦药宗禁塔",
      inscription: "【碑文考题】面对双真元动态换相强敌！纯单系构筑必被免疫护壳锁死，唯有跨道协同闭环 + 规则改写核方能破塔！",
      waves: [
        { name: "药宗执法双使", rank: 4, path: "thunder", artKey: "npc_qinglan_warden", isCultivator: true, hp: 560, atk: 60, maxEssence: 155, turnRegen: 26, style: "净火雷网" },
        { name: "雷焦双相塔灵（试炼首领）", rank: 4, path: "thunder", artKey: "boss_volt_matriarch", hp: 1120, atk: 72, maxEssence: 190, turnRegen: 30, mech: "dual_polarity", mechName: "双相禁塔壳", mechHint: "动态切换雷幻/毒血绝缘！顺克制或用【震骨崩阵】硬破极性！" }
      ],
      carryOver: false, turnLimit: 14,
      rewardStones: 780, rewardRelic: "relic_gold", rewardHerb: "thunder_crown_cap", rewardKeystone: "ks_mad_eye"
    }
  ];

  const TRAINING_DUMMIES = [
    { id: "dummy_heal",   name: "演武木桩 · 腐沼回血壳", rank: 1, path: "rot",   artKey: "wild_training_dummy", hp: 260, atk: 8,  maxEssence: 80, turnRegen: 12, mech: "mire_regen_shell", isDummy: true, mechHint: "零消耗演武桩：测试你的【溃血烂疮】反转回血、抽真元与跨道连携引擎！" },
    { id: "dummy_thorns", name: "演武木桩 · 百骨反刺阵", rank: 2, path: "bone",  artKey: "wild_training_dummy", hp: 360, atk: 12, maxEssence: 90, turnRegen: 14, mech: "bone_thorn_stance", isDummy: true, mechHint: "零消耗演武桩：测试你的【震骨崩阵】掀翻反刺或护甲/间接伤流派！" },
    { id: "dummy_shield", name: "演武木桩 · 双相绝缘靶", rank: 3, path: "thunder",artKey: "wild_training_dummy", hp: 520, atk: 15, maxEssence: 120,turnRegen: 18, mech: "dual_polarity",    isDummy: true, mechHint: "零消耗演武桩：测试你的多流派闭环、杀招引信与规则改写核心菌！" }
  ];

  // ==================== V3 大世界四大险地地貌屏障（需飞行 / 防毒 / 防火 / 潜水功能病菌闯入！） ====================
  const HAZARD_ZONES = [
    { id: "hz_poison", type: "poison", reqFunc: "antiPoison", reqLabel: "滤瘴白苔菌（防毒）", region: "rot_mire", x: 1180, y: 1820, radius: 135, name: "☠ 绝毒浓瘴渊", treasureName: "绝毒千年老菇点", herbId: "rot_spore_cap", relicId: "relic_bronze", stones: 55, color: "#4ed676", desc: "剧毒黑瘴终年不散！无【防毒菌】闯入将持续蚀血涨蚀；藏有新鲜高品奇菇与青铜舍利线索！" },
    { id: "hz_cliff",  type: "cliff",  reqFunc: "canFly",     reqLabel: "骨翼滑翔菌（飞行）", region: "bone_pine", x: 960, y: 310, radius: 145, name: "⛰ 枯骨绝壁崖", treasureName: "悬崖千年骨芝", herbId: "bone_bark_cap", relicId: "relic_iron", stones: 105, color: "#d8ceb6", desc: "千仞峭壁挡路！唯装【飞行菌】方可腾空翻越，采摘悬崖绝顶极品老菇与赤铁舍利！" },
    { id: "hz_dive",   type: "dive",   reqFunc: "canDive",    reqLabel: "鱼鳃闭气菌（潜水）", region: "rot_mire", x: 380, y: 2040, radius: 130, name: "🌊 腐沼沉渊暗河", treasureName: "沉船商队遗骸", herbId: "mist_bell_cap", relicId: "relic_bronze", stones: 88, color: "#5fa8dc", desc: "幽暗死水下沉着三百年前的运菇商船！唯装【鱼鳃闭气菌】方可下潜打捞元石与迷铃奇菇！" },
    { id: "hz_fire",   type: "fire",   reqFunc: "antiFire",   reqLabel: "寒髓避火菌（防火）", region: "blood_salt", x: 2940, y: 2060, radius: 145, name: "🔥 盐漠地火焦缝", treasureName: "地火百瘴母莲", herbId: "plague_lotus_cap", relicId: "relic_silver", stones: 185, color: "#e6674a", desc: "炽烈地火翻涌灼骨！唯装【寒髓避火菌】护体方可深入采摘百瘴母莲与白银舍利！" }
  ];

  // ==================== V3.5 五卷小说主线：《本草异志 · 病祖五篇》与十五幕算计剧情 ====================
  const STORY_VOLUMES = [
    {
      id: "vol1", volNum: 1, title: "卷一 · 腐沼求生", rankRange: "一转青铜 → 二转赤铁", region: "rot_mire",
      parableTitle: "《本草异志 · 病祖第一篇〈求菇〉》",
      parableText: "病祖初生体弱，见天地长满稀世奇菇却食之无味，反被菇下钻出的毒菌咬破指尖。毒菌笑曰：『菇只引路，痛才强身；不敢纳病者，终为腐土。』"
    },
    {
      id: "vol2", volNum: 2, title: "卷二 · 鬼市搏命", rankRange: "二转赤铁 → 三转白银", region: "bone_pine",
      parableTitle: "《本草异志 · 病祖第二篇〈伪肤〉》",
      parableText: "病祖满身生斑，为群兽所逐。他寻来【伪肤病菌】蒙面入城，城中人见他光鲜皆奉为上宾。病祖叹道：『世人所恶非病也，乃见病之丑耳。』"
    },
    {
      id: "vol3", volNum: 3, title: "卷三 · 血漠洗窍", rankRange: "三转白银 → 四转黄金", region: "blood_salt",
      parableTitle: "《本草异志 · 病祖第三篇〈碎窍〉》",
      parableText: "病祖怨己窍小难容大菌，遇【贪血菌】曰：『若要窍大，先自碎之。』病祖以刀剖腹洗窍，痛极反笑：『天生资质既为牢笼，何不亲手砸烂？』"
    },
    {
      id: "vol4", volNum: 4, title: "卷四 · 雷岭斩丝", rankRange: "四转黄金 → 五转紫晶", region: "thunder_ridge",
      parableTitle: "《本草异志 · 病祖第四篇〈丝线〉》",
      parableText: "病祖登高绝顶，忽见自己每一步脚印下都连着细如蛛丝的菌脉。地底传来宏音：『吾引尔行，尔替吾杀。』病祖挥雷斩丝：『借尔之路，斩尔之命！』"
    },
    {
      id: "vol5", volNum: 5, title: "卷五 · 渊心独行", rankRange: "五转紫晶 → 六转仙窍", region: "mother_abyss",
      parableTitle: "《本草异志 · 病祖第五篇〈跳尸〉》",
      parableText: "病祖行至腐海尽头，见净火欲焚世、母巢欲吞天。他既不入火，亦不入巢，化百病为舟，独行苍穹之外。"
    }
  ];

  const STORY_CHAPTERS = [
    // ---------- 卷一 · 腐沼求生 ----------
    {
      id: "ch01_rebirth", volId: "vol1", chNum: 1, title: "序章 · 春秋逆流与丙等旧魂",
      speaker: "古月寒 / 纪清霜", speakerTitle: "青菌山寨开窍大典", artKey: "npc_ji_qingshuang", isVolOpener: true,
      unlock: { type: "always" }, unlockDesc: "初入五域即可启卷",
      scene: "紫晶菌海在太古母菌渊轰然炸裂的剧痛尚未散尽，你再度睁眼，竟回到了四百年前的青菌山寨开窍大典。仍是丙等 58% 孢海、囊中羞涩。嫡系少主【古月寒】摇扇笑道：『丙等寒门也配领足额稳菌散？』而高台玉阶之上，测出甲等 94% 的青岚药宗圣女【纪清霜】冷眼俯瞰全场，唯独在你毫无波澜的眸底停留了一瞬——仿佛看穿了这副少年皮囊下藏着四百年的老人死气。",
      choices: [
        {
          key: "a", label: "低眉忍辱，冷眼记下后山枯木奇菇方位与纪清霜的注视",
          tag: "稳健隐忍", stonesDelta: 18, repDelta: 4, setFlags: { low_profile: true },
          log: "【卷一·序章】你面不改色吞下屈辱，心里已算好今夜去后山采菇引菌的时辰。高台上的纪清霜眸色微动。"
        },
        {
          key: "b", label: "当众微笑点破古月寒私囤稳菌散的暗账，逼他补齐月例",
          tag: "锋芒算计", stonesDelta: 24, itemGive: { calm_powder: 1 }, infamyDelta: 6, setFlags: { humiliate_guyue: true },
          log: "【卷一·序章】你轻描淡写报出药堂批号，古月寒脸色铁青只得补发稳菌散与元石；纪清霜却将你记进了心底。"
        }
      ],
      prophetChoice: {
        label: "✦【识破天意】慢着——你骤然察觉识海深处有缕幽暗菌丝正催你急奔后山！当场掐断此丝反制布局！",
        stonesDelta: 28, daoPath: "illusion", daoDelta: 24, heavenCut: 1, setFlags: { cut_silk_v1: true },
        log: "【斩天破丝 · 1】你冷笑震碎识海深处那缕催促你『巧遇奇菇』的幽丝——这一世，绝不再做太古母菌的猎犬！"
      }
    },
    {
      id: "ch02_mantis", volId: "vol1", chNum: 2, title: "第二幕 · 腐沼争菇，螳螂捕蝉",
      speaker: "青菌外门 / 烂指", speakerTitle: "腐沼湿林 · 深夜泥沼", artKey: "npc_guyue_han",
      unlock: { type: "prev_and_flag", prev: "ch01_rebirth", flag: "drawnOnce" }, unlockDesc: "完成序章并在【稀菇抽菌台】抽得至少 1 株病菌",
      scene: "子时瘴气弥漫。前世记忆丝毫不差——腐木树洞旁，青菌山寨外门弟子正与魔道散修『烂指』为争一株新鲜【腐沼毒伞奇菇】拼得两败俱伤。双方真元将竭，正是最肥美的黄雀局。",
      choices: [
        {
          key: "a", label: "撒腐饵拖垮双方后暴起通吃，留半口气伪造魔修残杀现场",
          tag: "魔道借刀", stonesDelta: 28, herbGive: "rot_spore_cap", infamyDelta: 10, daoPath: "rot", daoDelta: 20, setFlags: { mire_framed: true },
          log: "【卷一·二幕】你收走新鲜奇菇与财帛，还顺手将锅甩得干干净净，山寨丝毫未疑到你头上。"
        },
        {
          key: "b", label: "冷眼补刀魔修、顺势「救下」外门弟子换取药堂暗账",
          tag: "正道借势", stonesDelta: 22, itemGive: { calm_powder: 1, rot_ash: 2 }, repDelta: 10, setFlags: { mire_ledger: true },
          log: "【卷一·二幕】外门弟子感恩戴德交出药堂出入簿——你从中看出了古月寒勾结毒蛟的蛛丝马迹。"
        }
      ]
    },
    {
      id: "ch03_blood_hydra", volId: "vol1", chNum: 3, title: "第三幕 · 血夜借蛟，破壁赤铁",
      speaker: "古月寒", speakerTitle: "腐沼毒蛟潭 · 卷一高潮", artKey: "boss_mire_hydra",
      unlock: { type: "prev_and_boss_or_rank", prev: "ch02_mantis", bossId: "mire_hydra", rank: 2 }, unlockDesc: "完成上幕，且击败【腐沼毒蛟】或晋升二转",
      scene: "大比血夜，真相大白！原来古月寒深知自己乙等难入三转，竟暗中拿寒门弟子喂养【腐沼毒蛟】换取奇材。你提前三天在护阵节点埋下奇菇引动百菌蚀阵——此刻毒蛟狂怒冲垮阵眼，古月寒底牌尽出、重伤跌在毒雾中，惊骇盯着步步走来的你：『你早就算好了？！』",
      choices: [
        {
          key: "a", label: "借浓雾断其退路，斩草除根夺其私藏（绝无后患）",
          tag: "魔道铁腕", stonesDelta: 48, itemGive: { mire_mud: 2 }, infamyDelta: 14, setFlags: { guyue_fate: "dead" },
          log: "【卷一终幕 · 后账已定】古月寒葬身毒雾，你拿走他的二转毒沼泥与元石，不留一丝话柄。"
        },
        {
          key: "b", label: "当众「舍身挡蛟」赚足正道声名，暗中种毒逼他做你内线",
          tag: "养虎为桩", stonesDelta: 32, itemGive: { calm_powder: 2 }, repDelta: 12, setFlags: { guyue_fate: "mole" },
          log: "【卷一终幕 · 后账已定】古月寒屈辱咽下腐毒奴印，沦为你在正道坊市的暗桩——这步闲棋将在卷三与卷五见血！"
        },
        {
          key: "c", label: "亲自出手清算古月寒残部，当场搜菌剥窍！（宿敌实战）",
          tag: "血战剥窍", stonesDelta: 36, infamyDelta: 12, setFlags: { guyue_fate: "dead" },
          battleEnemy: { name: "青菌少主·古月寒", rank: 2, path: "bone", isCultivator: true, hp: 215, atk: 24, maxEssence: 82, turnRegen: 15, stones: 75, dropItem: "mire_mud", dropHerb: "bone_bark_cap", wildGu: "iron_bone_cap", style: "折扇骨刺" },
          log: "【卷一终幕】你在漫天毒火中亲手镇压古月寒，踏着青菌山寨的废墟迈向枯骨松窟！"
        }
      ]
    },

    // ---------- 卷二 · 鬼市搏命 ----------
    {
      id: "ch04_ghost_market", volId: "vol2", chNum: 4, title: "第四幕 · 枯骨鬼市与盲眼阿丑",
      speaker: "盲眼菌奴·阿丑", speakerTitle: "枯骨鬼市废炉旁", artKey: "npc_achou", isVolOpener: true,
      unlock: { type: "prev_and_rank", prev: "ch03_blood_hydra", rank: 2 }, unlockDesc: "完成卷一并晋升【二转·赤铁菌海】",
      scene: "初入枯骨松窟，高转病菌耗粮陡增，稍有差池便会被菌啃死。你在鬼市废炉边撞见被白骨婆斥责毒打的盲眼药奴【阿丑】——别人只当他是废人，唯有拥有四百年记忆的你清楚：此人竟是五十年后唯一活着走出太古母菌渊的怪胎！",
      choices: [
        {
          key: "a", label: "花 15 元石替他解围并赠以清心草，悄然埋下长线棋子",
          tag: "长线投资", stonesDelta: -15, repDelta: 10, itemGive: { ghost_spore: 2, calm_powder: 1 }, setFlags: { achou_fate: "ally" },
          log: "【卷二·四幕 · 后账已定】阿丑浑身一颤，悄悄将废炉畸变火候刻进你手心——这笔善缘将在卷五母菌渊结出惊天硕果！"
        },
        {
          key: "b", label: "冷酷威逼他交出废炉畸变秘辛，绝不浪费一粒元石",
          tag: "冷血榨取", stonesDelta: 22, infamyDelta: 10, daoPath: "illusion", daoDelta: 26, setFlags: { achou_fate: "exploited" },
          log: "【卷二·四幕 · 后账已定】你榨出幻孢秘径，阿丑缩进炭灰阴影中，对你彻底闭紧了心门。"
        }
      ]
    },
    {
      id: "ch05_ji_alliance", volId: "vol2", chNum: 5, title: "第五幕 · 鬼市暗盟，冰火试探",
      speaker: "纪清霜", speakerTitle: "枯骨鬼市暗巷 · 一号宿敌", artKey: "npc_ji_qingshuang",
      unlock: { type: "prev_and_rank", prev: "ch04_ghost_market", rank: 2 }, unlockDesc: "完成上幕并身处二转及以上",
      scene: "炭烟弥漫的暗巷尽头，一道素白披风截断去路——青岚药宗净火圣女【纪清霜】竟微服潜入鬼市追查私售血方的叛徒！她指尖悬着一朵幽蓝霜火莲，冷眸审视你：『开窍大典的丙等寒门，半载便修到二转？联手查出鬼市背后那条药宗内鬼线，我饶你今日不问魔相；否则——』",
      choices: [
        {
          key: "a", label: "各藏三成杀招，与纪清霜暂时结盟查炉、暗记她净火罩门",
          tag: "棋手暂盟", stonesDelta: 45, itemGive: { rock_marrow: 2 }, daoPath: "bone", daoDelta: 24, setFlags: { ji_bond: "respect" },
          log: "【卷二·五幕】你与纪清霜全程彼此试探、互不相欠地端掉了暗仓；临别时她冷声道：『下次再见，未必是盟友。』"
        },
        {
          key: "b", label: "『与其合作，不如先称量圣女大净霜火的斤两！』（宿敌过招）",
          tag: "霜火试锋", daoPath: "thunder", daoDelta: 30, infamyDelta: 8, setFlags: { ji_bond: "rival" },
          battleEnemy: { name: "微服圣女·纪清霜", rank: 2, path: "thunder", isCultivator: true, hp: 265, atk: 27, maxEssence: 96, turnRegen: 17, stones: 98, dropItem: "calm_powder", dropHerb: "volt_twig_cap", wildGu: "shock_umbrella", style: "大净霜火" },
          log: "【卷二·五幕】你在鬼市暗巷与甲等圣女正面交锋，彻底摸清了药宗净火的运转节律！"
        }
      ],
      prophetChoice: {
        label: "✦【识破天意】冷笑点破「你查的叛徒正是药宗天祖暗棋」，并顺势震断第二缕天意诱导丝！",
        stonesDelta: 55, itemGive: { calm_powder: 2 }, heavenCut: 1, setFlags: { ji_bond: "shaken", cut_silk_v2: true },
        log: "【斩天破丝 · 2】纪清霜瞳孔骤缩、首次对师门生出裂痕；而你识海中第二缕母菌诱导丝亦应声崩断！"
      }
    },
    {
      id: "ch06_bone_mausoleum", volId: "vol2", chNum: 6, title: "第六幕 · 反刺破局，易容出关",
      speaker: "白骨婆", speakerTitle: "枯骨松王陵 · 卷二高潮", artKey: "npc_bone_granny",
      unlock: { type: "prev_and_boss_or_rank", prev: "ch05_ji_alliance", bossId: "bone_treant", rank: 3 }, unlockDesc: "完成上幕，且击败【枯骨松王】或晋升三转",
      scene: "松王陵铁门轰然闭合！独眼老怪【白骨婆】暗中勾连枯骨松王布下『百骨反刺阵』杀猪盘，贪心闯陵的数十魔修盲目狂砍反被 45% 反刺活活震死！唯独你早已看穿局势，借破阵之机把一株沾满怨血的稀菇抛向白骨婆藏身处——狂暴松王调转矛头扑杀幕后主使，老妪断腕倒地！",
      choices: [
        {
          key: "a", label: "逼重伤白骨婆献出【白骨菌王】残方与骨粉，留她苟活搅乱鬼市",
          tag: "榨取残方", stonesDelta: 68, recipeGive: "rec_bone_king_cap", itemGive: { rock_marrow: 2 }, setFlags: { granny_fate: "tribute" },
          log: "【卷二终幕】白骨婆咬牙奉上残方低头让路，你催动伪肤菇易容成战死正道弟子，大摇大摆踏入血锈盐漠！"
        },
        {
          key: "b", label: "斩杀老怪独吞她三十年私藏炼炉与太古骨髓，扬长出关",
          tag: "黑吃黑绝杀", stonesDelta: 96, itemGive: { ancient_marrow: 1 }, infamyDelta: 16, setFlags: { granny_fate: "dead" },
          log: "【卷二终幕】鬼市再无白骨婆。你提着染血骨匣，携三转白银底蕴迈入血锈盐漠！"
        }
      ]
    },

    // ---------- 卷三 · 血漠洗窍 ----------
    {
      id: "ch07_salt_auction", volId: "vol3", chNum: 7, title: "第七幕 · 万菌拍卖会与血屠虚情",
      speaker: "血屠子", speakerTitle: "血锈万菌城", artKey: "npc_blood_butcher", isVolOpener: true,
      unlock: { type: "prev_and_rank", prev: "ch06_bone_mausoleum", rank: 3 }, unlockDesc: "完成卷二并晋升【三转·白银菌海】",
      scene: "十年一度的血锈万菌拍卖会暗流涌动。天生丁等却杀成三转魔头的【血屠子】满面豪爽拍你肩膀，热情邀你结拜共夺【血颅洗窍菌】残方——实则早已串通血锈霸主厉煞，准备拿你当活体血鼎献祭！",
      flagNotes: [
        { flag: "guyue_fate", eq: "mole", text: "【暗桩密报】你在卷一留作内线的古月寒冒死传出密信，提前标明了血煞堂在城南盐井藏匿奇菇的精确时辰！" }
      ],
      choices: [
        {
          key: "a", label: "笑纳血屠子结拜厚礼，暗中把血煞堂走私密报塞给药宗探子",
          tag: "借刀搅局", stonesDelta: 82, itemGive: { blood_plasma: 2 }, setFlags: { blood_snitched: true },
          log: "【卷三·七幕】拍卖压轴夜正魔轰然混战，血屠子至死不知是谁卖了他，你坐收渔利！"
        },
        {
          key: "b", label: "趁乱直扑城南盐井，截胡内讧血修的【百瘴母莲奇菇】！",
          tag: "趁火夺菇", herbGive: "plague_lotus_cap", infamyDelta: 12, daoPath: "blood", daoDelta: 32, setFlags: { blood_ambushed: true },
          log: "【卷三·七幕】你在盐雾血战中抢走稀世百瘴母莲奇菇，血道道痕暴涨！"
        }
      ]
    },
    {
      id: "ch08_blood_skull", volId: "vol3", chNum: 8, title: "第八幕 · 赤煞血坛，碎窍改命",
      speaker: "血锈魔修·厉煞", speakerTitle: "赤煞血坛崩塌之夜", artKey: "boss_blood_fiend",
      unlock: { type: "prev_and_boss_or_rank", prev: "ch07_salt_auction", bossId: "blood_fiend", rank: 4 }, unlockDesc: "完成上幕，且击败【血锈魔修·厉煞】或晋升四转",
      scene: "血屠子与三转巅峰霸主厉煞俱已伏诛，但药宗四转追兵就在十里之外！你立于血雨漫天的赤煞血坛，看着掌中猩红血颅禁方——若不借血洗窍，天生资质便永远是悬顶死笼！而在崩裂的血坛石缝深处，你竟意外摸出一块盖着【青岚药宗朱红大印】的绝密玉简！",
      choices: [
        {
          key: "a", label: "以刀裂窍强催血髓冲壁！自损两成气血，换取巨额窍壁冲刺与血颅禁方",
          tag: "疯魔碎窍", hpPctDelta: -0.20, wallGain: 28, daoPath: "blood", daoDelta: 42, recipeGive: "rec_blood_skull_cap", setFlags: { has_blood_edict: true },
          log: "【卷三·八幕】剧痛中旧窍寸寸崩裂又在血光中重铸！你紧握染血玉简，终于看清了青岚药宗最肮脏的秘密！"
        },
        {
          key: "b", label: "耗 1 份稳菌散护脉收拢血坛遗宝与密令玉简，稳健脱身",
          tag: "冷静收割", itemCost: { calm_powder: 1 }, stonesDelta: 115, wallGain: 18, recipeGive: "rec_blood_skull_cap", setFlags: { has_blood_edict: true },
          log: "【卷三·八幕】你稳住菌脉带走血颅禁方与药宗染血密令，冷笑望向雷焦菌岭方向。"
        }
      ]
    },
    {
      id: "ch09_edict_reveal", volId: "vol3", chNum: 9, title: "第九幕 · 万修为皿，霜心初裂",
      speaker: "纪清霜", speakerTitle: "血漠边缘 · 第一重惊天反转", artKey: "npc_ji_qingshuang",
      unlock: { type: "prev", prev: "ch08_blood_skull" }, unlockDesc: "完成第八幕【赤煞血坛，碎窍改命】",
      scene: "血坛之外，纪清霜踏寒风拦路，霜火莲照亮她冷峻眉眼：『你斩了厉煞，却满身血魔菌气。今日交出洗窍禁方，随我回药宗受审。』\n你没有拔招，只是缓缓举起那枚盖着青岚药宗朱红大印的染血玉简——上面清清楚楚写着：【暗中纵容扶植魔修厉煞三年，待其四转菌相成熟，今秋以除魔令收割剥菌，送呈天祖炼制大净仙丹】！\n所谓正魔对立，原是一场「万修为皿」的养猪局！",
      choices: [
        {
          key: "a", label: "将染血密令直接抛给纪清霜，任这位正道圣女亲手拆穿师门伪善！",
          tag: "攻心裂道 · 关键后账", repDelta: 12, daoPath: "illusion", daoDelta: 36, setFlags: { exposed_edict_to_ji: true, ji_ally_seed: true },
          log: "【卷三终幕 · 关键后账】纪清霜接住玉简，指尖霜火剧烈颤抖。她一言未发转身离去——正道圣女的信仰，今夜彻底裂开血缝！"
        },
        {
          key: "b", label: "扣下密令当把柄狠狠勒索药宗外坊，冷笑逼退纪清霜！",
          tag: "唯利是图 · 关键后账", stonesDelta: 185, itemGive: { five_poison_sap: 2 }, infamyDelta: 16, setFlags: { exposed_edict_to_ji: false, blackmailed_sect: true },
          log: "【卷三终幕 · 关键后账】你拿着把柄敲诈出五毒菌浆与重金；纪清霜只当你是挟私污蔑师门的疯魔，杀意已决！"
        }
      ],
      prophetChoice: {
        label: "✦【识破天意】抛出密令同时点破：「连这块玉简恰巧躺在我脚边，也是地底太古母菌想借你我之手咬死天祖！」",
        stonesDelta: 135, daoPath: "illusion", daoDelta: 45, heavenCut: 1, setFlags: { exposed_edict_to_ji: true, ji_ally_seed: true, ji_knows_heaven: true },
        log: "【斩天破丝 · 3】你一语撕开双重黑幕！纪清霜如遭雷击，从此彻底摆脱天祖与母菌双方的棋局操弄！"
      }
    },

    // ---------- 卷四 · 雷岭斩丝 ----------
    {
      id: "ch10_manhunt", volId: "vol4", chNum: 10, title: "第十幕 · 灭菌诛魔令，执事对峙",
      speaker: "青岚执事", speakerTitle: "焦雷菌峡 · 执法天网", artKey: "npc_qinglan_warden", isVolOpener: true,
      unlock: { type: "prev_and_rank", prev: "ch09_edict_reveal", rank: 4 }, unlockDesc: "完成卷三并晋升【四转·黄金菌海】",
      scene: "四转成名之日，青岚药宗颁布『灭菌诛魔令』封锁雷焦菌岭！监察首座【青岚执事】提着验菌青灯率众合围，慷慨斥你草菅人命。你却冷笑指着她心口隐秘泛红的印记：『你替天祖卖命三十年，可曾照过自己体内那枚【采菌母印】？你也不过是天祖炉里养熟的一味药材！』",
      flagNotes: [
        { flag: "blackmailed_sect", eq: true, text: "【敲诈后账】因你在卷三扣下密令勒索药宗，执法堂今日布下了加倍死阵，绝不留活口！" },
        { flag: "exposed_edict_to_ji", eq: true, text: "【霜心后账】纪清霜并未现身合围阵中——执法堂内部已隐隐传出圣女闭关质询天祖的风声！" }
      ],
      choices: [
        {
          key: "a", label: "当众揭穿「采菌母印」震散正道军心，趁乱洗劫雷岭补给线",
          tag: "诛心破阵", stonesDelta: 165, itemGive: { violet_ash: 3 }, repDelta: 8, setFlags: { warden_shaken: true },
          log: "【卷四·十幕】青岚执事道心剧震、验菌灯险些脱手！你从容夺走紫雷晶灰扬长而去。"
        },
        {
          key: "b", label: "懒得废话——正面杀穿执法天网，以战养菌！（四转强敌战）",
          tag: "以战养菌", stonesDelta: 120, itemGive: { violet_ash: 3 }, infamyDelta: 18, setFlags: { warden_crushed: true },
          battleEnemy: { name: "青岚执法·苏青岚", rank: 4, path: "thunder", isCultivator: true, hp: 1280, atk: 74, maxEssence: 168, turnRegen: 26, stones: 260, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "sky_volt_brain", style: "执法天网" },
          log: "【卷四·十幕】你在焦雷菌峡硬撼药宗执法堂，四转黄金凶名彻底震彻五域！"
        }
      ]
    },
    {
      id: "ch11_ji_crossroads", volId: "vol4", chNum: 11, title: "第十一幕 · 雷焦绝岭，霜火断枷",
      speaker: "纪清霜", speakerTitle: "雷焦母伞崖绝巅", artKey: "npc_ji_qingshuang",
      unlock: { type: "prev_and_boss_or_rank", prev: "ch10_manhunt", bossId: "volt_matriarch", rank: 5 }, unlockDesc: "完成上幕，且击败【雷焦母伞】或晋升五转",
      scene: "紫雷撕裂苍穹，母伞崖巅碎石飞溅。纪清霜独身立于雷云之下，素白道袍染着焦痕。",
      flagNotes: [
        { flag: "exposed_edict_to_ji", eq: true, text: "【圣女断枷】她亲手查验了药宗秘库，已将象征天祖容器的圣女玉佩震成齑粉！她冷冷望向你：『我不再是天祖的净火器皿，也不会向你低头——但太古母菌渊中，我可以替你牵制天祖大净火，换你替我掀翻母菌！』" },
        { flag: "exposed_edict_to_ji", eq: false, text: "【宿敌死局】因你卷三扣令敲诈，纪清霜认定你乃祸乱五域的绝世巨魔，掌中大净霜火轰然暴涨，势要在你跨入五转前将你焚于绝崖！" }
      ],
      choices: [
        {
          key: "a", label: "与断枷后的纪清霜立下「渊心互不掣肘」冷约（需卷三曾交出密令）",
          tag: "双骄冷盟 · 卷五助阵", reqFlag: "exposed_edict_to_ji", stonesDelta: 185, itemGive: { calm_powder: 3 }, daoPath: "thunder", daoDelta: 48, setFlags: { ji_final_stance: "ally" },
          log: "【卷四·十一幕 · 关键后账】你们各自留下底牌却达成最清醒的盟约——卷五决战时，纪清霜将亲自为你削弱药宗天祖大净火！"
        },
        {
          key: "b", label: "宿敌无需多言——于雷焦绝巅正面领教【大净霜火】！（巅峰决斗）",
          tag: "绝巅问剑", herbGive: "thunder_crown_cap", daoPath: "thunder", daoDelta: 55, setFlags: { ji_final_stance: "duel_won" },
          battleEnemy: { name: "净火圣女·纪清霜（巅峰）", rank: 4, path: "thunder", isCultivator: true, hp: 1580, atk: 80, maxEssence: 188, turnRegen: 28, stones: 340, dropItem: "violet_ash", dropHerb: "thunder_crown_cap", wildGu: "sky_volt_brain", style: "大净霜火" },
          log: "【卷四·十一幕】雷焦绝巅一战天崩地裂！纪清霜退入雷云深处，眸中已无轻视，只剩对等棋手的寒芒。"
        }
      ]
    },
    {
      id: "ch12_heaven_silk", volId: "vol4", chNum: 12, title: "第十二幕 · 雷脑残忆，猎犬觉醒",
      speaker: "太古残灵·母菌使", speakerTitle: "雷焦绝巅 · 第二重惊天反转", artKey: "npc_mother_envoy",
      unlock: { type: "prev_and_rank", prev: "ch11_ji_crossroads", rank: 5 }, unlockDesc: "完成上幕并晋升【五转·紫晶菌海】",
      scene: "五转紫晶菌海成型的刹那，雷丝超频神经轰然震碎了你识海深处几缕隐秘幽暗的菌丝！冷汗瞬间湿透脊背——你骇然看穿了整座天地的终极真相：\n五域陆地之下沉睡着【太古母菌天尸】，一切稀世奇菇都是它探出地表的触须！连你前世之所以能炼成【春秋蜕菌】逆流重生，竟也是母菌天意故意放回四百年前去咬死药宗天祖的疯狗猎犬！\n狂风中，你非但没有崩溃，反而仰天大笑：『好一个天意，好一个天祖！今日这五域棋盘，换我来执子！』",
      choices: [
        {
          key: "a", label: "一掌震碎识海残留母菌丝，立誓既杀天祖亦斩母菌！",
          tag: "猎犬反噬", wallGain: 25, daoPath: "thunder", daoDelta: 52, itemGive: { mother_ichor: 1 }, setFlags: { awakened_chessmaster: true },
          log: "【卷四终幕】识海清明如镜！你握紧太古母菌液，正式踏入五域中央禁地【太古母菌渊】！"
        },
        {
          key: "b", label: "将计就计伪装仍受天意驱使，暗中布局诱令天祖与母菌互噬",
          tag: "借天杀天", stonesDelta: 250, itemGive: { calm_powder: 3, mother_ichor: 1 }, setFlags: { feigned_hound: true },
          log: "【卷四终幕】你压下眸中杀机，准备在太古母菌渊中演一出最狠毒的双杀戏码！"
        }
      ],
      prophetChoice: {
        label: "✦【识破天意】以两世记忆彻底反噬地底母菌意志，顺丝反刻【斩天道印】！（解锁隐藏真结局关键！）",
        wallGain: 32, daoPath: "illusion", daoDelta: 65, itemGive: { mother_ichor: 1 }, heavenCut: 1, setFlags: { awakened_chessmaster: true, cut_silk_v4: true },
        log: "【斩天破丝 · 终】地底传来太古母菌惊怒的震颤！天意丝线尽断，隐藏真结局【执棋斩天】之门已为你敞开！"
      }
    },

    // ---------- 卷五 · 渊心独行 ----------
    {
      id: "ch13_achou_truth", volId: "vol5", chNum: 13, title: "第十三幕 · 踏入母菌渊与三千年药童",
      speaker: "盲眼菌奴·阿丑", speakerTitle: "太古母菌渊口 · 初代守渊人", artKey: "npc_achou", isVolOpener: true,
      unlock: { type: "prev_and_rank", prev: "ch12_heaven_silk", rank: 5 }, unlockDesc: "完成卷四并步入五转紫晶菌海",
      scene: "万丈菌渊雾气滔天，当年枯骨鬼市那名蜷缩废炉旁的盲眼药奴【阿丑】竟早已负手立于渊口——淡紫菌丝在他周身化作星海。他微笑开口：『三千年前初代药祖与母菌签下肮脏契约时，我是唯一没死的守渊药童。我装瞎装傻三千年，只等一个敢同时掀翻天祖与母菌的疯子。』",
      flagNotes: [
        { flag: "achou_fate", eq: "ally", text: "【鬼市善缘回收】阿丑记得你当年一包稳菌散与 15 元石的体面，毫无保留奉上双份太古母菌液与六转至高仙方【万菌母巢】！" },
        { flag: "achou_fate", eq: "exploited", text: "【鬼市恶果回收】阿丑神色冷淡：『你虽冷血，却确实够疯。想要六转仙方？拿 120 元石买，或者自己去抢。』" }
      ],
      choices: [
        {
          key: "a", label: "承阿丑守渊之托，接过六转至高仙方【万菌母巢】（鬼市善缘获双倍母菌液！）",
          tag: "善缘硕果", reqFlag: "achou_fate", reqFlagVal: "ally", recipeGive: "rec_mother_hive_cap", itemGive: { mother_ichor: 2, calm_powder: 3 },
          log: "【卷五·十三幕】阿丑将三千年积攒的母菌液与【万菌母巢】仙方尽数交付，含笑化作荧光消散渊口！"
        },
        {
          key: "b", label: "以 120 元石等价买断【万菌母巢】仙方与太古母菌液，两不相欠",
          tag: "筹码交易", stonesDelta: -120, recipeGive: "rec_mother_hive_cap", itemGive: { mother_ichor: 1 },
          log: "【卷五·十三幕】一买一卖，干脆利落。六转至高仙方【万菌母巢】落入掌中！"
        },
        {
          key: "c", label: "冷笑以力强夺守渊残卷，不付分毫代价（恶名大涨）",
          tag: "魔道强夺", infamyDelta: 18, recipeGive: "rec_mother_hive_cap", itemGive: { mother_ichor: 1 },
          log: "【卷五·十三幕】阿丑叹息退入渊雾，你强夺仙方直指渊心王座！"
        }
      ]
    },
    {
      id: "ch14_patriarch_fire", volId: "vol5", chNum: 14, title: "第十四幕 · 三方死斗，借火焚巢",
      speaker: "药宗天祖化身 / 纪清霜", speakerTitle: "渊心祭坛 · 三方混战", artKey: "npc_ji_qingshuang",
      unlock: { type: "prev", prev: "ch13_achou_truth" }, unlockDesc: "完成第十三幕【踏入母菌渊与三千年药童】",
      scene: "轰隆！！【大净焚世阵】撕裂渊顶苍穹，药宗天祖净火化身携三千年积累的万修道痕降临，欲将你与地底苏醒的太古母菌一并焚作飞灰！正魔五域因果尽数卷入此战！",
      flagNotes: [
        { flag: "ji_final_stance", eq: "ally", text: "【宿敌助阵！】一道霜蓝火柱冲天斩断天祖半数阵纹！纪清霜踏雷而至，冷声传音：『我已斩碎天祖三成护阵——剩下的，你自己杀穿！』【药宗天祖气血大幅削弱！】" },
        { flag: "warden_shaken", eq: true, text: "【军心已溃】因你在雷岭揭穿「采菌母印」，大批药宗执法弟子临阵倒戈，天祖后援断绝！" }
      ],
      choices: [
        {
          key: "a", label: "诱使天祖大净火轰碎母菌外障，反手亲斩【药宗天祖净火化身】！（史诗决战）",
          tag: "斩天祖 · 夺春秋仙方", recipeGive: "rec_spring_autumn_cap", herbGive: "primordial_mother_cap", setFlags: { patriarch_slain: true },
          battleEnemy: { name: "药宗天祖·大净火化身", rank: 5, path: "thunder", isCultivator: true, hp: 3400, allyReducedHp: 2350, atk: 112, maxEssence: 235, turnRegen: 35, stones: 680, dropItem: "mother_ichor", dropHerb: "primordial_mother_cap", wildGu: "hundred_plague_cap", mech: "dual_polarity", mechName: "大净焚世阵", mechHint: "天祖借大净火切换双相护阵！若卷四曾与纪清霜缔盟，其护阵已被预先斩削三成！" },
          log: "【卷五·十四幕】你借大净火烧穿母菌外障，亲手斩灭药宗天祖化身，夺得【春秋蜕菌】仙方与太古母芝！"
        },
        {
          key: "b", label: "坐山观虎斗，趁天祖与母菌互噬抢走【春秋蜕菌】仙方直扑母菌王座！",
          tag: "黄雀坐收", recipeGive: "rec_spring_autumn_cap", itemGive: { mother_ichor: 1 }, infamyDelta: 15, setFlags: { bypassed_patriarch: true },
          log: "【卷五·十四幕】你在净火与腐潮的夹缝中精准掠走六转【春秋蜕菌】仙方，前方唯余太古母菌王座！"
        }
      ]
    },
    {
      id: "ch15_jump_corpse", volId: "vol5", chNum: 15, title: "终幕 · 渊心跳尸，执棋定鼎",
      speaker: "太古母菌尊", speakerTitle: "太古母菌王座 · 全书收束", artKey: "boss_ancient_mother",
      unlock: { type: "prev_and_boss", prev: "ch14_patriarch_fire", bossId: "ancient_mother" }, unlockDesc: "完成第十四幕并在大世界斩杀【太古母菌尊】",
      scene: "太古母菌尊的万丈巨核在你脚下缓缓崩裂，三千年腐潮哀鸣散尽。天地这具庞大腐尸终于停止了呼吸。漫天荧光孢雨中，你回望自己走过的五域血路——从青菌山寨一株最卑微的一转毒伞开始，步步算计、以病铸骨，终于站到了跳出棋盘的终点。",
      flagNotes: [
        { flag: "cut_silk_v4", eq: true, text: "✦【天意尽断】你已彻底斩碎识海天意丝线！此刻刻碑定局，必将证得隐藏第四真结局——【终局·真 · 执棋斩天】！" }
      ],
      choices: [
        {
          key: "a", label: "刻下五域终局碑，见证属于你的最终结局！",
          tag: "刻碑定局", openEnding: true, setFlags: { story_finished: true },
          log: "【全书终幕】五卷血路终成正果，你的名号永刻五域终局碑！"
        }
      ]
    }
  ];

  window.GzrData = {
    MAP_W, MAP_H, PATHS, REGIONS, SHICHEN, TIDES, RANKS, APTITUDES, ORIGINS, RARE_HERBS,
    PATHOGENS, ITEMS, MUSHROOMS, REFINE_RECIPES, SIGNATURE_KILLER_MOVES,
    LANDMARKS, HARVEST_NODES, BOSSES, WILD_ENEMIES, NPCS, ONBOARDING_STEPS,
    EXPEDITION_MODS, EXPEDITION_RELICS, ENDINGS,
    HABITATS, CONTEST_TEMPLATES, PROPHET_CHOICES,
    CROSS_REACTIONS, GU_RARITIES, GU_AFFIXES, ORGANS, KILLER_FUSES,
    TRIAL_DUNGEONS, TRAINING_DUMMIES, HAZARD_ZONES,
    STORY_VOLUMES, STORY_CHAPTERS
  };
})();
