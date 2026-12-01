(() => {
  "use strict";

  const places = {
    shop: { label: "灵兽坊", artKey: "shop" },
    dock: { label: "白榆渡", artKey: "dock" },
    yard: { label: "后院", artKey: "beast" }
  };

  const endings = {
    river: {
      title: "一船两双脚印",
      text: [
        "阿棠没往回水湾里撑。你们在湾口停了桨，由着河水带船漂进去。缺耳朵先跨过船沿，又回头把湿鼻子碰了碰另一只的嘴。两双脚一前一后，印进旧芦棚底下的泥里。",
        "阿棠让你在渡簿上销掉这趟船。你写了「送到」，想想又添了两个小泥爪。往后每回到浅水，你闭上眼还能认出那天小兽教你辨的回流。"
      ]
    },
    yard: {
      title: "门底的一掌空",
      text: [
        "后院的旧笼拆了门，草窝一个挨着一个。头一夜两只只睡一个；第二夜，另一个窝里多了半条鱼。陶娘说谁也不许扫，人家有自己的安排。",
        "开春收铺时，你还照旧给后门留一掌空。后来有天早上，两个窝都凉了。傍晚再来添水，却见沿河一溜湿脚印拐进门底，直通你脚边。"
      ]
    },
    crossing: {
      title: "矮一级的渡口",
      text: [
        "新踏板离水只差一拳。总让人背上渡船的卖菜阿婆，这回右手提篮，左手搭着你的胳膊，自己走了上去。「明儿不用等我孙子起了。」她说。",
        "来年春水再涨，板子就往上换一个榫眼。夜里也有不买船票的客人。两串梅花样的爪印从板上下来，各自绕过一口菜筐，又挨在一起去了。"
      ]
    },
    ordinary: {
      title: "寻常日子",
      text: [
        "第三天收铺，陶娘把草席铺到后檐。阿棠送来另一只湿淋淋的小兽，陶娘伸手一接，门边那只早已钻进她两脚之间。两颗脑袋一齐挤进了擦身的旧手巾。",
        "你把秤砣擦净，放回第一天取它的抽屉。明早若还来，窗下也许是两张伸过来讨饭的小嘴。"
      ]
    }
  };

  function newGame() {
    return {
      version: 1, turn: 0, locationId: "shop", flags: {}, decision: null,
      feedback: null,
      journal: [{ day: 1, text: "到白榆渡的灵兽坊帮三天短工。陶娘托我添水，柜台底下住着一只避汛的小兽。" }]
    };
  }

  function dayOf(turn) {
    return Math.min(3, Math.floor(turn / 2) + 1);
  }

  function phaseOf(turn) {
    return turn >= 6 ? "入夜" : turn % 2 === 0 ? "上午" : "傍晚";
  }

  function otherArrived(state) {
    return state.turn >= 3 || Boolean(state.flags.commission);
  }

  function scene(s) {
    const f = s.flags;
    const end = s.turn >= 6;
    if (s.locationId === "shop") {
      if (end) return ["收铺", "陶娘把最后一盏灯收进来，柜面上还留着一点白日的暖。"];
      if (s.decision === "river") return ["一只空碟子", "柜下的小碟洗净倒扣。碟底磨出个小月牙，是幼兽从前推着它满地找鱼吃留下的。"];
      if (s.decision === "yard") return ["后门开着", "门底吹进一点潮气。陶娘铺平账纸，把新添的两只小住客画在页脚。"];
      if (s.turn === 0) return ["柜台下的响动", "左耳缺角的汐纹狸，今天又给空窝留了半尾鱼。离回水湾的汛船收航只剩三天。", "它把干草盖在鱼上。肩上的银纹映在水里，一颗水珠逆着陶碟内壁爬到了它的胡须上。陶娘伸手接水，它已经低头去闻那个空窝了。"];
      if (s.turn === 1) return ["潮声透过门板", "灯芯结了花，陶娘用秤杆轻轻敲落。门外有船铃响过，小狸抬起头。铃声走远，它咬住一根草，又趴回去了。"];
      if (s.turn < 4) return ["窗沿的水汽", otherArrived(s) ? "送药船已靠在渡口，小狸循着船上偶尔传来的短叫，在门槛上踱来踱去。" : "陶娘把一碗清水换了位置。小狸喝罢又去扒后门，鼻尖上沾了一片碎草叶。"];
      return ["开船之前", "陶娘在秤盘上替小狸称了半尾鱼。它吃完，仍把另一半推向门外。今天末班船开走后，陶娘就要收铺了。"];
    }
    if (s.locationId === "yard") {
      if (s.decision === "yard") return ["两个草窝", "旧笼门横在墙边。两只湿鼻子探进草里，同时打了个喷嚏。陶娘笑得缝歪了一针。"];
      if (s.decision === "river") return ["檐下的空笼", "草笼里空出来的位置，恰好搁得下陶娘的针线篮。你捡走了挂在木销上的最后一撮墨色短毛。"];
      if (f.den) return ["檐下留了一处干地", "你挪过的旧笼贴着背风墙，两床松草中间已经踩出一条小沟。下雨也不会灌进来。"];
      if (s.turn < 2) return ["旧笼晒在墙根", "后院通着铺子的后门。昨晚救生船卸下的柳条笼侧在排水沟旁，底下垫着一块青砖。笼里积水已经流干，底板却还没晒透。"];
      return ["廊檐下的雨线", "收衣绳上滴着水。墙根的柳条笼被风吹得轻轻磕砖，一边挨着干燥的廊檐，一边挨着时涨时退的水沟。"];
    }
    if (s.decision === "river") return ["回水湾的空桩", "送两只小狸的船已经划了个来回。阿棠在缆绳上晾着湿鞋，问你下回敢不敢自己掌一趟篙。"];
    if (s.decision === "yard") return ["药船卸下了草筐", "船头晒着幼兽拆下的扎脚布。药童在簿子上写下陶娘的店号，说过两天得空了上后院看看它们。"];
    if (s.decision === "crossing") return ["低下来的渡板", "卖菜阿婆拿脚跟试了试新板，又试了一回。船上人没催，让她慢慢走。"];
    if (s.turn >= 4) return ["今天的末班船", "晚潮将把船送进回水湾。阿棠把短桨和空草筐放在一处，药船上的那只幼兽缩着后脚，已经能自己跳过一掌宽的水沟。"];
    if (otherArrived(s)) return ["一条多出来的船", "篙头磕了两下石岸，是河医的船。篷下露出一团墨色短毛，后脚踝扎着细布，药童在给它掰鱼。"];
    return ["白榆渡的水尺", "阿棠坐在系船桩上补缆。岸边的踏板高了一截，卖菜阿婆把篮子先递给人，才腾出双手爬上船。下游那条青篷药船还在对岸。"];
  }

  function objectsAt(s) {
    const f = s.flags;
    switch (s.locationId) {
      case "shop":
        if (s.decision === "river" || s.decision === "yard") return [
          { id: "dish", label: "倒扣的食碟", description: s.decision === "river" ? "幼兽已经回湾。碟子洗干净了，靠着柜脚沥水。" : "两只在后院新窝里。陶娘洗完食碟，叫你等晾干再拿过去。" },
          { id: "keeper", label: "掌柜陶娘", description: "她在门边结今天的账，只留半扇窗透风。" }
        ];
        return [
          { id: "kit", label: "缺耳的汐纹狸", description: "它只有幼獭大小，左耳缺了一角。墨色短毛间，两肩各有三道银白弯纹，像一把小水尺。尾尖两片透明的月牙鳍平时贴在一起。" },
          { id: "hay", label: "一把干草", description: "细芦丝里夹着水薄荷的碎叶。一半在碟边，一半在门槛。" },
          { id: "keeper", label: "掌柜陶娘", description: "袖子卷到肘边，兽粮的小账挂在围裙带上。" }
        ];
      case "yard":
        return [
          { id: "cage", label: "柳条旧笼", description: f.den ? "笼门拆了，笼身横在干处，正好挡风。" : "一根斜插的木销扣着笼门。底板上留着干湿不同的草痕。" },
          { id: "eave", label: "背风的廊檐", description: f.den ? "两个圆草窝中间留了一道窄路。" : "比水沟高两块砖，铺得开两张旧草席。" }
        ];
      default:
        return [
          { id: "tang", label: "船匠阿棠", description: "赤脚坐在船沿。她替两岸的人捎信，也替河医传口信。" },
          { id: "ferry", label: "渡口踏板", description: f.notch ? "新板带着一道给缆绳的止滑槽。水倒顶上来时，绳结正好卡在那里。" : f.board ? "新削的浅槽已经嵌好，只等末潮试船。旁边的水尺贴着系船桩。" : "板边磨出了手印。腿脚不便的人得扶着这里上船。桩背钉着一把木水尺。" },
          { id: "doctor", label: "青篷药船", description: s.decision === "river" || s.decision === "yard" ? "空草筐倒扣在船板上。药童正把旧布洗净，晾在风里。" : otherArrived(s) ? "船已靠岸。篷下有人正晒一卷写满小字的救护簿。" : "隔河看得见青篷，听不清船上人在说什么。" }
        ];
    }
  }

  const actions = [];
  function add(location, id, objectId, label, cost, detail, run, condition = () => "", show = () => true) {
    actions.push({ location, id, objectId, label, cost, detail, run, condition, show });
  }

  function note(s, title, text, flag) {
    if (!flag || !s.flags[flag]) s.journal.unshift({ day: dayOf(s.turn), text: title + "。" + text });
    if (flag) s.flags[flag] = true;
    s.feedback = { title, text };
  }

  add("shop", "watch", "kit", "蹲下细看它的肩纹", 0, "蹲在柜脚旁，等一波水撞上渡桩。", s =>
    note(s, "第三道银纹", "窗外的碎苇往上游一转。它两肩的三道银纹从下往上，一道接一道亮起来。又一滴水翻过碟沿，爬上它的前爪。陶娘要收鱼，它赶紧用湿爪按住，往空窝里又推了推。", "watched"),
    () => "", s => !s.flags.watched && !s.decision);
  add("shop", "hay", "hay", "捻开草茎闻一闻", 0, "留一绺旧草，别动它铺好的窝。", s =>
    note(s, "袖里一绺旧芦草", "你只捡碟沿松出来的几根。草心一揉，除了水薄荷味，还沾着一点鱼肚似的腥甜。换过的新草没有这个味。", "hay"), () => "", s => !s.flags.hay && !s.decision);
  add("shop", "keeper", "keeper", "问昨夜谁来过", 0, "听陶娘说收铺时的事。", s =>
    note(s, "救生船借过旧笼", "「水一涨，阿棠帮河医起了两趟篙。」陶娘递给你后院门边的木销，「笼有一角挂毛，帮我记着。」", "keeper"), () => "", s => !s.flags.keeper && !s.decision);
  add("shop", "breathe", "kit", "和它借一口水感", 1, "照陶娘教的引息诀，让它自己选择是否靠近。", s =>
    note(s, "借来的一口水感", "你等它把湿爪放进掌心，跟它一同吐息。第三道肩纹亮时，你掌心也觉出一股水劲，贴着河底往回推。它收爪，那股劲就断了。渡口踏板边有把水尺，可以去那里试试。", "sense"),
    s => s.flags.watched ? "" : "先蹲下看它的肩纹，让它习惯你。", s => !s.flags.sense && !s.decision);

  add("yard", "inspect", "cage", "摸旧笼的底板", 0, "用指尖沿着两道凹痕摸一遍。", s =>
    note(s, "一个笼里有两个窝印", "两团压扁的草隔着半指，深的一团勾着墨色短毛。笼门木销完好，侧面的小门却换了医馆扎伤脚用的蓝布条。", "cage"), () => "", s => !s.flags.cage && !s.decision);
  add("yard", "compare", "cage", "把干草与窝底比对", 0, "对一对草节、气味和夹在草里的绒毛。", s =>
    note(s, "对上了另一只的气味", "两处都留着带紫皮的薄荷节。笼里墨色短毛的腥甜味和碟边旧草一样。小狸叼出草时，想留住的也许是另一只兽的味道。可以去渡口问救生船的人。", "match"),
    s => !s.flags.hay ? "先去灵兽坊留一绺干草。" : !s.flags.cage ? "先摸一摸柳条旧笼的底板。" : "", s => !s.flags.match && !s.decision);
  add("yard", "move", "eave", "把旧笼挪到廊下", 1, "拆掉笼门，垫高底板，铺两个干窝。", s =>
    note(s, "檐下有了两个干窝", "你和陶娘把柳条笼翻过身，用旧门板垫高底，把侧面朝向河岸。陶娘递来第二把草。缺耳朵跑进来，在两个窝里各滚了一圈。", "den"),
    s => s.flags.cage ? "" : "先查清旧笼的木销和底板。", s => !s.flags.den && !s.decision);
  add("yard", "shelter", "eave", "接两只小兽在后院歇脚", 1, "趁收铺前接它们上岸，门底给它们留着。", s => {
    s.decision = "yard";
    note(s, "两只都进门了", "你把草筐搁在码头边。缺耳朵先闻了闻细布包着的后脚，自己钻进去挨着它。陶娘提筐，你扶底，两人走得很慢。", "welcomed");
  }, s => !s.flags.den ? "先在廊下垫出两个干窝。" : !s.flags.truth ? "先找河医确认另一只的来历。" : s.turn < 4 ? "第三天伤脚能落地，河医才准它上岸。" : "", s => !s.decision && s.flags.den);

  add("dock", "talk", "tang", "听阿棠说渡汛", 0, "等她补好手里这寸绳。", s =>
    note(s, "阿棠记得两声短叫", "「回水湾那段芦苇倒得像梳过头。我在笼上搭了蓑衣，下船以后，袖筒里还在响。」她说河医记得每一趟救生船从哪儿接过谁。", "tang"), () => "", s => !s.flags.tang && !s.decision);
  add("dock", "ask", "tang", "托阿棠捎草、约船", 1, "请她给河医认一认草味，第三天留半条船去回水湾。", s =>
    note(s, "阿棠留了半条船", (otherArrived(s) ? "阿棠把你领到青篷前，请药童收下那绺干草。" : "她把一绺干草裹在红油纸里送过河，再领着青篷船靠岸。") + "「收航那天下湾。从这里上船，别绕行脚桥。」你手上多了一截打双扣的船绳。", "commission"),
    s => s.flags.hay ? "" : "带上灵兽坊里沾过气味的干草。", s => !s.flags.commission && !s.decision);
  add("dock", "ledger", "doctor", "核对药船救护簿", 0, "跟救了它们的人核实旧笼的两个窝印。", s =>
    note(s, "同一个窝里抱出的两只", "药童指着渡簿上的两枚泥印：「我亲手从回水湾同一个窝里抱的。缺耳的先上岸，后脚肿的跟我上药船。」他把小窗支开，船里立刻有人似的应了两声。", "truth"),
    s => !otherArrived(s) ? "药船还在对岸。可托阿棠捎草，也可等到第二天傍晚自然靠岸。" : !s.flags.match && !s.flags.tang ? "先问阿棠经过，或把干草与旧笼作个比对。" : "", s => !s.flags.truth && !s.decision);
  add("dock", "send", "doctor", "借水感送它们回湾", 1, "坐阿棠留的船去旧芦棚，在回流外收桨。", s => {
    s.decision = "river";
    note(s, "船随回流进了湾", "你把手伸在船舷外，认出了借息时摸到的那股回流。阿棠照你说的提篙，两个小脑袋先后钻过低垂的芦叶，没惊动浅水里的鱼。", "sent");
  }, s => !s.flags.commission ? "先托阿棠约一条船。" : !s.flags.sense ? "先和柜台边的小狸一起引息，辨认回流。" : s.turn < 4 ? "第三天末潮才通向旧芦棚。" : "", s => s.flags.truth && !s.decision);
  add("dock", "plane", "ferry", "替阿棠修低一级踏板", 1, "削一道新榫槽，让人提着东西也能上下渡船。", s =>
    note(s, "渡板降了一掌", "你扶板，阿棠锯槽，高出的那一掌被让了出来。她叫住卖菜阿婆，约她第三天来试末潮，还缺一个人站在上头压板。", "board"), () => "", s => !s.flags.board && !s.decision);
  add("dock", "probe", "ferry", "试着探水尺背后的回流", 0, "用小狸教你的吐纳贴水探一探。", s =>
    note(s, "回流悄悄托高了两寸", "尺面上的水纹正在退。你把手贴进桩背，认出了第三道肩纹亮起时掌心那股推力。桩背的水比尺面高出两寸。阿棠顺你的手指放下桨，桨叶向上跳了一下。", "probe"),
    s => s.flags.sense ? "" : "先在灵兽坊和小狸借一口水感，再来探尺。", s => !s.flags.probe && !s.decision);
  add("dock", "notch", "ferry", "请小狸试一试新板", 0, "让它踩板看看水往哪边推，再请阿棠挪好绳扣。末潮时不必有人压板。", s =>
    note(s, "借一只湿爪定了绳扣", "你朝坊门摊开手。缺耳朵跑来，在浅水里用爪子一拨，板尾被底流托起，绳结果然往左滑。阿棠照着爪子压住的地方补了道斜槽，绳结牢牢卡住。小狸抖了你一脸水，一溜烟跑回铺子。", "notch"),
    s => s.flags.board ? "" : "先替阿棠修低一级踏板。", s => s.flags.probe && !s.flags.notch && !s.decision);
  add("dock", "test", "ferry", "陪阿婆试过末潮", 1, "守住新踏板，陪腿脚不便的人走上船。", s => {
    s.decision = "crossing";
    note(s, "菜篮稳稳过了渡", (s.flags.notch ? "底流上来时，斜槽咬住了绳结。你腾出手给阿婆递篮子，她自己走过了渡板。" : "你在板尾压住绳圈，阿婆踏出头一步，水只沾湿鞋底。她提着篮子自己跨进船舱。") + "她挑出两捆水芹，分给你和阿棠。", "tested");
  }, s => s.turn < 4 ? "跟阿婆约的是第三天，等末潮水位合适。" : "", s => s.flags.board && !s.decision);

  const shifts = {
    shop: ["称完两袋兽粮，扫走秤脚下的糠。", "替陶娘收起斗秤，又添了一碗干净的水。"],
    yard: ["翻晒干草，把湿透的捡到廊外。", "收下晒衣绳上的小布片，用石头压牢。"],
    dock: ["帮客人接了两个菜篮，等下一趟橹声。", "坐到石阶上，看阿棠点起船头的桐油灯。"]
  };
  add(null, "wait", null, "过这一晌", 1, "做点这里的寻常活。人和兽会照自己的日子行动。", s =>
    note(s, "寻常活计", shifts[s.locationId][s.turn % 2]));

  const passing = {
    1: "陶娘添了新草，小狸却把那绺旧草从食碟底下扒了回来。",
    2: "夜里落过一场雨。旧笼跟前浮着碎叶，阿棠把靠岸的短缆换成了长的。",
    3: "药船的灯挂到了近岸。药童晒开救护簿，让伤脚的幼兽自己站了站。",
    4: "第三天开渡。阿婆提早挑好了水芹，河医也给幼兽解下了最后一层扎脚布。",
    5: "堤影斜进河里。陶娘点起门灯，渡口为末班船留着一块空泊位。"
  };

  function actionList(s) {
    if (s.turn >= 6) return [];
    return actions.filter(a => (!a.location || a.location === s.locationId) && a.show(s));
  }

  function view(s) {
    const [title, ...text] = scene(s);
    const f = s.flags;
    const inventory = [];
    if (f.hay) inventory.push("袖里的半绺旧芦草");
    if (f.commission) inventory.push("阿棠的双扣船绳");
    if (f.tested) inventory.push("阿婆的一捆水芹");
    const place = places[s.locationId];
    const ending = s.turn >= 6 ? s.decision || "ordinary" : null;
    const endingText = ending ? [...endings[ending].text] : [];
    if (ending && f.notch) {
      if (ending === "crossing") {
        endingText[0] = "末潮一顶，绳结滑进小狸试出来的斜槽，踏板顿时稳了。你伸出手，阿婆却把菜篮递给你。她扶着空出来的船桅，自己迈了上去。「明儿不用等我孙子起了。」";
      } else {
        endingText.push("那天的末潮，渡板底下的绳结自己卡进斜槽。没人腾手压板，卖菜阿婆照样赶上了船。第二天，灵兽坊门环上挂着她送给小狸的一尾鲜鱼。");
      }
    }
    const artKey = place.artKey;
    return {
      day: dayOf(s.turn), phase: phaseOf(s.turn), locationId: s.locationId,
      locationName: place.label, title, text, artKey,
      caption: { shop: "白榆渡 · 灵兽坊", dock: "白榆渡 · 水岸", yard: "灵兽坊 · 后院" }[s.locationId],
      locations: Object.entries(places).map(([id, p]) => ({ id, label: p.label, active: s.locationId === id })),
      objects: objectsAt(s),
      actions: actionList(s).map(a => {
        const reason = a.condition(s);
        return { id: a.id, objectId: a.objectId || undefined, label: a.label, cost: a.cost, detail: a.detail, disabled: Boolean(reason), reason };
      }),
      feedback: s.feedback ? { ...s.feedback } : null,
      inventory, journal: s.journal.map(j => ({ ...j })),
      ending: ending ? { id: ending, title: endings[ending].title, text: endingText } : null,
      endings: Object.entries(endings).map(([id, e]) => ({ id, title: e.title }))
    };
  }

  function travel(s, locationId) {
    if (s.turn >= 6 || !Object.hasOwn(places, locationId) || locationId === s.locationId) return s;
    return { ...s, locationId, feedback: null };
  }

  function advance(s, cost) {
    if (cost !== 1 || s.turn >= 6) return s;
    const turn = s.turn + 1;
    let event = passing[turn];
    if (turn === 5 && s.decision === "river") event = "阿棠把送幼兽的空筐挂在船棚外。临收航的船户各自来解缆。";
    if (turn === 5 && s.decision === "yard") event = "陶娘把最后一条扎脚布晾上竹竿。两只幼兽在廊檐下睡熟了。";
    if (turn === 5 && s.decision === "crossing") event = "踏板的新榫稳住了。阿棠送走卖菜阿婆，提一篮水芹去找陶娘。";
    return { ...s, turn, journal: event ? [{ day: dayOf(turn), text: event }, ...s.journal] : s.journal };
  }

  function act(s, actionId) {
    const a = actionList(s).find(candidate => candidate.id === actionId);
    if (!a) return s;
    const reason = a.condition(s);
    if (reason) return { ...s, feedback: { title: "还差一步", text: reason } };
    const next = { ...s, flags: { ...s.flags }, journal: [...s.journal] };
    a.run(next);
    return advance(next, a.cost);
  }

  window.BeastWorld = { newGame, view, act, travel, advance };
})();
