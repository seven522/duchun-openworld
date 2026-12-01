(() => {
  'use strict';

  const ink = '#261f1c', red = '#b93d27', gold = '#f4bc62', ivory = '#ffdf9f', jade = '#326d5c';
  const tau = 2 * Math.PI;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x * x * (3 - 2 * x);
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  // Each stamp uses the same carved master on the command ticket and in flight.
  const masters = {
    rot: [
      [jade, 'M-25 4Q-19 -6 -14 -7L-3 -19Q1 -22 4 -16L12 -10Q21 -7 26 2Q8 -1 -3 4Q-15 8 -25 4Z M-2 3Q2 14 -7 19L-11 20Q1 25 7 17Q2 13 4 2Z'],
      [gold, 'M-20 2Q-11 -8 -5 -12Q-11 -2 -20 2ZM-10 1L-2 -12L-5 0ZM1 -3L1 -13L5 -3ZM8 -5L5 -13L12 -6Z'],
      [ink, 'M-24 6Q-10 10 6 4Q19 0 25 4Q16 2 4 7Q-12 13 -24 6Z']
    ],
    bone: [
      ['#ac723b','M-18 18L-8 8L-9 -1L-19 -6L-19 -12L-15 -14L-11 -9L-4 -7L-4 -17L0 -22L4 -19L3 -9L9 -11L14 -19L19 -18L18 -12L12 -6L5 -1L1 8L11 5L16 0L22 1L22 6L14 11L0 15L-10 23L-20 23Z'],
      [ivory,'M-15 18L-5 8L-5 0L-13 -5L-7 -4L-2 -2L0 -13L0 -2L10 -8L15 -13L11 -6L2 1L-1 11L9 8L3 12L-6 15Z']
    ],
    volt: [
      ['#477c76','M-22 21L-13 2L-5 4L-3 -12L2 -8L10 -24L9 -6L3 -3L2 7L-6 6L-15 18Z M5 5L14 -6L22 -8L19 -3L15 -2L9 5Z'],
      [gold,'M-17 17L-11 4L-6 6L-1 -2L-4 11L-10 9Z M1 -4L4 -12L6 -9L10 -20L7 -6L5 -5L4 0Z']
    ],
    blood_slave: [[red,'M-21 -12Q-14 -21 -3 -15L3 -8L-3 -3L-10 -9Q-19 -13 -19 -4Q-18 2 -10 4L-12 11Q-32 4 -21 -12ZM20 12Q14 21 4 17L-4 11L2 6L8 10Q18 15 19 7Q19 2 11 -3L15 -8Q28 -1 20 12Z'],[ink,'M-12 0L-2 -10L3 -6L-8 5ZM1 7L9 -5L14 -2L6 10Z']],
    sect_exile: [[jade,'M-18 -12Q-9 -15 0 -12Q8 -19 21 -17L17 15Q9 14 0 19Q-9 14 -22 17Z'],[gold,'M-16 -9Q-8 -10 -2 -8L-4 12L-17 10ZM2 -9L16 -12L13 10L0 14Z'],[jade,'M-14 -4L-5 -3L-6 -1L-14 -1ZM4 -5L13 -8L12 -5L4 -3ZM2 2L12 -1L11 2L2 5Z']],
    black_broker: [[red,'M-3 -19L2 -22L4 -4L24 -8L25 -4L4 0L5 15L15 19L14 22L-10 20L-9 17L0 14L-1 1L-24 4L-24 0L-2 -4Z'],[jade,'M-24 3L-30 15L-10 12L-18 2L-16 4L-7 13Q-13 26 -31 17ZM20 -3L13 8L32 5L23 -6L25 -6L34 6Q28 17 11 10Z']]
  };
  const etched = Object.fromEntries(Object.entries(masters).map(([name, layers]) =>
    [name, layers.map(([color, outline]) => [color, new Path2D(outline)])]));

  function stamp(g, name, x, y, scale, angle = 0) {
    const layers = etched[name === 'reborn_c' ? 'rot' : name] || etched.rot;
    g.save(); g.translate(x, y); g.scale(scale, scale); g.rotate(angle);
    for (const [color, p] of layers) { g.fillStyle = color; g.fill(p); }
    g.restore();
  }

  function inkIcons(root) {
    for (const icon of root.querySelectorAll('canvas[data-blockprint]')) {
      const g = icon.getContext('2d'), w = icon.width, h = icon.height;
      g.clearRect(0, 0, w, h);
      g.save(); g.translate(w / 2, h / 2); g.scale(w / 68, h / 68);
      g.fillStyle = '#e8b96e'; g.beginPath(); g.arc(0, 0, 29, 0, tau); g.fill();
      g.strokeStyle = ink; g.lineWidth = .85;
      g.beginPath(); g.arc(0, 0, 25.5, .2, 3.85); g.stroke();
      g.beginPath(); g.arc(0, 0, 24, 4.3, 5.8); g.stroke();
      stamp(g, icon.dataset.blockprint, 0, 1, .83);
      g.restore();
    }
  }

  function poseFor(casts, side, t, defeat) {
    let cast = -1, hit = 0;
    for (const c of casts) {
      if (c.source === side && c.kind !== 'backlash') {
        if (c.age < c.release) cast = .47 * c.age / c.release;
        else if (c.age < c.impact) cast = .47 + .15 * (c.age - c.release) / (c.impact - c.release);
        else if (c.age < c.impact+.33) cast = .62 + .38 * clamp((c.age-c.impact)/.33);
      }
      if (c.target === side && c.age >= c.impact && c.kind !== 'wave') {
        const after = c.age - c.impact;
        hit = Math.max(hit, Math.exp(-after * 13) * (1 - .28 * Math.cos(after * 47)));
      }
    }
    return { time: t, cast, hit: clamp(hit), defeated: defeat };
  }

  // Absorb some light at the dyed edges; the mask keeps the fibre on the hide.
  const players = new WeakMap();
  let leather;
  function puppet(g, draw, x, y, pose, kind) {
    const bounds = kind === 'hero' ? [-104,-161,208,182] : [-169,-155,287,174];
    const [left,top,width,height] = bounds;
    const tr=g.getTransform(), density=Math.max(1,Math.min(4,Math.ceil(Math.hypot(tr.a,tr.b))));
    let slots=players.get(g.canvas);
    if (!slots) {slots={};players.set(g.canvas,slots);}
    let layer=slots[kind];
    if (!layer || layer.canvas.width!==width*density) {
      const canvas=document.createElement('canvas');canvas.width=width*density;canvas.height=height*density;
      layer={canvas,ctx:canvas.getContext('2d')};slots[kind]=layer;
    }
    const p=layer.ctx;
    p.setTransform(density,0,0,density,-left*density,-top*density);
    p.clearRect(left,top,width,height);
    const hand=draw(p,0,0,pose);
    if (!leather) {
      const tile=document.createElement('canvas');tile.width=tile.height=96;
      const tg=tile.getContext('2d'), pixels=tg.createImageData(96,96);
      let seed=33911;
      for(let i=0;i<pixels.data.length;i+=4) {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const pale=seed%3===0;
        pixels.data[i]=pale?253:49;pixels.data[i+1]=pale?202:33;pixels.data[i+2]=pale?122:26;
        pixels.data[i+3]=8+((seed>>>22)%38);
      }
      tg.putImageData(pixels,0,0);leather=tile;
    }
    if (!layer.texture) layer.texture=p.createPattern(leather,'repeat');
    p.save(); p.globalCompositeOperation='source-atop';p.fillStyle=layer.texture;p.fillRect(left,top,width,height);p.restore();
    // The wrist rod fades toward the edge of the lit screen, behind the puppet.
    const wristX=x+hand.x+(kind==='hero' ? -5 : 9), wristY=y+hand.y+4;
    const rodEnd=x+(kind==='hero' ? -75 : 115);
    const rod=g.createLinearGradient(wristX,wristY,rodEnd,y+63);
    rod.addColorStop(0,'#53432f5e');rod.addColorStop(.70,'#53432f30');rod.addColorStop(1,'#53432f00');
    g.save();g.strokeStyle=rod;g.lineWidth=.95;g.beginPath();g.moveTo(wristX,wristY);g.lineTo(rodEnd,y+63);g.stroke();g.restore();
    g.save();
    g.shadowColor='#43271f53';g.shadowBlur=1.6*density;g.shadowOffsetX=2.1*density;g.shadowOffsetY=1.6*density;
    g.drawImage(layer.canvas,x+left,y+top,width,height);g.restore();
    return {x:x+hand.x,y:y+hand.y};
  }

  function foothold(g,x,y,width,alpha) {
    g.save();g.translate(x,y);g.scale(width,1);g.globalAlpha=alpha;
    g.fillStyle='#7f6947';g.beginPath();g.moveTo(-1.04,.6);g.bezierCurveTo(-.45,-2.4,.15,-1.6,1,-.5);
    g.bezierCurveTo(.67,.2,.35,.3,.15,1.1);g.bezierCurveTo(-.47,1.5,-.67,1,-1.04,.6);g.fill();g.restore();
  }

  // Bent slivers cut with two converging edges taper to a hard printed point.
  function sliver(g, x, y, dx, dy, bend, width, color) {
    const d = Math.hypot(dx,dy) || 1, nx = -dy / d, ny = dx / d;
    const cx = x + dx * .49 + nx * bend, cy = y + dy * .49 + ny * bend;
    g.fillStyle = color; g.beginPath(); g.moveTo(x,y);
    g.quadraticCurveTo(cx + nx * width,cy + ny * width,x + dx,y + dy);
    g.quadraticCurveTo(cx - nx * width,cy - ny * width,x,y); g.fill();
  }

  function flight(from, to, u, height) {
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * height };
  }

  function strike(g, cast, from, to) {
    const {age, impact, life, source, path} = cast;
    const dir = Math.sign(to.x - from.x) || 1;
    const school = path === 'thunder' ? 'volt' : path === 'bone' ? 'bone' : 'rot';
    const dye = source === 'enemy' ? red : school === 'bone' ? '#85512d' : jade;
    const release = cast.release;
    if (cast.kind === 'wave' || cast.kind === 'backlash') {
      const progress = clamp(age / life);
      g.globalAlpha *= Math.sin(progress * Math.PI);
      for (let i = 0; i < 3; i++) {
        const a = progress * 3.2 + i * tau / 3;
        const x = from.x + Math.cos(a)*19, y = from.y + Math.sin(a)*12;
        sliver(g,x,y,Math.sin(a)*16,-17,6,2.4,cast.kind === 'wave' ? jade : red);
      }
      return;
    }
    if (age < release) {
      const q = age / release;
      sliver(g,from.x-dir*33,from.y+7,dir*33,-7,7,2+q*2,dye);
      return;
    }
    const arc = school === 'rot' ? 43 : school === 'bone' ? 14 : 3;
    if (age < impact) {
      const u = clamp((age-release)/(impact-release)), p = flight(from,to,u**.85,arc);
      if (school === 'volt') {
        const points = [[0,0],[.26,-7],[.32,6],[.62,-15],[.56,2],[.79,-6],[1,0]];
        for (const [width,color] of [[6.5,ink],[3.4,gold],[1.2,ivory]]) {
          g.beginPath(); g.lineWidth = width; g.strokeStyle = color;
          points.forEach(([f,z],i) => { const x=from.x+(p.x-from.x)*f, y=from.y+(p.y-from.y)*f+z*Math.sin(u*Math.PI); if(i) g.lineTo(x,y); else g.moveTo(x,y); }); g.stroke();
        }
      } else {
        const tail=flight(from,to,Math.max(0,u-.3),arc);
        sliver(g,tail.x,tail.y,p.x-tail.x,p.y-tail.y,dir*7,school==='bone'?5:2.5,dye);
        if (school === 'bone') {
          sliver(g,p.x-dir*38,p.y+8,dir*50,-13,3,5.5,ink);
          sliver(g,p.x-dir*32,p.y+6,dir*41,-10,3,2.5,ivory);
        } else stamp(g,'rot',p.x,p.y,.45+u*.16,dir*(u*3-.6));
      }
      return;
    }
    const p = clamp((age-impact)/(life-impact)), thrust = 1-(1-p)**3;
    g.globalAlpha *= (1-p)**1.6;
    if (p < .19) {
      g.save();g.translate(to.x,to.y);g.rotate(-dir*.48);g.scale(1.35,.68);
      g.fillStyle=ivory;g.beginPath();g.moveTo(-26,0);g.lineTo(-6,-3);g.lineTo(2,-27);
      g.lineTo(4,-5);g.lineTo(25,-8);g.lineTo(7,1);g.lineTo(12,12);g.lineTo(1,5);g.closePath();g.fill();g.restore();
    }
    for (let i=0; i<7; i++) {
      const a = cast.seed*2+i*2.39, radius = (i%3+1)*3 + 42*thrust;
      const dx=Math.cos(a),dy=Math.sin(a);
      const x=to.x+dx*radius, y=to.y+dy*radius*.7;
      if (school === 'rot' && i%2===0) {
        stamp(g,'rot',x,y, (.14 + (i%3)*.035)*(1-.35*p),a+dir*p*2);
      } else sliver(g,x,y,dx*(14+17*thrust),dy*(9+14*thrust),i%2?4:-5,2.8*(1-p)+.5,i%2?dye:ink);
    }
  }

  const handoffs = new WeakMap();
  function battle(canvas, session, casts, announcement) {
    const g = canvas.getContext('2d'), t = session.time;
    g.save(); g.setTransform(canvas.width/780,0,0,canvas.height/340,0,0);
    window.ShadowStage.draw(g,motion?.matches ? 0 : t);
    const fall = session.done ? ease(clamp((t-session.finishedAt-.36)/.48)) : 0;
    const puppetTime=motion?.matches ? 0 : t;
    const heroPose=poseFor(casts,'hero',puppetTime,session.hero.hp===0 ? fall : 0);
    const beastPose=poseFor(casts,'enemy',puppetTime+.19,session.enemy.hp===0 ? fall : 0);
    g.save();
    if (!motion?.matches) g.translate(Math.sin(t*97)*session.shake*.35,Math.cos(t*67)*session.shake*.22);
    foothold(g,187,258,44,.35);
    const airborne = beastPose.cast > .27 && beastPose.cast < .75;
    foothold(g,585,258,62,airborne ? .15 : .3);
    const palms = {hero:puppet(g,window.ShadowHero.draw,190,257,heroPose,'hero'),enemy:puppet(g,window.ShadowToad.draw,585,257,beastPose,'enemy')};
    const targets={hero:{x:191,y:169},enemy:{x:573,y:191}};
    for(const cast of casts) {
      if (!handoffs.has(cast) && cast.age>=cast.release) handoffs.set(cast,{...palms[cast.source]});
      g.save();strike(g,cast,handoffs.get(cast)||palms[cast.source],targets[cast.target]);g.restore();
    }
    g.restore();
    window.ShadowStage.drawFront?.(g,motion?.matches ? 0 : t);
    if (!session.opts?.minimalHud && session.enemy.intent && !session.done) {
      const intent = session.enemy.intent;
      const label = '敌招　' + intent.name + (intent.interruptible ? ' · 可打断' : '');
      g.save();g.font='600 13px KaiTi,SimSun,serif';
      const w=g.measureText(label).width+25;
      g.fillStyle=ink;g.fillRect(390-w/2,301,w,24);g.fillStyle=ivory;g.textAlign='center';g.fillText(label,390,318);
      g.restore();
    }
    const occupied = [0,0];
    for (const f of [...session.floats].reverse()) {
      const label = String(f.text).match(/[+-]\d+/)?.[0], side = f.x < 390 ? 0 : 1;
      if (!label || f.delay>0 || occupied[side]>=2) continue;
      g.save(); g.globalAlpha=clamp(f.life*5);
      g.font='bold italic 20px Georgia, serif'; g.textAlign='center';
      const extra=/盾|骨甲/.test(f.text) ? ' 甲' : /真元/.test(f.text) ? ' 元' : '';
      const x = side ? 600 : 200, y = (side ? 146 : 109)-ease(clamp((f.maxLife-f.life)*3))*12-occupied[side]++*23;
      const text=label+extra; g.lineWidth=3;g.strokeStyle='#f6ca82';g.strokeText(text,x,y);g.fillStyle=label[0]==='-'? '#682d24':ink;g.fillText(text,x,y);g.restore();
    }
    if(announcement) {
      const age=t-announcement.at;
      g.globalAlpha=clamp(age*12)*clamp((1.25-age)*5);g.font='bold 14px KaiTi,SimSun,serif';
      const width=g.measureText(announcement.title).width+25;
      g.fillStyle=ink;g.fillRect(390-width/2,12,width,24);g.textAlign='center';g.fillStyle=ivory;g.fillText(announcement.title,390,29);
    }
    g.restore();
  }

  // Reframe the same cut leather and cloth as an opening playbill.
  function cover(canvas, time) {
    const w=canvas.width,h=canvas.height;
    if (!w || !h) return;
    const g=canvas.getContext('2d');
    g.save();g.setTransform(1,0,0,1,0,0);
    const s=Math.max(w/780,h/340);
    g.translate((w-780*s)*.46,(h-340*s)*.55);g.scale(s,s);
    window.ShadowStage.draw(g,time);
    const heroX = (w*.64-(w-780*s)*.46)/s;
    g.save();g.translate(heroX,287);g.scale(1.6,1.6);
    foothold(g,0,.6,37,.32);
    puppet(g,window.ShadowHero.draw,0,0,{time,cast:-1,hit:0,defeated:0},'hero');g.restore();
    window.ShadowStage.drawFront?.(g,time);g.restore();
  }
  function uses(session) {
    return session.opts?.shadowPlay || (session.enemy?.rawDef?.id === 'w_mire_toad' && session.stats?.mutStage < 1);
  }
  window.ShadowPlay = {battle, cover, inkIcons, uses};
})();
