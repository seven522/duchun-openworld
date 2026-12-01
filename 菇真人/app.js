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
  const pathPill = path => pill(D.PATHS[path]?.short || path, path);
  const heading = (title, note = '') => `<h3 class='book-heading'>${esc(title)}${note ? `<small>${esc(note)}</small>` : ''}</h3>`;
  const action = (label, hook, value, tone = '', off = false) => `<button class='act-btn ${tone}' data-${hook}='${esc(value)}' ${disabled(off)}>${esc(label)}</button>`;
  const IMG_CACHE = Object.create(null);

  function preloadArtKey(key) {
    if (!key) return null;
    if (!IMG_CACHE[key]) {
      const img = new Image();
      const ext = key.startsWith('hero_cast_stage') || key.startsWith('combat_spell_atlas') || ['duel_cultivator', 'duel_mire_toad', 'duel_spell_ink', 'shenhui_spine'].includes(key) ? 'png' : 'jpg';
      img.onerror = () => {
        img.onerror = null;
        const fallback = window.GzrArtRenderer.getFallback(key);
        if (fallback && img.src !== fallback) img.src = fallback;
      };
      img.src = window.GzrAssets?.[key] || `assets/${key}.${ext}`;
      if (key === 'duel_spell_ink' || key === 'combat_spell_atlas') window.GzrSpells?.setAtlas?.(img, 'source-over');
      else if (key === 'combat_spell_atlas_2') window.GzrSpells?.setAtlas2?.(img, 'source-over');
      IMG_CACHE[key] = img;
    }
    return IMG_CACHE[key];
  }
  function renderArtBox(key, label, size = '') {
    return `<span class='art-box ${size}'><span>${esc(label)}</span>${key ? `<img data-art='${esc(key)}' alt=''/>` : ''}</span>`;
  }
  function hydrateArt(root) {
    if (!root) return;
    root.querySelectorAll('img[data-art]').forEach(img => {
      const source = preloadArtKey(img.dataset.art);
      if (source && img.getAttribute('src') !== source.src) img.src = source.src;
    });
  }
  document.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-art')) return;
    const fallback = window.GzrArtRenderer.getFallback(img.dataset.art);
    if (fallback && img.src !== fallback) img.src = fallback;
    else img.hidden = true;
  }, true);
  [
    'duel_cultivator', 'duel_mire_toad', 'duel_mire_court', 'duel_spell_ink',
    'hero_cast_stage1', 'hero_cast_stage2', 'hero_cast_stage3', 'shenhui_spine', 'combat_spell_atlas', 'combat_spell_atlas_2', 'duel_spell_ink',
    'hero_stage1', 'hero_stage2', 'hero_stage3', 'npc_ji_qingshuang', 'npc_qinglan_warden', 'npc_mother_envoy',
    'boss_mire_hydra', 'boss_bone_treant', 'boss_blood_fiend', 'boss_volt_matriarch', 'boss_ancient_mother',
    'bg_rot_mire', 'bg_bone_pine', 'bg_blood_salt', 'bg_thunder_ridge', 'bg_mother_abyss', 'world_map_scroll',
    'wild_rot_toad', 'wild_blood_bat', 'wild_bone_wolf', 'wild_volt_mantis', 'wild_salt_ghoul',
    'wild_volt_ape', 'wild_abyss_wraith', 'wild_rogue_cultivator', 'wild_training_dummy',
    'herb_rot_spore', 'herb_blood_moss', 'herb_mist_bell', 'herb_bone_bark',
    'herb_volt_twig', 'herb_plague_lotus', 'herb_thunder_crown', 'herb_primordial_mother',
    'ui_draw_card_back', 'ui_alchemy_furnace', 'ui_organs_atlas',
    'lm_righteous_town', 'lm_black_market', 'lm_auction_hub', 'lm_stele', 'lm_expedition', 'lm_boss_nest'
  ].forEach(preloadArtKey);

  function migrateV3State(st) {
    if (!st) return st;
    S.ensureHerbStash(st);
    S.ensureHabitats(st);
    S.ensureOrgans(st);
    S.ensureStory(st);
    if (st.autoFeed === undefined) st.autoFeed = true;
    st.equippedFunc = st.equippedFunc || [];
    st.discoveredReactions = st.discoveredReactions || [];
    st.discoveredSignatures = st.discoveredSignatures || [];
    st.clearedTrials = st.clearedTrials || {};
    st.claimedHazards = st.claimedHazards || {};
    st.bloodSprouts = st.bloodSprouts || [];
    st.pendingBloodSites = st.pendingBloodSites || [];
    if (st.wallProgress === undefined) st.wallProgress = 12;
    if (!Array.isArray(st.contests)) { st.contests = []; W.spawnContest(st, 'rot_mire'); }
    return st;
  }

  const loaded = migrateV3State(S.loadSlot(S.getActiveSlot()));
  let chosenOrigin = Boolean(loaded);
  let state = loaded || W.createWorld('reborn_c');
  let activeBattle = null;
  let controlsSession = null;
  let activeDrawSession = null;
  let activeTrialRun = null;
  let activeAuction = null;
  let currentModalKind = null;
  let currentModalContext = null;
  let refineUseCalm = true;
  let brkUseCalm = true;
  let brkBoostStones = false;
  let kmDraftSlot = 0;
  let kmDraftCore = null;
  let kmDraftAux = [];
  let kmDraftFuse = 'none';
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

  function resizeCanvas() { worldCanvas.width = window.innerWidth; worldCanvas.height = window.innerHeight; }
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
    setTimeout(() => node.remove(), 3600);
  }
  function syncSpeedButtons() {
    const btn = el('btnSpeedCycle');
    if (!btn) return;
    btn.textContent = state.speed === 0 ? '停' : `${state.speed}×`;
    btn.classList.toggle('active', state.speed === 2);
    btn.classList.toggle('danger', state.speed === 0);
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
  function showLayer(id, focusId) {
    if (!returnFocus && document.activeElement instanceof HTMLElement) returnFocus = document.activeElement;
    el(id).classList.remove('hidden');
    el(focusId)?.focus({ preventScroll: true });
  }
  function hideLayer(id) {
    el(id).classList.add('hidden');
    if (!visibleModal() && returnFocus) {
      if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }
  }
  function openModal(title, sub, html, kind, context = null) {
    const firstOpen = el('mainModal').classList.contains('hidden');
    pauseForModal();
    currentModalKind = kind;
    currentModalContext = context;
    el('modalTitle').textContent = title;
    el('modalSub').textContent = sub || '';
    el('modalBody').innerHTML = html;
    hydrateArt(el('modalBody'));
    el('modalBody').scrollTop = 0;
    showLayer('mainModal', firstOpen ? 'modalTitle' : null);
  }
  function closeModal() {
    hideLayer('mainModal');
    currentModalKind = null;
    currentModalContext = null;
    resumeAfterModal();
    refreshHud();
  }
  function setBar(id, value) { const n = el(id); if (n) n.style.width = `${S.clamp(value || 0, 0, 100)}%`; }
  function riskLevel(value) { return value >= 75 ? 'critical' : value >= 40 ? 'warm' : 'calm'; }
  function riskName(value) { return value >= 75 ? '临界畸变' : value >= 40 ? '菌脉沸腾' : '清醒控菌'; }

  function refreshHud() {
    // 后台自动结算已达成的入道五劫赏赐，不烦前台点领奖！
    const autoClaims = S.autoClaimOnboarding(state);
    if (autoClaims.length) {
      autoClaims.forEach(m => { toast(`✦ ${m}`); W.addChronicle(state, m); });
      A.win?.();
      persist();
    }

    const stats = S.calcPlayerStats(state);
    const rank = S.getRankDef(state.rank);
    const corr = state.corrosion || 0;
    const wall = Math.floor(state.wallProgress || 0);
    const cap = S.getWallCap(state);
    el('hudRank').textContent = `${rank.short}·${S.getWallStage(wall)}`;
    el('hudApt').textContent = S.getAptitudeDef(state.aptitude).short;
    el('hudRegion').textContent = S.getRegionAt(state.player.x, state.player.y).short;

    // 仅在真正有风险时才亮出 1 枚紧凑警示徽章，平时保持顶栏彻底安静！
    const expiring = S.countExpiringHerbs(state);
    const starving = (state.guBag || []).filter(g => g.withered || g.hunger < 45).length;
    const alertEl = el('hudAlertPill');
    if (alertEl) {
      let alertTxt = '';
      if (starving > 0) alertTxt = `⚠ ${starving}株病菌缺粮`;
      else if (expiring > 0) alertTxt = `⚠ ${expiring}株稀菇明日枯败`;
      else if (stats.load.overload > 0) alertTxt = `⚠ 菌窍超载 +${stats.load.overload}`;
      else if (stats.visibleMutation >= 55) alertTxt = `⚠ 显性菌相过重`;
      alertEl.classList.toggle('hidden', !alertTxt);
      if (alertTxt) alertEl.textContent = alertTxt;
    }

    setBar('hudHpBar', state.hp / stats.maxHp * 100);
    setBar('hudCorrBar', corr);
    setBar('hudExpBar', state.rank >= 6 ? 100 : wall);
    el('hudHpText').textContent = `${Math.round(state.hp)}/${stats.maxHp}`;
    el('hudCorrText').textContent = `${Math.round(corr)}%`;
    el('hudCorrText').title = riskName(corr);
    el('topHud').dataset.risk = riskLevel(corr);
    el('hudExpText').textContent = state.rank >= 6 ? '仙境圆满' : `${wall}%/${cap}%`;
    el('hudStones').textContent = state.stones;
    el('hudTide').textContent = W.getTide(state).name;
    el('hudDay').textContent = `第${state.day}日 ${D.SHICHEN[state.shichenIdx] || '卯时'}`;
    syncSpeedButtons();

    const thumb = el('heroThumb');
    const key = heroKey(stats);
    thumb.style.setProperty('--ring', `${S.clamp(stats.visibleMutation, 0, 100)}%`);
    if (thumb.dataset.portrait !== key) {
      thumb.dataset.portrait = key;
      thumb.innerHTML = `<span class='thumb-glyph'>菌</span><img data-art='${key}' alt=''/>`;
      hydrateArt(thumb);
    }
    renderQuestBar();
    replaceNote('miniLogList', (state.chronicle || []).slice(0, 6).map(l => `<div class='log-line'>${esc(l)}</div>`).join(''));
  }

  const noteCache = new Map();
  function replaceNote(id, html) {
    if (noteCache.get(id) !== html) { el(id).innerHTML = html; noteCache.set(id, html); }
  }
  function renderQuestBar() {
    const bar = el('questBar');
    if (!bar) return;
    const prog = S.getStoryProgress(state);
    const ob = S.checkOnboarding(state);
    let ready = false;
    let kicker = '';
    let title = '';
    let detail = '';
    let btnHtml = '';

    if (prog.nextAvailable) {
      ready = true;
      const ch = prog.nextAvailable;
      const vol = D.STORY_VOLUMES.find(v => v.id === ch.volId);
      kicker = `✦ 主线新幕 · ${vol?.title.split(' · ')[0] || '启卷'} (${prog.completedCount}/${prog.total})`;
      title = ch.title;
      detail = '点击「启卷」观看古籍双立绘演出并落子算计，抉择将影响后卷人物后账。';
      btnHtml = action('启卷', 'open-story-ch', ch.id, 'gold tiny-btn');
    } else if (!ob.allDone && ob.nextStep) {
      const step = ob.nextStep;
      kicker = `眼前要务 · 达成自动发赏 (${Object.keys(state.onboardingClaimed || {}).length}/5)`;
      title = step.title;
      detail = `${step.goal}（赏：${step.rewardText}）`;
      btnHtml = action('前往', 'guide-ob', step.id, 'primary tiny-btn');
    } else if (prog.nextLocked) {
      kicker = `五卷主线 (${prog.completedCount}/${prog.total})`;
      title = `待启 · ${prog.nextLocked.title}`;
      detail = `解锁条件：${prog.nextLocked.unlockDesc}`;
      btnHtml = action('五卷', 'open-story-list', 1, 'tiny-btn');
    } else {
      ready = true;
      kicker = `✦ 五卷主线圆满`;
      title = '自由游历五域 · 谋夺仙菌';
      detail = '可回顾全卷或借春秋蜕菌逆流二周目斩断天意丝线。';
      btnHtml = action('阅卷', 'open-story-list', 1, 'gold tiny-btn');
    }

    bar.classList.toggle('ready', ready);
    const html = `<div class='quest-row'><div class='quest-info'><span class='quest-kicker'>${esc(kicker)}</span><strong class='quest-title'>${esc(title)}</strong></div>${btnHtml}</div>
      <details class='quest-fold'><summary>简述</summary><p>${esc(detail)}</p></details>`;
    replaceNote('questBar', html);
  }

  function openOriginModal() {
    pauseForModal();
    el('originGrid').innerHTML = D.ORIGINS.map(o => {
      const gus = o.startGu.map(id => D.MUSHROOMS[id]);
      const herbs = Object.entries(o.startHerbs || {}).filter(([, q]) => q > 0).map(([id, q]) => `${D.RARE_HERBS[id]?.name || id}×${q}`);
      const feeds = [...new Set(gus.map(g => D.ITEMS[g.feedItem].name))];
      const [name, grade] = o.name.split(' · ');
      const [difficulty, approach] = o.tag.split(' · ');
      return `<article class='fate-entry'>
        <button class='fate-choice' data-pick-origin='${esc(o.id)}' aria-label='${esc(o.name)}，以此身世入世'>
          <canvas class='fate-object' width='180' height='180' data-blockprint='${esc(o.id)}' aria-hidden='true'></canvas>
          <span class='fate-identity'><strong>${esc(name)}</strong><span>${esc(gus.map(g => g.name).join('、'))} · ${esc(approach)}</span></span>
          <span class='fate-enter'>入世 <i aria-hidden='true'>→</i></span>
        </button>
        <details class='fate-dossier'><summary><span>${esc(difficulty)} · ${esc(grade)} · ${o.stones} 元石</span><span class='fate-read'>命笺</span></summary>
          <p>${esc(o.perk)}</p><dl><dt>新鲜稀菇</dt><dd>${esc(herbs.join('、'))}</dd><dt>口粮</dt><dd>${esc(feeds.join('、'))}</dd></dl>
        </details></article>`;
    }).join('');
    window.ShadowPlay.inkIcons(el('originGrid'));
    showLayer('originModal', 'originHeading');
    el('originModal').scrollTop = 0;
  }

  function specimenCard(g) {
    const t = D.MUSHROOMS[g.id];
    const food = D.ITEMS[t.feedItem];
    const isFunc = Boolean(t.funcSlot);
    const slot = isFunc ? (state.equippedFunc || []).indexOf(g.uid) : (state.equippedGu || []).indexOf(g.uid);
    const hungry = !g.withered && g.hunger < 50;
    const rar = D.GU_RARITIES[g.rarity || 'common'] || D.GU_RARITIES.common;
    const afx = g.affixId ? D.GU_AFFIXES[g.affixId] : null;
    const loadCost = S.getGuLoadCost(state, g);
    const cmd = S.canCommandGu(state, g);
    const classes = [slot >= 0 && 'equipped', t.mutated && 'mutated', hungry && 'hungry', g.withered && 'withered', t.rank >= 6 && 'immortal'].filter(Boolean).join(' ');
    const hunger = g.withered ? '休眠 · 双倍口粮' : `${hungry ? '饥饿' : '饱食'} ${Math.round(g.hunger)}%`;
    const slotLabel = slot < 0 ? '' : isFunc ? pill(`机能槽 #${slot + 1}`, 'gold') : pill(`${shortcuts[slot]} · 战槽`, 'gold');
    const showManualFeed = state.autoFeed === false || g.withered || hungry;
    return `<article class='item-card ${classes}' style='--accent:${rar.color}'>
      <div class='specimen-head'>${renderArtBox(t.artKey, t.name.slice(0, 2))}<div><div class='rank-line' style='color:${rar.color}'>${rankText(t.rank)} · ${rar.name}${g.isVital ? ' · 本命' : ''}${t.isKeystone ? ' · 规则核' : ''}</div><h4 class='card-title'>${esc(t.name)}</h4><div class='cluster'>${pathPill(t.path)}${pill(`负荷 ${loadCost}`, 'bone')}${afx ? pill(`✦${afx.name}`, 'gold') : ''}</div></div></div>
      <div class='cluster'>${pill(hunger, hungry || g.withered ? 'blood' : 'rot')}${slotLabel}${g.enemyImprint ? pill('未洗印敌菌', 'blood') : ''}${!cmd.ok && !g.enemyImprint && !g.withered ? pill('真元锁死', 'blood') : ''}${g.sealedByTime && t.rank > state.rank ? pill('光阴封印', 'gold') : ''}</div>
      <p class='card-desc'>${esc(t.desc)}${afx ? `<br/><strong style='color:var(--gold)'>基因【${esc(afx.name)}】</strong>：${esc(afx.desc)}` : ''}</p>
      <p class='card-lore'>${isFunc ? '被动机能/提纯 · 装入机能槽生效' : `耗元 ${t.essenceCost} · 菌蚀 ${t.corrAdd >= 0 ? '+' : ''}${t.corrAdd}`}<br/>口粮 ${food.name} · 余 ${state.items[t.feedItem] || 0}${state.autoFeed !== false ? '（后台自动供养）' : ''}</p>
      <div class='card-actions'>
        ${g.enemyImprint ? action(`元石洗印(${18 * t.rank})`, 'cleanse-gu', `${g.uid}:stone`, 'gold') + action('稳菌散洗印', 'cleanse-gu', `${g.uid}:calm`, 'primary', !(state.items.calm_powder > 0)) : action(slot >= 0 ? (isFunc ? '卸下' : '卸下') : (isFunc ? '装入机能' : '出战'), isFunc ? 'toggle-func' : 'toggle-eq', g.uid, slot >= 0 ? 'primary' : '')}
        ${showManualFeed ? action(g.withered ? '双粮救活' : '供养', 'feed-gu', g.uid, g.withered ? 'danger' : '') : ''}
        ${t.id === 'blood_skull_cap' ? action('吞噬洗窍', 'blood-skull', g.uid, 'gold') : ''}
      </div></article>`;
  }

  // ==================== 统一菌窍修行中心（渐进式显露：一转精简 4 页，二转起自然开放融脉/杀招/福地！） ====================
  function openApertureModal(tab = 'strains') {
    if (typeof tab !== 'string') tab = 'strains';
    const stats = S.calcPlayerStats(state);
    const diag = S.diagnoseAperture(state);
    const rankDef = S.getRankDef(state.rank);
    const wall = Math.floor(state.wallProgress || 0);
    const wallCap = S.getWallCap(state);
    const reb = S.canRebirth(state);
    const herbGroups = S.getHerbGroups(state);
    const totalHerbs = herbGroups.reduce((s, g) => s + g.total, 0);
    const starvingCount = state.guBag.filter(g => g.hunger < 50 || g.withered).length;
    const lifePill = (state.rebirthCount || 0) > 0 ? pill(`第${state.rebirthCount + 1}世 · 先知`, 'gold') : '';
    const alignText = state.infamy >= 45 ? `魔道 ${state.infamy}` : state.rep >= 25 ? `正道 ${state.rep}` : '散修';

    const front = `<section class='aperture-front'>${renderArtBox(heroKey(stats), '菌修', 'lg')}<div>
      <div class='rank-line'>${esc(rankDef.name)} · ${S.getWallStage(wall)} (${wall}%/${wallCap}%)</div>
      <div class='cluster' style='margin:6px 0;'>${pill(S.getAptitudeDef(state.aptitude).name, 'gold')}${lifePill}${pill(`负荷 ${stats.load.used}/${stats.load.cap}`, stats.load.overload ? 'blood' : 'bone')}${pill(`菌相 ${stats.visibleMutation}${stats.hasVeil ? '(伪肤)' : ''}`, stats.visibleMutation >= 45 ? 'blood' : 'illusion')}${pill(alignText, state.infamy >= 45 ? 'blood' : 'rot')}</div>
      <p class='card-desc'>基础攻 ${stats.atk} · 气血 ${Math.round(state.hp)}/${stats.maxHp} · 真元 ${stats.maxEssence} (+${stats.turnRegen}/回合) · 菌蚀 ${Math.round(state.corrosion)}%</p>
      <div class='cluster'>${starvingCount > 0 || state.autoFeed === false ? action(`补粮供养 (${starvingCount})`, 'act', 'feed_all', starvingCount ? 'danger' : 'primary') : pill('✓ 后台自动供养运行中', 'rot')}${reb.ok ? action('✦ 春秋逆命重生', 'act', 'open_rebirth', 'gold') : ''}</div>
    </div></section>`;

    const tabDefs = [
      ['strains', `菌窍 (${state.equippedGu.length}/${rankDef.combatSlots})`],
      ['draw', `✦ 稀菇抽菌${totalHerbs ? ` (${totalHerbs})` : ''}`],
      ['wall', `冲窍破转 (${wall}%)`],
      ['refine', '菌鼎炼菌']
    ];
    if (state.rank >= 2) {
      tabDefs.push(
        ['organs', `五脏融脉 (${S.getOrganCount(state)}/${rankDef.organSlots})`],
        ['killermove', '杀招推演'],
        ['habitat', '福地与演武']
      );
    }
    const subTabs = `<div class='tabs-row'>${tabDefs.map(([id, label]) => action(label, 'ap-tab', id, `tab-pill ${tab === id ? 'active' : ''}`)).join('')}</div>`;

    let content = '';
    if (tab === 'strains') {
      const diagHtml = `<div class='diag-bar'>
        <div><span>菌窍负荷</span><strong>${diag.load.used} / ${diag.load.cap} ${diag.load.overload ? `(⚠超载+${diag.load.overload})` : '(稳固)'}</strong></div>
        <div><span>每回合净真元</span><strong style='color:${diag.netEssence >= 0 ? 'var(--rot)' : 'var(--blood)'}'>${diag.netEssence >= 0 ? '+' : ''}${diag.netEssence} / 回合</strong></div>
        <div><span>流派 / 实验录</span><strong>${diag.distinctPaths} 流派 · 已悟 ${diag.discoveredCount}/${diag.totalReactions}</strong></div>
        <div style='align-items:flex-end;justify-content:center;'>${action('零耗演武试招', 'start-dummy', 'dummy_heal', 'tiny-btn')}</div>
      </div>`;
      const medicines = [['clear_herb', '清心草(-18蚀)'], ['calm_powder', '稳菌散(-30蚀)'], ['jade_box', '阴寒玉匣(全菇+3日)'], ['spirit_marrow', '灵髓露(+16%窍)'], ['mother_ichor', '母菌液(洗窍)']].filter(([id]) => (state.items[id] || 0) > 0);
      const meds = medicines.length ? `<div class='section-bar medicines'><strong>常用丹散</strong><div class='cluster'>${medicines.map(([id, label]) => action(`${label} ×${state.items[id]}`, 'use-item', id, id === 'mother_ichor' || id === 'jade_box' ? 'gold' : '')).join('')}</div></div>` : '';
      const funcBag = state.guBag.filter(g => D.MUSHROOMS[g.id]?.funcSlot);
      const combatBag = state.guBag.filter(g => !D.MUSHROOMS[g.id]?.funcSlot);
      const items = Object.entries(state.items).filter(([, q]) => q > 0).map(([id, q]) => `<span class='pill' title='${esc(D.ITEMS[id]?.desc || '')}'>${esc(D.ITEMS[id]?.name || id)} ×${q}</span>`).join('');
      content = `${diagHtml}${meds}
        ${heading(`出战病菌（战槽 ${state.equippedGu.length}/${rankDef.combatSlots}）`, `${combatBag.length} 株`)}
        <div class='grid-3'>${combatBag.map(specimenCard).join('')}</div>
        ${funcBag.length ? `${heading(`机能与提纯奇菌（机能槽 ${(state.equippedFunc || []).length}/${rankDef.funcSlots}）`, `${funcBag.length} 株`)}<div class='grid-3'>${funcBag.map(specimenCard).join('')}</div>` : ''}
        <details class='adv-fold' style='margin-top:14px;'><summary>查看行囊口粮、舍利与触媒 (${Object.values(state.items).filter(v => v > 0).length} 项)</summary><div class='cluster' style='margin-top:8px;'>${items || '空置'}</div></details>`;
    } else if (tab === 'draw') {
      let drawStageHtml = '';
      if (activeDrawSession) {
        const ds = activeDrawSession;
        const cardsHtml = ds.cards.map(c => {
          const t = D.MUSHROOMS[c.guId];
          const rar = D.GU_RARITIES[c.rarity] || D.GU_RARITIES.common;
          const afx = c.affixId ? D.GU_AFFIXES[c.affixId] : null;
          if (!c.revealed) {
            return `<div class='draw-card unrevealed' style='--draw-delay:${c.idx * 85}ms' data-flip-card='${c.idx}'><img class='draw-back-art' data-art='ui_draw_card_back' alt=''/><div class='draw-card-overlay'><div class='wax-seal'>封</div><strong>未知菌影 #${c.idx + 1}</strong><span class='card-lore'>点击撕开火漆封引</span></div></div>`;
          }
          const canGrabFree = ds.freeRemaining > 0 && !c.claimed && ds.ambushCleared;
          const canGrabCage = ds.freeRemaining <= 0 && !c.claimed && ds.ambushCleared && (state.items.wild_cage || 0) > 0;
          return `<article class='draw-card rarity-${c.rarity}' style='--draw-delay:0ms'>
            <div class='specimen-head'>${renderArtBox(t.artKey, t.name.slice(0, 2))}<div><span class='rank-line' style='color:${rar.color}'>✦ ${rar.name} · ${rankText(t.rank)}</span><h4 class='card-title'>${esc(t.name)}</h4><div class='cluster'>${pathPill(t.path)}${afx ? pill(`基因·${afx.name}`, 'gold') : ''}</div></div></div>
            <p class='card-desc'>${esc(t.desc)}${afx ? `<br/><strong style='color:var(--gold)'>${esc(afx.name)}：</strong>${esc(afx.desc)}` : ''}</p>
            <div class='card-actions'>${c.claimed ? '<button disabled>✓ 已入窍</button>' : canGrabFree ? action('收入菌窍', 'claim-draw', `${c.idx}:0`, 'primary') : canGrabCage ? action(`竹筒强抢 (余${state.items.wild_cage})`, 'claim-draw', `${c.idx}:1`, 'gold') : '<button disabled>已选定</button>'}</div>
          </article>`;
        }).join('');
        const ambushBanner = !ds.ambushCleared ? `<div class='section-bar'><strong style='color:var(--blood)'>⚠ 禁忌腐引惊动【${esc(ds.ambushEnemy.name)}】截胡！击退后方可捕菌！</strong>${action('迎战截胡者', 'fight-ambush', 1, 'danger')}</div>` : '';
        drawStageHtml = `<div class='section-bar'><div><strong>正在散香开盒 · 【${esc(ds.herbName)}】${ds.isAncient ? '（千年老菇）' : ''}</strong><p class='card-desc'>点击封蜡翻牌，免费带走 1 株${(state.items.wild_cage || 0) > 0 ? '（可用竹筒多抢 1 株）' : ''}。</p></div>${action('收起', 'close-draw', 1)}</div>${ambushBanner}<div class='draw-stage'>${cardsHtml}</div>`;
      }
      const pityNote = `保底积郁 ${state.drawPity || 0}/4（满 4 下株鲜菇必出极品以上） · 竹筒 ×${state.items.wild_cage || 0}`;
      const groupsHtml = herbGroups.length ? herbGroups.map(g => {
        const h = g.herb;
        return `<article class='item-card ${g.freshCount > 0 ? 'equipped' : ''}' style='--accent:${D.PATHS[h.path].color}'>
          <div class='specimen-head'>${renderArtBox(h.artKey, h.name.slice(0, 2))}<div><div class='rank-line'>${rankText(h.rank)}奇植 · 最早剩 ${g.minFreshLeft} 日</div><h4 class='card-title'>${esc(h.name)} ×${g.total}</h4><div class='cluster'>${pill(`新鲜 ×${g.freshCount}`, 'rot')}${g.wiltedCount ? pill(`萎蔫 ×${g.wiltedCount}`, 'blood') : ''}${g.ancientCount ? pill(`千年 ×${g.ancientCount}`, 'gold') : ''}</div></div></div>
          <p class='card-desc'>${esc(h.desc)}</p>
          <div class='card-actions'>${action('✦ 散香抽菌（3选1）', 'start-draw', `${g.id}:normal`, 'gold')}</div>
          <details class='adv-fold'><summary>进阶加注 / 炼淬窍露 ▾</summary><div class='adv-fold-body'>
            ${action('血引加注 (-15%血·高词条)', 'start-draw', `${g.id}:blood`, 'danger tiny-btn')}
            ${action('禁忌腐引 (22元石·赌规则核)', 'start-draw', `${g.id}:forbidden`, 'gold tiny-btn')}
            ${action('炼淬窍露 (+16%窍壁)', 'herb-dew', g.id, 'tiny-btn')}
          </div></details></article>`;
      }).join('') : `<div class='section-bar'>暂无稀世奇菇！野外采集、螳螂捕蝉奇遇或坊市均可获取。</div>`;
      content = `${drawStageHtml}<div class='section-bar'><div><strong>稀菇散香抽菌台</strong><p class='card-desc'>${pityNote}</p></div></div><div class='grid-2'>${groupsHtml}</div>`;
    } else if (tab === 'wall') {
      const brk = S.getBreakthroughInfo(state, { useCalm: brkUseCalm, boostStones: brkBoostStones });
      const curRelics = Object.values(D.ITEMS).filter(it => it.isRelic && (state.items[it.id] || 0) > 0);
      const purActive = S.hasPurifierForRank(state, state.rank);
      const capNotice = wallCap < 100
        ? `<strong style='color:#ff8f8f'>⚠ 窍壁卡在 ${wallCap}% 天花板！</strong> 需装【${state.rank}转提纯奇菌(如酒糟酵菌)】或吞服【${rankDef.short}菌舍利】破顶！`
        : `<strong style='color:var(--rot)'>✓ 已破天花板（上限 100%）！</strong> 磨至巅峰即可发起冲窍破转！`;
      content = `<div class='section-bar'><div>
        <h3>${esc(rankDef.name)} · ${S.getWallStage(wall)}（${wall}% / 上限 ${wallCap}%）</h3>
        <div class='wall-bar-wrap'><div class='wall-fill' style='width:${wall}%'></div><div class='wall-cap-line' style='left:${wallCap}%'></div></div>
        <p class='card-desc'>${capNotice}</p>
        <p class='card-lore'>每日自然温窍 +${S.getAptitudeDef(state.aptitude).dailyWallRate}% · 提纯奇菌：${purActive ? '生效中(+30%上限)' : '未装'} · 破壁韧纹：${state.breakTenacity || 0} 道</p>
      </div></div>
      <div class='grid-2'>
        <article class='item-card'><h4 class='card-title'>炼化元石磨窍</h4><p class='card-desc'>耗 ${10 * state.rank} 元石冲刷窍壁 +7%（受 ${wallCap}% 上限约束）。</p><div class='card-actions'>${action(`耗 ${10 * state.rank} 元石磨窍`, 'temper-wall', 1, 'primary', state.rank >= 6)}</div></article>
        <article class='item-card'><h4 class='card-title'>吞服破壁菌舍利</h4><p class='card-desc'>无视资质天花板，直接 +32% 进度并拉满上限至 100%！</p><div class='card-actions'>${curRelics.length ? curRelics.map(r => action(`吞服 ${r.name} (×${state.items[r.id]})`, 'use-relic', r.id, 'gold')).join('') : '<button disabled>暂无菌舍利（死窟/险地/鬼市/霸主出产）</button>'}</div></article>
      </div>
      <div class='section-bar'><div>
        <strong>冲窍破转劫 → ${state.rank < 6 ? esc(S.getRankDef(state.rank + 1).name) : '已证极境'}</strong>
        <p class='card-desc'>${brk.ok ? `成功率 <strong>${pct(brk.chance)}%</strong>（需 ${brk.needStones} 元石；败则留 +15% 韧纹）` : esc(brk.reason)}</p>
        <div class='cluster' style='margin-top:6px;'>
          <label style='font-size:12px;'><input type='checkbox' id='chkBrkCalm' ${brkUseCalm ? 'checked' : ''} ${disabled(!(state.items.calm_powder > 0))}/> 稳菌散 +18% (余${state.items.calm_powder || 0})</label>
          <label style='font-size:12px;'><input type='checkbox' id='chkBrkStones' ${brkBoostStones ? 'checked' : ''}/> 加倍元石 +14%</label>
        </div>
      </div>${action(brk.ok ? `发起冲窍 (${pct(brk.chance)}%)` : '条件未足', 'do-breakthrough', 1, 'gold', !brk.ok)}</div>`;
    } else if (tab === 'refine') {
      content = renderRefineBody();
    } else if (tab === 'organs') {
      content = renderOrgansBody();
    } else if (tab === 'killermove') {
      content = renderKillerMoveBody();
    } else {
      const habs = S.ensureHabitats(state);
      const idleGu = state.guBag.filter(g => !g.withered && !g.enemyImprint && !state.equippedGu.includes(g.uid) && !(state.equippedFunc || []).includes(g.uid));
      const habCards = D.HABITATS.map(h => {
        const slot = habs[h.id] || { level: 0, stewardUid: null, plantedHerb: null };
        const curDef = slot.level > 0 ? h.levels[slot.level - 1] : null;
        const nextDef = h.levels[slot.level] || null;
        const eligible = idleGu.filter(g => D.MUSHROOMS[g.id].path === h.path || D.MUSHROOMS[g.id].path === 'meta');
        const stewardOpts = `<option value=''>— 不驻守 —</option>` + eligible.map(g => `<option value='${esc(g.uid)}' ${slot.stewardUid === g.uid ? 'selected' : ''}>${rankText(D.MUSHROOMS[g.id].rank)} ${esc(D.MUSHROOMS[g.id].name)}</option>`).join('');
        const herbButtons = slot.level > 0 && herbGroups.length
          ? herbGroups.slice(0, 2).map(g => action(`栽·${g.herb.name}`, 'plant-herb', `${h.id}:${g.id}`, 'tiny-btn')).join('') : '';
        return `<article class='item-card ${slot.level > 0 ? 'equipped' : ''}' style='--accent:${D.PATHS[h.path].color}'>
          <div class='card-top'><h4 class='card-title'>${esc(h.name)}</h4>${pill(slot.level > 0 ? `${numerals[slot.level]}阶` : '未开辟', slot.level > 0 ? 'rot' : '')}</div>
          <div class='habitat-meta'><div>产出：${curDef ? esc(curDef.summary) : '尚未开辟'}</div><div>栽菇：${slot.plantedHerb ? esc(D.RARE_HERBS[slot.plantedHerb]?.name) + '（永保鲜·自引野菌）' : '未栽'}</div></div>
          ${slot.level > 0 ? `<label style='font-size:12px;'>菌母：<select class='steward-select' data-hab-steward='${esc(h.id)}'>${stewardOpts}</select></label>` : ''}
          <div class='card-actions'>${nextDef ? action(`${slot.level ? '升阶' : '开辟'} · ${nextDef.stones}石`, 'up-hab', h.id, 'gold', state.rank < nextDef.reqRank) : '<button disabled>三阶圆满</button>'}${herbButtons}</div></article>`;
      }).join('');
      const dummyCards = D.TRAINING_DUMMIES.map(d => `<article class='item-card' style='--accent:${D.PATHS[d.path].color}'>
        <div class='card-top'><h4 class='card-title'>${esc(d.name)}</h4>${pill('零损耗', 'rot')}</div>
        <p class='card-desc'>${esc(d.mechHint)}</p>
        <div class='card-actions'>${action('演武试招', 'start-dummy', d.id, 'primary')}</div></article>`).join('');
      content = `<div class='grid-2'>${habCards}</div>${heading('零耗腐木桩演武（实战试招不损血与道具）')}<div class='grid-3'>${dummyCards}</div>`;
    }

    openModal('菌窍修行', state.rank < 2 ? '一转打根基：抽菌、悟反应、破壁冲二转（晋二转后自动解封融脉、杀招与福地）。' : '内视菌窍：出战配装、抽菌、冲窍、炼菌、五脏融脉与杀招推演一站统管。', `${front}${subTabs}${content}`, 'aperture', tab);
  }

  function renderOrgansBody() {
    const rankDef = S.getRankDef(state.rank);
    const organs = S.ensureOrgans(state);
    const usedSlots = S.getOrganCount(state);
    const nodes = D.ORGANS.map(org => {
      const cur = organs[org.id];
      const p = D.PATHS[org.path];
      return `<span class='organ-node ${cur ? 'lit' : ''}' style='--accent:${p.color}'><i>${esc(p.short[0])}</i><span>${esc(org.name.split('·')[0])} · ${cur ? esc(cur.guName) : '待融'}</span></span>`;
    }).join('');
    const intro = `<section class='section-bar organs-atlas-bar'>${renderArtBox('ui_organs_atlas', '内景脉图', 'atlas')}<div><div class='card-top'><strong>五脏活菌融脉图（永久免口粮、腾出负荷）</strong>${pill(`已融 ${usedSlots} / ${rankDef.organSlots} 槽`, 'gold')}</div><p class='card-desc'>将同道非本命活菌炼入脏腑五窍，随脉图灵纹共鸣；支持【以高吞低】覆盖重铸。</p><div class='organ-node-row'>${nodes}</div></div></section>`;
    return intro + D.ORGANS.map(org => {
      const cur = organs[org.id];
      const candidates = state.guBag.filter(g => !g.isVital && !g.withered && !g.enemyImprint && D.MUSHROOMS[g.id]?.path === org.path);
      const btns = candidates.length
        ? candidates.map(g => {
            const t = D.MUSHROOMS[g.id];
            return action(`${cur ? '覆脉·' : '融脉·'}${rankText(t.rank)} ${t.name}`, 'fuse-organ', `${org.id}:${g.uid}`, cur ? 'danger' : 'primary');
          }).join('')
        : `<span class='card-lore'>暂无闲置【${D.PATHS[org.path].short}】活菌</span>`;
      return `<article class='atlas-page' style='--accent:${D.PATHS[org.path].color}'>
        <div class='atlas-specimen'>${renderArtBox(org.artKey, D.PATHS[org.path].short)}<h3>${esc(org.name)}</h3><p class='card-lore'>${cur ? `已融：${rankText(cur.rank)} ${esc(cur.guName)}` : '未融脉'}</p></div>
        <div><p class='pro'><b>利</b>${esc(org.bonusDesc)}</p><p class='con'><b>弊</b>${esc(org.drawbackDesc)}</p><div class='card-actions'>${btns}</div></div></article>`;
    }).join('');
  }

  function renderRefineBody() {
    const reg = S.getRegionAt(state.player.x, state.player.y);
    const calmQty = state.items.calm_powder || 0;
    const useCalm = refineUseCalm && calmQty > 0;
    const front = `<section class='section-bar furnace ${useCalm ? '' : 'risky'}'>${renderArtBox('ui_alchemy_furnace', '菌鼎')}<div><span class='rank-line'>当前地气：${reg.short} (${D.PATHS[reg.path].short} +12%) · 词条遗传 55%</span><p class='card-desc'>${useCalm ? '稳菌护主菌，成率 +18%' : `<strong class='gamble'>不放稳菌散：败炼 28% 概率诞生禁忌异种/规则核！</strong>`}</p></div><label class='calm-switch'><input id='chkCalmPowder' type='checkbox' ${useCalm ? 'checked' : ''} ${disabled(!calmQty)}/>稳菌散 · 余 ${calmQty}</label></section>`;
    const learned = D.REFINE_RECIPES.filter(r => state.recipes.includes(r.id));
    const renderCard = rec => {
      const out = D.MUSHROOMS[rec.outId];
      const ch = S.calcRefineChance(state, rec.id, useCalm);
      const ing = S.findRefineIngredients(state, rec);
      return `<article class='item-card' style='--accent:${D.PATHS[out.path].color}'><div class='card-top'><div class='specimen-head'>${renderArtBox(out.artKey, '菌方')}<div><div class='rank-line'>${rankText(out.rank)}${out.isUniqueImmortal ? ' · 唯一仙菌' : ''}</div><h4 class='card-title'>${esc(out.name)}</h4>${pathPill(out.path)}</div></div><strong class='recipe-total'>${pct(ch.total)}%</strong></div>
        <div class='equation'><span class='reagent'><small>主菌</small>${D.MUSHROOMS[rec.mainId].name}</span><i>+</i><span class='reagent'><small>辅菌</small>${D.MUSHROOMS[rec.auxId].name}</span><i>+</i><span class='reagent'><small>触媒</small>${D.ITEMS[rec.catalyst].name}×${rec.catQty}</span></div>
        <div class='card-actions'>${action(ing.ok ? `开炉炼菌 (${rec.stones}石)` : ing.msg, 'refine', rec.id, ing.ok ? 'primary' : '', !ing.ok)}</div></article>`;
    };
    const readyList = learned.filter(r => S.findRefineIngredients(state, r).ok);
    const lockedList = learned.filter(r => !S.findRefineIngredients(state, r).ok);
    const readyHtml = readyList.length
      ? `${heading('当前材料齐备 · 可立时开炉', `${readyList.length} 张`)}<div class='grid-2'>${readyList.map(renderCard).join('')}</div>`
      : `<div class='section-bar'>暂无材料齐备的菌方（展开下方查看所需主辅菌与触媒）。</div>`;
    const lockedHtml = lockedList.length
      ? `<details class='adv-fold' style='margin-top:12px;' ${readyList.length ? '' : 'open'}><summary>展开查看材料未齐的菌方 (${lockedList.length} 张) ▾</summary><div class='grid-2' style='margin-top:10px;'>${lockedList.map(renderCard).join('')}</div></details>`
      : '';
    return `${front}${readyHtml}${lockedHtml}`;
  }

  function renderKillerMoveBody() {
    const rank = S.getRankDef(state.rank);
    const live = state.guBag.filter(g => !g.withered && !g.enemyImprint && !D.MUSHROOMS[g.id]?.funcSlot);
    const byUid = u => live.find(g => g.uid === u);
    if (!byUid(kmDraftCore)) kmDraftCore = live[0]?.uid || null;
    kmDraftSlot = Math.min(kmDraftSlot, Math.max(0, rank.killerSlots - 1));
    kmDraftAux = kmDraftAux.filter(u => u !== kmDraftCore && byUid(u));
    if (!kmDraftAux.length && live.length >= 2) kmDraftAux = [live.find(g => g.uid !== kmDraftCore).uid];
    const preview = kmDraftCore ? S.previewKillerMove(state, kmDraftCore, kmDraftAux, kmDraftFuse) : null;
    const slotsBar = [0, 1].filter(i => i < rank.killerSlots).map(i => action(`${i ? 'G' : 'F'} · ${state.killerMoves?.[i]?.name || '空杀招槽'}`, 'km-slot', i, `tab-pill ${kmDraftSlot === i ? 'active' : ''}`)).join('');
    const fuseBar = state.rank >= 3 ? `<h4>阵眼引信（条件修饰）</h4><div class='cluster'>${D.KILLER_FUSES.map(f => action(`${kmDraftFuse === f.id ? '✓ ' : ''}${f.name}`, 'km-fuse', f.id, kmDraftFuse === f.id ? 'gold' : '')).join('')}</div>` : '';
    const selection = (g, core) => {
      const t = D.MUSHROOMS[g.id];
      const on = core ? g.uid === kmDraftCore : kmDraftAux.includes(g.uid);
      return action(`${on ? '✓ ' : ''}${rankText(t.rank)} ${t.name}`, core ? 'km-core' : 'km-aux', g.uid, on ? (core ? 'primary' : 'gold') : '');
    };
    const discSigs = state.discoveredSignatures || [];
    const library = D.SIGNATURE_KILLER_MOVES.map(s => {
      const known = discSigs.includes(s.id);
      return `<article class='item-card ${known ? 'equipped' : 'rx-card undiscovered'}' style='--accent:${D.PATHS[s.path].color}'><div class='card-top'><h4 class='card-title'>${known ? esc(s.name) : '??? · 未知真传'}</h4>${pathPill(s.path)}</div><p class='card-desc'>${known ? esc(s.desc) : `线索：【${D.PATHS[s.path].short}】阵心 + 【${s.matchAuxPaths.map(p => D.PATHS[p].short).join('／')}】辅菌`}</p></article>`;
    }).join('');
    const output = preview ? `<div>${preview.isSignature ? `<span class='true-seal'>真传</span>` : `<span class='rank-line'>自创杀招</span>`}<h3>${esc(preview.name)}</h3><p class='card-desc'>${esc(preview.desc)}</p><p class='card-lore'>威力 ${preview.mult}× · ${preview.needsChannel ? '1AP结阵蓄力' : '2AP瞬发'} · 真元 ${preview.essenceCost} · 菌蚀 +${preview.corrAdd}</p><div class='card-actions'>${action(`铭刻至 ${kmDraftSlot ? 'G' : 'F'} 槽`, 'km-save', 1, 'gold')}</div></div>` : '请选核心病菌与至少 1 株辅菌。';
    return `<div class='tabs-row'>${slotsBar}</div><section class='section-bar'>${output}</section><section class='section-bar choices'><h4>阵心 · 择一</h4><div class='cluster'>${live.map(g => selection(g, true)).join('')}</div><h4>辅菌 · 择一至二</h4><div class='cluster'>${live.filter(g => g.uid !== kmDraftCore).map(g => selection(g, false)).join('') || '需至少两株战菌'}</div>${fuseBar}</section><details class='adv-fold' style='margin-top:12px;'><summary>查看真传杀招实验谱（已悟 ${discSigs.length}/${D.SIGNATURE_KILLER_MOVES.length}）▾</summary><div class='grid-3' style='margin-top:10px;'>${library}</div></details>`;
  }

  function openPathogensModal() { openApertureModal(state.rank >= 2 ? 'organs' : 'wall'); }
  function openRefineModal() { openApertureModal('refine'); }
  function openKillerMoveModal() { openApertureModal(state.rank >= 2 ? 'killermove' : 'wall'); }

  function describeStoryChoice(c) {
    const parts = [];
    if (c.stonesDelta > 0) parts.push(`元石 +${c.stonesDelta}`);
    if (c.stonesDelta < 0) parts.push(`耗元石 ${-c.stonesDelta}`);
    for (const [k, q] of Object.entries(c.itemCost || {})) parts.push(`耗${D.ITEMS[k]?.name || k}×${q}`);
    for (const [k, q] of Object.entries(c.itemGive || {})) parts.push(`获${D.ITEMS[k]?.name || k}×${q}`);
    if (c.herbGive && D.RARE_HERBS[c.herbGive]) parts.push(`鲜菇【${D.RARE_HERBS[c.herbGive].name}】`);
    if (c.recipeGive) {
      const rec = D.REFINE_RECIPES.find(r => r.id === c.recipeGive);
      if (rec && D.MUSHROOMS[rec.outId]) parts.push(`残方【${D.MUSHROOMS[rec.outId].name}】`);
    }
    if (c.wallGain) parts.push(`窍壁 +${c.wallGain}%`);
    if (c.hpPctDelta < 0) parts.push(`气血 ${Math.round(c.hpPctDelta * 100)}%`);
    if (c.daoPath && c.daoDelta) parts.push(`${D.PATHS[c.daoPath]?.short || ''}道痕 +${c.daoDelta}`);
    if (c.repDelta) parts.push(`声望 ${c.repDelta > 0 ? '+' : ''}${c.repDelta}`);
    if (c.infamyDelta) parts.push(`恶名 +${c.infamyDelta}`);
    if (c.heavenCut) parts.push('✦ 斩断天意丝线 +1（真结局关键）');
    if (c.battleEnemy) parts.push(`⚔ 触发宿敌实战【${c.battleEnemy.name}】`);
    if (c.openEnding) parts.push('✦ 刻碑见证最终结局');
    return parts.join(' · ') || '推进因果脉络';
  }

  function openStoryChapterModal(chId) {
    const ch = (D.STORY_CHAPTERS || []).find(c => c.id === chId);
    if (!ch) return;
    const vol = D.STORY_VOLUMES.find(v => v.id === ch.volId) || D.STORY_VOLUMES[0];
    const st = S.ensureStory(state);
    const stats = S.calcPlayerStats(state);
    const rankDef = S.getRankDef(state.rank);
    const aptDef = S.getAptitudeDef(state.aptitude);
    const doneKey = st.completed[ch.id];
    const unlocked = S.isChapterUnlocked(state, ch);
    A.storyOpen?.();

    const parableHtml = `<section class='parable-folio'>
      <div class='parable-folio-head'><h4>${esc(vol.parableTitle)}</h4><span class='parable-seal'>${esc(vol.title.split(' · ')[0])} · 病祖篇</span></div>
      <blockquote>${esc(vol.parableText)}</blockquote>
    </section>`;

    const dynamicNotes = (ch.flagNotes || []).filter(fn => {
      const cur = st.flags[fn.flag];
      return fn.eq === false ? !cur : cur === fn.eq;
    }).map(fn => `<div class='flag-note'>${esc(fn.text)}</div>`).join('');

    const stageHtml = `<section class='theater-stage'>
      <div class='theater-actor actor-left'>${renderArtBox(heroKey(stats), '沈晦', 'lg')}<strong>沈晦</strong><small>${esc(rankDef.short)} · ${esc(aptDef.short)}</small></div>
      <div class='theater-script'><p>${esc(ch.scene)}</p>${dynamicNotes}</div>
      <div class='theater-actor actor-right'>${renderArtBox(ch.artKey, ch.speaker.slice(0, 2), 'lg')}<strong>${esc(ch.speaker)}</strong><small>${esc(ch.speakerTitle)}</small></div>
    </section>`;

    let footerHtml = '';
    if (doneKey) {
      footerHtml = `<div class='section-bar'><div><strong>✓ 本幕已刻入菌史</strong><p class='card-desc'>当时抉择：${esc(st.chosenLog[ch.id] || doneKey)}（因果既定，无法回改）</p></div>${action('返回主线五卷', 'story-back', 1, 'primary')}</div>`;
    } else if (!unlocked) {
      footerHtml = `<div class='section-bar'><div><strong>🔒 尚未启卷</strong><p class='card-desc'>启卷条件：${esc(ch.unlockDesc)}</p></div>${action('返回主线五卷', 'story-back', 1)}</div>`;
    } else {
      const prophetBtn = (state.rebirthCount || 0) >= 1 && ch.prophetChoice
        ? `<button class='story-choice-btn prophet-btn' data-story-choice='${esc(ch.id)}:prophet'>
            <div class='story-choice-top'><strong>${esc(ch.prophetChoice.label)}</strong>${pill('二周目 · 识破天意', 'gold')}</div>
            <span class='story-choice-meta'>${esc(describeStoryChoice(ch.prophetChoice))}</span>
          </button>`
        : '';
      const choiceBtns = (ch.choices || []).map(c => {
        const flagOk = S.isStoryChoiceAvailable(state, c);
        const needStones = (c.stonesDelta || 0) < 0 && state.stones < -c.stonesDelta;
        const missingItem = Object.entries(c.itemCost || {}).find(([k, q]) => (state.items[k] || 0) < q);
        const lockReason = !flagOk ? '（需前置人物后账解锁）' : needStones ? `（元石不足 ${-c.stonesDelta}）` : missingItem ? `（缺少${D.ITEMS[missingItem[0]]?.name}×${missingItem[1]}）` : '';
        return `<button class='story-choice-btn' data-story-choice='${esc(ch.id)}:${esc(c.key)}' ${disabled(!flagOk || needStones || Boolean(missingItem))}>
          <div class='story-choice-top'><strong>${esc(c.label)}</strong>${c.tag ? pill(c.tag, c.battleEnemy ? 'blood' : 'gold') : ''}</div>
          <span class='story-choice-meta'>${esc(describeStoryChoice(c))}${lockReason ? ` <b style='color:var(--blood)'>${esc(lockReason)}</b>` : ''}</span>
        </button>`;
      }).join('');
      footerHtml = `${heading('菌道算计 · 择一落子', (state.rebirthCount || 0) >= 1 ? '二周目先知可洞察天意丝线' : '抉择将化作人物后账影响后卷')}<div class='story-choices'>${prophetBtn}${choiceBtns}</div>`;
    }

    openModal(`${vol.title} · ${ch.title}`, `${vol.rankRange} · 人物后账实时联动`, `${parableHtml}${stageHtml}${footerHtml}`, 'story_chapter', ch.id);
  }

  function openJianghuModal(tab = 'story') {
    const tabs = [['story', '主线五卷'], ['npcs', `人物三幕 (${D.NPCS.length})`], ['travel', '五域遁行'], ['chronicle', '因果与结局']].map(([id, text]) => action(text, 'jh-tab', id, `tab-pill ${id === tab ? 'active' : ''}`)).join('');
    let body;
    if (tab === 'story') {
      const st = S.ensureStory(state);
      const prog = S.getStoryProgress(state);
      const f = st.flags || {};
      const guyueTxt = f.guyue_fate === 'mole' ? '暗桩内线（卷三传信）' : f.guyue_fate === 'dead' ? '已葬毒雾（斩草除根）' : '山寨暗斗未决';
      const achouTxt = f.achou_fate === 'ally' ? '鬼市善缘（卷五赠双倍母液）' : f.achou_fate === 'exploited' ? '冷血榨取（卷五唯认筹码）' : '尚在枯骨鬼市';
      const jiTxt = f.ji_final_stance === 'ally' ? '✦ 断枷冷盟（卷五削弱天祖！）' : f.ji_final_stance === 'duel_won' ? '绝巅问剑 · 对等棋手' : f.exposed_edict_to_ji ? '霜心初裂（手握血坛密令）' : f.blackmailed_sect ? '视你为巨魔（雷岭死敌）' : '净火圣女 · 一号宿敌';
      const heavenTxt = prog.heavenCutCount >= 2 ? `✦ 已斩 ${prog.heavenCutCount} 缕（已达隐藏真结局【执棋斩天】！）` : (state.rebirthCount || 0) >= 1 ? `已斩 ${prog.heavenCutCount}/2 缕（二周目寻金字抉择）` : '首周目尚在棋局中（二周目觉醒）';

      const topBar = `<div class='section-bar'>
        <div><strong>《菇真人》五卷小说主线 · 进度 ${prog.completedCount} / ${prog.total} 幕</strong>
        <p class='card-desc'>循《本草异志 · 病祖五篇》推进五域算计，每卷抉择化作动态人物后账；二周目更可亲手斩断天意丝线，解锁第四隐藏真结局【执棋斩天】！</p></div>
        ${prog.nextAvailable ? action(`✦ 启卷 · ${prog.nextAvailable.title}`, 'story-open', prog.nextAvailable.id, 'gold') : pill(prog.allDone ? '五卷圆满' : '修行破境解封下幕', 'gold')}
      </div>
      <div class='ledger-grid'>
        <div class='ledger-chip'><span>卷一后账 · 古月寒</span><strong>${esc(guyueTxt)}</strong></div>
        <div class='ledger-chip'><span>卷二后账 · 盲眼阿丑</span><strong>${esc(achouTxt)}</strong></div>
        <div class='ledger-chip'><span>五卷宿敌 · 纪清霜</span><strong>${esc(jiTxt)}</strong></div>
        <div class='ledger-chip'><span>天意棋局 · 斩丝进度</span><strong>${esc(heavenTxt)}</strong></div>
      </div>`;

      const volumesHtml = (D.STORY_VOLUMES || []).map(vol => {
        const reg = D.REGIONS.find(r => r.id === vol.region);
        const chs = (D.STORY_CHAPTERS || []).filter(c => c.volId === vol.id);
        const chHtml = chs.map(ch => {
          const done = Boolean(st.completed[ch.id]);
          const unlocked = S.isChapterUnlocked(state, ch);
          const statusCls = done ? 'done' : unlocked ? 'ready' : 'locked';
          const badge = done ? pill('✓ 已结', 'rot') : unlocked ? pill('✦ 可启卷', 'gold') : pill('🔒 未启');
          const btn = done ? action('回味旧卷', 'story-open', ch.id, 'tiny-btn') : unlocked ? action('启卷演出', 'story-open', ch.id, 'gold tiny-btn') : `<span class='card-lore'>${esc(ch.unlockDesc)}</span>`;
          return `<div class='chapter-mini ${statusCls}'>
            <div class='card-top'><strong class='card-title' style='font-size:13.5px'>${esc(ch.title)}</strong>${badge}</div>
            <div class='card-lore'>主登场：${esc(ch.speaker)}</div>
            <div class='card-actions'>${btn}</div>
          </div>`;
        }).join('');
        return `<section class='vol-folio' style='--accent:${reg?.accent || '#b99c62'}'>
          <div class='card-top'><div><h3>${esc(vol.title)}</h3><span class='card-lore'>${esc(vol.rankRange)} · ${esc(reg?.name || '')}</span></div>${pill(vol.parableTitle.replace(/《|》/g, ''), 'gold')}</div>
          <div class='vol-folio-quote'>${esc(vol.parableText)}</div>
          <div class='chapter-row'>${chHtml}</div>
        </section>`;
      }).join('');
      body = topBar + volumesHtml;
    } else if (tab === 'npcs') {
      body = `<div class='grid-2'>${D.NPCS.map(n => {
        const reg = D.REGIONS.find(r => r.id === n.region);
        const unlocked = W.isRegionUnlocked(state, n.region);
        const idx = state.npcActs[n.id] || 0;
        const done = idx >= n.acts.length;
        return `<article class='item-card'><header class='card-top'><div class='specimen-head'>${renderArtBox(n.artKey, n.name.slice(0, 2))}<div><h3>${n.name}</h3><span class='card-lore'>${n.title} · ${reg.short}</span></div></div>${pill(done ? '尘埃落定' : `第${idx + 1}/${n.acts.length}幕`, done ? 'rot' : 'gold')}</header><p class='card-desc'>${n.bio}</p><div class='card-actions'>${action(!unlocked ? `需破障入${reg.short}` : done ? '因果已了' : n.acts[idx].title, 'npc-meet', n.id, 'primary', !unlocked || done)}</div></article>`;
      }).join('')}</div>`;
    } else if (tab === 'travel') {
      body = `<div class='page-list'>${D.REGIONS.map(reg => {
        const unlocked = W.isRegionUnlocked(state, reg.id);
        const destinations = D.LANDMARKS.filter(l => l.region === reg.id).map(l => action(l.name, 'tp-lm', l.id, '', !unlocked)).join('');
        return `<article class='item-card' style='--accent:${reg.accent}'><div class='card-top'><h3>${reg.name}</h3>${pill(unlocked ? '已解封' : `需${S.getRankDef(reg.reqRank).short}`)}</div><p class='card-desc'>${reg.desc}</p><div class='card-actions'>${destinations}</div></article>`;
      }).join('')}</div>`;
    } else {
      const pred = S.evaluateEnding(state);
      const stones = Object.values(D.ENDINGS).map(ed => `<article class='memorial ${state.flags.endingUnlocked === ed.id ? 'current' : ''}'><h3>${ed.title}</h3><span class='card-lore'>${ed.subtitle}</span><p class='card-desc'>${ed.desc}</p>${state.flags.endingUnlocked === ed.id ? pill('已刻碑', 'gold') : ''}</article>`).join('');
      body = `<div class='section-bar'><div><strong>命途倾向 · ${pred.title}</strong><p class='card-desc'>声望 ${state.rep} · 恶名 ${state.infamy} · 天意斩丝 ${S.ensureStory(state).heavenCutCount} 缕 · 胜场 ${state.stats.battlesWon} · 已悟反应 ${(state.discoveredReactions || []).length}/10</p></div>${pill('斩杀太古母菌尊定局', 'gold')}</div><div class='memorials'>${stones}</div>${heading('江湖因果簿')}<div class='item-card'>${(state.chronicle || []).map(c => `<div class='log-line'>${esc(c)}</div>`).join('')}</div>`;
    }
    openModal('江湖恩怨 · 五卷主线', '稀菇为引、病菌为蛊、万修为皿——五域之中每一笔算计皆有后账。', `<div class='tabs-row'>${tabs}</div>${body}`, 'jianghu', tab);
  }

  function openNpcEncounter(id) {
    const npc = D.NPCS.find(n => n.id === id);
    const actIdx = state.npcActs[id] || 0;
    const act = npc?.acts[actIdx];
    if (!act) return;
    const prophet = (state.rebirthCount || 0) >= 1 && D.PROPHET_CHOICES?.[id]?.actIdx === actIdx ? D.PROPHET_CHOICES[id] : null;
    const prophetBtn = prophet ? action(prophet.label, 'npc-choice', `${id}:prophet`, 'prophet-btn') : '';
    const choices = act.choices.map((ch, i) => action(ch.label, 'npc-choice', `${id}:${i}`, i ? 'danger' : 'primary')).join('');
    openModal(`${npc.name} · ${act.title}`, npc.title, `<section class='aperture-front'>${renderArtBox(npc.artKey, npc.name.slice(0, 2), 'lg')}<p>${esc(act.text)}</p></section>${heading('抉择')}<div class='page-list'>${prophetBtn}${choices}</div>`, 'npc_dialog', id);
  }

  function openContestModal(contest) {
    const tpl = D.CONTEST_TEMPLATES.find(t => t.id === contest.tplId);
    if (!tpl) return;
    const caps = S.getActiveFuncCapabilities(state);
    const canPoison = (state.items.spore_bomb || 0) > 0 || Boolean(state.organs?.lung) || Boolean(state.organs?.eye);
    const html = `
      <div class='section-bar'><div><span class='rank-line'>动态奇遇 · 螳螂捕蝉（战后染血地 2 日后还会长出新鲜野菇！）</span><h3>${esc(tpl.title)}</h3><p class='card-desc'>${esc(tpl.scene)}</p></div>${pill(tpl.prizeText, 'gold')}</div>
      <div class='contest-grid'>
        <button class='contest-choice primary' data-contest-act='ambush'><strong>螳螂捕蝉 · 潜伏偷袭</strong><small>坐等互拼至残血（52% 血）暴起通吃！${caps.hasVeil ? '伪肤隐匿：100%得手！' : '成率 75%'} · 恶名 +12</small></button>
        <button class='contest-choice danger' data-contest-act='poison' ${disabled(!canPoison)}><strong>暗撒毒孢 · 借刀杀人</strong><small>${canPoison ? '直斩 32% 濒死幸存者（自带 3 层腐斑）！恶名 +16 · 菌蚀 +8' : '需持【爆孢毒囊】或已融脉毒肺/幻眼'}</small></button>
        <button class='contest-choice' data-contest-act='help'><strong>假意助正 · 顺手牵羊</strong><small>夹击魔修（68% 血），正道声望 +14，顺手摸走新鲜奇菇。</small></button>
        <button class='contest-choice gold' data-contest-act='storm'><strong>正面横推 · 霸道强抢</strong><small>硬撼全盛强敌（100% 血），胜出额外直涨 +45 同道道痕！</small></button>
      </div>`;
    openModal(tpl.title, `交战双方：${tpl.rivalA} vs ${tpl.rivalB}`, html, 'contest', { contest, tpl, hasStealth: caps.hasVeil });
  }

  function openRebirthModal() {
    const chk = S.canRebirth(state);
    const cards = state.guBag.map(g => {
      const t = D.MUSHROOMS[g.id];
      return `<article class='item-card' style='--accent:${D.PATHS[t.path].color}'><div class='specimen-head'>${renderArtBox(t.artKey, t.name.slice(0, 2))}<div><div class='rank-line'>${rankText(t.rank)} · ${D.PATHS[t.path].short}</div><h4 class='card-title'>${esc(t.name)}</h4></div></div><p class='card-desc'>携回后受光阴封印压制至一转，随破转逐阶解封；100% 保留《菌道实验录》与全部菌方！</p><div class='card-actions'>${action('携此病菌逆流重生', 'do-rebirth', g.uid, 'gold', !chk.ok)}</div></article>`;
    }).join('');
    openModal('春秋蜕菌 · 先知轮回', chk.ok ? `即将开启第 ${chk.nextLife + 1} 世！继承 ${(state.discoveredReactions || []).length} 条实验录与 ${state.recipes.length} 张菌方！` : chk.reason, `<div class='grid-3'>${cards}</div>`, 'rebirth');
  }

  // ==================== 实验图鉴（发现式《菌道实验录》+ 稀菇 + 百菌！） ====================
  function openCodexModal(page = 'herbs') {
    const disc = state.discoveredReactions || [];
    const rxCards = D.CROSS_REACTIONS.map(rx => {
      const known = disc.includes(rx.id);
      return `<article class='item-card rx-card ${known ? 'discovered' : 'undiscovered'}'>
        <div class='card-top'><h4 class='card-title'>${known ? esc(rx.short) : '??? · 未知跨道菌变'}</h4>${pill(known ? '已参悟' : '待盲试', known ? 'gold' : '')}</div>
        <p class='card-desc'>${known ? esc(rx.desc) : `残卷线索：${esc(rx.clue)}`}</p>
      </article>`;
    }).join('');
    const owned = new Set(state.guBag.map(g => g.id));
    const allHerbs = Object.values(D.RARE_HERBS);
    const herbCards = allHerbs.map(h => `<article class='herb-plate'>
      <div class='herb-study'><img data-art='${esc(h.artKey)}' alt=''/><span class='herb-school'>${esc(D.PATHS[h.path].short)}</span></div>
      <div class='herb-caption'><small>${esc(rankText(h.rank))} · 保鲜 ${h.freshDays} 日</small><h3>${esc(h.name)}</h3><p>${esc(h.desc)}</p></div>
      </article>`).join('');
    const allGu = Object.values(D.MUSHROOMS);
    const guCards = allGu.map(m => `<article class='item-card ${m.mutated ? 'mutated' : ''} ${m.rank >= 6 ? 'immortal' : ''} ${owned.has(m.id) ? 'equipped' : ''}' style='--accent:${D.PATHS[m.path].color}'><div class='specimen-head'>${renderArtBox(m.artKey, m.name.slice(0, 2))}<div><span class='rank-line'>${rankText(m.rank)} · ${esc(m.role)} · ${D.PATHS[m.path].short}</span><h4 class='card-title'>${esc(m.name)}</h4><div class='cluster'>${owned.has(m.id) ? pill('持有', 'rot') : ''}${m.isKeystone ? pill('规则改写核', 'blood') : ''}${m.isPurifier ? pill('提纯破壁', 'gold') : ''}</div></div></div><p class='card-desc'>${esc(m.desc)}</p></article>`).join('');
    const sections = [
      ['herbs', '稀世奇菇', allHerbs.length, `<div class='herb-plates'>${herbCards}</div>`],
      ['strains', '百菌名录', `${owned.size}/${allGu.length}`, `<div class='grid-3'>${guCards}</div>`],
      ['reactions', '菌变实验录', `${disc.length}/${D.CROSS_REACTIONS.length}`, `<div class='grid-2'>${rxCards}</div>`]
    ];
    const nav = sections.map(([id, label, count]) => `<button type='button' data-codex-page='${id}' aria-pressed='${id === page}'>${label}<small>${count}</small></button>`).join('');
    const section = sections.find(([id]) => id === page);
    openModal('本草图鉴', `五域采得的奇菇、所养病菌与斗法中参悟的菌变。`, `<div class='codex-nav' role='group' aria-label='图鉴分类'>${nav}</div>${section[3]}`, 'codex');
  }

  // ==================== 坊市 / 鬼市（含新鲜稀菇跨域暴利跑商 + 苦力防死档 + 鬼市血债契！） ====================
  function openTownModal(lm, tab = 'buy') {
    const inv = W.getShopInventory(lm, state);
    const modes = [['buy', '稀菇与菌材'], ['recipes', `残方 (${inv.recipes.length})`], ['sell', `跑商变卖`]];
    if (lm.type === 'auction_hub') modes.push(['auction', '万菌拍卖会']);
    const tabs = modes.map(([id, name]) => action(name, 'town-tab', id, `tab-pill ${tab === id ? 'active' : ''}`)).join('');
    const marketCard = (name, price, desc, actions, cls = '') => `<article class='item-card ${cls}'><div class='card-top'><h4 class='card-title'>${esc(name)}</h4>${pill(price, 'gold')}</div><p class='card-desc'>${esc(desc)}</p><div class='card-actions'>${actions}</div></article>`;
    let body = '';
    if (tab === 'buy') {
      const herbs = inv.herbs.map(x => marketCard(`${rankText(x.herb.rank)}鲜菇 · ${x.herb.name}`, `${x.price} 元石`, `保鲜 ${x.herb.freshDays} 日 · ${x.herb.desc}`, action('购新鲜奇菇', 'buy-herb', `${x.id}:${x.price}`, 'gold'))).join('');
      const items = inv.items.map(x => marketCard(x.item.name, `${x.price} 元石`, x.item.desc, action('买 ×1', 'buy-item', `${x.id}:${x.price}:1`, 'primary') + action('买 ×3', 'buy-item', `${x.id}:${x.price}:3`) + pill(`余 ${state.items[x.id] || 0}`))).join('');
      const gus = inv.gus.map(x => marketCard(`${rankText(x.tpl.rank)}${x.tpl.role} · ${x.tpl.name}`, `${x.price} 元石`, x.tpl.desc, action('购入活菌', 'buy-gu', `${x.id}:${x.price}`, 'gold'))).join('');
      body = `${heading('新鲜稀世奇菇（买去抽菌或运往他域卖 165% 暴利！）')}<div class='grid-3'>${herbs}</div>${heading('口粮、破壁菌舍利与玉匣')}<div class='grid-3'>${items}</div>${heading('现货病菌（含提纯奇菌与飞行/防毒/潜水/保鲜机能菌！）')}<div class='grid-3'>${gus}</div>`;
    } else if (tab === 'recipes') {
      body = inv.recipes.length ? `<div class='grid-2'>${inv.recipes.map(x => marketCard(`残方 · ${rankText(x.out.rank)} ${x.out.name}`, `${x.price} 元石`, x.rec.desc, action('购入菌方', 'buy-rec', `${x.id}:${x.price}`, 'gold'))).join('')}</div>` : `<div class='section-bar'>此间残方已悉数拓印。</div>`;
    } else if (tab === 'sell') {
      const groups = S.getHerbGroups(state);
      const herbSellCards = groups.map(g => {
        const pFresh = W.getHerbSellPrice(g.id, 'fresh', lm, state);
        const pWilt = W.getHerbSellPrice(g.id, 'wilted', lm, state);
        const isForeign = lm.region !== g.herb.region;
        return marketCard(`${g.herb.name} ×${g.total}${isForeign ? ' · ✦跨域165%暴利!' : ''}`, `鲜价 ${pFresh} / 萎 ${pWilt}`, `新鲜 ×${g.freshCount} · 萎蔫 ×${g.wiltedCount}`,
          (g.freshCount ? action(`卖新鲜 +${pFresh}元石`, 'sell-herb', `${g.id}:fresh:${pFresh}`, 'gold') : '') +
          (g.wiltedCount ? action(`清仓萎蔫 +${pWilt}元石`, 'sell-herb', `${g.id}:wilted:${pWilt}`) : ''));
      }).join('');
      const guSellCards = state.guBag.map(g => {
        const t = D.MUSHROOMS[g.id];
        const val = Math.round(t.price * inv.sellRate * (g.withered ? 0.5 : 1));
        return marketCard(`${rankText(t.rank)} · ${t.name}${g.isVital ? ' (本命)' : ''}`, `回收 ${val} 元石`, `饱食 ${Math.round(g.hunger)}%`, action('变卖', 'sell-gu', `${g.uid}:${val}`, 'danger', state.guBag.length <= 1 || g.isVital));
      }).join('');
      body = `${heading('稀世奇菇跨域倒卖（异域鲜售最高 165%！）')}<div class='grid-3'>${herbSellCards || '<div class="section-bar">暂无可售稀菇</div>'}</div>${heading('变卖多余病菌（本命菌不可售）')}<div class='grid-3'>${guSellCards}</div>`;
    } else if (tab === 'auction') {
      if (!activeAuction) activeAuction = W.generateAuctionLots(state);
      body = `<div class='section-bar'><strong>鬼市竞价簿（含破壁菌舍利与规则核！）</strong>${action('换一批拍品 · 20元石', 'auc-refresh', 1)}</div><div class='grid-3'>${activeAuction.map(lot => marketCard(lot.name, lot.sold ? '已成交' : `现价 ${lot.bid} 元石`, lot.desc, action(`加价 +${lot.step}`, 'auc-bid', lot.id, 'gold', lot.sold), lot.sold ? 'withered' : '')).join('')}</div>`;
    }
    const survivalBar = `<div class='section-bar'><div><strong>绝境救济与鬼市借贷</strong><p class='card-desc'>${state.bloodDebt ? `⚠ 身上背有血债契：须于第 ${state.bloodDebt.dueDay} 日前还清 ${state.bloodDebt.owe} 元石！` : '穷途末路时可忍辱做苦力保底，或在黑市签血债契预支 80 元石。'}</p></div><div class='cluster'>${action('苦力采腐放血 (+12元石+1口粮)', 'town-labor', 1)}${inv.isBlack && !state.bloodDebt ? action('签【血债契】预支 80 元石', 'take-debt', 1, 'danger') : ''}${state.bloodDebt ? action(`还清血债 (${state.bloodDebt.owe}元石)`, 'repay-debt', 1, 'gold') : ''}</div></div>`;
    const warning = inv.statusNote ? `<div class='section-bar'><span class='con'>${esc(inv.statusNote)}</span></div>` : '';
    openModal(`${lm.name} · 元石 ${state.stones}`, lm.desc, `${warning}<div class='tabs-row'>${tabs}${action('调息回血 · 15元石', 'town-rest', 1, 'primary')}</div>${survivalBar}${body}`, 'town', { lm, tab });
  }

  function openCaravanModal(c) {
    const item = D.ITEMS[c.lootItem];
    openModal(`偶遇 · ${c.name}`, `护卫 ${rankText(c.rank)} · 车中载有${item.name}、新鲜稀菇与机能病菌。`, `<div class='trade-choices'><button class='primary' data-caravan-trade='${esc(c.uid)}'><strong>易货通行</strong>${item.name} ×2<small>付 24 元石 · 正道声望 +4</small></button><button class='danger' data-caravan-rob='${esc(c.uid)}'><strong>劫杀夺菇</strong>迎战商队护卫<small>恶名 +18 · 夺元石、稀菇与机能菌（2日后血沃长新菇！）</small></button></div>`, 'caravan', c);
  }

  // ==================== 四阶机制困难副本入口（带碑文考题 + 专属体系拼图奖励！） ====================
  function openExpeditionModal(lm) {
    const tier = S.clamp(lm?.tier || 1, 1, D.TRIAL_DUNGEONS.length);
    const trial = D.TRIAL_DUNGEONS[tier - 1] || D.TRIAL_DUNGEONS[0];
    const cleared = Boolean(state.clearedTrials?.[trial.id]);
    const ks = D.MUSHROOMS[trial.rewardKeystone];
    const rel = D.ITEMS[trial.rewardRelic];
    const html = `
      <div class='section-bar'><div>
        <span class='rank-line'>机制困难副本 · 共 ${trial.waves.length} 波${trial.carryOver ? ' · ⚠ 战间绝不回血回元！' : ''} · 回合死限 ${trial.turnLimit}T</span>
        <h3>${esc(trial.name)} ${cleared ? '✓ 已攻克' : ''}</h3>
        <p class='card-desc'>${esc(trial.inscription)}</p>
      </div></div>
      <div class='grid-2'>
        <article class='item-card'><h4 class='card-title'>首通体系拼图奖励</h4><p class='card-desc'>• 元石 +${trial.rewardStones}<br/>• 破壁至宝：【${esc(rel?.name || '')}】×1<br/>• 千年老菇：【${esc(D.RARE_HERBS[trial.rewardHerb]?.name || '')}】×1<br/>• 规则改写核心菌：【${esc(ks?.name || '')}】</p></article>
        <article class='item-card'><h4 class='card-title'>副本波次与试错保护</h4><p class='card-desc'>${trial.waves.map((w, i) => `第 ${i + 1} 波：${esc(w.name)} (${w.hp}血)`).join('<br/>')}<br/><br/>败北会重伤耗战备，但绝不永久损毁核心病菌，鼓励回菌窍改体系再战！</p></article>
      </div>
      <div class='cluster' style='margin-top:12px;justify-content:flex-end;'>${action('踏入困难副本开战！', 'start-trial', trial.id, 'gold')}${action('先回菌窍调校木桩', 'go-dummy', 1)}</div>`;
    openModal(lm?.name || trial.name, '纯数值必翻车，以自研跨道体系拆穿机制！', html, 'expedition', { lm, trial });
  }

  function startTrialWave(trial, waveIdx, carry) {
    const waveDef = trial.waves[waveIdx];
    activeTrialRun = { trial, waveIdx };
    const opts = {
      turnLimit: trial.turnLimit,
      carryHp: carry?.hp,
      carryEssence: carry?.essence,
      carryCorr: carry?.corr,
      onVictory: () => {
        if (waveIdx + 1 < trial.waves.length) {
          const nextCarry = trial.carryOver ? { hp: state.hp, essence: carry?.nextEssence ?? S.calcPlayerStats(state).maxEssence, corr: state.corrosion } : null;
          toast(`破第 ${waveIdx + 1} 波！立刻迎战第 ${waveIdx + 2} 波！`);
          startTrialWave(trial, waveIdx + 1, nextCarry);
        } else {
          const firstClear = !state.clearedTrials[trial.id];
          state.clearedTrials[trial.id] = true;
          state.stats.expeditionsCleared = (state.stats.expeditionsCleared || 0) + 1;
          state.stones += trial.rewardStones;
          S.addHerb(state, trial.rewardHerb, 1, { quality: 'ancient' });
          if (trial.rewardRelic) state.items[trial.rewardRelic] = (state.items[trial.rewardRelic] || 0) + 1;
          let extra = '';
          if (firstClear && trial.rewardKeystone && !state.guBag.some(g => g.id === trial.rewardKeystone)) {
            state.guBag.push(S.createGuInstance(trial.rewardKeystone, { day: state.day, rarity: 'keystone' }));
            extra = `、规则改写核心菌【${D.MUSHROOMS[trial.rewardKeystone].name}】`;
          }
          W.addChronicle(state, `攻克机制困难副本【${trial.name}】！夺得 ${trial.rewardStones} 元石、破壁舍利${extra}！`);
          toast(`困难副本全通！获 ${trial.rewardStones} 元石、破壁舍利、千年老菇${extra}！`);
          activeTrialRun = null;
          persist(); refreshHud();
        }
      }
    };
    startBattle(waveDef, opts);
  }

  function openSavesModal() {
    const active = S.getActiveSlot();
    const autoOn = state.autoFeed !== false;
    const settings = `<div class='section-bar'><div><strong>系统与后台联动</strong><p class='card-desc'>开启后台自动供养后，只要行囊有口粮会自动喂菌，仅断粮时提醒。</p></div>
      <div class='settings-bar'>
        ${action(`自动供养：${autoOn ? '开启' : '手动'}`, 'set-toggle', 'autofeed', autoOn ? 'primary' : '')}
        ${action(`难度：${state.difficulty === 'hard' ? '噩梦' : '常规'}`, 'set-toggle', 'diff', state.difficulty === 'hard' ? 'danger' : '')}
        ${action(`音效：${A.isEnabled() ? '开启' : '静音'}`, 'set-toggle', 'sound', A.isEnabled() ? 'primary' : '')}
      </div></div>`;
    const slots = S.listSlots().map(s => `<article class='item-card ${s.slot === active ? 'equipped' : ''}'><header class='card-top'><h3>菌录 ${s.slot}</h3>${pill(s.slot === active ? '当前槽' : s.empty ? '空槽' : '已存', s.slot === active ? 'rot' : '')}</header><p class='card-desc'>${s.empty ? '尚未刻录修行档案' : `第${s.day}日 · ${esc(s.rankName)} · ${esc(s.aptName)}<br/>元石 ${s.stones} · 藏菌 ${s.guCount} 株`}</p><div class='card-actions'>${action('存入', 'save-slot', s.slot, 'primary')}${action('读取', 'load-slot', s.slot, '', s.empty)}</div></article>`).join('');
    openModal('系统与三槽菌录', '后台自动供养、难度、音效与三槽独立存档。', `${settings}${heading('三槽菌录')}<div class='save-grid'>${slots}</div>${heading('另启身世')}<div class='section-bar'><span class='card-desc'>重选身世从第 1 日重新开始。</span>${action('重开新世身世', 'act', 'new_game', 'danger')}</div>`, 'saves');
  }

  // ==================== 战术回合制战斗界面与交互 ====================
  function startBattle(enemy, opts) {
    pauseForModal();
    activeBattle = B.createSession(state, enemy, opts);
    if (activeBattle?.enemy?.artKey) preloadArtKey(activeBattle.enemy.artKey);
    preloadArtKey(`bg_${enemy.region || S.getRegionAt(state.player.x, state.player.y).id}`);
    const boss = Boolean(enemy.mech && !enemy.isDummy);
    el('battleModal').classList.toggle('boss', boss);
    el('battleTitle').textContent = enemy.isDummy ? `零耗演武 · ${enemy.name.replace(/^演武木桩\s*·\s*/, '')}` : `${boss ? '域主生死战' : '回合斗法'} · ${enemy.name}`;
    el('battleMechHint').textContent = enemy.mechHint || '每回合 2 AP · 敌我双真元博弈 · 混搭不同流派可盲试撞出未知跨道菌变反应！';
    el('battleResultBar').classList.add('hidden');
    el('battleResultBar').replaceChildren();
    el('battlePreviewBar').textContent = '悬停病菌/杀招可预演伤害、已悟跨道反应与菌蚀涨幅 · [Q~T] 催菌 · [Z/X] 菌拳/敛息 · [S] 捏元石 · [Space] 结束回合';
    showLayer('battleModal', 'battleTitle');
    el('battleModal').querySelector('.modal-card').scrollTop = 0;
    createBattleControls();
    renderBattleControls();
    updateBattleHud();
  }

  const battleItems = [['calm_powder', '稳菌散'], ['blood_plasma', '精血浆'], ['spore_bomb', '爆孢囊']];
  function skillButton(key, name, hook, cls, color) {
    return `<button class='skill-btn ${cls}' ${hook} style='--accent:${color || 'var(--gold)'}'><span class='skill-key'>${key}</span><span class='skill-name'>${esc(name)}</span><span class='skill-meta'></span></button>`;
  }

  function createBattleControls() {
    const b = activeBattle;
    // 仅渲染实际已装配的病菌槽位——彻底移除所有灰锁/空槽占位按钮！
    const gu = b.guSlots.map((slot, i) => {
      const key = shortcuts[i] || String(i + 1);
      const afx = slot.inst.affixId ? `·${D.GU_AFFIXES[slot.inst.affixId].name}` : '';
      return skillButton(key, slot.tpl.name + afx, `data-b-gu='${i}'`, '', D.PATHS[slot.tpl.path].color);
    }).join('');
    const km = ['F', 'G'].map((key, i) => {
      const ks = b.killerSlots[i];
      return ks ? skillButton(key, ks.km.name, `data-b-km='${i}'`, 'killer', 'var(--illusion)') : '';
    }).join('');
    const pinchCost = S.getRankDef(state.rank).pinchCost || 8;
    el('battleControls').innerHTML = `
      <div class='skill-row gu-bank'>${gu}</div>
      <div id='battleExtraRow' class='skill-row move-bank'>${km}${skillButton('B', '病菌暴走', `data-b-overdrive='1'`, 'overdrive', 'var(--blood)')}<div id='battleDrugsWrap' class='battle-drugs'>${battleItems.map(([id, label]) => action(label, 'b-item', id)).join('')}</div></div>
      <div class='turn-bank'>
        ${skillButton('Z', '菌拳袭扰', `data-b-fist='1'`, '', '#c9bda0')}
        ${skillButton('X', '敛息提元', `data-b-meditate='1'`, '', '#7ee0a8')}
        ${skillButton('S', `捏元石(${pinchCost}石)`, `data-b-pinch='1'`, '', '#e5bc63')}
        <button class='end-turn-btn' data-b-end='1'>结束回合 ●● [Space]</button>
      </div>`;
    controlsSession = b;
  }

  function renderBattleControls() {
    const b = activeBattle;
    if (!b) return;
    if (controlsSession !== b) createBattleControls();
    const h = b.hero;
    const isMyTurn = !b.done && b.phase === 'player';
    const root = el('battleControls');
    const disc = state.discoveredReactions || [];

    b.guSlots.forEach((slot, i) => {
      const btn = root.querySelector(`[data-b-gu='${i}']`);
      if (!btn) return;
      const cmd = S.canCommandGu(state, slot.inst);
      const cost = B.getGuEssenceCost(b, slot);
      const rx = B.findMatchingReaction(b.enemy, slot.tpl.path);
      const knownRx = rx && disc.includes(rx.id) ? rx : null;
      const status = b.done ? '已结算' : !cmd.ok ? '锁死' : slot.cdLeft > 0 ? '冷却' : h.ap < 1 ? '无AP' : h.essence < cost ? '缺元' : '';
      btn.disabled = !isMyTurn || Boolean(status);
      btn.classList.toggle('rx-glow', Boolean(isMyTurn && !status && knownRx));
      btn.classList.toggle('locked-rank', !cmd.ok);
      btn.dataset.status = status;
      btn.querySelector('.skill-meta').textContent = !cmd.ok ? '真元品阶不足' : status === '冷却' ? `冷却 ${slot.cdLeft}T · 元${cost}` : knownRx ? `✦${knownRx.short} · 元${cost}` : `元${cost} · 蚀${slot.tpl.corrAdd >= 0 ? '+' : ''}${slot.tpl.corrAdd}`;
    });

    let hasKm = false;
    b.killerSlots.forEach((ks, i) => {
      const btn = root.querySelector(`[data-b-km='${i}']`);
      if (!ks || !btn) return;
      hasKm = true;
      const km = ks.km;
      const apNeed = km.needsChannel ? 1 : 2;
      const cost = (km.fuseId === 'fuse_corr' && h.corrosion >= 55) ? Math.round(km.essenceCost * 0.5) : km.essenceCost;
      const status = b.done ? '已结算' : ks.cdLeft > 0 ? '冷却' : h.channelingKm ? '结阵中' : h.ap < apNeed ? 'AP不足' : h.essence < cost ? '缺元' : '';
      btn.disabled = !isMyTurn || Boolean(status);
      btn.querySelector('.skill-meta').textContent = status ? `${status} · 元${cost}` : `${apNeed}AP${km.needsChannel ? '结阵' : ''} · 元${cost} · ${km.mult}×`;
    });

    const over = root.querySelector('[data-b-overdrive]');
    const showOver = h.corrosion >= 40 || h.overdriveTurns > 0;
    over.classList.toggle('hidden', !showOver);
    over.disabled = !isMyTurn || h.corrosion < 40 || h.overdriveTurns > 0;
    over.querySelector('.skill-meta').textContent = h.overdriveTurns > 0 ? `暴走 ${h.overdriveTurns}T` : '0AP · +32元 +22%伤';

    let hasAnyDrug = false;
    battleItems.forEach(([id, label]) => {
      const btn = root.querySelector(`[data-b-item='${id}']`);
      const qty = state.items[id] || 0;
      btn.textContent = `${label}(${qty})`;
      btn.classList.toggle('hidden', qty <= 0);
      btn.disabled = !isMyTurn || qty <= 0;
      if (qty > 0) hasAnyDrug = true;
    });
    const drugsWrap = el('battleDrugsWrap');
    if (drugsWrap) drugsWrap.classList.toggle('hidden', !hasAnyDrug);
    const extraRow = el('battleExtraRow');
    if (extraRow) extraRow.classList.toggle('hidden', !hasKm && !showOver && !hasAnyDrug);

    const fist = root.querySelector('[data-b-fist]');
    fist.disabled = !isMyTurn || h.ap < 1;
    fist.querySelector('.skill-meta').textContent = '0元 · 普攻+6元';

    const med = root.querySelector('[data-b-meditate]');
    med.disabled = !isMyTurn || h.ap < 1;
    med.querySelector('.skill-meta').textContent = '0元 · +14元 -8蚀';

    const pinch = root.querySelector('[data-b-pinch]');
    const pCost = S.getRankDef(state.rank).pinchCost || 8;
    const canShowPinch = h.pinchLeft > 0 && state.stones >= pCost;
    pinch.classList.toggle('hidden', !canShowPinch);
    pinch.disabled = !isMyTurn || !canShowPinch;
    pinch.querySelector('.skill-meta').textContent = `0AP · 回45%元 (余${h.pinchLeft})`;

    const apDots = `${'●'.repeat(h.ap)}${'○'.repeat(Math.max(0, h.maxAp - h.ap))}`;
    const endBtn = root.querySelector('[data-b-end]');
    endBtn.disabled = !isMyTurn;
    endBtn.classList.toggle('ready-pulse', Boolean(isMyTurn && h.ap === 0));
    endBtn.textContent = !isMyTurn ? (b.done ? '战斗结束' : '敌方回合...') : (h.ap === 0 ? '★ 结束回合 [Space]' : `结束回合 ${apDots} [Space]`);
  }

  function updateBattleHud() {
    if (!activeBattle) return;
    const { hero: h, enemy: e } = activeBattle;
    if (el('bTurnPill')) el('bTurnPill').textContent = `T${activeBattle.turn} · AP ${'●'.repeat(h.ap)}${'○'.repeat(Math.max(0, h.maxAp - h.ap))}`;
    el('bHeroHp').textContent = `${Math.round(h.hp)}/${h.maxHp}`;
    el('bHeroArmor').textContent = Math.round(h.shield || 0);
    el('bHeroEss').textContent = `${Math.floor(h.essence)}/${h.maxEssence} (+${h.turnRegen}/T)`;
    el('bHeroCorr').textContent = `${Math.round(h.corrosion)}% · ${riskName(h.corrosion)}`;
    el('battleModal').dataset.risk = riskLevel(h.corrosion);
    el('bEnemyName').textContent = `${e.name}${e.title ? ` · ${e.title}` : ''}`;
    el('bEnemyHp').textContent = `${Math.round(e.hp)}/${e.maxHp}`;
    if (el('bEnemyEss')) el('bEnemyEss').textContent = `${Math.floor(e.essence)}/${e.maxEssence} (+${e.turnRegen}/T)`;
    el('bEnemyShield').textContent = Math.round(e.shield);
    setBar('bHeroHpBar', h.hp / h.maxHp * 100);
    setBar('bHeroEssBar', h.essence / h.maxEssence * 100);
    setBar('bHeroCorrBar', h.corrosion);
    setBar('bEnemyHpBar', e.hp / e.maxHp * 100);
    setBar('bEnemyEssBar', e.essence / Math.max(1, e.maxEssence) * 100);
    replaceNote('battleLogBox', activeBattle.logs.slice(0, 6).map(l => `<div>${esc(l)}</div>`).join(''));
    el('btnBattleAuto').textContent = activeBattle.auto ? '自动托管中' : '手动回合';
    el('btnBattleAuto').classList.toggle('active', activeBattle.auto);
    el('btnBattleFast').textContent = activeBattle.fast ? '2×疾风' : '1×常速';
    el('btnBattleFast').classList.toggle('active', activeBattle.fast);
    el('btnBattleAuto').disabled = activeBattle.done;
    el('btnBattleFlee').disabled = activeBattle.done;
  }

  function battleAction(kind, value) {
    if (!activeBattle || activeBattle.done) return;
    A.unlock?.();
    let res;
    if (kind === 'gu') res = B.castGu(activeBattle, Number(value));
    else if (kind === 'km') res = B.castKillerMove(activeBattle, Number(value));
    else if (kind === 'fist') res = B.basicFist(activeBattle);
    else if (kind === 'meditate') res = B.meditate(activeBattle);
    else if (kind === 'pinch') res = B.pinchStone(activeBattle);
    else if (kind === 'overdrive') res = B.triggerOverdrive(activeBattle);
    else if (kind === 'item') res = B.useBattleItem(activeBattle, value);
    else if (kind === 'end') res = B.endPlayerTurn(activeBattle, false);
    if (!res) return;
    if (!res.ok) toast(res.msg);
    else {
      if (kind === 'gu') {
        if (!A.spellPhase || !activeBattle.guSlots[Number(value)]?.tpl.mult) A.cast();
      } else if (kind === 'km') {
        if (!A.spellPhase || activeBattle.hero.channelingKm) A.killer();
      }
      else if (kind === 'overdrive') A.mutate();
      else A.click();
    }
    renderBattleControls();
    updateBattleHud();
  }

  function finishAndCloseBattle(extraAction) {
    const b = activeBattle;
    const enemy = b?.enemy?.rawDef;
    const cb = b?.won && b.opts?.onVictory;
    const ending = b?.won && enemy?.id === 'ancient_mother';
    if (b?.won && !b.isDummy && !b.opts?.noBloodSprout && Math.random() < 0.45) {
      W.markBloodGround(state, state.player.x, state.player.y, S.getRegionAt(state.player.x, state.player.y).id);
    }
    activeBattle = controlsSession = null;
    hideLayer('battleModal');
    if (extraAction) extraAction();
    else if (ending) showEndingModal();
    else if (cb) cb();
    resumeAfterModal();
    persist();
    refreshHud();
  }

  function handleBattleDone() {
    if (!activeBattle || activeBattle._settled) return;
    if ((window.GzrVfx?.getPendingImpactDelay?.(activeBattle, activeBattle.won ? 'enemy' : 'hero') || 0) > 0) return;
    activeBattle._settled = true;
    const b = activeBattle;
    const enemy = b.enemy.rawDef;
    const res = el('battleResultBar');

    if (b.isDummy) {
      res.innerHTML = `<strong>演武结束 · 气血与道具零损耗（已悟反应 ${(state.discoveredReactions || []).length}/10）</strong><button id='btnBattleClose' class='primary'>返回菌窍</button>`;
      res.classList.remove('hidden');
      el('btnBattleClose').onclick = () => finishAndCloseBattle(() => openApertureModal(state.rank >= 2 ? 'habitat' : 'strains'));
      renderBattleControls(); updateBattleHud();
      return;
    }

    if (b.won) {
      A.win();
      state.stats.battlesWon = (state.stats.battlesWon || 0) + 1;
      const mult = state.difficulty === 'hard' ? 1.30 : 1;
      const stones = Math.round((enemy.stones || enemy.rewardStones || 26) * mult);
      state.stones += stones;
      if (enemy.path && D.PATHS[enemy.path] && enemy.path !== 'meta') {
        state.daoMarks[enemy.path] = (state.daoMarks[enemy.path] || 0) + 8 + (enemy.rank || 1) * 4;
      }
      const loot = [`元石 +${stones}`];
      if (enemy.dropItem && D.ITEMS[enemy.dropItem]) {
        state.items[enemy.dropItem] = (state.items[enemy.dropItem] || 0) + 1;
        loot.push(`${D.ITEMS[enemy.dropItem].name}×1`);
      }
      if (enemy.dropRelic && D.ITEMS[enemy.dropRelic]) {
        state.items[enemy.dropRelic] = (state.items[enemy.dropRelic] || 0) + 1;
        loot.push(`破壁至宝【${D.ITEMS[enemy.dropRelic].name}】`);
      }
      if (enemy.dropHerb && D.RARE_HERBS[enemy.dropHerb] && Math.random() < (enemy.mech ? 0.95 : 0.50)) {
        S.addHerb(state, enemy.dropHerb, 1, { quality: enemy.mech ? 'ancient' : 'normal' });
        loot.push(`新鲜【${D.RARE_HERBS[enemy.dropHerb].name}】`);
      }
      if (enemy.recipeDrop && !state.recipes.includes(enemy.recipeDrop)) {
        state.recipes.push(enemy.recipeDrop);
        const rec = D.REFINE_RECIPES.find(r => r.id === enemy.recipeDrop);
        loot.push(`夺残方【${D.MUSHROOMS[rec.outId].name}】`);
      }
      if (enemy.mech && enemy.id && D.BOSSES[enemy.id]) {
        state.defeatedBosses[enemy.id] = true;
        W.addChronicle(state, `力斩五域霸主【${enemy.name}】！获 ${loot.join('、')}。`);
      }

      // 击败敌修时弹出《蛊真人》战后三选一处决！
      const freshHerbs = S.getHerbGroups(state).filter(g => g.freshCount > 0);
      if (b.enemy.isCultivator && !activeTrialRun) {
        res.innerHTML = `<div style='width:100%'><strong>大胜 · ${esc(loot.join(' · '))} · 请抉择如何处置败敌：</strong>
          <div class='post-choice-grid'>
            <button id='btnPostLoot' class='danger'><strong>搜菌剥窍</strong><br/><small>夺其活菌(需洗印)+额外元石 · 恶名+14</small></button>
            <button id='btnPostRansom' class='primary'><strong>勒索放生</strong><br/><small>勒索 +${Math.round(stones * 0.7)} 元石 · 恶名+4</small></button>
            <button id='btnPostCorpse' class='gold' ${disabled(!freshHerbs.length)}><strong>以尸肥菇引菌</strong><br/><small>${freshHerbs.length ? `耗1鲜菇种尸抽菌（必带【尸生】词条！）· 恶名+18` : '需行囊有新鲜稀世奇菇'}</small></button>
          </div></div>`;
        res.classList.remove('hidden');
        el('btnPostLoot').onclick = () => {
          state.infamy += 14;
          const guId = enemy.wildGu || enemy.dropGu || 'toxic_umbrella';
          if (D.MUSHROOMS[guId]) {
            state.guBag.push(S.createGuInstance(guId, { day: state.day, hunger: 74, enemyImprint: true, rarity: 'good', affixId: 'cheap' }));
            toast(`强行剥窍夺得敌修【${D.MUSHROOMS[guId].name}】（残留前主意志，回菌窍洗印后可用）！`);
          }
          finishAndCloseBattle();
        };
        el('btnPostRansom').onclick = () => {
          const extra = Math.round(stones * 0.7);
          state.stones += extra; state.infamy += 4;
          toast(`勒索放生，额外榨出 ${extra} 元石！`);
          finishAndCloseBattle();
        };
        el('btnPostCorpse').onclick = () => {
          if (!freshHerbs.length) return;
          state.infamy += 18;
          const draw = S.rollHerbDraw(state, freshHerbs[0].id, 'corpse');
          if (draw.ok) {
            activeDrawSession = draw.session;
            toast('以温热敌尸肥菇！即刻翻牌捕取带【尸生】词条的高活性病菌！');
            finishAndCloseBattle(() => openApertureModal('draw'));
          } else finishAndCloseBattle();
        };
      } else {
        const guId = enemy.wildGu || enemy.dropGu;
        if (guId && D.MUSHROOMS[guId] && Math.random() < (enemy.mech ? 0.90 : 0.30)) {
          state.guBag.push(S.createGuInstance(guId, { day: state.day, hunger: 75 }));
          loot.push(`捕得【${D.MUSHROOMS[guId].name}】`);
        }
        res.innerHTML = `<strong>战果 · ${esc(loot.join(' · '))}</strong><button id='btnBattleClose' class='primary'>收菌凯旋</button>`;
        res.classList.remove('hidden');
        el('btnBattleClose').onclick = () => finishAndCloseBattle();
      }
    } else {
      activeTrialRun = null;
      const diagText = B.diagnoseDefeat(b);
      const canReb = S.canRebirth(state).ok;
      res.innerHTML = `<div><strong>重伤遁走 · 气血余 25%</strong><div style='color:#e5c07b;margin-top:3px;'>${esc(diagText)}</div></div><div class='cluster'>${canReb ? `<button id='btnBattleRebirth' class='gold'>✦ 春秋逆命重生</button>` : ''}<button id='btnBattleClose' class='danger'>舔伤撤离</button></div>`;
      res.classList.remove('hidden');
      if (el('btnBattleRebirth')) el('btnBattleRebirth').onclick = () => finishAndCloseBattle(openRebirthModal);
      el('btnBattleClose').onclick = () => finishAndCloseBattle();
    }
    renderBattleControls();
    updateBattleHud();
    persist();
    refreshHud();
  }

  function showEndingModal() {
    const end = S.evaluateEnding(state);
    state.flags.endingUnlocked = end.id;
    W.addChronicle(state, `达成终极结局：${end.title}！`);
    persist();
    openModal('五域终局碑', end.subtitle, `<article class='ending-stone'><span class='seal'>命定</span><h3>${end.title}</h3><p>${end.desc}</p><div class='card-lore'>第 ${state.day} 日 · ${S.getRankDef(state.rank).name} · 已悟反应 ${(state.discoveredReactions || []).length}/10</div><div class='cluster' style='justify-content:center;margin-top:12px;'><button class='gold' id='btnEndingRebirth'>✦ 春秋逆命 · 携实验录开启二周目</button><button class='primary' id='btnContinueFree'>继续游历五域</button></div></article>`, 'ending');
    el('btnContinueFree').onclick = closeModal;
    el('btnEndingRebirth').onclick = openRebirthModal;
  }

  // ==================== 大世界交互 ====================
  function interactWithTarget(target) {
    if (!target) return;
    if (target.kind === 'contest') { openContestModal(target.obj); return; }
    if (target.kind === 'sprout') {
      const res = W.pickBloodSprout(state, target.uid);
      toast(res.msg);
      if (res.ok) {
        A.win();
        if (res.alerted) {
          const reg = S.getRegionAt(state.player.x, state.player.y);
          const pool = D.WILD_ENEMIES.filter(w => w.region === reg.id);
          startBattle(pool[0] || D.WILD_ENEMIES[0], {});
        }
      }
      persist(); refreshHud(); return;
    }
    if (target.kind === 'hazard') {
      const res = W.claimHazardTreasure(state, target.id);
      toast(res.msg);
      if (res.ok) A.win();
      persist(); refreshHud(); return;
    }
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
        toast(`需先晋升【${S.getRankDef(D.REGIONS.find(r => r.id === lm.region).reqRank).name}】破开界障！`);
        return;
      }
      if (['righteous_town', 'black_market', 'auction_hub'].includes(lm.type)) openTownModal(lm, 'buy');
      else if (lm.type === 'expedition') openExpeditionModal(lm);
      else if (lm.type === 'boss' && D.BOSSES[lm.bossId]) startBattle(D.BOSSES[lm.bossId], {});
      else if (lm.type === 'stele') {
        if (state.readSteles[lm.id]) { toast(`已参悟过【${lm.name}】。`); return; }
        state.readSteles[lm.id] = true;
        const wRes = S.addWallProgress(state, 15, false);
        const reg = D.REGIONS.find(r => r.id === lm.region);
        if (reg) state.daoMarks[reg.path] = (state.daoMarks[reg.path] || 0) + 35;
        if (lm.recipeId && !state.recipes.includes(lm.recipeId)) {
          state.recipes.push(lm.recipeId);
          const out = D.MUSHROOMS[D.REFINE_RECIPES.find(r => r.id === lm.recipeId).outId];
          toast(`参悟古碑！拓印残方【${out.name}】，窍壁 +${wRes.gained}%，道痕 +35！`);
          W.addChronicle(state, `参悟【${lm.name}】，拓印【${out.name}】菌方。`);
        } else toast(`参悟【${lm.name}】，窍壁 +${wRes.gained}%！`);
        persist(); refreshHud();
      }
    }
  }

  worldCanvas.addEventListener('pointerdown', e => {
    const rect = worldCanvas.getBoundingClientRect();
    if (e.button === 2) { dragPan = { sx: e.clientX, sy: e.clientY, cx: camera.x, cy: camera.y }; return; }
    const point = M.screenToWorld(worldCanvas, camera, e.clientX - rect.left, e.clientY - rect.top);
    const hit = M.hitTest(state, point.x, point.y);
    M.addRipple(point.x, point.y);
    pendingInteract = null;
    if (hit) {
      const { x, y, radius } = hit.obj;
      if (Math.hypot(state.player.x - x, state.player.y - y) <= (radius || 32) + 58) interactWithTarget(hit);
      else { state.player.tx = x; state.player.ty = y; pendingInteract = hit; if (state.speed === 0) { state.speed = 1; syncSpeedButtons(); } }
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
  worldCanvas.addEventListener('wheel', e => { e.preventDefault(); camera.zoom = S.clamp(camera.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.52, 1.45); }, { passive: false });

  function centerCamera() { camera.x = state.player.x; camera.y = state.player.y; }

  // 全键盘流利回合操作：[Q~T] [F/G] [B] [Z/X] [S] [Space 结束回合]
  window.addEventListener('keydown', e => {
    const modal = visibleModal();
    if (e.key === 'Escape') { if (modal === el('mainModal')) { e.preventDefault(); closeModal(); } return; }
    if (e.altKey || e.ctrlKey || e.metaKey || e.target?.matches?.('input,textarea,[contenteditable=true]')) return;
    const key = e.key.toLowerCase();
    if (activeBattle && modal === el('battleModal')) {
      const idx = shortcuts.indexOf(key.toUpperCase());
      if (idx >= 0) battleAction('gu', idx);
      else if (key === 'f' || key === 'g') battleAction('km', key === 'f' ? 0 : 1);
      else if (key === 'b') battleAction('overdrive');
      else if (key === 'z') battleAction('fist');
      else if (key === 'x') battleAction('meditate');
      else if (key === 's') battleAction('pinch');
      else if (e.code === 'Space') { e.preventDefault(); battleAction('end'); }
      return;
    }
    if (modal) return;
    keys[key] = true; keys[e.key] = true;
    if (key === 'c') centerCamera();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; keys[e.key] = false; });

  el('heroThumb').onclick = () => openApertureModal('strains');
  el('modalClose').onclick = closeModal;
  el('btnCenter').onclick = centerCamera;
  el('btnFastTravel').onclick = () => openJianghuModal('travel');
  el('btnSpeedCycle').onclick = () => {
    state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 0 : 1;
    syncSpeedButtons(); persist();
  };
  el('btnSystem').onclick = openSavesModal;
  const tabs = { aperture: () => openApertureModal('strains'), jianghu: () => openJianghuModal('story'), codex: openCodexModal };
  el('bottomDock').addEventListener('click', e => { const btn = e.target.closest('.dock-btn'); if (btn) { A.click(); tabs[btn.dataset.tab]?.(); } });

  el('questBar').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.openStoryCh) openStoryChapterModal(btn.dataset.openStoryCh);
    else if (btn.dataset.openStoryList) openJianghuModal('story');
    else if (btn.dataset.guideOb) {
      const guide = { ob_draw: () => openApertureModal('draw'), ob_react: () => { const dm = D.TRAINING_DUMMIES[0]; startBattle(dm, {}); }, ob_cap: () => openApertureModal('wall'), ob_rank2: () => openApertureModal('wall'), ob_trial: () => openExpeditionModal(D.LANDMARKS.find(l => l.id === 'rift_mire')) };
      guide[btn.dataset.guideOb]?.();
    }
  });

  function resetWorldView() {
    centerCamera(); pendingInteract = hoverTarget = dragPan = null;
    activeDrawSession = activeTrialRun = activeAuction = null;
    kmDraftCore = null; kmDraftAux = []; kmDraftSlot = 0; kmDraftFuse = 'none';
  }
  el('originGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-pick-origin]');
    if (!btn) return;
    A.win(); chosenOrigin = true; state = W.createWorld(btn.dataset.pickOrigin);
    resetWorldView(); speedBeforeModal = 1; hideLayer('originModal'); resumeAfterModal(); persist(); refreshHud();
    toast(`以【${state.originName}】入世！左侧【五卷主线】已可启卷，亦可在【稀菇抽菌台】翻牌抽菌！`);
  });

  el('btnBattleAuto').onclick = () => { if (!activeBattle || activeBattle.done) return; activeBattle.auto = !activeBattle.auto; state.autoBattle = activeBattle.auto; updateBattleHud(); };
  el('btnBattleFast').onclick = () => { if (!activeBattle) return; activeBattle.fast = !activeBattle.fast; state.fastBattle = activeBattle.fast; updateBattleHud(); };
  el('btnBattleFlee').onclick = () => {
    if (!activeBattle || activeBattle.done) return;
    const fleeBonus = S.getActiveFuncCapabilities(state).fleeBonus || 0;
    if (!activeBattle.isDummy && activeBattle.enemy.isBoss && Math.random() > (0.55 + fleeBonus)) {
      toast('域主威压封锁退路，遁走失败！（装飞行菌可大幅提高遁走率！）');
      B.endPlayerTurn(activeBattle, false);
      renderBattleControls(); updateBattleHud(); return;
    }
    activeTrialRun = null;
    finishAndCloseBattle();
    toast('施展菌雾遁走脱身！');
  };

  // 回合制技能点击 + 悬停预演！
  el('battleControls').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    if (d.bGu !== undefined) battleAction('gu', d.bGu);
    else if (d.bKm !== undefined) battleAction('km', d.bKm);
    else if (d.bOverdrive) battleAction('overdrive');
    else if (d.bItem) battleAction('item', d.bItem);
    else if (d.bFist) battleAction('fist');
    else if (d.bMeditate) battleAction('meditate');
    else if (d.bPinch) battleAction('pinch');
    else if (d.bEnd) battleAction('end');
  });
  el('battleControls').addEventListener('pointerover', e => {
    if (!activeBattle || activeBattle.done) return;
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset;
    let pv = null;
    if (d.bGu !== undefined) pv = B.previewAction(activeBattle, 'gu', Number(d.bGu));
    else if (d.bKm !== undefined) pv = B.previewAction(activeBattle, 'km', Number(d.bKm));
    if (!pv) return;
    const bar = el('battlePreviewBar');
    if (pv.lockedReason) bar.innerHTML = `<strong style='color:#ff7e88'>🔒 ${esc(pv.name)} 无法催动：</strong>${esc(pv.lockedReason)}`;
    else {
      const rxTxt = pv.knownReaction ? `<span class='pill pill-gold'>✦ 触发已知反应：${esc(pv.knownReaction)}</span>` : '';
      const nextCorr = S.clamp(activeBattle.hero.corrosion + pv.corrDelta, 0, 100);
      bar.innerHTML = `<strong>${esc(pv.name)}</strong> · 耗 ${pv.apCost}AP / ${pv.cost}元 · 预计伤 <strong style='color:#f5d78e'>${pv.estDmg || '辅助'}</strong> · 菌蚀 ${activeBattle.hero.corrosion}% → <strong style='color:${nextCorr >= 75 ? '#ff6b7a' : '#8ce0a8'}'>${nextCorr}%</strong> ${rxTxt}`;
    }
  });

  el('modalBody').addEventListener('change', e => {
    if (e.target.id === 'chkCalmPowder') { refineUseCalm = e.target.checked; openRefineModal(); }
    else if (e.target.id === 'chkBrkCalm') { brkUseCalm = e.target.checked; openApertureModal('wall'); }
    else if (e.target.id === 'chkBrkStones') { brkBoostStones = e.target.checked; openApertureModal('wall'); }
    else if (e.target.dataset.habSteward) {
      showOutcome(S.assignHabitatSteward(state, e.target.dataset.habSteward, e.target.value || null), 'click');
      commitPanel(() => openApertureModal('habitat'));
    }
  });

  function commitPanel(render) { persist(); render(); refreshHud(); }
  function showOutcome(res, sound, chronicle = false) {
    toast(res.msg);
    if (res.ok) { if (sound && A[sound]) A[sound](); if (chronicle) W.addChronicle(state, res.msg); }
  }
  function pay(price, msg) { if (state.stones < price) { toast(msg || `元石不足，需 ${price}！`); return false; } state.stones -= price; return true; }

  function handleTown(d) {
    const { lm, tab } = currentModalContext;
    let nextTab = tab;
    if (d.townTab) { openTownModal(lm, d.townTab); return; }
    if (d.townRest) { if (!pay(15)) return; state.hp = S.calcPlayerStats(state).maxHp; state.corrosion = Math.max(0, state.corrosion - 35); toast('调息回血，菌蚀压降 35。'); }
    else if (d.townLabor) { showOutcome(S.doHardLabor(state), 'click', true); }
    else if (d.takeDebt) { showOutcome(S.takeBloodDebt(state), 'scheme', true); }
    else if (d.repayDebt) { showOutcome(S.repayBloodDebt(state), 'win', true); }
    else if (d.buyItem) { const [id, price, qty] = d.buyItem.split(':'); if (!pay(Number(price) * Number(qty))) return; state.items[id] = (state.items[id] || 0) + Number(qty); toast(`购入【${D.ITEMS[id].name}】×${qty}！`); nextTab = 'buy'; }
    else if (d.buyHerb) { const [id, price] = d.buyHerb.split(':'); if (!pay(Number(price))) return; S.addHerb(state, id, 1); toast(`购入新鲜【${D.RARE_HERBS[id].name}】×1！`); nextTab = 'buy'; }
    else if (d.buyGu) { const [id, price] = d.buyGu.split(':'); if (!pay(Number(price))) return; state.guBag.push(S.createGuInstance(id, { day: state.day })); toast(`收得【${D.MUSHROOMS[id].name}】！`); nextTab = 'buy'; }
    else if (d.buyRec) { const [id, price] = d.buyRec.split(':'); if (!pay(Number(price))) return; if (!state.recipes.includes(id)) state.recipes.push(id); toast('菌方已拓印！'); nextTab = 'recipes'; }
    else if (d.sellHerb) {
      const [hid, wantFresh, price] = d.sellHerb.split(':');
      const e = S.consumeOneHerb(state, hid, wantFresh === 'fresh');
      if (e) { state.stones += Number(price); toast(`卖出【${D.RARE_HERBS[hid].name}】入账 ${price} 元石！`); }
      nextTab = 'sell';
    } else if (d.sellGu) {
      const [uid, val] = d.sellGu.split(':');
      const g = state.guBag.find(x => x.uid === uid);
      if (!g || g.isVital || state.guBag.length <= 1) return;
      S.removeGuByUid(state, uid); state.stones += Number(val);
      toast(`变卖【${D.MUSHROOMS[g.id].name}】得 ${val} 元石。`); nextTab = 'sell';
    } else if (d.aucRefresh) { if (!pay(20)) return; activeAuction = W.generateAuctionLots(state); nextTab = 'auction'; }
    else if (d.aucBid && activeAuction) {
      const lot = activeAuction.find(x => x.id === d.aucBid);
      if (!lot || lot.sold) return;
      const bid = lot.bid + lot.step;
      if (state.stones < bid) { toast(`元石不足，需 ${bid}！`); return; }
      if (bid < lot.rivalMax && Math.random() < 0.5) { lot.bid = bid + Math.round(lot.step * 0.5); toast(`豪客抬价至 ${lot.bid} 元石。`); }
      else {
        state.stones -= bid; lot.sold = true;
        if (lot.kind === 'gu') state.guBag.push(S.createGuInstance(lot.refId, { day: state.day, rarity: 'prime', affixId: 'siphon' }));
        else if (lot.kind === 'recipe' && !state.recipes.includes(lot.refId)) state.recipes.push(lot.refId);
        else if (lot.kind === 'item') state.items[lot.refId] = (state.items[lot.refId] || 0) + (lot.qty || 1);
        A.win(); toast(`拍得 ${lot.name}！`);
      }
      nextTab = 'auction';
    } else return;
    commitPanel(() => openTownModal(lm, nextTab));
  }

  function chooseNpc(value) {
    const [id, index] = value.split(':');
    const npc = D.NPCS.find(n => n.id === id);
    const actIndex = state.npcActs[id] || 0;
    const ch = index === 'prophet' ? D.PROPHET_CHOICES[id] : npc.acts[actIndex].choices[Number(index)];
    if (!ch) return;
    if (ch.stonesDelta < 0 && state.stones < -ch.stonesDelta) { toast(`元石不足，需 ${-ch.stonesDelta}！`); return; }
    for (const [k, qty] of Object.entries(ch.itemCost || {})) if ((state.items[k] || 0) < qty) { toast(`缺少【${D.ITEMS[k].name}】×${qty}！`); return; }
    for (const [k, qty] of Object.entries(ch.itemCost || {})) state.items[k] -= qty;
    state.stones += ch.stonesDelta || 0;
    state.rep += ch.repDelta || 0;
    state.infamy = Math.max(0, (state.infamy || 0) + (ch.infamyDelta || 0));
    if (ch.expDelta) S.addWallProgress(state, Math.min(18, Math.round(ch.expDelta / 6)), false);
    if (ch.daoPath && ch.daoDelta) state.daoMarks[ch.daoPath] = (state.daoMarks[ch.daoPath] || 0) + ch.daoDelta;
    if (ch.recipeGive && !state.recipes.includes(ch.recipeGive)) state.recipes.push(ch.recipeGive);
    for (const [k, qty] of Object.entries(ch.itemGive || {})) state.items[k] = (state.items[k] || 0) + qty;
    state.npcActs[id] = actIndex + 1;
    W.addChronicle(state, ch.log); toast(ch.log); persist();
    if (ch.battleEnemy) { closeModal(); startBattle(ch.battleEnemy, {}); }
    else openJianghuModal('npcs');
    refreshHud();
  }

  el('modalBody').addEventListener('click', e => {
    const flipEl = e.target.closest('[data-flip-card]');
    if (flipEl && activeDrawSession) {
      const idx = Number(flipEl.dataset.flipCard);
      const card = activeDrawSession.cards[idx];
      if (card && !card.revealed) {
        card.revealed = true;
        A.drawFlip?.(card.rarity);
        openApertureModal('draw');
      }
      return;
    }
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (currentModalKind === 'town') { handleTown(d); return; }
    if (d.codexPage) {
      openCodexModal(d.codexPage);
      el('modalBody').querySelector('[data-codex-page][aria-pressed="true"]').focus({ preventScroll: true });
      return;
    }
    if (d.apTab) { openApertureModal(d.apTab); return; }
    if (d.goWall) { openApertureModal('wall'); return; }
    if (d.goDummy) { const dm = D.TRAINING_DUMMIES[0]; closeModal(); startBattle(dm, {}); return; }
    if (d.setToggle) {
      if (d.setToggle === 'autofeed') {
        state.autoFeed = state.autoFeed === false;
        toast(state.autoFeed ? '已开启后台自动供养：行囊有粮自动喂菌，免手动操心！' : '已切换为手动供养模式。');
      } else if (d.setToggle === 'diff') {
        state.difficulty = state.difficulty === 'hard' ? 'normal' : 'hard';
        toast(state.difficulty === 'hard' ? '噩梦难度 · 强敌攻血 +24%，战利元石 +30%。' : '已切回常规难度。');
      } else if (d.setToggle === 'sound') {
        A.toggle();
        toast(A.isEnabled() ? '已开启音效。' : '已静音。');
      }
      persist(); openSavesModal(); refreshHud(); return;
    }
    if (d.startDraw) {
      const [hid, mode] = d.startDraw.split(':');
      const res = S.rollHerbDraw(state, hid, mode);
      toast(res.msg);
      if (res.ok) { activeDrawSession = res.session; A.scheme?.(); commitPanel(() => openApertureModal('draw')); }
      return;
    }
    if (d.fightAmbush && activeDrawSession?.ambushEnemy) {
      const amb = activeDrawSession.ambushEnemy;
      closeModal();
      startBattle(amb, { onVictory: () => { activeDrawSession.ambushCleared = true; openApertureModal('draw'); } });
      return;
    }
    if (d.claimDraw && activeDrawSession) {
      const [idx, cage] = d.claimDraw.split(':');
      showOutcome(S.claimDrawPick(state, activeDrawSession, Number(idx), cage === '1'), 'win', true);
      commitPanel(() => openApertureModal('draw')); return;
    }
    if (d.closeDraw) { activeDrawSession = null; openApertureModal('draw'); return; }
    if (d.herbDew) { showOutcome(S.refineHerbToDew(state, d.herbDew), 'refineOk'); commitPanel(() => openApertureModal('draw')); return; }
    if (d.temperWall) { showOutcome(S.temperApertureWithStones(state), 'click'); commitPanel(() => openApertureModal('wall')); return; }
    if (d.useRelic) { showOutcome(S.useBreakthroughRelic(state, d.useRelic), 'win', true); commitPanel(() => openApertureModal('wall')); return; }
    if (d.doBreakthrough) {
      const res = S.attemptBreakthrough(state, { useCalm: brkUseCalm, boostStones: brkBoostStones });
      toast(res.msg);
      if (res.ok) { if (res.success) A.win(); else A.backlash?.(); W.addChronicle(state, res.msg); }
      commitPanel(() => openApertureModal('wall')); return;
    }
    if (d.fuseOrgan) {
      const [oid, uid] = d.fuseOrgan.split(':');
      showOutcome(S.fuseGuToOrgan(state, oid, uid), 'mutate', true);
      commitPanel(openPathogensModal); return;
    }
    if (d.cleanseGu) {
      const [uid, mode] = d.cleanseGu.split(':');
      showOutcome(S.cleanseEnemyGu(state, uid, mode === 'calm'), 'refineOk');
      commitPanel(() => openApertureModal('strains')); return;
    }
    if (d.startDummy) {
      const dm = D.TRAINING_DUMMIES.find(x => x.id === d.startDummy);
      if (dm) { closeModal(); startBattle(dm, {}); }
      return;
    }
    if (d.startTrial) {
      const tr = D.TRIAL_DUNGEONS.find(x => x.id === d.startTrial);
      if (tr) { closeModal(); startTrialWave(tr, 0, null); }
      return;
    }
    if (d.upHab) { showOutcome(S.upgradeHabitat(state, d.upHab), 'refineOk', true); commitPanel(() => openApertureModal('habitat')); return; }
    if (d.plantHerb) { const [habId, herbId] = d.plantHerb.split(':'); showOutcome(S.plantHerbInHabitat(state, habId, herbId), 'refineOk', true); commitPanel(() => openApertureModal('habitat')); return; }
    if (d.act === 'open_rebirth') { openRebirthModal(); return; }
    if (d.doRebirth) {
      const res = S.performSpringAutumnRebirth(state, d.doRebirth);
      toast(res.msg);
      if (res.ok) { A.rebirth?.(); state = res.state; resetWorldView(); persist(); closeModal(); refreshHud(); }
      return;
    }
    if (d.contestAct && currentModalContext) {
      const { contest, tpl, hasStealth } = currentModalContext;
      const act = d.contestAct;
      contest.resolved = true;
      state.stats.contestsSchemed = (state.stats.contestsSchemed || 0) + 1;
      A.scheme?.();
      W.markBloodGround(state, contest.x, contest.y, contest.region);
      closeModal();
      const onWin = extraDao => () => {
        if (tpl.prizeHerb) S.addHerb(state, tpl.prizeHerb, 1);
        if (extraDao) state.daoMarks[tpl.path] = (state.daoMarks[tpl.path] || 0) + extraDao;
      };
      if (act === 'ambush') {
        state.infamy += 12;
        const hidden = hasStealth || Math.random() < 0.75;
        toast(hidden ? '潜伏得手！突袭 52% 残血胜出者！' : '行迹微露，对手余 85% 血！');
        startBattle(Object.assign({}, tpl.enemyDef, { stones: tpl.prizeStones }), { startHpRatio: hidden ? 0.52 : 0.85, onVictory: onWin(0) });
      } else if (act === 'poison') {
        if ((state.items.spore_bomb || 0) > 0) state.items.spore_bomb--;
        state.infamy += 16; state.corrosion = S.clamp(state.corrosion + 8, 0, 95);
        startBattle(Object.assign({}, tpl.enemyDef, { stones: tpl.prizeStones }), { startHpRatio: 0.32, startRotStacks: 3, onVictory: onWin(0) });
      } else if (act === 'help') {
        state.rep += 14;
        startBattle(tpl.helpEnemyDef, { startHpRatio: 0.68, onVictory: onWin(0) });
      } else {
        startBattle(Object.assign({}, tpl.enemyDef, { stones: tpl.prizeStones }), { startHpRatio: 1.0, onVictory: onWin(45) });
      }
      return;
    }
    if (d.act === 'feed_all') { toast(S.feedAllHungry(state).msg); commitPanel(() => openApertureModal('strains')); }
    else if (d.act === 'new_game') { closeModal(); openOriginModal(); }
    else if (d.feedGu) { toast(S.feedGu(state, d.feedGu).msg); commitPanel(() => openApertureModal('strains')); }
    else if (d.toggleEq || d.toggleFunc) {
      const isFunc = Boolean(d.toggleFunc);
      const uid = isFunc ? d.toggleFunc : d.toggleEq;
      const list = isFunc ? (state.equippedFunc = state.equippedFunc || []) : state.equippedGu;
      const rDef = S.getRankDef(state.rank);
      const maxSlots = isFunc ? rDef.funcSlots : rDef.combatSlots;
      if (list.includes(uid)) {
        if (!isFunc && list.length <= 1) { toast('菌窍至少需保留 1 株出战病菌！'); return; }
        const idx = list.indexOf(uid); list.splice(idx, 1);
      } else {
        if (list.length >= maxSlots) { toast(`${isFunc ? '机能槽' : '战槽'}已满（当前${rDef.short}上限 ${maxSlots}）！`); return; }
        const inst = state.guBag.find(g => g.uid === uid);
        const load = S.calcApertureLoad(state);
        const addLoad = S.getGuLoadCost(state, inst);
        if (load.used + addLoad > load.cap + load.maxOverload) {
          toast(`菌窍负荷彻底爆棚（上限 ${load.cap}，最多超载 +${load.maxOverload}）！请先卸下或融脉！`); return;
        }
        list.push(uid);
      }
      commitPanel(() => openApertureModal('strains'));
    } else if (d.bloodSkull) { showOutcome(S.upgradeAptitude(state, 'blood_skull', d.bloodSkull), 'mutate', true); commitPanel(() => openApertureModal('strains')); }
    else if (d.useItem) {
      const id = d.useItem;
      if ((state.items[id] || 0) < 1) return;
      if (id === 'mother_ichor') showOutcome(S.upgradeAptitude(state, 'mother_ichor'), 'win', true);
      else if (id === 'jade_box') {
        state.items.jade_box--;
        const cnt = S.extendAllHerbsFreshness(state, 3);
        toast(`启用【阴寒玉匣】，行囊全部 ${cnt} 株稀世奇菇保鲜期延长 +3 日！`);
      } else {
        state.items[id]--;
        const it = D.ITEMS[id];
        if (it.corrDrop) state.corrosion = Math.max(0, state.corrosion - it.corrDrop);
        if (it.wallGain) {
          const w = S.addWallProgress(state, it.wallGain, false);
          toast(`服下【${it.name}】，窍壁 +${w.gained}%${w.capped ? `（已触碰 ${w.cap}% 天花板！）` : ''}！`);
        } else toast(`服用【${it.name}】见效。`);
      }
      commitPanel(() => openApertureModal('strains'));
    } else if (d.refine) {
      const res = S.refineGu(state, d.refine, refineUseCalm && (state.items.calm_powder || 0) > 0);
      toast(res.msg);
      if (res.outcome === 'success') { A.refineOk(); W.addChronicle(state, res.msg); }
      else if (res.outcome === 'mutated') { A.mutate(); W.addChronicle(state, res.msg); }
      else if (res.outcome?.startsWith('fail')) A.refineFail();
      commitPanel(openRefineModal);
    } else if (d.kmSlot !== undefined) { kmDraftSlot = Number(d.kmSlot); openKillerMoveModal(); }
    else if (d.kmCore) { kmDraftCore = d.kmCore; openKillerMoveModal(); }
    else if (d.kmAux) { kmDraftAux = kmDraftAux.includes(d.kmAux) ? kmDraftAux.filter(x => x !== d.kmAux) : [...kmDraftAux.slice(-1), d.kmAux]; openKillerMoveModal(); }
    else if (d.kmFuse) { kmDraftFuse = d.kmFuse; openKillerMoveModal(); }
    else if (d.kmSave) { showOutcome(S.saveKillerMove(state, kmDraftSlot, kmDraftCore, kmDraftAux, kmDraftFuse), 'refineOk'); commitPanel(openKillerMoveModal); }
    else if (d.jhTab) openJianghuModal(d.jhTab);
    else if (d.storyOpen) openStoryChapterModal(d.storyOpen);
    else if (d.storyBack) openJianghuModal('story');
    else if (d.storyChoice) {
      const [chId, cKey] = d.storyChoice.split(':');
      const res = S.resolveStoryChoice(state, chId, cKey);
      toast(res.msg);
      if (res.ok) {
        if (cKey === 'prophet') A.rebirth?.();
        else A.scheme?.();
        W.addChronicle(state, res.msg);
        persist(); refreshHud();
        if (res.battleEnemy) {
          closeModal();
          startBattle(res.battleEnemy, { onVictory: () => { toast('宿敌交锋落幕！'); openJianghuModal('story'); } });
        } else if (res.openEnding) {
          showEndingModal();
        } else {
          openJianghuModal('story');
        }
      }
    }
    else if (d.npcMeet) openNpcEncounter(d.npcMeet);
    else if (d.npcChoice) chooseNpc(d.npcChoice);
    else if (d.tpLm) {
      const lm = D.LANDMARKS.find(l => l.id === d.tpLm);
      if (lm && W.isRegionUnlocked(state, lm.region)) {
        state.player.x = lm.x + 28; state.player.y = lm.y + 28;
        state.player.tx = state.player.x; state.player.ty = state.player.y;
        pendingInteract = null; centerCamera(); closeModal(); toast(`菌遁疾行至【${lm.name}】。`);
      }
    } else if (d.caravanTrade && currentModalContext) {
      const c = currentModalContext;
      if (!pay(24)) return;
      state.items[c.lootItem] = (state.items[c.lootItem] || 0) + 2; state.rep += 4; c.respawn = 35;
      toast(`易货得【${D.ITEMS[c.lootItem].name}】×2。`); persist(); closeModal();
    } else if (d.caravanRob && currentModalContext) {
      const c = currentModalContext;
      state.infamy += 18; state.rep -= 12; state.stats.caravansRobbed = (state.stats.caravansRobbed || 0) + 1;
      W.addChronicle(state, `于荒野劫杀【${c.name}】！`);
      closeModal();
      startBattle({ name: `${c.name}护卫首领`, rank: c.rank, path: 'bone', isCultivator: true, hp: c.hp, atk: c.atk, maxEssence: c.maxEssence, turnRegen: c.turnRegen, stones: c.lootStones, dropItem: c.lootItem, dropHerb: c.lootHerb, wildGu: c.lootGu, style: '商队合击' }, { onVictory: () => { c.respawn = 55; } });
    } else if (d.saveSlot) { persist(Number(d.saveSlot)); toast(`已保存至菌录 ${d.saveSlot}。`); openSavesModal(); }
    else if (d.loadSlot) {
      const slot = Number(d.loadSlot);
      const data = migrateV3State(S.loadSlot(slot));
      if (data) { S.setActiveSlot(slot); state = data; chosenOrigin = true; speedBeforeModal = data.speed ?? 1; resetWorldView(); toast(`已读取菌录 ${slot}。`); closeModal(); }
    }
  });

  let lastTs = performance.now();
  let uiSyncTimer = 0;
  let lastCoverFrame = -1;
  const stillCover = window.matchMedia('(prefers-reduced-motion: reduce)');
  function frame(ts) {
    const dt = Math.min(0.06, (ts - lastTs) / 1000);
    lastTs = ts;
    worldTime += dt;
    if (!el('originModal').classList.contains('hidden')) {
      const cover = el('originPortrait');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.round(cover.clientWidth * dpr), height = Math.round(cover.clientHeight * dpr);
      const resized = cover.width !== width || cover.height !== height;
      if (resized) { cover.width = width; cover.height = height; }
      if (resized || lastCoverFrame < 0 || (!stillCover.matches && ts - lastCoverFrame >= 32)) {
        window.ShadowPlay.cover(cover, stillCover.matches ? 0 : worldTime);
        lastCoverFrame = ts;
      }
      requestAnimationFrame(frame);
      return;
    }
    if (activeBattle) {
      if (!activeBattle.done) {
        const prevPhase = activeBattle.phase;
        const prevTurn = activeBattle.turn;
        B.step(activeBattle, dt);
        uiSyncTimer += dt;
        if (uiSyncTimer >= 0.14 || prevPhase !== activeBattle.phase || prevTurn !== activeBattle.turn) {
          uiSyncTimer = 0; renderBattleControls(); updateBattleHud();
        }
      } else {
        // Let the finishing blow land and its effects settle behind the result.
        B.step(activeBattle, dt);
        handleBattleDone();
      }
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
        if (Math.hypot(state.player.x - x, state.player.y - y) <= (radius || 32) + 52) {
          const hit = pendingInteract; pendingInteract = null; interactWithTarget(hit);
        }
      }
      for (const ev of events) {
        if (ev.type === 'toast') toast(ev.text);
        else if (ev.type === 'debt_hunter') {
          toast('鬼市【血债契】逾期！追债血刃杀手找上门来！');
          const r = S.getRankDef(state.rank);
          startBattle({ name: '鬼市追债杀手', rank: state.rank, path: 'blood', isCultivator: true, hp: Math.round(r.baseHp * 0.95), atk: Math.round(r.baseAtk * 1.15), maxEssence: r.maxEssence, turnRegen: r.turnRegen, stones: 30 * state.rank, dropItem: 'blood_plasma', wildGu: 'blood_speck', style: '催债毒刃' }, {});
          break;
        } else if (ev.type === 'bounty_ambush') {
          toast('显性菌相或魔名招来正道执法巡使！');
          const r = S.getRankDef(state.rank);
          startBattle({ name: '正道执法追兵', rank: state.rank, path: 'thunder', isCultivator: true, hp: Math.round(r.baseHp * 1.05), atk: Math.round(r.baseAtk * 1.15), maxEssence: r.maxEssence, turnRegen: r.turnRegen, stones: 45 * state.rank, dropItem: 'calm_powder', wildGu: 'shock_umbrella', style: '正道缉魔' }, {});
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

  hydrateArt(el('originModal'));
  refreshHud();
  syncSpeedButtons();
  positionNotes();
  if (!chosenOrigin) openOriginModal();
  requestAnimationFrame(frame);
})();
