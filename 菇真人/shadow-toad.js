(() => {
  'use strict';

  const ink = '#252a29', deep = '#304847', jade = '#407468', sage = '#839575';
  const oxblood = '#803b32', lacquer = '#b85138', copper = '#de9758', vellum = '#f3cb83';
  const paths = new Map();
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => { const p = clamp(v); return p * p * (3 - 2 * p); };
  const ramp = (t, a, b) => smooth((t - a) / (b - a));

  function shape(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function plate(g, outline, color, cuts = '', weight = 1.35) {
    g.fillStyle = color;
    g.fill(shape(outline + cuts), 'evenodd');
    if (weight) {
      g.strokeStyle = ink;
      g.lineWidth = weight;
      g.stroke(shape(outline));
    }
  }
  function mark(g, d, color, width = 1) {
    g.strokeStyle = color; g.lineWidth = width; g.stroke(shape(d));
  }
  function pin(g, x, y, size = 2.35) {
    g.beginPath(); g.arc(x, y, size, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
    g.beginPath(); g.arc(x, y, size * .55, 0, Math.PI * 2); g.fillStyle = copper; g.fill();
    g.beginPath(); g.arc(x, y, size * .2, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
  }

  // Each limb segment is pressed from the same piece of hide, with its own pivot.
  function segment(g, a, b, broad, slender, color, wide = false) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    g.save(); g.translate(...a); g.rotate(Math.atan2(dy, dx));
    g.scale(Math.hypot(dx, dy) / 32, broad);
    const cut = wide ? 'M7 -0.34Q15 -0.71 24 -0.25Q18 -0.43 11 -0.22ZM9 0.16Q15 -0.24 20 0.02Q14 -0.02 9 0.32Z' : '';
    const outline = slender
      ? 'M0 -.64Q8 -.96 17 -.51L29 -.42Q34 -.58 34 .06Q33 .65 29 .48L16 .39Q7 .8 0 .62Q-2 0 0 -.64Z'
      : 'M0 -.79Q5 -1.38 16 -.96Q25 -.85 32 -.38Q35 .05 31 .61Q22 .87 19 .65Q13 1.18 5 .97Q-4 .83 0 -.79Z';
    plate(g, outline, color, cut, 0);
    if (wide && !slender) {
      plate(g, 'M3 -.69Q9 -1.12 18 -.82Q15 -.87 10 -.56Q7 -.34 3 -.44ZM8 .55Q12 .13 18 .17Q22 .18 25 -.05Q23 .42 18 .44Q13 .43 8 .8ZM19 -.62L24 -.47L20 -.42Z', '#aa9869', '', 0);
      plate(g, 'M7 -.15Q11 -.55 15 -.42Q12 -.4 8 -.06ZM18 .71L23 .49L23 .59L19 .83Z', deep, '', 0);
    }
    g.restore();
    if (wide) {
      // Articulating rivets stay circular as the cut pieces align with the pegs.
      pin(g, a[0], a[1], 2); pin(g, b[0], b[1], 1.9);
    }
  }
  function foot(g, x, y, mirror, back, airborne) {
    g.save(); g.translate(x, y); g.scale(mirror, 1); g.rotate(airborne * .23);
    plate(g, 'M-2 -2Q2 -4 7 -2L19 -5Q22 -6 22.5 -4.4L12 -.8L24 -.5Q26 0 25.5 1.3L12 2.1L18 4.5Q20 6.5 17.5 6L7 3.6L0 3Q-4 2 -2 -2Z', back ? deep : jade,
      'M6 -.9L11 -1.8L7 .55Z', 1);
    mark(g, 'M4 .5L14 .3', copper, .65);
    g.restore();
  }
  function backLeg(g, far, bend, kick, land) {
    const drift = far ? 8 : 0;
    const hip = [30 + drift, -39 - (far ? 2 : 0)];
    const knee = [7 + drift + bend * 12 + kick * 21, -16 - bend * 2 - kick * 5];
    const ankle = [50 + drift - bend * 4 + kick * 5, -8 - land * 3 - kick * 7];
    const toe = [48 + drift + kick * 14, -6 - kick * 9];
    segment(g, knee, ankle, far ? 4.9 : 6.1, true, far ? ink : deep);
    segment(g, hip, knee, far ? 10 : 13.8, false, far ? deep : jade, !far);
    if (!far) { pin(g, ...ankle, 2); pin(g, ...knee, 2.65); }
    foot(g, ...toe, 1, far, kick);
  }
  function foreLeg(g, far, bend, reach, land) {
    const shift = far ? -8 : 0;
    const shoulder = [-32 + shift, -42];
    const elbow = [-23 + shift - reach * 17 + bend * 5, -19 - reach * 5];
    const wrist = [-42 + shift - reach * 20 + bend * 6, -5 - reach * 12 - land * 2];
    segment(g, shoulder, elbow, far ? 5 : 7.7, false, far ? ink : deep);
    segment(g, elbow, wrist, far ? 3.2 : 4.7, true, far ? ink : jade, !far);
    foot(g, ...wrist, -1, far, -reach);
    if (!far) pin(g, ...shoulder);
  }

  // A bracket fungus has a shelf and pore surface, with tiered edges like a cloud collar.
  function bracket(g, x, y, size, lean, dark) {
    g.save(); g.translate(x, y); g.rotate(lean); g.scale(size, size);
    plate(g, 'M-5 2Q-1 -6 -5 -12Q-9 -16 -7 -19Q-3 -22 1 -17Q3 -14 5 -19L9 -25L11 -23Q8 -14 7 -8Q9 -3 9 1Z', dark ? deep : jade, 'M1 -10Q0 -5 3 -3L3 -9Z');
    const shelf = 'M1 -12Q-3 -14 -10 -15Q-17 -15 -21 -20Q-25 -26 -18 -29Q-18 -35 -11 -34Q-8 -41 -1 -36Q5 -43 12 -37Q20 -39 21 -33Q32 -32 29 -25Q28 -20 21 -19Q15 -17 10 -16Q7 -12 1 -12Z';
    const slits = 'M-17 -24Q-12 -30 -5 -30Q-12 -28 -16 -22ZM-6 -30Q-3 -34 1 -33L-5 -29ZM6 -31Q12 -34 15 -31Q10 -32 5 -29ZM18 -29Q24 -29 25 -26L17 -26Z';
    plate(g, shelf, dark ? oxblood : lacquer, slits, 1.7);
    plate(g, 'M-21 -22Q-16 -15 -7 -17Q-10 -22 -1 -24Q7 -27 15 -23Q23 -21 28 -26Q29 -18 18 -17Q12 -16 7 -13Q2 -9 -4 -12L-12 -14Q-19 -14 -21 -22Z',
      dark ? '#a77751' : copper, '', .85);
    mark(g, 'M-17 -21Q-13 -22 -13 -19M-11 -17Q-7 -26 2 -27Q12 -30 18 -26M-5 -17Q1 -23 8 -21M10 -19Q16 -22 22 -20', ink, .95);
    mark(g, 'M-10 -31Q-5 -33 -3 -31M2 -34Q6 -36 8 -33M14 -33Q18 -34 19 -31', dark ? copper : vellum, .85);
    mark(g, 'M-18 -27L-16 -28M-13 -31L-12 -32M-2 -34L0 -35M9 -35L11 -35M19 -31L21 -31M23 -29L24 -29', ink, .65);
    mark(g, 'M-1 -17L2 -18.5M3 -16.5L5 -18M7 -17L8 -18M12 -18.1L13 -19.3M16 -18.4L17 -19.5', '#7a4a32', .65);
    g.restore();
  }
  function trunk(g) {
    const back = 'M-53 -47Q-47 -62 -35 -64Q-32 -69 -26 -65Q-20 -72 -13 -66Q-3 -71 4 -65Q17 -71 24 -64Q31 -67 35 -60Q45 -61 49 -54Q57 -53 56 -46Q61 -42 59 -34Q65 -26 60 -20Q58 -14 46 -13Q26 -10 15 -12Q6 -11 -5 -14Q-25 -14 -37 -24Q-49 -28 -53 -47Z';
    const pores = 'M-14 -61Q-7 -65 -4 -61Q-7 -58 -14 -61ZM1 -60Q6 -63 9 -60Q6 -56 1 -60ZM17 -59Q21 -64 25 -59Q20 -55 17 -59ZM28 -55Q33 -59 36 -55Q32 -51 28 -55Z';
    plate(g, back, jade, pores, 2.5);
    plate(g, 'M-40 -37Q-25 -44 -12 -42Q7 -51 23 -47Q35 -53 47 -46Q53 -45 56 -39Q45 -42 38 -37Q25 -29 12 -34Q-5 -35 -16 -26Q-30 -19 -40 -29Z', deep, '', 0);
    plate(g, 'M-35 -29Q-19 -27 -6 -34Q3 -39 16 -36Q30 -34 34 -39Q29 -28 11 -25Q-7 -23 -9 -19Q-20 -14 -35 -24Z', '#b99a67', '', .8);
    mark(g, 'M-28 -25Q-24 -21 -19 -22M-17 -24Q-13 -22 -8 -26M-6 -28Q0 -27 3 -30M4 -32Q9 -31 12 -34', ink, .9);
    // Two carved whorls connect the shoulder and hip instead of a simulated skin texture.
    mark(g, 'M-25 -46Q-11 -58 2 -51Q10 -48 17 -52Q14 -45 4 -46Q-7 -51 -13 -45Q-10 -38 -4 -43M20 -47Q31 -55 41 -47Q47 -42 42 -39Q38 -37 36 -41Q36 -44 39 -43', copper, 1.35);
    mark(g, 'M-24 -51Q-15 -58 -10 -56M14 -54L20 -56M47 -43L52 -40', sage, 1.2);
  }
  function skull(g, open, breath) {
    // The soft throat pouch stretches independently of the rigid plates of the jaw.
    g.save(); g.translate(-51, -34); g.scale(1 + .09 * breath + .07 * open, 1 + .27 * breath + .3 * open);
    plate(g, 'M-17 -8Q-11 -18 5 -12Q17 -12 21 -3Q20 6 11 10Q-2 14 -11 7Q-17 3 -17 -8Z', '#b18e5f', '', 1.35);
    mark(g, 'M-11 -2Q-10 5 -5 7M-6 -4Q-4 6 1 7M0 -6Q2 5 7 6M6 -6Q9 2 11 2', oxblood, .8);
    g.restore();
    // An open crescent of the lamp behind the jaw remains visible during the snap.
    g.save(); g.translate(-27, -41); g.rotate(-open * .52); g.translate(27, 41);
    plate(g, 'M-80 -39Q-68 -40 -59 -41L-43 -45Q-31 -49 -23 -44Q-20 -39 -29 -35Q-41 -29 -52 -30Q-68 -26 -76 -31Q-81 -33 -80 -39Z', '#b59568', 'M-67 -34Q-62 -31 -55 -34Q-61 -29 -67 -32Z', 1.8);
    plate(g, 'M-78 -38L-74 -40L-74 -38L-67 -41L-67 -39L-59 -42L-59 -40L-52 -43L-53 -40L-64 -37Z', oxblood, '', .45);
    mark(g, 'M-79 -38Q-66 -35 -55 -39Q-40 -40 -32 -43', oxblood, 2.35);
    g.restore();
    const face = 'M-82 -42Q-81 -47 -75 -49Q-73 -54 -64 -55Q-62 -64 -57 -68L-52 -75L-51 -68Q-47 -67 -44 -65Q-37 -64 -35 -68L-37 -74Q-27 -69 -26 -62Q-17 -58 -18 -49Q-17 -41 -28 -37Q-39 -38 -46 -43Q-59 -41 -69 -37Q-80 -36 -82 -42Z';
    plate(g, face, jade, 'M-75 -47Q-71 -51 -68 -49Q-72 -48 -75 -46ZM-42 -49Q-36 -55 -32 -54Q-36 -49 -42 -49Z', 1.9);
    plate(g, 'M-80 -43Q-68 -45 -62 -48Q-52 -54 -42 -52Q-48 -45 -57 -43L-72 -38Q-78 -37 -80 -40Z', deep, '', 0);
    plate(g, 'M-65 -55Q-61 -63 -56 -64Q-51 -66 -42 -61Q-45 -55 -54 -54Q-59 -53 -65 -55Z', ink, '', 0);
    plate(g, 'M-62 -56Q-56 -62 -46 -60Q-50 -56 -57 -56Z', vellum, '', 0);
    plate(g, 'M-55 -60L-51 -61L-53 -55L-55 -55Z', ink, '', 0);
    mark(g, 'M-66 -55Q-61 -65 -54 -66Q-47 -65 -42 -62M-75 -44Q-72 -46 -69 -45M-40 -57Q-34 -62 -31 -59M-47 -46Q-40 -44 -35 -47', copper, 1.15);
    plate(g, 'M-40 -59Q-35 -64 -30 -61L-27 -56Q-31 -59 -36 -56L-42 -51L-38 -57Z', deep, '', 0);
    mark(g, 'M-29 -57Q-25 -55 -24 -50M-32 -55Q-28 -54 -26 -51M-34 -52Q-31 -51 -29 -48M-36 -49L-33 -47', copper, .8);
    mark(g, 'M-67 -51L-64 -52M-65 -50L-63 -51M-43 -62L-40 -65', deep, 1);
    pin(g, -28, -41, 2.6);
  }

  function draw(g, x, y, pose = {}) {
    const t = Number.isFinite(pose.time) ? pose.time : 0;
    const c = Number.isFinite(pose.cast) && pose.cast >= 0 ? clamp(pose.cast) : -1;
    const hit = clamp(Number(pose.hit) || 0);
    const fallen = clamp(Number(pose.defeated) || 0);
    const breath = (1 + Math.sin(t * 2.7)) / 2;
    const bend = ramp(c, 0, .26) * (1 - ramp(c, .27, .41));
    const thrust = ramp(c, .26, .47) * (1 - ramp(c, .63, .94));
    const jumpPhase = clamp((c - .28) / .58);
    const flight = 4 * jumpPhase * (1 - jumpPhase);
    const land = ramp(c, .75, .84) * (1 - ramp(c, .84, 1));
    const open = ramp(c, .21, .45) * (1 - ramp(c, .59, .81));
    const tilt = bend * .032 - flight * .085 - hit * .14 + fallen * .21;
    const sx = 1 + bend * .035 - hit * .06 + thrust * .035;
    const sy = 1 + breath * .017 - bend * .14 - land * .11 - fallen * .36;
    const tx = x + 4 * bend - 34 * thrust + 11 * hit + fallen * 6;
    const ty = y - flight * 22 - hit * 5;
    g.save();
    g.translate(tx, ty); g.rotate(tilt); g.scale(sx, sy); g.lineCap = 'round'; g.lineJoin = 'round';
    foreLeg(g, true, bend, thrust, land); backLeg(g, true, bend, flight, land);
    const spring = .018 * Math.sin(t * 2.7 - .35) - thrust * .19 + land * .11 + hit * .16;
    bracket(g, -15, -61, .79, -.38 + spring * .8, true);
    bracket(g, 35, -54, .87, .51 + spring * 1.25, true);
    trunk(g);
    bracket(g, 12, -62, .93, .08 + spring, false);
    skull(g, open, breath + bend * .8);
    backLeg(g, false, bend, flight, land); foreLeg(g, false, bend, thrust, land);
    g.restore();
    const mx = -78 * sx, my = (-39 + open * 9) * sy;
    return { x: tx + mx * Math.cos(tilt) - my * Math.sin(tilt),
      y: ty + mx * Math.sin(tilt) + my * Math.cos(tilt) };
  }

  window.ShadowToad = { draw };
})();
