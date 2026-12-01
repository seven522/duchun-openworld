(() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = (a, b, t) => {
    const p = clamp((t - a) / (b - a));
    return p * p * (3 - 2 * p);
  };
  const noise = n => {
    const v = Math.sin(n * 81.71 + 3.4) * 43758.5453;
    return v - Math.floor(v);
  };
  const sporeDust = Array.from({length: 40}, (_, i) => ({
    delay: noise(i + 1) * 0.18,
    x: (noise(i + 41) - 0.5) * 85,
    y: noise(i + 81) * 62 - 16,
    drift: (noise(i + 121) - 0.36) * 120,
    rise: 27 + noise(i + 161) * 88,
    size: 0.65 + noise(i + 201) * 1.9
  }));
  const caps = [
    // Side, horizontal reach, vertical offset, cap size, lean, emergence.
    [-1, 39, 21, 18, -0.20, 0.51], [1, 23, -14, 23, 0.19, 0.553],
    [1, 48, 12, 13, 0.45, 0.592], [-1, 57, 38, 10, -0.39, 0.584],
    [1, 13, 39, 11, 0.09, 0.62]
  ];

  function dot(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  // Draw a partial curve with an underpaint that keeps fine filaments
  // legible over both lit parchment and dark portrait silhouettes.
  function thread(g, point, progress, steps, color, width, outline) {
    if (progress <= 0) return;
    const n = Math.max(2, Math.ceil(steps * progress));
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const [x, y] = point(progress * i / n);
      if (!i) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    if (outline) {
      g.strokeStyle = outline;
      g.lineWidth = width + 2.5;
      g.stroke();
    }
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  function fruit(g, x, y, width, lean, growth, time) {
    if (growth <= 0.002) return;
    const height = width * 1.7 * growth;
    g.save();
    g.translate(x, y);
    g.rotate(lean + 0.045 * Math.sin(time * 9 + x));
    g.beginPath();
    g.moveTo(-width * 0.22, 2);
    g.quadraticCurveTo(width * 0.13, -height * 0.37, -width * 0.065, -height);
    g.lineTo(width * 0.09, -height);
    g.quadraticCurveTo(width * 0.32, -height * 0.33, width * 0.11, 0);
    g.closePath();
    g.fillStyle = '#8ab5a7';
    g.fill();
    g.strokeStyle = '#233c39';
    g.lineWidth = 1.3;
    g.stroke();
    g.translate(0, -height);
    const r = width * (0.1 + 0.9 * smooth(0.18, 0.96, growth)) * growth;
    g.beginPath();
    g.moveTo(-r, 0);
    g.bezierCurveTo(-r * 0.67, -r * 0.12, -r * 0.33, -r * 0.88, r * 0.04, -r * 0.82);
    g.bezierCurveTo(r * 0.5, -r * 0.82, r * 0.67, -r * 0.21, r, -r * 0.08);
    g.bezierCurveTo(r * 0.61, r * 0.29, -r * 0.58, r * 0.35, -r, 0);
    g.fillStyle = '#79b2a5';
    g.fill();
    g.strokeStyle = '#243d35';
    g.stroke();
    g.beginPath();
    g.moveTo(-r, 0);
    g.quadraticCurveTo(0, -r * 0.20, r, -r * 0.08);
    g.quadraticCurveTo(r * 0.35, r * 0.37, -r * 0.5, r * 0.18);
    g.closePath();
    g.fillStyle = '#eadb9d';
    g.fill();
    if (r > 3.5) {
      g.lineWidth = 0.85;
      g.strokeStyle = '#526f60';
      g.beginPath();
      for (let j = -3; j <= 3; j++) {
        g.moveTo(j * r * 0.05, r * 0.16);
        g.quadraticCurveTo(j * r * 0.18, r * 0.13, j * r * 0.25, -r * 0.045);
      }
      g.stroke();
      dot(g, -r * 0.23, -r * 0.48, Math.max(0.6, r * 0.055), '#e7e5b4');
      dot(g, -r * 0.4, -r * 0.36, Math.max(0.5, r * 0.034), '#dce7bc');
    }
    g.restore();
  }

  function spore(g, t, scene) {
    if (t <= 0 || t >= 1) return;
    const dx = scene.to.x - scene.from.x;
    const d = Math.abs(dx);
    const dy = scene.to.y - scene.from.y;
    g.translate(scene.from.x, scene.from.y);
    g.scale(dx < 0 ? -1 : 1, 1);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const alpha = g.globalAlpha;
    const decay = 1 - smooth(0.74, 0.98, t);
    const reach = smooth(0.068, 0.56, t);
    // The main runner falls to the ground, braids, then climbs to the contact point.
    function runner(p, strand = 0) {
      const envelope = Math.sin(Math.PI * p);
      const floor = smooth(0, 0.16, p) * (1 - smooth(0.79, 1, p));
      return [
        d * p + strand * 2.2 * envelope * Math.sin(17 * p),
        dy * p + floor * 54 + envelope * (
          5 * Math.sin(16 * p) + strand * 4 + (2 + Math.abs(strand) * 1.4) * Math.sin(29 * p + strand * 1.9 - t * 4))
      ];
    }

    // Small dormant buds unfold along the ground immediately behind the growth front.
    g.globalAlpha = alpha * smooth(0, 0.08, t) * decay;
    fruit(g, -2, 8, 13, -0.32, smooth(0, 0.16, t) * (1 - smooth(0.48, 0.76, t)), t);
    for (let i = 0; i < 19; i++) {
      const p = 0.11 + i * 0.042;
      const growth = smooth(p, p + 0.10, reach);
      if (!growth) continue;
      const [x, y] = runner(p);
      const side = i % 3 === 0 ? 1 : -1;
      const h = side * (10 + noise(i + 4) * 21);
      const span = 8 + noise(i + 8) * 26;
      const branch = q => [x + span * q, y + h * q + Math.sin(Math.PI * q) * 3];
      thread(g, branch, growth, 10, '#86b6a2', 1.18, '#243c32');
      for (let j = 0; j < 2; j++) {
        const base = 0.35 + j * 0.29;
        const [u, v] = branch(base);
        thread(g, q => [u + (j ? 9 : -4) * q, v + h * q * 0.38], smooth(base, 1, growth), 3, '#aac6ac', 0.85);
      }
      if (i % 4 === 1) fruit(g, x + span, y + h, 5.5, -0.15, smooth(0.8, 1, growth), t);
    }
    for (const strand of [-1.6, 1.2, 0]) {
      thread(g, u => runner(u, strand), reach, 70, strand ? '#70a89a' : '#c9d7a6', strand ? 1.75 : 2.75, '#243e37');
    }
    if (reach > 0 && reach < 1) {
      const [x, y] = runner(reach);
      dot(g, x, y, 4.2, '#8db995');
      dot(g, x, y, 1.8, '#f4e8b6');
    }

    // Tendrils bind around the impact site in lifting arcs, carrying fruit bodies.
    for (let i = 0; i < caps.length; i++) {
      const [side, span, lift, size, tilt, at] = caps[i];
      const growth = smooth(at - 0.045, at + 0.055, t);
      if (!growth) continue;
      g.globalAlpha = alpha * (1 - smooth(0.79 + i * 0.01, 0.98, t));
      const [baseX, baseY] = runner(0.90);
      const curl = q => [
        baseX + (d + side * span - baseX) * q + side * 11 * Math.sin(TAU * q),
        baseY + (dy + lift - baseY) * q - 7 * Math.sin(Math.PI * q)
      ];
      thread(g, curl, growth, 23, '#8fbdac', 2.15, '#243a35');
      fruit(g, d + span * side, dy + lift, size, tilt, smooth(at + 0.045, at + 0.18, t), t);
    }

    for (const [i, dust] of sporeDust.entries()) {
      const p = clamp((t - 0.63 - dust.delay) / (0.35 - dust.delay * 0.70));
      if (!p || p >= 1) continue;
      const x = d + dust.x + dust.drift * p + 5 * Math.sin(p * 5 + i);
      const y = dy + dust.y - dust.rise * p;
      g.globalAlpha = alpha * Math.sin(Math.PI * p) * (1 - smooth(0.93, 1, t));
      const r = dust.size;
      dot(g, x, y, r, i % 3 === 0 ? '#b5daca' : '#efe3ac');
      if (r > 2) {
        g.beginPath();
        g.moveTo(x, y + r);
        g.quadraticCurveTo(x + 3, y + 5, x + 1, y + 7);
        g.strokeStyle = '#98b29b';
        g.lineWidth = 0.85;
        g.stroke();
      }
    }
    g.globalAlpha = alpha;
  }

  window.MotionStudies = window.MotionStudies || {};
  window.MotionStudies.spore = spore;
})();
