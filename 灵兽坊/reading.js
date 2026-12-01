(() => {
  "use strict";

  const opening = [
    "左耳缺角的汐纹狸把半尾鱼拖进柜脚边的空窝，叼来干草，一根根盖好。",
    "它低头舔水，肩上的银纹映在碟里。一颗水珠逆着陶碟内壁往上爬，挂在它的胡须上。",
    "陶娘放下秤砣：「往回水湾的汛船，三天后可就开了。你给谁留的鱼呀？」"
  ];

  const aliases = {
    kit: ["左耳缺角的汐纹狸", "缺耳的汐纹狸", "汐纹狸", "小水狸", "小狸", "缺耳朵", "空窝", "半尾鱼", "银纹"],
    hay: ["一把干草", "干草", "旧芦草", "碎草叶", "一根草"],
    keeper: ["掌柜陶娘", "陶娘"],
    cage: ["柳条旧笼", "柳条笼", "草笼", "旧笼", "笼门"],
    eave: ["背风的廊檐", "廊檐", "檐下", "背风墙"],
    tang: ["船匠阿棠", "阿棠"],
    ferry: ["渡口踏板", "踏板", "水尺", "渡板"],
    doctor: ["青篷药船", "河医的船", "药船", "药童"],
    dish: ["倒扣的食碟", "小碟", "食碟"],
    "tide-1-0": ["桑婆的岸铃", "南埠的岸铃", "岸铃"],
    "tide-2-1": ["借盆的陆师傅", "陆师傅"]
  };

  const actionLabels = {
    watch: "蹲下细看它的肩纹",
    keeper: "问陶娘昨夜的事"
  };

  function scene(view, state) {
    if (view.ending) return [...view.ending.text];
    if (state.turn === 0 && view.locationId === "shop") {
      // The base scene contributes two paragraphs. Other scenarios append their own.
      return [...opening, ...view.text.slice(2)];
    }
    return [...view.text];
  }

  function actionLabel(action) {
    return actionLabels[action.id] || action.label;
  }

  window.BeastReading = { scene, aliases, actionLabel };
})();
