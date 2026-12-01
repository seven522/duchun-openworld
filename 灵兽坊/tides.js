(() => {
  "use strict";

  const fog = {
    opening: "桑婆把南埠的岸铃搁在陶娘柜上。铃摇起来，一声也没有。「第三日那班早船要赶雾。少了它，船工怎么辨岸？」",
    settled: "南埠响了三声。船上的人答了两下桨。",
    unattended: "第三日又起雾。桑婆在南埠扣起两只饭碗，隔河听见她敲瓷边的人，也跟着敲了两下。",
    endings: [
      "后来每逢大雾，南埠茶棚便少两只饭碗。桑婆一手一只敲给船听，碗沿磕出的小缺口，掌柜从不算在她账上。",
      "你把空铃还给桑婆时，她已用惯了茶棚的两只饭碗。后来你看见她在南埠收摊，往铃里放了两根敲碗的木筷。",
      "那枚铜坠终究没赶上这场雾。你归还时，桑婆让你把它穿在寻船用的竹竿上。她自己用惯了那两只饭碗，舍不得换。",
      "隔月你再过南埠，认出了那枚秤线坠的声音。桑婆把铃递给等船的孩子，教他听水上回来的两下桨。"
    ],
    notes: ["缺了铃舌的南埠岸铃", "南埠岸铃和配好的秤线坠"],
    steps: [
      { place: "shop", object: "桑婆的岸铃", description: "一只茶盏大的旧铜铃。提手上拴着芦绳，铃口拿布包着。",
        action: "翻过岸铃看铃舌", detail: "掀开防刮柜面的布。", title: "铃舌走失了",
        result: "里头只剩磨断的绳头。陶娘说后院晾线的秤师用过一个细长的铜坠，挂进铃里，许能敲出声。桑婆把空铃交给你。" },
      { place: "yard", object: "晾秤线的竹架", description: "竹架最下层挂着废旧秤线，末端一枚铜坠，已经磨得溜圆。",
        action: "借秤线坠配一配", detail: "把铜坠悬在铃心试声。", title: "借得一枚旧铜坠",
        result: "铜坠一斜，敲出清亮的一声。秤师给你一段细绳，叫你去白榆渡找桑婆，须在南埠迎水的风口里试过才知道收多长。" },
      { place: "dock", object: "南埠的铃架", description: "桑婆在侧埠等雾。她用指节敲木架，水上听不真。",
        action: "陪桑婆挂铃试声", detail: "一人在岸上系铃，一人划到雾边回桨应声。", title: "雾里听见两下桨",
        result: "你把船摇到望不见岸的地方。桑婆起初把绳留得太长，只有风声。她重新挽短半指，三声铃一路追到船边。你敲了两下桨，她才收绳。" }
    ]
  };

  const shoal = {
    opening: "烧瓦的陆师傅来借一只大浅盆。南汊一小段水退得急，他怕滩头那批废瓦底下还有活物。「等到第三日，瓦可就晒透了。」",
    settled: "南汊深水里，瓦沿仍露着尖。陆师傅这几日都绕开那段水汲泥。",
    unattended: "第三日，陆师傅把来不及挪的瓦浇了个透。白鹭也寻到了，瓦背上好些卵还在，外沿却空了一圈。",
    endings: [
      "半月后陆师傅来还浅盆，盆底留着一点细沙。他说南汊终究孵出些鱼苗，白鹭也在那里喂大了两只雏。",
      "半月后陆师傅带你去看最初翻过的那片瓦。中央留下针眼大的空卵壳，外沿早叫鹭啄得干干净净。滩涂养鱼，也养鸟。",
      "陆师傅来收浅盆时，领你去看瓦上新搭的苇席。外圈的卵叫鹭啄了，里头还有活的，靠近水边能看见细细的尾巴在动。",
      "半月后陆师傅请你看窑门边的一盆水。三尾鱼苗贴着瓦边，已经会迎水。他拿了片有双指纹的新瓦给你，说这一片烧好了，可以带走。"
    ],
    notes: ["记着瓦背双指纹的纸角", "陆师傅借的浅口木盆"],
    steps: [
      { place: "dock", object: "南汊的碎瓦", description: "两片旧青瓦露出水面。贴水的一面缀着细亮的圆点。",
        action: "俯身辨认瓦背", detail: "借一线水光看清小圆点。", title: "瓦背上有活卵",
        result: "每个小圆点里都有一对针尖大的黑眼。你没有揭瓦，只在纸角描下瓦沿的双指纹。灵兽坊里那位来借盆的瓦匠应当认得。" },
      { place: "shop", object: "借盆的陆师傅", description: "袖口沾着青泥的瓦匠伸手比划，他的两根手指合起来恰是那记号。",
        action: "把瓦印给陆师傅认", detail: "问清瓦片有多长，怎样移到深水。", title: "鱼卵不能揭下来",
        result: "「整片托。揭卵就坏了。」他用借来的浅盆教你比好深浅。趁瓦背还湿，赶回白榆渡，可以把瓦连水一道挪进南汊的小深沟。" },
      { place: "dock", object: "南汊的碎瓦", description: "越靠岸的瓦越干。深沟就在七步外，浅盆里盛得下这两片。",
        action: "端水连瓦移进深沟", detail: "分两趟把贴着鱼卵的旧瓦送进水草里。", title: "水草接住了两片瓦",
        result: "第一片瓦沉下去时翻了个边，你托住等它平稳才松手。第二趟回来，陆师傅已在沟旁插了根柳枝，提醒捞泥的人避开。" }
    ]
  };

  const stories = new Map([[1, fog], [2, shoal]]);
  const day = turn => Math.min(3, Math.floor(turn / 2) + 1);

  function wrap(base) {
    function newGame(scenario = 0) {
      const state = base.newGame();
      const story = stories.get(scenario);
      if (!story) return state;
      return { ...state, scenario, tideStep: 0,
        journal: [{ day: 1, text: story.opening }, ...state.journal] };
    }

    function view(s) {
      const v = base.view(s);
      const story = stories.get(s.scenario);
      if (!story) return v;
      const step = s.tideStep;
      if (v.ending) {
        v.ending.text.push(story.endings[step]);
        return v;
      }
      if (s.turn === 0 && step === 0 && s.locationId === "shop") v.text.push(story.opening);
      if (s.turn >= 4 && s.locationId === "dock") {
        v.text.push(step === 3 ? story.settled : story.unattended);
      }
      if (step === 1 || step === 2) v.inventory.push(story.notes[step - 1]);
      const event = story.steps[step];
      if (!event || s.locationId !== event.place || s.turn >= 4) return v;

      const id = "tide-" + s.scenario + "-" + step;
      const detail = step === 2 ? event.detail + "第三日开渡前得办妥。" : event.detail;
      v.objects.push({ id, label: event.object, description: event.description });
      v.actions.unshift({ id, objectId: id, label: event.action, cost: Number(step === 2), detail });
      return v;
    }

    function markThirdDay(before, next, story) {
      if (before.turn >= 4 || next.turn < 4) return next;
      const text = next.tideStep === 3 ? story.settled : story.unattended;
      return { ...next, journal: [{ day: 3, text }, ...next.journal] };
    }

    function act(s, id) {
      const story = stories.get(s.scenario);
      if (!story) return base.act(s, id);
      const step = s.tideStep;
      const event = story.steps[step];
      if (id !== "tide-" + s.scenario + "-" + step) {
        return markThirdDay(s, base.act(s, id), story);
      }
      if (!event || event.place !== s.locationId || s.turn >= 4) return s;
      const feedback = { title: event.title, text: event.result };
      const next = { ...s, tideStep: step + 1, feedback,
        journal: [{ day: day(s.turn), text: event.title + "。" + event.result }, ...s.journal] };
      return markThirdDay(s, step === 2 ? base.advance(next, 1) : next, story);
    }

    return { newGame, view, act, travel: base.travel };
  }
  window.BeastTides = { wrap };
})();
