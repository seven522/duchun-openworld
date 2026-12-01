(() => {
  "use strict";

  const D = window.WorldData;
  const Sim = window.WorldSim;
  const V2 = window.WorldV2;
  const MapRenderer = window.WorldMapRenderer;
  const Battle = window.WorldBattle;
  const AudioFX = window.WorldAudio;
  const ico = (id, sz = 16) => (window.WorldIcons?.svg ? window.WorldIcons.svg(id, sz) : "");

  const ART_MAP = {
    shop: "assets/xi-shop.webp",
    evo_xi: "assets/evo-xi.jpg",
    yard: "assets/xi-yard.webp",
    thunder_deer: "assets/thunder-deer.jpg",
    dock: "assets/dock-scene.webp",
    shed: "assets/shed-scene.jpg",
    pair: "assets/xi-pair.webp",
    sense: "assets/xi-sense.webp",
    bridge: "assets/bridge-scene.jpg",
    qingming_sanctuary: "assets/qingming-sanctuary.jpg",
    abyss_dragon: "assets/abyss-dragon.jpg",
    mist_fox: "assets/mist-fox.jpg",
    ink_crane: "assets/ink-crane.jpg",
    ember_crow: "assets/ember-crow.jpg",
    rock_turtle: "assets/rock-turtle.jpg",
    fire_hound: "assets/fire-hound.jpg",
    thunder_ape: "assets/thunder-ape.jpg",
    jade_mantis: "assets/jade-mantis.jpg",
    frost_carp: "assets/frost-carp.jpg",
    pine_squirrel: "assets/pine-squirrel.jpg",
    gold_snake: "assets/gold-snake.jpg",
    salt_camel: "assets/salt-camel.jpg",
    golem_boss: "assets/golem-boss.jpg"
  };
  const ART_FOCUS = {
    fire_hound: 0.72,
    thunder_deer: 0.72,
    ember_crow: 0.65,
    mist_fox: 0.56,
    salt_camel: 0.55,
    frost_carp: 0.54,
    pine_squirrel: 0.52,
    golem_boss: 0.50
  };
  const artPosStyle = (artKey) => {
    const fx = ART_FOCUS[artKey];
    return fx !== undefined ? `style="object-position:${Math.round(fx * 100)}% 50%;"` : "";
  };
  window.WorldArtMap = ART_MAP;
  window.WorldArtFocus = ART_FOCUS;

  const TOWN_ART = {
    baiyu: "dock",
    qilei: "thunder_deer",
    xiyan: "shed",
    beize: "bridge",
    qingming: "qingming_sanctuary"
  };

  const SOILS = [
    { id: "plain", name: "寻常灵土", elem: "none", desc: "稳健生长各类灵材。" },
    { id: "water", name: "寒水灵泥", elem: "water", desc: "水系灵材生长 1.5× 且采收 +1！" },
    { id: "thunder", name: "落雷玄砂", elem: "thunder", desc: "雷系灵材生长 1.5× 且采收 +1！" },
    { id: "wood", name: "百草腐土", elem: "wood", desc: "木系灵材生长 1.5× 且采收 +1！" },
    { id: "earth", name: "厚岩灵壤", elem: "earth", desc: "土系灵材生长 1.5× 且采收 +1！" }
  ];

  const ELEM_LABEL = { water: "水", thunder: "雷", wood: "木", earth: "土" };

  // DOM References
  const el = (id) => document.getElementById(id);
  const mapCanvas = el("mapCanvas");
  const minimapCanvas = el("minimapCanvas");
  const battleCanvas = el("battleCanvas");
  const fxLayer = el("fxLayer");
  const toastStack = el("toastStack");

  let state = Sim.load() || Sim.createWorld("dockhand");
  let mapView = null;
  let activeBattle = null;
  let openDrawerTab = null; // "beasts" | "sanctuary" | "alchemy" | "bounties" | null
  let selectedBeastUid = state.beasts[0]?.uid || null;
  let selectedDexSpeciesId = null;
  let selectedEvoCatalyst = ""; // "" = normal (no material), or catalyst id from D.SPECIAL_CATALYSTS
  let openTownLandmark = null; // landmark or caravan object
  let openOmenEntity = null;   // active omen encounter modal
  let openNpcId = null;        // active roaming peer NPC modal
  let openAuctionFlag = false; // active auction house modal
  let openRiftFlag = false;    // active roguelike rift modal
  let openStoryFlag = false;
  let openExpeditionFlag = false;
  let openTournamentFlag = false;
  let openLettersFlag = false;
  let activeExpRoomNodeId = null;
  let lastCmdDeckSig = "";
  let lastAppraiseMsg = "";
  let openSaintPayload = null; // active Saint Ascension ceremony modal
  let rumorTimerHandle = null;
  let pendingInteract = null;  // { type: "landmark"|"caravan"|"npc", target }
  let savedSpeedBeforeModal = 1;
  let lastClickPos = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  let activeDeltas = [];
  let lastBoundaryWarnAt = 0;
  let lastNavRealm = -1;
  let lastFeedHtml = "";
  let lastSquadHtml = "";

  const keys = {};

  // ==================== TACTILE CLICK FEEDBACK ====================
  function spawnRippleAt(cx, cy) {
    const d = document.createElement("div");
    d.className = "fx-ripple";
    d.style.left = cx + "px";
    d.style.top = cy + "px";
    fxLayer.appendChild(d);
    setTimeout(() => d.remove(), 500);
  }

  function floatDelta(text, tone = "normal", cx = lastClickPos.x, cy = lastClickPos.y) {
    // Space out stacked popups vertically >= 34px
    let y = cy - 18;
    const now = performance.now();
    activeDeltas = activeDeltas.filter((p) => now - p.t < 900);
    for (const p of activeDeltas) {
      if (Math.abs(p.x - cx) < 110 && Math.abs(p.y - y) < 36) y -= 36;
    }
    activeDeltas.push({ x: cx, y, t: now });

    const d = document.createElement("div");
    d.className = "fx-delta " + tone;
    d.textContent = text;
    d.style.left = Math.max(80, Math.min(window.innerWidth - 80, cx)) + "px";
    d.style.top = Math.max(70, Math.min(window.innerHeight - 60, y)) + "px";
    fxLayer.appendChild(d);
    setTimeout(() => d.remove(), 1200);
  }

  function flashHud(id) {
    const node = el(id);
    if (!node) return;
    node.classList.remove("hud-flash");
    void node.offsetWidth;
    node.classList.add("hud-flash");
    setTimeout(() => node.classList.remove("hud-flash"), 320);
  }

  function toast(text, tone = "normal") {
    const item = document.createElement("div");
    item.className = "toast-item " + tone;
    item.textContent = text;
    toastStack.appendChild(item);
    while (toastStack.children.length > 2) toastStack.firstChild.remove();
    setTimeout(() => item.remove(), 2100);
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m]));
  }

  // ==================== OVERWORLD INTERACTION & MODALS ====================
  function pauseForModal() {
    if (state.speed > 0) savedSpeedBeforeModal = state.speed;
    state.speed = 0;
    syncSpeedButtons();
  }

  function resumeFromModal() {
    if (!openDrawerTab && !openTownLandmark && !openOmenEntity && !openNpcId && !openAuctionFlag && !openRiftFlag && !openStoryFlag && !openExpeditionFlag && !openTournamentFlag && !openLettersFlag && !openSaintPayload && !activeBattle && el("originModal").classList.contains("hidden")) {
      state.speed = savedSpeedBeforeModal || 1;
      syncSpeedButtons();
    }
  }

  // ==================== #2: AUCTION HOUSE & APPRAISAL MODAL ====================
  function openAuctionModal() {
    if (openTownLandmark) closeTown();
    if (openDrawerTab) closeDrawer();
    openAuctionFlag = true;
    pauseForModal();
    Sim.openOrRefreshAuction(state);
    renderAuctionBody();
    el("auctionModal").classList.remove("hidden");
    el("auctionModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeAuctionModal() {
    openAuctionFlag = false;
    el("auctionModal").classList.add("hidden");
    el("auctionModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderAuctionBody() {
    const auc = Sim.openOrRefreshAuction(state);
    el("auctionStonesTitle").textContent = "当前灵石：" + state.stones;
    const allSold = auc.lots.every((l) => l.sold);
    const consignItems = ["heaven_pill", "mystery_egg", "spirit_pill", "break_elixir"].filter((id) => (state.items[id] || 0) > 0);

    el("auctionBody").innerHTML = `
      <div class="panel-card">
        <div class="section-title">
          <span>🔨 实时竞拍大厅（与 6 位江湖同行同场举牌！）</span>
          <button class="ink-btn small ${allSold ? "gold" : ""}" data-auc-refresh="1">🔄 ${allSold ? "开启新一轮拍卖" : "换一批珍品"}</button>
        </div>
        <div class="grid-3">
          ${auc.lots.map((lot, idx) => {
            const nextBid = lot.leader === "拍卖行底价" ? lot.basePrice : lot.currentBid + 20;
            const lotIcoId = lot.itemId || lot.gearId || (lot.kind === "chaos_egg" ? "mystery_egg" : lot.kind === "talisman_pack" ? "thunder_talisman" : "spirit_pill");
            return `<div class="panel-card" style="${lot.wonByPlayer ? "border-color:var(--jade-ink);" : "border-color:rgba(233,217,164,0.42);"}display:flex;flex-direction:column;gap:8px;">
              <div>
                <strong class="gold-text" style="font-size:15px;">${ico(lotIcoId, 18)}${esc(lot.name)}</strong>
                <div class="muted" style="margin-top:4px;">${esc(lot.desc)}</div>
              </div>
              <div class="panel-card" style="padding:7px 9px;background:rgba(10,12,11,0.72);font-size:12px;">
                <div>当前叫价：<strong class="gold-text">${lot.currentBid} 灵石</strong>（领拍：${esc(lot.leader)}）</div>
                <div class="muted" style="margin-top:3px;">${esc(lot.chatter)}</div>
              </div>
              ${lot.sold
                ? `<div class="jade-text" style="text-align:center;font-weight:700;">✓ 已落槌成交</div>`
                : `<div style="display:flex;gap:6px;margin-top:auto;">
                    <button class="ink-btn primary small" style="flex:1;" data-auc-bid="${idx}" ${state.stones < nextBid ? "disabled" : ""}>举牌 ${nextBid}石</button>
                    <button class="ink-btn gold small" style="flex:1;" data-auc-buynow="${idx}" ${state.stones < lot.buyNow ? "disabled" : ""}>秒拍 ${lot.buyNow}石</button>
                  </div>`}
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="panel-card">
          <div class="section-title"><span>🎲 黑市赌石 ＆ 太古裂茧鉴宝</span></div>
          <div class="muted" style="margin-bottom:10px;">一刀穷一刀富！玄石可切出灵饰与洗炼岩心石，太古裂茧有机会直出【天品洗髓丹 / 传说灵饰 / 稀有异兽】！</div>
          <div class="chip-row" style="margin-bottom:10px;">
            <button class="ink-btn primary" data-appraise="stone" ${state.stones < 45 ? "disabled" : ""}>${ico("rock_core", 15)}切玄石原矿 (45灵石)</button>
            <button class="ink-btn gold" data-appraise="cocoon" ${state.stones < 95 ? "disabled" : ""}>${ico("mystery_egg", 15)}破太古裂茧 (95灵石)</button>
          </div>
          ${lastAppraiseMsg ? `<div class="panel-card gold-text" style="font-size:13px;">${esc(lastAppraiseMsg)}</div>` : ""}
        </div>

        <div class="panel-card">
          <div class="section-title"><span>💰 珍品寄拍变现（卖出 1.4×~1.8× 暴利！）</span></div>
          ${(state.gears.length || consignItems.length) ? `<div class="chip-row">
            ${state.gears.map((gid) => `<button class="ink-btn small" data-consign-kind="gear" data-consign-id="${gid}">${ico(gid, 14)}寄拍 ${esc(D.GEARS[gid].name)}</button>`).join("")}
            ${consignItems.map((iid) => `<button class="ink-btn small" data-consign-kind="item" data-consign-id="${iid}">${ico(iid, 14)}寄拍 ${esc(D.ITEMS[iid].name)} (×${state.items[iid]})</button>`).join("")}
          </div>` : `<div class="muted">行囊暂无未佩戴灵饰或高阶奇珍可寄拍。</div>`}
        </div>
      </div>
    `;
  }

  // ==================== #3: ROGUELIKE TAIXU RIFT MODAL ====================
  function openRiftModal() {
    if (openTownLandmark) closeTown();
    if (openDrawerTab) closeDrawer();
    openRiftFlag = true;
    pauseForModal();
    if (!state.activeRift) Sim.startRift(state);
    renderRiftBody();
    el("riftModal").classList.remove("hidden");
    el("riftModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeRiftModal() {
    openRiftFlag = false;
    el("riftModal").classList.add("hidden");
    el("riftModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderRiftBody() {
    const rf = state.activeRift || Sim.startRift(state);
    el("riftTitle").textContent = `太虚灵隙 · 第 ${rf.stage} / 5 隙（历史通关 ${state.riftClears || 0} 次）`;

    const activeBlessingsHtml = rf.blessings.length
      ? `<div class="chip-row">${rf.blessings.map((bid) => {
          const bo = D.RIFT_BLESSINGS.find((x) => x.id === bid);
          return `<span class="stat-pill gold-text" title="${esc(bo?.desc || "")}">${esc(bo?.name || bid)}</span>`;
        }).join("")}</div>`
      : `<div class="muted">尚未获得本局仙法祝福——每打赢一隙即可三选一叠加超强 Build！</div>`;

    let mainHtml = "";
    if (rf.pendingChoices?.length) {
      mainHtml = `
        <div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span class="gold-text">✦ 破隙赏赐 · 三选一太虚仙法祝福！</span></div>
          <div class="grid-3">
            ${rf.pendingChoices.map((bid) => {
              const bo = D.RIFT_BLESSINGS.find((x) => x.id === bid);
              return `<button class="evo-opt is-picked" style="padding:12px;" data-pick-rift="${bid}">
                <strong class="gold-text" style="font-size:14px;">${esc(bo.name)}</strong>
                <div class="muted" style="margin-top:6px;line-height:1.5;">${esc(bo.desc)}</div>
              </button>`;
            }).join("")}
          </div>
        </div>
      `;
    } else {
      const nextEnc = Sim.prepareRiftStage(state);
      mainHtml = `
        <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <strong class="gold-text" style="font-size:16px;">下一关：${esc(nextEnc.name)}</strong>
            <span class="price-tag hot">Lv.${nextEnc.level} · 🛡${nextEnc.armor}甲</span>
            <div class="muted" style="margin-top:4px;">${rf.stage === 5 ? "最终守关裂隙尊主！胜夺 320+灵石、950+经验、天品洗髓丹×1 与洗炼岩心石×2！" : "击败后立刻触发【三选一仙法祝福】，层层叠加爽感爆炸！"}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="ink-btn gold" data-rift-fight="1">⚔ 迎战第 ${rf.stage} 隙</button>
            ${rf.stage > 1 ? `<button class="ink-btn small danger" data-rift-reset="1">重开第 1 隙</button>` : ""}
          </div>
        </div>
      `;
    }

    el("riftBody").innerHTML = `
      <div class="panel-card">
        <div class="muted">本局已叠加太虚仙法祝福（${rf.blessings.length} 项）：</div>
        ${activeBlessingsHtml}
      </div>
      ${mainHtml}
    `;
  }

  // ==================== V2: STORY CHAPTERS, BRANCHING EXPEDITIONS, TOURNAMENT & LETTERS ====================
  function openStoryModal() {
    if (!V2) return;
    if (openDrawerTab) closeDrawer();
    if (openTownLandmark) closeTown();
    V2.ensureV2State(state);
    openStoryFlag = true;
    pauseForModal();
    renderStoryBody();
    el("storyModal").classList.remove("hidden");
    el("storyModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeStoryModal() {
    openStoryFlag = false;
    el("storyModal").classList.add("hidden");
    el("storyModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderStoryBody() {
    if (!V2) return;
    const nextInfo = V2.nextAvailableChapter(state);
    const karma = state.story?.karma || { righteous: 0, free: 0, bold: 0 };
    if (!nextInfo) {
      el("storyBannerImg").src = ART_MAP.qingming_sanctuary;
      el("storySpeakerCrest").innerHTML = ico("npc_feng", 28);
      el("storyTitle").textContent = "渡春志 · 五章圆满";
      el("storyBody").innerHTML = `
        <div class="story-beat"><strong>风无尘：</strong>五域风云皆已入史！你的侠义(${karma.righteous}) · 逍遥(${karma.free}) · 霸道(${karma.bold})道心已铭刻青冥祖碑，五域山河任你纵横！</div>
        <div class="grid-2">${V2.STORY_CHAPTERS.map((c) => `<div class="panel-card"><strong class="gold-text">${esc(c.title)}</strong><div class="jade-text" style="font-size:12px;margin-top:3px;">✓ 已完成</div></div>`).join("")}</div>
      `;
      return;
    }
    const { chapter: ch, unlocked } = nextInfo;
    el("storyBannerImg").src = ART_MAP[ch.art] || ART_MAP.dock;
    el("storySpeakerCrest").innerHTML = ico(ch.speakerCrest || "npc_bai", 28);
    el("storyTitle").textContent = ch.title;

    if (!unlocked) {
      const reqR = D.REALMS[ch.reqRealm]?.name || "更高境界";
      el("storyBody").innerHTML = `
        <div class="story-beat"><strong>章节预告：</strong>${esc(ch.goalHint)}</div>
        <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <span>🔒 需突破至 <strong class="gold-text">【${esc(reqR)}】</strong> 解封新域后开启本章剧情！</span>
          <button class="ink-btn gold small" data-story-jump-sanctuary="1">前往修行破境</button>
        </div>
      `;
      return;
    }

    el("storyBody").innerHTML = `
      ${ch.beats.map((bt) => `<div class="story-beat"><strong>${esc(bt.speaker)}：</strong>${esc(bt.text)}</div>`).join("")}
      <div class="muted" style="font-size:12px;">✦ 道心抉择（决定你的命格趋向与本章秘籍奖励）：</div>
      <div class="omen-choices">
        ${ch.choices.map((c) => `<button class="omen-choice-btn" data-story-ch="${ch.id}" data-story-choice="${c.id}">${esc(c.label)}</button>`).join("")}
      </div>
    `;
  }

  function openExpeditionModal(townId = null) {
    if (!V2) return;
    if (openTownLandmark) closeTown();
    if (openDrawerTab) closeDrawer();
    V2.ensureV2State(state);
    if (!state.activeExpedition || (townId && state.activeExpedition.townId !== townId && state.activeExpedition.finished)) {
      V2.generateExpedition(state, townId || "baiyu");
      activeExpRoomNodeId = null;
    } else if (townId && !state.activeExpedition) {
      V2.generateExpedition(state, townId);
      activeExpRoomNodeId = null;
    }
    openExpeditionFlag = true;
    pauseForModal();
    renderExpeditionBody();
    el("expeditionModal").classList.remove("hidden");
    el("expeditionModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeExpeditionModal() {
    openExpeditionFlag = false;
    el("expeditionModal").classList.add("hidden");
    el("expeditionModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderExpeditionBody() {
    if (!V2) return;
    const exp = state.activeExpedition || V2.generateExpedition(state, "baiyu");
    const def = V2.EXPEDITION_DEFS[exp.townId] || V2.EXPEDITION_DEFS.baiyu;
    const mech = def.bossMech ? V2.BOSS_MECHS?.[def.bossMech] : null;
    el("expeditionTitle").textContent = `${exp.name} · 第${exp.runNo || 1}趟 Lv.${exp.lv}` + (exp.buffAtk > 1 ? ` · ✦锋芒+${Math.round((exp.buffAtk - 1) * 100)}%攻` : "");

    const curNode = exp.nodes.find((n) => n.id === exp.currentNodeId) || exp.nodes[0];
    const reachableIds = new Set(curNode.cleared ? curNode.next : []);
    const activeRoom = activeExpRoomNodeId ? exp.nodes.find((n) => n.id === activeExpRoomNodeId) : null;
    const kindIcon = {
      entry: "⛩", battle: "⚔", elite: "💀", puzzle: "🗝", cursed_altar: "🩸",
      trap_vault: "⚠", mimic_chest: "🎁", shrine: "🕯", stele: "📜", spring: "♨", merchant: "🏪", boss: "👑"
    };
    const kindSub = (n) => {
      if (n.kind === "puzzle") return "五行机关(" + (ELEM_LABEL[n.reqElem] || "") + "兽巧解)";
      if (n.kind === "boss") return "灵主 · " + (mech ? mech.name : "必出秘籍");
      if (n.kind === "elite") return "凶煞精锐 · 必掉遗物";
      if (n.kind === "battle") return "伏击妖兽 Lv." + n.level;
      if (n.kind === "cursed_altar") return "献血换秘境遗物";
      if (n.kind === "trap_vault") return "毒箭险库 · 贪/稳抉择";
      if (n.kind === "mimic_chest") return "无主古匣 · 真宝或匣妖";
      if (n.kind === "shrine") return "残魂道碑 · 拜谒/试炼";
      if (n.kind === "spring") return "灵泉二选一 · 回血/淬锋";
      if (n.kind === "stele") return "残破古碑 · 深悟/稳拓";
      if (n.kind === "merchant") return "鬼商淘秘籍＆遗物";
      return "起点";
    };

    const maxLayer = Math.max(3, ...exp.nodes.map((n) => n.layer || 0));
    const layers = [];
    for (let ly = 0; ly <= maxLayer; ly++) layers.push(exp.nodes.filter((n) => n.layer === ly));

    const modBanner = exp.mod
      ? `<div class="panel-card" style="padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-color:rgba(233,217,164,0.45);">
          <span><strong class="gold-text">✦ 本趟灵象【${esc(exp.mod.name)}】：</strong><span class="muted">${esc(exp.mod.desc)}</span></span>
          ${mech ? `<span class="muted" style="font-size:11px;">守关机制：<strong>${mech.icon} ${esc(mech.name)}</strong></span>` : ""}
        </div>`
      : "";

    const relicsBar = (exp.relics && exp.relics.length)
      ? `<div class="chip-row" style="margin-top:6px;">${exp.relics.map((rid) => {
          const r = V2.EXPEDITION_RELICS?.[rid];
          return r ? `<span class="stat-pill gold-text" title="${esc(r.desc)}">✦ ${esc(r.name)}</span>` : "";
        }).join("")}</div>`
      : "";

    const graphHtml = `<div class="exp-graph" style="grid-template-columns:repeat(${layers.length},minmax(0,1fr));">
      ${layers.map((col, ly) => `<div class="exp-col">
        <div class="muted" style="text-align:center;font-size:11px;">${ly === maxLayer ? "终关" : "第 " + (ly + 1) + " 层"}</div>
        ${col.map((n) => {
          const reach = reachableIds.has(n.id) && !n.cleared;
          const isCur = n.id === exp.currentNodeId;
          const cls = ["exp-node", n.cleared ? "is-cleared" : "", isCur ? "is-current" : "", reach ? "is-reachable" : ""].filter(Boolean).join(" ");
          return `<button class="${cls}" data-exp-node="${n.id}" ${reach ? "" : "disabled"}>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
              <strong>${kindIcon[n.kind] || "✦"} ${esc(n.name)}</strong>
              <span class="muted" style="font-size:10px;">${n.cleared ? "✓已破" : reach ? "▶可入" : isCur ? "当前" : "待探"}</span>
            </div>
            <div class="muted" style="font-size:11px;">${esc(kindSub(n))}</div>
          </button>`;
        }).join("")}
      </div>`).join("")}
    </div>`;

    let roomHtml = "";
    if (exp.finished) {
      roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <strong class="gold-text" style="font-size:16px;">✦ 秘境「${esc(exp.name)}」已彻底通关！</strong>
          <div class="muted" style="margin-top:4px;">秘境宝箱珍稀兽诀与本命功法已收入囊中。重入将随机生成全新路线图、灵象与奇遇房间！</div>
        </div>
        <button class="ink-btn gold" data-exp-restart="${exp.townId}">🎲 生成新一趟随机秘境</button>
      </div>`;
    } else if (activeRoom && !activeRoom.cleared) {
      const hasElemBeast = state.activeUids.some((uid) => {
        const b = state.beasts.find((x) => x.uid === uid);
        return b && (b.elem === activeRoom.reqElem || (b.traits && b.traits[activeRoom.reqElem] > 0));
      });
      if (activeRoom.kind === "puzzle") {
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>🗝 ${esc(activeRoom.name)}</span><span class="gold-text">契合属性：${ELEM_LABEL[activeRoom.reqElem] || ""}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="puzzle_elem" ${hasElemBeast ? "" : "disabled"}>${hasElemBeast ? "✦ 派【" + ELEM_LABEL[activeRoom.reqElem] + "系灵兽】无伤巧解（重赏+兽诀）" : "🔒 队中未带" + ELEM_LABEL[activeRoom.reqElem] + "系灵兽"}</button>
            <button class="ink-btn primary" data-exp-act="puzzle_force">强行破闸（全队伤15%，夺灵石+真元）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "cursed_altar") {
        roomHtml = `<div class="panel-card" style="border-color:var(--danger-ink);">
          <div class="section-title"><span>🩸 ${esc(activeRoom.name)}</span><span class="gold-text">高风险高回报</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="altar_sacrifice">🩸 献全队 25% 气血 → 换 1 件强力【秘境古遗物】！</button>
            <button class="ink-btn" data-exp-act="altar_leave">保持警惕，转身绕行（无损耗）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "trap_vault") {
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>⚠ ${esc(activeRoom.name)}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="vault_greed">🎲 探入深处搏重宝（65% 得遗物+120石 / 35% 触发毒箭伤30%）</button>
            <button class="ink-btn primary" data-exp-act="vault_safe">稳取外层安全灵石（灵石 +55 · 零风险）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "mimic_chest") {
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>🎁 ${esc(activeRoom.name)}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="mimic_open">🗝 撬开古匣（可能直出重宝，或惊醒【拟态匣妖】迎战夺遗物！）</button>
            <button class="ink-btn" data-exp-act="mimic_skip">宁可信其凶，绕开古匣</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "shrine") {
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>🕯 ${esc(activeRoom.name)}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="shrine_trial">⚔ 接受前辈残魂试炼（险战，胜必得遗物+大量真元！）</button>
            <button class="ink-btn primary" data-exp-act="shrine_pray">🕯 虔诚拜谒（获全队回血30% · 真元+65）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "stele") {
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>📜 ${esc(activeRoom.name)}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="stele_deep">以神识深读古碑（领悟随机兽诀，修士耗18%气血）</button>
            <button class="ink-btn primary" data-exp-act="stele_safe">稳妥抄录真元感悟（真元 +95 · 灵石 +55）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "spring") {
        roomHtml = `<div class="panel-card" style="border-color:var(--jade-ink);">
          <div class="section-title"><span>♨ ${esc(activeRoom.name)}</span><span class="gold-text">经典抉择：续航 vs 锋芒</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn primary" data-exp-act="spring_heal">🍵 安心休整（全队气血回满 100%）</button>
            <button class="ink-btn gold" data-exp-act="spring_forge">⚔ 以泉淬锋（仅回20%血，本趟秘境全队攻 +20%！）</button>
          </div>
        </div>`;
      } else if (activeRoom.kind === "merchant") {
        const stock = V2.TOWN_PAVILION_STOCK?.[exp.townId]?.books || [def.rewardBook];
        const bk = V2.BEAST_BOOKS[stock[exp.runNo % stock.length]] || V2.BEAST_BOOKS[def.rewardBook] || Object.values(V2.BEAST_BOOKS)[0];
        const bkPrice = Math.round(bk.price * 0.75);
        roomHtml = `<div class="panel-card" style="border-color:var(--gold-ink);">
          <div class="section-title"><span>🏪 ${esc(activeRoom.name)}</span><span class="gold-text">灵石 ${state.stones}</span></div>
          <p style="margin:0 0 10px;">${esc(activeRoom.desc)}</p>
          <div class="chip-row">
            <button class="ink-btn gold" data-exp-act="merch_book" data-book-id="${bk.id}" ${state.stones < bkPrice ? "disabled" : ""}>${ico(bk.icon, 14)}75折买${esc(bk.name)} (${bkPrice}石)</button>
            <button class="ink-btn gold" data-exp-act="merch_relic" ${state.stones < 65 ? "disabled" : ""}>✦ 65石购随机【秘境古遗物】</button>
            <button class="ink-btn primary" data-exp-act="merch_pills" ${state.stones < 45 ? "disabled" : ""}>45石买补给包 (兽丸×2 + 引雷符×2)</button>
            <button class="ink-btn" data-exp-act="merch_leave">挥手作别，继续深入</button>
          </div>
        </div>`;
      }
    } else {
      roomHtml = `<div class="panel-card muted">请点击上方亮起【▶可入】的下一层岔路房间继续深入！${mech ? "（终关灵主「" + esc(def.bossName) + "」机制：" + esc(mech.counter) + "）" : ""}</div>`;
    }

    el("expeditionBody").innerHTML = `
      ${modBanner}
      <div class="panel-card">
        <div class="section-title"><span>随机分支路线图（每趟不同）</span><button class="ink-btn tiny danger" data-exp-restart="${exp.townId}">重随本秘境</button></div>
        ${graphHtml}
        ${relicsBar}
      </div>
      ${roomHtml}
      <div class="panel-card">
        <div class="muted">${(exp.log || []).slice(0, 3).map((l) => `<div>· ${esc(l)}</div>`).join("")}</div>
      </div>
    `;
  }

  function openTournamentModal() {
    if (!V2) return;
    if (openTownLandmark) closeTown();
    if (openDrawerTab) closeDrawer();
    V2.ensureV2State(state);
    if (!state.activeTournament || state.activeTournament.finished) {
      if (V2.isTournamentOpen(state)) V2.startTournament(state);
    }
    openTournamentFlag = true;
    pauseForModal();
    renderTournamentBody();
    el("tournamentModal").classList.remove("hidden");
    el("tournamentModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeTournamentModal() {
    openTournamentFlag = false;
    el("tournamentModal").classList.add("hidden");
    el("tournamentModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderTournamentBody() {
    if (!V2) return;
    const ck = Sim.getClock(state);
    const tr = state.activeTournament;
    const openNow = V2.isTournamentOpen(state);
    el("tournamentTitle").textContent = `五域御兽大比（已夺魁 ${state.tournamentsWon || 0} 次）`;

    if (!tr || (tr.finished && !openNow)) {
      el("tournamentBody").innerHTML = `
        <div class="panel-card">
          <strong class="gold-text">${tr?.champion ? "🏆 你已是本届五域御兽大比冠军！" : "本届御兽大比筹备中"}</strong>
          <div class="muted" style="margin-top:6px;">每逢双数年（当前第 ${ck.year} 年）或突破至【炼气圆满】后皆可报名参战三轮淘汰赛，夺魁必得绝世本命功法、天品洗髓丹与四城声望！</div>
        </div>
      `;
      return;
    }

    const curMatch = tr.matches[tr.roundIdx];
    el("tournamentBody").innerHTML = `
      <div class="bracket-grid">
        ${tr.matches.map((m, idx) => {
          const isActive = !tr.finished && idx === tr.roundIdx;
          const sp = D.SPECIES[m.foe.speciesId];
          return `<div class="bracket-card ${m.won ? "is-won" : isActive ? "is-active" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong class="gold-text">${esc(m.title)}</strong>
              <span class="muted" style="font-size:11px;">${m.won ? "✓ 胜出" : isActive ? "▶ 待战" : "未启"}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:4px;">
              ${m.foe.npcId ? ico(m.foe.npcId, 22) : ""}
              <div>
                <strong>${esc(m.foe.name)}</strong>
                <div class="muted" style="font-size:11px;">${esc(m.foe.title)} · Lv.${m.level}</div>
              </div>
            </div>
            <div class="muted" style="font-size:11px;">战兽：${esc(sp?.name || "异兽")}</div>
          </div>`;
        }).join("")}
      </div>
      <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          ${tr.finished
            ? `<strong class="gold-text">🏆 恭喜夺下第 ${tr.edition} 届五域御兽大比桂冠！</strong>`
            : `<strong>下一场：${esc(curMatch.title)} vs 「${esc(curMatch.foe.name)}」(Lv.${curMatch.level})</strong><div class="muted">连胜三轮即可问鼎桂冠，获绝世功法与天品洗髓丹！</div>`}
        </div>
        ${tr.finished
          ? `<button class="ink-btn primary" data-tr-close="1">荣归大世界</button>`
          : `<button class="ink-btn gold" data-tr-fight="1">⚔ 登台迎战</button>`}
      </div>
    `;
  }

  function openLetterModal() {
    if (!V2) return;
    if (openDrawerTab) closeDrawer();
    if (openTownLandmark) closeTown();
    V2.ensureV2State(state);
    for (const lt of state.letters) lt.read = true;
    openLettersFlag = true;
    pauseForModal();
    renderLetterBody();
    el("letterModal").classList.remove("hidden");
    el("letterModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeLetterModal() {
    openLettersFlag = false;
    el("letterModal").classList.add("hidden");
    el("letterModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderLetterBody() {
    if (!V2) return;
    const list = state.letters || [];
    el("letterTitle").textContent = `飞剑传书匣（${list.filter((l) => !l.claimed).length} 封待回礼）`;
    if (!list.length) {
      el("letterBody").innerHTML = `<div class="panel-card muted">传书匣空空，大地图游历同行们游历时常会飞剑寄信赠礼。</div>`;
      return;
    }
    el("letterBody").innerHTML = list.map((lt) => {
      const npc = D.ROAMING_NPCS.find((n) => n.id === lt.npcId);
      const giftName = lt.giftItem ? (D.ITEMS[lt.giftItem]?.name + "×" + lt.giftQty) : "";
      return `<div class="panel-card" style="${lt.claimed ? "opacity:0.72;" : "border-color:var(--gold-ink);"}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${ico(lt.npcId || "npc_bai", 22)}
            <div>
              <strong>${esc(lt.title)}</strong>
              <span class="muted"> · 来自 ${esc(npc?.name || "江湖道友")}</span>
            </div>
          </div>
          <span class="muted" style="font-size:11px;">${lt.claimed ? "✓ 已回信" : "✦ 附礼未领"}</span>
        </div>
        <p style="margin:8px 0;font-size:13px;line-height:1.65;">${esc(lt.body)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="gold-text" style="font-size:12px;">随信附礼：${lt.stones ? lt.stones + "灵石" : ""}${giftName ? " · " + ico(lt.giftItem, 13) + esc(giftName) : ""}</span>
          ${lt.claimed
            ? `<span class="jade-text" style="font-size:12px;">已结善缘</span>`
            : `<button class="ink-btn gold small" data-claim-letter="${lt.uid}">${esc(lt.replyLabel || "收礼回信")}</button>`}
        </div>
      </div>`;
    }).join("");
  }

  // ==================== ROAMING PEER NPC MODAL ====================
  function openNpcModal(npcId) {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === npcId);
    if (!cfg || activeBattle) return;
    openNpcId = npcId;
    pendingInteract = null;
    state.meditating = false;
    state.player.targetX = null;
    state.player.targetY = null;
    pauseForModal();

    if (el("npcModalCrest")) el("npcModalCrest").innerHTML = ico(cfg.id, 28);
    el("npcModalTitleBadge").textContent = cfg.title + " · Lv." + cfg.level;
    el("npcModalName").textContent = cfg.name;
    el("npcModalQuote").textContent = "「" + cfg.quote + "」";
    renderNpcModalBody();
    el("npcModal").classList.remove("hidden");
    el("npcModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeNpcModal() {
    openNpcId = null;
    el("npcModal").classList.add("hidden");
    el("npcModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderNpcModalBody() {
    const cfg = D.ROAMING_NPCS?.find((n) => n.id === openNpcId);
    if (!cfg) return;
    const aff = Sim.getNpcAffinity(state, cfg.id);
    const isPartner = state.partnerNpcId === cfg.id;
    const rank = isPartner ? "💑 双修道侣" : aff >= 60 ? "莫逆道友" : aff >= 30 ? "投缘同行" : "初识江湖";
    const isAlly = state.allyNpcId === cfg.id;
    const canAlly = aff >= 60 || !!state.npcSparsWon?.[cfg.id];
    const canPartner = !isPartner && aff >= 85;
    const sp = D.SPECIES[cfg.speciesId];
    const favIt = D.ITEMS[cfg.favItem];
    const ownFav = state.items[cfg.favItem] || 0;

    el("npcModalBody").innerHTML = `
      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>好感关系：<strong class="gold-text">${rank} (${aff}/100)</strong></span>
          <span class="muted">本命灵兽：<strong>${esc(sp?.name || "")}</strong> · 助战绝技：「${esc(cfg.allySkill.name)}」</span>
        </div>
        <div class="bar-wrap" style="margin:6px 0 10px;"><div class="bar-fill gold" style="width:${aff}%"></div></div>
        <div class="chip-row">
          <button class="ink-btn primary" data-npc-act="chat">💬 饮茶论道 (+14好感)</button>
          <button class="ink-btn ${ownFav > 0 ? "gold" : ""}" data-npc-act="gift" ${ownFav > 0 ? "" : "disabled"}>${ico(cfg.favItem, 14)}赠「${esc(favIt.name)}」(持有${ownFav}) +28好感</button>
          <button class="ink-btn" data-npc-act="spar">⚔ 友好切磋 (胜+26好感＆解锁助战)</button>
          <button class="ink-btn ${isAlly ? "active-toggle" : canAlly ? "gold" : ""}" data-npc-act="ally" ${canAlly || isAlly ? "" : "disabled"}>
            ${isAlly ? "🤝 随行助战中（点此暂别）" : canAlly ? "✦ 邀为助战道友上场！" : "🔒 需好感60或切磋胜出邀助战"}
          </button>
          ${isPartner
            ? `<button class="ink-btn gold" data-npc-act="cross_breed">🧬 与道侣「${esc(sp?.name || "")}」跨主繁育 (30石)</button>`
            : `<button class="ink-btn ${canPartner ? "gold" : ""}" data-npc-act="partner" ${canPartner ? "" : "disabled"}>${canPartner ? "💑 结为双修道侣！（2.2倍打坐＆合击）" : "💑 结为道侣 (需好感85)"}</button>`}
        </div>
        ${isPartner ? `<div class="jade-text" style="font-size:12px;margin-top:8px;">💑 双修特权已激活：大地图打坐享 2.2 倍真元与经验 · 战斗合体升级为【道侣天地合击】 · 可跨主繁育极品灵卵！</div>` : ""}
      </div>

      <div class="panel-card">
        <div class="section-title" style="font-size:14px;">
          <span>🎒 随身奇货交换（灵石 ${state.stones}）</span>
          <span class="muted">${aff >= 60 ? "✦ 莫逆道友享 82 折友情价！" : "好感达 60 享 82 折"}</span>
        </div>
        <div class="grid-3">
          ${cfg.tradeItems.map((iid) => {
            const it = D.ITEMS[iid];
            if (!it) return "";
            const p = Math.max(4, Math.round(it.price * (aff >= 60 ? 0.82 : 1.05)));
            return `<div class="panel-card" style="padding:8px;">
              <strong>${ico(iid, 16)}${esc(it.name)}</strong> <span class="muted">(已有 ${state.items[iid] || 0})</span>
              <div class="muted" style="margin:3px 0 6px;">${esc(it.desc)}</div>
              <button class="ink-btn tiny ${state.stones >= p ? "primary" : ""}" data-npc-buy="${iid}" ${state.stones >= p ? "" : "disabled"}>换购 ${p}灵石</button>
            </div>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  function showRumorTicker(rumor) {
    if (!rumor) return;
    const box = el("rumorTicker");
    if (!box) return;
    el("rumorTickerRegion").textContent = "📣 九州传闻 · " + rumor.region;
    el("rumorTickerText").textContent = rumor.text;
    box.classList.remove("hidden");
    clearTimeout(rumorTimerHandle);
    rumorTimerHandle = setTimeout(() => box.classList.add("hidden"), 7200);
  }

  function openSaintCeremony(payload) {
    if (!payload || !payload.beast) return;
    openSaintPayload = payload;
    pauseForModal();
    const b = payload.beast;
    const bf = payload.beforeStats || b;
    el("saintBeastTitle").textContent = "✦ " + b.name + " ✦";
    el("saintMarkSub").textContent = "永久外貌印记：" + b.mark + " · " + (payload.plan?.isSpecial ? "特殊圣化【" + payload.plan.catalyst.traitName + "】" : "正统大道渡劫登圣");
    el("saintArtImg").src = ART_MAP[b.art] || ART_MAP.evo_xi;

    el("saintStatsDiff").innerHTML = `
      <span class="stat-pill">气血 <strong>${bf.maxHp} → ${b.maxHp}</strong> <span class="jade-text">(+${b.maxHp - bf.maxHp})</span></span>
      <span class="stat-pill">攻击 <strong>${bf.atk} → ${b.atk}</strong> <span class="jade-text">(+${b.atk - bf.atk})</span></span>
      <span class="stat-pill">蓄力速 <strong>${bf.speed} → ${b.speed}×</strong></span>
      <span class="stat-pill gold-text">阶位 <strong>✦ 圣阶·万兽圣尊</strong></span>
    `;

    const sk = payload.plan?.skillPreview;
    el("saintSkillBox").innerHTML = sk
      ? `<strong>✦ 领悟圣阶神通：「${esc(sk.name)}」(${sk.mult}×)</strong><div class="muted" style="margin-top:3px;">${esc(sk.desc)}</div>`
      : `<strong>✦ 周身显化金墨圣环光轮，坐镇【圣威镇世阵】威压九州！</strong>`;

    el("saintPresetChips").innerHTML = (D.SAINT_EPITHETS || []).map((ep) => `<button class="ink-btn tiny" data-saint-ep="${esc(ep)}">${esc(ep)}</button>`).join("");
    el("saintEpithetInput").value = payload.defaultEpithet || b.saintEpithet || "渡春镇江圣尊";

    el("saintRumorsList").innerHTML = (payload.rumors || []).map((r) => `
      <div class="saint-rumor-card">
        <div class="gold-text" style="font-weight:700;margin-bottom:2px;">【${esc(r.region)}】</div>
        <div>${esc(r.text)}</div>
      </div>
    `).join("");

    el("saintModal").classList.remove("hidden");
    el("saintModal").setAttribute("aria-hidden", "false");
    AudioFX.play("break");
  }

  function closeSaintCeremony() {
    if (openSaintPayload?.beast) {
      const val = el("saintEpithetInput").value.trim() || openSaintPayload.defaultEpithet;
      Sim.setSaintEpithet(state, openSaintPayload.beast.uid, val);
      Sim.save(state);
      const firstRumor = openSaintPayload.rumors?.[0];
      openSaintPayload = null;
      el("saintModal").classList.add("hidden");
      el("saintModal").setAttribute("aria-hidden", "true");
      resumeFromModal();
      refreshHud();
      if (firstRumor) showRumorTicker(firstRumor);
      toast("👑 圣号已敕封！大地图已降下✦圣光瑞雪天象！", "major");
      AudioFX.play("bell");
      return;
    }
    openSaintPayload = null;
    el("saintModal").classList.add("hidden");
    el("saintModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
  }

  function syncSpeedButtons() {
    document.querySelectorAll(".spd-btn").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.speed) === state.speed);
    });
  }

  function setSpeed(spd) {
    state.speed = spd;
    if (spd > 0) savedSpeedBeforeModal = spd;
    syncSpeedButtons();
    AudioFX.play("step");
    floatDelta(spd === 0 ? "⏸ 时间暂停" : "▶ 流速 " + spd + "×", "normal");
  }

  function notifyDomainLocked(dom, wx = null, wy = null) {
    if (!dom) return;
    const now = performance.now();
    if (now - lastBoundaryWarnAt < 1200) return;
    lastBoundaryWarnAt = now;
    const isNext = dom.reqRealm === (state.realm || 1) + 1;
    const reqRealm = D.REALMS[dom.reqRealm]?.name || "更高境界";
    if (isNext) {
      toast(`☁ 前方云海界障未开！需突破【${reqRealm}】劈开迷雾，踏入未知新域！`, "danger");
    } else {
      toast(`☁ 无尽迷雾遮蔽天机……需先逐步破境开疆，方能窥见更远处的新域！`, "danger");
    }
    if (wx !== null && wy !== null) {
      mapView.addRipple(wx, wy, "danger");
      mapView.addPopup(wx, wy, isNext ? `🔒 需【${reqRealm}】破障` : "☁ 未知迷雾界障", "major");
    }
    AudioFX.play("alert");
  }

  function nearestLandmark() {
    const unlocked = D.LANDMARKS.filter((lm) => Sim.isPointUnlocked(state, lm.x, lm.y));
    const list = unlocked.length ? unlocked : D.LANDMARKS;
    let best = list[0];
    let bestD = Infinity;
    for (const lm of list) {
      const d = Math.hypot(state.player.x - lm.x, state.player.y - lm.y);
      if (d < bestD) { bestD = d; best = lm; }
    }
    return { lm: best, dist: bestD };
  }

  function walkTo(x, y, label = "", interact = null, autoUnpause = false) {
    const tx = Math.max(60, Math.min(D.MAP_W - 60, x));
    const ty = Math.max(60, Math.min(D.MAP_H - 60, y));
    if (!Sim.isPointUnlocked(state, tx, ty)) {
      notifyDomainLocked(Sim.getDomainAt(tx, ty), tx, ty);
      return false;
    }
    state.meditating = false;
    state.player.targetX = tx;
    state.player.targetY = ty;
    pendingInteract = interact;
    mapView.cam.followPlayer = true;
    mapView.addRipple(state.player.targetX, state.player.targetY);
    if (label) mapView.addPopup(state.player.targetX, state.player.targetY, label);
    if (state.speed === 0) {
      if (autoUnpause) {
        state.speed = savedSpeedBeforeModal || 1;
        syncSpeedButtons();
      } else {
        toast("路径已设定（时间暂停中，按空格或点 1× 继续行走）");
      }
    }
    AudioFX.play("step");
    return true;
  }

  function startBattle(entity) {
    if (activeBattle) return;
    pendingInteract = null;
    state.meditating = false;
    state.player.targetX = null;
    state.player.targetY = null;
    pauseForModal();

    el("battleResultOverlay").classList.add("hidden");
    el("battleModal").classList.remove("hidden");
    el("battleModal").setAttribute("aria-hidden", "false");
    el("battleTitle").textContent = entity.kind === "tribulation"
      ? "⚡ 九霄登圣天劫 · 为「" + entity.beastName + "」护法登圣！"
      : "⚔ 遭遇「" + entity.name + "」Lv." + (entity.level || 1);
    el("btnBattleDone").textContent = "✦ 返回大地图";
    AudioFX.play("alert");

    activeBattle = Battle.create(state, entity, (b) => {
      el("battleResultTitle").textContent =
        b.saintCeremony?.ok ? "✦ 万兽渡劫登圣！！"
          : b.outcome === "capture" ? "✦ 结契收服！"
            : b.outcome === "win" ? "✦ 斗法大胜！"
              : b.outcome === "flee" ? (entity.kind === "tribulation" ? "天劫暂散" : "撤出战圈")
                : (entity.kind === "tribulation" ? "渡劫未竟 · 材未损" : "暂避锋芒");
      el("battleResultSummary").textContent = b.summary;
      el("btnBattleDone").textContent = b.saintCeremony?.ok ? "✦ 踏入万兽登圣大典！"
        : b.riftNextBlessings ? "🌀 挑选三选一太虚祝福！"
          : b.returnToExpedition ? "🗺 返回分支秘境继续探索！"
            : b.returnToTournament ? "🏆 返回御兽大比会场！" : "✦ 返回大地图";
      el("battleResultOverlay").classList.remove("hidden");
      Sim.save(state);
      refreshHud();
    });
    updateBattleHud();
  }

  function closeBattle() {
    const finishedBattle = activeBattle?.battle;
    activeBattle = null;
    lastCmdDeckSig = "";
    el("battleModal").classList.add("hidden");
    el("battleModal").setAttribute("aria-hidden", "true");
    if (finishedBattle?.saintCeremony?.ok) {
      openSaintCeremony(finishedBattle.saintCeremony);
      return;
    }
    if (finishedBattle?.riftNextBlessings) {
      openRiftModal();
      return;
    }
    if (finishedBattle?.returnToExpedition) {
      activeExpRoomNodeId = null;
      openExpeditionModal();
      return;
    }
    if (finishedBattle?.returnToTournament) {
      openTournamentModal();
      return;
    }
    resumeFromModal();
    refreshHud();
    if (finishedBattle?.newRumor) showRumorTicker(finishedBattle.newRumor);
  }

  // ==================== OPEN-WORLD OMEN MODAL ====================
  function openOmen(omenEnt) {
    if (openOmenEntity || activeBattle) return;
    const omen = D.OMENS.find((o) => o.id === omenEnt.omenId);
    if (!omen) return;
    openOmenEntity = omenEnt;
    pendingInteract = null;
    state.meditating = false;
    state.player.targetX = null;
    state.player.targetY = null;
    pauseForModal();

    el("omenTitle").textContent = omen.title;
    el("omenDesc").textContent = omen.desc;
    el("omenChoices").innerHTML = omen.choices.map((ch, idx) => {
      let disabled = false;
      let lack = "";
      if (ch.needItem && (state.items[ch.needItem] || 0) < (ch.needQty || 1)) {
        disabled = true;
        lack = `（缺少 ${D.ITEMS[ch.needItem].name} ×${ch.needQty || 1}）`;
      }
      if (ch.needStones && state.stones < ch.needStones) {
        disabled = true;
        lack = `（灵石不足 ${ch.needStones}）`;
      }
      return `<button class="omen-choice-btn" data-omen-choice="${idx}" ${disabled ? "disabled" : ""}>${esc(ch.label)}${esc(lack)}</button>`;
    }).join("");

    el("omenModal").classList.remove("hidden");
    el("omenModal").setAttribute("aria-hidden", "false");
    AudioFX.play("bell");
  }

  function closeOmen() {
    openOmenEntity = null;
    el("omenModal").classList.add("hidden");
    el("omenModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  // ==================== TOWN & CARAVAN MODAL ====================
  function openTown(lm) {
    openTownLandmark = lm;
    pendingInteract = null;
    state.meditating = false;
    pauseForModal();

    const artKey = TOWN_ART[lm.id] || "dock";
    el("townBannerImg").src = ART_MAP[artKey];
    el("townTitle").textContent = lm.name + (lm.npc ? " · " + lm.npc : "");
    el("townSub").textContent = lm.desc || "流动行商队：高价收购外地特产，顺售旅途紧俏补给！";
    el("townModal").classList.remove("hidden");
    el("townModal").setAttribute("aria-hidden", "false");
    renderTownBody(true);
    AudioFX.play("bell");
  }

  function closeTown() {
    openTownLandmark = null;
    el("townModal").classList.add("hidden");
    el("townModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderTownBody(resetScroll = false) {
    const lm = openTownLandmark;
    if (!lm) return;
    const townBodyEl = el("townBody");
    const prevScroll = resetScroll ? 0 : (townBodyEl?.scrollTop || 0);
    const isCaravan = lm.kind === "caravan";
    const isSecret = lm.kind === "secret";
    const xiyanBlackMarket = lm.id === "xiyan" && Sim.hasFactionPerk(state, "xiyan", 1);
    const highDomPills = (lm.id === "beize" || lm.id === "qilei" || lm.id === "qingming") ? ["grand_pill"] : [];
    const marketItems = isCaravan
      ? ["fish", "water_skin", "thunder_sand", "salt_brick", "cold_algae", "capture_seal", "spirit_pill"]
      : isSecret
        ? ["cold_algae", "herb_dew", "thunder_sand", "capture_seal", "spirit_pill", "grand_pill", "break_elixir"]
        : ["fish", "dry_grass", "water_skin", "thunder_sand", "cold_algae", "herb_dew", "rock_core", "salt_brick", "capture_seal", "mystery_egg", "spirit_pill", ...highDomPills, "break_elixir", ...(xiyanBlackMarket ? ["heaven_pill"] : [])];

    let html = "";

    // Top Town Services Bar (compact!)
    const expDef = V2?.EXPEDITION_DEFS?.[lm.id];
    const tourOpen = V2?.isTournamentOpen?.(state);
    html += `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
      <strong>${isSecret ? "上古祖碑" : isCaravan ? "行商营帐" : "客栈休整"}</strong>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="ink-btn primary small" data-town-act="heal">🍵 全队回血</button>
        ${expDef ? `<button class="ink-btn gold small" data-town-act="expedition">🗺 探险·${esc(expDef.name)}</button>` : ""}
        ${(!isCaravan && tourOpen) ? `<button class="ink-btn gold small" data-town-act="tournament">🏆 报名御兽大比</button>` : ""}
        ${(lm.id === "baiyu" || lm.id === "xiyan") ? `<button class="ink-btn gold small" data-town-act="auction">🔨 拍卖赌石</button>` : ""}
        ${isSecret ? `<button class="ink-btn gold small" data-town-act="rift">🌀 太虚灵隙</button>` : ""}
        ${isSecret ? `<button class="ink-btn gold small" data-town-act="challenge_boss">⚔ 古傀儡</button>` : ""}
      </div>
    </div>`;

    // Secret Realm 10-Floor Demon Sealing Tower!
    if (isSecret && D.TOWER_FLOORS?.length) {
      const curCleared = state.towerFloor || 0;
      const nextFloor = D.TOWER_FLOORS[Math.min(curCleared, D.TOWER_FLOORS.length - 1)];
      const allCleared = curCleared >= D.TOWER_FLOORS.length;
      const prize = nextFloor.rewardGear ? D.GEARS[nextFloor.rewardGear].name : nextFloor.rewardItem ? D.ITEMS[nextFloor.rewardItem].name : "";
      html += `<div class="panel-card" style="border-color:rgba(233,217,164,0.6);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <strong class="gold-text">🗼 镇妖古塔 ${curCleared}/${D.TOWER_FLOORS.length}</strong>
          <span class="price-tag hot">Lv.${nextFloor.level} · 🛡${nextFloor.armor}</span>
          <div class="muted" style="margin-top:3px;">${allCleared ? "已登顶 · " : ""}${esc(nextFloor.name)} · 赏 ${nextFloor.stones}石 / ${nextFloor.exp}经${prize ? " / " + esc(prize) : ""}</div>
        </div>
        <button class="ink-btn gold small" data-town-act="tower" data-tower-floor="${nextFloor.floor}">⚔ 闯第${nextFloor.floor}层</button>
      </div>`;
    }

    // Town Faction Reputation Card
    const fac = D.FACTIONS?.[lm.id];
    if (fac) {
      const repVal = Sim.getRep(state, lm.id);
      const rank = repVal >= 260 ? "客卿" : repVal >= 140 ? "敬重" : repVal >= 50 ? "友善" : "初识";
      const repPct = Math.min(100, Math.round((repVal / 260) * 100));
      const giftIt = D.ITEMS[fac.giftItem];
      const ownGift = state.items[fac.giftItem] || 0;
      html += `<div class="panel-card">
        <div class="section-title">
          <span>🏛 ${esc(fac.name)} · <strong class="gold-text">${rank} ${repVal}/260</strong></span>
          <button class="ink-btn small ${ownGift > 0 ? "primary" : ""}" data-donate-fac="${lm.id}" ${ownGift > 0 ? "" : "disabled"}>${ico(fac.giftItem, 14)}赠${esc(giftIt.name)}(${ownGift}) +30</button>
        </div>
        <div class="bar-wrap" style="margin-bottom:8px;"><div class="bar-fill gold" style="width:${repPct}%"></div></div>
        <div class="grid-3">
          ${fac.perks.map((pk) => {
            const on = repVal >= pk.rep;
            return `<div class="panel-card" style="padding:6px 8px;${on ? "border-color:rgba(168,212,180,0.55);" : "opacity:0.5;"}">
              <div style="font-size:11px;"><strong>${on ? "✓" : "🔒"} ${esc(pk.rank)} ${pk.rep}</strong></div>
              <div class="muted" style="margin-top:2px;font-size:11px;">${esc(pk.desc)}</div>
            </div>`;
          }).join("")}
        </div>
      </div>`;
    }

    // Town Arena Challenge Card
    const arena = D.ARENAS?.[lm.id];
    if (arena) {
      const cleared = !!state.clearedArenas?.[arena.id];
      const firstPrize = arena.firstGear ? D.GEARS[arena.firstGear]?.name : arena.firstItem ? D.ITEMS[arena.firstItem]?.name : "";
      html += `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-color:rgba(233,217,164,0.45);">
        <div>
          <strong class="gold-text">🏟 ${esc(arena.name)}</strong>
          <span class="price-tag hot">${esc(arena.tierHint)}</span>
          ${cleared ? `<span class="price-tag cheap">✓已通</span>` : firstPrize ? `<span class="price-tag hot">首通:${esc(firstPrize)}</span>` : ""}
          <div class="muted" style="margin-top:3px;">赏 ${arena.rewardStones}石 · ${arena.rewardQi}元 · ${arena.rewardExp}经 · ${esc(D.ITEMS[arena.dropItem].name)}</div>
        </div>
        <button class="ink-btn gold small" data-town-act="arena" data-arena-id="${arena.id}">⚔ 切磋</button>
      </div>`;
    }

    // Market Buy / Sell Table
    html += `<div class="panel-card">
      <div class="section-title">
        <span>⚖ 集市（灵石 <strong class="gold-text">${state.stones}</strong>）</span>
        <span class="muted">随季波动</span>
      </div>`;

    for (const itemId of marketItems) {
      const it = D.ITEMS[itemId];
      if (!it) continue;
      const buyP = Sim.getPrice(state, itemId, lm.id || "baiyu", "buy");
      const sellP = Sim.getPrice(state, itemId, lm.id || "baiyu", "sell");
      const owned = state.items[itemId] || 0;
      const isCheap = lm.specialties?.includes(itemId) || buyP < it.price * 0.9;
      const isHot = lm.highDemand?.includes(itemId) || buyP > it.price * 1.2;

      html += `<div class="market-row">
        <div>
          <strong>${ico(itemId, 18)}${esc(it.name)}</strong>
          ${isCheap ? `<span class="price-tag cheap">↓便宜</span>` : ""}
          ${isHot ? `<span class="price-tag hot">↑紧俏</span>` : ""}
          <div class="muted" style="font-size:11px;">${esc(it.desc)}</div>
        </div>
        <div class="muted">存 <strong>${owned}</strong><br>${buyP}买 / ${sellP}卖</div>
        <div style="display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap;">
          <button class="ink-btn tiny" data-buy="${itemId}" data-qty="1" ${state.stones < buyP ? "disabled" : ""}>买1(${buyP})</button>
          <button class="ink-btn tiny" data-buy="${itemId}" data-qty="3" ${state.stones < buyP * 3 ? "disabled" : ""}>买3</button>
          <button class="ink-btn tiny" data-sell="${itemId}" data-qty="1" ${owned < 1 ? "disabled" : ""}>卖1</button>
          ${owned >= 2 ? `<button class="ink-btn tiny" data-sell="${itemId}" data-qty="${owned}">全卖</button>` : ""}
        </div>
      </div>`;
    }
    html += `</div>`;

    // Town Beast Gear Shop
    const gearsStock = xiyanBlackMarket ? [...new Set([...(lm.shopGears || []), "water_bead", "pine_pouch", "moon_bell"])] : (lm.shopGears || []);
    if (gearsStock.length) {
      html += `<div class="panel-card">
        <div class="section-title"><span>💎 灵饰铺</span>${xiyanBlackMarket ? `<span class="gold-text" style="font-size:11px;">✦ 黑市特供</span>` : ""}</div>
        <div class="grid-2">`;
      for (const gid of gearsStock) {
        const g = D.GEARS[gid];
        if (!g) continue;
        html += `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <strong>${ico(gid, 19)}${esc(g.name)}</strong>
            <div class="muted">${esc(g.desc)}</div>
          </div>
          <button class="ink-btn gold small" data-buy-gear="${gid}" ${state.stones < g.price ? "disabled" : ""}>购买 ${g.price}石</button>
        </div>`;
      }
      html += `</div></div>`;
    }

    // Town Skill Book & Dao Manual Pavilion (秘籍书阁 — 全 20 本构筑秘籍分布于五域!)
    if (V2 && !isCaravan && expDef) {
      const stock = V2.TOWN_PAVILION_STOCK?.[lm.id] || { books: [expDef.rewardBook], manuals: [expDef.rewardManual] };
      const booksList = (stock.books || []).map((id) => V2.BEAST_BOOKS[id]).filter(Boolean);
      const manualsList = (stock.manuals || []).map((id) => V2.DAO_MANUALS[id]).filter(Boolean);
      html += `<div class="panel-card">
        <div class="section-title"><span>📖 秘籍书阁（本域特供）</span><span class="muted">全五域共 20 本功法兽诀 · 亦可由秘境/主线获取</span></div>
        <div class="grid-2">
          ${booksList.map((bk) => `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong>${ico(bk.icon, 16)}${esc(bk.name)}</strong> <span class="price-tag hot">兽诀打书</span>
              <div class="muted" style="font-size:11px;">${esc(bk.desc)}</div>
            </div>
            <button class="ink-btn gold tiny" data-buy-book="${bk.id}" ${state.stones < bk.price ? "disabled" : ""}>购 ${bk.price}石</button>
          </div>`).join("")}
          ${manualsList.map((mn) => {
            const ownedMn = (state.ownedManuals || []).includes(mn.id);
            return `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <strong>${ico(mn.icon, 16)}${esc(mn.name)}</strong> <span class="price-tag cheap">${esc(mn.tag)}</span>
                <div class="muted" style="font-size:11px;">${esc(mn.desc)}</div>
              </div>
              ${ownedMn
                ? `<span class="jade-text" style="font-size:11px;">✓已习得</span>`
                : `<button class="ink-btn gold tiny" data-buy-manual="${mn.id}" ${state.stones < mn.price ? "disabled" : ""}>购 ${mn.price}石</button>`}
            </div>`;
          }).join("")}
        </div>
      </div>`;
    }

    // Local Town Bounties
    const localBounties = D.BOUNTIES.filter((b) => b.town === lm.id);
    if (localBounties.length) {
      html += `<div class="panel-card">
        <div class="section-title"><span>📜 本地悬赏榜</span></div>
        <div class="grid-2">${localBounties.map(renderBountyCardHtml).join("")}</div>
      </div>`;
    }

    el("townBody").innerHTML = html;
    if (townBodyEl) townBodyEl.scrollTop = prevScroll;
  }

  // ==================== MAIN RAISING / SANCTUARY / ALCHEMY / BOUNTIES DRAWER ====================
  function openDrawer(tab) {
    const switched = openDrawerTab !== tab;
    openDrawerTab = tab;
    pauseForModal();
    el("drawerModal").classList.remove("hidden");
    el("drawerModal").setAttribute("aria-hidden", "false");
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.drawer === tab);
    });
    renderDrawerBody(switched);
    AudioFX.play("step");
  }

  function closeDrawer() {
    openDrawerTab = null;
    el("drawerModal").classList.add("hidden");
    el("drawerModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
    refreshHud();
  }

  function renderDrawerBody(resetScroll = false) {
    if (!openDrawerTab) return;
    const bodyEl = el("drawerBody");
    const prevScroll = resetScroll ? 0 : (bodyEl?.scrollTop || 0);
    if (openDrawerTab === "beasts") renderBeastsTab();
    else if (openDrawerTab === "sanctuary") renderSanctuaryTab();
    else if (openDrawerTab === "alchemy") renderAlchemyTab();
    else if (openDrawerTab === "bounties") renderBountiesTab();
    if (bodyEl) bodyEl.scrollTop = prevScroll;
  }

  function renderBeastsTab() {
    const realm = Sim.getRealm(state);
    if (!state.beasts.some((b) => b.uid === selectedBeastUid)) {
      selectedBeastUid = state.beasts[0]?.uid || null;
    }
    const sel = state.beasts.find((b) => b.uid === selectedBeastUid) || state.beasts[0];

    let leftHtml = `<div class="beast-roster-list">
      <div class="muted" style="margin-bottom:4px;">出战阵型：<strong>${state.activeUids.length}/${realm.maxActive}</strong> · 收录 <strong>${state.beasts.length}/${realm.maxRoster}</strong></div>`;

    for (const b of state.beasts) {
      Sim.ensureBeastSchema(b);
      const active = state.activeUids.includes(b.uid);
      const nextReady = Sim.readyEvolution(b, state);
      const tInfo = Sim.getTierInfo(b.tier);
      const st = Sim.effectiveStats(b);
      const thumbSrc = ART_MAP[b.art] || ART_MAP.shop;
      leftHtml += `<button class="roster-item ${b.uid === sel?.uid ? "is-selected" : ""}" data-select-beast="${b.uid}">
        <img class="roster-thumb ${b.tier >= 10 ? "is-saint" : ""}" src="${thumbSrc}" ${artPosStyle(b.art)} alt="">
        <div class="roster-meta">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.name)}</strong>
            <span class="tier-badge ${b.tier >= 10 ? "is-saint" : b.tier >= 7 ? "is-high" : ""}">${b.tier >= 10 ? "✦圣阶" : esc(tInfo.short)}</span>
          </div>
          <div class="muted" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Lv.${b.level} · 血 ${Math.ceil(b.hp)}/${st.maxHp}</div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            ${active ? `<span class="price-tag cheap" style="margin-left:0;">出战</span>` : `<span class="price-tag" style="margin-left:0;">静养</span>`}
            ${nextReady ? `<span class="price-tag hot" style="margin-left:0;">✦可升${esc(nextReady.short)}</span>` : ""}
          </div>
        </div>
      </button>`;
    }
    leftHtml += `</div>`;

    let rightHtml = "";
    if (sel) {
      Sim.ensureBeastSchema(sel);
      const sp = D.SPECIES[sel.speciesId];
      const tal = D.TALENTS?.[sel.talentId] || D.TALENTS?.common;
      const st = Sim.effectiveStats(sel);
      const active = state.activeUids.includes(sel.uid);
      const curTier = Sim.getTierInfo(sel.tier);
      const nextTier = Sim.getNextTierInfo(sel);
      const expPct = Math.min(100, Math.round((sel.exp / Math.max(1, sel.expReq)) * 100));
      const artSrc = ART_MAP[sel.art] || ART_MAP.shop;

      // Feedable items currently owned
      const feedables = Object.keys(state.items).filter((id) => {
        const it = D.ITEMS[id];
        return it && state.items[id] > 0 && (it.exp > 0 || id === "heaven_pill");
      });

      // Bloodline traits acquired via special evolutions
      const traitNames = { water: "玄冰寒脉", thunder: "紫霄劫雷脉", wood: "青木长生脉", earth: "镇岳玄岩脉", fire: "纯阳烈罡脉", saint: "混沌无极圣脉" };
      const traitEntries = Object.entries(sel.traits || {}).filter(([, rk]) => rk > 0);

      // 10-tier ladder HTML (with Realm cap indicator!)
      const ladderHtml = `<div class="tier-ladder">
        ${D.BEAST_TIERS.map((t) => {
          const rObj = D.REALMS[t.reqRealm || 1];
          const cls = [
            "tier-node",
            t.tier === 10 ? "is-saint-node" : "",
            t.tier < sel.tier ? "is-done" : "",
            t.tier === sel.tier ? "is-current" : "",
            nextTier && t.tier === nextTier.tier && sel.level >= nextTier.reqLv && (state.realm || 0) >= (nextTier.reqRealm || 1) ? "is-next-ready" : ""
          ].filter(Boolean).join(" ");
          return `<div class="${cls}" title="${esc(t.title)}：需 Lv.${t.reqLv} · 修士【${esc(rObj?.name || "")}】">
            <strong>${t.tier === 10 ? "✦圣阶" : esc(t.short)}</strong>
            <span>Lv.${t.reqLv}</span>
          </div>`;
        }).join("")}
      </div>`;

      // Interactive Dual-Track Evolution Console (Compact Scannable Layout!)
      let evoConsoleHtml = "";
      if (!nextTier) {
        evoConsoleHtml = `<div class="evo-preview-box">
          <div class="gold-text" style="font-size:14px;font-family:var(--serif);font-weight:700;">✦ 已臻【圣阶·万兽圣尊】之巅</div>
        </div>`;
      } else {
        const plan = Sim.previewEvolution(sel, selectedEvoCatalyst || null);
        const lvMet = sel.level >= nextTier.reqLv;
        const reqRealmObj = D.REALMS[nextTier.reqRealm || 1] || D.REALMS[1];
        const realmMet = (state.realm || 0) >= (nextTier.reqRealm || 1);
        const matMet = !plan.isSpecial || (state.items[plan.catalyst.itemId] || 0) >= plan.costQty;
        const canEvolveNow = lvMet && realmMet && matMet;

        const optsHtml = `
          <button class="evo-opt ${!selectedEvoCatalyst ? "is-picked" : ""}" data-pick-evo="">
            <div class="evo-opt-head">
              <strong>🕊 正常进化</strong>
              <span class="jade-text">免材</span>
            </div>
            <div class="muted">自然升阶 ${esc(nextTier.short)}</div>
          </button>
          ${D.SPECIAL_CATALYSTS.map((cat) => {
            const qty = Sim.catalystCost(cat, nextTier.tier);
            const own = state.items[cat.itemId] || 0;
            const ok = own >= qty;
            const picked = selectedEvoCatalyst === cat.id;
            return `<button class="evo-opt ${picked ? "is-picked" : ""} ${ok ? "" : "is-lacking"}" data-pick-evo="${cat.id}" title="${esc(cat.desc)}">
              <div class="evo-opt-head">
                <strong style="white-space:nowrap;">${ico("trait_" + cat.traitId, 15)}${esc(cat.traitName)}</strong>
                <span class="${ok ? "gold-text" : "muted"}" style="white-space:nowrap;font-size:11px;">${ico(cat.itemId, 13)}${esc(D.ITEMS[cat.itemId].name)} ${own}/${qty}</span>
              </div>
              <div class="muted">${esc(cat.prefix)}异脉</div>
            </button>`;
          }).join("")}
        `;

        evoConsoleHtml = `
          <div class="muted" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>${esc(curTier.short)} → <strong class="gold-text">${esc(nextTier.title)}</strong>（Lv.${sel.level}/${nextTier.reqLv} ${lvMet ? "✓" : ""} · ${esc(reqRealmObj.name)}${realmMet ? "✓" : "🔒"}）</span>
            ${!realmMet ? `<button class="ink-btn gold tiny" data-jump-sanctuary="1">🔥 去破境</button>` : ""}
          </div>
          <div class="evo-mode-grid">${optsHtml}</div>
          <div class="evo-preview-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <span class="gold-text" style="font-family:var(--serif);font-size:15px;">[${esc(nextTier.short)}] ${esc(plan.newName)}</span>
                ${plan.willSwitchArt ? `<span class="price-tag hot">✦新立绘</span>` : ""}
              </div>
              <span class="${plan.isSpecial ? "gold-text" : "jade-text"}" style="font-size:12px;">
                ${plan.isSpecial ? esc(D.ITEMS[plan.catalyst.itemId].name) + " ×" + plan.costQty : "免材料"}
              </span>
            </div>
            <div class="stat-pills" style="margin:2px 0;">
              <span class="stat-pill">血 <strong>${plan.newMaxHp}</strong> <span class="jade-text">(+${plan.deltaHp})</span></span>
              <span class="stat-pill">攻 <strong>${plan.newAtk}</strong> <span class="jade-text">(+${plan.deltaAtk})</span></span>
              <span class="stat-pill">速 <strong>${plan.newSpeed}×</strong> <span class="jade-text">(+${plan.deltaSpd})</span></span>
            </div>
            ${plan.skillPreview ? `<div class="gold-text" style="font-size:12px;">✦ 绝技：「${esc(plan.skillPreview.name)}」(${plan.skillPreview.mult}×)</div>` : ""}
            <button class="ink-btn ${canEvolveNow ? (plan.isSpecial || nextTier.tier >= 10 ? "gold" : "primary") : ""}" style="width:100%;padding:9px;font-size:13px;" data-evolve-beast="${sel.uid}" data-evolve-cat="${esc(selectedEvoCatalyst)}" ${canEvolveNow ? "" : "disabled"}>
              ${!realmMet
                ? `🔒 需突破【${esc(reqRealmObj.name)}】解锁${esc(nextTier.short)}`
                : !lvMet
                  ? `需 Lv.${nextTier.reqLv}（差 ${nextTier.reqLv - sel.level} 级）`
                  : !matMet
                    ? `缺「${esc(D.ITEMS[plan.catalyst.itemId].name)}」×${plan.costQty}（可改选正常进化）`
                    : nextTier.tier >= 10
                      ? `⚡ 引九霄天劫 · 渡劫登圣！`
                      : plan.isSpecial
                        ? `✦ 特殊进化 → ${esc(nextTier.short)}`
                        : `✦ 正常进化 → ${esc(nextTier.short)}`}
            </button>
          </div>
        `;
      }

      rightHtml = `<div style="display:flex;flex-direction:column;gap:10px;">
        <div class="panel-card beast-hero">
          <img class="beast-art ${sel.tier >= 10 ? "is-saint" : ""}" src="${artSrc}" ${artPosStyle(sel.art)} alt="${esc(sel.name)}">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <h3 style="margin:0;font-family:var(--serif);font-size:19px;">
                  <span class="tier-badge ${sel.tier >= 10 ? "is-saint" : sel.tier >= 7 ? "is-high" : ""}">${esc(curTier.short)}</span>
                  ${esc(sel.name)} <span class="gold-text">Lv.${sel.level}</span>
                </h3>
                <div class="muted" style="margin-top:3px;font-size:11px;">
                  ${esc(sel.mark)} · ${ico("elem_" + sel.elem, 13)}${ELEM_LABEL[sel.elem] || sel.elem}
                  ${tal ? ` · <span class="${tal.rarity >= 3 ? "gold-text" : "jade-text"}" title="${esc(tal.desc)}">${esc(tal.name)}</span>` : ""}
                  ${sel.saintEpithet ? ` · <strong class="gold-text">👑 ${esc(sel.saintEpithet)}</strong>` : ""}
                </div>
              </div>
              <button class="ink-btn small ${active ? "active-toggle" : "primary"}" data-toggle-active="${sel.uid}">
                ${active ? "✓ 出战中" : "+ 出战"}
              </button>
            </div>
            <div class="stat-pills">
              <span class="stat-pill">血 <strong>${Math.ceil(sel.hp)}/${st.maxHp}</strong></span>
              <span class="stat-pill">攻 <strong>${st.atk}</strong></span>
              <span class="stat-pill">速 <strong>${st.speed}×</strong></span>
              <span class="stat-pill">亲 <strong>${sel.bond}</strong></span>
            </div>
            ${traitEntries.length ? `<div class="chip-row" style="margin:3px 0 5px;">${traitEntries.map(([tid, rk]) => `<span class="price-tag hot">${ico("trait_" + tid, 12)}${esc(traitNames[tid] || tid)}${rk}</span>`).join("")}</div>` : ""}
            <div class="muted" style="font-size:11px;">经验 ${Math.floor(sel.exp)}/${sel.expReq} (${expPct}%) · 喜食：${sp.fav.map((fid) => D.ITEMS[fid]?.name).join("、")}</div>
            <div class="bar-wrap"><div class="bar-fill gold" style="width:${expPct}%"></div></div>
          </div>
        </div>

        <div class="panel-card">
          <div class="section-title"><span>🍖 投喂</span></div>
          ${feedables.length ? `<div class="chip-row">${feedables.map((id) => {
            const it = D.ITEMS[id];
            const qty = state.items[id];
            const fav = sp.fav.includes(id);
            return `<button class="ink-btn ${fav || id === "spirit_pill" || id === "grand_pill" || id === "heaven_pill" ? "gold" : "small"}" data-feed-beast="${sel.uid}" data-feed-item="${id}">
              ${ico(id, 15)}${esc(it.name)}×${qty}${fav ? " ★" : ""}
            </button>${qty >= 2 ? `<button class="ink-btn tiny" data-batch-beast="${sel.uid}" data-batch-item="${id}" title="连喂至多5份，达升阶等级自动停">连喂</button>` : ""}`;
          }).join("")}</div>` : `<div class="muted">暂无口粮，可去集市购买鲜鱼。</div>`}
        </div>

        <div class="panel-card">
          <div class="section-title"><span>✦ 出战阵法</span></div>
          ${(() => {
            const activeForms = Sim.computeFormations(state);
            return activeForms.length
              ? `<div class="chip-row">${activeForms.map((f) => `<span class="stat-pill gold-text" title="${esc(f.desc)}">${ico(f.id, 15)}<strong>${esc(f.name)}</strong></span>`).join("")}</div>`
              : `<div class="muted">多宠同阵或跨系特殊进化可激活实战阵法。</div>`;
          })()}
        </div>

        <div class="panel-card">
          <div class="section-title">
            <span>✦ 进化坛（一阶 → 圣阶）</span>
            <span class="muted">免材正常 / 择材特殊</span>
          </div>
          ${ladderHtml}
          ${evoConsoleHtml}
          ${sel.evoHistory?.length ? `<div class="evo-history-row"><span class="muted" style="align-self:center;">履历：</span>${sel.evoHistory.map((h) => `<span class="evo-hist-chip ${h.mode === "special" ? "is-special" : ""}">${esc(h.tierLabel)}·${h.mode === "special" ? esc(h.itemName) : "正常"}</span>`).join("")}</div>` : ""}
        </div>

        <div class="panel-card">
          <div class="section-title"><span>💎 灵饰与招式</span></div>
          <div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--ink-line);">
            ${(() => {
              if (!sel.gearId) {
                return `<div class="muted">未佩戴灵饰</div>`;
              }
              const gObj = D.GEARS[sel.gearId];
              const gRank = sel.gearRank || 1;
              const gGrade = D.GEAR_GRADES?.[gRank - 1] || { name: "凡品", mult: 1 };
              const nextGrade = D.GEAR_GRADES?.[gRank];
              const afObj = sel.gearAffix ? D.GEAR_AFFIXES?.find((a) => a.id === sel.gearAffix) : null;
              const hasRock = (state.items.rock_core || 0) > 0;
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div>
                    <span class="tier-badge ${gRank >= 5 ? "is-saint" : gRank >= 3 ? "is-high" : ""}">${esc(gGrade.name)}</span>
                    <strong class="gold-text">${ico(sel.gearId, 17)}${esc(gObj.name)}</strong>
                    <span class="muted">×${gGrade.mult}</span>
                    ${afObj ? `<span class="price-tag hot" title="${esc(afObj.desc)}">✦ ${esc(afObj.name)}</span>` : ""}
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    ${nextGrade
                      ? `<button class="ink-btn gold tiny" data-upg-gear="${sel.uid}" ${state.stones < nextGrade.costStones ? "disabled" : ""}>🔥 升${esc(nextGrade.name)}(${nextGrade.costStones}石)</button>`
                      : `<span class="gold-text" style="font-size:11px;">✦圣品</span>`}
                    <button class="ink-btn primary tiny" data-reforge-gear="${sel.uid}" ${!hasRock && state.stones < 35 ? "disabled" : ""}>✦ 洗词条(${hasRock ? "岩心×1" : "35石"})</button>
                    <button class="ink-btn tiny" data-unequip="${sel.uid}">卸下</button>
                  </div>
                </div>
              `;
            })()}
            ${state.gears.length ? `<div class="chip-row">${state.gears.map((gid) => `<button class="ink-btn tiny" data-equip-beast="${sel.uid}" data-equip-gear="${gid}">${ico(gid, 14)}配 ${esc(D.GEARS[gid].name)}</button>`).join("")}</div>` : ""}
          </div>
          ${V2 ? (() => {
            V2.ensureV2State(state);
            const curBooks = sel.books || [];
            const availBooks = Object.entries(state.ownedBooks || {}).filter(([, q]) => q > 0);
            return `<div style="margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--ink-line);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:12px;">📖 兽诀打书（${curBooks.length}/2）</strong>
                <span class="muted" style="font-size:11px;">打书可习得专属灵力绝技与元素异常被动</span>
              </div>
              ${curBooks.length
                ? `<div class="chip-row" style="margin-top:5px;">${curBooks.map((bid) => {
                    const bk = V2.BEAST_BOOKS[bid];
                    return bk ? `<span class="stat-pill gold-text" title="${esc(bk.desc)}">${ico(bk.icon, 14)}<strong>${esc(bk.name)}</strong> · ${esc(bk.short)}</span>` : "";
                  }).join("")}</div>`
                : `<div class="muted" style="margin-top:4px;font-size:11px;">尚未铭刻兽诀（推进主线、古迹秘境或书阁购得）</div>`}
              ${availBooks.length
                ? `<div class="chip-row" style="margin-top:6px;">${availBooks.map(([bid, q]) => {
                    const bk = V2.BEAST_BOOKS[bid];
                    return bk ? `<button class="ink-btn gold tiny" data-imprint-beast="${sel.uid}" data-imprint-book="${bid}" title="${esc(bk.desc)}">${ico(bk.icon, 13)}打书 ${esc(bk.name)}×${q}</button>` : "";
                  }).join("")}</div>`
                : ""}
            </div>`;
          })() : ""}
          <div class="grid-2">
            ${sel.skills.map((sk) => {
              const lv = sel.skillLevels[sk.id] || 1;
              const cost = lv * 22;
              return `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <div>
                  <strong>${esc(sk.name)}</strong> <span class="gold-text">${lv}重</span> <span class="muted">${sk.mult}×</span>
                  <div class="muted" style="font-size:11px;">${esc(sk.desc)}</div>
                </div>
                ${lv < 5
                  ? `<button class="ink-btn tiny" data-upg-beast="${sel.uid}" data-upg-skill="${sk.id}" ${state.stones < cost ? "disabled" : ""}>升(${cost}石)</button>`
                  : `<span class="jade-text" style="font-size:11px;">满重</span>`}
              </div>`;
            }).join("")}
            ${sp.skills.filter((s) => (s.unlockLv || 1) > sel.level).map((s) => `<div class="panel-card muted">🔒 Lv.${s.unlockLv} 解锁「${esc(s.name)}」</div>`).join("")}
          </div>
        </div>
      </div>`;
    }

    el("drawerBody").innerHTML = `<div class="beasts-layout">${leftHtml}${rightHtml}</div>`;
  }

  function renderSanctuaryTab() {
    const realm = Sim.getRealm(state);
    const nextRealm = D.REALMS[state.realm + 1];
    const qiPct = nextRealm ? Math.min(100, Math.round((state.qi / realm.qiReq) * 100)) : 100;
    const stoneReq = realm.stoneReq || 0;
    const qiOk = !!nextRealm && state.qi >= realm.qiReq;
    const stoneOk = !nextRealm || state.stones >= stoneReq;
    const canBreak = qiOk && stoneOk;
    const nextUnlockDom = nextRealm && nextRealm.unlockDomain && nextRealm.unlockDomain !== realm.unlockDomain
      ? D.DOMAINS.find((d) => d.id === nextRealm.unlockDomain)
      : null;
    const curTierCap = D.BEAST_TIERS[(realm.maxBeastTier || 3) - 1]?.short || "三阶";
    const nextTierCap = nextRealm ? (D.BEAST_TIERS[(nextRealm.maxBeastTier || 3) - 1]?.short || "圣阶") : "圣阶";

    const plantableIds = ["dry_grass", "cold_algae", "herb_dew", "thunder_sand", "rock_core"].filter((id) => (state.items[id] || 0) > 0);
    const egg = state.sanctuary.egg;
    const eggPct = egg ? Math.min(100, Math.round((egg.progress / egg.maxProgress) * 100)) : 0;

    el("drawerBody").innerHTML = `
      <div class="panel-card">
        <div class="section-title">
          <span>🔥 <strong class="gold-text">${esc(realm.name)}</strong> <span class="price-tag cheap">${Sim.unlockedDomainCount(state) >= 5 ? "五域全开" : "已辟" + Sim.unlockedDomainCount(state) + "域"}</span></span>
          <span class="muted">出战${realm.maxActive} · 空间${realm.maxRoster} · 兽限${esc(curTierCap)} · 血${realm.hp} 攻${realm.atk}</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;">
          <span>真元 <strong class="${qiOk ? "jade-text" : ""}">${Math.floor(state.qi)}</strong>/${nextRealm ? realm.qiReq : "满"}${nextRealm && stoneReq > 0 ? ` · 灵石 <strong class="${stoneOk ? "jade-text" : "gold-text"}">${state.stones}</strong>/${stoneReq}` : ""}</span>
          <span class="muted">${nextRealm ? "下境：" + esc(nextRealm.name) + " (兽限→" + esc(nextTierCap) + ")" : "化神圆满 · 全队+15%"}</span>
        </div>
        <div class="bar-wrap"><div class="bar-fill gold" style="width:${qiPct}%"></div></div>
        ${nextUnlockDom ? `<div class="muted" style="margin-top:6px;font-size:12px;"><strong class="gold-text">🗺 破境开疆：</strong>解锁未知新域 (Lv.${nextUnlockDom.lvMin}~${nextUnlockDom.lvMax}) · 兽阶上限→${esc(nextTierCap)}</div>` : ""}
        <div class="chip-row" style="margin-top:10px;">
          ${nextRealm ? `<button class="ink-btn ${canBreak ? "gold" : ""}" data-act="breakthrough" ${canBreak ? "" : "disabled"}>✦ 突破【${esc(nextRealm.name)}】${stoneReq > 0 ? ` (${stoneReq}石)` : ""}</button>` : ""}
          <button class="ink-btn" data-act="toggle_meditate">${state.meditating ? "✓ 停止打坐" : state.partnerNpcId ? "💑 双修打坐2.2×" : "⚡ 打坐修炼"}</button>
          <button class="ink-btn gold" data-act="open_rift">🌀 肉鸽灵隙(${state.riftClears || 0})</button>
          <button class="ink-btn primary" data-act="open_auction">🔨 拍卖赌石</button>
          ${(state.items.break_elixir || 0) > 0 ? `<button class="ink-btn primary" data-elixir="break_elixir">${ico("break_elixir", 15)}固元丹×${state.items.break_elixir} (+95元)</button>` : ""}
          ${(state.items.heaven_pill || 0) > 0 ? `<button class="ink-btn gold" data-elixir="heaven_pill">${ico("heaven_pill", 15)}洗髓丹×${state.items.heaven_pill} (+240元)</button>` : ""}
        </div>
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--ink-line);">
          <div class="muted" style="margin-bottom:5px;">⚔ 心法流派</div>
          <div class="grid-2">
            ${(D.STANCES || []).map((stObj) => {
              const on = (state.stance || "beast_lord") === stObj.id;
              return `<button class="evo-opt ${on ? "is-picked" : ""}" data-stance="${stObj.id}">
                <div class="evo-opt-head"><strong>${on ? "✦ " : ""}${esc(stObj.name)}</strong><span class="${on ? "gold-text" : "muted"}">${on ? "修习中" : "切换"}</span></div>
                <div class="muted">${esc(stObj.desc)}</div>
              </button>`;
            }).join("")}
          </div>
        </div>
        ${V2 ? (() => {
          V2.ensureV2State(state);
          const ownedM = state.ownedManuals || [];
          const eqM = state.equippedManuals || [];
          return `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--ink-line);">
            <div class="muted" style="margin-bottom:5px;">📜 本命功法（已运功 ${eqM.length}/2 · 塑造战斗流派）</div>
            ${ownedM.length
              ? `<div class="grid-2">${ownedM.map((mid) => {
                  const m = V2.DAO_MANUALS[mid];
                  if (!m) return "";
                  const on = eqM.includes(mid);
                  return `<button class="evo-opt ${on ? "is-picked" : ""}" data-toggle-manual="${mid}">
                    <div class="evo-opt-head"><strong>${ico(m.icon, 15)}${esc(m.name)}</strong><span class="${on ? "gold-text" : "muted"}">${on ? "运功中" : "装备"}</span></div>
                    <div class="muted" style="font-size:11px;">${esc(m.desc)}</div>
                  </button>`;
                }).join("")}</div>`
              : `<div class="muted" style="font-size:11px;">尚未习得本命功法——推进《渡春志》主线、通关古迹秘境、夺冠御兽大比或在城镇书阁购得！</div>`}
          </div>`;
        })() : ""}
      </div>

      <div class="panel-card">
        <div class="section-title">
          <span>🥚 孵卵与血脉繁育</span>
          <span class="muted">打坐双倍速</span>
        </div>
        ${egg ? `
          <div>孵化中${egg.bred ? "（" + esc(D.TALENTS?.[egg.talentId]?.name || "") + "）" : ""} <strong>${eggPct}%</strong></div>
          <div class="bar-wrap"><div class="bar-fill jade" style="width:${eggPct}%"></div></div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="muted">温槽空闲</span>
            <button class="ink-btn primary small" data-act="place_egg" ${(state.items.mystery_egg || 0) > 0 ? "" : "disabled"}>${ico("mystery_egg", 15)}孵裂纹兽卵(${state.items.mystery_egg || 0})</button>
          </div>
          ${state.beasts.length >= 2 ? `
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--ink-line);display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <select id="selBreedA" class="ink-select" style="max-width:190px;">
                ${state.beasts.map((b, i) => `<option value="${b.uid}" ${i === 0 ? "selected" : ""}>[${Sim.getTierInfo(b.tier).short}] ${esc(b.name)} Lv.${b.level}</option>`).join("")}
              </select>
              <span class="muted">+</span>
              <select id="selBreedB" class="ink-select" style="max-width:190px;">
                ${state.beasts.map((b, i) => `<option value="${b.uid}" ${i === 1 ? "selected" : ""}>[${Sim.getTierInfo(b.tier).short}] ${esc(b.name)} Lv.${b.level}</option>`).join("")}
              </select>
              <button class="ink-btn gold small" data-act="breed_beasts">🧬 繁育(25石)</button>
            </div>
          ` : ""}
        `}
      </div>

      <div class="panel-card">
        <div class="section-title">
          <span>🌱 灵田（${esc(state.sanctuary.soilName)}）</span>
          ${state.sanctuary.plots.filter((p) => p && p.ready).length >= 2 ? `<button class="ink-btn gold tiny" data-act="harvest_all">🌱 全部采收</button>` : ""}
        </div>
        <div class="chip-row" style="margin-bottom:8px;">
          ${SOILS.map((s) => `<button class="ink-btn tiny ${state.sanctuary.soil === s.id ? "active-toggle" : ""}" data-soil="${s.id}" title="${esc(s.desc)}">${esc(s.name)}</button>`).join("")}
        </div>
        <div class="grid-3">
          ${state.sanctuary.plots.map((pl, idx) => {
            if (pl) {
              const it = D.ITEMS[pl.itemId];
              const pct = Math.min(100, Math.round((pl.progress / pl.durationHours) * 100));
              return `<div class="panel-card">
                <div style="display:flex;justify-content:space-between;">
                  <strong>${ico(pl.itemId, 16)}田${idx + 1} · ${esc(it.name)}</strong>
                  <span class="${pl.ready ? "jade-text" : "muted"}">${pl.ready ? "熟!" : pct + "%"}</span>
                </div>
                <div class="bar-wrap"><div class="bar-fill ${pl.ready ? "jade" : "water"}" style="width:${pct}%"></div></div>
                ${pl.ready ? `<button class="ink-btn gold small" style="width:100%;margin-top:8px;" data-harvest="${idx}">🌱 采收</button>` : ""}
              </div>`;
            }
            return `<div class="panel-card">
              <strong>田${idx + 1} · 空</strong>
              ${plantableIds.length
                ? `<div class="chip-row" style="margin-top:6px;">${plantableIds.map((pid) => `<button class="ink-btn tiny" data-plant-idx="${idx}" data-plant-item="${pid}">${ico(pid, 13)}${esc(D.ITEMS[pid].name)}</button>`).join("")}</div>`
                : `<div class="muted" style="margin-top:4px;">无灵材可种</div>`}
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="panel-card">
        <div class="section-title">
          <span>🏡 灵兽驻守（自动化）</span>
        </div>
        ${(() => {
          const idleBeasts = state.beasts.filter((b) => !state.activeUids.includes(b.uid));
          const workers = state.sanctuary.workers || {};
          const timers = state.sanctuary.workTimers || { alchemy: 0, patrol: 0 };
          return `<div class="grid-2">${(D.WORKER_POSTS || []).map((post) => {
            const curUid = workers[post.id] || "";
            const curB = curUid ? state.beasts.find((x) => x.uid === curUid) : null;
            const matched = curB && post.favElems.includes(curB.elem);
            const prog = post.id === "alchemy" ? Math.min(100, Math.round((timers.alchemy / 8) * 100))
              : post.id === "patrol" ? Math.min(100, Math.round((timers.patrol / 6) * 100)) : null;
            return `<div class="panel-card" style="${curB ? "border-color:rgba(168,212,180,0.48);" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${esc(post.name)}</strong>
                ${curB ? `<span class="${matched ? "gold-text" : "jade-text"}" style="font-size:11px;">${matched ? "✦契合" : "运转"}</span>` : `<span class="muted">空</span>`}
              </div>
              <div class="muted" style="margin:3px 0 6px;font-size:11px;">${esc(post.desc)}</div>
              ${prog !== null && curB ? `<div class="bar-wrap" style="margin-bottom:6px;"><div class="bar-fill gold" style="width:${prog}%"></div></div>` : ""}
              <select class="ink-select" style="width:100%;" data-worker-post="${post.id}">
                <option value="">— 空闲 —</option>
                ${idleBeasts.map((b) => `<option value="${b.uid}" ${b.uid === curUid ? "selected" : ""}>[${Sim.getTierInfo(b.tier).short}] ${esc(b.name)} (${ELEM_LABEL[b.elem] || b.elem}${post.favElems.includes(b.elem) ? "★" : ""})</option>`).join("")}
              </select>
            </div>`;
          }).join("")}</div>` + (idleBeasts.length === 0 ? `<div class="muted" style="margin-top:6px;">暂无休养灵兽可派驻。</div>` : "");
        })()}
      </div>

      ${V2 ? (() => {
        V2.ensureV2State(state);
        const curDiff = state.difficulty || "normal";
        const slots = V2.listSaveSlots();
        return `<div class="panel-card">
          <div class="section-title"><span>⚙ 道途难度与三槽存档</span><span class="muted">当前：${esc(V2.DIFFICULTIES[curDiff]?.name || "寻常修途")} · 槽位${state.saveSlot || 1}</span></div>
          <div class="grid-2" style="margin-bottom:10px;">
            ${Object.values(V2.DIFFICULTIES).map((df) => {
              const on = curDiff === df.id;
              return `<button class="evo-opt ${on ? "is-picked" : ""}" data-set-diff="${df.id}">
                <div class="evo-opt-head"><strong>${on ? "✦ " : ""}${esc(df.name)}</strong><span class="${on ? "gold-text" : "muted"}">${esc(df.badge)}</span></div>
                <div class="muted" style="font-size:11px;">${esc(df.desc)}</div>
              </button>`;
            }).join("")}
          </div>
          <div class="grid-3">
            ${slots.map((sl) => `<div class="panel-card" style="padding:8px;${(state.saveSlot || 1) === sl.slot ? "border-color:var(--gold-ink);" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>存档槽 ${sl.slot}</strong>
                <span class="muted" style="font-size:10px;">${sl.empty ? "空槽" : esc(sl.savedAt)}</span>
              </div>
              <div class="muted" style="font-size:11px;margin:4px 0 7px;">
                ${sl.empty ? "尚无存盘记录" : `${esc(sl.originName)} · ${esc(sl.realmName)} · ${sl.beastCount}兽 · 拓图${sl.explorePct}%${sl.difficulty === "hard" ? " [险途]" : ""}`}
              </div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">
                <button class="ink-btn tiny primary" data-save-slot="${sl.slot}">存入</button>
                ${sl.empty ? "" : `<button class="ink-btn tiny gold" data-load-slot="${sl.slot}">读取</button>`}
                ${sl.empty ? "" : `<button class="ink-btn tiny danger" data-del-slot="${sl.slot}">清空</button>`}
              </div>
            </div>`).join("")}
          </div>
        </div>`;
      })() : ""}
    `;
  }

  function renderAlchemyTab() {
    const ownedItems = Object.entries(state.items).filter(([, q]) => q > 0);

    el("drawerBody").innerHTML = `
      <div class="panel-card">
        <div class="section-title"><span>⚗ 炼丹制符</span></div>
        <div class="grid-2">
          ${D.RECIPES.map((r, idx) => {
            const out = D.ITEMS[r.output];
            const [a, b] = r.inputs;
            const ca = state.items[a] || 0;
            const cb = state.items[b] || 0;
            const ok = ca >= 1 && cb >= 1;
            return `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <strong>${ico(r.output, 19)}${esc(out.name)}</strong> <span class="muted">×${state.items[r.output] || 0}</span>
                <div class="muted" style="font-size:11px;margin-top:2px;">${ico(a, 12)}${esc(D.ITEMS[a].name)}(${ca}/1) + ${ico(b, 12)}${esc(D.ITEMS[b].name)}(${cb}/1)</div>
              </div>
              <button class="ink-btn small ${ok ? "primary" : ""}" data-craft="${idx}" ${ok ? "" : "disabled"}>炼制</button>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="panel-card">
        <div class="section-title"><span>🎒 行囊</span><span class="muted">灵石 ${state.stones}</span></div>
        <div class="grid-3">
          ${ownedItems.length ? ownedItems.map(([id, qty]) => {
            const it = D.ITEMS[id];
            return `<div class="panel-card" title="${esc(it.desc)}">
              <div style="display:flex;justify-content:space-between;">
                <strong>${ico(id, 18)}${esc(it.name)}</strong>
                <span class="gold-text">×${qty}</span>
              </div>
              ${(id === "break_elixir" || id === "heaven_pill") ? `<button class="ink-btn tiny" style="margin-top:6px;" data-elixir="${id}">服用</button>` : ""}
            </div>`;
          }).join("") : `<div class="muted">行囊空空。</div>`}
        </div>
        ${state.gears.length ? `<div style="margin-top:10px;">
          <div class="muted" style="margin-bottom:5px;">未佩戴灵饰</div>
          <div class="chip-row">${state.gears.map((gid) => `<span class="stat-pill gold-text">${ico(gid, 15)}${esc(D.GEARS[gid].name)}</span>`).join("")}</div>
        </div>` : ""}
      </div>
    `;
  }

  function renderBountyCardHtml(b) {
    const done = !!state.completedBounties[b.id];
    let cur = 0;
    if (b.type === "item") cur = state.items[b.itemId] || 0;
    else if (b.type === "kill") cur = state.stats.kills;
    else if (b.type === "capture") cur = state.stats.captures;
    else if (b.type === "boss") cur = state.stats.bossDefeated ? 1 : 0;
    else if (b.type === "saint") cur = state.beasts.some((x) => (x.tier || 1) >= 10) ? 1 : 0;
    else if (b.type === "friend") cur = Object.values(state.npcAffinity || {}).filter((v) => v >= 60).length;
    else if (b.type === "workers") cur = Object.values(state.sanctuary.workers || {}).filter(Boolean).length;
    else if (b.type === "dex") cur = new Set(state.beasts.map((x) => x.speciesId)).size;
    else if (b.type === "tower5") cur = state.towerFloor || 0;
    const ready = !done && cur >= b.need;
    const townName = D.LANDMARKS.find((l) => l.id === b.town)?.name || "";
    return `<div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <div>
        <strong>${esc(b.title)}</strong> <span class="muted">· ${esc(townName)} (${Math.min(cur, b.need)}/${b.need})</span>
        <div class="muted" style="font-size:11px;margin-top:2px;">赏 ${b.rewardStones}石${b.rewardQi ? " +" + b.rewardQi + "元" : ""}${b.rewardItem ? " +" + ico(b.rewardItem, 13) + esc(D.ITEMS[b.rewardItem].name) : ""}${b.rewardGear ? " +" + ico(b.rewardGear, 13) + esc(D.GEARS[b.rewardGear].name) : ""}</div>
      </div>
      ${done
        ? `<span class="jade-text" style="font-size:11px;">✓已领</span>`
        : `<button class="ink-btn ${ready ? "gold" : "tiny"}" data-claim-bounty="${b.id}" ${ready ? "" : "disabled"}>${ready ? "✦ 领赏" : "进行中"}</button>`}
    </div>`;
  }

  function renderBountiesTab() {
    const ownedSpecies = new Set(state.beasts.map((b) => b.speciesId));
    const speciesList = Object.values(D.SPECIES);
    const visibleBounties = D.BOUNTIES.filter((b) => {
      const lm = D.LANDMARKS.find((l) => l.id === b.town);
      return !lm || Sim.isPointUnlocked(state, lm.x, lm.y);
    });
    const hiddenBountyCount = D.BOUNTIES.length - visibleBounties.length;
    const readyBounties = visibleBounties.filter((b) => {
      if (state.completedBounties[b.id]) return false;
      if (b.type === "item") return (state.items[b.itemId] || 0) >= b.need;
      if (b.type === "kill") return state.stats.kills >= b.need;
      if (b.type === "capture") return state.stats.captures >= b.need;
      if (b.type === "boss") return state.stats.bossDefeated;
      if (b.type === "saint") return state.beasts.some((x) => (x.tier || 1) >= 10);
      if (b.type === "friend") return Object.values(state.npcAffinity || {}).filter((v) => v >= 60).length >= b.need;
      if (b.type === "workers") return Object.values(state.sanctuary.workers || {}).filter(Boolean).length >= b.need;
      if (b.type === "dex") return new Set(state.beasts.map((x) => x.speciesId)).size >= b.need;
      if (b.type === "tower5") return (state.towerFloor || 0) >= b.need;
      return false;
    });

    el("drawerBody").innerHTML = `
      ${V2 ? (() => {
        V2.ensureV2State(state);
        const doneCh = Object.keys(state.story?.completed || {}).length;
        const km = state.story?.karma || { righteous: 0, free: 0, bold: 0 };
        const expPct = V2.getExplorationPct(state);
        const unreadLt = (state.letters || []).filter((l) => !l.claimed).length;
        return `<div class="panel-card" style="border-color:var(--gold-ink);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong class="gold-text">📖 渡春志 · 江湖档案</strong>
            <div class="muted" style="margin-top:3px;font-size:12px;">主线 ${doneCh}/${V2.STORY_CHAPTERS.length} 章 · 探索度 ${expPct}% · 大比夺魁 ${state.tournamentsWon || 0} 次 · 命格：侠义${km.righteous} / 逍遥${km.free} / 霸道${km.bold}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="ink-btn gold small" data-act="open_story">📖 主线剧情</button>
            <button class="ink-btn primary small" data-act="open_letters">✉ 飞剑传书${unreadLt > 0 ? "(" + unreadLt + ")" : ""}</button>
            <button class="ink-btn small" data-act="open_tournament">🏆 御兽大比</button>
          </div>
        </div>`;
      })() : ""}
      <div class="panel-card">
        <div class="section-title">
          <span>📜 悬赏榜 <span class="muted">${visibleBounties.filter((b) => state.completedBounties[b.id]).length}/${visibleBounties.length}</span></span>
          ${readyBounties.length >= 2 ? `<button class="ink-btn gold tiny" data-act="claim_all_bounties">✦ 一键领赏 (${readyBounties.length})</button>` : ""}
        </div>
        <div class="grid-2">${visibleBounties.map(renderBountyCardHtml).join("")}</div>
        ${hiddenBountyCount > 0 ? `<div class="muted" style="margin-top:6px;font-size:11px;">☁ 另有 ${hiddenBountyCount} 项悬赏藏于未辟新域</div>` : ""}
      </div>

      <div class="panel-card">
        <div class="section-title">
          <span>📖 异兽图鉴 <span class="muted">（点选可阅异兽志）</span></span>
          <span class="muted">${ownedSpecies.size}/${speciesList.length}</span>
        </div>
        ${(() => {
          const sp = selectedDexSpeciesId ? D.SPECIES[selectedDexSpeciesId] : null;
          if (!sp) return "";
          const has = ownedSpecies.has(sp.id);
          const lm = D.LANDMARKS.find((l) => l.spawnSpecies?.includes(sp.id));
          const habitat = lm && Sim.isPointUnlocked(state, lm.x, lm.y) ? lm.name : "未辟新域";
          const evoNames = (sp.evos || []).map((e) => e.name).join(" / ");
          return `<div class="dex-detail-box">
            <img class="dex-detail-img" src="${ART_MAP[sp.art] || ART_MAP.shop}" ${artPosStyle(sp.art)} alt="${esc(sp.name)}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <strong class="gold-text" style="font-family:var(--serif);font-size:17px;">${esc(sp.name)}</strong>
                  <span class="price-tag ${has ? "cheap" : ""}">${has ? "✓ 已收录" : "未收录"}</span>
                  <span class="muted" style="margin-left:6px;">${ico("elem_" + sp.elem, 14)}${ELEM_LABEL[sp.elem]} · 栖息：${esc(habitat)}</span>
                </div>
                <button class="ink-btn tiny" data-dex-species="${sp.id}">收起</button>
              </div>
              <div class="muted" style="margin-top:4px;font-size:12px;">印记：<strong style="color:var(--paper);">${esc(sp.mark)}</strong>${evoNames ? ` · 演化分支：<span class="gold-text">${esc(evoNames)}</span>` : ""}</div>
              <div class="stat-pills" style="margin:6px 0 4px;">
                <span class="stat-pill">初血 <strong>${sp.baseHp}</strong></span>
                <span class="stat-pill">初攻 <strong>${sp.baseAtk}</strong></span>
                <span class="stat-pill">初速 <strong>${sp.speed}×</strong></span>
                <span class="stat-pill">喜食 ${(sp.fav || []).map((fid) => ico(fid, 13) + esc(D.ITEMS[fid]?.name || fid)).join(" · ")}</span>
              </div>
            </div>
          </div>`;
        })()}
        <div class="grid-3">
          ${speciesList.map((sp) => {
            const has = ownedSpecies.has(sp.id);
            const picked = selectedDexSpeciesId === sp.id;
            const lm = D.LANDMARKS.find((l) => l.spawnSpecies?.includes(sp.id));
            const habitat = lm && Sim.isPointUnlocked(state, lm.x, lm.y) ? lm.name : "未辟新域";
            return `<button class="dex-card ${has ? "" : "unowned"} ${picked ? "is-picked" : ""}" data-dex-species="${sp.id}">
              <img class="dex-thumb" src="${ART_MAP[sp.art] || ART_MAP.shop}" ${artPosStyle(sp.art)} alt="${esc(sp.name)}">
              <div>
                <strong>${esc(sp.name)}</strong> <span class="muted">${ico("elem_" + sp.elem, 13)}${ELEM_LABEL[sp.elem]}</span>
                <div class="muted" style="font-size:11px;">${esc(habitat)}</div>
              </div>
            </button>`;
          }).join("")}
        </div>
      </div>

      <div class="panel-card" style="border-color:rgba(233,217,164,0.38);">
        <div class="section-title"><span>📣 九州传闻</span></div>
        <div style="display:flex;flex-direction:column;gap:5px;max-height:160px;overflow-y:auto;">
          ${(state.worldRumors?.length)
            ? state.worldRumors.map((r) => `<div class="saint-rumor-card"><span class="gold-text">[${esc(r.region)}]</span> ${esc(r.text)}</div>`).join("")
            : `<div class="muted">暂无传闻。</div>`}
        </div>
      </div>

      <div class="panel-card">
        <div class="section-title"><span>🗞 行记</span></div>
        <div style="display:flex;flex-direction:column;gap:3px;max-height:150px;overflow-y:auto;">
          ${state.logs.map((l) => `<div class="muted" style="font-size:11px;">${esc(l)}</div>`).join("")}
        </div>
      </div>
    `;
  }

  // ==================== ORIGIN MODAL ====================
  function openOriginModal() {
    pauseForModal();
    el("originGrid").innerHTML = D.ORIGINS.map((o) => {
      const sp = D.SPECIES[o.beast] || D.SPECIES.xi_otter;
      const thumb = ART_MAP[sp.art] || ART_MAP.shop;
      return `<button class="origin-card" data-pick-origin="${o.id}">
        <div class="origin-card-head">
          <img class="origin-thumb" src="${thumb}" ${artPosStyle(sp.art)} alt="${esc(sp.name)}">
          <div>
            <h3>${esc(o.name)}</h3>
            <div class="gold-text" style="font-size:12px;margin-top:2px;">${esc(o.sub)} · ${o.stones}石</div>
          </div>
        </div>
        <div class="muted">${esc(o.desc)}</div>
      </button>`;
    }).join("");
    el("originModal").classList.remove("hidden");
    el("originModal").setAttribute("aria-hidden", "false");
  }

  function closeOriginModal() {
    el("originModal").classList.add("hidden");
    el("originModal").setAttribute("aria-hidden", "true");
    resumeFromModal();
  }

  // ==================== HUD & BATTLE HUD REFRESH ====================
  function refreshHud() {
    const ck = Sim.getClock(state);
    const realm = Sim.getRealm(state);
    const nextRealm = D.REALMS[state.realm + 1];
    const curDom = Sim.getDomainAt(state.player.x, state.player.y);

    el("hudOrigin").textContent = state.originName;
    if (el("hudDomain")) {
      const cnt = Sim.unlockedDomainCount(state);
      const diffMark = state.difficulty === "hard" ? " · 险途" : "";
      el("hudDomain").textContent = `${curDom.short} · ${cnt >= 5 ? "五域全开" : cnt + "域"}${diffMark}`;
      el("hudDomain").title = `${curDom.name} (Lv.${curDom.lvMin}~${curDom.lvMax}) · ${state.originName}`;
    }
    el("hudClockText").textContent = `${ck.year}年 ${ck.season.name}${ck.dayInSeason}日 ${ck.shichen}` + (ck.isNight ? " ☾" : " ☀");
    el("hudRealmText").textContent = realm.name;
    el("hudQiText").textContent = nextRealm ? `${Math.floor(state.qi)}/${realm.qiReq}` : "圆满";
    const canBreak = !!nextRealm && state.qi >= realm.qiReq && state.stones >= (realm.stoneReq || 0);
    el("hudRealmBtn").classList.toggle("ready-glow", canBreak);

    el("hudStones").textContent = state.stones;
    el("hudHp").textContent = Math.ceil(state.player.hp) + "/" + realm.hp;
    el("btnAudio").textContent = AudioFX.isEnabled() ? "🔊" : "🔇";

    // Compact 2-line Live Feed (strip verbose [season/time] prefix on HUD overlay)
    const feedHtml = state.logs.slice(0, 2).map((line) => {
      const clean = line.replace(/^\[[^\]]+\]\s*/, "");
      return `<div class="feed-line" title="${esc(line)}">${esc(clean)}</div>`;
    }).join("");
    if (feedHtml !== lastFeedHtml) {
      lastFeedHtml = feedHtml;
      el("liveFeedList").innerHTML = feedHtml;
    }

    // Nearest landmark context
    const { lm, dist } = nearestLandmark();
    const isNear = dist <= lm.radius + 58;
    el("ctxNearestName").textContent = lm.name;
    el("ctxNearestName").title = lm.desc || "";
    el("ctxNearestDist").textContent = isNear ? "已抵达" : Math.round(dist / 6) + "步";
    const primaryBtn = el("btnPrimaryContext");
    if (isNear && (lm.kind === "town" || lm.kind === "secret")) {
      primaryBtn.textContent = lm.kind === "secret" ? "✦ 进秘境" : "🏮 进城";
      primaryBtn.classList.add("primary");
    } else {
      primaryBtn.textContent = "🧭 前往";
      primaryBtn.classList.remove("primary");
    }

    const medBtn = el("btnMeditate");
    medBtn.textContent = state.meditating ? "⚡ 停止" : state.partnerNpcId ? "💑 双修" : "⚡ 打坐";
    medBtn.classList.toggle("active-toggle", state.meditating);
    const sosBtn = el("btnSosAlert");
    if (sosBtn) {
      if (state.activeSos) {
        sosBtn.classList.remove("hidden");
        sosBtn.textContent = `✉ 驰援 ${state.activeSos.npcName} (+45好感)`;
      } else {
        sosBtn.classList.add("hidden");
      }
    }
    const navSel = el("selQuickNav");
    if (navSel) {
      const navOpt0 = navSel.options?.[0];
      const hasFerry = Sim.hasFactionPerk(state, "baiyu", 1);
      if (lastNavRealm !== state.realm) {
        lastNavRealm = state.realm;
        navSel.innerHTML = "";
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = hasFerry ? "⛵ 驿舟瞬移…" : "🧭 寻路…";
        navSel.appendChild(ph);

        // ONLY list unlocked towns/secret realms (no spoilers for locked continent!)
        for (const tlm of D.LANDMARKS) {
          if (tlm.kind !== "town" && tlm.kind !== "secret") continue;
          if (!Sim.isPointUnlocked(state, tlm.x, tlm.y)) continue;
          const dom = D.DOMAINS.find((d) => d.id === tlm.domain) || Sim.getDomainAt(tlm.x, tlm.y);
          const opt = document.createElement("option");
          opt.value = tlm.id;
          opt.textContent = `${tlm.kind === "secret" ? "✦ " : "🏮 "}${tlm.name} (Lv.${dom.lvMin}~${dom.lvMax})`;
          navSel.appendChild(opt);
        }

        // Tease ONLY the immediate next locked frontier (no distant domain names!)
        const nextLocked = D.DOMAINS.find((d) => !Sim.isDomainUnlocked(state, d) && d.reqRealm === (state.realm || 1) + 1);
        if (nextLocked) {
          const opt = document.createElement("option");
          opt.value = "__next_domain__";
          opt.textContent = `🔒 未知新域 (需${D.REALMS[nextLocked.reqRealm]?.name || "破境"})`;
          navSel.appendChild(opt);
        }
      } else if (navOpt0) {
        navOpt0.textContent = hasFerry ? "⛵ 驿舟瞬移…" : "🧭 寻路…";
      }
    }

    // Dock Badges
    const evoReadyCount = state.beasts.filter((b) => !!Sim.readyEvolution(b, state)).length;
    const bBeasts = el("badgeBeasts");
    bBeasts.textContent = evoReadyCount > 0 ? "✦可进化!" : state.beasts.length + "只";
    bBeasts.classList.toggle("is-alert", evoReadyCount > 0);

    const readyPlots = state.sanctuary.plots.filter((p) => p && p.ready).length;
    const bSanc = el("badgeSanctuary");
    bSanc.textContent = canBreak ? "✦可破境!" : readyPlots > 0 ? "🌱" + readyPlots + "熟" : state.sanctuary.egg ? Math.floor(state.sanctuary.egg.progress) + "%" : "灵田";
    bSanc.classList.toggle("is-alert", canBreak || readyPlots > 0);

    const craftable = D.RECIPES.filter((r) => (state.items[r.inputs[0]] || 0) >= 1 && (state.items[r.inputs[1]] || 0) >= 1).length;
    const bAlc = el("badgeAlchemy");
    bAlc.textContent = craftable > 0 ? "可炼" + craftable : "行囊";
    bAlc.classList.toggle("is-alert", craftable > 0);

    const claimableBounties = D.BOUNTIES.filter((b) => {
      if (state.completedBounties[b.id]) return false;
      if (b.type === "item") return (state.items[b.itemId] || 0) >= b.need;
      if (b.type === "kill") return state.stats.kills >= b.need;
      if (b.type === "capture") return state.stats.captures >= b.need;
      if (b.type === "boss") return state.stats.bossDefeated;
      if (b.type === "saint") return state.beasts.some((x) => (x.tier || 1) >= 10);
      if (b.type === "friend") return Object.values(state.npcAffinity || {}).some((v) => v >= 60);
      if (b.type === "workers") return Object.values(state.sanctuary.workers || {}).filter(Boolean).length >= b.need;
      if (b.type === "dex") return new Set(state.beasts.map((x) => x.speciesId)).size >= b.need;
      if (b.type === "tower5") return (state.towerFloor || 0) >= b.need;
      return false;
    }).length;
    const totalSp = Object.keys(D.SPECIES).length;
    const ownedSpeciesCount = new Set(state.beasts.map((b) => b.speciesId)).size;
    const bBnt = el("badgeBounties");
    bBnt.textContent = claimableBounties > 0 ? "✦" + claimableBounties + "领赏" : ownedSpeciesCount + "/" + totalSp;
    bBnt.classList.toggle("is-alert", claimableBounties > 0);

    // Bottom-Left Live Active Squad, Companion NPC & Formation Strip
    const forms = Sim.computeFormations(state);
    const activeList = state.activeUids.map((id) => state.beasts.find((b) => b.uid === id)).filter(Boolean);
    const allyNpc = state.allyNpcId ? D.ROAMING_NPCS?.find((n) => n.id === state.allyNpcId) : null;
    let sqHtml = "";
    if (forms.length) {
      sqHtml += `<div class="squad-forms">${forms.map((f) => `<span class="squad-form-pill" title="${esc(f.desc)}">${ico(f.id, 13)}${esc(f.name)}</span>`).join("")}</div>`;
    }
    if (allyNpc) {
      sqHtml += `<button class="squad-card" style="border-color:#8dd2de;" data-quick-npc="${allyNpc.id}" title="点击与助战道友对话/换货">
        <span class="squad-npc-crest">${ico(allyNpc.id, 18)}</span>
        <div class="squad-card-body">
          <div class="squad-row"><strong>${esc(allyNpc.name)}</strong><span class="muted">${esc(allyNpc.title)}</span></div>
          <div class="muted" style="font-size:10px;margin-top:2px;">绝技：${esc(allyNpc.allySkill.name)}</div>
        </div>
      </button>`;
    }
    for (const b of activeList) {
      Sim.ensureBeastSchema(b);
      const st = Sim.effectiveStats(b);
      const tInfo = Sim.getTierInfo(b.tier);
      const hpPct = Math.max(0, Math.min(100, Math.round((b.hp / Math.max(1, st.maxHp)) * 100)));
      const evoR = Sim.readyEvolution(b, state);
      const avSrc = ART_MAP[b.art] || ART_MAP.shop;
      sqHtml += `<button class="squad-card ${b.tier >= 10 ? "is-saint" : ""}" data-quick-beast="${b.uid}" title="点击直达养成与进化面板">
        <img class="squad-avatar ${b.tier >= 10 ? "is-saint" : ""}" src="${avSrc}" ${artPosStyle(b.art)} alt="">
        <div class="squad-card-body">
          <div class="squad-row">
            <strong>${esc(b.name)}</strong>
            <span class="tier-badge ${b.tier >= 10 ? "is-saint" : b.tier >= 7 ? "is-high" : ""}">${b.tier >= 10 ? "✦圣阶" : esc(tInfo.short)}</span>
          </div>
          ${b.saintEpithet ? `<div class="gold-text" style="font-size:10px;margin-top:1px;">👑 ${esc(b.saintEpithet)}</div>` : ""}
          <div class="squad-row muted" style="margin-top:2px;">
            <span>Lv.${b.level} · 攻${st.atk}</span>
            <span>${evoR ? `<strong class="gold-text">✦可升${esc(evoR.short)}</strong>` : Math.ceil(b.hp) + "/" + st.maxHp}</span>
          </div>
          <div class="squad-hp-bar"><div class="squad-hp-fill ${b.tier >= 10 ? "is-saint" : ""}" style="width:${hpPct}%"></div></div>
        </div>
      </button>`;
    }
    if (sqHtml !== lastSquadHtml) {
      lastSquadHtml = sqHtml;
      el("squadStrip").innerHTML = sqHtml;
    }

    // Concise 1-line Progressive Milestone Compass
    const maxTier = Math.max(1, ...state.beasts.map((b) => b.tier || 1));
    const msBtn = el("btnMilestone");
    if (canBreak) {
      msBtn.textContent = `✦ 可突破【${nextRealm.name}】开新域`;
      msBtn.dataset.msAct = "sanctuary";
    } else if (maxTier < 2) {
      msBtn.textContent = "🎯 喂兽升Lv.2 → 首次进化";
      msBtn.dataset.msAct = "beasts";
    } else if (state.beasts.length < 2) {
      msBtn.textContent = "🎯 野外残血收服第2只灵兽";
      msBtn.dataset.msAct = "wild";
    } else if (!state.clearedArenas?.baiyu) {
      msBtn.textContent = "🎯 白榆渡擂台首通";
      msBtn.dataset.msAct = "baiyu";
    } else if (state.realm < 2) {
      msBtn.textContent = "🎯 冲【炼气圆满】开北境新域";
      msBtn.dataset.msAct = "sanctuary";
    } else if (state.realm < 3) {
      msBtn.textContent = "🎯 冲【筑基大道】开东境新域";
      msBtn.dataset.msAct = "xiyan";
    } else if (state.realm < 4) {
      msBtn.textContent = "🎯 冲【金丹真君】开雷云新域";
      msBtn.dataset.msAct = "beize";
    } else if (state.realm < 5) {
      msBtn.textContent = "🎯 冲【元婴老祖】破中央禁地";
      msBtn.dataset.msAct = "qilei";
    } else if (maxTier < 10) {
      msBtn.textContent = "🎯 引九霄天劫 → 成就圣阶";
      msBtn.dataset.msAct = "beasts";
    } else if (state.realm < 6) {
      msBtn.textContent = "🎯 闯十层古塔 → 化神大尊";
      msBtn.dataset.msAct = "qingming";
    } else {
      msBtn.textContent = "👑 化神大尊 · 五域共尊";
      msBtn.dataset.msAct = "bounties";
    }
    msBtn.title = msBtn.textContent;

    // V2/V3: Story Button, Letters Badge, Tournament Button, Exploration % & First-15-Min Onboarding Flow!
    if (V2) {
      V2.ensureV2State(state);
      const newlyOb = V2.checkOnboardingProgress?.(state) || [];
      for (const st of newlyOb) {
        toast(`✦【${st.title}达成！】奖：${st.rewardText}`, "major");
        AudioFX.play("break");
      }
      const obCard = el("onboardingCard");
      if (obCard) {
        const curOb = V2.getOnboardingCurrent?.(state);
        if (curOb) {
          obCard.classList.remove("hidden");
          const s = curOb.step;
          if (el("obStepTitle")) el("obStepTitle").textContent = `启灵 ${curOb.doneCount + 1}/${curOb.total} · ${s.title}`;
          if (el("obStepGoal")) el("obStepGoal").textContent = s.goal;
          if (el("btnOnboardGo")) {
            el("btnOnboardGo").textContent = s.btnLabel;
            el("btnOnboardGo").dataset.obAct = s.action;
          }
        } else {
          obCard.classList.add("hidden");
        }
      }
      const stBtn = el("btnStoryQuest");
      if (stBtn) {
        const nextCh = V2.nextAvailableChapter(state);
        if (!nextCh) {
          stBtn.textContent = "📖 渡春志 · 五章圆满";
        } else if (nextCh.unlocked) {
          stBtn.textContent = "📖 主线可启 · " + nextCh.chapter.title.replace(/^第.章\s*·\s*/, "");
        } else {
          const reqName = D.REALMS[nextCh.chapter.reqRealm]?.name || "破境";
          stBtn.textContent = "📖 主线：" + nextCh.chapter.title.replace(/^第.章\s*·\s*/, "") + " (" + reqName + ")";
        }
      }
      const ltBtn = el("btnOpenLetters");
      if (ltBtn) {
        const unread = (state.letters || []).filter((l) => !l.claimed).length;
        ltBtn.textContent = unread > 0 ? `✉ 传书(${unread})` : "✉ 传书";
        ltBtn.classList.toggle("gold", unread > 0);
      }
      const trBtn = el("btnOpenTournament");
      if (trBtn) {
        const openNow = V2.isTournamentOpen(state);
        trBtn.textContent = openNow ? "🏆 大比开启" : "🏆 大比";
        trBtn.classList.toggle("gold", openNow);
      }
      const expEl = el("hudExplorePct");
      if (expEl) expEl.textContent = "拓图 " + V2.getExplorationPct(state) + "%";
    }
  }

  function updateBattleHud() {
    if (!activeBattle) return;
    const snap = activeBattle.getHudSnapshot();
    el("btnBattlePause").textContent = snap.paused ? "▶ 继续" : "⏸ 暂停";
    el("btnBattleSpeed").textContent = snap.speed + "×";
    el("btnBattleAuto").textContent = snap.auto ? "托战:开" : "托战:关";
    el("btnBattleAuto").classList.toggle("active-toggle", snap.auto);

    // V2 Tactical Spirit Mana Bar & Beast Command Deck!
    const manaNumEl = el("battleManaNum");
    const manaPipsEl = el("battleManaPips");
    const deckEl = el("battleCommandDeck");
    if (manaNumEl && manaPipsEl && deckEl) {
      manaNumEl.textContent = `${snap.mana}/${snap.maxMana}`;
      const deckKeys = ["Q", "W", "E", "R", "T", "Y"];
      const deck = snap.commandDeck || [];
      const sig = `${snap.mana}/${snap.maxMana}|${snap.finished}|` + deck.map((c) => `${c.allyId}:${c.skillId}:${c.cd}:${c.ready}:${c.comboHint}:${c.cost}`).join(",");
      if (sig !== lastCmdDeckSig) {
        lastCmdDeckSig = sig;
        let pipsHtml = "";
        for (let i = 0; i < snap.maxMana; i++) {
          pipsHtml += `<span class="mana-pip ${i < snap.mana ? "is-full" : ""}"></span>`;
        }
        manaPipsEl.innerHTML = pipsHtml;
        deckEl.innerHTML = deck.map((c, idx) => `
          <button class="cmd-card ${c.ready && c.comboHint && c.comboHint !== "⚠反伤" ? "is-combo" : ""}" data-cmd-ally="${esc(c.allyId)}" data-cmd-skill="${esc(c.skillId)}" title="${esc(c.beastName + " · " + c.desc)}" ${c.ready ? "" : "disabled"}>
            <div class="cmd-top">
              <span class="muted">[${deckKeys[idx] || ""}] ${esc(c.beastName)}</span>
              <span class="cmd-cost">${c.cost}灵力</span>
            </div>
            <div class="cmd-title">${ico("elem_" + c.elem, 13)}<span>${esc(c.skillName)}</span></div>
            <div class="cmd-sub">
              <span>${c.dead ? "阵亡" : c.cd > 0 ? c.cd.toFixed(1) + "s" : "就绪"}</span>
              ${c.comboHint ? `<span class="cmd-combo-tag">${esc(c.comboHint)}</span>` : ""}
            </div>
          </button>
        `).join("");
      }
    }

    const guardBtn = document.querySelector('[data-act="guard"]');
    guardBtn.disabled = snap.cds.guard > 0 || snap.finished;
    guardBtn.classList.toggle("is-urgent", snap.anyCasting && snap.cds.guard <= 0 && !snap.finished);
    el("skGuardSub").textContent = snap.cds.guard > 0 ? snap.cds.guard.toFixed(1) + "s" : snap.anyCasting ? "⚠ 破招!" : "护主/打断";

    const splashBtn = document.querySelector('[data-act="splash"]');
    splashBtn.disabled = snap.cds.splash > 0 || snap.finished;
    el("skSplashSub").textContent = snap.cds.splash > 0 ? snap.cds.splash.toFixed(1) + "s" : snap.waterCount > 0 ? `水×${snap.waterCount}` : "水润";

    const thBtn = document.querySelector('[data-act="thunder_talisman"]');
    thBtn.disabled = snap.thunderCount <= 0 || snap.cds.talisman > 0 || snap.finished;
    el("skThunderSub").textContent = `×${snap.thunderCount}`;

    const frBtn = document.querySelector('[data-act="frost_net"]');
    frBtn.disabled = snap.frostCount <= 0 || snap.cds.talisman > 0 || snap.finished;
    frBtn.classList.toggle("is-urgent", snap.anyCasting && snap.frostCount > 0 && snap.cds.talisman <= 0);
    el("skFrostSub").textContent = `×${snap.frostCount}`;

    const fuBtn = document.querySelector('[data-act="fusion"]');
    fuBtn.disabled = snap.rage < 100 || snap.finished;
    fuBtn.classList.toggle("is-ready", snap.rage >= 100 && !snap.finished);
    el("skFusionSub").textContent = snap.rage >= 100 ? "✦ 释放!" : `${snap.rage}%`;

    const capBtn = document.querySelector('[data-act="capture"]');
    capBtn.disabled = !snap.capturable || snap.finished;
    capBtn.classList.toggle("is-ready", snap.capturable && snap.capturePct >= 65 && !snap.finished);
    el("skCaptureSub").textContent = snap.capturable ? `${snap.capturePct}% (符${snap.sealCount})` : "不可收";

    el("battleLogs").innerHTML = snap.logs.slice(0, 2).map((l) => `<div>${esc(l)}</div>`).join("");
  }

  // ==================== EVENT WIRING ====================
  function wireEvents() {
    // Track click coordinates & subtle click ripple across UI
    document.addEventListener("pointerdown", (e) => {
      lastClickPos = { x: e.clientX, y: e.clientY };
      if (e.target.closest("button, .roster-item, .origin-card")) {
        spawnRippleAt(e.clientX, e.clientY);
      }
    });

    // Quick nav destinations are dynamically populated in refreshHud() to reveal ONLY unlocked domains!
    const sel = el("selQuickNav");
    sel.addEventListener("change", () => {
      if (sel.value === "__next_domain__") {
        const nextLocked = D.DOMAINS.find((d) => !Sim.isDomainUnlocked(state, d) && d.reqRealm === (state.realm || 1) + 1);
        if (nextLocked) notifyDomainLocked(nextLocked);
        sel.value = "";
        return;
      }
      const lm = D.LANDMARKS.find((l) => l.id === sel.value);
      if (lm) {
        if (!Sim.isPointUnlocked(state, lm.x, lm.y)) {
          notifyDomainLocked(Sim.getDomainAt(lm.x, lm.y), lm.x, lm.y);
          sel.value = "";
          return;
        }
        if (Sim.hasFactionPerk(state, "baiyu", 1)) {
          // Unlocked Baiyu Fast-Travel River Ferry!
          state.player.x = lm.x;
          state.player.y = lm.y + 36;
          state.player.targetX = null;
          state.player.targetY = null;
          mapView.centerOn(state.player.x, state.player.y, true);
          mapView.addRipple(state.player.x, state.player.y, "major");
          AudioFX.play("bell");
          toast("⛵ 乘白榆渡驿舟瞬移抵达「" + lm.name + "」！", "major");
          openTown(lm);
        } else {
          walkTo(lm.x, lm.y + 30, "寻路 → " + lm.name, { type: "landmark", target: lm }, true);
          toast("自动寻路前往「" + lm.name + "」", "normal");
        }
      }
      sel.value = "";
    });

    // Top HUD controls
    document.querySelectorAll(".spd-btn").forEach((b) => {
      b.addEventListener("click", () => setSpeed(Number(b.dataset.speed)));
    });
    el("hudRealmBtn").addEventListener("click", () => openDrawer("sanctuary"));
    el("btnAudio").addEventListener("click", async () => {
      await AudioFX.toggle();
      refreshHud();
      toast(AudioFX.isEnabled() ? "水墨声景已开启" : "声景已静音");
    });
    el("btnOrigin").addEventListener("click", openOriginModal);
    el("btnCancelOrigin").addEventListener("click", closeOriginModal);
    el("originGrid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-pick-origin]");
      if (!card) return;
      state = Sim.createWorld(card.dataset.pickOrigin);
      selectedBeastUid = state.beasts[0]?.uid || null;
      lastNavRealm = -1;
      Sim.save(state);
      mapView.centerOn(state.player.x, state.player.y, true);
      closeOriginModal();
      refreshHud();
      toast("✦ 已启程：" + state.originName, "major");
      AudioFX.play("bell");
    });

    // Context widget controls
    el("btnPrimaryContext").addEventListener("click", () => {
      const { lm, dist } = nearestLandmark();
      if (dist <= lm.radius + 58 && (lm.kind === "town" || lm.kind === "secret")) {
        openTown(lm);
      } else {
        walkTo(lm.x, lm.y + 28, "前往 " + lm.name, lm.kind === "town" || lm.kind === "secret" ? { type: "landmark", target: lm } : null);
      }
    });

    el("btnMeditate").addEventListener("click", () => {
      state.meditating = !state.meditating;
      if (state.meditating) {
        state.player.targetX = null;
        state.player.targetY = null;
        pendingInteract = null;
        if (state.speed === 0) setSpeed(1);
        AudioFX.play("heal");
        floatDelta("⚡ 扎营打坐修炼", "major");
      } else {
        AudioFX.play("step");
        floatDelta("起身整装", "normal");
      }
      refreshHud();
    });

    el("btnSeekWild").addEventListener("click", () => {
      const wilds = state.entities.filter((e) => (e.kind === "wild" || e.kind === "bandit" || e.kind === "elite") && Sim.isPointUnlocked(state, e.x, e.y));
      if (!wilds.length) { toast("已开疆域内暂无游荡妖兽，稍候刷新。"); return; }
      wilds.sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
      const target = wilds[0];
      walkTo(target.x, target.y, "追踪 → " + target.name, null, true);
      toast("寻路追踪「" + target.name + "」(Lv." + (target.level || 1) + ") 准备开战！", "normal");
    });

    el("btnSeekOmen").addEventListener("click", () => {
      const omens = state.entities.filter((e) => e.kind === "omen" && Sim.isPointUnlocked(state, e.x, e.y));
      if (!omens.length) { toast("已开疆域奇遇正在孕育中，稍候即现！"); return; }
      omens.sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
      const target = omens[0];
      walkTo(target.x, target.y, "寻访 → " + target.name, null, true);
      toast("自动寻路前往发光奇遇「" + target.name + "」！", "major");
    });

    el("btnSeekNpc").addEventListener("click", () => {
      const npcs = state.entities.filter((e) => e.kind === "npc" && Sim.isPointUnlocked(state, e.x, e.y));
      if (!npcs.length) { toast("已开疆域内暂无游历同行，突破新域可结识更多大能！"); return; }
      npcs.sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
      const target = npcs[0];
      const dist = Math.hypot(state.player.x - target.x, state.player.y - target.y);
      if (dist <= 65) openNpcModal(target.npcId);
      else {
        walkTo(target.x, target.y, "拜访 → " + target.name, { type: "npc", target }, true);
        toast("寻路拜访江湖同行「" + target.name + "·" + target.title + "」！", "normal");
      }
    });

    el("btnMilestone").addEventListener("click", () => {
      const act = el("btnMilestone").dataset.msAct;
      if (act === "beasts" || act === "bounties" || act === "sanctuary") openDrawer(act);
      else if (act === "wild") el("btnSeekWild").click();
      else if (act === "omen") el("btnSeekOmen").click();
      else {
        const lm = D.LANDMARKS.find((l) => l.id === act);
        if (lm) {
          if (!Sim.isPointUnlocked(state, lm.x, lm.y)) {
            openDrawer("sanctuary");
            return;
          }
          const dist = Math.hypot(state.player.x - lm.x, state.player.y - lm.y);
          if (dist <= lm.radius + 58) openTown(lm);
          else walkTo(lm.x, lm.y + 28, "前往 " + lm.name, { type: "landmark", target: lm }, true);
        }
      }
    });

    el("btnSosAlert").addEventListener("click", () => {
      const sos = state.activeSos;
      if (!sos) return;
      if (Sim.hasFactionPerk(state, "baiyu", 1)) {
        // Instant sword/ferry rescue if Baiyu ferry unlocked!
        state.player.x = sos.x - 24;
        state.player.y = sos.y;
        mapView.centerOn(state.player.x, state.player.y, true);
        const ent = state.entities.find((e) => e.kind === "sos");
        if (ent) startBattle(ent);
      } else {
        walkTo(sos.x, sos.y, "✉ 驰援 → " + sos.npcName, null, true);
        toast("全速赶往「" + sos.landmarkName + "」驰援「" + sos.npcName + "」！", "major");
      }
    });

    // #2 Auction Modal Controls
    el("btnCloseAuction").addEventListener("click", closeAuctionModal);
    el("auctionBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.aucRefresh) {
        Sim.openOrRefreshAuction(state, true);
        AudioFX.play("bell");
        renderAuctionBody();
        return;
      }
      if (btn.dataset.aucBid !== undefined || btn.dataset.aucBuynow !== undefined) {
        const buyNow = btn.dataset.aucBuynow !== undefined;
        const idx = Number(buyNow ? btn.dataset.aucBuynow : btn.dataset.aucBid);
        const res = Sim.bidAuction(state, idx, 20, buyNow);
        toast(res.text, res.won ? "major" : res.ok ? "normal" : "danger");
        if (res.won) { floatDelta("🔨 拍得珍宝!", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        else if (res.ok) AudioFX.play("coin");
        Sim.save(state);
        renderAuctionBody();
        refreshHud();
        return;
      }
      if (btn.dataset.appraise) {
        const res = Sim.appraiseMysteryBox(state, btn.dataset.appraise);
        toast(res.text, res.jackpot ? "major" : res.ok ? "gain" : "danger");
        if (res.ok) {
          lastAppraiseMsg = res.text;
          floatDelta(res.jackpot ? "✦ 鉴出大宝!" : "鉴宝开盒", res.jackpot ? "major" : "gain");
          flashHud("hudStonesBox");
          AudioFX.play(res.jackpot ? "break" : "coin");
        }
        Sim.save(state);
        renderAuctionBody();
        refreshHud();
        return;
      }
      if (btn.dataset.consignKind) {
        const res = Sim.consignToAuction(state, btn.dataset.consignKind, btn.dataset.consignId);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("💰 寄拍落槌!", "major"); flashHud("hudStonesBox"); AudioFX.play("coin"); }
        Sim.save(state);
        renderAuctionBody();
        refreshHud();
      }
    });

    // #3 Roguelike Rift Modal Controls
    el("btnCloseRift").addEventListener("click", closeRiftModal);
    el("riftBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.pickRift) {
        const res = Sim.pickRiftBlessing(state, btn.dataset.pickRift);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 获得太虚祝福!", "major"); AudioFX.play("break"); }
        Sim.save(state);
        renderRiftBody();
        return;
      }
      if (btn.dataset.riftFight) {
        const enc = Sim.prepareRiftStage(state);
        if (!enc) return;
        closeRiftModal();
        startBattle(enc);
        return;
      }
      if (btn.dataset.riftReset) {
        Sim.startRift(state);
        renderRiftBody();
      }
    });

    // Bottom-Left Live Squad Strip -> Direct jump to beast card OR companion NPC dialog!
    el("squadStrip").addEventListener("click", (e) => {
      const npcCard = e.target.closest("[data-quick-npc]");
      if (npcCard) {
        openNpcModal(npcCard.dataset.quickNpc);
        return;
      }
      const card = e.target.closest("[data-quick-beast]");
      if (!card) return;
      selectedBeastUid = card.dataset.quickBeast;
      openDrawer("beasts");
    });

    // Roaming Peer NPC Modal Controls
    el("btnCloseNpc").addEventListener("click", closeNpcModal);
    el("npcModalBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !openNpcId) return;
      if (btn.dataset.npcAct === "chat") {
        const res = Sim.chatNpc(state, openNpcId);
        toast(res.text, res.ok ? "gain" : "danger");
        if (res.ok) { floatDelta("💬 好感 +14", "gain"); AudioFX.play("bell"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
        return;
      }
      if (btn.dataset.npcAct === "gift") {
        const res = Sim.giftNpc(state, openNpcId);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🎁 好感 +28!", "major"); AudioFX.play("break"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
        return;
      }
      if (btn.dataset.npcAct === "ally") {
        const res = Sim.toggleAllyNpc(state, openNpcId);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🤝 助战更新!", "major"); AudioFX.play("break"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
        return;
      }
      if (btn.dataset.npcAct === "spar") {
        const enc = Sim.prepareNpcSpar(state, openNpcId);
        if (!enc) return;
        closeNpcModal();
        startBattle(enc);
        return;
      }
      if (btn.dataset.npcAct === "partner") {
        const res = Sim.bondDaoPartner(state, openNpcId);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("💑 结为双修道侣!", "major"); AudioFX.play("break"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
        return;
      }
      if (btn.dataset.npcAct === "cross_breed") {
        const res = Sim.crossBreedWithPartner(state, state.activeUids[0]);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🧬 跨主共育灵卵!", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
        return;
      }
      if (btn.dataset.npcBuy) {
        const res = Sim.buyFromNpc(state, openNpcId, btn.dataset.npcBuy);
        toast(res.text, res.ok ? "gain" : "danger");
        if (res.ok) { floatDelta("换购成功", "gain"); flashHud("hudStonesBox"); AudioFX.play("coin"); }
        Sim.save(state);
        renderNpcModalBody();
        refreshHud();
      }
    });

    // Sanctuary Worker Post Assignment Selectors
    el("drawerBody").addEventListener("change", (e) => {
      const selW = e.target.closest("[data-worker-post]");
      if (!selW) return;
      const res = Sim.assignWorker(state, selW.dataset.workerPost, selW.value || null);
      toast(res.text, res.ok ? "major" : "danger");
      if (res.ok) { floatDelta("🏡 驻守生效!", "major"); AudioFX.play("gather"); }
      Sim.save(state);
      renderDrawerBody();
      refreshHud();
    });

    // Saint Ceremony Modal Controls
    el("saintPresetChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-saint-ep]");
      if (!btn) return;
      el("saintEpithetInput").value = btn.dataset.saintEp;
      AudioFX.play("step");
    });
    el("btnConfirmSaint").addEventListener("click", closeSaintCeremony);

    // Omen Modal Choice Handling
    el("btnCloseOmen").addEventListener("click", closeOmen);
    el("omenChoices").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-omen-choice]");
      if (!btn || !openOmenEntity) return;
      const res = Sim.resolveOmenChoice(state, openOmenEntity, Number(btn.dataset.omenChoice));
      toast(res.text, res.ok ? "major" : "danger");
      if (res.ok) {
        floatDelta("✦ 奇遇结缘！", "major");
        AudioFX.play("break");
        Sim.save(state);
        const battleEnt = res.triggerBattle;
        closeOmen();
        if (battleEnt) startBattle(battleEnt);
      }
    });

    el("btnRecenter").addEventListener("click", () => {
      mapView.centerOn(state.player.x, state.player.y, true);
      AudioFX.play("step");
    });
    el("btnZoomIn").addEventListener("click", () => mapView.zoomBy(1.18));
    el("btnZoomOut").addEventListener("click", () => mapView.zoomBy(0.84));

    // Bottom Dock & Drawer Tabs
    document.querySelectorAll(".dock-btn").forEach((b) => {
      b.addEventListener("click", () => openDrawer(b.dataset.drawer));
    });
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => openDrawer(b.dataset.drawer));
    });
    el("btnCloseDrawer").addEventListener("click", closeDrawer);
    el("btnCloseTown").addEventListener("click", closeTown);

    // Drawer Delegated Clicks
    el("drawerBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;

      if (btn.dataset.selectBeast) {
        selectedBeastUid = btn.dataset.selectBeast;
        AudioFX.play("step");
        renderDrawerBody();
        return;
      }
      if (btn.dataset.dexSpecies) {
        selectedDexSpeciesId = selectedDexSpeciesId === btn.dataset.dexSpecies ? null : btn.dataset.dexSpecies;
        AudioFX.play("step");
        renderDrawerBody();
        return;
      }
      if (btn.dataset.toggleActive) {
        const res = Sim.toggleActiveBeast(state, btn.dataset.toggleActive);
        toast(res.text, res.ok ? "gain" : "danger");
        floatDelta(res.ok ? "阵型已更新" : res.text, res.ok ? "gain" : "danger");
        AudioFX.play(res.ok ? "bell" : "alert");
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.feedBeast) {
        const res = Sim.feedBeast(state, btn.dataset.feedBeast, btn.dataset.feedItem);
        toast(res.text, res.leveled > 0 ? "major" : res.ok ? "gain" : "danger");
        floatDelta(res.leveled > 0 ? "✦ 升级 Lv.UP!" : "+ 经验 & 亲密", res.leveled > 0 ? "major" : "gain");
        AudioFX.play(res.leveled > 0 ? "break" : "heal");
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.batchBeast) {
        const res = Sim.batchFeedBeast(state, btn.dataset.batchBeast, btn.dataset.batchItem, 5);
        toast(res.text, res.leveled > 0 ? "major" : res.ok ? "gain" : "danger");
        floatDelta(res.leveled > 0 ? "✦ 连升 " + res.leveled + " 级!" : "连喂 ×" + (res.fed || 1), res.leveled > 0 ? "major" : "gain");
        AudioFX.play(res.leveled > 0 ? "break" : "heal");
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.pickEvo !== undefined) {
        selectedEvoCatalyst = btn.dataset.pickEvo;
        AudioFX.play("step");
        renderDrawerBody();
        return;
      }
      if (btn.dataset.evolveBeast) {
        const b = state.beasts.find((x) => x.uid === btn.dataset.evolveBeast);
        const catId = btn.dataset.evolveCat || null;
        const next = Sim.getNextTierInfo(b);
        // Tier 9 -> Tier 10 (圣阶) triggers the epic Nine-Heavens Saint Tribulation Battle!
        if (next && next.tier >= 10) {
          const prep = Sim.prepareTribulation(state, btn.dataset.evolveBeast, catId);
          if (!prep.ok) {
            toast(prep.text, "danger");
            return;
          }
          selectedEvoCatalyst = "";
          closeDrawer();
          startBattle(prep.encounter);
          return;
        }
        const res = Sim.evolveBeast(state, btn.dataset.evolveBeast, catId);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) {
          floatDelta("✦ 升至" + res.plan.nextTier.short + "！", "major");
          flashHud("hudRealmBtn");
          AudioFX.play("break");
          selectedEvoCatalyst = "";
        }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.upgBeast) {
        const res = Sim.upgradeBeastSkill(state, btn.dataset.upgBeast, btn.dataset.upgSkill);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 招式升重！", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.equipBeast) {
        const res = Sim.equipGear(state, btn.dataset.equipBeast, btn.dataset.equipGear);
        toast(res.text, res.ok ? "gain" : "danger");
        floatDelta("已佩戴灵饰", "gain");
        AudioFX.play("coin");
        Sim.save(state);
        renderDrawerBody();
        return;
      }
      if (btn.dataset.unequip) {
        const b = state.beasts.find((x) => x.uid === btn.dataset.unequip);
        if (b && b.gearId) {
          state.gears.push(b.gearId);
          b.gearId = null;
          toast("已卸下灵饰至行囊。");
          Sim.save(state);
          renderDrawerBody();
        }
        return;
      }
      if (btn.dataset.upgGear) {
        const res = Sim.upgradeBeastGear(state, btn.dataset.upgGear);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🔥 灵饰升品!", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.reforgeGear) {
        const res = Sim.reforgeGearAffix(state, btn.dataset.reforgeGear);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 洗炼极品词条!", "major"); flashHud("hudStonesBox"); AudioFX.play("spark"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.act === "open_rift") {
        openRiftModal();
        return;
      }
      if (btn.dataset.act === "open_auction") {
        openAuctionModal();
        return;
      }
      if (btn.dataset.act === "open_story") {
        openStoryModal();
        return;
      }
      if (btn.dataset.act === "open_letters") {
        openLetterModal();
        return;
      }
      if (btn.dataset.act === "open_tournament") {
        openTournamentModal();
        return;
      }
      if (btn.dataset.imprintBeast && btn.dataset.imprintBook && V2) {
        const res = V2.imprintBook(state, btn.dataset.imprintBeast, btn.dataset.imprintBook);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 打书成功!", "major"); AudioFX.play("break"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.toggleManual && V2) {
        const res = V2.toggleManual(state, btn.dataset.toggleManual);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("📜 功法已切换", "major"); AudioFX.play("bell"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.setDiff && V2?.DIFFICULTIES?.[btn.dataset.setDiff]) {
        state.difficulty = btn.dataset.setDiff;
        const df = V2.DIFFICULTIES[state.difficulty];
        toast(`道途难度已切为【${df.name}】(${df.badge})！`, "major");
        floatDelta("⚙ " + df.name, "major");
        AudioFX.play("bell");
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.saveSlot && V2) {
        const res = V2.saveToSlot(state, Number(btn.dataset.saveSlot));
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) AudioFX.play("bell");
        renderDrawerBody();
        return;
      }
      if (btn.dataset.loadSlot && V2) {
        const loaded = V2.loadFromSlot(Number(btn.dataset.loadSlot));
        if (loaded) {
          state = loaded;
          selectedBeastUid = state.beasts[0]?.uid || null;
          lastNavRealm = -1;
          mapView.centerOn(state.player.x, state.player.y, true);
          toast(`✦ 已读取【存档槽 ${btn.dataset.loadSlot}】：${state.originName}！`, "major");
          AudioFX.play("domain_open");
          closeDrawer();
          refreshHud();
        } else {
          toast("该档位为空。", "danger");
        }
        return;
      }
      if (btn.dataset.delSlot && V2) {
        const res = V2.deleteSaveSlot(Number(btn.dataset.delSlot));
        toast(res.text, "normal");
        renderDrawerBody();
        return;
      }
      if (btn.dataset.jumpSanctuary) {
        openDrawer("sanctuary");
        return;
      }
      if (btn.dataset.act === "breakthrough") {
        const res = Sim.breakthrough(state);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) {
          floatDelta(res.unlockedDom ? "🗺 开疆：" + res.unlockedDom.short + "!" : "✦ 境界突破！", "major");
          flashHud("hudRealmBtn");
          flashHud("hudStonesBox");
          if (res.unlockedDom) {
            AudioFX.play("domain_open");
            mapView.addDomainWave(state.player.x, state.player.y, "✦ 破境开疆 · " + res.unlockedDom.short + "解封");
            if (state.worldRumors?.[0]) showRumorTicker(state.worldRumors[0]);
            Sim.save(state);
            closeDrawer();
            refreshHud();
            return;
          }
          AudioFX.play("break");
        }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.act === "harvest_all") {
        let cnt = 0;
        for (let i = 0; i < state.sanctuary.plots.length; i++) {
          if (state.sanctuary.plots[i]?.ready) {
            const r = Sim.harvestPlot(state, i);
            if (r.ok) cnt += 1;
          }
        }
        if (cnt > 0) {
          toast("🌱 已采收全部 " + cnt + " 块成熟灵田！", "major");
          floatDelta("✦ 采收 ×" + cnt, "major");
          AudioFX.play("coin");
          Sim.save(state);
          renderDrawerBody();
          refreshHud();
        }
        return;
      }
      if (btn.dataset.act === "claim_all_bounties") {
        let cnt = 0;
        for (const b of D.BOUNTIES) {
          if (state.completedBounties[b.id]) continue;
          const lm = D.LANDMARKS.find((l) => l.id === b.town);
          if (lm && !Sim.isPointUnlocked(state, lm.x, lm.y)) continue;
          const r = Sim.completeBounty(state, b.id);
          if (r.ok) cnt += 1;
        }
        if (cnt > 0) {
          toast("✦ 一键领取 " + cnt + " 项悬赏重礼！", "major");
          floatDelta("✦ 领赏 ×" + cnt, "major");
          flashHud("hudStonesBox");
          AudioFX.play("break");
          Sim.save(state);
          renderDrawerBody();
          refreshHud();
        }
        return;
      }
      if (btn.dataset.act === "toggle_meditate") {
        state.meditating = !state.meditating;
        closeDrawer();
        if (state.meditating && state.speed === 0) setSpeed(1);
        floatDelta(state.meditating ? "⚡ 开始打坐修炼" : "结束打坐", "major");
        refreshHud();
        return;
      }
      if (btn.dataset.act === "place_egg") {
        const res = Sim.placeEgg(state);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🥚 兽卵入温槽!", "major"); AudioFX.play("bell"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.act === "breed_beasts") {
        const a = el("selBreedA")?.value;
        const b = el("selBreedB")?.value;
        const res = Sim.breedBeasts(state, a, b);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🧬 血脉繁育成功!", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.stance) {
        const res = Sim.setStance(state, btn.dataset.stance);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 切换心法", "major"); AudioFX.play("bell"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.soil) {
        const s = SOILS.find((x) => x.id === btn.dataset.soil);
        if (s) {
          state.sanctuary.soil = s.id;
          state.sanctuary.soilName = s.name;
          toast("御兽空间灵土已切换为「" + s.name + "」", "gain");
          AudioFX.play("step");
          Sim.save(state);
          renderDrawerBody();
        }
        return;
      }
      if (btn.dataset.plantIdx !== undefined) {
        const res = Sim.plantPlot(state, Number(btn.dataset.plantIdx), btn.dataset.plantItem);
        toast(res.text, res.ok ? "gain" : "danger");
        if (res.ok) { floatDelta("🌱 灵田已播种", "gain"); AudioFX.play("gather"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.harvest !== undefined) {
        const res = Sim.harvestPlot(state, Number(btn.dataset.harvest));
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ " + res.text, "major"); AudioFX.play("coin"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.craft !== undefined) {
        const res = Sim.craftRecipe(state, Number(btn.dataset.craft));
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("⚗ " + res.text, "major"); AudioFX.play("spark"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.elixir) {
        const res = Sim.consumeElixir(state, btn.dataset.elixir);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ " + res.text, "major"); flashHud("hudRealmBtn"); AudioFX.play("heal"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
        return;
      }
      if (btn.dataset.claimBounty) {
        const res = Sim.completeBounty(state, btn.dataset.claimBounty);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 悬赏领赏！", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderDrawerBody();
        refreshHud();
      }
    });

    // Town Modal Delegated Clicks
    el("townBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !openTownLandmark) return;

      if (btn.dataset.townAct === "heal") {
        const realm = Sim.getRealm(state);
        state.player.hp = realm.hp;
        for (const b of state.beasts) b.hp = Sim.effectiveStats(b).maxHp;
        toast("客栈热茶一盏，全队气血尽数回满！", "gain");
        floatDelta("+ 气血回满", "gain");
        flashHud("hudHpBox");
        AudioFX.play("heal");
        Sim.save(state);
        refreshHud();
        return;
      }
      if (btn.dataset.townAct === "auction") {
        openAuctionModal();
        return;
      }
      if (btn.dataset.townAct === "expedition") {
        openExpeditionModal(openTownLandmark.id);
        return;
      }
      if (btn.dataset.townAct === "tournament") {
        openTournamentModal();
        return;
      }
      if (btn.dataset.buyBook && V2) {
        const bk = V2.BEAST_BOOKS[btn.dataset.buyBook];
        if (!bk || state.stones < bk.price) { toast("灵石不足！", "danger"); return; }
        V2.ensureV2State(state);
        state.stones -= bk.price;
        state.ownedBooks[bk.id] = (state.ownedBooks[bk.id] || 0) + 1;
        toast("购得兽诀" + bk.name + "！可去「灵兽养成」打书铭刻！", "major");
        floatDelta("+ " + bk.name, "major");
        flashHud("hudStonesBox");
        AudioFX.play("coin");
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.buyManual && V2) {
        const mn = V2.DAO_MANUALS[btn.dataset.buyManual];
        V2.ensureV2State(state);
        if (!mn || state.stones < mn.price || state.ownedManuals.includes(mn.id)) { toast("无法购买此功法！", "danger"); return; }
        state.stones -= mn.price;
        state.ownedManuals.push(mn.id);
        if (state.equippedManuals.length < 2) state.equippedManuals.push(mn.id);
        toast("习得本命功法" + mn.name + "！", "major");
        floatDelta("+ " + mn.name, "major");
        flashHud("hudStonesBox");
        AudioFX.play("break");
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.townAct === "rift") {
        openRiftModal();
        return;
      }
      if (btn.dataset.townAct === "challenge_boss") {
        const boss = state.entities.find((x) => x.kind === "boss") || {
          uid: "boss_rematch", kind: "boss", name: "镇坛上古傀儡", elem: "earth", level: 19
        };
        closeTown();
        startBattle(boss);
        return;
      }
      if (btn.dataset.townAct === "arena") {
        const ar = D.ARENAS?.[btn.dataset.arenaId];
        if (!ar) return;
        closeTown();
        startBattle({
          uid: "arena_" + ar.id + "_" + Date.now(),
          kind: "arena",
          name: ar.name + "·" + ar.enemyName,
          elem: ar.enemyElem,
          level: ar.level,
          arena: ar
        });
        return;
      }
      if (btn.dataset.townAct === "tower") {
        const flNum = Number(btn.dataset.towerFloor || 1);
        const fl = D.TOWER_FLOORS?.find((x) => x.floor === flNum);
        if (!fl) return;
        closeTown();
        startBattle({
          uid: "tower_" + fl.floor + "_" + Date.now(),
          kind: "tower",
          name: "镇妖古塔·" + fl.name,
          elem: fl.elem,
          level: fl.level,
          tower: fl
        });
        return;
      }
      if (btn.dataset.donateFac) {
        const res = Sim.donateFaction(state, btn.dataset.donateFac);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("🏛 声望 +30!", "major"); AudioFX.play("bell"); }
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.buy) {
        const itemId = btn.dataset.buy;
        const qty = Number(btn.dataset.qty || 1);
        const unit = Sim.getPrice(state, itemId, openTownLandmark.id || "baiyu", "buy");
        const total = unit * qty;
        if (state.stones < total) { toast("灵石不足！", "danger"); return; }
        state.stones -= total;
        Sim.addItem(state, itemId, qty);
        if (D.FACTIONS?.[openTownLandmark.id]) Sim.addRep(state, openTownLandmark.id, 4);
        floatDelta(`+ ${D.ITEMS[itemId].name} ×${qty} (-${total}石)`, "gain");
        flashHud("hudStonesBox");
        AudioFX.play("coin");
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.sell) {
        const itemId = btn.dataset.sell;
        const qty = Math.min(state.items[itemId] || 0, Number(btn.dataset.qty || 1));
        if (qty <= 0) return;
        const unit = Sim.getPrice(state, itemId, openTownLandmark.id || "baiyu", "sell");
        const total = unit * qty;
        Sim.addItem(state, itemId, -qty);
        state.stones += total;
        if (D.FACTIONS?.[openTownLandmark.id]) Sim.addRep(state, openTownLandmark.id, 4);
        floatDelta(`+${total} 灵石`, "major");
        flashHud("hudStonesBox");
        AudioFX.play("coin");
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.buyGear) {
        const gid = btn.dataset.buyGear;
        const g = D.GEARS[gid];
        if (!g || state.stones < g.price) { toast("灵石不足！", "danger"); return; }
        state.stones -= g.price;
        state.gears.push(gid);
        toast("购得灵饰「" + g.name + "」！可去「灵兽养成」为灵兽佩戴！", "major");
        floatDelta("+ " + g.name, "major");
        flashHud("hudStonesBox");
        AudioFX.play("coin");
        Sim.save(state);
        renderTownBody();
        refreshHud();
        return;
      }
      if (btn.dataset.claimBounty) {
        const res = Sim.completeBounty(state, btn.dataset.claimBounty);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) { floatDelta("✦ 悬赏领赏!", "major"); flashHud("hudStonesBox"); AudioFX.play("break"); }
        Sim.save(state);
        renderTownBody();
        refreshHud();
      }
    });

    // Battle Modal Controls
    el("btnBattlePause").addEventListener("click", () => { activeBattle?.togglePause(); updateBattleHud(); });
    el("btnBattleSpeed").addEventListener("click", () => { activeBattle?.toggleSpeed(); updateBattleHud(); });
    el("btnBattleAuto").addEventListener("click", () => { activeBattle?.toggleAuto(); updateBattleHud(); });
    el("btnBattleFlee").addEventListener("click", () => { activeBattle?.flee(); updateBattleHud(); });
    el("btnBattleDone").addEventListener("click", closeBattle);
    el("battleSkillBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn || !activeBattle) return;
      const res = activeBattle.useAction(btn.dataset.act);
      if (res && !res.ok && res.text) toast(res.text, "danger");
      updateBattleHud();
    });

    // V2: Manual Beast Tactical Command Cards click!
    el("battleCommandDeck")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-cmd-ally]");
      if (!card || !activeBattle) return;
      const res = activeBattle.castBeastSkill?.(card.dataset.cmdAlly, card.dataset.cmdSkill);
      if (res && !res.ok && res.text) toast(res.text, "danger");
      updateBattleHud();
    });

    // V2/V3: Onboarding Flow, Story, Procedural Expeditions, Tournament & Letters UI Event Wiring
    el("btnOnboardGo")?.addEventListener("click", () => {
      const act = el("btnOnboardGo").dataset.obAct;
      if (act === "story") openStoryModal();
      else if (act === "wild") el("btnSeekWild")?.click();
      else if (act === "beasts") openDrawer("beasts");
      else if (act === "expedition_baiyu") openExpeditionModal("baiyu");
    });
    el("btnOnboardSkip")?.addEventListener("click", () => {
      if (!V2) return;
      V2.ensureV2State(state);
      state.onboarding.skipped = true;
      Sim.save(state);
      toast("已跳过启灵指引，可自由闯荡五域大世界！", "normal");
      refreshHud();
    });
    el("btnStoryQuest")?.addEventListener("click", openStoryModal);
    el("btnOpenLetters")?.addEventListener("click", openLetterModal);
    el("btnOpenTournament")?.addEventListener("click", openTournamentModal);
    el("btnCloseStory")?.addEventListener("click", closeStoryModal);
    el("btnCloseExpedition")?.addEventListener("click", closeExpeditionModal);
    el("btnCloseTournament")?.addEventListener("click", closeTournamentModal);
    el("btnCloseLetters")?.addEventListener("click", closeLetterModal);

    el("storyBody")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !V2) return;
      if (btn.dataset.storyJumpSanctuary) {
        closeStoryModal();
        openDrawer("sanctuary");
        return;
      }
      if (btn.dataset.storyCh && btn.dataset.storyChoice) {
        const res = V2.resolveStoryChoice(state, btn.dataset.storyCh, btn.dataset.storyChoice);
        toast(res.text, res.ok ? "major" : "danger");
        if (res.ok) {
          floatDelta("✦ 主线推进！", "major");
          flashHud("hudStonesBox");
          flashHud("hudRealmBtn");
          AudioFX.play("domain_open");
          Sim.save(state);
          renderStoryBody();
          refreshHud();
        }
      }
    });

    el("expeditionBody")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !V2) return;
      if (btn.dataset.expRestart) {
        V2.generateExpedition(state, btn.dataset.expRestart);
        activeExpRoomNodeId = null;
        AudioFX.play("step");
        Sim.save(state);
        renderExpeditionBody();
        return;
      }
      const exp = state.activeExpedition;
      if (!exp) return;
      const def = V2.EXPEDITION_DEFS[exp.townId] || V2.EXPEDITION_DEFS.baiyu;
      const launchExpBattle = (node, extra = {}) => {
        exp.log.unshift("闯入【" + (extra.name || node.name) + "】，迎战秘境强敌！");
        Sim.save(state);
        closeExpeditionModal();
        startBattle({
          uid: "exp_" + node.id + "_" + Date.now(),
          kind: "expedition",
          nodeId: node.id,
          isBoss: node.kind === "boss",
          isElite: node.kind === "elite" || !!extra.isElite,
          isMimic: !!extra.isMimic,
          bossMech: node.bossMech || null,
          name: extra.name || node.enemyName || node.name,
          speciesId: node.speciesId || null,
          art: node.art || null,
          level: extra.level || node.level || exp.lv,
          elem: node.elem || exp.elem,
          expBuffAtk: exp.buffAtk || 1,
          expRelics: [...(exp.relics || [])],
          expMod: exp.mod || null
        });
      };

      if (btn.dataset.expNode) {
        const node = exp.nodes.find((n) => n.id === btn.dataset.expNode);
        if (!node || node.cleared) return;
        exp.currentNodeId = node.id;
        if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
          launchExpBattle(node);
          return;
        }
        activeExpRoomNodeId = node.id;
        AudioFX.play("step");
        renderExpeditionBody();
        return;
      }
      const act = btn.dataset.expAct;
      const room = exp.nodes.find((n) => n.id === activeExpRoomNodeId);
      if (!act || !room) return;
      if (act === "puzzle_elem") {
        room.cleared = true;
        state.stones += 85;
        state.qi += 55;
        state.ownedBooks[def.rewardBook] = (state.ownedBooks[def.rewardBook] || 0) + 1;
        exp.log.unshift("✦ 灵兽巧解五行锁灵阵！获灵石+85、真元+55、兽诀" + (V2.BEAST_BOOKS[def.rewardBook]?.name || "") + "！");
        toast("✦ 巧解秘境机关！夺得珍稀兽诀与重宝！", "major");
        AudioFX.play("break");
      } else if (act === "puzzle_force") {
        room.cleared = true;
        state.stones += 55;
        state.qi += 35;
        for (const b of state.beasts) b.hp = Math.max(15, Math.round(b.hp * 0.85));
        exp.log.unshift("强行破开机关石门，获灵石+55、真元+35。");
        toast("破闸前行！灵石+55、真元+35", "gain");
        AudioFX.play("hit");
      } else if (act === "altar_sacrifice") {
        room.cleared = true;
        state.player.hp = Math.max(20, Math.round(state.player.hp * 0.75));
        for (const b of state.beasts) b.hp = Math.max(15, Math.round(b.hp * 0.75));
        const rel = V2.grantExpeditionRelic(exp);
        if (rel) {
          exp.log.unshift("🩸 以气血献祭古坛，获强力遗物【" + rel.name + "】：" + rel.desc);
          toast("🩸 献祭成功！获秘境遗物【" + rel.name + "】！", "major");
        } else {
          state.stones += 120;
          exp.log.unshift("🩸 遗物已满，古坛回赐灵石 +120！");
          toast("🩸 古坛回赐灵石 +120！", "major");
        }
        AudioFX.play("break");
      } else if (act === "altar_leave") {
        room.cleared = true;
        exp.log.unshift("稳妥绕过太古血祭坛，保全全队状态。");
        AudioFX.play("step");
      } else if (act === "vault_greed") {
        room.cleared = true;
        if (Math.random() < 0.65) {
          state.stones += 120;
          const rel = V2.grantExpeditionRelic(exp);
          exp.log.unshift("🎲 险中夺宝成功！获灵石+120" + (rel ? " 与遗物【" + rel.name + "】！" : "！"));
          toast("🎲 大获全胜！灵石+120" + (rel ? " · 遗物【" + rel.name + "】" : ""), "major");
          AudioFX.play("break");
        } else {
          state.stones += 40;
          state.player.hp = Math.max(20, Math.round(state.player.hp * 0.72));
          for (const b of state.beasts) b.hp = Math.max(15, Math.round(b.hp * 0.72));
          exp.log.unshift("⚠ 触发暗库毒箭机关！全队损血 28%，仓促带出灵石 +40。");
          toast("⚠ 触发毒箭机关！全队受损但仍抢出 40 灵石", "danger");
          AudioFX.play("alert");
        }
      } else if (act === "vault_safe") {
        room.cleared = true;
        state.stones += 55;
        exp.log.unshift("稳妥取走暗库外层灵石 +55。");
        toast("稳健收获：灵石 +55", "gain");
        AudioFX.play("coin");
      } else if (act === "mimic_open") {
        if (Math.random() < 0.5) {
          room.cleared = true;
          state.stones += 95;
          Sim.addItem(state, "spirit_pill", 2);
          exp.log.unshift("🎁 开启朱漆古匣，竟真是前辈遗宝！得灵石+95、聚灵兽丸×2！");
          toast("🎁 开箱大吉！灵石+95 · 聚灵兽丸×2！", "major");
          AudioFX.play("break");
        } else {
          activeExpRoomNodeId = null;
          launchExpBattle(room, { name: "朱漆拟态匣妖", isElite: true, isMimic: true, level: exp.lv + 1 });
          return;
        }
      } else if (act === "mimic_skip") {
        room.cleared = true;
        exp.log.unshift("谨慎避开来历不明的朱漆古匣。");
        AudioFX.play("step");
      } else if (act === "shrine_trial") {
        activeExpRoomNodeId = null;
        launchExpBattle(room, { name: "古修残魂试炼", isElite: true, level: exp.lv + 1 });
        return;
      } else if (act === "shrine_pray") {
        room.cleared = true;
        const realm = Sim.getRealm(state);
        state.player.hp = Math.min(realm.hp, Math.round(state.player.hp + realm.hp * 0.30));
        for (const b of state.beasts) {
          const mx = Sim.effectiveStats(b).maxHp;
          b.hp = Math.min(mx, Math.round(b.hp + mx * 0.30));
        }
        state.qi += 65;
        exp.log.unshift("🕯 虔诚拜谒古修残魂，全队回血 30% · 真元 +65。");
        toast("🕯 残魂赐福：全队回血 30% · 真元 +65", "gain");
        AudioFX.play("heal");
      } else if (act === "stele_deep") {
        room.cleared = true;
        const bKeys = Object.keys(V2.BEAST_BOOKS);
        const pickBk = bKeys[Math.floor(Math.random() * bKeys.length)];
        state.ownedBooks[pickBk] = (state.ownedBooks[pickBk] || 0) + 1;
        state.player.hp = Math.max(20, Math.round(state.player.hp * 0.82));
        exp.log.unshift("✦ 深读残破古碑，悟得兽诀" + V2.BEAST_BOOKS[pickBk].name + "！");
        toast("✦ 参悟古碑得" + V2.BEAST_BOOKS[pickBk].name + "！", "major");
        AudioFX.play("break");
      } else if (act === "stele_safe") {
        room.cleared = true;
        state.qi += 95;
        state.stones += 55;
        exp.log.unshift("稳妥拓印古碑心法，真元+95、灵石+55。");
        toast("拓碑感悟：真元+95 · 灵石+55", "gain");
        AudioFX.play("gather");
      } else if (act === "spring_heal" || act === "spring_drink") {
        room.cleared = true;
        const realm = Sim.getRealm(state);
        state.player.hp = realm.hp;
        for (const b of state.beasts) b.hp = Sim.effectiveStats(b).maxHp;
        exp.log.unshift("🍵 饮用清心灵泉安心休整，全队气血回满 100%！");
        toast("🍵 全队气血已尽数回满！", "major");
        AudioFX.play("heal");
      } else if (act === "spring_forge") {
        room.cleared = true;
        const realm = Sim.getRealm(state);
        state.player.hp = Math.min(realm.hp, Math.round(state.player.hp + realm.hp * 0.2));
        for (const b of state.beasts) {
          const mx = Sim.effectiveStats(b).maxHp;
          b.hp = Math.min(mx, Math.round(b.hp + mx * 0.2));
        }
        exp.buffAtk = +(Math.min(1.5, (exp.buffAtk || 1) + 0.20)).toFixed(2);
        exp.log.unshift("⚔ 以灵泉淬炼锋芒！本趟秘境全队攻击提升至 " + Math.round(exp.buffAtk * 100) + "%！");
        toast("⚔ 淬锋成功！本趟秘境全队攻 +20%！", "major");
        AudioFX.play("break");
      } else if (act === "merch_book") {
        const bk = V2.BEAST_BOOKS[btn.dataset.bookId];
        const p = Math.round((bk?.price || 110) * 0.75);
        if (!bk || state.stones < p) { toast("灵石不足！", "danger"); return; }
        state.stones -= p;
        state.ownedBooks[bk.id] = (state.ownedBooks[bk.id] || 0) + 1;
        room.cleared = true;
        exp.log.unshift("🏪 从秘境鬼商处 75 折购得" + bk.name + "！");
        toast("淘得兽诀" + bk.name + "！", "major");
        AudioFX.play("coin");
      } else if (act === "merch_relic") {
        if (state.stones < 65) { toast("灵石不足 65！", "danger"); return; }
        state.stones -= 65;
        const rel = V2.grantExpeditionRelic(exp);
        room.cleared = true;
        if (rel) {
          exp.log.unshift("🏪 65 灵石淘得【秘境遗物·" + rel.name + "】：" + rel.desc);
          toast("✦ 淘得秘境遗物【" + rel.name + "】！", "major");
        } else {
          Sim.addItem(state, "heaven_pill", 1);
          exp.log.unshift("🏪 遗物已齐，鬼商改赠「天品洗髓丹」×1！");
          toast("✦ 改赠天品洗髓丹×1！", "major");
        }
        AudioFX.play("coin");
      } else if (act === "merch_pills") {
        if (state.stones < 45) { toast("灵石不足！", "danger"); return; }
        state.stones -= 45;
        Sim.addItem(state, "spirit_pill", 2);
        Sim.addItem(state, "thunder_talisman", 2);
        room.cleared = true;
        exp.log.unshift("🏪 购得补给包（聚灵兽丸×2、引雷符×2）！");
        toast("已购入秘境补给包！", "gain");
        AudioFX.play("coin");
      } else if (act === "merch_leave") {
        room.cleared = true;
        exp.log.unshift("挥手辞别秘境鬼商。");
        AudioFX.play("step");
      }
      activeExpRoomNodeId = null;
      Sim.save(state);
      renderExpeditionBody();
      refreshHud();
    });

    el("tournamentBody")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !V2) return;
      if (btn.dataset.trClose) { closeTournamentModal(); return; }
      if (btn.dataset.trFight) {
        const tr = state.activeTournament;
        const m = tr?.matches?.[tr.roundIdx];
        if (!m) return;
        closeTournamentModal();
        startBattle({
          uid: "tour_" + tr.edition + "_" + m.round + "_" + Date.now(),
          kind: "tournament",
          round: m.round,
          name: "五域大比·" + m.title + " vs " + m.foe.name,
          foe: m.foe,
          elem: m.foe.elem,
          level: m.level
        });
      }
    });

    el("letterBody")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-claim-letter]");
      if (!btn || !V2) return;
      const res = V2.claimLetter(state, btn.dataset.claimLetter);
      toast(res.text, res.ok ? "major" : "danger");
      if (res.ok) {
        floatDelta("✉ 收礼回信！", "major");
        flashHud("hudStonesBox");
        AudioFX.play("coin");
        Sim.save(state);
        renderLetterBody();
        refreshHud();
      }
    });

    // Click enemy on Battle Canvas to switch Focus Fire target!
    battleCanvas.addEventListener("pointerdown", (e) => {
      if (!activeBattle || activeBattle.isFinished()) return;
      const rect = battleCanvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const locked = activeBattle.selectEnemyAt?.(nx, ny);
      if (locked) toast("🎯 全队集火锁定「" + locked.name + "」", "normal");
    });

    // Big Map Canvas Interaction (Click to walk / interact, Drag to pan, Wheel to zoom)
    let isPanning = false;
    let panStart = null;
    mapCanvas.addEventListener("contextmenu", (e) => e.preventDefault());
    mapCanvas.addEventListener("pointerdown", (e) => {
      if (e.button === 2) {
        isPanning = true;
        panStart = { x: e.clientX, y: e.clientY, camX: mapView.cam.x, camY: mapView.cam.y };
        mapView.cam.followPlayer = false;
        return;
      }
      if (e.button !== 0) return;
      const rect = mapCanvas.getBoundingClientRect();
      const w = mapView.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const hit = mapView.hitTest(state, w.x, w.y);

      if (hit.type === "locked_domain") {
        notifyDomainLocked(hit.domain, hit.x, hit.y);
      } else if (hit.type === "landmark") {
        const lm = hit.target;
        const dist = Math.hypot(state.player.x - lm.x, state.player.y - lm.y);
        if ((lm.kind === "town" || lm.kind === "secret") && dist <= lm.radius + 58) {
          openTown(lm);
        } else {
          walkTo(lm.x, lm.y + 24, "前往 " + lm.name, (lm.kind === "town" || lm.kind === "secret") ? { type: "landmark", target: lm } : null);
        }
      } else if (hit.type === "entity") {
        const ent = hit.target;
        if (ent.kind === "caravan") {
          const dist = Math.hypot(state.player.x - ent.x, state.player.y - ent.y);
          if (dist <= 65) openTown(ent);
          else walkTo(ent.x, ent.y, "截住 " + ent.name, { type: "caravan", target: ent });
        } else if (ent.kind === "npc") {
          const dist = Math.hypot(state.player.x - ent.x, state.player.y - ent.y);
          if (dist <= 65) openNpcModal(ent.npcId);
          else walkTo(ent.x, ent.y, "拜访 → " + ent.name, { type: "npc", target: ent }, true);
        } else if (ent.kind === "omen") {
          const dist = Math.hypot(state.player.x - ent.x, state.player.y - ent.y);
          if (dist <= 55) openOmen(ent);
          else walkTo(ent.x, ent.y, "✦ 探访 " + ent.name, null, true);
        } else {
          walkTo(ent.x, ent.y, ent.kind === "resource" ? "采集 " + ent.name : "交锋 → " + ent.name);
        }
      } else {
        walkTo(hit.x, hit.y);
      }
    });

    mapCanvas.addEventListener("pointermove", (e) => {
      const rect = mapCanvas.getBoundingClientRect();
      if (isPanning && panStart) {
        mapView.cam.x = panStart.camX - (e.clientX - panStart.x) / mapView.cam.zoom;
        mapView.cam.y = panStart.camY - (e.clientY - panStart.y) / mapView.cam.zoom;
        return;
      }
      const hit = mapView.setHover(state, e.clientX - rect.left, e.clientY - rect.top);
      mapCanvas.style.cursor = hit.type === "locked_domain" ? "not-allowed" : hit.type === "ground" ? "crosshair" : "pointer";
    });
    window.addEventListener("pointerup", () => { isPanning = false; panStart = null; });

    mapCanvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      mapView.zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });

    // Interactive Minimap Click -> Walk cleanly inside progressively revealed territory!
    minimapCanvas.addEventListener("pointerdown", (e) => {
      const rect = minimapCanvas.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const target = mapView.minimapToWorld(state, nx, ny);
      walkTo(target.x, target.y, "远行寻路");
    });

    // Keyboard Hotkeys (WASD movement, Space pause, 1-6 battle skills, Esc close modals)
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      keys[e.code] = true;

      if (e.code === "Escape") {
        if (openDrawerTab) closeDrawer();
        else if (openTownLandmark) closeTown();
        else if (openOmenEntity) closeOmen();
        else if (openNpcId) closeNpcModal();
        else if (openAuctionFlag) closeAuctionModal();
        else if (openRiftFlag) closeRiftModal();
        else if (openStoryFlag) closeStoryModal();
        else if (openExpeditionFlag) closeExpeditionModal();
        else if (openTournamentFlag) closeTournamentModal();
        else if (openLettersFlag) closeLetterModal();
        else if (!el("originModal").classList.contains("hidden")) closeOriginModal();
        return;
      }

      if (activeBattle) {
        if (activeBattle.isFinished()) {
          if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); closeBattle(); }
          return;
        }
        if (e.code === "Space") { e.preventDefault(); activeBattle.togglePause(); updateBattleHud(); return; }
        const mapActs = { Digit1: "guard", Digit2: "splash", Digit3: "thunder_talisman", Digit4: "frost_net", Digit5: "fusion", Digit6: "capture" };
        if (mapActs[e.code]) {
          activeBattle.useAction(mapActs[e.code]);
          updateBattleHud();
          return;
        }
        const cmdKeys = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3, KeyT: 4, KeyY: 5 };
        if (cmdKeys[e.code] !== undefined) {
          const deck = activeBattle.getCommandDeck?.() || [];
          const pick = deck[cmdKeys[e.code]];
          if (pick) {
            const res = activeBattle.castBeastSkill?.(pick.allyId, pick.skillId);
            if (res && !res.ok && res.text) toast(res.text, "danger");
            updateBattleHud();
          }
        }
        return;
      }

      const blockingModal = openTownLandmark || openOmenEntity || openNpcId || openAuctionFlag || openRiftFlag || openStoryFlag || openExpeditionFlag || openTournamentFlag || openLettersFlag || openSaintPayload || !el("originModal").classList.contains("hidden");
      if (!blockingModal && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const drawerHotkeys = { KeyB: "beasts", KeyC: "sanctuary", KeyI: "alchemy", KeyQ: "bounties" };
        if (drawerHotkeys[e.code]) {
          e.preventDefault();
          const targetTab = drawerHotkeys[e.code];
          if (openDrawerTab === targetTab) closeDrawer();
          else openDrawer(targetTab);
          return;
        }
        if (!openDrawerTab) {
          if (e.code === "Space") {
            e.preventDefault();
            setSpeed(state.speed === 0 ? (savedSpeedBeforeModal || 1) : 0);
          } else if (e.code === "KeyM") {
            e.preventDefault();
            el("btnMeditate")?.click();
          } else if (e.code === "KeyH") {
            e.preventDefault();
            el("btnRecenter")?.click();
          } else if (e.code === "KeyE" || e.code === "Enter") {
            const { lm, dist } = nearestLandmark();
            if (dist <= lm.radius + 58 && (lm.kind === "town" || lm.kind === "secret")) {
              e.preventDefault();
              openTown(lm);
            }
          }
        }
      }
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  }

  // ==================== 60FPS MAIN LOOP ====================
  let lastFrame = performance.now();
  let hudAccum = 0;
  let saveAccum = 0;

  function frame(now) {
    const dtReal = Math.min(0.08, (now - lastFrame) / 1000);
    lastFrame = now;

    if (activeBattle) {
      activeBattle.tick(dtReal);
      const bctx = battleCanvas.getContext("2d");
      activeBattle.render(bctx, battleCanvas.width, battleCanvas.height);
      hudAccum += dtReal;
      if (hudAccum >= 0.1) {
        hudAccum = 0;
        updateBattleHud();
      }
    } else {
      Sim.tick(state, dtReal, keys, {
        onToast: (msg, tone) => toast(msg, tone),
        onBoundaryBlocked: (dom) => notifyDomainLocked(dom, state.player.x, state.player.y),
        onGather: (ent) => {
          AudioFX.play("gather");
          mapView.addPopup(ent.x, ent.y, "+ " + ent.name + " ×1", "gain");
          toast("采得「" + ent.name + "」×1", "gain");
        },
        onOmen: (ent) => openOmen(ent),
        onEncounter: (ent) => startBattle(ent)
      });

      // V2: Real Exploration Fog-of-War, Landmark Discoveries & Autonomous NPC World Sim!
      V2?.tickLivingWorld?.(state, dtReal, {
        onDiscover: (lm, msg) => {
          AudioFX.play("bell");
          mapView.addRipple(lm.x, lm.y, "major");
          mapView.addPopup(lm.x, lm.y, "✦ 发现 " + lm.name, "major");
          toast(msg, "major");
        },
        onLetter: (_lt, msg) => {
          AudioFX.play("bell");
          toast(msg, "major");
        },
        onNpcDeed: (rumor) => showRumorTicker(rumor)
      });

      // Check pending landmark/caravan interaction upon arrival!
      if (pendingInteract) {
        if (pendingInteract.type === "landmark") {
          const lm = pendingInteract.target;
          if (Math.hypot(state.player.x - lm.x, state.player.y - lm.y) <= lm.radius + 46) {
            openTown(lm);
          }
        } else if (pendingInteract.type === "npc") {
          const n = pendingInteract.target;
          state.player.targetX = n.x;
          state.player.targetY = n.y;
          if (Math.hypot(state.player.x - n.x, state.player.y - n.y) <= 52) {
            openNpcModal(n.npcId);
          }
        } else if (pendingInteract.type === "caravan") {
          const c = pendingInteract.target;
          // Track moving caravan
          state.player.targetX = c.x;
          state.player.targetY = c.y;
          if (Math.hypot(state.player.x - c.x, state.player.y - c.y) <= 46) {
            openTown(c);
          }
        }
      }

      mapView.updateAndDraw(state, dtReal);

      hudAccum += dtReal;
      if (hudAccum >= 0.2) {
        hudAccum = 0;
        refreshHud();
        if (openDrawerTab === "sanctuary") renderDrawerBody(false);
      }
      saveAccum += dtReal;
      if (saveAccum >= 6) {
        saveAccum = 0;
        Sim.save(state);
      }
    }

    requestAnimationFrame(frame);
  }

  // ==================== BOOTSTRAP ====================
  // Decorate Battle Skill Bar buttons with crisp Codex SVG icons
  const battleSkillIcons = {
    guard: "stone_plate",
    splash: "water_skin",
    thunder_talisman: "thunder_talisman",
    frost_net: "frost_net",
    fusion: "tri_squad",
    capture: "capture_seal"
  };
  for (const [act, iconId] of Object.entries(battleSkillIcons)) {
    const nameEl = document.querySelector(`#battleSkillBar [data-act="${act}"] .sk-name`);
    if (nameEl && window.WorldIcons?.svg) {
      nameEl.innerHTML = `${ico(iconId, 15)}<span>${esc(nameEl.textContent)}</span>`;
    }
  }

  V2?.ensureV2State?.(state);
  mapView = MapRenderer.create(mapCanvas, minimapCanvas);
  mapView.centerOn(state.player.x, state.player.y, true);
  wireEvents();
  syncSpeedButtons();
  refreshHud();
  requestAnimationFrame(frame);
})();
