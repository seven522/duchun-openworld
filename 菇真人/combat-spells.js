(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const DARK = '#25291f';
  const palettes = {
    rot: ['#b2ce75', '#607c43', '#e6e8af'],
    thunder: ['#73c6df', '#406c83', '#ecfcf5'],
    bone: ['#d5c3a0', '#97856c', '#fff0cb'],
    blood: ['#d8675c', '#843c37', '#ffd0a4'],
    illusion: ['#be9bdb', '#72598d', '#f2d3e9'],
    meta: ['#dcb76e', '#86603b', '#fff1b3']
  };
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const out = n => 1 - (1 - clamp(n)) ** 3;
  const rand = (seed, n) => { const s = Math.sin(seed * 0.17 + 17.31 * n) * 19341.734; return s - Math.floor(s); };

  const atlasCells = {
    rot: { sheet: 1, column: 0, projectile: 102, burst: 142 },
    bone: { sheet: 1, column: 1, projectile: 108, burst: 152 },
    thunder: { sheet: 1, column: 2, projectile: 118, burst: 178 },
    blood: { sheet: 2, column: 0, projectile: 108, burst: 148 },
    illusion: { sheet: 2, column: 1, projectile: 106, burst: 148 },
    meta: { sheet: 2, column: 2, projectile: 112, burst: 162 }
  };
  let atlas = null;
  let atlasBlend = 'source-over';
  let atlas2 = null;
  let atlas2Blend = 'source-over';

  function setAtlas(image, blend = 'source-over') {
    atlas = image || null;
    atlasBlend = blend;
  }

  function setAtlas2(image, blend = 'source-over') {
    atlas2 = image || null;
    atlas2Blend = blend;
  }

  function drawAtlasCell(g, path, row, size) {
    const cell = atlasCells[path];
    const sheetImg = cell?.sheet === 2 ? atlas2 : atlas;
    if (!cell || !sheetImg || sheetImg.complete === false) return false;
    const tileWidth = (sheetImg.naturalWidth ?? sheetImg.width) / 3;
    const tileHeight = (sheetImg.naturalHeight ?? sheetImg.height) / 2;
    if (!(tileWidth > 2 && tileHeight > 2)) return false;
    const scale = size / Math.max(tileWidth, tileHeight);
    const w = tileWidth * scale, h = tileHeight * scale;
    g.save();
    g.globalCompositeOperation = cell.sheet === 1 ? atlasBlend : atlas2Blend;
    g.drawImage(sheetImg, cell.column * tileWidth + 4, row * tileHeight + 4,
      tileWidth - 8, tileHeight - 8, -w / 2, -h / 2, w, h);
    g.restore();
    return true;
  }

  function ellipse(g, x, y, rx, ry, color, fill = true, tilt = 0) {
    g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), tilt, 0, TAU);
    if (fill) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.stroke(); }
  }

  function shape(g, fill, border = DARK, width = 1) {
    g.fillStyle = fill; g.fill();
    g.strokeStyle = border; g.lineWidth = width; g.stroke();
  }

  function stroke(g, points, width, color) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.lineWidth = width; g.strokeStyle = color; g.stroke();
  }

  function glow(g, x, y, radius, color) {
    const gradient = g.createRadialGradient?.(x, y, 0, x, y, radius);
    if (!gradient || typeof gradient.addColorStop !== 'function') return;
    gradient.addColorStop(0, color + '3d'); gradient.addColorStop(0.42, color + '1c');
    gradient.addColorStop(1, color + '00');
    g.fillStyle = gradient; g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function cap(g, p) {
    g.beginPath(); g.moveTo(-3, -2); g.quadraticCurveTo(-2, 11, -9, 17);
    g.quadraticCurveTo(0, 18, 5, 5); g.lineTo(4, -3); g.closePath(); shape(g, p[2]);
    g.beginPath(); g.moveTo(-23, 2); g.quadraticCurveTo(-13, -12, 1, -18);
    g.quadraticCurveTo(13, -15, 23, -2); g.quadraticCurveTo(15, 9, -6, 7);
    g.quadraticCurveTo(-20, 7, -23, 2); shape(g, p[0], DARK, 1.7);
    g.beginPath(); g.moveTo(-22, 2); g.quadraticCurveTo(-2, 1, 22, -2);
    g.quadraticCurveTo(9, 10, -13, 6); g.closePath(); shape(g, p[1], DARK, 0.9);
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.moveTo(i * 2, 1); g.quadraticCurveTo(i * 4, 4, i * 6, 4 - Math.abs(i) * 0.8);
      g.strokeStyle = p[2]; g.lineWidth = 0.7; g.stroke();
    }
    ellipse(g, -7, -7, 3.3, 1.15, p[2], true, -0.5);
    ellipse(g, 5, -11, 1.7, 1, p[2]);
    ellipse(g, 11, -7, 2.2, 0.85, p[1], true, 0.45);
  }

  function sword(g, p) {
    g.beginPath(); g.moveTo(-15, -3.5); g.lineTo(12, -5.5); g.lineTo(39, 0);
    g.lineTo(12, 4.5); g.lineTo(-15, 3.5); g.closePath(); shape(g, p[2], p[1], 1.4);
    g.beginPath(); g.moveTo(-15, 0); g.lineTo(39, 0); g.lineTo(12, 4.5); g.lineTo(-15, 3.5);
    g.closePath(); g.fillStyle = p[0]; g.fill();
    stroke(g, [[-26, 0], [-13, 0]], 4, '#6c5435');
    stroke(g, [[-18, -8], [-13, -4], [-13, 4], [-18, 8]], 2.7, '#dac28b');
    stroke(g, [[-26, 0], [-31, 3], [-39, 2]], 1.3, p[2]);
  }

  function fang(g, p) {
    g.beginPath(); g.moveTo(-16, -5); g.quadraticCurveTo(7, -10, 29, -5);
    g.quadraticCurveTo(12, 6, -7, 7); g.lineTo(-12, 4); g.lineTo(-19, 7);
    g.lineTo(-15, 0); g.closePath(); shape(g, p[2], '#4c493c', 1.4);
    g.beginPath(); g.moveTo(-12, 3); g.quadraticCurveTo(12, 1, 27, -5);
    g.quadraticCurveTo(12, 7, -7, 7); g.closePath(); g.fillStyle = p[1]; g.fill();
    stroke(g, [[-6, -2], [1, 0], [8, -2]], 0.9, p[1]);
  }

  function sickle(g, p) {
    g.beginPath(); g.moveTo(-19, -12); g.quadraticCurveTo(9, 0, 25, -13);
    g.bezierCurveTo(14, 9, -2, 14, -18, 9); g.quadraticCurveTo(-9, 2, -19, -12);
    g.closePath(); shape(g, p[0], '#612d2b', 1.3);
    g.beginPath(); g.moveTo(-15, 8); g.quadraticCurveTo(8, 10, 23, -10);
    g.strokeStyle = p[2]; g.lineWidth = 1.5; g.stroke();
  }

  function moth(g, p, wing) {
    for (const side of [-1, 1]) {
      g.save(); g.scale(1, side * wing);
      g.beginPath(); g.moveTo(6, -1); g.bezierCurveTo(12, -9, 7, -19, 1, -24);
      g.quadraticCurveTo(-3, -21, -8, -14); g.quadraticCurveTo(-20, -15, -24, -7);
      g.quadraticCurveTo(-12, -8, -5, -1); g.closePath(); shape(g, p[0], '#48334e', 1.3);
      stroke(g, [[2, -2], [0, -12], [1, -20]], 0.8, p[2]);
      ellipse(g, -4, -11, 3.8, 2, p[1], true, -0.65);
      ellipse(g, -4, -11, 1.5, 0.8, p[2], true, -0.65);
      g.restore();
    }
    ellipse(g, 0, 0, 9, 2.1, p[2]);
  }

  function charm(g, p) {
    g.beginPath(); g.moveTo(-20, -7); g.lineTo(18, -8); g.lineTo(22, 5);
    g.lineTo(-17, 9); g.lineTo(-15, 5); g.lineTo(-20, 6); g.closePath(); shape(g, p[0], '#785e39', 1.3);
    stroke(g, [[-14, -4], [14, -5], [17, 3], [-13, 6]], 0.9, p[2]);
    stroke(g, [[-12, 1], [-5, 1], [-4, -3], [0, 4], [3, -3], [5, 1], [12, 0]], 1.6, '#994c3e');
  }

  const silhouettes = { rot: cap, thunder: sword, bone: fang, blood: sickle, illusion: moth, meta: charm };
  const arcs = { rot: 29, thunder: 3, bone: 17, blood: 24, illusion: 31, meta: 21 };

  function drawCharge(g, t, path, p) {
    if (t >= 0.77) return;
    const rise = out(t / 0.3);
    const fade = 1 - ease((t - 0.37) / 0.4);
    g.save(); g.globalAlpha *= rise * fade;
    const size = 14 + rise * 9;
    glow(g, 0, 1, size * 1.65, p[0]);
    g.lineWidth = 1; ellipse(g, 0, 0, size * 0.38, size, p[0], false, -0.24);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + t * 3;
      stroke(g, [[size * 0.52 * Math.cos(a), size * 1.14 * Math.sin(a)],
                 [size * 0.64 * Math.cos(a), size * 1.34 * Math.sin(a)]], 1.3, p[2]);
    }
    g.scale(rise * 0.64 + 0.04, rise * 0.64 + 0.04);
    if (!drawAtlasCell(g, path, 0, (atlasCells[path]?.projectile || 0) * 0.78)) silhouettes[path](g, p, 0.8);
    g.restore();
  }

  function trajectory(path, xEnd, yEnd, u, lane) {
    const wave = Math.sin(u * Math.PI);
    const off = path === 'illusion' ? 8 * Math.sin(u * TAU * 1.25) * wave : 0;
    return [xEnd * u, yEnd * u - wave * (arcs[path] + lane * 23) + off + lane * 5 * u];
  }

  function flight(g, path, p, xEnd, yEnd, phase, lane, strength) {
    const u = clamp((phase - 0.28) / 0.72) ** 1.18;
    if (phase <= 0.28 || phase > 1) return;
    const at = t => trajectory(path, xEnd, yEnd, t, lane);
    const [x, y] = at(u), [aheadX, aheadY] = at(u + 0.001);
    const angle = Math.atan2(aheadY - y, aheadX - x);
    g.save();
    g.globalAlpha *= clamp((phase - 0.28) * 17);
    for (let strand = 0; strand < 3; strand++) {
      const points = [];
      for (let i = 0; i <= 14; i++) {
        const fraction = i / 14;
        const v = Math.max(0, u - fraction * (0.25 + strand * 0.055));
        const [px, py] = at(v);
        points.push([px, py + fraction * Math.sin(v * 17 + strand * 2.5) * (path === 'rot' ? 12 : 6)]);
      }
      g.save(); g.globalAlpha *= 0.58 - strand * 0.13;
      // Narrow the tail away from its moving source.
      for (let i = 1; i < points.length; i++)
        stroke(g, [points[i - 1], points[i]], (1 - i / 16) * (strand ? 2.5 : 9), strand ? p[2] : p[0]);
      g.restore();
    }
    g.translate(x, y); g.rotate(angle);
    glow(g, 0, 0, (lane ? 22 : 35) * strength, p[0]);
    const scale = strength * (lane ? 0.72 : 1);
    g.scale(scale, scale);
    if (path === 'rot') { g.rotate(-0.18 + 0.25 * Math.sin(u * 13)); g.scale(1, 0.82 + 0.18 * Math.cos(u * 23)); }
    if (path === 'blood') g.rotate(u * 4);
    if (path === 'meta') g.rotate(Math.sin(u * 13) * 0.38);
    if (lane || !drawAtlasCell(g, path, 0, atlasCells[path]?.projectile))
      silhouettes[path](g, p, 0.68 + 0.32 * Math.cos(u * 20));
    g.restore();
  }

  function debris(g, p, n, seed, count, spread, buoyant) {
    for (let i = 0; i < count; i++) {
      const angle = TAU * rand(seed, i + 8);
      const force = (0.25 + 0.78 * rand(seed, i + 33)) * spread;
      const x = Math.cos(angle) * force * out(n);
      const y = Math.sin(angle) * force * 0.7 * out(n) + (buoyant ? -16 : 32) * n * n;
      const size = (1 + 2.6 * rand(seed, i + 59)) * (1 - 0.65 * n);
      ellipse(g, x, y, size * (buoyant ? 1 : 1.8), size * 0.75, p[i % 3], true, angle + n);
      if (buoyant && i % 4 === 0) ellipse(g, x - size * 0.25, y - size * 0.3, size * 0.38, size * 0.26, p[2]);
    }
  }

  function lightning(g, x1, y1, x2, y2, p, seed, width) {
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const points = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      const zig = (rand(seed, 80 + i) - 0.5) * Math.sin(Math.PI * t) * Math.min(60, length * 0.4);
      points.push([x1 + (x2 - x1) * t - (y2 - y1) * zig / length,
                   y1 + (y2 - y1) * t + (x2 - x1) * zig / length]);
    }
    stroke(g, points, width * 3.6, p[0] + '45');
    stroke(g, points, width * 1.8, p[0]); stroke(g, points, width * 0.65, p[2]);
  }

  const impacts = {
    rot(g, p, n, seed) {
      // The top tears into strips along its gills at the point of contact.
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9 + 0.26 * rand(seed, i);
        g.save(); g.rotate(a);
        const r = 14 + 27 * out(n);
        g.translate(r, 0); g.rotate(0.45 + n * 1.4);
        g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-3, -8, 8, -7);
        g.quadraticCurveTo(6, 2, -8, 0); g.closePath(); shape(g, p[i % 2], DARK, 0.8);
        stroke(g, [[-4, -1], [5, -5]], 0.8, p[2]); g.restore();
      }
      for (let i = 0; i < 7; i++) {
        const a = TAU * i / 7 + rand(seed, i) * 0.45;
        glow(g, Math.cos(a) * out(n) * 40, Math.sin(a) * out(n) * 22 - 12 * n, 18 + 8 * n, p[1]);
      }
      debris(g, p, n, seed, 34, 82, true);
    },
    thunder(g, p, n, seed, dx, dy) {
      if (n < 0.23) {
        g.save(); g.globalAlpha *= 1 - ease(n / 0.23);
        lightning(g, -dx * 0.76, -dy * 0.76 - 3, 28, -4, p, seed + 24, 2.1); g.restore();
      }
      if (n < 0.58) {
        g.save(); g.globalAlpha *= (1 - ease((n - 0.22) / 0.36)) * (0.8 + 0.2 * Math.cos(n * 39));
        lightning(g, 32, -175, 0, 0, p, seed, 4.3);
        lightning(g, 16, -116, -27, -42, p, seed + 2, 1.6);
        lightning(g, 0, -24, 35, 12, p, seed + 8, 1.6); g.restore();
      }
      const ring = out(n);
      g.lineWidth = 1.7 * (1 - n) + 0.4;
      ellipse(g, 0, 6, 6 + 45 * ring, 2.5 + 14 * ring, p[0], false);
      debris(g, p, n, seed, 19, 65, false);
    },
    bone(g, p, n, seed) {
      for (let i = 0; i < 7; i++) {
        const s = n - 0.044 * Math.abs(i - 3);
        if (s <= 0) continue;
        const rise = out(s / 0.21) * (1 - ease((s - 0.52) / 0.66));
        const h = (33 + 34 * rand(seed, 90 + i)) * rise;
        g.save(); g.translate((i - 3) * 13, 34 - Math.abs(i - 3) * 2);
        const lean = (i - 3) * 4 + 7;
        g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-7, -h * 0.42, lean, -h);
        g.quadraticCurveTo(3, -h * 0.31, 7, -1); g.quadraticCurveTo(2, 3, -5, 0);
        shape(g, p[2], p[1], 1.2);
        stroke(g, [[3, -1], [0, -h * 0.34], [lean, -h]], 1.1, p[0]); g.restore();
      }
      debris(g, p, n, seed, 25, 70, false);
    },
    blood(g, p, n, seed, dx, dy) {
      for (let i = 0; i < 3; i++) {
        g.save(); g.rotate(i * TAU / 3 + 1.15 * out(n));
        g.translate(10 + 20 * Math.sin(n * Math.PI), 0); g.rotate(1.45);
        const size = 0.55 + 0.45 * Math.sin(n * Math.PI); g.scale(size, size); sickle(g, p); g.restore();
      }
      // Blood beads draw back along one continuous curving siphon.
      for (let i = 0; i < 8; i++) {
        const u = ease((n - 0.045 * i) / 0.64);
        if (u <= 0 || u >= 1) continue;
        ellipse(g, -dx * u, -dy * u - Math.sin(u * Math.PI) * 29, 5, 2.2, p[i % 3]);
      }
      debris(g, p, n, seed, 20, 57, false);
    },
    illusion(g, p, n, seed) {
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7 + rand(seed, i) * 0.4;
        g.save(); g.translate(Math.cos(a) * 55 * out(n), Math.sin(a) * 25 * out(n) - n * 25);
        g.rotate(a - 0.4); const size = 0.3 + 0.23 * rand(seed, i + 19); g.scale(size, size);
        moth(g, p, 0.66 + Math.cos(n * 13 + i) * 0.32); g.restore();
      }
      g.lineWidth = 1; ellipse(g, 0, -2, 11 + out(n) * 28, 9 + out(n) * 17, p[2], false, -0.24);
      debris(g, p, n, seed, 14, 56, true);
    },
    meta(g, p, n, seed) {
      g.save(); g.scale(1, 0.76); g.rotate(Math.PI / 4 + n * 0.23);
      const r = 17 + 18 * out(n / 0.24) - 11 * ease((n - 0.28) / 0.54);
      g.strokeStyle = p[2]; g.lineWidth = 1.5; g.strokeRect(-r, -r, 2 * r, 2 * r);
      g.strokeStyle = p[1]; g.strokeRect(-r + 3, -r + 3, 2 * r - 6, 2 * r - 6);
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2); g.save(); g.translate(r + 6, 0); g.rotate(Math.PI / 2);
        g.scale(0.58, 0.58); charm(g, p); g.restore();
      }
      g.restore(); debris(g, p, n, seed, 18, 67, true);
    }
  };

  function paintedImpact(g, path, n, power) {
    const cell = atlasCells[path];
    if (!cell) return false;
    const rise = out(n / (path === 'thunder' ? 0.11 : 0.30));
    const spread = 0.52 + 0.48 * rise + 0.13 * n;
    g.save();
    g.globalAlpha *= (0.7 + 0.3 * power) * (1 - ease((n - 0.28) / 0.7));
    if (path === 'bone') {
      // Fix the base to the ground as the crystal fan breaks upwards.
      g.translate(0, 48);
      g.scale(1, 0.23 + 0.77 * rise);
      g.translate(0, -cell.burst * spread * 0.42);
    } else if (path === 'rot') {
      g.rotate(0.32 * n);
      g.translate(0, -10 * n);
    } else {
      g.globalAlpha *= 0.8 + 0.2 * Math.cos(n * 35);
    }
    const drawn = drawAtlasCell(g, path, 1, cell.burst * spread);
    g.restore();
    return drawn;
  }

  function draw(g, cast, from, to) {
    const { age, impact, life } = cast;
    if (age <= 0 || age >= life || !(impact > 0 && life > impact)) return;
    const path = Object.hasOwn(palettes, cast.path) ? cast.path : 'meta';
    const p = palettes[path], seed = Number.isFinite(cast.seed) ? cast.seed : 1;
    const direction = to.x < from.x ? -1 : 1;
    const dx = Math.abs(to.x - from.x), dy = to.y - from.y;
    const phase = age / impact;
    const strength = ['killer', 'reaction', 'interrupt'].includes(cast.kind) ? 1.18 : 1;
    g.save();
    g.translate(from.x, from.y); g.scale(direction, 1);
    g.lineJoin = 'round'; g.lineCap = 'round';
    drawCharge(g, phase, path, p);
    if (path === 'bone') {
      flight(g, path, p, dx, dy, phase / 1.13, -1, strength);
      flight(g, path, p, dx, dy, phase / 1.06, 1, strength);
    }
    flight(g, path, p, dx, dy, phase, 0, strength);
    if (age >= impact) {
      const n = clamp((age - impact) / (life - impact));
      g.translate(dx, dy); g.scale(strength, strength);
      const dop = out(n / 0.08);
      g.globalAlpha *= 1 - ease((n - 0.45) / 0.55);
      g.save(); g.globalAlpha *= 1 - ease(n / 0.40);
      glow(g, 0, 0, 26 + dop * 28, p[0]); glow(g, 0, 0, 15 + dop * 4, p[2]); g.restore();
      if (paintedImpact(g, path, n, dop)) {
        if (path === 'thunder' && n < 0.20) {
          g.save(); g.globalAlpha *= 1 - n / 0.20;
          lightning(g, -24, -138, 0, -8, p, seed, 1.2); g.restore();
        }
        debris(g, p, n, seed, 22, path === 'bone' ? 84 : 69, path === 'rot');
      } else impacts[path](g, p, n, seed, dx / strength, dy / strength);
    }
    g.restore();
  }

  window.GzrSpells = { draw, setAtlas, setAtlas2 };
})();
