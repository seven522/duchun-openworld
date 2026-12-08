(() => {
  'use strict';
  const D = window.GzrData;
  const W = 2200, H = 1560;
  const positions = {
    guyue: [1140, 740], caravan: [540, 860], xiong: [760, 1180], stele: [1360, 360],
    bai: [520, 420], wolfden: [1740, 1140], tiepost: [1760, 520], bloodspring: [1100, 1080],
  };
  const art = {
    tiepost: '../sultan_art_pack/landmarks/map_landmark_tie_pass_v01.png',
    bloodspring: '../sultan_art_pack/landmarks/map_landmark_blood_spring_v01.png',
  };
  const nodes = D.LANDMARKS.map(l => ({ ...l, x: positions[l.id][0], y: positions[l.id][1] }));
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const roads = [...D.ROUTES, ['guyue', 'bloodspring']].map(([from, to]) => {
    const a = byId[from], b = byId[to];
    return Array.from({ length: 65 }, (_, i) => {
      const t = i / 64, bend = Math.sin(t * Math.PI) * .12;
      return { x: a.x + (b.x - a.x) * t + (b.y - a.y) * bend,
        y: a.y + (b.y - a.y) * t - (b.x - a.x) * bend };
    });
  });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const random = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const rng = random(2167);
  const roadPoints = roads.flat();
  const cliffs = [];
  const bamboo = [];
  for (let i = 0; i < 190; i++) {
    const p = { x: 55 + rng() * 2090, y: 70 + rng() * 1330, r: 25 + rng() * 78 };
    if (!roadPoints.some(q => distance(p, q) < p.r + 62)) cliffs.push(p);
  }
  while (bamboo.length < 172) {
    const p = { x: 45 + rng() * 2110, y: 70 + rng() * 1330, h: 25 + rng() * 42 };
    if (!roadPoints.some(q => distance(p, q) < 28)) bamboo.push(p);
  }
  bamboo.sort((a, b) => a.y - b.y);
  const patrols = [
    { id: 'clan', x: 940, y: 703, enemy: 'clan_enforcer', node: 'guyue' },
    { id: 'pass', x: 1560, y: 403, enemy: 'tie_pursuer', node: 'tiepost' },
  ];
  const habitats = [
    ['guyue', 940, 776, 'zhixin_grass'], ['guyue', 1070, 630, 'bamboo_mash'],
    ['guyue', 1265, 796, 'boar_meat'], ['guyue', 1152, 915, null],
    ['caravan', 665, 831, 'bamboo_mash'], ['xiong', 656, 1045, 'boar_meat'],
    ['stele', 1280, 490, 'jade_eye'], ['wolfden', 1570, 1030, 'wolf_eye'],
    ['bai', 567, 562, 'zhixin_grass'], ['tiepost', 1610, 440, null],
    ['bloodspring', 1004, 1140, null],
  ];
  const mobs = [
    { id: 'ridge', x: 1222, y: 460, enemy: 'stone_monkey_pack', node: 'guyue', food: 'jade_eye' },
    { id: 'slope', x: 849, y: 847, enemy: 'stone_monkey_pack', node: 'guyue', food: 'jade_eye' },
    { id: 'ravine', x: 1490, y: 900, enemy: 'wolf_pack', node: 'wolfden', food: 'wolf_eye' },
    { id: 'market', x: 642, y: 995, enemy: 'demonic_raider', node: 'xiong', food: 'boar_meat' },
  ];
  const keys = new Set();
  const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const pictures = {};
  let host, canvas, map, hint, ctx, mini, land, mapBase, callbacks;
  let game, locId, selectedId, unlocked = new Set(), main, chapter = 0;
  let hero, near, destination, camera, zoom = 1;
  let raf = null, last = null, frozen = true, requested = false, frames = 0, time = 0;
  let dashUntil = 0, dashReady = 0, immuneUntil = 0, patrolUntil = 0;
  let splashUntil = 0, noticeUntil = 0, notice = '', trails = [], tracks = [];
  let forage = [], activeMobs = [], exposure = new Map(), chasers = new Map();
  let width = 0, height = 0, left = 0, top = 0;

  function oval(g, x, y, rx, ry, color) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }

  function stroke(g, path, color, width) {
    g.beginPath();
    path.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }

  function glow(g, x, y, radius, color) {
    const shading = g.createRadialGradient(x, y, 0, x, y, radius);
    shading.addColorStop(0, color); shading.addColorStop(1, 'transparent');
    oval(g, x, y, radius, radius, shading);
  }

  function waterPath(g, y, t, color, thickness) {
    g.beginPath();
    g.moveTo(-40, y);
    g.bezierCurveTo(600, y - 96, 1040, y + 76, 1490, y - 24);
    g.quadraticCurveTo(1940, y - 72 + t, 2250, y + 14);
    g.strokeStyle = color; g.lineWidth = thickness; g.stroke();
  }

  function buildTerrain() {
    land = document.createElement('canvas');
    land.width = W; land.height = H;
    const g = land.getContext('2d');
    const grain = random(17893);
    const ground = g.createLinearGradient(0, 0, 0, H);
    ground.addColorStop(0, '#101715'); ground.addColorStop(.48, '#233b34'); ground.addColorStop(1, '#0d1110');
    g.fillStyle = ground; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      const y = 80 + i * 120;
      const wash = g.createLinearGradient(0, y - 185, 0, y + 115);
      wash.addColorStop(0, '#47756540'); wash.addColorStop(.48, '#2c4e445e'); wash.addColorStop(1, '#13232000');
      g.beginPath(); g.moveTo(-60, y);
      g.bezierCurveTo(185, y - 34, 310, y - 290, 600, y - 117);
      g.bezierCurveTo(810, y + 23, 960, y - 245, 1190, y - 154);
      g.bezierCurveTo(1450, y - 30, 1560, y - 310, 1820, y - 146);
      g.quadraticCurveTo(2050, y - 40, 2260, y - 121);
      g.lineTo(2260, y + 115); g.lineTo(-60, y + 115); g.closePath();
      g.fillStyle = wash; g.fill();
    }
    for (let i = 0; i < 9500; i++) {
      const x = grain() * W, y = grain() * H;
      oval(g, x, y, 1 + grain() * 9, .5 + grain() * 3, i % 3 ? '#10181531' : '#8da38922');
    }
    for (const p of [...cliffs].sort((a, b) => a.y - b.y)) {
      const { x, y, r } = p;
      g.save(); g.translate(x, y); g.scale(r, r);
      glow(g, .08, .14, 1.18, '#090f0eaa');
      for (let layer = 0; layer < 2; layer++) {
        const shift = layer ? -.22 : 0;
        const crown = -.88 - grain() * .24 + layer * .42;
        const mineral = g.createLinearGradient(-.35, crown, .3, .55);
        mineral.addColorStop(0, layer ? '#477565' : '#2c4e44');
        mineral.addColorStop(.27, '#2c4e44');
        mineral.addColorStop(.65, '#132320');
        mineral.addColorStop(1, '#090f0e00');
        g.beginPath(); g.moveTo(-1.18 + shift, .35);
        g.bezierCurveTo(-.91 + shift, .18, -.84 + shift, -.66, -.53 + shift, -.61);
        g.bezierCurveTo(-.34 + shift, -.58, -.25 + shift, crown, -.06 + shift, crown);
        g.bezierCurveTo(.15 + shift, crown, .22 + shift, -.22, .39 + shift, -.38);
        g.bezierCurveTo(.62 + shift, -.64, .74 + shift, .04, 1.09 + shift, .36);
        g.quadraticCurveTo(.2, .78, -1.18 + shift, .35); g.closePath();
        g.fillStyle = mineral; g.fill();
        g.save(); g.clip();
        g.beginPath(); g.moveTo(-.53 + shift, -.60);
        g.bezierCurveTo(-.34 + shift, -.58, -.25 + shift, crown, -.06 + shift, crown);
        g.quadraticCurveTo(.05 + shift, crown, .19 + shift, -.53);
        g.strokeStyle = '#a2ba8840'; g.lineWidth = .02; g.stroke();
        for (let i = 0; i < 47; i++) {
          const u = grain() * 2.15 - 1.13 + shift, v = grain() * 1.15 + crown;
          const length = .09 + grain() * .34;
          g.beginPath(); g.moveTo(u, v);
          g.quadraticCurveTo(u + length * .3, v + length * .5, u + length * .75, v + length);
          g.lineTo(u + length * .48, v + length * .84); g.closePath();
          g.fillStyle = i % 4 ? '#090f0e44' : '#87a88a32'; g.fill();
        }
        g.restore();
      }
      g.scale(1, .31);
      glow(g, -.08, .96, 1.27, '#52796561');
      g.restore();
    }
    g.beginPath(); g.moveTo(1390, 220); g.bezierCurveTo(1290, 395, 1500, 405, 1374, 621);
    g.bezierCurveTo(1270, 821, 1585, 880, 1500, 1075); g.quadraticCurveTo(1420, 1270, 1640, 1500);
    g.strokeStyle = '#101e1e'; g.lineWidth = 63; g.stroke(); g.strokeStyle = '#294943'; g.lineWidth = 40; g.stroke();
    g.strokeStyle = '#42665b'; g.lineWidth = 2; g.stroke();
    oval(g, 1401, 390, 53, 34, '#254e49');
    waterPath(g, 1518, 0, '#101c1d', 155);
    waterPath(g, 1522, 0, '#243f3d', 115);
    waterPath(g, 1535, 0, '#465749', 59);
    for (const path of roads) {
      g.save();
      for (let blur = 0; blur < 5; blur++) {
        g.globalAlpha = .17 + blur * .12;
        stroke(g, path, '#111c18', 64 - blur * 5);
      }
      g.restore();
    }
    for (const path of roads) {
      // Sample the existing road by distance so stone spacing stays natural on every route.
      const lengths = [0];
      for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + distance(path[i - 1], path[i]));
      for (const lane of [-1, 1]) {
        let segment = 1;
        for (let along = 8 + grain() * 11; along < lengths.at(-1);) {
          while (lengths[segment] < along) segment++;
          const a = path[segment - 1], b = path[segment];
          const t = (along - lengths[segment - 1]) / (lengths[segment] - lengths[segment - 1]);
          const span = 15 + grain() * 15, depth = 14 + grain() * 9;
          g.save(); g.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
          g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
          g.translate(0, lane * (11 + grain() * 4)); g.rotate((grain() - .5) * .27);
          const stone = g.createLinearGradient(0, -depth / 2, 0, depth / 2);
          stone.addColorStop(0, grain() < .5 ? '#3c4742' : '#323834'); stone.addColorStop(1, '#252a28');
          g.beginPath(); g.roundRect(-span / 2, -depth / 2, span, depth, [3, 5, 2, 4]);
          g.fillStyle = stone; g.fill();
          if (grain() < .42) oval(g, -span * .26, depth * .2, 2 + grain() * 3, 1.4, '#53684a9c');
          if (grain() < .30) oval(g, span * .19, -depth * .32, 1.4, .65, '#b6d0c57a');
          g.restore();
          along += span + 4 + grain() * 5;
        }
      }
    }
    for (const n of nodes) {
      g.save(); g.translate(n.x, n.y); g.scale(1, .68);
      glow(g, 0, 7, 110, '#080e0ddc');
      const paving = g.createRadialGradient(0, -18, 20, 0, 0, 94);
      paving.addColorStop(0, '#57594c'); paving.addColorStop(.66, '#3a433a'); paving.addColorStop(1, '#26342b00');
      oval(g, 0, 0, 94, 94, paving);
      for (let i = 0; i < 43; i++) {
        const angle = grain() * Math.PI * 2, radius = Math.sqrt(grain()) * 78;
        oval(g, Math.cos(angle) * radius, Math.sin(angle) * radius, 3 + grain() * 7, 1 + grain() * 2, '#a4a89019');
      }
      g.restore();
    }
    mapBase = document.createElement('canvas');
    mapBase.width = 196; mapBase.height = 140;
    mapBase.getContext('2d').drawImage(land, 0, 0, 196, 140);
  }

  function open(n) {
    return n.id === main || (unlocked.has(n.id) && (!n.fogKey || game.unlockedFog?.[n.fogKey]));
  }

  let collisionBarriers = cliffs;
  function resolve(x, y, notify = false) {
    const p = { x: clamp(x, 16, W - 16), y: clamp(y, 20, 1405) };
    const barriers = collisionBarriers;
    for (let pass = 0; pass < 8; pass++) {
      for (const b of barriers) {
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
        if (d >= b.r + 9) continue;
        p.x = b.x + (d ? dx / d : 1) * (b.r + 9);
        p.y = b.y + (d ? dy / d : 0) * (b.r + 9);
        if (b.fog && notify) message('山岚深锁，待缘法既至方可踏入', .45);
      }
      p.x = clamp(p.x, 16, W - 16); p.y = clamp(p.y, 20, 1405);
    }
    return p;
  }

  function routeTo(point) {
    const target = resolve(point.x, point.y);
    const clear = (a, b) => {
      const samples = Math.ceil(distance(a, b) / 20);
      for (let i = 1; i <= samples; i++) {
        const x = a.x + (b.x - a.x) * i / samples, y = a.y + (b.y - a.y) * i / samples;
        if (distance({ x, y }, resolve(x, y)) > .1) return false;
      }
      return true;
    };
    if (clear(hero, target)) return [target];
    const step = 46;
    const grid = [];
    for (let y = 24; y < 1405; y += step) for (let x = 24; x < W; x += step) {
      if (distance({ x, y }, resolve(x, y)) < .1) grid.push({ x, y });
    }
    const tile = new Map(grid.map(p => [p.x + ',' + p.y, p]));
    const candidates = grid.filter(p => distance(hero, p) < 100 && clear(hero, p));
    const scores = new Map(candidates.map(p => [p, distance(hero, p)]));
    const parents = new Map();
    const visited = new Set();
    while (candidates.length) {
      candidates.sort((a, b) => scores.get(b) + distance(b, target) - scores.get(a) - distance(a, target));
      const p = candidates.pop();
      if (visited.has(p)) continue;
      if (distance(p, target) < 105 && clear(p, target)) {
        const path = [target];
        for (let q = p; q; q = parents.get(q)) path.unshift(q);
        return path;
      }
      visited.add(p);
      for (const dx of [-step, 0, step]) for (const dy of [-step, 0, step]) {
        const q = tile.get((p.x + dx) + ',' + (p.y + dy));
        if (!q || visited.has(q) || !clear(p, q)) continue;
        const cost = scores.get(p) + distance(p, q);
        if (cost >= (scores.get(q) ?? Infinity)) continue;
        scores.set(q, cost); parents.set(q, p); candidates.push(q);
      }
    }
    return [];
  }

  function daily() {
    const rand = random((game.day || 1) + 31423);
    const slots = habitats.map(([node, x, y, item], i) => {
      const roll = rand();
      return { id: 'forage-' + i, node, ...resolve(x, y), item, cost: item ? (D.ITEMS[item].sellPrice ?? Math.round(D.ITEMS[item].price * .65)) : 4 + Math.floor(roll * 5), roll };
    }).sort((a, b) => a.roll - b.roll);
    // Reserve a fixed daily allocation so visiting or unlocking a landmark cannot replace a harvested slot.
    let budget = 25;
    let stones = false;
    const record = game.worldForage?.day === game.day ? game.worldForage : null;
    const reserved = new Set(record?.slotIds || []);
    forage = slots.filter(p => reserved.has(p.id));
    if (!reserved.size) {
      const eligible = slots.filter(p => open(byId[p.node]) && p.item !== 'wolf_eye');
      const basics = eligible.filter(p => p.node === 'guyue' && p.item && p.item !== 'boar_meat');
      for (const p of [...basics, ...eligible.filter(p => !basics.includes(p))]) {
        if (forage.length === 4 || p.cost > budget || (!p.item && stones)) continue;
        budget -= p.cost; stones ||= !p.item; forage.push(p);
      }
      const wolf = slots.find(p => p.item === 'wolf_eye');
      if (open(byId.wolfden) && wolf.roll < .42) forage[forage.length - 1] = wolf;
    }
    const recordRoam = game.worldRoam?.day === game.day ? game.worldRoam : null;
    const available = mobs.filter(p => open(byId[p.node]) && D.ENEMIES[p.enemy].rank <= game.rank);
    const roster = recordRoam?.groupIds
      ? available.filter(p => recordRoam.groupIds.includes(p.id))
      : available.length > 3 ? available.slice(1) : available;
    activeMobs = game.unlocks?.aperture ? roster.filter(p => !recordRoam?.clearedIds.includes(p.id)) : [];
  }

  function message(value, seconds = 1.65) {
    notice = value; noticeUntil = time + seconds;
  }

  function canCollect(p, record = game.worldForage?.day === game.day ? game.worldForage : null) {
    const taken = record?.takenIds || [];
    const used = forage.reduce((sum, q) => sum + (taken.includes(q.id) ? q.cost : 0), 0);
    return !taken.includes(p.id) && used + p.cost <= 25;
  }

  function collect(p) {
    const record = game.worldForage?.day === game.day ? game.worldForage : null;
    if (frozen || !callbacks.canRun() || !p || !forage.includes(p) || !canCollect(p, record)) return false;
    if (!callbacks.onForage?.(p, forage.map(q => q.id))) return false;
    trails.push({ x: p.x, y: p.y, until: time + .6 });
    message(p.item ? D.ITEMS[p.item].name + ' +1' : '碎元石 +' + p.cost);
    return true;
  }

  function entity(p, patrol) {
    if (!patrol && chasers.has(p.id)) return chasers.get(p.id);
    const angle = time * (patrol ? .44 : .65) + p.x;
    return { ...p, x: p.x + 35 * Math.cos(angle), y: p.y + 24 * Math.sin(angle),
      face: Math.atan2(24 * Math.cos(angle), -35 * Math.sin(angle)) };
  }

  function wanted() {
    return game.worldPatrolDay !== game.day && ((game.rep ?? game.infamy) >= 65 || Object.values(game.wanted || {}).some(Boolean));
  }

  function equipped(id) { return game.equippedGu?.includes(id); }
  function concealed() { return bamboo.some(p => distance(hero, p) < 31); }

  function radius(patrol, shade) {
    return (patrol ? 155 : 108) * (shade ? .65 : 1) * (time < dashUntil ? .55 : 1)
      * (patrol && equipped('stealth_scales') ? .7 : 1);
  }

  function inside(p, reach) {
    const delta = Math.atan2(hero.y - p.y, hero.x - p.x) - p.face;
    return distance(hero, p) < reach && Math.cos(delta) > Math.cos(.68);
  }

  function encounter(p, kind) {
    if (frozen || !callbacks.canRun() || !p) return false;
    if (kind === 'roam' ? (!game.unlocks?.aperture || time < immuneUntil) : time < patrolUntil) return false;
    if (kind === 'patrol') {
      patrolUntil = time + 20; exposure.clear();
    } else immuneUntil = time + 5;
    destination = null; chasers.clear();
    callbacks.onEncounter?.(p, kind, activeMobs.map(mob => mob.id));
    return true;
  }

  function nearby() {
    const n = nodes.find(n => open(n) && distance(hero, n) <= 112);
    if (n?.id !== near?.id) {
      near = n;
      if (n) callbacks.onNearby?.(n.id);
    }
    return n;
  }

  function interact() {
    const node = nearby();
    if (node) { callbacks.onInteract?.(node.id); return; }
    if (collect(forage.find(p => canCollect(p) && distance(hero, p) <= 64))) return;
    encounter(activeMobs.find(p => distance(hero, entity(p, false)) <= 70), 'roam');
  }

  function step(dt) {
    if (frozen || !callbacks.canRun() || !hero) return;
    dt = clamp(dt, 0, .05);
    time += dt; frames++;
    let x = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
    let y = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp'));
    if (x || y) destination = null;
    if (destination?.path.length) {
      const goal = destination.path[0];
      if (distance(hero, goal) < 9) destination.path.shift();
      const next = destination.path[0];
      if (next) { x = next.x - hero.x; y = next.y - hero.y; }
      else {
        const id = destination.id;
        destination = null;
        if (id && nearby()?.id === id) callbacks.onInteract?.(id);
      }
    }
    if (frozen || !callbacks.canRun()) return;
    if (x || y) {
      const speed = (time < dashUntil ? 360 : 225) * (equipped('thunder_wings') ? 1.15 : 1);
      const len = Math.hypot(x, y);
      const stride = Math.min(speed * dt, destination ? len : Infinity);
      const p = resolve(hero.x + x / len * stride, hero.y + y / len * stride, true);
      if (collisionBarriers.some(b => distance(p, b) < b.r + 8.9)) { p.x = hero.x; p.y = hero.y; }
      if (!tracks.length || distance(p, tracks.at(-1)) > 16) tracks.push({ ...hero, until: time + 1.8 });
      Object.assign(hero, p, { face: Math.atan2(y, x), walking: true });
    } else hero.walking = false;
    tracks = tracks.filter(p => p.until > time);
    trails = trails.filter(p => p.until > time);
    nearby();
    collect(forage.find(p => canCollect(p) && distance(hero, p) <= 36));
    const shade = concealed();
    if (!near && game.unlocks?.aperture && time >= immuneUntil) {
      for (const mob of activeMobs) {
        const p = entity(mob, false);
        const d = distance(hero, p);
        if (d < 27 && encounter(mob, 'roam')) return;
        if (inside(p, radius(false, shade)) || (chasers.has(p.id) && d < 200)) {
          const face = Math.atan2(hero.y - p.y, hero.x - p.x);
          const next = resolve(p.x + Math.cos(face) * 132 * dt, p.y + Math.sin(face) * 132 * dt);
          chasers.set(p.id, { ...p, ...next, face });
        } else chasers.delete(p.id);
      }
    }
    if (wanted() && time >= patrolUntil && !(shade && equipped('stealth_scales'))) {
      for (const patrol of patrols.filter(p => open(byId[p.node]))) {
        const p = entity(patrol, true);
        const seen = inside(p, radius(true, shade)) ? (exposure.get(p.id) || 0) + dt : 0;
        exposure.set(p.id, seen);
        if (seen > .65 && encounter(patrol, 'patrol')) return;
      }
    } else exposure.clear();
    const available = forage.find(p => canCollect(p) && distance(hero, p) <= 64);
    const prey = activeMobs.find(p => distance(hero, entity(p, false)) <= 70);
    const label = time < noticeUntil ? notice : near ? '[E] 踏入 · ' + near.name
      : available ? '[E] 拾取 · ' + (D.ITEMS[available.item]?.name || '碎元石')
      : prey ? '[E] 突袭 · ' + D.ENEMIES[prey.enemy].name : shade ? '竹影藏形' : '';
    if (hint.textContent !== label) { hint.textContent = label; hint.hidden = !label; }
  }

  function landmarkTile(img) {
    const tile = document.createElement('canvas');
    tile.width = 312; tile.height = 240;
    const g = tile.getContext('2d');
    const ratio = tile.width / tile.height;
    const sw = Math.min(img.naturalWidth, img.naturalHeight * ratio);
    const sh = sw / ratio;
    g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, tile.width, tile.height);
    g.save(); g.scale(tile.width / 2, tile.height / 2);
    const edge = g.createRadialGradient(1, 1, .57, 1, 1, 1);
    edge.addColorStop(0, '#09100e00'); edge.addColorStop(1, '#09100eda');
    oval(g, 1, 1, 1, 1, edge);
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createRadialGradient(1, 1, .66, 1, 1, 1);
    mask.addColorStop(0, '#fff'); mask.addColorStop(1, '#fff0');
    g.fillStyle = mask; g.fillRect(0, 0, 2, 2);
    g.restore();
    return tile;
  }

  function landmarkArt(g, n) {
    const img = pictures[n.id];
    if (img?.naturalWidth) {
      pictures[n.id + '-tile'] ||= landmarkTile(img);
      g.drawImage(pictures[n.id + '-tile'], n.x - 78, n.y - 104, 156, 120);
    }
    for (const [dx, dy] of [[-71, -24], [70, -14], [-52, 29], [56, 32]]) {
      const flame = Math.sin(time * 4 + dx) + .4 * Math.sin(time * 9 + dy);
      glow(g, n.x + dx, n.y + dy, 29 + flame * 4, '#eaaa555e');
      oval(g, n.x + dx, n.y + dy, 1.6, 2.8 + flame * .4, '#f1c37f');
    }
  }

  function landmarkLabels(g) {
    g.textAlign = 'center';
    for (const n of nodes) {
      if (!open(n)) {
        g.font = '27px serif'; g.fillStyle = '#c0cbb6';
        g.fillText('？', n.x, n.y + 7);
        continue;
      }
      g.font = '15px serif';
      g.fillStyle = '#101715f5'; g.fillRect(n.x - 87, n.y + 62, 174, 25);
      g.strokeStyle = '#a98d60a0'; g.lineWidth = 1; g.strokeRect(n.x - 87, n.y + 62, 174, 25);
      g.fillStyle = '#e2c48b'; g.fillText(n.name, n.x, n.y + 79);
    }
  }

  function seal(g, x, y, r, img, rim, heroSeal = false) {
    const metal = g.createLinearGradient(x - r, y - r, x + r, y + r);
    metal.addColorStop(0, '#edd09a'); metal.addColorStop(.4, rim);
    metal.addColorStop(.73, '#4b301f'); metal.addColorStop(1, rim);
    oval(g, x, y + 5, r + 2, r, '#0b100ee0');
    oval(g, x, y, r, metal);
    oval(g, x, y, r - 2, r - 2, '#281e17');
    oval(g, x, y, r - 3, r - 3, rim);
    oval(g, x, y, r - 4.5, r - 4.5, '#1c2621');
    if (!img?.naturalWidth) return;
    const inset = r - 4.5;
    const size = Math.min(img.naturalWidth, img.naturalHeight * (heroSeal ? .53 : .94));
    const sx = (img.naturalWidth - size) / 2;
    const sy = clamp(img.naturalHeight * (heroSeal ? .34 : .47) - size / 2, 0, img.naturalHeight - size);
    g.save();
    g.beginPath(); g.arc(x, y, inset, 0, Math.PI * 2); g.clip();
    g.drawImage(img, sx, sy, size, size, x - inset, y - inset, inset * 2, inset * 2);
    g.restore();
  }

  function landscape(g) {
    const sx = clamp(Math.floor(-left / zoom), 0, W), sy = clamp(Math.floor(-top / zoom), 0, H);
    const sw = Math.min(W - sx, Math.ceil(width / zoom) + 2), sh = Math.min(H - sy, Math.ceil(height / zoom) + 2);
    if (sw > 0 && sh > 0) g.drawImage(land, sx, sy, sw, sh, sx, sy, sw, sh);
    for (let i = 0; i < 11; i++) waterPath(g, 1464 + i * 9 + (time * 9 % 9), Math.sin(time + i) * 13, '#7b92804d', 1.4);
    for (let i = 0; i < 15; i++) {
      const y = 281 + ((i * 11 + time * 113) % 102);
      stroke(g, [{ x: 1377 + i % 7 * 4, y }, { x: 1380 + i % 7 * 4, y: y + 13 }], '#8cbbb27a', 2);
    }
    for (const n of nodes) {
      if (n.x < sx - 170 || n.x > sx + sw + 170 || n.y < sy - 160 || n.y > sy + sh + 160) continue;
      if (open(n)) {
        landmarkArt(g, n);
      } else {
        for (let i = 0; i < 5; i++) {
          oval(g, n.x + Math.cos(time * .35 + i) * 33, n.y + Math.sin(time * .51 + i) * 38,
            102 - i * 7, 51 - i * 3, i % 2 ? '#243d36e0' : '#182c28dd');
        }
      }
      if (n.id === selectedId && n.id !== main && open(n)) {
        g.strokeStyle = '#c9aa764d'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(n.x, n.y, 94, 66, 0, 0, Math.PI * 2); g.stroke();
      }
      if (n.id === main) {
        glow(g, n.x, n.y, 113, '#e8a84a48');
        g.strokeStyle = '#dfa65c'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(n.x, n.y, 94, 66, 0, time * .8, time * .8 + 2.4); g.stroke();
        for (let i = 0; i < 8; i++) oval(g, n.x - 22 + i * 6, n.y - ((time * 37 + i * 19) % 103), 1.6, 2.7, '#e8a84a');
      }
    }
    for (const p of forage) {
      if (!canCollect(p)) continue;
      glow(g, p.x, p.y, 19 + 4 * Math.sin(time * 4), '#8bc58b67');
      oval(g, p.x, p.y, 3, 3, '#d4dda0');
    }
    for (const p of trails) glow(g, p.x, p.y, 32 * (p.until - time) / .6, '#c5dc83aa');
    for (const p of tracks) {
      oval(g, p.x, p.y + 7, 3, 2, time < dashUntil && equipped('thunder_wings') ? '#6ba99e90' : '#111d18aa');
    }
    const shade = concealed();
    for (const patrol of [false, true]) {
      const list = patrol ? patrols.filter(p => open(byId[p.node])) : activeMobs;
      for (const source of list) {
        const p = entity(source, patrol);
        const alert = !patrol || (wanted() && time >= patrolUntil);
        if (alert) {
          const reach = radius(patrol, shade);
          const ink = g.createRadialGradient(p.x, p.y, 8, p.x, p.y, reach);
          ink.addColorStop(0, patrol ? '#ab634648' : '#bfa57255');
          ink.addColorStop(.68, patrol ? '#ab634630' : '#bfa57230');
          ink.addColorStop(1, '#ad805700');
          g.fillStyle = ink;
          g.beginPath(); g.moveTo(p.x, p.y);
          g.arc(p.x, p.y, reach, p.face - .68, p.face + .68); g.fill();
        }
        seal(g, p.x, p.y - 5, 17, pictures[p.enemy], patrol && alert ? '#a9513d' : '#ac8052');
      }
    }
    const goal = destination?.path.at(-1);
    if (goal) {
      g.strokeStyle = '#a2c2a1'; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(goal.x, goal.y, 11 + Math.sin(time * 6) * 3, 7, 0, 0, Math.PI * 2); g.stroke();
    }

    function stalk(p) {
      if (p.x < sx - 50 || p.x > sx + sw + 50 || p.y < sy - 45 || p.y > sy + sh + 90) return;
      const sway = Math.sin(time * 1.6 + p.x) * 9;
      for (let i = -1; i <= 1; i++) {
        const x = p.x + i * 7, y = p.y - p.h + Math.abs(i) * 10;
        g.beginPath(); g.moveTo(x, p.y); g.quadraticCurveTo(x + sway * .3, y + 20, x + sway + i * 5, y);
        g.strokeStyle = i ? '#365d49' : '#587959'; g.lineWidth = 2.5; g.stroke();
        for (let j = 0; j < 3; j++) {
          const side = j % 2 ? -1 : 1;
          g.beginPath(); g.moveTo(x + sway, y + j * 9);
          g.quadraticCurveTo(x + sway + side * 10, y - 8 + j * 9, x + sway + side * 21, y + j * 9 - 3);
          g.quadraticCurveTo(x + sway + side * 14, y + 4 + j * 9, x + sway, y + j * 9);
          g.fillStyle = j % 2 ? '#315646' : '#496e54'; g.fill();
        }
      }
    }
    bamboo.forEach(p => { if (p.y <= hero.y) stalk(p); });
    const bob = hero.walking ? Math.sin(time * 22) * 2 : 0;
    g.save(); g.translate(hero.x, hero.y + bob);
    g.globalAlpha = shade ? .79 : 1;
    glow(g, Math.cos(hero.face) * 17, Math.sin(hero.face) * 17, 38, '#e4af625c');
    g.save(); g.rotate(hero.face + Math.PI / 2);
    g.beginPath(); g.moveTo(-11, 2); g.quadraticCurveTo(-13, 14, -19, 25);
    g.quadraticCurveTo(1, 20, 17, 29); g.quadraticCurveTo(12, 13, 10, 2);
    g.fillStyle = '#101a17d9'; g.fill();
    if (time < dashUntil) oval(g, 0, 25, 11, 18, '#10191788');
    g.restore();
    seal(g, 0, -6, 21, pictures.hero, '#bc8b4d', true);
    g.restore();
    bamboo.forEach(p => { if (p.y > hero.y) stalk(p); });

    if (chapter >= 9) {
      for (let i = 0; i < 32; i++) oval(g, 1590 + i * 9, 1200 - (i * 37 + time * 33) % 197, 2, 3, '#ad4e3580');
    }
    if (chapter >= 12) {
      if (open(byId.bloodspring)) glow(g, 1100, 1080, 120 + Math.sin(time * 3) * 20, '#a237435b');
      for (let i = 0; i < 38; i++) oval(g, 390 + (i * 29 + time * 16) % 250, 300 + (i * 41 + time * 25) % 220, 2, 2, '#bed4d39c');
    }
    for (let i = 0; i < 22; i++) {
      const p = roadPoints[(i * 57) % roadPoints.length], phase = (time + i * .37) % 1.8;
      g.beginPath(); g.ellipse(p.x, p.y + 16, 2 + phase * 8, 1 + phase * 3, 0, 0, Math.PI * 2);
      g.lineWidth = 1; g.strokeStyle = 'rgba(170, 194, 179,' + (.25 * (1 - phase / 1.8)) + ')'; g.stroke();
    }
  }

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = host.clientWidth; height = host.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    }
    const pad = callbacks.insets?.() || {};
    const right = (pad.right || 0), bottom = pad.bottom || 0, ceiling = pad.top || 0;
    const cx = (width - right) * .5, cy = (height - bottom + ceiling) * .5;
    left = cx - camera.x * zoom; top = cy - camera.y * zoom;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#0d1110'; ctx.fillRect(0, 0, width, height);
    ctx.save(); ctx.translate(left, top); ctx.scale(zoom, zoom); landscape(ctx); ctx.restore();

    const mist = ctx.createLinearGradient(0, 0, width, height);
    mist.addColorStop(0, chapter >= 5 && chapter < 9 ? '#182b25af' : '#28483e65');
    mist.addColorStop(.5, '#203c3410'); mist.addColorStop(1, '#13231e88');
    ctx.fillStyle = mist; ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 5; i++) {
      const x = (time * (14 + i) + i * 321) % (width + 450) - 200, y = ceiling + i * height / 5.5;
      glow(ctx, x, y, 153, chapter >= 5 && chapter < 9 ? '#687d6548' : '#4e6f5e29');
    }
    const rain = chapter >= 9 && chapter < 12 ? 112 : chapter >= 5 && chapter < 9 ? 36 : 75;
    ctx.beginPath();
    for (let i = 0; i < rain; i++) {
      const x = ((i * 129.11 - time * 98) % width + width) % width;
      const y = (i * 83.53 + time * 319) % height;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 17);
    }
    ctx.strokeStyle = '#bdc8bb46'; ctx.lineWidth = 1; ctx.stroke();
    if (chapter >= 5 && chapter < 9) {
      for (let i = 0; i < 14; i++) oval(ctx, (i * 89 + time * 9) % width, (i * 49 + time * 6) % height, 1.7, 1.7, '#cebd7777');
    }
    if (chapter >= 9 && chapter < 12 && time % 17 > 16.87) {
      ctx.fillStyle = '#9fb6b815'; ctx.fillRect(0, 0, width, height);
    }
    ctx.save(); ctx.translate(left, top); ctx.scale(zoom, zoom);
    landmarkLabels(ctx);
    ctx.restore();
    const quest = byId[main];
    if (quest) {
      const x = quest.x * zoom + left, y = quest.y * zoom + top;
      const dx = x - cx, dy = y - cy;
      const marginX = Math.max(25, cx - 48), marginY = Math.max(25, (height - bottom - ceiling) / 2 - 33);
      const edge = Math.max(Math.abs(dx) / marginX, Math.abs(dy) / marginY);
      if (edge > 1) {
        const ax = cx + dx / edge, ay = cy + dy / edge, angle = Math.atan2(dy, dx);
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(angle);
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7); ctx.closePath();
        ctx.fillStyle = '#dfb772'; ctx.fill(); ctx.restore();
        ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ead09a';
        ctx.fillText(Math.round(distance(hero, quest)) + ' 步', ax, ay + 21);
      }
    }
    if (splashUntil > time) {
      ctx.fillStyle = 'rgba(11, 23, 20,' + ((splashUntil - time) * 3.4) + ')';
      ctx.fillRect(0, 0, width, height);
    }
    mini.drawImage(mapBase, 0, 0);
    const dot = (p, r, color) => oval(mini, p.x / W * 196, p.y / H * 140, r, r, color);
    for (const n of nodes) dot(n, n.id === main ? 4 + Math.sin(time * 5) : 3.3, n.id === main ? '#e59a5e' : open(n) ? '#c9ae75' : '#425850');
    forage.forEach(p => { if (canCollect(p)) dot(p, 1.6, '#a8d294'); });
    if (wanted() && time >= patrolUntil) patrols.forEach(p => { if (open(byId[p.node])) dot(entity(p, true), 2, '#bb5342'); });
    dot(hero, 3, '#fff1cd');
  }

  function tick(now) {
    raf = null;
    if (!requested || !callbacks.canRun()) { freeze(); return; }
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now; step(dt);
    if (frozen || !callbacks.canRun()) { freeze(); return; }
    const blend = 1 - Math.exp(-Math.min(dt, .05) * 13);
    camera.x += (hero.x - camera.x) * blend;
    camera.y += (hero.y - camera.y) * blend;
    draw();
    if (raf === null) raf = requestAnimationFrame(tick);
  }

  function freeze() {
    frozen = true; keys.clear(); last = null;
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }

  function refresh() {
    if (!requested || !game || !callbacks.canRun()) { freeze(); return; }
    frozen = false;
    if (raf === null) raf = requestAnimationFrame(tick);
  }

  function teleportTo(id, opts = {}) {
    const n = byId[id];
    if (!hero || !n || !open(n)) return false;
    Object.assign(hero, { x: n.x, y: n.y, walking: false });
    camera = { ...hero }; destination = null; tracks = []; exposure.clear();
    if (opts.animate !== false) splashUntil = time + .22;
    chasers.clear();
    near = n;
    if (opts.notify !== false) callbacks.onNearby?.(n.id);
    return true;
  }

  function keydown(event) {
    if (frozen || !callbacks.canRun() || event.altKey || event.ctrlKey || event.metaKey) return false;
    const code = event.code;
    if (movement.includes(code)) {
      if (!event.repeat) keys.add(code);
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!event.repeat && time >= dashReady) {
        dashUntil = time + 1.2; dashReady = time + (equipped('thunder_wings') ? 2.2 : 3.2);
      }
    } else if (code === 'KeyE' || code === 'Space') {
      if (code === 'Space' && event.target?.closest?.('button, summary, a')) return false;
      if (!event.repeat) interact();
    } else return false;
    event.preventDefault();
    return true;
  }

  window.GzrWorld = {
    mount(container, bridge) {
      if (host) return;
      host = container; callbacks = bridge;
      canvas = host.querySelector('#world-canvas'); map = host.querySelector('#world-minimap');
      hint = host.querySelector('#world-interaction');
      ctx = canvas.getContext('2d'); mini = map.getContext('2d');
      buildTerrain();
      for (const n of nodes) { pictures[n.id] = new Image(); pictures[n.id].src = art[n.id] || n.img; }
      for (const id of new Set([...patrols, ...mobs].map(p => p.enemy))) {
        pictures[id] = new Image(); pictures[id].src = D.ENEMIES[id].img;
      }
      pictures.hero = new Image(); pictures.hero.src = D.ART + '/portraits/portrait_fangyuan_v01.png';
      canvas.addEventListener('click', event => {
        if (frozen || !callbacks.canRun()) return;
        const rect = canvas.getBoundingClientRect();
        const point = { x: (event.clientX - rect.left - left) / zoom, y: (event.clientY - rect.top - top) / zoom };
        const node = nodes.find(n => distance(point, { x: n.x, y: n.y - 30 }) < 75);
        if (node && !open(node)) { message('山岚深锁，待缘法既至方可踏入'); return; }
        if (node && distance(hero, node) <= 112) { callbacks.onInteract?.(node.id); return; }
        destination = { id: node?.id, path: routeTo(node || point) };
        if (!destination.path.length) { destination = null; message('前方山崖阻路'); }
      });
      map.addEventListener('click', event => {
        if (frozen || !callbacks.canRun()) return;
        const rect = map.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width * 196;
        const y = (event.clientY - rect.top) / rect.height * 140;
        const nearest = nodes.map(n => ({ n, d: Math.hypot(n.x / W * 196 - x, n.y / H * 140 - y) }))
          .sort((a, b) => a.d - b.d)[0];
        if (nearest?.d <= 9) {
          if (teleportTo(nearest.n.id)) canvas.focus({ preventScroll: true });
          else message('山岚深锁，待缘法既至方可踏入');
        }
      });
      window.addEventListener('keyup', e => keys.delete(e.code));
      window.addEventListener('blur', () => keys.clear());
      const observer = new MutationObserver(refresh);
      observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'open', 'hidden'] });
      document.addEventListener('visibilitychange', refresh);
    },
    sync(snapshot) {
      const changed = game !== snapshot.game;
      game = snapshot.game; unlocked = snapshot.unlockedSet; main = snapshot.mainTarget; chapter = snapshot.mainStep;
      selectedId = snapshot.selectedNodeId;
      const locationChanged = locId !== game.loc;
      locId = game.loc;
      collisionBarriers = [...cliffs, ...nodes.filter(n => !open(n)).map(n => ({ ...n, r: 106, fog: true }))];
      if (changed || !hero) {
        const loc = byId[game.loc] || nodes[0];
        const saved = game.worldPosition;
        const point = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) ? resolve(saved.x, saved.y) : loc;
        hero = { x: point.x, y: point.y, face: Math.PI / 2, walking: false };
        camera = { ...hero }; near = distance(hero, loc) <= 112 ? loc : null; tracks = []; trails = []; destination = null;
        time = 0; dashUntil = 0; dashReady = 0; patrolUntil = 0; immuneUntil = 0;
        noticeUntil = 0; splashUntil = 0; exposure.clear(); chasers.clear(); keys.clear();
      }
      if (!changed && locationChanged && byId[locId] && distance(hero, byId[locId]) > 112) {
        teleportTo(locId, { notify: false });
      }
      daily();
      refresh();
    },
    teleportTo,
    focusOnHero() { if (hero) camera = { ...hero }; },
    clearTravel() { destination = null; splashUntil = 0; },
    grantGrace(kind) {
      if (kind === 'patrol') patrolUntil = time + 20;
      else immuneUntil = time + 5;
    },
    getPosition() { return hero && { x: hero.x, y: hero.y }; },
    zoomBy(factor) { zoom = clamp(zoom * factor, .75, 1.45); },
    keydown,
    pause() { requested = false; freeze(); },
    resume() { requested = true; refresh(); },
    _debug: {
      getState: () => ({ hero: { ...hero }, camera: { ...camera }, keys: [...keys], frozen, frames, time,
        dashReady, dashUntil, patrolUntil, forage: forage.map(p => ({ ...p })), mobs: activeMobs.map(p => ({ ...p })),
        cliffs: cliffs.map(p => ({ ...p })), zoom, chapter }),
      forceStep: (dt = 1 / 60) => { step(dt); if (!frozen && callbacks.canRun()) draw(); },
      teleportTo,
      triggerForage: id => collect(forage.find(p => p.id === id)),
      triggerPatrol: () => wanted() && encounter(patrols[0], 'patrol'),
      triggerRoam: () => encounter(activeMobs[0], 'roam'),
    },
  };
})();
