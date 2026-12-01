/* Shen Hui's shadow figure. Each coloured leather plate is cut in local joint space. */
(() => {
  'use strict';

  const ink = '#26212a', shade = '#37303b', jade = '#2c6866', lightJade = '#6c9b82';
  const red = '#a34436', vermilion = '#dc6845', horn = '#efbd7c', ivory = '#fae2ab';
  const scale = 0.70, rad = Math.PI / 180;
  const shapes = new Map();
  function cut(g, outline, fill, edge = ink, width = 1.12) {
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
    cut(g,'M7 3 Q1 -1 -6 3 Q-16 8 -21 20 Q-23 27 -30 32 Q-25 33 -20 30 Q-25 41 -36 47 Q-27 50 -20 46 Q-23 52 -30 57 C-14 53 -1 40 3 29 L10 10 Z M-22 39 Q-19 35 -15.5 34 Q-16.4 37 -22 39 Z M-26 46 Q-22 43 -19 42 Q-21.8 45.8 -26 46 Z',red,ink,1);
    cut(g,'M-29 47 Q-21 44 -15 36 Q-12 32 -11 28 C-14 26 -17 27 -20 30 Q-22.5 33 -22.5 30 C-22 26 -18 22 -14 21.5 Q-11 18.4 -8.3 21.5 Q-4.8 21.4 -4 25.2 Q-7 24 -9 26.4 Q-10.7 32 -15.1 37.6 Q-19.4 43 -23.7 45.8 Z',horn,null);
    stitch(g,'M-19.2 27.1 Q-16.8 23.8 -13.3 23.7 M-11 23.3 Q-10.1 22.5 -9 23.2 M-22 46.8 Q-18.8 45.3 -16.7 42.7',red,.8);
    stitch(g,'M-35 61 Q-23 59 -13 48 M-26 59 Q-19 55 -14 50 M-12 35 Q-7 33 -1 27',horn,1.35);
    cut(g,'M-10 14 Q-8 7 -1 6 Q3 5 4 8 Q-1 7 -4 12 Q-6 16 -10 17 Z',horn,null);
    g.restore();
  }
  function torso(g) {
    cut(g,'M-7 -135 Q-17 -132 -20 -119 L-20 -103 L-17 -103 L-19 -92 Q-18 -83 -13 -76 L9 -72 L16 -77 L14 -93 Q20 -106 14 -119 L6 -131 Z',red);
    cut(g,'M-7 -138 L4 -138 L13 -121 Q14 -111 10 -97 L5 -84 L2 -91 Q6 -110 3 -120 Z',horn);
    cut(g,'M-6 -133 Q-3 -123 8 -117 L15 -114 L13 -107 Q0 -112 -9 -123 L-13 -130 Z',ivory,ink,1.2);
    cut(g,'M-9 -137 C-16 -136 -21 -131 -22 -125 Q-22 -118 -25 -114 L-21 -115 C-21 -109 -24 -104 -28 -101 Q-23 -101 -20 -104 Q-21 -96 -25 -92 Q-17 -93 -13 -97 Q-6 -107 -3 -116 L3 -128 Z',jade,ink,1.05);
    cut(g,'M-23 -105 Q-17 -110 -14.5 -117 Q-13.1 -120 -13.3 -122.3 C-17 -122.4 -19.5 -121.3 -20.4 -119.6 Q-20.8 -125 -16.8 -127.8 Q-13 -131.6 -9.2 -130.1 Q-6 -131.2 -4.6 -127.8 Q-4.1 -125.1 -6.1 -124.1 Q-6.8 -126.5 -9.3 -125.4 L-11.5 -123.6 Q-10.9 -119.3 -14.6 -113.8 Q-18.1 -108.1 -23 -105 Z',horn,null);
    stitch(g,'M-18.3 -124.1 Q-15.5 -127.5 -12.7 -127.4 M-10.9 -128.1 Q-9.3 -128.7 -8.5 -127.7',jade,.8);
    stitch(g,'M-20 -99 Q-17 -103 -15 -107 M-17.2 -99.3 Q-12 -104 -11 -108',lightJade,1.05);
    stitch(g,'M-3 -126 Q1 -108 -6 -92 M2 -130 Q9 -118 7 -109',ink,1.6);
    stitch(g,'M-10 -89 Q-8 -99 -2 -101 Q2 -101 1 -98 Q-2 -97 -3 -98 M-10 -92 L-8 -94 M-6 -89 L-4 -93',horn,1.25);
    cut(g,'M-16 -86 Q0 -84 13 -91 L13 -81 Q-5 -73 -15 -78 Z',shade);
    cut(g,'M-16 -86 Q-1 -85 13 -90 L13 -87 Q0 -81 -15 -82 Z',vermilion,null);
    cut(g,'M3 -85 L9 -87 L10 -81 L3 -79 Z M5 -84 L7 -85 L8 -82 L5 -81 Z',horn,null);
  }
  function head(g, tilt) {
    g.save(); g.translate(-2,-133); g.rotate(tilt*rad);
    cut(g,'M-5 -19 L5 -18 L9 0 L3 5 L-6 1 Z',horn,ink,1.1);
    // Long hair falls behind the nape from a single gathered knot.
    cut(g,'M-9 -52 C-23 -46 -23 -36 -20 -27 C-17 -17 -18 -5 -26 2 C-21 1 -16 -3 -14 -9 C-15 -2 -18 5 -23 10 Q-13 7 -9 -4 Q-8 -8 -8 -13 Q-5 -6 -10 4 Q-3 0 -3 -12 C-3 -24 -11 -36 -3 -48 Z M-17 -40 C-20 -33 -16 -28 -16 -24 Q-15 -30 -17 -33 Q-18 -36 -17 -40 Z',ink,null);
    stitch(g,'M-18 -42 C-23 -32 -13 -25 -17 -13 M-13 -30 C-9 -21 -10 -11 -14 -6',lightJade,.8);
    cut(g,'M-10 -38 C-9 -48 2 -51 10 -46 Q13 -45 13 -39 Q13 -34 16 -32 L17 -31 L15.5 -29 Q16 -25 21.5 -20.5 Q23 -18.9 20.5 -18.1 L17 -18.6 L16 -16.1 L18 -14.8 L15.6 -13.5 L17 -12.2 L15.3 -11.4 L15.2 -9.1 Q14 -7.5 10.5 -8.1 Q3 -10.2 -4 -17.4 L-10 -21.5 Z',ivory,ink,1.35);
    // The transparent wedge along the zygoma and the double lip are cut only once.
    cut(g,'M-4 -24 Q1 -25 7 -26 Q9 -26 12 -24 Q5 -24 1 -20 L-1 -17 Q0 -21 -4 -24 Z',horn,null);
    stitch(g,'M1 -20.8 Q4 -24 8.8 -24 M16 -21.4 Q16.8 -19.1 19.2 -19.7 M12.1 -10.1 L14.2 -9.6',red,.82);
    cut(g,'M11.3 -15.7 Q15.5 -15.9 17.8 -14.7 Q16.1 -14 15 -13.65 Q13.5 -13.85 11.3 -15.7 Z',red,null);
    cut(g,'M-.5 -33 C4 -35.8 8 -36.6 12 -35.3 L15.1 -34.4 L14 -33 Q9.8 -34.3 5.4 -33.9 L1 -32.45 Z',ink,null);
    cut(g,'M.4 -30.8 Q5.6 -31.2 8.8 -32.1 Q12.2 -32.7 15.35 -30.4 Q12.6 -30.2 11.7 -29 Q8.6 -26.4 5.7 -28.25 Z',ink,null);
    cut(g,'M4.4 -30 Q8.7 -31.3 11.6 -31 Q13 -30.8 13.8 -30.35 Q9.2 -27.4 7 -28.6 Z',ivory,null);
    cut(g,'M10.3 -31.2 Q12.2 -31.8 12.7 -30.5 Q12.4 -28.8 10.6 -28.8 Q9.5 -29.8 10.3 -31.2 Z',ink,null);
    stitch(g,'M4.4 -27.9 Q7.5 -25.9 10 -27.4',red,.7);
    // Combed hair exposes the temple; the open arcing slots show the lamplight.
    cut(g,'M-15 -27 C-20 -32 -19 -41 -14 -47 Q-10 -52 -2 -52 Q6 -53 10 -50 Q13 -48 13.2 -44 Q9.7 -45.5 6.3 -43 Q.8 -40 -1.7 -34.8 Q-4.3 -30.2 -5 -26 L-5.5 -20 Q-7.6 -21.2 -8 -24 Q-12 -22 -14 -16 Q-14 -20 -13.6 -24 Q-15.2 -22 -16 -19.8 Z M-13 -39 Q-10 -46 -3 -47.5 Q-8 -46 -13 -39 Z M-12 -34 Q-8 -42 -1 -44 Q-6 -41 -12 -34 Z',ink,null);
    stitch(g,'M-15 -42 Q-12 -48 -5 -49.5 M-11 -32 Q-8 -39 -1 -41.7',lightJade,.7);
    cut(g,'M-6.6 -26 Q-10 -29.8 -10.9 -26.3 Q-12 -22.8 -7.6 -20.1 Q-5.8 -19.7 -5.5 -22.2 Z',horn,ink,.8);
    stitch(g,'M-9.6 -25.6 Q-7 -27.4 -7.8 -23.3',red,1);
    cut(g,'M-14 -49 Q-18 -50 -17.6 -54.6 Q-18.7 -57.8 -15.7 -61 Q-12.7 -63 -8.3 -61.2 Q-4.6 -61.5 -2.7 -58 Q-.3 -55.1 -2 -51 L-5 -49 Z',ink,null);
    stitch(g,'M-16 -56.8 Q-14.2 -61 -10.6 -60.4 M-15.4 -53.7 Q-13.2 -59 -8.1 -58.8 M-13.5 -52 Q-11.8 -56.4 -6.5 -57.5 M-10 -51.6 Q-7.6 -54.6 -4.1 -55.1',horn,.85);
    cut(g,'M-16.6 -51.1 Q-9.8 -54.5 -2 -53.2 L-1 -50.3 Q-7.6 -51.6 -15.5 -47.6 Z',vermilion,ink,.7);
    cut(g,'M-23.8 -54.4 Q-23.5 -56 -21.7 -55.8 L1.8 -53.6 L6.5 -51.7 L2.6 -51.8 L-21.7 -53 Z',horn,ink,.8);
    g.restore();
  }

  function nearArm(g, upper, lower) {
    g.save(); g.translate(5,-123); g.rotate(upper*rad);
    cut(g,'M-5 -7 Q2 -11 13 -6 Q26 -4 33 -5 L39 11 L34 10 L37 23 Q30 18 24 18 L19 20 Q17 16 11 15 Q3 14 -3 7 Z M9 -2 Q13 -4 20 -1 Q15 1 9 -2 Z M16 4 Q21 1 26 3 Q23 6 16 4 Z M18 11 Q20 7 27 7 Q24 11 18 11 Z',jade);
    cut(g,'M25 -5 L32 -6 L39 11 L34 9 L35 13 L29 10 Z',horn);
    stitch(g,'M-2 4 Q6 10 13 8 Q18 6 22 7 M3 -4 Q4 -6 7 -5 M16 14 Q22 11 27 12 M25 15 Q29 13 32 15',lightJade,1.5); pin(g,0,0);
    g.translate(30,0); g.rotate((lower-upper)*rad);
    cut(g,'M-4 -4 Q5 -7 11 -4 L24 -3 L23 3 L11 5 L2 6 L-3 4 Z',red);
    cut(g,'M3 -5 L5.6 -5.2 L8 5 L5.8 5 Z M20 -3.6 L23.7 -3.9 L25 3 L21.4 3.6 Z',horn,ink,.8);
    cut(g,'M7.1 3.1 Q10.8 1.9 13.2 -.7 Q12.9 -3.5 15.5 -3.7 Q16.7 -4 17.4 -3 Q18.9 -3.3 19.4 -1.8 Q16.1 -2.1 14.8 -.4 Q11.7 2.4 7.1 3.1 Z M11 -.2 Q8.8 -.1 8 -2.7 Q10.5 -3.4 11 -.2 Z M13.5 1.7 Q16 -.3 18.6 1.3 Q16.5 3.1 13.5 1.7 Z',horn,null); pin(g,0,0,1.75);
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
