(() => {
  'use strict';

  const moves = [
    {
      id: 'ink', name: '飞白截脉', number: '壹', hit: 0.385, launch: 0.23, recoil: 17,
      line: '一笔横断，余墨落印。',
      use: '适合菌拳、截脉等需要立刻读出命中的招式。',
      beats: [['压笔', '施术者后撤蓄力，墨线聚于掌前。'], ['出锋', '枯笔横扫，飞白将斩击方向留在空中。'], ['收笔', '墨点飞离，朱印短暂停在锋尾。']]
    },
    {
      id: 'spore', name: '菌丝寄生', number: '贰', hit: 0.56, launch: 0.16, recoil: 8,
      line: '菌丝贴地，攀身结孢。',
      use: '适合毒伞菇的持续腐蚀。菌丝攀上目标后，孢囊仍留在身侧。',
      beats: [['引菌', '一束菌丝从掌前垂落，沿湿土分叉。'], ['附体', '丝尖从下方攀上腐背菌蟾，宿主身体一缩。'], ['散孢', '伞盖舒张，细小孢尘随气流散去。']]
    },
    {
      id: 'seal', name: '符箓封窍', number: '叁', hit: 0.62, launch: 0.24, recoil: 11,
      line: '三符列阵，朱印合锁。',
      use: '适合封窍、禁制或重招。三符同时扣合的一拍可对应状态生效。',
      beats: [['起符', '旧金符纸在施术者身前立起。'], ['围窍', '三符错峰飞抵，在目标周围对位。'], ['合印', '符阵骤然收紧，朱砂印痕留在阵心。']]
    }
  ];
  const duration = 1800;
  const endHold = 450;
  const byId = id => document.getElementById(id);
  const from = { x: 160, y: 178 }, to = { x: 480, y: 165 };
  const scene = { from, to };
  const art = {};
  const previews = [];
  let current = moves[1], comparing = false;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed = playing ? 0 : current.hit * duration;
  let speed = 1, ready = false, previousTime = null, needsDraw = true;

  for (const move of moves) {
    const option = document.createElement('button');
    option.className = 'choice';
    option.innerHTML = '<span class="index">' + move.number + '</span><span><strong>' + move.name + '</strong><small>' + move.line + '</small></span><span class="arrow" aria-hidden="true">↗</span>';
    option.addEventListener('click', () => choose(move));
    document.querySelector('.options').append(option);

    const tile = document.createElement('button');
    tile.className = 'comp';
    tile.title = '细看' + move.name;
    tile.innerHTML = '<canvas width="640" height="320"></canvas><span class="comp-head"><span class="index">' + move.number + '</span><span class="comp-name">' + move.name + '</span><span class="arrow">↗</span></span><small>' + move.line + '</small>';
    tile.addEventListener('click', () => { choose(move); setCompare(false); byId('focus').focus(); });
    byId('compare').append(tile);
    previews.push({ move, canvas: tile.querySelector('canvas'), option });
  }

  function choose(move) {
    current = move;
    for (const preview of previews) preview.option.setAttribute('aria-pressed', String(preview.move === move));
    byId('note').innerHTML = '<div><h2>' + move.name + '</h2><p>' + move.use + '</p></div><div class="beats">' +
      move.beats.map(([name, text]) => '<div class="beat"><b>' + name + '</b><p>' + text + '</p></div>').join('') + '</div>';
    byId('stage').setAttribute('aria-label', move.name + '，' + move.line);
    needsDraw = true;
  }

  function setCompare(value) {
    comparing = value;
    byId('single').hidden = value;
    byId('note').hidden = value;
    byId('compare').hidden = !value;
    byId('all').setAttribute('aria-pressed', String(value));
    byId('focus').setAttribute('aria-pressed', String(!value));
    needsDraw = true;
  }

  byId('all').onclick = () => setCompare(true);
  byId('focus').onclick = () => setCompare(false);
  const updatePlay = () => { byId('play').textContent = playing ? 'Ⅱ　暂停' : '▷　播放'; };
  byId('play').onclick = () => {
    if (!playing && elapsed >= duration) elapsed = 0;
    playing = !playing;
    previousTime = null;
    updatePlay();
  };
  byId('scrub').oninput = event => {
    playing = false;
    elapsed = Number(event.target.value);
    needsDraw = true;
    updatePlay();
    if (ready) render();
  };
  byId('restart').onclick = () => {
    elapsed = 0;
    playing = true;
    previousTime = null;
    updatePlay();
  };
  byId('speed').onclick = event => {
    speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1;
    event.currentTarget.textContent = speed + '×';
  };
  window.addEventListener('resize', () => { needsDraw = true; });
  document.addEventListener('visibilitychange', () => { previousTime = null; });

  function loadArt(key) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { art[key] = img; resolve(); };
      img.onerror = () => reject(new Error('缺少原画 ' + key));
      img.src = 'assets/' + key + '.jpg';
    });
  }

  function portrait(img) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 384;
    const g = canvas.getContext('2d');
    g.drawImage(img, 0, 0, 384, 384);
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createRadialGradient(192, 196, 76, 192, 192, 198);
    fade.addColorStop(0, '#000');
    fade.addColorStop(0.59, 'rgba(0,0,0,.97)');
    fade.addColorStop(1, 'transparent');
    g.fillStyle = fade;
    g.fillRect(0, 0, 384, 384);
    return canvas;
  }

  function background(img) {
    const canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 480;
    const g = canvas.getContext('2d');
    const width = img.height * 2;
    g.drawImage(img, (img.width - width) / 2, 0, width, img.height, 0, 0, 960, 480);
    g.fillStyle = 'rgba(14,22,15,.15)';
    g.fillRect(0, 0, 960, 480);
    const shade = g.createLinearGradient(0, 100, 0, 480);
    shade.addColorStop(0, 'transparent'); shade.addColorStop(1, 'rgba(12,18,14,.68)');
    g.fillStyle = shade; g.fillRect(0, 0, 960, 480);
    return canvas;
  }

  function drawActor(g, img, x, y, size, angle, squeeze) {
    g.save();
    g.translate(x, y); g.rotate(angle); g.scale(1 + squeeze, 1 - squeeze);
    g.drawImage(img, -size / 2, -size / 2, size, size);
    g.restore();
  }
  const pulse = (t, start, end) => t > start && t < end ? Math.sin(Math.PI * (t - start) / (end - start)) ** 2 : 0;
  function draw(canvas, move, t) {
    const width = Math.max(2, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2) / 2) * 2);
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = width / 2;
    }
    const g = canvas.getContext('2d');
    g.setTransform(width / 640, 0, 0, width / 640, 0, 0);
    g.drawImage(art.landscape, 0, 0, 640, 320);
    const prep = pulse(t, 0, move.launch);
    const cast = pulse(t, move.launch - 0.04, move.hit + 0.08);
    const sinceHit = Math.max(0, t - move.hit);
    const recoil = Math.sin(sinceHit * 36) * Math.exp(-sinceHit * 14) * (1 - t);
    drawActor(g, art.hero, 137 - 7 * prep + 11 * cast, 161 + 4 * prep, 202, 0.035 * prep - 0.04 * cast, 0.015 * prep);
    drawActor(g, art.foe, 488 + move.recoil * recoil, 168 - 4 * recoil, 195, 0.07 * recoil, -0.06 * recoil);
    g.save();
    window.MotionStudies[move.id](g, t, scene);
    g.restore();
  }

  function render() {
    const ms = Math.min(duration, elapsed), t = ms / duration;
    if (comparing) for (const { canvas, move } of previews) draw(canvas, move, t);
    else draw(byId('stage'), current, t);
    byId('scrub').value = Math.round(ms);
    byId('elapsed').value = (ms / 1000).toFixed(2);
    needsDraw = false;
  }
  function frame(now) {
    if (!document.hidden) {
      if (playing && previousTime !== null) elapsed = (elapsed + (now - previousTime) * speed) % (duration + endHold);
      if (playing || needsDraw) render();
      previousTime = now;
    }
    requestAnimationFrame(frame);
  }

  choose(current);
  updatePlay();
  Promise.all(['hero_stage1', 'wild_rot_toad', 'bg_rot_mire'].map(loadArt)).then(() => {
    art.landscape = background(art.bg_rot_mire);
    art.hero = portrait(art.hero_stage1);
    art.foe = portrait(art.wild_rot_toad);
    ready = true;
    requestAnimationFrame(frame);
  }).catch(error => { byId('note').textContent = error.message; });
})();
