(() => {
  "use strict";

  const Engine = window.DuchunEngine;
  const Audio = window.DuchunAudio;
  const $ = (id) => document.getElementById(id);

  const PLATES = {
    bridge: { src: "assets/bridge-scene.jpg", alt: "春汛石桥西墩，缺耳汐纹狸伏在湿青石沿盯着水下暗漩，一只葫芦顺流漂向桥洞东边。" },
    dock: { src: "assets/dock-scene.webp", alt: "柳枝垂落木跳板上方，船匠阿棠赤脚坐在篷船沿边低头理缆。" },
    shop: { src: "assets/xi-shop.webp", alt: "灵兽坊柜脚边，缺耳汐纹狸抬起头，肩上三道银纹映着窗光，尾尖两瓣月牙鳍高翘。" },
    yard: { src: "assets/xi-yard.webp", alt: "灵兽坊后院树影斑驳，旧竹笼搁在石阶边，缺耳汐纹狸轻盈跃过青石。" },
    sense: { src: "assets/xi-sense.webp", alt: "缺耳汐纹狸俯下身，肩上三道银纹亮起，一线水珠逆着陶碟内壁升到胡须前。" },
    pair: { src: "assets/xi-pair.webp", alt: "两只汐纹狸伏在湿石与芦苇间，鼻尖轻轻相触，月牙尾鳍在微光下舒展。" },
    shed: { src: "assets/shed-scene.jpg", alt: "阿棠的木船棚内，待修的小木船架在木马上，晨光斜照过绳缆、长篙与木刨花。" },
    emptyShop: { src: "assets/empty-shop.webp", alt: "窗格洒下碎光，灵兽坊柜脚旁只剩浅陶碟与草窝。" },
    emptyYard: { src: "assets/empty-yard.webp", alt: "后院树影下竹笼横卧石阶边，通往铺子的木门敞着。" }
  };

  let state = Engine.createFreshState("spring");
  let memories = [];
  let selectedObjectId = null;
  let draftDispatch = { playerPos: null, xiPos: null, gesture: null };
  let lastArtKey = null;
  let activeNoteTab = "bond";

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function pulseRipple() {
    const ring = $("ripple-ring");
    if (!ring) return;
    ring.classList.remove("pulse");
    void ring.offsetWidth;
    ring.classList.add("pulse");
  }

  function playAudios(list) {
    if (!Array.isArray(list) || !list.length) return;
    for (const kind of list) {
      Audio.play(kind);
      if (["water", "horn", "bell", "breath"].includes(kind)) {
        pulseRipple();
      }
    }
  }

  function setArt(artKey) {
    const plate = PLATES[artKey] || PLATES.dock;
    const img = $("scene-art");
    if (lastArtKey === artKey && img.getAttribute("src") === plate.src) return;
    lastArtKey = artKey;
    img.classList.add("fading");
    img.src = plate.src;
    img.alt = plate.alt;
    requestAnimationFrame(() => {
      setTimeout(() => img.classList.remove("fading"), 45);
    });
  }

  function persist() {
    Engine.saveStorage({ state, memories });
  }

  function hydrate() {
    const saved = Engine.loadStorage();
    if (!saved) return;
    if (Array.isArray(saved.memories)) {
      memories = saved.memories.slice(0, 24);
    }
    if (saved.state && typeof saved.state === "object" && saved.state.scenarioId) {
      state = saved.state;
    }
  }

  function recordMemoryIfEnding(view) {
    if (!view.ending) return;
    const e = view.ending;
    const exists = memories.some(
      (m) => m.id === e.id && m.title === e.title && m.identity === e.identity && m.tomorrow === e.tomorrow
    );
    if (!exists) {
      memories.unshift({
        id: e.id,
        scenarioTitle: e.scenarioTitle,
        title: e.title,
        identity: e.identity,
        tomorrow: e.tomorrow,
        xiMoments: [...view.xiMoments]
      });
    }
  }

  function renderProseWithKeywords(container, lines, objects, aliases) {
    container.replaceChildren();
    const linked = new Set();
    const keywords = objects.flatMap((obj) =>
      [...new Set([obj.label, ...(aliases[obj.id] || [])])].map((word) => ({ word, obj }))
    );

    for (const line of lines) {
      const p = el("p");
      let from = 0;
      while (from < line.length) {
        let next = null;
        for (const { word, obj } of keywords) {
          if (linked.has(obj.id)) continue;
          const at = line.indexOf(word, from);
          if (at !== -1 && (!next || at < next.at || (at === next.at && word.length > next.word.length))) {
            next = { at, word, obj };
          }
        }
        if (!next) {
          p.append(line.slice(from));
          break;
        }
        if (next.at > from) p.append(line.slice(from, next.at));
        const btn = el("button", next.word, "story-word");
        btn.type = "button";
        btn.dataset.objId = next.obj.id;
        btn.setAttribute("aria-pressed", String(selectedObjectId === next.obj.id));
        btn.addEventListener("click", () => toggleObjectDetail(next.obj.id));
        p.append(btn);
        linked.add(next.obj.id);
        from = next.at + next.word.length;
      }
      container.append(p);
    }
  }

  function toggleObjectDetail(objId) {
    selectedObjectId = selectedObjectId === objId ? null : objId;
    renderObjectDetail();
  }

  function renderObjectDetail() {
    const view = Engine.getView(state);
    if (view.mode !== "roam" || !view.started) return;
    const detail = $("roam-detail");
    const obj = view.objects.find((o) => o.id === selectedObjectId);
    for (const node of document.querySelectorAll("[data-obj-id]")) {
      node.setAttribute("aria-pressed", String(node.dataset.objId === selectedObjectId));
    }
    if (!obj) {
      detail.hidden = true;
      detail.replaceChildren();
      return;
    }
    detail.hidden = false;
    detail.replaceChildren(el("strong", obj.label), document.createTextNode(obj.description));
  }

  function renderPlaceRibbon(view) {
    const ribbon = $("place-ribbon");
    if (!view.canTravel) {
      ribbon.hidden = true;
      ribbon.replaceChildren();
      return;
    }
    ribbon.hidden = false;
    ribbon.replaceChildren(
      ...view.locations.map((loc) => {
        const btn = el("button", undefined, "place-tab");
        btn.type = "button";
        btn.dataset.loc = loc.id;
        if (loc.active) btn.setAttribute("aria-current", "location");
        btn.append(el("span", loc.label), el("small", loc.note));
        btn.addEventListener("click", () => {
          const res = Engine.travel(state, loc.id);
          if (res.state !== state) {
            state = res.state;
            selectedObjectId = null;
            playAudios(res.audio);
            render();
            persist();
          }
        });
        return btn;
      })
    );
  }

  function renderIntro(view) {
    $("intro-sub").textContent = view.intro.subtitle;
    $("intro-title").textContent = view.intro.title;
    const prose = $("intro-prose");
    prose.replaceChildren(...view.intro.lines.map((line) => el("p", line)));

    const list = $("aspiration-list");
    list.replaceChildren(
      ...view.intro.aspirations.map((asp) => {
        const btn = el("button", undefined, "aspiration-card");
        btn.type = "button";
        btn.dataset.aspiration = asp.id;
        btn.append(el("strong", asp.label), el("small", asp.note));
        btn.addEventListener("click", () => {
          const res = Engine.chooseAspiration(state, asp.id);
          state = res.state;
          selectedObjectId = null;
          playAudios(res.audio);
          render();
          persist();
          $("roam-title").focus({ preventScroll: true });
        });
        return btn;
      })
    );

    const otherId = view.scenarioId === "spring" ? "drought" : "spring";
    const switchBtn = $("btn-switch-scenario-intro");
    switchBtn.textContent = otherId === "drought"
      ? "也可以直接体验第二局：封河局 · 浅滩渡药船 →"
      : "返回首章默认局势：春汛局 · 桥下那声铃 →";
    switchBtn.onclick = () => startScenario(otherId);
  }

  function renderRoam(view) {
    const hasFeedback = Boolean(view.feedback);
    const title = hasFeedback ? view.feedback.title : view.scene.title;
    const lines = hasFeedback ? view.feedback.lines : view.scene.lines;

    $("roam-title").textContent = title;
    const lookBtn = $("btn-look-around");
    lookBtn.hidden = !hasFeedback;
    lookBtn.onclick = () => {
      state = { ...state, feedback: null };
      render();
      persist();
    };

    renderProseWithKeywords($("roam-prose"), lines, view.objects, view.aliases);

    const chips = $("roam-objects");
    chips.replaceChildren(
      ...view.objects.map((obj) => {
        const btn = el("button", obj.label, "chip-btn");
        btn.type = "button";
        btn.dataset.objId = obj.id;
        btn.setAttribute("aria-pressed", String(selectedObjectId === obj.id));
        btn.addEventListener("click", () => toggleObjectDetail(obj.id));
        return btn;
      })
    );
    renderObjectDetail();

    const list = $("roam-actions");
    list.replaceChildren(
      ...view.actions.map((action) => {
        const btn = el("button", undefined, "action-btn" + (action.isPassTime ? " pass-time" : ""));
        btn.type = "button";
        btn.dataset.action = action.id;
        const head = el("span", undefined, "action-head");
        head.append(el("strong", action.label));
        if (action.cost > 0) head.append(el("span", "占一晌", "cost-tag"));
        btn.append(head);
        if (action.detail) btn.append(el("small", action.detail));
        btn.addEventListener("click", () => {
          const res = Engine.actRoam(state, action.id);
          state = res.state;
          selectedObjectId = null;
          playAudios(res.audio);
          render();
          persist();
          focusActiveHeading();
        });
        return btn;
      })
    );
  }

  function renderTrial(view) {
    const tv = view.trial;
    $("trial-badge").textContent = tv.badge;
    $("trial-title").textContent = tv.title;

    for (const li of $("beat-steps").querySelectorAll("li")) {
      const idx = Number(li.dataset.step);
      li.classList.toggle("active", idx === tv.stepIndex);
      li.classList.toggle("done", idx < tv.stepIndex);
    }

    $("trial-prose").replaceChildren(...tv.prose.map((line) => el("p", line)));

    const inspectWrap = $("trial-inspect-wrap");
    const inspectList = $("trial-inspect-list");
    const inspectDetail = $("trial-inspect-detail");
    if (tv.inspectables && tv.inspectables.length) {
      inspectWrap.hidden = false;
      inspectList.replaceChildren(
        ...tv.inspectables.map((item) => {
          const btn = el("button", undefined, "chip-btn" + (item.done ? " inspected" : ""));
          btn.type = "button";
          btn.dataset.inspect = item.id;
          if (item.done) btn.append(el("span", "", "check-dot"));
          btn.append(document.createTextNode(item.label));
          btn.addEventListener("click", () => {
            const res = Engine.inspectTrial(state, item.id);
            state = res.state;
            playAudios(res.audio);
            render();
            persist();
          });
          return btn;
        })
      );
      if (view.feedback) {
        inspectDetail.hidden = false;
        inspectDetail.replaceChildren(el("strong", view.feedback.title), ...view.feedback.lines.map((l) => el("p", l)));
      } else {
        inspectDetail.hidden = true;
      }
    } else {
      inspectWrap.hidden = true;
      inspectDetail.hidden = true;
    }

    const dispatchWrap = $("trial-dispatch-wrap");
    const round2Wrap = $("trial-round2-actions");

    if (tv.dispatch) {
      dispatchWrap.hidden = false;
      round2Wrap.hidden = true;

      const { playerOptions, xiOptions, gestureOptions } = tv.dispatch;
      if (!playerOptions.some((o) => o.id === draftDispatch.playerPos)) {
        draftDispatch.playerPos = playerOptions[0].id;
      }
      if (!xiOptions.some((o) => o.id === draftDispatch.xiPos)) {
        draftDispatch.xiPos = xiOptions[0].id;
      }
      if (!gestureOptions.some((o) => o.id === draftDispatch.gesture)) {
        draftDispatch.gesture = gestureOptions[gestureOptions.length - 1].id;
      }

      const renderRadioGroup = (container, options, key, cardClass) => {
        container.replaceChildren(
          ...options.map((opt) => {
            const btn = el("button", undefined, cardClass);
            btn.type = "button";
            btn.setAttribute("role", "radio");
            btn.dataset.choice = opt.id;
            btn.setAttribute("aria-checked", String(draftDispatch[key] === opt.id));
            btn.append(el("strong", opt.label), el("small", opt.meta || opt.desc || ""));
            btn.addEventListener("click", () => {
              draftDispatch[key] = opt.id;
              renderTrial(Engine.getView(state));
            });
            return btn;
          })
        );
      };

      renderRadioGroup($("dispatch-player"), playerOptions, "playerPos", "dispatch-card");
      renderRadioGroup($("dispatch-xi"), xiOptions, "xiPos", "dispatch-card");
      renderRadioGroup($("dispatch-gesture"), gestureOptions, "gesture", "gesture-pill");

      const pLabel = playerOptions.find((o) => o.id === draftDispatch.playerPos)?.label || "";
      const xLabel = xiOptions.find((o) => o.id === draftDispatch.xiPos)?.label || "";
      const gLabel = gestureOptions.find((o) => o.id === draftDispatch.gesture)?.label || "";
      $("dispatch-preview").textContent =
        "本次分工：你「" + pLabel + "」；以「" + gLabel + "」指派小狸「" + xLabel + "」。派出去后要到下一声号子才回位。";

      $("btn-commit-round1").onclick = () => {
        const res = Engine.submitTrialRound1(state, draftDispatch.playerPos, draftDispatch.xiPos, draftDispatch.gesture);
        state = res.state;
        playAudios(res.audio);
        render();
        persist();
        $("trial-title").focus({ preventScroll: true });
      };
    } else {
      dispatchWrap.hidden = true;
      round2Wrap.hidden = false;
      round2Wrap.replaceChildren(
        ...(tv.round2Actions || []).map((action) => {
          const btn = el("button", undefined, "action-btn");
          btn.type = "button";
          btn.dataset.action = action.id;
          const head = el("span", undefined, "action-head");
          head.append(el("strong", action.label));
          btn.append(head);
          if (action.detail) btn.append(el("small", action.detail));
          btn.addEventListener("click", () => {
            const res = Engine.actTrialRound2(state, action.id);
            state = res.state;
            draftDispatch = { playerPos: null, xiPos: null, gesture: null };
            playAudios(res.audio);
            render();
            persist();
            focusActiveHeading();
          });
          return btn;
        })
      );
    }
  }

  function renderDay3Task(view) {
    const dv = view.day3Task;
    $("day3-badge").textContent = dv.badge;
    $("day3-title").textContent = dv.title;
    $("day3-prose").replaceChildren(...dv.prose.map((l) => el("p", l)));

    const inspectWrap = $("day3-inspect-wrap");
    const inspectList = $("day3-inspect-list");
    const inspectDetail = $("day3-inspect-detail");
    if (dv.inspectables && dv.inspectables.length) {
      inspectWrap.hidden = false;
      inspectList.replaceChildren(
        ...dv.inspectables.map((item) => {
          const btn = el("button", undefined, "chip-btn" + (item.done ? " inspected" : ""));
          btn.type = "button";
          btn.dataset.inspect = item.id;
          if (item.done) btn.append(el("span", "", "check-dot"));
          btn.append(document.createTextNode(item.label));
          btn.addEventListener("click", () => {
            const res = Engine.inspectDay3(state, item.id);
            state = res.state;
            playAudios(res.audio);
            render();
            persist();
          });
          return btn;
        })
      );
      if (view.feedback) {
        inspectDetail.hidden = false;
        inspectDetail.replaceChildren(el("strong", view.feedback.title), ...view.feedback.lines.map((l) => el("p", l)));
      } else {
        inspectDetail.hidden = true;
      }
    } else {
      inspectWrap.hidden = true;
      inspectDetail.hidden = true;
    }

    $("day3-actions").replaceChildren(
      ...(dv.actions || []).map((action) => {
        const btn = el("button", undefined, "action-btn");
        btn.type = "button";
        btn.dataset.action = action.id;
        const head = el("span", undefined, "action-head");
        head.append(el("strong", action.label));
        btn.append(head);
        if (action.detail) btn.append(el("small", action.detail));
        btn.addEventListener("click", () => {
          const res = Engine.actDay3(state, action.id);
          state = res.state;
          playAudios(res.audio);
          render();
          persist();
          focusActiveHeading();
        });
        return btn;
      })
    );
  }

  function renderEnding(view) {
    recordMemoryIfEnding(view);
    const e = view.ending;
    $("ending-scenario").textContent = e.scenarioTitle + " · 三日小传（起手心念：" + e.aspirationText + "）";
    $("ending-title").textContent = e.title;
    $("ending-identity").textContent = "新得去处 · " + e.identity;
    $("ending-prose").replaceChildren(...e.lines.map((l) => el("p", l)));
    $("ending-tomorrow").textContent = e.tomorrow;

    const xiList = $("ending-xi-list");
    const xiItems = view.xiMoments.length
      ? view.xiMoments
      : ["这三日你带它走过白榆渡与后院，它认得了你的脚步，不再躲着你。"];
    xiList.replaceChildren(...xiItems.map((m) => el("li", m)));

    const coopList = $("ending-coop-list");
    const coopItems = view.coops.length
      ? view.coops
      : ["初至白榆渡的三日磨合，已经替下一趟同行埋下了默契。"];
    coopList.replaceChildren(...coopItems.map((c) => el("li", c)));

    const otherId = view.scenarioId === "spring" ? "drought" : "spring";
    const nextBtn = $("btn-next-scenario");
    nextBtn.textContent = otherId === "drought"
      ? "再过三日 · 开启「封河局 · 浅滩渡药船」"
      : "再过三日 · 回到「春汛局 · 桥下那声铃」";
    nextBtn.onclick = () => startScenario(otherId);

    $("btn-revisit").onclick = () => startScenario(view.scenarioId);

    const memList = $("memories-list");
    if (memories.length) {
      memList.replaceChildren(
        ...memories.map((m) => {
          const box = el("div", undefined, "memory-item");
          box.append(
            el("h4", m.title + " · " + m.identity),
            el("p", "【" + m.scenarioTitle + "】" + m.tomorrow)
          );
          return box;
        })
      );
    } else {
      memList.replaceChildren(el("p", "尚未记下往期小传。"));
    }
  }

  function focusActiveHeading() {
    const targetId = !state.started
      ? "intro-title"
      : state.mode === "ending"
        ? "ending-title"
        : state.mode === "trial"
          ? "trial-title"
          : state.mode === "day3task"
            ? "day3-title"
            : "roam-title";
    const node = $(targetId);
    if (node) node.focus({ preventScroll: true });
  }

  function render() {
    const view = Engine.getView(state);
    setArt(view.artKey);

    $("scenario-tag").textContent = view.scenarioId === "spring" ? "春汛局" : "封河局";
    $("day-phase").textContent = view.started ? view.dayText + " " + view.phaseText : "卷首";
    $("place-name").textContent = view.started && view.mode !== "ending" ? view.locationName : "";

    const notesCount = view.items.length + view.coops.length + view.xiMoments.length;
    const badge = $("notes-badge");
    badge.hidden = notesCount === 0;
    badge.textContent = String(notesCount);

    renderPlaceRibbon(view);

    $("view-intro").hidden = view.started;
    $("view-roam").hidden = !view.started || view.mode !== "roam";
    $("view-trial").hidden = !view.started || view.mode !== "trial";
    $("view-day3").hidden = !view.started || view.mode !== "day3task";
    $("view-ending").hidden = !view.started || view.mode !== "ending";

    if (!view.started) renderIntro(view);
    else if (view.mode === "roam") renderRoam(view);
    else if (view.mode === "trial") renderTrial(view);
    else if (view.mode === "day3task") renderDay3Task(view);
    else if (view.mode === "ending") renderEnding(view);
  }

  function startScenario(scenarioId) {
    if ($("modal").open) $("modal").close();
    state = Engine.createFreshState(scenarioId);
    selectedObjectId = null;
    draftDispatch = { playerPos: null, xiPos: null, gesture: null };
    render();
    persist();
    focusActiveHeading();
  }

  // ==================== Modal: 手记 & 局势菜单 ====================
  const modal = $("modal");
  function openModal(title) {
    $("modal-title").textContent = title;
    const body = $("modal-body");
    body.replaceChildren();
    if (!modal.open) modal.showModal();
    $("modal-close").focus({ preventScroll: true });
    return body;
  }

  function renderNotesModal() {
    const view = Engine.getView(state);
    const body = openModal("随身手记");
    const tabs = [
      { id: "bond", label: "人兽默契" },
      { id: "items", label: "行囊（" + view.items.length + "）" },
      { id: "people", label: "渡口人情" },
      { id: "journal", label: "见闻录（" + view.journal.length + "）" }
    ];

    const strip = el("div", undefined, "tab-strip");
    strip.setAttribute("role", "tablist");
    const panel = el("div", undefined, "note-list");

    const drawTab = () => {
      for (const b of strip.querySelectorAll("button")) {
        b.setAttribute("aria-selected", String(b.dataset.tab === activeNoteTab));
      }
      panel.replaceChildren();
      if (activeNoteTab === "bond") {
        const gCard = el("div", undefined, "note-card");
        gCard.append(el("h4", "缺耳汐纹狸认识的手势"));
        view.gestures.forEach((g) => gCard.append(el("p", "「" + g.label + "」— " + g.desc)));
        panel.append(gCard);

        const cCard = el("div", undefined, "note-card");
        cCard.append(el("h4", "真正完成过的配合"));
        if (view.coops.length) {
          view.coops.forEach((c) => cCard.append(el("p", "· " + c)));
        } else {
          cCard.append(el("p", "尚未一起完成过实打实的配合。去水边试一试猜想，或傍晚陪它共息吧。"));
        }
        panel.append(cCard);

        const xCard = el("div", undefined, "note-card");
        xCard.append(el("h4", "它自己做过的事"));
        if (view.xiMoments.length) {
          view.xiMoments.forEach((x) => xCard.append(el("p", "· " + x)));
        } else {
          xCard.append(el("p", "它还在留心观察你。相处久了，你会看见它自己的主意。"));
        }
        panel.append(xCard);
      } else if (activeNoteTab === "items") {
        if (!view.items.length) {
          panel.append(el("p", "手边暂无随身物件。去白榆渡或灵兽坊细看四周，或许能拾起用得上的草、绳或工具。"));
        } else {
          view.items.forEach((item) => {
            const card = el("div", undefined, "note-card");
            card.append(el("h4", item.name), el("p", item.note));
            panel.append(card);
          });
        }
      } else if (activeNoteTab === "people") {
        const rows = [
          { name: "缺耳的汐纹狸", text: view.bonds.xi },
          { name: "船匠阿棠", text: view.bonds.tang },
          { name: "掌柜陶娘", text: view.bonds.tao }
        ];
        rows.forEach((r) => {
          const card = el("div", undefined, "note-card");
          card.append(el("h4", r.name), el("p", r.text));
          panel.append(card);
        });
      } else {
        view.journal.forEach((entry) => {
          const card = el("div", undefined, "note-card");
          card.append(
            el("span", "第" + ["", "一", "二", "三"][entry.day] + "日 · " + entry.phase, "note-meta"),
            el("h4", entry.title),
            el("p", entry.text)
          );
          panel.append(card);
        });
      }
    };

    tabs.forEach((t) => {
      const btn = el("button", t.label, "tab-btn");
      btn.type = "button";
      btn.dataset.tab = t.id;
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => {
        activeNoteTab = t.id;
        drawTab();
      });
      strip.append(btn);
    });

    body.append(strip, panel);
    drawTab();
  }

  function renderMenuModal() {
    const view = Engine.getView(state);
    const body = openModal("局势与重来");

    const scSec = el("section", undefined, "menu-section");
    scSec.append(el("h3", "两套手写三日局势（重开更换难题）"));

    const scenarios = [
      { id: "spring", title: "春汛局 · 桥下那声铃", desc: "第一套局势：蒲草沉浮试底流、两声号子桥下取铃、试渡与坊里值守撞期，第三日解锁掌船/船棚/接诊。" },
      { id: "drought", title: "封河局 · 浅滩渡药船", desc: "第二套局势：官堤封旧河，竹篙试硬砂与虚泥、早潮两声号子引药船，第三日解锁夜渡/改平船底/群兽治缸。" }
    ];
    scenarios.forEach((sc) => {
      const btn = el("button", undefined, "menu-btn" + (sc.id === view.scenarioId ? " active-scenario" : ""));
      btn.type = "button";
      btn.append(
        el("strong", sc.title + (sc.id === view.scenarioId ? "（当前）" : "")),
        el("small", sc.desc)
      );
      btn.addEventListener("click", () => startScenario(sc.id));
      scSec.append(btn);
    });

    const helpSec = el("section", undefined, "menu-section");
    helpSec.append(
      el("h3", "试演玩法说明"),
      el("p", "1. 细看正文下划线词句、以蒲草或竹篙试水、询问渡口熟人皆不耗时，可按自己节奏慢慢读。"),
      el("p", "2. 标明「占一晌」的练习、试渡或值守才会推进半天。第一晚只够认真学一门功夫，会实实在在改变次日的配合。"),
      el("p", "3. 第二日「两声号子」不标推荐答案——请靠自己试出的水势与线索，主动分派人与兽的去向。第三日将开启你亲手挣来的新身份玩法。")
    );

    body.append(scSec, helpSec);
  }

  $("btn-notes").addEventListener("click", renderNotesModal);
  $("btn-menu").addEventListener("click", renderMenuModal);
  $("modal-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (ev) => {
    if (ev.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
      modal.close();
    }
  });

  $("btn-sound").addEventListener("click", async () => {
    const res = await Audio.toggle();
    const btn = $("btn-sound");
    if (!res.supported) {
      btn.disabled = true;
      $("sound-label").textContent = "此处无声";
      return;
    }
    btn.setAttribute("aria-pressed", String(res.enabled));
    $("sound-label").textContent = res.enabled ? "声景开" : "声景关";
  });

  hydrate();
  render();
  persist();
})();
