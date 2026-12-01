(() => {
  "use strict";

  const lengths = { under: 4400, one: 7800, near: 4400 };

  const signals = {
    wood: {
      offer: "它用爪照敲了两下。你把手从它背上拿开，看着那对尾鳍没进水里。",
      one: "嗒。木板贴着你的掌心，轻轻一颤。",
      pause: "船身离开岸桩。第二声迟迟没来。",
      call: "嗒。第二声也落在你贴着掌心的那块木板上。它在船底等你。",
      answer: "应一声，俯到船肚边",
      reply: "你朝船底说「来了」。"
    },
    cord: {
      offer: "绳的那头也回了两下。你把手从它背上拿开，让袖绳一寸寸滑进水里。",
      one: "袖口忽然紧了一下。你捏住绳结。",
      pause: "一根断苇绕着绳头漂过去。袖口又松了。",
      call: "一下，又一下。这回绳子没松。它衔着另一头，等着你。",
      answer: "握住袖绳，循绳探身",
      reply: "你沿着袖绳摸过去。它认出你的手，松开了绳头。"
    }
  };

  const preparations = {
    lamp: {
      label: "把船灯挂低",
      set: "你把灯从篷钩移到船边。灯下多照见半尺水。",
      held: "船灯在低处轻轻转着，桩影落到你手边。",
      near: "灯晕里浮起一排水泡，偏往旧桩背后拐。水下有三道银白的弯纹，挨个亮过。",
      reach: "低挂的船灯照出水下那只爪。你一伸手就托住了它。"
    },
    board: {
      label: "放下矮踏板",
      set: "你把踏板放低一级，拿脚踩稳。板头刚碰着水。",
      held: "你踩着放低的踏板，板头在水面写出一道浅弧。",
      near: "板头轻轻一抬。一片月牙似的尾鳍贴着板边滑过，带起的水珠朝旧桩滚去。",
      reach: "你在放低的踏板上跪下来。它往你膝边靠了靠，两只爪都够得着了。"
    }
  };

  function waitingActions(prep) {
    if (prep) return [];
    return Object.entries(preparations).map(([id, item]) => ({ id, label: item.label }));
  }

  function scene(s) {
    const signal = signals[s.signal];
    const prep = preparations[s.prep];

    switch (s.phase) {
      case "offer":
        return {
          title: "葫芦往东，铃声在西",
          text: [
            "阿棠把铜铃系在葫芦底下，往水里一抛。葫芦早已漂向东边，铃声却还在西桥墩底下。",
            "往常都是你先下水，汐纹狸才肯跟。今天它头一回把你的手推回船沿。",
            "你收住手。「好，你去。找到铃，要我搭把手，就给我两下。」"
          ],
          actions: [
            { id: "wood", label: "敲一下船帮给它听" },
            { id: "cord", label: "让它衔住袖绳，轻扯一下" }
          ],
          art: "dock"
        };
      case "teach":
        return {
          title: "第一下",
          text: [s.signal === "wood"
            ? "你的指节敲在船帮上。小狸停住了，两只前爪慢慢贴到那块木板上。"
            : "你轻轻一扯。小狸抬眼望你，袖绳在你们之间绷成一条直线。"],
          cue: "再给它一下。这就是你们的暗号。",
          actions: [{ id: "mark", label: s.signal === "wood" ? "再敲一下" : "再扯一下" }],
          art: "dock"
        };
      case "under":
        return {
          title: "它下水了",
          text: [signal.offer],
          cue: prep ? prep.set : "水面合上。阿棠放下了桨。",
          actions: waitingActions(prep),
          art: "dock"
        };
      case "one":
        return {
          title: "一下",
          text: [signal.one, signal.pause],
          cue: prep ? prep.held : "",
          actions: waitingActions(prep),
          art: "dock"
        };
      case "near":
        return {
          title: "水面底下",
          text: [prep ? prep.near : "一线碎泡贴着船边滑过。河面上的草往东漂，那些泡却从旧桩西边冒了出来。"],
          actions: [],
          art: "dock"
        };
      case "call":
        return {
          title: "这回是两下",
          text: [signal.call],
          actions: [{ id: "answer", label: signal.answer }],
          art: "dock"
        };
      case "reveal":
        return {
          title: "它守着的那枚铃",
          text: [
            signal.reply + (prep ? prep.reach : "你伏低身子，摸到一只冰凉的湿爪。阿棠替你稳住船。"),
            "船肚旁的旧桩上挂着一颗钉，铃绳绕在上头。它一爪按住铃舌，一爪托着铜铃。你把绳圈摘下来，它才肯松爪。铜铃轻轻响了一声。"
          ],
          actions: [
            { id: "ring", label: "先把铜铃还给阿棠" },
            { id: "partner", label: "先听它还想教你什么" }
          ],
          art: "partner"
        };
      case "end":
        if (s.finish === "ring") {
          return {
            title: "渡簿上的小爪印",
            text: [
              "你替阿棠把铜铃系回葫芦颈上。她翻开渡簿，蘸墨要你签收，你却把纸挪到小狸面前。",
              s.signal === "wood"
                ? "方才敲船的那只爪在印泥上一踩，又在纸上踩了一下。阿棠吹干那枚小印，才把笔递给你。"
                : "袖绳上还留着两道浅牙印。阿棠替你解下那截绳，压在你和小狸一同按过的渡簿里。"
            ],
            actions: [],
            art: "partner"
          };
        }
        return {
          title: "这一回，你先知道",
          text: [
            s.signal === "wood"
              ? "你把铃搁在膝上，又把手掌贴住船肚。小狸凑过来，用方才敲木板的爪子覆住你的手背，这回没敲。"
              : "你把铃搁在膝上，摊开手，袖绳松松搭在掌边。小狸越过绳头，把爪子轻轻按在你手背上。",
            "肩纹一道道亮起来，你掌心也觉出水往回推。它把爪收走。下一股回流还没翻上水面，你先说了声「来了」。一根芦秆果然从桩背绕出来。"
          ],
          actions: [],
          art: "partner"
        };
      default:
        throw new Error("Unknown BellEpisode phase: " + s.phase);
    }
  }

  window.BellEpisode = { lengths, scene };
})();
