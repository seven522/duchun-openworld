(() => {
  'use strict';

  const root = typeof window === 'object' && window ? window : globalThis;
  const sessions = new WeakMap();
  const colors = Object.freeze({
    rot: '#63d284', blood: '#de5260', bone: '#e8dec6',
    thunder: '#76beff', illusion: '#ba85ff', meta: '#e5bc63'
  });
  const TAU = Math.PI * 2;
  const W = 780, H = 340, LIMIT = 90;
  const ink = '#17151a';
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const object = v => v !== null && (typeof v === 'object' || typeof v === 'function');
  const hasPath = p => typeof p === 'string' && Object.prototype.hasOwnProperty.call(colors, p);
  const pose = () => ({ dx: 0, dy: 0, scale: 1, rimAlpha: 0, rimColor: colors.meta });
  const spring = () => ({ ...pose(), vx: 0, vy: 0, vs: 0 });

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
    const stops = { killer: 0.085, reaction: 0.057, interrupt: 0.073 };
    const stop = Object.prototype.hasOwnProperty.call(stops, fx.kind) ? stops[fx.kind] : 0;
    const power = stop ? 1.45 : 1;
    if (stop) session.hitStop = clamp(Math.max(finite(session.hitStop), stop), 0.04, 0.085);
    session.shake = Math.max(finite(session.shake), stop ? 8 : 3.5);
    for (const [role, push, lift, squash] of [[source, 95, -26, 0.85], [target, 165, -77, -1.35]]) {
      const a = s[role];
      a.vx = clamp(a.vx + dir * push * power, -340, 340);
      a.vy = clamp(a.vy + lift * power, -190, 190);
      a.vs = clamp(a.vs + squash * power, -3, 3);
      a.rimColor = color;
      a.rimAlpha = role === target ? 1 : 0.65;
    }
    s.tint = color;
    s.flash = Math.max(s.flash, stop ? 0.52 : 0.23);
    if (stop) {
      const fallback = { killer: '绝式', reaction: '应机', interrupt: '截脉' };
      s.stamp = { title: String(fx.title || fallback[fx.kind]), color, age: 0, life: 1.05 };
    }

    function emit(type, life, options = {}) {
      s.items.push({
        type, life, age: 0, path, color, source, target, dir,
        x: 0, y: 0, vx: 0, vy: 0, gravity: 0, size: 1,
        angle: rand(0, TAU), spin: 0, seed: rand(1, 100), ...options
      });
    }
    function scatter(type, count, life, make) {
      for (let i = 0; i < count; i++) emit(type, life * rand(0.83, 1.17), make(i));
    }
    emit('ring', 0.52, { size: stop ? 66 : 43, y: -6 });
    switch (path) {
      case 'rot':
        scatter('cloud', 9, 1.05, () => ({
          x: rand(-26, 26), y: rand(-17, 13), vx: rand(-21, 21), vy: rand(-30, -9), size: rand(12, 26)
        }));
        scatter('drip', 12, 0.62, () => ({
          vx: rand(-83, 83), vy: rand(-115, -22), gravity: 240, size: rand(1.8, 4.5)
        }));
        break;
      case 'blood':
        for (let i = 0; i < 2; i++) emit('slash', 0.43, { age: -i * 0.075, angle: dir * (-0.65 + i * 1.3), size: 47 - 6 * i });
        scatter('tendril', 4, 0.71, i => ({ angle: i * TAU / 4 + rand(-0.4, 0.4), size: rand(34, 58) }));
        scatter('siphon', 7, 0.78, i => ({ age: -0.045 * i, y: rand(-93, -34), x: rand(-30, 30), size: rand(2.5, 5) }));
        break;
      case 'bone':
        scatter('spike', 7, 0.66, i => ({
          x: (i - 3) * 12, y: 24, size: rand(31, 70), angle: (i - 3) * 0.09, age: -Math.abs(i - 3) * 0.025
        }));
        scatter('shard', 10, 0.74, () => ({
          y: 15, vx: rand(-92, 92), vy: rand(-145, -63), gravity: 275, spin: rand(-9, 9), size: rand(4, 9)
        }));
        break;
      case 'thunder':
        emit('bolt', 0.29);
        for (let i = 0; i < 5; i++) emit('arc', 0.17, { age: -0.09 * (i + 1), angle: rand(0, TAU) });
        if (fx.kind === 'interrupt') emit('pillar', 0.44);
        break;
      case 'illusion':
        for (let i = 0; i < 3; i++) emit('ripple', 0.92, { age: -0.11 * i, size: 58 - 4 * i });
        scatter('moth', 7, 1.12, () => ({
          x: rand(-32, 32), y: rand(-15, 13), vx: rand(-24, 24), vy: rand(-39, -15), size: rand(4, 8)
        }));
        break;
      case 'meta':
        emit('seal', 0.95, { size: 46 });
        scatter('ember', 13, 1.02, () => ({
          x: rand(-33, 33), y: rand(2, 20), vx: rand(-10, 10), vy: rand(-66, -23), spin: rand(-4, 4), size: rand(2, 4)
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
      // Closed-form damped oscillator stays stable across long frames.
      const h = Math.min(dt, 8), decay = Math.exp(-10 * h);
      const c = Math.cos(16 * h), sn = Math.sin(16 * h);
      for (const [k, vk, rest] of [['dx', 'vx', 0], ['dy', 'vy', 0], ['scale', 'vs', 1]]) {
        const x = a[k] - rest, v = a[vk];
        a[k] = rest + decay * (x * c + (v + 10 * x) * sn / 16);
        a[vk] = decay * (v * c - (10 * v + 356 * x) * sn / 16);
      }
      a.rimAlpha *= Math.exp(-7 * h);
    }
    s.flash *= Math.exp(-6 * dt);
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
    const { dx, dy, scale, rimAlpha, rimColor } = a;
    return { dx, dy, scale, rimAlpha, rimColor };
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
    g.lineWidth = 1.2;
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
    g.fillStyle = '#211e28';
    for (let j = 0; j < 4; j++) {
      const base = h * (ground ? 0.72 + j * 0.046 : 0.14 + j * 0.22);
      const wave = x => base + Math.sin(x / w * 7 + time * 0.24 + j * 2) * h * 0.024;
      g.globalAlpha = ground ? 0.14 : 0.055;
      g.beginPath();
      g.moveTo(-2, wave(0));
      for (let i = 0; i < 8; i++) {
        const x = w * i / 8;
        g.quadraticCurveTo(x + w / 16, wave(x + w / 16) - 4, x + w / 8, wave(x + w / 8));
      }
      for (let i = 8; i >= 0; i--) {
        const x = i * w / 8;
        g.lineTo(x, wave(x) + (4 + 5 * Math.sin(i * 0.74 + j) ** 2) * (ground ? 1 : 2));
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
        g.save(); g.translate(finite(hx, 195), finite(hy, 211) + 26); g.scale(1, 0.34);
        g.globalAlpha = 0.66; g.strokeStyle = colors.meta; seal(g, 66, t * 0.47); g.restore();
      }
      const boss = session?.enemy;
      if (boss?.boss || boss?.isBoss || boss?.rank === 'boss' || session?.isBoss) {
        g.translate(finite(ex, 585), finite(ey, 210) + 24); g.scale(1, 0.32);
        g.fillStyle = '#381d2b'; g.globalAlpha = 0.46; circle(g, 0, 0, 75, true);
        g.strokeStyle = colors[boss?.path] || colors.blood;
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.48 + i / 3) % 1;
          g.globalAlpha = 0.4 * (1 - p); circle(g, 0, 0, 48 + 32 * p);
        }
      }
    });
  }

  function lightning(g, ax, ay, bx, by, e, pillar) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const phase = e.seed + Math.floor(e.age * 23) * 2.1;
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const j = Math.sin(i * 17.7 + phase) * Math.sin(Math.PI * u) * Math.min(18, len * 0.16);
      points.push([ax + dx * u + nx * j, ay + dy * u + ny * j]);
    }
    function trunk() {
      g.beginPath(); g.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
      g.stroke();
    }
    g.lineWidth = pillar ? 9 : 4; trunk();
    g.lineWidth = 1.2;
    for (const i of [3, 6, 9]) {
      const [x, y] = points[i], sign = i % 2 ? 1 : -1;
      const offset = Math.min(24, len * 0.17) * sign;
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + dx * 0.05 + nx * offset, y + dy * 0.05 + ny * offset);
      g.lineTo(x + dx * 0.14 + nx * offset * 1.35, y + dy * 0.14 + ny * offset * 1.35);
      g.stroke();
    }
    g.strokeStyle = '#eaf7ff'; trunk();
  }

  function drawEntity(g, e, actors) {
    if (e.age < 0) return;
    const p = clamp(e.age / e.life), f = 1 - p;
    const [ax, ay] = actors[e.source], [bx, by] = actors[e.target];
    g.strokeStyle = e.color; g.fillStyle = e.color;
    g.globalAlpha = Math.min(1, f * 3);
    if (e.type === 'bolt' || e.type === 'pillar' || e.type === 'arc') {
      const sky = e.type === 'pillar', arc = e.type === 'arc';
      lightning(g, sky ? bx - 10 : arc ? bx + 45 * Math.cos(e.angle) : ax,
        sky ? -8 : arc ? by + 33 * Math.sin(e.angle) : ay - 13, bx, by - 5, e, sky);
      return;
    }
    if (e.type === 'siphon') {
      const [x, y] = actors.enemy, [X, Y] = actors.hero;
      const cx = (x + X) / 2 + e.x, cy = Math.min(y, Y) + e.y;
      for (let i = 3; i >= 0; i--) {
        const u = Math.max(0, p - i * 0.026), v = 1 - u;
        g.globalAlpha = (1 - i / 4) * Math.min(1, f * 8);
        g.shadowColor = e.color; g.shadowBlur = i ? 0 : 10;
        circle(g, v*v*x + 2*v*u*cx + u*u*X, v*v*y + 2*v*u*cy + u*u*Y, e.size * (1 - i * 0.19), true);
      }
      return;
    }
    g.translate(bx + e.x, by + e.y);
    switch (e.type) {
      case 'ring':
      case 'ripple': {
        const r = 4 + e.size * (1 - f*f);
        g.scale(1, e.type === 'ripple' ? 0.68 : 0.55);
        g.lineWidth = 0.65 + 2 * f;
        if (e.path === 'rot') g.setLineDash?.([7 * f + 1, 2 + p * 8]);
        g.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = i * TAU / 72;
          const rr = r + (e.type === 'ripple' ? 3 * Math.sin(6*a - p*9) : 0);
          if (i) g.lineTo(rr*Math.cos(a), rr*Math.sin(a));
          else g.moveTo(rr*Math.cos(a), rr*Math.sin(a));
        }
        g.closePath(); g.stroke(); break;
      }
      case 'cloud':
        g.globalAlpha *= 0.16 * f;
        for (let i = 0; i < 4; i++) circle(g, 6*Math.cos(e.seed+i*2), 4*Math.sin(e.seed+i*2), e.size*(0.55+p), true);
        g.globalAlpha = 0.7*f; circle(g, 7*Math.sin(e.seed), -e.size*0.6, 1.4, true); break;
      case 'drip':
        g.rotate(-Math.atan2(e.vx, e.vy)); g.scale(0.72, 1.5);
        circle(g, 0, 0, e.size, true); break;
      case 'slash': {
        const r = e.size;
        g.scale(e.dir, 1); g.rotate(e.angle + (p-0.5)*0.65);
        g.beginPath(); g.moveTo(-r, r*0.39);
        g.bezierCurveTo(-r*0.1, -r*0.83, r*0.7, -r*0.62, r, -r*0.28);
        g.quadraticCurveTo(r*0.16, -r*0.59, -r, r*0.39); g.fill();
        g.lineWidth = 0.9; g.beginPath(); g.moveTo(-r*0.8, r*0.13);
        g.quadraticCurveTo(0, -r*0.73, r*0.73, -r*0.42); g.stroke(); break;
      }
      case 'tendril': {
        g.rotate(e.angle); const l = e.size*(0.25+0.75*p);
        g.lineWidth = 1.1+f; g.beginPath(); g.moveTo(0, 0);
        g.bezierCurveTo(l*0.3, -18, l*0.65, 18, l, 5*Math.sin(p*7)); g.stroke(); break;
      }
      case 'spike': {
        g.rotate(e.angle); const h = e.size * Math.min(1, p*7, f*5);
        g.beginPath(); g.moveTo(-7, 0); g.lineTo(-4, -h*0.58);
        g.lineTo(-1, -h*0.51); g.lineTo(3, -h); g.lineTo(6, 0); g.closePath(); g.fill();
        g.strokeStyle = '#796c56'; line(g, 1, -2, 2, -h*0.75); break;
      }
      case 'shard':
      case 'ember':
        g.rotate(e.angle); g.beginPath(); g.moveTo(0, -e.size);
        g.lineTo(e.size*0.45, 0); g.lineTo(-1, e.size*0.8);
        g.lineTo(-e.size*0.4, 1); g.closePath(); g.fill(); break;
      case 'moth': {
        g.translate(5*Math.sin(p*8+e.seed), 0); g.rotate(0.25*Math.sin(e.seed+p*5));
        const w = e.size*(0.45+0.55*Math.abs(Math.cos(e.age*13+e.seed)));
        for (const d of [-1, 1]) {
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d*w*1.7, -e.size*1.3, d*w, 1);
          g.quadraticCurveTo(d*w*0.55, e.size*0.95, 0, 1); g.fill();
        }
        g.strokeStyle = ink; line(g, 0, -2, 0, 3); break;
      }
      case 'seal':
        g.scale(1, 0.79); seal(g, e.size*(0.72+0.28*Math.min(1,p*5)), p*1.7); break;
    }
  }

  function renderBattleFrontFx(g, session, hx, hy, ex, ey, t) {
    const s = stateOf(session);
    if (!s) return;
    const actors = { hero: [finite(hx, 195), finite(hy, 211)], enemy: [finite(ex, 585), finite(ey, 210)] };
    paint(g, () => {
      for (const e of s.items) {
        g.save(); drawEntity(g, e, actors); g.restore();
      }
      if (s.flash > 0.005 && g.createRadialGradient && g.fillRect) {
        const v = g.createRadialGradient(0, 0, 0.32, 0, 0, 1.45);
        if (v && typeof v.addColorStop === 'function') {
          g.save(); g.translate(W/2, H/2); g.scale(W/2, H/2);
          v.addColorStop(0, s.tint+'00'); v.addColorStop(0.66, s.tint+'35'); v.addColorStop(1, s.tint);
          g.fillStyle = v; g.globalAlpha = s.flash; g.fillRect(-1, -1, 2, 2); g.restore();
        }
      }
      const b = s.stamp;
      if (b && g.fillText) {
        const p = b.age / b.life;
        g.translate(W/2, 51 - 7*Math.exp(-12*p)); g.rotate(-0.045);
        const k = 1+0.22*Math.exp(-12*p); g.scale(k,k);
        g.globalAlpha = clamp((1-p)*5); g.fillStyle = '#21191dec';
        g.beginPath(); g.moveTo(-132,-18); g.lineTo(107,-22); g.lineTo(132,-15);
        g.lineTo(121,-9); g.lineTo(134,11); g.lineTo(-117,20); g.lineTo(-129,14);
        g.lineTo(-119,8); g.closePath(); g.fill();
        g.strokeStyle = b.color; line(g,-111,16,113,11);
        g.font = 'bold 26px "STKaiti","KaiTi",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = b.color; g.fillText(b.title,0,-1,218);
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
        const age = Math.max(0, finite(f.age, finite(f.elapsed, duration-finite(f.life,duration))));
        const u = clamp(age/0.24)-1;
        const k = 1 + 0.55*(-2.70158*u*u*u-1.70158*u*u);
        g.save(); g.translate(finite(f.x),finite(f.y)); g.scale(k,k);
        g.globalAlpha = clamp((duration-age)/0.2);
        g.font = `bold ${Math.max(1,finite(f.size, f.big ? 18 : 14))}px "KaiTi",serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 3.5; g.strokeStyle = '#18151b'; g.fillStyle = f.color || '#fff2d3';
        const label = String(f.text ?? f.value ?? '');
        g.strokeText?.(label,0,0); g.fillText(label,0,0); g.restore();
      }
    });
  }

  function renderWorldWaypoint(g, state, time) {
    const p = state?.player;
    if (!p || ![p.x,p.y,p.tx,p.ty].every(Number.isFinite) || Math.hypot(p.tx-p.x,p.ty-p.y) <= 16) return;
    time = finite(time);
    paint(g, () => {
      g.strokeStyle = colors.meta; g.fillStyle = colors.meta; g.globalAlpha = 0.4;
      g.setLineDash?.([3,7]); g.lineDashOffset = -time*10; line(g,p.x,p.y,p.tx,p.ty);
      g.setLineDash?.([]); g.globalAlpha = 0.8; g.translate(p.tx,p.ty);
      seal(g,15+Math.sin(time*3),time*0.35);
      g.rotate(-0.24); g.beginPath(); g.moveTo(0,-10); g.lineTo(3,2);
      g.lineTo(0,6); g.lineTo(-2,1); g.closePath(); g.fill();
    });
  }

  function renderWorldAtmosphere(g, state, camera, time, canvas) {
    const w = finite(canvas?.width,finite(g?.canvas?.width,W));
    const h = finite(canvas?.height,finite(g?.canvas?.height,H));
    if (w <= 0 || h <= 0) return;
    time = finite(time);
    const region = state?.region || (state?.player && root.GzrSystems?.getRegionAt ? root.GzrSystems.getRegionAt(state.player.x, state.player.y) : null);
    const path = region?.path ?? state?.regionPath ?? region;
    const tint = region?.accent || region?.color || state?.regionColor || (hasPath(path) ? colors[path] : colors.rot);
    const wrap = (v,m) => ((v%m)+m)%m;
    paint(g, () => {
      g.setTransform?.(1,0,0,1,0,0);
      mist(g,w,h,time,false);
      g.fillStyle = tint;
      for (let i=0;i<20;i++) {
        const seed = i*2.399963;
        const x = wrap(w*(i*0.618034)+time*(2+i%4)+8*Math.sin(seed+time*0.31)-finite(camera?.x)*0.045,w);
        const y = wrap(h*(i*0.381966)-time*(2+i%3)+5*Math.cos(seed+time*0.24)-finite(camera?.y)*0.035,h);
        g.globalAlpha = 0.14+0.13*(0.5+0.5*Math.sin(seed+time));
        circle(g,x,y,0.8+(i%4)*0.35,true);
      }
    });
  }

  root.GzrVfx = { cueCast, stepBattleVfx, getActorTransform, renderBattleBackFx,
    renderBattleFrontFx, renderSpringFloats, renderWorldWaypoint, renderWorldAtmosphere };
})();
