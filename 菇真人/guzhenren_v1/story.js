window.GzrStory = (() => {
  'use strict';

  const ART = '../sultan_art_pack';
  const CUT = `${ART}/portraits_cutout`;
  const BG = `${ART}/story_bgs`;
  const EV = `${ART}/events`;
  const D = window.GzrData || {};
  const PA = D.PORTRAIT_ASSETS || {};
  const BAI_FEMALE_CUTOUT = PA.baiFemaleCutout || `${CUT}/portrait_bai_ningbing_female_v01.png`;

  // Pixel-accurate transparent RGBA cutouts & P1 finalized assets physically verified in sultan_art_pack/
  const BG_RAIN_ROOM = `${BG}/bg_guyue_rainy_inner_room_v01.png`;

  const CAST = {
    fy_calm: { name: '古月方源', title: '十五岁少年', rank: 1, img: `${CUT}/portrait_fangyuan_v01.png` },
    fy_demon: { name: '古月方源', title: '五百年魔头', rank: 6, img: `${CUT}/portrait_fangyuan_sovereign_v01.png` },
    fy_blood: { name: '古月方源', title: '血战魔锋', rank: 2, img: `${CUT}/portrait_fangyuan_blood_battle_v01.png` },
    fy_stealth: { name: '古月方源', title: '夜行潜踪', rank: 1, img: `${CUT}/portrait_fangyuan_disguise_v01.png` },
    fz_proud: { name: '古月方正', title: '甲等胞弟', rank: 1, img: `${CUT}/portrait_fang_zheng_v01.png` },
    fz_hard: { name: '古月方正', title: '执剑胞弟', rank: 2, img: `${CUT}/portrait_fang_zheng_hardened_v01.png` },
    guyue_bo: { name: '古月博', title: '古月族长', rank: 4, img: `${CUT}/portrait_guyue_bo_v01.png` },
    elder: { name: '学堂家老', title: '三转家老', rank: 3, img: `${CUT}/portrait_npc_clan_elder_v01.png` },
    mochen_elder: { name: '古月漠尘', title: '漠脉老家老', rank: 3, img: `${CUT}/portrait_guyue_mochen_v01.png` },
    mobei: { name: '古月漠北', title: '漠脉少主', rank: 1, img: `${CUT}/portrait_npc_southern_clan_genius_v01.png` },
    manshi: { name: '古月蛮石', title: '二转恶客', rank: 2, img: `${CUT}/portrait_guyue_manshi_v01.png` },
    dongtu: { name: '古月冻土', title: '亲舅父', rank: 1, img: `${CUT}/portrait_guyue_dongtu_v01.png` },
    shencui: { name: '沈翠', title: '舅府丫鬟', rank: 0, img: `${CUT}/portrait_shen_cui_v01.png` },
    gaowan: { name: '高碗', title: '漠府恶奴', rank: 1, img: `${CUT}/portrait_gao_wan_v01.png` },
    merchant: { name: '酒肆掌柜', title: '山寨东家', rank: 0, img: `${CUT}/portrait_npc_merchant_v01.png` },
    jiafu: { name: '贾富', title: '四转大商', rank: 4, img: `${CUT}/portrait_jia_fu_v01.png` },
    flower_monk: { name: '花酒行者', title: '五转残影', rank: 5, img: `${CUT}/portrait_flower_wine_monk_v02.png` },
    jia: { name: '贾金生', title: '二转商修', rank: 2, img: `${CUT}/portrait_jia_jinsheng_v02.png` },
    wangda: { name: '王大', title: '二转毒修', rank: 2, img: `${CUT}/portrait_wang_da_v01.png` },
    qingshu: { name: '古月青书', title: '古月英杰', rank: 2, img: `${CUT}/portrait_guyue_qingshu_v01.png` },
    sky_crane: { name: '天鹤上人', title: '五转仙鹤门', rank: 5, img: `${CUT}/portrait_sky_crane_v01.png` },
    tie: { name: '铁若男', title: '铁家少捕', rank: 3, img: `${CUT}/portrait_tie_ruonan_v01.png` },
    tie_unmask: { name: '铁若男', title: '铁面传人', rank: 3, img: `${CUT}/portrait_tie_ruonan_unmasked_v01.png` },
    first_gen: { name: '古月一代老祖', title: '五转血鬼飞僵', rank: 5, img: `${CUT}/portrait_first_gen_guyue_v01.png` },
    bai: { name: '白凝冰', title: '白家奇才', rank: 3, img: `${CUT}/portrait_bai_ningbing_v01.png` },
    bai_fury: { name: '白凝冰', title: '北冥冰魄', rank: 3, img: `${CUT}/portrait_bai_ningbing_frost_fury_v01.png` },
    // STRICTLY LOCKED: Only referenced in Act 14 after Yin-Yang Rotation Gu transforms Bai Ningbing
    bai_female: { name: '白凝冰', title: '银发女身', rank: 3, img: BAI_FEMALE_CUTOUT },
  };

  /* ==================== 15-CHAPTER CANON MAIN QUEST TRACKER (STEP 0..14) ==================== */
  const MAIN_STEPS = [
    {
      step: 0, actLabel: '第一章 · 1/15', title: '未来的路，会很精彩',
      nodeId: 'guyue', sceneId: 'act1_future_bright',
      hint: '晨钟震落青茅山雾，地底灵泉即将启封。赴古月山寨宗祠参加开窍大典，测一测今世空窍资质，看看满寨炽热期许究竟会落在何处。',
      ctaText: '赴古月宗祠 · 希望开窍 →',
      unlockNodes: ['guyue'],
    },
    {
      step: 1, actLabel: '第二章 · 2/15', title: '六转本命春秋蝉！',
      nodeId: 'stele', sceneId: 'act2_cicada_liquor',
      hint: '常法初炼月光蛊既慢又耗石。移步花酒传承秘碑一带的后山林径，携青竹酒去探一探前世记忆里那桩尚未被人撞破的暗缘。',
      ctaText: '赴后山石缝 · 青竹寻幽 →',
      unlockNodes: ['guyue', 'stele'],
    },
    {
      step: 2, actLabel: '第三章 · 3/15', title: '在光明中行走的魔头',
      nodeId: 'guyue', sceneId: 'act3_academy_gaowan',
      hint: '养蛊耗石极巨，单靠学堂微薄补助难以为继。回古月山寨族学门前谋一条来石的路子，只是动了同窗与豪门的奶酪，风波恐怕很快就会登门。',
      ctaText: '赴族学门前 · 借规筹石 →',
      unlockNodes: ['guyue', 'stele'],
    },
    {
      step: 3, actLabel: '第四章 · 4/15', title: '杀人不要想太多',
      nodeId: 'caravan', sceneId: 'act4_caravan_jinsheng',
      hint: '四转大商贾富率蛤蟆商队入驻山麓，行市喧嚣、原石林立。赴贾家商队大营走一遭，看能否在紫金石堆里淘出一笔启动资粮。',
      ctaText: '赴贾家商队 · 紫金赌石 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 4, actLabel: '第五章 · 5/15', title: '竹君子 · 洗尽嫌疑',
      nodeId: 'guyue', sceneId: 'act5_bamboo_gentleman',
      hint: '商队突发变故，四转大商贾富亲自登门古月山寨宗祠问讯。回古月山寨宗祠公堂应讯，一场关乎生死去留的堂审正等着你。',
      ctaText: '赴宗祠公堂 · 四转问讯 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 5, actLabel: '第六章 · 6/15', title: '壁破甬道 · 玉皮与血债',
      nodeId: 'stele', sceneId: 'act5_vault2_wangda',
      hint: '宗祠风波暂歇，学堂蛊室再度开启。挑过蛊虫后趁夜重返花酒传承秘碑深处，探一探那面赤红影壁之后究竟藏着什么。',
      ctaText: '入花酒秘洞 · 探查赤壁 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 6, actLabel: '第七章 · 7/15', title: '年末大考 · 热血和冷血',
      nodeId: 'guyue', sceneId: 'act6_hot_cold_blood',
      hint: '冬风凛冽，年末考核演武擂台已在古月山寨搭起。一年同窗苦修见真章，赴演武坪迎战同辈劲敌，分出这一届的高下。',
      ctaText: '登年末擂台 · 一决高下 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 7, actLabel: '第八章 · 8/15', title: '破二转分家 · 酒肆震蛮石',
      nodeId: 'guyue', sceneId: 'act7_divide_manshi',
      hint: '学堂毕业之后，族内派系与分家旧账一并浮上水面。回古月山寨谋定破境与单立门户之策，酒肆与山谷商市正暗流涌动。',
      ctaText: '回古月山寨 · 破境分家 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai'],
    },
    {
      step: 8, actLabel: '第九章 · 9/15', title: '石林斩猴王 · 吞江炼四味',
      nodeId: 'stele', sceneId: 'act8_monkey_king_centipede',
      hint: '山脚河道忽生异象，花酒秘境深处亦传来新的动静。赴花酒传承秘碑探查地下石林深处，顺便留心青茅三寨近日的风向。',
      ctaText: '入地下石林 · 探秘寻机 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai'],
    },
    {
      step: 9, actLabel: '第十章 · 10/15', title: '野外混战 · 木魅战冰魄',
      nodeId: 'bai', sceneId: 'act9_wood_charm_ice',
      hint: '狼嚎渐近青茅山脊，荒林巡查屡生凶险。前往白家寨前哨外围林地查探兽群动向，小心莫在密林里撞上不该招惹的对手。',
      ctaText: '赴野外巡查 · 探查林地 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden'],
    },
    {
      step: 10, actLabel: '第十一章 · 11/15', title: '大狼潮临 · 晋三转夺宝莲',
      nodeId: 'wolfden', sceneId: 'act10_wolf_tide_lotus',
      hint: '十年大狼潮黑云压寨，三寨防线危如累卵！前往狼潮血窟前线寻找破局契机，唯有尽快攀上更高境界，方能在兽潮里搏出一线生机。',
      ctaText: '赴狼潮前线 · 寻机破局 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost'],
    },
    {
      step: 11, actLabel: '第十二章 · 12/15', title: '五转神捕 · 阴差阳错',
      nodeId: 'tiepost', sceneId: 'act11_tie_investigate',
      hint: '狼潮烟尘未散，山外玄铁马车已碾过古道入山。前往古道关口铁家线打探来者虚实，昔日埋在青茅山中的旧痕，恐怕正在被一双锐眼逐一翻出。',
      ctaText: '赴铁家古道 · 探听虚实 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 12, actLabel: '第十三章 · 13/15', title: '血湖五转战 · 三族大比',
      nodeId: 'bloodspring', sceneId: 'act12_blood_lake_tourney',
      hint: '古月灵泉深处异动频生，三寨山野亦战鼓雷动。潜往地底血泉秘窟一探究竟，山腹之下与山巅之上，似乎同时掀起了风暴。',
      ctaText: '潜往地底灵泉 · 窥探异动 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 13, actLabel: '第十四章 · 14/15', title: '血幕天华 · 春秋二世改命',
      nodeId: 'bloodspring', sceneId: 'act13_blood_curtain_rebirth',
      hint: '天际鹤影蔽日，青茅百年秘辛将尽数浮出水面。重返地底血泉秘窟踏入风暴中心，在几方绝巅强者的夹缝里寻那一闪即逝的活路。',
      ctaText: '重返血泉秘窟 · 绝境求生 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 14, actLabel: '终章 · 15/15', title: '冰封青茅 · 服阴扣阳赴江',
      nodeId: 'bloodspring', sceneId: 'act14_ice_seal_river',
      hint: '血幕摇摇欲坠，整座青茅山的命运悬于最后一息。登上地底血泉秘窟绝巅见证终局，决定自己将如何踏出青茅、奔赴山外南疆。',
      ctaText: '登青茅绝巅 · 见证终局 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
  ];

  /* ==================== 4 WHAT-IF SHORT ENDINGS (CANON GUARDRAILS) ==================== */
  const WHAT_IF_ENDINGS = {
    whatif_kill_fangzheng: {
      id: 'whatif_kill_fangzheng',
      title: '绝脉断情 · 刑堂伏诛',
      badge: '歧路 · 失控杀机',
      bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
      text: '你没有收拳，沾血指骨直直碾碎昏死胞弟的喉骨。高台静了一息，四转黄金真元化作雪亮月柱劈落演武坪。古月博连一句审问都未开口，便与三名三转家老同时出手，将你这名当众扼杀甲等希望的丙等子弟碾成碎泥。魔头在光明中行走，靠的是借规矩，不是羽翼未丰时硬撞四转刀锋。',
      note: '光阴长河泛起细浪，空窍深处蝉鸣轻响。一念歧路已化旧梦，且顺蝉息重回演武台落拳之前。',
    },
    whatif_defy_jiafu: {
      id: 'whatif_defy_jiafu',
      title: '竹黑见血 · 四转镇杀',
      badge: '歧路 · 测谎露怯',
      bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
      text: '空窍里的竹君子在逼问声中寸寸转黑，你索性掀案突围。厅门合拢，四转大商贾富袖中飞出成群背宝战蛊，古月博为保山寨商路同时断你退路。尚未跻身高转便孤身硬撼两位四转巨头，不出三息便真元枯竭，乱蛊穿胸而亡。',
      note: '光阴长河泛起细浪，空窍深处蝉鸣轻响。公堂血祸散作虚影，且顺蝉息重回竹君子验色之前。',
    },
    whatif_abandon_bloodskull: {
      id: 'whatif_abandon_bloodskull',
      title: '弃颅保丙 · 石窍枯亡',
      badge: '歧路 · 妇人之仁',
      bg: `${BG}/bg_blood_spring_crypt_v01.png`,
      text: '你终究垂下托着血颅蛊的手，任凭残众在冰霜降临前四散奔逃。没有四转血颅凌驾三转石窍，空窍石壁彻底硬化，再不能自行生出一滴真元。青茅冰封之后，你拖着一具死窍踏出雪原，未等走到黄龙江畔，便在南疆第一场伏杀里油尽灯枯。',
      note: '光阴长河泛起细浪，空窍深处蝉鸣轻响。枯窍死途归于虚妄，且顺蝉息重回血颅悬顶之前。',
    },
    whatif_refuse_yinyang: {
      id: 'whatif_refuse_yinyang',
      title: '孤身出茅 · 葬身黄龙',
      badge: '歧路 · 独筏倾江',
      bg: `${BG}/bg_blood_frost_peak_v01.png`,
      text: '你收起阴阳转身蛊，任由冻成冰雕的白凝冰沉入十丈雪窟，独自伐青矛竹扎筏顺黄龙江急流南下。血颅洗窍后空窍初塑未稳、真元大损，江行第三日便遭铁鳞梭箭鱼与荒鳄自江底撞碎竹筏。失了三转战力护道，新成甲等天资尚未重蓄锋芒便葬身滚滚黄水。',
      note: '光阴长河泛起细浪，空窍深处蝉鸣轻响。黄龙孤影散入浪花，且顺蝉息重回冰原掌蛊之前。',
    },
  };

  const SCENES = {
    /* ==================== ACT 0: REBIRTH PROLOGUE (#001-#002) ==================== */
    act0_rebirth: {
      id: 'act0_rebirth',
      kicker: '序章 · 逆流五百年',
      title: '纵身亡魔心仍不悔',
      bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 孤峰围杀',
          left: CAST.fy_demon,
          right: null,
          fx: 'shake',
          text: '正道各大派将孤峰围得水泄不通，漫山遍野皆是杀伐怒喝：“方老魔，乖乖交出春秋蝉，给你个痛快！”“你为炼此蛊屠戮千万生灵，三百年前灭我满门九族，今日布下天罗地网，必教你生不如死！”',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_sunset_cliff_standoff_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 残袍浴血',
          left: null,
          right: null,
          text: '孤峰绝顶，你一身残破碧绿大袍披头散发，山风卷起血袍如战旗般嚯嚯作响。鲜血顺着身上数百道深可见骨的伤口不断涌出，不过片刻，脚下灰白山石已被染成暗红积水。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 三个时辰',
          left: CAST.fy_demon,
          right: null,
          text: '群敌环伺，围攻者非一派尊长，即名动四方的少年英豪。有的怒声咆哮，有的阴鸷冷笑，有的捂着伤口眼神惊惧，却无一人敢率先上前，忌惮着大魔头的临死反扑，竟硬生生对峙了整整三个时辰。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 落日转身',
          left: CAST.fy_demon,
          right: null,
          leftPose: 'turn_away',
          text: '夕阳西沉，余晖点燃山边晚霞，绚烂如火。一直静如雕塑的你缓缓转身，杀气未动，正道群雄却齐齐骚动着骇退一大步。失血苍白的面容被晚霞映照，竟添了一分嫣然光彩。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: null,
          leftPose: 'sigh',
          text: '“青山落日，秋月春风。当真是朝如青丝暮成雪，是非成败转头空。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_demon,
          right: null,
          text: '眼前忽地浮起前世地球上的种种旧影。我本是华夏学子，机缘巧合穿越至此，辗转颠簸三百年，纵横世间两百余年。五百多年悠悠光阴，回首一望，竟是晃眼即逝。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_demon,
          right: null,
          text: '大局已定，终究是失败了呀。心中微有感慨，却并无半分后悔。所谓魔道，便是不修善果、杀人放火，纵使天地不容、举世皆敌，亦要纵情纵横！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: null,
          leftPose: 'sneer',
          fx: 'flash',
          text: '“若是刚炼成的春秋蝉有效，来生，还是要做邪魔！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 悍然自爆',
          left: CAST.fy_demon,
          right: null,
          leftPose: 'rage',
          fx: 'shatter_flash',
          text: '仰天狂笑震彻山谷。群雄顿时变色，惊呼着“魔头要反扑了”“快夺春秋蝉”一拥逼上。恰在此时，轰然一声惊天巨响，你以肉身修为尽作祭品，悍然自爆！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_cicada_time_river_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 光阴逆流',
          left: null,
          right: null,
          fx: 'flash',
          text: '漫天血火倒卷碎裂，光阴长河掀起滔天逆浪。待轰鸣远去，细密绵长的春雨悄无声息落上苍翠山峦。青茅山腰至山脚亮起数千座高脚吊楼的微光，宛如一条灿烂光带——这里是五百年前的南疆古月山寨。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 家主阁祭祖',
          left: CAST.elder,
          right: CAST.guyue_bo,
          leftPose: 'bow',
          rightPose: 'bow',
          timeCard: { span: '五百年前 · 春雨夜', place: '古月山寨 · 家主阁', note: '春秋逆浪，旧梦重回青茅', mode: 'season' },
          text: '山寨中央五层高的家主阁灯火通明。黑漆三层台案上赤铜香炉青烟袅袅，两鬓微霜的族长古月博身着素白祭服，领着十余名家老齐齐叩首，祈求列祖列宗保佑明日开窍大典涌现良才。祠堂内一时间尽是额头轻触地板的砰砰声。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 走廊议论',
          left: CAST.elder,
          right: CAST.guyue_bo,
          leftPose: 'sigh',
          text: '祭祀完毕，众家老步入长廊，气氛稍松，低语渐起：“古月一族已有三年未出甲等天才了。”“反观白家寨、熊家寨屡出人杰，尤其是白家白凝冰，短短两年便修成三转，连我等老一辈都倍感沉重啊。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 诗才早慧',
          left: CAST.elder,
          right: CAST.guyue_bo,
          leftPose: 'nod',
          text: '愁云微沉间，另一名家老却笑着接过话头：“今年倒未必没有盼头。方之一脉那个古月方源，三月能言、四月能走，五岁便作《将进酒》《咏梅》《江城子》，才华横溢。可惜双亲早亡，如今寄居在舅父舅母家。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.elder,
          right: CAST.guyue_bo,
          rightPose: 'sneer',
          text: '“此子早慧如此，极有可能是甲等资质，好生栽培未必不能抗衡白凝冰。诸位今晚早些歇息，明日争抢后辈须堂堂正正，切莫动用阴谋伤了家族团结。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 阁楼望雨',
          left: null,
          right: CAST.guyue_bo,
          rightPose: 'sigh',
          text: '众家老彼此投去警惕眼神，口称不敢，怀揣心思各自散去。古月博行至三层窗前，任斜风细雨送来湿润山气，俯瞰大半个灯火未熄的古月山寨，眼底映着点点灯火轻叹：“这就是家族未来的希望啊。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 夜雨竹窗',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          timeCard: { span: '同夜 · 更深', place: '高脚吊楼 · 竹窗', note: '斜风细雨入轩，少年初醒', mode: 'night' },
          text: '同一场深夜细雨里，某座高脚吊楼二层窗扉大敞。十五岁的少年静静立在窗畔，任凭寒雨打湿衣襟，缓缓伸出一只年轻苍白、全无半点老茧的手掌接住冷雨，再一寸寸用力握紧。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          leftPose: 'sigh',
          text: '“古月山寨，这是五百年前？五百年的经历，真像是个梦啊。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '名列十大奇蛊第七的春秋蝉果真逆转了光阴。可惜未曾随身带来，多半是献祭肉身修为的一次性消耗蛊。罢了，前世我能炼成，今生照样能再炼一只。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '真正握在手心的珍宝，是五百年记忆、无数未启秘藏与战斗经验。只是眼下元海未开，连一头山猪都能要了我的命。青茅山虽如牢笼，坚固牢房却也意味着庇护，且借山寨资源修至三转再出山。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 推门声',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'timid',
          rightPose: 'bow',
          text: '房门被轻轻推开，一名体型更显消瘦、容貌却与你极似的少年挪步入内。他习惯性地垂低脑袋死死盯着自己脚尖，正是与你一胎双胞的弟弟古月方正。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'timid',
          text: '“哥哥，见你窗户没关，就想悄悄进来合上。明日便是开窍大典，这么晚站在窗边淋雨，舅父舅母知道了会担心的。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'timid',
          text: '担心？三岁双亲陨落，舅父舅母借抚养之名侵占遗产、百般苛待。我只得抄几首地球诗词露些早智，又以冷漠作面具遮掩破绽。他们日后的优待绝不是爱，不过是一笔投机买卖罢了。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'timid',
          text: '可笑这弟弟被蒙在鼓里，反对我积怨多年。前世他测出甲等卧龙升天，我沦为丙等凤雏落地，可没少受他刁难打压。恨么？五百年风雨过眼，心湖早已波澜不惊。弱肉强食各争一线，复仇不是打算，邪魔之路从无妥协。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'cold',
          leftPose: 'turn_away',
          rightExpr: 'timid',
          rightPose: 'step_back',
          text: '“你退下罢。”',
        },
      ],
      finalPrompt: '那一眼如冰刃透骨，方正如赤身立于雪地般脊背僵直，只诺诺道了声“那明天见，哥哥”，便低头掩门退去。夜雨渐歇，宗祠晨钟已自雾中传来。',
      choices: [
        {
          title: '整衣推门，赴宗祠开窍',
          desc: '',
          seal: '启程',
          effect: { flag: 'did_rebirth' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              leftExpr: 'pensive',
              rightExpr: 'timid',
              text: '夜雨渐收，檐下滴水稀疏。你整肃布衣推门下楼，青茅山晨雾已漫过吊脚长街。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              leftExpr: 'pensive',
              rightExpr: 'timid',
              text: '先去地底灵泉走完那二十七步，再慢慢收账。',
            },
          ],
          verdict: '纵身亡魔心仍不悔。十五岁肉身里，老魔重临青茅山。',
        },
      ],
    },

    /* ==================== CHAPTER 1: THE FUTURE WILL BE EXCITING (#003-#011) ==================== */
    act1_future_bright: {
      id: 'act1_future_bright',
      kicker: '第一章 · 希望开窍',
      title: '未来的路，会很精彩',
      bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 五更洗漱',
          left: CAST.fy_calm,
          right: CAST.shencui,
          rightPose: 'lean_in',
          text: '五更梆子响过，春雨已歇，窗外泥土与苍竹的清湿气息扑面而来。绿衫绣鞋、发插珍珠簪的贴身丫鬟沈翠端着温水雪盐欢喜上楼，一边伺候洗漱结扣，一边眉目含春有意无意地轻蹭着你胳膊，盘算着攀附这位“准甲等少爷”一步登天。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.shencui,
          leftExpr: 'cold',
          leftPose: 'turn_away',
          rightPose: 'step_back',
          text: '“好了，不用收拾了。你退下罢。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 推门撞见',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'timid',
          rightPose: 'startle',
          text: '沈翠委屈撅嘴，却被你冷若冰霜的气度震慑得乖乖退去。刚推门的古月方正恰撞见沈翠替你拂平衣襟的一幕，顶着四更便醒的黑眼圈，眼底掠过一丝难以言喻的羡慕与酸涩：伺候哥哥的是娇俏丫鬟，伺候自己的却只有个肥肿老妈子。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 沿途议论',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'timid',
          text: '兄弟俩走出吊脚楼赴往家主阁，沿途三三两两的同龄族人纷纷侧目低语：“看，前面那个就是五岁作诗的古月方源！”“面无表情旁若无人，果真和传闻里一样拽。”“哼，你要能像他这般才情，你也可以这么拽！”众人眼里只有方源，将方正彻底晾成空气。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 阴影压顶',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'timid',
          rightPose: 'bow',
          text: '天边晨光渐亮，方源颀长的影子正落在弟弟脸上。朝阳明明在升起，古月方正却攥紧拳头埋低脑袋，只觉胸口压着一块喘不过气的巨石，仿佛自己正一步步走进哥哥永无尽头的黑暗阴影里。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'timid',
          text: '身后越发沉闷的喘息声尽收耳底。舅父舅母给哥哥配眼线丫鬟、给弟弟配老嬷嬷，处处制造不均，真是好算计。只是亲情早绝，婢女虚荣，家老族长皆为过客。只要不阻我赶路，我连踩都懒得踩。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 地底暗河',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '一百余名十五岁少年汇集在家主阁前，随须发皆白的学堂家老沿石梯步入地下溶洞。穿过七彩斑斓的钟乳石道，一条宽三丈余的地下暗河豁然现于眼前：河水在黑暗中泛着星河般的幽蓝微光，对岸铺开大片蓝粉清丽、花心如珍珠闪耀的月兰花海。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_aperture_awakening_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 希望花海',
          cinematic: 'renzu',
          left: null,
          right: null,
          text: '花海深处暗藏古月立寨之本的灵泉，浮起的素白光点正是希望蛊。家老肃穆宣讲《人祖传》古训：人祖先后以少年供养力量蛊、以中年供养智慧蛊，垂老遭困境兽群围困时，唯有将心交给微弱白光的希望蛊，方才绽放光明惊退困境。面对困境，就把心交给希望。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 漠北乙等',
          left: CAST.mobei,
          right: CAST.mochen_elder,
          rightPose: 'sneer',
          text: '家老持册唱名，少年依次赤足涉河。前两人仅行三四步便止步无资，惨白着脸沦为凡人。轮到身材粗壮的马脸少年古月漠北，他顶着流光一路走满三十六步，测得元海六成六、乙等资质。暗处观礼的漠脉家老古月漠尘抚须大笑，挑衅般瞪向死对头古月赤练。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 唱名方源',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'smirk',
          text: '半个时辰后，矮小麻脸的古月赤城同样踏满三十六步，引得赤脉家老朗笑回击。你冷眼摩挲下巴，心知赤城实为丙等，不过借祖父权势暗中作假。正思量日后如何借此渔利，溶洞里忽响起一声清朗唱名：“古月方源！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 涉水入海',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '霎时间满洞鸦雀无声，上百道炽热期待的目光齐齐落在你身上。你踏过刺骨河水登上花海，灵泉浓郁元气化作无形巨墙压面而来。脚畔希望蛊飞腾汇入脐下三寸，可隔岸观望的众家老与族长古月博脸色却一点点沉了下去，这希望光点，实在太稀薄了。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          leftExpr: 'pensive',
          text: '二十三、二十四、二十五、二十六……二十七。脐下两肾间的光团积蓄到极限轰然一炸，汗毛乍立复归空明。凝神内视，球形白光膜凭空开辟，其内碧青浓稠、带铜泽的青铜元海恰占四成四——一如前世，丙等。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'right',
          speakerName: '学堂家老',
          left: CAST.fy_calm,
          right: CAST.elder,
          rightPose: 'startle',
          text: '“二十七步……不能再往前走了吗？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 满洞哗然',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          leftPose: 'turn_away',
          text: '你直接转身涉水回岸。嗡的一声，人群彻底炸开了锅：“什么？方源才走二十七步？”“这么大才名，竟然只是个丙等！”暗处家老纷纷皱眉长叹“希望越大失望越大”。高台上，古月博暗捏双拳，眼底炙热期待一扫而空。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          rightPose: 'sigh',
          text: '“空负诗才……退下罢。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '冰凉河水浸湿足袜，岸上投来惊诧、嘲讽、幸灾乐祸与冷漠。前世我从云端跌落失魂摔进河里，今生心湖却平静如镜。别人的失望与我何干？重要的是自己心存希望。走自己的路，让旁人失望和不喜欢去吧。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 暗河踉跄',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'timid',
          rightPose: 'step_back',
          text: '家老重重叹息，唱出下一人：“古月方正！”失神的方正被厉喝惊醒，慌乱跑出时脚下一滑，噗通摔进暗河在滑腻鹅卵石上连连扑腾。岸上顿时爆起哄堂大笑：“哈哈，方家的难兄难弟！”古月博也冷哼一声露出厌烦。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 河中相扶',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          rightExpr: 'timid',
          rightPose: 'bow',
          text: '满洞哄笑里无人伸手。你平静走回河中，探手一把提起呛水咳嗽的弟弟衣领将他扶稳。你背对着众人，唯有眼前的方正清清楚楚看见，一向冷漠的哥哥此刻竟异常平静，嘴角甚至微微翘起一抹深沉玩味的笑意。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          rightExpr: 'timid',
          text: '“去吧，未来的路，会很精彩呢。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 甲等炸场',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'proud',
          rightPose: 'sneer',
          fx: 'flash',
          text: '你轻拍他发颤的背脊转身离去。方正满怀困惑，愣愣低头步入花海：三十步、三十七步，星芒如潮疯狂涌入少年体内。待他惊醒抬头，赫然已立于前所未有的花海深处，足足四十三步。学堂家老失态大叫：“天呐，甲等资质！三年了，古月一族终于又出甲等天才！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 三方抢人',
          left: CAST.mochen_elder,
          right: CAST.guyue_bo,
          leftPose: 'startle',
          text: '暗中观礼的家老们齐齐大失风范。红发家老古月赤练率先朗声宣布：“方之一脉本就是从赤脉分出去的，古月方正便由我赤之一脉收养！”话音未落，马脸老家老古月漠尘如触电般跳脚怒吼。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月漠尘',
          left: CAST.mochen_elder,
          right: CAST.guyue_bo,
          leftPose: 'rage',
          text: '“胡扯！你赤练老鬼何德何能，误人子弟的本事倒是一流！这孩子还是交由老夫古月漠尘抚养！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.mochen_elder,
          right: CAST.guyue_bo,
          rightPose: 'lean_in',
          fx: 'shake',
          text: '“谁都别争了！这孩子谁栽培，都没有本族长亲自栽培的好。谁有异议，就是反对我古月博！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 七日族学',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'pensive',
          timeCard: { span: '七日后', place: '古月族学 · 晨课', note: '开窍余波未平，少年初入族学', mode: 'days' },
          text: '转眼七日过去，族学开讲。五十七名开窍少年正襟危坐，第一排的甲等方正备受瞩目，唯独最后一排靠窗的你趴桌酣睡。学堂家老讲完蛊师九转境界，又痛惜颂起四代族长宽仁饶命、却遭五转采花魔头花酒行者偷袭同归于尽的“族史”，满堂少年顿时义愤填膺。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'pensive',
          text: '被声讨吵醒，伸个懒腰望向窗外青矛竹林。历史素来只由胜者书写。只是我连买七日浊酒夜探寨外，仍未引出前世那名失恋族人撞见的野生酒虫与花酒遗藏。散课先去蛊室白银盘里挑走一只蓝水晶般的月光蛊压底，再另寻良机。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 一夜冷房',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          rightPose: 'nod',
          timeCard: { span: '是夜 · 暮色沉', place: '舅父旧府 · 客厅', note: '暖阁冷房分界，凉薄自见', mode: 'night' },
          text: '短短数日，舅父府便彻底变了天。铺着地毯、备着参茶的大暖阁给了甲等方正，你则被迁进渗水冷房。红日西沉，幽暗客厅里，亲舅父古月冻土假作和蔼给兄弟俩各发了一份月钱，话锋一转，便提议将膝下无子的两兄弟过继到自家名下。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 渐行渐远',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftPose: 'turn_away',
          rightExpr: 'proud',
          text: '古月方正喜出望外，当场改口喊起了“父亲、母亲”。轮到你时，你却沉默摇头；冻土顺势假作慷慨，愿出两百块元石资助你十五岁提前分家独立，你依旧摇头，拎起两坛浊酒径直离厅。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          leftExpr: 'smirk',
          text: '古月族规明文：十六岁长子方有资格继承双亲遗产。无论此刻过继，还是十五岁提前独立，都会丧失继承权，把父母留下的厚产拱手送给这对夫妇。他们图谋败露，多半已盘算着栽赃大错、将我逐出家门了。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月冻土',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          rightPose: 'lean_in',
          text: '“方源，你既只是丙等，又执拗不知好歹，往后便安分守己，莫再耽误了弟弟的前程。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 三日大雨',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '是夜瓢泼大雨连下三日三夜，雨水冲淡酒香，出寨寻虫只得暂歇。你关窗趺坐冷榻试炼月光蛊，苦运青铜真元半个时辰，空窍元海已耗去三成，蓝水晶两尖端却仅染上十二分之一青绿，一停手便遭月光蛊顽强驱逐。丙等四成四元海恢复太慢，按常法硬磨少说要砸七八块元石。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 阴雨叩门',
          left: CAST.fy_calm,
          right: CAST.shencui,
          rightPose: 'lean_in',
          timeCard: { span: '阴雨第三夜', place: '渗水冷房 · 孤灯', note: '青茅山雨三日方收，暗局忽至', mode: 'days' },
          text: '阴雨第三夜雨势渐收，敲门声悄然响起。盛装抹着胭脂的沈翠提食盒端酒推门进来，斟满两杯后竟大胆坐进你怀中，温软娇躯紧靠胸膛，仰头抿了一口酒液，樱唇微张贴近耳畔吐气如兰。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '沈翠',
          left: CAST.fy_calm,
          right: CAST.shencui,
          leftExpr: 'cold',
          rightPose: 'lean_in',
          text: '“方源少爷，不论什么资质，奴婢一直都喜欢您、想陪着慰藉您……今晚，奴婢就想把身子给了您，让奴婢喂您喝这杯酒吧。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 色诱之局',
          left: CAST.fy_calm,
          right: CAST.shencui,
          leftExpr: 'cold',
          text: '脂粉甜香扑鼻，你面色却冷如雕塑。耳畔清楚捕到楼下廊檐暗处隐约埋伏的杂乱脚步声：只等她一声惊叫非礼，舅父舅母便能带人破门“人赃俱获”，坐实你酒后乱性之罪逐出家门。',
          microChoices: [
            {
              title: '五指如钳，扼住她咽喉',
              desc: '',
              effect: { infamy: 2, flag: 'choked_shencui' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  left: CAST.fy_calm,
                  right: CAST.shencui,
                  leftExpr: 'cold',
                  leftPose: 'lean_in',
                  rightPose: 'tremble',
                  fx: 'choke_press',
                  text: '“原来不过是色诱罢了。楼下早埋好人马了罢？你算什么东西，也配来色诱我？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  left: CAST.fy_calm,
                  right: CAST.shencui,
                  leftExpr: 'smirk',
                  rightPose: 'step_back',
                  text: '你右手如铁钳箍死她雪白咽喉，沈翠疼得泪流满面连半声尖叫都挤不出。待你稍松手劲、低笑柔声问她“你觉得我能不能杀你”时，那双深如古潭的眼眸直教她如坠冰窟，失魂落魄跌撞逃下楼去，暗处人马尽皆面面相觑。',
                },
              ],
            },
            {
              title: '反手扣腕，戳穿舅母算计',
              desc: '',
              effect: { wall: 4, flag: 'saw_through_shencui' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'smirk',
                  leftPose: 'sneer',
                  rightPose: 'startle',
                  text: '“原来不过是色诱罢了。替我转告舅母，想赶我出门吞并遗产，何必使这等下三滥手段。你既想脱离奴籍，去找我那又傻又天真的弟弟罢。”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  leftExpr: 'cold',
                  rightPose: 'tremble',
                  text: '沈翠脸色霎时惨白如纸，在你漆黑冰冷的注视下浑身筛糠般发抖，半个字不敢回嘴，丢下食盒跌跌撞撞逃出房门。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 迁居客栈',
          left: CAST.fy_calm,
          right: null,
          timeCard: { span: '同夜 · 迁居', place: '山寨客栈 · 饭堂', note: '不立危墙之下，青石冷雨独行', mode: 'night' },
          text: '君子不立危墙之下，更何况魔头？沈翠逃走不久，你便收拾简囊搬出舅父府，来到山寨唯一一座冷清客栈，付过房钱，叫了一份酒菜，独自坐在一层湿漉漉的大理石饭堂里歇脚盘算。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '住店要钱，往后养蛊也要钱。若夜夜拿元石硬磨月光蛊，再厚的钱袋也有见底的一天。好在三日大雨刚歇，山间浊气一洗而空，正利酒香远播。与其坐以待毙，不如抢先截胡后山那只野生酒虫，五转花酒遗藏里，定不会缺元石。',
        },
      ],
      finalPrompt: '冷雨湿街，初炼月光受阻。动身去截胡后山酒虫前，你打算如何调度今夜？',
      choices: [
        {
          title: '趁夜买青竹酒，直赴后山',
          desc: '',
          seal: '急行',
          effect: {
            stones: 15,
            wall: 6,
            unlockStele: true,
            flags: ['did_awakening', 'expelled_shencui_clean'],
            advanceMainStep: 1,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '推开客栈木门步入细雨长街。舅父府暖灯留在身后，第一桩机缘正卧在后山瀑布暗缝里。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              leftExpr: 'pensive',
              text: '酒虫改不了先天资质，却能把真元提纯一小境界。这一步，必须抢在所有人前头。',
            },
          ],
          verdict: '丙等跌落谷底，方正甲等升天。你识破色诱搬出旧府，趁夜直指后山酒虫。',
        },
        {
          title: '先温养半宿，天明再入山',
          desc: '',
          seal: '蓄元',
          effect: {
            stones: 8,
            wall: 12,
            merit: 4,
            unlockStele: true,
            flags: ['did_awakening', 'expelled_shencui_clean', 'awakening_steady_prep'],
            advanceMainStep: 1,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '冷灯下搬运青铜真元冲刷窍壁，直到天色微明才混入早市人潮，避开族内眼线。',
            },
          ],
          verdict: '丙等开窍后沉心蓄元，你带着更稳固的窍壁根基踏上寻虫之路。',
        },
      ],
    },

    /* ==================== CHAPTER 2: SIX-RANK SPRING AUTUMN CICADA (#012-#021) ==================== */
    act2_cicada_liquor: {
      id: 'act2_cicada_liquor',
      kicker: '第二章 · 本命苏醒',
      title: '六转本命春秋蝉',
      bg: `${BG}/bg_flower_wine_cavern_v01.png`,
      beats: [
        {
          lens: 'tableau',
          bg: `${EV}/event_tavern_boar_clue_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 青竹名酿',
          left: null,
          right: null,
          text: '客栈一层饭堂里，六个喝得面红耳赤的猎户被角落里一名青腰带一转蛊师江牙冷语挤兑，赌气拍出两块元石点了一坛山寨独一份的上好青竹酒。封泥一拍，清醇浓郁的酒香霎时漫遍全堂，连窗边独酌老汉都忍不住频频侧目。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 蛊师逞威',
          left: CAST.fy_calm,
          right: null,
          text: '岂料那名叫江牙的青年蛊师竟冷笑着将青竹酒坛啪地摔碎在地，怒喝猎户“老子都为元石发愁，区区凡人也配炫富”，吓得六名彪悍汉子面如土色。他一拂袖撂下狠话“倒要看看谁还敢喝”，你放下筷子，推过酒钱，抬手也要了一坛青竹酒。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'smirk',
          text: '“小二，给我上坛青竹酒。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 拎酒入夜',
          left: CAST.fy_calm,
          right: null,
          leftPose: 'nod',
          text: '江牙闻声止步，眯着阴冷双眼回头审视，却旋即察觉到你体内隐约流转的青铜真元，脸色立刻春风和煦起来，改口笑称“原来是位学弟”。你略一点头，接过店小二谄媚递来的青竹酒坛，大步步入雨后清凉的夜色。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          leftExpr: 'pensive',
          right: null,
          timeCard: { span: '是夜 · 月上竹梢', place: '后山青矛竹林', note: '雨洗浊气，酒香暗引林深', mode: 'night' },
          text: '这一坛青竹酒，白日里尚能换几顿好饭。真要把它洒进竹林，我得挑对时候。三日大雨洗净山间浊气最利酒香扩散，前七日又已排除了其余区域，再加上这古月第一名酿青竹酒，三大优势尽聚于此，酒虫若要现身，必在今夜。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 坛底朝天',
          left: CAST.fy_calm,
          right: null,
          leftPose: 'sigh',
          text: '夜色深沉，浮云遮月，笔直如枪的青矛竹在暗处投下一道道冷硬剪影。你沿竹林连换数处倾洒青竹酒，直倒得坛底朝天，野花沾湿酒露微微垂头。万籁俱寂，唯闻自己清晰呼吸，你感受着残存希望渐渐流空，苦笑转身：冒险可为，却绝不学输红眼的赌徒。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 月下珠雪',
          left: CAST.fy_calm,
          leftExpr: 'pensive',
          right: null,
          fx: 'flash',
          text: '恰在此时，清风如温柔臂膀拂开浮云，弯月如白玉盏倾下满地霜华。成群龙丸蛐蛐化作流动赤水跃过野花，竹林如积水空明。你下意识抬眼回望，却见五六十步外一根青矛竹竿上，赫然贴着一点莹润浑圆的雪白珠影——是酒虫！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 醉舞花蕊',
          left: CAST.fy_calm,
          right: null,
          text: '你屏息轻退整整两百步，不惊动分毫。那白胖如蚕宝宝的酒虫终于禁不住酒香诱惑，团作圆滚滚的小汤圆凌空划弧落进草丛，一头扎进蕴满酒液的花骨朵里大口吸吮，肥白尾巴欢快地一翘一荡。饱餐后身躯胖了一圈，醉醺醺摇晃起飞，悠悠飘往竹林深处。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 踏碎琼瑶',
          left: CAST.fy_calm,
          right: null,
          text: '你拔腿全力紧追。月色如水，你在笔直碧竹间疾掠，冲散满地白花与赤星流萤，踏碎一溪风月琼瑶。顺着山溪逆流而上，隐约水声轰鸣，只见那点醉舞珠雪一头钻进一道微型瀑布垂落冲刷出的巨石窄缝。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 挤缝入洞',
          left: CAST.fy_calm,
          right: null,
          text: '你深吸一口气顶着冰冷水压冲进石缝。越往深处越显窄腻幽黑，滑冷青苔紧蹭肩背，连头颅都几乎转不开。咬牙侧身挤行数十步，黑暗尽头忽现一线昏暗红光，挤出光缝，竟是一座八十来平的山腹秘洞，满壁缠绕着枯死的酒囊花蛊与饭袋草蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 枯藤白骨',
          left: CAST.fy_calm,
          leftExpr: 'pensive',
          right: null,
          text: '墙角盘结的死根上，醉倒的酒虫正蜷作一团呼呼大睡。你轻手将其收入怀中，蹲身拨开枯藤，赫然露出一具惨白骷髅，正是三百年前纵横南疆的五转魔头花酒行者。正欲扯开藤蔓搜寻遗藏，背后骤然炸起一声森寒杀机。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '花酒行者 · 残影',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.flower_monk,
          rightPose: 'lean_in',
          fx: 'shake',
          text: '“你动一下试试？你已经中了我的独门毒蛊，没有我的对应解蛊，七日之后必定化为脓血而死！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 石壁留影',
          left: CAST.fy_calm,
          right: CAST.flower_monk,
          leftPose: 'startle',
          text: '饶是你老魔心性，刹那亦汗毛乍起。刚欲起身周旋，背后却陡然响起另一道充满恐惧、打着颤音的卑微乞命：“我给你，我什么都可以给你，只求花酒行者大人饶我一条狗命！”你豁然转身，只见赤红石壁光影流动，原是三转留影存声蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 百年黑幕',
          left: CAST.fy_calm,
          leftExpr: 'pensive',
          right: CAST.flower_monk,
          text: '影壁重现被篡改的族史禁闻：光头粉袍的五转花酒行者傲立塌陷山巅，脚下匍匐跪爬、磕得额头流血甚至乞求吞服奴隶蛊保命的，竟是古月族人口中那位“宽仁英雄”四代族长。原来古月氏假意设宴毒害来买月兰花的花酒行者，反遭击溃。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '花酒行者 · 残影',
          left: CAST.fy_calm,
          right: CAST.flower_monk,
          rightPose: 'rage',
          fx: 'shake',
          text: '“哼，老子最烦你这种卑躬屈膝的小人……呃！你怎么还有蛊？去你娘的！！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 轰穿心窝',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.flower_monk,
          text: '画壁中，四代族长趁花酒行者不备暗施四转月影蛊锁住其元海、狞笑逼降；岂料魔头宁死不屈，身形如电一拳轰穿四代心窝，将这位五转族长打成口喷碎脏的破麻袋，又杀得围攻家老死伤惨重，方才捂腹遁走，最终枯死于此洞。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          leftExpr: 'smirk',
          right: null,
          text: '活下来的家老颠倒黑白篡改了族史，前世那名三转族人怕被高层清洗才主动上报。可我对古月一族本无半分归属感，扯碎枯藤踢开白骨，摸得一小袋元石与一只活酒虫，至于这面赤红影壁，日后贩给外寨自有大价钱。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 子夜初炼',
          left: CAST.fy_calm,
          right: null,
          text: '顶着水压挤出石缝回到客栈，你反闩房门趺坐烛下，取出白胖酒虫。仅吸一缕清幽酒韵入窍，青铜元海便凝出一丝更加凝练的苍绿中阶真元。你不再迟疑，立刻催动真元化雾裹住酒虫，开始强行抹洗它的意志。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 残意如磐',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '岂料酒虫惊醒后反抗之烈竟超月光蛊一倍不止。火烛烧尽，月落晨光透窗，你苦熬整夜睁开双目，白珍珠般的虫身上竟只染上不足百分之一的青绿：这酒虫原是花酒行者本命蛊，虽因饥饿跌落一转，体内仍蛰伏着五转魔头磐石般的强者残意。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 客栈早饭',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'proud',
          rightPose: 'lean_in',
          timeCard: { span: '次日 · 晨光', place: '客栈一层 · 饭堂', note: '残烛燃尽，晨雾散入酒肆', mode: 'night' },
          text: '彻夜苦炼腹中雷鸣，你暂收酒虫下楼叫了几样早点。刚动筷没几口，饭堂门帘便被人一把掀开。古月方正沉着脸大步走近，早已不见昔日低头看脚尖的拘谨，眼神锐利，语气里带着毫不客气的质询。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'proud',
          hook: 'fz_breakfast_confront',
          text: '“哥哥，你怎么搬来住客栈，夜里也不回去睡？你到底对沈翠做了什么，她昨天从你房里出来大哭了一场，我越安慰她哭得越凶！”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 拍桌质问',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'cold',
          rightExpr: 'proud',
          rightPose: 'rage',
          text: '你只抬眼淡淡扫了他一眼，便低头继续吃早饭。被彻底视作空气的方正顿时羞恼交加，一拍木桌大吼，斥责你纵然只有丙等资质也不该迁怒温柔体贴的沈翠。话音未落，你腾地起身，扬手如电。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 正反耳光',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'cold',
          rightExpr: 'shock',
          fx: 'slap_double',
          text: '啪！一声脆响，一记结实巴掌抽得方正捂脸倒退两步。少年瞪圆双眼气喘吁吁，难以置信地辩称“从小到大你都没打过我、甲等丙等都是上天安排”，话未说完，啪！反手又是一记耳光抽在左颊，将少年彻底抽懵在原地。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          leftPose: 'lean_in',
          rightExpr: 'shock',
          rightPose: 'tremble',
          text: '“天真的蠢货，你还记得什么！双亲刚死过年只给一件新衣，我给了谁？你爱吃蜜饯粥，是谁每天吩咐厨房多做一碗？如今你为一个婢女，就敢这样质问我？”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          rightExpr: 'shock',
          rightPose: 'tremble',
          text: '“也罢了，你既连亲生父母都弃了认作旁人儿子，从今日起你不是我弟，我也不再是你哥。你不是喜欢沈翠么？她还是清白处子，给我六块元石，从此转给你作贴身女仆！”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 往事如烟',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'pensive',
          rightExpr: 'shock',
          rightPose: 'step_back',
          text: '心思被一言戳破，方正涨红着脸嘴唇哆嗦，想起那晚沈翠伺候沐浴的温柔，急慌慌把荷包倒在你面前，连最后一片碎石也从夹缝里抠了出来，咬牙扭头冲出客栈。阳光洒满冷掉的桌面，你隔衣摩挲那袋元石，眼底烟云掠过复归清冽，淡声唤伙计把饭菜拿去热一下。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 子夜再炼',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'cold',
          fx: 'shake',
          ritual: 'refine_moonlight',
          timeCard: { span: '两夜后 · 子时', place: '客栈上房 · 寒窗', note: '连耗元石未成，残意蓄势反扑', mode: 'days' },
          text: '转眼又过两夜，冷房无灯，月洒霜华。榻前一地石屑，酒虫却只炼至十五分之一，悬浮半空的酒虫骤然蜷成白团绽出刺目毫光，五转花酒残意悍然反噬，直扑空窍青铜元海。千钧一发之际，元海上空虚无处竟有一道棕木叶翅的虚影轰然震颤苏醒。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_cicada_awakening_midnight_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: null,
          right: null,
          fx: 'flash',
          text: '六转春秋蝉竟随我一同重生，成了今生第一只本命蛊！虽虚弱枯萎如秋叶、动用即是死局，可烂船犹有三磅钉——一缕六转仙蛊威压如天河倾泻，瞬间将五转花酒残意碾作齑粉。如猫慑鼠之下，酒虫与月光蛊俱在半盏茶内俯首认主，幽蓝月牙印记静落眉心。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 寅时叩门',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'smirk',
          rightPose: 'nod',
          timeCard: { span: '是夜 · 寅时', place: '古月族学 · 大门', note: '星稀月冷，头名榜未悬先定', mode: 'night' },
          text: '月明星稀，你隐去春秋蝉、将酒虫藏入酒坛，趁寅时叩响族学大门。被从睡梦里唤醒的学堂家老匆匆披衣出厅，见你相貌便满脸笑意热络拍上你肩头，大赞道：“做得好，古月方正，没让我失望！果然还是甲等天才，乙等丙等怎么努力都比不上你！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'smirk',
          rightPose: 'startle',
          text: '“家老大人，您认错了。晚辈是古月方源，古月方正是我的弟弟。如果没有比我更早的人，本届第一个炼成本命蛊的，貌似正是晚辈。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 晨课唱榜',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          rightExpr: 'shock',
          rightPose: 'startle',
          text: '学堂家老盯着你眉心蓝月印僵坐半晌彻底无语，只得照规吐出二十块头名赏石。天色破晓，彻夜炼成月光蛊的方正满脸红晕兴冲冲奔赴学堂领赏，迎面撞见的却是高悬公告墙的新榜：“第一古月方源，第二古月方正”。全寨哗然，暖阳照在僵立门前的少年脸上，却冷得像冰。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          rightExpr: 'shock',
          rightPose: 'step_back',
          text: '“怎么会……怎么会是哥哥得了这第一？”',
        },
      ],
      finalPrompt: '六转本命春秋蝉苏醒，酒虫与月光皆已认主。满堂惊疑的目光正落在你背上。',
      choices: [
        {
          title: '温养双蛊，准备学堂筹石',
          desc: '',
          seal: '头名',
          effect: {
            addGu: 'moonlight',
            addGu2: 'liquor',
            stones: 35,
            wall: 10,
            bloodClue: 'flower',
            flags: ['refined_moonlight', 'got_liquor_worm', 'cheated_fz_stones', 'fz_cold'],
            advanceMainStep: 2,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              leftExpr: 'pensive',
              rightExpr: 'shock',
              text: '空窍中酒虫吐出清气，把翠绿真元提纯为中阶苍绿；更深处，棕木叶翅的六转仙蛊再度蛰伏。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              leftExpr: 'smirk',
              rightExpr: 'shock',
              text: '两只一转蛊胃口不小，学堂这点补助远远不够。明日散学，去大门做一门无本生意。',
            },
          ],
          verdict: '青竹引酒虫，蝉醒镇花酒，半盏茶顷炼成月光夺头名。甲等胞弟与满堂同窗失声。',
        },
      ],
    },

    /* ==================== CHAPTER 3: DEMON WALKING IN THE LIGHT (#022-#038) ==================== */
    act3_academy_gaowan: {
      id: 'act3_academy_gaowan',
      kicker: '第三章 · 光明中行走',
      title: '在光明中行走的魔头',
      bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 月刃飞舞',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '转眼十来日过去，山雾初散，晨光斜照潮湿的青石演武坪，成群彩雀鹦鹉拖着七彩长尾掠过飞檐。学堂家老催动三转白银真元，掌心掬起一捧清澈如水的幽蓝月华虚空一切，巴掌大月刃嗤地斩落十米外草人傀儡头颅，随即宣布三日后考校月刃，头名有赏。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 考核夺魁',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'smirk',
          fx: 'slash_moon',
          timeCard: { span: '三日后', place: '演武坪 · 月刃考核', note: '头名赏金悬前，众目聚于草人', mode: 'days' },
          text: '三日考核，古月漠北、古月赤城与方正皆三发全中傀儡胸膛。轮到最后上场的你，第一记月刃竟故意高高飞过竹墙，惹起满场哄笑嘲讽。方正刚攥拳以为胜券在握，你右掌一翻行云流水连劈两道月刃，瞬间齐斩草人脖颈，草头滚出三米。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '演武场霎时鸦雀无声，方正满腔澎湃骤然落空，连家老也皱眉惊疑。我视若无睹，只眯眼仰望云隙天光里翩翩飞旋的七彩雀群，春天的晨光，还真是明媚啊。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          leftPose: 'sigh',
          text: '可风光背后尽是开销。月光蛊每日两顿吞食四片月兰花瓣，酒虫四日饮尽一坛两石的青竹酒，单养两只一转蛊日耗便近一块元石，况且温养丙等空窍更要日夜砸石。世人常说养蛊就像养情妇，既养不起，也用不起。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 班头之饵',
          left: CAST.fy_calm,
          right: CAST.elder,
          rightPose: 'nod',
          text: '傍晚残阳如血，学堂照例发下本期补贴，你一并领走了月刃考核的头名赏金。学堂家老当众宣布：三月内率先晋升一转中阶者另有重赏，并设班头一名、副班头两名，享十石与五石补助、受同窗鞠躬问好。满堂少年顿时双目放光、摩拳擦掌。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '倚在学堂大门外冷笑旁观。不论家族、门派还是前世血翼魔教，一切组织的本质都不过是资源再分配。所谓荣耀与权位，不过是吊在毛驴前的胡萝卜，诱人钻营卖命。而元石，才是蛊师修行的首要资源。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 长凳拦门',
          left: CAST.fy_calm,
          right: CAST.mobei,
          leftExpr: 'smirk',
          rightPose: 'sneer',
          text: '散学铃声甫落，你搬条长凳横拦在学堂必经的大门中央。第一批兴冲冲涌出的学员顿时被拦住去路，有人怒骂：“区区丙等穷疯了么，也敢挡小爷的路？”乙等少主古月漠北与赤城更是抬脚踢凳喝骂。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.mobei,
          leftExpr: 'smirk',
          leftPose: 'sneer',
          text: '“族规鼓励同窗切磋，输者献一块元石作彩头。我正好缺钱买酒，诸位是一个个上来讨教，还是直接每人交出一块元石？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月漠北',
          left: CAST.fy_calm,
          right: CAST.mobei,
          rightPose: 'rage',
          text: '“放你妈的屁！就凭你一个区区丙等，也想战胜我堂堂乙等？大伙儿一起上，把这不知死活的疯子打趴下！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 点穴立威',
          left: CAST.fy_calm,
          right: CAST.mobei,
          leftExpr: 'cold',
          rightPose: 'step_back',
          fx: 'heavy_hit',
          text: '少年们未及合围，你已如虎入羊群。手掌下沿精准劈中抢先咒骂者颈侧致昏，矮身一脚踢得挥拳者捂裆跪地哀嚎。古月漠北暴怒挥拳扑来，遭你脚腕微转错肩让过，左手食中二指往他锁骨中央精准一戳，马脸少主顿时两眼一黑扑通晕厥。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 规矩压场',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'cold',
          text: '反手扫翻古月赤城，眨眼功夫大门前躺倒一片。三名少女退到墙角被逼急，掌心齐亮蓝芒叫喊着“再过来便用月刃射你”，却被你一句“学堂禁动蛊虫，违者开除”慑得蓝光一散，闪电放倒两人；末后少女双膝发软，赶忙捧出钱袋认输。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 阁楼暗观',
          left: CAST.fy_calm,
          right: CAST.elder,
          rightPose: 'nod',
          text: '高阁之上，学堂家老早将一切尽收眼底。凡人侍卫请命拿人，反遭家老厉斥并革去头领之职：“小辈斗殴不出人命便能砥砺血性，为何要阻？这方源专砍颈侧不伤后脑、只勒索一块元石守住底线，是天生战斗蛊师，比你们这群奴才懂规矩！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 门前兄弟',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'smirk',
          rightExpr: 'timid',
          rightPose: 'startle',
          text: '最后五名学员姗姗赶至，古月方正赫然在列。他望着满地昏迷呻吟的同窗目瞪口呆，急切劝你快向家老认错免被开除。你微笑点头道声“有道理”，话锋一转便报出“每人一块元石”。方正护住腰间荷包，又羞又怒咬紧下唇。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          leftExpr: 'cold',
          rightExpr: 'timid',
          rightPose: 'bow',
          text: '“哥……你连我也抢么？”',
          microChoices: [
            {
              title: '扯过荷包，一视同仁',
              desc: '',
              effect: { stones: 18, infamy: 3, flag: 'extorted_fangzheng' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月方正',
                  rightExpr: 'shock',
                  rightPose: 'rage',
                  text: '“哥！你怎么连亲弟弟的元石都抢！”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'cold',
                  leftPose: 'turn_away',
                  rightExpr: 'shock',
                  text: '“进了学堂只论族规。切磋彩头，一视同仁。”',
                },
              ],
            },
            {
              title: '跳过荷包，冷言点拨',
              desc: '',
              effect: { merit: 12, wall: 4, flag: 'fz_warm' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'pensive',
                  rightExpr: 'timid',
                  text: '“收好你的元石，别被人当成争权夺利的傻枪使。”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  leftPose: 'turn_away',
                  rightExpr: 'timid',
                  rightPose: 'startle',
                  text: '你转身便走。方正紧攥的拳头一点点松开，望向背影低低喊了半声“哥”。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 无本生意',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'smirk',
          rightPose: 'rage',
          text: '临走你眼神一寒，逼得余下几名少年乖乖蹲身替你搜出地上同窗钱袋里的单块元石，你拎起沉甸甸的钱袋回到客栈，叫掌柜把青竹酒一坛坛搬进房去。此后每七日发补贴你便如期堵门，学堂家老翻遍族规抓不到违制把柄，反倒逼得全班疯练基本拳脚。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 漠脉暗手',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          rightPose: 'sneer',
          timeCard: { span: '十余日后 · 暮色', place: '山寨客栈 · 饭堂', note: '两度戳昏少主，漠脉怒气登门', mode: 'days' },
          text: '古月漠北两度被你两招戳昏，其姐、二转中阶蛊师古月漠颜侦察归来大怒，竟阳奉阴违违背爷爷古月漠尘“长辈不得插手小辈争斗”的严诫。傍晚客栈饭堂里，身材魁梧、吊梢眉蜡黄脸的漠家豪奴高碗大步堵到饭桌前，抱臂狰狞冷笑。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '高碗',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          rightPose: 'lean_in',
          text: '“哈哈，古月方源，你大祸临头了知不知道？竟敢连着打昏我们漠家小少爷，大小姐这就赶来拿你算账，小子，你今天插翅难飞！”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 客栈戏耍',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'smirk',
          text: '你把高碗当作空气自顾吃菜。不多时，腰系赤色二转腰带的古月漠颜率一众豪奴闯入饭堂，居高临下冷笑问你“拳头滋味香不香”。你吃饱放下筷子，斜瞥她一眼淡问：“谁告诉你我是古月方源的？”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 借规入舍',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'smirk',
          rightPose: 'tremble',
          text: '漠颜登时一愣，高碗跪地冷汗涔涔不敢打包票，孪生兄弟容貌极似，甲等方正可是族长一系红人。你顺势起身淡道“我带你去学堂宿舍找他”，大摇大摆把一众豪奴领至学堂大门，借族规把其余打手拦在门外，只准漠颜带高碗一人入内。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'smirk',
          leftPose: 'sneer',
          rightPose: 'startle',
          text: '“我可从未说我不是古月方源。如今人已带到，只是族规明文，任何人不得擅闯学员宿舍拿人。漠颜学姐，你可要想清楚了。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 大敞房门',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftPose: 'turn_away',
          rightPose: 'rage',
          text: '漠颜这才惊觉遭戏耍，怒极伸出的右手却因顾忌连累漠家与爷爷，硬生生僵在门外一步之处。你反手将房门大敞洞开，背对二转强敌径自盘榻修炼。漠颜羞怒叫骂半晌深觉丢份，只得愤愤跺脚离去，临走厉令高碗通宵堵院死守。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'pensive',
          leftPose: 'turn_away',
          rightPose: 'tremble',
          timeCard: { span: '寒夜 · 露重', place: '学堂宿舍 · 敞门', note: '恶奴守院彻夜，孤榻运元不息', mode: 'night' },
          text: '有的时候阻止人的不是物质难题，而是心灵枷锁。深夜山寒露重，门外高碗冷得瑟缩又不敢走，只得彻夜叫骂恐吓。我稳坐榻上，借酒虫将青铜真元提纯为苍绿中阶、一波波冲刷光膜，直到掌心元石渐渐失了光泽，心底只落三个字：你骂吧。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 破晓出巷',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.gaowan,
          rightPose: 'lean_in',
          timeCard: { span: '五更 · 残星', place: '学堂外 · 湿冷暗巷', note: '寒雾浸透筋骨，今宵既分生死', mode: 'night' },
          text: '熬至凌晨将晓，残星寥落，寒潮湿气早已浸透蹲缩墙角的高碗筋骨。你松掌洒下吸尽的元石渣粉，悄然活络开筋骨，推开敞了一夜的木门步入冷巷。高碗双耳一动倏地弹起，吊梢眉下凶光毕露如饿极鬣狗，狞笑着迈步逼来。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 压着你打',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.gaowan,
          leftPose: 'lean_in',
          fx: 'shake',
          text: '你率先跃步抢攻。高碗苦练拳脚数十年已臻凡人武艺巅峰，小臂硬如铁板；你却再不留手，招招抠眼、戳喉、掌根轰下巴、肘击软腰、膝顶胯裆。高碗忌惮族律不敢杀古月主子处处掣肘，一方存杀机一方有顾忌，冷巷中竟被你这十五岁少年死死压着打。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'right',
          speakerName: '高碗',
          left: CAST.fy_calm,
          leftExpr: 'smirk',
          right: CAST.gaowan,
          rightPose: 'sneer',
          text: '“臭小子，体格终究撑不住了吧！族规有令在学堂里不能动用月光蛊，你今天注定是老子的阶下囚！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 违制又如何',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.gaowan,
          rightPose: 'step_back',
          fx: 'slash_moon',
          text: '高碗活动开筋骨愈发凶悍，砂钵铁拳带风砸至。你心境如冰后跃半丈，掌心幽蓝月华陡盛，中阶苍绿真元催动的森冷月芒寒气逼人。高碗色变厉喝你在学堂动蛊违制，你只冷笑一句“学族规从不是为了守族规”，他顿觉亡魂大冒，嘶声狂喊救命。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 侍卫冷眼',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'cold',
          leftPose: 'lean_in',
          rightPose: 'tremble',
          text: '凄厉呼救声惊动十余名学堂侍卫奔来围观，却竟无一人肯替外姓奴仆挡在古月族人身前。高碗彻底心凉，绝望嘶嚎着“我们都是外姓人不能见死不救”，退路却已被你冷冷封死。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'cold',
          rightPose: 'tremble',
          text: '“你叫吧，叫得再大声也没用。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          leftExpr: 'pensive',
          text: '黑暗是规矩的黑暗，光明是规矩的光明。恶奴敢向主子挥拳本就当死，今晚斩了高碗，明日认罚三十元石，再将尸匣送上漠府后门石阶，三转家老古月漠尘投鼠忌器，为保漠家名誉与漠北安危，必得咽下苦果反赔我三十石。魔头，原就该在光明中行走。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_gaowan_alley_moonblade_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 冷巷月刃',
          left: null,
          right: null,
          fx: 'slash_moon',
          text: '寒雨斜落青石巷，幽蓝月华自你掌锋激射而出。高碗双臂架拳硬挡，冷芒擦过小臂溅开几星血珠，退路已绝的恶奴发出一声困兽嘶吼，缩肩猛扑而至。',
        },
      ],
      finalPrompt: '冷巷寒风灌袖，退路已断的壮汉家奴高碗目露凶光，如困兽般挥拳扑至身前。',
      choices: [
        {
          title: '催月光蛊，冷巷速斩',
          desc: '',
          seal: '速斩',
          combat: 'gao_wan',
          effect: {
            unlockSystem: 'aperture',
            stones: 25,
            infamy: 6,
            flags: ['did_academy_extortion', 'fought_gaowan'],
            advanceMainStep: 3,
          },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_gaowan_alley_moonblade_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: null,
              right: null,
              text: '足尖一点退开半丈，苍绿真元涌入月光蛊。高碗见寒芒乍现，狂吼着缩肩硬顶扑来。',
            },
            {
              lens: 'tableau',
              bg: `${EV}/event_gaowan_alley_moonblade_v01.png`,
              speaker: 'inner',
              speakerName: '古月方源',
              left: null,
              right: null,
              text: '斩了此獠送上漠府石阶，古月漠尘就会明白，规矩这东西魔头用得更顺手。',
            },
          ],
          preCombatVerdict: '退路已断，高碗挥拳扑面而来，催动月光蛊就在今夜了断。',
          verdict: '月刃斩高碗，尸匣登漠府。三转家老古月漠尘被迫妥协，你正式在光明中前行。',
        },
        {
          title: '游步耗力，护体稳杀',
          desc: '',
          seal: '稳杀',
          combat: 'gao_wan',
          effect: {
            unlockSystem: 'aperture',
            stones: 15,
            wall: 6,
            startShieldBonus: 50,
            infamy: 4,
            flags: ['did_academy_extortion', 'fought_gaowan', 'wore_down_gaowan'],
            advanceMainStep: 3,
          },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_gaowan_alley_moonblade_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: null,
              right: null,
              text: '借青苔侧步游走，高碗筋骨早已冻僵，几记重拳接连落空，喘息顿时粗重。',
            },
          ],
          preCombatVerdict: '冷巷青苔湿滑，高碗筋骨已僵，游步周旋便能耗尽其气力。',
          verdict: '冷巷以巧破力斩高碗，尸匣登漠府震慑古月漠尘，空窍修行随之展开。',
        },
      ],
    },

    /* ==================== CHAPTER 4: DO NOT OVERTHINK KILLING (#039-#048) ==================== */
    act4_caravan_jinsheng: {
      id: 'act4_caravan_jinsheng',
      kicker: '第四章 · 蛤蟆商队',
      title: '杀人不要想太多',
      bg: `${BG}/bg_caravan_camp_night_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 蛤蟆商队',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'nod',
          text: '五月春夏之交，青茅山梯田青翠如海，一阵清脆驼铃忽自山道蜿蜒传来。高逾两米五、背生铜铆钉般疣粒的宝气黄铜蟾打头入寨，圆饼麻子脸的四转大商贾富盘坐蟾头笑眯眯抱拳；身后黑釉肥甲虫、彩羽驼鸡、翼蛇与成群货蟾绵延入谷，古月博亲自出迎。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 夜市鼎沸',
          left: CAST.fy_calm,
          right: null,
          timeCard: { span: '是夜 · 华灯初上', place: '商队大营 · 夜市', note: '彩帐连绵如海，紫金顽石待启', mode: 'night' },
          text: '傍晚时分，山寨外拔地而起一片红蓝黄绿的高大彩帐与地摊，入夜灯火通明、叫卖如沸：“蓝海云茶砖五石一块！”“蛮力天牛蛊！”“新鲜知心草两石一斤，掺食月兰花瓣最省资财！”大批族人蜂拥抢购知心草，你按住腰间钱袋，径直穿过人潮。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_caravan_stone_gambling_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 紫金赌坊',
          left: null,
          right: null,
          text: '越往深处越显锦绣，你停在一座门柱阴刻“小施勇气得春夏秋冬禄，大展身手获东南西北财，横批时来运转”的灰色大帐前。帐内寂静无声，三排柜台摆满形态各异的化石：蛊虫绝食偶会自行封印化作顽石，十赌八九空，却总有一夜暴富的传奇勾人入局。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '记忆里，商队入山第一晚便有幸运儿在这柜台花十石买下紫金石皮化石，解出一只值五百石的二转癞土蛤蟆。架上紫金化石足有二十余块，扁平如饼的不是、石皮光滑的不是，凭前世经营中型赌石场的经验，我迅速锁死最符合标准的六块。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 挑定六石',
          settlement: { id: 'caravan_buy_fossils', creditKey: 'caravan_stones', effect: { stones: -60 } },
          left: CAST.fy_calm,
          right: null,
          text: '你连掌眼也省了，一开口便连点六块紫金石、痛快拍出六十块元石，直把接待女蛊师喜得眼送秋波，以为撞上了古月哪支豪门阔少。周围老赌徒却纷纷摇头嗤笑：“又是个糟蹋家产的愣头青，居然信什么幸运色选石，简直把元石往水里砸！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 亲手解石',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'sneer',
          ritual: 'gamble_stone',
          text: '你婉拒免费代解，掌心泛起如水月华亲自揉磨，老辣精微的控蛊手法令老赌徒微露惊容。可连磨三块皆化空粉，第四块磨出黑墨石心仍只是石中石。嗤笑声里，身穿金袍的商队二公子贾金生摇扇踱近，你已托起案上第五块紫金原石。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 黄泥土球',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'lean_in',
          text: '仅十个呼吸，紫金石皮磨尽，掌心竟露出一块凹凸不平的黄泥土球。蓝光细细搓落泥屑，满帐蛊师霎时瞪眼惊呼“不会真有料吧？”。眼线急报而来的贾金生三步并作两步闯至案前，嘴角挂着虚伪笑意抬手阻拦。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          right: CAST.jia,
          leftExpr: 'smirk',
          rightPose: 'sneer',
          text: '“小弟弟，悠着点。本公子乃这赌石场掌柜贾金生，念你头一回赌石不想你血本无归，出四十块元石买你手里这泥球，如何？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.jia,
          leftExpr: 'smirk',
          leftPose: 'sneer',
          rightPose: 'startle',
          text: '“四十块元石？看来你是打算强买我手中的化石了。强买既坏赌场规矩，又在青茅山上——你是想当众欺负我这个姓古月的？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 活蟾苏醒',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'step_back',
          fx: 'flash',
          text: '一句话举重若轻，满帐古月族人顿时同仇敌忾围拢上来，吓得贾金生脸色骤变急忙摆手改口。你不再理他，缓搓泥粉，泥黄宝光刺破石皮，一只巴掌大小、背满褐黄疣粒的蟾蛊落于掌心。注入真元顷刻炼化，蛤蟆慢腾腾睁眼轻鸣一声：“呱！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 满场惊呼',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'tremble',
          text: '竟是活蛊。满帐霎时炸锅，有人眼红大喊“是稀有的二转癞土蛤蟆！”，女蛊师激动得语无伦次。贾金生面色惨白心如滴血，暗忖少年或许不识货正欲压价收购，却被你一番淡定报数彻底击碎幻想。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.jia,
          leftExpr: 'smirk',
          text: '“癞土蛤蟆，二转蛊虫，每顿食一斤肥沃黄泥，乃合炼宝气黄铜蟾的必需主蛊，市价五百块元石。贾金生，你若不收，我便卖给旁人了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'startle',
          text: '“别！别走！五百块便五百块，这只癞土蛤蟆我贾金生要了，五个钱袋现结！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 拎走第六石',
          settlement: { id: 'caravan_sell_toad', creditKey: 'caravan_stones', effect: { stones: 500, flags: ['did_canon_toad_gamble', 'laundered_liquor'] } },
          left: CAST.fy_calm,
          right: CAST.jia,
          leftPose: 'turn_away',
          text: '银货两讫，你把五个沉甸甸的百石钱袋揣进怀中，起身竟顺手拎起柜台上那块未曾解开的第六块紫金石，头也不回步出大帐。身后女蛊师连连眨眼高呼“公子这块不解了吗？”，满帐蛊师面面相觑。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '深夜独回宿舍，催动月光将第六块紫金石磨成床边一摊空粉，心中却越发笃定。赌出癞土蛤蟆不过顺手挣笔启动资粮，私下解开第六石才是真正布局：往后我大可顺理成章宣称酒虫便是从中唤醒的，纵有人起疑，也拿“运气”二字无可奈何。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 猴儿酒显虫',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'cold',
          timeCard: { span: '次日 · 午间', place: '商队 · 蘑菇酒帐', note: '第六石尘落，酒虫当众显迹', mode: 'days' },
          text: '次日午间，你步入生满彩菌天真蘑菇、壁挂数十只透明水晶瓢虫酒囊的蓝色圆桶酒帐，点了一杯清甜猴儿酒，故意当着柜台一转男蛊师的面唤出白胖酒虫跃入杯中痛饮。那丁等男蛊师眼冒精光追出帐门诚恳求购，被你冷然拒走，酒虫的合理来路，已悄悄落在外人眼里。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 假蛊风波',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'nod',
          timeCard: { span: '是夜 · 集市喧哗', place: '大红帐前 · 暗巷', note: '假蛊风波忽起，棋子自入局中', mode: 'night' },
          text: '入夜集市突发喧哗。大红帐篷前，古月青年蛊师怒揪贾金生痛斥其拿臭屁肥虫冒充黑豕蛊诈骗二百五十石；贾金生却仗兄势吐沫冷笑。恰在此时，四转大商贾富笑眯眯分开人群走来，当众向古月青年拱手致歉并双倍赔付五百元石，博得满场欢呼赞誉。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 借酒消愁',
          left: CAST.fy_calm,
          right: CAST.jia,
          leftExpr: 'smirk',
          leftPose: 'lean_in',
          rightPose: 'sigh',
          text: '又一次沦为兄长踏脚石，贾金生脸色铁青狠跺一脚钻出后帘，独自冲进人声鼎沸的蘑菇酒帐大口灌酒，背对人群竟流下两行不甘清泪。冷眼看破贾家分产内斗的你悄然坐到他身旁，轻声丢出一句：“想对付你的哥哥吗？我有一笔大生意。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 暗巷截路',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'lean_in',
          text: '听你一语道破贾家分产秘辛与影壁买卖，贾金生先是惊疑戒备，见你起身欲去找贾富谈，终究按捺不住追出暗巷拦人。借着酒意，他既愿豪赌两千石翻盘，又恰察觉你空窍酒虫透出的一缕酒韵，折扇轻点掌心，眼中贪色更炽。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          right: CAST.jia,
          rightPose: 'sneer',
          text: '“两千石的买卖本公子赌了！不过顺道把那只酒虫也卖与本少罢。开个价，贾家亏待不了你。”',
          microChoices: [
            {
              title: '佯装动心，抛出瀑布秘闻',
              desc: '',
              effect: { stones: 25, flag: 'lured_jia_smooth' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'smirk',
                  rightPose: 'startle',
                  text: '“这虫并非买来，是我在后山瀑布石缝拾得的。”',
                },
                {
                  speaker: 'right',
                  speakerName: '贾金生',
                  rightPose: 'lean_in',
                  text: '“前辈遗藏？这二十五石先给你引路。快带本少去瞧瞧，若真有遗藏，另有重赏。”',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  leftExpr: 'smirk',
                  text: '刚被长兄训斥、急着抢功争产的人，最容易踩进自己挖好的坑。',
                },
              ],
            },
            {
              title: '冷言拒售，激他强逼带路',
              desc: '',
              effect: { infamy: 4, flag: 'lured_jia_cold' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '贾金生',
                  leftExpr: 'cold',
                  rightPose: 'rage',
                  text: '“敬酒不吃吃罚酒？既涉古月秘辛，今晚你带也得带，不带也得带。”',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 暴雨入缝',
          left: CAST.fy_calm,
          right: CAST.jia,
          timeCard: { span: '暴雨夜', place: '后山瀑布 · 秘洞石缝', note: '山雨洗尽血迹，瓮口悄然合拢', mode: 'night' },
          text: '暴雨渐起，贾金生甩开护卫独随你挤进瀑布巨石后的漆黑窄缝。石壁滑腻狭窄，行至深处，他终究按捺不住心中惊疑，低声发问：“贾富素以诚信示人，而我坑蒙拐骗，你为何偏选我做这买卖？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.jia,
          leftPose: 'turn_away',
          text: '“他修为太高，我不喜欢把主动权交到旁人手上。况且我从不信什么诚信，所谓信誉都是狗屁，不过是利益太小，打动不了人心罢了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 地狼蛛秘辛',
          left: CAST.fy_calm,
          leftExpr: 'pensive',
          right: CAST.jia,
          rightPose: 'sneer',
          text: '贾金生干笑两声疑虑顿消。挤入昏红秘洞验看影壁，他抚掌大笑挪揄古月四代，你只淡言“英雄小人不过都是他人看法”。随后他盯着枯骨得意炫耀：“花酒行者坐骑乃是善掘地遁的五转千里地狼蛛，这青土秘洞必是它所辟。老弟莫瞒我，你究竟藏了多少遗藏？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 影壁异变',
          left: CAST.fy_calm,
          leftExpr: 'smirk',
          right: CAST.flower_monk,
          leftPose: 'startle',
          fx: 'shake',
          text: '你眉峰陡锁，正觉漏了天大关节之际，异变骤生。一直循环的赤红影壁画面猛然一闪，化作浑身皮肉外翻却滴血全无的惨白花酒行者，背靠山壁狰狞狂笑，声浪震颤整座秘洞。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '花酒行者 · 残影',
          left: CAST.fy_calm,
          right: CAST.flower_monk,
          rightPose: 'rage',
          fx: 'shake',
          text: '“我就是花酒行者！后来人，能让我这影壁回放近百日，足以证明你对古月一族毫无好感。很好，覆灭古月一族，鸡犬不留，老夫的五转力量传承便全归你！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 杀机骤起',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.jia,
          leftPose: 'lean_in',
          rightPose: 'startle',
          text: '五转强者传承。贾金生呆立原地脑海轰鸣：五转便是雄霸一山的山主，若独吞此宝何愁压不过贾富？贪婪瞬间压垮理智，他眼底杀机一闪即藏，刚挤出虚伪笑容欲假谈平分再伺机灭口，却赫然见你已反身封死仅容一人的窄口。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.jia,
          rightPose: 'rage',
          text: '“五转传承！你不过一转丙等小鬼，怎配吞此造化？死在这无人知晓的窄缝里，谁也不会知道！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.jia,
          leftPose: 'lean_in',
          text: '“贾金生，其实我原本不想杀你，可惜了一个好棋子。只是你站在瓮底，却始终以为自己在瓮外——杀人就杀人，哪来那么多废话。”',
        },
      ],
      finalPrompt: '窄缝局促难转身，二转商修贾金生已翻手催蛊扑来。',
      choices: [
        {
          title: '封死窄口，迎战贾金生',
          desc: '',
          seal: '瓮杀',
          combat: 'jia_jinsheng',
          effect: {
            unlockSystem: 'workshop_full',
            addItem: 'toad_mud',
            infamy: 10,
            flags: ['caravan_resolved', 'lured_jia_cavern'],
            advanceMainStep: 4,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              rightPose: 'lean_in',
              text: '窄缝里腾挪不开，昂贵远程商蛊尽成摆设。贾金生催动赤铁真元扑来，你反手扬起苍绿月芒迎面切上。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '杀人不要想太多。先把此人打废拿下，善后处置胜负落定再说。',
            },
          ],
          preCombatVerdict: '石缝如瓮，贾金生赤铁真元已燃，杀机既起便容不得手软。',
          verdict: '紫金赌石得五百石，秘洞狭缝挫败贾金生。蛊鼎合炼与商队行市自此启封。',
        },
      ],
    },

    /* ==================== CHAPTER 5: BAMBOO GENTLEMAN - CLEARING SUSPICION (#049-#057) ==================== */
    act5_bamboo_gentleman: {
      id: 'act5_bamboo_gentleman',
      kicker: '第五章 · 君子的谎言',
      title: '竹君子 · 洗尽嫌疑',
      bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 冲破中阶',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'smirk',
          fx: 'flash',
          text: '连下四日的大雨洗尽山野血气，商队拔营远去。你缩居山寨宿舍，用卖蛊所得供养酒虫，借它提纯的真元日夜冲刷窍壁，终于在某夜引得苍绿元海马如龙、浪飞天，白色光膜融作波光流转的水膜，你竟压过甲等方正与漠北、赤城，抢先一步踏入一转中阶。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 浴血反杀',
          left: CAST.fy_calm,
          leftExpr: 'cold',
          right: CAST.elder,
          rightPose: 'startle',
          fx: 'shake',
          timeCard: { span: '次日 · 清晨', place: '古月族学 · 演武堂', note: '水膜初成，一转中阶破门而入', mode: 'night' },
          text: '次日清晨，学堂家老借你“无故旷课”欲罚站杀威，派两名侍卫破门抓人，反被你斩断臂腿浑身浴血拖进课堂，反扣一顶“冲击中阶遭恶奴破坏、辱骂先祖”的大帽。家老亲探水膜震骇失语，偏顾及族规脸面只能捏着鼻子褒奖，将约定的赏金推到你面前，当众任命你为班头。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 拒官立规',
          left: CAST.fy_calm,
          right: CAST.elder,
          leftExpr: 'smirk',
          rightPose: 'rage',
          text: '岂料满堂哗然声中，你竟微笑拒绝了这份象征体制荣耀与十石补贴的班头之位。散学门前，你更是拳翻新任班头古月漠北、扫倒副班头方正与赤城，立下“普通一块、副班头三块、班头八块”的新规，气得学堂家老拍案派人连日盯梢，详查你的起居行踪。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: null,
          leftExpr: 'pensive',
          text: '世人皆笑我桀骜孤僻、放着班头不当，却不知学堂家老的暗中盯梢正是我想要的。连日三点一线不出山寨，这三份详尽调查录与高调示弱的破绽，反替我攒下一张铁板一块的族内证词。算算日子，那位四转大商也该杀回来了。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 四转登门',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'lean_in',
          fx: 'pressure_zoom',
          timeCard: { span: '月圆夜', place: '家主阁 · 宗祠公堂', note: '四转商主压堂，案影暗藏杀机', mode: 'night' },
          text: '圆月在浮云间若隐若现，家主阁议事堂灯火通明却压抑如铁。四转大商贾富携五六名随从与证人昂然立于堂心，面对古月博让座坚辞不坐。四转黄金真元威压之下，满堂三转家老竟无一人敢坐。学堂家老脸色阴晴不定，匆匆将你带至大堂中央。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 当堂指认',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftPose: 'bow',
          text: '你神色淡漠躬身行礼。贾富双目如冷刃剐来，偏头低问身旁那名赌石场女蛊师：“是他吗？”女蛊师目光灼灼咬定：“就是他，绝对没错！”古月博不甘被外人施压，厉声以孪生弟弟相貌极似喝问震住女蛊师，贾富却跨步挡在身前，搬出古月先贤软硬兼施。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '贾富',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'lean_in',
          hook: 'jiafu_accuse',
          text: '“古月兄，舍弟贾金生昨夜失踪，恐怕凶多吉少。商队里最后与他因酒虫起冲突的，正是贵族古月方源。今日若不给个交代，贾氏断难善罢甘休。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 族长心算',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          rightPose: 'nod',
          text: '古月博微微颔首，心中早已权衡清楚：若真是这丙等惹的祸，弃卒交人换山寨安宁毫不心疼，只要绝不连累甲等方正便可。面上却露出慈祥和蔼的笑容，温言向你发问。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          hook: 'guyuebo_ask',
          text: '“方源，不必紧张。你可知道贾金生的消息么？”',
          microChoices: [
            {
              title: '反问：贾金生是谁',
              desc: '',
              effect: { wall: 5, flag: 'deadpan_who_is_jia' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'smirk',
                  text: '“贾金生是谁？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  leftExpr: 'smirk',
                  text: '贾富身旁的赌石女蛊师当即尖声叫破：“他撒谎！第五块紫金石开出癞土蛤蟆，正是贾公子出五百石买下的！”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'smirk',
                  leftPose: 'nod',
                  text: '“原来那位阔绰公子叫贾金生。我只知银货两讫，拎了余下的第六石便回寨潜修，哪记得买家大名。”',
                },
              ],
            },
            {
              title: '亮出第六石与学堂证词',
              desc: '',
              effect: { merit: 6, flag: 'presented_sixth_stone' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  leftExpr: 'pensive',
                  leftPose: 'bow',
                  text: '“学生买回第六块紫金石解出酒虫，便闭门苦冲中阶。学堂家老日夜派人盯着，何曾私见过贾公子。”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  rightPose: 'nod',
                  text: '古月博顺势颔首，学堂家老眼神微闪未作反驳。贾富面色不动，冷眼示意身旁另一名证人出列。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 酒虫现形',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftPose: 'startle',
          text: '恰在此时，随行的酒铺男蛊师得意跳出高声指认：“大人，那天午间他在酒铺点猴儿酒亲手唤出酒虫痛饮，夜里更与贾金生公子同席密谈许久！”学堂家老顿时眼中精芒爆闪，众家老齐声喝问酒虫是否抢自贾金生。你恰到好处地握拳露出不忿惊容，猛然昂首叫屈。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          leftPose: 'rage',
          text: '“怎么可能是他的？这酒虫明明就是我带回宿舍的第六块紫金石里开出来的！赌石场女蛊师可以作证！贾金生见我有酒虫想强买，我拒售走人，他冲我放了狠话便不见人影！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 抽丝剥茧',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'smirk',
          rightPose: 'sigh',
          text: '女蛊师不敢撒谎，只得证实你确曾带走第六石。你更顺口抖出贾金生以假蛊诈人、遭贾富当众赔付之事，令众家老看向贾富的眼神顿时意味深长。古月博追问贾家追踪魂香的冥路蝶，贾富沉声坦言蛊死香散、连雨洗迹，凶手手法老辣至极，既不贪蛊亦未勒索。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 议堂寂然',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'pensive',
          text: '一时间大堂静默无声。既不为蛊也不为财，那凶手杀贾金生究竟图什么？你不动声色扫过满堂深思的家老，维持着少年不甘受冤的倔强神态，忽向贾富抛出一颗石子。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'smirk',
          leftPose: 'sneer',
          rightPose: 'startle',
          hook: 'jia_twist_quote',
          text: '“也许贾金生就是你干掉的呢！我早就听说你们贾家要分家产，死了一个兄弟，你分到的家产不就多了么？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 贾家内斗',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'smirk',
          hook: 'jia_inner_strife',
          text: '虽有家老立刻低喝让你住嘴，思维涟漪却已荡遍全堂。忽有一位家老轻声吐出四字：“贾家内斗！”刹那间众人目光骤亮：贾金生遇害连累贾富，最大受益者分明是贾富死敌贾贵。老辣灭迹绝非十五岁少年能为，一切豁然贯通。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源 · 心声',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'pensive',
          text: '让人从心底信服，从不是靠说服，而是引导他们自行拼出真相。看贾富面沉如水，他此刻恐怕已深信幕后黑手就是贾贵。只是空口无凭难向老父交代，走投无路之际，他定要狠心将我推作替罪羊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '贾富',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'rage',
          fx: 'shake',
          text: '“方源！你有什么人证能证明你不在场、没有时间暗害舍弟？其他的都不用说，你只需告诉我——有，还是没有！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 证人现身',
          left: CAST.fy_calm,
          right: CAST.elder,
          rightPose: 'lean_in',
          text: '你装作百口莫辩，愤慨咬牙挤出“没有”二字。贾富刚要顺势宣判，一直立在你身后的学堂家老却一个跨步挡到身前，迎着族长古月博鼓励目光昂首朗声道：“他当然有证人，老夫就是他的证人！这些日老夫暗中详查他起居行踪，根本没有暗害贾金生的时间！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 足迹清白',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          rightPose: 'sigh',
          text: '古月高层显已决意护短不背黑锅。贾富脸色铁青，咬牙当堂催爆足迹蛊，黄绿荧粉飞旋出堂，映出你最近三万步荧光脚印，尽在学堂宿舍与客栈之间，一片清白毫无疑点。贾富长叹一口气，终于从怀中取出一枚小巧玉盒。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 青玉白华',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'cold',
          text: '玉盒开启，半透明翠绿玉片里静静封印着一只指甲盖长、纤细修长的碧玉竹节虫，体表泛着温润白华。堂中立有家老失声惊呼：“青玉为躯，白华覆体，这是四转测谎奇蛊竹君子！”连古月博都动容劝阻，何必浪掷此等四转稀珍。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '贾富',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'cold',
          rightPose: 'lean_in',
          text: '“此蛊乃我年少解石所得，以真诚为食，唯至诚君子方可炼化。方源，你只需解玉将其收入空窍，我问什么你答什么，随后取蛊验色，凡吐一句假话，竹君子便会寸寸变色！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 四转竹君子',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'cold',
          ritual: 'bamboo_gentleman',
          text: '你毫无犹豫解开玉片，将虚弱的竹君子收入空窍。刹那微绿清芒照彻青铜元海，仿佛人心纤毫毕现。你心中默唤沉眠的六转春秋蝉，一缕恢弘苍茫的仙蛊气息悄然压下，直将四转竹君子慑得收光缩团、瑟瑟发抖。公堂三轮盘问，骤然降临。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 验蛊一线',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          leftExpr: 'cold',
          fx: 'pressure_zoom',
          text: '三问落定，宗祠议事堂静得落针可闻。四转竹君子犹在空窍里微微发烫，贾富、古月博与诸位家老数十双目光齐齐锁住你的掌心。',
        },
      ],
      finalPrompt: '四转竹君子尚在空窍深处，只差最后落子。',
      choices: [
        {
          title: '稳住蝉息，吐蛊验色',
          desc: '',
          seal: '洗嫌',
          effect: {
            unlockSystem: 'fates',
            merit: 20,
            infamy: -6,
            addItem: 'zhixin_grass',
            flags: ['passed_bamboo_test', 'became_monitor'],
            advanceMainStep: 5,
          },
          afterBeats: [
            {
              lens: 'stage',
              bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 寸色未改',
              left: CAST.fy_calm,
              right: CAST.guyue_bo,
              leftExpr: 'cold',
              fx: 'flash',
              text: '你稳住蝉息从容吐出竹君子落于掌心。满堂数十双眼睛注视下，青玉竹节碧绿如初，分毫未变。一干家老齐齐暗松一口长气。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
              speaker: 'right',
              speakerName: '古月博',
              left: CAST.fy_calm,
              right: CAST.guyue_bo,
              leftExpr: 'smirk',
              rightPose: 'sneer',
              text: '“竹君子至诚无欺，寸色未改。贾老弟，这回可还我古月族人一个清白了？”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 海纳百川',
              left: CAST.elder,
              right: CAST.guyue_bo,
              leftPose: 'bow',
              rightPose: 'nod',
              text: '贾富望着手中无真诚可食而注定死去的竹君子却并不惋惜，只拱手沉声道“回族定重金聘请捕神铁血冷彻查此事”，便干净利落离去。散堂后古月博独留学堂家老，借人祖规矩捕智慧之喻点拨“家族里不是只有规矩，还有血脉之情，海纳百川有容乃大”，自此撤去了对你的打压。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 月夜山道',
              left: CAST.jiafu,
              right: null,
              leftPose: 'sneer',
              hook: 'jiafu_aide_ask',
              timeCard: { span: '散堂后 · 寒月', place: '青茅山道', note: '竹色未改，黄铜蟾载雾远去', mode: 'night' },
              text: '明月如盘，山道上宝气黄铜蟾纵跃疾驰。随行心腹终于忍不住打破死寂，低声进言：“主子，贾金生死了，回族该如何向老爷交代？何不先寻个替罪羊……”寒月下，贾富摇了摇头，忽然发出一声意味深长的冷笑。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
              speaker: 'left',
              speakerName: '贾富 · 长廊低语',
              left: CAST.jiafu,
              right: null,
              leftPose: 'nod',
              hook: 'jiafu_hallway',
              text: '“真凶是谁眼下重要么？我冒着风险坐都不坐、连四转竹君子都用了，回族还要重金聘请捕神铁血冷。父亲相信也好、怀疑也罢，我已经表明了‘态度’。”',
            },
            {
              lens: 'tableau',
              bg: `${EV}/event_renzu_wisdom_strength_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 人祖传',
              left: null,
              right: null,
              text: '《人祖传》说，人祖收起规与矩，力量与智慧离去，网底只余态度、相信与怀疑三蛊。三蛊齐飞，人祖终究只抓住了最能说明一切的态度蛊。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
              speaker: 'inner',
              speakerName: '古月方源 · 心声',
              left: CAST.fy_calm,
              right: null,
              leftExpr: 'pensive',
              leftPose: 'sigh',
              text: '明月松间照，清泉石上流。遥送贾富一行没入密林，捕神铁血冷事务缠身至少两三年后方至，整整一年清静已然到手。世人多如井畔捞月之猴，错把水中月影当真月——此生就愿成真月，出天山，戏云海，照古今，行走在黑暗的诸天之上。眼下，该去破开花酒洞那面红壁了。',
            },
          ],
          verdict: '蝉息慑四转竹君子，洗尽嫌疑。宿命暗线与花酒二层秘境自此敞开。',
        },
        {
          title: '掀案发难，硬突公堂',
          desc: '',
          seal: '偏锋',
          whatIfEnd: 'whatif_defy_jiafu',
          effect: { whatIfEnd: 'whatif_defy_jiafu' },
          afterBeats: [
            {
              lens: 'stage',
              bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: CAST.fy_calm,
              leftExpr: 'cold',
              right: CAST.jiafu,
              fx: 'shake',
              text: '空窍里的竹君子寸寸泛黑。你掀案劈出月刃，贾富与古月博同时翻脸，黄金真元如山压下，封死宗祠每寸退路。',
            },
          ],
          verdict: '羽翼未丰而硬撞两位四转，终成死局。',
        },
      ],
    },

    /* ==================== ACT 5: FLOWER VAULT LAYER 2 & WANG DA (#060-#080) ==================== */
    act5_vault2_wangda: {
      id: 'act5_vault2_wangda',
      kicker: '第六章 · 破壁推石',
      title: '壁破甬道 · 玉皮与血债',
      bg: `${BG}/bg_flower_wine_cavern_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 蛊室与槐树院',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '学堂蛊室重开，木架上果然不见玉皮蛊，你挑走增幅月刃的小光蛊。同夜月下槐树院，古月博将一转玉皮蛊私赐予方正。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 首朵地藏花',
          left: CAST.fy_stealth,
          right: null,
          fx: 'slash_moon',
          text: '深夜潜回山缝，月刃连劈赤壁现出斜下甬道。尽头第一朵地藏花中，静卧着能永久刻印一猪之力的一转白豕蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 荒林夺猪',
          left: CAST.fy_stealth,
          right: null,
          text: '白豕蛊每五日食一整头野猪。深林刚放倒壮猪，四名猎手围拢上来，为首背弓壮汉王二皱眉厉喝让你滚。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '“滚？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 猎户暗线',
          left: CAST.fy_stealth,
          right: null,
          text: '幽蓝月刃掠过林雾斩断前人小臂。你避开王二冷箭、重创两猎手逼他逃入野猪林，又夜摸山脚王家院灭口，老猎户临死漏口：失踪三年的长子王大根本没死。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 树冠画像',
          left: CAST.fy_stealth,
          right: CAST.wangda,
          timeCard: { span: '数日后', place: '后山荒林 · 树冠', note: '断趾浅印留痕，毒修暗伏林间', mode: 'days' },
          text: '数日后荒林树冠现出隐蔽树屋，木墙钉着你的炭笔肖像与暗红追踪圆圈。王大走了狗屎运修成二转毒修，正揣着爱别离与幽影随行蛊潜回来寻仇。',
          microChoices: [
            {
              title: '改道留痕，诱他错认方正',
              desc: '',
              effect: { stones: 25, infamy: 8, flag: 'wangda_baited_fz' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '王大只凭模糊画像认脸。收起特异衣饰改道而行，他迟早撞上落单的古月方正，族中护卫自会替我收拾。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '你冷眼记下草地上那串左脚缺三趾、草鞋短截的浅淡脚印。',
                },
              ],
            },
            {
              title: '记清断趾破绽，伺机亲斩',
              desc: '',
              effect: { wall: 6, infamy: 4, flag: 'wangda_tracked_self' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '他空窍里只有毒蛊与潜行蛊，连只正经防蛊都没有。记下这串缺三趾的浅印，正好趁早截杀断根。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 推石得玉皮',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '养圆一猪之力重返二层，斜坡横堵着两人高的巨型圆石。双掌抵死冷石，双腿青筋暴起硬扛回滚巨力，圆石终于沉闷滚入凹槽。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 二花现玉皮',
          left: CAST.fy_calm,
          right: null,
          fx: 'flash',
          text: '第二密室豁然洞开。第二朵地藏花缓缓舒展，静静托起温润如翠玉的一转玉皮蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '密室后竟连着三十亩地下石林，玉眼石猴眶里的玉珠正好饲喂玉皮蛊。月光小光、白豕、玉皮俱全，一转巅峰已成。',
        },
      ],
      finalPrompt: '年末考核在即。离开二层秘境前，先清哪处猎场？',
      choices: [
        {
          title: '入野猪林，清剿王二一伙',
          desc: '',
          seal: '猎肉',
          combat: 'hunter_wanger',
          effect: {
            addGu: 'white_boar',
            addGu2: 'jade_skin',
            addItem: 'boar_meat',
            flags: ['opened_vault_layer2', 'got_white_boar', 'got_jade_skin'],
            advanceMainStep: 6,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '荒林寒风卷起落叶，野猪低吼与王二弦响同时响起。你踏步前冲，筋骨间隐隐回荡白豕巨力。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '先抹平王二备足猪精肉。至于寻仇的王大，便留给落单的胞弟与族卫去撞罢。',
            },
          ],
          preCombatVerdict: '荒林寒风乍紧，弓弦与野猪低吼齐响，借一猪之力先清猎场。',
          verdict: '破壁推石，斩绝王二，白豕与玉皮齐聚空窍。一转巅峰獠牙已藏袖中。',
        },
        {
          title: '进地下石林，猎猴挖玉珠',
          desc: '',
          seal: '石林',
          combat: 'stone_monkey_pack',
          effect: {
            addGu: 'white_boar',
            addGu2: 'jade_skin',
            addItem: 'jade_eye',
            flags: ['opened_vault_layer2', 'got_white_boar', 'got_jade_skin'],
            advanceMainStep: 6,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '红光照着倒悬石柱，数十双泛玉光的猴眼在阴影里齐齐睁开。淡绿玉光随即覆满你双臂。',
            },
          ],
          preCombatVerdict: '倒悬石林幽红隐隐，成群玉眼石猴自暗影扑落，迎头一战正试锋芒。',
          verdict: '石林砺锋，玉珠满囊。你带着圆满一猪之力迈向年末大考。',
        },
        {
          title: '夜蹲树屋，亲斩毒修王大',
          desc: '',
          seal: '断根',
          combat: 'wang_da',
          effect: {
            addGu: 'white_boar',
            addGu2: 'jade_skin',
            infamy: 6,
            flags: ['opened_vault_layer2', 'got_white_boar', 'got_jade_skin', 'wangda_killed_by_fy'],
            advanceMainStep: 6,
          },
          afterBeats: [
            {
              speaker: 'right',
              speakerName: '王大',
              right: CAST.wangda,
              text: '“古月方源！拿命偿我爹和二弟的血债！”',
            },
            {
              speaker: 'narrator',
              speakerName: '旁白',
              right: CAST.wangda,
              text: '暗紫毒雾散开，你目光锁死他左足那只缺了三趾的短截草鞋，迎雾抢攻。',
            },
          ],
          preCombatVerdict: '暗紫毒雾自树屋弥漫，左足缺趾的二转毒修已现身，速战断根方无后患。',
          verdict: '荒林暗战毒修王大。无论由谁毙命，那双断趾草鞋终将埋下后患引线。',
        },
      ],
    },

    /* ==================== ACT 6: YEAR-END EXAM - HOT BLOOD & COLD BLOOD (#081-#087) ==================== */
    act6_hot_cold_blood: {
      id: 'act6_hot_cold_blood',
      kicker: '第七章 · 年末考核',
      title: '热血和冷血',
      bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 修为检测',
          left: CAST.fy_calm,
          right: CAST.mobei,
          timeCard: { span: '岁末 · 寒冬', place: '古月演武坪 · 年末大考', note: '一年苦修见真章，冬风凛冽', mode: 'season' },
          text: '冬风凛冽，年末考核开场。你平平静静测出一转巅峰，漠北与赤城相视嗤笑。下一刻执事失声唱报：古月方正，二转初阶。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 全族沸腾',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '高台古月博抚须大笑，满场喝彩震天。方正凭二转赤铁真元横扫同窗立于台心，抬头迎向最后一战的亲哥哥。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 抢攻掀翻',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          fx: 'heavy_hit',
          text: '锣声甫响，你不等方正拉开身位放月刃，蹬石贴身连环短打，砰地把毫无实战火候的弟弟掀翻在青石台上。全场欢呼卡壳。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 玉光复起',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          fx: 'flash',
          text: '扑倒的少年在满场呐喊中咬牙起身，一层璀璨翠绿玉光覆满全身，正是古月博月下私赐的玉皮蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          text: '“我站起来了。哥，我要击败你！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月青书 · 观战席',
          left: CAST.fy_calm,
          right: CAST.qingshu,
          text: '“方正已是二转，又有玉皮护身，方源纵以小光增幅月刃也破不开防御。此战过后，方正便真正崛起了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 散月举拳',
          left: CAST.fy_blood,
          right: CAST.fz_hard,
          text: '四周全是给弟弟助威的声浪。你散去掌心青芒，缓缓举起右拳，把右臂拉成一张满弦硬弓。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_blood,
          right: CAST.fz_hard,
          fx: 'shake',
          text: '“弟弟……想要击败我，你还差得远呢。”',
          microChoices: [
            {
              title: '血拳直撞，硬轰中路玉皮',
              desc: '',
              effect: { startShieldBonus: 80, flag: 'exam_cold_pressure' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '玉皮蛊最怕沉重蛮力硬震。哪怕指节见骨，只要顶住第一波反震，他的二转真元便撑不住。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '双足扣紧青石，筋骨下白豕一猪之力涌满双拳。',
                },
              ],
            },
            {
              title: '冷语攻心，先浇熄他虚火',
              desc: '',
              effect: { wall: 6, flag: 'exam_crushed_will' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“靠别人捧出来的热血，挨上两拳便散了。”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '方正脚步微滞，沸腾战意被这句寒话浇得一沉，咬牙扑来。',
                },
              ],
            },
          ],
        },
      ],
      finalPrompt: '二转方正披满玉光冲至三步之内，以一转巅峰迎战二转初阶。',
      choices: [
        {
          title: '血拳碎玉，硬撼二转方正',
          desc: '',
          seal: '碎玉',
          combat: 'fang_zheng_exam',
          effect: {
            stones: 100,
            merit: 35,
            flags: ['won_year_end_exam', 'crushed_fz_jade_skin'],
            advanceMainStep: 7,
          },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_yearend_shatter_jade_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 血拳碎玉',
              left: null,
              right: null,
              fx: 'heavy_hit',
              text: '一拳呼啸砸向翠绿玉光，脆裂声炸开，护体青玉应声崩裂飞溅，台下欢呼骤然一滞。反震撕开指节皮肉，你眉峰未皱，迈步再冲。',
            },
            {
              lens: 'tableau',
              bg: `${EV}/event_yearend_shatter_jade_v01.png`,
              speaker: 'inner',
              speakerName: '古月方源',
              left: null,
              right: null,
              text: '热血最怕冷水。今日便把全寨捧出来的甲等神话，一拳一拳砸碎。',
            },
          ],
          preCombatVerdict: '翠绿玉光覆满擂台，二转胞弟挟全寨呼声疾冲而至，唯以一猪蛮力硬撼中路。',
          verdict: '一转巅峰血拳碎玉，二转甲等昏死全场。你垂下染血双拳扫视死寂三百族人，淡声落下一句：“抱歉，让你们失望了。”',
        },
        {
          title: '杀机失控，碎玉后补拳绝杀',
          desc: '',
          seal: '绝脉',
          whatIfEnd: 'whatif_kill_fangzheng',
          effect: { whatIfEnd: 'whatif_kill_fangzheng' },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_yearend_shatter_jade_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: null,
              right: null,
              fx: 'heavy_hit',
              text: '一猪之力连拳砸碎玉光，染血指骨碾向昏死胞弟咽喉。高台上古月博与三名家老的黄金真元同时劈落。',
            },
          ],
          verdict: '众目睽睽绝杀甲等希望，触发四转雷霆格杀。',
        },
      ],
    },

    /* ==================== ACT 7: RANK 2, FAMILY SPLIT & MAN SHI (#088-#113) ==================== */
    act7_divide_manshi: {
      id: 'act7_divide_manshi',
      kicker: '第八章 · 破转变产',
      title: '破二转分家 · 酒肆震蛮石',
      bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 闭关破二转',
          left: CAST.fy_calm,
          right: null,
          timeCard: { span: '开春 · 毕业分家', place: '孤室闭关 · 三日三夜', note: '铁壁将碎，二转赤铁真元初萌', mode: 'season' },
          text: '毕业后你遭冻土安插进角三小组刁难，干脆贴条闭关三天三夜，借酒虫与元石冲破晶壁，破入二转初阶赤铁真元。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_refinement_backlash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 合炼白玉蛊',
          left: null,
          right: null,
          fx: 'flash',
          text: '脱组分家却遭冻土行贿强塞采蜜酒死差。你孤注一掷以白豕、玉皮与野猪王雪獠牙开炉合炼，险成二转防蛊白玉蛊。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 持律登门',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          text: '你提着染血任务凭证与内务堂印信踏进旧院。贪婪舅母仍在撒泼哭嚎，你将族律文书往木案上一拍。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          text: '“我已是二转蛊师，按族律单立门户。青竹酒肆、竹楼与九叶生机草，舅父体面交出来，还是等执法堂点算？”',
          microChoices: [
            {
              title: '趁胜追讨历年私吞租息',
              desc: '',
              effect: { stones: 65, infamy: 4, flag: 'squeezed_dongtu' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '古月冻土额角青筋直跳，慑于族律与二转修为，咬牙又点出一袋元石拍在案上。',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“舅父放心，往后还有一笔更大的买卖找您商量。”',
                },
              ],
            },
            {
              title: '只取契书，留着他贪念',
              desc: '',
              effect: { stones: 40, merit: 10, flag: 'baited_dongtu_buyout' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月冻土',
                  text: '“哼，一介少年郎哪懂经营酒肆，早晚还得求到我门下。”',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '狼潮一到，山寨房产全会贬成废柴。留着你这份自信，才好高价卖给你。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 树屋暗标',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          text: '刚合炼出二转月芒蛊，贾富已率商队返山，挂出三日后大树屋暗标告示。木柜摆着第二只酒虫、黑豕与赤铁舍利，实权家老古月药姬却当众放话，笑称溢价者皆是冤大头。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          text: '大狼潮迫近，酒肆竹楼很快一文不值。高位甩卖给贪心舅父套现，算死药姬心理精准绝杀暗标。老太婆，你太嫩了。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_tavern_boar_clue_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 酒肆砸场',
          left: null,
          right: null,
          text: '回青竹酒肆清点账册准备变产，大堂酒坛砰地炸碎。二转恶客古月蛮石踩上酒桌大骂酒如马尿，随从江牙脸色发白急拦，提醒他曾在白凝冰手下逃得性命。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.manshi,
          text: '“把败绩当作荣耀来宣扬，这样的人有何可惧？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月蛮石',
          left: CAST.fy_blood,
          right: CAST.manshi,
          fx: 'shake',
          text: '“那、那双眼睛……怎么跟白家寨那个疯子一模一样！”',
        },
      ],
      finalPrompt: '古月蛮石被你盯得寒毛倒竖，恼羞成怒震碎酒桌扑来。',
      choices: [
        {
          title: '欺身出月芒，震退蛮石',
          desc: '',
          seal: '震客',
          combat: 'guyue_manshi',
          effect: {
            addGu: 'white_jade',
            addGu2: 'black_boar',
            addItem: 'iron_relic',
            stones: 90,
            flags: ['did_family_inheritance', 'broke_rank2_canon', 'scared_manshi', 'sold_tavern_to_dongtu'],
            advanceMainStep: 8,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              left: CAST.fy_blood,
              right: CAST.manshi,
              text: '你半句废话没有，袖中二转月芒斜削面门、白玉光甲覆体，迎着狂扑而来的蛮石抢步压上。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: null,
              text: '踩碎这跳梁恶客，便立刻把酒肆高位甩给舅父，去树屋暗标截走黑豕与赤铁舍利。',
            },
          ],
          preCombatVerdict: '酒桌碎裂，二转恶客古月蛮石恼羞成怒狂扑而来，白玉护体正好拿他试刃。',
          verdict: '酒肆震退蛮石，旋即高位卖产套现、树屋暗标戏耍药姬夺得黑豕与赤铁舍利。',
        },
      ],
    },

    /* ==================== ACT 8: MONKEY KING, RIVER SWALLOWING TOAD & ALLIANCE SLOPE (#114-#132) ==================== */
    act8_monkey_king_centipede: {
      id: 'act8_monkey_king_centipede',
      kicker: '第九章 · 独行石林',
      title: '石林斩猴王 · 吞江炼四味',
      bg: `${BG}/bg_underground_stone_forest_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 河道巨变',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '吞服赤铁舍利破入二转中阶、养圆黑白双猪之力后，山脚河道突发变故。议事厅气氛凝重，古月赤山当堂举荐了你。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '“一只迷路的五转吞江蟾堵在山脚沉睡。若惊怒此蟾水淹半山、逼出狼巢，大狼潮便会提前爆发。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 借浪推蟾',
          left: CAST.fy_calm,
          right: null,
          text: '河床间小山般的巨蟾呼呼沉睡。你默算潮势，借扑岸浪涛与双猪巨力硬推巨蟾下移三百余米。巨蟾睁开深绿睡眼望了你一瞬，翻身入江，淤泥中留下一只满壳苦贝酒的百年苦贝。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 四味酒虫',
          left: CAST.fy_calm,
          right: null,
          fx: 'flash',
          text: '回花酒二层密室，摆开蜜酒、白粮液、杨梅酒与苦贝酒四坛酸甜苦辣。两只酒虫跃入酒坛投石催炼，终成四色流转的二转四味酒虫。',
        },
        {
          lens: 'tableau',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 会盟坡邀战',
          left: null,
          right: null,
          timeCard: { span: '数月后 · 盛夏', place: '青茅山 · 会盟坡', note: '三寨高层齐聚，虚名皆作尘土', mode: 'season' },
          text: '三寨集会会盟坡。此前赤山力斗败于熊力，事后拎着元石苦求你避战。今日三族高层齐聚，熊力果然越众遥指邀战，全坡数百双眼睛刷地望来。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '“哦，那我认输。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 割耳种草',
          left: CAST.fy_stealth,
          right: null,
          fx: 'shake',
          text: '身后哄笑咒骂炸开，你背手下坡。入夜穿过地下石林踏入花酒三层，拔刃亲手割下右耳，将第三朵地藏花里的地听肉耳草按入血肉。贴壁听音，深窟传出金属狂转摩擦声，盘踞着野生三转锯齿金蜈。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 石柱猴王',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '二转难敌三转凶蜈，你记下洞位暂退石林。合炼隐鳞蛊还差隐石蛊，你顶起白玉光甲步向中央巨柱，半空一道扭曲虚影无声扑落。',
        },
      ],
      finalPrompt: '中央石柱阴影晃动，隐身百兽王玉眼石猴王无声扑来。',
      choices: [
        {
          title: '双猪白玉，斩隐身猴王',
          desc: '',
          seal: '斩王',
          combat: 'jade_monkey_king',
          effect: {
            addGu: 'four_liquor',
            addGu2: 'stealth_scales',
            addItem: 'jade_eye',
            flags: ['slain_monkey_king', 'alliance_slope_forfeit', 'spotted_chainsaw_cave'],
            advanceMainStep: 9,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '石屑纷飞，无形利爪撕风直扑咽喉。你亮起白玉光甲硬接一击，黑白双猪巨力贯满双拳迎向阴影。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '严冬不肃杀，何以见阳春。斩下此王夺取隐石，合炼隐鳞蛊后便无后顾之忧。',
            },
          ],
          preCombatVerdict: '中央石柱寒风掠颈，隐身百兽王已自暗处亮爪，唯有白玉硬顶、双猪反杀。',
          verdict: '石林斩猴王夺隐石炼隐鳞，会盟坡弃虚名，四味酒虫俱成，三层金蜈洞已锁定。',
        },
      ],
    },

    /* ==================== ACT 9: WILD SKIRMISH & QINGSHU VS BAI NINGBING (#133-#145) ==================== */
    act9_wood_charm_ice: {
      id: 'act9_wood_charm_ice',
      kicker: '第十章 · 冰魄与木魅',
      title: '野外混战 · 木魅战冰魄',
      bg: `${BG}/bg_wolf_tide_storm_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 狼潮前夕',
          left: CAST.fy_stealth,
          right: null,
          text: '狼嚎渐渐漫过山脊。大狼潮前夕野外巡查频遇狂躁豪电狼，右耳肉耳草忽听前方山坳杀声震天。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 北冥冰魄',
          left: CAST.fy_stealth,
          right: CAST.bai,
          fx: 'flash',
          text: '白袍银发少年提冰刃立于尸堆，会盟坡耀武扬威的熊力连三息没撑过便冻毙当场。空窍溢散的寒潮绝非寻常甲等，而是注定早夭的北冥冰魄十绝体。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_blood,
          right: CAST.bai,
          text: '“古月方源？那个在会盟坡干脆认输的家伙。怎么，也想趁本少压着修为捡便宜。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 影之殇',
          left: CAST.fy_blood,
          right: CAST.bai,
          fx: 'shake',
          text: '重伤熊姜催动偏门反噬蛊影殇锁住白凝冰影子。你非但没碰白凝冰，反而暴起月芒狠劈熊姜，借影殇反伤震得白凝冰闷哼吐血。',
          microChoices: [
            {
              title: '提刃反追，压向古月防线',
              desc: '',
              effect: { stones: 35, infamy: 6, flag: 'chased_bai_wild' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '横行青茅的白家奇才竟被二转古月蛊师追得衣衫破损，一路逼到了古月巡防队眼前。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  right: CAST.bai_fury,
                  text: '前有古月青书堵截、后有你的月芒与狼群围合。白凝冰轻笑一声，引爆右臂霜妖蛊自断右臂破局，三转雪银真元彻底解封。',
                },
              ],
            },
            {
              title: '抽身避锋，留给古月青书',
              desc: '',
              effect: { wall: 6, flag: 'left_bai_to_qingshu' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '二转尚可借影殇戏耍，北冥冰魄一旦解封三转，留下拼命只有死路。舞台让给正道英雄罢。',
                },
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  right: CAST.bai_fury,
                  text: '“哈……这才像样，这才够精彩。”',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 危局辞别',
          left: CAST.qingshu,
          right: CAST.fz_hard,
          text: '冰爆震裂山道，你借口回寨报信果断退离，引来一片鄙夷。危局当前，古月青书却温和转身望住古月方正。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'left',
          speakerName: '古月青书',
          left: CAST.qingshu,
          right: CAST.fz_hard,
          text: '“方正，你也离开。你是我族唯一的甲等。为了家族，我们都可以死，而你不可以死。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.qingshu,
          right: CAST.bai_fury,
          fx: 'flash',
          text: '“古月青书。凭你一个二转，也想留下解封三转的本少？”',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_qingshu_wood_charm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 枯木殉族',
          left: null,
          right: null,
          fx: 'shake',
          text: '青书黑发抽出翠绿枝叶，决然催动燃命三转木魅蛊。双目木化失明、双耳失聪，仍凭残存触觉以青藤死死绞住白凝冰咽喉，拼得对方重伤险死，自己彻底油尽灯枯，化作一株挺立的枯木。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 林口拦路',
          left: CAST.fy_stealth,
          right: null,
          text: '你早已催动隐鳞绕出战圈，顺手收割白家哨探。不料退路林口黑气翻涌，方才未咽气的熊姜拖着游僵残躯，借狂躁豪电狼群堵死了去路。',
        },
      ],
      finalPrompt: '山坳硝烟未散，濒死熊姜与豪电狼群正拦在林口。',
      choices: [
        {
          title: '反杀熊姜，夺取影殇蛊',
          desc: '',
          seal: '反杀',
          combat: 'xiong_jiang',
          effect: {
            addGu: 'shadow_wound',
            stones: 70,
            flags: ['saw_bai_ten_extreme', 'qingshu_fallen', 'chased_bai_arm_off'],
            advanceMainStep: 10,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '狼群呼啸合围，满身尸气的熊姜十指泛毒，影殇蛊冷冷锁向你的影脚。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '正道的牺牲向来动人，可活着拿走实利的，从来只有魔头。斩了此獠，我必须冲三转。',
            },
          ],
          preCombatVerdict: '林口狼影环伺，游僵熊姜垂死反扑，偏门影殇蛊已锁向脚下影迹。',
          verdict: '影殇逼白凝冰断臂解封，古月青书木魅殉族，你反杀熊姜夺影殇蛊。大狼潮将至。',
        },
      ],
    },

    /* ==================== ACT 10: GREAT WOLF TIDE, RANK 3 & LOTUS (#146-#169) ==================== */
    act10_wolf_tide_lotus: {
      id: 'act10_wolf_tide_lotus',
      kicker: '第十一章 · 狼潮压寨',
      title: '大狼潮临 · 晋三转夺宝莲',
      bg: `${BG}/bg_wolf_tide_storm_v01.png`,
      beats: [
        {
          lens: 'tableau',
          bg: `${EV}/event_wolf_tide_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 十年大狼潮',
          left: null,
          right: null,
          fx: 'shake',
          timeCard: { span: '秋雷压寨 · 大狼潮', place: '青茅三寨 · 外围防线', note: '十年兽劫将临，血火覆山', mode: 'season' },
          text: '漆黑雷云压住山顶。成千上万头豪电狼如铁灰潮水撞向竹木寨墙，血肉与电光在暴雨中不断炸开。三寨陷入死劫，人人在喊大义，你却已算清破三转的最后一步。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_refinement_backlash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 人兽葬生',
          left: null,
          right: null,
          fx: 'flash',
          text: '阴冷山洞，药脉少女古月药乐绑在巨石上。黑熊俯身吞噬温热血肉，你抱臂旁观：无我相、无人相、红粉骷髅，白骨皮肉。佛祖一视同仁，魔头亦然。血光冲天，人兽葬生蛊成。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 破入三转',
          left: CAST.fy_calm,
          right: null,
          fx: 'flash',
          text: '滚烫血焰冲碎二转巅峰铁壁，一池凛冽三转雪银真元绽开。先天资质微跌至四成三，但活过狼潮，资质自有机缘可改。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 议事堂晋老',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '存亡关头，你顶着三转真元公然踏进议事堂，震得满堂家老哑口无言。古月博压下复杂心绪，依族规当众宣令。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '“既已晋升三转，便册封古月家老，准入族库支取三转合炼秘材。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_stealth,
          right: null,
          text: '有族库托底，天蓬与血月已触手可及。地听肉耳草再探金蜈洞，那条野生三转锯齿金蜈仍在死守深窟，身后泉眼透出的灵韵正是三转移动元泉，天元宝莲。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血火寨墙',
          left: CAST.fy_blood,
          right: null,
          text: '重返血火前线，万兽王雷冠头狼在雨中长嚎，狡电狈隐伏指挥。竹墙摇摇欲坠，古月方正浑身染血咬牙砍狼；另一侧孤崖上，独臂白凝冰提刃静望。',
          microChoices: [
            {
              title: '顺手一记血月，救下方正',
              desc: '',
              effect: { merit: 18, flag: 'wolf_helped_fz' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月方正',
                  right: CAST.fz_hard,
                  text: '“哥……”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  right: CAST.fz_hard,
                  text: '“别死太早，甲等族人抵得上一笔军功。”',
                },
              ],
            },
            {
              title: '冷眼掠过墙头，直取战利',
              desc: '',
              effect: { stones: 45, infamy: 6, flag: 'wolf_ignored_fz' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '方正滚地避过狼爪被族人险险拉回，抬头只看见你踏着雪银真元掠入雨幕的背影。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_blood,
          right: CAST.bai_fury,
          fx: 'flash',
          text: '“断我一臂不过数月，你也三转了。正好，让我看看你新成的锋芒。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 雷云血气',
          left: CAST.fy_demon,
          right: CAST.bai_fury,
          text: '金蜈洞、万兽王雷冠头狼、断崖白凝冰，三路死劫同时逼近。古月寨顶厚重雷云深处，忽闪过一缕令人心悸的五转暗红血气。',
        },
      ],
      finalPrompt: '三转初成，三路凶险尽在眼前。先斩向哪一处？',
      choices: [
        {
          title: '闯金蜈洞，降蜈夺宝莲',
          desc: '',
          seal: '降蜈',
          combat: 'wild_chainsaw',
          effect: {
            addGu: 'canopy',
            addGu2: 'heavenly_lotus',
            addItem: 'wolf_eye',
            flags: ['broke_rank3_elder', 'got_heavenly_lotus', 'saw_blood_drop_omen'],
            advanceMainStep: 11,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '暗窟石屑狂飞，一丈长的锯齿金蜈双排银齿狂转绞来。你周身亮起白光虚甲迎头压上。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '降服此蜈夺下天元宝莲，再配三转天蓬护体，山外纵来大人物也有几分周旋余地。',
            },
          ],
          preCombatVerdict: '深窟石屑飞溅，野生三转锯齿金蜈银齿狂转绞来，天元宝莲近在咫尺。',
          verdict: '强破三转晋家老，降服锯齿金蜈，天蓬蛊与天元宝莲齐入空窍。',
        },
        {
          title: '直捣血窟，斩杀雷冠头狼',
          desc: '',
          seal: '斩狼',
          combat: 'wolf_king',
          effect: {
            addGu: 'blood_moon',
            addGu2: 'heavenly_lotus',
            merit: 50,
            flags: ['broke_rank3_elder', 'got_heavenly_lotus', 'saw_blood_drop_omen'],
            advanceMainStep: 11,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '幽蓝雷弧撕裂雨幕，万兽王雷冠头狼咆哮扑来。你催动血月锋芒迎头杀入狼潮。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '斩了雷冠头狼坐稳家老权位，再回花酒三层收走天元宝莲。',
            },
          ],
          preCombatVerdict: '暴雨雷弧撕裂夜空，万兽王雷冠头狼挟百狼扑杀而至，三转锋芒当立血火之间。',
          verdict: '血战万兽王雷冠头狼，力挽狂澜，血月蛊与天元宝莲俱入手中。',
        },
        {
          title: '登狼潮孤崖，二战白凝冰',
          desc: '',
          seal: '二战',
          combat: 'bai_ningbing_mid',
          effect: {
            addGu: 'canopy',
            addGu2: 'heavenly_lotus',
            flags: ['broke_rank3_elder', 'got_heavenly_lotus', 'fought_bai_second', 'saw_blood_drop_omen'],
            advanceMainStep: 11,
          },
          afterBeats: [
            {
              speaker: 'right',
              speakerName: '白凝冰',
              text: '“暴雨孤崖，倒是个好地方。看看谁的三转更利。”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '摸清他三转冰刃火候，再回窟收齐天蓬蛊与天元宝莲。',
            },
          ],
          preCombatVerdict: '寒霜卷过狼潮孤崖，独臂白凝冰提冰刃冷目相向，两位三转宿敌再度交锋。',
          verdict: '狼潮孤崖二战白凝冰，三转初阶力压独臂十绝奇才，天蓬与宝莲尽归囊中。',
        },
      ],
    },

    /* ==================== ACT 11: FIVE-RANK GOD CATCHER & IRONIC REVERSAL (#170-#181) ==================== */
    act11_tie_investigate: {
      id: 'act11_tie_investigate',
      kicker: '第十二章 · 阴差阳错',
      title: '五转神捕 · 阴差阳错',
      bg: `${BG}/bg_mountain_pass_checkpoint_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_mountain_pass_checkpoint_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 玄铁马车',
          left: CAST.fy_calm,
          right: CAST.tie,
          fx: 'pressure_zoom',
          text: '狼潮最危急之际，一辆玄铁黑帘马车碾过尸山驶入古道。帘后两声闷咳，一道气机隔空斩退狡电狈救下两位族长。五转重伤神捕铁血冷抵山，十七岁爱女铁若男踏下车辕。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 敲诈漠尘',
          left: CAST.fy_calm,
          right: CAST.mochen_elder,
          text: '趁各脉人心惶惶，你挟三转家老权势登门敲诈漠北亲爷爷古月漠尘，硬榨出大笔元石与专疗锯齿金蜈断齿的二转生铁蛊。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 开棺验鞋',
          left: CAST.fy_calm,
          right: CAST.tie,
          fx: 'pressure_zoom',
          timeCard: { span: '翌日 · 宗祠堂审', place: '古月议事堂', note: '神捕入山，旧案草鞋重见天日', mode: 'days' },
          text: '翌日议事堂气氛凝结。铁若男违父嘱催动直觉蛊，命人撬开昔年刺杀方正那名无名毒修的棺木，冷然举起一双草鞋。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie,
          text: '“左脚齐根缺三趾，草鞋量身短截，他是本地猎户王老汉的长子王大。古月方源，你灭人满门引来复仇，还险些害亲弟弟替你送命。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          text: '“再查贾金生失踪案。你当初区区丙等四成四，根本不够连解五块紫金石，偏偏前几日独购青竹酒正合酒虫食性。贾金生就死在你的秘洞里。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          fx: 'shake',
          text: '“王大当年刺杀的是我……是因为你？！哥哥，你怎么能这样对我！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          text: '“直觉蛊只能给方向，定不了罪。贾富当年携竹君子当堂验过，通体碧绿。空口臆测，便想拿一名三转家老？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 重映花海',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          fx: 'flash',
          text: '铁若男咬牙调阅当年开窍大典留影。画壁展开：面对弟弟甲等、自己跌落丙等，十五岁的古月方源脸上竟无半分起伏，平静得像局外看客。少女骤变脸色。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          text: '“古月族长，人祖二女古月阴荒，十绝血脉神妙莫测。方源根本不是丙等，他是失传百年的十绝天资，古月阴荒体！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          fx: 'shake',
          text: '“铁小姐！此乃古月氏最高机密，今日谁也不准动古月方源一根寒毛！”',
        },
      ],
      finalPrompt: '铁若男误判你为古月阴荒十绝体，古月博翻脸死保。车帘后，铁血冷已感应到宗祠地底异动。',
      choices: [
        {
          title: '借古月博威势，潜赴灵泉',
          desc: '',
          seal: '借势',
          effect: {
            stones: 180,
            addItem: 'raw_iron_gu',
            unlockBloodSpring: true,
            flags: ['tie_resolved', 'tie_misjudged_yinhuang', 'extorted_mochen_iron'],
            advanceMainStep: 12,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              right: CAST.tie_unmask,
              text: '铁若男按剑退回马车。黑帘后传出铁血冷低沉之声：“若男，古月宗祠地底，有比贾金生案可怕百倍的血气醒了。”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '阴差阳错赢下喘息，生铁蛊也已修好金蜈断齿。趁铁血冷入渊之前，先携天元宝莲去引动灵泉秘脉。',
            },
          ],
          verdict: '开棺断趾草鞋险揭旧案，少女却误推古月阴荒体。地底禁地之门随之震颤。',
        },
        {
          title: '古道石关，硬撼铁若男突围',
          desc: '',
          seal: '突关',
          combat: 'tie_ruonan',
          effect: {
            stones: 120,
            addItem: 'raw_iron_gu',
            unlockBloodSpring: true,
            flags: ['tie_resolved', 'tie_misjudged_yinhuang', 'clashed_tie_pass'],
            advanceMainStep: 12,
          },
          afterBeats: [
            {
              speaker: 'right',
              speakerName: '铁若男',
              right: CAST.tie_unmask,
              text: '“就算你是十绝体，犯下的血债也休想一笔勾销。”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '逼退她夺了玄铁令牌便走，铁血冷的目光已经落向宗祠正下方。',
            },
          ],
          preCombatVerdict: '古道石关寒剑出鞘，铁若男按剑截住去路，唯有硬撼突围方能抢占先机。',
          verdict: '石关激战铁若男，借乱突围直扑宗祠地底。',
        },
      ],
    },

    /* ==================== ACT 12: BLOOD LAKE FIVE-RANK BATTLE & THREE-CLAN TOURNEY (#182-#193) ==================== */
    act12_blood_lake_tourney: {
      id: 'act12_blood_lake_tourney',
      kicker: '第十三章 · 血湖与大比',
      title: '血湖五转战 · 三族大比',
      bg: `${BG}/bg_blood_spring_crypt_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 坠入血湖',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '你潜至古月地下灵泉，投入元石、借怀中天元宝莲灵韵引动泉脉。泉壁坍塌，滚烫血水如瀑将你卷入青茅山腹最深处的地底血湖墓地。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血鬼飞僵',
          left: CAST.fy_blood,
          right: CAST.first_gen,
          fx: 'flash',
          text: '血浪翻涌，巨大血棺悬空震裂。赤毛獠牙的魔怪缓缓睁眼，竟是借血鬼尸蛊活了千年的五转血鬼飞僵，古月一代老祖。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_lake_rank5_clash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 五转血战',
          left: null,
          right: null,
          fx: 'shake',
          text: '正气长虹劈开血雾，重伤五转神捕铁血冷孤身杀入。油龙火龙烧退血河蟒，山丘巨傀硬撼血蝠与血狂蛊，两大五转死战余波几乎将三转撕碎。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 吞石窍破土',
          left: CAST.fy_stealth,
          right: null,
          text: '岩壁暗角露出尘封石茧，沉睡着花酒行者遗留的五转坐骑千里地狼蛛。你毫不犹豫吞下饮鸩止渴的三转石窍蛊，空窍灰岩封死，磅礴三转巅峰真元倾泻，魔蛛六足凿穿百丈岩层直冲地面。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 三族大比',
          left: CAST.fy_blood,
          right: CAST.bai_fury,
          text: '破土日光刺眼，山野正值三家族长坐镇的真正三族大比。百里混战正酣，独臂白凝冰纵横全场，一人力敌三寨百名精锐而不落下风。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_frost_showdown_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 白相仙蛇',
          left: null,
          right: null,
          fx: 'flash',
          text: '千里地狼蛛狂奔杀出，锯齿金蜈银齿嘶鸣。白凝冰踏雪升空，唤出庞然晶莹的白相仙蛇俯视全场。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_blood,
          right: CAST.bai_fury,
          text: '“有意思。方源，你果然没有令本少失望。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 铁面托孤',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          fx: 'shake',
          text: '山腹剧震，一只玄铁巨手破土而出，将染血碎裂的青铜面具轻柔托给痛哭失声的铁若男。铁血冷已在血湖殉道，临终将镇魔铁索与符底抽薪钉入一代老祖体内。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 万鹤蔽日',
          left: CAST.fy_demon,
          right: CAST.sky_crane,
          fx: 'flash',
          text: '苍穹骤黑，上万铁喙飞鹤遮天压向青茅，三家族长联手抵御顷刻陨落。白眉老者脚踏万兽王铁喙飞鹤王傲立云端。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'right',
          speakerName: '天鹤上人',
          left: CAST.fy_demon,
          right: CAST.sky_crane,
          text: '“呵呵呵，铁血冷正是老夫一封信笺引来的。师兄啊，今日不仅让你断子绝孙，我还要夺回血海真传。”',
        },
      ],
      finalPrompt: '三族大比已成炼狱前奏，白凝冰驾白相仙蛇俯冲而下。',
      choices: [
        {
          title: '骑地狼蛛，三战白相仙蛇',
          desc: '',
          seal: '三战',
          combat: 'bai_ningbing',
          effect: {
            stones: 160,
            flags: ['saw_blood_lake', 'survived_blood_lake', 'used_stone_aperture', 'fought_bai_third', 'sky_crane_arrived'],
            advanceMainStep: 13,
          },
          afterBeats: [
            {
              speaker: 'right',
              speakerName: '白凝冰',
              right: CAST.bai_fury,
              text: '“管他天上来了什么五转老东西，先接本少这一剑。”',
            },
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '铁喙鹤潮自苍穹俯冲、血湖杀意翻涌而上。你催动石窍巅峰真元，驾魔蛛迎头撞向白相仙蛇。',
            },
          ],
          preCombatVerdict: '百里战场霜雪漫天，白凝冰驾白相仙蛇俯冲而下，地狼蛛与金蜈齐鸣迎击。',
          verdict: '三族大比骑地狼蛛三战白相仙蛇。神捕殉道、鹤灾降临，终极血幕展开。',
        },
      ],
    },

    /* ==================== ACT 13: BLOOD CURTAIN & SECOND SPRING AUTUMN REBIRTH (#194-#197) ==================== */
    act13_blood_curtain_rebirth: {
      id: 'act13_blood_curtain_rebirth',
      kicker: '第十四章 · 血幕天华',
      title: '春秋二世 · 假献宝莲',
      bg: `${BG}/bg_blood_spring_crypt_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '天鹤上人',
          left: CAST.sky_crane,
          right: CAST.first_gen,
          fx: 'shake',
          text: '“当年双鹤同遇血海真宝，你暗算夺走血颅蛊改姓养族千年，还寻来阴阳转身妄图成人。老夫靠存息玉葬吊命，等今天等太久了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 铁索拘宝',
          left: CAST.sky_crane,
          right: CAST.first_gen,
          fx: 'flash',
          text: '话音未落，铁血冷临终埋下的镇魔铁索锁死一代四肢，两团黄光硬生生将四转血颅蛊与阴阳转身蛊拘出体外。一代老祖獠牙作响，彻底失态。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_skull_refinement_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血幕绝境',
          left: null,
          right: null,
          fx: 'pressure_zoom',
          text: '一代捏碎五转血幕天华蛊，只出不进的赤红血罩扣死全场。老祖疯狂屠族灌颅，白凝冰十绝大限自爆撑破一角，临终留下一句“替我活下去，见证世间精彩”，可破冰老祖与天鹤转眼前后杀至。',
        },
        {
          lens: 'black',
          bg: null,
          speaker: 'inner',
          speakerName: '古月方源',
          left: null,
          right: null,
          fx: 'shatter_flash',
          text: '两大五转夹杀，前路已断。连同石化空窍与一身奇蛊一并引爆，春秋蝉，再渡光阴长河。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_cicada_time_river_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 二次重生',
          left: null,
          right: null,
          fx: 'flash',
          timeCard: { span: '光阴倒卷 · 十余息', place: '血幕之内', note: '春秋再鸣，死局重开一线生机', mode: 'night' },
          text: '一声清越蝉鸣震穿生死，光阴倒卷十余息。睁眼重回刚张开的血幕内，罩外天鹤焦急咆哮，身前一代正被铁索死锁，脚边滚落着被黄光封印的血颅与阴阳转身。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 托莲上前',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          text: '飞僵空窍已死不能自回真元，此刻最渴求回元之宝。你压住寒意，高高托起三转天元宝莲大步走向老祖。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          text: '“老祖，不肖子孙愿献天元宝莲，助老祖斩杀外敌，保我古月血脉。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 虎口拔牙',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          fx: 'shake',
          text: '罩外天鹤失色急吼万万不可，一代却狂喜探手来接。老祖双足踏入你臂展半步，黑白双猪之力已蓄满双臂。',
        },
      ],
      finalPrompt: '铁索封镇与死窍枯竭留出唯一一线窗口。破其血甲，抛祖出罩！',
      choices: [
        {
          title: '贴身暴起，破甲抛祖出罩',
          desc: '',
          seal: '改命',
          combat: 'first_gen_guyue',
          effect: {
            flags: ['saw_blood_lake', 'cicada_second_rebirth', 'fought_first_gen'],
          },
          afterBeats: [
            {
              speaker: 'right',
              speakerName: '古月一代老祖',
              text: '“区区三转小辈，竟敢虎口拔牙！”',
            },
            {
              speaker: 'left',
              speakerName: '古月方源',
              text: '“请老祖，出罩受死。”',
            },
          ],
          preCombatVerdict: '血幕罩顶，铁索锁身的一代老祖已探手入怀，唯有拼尽双猪巨力贴身破甲。',
          verdict: '春秋蝉二次逆流十余息。假献宝莲贴身暴起，硬撼铁索封镇的五转血僵残躯。',
        },
        {
          title: '血幕边缘，先调息整备',
          desc: '',
          seal: '整备',
          effect: { stones: 40, flag: 'saw_blood_lake' },
          afterBeats: [
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '此战容不得失手，先检视群蛊与食料，再一举改命。',
            },
          ],
          verdict: '暂退半息调息整备，随时重入血幕改命。',
        },
      ],
    },

    /* ==================== ACT 13B: THROW ANCESTOR & BLOOD SKULL ASCENSION (#197-#198) ==================== */
    hidden_blood_skull_ascend: {
      id: 'hidden_blood_skull_ascend',
      kicker: '第十四章 · 血幕改命',
      title: '双猪抛祖 · 血颅洗窍',
      bg: `${BG}/bg_blood_spring_crypt_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 双猪抛祖',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          fx: 'heavy_hit',
          text: '五转残躯血甲崩裂。你抓紧镇魔铁索，黑白双猪巨力齐涌双臂，将一代老祖迎着只出不进的赤红血罩狠狠抛了出去，重重砸在目瞪口呆的天鹤上人脚前。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'right',
          speakerName: '天鹤上人',
          left: CAST.fy_demon,
          right: CAST.sky_crane,
          text: '“好个古月小辈，老夫倒要谢你送礼！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血幕三言',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '血幕一散，外头胜出的五转必杀罩中所有人。你越过慌乱残众，目光落在银发白袍的白凝冰身上。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '“我有暂时解决十绝大限的方法，能让你起死回生。但成功率不高，极可能失败。可即便失败，也会让你最后的时光，变得精彩无比。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_demon,
          right: CAST.bai,
          fx: 'flash',
          text: '“那本少需要做什么。”',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_skull_refinement_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血颅蓄红',
          left: null,
          right: null,
          fx: 'shake',
          ritual: 'blood_skull_ascend',
          text: '脚边符底抽薪化作血水，你泄出蝉息顷刻炼化血颅与阴阳转身。白凝冰霜刃开道，你以血颅尽收同源精血，猩红水晶头骨缓缓悬至顶门，只待一念冲窍。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '“外头天鹤快斩了一代。你叫我出罩自爆控冰潮，我又没自爆过，怎么知道怎么控？万一洗完窍你反悔不救我呢。”',
          microChoices: [
            {
              title: '以虚弱之躯为质，激他同赌',
              desc: '',
              effect: { wall: 6, flag: 'gamble_bai_bold' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“我知道，你可以的。”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“洗窍后我空窍初塑战力大损，就在你身边。信不过，临死顺手冻死我便是。”',
                },
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  text: '“够痛快。本少陪你赌一把。”',
                },
              ],
            },
            {
              title: '约赴山外五域，见真正精彩',
              desc: '',
              effect: { merit: 10, flag: 'gamble_bai_grand' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“挡住外头那老东西，时机成熟我拉你回人间，去看山外五域真正的精彩。”',
                },
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  text: '“死前还能拉五转垫背，这买卖划算。”',
                },
              ],
            },
          ],
        },
      ],
      finalPrompt: '猩红血颅悬于顶门，三转石窍正待一念击碎。',
      choices: [
        {
          title: '引血颅红泉，冲碎石窍',
          desc: '',
          seal: '甲等',
          effect: {
            ascendClassA: true,
            addGu: 'blood_skull',
            infamy: 20,
            flags: ['ascended_class_a', 'persuaded_bai_ally', 'threw_first_gen_out'],
            advanceMainStep: 14,
          },
          afterBeats: [
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_spring_crypt_v01.png`,
              speaker: 'inner',
              speakerName: '古月方源',
              left: CAST.fy_demon,
              right: CAST.bai,
              fx: 'shatter_flash',
              text: '四转血颅凌驾三转石窍。红泉浇落，石化死窍崩解重归晶莹光膜。虽空窍初塑战力大损，先天资质却冲破甲等九成。前世苦熬两百余年才升乙等，今世一朝踏入甲等。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_spring_crypt_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_demon,
              right: CAST.bai,
              text: '“行。看看天鹤那老东西，接不接得住北冥冰魄最后一场雪。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_spring_crypt_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: CAST.fy_calm,
              right: CAST.bai_fury,
              fx: 'flash',
              text: '天鹤斩落一代，赤红血幕咔嚓瓦解。白凝冰一步踏出碎罩，十丈幽蓝冰光吞没天地。',
            },
          ],
          verdict: '双猪抛祖，三言结盟，血颅冲碎石窍跃升甲等九成。青茅终局已至最后一息。',
        },
        {
          title: '临门收手，弃置血颅蛊',
          desc: '',
          seal: '弃颅',
          whatIfEnd: 'whatif_abandon_bloodskull',
          effect: { whatIfEnd: 'whatif_abandon_bloodskull' },
          afterBeats: [
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_spring_crypt_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: CAST.fy_calm,
              right: null,
              text: '水晶血颅自指间垂落，三转石窍在沉默中彻底硬化成死石，再也生不出一滴真元。',
            },
          ],
          verdict: '舍弃唯一破石窍之机，终沦死局。',
        },
      ],
    },

    /* ==================== ACT 14: ICE SEAL, YIN-YANG ROTATION & YELLOW DRAGON RIVER (#199-#201) ==================== */
    act14_ice_seal_river: {
      id: 'act14_ice_seal_river',
      kicker: '终章 · 冰封青茅',
      title: '服阴扣阳 · 顺江赴南疆',
      bg: `${BG}/bg_blood_frost_peak_v01.png`,
      beats: [
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_frost_showdown_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 冰封青茅',
          left: null,
          right: null,
          fx: 'flash',
          text: '天鹤刚斩落一代，迎面撞上白凝冰自爆掀起的十丈霜风。老魔骇然催动五转存息玉葬化寒玉棺自封，千丈冰川转眼吞没三座百年山寨，青茅化作万里冰原。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_frost_peak_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 冰原一念',
          left: CAST.fy_calm,
          right: null,
          text: '风雪渐歇，你顶着空窍初塑、战力大损的虚弱之躯走近那具寒冰躯壳。掌心阴阳转身蛊幽光流转：服阴可救活此人借其三转护道，阳蛊须死扣空窍；若拒救独行，黄龙江恶水便只能孤身硬闯。',
        },
      ],
      finalPrompt: '寒玉棺里的天鹤随时可能破冰而出。掌中阴阳转身蛊微光流转。',
      choices: [
        {
          title: '服阴救人，扣死阳蛊赴白骨',
          desc: '',
          seal: '扣阳',
          effect: {
            flags: ['vol1_completed', 'bai_turned_female', 'headed_yellow_dragon_river', 'fangzheng_to_central', 'bnb_oath_strict'],
          },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_yin_yang_rotation_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 阴蛊回生',
              left: null,
              right: null,
              fx: 'flash',
              text: '指尖一弹，阴蛊化幽光没入心脉。厚冰裂开，及腰银发散落雪光。雪肤绝艳、身姿玲珑，唯独那双蓝眼里的寒锋与昔日分毫未改。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“我对你用了阴阳转身蛊中的阴蛊。起死回生，代价是资质降一成。你跌至甲等九成，十绝死劫暂解。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“九成就九成，脱了十绝死劫又有何妨。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“十绝体万难根改，待你修为再进迟早涨回十成。到时离不开剩下那只阳蛊。可惜，它已炼入我空窍，我心念一动便能自毁。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              fx: 'shake',
              text: '“我、我怎么成了女子？我曹！！”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“阴蛊以阳转阴，阳蛊以阴转阳。阴阳转身，你以为是什么。白兄稍安勿躁，能活下来便是万幸。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“万幸个屁！换作你变成娘们试试。……白骨山？你最好别半路死了，否则阳蛊随你陪葬。”',
            },
            {
              lens: 'tableau',
              bg: `${EV}/event_bamboo_raft_yellow_dragon_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 黄龙江竹筏',
              left: null,
              right: null,
              text: '二人破冰伐青矛竹扎筏，顺黄龙江疾驰南下。“几环咆哮卷沙腾，一路狂涛气势宏。裂岸穿峡惊大地，带云吐雾啸苍穹。”五日水路，白骨山与商家城已在远方雾影中。',
            },
            {
              lens: 'black',
              bg: null,
              speaker: 'narrator',
              speakerName: '旁白 · 冰下至亲',
              left: null,
              right: null,
              timeCard: { span: '数日后 · 冰原', place: '冰封青茅 · 断崖', note: '寒玉棺裂，鹤影直指中洲云海', mode: 'days' },
              text: '数日后玄冰炸裂。破棺的天鹤上人搜山不见你，却在悬崖深冰里掘出裹着月霓裳、尚留一口微息的古月方正。有此孪生至亲血脉，老魔便能炼成五转至亲血虫追杀天涯。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_crane_clouds_central_v01.png`,
              speaker: 'left',
              speakerName: '天鹤上人',
              left: CAST.sky_crane,
              right: CAST.fz_hard,
              text: '“小子，老夫乃天鹤上人。此番带你回，中洲仙鹤门。”',
            },
          ],
          verdict: '冰封青茅，服阴扣阳。一黑一白顺黄龙江远去，胞弟赴中洲仙鹤门，南疆大局自此启幕。',
        },
        {
          title: '服阴救人，扣阳邀赴五域',
          desc: '',
          seal: '同行',
          effect: {
            flags: ['vol1_completed', 'bai_turned_female', 'headed_yellow_dragon_river', 'fangzheng_to_central', 'bnb_oath_ambition'],
          },
          afterBeats: [
            {
              lens: 'tableau',
              bg: `${EV}/event_yin_yang_rotation_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 阴蛊回生',
              left: null,
              right: null,
              fx: 'flash',
              text: '指尖一弹，阴蛊化幽光没入心脉。厚冰裂开，及腰银发散落雪光。雪肤绝艳、身姿玲珑，唯独那双蓝眼里的寒锋与昔日分毫未改。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“我对你用了阴阳转身蛊中的阴蛊。起死回生，代价是资质降一成。你跌至甲等九成，十绝死劫暂解。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“九成就九成，脱了十绝死劫又有何妨。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“十绝体万难根改，待你修为再进迟早涨回十成。到时离不开剩下那只阳蛊。可惜，它已炼入我空窍，我心念一动便能自毁。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              fx: 'shake',
              text: '“我、我怎么成了女子？我曹！！”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'left',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“阴蛊以阳转阴，阳蛊以阴转阳。阴阳转身，你以为是什么。白骨山与商家城在南疆等着，先活下来再谈其他。”',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'right',
              speakerName: '白凝冰',
              left: CAST.fy_calm,
              right: CAST.bai_female,
              text: '“万幸个屁！换作你变成娘们试试。……商家城么，既已活下来，若不看看山外五域确实无趣。走吧，天鹤随时破棺。”',
            },
            {
              lens: 'tableau',
              bg: `${EV}/event_bamboo_raft_yellow_dragon_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白 · 黄龙江竹筏',
              left: null,
              right: null,
              text: '二人破冰伐青矛竹扎筏，顺黄龙江疾驰南下。“几环咆哮卷沙腾，一路狂涛气势宏。裂岸穿峡惊大地，带云吐雾啸苍穹。”五日水路，白骨山与商家城已在远方雾影中。',
            },
            {
              lens: 'black',
              bg: null,
              speaker: 'narrator',
              speakerName: '旁白 · 冰下至亲',
              left: null,
              right: null,
              timeCard: { span: '数日后 · 冰原', place: '冰封青茅 · 断崖', note: '寒玉棺裂，鹤影直指中洲云海', mode: 'days' },
              text: '数日后玄冰炸裂。破棺的天鹤上人搜山不见你，却在悬崖深冰里掘出裹着月霓裳、尚留一口微息的古月方正。有此孪生至亲血脉，老魔便能炼成五转至亲血虫追杀天涯。',
            },
            {
              lens: 'stage',
              bg: `${BG}/bg_crane_clouds_central_v01.png`,
              speaker: 'left',
              speakerName: '天鹤上人',
              left: CAST.sky_crane,
              right: CAST.fz_hard,
              text: '“小子，老夫乃天鹤上人。此番带你回，中洲仙鹤门。”',
            },
          ],
          verdict: '冰封青茅，服阴扣阳。一黑一白顺黄龙江共赴五域，胞弟飞往中洲仙鹤门。',
        },
        {
          title: '收蛊弃救，独筏下黄龙江',
          desc: '',
          seal: '独筏',
          whatIfEnd: 'whatif_refuse_yinyang',
          effect: { whatIfEnd: 'whatif_refuse_yinyang' },
          afterBeats: [
            {
              lens: 'stage',
              bg: `${BG}/bg_blood_frost_peak_v01.png`,
              speaker: 'narrator',
              speakerName: '旁白',
              left: CAST.fy_calm,
              right: null,
              text: '你将阴阳转身蛊冷漠收进怀里，转身步下冰川。空窍初塑、战力大损的孤影推开青矛竹筏，独自驶向滚滚黄龙江。',
            },
          ],
          verdict: '失了三转护道强援，孤筏终葬身黄龙恶水。',
        },
      ],
    },

    /* ==================== INTERLUDE: REN ZU RULES & REGULATIONS (MID-VOLUME WOODCUT) ==================== */
    interlude_rules: {
      id: 'interlude_rules',
      kicker: '卷中寓言 · 人祖传',
      title: '规蛊与矩蛊',
      bg: `${EV}/event_renzu_rules_v01.png`,
      beats: [
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_rules_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 木刻古卷',
          left: null,
          right: null,
          text: '冷雨夜半，竹灯如豆。案头翻开泛黄的《人祖传》残页：太古之时，人祖借规蛊与矩蛊合围捉住寿蛊。自此世间有了规矩，墙内之人得以在兽群间喘息繁衍。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_wisdom_strength_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 墙内与墙外',
          left: null,
          right: null,
          text: '规矩护着墙内弱者不被撕碎，也把一代代族人驯成温顺上供的羊群。强者定规矩，聪明人用规矩，蠢人拿命替规矩陪葬。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_rules_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: null,
          right: null,
          text: '族律、家老体面、正道名声，全是这副方圆框子。跳出这口井之前，我会把规矩用得比古月博更纯熟。',
        },
      ],
      finalPrompt: '灯芯噼啪轻爆，明日清晨借规矩做哪一桩事？',
      choices: [
        {
          title: '呈报巡山札记，领合规津贴',
          desc: '',
          seal: '借规',
          effect: { stones: 55, merit: 18, infamy: -4, flag: 'interlude_used_rules' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '次日一纸滴水不漏的公文递进内务堂，执事家老挑不出半字错处，只得按规拨石。',
            },
          ],
          verdict: '规矩本是利器，善用者无往不利。',
        },
        {
          title: '合卷不理俗务，闭门磨窍壁',
          desc: '',
          seal: '潜修',
          effect: { wall: 12, flag: 'interlude_meditated' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '一切规矩终归靠修为托底。雨声中沉心运元，空窍光膜愈发凝实。',
            },
          ],
          verdict: '不恋虚名，寸功皆归己身。',
        },
      ],
    },
  };

  /* ==================== LEGACY SCENE ID ALIASES (FOR OLD SAVE COMPATIBILITY) ==================== */
  SCENES.act1_prologue = SCENES.act1_future_bright;
  SCENES.act1_awakening_wine = SCENES.act1_future_bright;
  SCENES.act2_academy_clash = SCENES.act3_academy_gaowan;
  SCENES.act2_academy_gaowan = SCENES.act3_academy_gaowan;
  SCENES.act3_tavern_clue = SCENES.act2_cicada_liquor;
  SCENES.act3_caravan_jinsheng = SCENES.act4_caravan_jinsheng;
  SCENES.act4_flower_vault = SCENES.act5_vault2_wangda;
  SCENES.act4_bamboo_gentleman = SCENES.act5_bamboo_gentleman;
  SCENES.act5_caravan_scheme = SCENES.act4_caravan_jinsheng;
  SCENES.side_family_inheritance = SCENES.act7_divide_manshi;
  SCENES.act6_tie_investigate = SCENES.act11_tie_investigate;
  SCENES.act7_wolf_tide = SCENES.act10_wolf_tide_lotus;
  SCENES.hidden_blood_skull = SCENES.act12_blood_lake_tourney;
  SCENES.act8_blood_frost = SCENES.act13_blood_curtain_rebirth;
  SCENES.act13_blood_skull_ascend = SCENES.hidden_blood_skull_ascend;
  SCENES.epilogue_qingmao_fall = SCENES.act14_ice_seal_river;

  /* ==================== DYNAMIC CAUSAL SCENE RESOLVER ==================== */
  function cloneScene(raw) {
    return {
      ...raw,
      beats: (raw.beats || []).map((b) => ({
        ...b,
        microChoices: b.microChoices ? b.microChoices.map((mc) => ({
          ...mc,
          effect: mc.effect ? { ...mc.effect } : undefined,
          replyBeats: mc.replyBeats ? mc.replyBeats.map((rb) => ({ ...rb })) : undefined,
        })) : undefined,
      })),
      choices: (raw.choices || []).map((c) => ({
        ...c,
        effect: c.effect ? { ...c.effect } : undefined,
        afterBeats: c.afterBeats ? c.afterBeats.map((ab) => ({ ...ab })) : undefined,
      })),
    };
  }

  function resolveScene(sceneId, G) {
    const raw = SCENES[sceneId];
    if (!raw) return null;
    const sc = cloneScene(raw);
    if (!G) return sc;

    const flags = G.flags || {};
    const killed = G.killed || {};
    const wanted = G.wanted || {};
    const clues = G.bloodClues || {};
    const clueCnt = ['flower', 'record', 'key'].filter((k) => clues[k]).length;
    const praise = G.publicPraise || 0;
    const cid = sc.id;

    // Ch. 2: Callback for Ch. 1 Shen Cui handling (choked_shencui / saw_through_shencui)
    if (cid === 'act2_cicada_liquor') {
      const fzBeat = sc.beats.find((b) => b.hook === 'fz_breakfast_confront');
      if (fzBeat) {
        if (flags.choked_shencui) {
          fzBeat.text = '“哥哥，你怎么搬来住客栈？沈翠脖子上全是青紫指印，回来哭了一整夜！”';
        } else if (flags.saw_through_shencui) {
          fzBeat.text = '“哥哥，你怎么搬来住客栈？沈翠回来浑身发抖，哭着说你当场掀了舅母的台！”';
        }
      }
    }

    if (cid === 'act4_caravan_jinsheng') {
      const buy = sc.beats.find((b) => b.settlement?.id === 'caravan_buy_fossils');
      const sale = sc.beats.find((b) => b.settlement?.id === 'caravan_sell_toad');
      const owesStall = G.storyCredit?.caravan_stones > 0;
      if (owesStall || (!G.claimedSceneRewards?.caravan_buy_fossils && G.stones < 60)) {
        buy.text = '你一连点了六块紫金石。女蛊师把算盘一拨：“共六十块元石。公子手头若不凑巧，石头就在柜上解，余款从售蛊所得抵扣。”你把钱袋往柜上一放，请她记下欠数。老赌徒挤在身后，等着看你的笑话。';
        sale.text = '贾金生数出五百块元石。女蛊师从中拨回赌石的欠款，在账簿上勾了一笔。你收好余下的元石，顺手拎起第六块紫金石。身后响起一声“公子，这块不解了吗？”你头也没回。';
      }
    }

    // Ch. 5: Callback for Ch. 4 lure method (lured_jia_smooth / lured_jia_cold) & verdict (jia_spared / jia_framed_bai)
    if (cid === 'act5_bamboo_gentleman') {
      const accuseBeat = sc.beats.find((b) => b.hook === 'jiafu_accuse');
      const askBeat = sc.beats.find((b) => b.hook === 'guyuebo_ask');
      const twistBeat = sc.beats.find((b) => b.hook === 'jia_twist_quote');
      const strifeBeat = sc.beats.find((b) => b.hook === 'jia_inner_strife');
      const aideBeat = sc.choices[0]?.afterBeats?.find((ab) => ab.hook === 'jiafu_aide_ask');
      const hallBeat = sc.choices[0]?.afterBeats?.find((ab) => ab.hook === 'jiafu_hallway');
      const lureNote = flags.lured_jia_smooth
        ? '暗巷里他本是听了什么前人秘闻才独随而去。'
        : (flags.lured_jia_cold ? '暗巷里他被你几句冷言激得合扇动怒，当夜便出了事。' : '');
      if (flags.jia_spared) {
        if (accuseBeat) {
          accuseBeat.text = `“古月兄，舍弟贾金生昨夜在后山山缝遭人打伤劫掠、狼狈逃回，口口声声指认黑手正是古月方源。${lureNote}今日若不给交代，贾氏断难善罢甘休。”`;
        }
        if (askBeat) {
          askBeat.text = '“方源，不必紧张。贾二公子指认你在山缝里动手勒索，你可曾见过他？”';
        }
        if (twistBeat) {
          twistBeat.text = '“也许是贾金生公子自己暗中图谋不轨吃了亏、怕在贾家丢脸，才随便拉我这丙等少年顶缸呢！”';
        }
        if (strifeBeat) {
          strifeBeat.text = '虽有家老低喝让你住嘴，思维涟漪却已荡遍全堂！忽有家老轻声道出“贾家内斗”——贾金生向来贪功惹事，若真在山野撞了贾贵埋伏却不敢声张，反借机攀咬古月少年，一切倒也说得通！';
        }
        if (aideBeat) {
          aideBeat.text = '明月如盘，山道上宝气黄铜蟾纵跃疾驰。随行心腹终于忍不住打破死寂，低声进言：“主子，二公子口口声声指认古月方源，如今竹君子寸色未改，回族该如何向老爷交代？”寒月下，贾富摇了摇头，忽然发出一声意味深长的冷笑。';
        }
        if (hallBeat) {
          hallBeat.text = '“金生自己贪功丢人，真凶是谁眼下重要么？我坐都不坐、连四转竹君子都用了。向父亲和商队，我已经表明了‘态度’。”';
        }
      } else if (flags.jia_framed_bai) {
        if (accuseBeat) {
          accuseBeat.text = `“古月兄，舍弟昨夜失踪。山间虽查到一缕疑是白家寨的寒霜残迹，可商队里最后与他因酒虫起冲突的正是古月方源。${lureNote}老夫先查古月这头，再赴白家问罪。”`;
        }
      } else if (lureNote && accuseBeat) {
        accuseBeat.text = `“古月兄，舍弟贾金生昨夜失踪。商队里最后与他因酒虫起冲突的正是古月方源，${lureNote}今日若不给交代，贾氏断难善罢甘休。”`;
      }
    }

    // Ch. 7: Callback for Ch. 3 Fang Zheng choice (extorted_fangzheng / fz_warm)
    if (cid === 'act6_hot_cold_blood' && sc.beats[4]) {
      if (flags.extorted_fangzheng) {
        sc.beats[4].text = '“学堂里连亲弟弟的元石你都抢！今日我已是二转初阶。哥，我要击败你！”';
      } else if (flags.fz_warm) {
        sc.beats[4].text = '“学堂门前你跳过我荷包，还叮嘱我莫被旁人摆布。今天我只想堂堂正正赢你一回，替爹娘争气！”';
      }
    }

    // Ch. 8: Callback for Ch. 7 exam style (exam_cold_pressure / exam_crushed_will) & Ch. 1 choked_shencui
    if (cid === 'act7_divide_manshi') {
      if (sc.beats[0]) {
        if (flags.exam_cold_pressure) {
          sc.beats[0].text = '演武台那双硬砸碎玉的血拳早令同窗噤声。毕业后冻土暗将你塞进角三小组刁难，你贴条闭关三天三夜，破入二转初阶赤铁真元。';
        } else if (flags.exam_crushed_will) {
          sc.beats[0].text = '演武台那句冷水浇头早令同窗侧目。毕业后冻土暗将你塞进角三小组刁难，你贴条闭关三天三夜，破入二转初阶赤铁真元。';
        }
      }
      if (flags.choked_shencui && sc.beats[2]) {
        sc.beats[2].text = '你提着染血凭证与内务堂印信踏进旧院。想到当年沈翠颈间青紫指印，舅母缩在屏风后连气都不敢喘，你将族律文书重重拍上木案。';
      }
    }

    // Ch. 11: Callbacks for bai_provoked_war, squeezed_dongtu/baited_dongtu_buyout, wanted.clan, praise, chased_bai_wild/left_bai_to_qingshu/sparred_bai_early
    if (cid === 'act10_wolf_tide_lotus') {
      if (sc.beats[0]) {
        const extra = [];
        if (flags.bai_provoked_war) extra.push('白、熊两寨因昔日荒林密信火并积怨极深，三寨联防处处掣肘。');
        if (flags.squeezed_dongtu) extra.push('当年被连租息一并榨干的舅父冻土缩在偏院发抖。');
        else if (flags.baited_dongtu_buyout) extra.push('当年高价接盘你酒肆竹楼的舅父冻土眼见砖瓦贬作废柴，瘫坐廊下。');
        if (extra.length) sc.beats[0].text += extra.join('');
      }
      if (wanted.clan) {
        if (sc.beats[4]) {
          sc.beats[4].text = '“古月方源，若你肯出战斩杀万兽王雷冠头狼，老夫以族长之名当众销去你的古月通缉，册封家老，准入族库支取三转秘材。”';
        }
        if (sc.choices[1]) {
          sc.choices[1].title = '直捣血窟，斩狼王立功销案';
          if (sc.choices[1].afterBeats && sc.choices[1].afterBeats[1]) {
            sc.choices[1].afterBeats[1].text = '斩了雷冠头狼，既能震慑全寨、当众销去执法通缉，再回花酒三层收走天元宝莲。';
          }
        }
      }
      if (praise >= 2 && sc.beats[6]) {
        sc.beats[6].text = '重返血火前线，西街出身的几名凡人壮丁认出你曾当街斩除恶少，高呼着替你清开焦木通道。远处雷冠头狼长嚎，方正在墙头砍狼，孤崖上独臂白凝冰冷眼望来。';
      }
      if (sc.beats[7]) {
        const earlyNote = flags.sparred_bai_early ? '自早年荒林那一剑起本少便觉得你合胃口。' : '';
        if (flags.chased_bai_wild) {
          sc.beats[7].text = `“${earlyNote}上回借影殇追得我自断右臂，不过数月你也三转了。今日正好把账算清。”`;
        } else if (flags.left_bai_to_qingshu) {
          sc.beats[7].text = `“${earlyNote}上回你滑得像泥鳅，把烂摊子丢给古月青书先溜。如今既已三转，我看你往哪躲。”`;
        } else if (flags.sparred_bai_early) {
          sc.beats[7].text = '“自早年荒林那场提前交手后，断我一臂不过数月你也冲上了三转。正好，试试你长进了多少。”';
        }
      }
    }

    // Ch. 12: Callbacks for wangda_killed_by_fy, wangda_baited_fz/wangda_tracked_self, killed/wanted, jia_spared/jia_framed_bai, deadpan_who_is_jia/presented_sixth_stone, wolf_helped_fz/wolf_ignored_fz/fz_warm
    if (cid === 'act11_tie_investigate') {
      if (flags.wangda_killed_by_fy) {
        if (sc.beats[2]) {
          sc.beats[2].text = '翌日议事堂气氛凝结。铁若男违父嘱催动直觉蛊，命人抬出一口后山无名毒修棺木，冷然举起一双草鞋。';
        }
        if (sc.beats[3]) {
          sc.beats[3].text = flags.wangda_tracked_self
            ? '“左脚齐根缺三趾，草鞋量身短截，他是猎户王老汉长子王大。你早摸清他树屋与无防蛊破绽，抢先截杀灭口，却没把这双草鞋烧干净。”'
            : '“左脚齐根缺三趾，草鞋量身短截，他是猎户王老汉长子王大。你灭其满门又在后山荒林抢先截杀灭口，却没把这双草鞋烧干净。”';
        }
      } else if (flags.wangda_baited_fz && sc.beats[3]) {
        sc.beats[3].text = '“左脚齐根缺三趾，草鞋量身短截，他是猎户王老汉长子王大。你早摸到荒林树屋、故意换道诱他错认古月方正，险些害亲弟弟替你送命。”';
      }
      if (sc.beats[4]) {
        const hasClanCrime = !!(killed.market_bully || killed.clan_genius);
        let prefix = '“';
        if (hasClanCrime) {
          const crimes = [
            killed.clan_genius ? '于演武坪斩杀同族古月漠北' : '',
            killed.market_bully ? '于西街私刑格杀药堂执事之子古月霸' : '',
          ].filter(Boolean).join('，又');
          const statusLine = wanted.clan
            ? `你${crimes}，通缉未销仍敢现身议事堂。`
            : `你${crimes}，纵使销了通缉，刑堂卷宗上的血债休想抹净。`;
          prefix = `“${statusLine}`;
        }
        const hallNote = flags.deadpan_who_is_jia
          ? '当年公堂你连贾金生的名字都装作不知，演得滴水不漏。'
          : (flags.presented_sixth_stone ? '当年你拿第六块紫金石替酒虫洗白，偏偏算漏了独购青竹酒的日期。' : '');
        let jiaClause = `再查贾金生失踪案。${hallNote}你当初区区丙等四成四根本不够连解五块紫金石，偏偏提前买青竹酒合了酒虫食性。贾金生就死在你秘洞里。”`;
        if (flags.jia_spared) {
          jiaClause = `再查贾金生山缝遇袭案。${hallNote}你当初丙等四成四根本不够连解五块紫金石，偏偏提前独购青竹酒。贾金生捡回一命不敢声张，山缝里胁迫勒索的黑手分明就是你。”`;
        } else if (flags.jia_framed_bai) {
          jiaClause = `再查贾金生失踪案。${hallNote}山缝外虽故意泼了白家寨寒霜残迹嫁祸旁人，可直觉蛊瞒不过，贾金生就死在你秘洞里。”`;
        }
        if (hasClanCrime || flags.jia_spared || flags.jia_framed_bai || hallNote) {
          sc.beats[4].text = `${prefix}${jiaClause}`;
        }
      }
      if (sc.beats[5]) {
        if (flags.wangda_killed_by_fy) {
          if (flags.wolf_helped_fz) {
            sc.beats[5].text = '“狼潮城头你还顺手救过我……可你背地里竟灭了王老汉满门，连王大也悄悄斩杀在后山林里？！哥，你到底藏了多少血债！”';
          } else if (flags.wolf_ignored_fz) {
            sc.beats[5].text = '“狼潮墙头你看我险死都不肯伸手，背地里竟还灭了王家满门、在后山暗杀王大灭口？！哥，你还是人吗！”';
          } else {
            sc.beats[5].text = '“为了养蛊，你竟灭了王老汉满门、还在后山暗杀王大灭口？！哥哥，你还是从前那个哥哥吗！”';
          }
        } else if (flags.wolf_helped_fz) {
          sc.beats[5].text = '“狼潮城头你还顺手救过我……我以为你心里终究还有我这个弟弟！王大追杀我竟是因为你灭人满门？哥，你怎么能这样对我！”';
        } else if (flags.wolf_ignored_fz) {
          sc.beats[5].text = '“难怪狼潮墙头你头也不回掠过我！王大当年刺杀我竟是因为你灭人满门？哥，你眼里究竟还有没有半点血亲！”';
        } else if (flags.fz_warm) {
          sc.beats[5].text = '“学堂门前你还放过我荷包、叫我别被旁人摆布……可王大当年刺杀我竟是因为你灭人满门？哥，到底哪一面才是真的你！”';
        }
      }
    }

    // Ch. 13: bloodClues 0/1/2/3 + bai_provoked_war + bai_saw_flaw / sparred_bai_early
    if (cid === 'act12_blood_lake_tourney') {
      if (sc.beats[0]) {
        if (clueCnt === 1) {
          sc.beats[0].text = '你潜至古月地下灵泉，以元石配怀中天元宝莲灵韵引动泉脉。泉壁坍塌、滚烫血水卷来之际，凭早年摸到的一缕青茅暗秘微兆勉强稳住身形，落入地底血湖墓地。';
          if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 60 };
        } else if (clueCnt === 2) {
          sc.beats[0].text = '你潜至古月地下灵泉，以元石配天元宝莲灵韵引动泉脉。泉壁坍塌之际，先前攒下的两道青茅暗秘线索相互印证，你早有所备，借势稳稳坠入地底血湖墓地。';
          if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 120 };
        } else if (clueCnt >= 3) {
          sc.beats[0].text = '你潜至古月地下灵泉，以元石配天元宝莲灵韵引动泉脉。泉壁一塌，花酒秘壁、古月隐录与地底血钥三道暗秘合龙，你早已算清血湖暗流，护体坠入千年血湖。';
          if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 200 };
        }
      }
      if (flags.bai_provoked_war && sc.beats[4]) {
        sc.beats[4].text = '破土日光刺眼，山野正值三族大比激战。因你昔日暗放假信挑起白、熊两寨积怨火并，三族精锐彼此杀红了眼；独臂白凝冰更在乱军中纵横披靡，以一人力压百人。';
      }
      if (sc.beats[6]) {
        if (flags.bai_saw_flaw && flags.sparred_bai_early) {
          sc.beats[6].text = '“有意思。自早年荒林那一战起本少便知道你会走来这里。只是你盯住我左肩看什么，莫非还摸过白家北麓的底？”';
        } else if (flags.bai_saw_flaw) {
          sc.beats[6].text = '“有意思。方源，你盯住我左肩起手势看什么，莫非先前夜探过白家北麓？”';
        } else if (flags.sparred_bai_early) {
          sc.beats[6].text = '“有意思。自昔日荒林提前过招起，本少便等着真刀真枪杀上一场。方源，你没令本少失望。”';
        }
      }
    }

    // Ch. 14A: bloodClues 0/1/2/3 progression
    if (cid === 'act13_blood_curtain_rebirth') {
      if (G.defeated && G.defeated.first_gen_guyue && !flags.ascended_class_a) {
        return resolveScene('hidden_blood_skull_ascend', G);
      }
      if (clueCnt === 1) {
        if (sc.beats[5]) {
          sc.beats[5].text = '凭早年拾得的一缕青茅隐秘，你隐约摸准了血僵老祖空窍枯竭的软肋。你压住寒意，高高托起三转天元宝莲走向老祖。';
        }
        if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 70 };
      } else if (clueCnt === 2) {
        if (sc.beats[5]) {
          sc.beats[5].text = '两道青茅暗秘在脑中印证无误，你早已看透一代老祖血窍枯涸、渴求外源真元的死穴。你压住寒意，高高托起天元宝莲大步走向老祖。';
        }
        if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 140 };
      } else if (clueCnt >= 3) {
        if (sc.beats[5]) {
          sc.beats[5].text = '花酒秘壁、古月隐录与地底血钥三道暗秘尽数贯通，一代老祖千年前的血海根底与死窍破绽纤毫毕现。你胸有成竹，托起天元宝莲稳步走向老祖。';
        }
        if (sc.choices[0]) sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 220, wall: 8 };
      }
    }

    // Finale: Callback for Ch. 14B gamble_bai_bold / gamble_bai_grand
    if (cid === 'act14_ice_seal_river') {
      const baiReply = flags.gamble_bai_bold
        ? '“九成就九成。算你没食言，不然那场雪里本少早顺手把你冻成冰渣了。”'
        : (flags.gamble_bai_grand ? '“九成就九成，脱了十绝死劫正好。你说山外五域才够精彩，这笔账本少记着。”' : null);
      if (baiReply) {
        if (sc.choices[0] && sc.choices[0].afterBeats && sc.choices[0].afterBeats[2]) {
          sc.choices[0].afterBeats[2].text = baiReply;
        }
        if (sc.choices[1] && sc.choices[1].afterBeats && sc.choices[1].afterBeats[2]) {
          sc.choices[1].afterBeats[2].text = baiReply;
        }
      }
    }

    if (cid === 'interlude_rules' && wanted.clan) {
      if (sc.beats[0]) {
        sc.beats[0].text = '流亡暗室无灯，窗隙漏进一缕冷月。你靠墙翻开袖中皱巴巴的《人祖传》残页：人祖寻来规蛊与矩蛊，画出了世间第一道方圆界限。';
      }
      if (sc.choices[0]) {
        sc.choices[0].title = '暗坊伪造印信，套取族库石';
        sc.choices[0].verdict = '通缉未撤，一张无可挑剔的假印文书照样从账房套出元石。';
      }
    }

    return sc;
  }

  /* ==================== ENDING EPILOGUE RESOLVER (DUAL-SIGNATURE SAFE, QA-012 FIXED) ==================== */
  function resolveEndingEpilogue(arg1, arg2) {
    const isFirstString = typeof arg1 === 'string';
    const kind = isFirstString ? arg1 : (typeof arg2 === 'string' ? arg2 : 'demonic');
    const G = isFirstString ? arg2 : arg1;

    // STRICTLY intercept defeat / shatter endings so victory text NEVER leaks on combat loss (fixes QA-012)
    if (kind === 'shatter' || kind === 'defeat') {
      return '空窍碎裂，血染青石。寒雾漫过双目之际，遥远光阴深处再度响起一声孤寂清越的蝉鸣。魔途未尽，若能重来，这一局断不会再失手。';
    }

    if (WHAT_IF_ENDINGS[kind]) {
      return `${WHAT_IF_ENDINGS[kind].text}\n\n${WHAT_IF_ENDINGS[kind].note}`;
    }

    const base = {
      eternal: '十丈玄冰永封青茅三寨。你以血颅冲破甲等九成，以阴蛊救活化作女身的白凝冰，将唯一阳蛊扣入空窍。一黑一白伐青矛竹顺黄龙江疾驰南下，直指白骨山与商家城；天际鹤背之上，古月方正随天鹤上人飞向中洲仙鹤门。五域大局，自此启幕。',
      demonic: '冰崩葬尽百年三寨，血幕与霜潮洗净旧秩序。你空窍初塑战力未复，资质已蜕为甲等九成，袖中扣着阳蛊与天元宝莲，携三转女身白凝冰顺黄龙江直赴白骨山与商家城，身后只留青茅山一则令正魔胆寒的魔头旧闻。',
      righteous: '青茅三寨终归冰封，一应实利、天元宝莲与甲等九成天资皆已入囊。台前曾借正道规矩纵横青茅，幕后以阳蛊钳制女身白凝冰撑青矛竹筏顺黄龙江远遁，白骨山与商家城的新局正待落子。',
    };

    if (!G || typeof G !== 'object') return base[kind] || base.eternal;

    const flags = G.flags || {};
    const wanted = G.wanted || {};
    const praise = G.publicPraise || 0;
    const notes = [];

    if (flags.ascended_class_a) {
      notes.push('血幕内四转血颅冲碎石窍、丙等少年一夜逆晋甲等九成的秘闻，迟早随青茅冰封之灾震动整个南疆。');
    }
    if (flags.bnb_oath_strict) {
      notes.push('银发女身白凝冰裹紧黑斗篷立在竹筏前头。因阳蛊命门攥在你手里，她恨极却不得不护送空窍初塑的你踏进白骨山与商家城。');
    } else if (flags.bnb_oath_ambition) {
      notes.push('滔滔黄龙江上，一黑一白各怀鬼胎。她惦记你空窍里的阳蛊，你算计她一身三转战力，前方五日水路便是白骨山双骨传承。');
    }
    if (flags.fangzheng_to_central) {
      notes.push(
        flags.wolf_ignored_fz
          ? '云海之上，古月方正回望冰封故土，记起狼潮城头兄长冷漠掠过的背影，满腔怨愤随天鹤上人飞赴中洲仙鹤门，埋下跨越五域的长线宿怨。'
          : '云海苍穹之上，古月方正带着满腔不甘与血海疑惑随五转天鹤上人飞赴中洲仙鹤门，孪生至亲血脉埋下跨越五域的长线宿怨。'
      );
    }
    if (wanted.tie || flags.tie_gravely_wounded || flags.clashed_tie_pass) {
      notes.push('青茅山脚雪路间，古道石关那一战的创痕犹在，铁家缉凶令已传出群山。怀抱父亲染血青铜面具的十七岁铁若男立誓必斩你于剑下，此后南疆大地，血仇死网已率先合拢。');
    } else if (flags.fought_first_gen) {
      notes.push('青茅山脚雪路间，怀抱父亲染血青铜面具的十七岁铁若男踏上回返铁家的归途。虽当年阴差阳错未曾结下石关死仇，她对青茅血夜的执念未散，南疆重逢之网已在暗处慢慢织就。');
    }
    if (praise >= 2) {
      notes.push('流散山外的西街百姓与药农仍记得你在乱世前斩除恶少、指路放生的旧事。这份微末市井暗缘，或许会在南疆某条暗巷里替你多留一扇门。');
    }

    return [base[kind] || base.eternal, ...notes].join('\n\n');
  }

  return {
    CAST,
    MAIN_STEPS,
    SCENES,
    WHAT_IF_ENDINGS,
    resolveScene,
    resolveEndingEpilogue,
  };
})();
