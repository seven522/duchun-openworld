(() => {
  'use strict';

  const D = window.GzrData;
  const S = window.GzrSystems;
  const W = window.GzrWorld;
  const B = window.GzrBattle;
  const M = window.GzrMap;
  const A = window.GzrAudio;
  const el = id => document.getElementById(id);
  const pct = n => Math.round(n * 100);
  const numerals = ['零', '一', '二', '三', '四', '五', '六'];
  const rankText = n => `${numerals[n] || n}转`;
  const shortcuts = ['Q', 'W', 'E', 'R', 'T'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const disabled = value => value ? 'disabled' : '';
  const heroKey = stats => stats.mutStage >= 3 ? 'hero_stage3' : stats.mutStage >= 1 ? 'hero_stage2' : 'hero_stage1';
  const icon = name => `<svg aria-hidden='true'><use href='#ink-${name}'/></svg>`;
  const pill = (text, tone = '') => `<span class='pill pill-${tone}'>${esc(text)}</span>`;
  const pathPill = path => pill(D.PATHS[path].short, path);
  const heading = (title, note = '') => `<h3 class='book-heading'>${esc(title)}${note ? `<small>${esc(note)}</small>` : ''}</h3>`;
  const action = (label, hook, value, tone = '', off = false) => `<button class='act-btn ${tone}' data-${hook}='${esc(value)}' ${disabled(off)}>${esc(label)}</button>`;
  const IMG_CACHE = Object.create(null);

  function preloadArtKey(key) {
    if (!key) return null;
    if (!IMG_CACHE[key]) {
      const img = new Image();
      img.src = window.GzrAssets?.[key] || `assets/${key}.jpg`;
      IMG_CACHE[key] = img;
    }
    return IMG_CACHE[key];
  }
  function renderArtBox(key, label, size = '') {
    return `<span class='art-box ${size}'><span>${esc(label)}</span>${key ? `<img data-art='${esc(key)}' alt=''/>` : ''}</span>`;
  }
  function hydrateArt(root) {
    root.querySelectorAll('img[data-art]').forEach(img => {
      const source = preloadArtKey(img.dataset.art);
      if (source && img.getAttribute('src') !== source.src) img.src = source.src;
    });
  }
  document.addEventListener('error', e => {
    if (e.target instanceof HTMLImageElement && e.target.hasAttribute('data-art')) e.target.hidden = true;
  }, true);
  ['hero_stage1', 'hero_stage2', 'hero_stage3', 'boss_mire_hydra', 'boss_bone_treant', 'boss_blood_fiend', 'boss_volt_matriarch', 'boss_ancient_mother'].forEach(preloadArtKey);

  const loaded = S.loadSlot(S.getActiveSlot());
  let chosenOrigin = Boolean(loaded);
  let state = loaded || W.createWorld('reborn_c');
  let activeBattle = null;
  let controlsSession = null;
  let activeExpedition = null;
  let activeAuction = null;
  let currentModalKind = null;
  let currentModalContext = null;
  let refineUseCalm = true;
  let kmDraftSlot = 0;
  let kmDraftCore = null;
  let kmDraftAux = [];
  let speedBeforeModal = null;
  let returnFocus = null;
  const camera = { x: state.player.x, y: state.player.y, zoom: 0.92 };
  const keys = {};
  let hoverTarget = null;
  let dragPan = null;
  let pendingInteract = null;
  let saveTimer = 0;
  let worldTime = 0;
  const worldCanvas = el('worldCanvas');
  const battleCanvas = el('battleCanvas');
  const modalIds = ['originModal', 'battleModal', 'mainModal'];
  const visibleModal = () => modalIds.map(el).find(node => !node.classList.contains('hidden'));
  function resizeCanvas() {
    worldCanvas.width = window.innerWidth;
    worldCanvas.height = window.innerHeight;
  }
  function positionNotes() {
    document.documentElement.style.setProperty('--hud-bottom', `${Math.ceil(el('topHud').getBoundingClientRect().bottom) + 9}px`);
    document.documentElement.style.setProperty('--dock-space', `${Math.ceil(innerHeight - el('bottomDock').getBoundingClientRect().top) + 9}px`);
  }
  window.addEventListener('resize', () => { resizeCanvas(); positionNotes(); });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(positionNotes);
    observer.observe(el('topHud'));
    observer.observe(el('bottomDock'));
  }
  if (window.matchMedia('(max-width:800px), (max-height:560px)').matches) {
    document.querySelectorAll('.floating-card details').forEach(note => { note.open = false; });
  }
  resizeCanvas();

  function toast(message) {
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    el('toastStack').appendChild(node);
    setTimeout(() => node.remove(), 3400);
  }
  function syncSpeedButtons() {
    [0, 1, 2].forEach(v => {
      const btn = el('btnSpeed' + v);
      btn.classList.toggle('active', state.speed === v);
      btn.setAttribute('aria-pressed', String(state.speed === v));
    });
  }
  function persist(slot = S.getActiveSlot()) {
    if (chosenOrigin) S.saveSlot(speedBeforeModal === null ? state : { ...state, speed: speedBeforeModal }, slot);
  }
  function pauseForModal() {
    if (speedBeforeModal === null) speedBeforeModal = state.speed;
    state.speed = 0;
    Object.keys(keys).forEach(k => { delete keys[k]; });
    syncSpeedButtons();
  }
  function resumeAfterModal() {
    if (activeBattle || visibleModal() || speedBeforeModal === null) return;
    state.speed = speedBeforeModal;
    speedBeforeModal = null;
    syncSpeedButtons();
  }
  function syncLayers() {
    const top = visibleModal();
    ['worldCanvas', 'topHud', 'onboardingBox', 'miniLogBox', 'bottomDock'].forEach(id => { el(id).inert = Boolean(top); });
    modalIds.forEach(id => { el(id).inert = Boolean(top && top !== el(id)); });
  }
  function showLayer(id, headingId) {
    const opening = el(id).classList.contains('hidden');
    if (!visibleModal()) returnFocus = document.activeElement;
    el(id).classList.remove('hidden');
    syncLayers();
    if (opening && visibleModal() === el(id)) el(headingId).focus({ preventScroll: true });
  }
  function hideLayer(id) {
    el(id).classList.add('hidden');
    syncLayers();
    const top = visibleModal();
    if (top) top.querySelector('h2')?.focus({ preventScroll: true });
    else {
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }
  }
  function openModal(title, sub, html, kind, ctx = null) {
    const modal = el('mainModal');
    const body = el('modalBody');
    const section = typeof ctx === 'string' ? ctx : ctx?.tab || '';
    const samePage = !modal.classList.contains('hidden') && currentModalKind === kind && modal.dataset.section === section;
    const scroll = samePage ? body.scrollTop : 0;
    const focused = samePage && body.contains(document.activeElement) ? document.activeElement : null;
    const focusId = focused?.id;
    const hook = focused && Object.entries(focused.dataset)[0];
    pauseForModal();
    currentModalKind = kind;
    currentModalContext = ctx;
    modal.dataset.folio = kind;
    modal.dataset.section = section;
    el('modalTitle').textContent = title;
    el('modalSub').textContent = sub;
    body.innerHTML = html;
    hydrateArt(body);
    showLayer('mainModal', 'modalTitle');
    body.scrollTop = scroll;
    if (focused) {
      const next = focusId ? el(focusId) : hook && Array.from(body.querySelectorAll('button')).find(b => b.dataset[hook[0]] === hook[1]);
      (next && !next.disabled ? next : el('modalTitle')).focus({ preventScroll: true });
    }
  }
  function closeModal() {
    hideLayer('mainModal');
    currentModalKind = null;
    currentModalContext = null;
    resumeAfterModal();
    refreshHud();
  }
  function setBar(id, value) { el(id).style.width = `${S.clamp(value || 0, 0, 100)}%`; }
  function riskLevel(value) { return value >= 75 ? 'critical' : value >= 40 ? 'warm' : 'calm'; }
  function riskName(value) { return value >= 75 ? '临界畸变' : value >= 40 ? '菌脉沸腾' : '清醒控菌'; }
  function refreshHud() {
    const stats = S.calcPlayerStats(state);
    const rank = S.getRankDef(state.rank);
    const corr = state.corrosion || 0;
    el('hudRank').textContent = rank.name;
    el('hudApt').textContent = S.getAptitudeDef(state.aptitude).short;
    el('hudRegion').textContent = S.getRegionAt(state.player.x, state.player.y).short;
    setBar('hudHpBar', state.hp / stats.maxHp * 100);
    setBar('hudCorrBar', corr);
    setBar('hudExpBar', state.rank >= 6 ? 100 : state.exp / rank.breakExp * 100);
    el('hudHpText').textContent = `${Math.round(state.hp)}/${stats.maxHp}`;
    el('hudCorrText').textContent = `${Math.round(corr)}%`;
    el('hudCorrText').title = riskName(corr);
    el('topHud').dataset.risk = riskLevel(corr);
    el('hudExpText').textContent = state.rank >= 6 ? '仙境圆满' : `${Math.floor(state.exp)}/${rank.breakExp}`;
    el('hudStones').textContent = state.stones;
    el('hudMut').textContent = `${stats.visibleMutation}${stats.hasVeil ? ' · 伪肤' : ''}`;
    el('hudMut').style.color = stats.visibleMutation >= 45 ? 'var(--blood)' : 'var(--rot)';
    el('hudAlign').textContent = state.infamy >= 45 ? `魔道 ${state.infamy}` : state.rep >= 25 ? `正道 ${state.rep}` : '散修';
    el('hudAlign').title = `正道声望 ${state.rep} · 魔道恶名 ${state.infamy}`;
    el('hudAlign').style.color = state.infamy >= 45 ? 'var(--blood)' : state.rep >= 25 ? 'var(--rot)' : 'var(--gold)';
    el('hudTide').textContent = W.getTide(state).name;
    el('hudDay').textContent = `第${state.day}日 ${D.SHICHEN[state.shichenIdx] || '卯时'}`;
    el('btnDiff').textContent = state.difficulty === 'hard' ? '噩梦' : '常规';
    el('btnDiff').classList.toggle('danger', state.difficulty === 'hard');
    el('btnSound').textContent = A.isEnabled() ? '声' : '静';
    el('btnSound').setAttribute('aria-pressed', String(A.isEnabled()));
    const thumb = el('heroThumb');
    const key = heroKey(stats);
    thumb.style.setProperty('--ring', `${S.clamp(stats.visibleMutation, 0, 100)}%`);
    thumb.title = `显性菌相 ${stats.visibleMutation} · 查看菌窍`;
    if (thumb.dataset.portrait !== key) {
      thumb.dataset.portrait = key;
      thumb.innerHTML = `<span class='thumb-glyph'>菌</span><img data-art='${key}' alt=''/>`;
      hydrateArt(thumb);
    }
    renderOnboarding();
    const lines = (state.chronicle || []).slice(0, 6).map(l => `<div class='log-line'>${esc(l)}</div>`).join('');
    replaceNote('miniLogList', lines);
  }
  const noteCache = new Map();
  function replaceNote(id, html) {
    if (noteCache.get(id) !== html) {
      el(id).innerHTML = html;
      noteCache.set(id, html);
    }
  }
  function renderOnboarding() {
    const ob = S.checkOnboarding(state);
    el('obProgress').textContent = `${ob.allDone ? 5 : Object.keys(state.onboardingClaimed || {}).length} / 5`;
    if (ob.allDone) {
      replaceNote('obContent', '<strong>五劫圆满</strong><p class="card-desc">可寻高转残方，探古菌秘境，挑战太古母菌尊。</p>');
      return;
    }
    const step = ob.nextStep;
    const ready = ob.status[step.id];
    replaceNote('obContent', `<strong>${esc(step.title)}</strong><p class='card-desc'>${esc(step.goal)}</p><div class='ob-foot'><span class='ob-rew'>赏 · ${esc(step.rewardText)}</span>${action(ready ? '领赏' : '前往', ready ? 'claim-ob' : 'guide-ob', step.id, ready ? 'primary' : 'tiny-btn')}</div>`);
  }

  function openOriginModal() {
    pauseForModal();
    el('originGrid').innerHTML = D.ORIGINS.map(o => {
      const gus = o.startGu.map(id => D.MUSHROOMS[id]);
      const feeds = [...new Set(gus.map(g => D.ITEMS[g.feedItem].name))];
      const accent = D.PATHS[gus[0]?.path]?.color || 'var(--gold)';
      return `<button class='origin-card' style='--accent:${accent}' data-pick-origin='${esc(o.id)}'>
        <span class='origin-tag'>${esc(o.tag)} · ${esc(S.getAptitudeDef(o.aptitude).short)}</span><strong class='card-title'>${esc(o.name)}</strong>
        <span class='card-desc'>${esc(o.perk)}</span><span class='origin-facts'><span><b>承得</b>${esc(gus.map(g => g.name).join('、'))}</span><span class='burden'><b>养耗</b>${esc(feeds.join('、'))}</span></span></button>`;
    }).join('');
    hydrateArt(el('originModal'));
    showLayer('originModal', 'originHeading');
    el('originModal').scrollTop = 0;
  }

  function specimenCard(g) {
    const t = D.MUSHROOMS[g.id];
    const food = D.ITEMS[t.feedItem];
    const slot = state.equippedGu.indexOf(g.uid);
    const hungry = !g.withered && g.hunger < 50;
    const classes = [slot >= 0 && 'equipped', t.mutated && 'mutated', hungry && 'hungry', g.withered && 'withered', t.rank >= 6 && 'immortal'].filter(Boolean).join(' ');
    const hunger = g.withered ? '枯萎 · 双份口粮' : `${hungry ? '饥饿' : '饱食'} ${Math.round(g.hunger)}%`;
    return `<article class='item-card ${classes}' style='--accent:${D.PATHS[t.path].color}'>
      <div class='specimen-head'>${renderArtBox(t.artKey, t.name.slice(0, 2))}<div><div class='rank-line'>${rankText(t.rank)}${t.mutated ? ' · 败炼异种' : t.rank >= 6 ? ' · 仙菇' : ' · 本草'}${g.quality > 1.05 ? ' · 极品' : ''}</div><h4 class='card-title'>${esc(t.name)}</h4><div class='cluster'>${pathPill(t.path)}${pill(t.role)}</div></div></div>
      <div class='cluster'>${pill(hunger, hungry || g.withered ? 'blood' : 'rot')}${slot < 0 ? '' : pill(`${shortcuts[slot]} · 在战槽`, 'gold')}</div>
      <p class='card-desc'>${esc(t.desc)}</p><p class='card-lore'>耗元 ${t.essenceCost} · 菌蚀 ${t.corrAdd >= 0 ? '+' : ''}${t.corrAdd}<br/>口粮 ${food.name} · 余 ${state.items[t.feedItem] || 0}</p>
      <div class='card-actions'>${action(slot >= 0 ? '卸下战菇' : '装配出战', 'toggle-eq', g.uid, slot >= 0 ? 'primary' : '')}${action('喂食', 'feed-gu', g.uid)}${t.id === 'blood_skull_cap' ? action('吞噬洗窍', 'blood-skull', g.uid, 'gold') : ''}</div></article>`;
  }
  function openApertureModal() {
    const stats = S.calcPlayerStats(state);
    const brk = S.canBreakthrough(state);
    const hungryCount = state.guBag.filter(g => g.hunger < 80 || g.withered).length;
    const medicines = [['clear_herb', '清心草 · 降蚀18'], ['calm_powder', '稳菌散 · 降蚀30'], ['spirit_marrow', '灵髓露 · 修为+90'], ['mother_ichor', '太古母菌液 · 洗窍']];
    const front = `<section class='aperture-front'>${renderArtBox(heroKey(stats), '菌修', 'lg')}<div><div class='rank-line'>孢海内视</div><h3>${esc(S.getRankDef(state.rank).name)}</h3><div class='cluster'>${pill(S.getAptitudeDef(state.aptitude).name, 'gold')}${pill(`总道痕 ${stats.totalDao}`, 'bone')}${pill(`菌相 ${stats.rawMutation} · 显性 ${stats.visibleMutation}${stats.hasVeil ? ' · 伪肤' : ''}`, 'illusion')}</div>
      <p class='card-desc'>攻击 ${stats.atk} · 气血 ${Math.round(state.hp)}/${stats.maxHp} · 真元 ${stats.maxEssence}（每秒 +${stats.essenceRegen}） · 菌蚀 ${Math.round(state.corrosion)}%</p><div class='cluster'>${action(`一键喂养 (${hungryCount})`, 'act', 'feed_all', 'primary')}${brk.ok ? action(`突破 · ${brk.nextRank.short}`, 'act', 'breakthrough', 'gold') : `<button disabled>${esc(brk.reason)}</button>`}</div></div></section>
      <div class='section-bar medicines'><strong>丹散调理</strong><div class='cluster'>${medicines.map(([id, label]) => action(`${label} (${state.items[id] || 0})`, 'use-item', id, id === 'mother_ichor' ? 'gold' : '', !state.items[id])).join('')}</div></div>`;
    const ranks = new Map();
    for (const g of state.guBag) {
      const t = D.MUSHROOMS[g.id];
      const group = t.mutated ? 7 : t.rank;
      if (!ranks.has(group)) ranks.set(group, []);
      ranks.get(group).push(g);
    }
    const catalog = [...ranks.keys()].sort((a, b) => a - b).map(r => {
      const group = ranks.get(r).slice().sort((a, b) => D.MUSHROOMS[a.id].path.localeCompare(D.MUSHROOMS[b.id].path));
      const title = r === 7 ? '败炼畸变' : r === 6 ? '六转仙菇' : `${rankText(r)}菌藏`;
      return `${heading(title, `${group.length} 株`)}<div class='grid-3'>${group.map(specimenCard).join('')}</div>`;
    }).join('');
    const items = Object.entries(state.items).filter(([, q]) => q > 0).map(([id, q]) => `<span class='pill' title='${esc(D.ITEMS[id].desc)}'>${esc(D.ITEMS[id].name)} ×${q}</span>`).join('');
    openModal('菌窍养用', `战槽 ${state.equippedGu.length}/5 · Q W E R T 依序催动。每过两日耗粮，枯萎须双份口粮救活。`, `${front}${catalog}${heading('菌囊口粮与触媒')}<div class='cluster'>${items || '菌囊空置'}</div>`, 'aperture');
  }
  function openPathogensModal() {
    const stats = S.calcPlayerStats(state);
    const intro = `<div class='section-bar'><strong>以身养病 · 五道解剖</strong><div class='cluster'>${pill(`菌相 ${stats.rawMutation}`, 'illusion')}${pill(`已染 ${stats.pathogenTypes}/5 道`, 'gold')}</div></div>`;
    const pages = Object.values(D.PATHOGENS).map(p => {
      const path = D.PATHS[p.id];
      const tier = state.pathogens[p.id] || 0;
      const next = p.stages[tier];
      const stages = p.stages.map(st => `<section class='stage ${tier >= st.tier ? 'inscribed' : next === st ? 'current' : ''}'><span class='rank-line'>${numerals[st.tier]}阶 · ${tier >= st.tier ? '已入脉' : next === st ? '下一阶' : '未接种'}</span><h4>${esc(st.name)}</h4><p class='pro'><b>利</b>${esc(st.benefit)}</p><p class='con'><b>弊</b>${esc(st.drawback)}</p></section>`).join('');
      const btn = next ? action(`接种${numerals[next.tier]}阶 · ${D.ITEMS[next.costItem].name} ×${next.costQty}（余${state.items[next.costItem] || 0}） · ${next.stones}灵石`, 'inoculate', p.id, 'primary') : '<button disabled>三阶菌化真身</button>';
      return `<article class='atlas-page' style='--accent:${path.color}'><div class='atlas-specimen'>${renderArtBox(p.artKey, path.short)}<span class='rank-line'>${path.short} · ${tier}/3阶</span><h3>${p.name}</h3><p class='card-lore'>${esc(p.tagline)}</p></div><div><div class='section-bar'>${pathPill(p.id)}<span>道痕 ${state.daoMarks[p.id] || 0} · 威力 ${S.getPathMultiplier(state, p.id).toFixed(2)}×</span></div><div class='stages'>${stages}</div><div class='card-actions'>${btn}</div></div></article>`;
    }).join('');
    openModal('病菌异变', '接种永久刻下道痕。每百点同道增幅 12%，高段软压缩至 3.8 倍；显性菌相会引来盘查。', intro + pages, 'pathogens');
  }
  function openRefineModal() {
    const reg = S.getRegionAt(state.player.x, state.player.y);
    const calmQty = state.items.calm_powder || 0;
    const useCalm = refineUseCalm && calmQty > 0;
    const front = `<section class='section-bar furnace ${useCalm ? '' : 'risky'}'>${icon('ding')}<div><span class='rank-line'>炉中地气</span><h3>${reg.short} · ${D.PATHS[reg.path].short}</h3><p class='card-desc'>合地气 +12% · ${useCalm ? '稳菌护主菇，成率 +18%' : `<strong class='gamble'>${calmQty ? '' : '稳菌散已尽 · '}赌败炼生异种 28%</strong>`}</p></div><label class='calm-switch'><input id='chkCalmPowder' type='checkbox' ${useCalm ? 'checked' : ''} ${disabled(!calmQty)}/>投入稳菌散 · 余 ${calmQty}</label></section>`;
    const learned = D.REFINE_RECIPES.filter(r => state.recipes.includes(r.id));
    const cards = learned.map(rec => {
      const out = D.MUSHROOMS[rec.outId];
      const ch = S.calcRefineChance(state, rec.id, useCalm);
      const ing = S.findRefineIngredients(state, rec);
      const parts = [['基础', ch.base, '#ab986c'], ['道痕', ch.daoBonus, '#80a481'], ['地气', ch.regionBonus, '#86a5b1'], ['稳菌', ch.calmBonus, '#b098b3']];
      const partsBar = parts.map(([, v, color]) => `<span style='width:${Math.max(0, v * 100)}%;background:${color}'></span>`).join('');
      const legend = parts.map(([name, v, color]) => `<span style='--swatch:${color}'>${name} ${pct(v)}%</span>`).join('');
      return `<article class='item-card' style='--accent:${D.PATHS[out.path].color}'><div class='card-top'><div class='specimen-head'>${renderArtBox(out.artKey, '菇方')}<div><div class='rank-line'>${rankText(out.rank)}菇方</div><h4 class='card-title'>${esc(out.name)}</h4>${pathPill(out.path)}</div></div><strong class='recipe-total'>${pct(ch.total)}%</strong></div><p class='card-desc'>${esc(rec.desc)}</p>
        <div class='equation'><span class='reagent'><small>主菇</small>${D.MUSHROOMS[rec.mainId].name}</span><i>+</i><span class='reagent'><small>辅菇</small>${D.MUSHROOMS[rec.auxId].name}</span><i>+</i><span class='reagent'><small>触媒</small>${D.ITEMS[rec.catalyst].name} ×${rec.catQty}</span></div><p class='card-lore'>触媒余 ${state.items[rec.catalyst] || 0} · 开炉 ${rec.stones} 灵石</p>
        <div class='chance-track' aria-label='合计成功率 ${pct(ch.total)}%'>${partsBar}<i style='left:${pct(ch.total)}%'></i></div><div class='legend chance-legend'>${legend}${ch.rankPenalty ? ` · 越转扣 ${Math.abs(pct(ch.rankPenalty))}%` : ''}</div><div class='card-actions'>${action(ing.ok ? '开炉炼菇' : ing.msg, 'refine', rec.id, ing.ok ? 'primary' : '', !ing.ok)}${ch.mutChanceOnFail > 0 ? pill('败炼时 · 异种 28%', 'illusion') : ''}</div></article>`;
    }).join('');
    openModal('菌鼎炼菇', `已掌握 ${learned.length}/${D.REFINE_RECIPES.length} 张菇方。古碑、鬼市、拍卖会与强敌均可能藏有残方。`, `${front}<div class='grid-2'>${cards}</div>`, 'refine');
  }
  function openKillerMoveModal() {
    const rank = S.getRankDef(state.rank);
    const live = state.guBag.filter(g => !g.withered);
    const byUid = u => live.find(g => g.uid === u);
    if (!byUid(kmDraftCore)) kmDraftCore = live[0]?.uid || null;
    kmDraftSlot = Math.min(kmDraftSlot, rank.killerSlots - 1);
    kmDraftAux = kmDraftAux.filter(u => u !== kmDraftCore && byUid(u));
    if (!kmDraftAux.length && live.length >= 2) kmDraftAux = [live.find(g => g.uid !== kmDraftCore).uid];
    const preview = kmDraftCore ? S.previewKillerMove(state, kmDraftCore, kmDraftAux) : null;
    const tabs = [0, 1].map(i => action(`${i ? 'G' : 'F'} · ${i >= rank.killerSlots ? '二转解锁' : state.killerMoves?.[i]?.name || '空置杀招槽'}`, 'km-slot', i, `tab-pill ${kmDraftSlot === i ? 'active' : ''}`, i >= rank.killerSlots)).join('');
    const node = (uid, role) => {
      const g = byUid(uid);
      const t = g && D.MUSHROOMS[g.id];
      return `<div class='array-node'>${renderArtBox(t?.artKey, t ? t.name.slice(0, 2) : '空')}<small>${role}</small><strong>${t ? t.name : '空位'}</strong></div>`;
    };
    const selection = (g, core) => {
      const t = D.MUSHROOMS[g.id];
      const on = core ? g.uid === kmDraftCore : kmDraftAux.includes(g.uid);
      return action(`${on ? '✓ ' : ''}${rankText(t.rank)} ${t.name} · ${D.PATHS[t.path].short}`, core ? 'km-core' : 'km-aux', g.uid, on ? core ? 'primary' : 'gold' : '');
    };
    const output = preview ? `<div>${preview.isSignature ? `<span class='true-seal'>真传</span>` : `<span class='rank-line'>自创杀招</span>`}<h3>${esc(preview.name)}</h3><p class='card-desc'>${esc(preview.desc)}</p><p class='card-lore'>威力 ${preview.mult}× · 真元 ${preview.essenceCost} · 菌蚀 +${preview.corrAdd} · 冷却 ${preview.cd}s</p><div class='card-actions'>${action(`铭刻至 ${kmDraftSlot ? 'G' : 'F'} 槽`, 'km-save', 1, 'gold')}</div></div>` : '请选一株核心菇与至少一株辅菇。';
    const library = D.SIGNATURE_KILLER_MOVES.map(s => `<article class='item-card' style='--accent:${D.PATHS[s.path].color}'><div class='card-top'><h4 class='card-title'>${s.name}</h4>${preview?.isSignature && preview.name === s.name ? `<span class='true-seal'>共鸣</span>` : pathPill(s.path)}</div><p class='card-desc'>${s.desc}</p><p class='card-lore'>核心 ${s.matchCore.map(id => D.MUSHROOMS[id].name).join('／')}<br/>辅道 ${s.matchAuxPaths.map(p => D.PATHS[p].short).join('／')}</p></article>`).join('');
    openModal('杀招推演', '一株核心定主道，一至两株辅菇应阵。命中真传可获专属效果与较低菌蚀。', `<div class='tabs-row'>${tabs}</div><section class='array-desk ${preview?.isSignature ? 'signature' : ''}'><div class='array-map'>${node(kmDraftCore, '阵心')}${node(kmDraftAux[0], '辅菇')}${node(kmDraftAux[1], '辅菇')}</div><div class='array-output'>${output}</div></section><section class='section-bar choices'><h4>阵心 · 择一</h4><div class='cluster'>${live.map(g => selection(g, true)).join('')}</div><h4>辅菇 · 择一至二</h4><div class='cluster'>${live.filter(g => g.uid !== kmDraftCore).map(g => selection(g, false)).join('') || '需至少两株活性菇'}</div></section>${heading('十二真传杀招谱')}<div class='grid-3'>${library}</div>`, 'killermove');
  }

  function openJianghuModal(tab = 'npcs') {
    const tabs = [['npcs', '人物三幕'], ['travel', '五域遁行'], ['chronicle', '因果与结局']].map(([id, text]) => action(text, 'jh-tab', id, `tab-pill ${id === tab ? 'active' : ''}`)).join('');
    let body;
    if (tab === 'npcs') {
      const cards = D.NPCS.map(n => {
        const reg = D.REGIONS.find(r => r.id === n.region);
        const unlocked = W.isRegionUnlocked(state, n.region);
        const idx = state.npcActs[n.id] || 0;
        const done = idx >= n.acts.length;
        const label = !unlocked ? `需破障入${reg.short}` : done ? '因果已了' : n.acts[idx].title;
        return `<article class='item-card'><header class='card-top'><div class='specimen-head'>${renderArtBox(n.artKey, n.name.slice(0, 2))}<div><h3>${n.name}</h3><span class='card-lore'>${n.title} · ${reg.short}</span></div></div>${pill(done ? '尘埃落定' : `第${idx + 1}/${n.acts.length}幕`, done ? 'rot' : 'gold')}</header><p class='card-desc'>${n.bio}</p><div class='card-actions'>${action(label, 'npc-meet', n.id, 'primary', !unlocked || done)}</div></article>`;
      }).join('');
      body = `<div class='grid-2'>${cards}</div>`;
    } else if (tab === 'travel') {
      body = `<div class='page-list'>${D.REGIONS.map(reg => {
        const unlocked = W.isRegionUnlocked(state, reg.id);
        const destinations = D.LANDMARKS.filter(l => l.region === reg.id).map(l => action(l.name, 'tp-lm', l.id, '', !unlocked)).join('');
        return `<article class='item-card' style='--accent:${reg.accent}'><div class='card-top'><h3>${reg.name}</h3>${pill(unlocked ? '已解封' : `需${S.getRankDef(reg.reqRank).short}`)}</div><p class='card-desc'>${reg.desc}</p><div class='card-actions'>${destinations}</div></article>`;
      }).join('')}</div>`;
    } else {
      const pred = S.evaluateEnding(state);
      const stones = Object.values(D.ENDINGS).map(ed => `<article class='memorial ${state.flags.endingUnlocked === ed.id ? 'current' : ''}'><h3>${ed.title}</h3><span class='card-lore'>${ed.subtitle}</span><p class='card-desc'>${ed.desc}</p>${state.flags.endingUnlocked === ed.id ? pill('已刻碑', 'gold') : ''}</article>`).join('');
      body = `<div class='section-bar'><div><strong>命途倾向 · ${pred.title}</strong><p class='card-desc'>声望 ${state.rep} · 恶名 ${state.infamy} · 胜场 ${state.stats.battlesWon} · 劫商 ${state.stats.caravansRobbed} · 炼成 ${state.stats.refinedSuccess} · 异种 ${state.stats.mutatedBorn}</p></div>${pill('击败太古母菌尊定局', 'gold')}</div><div class='memorials'>${stones}</div>${heading('江湖因果簿')}<div class='item-card'>${(state.chronicle || []).map(c => `<div class='log-line'>${esc(c)}</div>`).join('')}</div>`;
    }
    openModal('江湖恩怨', '五域之中，交易、伪装与劫杀皆有后账。', `<div class='tabs-row'>${tabs}</div>${body}`, 'jianghu', tab);
  }
  function openNpcEncounter(id) {
    const npc = D.NPCS.find(n => n.id === id);
    const act = npc?.acts[state.npcActs[id] || 0];
    if (!act) return;
    const choices = act.choices.map((ch, i) => action(ch.label, 'npc-choice', `${id}:${i}`, i ? 'danger' : 'primary')).join('');
    openModal(`${npc.name} · ${act.title}`, npc.title, `<section class='aperture-front'>${renderArtBox(npc.artKey, npc.name.slice(0, 2), 'lg')}<p>${esc(act.text)}</p></section>${heading('抉择')}<div class='page-list'>${choices}</div>`, 'npc_dialog', id);
  }
  function openCodexModal() {
    const owned = new Set(state.guBag.map(g => g.id));
    const all = Object.values(D.MUSHROOMS);
    const cards = all.map(m => `<article class='item-card ${m.mutated ? 'mutated' : ''} ${m.rank >= 6 ? 'immortal' : ''} ${owned.has(m.id) ? 'equipped' : ''}' style='--accent:${D.PATHS[m.path].color}'><div class='specimen-head'>${renderArtBox(m.artKey, m.name.slice(0, 2))}<div><span class='rank-line'>${rankText(m.rank)}${m.rank >= 6 ? '仙菇' : ''} · ${D.PATHS[m.path].short}</span><h4 class='card-title'>${m.name}</h4><div class='cluster'>${pill(m.mutated ? '败炼异种' : m.role, m.mutated ? 'illusion' : '')}${owned.has(m.id) ? pill('持有', 'rot') : ''}</div></div></div><p class='card-desc'>${m.desc}</p><p class='card-lore'>${m.lore}</p></article>`).join('');
    openModal('百菌图鉴', `收录 ${all.length} 株 · 当前持有 ${owned.size} 种`, `<div class='grid-3'>${cards}</div>`, 'codex');
  }
  function openTownModal(lm, tab = 'buy') {
    const inv = W.getShopInventory(lm, state);
    const modes = [['buy', '菌材活菇'], ['recipes', `残方 (${inv.recipes.length})`], ['sell', `变卖 · ${pct(inv.sellRate)}%价`]];
    if (lm.type === 'auction_hub') modes.push(['auction', '万菌拍卖会']);
    const tabs = modes.map(([id, name]) => action(name, 'town-tab', id, `tab-pill ${tab === id ? 'active' : ''}`)).join('');
    const marketCard = (name, price, desc, actions, cls = '') => `<article class='item-card ${cls}'><div class='card-top'><h4 class='card-title'>${esc(name)}</h4>${pill(price, 'gold')}</div><p class='card-desc'>${esc(desc)}</p><div class='card-actions'>${actions}</div></article>`;
    let body = '';
    if (tab === 'buy') {
      const items = inv.items.map(x => marketCard(x.item.name, `${x.price} 灵石`, x.item.desc, action('买 ×1', 'buy-item', `${x.id}:${x.price}:1`, 'primary') + action('买 ×3', 'buy-item', `${x.id}:${x.price}:3`) + pill(`持有 ${state.items[x.id] || 0}`))).join('');
      const gus = inv.gus.map(x => marketCard(`${rankText(x.tpl.rank)} · ${x.tpl.name}`, `${x.price} 灵石`, x.tpl.desc, action('购入此菇', 'buy-gu', `${x.id}:${x.price}`, 'gold'))).join('');
      body = `${heading('口粮、触媒与战备')}<div class='grid-3'>${items}</div>${heading('坊市现货活菇')}<div class='grid-3'>${gus}</div>`;
    } else if (tab === 'recipes') {
      body = inv.recipes.length ? `<div class='grid-2'>${inv.recipes.map(x => marketCard(`残方 · ${rankText(x.out.rank)} ${x.out.name}`, `${x.price} 灵石`, x.rec.desc, action('购入菇方', 'buy-rec', `${x.id}:${x.price}`, 'gold'))).join('')}</div>` : `<div class='section-bar'>此间残方已悉数拓印，可往高域古碑与拍卖会寻方。</div>`;
    } else if (tab === 'sell') {
      body = `<div class='section-bar'>菌窍须留一株本命菇，枯萎菇折半作价。</div><div class='grid-3'>${state.guBag.map(g => {
        const t = D.MUSHROOMS[g.id];
        const val = Math.round(t.price * inv.sellRate * (g.withered ? 0.5 : 1));
        return marketCard(`${rankText(t.rank)} · ${t.name}`, `回收 ${val} 灵石`, `饱食 ${Math.round(g.hunger)}%${g.withered ? ' · 枯萎折价' : ''}`, action('出售此菇', 'sell-gu', `${g.uid}:${val}`, 'danger', state.guBag.length <= 1));
      }).join('')}</div>`;
    } else if (tab === 'auction') {
      if (!activeAuction) activeAuction = W.generateAuctionLots(state);
      body = `<div class='section-bar'><strong>鬼市竞价簿</strong>${action('换一批拍品 · 20灵石', 'auc-refresh', 1)}</div><div class='grid-3'>${activeAuction.map(lot => marketCard(lot.name, lot.sold ? '已成交' : `现价 ${lot.bid} 灵石`, lot.desc, action(`加价抢拍 +${lot.step}`, 'auc-bid', lot.id, 'gold', lot.sold), lot.sold ? 'withered' : '')).join('')}</div>`;
    }
    const warning = inv.statusNote ? `<div class='section-bar'><span class='con'>${esc(inv.statusNote)}</span></div>` : '';
    openModal(`${lm.name} · 灵石 ${state.stones}`, lm.desc, `${warning}<div class='tabs-row'>${tabs}${action('调息回血 · 15灵石', 'town-rest', 1, 'primary')}</div>${body}`, 'town', { lm, tab });
  }
  function openCaravanModal(c) {
    const item = D.ITEMS[c.lootItem];
    openModal(`偶遇 · ${c.name}`, `护卫 ${rankText(c.rank)} · 车中载有${item.name}、灵石与活体菌笼。`, `<div class='trade-choices'><button class='primary' data-caravan-trade='${esc(c.uid)}'><strong>易货通行</strong>${item.name} ×2<small>付 24 灵石 · 正道声望 +4</small></button><button class='danger' data-caravan-rob='${esc(c.uid)}'><strong>劫杀夺菇</strong>迎战车队护卫<small>恶名 +18 · 声望 −12 · 可能招来追杀</small></button></div>`, 'caravan', c);
  }
  function openExpeditionModal(lm) {
    if (!activeExpedition || activeExpedition.finished) activeExpedition = S.generateExpedition(lm?.tier || 1);
    const exp = activeExpedition;
    const relics = exp.relics.map(id => pill(D.EXPEDITION_RELICS.find(r => r.id === id).name, 'illusion')).join('');
    const mod = `<div class='section-bar'><div><strong>${exp.tier}阶古菌窟 · ${exp.mod.name}</strong><p class='card-desc'>${exp.mod.desc}</p></div><div class='cluster'>${relics || pill('暂无遗物')}${action('撤离重置', 'exp-abort', 1)}</div></div>`;
    const layers = exp.layers.map((row, i) => `<div class='exp-layer'><div class='exp-layer-lbl'>${numerals[i + 1]}层</div><div class='exp-nodes'>${row.map(n => {
      const avail = exp.availableIds.includes(n.id);
      const cleared = exp.clearedIds.includes(n.id);
      return `<button class='exp-node ${avail ? 'avail' : ''} ${cleared ? 'cleared' : ''}' data-exp-node='${esc(n.id)}' ${disabled(!avail)}><strong class='card-title'>${n.name}</strong><br/><span class='card-lore'>${avail ? '可踏入' : cleared ? '已扫荡' : '前路未通'}</span></button>`;
    }).join('')}</div></div>`).join('');
    openModal(lm?.name || '古菌秘境', '五层岔路 · 踏入可达节点，依次深入古菌窟。', `${mod}<div class='route-map'>${layers}</div>`, 'expedition', lm);
  }
  function enterExpeditionNode(nodeId) {
    const exp = activeExpedition;
    const lm = currentModalContext;
    if (!exp || !exp.availableIds.includes(nodeId)) return;
    const node = exp.layers.flat().find(n => n.id === nodeId);
    if (!node) return;
    if (exp.mod.hungerDrain) state.guBag.forEach(g => { g.hunger = Math.max(0, g.hunger - exp.mod.hungerDrain); });
    const advanceNode = () => {
      exp.clearedIds.push(node.id);
      exp.availableIds = node.next || [];
      if (node.type === 'boss') {
        exp.finished = true;
        state.stats.expeditionsCleared = (state.stats.expeditionsCleared || 0) + 1;
        const stones = Math.round((110 + exp.tier * 95) * (exp.relics.includes('rel_pouch') ? 1.45 : 1));
        state.stones += stones;
        state.exp += 60 + exp.tier * 55;
        const drop = exp.tier >= 4 ? 'mother_ichor' : exp.tier >= 3 ? 'five_poison_sap' : 'spirit_marrow';
        state.items[drop] = (state.items[drop] || 0) + 1;
        W.addChronicle(state, `打通 ${exp.tier}阶古菌秘境！夺得 ${stones} 灵石与【${D.ITEMS[drop].name}】！`);
        toast(`古菌秘境全通！+${stones}灵石，获得【${D.ITEMS[drop].name}】！`);
        closeModal();
      } else openExpeditionModal(lm);
    };
    if (['combat', 'ambush_elite', 'boss'].includes(node.type)) {
      const region = ['rot_mire', 'bone_pine', 'blood_salt', 'thunder_ridge', 'mother_abyss'][S.clamp(exp.tier - 1, 0, 4)];
      const pool = D.WILD_ENEMIES.filter(w => w.region === region);
      const base = pool[Math.floor(Math.random() * pool.length)] || D.WILD_ENEMIES[0];
      const scale = node.type === 'boss' ? 1.75 : node.type === 'ambush_elite' ? 1.28 : 1;
      const enemy = { ...base, name: (node.type === 'boss' ? '秘境魔首 · ' : node.type === 'ambush_elite' ? '精英劫修 · ' : '') + base.name, hp: Math.round(base.hp * scale), atk: Math.round(base.atk * (node.type === 'boss' ? 1.25 : 1.05)), stones: Math.round(base.stones * scale * (exp.mod.stoneMult || 1) * (exp.relics.includes('rel_pouch') ? 1.45 : 1)), exp: Math.round(base.exp * scale) };
      closeModal();
      startBattle(enemy, { relics: exp.relics.slice(), expMod: exp.mod, onVictory: () => {
        if (node.type !== 'combat') {
          const avail = D.EXPEDITION_RELICS.filter(r => !exp.relics.includes(r.id));
          if (avail.length) {
            const relic = avail[Math.floor(Math.random() * avail.length)];
            exp.relics.push(relic.id);
            toast(`夺得秘境遗物【${relic.name}】 · ${relic.desc}`);
          }
        }
        advanceNode();
      } });
      return;
    }
    if (node.type === 'wild_nest') {
      const pool = Object.values(D.MUSHROOMS).filter(m => !m.mutated && m.rank <= Math.min(4, exp.tier + 1));
      const pick = pool[Math.floor(Math.random() * pool.length)] || D.MUSHROOMS.toxic_umbrella;
      state.guBag.push(S.createGuInstance(pick.id, { day: state.day, hunger: 75 }));
      toast(`捕获活体 ${rankText(pick.rank)}【${pick.name}】！`);
    } else if (node.type === 'poison_altar') {
      state.hp = Math.max(1, state.hp - Math.round(S.calcPlayerStats(state).maxHp * 0.16));
      state.corrosion = S.clamp(state.corrosion + 14, 0, 95);
      const avail = D.EXPEDITION_RELICS.filter(r => !exp.relics.includes(r.id));
      if (avail.length) {
        const relic = avail[Math.floor(Math.random() * avail.length)];
        exp.relics.push(relic.id);
        toast(`损血祭坛换得【${relic.name}】！`);
      } else { state.stones += 90; toast('献血祭坛换得 90 灵石！'); }
    } else if (node.type === 'stele_room') {
      const unlearned = D.REFINE_RECIPES.filter(r => !state.recipes.includes(r.id) && D.MUSHROOMS[r.outId].rank <= exp.tier + 2);
      if (unlearned.length) {
        const rec = unlearned[Math.floor(Math.random() * unlearned.length)];
        state.recipes.push(rec.id);
        toast(`习得【${D.MUSHROOMS[rec.outId].name}】炼法！`);
      } else { state.exp += 65 + exp.tier * 35; toast('参悟残碑，菌窍修为暴涨！'); }
    } else if (node.type === 'mut_spring') {
      const stats = S.calcPlayerStats(state);
      state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.38));
      state.corrosion = Math.max(0, state.corrosion - 25);
      toast('清菌泉恢复 38% 气血，压降 25 菌蚀。');
    } else {
      const gain = Math.round((65 + exp.tier * 45) * (exp.relics.includes('rel_pouch') ? 1.45 : 1));
      state.stones += gain;
      state.items.calm_powder = (state.items.calm_powder || 0) + 1;
      toast(`搜得 ${gain} 灵石、稳菌散 ×1！`);
    }
    advanceNode();
  }
  function openSavesModal() {
    const active = S.getActiveSlot();
    const slots = S.listSlots().map(s => `<article class='item-card ${s.slot === active ? 'equipped' : ''}'><header class='card-top'><h3>菌录 ${s.slot}</h3>${pill(s.slot === active ? '当前槽' : s.empty ? '空槽' : '已存', s.slot === active ? 'rot' : '')}</header><p class='card-desc'>${s.empty ? '尚未刻录修行档案' : `第${s.day}日 · ${esc(s.rankName)} · ${esc(s.aptName)}<br/>灵石 ${s.stones} · 藏菇 ${s.guCount} 株`}</p><div class='card-actions'>${action('存入此槽', 'save-slot', s.slot, 'primary')}${action('读取', 'load-slot', s.slot, '', s.empty)}</div></article>`).join('');
    openModal('三槽菌录', '自动刻录于当前槽位，可另存或读取其他修行经历。', `<div class='save-grid'>${slots}</div>${heading('另启身世')}<div class='section-bar'><span class='card-desc'>选定新身世后，从当前槽位重新入世。</span>${action('重开新世身世', 'act', 'new_game', 'danger')}</div>`, 'saves');
  }

  function startBattle(enemy, opts) {
    pauseForModal();
    activeBattle = B.createSession(state, enemy, opts);
    const boss = Boolean(enemy.isBoss || enemy.mech || enemy.mechHint);
    el('battleModal').classList.toggle('boss', boss);
    el('battleTitle').textContent = `${boss ? '域主生死战' : '菌道争锋'} · ${enemy.name}`;
    el('battleMechHint').textContent = enemy.mechHint || '察看敌方意图与蓄力，择机催菇、护身或断招。';
    el('battleResultBar').classList.add('hidden');
    el('battleResultBar').replaceChildren();
    showLayer('battleModal', 'battleTitle');
    el('battleModal').querySelector('.modal-card').scrollTop = 0;
    renderBattleControls();
    updateBattleHud();
  }
  const battleItems = [['calm_powder', '稳菌散'], ['blood_plasma', '精血浆'], ['spore_bomb', '爆孢囊']];
  function skillButton(key, name, hook, cls, color) {
    return `<button class='skill-btn ${cls}' ${hook} style='--accent:${color || 'var(--gold)'}'><span class='skill-key'>${key}</span><span class='skill-name'>${esc(name)}</span><span class='skill-meta'></span></button>`;
  }
  function createBattleControls() {
    const b = activeBattle;
    const gu = shortcuts.map((key, i) => {
      const slot = b.guSlots[i];
      return slot ? skillButton(key, slot.tpl.name + (slot.tpl.rank > state.rank ? ' · 越转' : ''), `data-b-gu='${i}'`, '', D.PATHS[slot.tpl.path].color) : skillButton(key, '空战槽', `disabled data-status='空槽'`, '', 'var(--border)');
    }).join('');
    const km = ['F', 'G'].map((key, i) => {
      const ks = b.killerSlots[i];
      return ks ? skillButton(key, ks.km.name, `data-b-km='${i}'`, 'killer', 'var(--illusion)') : skillButton(key, i >= S.getRankDef(state.rank).killerSlots ? '二转解锁' : '待铭刻', `disabled data-status='空槽'`, 'killer', 'var(--border)');
    }).join('');
    el('battleControls').innerHTML = `<div class='skill-row gu-bank'>${gu}</div><div class='skill-row move-bank'>${km}${skillButton('B', '病菌暴走', `data-b-overdrive='1'`, 'overdrive', 'var(--blood)')}<div class='battle-drugs'>${battleItems.map(([id, label]) => action(label, 'b-item', id)).join('')}</div></div>`;
    controlsSession = b;
  }
  function renderBattleControls() {
    const b = activeBattle;
    if (!b) return;
    if (controlsSession !== b) createBattleControls();
    const h = b.hero;
    const root = el('battleControls');
    function syncSkill(btn, cd, cost, corr, withered, extra = '') {
      const status = b.done ? '已结算' : withered ? '枯萎' : h.stunTimer > 0 ? '晕眩' : cd > 0 ? '冷却' : h.essence < cost ? '缺元' : '';
      const label = status === '冷却' ? `${cd.toFixed(1)}s` : status === '缺元' ? `差 ${Math.ceil(cost - h.essence)} 元` : status;
      btn.disabled = Boolean(status);
      btn.dataset.status = status;
      btn.querySelector('.skill-meta').textContent = status ? `${status === '冷却' ? '冷却 ' : ''}${label} · 元${cost}` : `元${cost} · 蚀${corr >= 0 ? '+' : ''}${corr}${extra}`;
    }
    b.guSlots.forEach((slot, i) => {
      const btn = root.querySelector(`[data-b-gu='${i}']`);
      if (btn) syncSkill(btn, slot.cdLeft, B.getGuEssenceCost(b, slot.tpl), slot.tpl.corrAdd, slot.inst.withered);
    });
    b.killerSlots.forEach((ks, i) => {
      const btn = root.querySelector(`[data-b-km='${i}']`);
      if (ks && btn) syncSkill(btn, ks.cdLeft, ks.km.essenceCost, ks.km.corrAdd, false, ` · ${ks.km.mult}×`);
    });
    const over = root.querySelector('[data-b-overdrive]');
    over.disabled = b.done || h.corrosion < 40 || h.overdriveTimer > 0;
    over.querySelector('.skill-meta').textContent = h.overdriveTimer > 0 ? `暴走 ${h.overdriveTimer.toFixed(1)}s` : '蚀≥40 · +45元 · 增伤35%';
    battleItems.forEach(([id, label]) => {
      const btn = root.querySelector(`[data-b-item='${id}']`);
      btn.textContent = `${label} (${state.items[id] || 0})`;
      btn.disabled = !state.items[id] || b.done;
    });
  }
  function updateBattleHud() {
    if (!activeBattle) return;
    const { hero: h, enemy: e } = activeBattle;
    el('bHeroHp').textContent = `${Math.round(h.hp)}/${h.maxHp}`;
    el('bHeroArmor').textContent = Math.round(h.shield || 0);
    el('bHeroEss').textContent = `${Math.floor(h.essence)}/${h.maxEssence}`;
    el('bHeroCorr').textContent = `${Math.round(h.corrosion)}% · ${riskName(h.corrosion)}`;
    el('battleModal').dataset.risk = riskLevel(h.corrosion);
    el('bEnemyName').textContent = `${e.name}${e.title ? ` · ${e.title}` : ''}`;
    el('bEnemyHp').textContent = `${Math.round(e.hp)}/${e.maxHp}`;
    el('bEnemyShield').textContent = Math.round(e.shield);
    setBar('bHeroHpBar', h.hp / h.maxHp * 100);
    setBar('bHeroEssBar', h.essence / h.maxEssence * 100);
    setBar('bHeroCorrBar', h.corrosion);
    setBar('bEnemyHpBar', e.hp / e.maxHp * 100);
    replaceNote('battleLogBox', activeBattle.logs.slice(0, 6).map(l => `<div>${esc(l)}</div>`).join(''));
    el('btnBattleAuto').textContent = activeBattle.auto ? '自动策略中' : '手动操控';
    el('btnBattleAuto').classList.toggle('active', activeBattle.auto);
    el('btnBattleAuto').setAttribute('aria-pressed', String(Boolean(activeBattle.auto)));
    el('btnBattleAuto').disabled = activeBattle.done;
    el('btnBattleFlee').disabled = activeBattle.done;
  }
  function battleAction(kind, value) {
    if (!activeBattle || activeBattle.done) return;
    let result;
    if (kind === 'gu') result = B.castGu(activeBattle, Number(value));
    else if (kind === 'km') result = B.castKillerMove(activeBattle, Number(value));
    else if (kind === 'overdrive') result = B.triggerOverdrive(activeBattle);
    else result = B.useBattleItem(activeBattle, value);
    if (!result.ok) toast(result.msg);
    else if (kind === 'gu') A.cast();
    else if (kind === 'km') A.killer();
    else if (kind === 'overdrive') A.mutate();
    else A.click();
    renderBattleControls();
    updateBattleHud();
  }
  function handleBattleDone() {
    if (!activeBattle || activeBattle._settled) return;
    activeBattle._settled = true;
    const enemy = activeBattle.enemy.rawDef;
    const res = el('battleResultBar');
    let text;
    if (activeBattle.won) {
      A.win();
      state.stats.battlesWon = (state.stats.battlesWon || 0) + 1;
      const mult = state.difficulty === 'hard' ? 1.35 : 1;
      const stones = Math.round((enemy.stones || enemy.rewardStones || 35) * mult);
      const exp = Math.round((enemy.exp || enemy.rewardExp || 38) * mult);
      state.stones += stones;
      state.exp += exp;
      if (enemy.path && D.PATHS[enemy.path] && enemy.path !== 'meta') state.daoMarks[enemy.path] = (state.daoMarks[enemy.path] || 0) + 10 + (enemy.rank || 1) * 5;
      const loot = [`灵石 +${stones}`, `修为 +${exp}`];
      if (enemy.dropItem && D.ITEMS[enemy.dropItem]) {
        const qty = activeBattle.mod?.doubleDrop ? 2 : 1;
        state.items[enemy.dropItem] = (state.items[enemy.dropItem] || 0) + qty;
        loot.push(`${D.ITEMS[enemy.dropItem].name}×${qty}`);
      }
      if (enemy.recipeDrop && !state.recipes.includes(enemy.recipeDrop)) {
        state.recipes.push(enemy.recipeDrop);
        const rec = D.REFINE_RECIPES.find(r => r.id === enemy.recipeDrop);
        loot.push(`夺得残方【${D.MUSHROOMS[rec.outId].name}】`);
      }
      const guId = enemy.wildGu || enemy.dropGu;
      if (guId && D.MUSHROOMS[guId]) {
        const cage = (state.items.wild_cage || 0) > 0;
        if (Math.random() < (enemy.mech ? 0.95 : cage ? 0.65 : 0.30)) {
          if (cage && !enemy.mech) state.items.wild_cage--;
          state.guBag.push(S.createGuInstance(guId, { day: state.day, hunger: 72 }));
          loot.push(`捕获活菇【${D.MUSHROOMS[guId].name}】`);
        }
      }
      if (enemy.mech) {
        state.defeatedBosses[enemy.id] = true;
        W.addChronicle(state, `力斩五域霸主【${enemy.name}】！获 ${loot.join('、')}。`);
      }
      text = `战果 · ${loot.join(' · ')}`;
    } else text = '重伤遁走 · 气血余 25%，可先调息养菇再战。';
    res.innerHTML = `<strong>${esc(text)}</strong><button id='btnBattleClose' class='${activeBattle.won ? 'primary' : 'danger'}'>${activeBattle.won ? '收菇凯旋' : '舔伤撤离'}</button>`;
    res.classList.remove('hidden');
    renderBattleControls();
    updateBattleHud();
    el('btnBattleClose').onclick = () => {
      const cb = activeBattle.won && activeBattle.opts?.onVictory;
      const ending = activeBattle.won && enemy.id === 'ancient_mother';
      activeBattle = null;
      controlsSession = null;
      hideLayer('battleModal');
      if (ending) showEndingModal();
      else if (cb) cb();
      resumeAfterModal();
      persist();
      refreshHud();
    };
    el('btnBattleClose').focus();
    persist();
    refreshHud();
  }
  function showEndingModal() {
    const end = S.evaluateEnding(state);
    state.flags.endingUnlocked = end.id;
    W.addChronicle(state, `达成终极结局：${end.title}！`);
    persist();
    openModal('五域终局碑', end.subtitle, `<article class='ending-stone'><span class='seal'>命定</span><h3>${end.title}</h3><p>${end.desc}</p><div class='card-lore'>第 ${state.day} 日 · ${S.getRankDef(state.rank).name} · ${S.getAptitudeDef(state.aptitude).name}<br/>胜场 ${state.stats.battlesWon} · 败炼异种 ${state.stats.mutatedBorn}</div><button class='gold' id='btnContinueFree'>继续游历五域菌土</button></article>`, 'ending');
    el('btnContinueFree').onclick = closeModal;
  }

  function interactWithTarget(target) {
    if (!target) return;
    if (target.kind === 'harvest') {
      const res = W.harvestNode(state, target.id);
      toast(res.msg);
      if (res.ok) A.click();
      persist(); refreshHud();
    } else if (target.kind === 'roamer') {
      const r = target.obj;
      const tpl = D.WILD_ENEMIES.find(w => w.id === r.enemyId);
      if (tpl) startBattle(tpl, { onVictory: () => { r.respawn = 40; } });
    } else if (target.kind === 'caravan') openCaravanModal(target.obj);
    else if (target.kind === 'landmark') {
      const lm = target.obj;
      if (!W.isRegionUnlocked(state, lm.region)) {
        toast(`需先突破【${S.getRankDef(D.REGIONS.find(r => r.id === lm.region).reqRank).name}】破开界障！`);
        return;
      }
      if (['righteous_town', 'black_market', 'auction_hub'].includes(lm.type)) openTownModal(lm, 'buy');
      else if (lm.type === 'expedition') openExpeditionModal(lm);
      else if (lm.type === 'boss' && D.BOSSES[lm.bossId]) startBattle(D.BOSSES[lm.bossId], {});
      else if (lm.type === 'stele') {
        if (state.readSteles[lm.id]) { toast(`已拓印过【${lm.name}】残方。`); return; }
        state.readSteles[lm.id] = true;
        state.exp += lm.expReward || 45;
        const reg = D.REGIONS.find(r => r.id === lm.region);
        if (reg) state.daoMarks[reg.path] = (state.daoMarks[reg.path] || 0) + 35;
        if (lm.recipeId && !state.recipes.includes(lm.recipeId)) {
          state.recipes.push(lm.recipeId);
          const out = D.MUSHROOMS[D.REFINE_RECIPES.find(r => r.id === lm.recipeId).outId];
          toast(`习得残方【${out.name}】，修为 +${lm.expReward || 45}，道痕 +35！`);
          W.addChronicle(state, `参悟【${lm.name}】，拓印【${out.name}】菇方。`);
        } else toast(`参悟【${lm.name}】，修为 +${lm.expReward || 45}！`);
        persist(); refreshHud();
      }
    }
  }
  worldCanvas.addEventListener('pointerdown', e => {
    const rect = worldCanvas.getBoundingClientRect();
    if (e.button === 2) {
      dragPan = { sx: e.clientX, sy: e.clientY, cx: camera.x, cy: camera.y };
      return;
    }
    const point = M.screenToWorld(worldCanvas, camera, e.clientX - rect.left, e.clientY - rect.top);
    const hit = M.hitTest(state, point.x, point.y);
    M.addRipple(point.x, point.y);
    pendingInteract = null;
    if (hit) {
      const { x, y, radius } = hit.obj;
      if (Math.hypot(state.player.x - x, state.player.y - y) <= (radius || 32) + 55) interactWithTarget(hit);
      else {
        state.player.tx = x; state.player.ty = y;
        pendingInteract = hit;
        if (state.speed === 0) { state.speed = 1; syncSpeedButtons(); }
      }
    } else {
      state.player.tx = S.clamp(point.x, 60, D.MAP_W - 60);
      state.player.ty = S.clamp(point.y, 60, D.MAP_H - 60);
    }
  });
  worldCanvas.addEventListener('contextmenu', e => e.preventDefault());
  worldCanvas.addEventListener('pointermove', e => {
    if (dragPan) {
      camera.x = S.clamp(dragPan.cx - (e.clientX - dragPan.sx) / camera.zoom, 100, D.MAP_W - 100);
      camera.y = S.clamp(dragPan.cy - (e.clientY - dragPan.sy) / camera.zoom, 100, D.MAP_H - 100);
      return;
    }
    const rect = worldCanvas.getBoundingClientRect();
    const p = M.screenToWorld(worldCanvas, camera, e.clientX - rect.left, e.clientY - rect.top);
    hoverTarget = M.hitTest(state, p.x, p.y);
  });
  window.addEventListener('pointerup', () => { dragPan = null; });
  window.addEventListener('blur', () => { dragPan = null; Object.keys(keys).forEach(k => { delete keys[k]; }); });
  worldCanvas.addEventListener('wheel', e => {
    e.preventDefault();
    camera.zoom = S.clamp(camera.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.52, 1.45);
  }, { passive: false });
  function centerCamera() { camera.x = state.player.x; camera.y = state.player.y; }
  window.addEventListener('keydown', e => {
    const modal = visibleModal();
    if (e.key === 'Tab' && modal) {
      const focusable = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),summary')].filter(n => n.getClientRects().length);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first && (e.shiftKey ? document.activeElement === first || !focusable.includes(document.activeElement) : document.activeElement === last)) {
        e.preventDefault(); (e.shiftKey ? last : first).focus();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (modal === el('mainModal')) { e.preventDefault(); closeModal(); }
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.target?.matches?.('input,textarea,[contenteditable=true]')) return;
    const key = e.key.toLowerCase();
    if (activeBattle && modal === el('battleModal')) {
      const index = shortcuts.indexOf(key.toUpperCase());
      if (index >= 0) battleAction('gu', index);
      else if (key === 'f' || key === 'g') battleAction('km', key === 'f' ? 0 : 1);
      else if (key === 'b') battleAction('overdrive');
      return;
    }
    if (modal) return;
    keys[key] = true; keys[e.key] = true;
    if (key === 'c') centerCamera();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; keys[e.key] = false; });

  el('heroThumb').onclick = openApertureModal;
  el('modalClose').onclick = closeModal;
  el('btnCenter').onclick = centerCamera;
  el('btnFastTravel').onclick = () => openJianghuModal('travel');
  el('btnDiff').onclick = () => {
    state.difficulty = state.difficulty === 'hard' ? 'normal' : 'hard';
    toast(state.difficulty === 'hard' ? '噩梦难度 · 强敌攻血 +28%，战利灵石与修为 +35%。' : '已切回常规难度。');
    persist(); refreshHud();
  };
  [0, 1, 2].forEach(v => { el('btnSpeed' + v).onclick = () => { state.speed = v; syncSpeedButtons(); persist(); }; });
  el('btnSound').onclick = () => { A.toggle(); refreshHud(); };
  el('btnSaves').onclick = openSavesModal;
  const tabs = { aperture: openApertureModal, pathogens: openPathogensModal, refine: openRefineModal, killermove: openKillerMoveModal, jianghu: () => openJianghuModal('npcs'), codex: openCodexModal };
  el('bottomDock').addEventListener('click', e => {
    const btn = e.target.closest('.dock-btn');
    if (btn) { A.click(); tabs[btn.dataset.tab](); }
  });
  el('onboardingBox').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.claimOb) {
      const res = S.claimOnboarding(state, btn.dataset.claimOb);
      toast(res.msg);
      if (res.ok) A.win();
      persist(); refreshHud();
    } else {
      const guide = { ob_feed: openApertureModal, ob_rank2: openApertureModal, ob_pathogen: openPathogensModal, ob_killer: openKillerMoveModal, ob_refine: openRefineModal };
      guide[btn.dataset.guideOb]?.();
    }
  });
  function resetWorldView() {
    centerCamera();
    pendingInteract = hoverTarget = dragPan = null;
    activeExpedition = activeAuction = null;
    kmDraftCore = null; kmDraftAux = []; kmDraftSlot = 0;
  }
  el('originGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-pick-origin]');
    if (!btn) return;
    A.win();
    chosenOrigin = true;
    state = W.createWorld(btn.dataset.pickOrigin);
    resetWorldView();
    speedBeforeModal = 1;
    hideLayer('originModal');
    resumeAfterModal(); persist(); refreshHud();
    toast(`以【${state.originName}】入世，踏上菌道。`);
  });
  el('btnBattleAuto').onclick = () => {
    if (!activeBattle || activeBattle.done) return;
    activeBattle.auto = !activeBattle.auto;
    state.autoBattle = activeBattle.auto;
    updateBattleHud();
  };
  el('btnBattleFlee').onclick = () => {
    if (!activeBattle || activeBattle.done) return;
    activeBattle.done = true; activeBattle.won = false; activeBattle.fled = true;
    activeBattle = controlsSession = null;
    hideLayer('battleModal');
    toast('施展菌雾强行遁走！');
    resumeAfterModal(); refreshHud();
  };
  el('battleControls').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    if (d.bGu !== undefined) battleAction('gu', d.bGu);
    else if (d.bKm !== undefined) battleAction('km', d.bKm);
    else if (d.bOverdrive) battleAction('overdrive');
    else if (d.bItem) battleAction('item', d.bItem);
  });
  el('modalBody').addEventListener('change', e => {
    if (e.target.id === 'chkCalmPowder') { refineUseCalm = e.target.checked; openRefineModal(); }
  });
  function commitPanel(render) { persist(); render(); refreshHud(); }
  function showOutcome(res, sound, chronicle = false) {
    toast(res.msg);
    if (res.ok) {
      if (sound) A[sound]();
      if (chronicle) W.addChronicle(state, res.msg);
    }
  }
  function chooseNpc(value) {
    const [id, index] = value.split(':');
    const npc = D.NPCS.find(n => n.id === id);
    const actIndex = state.npcActs[id] || 0;
    const ch = npc.acts[actIndex].choices[Number(index)];
    if (ch.stonesDelta < 0 && state.stones < -ch.stonesDelta) { toast(`灵石不足，需 ${-ch.stonesDelta}！`); return; }
    for (const [k, qty] of Object.entries(ch.itemCost || {})) {
      if ((state.items[k] || 0) < qty) { toast(`缺少【${D.ITEMS[k].name}】×${qty}！`); return; }
    }
    for (const [k, qty] of Object.entries(ch.itemCost || {})) state.items[k] -= qty;
    state.stones += ch.stonesDelta || 0;
    state.rep += ch.repDelta || 0;
    state.infamy = Math.max(0, (state.infamy || 0) + (ch.infamyDelta || 0));
    state.exp += ch.expDelta || 0;
    if (ch.corrDelta) state.corrosion = S.clamp(state.corrosion + ch.corrDelta, 0, 96);
    if (ch.hpPctDelta) state.hp = Math.max(1, state.hp + Math.round(S.calcPlayerStats(state).maxHp * ch.hpPctDelta));
    if (ch.daoPath && ch.daoDelta) state.daoMarks[ch.daoPath] = (state.daoMarks[ch.daoPath] || 0) + ch.daoDelta;
    if (ch.recipeGive && !state.recipes.includes(ch.recipeGive)) state.recipes.push(ch.recipeGive);
    for (const [k, qty] of Object.entries(ch.itemGive || {})) state.items[k] = (state.items[k] || 0) + qty;
    state.npcActs[id] = actIndex + 1;
    W.addChronicle(state, ch.log); toast(ch.log); persist();
    if (ch.battleEnemy) { closeModal(); startBattle(ch.battleEnemy, {}); }
    else openJianghuModal('npcs');
    refreshHud();
  }
  function pay(price, msg) {
    if (state.stones < price) { toast(msg || `灵石不足，需 ${price}！`); return false; }
    state.stones -= price;
    return true;
  }
  function handleTown(d) {
    const { lm, tab } = currentModalContext;
    let nextTab = tab;
    if (d.townTab) { openTownModal(lm, d.townTab); return; }
    if (d.townRest) {
      if (!pay(15)) return;
      state.hp = S.calcPlayerStats(state).maxHp;
      state.corrosion = Math.max(0, state.corrosion - 35);
      toast('调息一晚，气血回满，菌蚀压降 35。');
    } else if (d.buyItem) {
      const [id, price, qty] = d.buyItem.split(':');
      if (!pay(Number(price) * Number(qty))) return;
      state.items[id] = (state.items[id] || 0) + Number(qty);
      toast(`购入【${D.ITEMS[id].name}】×${qty}！`); nextTab = 'buy';
    } else if (d.buyGu) {
      const [id, price] = d.buyGu.split(':');
      if (!pay(Number(price))) return;
      state.guBag.push(S.createGuInstance(id, { day: state.day, hunger: 88 }));
      toast(`购得【${D.MUSHROOMS[id].name}】。`); nextTab = 'buy';
    } else if (d.buyRec) {
      const [id, price] = d.buyRec.split(':');
      if (!pay(Number(price))) return;
      if (!state.recipes.includes(id)) state.recipes.push(id);
      toast('菇方已拓印，可前往菌鼎开炉。'); nextTab = 'recipes';
    } else if (d.sellGu) {
      const [uid, value] = d.sellGu.split(':');
      const g = state.guBag.find(x => x.uid === uid);
      if (!g || state.guBag.length <= 1) return;
      S.removeGuByUid(state, uid);
      state.stones += Number(value);
      toast(`售出【${D.MUSHROOMS[g.id].name}】，入账 ${value} 灵石。`); nextTab = 'sell';
    } else if (d.aucRefresh) {
      if (!pay(20)) return;
      activeAuction = W.generateAuctionLots(state); nextTab = 'auction';
    } else if (d.aucBid && activeAuction) {
      const lot = activeAuction.find(x => x.id === d.aucBid);
      if (!lot || lot.sold) return;
      const bid = lot.bid + lot.step;
      if (state.stones < bid) { toast(`灵石不足，需 ${bid}！`); return; }
      if (bid < lot.rivalMax && Math.random() < 0.55) {
        lot.bid = bid + Math.round(lot.step * 0.6);
        toast(`鬼市豪客抬价至 ${lot.bid} 灵石。`);
      } else {
        state.stones -= bid; lot.sold = true;
        if (lot.kind === 'gu') state.guBag.push(S.createGuInstance(lot.refId, { day: state.day, quality: 1.12 }));
        else if (lot.kind === 'recipe' && !state.recipes.includes(lot.refId)) state.recipes.push(lot.refId);
        else if (lot.kind === 'item') state.items[lot.refId] = (state.items[lot.refId] || 0) + (lot.qty || 1);
        A.win(); toast(`落槌成交！以 ${bid} 灵石拍下${lot.name}。`);
        W.addChronicle(state, `在万菌拍卖会以 ${bid} 灵石拍得 ${lot.name}。`);
      }
      nextTab = 'auction';
    } else return;
    commitPanel(() => openTownModal(lm, nextTab));
  }
  el('modalBody').addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (currentModalKind === 'town') { handleTown(d); return; }
    if (d.act === 'feed_all') {
      toast(S.feedAllHungry(state).msg); commitPanel(openApertureModal);
    } else if (d.act === 'breakthrough') {
      showOutcome(S.breakthrough(state), 'win', true); commitPanel(openApertureModal);
    } else if (d.act === 'new_game') {
      closeModal(); openOriginModal();
    } else if (d.feedGu) {
      toast(S.feedGu(state, d.feedGu).msg); commitPanel(openApertureModal);
    } else if (d.toggleEq) {
      const uid = d.toggleEq;
      if (state.equippedGu.includes(uid)) {
        if (state.equippedGu.length <= 1) { toast('菌窍至少需保留一株出战菇！'); return; }
        state.equippedGu = state.equippedGu.filter(x => x !== uid);
      } else {
        if (state.equippedGu.length >= 5) { toast('五个战槽已满，请先卸下一株。'); return; }
        state.equippedGu.push(uid);
      }
      commitPanel(openApertureModal);
    } else if (d.bloodSkull) {
      showOutcome(S.upgradeAptitude(state, 'blood_skull', d.bloodSkull), 'mutate', true); commitPanel(openApertureModal);
    } else if (d.useItem) {
      const id = d.useItem;
      if ((state.items[id] || 0) < 1) return;
      if (id === 'mother_ichor') showOutcome(S.upgradeAptitude(state, 'mother_ichor'), 'win', true);
      else {
        state.items[id]--;
        const it = D.ITEMS[id];
        if (it.corrDrop) state.corrosion = Math.max(0, state.corrosion - it.corrDrop);
        if (it.expGain) state.exp += it.expGain;
        toast(`服用【${it.name}】见效。`);
      }
      commitPanel(openApertureModal);
    } else if (d.inoculate) {
      showOutcome(S.inoculatePathogen(state, d.inoculate), 'mutate', true); commitPanel(openPathogensModal);
    } else if (d.refine) {
      const res = S.refineGu(state, d.refine, refineUseCalm && (state.items.calm_powder || 0) > 0);
      toast(res.msg);
      if (res.outcome === 'success') { A.refineOk(); W.addChronicle(state, res.msg); }
      else if (res.outcome === 'mutated') { A.mutate(); W.addChronicle(state, res.msg); }
      else if (res.outcome?.startsWith('fail')) { A.refineFail(); W.addChronicle(state, res.msg); }
      commitPanel(openRefineModal);
    } else if (d.kmSlot !== undefined) {
      kmDraftSlot = Number(d.kmSlot); openKillerMoveModal();
    } else if (d.kmCore) {
      kmDraftCore = d.kmCore; openKillerMoveModal();
    } else if (d.kmAux) {
      kmDraftAux = kmDraftAux.includes(d.kmAux) ? kmDraftAux.filter(x => x !== d.kmAux) : [...kmDraftAux.slice(-1), d.kmAux];
      openKillerMoveModal();
    } else if (d.kmSave) {
      showOutcome(S.saveKillerMove(state, kmDraftSlot, kmDraftCore, kmDraftAux), 'refineOk'); commitPanel(openKillerMoveModal);
    } else if (d.jhTab) openJianghuModal(d.jhTab);
    else if (d.npcMeet) openNpcEncounter(d.npcMeet);
    else if (d.npcChoice) chooseNpc(d.npcChoice);
    else if (d.tpLm) {
      const lm = D.LANDMARKS.find(l => l.id === d.tpLm);
      if (lm && W.isRegionUnlocked(state, lm.region)) {
        state.player.x = lm.x + 28; state.player.y = lm.y + 28;
        state.player.tx = state.player.x; state.player.ty = state.player.y;
        pendingInteract = null; centerCamera(); closeModal();
        toast(`菌遁疾行至【${lm.name}】。`);
      }
    } else if (d.caravanTrade && currentModalContext) {
      const c = currentModalContext;
      if (!pay(24)) return;
      state.items[c.lootItem] = (state.items[c.lootItem] || 0) + 2;
      state.rep += 4; c.respawn = 35;
      toast(`与【${c.name}】易货，得【${D.ITEMS[c.lootItem].name}】×2。`);
      persist(); closeModal();
    } else if (d.caravanRob && currentModalContext) {
      const c = currentModalContext;
      state.infamy += 18; state.rep -= 12;
      state.stats.caravansRobbed = (state.stats.caravansRobbed || 0) + 1;
      W.addChronicle(state, `于荒野劫杀【${c.name}】！魔道恶名大涨。`);
      closeModal();
      startBattle({ name: `${c.name}护卫首领`, rank: c.rank, path: 'bone', isCultivator: true, hp: c.hp, atk: c.atk, stones: c.lootStones, exp: 48 * c.rank, dropItem: c.lootItem, wildGu: c.lootGu, style: '商队合击' }, { onVictory: () => { c.respawn = 55; } });
    } else if (d.expAbort) {
      activeExpedition = null; closeModal(); toast('已撤离古菌秘境。');
    } else if (d.expNode) enterExpeditionNode(d.expNode);
    else if (d.saveSlot) {
      persist(Number(d.saveSlot)); toast(`已保存至菌录槽位 ${d.saveSlot}。`); openSavesModal();
    } else if (d.loadSlot) {
      const slot = Number(d.loadSlot);
      const data = S.loadSlot(slot);
      if (data) {
        S.setActiveSlot(slot);
        state = data; chosenOrigin = true; speedBeforeModal = data.speed ?? 1;
        resetWorldView(); toast(`已读取菌录槽位 ${slot}。`); closeModal();
      }
    }
  });

  let lastTs = performance.now();
  let uiSyncTimer = 0;
  function frame(ts) {
    const dt = Math.min(0.06, (ts - lastTs) / 1000);
    lastTs = ts;
    worldTime += dt;
    if (activeBattle) {
      if (!activeBattle.done) {
        B.step(activeBattle, dt);
        uiSyncTimer += dt;
        if (uiSyncTimer >= 0.12) { uiSyncTimer = 0; renderBattleControls(); updateBattleHud(); }
      } else handleBattleDone();
      B.render(activeBattle, battleCanvas, IMG_CACHE);
    } else {
      const events = W.stepWorld(state, dt, keys);
      if (!dragPan) {
        camera.x += (state.player.x - camera.x) * Math.min(1, dt * 6);
        camera.y += (state.player.y - camera.y) * Math.min(1, dt * 6);
      }
      const hw = worldCanvas.width / (2 * camera.zoom);
      const hh = worldCanvas.height / (2 * camera.zoom);
      if (hw * 2 < D.MAP_W) camera.x = S.clamp(camera.x, hw, D.MAP_W - hw);
      if (hh * 2 < D.MAP_H) camera.y = S.clamp(camera.y, hh, D.MAP_H - hh);
      if (pendingInteract && !visibleModal()) {
        const { x, y, radius } = pendingInteract.obj;
        if (Math.hypot(state.player.x - x, state.player.y - y) <= (radius || 32) + 46) {
          const hit = pendingInteract; pendingInteract = null; interactWithTarget(hit);
        }
      }
      for (const ev of events) {
        if (ev.type === 'toast') toast(ev.text);
        else if (ev.type === 'bounty_ambush') {
          toast('显性菌相或魔名招来正道执法巡使！');
          W.addChronicle(state, `在${ev.region.short}遭正道执法巡使围剿！`);
          startBattle({ name: '正道执法追兵', rank: state.rank, path: 'thunder', isCultivator: true, hp: Math.round(S.getRankDef(state.rank).baseHp * 1.45), atk: Math.round(S.getRankDef(state.rank).baseAtk * 1.15), stones: 65 * state.rank, exp: 55 * state.rank, dropItem: 'calm_powder', wildGu: 'shock_umbrella', style: '正道缉魔' }, {});
          break;
        }
      }
      saveTimer += dt;
      if (saveTimer >= 8) { saveTimer = 0; persist(); }
      uiSyncTimer += dt;
      if (uiSyncTimer >= 0.35) { uiSyncTimer = 0; refreshHud(); }
      M.render(worldCanvas, state, camera, worldTime, hoverTarget);
    }
    requestAnimationFrame(frame);
  }
  const originImgEl = el('originPortrait');
  if (originImgEl && !originImgEl.getAttribute('src')) {
    const coverSrc = getAssetSrc('hero_stage1');
    if (coverSrc) originImgEl.src = coverSrc;
  }
  refreshHud();
  syncSpeedButtons();
  positionNotes();
  if (!chosenOrigin) openOriginModal();
  requestAnimationFrame(frame);
})();
