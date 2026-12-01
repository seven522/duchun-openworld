(() => {
  "use strict";

  // 《菇真人》暗黑本草水墨志怪统一画风渲染器（覆盖全量 48 张资产，且若 assets/*.jpg 存在则自动让位给真实手绘/AI位图）
  const D = window.GzrData;
  const CACHE = {};

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedStr) {
    let x = hashStr(seedStr) || 1234567;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return ((x >>> 0) % 100000) / 100000;
    };
  }

  function drawDarkHerbalGround(ctx, W, H, accent, rng) {
    // 1. 深墨熏纸暗底
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.46, 18, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, "#232821");
    bg.addColorStop(0.55, "#161a16");
    bg.addColorStop(1, "#0b0d0b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. 流派幽荧暗雾晕染 (<= 18%)
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.48, 8, W * 0.5, H * 0.48, W * 0.44);
    glow.addColorStop(0, accent + "38");
    glow.addColorStop(0.55, accent + "12");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 3. 宣纸纤维微颗粒与水墨晕斑
    ctx.fillStyle = "rgba(218, 204, 174, 0.045)";
    for (let i = 0; i < 95; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const w = 4 + rng() * 18;
      ctx.fillRect(x, y, w, 1);
    }
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(rng() * W, rng() * H, 10 + rng() * 26, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? "rgba(8, 10, 8, 0.22)" : "rgba(216, 200, 168, 0.025)";
      ctx.fill();
    }

    // 4. 古籍本草极细暗金内框线（极克制，保留留白呼吸感）
    ctx.strokeStyle = "rgba(214, 196, 158, 0.16)";
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, W - 20, H - 20);
  }

  function drawSporeMotes(ctx, W, H, accent, count, rng) {
    for (let i = 0; i < count; i++) {
      const x = 34 + rng() * (W - 68);
      const y = 30 + rng() * (H - 60);
      const r = 1.2 + rng() * 2.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? "#efe5cc" : accent;
      ctx.globalAlpha = 0.28 + rng() * 0.58;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMyceliumRoots(ctx, cx, baseY, accent, count, spread, rng) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const dir = (i / Math.max(1, count - 1) - 0.5) * 2;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 6, baseY);
      const midX = cx + dir * (spread * (0.45 + rng() * 0.4));
      const midY = baseY + 14 + rng() * 16;
      const endX = midX + dir * (16 + rng() * 22);
      const endY = baseY + 28 + rng() * 22;
      ctx.quadraticCurveTo(midX, midY, endX, endY);
      ctx.strokeStyle = i % 3 === 0 ? accent + "99" : "#8f8672";
      ctx.lineWidth = 1.1 + rng() * 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== 29 株菌株专属暗黑本草图谱 ====================
  function drawMushroomPlate(ctx, W, H, key, rng) {
    const guId = key.replace(/^gu_/, "");
    const tpl = D.MUSHROOMS[guId] || { path: "rot", rank: 1, name: "野菇" };
    const accent = (D.PATHS[tpl.path] && D.PATHS[tpl.path].color) || "#63d284";
    drawDarkHerbalGround(ctx, W, H, accent, rng);

    const cx = W / 2;
    const cy = H * 0.52;

    // 高转仙环/阵纹（四~六转或异种）
    if (tpl.rank >= 4 || tpl.mutated) {
      ctx.save();
      ctx.strokeStyle = tpl.mutated ? "#ba85ff66" : accent + "55";
      ctx.lineWidth = 1.6;
      ctx.setLineDash(tpl.mutated ? [4, 4] : [10, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 76, 0, Math.PI * 2);
      ctx.stroke();
      if (tpl.rank >= 6) {
        ctx.setLineDash([]);
        ctx.strokeStyle = "#e5bc6388";
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 86, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMyceliumRoots(ctx, cx, H * 0.76, accent, 7 + tpl.rank, 54, rng);

    // 特殊形态分类绘制
    if (guId === "blood_skull_cap") {
      // 血颅洗窍菇：赤玉骷髅菌伞
      drawStem(ctx, cx, cy + 8, cx - 4, H * 0.77, 13, "#7a2c34", accent);
      ctx.save();
      ctx.fillStyle = "#4d1a21";
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy - 22, 46, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(cx + 26, cy + 20);
      ctx.lineTo(cx - 26, cy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 骷髅眼窝发光血浆
      ctx.fillStyle = "#ff5b6c";
      ctx.beginPath(); ctx.ellipse(cx - 16, cy - 18, 9, 11, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 16, cy - 18, 9, 11, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#12080a";
      ctx.beginPath(); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx - 6, cy + 5); ctx.lineTo(cx + 6, cy + 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (guId === "spring_autumn_cap") {
      // 六转仙菇·春秋蜕菌：古金蝉蜕双翼与枯荣半伞
      drawStem(ctx, cx, cy + 6, cx, H * 0.78, 12, "#bda266", "#e5bc63");
      ctx.save();
      // 左右春秋双翼菌伞
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 34);
        ctx.bezierCurveTo(cx + side * 78, cy - 62, cx + side * 88, cy + 16, cx + side * 12, cy + 14);
        ctx.closePath();
        ctx.fillStyle = side < 0 ? "#4e3d21" : "#254534";
        ctx.fill();
        ctx.strokeStyle = side < 0 ? "#e5bc63" : "#63d284";
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      // 中心蝉蜕金脊
      ctx.fillStyle = "#e5bc63";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8, 14, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#090b09";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    } else if (guId === "sky_volt_brain" || guId === "nightmare_cap") {
      // 脑髓 / 梦魇邪眼悬浮菌
      drawStem(ctx, cx, cy + 20, cx, H * 0.78, 10, "#242836", accent);
      ctx.save();
      ctx.fillStyle = guId === "sky_volt_brain" ? "#1c2c44" : "#2a1b3d";
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 16, 54, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 脑沟闪电或邪瞳
      if (guId === "sky_volt_brain") {
        ctx.strokeStyle = "#76beff";
        ctx.lineWidth = 2.2;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(cx - 38, cy - 16 + k * 10);
          ctx.quadraticCurveTo(cx, cy - 28 + k * 9, cx + 38, cy - 14 + k * 10);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = "#d89eff";
        ctx.beginPath();
        ctx.ellipse(cx, cy - 16, 26, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#12091c";
        ctx.beginPath();
        ctx.ellipse(cx, cy - 16, 6, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (guId === "mut_mad_laugh" || guId === "mut_blind_eater") {
      // 裂口狂笑 / 无眼盲口畸变菇
      drawStem(ctx, cx, cy + 12, cx + 6, H * 0.77, 14, "#35263d", accent);
      ctx.save();
      ctx.fillStyle = "#241b29";
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy - 14, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 裂开大嘴与锯齿菌牙
      ctx.fillStyle = "#0b070e";
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 34, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      for (let t = -3; t <= 3; t++) {
        ctx.fillStyle = "#e6dcc5";
        ctx.beginPath();
        ctx.moveTo(cx + t * 9 - 3, cy - 4);
        ctx.lineTo(cx + t * 9, cy + 7);
        ctx.lineTo(cx + t * 9 + 3, cy - 4);
        ctx.fill();
      }
      ctx.restore();
    } else if (guId === "mut_blood_bone") {
      // 双生血骨菇：双茎缠绕
      drawStem(ctx, cx - 22, cy - 6, cx, H * 0.76, 10, "#9e313f", "#de5260");
      drawStem(ctx, cx + 22, cy - 14, cx, H * 0.76, 10, "#cfc5ae", "#e8dec6");
      drawCap(ctx, cx - 26, cy - 18, 36, 24, "#5c1b24", "#de5260", "dome", rng);
      drawCap(ctx, cx + 26, cy - 26, 38, 25, "#6b6456", "#e8dec6", "spiky", rng);
    } else {
      // 经典暗黑本草菇家族：按流派和转数变化伞形、褶皱、滴液与层数
      const tiers = tpl.rank >= 5 ? 3 : (tpl.rank >= 3 ? 2 : 1);
      const styleMap = { rot: "inverted", blood: "umbrella", bone: "spiky", thunder: "pagoda", illusion: "bell", meta: "lantern" };
      const capStyle = styleMap[tpl.path] || "umbrella";
      const stemCol = tpl.path === "bone" ? "#b7ae9a" : (tpl.path === "blood" ? "#6e2932" : "#5e5a4d");
      drawStem(ctx, cx + (rng() - 0.5) * 14, cy - 12, cx, H * 0.77, 11 + tpl.rank, stemCol, accent);

      for (let t = 0; t < tiers; t++) {
        const ty = cy - 22 - t * 24;
        const rw = (58 + tpl.rank * 3) * (1 - t * 0.24);
        const rh = (32 + tpl.rank * 2) * (1 - t * 0.16);
        const capDark = tpl.path === "bone" ? "#5a5446" : (tpl.path === "blood" ? "#4a1720" : "#1f2822");
        drawCap(ctx, cx, ty, rw, rh, capDark, accent, capStyle, rng);
      }

      // 伞下悬垂菌丝/雷丝/血滴
      ctx.strokeStyle = accent + "bb";
      ctx.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const sx = cx + i * 14;
        ctx.beginPath();
        ctx.moveTo(sx, cy - 8);
        ctx.quadraticCurveTo(sx + (rng() - 0.5) * 14, cy + 16, sx + (rng() - 0.5) * 10, cy + 32 + rng() * 14);
        ctx.stroke();
      }
    }

    drawSporeMotes(ctx, W, H, accent, 16 + tpl.rank * 4, rng);
  }

  function drawStem(ctx, x1, y1, x2, y2, width, fillCol, glowCol) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1 - width * 0.45, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 - width * 0.7, (y1 + y2) / 2, x2 - width * 0.6, y2);
    ctx.lineTo(x2 + width * 0.6, y2);
    ctx.quadraticCurveTo((x1 + x2) / 2 + width * 0.55, (y1 + y2) / 2, x1 + width * 0.45, y1);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = "#080a08";
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // 菌柄高光脉络
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 4);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2, x2, y2 - 4);
    ctx.strokeStyle = glowCol + "77";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawCap(ctx, cx, cy, rw, rh, baseCol, accent, style, rng) {
    ctx.save();
    ctx.beginPath();
    if (style === "inverted") {
      ctx.moveTo(cx - rw, cy - rh * 0.2);
      ctx.quadraticCurveTo(cx, cy - rh * 1.35, cx + rw, cy - rh * 0.2);
      ctx.quadraticCurveTo(cx + rw * 0.5, cy + rh * 0.55, cx, cy + rh * 0.35);
      ctx.quadraticCurveTo(cx - rw * 0.5, cy + rh * 0.55, cx - rw, cy - rh * 0.2);
    } else if (style === "spiky") {
      ctx.moveTo(cx - rw, cy + rh * 0.2);
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        const rad = i % 2 === 1 ? 1.18 : 0.92;
        ctx.lineTo(cx + Math.cos(a) * rw * rad, cy + Math.sin(a) * rh * 1.15 * rad);
      }
      ctx.closePath();
    } else if (style === "bell") {
      ctx.moveTo(cx - rw * 0.72, cy + rh * 0.55);
      ctx.bezierCurveTo(cx - rw * 0.8, cy - rh * 1.25, cx + rw * 0.8, cy - rh * 1.25, cx + rw * 0.72, cy + rh * 0.55);
      ctx.quadraticCurveTo(cx, cy + rh * 0.2, cx - rw * 0.72, cy + rh * 0.55);
    } else {
      ctx.ellipse(cx, cy, rw, rh, 0, Math.PI, 0);
      ctx.quadraticCurveTo(cx, cy + rh * 0.42, cx - rw, cy);
    }
    ctx.closePath();
    const gr = ctx.createLinearGradient(cx, cy - rh, cx, cy + rh * 0.5);
    gr.addColorStop(0, baseCol);
    gr.addColorStop(0.7, "#141714");
    gr.addColorStop(1, accent + "66");
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.strokeStyle = "#070907";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // 菌伞斑纹与荧光边缘
    ctx.strokeStyle = accent + "cc";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.82, cy + rh * 0.08);
    ctx.quadraticCurveTo(cx, cy + rh * 0.34, cx + rw * 0.82, cy + rh * 0.08);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const px = cx + (rng() - 0.5) * rw * 1.15;
      const py = cy - rh * (0.18 + rng() * 0.55);
      ctx.beginPath();
      ctx.arc(px, py, 2.2 + rng() * 4.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? accent + "cc" : "#dfd4bc88";
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== 5 大病菌解剖图谱 ====================
  function drawPathogenPlate(ctx, W, H, key, rng) {
    const pathId = key.replace(/^pathogen_/, "");
    const accent = (D.PATHS[pathId] && D.PATHS[pathId].color) || "#63d284";
    drawDarkHerbalGround(ctx, W, H, accent, rng);
    const cx = W / 2, cy = H / 2;

    // 圆形本草解剖镜框
    ctx.strokeStyle = accent + "66";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 84, 0, Math.PI * 2);
    ctx.stroke();

    // 放射菌丝网络
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + rng() * 0.2;
      const len = 34 + rng() * 44;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(
        cx + Math.cos(ang + 0.35) * len * 0.6,
        cy + Math.sin(ang + 0.35) * len * 0.6,
        cx + Math.cos(ang) * len,
        cy + Math.sin(ang) * len
      );
      ctx.strokeStyle = i % 2 ? accent : "#c9bfa6";
      ctx.lineWidth = 1.4 + rng() * 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len, 3 + rng() * 4, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
    }

    // 中心病原孢核
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#121612";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSporeMotes(ctx, W, H, accent, 22, rng);
  }

  // ==================== 主角三阶段异变肖像 + 6 大江湖人物 ====================
  function drawCharacterPortrait(ctx, W, H, key, rng) {
    const cfgMap = {
      hero_stage1: { accent: "#63d284", robe: "#232a24", skin: "#cbbda4", eye: "#79e398", stage: 1, prop: "vial" },
      hero_stage2: { accent: "#ba85ff", robe: "#22212b", skin: "#bfb8ad", eye: "#c996ff", stage: 2, prop: "bone_shoulder" },
      hero_stage3: { accent: "#de5260", robe: "#29181d", skin: "#cfc7bc", eye: "#ff5c70", stage: 3, prop: "crown_spores" },
      npc_guyue_han: { accent: "#d4c38e", robe: "#363832", skin: "#d6cab2", eye: "#1c1f1a", prop: "fan" },
      npc_bone_granny: { accent: "#e8dec6", robe: "#26231e", skin: "#ada392", eye: "#f0d38b", prop: "one_eye" },
      npc_blood_butcher: { accent: "#de5260", robe: "#381a1f", skin: "#b8968b", eye: "#ff5e6e", prop: "cleaver" },
      npc_qinglan_warden: { accent: "#68b0ff", robe: "#1c2c33", skin: "#d2c8b6", eye: "#78beff", prop: "lantern" },
      npc_achou: { accent: "#ba85ff", robe: "#29272b", skin: "#bab0a2", eye: "#ba85ff", prop: "blindfold" },
      npc_mother_envoy: { accent: "#e5bc63", robe: "#2d2619", skin: "#161410", eye: "#f0c96e", prop: "hood" }
    };
    const c = cfgMap[key] || cfgMap.hero_stage1;
    drawDarkHerbalGround(ctx, W, H, c.accent, rng);
    const cx = W / 2;

    // 背后菌相光环（三阶/母菌使）
    if (c.stage === 3 || key === "npc_mother_envoy") {
      ctx.save();
      ctx.strokeStyle = c.accent + "88";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, 108, 72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 58, 108 + Math.sin(a) * 58);
        ctx.lineTo(cx + Math.cos(a) * 82, 108 + Math.sin(a) * 82);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 墨袍肩颈剪影
    ctx.fillStyle = c.robe;
    ctx.strokeStyle = "#080a08";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 84, H - 10);
    ctx.quadraticCurveTo(cx - 72, 162, cx - 22, 148);
    ctx.lineTo(cx + 22, 148);
    ctx.quadraticCurveTo(cx + 72, 162, cx + 84, H - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 交领衣襟水墨线
    ctx.strokeStyle = c.accent + "77";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 24, 152);
    ctx.lineTo(cx + 8, 224);
    ctx.moveTo(cx + 24, 152);
    ctx.lineTo(cx - 12, 212);
    ctx.stroke();

    // 头部与发髻/兜帽
    ctx.fillStyle = "#101210";
    ctx.beginPath();
    ctx.ellipse(cx, 104, 42, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // 面庞
    ctx.fillStyle = c.skin;
    ctx.strokeStyle = "#080a08";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, 110, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 束发顶髻（除兜帽）
    if (c.prop !== "hood") {
      ctx.fillStyle = "#0d0f0d";
      ctx.beginPath();
      ctx.arc(cx, 62, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.accent + "aa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 24, 62);
      ctx.lineTo(cx + 24, 62);
      ctx.stroke();
    }

    // 眉眼与异变特征
    if (c.prop === "blindfold") {
      // 阿丑：苍紫荧光菌丝轻柔覆目
      ctx.strokeStyle = "#ba85ff";
      ctx.lineWidth = 2.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 28, 104 + i * 5);
        ctx.quadraticCurveTo(cx, 100 + i * 3, cx + 28, 105 + i * 5);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = c.eye;
      if (c.prop !== "one_eye") {
        ctx.beginPath(); ctx.ellipse(cx - 12, 106, 5, 2.5, 0.1, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = "#5a5346"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 17, 106); ctx.lineTo(cx - 7, 106); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(cx + 12, 106, 5, 2.5, -0.1, 0, Math.PI * 2); ctx.fill();
    }

    // 主角二/三阶异变菌脉与骨甲
    if (c.stage >= 2) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 20, 126); ctx.lineTo(cx - 10, 118); ctx.lineTo(cx - 14, 138);
      ctx.moveTo(cx + 18, 124); ctx.lineTo(cx + 9, 134);
      ctx.stroke();
      // 左肩骨藓菌甲尖刺
      ctx.fillStyle = "#dfd5be";
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 2;
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.moveTo(cx - 58 + s * 14, 168);
        ctx.lineTo(cx - 66 + s * 14, 138 - s * 4);
        ctx.lineTo(cx - 46 + s * 14, 164);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 专属人物道具
    if (c.prop === "fan") {
      ctx.fillStyle = "#d9ceb6";
      ctx.beginPath();
      ctx.moveTo(cx + 22, 198);
      ctx.arc(cx + 22, 198, 42, -Math.PI * 0.72, -Math.PI * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#181a17";
      ctx.stroke();
    } else if (c.prop === "lantern") {
      ctx.fillStyle = "#68b0ff44";
      ctx.beginPath(); ctx.arc(cx + 58, 175, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#78beff"; ctx.lineWidth = 2;
      ctx.strokeRect(cx + 48, 162, 20, 26);
    } else if (c.prop === "vial") {
      ctx.fillStyle = "#63d28488";
      ctx.beginPath(); ctx.arc(cx + 42, 184, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#e6dcc5"; ctx.lineWidth = 2; ctx.stroke();
    }

    drawSporeMotes(ctx, W, H, c.accent, 18, rng);
  }

  // ==================== 5 大域霸主巨物立绘 ====================
  function drawBossPortrait(ctx, W, H, key, rng) {
    const bossMap = {
      boss_mire_hydra: "#63d284",
      boss_bone_treant: "#e8dec6",
      boss_blood_fiend: "#de5260",
      boss_volt_matriarch: "#68b0ff",
      boss_ancient_mother: "#ba85ff"
    };
    const accent = bossMap[key] || "#63d284";
    drawDarkHerbalGround(ctx, W, H, accent, rng);
    const cx = W / 2, cy = H / 2;

    if (key === "boss_mire_hydra") {
      // 腐沼毒蛟：盘绕墨蛟与背生荧光毒伞
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 26;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + 68, H - 30);
      ctx.bezierCurveTo(cx + 55, 130, cx - 72, 165, cx - 22, 82);
      ctx.stroke();
      ctx.strokeStyle = "#243b2c";
      ctx.lineWidth = 18;
      ctx.stroke();
      // 蛟头与双角
      ctx.fillStyle = "#1b2d22";
      ctx.beginPath(); ctx.ellipse(cx - 26, 84, 34, 22, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = "#7cf09c";
      ctx.beginPath(); ctx.arc(cx - 38, 80, 5, 0, Math.PI * 2); ctx.fill();
      // 背上毒伞菌簇
      drawCap(ctx, cx + 18, 128, 30, 18, "#1c3324", accent, "inverted", rng);
      drawCap(ctx, cx + 48, 166, 26, 16, "#1c3324", accent, "inverted", rng);
    } else if (key === "boss_bone_treant") {
      // 枯骨松王：白骨树妖与辐射骨刺
      ctx.fillStyle = "#2b2822";
      ctx.strokeStyle = "#080a08";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 48, H - 18);
      ctx.lineTo(cx - 34, 72);
      ctx.lineTo(cx + 34, 72);
      ctx.lineTo(cx + 48, H - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 肋骨与尖刺
      ctx.strokeStyle = "#e8dec6";
      ctx.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const y = 104 + i * 24;
        ctx.beginPath();
        ctx.moveTo(cx - 58, y - 6);
        ctx.quadraticCurveTo(cx, y + 10, cx + 58, y - 6);
        ctx.stroke();
      }
      // 骷髅树洞双瞳
      ctx.fillStyle = "#fff1c7";
      ctx.beginPath(); ctx.arc(cx - 14, 88, 6, 0, Math.PI * 2); ctx.arc(cx + 14, 88, 6, 0, Math.PI * 2); ctx.fill();
    } else if (key === "boss_blood_fiend") {
      // 血锈魔修·厉煞
      drawCharacterPortrait(ctx, W, H, "hero_stage3", rng);
      // 补画锯齿血菌巨刃
      ctx.save();
      ctx.strokeStyle = "#de5260";
      ctx.fillStyle = "#4f1720";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(42, H - 24);
      ctx.lineTo(74, 42);
      ctx.lineTo(106, 68);
      ctx.lineTo(66, H - 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (key === "boss_volt_matriarch") {
      // 雷焦母伞：浮空焦黑巨伞 + 钴蓝高压电丝
      drawCap(ctx, cx, 102, 84, 50, "#17202e", accent, "pagoda", rng);
      ctx.strokeStyle = "#76beff";
      ctx.lineWidth = 2.4;
      for (let i = -3; i <= 3; i++) {
        let px = cx + i * 20, py = 122;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let s = 0; s < 4; s++) {
          px += (rng() - 0.5) * 18;
          py += 26;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else {
      // 太古母菌尊：宏伟五病圣殿母巢冠冕
      ctx.save();
      ctx.strokeStyle = "#e5bc6399";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy - 10, 88, 0, Math.PI * 2); ctx.stroke();
      drawCap(ctx, cx, 78, 86, 44, "#271b38", "#ba85ff", "umbrella", rng);
      drawCap(ctx, cx - 44, 128, 46, 26, "#1f3024", "#63d284", "inverted", rng);
      drawCap(ctx, cx + 44, 128, 46, 26, "#3b1b22", "#de5260", "dome", rng);
      // 中心无眼古面与金色神经脉
      ctx.fillStyle = "#dfd4bc";
      ctx.beginPath(); ctx.ellipse(cx, 134, 24, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#080a08"; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = "#e5bc63"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 104); ctx.lineTo(cx, 164); ctx.stroke();
      ctx.restore();
    }

    drawSporeMotes(ctx, W, H, accent, 26, rng);
  }

  function generateDataUrl(key) {
    if (CACHE[key]) return CACHE[key];
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const rng = makeRng("gzr_v1_" + key);

    if (key.startsWith("gu_")) drawMushroomPlate(ctx, 256, 256, key, rng);
    else if (key.startsWith("pathogen_")) drawPathogenPlate(ctx, 256, 256, key, rng);
    else if (key.startsWith("boss_")) drawBossPortrait(ctx, 256, 256, key, rng);
    else drawCharacterPortrait(ctx, 256, 256, key, rng);

    const url = c.toDataURL("image/jpeg", 0.88);
    CACHE[key] = url;
    return url;
  }

  const portraitAndPlateKeys = new Set([
    "hero_stage1", "hero_stage2", "hero_stage3",
    ...Object.values(D.BOSSES).map(b => b.artKey), ...D.NPCS.map(n => n.artKey),
    ...Object.values(D.PATHOGENS).map(p => p.artKey), ...Object.values(D.MUSHROOMS).map(m => m.artKey)
  ].filter(Boolean));

  function getFallback(key) {
    return portraitAndPlateKeys.has(key) ? generateDataUrl(key) : null;
  }

  // In an offline bundle the manifest identifies every shipped painting.
  // In a source checkout the loader first tries the actual image on disk.
  function ensureAllFallbackAssets() {
    if (!window.GzrAssets) return;
    for (const k of portraitAndPlateKeys) {
      if (!window.GzrAssets[k]) {
        window.GzrAssets[k] = generateDataUrl(k);
      }
    }
  }

  window.GzrArtRenderer = { generateDataUrl, getFallback, ensureAllFallbackAssets };
  ensureAllFallbackAssets();
})();
