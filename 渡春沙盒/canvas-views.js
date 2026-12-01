(() => {
  "use strict";

  const Data = window.SandboxData;
  const Engine = window.SandboxEngine;
  const Audio = window.SandboxAudio;

  // ==================== 1. 水墨山河活卷沙盘 Canvas ====================
  function createInkMap(canvas, getState, onSelectRegion) {
    let rafId = null;
    let hoveredId = null;
    let selectedId = null;
    let t = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function regionCoords(w, h, id) {
      const p = Data.REGIONS[id].mapPos;
      return { x: p.x * w, y: p.y * h };
    }

    function drawMountain(ctx, cx, cy, s) {
      ctx.beginPath();
      ctx.moveTo(cx - s, cy + s * 0.4);
      ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.65, cx, cy - s * 0.55);
      ctx.quadraticCurveTo(cx + s * 0.35, cy - s * 0.4, cx + s, cy + s * 0.4);
      ctx.strokeStyle = "rgba(235,231,218,0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    function draw() {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) return;
      const ctx = canvas.getContext("2d");
      const state = getState();
      const season = Engine.getSeason(state);

      ctx.clearRect(0, 0, w, h);

      // Parchment ink wash background
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.5, w * 0.72);
      grad.addColorStop(0, "#1c1f1c");
      grad.addColorStop(1, "#101210");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle ink contour mountains & rivers
      drawMountain(ctx, w * 0.72, h * 0.25, 84);
      drawMountain(ctx, w * 0.63, h * 0.32, 58);
      drawMountain(ctx, w * 0.19, h * 0.23, 62);

      // Winding river connecting baiyu -> beize
      const pBaiyu = regionCoords(w, h, "baiyu");
      const pBeize = regionCoords(w, h, "beize");
      const pQilei = regionCoords(w, h, "qilei");
      const pXiyan = regionCoords(w, h, "xiyan");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(w * 0.05, h * 0.76);
      ctx.bezierCurveTo(pBaiyu.x, pBaiyu.y + 18, w * 0.52, h * 0.8, pBeize.x + 28, pBeize.y);
      ctx.bezierCurveTo(w * 0.88, h * 0.66, w * 0.94, h * 0.8, w * 0.98, h * 0.75);
      ctx.strokeStyle = "rgba(220,224,214,0.15)";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "rgba(242,238,229,0.22)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Routes between all 4 regions (animated beast migration trails)
      const routes = [
        [pBaiyu, pBeize, "鼋道水路"],
        [pBaiyu, pQilei, "雷岭山道"],
        [pBaiyu, pXiyan, "西盐商路"],
        [pXiyan, pQilei, "北麓猎径"],
        [pQilei, pBeize, "岭下泽径"]
      ];
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -t * 16;
      for (const [a, b] of routes) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 14;
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = "rgba(235,231,218,0.24)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();

      // Animated beast herd pulses moving along beast trails
      const pulseRatio = 0.18 + ((t * 0.07) % 0.64);
      const drawPulseDot = (a, b, label) => {
        const u = pulseRatio;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 22;
        const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
        const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
        ctx.save();
        ctx.shadowColor = "#101210";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(243,239,230,0.85)";
        ctx.fill();
        ctx.font = "11px sans-serif";
        ctx.fillStyle = "rgba(218,215,204,0.88)";
        ctx.fillText(label, x + 8, y - 6);
        ctx.restore();
      };
      if (season.id === "spring") drawPulseDot(pBeize, pBaiyu, "鼋群溯河");
      else if (season.id === "thunder") drawPulseDot(pXiyan, pQilei, "雷鹿越岭");
      else if (season.id === "drought") drawPulseDot(pBaiyu, pXiyan, "盐队寻井");
      else drawPulseDot(pQilei, pBeize, "寒泽迁巢");

      // Draw Region Nodes (including secret 5th region 青冥古秘境!)
      for (const reg of Object.values(Data.REGIONS)) {
        const pt = regionCoords(w, h, reg.id);
        const unlocked = Engine.isRegionUnlocked(state, reg.id);
        const isHere = state.regionId === reg.id;
        const isHot = hoveredId === reg.id || selectedId === reg.id;

        if (!unlocked) {
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(235,231,218,0.28)";
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(181,179,168,0.55)";
          ctx.font = "12px 'Songti SC', serif";
          ctx.fillText("？隐秘祖地（未启）", pt.x, pt.y + 28);
          ctx.restore();
          continue;
        }

        // Outer ripple for current location or secret realm
        if (isHere || reg.id === "qingming") {
          const r = 18 + ((t * 14) % 18);
          const alpha = Math.max(0, (isHere ? 0.55 : 0.35) - ((t * 14) % 18) / 34);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(243,239,230," + alpha.toFixed(2) + ")";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Main seal circle
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHot ? 17 : 14, 0, Math.PI * 2);
        ctx.fillStyle = isHere ? "#f3efe6" : isHot ? "#2d312c" : "#181b18";
        ctx.fill();
        ctx.strokeStyle = isHere || isHot ? "#f3efe6" : "rgba(243,239,230,0.48)";
        ctx.lineWidth = isHere ? 2 : 1.3;
        ctx.stroke();

        // Inner character
        ctx.fillStyle = isHere ? "#111311" : "#f3efe6";
        ctx.font = "600 13px 'Songti SC', serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(reg.name[0], pt.x, pt.y + 0.5);

        // Region title & NPC presence markers
        ctx.save();
        ctx.shadowColor = "#0c0e0c";
        ctx.shadowBlur = 7;
        ctx.textAlign = "center";
        ctx.fillStyle = "#f3efe6";
        ctx.font = "500 15px 'Songti SC', serif";
        ctx.fillText(reg.name + (isHere ? "（身在此处）" : ""), pt.x, pt.y + 30);

        const npcsHere = Object.entries(state.npcState)
          .filter(([, ns]) => ns.region === reg.id)
          .map(([id]) => Data.NPCS[id].name.slice(-2));
        const hasHotArc =
          (reg.id === "baiyu" && state.arcs?.oldRiver?.stage === 1) ||
          (reg.id === "qilei" && state.arcs?.thunderTrial?.stage === 2) ||
          (reg.id === "xiyan" && (state.arcs?.saltWell?.stage === 1 || state.arcs?.saltWell?.stage === 2));
        const subLine = (hasHotArc ? "⚡大事发生中 · " : "") +
          (npcsHere.length ? "在场：" + npcsHere.join(" · ") : "野境无市") +
          (state.sonarDiscovered[reg.id] ? " · ✦声呐已探" : "");
        ctx.fillStyle = hasHotArc ? "#f3efe6" : "rgba(210,207,196,0.92)";
        ctx.font = "11px sans-serif";
        ctx.fillText(subLine, pt.x, pt.y + 48);
        ctx.restore();
      }
      ctx.textAlign = "start";
    }

    function pickRegion(ev) {
      const rect = canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      for (const reg of Object.values(Data.REGIONS)) {
        const pt = regionCoords(rect.width, rect.height, reg.id);
        if (Math.hypot(x - pt.x, y - pt.y) <= 34) return reg.id;
      }
      return null;
    }

    canvas.addEventListener("pointermove", (ev) => {
      hoveredId = pickRegion(ev);
      canvas.style.cursor = hoveredId ? "pointer" : "default";
    });
    canvas.addEventListener("click", (ev) => {
      const id = pickRegion(ev);
      if (id) {
        selectedId = id;
        Audio.play("card");
        onSelectRegion(id);
      }
    });

    function loop() {
      t += 0.016;
      draw();
      rafId = requestAnimationFrame(loop);
    }

    return {
      start() {
        resize();
        if (!rafId) loop();
      },
      stop() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      },
      resize
    };
  }

  // ==================== 2. 实时节律共息 Canvas ====================
  function createBreathGame(canvas, beast, hasManual, onTickHud, onFinish) {
    let rafId = null;
    let running = false;
    let holding = false;
    let playerY = 0.5;
    let elapsed = 0;
    const DURATION = 9.5;
    let goodTime = 0;
    let totalTime = 0;
    let sonarRings = [];
    let lastSonarAt = 0;

    const sp = beast ? Data.BEAST_SPECIES[beast.speciesId] : null;
    const rhythm = sp ? sp.rhythm : { speed: 1.45, shape: "tide", label: "灵脉温养" };
    const tolerance = hasManual ? 0.28 : 0.22;

    function waveAt(sec) {
      const s = sec * rhythm.speed;
      if (rhythm.shape === "spark") {
        return 0.5 + 0.34 * Math.sin(s * 1.4) + 0.1 * Math.sin(s * 3.8);
      }
      if (rhythm.shape === "hop") {
        return 0.5 + 0.3 * Math.sin(s * 1.6) + 0.12 * Math.cos(s * 3.2);
      }
      if (rhythm.shape === "bell") {
        return 0.5 + 0.35 * Math.sin(s * 0.9);
      }
      return 0.5 + 0.34 * Math.sin(s * 1.15);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function renderFrame(dt) {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) return;
      const ctx = canvas.getContext("2d");

      // Player ink ring rises when holding (吸气), falls smoothly when releasing (呼气)
      const targetDir = holding ? -1 : 1;
      playerY = Math.max(0.12, Math.min(0.88, playerY + targetDir * dt * 0.72));

      const targetY = 1 - waveAt(elapsed);
      const diff = Math.abs(playerY - targetY);
      const inSync = diff <= tolerance;
      totalTime += dt;
      if (inSync) {
        goodTime += dt;
        if (elapsed - lastSonarAt > 0.65) {
          lastSonarAt = elapsed;
          sonarRings.push({ x: w * 0.38, y: playerY * h, r: 10, a: 0.85 });
          Audio.play("breath");
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#121412";
      ctx.fillRect(0, 0, w, h);

      // Subtle horizontal grid lines
      ctx.strokeStyle = "rgba(243,239,230,0.08)";
      ctx.lineWidth = 1;
      for (const ratio of [0.25, 0.5, 0.75]) {
        ctx.beginPath();
        ctx.moveTo(0, h * ratio);
        ctx.lineTo(w, h * ratio);
        ctx.stroke();
      }

      // Draw scrolling beast wave
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const tOffset = (x - w * 0.38) / (w * 0.22);
        const y = (1 - waveAt(elapsed + tOffset)) * h;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = inSync ? "rgba(243,239,230,0.92)" : "rgba(200,198,188,0.48)";
      ctx.lineWidth = inSync ? 2.6 : 1.8;
      ctx.stroke();

      // Tolerance band at marker x
      const mx = w * 0.38;
      ctx.fillStyle = inSync ? "rgba(243,239,230,0.14)" : "rgba(243,239,230,0.05)";
      ctx.fillRect(mx - 16, (targetY - tolerance) * h, 32, tolerance * 2 * h);

      // Target dot on wave
      ctx.beginPath();
      ctx.arc(mx, targetY * h, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#f3efe6";
      ctx.fill();

      // Expanding sonar rings
      sonarRings = sonarRings.filter((ring) => ring.a > 0.03);
      for (const ring of sonarRings) {
        ring.r += dt * 115;
        ring.a -= dt * 0.7;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(243,239,230," + Math.max(0, ring.a).toFixed(2) + ")";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Player breath ring
      ctx.beginPath();
      ctx.arc(mx, playerY * h, 14, 0, Math.PI * 2);
      ctx.strokeStyle = inSync ? "#ffffff" : "#9c9a90";
      ctx.lineWidth = inSync ? 2.8 : 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, playerY * h, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = holding ? "#f3efe6" : "#8b897f";
      ctx.fill();

      // Live impossible-to-miss directional hint right on canvas!
      ctx.save();
      ctx.font = "600 14px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = inSync ? "#ffffff" : "#d0cec3";
      const cueText = inSync
        ? "✦ 完美合拍！银纹共鸣中"
        : playerY > targetY
          ? "▲ 略低 — 按住吸气升环"
          : "▼ 略高 — 松开呼气落环";
      ctx.fillText(cueText, 16, 28);
      ctx.restore();

      // 3 Silver Stripes indicator top-right
      const syncPct = totalTime > 0 ? goodTime / totalTime : 0;
      const litStripes = syncPct >= 0.72 ? 3 : syncPct >= 0.45 ? 2 : syncPct >= 0.2 ? 1 : 0;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const sy = 22 + i * 11;
        ctx.moveTo(w - 64, sy);
        ctx.quadraticCurveTo(w - 42, sy - 5, w - 20, sy);
        ctx.strokeStyle = i < litStripes ? "#f3efe6" : "rgba(243,239,230,0.18)";
        ctx.lineWidth = i < litStripes ? 2.6 : 1.4;
        ctx.stroke();
      }

      onTickHud({
        syncPct: Math.round(syncPct * 100),
        progressPct: Math.min(100, Math.round((elapsed / DURATION) * 100)),
        inSync,
        holding,
        rhythmLabel: rhythm.label
      });
    }

    let lastTs = 0;
    function step(ts) {
      if (!running) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      elapsed += dt;
      renderFrame(dt);
      if (elapsed >= DURATION) {
        finishNow();
        return;
      }
      rafId = requestAnimationFrame(step);
    }

    function finishNow() {
      if (!running) return;
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      const ratio = totalTime > 0 ? goodTime / totalTime : 0.65;
      onFinish(Math.max(0.2, Math.min(1, ratio)));
    }

    const onKeyDown = (ev) => {
      if (ev.code === "Space" && running) {
        ev.preventDefault();
        holding = true;
      }
    };
    const onKeyUp = (ev) => {
      if (ev.code === "Space") holding = false;
    };

    return {
      start() {
        resize();
        running = true;
        elapsed = 0;
        goodTime = 0;
        totalTime = 0;
        lastTs = 0;
        playerY = 0.5;
        sonarRings = [];
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        rafId = requestAnimationFrame(step);
      },
      setHolding(v) { holding = v; },
      finishEarly() { finishNow(); },
      destroy() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      }
    };
  }

  // ==================== 3. 野外驯兽距离-戒心实时拉锯控制器 ====================
  function createTamingSession(speciesId, initialBaitId, onUpdate) {
    const sp = Data.BEAST_SPECIES[speciesId];
    let distance = 4; // 4 steps down to 0
    let suspicion = 32; // 0 to 100
    let phase = "calm"; // "calm" (低头嗅探安全窗) | "alert" (竖耳警觉危险窗)
    let timer = null;
    let log = ["一只野生「" + sp.name + "」（" + sp.defaultMark + "）出现在四步外。趁它低头嗅探时靠近或抛食，它竖耳警觉时务必屏息不动！"];

    if (initialBaitId && Data.ITEMS[initialBaitId]) {
      const fav = sp.favFood.includes(initialBaitId);
      if (fav) {
        suspicion = Math.max(8, suspicion - 16);
        distance = 3;
        log.unshift("你提前抛出的「" + Data.ITEMS[initialBaitId].name + "」正好合它胃口！它戒心顿消，主动凑近了一步！");
      }
    }

    function snapshot() {
      return {
        speciesId,
        species: sp,
        distance,
        suspicion,
        phase,
        canBond: distance <= 1 && suspicion < 65,
        fled: suspicion >= 100,
        log: log.slice(0, 4)
      };
    }

    function scheduleToggle() {
      const delay = phase === "calm" ? 2800 : 2100;
      timer = setTimeout(() => {
        phase = phase === "calm" ? "alert" : "calm";
        if (phase === "alert") Audio.play("alert");
        onUpdate(snapshot());
        scheduleToggle();
      }, delay);
    }

    return {
      start() {
        onUpdate(snapshot());
        scheduleToggle();
      },
      stop() {
        if (timer) clearTimeout(timer);
        timer = null;
      },
      snapshot,
      approach() {
        if (phase === "calm") {
          distance = Math.max(0, distance - 1);
          suspicion = Math.min(95, suspicion + 8);
          Audio.play("water");
          log.unshift("趁它低头嗅草，你放轻脚步挪近一步（现距 " + distance + " 步）。");
        } else {
          suspicion = Math.min(100, suspicion + 34);
          Audio.play("alert");
          log.unshift("它正竖耳警觉，你脚步一响惊得它向后猛退，戒心骤升！");
        }
        onUpdate(snapshot());
        return snapshot();
      },
      steadyBreath(hasManual) {
        const drop = phase === "alert" ? (hasManual ? 32 : 24) : 12;
        suspicion = Math.max(0, suspicion - drop);
        Audio.play("breath");
        log.unshift(phase === "alert"
          ? "你在它竖耳戒备时原地不动、放缓吐气，它盯着你看了半息，紧绷的肩头松了下来（戒心 -" + drop + "）。"
          : "你放缓呼吸原地静立，周身敌意散去（戒心 -" + drop + "）。");
        onUpdate(snapshot());
        return snapshot();
      },
      tossItem(itemId) {
        const item = Data.ITEMS[itemId];
        if (!item) return snapshot();
        if (itemId === "fox_incense" && (speciesId === "mist_fox" || speciesId === "gold_snake")) {
          suspicion = Math.max(0, suspicion - 40);
          distance = Math.max(0, distance - 2);
          Audio.play("bell");
          log.unshift("淡银冷香飘散开来，" + sp.name + "竟彻底放松戒备主动踏近两步（戒心暴跌至 " + suspicion + "%，现距 " + distance + " 步）！");
          onUpdate(snapshot());
          return snapshot();
        }
        if (itemId === "jerky_bait") {
          suspicion = Math.max(0, suspicion - 35);
          distance = Math.max(0, distance - 2);
          Audio.play("bell");
          log.unshift("你抛出秘制「灵草兽肉干」——咸香混着灵草气飘开，" + sp.name + "毫无防备地大步凑近两步（戒心暴跌至 " + suspicion + "%，现距 " + distance + " 步）！");
          onUpdate(snapshot());
          return snapshot();
        }
        const fav = sp.favFood.includes(itemId);
        if (fav) {
          suspicion = Math.max(0, suspicion - 28);
          distance = Math.max(0, distance - (itemId === "storage_pouch" ? 2 : 1));
          Audio.play("coin");
          log.unshift("你抛出「" + item.name + "」——正中" + sp.name + "下怀！它眼前一亮低头来捡，戒心大降并凑近到了 " + distance + " 步！");
        } else {
          suspicion = Math.max(0, suspicion - 10);
          Audio.play("drop");
          log.unshift("你把「" + item.name + "」丢到它脚边。它闻了闻，虽不算最爱，但也放下了几分戒备。");
        }
        onUpdate(snapshot());
        return snapshot();
      }
    };
  }

  window.SandboxCanvasViews = {
    createInkMap,
    createBreathGame,
    createTamingSession
  };
})();
