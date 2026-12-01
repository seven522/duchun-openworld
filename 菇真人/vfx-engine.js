(() => {
  'use strict';

  const root = typeof window === 'object' && window ? window : globalThis;
  const sessions = new WeakMap();
  const colors = Object.freeze({
    rot: '#63d284', blood: '#de5260', bone: '#e8dec6',
    thunder: '#76beff', illusion: '#ba85ff', meta: '#e5bc63'
  });
  const TAU = Math.PI * 2;
  const W = 780, H = 340;
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const object = v => v !== null && (typeof v === 'object' || typeof v === 'function');
  const hasPath = p => typeof p === 'string' && Object.prototype.hasOwnProperty.call(colors, p);
  const pose = () => ({ dx: 0, dy: 0, scale: 1, rot: 0, castFrame: 0, recoiling: false, rimAlpha: 0, rimColor: colors.meta, animName: null, animTime: 0, animWeight: 0 });
  const impactTimes = { rot: 0.36, blood: 0.31, bone: 0.35, thunder: 0.30, illusion: 0.38, meta: 0.34 };
  const accented = kind => kind === 'killer' || kind === 'reaction' || kind === 'interrupt';
  const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };

  function stateOf(session) {
    if (!object(session)) return null;
    let s = sessions.get(session);
    if (!s) {
      s = { casts: [], serial: 0 };
      sessions.set(session, s);
    }
    return s;
  }

  function cueCast(session, fx = {}) {
    const s = stateOf(session);
    if (!s || !fx || fx.kind === 'banner') return;
    const kind = fx.kind || 'slash';
    const path = hasPath(fx.path) ? fx.path : 'meta';
    const source = fx.side === 'enemy' ? 'enemy' : 'hero';
    const target = kind === 'wave' || kind === 'backlash' ? source : source === 'hero' ? 'enemy' : 'hero';

    // The rules report a special move and its base damage as separate cues.
    // Pair just those two cues; two actual casts still get distinct clocks.
    const companion = s.casts.findLast(c => c.elapsed === 0 && c.path === path &&
      c.source === source && !c.paired &&
      ((kind === 'slash' && accented(c.kind)) || (c.kind === 'slash' && accented(kind))));
    if (companion) {
      companion.kind = kind === 'slash' ? companion.kind : kind;
      companion.life = 1.12;
      companion.paired = true;
      return;
    }
    const puppet = root.ShadowPlay?.uses(session);
    const impact = impactTimes[path] + (puppet ? .12 : 0);
    const cast = {
      kind, path, source, target, age: 0, elapsed: 0, paired: false,
      impact, release: impact * (puppet ? .45 : .28), life: accented(kind) ? 1.12 : kind === 'wave' ? 1.05 : 0.94,
      seed: (++s.serial * 0.61803398875) % 1
    };
    if (s.casts.length === 24) s.casts.shift();
    s.casts.push(cast);
  }

  function stepBattleVfx(session, dt) {
    const s = stateOf(session);
    if (!s || !Number.isFinite(dt) || dt <= 0) return;
    for (const cast of s.casts) {
      const previous = cast.age;
      cast.elapsed += dt;
      // Hold the drawing briefly on a strong contact. AP, AI and turn timers
      // continue at the battle clock's speed.
      const hold = accented(cast.kind) ? 0.042 : 0;
      const afterContact = Math.max(0, cast.elapsed - cast.impact);
      cast.age = cast.elapsed - Math.min(hold, afterContact) * 0.84;
      if (cast.kind !== 'wave' && cast.kind !== 'backlash' && cast.age < cast.life) {
        const release = cast.release;
        if (previous < release && cast.age >= release && cast.age < cast.impact) {
          root.GzrAudio?.spellPhase?.(cast.path, 'launch', accented(cast.kind), root.ShadowPlay?.uses(session));
        }
        if (previous < cast.impact && cast.age >= cast.impact) {
          root.GzrAudio?.spellPhase?.(cast.path, 'impact', accented(cast.kind), root.ShadowPlay?.uses(session));
        }
      }
      if (previous < cast.impact && cast.age >= cast.impact && cast.kind !== 'wave' && cast.age < cast.life) {
        session.shake = Math.max(finite(session.shake), accented(cast.kind) ? 8 : 3.8);
      }
    }
    s.casts = s.casts.filter(c => c.age < c.life);
  }

  function getPendingImpactDelay(session, role) {
    const casts = stateOf(session)?.casts || [];
    for (let i = casts.length - 1; i >= 0; i--) {
      const c = casts[i];
      if (c.target === role && c.age < c.impact) return c.impact - c.age;
    }
    return 0;
  }

  function getActorTransform(session, actorRole) {
    const result = pose();
    const role = actorRole === 'enemy' ? 'enemy' : 'hero';
    for (const cast of stateOf(session)?.casts || []) {
      const { age, impact, source, target, path, kind } = cast;
      const forward = source === 'enemy' ? -1 : 1;
      const direction = kind === 'backlash' ? -forward : forward;
      const power = accented(kind) ? 1.28 : 1;
      let glow = 0;
      if (role === source && kind !== 'backlash') {
        if (kind === 'wave') {
          const breath = Math.sin(Math.PI * clamp(age / cast.life)) ** 2;
          result.dy -= 4 * breath;
          result.scale += 0.025 * breath;
          glow = breath * 0.7;
        } else {
          const launch = impact * 0.28;
          if (age < 0.001) result.castFrame = 0;
          else if (age < launch * 0.52) result.castFrame = 1;
          else if (age < launch) result.castFrame = 2;
          else if (age < impact * 0.72) result.castFrame = 3;
          else if (age < impact + 0.06) result.castFrame = 4;
          else if (age < impact + 0.28) result.castFrame = 5;
          const gather = smooth(age / launch);
          const thrust = smooth((age - launch) / (impact * 0.37));
          const settle = smooth((age - impact * 0.82) / 0.25);
          const weight = (-7 * gather + 25 * thrust) * (1 - settle) * power;
          result.dx += direction * weight;
          result.dy += (2 * gather - 5 * thrust) * (1 - settle);
          result.rot += direction * weight * 0.0017;
          result.scale += 0.025 * thrust * (1 - settle);
          glow = 0.48 * gather * (1 - settle);
          result.animName = 'cast'; result.animTime = age; result.animWeight = clamp(Math.min(age * 14, (cast.life - age) * 7));
        }
        if (kind === 'wave') {
          result.animName = 'wave'; result.animTime = age; result.animWeight = Math.sin(Math.PI * clamp(age / cast.life));
        }
      } else if (role === target && age >= impact) {
        const lag = age - impact;
        if (lag < 0.19) result.recoiling = true;
        result.animName = 'hit'; result.animTime = lag; result.animWeight = clamp((cast.life - age) * 6);
        const decay = Math.exp(-lag * 9);
        const kick = (0.54 * Math.cos(24 * lag) + Math.sin(24 * lag)) * decay * power;
        result.dx += direction * 17 * kick;
        result.dy -= 5 * kick;
        result.scale -= 0.045 * kick;
        result.rot += direction * 0.09 * kick;
        glow = decay * power;
      }
      if (glow > result.rimAlpha) {
        result.rimColor = colors[path];
        result.rimAlpha = Math.min(1, glow);
      }
    }
    result.dx = clamp(result.dx, -37, 37);
    result.dy = clamp(result.dy, -12, 10);
    result.scale = clamp(result.scale, 0.9, 1.09);
    result.rot = clamp(result.rot, -0.16, 0.16);
    return result;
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

  function renderBattleBackFx(g, session, hx, hy, ex, ey, t, clearGround = false) {
    t = finite(t);
    paint(g, () => {
      if (!clearGround) mist(g, W, H, t, true);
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

  function drawBreath(g, cast, center) {
    const progress = clamp(cast.age / cast.life);
    const breath = Math.sin(Math.PI * progress);
    const tint = colors[cast.path];
    g.translate(center.x, center.y + 22);
    g.strokeStyle = tint;
    g.fillStyle = tint;
    // Fine paired filaments draw inwards from the edges of the portrait.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const head = clamp(progress * 1.34 - i * 0.075);
        const fade = Math.sin(head * Math.PI);
        if (fade <= 0.001) continue;
        const point = u => [
          sign * (12 + (1 - u) * (58 + i * 4)),
          20 - 47 * u + 9 * Math.sin(TAU * u + i * 0.65)
        ];
        g.globalAlpha = fade * 0.76;
        g.lineWidth = i === 0 ? 1.7 : 1;
        g.beginPath();
        for (let j = 0; j <= 9; j++) {
          const pos = point(Math.max(0, head - (9 - j) * 0.019));
          if (j === 0) g.moveTo(...pos);
          else g.lineTo(...pos);
        }
        g.stroke();
        const [x, y] = point(head);
        circle(g, x, y, 1.2 + fade, true);
      }
    }
    g.scale(1, 0.34);
    g.globalAlpha = breath * 0.6;
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + progress * 0.7;
      g.beginPath();
      g.arc(0, 59, 60 - 20 * progress, a, a + 0.95);
      g.stroke();
    }
  }

  function drawBacklash(g, cast, center) {
    const before = cast.age < cast.impact;
    const u = before ? smooth(cast.age / cast.impact) : clamp((cast.age - cast.impact) / (cast.life - cast.impact));
    const length = before ? 27 * u : 30 + 26 * (1 - (1 - u) ** 3);
    g.translate(center.x, center.y + 3);
    g.globalAlpha = before ? u * 0.78 : 1 - smooth(u);
    for (let i = 0; i < 7; i++) {
      g.save();
      g.rotate(i * TAU / 7 + cast.seed + Math.sin(i) * 0.19);
      const r = length * (0.78 + 0.18 * Math.sin(i));
      const base = before ? (1 - u) * 34 : 8 + u * 16;
      g.strokeStyle = '#592b35';
      g.lineWidth = before ? 3 : 4.5 * (1 - u) + 0.9;
      g.beginPath(); g.moveTo(base, 0);
      g.lineTo(base + r * 0.35, -4); g.lineTo(base + r * 0.47, 2);
      g.lineTo(base + r, -3); g.stroke();
      g.strokeStyle = '#da7865'; g.lineWidth = 1.1; g.stroke();
      if (!before) {
        g.fillStyle = '#d55e58';
        circle(g, base + r + 6 * u, -3 + (i % 2 ? 4 : -4) * u, 0.8 + (1 - u) * 2.2, true);
      }
      g.restore();
    }
  }

  function renderBattleFrontFx(g, session, hx, hy, ex, ey, t, hands = {}) {
    const s = stateOf(session);
    if (!s) return;
    t = finite(t);
    const actors = {
      hero: { x: finite(hx, 195), y: finite(hy, 206) },
      enemy: { x: finite(ex, 585), y: finite(ey, 206) }
    };
    paint(g, () => {
      renderStatusLoop(g, session.hero, actors.hero.x, actors.hero.y, t);
      renderStatusLoop(g, session.enemy, actors.enemy.x, actors.enemy.y, t);
      for (const cast of s.casts) {
        g.save();
        try {
          g.globalAlpha = 1;
          const source = actors[cast.source];
          if (cast.kind === 'wave') drawBreath(g, cast, source);
          else if (cast.kind === 'backlash') drawBacklash(g, cast, source);
          else {
            const hand = hands?.[cast.source] || {
              x: source.x + (cast.source === 'enemy' ? -36 : 36), y: source.y - 15
            };
            root.GzrSpells?.draw?.(g, cast, hand, actors[cast.target]);
          }
        } finally { g.restore(); }
      }
    });
  }

  function renderDuelFloats(g, floats) {
    const rows = [0, 0];
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      if (f.delay > 0 || f.life <= 0) continue;
      const side = f.x < W / 2 ? 0 : 1;
      if (rows[side] >= 3) continue;
      const text = String(f.text || '');
      const change = text.match(/[+-]\d+/);
      const label = change ? change[0] + (text.includes('盾') || text.includes('骨甲') ? ' 护甲' : text.includes('真元') ? ' 元' : '')
        : /闪避|挡杀|护壳崩碎/.exec(text)?.[0];
      if (!label) continue;
      const age = Math.max(0, f.maxLife - f.life);
      const x = side ? 595 : 199;
      const y = (side ? 107 : 119) - 12 * Math.min(1, age * 3) - rows[side]++ * 17;
      g.globalAlpha = Math.min(1, f.life * 4);
      g.font = 'bold 16px "Microsoft YaHei", sans-serif'; g.textAlign = 'center';
      g.fillStyle = f.color || '#fff6da'; g.strokeStyle = '#20382e'; g.lineWidth = 2.5;
      g.strokeText(label, x, y); g.fillText(label, x, y);
    }
  }

  function renderSpringFloats(g, session) {
    if (!Array.isArray(session?.floats)) return;
    paint(g, () => {
      if (!g.fillText) return;
      if (session.opts?.minimalHud) return renderDuelFloats(g, session.floats);
      for (const f of session.floats) {
        if (!f || f.delay > 0) continue;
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

  root.GzrVfx = { cueCast, stepBattleVfx, getPendingImpactDelay, getActorTransform, getCasts: session => stateOf(session).casts, renderBattleBackFx,
    renderBattleFrontFx, renderSpringFloats, renderWorldWaypoint, renderWorldAtmosphere };
})();
