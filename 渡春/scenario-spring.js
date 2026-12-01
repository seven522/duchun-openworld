(() => {
  "use strict";

  const PLACES = {
    dock: { id: "dock", label: "白榆渡", note: "石桥、水尺与阿棠的船" },
    shop: { id: "shop", label: "灵兽坊", note: "陶娘的铺子与柜下空窝" },
    yard: { id: "yard", label: "后院", note: "药炉、旧笼与伤脚幼兽" },
    boat: { id: "boat", label: "领水船头", note: "雾江分流，由你掌篙", special: true },
    shed: { id: "shed", label: "阿棠的船棚", note: "待修春汛船与绳料架", special: true },
    clinic: { id: "clinic", label: "掌钥后院", note: "陶娘出诊，独立接诊", special: true }
  };

  const ASPIRATIONS = [
    { id: "pilot", label: "挣跟船远行的领水资格", note: "站上春汛船头，自己辨一条水路。" },
    { id: "craft", label: "学门在渡口修船配缆的手艺", note: "摸清船木与缆绳，挣一趟属于自己的船。" },
    { id: "home", label: "挣两只灵兽肯回来的住处", note: "守住坊里的安稳，学会照料受惊的小兽。" },
    { id: "wander", label: "先到渡口走走看，顺着河水定主意", note: "不急着下定论，三日里见什么算什么。" }
  ];

  const ALIASES = {
    grass: ["一束蒲草", "蒲草", "干草"],
    kit: ["缺耳的汐纹狸", "汐纹狸", "小狸", "缺耳朵", "湿爪", "银纹"],
    tang: ["船匠阿棠", "阿棠", "春汛船", "铜铃", "葫芦"],
    pier: ["西桥墩", "石阶", "水尺", "石角"],
    tao: ["掌柜陶娘", "陶娘", "药碗"],
    nest: ["空窝", "旧蒲草", "半尾鱼", "干草"],
    dish: ["陶碟", "水珠"],
    injured: ["伤脚幼兽", "青布条", "旧笼", "柳条笼"],
    hearth: ["药炉", "煎药炉", "干布"]
  };

  function hasItem(s, id) {
    return s.items.some((item) => item.id === id);
  }

  function hasGesture(s, id) {
    return s.gestures.some((g) => g.id === id);
  }

  function initialState() {
    return {
      locationId: "dock",
      bonds: {
        xi: "左耳缺了一角的汐纹狸，还习惯自己拿主意，正盯着西桥墩脚下的水。",
        tang: "白榆渡的船匠，正忙着为春汛船招领水人，说话干脆利落。",
        tao: "灵兽坊掌柜，雇你帮三天短工，后院还压着一只待换药的伤脚幼兽。"
      },
      gestures: [
        { id: "point", label: "抬手一指", desc: "寻常差遣，指给它一处去向。" }
      ],
      journal: [
        { day: 1, phase: "清晨", title: "初至白榆渡", text: "来白榆渡灵兽坊帮三天短工。春水涨过石阶，蒲草顺水往东，柜脚下那只缺耳汐纹狸却沿岸往西走。" }
      ]
    };
  }

  function getArtKey(s) {
    if (s.mode === "ending") {
      if (s.flags.pilotUnlocked) return "bridge";
      if (s.flags.shedUnlocked) return "shed";
      if (s.flags.clinicUnlocked) return "pair";
      return "dock";
    }
    if (s.mode === "trial") return "bridge";
    if (s.mode === "day3task") {
      if (s.day3Task?.kind === "pilot") return "bridge";
      if (s.day3Task?.kind === "shed") return "shed";
      if (s.day3Task?.kind === "clinic") return s.day3Task.step >= 2 ? "pair" : "yard";
      return "dock";
    }
    if (s.flags.justBreathed) return "sense";
    if (s.locationId === "dock") return s.day === 1 && s.phase === "morning" ? "bridge" : "dock";
    if (s.locationId === "shop") return "shop";
    if (s.locationId === "yard") return s.flags.xiSharedFish ? "pair" : "yard";
    if (s.locationId === "shed") return "shed";
    if (s.locationId === "boat") return "bridge";
    if (s.locationId === "clinic") return "pair";
    return "dock";
  }

  function getLocations(s) {
    const base = ["dock", "shop", "yard"];
    if (s.day === 3 && s.phase === "evening") {
      if (s.flags.shedUnlocked) base.push("shed");
    }
    return base.map((id) => ({ ...PLACES[id], active: s.locationId === id }));
  }

  function getRoamScene(s) {
    const f = s.flags;
    if (s.day === 1 && s.phase === "morning") {
      if (s.locationId === "dock") {
        const lines = [
          "春水漫过白榆渡最下两级石阶。河面上的蒲草打着旋儿顺水往东，缺耳的汐纹狸却沿着湿青石一路往西桥墩走。",
          "船匠阿棠坐在篷船边理绳，脚旁搁着一只拴了铜铃的旧葫芦。岸边石阶脚下堆着刚割下来的一束蒲草。"
        ];
        if (f.dryGrassTested && f.wetGrassTested) {
          lines.push("方才试过的两根草去向截然相反：干的顺表流漂东，浸透的那根却贴着石脚钻回了西桥墩下。");
        }
        return { title: "东去的草，西走的狸", lines };
      }
      if (s.locationId === "shop") {
        return {
          title: "柜台下的空窝",
          lines: [
            "铺子里飘着晒干水薄荷的气味。掌柜陶娘正低头拨秤砣，柜脚边的空窝里藏着半尾鱼，上面细细盖了一层旧蒲草。",
            "一只裂纹陶碟搁在窝旁。方才小狸舔过水，碟壁上还挂着一颗迟迟不肯落下的水珠。"
          ]
        };
      }
      return {
        title: "后院的青布条",
        lines: [
          "后院比前铺静些，屋檐下支着一只微温的煎药炉。柳条旧笼挪在背风处，里面缩着一只后脚裹着青布条的幼兽。",
          "听见院门轻响，它立刻屏住气往草窝深处退，干布与温药碗搁在石凳上，等着明早换药。"
        ]
      };
    }

    if (s.day === 1 && s.phase === "evening") {
      if (s.locationId === "dock") {
        return {
          title: "灯下的旧船篙",
          lines: [
            "暮色漫过石桥，春汛船头点起一盏桐油灯。船匠阿棠把一根磨毛的竹篙架在船沿上，正拿麻绳一圈圈重新缠紧。",
            "今夜只够踏实学一件事。若留在白榆渡帮阿棠修篙，兴许能听懂她水上那套船帮暗号。"
          ]
        };
      }
      if (s.locationId === "shop") {
        return {
          title: "晚潮拍岸时",
          lines: [
            "铺门掩了半扇，柜脚下的汐纹狸洗净胡须，蹲在陶碟旁安静望着门外涨起的夜潮，两肩银纹映着微光。",
            "今夜只够踏实学一件事。陶娘说，此时铺里最静，正适合陪小狸安安静静练一晌共息。"
          ]
        };
      }
      return {
        title: "檐下一炉药",
        lines: [
          "夜风吹进后院，煎药炉咕嘟作响。伤脚幼兽把脑袋埋进前爪，偶尔被远处的船号惊得肩头一颤。",
          "今夜只够踏实学一件事。掌柜陶娘正在添炭，若留下替她看炉子值一夜，能学到帮受惊幼兽稳息的手法。"
        ]
      };
    }

    if (s.day === 2 && s.phase === "morning") {
      if (s.locationId === "dock") {
        return {
          title: "春汛船招领水人",
          lines: [
            "桥头已聚了七八个散修和几只水兽，都在盯着阿棠手里那只系着铜铃的葫芦。春水比昨天又涨了半尺，桥洞下回流翻涌。",
            "缺耳的汐纹狸蹲在你脚边，两耳朝向西桥墩。阿棠抬手招呼你：「试渡这就开场，要下场就站到石阶上来。」"
          ]
        };
      }
      if (s.locationId === "shop") {
        return {
          title: "两头都要人手",
          lines: [
            "外头隐约传来白榆渡的喧哗，铺子里却沉静得多。陶娘把熬好的药膏盛进青瓷碗，听着后院幼兽低低的喘气声。",
            "「今天渡口选领水人，后院这小的也必须趁上午换药。」她没留你，只把选择摊开，「两头都占一晌，你自己拿主意。」"
          ]
        };
      }
      return {
        title: "渗湿的药布",
        lines: [
          "晨光斜照进后院。伤脚幼兽高热刚退，缠在后脚上的青布条已经渗湿，必须趁上午拆换，否则伤口要发炎。",
          "陶娘备好了干布与药膏，一人按不住这胆小的家伙。若留在坊里值守，便要错过桥头这场试渡。"
        ]
      };
    }

    if (s.day === 2 && s.phase === "evening") {
      if (f.pilotUnlocked) {
        if (s.locationId === "dock") {
          return {
            title: "船头留给了你",
            lines: [
              "晚霞把河面染成铅灰。阿棠挪开自己那根长篙，把春汛船头的铜领水牌递进你手里：「明早大雾，你掌第一趟领水船。」",
              "缺耳的汐纹狸伏在跳板边舔爪，尾尖的月牙鳍一收一放，偶尔抬头望一眼下游起雾的水面。"
            ]
          };
        }
        return {
          title: "赢下试渡之后",
          lines: [
            "陶娘听说了桥头铜铃先在船头响起的事，笑着多切了半尾鲜鱼赏给小狸。小狸吃完，竟主动蹭到你膝头，把下巴搭上来闭了眼。",
            "明早要替春汛船领水过雾江，今晚可以在坊里陪它养神，也可去白榆渡随阿棠看一遍水势。"
          ]
        };
      }
      if (f.day2Route === "ward") {
        if (s.locationId === "yard") {
          return {
            title: "它推来自己的那份鱼",
            lines: [
              "新换的药布干爽贴服，伤脚幼兽吃饱后在干窝里睡沉了。你守完灶台回到檐下歇脚，缺耳的汐纹狸从门缝钻进来，先看了看睡熟的同窝，随后叼起属于自己的那半尾鱼，轻轻推到了你手边。",
              "掌柜陶娘把一柄磨得温润的铜钥匙放在你掌心：「明早镇西耕牛难产我得出诊半天。后院钥匙留给你，若有客人抱幼兽上门，你独立接第一单。」"
            ]
          };
        }
        if (s.locationId === "dock") {
          return {
            title: "渡口散场之后",
            lines: [
              "白榆渡的喧哗已经散尽。阿棠正在船尾收拾铜铃和空葫芦，见你过来，顺口提起上午是一位老渡工家养的水獭借着水势赢了试渡。",
              "「你没下场，想必是留着帮陶娘按那只伤脚的了。」她摆摆手，「后院那把钥匙，陶娘可从没轻易交给短工。」"
            ]
          };
        }
        return {
          title: "掌柜的托付",
          lines: [
            "前铺收了秤，陶娘正在清点明早出诊要带的药包，后院的药案留得齐齐整整，只等你明天自己开门迎客。",
            "小狸蹲在门坎上，时不时回头望你一眼，像是已经认准了你这双肯停下来等它的手。"
          ]
        };
      }
      // 空葫芦断绳傍晚
      if (s.locationId === "dock") {
        return {
          title: "手里那截磨毛的断绳",
          lines: [
            "试渡散场后，白榆渡冷清下来。阿棠正蹲在船头检点上午捞回来的空葫芦，眉头微皱。",
            "你袖里还捏着那截磨得起毛的断铃绳。西桥墩岸边水退了一寸，此时沿石岸追查磨绳的石角，兴许还能赶在开船前查出名堂。"
          ]
        };
      }
      return {
        title: "试渡余波",
        lines: [
          "铺子里灯火微黄。陶娘递给你一碗热姜茶，看你摊在掌心的半截毛口断绳，说道：「绳不是刀割的，倒像是水里硬棱一下下蹭开的。」",
          "若想查个水落石出，趁天还没彻底黑，还能回白榆渡沿西桥墩石岸找找磨绳的石角。"
        ]
      };
    }

    // 第三日傍晚自由走访
    if (s.day === 3 && s.phase === "evening") {
      if (s.locationId === "dock") {
        const extra = f.pilotUnlocked
          ? "岸边几个老船工见你经过，都笑着抬手招呼一声「领水人」。阿棠把写着你和小狸爪印的渡簿摊在舱顶晾墨。"
          : f.shedUnlocked
            ? "船棚的门半掩着，里面那条刚修配过的新缆小船正静静系在浅水桩上，绳扣吃水极稳。"
            : f.clinicUnlocked
              ? "阿棠听说你今早独自替盐客的幼兽拔了苇刺，朝你竖了竖拇指，又说起早雾里那趟领水船遇上暗桩差点刮底的惊险事。"
              : "春汛船队陆续点起桅灯，三日短工眼看就要到头，河面上漂着远远近近的铃声。";
        return {
          title: "第三日暮色 · 白榆渡",
          lines: [extra, "暮色漫上石桥，你可以再走走看看，也可以在任意处落灯收尾，记下这三日的小传。"]
        };
      }
      if (s.locationId === "shed") {
        return {
          title: "第三日暮色 · 阿棠的船棚",
          lines: [
            "桐油灯照着一地新刨花。你亲手修配过的船缆齐整盘在木架上，阿棠把那把刻着小记号的木刨留在了案头。",
            "小狸蹲在门坎边，尾巴搭在干刨花上，听着棚外春水轻拍船舷。"
          ]
        };
      }
      if (s.locationId === "yard") {
        return {
          title: "第三日暮色 · 后院",
          lines: [
            f.clinicUnlocked
              ? "陶娘出诊回来了，翻开小账簿细看你亲手记下的第一单，眼角笑出细纹。伤脚幼兽已经能自己蹦上石阶，和小狸挨在一起理毛。"
              : "檐下药炉已熄，伤脚幼兽换过药后精神好了不少，正隔着草窝打量门边的小狸。",
            "三日将尽，这处院落已不再像第一天那样陌生。"
          ]
        };
      }
      return {
        title: "第三日暮色 · 灵兽坊",
        lines: [
          "灯芯结了花，陶娘收起斗秤，柜面留着一点白日的暖。小狸伏在陶碟旁，左耳缺角在灯光下清清楚楚。",
          "这三日你在白榆渡亲手做过的事，都已经落在了人和兽心里。"
        ]
      };
    }

    return { title: "白榆渡", lines: ["春水悠悠，石桥如旧。"] };
  }

  function getRoamObjects(s) {
    const f = s.flags;
    if (s.locationId === "dock") {
      const list = [
        {
          id: "tang",
          label: "船匠阿棠",
          description: f.nightSkill === "pole"
            ? "赤脚坐在船沿理缆。昨晚一块儿修过船篙后，她看你的眼神多了几分同船人的熟稔。"
            : "赤脚坐在篷船沿边，指节带着常年拉缆磨出的薄茧，手里正盘着拴铜铃的细绳。"
        },
        {
          id: "pier",
          label: "西桥墩与水尺",
          description: f.sawPierEdge
            ? "西桥墩背水侧石脚发暗，水下藏着一道粗糙的新石棱，暗流总往那里打旋。"
            : "石桥西墩浸在春水里，水尺贴着石面，墩脚底下水色比东边深得多。"
        },
        {
          id: "kit",
          label: "缺耳的汐纹狸",
          description: "幼獭大小，左耳缺了一角，墨色短毛间两肩各有三道银白弯纹，尾尖生着两瓣透明月牙鳍。"
        }
      ];
      if (s.day === 1) {
        list.unshift({
          id: "grass",
          label: "一束蒲草",
          description: hasItem(s, "bundle_grass")
            ? "你手里已经捏着一束蒲草，可以随时拆出单根，干丢或浸透了放进河水试试。"
            : "石阶边割下的一束新鲜蒲草，干爽柔韧，拿在手里正好可以拆成两根试水。"
        });
      }
      return list;
    }
    if (s.locationId === "shop") {
      return [
        {
          id: "tao",
          label: "掌柜陶娘",
          description: f.clinicUnlocked
            ? "袖口卷到肘边，眼角含笑。她已经放心把后院的钥匙和第一单托付给了你。"
            : "袖口卷到肘边，围裙带上挂着兽粮小账簿，照料病兽时手稳心静。"
        },
        {
          id: "nest",
          label: "空窝与旧蒲草",
          description: "柜脚边的空窝铺着带水薄荷香的旧蒲草，里头藏着小狸留出来的半尾鱼。"
        },
        {
          id: "dish",
          label: "陶碟与水痕",
          description: "小狸喝水用的粗陶浅碟，每次潮势回顶，碟沿的水珠便会跟着它的银纹往上爬。"
        }
      ];
    }
    if (s.locationId === "yard") {
      return [
        {
          id: "injured",
          label: "伤脚幼兽",
          description: f.day2Route === "ward"
            ? "后脚换上了干爽的新药布，已经敢试着点地，看见你时不再发抖。"
            : "缩在柳条旧笼里的墨色幼兽，后脚扎着青布条，听见脚步声就喘得急。"
        },
        {
          id: "hearth",
          label: "药炉与干布",
          description: "矮泥炉上温着止血草药，旁边石凳摆着晒透的粗白干布。"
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
        if (!hasItem(s, "bundle_grass")) {
          actions.push({
            id: "pick_grass",
            objectId: "grass",
            label: "拾起石阶边的一束蒲草",
            cost: 0,
            detail: "可拆成两根，亲手试一试河水的流向。",
            run(api) {
              api.addItem({ id: "bundle_grass", name: "一束蒲草", note: "可拆出干草或浸湿试水，辨表层与底流。" });
              api.audio("craft");
              api.feedback("手里多了一束蒲草", [
                "你蹲在石阶边拢起一束干爽的蒲草。拆成两根，一根直接放水面，一根先浸透再松手，兴许能看出为什么草往东漂、小狸却往西走。"
              ]);
            }
          });
        } else {
          if (!f.dryGrassTested) {
            actions.push({
              id: "test_dry_grass",
              objectId: "grass",
              label: "拆一根干蒲草，直接放进河面",
              cost: 0,
              detail: "看看表层河水把它带向哪边。",
              run(api) {
                api.flag("dryGrassTested", true);
                api.audio("water");
                const lines = ["你拆出一根干蒲草轻轻搁在水面。它浮在浪尖上打了个旋儿，立刻顺着春汛表流笔直往东漂过桥洞。"];
                if (api.state.flags.wetGrassTested) {
                  lines.push("表层往东，水底却往西——两股水在桥墩底下拧着劲。");
                }
                api.journal("干蒲草顺水往东", "干草浮在表层，立刻被春汛冲过桥洞往东漂去。");
                api.feedback("干草往东漂走了", lines);
              }
            });
          }
          if (!f.wetGrassTested) {
            actions.push({
              id: "test_wet_grass",
              objectId: "grass",
              label: "拆一根蒲草，先在水里浸透再松手",
              cost: 0,
              detail: "沉到水下的草，会漂向哪里？",
              run(api) {
                api.flag("wetGrassTested", true);
                api.flag("xiSawWaterTest", true);
                api.audio("water");
                api.addGesture({
                  id: "tap_water",
                  label: "轻点水面两下",
                  desc: "昨日石阶同试沉草后，小狸认得这个辨底流的手势。"
                });
                api.addCoop("白榆渡石阶同试沉草，小狸记住了你试底流的动作");
                api.setBond("xi", "它亲眼看见你浸草试底流，还用湿爪拍了拍西墩水纹，已认得你轻点水面两下的手势。");
                const lines = [
                  "你把另一根蒲草按在河水里浸得沉实，再在石阶边松手。它缓缓沉下半尺，竟没有往东去，而是贴着青石脚逆着表流，一寸寸钻向了西桥墩底下！",
                  "蹲在石阶上的汐纹狸停住步子，歪头盯了那根沉草好一会儿，回过身用湿爪在你方才松手的水面上轻轻拍了两下。它记住你试水的样子了。"
                ];
                api.journal("湿草沉底往西", "浸透的蒲草沉下半尺后竟逆流钻向西桥墩。小狸在旁看得真切，记住了你轻点水面的动作。");
                api.feedback("沉草钻向西桥墩", lines);
              }
            });
          }
        }
        if (!f.sawPierEdge) {
          actions.push({
            id: "look_pier",
            objectId: "pier",
            label: "顺着小狸的目光，细看西桥墩石脚",
            cost: 0,
            detail: "蹲低些，看看桥墩水线底下藏着什么。",
            run(api) {
              api.flag("sawPierEdge", true);
              api.audio("water");
              api.journal("西墩背水暗棱", "西桥墩水线以下藏着一道新崩出的粗石棱，回流总把水中碎物卷向那里。");
              api.feedback("西桥墩下的暗涌", [
                "你顺着小狸蹲守的方向伏低身子。西桥墩背水一侧的水色发暗，水线底下隐约露出一道新崩出来的粗糙石棱，几缕沉水草丝正缠在上头打转。"
              ]);
            }
          });
        }
        if (!f.knowTrialRule) {
          actions.push({
            id: "ask_tang",
            objectId: "tang",
            label: "问阿棠明天试渡的规矩",
            cost: 0,
            detail: "听清她招春汛领水人的条件。",
            run(api) {
              api.flag("knowTrialRule", true);
              api.audio("knock");
              api.journal("春汛船试渡规矩", "阿棠明早抛拴着铜铃的葫芦，谁把铜铃带回船头谁就站春汛船头；葫芦只用来看落点。她傍晚要修旧篙。");
              api.feedback("只要铜铃，不认葫芦", [
                "阿棠晃了晃手里拴在葫芦底下的小铜铃，「叮」地响了一声。「明早春汛船选领水人，规矩简单——谁把铜铃带回船头，谁就掌这趟船。葫芦只用来叫岸上的人看清落点。」",
                "她顺手拍拍船沿那根毛了边的旧竹篙：「傍晚我要修篙理缆，你若得空，来搭把手。」"
              ]);
            }
          });
        }
      }

      if (s.locationId === "shop") {
        if (!f.knowWardNeed) {
          actions.push({
            id: "ask_tao",
            objectId: "tao",
            label: "问陶娘铺子与后院的活计",
            cost: 0,
            detail: "听听她明天有哪些事需要人手。",
            run(api) {
              api.flag("knowWardNeed", true);
              api.journal("陶娘的嘱托", "后院伤脚幼兽明早要换药，陶娘一人按不住；今晚替她看炉子可学稳息手法，也可留在前铺陪小狸共息。");
              api.feedback("傍晚只够学一件事", [
                "陶娘放下秤砣：「后院刚送来一只伤了后脚的幼兽，明早高热退了必须换药，我一个人按不住它。今晚我得熬药，你若留下替我看炉子，我教你怎样帮受惊的幼兽把呼吸稳下来。」",
                "她又往柜脚努了努嘴：「要是你想先跟这只缺耳小狸处熟，傍晚也可以安静留在铺里陪它练一晌共息。晚上工夫短，挑一样踏实练就好。」"
              ]);
            }
          });
        }
        if (!hasItem(s, "old_grass")) {
          actions.push({
            id: "take_old_grass",
            objectId: "nest",
            label: "从空窝边轻捻一绺旧蒲草收进袖里",
            cost: 0,
            detail: "不惊动它藏的半尾鱼，只留一点熟悉气味。",
            run(api) {
              api.addItem({ id: "old_grass", name: "沾着水薄荷味的旧草", note: "从柜下空窝边拾来的旧草，带着小狸同窝的气味。" });
              api.audio("craft");
              api.journal("袖里一绺旧草", "从空窝边拾了一小绺带着水薄荷与鱼腥甜味的旧草，或许能用来安抚认生的幼兽。");
              api.feedback("留下一绺旧草", [
                "你只捡起窝沿散出来的几根旧蒲草收进袖口。草茎搓开带着水薄荷的清香和一丝极淡的鱼腥甜，和小狸身上的气味一模一样。"
              ]);
            }
          });
        }
        if (!f.sawDishWater) {
          actions.push({
            id: "watch_dish",
            objectId: "dish",
            label: "细看陶碟壁上那颗水珠",
            cost: 0,
            detail: "留意小狸怎样感应河水动静。",
            run(api) {
              api.flag("sawDishWater", true);
              api.audio("water");
              api.feedback("逆壁而上的水珠", [
                "窗外春汛每撞一次岸桩，陶碟里的水面就微微一弓，那颗水珠竟顺着碟壁往上爬了一分。陶娘说这是汐纹狸天生借水势的本事，修士肯静心陪它共息，闭着眼也能借到片刻水感。"
              ]);
            }
          });
        }
      }

      if (s.locationId === "yard") {
        if (!f.sawInjuredKit) {
          actions.push({
            id: "watch_injured",
            objectId: "injured",
            label: "隔着两步细看伤脚幼兽",
            cost: 0,
            detail: "别吓着它，静静看一眼它的伤势和神态。",
            run(api) {
              api.flag("sawInjuredKit", true);
              api.journal("后院的伤脚幼兽", "它鼻尖沾着和前铺空窝一样的水薄荷草屑——原来柜下那半尾鱼，是小狸隔着门缝替同窝留的。");
              api.feedback("鼻尖一点碎草屑", [
                "你停在两步外蹲下身。幼兽缩着裹青布条的后脚，喘气声又急又浅。细看之下，它湿漉漉的鼻尖沾着一丝水薄荷草屑——和前铺柜脚下盖在半尾鱼上的旧草分毫不差。",
                "原来缺耳小狸这两天一直把鱼留给同窝的这只。"
              ]);
            }
          });
        }
      }

      actions.push({
        id: "to_day1_evening",
        label: "做完上午短工，等日影西斜",
        cost: 1,
        detail: "进入第一日傍晚。今夜可在白榆渡、灵兽坊或后院择一事专心练习。",
        isPassTime: true,
        run(api) {
          api.audio("water");
          api.advancePhase();
          api.feedback("日落白榆渡", [
            "搬完最后两袋兽粮，天色渐渐沉下来。晚上只够踏实学一件事：可以在灵兽坊陪小狸共息，去白榆渡和阿棠修篙，或是留在后院替陶娘看药炉。"
          ]);
        }
      });
      return actions;
    }

    if (s.day === 1 && s.phase === "evening") {
      if (s.locationId === "shop") {
        actions.push({
          id: "train_breath",
          objectId: "dish",
          label: "陪汐纹狸练一晌共息",
          cost: 1,
          detail: "静心合上它的呼吸节律，学借一口水感。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "breath");
            api.flag("justBreathed", true);
            api.audio("breath");
            api.addGesture({
              id: "share_breath",
              label: "掌心贴水传息",
              desc: "昨夜共息练成的节律，能隔着水把方位稳稳递给它。"
            });
            api.addCoop("第一夜在灵兽坊与小狸共息，借到掌心推来的水感");
            api.setBond("xi", "你们合上过呼吸节律。它肯把湿爪放进你掌心，也能读懂你贴水传出的那一缕息。");
            api.journal("第一夜 · 共息借水感", "陪小狸共息一晌。三道银纹亮起时，闭上眼竟能觉出河水从掌心西边推来。");
            api.advancePhase();
            api.feedback("掌心推来的水感", [
              "你盘膝坐在柜脚旁，不催也不伸手，只把呼吸放得像慢潮。过了半盏茶工夫，缺耳的汐纹狸自己走过来，把一只冰凉的湿爪轻轻搭在你掌心里。",
              "它肩上三道银纹次第亮起。你闭上眼，掌心忽然真切觉出一股水劲，正贴着河底从东往西缓缓推来。这一晌没白费，明天在水边，你能把方位稳稳传给它。"
            ]);
          }
        });
      }
      if (s.locationId === "dock") {
        actions.push({
          id: "train_pole",
          objectId: "tang",
          label: "和阿棠挑灯修篙、学敲船帮暗号",
          cost: 1,
          detail: "替春汛船修齐竹篙与缆扣，听懂她水上敲木的回话。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "pole");
            api.audio("doubleKnock");
            api.setBond("tang", "桐油灯下一起修过春汛船的竹篙。你听得懂她敲船帮的两短一长，她也信得过你的手脚。");
            api.journal("第一夜 · 与阿棠修篙", "帮阿棠修好竹篙，学会了她的船帮暗号：两短是稳船别松，一长是收绳。");
            api.advancePhase();
            api.feedback("两短稳船，一长收绳", [
              "桐油灯晃在水面上。你替阿棠按稳竹篙，削平毛刺，再一道道拉紧浸油麻绳。收工前，她屈起指节在船帮上轻轻敲了三下——两短，一长。",
              "「听真了：两短是叫我把船稳住别松，一长是叫你收绳。明天水上人多嘴杂，听木头响比听人喊准得多。」"
            ]);
          }
        });
      }
      if (s.locationId === "yard") {
        actions.push({
          id: "train_hearth",
          objectId: "hearth",
          label: "留下替陶娘看药炉，学稳息安兽",
          cost: 1,
          detail: "值守后院一夜，学怎样在幼兽害怕时帮它稳住呼吸。（占傍晚一晌）",
          run(api) {
            api.flag("nightSkill", "hearth");
            api.audio("breath");
            api.addGesture({
              id: "calm_breath",
              label: "放缓吐气定神",
              desc: "陶娘教的稳息手法，兽受惊时能帮它把急喘顺下来。"
            });
            api.addXiMoment("第一夜替陶娘看炉子时，它见你没惊动伤脚同窝，悄悄从门缝钻进来卧在你鞋边");
            api.setBond("tao", "替她看了一夜药炉，学得一手稳息安兽的功夫，她看你的眼神沉稳又放心。");
            api.journal("第一夜 · 后院看炉学稳息", "跟陶娘学会了悬掌稳息的手法。夜深时小狸悄悄钻进后院，卧在了你鞋边。");
            api.advancePhase();
            api.feedback("手悬三寸，气缓半分", [
              "药炉咕嘟响到二更。陶娘握着你的手腕教你悬在伤脚幼兽脊背上方三寸处，不按也不抓，只顺着它起伏的肋骨一点点拉长自己的呼气。不过一炷香工夫，那小家伙抖得发急的肩头竟慢慢松下来。",
              "熄炉前，门缝轻轻一动。缺耳的汐纹狸探头看了看安睡的同窝，绕过药凳，悄无声息地卧到了你的鞋边。"
            ]);
          }
        });
      }
      actions.push({
        id: "night_rest",
        label: "今夜不再专练，回铺早歇",
        cost: 1,
        detail: "养足精神，直接迎来第二日清晨。",
        isPassTime: true,
        run(api) {
          api.flag("nightSkill", "rest");
          api.advancePhase();
          api.feedback("一夜春水声", [
            "你在柜台后铺开草席早早歇下。窗外春水拍打着桥桩，明天渡口要选领水人，后院的幼兽也要换药。"
          ]);
        }
      });
      return actions;
    }

    if (s.day === 2 && s.phase === "morning") {
      if (s.locationId === "dock") {
        actions.push({
          id: "start_trial",
          objectId: "tang",
          label: "下场参加春汛船领水试渡",
          cost: 0,
          detail: "场内有两声号子。下场后占去整个上午，后院换药将由陶娘独自应付。",
          run(api) {
            api.flag("justBreathed", false);
            api.flag("day2Route", "trial");
            api.startTrial();
          }
        });
      }
      if (s.locationId === "yard" || s.locationId === "shop") {
        actions.push({
          id: "stay_ward_steady",
          objectId: s.locationId === "yard" ? "injured" : "tao",
          label: "留在坊里值守 · 以稳息手法帮幼兽换药",
          cost: 1,
          detail: f.nightSkill === "hearth"
            ? "用昨晚学的悬掌稳息手法先帮它定神，再请陶娘拆换药布。（占上午一晌）"
            : "学着放慢呼吸安抚它，配合陶娘替它拆换渗湿药布。（占上午一晌）",
          run(api) {
            api.flag("justBreathed", false);
            api.flag("day2Route", "ward");
            api.flag("wardMethod", "steady");
            api.flag("clinicUnlocked", true);
            api.flag("xiSharedFish", true);
            api.audio("breath");
            api.addItem({ id: "yard_key", name: "后院铜钥匙", note: "陶娘第一次放心交到你手里的后院钥匙。" });
            api.addXiMoment("第二日傍晚等你换完药回来，它先给同窝留够了鱼，第一次把自己那份推到了你手边");
            api.setBond("tao", "你舍了渡口试渡留在后院帮她稳住幼兽，她已放心把后院钥匙和明天的第一单托付给你。");
            api.setBond("xi", "它认准了你照料同窝的那份耐心，今晚第一次把自己的半尾鱼推给了你。");
            const skilled = api.state.flags.nightSkill === "hearth";
            api.journal("留坊值守 · 稳息换药", skilled
              ? "用昨晚学成的稳息手法替伤脚幼兽定神，它没挣扎便顺利换完药，养成了听缓息便安静的习惯。"
              : "留在后院与陶娘放慢呼吸安抚幼兽，虽费了些工夫仍顺利换药。渡口试渡由别人赢下。");
            api.state.locationId = "yard";
            api.advancePhase();
            api.feedback("听息而静", skilled ? [
              "远远传来白榆渡的一声号子。你没有抬头，只按昨晚陶娘教的法子把手掌悬在幼兽脊背上方三寸，呼吸一点点沉下去。它急促的胸口顺着你的节律慢下来，自己把裹布的后脚往外挪了一寸。",
              "陶娘手起布落，一气敷好新药。打那之后，这小家伙一听你放缓吐气，便乖乖收起爪子。"
            ] : [
              "远处白榆渡号子响起时，后院的幼兽猛地一哆嗦。你照着直觉放低身子缓声吐气，陶娘在旁轻声指点手势，费了两回工夫才让它定下神来。",
              "新药布终究稳稳扎好了。小家伙虽仍有些认生，却记住了你没有强按它。"
            ]);
          }
        });

        const hasGrass = hasItem(s, "old_grass") || hasItem(s, "bundle_grass");
        actions.push({
          id: "stay_ward_grass",
          objectId: s.locationId === "yard" ? "hearth" : "nest",
          label: "留在坊里值守 · 放熟悉的旧草引它走上干布",
          cost: 1,
          detail: hasGrass
            ? "把带着熟悉草味的蒲草铺在干布上，不靠按压，引它自己挪过来换药。（占上午一晌）"
            : "取来铺子门槛边的旧芦草铺在干布上，引它自己走上来换药。（占上午一晌）",
          run(api) {
            api.flag("justBreathed", false);
            api.flag("day2Route", "ward");
            api.flag("wardMethod", "grass");
            api.flag("clinicUnlocked", true);
            api.flag("xiSharedFish", true);
            api.audio("craft");
            api.addItem({ id: "yard_key", name: "后院铜钥匙", note: "陶娘第一次放心交到你手里的后院钥匙。" });
            api.addXiMoment("第二日傍晚等你换完药回来，它先给同窝留够了鱼，第一次把自己那份推到了你手边");
            api.setBond("tao", "你舍了试渡留在坊里照料伤脚幼兽，她放心把后院铜钥匙留给了你。");
            api.setBond("xi", "它闻见你替同窝铺开的熟悉草味，晚间把属于自己的半尾鱼推到了你手边。");
            const ownGrass = hasItem(api.state, "old_grass");
            api.journal("留坊值守 · 旧草引移", "将沾着水薄荷与同窝气味的旧草铺在干布上，伤脚幼兽自己挪过来配合换药，留下了循草自移的习惯。");
            api.state.locationId = "yard";
            api.advancePhase();
            api.feedback("嗅草而来", [
              ownGrass
                ? "你从袖里取出昨天在柜脚空窝边留下的那绺旧草，轻轻摊在晒暖的干布中央，随即退开半步。"
                : "你去前铺门槛边拢了一小把沾着旧窝气味的芦草，轻轻铺在晒暖的干布中央，随即退开半步。",
              "伤脚幼兽耸了耸湿鼻子，嗅见熟悉的水薄荷与同窝气味，竟一瘸一拐自己挪出旧笼，乖乖伏在干布上把伤脚露了出来。陶娘笑着一气换完药布，夸你比硬按灵巧得多。"
            ]);
          }
        });
      }
      return actions;
    }

    if (s.day === 2 && s.phase === "evening") {
      if (f.pilotUnlocked) {
        actions.push({
          id: "prep_pilot_morning",
          objectId: s.locationId === "dock" ? "tang" : "kit",
          label: s.locationId === "dock" ? "随阿棠对完明早雾江水势，候晓掌船" : "陪小狸养足精神，明早登春汛船头领水",
          cost: 1,
          detail: "进入第三日，亲自掌一次春汛领水船过雾江。（占傍晚一晌）",
          run(api) {
            api.audio("bell");
            api.addXiMoment("赢下试渡后，它破天荒自己走过来把下巴搁在你膝头上睡了一觉");
            api.advancePhase();
            api.startDay3Task("pilot");
          }
        });
        return actions;
      }

      if (f.day2Route === "ward") {
        actions.push({
          id: "prep_clinic_morning",
          objectId: s.locationId === "yard" ? "injured" : "tao",
          label: "收好后院铜钥匙，备妥药案候明早开门",
          cost: 1,
          detail: "进入第三日，陶娘出诊，你留在后院独立接第一单诊护。（占傍晚一晌）",
          run(api) {
            api.audio("craft");
            api.advancePhase();
            api.startDay3Task("clinic");
          }
        });
        return actions;
      }

      // 空葫芦断绳线：核心分支——追查石角 vs 收工
      if (s.locationId === "dock" && hasItem(s, "frayed_rope")) {
        actions.push({
          id: "trace_stone_edge",
          objectId: "pier",
          label: "拿着磨毛的断绳，沿西桥墩石岸追查磨绳的石角",
          cost: 1,
          detail: "顺着断绳毛口查清真相，看看阿棠的船缆是否也受了这处暗损。（占傍晚一晌）",
          run(api) {
            api.flag("stoneChecked", true);
            api.flag("shedUnlocked", true);
            api.audio("craft");
            api.setBond("tang", "你拿断绳追出西墩暗石角，又帮她查出船缆上对得严丝合缝的磨白旧痕。她的船棚从此对你开门。");
            api.journal("傍晚查出磨绳石角", "沿西桥墩水线摸出崩裂的粗石棱，正挂着断铃绳的白麻丝。阿棠邀你查船，挑起她船上磨白的缆绳，两道磨痕正好对上。");
            api.advancePhase();
            api.startDay3Task("shed");
          }
        });
      }
      actions.push({
        id: "evening_settle_free",
        label: "留着断绳当场收工，回坊歇息",
        cost: 1,
        detail: "不再追查石岸，阿棠会照常请老船工看船，断绳仍留作日后线索。（占傍晚一晌）",
        isPassTime: true,
        run(api) {
          api.journal("留绳收工", "把磨毛的断绳收进袖口未再追查。阿棠请老船工检了船，次日春汛船照常备航。");
          api.advancePhase();
          api.startDay3Task("free");
        }
      });
      return actions;
    }

    if (s.day === 3 && s.phase === "evening") {
      actions.push({
        id: "finish_chapter",
        label: "收铺落灯，写下这三日小传",
        cost: 1,
        detail: "合上首章三日，看看人和兽记住了什么、次日生活又有了哪处变化。",
        run(api) {
          api.audio("bell");
          api.finishScenario();
        }
      });
    }

    return actions;
  }

  // ==================== 第二日试渡 · 两声号子（细粒度调度） ====================
  function createTrialState() {
    return {
      stage: "before1", // before1 | before2
      inspected: {},
      playerPos: "west_pier",
      xiPos: "west_pier",
      gesture: "point",
      round1Lines: [],
      logLines: []
    };
  }

  function getTrialView(s) {
    const t = s.trial;
    const f = s.flags;
    if (t.stage === "before1") {
      const inspectables = [
        {
          id: "gourd",
          label: "望向下游漂走的葫芦",
          done: Boolean(t.inspected.gourd),
          result: "葫芦浮在水面打着旋儿顺东流冲过桥洞。你眯眼细看，葫芦尾端只拖着半截散开的细白绳，绳口毛茸茸的，不像是解开的，倒像是被硬石棱生生蹭断了。"
        },
        {
          id: "west_water",
          label: "俯看西桥墩脚下的水",
          done: Boolean(t.inspected.west_water),
          result: "西桥墩石脚下的水色深暗，回流翻卷。浑水缝里偶尔翻出一缕湿透的白缨，一闪又被暗流吸回石角后头。"
        },
        {
          id: "xi_look",
          label: "看脚边小狸的神色",
          done: Boolean(t.inspected.xi_look),
          result: "别家的兽都已扑进东流追葫芦，你脚边这只缺耳汐纹狸却两爪按在西桥墩青石沿上，左耳贴紧、银纹隐亮，连头都没朝下游偏一下。"
        }
      ];
      if (hasItem(s, "bundle_grass")) {
        inspectables.push({
          id: "grass_retest",
          label: "再浸一根蒲草试桥边底流",
          done: Boolean(t.inspected.grass_retest),
          result: "你浸湿一根蒲草松手入水。它沉下半尺，立刻避开东去的表流，贴着青石脚径直卷进了西桥墩底下的暗漩里。"
        });
      }
      inspectables.push({
        id: "knock_boat",
        label: "敲船帮，请阿棠从船上看桥背",
        done: Boolean(t.inspected.knock_boat),
        result: f.nightSkill === "pole"
          ? "你照昨晚约好的节奏，俯身敲了两下短声。阿棠立刻听出是你，撑篙探身望向桥背，朝西桥墩背水角一指：「方才抛下去时，绳头挂过西墩那块粗石角！」"
          : "你朝船头挥手敲了敲木桩。岸上人声鼎沸，阿棠听不太真切，只隔水朝你摆了摆手，示意你自己盯着水势拿主意。"
      });

      return {
        badge: "试渡 · 第一声号子前",
        stepIndex: 1,
        title: "桥下那声铃",
        prose: [
          "铜铃拴在葫芦底下。阿棠扬手一抛，先是一声水响，又是轻轻一声「叮」。",
          "葫芦从桥那头冒出来，顺水往东。别家的兽都已下水。你脚边这只把爪子搭在西桥墩上，一动没动。",
          "第一声号子响起前可以自由察看，再把自己与小狸各派去一处。派出去的人和兽，要到下一声号子才回来。"
        ],
        inspectables,
        dispatch: {
          playerOptions: [
            { id: "west_pier", label: "守在西桥墩石阶", meta: "近处半步 · 下一声前站稳" },
            { id: "boat_bow", label: "跃上阿棠的春汛船头", meta: "近水一篙 · 下一声前登稳" },
            { id: "downstream", label: "沿东岸跑下游截葫芦", meta: "隔桥较远 · 下一声前难折返" }
          ],
          xiOptions: [
            { id: "west_pier", label: "贴西桥墩石脚守水", meta: "就在它脚边 · 立刻入水" },
            { id: "downstream", label: "跃入东流追下游葫芦", meta: "隔桥较远 · 下一声前才回" },
            { id: "boat_side", label: "贴着船肚跟在船边", meta: "近水 · 随船同移" }
          ],
          gestureOptions: s.gestures
        }
      };
    }

    // stage === "before2"
    const actions = getTrialRound2Actions(s);
    return {
      badge: "试渡 · 第二声号子前",
      stepIndex: 2,
      title: "第一声号子已响",
      prose: t.round1Lines,
      inspectables: [],
      round2Actions: actions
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

    // 演出玩家移动
    if (playerPos === "west_pier") {
      lines.push("第一声号子拉响。你没有顺着人群往东跑，而是伏低身子守在西桥墩湿滑的石阶边，眼睛紧盯水下暗涌。");
    } else if (playerPos === "boat_bow") {
      lines.push("第一声号子拉响。你踩着跳板跃上阿棠的春汛船头，抓起船边那根修整过的长竹篙，顺势借水面向桥西靠拢。");
    } else {
      lines.push("第一声号子拉响。你拔腿沿着东岸柳堤疾跑，抢在别家前头追向桥洞下那只顺水东漂的葫芦。");
    }

    // 演出小狸反应（体现自主性！不愿去时有能读懂的表现）
    if (xiPos === "west_pier") {
      if (gesture === "share_breath" && f.nightSkill === "breath") {
        lines.push("你掌心贴水递去昨夜共息的节律。缺耳小狸两肩三道银纹齐齐亮起，尾鳍一展，悄无声息贴着石脚滑进暗流——水下很快传回一缕紧绷的回劲：它摸到缠在石角上的白缨了，可暗流太急，绳圈正死死勒在石缝里！");
      } else if (gesture === "tap_water" && f.xiSawWaterTest) {
        lines.push("你朝西墩水纹轻点两下。小狸认出昨天同试沉草时的手势，耳朵一竖便扎进石脚回流。片刻后一串细泡从石棱旁冒起——它咬住了水下的湿白缨，却被急流顶着，还差你给它点明借力的方位！");
      } else {
        lines.push("你指了指西桥墩石脚。本就盯死那处的小狸立刻翻身入水，很快在浑水下扯动了一缕白缨。石角暗流太急，它正贴着石壁稳住身子，等你的下一记回应。");
      }
    } else if (xiPos === "downstream") {
      lines.push("你朝东边下游挥手叫它去追葫芦。小狸耳尖往后一折，前爪在西桥墩青石上不甘心地蹭了两下，回头深深望了你一眼——见你没有改口，它才慢半拍跃进东流，顺水朝葫芦游去。");
      api.addXiMoment("试渡第一声号子前，你派它追下游葫芦，它不情愿地在西桥墩青石上蹭爪回头看了你一眼");
    } else {
      lines.push("你指了指春汛船侧。小狸有些犹疑地撇了一眼西桥墩，还是听你的安排滑进水里，贴着船肚跟到船边，只露出一双湿亮的眼望着你。");
    }

    // 补充眼前局势细节
    if (playerPos === "downstream") {
      lines.push("你在下游浅滩一把捞起那个葫芦，心头猛地一空——葫芦底下只剩半截磨得起毛的白细绳，铜铃根本不在这里！");
    } else if (xiPos !== "west_pier") {
      lines.push("趁第二声号子还没落定，你往西桥墩脚下一望：暗流里那缕湿白缨又翻出来半寸，铜铃正挂在石角底下！");
    }

    t.round1Lines = lines;
    t.stage = "before2";
  }

  function getTrialRound2Actions(s) {
    const t = s.trial;
    const f = s.flags;
    const { playerPos, xiPos } = t;
    const list = [];

    if (xiPos === "west_pier" && (playerPos === "west_pier" || playerPos === "boat_bow")) {
      if (f.nightSkill === "breath") {
        list.push({
          id: "r2_bell_breath",
          label: "掌心贴水借息，替它稳住一口气、指准石角卡绳处",
          detail: "用昨夜共息的节律稳住它的气脉，让它潜深半尺摘下白缨。",
          run(api) {
            completeBellWin(api, "bell_breath", [
              "你把掌心贴进冰凉的河面，顺着昨夜共息的节律缓缓送出一口气。水下暗流的方向在掌心分毫毕现——那道绳圈正绕在西墩石角内侧半寸处。",
              "水底的汐纹狸借了你稳住的那一口气，多潜半尺，一口衔住白缨反身一挑，绳圈应声脱开！",
              "岸上众人还在引颈望向下游，一声清亮的「叮」却先从阿棠脚边响了起来。缺耳小狸抖着银纹跃上船沿，把湿淋淋的铜铃稳稳搁在船头。阿棠笑了，挪开自己的长篙，把船头的位置让给了你。"
            ], "西桥墩下借息配合，小狸衔回铜铃");
          }
        });
      }
      list.push({
        id: "r2_bell_guide",
        label: playerPos === "boat_bow" ? "探竹篙轻磕西墩石缝，给小狸指明脱绳方位" : "探身放低身位，轻点石脚水纹替它搭一把手",
        detail: "借眼前配合帮它在暗流里摘下卡死的白缨。",
        run(api) {
          completeBellWin(api, "bell_team", [
            playerPos === "boat_bow"
              ? "你握紧竹篙探向西桥墩背水角，用篙尖在卡住白缨的石棱旁轻磕了两下。水下的汐纹狸立刻会意，顺着篙尖一叼一扯，生生把绕死的绳圈挑了下来！"
              : "你伏低身子把袖口挽过手肘，半个身子探出石阶，顺着水纹摸到水下那只冰凉的湿爪。它借着你手腕的力道猛地一顶，白缨连着铜铃齐齐挣脱了石棱！",
            "岸上众人还在盯下游的葫芦，船头先响起清脆一声「叮」。阿棠俯身拾起铜铃，挪开自己的篙，把领水船头的位置让给了你。"
          ], "第二声号子前协作脱开石角白缨，取回铜铃");
        }
      });
      list.push({
        id: "r2_wait_sink",
        label: "不惊动暗流，留在岸上等它自己把铃扯上来",
        detail: "水底回流很急，单靠它一只兽硬扯未必稳妥。",
        run(api) {
          completeGourdFallback(api, [
            "你在岸上屏息等着。水下白泡翻涌了两回，那道绳圈在石角里勒得太死，暗流又猛地一顶。第二声号子响起时，小狸不得不换气浮出水面，湿爪空空地趴回石阶，喘着气望你。",
            "别家的人已在桥东捞回了空葫芦，只留下那截磨毛的断铃绳无人要。你走过去把断绳捡进了手里。"
          ]);
        }
      });
      return list;
    }

    if (xiPos !== "west_pier" && (playerPos === "west_pier" || playerPos === "boat_bow")) {
      if (f.nightSkill === "pole") {
        list.push({
          id: "r2_pole_tang",
          label: "敲两下船帮请阿棠把船稳在背水处，自己用长篙去挑白缨",
          detail: "昨晚修篙学过的暗号——只要船身稳住，你一个人也够得着那枚铃！",
          run(api) {
            completeBellWin(api, "bell_pole", [
              "小狸已游远，你当机立断屈指在船帮上重重敲出两下短声！阿棠听见昨晚约好的暗号，连问都没问，一桨吃进回流，生生把春汛船横稳在西墩背水处。",
              "船身纹丝不动。你双手沉腰探出长篙，顺着浑水里翻出的白缨轻轻一旋一挑——「叮！」湿淋淋的铜铃带着半截白缨凌空落在船头木板上。",
              "阿棠收桨大笑一声，挪开自己的篙，把春汛船头让给了你。游回来的小狸跃上船舷，歪着脑袋把你的长篙闻了两遍。"
            ], "借阿棠背水稳船，亲自用长篙挑起西墩铜铃");
          }
        });
      }
      if (xiPos === "boat_side") {
        list.push({
          id: "r2_redirect_xi",
          label: "轻点西墩方向，叫船边的小狸立刻切进石脚取铃",
          detail: (f.xiSawWaterTest || f.nightSkill === "breath")
            ? "它就在船边，若认得你的底流手势，或许还赶得及！"
            : "临时改派它进西墩暗流，时间已经很紧了。",
          run(api) {
            if (f.xiSawWaterTest || f.nightSkill === "breath") {
              completeBellWin(api, "bell_team", [
                "你俯到船沿轻点两下西侧水面。贴在船肚旁的小狸一直没移开视线，一见手势立刻斜切进西桥墩底流！",
                "第二声号子刚落尾音，船边水花一炸，它衔着湿白缨跃上跳板，铜铃滚到阿棠脚边叮当作响。阿棠挪开自己的篙，把船头让给了你。"
              ], "临场变阵，船边唤小狸切入西墩取铃");
            } else {
              completeGourdFallback(api, [
                "你匆忙朝西桥墩一指。小狸虽立刻调头游过去，却还没来得及摸清石缝走向，第二声号子已经落定。暗流把白缨卷进更深的石槽里。",
                "散场时，你只从下游岸边拾回了漂靠过来的空葫芦和那截磨毛的断铃绳。"
              ]);
            }
          }
        });
      }
      list.push({
        id: "r2_pole_alone",
        label: "不等配合，自己探竹篙硬够西墩下的白缨",
        detail: "暗流急涌，没人稳船或在水下搭手，极易偏篙。",
        run(api) {
          completeGourdFallback(api, [
            "你紧握竹篙探进浑水，刚触到白缨，一股暗流猛地顶偏船头。你朝阿棠喊了一声，岸上人声嘈杂她没听真，篙尖差着半尺滑过石棱，铜铃顺着暗槽沉了下去。",
            "第二声号子落定，试渡草草收场。你在下游岸边拾起了飘靠过来的空葫芦和那半截磨得起毛的断绳。"
          ]);
        }
      });
      return list;
    }

    // playerPos === "downstream"
    if (xiPos === "west_pier") {
      list.push({
        id: "r2_sprint_back",
        label: "捏着空葫芦沿岸疾奔回西桥墩，看小狸守着什么",
        detail: "你跑岔了，但小狸还在西桥墩——赶回去兴许还来得及搭把手！",
        run(api) {
          if (f.xiSawWaterTest || f.nightSkill === "breath") {
            completeBellWin(api, "bell_team", [
              "你一把攥紧空葫芦调头狂奔回西桥墩。喘着粗气伏下石阶一看，心头猛地一热——水下浑流里，缺耳小狸竟一直一爪死死压住铃舌、一爪勾着白缨，在石角边硬生生等你回来！",
              "你二话不说探手入水替它摘开缠死在石棱上的绳圈，小狸这才肯松爪。两人湿淋淋地把铜铃捧上船头，阿棠听完经过，笑着把领水船头让给了你。"
            ], "跑错下游后奔回西墩，与死守不放的小狸合力取铃");
          } else {
            completeGourdFallback(api, [
              "你捏着空葫芦一路狂奔回西桥墩，可终究慢了半步。第二声号子刚响完，急流已经把白缨从石棱上冲脱卷向河心，小狸湿漉漉爬上石阶，对着你手里那截磨毛的断绳低低叫了一声。",
              "铜铃没追回来，但这截磨得起毛的断绳，分明藏着桥墩底下的蹊跷。"
            ]);
          }
        }
      });
    }

    list.push({
      id: "r2_keep_rope",
      label: "留着手里这截磨毛的断绳，等散场后细查",
      detail: "葫芦是空的，但断绳上的磨痕很蹊跷，散场后可沿石岸追查。",
      run(api) {
        completeGourdFallback(api, [
          "第二声号子落定。你把空葫芦还到岸边，却将那半截磨得起毛的细绳细细收进了袖里。小狸游回你脚边抖干水珠，鼻子凑到你袖口闻了闻那股石泥味。",
          "试渡虽然没拿到铜铃，但这截断绳的磨口极不寻常——傍晚趁水退，不妨沿西桥墩石岸找找是谁磨断了它。"
        ]);
      }
    });

    return list;
  }

  function completeBellWin(api, outcome, lines, coopNote) {
    api.audio("bell");
    api.flag("trialOutcome", outcome);
    api.flag("pilotUnlocked", true);
    api.addItem({ id: "pilot_token", name: "春汛领水铜牌", note: "阿棠亲手交到你手里的船头领水牌。" });
    api.addCoop(coopNote);
    api.setBond("tang", "岸上众人还在望下游，你的铜铃先在她脚边响了。她挪开自己的篙，把明早领水船头让给了你。");
    api.setBond("xi", "你们真正在水势里完成了一次配合。它不再只自己拿主意，开始把背交给你。");
    api.journal("第二日试渡 · 铜铃归船头", lines[lines.length - 1]);
    api.endTrial(lines, "铜铃先从船头响了");
  }

  function completeGourdFallback(api, lines) {
    api.audio("water");
    api.flag("trialOutcome", "gourd_empty");
    api.addItem({ id: "frayed_rope", name: "半截磨毛的断铃绳", note: "系在空葫芦底下的断绳，绳头被粗石棱蹭得起毛。" });
    api.setBond("tang", "试渡没能把铜铃带回船头，但你留心收下了那截磨得起毛的断绳。");
    api.journal("第二日试渡 · 空葫芦与断绳", "手里只追回空葫芦和半截磨毛断绳。傍晚可沿西桥墩石岸追查磨绳的石角，也可留绳收工。");
    api.endTrial(lines, "手里只剩空葫芦与断绳");
  }

  // ==================== 第三日：真正多出来的新身份玩法 ====================
  function createDay3Task(kind) {
    return {
      kind, // pilot | shed | clinic | free
      step: 0,
      inspected: {},
      choices: {}
    };
  }

  function getDay3TaskView(s) {
    const t = s.day3Task;
    const f = s.flags;

    if (t.kind === "pilot") {
      if (t.step === 0) {
        const inspectables = [
          {
            id: "sense_fork",
            label: f.nightSkill === "breath" ? "闭眼借水感，探东西两股水底" : "探身看东西两股水面的纹路",
            done: Boolean(t.inspected.sense_fork),
            result: f.nightSkill === "breath"
              ? "你搭手入水，借着小狸递过来的水感闭眼细辨——看似平阔的东股底下竟横卡着一截春汛冲下来的沉木暗桩，而西股虽然急，水底却一路畅通！"
              : "你俯身细看：东股宽阔，水面却平得反常，连漂浮的碎苇都在半道绕了弯；西股水急起漩，水草却顺顺当当贴底滑过去了。"
          },
          {
            id: "ask_draft",
            label: "敲船帮问阿棠船的吃水深浅",
            done: Boolean(t.inspected.ask_draft),
            result: f.nightSkill === "pole"
              ? "你轻敲两短声，阿棠在船尾会意回了两下木响，顺势报声：「满载吃水二尺半，若底下有暗桩必定刮底！」"
              : "你回头大声喊问，阿棠隔着雾拢手回话：「今早装了粮，吃水比平时深半尺，宁走活水别擦暗滩！」"
          },
          {
            id: "watch_xi_paw",
            label: "细看按在你手背上的小狸",
            done: Boolean(t.inspected.watch_xi_paw),
            result: "昨天一直等你手势的小狸，此刻两只湿爪一前一后按在你握篙的手背上，三道银纹朝西股亮得清亮，神情极笃定。"
          }
        ];
        return {
          badge: "第三日新玩法 · 领水船头",
          title: "雾里分流，它先按住了你的手",
          prose: [
            "春汛早雾把江面盖得只剩三丈能见。阿棠退到船尾把舵，将领水长篙与整条船头的决断全交到你手里。",
            "船抵三叉暗滩，前头水声忽然劈成两股：东股平阔如常，西股暗急起漩。就在你要顺老习惯往东股压篙的刹那，昨天一直等你手势的汐纹狸忽然迈步过来，把一只湿爪轻轻按在了你的手背上。"
          ],
          inspectables,
          actions: [
            {
              id: "pilot_west",
              label: "信小狸，顺它按手的劲儿压篙改道西股",
              detail: "放弃看似平阔的老东股，借西股活水切过暗滩。",
              run(api) {
                api.state.day3Task.choices.route = "west";
                api.state.day3Task.step = 1;
                api.audio("water");
                api.addXiMoment("第三日雾江领水遇分流时，它不等你的手势，自己先把湿爪按上你的手背拦你改道");
                api.addCoop("雾江三叉暗滩，顺小狸主动按手改道西股");
              }
            },
            {
              id: "pilot_east",
              label: "按老航道走东股宽水，稳着船速慢过",
              detail: "西股水太急，你决定先试探平阔的东股主航道。",
              run(api) {
                api.state.day3Task.choices.route = "east";
                api.state.day3Task.step = 1;
                api.audio("knock");
                api.addXiMoment("第三日雾江分流时它曾主动按手拦你，后来见船擦上暗木又毫不犹豫潜下替你解藤");
              }
            }
          ]
        };
      }

      if (t.choices.route === "west") {
        return {
          badge: "第三日新玩法 · 雾江操船",
          title: "切入西股活水",
          prose: [
            "你顺着小狸按在手背上的力道，沉腰把长篙往东一撑，春汛船船头一偏，利落切进西股急流！",
            "船身顿时被暗流托得一轻，前方一块水草弯角逼近，须立刻定下过弯的配合。"
          ],
          inspectables: [],
          actions: [
            {
              id: "pilot_west_xi",
              label: "轻点船头水面，叫小狸贴前舷引过弯角",
              detail: "把水底的暗线交给已经认出此类水势的小狸。",
              run(api) {
                api.flag("day3Result", "pilot_master");
                api.audio("bell");
                api.setBond("tang", "早雾里你顺着小狸避开沉木暗桩，比老航道早半刻靠岸。她翻开渡簿，让你和小狸一齐按了领水印。");
                api.journal("第三日掌船 · 雾江首航大成", "雾中分流时小狸主动按手拦你改道西股，躲开东股沉木早半刻抵岸。阿棠在渡簿上记下你为春汛领水人，小狸也踩了一枚小爪印。");
                api.endDay3Task("渡簿上的小爪印", [
                  "你轻点船头水面。小狸两肩银纹亮起，一跃贴在船头前水游动，尾鳍划出一道清晰的银白水线。你稳稳压篙跟紧，春汛船擦着苇叶滑出急弯，雾散时竟比往常早了半刻靠岸！",
                  "后来船工探回头才惊觉，东股底下果然横卡着一根夜汛冲下的老榆桩。阿棠翻开渡簿要你签收首航，你把纸往桌边挪了挪——小狸走过来蘸了点印泥，在你的名字旁边端端正正踩下一枚小爪印。"
                ]);
              }
            },
            {
              id: "pilot_west_tang",
              label: "敲两下船帮叫阿棠收桨借回流，自己点篙贴岸滑过",
              detail: "人船合一，借急弯后的回水托住船尾。",
              run(api) {
                api.flag("day3Result", "pilot_master");
                api.audio("doubleKnock");
                api.setBond("tang", "你在急弯处敲船帮叫她收桨借回流，船身稳得连茶碗都没晃。她当场把春汛季的船头位定给了你。");
                api.journal("第三日掌船 · 借回流过弯", "信小狸改道西股，又与阿棠借回流稳过急弯。春汛船早半刻靠岸，你正式立住了领水人的名号。");
                api.endDay3Task("稳过三叉暗滩", [
                  "你指节敲出两下清脆的木响。船尾的阿棠闻声收桨，春汛船借着西股急弯后的回水轻巧一荡，稳稳滑出白雾！小狸蹲在船头迎风舒展双鳍，回头朝你轻哼了一声。",
                  "靠岸后阿棠把渡簿推到你面前，笑说往后白榆渡起大雾，这条西股活路就是你和这只缺耳小狸开出来的。"
                ]);
              }
            }
          ]
        };
      }

      // east route recovery
      return {
        badge: "第三日新玩法 · 雾江脱困",
        title: "船底一声闷响",
        prose: [
          "船头刚滑进平阔的东股，船底忽然传来一声沉闷的「咯吱」——昨夜春汛冲下来的一截老树根横卡在水下，枯藤缠住了尾舵！",
          "小狸急得绕着船沿转了半圈，立刻探头盯向船尾浑水。"
        ],
        inspectables: [],
        actions: [
          {
            id: "pilot_east_xi",
            label: "放低船侧踏板，请小狸潜下咬断缠舵枯藤",
            detail: "让它趁水缓下去解围，你在船头撑篙顶住船势。",
            run(api) {
              api.flag("day3Result", "pilot_recovered");
              api.audio("water");
              api.setBond("tang", "虽在东股擦了暗木，但你临危不乱与小狸配合解困靠岸。阿棠拍拍你肩，说吃过一回暗桩的领水人才记得住水底。");
              api.journal("第三日掌船 · 东股遇暗木脱困", "走东股擦上水下沉木，小狸潜下咬断缠舵枯藤才平安抵岸。事后才明白它在分流处按手背是在拦你。");
              api.endDay3Task("记住水底的暗桩", [
                "你一脚踩稳船沿踏板，双手撑篙顶住船头不让船身横打。小狸毫不犹豫扎进船尾，几口扯断缠住舵叶的湿枯藤，春汛船猛地一轻，顺利滑出浅滩靠了岸。",
                "靠岸后小狸甩了你一脸水，又低头用湿鼻子碰了碰你方才被它按过的手背。阿棠笑着递来渡簿：「吃过这一回，下回起雾，你可知道该先听谁的了。」"
              ]);
            }
          },
          {
            id: "pilot_east_pole",
            label: "和阿棠前后齐撑竹篙，硬把船倒退脱出沉木",
            detail: "借人力倒篙脱浅，再绕回西股出雾。",
            run(api) {
              api.flag("day3Result", "pilot_recovered");
              api.audio("craft");
              api.setBond("tang", "两人合力倒篙脱出沉木，平安把船带过雾江。她留你记了渡簿，约你下趟再练水感。");
              api.journal("第三日掌船 · 倒篙脱浅", "在东股擦上沉木，与阿棠合力倒篙退回西股才平安抵岸。从此真正记住了小狸示警的分量。");
              api.endDay3Task("绕回西股抵岸", [
                "你和阿棠一前一后同时点篙入底，喝一声合力把船倒推出沉木，再顺着小狸刚才指的方向切进西股。船虽晚了半刻靠岸，舱里一粒粮也没湿。",
                "停稳后，你蹲下来轻轻摸了摸小狸缺了一角的左耳——下回在雾里，它按住你手背时，你再也不会犹豫了。"
              ]);
            }
          }
        ]
      };
    }

    if (t.kind === "shed") {
      if (t.step === 0) {
        const inspectables = [
          {
            id: "fairlead",
            label: "拆看船头系缆穿眼",
            done: Boolean(t.inspected.fairlead),
            result: "你旋开木销拆出系缆穿眼，指尖一摸便觉扎手——内壁早被河砂和粗缆拉出了一排暗毛刺，正是一寸寸把缆绳磨白的元凶。"
          },
          {
            id: "keel",
            label: "敲查船底吃水板",
            done: Boolean(t.inspected.keel),
            result: "你拿木槌顺着吃水板一路轻敲，第三块接缝处声音发闷，木楔已松了半指，遇回流准会渗水发沉。"
          },
          {
            id: "xi_hull",
            label: "看钻到船肚底下的小狸在拍什么",
            done: Boolean(t.inspected.xi_hull),
            result: "缺耳的汐纹狸钻进木架底下，抬起湿爪「啪啪」拍了两下左舷底板背阴处。你伏身打灯一照，竟是一道人眼从外面看不见的细裂缝——它凭着湿气味替你们找出来了！"
          }
        ];
        return {
          badge: "第三日新玩法 · 阿棠的船棚",
          title: "船棚为你敞开",
          prose: [
            "晨光斜斜穿过船棚木格，照亮架在木马上的那条春汛小船和满架绳料。阿棠把木刨和绳刀往案上一推：「今儿棚里的活由你掌眼——先拆看受损部件，再替你的第一趟船挑材配绳。」",
            "小狸绕着木架闻了一圈，一溜烟钻到了船肚底下。"
          ],
          inspectables,
          actions: [
            {
              id: "shed_rope_oil",
              label: "选「桐油细麻绳」配船，重点磨平穿眼并嵌牛角衬套",
              detail: "油麻滑利耐磨，过石角不起毛；须多打一道防滑双扣才好攥手。",
              run(api) {
                api.state.day3Task.choices.build = "oil_fairlead";
                api.state.day3Task.step = 1;
                api.audio("craft");
                if (api.state.day3Task.inspected.xi_hull) {
                  api.addXiMoment("第三日在船棚检船时，它自己钻到船肚底下，拍出了一处人眼漏看的底板暗裂");
                }
              }
            },
            {
              id: "shed_rope_coir",
              label: "选「双股棕毛水缆」配船，连穿眼毛刺与底板暗缝一并修齐",
              detail: "棕缆耐泡好抓，磨净穿眼毛刺再补牢底板木楔，干活扎实。",
              run(api) {
                api.state.day3Task.choices.build = "coir_full";
                api.state.day3Task.step = 1;
                api.audio("craft");
                if (api.state.day3Task.inspected.xi_hull) {
                  api.addXiMoment("第三日在船棚检船时，它自己钻到船肚底下，拍出了一处人眼漏看的底板暗裂");
                }
              }
            }
          ]
        };
      }

      const foundHidden = Boolean(t.inspected.xi_hull);
      return {
        badge: "第三日新玩法 · 下水试缆",
        title: "推船入浅水试绳",
        prose: [
          t.choices.build === "oil_fairlead"
            ? "你磨净穿眼毛刺、嵌紧牛角衬套，再把浸透桐油的细麻绳穿入系牢，打上双扣防滑。"
            : "你先刮净穿眼里的锯齿毛刺，重打松动的吃水板木楔，再换上耐泡抓手的双股棕毛水缆。",
          foundHidden
            ? "多亏小狸钻进船肚拍出的那道暗裂，你顺手嵌了麻丝涂满桐油。此刻两人推船入浅水，正要借回流试缆！"
            : "新缆已配齐。你和阿棠推船滑进白榆渡浅水，正要借岸边回流试一试吃水与绳扣。"
        ],
        inspectables: [],
        actions: [
          {
            id: "shed_test_finish",
            label: "请小狸跳上船沿压水，亲手拉缆验船",
            detail: "看看亲手修配的船与绳，能不能稳稳扛住春汛回流。",
            run(api) {
              api.flag("day3Result", foundHidden ? "shed_master" : "shed_good");
              api.audio("bell");
              api.addItem({ id: "my_rope", name: "亲手配好的头趟船缆", note: "阿棠船棚里为你第一趟船配妥的绳缆与木刨记号。" });
              api.addCoop("在船棚里与小狸一同检出船底暗隙并试缆下水");
              api.setBond("tang", "你拆看部件手脚利落，配的缆绳经住了回流实测。她把船棚里那条旧小艇的半份修船契约留给了你。");
              api.journal("第三日船棚 · 拆件配绳成船", foundHidden
                ? "拆修穿眼、补上小狸拍出的底板暗裂，配妥新缆下水实测纹丝不渗。阿棠从此把船棚工具与第一趟船的配绳权交给了你。"
                : "拆修系缆穿眼并亲手配好新缆，下水试船吃水稳当。阿棠笑着拍板，以后船棚随时对你开门。");
              api.endDay3Task("第一副亲手配成的船缆", [
                "船身滑进回流，小狸纵身跃上船头来回踩了两步。新配的船缆咬进穿眼稳稳吃劲，听不见半点刮丝声——" + (foundHidden ? "左舷底板干爽得连一滴水也没渗进舱！" : "吃水线平平稳稳压在刻度上。"),
                "阿棠收缆上岸，顺手把一把刻着记号的木刨塞进你怀里：「这手艺算你摸进门了。往后春汛过完，船棚里给你留一张案台，咱俩合伙改你的第一趟船。」"
              ]);
            }
          }
        ]
      };
    }

    if (t.kind === "clinic") {
      if (t.step === 0) {
        const inspectables = [
          {
            id: "check_breath",
            label: "细看客兽急喘的肋骨",
            done: Boolean(t.inspected.check_breath),
            result: "小客兽缩在盐客怀里浑身炸毛，肋骨鼓得极快，明显先被雾里的惊雷吓破了胆，此时硬按拔刺准会咬人伤己。"
          },
          {
            id: "check_thorn",
            label: "借天光看清前爪断苇刺的走向",
            done: Boolean(t.inspected.check_thorn),
            result: "那截枯苇刺斜着扎进肉垫边缘约两分深，外头还露着一截硬茬，只要它肯摊平前爪不动，一镊就能顺势退出来。"
          },
          {
            id: "check_basket",
            label: "闻一闻竹篓里的旧布",
            done: Boolean(t.inspected.check_basket),
            result: "旧布上带着西盐道的咸风和晒干的芦苇味——它认得苇草气息，只是怕陌生人的手。"
          }
        ];
        return {
          badge: "第三日新玩法 · 掌钥后院",
          title: "独立接下的第一单",
          prose: [
            "陶娘天刚亮便背药箱出诊去了。你拿铜钥匙开了后院门，刚烧温药水，一位满身碱灰的年轻盐客便急匆匆抱着竹篓跨进门槛。",
            "篓里缩着一只前爪渗血、浑身炸毛的小水貂，在半路受了惊，前爪深扎进一截断苇刺。这是你头一回独立坐诊接单。"
          ],
          inspectables,
          actions: [
            {
              id: "clinic_steady",
              label: "先用稳息手法悬掌安抚，等它松气再落镊",
              detail: f.wardMethod === "steady" || f.nightSkill === "hearth"
                ? "这正是你前两日练熟的稳息手法，手势已经极稳。"
                : "放慢吐气，先替受惊的小兽定神。",
              run(api) {
                api.state.day3Task.choices.method = "steady";
                api.state.day3Task.step = 1;
                api.audio("breath");
              }
            },
            {
              id: "clinic_grass",
              label: "取沾着水薄荷味的旧草铺在干布上，引它自己伸爪",
              detail: f.wardMethod === "grass"
                ? "昨天就用这法子让伤脚幼兽自己挪上了干布，今天照样不靠硬按。"
                : "借它熟悉的草气味化解戒心，引它自行把爪搭上干布。",
              run(api) {
                api.state.day3Task.choices.method = "grass";
                api.state.day3Task.step = 1;
                api.audio("craft");
              }
            }
          ]
        };
      }

      const bySteady = t.choices.method === "steady";
      return {
        badge: "第三日新玩法 · 拔刺敷药",
        title: "小狸自己走上前了",
        prose: [
          bySteady
            ? "你让盐客退后半步，手掌稳稳悬在小水貂背脊上方三寸，呼吸一点点放缓。它炸起的背毛竟真的慢慢顺了下来。"
            : "你把沾着水薄荷清香的旧草细细铺在温干布上，退开半步。小水貂耸了耸鼻尖，果然试探着把伤爪搭到了干布边沿。",
          "正当你捏起竹镊准备落手的当口，原本伏在门槛边晒太阳的缺耳汐纹狸忽然自己站起来，轻脚踱到药案旁，把湿凉的鼻尖贴到客兽鼻头上低哼了一声，又拿脑袋轻轻抵住它发抖的肩头。客兽顿时纹丝不动，你顺势一镊将断苇刺整根拔了出来！"
        ],
        inspectables: [],
        actions: [
          {
            id: "clinic_revisit",
            label: "敷好药膏，叮嘱盐客三日后顺路回坊复诊，并记下小账",
            detail: "留个回头照应，也把坊里的门路扎扎实实立住。",
            run(api) {
              finishClinic(api, "revisit");
            }
          },
          {
            id: "clinic_pack",
            label: "配齐两包稳息草粉与旧布换药法教给盐客，记下第一单",
            detail: "体谅盐队赶路误不起船期，教会他路上自己换药。",
            run(api) {
              finishClinic(api, "pack");
            }
          }
        ]
      };
    }

    // free fallback day3 task
    return {
      badge: "第三日 · 余波寻踪",
      title: "断绳犹在袖中",
      prose: [
        "第三日晨雾漫过白榆渡。春汛船已经鸣号起航，陶娘也忙完了一早的药案。你袖里还留着昨天那截磨毛的断铃绳，缺耳的汐纹狸蹲在你脚边，歪着头望向石桥方向。",
        "虽然错过了站船头与掌钥匙的机会，但三日里的眼力与线索都在手里。趁收工前，你打算把最后半日花在何处？"
      ],
      inspectables: [],
      actions: [
        {
          id: "free_check_stone",
          label: "带小狸去西桥墩石岸补查磨绳石角，把线索告诉阿棠",
          detail: "迟了一步，但查明石棱暗患也能替往后过船的人省桩祸事。",
          run(api) {
            api.flag("day3Result", "free_clue");
            api.audio("water");
            api.addXiMoment("第三日陪你重返西桥墩时，它自己从石棱底下叼出了一小缕挂住的旧白缨");
            api.journal("第三日 · 补查西墩石角", "虽未赶上试渡与修船，仍带着小狸查出西墩粗石棱，替阿棠记下了这段河底的暗患。");
            api.endDay3Task("记进水志的石棱", [
              "你带着断绳重回西桥墩。小狸主动滑进水线边，竟从那道崩裂的粗石棱底下叼出了一小缕旧白缨放在你鞋面上。",
              "你把断绳和石角位置画在纸上留给阿棠。她说这回没赶上趟不要紧，凭你这份留心的眼力，下回春水再涨，白榆渡总有你一席之地。"
            ]);
          }
        },
        {
          id: "free_quiet_day",
          label: "留在坊里陪小狸晒太阳、帮陶娘理齐兽粮账",
          detail: "安安静静把三日短工做圆满，听小狸在碟边拨水。",
          run(api) {
            api.flag("day3Result", "free_quiet");
            api.audio("breath");
            api.addXiMoment("第三日收工前，它把碟里逆壁爬上的水珠轻轻推到了你指尖");
            api.journal("第三日 · 坊中静日", "安安静静替陶娘理清了三日兽粮账。小狸不再怕你靠近，肯趴在你手边晒太阳。");
            api.endDay3Task("安稳的一晌", [
              "你替陶娘把三日短工的斗秤擦净归位，又替后院添满清水。缺耳小狸趴在窗光里，见你伸手过来，把碟边那颗逆壁爬起的水珠轻轻推到了你的指尖。",
              "未必每一趟都要争个头彩。你在白榆渡认得了水势、熟识了人和兽，下一趟再开春，路已铺在脚下。"
            ]);
          }
        }
      ]
    };
  }

  function finishClinic(api, careStyle) {
    api.flag("day3Result", careStyle === "revisit" ? "clinic_revisit" : "clinic_pack");
    api.audio("bell");
    api.addXiMoment("第三日你独立接诊拔苇刺时，它自己走上药案，贴着惊慌客兽的鼻尖低哼替你按稳了肩头");
    api.addCoop("掌钥后院独立接诊，与小狸默契合手替盐客幼兽拔出断苇刺");
    api.setBond("tao", "她出诊归来翻看你独立记下的第一单，笑称往后灵兽坊后院算有了半个掌柜。");
    api.journal("第三日接诊 · 独立办成第一单", careStyle === "revisit"
      ? "与小狸合手替盐客幼兽拔出断苇刺，约好三日后回坊复查，亲手在陶娘小账簿上落了第一笔。"
      : "与小狸合手替盐客幼兽拔出断苇刺，又配好路上换药的稳息草粉，盐客千恩万谢，记下了你的名号。");
    api.endDay3Task("账簿上的第一笔", [
      "敷上止血青膏后，小水貂竟舔了舔你沾着草香的指节。盐客松了老大一口气，记下你的嘱托，郑重把诊钱放在药案边。",
      "你研墨提笔，在陶娘那本泛黄的小账簿新页上，一笔一划记下了自己独立接下的第一单。门外阳光正好，缺耳小狸跳下药案，和后院那只伤脚痊愈的同窝挨在一起打起了盹。"
    ]);
  }

  // ==================== 三日小传 ====================
  function buildEnding(s) {
    const f = s.flags;
    let title, identity, lines, tomorrow;

    if (f.pilotUnlocked) {
      title = f.day3Result === "pilot_master" ? "雾里领水的人" : "记住水底的领水人";
      identity = "白榆渡 · 春汛船领水人";
      lines = [
        "三日短工期满，白榆渡人已不再只叫你灵兽坊帮工。阿棠把春汛船头的铜牌挂在你腰间，渡簿上你的名字旁边，端端正正印着缺耳汐纹狸的一枚小爪印。",
        f.day3Result === "pilot_master"
          ? "往后凡遇早雾封江，船工们都愿跟着你走西股那条活水。你知道那不是你一个人摸出来的道——那天在雾里，是它不等你开口，先把湿爪按在了你的手背上。"
          : "虽在东股擦过一回水下暗桩，你和阿棠合力脱困后，反而真正记牢了河底的脾气。下回雾再漫上三叉暗滩，你知道该先看小狸的银纹。"
      ];
      tomorrow = "明日起，春汛船头留着你的位置；你与小狸可以一起试着开一条此前无人敢走的夜渡。";
    } else if (f.shedUnlocked) {
      title = "船棚里的半张案台";
      identity = "阿棠船棚 · 合伙修船匠";
      lines = [
        "从一根磨毛的断铃绳追出西桥墩的暗石棱，再拆开船头穿眼亲手配出第一副船缆。阿棠说话算话，船棚里那张靠窗的木案从此留给了你，案头放着刻了记号的木刨。",
        "那只左耳缺角的汐纹狸成了船棚常客——每逢新船架上木马，它总爱先钻到船肚底下闻一遍湿缝，替你们省去许多暗患。"
      ];
      tomorrow = "明日起，船棚木门随时为你敞开；等春汛退去，你可以和阿棠一起筹备属于自己的第一趟船。";
    } else if (f.clinicUnlocked) {
      title = "后院的铜钥匙";
      identity = "灵兽坊后院 · 独立坐诊人";
      lines = [
        "你把试渡的喧闹留在了桥头，换来后院两只幼兽安稳的喘息，和一把磨得温润的铜钥匙。陶娘出诊归来翻看你独立记下的第一单，笑着没改一个字。",
        "小狸再也不用隔着门缝替同窝留鱼了。傍晚收铺时，两只墨色小脑袋挨在一起等你添水；客人们带着受惊的灵兽跨进后院，也会放心交到你手里。"
      ];
      tomorrow = "明日起，后院钥匙挂在你腰间；伤脚幼兽痊愈后仍常顺着门底回来，盐客的口信也在西盐道慢慢传开。";
    } else {
      title = "渡口留下的眼力";
      identity = "白榆渡 · 知水短工";
      lines = [
        "三日转瞬过去，春汛船照常北上，陶娘照旧点起门灯。你虽未在这一回抢下领水船头或后院钥匙，却亲手试出过表流与底流的差池，也认清了白榆渡人与兽各自的脾性。",
        "袖口里那截磨毛的断绳和这三日练出的眼力，都不会白费。下次春潮再起、或换一桩渡口难事，你已经知道该先看水底、先听兽意。"
      ];
      tomorrow = "明日可以重回第一日再试另一条路，或是看看封河那年，白榆渡又长出了怎样的难题。";
    }

    const aspObj = ASPIRATIONS.find((a) => a.id === s.aspiration);
    return {
      id: f.pilotUnlocked ? "spring_pilot" : f.shedUnlocked ? "spring_shed" : f.clinicUnlocked ? "spring_clinic" : "spring_free",
      scenarioTitle: "春汛局 · 桥下那声铃",
      title,
      identity,
      lines,
      tomorrow,
      aspirationText: aspObj ? aspObj.label : "顺着河水走走看"
    };
  }

  window.DuchunScenarios = window.DuchunScenarios || {};
  window.DuchunScenarios.spring = {
    id: "spring",
    name: "春汛局 · 桥下那声铃",
    subtitle: "第一局 · 春水涨过石阶，蒲草往东，汐纹狸往西",
    intro: [
      "你来白榆渡的灵兽坊做三天短工。春汛漫过桥墩，河面上的蒲草顺水往东漂，柜脚下那只左耳缺角的汐纹狸，却总沿着岸往西走。",
      "明早阿棠替春汛船招领水人，后院的伤脚幼兽也要换药。这三日，你打算先替自己挣来哪一样？"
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
