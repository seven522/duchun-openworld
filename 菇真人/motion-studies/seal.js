(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const ink = '#211710';
  const brass = '#bb934e';
  const gilt = '#f1cd83';
  const vermilion = '#9f3728';
  const clamp = n => Math.max(0, Math.min(1, n));
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = n => n * n * (3 - 2 * n);
  const mix = (a, b, n) => a + (b - a) * n;

  function stroke(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function fill(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Three different brush marks on the folded talismans.
  const marks = [
    [-3, -8, 2, -9, -1, -5, 4, -6, -2, 0, 2, -1, -1, 8, 3, 4],
    [-3, -8, 2, -8, 0, -4, -3, -2, 3, -3, 2, 0, -1, 1, 1, 6, -2, 9],
    [-3, -7, 3, -8, -1, -4, 3, -3, 0, 0, -2, 0, 3, 4, -1, 3, 0, 9]
  ];

  function drawTalisman(ctx, index) {
    fill(ctx, [-7, -21, 7, -20, 8, 16, 4, 20, 1, 18, -4, 21, -6, 18], ink);
    fill(ctx, [-6, -20, 6, -19, 6.8, 15, 3.6, 18, 1, 16, -4, 19, -5.4, 16], '#d7b674');
    fill(ctx, [-6, -20, 5, -19, -4.5, -13], '#f6dca4');
    stroke(ctx, [-4, -14, 4, -14, 4, -12, -4, -12], vermilion, 1.1);
    stroke(ctx, marks[index], vermilion, 1.9);
    stroke(ctx, [-3.8, 12, 3, 11.5], ink, 0.8);
    stroke(ctx, [-3.2, 14, 1.4, 13.5], vermilion, 0.8);
  }

  function paperPose(t, i, distance, dy) {
    const angle = (-0.25 + i * 2 / 3) * Math.PI;
    const launch = 0.16 + i * 0.047;
    const flight = smooth(span(t, launch, 0.475 + i * 0.038));
    const open = smooth(span(t, 0.01, launch));
    const fold = smooth(span(t, 0.565, 0.62));
    const radius = mix(46, 21, fold);
    const sx = mix(10, 31 + i * 2, open);
    const sy = mix(-8, -18 + (i - 1) * 24, open);
    const ex = distance + Math.cos(angle) * radius;
    const ey = dy + Math.sin(angle) * radius;
    const bow = Math.sin(Math.PI * flight);
    return {
      x: mix(sx, ex, flight),
      y: mix(sy, ey, flight) + bow * [-58, -20, 36][i],
      angle: mix((i - 1) * 0.42, angle + Math.PI / 2, flight) +
        bow * (i === 2 ? -1.3 : 1.25)
    };
  }

  function paintRegister(ctx, t) {
    const grow = smooth(span(t, 0.35, 0.51));
    const press = smooth(span(t, 0.55, 0.62));
    const release = smooth(span(t, 0.68, 0.86));
    const r = 63 - 11 * grow - 23 * press + 15 * release;
    ctx.save();
    ctx.globalAlpha *= grow * (1 - release);
    ctx.rotate(-0.055 * (1 - press));
    for (let i = 0; i < 4; i++) {
      const edge = [-r, -r + 17, -r, -r, -r + 17, -r];
      stroke(ctx, edge, ink, 3.4);
      stroke(ctx, edge, gilt, 1.35);
      stroke(ctx, [-r + 4, -r + 13, -r + 4, -r + 4, -r + 13, -r + 4], brass, 1);
      fill(ctx, [-r + 6, -r + 6, -r + 11, -r + 6, -r + 6, -r + 11], vermilion);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }

  // Cut the same seal into two impressions so the sides register on impact.
  function printSeal(ctx, t) {
    const gather = smooth(span(t, 0.54, 0.62));
    const wear = smooth(span(t, 0.77, 1));
    if (!gather || wear >= 1) return;
    ctx.save();
    ctx.globalAlpha *= gather * (1 - wear);
    const strike = Math.sin(Math.PI * span(t, 0.62, 0.73));
    ctx.scale(1 + 0.09 * strike, 1 + 0.09 * strike);
    ctx.rotate(-0.06);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (1 - gather) * 35, 0);
      ctx.beginPath();
      ctx.rect(side < 0 ? -30 : 0, -30, 30, 60);
      ctx.clip();
      fill(ctx, [-25, -24, 21, -25, 25, -21, 24, 24, -21, 25, -25, 22], ink);
      fill(ctx, [-23, -22, 20, -23, 23, -19, 22, 22, -20, 23, -23, 19], vermilion);
      stroke(ctx, [-20, 16, -20, -19, 19, -20, 19, 19, -17, 20], gilt, 1.25);
      const carve = points => stroke(ctx, points, '#f2d79c', 2.4);
      carve([-14, -10, -1, -10]); carve([-8, -14, -8, -5]);
      carve([-15, -4, 0, -5]); carve([-14, 3, -1, 2]);
      carve([-8, -2, -8, 10]); carve([-16, 12, 0, 9]);
      carve([1, -6, 15, -7]); carve([10, -14, 10, 12, 6, 13]);
      carve([3, -1, 5, 4]);
      for (const [x, y] of [[-22, -13], [-2, -18], [13, 19], [-9, 13], [19, 9]]) {
        ctx.fillStyle = '#693024';
        ctx.fillRect(x, y, 2.5, 1.25);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSeal(ctx, t, scene) {
    if (t <= 0 || t >= 1) return;
    const { from, to } = scene;
    const direction = Math.sign(to.x - from.x) || 1;
    const distance = Math.abs(to.x - from.x);
    const dy = to.y - from.y;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.scale(direction, 1);
    ctx.lineCap = 'square';
    ctx.lineJoin = 'bevel';
    ctx.save();
    ctx.translate(distance, dy);
    paintRegister(ctx, t);
    ctx.restore();

    for (let i = 0; i < 3; i++) {
      const opacity = smooth(span(t, 0.015 + i * 0.02, 0.11 + i * 0.02)) *
        (1 - smooth(span(t, 0.59, 0.65)));
      if (!opacity) continue;
      const p = paperPose(t, i, distance, dy);
      ctx.save();
      ctx.globalAlpha *= opacity;
      const trail = [];
      for (let n = 5; n >= 0; n--) {
        const prev = paperPose(Math.max(0, t - n * 0.012), i, distance, dy);
        trail.push(prev.x, prev.y);
      }
      stroke(ctx, trail, ink, 3.6);
      stroke(ctx, trail, brass, 1.25);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      drawTalisman(ctx, i);
      ctx.restore();
    }

    ctx.translate(distance, dy);
    const dust = span(t, 0.62, 0.94);
    if (dust > 0 && dust < 1) {
      ctx.save();
      ctx.globalAlpha *= (1 - dust) ** 1.4;
      for (let i = 0; i < 20; i++) {
        const a = i * TAU / 20 + 0.11 * Math.sin(i * 3.7);
        const radius = 22 + (38 + (i % 4) * 12) * (1 - (1 - dust) ** 2);
        const x = Math.cos(a) * radius, y = Math.sin(a) * radius + dust * dust * 15;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + dust * (i % 2 ? 4 : -3));
        fill(ctx, [0, -1.1, 3 + i % 5, 0, -1, 2.1], i % 3 ? brass : '#bd5037');
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.scale(direction, 1);
    printSeal(ctx, t);
    ctx.restore();
  }

  window.MotionStudies = window.MotionStudies || {};
  window.MotionStudies.seal = drawSeal;
})();
