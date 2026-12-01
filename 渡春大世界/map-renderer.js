(() => {
  "use strict";

  const D = window.WorldData;
  const Sim = window.WorldSim;

  const ELEM_STROKE = {
    water: "rgba(155, 200, 214, 0.85)",
    thunder: "rgba(235, 232, 200, 0.92)",
    wood: "rgba(164, 198, 166, 0.85)",
    earth: "rgba(208, 192, 158, 0.85)"
  };

  function create(canvas, minimapCanvas) {
    const ctx = canvas.getContext("2d");
    const mctx = minimapCanvas ? minimapCanvas.getContext("2d") : null;

    const cam = {
      x: 740,
      y: 1800,
      zoom: 0.85,
      minZoom: 0.34,
      maxZoom: 1.55,
      followPlayer: true
    };

    const ripples = [];     // { x, y, r, maxR, alpha, tone }
    const stepMarks = [];   // { x, y, life, maxLife } subtle walking ink-wake ripples
    const domainWaves = []; // { x, y, label, life, maxLife } dramatic breakthrough domain-unveil waves
    const popups = [];      // { x, y, vy, text, alpha, life, tone }
    const followers = [];   // smooth visual positions for orbiting active beasts
    const particles = [];   // ambient seasonal weather particles (screen space)
    let animTime = 0;
    let hoverTarget = null;
    let lastPlayerPos = null;
    let walkDistAccum = 0;

    // Offscreen Exploration Fog-of-War mask (72x48 scaled cleanly with GPU bilinear feathering!)
    const fogCanvas = document.createElement("canvas");
    fogCanvas.width = 72;
    fogCanvas.height = 48;
    const fctx = fogCanvas.getContext("2d");
    let lastFogRef = null;

    // Animated River Skiffs & Drifting Ink Crane Flocks (Living World Ecology!)
    const riverWaypoints = [
      [120, 2220], [420, 2040], [760, 1820], [1080, 1860], [1420, 2020],
      [1820, 1990], [2340, 2020], [2680, 1870], [2960, 1810], [3360, 1730]
    ];
    const riverBoats = [
      { t: 0.12, dir: 1, speed: 0.011, size: 1.0 },
      { t: 0.36, dir: -1, speed: 0.009, size: 0.85 },
      { t: 0.64, dir: 1, speed: 0.010, size: 0.95 },
      { t: 0.84, dir: -1, speed: 0.0085, size: 0.9 }
    ];
    const craneFlocks = [
      { x: 520, y: 1640, vx: 18, vy: -7, phase: 0.4 },
      { x: 2450, y: 1580, vx: -15, vy: -9, phase: 2.1 },
      { x: 1680, y: 980, vx: 16, vy: 6, phase: 4.0 }
    ];

    function sampleRiver(tNorm) {
      const n = riverWaypoints.length - 1;
      const u = Math.max(0, Math.min(1, tNorm)) * n;
      const i = Math.min(n - 1, Math.floor(u));
      const f = u - i;
      const a = riverWaypoints[i];
      const b = riverWaypoints[i + 1];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang };
    }

    function syncFogCanvas(state) {
      const V2 = window.WorldV2;
      if (!V2 || !state.fogGrid) return;
      if (!state._fogDirty && lastFogRef === state.fogGrid) return;
      state._fogDirty = false;
      lastFogRef = state.fogGrid;
      const isLightScroll = Boolean(window.AtlasCartography);
      fctx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
      fctx.fillStyle = isLightScroll ? "rgba(227, 222, 205, 0.72)" : "rgba(11, 13, 12, 0.72)";
      const grid = state.fogGrid;
      for (let r = 0; r < V2.FOG_ROWS; r++) {
        for (let c = 0; c < V2.FOG_COLS; c++) {
          if (grid[r * V2.FOG_COLS + c] !== "1") {
            fctx.fillRect(c, r, 1, 1);
          }
        }
      }
    }

    function drawLivingEcology(g, state, dtReal, t) {
      const isLight = Boolean(window.AtlasCartography);
      // 1. River Cargo Boats & Skiffs gliding along the Great River
      for (const boat of riverBoats) {
        boat.t += boat.dir * boat.speed * dtReal * Math.max(0.35, state.speed || 1);
        if (boat.t > 0.96) { boat.t = 0.96; boat.dir = -1; }
        if (boat.t < 0.04) { boat.t = 0.04; boat.dir = 1; }
        const pos = sampleRiver(boat.t);
        if (!Sim.isPointUnlocked(state, pos.x, pos.y)) continue;
        if (window.WorldV2 && !window.WorldV2.isPointExplored(state, pos.x, pos.y)) continue;

        g.save();
        g.translate(pos.x, pos.y);
        g.rotate(pos.ang + (boat.dir < 0 ? Math.PI : 0));
        g.scale(boat.size, boat.size);

        // Soft V-wake behind skiff
        g.strokeStyle = isLight ? "rgba(65, 92, 84, 0.28)" : "rgba(180, 212, 218, 0.28)";
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(-12, 0); g.lineTo(-28 - Math.sin(t * 5) * 2, -7);
        g.moveTo(-12, 0); g.lineTo(-28 - Math.sin(t * 5) * 2, 7);
        g.stroke();

        // Wooden ink hull + arched bamboo canopy (乌篷船)
        g.fillStyle = isLight ? "#394037" : "#d8d1c2";
        g.beginPath();
        g.moveTo(13, 0);
        g.quadraticCurveTo(4, -5.5, -12, -3.5);
        g.lineTo(-14, 0);
        g.lineTo(-12, 3.5);
        g.quadraticCurveTo(4, 5.5, 13, 0);
        g.closePath();
        g.fill();

        g.fillStyle = isLight ? "#ede8da" : "#222522";
        g.fillRect(-5, -2.8, 9, 5.6);
        g.restore();
      }

      // 2. Drifting Ink Crane V-Flocks soaring across unlocked territories
      for (const fl of craneFlocks) {
        fl.x = ((fl.x + fl.vx * dtReal * Math.max(0.4, state.speed || 1)) % D.MAP_W + D.MAP_W) % D.MAP_W;
        fl.y = ((fl.y + fl.vy * dtReal * Math.max(0.4, state.speed || 1)) % D.MAP_H + D.MAP_H) % D.MAP_H;
        if (!Sim.isPointUnlocked(state, fl.x, fl.y)) continue;
        if (window.WorldV2 && !window.WorldV2.isPointExplored(state, fl.x, fl.y)) continue;

        g.save();
        g.strokeStyle = isLight ? "rgba(38, 48, 42, 0.52)" : "rgba(235, 232, 220, 0.45)";
        g.lineWidth = 1.4;
        g.lineCap = "round";
        for (let k = 0; k < 3; k++) {
          const bx = fl.x - k * 14 * Math.sign(fl.vx || 1);
          const by = fl.y + (k === 0 ? 0 : k === 1 ? -9 : 10);
          const flap = Math.sin(t * 6.5 + fl.phase + k * 0.9) * 3.5;
          g.beginPath();
          g.moveTo(bx - 6, by + flap);
          g.quadraticCurveTo(bx - 2, by - 3, bx, by);
          g.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + flap);
          g.stroke();
        }
        g.restore();
      }
    }

    // Seed ambient weather motes
    for (let i = 0; i < 64; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.4 + Math.random() * 0.9,
        size: 1 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Pre-render monochrome ink terrain to offscreen canvas (3600x2400 at 0.4x -> 1440x960 crisp & fast 60fps!)
    const terrainScale = 0.4;
    const terrainCanvas = document.createElement("canvas");
    terrainCanvas.width = Math.round(D.MAP_W * terrainScale);
    terrainCanvas.height = Math.round(D.MAP_H * terrainScale);
    buildTerrain(terrainCanvas.getContext("2d"), D.MAP_W, D.MAP_H, terrainScale);

    function buildTerrain(g, W, H, s) {
      g.save();
      g.scale(s, s);

      // Base warm dark ink-scroll ground
      const bg = g.createRadialGradient(W * 0.5, H * 0.5, 180, W * 0.5, H * 0.5, W * 0.72);
      bg.addColorStop(0, "#1d201c");
      bg.addColorStop(0.55, "#151715");
      bg.addColorStop(1, "#0e100e");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      // 5 Great Domain subtle ink-wash biome tints
      const washes = [
        { x: 840, y: 1840, r: 680, c: "rgba(95, 126, 132, 0.10)" },   // Domain 1: Baiyu river mist
        { x: 840, y: 580, r: 680, c: "rgba(188, 166, 128, 0.085)" },   // Domain 2: Xiyan salt desert
        { x: 2760, y: 1820, r: 720, c: "rgba(116, 152, 134, 0.095)" }, // Domain 3: Beize misty marsh
        { x: 2760, y: 580, r: 700, c: "rgba(216, 212, 194, 0.075)" },  // Domain 4: Qilei thunder peaks
        { x: 1800, y: 1200, r: 440, c: "rgba(232, 224, 186, 0.09)" }   // Domain 5: Qingming central sanctum
      ];
      for (const w of washes) {
        const rg = g.createRadialGradient(w.x, w.y, 30, w.x, w.y, w.r);
        rg.addColorStop(0, w.c);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = rg;
        g.beginPath();
        g.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        g.fill();
      }

      // Ancient coordinate scroll grid
      g.strokeStyle = "rgba(235, 230, 215, 0.032)";
      g.lineWidth = 1.4;
      for (let x = 300; x < W; x += 300) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
      }
      for (let y = 300; y < H; y += 300) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      }

      // Salt-flat curved contours in Domain 2 (NW: 西盐荒域)
      g.strokeStyle = "rgba(214, 198, 168, 0.10)";
      g.lineWidth = 2;
      for (let i = 0; i < 11; i++) {
        g.beginPath();
        const oy = 180 + i * 94;
        g.moveTo(80, oy);
        g.bezierCurveTo(420, oy - 48, 920, oy + 52, 1460, oy - 18);
        g.stroke();
      }

      // Winding Great River: Old River -> Baiyu -> Sunken Ruin -> Cold Shoal -> Beize -> East Sea
      function strokeRiver(width, color) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(40, 2260);
        g.bezierCurveTo(360, 2100, 560, 1880, 760, 1820);
        g.bezierCurveTo(1060, 1740, 1140, 2060, 1420, 2020);
        g.bezierCurveTo(1860, 1960, 2040, 2080, 2360, 2020);
        g.bezierCurveTo(2620, 1960, 2720, 1780, 2940, 1810);
        g.bezierCurveTo(3240, 1850, 3420, 1680, 3620, 1720);
        g.stroke();

        // Central tributary connecting South River -> Qingming Sanctum -> North Jade Peak
        g.lineWidth = width * 0.56;
        g.beginPath();
        g.moveTo(1800, 2000);
        g.bezierCurveTo(1740, 1660, 1840, 1420, 1800, 1200);
        g.bezierCurveTo(1760, 920, 1960, 580, 2200, 120);
        g.stroke();
      }
      strokeRiver(115, "rgba(18, 25, 27, 0.92)");
      strokeRiver(82, "rgba(44, 64, 70, 0.52)");
      strokeRiver(46, "rgba(92, 126, 134, 0.24)");
      strokeRiver(7, "rgba(196, 214, 218, 0.14)");

      // Marsh lakes & central sanctum pool
      const pools = [
        [2740, 1820, 175, 86], [3180, 1580, 130, 74], [2540, 1460, 130, 68],
        [2240, 2040, 135, 65], [1800, 1200, 135, 135], [1220, 2040, 120, 62]
      ];
      for (const [px, py, rx, ry] of pools) {
        g.fillStyle = "rgba(42, 62, 68, 0.42)";
        g.beginPath();
        g.ellipse(px, py, rx, ry, 0.15, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(176, 196, 200, 0.16)";
        g.lineWidth = 1.6;
        g.stroke();
      }

      // Layered Ink-Wash Mountain Peaks (Domain 4: Qilei & Jade Peak + border mountain ridges)
      const peaks = [
        [2360, 320, 280, 195], [2740, 280, 310, 225], [3080, 360, 290, 210],
        [3340, 660, 300, 220], [3060, 780, 250, 175], [2520, 640, 220, 145],
        [1560, 280, 260, 165], [1960, 260, 280, 175], [3360, 1140, 240, 160],
        [220, 1420, 220, 140], [1100, 2260, 270, 150], [1480, 780, 210, 135]
      ];
      for (const [mx, my, mw, mh] of peaks) {
        const mg = g.createLinearGradient(mx, my - mh, mx, my + 28);
        mg.addColorStop(0, "rgba(224, 220, 210, 0.23)");
        mg.addColorStop(0.35, "rgba(42, 46, 44, 0.74)");
        mg.addColorStop(1, "rgba(16, 18, 16, 0.08)");
        g.fillStyle = mg;
        g.beginPath();
        g.moveTo(mx - mw * 0.52, my + 28);
        g.quadraticCurveTo(mx - mw * 0.18, my - mh * 0.6, mx, my - mh);
        g.quadraticCurveTo(mx + mw * 0.22, my - mh * 0.55, mx + mw * 0.54, my + 28);
        g.closePath();
        g.fill();

        g.strokeStyle = "rgba(232, 226, 212, 0.22)";
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(mx - mw * 0.36, my - mh * 0.14);
        g.quadraticCurveTo(mx - mw * 0.12, my - mh * 0.55, mx, my - mh);
        g.lineTo(mx + mw * 0.14, my - mh * 0.52);
        g.stroke();
      }

      // Domain Divider Ancient Boundary Lines (x=1800, y=1200, and central circle R=390!)
      g.save();
      g.strokeStyle = "rgba(233, 217, 164, 0.22)";
      g.lineWidth = 3;
      g.setLineDash([16, 14]);
      g.beginPath(); g.moveTo(1800, 30); g.lineTo(1800, 1200 - 390); g.stroke();
      g.beginPath(); g.moveTo(1800, 1200 + 390); g.lineTo(1800, H - 30); g.stroke();
      g.beginPath(); g.moveTo(30, 1200); g.lineTo(1800 - 390, 1200); g.stroke();
      g.beginPath(); g.moveTo(1800 + 390, 1200); g.lineTo(W - 30, 1200); g.stroke();
      g.strokeStyle = "rgba(233, 217, 164, 0.38)";
      g.beginPath(); g.arc(1800, 1200, 390, 0, Math.PI * 2); g.stroke();
      g.restore();

      // Dashed Trade Roads connecting all 16 landmarks across 5 Domains
      const roadPairs = [
        ["baiyu", "old_river"], ["baiyu", "sunken_ruin"], ["baiyu", "willow_shoal"],
        ["baiyu", "xiyan"], ["xiyan", "dry_well"], ["xiyan", "red_canyon"],
        ["sunken_ruin", "cold_shoal"], ["cold_shoal", "beize"], ["beize", "pine_isle"], ["beize", "lotus_marsh"],
        ["red_canyon", "jade_peak"], ["jade_peak", "qilei"], ["qilei", "thunder_valley"], ["qilei", "beize"],
        ["willow_shoal", "qingming"], ["lotus_marsh", "qingming"], ["jade_peak", "qingming"], ["qingming", "dragon_abyss"]
      ];
      g.save();
      g.strokeStyle = "rgba(222, 214, 196, 0.18)";
      g.lineWidth = 2.6;
      g.setLineDash([12, 12]);
      for (const [aId, bId] of roadPairs) {
        const a = D.LANDMARKS.find((l) => l.id === aId);
        const b = D.LANDMARKS.find((l) => l.id === bId);
        if (!a || !b) continue;
        g.beginPath();
        g.moveTo(a.x, a.y);
        const mx = (a.x + b.x) * 0.5 + (a.y - b.y) * 0.06;
        const my = (a.y + b.y) * 0.5 + (b.x - a.x) * 0.06;
        g.quadraticCurveTo(mx, my, b.x, b.y);
        g.stroke();
      }
      g.restore();

      // Poetic 5-Domain Calligraphy Watermarks
      g.save();
      g.font = "600 58px 'Noto Serif SC', 'Songti SC', serif";
      g.fillStyle = "rgba(235, 228, 212, 0.065)";
      g.textAlign = "center";
      g.fillText("第 一 域 · 白 榆 渡 洲", 840, 2280);
      g.fillText("第 二 域 · 西 盐 荒 域", 840, 220);
      g.fillText("第 三 域 · 北 泽 雾 域", 2780, 2280);
      g.fillText("第 四 域 · 栖 雷 仙 域", 2780, 220);
      g.font = "600 42px 'Noto Serif SC', 'Songti SC', serif";
      g.fillText("青 冥 圣 域", 1800, 1480);
      g.restore();

      // Outer ink border of the map scroll
      g.strokeStyle = "rgba(235, 228, 212, 0.25)";
      g.lineWidth = 5;
      g.strokeRect(28, 28, W - 56, H - 56);
      g.restore();
    }

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    }

    function screenToWorld(sx, sy) {
      const rect = canvas.getBoundingClientRect();
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;
      return {
        x: cam.x + (sx - cx) / cam.zoom,
        y: cam.y + (sy - cy) / cam.zoom
      };
    }

    function addRipple(x, y, tone = "normal") {
      ripples.push({ x, y, r: 6, maxR: tone === "major" ? 64 : 38, alpha: 0.9, tone });
    }

    function addDomainWave(x, y, label = "") {
      domainWaves.push({ x, y, label, life: 2.6, maxLife: 2.6 });
    }

    function addPopup(x, y, text, tone = "normal") {
      // Prevent overlap with recent popups nearby
      let yOff = 0;
      for (const p of popups) {
        if (Math.abs(p.x - x) < 70 && Math.abs(p.y - (y + yOff)) < 26) yOff -= 28;
      }
      popups.push({ x, y: y - 38 + yOff, vy: -28, text, alpha: 1, life: 1.45, tone });
    }

    function centerOn(x, y, follow = true) {
      cam.x = x;
      cam.y = y;
      cam.followPlayer = follow;
    }

    function zoomBy(delta) {
      cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom * delta));
    }

    function hitTest(state, wx, wy) {
      if (!Sim.isPointUnlocked(state, wx, wy)) {
        return { type: "locked_domain", domain: Sim.getDomainAt(wx, wy), x: wx, y: wy };
      }
      // Check entities first (wild, bandit, boss, elite, omen, caravan, resource)
      for (const ent of state.entities) {
        if (!Sim.isPointUnlocked(state, ent.x, ent.y)) continue;
        const hitR = ent.kind === "boss" || ent.kind === "elite" || ent.kind === "sos" ? 38 : ent.kind === "omen" ? 32 : ent.kind === "resource" ? 26 : 30;
        if (Math.hypot(wx - ent.x, wy - ent.y) <= hitR) {
          return { type: "entity", target: ent };
        }
      }
      // Check landmarks
      for (const lm of D.LANDMARKS) {
        if (Math.hypot(wx - lm.x, wy - lm.y) <= lm.radius + 14) {
          return { type: "landmark", target: lm };
        }
      }
      return { type: "ground", x: Math.max(60, Math.min(D.MAP_W - 60, wx)), y: Math.max(60, Math.min(D.MAP_H - 60, wy)) };
    }

    function setHover(state, sx, sy) {
      const w = screenToWorld(sx, sy);
      const hit = hitTest(state, w.x, w.y);
      hoverTarget = hit.type === "ground" ? null : hit;
      return hit;
    }

    function updateAndDraw(state, dtReal) {
      const { w, h } = resize();
      animTime += dtReal;
      const p = state.player;
      const clock = Sim.getClock(state);
      const bounds = Sim.getUnlockedBounds(state);
      const bw = bounds.maxX - bounds.minX;
      const bh = bounds.maxY - bounds.minY;

      // Dynamic minZoom keeps player framed inside currently unlocked territory (+ misty frontier!)
      const fitZoom = Math.max(w / (bw + 40), h / (bh + 40));
      cam.minZoom = Math.max(0.34, Math.min(0.82, fitZoom));
      if (cam.zoom < cam.minZoom) cam.zoom = cam.minZoom;

      // Smooth camera follow
      if (cam.followPlayer) {
        const lerp = 1 - Math.exp(-dtReal * 6.5);
        cam.x += (p.x - cam.x) * lerp;
        cam.y += (p.y - cam.y) * lerp;
      }
      // Clamp camera cleanly inside currently unlocked bounds so locked regions cannot be peeked!
      const halfW = (w * 0.5) / cam.zoom;
      const halfH = (h * 0.5) / cam.zoom;
      if (bw > halfW * 2) {
        cam.x = Math.max(bounds.minX + halfW, Math.min(bounds.maxX - halfW, cam.x));
      } else {
        cam.x = (bounds.minX + bounds.maxX) * 0.5;
      }
      if (bh > halfH * 2) {
        cam.y = Math.max(bounds.minY + halfH, Math.min(bounds.maxY - halfH, cam.y));
      } else {
        cam.y = (bounds.minY + bounds.maxY) * 0.5;
      }

      // Clear background
      ctx.fillStyle = "#0b0d0c";
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // 1. Static Ink Terrain
      ctx.drawImage(terrainCanvas, 0, 0, D.MAP_W, D.MAP_H);

      // 1b. Living River Boats & Soaring Ink Crane Flocks
      drawLivingEcology(ctx, state, dtReal, animTime);

      // 2. Landmarks (ONLY reveal landmarks inside unlocked domains!)
      for (const lm of D.LANDMARKS) {
        if (!Sim.isPointUnlocked(state, lm.x, lm.y)) continue;
        const distPlayer = Math.hypot(p.x - lm.x, p.y - lm.y);
        const near = distPlayer <= lm.radius + 54;
        const hovered = hoverTarget?.type === "landmark" && hoverTarget.target.id === lm.id;
        drawLandmark(ctx, lm, near, hovered, animTime, clock.nightAlpha);
      }

      // 3. Navigation path & waypoint target
      if (p.targetX !== null && p.targetY !== null) {
        ctx.save();
        ctx.strokeStyle = "rgba(243, 239, 230, 0.42)";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -animTime * 28;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.targetX, p.targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        const pulse = 8 + Math.sin(animTime * 6) * 3;
        ctx.strokeStyle = "rgba(243, 239, 230, 0.78)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.targetX, p.targetY, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Click Ripples & Subtle Walking Ink-Wake Ripples
      if (lastPlayerPos) {
        const moved = Math.hypot(p.x - lastPlayerPos.x, p.y - lastPlayerPos.y);
        if (moved > 0.5 && moved < 160) {
          walkDistAccum += moved;
          if (walkDistAccum >= 26) {
            walkDistAccum = 0;
            stepMarks.push({ x: lastPlayerPos.x, y: lastPlayerPos.y + 10, life: 0.85, maxLife: 0.85 });
            if (stepMarks.length > 24) stepMarks.shift();
          }
        }
      }
      lastPlayerPos = { x: p.x, y: p.y };

      for (let i = stepMarks.length - 1; i >= 0; i--) {
        const sm = stepMarks[i];
        sm.life -= dtReal;
        if (sm.life <= 0) { stepMarks.splice(i, 1); continue; }
        const prog = 1 - sm.life / sm.maxLife;
        const alpha = (1 - prog) * 0.32;
        ctx.save();
        ctx.strokeStyle = `rgba(218, 224, 214, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(sm.x, sm.y, 4 + prog * 14, 2 + prog * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += dtReal * (rp.maxR * 2.4);
        rp.alpha -= dtReal * 1.9;
        if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
        ctx.save();
        ctx.strokeStyle = rp.tone === "danger"
          ? `rgba(218, 120, 108, ${rp.alpha})`
          : `rgba(243, 239, 230, ${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Live World Entities (only reveal entities inside unlocked & explored territory!)
      for (const ent of state.entities) {
        if (!Sim.isPointUnlocked(state, ent.x, ent.y)) continue;
        if (ent.kind !== "sos" && ent.kind !== "boss" && window.WorldV2 && !window.WorldV2.isPointExplored(state, ent.x, ent.y)) continue;
        const distPlayer = Math.hypot(p.x - ent.x, p.y - ent.y);
        const hovered = hoverTarget?.type === "entity" && hoverTarget.target.uid === ent.uid;
        drawEntity(ctx, ent, distPlayer, hovered, animTime, state.allyNpcId);
      }

      // 5a. Real Charting Exploration Fog-of-War inside unlocked domains (smooth organic watercolor mist!)
      if (window.WorldV2 && state.fogGrid) {
        syncFogCanvas(state);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(fogCanvas, 0, 0, D.MAP_W, D.MAP_H);
        ctx.restore();
      }

      // 5b. Locked Domain Ink-Mist Fog Barriers (鬼谷八荒式未开疆云海界障!)
      drawDomainBarriers(ctx, state, animTime);

      // 5c. Breakthrough Domain-Unveil Golden Shockwaves
      for (let i = domainWaves.length - 1; i >= 0; i--) {
        const dw = domainWaves[i];
        dw.life -= dtReal;
        if (dw.life <= 0) { domainWaves.splice(i, 1); continue; }
        const prog = 1 - dw.life / dw.maxLife;
        const ease = 1 - Math.pow(1 - prog, 2.5);
        const alpha = Math.sin(prog * Math.PI) * 0.85;
        ctx.save();
        ctx.strokeStyle = `rgba(233, 217, 164, ${alpha})`;
        ctx.lineWidth = 4.5 * (1 - prog * 0.65);
        ctx.beginPath();
        ctx.arc(dw.x, dw.y, 24 + ease * 980, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(243, 239, 230, ${alpha * 0.55})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(dw.x, dw.y, 12 + ease * 720, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Player + Orbiting Active Beasts
      drawSquadAndPlayer(ctx, state, dtReal, animTime, clock.nightAlpha);

      // 7. World-Space Floating Popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y += pop.vy * dtReal;
        pop.life -= dtReal;
        pop.alpha = Math.max(0, Math.min(1, pop.life / 0.55));
        if (pop.life <= 0) { popups.splice(i, 1); continue; }
        ctx.save();
        ctx.font = "600 14px 'Noto Serif SC', 'Songti SC', serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(10, 12, 10, " + (pop.alpha * 0.85) + ")";
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.tone === "major"
          ? `rgba(245, 224, 168, ${pop.alpha})`
          : pop.tone === "gain"
            ? `rgba(182, 228, 198, ${pop.alpha})`
            : `rgba(243, 239, 230, ${pop.alpha})`;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();

      // 8. Real-Time Day/Night, Seasonal Atmosphere & Golden Saint Sky Phenomenon (Screen-Space)
      drawAtmosphere(ctx, w, h, clock, p, dtReal, state.saintSkyTimer || 0);

      // 8b. Screen-Space Calligraphy Banner during Domain-Unveil Wave
      if (domainWaves.length) {
        const dw = domainWaves[domainWaves.length - 1];
        if (dw.label) {
          const prog = 1 - dw.life / dw.maxLife;
          const alpha = Math.min(1, Math.sin(prog * Math.PI) * 1.6);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = "700 22px 'Noto Serif SC', 'Songti SC', serif";
          const tw = ctx.measureText(dw.label).width;
          const bw = tw + 56;
          const by = Math.min(148, h * 0.22);
          ctx.fillStyle = "rgba(14, 16, 14, 0.88)";
          ctx.strokeStyle = "rgba(233, 217, 164, 0.82)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(w * 0.5 - bw * 0.5, by - 22, bw, 44, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fff1c6";
          ctx.textAlign = "center";
          ctx.fillText(dw.label, w * 0.5, by + 8);
          ctx.restore();
        }
      }

      // 9. Interactive Minimap
      if (mctx && minimapCanvas) {
        drawMinimap(mctx, minimapCanvas.width, minimapCanvas.height, state, w, h);
      }
    }

    function drawDomainBarriers(g, state, t) {
      const qm = D.DOMAINS[4];
      const curRealm = state.realm || 1;
      const quadRects = {
        xiyan_domain: [0, 0, 1800, 1200],
        beize_domain: [1800, 1200, 1800, 1200],
        qilei_domain: [1800, 0, 1800, 1200]
      };

      // 1. 100% Opaque Ink-Scroll Cloud Veil over EVERY locked domain (zero peeking at terrain/rivers!)
      for (const dom of D.DOMAINS) {
        if (Sim.isDomainUnlocked(state, dom)) continue;
        g.save();
        if (dom.id === "qingming_domain") {
          g.fillStyle = "#0b0d0c";
          g.beginPath();
          g.arc(qm.center.x, qm.center.y, qm.radius + 4, 0, Math.PI * 2);
          g.fill();

          // Soft feathered cloud rim around the central sanctuary mist
          const rim = g.createRadialGradient(qm.center.x, qm.center.y, qm.radius - 36, qm.center.x, qm.center.y, qm.radius + 54);
          rim.addColorStop(0, "rgba(11, 13, 12, 0.96)");
          rim.addColorStop(0.65, "rgba(18, 22, 20, 0.55)");
          rim.addColorStop(1, "rgba(11, 13, 12, 0)");
          g.fillStyle = rim;
          g.beginPath();
          g.arc(qm.center.x, qm.center.y, qm.radius + 54, 0, Math.PI * 2);
          g.fill();

          // Only awaken the golden ancient seal ring once all 4 outer realms are unlocked (Realm 4)!
          if (curRealm >= 4) {
            g.strokeStyle = `rgba(233, 217, 164, ${0.52 + Math.sin(t * 2.4) * 0.24})`;
            g.lineWidth = 3.5;
            g.setLineDash([14, 10]);
            g.beginPath();
            g.arc(qm.center.x, qm.center.y, qm.radius, 0, Math.PI * 2);
            g.stroke();
          }
        } else if (quadRects[dom.id]) {
          const [rx, ry, rw, rh] = quadRects[dom.id];
          g.fillStyle = "#0b0d0c";
          g.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);

          // Soft ink-cloud wisps drifting over the blank sealed frontier
          g.save();
          g.beginPath();
          g.rect(rx, ry, rw, rh);
          g.clip();
          g.fillStyle = "rgba(218, 222, 214, 0.045)";
          for (let k = 0; k < 5; k++) {
            const cx = rx + ((k * 410 + t * 16) % (rw + 260)) - 130;
            const cy = ry + 150 + k * 215;
            g.beginPath();
            g.ellipse(cx, cy, 320, 74, 0.08, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }
        g.restore();
      }

      // 2. Soft feathered ink-mist banks along unlocked <-> locked borders for organic scroll look
      const paintMistStrip = (x0, y0, x1, y1, x2, y2, x3, y3) => {
        const grad = g.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, "rgba(11, 13, 12, 0.98)");
        grad.addColorStop(0.55, "rgba(18, 22, 20, 0.58)");
        grad.addColorStop(1, "rgba(11, 13, 12, 0)");
        g.fillStyle = grad;
        g.fillRect(x2, y2, x3, y3);
      };
      if (curRealm < 2) {
        // North mist wall along y=1200 (between Baiyu & locked Xiyan)
        paintMistStrip(0, 1190, 0, 1295, 0, 1190, 1800, 105);
        // East mist wall along x=1800 (between Baiyu & locked Beize)
        paintMistStrip(1810, 0, 1705, 0, 1705, 1200, 105, 1200);
      } else if (curRealm < 3) {
        // East mist wall along x=1800 (between West half & locked East half)
        paintMistStrip(1810, 0, 1700, 0, 1700, 0, 110, 2400);
      } else if (curRealm < 4) {
        // North mist wall along y=1200 on East half (between Beize & locked Qilei)
        paintMistStrip(0, 1190, 0, 1295, 1800, 1190, 1800, 105);
        // West mist wall along x=1800 on North half (between Xiyan & locked Qilei)
        paintMistStrip(1810, 0, 1700, 0, 1700, 0, 110, 1200);
      }

      // 3. Display ONLY the immediate NEXT frontier gate seal (no spoilers for distant realms!)
      const nextDom = D.DOMAINS.find((d) => !Sim.isDomainUnlocked(state, d) && d.reqRealm === curRealm + 1);
      if (nextDom) {
        const reqRealmName = D.REALMS[nextDom.reqRealm]?.name || "更高境界";
        const frontierPos = {
          xiyan_domain: { x: 860, y: 1172, title: "☁ 北境界障", sub: reqRealmName + "可破" },
          beize_domain: { x: 1865, y: 1800, title: "☁ 东境界障", sub: reqRealmName + "可破" },
          qilei_domain: { x: 2680, y: 1152, title: "☁ 雷云界障", sub: reqRealmName + "可破" },
          qingming_domain: { x: 1800, y: 1200, title: "🔒 中央禁地", sub: reqRealmName + "可破" }
        }[nextDom.id];

        if (frontierPos) {
          g.save();
          const { x: cx, y: cy, title, sub } = frontierPos;
          const bw = 196;
          const bh = 48;
          g.fillStyle = "rgba(15, 17, 16, 0.9)";
          g.strokeStyle = `rgba(233, 217, 164, ${0.48 + Math.sin(t * 2.2) * 0.2})`;
          g.lineWidth = 1.6;
          g.beginPath();
          g.roundRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh, 7);
          g.fill(); g.stroke();

          g.textAlign = "center";
          g.font = "700 15px 'Noto Serif SC', 'Songti SC', serif";
          g.fillStyle = "#efe0ad";
          g.fillText(title, cx, cy - 3);
          g.font = "500 11px 'Noto Serif SC', sans-serif";
          g.fillStyle = "rgba(243, 239, 230, 0.8)";
          g.fillText(sub, cx, cy + 15);
          g.restore();
        }
      }
    }

    function drawLandmark(g, lm, near, hovered, t, nightAlpha) {
      g.save();
      g.translate(lm.x, lm.y);

      if (lm.kind === "town") {
        // Warm night lantern glow around towns
        if (nightAlpha > 0.08) {
          const lg = g.createRadialGradient(0, 0, 8, 0, 0, lm.radius * 1.8);
          lg.addColorStop(0, `rgba(238, 214, 162, ${nightAlpha * 0.45})`);
          lg.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = lg;
          g.beginPath(); g.arc(0, 0, lm.radius * 1.8, 0, Math.PI * 2); g.fill();
        }
        // Town territory seal
        g.fillStyle = near || hovered ? "rgba(243, 239, 230, 0.13)" : "rgba(243, 239, 230, 0.055)";
        g.strokeStyle = near || hovered ? "rgba(243, 239, 230, 0.85)" : "rgba(243, 239, 230, 0.36)";
        g.lineWidth = near || hovered ? 2.2 : 1.5;
        g.beginPath();
        g.arc(0, 0, lm.radius, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Traditional ink pavilion roof emblem
        g.fillStyle = "#f3efe6";
        g.beginPath();
        g.moveTo(-18, -2);
        g.quadraticCurveTo(0, -18, 18, -2);
        g.lineTo(13, 1);
        g.lineTo(-13, 1);
        g.closePath();
        g.fill();
        g.fillRect(-10, 2, 20, 10);
        g.fillStyle = "#141614";
        g.fillRect(-3, 5, 6, 7);

        // Nameplate (single clean pill + subtle hover action hint!)
        drawLabelPill(g, 0, lm.radius + 16, lm.name, near ? "town-near" : "town");
        if (hovered) drawLabelPill(g, 0, lm.radius + 37, near ? "点击进城" : "点击寻路", "hint");
      } else if (lm.kind === "secret") {
        // Rotating ancient Daoist formation rings
        g.save();
        g.rotate(t * 0.28);
        g.strokeStyle = near || hovered ? "rgba(232, 224, 186, 0.85)" : "rgba(218, 212, 188, 0.45)";
        g.lineWidth = 1.8;
        g.setLineDash([12, 8]);
        g.beginPath(); g.arc(0, 0, lm.radius, 0, Math.PI * 2); g.stroke();
        g.restore();

        g.save();
        g.rotate(-t * 0.42);
        g.strokeStyle = "rgba(182, 214, 210, 0.42)";
        g.lineWidth = 1.4;
        g.setLineDash([6, 6]);
        g.beginPath(); g.arc(0, 0, lm.radius * 0.68, 0, Math.PI * 2); g.stroke();
        g.restore();

        // Glowing seal core
        const sg = g.createRadialGradient(0, 0, 2, 0, 0, 28);
        sg.addColorStop(0, "rgba(240, 236, 206, 0.72)");
        sg.addColorStop(1, "rgba(240, 236, 206, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill();

        drawLabelPill(g, 0, lm.radius + 16, "✦ " + lm.name, "secret");
        if (hovered) drawLabelPill(g, 0, lm.radius + 37, near ? "点击探秘" : "点击寻路", "hint");
      } else {
        // Wild zone
        g.strokeStyle = hovered ? "rgba(235, 230, 215, 0.5)" : "rgba(235, 230, 215, 0.16)";
        g.lineWidth = 1.2;
        g.setLineDash([5, 6]);
        g.beginPath(); g.arc(0, 0, lm.radius, 0, Math.PI * 2); g.stroke();
        g.setLineDash([]);
        g.fillStyle = "rgba(235, 230, 215, 0.55)";
        g.font = "500 13px 'Noto Serif SC', 'Songti SC', serif";
        g.textAlign = "center";
        g.fillText(lm.name, 0, 4);
      }

      g.restore();
    }

    function drawEntity(g, ent, distPlayer, hovered, t, allyNpcId = null) {
      g.save();
      g.translate(ent.x, ent.y);

      if (ent.kind === "resource") {
        const bob = Math.sin(t * 3.5 + ent.x) * 2.5;
        g.translate(0, bob);
        // Glowing spirit mote diamond
        const glow = g.createRadialGradient(0, 0, 1, 0, 0, 15);
        glow.addColorStop(0, "rgba(235, 240, 218, 0.65)");
        glow.addColorStop(1, "rgba(235, 240, 218, 0)");
        g.fillStyle = glow;
        g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill();

        g.fillStyle = "#f3efe6";
        g.beginPath();
        g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 7); g.lineTo(-6, 0);
        g.closePath();
        g.fill();

        if (hovered || distPlayer < 190) {
          drawLabelPill(g, 0, -18, "✦ " + ent.name, "res");
        }
      } else if (ent.kind === "caravan") {
        // Merchant caravan cart token
        g.fillStyle = "#222521";
        g.strokeStyle = hovered ? "#f3efe6" : "rgba(230, 218, 184, 0.78)";
        g.lineWidth = 1.8;
        g.beginPath(); g.roundRect(-14, -10, 28, 20, 4); g.fill(); g.stroke();
        g.fillStyle = "#efe2bf";
        g.font = "600 12px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("商", 0, 4);
        if (hovered || distPlayer < 260) {
          drawLabelPill(g, 0, -21, ent.name, "caravan");
        }
      } else if (ent.kind === "npc") {
        const isAlly = allyNpcId && allyNpcId === ent.npcId;
        if (isAlly) {
          g.strokeStyle = "rgba(242, 220, 152, 0.78)";
          g.lineWidth = 1.8;
          g.beginPath(); g.arc(0, 0, 19, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = "#162123";
        g.strokeStyle = isAlly ? "#f2dc98" : hovered ? "#ffffff" : "#8dd2de";
        g.lineWidth = hovered || isAlly ? 2.4 : 1.8;
        g.beginPath(); g.arc(0, 0, 13.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = isAlly ? "#fff0be" : "#c8f0f6";
        g.font = "700 12px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("侠", 0, 4);
        if (hovered || isAlly || distPlayer < 240) {
          drawLabelPill(g, 0, -24, (isAlly ? "🤝 " : "") + ent.name, isAlly ? "secret" : "caravan");
        }
      } else if (ent.kind === "wild") {
        const pulse = Math.sin(t * 4 + ent.x * 0.05) * 1.5;
        const ringColor = ent.isRare ? "#f6e5a4" : (ELEM_STROKE[ent.elem] || "rgba(230, 226, 214, 0.8)");
        if (ent.isRare) {
          g.save();
          g.rotate(t * 1.1);
          g.strokeStyle = "rgba(246, 229, 164, 0.78)";
          g.lineWidth = 1.6;
          g.setLineDash([4, 4]);
          g.beginPath(); g.arc(0, pulse, 20, 0, Math.PI * 2); g.stroke();
          g.restore();
        }
        g.fillStyle = ent.isRare ? "#242116" : "#191c1a";
        g.strokeStyle = hovered ? "#ffffff" : ringColor;
        g.lineWidth = hovered || ent.isRare ? 2.6 : 1.8;
        g.beginPath(); g.arc(0, pulse, 13, 0, Math.PI * 2); g.fill(); g.stroke();

        // Ink beast glyph
        const cleanSpName = ent.name.replace("野生", "").replace("★异种·", "");
        const shortName = cleanSpName.slice(-1);
        g.fillStyle = ent.isRare ? "#fff1be" : "#f3efe6";
        g.font = "600 12px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText(shortName, 0, 4 + pulse);

        if (hovered || distPlayer < 190 || (ent.isRare && cam.zoom >= 0.85)) {
          drawLabelPill(g, 0, -22 + pulse, (ent.isRare ? "★" : "") + cleanSpName + " Lv." + ent.level, ent.isRare ? "secret" : "wild");
        }
      } else if (ent.kind === "bandit") {
        const aggro = distPlayer < 175 && ent.cooldown <= 0;
        if (aggro) {
          g.strokeStyle = `rgba(218, 96, 86, ${0.4 + Math.sin(t * 10) * 0.3})`;
          g.lineWidth = 2;
          g.beginPath(); g.arc(0, 0, 24 + Math.sin(t * 8) * 3, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = "#261615";
        g.strokeStyle = aggro ? "#e07065" : "rgba(210, 128, 118, 0.82)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, -15); g.lineTo(14, 0); g.lineTo(0, 15); g.lineTo(-14, 0);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = "#f5d6d0";
        g.font = "700 12px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("敌", 0, 4);

        if (hovered || distPlayer < 230 || aggro) {
          drawLabelPill(g, 0, -24, (aggro ? "⚠ " : "") + ent.name + " Lv." + ent.level, "danger");
        }
      } else if (ent.kind === "boss") {
        const pulse = 28 + Math.sin(t * 3.5) * 4;
        g.strokeStyle = "rgba(218, 112, 98, 0.65)";
        g.lineWidth = 2.2;
        g.beginPath(); g.arc(0, 0, pulse, 0, Math.PI * 2); g.stroke();

        g.fillStyle = "#241816";
        g.strokeStyle = "#e8c89e";
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#f5e4c4";
        g.font = "700 15px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("傀", 0, 5);
        drawLabelPill(g, 0, -32, "✦ " + ent.name, "danger");
      } else if (ent.kind === "elite") {
        // Seasonal Elite King (天象妖王)
        g.save();
        g.rotate(t * 0.9);
        g.strokeStyle = "rgba(236, 178, 108, 0.85)";
        g.lineWidth = 2.2;
        g.setLineDash([7, 5]);
        g.beginPath(); g.arc(0, 0, 25, 0, Math.PI * 2); g.stroke();
        g.restore();

        g.fillStyle = "#291814";
        g.strokeStyle = "#f2c886";
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(0, 0, 17, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#fce7bc";
        g.font = "700 14px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("王", 0, 5);
        if (hovered || distPlayer < 320 || cam.zoom >= 0.8) {
          drawLabelPill(g, 0, -30, "👑 " + ent.name.replace(/^.*?·/, "") + " Lv." + ent.level, "danger");
        }
      } else if (ent.kind === "omen") {
        // Glowing Open-World Random Encounter (江湖奇遇)
        const bob = Math.sin(t * 3 + ent.x * 0.02) * 3;
        g.translate(0, bob);
        const og = g.createRadialGradient(0, 0, 2, 0, 0, 26);
        og.addColorStop(0, "rgba(244, 224, 158, 0.65)");
        og.addColorStop(1, "rgba(244, 224, 158, 0)");
        g.fillStyle = og;
        g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();

        g.save();
        g.rotate(t * 0.7);
        g.strokeStyle = "rgba(244, 224, 158, 0.8)";
        g.lineWidth = 1.5;
        g.strokeRect(-11, -11, 22, 22);
        g.restore();

        g.fillStyle = "#221f14";
        g.strokeStyle = "#f4e09e";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, -13); g.lineTo(13, 0); g.lineTo(0, 13); g.lineTo(-13, 0);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = "#fff1c2";
        g.font = "700 12px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("奇", 0, 4);

        if (hovered || distPlayer < 240) {
          drawLabelPill(g, 0, -25, "✦ " + ent.name.replace("奇遇·", ""), "secret");
        }
      } else if (ent.kind === "sos") {
        // Urgent Flying-Sword SOS Rescue Beacon!
        const pulse = 20 + Math.sin(t * 8) * 6;
        g.strokeStyle = "rgba(232, 110, 98, 0.85)";
        g.lineWidth = 2.2;
        g.beginPath(); g.arc(0, 0, pulse, 0, Math.PI * 2); g.stroke();

        g.fillStyle = "#2b1618";
        g.strokeStyle = "#8dd2de";
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#fff1cc";
        g.font = "700 13px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText("救", 0, 5);
        drawLabelPill(g, 0, -28, "✉ 驰援·" + ent.npcName, "danger");
      }

      g.restore();
    }

    function drawSquadAndPlayer(g, state, dtReal, t, nightAlpha) {
      const p = state.player;
      const activeBeasts = state.activeUids
        .map((id) => state.beasts.find((b) => b.uid === id))
        .filter(Boolean);

      // Update spring-following positions for active beasts
      while (followers.length < activeBeasts.length) {
        followers.push({ x: p.x - 24, y: p.y + 18 });
      }
      followers.length = activeBeasts.length;

      for (let i = 0; i < activeBeasts.length; i++) {
        const b = activeBeasts[i];
        const ang = (i / Math.max(1, activeBeasts.length)) * Math.PI * 1.4 + Math.PI * 0.75 + Math.sin(t * 1.8 + i) * 0.2;
        const desiredX = p.x + Math.cos(ang) * 32 * -p.facing;
        const desiredY = p.y + Math.sin(ang) * 26 + 10;
        const f = followers[i];
        const k = 1 - Math.exp(-dtReal * 5.2);
        f.x += (desiredX - f.x) * k;
        f.y += (desiredY - f.y) * k;

        // Draw beast companion orb (with high-tier & Saint halo!)
        const tier = b.tier || 1;
        g.save();
        g.translate(f.x, f.y);
        if (tier >= 10) {
          g.save();
          g.rotate(t * 1.4);
          g.strokeStyle = "rgba(242, 220, 152, 0.88)";
          g.lineWidth = 1.6;
          g.setLineDash([5, 4]);
          g.beginPath(); g.arc(0, 0, 15.5, 0, Math.PI * 2); g.stroke();
          g.restore();
        } else if (tier >= 7) {
          g.strokeStyle = "rgba(235, 224, 182, 0.48)";
          g.lineWidth = 1.2;
          g.beginPath(); g.arc(0, 0, 13.5, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = tier >= 10 ? "#242014" : "#171a18";
        g.strokeStyle = tier >= 10 ? "#f2dc98" : (ELEM_STROKE[b.elem] || "#f3efe6");
        g.lineWidth = tier >= 10 ? 2.2 : 1.8;
        g.beginPath(); g.arc(0, 0, tier >= 10 ? 11 : 9.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = tier >= 10 ? "#f7e7b4" : "#f3efe6";
        g.font = "600 10px 'Noto Serif SC', serif";
        g.textAlign = "center";
        g.fillText(tier >= 10 ? "圣" : b.name.slice(-1), 0, 3.5);
        g.restore();
      }

      // Draw Player Cultivator
      g.save();
      g.translate(p.x, p.y);

      // Soft warm lantern halo at night
      if (nightAlpha > 0.08) {
        const lg = g.createRadialGradient(0, 0, 12, 0, 0, 140);
        lg.addColorStop(0, `rgba(244, 232, 196, ${nightAlpha * 0.52})`);
        lg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = lg;
        g.beginPath(); g.arc(0, 0, 140, 0, Math.PI * 2); g.fill();
      }

      // Meditation Daoist aura rings
      if (state.meditating) {
        for (let k = 0; k < 2; k++) {
          const ph = ((t * 0.7 + k * 0.5) % 1);
          g.strokeStyle = `rgba(235, 224, 182, ${(1 - ph) * 0.72})`;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(0, 0, 18 + ph * 34, 0, Math.PI * 2);
          g.stroke();
        }
      }

      const moving = p.targetX !== null && p.targetY !== null;
      const bob = moving ? Math.abs(Math.sin(t * 11)) * -3.5 : Math.sin(t * 2.5) * -1.2;

      // Ground shadow
      g.fillStyle = "rgba(0,0,0,0.45)";
      g.beginPath(); g.ellipse(0, 14, 13, 5, 0, 0, Math.PI * 2); g.fill();

      // White-ink cloak & bamboo-hat silhouette
      g.translate(0, bob);

      // Subtle fluttering ink sash ribbon trailing behind the cultivator while moving
      const tailDir = -(p.facing || 1);
      const sway = Math.sin(t * (moving ? 14 : 3.2)) * (moving ? 4.5 : 1.6);
      g.strokeStyle = "rgba(243, 239, 230, 0.72)";
      g.lineWidth = 2.4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(tailDir * 8, 2);
      g.quadraticCurveTo(tailDir * (moving ? 18 : 13), 5 + sway, tailDir * (moving ? 25 : 16), 9 - sway * 0.5);
      g.stroke();

      g.fillStyle = "#f3efe6";
      g.strokeStyle = "#111311";
      g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill(); g.stroke();

      // Bamboo hat rim (斗笠)
      g.fillStyle = "#161816";
      g.strokeStyle = "#f3efe6";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-15, -5);
      g.quadraticCurveTo(0, -16, 15, -5);
      g.quadraticCurveTo(0, -1, -15, -5);
      g.fill(); g.stroke();

      // Cultivator seal center dot
      g.fillStyle = "#141614";
      g.font = "700 10px 'Noto Serif SC', serif";
      g.textAlign = "center";
      g.fillText("道", 0, 7);

      if (state.meditating) {
        drawLabelPill(g, 0, -25, "⚡ 打坐修炼中", "secret");
      }
      g.restore();
    }

    function drawLabelPill(g, x, y, text, style) {
      g.save();
      g.font = style === "town" || style === "town-near" || style === "secret"
        ? "600 13px 'Noto Serif SC', 'Songti SC', serif"
        : "500 11px 'Noto Serif SC', 'Microsoft YaHei', sans-serif";
      const tw = g.measureText(text).width;
      const padX = 8;
      const bw = tw + padX * 2;
      const bh = 20;

      g.fillStyle = style === "danger"
        ? "rgba(44, 18, 16, 0.88)"
        : style === "town-near" || style === "hint"
          ? "rgba(243, 239, 230, 0.92)"
          : "rgba(14, 16, 15, 0.82)";
      g.strokeStyle = style === "danger"
        ? "rgba(220, 114, 102, 0.7)"
        : style === "secret"
          ? "rgba(232, 220, 174, 0.72)"
          : "rgba(243, 239, 230, 0.28)";
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x - bw * 0.5, y - bh * 0.5, bw, bh, 4);
      g.fill();
      g.stroke();

      g.fillStyle = style === "town-near" || style === "hint"
        ? "#111311"
        : style === "danger"
          ? "#f6c9c2"
          : style === "secret"
            ? "#efe4bd"
            : "#f3efe6";
      g.textAlign = "center";
      g.fillText(text, x, y + 4);
      g.restore();
    }

    function drawAtmosphere(g, w, h, clock, p, dtReal, saintSkyTimer = 0) {
      // Smooth Night Tint (with soft vignette)
      if (clock.nightAlpha > 0.01) {
        g.save();
        g.fillStyle = `rgba(9, 13, 20, ${clock.nightAlpha})`;
        g.fillRect(0, 0, w, h);
        g.restore();
      }

      // Golden-Ink Saint Sky Phenomenon across the entire overworld after Saint Ascension!
      if (saintSkyTimer > 0) {
        const intensity = Math.min(1, saintSkyTimer / 6);
        g.save();
        const sg = g.createRadialGradient(w * 0.5, h * 0.3, 40, w * 0.5, h * 0.5, w * 0.72);
        sg.addColorStop(0, `rgba(246, 226, 160, ${0.14 * intensity})`);
        sg.addColorStop(1, "rgba(246, 226, 160, 0)");
        g.fillStyle = sg;
        g.fillRect(0, 0, w, h);

        // Descending golden starlight motes
        for (let i = 0; i < 34; i++) {
          const sx = ((i * 137 + animTime * 22 + Math.sin(animTime + i) * 28) % w + w) % w;
          const sy = ((i * 89 + animTime * 48 * (0.6 + (i % 3) * 0.3)) % h);
          g.fillStyle = `rgba(250, 234, 174, ${(0.35 + Math.sin(animTime * 4 + i) * 0.25) * intensity})`;
          g.beginPath();
          g.arc(sx, sy, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }

      // Seasonal weather particles
      const sid = clock.season.id;
      g.save();
      for (const pt of particles) {
        if (sid === "spring") {
          pt.y += dtReal * 0.55 * pt.speed;
          pt.x -= dtReal * 0.14 * pt.speed;
        } else if (sid === "thunder") {
          pt.y += dtReal * 0.72 * pt.speed;
          pt.x -= dtReal * 0.22 * pt.speed;
        } else if (sid === "drought") {
          pt.x += dtReal * 0.24 * pt.speed;
          pt.y += Math.sin(animTime * 2 + pt.phase) * dtReal * 0.04;
        } else {
          pt.y += dtReal * 0.12 * pt.speed;
          pt.x += Math.sin(animTime * 1.4 + pt.phase) * dtReal * 0.05;
        }
        if (pt.y > 1) pt.y -= 1;
        if (pt.y < 0) pt.y += 1;
        if (pt.x > 1) pt.x -= 1;
        if (pt.x < 0) pt.x += 1;

        const px = pt.x * w;
        const py = pt.y * h;
        if (sid === "spring" || sid === "thunder") {
          g.strokeStyle = sid === "thunder" ? "rgba(215, 224, 232, 0.22)" : "rgba(185, 208, 214, 0.18)";
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px - 4, py + 13);
          g.stroke();
        } else if (sid === "drought") {
          g.fillStyle = "rgba(218, 202, 168, 0.18)";
          g.fillRect(px, py, pt.size * 1.8, pt.size * 0.8);
        } else {
          g.fillStyle = "rgba(240, 244, 246, 0.34)";
          g.beginPath(); g.arc(px, py, pt.size, 0, Math.PI * 2); g.fill();
        }
      }
      g.restore();
    }

    function getMinimapTransform(mw, mh, state) {
      const b = Sim.getUnlockedBounds(state);
      const bw = b.maxX - b.minX;
      const bh = b.maxY - b.minY;
      const scale = Math.min(mw / bw, mh / bh);
      const ox = (mw - bw * scale) * 0.5;
      const oy = (mh - bh * scale) * 0.5;
      return { b, scale, ox, oy };
    }

    function minimapToWorld(state, nx, ny) {
      const mw = minimapCanvas?.width || 216;
      const mh = minimapCanvas?.height || 140;
      const { b, scale, ox, oy } = getMinimapTransform(mw, mh, state);
      const wx = b.minX + (nx * mw - ox) / scale;
      const wy = b.minY + (ny * mh - oy) / scale;
      return {
        x: Math.max(60, Math.min(D.MAP_W - 60, wx)),
        y: Math.max(60, Math.min(D.MAP_H - 60, wy))
      };
    }

    function drawMinimap(mg, mw, mh, state, viewW, viewH) {
      mg.fillStyle = "#090b0a";
      mg.fillRect(0, 0, mw, mh);

      const { b, scale, ox, oy } = getMinimapTransform(mw, mh, state);
      const toMx = (wx) => ox + (wx - b.minX) * scale;
      const toMy = (wy) => oy + (wy - b.minY) * scale;

      mg.save();
      mg.beginPath();
      mg.rect(ox, oy, (b.maxX - b.minX) * scale, (b.maxY - b.minY) * scale);
      mg.clip();

      // Draw ONLY the unlocked bounds crop of the terrain canvas!
      const tScaleX = terrainCanvas.width / D.MAP_W;
      const tScaleY = terrainCanvas.height / D.MAP_H;
      mg.drawImage(
        terrainCanvas,
        b.minX * tScaleX, b.minY * tScaleY, (b.maxX - b.minX) * tScaleX, (b.maxY - b.minY) * tScaleY,
        ox, oy, (b.maxX - b.minX) * scale, (b.maxY - b.minY) * scale
      );

      // Subtle Exploration Fog overlay on Minimap so charting progress shows live!
      if (window.WorldV2 && state.fogGrid) {
        const fScaleX = fogCanvas.width / D.MAP_W;
        const fScaleY = fogCanvas.height / D.MAP_H;
        mg.save();
        mg.globalAlpha = 0.65;
        mg.drawImage(
          fogCanvas,
          b.minX * fScaleX, b.minY * fScaleY, (b.maxX - b.minX) * fScaleX, (b.maxY - b.minY) * fScaleY,
          ox, oy, (b.maxX - b.minX) * scale, (b.maxY - b.minY) * scale
        );
        mg.restore();
      }

      // 100% Opaque solid mask over any still-locked domains within the current minimap crop!
      const qm = D.DOMAINS[4];
      const quadRects = {
        xiyan_domain: [0, 0, 1800, 1200],
        beize_domain: [1800, 1200, 1800, 1200],
        qilei_domain: [1800, 0, 1800, 1200]
      };
      mg.fillStyle = "#090b0a";
      for (const dom of D.DOMAINS) {
        if (Sim.isDomainUnlocked(state, dom)) continue;
        if (dom.id === "qingming_domain") {
          mg.beginPath();
          mg.arc(toMx(qm.center.x), toMy(qm.center.y), qm.radius * scale, 0, Math.PI * 2);
          mg.fill();
          if ((state.realm || 1) >= 4) {
            mg.strokeStyle = "rgba(233, 217, 164, 0.55)";
            mg.lineWidth = 1;
            mg.stroke();
          }
        } else if (quadRects[dom.id]) {
          const [qx, qy, qw, qh] = quadRects[dom.id];
          mg.fillRect(toMx(qx), toMy(qy), qw * scale, qh * scale);
        }
      }

      // Landmarks (ONLY unlocked domains!)
      for (const lm of D.LANDMARKS) {
        if (!Sim.isPointUnlocked(state, lm.x, lm.y)) continue;
        mg.fillStyle = lm.kind === "town"
          ? "#f3efe6"
          : lm.kind === "secret"
            ? "#e8d79c"
            : "rgba(195, 205, 198, 0.5)";
        mg.beginPath();
        mg.arc(toMx(lm.x), toMy(lm.y), lm.kind === "town" ? 3.5 : lm.kind === "secret" ? 4 : 2, 0, Math.PI * 2);
        mg.fill();
      }

      // Entities (ONLY unlocked domains!)
      for (const ent of state.entities) {
        if (ent.kind === "resource" || !Sim.isPointUnlocked(state, ent.x, ent.y)) continue;
        const ex = toMx(ent.x);
        const ey = toMy(ent.y);
        if (ent.kind === "omen") {
          mg.fillStyle = "#f5e096";
          mg.fillRect(ex - 2, ey - 2, 4, 4);
          continue;
        }
        if (ent.kind === "elite") {
          mg.fillStyle = "#f49e6a";
          mg.fillRect(ex - 2.5, ey - 2.5, 5, 5);
          continue;
        }
        if (ent.kind === "npc") {
          mg.fillStyle = "#8dd2de";
          mg.fillRect(ex - 2, ey - 2, 4, 4);
          continue;
        }
        if (ent.kind === "sos") {
          mg.fillStyle = "#ff6d63";
          mg.fillRect(ex - 3, ey - 3, 6, 6);
          continue;
        }
        mg.fillStyle = ent.kind === "bandit" || ent.kind === "boss"
          ? "#de6d62"
          : ent.kind === "caravan"
            ? "#e8d29c"
            : "rgba(155, 200, 214, 0.8)";
        mg.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      }

      // Camera viewport rectangle
      const vw = (viewW / cam.zoom) * scale;
      const vh = (viewH / cam.zoom) * scale;
      mg.strokeStyle = "rgba(243, 239, 230, 0.45)";
      mg.lineWidth = 1;
      mg.strokeRect(toMx(cam.x) - vw * 0.5, toMy(cam.y) - vh * 0.5, vw, vh);

      // Player marker
      mg.fillStyle = "#ffffff";
      mg.beginPath();
      mg.arc(toMx(state.player.x), toMy(state.player.y), 3.8, 0, Math.PI * 2);
      mg.fill();
      mg.restore();
    }

    return {
      cam,
      screenToWorld,
      minimapToWorld,
      hitTest,
      setHover,
      addRipple,
      addDomainWave,
      addPopup,
      centerOn,
      zoomBy,
      updateAndDraw
    };
  }

  window.WorldMapRenderer = { create };
})();
