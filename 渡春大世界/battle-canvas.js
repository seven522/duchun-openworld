(() => {
  "use strict";

  const D = window.WorldData;
  const Sim = window.WorldSim;

  const ELEM_COLOR = {
    water: "#9bc8d6",
    thunder: "#ebe6b8",
    wood: "#a4c8a6",
    earth: "#d2be96",
    spirit: "#f3efe6"
  };

  const ART_IMG_CACHE = {};
  function getPortraitImg(artKey) {
    if (!artKey || typeof Image === "undefined") return null;
    const map = window.WorldArtMap;
    const src = map && map[artKey];
    if (!src) return null;
    if (!ART_IMG_CACHE[artKey]) {
      const img = new Image();
      img.src = src;
      ART_IMG_CACHE[artKey] = img;
    }
    const cached = ART_IMG_CACHE[artKey];
    return cached && cached.complete && cached.naturalWidth > 0 ? cached : null;
  }

  function create(state, encounter, onFinish) {
    const realm = Sim.getRealm(state);
    const stance = state.stance || "beast_lord";
    const V2 = window.WorldV2;
    V2?.ensureV2State?.(state);
    const manualSet = new Set(state.equippedManuals || []);
    const expRelics = new Set(encounter.expRelics || []);
    const expModId = encounter.expMod?.id || null;
    const diffCfg = V2?.DIFFICULTIES?.[state.difficulty || "normal"] || { enemyHpMult: 1, enemyAtkMult: 1, mechCdMult: 1, rewardMult: 1 };
    const expBuffAtk = (encounter.expBuffAtk || 1) * (expRelics.has("rel_sword_tassel") ? 1.12 : 1);
    const modHpAllyMult = expModId === "mod_shatter_chill" ? 0.90 : 1;
    const maxShieldCap = manualSet.has("art_iron_bulwark") ? 480 : 360;
    const allies = [];

    // Cultivator unit (modified by active Stance & Equipped Dao Manuals!)
    allies.push({
      id: "player",
      isPlayer: true,
      name: "你 · " + realm.name,
      mark: "御兽修士",
      elem: stance === "thunder_sword" ? "thunder" : stance === "water_screen" ? "water" : "spirit",
      hp: Math.max(20, Math.round(state.player.hp * modHpAllyMult)),
      maxHp: Math.round(realm.hp * modHpAllyMult),
      atk: Math.round(realm.atk * (stance === "thunder_sword" ? 1.35 : 1) * (manualSet.has("art_sword_immortal") ? 1.45 : 1) * expBuffAtk),
      speed: 1.02,
      atb: 35,
      tauntTimer: 0,
      shield: (stance === "water_screen" ? 38 : 0) + (manualSet.has("art_shatter_mountain") ? 70 : 0) + (expRelics.has("rel_turtle_shell") ? 95 : 0),
      lunge: 0,
      flash: 0,
      books: [],
      skills: [
        stance === "thunder_sword"
          ? { id: "thunder_sword_qi", name: "引雷灵剑", elem: "thunder", mult: 1.25, effect: "shock", breakArmor: 1 }
          : stance === "water_screen"
            ? { id: "water_screen_qi", name: "水幕回春剑", elem: "water", mult: 1.1, effect: "heal" }
            : { id: "sword_qi", name: "灵剑斩气", elem: "spirit", mult: 1.15, effect: "normal" }
      ]
    });

    // Up to 3 active beasts!
    const activeBeasts = state.activeUids
      .map((id) => state.beasts.find((b) => b.uid === id))
      .filter(Boolean)
      .slice(0, realm.maxActive);

    for (const b of activeBeasts) {
      const st = Sim.effectiveStats(b);
      const tInfo = Sim.getTierInfo(b.tier || 1);
      const bArt = b.art || D.SPECIES[b.speciesId]?.art || null;
      if (bArt) getPortraitImg(bArt);
      allies.push({
        id: b.uid,
        beastRef: b,
        art: bArt,
        name: b.name,
        mark: b.mark,
        tier: b.tier || 1,
        tierShort: tInfo.short,
        traits: { ...(b.traits || {}) },
        books: [...(b.books || [])],
        gearAffix: b.gearAffix || null,
        undyingUsed: false,
        level: b.level,
        elem: b.elem,
        hp: Math.max(Math.round(st.maxHp * 0.2), Math.round(b.hp * modHpAllyMult)),
        maxHp: Math.round(st.maxHp * modHpAllyMult),
        atk: Math.round(st.atk * expBuffAtk),
        speed: st.speed,
        atb: 18 + Math.random() * 24,
        tauntTimer: 0,
        shield: (manualSet.has("art_shatter_mountain") ? 70 : 0) + (expRelics.has("rel_turtle_shell") ? 95 : 0),
        lunge: 0,
        flash: 0,
        skillTurn: 0,
        skills: b.skills.map((s) => ({ ...s }))
      });
    }

    // Optional Recruited Companion NPC Ally fighting beside you!
    const allyNpcCfg = state.allyNpcId && encounter.npcId !== state.allyNpcId
      ? D.ROAMING_NPCS?.find((n) => n.id === state.allyNpcId)
      : null;
    if (allyNpcCfg) {
      const aff = Sim.getNpcAffinity?.(state, allyNpcCfg.id) || 60;
      const isPartner = state.partnerNpcId === allyNpcCfg.id;
      const scaleLv = Math.max(allyNpcCfg.level, Math.round((activeBeasts[0]?.level || 1) * 0.9));
      const pMult = isPartner ? 1.35 : 1;
      const npcHp = Math.round((130 + scaleLv * 52 + scaleLv * scaleLv * 5.0 + aff * 1.5) * pMult);
      const npcAtk = Math.round((16 + scaleLv * 5.5 + scaleLv * scaleLv * 0.25 + realm.atk * 0.35) * pMult);
      allies.push({
        id: "ally_npc_" + allyNpcCfg.id,
        isNpcAlly: true,
        isPartner,
        name: (isPartner ? "道侣·" : "道友·") + allyNpcCfg.name,
        mark: allyNpcCfg.title,
        elem: allyNpcCfg.elem,
        level: scaleLv,
        hp: npcHp,
        maxHp: npcHp,
        atk: npcAtk,
        speed: isPartner ? 1.2 : 1.12,
        atb: 42,
        shield: 0,
        lunge: 0,
        flash: 0,
        skillTurn: 0,
        skills: [{ ...allyNpcCfg.allySkill }]
      });
    }

    // Active Roguelike Rift Blessings set!
    const rSet = new Set(encounter.riftBlessings || []);

    // Compute Active Squad Formation Bonds (cleanly balanced multipliers!)
    const formations = Sim.computeFormations ? Sim.computeFormations(state) : [];
    const fSet = new Set(formations.map((f) => f.id));
    const atkFormMult = (fSet.has("tri_squad") ? 1.12 : 1) * (fSet.has("same_elem") ? 1.10 : 1) * (fSet.has("saint_aura") ? 1.15 : 1) * (rSet.has("b_bloodlust") ? 1.28 : 1);
    const hpFormMult = (fSet.has("saint_aura") ? 1.18 : 1) * (rSet.has("b_saint_vital") ? 1.40 : 1);
    const spdFormMult = (fSet.has("water_thunder") ? 1.08 : 1) * (rSet.has("b_haste") ? 1.22 : 1);
    const startShield = (fSet.has("earth_wood") ? 48 : 0) + (rSet.has("b_aegis_start") ? 160 : 0);

    // Apply formation, cultivator stance & 化神大尊 (Realm 6) buffs to all allies
    const supremeMult = (state.realm || 0) >= 6 ? 1.15 : 1;
    for (const a of allies) {
      const beastLordMult = (!a.isPlayer && stance === "beast_lord") ? 1.15 : 1;
      a.maxHp = Math.round(a.maxHp * hpFormMult * supremeMult);
      a.hp = Math.min(a.maxHp, Math.round(a.hp * hpFormMult * supremeMult));
      a.atk = Math.round(a.atk * atkFormMult * beastLordMult * supremeMult);
      a.speed = +(a.speed * spdFormMult).toFixed(2);
      a.shield += startShield + (!a.isPlayer && stance === "water_screen" ? 38 : 0);
    }

    // Build Enemies from encounter (Rebalanced across 5 Domains Lv.1..25!)
    const enemies = [];
    if (encounter.kind === "wild") {
      const sp = D.SPECIES[encounter.speciesId] || D.SPECIES.xi_otter;
      if (sp.art) getPortraitImg(sp.art);
      const lv = encounter.level || 1;
      const maxHp = Math.round(sp.baseHp * (0.85 + lv * 0.36 + lv * lv * 0.042));
      const atk = Math.round(sp.baseAtk * (0.62 + lv * 0.18 + lv * lv * 0.015));
      enemies.push({
        id: "e0",
        speciesId: sp.id,
        art: sp.art || null,
        name: (encounter.isRare ? "★异种·" : "野生") + sp.name,
        level: lv,
        elem: sp.elem,
        capturable: true,
        hp: maxHp,
        maxHp,
        atk,
        speed: sp.speed * 0.92,
        atb: 20,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: sp.skills[0]?.name ? "狂暴·" + sp.skills[0].name : "野性扑击"
      });
    } else if (encounter.kind === "elite") {
      const lv = encounter.level || 6;
      const maxHp = Math.round(240 + lv * 75 + lv * lv * 7.5);
      const atk = Math.round(18 + lv * 6.5 + lv * lv * 0.38);
      const elArt = encounter.speciesId ? (D.SPECIES[encounter.speciesId]?.evoArt || D.SPECIES[encounter.speciesId]?.art || null) : null;
      if (elArt) getPortraitImg(elArt);
      enemies.push({
        id: "el0",
        speciesId: encounter.speciesId,
        art: elArt,
        name: encounter.name || "天象妖王",
        level: lv,
        elem: encounter.elem || "thunder",
        isBoss: true,
        capturable: false,
        armor: 3, maxArmor: 3, brokenTimer: 0,
        hp: maxHp,
        maxHp,
        atk,
        speed: 0.98,
        atb: 24,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "天象灾厄怒涛"
      });
    } else if (encounter.kind === "tower" && encounter.tower) {
      const fl = encounter.tower;
      const twArtMap = {
        1: "golem_boss", 2: "rock_turtle", 3: "thunder_ape", 4: "jade_mantis", 5: "golem_boss",
        6: "abyss_dragon", 7: "thunder_deer", 8: "mist_fox", 9: "ember_crow", 10: "abyss_dragon"
      };
      const twArt = twArtMap[fl.floor] || null;
      if (twArt) getPortraitImg(twArt);
      const twMechMap = { 3: "bubble", 5: "inferno", 7: "mist", 9: "reflect", 10: "element_shift" };
      enemies.push({
        id: "tw0",
        art: twArt,
        name: fl.name,
        level: fl.level,
        elem: fl.elem,
        isBoss: true,
        bossMech: twMechMap[fl.floor] || null,
        capturable: false,
        armor: fl.armor || 3, maxArmor: fl.armor || 3, brokenTimer: 0,
        hp: fl.hp,
        maxHp: fl.hp,
        atk: fl.atk,
        speed: 1.08 + fl.floor * 0.02,
        atb: 32,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "古塔镇魂灭界"
      });
    } else if (encounter.kind === "arena" && encounter.arena) {
      const ar = encounter.arena;
      enemies.push({
        id: "ar0",
        name: ar.enemyName,
        level: ar.level,
        elem: ar.enemyElem,
        isBoss: ar.level >= 9,
        capturable: false,
        armor: 3, maxArmor: 3, brokenTimer: 0,
        hp: ar.hp,
        maxHp: ar.hp,
        atk: ar.atk,
        speed: 1.0 + Math.min(0.22, ar.level * 0.012),
        atb: 30,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "擂台绝学·破阵斩"
      });
      const arPetArtMap = { baiyu: "frost_carp", xiyan: "fire_hound", beize: "ink_crane", qilei: "thunder_ape" };
      const arPetArt = arPetArtMap[ar.town] || null;
      if (arPetArt) getPortraitImg(arPetArt);
      enemies.push({
        id: "ar1",
        art: arPetArt,
        name: ar.partnerName,
        level: Math.max(1, ar.level - 1),
        elem: ar.enemyElem,
        capturable: false,
        hp: ar.partnerHp,
        maxHp: ar.partnerHp,
        atk: ar.partnerAtk,
        speed: 1.06 + Math.min(0.2, ar.level * 0.01),
        atb: 18,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "护主合击"
      });
    } else if (encounter.kind === "npc_spar" && encounter.npcCfg) {
      const cfg = encounter.npcCfg;
      const lv = cfg.level || 5;
      const spHp = Math.round(130 + lv * 52 + lv * lv * 5.8);
      const spAtk = Math.round(15 + lv * 5.5 + lv * lv * 0.28);
      enemies.push({
        id: "sp0",
        name: cfg.title + "·" + cfg.name,
        level: lv,
        elem: cfg.elem,
        isBoss: lv >= 8,
        capturable: false,
        armor: lv >= 9 ? 4 : 3, maxArmor: lv >= 9 ? 4 : 3, brokenTimer: 0,
        hp: spHp,
        maxHp: spHp,
        atk: spAtk,
        speed: 1.05,
        atb: 28,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: cfg.allySkill?.name || "成名绝技"
      });
      const npcPetArt = cfg.speciesId ? (D.SPECIES[cfg.speciesId]?.art || null) : null;
      if (npcPetArt) getPortraitImg(npcPetArt);
      enemies.push({
        id: "sp1",
        art: npcPetArt,
        name: encounter.partnerName || "同行本命灵兽",
        level: lv,
        elem: cfg.elem,
        capturable: false,
        hp: Math.round(spHp * 0.68),
        maxHp: Math.round(spHp * 0.68),
        atk: Math.round(spAtk * 0.78),
        speed: 1.1,
        atb: 14,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "灵兽合击"
      });
    } else if (encounter.kind === "sos") {
      const lv = encounter.level || 5;
      const sosHp = Math.round(145 + lv * 55 + lv * lv * 5.2);
      const sosAtk = Math.round(15 + lv * 5.0 + lv * lv * 0.25);
      enemies.push({
        id: "sos0",
        name: encounter.name || "围攻妖将",
        level: lv,
        elem: encounter.elem || "thunder",
        isBoss: true,
        capturable: false,
        armor: 3, maxArmor: 3, brokenTimer: 0,
        hp: sosHp,
        maxHp: sosHp,
        atk: sosAtk,
        speed: 1.0,
        atb: 25,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "妖邪合围袭"
      });
      enemies.push({
        id: "sos1",
        name: "凶戾劫妖",
        level: Math.max(2, lv - 1),
        elem: "earth",
        capturable: false,
        hp: Math.round(sosHp * 0.62),
        maxHp: Math.round(sosHp * 0.62),
        atk: Math.round(sosAtk * 0.75),
        speed: 1.06,
        atb: 14,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "利爪撕裂"
      });
    } else if (encounter.kind === "rift") {
      enemies.push({
        id: "rf0",
        name: encounter.name || "太虚裂隙妖魔",
        level: encounter.level || 6,
        elem: encounter.elem || "thunder",
        isBoss: !!encounter.isBoss,
        capturable: false,
        armor: encounter.armor || 2,
        maxArmor: encounter.armor || 2,
        brokenTimer: 0,
        hp: encounter.scaledHp || 420,
        maxHp: encounter.scaledHp || 420,
        atk: encounter.scaledAtk || 32,
        speed: 1.02,
        atb: 26,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: encounter.isBoss ? "太虚湮灭风暴" : "裂隙冲击"
      });
      if (encounter.riftStage >= 3 && !encounter.isBoss) {
        enemies.push({
          id: "rf1",
          name: "太虚随从影",
          level: Math.max(2, (encounter.level || 6) - 1),
          elem: "water",
          capturable: false,
          hp: Math.round((encounter.scaledHp || 420) * 0.55),
          maxHp: Math.round((encounter.scaledHp || 420) * 0.55),
          atk: Math.round((encounter.scaledAtk || 32) * 0.72),
          speed: 1.08,
          atb: 14,
          stun: 0,
          turnCount: 0,
          casting: null,
          lunge: 0,
          flash: 0,
          heavyName: "影袭"
        });
      }
    } else if (encounter.kind === "tribulation") {
      enemies.push({
        id: "trib0",
        name: encounter.name || "九霄心魔劫雷化身",
        level: encounter.level || 18,
        elem: "thunder",
        isBoss: true,
        isTribulation: true,
        capturable: false,
        tribPhase: 1,
        armor: encounter.armor || 5,
        maxArmor: encounter.armor || 5,
        brokenTimer: 0,
        hp: encounter.scaledHp || 9000,
        maxHp: encounter.scaledHp || 9000,
        atk: encounter.scaledAtk || 320,
        speed: 1.18,
        atb: 34,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "九霄紫极天雷"
      });
    } else if (encounter.kind === "expedition") {
      const lv = encounter.level || 4;
      const isBoss = !!encounter.isBoss;
      const isElite = !!encounter.isElite;
      const eHp = Math.round((isBoss ? 420 : isElite ? 210 : 130) + lv * (isBoss ? 128 : isElite ? 66 : 46) + lv * lv * (isBoss ? 13.5 : isElite ? 6.2 : 4.2));
      const eAtk = Math.round((isBoss ? 20 : isElite ? 16 : 13) + lv * (isBoss ? 6.4 : isElite ? 5.2 : 4.6) + lv * lv * (isBoss ? 0.36 : 0.25));
      const eArt = encounter.art || (encounter.speciesId ? D.SPECIES[encounter.speciesId]?.art : null);
      if (eArt) getPortraitImg(eArt);
      enemies.push({
        id: "exp0",
        art: eArt,
        speciesId: encounter.speciesId || null,
        name: encounter.name || "秘境守灵",
        level: lv,
        elem: encounter.elem || "water",
        isBoss: isBoss || isElite,
        isElite,
        bossMech: isBoss ? (encounter.bossMech || null) : null,
        capturable: false,
        armor: isBoss ? 4 : isElite ? 3 : 2, maxArmor: isBoss ? 4 : isElite ? 3 : 2, brokenTimer: 0,
        hp: eHp,
        maxHp: eHp,
        atk: eAtk,
        speed: isBoss ? 1.04 : 0.98,
        atb: 24,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: isBoss ? "秘境镇殿绝阵" : isElite ? "凶煞碎灵击" : "古迹伏击斩"
      });
      if (!isBoss && (lv >= 5 || isElite)) {
        const sArt = encounter.elem === "thunder" ? "fire_hound" : encounter.elem === "wood" ? "jade_mantis" : "frost_carp";
        getPortraitImg(sArt);
        enemies.push({
          id: "exp1",
          art: sArt,
          name: "秘境随行妖灵",
          level: Math.max(1, lv - 1),
          elem: encounter.elem || "earth",
          capturable: false,
          hp: Math.round(eHp * 0.54),
          maxHp: Math.round(eHp * 0.54),
          atk: Math.round(eAtk * 0.72),
          speed: 1.05,
          atb: 14,
          stun: 0,
          turnCount: 0,
          casting: null,
          lunge: 0,
          flash: 0,
          heavyName: "妖灵扑击"
        });
      }
    } else if (encounter.kind === "tournament" && encounter.foe) {
      const foe = encounter.foe;
      const lv = encounter.level || 6;
      const tHp = Math.round(150 + lv * 56 + lv * lv * 6.0);
      const tAtk = Math.round(15 + lv * 5.6 + lv * lv * 0.3);
      enemies.push({
        id: "tr0",
        name: foe.title + "·" + foe.name,
        level: lv,
        elem: foe.elem || "thunder",
        isBoss: (encounter.round || 1) >= 3,
        capturable: false,
        armor: (encounter.round || 1) >= 2 ? 4 : 3, maxArmor: (encounter.round || 1) >= 2 ? 4 : 3, brokenTimer: 0,
        hp: tHp,
        maxHp: tHp,
        atk: tAtk,
        speed: 1.06,
        atb: 28,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "大比秘传绝学"
      });
      const sp = D.SPECIES[foe.speciesId];
      if (sp?.art) getPortraitImg(sp.art);
      enemies.push({
        id: "tr1",
        art: sp?.art || null,
        name: "大比战兽·" + (sp?.name || "异兽"),
        level: lv,
        elem: sp?.elem || foe.elem || "water",
        capturable: false,
        hp: Math.round(tHp * 0.72),
        maxHp: Math.round(tHp * 0.72),
        atk: Math.round(tAtk * 0.8),
        speed: 1.12,
        atb: 16,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "本命灵兽突袭"
      });
    } else if (encounter.kind === "boss") {
      getPortraitImg("golem_boss");
      enemies.push({
        id: "boss0",
        art: "golem_boss",
        name: encounter.name || "镇坛上古傀儡",
        level: encounter.level || 19,
        elem: "earth",
        isBoss: true,
        bossMech: "element_shift",
        capturable: false,
        armor: 5, maxArmor: 5, brokenTimer: 0,
        hp: 36000,
        maxHp: 36000,
        atk: 580,
        speed: 1.18,
        atb: 32,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "古坛镇天印"
      });
    } else {
      // Roaming Bandit / Rival Cultivator + Spirit Pet scaled cleanly to Domain Lv.3..20
      const lv = encounter.level || 2;
      const b0Hp = Math.round(110 + lv * 48 + lv * lv * 5.2);
      const b0Atk = Math.round(13 + lv * 5.2 + lv * lv * 0.28);
      enemies.push({
        id: "b0",
        name: encounter.name || "劫道散修",
        level: lv,
        elem: encounter.elem || "thunder",
        capturable: false,
        armor: lv >= 9 ? 3 : 0, maxArmor: lv >= 9 ? 3 : 0, brokenTimer: 0,
        hp: b0Hp,
        maxHp: b0Hp,
        atk: b0Atk,
        speed: 1.0,
        atb: 25,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "夺魂破灵斩"
      });
      const b1Hp = Math.round(b0Hp * 0.65);
      const b1Atk = Math.round(b0Atk * 0.76);
      const b1Art = lv >= 11 ? "thunder_ape" : "fire_hound";
      getPortraitImg(b1Art);
      enemies.push({
        id: "b1",
        art: b1Art,
        name: lv >= 11 ? "护主玄雷兽" : lv >= 5 ? "护主赤牙犬" : "恶爪野狼",
        level: Math.max(1, lv - 1),
        elem: encounter.elem || "earth",
        capturable: false,
        hp: b1Hp,
        maxHp: b1Hp,
        atk: b1Atk,
        speed: 1.08,
        atb: 10,
        stun: 0,
        turnCount: 0,
        casting: null,
        lunge: 0,
        flash: 0,
        heavyName: "裂喉扑咬"
      });
    }

    // Apply Difficulty, Expedition Modifiers, Relics, Status Ailments & Boss Mechanic States!
    const modEnemyAtkMult = (expModId === "mod_mana_surge" ? 1.12 : 1) * (expModId === "mod_greedy_gold" ? 1.18 : 1);
    const modEnemySpdMult = expModId === "mod_thunder_sky" ? 1.10 : 1;
    for (const e of enemies) {
      e.maxHp = Math.max(25, Math.round(e.maxHp * diffCfg.enemyHpMult));
      e.hp = e.maxHp;
      e.atk = Math.max(6, Math.round(e.atk * diffCfg.enemyAtkMult * modEnemyAtkMult));
      e.speed = +(e.speed * modEnemySpdMult).toFixed(2);
      if (expModId === "mod_fierce_armor" && e.maxArmor) {
        e.maxArmor += 1;
        e.armor = e.maxArmor;
      }
      if (expRelics.has("rel_armor_awl") && e.armor > 1) {
        e.armor = Math.max(1, e.armor - 1);
      }
      e.statuses = {
        wet: manualSet.has("art_tide_mirror") ? 9 : 0,
        shock: 0,
        burn: 0,
        poison: 0,
        poisonStacks: 0,
        freeze: 0
      };
      if (e.bossMech === "bubble") e.mechState = { active: false, phaseTriggered: false, cd: Math.round(13 * diffCfg.mechCdMult), healTick: 0 };
      else if (e.bossMech === "inferno") e.mechState = { stacks: 1, enraged: false };
      else if (e.bossMech === "mist") e.mechState = { active: false, timer: 0, phaseTriggered: false, cd: Math.round(14 * diffCfg.mechCdMult) };
      else if (e.bossMech === "reflect") e.mechState = { active: false, timer: 0, p1: false, p2: false };
      else if (e.bossMech === "element_shift") e.mechState = { elem: "water", timer: Math.round(8.5 * diffCfg.mechCdMult), p1: false, p2: false };
      else e.mechState = null;
      e.intent = null;
    }

    // Calculate bonus starting rage from "full_rage" gear affixes!
    const affixStartRage = allies.filter((a) => a.gearAffix === "full_rage").length * 45;
    const maxMana = (manualSet.has("art_tide_mirror") ? 12 : 10) + (expRelics.has("rel_spirit_dew") ? 2 : 0);
    const bossWithMech = enemies.find((e) => e.bossMech && V2?.BOSS_MECHS?.[e.bossMech]);
    const bossMechDef = bossWithMech ? V2.BOSS_MECHS[bossWithMech.bossMech] : null;
    const isFirstGuidedFight = !!(state.onboarding && !state.onboarding.skipped && !state.onboarding.done?.ob_battle);

    const battle = {
      encounter,
      isTribulation: encounter.kind === "tribulation",
      skyFlash: encounter.kind === "tribulation" ? 0.5 : 0,
      allies,
      enemies,
      formations,
      fSet,
      rSet,
      manualSet,
      expRelics,
      expModId,
      diffCfg,
      maxShieldCap,
      bossMechDef,
      isFirstGuidedFight,
      fiveElemDiscount: 0,
      mana: expRelics.has("rel_spirit_dew") ? 3 : 2,
      maxMana,
      autoCmdCd: 1.4,
      skillCds: {}, // key: `${allyId}:${skillId}` -> remaining seconds
      bondHasteStacks: 0,
      dotTimer: 0,
      herbHealTimer: 0,
      focusEnemyId: enemies[0]?.id || null,
      momentum: 0, // 0..5 stacks from interrupts & shock combos (+5% ally dmg each!)
      woodHealTimer: 0,
      riftHealTimer: 0,
      field: encounter.kind === "tribulation" ? "thunder" : "normal", // "normal" | "wet" | "thunder"
      fieldTimer: encounter.kind === "tribulation" ? 999 : 0,
      rage: Math.min(100, (encounter.kind === "tribulation" ? 30 : (state.realm >= 4 ? 25 : 15)) + affixStartRage),
      paused: false,
      speed: 1,
      auto: false,
      finished: false,
      outcome: null, // "win" | "capture" | "lose" | "flee"
      summary: "",
      saintCeremony: null,
      riftNextBlessings: false,
      newRumor: null,
      cds: { guard: 0, splash: 0, talisman: 0 },
      shake: encounter.kind === "tribulation" ? 10 : 0,
      banner: encounter.kind === "tribulation"
        ? "⚡【一重风火圣劫】为「" + encounter.beastName + "」护法登圣！盯紧红条破招打断！"
        : bossMechDef
          ? `${bossMechDef.icon} 领主机制【${bossMechDef.name}】 · ${bossMechDef.counter}`
          : isFirstGuidedFight
            ? "💡 首战指引：留意敌方锁定虚线 → 攒灵力按 [Q] 放绝技 → 红条亮起按 [1] 护主破招！"
            : (formations.length ? "✦ 阵法激活：" + formations.map((f) => f.name).join(" · ") : ""),
      bannerTimer: encounter.kind === "tribulation" ? 3.0 : bossMechDef ? 3.8 : isFirstGuidedFight ? 4.2 : (formations.length ? 2.2 : 0),
      animTime: 0,
      hitStop: 0,
      projectiles: [], // { x0, y0, x1, y1, p, elem, heavy }
      slashes: [],     // { nx, ny, angle, elem, heavy, life, maxLife }
      rings: [],       // { nx, ny, r, maxR, color, life, maxLife }
      particles: [],   // { x, y, vx, vy, life, size, color }
      floaters: [],    // { x, y, vy, text, color, scale, life }
      logs: [
        encounter.kind === "tribulation"
          ? "⚡ 九霄劫云聚顶！「" + encounter.beastName + "」正式引动登圣天劫（三阶劫雷）！破招碎甲护它登圣！"
          : bossMechDef
            ? `${bossMechDef.icon} 遭遇机制领主「${encounter.name}」！【${bossMechDef.name}】${bossMechDef.counter}`
            : ("⚔ 遭遇「" + encounter.name + "」！" + (formations.length ? " 激活阵法：" + formations.map((f) => f.name).join("、") + "。" : " 点击敌方可切换【集火】，按 [1] 可令前排护主嘲讽并打断蓄力！"))
      ]
    };

    const FIVE_ELEM_ORDER = ["water", "thunder", "earth", "wood"];
    const FIVE_ELEM_COUNTER = { water: "thunder", thunder: "earth", earth: "wood", wood: "water" };
    const FIVE_ELEM_NAME = { water: "水", thunder: "雷", earth: "土", wood: "木" };

    function pickWeightedAllyTarget() {
      const alive = battle.allies.filter((a) => a.hp > 0);
      if (!alive.length) return null;
      const taunter = alive.find((a) => (a.tauntTimer || 0) > 0);
      if (taunter) return taunter;
      let totalW = 0;
      const weights = alive.map((a) => {
        const isTank = !a.isPlayer && !a.isNpcAlly && (a.elem === "earth" || (a.books || []).includes("book_aegis_vow") || (a.books || []).includes("book_iron_counter"));
        const w = (a.isPlayer || a.isNpcAlly) ? 0.7 : isTank ? 3.2 : 2.0;
        totalW += w;
        return w;
      });
      let r = Math.random() * totalW;
      for (let i = 0; i < alive.length; i++) {
        r -= weights[i];
        if (r <= 0) return alive[i];
      }
      return alive[0];
    }

    function rollEnemyIntent(e) {
      if (!e || e.hp <= 0) return;
      const nextTurn = (e.turnCount || 0) + 1;
      const heavyInterval = e.isBoss ? 2 : 3;
      const tgt = pickWeightedAllyTarget();
      if (e.bossMech === "inferno" && (e.mechState?.stacks || 0) >= 2) {
        e.intent = { kind: "aoe_inferno", label: "🔥 满印焦土全体!", targetId: null };
      } else if (nextTurn % heavyInterval === 0) {
        e.intent = { kind: "heavy", label: "⚠ 下招蓄力重击", targetId: tgt?.id || null };
      } else {
        e.intent = { kind: "attack", label: "⚔ 锁定·" + (tgt?.name || "").replace("你 · ", "修士"), targetId: tgt?.id || null };
      }
    }

    function syncEnemyIntentsToTaunt(taunter) {
      if (!taunter || taunter.hp <= 0) return;
      for (const e of battle.enemies) {
        if (e.hp <= 0 || !e.intent || e.intent.kind === "aoe_inferno") continue;
        e.intent.targetId = taunter.id;
        if (e.intent.kind === "attack") e.intent.label = "🛡 受嘲讽·" + taunter.name;
      }
    }

    for (const e of enemies) rollEnemyIntent(e);

    function pushLog(msg) {
      battle.logs.unshift(msg);
      if (battle.logs.length > 8) battle.logs.length = 8;
    }

    function setBanner(text, dur = 1.6) {
      battle.banner = text;
      battle.bannerTimer = dur;
    }

    function unitNormPos(side, idx, total) {
      if (side === "ally") {
        // Separate back-row (Player + optional Companion NPC) from front-row Beasts!
        const backUnits = battle.allies.filter((a) => a.isPlayer || a.isNpcAlly);
        const frontUnits = battle.allies.filter((a) => !a.isPlayer && !a.isNpcAlly);
        const unit = battle.allies[idx];
        if (unit && (unit.isPlayer || unit.isNpcAlly)) {
          const bi = backUnits.indexOf(unit);
          const bCount = backUnits.length;
          const ny = bCount === 1 ? 0.56 : (bi === 0 ? 0.39 : 0.74);
          return { nx: 0.12, ny };
        }
        const fi = Math.max(0, frontUnits.indexOf(unit));
        const fCount = Math.max(1, frontUnits.length);
        if (fCount === 3) {
          // Staggered Wuxia Triangle Formation (clears top alert banner & zero unit overlap!)
          const triPos = [
            { nx: 0.33, ny: 0.32 },
            { nx: 0.47, ny: 0.56 },
            { nx: 0.33, ny: 0.80 }
          ];
          return triPos[fi] || triPos[0];
        }
        const span = fCount === 1 ? 0 : 0.40;
        const start = 0.54 - span * 0.5;
        const ny = fCount === 1 ? 0.54 : start + (fi / (fCount - 1)) * span;
        return { nx: 0.37, ny };
      } else {
        const ny = total === 1 ? 0.52 : (idx === 0 ? 0.34 : 0.70);
        return { nx: idx === 0 ? 0.75 : 0.81, ny };
      }
    }

    function unitPos(side, idx, total, w, h) {
      const p = unitNormPos(side, idx, total);
      return { x: p.nx * w, y: p.ny * h };
    }

    function spawnFloater(side, idx, text, color = "#f3efe6", scale = 1) {
      const list = side === "ally" ? battle.allies : battle.enemies;
      const p = unitNormPos(side, idx, list.length);
      // Offset toward arena center & clear above unit nameplate so popups never overlap names!
      const nx = p.nx + (side === "ally" ? 0.068 : -0.068);
      const ny = p.ny - 0.12;
      let offset = 0;
      for (const f of battle.floaters) {
        if (Math.abs(f.nx - nx) < 0.09 && Math.abs(f.ny - (ny + offset)) < 0.065) offset -= 0.072;
      }
      battle.floaters.push({
        nx: nx + (Math.random() - 0.5) * 0.02,
        ny: ny + offset,
        vy: -0.075,
        text, color, scale, life: 1.25
      });
    }

    function spawnBurst(side, idx, elem, count = 14) {
      const list = side === "ally" ? battle.allies : battle.enemies;
      const p = unitNormPos(side, idx, list.length);
      const nx = p.nx;
      const ny = p.ny;
      const color = ELEM_COLOR[elem] || "#f3efe6";
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 0.08 + Math.random() * 0.22;
        battle.particles.push({
          nx, ny,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          life: 0.45 + Math.random() * 0.35,
          size: 2.2 + Math.random() * 3.4,
          color
        });
      }
    }

    function spawnProjectile(fromSide, fromIdx, toSide, toIdx, elem, heavy = false) {
      const fl = fromSide === "ally" ? battle.allies : battle.enemies;
      const tl = toSide === "ally" ? battle.allies : battle.enemies;
      const p0 = unitNormPos(fromSide, fromIdx, fl.length);
      const p1 = unitNormPos(toSide, toIdx, tl.length);
      battle.projectiles.push({
        x0: p0.nx,
        y0: p0.ny,
        x1: p1.nx,
        y1: p1.ny,
        p: 0,
        elem,
        heavy
      });
    }

    function spawnSlash(side, idx, elem, heavy = false) {
      const list = side === "ally" ? battle.allies : battle.enemies;
      const p = unitNormPos(side, idx, list.length);
      const maxLife = heavy ? 0.34 : 0.24;
      battle.slashes.push({
        nx: p.nx,
        ny: p.ny,
        angle: (side === "enemy" ? -0.55 : 0.55) + (Math.random() - 0.5) * 0.5,
        elem,
        heavy,
        life: maxLife,
        maxLife
      });
    }

    function spawnRing(side, idx, color = "#f3efe6", maxR = 64) {
      const list = side === "ally" ? battle.allies : battle.enemies;
      const p = unitNormPos(side, idx, list.length);
      battle.rings.push({
        nx: p.nx,
        ny: p.ny,
        r: 14,
        maxR,
        color,
        life: 0.42,
        maxLife: 0.42
      });
    }

    function living(list) {
      return list.filter((u) => u.hp > 0);
    }

    function addMana(amt) {
      battle.mana = Math.min(battle.maxMana, +(battle.mana + amt).toFixed(2));
    }

    function applyStatus(enemy, kind, dur = 7, stacks = 1) {
      if (!enemy || enemy.hp <= 0) return;
      enemy.statuses ||= { wet: 0, shock: 0, burn: 0, poison: 0, poisonStacks: 0, freeze: 0 };
      const st = enemy.statuses;
      if (kind === "poison") {
        st.poison = Math.max(st.poison, dur);
        st.poisonStacks = Math.min(5, (st.poisonStacks || 0) + stacks);
      } else if (kind === "freeze") {
        st.freeze = Math.max(st.freeze, enemy.isBoss ? Math.min(1.6, dur) : dur);
        if (enemy.casting) interruptEnemy(enemy, "❄寒冰冻结");
      } else {
        st[kind] = Math.max(st[kind] || 0, dur);
      }
    }

    function crackArmor(enemy, amount = 1) {
      if (!enemy || enemy.hp <= 0 || !enemy.maxArmor || enemy.brokenTimer > 0) return;
      enemy.armor = Math.max(0, (enemy.armor || 0) - amount);
      const eIdx = battle.enemies.indexOf(enemy);
      if (enemy.armor === 0) {
        enemy.brokenTimer = battle.expModId === "mod_shatter_chill" ? 7.0 : 5.0;
        enemy.stun = Math.max(enemy.stun, enemy.isBoss ? 1.3 : 1.9);
        enemy.atb = Math.round(enemy.atb * 0.25);
        if (enemy.casting) enemy.casting = null;
        battle.momentum = Math.min(5, battle.momentum + 2);
        const manaGain = (battle.manualSet.has("art_thunder_script") ? 4 : 2) + (battle.expModId === "mod_fierce_armor" ? 3 : 0);
        addMana(manaGain);
        if (battle.manualSet.has("art_tempo_blade")) {
          for (const a of living(battle.allies)) a.atb = Math.min(100, a.atb + 35);
        }
        const qileiBonus = Sim.hasFactionPerk?.(state, "qilei", 1) ? 1.25 : 1;
        const shatterManualBonus = battle.manualSet.has("art_shatter_mountain") ? 1.35 : 1;
        const shatterDmg = Math.round((32 + realm.atk * 1.15) * qileiBonus * shatterManualBonus);
        enemy.hp = Math.max(1, enemy.hp - shatterDmg);
        battle.shake = 16;
        battle.hitStop = Math.max(battle.hitStop, 0.055);
        spawnBurst("enemy", eIdx, "thunder", 30);
        spawnRing("enemy", eIdx, "#f5e39e", 82);
        spawnSlash("enemy", eIdx, "thunder", true);
        spawnFloater("enemy", eIdx, "✦破甲虚弱 -" + shatterDmg, "#f5e39e", 1.35);
        setBanner("✦ 玄甲碎裂！！「" + enemy.name + "」陷入【破甲虚弱 · 1.35×易伤】" + enemy.brokenTimer + "秒！", 2.2);
        if (battle.rSet.has("b_break_heal")) {
          for (let i = 0; i < battle.allies.length; i++) {
            const a = battle.allies[i];
            if (a.hp <= 0) continue;
            a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.35));
            a.shield = Math.min(battle.maxShieldCap, a.shield + 60);
            spawnFloater("ally", i, "+破甲回春", "#a8d8b2", 0.9);
          }
        }
        window.WorldAudio?.play("shatter");
        pushLog("✦ 打碎「" + enemy.name + "」玄甲！造成 " + shatterDmg + " 破甲伤并触发易伤！");
      } else {
        spawnFloater("enemy", eIdx, "🛡甲-" + amount, "#d2be96", 0.92);
      }
    }

    function applyDamage(targetSide, target, rawDmg, elem, label = "", attacker = null, skillMeta = null, isManualCmd = false) {
      if (!target || target.hp <= 0) return 0;
      const list = targetSide === "ally" ? battle.allies : battle.enemies;
      const idx = list.indexOf(target);

      // Boss Mechanic #3: 玄雾幻影 (Mist Evasion against normal basic attacks!)
      if (targetSide === "enemy" && target.bossMech === "mist" && target.mechState?.active) {
        if (!isManualCmd && !skillMeta?.isCounter && Math.random() < 0.55) {
          spawnFloater("enemy", idx, "🌫 玄雾闪避!", "#9bc8d6", 1.05);
          pushLog("🌫 普攻被「" + target.name + "」玄雾闪避！释放手动灵力绝技[Q~Y]或破招可吹散迷雾！");
          return 0;
        }
      }

      const brokenBonus = battle.manualSet.has("art_shatter_mountain") ? 1.50 : 1.35;
      const brokenMult = (targetSide === "enemy" && target.brokenTimer > 0) ? brokenBonus : 1;
      let dmg = Math.max(4, Math.round(rawDmg * (targetSide === "enemy" ? (1 + battle.momentum * 0.05) : 1) * brokenMult));
      let crit = targetSide === "enemy" && target.brokenTimer > 0;
      let comboTag = targetSide === "enemy" && target.brokenTimer > 0 ? "破甲 " : "";
      const chaosFury = attacker?.gearAffix === "chaos_fury";
      const atkBooks = attacker?.books || [];
      let triggeredShock = false;
      let triggeredReaction = false;

      // Dao Manual, Expedition Relic & Low-HP Berserk/Blood Covenant bonuses
      if (targetSide === "enemy") {
        if (elem === "water" && battle.manualSet.has("art_tide_mirror")) dmg = Math.round(dmg * 1.20);
        if (elem === "thunder" && battle.manualSet.has("art_thunder_script")) dmg = Math.round(dmg * 1.28);
        if (atkBooks.includes("book_venom_fang") && target.statuses?.poison > 0) dmg = Math.round(dmg * 1.18);
        if (atkBooks.includes("book_berserk_claw") && attacker) {
          const missPct = Math.max(0, 1 - attacker.hp / Math.max(1, attacker.maxHp));
          dmg = Math.round(dmg * (1 + Math.min(0.48, missPct * 0.6)));
        }
        if (battle.manualSet.has("art_blood_covenant") && attacker && attacker.hp < attacker.maxHp * 0.6) {
          dmg = Math.round(dmg * 1.35);
        }
        if (battle.expRelics.has("rel_qingming_seal") && (target.isBoss || target.isElite)) {
          dmg = Math.round(dmg * 1.22);
        }
      }

      // Multi-Elemental Reactions & Weather Combos!
      const tSt = target.statuses || {};
      const isWetTarget = battle.field === "wet" || (tSt.wet || 0) > 0;
      if (targetSide === "enemy" && (elem === "earth" || skillMeta?.effect === "shatter") && (tSt.freeze || 0) > 0) {
        const shMult = battle.manualSet.has("art_shatter_mountain") ? 1.90 : 1.55;
        dmg = Math.round(dmg * shMult);
        crit = true;
        triggeredReaction = true;
        tSt.freeze = 0;
        comboTag = "💎碎冰 ";
        battle.shake = Math.max(battle.shake, 14);
        spawnRing("enemy", idx, "#9bc8d6", 86);
        crackArmor(target, 2);
        if (battle.expRelics.has("rel_thunder_jade")) addMana(1);
        pushLog("💎 触发【碎冰重创】！击碎「" + target.name + "」寒冰造成巨额破冰真伤并裂甲 2 层！");
      } else if (targetSide === "enemy" && elem === "wood" && (tSt.burn || 0) > 0) {
        const burnMult = battle.manualSet.has("art_hundred_herbs") ? 1.65 : 1.45;
        dmg = Math.round(dmg * burnMult);
        crit = true;
        triggeredReaction = true;
        tSt.burn = 6;
        comboTag = "🔥焚风爆燃 ";
        battle.shake = Math.max(battle.shake, 12);
        spawnRing("enemy", idx, "#e2786c", 78);
        pushLog("🔥 触发【焚风爆燃】！木风助长赤焰猛烈炸裂！");
      } else if (targetSide === "enemy" && elem === "water" && (tSt.burn || 0) > 0) {
        tSt.burn = 0;
        tSt.wet = 8;
        target.atb = Math.max(0, target.atb - 22);
        triggeredReaction = true;
        comboTag = "☁蒸汽 ";
        spawnRing("enemy", idx, "#f3efe6", 62);
      } else if (elem === "thunder" && isWetTarget) {
        const modShock = battle.expModId === "mod_thunder_sky" ? 1.25 : 1;
        const shockMult = (battle.fSet.has("water_thunder") ? 1.65 : 1.45) * (battle.manualSet.has("art_thunder_script") ? 1.12 : 1) * modShock;
        dmg = Math.round(dmg * shockMult);
        crit = true;
        triggeredShock = true;
        triggeredReaction = true;
        comboTag = "⚡感电 ";
        battle.shake = Math.max(battle.shake, 11);
        if (targetSide === "enemy") {
          applyStatus(target, "shock", 6);
          battle.momentum = Math.min(5, battle.momentum + 1);
          crackArmor(target, 1);
          if (battle.expRelics.has("rel_thunder_jade")) addMana(1);
        }
      } else if (elem === "thunder" && battle.field === "thunder") {
        dmg = Math.round(dmg * 1.18);
      } else if (elem === "water" && battle.field === "wet") {
        dmg = Math.round(dmg * 1.12);
      } else if (Math.random() < ((chaosFury ? 0.40 : 0.14) + (atkBooks.includes("book_ember_burn") && (tSt.burn || 0) > 0 ? 0.30 : 0))) {
        dmg = Math.round(dmg * (chaosFury ? 1.55 : 1.28));
        crit = true;
      }

      if (triggeredReaction && battle.manualSet.has("art_five_elements")) {
        battle.fiveElemDiscount = 5.0;
      }

      // Boss Mechanics Counterplay & Modifiers!
      if (targetSide === "enemy" && target.bossMech && target.mechState) {
        if (target.bossMech === "bubble" && target.mechState.active) {
          if (triggeredShock || elem === "thunder" || skillMeta?.isCounter) {
            target.mechState.active = false;
            target.mechState.cd = Math.round(14 * battle.diffCfg.mechCdMult);
            const popDmg = Math.round(target.maxHp * 0.16);
            dmg += popDmg;
            target.stun = Math.max(target.stun, 2.2);
            crit = true;
            comboTag = "⚡电爆破罩 ";
            crackArmor(target, 2);
            spawnRing("enemy", idx, "#ebe6b8", 94);
            setBanner("⚡【电爆破罩！】击碎「" + target.name + "」沧浪护盾泡，直扣 " + popDmg + " 气血并眩晕！", 2.4);
            pushLog("⚡ 雷电击破【沧浪护盾泡】！引发电爆破罩重创 " + popDmg + " 并眩晕 2.2 秒！");
          } else {
            dmg = Math.max(4, Math.round(dmg * 0.40));
            comboTag = "🫧水泡减伤 " + comboTag;
          }
        } else if (target.bossMech === "inferno" && target.mechState.stacks > 0 && (elem === "water" || skillMeta?.status === "freeze")) {
          const stks = target.mechState.stacks;
          target.mechState.stacks = 0;
          target.atb = Math.max(0, target.atb - 35);
          const qDmg = Math.round(target.maxHp * 0.06 * stks);
          dmg += qDmg;
          crit = true;
          comboTag = "💧浇灭炽沙 ";
          spawnRing("enemy", idx, "#9bc8d6", 88);
          setBanner("💧【浇灭炽沙印×" + stks + "！】打退敌方读条并引爆水蒸气 +" + qDmg + "！", 2.2);
          pushLog("💧 水寒浇灭「" + target.name + "」" + stks + " 层炽沙狂怒印！打退行动条并爆破！");
        } else if (target.bossMech === "mist" && target.mechState.active && (isManualCmd || comboTag.includes("焚风") || skillMeta?.isCounter)) {
          target.mechState.active = false;
          target.mechState.timer = 0;
          target.mechState.cd = Math.round(15 * battle.diffCfg.mechCdMult);
          dmg = Math.round(dmg * 1.32);
          crit = true;
          comboTag = "✦破散玄雾 ";
          crackArmor(target, 2);
          spawnRing("enemy", idx, "#a8d4b4", 88);
          setBanner("✦【灵诀破雾！】吹散「" + target.name + "」玄雾幻影并裂甲 2 层！", 2.2);
          pushLog("✦ 精准灵诀吹散【玄雾幻影】，「" + target.name + "」破绽毕露！");
        } else if (target.bossMech === "reflect" && target.mechState.active) {
          if (skillMeta?.status === "freeze" || skillMeta?.effect === "stun" || skillMeta?.isCounter) {
            target.mechState.active = false;
            target.mechState.timer = 0;
            dmg = Math.round(dmg * 1.30);
            crit = true;
            comboTag = "✦破剑阵 ";
            crackArmor(target, 2);
            spawnRing("enemy", idx, "#f5e39e", 90);
            setBanner("✦【破阵成功！】击碎紫霄反伤剑阵并重创领主！", 2.2);
            pushLog("✦ 控场/破招击碎【紫霄反伤剑阵】！");
          } else if (attacker && attacker.hp > 0) {
            const refDmg = Math.max(10, Math.round(dmg * 0.28));
            const aIdx = battle.allies.indexOf(attacker);
            let left = refDmg;
            if (attacker.shield > 0) {
              const abs = Math.min(attacker.shield, left);
              attacker.shield -= abs;
              left -= abs;
            }
            attacker.hp = Math.max(1, attacker.hp - left);
            attacker.flash = 0.22;
            spawnFloater("ally", aIdx, "⚔剑阵反伤 -" + refDmg, "#e8786d", 1.05);
            pushLog("⚠ 触碰【紫霄反伤剑阵】！" + attacker.name + " 遭反伤 " + refDmg + "（可先按[1]护盾或冰封破阵）！");
          }
        } else if (target.bossMech === "element_shift" && target.mechState.elem) {
          const curCore = target.mechState.elem;
          const weakElem = FIVE_ELEM_COUNTER[curCore];
          if (elem === curCore) {
            dmg = Math.max(4, Math.round(dmg * 0.45));
            comboTag = "🌀灵枢吸收 " + comboTag;
          } else if (elem === weakElem) {
            const fiveBonus = battle.manualSet.has("art_five_elements") ? 1.85 : 1.55;
            dmg = Math.round(dmg * fiveBonus);
            crit = true;
            comboTag = "✦克制灵枢 ";
            crackArmor(target, 1);
          }
        }
      }

      // Soft Multiplier Compression (防后期数值崩坏: preserves synergy excitement up to 4.2x while preventing instant 8x deletes!)
      if (targetSide === "enemy" && rawDmg > 0) {
        const effRatio = dmg / rawDmg;
        if (effRatio > 2.6) {
          const compressed = Math.min(4.2, 2.6 + (effRatio - 2.6) * 0.45);
          dmg = Math.round(rawDmg * compressed);
        }
      }

      // Apply base status ailments from element / Skill Books / Skill Metadata!
      if (targetSide === "enemy" && target.hp > 0) {
        if (elem === "water") {
          if ((atkBooks.includes("book_frost_heart") || skillMeta?.status === "freeze") && isWetTarget) {
            applyStatus(target, "freeze", 2.4);
            spawnFloater("enemy", idx, "❄冰封!", "#9bc8d6", 1.12);
          } else {
            applyStatus(target, "wet", 8);
          }
        }
        if (skillMeta?.status === "poison" || atkBooks.includes("book_venom_fang")) {
          applyStatus(target, "poison", 8, skillMeta?.stacks || 1);
        }
        if (skillMeta?.status === "burn" || atkBooks.includes("book_ember_burn")) {
          applyStatus(target, "burn", 6);
        }
        if (triggeredShock && atkBooks.includes("book_chain_bolt")) {
          addMana(2);
          for (const oe of living(battle.enemies)) {
            if (oe !== target) {
              const arc = Math.max(8, Math.round(dmg * 0.48));
              oe.hp = Math.max(0, oe.hp - arc);
              spawnFloater("enemy", battle.enemies.indexOf(oe), "⚡连锁 -" + arc, "#ebe6b8", 0.92);
            }
          }
        }
      }

      // Ally Damage Reduction (Tank Taunt / Aegis Vow / Iron Bulwark) & Iron Counter Reflect!
      if (targetSide === "ally") {
        if ((target.books || []).includes("book_aegis_vow")) dmg = Math.max(4, Math.round(dmg * 0.82));
        if ((target.tauntTimer || 0) > 0) dmg = Math.max(4, Math.round(dmg * 0.78));
        if (battle.manualSet.has("art_iron_bulwark") && battle.allies.some((a) => a.hp > 0 && (a.tauntTimer || 0) > 0)) {
          dmg = Math.max(4, Math.round(dmg * 0.75));
        }
        if ((target.books || []).includes("book_iron_counter")) {
          addMana(1);
          const foe = living(battle.enemies)[0];
          if (foe && target.shield > 0) {
            const bulMult = battle.manualSet.has("art_iron_bulwark") ? 2.0 : 1.0;
            const refDmg = Math.max(8, Math.round(target.shield * 0.35 * bulMult));
            foe.hp = Math.max(1, foe.hp - refDmg);
            spawnFloater("enemy", battle.enemies.indexOf(foe), "🛡反震 -" + refDmg, "#d2be96", 0.95);
          }
        }
      }

      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        dmg -= absorbed;
      }

      // Phase-gate clamps so Tribulation AND Boss Mechanics ALWAYS trigger cleanly (防一键秒杀跳过机制!)
      let nextHp = Math.max(0, target.hp - dmg);
      if (targetSide === "ally" && nextHp === 0 && target.gearAffix === "undying" && !target.undyingUsed) {
        target.undyingUsed = true;
        nextHp = Math.max(15, Math.round(target.maxHp * 0.35));
        spawnFloater("ally", idx, "✦不灭护心!", "#f5e39e", 1.25);
        pushLog("✦ " + target.name + " 触发灵饰词条【不灭护心】，锁血保命并回复 35% 气血！");
        window.WorldAudio?.play("break");
      }
      if (targetSide === "enemy" && target.isTribulation) {
        if (target.tribPhase === 1 && nextHp <= target.maxHp * 0.66) nextHp = Math.max(1, Math.ceil(target.maxHp * 0.65));
        else if (target.tribPhase === 2 && nextHp <= target.maxHp * 0.33) nextHp = Math.max(1, Math.ceil(target.maxHp * 0.32));
      }
      if (targetSide === "enemy" && target.bossMech && target.mechState) {
        if (target.bossMech === "bubble" && !target.mechState.phaseTriggered && nextHp <= target.maxHp * 0.70) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.69));
        } else if (target.bossMech === "mist" && !target.mechState.phaseTriggered && nextHp <= target.maxHp * 0.72) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.71));
        } else if (target.bossMech === "reflect" && !target.mechState.p1 && nextHp <= target.maxHp * 0.65) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.64));
        } else if (target.bossMech === "reflect" && target.mechState.p1 && !target.mechState.p2 && nextHp <= target.maxHp * 0.32) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.31));
        } else if (target.bossMech === "inferno" && !target.mechState.enraged && nextHp <= target.maxHp * 0.68) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.67));
        } else if (target.bossMech === "element_shift" && !target.mechState.p1 && nextHp <= target.maxHp * 0.68) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.67));
        } else if (target.bossMech === "element_shift" && target.mechState.p1 && !target.mechState.p2 && nextHp <= target.maxHp * 0.34) {
          nextHp = Math.max(1, Math.ceil(target.maxHp * 0.33));
        }
      }
      target.hp = nextHp;
      target.flash = 0.24;

      // Trigger Boss Mechanic Phase Shifts immediately after HP updates!
      if (targetSide === "enemy" && target.bossMech && target.mechState && target.hp > 0) {
        const ratio = target.hp / target.maxHp;
        if (target.bossMech === "bubble" && !target.mechState.phaseTriggered && ratio <= 0.70) {
          target.mechState.phaseTriggered = true;
          target.mechState.active = true;
          target.mechState.healTick = 0;
          battle.shake = 12;
          spawnRing("enemy", idx, "#9bc8d6", 86);
          setBanner("🫧【沧浪护盾泡展开！】减伤60%并持续回血！快用 ⚡雷招/感电/引雷符 击破水泡！", 3.0);
          pushLog("🫧 「" + target.name + "」唤出【沧浪护盾泡】！以雷系攻击或破招可引发电爆破罩！");
          window.WorldAudio?.play("water");
        } else if (target.bossMech === "inferno" && !target.mechState.enraged && ratio <= 0.68) {
          target.mechState.enraged = true;
          target.mechState.stacks = Math.min(3, (target.mechState.stacks || 0) + 2);
          battle.shake = 13;
          spawnRing("enemy", idx, "#e88b72", 88);
          setBanner("🔥【炽沙狂怒涌起！】印记叠至 " + target.mechState.stacks + " 层！速用 [2]水润/❄冰封 浇灭防焦土！", 3.0);
          pushLog("🔥 「" + target.name + "」半血狂怒，炽沙印瞬间暴涨至 " + target.mechState.stacks + " 层！");
          window.WorldAudio?.play("alert");
        } else if (target.bossMech === "mist" && !target.mechState.phaseTriggered && ratio <= 0.72) {
          target.mechState.phaseTriggered = true;
          target.mechState.active = true;
          target.mechState.timer = 6.5;
          battle.shake = 10;
          spawnRing("enemy", idx, "#a8d4b4", 84);
          setBanner("🌫【玄雾幻影！】普攻极易失手！快放 手动灵力绝技[Q~Y] 或 破招 吹散迷雾！", 3.0);
          pushLog("🌫 「" + target.name + "」潜入【玄雾幻影】！释放手动指令牌可立刻破雾裂甲！");
          window.WorldAudio?.play("alert");
        } else if (target.bossMech === "reflect" && ((!target.mechState.p1 && ratio <= 0.65) || (target.mechState.p1 && !target.mechState.p2 && ratio <= 0.32))) {
          if (!target.mechState.p1) target.mechState.p1 = true; else target.mechState.p2 = true;
          target.mechState.active = true;
          target.mechState.timer = 4.5;
          battle.shake = 14;
          spawnRing("enemy", idx, "#e86458", 92);
          setBanner("⚠【紫霄反伤剑阵开启 4.5秒！】盲攻遭反伤！先按 [1 护主破盾] 或 ❄冰封破阵！", 3.2);
          pushLog("⚔ 「" + target.name + "」祭出【紫霄反伤剑阵】！4.5 秒内直攻将遭剑气反伤！");
          window.WorldAudio?.play("alert");
        } else if (target.bossMech === "element_shift" && ((!target.mechState.p1 && ratio <= 0.68) || (target.mechState.p1 && !target.mechState.p2 && ratio <= 0.34))) {
          if (!target.mechState.p1) target.mechState.p1 = true; else target.mechState.p2 = true;
          const nextIdx = (FIVE_ELEM_ORDER.indexOf(target.mechState.elem) + 1) % FIVE_ELEM_ORDER.length;
          target.mechState.elem = FIVE_ELEM_ORDER[nextIdx];
          target.mechState.timer = Math.round(8.5 * battle.diffCfg.mechCdMult);
          if (target.armor === 0) { target.armor = 3; target.brokenTimer = 0; }
          const wk = FIVE_ELEM_COUNTER[target.mechState.elem];
          battle.shake = 14;
          spawnRing("enemy", idx, ELEM_COLOR[target.mechState.elem] || "#f5e39e", 92);
          setBanner("🌀【五行灵枢跃迁！】切为「" + FIVE_ELEM_NAME[target.mechState.elem] + "枢」→ 弱【" + FIVE_ELEM_NAME[wk] + "系】！", 2.8);
          pushLog("🌀 「" + target.name + "」激发五行灵枢跃迁至【" + FIVE_ELEM_NAME[target.mechState.elem] + "】，当前弱点【" + FIVE_ELEM_NAME[wk] + "系】！");
          window.WorldAudio?.play("domain_open");
        }
      }

      // Roguelike Rift & Gear Affix On-Crit / On-Shock Procs!
      if (targetSide === "enemy" && attacker) {
        if (triggeredShock && battle.rSet.has("b_chain_shock")) {
          battle.rage = Math.min(100, battle.rage + 15);
          for (const oe of living(battle.enemies)) {
            if (oe !== target) oe.hp = Math.max(0, oe.hp - Math.round(dmg * 0.45));
          }
        }
        if ((crit || triggeredShock) && (attacker.gearAffix === "crit_bolt" || battle.rSet.has("b_crit_thunder")) && target.hp > 0) {
          const boltDmg = Math.max(10, Math.round(attacker.atk * 0.45));
          target.hp = Math.max(0, target.hp - boltDmg);
          spawnFloater("enemy", idx, "⚡天雷 -" + boltDmg, "#ebe6b8", 0.95);
        }
      }

      // 3-Phase Saint Tribulation Escalation!
      if (targetSide === "enemy" && target.isTribulation && target.hp > 0) {
        const ratio = target.hp / target.maxHp;
        if (target.tribPhase === 1 && ratio <= 0.66) {
          target.tribPhase = 2;
          target.heavyName = "二重·紫霄灭魂雷";
          target.casting = { name: "二重·紫霄灭魂雷", progress: 0, duration: 2.8 };
          if (target.armor === 0) { target.armor = 3; target.brokenTimer = 0; }
          battle.skyFlash = 0.65;
          battle.shake = 16;
          setBanner("⚡【二重紫霄劫降临！】劫云翻涌！快按[1 稳息破招]打断紫霄灭魂雷！", 2.6);
          pushLog("⚡ 天劫进阶【二重紫霄劫】！劫雷化身蓄力灭魂天雷，把握破招良机！");
          window.WorldAudio?.play("alert");
        } else if (target.tribPhase === 2 && ratio <= 0.33) {
          target.tribPhase = 3;
          target.heavyName = "三重·混沌开天劫";
          target.casting = { name: "三重·混沌开天劫", progress: 0, duration: 2.9 };
          battle.rage = Math.min(100, battle.rage + 40);
          battle.skyFlash = 0.85;
          battle.shake = 20;
          setBanner("✦【终极三重混沌圣劫！】天地共鸣合体怒气 +40%！破劫登圣就在今朝！", 2.8);
          pushLog("✦ 最后一重【混沌圣劫】轰然降临！灵兽真气共鸣，人兽合体必杀蓄势待发！");
          window.WorldAudio?.play("break");
        }
      }
      battle.shake = Math.max(battle.shake, crit ? 9 : 4);
      if (crit || triggeredShock) battle.hitStop = Math.max(battle.hitStop, 0.04);
      const rageMult = (state.realm >= 4 ? 1.15 : 1) * (battle.fSet.has("tri_squad") ? 1.12 : 1) * (stance === "beast_lord" ? 1.1 : 1);
      battle.rage = Math.min(100, battle.rage + (targetSide === "enemy" ? 5 : 9) * rageMult);

      spawnSlash(targetSide, idx, elem, crit || triggeredShock);
      if (crit || triggeredShock) spawnRing(targetSide, idx, triggeredShock ? "#ebe6b8" : "#f5e39e", 66);
      spawnBurst(targetSide, idx, elem, crit ? 22 : 12);
      spawnFloater(
        targetSide,
        idx,
        comboTag + (label ? label + " " : "") + "-" + dmg + (crit ? "!" : ""),
        crit ? "#f5e39e" : targetSide === "enemy" ? "#f3efe6" : "#efa8a0",
        crit ? 1.35 : 1.05
      );
      window.WorldAudio?.play(crit ? "crit" : elem === "water" ? "water" : elem === "thunder" ? "spark" : "hit");
      return dmg;
    }

    function executeAllyAttack(u, idx, forcedSkill = null, isManualCmd = false) {
      const targets = living(battle.enemies);
      if (!targets.length) return;
      const target = targets.find((t) => t.id === battle.focusEnemyId) || targets[0];
      battle.focusEnemyId = target.id;
      const tIdx = battle.enemies.indexOf(target);

      const sk = forcedSkill || u.skills[(u.skillTurn || 0) % u.skills.length] || u.skills[0];
      const uBooks = u.books || [];
      if (!isManualCmd) {
        u.skillTurn = (u.skillTurn || 0) + 1;
        addMana(1.2 + (uBooks.includes("book_spirit_well") ? 0.6 : 0) + (battle.manualSet.has("art_tempo_blade") && Math.random() < 0.30 ? 1 : 0));
        if (uBooks.includes("book_gale_step") && target.hp > 0) {
          target.atb = Math.max(0, target.atb - 8);
        }
      }
      u.lunge = 1;
      spawnProjectile("ally", idx, "enemy", tIdx, sk.elem || u.elem, sk.mult >= 1.7 || isManualCmd);

      // Berserk Claw self-sacrifice for massive burst
      if (sk.effect === "berserk" && u.hp > 10) {
        const selfCost = Math.max(4, Math.round(u.hp * 0.10));
        u.hp = Math.max(1, u.hp - selfCost);
        spawnFloater("ally", idx, "血祭 -" + selfCost, "#efa8a0", 0.9);
      }

      let mult = (sk.mult || 1.2) * (isManualCmd ? 1.18 : 0.72);
      if (sk.effect === "crit_wet" && (battle.field === "wet" || (target.statuses?.wet || 0) > 0)) mult *= 1.4;
      const dmg = applyDamage("enemy", target, u.atk * mult * (0.94 + Math.random() * 0.14), sk.elem || u.elem, isManualCmd ? "✦" + sk.name : "", u, sk, isManualCmd);
      if (sk.breakArmor && target.hp > 0) crackArmor(target, sk.breakArmor);

      // Manual Command Dao Manual, Relic & Book Procs!
      if (isManualCmd) {
        if (battle.expRelics.has("rel_sword_tassel")) battle.rage = Math.min(100, battle.rage + 12);
        if (uBooks.includes("book_blood_siphon") || sk.effect === "siphon") {
          const healS = Math.max(8, Math.round(dmg * 0.22));
          u.hp = Math.min(u.maxHp, u.hp + healS);
          u.atb = Math.min(100, u.atb + 20);
          spawnFloater("ally", idx, "+" + healS + " 噬灵", "#a8d8b2", 0.92);
        }
        if (battle.manualSet.has("art_blood_covenant") && dmg > 0) {
          const hCov = Math.max(6, Math.round(dmg * 0.16));
          u.hp = Math.min(u.maxHp, u.hp + hCov);
          spawnFloater("ally", idx, "+" + hCov + " 血契", "#a8d8b2", 0.85);
        }
        if (battle.manualSet.has("art_beast_bond")) {
          battle.bondHasteStacks = Math.min(6, battle.bondHasteStacks + 1);
          battle.rage = Math.min(100, battle.rage + 10);
        }
        if (battle.manualSet.has("art_sword_immortal") && target.hp > 0) {
          const pUnit = battle.allies.find((a) => a.isPlayer && a.hp > 0);
          if (pUnit) {
            pUnit.lunge = 0.8;
            spawnProjectile("ally", 0, "enemy", tIdx, "spirit", true);
            applyDamage("enemy", target, pUnit.atk * 0.95, "spirit", "⚔太虚飞剑", pUnit, null, true);
          }
        }
      }

      // Gear Affix & Rift Blessing On-Attack Procs!
      if (u.gearAffix === "armor_pierce" && target.hp > 0) crackArmor(target, 1);
      if (battle.rSet.has("b_shatter_pro") && Math.random() < 0.45 && target.hp > 0) crackArmor(target, 1);
      if ((u.gearAffix === "vampiric" || battle.rSet.has("b_bloodlust")) && dmg > 0) {
        const pct = (u.gearAffix === "vampiric" ? 0.22 : 0) + (battle.rSet.has("b_bloodlust") ? 0.16 : 0);
        const vamp = Math.max(4, Math.round(dmg * pct));
        u.hp = Math.min(u.maxHp, u.hp + vamp);
        spawnFloater("ally", idx, "+" + vamp + " 吸血", "#a8d8b2", 0.85);
      }
      if (u.gearAffix === "team_aegis") {
        for (const a of living(battle.allies)) a.shield = Math.min(battle.maxShieldCap, a.shield + 22);
      }
      if ((u.gearAffix === "double_hit" && Math.random() < 0.28) || (!u.isPlayer && battle.rSet.has("b_echo_cast") && Math.random() < 0.30)) {
        if (target.hp > 0) {
          applyDamage("enemy", target, u.atk * mult * 0.72, sk.elem || u.elem, "⚡连击", u, null, isManualCmd);
        }
      }

      // Secondary skill effects (including V3 Taunt, Push ATB & Mana Heal!)
      const shieldBoost = battle.expModId === "mod_ancient_ward" ? 1.35 : 1;
      if (sk.effect === "wet") {
        battle.field = "wet";
        battle.fieldTimer = 11;
      } else if (sk.effect === "thunder_field") {
        battle.field = "thunder";
        battle.fieldTimer = 11;
      } else if (sk.effect === "taunt") {
        u.tauntTimer = 6.0;
        const shAmt = Math.round(Math.max(40, u.maxHp * 0.28) * shieldBoost);
        u.shield = Math.min(battle.maxShieldCap, u.shield + shAmt);
        syncEnemyIntentsToTaunt(u);
        spawnRing("ally", idx, "#f2dc98", 68);
        spawnFloater("ally", idx, "🛡护主嘲讽 +" + shAmt + "盾", "#f2dc98", 1.1);
        setBanner("🛡「" + u.name + "」开启【明王护主嘲讽】6秒！吸引全部敌方火力！", 1.8);
      } else if (sk.effect === "push_atb" && target.hp > 0) {
        target.atb = Math.max(0, target.atb - 35);
        for (const a of living(battle.allies)) a.atb = Math.min(100, a.atb + 18);
        spawnFloater("enemy", tIdx, "💨击退读条 -35%", "#a8d4b4", 1.05);
      } else if (sk.effect === "mana_heal") {
        addMana(3);
        const injured = living(battle.allies).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (injured) {
          const hAmt = Math.round(injured.maxHp * 0.24);
          injured.hp = Math.min(injured.maxHp, injured.hp + hAmt);
          spawnFloater("ally", battle.allies.indexOf(injured), "+" + hAmt + " · +3灵力", "#9bc8d6", 1.05);
          window.WorldAudio?.play("heal");
        }
      } else if (sk.effect === "shield") {
        for (const a of living(battle.allies)) a.shield = Math.min(battle.maxShieldCap, a.shield + Math.round(u.atk * 0.95 * shieldBoost));
        spawnFloater("ally", idx, "+全队护盾", "#d2be96", 0.95);
      } else if (sk.effect === "heal") {
        const injured = living(battle.allies).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (injured) {
          const hAmt = Math.round(u.maxHp * 0.24);
          injured.hp = Math.min(injured.maxHp, injured.hp + hAmt);
          spawnFloater("ally", battle.allies.indexOf(injured), "+" + hAmt + " 气血", "#a8d8b2", 1.0);
          window.WorldAudio?.play("heal");
        }
      } else if (sk.effect === "stun" && target.hp > 0) {
        if (target.casting) {
          interruptEnemy(target, u.name + "【" + sk.name + "】");
        } else {
          target.stun = Math.max(target.stun, 1.5);
          spawnFloater("enemy", tIdx, "震晕!", "#ebe6b8", 1.1);
        }
      } else if (sk.effect === "steal") {
        state.stones += 3;
        spawnFloater("enemy", tIdx, "+3 灵石", "#ebe6b8", 0.95);
      }

      // Special Evolution Bloodline Traits live combat triggers (capped against infinite stunlock!)
      const tr = u.traits || {};
      if (target.hp > 0 && tr.water > 0) {
        const push = Math.min(14, 5 * tr.water) * (target.isBoss ? 0.5 : 1);
        target.atb = Math.max(0, target.atb - push);
        if (battle.field === "normal") { battle.field = "wet"; battle.fieldTimer = 10; }
      }
      if (target.hp > 0 && tr.thunder > 0) {
        applyDamage("enemy", target, Math.max(6, Math.round(u.atk * Math.min(0.45, 0.14 * tr.thunder))), "thunder", "劫雷脉");
      }
      if (tr.wood > 0) {
        const injured = living(battle.allies).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (injured) {
          const heal = Math.max(8, Math.round(injured.maxHp * Math.min(0.14, 0.045 * tr.wood)));
          injured.hp = Math.min(injured.maxHp, injured.hp + heal);
          spawnFloater("ally", battle.allies.indexOf(injured), "+" + heal + " 长生", "#a8d8b2", 0.88);
        }
      }
      if (tr.earth > 0) {
        const sh = Math.min(36, Math.round(8 * tr.earth * shieldBoost));
        for (const a of living(battle.allies)) a.shield = Math.min(battle.maxShieldCap, a.shield + sh);
      }
      if (tr.fire > 0) {
        battle.rage = Math.min(100, battle.rage + Math.min(10, 3 * tr.fire));
        if (target.hp > 0) applyDamage("enemy", target, Math.max(6, Math.round(u.atk * Math.min(0.36, 0.12 * tr.fire))), "spirit", "纯阳");
      }
      if (tr.saint > 0) {
        if (target.hp > 0) {
          target.atb = Math.max(0, target.atb - (target.isBoss ? 8 : 16));
          applyDamage("enemy", target, Math.max(12, Math.round(u.atk * Math.min(0.55, 0.25 * tr.saint))), "spirit", "✦混沌圣威");
        }
        for (const a of living(battle.allies)) a.shield = Math.min(battle.maxShieldCap, a.shield + 14 * tr.saint);
      }

      pushLog(u.name + "施展「" + sk.name + "」，造成 " + dmg + " 点伤害" + (battle.field === "wet" && sk.elem === "thunder" ? "（⚡水雷感电！）" : "。"));
    }

    function interruptEnemy(enemy, sourceName) {
      const eIdx = battle.enemies.indexOf(enemy);
      enemy.casting = null;
      enemy.atb = 0;
      enemy.stun = 2.8;
      battle.momentum = Math.min(5, battle.momentum + 2);
      battle.rage = Math.min(100, battle.rage + 20);
      addMana(battle.manualSet.has("art_thunder_script") ? 4 : 2);
      const atbBoost = battle.manualSet.has("art_tempo_blade") ? 35 : 25;
      for (const a of living(battle.allies)) a.atb = Math.min(100, a.atb + atbBoost);
      const qileiBonus = Sim.hasFactionPerk?.(state, "qilei", 1) ? 1.25 : 1;
      const iceBreakMult = battle.rSet.has("b_ice_break") ? 2.0 : 1;
      const bonus = applyDamage("enemy", enemy, (28 + realm.atk * 1.4) * qileiBonus * iceBreakMult, "spirit", "✦破招!", null, { isCounter: true }, true);
      if (battle.rSet.has("b_ice_break")) {
        for (const oe of living(battle.enemies)) oe.stun = Math.max(oe.stun, 2.2);
      }
      crackArmor(enemy, 2);
      rollEnemyIntent(enemy);
      battle.shake = 14;
      battle.hitStop = Math.max(battle.hitStop, 0.055);
      setBanner("✦ 破招打断！！全队提速 +" + atbBoost + "% · 怒气 +20% · 破势 +" + (battle.momentum * 5) + "%！", 2.0);
      window.WorldAudio?.play("break");
      pushLog("✦ " + sourceName + " 破招打断「" + enemy.name + "」蓄力，额外重创 " + bonus + "，全队读条飙升！");
      spawnRing("enemy", eIdx, "#f5e39e", 76);
      spawnBurst("enemy", eIdx, "thunder", 28);
    }

    function selectEnemyAt(nx, ny) {
      for (let i = 0; i < battle.enemies.length; i++) {
        const e = battle.enemies[i];
        if (e.hp <= 0) continue;
        const p = unitNormPos("enemy", i, battle.enemies.length);
        if (Math.hypot(nx - p.nx, ny - p.ny) <= 0.11) {
          battle.focusEnemyId = e.id;
          spawnFloater("enemy", i, "🎯 集火锁定", "#f2dc98", 1.0);
          window.WorldAudio?.play("step");
          return e;
        }
      }
      return null;
    }

    function executeEnemyAttack(e, idx, heavy = false) {
      const targets = living(battle.allies);
      if (!targets.length) return;

      // Boss Mechanic #2: 焚沙狂怒印 (3 stacks -> Full-Party Scorching AoE!)
      if (e.bossMech === "inferno" && e.mechState) {
        if (e.mechState.stacks >= 3 || (heavy && e.mechState.stacks >= 2)) {
          e.mechState.stacks = 0;
          e.lunge = 1;
          battle.shake = 16;
          setBanner("🔥【焦土焚沙暴！】炽沙印叠满引爆全场！下次记得用 [2]水润 或 ❄冰封 提前浇灭！", 2.6);
          for (const a of targets) {
            const aIdx = battle.allies.indexOf(a);
            spawnProjectile("enemy", idx, "ally", aIdx, "thunder", true);
            applyDamage("ally", a, e.atk * 1.48, "thunder", "🔥焦土");
          }
          pushLog("🔥 " + e.name + " 引爆满层炽沙印，焦土烈焰席卷全队！");
          rollEnemyIntent(e);
          return;
        }
      }

      // Honest Intent Targeting + Active Frontline Taunt Override!
      const taunter = targets.find((a) => (a.tauntTimer || 0) > 0);
      const intended = e.intent?.targetId ? targets.find((a) => a.id === e.intent.targetId) : null;
      const target = taunter || intended || pickWeightedAllyTarget() || targets[0];
      const tIdx = battle.allies.indexOf(target);
      const stackAtkMult = (e.bossMech === "inferno" && e.mechState) ? (1 + (e.mechState.stacks || 0) * 0.18) : 1;
      e.lunge = 1;
      spawnProjectile("enemy", idx, "ally", tIdx, e.elem, heavy);
      const dmg = applyDamage("ally", target, e.atk * stackAtkMult * (heavy ? 1.95 : 1.0) * (0.92 + Math.random() * 0.16), e.elem, heavy ? "重击" : "");
      if (e.bossMech === "inferno" && e.mechState) {
        e.mechState.stacks = Math.min(3, (e.mechState.stacks || 0) + 1);
        spawnFloater("enemy", idx, "🔥炽沙×" + e.mechState.stacks, "#e88b72", 1.0);
      }
      pushLog(e.name + (heavy ? "轰出绝技「" + e.heavyName + "」" : "发起扑击") + "，对 " + target.name + (taunter === target ? "（🛡护主承伤）" : "") + " 造成 " + dmg + " 点伤害！");
      rollEnemyIntent(e);
    }

    function captureChance() {
      const target = living(battle.enemies).find((e) => e.capturable);
      if (!target) return 0;
      const hpRatio = target.hp / target.maxHp;
      const hasSeal = (state.items.capture_seal || 0) > 0;
      const stanceBonus = stance === "hunter_net" ? 0.18 : 0;
      const repBonus = Sim.hasFactionPerk?.(state, "beize", 2) ? 0.15 : 0;
      let rate = (1 - hpRatio) * 0.85 + 0.16 + (hasSeal ? 0.34 : 0) + stanceBonus + repBonus;
      if (hpRatio <= 0.45) rate += 0.15;
      return Math.max(0.08, Math.min(0.99, rate));
    }

    function useAction(actionId) {
      if (battle.finished) return { ok: false };

      if (actionId === "guard") {
        if (battle.cds.guard > 0) return { ok: false, text: "调息冷却中..." };
        battle.cds.guard = 4.5;
        const wardMult = battle.expModId === "mod_ancient_ward" ? 1.35 : 1;
        const shieldGain = Math.round((24 + state.realm * 12) * wardMult);
        // Lead frontline beast activates 5.5s Frontline Taunt (护主嘲讽) to protect low-HP backline!
        const frontBeasts = living(battle.allies).filter((a) => !a.isPlayer && !a.isNpcAlly);
        frontBeasts.sort((a, b) => {
          const sa = (a.elem === "earth" || (a.books || []).includes("book_aegis_vow") ? 10000 : 0) + a.hp;
          const sb = (b.elem === "earth" || (b.books || []).includes("book_aegis_vow") ? 10000 : 0) + b.hp;
          return sb - sa;
        });
        const leadTank = frontBeasts[0] || null;
        if (leadTank) {
          leadTank.tauntTimer = 5.5;
          syncEnemyIntentsToTaunt(leadTank);
        }
        for (let i = 0; i < battle.allies.length; i++) {
          const a = battle.allies[i];
          if (a.hp <= 0) continue;
          const extra = a === leadTank ? Math.round(shieldGain * 1.5) : shieldGain;
          a.shield = Math.min(battle.maxShieldCap, a.shield + extra);
          spawnFloater("ally", i, a === leadTank ? "🛡护主 +" + extra + "盾" : "+" + extra + " 护盾", a === leadTank ? "#f2dc98" : "#d2be96", a === leadTank ? 1.08 : 1.0);
        }
        // Check if ANY enemy is in red cast warning -> INTERRUPT!
        const castingEnemy = living(battle.enemies).find((e) => e.casting);
        if (castingEnemy) {
          interruptEnemy(castingEnemy, "护主破招");
        } else {
          window.WorldAudio?.play("bell");
          pushLog("你稳息结印，全队获得 +" + shieldGain + " 护盾" + (leadTank ? "，「" + leadTank.name + "」踏前开启【🛡护主嘲讽】5.5秒！" : "！"));
          setBanner(leadTank ? "🛡 稳息护盾 +" + shieldGain + " · 「" + leadTank.name + "」护主嘲讽承伤！" : "✦ 稳息护盾 +" + shieldGain, 1.5);
        }
        checkEnd();
        return { ok: true };
      }

      if (actionId === "splash") {
        if (battle.cds.splash > 0) return { ok: false, text: "润场冷却中..." };
        battle.cds.splash = 5.0;
        const usedSkin = (state.items.water_skin || 0) > 0;
        if (usedSkin) Sim.addItem(state, "water_skin", -1);
        battle.field = "wet";
        battle.fieldTimer = 14;
        for (let i = 0; i < battle.enemies.length; i++) {
          const e = battle.enemies[i];
          if (e.hp <= 0) continue;
          applyStatus(e, "wet", 10);
          applyDamage("enemy", e, usedSkin ? 24 + realm.atk * 0.7 : 12 + realm.atk * 0.35, "water", "", null, { isCounter: true }, true);
          if (usedSkin) e.atb = Math.max(0, e.atb - 25);
        }
        setBanner("💧 全场水润！此时出雷招必触发【⚡感电暴击】！", 1.7);
        pushLog((usedSkin ? "泼出「清水囊」" : "引水润场") + "，全场转为【水润】，敌方行动受阻！");
        checkEnd();
        return { ok: true };
      }

      if (actionId === "thunder_talisman") {
        if ((state.items.thunder_talisman || 0) <= 0) return { ok: false, text: "行囊中没有「引雷符」（可炼符获得）。" };
        if (battle.cds.talisman > 0) return { ok: false, text: "符箓调息中..." };
        Sim.addItem(state, "thunder_talisman", -1);
        battle.cds.talisman = 2.0;
        for (let i = 0; i < battle.enemies.length; i++) {
          const e = battle.enemies[i];
          if (e.hp <= 0) continue;
          applyDamage("enemy", e, 54 + realm.atk * 1.45, "thunder", "⚡引雷符", null, { isCounter: true }, true);
          crackArmor(e, 1);
        }
        battle.field = "thunder";
        battle.fieldTimer = 12;
        battle.shake = 14;
        setBanner("⚡ 祭出引雷符！天雷贯顶，全场蓄雷！", 1.6);
        pushLog("你甩出「引雷符」，苍白雷柱劈裂敌阵！");
        checkEnd();
        return { ok: true };
      }

      if (actionId === "frost_net") {
        if ((state.items.frost_net || 0) <= 0) return { ok: false, text: "行囊中没有「玄冰水网」（可炼符获得）。" };
        if (battle.cds.talisman > 0) return { ok: false, text: "符箓调息中..." };
        Sim.addItem(state, "frost_net", -1);
        battle.cds.talisman = 2.0;
        battle.field = "wet";
        battle.fieldTimer = 14;
        for (const e of living(battle.enemies)) {
          applyStatus(e, "freeze", 2.5);
          if (e.casting) interruptEnemy(e, "玄冰水网");
          else {
            e.stun = Math.max(e.stun, 2.5);
            applyDamage("enemy", e, 34 + realm.atk, "water", "❄冰封", null, { status: "freeze", isCounter: true }, true);
          }
        }
        setBanner("❄ 玄冰水网落阵！全场冰封湿润！", 1.6);
        pushLog("你祭出「玄冰水网」，冰封敌方并令全场水润！");
        checkEnd();
        return { ok: true };
      }

      if (actionId === "fusion") {
        if (battle.rage < 100) return { ok: false, text: "灵契合鸣怒气尚未蓄满 100%。" };
        battle.rage = battle.rSet.has("b_rage_refund") ? 40 : 0;
        const hasPartner = battle.allies.some((a) => a.hp > 0 && a.isPartner);
        const mult = (state.realm >= 4 ? 1.25 : 1.0) * (hasPartner ? 1.3 : 1.0);
        const teamAtk = living(battle.allies).reduce((s, a) => s + a.atk, 0);
        for (let i = 0; i < battle.enemies.length; i++) {
          const e = battle.enemies[i];
          if (e.hp <= 0) continue;
          if (e.casting) e.casting = null;
          applyDamage("enemy", e, (58 + teamAtk * 1.0) * mult, "spirit", hasPartner ? "💑道侣合击" : "✦合体必杀");
          spawnRing("enemy", i, "#f5e39e", 96);
          crackArmor(e, hasPartner ? 3 : 2);
        }
        battle.skyFlash = Math.max(battle.skyFlash, 0.45);
        battle.hitStop = Math.max(battle.hitStop, 0.06);
        for (let i = 0; i < battle.allies.length; i++) {
          const a = battle.allies[i];
          if (a.hp <= 0) continue;
          const heal = Math.round(a.maxHp * (hasPartner ? 0.4 : 0.25));
          a.hp = Math.min(a.maxHp, a.hp + heal);
          spawnFloater("ally", i, "+" + heal, "#a8d8b2", 1.0);
        }
        battle.shake = 18;
        setBanner(hasPartner ? "💑【道侣灵兽·天地同鸣合击】双修破万法！" : "✦【人兽合体必杀·墨澜惊雷】天地同鸣！", 2.2);
        pushLog(hasPartner ? "💑 你与道侣心意相通，携灵兽释放【天地同鸣合击】，破甲回春威震全场！" : "✦ 你与灵兽真气共鸣，释放【人兽合体必杀】席卷敌阵并回春护体！");
        window.WorldAudio?.play("break");
        checkEnd();
        return { ok: true };
      }

      if (actionId === "capture") {
        const target = living(battle.enemies).find((e) => e.capturable);
        if (!target) return { ok: false, text: "当前敌方不可收服（仅野生灵兽可结契收服）。" };
        if (state.beasts.length >= realm.maxRoster) {
          return { ok: false, text: "御兽空间已满（" + state.beasts.length + "/" + realm.maxRoster + "），请先突破境界扩容！" };
        }
        const chance = captureChance();
        const usedSeal = (state.items.capture_seal || 0) > 0;
        if (usedSeal) Sim.addItem(state, "capture_seal", -1);
        const eIdx = battle.enemies.indexOf(target);

        if (Math.random() <= chance) {
          const nb = Sim.createBeast(target.speciesId, target.level, { rare: !!encounter.isRare });
          nb.bond = 64;
          state.beasts.push(nb);
          state.stats.captures += 1;
          if (state.activeUids.length < realm.maxActive) state.activeUids.push(nb.uid);
          target.hp = 0;
          spawnBurst("enemy", eIdx, "spirit", 30);
          spawnRing("enemy", eIdx, "#a8d4b4", 84);
          window.WorldAudio?.play("break");
          const talName = D.TALENTS?.[nb.talentId]?.name || "";
          setBanner("✦ 结契成功！收服「" + nb.name + "」（" + talName + " · " + nb.mark + "）！", 2.4);
          finishBattle("capture", nb);
          return { ok: true };
        } else {
          spawnFloater("enemy", eIdx, "挣脱契印!", "#efa8a0", 1.2);
          window.WorldAudio?.play("alert");
          pushLog("收服失败（当前概率 " + Math.round(chance * 100) + "%）——先把敌方打至残血再用「灵契收兽符」成功率极高！");
          setBanner("灵兽挣脱了契印！继续削低其气血后再试！", 1.5);
          return { ok: true };
        }
      }

      return { ok: false };
    }

    function skillManaCost(sk) {
      const base = typeof sk.manaCost === "number" ? sk.manaCost : (sk.mult >= 2.1 ? 3 : sk.mult >= 1.55 ? 2 : 1);
      return battle.fiveElemDiscount > 0 ? Math.max(1, base - 1) : base;
    }

    function getCommandDeck() {
      const target = living(battle.enemies).find((e) => e.id === battle.focusEnemyId) || living(battle.enemies)[0];
      const st = target?.statuses || {};
      const isWet = battle.field === "wet" || (st.wet || 0) > 0;
      const cards = [];
      for (const a of battle.allies) {
        if (a.isPlayer || a.isNpcAlly) continue;
        // Take up to 2 best skills per beast (newest/book skills first!) so command bar fits up to 6 crisp cards!
        const picked = a.skills.length <= 2 ? a.skills : [a.skills[0], a.skills[a.skills.length - 1]];
        for (const sk of picked) {
          const key = a.id + ":" + sk.id;
          const cd = +(battle.skillCds[key] || 0).toFixed(1);
          const cost = skillManaCost(sk);
          let comboHint = "";
          if (target) {
            if (target.bossMech === "bubble" && target.mechState?.active && sk.elem === "thunder") comboHint = "⚡破泡!";
            else if (target.bossMech === "inferno" && (target.mechState?.stacks || 0) >= 1 && (sk.elem === "water" || sk.status === "freeze")) comboHint = "💧灭焰!";
            else if (target.bossMech === "mist" && target.mechState?.active) comboHint = "✦破雾!";
            else if (target.bossMech === "reflect" && target.mechState?.active && (sk.status === "freeze" || sk.effect === "stun")) comboHint = "✦破阵!";
            else if (target.bossMech === "reflect" && target.mechState?.active && sk.effect !== "taunt" && sk.effect !== "heal" && sk.effect !== "shield" && sk.effect !== "mana_heal") comboHint = "⚠反伤";
            else if (target.bossMech === "element_shift" && target.mechState?.elem && sk.elem === FIVE_ELEM_COUNTER[target.mechState.elem]) comboHint = "🌀克枢!";
            else if (target.casting && (sk.effect === "stun" || sk.status === "freeze")) comboHint = "⚠可破招";
            else if ((sk.elem === "earth" || sk.effect === "shatter") && (st.freeze || 0) > 0) comboHint = "💎碎冰!";
            else if (sk.elem === "thunder" && isWet) comboHint = "⚡感电!";
            else if (sk.elem === "wood" && (st.burn || 0) > 0) comboHint = "🔥爆燃!";
            else if (sk.elem === "water" && ((a.books || []).includes("book_frost_heart") || sk.status === "freeze") && isWet) comboHint = "❄冰封!";
            else if (sk.elem === "water" && (st.burn || 0) > 0) comboHint = "☁蒸汽";
            else if (sk.effect === "taunt") comboHint = "🛡护主";
          }
          cards.push({
            allyId: a.id,
            beastName: a.name,
            skillId: sk.id,
            skillName: sk.name,
            elem: sk.elem || a.elem,
            cost,
            cd,
            dead: a.hp <= 0,
            ready: a.hp > 0 && cd <= 0 && battle.mana >= cost && !battle.finished,
            comboHint,
            desc: sk.desc || ""
          });
        }
      }
      return cards.slice(0, 6);
    }

    function castBeastSkill(allyId, skillId) {
      if (battle.finished) return { ok: false };
      const idx = battle.allies.findIndex((a) => a.id === allyId && a.hp > 0);
      if (idx === -1) return { ok: false, text: "该灵兽已倒下无法出招。" };
      const a = battle.allies[idx];
      const sk = a.skills.find((s) => s.id === skillId);
      if (!sk) return { ok: false, text: "未找到对应绝技。" };
      const key = a.id + ":" + sk.id;
      if ((battle.skillCds[key] || 0) > 0) return { ok: false, text: "绝技调息中..." };
      const cost = skillManaCost(sk);
      if (battle.mana < cost) return { ok: false, text: "灵力不足（需 " + cost + " 点，当前 " + Math.floor(battle.mana) + " 点）。" };

      battle.mana = Math.max(0, +(battle.mana - cost).toFixed(2));
      if (battle.fiveElemDiscount > 0) battle.fiveElemDiscount = 0;
      battle.skillCds[key] = cost >= 3 ? 5.5 : cost >= 2 ? 4.0 : 2.8;
      executeAllyAttack(a, idx, sk, true);
      checkEnd();
      return { ok: true };
    }

    function flee() {
      if (battle.finished) return;
      finishBattle("flee");
    }

    function checkEnd() {
      if (battle.finished) return;
      if (living(battle.enemies).length === 0) {
        finishBattle("win");
      } else if (living(battle.allies).length === 0) {
        finishBattle("lose");
      }
    }

    function finishBattle(outcome, capturedBeast = null) {
      if (battle.finished) return;
      battle.finished = true;
      battle.outcome = outcome;

      // Sync HP back to world state
      const pUnit = battle.allies.find((a) => a.isPlayer);
      if (pUnit) state.player.hp = Math.max(Math.round(realm.hp * 0.25), pUnit.hp);
      for (const a of battle.allies) {
        if (a.beastRef) a.beastRef.hp = Math.max(Math.round(a.maxHp * 0.2), a.hp);
      }

      const lv = encounter.level || 1;
      if (encounter.kind === "tribulation") {
        if (outcome === "win") {
          const ceremony = Sim.finalizeSaintAscension(state, encounter.beastUid, encounter.catalystId);
          battle.saintCeremony = ceremony;
          state.stones += 220;
          state.qi += 120;
          battle.newRumor = ceremony?.rumors?.[0] || null;
          battle.summary = "✦【九霄登圣成功！】" + (ceremony?.beast?.name || encounter.beastName) + " 渡尽三重天劫、破九阶天锁成就【圣阶】！四城声望齐涨 +60，灵石 +220，真元 +120！";
        } else {
          state.qi += 60;
          const b = state.beasts.find((x) => x.uid === encounter.beastUid);
          if (b) Sim.grantBeastExp(b, 150);
          battle.summary = "天劫暂散（珍稀进化材料未消耗！）。劫后余悟：真元 +60、渡劫灵兽经验 +150，备齐符箓再启登圣天劫！";
          Sim.addLog(state, "【渡劫暂退】" + battle.summary);
        }
        onFinish?.(battle);
        return;
      }

      if (outcome === "win" || outcome === "capture") {
        let stonesGain = encounter.kind === "boss" ? 560 : encounter.kind === "elite" ? 130 + lv * 18 : encounter.kind === "bandit" ? 24 + lv * 15 : 16 + lv * 12;
        let qiGain = encounter.kind === "boss" ? 360 : encounter.kind === "elite" ? 80 + lv * 14 : 18 + lv * 12;
        let expGain = encounter.kind === "boss" ? 780 : encounter.kind === "elite" ? 200 + lv * 36 : 44 + lv * 34;
        let dropText = "";

        if (encounter.kind === "arena" && encounter.arena) {
          const ar = encounter.arena;
          stonesGain = ar.rewardStones;
          qiGain = ar.rewardQi;
          expGain = Math.round(ar.rewardExp * (Sim.hasFactionPerk?.(state, "qilei", 2) ? 1.3 : 1));
          Sim.addItem(state, ar.dropItem, 1);
          Sim.addRep?.(state, ar.town, 35);
          dropText = " · 擂台赠礼「" + D.ITEMS[ar.dropItem].name + "」×1（声望+35）";
          if (!state.clearedArenas[ar.id]) {
            state.clearedArenas[ar.id] = true;
            if (ar.firstGear) {
              state.gears.push(ar.firstGear);
              dropText += " · ✦ 首通珍礼【" + D.GEARS[ar.firstGear].name + "】！";
            }
            if (ar.firstItem) {
              Sim.addItem(state, ar.firstItem, 1);
              dropText += " · ✦ 首通珍礼【" + D.ITEMS[ar.firstItem].name + "】！";
            }
            const tName = D.LANDMARKS.find((l) => l.id === ar.town)?.name || ar.town;
            battle.newRumor = Sim.recordWorldRumor?.(state, tName, "新锐御兽师「" + state.originName + "」横扫【" + ar.name + "】夺魁，四邻茶肆争相传颂！");
          }
        } else if (encounter.kind === "tower" && encounter.tower) {
          const fl = encounter.tower;
          stonesGain = fl.stones;
          qiGain = fl.qi;
          expGain = Math.round(fl.exp * (Sim.hasFactionPerk?.(state, "qilei", 2) ? 1.3 : 1));
          const isFirst = (state.towerFloor || 0) < fl.floor;
          if (isFirst) {
            state.towerFloor = fl.floor;
            if (fl.rewardGear) {
              state.gears.push(fl.rewardGear);
              dropText += " · ✦ 首通传说圣饰【" + D.GEARS[fl.rewardGear].name + "】！";
            }
            if (fl.rewardItem) {
              Sim.addItem(state, fl.rewardItem, 1);
              dropText += " · 首通秘宝「" + D.ITEMS[fl.rewardItem].name + "」×1";
            }
            if (fl.floor === 5 || fl.floor === 10) {
              battle.newRumor = Sim.recordWorldRumor?.(state, "青冥古秘境", "震惊九州！有人独破青冥镇妖古塔第 " + fl.floor + " 层【" + fl.name + "】" + (fl.floor === 10 ? "，斩灭太古圣龙残影登顶古塔！" : "，古碑钟鸣三声！"));
            }
          } else {
            Sim.addItem(state, "spirit_pill", 1);
            dropText = " · 塔层历练得「聚灵兽丸」×1";
          }
        } else if (encounter.kind === "npc_spar" && encounter.npcCfg) {
          const cfg = encounter.npcCfg;
          stonesGain = 70 + lv * 15;
          qiGain = 45 + lv * 6;
          expGain = 150 + lv * 32;
          state.npcAffinity ||= {};
          state.npcSparsWon ||= {};
          const firstSpar = !state.npcSparsWon[cfg.id];
          state.npcSparsWon[cfg.id] = true;
          state.npcAffinity[cfg.id] = Math.min(100, (state.npcAffinity[cfg.id] || 0) + 26);
          const gift = cfg.tradeItems?.[0] || "spirit_pill";
          Sim.addItem(state, gift, 1);
          dropText = " · 「" + cfg.name + "」心服口服（好感+26，已解锁邀为助战道友！），赠「" + D.ITEMS[gift].name + "」×1！";
          if (firstSpar) {
            battle.newRumor = Sim.recordWorldRumor?.(state, "九州江湖", "你与「" + cfg.title + "·" + cfg.name + "」野外切磋棋高一着，引得对方击节赞叹！");
          }
        } else if (encounter.kind === "sos") {
          stonesGain = 110 + lv * 14;
          qiGain = 65;
          expGain = 220 + lv * 26;
          state.npcAffinity ||= {};
          state.npcAffinity[encounter.npcId] = Math.min(100, (state.npcAffinity[encounter.npcId] || 0) + 45);
          state.activeSos = null;
          state.sosTimer = 16;
          Sim.addItem(state, "spirit_pill", 1);
          Sim.addItem(state, "rock_core", 2);
          dropText = " · ✦ 成功驰援救下「" + encounter.npcName + "」（好感暴涨 +45 → " + state.npcAffinity[encounter.npcId] + "/100！），获赠「聚灵兽丸」×1、「岩心石」×2！";
          battle.newRumor = Sim.recordWorldRumor?.(state, encounter.landmarkName || "九州四野", "飞剑千里驰援！你于危难之际救下「" + (encounter.npcTitle || "") + "·" + encounter.npcName + "」，传为江湖美谈！");
        } else if (encounter.kind === "rift") {
          const fortuneMult = battle.rSet.has("b_fortune") ? 1.6 : 1;
          const stage = encounter.riftStage || 1;
          if (stage < 5) {
            stonesGain = Math.round((45 + stage * 18) * fortuneMult);
            qiGain = 35 + stage * 10;
            expGain = Math.round((120 + stage * 45) * fortuneMult);
            Sim.rollRiftBlessings?.(state);
            battle.riftNextBlessings = true;
            dropText = " · ✦ 破除第 " + stage + " 隙！即刻挑选【三选一·太虚仙法祝福】继续深入！";
          } else {
            stonesGain = Math.round(320 * fortuneMult);
            qiGain = 180;
            expGain = Math.round(950 * fortuneMult);
            state.riftClears = (state.riftClears || 0) + 1;
            state.activeRift = null;
            Sim.addItem(state, "heaven_pill", 1);
            Sim.addItem(state, "rock_core", 2);
            dropText = " · ✦ 通关【太虚肉鸽灵隙】全部 5 隙！夺得「天品洗髓丹」×1、「岩心石」×2！";
            battle.newRumor = Sim.recordWorldRumor?.(state, "太虚灵隙", "你凭借满身太虚仙法祝福横推五重肉鸽灵隙、斩灭太虚裂隙尊主（累计通关 " + state.riftClears + " 次）！");
          }
        } else if (encounter.kind === "expedition") {
          const exp = state.activeExpedition;
          const def = V2?.EXPEDITION_DEFS?.[exp?.townId] || null;
          const node = exp?.nodes?.find((n) => n.id === encounter.nodeId);
          if (node) node.cleared = true;
          stonesGain = encounter.isBoss ? (def?.stones || 220) : encounter.isElite ? 95 + lv * 18 : 55 + lv * 14;
          qiGain = encounter.isBoss ? (def?.qi || 120) : encounter.isElite ? 60 + lv * 12 : 35 + lv * 8;
          expGain = encounter.isBoss ? 260 + lv * 45 : encounter.isElite ? 145 + lv * 34 : 95 + lv * 26;
          if (battle.expModId === "mod_greedy_gold") stonesGain = Math.round(stonesGain * 1.5);
          if (battle.expModId === "mod_ancient_ward") {
            state.player.hp = Math.min(realm.hp, Math.round(state.player.hp + realm.hp * 0.12));
            for (const a of battle.allies) {
              if (a.beastRef) a.beastRef.hp = Math.min(a.maxHp, Math.round(a.beastRef.hp + a.maxHp * 0.12));
            }
          }
          if (encounter.isBoss && exp) {
            exp.finished = true;
            state.expeditionsCleared ||= {};
            state.expeditionsCleared[exp.townId] = (state.expeditionsCleared[exp.townId] || 0) + 1;
            if (def?.rewardBook) {
              state.ownedBooks ||= {};
              state.ownedBooks[def.rewardBook] = (state.ownedBooks[def.rewardBook] || 0) + 1;
              dropText += " · ✦ 秘境宝箱得兽诀" + (V2.BEAST_BOOKS[def.rewardBook]?.name || "") + "！";
            }
            if (def?.rewardManual && !state.ownedManuals.includes(def.rewardManual)) {
              state.ownedManuals.push(def.rewardManual);
              dropText += " · ✦ 领悟本命功法" + (V2.DAO_MANUALS[def.rewardManual]?.name || "") + "！";
            }
            battle.newRumor = Sim.recordWorldRumor?.(state, def?.name || "古秘境", "你深入「" + exp.name + "」连破重关斩灭灵主，带出上古御兽真诀！");
          } else if ((encounter.isElite || encounter.isMimic) && exp) {
            const rel = V2?.grantExpeditionRelic?.(exp);
            Sim.addItem(state, "spirit_pill", encounter.isMimic ? 2 : 1);
            dropText = " · ✦ 破敌爆出【秘境遗物·" + (rel?.name || "古灵佩") + "】＆「聚灵兽丸」" + (encounter.isMimic ? "×2" : "×1") + "！";
            if (rel) exp.log.unshift("✦ 击败强敌获得本趟秘境遗物【" + rel.name + "】：" + rel.desc);
          } else {
            Sim.addItem(state, "spirit_pill", 1);
            dropText = " · 破关战利「聚灵兽丸」×1，可继续深入秘境下一岔路！";
          }
          battle.returnToExpedition = true;
        } else if (encounter.kind === "tournament" && state.activeTournament) {
          const tr = state.activeTournament;
          const curM = tr.matches[tr.roundIdx];
          if (curM) curM.won = true;
          stonesGain = 110 + (tr.roundIdx + 1) * 90;
          qiGain = 65 + (tr.roundIdx + 1) * 45;
          expGain = 180 + (tr.roundIdx + 1) * 110;
          if (tr.roundIdx >= tr.matches.length - 1) {
            tr.finished = true;
            tr.champion = true;
            state.tournamentsWon = (state.tournamentsWon || 0) + 1;
            state.lastTournamentYear = Sim.getClock(state).year;
            const manualKeys = Object.keys(V2?.DAO_MANUALS || {}).filter((id) => !state.ownedManuals.includes(id));
            const bookKeys = Object.keys(V2?.BEAST_BOOKS || {});
            if (manualKeys.length) {
              const mk = manualKeys[0];
              state.ownedManuals.push(mk);
              dropText = " · 🏆【五域御兽大比夺魁！】赐绝世功法" + V2.DAO_MANUALS[mk].name + "＆天品洗髓丹×1！";
            } else if (bookKeys.length) {
              const bk = bookKeys[state.tournamentsWon % bookKeys.length];
              state.ownedBooks[bk] = (state.ownedBooks[bk] || 0) + 1;
              dropText = " · 🏆【五域御兽大比夺魁！】赐珍稀兽诀" + V2.BEAST_BOOKS[bk].name + "＆天品洗髓丹×1！";
            }
            Sim.addItem(state, "heaven_pill", 1);
            for (const tid of ["baiyu", "xiyan", "beize", "qilei"]) Sim.addRep(state, tid, 45);
            battle.newRumor = Sim.recordWorldRumor?.(state, "五域大比会场", "震惊九州！「" + state.originName + "」连胜三轮强势夺下第 " + tr.edition + " 届五域御兽大比桂冠！");
          } else {
            tr.roundIdx += 1;
            dropText = " · 晋级【" + tr.matches[tr.roundIdx].title + "】！准备迎战下一位强敌！";
          }
          battle.returnToTournament = true;
        } else if (encounter.kind === "boss") {
          const firstBoss = !state.stats.bossDefeated;
          state.stats.bossDefeated = true;
          Sim.addItem(state, "heaven_pill", 1);
          state.gears.push("moon_bell");
          dropText = " · 夺得【天品洗髓丹】×1、【霜月灵铃】×1！";
          if (firstBoss) {
            battle.newRumor = Sim.recordWorldRumor?.(state, "青冥古秘境", "青冥古秘境烟云大开！镇坛上古傀儡被「" + state.originName + "」击破，天品洗髓丹重现人间！");
          }
        } else if (encounter.kind === "elite") {
          state.stats.elitesSlain = (state.stats.elitesSlain || 0) + 1;
          const dItem = encounter.dropItem || "thunder_sand";
          Sim.addItem(state, dItem, 2);
          Sim.addItem(state, "spirit_pill", 1);
          dropText = " · 妖王爆落「" + D.ITEMS[dItem].name + "」×2、「聚灵兽丸」×1！";
          battle.newRumor = Sim.recordWorldRumor?.(state, "九州四野", "肆虐当季的天象妖王【" + encounter.name + "】已被御兽修士讨伐伏诛，沿途商道再通！");
        } else {
          const elemDrop = { water: "cold_algae", thunder: "thunder_sand", wood: "herb_dew", earth: "rock_core" }[encounter.elem] || "fish";
          Sim.addItem(state, elemDrop, 1);
          dropText = " · 掉落「" + D.ITEMS[elemDrop].name + "」×1";
        }

        if (encounter.bonusStones) stonesGain += encounter.bonusStones;
        if (encounter.bonusItem) {
          Sim.addItem(state, encounter.bonusItem, 1);
          dropText += " · 护商重谢「" + D.ITEMS[encounter.bonusItem].name + "」×1！";
        }

        if (stance === "hunter_net") {
          stonesGain = Math.round(stonesGain * 1.2);
          expGain = Math.round(expGain * 1.2);
        }
        if (battle.diffCfg.rewardMult > 1) {
          stonesGain = Math.round(stonesGain * battle.diffCfg.rewardMult);
          qiGain = Math.round(qiGain * battle.diffCfg.rewardMult);
          dropText += " · 【险途高爆+35%】";
        }
        state.stones += stonesGain;
        state.qi += qiGain;
        if (outcome === "win") state.stats.kills += 1;

        const lvUps = [];
        for (const a of battle.allies) {
          if (a.beastRef) {
            const res = Sim.grantBeastExp(a.beastRef, expGain);
            if (res.leveled > 0) lvUps.push(a.beastRef.name + " Lv." + a.beastRef.level);
          }
        }

        // Remove defeated entity from open world map
        const idx = state.entities.findIndex((e) => e.uid === encounter.uid);
        if (idx !== -1) state.entities.splice(idx, 1);

        const head = outcome === "capture"
          ? "✦ 结契收服「" + capturedBeast.name + "」（" + capturedBeast.mark + "）入队！"
          : "✦ 斗法大胜「" + encounter.name + "」！";

        battle.summary = head + " 灵石 +" + stonesGain + "、真元 +" + qiGain + "、出战灵兽经验 +" + expGain + dropText + (lvUps.length ? " · 升级：" + lvUps.join("、") : "");
        Sim.addLog(state, battle.summary);
      } else if (outcome === "lose") {
        // Safely retreat to nearest UNLOCKED town
        const towns = D.LANDMARKS.filter((l) => l.kind === "town" && Sim.isPointUnlocked(state, l.x, l.y));
        towns.sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
        const safe = towns[0] || D.LANDMARKS[0];
        state.player.x = safe.x;
        state.player.y = safe.y + 42;
        state.player.targetX = null;
        state.player.targetY = null;
        battle.summary = "战局失利，已携灵兽退回「" + safe.name + "」休整（可喂兽升级或备符再战）。";
        Sim.addLog(state, battle.summary);
      } else {
        battle.summary = "你挥袖撤出战圈，回到大地图。";
      }

      onFinish?.(battle);
    }

    function tick(dtReal) {
      battle.animTime += dtReal;
      if (battle.shake > 0) battle.shake = Math.max(0, battle.shake - dtReal * 28);
      if (battle.skyFlash > 0) battle.skyFlash = Math.max(0, battle.skyFlash - dtReal * 1.4);
      if (battle.bannerTimer > 0) battle.bannerTimer = Math.max(0, battle.bannerTimer - dtReal);

      // Visual animations run even when paused/finished
      for (const u of [...battle.allies, ...battle.enemies]) {
        if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dtReal * 5.2);
        if (u.flash > 0) u.flash = Math.max(0, u.flash - dtReal);
      }
      for (let i = battle.projectiles.length - 1; i >= 0; i--) {
        battle.projectiles[i].p += dtReal * 4.2;
        if (battle.projectiles[i].p >= 1) battle.projectiles.splice(i, 1);
      }
      for (let i = battle.slashes.length - 1; i >= 0; i--) {
        battle.slashes[i].life -= dtReal;
        if (battle.slashes[i].life <= 0) battle.slashes.splice(i, 1);
      }
      for (let i = battle.rings.length - 1; i >= 0; i--) {
        const rg = battle.rings[i];
        rg.life -= dtReal;
        const p = 1 - Math.max(0, rg.life / rg.maxLife);
        rg.r = 14 + (rg.maxR - 14) * (1 - Math.pow(1 - p, 2.2));
        if (rg.life <= 0) battle.rings.splice(i, 1);
      }
      for (let i = battle.particles.length - 1; i >= 0; i--) {
        const pt = battle.particles[i];
        pt.nx += pt.vx * dtReal;
        pt.ny += pt.vy * dtReal;
        pt.life -= dtReal;
        if (pt.life <= 0) battle.particles.splice(i, 1);
      }
      for (let i = battle.floaters.length - 1; i >= 0; i--) {
        const f = battle.floaters[i];
        f.ny += f.vy * dtReal;
        f.life -= dtReal;
        if (f.life <= 0) battle.floaters.splice(i, 1);
      }

      if (battle.hitStop > 0) {
        battle.hitStop = Math.max(0, battle.hitStop - dtReal);
        return;
      }

      if (battle.paused || battle.finished) return;
      const dt = Math.min(0.06, dtReal) * battle.speed;

      // Cooldowns, Spirit Mana regen, Taunt, Five-Element discount & field timer
      battle.cds.guard = Math.max(0, battle.cds.guard - dt);
      battle.cds.splash = Math.max(0, battle.cds.splash - dt);
      battle.cds.talisman = Math.max(0, battle.cds.talisman - dt);
      if (battle.fiveElemDiscount > 0) battle.fiveElemDiscount = Math.max(0, battle.fiveElemDiscount - dt);
      const manaRegenMult = (battle.expModId === "mod_mana_surge" ? 1.35 : 1) * (battle.expRelics.has("rel_spirit_dew") ? 1.25 : 1);
      addMana(0.75 * manaRegenMult * dt);
      for (const a of battle.allies) {
        if (a.tauntTimer > 0) a.tauntTimer = Math.max(0, a.tauntTimer - dt);
      }
      for (const k of Object.keys(battle.skillCds)) {
        battle.skillCds[k] = Math.max(0, battle.skillCds[k] - dt);
      }
      if (battle.fieldTimer > 0) {
        battle.fieldTimer = Math.max(0, battle.fieldTimer - dt);
        if (battle.fieldTimer === 0) battle.field = "normal";
      }

      // Optional Auto-Battle tactical helper (respects Boss Mechanics & paced Mana Command casting!)
      battle.autoCmdCd = Math.max(0, (battle.autoCmdCd || 0) - dt);
      if (battle.auto) {
        const liveE = living(battle.enemies);
        const casting = liveE.find((e) => e.casting);
        const reflecting = liveE.some((e) => e.bossMech === "reflect" && e.mechState?.active);
        const infernoHot = liveE.some((e) => e.bossMech === "inferno" && (e.mechState?.stacks || 0) >= 2);
        const mistOn = liveE.some((e) => e.bossMech === "mist" && e.mechState?.active);
        if ((casting || reflecting) && battle.cds.guard <= 0) useAction("guard");
        else if (infernoHot && battle.cds.splash <= 0) useAction("splash");
        else if (battle.rage >= 100 && !reflecting) useAction("fusion");
        else if (battle.field === "normal" && battle.cds.splash <= 0 && battle.allies.some((a) => a.hp > 0 && a.elem === "thunder")) {
          useAction("splash");
        } else if (battle.autoCmdCd <= 0 && (battle.mana >= 3 || (mistOn && battle.mana >= 1))) {
          const deck = getCommandDeck();
          const safeDeck = reflecting ? deck.filter((c) => c.comboHint !== "⚠反伤") : deck;
          const best = safeDeck.find((c) => c.ready && c.comboHint && c.comboHint !== "⚠反伤") || safeDeck.find((c) => c.ready);
          if (best) {
            castBeastSkill(best.allyId, best.skillId);
            battle.autoCmdCd = 1.6;
          }
        }
      }

      // Allies ATB (accelerated by art_beast_bond haste stacks!)
      const bondSpdMult = 1 + (battle.bondHasteStacks || 0) * 0.05;
      for (let i = 0; i < battle.allies.length; i++) {
        const a = battle.allies[i];
        if (a.hp <= 0) continue;
        a.atb += 28 * a.speed * bondSpdMult * dt;
        if (a.atb >= 100) {
          a.atb -= 100;
          executeAllyAttack(a, i);
          checkEnd();
          if (battle.finished) return;
        }
      }

      // Hundred Herbs Dao Manual periodic team heal every 4s
      if (battle.manualSet.has("art_hundred_herbs")) {
        battle.herbHealTimer += dt;
        if (battle.herbHealTimer >= 4.0) {
          battle.herbHealTimer = 0;
          for (let i = 0; i < battle.allies.length; i++) {
            const a = battle.allies[i];
            if (a.hp <= 0 || a.hp >= a.maxHp) continue;
            const h = Math.max(8, Math.round(a.maxHp * 0.06));
            a.hp = Math.min(a.maxHp, a.hp + h);
            spawnFloater("ally", i, "+" + h + " 百草回春", "#a8d8b2", 0.85);
          }
        }
      }

      // Periodic Burn & Poison Status DoT Ticks (every 1.2s!)
      battle.dotTimer += dt;
      if (battle.dotTimer >= 1.2) {
        battle.dotTimer -= 1.2;
        const herbMult = battle.manualSet.has("art_hundred_herbs") ? 1.45 : 1;
        for (let i = 0; i < battle.enemies.length; i++) {
          const e = battle.enemies[i];
          if (e.hp <= 0 || !e.statuses) continue;
          if (e.statuses.burn > 0) {
            const bDmg = Math.max(8, Math.round((16 + realm.atk * 0.35) * herbMult));
            e.hp = Math.max(1, e.hp - bDmg);
            spawnFloater("enemy", i, "🔥灼 -" + bDmg, "#e88b72", 0.85);
          }
          if (e.statuses.poison > 0 && e.statuses.poisonStacks > 0) {
            const pDmg = Math.max(8, Math.round((10 + realm.atk * 0.25 + Math.min(180, e.maxHp * 0.014)) * e.statuses.poisonStacks * herbMult));
            e.hp = Math.max(1, e.hp - pDmg);
            spawnFloater("enemy", i, "☠毒 -" + pDmg, "#a8d4b4", 0.85);
          }
        }
      }

      // Earth+Wood Formation periodic regen every 4 seconds!
      if (battle.fSet.has("earth_wood")) {
        battle.woodHealTimer += dt;
        if (battle.woodHealTimer >= 4.0) {
          battle.woodHealTimer = 0;
          for (let i = 0; i < battle.allies.length; i++) {
            const a = battle.allies[i];
            if (a.hp <= 0 || a.hp >= a.maxHp) continue;
            const h = Math.max(6, Math.round(a.maxHp * 0.06));
            a.hp = Math.min(a.maxHp, a.hp + h);
            spawnFloater("ally", i, "+" + h + " 阵法回春", "#a8d8b2", 0.85);
          }
        }
      }

      if (battle.rSet.has("b_saint_vital")) {
        battle.riftHealTimer += dt;
        if (battle.riftHealTimer >= 3.0) {
          battle.riftHealTimer = 0;
          for (let i = 0; i < battle.allies.length; i++) {
            const a = battle.allies[i];
            if (a.hp <= 0 || a.hp >= a.maxHp) continue;
            a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.08));
          }
        }
      }

      // Enemies ATB, Boss Mechanic Timers & Red-Bar Cast Telegraphs (Saint Aura slows enemy ATB by 18%!)
      const enemySpeedMod = battle.fSet.has("saint_aura") ? 0.82 : 1;
      for (let i = 0; i < battle.enemies.length; i++) {
        const e = battle.enemies[i];
        if (e.hp <= 0) continue;
        // Boss Mechanic Timers!
        if (e.bossMech && e.mechState) {
          if (e.bossMech === "bubble") {
            if (e.mechState.active) {
              e.mechState.healTick += dt;
              if (e.mechState.healTick >= 2.2) {
                e.mechState.healTick = 0;
                const hB = Math.max(12, Math.round(e.maxHp * 0.03));
                e.hp = Math.min(e.maxHp, e.hp + hB);
                spawnFloater("enemy", i, "🫧水泡回血 +" + hB, "#9bc8d6", 0.9);
              }
            } else if (e.mechState.phaseTriggered) {
              e.mechState.cd -= dt;
              if (e.mechState.cd <= 0) {
                e.mechState.active = true;
                e.mechState.healTick = 0;
                e.mechState.cd = Math.round(14 * battle.diffCfg.mechCdMult);
                spawnRing("enemy", i, "#9bc8d6", 82);
                setBanner("🫧「" + e.name + "」再次展开【沧浪护盾泡】！快用⚡雷招击破！", 2.2);
              }
            }
          } else if (e.bossMech === "mist") {
            if (e.mechState.active) {
              e.mechState.timer -= dt;
              if (e.mechState.timer <= 0) {
                e.mechState.active = false;
                e.mechState.cd = Math.round(14 * battle.diffCfg.mechCdMult);
              }
            } else if (e.mechState.phaseTriggered) {
              e.mechState.cd -= dt;
              if (e.mechState.cd <= 0) {
                e.mechState.active = true;
                e.mechState.timer = 6.0;
                spawnRing("enemy", i, "#a8d4b4", 82);
                setBanner("🌫「" + e.name + "」再起【玄雾幻影】！用手动绝技[Q~Y]驱散！", 2.2);
              }
            }
          } else if (e.bossMech === "reflect" && e.mechState.active) {
            e.mechState.timer -= dt;
            if (e.mechState.timer <= 0) {
              e.mechState.active = false;
              setBanner("✦「" + e.name + "」紫霄反伤剑阵散去！立刻全军反攻！", 1.8);
            }
          } else if (e.bossMech === "element_shift") {
            e.mechState.timer -= dt;
            if (e.mechState.timer <= 0) {
              const nextIdx = (FIVE_ELEM_ORDER.indexOf(e.mechState.elem) + 1) % FIVE_ELEM_ORDER.length;
              e.mechState.elem = FIVE_ELEM_ORDER[nextIdx];
              e.mechState.timer = Math.round(11 * battle.diffCfg.mechCdMult);
              const wk = FIVE_ELEM_COUNTER[e.mechState.elem];
              spawnRing("enemy", i, ELEM_COLOR[e.mechState.elem] || "#f5e39e", 88);
              setBanner("🌀【太古五行轮转】切换至「" + FIVE_ELEM_NAME[e.mechState.elem] + "枢」→ 弱【" + FIVE_ELEM_NAME[wk] + "系】！", 2.5);
              pushLog("🌀 「" + e.name + "」切换五行灵枢至【" + FIVE_ELEM_NAME[e.mechState.elem] + "】，当前弱点为【" + FIVE_ELEM_NAME[wk] + "系】！");
            }
          }
        }
        if (e.statuses) {
          for (const sk of ["wet", "shock", "burn", "poison", "freeze"]) {
            if (e.statuses[sk] > 0) e.statuses[sk] = Math.max(0, e.statuses[sk] - dt);
          }
          if (e.statuses.poison <= 0) e.statuses.poisonStacks = 0;
        }
        if (e.brokenTimer > 0) {
          e.brokenTimer = Math.max(0, e.brokenTimer - dt);
          if (e.brokenTimer === 0 && e.maxArmor) e.armor = e.maxArmor;
        }
        if (e.stun > 0 || (e.statuses && e.statuses.freeze > 0)) {
          if (e.stun > 0) e.stun = Math.max(0, e.stun - dt);
          continue;
        }
        if (e.casting) {
          e.casting.progress += dt * enemySpeedMod;
          if (e.casting.progress >= e.casting.duration) {
            e.casting = null;
            executeEnemyAttack(e, i, true);
            checkEnd();
            if (battle.finished) return;
          }
          continue;
        }
        e.atb += 25 * e.speed * enemySpeedMod * dt;
        if (e.atb >= 100) {
          e.atb -= 100;
          e.turnCount += 1;
          const heavyInterval = e.isBoss ? 2 : 3;
          if (e.turnCount % heavyInterval === 0) {
            e.casting = { name: e.heavyName, progress: 0, duration: 2.7 };
            setBanner("⚠ " + e.name + " 正在蓄力「" + e.heavyName + "」！快按 [1 破招护盾] 打断！", 2.5);
            window.WorldAudio?.play("alert");
            pushLog("⚠ 警告：" + e.name + " 红条蓄力「" + e.heavyName + "」，点击[1 破招护盾]可当场打断！");
          } else {
            executeEnemyAttack(e, i, false);
            checkEnd();
            if (battle.finished) return;
          }
        }
      }
    }

    function render(ctx, w, h) {
      ctx.save();
      if (battle.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * battle.shake, (Math.random() - 0.5) * battle.shake);
      }

      // Monochrome Ink Arena Backdrop (Special Golden-Black Storm Sky for Saint Tribulation!)
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.65);
      if (battle.isTribulation) {
        bg.addColorStop(0, "#292316");
        bg.addColorStop(0.55, "#161412");
        bg.addColorStop(1, "#090808");
      } else if (battle.field === "wet") {
        bg.addColorStop(0, "#1d2729");
        bg.addColorStop(1, "#0f1314");
      } else if (battle.field === "thunder") {
        bg.addColorStop(0, "#24241c");
        bg.addColorStop(1, "#10110f");
      } else {
        bg.addColorStop(0, "#20221f");
        bg.addColorStop(1, "#0f110f");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Crackling Nine-Heavens Tribulation Lightning Pillars
      if (battle.isTribulation) {
        const tribE = battle.enemies[0];
        const ph = tribE?.tribPhase || 1;
        ctx.save();
        ctx.strokeStyle = `rgba(245, 224, 152, ${0.18 + Math.abs(Math.sin(battle.animTime * (5 + ph * 3))) * 0.28})`;
        ctx.lineWidth = 1.6 + ph * 0.4;
        for (let b = 0; b < ph + 1; b++) {
          const lx = w * (0.2 + b * 0.22) + Math.sin(battle.animTime * 4 + b) * 18;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx - 14, h * 0.25);
          ctx.lineTo(lx + 16, h * 0.48);
          ctx.lineTo(lx - 8, h * 0.72);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Ink Arena Floor Ellipse & Divider
      ctx.strokeStyle = "rgba(243, 239, 230, 0.14)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.62, w * 0.4, h * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Field weather effects
      if (battle.field === "wet") {
        ctx.strokeStyle = "rgba(155, 200, 214, 0.25)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 26; i++) {
          const rx = ((i * 97 + battle.animTime * 90) % w);
          const ry = ((i * 53 + battle.animTime * 280) % h);
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16); ctx.stroke();
        }
        // Subtle water ripple rings across the ink arena floor
        for (let k = 0; k < 3; k++) {
          const ph = (battle.animTime * 0.55 + k * 0.33) % 1;
          ctx.strokeStyle = `rgba(155, 200, 214, ${(1 - ph) * 0.24})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(w * (0.28 + k * 0.22), h * (0.58 + (k % 2) * 0.08), 10 + ph * 46, 4 + ph * 16, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (battle.field === "thunder") {
        ctx.strokeStyle = `rgba(235, 230, 184, ${0.14 + Math.sin(battle.animTime * 14) * 0.08})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w * 0.15, h * 0.12);
        ctx.lineTo(w * 0.35, h * 0.22);
        ctx.lineTo(w * 0.5, h * 0.14);
        ctx.lineTo(w * 0.72, h * 0.24);
        ctx.stroke();
        // Crackling ground sparks
        for (let k = 0; k < 2; k++) {
          const sx = w * (0.3 + k * 0.4) + Math.sin(battle.animTime * 11 + k) * 30;
          const sy = h * 0.66;
          ctx.strokeStyle = `rgba(235, 230, 184, ${0.18 + Math.abs(Math.sin(battle.animTime * 18 + k)) * 0.2})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - 18, sy); ctx.lineTo(sx - 4, sy - 8); ctx.lineTo(sx + 6, sy + 5); ctx.lineTo(sx + 18, sy - 4);
          ctx.stroke();
        }
      }

      // Field badge + Active Formations + Momentum top center
      const tribPhaseNames = ["", "一重风火劫", "二重紫霄劫", "三重混沌圣劫"];
      const fieldLabel = battle.isTribulation
        ? "⚡ 九霄登圣天劫 · 【" + (tribPhaseNames[battle.enemies[0]?.tribPhase || 1]) + "】（为「" + encounter.beastName + "」护法登圣！）"
        : battle.field === "wet"
          ? "💧 水润全场（雷招触发 " + (battle.fSet.has("water_thunder") ? "1.65×" : "1.45×") + " 感电暴击！）"
          : battle.field === "thunder"
            ? "⚡ 雷云压阵（雷系威力大幅提升！）"
            : "晴明战圈 · 点击敌方可切换【集火】";
      ctx.font = "600 13px 'Noto Serif SC', serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(243, 239, 230, 0.82)";
      ctx.fillText(fieldLabel, w * 0.5, 24);

      const subParts = [];
      if (battle.formations.length) subParts.push("阵法：" + battle.formations.map((f) => f.name).join(" "));
      if (battle.momentum > 0) subParts.push("🔥 破势增伤 +" + (battle.momentum * 5) + "%");
      if (battle.fiveElemDiscount > 0) subParts.push("🌀 五行减费 -1灵力");
      if (battle.expModId && V2?.EXPEDITION_MODS) {
        const md = V2.EXPEDITION_MODS.find((m) => m.id === battle.expModId);
        if (md) subParts.push("灵象：" + md.name);
      }
      if (subParts.length) {
        ctx.font = "600 11px 'Noto Serif SC', serif";
        ctx.fillStyle = "#e9d9a4";
        ctx.fillText(subParts.join("  |  "), w * 0.5, 42);
      }

      // Draw Subtle Dashed Enemy Intent Targeting Arcs BEFORE combatants so players read aggro instantly!
      const activeTaunter = living(battle.allies).find((a) => (a.tauntTimer || 0) > 0);
      for (let i = 0; i < battle.enemies.length; i++) {
        const e = battle.enemies[i];
        if (e.hp <= 0 || !e.intent || e.intent.kind === "aoe_inferno") continue;
        const tgt = activeTaunter || battle.allies.find((a) => a.id === e.intent.targetId && a.hp > 0);
        if (!tgt) continue;
        const tIdx = battle.allies.indexOf(tgt);
        const p0 = unitPos("enemy", i, battle.enemies.length, w, h);
        const p1 = unitPos("ally", tIdx, battle.allies.length, w, h);
        ctx.save();
        ctx.strokeStyle = activeTaunter ? "rgba(242, 220, 152, 0.42)" : e.casting ? "rgba(235, 104, 92, 0.55)" : "rgba(224, 158, 146, 0.28)";
        ctx.lineWidth = e.casting ? 2.1 : 1.4;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -battle.animTime * 28;
        ctx.beginPath();
        ctx.moveTo(p0.x - 28, p0.y);
        ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, Math.min(p0.y, p1.y) - 26, p1.x + 26, p1.y);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Allies (Left)
      for (let i = 0; i < battle.allies.length; i++) {
        const a = battle.allies[i];
        const pos = unitPos("ally", i, battle.allies.length, w, h);
        drawCombatant(ctx, a, pos.x + a.lunge * 48, pos.y, "ally", i);
      }

      // Draw Enemies (Right)
      for (let i = 0; i < battle.enemies.length; i++) {
        const e = battle.enemies[i];
        const pos = unitPos("enemy", i, battle.enemies.length, w, h);
        drawCombatant(ctx, e, pos.x - e.lunge * 48, pos.y, "enemy", i + 4);
      }

      // Expanding Shockwave Rings
      for (const rg of battle.rings) {
        const alpha = Math.max(0, rg.life / rg.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2.6 * alpha + 0.8;
        ctx.beginPath();
        ctx.arc(rg.nx * w, rg.ny * h, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sweeping Ink-Brush Slash Arcs
      for (const sl of battle.slashes) {
        const p = 1 - Math.max(0, sl.life / sl.maxLife);
        const alpha = Math.sin(p * Math.PI);
        const col = ELEM_COLOR[sl.elem] || "#f3efe6";
        ctx.save();
        ctx.translate(sl.nx * w, sl.ny * h);
        ctx.rotate(sl.angle);
        ctx.globalAlpha = alpha * 0.92;
        const rad = sl.heavy ? 48 : 34;
        const startA = -1.15 + p * 0.55;
        const endA = startA + (sl.heavy ? 1.75 : 1.35);
        ctx.strokeStyle = col;
        ctx.lineWidth = (sl.heavy ? 6.5 : 4.2) * (1 - p * 0.45);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, rad, startA, endA);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = sl.heavy ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, rad - 2, startA + 0.15, endA - 0.15);
        ctx.stroke();
        ctx.restore();
      }

      // Projectiles
      for (const pr of battle.projectiles) {
        const x = (pr.x0 + (pr.x1 - pr.x0) * pr.p) * w;
        const y = (pr.y0 + (pr.y1 - pr.y0) * pr.p) * h;
        const col = ELEM_COLOR[pr.elem] || "#f3efe6";
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = pr.heavy ? 4 : 2.5;
        if (pr.elem === "thunder") {
          ctx.beginPath();
          ctx.moveTo(pr.x0 * w, pr.y0 * h);
          ctx.lineTo(x - 12, y - 14);
          ctx.lineTo(x + 8, y + 10);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, pr.heavy ? 11 : 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Particles
      for (const pt of battle.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 1.4));
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.nx * w, pt.ny * h, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating damage / crit numbers
      for (const f of battle.floaters) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.45));
        ctx.font = `700 ${Math.round(18 * f.scale)}px 'Noto Serif SC', serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#0b0d0b";
        ctx.fillText(f.text, f.nx * w + 1.5, f.ny * h + 1.5);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.nx * w, f.ny * h);
        ctx.restore();
      }

      // Top Alert Banner (compact pill positioned cleanly above all combatants at y=48..72!)
      if (battle.bannerTimer > 0 && battle.banner) {
        ctx.save();
        const bw = Math.min(w - 40, 520);
        ctx.fillStyle = battle.banner.includes("⚠") ? "rgba(88, 22, 18, 0.92)" : "rgba(18, 21, 18, 0.9)";
        ctx.strokeStyle = battle.banner.includes("⚠") ? "#e8786d" : "rgba(243, 239, 230, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(w * 0.5 - bw * 0.5, 48, bw, 24, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f7f3ea";
        ctx.font = "600 12px 'Noto Serif SC', serif";
        ctx.textAlign = "center";
        ctx.fillText(battle.banner, w * 0.5, 64);
        ctx.restore();
      }

      // Golden-White Sky Lightning Flash overlay on Tribulation Phase Shifts
      if (battle.skyFlash > 0.02) {
        ctx.fillStyle = `rgba(248, 238, 198, ${battle.skyFlash * 0.45})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    function drawCombatant(g, u, x, y, side, seed = 0) {
      g.save();
      const dead = u.hp <= 0;
      const bob = dead ? 0 : Math.sin(battle.animTime * 2.8 + seed * 1.4) * 2.4;
      g.translate(x, y);
      if (dead) g.globalAlpha = 0.28;

      const r = u.isBoss ? 34 : (u.tier >= 10 ? 29 : 25);
      const elemCol = u.tier >= 10 ? "#f2dc98" : (ELEM_COLOR[u.elem] || "#f3efe6");

      // Ground elliptical ink shadow (stays anchored while unit breathes!)
      if (!dead) {
        g.fillStyle = "rgba(0, 0, 0, 0.44)";
        g.beginPath();
        g.ellipse(0, r + 5, r * 0.84, 6, 0, 0, Math.PI * 2);
        g.fill();
      }

      g.save();
      g.translate(0, bob);
      if (u.lunge > 0.02) {
        const tilt = (side === "ally" ? 1 : -1) * u.lunge * 0.14;
        g.rotate(tilt);
        const sc = 1 + u.lunge * 0.08;
        g.scale(sc, sc);
      }

      // Saint Tier Rotating Golden-Ink Halo!
      if (u.tier >= 10 && !dead) {
        g.save();
        g.rotate(battle.animTime * 1.1);
        g.strokeStyle = "rgba(242, 220, 152, 0.85)";
        g.lineWidth = 2.2;
        g.setLineDash([8, 6]);
        g.beginPath(); g.arc(0, 0, r + 11, 0, Math.PI * 2); g.stroke();
        g.restore();
        const sg = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r + 18);
        sg.addColorStop(0, "rgba(242, 220, 152, 0.25)");
        sg.addColorStop(1, "rgba(242, 220, 152, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(0, 0, r + 18, 0, Math.PI * 2); g.fill();
      } else if (u.tier >= 7 && !dead) {
        g.strokeStyle = "rgba(235, 224, 182, 0.45)";
        g.lineWidth = 1.6;
        g.beginPath(); g.arc(0, 0, r + 8, 0, Math.PI * 2); g.stroke();
      }

      // Red Casting Warning Ring!
      if (u.casting && !dead) {
        const pulse = r + 10 + Math.sin(battle.animTime * 16) * 4;
        g.strokeStyle = "#e86458";
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, pulse, 0, Math.PI * 2); g.stroke();
      }

      // Shield Ring & Frontline Taunt Ring (护主嘲讽!)
      if (u.shield > 0 && !dead) {
        g.strokeStyle = "rgba(210, 190, 150, 0.85)";
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(0, 0, r + 5, 0, Math.PI * 2); g.stroke();
      }
      if (side === "ally" && (u.tauntTimer || 0) > 0 && !dead) {
        g.save();
        g.strokeStyle = "#f2dc98";
        g.lineWidth = 2.8;
        g.setLineDash([5, 4]);
        g.rotate(-battle.animTime * 1.4);
        g.beginPath(); g.arc(0, 0, r + 10, 0, Math.PI * 2); g.stroke();
        g.restore();
      }

      // Boss Signature Mechanic Visual Auras!
      if (side === "enemy" && !dead && u.bossMech && u.mechState) {
        if (u.bossMech === "bubble" && u.mechState.active) {
          g.fillStyle = "rgba(155, 200, 214, 0.22)";
          g.strokeStyle = "#9bc8d6";
          g.lineWidth = 2.6;
          g.beginPath(); g.arc(0, 0, r + 11 + Math.sin(battle.animTime * 5) * 2, 0, Math.PI * 2); g.fill(); g.stroke();
        } else if (u.bossMech === "mist" && u.mechState.active) {
          g.fillStyle = "rgba(168, 212, 180, 0.22)";
          g.strokeStyle = "rgba(168, 212, 180, 0.85)";
          g.lineWidth = 2.2;
          g.setLineDash([7, 5]);
          g.beginPath(); g.arc(0, 0, r + 12, 0, Math.PI * 2); g.fill(); g.stroke();
          g.setLineDash([]);
        } else if (u.bossMech === "reflect" && u.mechState.active) {
          g.save();
          g.rotate(battle.animTime * 3.2);
          g.strokeStyle = "#eb584c";
          g.lineWidth = 3;
          g.setLineDash([10, 5]);
          g.beginPath(); g.arc(0, 0, r + 13, 0, Math.PI * 2); g.stroke();
          g.restore();
        } else if (u.bossMech === "element_shift" && u.mechState.elem) {
          g.save();
          g.rotate(battle.animTime * 1.2);
          g.strokeStyle = ELEM_COLOR[u.mechState.elem] || "#f5e39e";
          g.lineWidth = 2.6;
          g.setLineDash([12, 6]);
          g.beginPath(); g.arc(0, 0, r + 10, 0, Math.PI * 2); g.stroke();
          g.restore();
        }
      }

      // Focus Target Crosshair Brackets on multi-enemy fights!
      if (side === "enemy" && !dead && battle.enemies.length > 1 && u.id === battle.focusEnemyId) {
        const cr = r + 14;
        g.strokeStyle = "#f2dc98";
        g.lineWidth = 2;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.beginPath();
          g.moveTo(sx * cr, sy * (cr - 8));
          g.lineTo(sx * cr, sy * cr);
          g.lineTo(sx * (cr - 8), sy * cr);
          g.stroke();
        }
        g.font = "700 10px 'Noto Serif SC', serif";
        g.fillStyle = "#f2dc98";
        g.textAlign = "left";
        g.fillText("🎯集火", cr + 5, 4);
      }

      // Circular Ink Portrait Token (shows real monochrome beast art if available, else calligraphic seal!)
      const artImg = u.art ? getPortraitImg(u.art) : null;
      const borderCol = side === "ally" ? elemCol : u.casting ? "#e86458" : "rgba(224, 158, 146, 0.88)";

      g.fillStyle = u.tier >= 10 ? "#242014" : side === "ally" ? "#191c1a" : "#221716";
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();

      if (artImg) {
        g.save();
        g.beginPath();
        g.arc(0, 0, r - 1.5, 0, Math.PI * 2);
        g.clip();
        // Smart focal-point cover-crop so right-leaning ink scrolls frame the beast head/body squarely!
        const iw = artImg.naturalWidth;
        const ih = artImg.naturalHeight;
        const size = r * 2;
        const scale = Math.max(size / iw, size / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const fx = (window.WorldArtFocus && window.WorldArtFocus[u.art] !== undefined) ? window.WorldArtFocus[u.art] : 0.5;
        const dx = Math.max(r - dw, Math.min(-r, -dw * fx));
        const dy = -dh * 0.5;
        g.drawImage(artImg, dx, dy, dw, dh);
        // Subtle dark ink inner vignette so portrait blends cleanly into the frame
        const vig = g.createRadialGradient(0, 0, r * 0.52, 0, 0, r);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(12,14,13,0.58)");
        g.fillStyle = vig;
        g.fillRect(-r, -r, size, size);
        // Crisp white-gold hit flash over portrait
        if (u.flash > 0) {
          g.fillStyle = `rgba(255, 250, 236, ${Math.min(0.82, u.flash * 3.4)})`;
          g.fillRect(-r, -r, size, size);
        }
        g.restore();
      } else {
        if (u.flash > 0) {
          g.fillStyle = "#ffffff";
          g.beginPath();
          g.arc(0, 0, r, 0, Math.PI * 2);
          g.fill();
        }
        // Subtle inner seal ring for non-portrait tokens (Cultivator / NPC / Bandit / Golem)
        g.strokeStyle = "rgba(243, 239, 230, 0.22)";
        g.lineWidth = 1;
        g.beginPath();
        g.arc(0, 0, r - 4.5, 0, Math.PI * 2);
        g.stroke();

        g.fillStyle = u.flash > 0 ? "#111" : u.tier >= 10 ? "#f7e7b4" : "#f3efe6";
        g.font = `700 ${u.isBoss ? 22 : 16}px 'Noto Serif SC', serif`;
        g.textAlign = "center";
        const glyph = u.isPlayer ? "道" : u.isNpcAlly ? "侠" : u.tier >= 10 ? "圣" : u.name.replace("野生", "").replace("★异种·", "").slice(-1);
        g.fillText(glyph, 0, 6);
      }

      // Outer ink frame ring
      g.strokeStyle = borderCol;
      g.lineWidth = u.tier >= 10 ? 3 : 2.4;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();

      g.restore(); // end bob + lunge transform so nameplates & HP bars stay crisp and steady!

      // Name, Tier Badge & Level (plus Frontline Taunt Badge!)
      g.font = "600 12px 'Noto Serif SC', serif";
      g.textAlign = "center";
      g.fillStyle = u.tier >= 10 ? "#f2dc98" : "#f3efe6";
      const tierTag = u.tierShort ? "[" + (u.tier >= 10 ? "✦" : "") + u.tierShort + "] " : "";
      const tauntTag = (side === "ally" && (u.tauntTimer || 0) > 0 && !dead) ? "🛡护主 " : "";
      const tag = tauntTag + tierTag + u.name + (u.level ? " Lv." + u.level : "") + (u.shield > 0 ? " [盾" + u.shield + "]" : "");
      g.fillText(tag, 0, -r - 10);

      // Enemy Intent Preview & Active Boss Mechanic Pill right above Enemy Nameplate!
      if (side === "enemy" && !dead) {
        let topPill = null;
        if (u.bossMech === "bubble" && u.mechState?.active) topPill = { t: "🫧护盾泡 · 弱⚡雷", c: "#9bc8d6" };
        else if (u.bossMech === "reflect" && u.mechState?.active) topPill = { t: "⚔剑阵反伤 " + u.mechState.timer.toFixed(1) + "s · 停攻/破阵", c: "#ff8c82" };
        else if (u.bossMech === "mist" && u.mechState?.active) topPill = { t: "🌫玄雾闪避 · 用指令牌破", c: "#a8d4b4" };
        else if (u.bossMech === "inferno" && (u.mechState?.stacks || 0) > 0) topPill = { t: "🔥炽沙×" + u.mechState.stacks + "/3 · 弱💧水", c: "#f2a47e" };
        else if (u.bossMech === "element_shift" && u.mechState?.elem) {
          const wk = FIVE_ELEM_COUNTER[u.mechState.elem];
          topPill = { t: "🌀" + FIVE_ELEM_NAME[u.mechState.elem] + "枢 · 弱" + FIVE_ELEM_NAME[wk] + " (" + Math.ceil(u.mechState.timer) + "s)", c: ELEM_COLOR[wk] || "#f5e39e" };
        } else if (u.intent && !u.casting) {
          topPill = { t: u.intent.label, c: u.intent.kind === "heavy" || u.intent.kind === "aoe_inferno" ? "#f2b880" : "#d9d4c7" };
        }
        if (topPill) {
          g.font = "600 10px 'Noto Serif SC', sans-serif";
          const tw = g.measureText(topPill.t).width + 12;
          g.fillStyle = "rgba(12, 15, 14, 0.85)";
          g.strokeStyle = topPill.c;
          g.lineWidth = 1;
          g.beginPath();
          g.roundRect(-tw * 0.5, -r - 40, tw, 17, 4);
          g.fill(); g.stroke();
          g.fillStyle = topPill.c;
          g.fillText(topPill.t, 0, -r - 28);
        }
      }

      // HP Bar
      const bw = 100;
      const bx = -bw * 0.5;
      const by = r + 8;
      g.fillStyle = "rgba(0,0,0,0.65)";
      g.fillRect(bx, by, bw, 7);
      const hpRatio = Math.max(0, u.hp / Math.max(1, u.maxHp));
      g.fillStyle = side === "ally" ? "#d9d4c7" : (hpRatio <= 0.45 && u.capturable ? "#9ed2ad" : "#cf746a");
      g.fillRect(bx, by, bw * hpRatio, 7);
      g.strokeStyle = "rgba(243, 239, 230, 0.35)";
      g.lineWidth = 1;
      g.strokeRect(bx, by, bw, 7);

      // HP numbers
      g.font = "500 10px monospace";
      g.fillStyle = "#f3efe6";
      g.fillText(Math.ceil(u.hp) + "/" + u.maxHp, 0, by + 18);

      // ATB Charge Bar (or Red Cast Warning Bar!)
      const ay = by + 22;
      g.fillStyle = "rgba(0,0,0,0.65)";
      g.fillRect(bx, ay, bw, 5);
      if (u.casting) {
        const cp = Math.min(1, u.casting.progress / u.casting.duration);
        g.fillStyle = "#eb584c";
        g.fillRect(bx, ay, bw * cp, 5);
        g.font = "700 11px 'Noto Serif SC', serif";
        g.fillStyle = "#ff9d94";
        g.fillText("⚠ 蓄力:" + u.casting.name, 0, ay + 18);
      } else if (u.stun > 0) {
        g.fillStyle = "#e8dc9c";
        g.fillRect(bx, ay, bw * 0.4, 5);
        g.font = "600 10px 'Noto Serif SC', serif";
        g.fillStyle = "#e8dc9c";
        g.fillText("✦ 破招眩晕中", 0, ay + 16);
      } else {
        g.fillStyle = "rgba(235, 230, 214, 0.72)";
        g.fillRect(bx, ay, bw * Math.min(1, u.atb / 100), 5);
      }

      // Breakable Enemy Armor Pips & Visible Elemental Status Ailment Pills!
      let extraY = ay + (u.casting || u.stun > 0 ? 28 : 16);
      if (side === "enemy" && !dead && u.maxArmor) {
        if (u.brokenTimer > 0) {
          g.font = "700 11px 'Noto Serif SC', serif";
          g.fillStyle = "#f5e39e";
          g.textAlign = "center";
          g.fillText("✦ 破甲虚弱 (" + u.brokenTimer.toFixed(1) + "s)", 0, extraY + 4);
        } else {
          const pipW = 12;
          const totalW = u.maxArmor * (pipW + 4) - 4;
          let px = -totalW * 0.5;
          for (let k = 0; k < u.maxArmor; k++) {
            g.fillStyle = k < u.armor ? "#d8c494" : "rgba(255,255,255,0.14)";
            g.strokeStyle = "rgba(243, 239, 230, 0.45)";
            g.lineWidth = 1;
            g.fillRect(px, extraY - 5, pipW, 7);
            g.strokeRect(px, extraY - 5, pipW, 7);
            px += pipW + 4;
          }
        }
        extraY += 16;
      }

      if (side === "enemy" && !dead && u.statuses) {
        const pills = [];
        if (u.statuses.freeze > 0) pills.push({ t: "❄冰封", c: "#9bc8d6" });
        if (u.statuses.wet > 0) pills.push({ t: "💧潮湿", c: "#9bc8d6" });
        if (u.statuses.shock > 0) pills.push({ t: "⚡感电", c: "#ebe6b8" });
        if (u.statuses.burn > 0) pills.push({ t: "🔥灼烧", c: "#e2786c" });
        if (u.statuses.poison > 0 && u.statuses.poisonStacks > 0) pills.push({ t: "☠毒×" + u.statuses.poisonStacks, c: "#a8d4b4" });
        if (pills.length) {
          g.font = "600 10px 'Noto Serif SC', sans-serif";
          g.textAlign = "center";
          const line = pills.map((p) => p.t).join(" ");
          const tw = g.measureText(line).width + 12;
          g.fillStyle = "rgba(12, 15, 14, 0.82)";
          g.strokeStyle = pills[0].c;
          g.lineWidth = 1;
          g.beginPath();
          g.roundRect(-tw * 0.5, extraY - 8, tw, 16, 4);
          g.fill(); g.stroke();
          g.fillStyle = pills[0].c;
          g.fillText(line, 0, extraY + 3.5);
        }
      }

      g.restore();
    }

    function getHudSnapshot() {
      const capturable = living(battle.enemies).find((e) => e.capturable);
      const anyCasting = living(battle.enemies).some((e) => !!e.casting);
      return {
        paused: battle.paused,
        speed: battle.speed,
        auto: battle.auto,
        finished: battle.finished,
        outcome: battle.outcome,
        summary: battle.summary,
        field: battle.field,
        rage: Math.floor(battle.rage),
        mana: Math.floor(battle.mana),
        maxMana: battle.maxMana,
        commandDeck: getCommandDeck(),
        cds: { ...battle.cds },
        anyCasting,
        capturable: !!capturable,
        capturePct: capturable ? Math.round(captureChance() * 100) : 0,
        thunderCount: state.items.thunder_talisman || 0,
        frostCount: state.items.frost_net || 0,
        waterCount: state.items.water_skin || 0,
        sealCount: state.items.capture_seal || 0,
        logs: battle.logs.slice(0, 4)
      };
    }

    return {
      battle,
      tick,
      render,
      useAction,
      castBeastSkill,
      getCommandDeck,
      selectEnemyAt,
      flee,
      togglePause: () => { battle.paused = !battle.paused; },
      toggleSpeed: () => { battle.speed = battle.speed === 1 ? 2 : 1; },
      toggleAuto: () => { battle.auto = !battle.auto; },
      getHudSnapshot,
      isFinished: () => battle.finished
    };
  }

  window.WorldBattle = { create };
})();
