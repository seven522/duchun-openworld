(() => {
  "use strict";

  const Data = window.SandboxData;
  const FX = window.SandboxFX;
  const Events = window.SandboxEvents;
  const Engine = window.SandboxEngine;
  const Audio = window.SandboxAudio;
  const CanvasViews = window.SandboxCanvasViews;
  const Combat = window.SandboxCombat;
  const $ = (id) => document.getElementById(id);

  const PLATES = {
    bridge: "assets/bridge-scene.jpg",
    dock: "assets/dock-scene.webp",
    shop: "assets/xi-shop.webp",
    yard: "assets/xi-yard.webp",
    sense: "assets/xi-sense.webp",
    pair: "assets/xi-pair.webp",
    shed: "assets/shed-scene.jpg",
    thunder_deer: "assets/thunder-deer.jpg",
    evo_xi: "assets/evo-xi.jpg"
  };

  let state = Engine.load();
  let activeTab = "desk";
  let pickedCard = null; // { kind: "item", itemId } | { kind: "beast", beastUid }
  let draggingCard = null;
  let selectedMapRegion = null;
  let inkMap = null;
  let activeBreath = null;
  let activeTaming = null;
  let activeCombat = null;
  let combatModeOverride = false;
  let negState = null;

  function el(tag, text, className) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (className) n.className = className;
    return n;
  }

  function showBanner(title, text, audioKind) {
    state.lastToast = { title, text };
    $("banner-title").textContent = title;
    $("banner-text").textContent = text;
    if (audioKind) Audio.play(audioKind);
  }

  function setPicked(cardRef) {
    pickedCard = cardRef;
    document.body.classList.toggle("card-armed", Boolean(pickedCard || draggingCard));
    renderTray();
    updateSlotPreviews();
  }

  function getActiveCard() {
    return draggingCard || pickedCard;
  }

  function updateSlotPreviews() {
    const card = getActiveCard();
    for (const slot of document.querySelectorAll(".drop-target")) {
      const prev = slot.querySelector(".slot-preview");
      if (!prev) continue;
      if (card) {
        prev.textContent = "✦ " + Engine.describeCollisionPreview(state, card, slot.dataset.target);
      } else {
        prev.textContent = "";
      }
    }
  }

  function wireDropTarget(node, targetId, onPlainClick) {
    node.classList.add("drop-target");
    node.dataset.target = targetId;
    node._plainClick = onPlainClick;
    if (node.dataset.dropWired === "1") return;
    node.dataset.dropWired = "1";

    node.addEventListener("dragover", (ev) => {
      if (!getActiveCard()) return;
      ev.preventDefault();
      node.classList.add("drag-over");
    });
    node.addEventListener("dragleave", () => {
      node.classList.remove("drag-over");
    });
    node.addEventListener("drop", (ev) => {
      ev.preventDefault();
      node.classList.remove("drag-over");
      const card = getActiveCard();
      if (!card) return;
      draggingCard = null;
      setPicked(null);
      runCollision(card, node.dataset.target);
    });
    node.addEventListener("click", (ev) => {
      if (ev.target.closest("button.inline-action")) return;
      const card = pickedCard;
      if (card) {
        setPicked(null);
        runCollision(card, node.dataset.target);
      } else if (node._plainClick) {
        node._plainClick();
      }
    });
  }

  function runCollision(cardRef, targetId) {
    const before = FX.captureSnapshot(state);
    const res = Engine.resolveCollision(state, cardRef, targetId);
    showBanner(res.title, res.text, res.audio || "drop");
    FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
    Engine.save(state);
    renderAll();
    if (res.openEvent) openOverlay({ type: "event", event: res.openEvent });
    else if (res.openOverlay) openOverlay(res.openOverlay);
  }

  function flushPendingEvent() {
    if (!state.pendingEvent) return false;
    const ev = state.pendingEvent;
    state.pendingEvent = null;
    openOverlay({ type: "event", event: ev });
    return true;
  }

  // ==================== Render HUD & Tabs ====================
  function renderHud() {
    const season = Engine.getSeason(state);
    const reg = Data.REGIONS[state.regionId];
    const realm = Engine.getRealm(state);

    const activeBeast = Engine.getBeast(state, state.activeBeastUid);
    const bgKey = activeTab === "sanctuary" && activeBeast?.evolvedId && activeBeast.artKey === "evo_xi"
      ? "evo_xi"
      : reg.artKey;
    $("bg-art").src = PLATES[bgKey] || PLATES.bridge;
    $("hud-time").textContent = "第 " + state.day + " 日 · " + (state.half === 0 ? "上午" : "傍晚") + " · " + season.name;
    $("hud-region").textContent = reg.name;
    $("hud-realm").textContent = realm.name + " (" + state.qi + "/" + realm.qiReq + ")";
    $("hud-stones").textContent = "灵石 " + state.stones + (state.debt > 0 ? "（债 " + state.debt + "）" : "");
    $("hud-stamina").textContent = "体力 " + state.stamina + "/" + state.maxStamina;

    if (state.lastToast) {
      $("banner-title").textContent = state.lastToast.title;
      $("banner-text").textContent = state.lastToast.text;
    }

    for (const tab of document.querySelectorAll(".domain-tab")) {
      tab.setAttribute("aria-selected", String(tab.dataset.tab === activeTab));
    }
    const badge = $("events-badge");
    if (badge) {
      const count = state.unreadEvents || 0;
      badge.hidden = count <= 0;
      badge.textContent = String(count);
    }
    $("panel-desk").hidden = activeTab !== "desk";
    $("panel-map").hidden = activeTab !== "map";
    $("panel-sanctuary").hidden = activeTab !== "sanctuary";
    $("panel-chronicle").hidden = activeTab !== "chronicle";
  }

  // ==================== TAB 1: 眼前桌面 ====================
  function renderDesk() {
    const reg = Data.REGIONS[state.regionId];
    $("desk-region-name").textContent = reg.name + " · " + reg.tagline;
    $("desk-region-desc").textContent = reg.desc;

    // One-click region jump bar (zero friction!)
    const qt = $("quick-travel-bar");
    if (qt) {
      qt.replaceChildren(el("span", "一秒赶路：", "muted-line"));
      for (const r of Object.values(Data.REGIONS)) {
        const unlocked = Engine.isRegionUnlocked(state, r.id);
        const here = r.id === state.regionId;
        const hot =
          (r.id === "baiyu" && state.arcs?.oldRiver?.stage === 1) ||
          (r.id === "qilei" && state.arcs?.thunderTrial?.stage === 2) ||
          (r.id === "xiyan" && (state.arcs?.saltWell?.stage === 1 || state.arcs?.saltWell?.stage === 2)) ||
          (r.id === "qingming" && unlocked && state.arcs?.qingming?.stage === 1);
        const btn = el(
          "button",
          (hot && !here ? "⚡" : r.id === "qingming" && unlocked ? "✦" : "") + r.name + (!unlocked ? "（未启）" : ""),
          "qt-pill" + (here ? " here" : "") + (hot ? " hot" : "") + (!unlocked ? " locked" : "")
        );
        btn.type = "button";
        btn.disabled = here;
        btn.addEventListener("click", () => {
          const before = FX.captureSnapshot(state);
          const res = Engine.travelTo(state, r.id, false);
          showBanner(res.title, res.text, res.audio || "card");
          FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
          Engine.save(state);
          renderAll();
          if (res.ok) flushPendingEvent();
        });
        qt.append(btn);
      }
    }

    const quick = $("desk-quick-actions");
    quick.replaceChildren();
    const b1 = el("button", "节律共息 / 借感声呐", "btn-secondary");
    b1.type = "button";
    b1.addEventListener("click", () => openOverlay({ type: "breath", beastUid: state.activeBeastUid }));
    const b2 = el("button", "进野踪驯兽", "btn-secondary");
    b2.type = "button";
    b2.addEventListener("click", () => openOverlay({ type: "taming", speciesId: reg.wildBeast }));
    const b3 = el("button", "五格战盘斗法", "btn-secondary");
    b3.type = "button";
    b3.addEventListener("click", () => openOverlay({ type: "combat", enemy: reg.enemyPool[0] }));
    const b4 = el("button", "本地坊市买卖", "btn-secondary");
    b4.type = "button";
    b4.addEventListener("click", () => openOverlay({ type: "market" }));
    const bounties = Engine.getRegionBounties(state, reg.id);
    const b5 = el("button", "当地悬赏榜（" + bounties.length + "）", bounties.length ? "btn-primary" : "btn-secondary");
    b5.type = "button";
    b5.addEventListener("click", () => openOverlay({ type: "bounties" }));
    quick.append(b1, b2, b3, b4, b5);

    const sonar = $("sonar-clue");
    if (state.sonarDiscovered[reg.id]) {
      sonar.hidden = false;
      sonar.textContent = "✦ " + state.sonarDiscovered[reg.id];
    } else {
      sonar.hidden = true;
    }

    const grid = $("desk-slots");
    grid.replaceChildren();

    // Prepend dynamic major-arc slots for this region + visiting NPCs
    const arcSlots = Events ? Events.getDynamicArcSlots(state) : [];
    const dynamicSlots = [
      ...arcSlots,
      ...reg.slots.filter((slot) => {
        if (slot.kind === "npc") return state.npcState[slot.npcId]?.region === reg.id;
        return true;
      })
    ];
    for (const [npcId, ns] of Object.entries(state.npcState)) {
      if (ns.region === reg.id && !dynamicSlots.some((s) => s.npcId === npcId)) {
        const npc = Data.NPCS[npcId];
        dynamicSlots.push({
          id: "npc_" + npcId,
          kind: "npc",
          npcId,
          name: npc.name + "（旅驻于此）",
          tag: "重逢人物 · 拖筹码上案台",
          desc: "世事流转，她如今正在" + reg.name + "谋生。拖牌或点她拉开案台叙旧交易。"
        });
      }
    }

    for (const slot of dynamicSlots) {
      const card = el("div", undefined, "scene-slot" + (slot.kind === "arc" ? " arc-slot" : ""));
      const top = el("div", undefined, "slot-top");
      top.append(el("h3", slot.name), el("span", slot.tag, "slot-tag"));
      const desc = el("p", slot.desc);
      const foot = el("div", undefined, "slot-footer");
      const preview = el("span", "", "slot-preview");
      foot.append(preview);

      const btnGroup = el("div", undefined, "btn-row");
      const smartActs = Engine.getSmartSlotActions(state, slot);
      for (const sa of smartActs) {
        const sBtn = el("button", sa.label, (sa.primary ? "btn-primary" : "btn-secondary") + " inline-action");
        sBtn.type = "button";
        sBtn.addEventListener("click", () => {
          if (sa.custom) openOverlay(sa.custom);
          else if (sa.card) runCollision(sa.card, slot.id);
        });
        btnGroup.append(sBtn);
      }

      const directLabel = slot.kind === "arc" ? "介入此事" : slot.kind === "npc" ? "拉开案台" : slot.kind === "wild" ? "寻踪驯兽" : slot.id === "qm_stele" ? "参悟祖碑" : slot.id === "qm_ruins" ? "搜检残宝" : "上前细探";
      if (slot.id !== "qm_pool" && slot.id !== "qm_boss") {
        const directBtn = el("button", directLabel, (slot.kind === "arc" || (!smartActs.some((x) => x.primary) && slot.kind === "npc") ? "btn-primary" : "btn-secondary") + " inline-action");
        directBtn.type = "button";
        directBtn.addEventListener("click", () => handlePlainSlotClick(slot));
        btnGroup.append(directBtn);
      }
      foot.append(btnGroup);

      card.append(top, desc, foot);
      wireDropTarget(card, slot.id, () => handlePlainSlotClick(slot));
      grid.append(card);
    }
    updateSlotPreviews();
  }

  function handlePlainSlotClick(slot) {
    const reg = Data.REGIONS[state.regionId];
    if (slot.kind === "arc" && Events) {
      const res = Events.resolveArcSlot(state, Engine, slot.id, null);
      if (res) {
        showBanner(res.title, res.text, res.audio);
        Engine.save(state);
        renderAll();
        if (res.openEvent) openOverlay({ type: "event", event: res.openEvent });
      }
      return;
    }
    if (slot.kind === "npc") {
      openOverlay({ type: "negotiate", npcId: slot.npcId });
      return;
    }
    if (slot.kind === "wild") {
      openOverlay({ type: "taming", speciesId: reg.wildBeast });
      return;
    }
    if (["qilei_camp", "xiyan_post", "beize_wharf"].includes(slot.id)) {
      openOverlay({ type: "market" });
      return;
    }
    if (slot.id === "baiyu_river") {
      const before = FX.captureSnapshot(state);
      Engine.addItem(state, "dry_grass", 1);
      showBanner("拾得一束干蒲草", "你在白榆渡湿石阶边割了一束「干蒲草」。点卡片上的【浸干草探底流】或直接拖上来试水！", "card");
      FX.emitDiff(before, state, { ok: true });
      Engine.save(state);
      renderAll();
      return;
    }
    if (slot.id === "qilei_ridge") {
      if (state.stamina <= 0) {
        FX.shakeEl(null, "体力不足 · 点右上「歇息半日」");
        return showBanner("气力已尽", "先点顶部「歇息半日」恢复体力吧。", "alert");
      }
      const before = FX.captureSnapshot(state);
      state.stamina -= 1;
      Engine.addItem(state, "thunder_sand", 1);
      showBanner("石脊拾得雷砂", "你趁雷云间隙在碎石壳间拾得一份「雷砂」！可喂兽、炼引雷符、改空间地脉或上案台交易。", "spark");
      FX.emitDiff(before, state, { ok: true });
      Engine.save(state);
      renderAll();
      return;
    }
    if (slot.id === "xiyan_well") {
      FX.spawnRipple(window.innerWidth * 0.5, window.innerHeight * 0.45, "normal");
      FX.spawnFloat("需湿蒲草或灵兽探井", { tone: "spirit" });
      showBanner("干涸废井", "井壁深处透出一丝极淡的湿气。试试点卡片上的【用湿草凿甜水脉】或派灵兽探井！", "water");
      return;
    }
    if (slot.id === "beize_shoal") {
      if (state.stamina <= 0) {
        FX.shakeEl(null, "体力不足 · 点右上「歇息半日」");
        return showBanner("气力已尽", "先歇息恢复气力吧。", "alert");
      }
      const before = FX.captureSnapshot(state);
      state.stamina -= 1;
      Engine.addItem(state, "cold_algae", 1);
      showBanner("浅滩采得寒玉藻", "寒水刺骨，你勉强捞起一株「寒玉藻」（派水属灵兽潜采收益更大）。", "water");
      FX.emitDiff(before, state, { ok: true });
      Engine.save(state);
      renderAll();
      return;
    }
    if (slot.id === "beize_pine") {
      FX.spawnFloat("派灵兽拜师古松！", { tone: "spirit" });
      showBanner("崖顶千年古松", "松枝古意森然，凡人难承其意。点卡片上「带灵兽拜师古松」或把底部【灵兽牌】拖上古松！", "breath");
      return;
    }
    if (slot.id.startsWith("qm_")) {
      const before = FX.captureSnapshot(state);
      const r = Engine.handleSecretRegionSlot(state, slot.id);
      if (r) {
        showBanner(r.title, r.text, r.audio);
        FX.emitDiff(before, state, { ok: r.ok, fallbackLabel: r.title });
        Engine.save(state);
        renderAll();
        if (r.openOverlay) openOverlay(r.openOverlay);
      }
    }
  }

  // ==================== TAB 2: 山河活卷 ====================
  function renderMapInspector(regId) {
    selectedMapRegion = regId || state.regionId;
    const reg = Data.REGIONS[selectedMapRegion];
    const unlocked = Engine.isRegionUnlocked(state, reg.id);
    const box = $("map-inspector");
    box.replaceChildren();

    box.append(
      el("p", Engine.getSeason(state).name + " · 地域情报", "eyebrow"),
      el("h3", reg.name + (!unlocked ? "（尚未开启）" : "")),
      el("p", unlocked ? reg.desc : "隐于四地水脉深处的上古御兽祖地。第 9 日自然现世、修至炼气三层、或去北泽找墨婆婆换取【青冥秘境残图】即可进入！", "muted-line")
    );

    const priceTitle = el("h4", "本地时价参考（低买高卖）", "subhead");
    priceTitle.style.marginTop = "6px";
    const pGrid = el("div", undefined, "price-list");
    const sampleIds = ["water_skin", "fish", "thunder_sand", "salt_brick", "cold_algae", "herb_dew"];
    for (const id of sampleIds) {
      const buy = Engine.getItemPrice(state, id, reg.id, "buy");
      const sell = Engine.getItemPrice(state, id, reg.id, "sell");
      const hot = reg.highDemand.includes(id);
      const low = reg.specialties.includes(id);
      const row = el("div", Data.ITEMS[id].name + "：买" + buy + " / 卖" + sell + (hot ? " ↑紧俏" : low ? " ↓便宜" : ""), hot ? "price-hot" : "");
      pGrid.append(row);
    }
    box.append(priceTitle, pGrid);

    const wildLine = el("p", "当地野踪灵兽：" + Data.BEAST_SPECIES[reg.wildBeast].name + "（" + Data.BEAST_SPECIES[reg.wildBeast].defaultMark + "）", "muted-line");
    box.append(wildLine);

    const btnRow = el("div", undefined, "btn-row");
    if (reg.id === state.regionId) {
      const stay = el("button", "回到眼前桌面", "btn-primary");
      stay.type = "button";
      stay.addEventListener("click", () => switchTab("desk"));
      btnRow.append(stay);
    } else if (unlocked) {
      const fast = el("button", "直抵" + reg.name + "（耗半日）", "btn-primary");
      fast.type = "button";
      fast.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const res = Engine.travelTo(state, reg.id, false);
        showBanner(res.title, res.text, res.audio);
        FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
        Engine.save(state);
        switchTab("desk");
        flushPendingEvent();
      });
      const slow = el("button", "沿途慢行探野（可能捡漏 / 遇野兽 / 撞敌）", "btn-secondary");
      slow.type = "button";
      slow.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const res = Engine.travelTo(state, reg.id, true);
        showBanner(res.title, res.text, res.audio);
        FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
        Engine.save(state);
        switchTab("desk");
        if (res.openOverlay) openOverlay(res.openOverlay);
        else flushPendingEvent();
      });
      btnRow.append(fast, slow);
    }
    box.append(btnRow);
  }

  // ==================== TAB 3: 灵兽与御兽空间 ====================
  function renderSanctuary() {
    const realm = Engine.getRealm(state);
    const rCard = $("realm-card");
    rCard.replaceChildren();
    rCard.append(
      el("p", "修士本命修为", "eyebrow"),
      el("h3", realm.name + " · 契约位 " + state.beasts.length + "/" + realm.slots),
      el("p", "当前真元：" + state.qi + " / " + realm.qiReq + "　｜　辨材造诣：" + state.appraise, "muted-line"),
      el("p", realm.perk, "muted-line")
    );
    const meter = el("div", undefined, "meter-bar");
    const fill = el("div", undefined, "meter-fill");
    fill.style.width = Math.min(100, Math.round((state.qi / realm.qiReq) * 100)) + "%";
    meter.append(fill);
    rCard.append(meter);

    const rBtns = el("div", undefined, "btn-row");
    const breakBtn = el("button", state.qi >= realm.qiReq ? "✦ 冲击破境！" : "积累真元以破境", state.qi >= realm.qiReq ? "btn-primary" : "btn-secondary");
    breakBtn.type = "button";
    breakBtn.disabled = state.qi < realm.qiReq;
    breakBtn.addEventListener("click", () => {
      const before = FX.captureSnapshot(state);
      const res = Engine.attemptBreakthrough(state);
      showBanner(res.title, res.text, res.audio);
      FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
      Engine.save(state);
      renderAll();
    });
    const breathBtn = el("button", "开始实时节律共息", "btn-secondary");
    breathBtn.type = "button";
    breathBtn.addEventListener("click", () => openOverlay({ type: "breath", beastUid: state.activeBeastUid }));
    rBtns.append(breakBtn, breathBtn);
    rCard.append(rBtns);

    // Sanctuary Soil Drop Target
    const soil = $("sanctuary-soil");
    soil.replaceChildren();
    soil.append(
      el("p", "御兽空间 · 拖灵材改地脉 / 拖兽卵孵化", "eyebrow"),
      el("h3", "当前水土：" + state.sanctuary.soilName),
      el("p", state.sanctuary.egg
        ? "温养中的裂纹兽卵孵化进度：" + state.sanctuary.egg.progress + "%（进行一次节律共息即可加速破壳！）"
        : "把底部的【雷砂】【寒玉藻】【岩心石】【百草灵露】或【裂纹兽卵】直接拖到这里！", "muted-line"),
      el("span", "", "slot-preview")
    );
    if (state.sanctuary.egg) {
      const eBar = el("div", undefined, "meter-bar");
      const eFill = el("div", undefined, "meter-fill");
      eFill.style.width = Math.min(100, state.sanctuary.egg.progress) + "%";
      eBar.append(eFill);
      soil.append(eBar);
    }
    const soilQuick = el("div", undefined, "btn-row");
    soilQuick.style.marginTop = "8px";
    if (!state.sanctuary.egg && Engine.hasItem(state, "mystery_egg")) {
      const eggBtn = el("button", "🥚 一键放裂纹兽卵入空间孵化", "btn-primary inline-action");
      eggBtn.type = "button";
      eggBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: "mystery_egg" }, "sanctuary_soil"));
      soilQuick.append(eggBtn);
    }
    if (Engine.hasItem(state, "heaven_pill")) {
      const hpBtn = el("button", "✦ 吞服【天品洗髓丹】", "btn-primary inline-action");
      hpBtn.type = "button";
      hpBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: "heaven_pill" }, "sanctuary_soil"));
      soilQuick.append(hpBtn);
    }
    if (Engine.hasItem(state, "break_elixir")) {
      const beBtn = el("button", "✦ 服下【破境固元丹】", "btn-primary inline-action");
      beBtn.type = "button";
      beBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: "break_elixir" }, "sanctuary_soil"));
      soilQuick.append(beBtn);
    }
    if (Engine.hasItem(state, "breath_manual")) {
      const bmBtn = el("button", "📖 研读《水兽调息录》", "btn-primary inline-action");
      bmBtn.type = "button";
      bmBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: "breath_manual" }, "sanctuary_soil"));
      soilQuick.append(bmBtn);
    }
    if (soilQuick.childNodes.length) soil.append(soilQuick);
    wireDropTarget(soil, "sanctuary_soil", () => openOverlay({ type: "breath", beastUid: state.activeBeastUid }));

    // Alchemy & Talisman Cauldron Drop Target + One-Click Recipe Bar!
    const cauldron = $("sanctuary-cauldron");
    cauldron.replaceChildren();
    const cItem = state.sanctuary.cauldron ? Data.ITEMS[state.sanctuary.cauldron] : null;
    cauldron.append(
      el("p", "两材相合 · 炼丹制符炉（可一键合炉，也可拖拽自由试材）", "eyebrow"),
      el("h3", cItem ? "炉中主材：" + cItem.name : "一键丹方 · 点亮即可直接合成"),
      el("span", "", "slot-preview")
    );
    const rBar = el("div", undefined, "recipe-bar");
    (Data.ALCHEMY_RECIPES || []).forEach((rec, idx) => {
      const [a, b] = rec.inputs;
      const can = Engine.hasItem(state, a) && Engine.hasItem(state, b);
      const chip = el(
        "button",
        (can ? "✦ " : "") + Data.ITEMS[rec.output].name + "（" + Data.ITEMS[a].name + "+" + Data.ITEMS[b].name + "）",
        "recipe-chip inline-action" + (can ? " ready" : "")
      );
      chip.type = "button";
      chip.disabled = !can;
      chip.title = rec.desc;
      chip.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const res = Engine.quickCraftRecipe(state, idx);
        showBanner(res.title, res.text, res.audio);
        FX.emitDiff(before, state, { ok: res.ok, fallbackLabel: res.title });
        Engine.save(state);
        renderAll();
      });
      rBar.append(chip);
    });
    cauldron.append(rBar);
    if (cItem) {
      const popBtn = el("button", "取出炉中「" + cItem.name + "」", "btn-secondary inline-action");
      popBtn.type = "button";
      popBtn.style.marginTop = "6px";
      popBtn.addEventListener("click", () => {
        Engine.clearCauldron(state);
        Audio.play("card");
        Engine.save(state);
        renderAll();
      });
      cauldron.append(popBtn);
    }
    wireDropTarget(cauldron, "sanctuary_cauldron", null);

    // Sanctuary Spirit Farm Drop Target
    const farm = $("sanctuary-farm");
    farm.replaceChildren();
    const fp = state.sanctuary.farm;
    const fSeed = fp ? Data.ITEMS[fp.seedId] : null;
    farm.append(
      el("p", "御兽空间 · 灵草小圃", "eyebrow"),
      el("h3", fp ? (fp.daysLeft <= 0 ? "✦ 成熟可采：" + fSeed.name : "培育中：" + fSeed.name + "（余 " + fp.daysLeft + " 日）") : "灵田空置 · 拖灵材入土种养"),
      el("p", fp
        ? (fp.daysLeft <= 0 ? "灵气盈满！点击下方采收 2~3 份高品质灵材！" : "与空间水土【" + state.sanctuary.soilName + "】同属可提速生长。")
        : "拖入【干蒲草】【寒玉藻】【雷砂】【岩心石】或【百草灵露】种下，2~3日收获翻倍！", "muted-line"),
      el("span", "", "slot-preview")
    );
    if (fp && fp.daysLeft <= 0) {
      const hBtn = el("button", "✦ 一键采收成熟灵材", "btn-primary inline-action");
      hBtn.type = "button";
      hBtn.style.marginTop = "6px";
      hBtn.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const r = Engine.harvestFarm(state);
        showBanner(r.title, r.text, r.audio);
        FX.emitDiff(before, state, { ok: r.ok, fallbackLabel: r.title });
        Engine.save(state);
        renderAll();
      });
      farm.append(hBtn);
    } else if (!fp) {
      const seeds = ["cold_algae", "thunder_sand", "herb_dew", "rock_core", "dry_grass"].filter((id) => Engine.hasItem(state, id));
      if (seeds.length) {
        const sBar = el("div", undefined, "recipe-bar");
        for (const sid of seeds.slice(0, 4)) {
          const sb = el("button", "🌱 种「" + Data.ITEMS[sid].name + "」", "recipe-chip ready inline-action");
          sb.type = "button";
          sb.addEventListener("click", () => runCollision({ kind: "item", itemId: sid }, "sanctuary_farm"));
          sBar.append(sb);
        }
        farm.append(sBar);
      }
    }
    wireDropTarget(farm, "sanctuary_farm", () => {
      if (state.sanctuary.farm && state.sanctuary.farm.daysLeft <= 0) {
        const r = Engine.harvestFarm(state);
        showBanner(r.title, r.text, r.audio);
        Engine.save(state);
        renderAll();
      }
    });

    // Beast Roster
    const roster = $("beast-roster");
    roster.replaceChildren();
    if (!state.beasts.length) {
      roster.append(el("p", "尚未拥有随行灵兽。把【裂纹兽卵】拖进上方御兽空间共息孵化，或去各地野踪驯服你的第一只伙伴！", "muted-line"));
      return;
    }

    for (const b of state.beasts) {
      const card = el("div", undefined, "beast-card" + (b.uid === state.activeBeastUid ? " active-beast" : ""));
      const head = el("div", undefined, "beast-head");
      head.append(
        el("h4", b.name + (b.evolvedId ? " ✦已进化" : "")),
        el("span", "印记：" + b.mark, "beast-mark")
      );
      const stats = el("div", undefined, "stat-row");
      stats.append(
        el("span", "气血 " + b.hp + "/" + b.maxHp),
        el("span", "攻 " + b.atk),
        el("span", "亲密 " + b.bond + (b.forced ? "（强契易抗命）" : "")),
        el("span", "熟练 " + b.mastery),
        el("span", "属 " + Engine.elemName(b.elem))
      );
      Engine.syncBeastSkills(b);
      const skillRow = el("div", undefined, "skill-pills");
      b.skills.forEach((sk, idx) => {
        const pill = el("button", (idx === b.activeSkillIdx ? "✦ " : "") + sk.name + "（" + sk.power + "）", "skill-pill inline-action" + (idx === b.activeSkillIdx ? " active" : ""));
        pill.type = "button";
        pill.title = sk.desc;
        pill.addEventListener("click", () => {
          Engine.switchBeastSkill(state, b.uid, idx);
          Audio.play("card");
          FX.spawnFloat("装配「" + sk.name + "」", { anchor: pill, tone: "spirit" });
          Engine.save(state);
          renderAll();
        });
        skillRow.append(pill);
      });
      const skillP = el("p", "当前装配「" + b.skill.name + "」：" + b.skill.desc, "muted-line");
      const reactP = el("p", "近况：" + b.lastReaction + (b.mentor ? " ｜ 师承：" + b.mentor : ""), "muted-line");

      const evoThumb = (b.artKey === "evo_xi" || b.artKey === "thunder_deer")
        ? (() => {
            const img = el("img", undefined, "evo-banner-img");
            img.src = PLATES[b.artKey];
            img.alt = b.name + "（" + b.mark + "）";
            return img;
          })()
        : null;

      const evoReady = Engine.readyEvolution(b);
      const sp = Data.BEAST_SPECIES[b.speciesId];
      const evoBox = el("div", undefined, "evo-box" + (evoReady ? " evo-ready" : ""));
      if (b.evolvedId) {
        evoBox.textContent = "已完成高阶蜕变（" + b.name + "），进化后仍清晰保留「" + b.mark + "」。";
      } else if (evoReady) {
        evoBox.textContent = "✦ 破茧征兆已满（指向「" + evoReady.name + "」）！立刻与它节律共息即可当场蜕变！";
      } else if (b.revealedEvos) {
        evoBox.textContent = "玉简脉络：" + sp.evos.map((e) =>
          e.name + "（" + Engine.elemName(e.reqElem) + " " + (b.tendencies[e.reqElem] || 0) + "/" + e.reqTendency + " · 熟练 " + b.mastery + "/" + e.reqMastery + "）"
        ).join(" ／ ");
      } else {
        const topElem = Object.entries(b.tendencies).sort((a, c) => c[1] - a[1])[0];
        evoBox.textContent = "隐约演化征兆：体内「" + Engine.elemName(topElem[0]) + "」灵机最浓（拖灵材喂养可改变方向，拖【演化玉简】可看全路）。";
      }

      const preview = el("span", "", "slot-preview");
      const acts = el("div", undefined, "btn-row");
      const btnCo = el("button", evoReady ? "✦ 共息破茧进化！" : "节律共息", evoReady ? "btn-primary inline-action" : "btn-secondary inline-action");
      btnCo.type = "button";
      btnCo.addEventListener("click", () => openOverlay({ type: "breath", beastUid: b.uid }));
      acts.append(btnCo);

      // One-click smart feed button!
      const feedCandidates = ["spirit_pill", "dual_dew", ...sp.favFood, "herb_dew", "fish", "thunder_sand", "cold_algae", "rock_core"];
      const bestFeed = feedCandidates.find((id) => Engine.hasItem(state, id));
      if (bestFeed) {
        const fBtn = el("button", "🍖 喂「" + Data.ITEMS[bestFeed].name + "」", "btn-secondary inline-action");
        fBtn.type = "button";
        fBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: bestFeed }, "beast:" + b.uid));
        acts.append(fBtn);
      }

      if (!b.revealedEvos && Engine.hasItem(state, "evo_scroll")) {
        const scBtn = el("button", "📜 玉简窥脉", "btn-secondary inline-action");
        scBtn.type = "button";
        scBtn.addEventListener("click", () => runCollision({ kind: "item", itemId: "evo_scroll" }, "beast:" + b.uid));
        acts.append(scBtn);
      }

      const sparPartner = state.beasts.find((o) => o.uid !== b.uid);
      if (sparPartner) {
        const spBtn = el("button", "⚔ 与" + sparPartner.name + "切磋", "btn-secondary inline-action");
        spBtn.type = "button";
        spBtn.addEventListener("click", () => runCollision({ kind: "beast", beastUid: sparPartner.uid }, "beast:" + b.uid));
        acts.append(spBtn);
      }

      if (b.uid !== state.activeBeastUid) {
        const btnMain = el("button", "设为主出战兽", "btn-secondary inline-action");
        btnMain.type = "button";
        btnMain.addEventListener("click", () => {
          state.activeBeastUid = b.uid;
          Engine.save(state);
          renderAll();
        });
        acts.append(btnMain);
      }

      card.append(head, ...(evoThumb ? [evoThumb] : []), stats, skillRow, skillP, reactP, evoBox, preview, acts);
      wireDropTarget(card, "beast:" + b.uid, null);
      roster.append(card);
    }
    updateSlotPreviews();
  }

  // ==================== TAB 4: 江湖世事、恩怨与平生本纪 ====================
  function renderChronicle() {
    const aGrid = $("arcs-grid");
    if (aGrid && Events) {
      aGrid.replaceChildren(
        ...Events.getArcSummaries(state).map((a) => {
          const hot = a.status.startsWith("⚡");
          const card = el("div", undefined, "arc-card" + (hot ? " arc-hot" : ""));
          card.append(el("h4", a.title), el("p", a.status));
          return card;
        })
      );
    }

    const rBox = $("relations-box");
    if (rBox && state.relations) {
      rBox.replaceChildren();
      const pills = el("div", undefined, "rel-pill-row");
      for (const ally of state.relations.allies) {
        const p = el("span", "✦ 恩义：" + ally.name, "rel-pill");
        p.title = ally.note;
        pills.append(p);
      }
      for (const g of state.relations.grudges) {
        const p = el("span", (g.resolved ? "✓ 已了：" : "⚔ 仇家：") + g.name, "rel-pill grudge" + (g.resolved ? " resolved" : ""));
        p.title = g.reason;
        pills.append(p);
      }
      if (pills.childNodes.length) rBox.append(pills);

      if (state.relations.letters.length) {
        for (const lt of state.relations.letters.slice(0, 5)) {
          const item = el("div", undefined, "log-item");
          item.append(el("small", "第 " + lt.day + " 日 · 来信：" + lt.from), el("h4", lt.title), el("p", lt.text));
          rBox.append(item);
        }
      } else if (!pills.childNodes.length) {
        const empty = el("div", undefined, "log-item");
        empty.append(el("p", "初入江湖，尚无飞鸽传书与结仇之人。去白榆渡、西盐道或栖雷岭介入大事，恩怨自会找上门来。"));
        rBox.append(empty);
      }
    }

    const cList = $("chronicle-list");
    cList.replaceChildren(
      ...state.chronicle.map((c) => {
        const box = el("div", undefined, "log-item");
        box.append(el("small", "第 " + c.day + " 日"), el("h4", c.title), el("p", c.text));
        return box;
      })
    );
    const nList = $("news-list");
    nList.replaceChildren(
      ...state.news.map((line) => {
        const box = el("div", undefined, "log-item");
        box.append(el("p", line));
        return box;
      })
    );
  }

  // ==================== Bottom Persistent Card Tray ====================
  function renderTray() {
    const tray = $("card-tray");
    tray.replaceChildren();

    const active = getActiveCard();
    $("btn-clear-pick").hidden = !pickedCard;
    if (active) {
      const name = active.kind === "beast"
        ? (Engine.getBeast(state, active.beastUid)?.name || "灵兽")
        : (Data.ITEMS[active.itemId]?.name || "物件");
      $("tray-hint").textContent = "已拿起「" + name + "」——直接点或拖到上方任意场景槽、人物、灵兽或御兽空间！";
    } else {
      $("tray-hint").textContent = "拖起下方任意灵牌碰触上方人物、灵兽、环境或空间槽（也可单击选中再点目标槽）";
    }

    // 1. Beast cards
    for (const b of state.beasts) {
      const gained = FX.isRecentlyGainedBeast(b.uid);
      const card = el("div", undefined, "hand-card beast-token" + (pickedCard?.kind === "beast" && pickedCard.beastUid === b.uid ? " picked" : "") + (gained ? " just-gained" : ""));
      card.draggable = true;
      card.dataset.cardKind = "beast";
      card.dataset.beastUid = b.uid;
      const top = el("div", undefined, "hand-card-top");
      top.append(el("strong", b.name), el("span", gained ? "✦进" : "兽", "count-pill"));
      card.append(top, el("small", "血" + b.hp + " · 亲" + b.bond + " · " + b.mark));

      const ref = { kind: "beast", beastUid: b.uid };
      bindHandCard(card, ref);
      tray.append(card);
    }

    // 2. Item cards
    for (const [itemId, count] of Object.entries(state.items)) {
      if (count <= 0 || !Data.ITEMS[itemId]) continue;
      const item = Data.ITEMS[itemId];
      const gained = FX.isRecentlyGainedItem(itemId);
      const card = el("div", undefined, "hand-card" + (pickedCard?.kind === "item" && pickedCard.itemId === itemId ? " picked" : "") + (gained ? " just-gained" : ""));
      card.draggable = true;
      card.dataset.cardKind = "item";
      card.dataset.itemId = itemId;
      const top = el("div", undefined, "hand-card-top");
      top.append(el("strong", item.name), el("span", (gained ? "✦" : "×") + count, "count-pill"));
      card.append(top, el("small", item.desc));

      const ref = { kind: "item", itemId };
      bindHandCard(card, ref);
      tray.append(card);
    }
  }

  function bindHandCard(card, ref) {
    card.addEventListener("dragstart", (ev) => {
      draggingCard = ref;
      pickedCard = null;
      ev.dataTransfer.setData("text/plain", JSON.stringify(ref));
      ev.dataTransfer.effectAllowed = "move";
      document.body.classList.add("card-armed");
      Audio.play("card");
      updateSlotPreviews();
    });
    card.addEventListener("dragend", () => {
      draggingCard = null;
      document.body.classList.toggle("card-armed", Boolean(pickedCard));
      for (const n of document.querySelectorAll(".drag-over")) n.classList.remove("drag-over");
      updateSlotPreviews();
    });
    card.addEventListener("click", () => {
      const same = pickedCard && pickedCard.kind === ref.kind &&
        (ref.kind === "item" ? pickedCard.itemId === ref.itemId : pickedCard.beastUid === ref.beastUid);
      Audio.play("card");
      setPicked(same ? null : ref);
    });
  }

  // ==================== Overlays: Breath / Taming / Combat / Negotiate / Market ====================
  function closeOverlay() {
    if (activeBreath) { activeBreath.destroy(); activeBreath = null; }
    if (activeTaming) { activeTaming.stop(); activeTaming = null; }
    activeCombat = null;
    negState = null;
    $("overlay-modal").hidden = true;
    renderAll();
  }

  function openOverlay(spec) {
    closeOverlay();
    const modal = $("overlay-modal");
    const box = $("overlay-content");
    box.replaceChildren();
    modal.hidden = false;

    if (spec.type === "breath") renderBreathOverlay(box, spec.beastUid);
    else if (spec.type === "taming") renderTamingOverlay(box, spec.speciesId, spec.baitItemId);
    else if (spec.type === "combat") renderCombatOverlay(box, spec.enemy, spec.wildSpeciesId || null);
    else if (spec.type === "negotiate") renderNegotiateOverlay(box, spec.npcId, spec.preloadCard || null);
    else if (spec.type === "market") renderMarketOverlay(box);
    else if (spec.type === "bounties") renderBountiesOverlay(box);
    else if (spec.type === "biography") renderBiographyOverlay(box);
    else if (spec.type === "event") renderEventOverlay(box, spec.event);
  }

  // --- Overlay 6: 江湖来客 / 大事件 / 随机小说奇遇 ---
  function renderEventOverlay(box, ev) {
    const head = el("div", undefined, "overlay-head");
    head.append(el("p", ev.eyebrow || "江湖世事", "eyebrow"));
    box.append(
      head,
      el("h2", ev.title, "overlay-title")
    );
    for (const para of ev.body) {
      const p = el("p", para, "overlay-sub");
      p.style.margin = "8px 0";
      p.style.color = "var(--text)";
      box.append(p);
    }

    const list = el("div", undefined, "event-choice-list");
    for (const ch of ev.choices) {
      const btn = el("button", undefined, "event-choice-btn");
      btn.type = "button";
      btn.disabled = Boolean(ch.disabled);
      btn.dataset.choiceId = ch.id;
      btn.append(el("strong", ch.label));
      if (ch.note) btn.append(el("small", ch.note));
      btn.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const out = ch.run(state, Engine) || {};
        if (out.bonusItem) Engine.addItem(state, out.bonusItem, 1);
        if (out.title) showBanner(out.title, out.text || "", out.audio || "bell");
        FX.emitDiff(before, state, { ok: true, fallbackLabel: out.title });
        Engine.save(state);
        if (out.openCombat) {
          openOverlay({ type: "combat", enemy: out.openCombat.enemy });
        } else if (out.openOverlay) {
          openOverlay(out.openOverlay);
        } else {
          closeOverlay();
        }
      });
      list.append(btn);
    }
    box.append(list);
  }

  // --- Overlay 1: 实时节律共息 ---
  function renderBreathOverlay(box, beastUid) {
    const beast = Engine.getBeast(state, beastUid);
    const head = el("div", undefined, "overlay-head");
    head.append(
      el("h2", "实时节律共息" + (beast ? " · " + beast.name : " · 温养御兽空间"), "overlay-title"),
      (() => {
        const c = el("button", "暂离", "hud-btn");
        c.type = "button";
        c.addEventListener("click", closeOverlay);
        return c;
      })()
    );

    const hud = el("p", "按住下方按钮（或空格键）吸气升环，松开呼气落环，贴合灵兽的气机波纹！", "overlay-sub");
    const canvas = el("canvas", undefined, "breath-canvas");
    const pad = el("button", "按住吸气 · 松开呼气（支持空格键）", "breath-pad");
    pad.type = "button";
    const resultBox = el("div", undefined, "log-item");
    resultBox.hidden = true;

    const foot = el("div", undefined, "btn-row");
    foot.style.marginTop = "12px";
    const earlyBtn = el("button", "立即收息结功", "btn-secondary");
    earlyBtn.type = "button";
    foot.append(earlyBtn);

    box.append(head, hud, canvas, pad, resultBox, foot);

    activeBreath = CanvasViews.createBreathGame(
      canvas,
      beast,
      state.hasBreathManual,
      (info) => {
        hud.textContent = "节律「" + info.rhythmLabel + "」｜ 同步度 " + info.syncPct + "% ｜ 进度 " + info.progressPct + "%" + (info.inSync ? " ✦ 银纹共振中！" : "");
        pad.classList.toggle("holding", info.holding);
      },
      (ratio) => {
        pad.disabled = true;
        earlyBtn.hidden = true;
        const before = FX.captureSnapshot(state);
        const res = Engine.completeBreathSession(state, beast?.uid, ratio);
        FX.emitDiff(before, state, { ok: true, fallbackLabel: "共息同步 " + Math.round(ratio * 100) + "%" });
        Engine.save(state);
        Audio.play("bell");
        resultBox.hidden = false;
        resultBox.replaceChildren(
          el("h4", "共息收功 · 同步率 " + Math.round(ratio * 100) + "%"),
          el("p", "真元 +" + res.qiGain + (beast ? " ｜ " + beast.name + " 熟练 +" + res.masteryGain + "、亲密 +" + res.bondGain : "")),
          ...(res.sonarMsg ? [el("p", "✦ " + res.sonarMsg)] : []),
          ...(res.eggMsg ? [el("p", res.eggMsg)] : []),
          ...(res.evoMsg ? [el("p", res.evoMsg)] : [])
        );
        const doneBtn = el("button", "收功归位", "btn-primary");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", closeOverlay);
        foot.replaceChildren(doneBtn);
      }
    );

    pad.addEventListener("pointerdown", () => activeBreath?.setHolding(true));
    pad.addEventListener("pointerup", () => activeBreath?.setHolding(false));
    pad.addEventListener("pointerleave", () => activeBreath?.setHolding(false));
    earlyBtn.addEventListener("click", () => activeBreath?.finishEarly());
    requestAnimationFrame(() => activeBreath?.start());
  }

  // --- Overlay 2: 野外驯兽拉锯战 ---
  function renderTamingOverlay(box, speciesId, baitItemId) {
    const sp = Data.BEAST_SPECIES[speciesId];
    const head = el("div", undefined, "overlay-head");
    head.append(
      el("h2", "野外驯兽 · " + sp.name + "（" + sp.defaultMark + "）", "overlay-title"),
      (() => {
        const c = el("button", "退离草丛", "hud-btn");
        c.type = "button";
        c.addEventListener("click", closeOverlay);
        return c;
      })()
    );

    const statusRow = el("div", undefined, "btn-row");
    const phasePill = el("span", "", "phase-pill");
    const suspText = el("span", "", "muted-line");
    statusRow.append(phasePill, suspText);

    const suspBar = el("div", undefined, "meter-bar");
    suspBar.style.margin = "8px 0";
    const suspFill = el("div", undefined, "meter-fill");
    suspBar.append(suspFill);

    const track = el("div", undefined, "taming-track");
    const logBox = el("div", undefined, "log-stack");
    const controls = el("div", undefined, "btn-row");
    controls.style.marginTop = "12px";
    const tossWrap = el("div", undefined, "chip-list");
    tossWrap.style.marginTop = "10px";

    box.append(head, statusRow, suspBar, track, controls, tossWrap, logBox);

    const drawTaming = (snap) => {
      phasePill.className = "phase-pill " + snap.phase;
      phasePill.textContent = snap.phase === "calm" ? "● 低头嗅探（安全窗：可轻步靠近或抛食）" : "▲ 竖耳警觉（危险窗：请屏息不动！）";
      suspText.textContent = "戒心 " + snap.suspicion + "% ｜ 距离 " + snap.distance + " 步";
      suspFill.style.width = snap.suspicion + "%";

      track.replaceChildren();
      for (let i = 0; i < 5; i++) {
        const isWild = i === 0;
        const isPlayer = i === snap.distance;
        const cell = el("div", isWild && isPlayer ? "触手可及！" : isWild ? sp.name : isPlayer ? "你" : i + "步",
          "track-step" + (isWild ? " has-wild" : "") + (isPlayer ? " has-player" : ""));
        track.append(cell);
      }

      logBox.replaceChildren(...snap.log.map((l) => {
        const d = el("div", undefined, "log-item");
        d.append(el("p", l));
        return d;
      }));

      controls.replaceChildren();
      if (snap.fled) {
        activeTaming?.stop();
        const leave = el("button", "它受惊窜入密林，收手离去", "btn-primary");
        leave.type = "button";
        leave.addEventListener("click", closeOverlay);
        controls.append(leave);
        tossWrap.replaceChildren();
        return;
      }

      const bApproach = el("button", "轻步靠近", "btn-secondary");
      bApproach.type = "button";
      bApproach.addEventListener("click", () => {
        const prevD = snap.distance;
        const prevS = snap.suspicion;
        const next = activeTaming?.approach();
        if (next) {
          if (next.distance < prevD) FX.spawnFloat("✓ 靠近至 " + next.distance + " 步", { anchor: bApproach, tone: "gain" });
          else FX.spawnFloat("▲ 警觉！戒心 +" + (next.suspicion - prevS) + "%", { anchor: bApproach, tone: "warn" });
        }
      });

      const bSteady = el("button", "屏息稳神", "btn-secondary");
      bSteady.type = "button";
      bSteady.addEventListener("click", () => {
        const prevS = snap.suspicion;
        const next = activeTaming?.steadyBreath(state.hasBreathManual);
        if (next) FX.spawnFloat("戒心 -" + Math.max(0, prevS - next.suspicion) + "%", { anchor: bSteady, tone: "spirit" });
      });

      const bBond = el("button", snap.canBond ? "✦ 伸手结契同行！" : "需近至1步且戒心<65%", snap.canBond ? "btn-primary" : "btn-secondary");
      bBond.type = "button";
      bBond.disabled = !snap.canBond;
      bBond.addEventListener("click", () => {
        const r = Engine.recruitBeast(state, speciesId, false);
        if (!r.ok) {
          showBanner("契约位已满", r.text, "alert");
        } else {
          showBanner("新伙伴同行 · " + r.beast.name, "野生「" + r.beast.name + "」（" + r.beast.mark + "）终于放下了戒心，随你同行！", "bell");
        }
        Engine.save(state);
        closeOverlay();
      });

      const bFight = el("button", "铺开战盘 · 打服强契", "btn-secondary");
      bFight.type = "button";
      bFight.addEventListener("click", () => {
        const wildEnemy = {
          name: "野生" + sp.name,
          elem: sp.elem,
          hp: sp.baseStats.hp,
          atk: sp.baseStats.atk + 2,
          rewardStones: 12,
          rewardItem: null,
          desc: "负隅顽抗的野生灵兽，打服可强行立契（初始带抗命隐患）。"
        };
        openOverlay({ type: "combat", enemy: wildEnemy, wildSpeciesId: speciesId });
      });

      controls.append(bApproach, bSteady, bBond, bFight);

      // Tossable items from player's pouch
      tossWrap.replaceChildren();
      const edible = Object.entries(state.items).filter(([id, c]) => c > 0 && ["fox_incense", "jerky_bait", "fish", "dry_grass", "thunder_sand", "cold_algae", "herb_dew", "water_skin", "storage_pouch", "rock_core"].includes(id));
      if (edible.length) {
        tossWrap.append(el("span", "抛物诱引：", "muted-line"));
        for (const [id, c] of edible) {
          const isSuper = id === "jerky_bait" || (id === "fox_incense" && ["mist_fox", "gold_snake"].includes(speciesId)) || sp.favFood.includes(id);
          const btn = el("button", (isSuper ? "★" : "") + "抛「" + Data.ITEMS[id].name + "」×" + c, "chip-toggle" + (isSuper ? " on" : ""));
          btn.type = "button";
          btn.addEventListener("click", () => {
            Engine.addItem(state, id, -1);
            Engine.save(state);
            activeTaming?.tossItem(id);
          });
          tossWrap.append(btn);
        }
      }
    };

    activeTaming = CanvasViews.createTamingSession(speciesId, baitItemId, drawTaming);
    activeTaming.start();
  }

  // --- Overlay 3: 5格势场人兽协同战盘 ---
  function renderCombatOverlay(box, enemyDef, wildSpeciesId) {
    activeCombat = Combat.createCombatSession(state, enemyDef, wildSpeciesId);
    combatModeOverride = false;

    const drawCombat = () => {
      const s = activeCombat;
      box.replaceChildren();

      const head = el("div", undefined, "overlay-head");
      head.append(
        el("h2", "五格势场战盘 · 第 " + s.turn + " 回合", "overlay-title"),
        (() => {
          const c = el("button", s.ended ? "收阵" : "脱身撤退", "hud-btn");
          c.type = "button";
          c.addEventListener("click", closeOverlay);
          return c;
        })()
      );

      // Combatant summary strip with smooth animated HP bars!
      const top = el("div", undefined, "combat-top");
      const makeHpBar = (cur, max, cls = "") => {
        const tr = el("div", undefined, "hp-track");
        const fl = el("div", undefined, "hp-fill " + cls);
        fl.style.width = Math.max(0, Math.min(100, Math.round((cur / Math.max(1, max)) * 100))) + "%";
        tr.append(fl);
        return tr;
      };
      const pBox = el("div", undefined, "combatant-box");
      pBox.id = "combat-player-box";
      pBox.append(
        el("strong", "修士（你）"),
        makeHpBar(s.player.hp, s.player.maxHp),
        el("p", "气血 " + s.player.hp + "/" + s.player.maxHp + " ｜ 护盾 " + s.player.shield + " ｜ 站 [" + (s.player.pos + 1) + "号]")
      );
      const bBox = el("div", undefined, "combatant-box");
      bBox.id = "combat-beast-box";
      if (s.fighters.length) {
        bBox.append(el("strong", s.fighters.length >= 2 ? "双宠协同出战" : s.fighters[0].name + "（" + s.fighters[0].mark + "）"));
        s.fighters.forEach((f, idx) => {
          bBox.append(
            makeHpBar(f.hp, f.maxHp),
            el("p", f.name + " 血" + f.hp + "/" + f.maxHp + " → [" + (f.assignedPos + 1) + "号] " + f.skill.name)
          );
          if (f.skills.length > 1 && !s.ended) {
            const pills = el("div", undefined, "skill-pills");
            f.skills.forEach((sk, sIdx) => {
              const spBtn = el("button", sk.name, "skill-pill" + (sIdx === f.activeSkillIdx ? " active" : ""));
              spBtn.type = "button";
              spBtn.addEventListener("click", () => {
                Combat.switchFighterSkill(state, s, idx, sIdx);
                Audio.play("card");
                FX.spawnFloat("切招「" + sk.name + "」", { anchor: spBtn, tone: "spirit" });
                drawCombat();
              });
              pills.append(spBtn);
            });
            bBox.append(pills);
          }
        });
      } else {
        bBox.append(el("strong", "独身应战"), el("p", "尚无随行灵兽出战"));
      }
      const eBox = el("div", undefined, "combatant-box");
      eBox.id = "combat-enemy-box";
      eBox.append(
        el("strong", s.enemy.name),
        makeHpBar(s.enemy.hp, s.enemy.maxHp, "enemy-hp"),
        el("p", "气血 " + s.enemy.hp + "/" + s.enemy.maxHp + " ｜ 意图：猛击 [" + (s.enemy.intentTile + 1) + "号] " + s.enemy.intentDmg + " 伤")
      );
      top.append(pBox, bBox, eBox);

      // 5 Terrain Tiles
      const board = el("div", undefined, "tile-board" + (s.lastPulse === "combo" ? " combat-board-combo" : s.lastPulse === "hit" ? " combat-board-pulse" : ""));
      s.lastPulse = null;
      const traitName = { wet: "湿润", thunder: "蓄雷", dry: "干草", solid: "稳固" };
      for (const tile of s.tiles) {
        const isEnemyAim = !s.ended && tile.idx === s.enemy.intentTile;
        const aimingBeasts = !s.ended ? s.fighters.filter((f) => f.hp > 0 && f.assignedPos === tile.idx) : [];
        const cell = el("div", undefined,
          "terrain-tile trait-" + tile.trait + (isEnemyAim ? " enemy-aim" : "") + (aimingBeasts.length ? " beast-aim" : ""));
        cell.append(
          el("span", (tile.idx + 1) + " · " + tile.name, "tile-title"),
          el("span", "【" + traitName[tile.trait] + "】" + tile.desc, "tile-trait")
        );
        const tokens = el("div", undefined, "tile-tokens");
        if (s.player.pos === tile.idx) tokens.append(el("span", "修士在此", "token-badge"));
        for (const f of s.fighters) {
          if (f.hp > 0 && f.pos === tile.idx) tokens.append(el("span", f.name, "token-badge"));
        }
        if (s.enemy.pos === tile.idx && s.enemy.hp > 0) tokens.append(el("span", s.enemy.name, "token-badge enemy"));
        for (const ab of aimingBeasts) {
          tokens.append(el("span", ab.overridden ? "✦" + ab.name + "改令" : "✦" + ab.name + "意图", "token-badge intent"));
        }
        if (isEnemyAim) tokens.append(el("span", "⚠敌将袭此", "token-badge enemy"));
        cell.append(tokens);

        cell.addEventListener("click", () => {
          if (s.ended) return;
          if (combatModeOverride && s.beast && s.beast.hp > 0) {
            s.beast.assignedPos = tile.idx;
            s.beast.overridden = tile.idx !== s.beast.intentPos;
            combatModeOverride = false;
            Audio.play("card");
            FX.spawnFloat("改令 → [" + (tile.idx + 1) + "号]", { anchor: cell, tone: "spirit" });
          } else {
            s.player.pos = tile.idx;
            Audio.play("card");
            FX.spawnFloat("修士走位 → [" + (tile.idx + 1) + "号]", { anchor: cell, tone: "gain" });
          }
          drawCombat();
        });
        board.append(cell);
      }

      // Live Synergy Preview
      const synBox = el("div", undefined, "synergy-box");
      const notes = Combat.getSynergyPreview(state, s);
      synBox.textContent = s.ended
        ? (s.victory ? "胜负已分！你可以收下战利品离开。" : "此战暂退，回去调养灵兽再战！")
        : (notes.length ? notes.join("　｜　") : "点击任意地形格调整修士站位；也可强令改派灵兽位置。");

      box.append(head, top, board, synBox);

      if (!s.ended) {
        const acts = Combat.getCultivatorActions(state);
        const aGrid = el("div", undefined, "action-grid");
        for (const a of acts) {
          const btn = el("button", undefined, "combat-act-btn");
          btn.type = "button";
          btn.disabled = Boolean(a.disabled);
          btn.setAttribute("aria-pressed", String(s.player.action === a.id));
          btn.append(el("strong", a.label + (a.cost ? "（耗" + Data.ITEMS[a.cost].name + "）" : "")), el("small", a.desc));
          btn.addEventListener("click", () => {
            s.player.action = a.id;
            Audio.play("card");
            drawCombat();
          });
          aGrid.append(btn);
        }

        const btnRow = el("div", undefined, "btn-row");
        const execBtn = el("button", "✦ 出招结算本回合", "btn-primary");
        execBtn.type = "button";
        execBtn.addEventListener("click", () => {
          const beforeState = FX.captureSnapshot(state);
          const eHpBefore = s.enemy.hp;
          const pHpBefore = s.player.hp;
          const pShBefore = s.player.shield;
          const prevTraits = s.tiles.map((t) => t.trait);
          Combat.resolveTurn(state, s);
          Engine.save(state);
          drawCombat();

          // Dramatic floating combat feedback right over enemy, player & changed tiles!
          const dmgDealt = eHpBefore - s.enemy.hp;
          const enemyNode = document.getElementById("combat-enemy-box");
          const playerNode = document.getElementById("combat-player-box");
          if (dmgDealt > 0 && enemyNode) {
            FX.pulseEl(enemyNode, "fx-shake");
            FX.spawnFloat((dmgDealt >= 26 ? "⚡ 暴击 -" : "💥 -") + dmgDealt + " 气血", {
              anchor: enemyNode,
              tone: dmgDealt >= 26 ? "major" : "gold"
            });
          }
          const pDmg = pHpBefore - s.player.hp;
          const shGain = s.player.shield - pShBefore;
          if (playerNode) {
            if (pDmg > 0) {
              FX.pulseEl(playerNode, "fx-shake");
              FX.spawnFloat("受创 -" + pDmg, { anchor: playerNode, tone: "warn", delay: 140 });
            } else if (shGain > 0) {
              FX.spawnFloat("护盾 +" + shGain, { anchor: playerNode, tone: "spirit", delay: 110 });
            } else if (!s.ended) {
              FX.spawnFloat("✦ 灵巧闪避！", { anchor: playerNode, tone: "gain", delay: 120 });
            }
          }
          const tileNodes = box.querySelectorAll(".terrain-tile");
          s.tiles.forEach((t, idx) => {
            if (t.trait !== prevTraits[idx] && tileNodes[idx]) {
              FX.pulseEl(tileNodes[idx], "tile-changed");
              const tLabel = t.trait === "wet" ? "💧 转为湿润" : t.trait === "thunder" ? "⚡ 转为蓄雷" : "地形变化";
              FX.spawnFloat(tLabel, { anchor: tileNodes[idx], tone: "spirit", delay: 60 });
            }
          });
          if (s.ended) {
            FX.emitDiff(beforeState, state, { ok: s.victory, fallbackLabel: s.victory ? "✦ 大获全胜！" : "暂避锋芒" });
          }
        });
        btnRow.append(execBtn);

        if (s.beast && s.beast.hp > 0) {
          const ovBtn = el("button", combatModeOverride ? "请点上方地形格给灵兽改位…" : s.beast.overridden ? "恢复顺应灵兽自主意图" : "强令改派灵兽站位", "btn-secondary");
          ovBtn.type = "button";
          ovBtn.addEventListener("click", () => {
            if (s.beast.overridden) {
              s.beast.assignedPos = s.beast.intentPos;
              s.beast.overridden = false;
              combatModeOverride = false;
            } else {
              combatModeOverride = !combatModeOverride;
            }
            drawCombat();
          });
          btnRow.append(ovBtn);
        }
        box.append(aGrid, btnRow);
      } else {
        const endBtns = el("div", undefined, "btn-row");
        if (s.victory && s.wildSpeciesId) {
          const forceBtn = el("button", "趁势强行立契收服（带抗命隐患）", "btn-primary");
          forceBtn.type = "button";
          forceBtn.addEventListener("click", () => {
            const r = Engine.recruitBeast(state, s.wildSpeciesId, true);
            showBanner(r.ok ? "强契收服 · " + r.beast.name : "无法收服", r.ok ? "你以血阵强行立契带走了它。它仍心怀桀骜，记得多投喂共息！" : r.text, r.ok ? "bell" : "alert");
            Engine.save(state);
            closeOverlay();
          });
          endBtns.append(forceBtn);
        }
        const exitBtn = el("button", "收起战盘", s.victory && s.wildSpeciesId ? "btn-secondary" : "btn-primary");
        exitBtn.type = "button";
        exitBtn.addEventListener("click", closeOverlay);
        endBtns.append(exitBtn);
        box.append(endBtns);
      }

      const logEl = el("div", undefined, "log-stack");
      logEl.style.marginTop = "12px";
      for (const line of s.log.slice(0, 4)) {
        const d = el("div", undefined, "log-item");
        d.append(el("p", line));
        logEl.append(d);
      }
      box.append(logEl);
    };

    drawCombat();
  }

  // --- Overlay 4: 世情案台（自由摆筹码谈判） ---
  function renderNegotiateOverlay(box, npcId, preloadCard) {
    const npc = Data.NPCS[npcId];
    const nState = state.npcState[npcId];
    const firstAvail = npc.offers.find((o) => (nState.stock[o.id] || 0) > 0) || npc.offers[0];

    negState = {
      npcId,
      selectedOfferId: firstAvail.id,
      offerStones: 0,
      offerItems: {},
      showcaseBeastUid: null,
      note: "【所求】" + npc.desire
    };

    if (preloadCard) {
      if (preloadCard.kind === "item" && Engine.hasItem(state, preloadCard.itemId)) {
        negState.offerItems[preloadCard.itemId] = 1;
      } else if (preloadCard.kind === "beast") {
        negState.showcaseBeastUid = preloadCard.beastUid;
      }
    }

    const drawNeg = () => {
      box.replaceChildren();
      const ev = Engine.evaluateNegotiation(
        state, npcId, negState.selectedOfferId, negState.offerStones, negState.offerItems, negState.showcaseBeastUid
      );

      const head = el("div", undefined, "overlay-head");
      head.append(
        el("h2", "世情案台 · " + npc.name + "（" + npc.title + "）", "overlay-title"),
        (() => {
          const c = el("button", "收起案台", "hud-btn");
          c.type = "button";
          c.addEventListener("click", closeOverlay);
          return c;
        })()
      );

      const noteP = el("p", negState.note, "overlay-sub");

      // Mood Scale
      const scale = el("div", undefined, "scale-bar");
      scale.append(
        el("p", "对方神色：" + ev.mood + "　（我方筹码估值 " + ev.total + " / 对方底线 " + ev.needed + (ev.beastBonus ? "，含灵兽展露 +" + ev.beastBonus : "") + "）", "muted-line")
      );
      const bar = el("div", undefined, "meter-bar");
      bar.style.marginTop = "6px";
      const fill = el("div", undefined, "meter-fill");
      fill.style.width = Math.min(100, Math.round(ev.ratio * 100)) + "%";
      bar.append(fill);
      scale.append(bar);

      const grid = el("div", undefined, "neg-grid");

      // Left Pan: Player chips
      const leftPan = el("div", undefined, "neg-pan");
      leftPan.append(el("h4", "左盘 · 摆出你的筹码（手头灵石 " + state.stones + "）"));

      const stoneBtns = el("div", undefined, "btn-row");
      for (const delta of [-10, -5, +5, +10]) {
        const b = el("button", (delta > 0 ? "+" : "") + delta + " 灵石", "chip-toggle");
        b.type = "button";
        b.addEventListener("click", () => {
          const prev = negState.offerStones;
          negState.offerStones = Math.max(0, Math.min(state.stones, negState.offerStones + delta));
          Audio.play("card");
          if (negState.offerStones !== prev) {
            FX.spawnFloat("筹码 " + (negState.offerStones > prev ? "+" : "") + (negState.offerStones - prev), { anchor: b, tone: "gold" });
          } else {
            FX.shakeEl(b, delta > 0 ? "已达手头上限" : "已归零");
          }
          drawNeg();
        });
        stoneBtns.append(b);
      }
      leftPan.append(el("p", "已摆灵石：" + negState.offerStones, "muted-line"), stoneBtns);

      // Items toggles
      const itemChips = el("div", undefined, "chip-list");
      for (const [itemId, count] of Object.entries(state.items)) {
        if (count <= 0 || ["boat_deed", "sect_pass"].includes(itemId)) continue;
        const put = negState.offerItems[itemId] || 0;
        const favMark = npc.favItems.includes(itemId) ? "★喜" : "";
        const btn = el("button", Data.ITEMS[itemId].name + favMark + " (" + put + "/" + count + ")", "chip-toggle" + (put > 0 ? " on" : ""));
        btn.type = "button";
        btn.addEventListener("click", () => {
          negState.offerItems[itemId] = (put + 1) % (count + 1);
          Audio.play("card");
          drawNeg();
        });
        itemChips.append(btn);
      }
      leftPan.append(el("p", "点击添减随身物件作筹码（★为对方心头好，估值×1.35）：", "muted-line"), itemChips);

      // Beast Showcase toggle
      if (state.beasts.length) {
        const bChips = el("div", undefined, "chip-list");
        for (const b of state.beasts) {
          const on = negState.showcaseBeastUid === b.uid;
          const btn = el("button", "拉「" + b.name + "」上案台露一手", "chip-toggle" + (on ? " on" : ""));
          btn.type = "button";
          btn.addEventListener("click", () => {
            negState.showcaseBeastUid = on ? null : b.uid;
            Audio.play("breath");
            drawNeg();
          });
          bChips.append(btn);
        }
        leftPan.append(el("p", "唤灵兽露面镇场或展露本事（不失去灵兽，白挣筹码）：", "muted-line"), bChips);
      }

      // Right Pan: NPC Offers
      const rightPan = el("div", undefined, "neg-pan");
      rightPan.append(el("h4", "右盘 · 选择你要换取之物"));
      for (const offer of npc.offers) {
        const stock = nState.stock[offer.id] || 0;
        const item = Data.ITEMS[offer.itemId];
        const row = el("button", undefined, "offer-row");
        row.type = "button";
        row.disabled = stock <= 0;
        row.setAttribute("aria-pressed", String(negState.selectedOfferId === offer.id));
        row.append(
          el("strong", item.name + (stock > 0 ? "（余 " + stock + "）" : "（已换罄）")),
          el("small", offer.note)
        );
        row.addEventListener("click", () => {
          negState.selectedOfferId = offer.id;
          Audio.play("card");
          drawNeg();
        });
        rightPan.append(row);
      }

      grid.append(leftPan, rightPan);

      const foot = el("div", undefined, "btn-row");
      const appBtn = el("button", nState.appraised ? "✓ 已戳破虚价" : "✦ 辨材 / 察言戳破虚价", "btn-secondary");
      appBtn.type = "button";
      appBtn.disabled = nState.appraised;
      appBtn.addEventListener("click", () => {
        const beforeNeed = ev.needed;
        const r = Engine.attemptAppraiseNpc(state, npcId);
        negState.note = r.text;
        Audio.play("bell");
        const afterEv = Engine.evaluateNegotiation(state, npcId, negState.selectedOfferId, negState.offerStones, negState.offerItems, negState.showcaseBeastUid);
        FX.spawnFloat("✦ 戳破虚价！底线 -" + Math.max(1, beforeNeed - afterEv.needed), { anchor: appBtn, tone: "major" });
        Engine.save(state);
        drawNeg();
      });

      const dealBtn = el("button", ev.canDeal ? "✦ 拍案成交！" : "筹码尚欠，对方未松口", ev.canDeal ? "btn-primary" : "btn-secondary");
      dealBtn.type = "button";
      dealBtn.disabled = !ev.canDeal || (nState.stock[negState.selectedOfferId] || 0) <= 0;
      dealBtn.addEventListener("click", () => {
        const before = FX.captureSnapshot(state);
        const r = Engine.commitNegotiation(
          state, npcId, negState.selectedOfferId, negState.offerStones, negState.offerItems, negState.showcaseBeastUid
        );
        if (r.ok) {
          showBanner(r.title, r.text, r.audio);
          FX.emitDiff(before, state, { ok: true, fallbackLabel: r.title });
          Engine.save(state);
          closeOverlay();
        } else {
          FX.shakeEl(dealBtn, r.text);
          negState.note = r.text;
          drawNeg();
        }
      });

      foot.append(appBtn, dealBtn);
      if (npcId === "laogui" && !state.flags.robbedLaogui) {
        const heistBtn = el("button", "☠ 暗施黑手 · 干一票黑吃黑！", "btn-danger");
        heistBtn.type = "button";
        heistBtn.addEventListener("click", () => {
          state.flags.robbedLaogui = true;
          openOverlay({
            type: "combat",
            enemy: {
              name: "老鬼黑市暗卫与毒尾蝎", elem: "earth", hp: 66, atk: 15, rewardStones: 55, rewardItem: "thunder_sand",
              isHeist: true,
              desc: "黑市老鬼重金雇来的贴身打手，打赢直接劫走稀世秘宝与巨额灵石，但会挂上黑市通缉！"
            }
          });
        });
        foot.append(heistBtn);
      }
      box.append(head, noteP, scale, grid, foot);
    };

    drawNeg();
  }

  // --- Overlay 5: 本地坊市低买高卖 ---
  function renderMarketOverlay(box) {
    const reg = Data.REGIONS[state.regionId];
    const drawMarket = () => {
      box.replaceChildren();
      const head = el("div", undefined, "overlay-head");
      head.append(
        el("h2", reg.name + "坊市 · " + Engine.getSeason(state).name + "时价（灵石 " + state.stones + "）", "overlay-title"),
        (() => {
          const c = el("button", "离开市集", "hud-btn");
          c.type = "button";
          c.addEventListener("click", closeOverlay);
          return c;
        })()
      );
      const grid = el("div", undefined, "slot-grid");
      const tradeables = ["dry_grass", "fish", "water_skin", "salt_brick", "thunder_sand", "rock_core", "cold_algae", "herb_dew", "storage_pouch"];
      for (const id of tradeables) {
        const item = Data.ITEMS[id];
        const buy = Engine.getItemPrice(state, id, reg.id, "buy");
        const sell = Engine.getItemPrice(state, id, reg.id, "sell");
        const owned = state.items[id] || 0;
        const card = el("div", undefined, "scene-slot");
        const tag = reg.specialties.includes(id) ? "本地便宜" : reg.highDemand.includes(id) ? "紧俏高价" : "平价";
        const top = el("div", undefined, "slot-top");
        top.append(el("h3", item.name + (owned ? "（持" + owned + "）" : "")), el("span", tag, "slot-tag"));
        const btns = el("div", undefined, "btn-row");
        btns.style.marginTop = "8px";
        const bBuy = el("button", "买入 " + buy + "石", "btn-secondary");
        bBuy.type = "button";
        bBuy.disabled = state.stones < buy;
        bBuy.addEventListener("click", () => {
          const before = FX.captureSnapshot(state);
          state.stones -= buy;
          Engine.addItem(state, id, 1);
          Audio.play("coin");
          FX.emitDiff(before, state, { ok: true, anchor: bBuy });
          Engine.save(state);
          drawMarket();
          renderHud();
          renderTray();
        });
        const bSell = el("button", "卖出 +" + sell + "石", "btn-secondary");
        bSell.type = "button";
        bSell.disabled = owned <= 0;
        bSell.addEventListener("click", () => {
          const before = FX.captureSnapshot(state);
          state.stones += sell;
          Engine.addItem(state, id, -1);
          Audio.play("coin");
          FX.emitDiff(before, state, { ok: true, anchor: bSell });
          Engine.save(state);
          drawMarket();
          renderHud();
          renderTray();
        });
        btns.append(bBuy, bSell);
        card.append(top, el("p", item.desc), btns);
        grid.append(card);
      }
      box.append(head, grid);
    };
    drawMarket();
  }

  // --- Overlay 7: 当地悬赏告示板 ---
  function renderBountiesOverlay(box) {
    const reg = Data.REGIONS[state.regionId];
    const drawBounties = () => {
      box.replaceChildren();
      const head = el("div", undefined, "overlay-head");
      head.append(
        el("h2", reg.name + " · 江湖悬赏告示", "overlay-title"),
        (() => {
          const c = el("button", "离开告示", "hud-btn");
          c.type = "button";
          c.addEventListener("click", closeOverlay);
          return c;
        })()
      );
      const list = Engine.getRegionBounties(state, reg.id);
      if (!list.length) {
        box.append(head, el("p", reg.name + "当前的悬赏已全部被你扫空！去山河活卷换个地域看看吧。", "overlay-sub"));
        return;
      }
      const grid = el("div", undefined, "slot-grid");
      for (const b of list) {
        const card = el("div", undefined, "scene-slot");
        const top = el("div", undefined, "slot-top");
        top.append(el("h3", b.title), el("span", "赏 " + b.rewardStones + "石" + (b.rewardItem ? "+" + Data.ITEMS[b.rewardItem].name : ""), "slot-tag"));
        const desc = el("p", b.desc);
        const btnRow = el("div", undefined, "btn-row");
        btnRow.style.marginTop = "10px";
        if (b.reqItem) {
          const have = state.items[b.reqItem] || 0;
          const btn = el("button", have >= b.reqCount ? "✦ 立即交付领赏" : "需「" + Data.ITEMS[b.reqItem].name + "」(" + have + "/" + b.reqCount + ")", have >= b.reqCount ? "btn-primary" : "btn-secondary");
          btn.type = "button";
          btn.disabled = have < b.reqCount;
          btn.addEventListener("click", () => {
            const before = FX.captureSnapshot(state);
            const r = Engine.completeBounty(state, b.id);
            showBanner(r.title, r.text, r.audio);
            FX.emitDiff(before, state, { ok: r.ok, anchor: btn });
            Engine.save(state);
            drawBounties();
            renderHud();
            renderTray();
          });
          btnRow.append(btn);
        } else if (b.reqCombat) {
          const btn = el("button", "✦ 揭榜开战盘清剿！", "btn-primary");
          btn.type = "button";
          btn.addEventListener("click", () => {
            const baseEnemy = reg.enemyPool[0];
            openOverlay({
              type: "combat",
              enemy: { ...baseEnemy, bountyId: b.id }
            });
          });
          btnRow.append(btn);
        }
        card.append(top, desc, btnRow);
        grid.append(card);
      }
      box.append(head, grid);
    };
    drawBounties();
  }

  // --- Overlay 8: 《渡春 · 个人御兽小说传记》 ---
  function renderBiographyOverlay(box) {
    const bio = Events.buildNovelBiography(state, Engine);
    const head = el("div", undefined, "overlay-head");
    head.append(
      el("h2", bio.title, "overlay-title"),
      (() => {
        const c = el("button", "合卷续游", "hud-btn");
        c.type = "button";
        c.addEventListener("click", closeOverlay);
        return c;
      })()
    );
    const meta = el("div", undefined, "log-item");
    meta.style.marginBottom = "12px";
    meta.append(
      el("p", bio.summary),
      el("p", "随行灵兽：" + bio.beastsText),
      el("p", "江湖恩义：" + bio.allies + "　｜　江湖仇怨：" + bio.grudges)
    );
    const stack = el("div", undefined, "log-stack");
    for (const ch of bio.chapters) {
      stack.append(el("div", ch, "bio-chapter"));
    }
    box.append(head, meta, stack);
  }

  // ==================== Origin Picker ====================
  function showOriginOverlay() {
    const ov = $("overlay-origin");
    const grid = $("origin-grid");
    grid.replaceChildren();
    for (const o of Data.ORIGINS) {
      const btn = el("button", undefined, "origin-card");
      btn.type = "button";
      btn.dataset.origin = o.id;
      btn.append(el("strong", o.name), el("span", o.subtitle), el("p", o.desc));
      btn.addEventListener("click", () => {
        state = Engine.createGame(o.id);
        Engine.save(state);
        ov.hidden = true;
        pickedCard = null;
        activeTab = "desk";
        Audio.play("bell");
        renderAll();
      });
      grid.append(btn);
    }
    ov.hidden = false;
  }

  function switchTab(tabId) {
    activeTab = tabId;
    renderHud();
    if (tabId === "desk") renderDesk();
    else if (tabId === "map") {
      renderMapInspector(selectedMapRegion || state.regionId);
      requestAnimationFrame(() => inkMap?.start());
    } else {
      inkMap?.stop();
    }
    if (tabId === "sanctuary") renderSanctuary();
    if (tabId === "chronicle") {
      state.unreadEvents = 0;
      renderHud();
      renderChronicle();
    }
    updateSlotPreviews();
  }

  function renderAll() {
    if (!state) return;
    renderHud();
    renderTray();
    if (activeTab === "desk") renderDesk();
    if (activeTab === "map") renderMapInspector(selectedMapRegion || state.regionId);
    if (activeTab === "sanctuary") renderSanctuary();
    if (activeTab === "chronicle") renderChronicle();
  }

  // ==================== Boot & Event Wiring ====================
  for (const tab of document.querySelectorAll(".domain-tab")) {
    tab.addEventListener("click", () => {
      Audio.play("card");
      switchTab(tab.dataset.tab);
    });
  }

  $("btn-rest").addEventListener("click", () => {
    const before = FX.captureSnapshot(state);
    const alerts = Engine.advanceHalfDay(state, 1);
    state.stamina = state.maxStamina;
    for (const b of state.beasts) b.hp = Math.min(b.maxHp, b.hp + Math.ceil(b.maxHp * 0.4));
    showBanner(
      "歇息半日 · 气力回满",
      alerts.length ? alerts.join(" ") : "你与灵兽在" + Data.REGIONS[state.regionId].name + "休整了半日，气血与体力尽数恢复，世道也在悄然流转。",
      "breath"
    );
    FX.emitDiff(before, state, { ok: true, anchor: $("btn-rest"), fallbackLabel: "体力回满 · 第" + state.day + "日" });
    Engine.save(state);
    renderAll();
    flushPendingEvent();
  });

  $("btn-sound").addEventListener("click", async () => {
    const res = await Audio.toggle();
    const b = $("btn-sound");
    b.setAttribute("aria-pressed", String(res.enabled));
    b.textContent = res.enabled ? "声景开" : "声景关";
  });

  $("btn-bio").addEventListener("click", () => openOverlay({ type: "biography" }));
  $("btn-origin-menu").addEventListener("click", showOriginOverlay);
  $("btn-clear-pick").addEventListener("click", () => setPicked(null));

  inkMap = CanvasViews.createInkMap($("ink-map-canvas"), () => state, (regId) => renderMapInspector(regId));
  window.addEventListener("resize", () => inkMap?.resize());

  if (!state) {
    state = Engine.createGame("dockhand");
    renderAll();
    showOriginOverlay();
  } else {
    renderAll();
  }
})();
