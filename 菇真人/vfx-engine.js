(() => {
  'use strict';

  const root = typeof window === 'object' && window ? window : globalThis;
  const sessions = new WeakMap();
  const colors = Object.freeze({
    rot: '#63d284', blood: '#de5260', bone: '#e8dec6',
    thunder: '#76beff', illusion: '#ba85ff', meta: '#e5bc63'
  });
  const TAU = Math.PI * 2;
  const W = 780, H = 340, LIMIT = 140;
  const ink = '#17151a';
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const object = v => v !== null && (typeof v === 'object' || typeof v === 'function');
  const hasPath = p => typeof p === 'string' && Object.prototype.hasOwnProperty.call(colors, p);
  const pose = () => ({ dx: 0, dy: 0, scale: 1, rot: 0, rimAlpha: 0, rimColor: colors.meta });
  const spring = () => ({ ...pose(), vx: 0, vy: 0, vs: 0, vr: 0 });

  function stateOf(session) {
    if (!object(session)) return null;
    let s = sessions.get(session);
    if (!s) {
      s = { hero: spring(), enemy: spring(), items: [], flash: 0, tint: colors.meta, stamp: null };
      sessions.set(session, s);
    }
    return s;
  }

  function cueCast(session, fx) {
    const s = stateOf(session);
    if (!s) return;
    fx = fx || {};
    const path = hasPath(fx.path) ? fx.path : 'meta';
    const color = colors[path];
    const enemy = fx.side === 'enemy';
    const source = enemy ? 'enemy' : 'hero';
    const target = enemy ? 'hero' : 'enemy';
    const dir = enemy ? -1 : 1;
    const stops = { killer: 0.085, reaction: 0.062, interrupt: 0.075 };
    const stop = Object.prototype.hasOwnProperty.call(stops, fx.kind) ? stops[fx.kind] : 0;
    const power = stop ? 1.55 : 1.15;
    if (stop) session.hitStop = clamp(Math.max(finite(session.hitStop), stop), 0.04, 0.085);
    session.shake = Math.max(finite(session.shake), stop ? 11 : 5.5);

    for (const [role, push, lift, squash, tilt] of [
      [source, 145, -36, 1.35, dir * 1.4],
      [target, 250, -96, -1.85, dir * 2.1]
    ]) {
      const a = s[role];
      a.vx = clamp(a.vx + dir * push * power, -420, 420);
      a.vy = clamp(a.vy + lift * power, -240, 240);
      a.vs = clamp(a.vs + squash * power, -3.6, 3.6);
      a.vr = clamp(a.vr + tilt * power, -4.5, 4.5);
      a.rimColor = color;
      a.rimAlpha = role === target ? 1.25 : 0.85;
    }
    s.tint = color;
    s.flash = Math.max(s.flash, stop ? 0.62 : 0.34);
    if (stop) {
      const fallback = { killer: '绝式', reaction: '应机', interrupt: '截脉' };
      s.stamp = { title: String(fx.title || fallback[fx.kind]), color, age: 0, life: 1.15 };
    }

    function emit(type, life, options = {}) {
      s.items.push({
        type, life, age: 0, path, color, source, target, dir,
        x: 0, y: 0, vx: 0, vy: 0, gravity: 0, size: 1,
        angle: rand(0, TAU), spin: 0, arcLift: 0, seed: rand(1, 100), ...options
      });
    }
    function scatter(type, count, life, make) {
      for (let i = 0; i < count; i++) emit(type, life * rand(0.84, 1.22), make(i));
    }

    // 1. 起手集气光阵（立即在施法者脚下与胸前爆发）
    emit('charge', 0.32, { size: stop ? 72 : 54 });

    // 2. 飞空弹道流（0.03~0.30s 真实跨越战场弧线轰击目标！）
    if (path !== 'thunder') {
      const projCount = stop ? 5 : 3;
      for (let i = 0; i < projCount; i++) {
        emit('missile', 0.28 + i * 0.025, {
          age: -0.028 * i,
          arcLift: (i - (projCount - 1) / 2) * 32 - 14,
          size: stop ? 13 : 9.5
        });
      }
    }

    // 3. 命中爆裂波纹 + 流派专属演出（延迟 0.14s 贴合弹道撞击瞬间！）
    const hitDelay = path === 'thunder' ? -0.02 : -0.14;
    emit('ring', 0.62, { age: hitDelay, size: stop ? 84 : 58, y: 8 });
    emit('slash', 0.44, { age: hitDelay, angle: dir * -0.58, size: stop ? 82 : 62 });
    if (stop) emit('slash', 0.48, { age: hitDelay - 0.08, angle: dir * 0.62, size: 86 });

    switch (path) {
      case 'rot':
        scatter('cloud', 11, 1.2, () => ({
          age: hitDelay - rand(0, 0.08),
          x: rand(-42, 42), y: rand(-28, 22), vx: rand(-34, 34), vy: rand(-46, -14), size: rand(18, 34)
        }));
        scatter('drip', 16, 0.78, () => ({
          age: hitDelay,
          vx: rand(-125, 125), vy: rand(-165, -35), gravity: 290, size: rand(2.4, 5.5)
        }));
        break;
      case 'blood':
        emit('slash', 0.48, { age: hitDelay - 0.05, angle: dir * 0.78, size: stop ? 78 : 58 });
        scatter('tendril', 6, 0.85, i => ({ age: hitDelay, angle: i * TAU / 6 + rand(-0.3, 0.3), size: rand(44, 72) }));
        scatter('siphon', 9, 0.84, i => ({ age: hitDelay - 0.04 * i, y: rand(-105, -35), x: rand(-40, 40), size: rand(3.2, 6.2) }));
        break;
      case 'bone':
        scatter('spike', 8, 0.78, i => ({
          age: hitDelay - Math.abs(i - 3.5) * 0.02,
          x: (i - 3.5) * 14, y: 38, size: rand(38, 78), angle: (i - 3.5) * 0.11
        }));
        scatter('shard', 14, 0.86, () => ({
          age: hitDelay,
          y: 12, vx: rand(-130, 130), vy: rand(-185, -75), gravity: 320, spin: rand(-11, 11), size: rand(5, 11)
        }));
        break;
      case 'thunder':
        emit('bolt', 0.38);
        emit('bolt', 0.34, { age: -0.06, seed: rand(10, 80) });
        for (let i = 0; i < 6; i++) emit('arc', 0.24, { age: -0.06 * i, angle: rand(0, TAU) });
        if (stop || fx.kind === 'interrupt') emit('pillar', 0.56);
        break;
      case 'illusion':
        for (let i = 0; i < 4; i++) emit('ripple', 1.05, { age: hitDelay - 0.09 * i, size: 74 - 6 * i });
        scatter('moth', 10, 1.25, () => ({
          age: hitDelay,
          x: rand(-44, 44), y: rand(-24, 18), vx: rand(-34, 34), vy: rand(-48, -18), size: rand(5.5, 10.5)
        }));
        break;
      case 'meta':
        emit('seal', 1.1, { age: hitDelay, size: 64 });
        scatter('ember', 18, 1.15, () => ({
          age: hitDelay,
          x: rand(-48, 48), y: rand(-8, 28), vx: rand(-26, 26), vy: rand(-86, -28), spin: rand(-6, 6), size: rand(2.8, 5.8)
        }));
        break;
    }
    if (s.items.length > LIMIT) s.items.splice(0, s.items.length - LIMIT);
  }

  function stepBattleVfx(session, dt) {
    const s = stateOf(session);
    dt = Math.max(0, finite(dt));
    if (!s || !dt) return;
    for (const role of ['hero', 'enemy']) {
      const a = s[role];
      const h = Math.min(dt, 8), decay = Math.exp(-8.8 * h);
      const c = Math.cos(14.5 * h), sn = Math.sin(14.5 * h);
      for (const [k, vk, rest] of [['dx', 'vx', 0], ['dy', 'vy', 0], ['scale', 'vs', 1], ['rot', 'vr', 0]]) {
        const x = a[k] - rest, v = a[vk];
        a[k] = rest + decay * (x * c + (v + 8.8 * x) * sn / 14.5);
        a[vk] = decay * (v * c - (8.8 * v + 288 * x) * sn / 14.5);
      }
      a.rimAlpha *= Math.exp(-5.5 * h);
    }
    s.flash *= Math.exp(-5.2 * dt);
    if (s.stamp && (s.stamp.age += dt) >= s.stamp.life) s.stamp = null;
    s.items = s.items.filter(e => {
      const prev = e.age;
      e.age += dt;
      if (e.age >= e.life) return false;
      const h = Math.max(0, e.age) - Math.max(0, prev);
      e.x += e.vx * h;
      e.y += e.vy * h + 0.5 * e.gravity * h * h;
      e.vy += e.gravity * h;
      e.angle += e.spin * h;
      return true;
    });
  }

  function getActorTransform(session, actorRole) {
    const a = stateOf(session)?.[actorRole === 'enemy' ? 'enemy' : 'hero'];
    if (!a) return pose();
    const { dx, dy, scale, rot, rimAlpha, rimColor } = a;
    return { dx, dy, scale, rot, rimAlpha, rimColor };
  }

  function paint(g, draw) {
    if (!g || !['save', 'restore', 'beginPath', 'moveTo', 'lineTo', 'arc', 'stroke', 'fill',
      'closePath', 'translate', 'scale', 'rotate', 'quadraticCurveTo', 'bezierCurveTo'].every(k => typeof g[k] === 'function')) return;
    g.save();
    try {
      g.lineCap = 'round';
      g.lineJoin = 'round';
      draw();
    } finally { g.restore(); }
  }
  function circle(g, x, y, r, fill = false) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    if (fill) g.fill(); else g.stroke();
  }
  function line(g, x, y, X, Y) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
  }
  function seal(g, r, a) {
    g.save();
    g.rotate(a);
    g.lineWidth = 1.4;
    circle(g, 0, 0, r);
    circle(g, 0, 0, r * 0.87);
    circle(g, 0, 0, r * 0.44);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 3; j++) {
        const y = -r * (0.54 + j * 0.1), w = r * 0.15;
        if (i & (1 << j)) line(g, -w, y, w, y);
        else { line(g, -w, y, -w * 0.24, y); line(g, w * 0.24, y, w, y); }
      }
      line(g, 0, -r * 0.12, r * 0.09, -r * 0.42);
      line(g, r * 0.05, -r * 0.29, -r * 0.08, -r * 0.38);
      g.rotate(TAU / 8);
    }
    g.restore();
  }
  function mist(g, w, h, time, ground) {
    g.fillStyle = '#1f261f';
    for (let j = 0; j < 4; j++) {
      const base = h * (ground ? 0.72 + j * 0.048 : 0.15 + j * 0.21);
      const wave = x => base + Math.sin(x / w * 6.5 + time * (0.45 + j * 0.08) + j * 2) * h * 0.028;
      g.globalAlpha = ground ? 0.22 : 0.08;
      g.beginPath();
      g.moveTo(-2, wave(0));
      for (let i = 0; i < 8; i++) {
        const x = w * i / 8;
        g.quadraticCurveTo(x + w / 16, wave(x + w / 16) - 5, x + w / 8, wave(x + w / 8));
      }
      for (let i = 8; i >= 0; i--) {
        const x = i * w / 8;
        g.lineTo(x, wave(x) + (6 + 6 * Math.sin(i * 0.74 + j) ** 2) * (ground ? 1 : 2.1));
      }
      g.closePath(); g.fill();
    }
  }

  function renderBattleBackFx(g, session, hx, hy, ex, ey, t) {
    t = finite(t);
    paint(g, () => {
      mist(g, W, H, t, true);
      const h = session?.hero || session?.player || {};
      if (h.channelingKm || session?.channelingKm || h.overdriveTurns > 0 || session?.overdriveTurns > 0) {
        g.save(); g.translate(finite(hx, 195), finite(hy, 206) + 52); g.scale(1, 0.32);
        g.globalAlpha = 0.76; g.strokeStyle = colors.meta; seal(g, 76, t * 0.65); g.restore();
      }
      const boss = session?.enemy;
      if (boss?.boss || boss?.isBoss || boss?.rank === 'boss' || session?.isBoss) {
        g.translate(finite(ex, 585), finite(ey, 206) + 50); g.scale(1, 0.3);
        g.fillStyle = '#381d2b'; g.globalAlpha = 0.52; circle(g, 0, 0, 88, true);
        g.strokeStyle = colors[boss?.path] || colors.blood;
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.55 + i / 3) % 1;
          g.globalAlpha = 0.48 * (1 - p); g.lineWidth = 2; circle(g, 0, 0, 56 + 38 * p);
        }
      }
    });
  }

  function lightning(g, ax, ay, bx, by, e, pillar) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const phase = e.seed + Math.floor(e.age * 28) * 2.3;
    const points = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const j = Math.sin(i * 17.7 + phase) * Math.sin(Math.PI * u) * Math.min(26, len * 0.19);
      points.push([ax + dx * u + nx * j, ay + dy * u + ny * j]);
    }
    function trunk() {
      g.beginPath(); g.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
      g.stroke();
    }
    g.lineWidth = pillar ? 11 : 5.2; trunk();
    g.lineWidth = 1.6;
    for (const i of [3, 6, 9, 11]) {
      const [x, y] = points[i], sign = i % 2 ? 1 : -1;
      const offset = Math.min(30, len * 0.2) * sign;
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + dx * 0.05 + nx * offset, y + dy * 0.05 + ny * offset);
      g.lineTo(x + dx * 0.14 + nx * offset * 1.4, y + dy * 0.14 + ny * offset * 1.4);
      g.stroke();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = pillar ? 3.5 : 2; trunk();
  }

  function drawEntity(g, e, actors) {
    if (e.age < 0) return;
    const p = clamp(e.age / e.life), f = 1 - p;
    const [ax, ay] = actors[e.source], [bx, by] = actors[e.target];
    g.strokeStyle = e.color; g.fillStyle = e.color;
    g.globalAlpha = Math.min(1, f * 3.2);

    if (e.type === 'charge') {
      g.save();
      g.translate(ax, ay);
      g.globalAlpha = f * 0.85;
      seal(g, e.size * (1.25 - p * 0.55), p * 3.5);
      g.globalAlpha = f * 0.42;
      circle(g, 0, 0, e.size * (0.4 + p * 0.45), true);
      g.restore();
      return;
    }

    if (e.type === 'missile') {
      const mx = (1 - p) * (1 - p) * ax + 2 * (1 - p) * p * ((ax + bx) / 2) + p * p * bx;
      const my = (1 - p) * (1 - p) * ay + 2 * (1 - p) * p * (Math.min(ay, by) + e.arcLift - 18) + p * p * by;
      const prevP = Math.max(0, p - 0.18);
      const tx = (1 - prevP) * (1 - prevP) * ax + 2 * (1 - prevP) * prevP * ((ax + bx) / 2) + prevP * prevP * bx;
      const ty = (1 - prevP) * (1 - prevP) * ay + 2 * (1 - prevP) * prevP * (Math.min(ay, by) + e.arcLift - 18) + prevP * prevP * by;
      g.save();
      g.lineWidth = e.size * 0.85; g.globalAlpha = 0.45; line(g, tx, ty, mx, my);
      g.lineWidth = e.size * 0.36; g.strokeStyle = '#fff5dc'; g.globalAlpha = 0.9; line(g, tx, ty, mx, my);
      g.translate(mx, my);
      g.fillStyle = e.color; g.globalAlpha = 0.85; circle(g, 0, 0, e.size, true);
      g.fillStyle = '#fff9eb'; g.globalAlpha = 0.95; circle(g, 0, 0, e.size * 0.46, true);
      g.restore();
      return;
    }

    if (e.type === 'bolt' || e.type === 'pillar' || e.type === 'arc') {
      const sky = e.type === 'pillar', arc = e.type === 'arc';
      lightning(g, sky ? bx - 10 : arc ? bx + 54 * Math.cos(e.angle) : ax,
        sky ? -8 : arc ? by + 40 * Math.sin(e.angle) : ay - 14, bx, by - 5, e, sky);
      return;
    }
    if (e.type === 'siphon') {
      const [x, y] = actors.enemy, [X, Y] = actors.hero;
      const cx = (x + X) / 2 + e.x, cy = Math.min(y, Y) + e.y;
      for (let i = 4; i >= 0; i--) {
        const u = Math.max(0, p - i * 0.025), v = 1 - u;
        g.globalAlpha = (1 - i / 5) * Math.min(1, f * 7);
        circle(g, v * v * x + 2 * v * u * cx + u * u * X, v * v * y + 2 * v * u * cy + u * u * Y, e.size * (1 - i * 0.16), true);
      }
      return;
    }

    g.translate(bx + e.x, by + e.y);
    switch (e.type) {
      case 'ring':
      case 'ripple': {
        const r = 10 + e.size * (1 - f * f);
        g.scale(1, e.type === 'ripple' ? 0.68 : 0.48);
        g.lineWidth = 1.2 + 3.2 * f;
        if (e.path === 'rot') g.setLineDash?.([8 * f + 2, 3 + p * 8]);
        g.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = i * TAU / 72;
          const rr = r + (e.type === 'ripple' ? 4 * Math.sin(6 * a - p * 9) : 0);
          if (i) g.lineTo(rr * Math.cos(a), rr * Math.sin(a));
          else g.moveTo(rr * Math.cos(a), rr * Math.sin(a));
        }
        g.closePath(); g.stroke(); break;
      }
      case 'cloud':
        g.globalAlpha *= 0.42 * f;
        for (let i = 0; i < 4; i++) circle(g, 7 * Math.cos(e.seed + i * 2), 5 * Math.sin(e.seed + i * 2), e.size * (0.55 + p), true);
        g.globalAlpha = 0.85 * f; circle(g, 8 * Math.sin(e.seed), -e.size * 0.55, 2.1, true); break;
      case 'drip':
        g.rotate(-Math.atan2(e.vx, e.vy)); g.scale(0.76, 1.6);
        circle(g, 0, 0, e.size, true); break;
      case 'slash': {
        const r = e.size;
        g.scale(e.dir, 1); g.rotate(e.angle + (p - 0.5) * 0.6);
        g.globalAlpha = Math.min(1, f * 2.6);
        g.beginPath(); g.moveTo(-r, r * 0.39);
        g.bezierCurveTo(-r * 0.1, -r * 0.9, r * 0.72, -r * 0.64, r, -r * 0.25);
        g.quadraticCurveTo(r * 0.14, -r * 0.56, -r, r * 0.39); g.fill();
        g.strokeStyle = '#fff5dc'; g.lineWidth = 2.2 * f;
        g.beginPath(); g.moveTo(-r * 0.82, r * 0.14);
        g.quadraticCurveTo(0, -r * 0.75, r * 0.78, -r * 0.38); g.stroke(); break;
      }
      case 'tendril': {
        g.rotate(e.angle); const l = e.size * (0.25 + 0.75 * p);
        g.lineWidth = 1.8 + 1.5 * f; g.beginPath(); g.moveTo(0, 0);
        g.bezierCurveTo(l * 0.3, -22, l * 0.65, 22, l, 6 * Math.sin(p * 7)); g.stroke(); break;
      }
      case 'spike': {
        g.rotate(e.angle); const h = e.size * Math.min(1, p * 7, f * 4.5);
        g.beginPath(); g.moveTo(-9, 0); g.lineTo(-5, -h * 0.58);
        g.lineTo(-1, -h * 0.51); g.lineTo(4, -h); g.lineTo(8, 0); g.closePath(); g.fill();
        g.strokeStyle = '#796c56'; line(g, 1, -2, 2, -h * 0.75); break;
      }
      case 'shard':
      case 'ember':
        g.rotate(e.angle); g.beginPath(); g.moveTo(0, -e.size);
        g.lineTo(e.size * 0.45, 0); g.lineTo(-1, e.size * 0.8);
        g.lineTo(-e.size * 0.4, 1); g.closePath(); g.fill(); break;
      case 'moth': {
        g.translate(6 * Math.sin(p * 8 + e.seed), 0); g.rotate(0.28 * Math.sin(e.seed + p * 5));
        const w = e.size * (0.45 + 0.55 * Math.abs(Math.cos(e.age * 14 + e.seed)));
        for (const d of [-1, 1]) {
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * w * 1.7, -e.size * 1.3, d * w, 1);
          g.quadraticCurveTo(d * w * 0.55, e.size * 0.95, 0, 1); g.fill();
        }
        g.strokeStyle = ink; line(g, 0, -2, 0, 3); break;
      }
      case 'seal':
        g.scale(1, 0.79); seal(g, e.size * (0.72 + 0.28 * Math.min(1, p * 5)), p * 2.1); break;
    }
  }

  function renderStatusLoop(g, actor, x, y, t) {
    if (!actor) return;
    if (actor.rotStacks > 0) {
      g.fillStyle = colors.rot;
      const n = Math.min(8, 2 + actor.rotStacks);
      for (let i = 0; i < n; i++) {
        const u = ((t * 0.8 + i * 0.37) % 1);
        g.globalAlpha = Math.sin(u * Math.PI) * 0.72;
        circle(g, x + Math.sin(i * 2.1 + t * 2.5) * 44, y + 36 - u * 96, 2.2 + (i % 3) * 1.1, true);
      }
    }
    if (actor.bloodPlague > 0) {
      g.fillStyle = colors.blood;
      const n = Math.min(6, 2 + actor.bloodPlague);
      for (let i = 0; i < n; i++) {
        const u = ((t * 0.95 + i * 0.41) % 1);
        g.globalAlpha = (1 - u) * 0.78;
        circle(g, x + Math.cos(i * 1.9) * 38, y - 34 + u * 84, 2 + (1 - u) * 1.8, true);
      }
    }
    if (actor.voltLag > 0) {
      g.strokeStyle = colors.thunder; g.lineWidth = 1.6;
      const tick = Math.floor(t * 14);
      for (let i = 0; i < 2; i++) {
        g.globalAlpha = 0.75;
        const a1 = ((tick + i * 3) * 2.4) % TAU;
        const p1x = x + Math.cos(a1) * 48, p1y = y + Math.sin(a1) * 44;
        const p2x = x + Math.cos(a1 + 1.1) * 42, p2y = y + Math.sin(a1 + 1.1) * 42;
        g.beginPath(); g.moveTo(p1x, p1y);
        g.lineTo((p1x + p2x) / 2 + Math.sin(tick + i) * 10, (p1y + p2y) / 2 - 8);
        g.lineTo(p2x, p2y); g.stroke();
      }
    }
    if (actor.hallucinate > 0) {
      g.strokeStyle = colors.illusion; g.lineWidth = 1.5;
      g.globalAlpha = 0.45 + 0.25 * Math.sin(t * 5);
      circle(g, x + Math.sin(t * 3.5) * 14, y - 4, 60, false);
    }
  }

  function renderBattleFrontFx(g, session, hx, hy, ex, ey, t) {
    const s = stateOf(session);
    if (!s) return;
    t = finite(t);
    const actors = { hero: [finite(hx, 195), finite(hy, 206)], enemy: [finite(ex, 585), finite(ey, 206)] };
    paint(g, () => {
      renderStatusLoop(g, session?.hero, actors.hero[0], actors.hero[1], t);
      renderStatusLoop(g, session?.enemy, actors.enemy[0], actors.enemy[1], t);
      for (const e of s.items) {
        g.save(); drawEntity(g, e, actors); g.restore();
      }
      if (s.flash > 0.005 && g.createRadialGradient && g.fillRect) {
        const v = g.createRadialGradient(0, 0, 0.32, 0, 0, 1.45);
        if (v && typeof v.addColorStop === 'function') {
          g.save(); g.translate(W / 2, H / 2); g.scale(W / 2, H / 2);
          v.addColorStop(0, s.tint + '00'); v.addColorStop(0.62, s.tint + '44'); v.addColorStop(1, s.tint);
          g.fillStyle = v; g.globalAlpha = s.flash; g.fillRect(-1, -1, 2, 2); g.restore();
        }
      }
      const b = s.stamp;
      if (b && g.fillText) {
        const p = b.age / b.life;
        g.translate(W / 2, 51 - 7 * Math.exp(-12 * p)); g.rotate(-0.045);
        const k = 1 + 0.28 * Math.exp(-12 * p); g.scale(k, k);
        g.globalAlpha = clamp((1 - p) * 5); g.fillStyle = '#21191dec';
        g.beginPath(); g.moveTo(-136, -20); g.lineTo(110, -24); g.lineTo(136, -15);
        g.lineTo(124, -9); g.lineTo(138, 12); g.lineTo(-120, 22); g.lineTo(-132, 14);
        g.lineTo(-122, 8); g.closePath(); g.fill();
        g.strokeStyle = b.color; line(g, -114, 17, 116, 12);
        g.font = 'bold 28px "STKaiti","KaiTi",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = b.color; g.fillText(b.title, 0, -1, 224);
      }
    });
  }

  function renderSpringFloats(g, session) {
    if (!Array.isArray(session?.floats)) return;
    paint(g, () => {
      if (!g.fillText) return;
      for (const f of session.floats) {
        if (!f) continue;
        const duration = Math.max(0.001, finite(f.maxLife, finite(f.duration, 1)));
        const age = Math.max(0, finite(f.age, finite(f.elapsed, duration - finite(f.life, duration))));
        const u = clamp(age / 0.24) - 1;
        const k = 1 + 0.65 * (-2.70158 * u * u * u - 1.70158 * u * u);
        g.save(); g.translate(finite(f.x), finite(f.y)); g.scale(k, k);
        g.globalAlpha = clamp((duration - age) / 0.2);
        g.font = `bold ${Math.max(1, finite(f.size, f.big ? 21 : 15))}px "KaiTi",serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = '#141714'; g.fillStyle = f.color || '#fff2d3';
        const label = String(f.text ?? f.value ?? '');
        g.strokeText?.(label, 0, 0); g.fillText(label, 0, 0); g.restore();
      }
    });
  }

  function renderWorldWaypoint(g, state, time) {
    const p = state?.player;
    if (!p || ![p.x, p.y, p.tx, p.ty].every(Number.isFinite) || Math.hypot(p.tx - p.x, p.ty - p.y) <= 16) return;
    time = finite(time);
    paint(g, () => {
      g.strokeStyle = colors.meta; g.fillStyle = colors.meta; g.globalAlpha = 0.55;
      g.setLineDash?.([4, 7]); g.lineDashOffset = -time * 18; line(g, p.x, p.y, p.tx, p.ty);
      g.setLineDash?.([]); g.globalAlpha = 0.88; g.translate(p.tx, p.ty);
      seal(g, 17 + Math.sin(time * 4) * 2, time * 0.6);
      g.rotate(-0.24); g.beginPath(); g.moveTo(0, -10); g.lineTo(3, 2);
      g.lineTo(0, 6); g.lineTo(-2, 1); g.closePath(); g.fill();
    });
  }

  function renderWorldAtmosphere(g, state, camera, time, canvas) {
    const w = finite(canvas?.width, finite(g?.canvas?.width, W));
    const h = finite(canvas?.height, finite(g?.canvas?.height, H));
    if (w <= 0 || h <= 0) return;
    time = finite(time);
    const region = state?.region || (state?.player && root.GzrSystems?.getRegionAt ? root.GzrSystems.getRegionAt(state.player.x, state.player.y) : null);
    const path = region?.path ?? state?.regionPath ?? region;
    const tint = region?.accent || region?.color || state?.regionColor || (hasPath(path) ? colors[path] : colors.rot);
    const wrap = (v, m) => ((v % m) + m) % m;
    paint(g, () => {
      g.setTransform?.(1, 0, 0, 1, 0, 0);
      mist(g, w, h, time, false);
      g.fillStyle = tint;
      for (let i = 0; i < 28; i++) {
        const seed = i * 2.399963;
        const x = wrap(w * (i * 0.618034) + time * (6 + i % 5) + 12 * Math.sin(seed + time * 0.45) - finite(camera?.x) * 0.06, w);
        const y = wrap(h * (i * 0.381966) - time * (4 + i % 4) + 8 * Math.cos(seed + time * 0.35) - finite(camera?.y) * 0.045, h);
        g.globalAlpha = 0.2 + 0.18 * (0.5 + 0.5 * Math.sin(seed + time * 1.4));
        circle(g, x, y, 1.1 + (i % 4) * 0.45, true);
      }
    });
  }

  root.GzrVfx = { cueCast, stepBattleVfx, getActorTransform, renderBattleBackFx,
    renderBattleFrontFx, renderSpringFloats, renderWorldWaypoint, renderWorldAtmosphere };
})();
