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
    flower_monk: { name: '花酒行者', title: '五转残影', rank: 5, img: `${CUT}/portrait_flower_wine_monk_v01.png` },
    jia: { name: '贾金生', title: '二转商修', rank: 2, img: `${CUT}/portrait_jia_jinsheng_v01.png` },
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
      hint: '晨钟震落青茅山雾，地底灵泉启封。赴古月山寨宗祠参加开窍大典，经历丙等跌落与胞弟甲等反转、舅父古月冻土翻脸、沈翠色诱设局与初领月光蛊受阻。',
      ctaText: '赴古月宗祠 · 希望开窍 →',
      unlockNodes: ['guyue'],
    },
    {
      step: 1, actLabel: '第二章 · 2/15', title: '六转本命春秋蝉！',
      nodeId: 'stele', sceneId: 'act2_cicada_liquor',
      hint: '常规炼月光蛊既慢又耗石。移步花酒传承秘碑后山瀑布石缝，以青竹酒诱出野生酒虫、窥破四代族长黑幕、客栈掌掴方正取五块半元石并亲历《初炼酒虫 · 蝉醒镇魂》，抢夺学堂头名！',
      ctaText: '赴后山石缝 · 青竹引酒虫 →',
      unlockNodes: ['guyue', 'stele'],
    },
    {
      step: 2, actLabel: '第三章 · 3/15', title: '在光明中行走的魔头',
      nodeId: 'guyue', sceneId: 'act3_academy_gaowan',
      hint: '养蛊就像养情妇，丙等空窍元石耗费骤增。回古月山寨学堂借族规公然堵门、锁骨点穴漠北并照抢方正元石，夜巷痛杀护主恶奴高碗，逼退三转家老古月漠尘。',
      ctaText: '赴族学门前 · 堵门立威 →',
      unlockNodes: ['guyue', 'stele'],
    },
    {
      step: 3, actLabel: '第四章 · 4/15', title: '杀人不要想太多',
      nodeId: 'caravan', sceneId: 'act4_caravan_jinsheng',
      hint: '四转大商贾富率蛤蟆商队入山。赴贾家商队大营紫金赌石剖出二转癞土蛤蟆卖五百石、顺买第六石洗白，再将急欲翻盘的贾金生引入花酒山缝绝杀焚尸灭迹。',
      ctaText: '赴贾家商队 · 紫金赌石 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 4, actLabel: '第五章 · 5/15', title: '竹君子 · 洗尽嫌疑',
      nodeId: 'guyue', sceneId: 'act5_bamboo_gentleman',
      hint: '你率先破入一转中阶受任班头，四转贾富却携四转至诚测谎蛊竹君子登门问罪。回古月山寨宗祠公堂，在三轮尖锐盘问中控住六转春秋蝉息稳住碧绿带，滴水不漏洗尽嫌疑。',
      ctaText: '赴宗祠公堂 · 四转竹君子 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 5, actLabel: '第六章 · 6/15', title: '壁破甬道 · 玉皮与血债',
      nodeId: 'stele', sceneId: 'act5_vault2_wangda',
      hint: '蛊室再选小光蛊后，前往花酒传承秘碑破开赤壁开启二层斜坡甬道。于首朵地藏花取白豕蛊、猎野猪留王大伏笔，凭一猪之力推开巨型圆石，在第二密室夺取一转玉皮蛊。',
      ctaText: '入花酒二层 · 破壁推石 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 6, actLabel: '第七章 · 7/15', title: '年末大考 · 热血和冷血',
      nodeId: 'guyue', sceneId: 'act6_hot_cold_blood',
      hint: '年末考核擂台搭起，甲等胞弟古月方正震惊全场破入二转初阶，身披古月博月下私赐的玉皮蛊。去古月山寨演武坪，以一转巅峰之躯与一猪之力粉碎全寨的期盼。',
      ctaText: '登年末擂台 · 迎战二转方正 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong'],
    },
    {
      step: 7, actLabel: '第八章 · 8/15', title: '破二转分家 · 酒肆震蛮石',
      nodeId: 'guyue', sceneId: 'act7_divide_manshi',
      hint: '毕业受角三小组刁难后，你闭关三天三夜破入二转初阶。回古月山寨合炼二转白玉蛊，智斗舅父古月冻土夺回青竹酒肆，震退闹事的二转恶客古月蛮石，并在狼潮前高位变产赴树屋拍卖。',
      ctaText: '赴宗祠酒肆 · 分家立威 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai'],
    },
    {
      step: 8, actLabel: '第九章 · 9/15', title: '石林斩猴王 · 吞江炼四味',
      nodeId: 'stele', sceneId: 'act8_monkey_king_centipede',
      hint: '借赤铁舍利晋二转中阶，是时候深入花酒传承秘碑地下石林中央巨柱斩杀隐身玉眼石猴王夺隐石蛊，再驱吞江蟾炼四味酒虫、于会盟坡干脆认输，以地听肉耳草窥探金蜈洞。',
      ctaText: '入石林深处 · 斩隐身猴王 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai'],
    },
    {
      step: 9, actLabel: '第十章 · 10/15', title: '野外混战 · 木魅战冰魄',
      nodeId: 'bai', sceneId: 'act9_wood_charm_ice',
      hint: '狼潮前夕野外巡查遇豪电狼群与熊力小组混战。前往白家寨前哨外围林地，见证白凝冰初露北冥冰魄锋芒、反水斩熊姜逼其断臂解封，并目睹古月青书催动木魅蛊燃命殉族。',
      ctaText: '赴野外巡查 · 卷入狼影混战 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden'],
    },
    {
      step: 10, actLabel: '第十一章 · 11/15', title: '大狼潮临 · 晋三转夺宝莲',
      nodeId: 'wolfden', sceneId: 'act10_wolf_tide_lotus',
      hint: '十年大狼潮黑云压寨！前往狼潮血窟前线：以人兽葬生蛊强破三转晋升家老，选雷翼、炼天蓬与血月，闯金蜈洞收服三转锯齿金蜈夺天元宝莲，力战雷冠头狼并二战独臂白凝冰。',
      ctaText: '赴狼潮前线 · 晋三转夺宝莲 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost'],
    },
    {
      step: 11, actLabel: '第十二章 · 12/15', title: '五转神捕 · 阴差阳错',
      nodeId: 'tiepost', sceneId: 'act11_tie_investigate',
      hint: '五转重伤神捕铁血冷携爱女铁若男进驻青茅，开棺验王大左脚断趾草鞋步步紧逼。前往古道关口铁家线与古月议事厅，敲诈漠尘备齐生铁蛊，直面铁若男重看开窍留影的惊天反转。',
      ctaText: '赴铁家查案 · 直面小神捕 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 12, actLabel: '第十三章 · 13/15', title: '血湖五转战 · 三族大比',
      nodeId: 'bloodspring', sceneId: 'act12_blood_lake_tourney',
      hint: '古月灵泉深处血气翻涌。潜入地底血泉秘窟投元石催现天元宝莲，亲历五转铁血冷死战五转血鬼飞僵，吞石窍蛊乘千里地狼蛛破土闯入三族大比，三战驾白相仙蛇的白凝冰。',
      ctaText: '坠入地底血湖 · 闯三族大比 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 13, actLabel: '第十四章 · 14/15', title: '血幕天华 · 春秋二世改命',
      nodeId: 'bloodspring', sceneId: 'act13_blood_curtain_rebirth',
      hint: '万鹤遮天，三家族长战死，铁血冷临终铁索拘出两只四转奇蛊！重返地底血泉秘窟血幕绝境，在两大五转夹杀下二次自爆春秋蝉逆流改命，贴身攻破古月一代残躯、双猪抛祖出罩！',
      ctaText: '踏入血幕天华 · 二世改命 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
    {
      step: 14, actLabel: '终章 · 15/15', title: '冰封青茅 · 服阴扣阳赴江',
      nodeId: 'bloodspring', sceneId: 'act14_ice_seal_river',
      hint: '天鹤上人斩落一代，血幕将散。登上地底血泉秘窟崩裂冰巅，借白凝冰十绝自爆冰封青茅山，以阴蛊起死回生、阳蛊扣作命门，伐青矛竹顺黄龙江直赴白骨山与商家城。',
      ctaText: '登冰封绝巅 · 服阴扣阳赴江 →',
      unlockNodes: ['guyue', 'stele', 'caravan', 'xiong', 'bai', 'wolfden', 'tiepost', 'bloodspring'],
    },
  ];

  /* ==================== 4 WHAT-IF SHORT ENDINGS (CANON GUARDRAILS) ==================== */
  const WHAT_IF_ENDINGS = {
    whatif_kill_fangzheng: {
      id: 'whatif_kill_fangzheng',
      title: '绝脉断情 · 刑堂伏诛',
      badge: '偏锋录 · 失控杀机',
      bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
      text: '你没有收拳，沾血的指骨直直碾碎了昏死胞弟的喉骨。高台静了一息，紧接着四转黄金真元化作雪亮月柱劈落演武坪——古月博连一句审问都未曾开口，便与三名三转家老同时出手，将你这名当众扼杀家族唯一甲等希望的丙等子弟碾成碎泥。魔头在光明中行走，靠的是借规矩，不是在羽翼未丰时硬撞四转的刀锋。',
      note: '偏锋短结局已收录入《五域图鉴 · 偏锋录》。催动春秋蝉残息回溯至年末擂台正史检查点，继续卷一主线。',
    },
    whatif_defy_jiafu: {
      id: 'whatif_defy_jiafu',
      title: '竹黑见血 · 四转镇杀',
      badge: '偏锋录 · 测谎露怯',
      bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
      text: '空窍里的竹君子在贾富逼问声中寸寸转黑，你索性掀翻公堂、催动青铜真元强行突围。厅门骤然合拢，四转大商贾富袖中飞出成群背宝战蛊，古月博为保山寨商路同时断你退路。区区一转中阶孤身硬撼两位四转巨头，不出三息便真元枯竭、乱蛊穿胸而亡。',
      note: '偏锋短结局已收录入《五域图鉴 · 偏锋录》。催动春秋蝉残息回溯至竹君子公堂正史检查点，继续卷一主线。',
    },
    whatif_abandon_bloodskull: {
      id: 'whatif_abandon_bloodskull',
      title: '弃颅保丙 · 石窍枯亡',
      badge: '偏锋录 · 妇人之仁',
      bg: `${BG}/bg_blood_spring_crypt_v01.png`,
      text: '你终究垂下托着血颅蛊的手，任凭最后一批古月族人在冰霜降临前四散奔逃。没有四转血颅凌驾三转石窍，你空窍里的石壁彻底硬化，再不能自行生出一滴真元。青茅冰封之后，你带着一具只剩死气的石化空窍踏出雪原，未等走至黄龙江畔，便在南疆第一场伏杀里油尽灯枯。',
      note: '偏锋短结局已收录入《五域图鉴 · 偏锋录》。催动春秋蝉残息回溯至血幕洗窍正史检查点，继续卷一主线。',
    },
    whatif_refuse_yinyang: {
      id: 'whatif_refuse_yinyang',
      title: '孤身出茅 · 葬身黄龙',
      badge: '偏锋录 · 独筏倾江',
      bg: `${BG}/bg_blood_frost_peak_v01.png`,
      text: '你收起阴阳转身蛊，任由冻成冰雕的白凝冰沉入十丈雪窟，独自伐青矛竹扎筏顺黄龙江急流南下。血颅洗窍后你的修为已跌回一转初阶，江行第三日，数条铁鳞梭箭鱼与荒鳄自浑浊江底齐齐撞碎竹筏——没有三转战力护道，一转甲等天资尚未绽放便葬身滚滚黄水之中。',
      note: '偏锋短结局已收录入《五域图鉴 · 偏锋录》。催动春秋蝉残息回溯至服阴扣阳正史检查点，继续卷一主线。',
    },
  };

  const SCENES = {
    /* ==================== ACT 0: REBIRTH PROLOGUE (FULL 11 BEATS, #001-#002) ==================== */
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
          text: '正道各大派将孤峰围得水泄不通，叫骂声震彻山谷：“交出春秋蝉，给你痛快！”“为了炼蝉杀害千万人，罪无可恕！”“三百年前你诛我九族，今日要你生不如死！”你一身残破碧绿血袍在山风里如战旗嚯嚯作响，脚下灰白山石已被数百道伤口的鲜血浸成暗红。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 群雄忌惮',
          left: CAST.fy_demon,
          right: null,
          text: '群雄有的咆哮、有的狞笑、有的捂伤戒备，却整整三个时辰无人敢先踏前一步——纵然大局已定、必死无疑，他们仍忌惮你这五百年老魔的临死反扑。你目光幽幽如古井深潭，直到夕阳西下，晚霞将整片山脊燃得绚烂如火，才慢慢转过身去。群雄顿时骚动，齐齐骇然退后一大步。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: null,
          text: '失血过多的苍白面容被晚霞映出一抹嫣然光彩。望着青山落日，你轻声一笑，吐出那句埋在心底五百年的地球绝唱：“青山落日，秋月春风。当真是朝如青丝暮成雪，是非成败转头空。”恍惚间，前世地球华夏学子的种种鲜活涌现——机缘穿越此界，颠簸三百年，纵横两百载，五百年光阴悠悠，竟是晃眼即逝。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_rebirth_cliff_siege_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: null,
          fx: 'flash',
          text: '“终究是失败了呀。”你心中轻叹，却并无半分后悔。所谓魔道，就是不修善果，杀人放火；天地不容，举世皆敌，还要纵情纵横。“若是刚炼成的春秋蝉有效，来生还是要做邪魔！”念及此处你再也按捺不住，仰天放声大笑。群雄惊喝扑上，恰在此时——轰！！你悍然自爆。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_cicada_time_river_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 光阴逆流',
          left: null,
          right: null,
          fx: 'flash',
          text: '漫天血火与杀伐轰然倒退碎裂。细密春雨悄无声息落下，青茅山腰至山脚渐次亮起数千座高脚吊楼的莹莹灯火，宛若一条缠绕夜山的微光玉带。这里是五百年前的南疆青茅山，古月山寨。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 家老议事',
          left: CAST.elder,
          right: CAST.guyue_bo,
          text: '山寨正中五层家主阁灯火通明。古月族长古月博与十余名家老身披素白祭服，向先祖牌位虔诚叩首，祈祷明日开窍大典多出良才。散堂长廊上，众家老长舒一口气低声议论——有人忧心白家寨的白凝冰短短两年便修至三转、天资恐怖，话锋随即转向了今年古月一族最大的指望。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: null,
          right: CAST.guyue_bo,
          text: '“方之一脉的古月方源，三月能言、四月能走，五岁作诗诵词，近些年写下的《将进酒》《咏梅》《江城子》连老夫都耳熟能详，真是早慧奇才！”古月博最后一个关上祠门，站在三层窗前俯瞰满寨灯火，神色颇为自得——此子极可能是甲等，好生培养，未必不能抗衡白凝冰！',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '同一场夜雨里，二楼窗口站着一对清亮却深不见底的少年眼眸。你伸出苍白稚嫩、尚无半寸老茧的十五岁手掌，任凭冷雨打湿掌心，缓缓握紧——十大奇蛊排名第七的春秋蝉，果真带你逆流了五百年光阴！你心中微叹：可惜春秋蝉并未随身带来，多半是一次性消耗奇蛊。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '没了春秋蝉，前世能炼，今生照样能炼！你手握五百年记忆与无数未启密藏，但眼下空窍未开只是凡人，连一头山猪都能要命。青茅山固然是座牢笼，牢笼也意味着暂时的庇护。',
          microChoices: [
            {
              title: '盘算先借家族庇护速冲三转，羽翼丰满再出青茅',
              desc: '',
              effect: { wall: 4, flag: 'rebirth_calm' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '南疆十万大山凶兽横行，凡人离寨十步便死无葬身之地。趁尚在古月山寨庇护之下，先将前期修为与山中密藏尽数榨干。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '冷雨顺着指缝滴落竹台，你收回手掌，气息沉静如渊。',
                },
              ],
            },
            {
              title: '默数明日开窍大典的二十七步丙等，先盘清山中旧账',
              desc: '',
              effect: { stones: 10, flag: 'rebirth_watch_fz' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '古月博满心盼着一位甲等诗童去抗衡白凝冰呢。明早二十七步一落，满寨笑脸便会撕得粉碎——不过没关系，五百年先知，足够我步步破局。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '窗外春雨淅沥，铜灯把少年清瘦的轮廓映在潮湿竹壁上。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '房门轻推，身形略矮、容貌与你极似的孪生弟弟古月方正走了进来。他习惯性地低头盯着自己脚尖，声音发怯：“哥哥，怎么站在窗边淋雨？明日就是开窍大典，舅父舅母知道了会担心的。”你知道他心底埋着十五年活在“方源弟弟”阴影里的自卑与怨恨，也洞穿了舅父古月冻土侵占双亲遗产后的所谓偏爱，不过是一场精明投资。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '前世测出丙等后，弟弟如卧龙升天、自己似凤雏落地，受尽刁难白眼。恨吗？前世恨过。可如今隔着五百年沧桑再看，你心中却没了半分恨意——弱肉强食、各争一线天机，复仇从不是你的打算，邪魔之路亦没有妥协二字。你回头淡淡扫了弟弟一眼：“你退下罢。”方正如赤身立于雪地般心中一悸，诺诺掩门退去：“那明天见，哥哥。”',
        },
      ],
      finalPrompt: '夜雨渐歇，古月宗祠的晨钟已自雾中传来。',
      choices: [
        {
          title: '整衣推门，赴古月宗祠参加开窍大典',
          desc: '',
          seal: '启程',
          effect: { flag: 'did_rebirth' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '青茅山的早雾又凉又重。你推开吱呀作响的竹门，踩过湿滑青石，五百年后再一次步入古月山寨的清晨。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '青山落日已成尘。先去地底灵泉走完那二十七步，未来的路，正要开场。',
            },
          ],
          verdict: '纵身亡魔心仍不悔。十五岁肉身里，五百年魔头重临青茅山。',
        },
      ],
    },

    /* ==================== CHAPTER 1: THE FUTURE WILL BE EXCITING (#003-#011, 9 BEATS) ==================== */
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
          speakerName: '旁白 · 清晨试探',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '天色微亮，舅母心腹沈嬷嬷之女沈翠借替你更衣贴身讨好试探，恰好被推门的方正撞见，少年眼中闪过一抹隐秘嫉妒。一路走向宗祠，沿途遇见的族人纷纷热络地只夸“作诗的方源”，把身旁的方正晾成空气，少年低着头憋得几乎喘不过气。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_aperture_awakening_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 希望花海',
          cinematic: 'renzu',
          left: null,
          right: null,
          text: '宗祠地下溶洞暗河泛着幽微清光，河心开满如点点星芒汇成的希望花海。三转家老高声宣讲《人祖传》开篇古训——面对困境，人祖将一颗真心献给希望，方才以希望蛊冲破蒙昧、开辟修行空窍！少年们依次赤足涉水入海。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '古月陈博等凡人黯然淘汰，十五岁的漠脉少主古月漠北步至三十余步测得乙等六成六，三转老家老古月漠尘满意颔首。随即轮到你先入花海，默数步履踏至第二十七步时腹间光膜轰然破开——丙等，四成四！满堂炽热期许瞬间崩塌，古月博紧握双拳失望透顶：“空负诗才……退下罢。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '下一位唱名古月方正。少年因震惊一直仰望的兄长竟是丙等，脚下一个踉跄，“噗通”一声狼狈摔进冰凉暗河，引来满洞哄堂大笑与高台族长厌烦皱眉。你背对众人平静走近，伸手扶起浑身滴水的弟弟、轻拍他发颤的后背，低声吐出一句：“去吧，未来的路，会很精彩呢。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 甲等炸场',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          fx: 'flash',
          text: '方正怔怔涉入希望花海——三十步、四十步、直抵第四十三步星芒如怒涛炸亮！“甲等！是甲等天资！！”古月一族三年来唯一的甲等轰然现世！赤脉老家老古月赤练拍案宣称方之一脉源于赤脉，漠脉老家老古月漠尘像触电般咆哮反驳，连族长古月博亦目光炽热当场抢人！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '学堂家老',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '次日族学启蒙，白须学堂家老负手开讲蛊师一至九转境界之道，又津津乐道起百年前古月四代族长英勇击毙五转魔头花酒行者、护卫山寨的辉煌族史。满堂少年听得热血沸腾，唯独靠窗静坐的你眼神平淡——历史，从来都是由胜利者书写的。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月冻土',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          text: '不过一夜，物是人非。旧院暖融融的炭盆被撤得干干净净，你被赶去靠墙渗水的冷房。舅父古月冻土背手立在廊下，先前笑眯眯夸诗才的殷勤荡然无存，冷声盘算着将甲等方正正式过继膝下：“方源，你既只是丙等，往后便安分守己，莫再耽误弟弟前程。”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 色诱之局',
          left: CAST.fy_calm,
          right: CAST.shencui,
          text: '阴雨连下三日。这夜，贴身丫鬟沈翠端着温酒小菜软语推门，借敬酒直接坐入你怀中。待她唇瓣距你只剩一指、以为少年终于落套而眸底浮起一丝笃定轻蔑时，你已凭五百年老辣嗅出了楼下埋伏人马的阴谋气息——一旦她开口惊叫，舅父舅母便能坐实你轻薄婢女，名正言顺将你扫地出门。',
          microChoices: [
            {
              title: '“原来不过是色诱罢了。”——五指如铁钳骤然扼住她咽喉',
              desc: '',
              effect: { infamy: 2, flag: 'choked_shencui' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“看来舅父舅母是让你色诱陷害我？楼下也早埋好了人马罢。”你右手铁钳般缓缓收紧，双目幽冷盯着她骤然慌乱的脸，“不过你算什么东西，也配来色诱我？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '喉咙被死死扼住，沈翠连半声尖叫都挤不出来，疼得眼泪直流、几乎窒息！你松手将她推翻在地，次日清晨收拾简囊，头也不回搬出舅父府租住客栈。',
                },
              ],
            },
            {
              title: '先发制人截死她呼救退路，当场戳穿舅母下作算计',
              desc: '',
              effect: { wall: 4, flag: 'saw_through_shencui' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“原来不过是色诱罢了。”你反手扣住她手腕与喉骨，截断那口即将出口的喊叫，“替我转告舅母，想赶我搬出去，何必使这等拿不上台面的下三滥手段？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '沈翠吓得魂飞魄散，跌跌撞撞抓着托盘掩面逃下竹楼，楼下埋伏的人马终究没敢上前半步。次日你便干脆搬出旧府，另租客栈落脚。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '族学随后发下基础一转月光蛊。你在客栈盘坐初炼，亲自灌注丙等四成四青铜真元却觉元海枯竭极快——单靠常规炼化至少须耗费五到八块元石且耗时漫长。你面色沉静地收起月光蛊：既然常规路走不通，便动用五百年记忆，抢先去截胡后山那只尚未被人发现的酒虫！',
        },
      ],
      finalPrompt: '冷雨湿街，初炼月光受阻。是时候动用五百年先知，先去酒肆买青竹酒，再赴后山瀑布石缝截胡野生酒虫！',
      choices: [
        {
          title: '收起月光蛊提步出客栈，赴酒馆购青竹酒探寻后山酒虫',
          desc: '',
          seal: '寻虫',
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
              text: '你推开客栈木门走入细雨长街。身后的舅父府暖灯高悬，而属于你的第一场破局机缘，正静卧在后山瀑布巨石后的暗缝之中。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '酒虫虽改不了先天资质，却能将空窍真元提纯一小境界。这一步，必须抢在所有人前头！',
            },
          ],
          verdict: '丙等开窍跌落谷底，方正甲等一飞冲天。你识破沈翠色诱搬出旧府，目标直指后山酒虫。',
        },
      ],
    },

    /* ==================== CHAPTER 2: SIX-RANK SPRING AUTUMN CICADA (#012-#021, 10 BEATS) ==================== */
    act2_cicada_liquor: {
      id: 'act2_cicada_liquor',
      kicker: '第二章 · 本命苏醒',
      title: '六转本命春秋蝉！',
      bg: `${BG}/bg_flower_wine_cavern_v01.png`,
      beats: [
        {
          lens: 'tableau',
          bg: `${EV}/event_tavern_boar_clue_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 截胡青竹酒',
          left: null,
          right: null,
          text: '五百年记忆清晰无比：过不了多久，一名失恋买醉的古月族人会在山林偶遇野生酒虫。酒虫不能逆转先天资质，却能把空窍内真元提纯整整一小境界（一转初阶翠绿提为中阶苍绿），正是撬动丙等下资的第一块杠杆！你径直走入酒馆，丢下两块元石买下青茅独售的名酿青竹酒。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 月下一点珠雪',
          left: CAST.fy_stealth,
          right: null,
          text: '月色深沉，你潜入寨外深竹林，将清冽甘醇的青竹酒细细滴进林畔花骨朵。不到半炷香，草叶轻颤，一条通体雪白肥嫩、如珍珠白蚕般的一转酒虫循香钻出，抱住花瓣喝得晕头转向。你按捺不动耐心尾随，随这小东西钻进了瀑布分支后的巨石狭缝秘洞！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '花酒行者 · 残影',
          left: CAST.fy_stealth,
          right: CAST.flower_monk,
          fx: 'shake',
          text: '窄缝尽头散落着枯死酒囊花与饭袋草。你收走昏睡酒虫，刚蹲下拨开枯藤现出一具坐化道袍骷髅，耳后骤然炸起一道充满杀机的森冷声音——“你动一下试试？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 历史由胜利者书写',
          left: CAST.fy_stealth,
          right: CAST.flower_monk,
          text: '回头却见空无一人，唯独赤壁亮起三转留影存声蛊！画壁赫然重现百年前骇人真相：族史盛赞的古月四代族长竟涕泪跪地向花酒行者苦苦求饶，暗施四转月影蛊偷袭，反被暴怒的五转魔头一拳轰穿心窝！你看完一笑，冷静摸尸收走骷髅钱袋里仅存的十五块元石，悄然退回客栈。',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '子夜窗外雨声细密，你在客栈榻上率先炼化酒虫。不料虫躯之中竟残留着五转魔头花酒行者死前的一缕顽固意志！你拼尽丙等四成四青铜真元苦熬半夜，炼化进度仍死死卡在百分之一，连从枯骨身上摸来的元石都已告急！',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '次日清晨你正在客栈吃早饭，门帘猛地被人掀开。古月方正沉着脸大步走来，语气带着甲等新贵压不住的质询：“哥哥，你怎么搬来住客栈？你到底对沈翠做了什么——她从你房里出来后哭了一整夜！”',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          fx: 'shake',
          text: '啪！啪！你连筷子都没放稳，正反两记耳光已狠狠抽在方正脸上！少年捂着发烫双颊彻底懵在原地。你居高临下盯着他：“天真的蠢货！双亲刚死过新年只给一件新衣，我给了谁？小时候爱吃蜜饯粥，是谁天天叫厨房给你多做一碗？如今你连亲生父母都弃了认作别人儿子，反倒为了一个婢女来质问我？”',
          microChoices: [
            {
              title: '趁他满面涨红无言以对，直接伸手收下他的全部元石',
              desc: '',
              effect: { wall: 4, flag: 'slapped_fz_calm' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '方正嘴唇哆嗦，又羞又怒却挑不出半句假话，涨红着脸扯下腰间钱袋塞进你掌心——里面六块元石，有一块被抽去半数真元，正好五块半。',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '你将温热钱袋揣入怀中，眉梢微扬：“元石我收下了。趁我还未改变主意，你最好从我眼前消失。”',
                },
              ],
            },
            {
              title: '冷冷抛下一句“就让往事如烟飘散”，彻底斩断旧情筹码',
              desc: '',
              effect: { infamy: 2, flag: 'slapped_fz_cold' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“也罢了，过去种种，就让往事如烟飘散。”你饮尽最后一口清茶，“你既要跟我划清界限，便把身上元石留下。”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '方正眼眶发红、咬牙掏出舅父赏下的全部五块半元石拍在桌上，紧攥双拳扭头冲进了雨帘。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          fx: 'shake',
          ritual: 'refine_moonlight',
          text: '回到冷房，你攥紧这五块半元石续上真元再炼酒虫！不料青铜真元甫一涌入，五转花酒残意骤然化作恶虎反扑空窍，青铜元海狂涛翻卷、炼化进度死死钉在百分之一！生死一线间，空窍最深处仿佛有一道久违的微芒悄然震颤——稳住心神，催动真元硬顶反噬！',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'right',
          speakerName: '学堂家老',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '借空窍骤醒的六转本命春秋蝉威压碾碎花酒残意、一夜双成酒虫与月光蛊后，未过寅时你便直接敲开了学堂家老房门，摊掌亮出一团澄澈弯月。白须家老盯着你掌心青芒足足僵了半晌，茶盏险些滑落：“你……丙等四成四，竟抢在甲等方正之前第一个炼成？！这二十块头名赏石，老夫给。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '次日晨课，满怀得意准备第一个交卷惊艳全堂的甲等方正，却听见学堂家老当众宣布头名已被丙等古月方源昨夜夺走、二十块元石头彩尽归兄长！方正脸上笑意瞬间碎裂、面色煞白，呆立席间失声喃喃：“怎么会……怎么会是哥哥得了这第一？！”',
        },
      ],
      finalPrompt: '六转本命春秋蝉苏醒，酒虫与月光蛊皆已认主。全学堂惊疑的目光正落在你背上。',
      choices: [
        {
          title: '合眼温养酒虫与月光蛊，准备在学堂立威筹措养蛊元石',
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
              text: '空窍之中，雪白酒虫欢快翻滚，吐出清气将一转初阶翠绿真元提纯为一转中阶苍绿真元；更深处，那只棕木叶翅的六转仙蛊再度静静蛰伏。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '两只一转蛊胃口不小，学堂这点补助远远不够。明日散学，便去学堂大门做一门无本生意！',
            },
          ],
          verdict: '青竹引酒虫，蝉醒镇花酒，五分钟秒炼月光夺头名。甲等胞弟与满堂同窗彻底失声。',
        },
      ],
    },

    /* ==================== CHAPTER 3: DEMON WALKING IN THE LIGHT (#022-#038, 9 BEATS) ==================== */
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
          speakerName: '旁白 · 养蛊如养情妇',
          left: CAST.fy_calm,
          right: null,
          text: '养蛊就像养情妇。月光蛊早晚各食两片月兰花瓣，酒虫每四日须饮一整坛青竹酒，丙等空窍日日冲刷更需大把元石。月刃考核上你已展露五百年实战老辣，更洞穿一切组织的本质——指望学堂微薄补助绝无出路，不如就在光天化日下做一门无本生意。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月漠北',
          left: CAST.fy_calm,
          right: CAST.mobei,
          text: '散学锣声刚落，你索性搬条长凳横拦在学堂大门正中。十五岁的乙等少主古月漠北（三转漠脉老家老古月漠尘之孙）与赤脉少主古月赤城并肩上前，抬脚便踢向凳腿：“古月方源，你大白日堵在学堂门口，疯了不成？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.mobei,
          text: '你缓缓起身活动着细瘦手腕，指节咔吧轻响，眼神冷淡扫过门前众人，语气平得像当铺柜台报账：“族规明文鼓励同窗切磋，输者献一块元石作彩头。我正好缺钱买酒——诸位，是一个个上来讨教拳脚，还是现在就把这月的元石交出来？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 堵门立威',
          left: CAST.fy_blood,
          right: CAST.mobei,
          fx: 'shake',
          text: '冲在最前的挑衅学员被你一脚踹飞！古月漠北怒极挥拳扑来，却根本跟不上五百年近战步法——你错肩近身、一记精准锁骨点穴当场戳晕乙等少主，反手扫翻古月赤城，门前几十名同窗顿时鸦雀无声。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '你穿过噤若寒蝉的人群，径直走到缩在后排的亲弟面前扯过他腰间荷包。古月方正眼眶骤红，声音发抖：“哥！你怎么连亲弟弟的元石都抢？！”你垂眼收起元石，语声平静：“切磋彩头，一视同仁。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '学堂家老',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '连堵数日大门，学堂家老气得胡须直抖，拍案翻遍族规却抓不到半点违制：“古月方源！你仗着几手拳脚公然截留同窗元石，成何体统？！”',
          microChoices: [
            {
              title: '字字紧扣“鼓励切磋”族规明文，把家老堵得哑口无言',
              desc: '',
              effect: { stones: 10, flag: 'debated_elder_rules' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“家老明鉴，学生既未动蛊虫，亦只伤不杀，全依族规明文收彩头。若家老要废了切磋彩头之例，明日漠脉赤脉少主比试，又该如何定论？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '白须家老胸口剧烈起伏，权衡族规体面与各脉派系利害，终究只能捏着鼻子挥袖妥协。',
                },
              ],
            },
            {
              title: '不争一时口舌，只淡声点出丙等动摇不了甲等乙等大局',
              desc: '',
              effect: { merit: 5, flag: 'placated_elder' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“学生不过区区丙等，多攒几块元石买酒罢了，莫非还能挡了甲等与乙等的前程？”',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '学堂家老盯着你沉默良久，眼底闪过一丝算计，终究放任此事不了了之。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'narrator',
          speakerName: '旁白 · 你骂吧',
          left: CAST.fy_calm,
          right: CAST.gaowan,
          text: '明着压不住，漠北之姐、二转女蛊师古月漠颜便动了暗手。这夜山风潮冷，漠颜留下一名苦练拳脚数十年、已达凡人武艺巅峰的中年壮汉家奴高碗通宵死堵在你院外。高碗熬不住寒气，隔着竹窗破口大骂你丙等废物、要打断你的腿；你稳坐床榻继续运元修行，心底只落三个字——“你骂吧。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 你叫吧',
          left: CAST.fy_blood,
          right: CAST.gaowan,
          fx: 'shake',
          text: '直熬到后半夜寒湿浸透高碗筋骨，你才悄悄活动拳脚推门而出！高碗双耳一动狞笑扑来，砂钵大拳恶风横砸：“学堂地界不准动月光蛊！乖乖束手就擒给大小姐磕头！”你洞穿他顾忌你族人身份不敢下杀手，招招直取眼喉要害反压着打；待高碗惊怒嘶喊外姓人救命，你冷眼后跃半丈——“你叫吧，叫得再大声也没用。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.mochen_elder,
          text: '凡人恶奴敢向蛊师挥拳，按族律本就当死！今晚催动经酒虫提纯的锋锐月刃格杀高碗，明日先按族规爽快认罚学堂动蛊的三十块元石，再将尸匣堂而皇之“送礼”摆上漠府石阶——漠北那位掌权的三转亲爷爷古月漠尘权衡族规与漠脉颜面，非但不敢翻脸，反不得不妥协！魔头，自此在光明中大步前行！',
        },
      ],
      finalPrompt: '冷巷寒风灌袖，凡人武艺巅峰的壮汉家奴高碗已挥拳扑至身前——踩碎漠脉颜面，就在此夜！',
      choices: [
        {
          title: '后跃催动经酒虫提纯的月光蛊，就在冷巷格杀高碗并装匣送礼漠府',
          desc: '',
          seal: '立威',
          combat: 'gao_wan',
          effect: {
            unlockSystem: 'aperture',
            stones: 25,
            infamy: 6,
            flags: ['did_academy_extortion', 'extorted_fangzheng', 'fought_gaowan'],
            advanceMainStep: 3,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '一弯经酒虫提纯的蓝青月刃骤然撕开夜色！高碗举起双臂硬挡，血肉顿时四溅、惨叫划破长巷。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '明日这份“大礼”送到漠府门前，三转老家老古月漠尘与学堂家老都会彻底明白：规矩这东西，魔头用起来比正道更顺手。',
            },
          ],
          verdict: '月刃斩高碗，尸匣登漠府。三转老家老古月漠尘被迫妥协，你正式在光明中大步前行。',
        },
      ],
    },

    /* ==================== CHAPTER 4: DO NOT OVERTHINK KILLING (#039-#048, 9 BEATS) ==================== */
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
          speakerName: '旁白 · 蛤蟆商队入山',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          text: '春尽夏初，几十头屋舍般庞大的背宝蟾爬上青茅山麓，四转大商贾富率南疆贾氏蛤蟆商队入驻谷地。主帐外骤起骚动：贾富的异母弟、二转商修贾金生拿臭屁肥虫假冒黑豕蛊欺压族人被当场戳穿，遭长兄贾富冷脸严厉训斥。颜面扫地的贾金生暗攥折扇，急欲寻一桩大买卖立功翻盘。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_caravan_stone_gambling_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 紫金石堆',
          left: null,
          right: null,
          text: '山寨低阶蛊师蜂拥抢购省一半月兰花瓣的知心草，你却穿过喧嚣货摊，径直停在外围冷清的紫金石赌坊。赌石十赌八输，寻常人十有八九血本无归；唯有五百年记忆清晰记着：这批紫金原石里，偏偏沉眠着一只极罕见的二转癞土蛤蟆——合炼宝气黄铜蟾的必备主蛊，单售便值五百元石！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.jia,
          ritual: 'gamble_stone',
          text: '摊边渐渐聚起看热闹的蛊师，连急欲立功翻盘的贾金生也摇着折扇冷眼踱近。你先随手解开几块空石掩人耳目，在四周嗤笑声中，指尖缓缓掠过案上五块皮色各异的紫金原石——真正隐含灵虫脉动的那一块，就在掌下！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          right: CAST.jia,
          fx: 'flash',
          text: '泥黄宝光刺破石皮，一只活生生的二转癞土蛤蟆跃然石心，满场嗤笑瞬间化作倒吸冷气！正愁无功可立的贾金生双目放光，三步并作两步拦在案前，当众拍出五百元石：“小兄弟好眼力！这只癞土蛤蟆我贾金生要了，五百元石现结！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.jia,
          text: '收妥五百元石，你顺手又挑了摊角无人问津的第六块紫金原石夹在腋下，笑得人畜无害：“侥幸赌中一回，再买一块带回去碰碰运气。”这一块看似随意的原石，实则是你早已备好的洗白筹码——日后若有人盘问酒虫来路，便一口咬定是从这第六块紫金石里切出来的。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_calm,
          right: CAST.jia,
          text: '入夜商队酒棚里，你购得一壶猴儿酒，却让空窍里嗜酒的酒虫透出一缕独特酒韵！急欲在兄长贾富面前扬眉吐气的贾金生顿时堵住暗巷，折扇轻点掌心阴笑：“小兄弟，把那只酒虫卖与本少罢！开个价，贾家亏待不了你。”',
          microChoices: [
            {
              title: '佯作贪财动心，低声透露后山瀑布石缝藏有前人秘闻',
              desc: '',
              effect: { stones: 25, flag: 'lured_jia_smooth' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '贾金生',
                  text: '贾金生眼底骤亮、呼吸粗重起来：“你是说，这酒虫根本不是买来的，而是来自某位前辈遗藏？快带本少去瞧瞧，少不了你的重赏！”',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '被长兄当众训斥、急着抢功争产的人，最容易一脚踩进自己挖好的深坑里。',
                },
              ],
            },
            {
              title: '冷声拒售激其傲气，再不经意漏出瀑布秘洞的半句线头',
              desc: '',
              effect: { infamy: 4, flag: 'lured_jia_cold' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '贾金生',
                  text: '贾金生脸色骤沉，啪地合拢折扇：“敬酒不吃吃罚酒？既牵扯古月寨里的秘辛，今晚你带也得带，不带也得带！”',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '很好。只要他自己肯甩开护卫跟我钻进窄狭山缝，剩下的便容易得多。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '花酒行者 · 残影',
          left: CAST.fy_stealth,
          right: CAST.flower_monk,
          fx: 'shake',
          text: '暴雨如注。贪心蒙眼的贾金生果然甩开护卫，独自随你钻入瀑布巨石后的窄狭山缝。他摸着奇异石壁得意道破：“青茅山厚重青土怎会自然成洞？定是花酒行者那头五转坐骑千里地狼蛛开凿的！”话音未落，影壁骤然触发百日后的隐藏第二段——五转花酒行者狰狞长笑震响洞窟：“你就是我的继承者！但必须覆灭古月一族，屠灭山寨，鸡犬不留！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'right',
          speakerName: '贾金生',
          left: CAST.fy_blood,
          right: CAST.jia,
          text: '“五转传承！！”贾金生胸膛剧烈起伏、双目赤红，瞬间把长兄训斥与家族规矩抛到九霄云外，猛地转身死死盯住你：“你不过一个一转丙等小鬼，这等天大造化怎配你吞？！死在这窄缝里，谁也不会知道是我干的！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_blood,
          right: CAST.jia,
          text: '你反身背靠潮湿狭窄的赤红石壁堵死唯一出口，火光映出清冷漆黑的少年眉眼，掌中经酒虫提纯的苍绿真元冷冽流转：“贾金生，其实我原本不想杀你的。可惜，你站在瓮底，却始终以为自己在瓮外。”',
        },
      ],
      finalPrompt: '狭缝窄得连转身都嫌局促，二转商修贾金生已翻手催蛊扑来——杀伐与灭迹，只在今夜。',
      choices: [
        {
          title: '封死山缝窄口，趁地形狭窄正面绝杀贾金生并冷静焚尸灭迹',
          desc: '',
          seal: '绝杀',
          combat: 'jia_jinsheng',
          effect: {
            unlockSystem: 'workshop_full',
            stones: 500,
            addItem: 'toad_mud',
            infamy: 10,
            flags: ['caravan_resolved', 'lured_jia_cavern'],
            advanceMainStep: 4,
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '窄缝里腾挪不开，贾金生昂贵的远程商蛊尽数成了摆设！你步步紧逼，青冷月刃在昏暗赤壁间撕开一道致命血光。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '杀人不要想太多。火光舔尽山缝里的每一滴血与衣角，明日，再堂堂正正去接四转贾富的盘问。',
            },
          ],
          verdict: '紫金赌石得五百石，秘洞绝杀贾金生并焚尸灭迹。蛊鼎合炼与商队行市自此全面启封。',
        },
      ],
    },

    /* ==================== CHAPTER 5: BAMBOO GENTLEMAN - CLEARING SUSPICION (#049-#057, 7 BEATS) ==================== */
    act5_bamboo_gentleman: {
      id: 'act5_bamboo_gentleman',
      kicker: '第五章 · 君子的谎言',
      title: '竹君子 · 洗尽嫌疑',
      bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
      beats: [
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 抢先破阶',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '凭着五百元石底气与酒虫夜夜提纯，你竟抢在甲等古月方正之前，第一个冲破一转中阶晶壁！学堂家老对着全班几十双呆滞眼神，咬牙依族规任命你为本届班头——他这些天暗中派人盯着你日常行踪，反倒阴差阳错替你攒下了一纸无可挑剔的族内证词。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '贾富',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          fx: 'shake',
          text: '班头绶带尚未捂热，家主阁大门便被沉重威压推开。四转大商贾富未曾落座，满堂三转家老亦无一人敢坐。他面色如铁，声震宗祠：“古月兄！舍弟贾金生昨夜凭空失踪，商队里最后与他因酒虫起过冲突的，正是贵族少年古月方源！今日若不给个交代，贾氏商队断难善罢甘休！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '古月博端坐主位，心底早已打定算盘——若真是丙等方源所为，交出去消弭祸端毫不心疼；即便真是甲等方正干的，也得推到方源头上。他面上却露出慈祥笑意，温声望向堂下：“方源，不必紧张。你可知道贾金生的消息么？”',
          microChoices: [
            {
              title: '一掀眼皮，语声平静反问：“贾金生是谁？”',
              desc: '',
              effect: { wall: 5, flag: 'deadpan_who_is_jia' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '话音刚落，贾富身旁的赌石女蛊师骤然尖声叫破：“他撒谎！他在我们赌坊买了六块紫金石，第五块开出了癞土蛤蟆，正是贾公子出五百石买下的！”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '你神色不变，慢条斯理接话：“原来那位阔绰的公子便叫贾金生。我只知银货两讫，顺手买了第六块紫金石便回寨潜修，哪记得买家尊姓大名？”',
                },
              ],
            },
            {
              title: '直接亮出第六块紫金石残壳与学堂证词，先封死酒虫来路',
              desc: '',
              effect: { merit: 6, flag: 'presented_sixth_stone' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“学生那日买回第六块紫金石，解出酒虫后便闭门苦冲一转中阶。学堂家老派人日夜盯着我，行踪清白，何曾私见过贾公子？”',
                },
                {
                  speaker: 'right',
                  speakerName: '古月博',
                  text: '古月博顺势颔首，学堂家老亦硬着头皮出列作证；唯独贾富双目冷如刀锋，缓缓抬起右袖。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '贾富',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          ritual: 'bamboo_gentleman',
          text: '贾富袖中取出半解原石当众剖开，青玉为躯、白华覆体的奇蛊骤现！满堂家老失声惊呼：“四转至诚测谎蛊——竹君子！”此蛊以真诚为食，入空窍听心念，凡吐假话便当场变色。贾富冷目如刀：“将它收入空窍，答我三问！”——三轮攻心盘问已至，须一面滴水不漏应答，一面微泄六转蝉息稳住碧绿带！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          fx: 'flash',
          text: '三问落定，你从容催动真元将四转竹君子吐落掌心——在满堂数十双眼睛注视下，青玉竹节通体依旧碧绿如初、分毫未变！众家老齐齐长舒一口气，古月博顺势沉声压案：“竹君子至诚无欺、寸色未改，贾老弟，这回可还我古月族人一个清白了？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'left',
          speakerName: '贾富',
          left: CAST.jiafu,
          right: null,
          text: '贾富面色缓和，拱手赔罪后收起耗尽元气、注定将死的四转竹君子，干净利落带队离开。行至长廊拐角，随行心腹犹自不甘低问为何白白折损至宝，贾富却望着夜雨轻笑摇头：“真凶究竟是谁，眼下重要么？不管父亲是相信也好、怀疑也罢，我冒着围攻风险坐都不坐、连四转竹君子都用了——我已经表明了‘态度’。”',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_wisdom_strength_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 人祖传',
          left: null,
          right: null,
          text: '《人祖传》里说，人祖收起规与矩，力量与智慧离他而去，只余下态度、相信与怀疑留在身畔。你毫发无伤走出家主阁，清冷山风迎面扑来——不管三转四转，只要摸透了上位者的欲望与体面，坐镇堂上的大人物，也不过是牵在丝线上的猴子。',
        },
      ],
      finalPrompt: '竹君子通体澄绿，贾富已收回威压准备告辞；公堂之上，只差你最后一句落子收尾。',
      choices: [
        {
          title: '拱手恭送四转贾富，滴水不漏洗尽全部嫌疑',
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
              speaker: 'right',
              speakerName: '贾富',
              left: CAST.fy_calm,
              right: CAST.jiafu,
              text: '贾富深深看了你一眼，携护卫大步离去：“此番唐突了古月小友。只是我弟失踪绝非小事，回族禀明家主之后，来日自有水落石出之时。”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: null,
              text: '就算贾家日后请动山外大人物，那也是大狼潮之后的事了。眼下我赢下了整整一年的清静光阴，该去打破花酒洞里那面红壁了。',
            },
          ],
          verdict: '蝉息慑四转竹君子，滴水不漏洗尽嫌疑。第一篇《魔头初立》封卷，宿命暗线与花酒二层秘境悄然敞开。',
        },
        {
          title: '索性掀翻公堂、催动月光蛊强行硬突四转贾富',
          desc: '',
          seal: '偏锋',
          whatIfEnd: 'whatif_defy_jiafu',
          effect: { whatIfEnd: 'whatif_defy_jiafu' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '你骤然发难，青色月刃直劈案前！四转大商贾富与族长古月博同时脸色一寒，黄金真元如山倾压而下，瞬间封死了宗祠每一寸生路。',
            },
          ],
          verdict: '羽翼未丰而硬撞四转巨头，终成偏锋死局。',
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
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 蛊室与槐树院',
          left: CAST.fy_calm,
          right: CAST.fz_proud,
          text: '学堂蛊室再度开放挑选第二只蛊。你在木架间走了一圈，果然不见珍稀的玉皮蛊，便不紧不慢挑走专助月光蛊增幅威能的小光蛊。而就在同一夜，族长古月博于月下槐树院悄悄召见古月方正，将一只弥足珍贵的一转玉皮蛊私赐予他。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 首朵地藏花',
          left: CAST.fy_stealth,
          right: null,
          fx: 'shake',
          text: '你并不在意族长偏心。深夜潜回瀑布山缝，你一拳轰碎那面赤红影壁——石粉簌簌坠落，壁后赫然现出一条斜向下延伸的幽深甬道！甬道尽头开着第一朵枯萎地藏花，花蕊中正卧着一只市价高达六百元石、能为肉身永久刻印一猪之力的一转力道奇蛊白豕蛊！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 人死如猪死',
          left: CAST.fy_blood,
          right: null,
          text: '白豕蛊食量惊人，每五日便须吞食一整头成年野猪之肉。你上山猎猪时撞见老猎户王老汉之子王二带人抢食——王二仗着一身悍勇箭术弯弓相向，被你冷漠斩杀；为防漏风，你索性下山灭了王老汉一家。月色下你拭净指尖血水：在死面前，人的命与猪的命，并无高下。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_stealth,
          right: CAST.wangda,
          text: '数日后你在荒林树冠间发现一座隐蔽小树屋，木墙上钉着一张炭笔肖像，画的正是你的面容，地图上还画满暗红追踪圆圈！你迅速想起猎户临死前的漏口——王家三年前上山“失踪”的大儿子王大根本没死，反而走了狗屎运成了二转毒道魔修，揣着二转剧毒爱别离与幽影随行蛊潜回来寻仇了！',
          microChoices: [
            {
              title: '借孪生相貌设局避开高危径道，放任王大错认古月方正',
              desc: '',
              effect: { stones: 25, infamy: 8, flag: 'wangda_baited_fz' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '王大从未见过你的真容，只凭模糊画像认脸。你刻意收起一切特异衣饰，连续数日换道而行——果不其然，满腔仇恨的王大在林间撞上了落单的古月方正！',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '暗中护卫甲等天才的古月叟等二转护卫闻变暴起，闪光蛊破开幽影随行，当场将发狂扑杀的王大围杀毙命。无人认得这具左脚缺了三根脚趾、穿着定制短截草鞋的无名毒修尸体，族人草草装棺入殓。',
                },
              ],
            },
            {
              title: '记清树屋方位与王大毒蛊破绽，准备亲手在荒林截杀断根',
              desc: '',
              effect: { wall: 6, infamy: 4, flag: 'wangda_tracked_self' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '王大仅有剧毒爱别离与潜行用的幽影随行蛊，空窍里竟连一只正经防蛊都没有。趁他尚在暗处踩点，倒是一份送上门的毒道战利品。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '你细细记下草地上那串左脚微跛、缺了三趾的浅淡鞋印，转身沉入林雾。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_flower_wine_cavern_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 推圆石得玉皮',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '待白豕蛊彻底替你刻印圆满一猪之力，你重返花酒二层，双手抵住堵在斜向上甬道的巨型球形圆石！汗珠顺着脊背狂涌，肩背与双腿死死顶住回滚死力，一步、两步……圆石终于轰然滚入凹槽，第二密室轰然洞开——第二朵地藏花中，静静卧着你苦寻许久的一转防御奇蛊玉皮蛊！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: null,
          text: '玉皮蛊每十日须食二两玉石，正好以密室后方三十亩地下石林里玉眼石猴眼眶中的玉珠饲喂！如今攻有月光配小光、力有白豕一猪之力、防有玉皮，修为亦已稳稳推至一转巅峰。',
        },
      ],
      finalPrompt: '年末考核已近在眼前。离开二层秘境前，你要先清哪一处猎场补足战备？',
      choices: [
        {
          title: '先扫野猪林清剿猎手王二余党，备足白豕蛊精肉',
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
              text: '荒林寒风卷起落叶，野猪低吼与箭矢破空声同时响起。你踏步前冲，筋骨间隐隐回荡着沉厚白豕虚力。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '白豕与玉皮皆已到手，接下来便是年末大考的演武台了。',
            },
          ],
          verdict: '破壁推石，白豕与玉皮齐聚空窍。一转巅峰的獠牙已藏入袖中。',
        },
        {
          title: '直入三十亩地下石林，猎杀玉眼石猴群挖取玉珠',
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
              text: '晦暗红光照着倒悬石柱，数十双泛着冷硬玉光的猴眼在阴影里齐齐睁开。你反手催动玉皮蛊，淡绿玉光覆满双臂。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '拿这些石猴练练身手，正好试试白豕之力配玉皮的滋味。',
            },
          ],
          verdict: '石林砺锋，玉珠满囊。你带着圆满一猪之力迈向年末大考。',
        },
        {
          title: '夜蹲荒林树屋，亲手截杀潜伏寻仇的二转毒修王大',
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
              text: '暗紫毒雾骤然炸开！树梢扑下的枯瘦男子十指漆黑如钩，嘶吼着你的名字：“古月方源！拿命偿我爹和二弟的血债！”',
            },
            {
              speaker: 'narrator',
              speakerName: '旁白',
              right: CAST.wangda,
              text: '你神色不动，一记重脚先扫他左足旧伤——那只缺了三根脚趾的短截草鞋在腐叶上猛地一滑！',
            },
          ],
          verdict: '荒林暗战毒手王大。无论由谁毙命，那双左脚断趾草鞋终将埋下日后追查的引线。',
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
          right: CAST.fz_hard,
          text: '冬风凛冽，年末考核如期而至。测修石台前，你平平静静测出一转巅峰，台下漠北与赤城嗤笑摇头：“酒虫精炼不了二转真元，丙等终究止步于此了。”下一刻，女蛊师盯着古月方正惊呼出声：“古月方正——二转初阶！！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 甲等沸腾',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '满场沸腾！高台之上，古月博抚须开怀大笑，家老们纷纷赞叹甲等天骄果然一飞冲天。方正顶着全族期盼的目光，一路凭赤铁真元横扫漠北、赤城等全部强敌，终于站在了擂台正中，抬头望向最后一战的对手——他的亲哥哥。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          fx: 'flash',
          text: '开战不过数合，你抢先突进逼得他险象环生，他却在满场呐喊中猛地咬牙站起！一层晶莹璀璨的翠绿玉光骤然覆满他全身——正是古月博月下私赐的玉皮蛊！少年双目燃烧着滚烫斗志，嘶声大喊：“我站起来了！哥哥，我要击败你！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 观战席',
          left: CAST.fy_calm,
          right: CAST.qingshu,
          text: '台下诸脉前辈纷纷摇头浅笑。古月青书轻声评点：“方正已是二转初阶，又有玉皮蛊护身；纵使方源以小光蛊增幅月刃也破不开这层玉甲，比拼真元更是必败。这一战之后，方正便真正崛起了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_blood,
          right: CAST.fz_hard,
          text: '四周全是给弟弟助威的声浪。你站在寒风里，面色平静得像在看一场与己无关的戏。你没有放月刃，只是缓缓举起右拳，把右臂拉成一张满弦硬弓：“弟弟……想要击败我，你还差得远呢。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血拳碎玉',
          left: CAST.fy_blood,
          right: CAST.fz_hard,
          fx: 'shake',
          text: '一拳呼啸砸落！白豕一猪之力硬生生轰在翠绿玉光上，沉闷巨响震得全场欢呼戛然而止！反震力撕裂了你的指节皮肉，你却连眉峰都不曾皱一下，迈步贴身、左拳斜向上轰然再砸——鲜血与碎裂的翠绿玉光一齐四溅！',
          microChoices: [
            {
              title: '硬扛双拳见骨剧痛，紧盯方正动摇的眼神继续逼压',
              desc: '',
              effect: { startShieldBonus: 80, flag: 'exam_cold_pressure' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月方正',
                  text: '“不……不可能！你明明只是一转巅峰，为什么赤手空拳能打碎我的玉皮？！”方正踉跄后退，胸口憋得发慌。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '血滴顺着破烂的指骨滴答砸在青石台上，你一言不发，再度踏前一步。',
                },
              ],
            },
            {
              title: '借族学演武之威先压垮他的斗志，再一举击溃玉皮防线',
              desc: '',
              effect: { wall: 6, flag: 'exam_crushed_will' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“靠别人捧出来的热血，挨上两拳便散了。”你声线低冷，字字如冰水浇头。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '高台上的古月博猛地攥紧扶手，全场三百余名族人竟无一人敢再高声呐喊。',
                },
              ],
            },
          ],
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_wisdom_strength_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 态度是心的面具',
          left: null,
          right: null,
          text: '高台下无数道目光瞬间从期盼化作惊骇与冷意。你笔直站在擂台中央，垂下血肉模糊、几乎露出惨白指骨的双拳，迎着漫天风雪与全族错愕的脸，轻轻说出一句：“抱歉，让你们失望了。”',
        },
      ],
      finalPrompt: '二转初阶的古月方正已披满玉光冲来——这一场以一转巅峰迎战二转初阶的年末终战，由你亲手落锤。',
      choices: [
        {
          title: '以一转巅峰之躯硬撼二转方正，双拳轰碎他的玉皮蛊',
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
              speaker: 'narrator',
              speakerName: '旁白',
              text: '最后一道碎玉脆响划破死寂的演武坪。古月方正仰头倒地、彻底昏死过去；你站在满台血滴里，发梢在冬风中轻轻晃动。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '夺了年末考核头名、拿下一百元石，也该从学堂毕业了。接下来第一步——闭关破入二转，把父母留下的家产从舅父古月冻土手里连本带利拿回来。',
            },
          ],
          verdict: '一转巅峰血拳碎玉，二转甲等昏死全场。一句“抱歉，让你们失望了”响彻青茅。',
        },
        {
          title: '趁方正玉皮碎裂昏死，就在高台眼皮底下补拳绝杀',
          desc: '',
          seal: '绝脉',
          whatIfEnd: 'whatif_kill_fangzheng',
          effect: { whatIfEnd: 'whatif_kill_fangzheng' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '血手落向昏死胞弟的咽喉。高台之上，古月博与三名三转家老的怒喝几乎与黄金真元同时轰然劈落！',
            },
          ],
          verdict: '众目睽睽下绝杀甲等希望，触发四转雷霆格杀。',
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
          text: '从学堂毕业后，你被舅父古月冻土暗中安插进古月角三小组，受尽下马威与排挤。你懒得与跳梁小丑纠缠，贴出一张闭关请假条，独居租赁小屋三天三夜不眠不休——借酒虫提纯与元石死磕，终于在空窍晶壁碎裂的轰鸣里，正式破入二转初阶赤铁真元！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_refinement_backlash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 孤注一掷炼白玉',
          left: null,
          right: null,
          fx: 'flash',
          text: '刚破二转，你立刻脱组向内务堂申请分家，夺回父母遗产。古月冻土行贿内务堂，强塞给你最凶险的采集蜜酒分家任务！绝境之下，你孤注一掷以白豕蛊、玉皮蛊与野猪王雪獠牙开炉合炼——万幸成蛊，二转防御奇蛊白玉蛊横空出世！',
        },
        {
          lens: 'stage',
          bg: BG_RAIN_ROOM,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.dongtu,
          text: '你提着任务凭证踏进旧院，贪婪舅母仍在撒泼阻拦、企图用旧账与亲情扣下父母留下的青竹酒肆与竹楼。你只冷冷抛出一句“老太婆，你太嫩了！”，逐条甩出族律与内务堂印信，逼得古月冻土脸色铁青，只能眼睁睁吐出酒肆、竹楼与那盆珍贵的九叶生机草！',
          microChoices: [
            {
              title: '趁胜追击，逼古月冻土把历年私吞的租息也一并结清',
              desc: '',
              effect: { stones: 65, infamy: 4, flag: 'squeezed_dongtu' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '古月冻土气得额角青筋直跳，却慑于你如今二转修为与族律铁证，咬着牙又点出一袋元石拍在案上。',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '你当面清点完最后一块元石，揣入怀中：“舅父放心，往后还有一笔更大的买卖要找您商量。”',
                },
              ],
            },
            {
              title: '见好就收只拿实产契书，留着舅父的贪念作日后接盘钩子',
              desc: '',
              effect: { stones: 40, merit: 10, flag: 'baited_dongtu_buyout' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月冻土',
                  text: '古月冻土暗松一口气，皮笑肉不笑地嘀咕：“哼，一介少年郎哪懂经营酒肆，早晚还得求到我门下。”',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '大狼潮一到，整座山寨的房产酒铺都会贬成废柴。留着你这份自信，才好高价卖给你。',
                },
              ],
            },
          ],
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_tavern_boar_clue_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 酒肆恶客',
          left: null,
          right: null,
          text: '接手青竹酒肆后，你又以月光蛊合炼出二转月芒蛊。这日正午酒客满座，二转恶客古月蛮石大摇大摆踹门而入，一脚踩上酒桌故意挑衅砸场，满堂酒客噤若寒蝉，等着看你这新晋二转如何退让赔笑。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_academy_martial_courtyard_v01.png`,
          speaker: 'right',
          speakerName: '古月蛮石',
          left: CAST.fy_blood,
          right: CAST.manshi,
          fx: 'shake',
          text: '你连半句废话都没有，抬手便是一道狠辣刁钻的倾斜月芒直削面门！蛮石措手不及仰翻摔落方桌，怒吼着起身反扑，却在撞上你那双幽深、冰冷、漠视生死如视草芥的漆黑眸子时骤然僵住，魂飞魄散地嘶喊出声：“那、那双眼睛！！和白家寨那个疯子一模一样！！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_caravan_camp_night_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 树屋拍卖',
          left: CAST.fy_calm,
          right: CAST.jiafu,
          text: '酒肆立威不过数日，四转贾富率商队重返青茅，于大树屋召开盛大拍卖会。你洞悉十年大狼潮即将倾覆三寨，当机立断将青竹酒肆与竹楼高价变卖给贪心的古月冻土套现巨款——元石不过身外物！你在树屋豪掷千金，将能叠加双猪之力的黑豕蛊、第二只酒虫与专破二转的赤铁舍利蛊尽数收入囊中！',
        },
      ],
      finalPrompt: '酒肆桌椅翻倒，二转恶客古月蛮石正咬牙反扑；先拿他立下二转凶威，再变产赴拍卖席。',
      choices: [
        {
          title: '一言不发抢攻压制，以冷眸与月芒震破古月蛮石胆魄',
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
              text: '蛮石连滚带爬撞开酒肆大门逃入长街，临逃前惊恐回头，再也不敢直视你的眼睛。满堂酒客鸦雀无声。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              left: CAST.fy_calm,
              right: null,
              text: '黑豕与白豕合成双猪之力，白玉蛊护身，赤铁舍利在手。是时候重返地下石林，去取那头百兽王级玉眼石猴王的性命了。',
            },
          ],
          verdict: '破入二转，白玉分家，冷眸震退蛮石。高位变产拍得黑豕与赤铁舍利，底蕴大成。',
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
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 中央石柱',
          left: CAST.fy_blood,
          right: null,
          text: '吞服二转赤铁舍利蛊直冲二转中阶后，你顶着白玉光甲、身负黑白双猪之力，孤身杀至地下石林最深处。那根五十人合抱不过来的中央巨型石柱之下，盘踞着统御数百石猴、能隐去身形的百兽王——隐身玉眼石猴王！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_bamboo_path_moonlight_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 吞江蟾与四味酒虫',
          left: CAST.fy_calm,
          right: null,
          text: '石林外亦暗流涌动。一只顺黄龙江支流迷路的五转吞江蟾堵在山脚河道呼呼大睡，引得古月家老束手无策；你冷静借势设局引走巨蟾，顺手赚得稀缺苦贝酒，随即凑齐酸甜苦辣四种美酒与两只酒虫，一举合炼成二转四味酒虫！',
        },
        {
          lens: 'tableau',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 会盟坡',
          left: null,
          right: null,
          text: '不久，青茅三寨照例在会盟坡集会较技。石楼之上三族族长与实权家老齐聚，遥想三年前白家白凝冰便是于此处当众邀战扬名。今日熊家壮汉熊力越众而出，遥遥指向你大声挑战——全坡数百双眼睛齐刷刷望了过来。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_calm,
          right: CAST.elder,
          text: '你扫了一眼气势汹汹的熊力，心里把真元消耗与虚名盈亏一息算尽，神色不变地吐出五个字：“哦，那我认输。”整个会盟坡先是死寂，随即爆发出山呼海啸的哄笑与古月族人的破口大骂。你背手转身走下土坡——天地我在独行，何须蠢人理解？',
          microChoices: [
            {
              title: '无视身后族人咒骂，顺路去暗坊买齐合炼隐鳞的鱼鳞蛊',
              desc: '',
              effect: { stones: -15, addItem: 'stealth_stone', flag: 'prepared_stealth_scales' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '待拿到隐身猴王身上的隐石蛊，再按前世两百年后才问世的秘方与鱼鳞蛊合炼，二转隐匿奇蛊隐鳞蛊便能提前两百年握在我手里。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '山风吹散身后喧闹的嘲弄，你的脚步半步未乱。',
                },
              ],
            },
            {
              title: '冷眼记下熊力身旁那名阴沉熊家蛊师的影道气息',
              desc: '',
              effect: { wall: 6, flag: 'noticed_xiong_jiang' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '熊力不过一介莽夫，他身旁那个默不作声的熊姜藏着尸道与影道偏门蛊，狼潮将至，野外若撞见须留三分防备。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '你收起目光，头也不回地离开会盟坡。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 花酒三层金蜈洞',
          left: CAST.fy_stealth,
          right: null,
          fx: 'shake',
          text: '穿过石林暗门踏入花酒三层秘境，你自第三朵地藏花取出二转侦察奇蛊地听肉耳草，面不改色自割右耳将之种入肉皮，以参须饲喂、聆听三百步地下动静！只听前方洞窟深处传来刺耳金属摩擦声——竟盘踞着一只长逾一丈、双排银齿如锯的野生三转凶虫锯齿金蜈！二转修为绝非其敌，你果断记下洞位，暂退蓄力。',
        },
      ],
      finalPrompt: '中央石柱阴影晃动，隐身百兽王玉眼石猴王已无声扑来——斩下它，夺取隐石蛊！',
      choices: [
        {
          title: '凭双猪之力与白玉光甲死战隐身玉眼石猴王',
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
              text: '石屑纷飞！白玉护体硬接隐身利爪，双猪重拳轰碎石猴王头骨——一只泛着幽暗石纹的隐石蛊自猴王尸骸缓缓浮出，与鱼鳞蛊合炼终成二转隐鳞蛊！',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '严冬不肃杀，何以见阳春。隐鳞、白玉、四味酒虫、地听肉耳草俱备——狼潮将至，风雪要来了。',
            },
          ],
          verdict: '石林斩猴王，会盟坡弃虚名。四味酒虫与隐鳞蛊俱成，三层金蜈洞已锁定。',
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
          text: '狼嚎渐渐漫过青茅山脊。大狼潮爆发前夕，三寨巡查小组在荒林频频遭遇狂躁的豪电狼群。这日阴云低垂，你的地听肉耳草忽听前方山坳杀声震天——熊力、熊姜小组正与一名白袍银发蓝眸的少年在狼尸之间死斗！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 北冥冰魄',
          left: CAST.fy_stealth,
          right: CAST.bai,
          fx: 'flash',
          text: '白家第一奇才白凝冰手提冰刃立于尸堆之上，蓝眸清亮得近乎疯癫。剑光起落间，方才在会盟坡耀武扬威的熊力连三息都没撑过便被冻毙当场！森冷寒潮自他空窍失控溢散——他竟不是寻常甲等九成九，而是人祖十绝体中注定自爆早夭的北冥冰魄体！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_blood,
          right: CAST.bai,
          text: '为延缓十绝大限，白凝冰长期以蛊强行把三转白银真元压制稀释为二转赤铁。此刻他斜睨树荫里走出的你，蓝眸闪过一抹兴味：“古月方源？那个在会盟坡干脆认输的家伙？怎么，也想趁本少压着修为，来帮熊家拾便宜？”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 影之殇',
          left: CAST.fy_blood,
          right: CAST.bai,
          fx: 'shake',
          text: '濒死的熊家蛊师熊姜眼看逃生无望，猛地催动游僵蛊与偏门反噬奇蛊影殇蛊锁住白凝冰影子——只要熊姜受伤，白凝冰便须同步承受十分之一反伤！电光石火间，你非但没去硬碰白凝冰，反而暴起一记月芒狠劈熊姜，借影殇反伤震得白凝冰闷哼吐血！',
          microChoices: [
            {
              title: '趁白凝冰遭影殇反噬、二转压制失衡，提刃一路反追压向古月防线',
              desc: '',
              effect: { stones: 35, infamy: 6, flag: 'chased_bai_wild' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '林间奇观骤现——向来横行青茅的白家绝世天才白凝冰，竟被一名二转古月蛊师追得衣衫破损、狼狈穿林，直直逼到了古月主力巡防队眼前！',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  right: CAST.bai_fury,
                  text: '前有古月青书堵截、后有你的月芒与狼群围合，白凝冰发出一声痛快大笑，竟悍然引爆右臂霜妖蛊、自断右臂破局，彻底撤去压制——三转雪银真元轰然爆发！',
                },
              ],
            },
            {
              title: '冷静算准白凝冰解封三转的刹那，把战场干净留给赶来的古月青书',
              desc: '',
              effect: { wall: 6, flag: 'left_bai_to_qingshu' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '二转尚可借影殇戏耍他，一旦北冥冰魄解封三转，留下拼命便只有死路。把舞台让给爱讲家族牺牲的正道英雄吧。',
                },
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  right: CAST.bai_fury,
                  text: '冰爆掀翻巨木，独臂白凝冰沐血而立，寒气瞬间冻结十丈荒林：“哈哈哈哈！这才像样！这才够精彩！”',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 正道楷模',
          left: CAST.qingshu,
          right: CAST.bai_fury,
          text: '你隐入隐鳞薄雾悄然退至高坡。林中，古月一族的正道楷模古月青书看着满地族人与解封三转的独臂白凝冰，明知此战必死，却没有退后半步。他温润的眉眼燃起决绝之火，毅然催动三转燃命奇蛊木魅蛊！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_qingshu_wood_charm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 枯木殉族',
          left: null,
          right: null,
          fx: 'flash',
          text: '漫天青翠藤蔓与千丈冰刃轰然对撞！木魅蛊疯狂汲取青书全身血肉精元，化作生机与冰霜交织的惨烈绝唱。他硬生生拼得三转白凝冰重伤暂退，自己却在霜风散尽时彻底油尽灯枯，身躯化作一株巍然挺立的枯木——牺牲常在，而你只冷眼看着林间散落的狼尸与熊姜遗蛊。',
        },
      ],
      finalPrompt: '山坳混战硝烟未散，濒死发狂的熊姜与豪电狼群正拦在退路之间。',
      choices: [
        {
          title: '反手斩绝熊姜与围拢狼群，夺取二转反噬奇蛊影殇蛊',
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
              text: '熊姜倒在泥血之中，影殇蛊落入你掌心。远处荒林里，那株由古月青书所化的枯木在寒风中静静矗立，而白家寨方向已升起彻骨冰云。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '北冥冰魄体已彻底解封，真正吞没青茅三寨的十年大狼潮，明天便会压到古月寨墙之下。二转不够活命了——我必须晋升三转。',
            },
          ],
          verdict: '影殇逼退白凝冰断臂解封，古月青书木魅殉族。北冥冰魄真相浮出水面。',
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
          text: '漆黑雷云低低压在青茅山顶。成千上万头豪电狼与狂电狼如铁灰色潮水撞向竹木寨墙，血肉与电光在暴雨里不断炸开。三大家族陷入生死存亡之际，家族里人人都在呼喊牺牲与大义——唯独你在混乱中冷静算清了自己破三转的最后一步。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_refinement_backlash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 人兽葬生',
          left: null,
          right: null,
          fx: 'flash',
          text: '阴冷山洞里，你冷漠看着被黑熊吞噬的药脉少女古月药乐，心中浮过前世一句古偈：“无我相、无人相、无众生相、无寿者相，红粉骷髅，白骨皮肉！”血光冲天，魔蛊人兽葬生蛊炼成——它硬生生替你冲破二转巅峰铁壁，空窍绽出三转雪银真元（资质微跌一分至四成三）！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          text: '危急存亡关头，你顶着三转白银真元公然踏进议事堂，震得满堂家老目瞪口呆！古月博强压复杂心绪，依族规当场宣令：“既已晋升三转，便册封古月家老，准入族库任选一蛊！”你直入族库选走三转雷翼蛊，随即合炼三转天蓬蛊与血月蛊！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_underground_stone_forest_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 收金蜈夺宝莲',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '三转神通齐备，你重返花酒三层金蜈洞！以天蓬蛊白光虚甲硬抗疯狂绞转的双排银齿，再泄六转春秋蝉残息震慑虫王，将野生三转锯齿金蜈生生收服！掘穿洞窟最深处，一朵由花酒行者耗尽古月天然元泉炼就的“移动元泉”——三转天元宝莲赫然静浮泉心！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 雷冠头狼与狡电狈',
          left: CAST.fy_blood,
          right: null,
          text: '重返血火交织的寨外前线，万兽王级雷冠头狼在雷雨中仰天长嚎，狼群后方更隐伏着阴险狡诈的狡电狈指挥围猎。竹墙摇摇欲坠，古月方正手持残刃在泥雨里咬牙砍狼、浑身染血；而另一侧断崖边，独臂白凝冰正提着霜雪冰刃微笑望来。',
          microChoices: [
            {
              title: '顺手挥出一道血月刃，斩断扑向方正后心的狂电狼',
              desc: '',
              effect: { merit: 18, flag: 'wolf_helped_fz' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月方正',
                  right: CAST.fz_hard,
                  text: '电狼毙命溅起半身血雨，方正猛地回头看见雨中黑袍猎猎的你，嘴唇动了动，复杂地喊了半声：“哥……”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  right: CAST.fz_hard,
                  text: '你头也不回，只掠过墙头：“别死太早，甲等族人抵得上一笔军功。”',
                },
              ],
            },
            {
              title: '冷眼掠过墙头直扑肥厚战利品，半点不管方正死活',
              desc: '',
              effect: { stones: 45, infamy: 6, flag: 'wolf_ignored_fz' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '方正滚地避过狼爪、被身旁族人险险拉回墙内，抬头时只看见你振开幽蓝雷翼掠入雨幕的冷漠背影。',
                },
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '狼潮里我帮谁，都只是在帮我自己。',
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
          text: '乱军之中，独臂三转白凝冰纵身拦在石坡前，蓝眸炽亮得吓人：“古月方源！断我一臂之后，你居然这么快也晋升了三转——来吧，让本少看看你右臂缠着的那条金蜈，能不能绞碎本少的冰刃！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_wolf_tide_storm_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血滴子异象',
          left: CAST.fy_blood,
          right: CAST.bai_fury,
          text: '雷翼疾闪、天蓬护体、锯齿金蜈双排银齿在暴雨里发出令人牙酸的狂转啸音——你竟以三转初阶正面压得独臂白凝冰冰刃连崩！就在双方战至白热之际，古月山寨上空骤然升起一缕令人心悸的五转魔气异象，血色微光在厚重雷云深处隐隐跳动！',
        },
      ],
      finalPrompt: '三转初成，雷翼、天蓬、血月俱备。此刻三路凶险尽在眼前，你先挥刃斩向哪一处？',
      choices: [
        {
          title: '先闯花酒三层金蜈洞，硬抗天蓬收服野生三转锯齿金蜈夺宝莲',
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
              text: '白光虚甲硬顶银齿火花，六转蝉息一泄，一丈长的锯齿金蜈轰然伏首缠上你的右臂；泉底三转天元宝莲随之落入空窍。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '既有移动元泉天元宝莲，又有金蜈血月雷翼——就算山外来了大人物，我也多出了几分周旋底气。',
            },
          ],
          verdict: '强破三转晋家老，降服锯齿金蜈夺天元宝莲。风暴眼前的棋局已至终盘。',
        },
        {
          title: '直捣狼潮血窟，正面斩杀万兽王雷冠头狼立功销案',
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
              text: '幽蓝雷弧撕裂雨幕，万兽王雷冠头狼咆哮扑来！你振起雷翼迎头压上，血月与白银真元齐鸣！',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '斩了雷冠头狼，既能震慑全寨，也能把族内旧账一笔勾销。',
            },
          ],
          verdict: '血战万兽王雷冠头狼，力挽狼潮狂澜。',
        },
        {
          title: '踏上狼潮孤崖，挥锯齿金蜈与独臂三转白凝冰正面二战',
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
              text: '“好个古月方源！”白凝冰独臂连凝新刃，冰屑与金蜈火花漫天飞溅，“能把本少逼退半步，青茅山里你是头一个！”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '二战足以摸清你三转冰刃的火候。但真正的好戏，还在后面。',
            },
          ],
          verdict: '狼潮孤崖二战白凝冰，以三转初阶力压独臂十绝奇才。',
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
          speakerName: '旁白 · 五转神捕降临',
          left: CAST.fy_calm,
          right: CAST.tie,
          text: '狼潮最危急之际，一辆玄铁黑帘马车碾过尸山驶入青茅古道。车帘低垂，黑幕后只传出两声压抑的闷咳——车内端坐的正是南疆第一神捕、身负无法治愈重伤却威震五转的铁血冷！他隔空弹指便斩退狡电狈、救下古月与白家两位族长，随行踏下马车的，则是戴着青铜面具的十七岁爱女铁若男。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 敲诈漠尘',
          left: CAST.fy_calm,
          right: CAST.mochen_elder,
          text: '山雨欲来，古月各脉人心惶惶。你趁机找上门去，挟三转家老筹码与漠脉势微软肋，当面狠狠敲诈了漠北的亲爷爷古月漠尘一笔——硬生生榨出大笔元石与专疗锯齿金蜈折断银齿的二转生铁蛊！老家老气得险些吐血，却只能咬牙乖乖掏钱买平安。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie,
          fx: 'shake',
          text: '翌日议事堂气氛骤凝。铁若男违父嘱催动直觉蛊，先命人撬开昔年刺杀方正那名毒修的棺木，冷然举起一双草鞋：“此鞋编织紧凑、左脚齐根短去一截，正合死者左脚缺三趾的旧伤——他是本地猎户王老汉的长子王大！古月方源，你灭人满门引来复仇，还害得亲弟弟险些替你送命！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          text: '不待你开口，少女眸光灼亮，步步紧逼：“再查贾金生失踪案！你当初一转初阶区区四成四丙等真元，根本不足以连解五块紫金石；可你偏偏在前几日独购山寨青竹酒，正合酒虫食性！贾金生正是死在你的秘洞里！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月方正',
          left: CAST.fy_calm,
          right: CAST.fz_hard,
          fx: 'shake',
          text: '一字一句像重锤砸碎了全堂体面。站在侧首的古月方正脸色惨白如纸，浑身发抖地盯着你，几乎崩碎了所有坚持与幻想，撕裂般嘶喊出来：“王大当年刺杀的是我……是因为你？！哥哥，你怎么能这样对我？！”',
          microChoices: [
            {
              title: '连眼皮都不抬，冷冷反问铁若男“既是推论，实证何在”',
              desc: '',
              effect: { wall: 6, flag: 'mocked_tie_proof' },
              replyBeats: [
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“直觉蛊只能给方向，定不了罪。贾富当年携竹君子当堂验过，通体碧绿；你空口白牙拿几句臆测，便想在古月议事堂拿一名三转家老？”',
                },
                {
                  speaker: 'right',
                  speakerName: '铁若男',
                  right: CAST.tie_unmask,
                  text: '铁若男眉心一跳，咬牙冷喝：“好！你要实证，我便调阅当年开窍大典的留影存声蛊！我倒要看看，你从头到尾究竟藏了什么天大秘密！”',
                },
              ],
            },
            {
              title: '余光扫过暴怒震颤的方正，稳坐不动任凭少女把案子往深处查',
              desc: '',
              effect: { stones: 30, flag: 'watched_tie_trap' },
              replyBeats: [
                {
                  speaker: 'inner',
                  speakerName: '古月方源',
                  text: '越是聪明的侦探，越容易相信自己推导出来的唯一答案。我五百年重生之事天地难测，她再查下去，只会把自己拐进死胡同。',
                },
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  right: CAST.tie_unmask,
                  text: '铁若男收起佩剑，沉声请古月博取出当年开窍大典封存的留影存声蛊影像。',
                },
              ],
            },
          ],
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_awakening_cavern_v01.png`,
          speaker: 'right',
          speakerName: '铁若男',
          left: CAST.fy_calm,
          right: CAST.tie_unmask,
          fx: 'flash',
          text: '画壁光影浮现——当年花海之中，面对甲等胞弟横空出世与自己跌落丙等，十五岁的古月方源脸上竟连一丝一毫的起伏都没有，平静得像个看客！铁若男盯着画面骤然色变，转头郑重望向古月博：“古月族长，你可记得《人祖传》人祖十子——大子太日阳莽，二女古月阴荒？！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_guyue_ancestral_hall_v01.png`,
          speaker: 'right',
          speakerName: '古月博',
          left: CAST.fy_calm,
          right: CAST.guyue_bo,
          fx: 'shake',
          text: '阴差阳错，封神反转！铁若男绝不可能猜到五百年重生，竟把你的绝对冷静与逆天修行速度，硬生生推理成了隐瞒资质的十绝天资——古月阴荒体！古月博听闻“古月阴荒”四字浑身剧震，瞬间想起古月初代秘传祖训，脸色陡沉，当场翻脸挡在你身前：“铁小姐！此乃古月氏最高机密，今日谁也不准动古月方源一根寒毛！”',
        },
      ],
      finalPrompt: '铁若男错判你为古月阴荒十绝体，反令古月博死保于你；玄铁马车外，五转铁血冷已感应到地底异动。',
      choices: [
        {
          title: '顺水推舟借古月博威势抽身，备齐生铁蛊潜赴地下元泉',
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
              speaker: 'right',
              speakerName: '铁若男',
              right: CAST.tie_unmask,
              text: '铁若男紧握玄铁剑柄、怒极却不敢在古月议事堂与四转族长硬拼，只得退回马车。黑帘后，铁血冷低沉的声音缓缓响起：“若男，古月宗祠地底……有比贾金生案可怕百倍的血气醒了。”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '阴差阳错赢下喘息之机，生铁蛊也已修好锯齿金蜈断齿。趁铁血冷与地底那位撞上之前，先去取我的天元宝莲！',
            },
          ],
          verdict: '开棺断趾草鞋险揭旧案，谁料少女误推古月阴荒体。地底禁地之门轰然震颤。',
        },
        {
          title: '不等神捕援手合围，先在古道石关正面硬撼铁若男突围',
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
              text: '石关寒风猎猎，铁若男长剑出鞘、面具之下双眸如炬：“就算你是十绝体，犯下的血债也休想一笔勾销！”',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '逼退她夺了玄铁令牌便走——五转铁血冷的目光，已经落向古月宗祠正下方了。',
            },
          ],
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
          speakerName: '旁白 · 坠入血湖墓地',
          left: CAST.fy_blood,
          right: null,
          fx: 'shake',
          text: '你潜至地下元泉，将敲诈漠尘所得的数万元石悉数投入泉眼催现天元宝莲——不料泉壁轰然坍塌，滚烫粘稠的血水如瀑布倾泻，将你直直卷入青茅山腹最深处一座隐藏千年的诡异秘境：地底血湖墓地！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血鬼飞僵',
          left: CAST.fy_blood,
          right: CAST.first_gen,
          fx: 'flash',
          text: '血浪翻涌之中，一口巨大血棺悬停半空！棺盖震裂，一名浑身赤红长毛、獠牙森寒、威压直冲云霄的恐怖魔怪缓缓睁眼——他竟是古月氏千年不死的开创者，借五大飞僵之一血鬼尸蛊活到今日的五转血鬼飞僵、古月一代老祖！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_lake_rank5_clash_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 五转血战',
          left: null,
          right: null,
          fx: 'shake',
          text: '下一瞬，正气长虹劈开血雾！身负绝症重伤的五转神捕铁血冷孤身杀入血湖！油龙蛊泼墨成海、火龙蛊点燃滔天火浪烧退五转血河蟒，山丘巨傀与天地宏音正面硬撼刀翅血蝠与血狂蛊——两大五转绝巅展开震裂山腹的惊世血战，余波几乎将三转的你撕成齑粉！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_blood,
          right: null,
          text: '前人开道、后人跑路！你趁两大五转死拼无暇他顾，果断吞下三转石窍蛊榨干空窍潜力强提至三转巅峰（空窍彻底石化、再不能自回真元），随即撬开壁中石茧，以白银真元唤醒并收服花酒行者昔年遗留的五转坐骑千里地狼蛛，轰隆隆凿穿百丈岩层冲向地面！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 真正的三族大比',
          left: CAST.fy_blood,
          right: CAST.bai_fury,
          text: '破土而出的刹那，日光刺眼——此刻青茅山野正值狼潮后期古月、白家、熊家三家族长亲自坐镇的真正三族大比！方圆百里预选激战正酣，独臂白凝冰纵横全场，竟以一人之力力战三寨百名精锐围攻而不落下风！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_frost_showdown_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: null,
          right: null,
          fx: 'flash',
          text: '千里地狼蛛六足狂奔破土杀出，锯齿金蜈银齿嘶鸣！白凝冰见你驾五转魔蛛杀来，浑身战意彻底沸腾，雪光暴涨间唤出一条庞然晶莹的白相仙蛇腾空而起！银发白袍蓝眸、脚踏仙蛇俯视苍生，白凝冰畅快长笑：“有意思！方源，你果然没有令本少失望！！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_three_clans_arena_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 铁面托孤与万鹤降灾',
          left: CAST.fy_blood,
          right: CAST.tie_unmask,
          fx: 'shake',
          text: '山腹猛然剧震！一只玄铁巨手冲破大地，将染血碎裂的青铜面具托给痛哭失声的铁若男——五转铁血冷血湖殉道前，已在一代体内狠狠埋下镇魔铁索与符底抽薪！同瞬苍穹骤黑，中洲仙鹤门五转天鹤上人驾铁喙飞鹤王遮天降下鹤灾，三家族长联手死战陨落！',
        },
      ],
      finalPrompt: '三族大比战场已化作炼狱前奏！白凝冰驾白相仙蛇俯冲而下——展开卷一最强同阶宿命三战！',
      choices: [
        {
          title: '催动石窍巅峰真元，骑千里地狼蛛携锯齿金蜈三战白相仙蛇',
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
              text: '冰屑与金蜈火星在半空炸成风暴，千里地狼蛛与白相仙蛇狠狠撞击震碎山岩！白凝冰狂笑抹去唇角血丝：“痛快！若非天上那老东西带着万鹤压下来，本少今日定与你分个生死！”',
            },
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '漫天铁喙飞鹤呼啸俯冲，血湖深处冲出两道毁天灭地的五转身影——古月一代老祖与天鹤上人，终于在青茅山巅正面撞在了一起！',
            },
          ],
          verdict: '三族大比骑地狼蛛三战白相仙蛇！神捕殉道、鹤灾降临，终极血幕轰然展开。',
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
          speaker: 'narrator',
          speakerName: '旁白 · 铁索拘宝',
          left: CAST.fy_blood,
          right: CAST.first_gen,
          fx: 'shake',
          text: '天鹤上人祭出扬眉吐气蛊与古月一代死拼真元，千年恩怨彻底揭开：一代当年同为丙等下资，因嫉妒甲等师弟天鹤上人得血海真传，盗走四转血颅蛊逃至青茅建寨养族千年，又寻得四转阴阳转身蛊企图洗窍后转身成人！此刻铁血冷临终埋下的镇魔铁索与符底抽薪骤然爆发，黑链锁死一代四肢，更将那两只四转至宝裹在黄光里硬生生拘出体外！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_skull_refinement_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血幕天华（一周目绝境）',
          left: null,
          right: null,
          fx: 'flash',
          text: '一代老祖狂吼着捏碎一次性五转血幕天华蛊——一座赤红半圆血罩轰然扣落，罩内只出不进，将天鹤上人隔绝在外，却把你、白凝冰与幸存的古月残众尽数困在其中！老祖疯狂屠杀亲族血脉灌注血颅冲资，白凝冰十绝大限来临化作冰山自爆撑破一角护你一瞬仍败，紧接着一代破冰与破罩杀入的天鹤上人同时朝你扑杀而来！',
        },
        {
          lens: 'black',
          bg: null,
          speaker: 'inner',
          speakerName: '古月方源',
          left: null,
          right: null,
          fx: 'flash',
          text: '两大五转前后夹杀，十死无生。既然此局已成绝路，便连同石化空窍与浑身奇蛊一并引爆——春秋蝉，再渡光阴长河！！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_cicada_time_river_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 二次重生',
          left: null,
          right: null,
          fx: 'flash',
          text: '一声震穿生死的清越蝉鸣！光阴倒卷十余息，血雾与寒冰瞬间退散——你猛地睁开漆黑双眸，发现自己正完好无损地站在刚刚张开的血幕天华罩内！罩外天鹤上人正焦急咆哮，身前数丈处，古月一代老祖正被铁血冷的镇魔铁索缠得动弹不得，脚边滚落着被符底抽薪黄光封印的血颅蛊与阴阳转身蛊！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          text: '一代老祖化身飞僵、空窍已死不能自回真元，此刻最渴求的便是恢复真元之宝！你压住眸底寒意，高高托起三转天元宝莲，大步朝着被铁索束缚的老祖走去，朗声高呼：“老祖！不肖子孙愿献上天元宝莲，助老祖斩杀外敌、保我古月血脉！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 虎口拔牙',
          left: CAST.fy_demon,
          right: CAST.first_gen,
          fx: 'shake',
          text: '罩外天鹤上人大惊失色吼道“万万不可！”，古月一代却狂喜大笑——在他看来，血幕内人人自危，你只有依仗他才能活命，绝不可能自毁强援！就在老祖毫无防备探手来接宝莲、双足踏入你臂展半步的那一刹那，你眼底杀机骤然炸裂！',
          microChoices: [
            {
              title: '假意递近宝莲诱其卸去血盾，暗中把黑白双猪之力蓄满双臂',
              desc: '',
              effect: { startShieldBonus: 140, flag: 'baited_first_gen_perfect' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '古月一代老祖',
                  text: '“好孩子！等老祖斩了那贼师弟，定封你为下一任古月族长——呃，你干什么？！”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '你骤然发难，抓住他身上绷紧的镇魔铁索：“请老祖，出罩受死！”',
                },
              ],
            },
            {
              title: '先以锯齿金蜈猛击镇魔铁索节点，借铁血冷遗泽放大老祖破绽',
              desc: '',
              effect: { wall: 8, flag: 'leveraged_tie_chains' },
              replyBeats: [
                {
                  speaker: 'narrator',
                  speakerName: '旁白',
                  text: '铁索遭震发出刺耳哀鸣，古月一代死窍内枯竭的血气剧烈翻滚，护体尸甲顿时裂开一道致命缺口！',
                },
                {
                  speaker: 'right',
                  speakerName: '古月一代老祖',
                  text: '“不肖逆孙！！你敢算计老祖？！”五转血鬼飞僵暴怒扑来，却已被铁索与死窍牢牢拖住了半身战力！',
                },
              ],
            },
          ],
        },
      ],
      finalPrompt: '铁血冷的镇魔铁索与死窍枯竭给了你千载难逢的一线窗口！击破五转残躯护体血甲，将其狠狠抛出血幕喂给天鹤上人！',
      choices: [
        {
          title: '暴起周旋五转血鬼飞僵残躯，破其血甲后双猪抛祖出罩',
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
              text: '“区区三转小辈，竟敢虎口拔牙？！”老祖獠牙毕露、血爪横扫，却终究逃不开铁血冷临终铁索的层层死锁！',
            },
            {
              speaker: 'left',
              speakerName: '古月方源',
              text: '“五百年魔途，连五转老祖也不过垫脚石！”你欺身硬进，展开二世改命之战！',
            },
          ],
          verdict: '春秋蝉二次重生逆流十余息！你假献宝莲贴身暴起，正面硬撼被铁索锁死的五转血僵残躯。',
        },
        {
          title: '先借血幕边缘隐蔽调息整备，待备足后手再入决死一搏',
          desc: '',
          seal: '整备',
          effect: { stones: 40, flag: 'saw_blood_lake' },
          afterBeats: [
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '此战容不得半点失手，先检视空窍群蛊与食料状态，再一举改命。',
            },
          ],
          verdict: '暂退半息调息整备，随时重入血幕天华改命。',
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
          fx: 'shake',
          text: '五转残躯的护身血甲轰然崩裂！你抓住古月一代老祖被镇魔铁索束缚的一瞬，黑白双猪之力齐涌双臂，大喝一声将这位五转血鬼飞僵凌空举起，迎着“只出不进”的赤红血罩狠狠抛了出去——老祖如破麻袋般重重砸在罩外不到十步、目瞪口呆的天鹤上人面前！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 两虎相争',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '罩外，天鹤上人狂笑扑杀一代老祖，两位五转绝巅再度杀成一团。罩内血光映照，你知道一旦血幕时效耗尽，外头胜出的五转必杀罩中所有人。你越过慌乱的古月残众，漆黑双眸穿透人群，稳稳落在了银发白袍的白凝冰身上。',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '你看着他，平静说出第一句话：“我有暂时解决十绝大限的方法，能让你起死回生。”白凝冰浑身一震，蓝眸骤然锁紧：“什么方法？”你话锋一转说出第二句：“但这个方法，成功的可能并不高，极可能失败。”他反而信了八分。你接着道出第三句：“但我想即便失败了，也会让你最后的时光，变得精彩无比。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_demon,
          right: CAST.bai,
          fx: 'flash',
          text: '仅仅三句话，字字击中北冥冰魄体最深处的渴望！白凝冰蓝眸绽出惊人光彩，干脆利落只问了一句：“那本少需要做什么？”恰在此时，脚边那只符底抽薪蛊化作一滩血水，封印骤解！你眼疾手快泄出六转春秋蝉息，生生将欲逃走的四转血颅蛊与四转阴阳转身蛊虎口夺食扣入掌心！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_blood_skull_refinement_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 血颅红泉',
          left: null,
          right: null,
          fx: 'shake',
          ritual: 'blood_skull_ascend',
          text: '罩外一代老祖痛失两宝、狂暴失控反扑天鹤；罩内你与白凝冰悍然联手！临近十绝大限的白凝冰战力恐怖绝伦，冰刃过处残众溃不成军，你紧随其后催动四转血颅蛊尽收同源血脉精血！水晶头骨瞬间血红欲滴，你长笑一声将其悬于头顶——滚烫猩红的精华血泉奔涌浇落！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.bai,
          fx: 'flash',
          text: '四转血颅蛊的威能凌驾于三转石窍蛊之上！石化死寂的空窍轰然崩解、重归晶莹鲜活的光膜，可以再度自行恢复真元！虽然你的修为因此一路褪回一转初阶，但原本四成三的丙等下资却一路狂飙，赫然冲破甲等九成（90%）！前世苦熬两百多年才升到乙等，今世一朝踏入甲等天资！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_spring_crypt_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: CAST.fy_demon,
          right: CAST.bai,
          text: '罩外惨叫声落，天鹤上人已斩杀一代老祖，血幕摇摇欲坠。你拍了拍白凝冰肩头，笑得坦荡无惧：“北冥冰魄体自爆威力可撼五转，你出罩自爆之时可以控制冰霜走向——我的修为已跌回一转初阶，就留在你身边。若信不过我，你随时可以拿冰潮连我一起冻死；时机成熟，我必以手中奇蛊救你一命。”',
        },
      ],
      finalPrompt: '血颅红泉已至顶门，空窍石化正待粉碎重塑。一念落子，便彻底斩断丙等旧命！',
      choices: [
        {
          title: '以四转血颅红泉冲碎三转石窍，逆晋甲等九成赴绝巅',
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
              speaker: 'right',
              speakerName: '白凝冰',
              text: '白凝冰扯了扯嘴角，蓝眸闪过近乎疯狂的快意：“行啊，本少就陪你赌这一把！看看天鹤那老东西，接不接得住北冥冰魄最后这一场大雪！”',
            },
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '赤红血幕咔嚓碎裂。白凝冰一步踏出碎罩，周身绽出吞天噬地的十丈幽蓝冰光！',
            },
          ],
          verdict: '双猪抛祖，三言结盟，血颅冲碎石窍跃升甲等九成！青茅终局已至最后一息。',
        },
        {
          title: '临门收手弃置血颅蛊，留住三转石窍放走罩内残众',
          desc: '',
          seal: '弃颅',
          whatIfEnd: 'whatif_abandon_bloodskull',
          effect: { whatIfEnd: 'whatif_abandon_bloodskull' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '水晶血颅自你指间垂落，三转石窍在沉默中彻底硬化成死石，再也生不出一滴真元。',
            },
          ],
          verdict: '舍弃唯一破石窍之机，终沦偏锋死局。',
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
          speakerName: '旁白 · 十绝自爆冰封青茅',
          left: null,
          right: null,
          fx: 'flash',
          text: '天鹤上人刚斩落古月一代，迎面撞上的却是白凝冰毅然自爆一臂掀起的十丈浩瀚霜风！老魔骇然失色：“北冥冰魄体？！”仓促间只来得及催动五转存息玉葬蛊化作一只坚不可摧的寒玉棺将自己严严封死——轰隆巨响里，千丈冰川瞬息吞没古月、白家、熊家三座百年山寨，整座青茅山化作万里冰原！',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_frost_peak_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 服阴起死回生',
          left: CAST.fy_calm,
          right: null,
          text: '风雪渐歇，你顶着跌回一转初阶的肉身走近那具生机断绝的寒冰躯壳。你没有食言——指尖一弹，四转治疗奇蛊阴阳转身蛊之阴蛊化作一缕幽光没入其心脉！厚重冰层咔嚓裂开，磅礴生机逆转生死，白凝冰猛地睁开双眼，大口喘息着活了过来！',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_yin_yang_rotation_v01.png`,
          speaker: 'left',
          speakerName: '古月方源',
          left: null,
          right: null,
          fx: 'flash',
          text: '碎冰滑落，一头及腰银发在雪光中散开——雪肤绝艳、身姿玲珑，唯独那双蓝眸里的锋锐寒光与昔日分毫未变！你淡淡笑道：“我方才对你用了阴阳转身蛊中的阴蛊，此蛊能起死回生，代价是资质下降一成——你从十成十绝体跌至甲等九成，如今和我齐平，十绝死劫暂解了。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_frost_peak_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_calm,
          right: CAST.bai_female,
          text: '“九成就九成，脱了十绝死劫又有何妨！”她畅快大笑，却见你摇了摇头：“十绝体万难根改，随着你继续修行，资质迟早还会涨回十成。到那时，你便需要剩下这只唯一配套的阳蛊——可惜，它已被我炼化收入空窍，我心念一动，便能令其自毁。”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_blood_frost_peak_v01.png`,
          speaker: 'right',
          speakerName: '白凝冰',
          left: CAST.fy_calm,
          right: CAST.bai_female,
          fx: 'shake',
          text: '话音刚落，她忽然觉出胸前衣袍紧绷异样，低头一瞥顿时浑身僵直、盛颜血红，失声暴喝：“我、我怎么成了女子？！我曹！！”你理所当然地拍去肩头残雪：“阴蛊以阳转阴、男变女身；阳蛊以阴转阳、女变男儿。阴阳转身，你以为是什么？想要阳蛊，便护送如今一转初阶的我活着走完南疆下一程。”',
          microChoices: [
            {
              title: '扔去一件厚黑斗篷盖住雪色，直接报出下一站目的地：白骨山',
              desc: '',
              effect: { flag: 'bnb_oath_strict' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  text: '她冷着脸裹紧黑斗篷，蓝眸里的杀意与算计并存：“白骨山？好，你最好别半路死了，否则阳蛊随你陪葬。”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '“放心。你自爆后浑身蛊虫尽数冻毁，如今空有一身三转修为；我有一转甲等、天元宝莲与阳蛊。少了我，你也走不远。”',
                },
              ],
            },
            {
              title: '挑明外头南疆五域风云浩大，邀请她共赴白骨山与商家城',
              desc: '',
              effect: { flag: 'bnb_oath_ambition' },
              replyBeats: [
                {
                  speaker: 'right',
                  speakerName: '白凝冰',
                  text: '银发少女咬了咬牙，终究压下怒意望向冰原之外的浩瀚群山：“商家城么……既已活下来，若不看一看山外五域，确实无趣。”',
                },
                {
                  speaker: 'left',
                  speakerName: '古月方源',
                  text: '你系紧麻绳：“走吧，天鹤上人随时可能破开玉棺。”',
                },
              ],
            },
          ],
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_bamboo_raft_yellow_dragon_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 青矛竹筏赴黄龙',
          left: null,
          right: null,
          text: '二人费力破冰出山，斩下青茅山韧性极佳的青矛竹，以粗麻绳紧紧捆扎成一只简陋竹筏，推入奔腾浑浊的南疆第三大江——黄龙江！滔滔江水之上，黑袍黑眸少年与白袍银发少女并立竹筏，顺流直赴白骨山（正道四转双骨传承）与南疆霸主商家城！',
        },
        {
          lens: 'black',
          bg: null,
          speaker: 'narrator',
          speakerName: '旁白 · 冰层下的孪生至亲',
          left: null,
          right: null,
          text: '数日后，十丈玄冰轰然炸裂。破棺脱困的天鹤上人暴怒搜山不见你踪影，却在悬崖深冰里发现了一名浑身裹着月霓裳、仅剩一口微弱气息的少年——正是与你容貌酷似的孪生胞弟古月方正！老魔昏花老眼骤然精芒大盛：“孪生至亲血脉！有他在手，老夫便能炼成五转至亲血虫追杀那小贼到天涯海角！”',
        },
        {
          lens: 'stage',
          bg: `${BG}/bg_crane_clouds_central_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 赴中洲仙鹤门',
          left: CAST.sky_crane,
          right: CAST.fz_hard,
          text: '苍穹云海翻卷。古月方正剧烈咳着醒来，惊觉自己正躺在庞然巨鹤背上穿云破雾。身前白发老者抚须笑得阴鸷：“小子，老夫乃天鹤上人，此番带你回——中洲仙鹤门！”少年震惊失声，低头回望被冰雪彻底掩埋的青茅故土，兄弟二人从此天各一方，走向各自的命运。',
        },
      ],
      finalPrompt: '黄龙江水涛声如雷，青矛竹筏已离青茅百里。卷一《魔性不改》，于此刻合卷。',
      choices: [
        {
          title: '扣死空窍阳蛊，携女身白凝冰顺黄龙江直赴白骨山与商家城',
          desc: '',
          seal: '合卷',
          effect: {
            flags: ['vol1_completed', 'bai_turned_female', 'headed_yellow_dragon_river', 'fangzheng_to_central'],
          },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '浑浊江浪拍打青矛竹筏，五日水路之后，白骨山雾影与商家城万丈繁华已在南疆天际若隐若现。',
            },
            {
              speaker: 'inner',
              speakerName: '古月方源',
              text: '青茅山不过是五百年重生路上的第一块踏脚石。卷二白骨山、商家城、三叉山——我来了。',
            },
          ],
          verdict: '冰封青茅，服阴扣阳。一黑一白顺黄龙江远去，胞弟赴中洲仙鹤门，卷一正史圆满合卷！',
        },
        {
          title: '拒绝以阴蛊救活白凝冰，孤身撑青矛竹筏独闯黄龙江',
          desc: '',
          seal: '独筏',
          whatIfEnd: 'whatif_refuse_yinyang',
          effect: { whatIfEnd: 'whatif_refuse_yinyang' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '你将阴阳转身蛊冷漠收进怀里，转身步下冰川。一转初阶的孤影推开青矛竹筏，独自驶向危机四伏的滚滚黄龙江。',
            },
          ],
          verdict: '失了三转护道强援，一转甲等终葬身黄龙恶水。',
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
          text: '冷雨夜半，竹灯如豆。你翻开案头泛黄的《人祖传》残页——太古之时，人祖借规蛊与矩蛊合围，方才捉住了难觅踪迹的寿蛊。自此世间有了规矩，墙内之人按部就班，得以在荒野兽群间喘息繁衍。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_wisdom_strength_v01.png`,
          speaker: 'narrator',
          speakerName: '旁白 · 墙内与墙外',
          left: null,
          right: null,
          text: '可凡事皆有两面。规矩护着墙内弱者不被随意撕碎，也把墙内一代又一代的族人，驯养成温顺听话、按时上供的羊群。强者定下规矩，聪明人利用规矩，唯独蠢人用性命去替规矩陪葬。',
        },
        {
          lens: 'tableau',
          bg: `${EV}/event_renzu_rules_v01.png`,
          speaker: 'inner',
          speakerName: '古月方源',
          left: null,
          right: null,
          text: '青茅三寨的族律、家老的体面、正道的名声，全都是这副方圆框子。在跳出这口井之前，我会把这套规矩用得比古月博更纯熟。',
        },
      ],
      finalPrompt: '灯芯噼啪轻爆，雨声渐急。明日清晨，你打算借这副规矩做哪一桩事？',
      choices: [
        {
          title: '依族规呈报巡山札记，顺手从账房支领一份合规津贴',
          desc: '',
          seal: '借规',
          effect: { stones: 55, merit: 18, infamy: -4, flag: 'interlude_used_rules' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '次日一纸滴水不漏的公文递进内务堂，执事家老明知你居心叵测，却挑不出半个字的错处，只得按规拨付元石。',
            },
          ],
          verdict: '规矩本是利器，善用者无往不利。',
        },
        {
          title: '合上古卷不理俗务，趁雨夜闭门打磨空窍真元',
          desc: '',
          seal: '潜修',
          effect: { wall: 12, flag: 'interlude_meditated' },
          afterBeats: [
            {
              speaker: 'narrator',
              speakerName: '旁白',
              text: '一切规矩最终都要靠修为托底。你在雨声中沉心运元，空窍光膜愈发凝实。',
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

    if (cid === 'act6_hot_cold_blood' && sc.beats[2]) {
      if (flags.extorted_fangzheng) {
        sc.beats[2].text = '开战不过数合，方正咬牙站起，翠绿玉皮蛊覆满全身！少年眼底压抑了整整一年的委屈与不甘尽数爆发：“学堂里连亲弟弟的元石你都抢！今日我已是二转初阶——哥哥，我要击败你！”';
      } else if (flags.fz_warm) {
        sc.beats[2].text = '开战不过数合，方正迎着满场呐喊咬牙起身，翠绿玉皮蛊覆满全身：“哥！开窍那夜你还叮嘱我莫被旁人摆布，今天我只想堂堂正正赢你一回，让你看看我也能替爹娘争气！”';
      }
    }

    if (cid === 'act10_wolf_tide_lotus') {
      if (wanted.clan && sc.beats[2]) {
        sc.beats[2].text = '山寨危急存亡之际，你顶着三转白银真元公然现身议事堂！古月博按捺怒意，沉声宣令：“古月方源！若你肯出战斩杀万兽王雷冠头狼，我以族长之名当众销去你身上的古月执法通缉，再册封家老、赐你入族库选蛊！”';
      } else if (praise >= 2 && sc.beats[4]) {
        sc.beats[4].text = '重返血火交织的寨外前线，西街出身的几名凡人壮丁认出你曾当街斩除恶少，顿时齐声高呼替你清开焦木通道！远处万兽王雷冠头狼正仰天长嚎，独臂白凝冰则立于孤崖冷眼望来。';
      }
    }

    if (cid === 'act11_tie_investigate') {
      if (flags.wangda_killed_by_fy && sc.beats[2]) {
        sc.beats[2].text = '翌日议事堂气氛骤凝。铁若男违父嘱催动直觉蛊，命人抬出一口后山无名毒修棺木，冷然举起一双草鞋：“死者左脚齐根缺三趾、草鞋量身短截——他是本地猎户王老汉的长子王大！你在后山荒林抢先截杀灭口，却没把那双草鞋烧干净！”';
      }
      if ((killed.market_bully || killed.clan_genius) && sc.beats[3]) {
        const crimes = [
          killed.clan_genius ? '于演武坪斩杀同族古月漠北' : '',
          killed.market_bully ? '于西街私刑格杀药堂执事之子古月霸' : '',
        ].filter(Boolean).join('，又');
        const statusLine = wanted.clan
          ? `你${crimes}，族内通缉未销仍敢堂而皇之现身议事堂！`
          : `你${crimes}——纵使你借门路销了族内通缉，卷宗上那笔血债休想抹净！`;
        sc.beats[3].text = `不待你开口，少女又抽出古月刑堂案卷拍在案上：“${statusLine}再查贾金生失踪案：你当初一转丙等真元根本不够连解五块紫金石，偏偏提前独购青竹酒正合酒虫食性——贾金生正是死在你的秘洞里！”`;
      }
      if (flags.wolf_helped_fz && sc.beats[4]) {
        sc.beats[4].text = '站在侧首的古月方正脸色惨白如纸，声音颤抖得几乎破碎：“狼潮城头你还顺手救过我……我以为你心里终究还有我这个弟弟！王大追杀我竟是因为你灭人满门？哥哥，你怎么能这样对我？！”';
      }
    }

    if (cid === 'act12_blood_lake_tourney') {
      if (clueCnt >= 2 && sc.beats[0]) {
        sc.beats[0].text = '你潜至地下元泉投入巨额元石催现天元宝莲——泉壁轰然坍塌，滚烫血水扑面卷来之际，你先前攒齐的青茅暗秘线索瞬间合拢！你早有所备，稳住身形坠入隐藏千年的地底血湖墓地！';
        if (sc.choices[0]) {
          sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 120 };
        }
      }
      if (flags.bai_saw_flaw && sc.beats[5]) {
        sc.beats[5].text = '千里地狼蛛破土杀出！白凝冰驾白相仙蛇腾空俯视，畅快长笑：“有意思！方源，你果然没令本少失望！”你冷眼锁住他左肩那半息冰魄滞涩——此前夜探白家北麓记下的起手死角，此刻正好派上用场！';
      }
    }

    if (cid === 'act13_blood_curtain_rebirth') {
      if (G.defeated && G.defeated.first_gen_guyue && !flags.ascended_class_a) {
        return resolveScene('hidden_blood_skull_ascend', G);
      }
      if (clueCnt >= 2 && sc.choices[0]) {
        sc.choices[0].effect = { ...(sc.choices[0].effect || {}), startShieldBonus: 140 };
      }
    }

    if (cid === 'interlude_rules' && wanted.clan) {
      if (sc.beats[0]) {
        sc.beats[0].text = '流亡暗室无灯，唯有窗隙漏进一缕冷月。你靠墙坐着，翻开袖中皱巴巴的《人祖传》残页——人祖寻来规蛊与矩蛊，替自己画出了世间第一道方圆界限。';
      }
      if (sc.choices[0]) {
        sc.choices[0].title = '托暗坊掮客伪造巡山印信，反从族库套出一笔赏石';
        sc.choices[0].verdict = '明面通缉未撤，暗地里一张无可挑剔的假印文书照样从账房套出元石。';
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
      return '空窍碎裂，血染青石。寒雾漫过双眸之际，遥远光阴深处再度响起那一声孤寂清越的蝉鸣——五百年魔途未尽，若能重来，这一局断不会再失手。';
    }

    if (WHAT_IF_ENDINGS[kind]) {
      return `${WHAT_IF_ENDINGS[kind].text}\n\n${WHAT_IF_ENDINGS[kind].note}`;
    }

    const base = {
      eternal: '十丈玄冰永封青茅三寨。你以血颅冲破甲等九成、以阴蛊救活并化作女身的白凝冰、将唯一阳蛊死死扣入空窍。一黑一白伐青矛竹顺黄龙江疾驰南下，直指白骨山与商家城；而天际鹤背之上，古月方正已被天鹤上人带往中洲仙鹤门——五域棋盘，正式启幕。',
      demonic: '冰崩葬尽百年三寨，血幕与霜潮洗净了所有旧秩序。你修为虽褪回一转初阶，空窍却已蜕为甲等九成，袖中扣着阳蛊与天元宝莲，携三转女身白凝冰顺黄龙江直赴白骨山与商家城，身后只留青茅山一则令正魔胆寒的魔头旧闻。',
      righteous: '青茅三寨终归冰封，而你早已把一应实利、天元宝莲与甲等九成天资尽收入囊中。台前曾借正道规矩纵横青茅，幕后则以阳蛊钳制女身白凝冰撑青矛竹筏顺黄龙江远遁——白骨山与商家城的新局正待落子。',
    };

    if (!G || typeof G !== 'object') return base[kind] || base.eternal;

    const flags = G.flags || {};
    const wanted = G.wanted || {};
    const praise = G.publicPraise || 0;
    const notes = [];

    if (flags.ascended_class_a) {
      notes.push('血幕内四转血颅冲碎石窍、丙等少年一夜逆晋甲等九成的惊世秘闻，迟早将随青茅冰封之灾震动整个南疆。');
    }
    if (flags.bnb_oath_strict) {
      notes.push('银发女身白凝冰裹紧黑斗篷立在竹筏前头，因阳蛊命门死死攥在你手里，恨极却不得不护送一转初阶的你踏进白骨山与商家城。');
    } else if (flags.bnb_oath_ambition) {
      notes.push('滔滔黄龙江上，一黑一白这对亦敌亦友的同行者各怀鬼胎——她惦记你空窍里的阳蛊，你算计她一身三转战力，前方五日水路便是白骨山双骨传承。');
    }
    if (flags.fangzheng_to_central) {
      notes.push('云海苍穹之上，古月方正带着满腔不甘与血海疑惑随五转天鹤上人飞赴中洲仙鹤门，孪生至亲血脉埋下了跨越五域的长线宿怨。');
    }
    if (wanted.tie || flags.tie_gravely_wounded || flags.clashed_tie_pass || flags.fought_first_gen) {
      notes.push('山脚雪路间，怀抱父亲染血青铜面具的十七岁铁若男已踏上回返铁家的归途——卷二南疆大地，神捕追缉的罗网正悄然收紧。');
    }
    if (praise >= 2) {
      notes.push('流散山外的西街百姓与药农仍私下记得你在乱世前斩除恶少、指路放生的旧事——这份微末市井暗缘，或许会在南疆某条暗巷里替你多留一扇门。');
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
