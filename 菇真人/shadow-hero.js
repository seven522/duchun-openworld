/* Shen Hui's shadow figure. Each coloured leather plate is cut in local joint space. */
(() => {
  'use strict';

  const ink = '#26212a', shade = '#37303b', jade = '#2c6866', lightJade = '#6c9b82';
  const red = '#a34436', vermilion = '#dc6845', horn = '#efbd7c', ivory = '#fae2ab';
  const scale = 0.70, rad = Math.PI / 180;
  const shapes = new Map();
  function cut(g, outline, fill, edge = ink, width = 1.5) {
    let form = shapes.get(outline);
    if (!form) { form = new Path2D(outline); shapes.set(outline, form); }
    if (fill) { g.fillStyle = fill; g.fill(form, 'evenodd'); }
    if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(form); }
  }
  function stitch(g, path, color = horn, width = 1.1) { cut(g, path, null, color, width); }
  function pin(g, x, y, size = 2.1) {
    g.beginPath(); g.arc(x,y,size,0,Math.PI*2); g.fillStyle = ink; g.fill();
    g.beginPath(); g.arc(x-.15,y-.2,size*.43,0,Math.PI*2); g.fillStyle=horn; g.fill();
  }

  // The broad trailing panel pivots at the waist. The carved spores are open to the stage.
  function skirt(g, flare) {
    g.save(); g.translate(-5,-79); g.rotate(flare * rad);
    cut(g,'M9 -3 C-5 7 -12 20 -24 34 Q-37 49 -52 57 L-43 57 Q-49 64 -65 71 C-43 73 -22 62 -11 59 L-20 70 Q-2 63 14 48 L22 13 Z M-29 49 Q-22 45 -16 37 Q-18 45 -29 49 Z M-39 57 Q-28 53 -23 49 Q-27 56 -39 57 Z',shade);
    cut(g,'M-6 1 Q-12 15 -27 32 Q-41 47 -53 48 L-43 49 Q-56 60 -68 63 C-48 64 -24 54 -6 39 L6 17 Z M-44 49 Q-33 46 -25 37 Q-28 45 -44 49 Z',jade);
    stitch(g,'M-57 58 Q-34 50 -14 28 M-48 59 Q-29 54 -21 47',lightJade,1.35);
    cut(g,'M0 0 Q-2 21 -19 39 Q-29 53 -39 60 Q-22 58 -7 46 L-13 57 C-3 54 15 42 20 30 L15 5 Z',red);
    stitch(g,'M-34 57 Q-14 47 0 26 M-21 49 Q-20 41 -14 39 Q-9 37 -11 41 Q-13 44 -17 43 M-9 37 Q-8 30 -3 27 Q1 26 0 29',horn,1.45);
    g.restore();
  }

  function legs(g, bend) {
    // Separate boots keep the center of gravity legible even in the recovery.
    g.save(); g.translate(-3,-74); g.transform(1,0,-bend*.045,1,0,0);
    cut(g,'M-4 -4 C-10 8 -10 24 -16 36 L-31 55 L-25 62 L-14 55 Q-4 44 2 36 L13 7 Z',shade);
    cut(g,'M-27 51 L-17 55 L-25 66 L-28 69 Q-25 72 -23 73 L-26 74 L-42 74 Q-43 70 -41 66 L-36 65 Z',ink);
    stitch(g,'M-41 72 L-32 72 M-32 61 L-25 64',horn,1.25);
    g.restore();
    cut(g,'M-4 -77 Q0 -63 4 -43 L8 -30 Q11 -19 14 -13 L24 -14 L20 -40 Q21 -46 16 -55 L12 -73 Z',jade);
    cut(g,'M8 -40 L20 -42 L22 -19 L15 -15 L12 -25 Z',shade);
    stitch(g,'M10 -35 L20 -38 M11 -31 L21 -34 M13 -26 L21 -29',horn,1.15);
    cut(g,'M14 -18 L23 -20 L25 -11 Q26 -7 34 -7 Q38 -8 40 -10 Q42 -3 36 -2 L15 -1 L12 -3 Z',ink);
    stitch(g,'M15 -3 Q26 -2 37 -5',horn,1.1);
  }
  function frontApron(g) {
    cut(g,'M-8 -84 L13 -83 Q16 -60 26 -40 L31 -32 L21 -32 L22 -26 Q9 -27 1 -34 L-3 -27 Q-12 -36 -19 -41 Q-8 -62 -8 -84 Z M18 -36 Q13 -40 11 -45 Q16 -41 18 -36 Z',jade);
    cut(g,'M-9 -78 L1 -78 Q2 -56 12 -36 L5 -36 Q-6 -48 -10 -61 L-14 -46 L-18 -43 Z',shade);
    cut(g,'M5 -76 L10 -78 Q12 -59 23 -38 L19 -39 Q7 -57 5 -76 Z',horn,null);
    stitch(g,'M-15 -42 Q-8 -35 -4 -33 M0 -38 Q6 -34 13 -32',lightJade,1.35);
  }
  function waistBottle(g, swing) {
    g.save(); g.translate(-9,-80); g.rotate(swing*rad);
    stitch(g,'M-4 -3 Q-12 0 -10 10 Q-11 13 -8 16',horn,1.6);
    cut(g,'M-11 10 L-5 11 L-6 16 Q0 18 -2 22 Q-3 24 -3 25 Q2 30 -4 34 Q-10 38 -15 33 Q-19 30 -14 25 Q-9 22 -11 21 Q-14 18 -10 16 Z',horn);
    cut(g,'M-14 28 Q-10 29 -3 26 Q1 33 -7 34 Q-15 36 -14 28 Z',red,null);
    stitch(g,'M-11 13 L-5 14 M-10 17 L-7 17',ink,1.4); g.restore();
  }
  function backArm(g) {
    cut(g,'M-7 -126 Q-18 -122 -22 -109 Q-29 -99 -31 -88 L-33 -80 L-22 -78 Q-14 -90 -3 -104 Z',jade);
    cut(g,'M-32 -88 L-22 -84 L-25 -73 L-31 -66 L-34 -66 L-33 -73 L-37 -68 L-39 -70 L-34 -80 Z',horn);
    stitch(g,'M-31 -83 L-23 -80 M-36 -71 L-32 -77',red,1.35);
  }
  function mantle(g, drift) {
    g.save(); g.translate(-8,-132); g.rotate(drift*rad);
    // Three undercut folds share a shoulder pin. Pierced gills follow the seam.
    cut(g,'M8 1 Q-2 -5 -10 4 C-18 12 -20 24 -24 35 Q-31 51 -45 57 Q-34 58 -25 54 Q-30 62 -40 67 C-23 67 -10 58 -4 49 L-7 59 Q5 51 8 40 L11 12 Z M-22 44 Q-18 37 -16 27 Q-15 37 -22 44 Z M-29 52 Q-23 47 -21 43 Q-22 49 -29 52 Z M-17 49 Q-11 41 -10 35 Q-9 43 -17 49 Z M-19 56 Q-10 51 -7 45 Q-9 53 -19 56 Z',shade,ink,1.6);
    cut(g,'M7 3 Q1 -1 -6 3 Q-15 9 -17 22 L-14 20 L-22 37 Q-15 35 -11 32 L-14 39 Q-5 36 1 29 L10 10 Z M-9 15 Q-9 10 -4 8 Q-4 13 -9 15 Z M-12 24 Q-11 18 -8 17 Q-8 20 -12 24 Z',red);
    stitch(g,'M-35 61 Q-23 59 -13 48 M-26 59 Q-19 55 -14 50 M-12 35 Q-7 33 -1 27',horn,1.35);
    cut(g,'M-10 14 Q-8 7 -1 6 Q3 5 4 8 Q-1 7 -4 12 Q-6 16 -10 17 Z',horn,null);
    g.restore();
  }
  function torso(g) {
    cut(g,'M-7 -135 Q-17 -132 -20 -119 L-20 -103 L-17 -103 L-19 -92 Q-18 -83 -13 -76 L9 -72 L16 -77 L14 -93 Q20 -106 14 -119 L6 -131 Z',red);
    cut(g,'M-7 -138 L4 -138 L13 -121 Q14 -111 10 -97 L5 -84 L2 -91 Q6 -110 3 -120 Z',horn);
    cut(g,'M-6 -133 Q-3 -123 8 -117 L15 -114 L13 -107 Q0 -112 -9 -123 L-13 -130 Z',ivory,ink,1.2);
    cut(g,'M-9 -137 Q-19 -134 -22 -122 L-23 -114 L-19 -113 L-25 -104 L-19 -105 L-25 -96 L-17 -98 L-22 -90 L-13 -94 Q-8 -103 -3 -114 L3 -128 Z',jade);
    stitch(g,'M-18 -123 Q-17 -128 -13 -129 Q-8 -131 -9 -126 Q-10 -123 -14 -123 Q-14 -118 -18 -116 M-18 -110 L-12 -116 M-18 -105 L-12 -111 M-17 -100 L-13 -105',horn,1.4);
    stitch(g,'M-3 -126 Q1 -108 -6 -92 M2 -130 Q9 -118 7 -109',ink,1.6);
    stitch(g,'M-10 -89 Q-8 -99 -2 -101 Q2 -101 1 -98 Q-2 -97 -3 -98 M-10 -92 L-8 -94 M-6 -89 L-4 -93',horn,1.25);
    cut(g,'M-16 -86 Q0 -84 13 -91 L13 -81 Q-5 -73 -15 -78 Z',shade);
    cut(g,'M-16 -86 Q-1 -85 13 -90 L13 -87 Q0 -81 -15 -82 Z',vermilion,null);
    cut(g,'M3 -85 L9 -87 L10 -81 L3 -79 Z M5 -84 L7 -85 L8 -82 L5 -81 Z',horn,null);
  }
  function head(g, tilt) {
    g.save(); g.translate(-2,-133); g.rotate(tilt*rad);
    // Exposed throat and hooked profile are two leather cuts, not a circular face.
    cut(g,'M-3 -14 L7 -13 L9 0 L3 6 L-7 -1 Z',horn);
    cut(g,'M-12 -32 Q-12 -45 0 -47 Q8 -48 14 -42 Q16 -38 15 -32 L17 -28 L16 -27 L22 -22 Q23 -20 17 -20 L17 -17 L14 -16 L16 -15 L15 -12 Q10 -9 4 -11 L-4 -16 L-9 -20 Z',ivory,ink,1.8);
    cut(g,'M-11 -30 Q-18 -28 -21 -20 Q-19 -32 -14 -36 Q-20 -32 -22 -27 Q-19 -42 -8 -48 Q-3 -55 7 -51 Q17 -51 20 -41 Q14 -43 12 -39 Q9 -34 4 -32 L5 -36 Q-1 -30 -6 -28 L-8 -23 L-12 -18 L-9 -27 L-14 -21 Z',ink);
    cut(g,'M-11 -47 Q-18 -48 -18 -54 Q-17 -59 -12 -59 Q-7 -60 -3 -55 L0 -51 Z',shade);
    stitch(g,'M-16 -55 Q-13 -59 -8 -55 M-15 -51 Q-10 -55 -6 -53',horn,1.1);
    cut(g,'M-14 -49 L-6 -54 L-3 -51 L-11 -47 Z',vermilion,null);
    cut(g,'M-20 -51 L5 -55 L7 -54 L3 -52 L-21 -48 L-24 -49 L-24 -50 Z',horn,ink,1);
    stitch(g,'M-13 -42 Q-6 -49 6 -47 M-12 -38 Q-5 -45 2 -44',lightJade,1);
    cut(g,'M-2 -32 Q7 -36 16 -34 L16 -32 L11 -31 L14 -30 Q7 -27 3 -28 L9 -31 Z',ink,null);
    cut(g,'M3 -28 Q10 -31 14 -30 Q10 -27 5 -26 Z',horn,null);
    stitch(g,'M5 -28 Q9 -29 14 -30 M0 -24 Q4 -25 7 -26 M15 -17 L11 -17',ink,1.05);
    cut(g,'M-4 -29 Q-9 -31 -9 -27 Q-9 -22 -4 -22 L-2 -25',horn);
    stitch(g,'M-7 -26 Q-5 -28 -4 -26',red,1.05); g.restore();
  }

  function nearArm(g, upper, lower) {
    g.save(); g.translate(5,-123); g.rotate(upper*rad);
    cut(g,'M-5 -7 Q2 -11 13 -6 Q26 -4 33 -5 L39 11 L34 10 L37 23 Q30 18 24 18 L19 20 Q17 16 11 15 Q3 14 -3 7 Z M9 -2 Q13 -4 20 -1 Q15 1 9 -2 Z M16 4 Q21 1 26 3 Q23 6 16 4 Z M18 11 Q20 7 27 7 Q24 11 18 11 Z',jade);
    cut(g,'M25 -5 L32 -6 L39 11 L34 9 L35 13 L29 10 Z',horn);
    stitch(g,'M-2 4 Q6 10 13 8 Q18 6 22 7 M3 -4 Q4 -6 7 -5 M16 14 Q22 11 27 12 M25 15 Q29 13 32 15',lightJade,1.5); pin(g,0,0);
    g.translate(30,0); g.rotate((lower-upper)*rad);
    cut(g,'M-4 -4 Q5 -7 11 -4 L24 -3 L23 3 L11 5 L2 6 L-3 4 Z',red);
    cut(g,'M3 -5 L7 -5 L10 5 L6 5 Z M19 -4 L24 -4 L25 3 L20 4 Z',horn,ink,1.1);
    stitch(g,'M11 -3 L14 2 M14 -3 L17 1',horn,1.35); pin(g,0,0,1.75);
    cut(g,'M24 -3 Q28 -3 30 -5 L40 -9 Q43 -10 42 -8 L34 -3 L42 -5 Q45 -5 42 -3 L33 1 L33 3 L31 4 L27 3 L24 3 Z',ivory,ink,1.3);
    g.restore();
  }
  // Knotted scarf tails use different pivots and lag the front arm on release.
  function ribbons(g, wind, tilt) {
    g.save(); g.translate(-2,-133); g.rotate(tilt*rad); g.translate(-11,-49); g.rotate(wind*rad);
    cut(g,'M1 0 C-6 -1 -7 4 -13 4 Q-20 3 -26 8 Q-23 3 -20 2 C-29 2 -32 5 -39 7 Q-34 2 -30 0 Q-24 -3 -17 -2 Q-11 0 -7 -2 Q-3 -4 1 -3 Z',red,ink,.9);
    cut(g,'M0 0 Q-7 2 -11 7 Q-13 10 -20 11 Q-15 7 -15 4 Q-9 -3 -2 -2 Z',vermilion,ink,.8);
    g.restore();
  }
  const frames = [
    // Time, trunk angle, upper and lower arm angles, coat, ribbon, head.
    [0,0,58,-43,-4,3,-3], [.22,-10,81,-91,0,-7,-9],
    [.35,-12,89,-107,5,-9,-8], [.47,14,-13,-13,14,12,3],
    [.58,11,-7,-8,18,17,2], [.78,3,24,-29,8,7,-2], [1,0,58,-43,-4,3,-3]
  ];
  function sample(t) {
    const k=frames.findIndex(f=>f[0]>=t);
    if(k<=0)return frames[k<0?frames.length-1:0];
    const a=frames[k-1], b=frames[k], p=(t-a[0])/(b[0]-a[0]), u=p*p*(3-2*p);
    return a.map((v,i)=>v+(b[i]-v)*u);
  }
  function rotate(x,y,angle) {
    const c=Math.cos(angle*rad), s=Math.sin(angle*rad);
    return {x:x*c-y*s,y:x*s+y*c};
  }
  function draw(g,x,y,{time=0,cast=-1,hit=0,defeated=false}={}) {
    const active=cast>=0&&cast<=1, idle=Math.sin(time*2.7);
    const [,tr,up,lo,coat,scarf,look]=active?sample(cast):frames[0];
    const down=Number(defeated)||0;
    const lean=tr+.8*idle-14*hit+36*down, upper=up+2.3*idle+15*hit+18*down, lower=lo+3*idle-23*hit+72*down;
    g.save(); g.translate(x,y); g.scale(scale,scale); g.lineCap='round'; g.lineJoin='round';
    legs(g,hit); skirt(g,coat+1.4*idle+7*hit); frontApron(g);
    g.translate(0,-76); g.rotate(lean*rad); g.translate(0,76);
    ribbons(g,scarf+2.8*Math.sin(time*3.5),look); mantle(g,coat*.65+1.7*idle); backArm(g); torso(g);
    waistBottle(g,-lean*.72+2*Math.sin(time*2.1)); head(g,look+2*hit);
    nearArm(g,upper,lower); g.restore();
    const elbow=rotate(30,0,upper), hand=rotate(42,-7,lower);
    const local=rotate(5+elbow.x+hand.x,-123+76+elbow.y+hand.y,lean);
    return {x:x+scale*local.x,y:y+scale*(local.y-76)};
  }
  window.ShadowHero={draw};
})();
