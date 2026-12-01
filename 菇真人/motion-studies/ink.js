(() => {
  'use strict';

  const studies = window.MotionStudies || (window.MotionStudies = {});
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => { const v = clamp(n); return v * v * (3 - 2 * v); };
  const ramp = (t, a, b) => smooth((t - a) / (b - a));
  const hash = n => { const x = Math.sin(n * 127.1 + 19.2) * 43758.54; return x - Math.floor(x); };

  // Draw a tapered strip along a curve. Thickness is measured across the brush,
  // so the outer bristles follow the nib even on the tight turn at the wrist.
  function ribbon(g, point, first, last, lower, upper, color) {
    if (last <= first) return;
    const count = Math.max(3, Math.ceil((last - first) * 90));
    const returnEdge = [];
    g.beginPath();
    for (let i = 0; i <= count; i++) {
      const u = clamp(first + (last - first) * i / count);
      const { x, y, nx, ny, w } = point(u);
      const top = upper(u) * w;
      const bottom = lower(u) * w;
      if (i === 0) g.moveTo(x + top * nx, y + top * ny);
      else g.lineTo(x + top * nx, y + top * ny);
      returnEdge.push([x + bottom * nx, y + bottom * ny]);
    }
    for (let i = count; i >= 0; i--) g.lineTo(...returnEdge[i]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function pressureMark(g, t) {
    const grow = ramp(t, 0.015, 0.215);
    const fade = 1 - ramp(t, 0.235, 0.425);
    if (!grow || !fade) return;
    g.save();
    g.globalAlpha *= fade;
    g.translate(-6 * grow, 4);
    const curl = u => {
      const a = -2.25 + 4.95 * u;
      return {
        x: 21 * Math.cos(a), y: 15 * Math.sin(a),
        nx: Math.cos(a), ny: Math.sin(a),
        w: 0.3 + 6.7 * Math.sin(Math.PI * u) ** 1.4
      };
    };
    ribbon(g, curl, 0, grow, () => -1, () => 1, '#d0cfaa');
    ribbon(g, curl, 0, grow, () => -0.78, () => 0.63, '#161e18');
    for (let i = 0; i < 6; i++) {
      const a = 1.5 + i * 0.47;
      const r = 17 + 17 * (1 - grow);
      g.fillStyle = i % 3 ? '#a5ac82' : '#e5dbc0';
      g.beginPath();
      g.ellipse(r * Math.cos(a), 0.84 * r * Math.sin(a), 1 + 1.3 * grow, 0.7, a, 0, 2 * Math.PI);
      g.fill();
    }
    g.restore();
  }

  function cut(g, t, distance) {
    const hit = 0.385;
    const head = t <= hit ? 0.88 * ramp(t, 0.232, hit) : 0.88 + 0.12 * ramp(t, hit, 0.458);
    const tail = ramp(t, 0.435, 0.765);
    if (head <= tail) return;
    const length = distance / 0.88;
    const brush = u => {
      const phase = u * Math.PI / 0.88;
      const bend = 33 * Math.sin(phase) - 7 * Math.sin(phase * 2);
      const slope = (33 * Math.cos(phase) - 14 * Math.cos(phase * 2)) * Math.PI / (0.88 * length);
      const ny = 1 / Math.hypot(1, slope);
      const pressure = (0.45 + 0.75 * Math.sin(Math.PI * u) ** 0.66) * (1 - u ** 4);
      const bristle = ramp(u, tail, tail + 0.028) * ramp(head - u, 0, 0.044);
      return { x: length * u, y: bend, nx: -slope * ny, ny, w: (1.1 + 13 * pressure) * bristle };
    };
    g.save();
    g.globalAlpha *= 1 - 0.72 * ramp(t, 0.55, 0.765);
    const lowEdge = u => -0.88 + 0.07 * Math.sin(87 * u) + 0.03 * Math.sin(241 * u);
    const highEdge = u => 0.86 + 0.09 * Math.sin(101 * u) + 0.04 * Math.sin(329 * u);
    ribbon(g, brush, tail, head, u => lowEdge(u) - 0.09, u => highEdge(u) + 0.1, '#c7c4a9');
    ribbon(g, brush, tail, head, lowEdge, highEdge, '#101913');
    for (let k = 0; k < 18; k++) {
      const origin = -1.24 + 2.53 * k / 17;
      const shift = 14 * hash(9 + k);
      const bristle = u => origin + 0.1 * Math.sin(13 * u + shift) + 0.021 * Math.sin(99 * u + k);
      const lo = Math.max(tail, 0.035 + 0.29 * hash(k + 31));
      const hi = Math.min(head, 0.63 + 0.36 * hash(k + 51));
      const width = k % 4 === 0 ? 0.065 : 0.029;
      ribbon(g, brush, lo, hi, bristle, u => bristle(u) + width, ['#deceb0', '#858d73', '#d1d1b8'][k % 3]);
    }
    g.restore();
  }

  function cutEcho(g, t, distance) {
    const open = ramp(t, 0.356, 0.448);
    const fade = 1 - ramp(t, 0.465, 0.735);
    if (!open || !fade) return;
    g.save();
    g.globalAlpha *= fade;
    g.translate(distance + 1, 2);
    // A second, much shorter gesture turns sharply at contact like a hooked nib.
    const hook = u => ({
      x: -24 + 58 * u - 15 * u * u, y: 38 - 73 * u + 6 * u * u,
      nx: 0.86, ny: 0.5, w: 0.2 + 4.7 * Math.sin(Math.PI * u) ** 1.25
    });
    ribbon(g, hook, 0, open, () => -1, () => 1, '#e2d6ae');
    ribbon(g, hook, 0, open, () => -0.46, () => 0.34, '#27271c');
    g.restore();
  }

  function flecks(g, t, distance) {
    if (t <= 0.385 || t >= 0.92) return;
    g.save();
    g.translate(distance - 1, 1);
    for (let i = 0; i < 38; i++) {
      const delay = 0.035 * hash(i + 71);
      const p = clamp((t - 0.385 - delay) / (0.29 + 0.2 * hash(i + 36)));
      if (p === 0 || p === 1) continue;
      const a = -1.22 + 2.17 * hash(i + 7);
      const speed = (16 + 70 * hash(i + 17)) * (1 - (1 - p) ** 2);
      const x = Math.cos(a) * speed;
      const y = Math.sin(a) * speed + 29 * p * p;
      const r = (0.85 + 2.4 * hash(i + 27)) * (1 - 0.5 * p);
      g.globalAlpha = (1 - smooth(p)) * Math.min(1, p * 22);
      g.fillStyle = ['#e1d1b3', '#959f73', '#24291c', '#b5b3a0'][i % 4];
      g.beginPath();
      g.ellipse(x, y, r * (2.4 - 1.15 * p), r * 0.69, a + 0.65 * p, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function printSeal(g, t, distance) {
    if (t <= 0.482 || t >= 0.99) return;
    const print = ramp(t, 0.482, 0.538);
    g.save();
    g.translate(distance + 29, 36 - 3 * print);
    g.rotate(-0.084);
    const scale = 1.16 - 0.16 * print;
    g.scale(scale, scale);
    g.globalAlpha *= print * (1 - ramp(t, 0.77, 0.99));
    g.fillStyle = '#ae5144';
    g.fillRect(-11, -14, 22, 28);
    g.strokeStyle = '#ead1a4';
    g.lineWidth = 0.75;
    g.strokeRect(-9.3, -12.3, 18.6, 24.6);
    g.fillStyle = '#f1ddba';
    g.font = 'bold 16px "KaiTi","STKaiti","Noto Serif CJK SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('截', 0, 0.5);
    g.restore();
  }

  studies.ink = function paintInk(g, t, scene) {
    if (t <= 0 || t >= 1) return;
    const dx = scene.to.x - scene.from.x, dy = scene.to.y - scene.from.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) return;
    g.save();
    g.translate(scene.from.x, scene.from.y);
    g.rotate(Math.atan2(dy, dx));
    pressureMark(g, t);
    cut(g, t, distance);
    cutEcho(g, t, distance);
    flecks(g, t, distance);
    printSeal(g, t, distance);
    g.restore();
  };
})();
