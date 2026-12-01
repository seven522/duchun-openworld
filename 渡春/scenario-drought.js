(() => {
  "use strict";

  const PLACES = {
    dock: { id: "dock", label: "白榆渡", note: "浅滩岔口、药船与老柳根" },
    shop: { id: "shop", label: "灵兽坊", note: "陶娘的铺子与旧水痕图" },
    yard: { id: "yard", label: "后院", note: "急诊水缸与先上岸的幼兽" },
    boat: { id: "boat", label: "夜潮药船", note: "浅滩硬砂道，由你引船", special: true },
    shed: { id: "shed", label: "阿棠的船棚", note: "改平船底与配重案台", special: true },
    clinic: { id: "clinic", label: "掌钥后院", note: "群兽返港，独立治缸", special: true }
  };

  const ASPIRATIONS = [
    { id: "pilot", label: "摸清旧河砂脊，替药船开出浅滩水路", note: "用眼力认出能托船的硬砂道，领药船进旧港。" },
    { id: "craft", label: "学会改浅船底，让吃水深的船也能过浅滩", note: "在船棚里削吃水、调压舱，练一门实打实的手艺。" },
    { id: "home", label: "守住后院急诊缸，接下返港病兽的照料", note: "稳住脱水受惊的幼兽，扛起坊里的医兽担子。" },
    { id: "wander", label: "先去滩头插篙试底，看完水线再定", note: "换了一桩封河局势，顺着眼前所见落子。" }
  ];

  const ALIASES = {
    pole_tool: ["测水竹篙", "竹篙", "蒲草"],
    kit: ["缺耳的汐纹狸", "汐纹狸", "小狸", "缺耳朵", "银纹"],
    tang: ["船匠阿棠", "阿棠", "青篷药船", "药船"],
    shoal: ["南汊", "北汊", "老柳根", "浅滩"],
    tao: ["掌柜陶娘", "陶娘"],
    watermap: ["旧水痕图", "水痕图", "老河床"],
    mintcloth: ["水薄荷湿布", "薄荷布", "清缸"],
    tanks: ["急诊水缸", "幼鼋", "幼兽", "水缸"]
  };

  function hasItem(s, id) {
    return s.items.some((item) => item.id === id);
  }

  function initialState() {
    return {
      locationId: "dock",
      bonds: {
        xi: "官堤封河后水势大变，左耳缺角的汐纹狸一直蹲在北汊老柳根上嗅着底泥。",
        tang: "白榆渡的船匠。一艘载满伤病水兽的青篷药船卡在旧港浅滩外，她正急着找能托船的道。",
        tao: "灵兽坊掌柜。先由小划子抢送上岸的两只脱水幼兽正喘得厉害，她守在后院水缸旁。"
      },
      gestures: [
        { id: "point", label: "抬手一指", desc: "寻常差遣，指给它一处水口。" }
      ],
      journal: [
        { day: 1, phase: "清晨", title: "封河退水", text: "官堤截了旧支流，白榆渡水位骤落。载着伤病水兽的青篷药船卡在旧港浅滩外，南汊水阔、北汊狭窄。" }
      ]
    };
  }

  function getArtKey(s) {
    if (s.mode === "ending") {
      if (s.flags.pilotUnlocked) return "dock";
      if (s.flags.shedUnlocked) return "shed";
      if (s.flags.clinicUnlocked) return "pair";
      return "bridge";
    }
    if (s.mode === "trial") return "dock";
    if (s.mode === "day3task") {
      if (s.day3Task?.kind === "pilot") return "bridge";
      if (s.day3Task?.kind === "shed") return "shed";
      if (s.day3Task?.kind === "clinic") return s.day3Task.step >= 1 ? "pair" : "yard";
      return "dock";
    }
    if (s.flags.justBreathed) return "sense";
    if (s.locationId === "dock") return "dock";
    if (s.locationId === "shop") return "shop";
    if (s.locationId === "yard") return s.flags.xiSharedHerb ? "pair" : "yard";
    if (s.locationId === "shed") return "shed";
    return "dock";
  }

  function getLocations(s) {
    const base = ["dock", "shop", "yard"];
    if (s.day === 3 && s.phase === "evening" && s.flags.shedUnlocked) {
      base.push("shed");
    }
    return base.map((id) => ({ ...PLACES[id], active: s.locationId === id }));
  }

  function getRoamScene(s) {
    const f = s.flags;
    if (s.day === 1 && s.phase === "morning") {
      if (s.locationId === "dock") {
        const lines = [
          "官堤昨夜合拢了旧支流，白榆渡退出一大片青灰浅滩。外港停着一艘吃水颇深的青篷药船，篷下不时传来水兽低弱的哀鸣。",
          "眼前通进旧港只剩两道浅口：南汊水面宽亮，北汊贴着老柳根却又窄又暗。缺耳的汐纹狸绕开亮水，独自蹲在北汊柳根边。岸桩旁斜靠着阿棠借给你的测水竹篙与一束蒲草。"
        ];
        if (f.probedSouth && f.probedNorth) {
          lines.push("方才两篙试出了底细：南汊水虽阔，底下全是吸船底的软淤泥；北汊窄虽窄，老柳根下却是一道硬实的青砂脊。");
        }
        return { title: "退水露出的两道浅汊", lines };
      }
      if (s.locationId === "shop") {
        return {
          title: "柜上的旧水痕图",
          lines: [
            "铺子里比平日燥热。陶娘从樟木箱底翻出一卷发黄的旧水痕图摊在柜面，上头画着百年前河道裁直前的旧水线。",
            "柜角瓷盆里浸着一叠散发清凉气的水薄荷湿布，是准备给脱水幼兽降温用的。"
          ]
        };
      }
      return {
        title: "后院的急诊水缸",
        lines: [
          "小划子先抢送上岸的一只幼鼋与一只小水狸，此刻正缩在后院大陶缸边发喘。河水一退，缸里缺了活水，水温比平时高出半截。",
          "陶娘忙着来回兑井水，额角见汗：「药船明天再进不了港，船舱里那几只可撑不住。」"
        ]
      };
    }

    if (s.day === 1 && s.phase === "evening") {
      if (s.locationId === "dock") {
        return {
          title: "滩头的吃水尺",
          lines: [
            "晚风掠过湿凉的滩涂，阿棠提着油灯在船边重刻吃水尺。明早有一波微涨的早潮，是药船进旧港唯一的空档。",
            "今夜只够踏实学一件事。若留在白榆渡帮阿棠校尺、约船帮敲声，明早引船时彼此能省去许多错漏。"
          ]
        };
      }
      if (s.locationId === "shop") {
        return {
          title: "浅碟里的砂振",
          lines: [
            "缺耳的汐纹狸趴在陶碟边，将一只前爪泡进微凉的清水里，两肩银纹映着油灯轻轻一闪。",
            "今夜只够踏实学一件事。留在铺里陪它练一晌共息，或许能借它的水感分辨水底硬砂与虚泥的回震。"
          ]
        };
      }
      return {
        title: "兑水的夜缸",
        lines: [
          "后院檐下吊着半明半暗的竹灯，急诊水缸里的幼鼋把头缩在壳里不肯吐气，水狸一听见水瓢响便发抖。",
          "今夜只够踏实学一件事。留下替陶娘守一夜急诊缸，能学会调水换气、稳住脱水幼兽的手法。"
        ]
      };
    }

    if (s.day === 2 && s.phase === "morning") {
      if (s.locationId === "dock") {
        return {
          title: "早潮微涨半尺",
          lines: [
            "天刚蒙蒙亮，早潮果然顶回半尺活水，不过半个时辰便会重新落下去。青篷药船已经解开锚缆，停在浅滩外等岸上人引水进港。",
            "阿棠站在跳板边朝你扬手：「引药船冲浅滩只有两声号子的空档——你要下滩引船，这就动身！」"
          ]
        };
      }
      if (s.locationId === "shop" || s.locationId === "yard") {
        return {
          title: "急诊缸告急",
          lines: [
            "外头早潮将至，后院急诊缸里的幼鼋却忽然翻身呛了水，同缸的小水狸受惊乱撞缸壁。陶娘双手沾满药泥，抬眼望你：",
            "「渡口药船正要趁潮进港，后院这口缸也离不得人。两头都占上午一晌，你择一处去。」"
          ]
        };
      }
    }

    if (s.day === 2 && s.phase === "evening") {
      if (f.pilotUnlocked) {
        if (s.locationId === "dock") {
          return {
            title: "药船泊进旧港",
            lines: [
              "青篷药船稳稳系在旧港木桩上，药童正忙着把船上水兽一筐筐抬进灵兽坊。阿棠把半张湿漉漉的旧港水路签塞进你手里：「明早落潮前还要送治好的幼兽回深水，夜潮浅滩这条路，只能请你来领。」",
              "缺耳小狸蹲在老柳根上舔净爪上的青砂，回头朝你轻甩了一下月牙尾鳍。"
            ]
          };
        }
        return {
          title: "旧港灯明",
          lines: [
            "药船进港后，灵兽坊一下子活泛起来。陶娘抽空赏了小狸两尾鲜鱼，它吃罢走过来，把沾着清砂的脑袋蹭了蹭你的袖口。",
            "明早夜潮微涨，你还要亲手领药船沿浅滩送返第一批水兽。"
          ]
        };
      }
      if (f.day2Route === "ward") {
        if (s.locationId === "yard") {
          return {
            title: "一捧清凉湿水草",
            lines: [
              "急诊缸里的水温终于稳住，幼鼋伸出细脖子缓缓吐出一串清泡，小水狸也贴在缸沿睡稳了。你靠在石阶边喘气，缺耳的汐纹狸从墙头跳下来，衔着一捧带着井水凉气的湿水草，轻轻贴在了你发烫的手腕上。",
              "陶娘把后院药匙交进你手里：「外港药船由老舵工拖进来了，明早我得去官堤外收药草。后院返港的这几只幼兽，明天你独立照料治缸。」"
            ]
          };
        }
        return {
          title: "后院托付给了你",
          lines: [
            "外港的药船下午靠老舵工和阿棠卸掉半舱货才勉强拖进旧港。陶娘正备着明早出外采药的背篓，把后院药匙郑重交给了你。"
          ]
        };
      }
      // 搁浅刮木线
      if (s.locationId === "dock") {
        return {
          title: "带黑泥的船底木刺",
          lines: [
            "早潮落尽，青篷药船吃不住南汊虚泥，虽靠众人拉纤拖回了外泊位，船底却蹭下了一片沾满黑泥的龙骨木刺。",
            "你手里攥着那片带泥木刺。阿棠正蹲在浅滩边打量药船过深的吃水线——若趁天黑前拿木刺去和她对吃水毛病，兴许今晚就能进船棚改平船底！"
          ]
        };
      }
      return {
        title: "浅滩搁浅之后",
        lines: [
          "袖里那片沾着黑淤泥的船底木刺已经半干。若想赶在明天落大潮前替药船解围，不妨趁暮色回白榆渡找阿棠查清吃水深浅。"
        ]
      };
    }

    if (s.day === 3 && s.phase === "evening") {
      return {
        title: "第三日暮色 · " + (PLACES[s.locationId]?.label || "白榆渡"),
        lines: [
          f.pilotUnlocked
            ? "旧港浅滩边插起了一排记号柳枝，船户们都记住了你和小狸夜里摸出来的那条青砂脊。"
            : f.shedUnlocked
              ? "船棚外的新平底船正轻快地浮在浅水里，阿棠笑着把改船的尺寸木尺挂在了你的案头。"
              : f.clinicUnlocked
                ? "后院三口急诊缸都清亮平稳，陶娘采药归来翻看你写下的调水记事，连连点头。"
                : "封河后的第三日渐入夜色，旧港水浅，但白榆渡人各自寻出了挨过旱季的门道。",
          "灯火亮起，你可以四处再走走，或在任意处落灯记下这三日小传。"
        ]
      };
    }
    return { title: "白榆渡", lines: ["旧港水退，浅滩微明。"] };
  }

  function getRoamObjects(s) {
    const f = s.flags;
    if (s.locationId === "dock") {
      const list = [
        {
          id: "tang",
          label: "船匠阿棠",
          description: "裤脚卷到膝上，小腿沾满滩泥，手里握着吃水尺，正盯着外港进退不得的青篷药船。"
        },
        {
          id: "shoal",
          label: "南汊与北汊浅滩",
          description: f.probedSouth && f.probedNorth
            ? "南汊水面虽阔，底下全是吸船底的软淤泥；北汊贴着老柳根窄得仅容一船，底下却是硬青砂。"
            : "退水后露出两道进港浅口：南汊亮阔平缓，北汊贴着老柳根窄暗起细纹。"
        },
        {
          id: "kit",
          label: "缺耳的汐纹狸",
          description: "左耳缺角、肩生三道银纹的小狸，对亮阔的南汊毫不在意，一直蹲在北汊老柳根上低头嗅着水底。"
        }
      ];
      if (s.day === 1) {
        list.unshift({
          id: "pole_tool",
          label: "测水竹篙与蒲草",
          description: hasItem(s, "probe_pole")
            ? "竹篙与蒲草已在手边，可以随时插进南汊、北汊亲手试一试滩底软硬与水流。"
            : "阿棠留在岸桩边的长竹篙与一束蒲草，正好拿去两道浅口试底。"
        });
      }
      return list;
    }
    if (s.locationId === "shop") {
      return [
        {
          id: "tao",
          label: "掌柜陶娘",
          description: "正忙着核对旧河床的水痕图与急诊药单，神情沉着。"
        },
        {
          id: "watermap",
          label: "旧水痕图",
          description: f.readWaterMap
            ? "图上清清楚楚标着百年前老河床的主砂脊，正好沿着如今北汊老柳根一路伸进旧港。"
            : "泛黄的宣纸卷，画着百年前官府裁直河道前留下的老水线。"
        },
        {
          id: "mintcloth",
          label: "水薄荷湿布",
          description: "浸在井水里的清凉粗布，敷在受热脱水的幼兽身旁能帮它们缓过一口气。"
        }
      ];
    }
    if (s.locationId === "yard") {
      return [
        {
          id: "tanks",
          label: "急诊水缸与幼兽",
          description: f.day2Route === "ward"
            ? "缸水清凉活泛，幼鼋与小水狸都稳住了气息，安安静静伏在石块旁。"
            : "大陶缸里水温发闷，先抢送上岸的幼鼋与小水狸正缩在角落里急喘。"
        }
      ];
    }
    return [];
  }

  function getRoamActions(s) {
    const f = s.flags;
    const actions = [];

    if (s.day === 1 && s.phase === "morning") {
      if (s.locationId === "dock") {
        if (!hasItem(s, "probe_pole")) {
          actions.push({
            id: "take_probe_pole",
            objectId: "pole_tool",
            label: "拿起测水竹篙与一束蒲草",
            cost: 0,
            detail: "可以亲自去南汊、北汊插篙试滩底软硬，再浸草测暗水。",
            run(api) {
              api.addItem({ id: "probe_pole", name: "测水竹篙与蒲草", note: "可插滩试底辨硬砂虚泥，也可浸草测细流走向。" });
              api.audio("craft");
              api.feedback("拿起了测水竹篙", [
                "你抄起岸桩边的长竹篙，腰间顺手别上一束蒲草。水面看着都浅，底下是硬砂还是软泥，须亲手插下去才作数。"
              ]);
            }
          });
        } else {
          if (!f.probedSouth) {
            actions.push({
              id: "probe_south",
              objectId: "shoal",
              label: "用竹篙插进南汊宽水探底",
              cost: 0,
              detail: "看看这条最宽敞的进港口底下托不托得住药船。",
              run(api) {
                api.flag("probedSouth", true);
                api.audio("water");
                api.journal("南汊虚泥吸底", "南汊水面宽亮，竹篙一插竟陷进半尺软烂黑泥，拔出都带吸力，满载药船进去必搁浅。");
                api.feedback("南汊底下全是虚泥", [
                  "你涉到浅岸，把竹篙笔直插进宽亮的南汊。手上一软，篙头竟毫无阻力地扎进半尺多深的黑淤泥里，往回拔时「咕叽」一声带着吸力！",
                  "这样软烂的虚泥，空划子兴许能滑过，吃水深的青篷药船一压上去准要被吸死。"
                ]);
              }
            });
          }
          if (!f.probedNorth) {
            actions.push({
              id: "probe_north",
              objectId: "shoal",
              label: "用竹篙插进北汊老柳根下探底",
              cost: 0,
              detail: "试一试小狸守着的那道窄暗水口底下是什么。",
              run(api) {
                api.flag("probedNorth", true);
                api.flag("xiSawProbe", true);
                api.audio("doubleKnock");
                api.addGesture({
                  id: "tap_sand",
                  label: "轻磕竹篙两下",
                  desc: "北汊柳根同试硬砂后，小狸认得这个辨砂脊的手势。"
                });
                api.addCoop("北汊老柳根下同试硬青砂，小狸记住了轻磕竹篙两下的手势");
                api.setBond("xi", "它亲眼看你在北汊柳根下探出青砂硬底，还凑过来用湿爪拍了拍竹篙，记住了你的手势。");
                api.journal("北汊硬砂托船", "北汊贴老柳根虽窄，竹篙一戳「笃笃」发响，底下是一道坚硬的青砂脊，能托住药船龙骨。");
                api.feedback("笃笃作响的青砂脊", [
                  "你走到小狸蹲守的北汊老柳根边，把竹篙斜斜一戳——「笃、笃！」清脆沉实的回震顺着竹竿传进虎口！底下没有半寸虚泥，是一道硬实平整的青砂脊。",
                  "蹲在柳根上的缺耳小狸耳朵一立，跳过来伸爪拍了拍你的竹篙，又低头嗅了嗅砂脊伸向旧港的方向。它知道你看懂了。"
                ]);
              }
            });
          }
        }
        if (!f.askedTangDrought) {
          actions.push({
            id: "ask_tang_drought",
            objectId: "tang",
            label: "问阿棠药船吃水与明早早潮",
            cost: 0,
            detail: "摸清药船能过几寸浅滩、何时有涨潮窗口。",
            run(api) {
              api.flag("askedTangDrought", true);
              api.audio("knock");
              api.journal("药船吃水与早潮", "青篷药船满载吃水二尺，明早有一波微涨半尺的早潮，只有两声号子的冲滩空档。");
              api.feedback("只有早潮这一线空档", [
                "阿棠指着外港吃水线：「药船满载一舱水箱，吃水二尺，硬砂底只要水过二尺二就能擦过去，沾上虚泥立刻完蛋。明早潮水回顶半尺，就那一阵工夫！」",
                "她晃了晃手里的吃水尺：「今晚我要重校吃水尺、约船帮敲声，你傍晚若有空可以过来学一手。」"
              ]);
            }
          });
        }
      }

      if (s.locationId === "shop") {
        if (!f.readWaterMap) {
          actions.push({
            id: "read_water_map",
            objectId: "watermap",
            label: "细读陶娘摊开的旧水痕图",
            cost: 0,
            detail: "对照百年前裁直河道前的老水线。",
            run(api) {
              api.flag("readWaterMap", true);
              api.journal("旧水痕图印证老河脊", "百年前的老河床主道正从北汊老柳根底下穿过，砂石压实百年不塌；南汊则是当年填河留下的回淤区。");
              api.feedback("百年前的老水线", [
                "你凑近泛黄的旧水痕图细辨。百年前官府裁直河道前，老河床的主水脉恰恰贴着北岸老柳根走，百年冲刷早把底下压成了一道硬砂脊；而如今看着最宽敞的南汊，图上竟标着一片积年浮泥坑！"
              ]);
            }
          });
        }
        if (!hasItem(s, "mint_cloth")) {
          actions.push({
            id: "take_mint_cloth",
            objectId: "mintcloth",
            label: "从瓷盆里拧一块水薄荷湿布带着",
            cost: 0,
            detail: "带着井水清凉与薄荷草香，能安抚脱水焦躁的水兽。",
            run(api) {
              api.addItem({ id: "mint_cloth", name: "水薄荷湿布", note: "带着井水清凉与水薄荷气味的粗布，可引焦躁幼兽定神。" });
              api.audio("water");
              api.feedback("袖里添了一块凉湿布", [
                "你拧干一块浸过井水的水薄荷湿布收进袖口。凉意透出布面，带着水兽熟悉的清草香。"
              ]);
            }
          });
        }
      }

      if (s.locationId === "yard") {
        if (!f.checkedTanks) {
          actions.push({
            id: "check_tanks",
            objectId: "tanks",
            label: "俯身看急诊水缸里的幼鼋与幼狸",
            cost: 0,
            detail: "察看它们的脱水与受惊情形。",
            run(api) {
              api.flag("checkedTanks", true);
              api.journal("急诊水缸缺活水", "先送上岸的幼鼋与幼狸因水温偏闷急喘不止。陶娘今夜守缸，明早也须有人搭手稳住缸水。");
              api.feedback("发闷的急诊缸", [
                "你把手指伸进缸沿试了试，水温果然偏闷。缸底的幼鼋紧闭双眼把头缩进壳里，旁边的小水狸听见瓢声就往缸角乱撞。陶娘叹道，今晚替她守缸可以学调水稳息的手法。"
              ]);
            }
          });
        }
      }

      actions.push({
        id: "drought_to_evening",
        label: "忙完上午杂活，等晚潮微落",
        cost: 1,
        detail: "进入第一日傍晚，今夜可择一门实用本事专心学透。",
        isPassTime: true,
        run(api) {
          api.audio("water");
          api.advancePhase();
          api.feedback("暮色覆浅滩", [
            "日影落进干涸半截的河床。今夜只够认真学一件事：在灵兽坊陪小狸共息辨砂振，去白榆渡随阿棠校吃水尺、约船帮敲声，或留在后院替陶娘守急诊水缸。"
          ]);
        }
      });
      return actions;
    }

    if (s.day === 1 && s.phase === "evening") {
      if (s.locationId === "shop") {
        actions.push({
          id: "d_train_breath",
          objectId: "tao",
          label: "陪汐纹狸共息，借水感辨底砂回震",
          cost: 1,
          detail: "合上它的呼吸节律，闭眼也能区分水下硬砂与软泥。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "breath");
            api.flag("justBreathed", true);
            api.audio("breath");
            api.addGesture({
              id: "share_breath",
              label: "掌心贴水借砂振",
              desc: "昨夜共息练出的水感，能隔着水辨明脚下砂脊走向。"
            });
            api.addCoop("第一夜在灵兽坊共息，借水感辨清硬砂与虚泥的回震");
            api.setBond("xi", "它把湿爪搭在你掌心，带你借到了滩底微弱的砂振回响。");
            api.journal("第一夜 · 共息辨砂振", "陪小狸共息一晌，闭眼能分清硬砂的清震与虚泥的沉闷。");
            api.advancePhase();
            api.feedback("水底两样回响", [
              "它把湿爪轻轻按进你掌心，三道银纹次第亮起。你闭上眼，顺着夜潮拍打浅滩的微颤细辨——北岸硬砂传回来的是清亮短震，南岸虚泥传回来的却是发闷的吸扯。",
              "明早引船过滩，闭着眼你也不会走错半步。"
            ]);
          }
        });
      }
      if (s.locationId === "dock") {
        actions.push({
          id: "d_train_scale",
          objectId: "tang",
          label: "跟阿棠校吃水尺，约好浅滩船帮暗号",
          cost: 1,
          detail: "听懂两短提篙、一长吃满的敲木声，明日引船不误分寸。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "pole");
            api.audio("doubleKnock");
            api.setBond("tang", "灯下一起校过吃水尺。你听懂了她浅滩行船的两短一长敲声，彼此心里有了底。");
            api.journal("第一夜 · 校尺约船声", "帮阿棠重校吃水尺，约好浅滩行船的暗号：两短声为提篙减沉，一长声为稳舵硬过。");
            api.advancePhase();
            api.feedback("两短提篙，一长稳过", [
              "桐油灯照着新刻的尺纹。阿棠屈指敲响船帮：「明天浅滩水急船重，听真了——两短声是你叫我压尾提船头减吃水，一长声是脚下硬砂稳了、放胆催桨！」"
            ]);
          }
        });
      }
      if (s.locationId === "yard") {
        actions.push({
          id: "d_train_tank",
          objectId: "tanks",
          label: "留下替陶娘守急诊水缸，学调水稳息",
          cost: 1,
          detail: "学会换凉水不惊兽的手法，顺带稳住脱水中暑的幼兽。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "hearth");
            api.audio("breath");
            api.addGesture({
              id: "calm_breath",
              label: "慢手贴缸稳息",
              desc: "陶娘教的调水安兽手法，水兽焦躁时能迅速让它定神。"
            });
            api.addXiMoment("第一夜替陶娘守急诊缸时，它叼来一片湿柳叶丢进缸边替你试水温");
            api.setBond("tao", "替她守了一夜急诊水缸，学会沿着缸壁溜凉水与稳息的手法，她对你刮目相看。");
            api.journal("第一夜 · 守缸学调水稳息", "跟陶娘学会了贴壁慢兑凉水与稳息安兽。夜深时小狸叼来一片湿柳叶帮你试了水温。");
            api.advancePhase();
            api.feedback("贴壁溜水，气不惊兽", [
              "陶娘教你把水瓢贴紧缸壁一寸寸溜进井水，不激起半点水花，再把手背贴在陶缸外壁随幼兽吐泡放慢呼吸。幼鼋竟试探着伸出脑袋，吐出一串匀称的气泡。",
              "熄灯前，缺耳小狸跳上缸沿，把一片凉丝丝的湿柳叶丢在水面，歪头看水温降下来才安心趴好。"
            ]);
          }
        });
      }
      actions.push({
        id: "d_night_rest",
        label: "今夜早歇，留足气力迎早潮",
        cost: 1,
        detail: "不再专练，直接迎来第二日早潮。",
        isPassTime: true,
        run(api) {
          api.flag("nightSkill", "rest");
          api.advancePhase();
          api.feedback("浅滩夜风", ["你在铺里早早歇下。明早早潮只涨半尺，渡口药船与后院急诊缸都在等着决断。"]);
        }
      });
      return actions;
    }

    if (s.day === 2 && s.phase === "morning") {
      if (s.locationId === "dock") {
        actions.push({
          id: "d_start_trial",
          objectId: "tang",
          label: "下滩引青篷药船趁早潮进旧港",
          cost: 0,
          detail: "早潮窗口只有两声号子。下场后占去整个上午，后院急诊缸将由陶娘独自应付。",
          run(api) {
            api.flag("justBreathed", false);
            api.flag("day2Route", "trial");
            api.startTrial();
          }
        });
      }
      if (s.locationId === "yard" || s.locationId === "shop") {
        actions.push({
          id: "d_ward_steady",
          objectId: s.locationId === "yard" ? "tanks" : "tao",
          label: "留在坊里守急诊缸 · 以贴壁溜水与稳息法救治幼兽",
          cost: 1,
          detail: "舍下浅滩引船，亲手帮陶娘稳住呛水发惊的幼鼋与幼狸。（占上午一晌）",
          run(api) {
            completeDroughtWard(api, "steady");
          }
        });
        actions.push({
          id: "d_ward_mint",
          objectId: s.locationId === "yard" ? "tanks" : "mintcloth",
          label: "留在坊里守急诊缸 · 用水薄荷湿布引幼兽自行入清缸",
          cost: 1,
          detail: "不硬捞惊兽，借清凉薄荷布引它们自己挪入新换的凉水缸。（占上午一晌）",
          run(api) {
            completeDroughtWard(api, "mint");
          }
        });
      }
      return actions;
    }

    if (s.day === 2 && s.phase === "evening") {
      if (f.pilotUnlocked) {
        actions.push({
          id: "d_prep_pilot",
          objectId: s.locationId === "dock" ? "tang" : "kit",
          label: "随阿棠记清夜潮时辰，备好明早领药船出港",
          cost: 1,
          detail: "进入第三日，在夜潮微涨时亲自掌领药船沿硬砂脊送幼兽入深水。（占傍晚一晌）",
          run(api) {
            api.audio("bell");
            api.advancePhase();
            api.startDay3Task("pilot");
          }
        });
        return actions;
      }
      if (f.day2Route === "ward") {
        actions.push({
          id: "d_prep_clinic",
          objectId: s.locationId === "yard" ? "tanks" : "tao",
          label: "收好后院药匙，备齐三口清缸候明早独立治兽",
          cost: 1,
          detail: "进入第三日，陶娘外出采药，你独立接手返港群兽的治缸与分养。（占傍晚一晌）",
          run(api) {
            api.audio("water");
            api.advancePhase();
            api.startDay3Task("clinic");
          }
        });
        return actions;
      }
      if (s.locationId === "dock" && hasItem(s, "hull_splinter")) {
        actions.push({
          id: "d_trace_hull",
          objectId: "tang",
          label: "拿带黑泥的船底木刺与阿棠核对吃水深浅",
          cost: 1,
          detail: "查出药船过深的吃水毛病，赶在落大潮前开船棚改平船底。（占傍晚一晌）",
          run(api) {
            api.flag("shedUnlocked", true);
            api.audio("craft");
            api.setBond("tang", "你拿着刮下的船底木刺帮她量准了过深的两寸吃水。她当晚就把船棚门敞开，邀你一起改平船底。");
            api.journal("傍晚查明吃水暗病", "拿带黑泥的龙骨木刺对准了吃水尺——药船尾舱压舱石太沉，多吃下两寸水。阿棠邀你明早进船棚改平船底。");
            api.advancePhase();
            api.startDay3Task("shed");
          }
        });
      }
      actions.push({
        id: "d_evening_free",
        label: "留着木刺歇息，等明早落潮再看",
        cost: 1,
        detail: "不再连夜查船，次日留在白榆渡处理余波。（占傍晚一晌）",
        isPassTime: true,
        run(api) {
          api.journal("暂歇候潮", "未连夜查验吃水，药船由老船工卸去半舱药材勉强缓住。");
          api.advancePhase();
          api.startDay3Task("free");
        }
      });
      return actions;
    }

    if (s.day === 3 && s.phase === "evening") {
      actions.push({
        id: "d_finish",
        label: "收铺落灯，写下这三日小传",
        cost: 1,
        detail: "合上封河局三日，记下你与人和兽新长出的日子。",
        run(api) {
          api.audio("bell");
          api.finishScenario();
        }
      });
    }
    return actions;
  }

  function completeDroughtWard(api, method) {
    api.flag("justBreathed", false);
    api.flag("day2Route", "ward");
    api.flag("wardMethod", method);
    api.flag("clinicUnlocked", true);
    api.flag("xiSharedHerb", true);
    api.audio(method === "steady" ? "breath" : "water");
    api.addItem({ id: "yard_key", name: "后院药匙", note: "陶娘出外采药前托付给你的后院钥匙。" });
    api.addXiMoment("第二日傍晚你守完急诊缸累得靠在石阶上，它衔来一捧带井水凉气的湿水草贴在你手腕上");
    api.setBond("tao", "你舍了早潮引船替她稳住急诊缸里的脱水幼兽，她放心将后院药匙与返港群兽交给了你。");
    api.setBond("xi", "见你满手药泥守着急诊缸，它专门衔来井水浸凉的湿水草贴在你发烫的手腕上。");
    api.journal("留坊守缸 · 稳住脱水幼兽", method === "steady"
      ? "贴壁慢兑井水再以稳息手法替幼鼋幼狸定神，缸水很快清稳，它们养成了听稳息便不乱撞的习惯。"
      : "把水薄荷湿布铺在新清缸沿，两只焦躁的幼兽嗅着凉香自己滑进清缸，没受半分惊吓。");
    api.state.locationId = "yard";
    api.advancePhase();
    api.feedback(method === "steady" ? "水凉气稳" : "嗅凉自入清缸", method === "steady" ? [
      "外港传来引船的号子声。你没有分神，贴着缸壁一寸寸溜进井水，手背贴缸放缓吐息。呛水的幼鼋慢慢把脖子伸直，吐出一串匀称的气泡，乱撞的小水狸也贴着你掌心那侧安静了下来。"
    ] : [
      "你没有伸手去捞惊慌的幼兽，只把带着井水凉气的水薄荷湿布搭在隔壁新换的清缸沿口。小水狸先耸鼻嗅了嗅，自己顺着凉布滑进清缸；幼鼋紧随其后，稳稳沉进清凉缸底。"
    ]);
  }

  // ==================== 封河局第二日：浅滩引药船（两声号子） ====================
  function createTrialState() {
    return {
      stage: "before1",
      inspected: {},
      playerPos: "north_sand",
      xiPos: "north_sand",
      gesture: "point",
      round1Lines: []
    };
  }

  function getTrialView(s) {
    const t = s.trial;
    const f = s.flags;
    if (t.stage === "before1") {
      const inspectables = [
        {
          id: "heron_tracks",
          label: "望向南汊宽水边的白鹭脚印",
          done: Boolean(t.inspected.heron_tracks),
          result: "南汊水面看着最宽最亮，可岸边两只落脚的白鹭每走一步都把细腿陷进软泥半尺深，抽脚时带出一股股黑浆。"
        },
        {
          id: "north_ripple",
          label: "俯看北汊老柳根下的窄水纹",
          done: Boolean(t.inspected.north_ripple),
          result: "北汊窄得只够一船勉强擦过，水面却清透见砂，浪纹贴着老柳根拉出一道笔直发亮的清流。"
        },
        {
          id: "xi_drought_look",
          label: "看蹲在北汊老柳根上的小狸",
          done: Boolean(t.inspected.xi_drought_look),
          result: "小狸四爪牢牢扣在北汊老柳根上，两肩银纹映着浅水闪个不停，对亮阔的南汊连眼皮都没抬一下。"
        }
      ];
      if (hasItem(s, "probe_pole")) {
        inspectables.push({
          id: "pole_recheck",
          label: "趁早潮再插竹篙试一遍北汊深浅",
          done: Boolean(t.inspected.pole_recheck),
          result: "竹篙「笃」一声点在硬青砂上，早潮果然顶涨了半尺——水深刚好过二尺三，硬砂托得住药船龙骨！"
        });
      }
      inspectables.push({
        id: "knock_medicine_boat",
        label: "敲船帮问阿棠药船满载吃水",
        done: Boolean(t.inspected.knock_medicine_boat),
        result: f.nightSkill === "pole"
          ? "你敲出两短声，阿棠立刻回了两下木响并高声报数：「满载吃水刚好二尺！只要底下硬实不陷泥，窄一寸我也撑得进去！」"
          : "外港风大，你喊了两声，阿棠只举起两根手指示意吃水深，让你赶紧把能走的水道定下来。"
      });

      return {
        badge: "引船 · 第一声号子前",
        stepIndex: 1,
        title: "早潮顶回半尺水",
        prose: [
          "青篷药船升起布帆缓滑至浅滩外，篷下伤病水兽的气息已很微弱。早潮顶回的半尺活水不过两声号子的光景。",
          "眼前南汊水阔如镜，北汊窄暗贴柳。别家帮工都在朝南汊招手，缺耳的汐纹狸却伏在北汊老柳根上纹丝不动。",
          "第一声号子前可自由察看，再把自己和小狸各派去一处。派出去的人和兽，要到下一声号子才回来。"
        ],
        inspectables,
        dispatch: {
          playerOptions: [
            { id: "north_sand", label: "立在北汊老柳根标砂脊", meta: "近处 · 贴近窄口，下一声前站稳" },
            { id: "boat_bow", label: "跃上青篷药船船头掌篙", meta: "外港 · 下一声前登船随行" },
            { id: "south_mud", label: "涉水去南汊宽水口引航", meta: "南岸较远 · 下一声前难折返" }
          ],
          xiOptions: [
            { id: "north_sand", label: "贴北汊柳根沿砂脊领水", meta: "就在柳根边 · 立刻入水" },
            { id: "south_mud", label: "游去南汊宽水口探路", meta: "南岸较远 · 下一声前才回" },
            { id: "boat_keel", label: "贴药船龙骨随船听回震", meta: "外港 · 随船同移" }
          ],
          gestureOptions: s.gestures
        }
      };
    }

    return {
      badge: "引船 · 第二声号子前",
      stepIndex: 2,
      title: "第一声号子已响",
      prose: t.round1Lines,
      inspectables: [],
      round2Actions: getTrialRound2Actions(s)
    };
  }

  function resolveTrialRound1(api, playerPos, xiPos, gesture) {
    const s = api.state;
    const t = s.trial;
    t.playerPos = playerPos;
    t.xiPos = xiPos;
    t.gesture = gesture;
    const f = s.flags;
    const lines = [];
    api.audio("horn");

    if (playerPos === "north_sand") {
      lines.push("第一声号子拉响。你逆着人群涉步站定在北汊老柳根水沿，手握竹篙准备替药船标出窄窄的硬砂脊。");
    } else if (playerPos === "boat_bow") {
      lines.push("第一声号子拉响。你一跃登上青篷药船船头，接过沉甸甸的前篙，迎着早潮朝滩口逼近。");
    } else {
      lines.push("第一声号子拉响。你涉水赶去宽亮的南汊口挥臂引航——脚底刚踩实便猛地一沉，半个小腿瞬间被黑淤泥牢牢吸住！");
    }

    if (xiPos === "north_sand") {
      if (gesture === "share_breath" && f.nightSkill === "breath") {
        lines.push("你掌心贴水送出共息节律。缺耳小狸三道银纹大亮，顺着老柳根硬砂脊游出一道笔直的银白水线，把整条能托船的窄道照得清清楚楚！");
      } else if (gesture === "tap_sand" && f.xiSawProbe) {
        lines.push("你轻磕竹篙两下。小狸立刻认出昨日试砂的手势，纵身滑入北汊清流，贴着硬砂脊最深的一线来回摆尾示位！");
      } else {
        lines.push("你指了指北汊柳根。本就盯死硬砂的小狸立刻入水，沿着砂脊最深处向前游去，回头催促船头跟紧。");
      }
    } else if (xiPos === "south_mud") {
      lines.push("你指它去南汊探水。小狸耳尖向后折紧，爪子在老柳根树皮上烦躁地刮了两下，回头望你一眼才不情愿地跳进浑浊的南汊，尾鳍刚扫到底便嫌弃地扬起一串黑泥。");
      api.addXiMoment("引药船时你派它去南汊虚泥口，它烦躁地刮了两下柳树皮才勉强游过去");
    } else {
      lines.push("小狸听你安排游到药船龙骨旁，紧贴着吃水线随船移动，两肩银纹紧盯着北汊那道清亮窄水。");
    }

    if (playerPos === "south_mud") {
      lines.push("眼看药船听你招手把船头偏往南汊，船底随时要压上吸人的黑淤泥！");
    } else {
      lines.push("早潮已到顶峰，药船离滩口只剩三丈，第二声号子前必须定下冲滩配合！");
    }

    t.round1Lines = lines;
    t.stage = "before2";
  }

  function getTrialRound2Actions(s) {
    const t = s.trial;
    const f = s.flags;
    const { playerPos, xiPos } = t;
    const list = [];

    if ((xiPos === "north_sand" || xiPos === "boat_keel") && (playerPos === "north_sand" || playerPos === "boat_bow")) {
      if (f.nightSkill === "breath") {
        list.push({
          id: "dr2_breath_guide",
          label: "掌心借砂振定准中线，领药船贴老柳根一气冲过北汊",
          detail: "借昨夜共息传来的硬砂回震，与小狸合手把药船稳稳送进旧港。",
          run(api) {
            completeDroughtWin(api, [
              "你合眼借着小狸传回的清亮砂振，稳稳报出每一寸偏左偏右的分寸。小狸在船头前半丈划出银纹水线，药船船底轻擦青砂「沙沙」作响，竟半寸没陷，一气滑进了旧港深水！",
              "舱里药童掀帘欢呼，阿棠丢下缆绳拍掌大笑，将明早夜潮领药船出港的水路签交进了你手里。"
            ], "借砂振与小狸合手领药船沿北汊硬砂道稳进旧港");
          }
        });
      }
      if (f.nightSkill === "pole") {
        list.push({
          id: "dr2_pole_knock",
          label: "敲出两短一长船帮暗号，请阿棠压尾提船头稳过北汊砂脊",
          detail: "昨晚校尺约好的暗号——船头抬起两寸，正好擦过硬砂最窄处！",
          run(api) {
            completeDroughtWin(api, [
              "你屈指敲出两短一长！船尾的阿棠闻声压舵提桨，沉重的药船船头微微昂起两寸，顺着小狸示出的清流紧擦老柳根滑了过去——「沙」地一声轻擦硬青砂，稳稳泊进旧港！",
              "围观的渡工看得鸦雀无声。阿棠收篙递来水路签：「有你这记暗号，明早夜潮送幼兽出港，船头归你！」"
            ], "以船帮暗号配小狸示位，抬船头稳过北汊硬砂脊");
          }
        });
      }
      list.push({
        id: "dr2_north_push",
        label: "挥篙标定北汊硬砂最深线，紧跟小狸领药船入港",
        detail: "顺着已经探明的硬砂脊，一步步把药船引入旧港。",
        run(api) {
          completeDroughtWin(api, [
            "你立稳竹篙一路标明北汊最深处，小狸在前头贴砂领水，阿棠咬牙连催三桨。青篷药船船底擦着硬青砂缓缓前滑，在早潮回落前最后一瞬稳稳滑进旧港深水！",
            "药童连忙掀篷透气，阿棠抹了把汗，把明早夜潮领船的水路签塞进你手里。"
          ], "标定北汊青砂脊，与小狸领药船在落潮前抢进旧港");
        }
      });
      return list;
    }

    if (playerPos === "south_mud" && xiPos === "north_sand") {
      list.push({
        id: "dr2_abort_south",
        label: "大喊摆手叫停药船，立刻改指北汊小狸守着的硬砂道",
        detail: "南汊泥太软！趁船头还没吃进虚泥，赶紧改指北汊！",
        run(api) {
          if (f.xiSawProbe || f.nightSkill === "breath" || f.nightSkill === "pole") {
            completeDroughtWin(api, [
              "你顾不得满腿黑泥，双臂交错猛力摆手喊停，直指北汊！阿棠一眼瞥见北汊老柳根下小狸划出的银亮水纹，急扳船舵硬生生扭过船头，顺着小狸领出的窄道抢在落潮前冲进了旧港！",
              "虽然险象环生，船里水兽一只没伤。阿棠喘定后笑着说，多亏小狸在北汊死守没动，明早夜潮还要靠你俩领路。"
            ], "及时喊停南汊改指北汊，靠小狸死守硬砂道抢救药船入港");
          } else {
            completeDroughtGround(api, [
              "你急忙挥手改指北汊，可药船已经顺势压进了南汊软泥口！「咕咚」一声闷响，船底死死咬进半尺淤泥动弹不得。",
              "众人齐力拉纤才趁潮把船拖回外泊位。你在船底摸出一片刮裂的龙骨木刺，沾满粘稠黑泥。"
            ]);
          }
        }
      });
    }

    list.push({
      id: "dr2_ground_south",
      label: "勉力护船硬冲，拖回船底刮裂的木刺细查",
      detail: "虚泥吃底太重，趁早潮还没落干先保住船身不翻。",
      run(api) {
        completeDroughtGround(api, [
          "青篷药船吃水太深，一进南汊虚泥便如坠铅块，船底传来一阵刺耳的刮擦声，在浅滩中央硬生生搁住了！",
          "你与阿棠跳进齐膝浑水齐力推船，好不容易赶在退干前把药船拖回外港。你从龙骨下抽出一片沾满黑淤泥的新刮木刺——这船尾舱吃水实在太深，须找法子改浅才过得了封河后的滩。"
        ]);
      }
    });
    return list;
  }

  function completeDroughtWin(api, lines, coop) {
    api.audio("bell");
    api.flag("pilotUnlocked", true);
    api.addItem({ id: "night_pass", name: "旧港浅滩水路签", note: "阿棠亲手交到你手里的夜潮领船签。" });
    api.addCoop(coop);
    api.setBond("tang", "你摸出北汊硬砂脊，在落潮前稳稳把满载病兽的药船领进了旧港。她把夜潮出港的领船签交给了你。");
    api.setBond("xi", "它认准了你懂看水底硬砂，领船时一路贴在最深处为你标线。");
    api.journal("第二日引船 · 药船稳过北汊", lines[lines.length - 1]);
    api.endTrial(lines, "青篷药船滑进旧港");
  }

  function completeDroughtGround(api, lines) {
    api.audio("craft");
    api.addItem({ id: "hull_splinter", name: "沾满黑泥的船底木刺", note: "药船搁浅时从龙骨下刮出的木刺，显出尾舱吃水过深的毛病。" });
    api.journal("第二日引船 · 南汊虚泥搁浅", "药船陷进南汊虚泥被迫退回外港，你拾得沾满黑泥的龙骨木刺，傍晚可找阿棠核对吃水深浅。");
    api.endTrial(lines, "龙骨刮出的黑泥木刺");
  }

  // ==================== 封河局第三日：三条全新可玩新身份玩法 ====================
  function createDay3Task(kind) {
    return { kind, step: 0, inspected: {}, choices: {} };
  }

  function getDay3TaskView(s) {
    const t = s.day3Task;
    const f = s.flags;

    if (t.kind === "pilot") {
      if (t.step === 0) {
        return {
          badge: "第三日新玩法 · 夜潮领药船",
          title: "黑水里亮起三道银纹",
          prose: [
            "寅时未尽，夜潮悄悄涨回浅滩。你立在药船船头，舱里载着陶娘连夜治好、急须回深水祖滩的几只幼鼋与水狸。",
            "河面漆黑如墨，老柳根影在夜雾里辨不清远近。正当你举灯寻找昨日砂脊时，缺耳的汐纹狸不等你的手势，自己轻跃入黑水，在船头前半丈缓缓游动，肩上三道银纹在暗水里划出一条清晰发亮的弧线！"
          ],
          inspectables: [
            {
              id: "night_water",
              label: "俯看黑水里小狸划出的银纹轨迹",
              done: Boolean(t.inspected.night_water),
              result: "夜潮把原本笔直的砂脊冲偏了半步。小狸没有照抄昨天的路线，而是贴着新露出的硬砂边缘游了一道柔和的弯弧。"
            },
            {
              id: "check_cargo",
              label: "回头听舱里幼兽的动静",
              done: Boolean(t.inspected.check_cargo),
              result: "舱里的幼鼋闻到了深水活气的味道，正轻轻扒着木筐边，只要平安过滩便能自己游回祖滩。"
            }
          ],
          actions: [
            {
              id: "dp_follow_arc",
              label: "信小狸新划出的弯弧，压篙绕开冲偏的虚泥带",
              detail: "不拘泥昨天的直线，顺着小狸今夜实探的银纹改道。",
              run(api) {
                api.flag("day3Result", "pilot_master");
                api.audio("bell");
                api.addXiMoment("第三年夜潮领药船出港时，它不等口令自己跳进黑水，靠三道银纹在暗河里为你划出冲偏后的新砂脊");
                api.addCoop("夜潮黑水之中，顺小狸自探的银纹弯弧平安送药船入深水");
                api.setBond("tang", "黑夜浅滩你也敢顺着小狸开出一条活路，阿棠在老柳根旁插下新水标，记作你俩开出的夜渡砂道。");
                api.journal("第三日领船 · 夜开浅滩砂道", "夜潮黑水里小狸主动跃水划出银纹引路，药船绕开冲偏的虚泥带平安送幼兽回深水。");
                api.endDay3Task("夜潮里的银纹航路", [
                  "你熄了晃眼的船头灯，只盯紧黑水里那三道游动的银纹，一篙一篙稳稳压船跟上。船底擦着硬青砂轻巧拐过弯弧，竟没有半点阻滞便滑进了宽阔深水！",
                  "船停稳时，幼鼋们顺着放低的踏板先后滑入春江。缺耳小狸爬回船头，抖落一身夜露，把脑袋轻轻顶在了你的膝盖上。"
                ]);
              }
            },
            {
              id: "dp_straight",
              label: "仍按昨日记下的直线硬闯，同时敲船帮叫阿棠随时提篙",
              detail: "求快抢在退潮前出滩，凭默契防备擦底。",
              run(api) {
                api.flag("day3Result", "pilot_recovered");
                api.audio("doubleKnock");
                api.addXiMoment("第三年夜潮里见船头擦上新淤泥，它贴着龙骨奋力拨开暗流帮船脱出浅口");
                api.journal("第三日领船 · 急渡出浅滩", "按昨日直线行船微擦冲偏淤泥，靠阿棠提篙与小狸贴水助推仍平安送幼兽入深水。");
                api.endDay3Task("险过夜潮浅滩", [
                  "船尾在弯角微蹭了一下新冲来的浮泥。你立刻连敲两短声，阿棠应声压舵，小狸也在船底猛力一顶水势，药船轻晃两下便冲进深水！",
                  "幼兽们顺利游回深江。阿棠笑着递来姜茶：「河床一夜一变，往后夜里行船，小狸的银纹比昨天的旧图更准。」"
                ]);
              }
            }
          ]
        };
      }
    }

    if (t.kind === "shed") {
      if (t.step === 0) {
        return {
          badge: "第三日新玩法 · 船棚改平船底",
          title: "削去多吃下的两寸水",
          prose: [
            "天刚亮，船棚里已刨花满地。药船翻扣在木架上，底板那道黑泥刮痕触目惊心。阿棠递给你墨斗与尺子：「封河不是一天两天，旧港以后水都浅。今天咱俩亲手改它的吃水！」"
          ],
          inspectables: [
            {
              id: "ballast",
              label: "拆开尾舱底板看压舱石",
              done: Boolean(t.inspected.ballast),
              result: "尾舱里塞着四块旧青石压舱，把船尾硬生生多压下去两寸半，正是昨儿在浅滩咬泥的祸首。"
            },
            {
              id: "keel_shape",
              label: "摸一摸龙骨刮毛的木棱",
              done: Boolean(t.inspected.keel_shape),
              result: "尖龙骨适合走大江急浪，进浅滩却容易扎进泥里；若包上一层宽平樟木托板，吃水能立刻浅下三寸。"
            },
            {
              id: "xi_check_board",
              label: "看小狸在船棚木料堆里扒出什么",
              done: Boolean(t.inspected.xi_check_board),
              result: "小狸钻进木料架底下，用嘴叼出一块轻韧耐泡的旧杉木滑板推到你脚边——这块木头比重极轻，正适合铺成防陷托底！"
            }
          ],
          actions: [
            {
              id: "ds_flat_light",
              label: "卸去半数压舱石，再钉上宽平杉木托底板试水",
              detail: "吃水直降三寸，既能稳托药箱，又不再扎进虚泥。",
              run(api) {
                api.flag("day3Result", "shed_master");
                api.audio("bell");
                if (api.state.day3Task.inspected.xi_check_board) {
                  api.addXiMoment("第三日在船棚改平船底时，它自己从木架底下叼出一块极轻耐泡的旧杉木板推给你");
                }
                api.addItem({ id: "flat_gauge", name: "阿棠赠的浅滩改船木尺", note: "记着平底浅吃水尺寸的船棚木尺。" });
                api.addCoop("在船棚里与小狸一同挑木改平药船船底，成功试过浅滩");
                api.setBond("tang", "你亲手替药船卸石加平托板，下水试滩吃水整整浅了三寸。她把改船的尺寸木尺赠给了你。");
                api.journal("第三日船棚 · 改平船底试滩大成", "卸去尾舱多余压舱石并加装平底托板，药船下水后稳稳滑过浅滩不再陷泥。");
                api.endDay3Task("轻滑过滩的平底船", [
                  "卸下两块沉青石、钉牢涂满桐油的宽平托板，推船入水那一刻，阿棠低头一看水尺便笑出了声——吃水整整浅了三寸！",
                  "小狸跃上船头迎风一蹲，药船载满药箱竟在原本搁浅的浅滩上轻巧滑了过去。阿棠把刻满记号的改船木尺插进你腰带：「封河年头最缺会改浅底船的匠人，船棚往后算你半个东家。」"
                ]);
              }
            },
            {
              id: "ds_hull_patch",
              label: "只修平龙骨毛刺、重涂防泥桐油，保留压舱稳性",
              detail: "大江里更稳，浅滩上需靠轻载慢慢过。",
              run(api) {
                api.flag("day3Result", "shed_good");
                api.audio("craft");
                api.journal("第三日船棚 · 补漆修龙骨", "修平了龙骨刮痕并涂厚桐油，虽吃水仍略深，但配轻载已能稳稳进出旧港。");
                api.endDay3Task("修整一新的龙骨", [
                  "你把刮毛的龙骨细细刨平，刷足三道生桐油。下水试船时船身极稳，只要分两趟轻载，便能安安稳稳进出旧港。",
                  "阿棠递来一块抹布替你擦手，说头一回进船棚就能把龙骨刨得这样齐整，这手艺你已经吃进手里了。"
                ]);
              }
            }
          ]
        };
      }
    }

    if (t.kind === "clinic") {
      return {
        badge: "第三日新玩法 · 掌钥治水缸",
        title: "返港群兽交到了你手里",
        prose: [
          "陶娘天亮便背篓去官堤外采退热草。药童从旧港药船抬进三只急须分缸静养的水兽——一只燥热的幼鼋、两只挤在一起发抖的小水狸。",
          "后院三口缸都在你手里，该如何替它们调水安神？"
        ],
        inspectables: [
          {
            id: "check_temp",
            label: "伸手试三口陶缸的水温与活气",
            done: Boolean(t.inspected.check_temp),
            result: "东边背阴缸凉透静水，适合燥热脱水的幼鼋；西边晒着半缕晨光的浅缸最合两只受惊小水狸藏身。"
          },
          {
            id: "check_xi_help",
            label: "看门边的缺耳小狸在做什么",
            done: Boolean(t.inspected.check_xi_help),
            result: "小狸跳上浅缸沿，拿尾巴轻轻拨动水面激起一圈极细的活水纹——原本发抖的两只小水狸一听见同类拍水的声响，立刻探出了湿鼻子！"
          }
        ],
        actions: [
          {
            id: "dc_split_calm",
            label: "按习性分缸调水，借小狸拍水声与稳息法逐一安顿",
            detail: "幼鼋入背阴凉缸，两只小水狸入晨光浅缸，不慌不忙把第一批返港群兽全稳下来。",
            run(api) {
              api.flag("day3Result", "clinic_master");
              api.audio("bell");
              api.addXiMoment("第三日你独立分缸照料返港群兽时，它跳上缸沿拿尾鳍轻轻拨出活水声，替你唤出了躲在角落发抖的小水狸");
              api.addCoop("后院独立治水缸，借小狸拍水呼应稳住返港的三只病兽");
              api.setBond("tao", "采药归来见三口缸清亮稳妥、幼兽个个开口进食，她正式把后院医兽的半本手札抄给了你。");
              api.journal("第三日治缸 · 独当一面稳群兽", "将燥热幼鼋与受惊水狸分缸调水，小狸主动拍水安抚同类。三只幼兽全部转稳开口进食。");
              api.endDay3Task("清亮平稳的三口缸", [
                "你把幼鼋轻安进背阴凉缸，又将两只小水狸放进带浅石的晨光缸。缺耳小狸蹲在缸沿拿月牙尾鳍轻轻点水，两只小家伙听见熟稔的水声，竟然一起凑上来乖乖吃下了你递去的碎鱼肉。",
                "傍晚陶娘背着满篓药草推门回来，一见满院安静吐泡的水缸，笑着从怀里摸出一册手抄的《水兽调息录》放到你手上。"
              ]);
            }
          }
        ]
      };
    }

    return {
      badge: "第三日 · 浅滩余波",
      title: "旧河床留下的水线",
      prose: [
        "封河第三日，白榆渡的浅滩仍未涨回旧日水位。你沿着北汊老柳根走了一遭，缺耳小狸紧跟着你跳上青砂岸，回头望了望外港起伏的药船。"
      ],
      inspectables: [],
      actions: [
        {
          id: "df_mark_sand",
          label: "沿着北汊硬砂脊插一排柳枝标桩，留给后来过船的人",
          detail: "把这两日探出的硬砂道实实在在记在水面上。",
          run(api) {
            api.flag("day3Result", "free_clue");
            api.audio("craft");
            api.addXiMoment("第三日陪你插标桩时，它每次都先游到砂脊边缘停住，替你定准插枝的位置");
            api.journal("第三日 · 插柳标砂道", "和小狸沿北汊硬砂脊插下一排标桩，往后封河退水，过船的人便有了准头。");
            api.endDay3Task("一排指路的青柳枝", [
              "你每往前插一根柳枝，缺耳小狸便先滑进浅水停在砂脊边缘替你定准位置。不到半晌，北汊窄口便立起了一排迎风摇晃的青柳标。",
              "阿棠隔岸冲你摆手致意。这一回虽未站上药船船头，你和小狸留下的这排标桩，已经成了封河年头白榆渡最顶用的水路记号。"
            ]);
          }
        }
      ]
    };
  }

  function buildEnding(s) {
    const f = s.flags;
    let title, identity, lines, tomorrow;

    if (f.pilotUnlocked) {
      title = "黑水里的银纹砂道";
      identity = "封河浅滩 · 药船夜渡领水人";
      lines = [
        "官堤封了旧河，大船都望滩兴叹，白榆渡却多了一条只有你和缺耳汐纹狸走得通的硬砂窄道。从老柳根下的两声竹篙，到夜潮黑水里那一弧银纹，药船一趟趟稳稳进出旧港。",
        "河床虽在变，你已经学会不再只看水面平阔，而是低头探底、听懂身边那只灵兽递来的分寸。"
      ];
      tomorrow = "明日起，凡封河退水期进出白榆渡的药船与粮划，都由你来定水标。";
    } else if (f.shedUnlocked) {
      title = "浅下三寸的平底船";
      identity = "阿棠船棚 · 浅滩改船匠";
      lines = [
        "一片沾着黑泥的船底木刺，引你进了阿棠的船棚。卸去沉石、钉上小狸从木架下叼出的轻杉托板，原本进不了旧港的药船竟轻巧滑过了浅滩。",
        "封河年头水越浅，会改平底船的手艺就越值钱。阿棠把刻着尺寸的改船木尺交给了你，船棚里从此亮着两盏灯。"
      ];
      tomorrow = "明日起，各地搁浅在旧河滩头的船户陆续找上门来，你和阿棠的船棚再也不愁没活干。";
    } else if (f.clinicUnlocked) {
      title = "满院清亮的水缸";
      identity = "灵兽坊后院 · 掌钥治缸人";
      lines = [
        "药船卡在滩外的三日，你把功夫全花在了后院三口急诊缸上。贴壁溜水、水薄荷湿布、加上小狸主动蹲在缸沿拍出的活水声，救活了一批批脱水受惊的幼兽。",
        "陶娘把亲手抄录的《水兽调息录》放到你案头。此后封河旱季，凡是水兽中暑脱水，白榆渡人第一个便会叩响后院这扇门。"
      ];
      tomorrow = "明日起，你正式替陶娘分管后院急诊缸，也开始收留因封河失巢的迁徙幼兽。";
    } else {
      title = "老柳根旁的青柳标";
      identity = "白榆渡 · 识砂行客";
      lines = [
        "三日封河局落幕，你与缺耳小狸沿北汊硬砂脊插下的那排青柳枝迎风立在浅水里，替后来的船户指明了避开虚泥的路。",
        "同样的渡口，换了退水封河的难题，前一回学来的眼力竟真派上了用场。"
      ];
      tomorrow = "明日可以重游封河局再试另一条路，或回到春汛局细品桥下那声铃。";
    }

    const aspObj = ASPIRATIONS.find((a) => a.id === s.aspiration);
    return {
      id: f.pilotUnlocked ? "drought_pilot" : f.shedUnlocked ? "drought_shed" : f.clinicUnlocked ? "drought_clinic" : "drought_free",
      scenarioTitle: "封河局 · 浅滩渡药船",
      title,
      identity,
      lines,
      tomorrow,
      aspirationText: aspObj ? aspObj.label : "顺着浅滩所见定主意"
    };
  }

  window.DuchunScenarios = window.DuchunScenarios || {};
  window.DuchunScenarios.drought = {
    id: "drought",
    name: "封河局 · 浅滩渡药船",
    subtitle: "第二局 · 官堤封了旧河，药船卡在浅滩外，得认旧水线、试硬砂",
    intro: [
      "换了一年局势。官堤截断旧河支流，白榆渡一夜退水露出大片浅滩。满载伤病水兽的青篷药船进不了旧港，南汊亮阔，北汊贴着老柳根却又窄又暗。",
      "同样的渡口与人兽，全新的难题。这三日，你打算先替自己挣来哪一样？"
    ],
    aspirations: ASPIRATIONS,
    aliases: ALIASES,
    places: PLACES,
    initialState,
    getArtKey,
    getLocations,
    getRoamScene,
    getRoamObjects,
    getRoamActions,
    createTrialState,
    getTrialView,
    resolveTrialRound1,
    createDay3Task,
    getDay3TaskView,
    buildEnding
  };
})();
