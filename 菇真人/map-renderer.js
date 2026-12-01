(() => {
  'use strict';

  const D = window.GzrData;
  const S = window.GzrSystems;
  const TERRAIN_SCALE = 0.55;
  const TAU = Math.PI * 2;
  const INK = '#111510';
  const GOLD = '#c4a56b';
  const PAPER = '#e2d5b8';
  const regions = new Map(D.REGIONS.map(r => [r.id, r]));
  const colors = { righteous_town: '#93c7a2', black_market: '#b58acb', auction_hub: '#d7b26d', stele: '#9cc9b0', expedition: '#91b4ca', boss: '#d5756c' };
  const ripples = [];
  const tracks = new WeakMap();
  const furniture = new WeakMap();
  const ART_CACHE = Object.create(null);
  const LANDMARK_CELLS = { righteous_town: 0, black_market: 1, auction_hub: 2, stele: 3, expedition: 4, boss: 5 };
  const WILD_BY_PATH = { rot: 'wild_rot_toad', blood: 'wild_blood_bat', bone: 'wild_bone_wolf', thunder: 'wild_volt_mantis', illusion: 'wild_abyss_wraith', meta: 'wild_abyss_wraith' };
  let terrainCanvas;
  let atlasRoutes;

  function getArt(key, ext = 'jpg') {
    if (!key) return null;
    let img = ART_CACHE[key];
    if (!img && typeof Image !== 'undefined') {
      img = new Image();
      img.src = (window.GzrAssets && window.GzrAssets[key]) || `assets/${key}.${ext}`;
      ART_CACHE[key] = img;
    }
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function mapMiniature(g, image, columns, rows, cell, size, bottom) {
    const sw=image.naturalWidth/columns, sh=image.naturalHeight/rows;
    g.drawImage(image, cell%columns*sw, Math.floor(cell/columns)*sh, sw, sh,
      -size/2, bottom-size, size, size);
  }

  function tokenPortrait(g, x, y, r, img, ringCol, isHero, t = 0, moving = false, dirX = 0) {
    const bounce = moving ? -Math.abs(Math.sin(t * 14)) * 4.5 : Math.sin(t * 2.2 + x * 0.02) * 1.6;
    const breath = 1 + Math.sin(t * 2.8 + x * 0.01) * 0.032;
    const tilt = moving ? (dirX || 0) * 0.14 : Math.sin(t * 1.4 + y * 0.01) * 0.025;
    g.save(); g.translate(x, y);
    oval(g, 0, r * .72, r * (moving ? .82 : .94), r * .32, '#080c09b8');
    if (isHero) wash(g, 0, bounce, r * 1.85, r * 1.85, ringCol + '55');
    g.save();
    g.translate(0, bounce);
    g.rotate(tilt);
    g.scale(breath, 2 - breath);
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.closePath();
    g.fillStyle = '#151a15'; g.fill();
    g.save(); g.clip();
    const s = r * 2.1;
    g.drawImage(img, -s / 2, -s / 2, s, s);
    g.restore();
    g.lineWidth = isHero ? 2.4 : 1.7;
    g.strokeStyle = isHero ? GOLD : ringCol;
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    if (isHero) {
      g.lineWidth = 1.1; g.strokeStyle = ringCol;
      g.beginPath(); g.arc(0, 0, r + 3.2, 0, TAU); g.stroke();
    }
    g.restore();
    if (isHero) {
      for (let i = 0; i < 3; i++) {
        const a = t * 2.1 + i * (TAU / 3);
        const fx = Math.cos(a) * (r + 7.5), fy = bounce + Math.sin(a) * (r + 4.5) * 0.68;
        oval(g, fx, fy, 1.9, 1.9, i === 0 ? GOLD : ringCol);
      }
    }
    g.restore();
  }

  function skyFlocks(g, camera, W, H, z, t) {
    g.save();
    g.strokeStyle = '#1b201b'; g.lineWidth = 1.6; g.globalAlpha = 0.45;
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 780 + t * (26 + i * 5)) % D.MAP_W);
      const by = 220 + i * 410 + Math.sin(t * 0.5 + i) * 38;
      if (Math.abs(bx - camera.x) > W / z || Math.abs(by - camera.y) > H / z) continue;
      for (let b = 0; b < 3; b++) {
        const ox = bx - b * 14, oy = by + (b === 1 ? -7 : b === 2 ? 8 : 0);
        const flap = Math.sin(t * 9.5 + i * 2 + b * 1.1) * 4.5;
        g.beginPath();
        g.moveTo(ox - 6, oy + flap);
        g.quadraticCurveTo(ox - 2, oy - 3, ox, oy);
        g.quadraticCurveTo(ox + 2, oy - 3, ox + 6, oy + flap);
        g.stroke();
      }
    }
    g.restore();
  }

  function seeded(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function pen(g, points, fill, stroke, width = 1) {
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]);
    if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }

  function oval(g, x, y, rx, ry, fill, stroke, width = 1, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(); }
  }

  function wash(g, x, y, rx, ry, color) {
    g.save();
    g.translate(x, y); g.scale(rx, ry);
    const ink = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    ink.addColorStop(0, color); ink.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ink; g.fillRect(-1, -1, 2, 2);
    g.restore();
  }

  // 每座山的阴面从同一条峰脊生长，皴纹随坡势转折。
  function mountain(g, x, y, w, h, pale, rand) {
    g.save(); g.translate(x, y); g.scale(w, h);
    const crest = [[-1, .17], [-.78, -.08], [-.64, -.05], [-.45, -.45], [-.32, -.39], [-.14, -.83], [.03, -1], [.15, -.89], [.22, -.57], [.39, -.63], [.61, -.19], [.8, -.1], [1, .12]];
    pen(g, [...crest, [.56, .24], [-.48, .29]], '#252923');
    pen(g, [[.03,-1],[.15,-.89],[.22,-.57],[.39,-.63],[.61,-.19],[1,.12],[.32,.19],[.09,-.16],[.16,-.47]], '#101511');
    pen(g, crest, null, pale + '79', 1.5 / h);
    for (let i = 1; i < crest.length - 1; i++) {
      const [a, b] = crest[i];
      for (let j = 0; j < 3; j++) {
        const u = a + rand() * .08, v = b + rand() * .12;
        const len = (.13 + rand() * .37) * (1 - Math.abs(a) * .5);
        pen(g, [[u,v],[u-.024,v+len*.34],[u-.01,v+len*.59],[u-.085,v+len]], null, j === 0 ? pale + '47' : '#080d0a89', (1.3 + rand() * 2) / h);
      }
    }
    g.restore();
    wash(g, x - w * .15, y + h * .24, w * 1.12, h * .25, pale + '1c');
  }

  function pine(g, x, y, size, col) {
    g.save(); g.translate(x, y); g.scale(size, size);
    pen(g, [[-4,3],[1,-9],[-1,-23],[3,-40],[5,-42],[2,-22],[5,-9],[2,1],[9,4]], '#101511');
    pen(g, [[0,0],[2,-10],[0,-21],[4,-39]], null, col, 1.1);
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? 1 : -1, height = -10 - 5 * i, reach = (17 - i * 1.7) * side;
      pen(g, [[2,height],[reach*.45,height-5],[reach*.83,height-4],[reach,height-11]], null, '#0f140f', 2.7);
      pen(g, [[reach*.58,height-5],[reach*.67,height-12],[reach*.56,height-15]], null, col, 1);
    }
    g.restore();
  }

  function district(g, reg, rand) {
    const abyss = regions.get('mother_abyss');
    for (let i = 0; i < 70; i++) {
      const x = reg.center.x + (rand() - .5) * 1650, y = reg.center.y + (rand() - .5) * 1030;
      if (Math.hypot(x - abyss.center.x, y - abyss.center.y) < abyss.radius + 55) continue;
      const scale = .58 + rand() * 1.25;
      g.save(); g.translate(x,y); g.scale(scale,scale);
      if (reg.path === 'rot') {
        const w = 15 + rand() * 70;
        oval(g,0,0,w,w*.22,'#12251fc4','#789a793c',1.7,-.09);
        pen(g,[[-w*.9,5],[-w*.5,3],[-w*.2,4]],null,'#b3bd8a65',1.4);
        for (let j=0;j<7;j++) {
          const u = -w*.6 + rand()*w*.6, v = -3 + rand()*4;
          pen(g,[[u-2,v],[u,v-8],[u+rand()*5-5,v-13-rand()*8]],null,'#71816a90',1.5);
        }
        if (i % 4 === 0) pine(g,w*.8,-6,.9,'#72837170');
      } else if (reg.path === 'bone') {
        if (i % 3 === 0) mountain(g,0,0,42,30,'#c1b9a4',rand);
        pine(g,-14,6,1.3,'#b1ad978d'); pine(g,8,0,.74,'#a9a38c84');
        if (i % 4 === 0) {
          pen(g, [[4,6],[17,3],[34,7]],null,'#b4aa9185',2);
          for(let j=0;j<5;j++) pen(g,[[8+j*4,5],[6+j*4,-2],[9+j*4,-5]],null,'#c6bca37f',1.5);
        }
      } else if (reg.path === 'blood') {
        pen(g,[[-47,4],[-23,1],[-13,-6],[2,-3],[12,3],[35,0],[48,3]],null,'#0e1010b8',3);
        pen(g,[[-13,-6],[-17,-17],[-34,-21]],null,'#b876673f',1.6);
        if (i % 3 === 0) {
          oval(g,0,0,22,8,'#241416','#995e504b',2);
          oval(g,1,0,13,4,'#110e0e','#b4545144');
          for(let j=0;j<3;j++) { const u=14+j*5; pen(g,[[u,4],[u-2,-6],[u+1,-11-j*2],[u+4,-3],[u+3,4]],'#6d5650','#ad8b746c'); }
        }
      } else {
        mountain(g,0,0,42+rand()*42,38+rand()*34,'#788297',rand);
        pen(g,[[0,-43],[-6,-30],[2,-32],[-6,-17],[-3,-17],[-13,-6]],null,'#a99cdd95',1.7);
        pen(g,[[-6,-17],[-18,-19],[-23,-13]],null,'#7f89b46a');
      }
      g.restore();
    }
  }

  function abyssBasin(g, reg) {
    const {x,y} = reg.center, r = reg.radius;
    wash(g,x,y,r*1.16,r*1.1,'#69517888');
    for (let k=0;k<3;k++) {
      const points=[];
      for (let i=0;i<=500;i++) {
        const t=i/500, a=t*TAU*4.1+k*.09;
        const radius=r*(.06+t*.9)*(1+.034*Math.sin(5*a)+.018*Math.sin(11*a));
        points.push([x+Math.cos(a)*radius,y+Math.sin(a)*radius*.91+k*3]);
      }
      pen(g,points,null,['#101311','#81778580','#bca2d148'][k],[14,4,1.6][k]);
    }
    for(let i=0;i<38;i++) {
      const a=i*2.39996, r0=r*(.28+(i%7)*.094), u=x+Math.cos(a)*r0, v=y+Math.sin(a)*r0*.91;
      pen(g,[[u-5,v+7],[u,v],[u+2,v-8]],null,'#bca3c47c',2);
      oval(g,u+1,v-8,7+i%6,3+i%3,'#3c313f','#b5a0bc8a',1.3,-.23);
    }
    wash(g,x-90,y+68,280,43,'#a38daf33');
  }

  // 以可交互的地标为两端，在底图上单独绘制山路，缩放和位移均与地图一致。
  function makeRouteLayer() {
    const layer = document.createElement('canvas');
    layer.width = Math.round(D.MAP_W * TERRAIN_SCALE);
    layer.height = Math.round(D.MAP_H * TERRAIN_SCALE);
    const g = layer.getContext('2d'), rand = seeded(21558);
    g.scale(layer.width / D.MAP_W, layer.height / D.MAP_H);
    g.lineCap = 'round';
    const connect=(a,b) => {
      const dx=b.x-a.x, dy=b.y-a.y, bend=(rand()-.5)*.45;
      g.beginPath(); g.moveTo(a.x,a.y);
      g.bezierCurveTo(a.x+dx*.33-dy*bend, a.y+dy*.33+dx*bend,
        a.x+dx*.68+dy*bend*.65, a.y+dy*.68-dx*bend*.65, b.x,b.y);
      g.setLineDash([]); g.strokeStyle='#f8ecd5a6'; g.lineWidth=4; g.stroke();
      g.setLineDash([7,6]); g.strokeStyle='#794735a3'; g.lineWidth=1.8; g.stroke();
    };
    const central=D.LANDMARKS.filter(l=>l.region==='mother_abyss');
    for(const reg of D.REGIONS) {
      const group=D.LANDMARKS.filter(l=>l.region===reg.id).sort((a,b)=>Math.atan2(a.y-reg.center.y,a.x-reg.center.x)-Math.atan2(b.y-reg.center.y,b.x-reg.center.x));
      if(group.length===2) connect(group[0],group[1]);
      else if(group.length>2) group.forEach((a,i)=>connect(a,group[(i+1)%group.length]));
      if(reg.id!=='mother_abyss' && central.length && group.length) {
        let best=Infinity, pair;
        for(const a of group) for(const b of central) { const distance=Math.hypot(a.x-b.x,a.y-b.y); if(distance<best){best=distance;pair=[a,b];} }
        connect(pair[0],pair[1]);
      }
    }
    return layer;
  }

  function buildTerrain() {
    const c=document.createElement('canvas'), w=D.MAP_W, h=D.MAP_H;
    c.width=Math.round(w*TERRAIN_SCALE); c.height=Math.round(h*TERRAIN_SCALE);
    const g=c.getContext('2d'), rand=seeded(714059);
    g.scale(c.width/w,c.height/h); g.lineJoin='round'; g.lineCap='round';
    g.fillStyle='#191d18'; g.fillRect(0,0,w,h);
    for(const r of D.REGIONS) {
      wash(g,r.center.x,r.center.y,r.radius || 1430,r.radius || 1000,r.tint);
      for(let i=0;i<18;i++) {
        const span=r.radius || 920;
        wash(g,r.center.x+(rand()-.5)*span*1.6,r.center.y+(rand()-.5)*span,span*.48,span*.19,r.accent+'0e');
      }
      if(!r.radius) district(g,r,rand);
    }
    // 两道山系随界障延伸，山脚用连续的横向淡墨岚带收笔。
    for(let band=0;band<2;band++) {
      const n=band?29:39;
      for(let i=0;i<n;i++) {
        const x=band?w/2+Math.sin(i*.55)*83:i*w/(n-1);
        const y=band?i*h/(n-1):h/2+Math.sin(i*.35)*83;
        if(Math.hypot(x-w/2,y-h/2)<405) continue;
        const pale=x>w/2?'#9696a1':'#a7ab98';
        mountain(g,x-36,y-32,95+rand()*92,32+rand()*52,pale,rand);
        mountain(g,x+24,y+19,72+rand()*88,47+rand()*75,pale,rand);
        wash(g,x+15,y+37,170,18,pale+'33');
      }
    }
    abyssBasin(g,regions.get('mother_abyss'));
    for(let i=0;i<24000;i++) {
      const x=rand()*w,y=rand()*h;
      g.fillStyle=i%3?'#d0c7a810':'#00080022'; g.fillRect(x,y,.7+rand()*2.5,.8+rand()*1.5);
      if(i%11===0) pen(g,[[x,y],[x+3,y-.4],[x+6+rand()*7,y+rand()*2]],null,'#cecbb21a',1);
    }
    g.textAlign='center'; g.font='bold 39px KaiTi, STKaiti, SimSun, serif';
    for(const r of D.REGIONS) { g.fillStyle=r.accent+'48'; g.fillText(r.short,r.center.x,r.center.y-(r.radius?110:65)); }
    g.strokeStyle='#b7a37164'; g.lineWidth=2; g.strokeRect(15,15,w-30,h-30);
    return c;
  }

  function roof(g,y,w,h,trim) {
    const outline=[[-w,y-3],[-w*.78,y-1],[-w*.38,y-h*.48],[-3,y-h],[0,y-h-3],[4,y-h],[w*.46,y-h*.4],[w*.82,y-1],[w,y-4],[w-3,y+2],[0,y+5],[-w+3,y+2]];
    pen(g,outline,'#1b211c',trim,1.6);
    for(let i=-2;i<=2;i++) pen(g,[[i*w*.12,y-h*.57],[i*w*.32,y+1]],null,'#9f977766',1);
  }

  function lantern(g,x,y,col,t) {
    pen(g,[[x,y-8],[x,y+6]],null,'#b4a17f',1);
    wash(g,x,y,8,9,col+'44'); oval(g,x,y,2.6,3.8,col,'#27271d',.8);
    oval(g,x-.5,y-1,1,1.4,'#ece1b9');
    pen(g,[[x,y+4],[x+Math.sin(t)*1.4,y+7]],null,col,1);
  }

  function landmark(g,l,col,lit,t) {
    const trim=lit?GOLD:'#858376', light=lit?col:'#7d8076';
    oval(g,0,10,l.radius*.60,6,'#293c352e');
    const lmImg=getArt('atlas_landmarks','png');
    if(lmImg) {
      const size=l.type==='stele'?65:l.type==='boss'?84:92;
      mapMiniature(g,lmImg,3,2,LANDMARK_CELLS[l.type],size,20);
      return;
    }
    if(l.type==='righteous_town' || l.type==='auction_hub') {
      const grand=l.type==='auction_hub';
      pen(g,[[-24,12],[-18,7],[17,7],[25,12],[19,15],[-25,15]],'#34372d',trim,1);
      const levels=grand?3:2;
      for(let k=0;k<levels;k++) {
        const w=(grand?29:23)-k*5, y=2-k*10;
        pen(g,[[-w*.72,y-2],[w*.72,y-2],[w*.72,y+7],[-w*.72,y+7]],'#27291f',trim,1);
        for(let j=-1;j<=1;j++) { g.fillStyle=light+'a7'; g.fillRect(j*w*.38-1.7,y+1,3.4,4); }
        roof(g,y-2,w,k===levels-1?10:6,trim);
      }
      if(!grand) { pen(g,[[-25,11],[-25,-5],[-31,-5]],null,trim,1.5); lantern(g,-30,0,light,t); }
    } else if(l.type==='black_market') {
      for(const x of [-17,17]) {
        pen(g,[[x-4,12],[x-2,-13],[x+3,-13],[x+4,12]],'#33302e',trim,1.3);
        pen(g,[[x-6,13],[x+6,13]],null,trim,2.3);
      }
      roof(g,-14,27,6,trim);
      g.beginPath(); g.moveTo(-14,7); g.quadraticCurveTo(0,-24,14,7); g.strokeStyle=light; g.lineWidth=2; g.stroke();
      lantern(g,-23,-5,light,t); lantern(g,23,-5,light,t+.8);
    } else if(l.type==='stele') {
      pen(g,[[-16,12],[-11,7],[10,6],[16,12],[10,15],[-15,15]],'#4b4d42',trim,1);
      pen(g,[[-10,7],[-12,-18],[-5,-25],[6,-23],[11,-15],[9,7]],'#434a40','#b9b6a1',1.5);
      pen(g,[[-7,-22],[-4,-12],[-8,-6],[-3,5]],null,INK,2.2);
      pen(g,[[5,-17],[0,-12],[5,-10],[1,-5],[6,-3],[0,2]],null,light,1.8);
    } else if(l.type==='expedition') {
      pen(g,[[-24,11],[-22,-3],[-12,-14],[-5,-13],[2,-22],[15,-14],[24,0],[22,12]],'#3a403b','#888d80',1.5);
      oval(g,0,1,15,12,'#0a100e',light+'a8',1.7,-.25);
      const spiral=[];
      for(let j=0;j<=48;j++){const a=j*.18+t*.15,r=1+j*.23;spiral.push([Math.cos(a)*r,2+Math.sin(a)*r*.7]);}
      pen(g,spiral,null,light,1.5);
    } else if(l.type==='boss') {
      const pulse=1.7*Math.sin(t*2);
      oval(g,0,0,26+pulse,21+pulse,null,light+'99',1.3);
      oval(g,0,0,30,25,null,trim+'99',1);
      pen(g,[[-19,-12],[-13,-5],[-14,-21],[-6,-12],[0,-25],[5,-12],[15,-21],[12,-5],[20,-12],[14,1],[7,5],[3,14],[-2,17],[-7,7],[-14,2]],'#312020',light,1.8);
      pen(g,[[-11,-3],[-3,0],[-6,2]],trim); pen(g,[[11,-3],[3,0],[6,2]],trim);
      pen(g,[[0,-14],[2,-7],[-1,-3],[1,9]],null,trim,1.3);
    }
  }

  function mushroom(g,x,y,size,col) {
    g.save(); g.translate(x,y); g.scale(size,size);
    pen(g,[[-2,7],[-1,0],[1,-2],[2,5],[5,8]],'#c2ba9d',INK,1);
    pen(g,[[-8,0],[-6,-4],[-2,-7],[3,-6],[8,-2],[9,0],[3,2],[-3,2]],'#435044',col,1.4);
    for(const k of [-5,-2,3,6]) pen(g,[[0,1],[k,0]],null,col,1);
    g.restore();
  }

  function figure(g,col,hero) {
    pen(g,[[-12,13],[-8,3],[-7,-5],[-2,-10],[5,-9],[10,-3],[9,4],[14,13],[6,10],[2,15],[-2,10],[-7,14]],'#252a24',hero?PAPER:col,1.4);
    pen(g,[[-4,-8],[-5,-14],[-1,-18],[5,-16],[7,-10],[4,-6]],'#a8a48d',INK,1.4);
    pen(g,[[-6,-12],[-7,-17],[-3,-20],[3,-19],[7,-15],[2,-15],[-2,-11]],'#141814');
    pen(g,[[-8,-3],[4,2],[-4,10]],null,col,1.6);
    pen(g,[[7,7],[15,-10]],null,'#bda77a',1.5);
    oval(g,8,1,2.4,3.1,col);
  }

  function beast(g,col,t) {
    const step=Math.sin(t)*2;
    pen(g,[[-16,0],[-23,-9],[-16,-7],[-9,-4],[-5,-9],[4,-7],[9,-5],[13,-13],[14,-6],[19,-8],[17,-1],[21,2],[15,5],[9,3],[8+step,11],[5+step,10],[4,4],[-6,4],[-12-step,11],[-15-step,10],[-10,2]],'#262b25',col,1.5);
    pen(g,[[-9,-4],[-5,-11],[-2,-6],[1,-12],[4,-7]],null,'#aca48e',1.4);
    oval(g,15,-2,1.5,1,col);
  }

  function cart(g,t) {
    const col='#cfaf70';
    for(const x of [-9,9]) { oval(g,x,8,4.4,4.4,INK,col,1.5); pen(g,[[x-3,8],[x+3,8]],null,col); }
    pen(g,[[-16,0],[-10,-8],[8,-8],[15,-1],[12,5],[-14,5]],'#423c2b',col,1.5);
    pen(g,[[-9,-7],[-6,-3],[-6,3],[6,3],[7,-6]],null,'#9b8e73',1.2);
    pen(g,[[12,4],[23,0]],null,col,2);
    pen(g,[[-12,2],[-13,-21]],null,PAPER,1.5);
    pen(g,[[-13,-21],[-24,-19+Math.sin(t)],[-21,-16],[-25,-13],[-13,-15]],'#9b6e47',col,1);
  }

  function boundary(g,r,t) {
    const midX=D.MAP_W/2, midY=D.MAP_H/2, abyss=regions.get('mother_abyss');
    g.save(); g.beginPath();
    if(r.radius) { g.arc(r.center.x,r.center.y,r.radius,0,TAU); g.clip(); }
    else {
      const x=r.center.x<midX?0:midX,y=r.center.y<midY?0:midY;
      g.rect(x,y,midX,midY); g.clip();
      g.beginPath(); g.rect(x,y,midX,midY); g.moveTo(abyss.center.x+abyss.radius,abyss.center.y); g.arc(abyss.center.x,abyss.center.y,abyss.radius,0,TAU); g.clip('evenodd');
    }
    g.fillStyle='#676f732e'; g.fillRect(0,0,D.MAP_W,D.MAP_H);
    const at=(x,y,angle) => {
      g.save(); g.translate(x,y); g.rotate(angle);
      wash(g,0,0,175,58,'#13181388');
      wash(g,0,0,125,36,'#8d876f2a');
      for(let j=-3;j<=3;j++) oval(g,j*14,Math.cos(j*.36+t*.24)*3,10,j%2?2.4:4.2,null,'#aa9d7866',1.4,j%2?.2:-.2);
      g.restore();
    };
    if(r.radius) {
      for(let j=0;j<8;j++) {const a=j*TAU/8;at(r.center.x+Math.cos(a)*(r.radius-8),r.center.y+Math.sin(a)*(r.radius-8),a+Math.PI/2);}
    } else {
      for(let k=0;k<4;k++) at(midX+(r.center.x<midX?-10:10),r.center.y-450+k*300,Math.PI/2);
      for(let k=0;k<5;k++) at(r.center.x-680+k*340,midY+(r.center.y<midY?-10:10),0);
    }
    g.restore();
  }

  function footsteps(g,state,t) {
    const p=state.player;
    let trail=tracks.get(state);
    if(!trail || t<trail.t || Math.hypot(p.x-trail.x,p.y-trail.y)>150) {
      trail={x:p.x,y:p.y,t,side:1,marks:[]}; tracks.set(state,trail);
    }
    const dx=p.x-trail.x,dy=p.y-trail.y,dist=Math.hypot(dx,dy);
    if(dist>=9) {
      const a=Math.atan2(dy,dx);
      trail.side*=-1;
      trail.marks.push({x:trail.x-Math.sin(a)*trail.side*3,y:trail.y+Math.cos(a)*trail.side*3,a,t});
      trail.x=p.x; trail.y=p.y;
    }
    trail.t=t;
    while(trail.marks.length && (trail.marks.length>22 || t-trail.marks[0].t>1.6)) trail.marks.shift();
    g.save();
    for(const m of trail.marks) {
      g.globalAlpha=Math.max(0,1-(t-m.t)/1.6)*.76;
      oval(g,m.x,m.y,5,2.4,'#0a100c','#ada58b80',1,m.a);
    }
    g.restore();
  }

  function addRipple(x,y) {
    ripples.push({x,y,start:null}); if(ripples.length>18) ripples.shift();
  }

  function drawPill(g,label,x,y,width,active) {
    const left=x-width/2, top=y-10;
    g.fillStyle=active?'#244a47':'#f4eedbcf'; g.fillRect(left,top,width,20);
    g.strokeStyle=active?'#103d39':'#696c5b98'; g.lineWidth=1; g.strokeRect(left+.5,top+.5,width-1,19);
    g.fillStyle=active?'#efad78':'#9b4536'; g.fillRect(left+5,y-3,2,6);
    g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=active?'#fff4d9':'#253936'; g.fillText(label.text,x+2,y+.5);
  }

  // 探测卷面上的 HUD 占位。角标按 CSS 像素绘制，比例尺端点对应实际世界距离。
  function corners(g,canvas,w,h,zoom,t) {
    g.strokeStyle='#b6a06c80'; g.lineWidth=1;
    for(const [x,y,sx,sy] of [[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]]) {
      g.save();g.translate(x,y);g.scale(sx,sy);
      pen(g,[[6,30],[6,6],[36,6]],null,'#a891617f'); pen(g,[[10,21],[10,10],[22,10]],null,'#b49e6c68');g.restore();
    }
    if(w<210 || h<135) return;
    let slot=furniture.get(canvas);
    if(!slot || slot.w!==w || slot.h!==h || Math.abs(t-slot.t)>.65) {
      const rect=canvas.getBoundingClientRect?.();
      const free=(x,y) => {
        if(!rect || !document.elementFromPoint || !rect.width || !rect.height) return true;
        return [[-37,-13],[0,0],[37,13],[-37,13],[37,-13]].every(([dx,dy])=>{
          const top=document.elementFromPoint(rect.left+(x+dx)*rect.width/w,rect.top+(y+dy)*rect.height/h);
          return !top || top===canvas || top.contains(canvas);
        });
      };
      slot={w,h,t,point:[[w-55,h-28],[55,28]].find(([x,y])=>free(x,y))}; furniture.set(canvas,slot);
    }
    if(!slot.point) return;
    const [x,y]=slot.point;
    g.save();g.translate(x,y);g.globalAlpha=.88;
    g.fillStyle='#efe8d8e8'; g.fillRect(-45,-22,103,35);
    pen(g,[[-31,-8],[-35,5],[-31,2],[-27,5]],'#9b4536'); g.fillStyle='#293c39';g.font='10px SimSun, serif';g.textAlign='center';g.fillText('北',-31,-11);
    const units=[1,2,5,10,20,50,100,200,500,1000,2000].filter(n=>n*zoom<=48).pop() || 1;
    const len=units*zoom;
    pen(g,[[0,2],[0,5],[len,5],[len,1]],null,'#405853',1.4);g.fillText(String(units),len/2,-1);g.restore();
  }

  function render(canvas,state,camera,time,hoverTarget) {
    if(!canvas) return;
    const g=canvas.getContext('2d'), W=canvas.width,H=canvas.height,z=camera.zoom;
    if(!g || !W || !H || !(z>0)) return;
    if(!atlasRoutes) atlasRoutes=makeRouteLayer();
    const t=Number.isFinite(time)?time:0, pixel=W/(canvas.clientWidth || W), w=W/pixel,h=H/pixel;
    const ox=W/2-camera.x*z,oy=H/2-camera.y*z;
    const visible=(x,y,pad=64)=>x>=camera.x-W/(2*z)-pad && x<=camera.x+W/(2*z)+pad && y>=camera.y-H/(2*z)-pad && y<=camera.y+H/(2*z)+pad;
    const unlocked=id=>window.GzrWorld.isRegionUnlocked(state,id);
    const labels=[];
    const label=(x,y,dy,text,color,priority)=>labels.push({x:(x*z+ox)/pixel,y:(y*z+oy)/pixel+dy,text,color,priority});
    const hover=(kind,id)=>hoverTarget && hoverTarget.kind===kind && (hoverTarget.id===id || hoverTarget.uid===id);
    const local=(x,y,draw)=>{g.save();g.translate(x,y);draw();g.restore();};
    g.save(); g.fillStyle='#d9dacb'; g.fillRect(0,0,W,H);g.translate(ox,oy);g.scale(z,z);g.lineCap='round';g.lineJoin='round';
    const scrollImg = getArt('atlas_five_domains');
    if(scrollImg) {
      g.drawImage(scrollImg,0,0,D.MAP_W,D.MAP_H);
    } else if (ART_CACHE.atlas_five_domains?.complete) {
      if(!terrainCanvas) terrainCanvas=buildTerrain();
      g.drawImage(terrainCanvas,0,0,D.MAP_W,D.MAP_H);
    }
    g.drawImage(atlasRoutes,0,0,D.MAP_W,D.MAP_H);
    for(const r of D.REGIONS) if(state.rank<r.reqRank) {
      boundary(g,r,t);
      if(visible(r.center.x,r.center.y+87)) label(r.center.x,r.center.y+87,0,`${r.short} · 需${S.getRankDef(r.reqRank).short}破障`,'#afaa97',3);
    }
    if(scrollImg) {
      g.save(); g.textAlign='center'; g.font='bold 36px KaiTi, STKaiti, SimSun, serif';
      for(const r of D.REGIONS) {
        const y=r.center.y-(r.radius?110:65), x=r.center.x;
        if(!visible(x,y,170)) continue;
        g.lineWidth=3; g.strokeStyle='#ece5cb9e'; g.strokeText(r.short,x,y);
        g.fillStyle='#344d47ce'; g.fillText(r.short,x,y);
        const sealX=x+g.measureText(r.short).width/2+7;
        g.fillStyle='#9b4c3c'; g.fillRect(sealX,y-24,14,22);
        g.save(); g.fillStyle='#f0e1c6'; g.font='bold 11px SimSun, serif';
        g.fillText('域',sealX+7,y-14); g.fillText('一二三四五'[D.REGIONS.indexOf(r)],sealX+7,y-4); g.restore();
      }
      g.restore();
    }
    // V3 四大险地地貌屏障（高山绝崖 / 绝毒浓瘴 / 地火焦缝 / 沉渊暗河）
    const funcCaps=S.getActiveFuncCapabilities(state);
    const fieldSprites=getArt('atlas_fieldwork','png');
    for(const hz of D.HAZARD_ZONES || []) {
      if(!visible(hz.x,hz.y,hz.radius+30) || !unlocked(hz.region)) continue;
      const canPass=Boolean(funcCaps[hz.reqFunc]);
      const ready=(state.day || 1)>=(state.claimedHazards?.[hz.id] || 0);
      local(hz.x,hz.y,()=>{
        wash(g,0,0,hz.radius,hz.radius*.78,hz.color+(canPass?'22':'3a'));
        g.save();g.setLineDash(canPass?[8,6]:[4,5]);g.lineDashOffset=-t*12;
        oval(g,0,0,hz.radius*.74,hz.radius*.58,null,hz.color+(canPass?'aa':'dd'),1.8);g.restore();
        oval(g,0,0,15,12,'#151a15',ready?GOLD:hz.color,1.6);
        mushroom(g,0,2,1.15,ready?GOLD:hz.color);
      });
      const sel=hover('hazard',hz.id);
      const name=hz.name.slice(hz.name.indexOf(' ')+1);
      const info=canPass?(ready?'可探宝':'再生中'):'需'+hz.reqLabel.split('（')[0];
      const near=Math.hypot(state.player.x-hz.x,state.player.y-hz.y)<hz.radius+40;
      label(hz.x,hz.y-20,-10,sel||near?`${name} · ${info}`:name,hz.color,sel?10:5);
    }
    // V3 血沃新菇 & 千年老菇孢光信标
    for(const sp of state.bloodSprouts || []) {
      if(sp.picked || !visible(sp.x,sp.y) || !unlocked(sp.region)) continue;
      const col=sp.isAncient?'#f5cb6e':'#78e398', pulse=Math.sin(t*5)*2.5;
      local(sp.x,sp.y,()=>{
        wash(g,0,0,22+pulse,17+pulse,col+'44');
        oval(g,0,0,14+pulse*.5,11+pulse*.5,null,col,1.5);
        mushroom(g,0,2,sp.isAncient?1.2:0.95,col);
      });
      if(funcCaps.scout || sp.isAncient || hover('sprout',sp.uid) || Math.hypot(state.player.x-sp.x,state.player.y-sp.y)<260) {
        label(sp.x,sp.y-18,-12,sp.name,col,hover('sprout',sp.uid)?10:7);
      }
    }
    for(const n of D.HARVEST_NODES) {
      if(!visible(n.x,n.y) || !unlocked(n.region)) continue;
      const cd=state.harvestCd?.[n.id] || 0, col=cd>0?'#777c70':regions.get(n.region).accent;
      local(n.x,n.y,()=>{
        if(fieldSprites) {
          g.globalAlpha=cd>0?.40:1;
          const cell=n.region==='bone_pine'?1:n.region==='thunder_ridge'||n.region==='mother_abyss'?2:0;
          mapMiniature(g,fieldSprites,3,2,cell,38,12);
        } else { mushroom(g,-5,1,.72,col); mushroom(g,4,-3,1.12,col); }
      });
      if(hover('harvest',n.id)) label(n.x,n.y-12,-13,cd>0?`${n.name} · ${Math.ceil(cd)}s`:`采菌 · ${n.name}`,col,10);
    }
    for(const l of D.LANDMARKS) {
      if(!visible(l.x,l.y,110)) continue;
      const lit=unlocked(l.region), selected=hover('landmark',l.id);
      const near=Math.hypot(state.player.x-l.x,state.player.y-l.y)<l.radius+75;
      const col=lit?colors[l.type]:'#8e9082';
      local(l.x,l.y,()=>{
        if(selected || near) { wash(g,0,3,l.radius,l.radius*.69,col+'54');oval(g,0,8,l.radius*.71+Math.sin(t*3)*1.5,l.radius*.31,null,GOLD+'aa',1.5); }
        g.globalAlpha=lit?1:.74;landmark(g,l,col,lit,t);
      });
      const done=(l.type==='boss' && state.defeatedBosses?.[l.bossId]) || (l.type==='stele' && state.readSteles?.[l.id]);
      const suffix=!lit && selected?` · 需${S.getRankDef(regions.get(l.region).reqRank).short}破障`:'';
      label(l.x,l.y+(l.type==='boss'?27:17),12,l.name+(done?' ✓':'')+suffix,col,selected?10:near?5:2);
    }
    for(const c of state.caravans || []) {
      if(c.respawn>0 || !visible(c.x,c.y) || !unlocked(c.region)) continue;
      local(c.x,c.y,()=>fieldSprites?mapMiniature(g,fieldSprites,3,2,3,55,21):cart(g,t*2));
      label(c.x,c.y-22,-18,c.name,GOLD,hover('caravan',c.uid)?10:2);
    }
    for(const ct of state.contests || []) {
      if(ct.resolved || !visible(ct.x,ct.y) || !unlocked(ct.region)) continue;
      const col=D.PATHS[ct.path]?.color || '#e5bc63', pulse=Math.sin(t*4)*3;
      local(ct.x,ct.y,()=>{
        wash(g,0,0,28+pulse,22+pulse,'#d66a5848');
        oval(g,0,0,18+pulse*.6,14+pulse*.6,null,GOLD,1.6);
        oval(g,0,0,12,10,'#211717',col,1.8);
        pen(g,[[-7,-7],[7,7]],null,GOLD,1.8);
        pen(g,[[7,-7],[-7,7]],null,'#e26b6b',1.8);
      });
      label(ct.x,ct.y-22,-13,`奇遇 · ${ct.title}`,'#f0cf7b',hover('contest',ct.uid)?10:6);
    }
    for(const r of state.roamers || []) {
      if(r.respawn>0 || !visible(r.x,r.y) || !unlocked(r.region)) continue;
      const col=D.PATHS[r.path]?.color || '#de5260';
      const rKey=r.artKey || (r.isCultivator ? 'wild_rogue_cultivator' : (WILD_BY_PATH[r.path] || 'wild_rot_toad'));
      const toad=rKey==='wild_rot_toad'?getArt('duel_mire_toad','png'):null;
      const rMoving=Math.hypot((r.tx||r.x)-r.x,(r.ty||r.y)-r.y)>4;
      const rDir=Math.sign((r.vx||0)||((r.tx||r.x)-r.x));
      if(toad || (fieldSprites && (r.isCultivator||rKey==='wild_blood_bat'))) {
        local(r.x,r.y,()=>{
          oval(g,0,7,13,4,'#293c3533');
          pen(g,[[-4,10],[4,10],[0,15]],'#9a412e','#f2e5c9',1);
          const lift=rMoving?Math.abs(Math.sin(t*(toad?6:9)+r.x*.015))*2:0;
          if(toad) { if(rDir>0) g.scale(-1,1); mapMiniature(g,toad,2,2,0,44,10-lift); }
          else mapMiniature(g,fieldSprites,3,2,r.isCultivator?4:5,46,10-lift);
        });
      } else {
        const rImg=getArt(rKey);
        if(rImg) tokenPortrait(g,r.x,r.y,16,rImg,col,false,t,rMoving,rDir);
        else local(r.x,r.y,()=>{oval(g,0,9,16,4,'#0c0e0b8f');if(r.isCultivator)figure(g,col,false);else beast(g,col,t*3+r.x*.01);});
      }
      const selected=hover('roamer',r.uid);
      if(selected || Math.hypot(state.player.x-r.x,state.player.y-r.y)<190) label(r.x,r.y-19,-12,`${r.rank}转 ${r.name}`,col,selected?10:4);
    }
    for(let i=ripples.length-1;i>=0;i--) {
      const rp=ripples[i]; if(rp.start===null) rp.start=t;
      const age=(t-rp.start)/.72;
      if(age<0 || age>=1){ripples.splice(i,1);continue;}
      g.save();g.globalAlpha=1-age;
      oval(g,rp.x,rp.y,5+age*48,4+age*33,null,'#c9bb96',2.5-age);
      oval(g,rp.x+1,rp.y,3+age*37,2+age*24,null,'#83ae90',1.2);g.restore();
    }
    footsteps(g,state,t);
    window.GzrVfx?.renderWorldWaypoint?.(g,state,t);
    const p=state.player,stage=S.calcPlayerStats(state).mutStage || 0;
    const aura=stage>=3?'#db6679':stage>=1?'#b190d6':'#88c797';
    const traveler=stage===0?getArt('duel_cultivator','png'):null;
    const heroArt=traveler?null:getArt(stage>=3?'hero_stage3':stage>=1?'hero_stage2':'hero_stage1');
    const pMoving=Math.hypot((p.tx??p.x)-p.x,(p.ty??p.y)-p.y)>4;
    const pDir=Math.sign((p.tx??p.x)-p.x);
    if(traveler) {
      local(p.x,p.y,()=>{
        oval(g,0,1,15,5,'#3e514350');
        oval(g,0,2,19,7,null,'#f2e7c0',2.8);
        oval(g,0,2,19,7,null,'#9f4939',1.2);
        const lift=pMoving?Math.abs(Math.sin(t*10))*2.8:0;
        if(pDir<0) g.scale(-1,1);
        mapMiniature(g,traveler,3,2,0,58,3-lift);
      });
    } else if(heroArt) {
      local(p.x,p.y,()=>{
        const rad=22+Math.min(3,stage)*1.5+Math.sin(t*3)*1.6;
        wash(g,0,1,rad*1.6,rad*1.4,aura+'52');oval(g,0,1,rad,rad*.92,null,aura,1.4);
        if(stage>=1) {g.save();g.setLineDash([3+stage,5]);g.lineDashOffset=-t*6;oval(g,0,1,rad+4,rad*.92+4,null,stage>=3?'#c3a4d7':aura+'99');g.restore();}
      });
      tokenPortrait(g,p.x,p.y,18,heroArt,aura,true,t,pMoving,pDir);
    } else {
      local(p.x,p.y,()=>{
        const rad=20+Math.min(3,stage)*1.5+Math.sin(t*3)*1.4;
        wash(g,0,1,rad*1.65,rad*1.45,aura+'5a');oval(g,0,1,rad,rad*.88,null,aura,1.7);
        if(stage>=1) {g.save();g.setLineDash([3+stage,5]);g.lineDashOffset=-t*6;oval(g,0,1,rad+4,rad*.88+4,null,stage>=3?'#c3a4d7':aura+'99');g.restore();}
        figure(g,aura,true);
      });
    }
    skyFlocks(g,camera,W,H,z,t);
    g.restore();
    window.GzrVfx?.renderWorldAtmosphere?.(g,state,camera,t,canvas);
    g.save();g.scale(pixel,pixel);g.font='12px SimSun, Songti SC, serif';
    const occupied=[];
    for(const l of labels.sort((a,b)=>b.priority-a.priority)) {
      const width=Math.min(w-8,g.measureText(l.text).width+22);
      if(width<1 || l.x<-10 || l.x>w+10 || l.y<-10 || l.y>h+10) continue;
      const x=Math.max(width/2+3,Math.min(w-width/2-3,l.x));
      let y=Math.max(12,Math.min(h-12,l.y));
      const collides=()=>occupied.some(box=>Math.abs(x-box.x)<(width+box.width)/2+2 && Math.abs(y-box.y)<21);
      if(collides()) {y+=22;if(y>h-11 || collides()) continue;}
      drawPill(g,l,x,y,width,l.priority===10); occupied.push({x,y,width});
    }
    g.textBaseline='alphabetic'; corners(g,canvas,w,h,z/pixel,t);g.restore();
  }

  function screenToWorld(canvas,camera,sx,sy) {
    return {x:(sx-canvas.width/2)/camera.zoom+camera.x,y:(sy-canvas.height/2)/camera.zoom+camera.y};
  }

  function hitTest(state,wx,wy) {
    for(const sp of state.bloodSprouts || []) if(!sp.picked && Math.hypot(wx-sp.x,wy-sp.y)<=24) return {kind:'sprout',uid:sp.uid,obj:sp};
    for(const ct of state.contests || []) if(!ct.resolved && Math.hypot(wx-ct.x,wy-ct.y)<=28) return {kind:'contest',uid:ct.uid,obj:ct};
    for(const hz of D.HAZARD_ZONES || []) if(Math.hypot(wx-hz.x,wy-hz.y)<=34) return {kind:'hazard',id:hz.id,obj:hz};
    for(const lm of D.LANDMARKS) {
      const dx=wx-lm.x,dy=wy-lm.y, radius=lm.radius+10;
      if(Math.hypot(dx,dy)<=radius || (dx/(radius*.66))**2+((dy+24)/radius)**2<=1) return {kind:'landmark',id:lm.id,obj:lm};
    }
    for(const c of state.caravans || []) if((c.respawn || 0)<=0 && Math.hypot(wx-c.x,wy-c.y)<=24) return {kind:'caravan',uid:c.uid,obj:c};
    for(const r of state.roamers || []) if((r.respawn || 0)<=0 && Math.hypot(wx-r.x,wy-r.y)<=22) return {kind:'roamer',uid:r.uid,obj:r};
    for(const n of D.HARVEST_NODES) if(Math.hypot(wx-n.x,wy-n.y)<=20) return {kind:'harvest',id:n.id,obj:n};
    return null;
  }

  window.GzrMap = { render, screenToWorld, hitTest, addRipple };
})();
