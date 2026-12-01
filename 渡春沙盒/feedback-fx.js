(() => {
  "use strict";

  const Data = window.SandboxData;
  let lastPoint = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 };
  let recentGainedItems = new Set();
  let recentGainedBeasts = new Set();

  // Track last pointer click / drop position globally
  window.addEventListener("pointerdown", (ev) => {
    lastPoint = { x: ev.clientX, y: ev.clientY };
  }, true);
  window.addEventListener("drop", (ev) => {
    lastPoint = { x: ev.clientX, y: ev.clientY };
  }, true);

  function ensureLayer() {
    let layer = document.getElementById("fx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "fx-layer";
      layer.className = "fx-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.append(layer);
    }
    return layer;
  }

  function pointOf(anchorEl) {
    if (anchorEl && anchorEl.getBoundingClientRect) {
      const r = anchorEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { x: r.left + r.width * 0.5, y: r.top + Math.min(r.height * 0.35, 36) };
      }
    }
    return {
      x: Math.max(80, Math.min(window.innerWidth - 80, lastPoint.x || window.innerWidth * 0.5)),
      y: Math.max(80, Math.min(window.innerHeight - 120, lastPoint.y || window.innerHeight * 0.45))
    };
  }

  function spawnRipple(x, y, tone = "normal") {
    const layer = ensureLayer();
    const ring = document.createElement("span");
    ring.className = "fx-ripple fx-ripple-" + tone;
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    layer.append(ring);
    setTimeout(() => ring.remove(), 620);
  }

  function spawnFloat(text, opts = {}) {
    const layer = ensureLayer();
    const pt = opts.x !== undefined ? { x: opts.x, y: opts.y } : pointOf(opts.anchor);
    const delay = opts.delay || 0;
    setTimeout(() => {
      const tag = document.createElement("div");
      tag.className = "fx-float fx-tone-" + (opts.tone || "gain");
      tag.textContent = text;
      const jitterX = (opts.offsetX || 0);
      const jitterY = (opts.offsetY || 0);
      tag.style.left = Math.max(70, Math.min(window.innerWidth - 150, pt.x + jitterX)) + "px";
      tag.style.top = Math.max(60, Math.min(window.innerHeight - 90, pt.y + jitterY)) + "px";
      layer.append(tag);
      setTimeout(() => tag.remove(), 1250);
    }, delay);
  }

  function pulseEl(el, cls = "fx-pop") {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function shakeEl(el, reasonText) {
    if (el) pulseEl(el, "fx-shake");
    if (reasonText) {
      const pt = pointOf(el);
      spawnRipple(pt.x, pt.y, "warn");
      spawnFloat(reasonText, { x: pt.x, y: pt.y - 10, tone: "warn" });
    }
  }

  function captureSnapshot(state) {
    if (!state) return null;
    return {
      day: state.day,
      half: state.half,
      regionId: state.regionId,
      stones: state.stones,
      debt: state.debt,
      realm: state.realm,
      qi: state.qi,
      stamina: state.stamina,
      appraise: state.appraise,
      items: { ...state.items },
      soil: state.sanctuary?.soil,
      eggProgress: state.sanctuary?.egg ? state.sanctuary.egg.progress : null,
      cauldron: state.sanctuary?.cauldron || null,
      farmSeed: state.sanctuary?.farm ? state.sanctuary.farm.seedId : null,
      beasts: (state.beasts || []).map((b) => ({
        uid: b.uid,
        name: b.name,
        hp: b.hp,
        maxHp: b.maxHp,
        atk: b.atk,
        bond: b.bond,
        mastery: b.mastery,
        evolvedId: b.evolvedId,
        skillCount: (b.skills || []).length,
        mentor: b.mentor
      })),
      alliesCount: (state.relations?.allies || []).length,
      grudgesCount: (state.relations?.grudges || []).length
    };
  }

  function computeDiff(before, after) {
    const chips = []; // { text, tone, hudId? }
    const gainedItems = new Set();
    const gainedBeasts = new Set();
    if (!before || !after) return { chips, gainedItems, gainedBeasts };

    const dStones = after.stones - before.stones;
    if (dStones !== 0) {
      chips.push({ text: "灵石 " + (dStones > 0 ? "+" : "") + dStones, tone: dStones > 0 ? "gold" : "cost", hudId: "hud-stones" });
    }
    const dQi = after.qi - before.qi;
    if (dQi > 0) {
      chips.push({ text: "真元 +" + dQi, tone: "spirit", hudId: "hud-realm" });
    }
    if (after.realm > before.realm) {
      chips.push({ text: "✦ 境界突破！", tone: "major", hudId: "hud-realm" });
    }
    const dStam = after.stamina - before.stamina;
    if (dStam !== 0) {
      chips.push({ text: "体力 " + (dStam > 0 ? "+" : "") + dStam, tone: dStam > 0 ? "gain" : "muted", hudId: "hud-stamina" });
    }
    if (after.regionId !== before.regionId) {
      chips.push({ text: "抵达 " + (Data.REGIONS[after.regionId]?.name || ""), tone: "spirit", hudId: "hud-region" });
    }
    if (after.day !== before.day || after.half !== before.half) {
      chips.push({ text: "第" + after.day + "日 · " + (after.half === 0 ? "上午" : "傍晚"), tone: "muted", hudId: "hud-time" });
    }
    if (after.appraise > before.appraise) {
      chips.push({ text: "辨材 +" + (after.appraise - before.appraise), tone: "spirit" });
    }

    // Item deltas
    const allItemIds = new Set([...Object.keys(before.items), ...Object.keys(after.items)]);
    for (const id of allItemIds) {
      const diff = (after.items[id] || 0) - (before.items[id] || 0);
      const name = Data.ITEMS[id]?.name || id;
      if (diff > 0) {
        gainedItems.add(id);
        chips.push({ text: "+ " + name + " ×" + diff, tone: "gold" });
      } else if (diff < 0) {
        chips.push({ text: "- " + name + " ×" + Math.abs(diff), tone: "muted" });
      }
    }

    // Beast deltas
    const beforeMap = new Map(before.beasts.map((b) => [b.uid, b]));
    for (const b of after.beasts) {
      const prev = beforeMap.get(b.uid);
      if (!prev) {
        gainedBeasts.add(b.uid);
        chips.push({ text: "✦ 新伙伴：" + b.name, tone: "major" });
        continue;
      }
      if (b.evolvedId && b.evolvedId !== prev.evolvedId) {
        gainedBeasts.add(b.uid);
        chips.push({ text: "✦ 破茧进化：" + b.name, tone: "major" });
      }
      if ((b.skills?.length || 1) > prev.skillCount) {
        gainedBeasts.add(b.uid);
        chips.push({ text: "✦ " + b.name + "领悟新招！", tone: "major" });
      }
      if (b.mentor && b.mentor !== prev.mentor) {
        gainedBeasts.add(b.uid);
        chips.push({ text: "✦ 拜师" + b.mentor, tone: "major" });
      }
      const dBond = b.bond - prev.bond;
      const dMast = b.mastery - prev.mastery;
      if (dBond !== 0) {
        gainedBeasts.add(b.uid);
        chips.push({ text: b.name + " 亲密 " + (dBond > 0 ? "+" : "") + dBond, tone: dBond > 0 ? "gain" : "warn" });
      }
      if (dMast > 0) {
        gainedBeasts.add(b.uid);
        chips.push({ text: b.name + " 熟练 +" + dMast, tone: "spirit" });
      }
      if (b.atk > prev.atk) {
        chips.push({ text: b.name + " 攻 +" + (b.atk - prev.atk), tone: "gold" });
      }
    }

    // Sanctuary deltas
    if (after.sanctuary?.soil !== before.soil) {
      chips.push({ text: "空间地脉 → " + after.sanctuary.soilName, tone: "spirit" });
    }
    const newEgg = after.sanctuary?.egg ? after.sanctuary.egg.progress : null;
    if (newEgg !== null && newEgg !== before.eggProgress) {
      chips.push({ text: "兽卵温养 " + newEgg + "%", tone: "gold" });
    }
    if (after.sanctuary?.farm && after.sanctuary.farm.seedId !== before.farmSeed) {
      chips.push({ text: "灵田种下 " + (Data.ITEMS[after.sanctuary.farm.seedId]?.name || ""), tone: "gain" });
    }
    if ((after.relations?.allies?.length || 0) > before.alliesCount) {
      chips.push({ text: "✦ 江湖新结恩义", tone: "major" });
    }
    if ((after.relations?.grudges?.length || 0) > before.grudgesCount) {
      chips.push({ text: "⚔ 江湖结下仇怨", tone: "warn" });
    }

    return { chips, gainedItems, gainedBeasts };
  }

  function emitDiff(before, after, opts = {}) {
    const { chips, gainedItems, gainedBeasts } = computeDiff(before, after);
    recentGainedItems = gainedItems;
    recentGainedBeasts = gainedBeasts;

    const pt = pointOf(opts.anchor);
    const hasMajor = chips.some((c) => c.tone === "major" || c.tone === "gold");
    const hasWarn = opts.ok === false || chips.some((c) => c.tone === "warn");
    spawnRipple(pt.x, pt.y, hasWarn ? "warn" : hasMajor ? "major" : "normal");

    // Stagger crisp floating badges near pointer with zero vertical overlap
    const floatChips = chips.filter((c) => c.tone !== "muted").slice(0, 4);
    if (!floatChips.length && opts.fallbackLabel) {
      spawnFloat(opts.fallbackLabel, { x: pt.x, y: pt.y - 14, tone: opts.ok === false ? "warn" : "spirit" });
    } else {
      floatChips.forEach((c, idx) => {
        spawnFloat(c.text, {
          x: pt.x,
          y: pt.y - 16 - idx * 34,
          offsetX: 0,
          delay: idx * 70,
          tone: c.tone
        });
      });
    }

    // Pulse affected HUD pills
    const pulsedHud = new Set();
    for (const c of chips) {
      if (c.hudId && !pulsedHud.has(c.hudId)) {
        pulsedHud.add(c.hudId);
        pulseEl(document.getElementById(c.hudId), c.tone === "warn" || c.tone === "cost" ? "hud-flash-cost" : "hud-flash");
      }
    }

    // Pulse banner & render structured outcome pills
    const banner = document.getElementById("story-banner");
    if (banner) {
      pulseEl(banner, hasMajor ? "banner-major" : hasWarn ? "banner-warn" : "banner-flash");
    }
    renderBannerChips(chips);

    // Clear recent glow markers after animation completes
    setTimeout(() => {
      recentGainedItems = new Set();
      recentGainedBeasts = new Set();
    }, 1500);

    return chips;
  }

  function renderBannerChips(chips) {
    const wrap = document.getElementById("banner-chips");
    if (!wrap) return;
    wrap.replaceChildren();
    if (!chips || !chips.length) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    for (const c of chips.slice(0, 7)) {
      const span = document.createElement("span");
      span.className = "delta-pill delta-" + c.tone;
      span.textContent = c.text;
      wrap.append(span);
    }
  }

  function isRecentlyGainedItem(id) {
    return recentGainedItems.has(id);
  }
  function isRecentlyGainedBeast(uid) {
    return recentGainedBeasts.has(uid);
  }

  window.SandboxFX = {
    captureSnapshot,
    computeDiff,
    emitDiff,
    spawnRipple,
    spawnFloat,
    pulseEl,
    shakeEl,
    renderBannerChips,
    isRecentlyGainedItem,
    isRecentlyGainedBeast
  };
})();
