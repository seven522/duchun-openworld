window.GzrData = (() => {
  'use strict';

  const ART = '../sultan_art_pack';

  const FRAMES = {
    0: `${ART}/frames/frame_rank0_mortal_v01.png`,
    1: `${ART}/frames/frame_rank1_bronze_v01.png`,
    2: `${ART}/frames/frame_rank2_iron_v01.png`,
    3: `${ART}/frames/frame_rank3_silver_v01.png`,
    4: `${ART}/frames/frame_rank4_darkgold_v01.png`,
    5: `${ART}/frames/frame_rank5_crimson_gold_v01.png`,
    6: `${ART}/frames/frame_rank6_immortal_v01.png`,
  };

  /* 关键人物与卷一核心视觉资源表（女身白凝冰与阴阳转身 CG 严禁在出身堂或前十三幕曝光） */
  const PORTRAIT_ASSETS = {
    baiMale: `${ART}/portraits/portrait_bai_ningbing_v01.png`,
    baiMaleCutout: `${ART}/portraits_cutout/portrait_bai_ningbing_v01.png`,
    baiFury: `${ART}/portraits_variants/portrait_bai_ningbing_frost_fury_v01.png`,
    baiFuryCutout: `${ART}/portraits_cutout/portrait_bai_ningbing_frost_fury_v01.png`,
    baiFemale: `${ART}/portraits_variants/portrait_bai_ningbing_female_v01.png`,
    baiFemaleCutout: `${ART}/portraits_cutout/portrait_bai_ningbing_female_v01.png`,
    guyueDongtu: `${ART}/portraits/portrait_guyue_dongtu_v01.png`,
    guyueDongtuCutout: `${ART}/portraits_cutout/portrait_guyue_dongtu_v01.png`,
    bgRainyInnerRoom: `${ART}/story_bgs/bg_guyue_rainy_inner_room_v01.png`,
    eventYinYangRotation: `${ART}/events/event_yin_yang_rotation_v01.png`,
  };

  const RANKS = {
    1: { rank: 1, name: '一转 · 青铜海', short: '一转青铜', maxHp: 320, maxEss: 46, regen: 22, turnMaxEss: 46, turnRegen: 22, slots: 3, breakCost: 60, seaColor: '#7a6342' },
    2: { rank: 2, name: '二转 · 赤铁海', short: '二转赤铁', maxHp: 490, maxEss: 62, regen: 30, turnMaxEss: 62, turnRegen: 30, slots: 4, breakCost: 130, seaColor: '#8d483a' },
    3: { rank: 3, name: '三转 · 白银海', short: '三转寒银', maxHp: 710, maxEss: 80, regen: 38, turnMaxEss: 80, turnRegen: 38, slots: 5, breakCost: 260, seaColor: '#85959c' },
    4: { rank: 4, name: '四转 · 黄金海', short: '四转乌金', maxHp: 980, maxEss: 98, regen: 46, turnMaxEss: 98, turnRegen: 46, slots: 5, breakCost: 480, seaColor: '#c89d4c' },
  };

  /* 原著四小阶实时乘区（初阶 0-39 / 中阶 40-69 / 高阶 70-99 / 巅峰 100） */
  function resolveWallStage(wall) {
    const w = Math.max(0, Math.min(100, Number(wall) || 0));
    if (w >= 100) return { code: 'peak', name: '巅峰', hpM: 1.32, essM: 1.22, dmgM: 1.26, nextThreshold: null };
    if (w >= 70) return { code: 'high', name: '高阶', hpM: 1.20, essM: 1.14, dmgM: 1.16, nextThreshold: 100 };
    if (w >= 40) return { code: 'mid', name: '中阶', hpM: 1.10, essM: 1.07, dmgM: 1.08, nextThreshold: 70 };
    return { code: 'early', name: '初阶', hpM: 1.00, essM: 1.00, dmgM: 1.00, nextThreshold: 40 };
  }

  /* 奇蛊灵蕴 0->3 阶（0 / 2 / 5 / 9 点，每阶威能与护盾 +6%，满阶 +18%） */
  function resolveGuMasteryStage(pts) {
    const p = Math.max(0, Number(pts) || 0);
    if (p >= 9) return { stage: 3, tier: 3, label: '灵蕴叁', bonus: 0.18, nextPts: null };
    if (p >= 5) return { stage: 2, tier: 2, label: '灵蕴贰', bonus: 0.12, nextPts: 9 };
    if (p >= 2) return { stage: 1, tier: 1, label: '灵蕴壹', bonus: 0.06, nextPts: 5 };
    return { stage: 0, tier: 0, label: '', bonus: 0, nextPts: 2 };
  }

  const APTITUDES = {
    C: {
      code: 'C', name: '丙等 · 44% 空窍', short: '丙等', baseCap: 72, medGain: 14,
      essMult: 0.88, regenMult: 0.90, dmgBonus: 1.00,
      note: '初期空窍仅四成四，真元储量与回元皆偏紧；单靠温养止步 72%，须借酒虫酿窍破壁或对应舍利冲破上限。',
    },
    B: {
      code: 'B', name: '乙等 · 72% 空窍', short: '乙等', baseCap: 88, medGain: 19,
      essMult: 1.00, regenMult: 1.00, dmgBonus: 1.04,
      note: '资质中上，温养至 88% 后需酒虫或同阶舍利冲破巅峰。',
    },
    A: {
      code: 'A', name: '甲等 · 90% 空窍', short: '甲等', baseCap: 100, medGain: 28,
      essMult: 1.20, regenMult: 1.20, dmgBonus: 1.15,
      note: '逆天改命晋升甲等九成，真元海容积暴涨、回元迅猛、全神通威能 +15%，彻底碾压同阶。',
    },
    X: {
      code: 'X', name: '十绝体 · 100% 空窍', short: '十绝', baseCap: 100, medGain: 28,
      essMult: 1.26, regenMult: 1.26, dmgBonus: 1.18,
      note: '无窍壁天花板且威能 +18%，但空窍承压剧烈、每推进一日气血暗蚀 -18，须步步抢先。',
    },
  };

  const ORIGINS = [
    {
      id: 'reborn_c', playable: true, name: '五百年魔头重生', heroName: '古月方源',
      tag: '唯一开放主线 · 五百年先知 · 炼蛊宗师 · 丙等下资',
      img: `${ART}/portraits/portrait_fangyuan_v01.png`,
      cutoutImg: `${ART}/portraits_cutout/portrait_fangyuan_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_fangyuan_blood_battle_v01.png`,
      apt: 'C', stones: 110, merit: 0, infamy: 12,
      gu: ['cicada_dormant'],
      items: { bamboo_wine: 1, ancient_recipe: 1 },
      talents: [
        { name: '五百年先知', desc: '携前世五百年阅历重归青茅，能洞察常人不见之隐秘线索与暗流先机' },
        { name: '前世炼蛊宗师', desc: '胸藏海量凡蛊秘方与残缺仙蛊古方，借休眠春秋蝉残息压制低转凡蛊，炼蛊成率 +12%' },
        { name: '丙等下资困局', desc: '开窍仅四成四、真元紧促且温养止步七成二，唯有以冷酷算计谋夺逆命之机' },
      ],
      desc: '六转仙蛊春秋蝉逆流光阴，重回十五岁青茅山。今世空窍虽落丙等下资、受尽族人轻贱，然五百年阅历与万千蛊方尽藏胸中——前路杀机四伏，且看魔心如何步步为营、独行逆命。',
      bonus: { foresight: true, refineMaster: 12, dmgMult: 1.0 },
    },
    {
      id: 'clan_a', playable: false, name: '古月甲等天骄', heroName: '古月方正',
      tag: '未开放 · 正道胞弟视角（敬请期待）',
      img: `${ART}/portraits/portrait_fang_zheng_v01.png`,
      cutoutImg: `${ART}/portraits_cutout/portrait_fang_zheng_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_fang_zheng_hardened_v01.png`,
      apt: 'A', stones: 185, merit: 45, infamy: 0,
      gu: ['moonlight', 'jade_skin'],
      items: { clan_tally: 1, calm_incense: 1 },
      desc: '【暂未开放】开窍大典测得甲等八成有余、震撼全族的正道胞弟视角。当前版本专精打磨【古月方源 · 五百年重生】单线主线。',
      bonus: { marketDiscount: 0.85, dmgMult: 1.0 },
    },
    {
      id: 'rogue_b', playable: false, name: '夺舍野修魔种', heroName: '野修魔种',
      tag: '未开放 · 散修黑市视角（敬请期待）',
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_demonic_blood_cultist_v01.png`,
      apt: 'B', stones: 95, merit: 0, infamy: 26,
      gu: ['moonlight', 'white_boar'],
      items: { blood_vial: 1, wild_herb: 1 },
      desc: '【暂未开放】老魔残魂夺舍散修视角，当前版本暂未开放。请先体验原著正统【古月方源 · 五百年重生】卷一主线。',
      bonus: { lootMult: 1.3, dmgMult: 1.08 },
    },
    {
      id: 'extreme_x', playable: false, name: '寒霜孤行 · 险局', heroName: '白凝冰',
      tag: '未开放 · 白家奇才视角（敬请期待）',
      img: PORTRAIT_ASSETS.baiMale,
      cutoutImg: PORTRAIT_ASSETS.baiMaleCutout,
      damagedImg: PORTRAIT_ASSETS.baiFury,
      apt: 'X', stones: 130, merit: 10, infamy: 8,
      gu: ['moonlight', 'jade_skin', 'white_boar'],
      items: { ice_lotus: 1 },
      desc: '【暂未开放】青茅北麓白家寨冰道奇才视角，当前版本暂未开放，敬请期待后续更新。',
      bonus: { dmgMult: 1.18, dailyDrain: 18 },
    },
  ];

  /* ==================== 旧存档废弃奇蛊 ID 自动迁移映射 ==================== */
  const LEGACY_GU_MAP = {
    guts: 'shadow_wound',
    all_out: 'canopy',
    strength_iron: 'bear_strength',
    bone_spear: 'love_parting',
    flesh_bone: 'hairy_zombie',
  };

  /* ==================== 2A 原著合规卷一奇蛊库（V3 回合斗法全量数值） ==================== */
  const GU_DB = {
    cicada_dormant: {
      id: 'cicada_dormant', name: '春秋蝉', rank: 6, dao: 'time', daoLabel: '宙道仙蛊', dormant: true, statusLabel: '休眠中',
      cost: 0, turnCost: 0, cd: 0, dmg: 0, shield: 0, poiseDmg: 0, vfx: 'gold', color: '#d8b464',
      img: `${ART}/gu_specimens/gu_spring_autumn_cicada_v01.png`, pathImg: `${ART}/icons/icon_path_time_v01.png`,
      desc: '六转宙道仙蛊，逆流五百年后元气耗尽，自饮光阴长河水休眠于空窍深处；不可主动出战，合炼凡蛊成率 +12%，濒死（<20%血）极闪窗口微增。',
    },
    moonlight: {
      id: 'moonlight', name: '月光蛊', rank: 1, dao: 'moon', daoLabel: '月道', statusLabel: '一转本命',
      cost: 14, turnCost: 14, cd: 1, dmg: 56, shield: 0, poiseDmg: 1, foodKey: 'zhixin_grass', foodMode: 'half',
      vfx: 'moon', color: '#7bc6cf',
      img: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '古月氏学堂初授一转月道主攻蛊：左键连发苍青月刃，攻速轻快；配酒虫提纯可三连穿刺。食月兰花瓣，配【知心草】可令日耗减半。',
    },
    liquor: {
      id: 'liquor', name: '酒虫', rank: 1, dao: 'food', daoLabel: '食道',
      cost: 4, turnCost: 4, cd: 1, dmg: 0, shield: 18, poiseDmg: 0, essGain: 14, purify: 1.45, selfBuff: true, purifier: true,
      foodKey: 'bamboo_mash', foodMode: 'full',
      vfx: 'gold', color: '#deb457',
      img: `${ART}/gu_specimens/gu_liquor_worm_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '一转食道奇蛊：可在空窍酿窍撬开丙等 72% 壁垒；斗法每 3 击自动触发一次【提纯】，令月刃化作三连穿刺或震拳威力大涨。嗜青竹陈酿糟。',
    },
    white_boar: {
      id: 'white_boar', name: '白豕蛊', rank: 1, dao: 'strength', daoLabel: '力道',
      cost: 16, turnCost: 16, cd: 1, dmg: 64, shield: 0, poiseDmg: 2, shBreak: 2.0, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#d8c298',
      img: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '一转力道刚猛奇蛊：化近身震拳破架势、击退敌手，或每 2 击随主攻追加震拳；身法转为【蛮猪撞阵】，合炼白玉蛊后铭刻【一猪之力】。食野猪精肉。',
    },
    black_boar: {
      id: 'black_boar', name: '黑豕蛊', rank: 1, dao: 'strength', daoLabel: '力道',
      cost: 16, turnCost: 16, cd: 1, dmg: 68, shield: 0, poiseDmg: 2, shBreak: 2.0, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#bfa678',
      img: `${ART}/gu_specimens/gu_black_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '一转力道奇蛊：与白豕齐配触发双猪共鸣，震拳范围与破架势大幅 +30% 并解锁【双猪震岳】杀招，亦是合炼三转【棕熊本力蛊】母蛊。食野猪精肉。',
    },
    jade_skin: {
      id: 'jade_skin', name: '玉皮蛊', rank: 1, dao: 'defense', daoLabel: '玉石防道',
      cost: 12, turnCost: 12, cd: 1, dmg: 0, shield: 64, poiseDmg: 0, selfBuff: true,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#8ad4bc',
      img: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`,
      desc: '一转玉石防御凡蛊：将 [Q]/右键化作【玉皮反震罩】，凝 15% 气血护盾并可于敌方蓄势或反震时近身破招反噬；食【翠玉眼珠】，可与白豕合炼【白玉蛊】。',
    },
    moon_blade: {
      id: 'moon_blade', name: '月芒蛊', rank: 2, dao: 'moon', daoLabel: '月道',
      cost: 16, turnCost: 16, cd: 1, dmg: 82, shield: 0, poiseDmg: 1, foodKey: 'zhixin_grass', foodMode: 'half',
      vfx: 'moon', color: '#8fd7de',
      img: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '月光蛊进阶之二转月道主攻：左键连发高速穿透月芒，清群狼、压首领极稳，亦是合炼三转【血月蛊】之必经母蛊。配【知心草】省半数日耗。',
    },
    four_liquor: {
      id: 'four_liquor', name: '四味酒虫', rank: 2, dao: 'food', daoLabel: '食道',
      cost: 4, turnCost: 4, cd: 1, dmg: 0, shield: 24, poiseDmg: 0, essGain: 18, purify: 1.50, selfBuff: true, purifier: true,
      foodKey: 'bamboo_mash', foodMode: 'full',
      vfx: 'gold', color: '#e6bd64',
      img: `${ART}/gu_specimens/gu_liquor_worm_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '二转食道奇蛊：令主攻威能常驻 +28%，且每 2 击即触发【提纯】三连穿刺或巨幅震拳，兼具空窍破壁之效。嗜青竹陈酿糟。',
    },
    white_jade: {
      id: 'white_jade', name: '白玉蛊', rank: 2, dao: 'defense', daoLabel: '玉石防道',
      cost: 14, turnCost: 14, cd: 1, dmg: 0, shield: 86, poiseDmg: 0, selfBuff: true,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#b4e4d2',
      img: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`,
      desc: '二转厚盾防蛊：将 [Q]/右键化作【白玉反震罩】，凝 21% 气血厚盾并破招反噬；由玉皮与白豕合炼后铭刻【一猪之力】，可进阶合炼三转【天蓬蛊】。食【翠玉眼珠】。',
    },
    stealth_scales: {
      id: 'stealth_scales', name: '隐鳞蛊', rank: 2, dao: 'dark', daoLabel: '暗道隐匿',
      cost: 15, turnCost: 15, cd: 1, dmg: 76, shield: 0, poiseDmg: 1, apply: 'poison',
      vfx: 'soul', color: '#709986',
      img: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`,
      desc: '二转暗道身法奇蛊：将 [Space] 闪避化作【隐鳞潜步】，闪后隐身 0.85 秒并令下一次出招暴击 ×1.65，兼备顶级脱逃身法 +24。',
    },
    shadow_wound: {
      id: 'shadow_wound', name: '影殇蛊', rank: 2, dao: 'dark', daoLabel: '暗道反噬',
      cost: 16, turnCost: 16, cd: 1, dmg: 72, shield: 36, poiseDmg: 1, apply: 'curse',
      vfx: 'soul', color: '#9ac6be',
      img: `${ART}/gu_specimens/gu_shadow_wound_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png`,
      desc: '二转暗道诡阵奇蛊：普攻附加持续蛊毒，[Q]/右键布下【影殇诡阵】毒雾，可远程截断破招并持续蚀敌。',
    },
    love_parting: {
      id: 'love_parting', name: '爱别离', rank: 2, dao: 'poison', daoLabel: '毒道',
      cost: 16, turnCost: 16, cd: 1, dmg: 86, shield: 0, poiseDmg: 1, apply: 'poison',
      vfx: 'soul', color: '#8ab89a',
      img: `${ART}/gu_specimens/gu_love_parting_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`,
      desc: '二转毒道杀蛊：大幅强化攻击叠毒层数，[Q]/右键化作【爱别离诡阵】远程毒雾破招，持续侵蚀高血强敌。',
    },
    blood_moon: {
      id: 'blood_moon', name: '血月蛊', rank: 3, dao: 'blood', daoLabel: '血道兼月',
      cost: 18, turnCost: 18, cd: 1, dmg: 104, shield: 0, poiseDmg: 1, apply: 'bleed',
      foodKey: 'blood_vial', foodMode: 'half',
      vfx: 'blood', color: '#cf483b',
      img: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`,
      desc: '三转魔道主攻杀蛊：左键连发微追踪血月刃并附血蚀流毒，命中回血且解锁【血月蚀骨】杀招。食血玉精血瓶。',
    },
    thunder_wings: {
      id: 'thunder_wings', name: '雷翼蛊', rank: 3, dao: 'thunder', daoLabel: '雷道',
      cost: 18, turnCost: 18, cd: 1, dmg: 98, shield: 22, poiseDmg: 2, ignoreStealth: true,
      vfx: 'thunder', color: '#e5b857',
      img: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '三转雷道极速飞行奇蛊：将 [Space] 闪避化作【雷翼疾闪】，闪避冷却大幅缩至 0.72 秒，游走风筝极稳，并附顶级飞行脱逃 +28。',
    },
    chainsaw: {
      id: 'chainsaw', name: '锯齿金蜈', rank: 3, dao: 'metal', daoLabel: '金道',
      cost: 20, turnCost: 20, cd: 1, dmg: 116, shield: 0, poiseDmg: 2, apply: 'bleed',
      foodKey: 'raw_iron_gu', foodMode: 'full',
      vfx: 'moon', color: '#e0b050',
      img: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '三转金道虫王主攻：左键高频狂旋穿透金锯，连击攒杀招与削架势极快；断齿须以二转【生铁蛊】疗复。',
    },
    bear_strength: {
      id: 'bear_strength', name: '棕熊本力蛊', rank: 3, dao: 'strength', daoLabel: '力道',
      cost: 20, turnCost: 20, cd: 1, dmg: 124, shield: 0, poiseDmg: 2, shBreak: 2.0, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#c49a45',
      img: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '三转力道重击奇蛊：每 3 次出手自动震出大范围熊力冲击波，强力打断并震晕近身强敌。食野猪精肉减日耗。',
    },
    canopy: {
      id: 'canopy', name: '天蓬蛊', rank: 3, dao: 'defense', daoLabel: '水玉力防',
      cost: 16, turnCost: 16, cd: 1, dmg: 66, shield: 88, poiseDmg: 1, shBreak: 1.8,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#d6c69f',
      img: `${ART}/gu_specimens/gu_canopy_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '三转顶级防道硬甲：将 [Q]/右键化作【天蓬反震罩】，凝 28% 气血厚盾硬接高危弹幕并近身破招反噬。食【翠玉眼珠】。',
    },
    hairy_zombie: {
      id: 'hairy_zombie', name: '毛僵蛊', rank: 3, dao: 'zombie', daoLabel: '尸道毒魂',
      cost: 19, turnCost: 19, cd: 1, dmg: 104, shield: 52, poiseDmg: 1, leech: 0.12, apply: 'curse',
      vfx: 'soul', color: '#c5b8a0',
      img: `${ART}/gu_specimens/gu_hairy_zombie_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`,
      desc: '三转僵道硬躯奇蛊：铜皮铁骨常驻令斗法所受全部伤害减免 18%，极大提升高难弹幕容错。',
    },
    blood_skull: {
      id: 'blood_skull', name: '血颅蛊', rank: 4, dao: 'blood', daoLabel: '血道禁蛊',
      cost: 22, turnCost: 22, cd: 1, dmg: 138, shield: 0, poiseDmg: 2, leech: 0.14, apply: 'bleed',
      foodKey: 'blood_vial', foodMode: 'half',
      vfx: 'blood', color: '#b83227',
      img: `${ART}/gu_specimens/gu_blood_skull_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`,
      desc: '四转血道禁蛊（仅血幕夺取，禁凡鼎合炼）：攻击命中噬血 7.5%、斩敌额外回血，并将 [R] 杀招化作全屏【血颅吞天阵】。食血玉精血瓶。',
    },
    heavenly_lotus: {
      id: 'heavenly_lotus', name: '天元宝莲', rank: 3, dao: 'essence', daoLabel: '元道奇宝',
      dormant: true, passiveOnly: true, upkeepFree: true, dailyStones: 6, turnEssBonus: 4, statusLabel: '移动元泉 · 日+6石 · 回元加速',
      cost: 0, turnCost: 0, cd: 0, dmg: 0, shield: 0, poiseDmg: 0, vfx: 'gold', color: '#a5d4b8',
      img: `${ART}/gu_specimens/gu_heavenly_essence_lotus_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '三转移动元泉：驻窍免饲，每日自产 +6 元石冲抵养蛊开销，并大幅加快空窍实时回元（×1.45）与 [E] 捏石冷却减半。',
    },
  };

  /* ==================== 原著食料减耗配置 ==================== */
  const FOOD_SPECS = {
    zhixin_grass: { id: 'zhixin_grass', name: '知心草', days: 10, targets: ['moonlight', 'moon_blade'], desc: '月光/月芒日耗减半（10日）' },
    bamboo_mash: { id: 'bamboo_mash', name: '青竹陈酿糟', days: 5, targets: ['liquor', 'four_liquor'], desc: '酒虫/四味酒虫免耗（5日）' },
    boar_meat: { id: 'boar_meat', name: '野猪精肉', days: 5, targets: ['white_boar', 'black_boar', 'bear_strength'], desc: '白豕/黑豕/棕熊本力日减 4 石（5日）' },
    jade_eye: { id: 'jade_eye', name: '翠玉眼珠', days: 8, targets: ['jade_skin', 'white_jade', 'canopy'], desc: '玉皮/白玉/天蓬日减 4 石（8日）' },
    raw_iron_gu: { id: 'raw_iron_gu', name: '生铁蛊', days: 6, targets: ['chainsaw'], desc: '锯齿金蜈全免日耗并疗断齿（6日）' },
    blood_vial: { id: 'blood_vial', name: '血玉精血瓶', days: 5, targets: ['blood_moon', 'blood_skull'], desc: '血月/血颅日耗减半（5日）' },
  };

  const ITEMS = {
    zhixin_grass: {
      id: 'zhixin_grass', name: '知心草', price: 6, usable: true, foodKey: 'zhixin_grass', foodDays: 10,
      img: `${ART}/items/item_wild_herb_poison_v01.png`,
      desc: '南疆商队紧俏省料辅草，投饲空窍可令【月光蛊】【月芒蛊】10 日开销减半；亦为合炼二转【月芒蛊】辅材。',
    },
    bamboo_mash: {
      id: 'bamboo_mash', name: '青竹陈酿糟', price: 10, usable: true, foodKey: 'bamboo_mash', foodDays: 5,
      img: `${ART}/items/item_bamboo_wine_gourd_v01.png`,
      desc: '青茅客栈陈年青竹酒糟，可供【酒虫】【四味酒虫】5 日免耗饲喂，温润空窍真元。',
    },
    boar_meat: {
      id: 'boar_meat', name: '野猪精肉', price: 12, usable: true, foodKey: 'boar_meat', foodDays: 5,
      img: `${ART}/items/item_primeval_stone_pouch_v01.png`,
      desc: '后山成年野猪精肉，可供【白豕】【黑豕】【棕熊本力】5 日减耗 4 石/日；亦为合炼【白玉蛊】【棕熊本力蛊】辅材。',
    },
    jade_eye: {
      id: 'jade_eye', name: '翠玉眼珠', price: 18, usable: true, foodKey: 'jade_eye', foodDays: 8,
      img: `${ART}/items/item_soul_stone_crystal_v01.png`,
      desc: '地下石林玉眼石猴凝结的温润玉珠，可供【玉皮】【白玉】【天蓬】8 日减耗 4 石/日。',
    },
    raw_iron_gu: {
      id: 'raw_iron_gu', name: '生铁蛊', price: 35, usable: true, foodKey: 'raw_iron_gu', foodDays: 6,
      img: `${ART}/items/item_raw_iron_gu_v01.png`,
      desc: '二转金道消耗疗伤蛊，喷吐黑雾铁气全免【锯齿金蜈】6 日开销，并修复激战折断的银齿。',
    },
    bamboo_wine: {
      id: 'bamboo_wine', name: '青竹酒葫芦', price: 32, usable: true, foodKey: 'bamboo_mash', foodDays: 5,
      img: `${ART}/items/item_bamboo_wine_gourd_v01.png`,
      desc: '饮用回复 120 气血并顺赠 5 日酒虫食料；亦是夜引【酒虫】与合炼【四味酒虫】必备佳酿。',
    },
    stealth_stone: {
      id: 'stealth_stone', name: '隐石蛊', price: 45, usable: false, unsellable: true,
      img: `${ART}/items/item_dream_realm_shard_v01.png`,
      desc: '斩杀地下石林隐身玉眼石猴王所得一转母蛊，乃前世秘方合炼二转【隐鳞蛊】之核心主蛊。',
    },
    iron_token: {
      id: 'iron_token', name: '铁家玄铁令牌', price: 90, usable: true,
      img: `${ART}/items/item_shadow_token_v01.png`,
      desc: '铁家神捕随身玄铁信物，分量极沉；可在暗市高价变现，或借势震慑宵小洗刷恶名 -18。',
    },
    toad_mud: {
      id: 'toad_mud', name: '癞土蛤蟆', price: 360, usable: false, tradeGood: true,
      img: `${ART}/items/item_toad_mud_v01.png`,
      desc: '紫金奇石剖出之罕见二转土道奇蛊，食肥沃黄泥，为炼制宝气黄铜蟾必用主蛊；商行愿出高价收购。',
    },
    bronze_relic: {
      id: 'bronze_relic', name: '青铜舍利蛊', price: 110, usable: true, relicRank: 1,
      img: `${ART}/gu_specimens/gu_bronze_relic_v01.png`,
      desc: '一转专属破壁奇宝，仅对一转青铜海有效！吞服无视资质天花板，直接冲开窍壁 +35% 并抬满本转上限至 100%。',
    },
    iron_relic: {
      id: 'iron_relic', name: '赤铁舍利蛊', price: 210, usable: true, relicRank: 2,
      img: `${ART}/items/item_immortal_essence_stone_v01.png`,
      desc: '二转专属破壁奇宝，仅对二转赤铁海有效！吞服直接冲开二转窍壁 +35% 并抬满本转上限至 100%。',
    },
    calm_incense: {
      id: 'calm_incense', name: '稳蛊安神香', price: 45, usable: false,
      img: `${ART}/items/item_calm_incense_v01.png`,
      desc: '在三足青铜蛊鼎炼蛊时投入，当炉合炼成功率直接 +22%。',
    },
    blood_vial: {
      id: 'blood_vial', name: '血玉精血瓶', price: 50, usable: true, foodKey: 'blood_vial', foodDays: 5,
      img: `${ART}/items/item_blood_jade_vial_v01.png`,
      desc: '合炼三转【血月蛊】及血道凡蛊之核心精材；亦可拆启为血道蛊虫提供 5 日精血食料。',
    },
    wolf_eye: {
      id: 'wolf_eye', name: '豪电狼眼', price: 38, usable: false,
      img: `${ART}/items/item_thunder_wolf_eye_v01.png`,
      desc: '青茅狼潮战利品，可上缴族堂兑换战功，或售予南疆商队换取元石。',
    },
    iron_ore: {
      id: 'iron_ore', name: '玄铁沉矿', price: 42, usable: false,
      img: `${ART}/items/item_black_iron_ore_v01.png`,
      desc: '南疆深脉罕见沉矿，合炼三转【棕熊本力蛊】必备金铁主材。',
    },
    bone_jar: {
      id: 'bone_jar', name: '阴尸煞露罐', price: 48, usable: false,
      img: `${ART}/items/item_bone_marrow_jar_v01.png`,
      desc: '熊家暗坊阴寒硬货，封存精纯南疆尸煞，乃合炼三转【毛僵蛊】的关键主材。',
    },
    ice_lotus: {
      id: 'ice_lotus', name: '寒玉冰莲', price: 65, usable: true,
      img: `${ART}/items/item_ice_crystal_lotus_v01.png`,
      desc: '吞服回复满气血并提升窍壁 +14%，亦为合炼三转【天蓬蛊】的水玉防御奇材。',
    },
    ancient_recipe: {
      id: 'ancient_recipe', name: '残破古蛊方', price: 55, usable: false,
      img: `${ART}/items/item_ancient_gu_recipe_v01.png`,
      desc: '记载南疆失传合炼诀窍，持有时所有凡蛊合炼基础成率 +10%。',
    },
    clan_tally: {
      id: 'clan_tally', name: '家族青铜虎符', price: 60, usable: true,
      img: `${ART}/items/item_clan_merit_tally_v01.png`,
      desc: '非通缉态下可凭之上缴族堂，洗刷恶名 -15 并换取 45 点古月族功。',
    },
    wild_herb: {
      id: 'wild_herb', name: '阴苔毒灵芝', price: 40, usable: true,
      img: `${ART}/items/item_wild_herb_poison_v01.png`,
      desc: '服用回复 90 气血；亦可作为合炼【隐鳞蛊】【毛僵蛊】之毒草辅材。',
    },
    lifespan_gu: {
      id: 'lifespan_gu', name: '百年寿蛊', price: 320, usable: true,
      img: `${ART}/items/item_lifespan_gu_v01.png`,
      desc: '五域稀世至宝！吞服气血全满、永久气血上限 +120 并清零一切反噬。',
    },
  };

  /* ==================== 8 套 2A 合规母蛊合炼配方 ==================== */
  const RECIPES = [
    {
      id: 'rec_moon_blade', outGu: 'moon_blade', reqGu: 'moonlight', reqItem: 'zhixin_grass', reqItemQty: 2,
      stones: 48, baseRate: 64, consumeReqGu: true,
      note: '月光蛊（消耗） × 知心草×2 → 二转【月芒蛊】',
    },
    {
      id: 'rec_four_liquor', outGu: 'four_liquor', reqGu: 'liquor', reqItem: 'bamboo_wine', reqItemQty: 2,
      stones: 55, baseRate: 62, consumeReqGu: true,
      note: '酒虫（消耗） × 青竹酒×2 → 二转【四味酒虫】',
    },
    {
      id: 'rec_white_jade', outGu: 'white_jade', reqGu: 'jade_skin', reqGu2: 'white_boar', reqItem: 'boar_meat',
      stones: 52, baseRate: 62, consumeReqGu: true, grantFlag: 'boar_strength_mark',
      note: '玉皮蛊 ＋ 白豕蛊（双耗） × 野猪精肉 → 二转【白玉蛊】（永久铭刻一猪之力）',
    },
    {
      id: 'rec_stealth', outGu: 'stealth_scales', reqGu: null, reqItem: 'stealth_stone', reqItem2: 'wild_herb',
      stones: 50, baseRate: 62, consumeReqGu: false,
      note: '【前世秘方】隐石蛊 × 阴苔毒灵芝 → 二转【隐鳞蛊】',
    },
    {
      id: 'rec_blood_moon', outGu: 'blood_moon', reqGu: 'moon_blade', reqItem: 'blood_vial',
      stones: 78, baseRate: 56, consumeReqGu: true,
      note: '【血道偏门】月芒蛊（消耗） × 血玉精血瓶 → 三转【血月蛊】',
    },
    {
      id: 'rec_bear_str', outGu: 'bear_strength', reqGu: 'black_boar', reqItem: 'iron_ore', reqItem2: 'boar_meat',
      stones: 76, baseRate: 56, consumeReqGu: true,
      note: '黑豕蛊（消耗） × 玄铁沉矿 × 野猪精肉 → 三转【棕熊本力蛊】',
    },
    {
      id: 'rec_canopy', outGu: 'canopy', reqGu: 'white_jade', reqItem: 'ice_lotus',
      stones: 82, baseRate: 54, consumeReqGu: true,
      note: '白玉蛊（消耗） × 寒玉冰莲 → 三转【天蓬蛊】',
    },
    {
      id: 'rec_hairy_zombie', outGu: 'hairy_zombie', reqGu: null, reqItem: 'bone_jar', reqItem2: 'wild_herb',
      stones: 80, baseRate: 56, consumeReqGu: false,
      note: '阴尸煞露罐 × 阴苔毒灵芝 → 三转【毛僵蛊】',
    },
  ];

  /* ==================== 前世残缺仙蛊古方（严格防泄底遮罩） ==================== */
  const IMMORTAL_RECIPES = [
    {
      id: 'im_cicada', name: '春秋蝉', rank: 6, dao: '宙道仙蛊', status: '本命沉睡空窍',
      img: `${ART}/gu_specimens/gu_spring_autumn_cicada_v01.png`,
      formula: '光阴长河支流 × 宙道仙材 × 自身毕生修为为薪',
      note: '前世倾半生血泪炼成之六转仙蛊。此刻正虚弱沉睡于空窍最深处，待元气恢复方能再度逆流光阴。',
    },
    {
      id: 'im_travel', name: '定仙游', rank: 6, dao: '宇道仙蛊', status: '五百年残方 · 凡境难催',
      img: `${ART}/gu_specimens/gu_fixed_immortal_travel_v01.png`,
      formula: '神游蛊 × 太古九天光辉 × 四大绝域心景（残缺）',
      note: '《人祖传》所载绝世宇道仙蛊，炼成可一步瞬移五域心景。凡人境无仙元催动，唯作前世残方静录胸中。',
    },
    {
      id: 'im_lotus', name: '天元宝皇莲', rank: 6, dao: '元道仙蛊', status: '五百年残方 · 元道至宝',
      img: `${ART}/gu_specimens/gu_heavenly_essence_lotus_v01.png`,
      formula: '高转元莲凡蛊 × 天然灵泉眼 × 万块元石精粹（残缺）',
      note: '前世元道至宝残方，须借天然元泉孕育之凡莲步步进阶；传闻六转仙莲可源源不断自产青提仙元。',
      revealFlag: 'has_heavenly_lotus',
      revealedNote: '花酒三层最深处已掘得三转【天元宝莲】，此莲号称移动元泉，若一路升炼至六转仙莲，便能自产仙元。',
    },
    {
      id: 'im_blood_asset', name: '血海残方', trueName: '血资蛊', rank: 6, dao: '血道仙蛊', status: '五百年残方 · 残缺封卷',
      masked: true, revealFlag: 'saw_blood_lake',
      img: `${ART}/gu_specimens/gu_blood_asset_v01.png`,
      formula: '血海残篇 × 隐秘主材（字迹漫漶）',
      trueFormula: '血海真传残篇 × 同源血脉本源（残缺）',
      note: '前世血海残卷所录六转仙蛊古方，字迹大半残缺晦涩，其深层玄机尚非低转凡躯所能窥测。',
      revealedNote: '前世血海魔道六转仙蛊残方，与青茅地底所见四转【血颅蛊】隐有同源脉络。',
    },
  ];

  const MARKET_STOCK = [
    { kind: 'item', id: 'zhixin_grass', price: 6, scope: 'all', clanBasic: true },
    { kind: 'item', id: 'bamboo_mash', price: 10, scope: 'all', clanBasic: true },
    { kind: 'item', id: 'boar_meat', price: 12, scope: 'all', clanBasic: true },
    { kind: 'item', id: 'jade_eye', price: 18, scope: 'all' },
    { kind: 'item', id: 'bamboo_wine', price: 30, scope: 'all', clanBasic: true },
    { kind: 'item', id: 'raw_iron_gu', price: 35, scope: 'all' },
    { kind: 'item', id: 'iron_ore', price: 42, scope: 'all' },
    { kind: 'item', id: 'calm_incense', price: 45, scope: 'all' },
    { kind: 'item', id: 'blood_vial', price: 52, scope: 'all' },
    { kind: 'item', id: 'bone_jar', price: 48, scope: 'black' },
    { kind: 'item', id: 'bronze_relic', price: 115, scope: 'all' },
    { kind: 'item', id: 'iron_relic', price: 215, scope: 'all', minRank: 2 },
    { kind: 'gu', id: 'white_boar', price: 82, scope: 'all', clanBasic: true },
    { kind: 'gu', id: 'black_boar', price: 88, scope: 'all' },
    { kind: 'gu', id: 'jade_skin', price: 84, scope: 'all', clanBasic: true },
    { kind: 'gu', id: 'love_parting', price: 118, scope: 'black' },
    { kind: 'gu', id: 'shadow_wound', price: 128, scope: 'black' },
  ];

  /* ==================== 常规赌石坊三阶正梯次期望池 ==================== */
  const GAMBLE_TIERS = [
    {
      id: 'green_skin', name: '青皮顽石', cost: 36, luckyBase: 0.60, blindRate: 0.24,
      stoneWin: 58,
      foodPool: ['zhixin_grass', 'boar_meat', 'bamboo_mash'],
      guPool: ['white_boar', 'black_boar', 'jade_skin'],
      fallbackRelic: 'bronze_relic',
    },
    {
      id: 'old_pit', name: '斑驳老坑石', cost: 64, luckyBase: 0.64, blindRate: 0.25,
      stoneWin: 106,
      matPool: ['calm_incense', 'blood_vial', 'iron_ore'],
      guPool: ['love_parting', 'shadow_wound', 'moon_blade'],
      fallbackRelic: 'iron_relic',
    },
    {
      id: 'purple_gold', name: '紫金奇石', cost: 100, luckyBase: 0.68, blindRate: 0.26,
      stoneWin: 170,
      matPool: ['ice_lotus', 'blood_vial', 'calm_incense'],
      guPool: ['white_jade', 'hairy_zombie', 'canopy'],
      fallbackRelic: 'iron_relic',
    },
  ];

  /* ==================== 宿命牌组 ==================== */
  const FATE_DECK = [
    {
      id: 'fate_inherit', title: '夺传承 · 破碑启封', short: '夺传承', rank: 3, duration: 7,
      img: `${ART}/action_cards/card_action_inherit_v01.png`,
      goalText: '揭开迷雾深入后山古秘，夺取先辈遗藏机缘。',
      rewardText: '+90 元石 · 青铜舍利蛊 ×1',
      penaltyText: '过期：失却先机，气血 -50、错失暗线先机',
      reward: { stones: 90, item: 'bronze_relic' },
    },
    {
      id: 'fate_scheme', title: '算计 · 螳螂捕蝉', short: '算计', rank: 4, duration: 8,
      img: `${ART}/action_cards/card_action_scheme_v01.png`,
      goalText: '在【贾家商队大营】或【熊家暗市黑坊】完成一次算计/交易抉择。',
      rewardText: '+110 元石 · 血玉精血瓶 ×1',
      penaltyText: '过期：流言四起，恶名 +15、元石 -40',
      reward: { stones: 110, item: 'blood_vial' },
    },
    {
      id: 'fate_cultivate', title: '温养 · 冲窍破转', short: '温养', rank: 3, duration: 9,
      img: `${ART}/action_cards/card_action_cultivate_v01.png`,
      goalText: '突破空窍境界达到【二转 · 赤铁海】或更高。',
      rewardText: '+120 元石 · 稳蛊安神香 ×1',
      penaltyText: '过期：窍壁凝滞，气血 -60',
      reward: { stones: 120, item: 'calm_incense' },
    },
    {
      id: 'fate_refine', title: '炼蛊 · 逆天合炼', short: '炼蛊', rank: 5, duration: 10,
      img: `${ART}/action_cards/card_action_refine_v01.png`,
      goalText: '在三足青铜蛊鼎成功合炼出任意 1 只二转或三转奇蛊。',
      rewardText: '+150 元石 · 寒玉冰莲 ×1',
      penaltyText: '过期：炉火反噬，气血 -70',
      reward: { stones: 150, item: 'ice_lotus' },
    },
    {
      id: 'fate_conquer', title: '征伐 · 斩狼镇山', short: '征伐', rank: 5, duration: 10,
      img: `${ART}/action_cards/card_action_conquer_v01.png`,
      goalText: '于狼潮血窟或青茅北麓击溃【雷冠头狼】或【白凝冰】。',
      rewardText: '+200 元石 · 百年寿蛊 ×1',
      penaltyText: '过期：狼潮破寨，恶名 +10、元石 -80',
      reward: { stones: 200, item: 'lifespan_gu' },
    },
  ];

  /* ==================== 青茅山舆图八据点（严格防泄底） ==================== */
  const LANDMARKS = [
    {
      id: 'guyue', name: '古月山寨', tag: '正道祖地', x: 740, y: 720,
      img: `${ART}/landmarks/map_landmark_gu_yue_village_v01.png`,
      desc: '青茅山三大家族之一古月氏祖地，竹木高寨依山而建。族堂按期发放例俸，亦是山寨各方势力暗流博弈之中心。',
    },
    {
      id: 'caravan', name: '贾家商队大营', tag: '商帮营地', x: 420, y: 780,
      img: `${ART}/landmarks/map_landmark_caravan_camp_v01.png`,
      desc: '南疆大商贾氏蛤蟆车队暂驻谷地，元石、食料与奇材川流不息；四转大当家贾富坐镇主帐，二公子贾金生随队操盘。',
    },
    {
      id: 'xiong', name: '熊家暗市黑坊', tag: '灰色黑市', x: 560, y: 980,
      img: `${ART}/landmarks/map_landmark_xiong_market_v01.png`,
      desc: '暗朱灯笼掩映下的地下销赃暗坊，南疆散修与流亡尸道怪客常在此出没，可购暗材亦可黑吃黑。',
    },
    {
      id: 'stele', name: '花酒传承秘碑', tag: '魔道传承', x: 830, y: 475, fogKey: 'stele',
      img: `${ART}/landmarks/map_landmark_inheritance_stele_v01.png`,
      fogDesc: '古月后山瀑布石缝深处偶闻异响，似藏尘封旧迹。',
      desc: '隐匿于古月后山瀑布石缝中的古老石窟，斑驳影壁与地下甬道间，埋藏着五转魔道先辈花酒行者的遗藏。',
    },
    {
      id: 'bai', name: '白家寨前哨', tag: '正道强敌', x: 390, y: 505,
      img: `${ART}/landmarks/map_landmark_bai_village_v01.png`,
      desc: '青茅山北麓寒青石瓦大寨，白家冰道奇才【白凝冰】常驻巡山，霜意森寒。',
    },
    {
      id: 'wolfden', name: '狼潮血窟', tag: '凶险兽巢', x: 980, y: 930,
      img: `${ART}/landmarks/map_landmark_wolf_den_v01.png`,
      desc: '青墨毒岩深处的豪电狼群巢穴，猎狼可得【豪电狼眼】，深处潜伏着万兽王【雷冠头狼】。',
    },
    {
      id: 'tiepost', name: '古道关口 · 铁家线', tag: '关口要冲', x: 995, y: 580,
      img: `${ART}/landmarks/map_landmark_southern_shang_city_v01.png`,
      desc: '南疆古道入青茅山咽喉要道，峭壁夹峙；外山大族使节与缉凶神捕入山，皆必经此关。',
    },
    {
      id: 'bloodspring', name: '地底血泉秘窟', tag: '古寨禁地', x: 300, y: 1025, fogKey: 'bloodspring',
      img: `${ART}/landmarks/map_landmark_southern_yitian_v01.png`,
      fogDesc: '青茅地脉最深处隐有沉闷震动，烟云重锁，常人难窥其详。',
      desc: '青茅山腹最深处的千年灵泉禁地，幽暗血水与刺骨寒意交织，似埋藏着古月祖寨百年前最深的秘辛。',
    },
  ];

  const ROUTES = [
    ['guyue', 'caravan'], ['caravan', 'bai'], ['caravan', 'xiong'],
    ['guyue', 'stele'], ['guyue', 'wolfden'], ['xiong', 'wolfden'],
    ['stele', 'tiepost'], ['xiong', 'bloodspring'],
  ];

  /* ==================== 敌人别名兼容映射 ==================== */
  const LEGACY_ENEMY_MAP = {
    bone_elder: 'corpse_elder',
    gaowan: 'gao_wan',
    fang_zheng_arena: 'fang_zheng_exam',
    monkey_king: 'jade_monkey_king',
    centipede_wild: 'wild_chainsaw',
    bai_ningbing_2: 'bai_ningbing_mid',
    bai_ningbing_3: 'bai_ningbing',
  };

  /* ==================== 卷一全 22 敌人 V3 明牌意图与韧性真源库 ==================== */
  const ENEMIES = {
    gao_wan: {
      id: 'gao_wan', name: '高碗', title: '漠府凡人巅峰武者', rank: 1, tier: 1, audioTier: 1, isCultivator: false, enemyKind: 'mortal',
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '青茅竹巷 · 夜雨堵门',
      hp: 360, poise: 4, ess: 60, essRegen: 20, aiArchetype: 'brawler_tutorial', surgeAt: 0, meleeAll: true,
      tacticHint: '首战教学：WASD 绕开红墨冲撞，左键连发月刃；蓄势临身按 [Space] 闪避或 [Q]/右键破招反噬',
      img: `${ART}/portraits/portrait_gao_wan_v01.png`,
      damagedImg: `${ART}/portraits/portrait_gao_wan_v01.png`,
      sceneCtx: { kind: 'secluded_duel', where: '青茅竹巷 · 借族规私斗空档', backing: '二转古月漠颜家奴（无执法通缉权）', pursuerRank: 1, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '重拳崩肘', type: 'strike', dmg: 52, hits: 1, vfx: 'crack', dao: 'strength', color: '#c8a974', melee: true, guImg: `${ART}/icons/icon_martial_fist_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '蓄势 · 贴山靠', type: 'charge', dmg: 118, hits: 1, charge: true, vfx: 'crack', dao: 'strength', color: '#d87d48', melee: true, cutInDesc: '高碗沉肩蓄势贴山靠 · 侧移避红墨或按 [Q]/右键破招打断', guImg: `${ART}/icons/icon_martial_fist_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '崩步劈掌', type: 'strike', dmg: 56, hits: 1, vfx: 'crack', dao: 'strength', color: '#c8a974', melee: true, guImg: `${ART}/icons/icon_martial_fist_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 55, merit: 0, lootItem: 'zhixin_grass',
    },
    clan_genius: {
      id: 'clan_genius', name: '古月漠北', title: '一转乙等少主', rank: 1, tier: 2, audioTier: 1, isCultivator: true,
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '古月山寨 · 学堂演武坪',
      hp: 520, poise: 5, ess: 60, essRegen: 22, aiArchetype: 'duelist_combo', surgeAt: 0,
      tacticHint: '擅连续月刃弹幕压制：WASD 侧移错开弹道，红墨蓄势时贴近按 [Q]/右键破招反噬',
      img: `${ART}/portraits_npcs/portrait_npc_southern_clan_genius_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_southern_clan_genius_v01.png`,
      sceneCtx: { kind: 'clan_arena', where: '古月演武石坪 · 众目睽睽（学堂家老与同窗在侧）', backing: '漠脉三转老家老古月漠尘爱孙', pursuerRank: 2, pursuitDiff: 56, wantedKey: 'clan' },
      intents: [
        { name: '连环月刃', type: 'multi', dmg: 36, hits: 2, vfx: 'moon', dao: 'moon', color: '#7bc6cf', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '青月斜斩', type: 'strike', dmg: 68, hits: 1, vfx: 'moon', dao: 'moon', color: '#7bc6cf', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '蓄势 · 聚元重月', type: 'charge', dmg: 145, hits: 1, charge: true, vfx: 'crack', dao: 'moon', color: '#d49d45', cutInDesc: '漠北聚元重月 · 侧移闪避或按 [Q]/右键破招反噬', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
      ],
      stones: 48, merit: 18, lootItem: 'bamboo_wine',
    },
    market_bully: {
      id: 'market_bully', name: '古月霸', title: '药堂执事之子', rank: 1, tier: 1, audioTier: 1, isCultivator: true,
      stage: `${ART}/events/event_tavern_boar_clue_v01.png`, stageName: '青茅西街 · 市集长街',
      hp: 560, poise: 5, ess: 60, essRegen: 22, aiArchetype: 'brawler', surgeAt: 0,
      tacticHint: '冲撞刚猛但无护体：保持中距走位拉扯，冲锋红墨亮起时 [Space] 闪避或 [Q]/右键反打',
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      sceneCtx: { kind: 'street_official_son', where: '山寨西街市集 · 百姓围观叫好', backing: '古月药堂执事家老独子（官势护短）', pursuerRank: 1, pursuitDiff: 48, wantedKey: 'clan' },
      intents: [
        { name: '蛮牛冲撞', type: 'strike', dmg: 74, hits: 1, vfx: 'crack', dao: 'strength', color: '#d8c298', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '毒藤甩鞭', type: 'strike', dmg: 68, hits: 1, apply: 'poison', vfx: 'soul', dao: 'poison', color: '#709986', guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '蓄势 · 凶蛮践踏', type: 'charge', dmg: 155, hits: 1, charge: true, vfx: 'crack', dao: 'strength', color: '#d87d48', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 62, merit: 0, lootItem: 'wild_herb',
    },
    hunter_wanger: {
      id: 'hunter_wanger', name: '猎手王二 · 野猪群', title: '山林恶猎与暴彘', rank: 1, tier: 1, audioTier: 1, isCultivator: false, enemyKind: 'mortal',
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '青茅后山 · 荒野猪林',
      hp: 640, poise: 5, ess: 60, essRegen: 22, aiArchetype: 'brawler', surgeAt: 0, meleeAll: true,
      tacticHint: '王二偕野猪群夹击：先绕圈清掉冲撞野猪，再贴身破招速决',
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      intents: [
        { name: '雪獠双撞', type: 'multi', dmg: 44, hits: 2, vfx: 'crack', dao: 'strength', color: '#d8c298', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '猎叉直刺', type: 'strike', dmg: 82, hits: 1, vfx: 'blood', dao: 'strength', color: '#c85a44', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '蓄势 · 猎叉绝刺', type: 'charge', dmg: 168, hits: 1, charge: true, apply: 'bleed', vfx: 'blood', dao: 'strength', color: '#c85a44', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 58, merit: 0, lootItem: 'boar_meat',
    },
    stone_monkey_pack: {
      id: 'stone_monkey_pack', name: '玉眼石猴群', title: '地下石林异兽群', rank: 1, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_underground_stone_forest_v01.png`, stageName: '花酒二层 · 地下石林',
      hp: 680, poise: 5, ess: 64, essRegen: 22, aiArchetype: 'pack_frenzy', surgeAt: 0, meleeAll: true,
      tacticHint: '两波石猴成群扑杀：保持移动切勿站桩，善用穿透月芒或酒虫提纯三连清场',
      img: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedImg: `${ART}/tokens/token_ancient_beast_v01.png`,
      intents: [
        { name: '石爪双抓', type: 'multi', dmg: 46, hits: 2, vfx: 'crack', dao: 'strength', color: '#b4c9b8', melee: true, guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '群猴三掷', type: 'multi', dmg: 34, hits: 3, vfx: 'crack', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '蓄势 · 乱石崩砸', type: 'charge', dmg: 172, hits: 1, charge: true, vfx: 'crack', dao: 'defense', color: '#8ad4bc', melee: true, guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
      ],
      stones: 66, merit: 0, lootItem: 'jade_eye',
    },
    jia_jinsheng: {
      id: 'jia_jinsheng', name: '贾金生', title: '二转商修', rank: 2, tier: 2, audioTier: 1, isCultivator: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '花酒山缝 · 秘洞绝杀',
      hp: 780, poise: 6, ess: 72, essRegen: 28, aiArchetype: 'warden_counter', surgeAt: 0,
      tacticHint: '半血起商玉反震罩时切莫硬吃反伤，贴近朝其按 [Q]/右键破招，并侧移避开扇形金钱镖',
      img: `${ART}/portraits/portrait_jia_jinsheng_v02.png`,
      damagedImg: `${ART}/portraits/portrait_jia_jinsheng_v02.png`,
      damagedLine: '“小畜生竟敢设局弑杀贾家公子！今日必将你碎尸万段！”',
      sceneCtx: { kind: 'secluded_noble', where: '瀑布山缝秘洞 · 四下绝密', backing: '南疆贾氏巨商二公子（失踪必遭追查）', pursuerRank: 2, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '商玉护罩', type: 'shield', dmg: 65, hits: 1, shield: 115, counter: true, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '金钱暗镖', type: 'strike', dmg: 98, hits: 1, vfx: 'gold', dao: 'metal', color: '#d9b154', guImg: `${ART}/gu_specimens/gu_hope_v01.png`, pathImg: `${ART}/icons/icon_path_luck_v01.png` },
        { name: '蓄势 · 重金聘杀', type: 'charge', dmg: 190, hits: 1, charge: true, apply: 'bleed', vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
      ],
      stones: 125, merit: 0, lootItem: 'blood_vial',
    },
    demonic_raider: {
      id: 'demonic_raider', name: '血笠劫修', title: '二转魔修', rank: 2, tier: 1, audioTier: 1, isCultivator: true,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '熊家黑坊 · 暗巷截杀',
      hp: 940, poise: 6, ess: 72, essRegen: 28, aiArchetype: 'ambusher_stealth', surgeAt: 0,
      tacticHint: '擅隐形闪现突袭：见红墨落点立刻 [Space] 闪避，现身瞬间按 [Q]/右键破招灌伤',
      img: `${ART}/tokens/token_demonic_raider_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_demonic_blood_cultist_v01.png`,
      sceneCtx: { kind: 'public_villain', where: '山道坊口 · 过路商旅与散修围观', backing: '无靠山散修恶霸（劫道惯犯）', pursuerRank: 2, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '毒血暗刃', type: 'strike', dmg: 108, hits: 1, apply: 'poison', vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
        { name: '暗影遁形', type: 'stealth', dmg: 98, hits: 1, stealth: true, vfx: 'soul', dao: 'dark', color: '#709986', guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '蓄势 · 嗜血截杀', type: 'charge', dmg: 220, hits: 1, charge: true, apply: 'bleed', vfx: 'blood', dao: 'blood', color: '#b83227', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
      ],
      stones: 95, merit: 20, lootItem: 'bone_jar',
    },
    clan_enforcer: {
      id: 'clan_enforcer', name: '古月执法队', title: '二转执法执事', rank: 2, tier: 1, audioTier: 2, isCultivator: true, isPursuer: true,
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '古月山寨 · 执法围捕',
      hp: 980, poise: 6, ess: 74, essRegen: 28, aiArchetype: 'enforcer_seal', surgeAt: 0,
      tacticHint: '玄铁拘链命中会迟缓身法：红墨亮起果断 [Space] 闪避或 [Q]/右键截断，切莫被围定身',
      img: `${ART}/portraits/portrait_npc_clan_elder_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_clan_elder_v01.png`,
      damagedLine: '“逆贼竟敢拒捕伤人！发响箭封锁山寨！”',
      intents: [
        { name: '族锁拘链', type: 'seal', dmg: 106, hits: 1, seal: true, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '执法青月', type: 'strike', dmg: 116, hits: 1, vfx: 'moon', dao: 'rule', color: '#7bc6cf', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '蓄势 · 合围镇压', type: 'charge', dmg: 225, hits: 1, charge: true, apply: 'curse', vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
      ],
      stones: 70, merit: 0, lootItem: 'clan_tally',
    },
    wolf_pack: {
      id: 'wolf_pack', name: '豪电狼群', title: '二转兽群', rank: 2, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '青茅山麓 · 雷雨狼道',
      hp: 1040, poise: 6, ess: 74, essRegen: 28, aiArchetype: 'pack_frenzy', surgeAt: 0, meleeAll: true,
      tacticHint: '多波豪电狼高频扑杀：边退边打拉扯狼群，留 [Space] 闪避电扑并攒满 [R] 杀招清场',
      img: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedImg: `${ART}/tokens/token_wolf_tide_v01.png`,
      intents: [
        { name: '电牙双扑', type: 'multi', dmg: 64, hits: 2, apply: 'bleed', vfx: 'thunder', dao: 'thunder', color: '#e5b857', melee: true, guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '孤狼突袭', type: 'strike', dmg: 118, hits: 1, vfx: 'crack', dao: 'strength', color: '#e5b857', melee: true, guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '蓄势 · 群狼雷啸', type: 'charge', dmg: 230, hits: 1, charge: true, vfx: 'thunder', dao: 'thunder', color: '#f0ca68', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
      ],
      stones: 65, merit: 32, lootItem: 'wolf_eye',
    },
    wang_da: {
      id: 'wang_da', name: '毒手魔修 · 王大', title: '二转复仇毒修', rank: 2, tier: 2, audioTier: 2, isCultivator: true,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '青茅荒林 · 暗夜截杀',
      hp: 1060, poise: 6, ess: 76, essRegen: 28, aiArchetype: 'ambusher_stealth', surgeAt: 0,
      tacticHint: '毒瘴隐身偷袭极险：紧盯地面毒雾与红墨预警，闪避落点后反手 [Q]/右键破招追击',
      img: `${ART}/portraits/portrait_wang_da_v01.png`,
      damagedImg: `${ART}/portraits/portrait_wang_da_v01.png`,
      damagedLine: '“灭我满门之仇，今日叫你尝尝【爱别离】噬心之痛！”',
      sceneCtx: { kind: 'secluded_villain', where: '青茅后山密林 · 夜雾无人', backing: '流亡二转复仇魔修（遗留断趾草鞋线索）', pursuerRank: 2, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '幽影毒针', type: 'strike', dmg: 114, hits: 1, apply: 'poison', vfx: 'soul', dao: 'poison', color: '#7ea88c', guImg: `${ART}/gu_specimens/gu_love_parting_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '毒瘴藏形', type: 'stealth', dmg: 104, hits: 1, stealth: true, vfx: 'soul', dao: 'poison', color: '#7ea88c', guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '蓄势 · 爱别离绝刺', type: 'charge', dmg: 235, hits: 1, charge: true, apply: 'poison', vfx: 'soul', dao: 'poison', color: '#9cd1aa', guImg: `${ART}/gu_specimens/gu_love_parting_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
      ],
      stones: 135, merit: 30, lootItem: 'wild_herb', lootGu: 'love_parting',
    },
    fang_zheng_exam: {
      id: 'fang_zheng_exam', name: '古月方正', title: '二转初阶 · 披玉皮蛊', rank: 2, tier: 3, audioTier: 2, isCultivator: true,
      whatIfEnd: 'whatif_kill_fangzheng',
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '年末大考 · 热血和冷血',
      hp: 1080, poise: 6, ess: 78, essRegen: 30, aiArchetype: 'warden_counter', surgeAt: 0,
      tacticHint: '披玉皮反震罩且月刃连发：见其起罩立即贴近 [Q]/右键破招反噬，配白豕/玉皮容错极高',
      img: `${ART}/portraits/portrait_fang_zheng_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_fang_zheng_hardened_v01.png`,
      damagedLine: '“我站起来了，哥哥！这一次我一定要堂堂正正击败你！”',
      sceneCtx: { kind: 'clan_arena', where: '年末演武大坪 · 古月博与全寨观礼', backing: '古月氏唯一甲等天骄（严禁擂台补刀）', pursuerRank: 4, pursuitDiff: 99, wantedKey: 'clan' },
      intents: [
        { name: '玉皮青光', type: 'shield', dmg: 78, hits: 1, shield: 150, counter: true, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '赤铁月刃', type: 'strike', dmg: 114, hits: 1, vfx: 'moon', dao: 'moon', color: '#8fd7de', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '蓄势 · 甲等月芒', type: 'charge', dmg: 232, hits: 1, charge: true, vfx: 'moon', dao: 'moon', color: '#b4e8ee', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
      ],
      stones: 140, merit: 45, lootItem: 'jade_eye',
    },
    guyue_manshi: {
      id: 'guyue_manshi', name: '古月蛮石', title: '二转闹事恶客', rank: 2, tier: 2, audioTier: 1, isCultivator: true,
      stage: `${ART}/events/event_tavern_boar_clue_v01.png`, stageName: '青竹酒肆 · 冷眸震恶客',
      hp: 1150, poise: 7, ess: 74, essRegen: 28, aiArchetype: 'brawler', surgeAt: 0, meleeAll: true,
      tacticHint: '近身重拳范围大：善用中距风筝走位，红墨砸地瞬间 [Space] 极闪反打',
      img: `${ART}/portraits/portrait_guyue_manshi_v01.png`,
      damagedImg: `${ART}/portraits/portrait_guyue_manshi_v01.png`,
      damagedLine: '“那双眼睛……你这疯子跟白凝冰是一路怪物！”',
      sceneCtx: { kind: 'secluded_duel', where: '青竹酒肆内堂 · 护产立威', backing: '古月族内凶名二转恶客', pursuerRank: 2, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '裂岩重拳', type: 'strike', dmg: 126, hits: 1, vfx: 'crack', dao: 'strength', color: '#c9a66b', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '乱拳崩打', type: 'multi', dmg: 70, hits: 2, vfx: 'crack', dao: 'strength', color: '#c9a66b', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '蓄势 · 蛮石砸堂', type: 'charge', dmg: 250, hits: 1, charge: true, vfx: 'crack', dao: 'strength', color: '#d87d48', melee: true, guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 115, merit: 15, lootItem: 'bamboo_mash',
    },
    jade_monkey_king: {
      id: 'jade_monkey_king', name: '隐身玉眼石猴王', title: '二转百兽王', rank: 2, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_underground_stone_forest_v01.png`, stageName: '地下石林 · 中央巨柱',
      hp: 1360, poise: 7, ess: 78, essRegen: 30, aiArchetype: 'ambusher_stealth', surgeAt: 0, meleeAll: true,
      tacticHint: '携小石猴群兼擅隐石突袭：先清随从腾出走位空间，现身破招时倾泻 [R] 杀招',
      img: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedImg: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedLine: '“吱嘎——！！石猴王隐石气息暴涨，巨爪破空扑杀！”',
      intents: [
        { name: '隐石藏影', type: 'stealth', dmg: 128, hits: 1, stealth: true, vfx: 'soul', dao: 'dark', color: '#88bda8', melee: true, guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '石皮护躯', type: 'shield', dmg: 92, hits: 1, shield: 165, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '蓄势 · 百兽玉柱崩', type: 'charge', dmg: 268, hits: 1, charge: true, vfx: 'crack', dao: 'strength', color: '#b8e0ce', melee: true, guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 150, merit: 25, lootItem: 'stealth_stone', lootItem2: 'jade_eye',
    },
    xiong_jiang: {
      id: 'xiong_jiang', name: '熊姜 · 豪电狼混战', title: '二转熊家暗尸修', rank: 2, tier: 2, audioTier: 2, isCultivator: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '青茅野外 · 狼影混战',
      hp: 1420, poise: 7, ess: 80, essRegen: 30, aiArchetype: 'ambusher_stealth', surgeAt: 0,
      tacticHint: '带电狼混战且擅隐雾偷袭：切勿在敌隐身时交 [R] 杀招，清狼后再破招围杀',
      img: `${ART}/portraits_npcs/portrait_npc_northern_wolf_rider_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_northern_wolf_rider_v01.png`,
      damagedLine: '“古月方源！你竟趁乱反水——尝我影殇反噬与游僵煞爪！”',
      sceneCtx: { kind: 'secluded_duel', where: '青茅山野外巡查林地 · 狼潮混乱', backing: '熊家寨二转精锐（狼潮混战死无对证）', pursuerRank: 2, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '游僵煞爪', type: 'strike', dmg: 132, hits: 1, apply: 'curse', vfx: 'soul', dao: 'zombie', color: '#9ab8a8', guImg: `${ART}/gu_specimens/gu_hairy_zombie_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '影殇藏雾', type: 'stealth', dmg: 128, hits: 1, stealth: true, vfx: 'soul', dao: 'dark', color: '#9ac6be', guImg: `${ART}/gu_specimens/gu_shadow_wound_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png` },
        { name: '蓄势 · 影殇死契', type: 'charge', dmg: 275, hits: 1, charge: true, apply: 'curse', vfx: 'soul', dao: 'dark', color: '#c2dbd4', guImg: `${ART}/gu_specimens/gu_shadow_wound_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png` },
      ],
      stones: 155, merit: 30, lootItem: 'bone_jar', lootGu: 'shadow_wound',
    },
    tie_pursuer: {
      id: 'tie_pursuer', name: '铁家缉凶卫', title: '三转铁卫精锐', rank: 3, tier: 1, audioTier: 3, isCultivator: true, isPursuer: true,
      stage: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`, stageName: '青茅古道 · 铁家围剿',
      hp: 2450, poise: 9, ess: 88, essRegen: 36, aiArchetype: 'enforcer_seal', surgeAt: 0,
      tacticHint: '拘链减速配高伤重斩：务必侧移避开拘链红墨，蓄势瞬间 [Q]/右键破招打断合击',
      img: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      damagedLine: '“铁家天罗地网已布下，魔头插翅难逃！”',
      intents: [
        { name: '玄铁拘链', type: 'seal', dmg: 225, hits: 1, seal: true, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '重剑斩击', type: 'strike', dmg: 250, hits: 1, vfx: 'moon', dao: 'rule', color: '#b8c8cc', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '蓄势 · 破魔合击', type: 'charge', dmg: 445, hits: 1, charge: true, apply: 'bleed', vfx: 'pillar', dao: 'rule', color: '#d95547', guImg: `${ART}/gu_specimens/gu_all_out_effort_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
      ],
      stones: 120, merit: 0, lootItem: 'iron_ore',
    },
    corpse_elder: {
      id: 'corpse_elder', name: '阴尸散人', title: '三转流亡尸修', rank: 3, tier: 1, audioTier: 2, isCultivator: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '熊家暗坊 · 阴尸密室',
      hp: 2750, poise: 9, ess: 90, essRegen: 38, aiArchetype: 'plague_leech', surgeAt: 0,
      tacticHint: '煞雾会抽吸真元并回血：切莫踩在毒雾区硬站，走位避雾并备 [E] 捏石续航',
      img: `${ART}/portraits/portrait_bone_elder_v01.png`,
      damagedImg: `${ART}/portraits/portrait_bone_elder_v01.png`,
      damagedLine: '“嘿嘿嘿……敢坏老夫炼尸大计，就拿你这具新鲜空窍作养料！”',
      sceneCtx: { kind: 'secluded_villain', where: '熊家黑坊地下密室 · 幽闭无人', backing: '南疆悬赏在逃尸道散修（无正道靠山）', pursuerRank: 3, pursuitDiff: 0, wantedKey: null },
      intents: [
        { name: '煞雾抽元', type: 'drain', dmg: 235, hits: 1, apply: 'poison', drain: 16, vfx: 'soul', dao: 'poison', color: '#9cc4bd', guImg: `${ART}/gu_specimens/gu_love_parting_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '尸煞厚障', type: 'shield', dmg: 165, hits: 1, shield: 235, vfx: 'jade', dao: 'zombie', color: '#c8bfb0', guImg: `${ART}/gu_specimens/gu_hairy_zombie_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '蓄势 · 阴尸噬魂', type: 'charge', dmg: 465, hits: 1, charge: true, apply: 'curse', vfx: 'soul', dao: 'zombie', color: '#9cc4bd', cutInDesc: '阴尸毒煞骤聚 · 走位避煞雾或 [Q]/右键破招打断', guImg: `${ART}/gu_specimens/gu_hairy_zombie_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png` },
      ],
      stones: 155, merit: 38, lootItem: 'bone_jar', lootGu: 'hairy_zombie',
    },
    wild_chainsaw: {
      id: 'wild_chainsaw', name: '野生三转 · 锯齿金蜈', title: '三转金道虫王', rank: 3, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_underground_stone_forest_v01.png`, stageName: '花酒三层 · 金蜈洞窟',
      hp: 3050, poise: 10, ess: 92, essRegen: 38, aiArchetype: 'berserk_shredder', surgeAt: 0, meleeAll: true,
      tacticHint: '移速极快且狂锯高频追击：善用雷翼/隐鳞 [Space] 闪避拉开身位，抓其冲锋空档 [Q] 反噬',
      img: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`,
      damagedImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`,
      damagedLine: '“嗡——！！野生锯齿金蜈双排银齿狂速旋转，金光裂石扑来！”',
      intents: [
        { name: '双齿狂撕', type: 'multi', dmg: 148, hits: 2, apply: 'bleed', vfx: 'moon', dao: 'metal', color: '#e0b050', melee: true, guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '金壳蜷守', type: 'shield', dmg: 175, hits: 1, shield: 250, vfx: 'jade', dao: 'defense', color: '#d8b464', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '蓄势 · 狂锯裂甲', type: 'charge', dmg: 495, hits: 1, charge: true, apply: 'bleed', vfx: 'pillar', dao: 'metal', color: '#f0c45c', cutInDesc: '锯齿金蜈狂锯裂甲 · 算准韧性破防打断', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
      ],
      stones: 165, merit: 0, lootItem: 'iron_ore', lootGu: 'chainsaw',
    },
    tie_ruonan: {
      id: 'tie_ruonan', name: '铁若男', title: '三转铁家神捕', rank: 3, tier: 3, audioTier: 3, isCultivator: true,
      stage: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`, stageName: '古道石关 · 铁血缉凶',
      hp: 3180, poise: 10, ess: 96, essRegen: 40, aiArchetype: 'enforcer_seal', surgeAt: 0,
      tacticHint: '半血展开铁血合围阵：留 [Space] 穿出拘链与合围缺口，抓重斩红墨 [Q]/右键破招反打',
      img: `${ART}/portraits/portrait_tie_ruonan_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_tie_ruonan_unmasked_v01.png`,
      damagedLine: '“魔头休走！纵使铁面碎裂，今日必将你缉拿归案！”',
      sceneCtx: { kind: 'public_authority', where: '青茅古道石关 · 铁家卫队环伺', backing: '五转神捕铁血冷千金（南疆顶级正道靠山）', pursuerRank: 3, pursuitDiff: 72, wantedKey: 'tie' },
      intents: [
        { name: '玄铁拘链', type: 'seal', dmg: 260, hits: 1, seal: true, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '铁卫镇盾', type: 'shield', dmg: 195, hits: 1, shield: 265, vfx: 'jade', dao: 'rule', color: '#b8c8cc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '蓄势 · 铁血镇魔斩', type: 'charge', dmg: 510, hits: 1, charge: true, apply: 'bleed', vfx: 'pillar', dao: 'rule', color: '#d95547', cutInDesc: '玄铁正气镇压 · 闪避缺口或 [Q]/右键破招打断', guImg: `${ART}/gu_specimens/gu_all_out_effort_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
      ],
      stones: 180, merit: 0, lootItem: 'iron_token', lootItem2: 'iron_ore',
    },
    wolf_king: {
      id: 'wolf_king', name: '雷冠头狼', title: '三转万兽王', rank: 3, tier: 1, audioTier: 2, isCultivator: false, uniqueBoss: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '伯渊山窟 · 雷冠狼潮',
      hp: 3300, poise: 10, ess: 96, essRegen: 40, aiArchetype: 'pack_frenzy', surgeAt: 0, meleeAll: true,
      tacticHint: '先清首波豪电狼再战雷冠头狼：狂雷扑杀红墨极快，留 [Space] 闪避并趁硬直灌满杀招',
      img: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedImg: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedLine: '（电冠炸裂紫芒，万狼齐啸震动山谷）',
      intents: [
        { name: '狂雷双扑', type: 'multi', dmg: 162, hits: 2, apply: 'bleed', vfx: 'thunder', dao: 'thunder', color: '#e5b857', melee: true, guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
        { name: '雷爪撕裂', type: 'strike', dmg: 285, hits: 1, vfx: 'blood', dao: 'strength', color: '#cf483b', melee: true, guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '蓄势 · 雷冠万狼嚎', type: 'charge', dmg: 525, hits: 1, charge: true, apply: 'curse', vfx: 'pillar', dao: 'thunder', color: '#f0ca68', cutInDesc: '雷冠万狼齐啸 · 击破 10 格韧性打断绝杀', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
      ],
      stones: 180, merit: 65, lootItem: 'wolf_eye', lootGu: 'thunder_wings',
    },
    bai_ningbing_mid: {
      id: 'bai_ningbing_mid', name: '白凝冰', title: '独臂三转 · 寒霜奇才', rank: 3, tier: 3, audioTier: 3, isCultivator: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '狼潮孤崖 · 二战白凝冰',
      hp: 3380, poise: 10, ess: 98, essRegen: 40, aiArchetype: 'frost_ten_extreme', surgeAt: 0,
      tacticHint: '半血展开北冥螺旋冰幕：顺着弹幕缝隙匀速绕行，切忌乱冲，破招眩晕时开 [R] 杀招',
      img: PORTRAIT_ASSETS.baiMale,
      damagedImg: PORTRAIT_ASSETS.baiFury,
      damagedLine: '“有点意思。古月方源，区区三转初阶竟能撑到这一步。”',
      intents: [
        { name: '寒霜斜斩', type: 'frost', dmg: 275, hits: 1, apply: 'frost', vfx: 'ice', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '冰肌寒甲', type: 'shield', dmg: 205, hits: 1, shield: 280, vfx: 'jade', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '蓄势 · 霜妖断空爆', type: 'charge', dmg: 535, hits: 1, charge: true, apply: 'frost', vfx: 'ice', dao: 'ice', color: '#d0f2f7', cutIn: `${ART}/events/event_blood_frost_showdown_v01.png`, cutInDesc: '霜潮席卷孤崖 · 走位避冰幕或 [Q]/右键破招打断', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
      ],
      stones: 195, merit: 55, lootItem: 'ice_lotus',
    },
    first_gen_guyue: {
      id: 'first_gen_guyue', name: '古月一代老祖', title: '五转 · 血鬼飞僵（铁索残躯）', rank: 5, tier: 2, audioTier: 3,
      isCultivator: true, isBloodSkullBoss: true,
      stage: `${ART}/story_bgs/bg_blood_spring_crypt_v01.png`, stageName: '血幕天华 · 周旋五转血僵',
      hp: 3850, poise: 11, ess: 110, essRegen: 46, aiArchetype: 'blood_sovereign', surgeAt: 0.45,
      tacticHint: '半血掀起血海风暴且血蝠会吸元回血：侧移避开血浪红墨，备足 [E] 碎元石并在破招眩晕时倾泻 [R]',
      img: `${ART}/portraits/portrait_first_gen_guyue_v01.png`,
      damagedImg: `${ART}/portraits/portrait_first_gen_guyue_v01.png`,
      damagedLine: '“不肖逆孙，趁镇魔铁索锁身，还敢觊觎老祖的血颅蛊？”',
      intents: [
        { name: '刀翅血蝠', type: 'leech', dmg: 295, hits: 1, leech: 0.25, apply: 'bleed', vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
        { name: '血鬼尸甲', type: 'shield', dmg: 215, hits: 1, shield: 295, vfx: 'jade', dao: 'blood', color: '#a6342a', guImg: `${ART}/gu_specimens/gu_hairy_zombie_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
        { name: '蓄势 · 血河狂蟒爆', type: 'charge', dmg: 565, hits: 1, charge: true, apply: 'bleed', vfx: 'blood', dao: 'blood', color: '#d95547', cutIn: `${ART}/events/event_blood_skull_refinement_v01.png`, cutInDesc: '五转血煞破盾镇压 · 闪避红墨或 [Q]/右键破招打断', guImg: `${ART}/gu_specimens/gu_blood_skull_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
      ],
      stones: 240, merit: 0, lootItem: 'blood_vial', lootGu: 'blood_skull',
    },
    bai_ningbing: {
      id: 'bai_ningbing', name: '白凝冰', title: '三转巅峰 · 北冥冰魄', rank: 3, tier: 3, audioTier: 4,
      isCultivator: true, isFinalBoss: true,
      stage: `${ART}/story_bgs/bg_three_clans_arena_v01.png`, stageName: '三族大比 · 决战白相仙蛇',
      hp: 4350, poise: 11, ess: 112, essRegen: 46, aiArchetype: 'frost_ten_extreme', surgeAt: 0.48,
      tacticHint: '半血释放北冥螺旋冰幕！顺缝走位避寒弹、留 [Space] 闪避冰爆，抓蓄势空档 [Q] 破招配 [R] 杀招决胜',
      img: PORTRAIT_ASSETS.baiMale,
      damagedImg: PORTRAIT_ASSETS.baiFury,
      damagedLine: '“这才像话。生死搏杀才够尽兴，白相仙蛇，冻裂这青茅山吧。”',
      intents: [
        { name: '白相寒霜', type: 'frost', dmg: 310, hits: 1, apply: 'frost', vfx: 'ice', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '冰肌玉骨', type: 'shield', dmg: 225, hits: 1, shield: 315, vfx: 'jade', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '蓄势 · 北冥冰魄绝爆', type: 'charge', dmg: 590, hits: 1, charge: true, apply: 'frost', vfx: 'ice', dao: 'ice', color: '#d0f2f7', cutIn: `${ART}/events/event_blood_frost_showdown_v01.png`, cutInDesc: '北冥寒霜倾山而下 · 走位避冰幕或 [Q]/右键破招打断', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
      ],
      stones: 260, merit: 100, lootItem: 'ice_lotus',
    },
  };

  /* 不可枚举旧别名代理：零污染 Object.keys(ENEMIES)，同时防止旧档/旧逻辑空指针 */
  Object.entries(LEGACY_ENEMY_MAP).forEach(([alias, canonical]) => {
    if (!Object.prototype.hasOwnProperty.call(ENEMIES, alias)) {
      Object.defineProperty(ENEMIES, alias, {
        get: () => ENEMIES[canonical],
        enumerable: false,
        configurable: true,
      });
    }
  });

  function resolveEnemy(enemyId) {
    const canon = LEGACY_ENEMY_MAP[enemyId] || enemyId;
    return ENEMIES[canon] || null;
  }

  /* ==================== 16 幕动态沙盘支线（100% 2A 合规 + 防泄底） ==================== */
  const EVENTS = {
    market_bully_clash: {
      id: 'market_bully_clash', title: '青茅西街 · 当街强抢', tag: '市井风波 · 官势恶少',
      img: `${ART}/events/event_tavern_boar_clue_v01.png`,
      body: '青茅西街人声嘈杂，石板缝里飘着晒药草与烤山芋的气味。一声哭喊陡然压过叫卖声。\n\n锦袍青年一脚踹翻竹药篓，月兰嫩草滚进泥水。他拽着药农少女手腕，靴底踩在老汉手背上大笑：“看上你家闺女和这筐草，是赏你们凡人贱命脸面！我爹是古月药堂执事家老，西街谁敢管我古月霸？”\n\n四周商贩和散修纷纷低头退开半步。你端着粗瓷茶碗立在茶棚影里，指节轻轻一叩碗沿。',
      choices: [
        { title: '拔蛊踏前，当街教训恶少', desc: '', seal: '出头', combat: 'market_bully', verdict: '人群散开一圈。古月霸冷笑踢开药篓，催动蛊虫迎面扑来，长街目光齐齐落到你身上。' },
        { title: '袖手旁观，顺手捡走散药', desc: '', seal: '漠然', effect: { addItem: 'wild_herb', stones: 25, infamy: 6, flag: 'did_market_bully' }, verdict: '凡人的哭喊与你无干。你搁下茶碗，顺手捡起滚进暗处的灵芝与几块散碎元石，没入人流。' },
      ],
    },
    academy_midterm_bet: {
      id: 'academy_midterm_bet', title: '学堂考核前夜 · 暗设盘口', tag: '学堂风波 · 暗设盘口',
      img: `${ART}/story_bgs/bg_guyue_rainy_inner_room_v01.png`,
      body: '考核前夜，冷雨掠过族学廊檐。演武坪外偏院烛火低垂，几个古月漠北的跟班围着湿木案摆起了暗盘。案上元石几乎全压在甲等方正头上，你这个丙等四成四能出头的赔率，被起哄抬到了一赔五。\n\n“丙等下资撑完两轮就烧高香了，谁押他谁犯傻。”你倚在竹栏影里听着哄笑，嘴角微勾。这群温室雏鸟，至今还拿资质高下算生死。',
      choices: [
        { title: '暗押自己，上场横扫盘口', desc: '', seal: '破盘', effect: { stones: 85, merit: 25, flag: 'did_midterm_bet' }, verdict: '次日演武场上，你拳脚配青月刃连克强手。散场后从几名脸色发白的跟班手里拎走整袋赔付元石，满院鸦雀无声。' },
        { title: '藏拙抬赔，末轮通吃私房', desc: '', seal: '老千', effect: { stones: 115, infamy: 8, flag: 'did_midterm_bet' }, verdict: '前两轮你故意露破绽，诱得阔少们红着眼加注压上全部月例，末轮利落翻盘通吃。愿赌服输，他们只能往肚里咽。' },
        { title: '弃盘不理，闭门温养空窍', desc: '', seal: '潜修', effect: { wall: 14, infamy: -6, flag: 'did_midterm_bet' }, verdict: '少年争胜不过浮云。你趁全学堂心思浮动，静室闭门吐纳，空窍真元又厚实了一分。' },
      ],
    },
    gu_feeding_harvest: {
      id: 'gu_feeding_harvest', title: '古月药库 · 养蛊精料', tag: '药库新货 · 群蛊饲材',
      img: `${ART}/events/event_tavern_boar_clue_v01.png`,
      body: '养蛊、用蛊、炼蛊，是南疆蛊师立身三要。月光蛊食月兰花瓣与知心草，酒虫嗜青竹陈酿糟，白豕蛊吃野猪精肉，玉皮蛊磨碎玉珠。暮色落定，古月药库偏院刚卸下一批未及入册的新货，杉木箱湿漉漉码在竹墙下，草香混着酒气透进夜风。',
      choices: [
        { title: '买下精料，饱饲空窍群蛊', desc: '', reqStones: 30, seal: '养蛊', effect: { stones: -30, feedBuff: 0.10, addItem: 'zhixin_grass', addItem2: 'bamboo_mash', wall: 10, fullHeal: true, flag: 'did_gu_feeding' }, verdict: '你挑出上乘知心草与青竹陈酿糟带回静室。群蛊饱食灵光大盛，还余下两份精料留作后备。' },
        { title: '子夜潜库，偷取炼材食料', desc: '', seal: '窃材', effect: { addItem: 'calm_incense', addItem2: 'boar_meat', infamy: 10, flag: 'did_gu_feeding' }, verdict: '换岗那半柱香空当，你翻过药库高窗，只取稳蛊香与鲜肉食料便抽身退走，青砖上未留半个湿脚印。' },
      ],
    },
    flower_mural_study: {
      id: 'flower_mural_study', title: '花酒暗窟 · 研读残壁手记', tag: '秘窟残壁 · 炼道手记',
      img: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`,
      body: '夜深人静，你执火折重返花酒二层石窟。火苗舔着青苔石壁，花酒行者临死以指骨刻下的数十行炼道批注浮现出来。字迹狂放怨毒，落在老练的炼蛊宗师眼里，却处处暗合白玉、四味酒虫与隐鳞的合炼门道。\n\n石案阴影角还有几道极细的石榫缝，指节轻叩传出空响，像是当年仓促封存硬材的暗格。',
      choices: [
        { title: '默记残壁批注，采走灵芝', desc: '', seal: '悟道', effect: { wall: 16, addItem: 'wild_herb', stones: 35, flag: 'did_flower_mural' }, verdict: '百年魔道先辈的血泪批注与旧日阅历互相印证，你心念豁通，空窍真元随之冲刷窍壁，顺手摘走窟壁灵芝与石缝元石。' },
        { title: '撬开石案暗格，专取硬材', desc: '', seal: '掘金', effect: { addItem: 'iron_ore', addItem2: 'calm_incense', flag: 'did_flower_mural' }, verdict: '寒刃顺缝一撬，锈蚀机括咔哒弹开。尘封油纸包里整整齐齐码着玄铁沉矿与稳蛊安神香，正是高转合炼紧俏的硬货。' },
      ],
    },
    caravan_night_recipe: {
      id: 'caravan_night_recipe', title: '商队夜市 · 识破废纸古材', tag: '夜市散摊 · 废石识宝',
      img: `${ART}/story_bgs/bg_caravan_camp_night_v01.png`,
      body: '贾家商队外围灯火渐稀，收摊前的杂货摊冷清下来。一名风霜游商缩着脖子收拾货担，脚边堆着一捆油泥残纸和几块黑沉怪石，当废铁矿渣贱卖换酒钱。\n\n你蹲下身指腹一摩石棱。这哪是废矿，分明是南疆深脉罕见的玄铁沉矿；油纸夹层里还藏着合炼血月蛊与棕熊本力蛊的精材。\n\n不远处，两名白家锦衣子弟正摇着折扇踱步过来。',
      choices: [
        { title: '不动声色，整捆买断废料', desc: '', reqStones: 40, seal: '捡漏', effect: { stones: -40, addItem: 'iron_ore', addItem2: 'calm_incense', addItem3: 'blood_vial', flag: 'did_caravan_recipe' }, verdict: '游商掂着四十块元石暗笑你买了堆破烂。你转身入巷拆开油纸，玄铁沉矿、稳蛊香与血玉精血瓶静静躺在里头。' },
        { title: '编个古矿名头，高价坑给白家', desc: '', seal: '倒手', effect: { stones: 95, infamy: 8, flag: 'did_caravan_recipe' }, verdict: '你三言两语把普通黑铁碴吹成秘藏玄金，引得路过的白家阔少抢着高价接盘。人刚走远，近百元石已落进你袖袋。' },
      ],
    },
    xiong_pit_wager: {
      id: 'xiong_pit_wager', title: '熊家黑坊 · 暗庄斗蛊坛', tag: '黑市博弈 · 地下斗坛',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '穿过潮湿石阶，熊家黑坊最深处的斗蛊坛里旱烟混着血腥味呛鼻。锈铁笼中两只二转力道蛊撞得甲壳火星四溅，横肉管事扯着嗓子喊悬殊赔率，袖口却朝那只体小的冷门劣虫弹去一缕无色寒痹毒。\n\n你倚在油腻暗柱旁冷笑。蠢货庄家认错了药性，这味寒痹毒三息后非但不麻筋骨，反会激出兽虫狂性。待会儿被咬断头的，只会是庄家捧的热门蛊。',
      choices: [
        { title: '反押冷门劣虫，坐等爆冷', desc: '', seal: '洞烛', effect: { stones: 105, addItem: 'bone_jar', flag: 'did_xiong_wager' }, verdict: '果不出三息，冷门劣虫复眼发红，扑上去咬碎热门蛊胸甲。满场骂声里，黑庄管事脸色铁青，只能按规矩赔出百余元石与一罐阴尸煞露。' },
        { title: '散场截杀庄家，黑吃黑', desc: '', seal: '黑手', effect: { addItem: 'bronze_relic', infamy: 14, flag: 'did_xiong_wager' }, verdict: '散场后暗巷无人，你自石阶阴影暴起一击毙命，抹净血迹。摸尸搜出的竟是一枚连庄家都舍不得动的青铜舍利蛊。' },
      ],
    },
    bai_outpost_scout: {
      id: 'bai_outpost_scout', title: '白家前哨 · 窥探十绝冰气', tag: '夜探白家 · 冰气异兆',
      img: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`,
      body: '寒夜无月，霜风割面。你敛息潜至白家寨北麓竹楼外，只见明暗哨卫比往日多出数倍，几名白家三转家老进出廊庑时神色惶恐。一阵幽蓝寒雾从后院窗缝溢出来，檐下十余株碗口粗的青竹咔嚓脆响，转眼冻成冰柱。\n\n北冥冰魄体已经滑向失控临界。寒雾吐纳之间，白凝冰每次催动冰魄真元起手时的半息滞涩，正赤裸裸露在霜风里。',
      choices: [
        { title: '冒寒记下起手死角，采走冰莲', desc: '', seal: '破绽', effect: { addItem: 'ice_lotus', flags: ['scouted_bai', 'bai_saw_flaw'] }, verdict: '你顶着几乎冻裂皮肉的寒气，把北冥冰魄起手运元的半息死角刻进心里，顺手摘走墙根寒玉冰莲。' },
        { title: '暗投假信，挑起白熊两寨火并', desc: '', seal: '离间', effect: { stones: 95, addItem: 'blood_vial', infamy: 10, flags: ['scouted_bai', 'bai_provoked_war'] }, verdict: '两封字迹仿得逼真的挑衅密信掷入竹林，不出半个时辰白熊巡逻队便在山涧动起手来。你坐看收尾，从容捡走散落元石与精血瓶。' },
      ],
    },
    xiong_blood_secret: {
      id: 'xiong_blood_secret', title: '青茅暗秘 · 残破地脉卷', tag: '青茅暗秘 · 地脉残卷',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '熊家黑坊最偏僻的旧书摊角落里，油灯如豆。你从一摞霉书里抽出一页焦黄古卷，边角已被蠹虫啃残，捏在手里却透着一股与青茅灵泉相似的温热。上面用古南疆密文零碎勾着古月山腹的百年地脉异温与地下阵眼，卷尾落款和核心图样却被人一刀刮成焦黑空白。',
      choices: [
        { title: '买断残卷精血，转身焚毁', desc: '', reqStones: 45, seal: '秘录', effect: { stones: -45, infamy: 6, addItem: 'blood_vial', bloodClue: 'record' }, verdict: '你付清元石带走残卷与精血瓶，拐入无人暗巷一把火烧成灰。山腹底下的隐秘，多一人知道便多一分变数。' },
        { title: '默记脉络走向，暗巷灭口', desc: '', seal: '黑手', effect: { stones: 35, infamy: 14, bloodClue: 'record' }, verdict: '密文与地脉节点已一字不差记牢。暗巷寒光一闪，摊主未及出声便软倒在地，唯有死人守得住口风。' },
      ],
    },
    clan_blood_key: {
      id: 'clan_blood_key', title: '宗祠禁阁 · 阴荒祖训残帛', tag: '宗祠禁阁 · 阴荒残帛',
      img: `${ART}/story_bgs/bg_guyue_ancestral_hall_v01.png`,
      body: '狼潮压境，警钟彻夜不停，古月宗祠守卫全被抽上了寨墙。穿堂风吹得长明灯明灭不定，百余座漆黑先祖木牌静立在香烟之后。\n\n你绕到初代祖师牌位后，指尖按下一处积满香灰的暗榫。石壁无声滑开寸许，里头卧着一卷暗金丝帛，八字墨迹冰冷：“古月阴荒，天下惊惶。”\n\n帛尾一道诡秘暗纹直指灵泉深处，脚下青砖隐隐传来沉闷脉动。',
      choices: [
        { title: '默记祖训暗纹，合拢暗格', desc: '', seal: '窥秘', effect: { infamy: 8, bloodClue: 'key' }, verdict: '初代遗训与灵泉暗纹已印入识海。古月氏百年前封存的旧账绝非寻常正道家事，早一步摸清底细，变局来时才好落子。' },
        { title: '推回石榫，不留痕迹退出', desc: '', seal: '克制', effect: { infamy: -6 }, verdict: '你盯着暗金丝帛片刻，缓缓推回石榫。青茅山暗流太深，与其急着探火，不如先夯实自身修为。' },
      ],
    },
    clan_attitude_shift: {
      id: 'clan_attitude_shift', title: '古月族街 · 世态冷暖', tag: '寨内众生 · 族人眼色',
      img: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`,
      body: '午后薄雾罩着古月族街，青竹茶棚里坐着几名议论例俸的旁系族兄和古月冻土手下的管事。见你走过竹帘，几人神色各异地压低了声音。青茅山最灵敏的从来不是巡山暗哨，而是这群察言观色的嘴脸，茶碗磕碰之间，既透着试探你底细的客套，也漏出几房暗吞战备元石的风声。',
      choices: [
        { title: '端起架子敲打，收下礼敬', desc: '', seal: '立势', effect: { stones: 65, merit: 22, flag: 'did_clan_attitude' }, verdict: '你只淡淡提了提修为与商路，那群见风使舵的族人立刻赔笑奉上孝敬元石，还在族堂给你记了一笔体面人情。' },
        { title: '套出私吞暗账，暗巷敲诈', desc: '', seal: '挟制', effect: { stones: 95, addItem: 'calm_incense', infamy: 10, flag: 'did_clan_attitude' }, verdict: '几句半真半假的试探便叫药库管事露了马脚。散席后他在暗巷塞来近百元石与稳蛊香，只求你烂在肚里。' },
        { title: '拂袖离去，懒理凡俗奉承', desc: '', seal: '孤行', effect: { wall: 15, infamy: -4, flag: 'did_clan_attitude' }, verdict: '昔日轻贱与今日奉承，骨子里都是弱者攀附的把戏。你一字未留抽身而去，心境清静，真元又凝实一层。' },
      ],
    },
    street_gratitude_whisper: {
      id: 'street_gratitude_whisper', title: '青茅西街 · 药农暗报', tag: '市井回响 · 药农暗报',
      img: `${ART}/events/event_tavern_boar_clue_v01.png`,
      body: '暮雨初歇，西街僻静药巷里探出一道佝偻身影，正是当日险遭古月霸欺凌的老药农父女。\n\n老汉四下张望两眼，忙把你让进堆满干草的后院，抖着手捧出油纸包和半张炭笔巷道图。\n\n“恩公莫怪多事。药堂执事家的狗腿子近来总在西街打转。这是闺女冒雨采的野灵芝，还有小老儿记下的暗哨换岗空当和药堂私卖账头，只盼替恩公挡一分灾。”',
      choices: [
        { title: '收下灵芝草图，掷石安抚', desc: '', reqStones: 15, seal: '施恩', effect: { stones: -15, addItem: 'wild_herb', wall: 12, praise: 1, fullHeal: true, flag: 'did_street_gratitude' }, verdict: '几块微末碎石，换得父女二人甘心作你西街耳目。服药调息后气血尽复，你在底层街坊间也有了几分好名声。' },
        { title: '凭私药账头，夜敲药堂执事', desc: '', seal: '反噬', effect: { stones: 110, addItem: 'blood_vial', infamy: 12, flag: 'did_street_gratitude' }, verdict: '送上门的把柄不用白不用。子夜匿名信钉上门框，天未亮那老家伙便托人把重金和血玉瓶送到了暗桩。' },
        { title: '只取草药，冷声劝其速离', desc: '', seal: '清冷', effect: { addItem: 'wild_herb', wall: 10, infamy: -6, flag: 'did_street_gratitude' }, verdict: '你面无表情收起灵芝，只抛下一句“山寨将乱，早作打算”便没入雨雾，免得一双凡人坏你行踪。' },
      ],
    },
    bai_gate_friction: {
      id: 'bai_gate_friction', title: '白家寨门 · 截矿争锋', tag: '三寨冲突 · 石桥截矿',
      img: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`,
      body: '青茅北麓寒雾翻涌，白家寨外石桥口一片喧嚷。一队白家巡逻蛊师横枪拦住几辆满载黑矿的骡车，为首执事踢翻车辕冷笑：“北坡矿脉本归我白家，古月氏守着残泉拾人牙慧，也配分铁矿？连车带矿，统统扣回寨去。”\n\n古月杂役和凡人矿工被寒气压得不敢动弹。你负手立在桥畔竹坡上，把三寨箭在弦上的火药味尽收眼底。',
      choices: [
        { title: '亮明身份逼退，截留玄铁矿', desc: '', seal: '争锋', effect: { addItem: 'iron_ore', stones: 45, merit: 32, flag: 'did_bai_gate_friction' }, verdict: '你踏上石桥冷声援引三寨旧约，白家执事忌惮此刻全面开战，只得咬牙撤退。杂役千恩万谢呈上矿税，你顺手挑走品相最好的玄铁沉矿。' },
        { title: '弹石惊马放火，趁乱摸血材', desc: '', seal: '搅局', effect: { addItem: 'blood_vial', stones: 85, infamy: 12, flag: 'did_bai_gate_friction' }, verdict: '受惊骡马撞散寒霜阵脚，两拨人推搡成一团。你借烟尘掠过车尾，顺走白家执事随身血玉瓶与整袋矿银。' },
        { title: '暗记结阵破绽，指路救矿工', desc: '', seal: '观势', effect: { wall: 12, addItem: 'calm_incense', praise: 1, flag: 'did_bai_gate_friction' }, verdict: '你不沾意气之争，只冷静记下白家巡队结阵死角，顺手给矿工指了溪谷退路，换得老矿头悄悄奉上一匣防瘴安神香。' },
      ],
    },
    xiong_broker_deal: {
      id: 'xiong_broker_deal', title: '熊家黑坊 · 鬼面掮客', tag: '黑市交易 · 鬼面掮客',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '熊家黑坊地下暗阁低悬暗朱灯笼，一名戴半截青铜鬼面的枯瘦掮客独坐案后。案上并排摆着一只渗寒气的黑漆长匣，以及两封贴着古月与白家私印的暗账密函。\n\n鬼面下传出沙哑轻笑：“三寨的火药桶早堆满了，正道讲遮羞布，魔道讲活命粮。客官步稳眼毒，今夜是买炼蛊硬货，还是做笔无本的情报买卖？”',
      choices: [
        { title: '付石买断整匣尸血暗材', desc: '', reqStones: 55, seal: '买断', effect: { stones: -55, addItem: 'bone_jar', addItem2: 'blood_vial', addItem3: 'ancient_recipe', flag: 'did_xiong_broker' }, verdict: '掮客利落收石交匣。回到暗处掀开漆盖，阴尸煞露罐、血玉精血瓶与残破古蛊方齐齐卧在里面，赚得十足。' },
        { title: '抛出三寨巡防虚实换重酬', desc: '', seal: '倒卖', effect: { stones: 105, addItem: 'calm_incense', infamy: 14, flag: 'did_xiong_broker' }, verdict: '随口几条巡防换岗虚实便叫鬼面掮客眉开眼笑。对他这是走私命脉，对你不过是毫无留恋的贱货。' },
        { title: '佯作暗探点破销赃，反诈重礼', desc: '', seal: '诈财', effect: { stones: 70, addItem: 'clan_tally', merit: 25, flag: 'did_xiong_broker' }, verdict: '你冷笑着报出黑坊昨夜接赃的几笔正道失物，掮客疑心撞上外山暗探，立刻奉上元石与一枚来路干净的青铜虎符息事宁人。' },
      ],
    },
    tiepost_smuggler_net: {
      id: 'tiepost_smuggler_net', title: '古道石关 · 雾涧截货', tag: '关口暗流 · 雾涧截货',
      img: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`,
      body: '铁血冷携铁若男进驻古道后，石关昼夜封锁，山外盐铁与珍材断绝。黄昏浓雾起时，一队熊家走私客与散修企图绕关偷运禁材，被铁家暗哨撞破。玄铁弩箭破空齐射，几口商帮封条铁木箱滚落进山涧草丛。\n\n崖上是步步紧逼的铁家精锐，崖底是亡命散修与无人看管的奇材。乱局之下，正是肥场。',
      choices: [
        { title: '趁乱潜入雾涧，独吞奇材', desc: '', seal: '截货', effect: { addItem: 'iron_ore', addItem2: 'ice_lotus', infamy: 12, flag: 'did_tiepost_smuggler' }, verdict: '趁铁家弩箭压制走私客那十余息，你滑入浓雾涧底，劈开封条卷走玄铁沉矿与一株寒玉冰莲，转身隐入山林。' },
        { title: '放箭指明藏身处，领赏洗白', desc: '', seal: '借刀', effect: { stones: 80, merit: 35, infamy: -14, flag: 'did_tiepost_smuggler' }, verdict: '冷箭惊动铁家暗哨，走私散修很快被铁链锁走。守关铁卫见你助官缉私，照例拨下赏石并替你在卷宗记了一笔清白功绩。' },
        { title: '指点绕关兽径，收取带路费', desc: '', seal: '放行', effect: { stones: 90, addItem: 'bamboo_wine', praise: 1, flag: 'did_tiepost_smuggler' }, verdict: '走私散修带着大半货箱逃出生天，临别奉上重金与一葫芦南疆陈酿，青茅外寨散修圈里也渐渐传开了你的名头。' },
      ],
    },
    corpse_rogue_hunt: {
      id: 'corpse_rogue_hunt', title: '熊家暗阁 · 阴尸散人', tag: '黑市强敌 · 流亡尸修',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '熊家黑坊最深处的潮湿石室门帘半掩，浓烈尸臭混着冷药味扑面而来。案前灰袍尸修腰悬嘶嘶作响的毛僵蛊与剧毒囊袋，正是南疆几家正道悬赏的阴尸散人。他闻步回头，浑浊眼珠盯住你空窍气息：“桀桀，好鲜嫩的真元，送上门的药引老夫就不客气了。”',
      choices: [
        { title: '踏入石室，正面格杀夺蛊', desc: '', seal: '截杀', combat: 'corpse_elder', verdict: '石室铁门反手扣死，阴尸散人怪笑一声催动毛僵尸煞扑来，地下暗室立成斗法死地。' },
        { title: '退后半步，花石换毒煞暗材', desc: '', reqStones: 30, seal: '交易', effect: { stones: -30, addItem: 'bone_jar', flag: 'did_corpse_rogue' }, verdict: '阴尸散人掂掂元石，阴笑着抛来一罐阴尸煞露。魔道只认利益，不愿白耗气力也在情理之中。' },
      ],
    },
    wolf_medicine_extort: {
      id: 'wolf_medicine_extort', title: '漠府登门 · 敲诈古月漠尘', tag: '家老博弈 · 漠府旧账',
      img: `${ART}/story_bgs/bg_guyue_rainy_inner_room_v01.png`,
      body: '大狼潮余烟未散，铁家神捕车驾又已抵山，古月山寨内忧外患。你披着新晋三转家老黑袍，神色平静地踏进漠脉主院。\n\n堂上坐着的正是古月漠北亲爷爷、漠脉实权老家老古月漠尘。\n\n你未动一兵一卒，只将战时家老律条、漠脉往年克扣族产的旧账轻轻搁上紫檀茶案。古月漠尘枯瘦手背青筋直跳，却忌惮你三转家老身份与山中铁家眼线，不得不忍痛开库议价。',
      choices: [
        { title: '寸步不让，硬榨重金与生铁蛊', desc: '', seal: '狠榨', effect: { stones: 180, addItem: 'raw_iron_gu', addItem2: 'raw_iron_gu', infamy: 8, flag: 'did_extort_mochen' }, verdict: '古月漠尘咬紧牙关，令人捧出元石钱箱与两只煤球般的生铁蛊。催动宝莲的元石有了着落，修复锯齿金蜈断齿的专药也一并到手。' },
        { title: '留三分余地，取石取蛊取香', desc: '', seal: '分寸', effect: { stones: 120, addItem: 'raw_iron_gu', addItem2: 'calm_incense', merit: 15, flag: 'did_extort_mochen' }, verdict: '你点到即止，收下百二十元石、生铁蛊与安神香。古月漠尘满腹怨毒，面上却挑不出半点逾规的错处。' },
      ],
    },
  };

  /* ==================== 4 套 V3 回合流派共鸣 + 前世残招雏形 ==================== */
  const SYNERGIES = [
    {
      id: 'blood',
      name: '血道共鸣',
      short: '血道',
      passive: '对流血目标伤 +16% · 对流血目标攻击触发 9% 噬血',
      reqText: '战槽配齐 2 只血/金刃蛊（血月/锯齿金蜈/血颅），或血月配月芒',
      match: (set) => {
        const c = ['blood_moon', 'chainsaw', 'blood_skull'].filter((id) => set.has(id)).length;
        return c >= 2 || (set.has('blood_moon') && set.has('moon_blade')) || (set.has('blood_skull') && set.has('moonlight'));
      },
      km: {
        name: '血海残刃 · 饮血斩',
        shortName: '饮血斩',
        img: `${ART}/events/event_blood_skull_refinement_v01.png`,
        desc: '承前世五转血道霸主根底，催发漫天腥红血月蚀骨斩杀，高额饮血续命并附血蚀！',
        hits: 4,
        baseDmg: 205,
        poiseDmg: 2,
        vfx: 'blood',
        dao: 'blood',
        shieldGain: 42,
        leech: 0.18,
        apply: 'bleed',
      },
    },
    {
      id: 'strength',
      name: '力道共鸣',
      short: '力道',
      passive: '力道刚猛：双猪震拳范围与破架势 +30%，近身压制与打断极强',
      reqText: '战槽配齐 2 只力/硬甲蛊（白豕/黑豕/棕熊本力/天蓬）',
      match: (set) => ['white_boar', 'black_boar', 'bear_strength', 'canopy'].filter((id) => set.has(id)).length >= 2,
      km: {
        name: '残招 · 兽影撼岳拳',
        shortName: '兽影拳',
        img: `${ART}/killer_moves/km_myriad_self_v01.png`,
        desc: '激荡双猪熊力气血虚影重重轰落，大范围震碎架势并击退群敌！',
        hits: 4,
        baseDmg: 235,
        poiseDmg: 2,
        vfx: 'crack',
        dao: 'strength',
        shieldGain: 72,
      },
    },
    {
      id: 'ghost_poison',
      name: '幽毒尸魂',
      short: '毒魂',
      passive: '幽毒诡阵：攻击持续叠毒蚀血，[Q]/右键化作远程毒雾诡阵破招',
      reqText: '战槽配齐 2 只暗/毒/尸蛊（隐鳞/爱别离/影殇/毛僵）',
      match: (set) => ['stealth_scales', 'love_parting', 'shadow_wound', 'hairy_zombie'].filter((id) => set.has(id)).length >= 2,
      km: {
        name: '影殇毒尸阵',
        shortName: '毒尸阵',
        img: `${ART}/killer_moves/km_reverse_flow_seal_v01.png`,
        desc: '催动游僵毒煞与影殇阴雾结成毒阵，大范围叠毒并重创强敌！',
        hits: 4,
        baseDmg: 200,
        poiseDmg: 2,
        vfx: 'soul',
        dao: 'zombie',
        shieldGain: 64,
        apply: 'poison',
        apply2: 'curse',
      },
    },
    {
      id: 'thunder_moon',
      name: '雷月双绝',
      short: '雷月',
      passive: '雷月游走：雷翼疾闪大幅缩短闪避冷却（0.72秒），配合高速月刃全图风筝极稳',
      reqText: '战槽配齐雷翼蛊 ＋ 任意月/金刃蛊（月光/月芒/血月/锯齿金蜈）',
      match: (set) => set.has('thunder_wings') && ['moonlight', 'moon_blade', 'blood_moon', 'chainsaw'].some((id) => set.has(id)),
      km: {
        name: '残招 · 雷月指剑',
        shortName: '雷月剑',
        img: `${ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
        desc: '借雷翼与月刃凡蛊摹仿前世剑道残意，数重疾电月芒倾泻贯穿全屏！',
        hits: 5,
        baseDmg: 235,
        poiseDmg: 2,
        breakStealth: true,
        vfx: 'thunder',
        dao: 'thunder',
        shieldGain: 42,
      },
    },
  ];

  function resolveAllSynergies(equippedIds = [], rank = 2) {
    const normalized = (equippedIds || []).map((id) => LEGACY_GU_MAP[id] || id);
    const set = new Set(normalized.filter((id) => GU_DB[id] && !GU_DB[id].dormant));
    const scale = rank <= 1 ? 0.65 : rank === 2 ? 0.85 : rank >= 4 ? 1.25 : 1.08;
    return SYNERGIES.filter((s) => s.match(set)).map((found) => {
      const totalDmg = Math.round(found.km.baseDmg * scale);
      return {
        id: found.id,
        name: found.name,
        short: found.short,
        passive: found.passive,
        reqText: found.reqText,
        km: {
          ...found.km,
          totalDmg,
          mult: Math.round(totalDmg / Math.max(1, found.km.hits || 1)),
        },
      };
    });
  }

  function resolveSynergy(equippedIds = [], rank = 2, preferredId = null) {
    const all = resolveAllSynergies(equippedIds, rank);
    if (!all.length) return null;
    const pref = preferredId === 'bone_soul' ? 'ghost_poison' : preferredId;
    if (pref) {
      const picked = all.find((s) => s.id === pref);
      if (picked) return picked;
    }
    return all[0];
  }

  /* ==================== 无封顶阶梯养蛊日耗 + 超载税 + 食料抵扣 + 天元宝莲 ==================== */
  function calcGuUpkeepDetail(gameStateOrBag) {
    const isArray = Array.isArray(gameStateOrBag);
    const G = isArray ? { guBag: gameStateOrBag } : (gameStateOrBag || {});
    const bag = (G.guBag || []).map((id) => LEGACY_GU_MAP[id] || id);
    const foodBuffer = G.foodBuffer || {};
    const PER_RANK = { 1: 2, 2: 4, 3: 8, 4: 14 };

    let raw = 0;
    let activeCount = 0;
    let saved = 0;
    const usedFoodKeys = new Set();
    const breakdown = [];
    let hasLotus = Boolean((G.flags && (G.flags.has_heavenly_lotus || G.flags.got_heavenly_lotus)) || bag.includes('heavenly_lotus'));

    bag.forEach((id) => {
      if (id === 'heavenly_lotus') {
        hasLotus = true;
        return;
      }
      const gu = GU_DB[id];
      if (!gu || gu.dormant || gu.upkeepFree) return;
      const base = PER_RANK[gu.rank] || 2;
      raw += base;
      activeCount += 1;
      let offset = 0;
      if (gu.foodKey && (foodBuffer[gu.foodKey] || 0) > 0) {
        if (gu.foodMode === 'full') offset = base;
        else if (gu.foodMode === 'half') offset = Math.floor(base * 0.5);
        else if (gu.foodMode === 'flat4') offset = Math.min(base, 4);
        if (offset > 0) {
          saved += offset;
          usedFoodKeys.add(gu.foodKey);
        }
      }
      breakdown.push({ id, name: gu.name, rank: gu.rank, base, saved: offset, net: Math.max(0, base - offset), foodKey: gu.foodKey || null });
    });

    const overload = Math.max(0, activeCount - 5) * 2;
    const lotusOffset = hasLotus ? 6 : 0;
    const finalCost = Math.max(0, raw + overload - saved - lotusOffset);

    return {
      raw,
      overload,
      saved,
      lotusOffset,
      finalCost,
      activeCount,
      usedFoodKeys: Array.from(usedFoodKeys),
      breakdown,
      valueOf() { return this.finalCost; },
      toString() { return String(this.finalCost); },
    };
  }

  /* 传数组（旧 app.js 兼容）直接返回数字；传 G 对象（v2.0 新契约）返回完整明细对象 */
  function calcGuUpkeep(gameStateOrBag) {
    const detail = calcGuUpkeepDetail(gameStateOrBag);
    if (Array.isArray(gameStateOrBag)) return detail.finalCost;
    return detail;
  }

  /* ==================== 脱逃检定算法重构（防 1 血空元白嫖 + 预留地形接口） ==================== */
  const ESCAPE_GU = {
    thunder_wings: { name: '雷翼蛊', bonus: 28, move: '双翼雷光暴起、踏电掠空' },
    stealth_scales: { name: '隐鳞蛊', bonus: 24, move: '鳞影敛息、悄然没入暗影' },
    canopy: { name: '天蓬蛊', bonus: 14, move: '白玉虚甲硬撼流刃、悍然破口' },
    bear_strength: { name: '棕熊本力蛊', bonus: 10, move: '巨熊蛮力撞翻前排拦截' },
    white_jade: { name: '白玉蛊', bonus: 9, move: '白玉皮膜硬抗流刃断后' },
    shadow_wound: { name: '影殇蛊', bonus: 8, move: '影锁反震惊退合围哨兵' },
    jade_skin: { name: '玉皮蛊', bonus: 7, move: '青玉皮膜护身破开缺口' },
    black_boar: { name: '黑豕蛊', bonus: 6, move: '悍猪冲撞顶开追兵阵脚' },
    white_boar: { name: '白豕蛊', bonus: 6, move: '蛮力撞开人群缺口' },
  };

  function calcEscapeCapability(gameState, combatRes = {}, ctx = null) {
    const maxHp = combatRes.heroMaxHp || (gameState && gameState.maxHp) || 320;
    const hp = typeof combatRes.heroHp === 'number' ? combatRes.heroHp : ((gameState && gameState.hp) || maxHp);
    const rkDef = RANKS[(gameState && gameState.rank) || 1] || RANKS[1];
    const aptDef = APTITUDES[(gameState && gameState.apt) || 'C'] || APTITUDES.C;
    const fallbackMaxEss = Math.round(rkDef.maxEss * (aptDef.essMult || 1));
    const maxEss = combatRes.heroMaxEss || fallbackMaxEss;
    const ess = typeof combatRes.heroEss === 'number' ? combatRes.heroEss : Math.round(maxEss * 0.45);
    const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const essRatio = Math.max(0, Math.min(1, ess / Math.max(1, maxEss)));

    const hpPts = Math.round(hpRatio * 30);
    const essPts = Math.round(essRatio * 26);

    const eqSet = new Set(((gameState && gameState.equippedGu) || []).map((id) => LEGACY_GU_MAP[id] || id));
    const bagSet = new Set(((gameState && gameState.guBag) || []).map((id) => LEGACY_GU_MAP[id] || id));
    const candidates = [];
    Object.entries(ESCAPE_GU).forEach(([id, info]) => {
      if (bagSet.has(id)) {
        const equipped = eqSet.has(id);
        const effScore = Math.round(info.bonus * (equipped ? 1.0 : 0.25));
        candidates.push({ id, ...info, equipped, effScore });
      }
    });
    candidates.sort((a, b) => b.effScore - a.effScore);
    const best1 = candidates[0] ? candidates[0].effScore : 0;
    const best2 = candidates[1] ? candidates[1].effScore : 0;
    const moveBonus = Math.min(36, best1 + Math.round(best2 * 0.45));

    const pursuerRank = (ctx && typeof ctx.pursuerRank === 'number') ? ctx.pursuerRank : 2;
    const rankDeltaPts = Math.max(-12, Math.min(16, (((gameState && gameState.rank) || 1) - pursuerRank) * 8));
    const allowStreetCover = !ctx || ctx.kind === 'street_official_son' || ctx.kind === 'clan_arena' || ctx.streetCover;
    const praiseBonus = allowStreetCover ? Math.min(12, ((gameState && gameState.publicPraise) || 0) * 5) : 0;

    const hungerDays = (gameState && typeof gameState.hungerDays === 'number')
      ? gameState.hungerDays
      : ((gameState && gameState.guHungry) ? 1 : 0);
    const hungerPen = [0, -8, -16, -24][Math.min(3, Math.max(0, hungerDays))];
    const exhaustPen = (hpRatio < 0.15 || essRatio < 0.10) ? -12 : 0;
    const terrainMod = (ctx && typeof ctx.terrainMod === 'number') ? ctx.terrainMod : 0;

    const total = Math.max(0, 10 + hpPts + essPts + moveBonus + rankDeltaPts + praiseBonus + hungerPen + exhaustPen + terrainMod);
    return {
      total,
      hpPct: Math.round(hpRatio * 100),
      essPct: Math.round(essRatio * 100),
      hpPts,
      essPts,
      moveBonus,
      rankPts: rankDeltaPts,
      rankDeltaPts,
      praiseBonus,
      hungerPen,
      exhaustPen,
      terrainMod,
      tools: candidates,
      primaryMove: candidates[0] || null,
    };
  }

  /* ==================== 动态事件文本解析（因果网回响） ==================== */
  function resolveEvent(eventId, G) {
    const raw = EVENTS[eventId];
    if (!raw) return null;
    const ev = {
      ...raw,
      choices: raw.choices.map((c) => ({ ...c, effect: c.effect ? { ...c.effect } : undefined })),
    };
    if (!G) return ev;

    const flags = G.flags || {};
    const killed = G.killed || {};
    const wanted = G.wanted || {};
    const defeated = G.defeated || {};
    const clanWanted = Boolean(wanted.clan);
    const tieWanted = Boolean(wanted.tie);

    if (eventId === 'clan_attitude_shift') {
      if (flags.ascended_class_a || (G.rank || 1) >= 3) {
        ev.title = '古月族街 · 煞威慑族';
        ev.tag = '三转家老 · 族人震恐';
        ev.body = '狼潮压境，古月族街人心惶惶。两名曾轻慢你的漠脉管事和古月冻土手下的帮闲在街角撞见你，三转家老外泄的凛冽威压立刻压得几人腿软气短，往日骄横荡然无存。\n\n一名管事抖着手捧出私藏的战备钱袋，赔笑道：“方源大人息怒，过去小人有眼无珠，这些元石和秘藏全作孝敬，只求大劫来时高抬贵手。”';
        ev.choices[0].title = '冷眼收下保命财帛';
        ev.choices[0].verdict = '昔日趾高气昂的族老走狗，在实力面前卑微如尘。你收走厚重钱袋与族功账牌，半句虚言也未多赐。';
      } else if (clanWanted || killed.clan_genius || killed.market_bully) {
        ev.title = '暗巷偶遇 · 闻风丧胆';
        ev.tag = '通缉流亡 · 漠脉胆寒';
        ev.body = '暮雾低垂的竹巷拐角，两名曾跟在古月漠北身后的纨绔子弟刚喝完花酒出来，迎面撞上压低斗笠的你。借灯笼看清你帽檐下冷漠面容，两人酒意顿醒，脸白如纸。谁不知你是个当众见血、背着执法堂通缉还毫发无损的狠人？\n\n两人嘴唇哆嗦，连“抓通缉犯”四个字都不敢喊，只顾连连后退。';
        ev.choices[0].title = '逼近半步，收走买命钱';
        ev.choices[0].verdict = '两名阔少抖着手把钱袋和腰牌全塞进你怀里，连滚带爬逃进夜雾。比起族规，还是脖子上的脑袋要紧。';
        ev.choices[1].title = '逼问巡哨暗账，顺手敲诈';
        ev.choices[1].verdict = '性命威胁下，二人竹筒倒豆子般吐出药库私吞暗账与巡捕盲区，连带奉上一匣稳蛊安神香换活路。';
      } else if (defeated.clan_genius || (G.rank || 1) >= 2) {
        ev.title = '古月族街 · 趋炎附势';
        ev.tag = '立威分家 · 世态骤变';
        ev.body = '午后薄雾罩着古月族街，青竹茶棚里坐着几名昔日对你嗤之以鼻的旁系族兄和古月冻土手下管事。见你步入茶巷，几人想到你在演武坪震慑同辈的凶名，立刻换了副嘴脸，起身拱手赔笑让座奉茶。\n\n言谈间百般奉承，话里话外又试探你的元石门路，顺带漏出各房互相倾轧、私吞战备物资的几笔暗账。';
      } else {
        ev.title = '古月族街 · 轻贱漏风';
        ev.tag = '隐忍藏锋 · 族人轻慢';
        ev.body = '午后薄雾罩着古月族街，青竹茶棚里几名旁系族兄与古月冻土家管事正摇着茶碗高谈阔论。瞥见你孤身走过竹帘，几人没把丙等四成四的少年放在眼里，嗤笑两声继续吹嘘。\n\n正因把你当成无害庸才，这群蠢货毫无防备，三言两语就把各房克扣例俸、暗吞战备元石的勾当漏了个七七八八。';
      }
    } else if (eventId === 'street_gratitude_whisper') {
      if (clanWanted) {
        ev.title = '西街地窖 · 凡人暗助';
        ev.tag = '通缉避风 · 民望回响';
        ev.body = '暮雨如织，街口不时掠过举着火把的古月执法巡逻队。你拐进西街僻静药巷，老药农父女急忙拉开半扇木门，把你迎进堆满药草的狭小地窖。\n\n老汉擦了把冷汗，捧出鲜采野灵芝与炭笔暗哨换岗图，压低嗓门道：“恩公遭了通缉，西街百姓都知道您是为除恶惹的官司。执法队刚往东巷去，这灵芝和药堂私卖账头您快拿去。”';
      } else if (killed.market_bully) {
        ev.body = '暮雨初歇，西街僻静药巷里老药农父女自竹门迎出，把你请进后院，双手捧出油纸包与炭笔草图。\n\n老汉眼眶泛红、声音压得极低：“恩公当日当街斩了古月霸，满街凡人私下无不拍手称快，只怕药堂执事暗中记仇。这是闺女冒雨采的野灵芝，还有药堂私卖族药账头，只盼替恩公添一分凭仗。”';
      }
    } else if (eventId === 'academy_midterm_bet' && clanWanted) {
      ev.title = '西街暗盘 · 缉拿赌局';
      ev.tag = '通缉风波 · 漠脉暗盘';
      ev.body = '秋雨斜掠西街偏院，几名曾跟在古月漠北身后的纨绔子弟围着油灯起哄，竟拿你背着古月执法堂通缉一事摆起了暗盘。案上元石全押你撑不过五日便会落网，押你安然脱身的赔率高得离谱。\n\n你压低斗笠倚在竹墙暗影外冷笑。这帮雏鸟不知死活，正好替你凑一笔流亡军资。';
      ev.choices[0].title = '借散修反押脱身，收割盘口';
      ev.choices[0].verdict = '几日后你照旧在山野来去自如，执法队扑了个空。匿名散修替你拎走满袋赔付元石，几个漠脉阔少赔得脸色发绿却找不着苦主。';
      ev.choices[1].title = '假迹抬赔，趁夜端走钱箱';
      ev.choices[1].verdict = '你漏出几条假脚印诱得阔少们红着眼倾囊加注，次夜潜入偏院一锅端走全部赌资，留下一院鸡飞狗跳。';
    } else if (eventId === 'gu_feeding_harvest' && clanWanted) {
      ev.body = '养蛊、用蛊、炼蛊，是南疆蛊师立身三要。今夜古月药库刚卸下一批深山知心草与陈酿原浆，虽因身负通缉无法走正门采买，但偏院高墙守备松懈，也有黑市药贩愿收元石暗中代购。';
      ev.choices[0].title = '托黑市药贩截购饲蛊精料';
    } else if (eventId === 'bai_gate_friction' && flags.jia_framed_bai) {
      ev.body = (G.mainStep || 0) >= 11
        ? '青茅北麓寒雾翻涌，白家寨外石桥口剑拔弩张。因你把商队失踪的寒霜疑迹引向白家，又逢铁家神捕进山追查，白家高层焦头烂额，巡逻蛊师干脆拿古月氏撒气，横枪扣住几辆黑矿骡车，执事喝令连车带矿统统扣下。\n\n古月杂役与矿工不敢动弹。你负手立在桥畔竹坡上，冷眼看着自己点起的这把三寨火。'
        : '青茅北麓寒雾翻涌，白家寨外石桥口剑拔弩张。因你把贾金生失踪的寒霜疑迹引向白家，白家高层焦头烂额，巡逻蛊师干脆拿古月氏撒气，横枪扣住几辆黑矿骡车，执事喝令连车带矿统统扣下。\n\n古月杂役与矿工不敢动弹。你负手立在桥畔竹坡上，冷眼看着自己点起的这把三寨火。';
    } else if (eventId === 'xiong_broker_deal' && (clanWanted || tieWanted)) {
      ev.body = '熊家黑坊地下暗阁低悬暗朱灯笼，戴青铜鬼面的枯瘦掮客独坐案后，案上摆着渗寒气的黑漆匣与两封三寨密函。\n\n鬼面下传出沙哑轻笑，一眼点破你的底细：“背着通缉令还敢独闯黑坊的狠角色，最懂钱留不住命、硬货才保命。三寨火药桶快炸了，客官今夜买暗材，还是拿虚实换横财？”';
    } else if (eventId === 'tiepost_smuggler_net' && (flags.tie_gravely_wounded || tieWanted)) {
      ev.body = flags.tie_gravely_wounded
        ? '铁若男在石关遭你重创撤离后，接管关口的铁家缉凶卫杀气更盛，昼夜封山搜查。黄昏浓雾起时，一队熊家走私客撞上暗哨，玄铁弩箭齐发，几口封条铁木箱滚进山涧草丛。\n\n崖上是步步紧逼的铁家精锐，崖底是无人看管的奇材与亡命散修。乱局之下，正是肥场。'
        : '铁家缉凶令传遍古道，石关盘查滴水不漏。黄昏浓雾起时，一队绕关偷运禁材的熊家走私客被追捕你的暗哨意外撞破，玄铁弩箭倾泻而下，几口封条铁木箱滚入山涧草丛。\n\n借浓雾遮蔽与铁卫分神的空当，这批南疆奇材尽在咫尺。';
    } else if (eventId === 'wolf_medicine_extort' && (flags.mobei_crippled || killed.clan_genius)) {
      ev.body = '大狼潮余烟未散，铁家神捕又已抵山，漠脉人心惶惶。你披着三转家老黑袍踏入漠府正堂，老家老古月漠尘一见你面，想起爱孙古月漠北折在你手里的旧账，枯手捏碎了紫檀茶盏。\n\n可此刻你已是三转家老，又握着漠脉战时违纪的实锤。古月漠尘死死瞪着你，终究不敢在铁家眼皮底下撕破脸，只得加码开库破财消灾。';
      ev.choices[0].effect.stones = 230;
      ev.choices[1].effect.stones = 160;
    }

    return ev;
  }

  return {
    ART,
    FRAMES,
    PORTRAIT_ASSETS,
    RANKS,
    APTITUDES,
    resolveWallStage,
    resolveGuMasteryStage,
    ORIGINS,
    LEGACY_GU_MAP,
    LEGACY_ENEMY_MAP,
    GU_DB,
    FOOD_SPECS,
    SYNERGIES,
    resolveAllSynergies,
    resolveSynergy,
    calcGuUpkeep,
    calcGuUpkeepDetail,
    ESCAPE_GU,
    calcEscapeCapability,
    ITEMS,
    RECIPES,
    IMMORTAL_RECIPES,
    MARKET_STOCK,
    GAMBLE_TIERS,
    FATE_DECK,
    LANDMARKS,
    ROUTES,
    ENEMIES,
    resolveEnemy,
    EVENTS,
    resolveEvent,
  };
})();
