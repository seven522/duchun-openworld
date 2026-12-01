(() => {
  'use strict';

  const D = window.GzrData, S = window.GzrSystems, B = window.GzrBattle;
  const audio = window.GzrAudio;
  const byId = id => document.getElementById(id);
  const field = byId('field'), records = byId('records');
  const buttons = [...document.querySelectorAll('button[data-act]')];
  const slots = ['rot', 'bone', 'volt'];
  const skills = ['toxic_umbrella', 'bone_lichen', 'volt_thread'];
  const effects = ['叠加腐斑', '震敌护身', '雷击破招'];
  const keys = { q: 'rot', w: 'bone', e: 'volt', z: 'fist', x: 'rest', ' ': 'end' };
  const images = Object.create(null);
  const files = {
    duel_mire_court: 'jpg', duel_cultivator: 'png', duel_mire_toad: 'png', duel_spell_ink: 'png',
    gu_toxic_umbrella: 'jpg', gu_bone_lichen: 'jpg', gu_volt_thread: 'jpg'
  };
  let session, lockUntil = 0, resultAt = Infinity, lastFrame = 0, loading = true;

  function artSource(key) {
    return window.GzrAssets?.[key] || 'assets/' + key + '.' + files[key];
  }

  function loadArt(key) {
    return new Promise(resolve => {
      const img = new Image();
      images[key] = img;
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = artSource(key);
    });
  }

  function newFight() {
    // This world lives only for this encounter, including battle rule side effects.
    const world = window.GzrWorld.createWorld(D.ORIGINS[0].id);
    world.guBag = skills.map((id, i) => S.createGuInstance(id, { day: 1, hunger: 92, isVital: i === 0 }));
    world.equippedGu = world.guBag.map(gu => gu.uid);
    const toad = D.WILD_ENEMIES.find(enemy => enemy.id === 'w_mire_toad');
    session = B.createSession(world, { ...toad, atk: 18 }, { hpScale: 2.25, minimalHud: true });
    lockUntil = 0; resultAt = Infinity;
    byId('result').hidden = true;
    byId('feedback').textContent = '每回合可出招两次，行动用尽后敌方还手。';
    syncHud();
  }

  function gauge(side, actor) {
    byId(side + '-hp').textContent = Math.ceil(actor.hp) + ' / ' + actor.maxHp;
    byId(side + '-meter').style.width = Math.max(0, 100 * actor.hp / actor.maxHp) + '%';
  }

  function inputReady() {
    return !loading && !session.done && session.phase === 'player' && session.hero.ap > 0 && session.time >= lockUntil;
  }

  function syncHud() {
    const { hero, enemy, phase, done } = session;
    gauge('hero', hero); gauge('foe', enemy);
    byId('ap').textContent = '◆'.repeat(hero.ap) + '◇'.repeat(Math.max(0, hero.maxAp - hero.ap));
    byId('ap').setAttribute('aria-label', hero.ap + ' 点可用');
    byId('mana').textContent = Math.floor(hero.essence) + ' / ' + hero.maxEssence;
    byId('armor').textContent = Math.ceil(hero.shield);
    byId('corrosion').textContent = Math.round(hero.corrosion) + '%';
    byId('round').textContent = '第 ' + session.turn + ' 合';
    byId('phase').textContent = loading ? '备战' : done ? '战毕' : phase === 'player' ? '我方出手' : '敌方出手';
    const intent = enemy.intent;
    byId('intent').textContent = done ? '交手已毕' : enemy.stunTurns > 0 ? '失衡，暂时无法行动' :
      enemy.essence < (intent?.essenceCost || 0) ? '真元将尽，扑击减弱' :
      intent.name + (intent.interruptible ? ' · 可用雷击打断' : '');
    const marks = [];
    if (enemy.rotStacks) marks.push('腐斑 ×' + enemy.rotStacks);
    if (enemy.voltLag) marks.push('雷滞 ×' + enemy.voltLag);
    if (enemy.boneMark) marks.push('骨压 ×' + enemy.boneMark);
    byId('affliction').textContent = marks.join(' · ');
    for (const button of buttons) {
      const i = slots.indexOf(button.dataset.act);
      let disabled = !inputReady();
      if (i >= 0) {
        const slot = session.guSlots[i], cost = B.getGuEssenceCost(session, slot);
        const note = slot.cdLeft ? '冷却 ' + slot.cdLeft + ' 回合' : hero.essence < cost ? '缺真元' : effects[i];
        button.querySelector('small').textContent = note + ' · ' + cost + ' 元';
        button.title = slot.tpl.desc + ' 每次消耗 1 行动、' + cost + ' 真元。';
        disabled ||= slot.cdLeft > 0 || hero.essence < cost || !S.canCommandGu(session.state, slot.inst).ok;
      }
      button.disabled = disabled;
    }
    if (records.open) fillRecords();
  }

  function act(key) {
    if (!inputReady() || records.open) return;
    const i = slots.indexOf(key);
    let result;
    if (i >= 0) result = B.castGu(session, i);
    else if (key === 'fist') result = B.basicFist(session);
    else if (key === 'rest') result = B.meditate(session);
    else if (key === 'end') result = B.endPlayerTurn(session, false);
    if (!result) return;
    byId('feedback').textContent = result.ok ? '' : result.msg;
    if (result.ok && key !== 'end') lockUntil = session.time + 0.69;
    if (session.done) resultAt = session.time + 1.05;
    syncHud();
  }

  function fillRecords() {
    const items = session.logs.map(message => {
      const li = document.createElement('li'); li.textContent = message; return li;
    });
    byId('events').replaceChildren(...items);
  }

  function showResult() {
    const won = session.won;
    byId('outcome').textContent = won ? '试剑得胜' : '败退山门';
    byId('summary').textContent = session.turn + ' 回合 · 施术 ' + session.castCount + ' 次 · 剩余气血 ' + Math.ceil(session.hero.hp);
    byId('result').hidden = false;
    if (!records.open) byId('again').focus({ preventScroll: true });
    if (won) audio?.win?.();
  }

  function frame(now) {
    const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    const oldPhase = session.phase, oldTurn = session.turn, wasDone = session.done;
    const beforeLock = session.time < lockUntil;
    B.step(session, dt);
    if (session.turn !== oldTurn) lockUntil = session.time + 0.58;
    if (!session.done && session.phase === 'player' && session.hero.ap === 0 && session.time >= lockUntil)
      B.endPlayerTurn(session, false);
    if (session.done && !wasDone) resultAt = session.time + 1.05;
    if (session.phase !== oldPhase || session.turn !== oldTurn || wasDone !== session.done || beforeLock !== (session.time < lockUntil))
      syncHud();
    if (resultAt !== Infinity && session.time >= resultAt) { resultAt = Infinity; showResult(); }
    B.render(session, field, images);
    requestAnimationFrame(frame);
  }

  function unlockSound() { audio?.unlock?.(); }
  document.addEventListener('pointerdown', unlockSound, { passive: true });
  document.addEventListener('keydown', event => {
    unlockSound();
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || records.open || !byId('result').hidden) return;
    const key = keys[event.key.toLowerCase()];
    if (key) { event.preventDefault(); act(key); }
  });
  buttons.forEach(button => button.addEventListener('click', () => act(button.dataset.act)));
  byId('sound').onclick = event => {
    const enabled = audio.toggle();
    event.currentTarget.textContent = enabled ? '音效开' : '音效关';
    event.currentTarget.setAttribute('aria-pressed', String(enabled));
    if (enabled) { unlockSound(); audio.click(); }
  };
  byId('again').onclick = () => { newFight(); buttons[0].focus({ preventScroll: true }); };
  byId('log-open').onclick = () => { fillRecords(); records.showModal(); };
  byId('log-close').onclick = () => records.close();
  records.addEventListener('click', event => {
    if (event.target !== records) return;
    const r = records.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) records.close();
  });
  document.addEventListener('visibilitychange', () => { lastFrame = 0; });

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(2, Math.round(field.clientWidth * ratio));
    if (field.width !== width) { field.width = width; field.height = Math.round(width * 340 / 780); }
  }
  new ResizeObserver(resize).observe(field);
  newFight(); resize();
  const pendingArt = Object.keys(files).map(loadArt);
  window.GzrSpells.setAtlas(images.duel_spell_ink, 'source-over');
  const artCache = window.GzrAssets;
  const sheet = artCache?.duel_spell_ink || 'assets/duel_spell_ink.png';
  document.documentElement.style.setProperty('--spell-sheet', 'url("' + sheet + '")');
  Promise.all(pendingArt).then(() => { loading = false; syncHud(); });
  requestAnimationFrame(frame);
})();
