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
    1: { rank: 1, name: '一转 · 青铜海', short: '一转青铜', maxHp: 320, maxEss: 86, regen: 8.0, slots: 3, breakCost: 60, seaColor: '#7a6342' },
    2: { rank: 2, name: '二转 · 赤铁海', short: '二转赤铁', maxHp: 490, maxEss: 112, regen: 9.8, slots: 4, breakCost: 130, seaColor: '#8d483a' },
    3: { rank: 3, name: '三转 · 白银海', short: '三转寒银', maxHp: 710, maxEss: 142, regen: 11.8, slots: 5, breakCost: 260, seaColor: '#85959c' },
    4: { rank: 4, name: '四转 · 黄金海', short: '四转乌金', maxHp: 980, maxEss: 175, regen: 14.0, slots: 5, breakCost: 480, seaColor: '#c89d4c' },
  };

  const APTITUDES = {
    C: {
      code: 'C', name: '丙等 · 44% 空窍', short: '丙等', baseCap: 72, medGain: 14,
      essMult: 0.80, regenMult: 0.84, dmgBonus: 1.0,
      note: '初期空窍仅四成四，真元储量与回元皆偏紧；单靠温养止步 72%，须借五百年阅历寻觅破壁奇蛊或机缘。',
    },
    B: {
      code: 'B', name: '乙等 · 72% 空窍', short: '乙等', baseCap: 88, medGain: 19,
      essMult: 1.0, regenMult: 1.0, dmgBonus: 1.0,
      note: '资质中上，温养至 88% 后需酒虫或同阶舍利冲破巅峰。',
    },
    A: {
      code: 'A', name: '甲等 · 90% 空窍', short: '甲等', baseCap: 100, medGain: 28,
      essMult: 1.26, regenMult: 1.30, dmgBonus: 1.15,
      note: '逆天改命晋升甲等九成，真元海容积暴涨、回元迅猛、全神通威能 +15%，彻底碾压同阶。',
    },
    X: {
      code: 'X', name: '十绝体 · 100% 空窍', short: '十绝', baseCap: 100, medGain: 28,
      essMult: 1.32, regenMult: 1.35, dmgBonus: 1.18,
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

  /* ==================== 2A 原著合规卷一奇蛊库 ==================== */
  const GU_DB = {
    cicada_dormant: {
      id: 'cicada_dormant', name: '春秋蝉', rank: 6, dao: 'time', daoLabel: '宙道仙蛊', dormant: true, statusLabel: '休眠中',
      cost: 0, cd: 0, dmg: 0, vfx: 'gold', color: '#d8b464',
      img: `${ART}/gu_specimens/gu_spring_autumn_cicada_v01.png`, pathImg: `${ART}/icons/icon_path_time_v01.png`,
      desc: '六转宙道仙蛊，逆流五百年后元气耗尽，自饮光阴长河水休眠于空窍深处；不可主动出战，然泄露的一丝六转气息令合炼凡蛊成率 +12%。',
    },
    moonlight: {
      id: 'moonlight', name: '月光蛊', rank: 1, dao: 'moon', daoLabel: '月道', statusLabel: '一转本命',
      cost: 10, cd: 2.2, dmg: 58, foodKey: 'zhixin_grass', foodMode: 'half',
      vfx: 'moon', color: '#7bc6cf',
      img: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '古月氏学堂初授一转月道攻伐蛊，借春秋蝉残息五分钟炼化；疾射寒青月刃，耗元低、轮转迅捷。食月兰花瓣，配【知心草】可令日耗减半。',
    },
    liquor: {
      id: 'liquor', name: '酒虫', rank: 1, dao: 'food', daoLabel: '食道',
      cost: 6, cd: 4.8, dmg: 0, shield: 28, essGain: 18, selfBuff: true, purifier: true,
      foodKey: 'bamboo_mash', foodMode: 'full',
      vfx: 'gold', color: '#deb457',
      img: `${ART}/gu_specimens/gu_liquor_worm_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '花酒山缝青竹酒引出之一转食道奇蛊，可将真元提纯一小阶、撬高空窍温养上限 +30%，斗法中亦能护体回元。嗜青竹陈酿糟。',
    },
    white_boar: {
      id: 'white_boar', name: '白豕蛊', rank: 1, dao: 'strength', daoLabel: '力道',
      cost: 11, cd: 2.6, dmg: 68, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#d8c298',
      img: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '花酒传承二层首朵地藏花所藏一转力道奇蛊，每五日食野猪精肉；合炼白玉蛊消耗后仍于肉身永久铭刻【一猪之力】。',
    },
    black_boar: {
      id: 'black_boar', name: '黑豕蛊', rank: 1, dao: 'strength', daoLabel: '力道',
      cost: 11, cd: 2.5, dmg: 72, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#bfa678',
      img: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '一转力道刚猛奇蛊，与白豕蛊并催可叠双猪之力，亦是合炼三转【棕熊本力蛊】之母蛊。日常食野猪精肉。',
    },
    jade_skin: {
      id: 'jade_skin', name: '玉皮蛊', rank: 1, dao: 'defense', daoLabel: '玉石防道',
      cost: 11, cd: 5.0, dmg: 0, shield: 68, selfBuff: true,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#8ad4bc',
      img: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`,
      desc: '一转玉石防御凡蛊，催动时皮膜泛出温润青玉光泽硬抗重击；日常吞食玉石或地下石林【翠玉眼珠】，可与白豕合炼进阶二转【白玉蛊】。',
    },
    moon_blade: {
      id: 'moon_blade', name: '月芒蛊', rank: 2, dao: 'moon', daoLabel: '月道',
      cost: 12, cd: 2.4, dmg: 80, foodKey: 'zhixin_grass', foodMode: 'half',
      vfx: 'moon', color: '#8fd7de',
      img: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '由月光蛊进阶合炼而成之二转月道战蛊，寒青月芒锋锐倍增，亦是合炼三转【血月蛊】之必经母蛊。配【知心草】可省半数日耗。',
    },
    four_liquor: {
      id: 'four_liquor', name: '四味酒虫', rank: 2, dao: 'food', daoLabel: '食道',
      cost: 7, cd: 4.8, dmg: 0, shield: 40, essGain: 24, selfBuff: true, purifier: true,
      foodKey: 'bamboo_mash', foodMode: 'full',
      vfx: 'gold', color: '#e6bd64',
      img: `${ART}/gu_specimens/gu_liquor_worm_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '由酒虫与酸甜苦辣四酒合炼之二转食道奇蛊，可精炼赤铁真元并维持空窍上限 +30%，斗法中提纯回元更胜一转酒虫。',
    },
    white_jade: {
      id: 'white_jade', name: '白玉蛊', rank: 2, dao: 'defense', daoLabel: '玉石防道',
      cost: 13, cd: 5.2, dmg: 0, shield: 96, selfBuff: true,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#b4e4d2',
      img: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`,
      desc: '由玉皮蛊、白豕蛊合炼进阶之二转玉石防蛊，凝结凝脂白玉护躯，抵御二转杀招；可再进阶合炼三转【天蓬蛊】。食【翠玉眼珠】。',
    },
    stealth_scales: {
      id: 'stealth_scales', name: '隐鳞蛊', rank: 2, dao: 'dark', daoLabel: '暗道隐匿',
      cost: 12, cd: 3.3, dmg: 80, apply: 'poison',
      vfx: 'soul', color: '#709986',
      img: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`,
      desc: '以前世秘方由【隐石蛊】合炼而成之二转暗道隐匿奇蛊，身法遁逃极佳，斗法暗袭更附【蛊毒】压制敌方回元。',
    },
    shadow_wound: {
      id: 'shadow_wound', name: '影殇蛊', rank: 2, dao: 'dark', daoLabel: '暗道反噬',
      cost: 13, cd: 3.9, dmg: 78, shield: 76, apply: 'curse',
      vfx: 'soul', color: '#9ac6be',
      img: `${ART}/gu_specimens/gu_guts_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png`,
      desc: '南疆暗道偏门二转奇蛊，以影链牵掣对手令其承受【反噬】，兼备护体暗障，乃幽毒尸魂流核心枢纽。',
    },
    love_parting: {
      id: 'love_parting', name: '爱别离', rank: 2, dao: 'poison', daoLabel: '毒道',
      cost: 13, cd: 2.8, dmg: 90, apply: 'poison',
      vfx: 'soul', color: '#8ab89a',
      img: `${ART}/gu_specimens/gu_bone_spear_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`,
      desc: '青茅毒手魔修王大所携二转毒道阴毒奇蛊，出手迅捷、高频挂【蛊毒】蚕食生机并压制敌方真元回复。',
    },
    blood_moon: {
      id: 'blood_moon', name: '血月蛊', rank: 3, dao: 'blood', daoLabel: '血道兼月',
      cost: 15, cd: 3.2, dmg: 106, apply: 'bleed',
      foodKey: 'blood_vial', foodMode: 'half',
      vfx: 'blood', color: '#cf483b',
      img: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`,
      desc: '由二转月芒蛊合炼血材而成之三转魔道杀蛊，斩出猩红弯月并附【流血】，与雷翼或锯齿金蜈配合可爆【焦血断脉】。食兽血精瓶。',
    },
    thunder_wings: {
      id: 'thunder_wings', name: '雷翼蛊', rank: 3, dao: 'thunder', daoLabel: '雷道',
      cost: 16, cd: 3.3, dmg: 102,
      vfx: 'thunder', color: '#e5b857',
      img: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '三转雷道飞行奇蛊，寄居后背如闪电纹身，疾掠突围冠绝青茅；斗法中降下古铜电弧引爆敌方【流血】抽空真元。',
    },
    chainsaw: {
      id: 'chainsaw', name: '锯齿金蜈', rank: 3, dao: 'metal', daoLabel: '金道',
      cost: 16, cd: 3.2, dmg: 114, apply: 'bleed',
      foodKey: 'raw_iron_gu', foodMode: 'full',
      vfx: 'moon', color: '#e0b050',
      img: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`,
      desc: '花酒三层金蜈洞野生三转金道虫王，借春秋蝉气息压服；双排银齿狂旋撕裂重甲并致【流血】，断齿须以二转【生铁蛊】疗复。',
    },
    bear_strength: {
      id: 'bear_strength', name: '棕熊本力蛊', rank: 3, dao: 'strength', daoLabel: '力道',
      cost: 16, cd: 3.1, dmg: 120, foodKey: 'boar_meat', foodMode: 'flat4',
      vfx: 'crack', color: '#c49a45',
      img: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '由黑豕蛊合炼玄铁沉矿进阶之南疆三转力道主攻蛊，重拳撼岳、专破高阶护体真元障。食野猪精肉可减日耗。',
    },
    canopy: {
      id: 'canopy', name: '天蓬蛊', rank: 3, dao: 'defense', daoLabel: '水玉力防',
      cost: 15, cd: 5.4, dmg: 48, shield: 118,
      foodKey: 'jade_eye', foodMode: 'flat4',
      vfx: 'jade', color: '#d6c69f',
      img: `${ART}/gu_specimens/gu_all_out_effort_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`,
      desc: '由白玉蛊合炼水防寒材进阶之三转主力重防奇蛊，凝出厚重白玉虚甲硬抗锯齿金蜈与强敌绝杀，并可计入力道共鸣。',
    },
    hairy_zombie: {
      id: 'hairy_zombie', name: '毛僵蛊', rank: 3, dao: 'zombie', daoLabel: '尸道毒魂',
      cost: 16, cd: 3.9, dmg: 108, shield: 94, leech: 0.12, apply: 'curse',
      vfx: 'soul', color: '#c5b8a0',
      img: `${ART}/gu_specimens/gu_flesh_bone_unity_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`,
      desc: '南疆僵道三转攻防奇蛊，尸煞护躯、噬血续命并附【反噬】，与影殇、爱别离共成幽毒尸魂三转核心。',
    },
    blood_skull: {
      id: 'blood_skull', name: '血颅蛊', rank: 4, dao: 'blood', daoLabel: '血道禁蛊',
      cost: 20, cd: 4.4, dmg: 136, leech: 0.14, apply: 'bleed',
      foodKey: 'blood_vial', foodMode: 'half',
      vfx: 'blood', color: '#b83227',
      img: `${ART}/gu_specimens/gu_blood_skull_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`,
      desc: '血海真传四转独门禁蛊，唯自终局血幕虎口夺食可得；凶残噬血回生、击穿一切凡俗防线，日常以精血维生。',
    },
    heavenly_lotus: {
      id: 'heavenly_lotus', name: '天元宝莲', rank: 3, dao: 'essence', daoLabel: '元道奇宝',
      dormant: true, passiveOnly: true, upkeepFree: true, dailyStones: 6, statusLabel: '移动元泉 · 日产+6石',
      cost: 0, cd: 0, dmg: 0, vfx: 'gold', color: '#a5d4b8',
      img: `${ART}/gu_specimens/gu_heavenly_essence_lotus_v01.png`, pathImg: `${ART}/icons/icon_path_refinement_v01.png`,
      desc: '花酒行者耗天然元泉眼炼就之三转元道奇宝，号称移动元泉；免日常饲喂且每日自产 6 块元石直接冲抵空窍养蛊开销。',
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
      img: `${ART}/items/item_black_iron_ore_v01.png`,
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
      img: `${ART}/items/item_immortal_essence_stone_v01.png`,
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
    { kind: 'item', id: 'zhixin_grass', price: 6, scope: 'all' },
    { kind: 'item', id: 'bamboo_mash', price: 10, scope: 'all' },
    { kind: 'item', id: 'boar_meat', price: 12, scope: 'all' },
    { kind: 'item', id: 'jade_eye', price: 18, scope: 'all' },
    { kind: 'item', id: 'bamboo_wine', price: 30, scope: 'all' },
    { kind: 'item', id: 'raw_iron_gu', price: 35, scope: 'all' },
    { kind: 'item', id: 'iron_ore', price: 42, scope: 'all' },
    { kind: 'item', id: 'calm_incense', price: 45, scope: 'all' },
    { kind: 'item', id: 'blood_vial', price: 52, scope: 'all' },
    { kind: 'item', id: 'bone_jar', price: 48, scope: 'black' },
    { kind: 'item', id: 'bronze_relic', price: 115, scope: 'all' },
    { kind: 'item', id: 'iron_relic', price: 215, scope: 'all', minRank: 2 },
    { kind: 'gu', id: 'white_boar', price: 82, scope: 'all' },
    { kind: 'gu', id: 'black_boar', price: 88, scope: 'all' },
    { kind: 'gu', id: 'jade_skin', price: 84, scope: 'all' },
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
      id: 'stele', name: '花酒传承秘碑', tag: '魔道传承', x: 930, y: 430, fogKey: 'stele',
      img: `${ART}/landmarks/map_landmark_inheritance_stele_v01.png`,
      fogDesc: '古月后山瀑布石缝深处偶闻异响，似藏尘封旧迹。',
      desc: '隐匿于古月后山瀑布石缝中的古老石窟，斑驳影壁与地下甬道间，埋藏着五转魔道先辈花酒行者的遗藏。',
    },
    {
      id: 'bai', name: '白家寨前哨', tag: '正道强敌', x: 340, y: 450,
      img: `${ART}/landmarks/map_landmark_bai_village_v01.png`,
      desc: '青茅山北麓寒青石瓦大寨，白家冰道奇才【白凝冰】常驻巡山，霜意森寒。',
    },
    {
      id: 'wolfden', name: '狼潮血窟', tag: '凶险兽巢', x: 1090, y: 950,
      img: `${ART}/landmarks/map_landmark_wolf_den_v01.png`,
      desc: '青墨毒岩深处的豪电狼群巢穴，猎狼可得【豪电狼眼】，深处潜伏着万兽王【雷冠头狼】。',
    },
    {
      id: 'tiepost', name: '古道关口 · 铁家线', tag: '关口要冲', x: 1170, y: 560,
      img: `${ART}/landmarks/map_landmark_southern_shang_city_v01.png`,
      desc: '南疆古道入青茅山咽喉要道，峭壁夹峙；外山大族使节与缉凶神捕入山，皆必经此关。',
    },
    {
      id: 'bloodspring', name: '地底血泉秘窟', tag: '古寨禁地', x: 240, y: 1090, fogKey: 'bloodspring',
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

  /* ==================== 卷一 15+ 场原著实战对手库（含三层 tier / phase2 / shieldBreak） ==================== */
  const ENEMIES = {
    clan_genius: {
      id: 'clan_genius', name: '古月漠北', title: '一转乙等少主', rank: 1, tier: 2, audioTier: 1, isCultivator: true,
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '古月山寨 · 学堂演武坪',
      hp: 740, ess: 88, essRegen: 7.4,
      img: `${ART}/portraits_npcs/portrait_npc_southern_clan_genius_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_southern_clan_genius_v01.png`,
      sceneCtx: {
        kind: 'clan_arena',
        where: '古月演武石坪 · 众目睽睽（学堂家老与同窗在侧）',
        backing: '漠脉三转老家老古月漠尘爱孙',
        pursuerRank: 2,
        pursuitDiff: 56,
        wantedKey: 'clan',
      },
      skills: [
        { name: '青月刃', cost: 10, dmg: 54, cd: 2.1, vfx: 'moon', dao: 'moon', color: '#7bc6cf', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '聚元重月斩', cost: 18, dmg: 148, cd: 2.3, charge: 2.4, shieldBreak: 1.35, vfx: 'crack', dao: 'moon', color: '#d49d45', cutInDesc: '漠北聚元重斩 · Q 破招打断或 W 瞬盾', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
      ],
      stones: 48, merit: 18, lootItem: 'bamboo_wine',
    },
    gao_wan: {
      id: 'gao_wan', name: '高碗', title: '漠府凡人巅峰武者', rank: 1, tier: 1, audioTier: 1, isCultivator: false,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '宿舍后巷 · 夜雨堵门',
      hp: 860, ess: 88, essRegen: 7.6,
      img: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      sceneCtx: {
        kind: 'secluded_duel',
        where: '宿舍夜巷 · 借族规私斗空档',
        backing: '二转古月漠颜家奴（无执法通缉权）',
        pursuerRank: 1,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '重拳崩肘', cost: 10, dmg: 60, cd: 2.0, vfx: 'crack', dao: 'strength', color: '#c8a974', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '贴山靠杀拳', cost: 18, dmg: 162, cd: 2.2, charge: 2.3, shieldBreak: 1.4, vfx: 'crack', dao: 'strength', color: '#d87d48', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 55, merit: 0, lootItem: 'zhixin_grass',
    },
    market_bully: {
      id: 'market_bully', name: '古月霸', title: '药堂执事之子', rank: 1, tier: 1, audioTier: 1, isCultivator: true,
      stage: `${ART}/events/event_tavern_boar_clue_v01.png`, stageName: '青茅西街 · 市集长街',
      hp: 780, ess: 86, essRegen: 7.5,
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      sceneCtx: {
        kind: 'street_official_son',
        where: '山寨西街市集 · 百姓围观叫好',
        backing: '古月药堂执事家老独子（官势护短）',
        pursuerRank: 1,
        pursuitDiff: 48,
        wantedKey: 'clan',
      },
      skills: [
        { name: '蛮牛冲撞', cost: 11, dmg: 58, cd: 2.1, vfx: 'crack', dao: 'strength', color: '#d8c298', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '毒藤甩鞭', cost: 16, dmg: 152, cd: 2.2, charge: 2.4, shieldBreak: 1.35, vfx: 'soul', dao: 'poison', color: '#709986', guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`, apply: 'poison' },
      ],
      stones: 62, merit: 0, lootItem: 'wild_herb',
    },
    jia_jinsheng: {
      id: 'jia_jinsheng', name: '贾金生', title: '二转商修', rank: 2, tier: 2, audioTier: 1, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '花酒山缝 · 秘洞绝杀',
      hp: 1680, ess: 112, essRegen: 8.6,
      img: `${ART}/portraits/portrait_jia_jinsheng_v01.png`,
      damagedImg: `${ART}/portraits/portrait_jia_jinsheng_v01.png`,
      damagedLine: '“小畜生竟敢设局弑杀贾家公子！今日必将你碎尸万段！”',
      sceneCtx: {
        kind: 'secluded_noble',
        where: '瀑布山缝秘洞 · 四下绝密',
        backing: '南疆贾氏巨商二公子（失踪必遭追查）',
        pursuerRank: 2,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '金钱暗镖', cost: 12, dmg: 76, cd: 2.0, vfx: 'gold', dao: 'metal', color: '#d9b154', guImg: `${ART}/gu_specimens/gu_hope_v01.png`, pathImg: `${ART}/icons/icon_path_luck_v01.png` },
        { name: '商玉护罩', cost: 14, dmg: 0, shield: 140, cd: 2.2, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '重金聘杀斩', cost: 22, dmg: 210, cd: 2.2, charge: 2.4, shieldBreak: 1.5, vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`, apply: 'bleed' },
      ],
      stones: 125, merit: 0, lootItem: 'blood_vial',
    },
    hunter_wanger: {
      id: 'hunter_wanger', name: '猎手王二 · 野猪群', title: '山林恶猎与暴彘', rank: 1, tier: 1, audioTier: 1, isCultivator: false,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '青茅后山 · 荒野猪林',
      hp: 920, ess: 88, essRegen: 7.6,
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      skills: [
        { name: '雪獠冲顶', cost: 11, dmg: 64, cd: 2.0, vfx: 'crack', dao: 'strength', color: '#d8c298', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '猎叉绝刺', cost: 18, dmg: 165, cd: 2.2, charge: 2.3, shieldBreak: 1.4, vfx: 'blood', dao: 'strength', color: '#c85a44', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png`, apply: 'bleed' },
      ],
      stones: 58, merit: 0, lootItem: 'boar_meat',
    },
    stone_monkey_pack: {
      id: 'stone_monkey_pack', name: '玉眼石猴群', title: '地下石林异兽群', rank: 1, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '花酒二层 · 地下石林',
      hp: 980, ess: 92, essRegen: 7.8,
      img: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedImg: `${ART}/tokens/token_ancient_beast_v01.png`,
      skills: [
        { name: '石爪乱抓', cost: 11, dmg: 66, cd: 1.95, vfx: 'crack', dao: 'strength', color: '#b4c9b8', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '群猴掷石', cost: 18, dmg: 170, cd: 2.2, charge: 2.3, shieldBreak: 1.4, vfx: 'crack', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
      ],
      stones: 66, merit: 0, lootItem: 'jade_eye',
    },
    wang_da: {
      id: 'wang_da', name: '毒手魔修 · 王大', title: '二转复仇毒修', rank: 2, tier: 2, audioTier: 2, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '青茅荒林 · 暗夜截杀',
      hp: 1820, ess: 118, essRegen: 8.8,
      img: `${ART}/portraits_npcs/portrait_npc_demonic_blood_cultist_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_demonic_blood_cultist_v01.png`,
      damagedLine: '“灭我满门之仇，今日叫你尝尝【爱别离】噬心之痛！”',
      sceneCtx: {
        kind: 'secluded_villain',
        where: '青茅后山密林 · 夜雾无人',
        backing: '流亡二转复仇魔修（遗留断趾草鞋线索）',
        pursuerRank: 2,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '幽影毒针', cost: 12, dmg: 84, cd: 1.95, vfx: 'soul', dao: 'poison', color: '#7ea88c', guImg: `${ART}/gu_specimens/gu_bone_spear_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`, apply: 'poison' },
        { name: '爱别离 · 剧毒绝刺', cost: 22, dmg: 235, cd: 2.2, charge: 2.35, shieldBreak: 1.55, vfx: 'soul', dao: 'poison', color: '#9cd1aa', guImg: `${ART}/gu_specimens/gu_bone_spear_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`, apply: 'poison' },
      ],
      stones: 135, merit: 30, lootItem: 'wild_herb', lootGu: 'love_parting',
    },
    fang_zheng_exam: {
      id: 'fang_zheng_exam', name: '古月方正', title: '二转初阶 · 披玉皮蛊', rank: 2, tier: 3, audioTier: 2, isCultivator: true, phase2: true,
      whatIfEnd: 'whatif_kill_fangzheng',
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '年末大考 · 热血和冷血',
      hp: 1960, ess: 120, essRegen: 8.8,
      img: `${ART}/portraits/portrait_fang_zheng_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_fang_zheng_hardened_v01.png`,
      damagedLine: '“我站起来了，哥哥！这一次我一定要堂堂正正击败你！”',
      sceneCtx: {
        kind: 'clan_arena',
        where: '年末演武大坪 · 古月博与全寨观礼',
        backing: '古月氏唯一甲等天骄（严禁擂台补刀）',
        pursuerRank: 4,
        pursuitDiff: 99,
        wantedKey: 'clan',
      },
      skills: [
        { name: '赤铁月刃', cost: 12, dmg: 82, cd: 2.0, vfx: 'moon', dao: 'moon', color: '#8fd7de', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
        { name: '玉皮青光甲', cost: 14, dmg: 0, shield: 175, cd: 2.3, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '甲等蓄势月芒', cost: 22, dmg: 225, cd: 2.3, charge: 2.45, shieldBreak: 1.5, vfx: 'moon', dao: 'moon', color: '#b4e8ee', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png` },
      ],
      stones: 140, merit: 45, lootItem: 'jade_eye',
    },
    guyue_manshi: {
      id: 'guyue_manshi', name: '古月蛮石', title: '二转闹事恶客', rank: 2, tier: 2, audioTier: 1, isCultivator: true, phase2: true,
      stage: `${ART}/events/event_tavern_boar_clue_v01.png`, stageName: '青竹酒肆 · 冷眸震恶客',
      hp: 1740, ess: 114, essRegen: 8.6,
      img: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_rogue_gu_master_v01.png`,
      damagedLine: '“那双眼睛……你这疯子跟白凝冰是一路怪物！”',
      sceneCtx: {
        kind: 'secluded_duel',
        where: '青竹酒肆内堂 · 护产立威',
        backing: '古月族内凶名二转恶客',
        pursuerRank: 2,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '裂岩重拳', cost: 12, dmg: 84, cd: 2.0, vfx: 'crack', dao: 'strength', color: '#c9a66b', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '蛮石砸堂', cost: 22, dmg: 220, cd: 2.25, charge: 2.4, shieldBreak: 1.55, vfx: 'crack', dao: 'strength', color: '#d87d48', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 115, merit: 15, lootItem: 'bamboo_mash',
    },
    jade_monkey_king: {
      id: 'jade_monkey_king', name: '隐身玉眼石猴王', title: '二转百兽王', rank: 2, tier: 1, audioTier: 2, isCultivator: false, phase2: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '地下石林 · 中央巨柱',
      hp: 2080, ess: 125, essRegen: 9.2,
      img: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedImg: `${ART}/tokens/token_ancient_beast_v01.png`,
      damagedLine: '“吱嘎——！！石猴王隐石气息暴涨，巨爪破空扑杀！”',
      skills: [
        { name: '隐影裂岩爪', cost: 13, dmg: 94, cd: 1.9, vfx: 'soul', dao: 'dark', color: '#88bda8', guImg: `${ART}/gu_specimens/gu_stealth_scales_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`, apply: 'bleed' },
        { name: '石皮护躯', cost: 14, dmg: 0, shield: 170, cd: 2.3, vfx: 'jade', dao: 'defense', color: '#8ad4bc', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '百兽玉柱崩', cost: 24, dmg: 255, cd: 2.2, charge: 2.35, shieldBreak: 1.6, vfx: 'crack', dao: 'strength', color: '#b8e0ce', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
      ],
      stones: 150, merit: 25, lootItem: 'stealth_stone', lootItem2: 'jade_eye',
    },
    xiong_jiang: {
      id: 'xiong_jiang', name: '熊姜 · 豪电狼混战', title: '二转熊家暗尸修', rank: 2, tier: 2, audioTier: 2, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '青茅野外 · 狼影混战',
      hp: 2150, ess: 126, essRegen: 9.2,
      img: `${ART}/portraits_npcs/portrait_npc_northern_wolf_rider_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_northern_wolf_rider_v01.png`,
      damagedLine: '“古月方源！你竟趁乱反水——尝我影殇反噬与游僵煞爪！”',
      sceneCtx: {
        kind: 'secluded_duel',
        where: '青茅山野外巡查林地 · 狼潮混乱',
        backing: '熊家寨二转精锐（狼潮混战死无对证）',
        pursuerRank: 2,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '游僵煞爪', cost: 13, dmg: 96, cd: 1.95, vfx: 'soul', dao: 'zombie', color: '#9ab8a8', guImg: `${ART}/gu_specimens/gu_flesh_bone_unity_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`, apply: 'curse' },
        { name: '影殇链接障', cost: 15, dmg: 0, shield: 175, cd: 2.3, vfx: 'jade', dao: 'dark', color: '#9ac6be', guImg: `${ART}/gu_specimens/gu_guts_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png` },
        { name: '影殇死契爆', cost: 24, dmg: 260, cd: 2.2, charge: 2.35, shieldBreak: 1.6, vfx: 'soul', dao: 'dark', color: '#c2dbd4', guImg: `${ART}/gu_specimens/gu_guts_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png`, apply: 'curse' },
      ],
      stones: 155, merit: 30, lootItem: 'bone_jar', lootGu: 'shadow_wound',
    },
    wolf_pack: {
      id: 'wolf_pack', name: '豪电狼群', title: '二转兽群', rank: 2, tier: 1, audioTier: 2, isCultivator: false,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '青茅山麓 · 雷雨狼道',
      hp: 1620, ess: 106, essRegen: 8.5,
      img: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedImg: `${ART}/tokens/token_wolf_tide_v01.png`,
      skills: [
        { name: '电牙撕扑', cost: 11, dmg: 82, cd: 1.95, vfx: 'thunder', dao: 'thunder', color: '#e5b857', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`, apply: 'bleed' },
        { name: '群狼雷啸', cost: 20, dmg: 215, cd: 2.25, charge: 2.3, shieldBreak: 1.5, vfx: 'thunder', dao: 'thunder', color: '#f0ca68', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png` },
      ],
      stones: 65, merit: 32, lootItem: 'wolf_eye',
    },
    demonic_raider: {
      id: 'demonic_raider', name: '血笠劫修', title: '二转魔修', rank: 2, tier: 1, audioTier: 1, isCultivator: true,
      stage: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`, stageName: '熊家黑坊 · 暗巷截杀',
      hp: 1580, ess: 108, essRegen: 8.4,
      img: `${ART}/tokens/token_demonic_raider_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_demonic_blood_cultist_v01.png`,
      sceneCtx: {
        kind: 'public_villain',
        where: '山道坊口 · 过路商旅与散修围观',
        backing: '无靠山散修恶霸（劫道惯犯）',
        pursuerRank: 2,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '毒血暗刃', cost: 13, dmg: 82, cd: 2.0, vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`, apply: 'poison' },
        { name: '嗜血截杀斩', cost: 22, dmg: 215, cd: 2.25, charge: 2.35, shieldBreak: 1.5, vfx: 'blood', dao: 'blood', color: '#b83227', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`, apply: 'bleed' },
      ],
      stones: 95, merit: 20, lootItem: 'bone_jar',
    },
    corpse_elder: {
      id: 'corpse_elder', name: '阴尸散人', title: '三转流亡尸修', rank: 3, tier: 1, audioTier: 2, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '熊家暗坊 · 阴尸密室',
      hp: 3450, ess: 145, essRegen: 10.2,
      img: `${ART}/portraits/portrait_bone_elder_v01.png`,
      damagedImg: `${ART}/portraits/portrait_bone_elder_v01.png`,
      damagedLine: '“嘿嘿嘿……敢坏老夫炼尸大计，就拿你这具新鲜空窍作养料！”',
      sceneCtx: {
        kind: 'secluded_villain',
        where: '熊家黑坊地下密室 · 幽闭无人',
        backing: '南疆悬赏在逃尸道散修（无正道靠山）',
        pursuerRank: 3,
        pursuitDiff: 0,
        wantedKey: null,
      },
      skills: [
        { name: '爱别离毒针', cost: 14, dmg: 122, cd: 1.95, vfx: 'soul', dao: 'poison', color: '#9cc4bd', guImg: `${ART}/gu_specimens/gu_bone_spear_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png`, apply: 'poison' },
        { name: '毛僵尸煞障', cost: 16, dmg: 0, shield: 240, cd: 2.25, vfx: 'jade', dao: 'zombie', color: '#c8bfb0', guImg: `${ART}/gu_specimens/gu_flesh_bone_unity_v01.png`, pathImg: `${ART}/icons/icon_path_bone_v01.png` },
        { name: '阴尸噬魂阵', cost: 26, dmg: 350, cd: 2.2, charge: 2.35, shieldBreak: 1.65, vfx: 'soul', dao: 'zombie', color: '#9cc4bd', cutInDesc: '阴尸毒煞骤聚 · Q 破招打断或 W 瞬盾', guImg: `${ART}/gu_specimens/gu_flesh_bone_unity_v01.png`, pathImg: `${ART}/icons/icon_path_soul_v01.png`, apply: 'curse' },
      ],
      stones: 155, merit: 38, lootItem: 'bone_jar', lootGu: 'hairy_zombie',
    },
    wild_chainsaw: {
      id: 'wild_chainsaw', name: '野生三转 · 锯齿金蜈', title: '三转金道虫王', rank: 3, tier: 1, audioTier: 2, isCultivator: false, phase2: true,
      stage: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`, stageName: '花酒三层 · 金蜈洞窟',
      hp: 3750, ess: 150, essRegen: 10.6,
      img: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`,
      damagedImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`,
      damagedLine: '“嗡——！！野生锯齿金蜈双排银齿狂速旋转，金光裂石扑来！”',
      skills: [
        { name: '金甲狂咬', cost: 14, dmg: 132, cd: 1.9, vfx: 'moon', dao: 'metal', color: '#e0b050', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`, apply: 'bleed' },
        { name: '金壳蜷守', cost: 15, dmg: 0, shield: 250, cd: 2.2, vfx: 'jade', dao: 'defense', color: '#d8b464', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '狂锯裂甲冲', cost: 26, dmg: 385, cd: 2.15, charge: 2.35, shieldBreak: 1.7, vfx: 'pillar', dao: 'metal', color: '#f0c45c', cutInDesc: '锯齿金蜈狂锯裂甲 · Q 破招或 W 瞬盾', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`, apply: 'bleed' },
      ],
      stones: 165, merit: 0, lootItem: 'iron_ore', lootGu: 'chainsaw',
    },
    wolf_king: {
      id: 'wolf_king', name: '雷冠头狼', title: '三转万兽王', rank: 3, tier: 1, audioTier: 2, isCultivator: false, phase2: true, uniqueBoss: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '伯渊山窟 · 雷冠狼潮',
      hp: 4000, ess: 158, essRegen: 11.0,
      img: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedImg: `${ART}/tokens/token_wolf_tide_v01.png`,
      damagedLine: '“嗷呜——！！雷冠头狼额前电冠炸裂紫芒，万狼齐啸！”',
      skills: [
        { name: '狂雷爪击', cost: 14, dmg: 138, cd: 1.85, vfx: 'thunder', dao: 'thunder', color: '#e5b857', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`, apply: 'bleed' },
        { name: '电冠狂扑', cost: 17, dmg: 162, cd: 2.05, vfx: 'blood', dao: 'strength', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_white_boar_v01.png`, pathImg: `${ART}/icons/icon_path_strength_v01.png` },
        { name: '雷冠万狼嚎', cost: 28, dmg: 410, cd: 2.15, charge: 2.35, shieldBreak: 1.7, vfx: 'pillar', dao: 'thunder', color: '#f0ca68', cutInDesc: '雷冠万狼齐啸 · Q 破招打断或 W 瞬盾', guImg: `${ART}/gu_specimens/gu_thunder_wings_v01.png`, pathImg: `${ART}/icons/icon_path_enslavement_v01.png`, apply: 'curse' },
      ],
      stones: 180, merit: 65, lootItem: 'wolf_eye', lootGu: 'thunder_wings',
    },
    tie_ruonan: {
      id: 'tie_ruonan', name: '铁若男', title: '三转铁家神捕', rank: 3, tier: 3, audioTier: 3, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`, stageName: '古道石关 · 铁血缉凶',
      hp: 3900, ess: 156, essRegen: 10.8,
      img: `${ART}/portraits/portrait_tie_ruonan_v01.png`,
      damagedImg: `${ART}/portraits_variants/portrait_tie_ruonan_unmasked_v01.png`,
      damagedLine: '“魔头休走！纵使铁面碎裂，今日必将你缉拿归案！”',
      sceneCtx: {
        kind: 'public_authority',
        where: '青茅古道石关 · 铁家卫队环伺',
        backing: '五转神捕铁血冷千金（南疆顶级正道靠山）',
        pursuerRank: 3,
        pursuitDiff: 72,
        wantedKey: 'tie',
      },
      skills: [
        { name: '玄铁拘链', cost: 14, dmg: 132, cd: 1.9, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`, apply: 'curse' },
        { name: '正道镇邪锋', cost: 16, dmg: 152, cd: 2.05, vfx: 'moon', dao: 'rule', color: '#b8c8cc', guImg: `${ART}/gu_specimens/gu_chainsaw_golden_centipede_v01.png`, pathImg: `${ART}/icons/icon_path_sword_v01.png`, apply: 'bleed' },
        { name: '铁血镇魔斩', cost: 28, dmg: 395, cd: 2.15, charge: 2.4, shieldBreak: 1.7, vfx: 'pillar', dao: 'rule', color: '#d95547', cutInDesc: '玄铁正气镇压 · Q 破招或 W 瞬盾护身', guImg: `${ART}/gu_specimens/gu_all_out_effort_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`, apply: 'bleed' },
      ],
      stones: 180, merit: 0, lootItem: 'iron_token', lootItem2: 'iron_ore',
    },
    bai_ningbing_mid: {
      id: 'bai_ningbing_mid', name: '白凝冰', title: '独臂三转 · 寒霜奇才', rank: 3, tier: 3, audioTier: 3, isCultivator: true, phase2: true,
      stage: `${ART}/story_bgs/bg_wolf_tide_storm_v01.png`, stageName: '狼潮孤崖 · 二战白凝冰',
      hp: 4050, ess: 158, essRegen: 11.0,
      img: PORTRAIT_ASSETS.baiMale,
      damagedImg: PORTRAIT_ASSETS.baiFury,
      damagedLine: '“痛快！古月方源，区区三转初阶竟能与我战至如此地步！”',
      skills: [
        { name: '冰刃斜斩', cost: 14, dmg: 136, cd: 1.85, vfx: 'ice', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png`, apply: 'freeze' },
        { name: '冰肌寒甲', cost: 16, dmg: 0, shield: 260, cd: 2.15, vfx: 'jade', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '霜妖断空爆', cost: 28, dmg: 410, cd: 2.15, charge: 2.4, shieldBreak: 1.7, vfx: 'ice', dao: 'ice', color: '#d0f2f7', cutIn: `${ART}/events/event_blood_frost_showdown_v01.png`, cutInDesc: '霜潮席卷孤崖 · Q 破招或 W 瞬盾格挡', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png`, apply: 'freeze' },
      ],
      stones: 195, merit: 55, lootItem: 'ice_lotus',
    },
    clan_enforcer: {
      id: 'clan_enforcer', name: '古月执法队', title: '二转执法执事', rank: 2, tier: 1, audioTier: 2, isCultivator: true, isPursuer: true,
      stage: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`, stageName: '古月山寨 · 执法围捕',
      hp: 1550, ess: 108, essRegen: 8.6,
      img: `${ART}/portraits/portrait_npc_clan_elder_v01.png`,
      damagedImg: `${ART}/portraits/portrait_npc_clan_elder_v01.png`,
      damagedLine: '“逆贼竟敢拒捕伤人！发响箭封锁山寨！”',
      skills: [
        { name: '执法青月刃', cost: 12, dmg: 80, cd: 1.95, vfx: 'moon', dao: 'rule', color: '#7bc6cf', guImg: `${ART}/gu_specimens/gu_moonlight_v02.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png` },
        { name: '禁锢族锁', cost: 18, dmg: 195, cd: 2.25, charge: 2.35, shieldBreak: 1.5, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`, apply: 'curse' },
      ],
      stones: 70, merit: 0, lootItem: 'clan_tally',
    },
    tie_pursuer: {
      id: 'tie_pursuer', name: '铁家缉凶卫', title: '三转铁卫精锐', rank: 3, tier: 1, audioTier: 3, isCultivator: true, isPursuer: true,
      stage: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`, stageName: '青茅古道 · 铁家围剿',
      hp: 3100, ess: 142, essRegen: 10.0,
      img: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      damagedImg: `${ART}/portraits_npcs/portrait_npc_western_caravan_guard_v01.png`,
      damagedLine: '“铁家天罗地网已布下，魔头插翅难逃！”',
      skills: [
        { name: '玄铁拘链', cost: 14, dmg: 118, cd: 1.95, vfx: 'crack', dao: 'rule', color: '#c89d4c', guImg: `${ART}/gu_specimens/gu_strength_iron_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`, apply: 'curse' },
        { name: '破魔合击', cost: 24, dmg: 320, cd: 2.2, charge: 2.35, shieldBreak: 1.65, vfx: 'pillar', dao: 'rule', color: '#d95547', guImg: `${ART}/gu_specimens/gu_all_out_effort_v01.png`, pathImg: `${ART}/icons/icon_path_rule_v01.png`, apply: 'bleed' },
      ],
      stones: 120, merit: 0, lootItem: 'iron_ore',
    },
    first_gen_guyue: {
      id: 'first_gen_guyue', name: '古月一代老祖', title: '五转 · 血鬼飞僵（铁索残躯）', rank: 5, tier: 2, audioTier: 3,
      isCultivator: true, phase2: true, isBloodSkullBoss: true,
      stage: `${ART}/story_bgs/bg_blood_spring_crypt_v01.png`, stageName: '血幕天华 · 周旋五转血僵',
      hp: 4750, ess: 175, essRegen: 11.6,
      img: `${ART}/portraits/portrait_first_gen_guyue_v01.png`,
      damagedImg: `${ART}/portraits/portrait_first_gen_guyue_v01.png`,
      damagedLine: '“不肖逆孙！竟敢趁镇魔铁索锁身，觊觎老祖的【血颅蛊】？！”',
      skills: [
        { name: '刀翅血蝠噬', cost: 14, dmg: 148, cd: 1.85, vfx: 'blood', dao: 'blood', color: '#cf483b', guImg: `${ART}/gu_specimens/gu_blood_moon_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`, apply: 'bleed' },
        { name: '血鬼尸甲', cost: 16, dmg: 0, shield: 290, cd: 2.15, vfx: 'jade', dao: 'blood', color: '#a6342a', guImg: `${ART}/gu_specimens/gu_flesh_bone_unity_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png` },
        { name: '血河狂蟒爆', cost: 28, dmg: 445, cd: 2.1, charge: 2.4, shieldBreak: 1.8, vfx: 'blood', dao: 'blood', color: '#d95547', cutIn: `${ART}/events/event_blood_skull_refinement_v01.png`, cutInDesc: '五转血煞破盾镇压 · Q 破招或 W 瞬盾硬抗', guImg: `${ART}/gu_specimens/gu_blood_skull_v01.png`, pathImg: `${ART}/icons/icon_path_blood_v01.png`, apply: 'bleed' },
      ],
      stones: 240, merit: 0, lootItem: 'blood_vial', lootGu: 'blood_skull',
    },
    bai_ningbing: {
      id: 'bai_ningbing', name: '白凝冰', title: '三转巅峰 · 北冥冰魄', rank: 3, tier: 3, audioTier: 4,
      isCultivator: true, phase2: true, isFinalBoss: true,
      stage: `${ART}/story_bgs/bg_blood_frost_peak_v01.png`, stageName: '三族大比 · 决战白相仙蛇',
      hp: 5250, ess: 178, essRegen: 11.8,
      img: PORTRAIT_ASSETS.baiMale,
      damagedImg: PORTRAIT_ASSETS.baiFury,
      damagedLine: '“哈哈哈哈！如此生死搏杀才够精彩！白相仙蛇，给我冻裂青茅山！”',
      skills: [
        { name: '白相寒霜刃', cost: 14, dmg: 156, cd: 1.8, vfx: 'ice', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png`, apply: 'freeze' },
        { name: '冰肌玉骨障', cost: 16, dmg: 0, shield: 300, cd: 2.1, vfx: 'jade', dao: 'ice', color: '#9cd2db', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png` },
        { name: '北冥冰魄绝爆', cost: 28, dmg: 470, cd: 2.05, charge: 2.4, shieldBreak: 1.75, vfx: 'ice', dao: 'ice', color: '#d0f2f7', cutIn: `${ART}/events/event_blood_frost_showdown_v01.png`, cutInDesc: '北冥寒霜倾山而下 · Q 破招或 W 瞬盾格挡', guImg: `${ART}/gu_specimens/gu_jade_skin_v01.png`, pathImg: `${ART}/icons/icon_path_ice_v01.png`, apply: 'freeze' },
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
      body: '青茅山寨西街市集人声鼎沸，青石板缝里飘着干药草与烤山芋的焦香。忽有一阵凄厉哭喊撕破喧闹——一名锦袍玉带、满身酒气的青年蛊师抬脚踹翻竹药篓，刚采的月兰嫩草洒满泥水，他伸手死死拽住惊惶挣扎的药农少女，靴尖碾着扑来苦求的老药农手背狂笑：“老狗，本少看上你家闺女和这筐月兰草，是赏你们凡人贱命三分脸面！我爹可是古月药堂执事家老，整条西街谁敢管我古月霸的闲事？！”\n\n四周数十名凡人商贩与低阶散修脸色发白、敢怒不敢言，纷纷退开半步垂下眼帘。你端着粗瓷茶碗立在街角茶棚阴影下，指尖轻叩碗沿，将长街百态尽收眼底——出手除害、冷眼夺利，抑或当街惹上药堂官势，全在一念之间。',
      choices: [
        { title: '拔蛊踏前，当街教训这个跋扈恶少', desc: '', seal: '出头', combat: 'market_bully', verdict: '人群骤然死寂！古月霸怒极反笑，一脚踢开药篓催动蛊虫迎面扑来——整条西街凡人商旅与低阶蛊师的目光，尽数落在你与这名官宦恶少的街斗之上！' },
        { title: '冷眼旁观不揽是非，趁乱拾走散落药材', desc: '', seal: '漠然', effect: { addItem: 'wild_herb', stones: 25, infamy: 6, flag: 'did_market_bully' }, verdict: '凡人蝼蚁的哀嚎与尊严与你何干？你面不改色搁下茶碗，顺手抄起滚进阴影里的几株阴苔毒灵芝与药篓跌出的散碎元石，头也不回地隐入西街人流。' },
      ],
    },
    academy_midterm_bet: {
      id: 'academy_midterm_bet', title: '学堂考核前夜 · 暗设盘口', tag: '原著支线 · 学堂风波',
      img: `${ART}/story_bgs/bg_guyue_rainy_inner_room_v01.png`,
      body: '考核前夜，冷雨斜斜掠过族学廊檐。演武坪外偏院里烛火低垂，几个素日跟在古月漠北身后的纨绔子弟正围着湿木案几低声起哄，私下摆开了赌局盘口——案头堆着一摞摞莹白元石，几乎全押甲等天骄古月方正稳坐头名，而你这个开窍仅四成四的丙等下资能否闯出风头，赔率竟被戏谑着抬到了一赔五。\n\n“哈哈，丙等下资能凑齐真元撑完两轮就烧高香了，谁押他谁脑子进水！”你倚在竹栏阴影外静静听着院中哄笑，唇角微不可察地挑起一分。这帮温室雏鸟至今还拿“资质高下”丈量生死强弱，根本未曾见识过五百年血海淬出的实战狠辣。',
      choices: [
        { title: '暗押自己杀出重围，实战横扫盘口', desc: '', seal: '破盘', effect: { stones: 85, merit: 25, flag: 'did_midterm_bet' }, verdict: '次日演武场上青月寒光与狠辣拳脚连克强手！散场后你冷眼从几名脸色惨白如纸的漠北跟班手里收走满袋赔付元石，满院死寂，连半句质疑都无人敢吐。' },
        { title: '两头做局哄抬赔率，趁势洗劫私房', desc: '', seal: '老千', effect: { stones: 115, infamy: 8, flag: 'did_midterm_bet' }, verdict: '前两轮你刻意藏拙卖破绽、诱得那帮阔少红着眼连番加注压上全部月例，末轮却雷霆翻盘一局通吃！正道规矩最讲愿赌服输，他们纵使咬碎槽牙也只能打落门牙往肚里咽。' },
        { title: '冷眼弃盘，借考核间隙潜修冲窍', desc: '', seal: '潜修', effect: { wall: 14, infamy: -6, flag: 'did_midterm_bet' }, verdict: '少年争强好胜的喧闹皆是过眼云烟。你未理会这局蝇头小利，反借全学堂人心浮躁、无人留意的空当闭门温养，空窍真元在静默中又凝实了厚厚一层。' },
      ],
    },
    gu_feeding_harvest: {
      id: 'gu_feeding_harvest', title: '古月药库 · 养蛊精料', tag: '原著养蛊 · 药库新货',
      img: `${ART}/events/event_tavern_boar_clue_v01.png`,
      body: '“养蛊、用蛊、炼蛊”，乃是南疆蛊师立身三要。月光蛊每日早晚须食月兰花瓣，配一株知心草方可省半；酒虫唯嗜百年青竹陈酿糟，白豕蛊偏爱野猪精肉，玉皮蛊则需以碎玉珠饲喂——若长久只靠粗劣食料勉强吊命，群蛊纵然不死，威能与轮转亦终归迟滞。\n\n暮色四合时，古月药库刚卸下一批自深山采来的月兰知心草、陈酿糟与新鲜野猪肉，湿漉漉的杉木箱码在库房偏院里尚未尽数入册，清冽草香混着酒韵隔着竹墙飘入夜风之中。',
      choices: [
        { title: '购入知心草与陈酿糟，细细饲喂空窍群蛊', desc: '', reqStones: 30, seal: '养蛊', effect: { stones: -30, feedBuff: 0.10, addItem: 'zhixin_grass', addItem2: 'bamboo_mash', wall: 10, fullHeal: true, flag: 'did_gu_feeding' }, verdict: '你挑出成色最上乘的知心草与青竹陈酿糟带回静室。夜色中，空窍群蛊饱食精料绽出前所未有的灵光，真元愈发凝练，还余下两份精纯食料留作后备。' },
        { title: '子夜潜入药库，顺手盗走库藏炼材与食料', desc: '', seal: '窃材', effect: { addItem: 'calm_incense', addItem2: 'boar_meat', infamy: 10, flag: 'did_gu_feeding' }, verdict: '子夜换岗那半柱香间隙，你如一缕青烟掠过药库高窗，避开巡逻蛊师只取走稳蛊香与鲜肉食料便悄然撤离，青砖上连半枚湿泥鞋印都未曾留下。' },
      ],
    },
    flower_mural_study: {
      id: 'flower_mural_study', title: '花酒暗窟 · 研读残壁手记', tag: '先知参悟 · 秘窟残壁',
      img: `${ART}/story_bgs/bg_flower_wine_cavern_v01.png`,
      body: '夜深人静，你执火折重返潮湿幽深的花酒二层石窟。摇曳昏黄的火光贴近冰冷青苔石壁，五转魔头花酒行者临死前以指骨刻下的数十行残缺炼道批注缓缓显现——字迹狂放癫狂，铁画银钩里透着化不开的怨气，落在你这位前世炼蛊宗师眼里，却处处暗合白玉、四味酒虫与隐鳞等合炼诀窍。\n\n石案阴影角落还残留着几道极隐蔽的石榫接缝，指节轻叩之下隐隐传出中空回响，似是当年仓促封存硬材时遗留的暗格。',
      choices: [
        { title: '默记五转炼道批注，顺手采走窟壁灵芝', desc: '', seal: '悟道', effect: { wall: 16, addItem: 'wild_herb', stones: 35, flag: 'did_flower_mural' }, verdict: '百年前五转魔道先辈的血泪体悟与你五百年阅历互相印证，刹那间豁然贯通！空窍真元随之剧烈共鸣冲刷窍壁，顺手采下的窟壁阴苔灵芝与石缝元石亦尽归囊中。' },
        { title: '撬开石案暗槽，专搜残余炼蛊硬材', desc: '', seal: '掘金', effect: { addItem: 'iron_ore', addItem2: 'calm_incense', flag: 'did_flower_mural' }, verdict: '寒刃顺着石缝精准一撬，锈蚀机括咔哒弹开！尘封百年的油纸包里整整齐齐码着玄铁沉矿与稳蛊安神香，正是冲击高转合炼最稀缺的硬通货。' },
      ],
    },
    caravan_night_recipe: {
      id: 'caravan_night_recipe', title: '商队夜市 · 识破废纸古材', tag: '炼蛊宗师 · 夜市散摊',
      img: `${ART}/story_bgs/bg_caravan_camp_night_v01.png`,
      body: '灯火阑珊的贾家蛤蟆商队外围，收摊前的杂货散摊渐渐冷清。一名满脸风霜的南疆游商正缩着脖子整理货担，脚边随意丢着一捆沾满油泥的焦黄残纸与几块黑黢黢、不起眼的沉重怪石，吆喝着当废铁矿渣贱卖换酒钱。\n\n你蹲下身指腹轻摩石棱，心底顿时一动——这哪是什么寻常废矿，分明是南疆深脉罕见的【玄铁沉矿】，而油纸夹层暗格里，更混藏着合炼三转【血月蛊】【棕熊本力蛊】的紧俏精材！偏巧不远处两名白家锦衣子弟正摇着折扇踱步过来。',
      choices: [
        { title: '不动声色，整捆买断这堆废料', desc: '', reqStones: 40, seal: '捡漏', effect: { stones: -40, addItem: 'iron_ore', addItem2: 'calm_incense', addItem3: 'blood_vial', flag: 'did_caravan_recipe' }, verdict: '游商掂着四十块元石暗笑你年轻不懂行买了堆破烂，却不知你转身入巷拆开油纸，玄铁沉矿、稳蛊香与血玉精血瓶三件三转奇材赫然静卧其中！' },
        { title: '借假鉴宝话术，高价转手坑给白家子弟', desc: '', seal: '倒手', effect: { stones: 95, infamy: 8, flag: 'did_caravan_recipe' }, verdict: '你三言两语抛出半真半假的南疆矿脉古典，把一块普通黑铁碴吹成秘藏玄金，引得路过的白家阔少如获至宝高价抢盘。待其兴冲冲离去，你袖中早已落袋近百块沉甸甸的元石。' },
      ],
    },
    xiong_pit_wager: {
      id: 'xiong_pit_wager', title: '熊家黑坊 · 暗庄斗蛊坛', tag: '黑市博弈 · 地下斗坛',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '穿过潮湿逼仄的地下石阶，熊家黑坊最深处的斗蛊坛人声鼎沸、劣质旱烟与血腥气呛得人眉心发紧。生锈铁笼之中，两只二转力道蛊虫正撞得甲壳火星四溅；黑庄管事满脸横肉高声吆喝着悬殊赔率，袖口却极隐蔽地往那只体型偏小的冷门劣虫身上弹了一缕几乎无色的缓散痹毒。\n\n你倚在油腻暗柱旁冷眼一瞥，嘴角浮起一丝冷嘲——蠢货庄家认错了药性！这味寒痹毒三息之后非但不会麻痹筋骨，反会彻底激起力道兽虫的狂性，待会儿被咬断头颅的，只会是庄家力捧的热门蛊！',
      choices: [
        { title: '反押冷门爆冷，静待黑庄赔付', desc: '', seal: '洞烛', effect: { stones: 105, addItem: 'bone_jar', flag: 'did_xiong_wager' }, verdict: '果不出三息！那只冷门劣虫复眼骤红、发狂扑碎了热门蛊的厚重胸甲！满场哗然怒骂之中，黑庄管事脸色铁青如炭，却慑于黑坊赌约规矩，只得乖乖赔出百余元石与一罐阴尸煞露。' },
        { title: '趁散场混乱黑吃黑，直接截杀庄家', desc: '', seal: '黑手', effect: { addItem: 'bronze_relic', infamy: 14, flag: 'did_xiong_wager' }, verdict: '赌局散场、暗巷无人，你冷不防自石阶阴影暴起一击毙敌、利落抹去血迹。摸尸搜出的竟是一枚连黑庄管事都舍不得动用的珍稀【青铜舍利蛊】！' },
      ],
    },
    bai_outpost_scout: {
      id: 'bai_outpost_scout', title: '白家前哨 · 窥探十绝冰气', tag: '先知探营 · 暗探白家',
      img: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`,
      body: '寒夜无月，霜风割面。自野外混战显露端倪之后，你敛去浑身气息潜至白家寨北麓竹楼外，只见楼前明暗哨卫比往日森严了数倍，几名白家三转家老进出廊庑时眉心深锁、惶恐难掩——忽有一阵刺骨幽蓝的寒雾从后院窗棂缝隙悄然逸出，檐下十余株碗口粗的青竹瞬息咔嚓脆响，眨眼间尽数冻成晶莹欲裂的冰柱。\n\n五百年先知瞬间印证了一切：白凝冰的北冥冰魄十绝体，已彻底滑向失控临界！寒雾吞吐的刹那，他每次催动冰魄真元起手时的半息滞涩节律，正毫无保留地暴露在寒夜霜风之中。',
      choices: [
        { title: '冒寒贴近，记下冰魄起手破绽并采冰莲', desc: '', seal: '破绽', effect: { addItem: 'ice_lotus', flags: ['scouted_bai', 'bai_saw_flaw'] }, verdict: '顶着几乎冻裂皮肉的森寒霜潮，你死死刻下北冥冰魄起手运元的半息死角，顺手采走墙根寒气孕育的【寒玉冰莲】——再与白凝冰正面交锋，他的起手杀招休想轻易伤你！' },
        { title: '暗放假信，挑拨白熊两寨猎队火并', desc: '', seal: '离间', effect: { stones: 95, addItem: 'blood_vial', infamy: 10, flags: ['scouted_bai', 'bai_provoked_war'] }, verdict: '两封字迹仿得天衣无缝的挑衅密信悄然掷入竹林，不出半个时辰白熊两寨巡逻队便在山涧大打出手。你端坐高枝看罢好戏，从容摸走战场散落的元石与精血瓶。' },
      ],
    },
    xiong_blood_secret: {
      id: 'xiong_blood_secret', title: '青茅暗秘 · 残破地脉卷', tag: '先知暗线 · 地脉异卷',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '在熊家黑坊最偏僻阴暗的古旧书摊角落，油灯如豆。你凭五百年阅历一眼认出一页夹在发霉杂书里、无人识货的焦黄古卷——边角早已被蠹虫啃得残缺不全，入手却犹自透着一丝与青茅灵泉相似的奇异温热。\n\n残卷上用极古老的南疆密文，零碎勾勒着古月山腹百年地脉异温与一处深埋地底的隐秘阵眼脉络，唯独卷尾最关键的落款与核心图样早已被利刃生生刮去，只留一片令人不安的焦黑空白。',
      choices: [
        { title: '买断焦黄地脉残卷，当场焚去余页', desc: '', reqStones: 45, seal: '秘录', effect: { stones: -45, infamy: 6, addItem: 'blood_vial', bloodClue: 'record' }, verdict: '你不动声色付清元石收走残卷与旁侧精血瓶，转身拐入无人暗巷将残页焚成飞灰——这桩深埋青茅山腹的百年隐秘，世上多一人知晓便多一分变数。' },
        { title: '默记地脉走向，顺手在暗巷截杀摊主', desc: '', seal: '黑手', effect: { stones: 35, infamy: 14, bloodClue: 'record' }, verdict: '密文与地脉异温节点已一字不差刻进脑海。暗巷寒光一闪，摊主甚至没来得及喊出半声便瘫软倒地——唯有死人，永远不会走漏半点风声。' },
      ],
    },
    clan_blood_key: {
      id: 'clan_blood_key', title: '宗祠禁阁 · 阴荒祖训残帛', tag: '先知暗线 · 祖训残帛',
      img: `${ART}/events/event_aperture_awakening_v01.png`,
      body: '狼潮压境、警钟彻夜鸣响，古月宗祠外围守卫已被尽数抽调至摇摇欲坠的竹木寨墙。空荡幽暗的祠堂里长明灯被穿堂冷风吹得明灭不定，百余座漆黑冰冷的先祖木牌静静矗立在缭绕香烟之后。\n\n你绕到初代祖师牌位后方，指尖轻按一处被百年香灰掩盖的暗榫——石壁无声滑开寸许，一卷封存极深的暗金丝帛静静躺于其中，寥寥八字墨迹森冷刺骨：“古月阴荒，天下惊惶”，帛尾更绘着一道直指灵泉最深处的诡秘暗纹，脚下青砖隐隐传来沉闷脉动。',
      choices: [
        { title: '默记阴荒祖训与暗纹走向，不动声色合拢暗格', desc: '', seal: '窥秘', effect: { infamy: 8, bloodClue: 'key' }, verdict: '短短数句初代遗训与灵泉暗纹已尽数印入识海。古月氏百年前封存的隐秘，绝非寻常正道家族那么简单——早一步洞悉山腹暗流，危局将至时便多一分翻盘筹码。' },
        { title: '此地凶险莫测，不留痕迹悄然退出宗祠', desc: '', seal: '克制', effect: { infamy: -6 }, verdict: '你凝视暗格中的暗金丝帛片刻，终究缓缓推回石榫。青茅山暗流深不见底，与其盲目探火，不如先蓄足自身实打实的修为与战力。' },
      ],
    },
    clan_attitude_shift: {
      id: 'clan_attitude_shift', title: '古月族街 · 世态冷暖', tag: '寨内众生 · 族人眼色',
      img: `${ART}/story_bgs/bg_academy_martial_courtyard_v01.png`,
      body: '午后薄雾笼罩古月族街，青竹茶棚里坐着几名议论战备与例俸的旁系族兄，以及舅父古月冻土手下的几名管事。见你步入茶巷，几人先是一怔，随即神色各异地压低了声气——青茅山寨最势利、也最灵敏的从来不是巡山暗哨，而是这群察言观色的族中人情。\n\n茶碗轻碰，言语间既有试探你如今底细的虚情客套，也夹着几房管事互相倾轧、暗吞战备元石的细碎漏风。',
      choices: [
        { title: '顺势端起架子敲打几句，收下众人递来的礼敬', desc: '', seal: '立势', effect: { stones: 65, merit: 22, flag: 'did_clan_attitude' }, verdict: '你神色冷淡、只轻描淡写点出几句修为与商路，那群平日最会见风使舵的族人顿时连连赔笑奉上孝敬元石，并替你在族堂记上一笔体面人情。' },
        { title: '不动声色套出各房私吞战备的暗账把柄', desc: '', seal: '挟制', effect: { stones: 95, addItem: 'calm_incense', infamy: 10, flag: 'did_clan_attitude' }, verdict: '几句似真似假的试探，便叫一名心虚的药库管事露了马脚。散席后他在暗巷里颤巍巍塞来近百元石与一匣稳蛊香，只求你烂在肚子里。' },
        { title: '冷眼拂袖而去，懒与这群凡俗族人虚耗光阴', desc: '', seal: '孤行', effect: { wall: 15, infamy: -4, flag: 'did_clan_attitude' }, verdict: '昔日轻贱与今日奉承，本质皆是弱者依附强者的低劣把戏。你一字未留转身离去，反在清静心境中让空窍真元愈发澄澈凝实。' },
      ],
    },
    street_gratitude_whisper: {
      id: 'street_gratitude_whisper', title: '青茅西街 · 药农暗报', tag: '市井回响 · 民望暗助',
      img: `${ART}/events/event_tavern_boar_clue_v01.png`,
      body: '暮雨初歇，你行经西街僻静药巷时，一道佝偻身影悄然从竹门后探出——竟是当日在市集险些遭古月霸凌辱的老药农与他的女儿！老汉紧张地四下张望两眼，忙把你让进堆满干草的狭小后院，颤抖着双手捧出一只油纸包与半张歪歪扭扭炭笔画就的巷道草图。\n\n“恩公莫怪老汉多事……自打您那日替咱们出头，药堂执事家的狗腿子便总在西街打转。这是俺闺女冒雨上后山悬崖采来的野灵芝，还有小老儿偷偷记下的执法暗哨换岗空当与药堂执事私卖族药的账头——凡人报不了大恩，只盼能替恩公挡一分灾！”',
      choices: [
        { title: '收下灵芝与暗哨图，顺手掷下几块碎石安抚凡人', desc: '', reqStones: 15, seal: '施恩', effect: { stones: -15, addItem: 'wild_herb', wall: 12, praise: 1, fullHeal: true, flag: 'did_street_gratitude' }, verdict: '几块微不足道的碎石，换得父女二人感激涕零、愿作你在西街最忠实的耳目。你服下鲜药调息，气血尽复，市井口碑在底层街坊间悄然传开。' },
        { title: '循着老汉记下的私药账头，夜里直接反敲药堂执事一笔', desc: '', seal: '反噬', effect: { stones: 110, addItem: 'blood_vial', infamy: 12, flag: 'did_street_gratitude' }, verdict: '凡人送上门的把柄不用白不用！子夜一封匿名密信钉在药堂执事门框上，次日黎明前，那老家伙便乖乖托人把封口重金与血玉瓶送到了指定暗桩。' },
        { title: '只取药草调息，冷声告诫他们速离是非之地', desc: '', seal: '清冷', effect: { addItem: 'wild_herb', wall: 10, infamy: -6, flag: 'did_street_gratitude' }, verdict: '你面无表情收走药草，只留下一句“山寨将乱，早作打算”便隐入雨雾。并非心存慈悲，只是不愿让一双毫无修为的凡人坏了自己行踪。' },
      ],
    },
    bai_gate_friction: {
      id: 'bai_gate_friction', title: '白家寨门 · 截矿争锋', tag: '三寨冲突 · 白家前哨',
      img: `${ART}/story_bgs/bg_bamboo_path_moonlight_v01.png`,
      body: '青茅北麓寒雾缭绕，白家寨外石桥口一片喧嚷。一队身披青白短甲的白家巡逻蛊师正横枪拦住几辆满载黑沉矿石的骡车，为首那名白家执事冷笑着踢翻车辕：“青茅山北坡矿脉本就该归我白家管辖！古月氏那帮缩头乌龟守着残泉拾人牙慧，如今连过路铁矿都想分一杯羹？连车带矿，统统扣回白家寨！”\n\n押车的几名古月外门杂役与凡人矿工被寒霜蛊气压得面如土色，不敢动弹。你负手立在桥畔竹林高坡上，将三寨剑拔弩张的火药味尽收眼底。',
      choices: [
        { title: '亮明身份逼退白家执事，趁势截留最精纯的玄铁矿', desc: '', seal: '争锋', effect: { addItem: 'iron_ore', stones: 45, merit: 32, flag: 'did_bai_gate_friction' }, verdict: '你缓步踏上石桥、冷声援引三寨分界旧约，白家执事忌惮此刻提前挑起三寨全面火并，咬牙怒哼撤退；押车杂役感恩戴德呈上矿税，你则顺手挑走了品相最好的玄铁沉矿。' },
        { title: '暗中弹石惊马放火，趁白家守卫大乱摸走押队血材', desc: '', seal: '搅局', effect: { addItem: 'blood_vial', stones: 85, infamy: 12, flag: 'did_bai_gate_friction' }, verdict: '石桥骤然大乱，受惊骡马撞翻寒霜阵脚，白家与古月杂役顿时推搡成一团！你趁着滚滚烟尘如鬼魅般掠过车尾，顺走白家执事随身血玉瓶与整袋矿银扬长而去。' },
        { title: '冷眼观摩白家结阵套路，顺道暗助凡人矿工绕道脱身', desc: '', seal: '观势', effect: { wall: 12, addItem: 'calm_incense', praise: 1, flag: 'did_bai_gate_friction' }, verdict: '你不沾半点三寨意气之争，只冷静记下白家寒霜巡队的结阵破绽，顺手替惊魂未定的矿工指了条溪谷退路，换得老矿头悄悄奉上的一匣防瘴安神香。' },
      ],
    },
    xiong_broker_deal: {
      id: 'xiong_broker_deal', title: '熊家黑坊 · 鬼面掮客', tag: '黑市交易 · 正邪掮客',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '熊家黑坊最隐蔽的地下暗阁里暗朱灯笼低垂，一名戴着半截青铜鬼面的枯瘦掮客独坐红木案后。案上并排摆着一只渗出阴寒尸气的黑漆长匣，以及两封贴着古月与白家私印的暗账密函。\n\n鬼面下传出沙哑轻笑：“青茅山三寨的火药桶早就堆满啦，正道讲究遮羞布，魔道讲究活命粮。客官眼毒步稳，绝非寻常散修——今夜这桩烫手买卖，不知客官是要买炼蛊硬货，还是要做笔无本的情报生意？”',
      choices: [
        { title: '付清元石，整匣买断这批烫手尸血暗材', desc: '', reqStones: 55, seal: '买断', effect: { stones: -55, addItem: 'bone_jar', addItem2: 'blood_vial', addItem3: 'ancient_recipe', flag: 'did_xiong_broker' }, verdict: '鬼面掮客干脆利落收石交匣。回到暗处掀开漆盖，阴尸煞露罐、血玉精血瓶与一卷残破古蛊方齐齐映入眼帘——这笔买卖赚得盆满钵满！' },
        { title: '抛出古月与白家巡防虚实，换取黑市重酬与安神香', desc: '', seal: '倒卖', effect: { stones: 105, addItem: 'calm_incense', infamy: 14, flag: 'did_xiong_broker' }, verdict: '几条随口抛出的三寨巡防换岗虚实，瞬间令鬼面掮客眼底发亮。对他而言这是走私大赚的命脉，对你而言不过是毫无留恋的廉价筹码。' },
        { title: '佯作正道暗探冷点其销赃死穴，反诈一笔封口重礼', desc: '', seal: '诈财', effect: { stones: 70, addItem: 'clan_tally', merit: 25, flag: 'did_xiong_broker' }, verdict: '你冷笑着报出黑坊昨夜接赃的几笔正道失物，鬼面掮客以为撞上了外山暗探，惊疑之下立刻奉上元石与一枚来路干净的青铜虎符息事宁人！' },
      ],
    },
    tiepost_smuggler_net: {
      id: 'tiepost_smuggler_net', title: '古道石关 · 雾涧截货', tag: '关口暗流 · 铁家封山',
      img: `${ART}/story_bgs/bg_mountain_pass_checkpoint_v01.png`,
      body: '五转神捕铁血冷携铁若男进驻青茅古道后，石关昼夜盘查森严，山外运入的盐铁与珍稀炼材骤然断绝。黄昏浓雾压境时，一队企图绕过石关偷运禁材的熊家走私客与散修被铁家暗哨察觉，玄铁弩箭破空呼啸，慌乱中几口贴着商帮封条的铁木箱轰然翻滚进山涧乱草丛。\n\n浓雾翻涌，崖上是步步紧逼的铁家精锐哨兵，崖底是走投无路的走私散修与无人看管的跌落奇材——乱局之中，正是最肥的猎场。',
      choices: [
        { title: '趁双方交火混乱，潜入雾涧独吞跌落铁箱珍材', desc: '', seal: '截货', effect: { addItem: 'iron_ore', addItem2: 'ice_lotus', infamy: 12, flag: 'did_tiepost_smuggler' }, verdict: '趁着铁家弩箭压制走私客的十余息空当，你如黑影般掠入浓雾涧底，利落劈开封条卷走玄铁沉矿与一株寒玉冰莲，转瞬消失在山林深处！' },
        { title: '向石关放箭指明走私客藏身处，借铁家之手领赏洗白', desc: '', seal: '借刀', effect: { stones: 80, merit: 35, infamy: -14, flag: 'did_tiepost_smuggler' }, verdict: '一道冷箭精准惊动铁家暗哨，走私散修瞬间被铁链擒拿。守关铁卫见你助官缉私，依南疆正道规矩拨下赏石并替你在卷宗里记上一笔清白功绩。' },
        { title: '替走私散修指一条隐蔽绕关兽径，收取带路重酬', desc: '', seal: '放行', effect: { stones: 90, addItem: 'bamboo_wine', praise: 1, flag: 'did_tiepost_smuggler' }, verdict: '几名走私散修得以带着大半货箱逃出生天，临别千恩万谢奉上重金与一葫芦南疆陈酿，连带着青茅外寨散修圈里都传起了你的隐秘名声。' },
      ],
    },
    corpse_rogue_hunt: {
      id: 'corpse_rogue_hunt', title: '熊家暗阁 · 阴尸散人', tag: '黑市强敌 · 流亡尸修',
      img: `${ART}/events/event_black_market_scheme_v01.png`,
      body: '熊家黑坊最深处的潮湿石室门帘半掩，浓烈尸臭混着冷草药气扑面而来。案前一名披着破烂灰袍的三转尸道流亡散修正在拨弄数只渗出黑雾的瓷罐，腰间悬着一只嘶嘶作响的毛僵蛊与剧毒囊袋——此人乃被南疆数家正道联合悬赏的【阴尸散人】，近来借狼潮混乱潜入黑坊兜售毒煞。\n\n他察觉门外脚步，阴恻恻回过头，浑浊眼珠死死盯住你腰间空窍气息：“桀桀，好鲜嫩的真元……送上门的药引，老夫就不客气了！”',
      choices: [
        { title: '迎步踏入石室，正面格杀这名流亡尸修夺蛊', desc: '', seal: '截杀', combat: 'corpse_elder', verdict: '寒风骤起，石室铁门轰然闭合！阴尸散人怪笑一声催动毛僵尸煞扑面而来，幽暗地下室瞬间沦为生死斗法场！' },
        { title: '冷笑退后半步，以三十元石换取其手头毒煞暗材', desc: '', reqStones: 30, seal: '交易', effect: { stones: -30, addItem: 'bone_jar', flag: 'did_corpse_rogue' }, verdict: '阴尸散人掂了掂沉甸甸的元石，阴笑着抛来一罐封存完好的阴尸煞露。魔道中人只认利益，不愿白白火并亦合情理。' },
      ],
    },
    wolf_medicine_extort: {
      id: 'wolf_medicine_extort', title: '漠府登门 · 敲诈古月漠尘', tag: '原著筹谋 · 家老博弈',
      img: `${ART}/story_bgs/bg_guyue_rainy_inner_room_v01.png`,
      body: '大狼潮余烟未散，铁家神捕车驾又已抵山，古月山寨内忧外患。你披着新晋三转家老黑袍，神色平淡地踏进漠脉主院——堂上坐着的正是古月漠北的亲爷爷、漠脉实权三转老家老【古月漠尘】。\n\n你未动一兵一卒，只将战时家老律条、漠脉往年克扣族产的旧账与几句不轻不重的暗示轻轻搁在紫檀茶案上。古月漠尘枯瘦手背青筋暴跳、眼底杀机翻涌，却偏偏忌惮你三转家老的合法身份与眼下铁家在山的微妙局势，不得不忍痛开库议价！',
      choices: [
        { title: '寸步不让，硬榨重金元石与两只疗蛊【生铁蛊】', desc: '', seal: '狠榨', effect: { stones: 180, addItem: 'raw_iron_gu', addItem2: 'raw_iron_gu', infamy: 8, flag: 'did_extort_mochen' }, verdict: '古月漠尘咬碎钢牙，铁青着脸令人捧出沉甸甸的元石钱箱与两只煤球般的二转【生铁蛊】——既充盈了催动元泉宝莲的巨资，更彻底备齐了修复锯齿金蜈断齿的专药！' },
        { title: '留三分余地，取百二十石、生铁蛊与安神香', desc: '', seal: '分寸', effect: { stones: 120, addItem: 'raw_iron_gu', addItem2: 'calm_incense', merit: 15, flag: 'did_extort_mochen' }, verdict: '你点到即止收下百二十块元石、生铁蛊与稳蛊安神香。古月漠尘虽满心怨毒，面上却也挑不出半点违背族规的错处，魔头在光明中行走的筹码又厚重一分。' },
      ],
    },
  };

  /* ==================== 4 套 2A 流派共鸣 + 前世残招雏形 ==================== */
  const SYNERGIES = [
    {
      id: 'blood',
      name: '血道共鸣',
      short: '血道',
      passive: '对流血目标伤 +14% · 对流血目标触发 6% 噬血',
      reqText: '战槽配齐 2 只血/金刃蛊（血月/锯齿金蜈/血颅），或血月配月芒',
      match: (set) => {
        const c = ['blood_moon', 'chainsaw', 'blood_skull'].filter((id) => set.has(id)).length;
        return c >= 2 || (set.has('blood_moon') && set.has('moon_blade')) || (set.has('blood_skull') && set.has('moonlight'));
      },
      km: {
        name: '血海残刃 · 饮血斩',
        shortName: '饮血斩',
        img: `${ART}/events/event_blood_skull_refinement_v01.png`,
        desc: '承前世五转血道霸主根底，四重腥红血刃无视护盾、饮血续命并附流血！',
        hits: 4,
        baseMult: 72,
        vfx: 'blood',
        dao: 'blood',
        shieldGain: 60,
        leech: 0.15,
        apply: 'bleed',
      },
    },
    {
      id: 'strength',
      name: '力道共鸣',
      short: '力道',
      passive: '全伤 +16% · 碎盾 1.8× · 破盾或每 3 次力蛊触发【力道震荡】追伤震退加盾',
      reqText: '战槽配齐 2 只力/硬甲蛊（白豕/黑豕/棕熊本力/天蓬）',
      match: (set) => ['white_boar', 'black_boar', 'bear_strength', 'canopy'].filter((id) => set.has(id)).length >= 2,
      km: {
        name: '残招 · 兽影撼岳拳',
        shortName: '兽影拳',
        img: `${ART}/killer_moves/km_myriad_self_v01.png`,
        desc: '激荡双猪熊力气血虚影重重轰落，暗合前世力道大宗师残意雏形，碎盾破甲并震退敌势！',
        hits: 4,
        baseMult: 82,
        vfx: 'crack',
        dao: 'strength',
        shieldGain: 95,
        delayEnemy: 0.8,
      },
    },
    {
      id: 'ghost_poison',
      name: '幽毒尸魂',
      short: '毒魂',
      passive: '对毒/反噬伤 +22% · 施蛊削敌 9 元 · 蛊毒跳伤 +40% 且压敌回元 -18%',
      reqText: '战槽配齐 2 只暗/毒/尸蛊（隐鳞/爱别离/影殇/毛僵）',
      match: (set) => ['stealth_scales', 'love_parting', 'shadow_wound', 'hairy_zombie'].filter((id) => set.has(id)).length >= 2,
      km: {
        name: '影殇毒尸阵',
        shortName: '毒尸阵',
        img: `${ART}/killer_moves/km_reverse_flow_seal_v01.png`,
        desc: '催动游僵毒煞与影殇反噬结成阴阵，厚盾护身、抽空敌 32 真元并贯入四道阴毒！',
        hits: 4,
        baseMult: 74,
        vfx: 'soul',
        dao: 'zombie',
        shieldGain: 120,
        drainEss: 32,
        apply: 'curse',
      },
    },
    {
      id: 'thunder_moon',
      name: '雷月双绝',
      short: '雷月',
      passive: '战槽冷却 -20% · 轮转降至 0.72s · 每 3 击追加 45% 雷芒与 2s 电身闪避护盾',
      reqText: '战槽配齐雷翼蛊 ＋ 任意月/金刃蛊（月光/月芒/血月/锯齿金蜈）',
      match: (set) => set.has('thunder_wings') && ['moonlight', 'moon_blade', 'blood_moon', 'chainsaw'].some((id) => set.has(id)),
      km: {
        name: '残招 · 雷月指剑',
        shortName: '雷月剑',
        img: `${ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
        desc: '借雷翼与月刃凡蛊摹仿前世剑道残意，五道疾电月芒穿透护体真元！',
        hits: 5,
        baseMult: 62,
        vfx: 'thunder',
        dao: 'thunder',
        shieldGain: 80,
      },
    },
  ];

  function resolveAllSynergies(equippedIds = [], rank = 2) {
    const normalized = (equippedIds || []).map((id) => LEGACY_GU_MAP[id] || id);
    const set = new Set(normalized.filter((id) => GU_DB[id] && !GU_DB[id].dormant));
    const scale = rank <= 1 ? 0.62 : rank === 2 ? 0.78 : rank >= 4 ? 1.22 : 1.0;
    return SYNERGIES.filter((s) => s.match(set)).map((found) => ({
      id: found.id,
      name: found.name,
      short: found.short,
      passive: found.passive,
      reqText: found.reqText,
      km: {
        ...found.km,
        mult: Math.round(found.km.baseMult * scale),
      },
    }));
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
        ev.body = '狼潮压境、山寨风雨飘摇，昔日喧闹的古月族街早已人心惶惶。两名曾轻慢过你的漠脉管事与舅父古月冻土手下的帮闲在街角撞见步履从容的你——刹那间，三转家老隐隐外泄的凛冽寒威压得几人呼吸窒滞、双膝发软，再不见半分往日骄横。\n\n一名管事颤抖着捧出私藏的战备钱袋，声音发劈地挤出笑脸：“方、方源大人息怒……过去小人有眼无珠，这些元石与秘藏全当孝敬，只求大人大劫来时高抬贵手！”';
        ev.choices[0].title = '冷眼收下众人惊惶奉上的保命财帛';
        ev.choices[0].verdict = '昔日高高在上的族老走狗，此刻在绝对实力面前卑微如尘。你面不改色收走厚重钱袋与族功账牌，半句虚言也未多赐。';
      } else if (clanWanted || killed.clan_genius || killed.market_bully) {
        ev.title = '暗巷偶遇 · 闻风丧胆';
        ev.tag = '通缉流亡 · 漠脉胆寒';
        ev.body = '暮雾低垂的竹巷拐角，两名昔日在族学里跟在古月漠北身后冷嘲热讽的纨绔子弟刚喝完花酒走出来，迎面撞上压低斗笠的你。借着昏黄灯笼看清你帽檐下那双冷酷眸子的刹那，两人酒意瞬间吓醒，脸色惨白如鬼——谁不知你是个连当众见血、遭执法堂通缉都毫发无损的狠人？\n\n两人嘴唇哆嗦着连“抓通缉犯”四个字都不敢喊出口，反倒吓得连连后退，生怕你顺手灭口。';
        ev.choices[0].title = '冷笑逼近半步，顺手收走两人身上的封口买命钱';
        ev.choices[0].verdict = '那两名阔少抖着手把钱袋与腰牌一股脑塞进你怀里，连滚带爬逃进夜雾——比起虚无缥缈的族规，还是脖子上的脑袋更紧要。';
        ev.choices[1].title = '逼问各房执法巡逻暗哨与私吞账目，借机敲诈一笔';
        ev.choices[1].verdict = '死亡威压之下，二人竹筒倒豆子般吐出药库管事私吞战备的暗账与巡捕盲区，连带奉上一匣稳蛊安神香换得活路。';
      } else if (defeated.clan_genius || (G.rank || 1) >= 2) {
        ev.title = '古月族街 · 趋炎附势';
        ev.tag = '立威分家 · 世态骤变';
        ev.body = '午后薄雾笼罩古月族街，青竹茶棚里坐着几名昔日对你嗤之以鼻的旁系族兄与舅父古月冻土手下的管事。见你步入茶巷，几人想到你在学堂演武坪震慑同辈、修为节节攀升的凶名，立刻一改昔日轻贱嘴脸，慌忙起身拱手陪笑让座奉茶。\n\n言谈间百般奉承你“深藏不露、绝非池中之物”，话里话外却又暗暗打探你的元石门路，顺带漏出了各房互相倾轧、私吞战备物资的几笔暗账。';
      } else {
        ev.title = '古月族街 · 轻贱漏风';
        ev.tag = '隐忍藏锋 · 族人轻慢';
        ev.body = '午后薄雾笼罩古月族街，青竹茶棚里几名旁系族兄与舅父古月冻土家的管事正摇着茶碗高谈阔论。瞥见你孤身步过竹帘，几人压根没把你这个开窍仅四成四、隐忍低调的丙等少年放在眼里，嗤笑两声便自顾自继续吹嘘起来。\n\n正因把你视作无害庸才，这群蠢货毫无防备，三言两语间便把各房私下克扣例俸、暗吞战备元石的肮脏勾当漏了个七七八八。';
      }
    } else if (eventId === 'street_gratitude_whisper') {
      if (clanWanted) {
        ev.title = '西街地窖 · 凡人暗助';
        ev.tag = '通缉避风 · 民望回响';
        ev.body = '暮雨如织，街口不时掠过举着松脂火把的古月执法巡逻队。你刚拐进西街僻静药巷，一道佝偻身影便迅速拉开半扇木门把你迎进堆满药草的狭小地窖——竟是当日在市集险些遭古月霸凌辱的老药农父女！\n\n老汉顾不上擦去满头冷汗，双手捧出一包鲜采野灵芝与炭笔画就的暗哨换岗图，压低嗓门道：“恩公遭了通缉，西街老百姓心里都明白您是为除恶惹的官司！执法队刚往东巷查去了，这包灵芝和药堂执事私卖族药的账头您快拿去，算小老儿父女报答救命之恩！”';
      } else if (killed.market_bully) {
        ev.body = '暮雨初歇，你行经西街僻静药巷时，当日在市集险些遭古月霸凌辱的老药农父女悄然自竹门后迎出，将你请进后院双手奉上一只油纸包与炭笔草图。\n\n老汉眼眶泛红、声音压得极低：“恩公那日当街斩了古月霸，满街凡人私下里无不拍手称快！只是药堂执事发了疯似的暗中记仇——这是闺女冒雨采来的深山野灵芝，还有小老儿偷偷记下的药堂执事私卖族药账头，只盼能替恩公添一分凭仗！”';
      }
    } else if (eventId === 'academy_midterm_bet' && clanWanted) {
      ev.title = '西街暗盘 · 缉拿赌局';
      ev.tag = '通缉风波 · 漠脉暗盘';
      ev.body = '秋雨斜掠西街偏院，几名曾跟在古月漠北身后的纨绔子弟正围着油灯低声起哄，竟拿你身负古月执法堂通缉一事私下摆开了暗盘——案头堆满元石，全押你这个丙等通缉犯撑不过五日便会被执法队锁拿归案，押你安然脱身反客为主的赔率高得离谱。\n\n你压低斗笠倚在竹墙暗影外冷笑一声。这帮温室雏鸟不知死活，正好替你凑一笔流亡军资！';
      ev.choices[0].title = '乔装借散修之手反押自己脱身，数日后如期收割盘口';
      ev.choices[0].verdict = '几日后你照旧在山野间来去自如，执法队扑了个空！匿名散修替你冷笑着收走满袋赔付元石，几个漠脉阔少赔得脸色发绿却连苦主都找不着。';
      ev.choices[1].title = '放出假行踪哄抬抓捕赔率，趁夜洗劫暗盘钱箱';
      ev.choices[1].verdict = '你刻意漏出几条假脚印诱得阔少们红着眼倾囊加注，次夜却如鬼魅般潜入偏院一锅端走全部赌资，留下一院鸡飞狗跳！';
    } else if (eventId === 'gu_feeding_harvest' && clanWanted) {
      ev.body = '“养蛊、用蛊、炼蛊”，乃是南疆蛊师立身三要。月光蛊须食月兰花瓣与知心草，酒虫唯嗜百年青竹陈酿糟——若长久靠粗劣食料勉强吊命，群蛊威能终归迟滞。\n\n今夜古月药库刚卸下一批深山知心草与陈酿原浆，虽因你身负通缉、药库正门盘查森严无法公开采买，但偏院高墙之下守备松懈，亦有黑市药贩愿收元石暗中代为截购。';
      ev.choices[0].title = '托黑市药贩暗中截购知心草与陈酿糟，细细饲喂空窍群蛊';
    } else if (eventId === 'bai_gate_friction' && (flags.tie_framed_bai || flags.jia_framed_bai)) {
      ev.body = '青茅北麓寒雾缭绕，白家寨外石桥口剑拔弩张！近来因你暗中把铁家神捕与商队失踪脏水引向白家，白家高层正焦头烂额、怒火中烧——此刻一队白家精锐巡逻蛊师干脆拿古月氏撒气，横枪扣住几辆满载黑沉矿石的骡车，为首执事冷喝着要将整支矿队连车带矿强行吞下！\n\n押车的古月杂役与凡人矿工瑟瑟发抖。你负手立在桥畔竹林高坡上，冷眼看着自己亲手点起的这把三寨烈火。';
    } else if (eventId === 'xiong_broker_deal' && (clanWanted || tieWanted)) {
      ev.body = '熊家黑坊最隐蔽的地下暗阁里暗朱灯笼低垂，一名戴着青铜鬼面的枯瘦掮客独坐红木案后，案上摆着渗出阴寒尸气的黑漆匣与两封三寨密函。\n\n鬼面下传出沙哑轻笑，一眼点破你斗笠下的底细：“嘿嘿，背着通缉令还敢独闯黑坊的狠角色，最懂什么叫‘钱留不住命、硬货才保命’。青茅三寨的火药桶快炸了——客官今夜打算买暗材，还是拿三寨虚实换笔横财？”';
    } else if (eventId === 'tiepost_smuggler_net' && (flags.tie_gravely_wounded || tieWanted)) {
      ev.body = flags.tie_gravely_wounded
        ? '铁若男在古道石关遭你重创撤离后，接管关口的铁家缉凶卫杀气更盛、昼夜封山搜查！黄昏浓雾压境时，一队企图绕关偷运禁材的熊家走私客撞上铁卫暗哨，玄铁弩箭呼啸破空，几口贴着封条的铁木箱轰然翻滚进山涧乱草丛。\n\n崖上是杀意森寒的铁家精锐，崖底是无人看管的跌落奇材与亡命散修——乱局之中，正是最肥的猎场。'
        : '铁家缉凶令传遍古道之后，石关盘查森严滴水不漏。黄昏浓雾压境时，一队绕关偷运禁材的熊家走私客被追捕你的铁家暗哨意外撞破，玄铁弩箭骤雨般倾泻，几口贴着商帮封条的铁木箱轰然滚入山涧草丛。\n\n借着浓雾遮蔽与铁卫分神的良机，这批无人看管的南疆奇材尽在咫尺。';
    } else if (eventId === 'wolf_medicine_extort' && (flags.mobei_crippled || killed.clan_genius)) {
      ev.body = '大狼潮余烟未散，铁家神捕又已抵山，漠脉人心惶惶。你披着三转家老黑袍踏入漠府正堂，堂上老家老【古月漠尘】一见你面，想到爱孙古月漠北昔日折在你手里的旧账，枯手猛地捏碎了紫檀茶盏！\n\n然而此刻你已是三转家老，又手握漠脉战时违纪的实锤把柄。古月漠尘死死瞪着你冷漠无波的双眼，终究不敢在铁家眼皮底下撕破脸皮，只得屈辱地加码开库破财消灾！';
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
