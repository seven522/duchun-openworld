(() => {
'use strict';


const $ = id => document.getElementById('cb-'+id);

const W = 1120, H = 680, TAU = Math.PI * 2;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
const offset = (p,a,d) => ({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
const turn = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));


const D = window.GzrData;
const portrait = name => D.ART + '/portraits_cutout/portrait_' + name + '.png';
const unit = name => D.ART + '/battle_units/unit_' + name + '_full_v01.png';
const art = {
  fang: portrait('fangyuan_v01'),
  blood: portrait('fangyuan_blood_battle_v01'),
  frost: portrait('bai_ningbing_frost_fury_v01'),
  table: D.ART + '/ui/ui_tabletop_ebony_v01.png'
};
const overrides = {
  gao_wan: { img: portrait('gao_wan_v01'), phase: '半血怒势', line: '再接我三招！' },
  hunter_wanger: { adds: 2, beast: '野猪' },
  jia_jinsheng: { img: portrait('jia_jinsheng_v02'), phase: '商玉反震', line: '这笔账，得换个算法了。' },
  jade_monkey_king: { img: unit('jade_monkey_king'), adds: 2, beast: '小石猴', minionArt: D.ENEMIES.stone_monkey_pack.img },
  xiong_jiang: { adds: 3, beast: '电狼', minionArt: D.ENEMIES.wolf_pack.img },
  stone_monkey_pack: { waves: [5, 6], beast: '玉眼石猴' },
  wolf_pack: { waves: [6, 7], beast: '豪电狼' },
  wolf_king: { type: 'king', img: unit('wolf_king'), phase: '狂雷突进', line: '雷冠怒啸，电走八荒。', waves: [5], beast: '豪电狼', minionArt: D.ENEMIES.wolf_pack.img },
  wild_chainsaw: { img: unit('chainsaw_centipede') },
  bai_ningbing_mid: { img: portrait('bai_ningbing_v01'), phase: '北冥螺旋冰幕', line: '有点意思，再来！' },
  tie_ruonan: { img: portrait('tie_ruonan_v01'), phase: '铁血合围', line: '玄铁成阵，你还能往何处遁？' },
  first_gen_guyue: { img: portrait('first_gen_guyue_v01'), phase: '血海风暴', line: '这一湖血，皆为老夫所用！' },
  bai_ningbing: { img: portrait('bai_ningbing_v01'), phase: '北冥螺旋冰幕', line: '让我看看你能撑过几息！' }
};
const forms = {
  unarmed: {kind:'fist', damage:38, rate:.43, cost:5, color:'#a38a6e', r:32},
  moonlight: {kind:'moon', damage:46, rate:.35, cost:6, color:'#86c8c3', r:16},
  moon_blade: {kind:'moon', damage:67, rate:.36, cost:7, color:'#a6ddcf', r:28, pierce:true},
  blood_moon: {kind:'blood', damage:72, rate:.38, cost:7, color:'#b33b2e', r:23},
  chainsaw: {kind:'saw', damage:41, rate:.25, cost:5, color:'#d3b379', r:25, pierce:true},
  poison: {kind:'moon', damage:58, rate:.34, cost:6, color:'#87a673', r:19},
  boar: {kind:'fist', damage:65, rate:.44, cost:7, color:'#d3b379', r:45}
};
const images = Object.create(null), sceneryArt = Object.create(null);
function loadImage(src) {
  if (!src || Object.hasOwn(images,src)) return;
  images[src] = null;
  const image = new Image();
  image.onload = () => { images[src] = image; };
  image.src = src;
}
function configure(G) {
  const ids = [...new Set((G.equippedGu || []).map(id => D.LEGACY_GU_MAP[id] || id)
    .filter(id => Object.hasOwn(D.GU_DB,id)))].slice(0,5);
  const has = id => ids.includes(id);
  const bagIds = new Set([...ids, ...(G.guBag || []).map(id => D.LEGACY_GU_MAP[id] || id)]);
  const hasPassive = id => bagIds.has(id) || (id === 'heavenly_lotus' && Boolean(G.flags?.has_heavenly_lotus || G.flags?.got_heavenly_lotus));
  const boars = Number(has('white_boar')) + Number(has('black_boar'));
  const moon = ['blood_moon','moon_blade','moonlight'].find(has);
  const main = moon === 'blood_moon' ? moon : has('chainsaw') ? 'chainsaw' : moon;
  const poisonMain = !main && !boars && ['love_parting','shadow_wound','hairy_zombie','stealth_scales'].find(has);
  const form = forms[main || (boars ? 'boar' : poisonMain ? 'poison' : 'unarmed')];
  const shieldGu = ['canopy','white_jade','jade_skin'].find(has);
  const poisonGu = ['love_parting','shadow_wound'].find(has);
  const rank = D.RANKS[G.rank] || D.RANKS[1];
  const stage = D.resolveWallStage(G.wall || 0);
  const apt = D.APTITUDES[G.apt] || D.APTITUDES.C;
  const origin = D.ORIGINS.find(o => o.id === G.originId);
  const hunger = clamp(Math.trunc(G.hungerDays || Number(Boolean(G.guHungry))),0,3);
  const power = (1+(rank.rank-1)*.19)*stage.dmgM*(apt.dmgBonus||1)*
    (origin?.bonus.dmgMult||1)*(1+(G.guFeedBonus||0)+(G.flags?.boar_strength_mark ? 0.05 : 0))*[1,.88,.76,.65][hunger];
  const mastery = id => D.resolveGuMasteryStage(G.guMastery?.[id] || 0).bonus;
  const attackGu = main || (has('white_boar') ? 'white_boar' : has('black_boar') ? 'black_boar' : poisonMain || null);
  const damage = form.damage*power*(1+mastery(attackGu))*(has('four_liquor')?1.12:1)*
    (G.guInjured?.[attackGu]>0?.8:1);
  const dashMode = has('thunder_wings')?'雷翼疾闪':has('stealth_scales')?'隐鳞潜步':boars?'蛮猪撞阵':'青茅身法步';
  const ultMode = has('blood_skull')?'skull':form.kind==='blood'||poisonGu?'blood':boars||has('bear_strength')||form.kind==='saw'?'force':'moon';
  return {...form, synergies:describeSynergies(ids), ids, has, hasPassive, rank, stage, power, damage, attackGu, shieldGu, poisonGu, dashMode, ultMode, boars, hunger,
    guardMode: shieldGu?'shell':poisonGu?'mist':'slash',
    guardName: shieldGu?D.GU_DB[shieldGu].name+'反震罩':poisonGu?D.GU_DB[poisonGu].name+'诡阵':'月华截脉',
    ultName: {skull:'血颅吞天阵',blood:'血月蚀骨·漫天',force:'双猪震岳·碎',moon:'残月九重斩'}[ultMode],
    maxEss: Math.max(1,Math.round(rank.maxEss*(apt.essMult||1)*stage.essM)),
    regen: stage.essM*(1+(rank.rank-1)*.025)*[1,.9,.8,.7][hunger]*(apt.regenMult||1)*(hasPassive('heavenly_lotus')?1.45:1),
    elixir: has('four_liquor')?2:has('liquor')?3:0,
    speed: boars&&!main?287:315, dash:has('thunder_wings')?.72:1.12,
    stone:hasPassive('heavenly_lotus')?.75:1.5,
    toxin: poisonGu==='love_parting'?2:poisonGu?1:0};
}

const terrains = {
  bamboo_alley: {name:'青竹冷巷', hint:'劈竹爆霰', color:'#83b088', kind:'bamboo', nodes:[[330,355,27,140],[790,355,27,140],[560,445,27,140]], enemies:'gao_wan clan_genius market_bully clan_enforcer fang_zheng_exam guyue_manshi'},
  cave_miasma: {name:'秘洞瘴泉', hint:'诱敌入毒', color:'#9cbd79', kind:'stone', nodes:[[355,315,25],[765,315,25],[420,445,58,0,'spring'],[700,445,58,0,'spring']], enemies:'jia_jinsheng hunter_wanger demonic_raider wang_da corpse_elder'},
  wolf_mist: {name:'青茅狼雾', hint:'点盆驱狼', color:'#e4ad62', kind:'fire', nodes:[[365,385,26],[755,385,26]], enemies:'stone_monkey_pack wolf_pack jade_monkey_king xiong_jiang wild_chainsaw wolf_king'},
  frost_peak: {name:'玄冰绝巅', hint:'碎晶破防', color:'#a5d8ed', kind:'frost', nodes:[[330,340,27,155],[790,340,27,155],[560,455,27,155]], enemies:'tie_pursuer tie_ruonan bai_ningbing_mid bai_ningbing'},
  blood_lake: {name:'血湖祭阵', hint:'毁眼断泉', color:'#d15c61', kind:'blood', nodes:[[340,355,29,210],[780,355,29,210]], enemies:'first_gen_guyue'}
};
const terrainByEnemy = Object.fromEntries(Object.entries(terrains).flatMap(([id,t])=>t.enemies.split(' ').map(enemy=>[enemy,id])));
function describeTerrain(enemyId) {
  const id=terrainByEnemy[D.resolveEnemy(enemyId)?.id];
  return id ? {id,name:terrains[id].name,hint:terrains[id].hint} : null;
}
const BOONS = Object.freeze([
  ['split_moon','残月裂影','弹幕爽感','主攻额外附发 1 枚偏角 ±0.16、42% 威能的侧翼月刃。'],
  ['lotus_chain','酒火连环','连携强化','五大化学连携冷却 2.6s → 1.5s，连携范围 +30%。'],
  ['reflect_fury','借力翻天','弹反专精','弹反金红弹与破招反噬伤害 ×1.8，额外战意 +20。'],
  ['exec_leech','断脉嗜血','处决续航','断脉处决额外回复 14% 最大气血并刷新 Q 冷却。'],
  ['dash_nova','疾电残影','身法爆发','Space 留下 1.8s 雷毒残影，爆出 85 × 威能伤害并叠 2 层毒。'],
  ['stone_haste','碎石成海','爆发续航','演武虚石 6 → 8 枚，E 捏石后 3.5s 攻速 +30%。'],
  ['terrain_master','破阵专家','机关流','机关重生时间减半，触发任意机关使全场敌人易伤 +20%，持续 4s。'],
  ['ult_echo','万劫杀意','大招流','R 杀招伤害 +35%，释放后立即返还 25% 战意。'],
  ['iron_body','铁骨护元','稳健容错','最大气血 +25% 并立即等额回血，Q 护罩盾值 +40%。'],
  ['combo_demon','嗜血魔躯','连击滚雪球','每 10 连击攻击力 +5%，封顶 +35%，暴击率 +18%。'],
  ['plague_spread','剧毒蔓延','毒尸流','毒上限 8 → 14 层，毒伤 ×1.5，击杀带毒敌人向 200px 内传染 3 层毒。'],
  ['all_in','孤注一掷','魔道豪赌','全伤害 +32%，自身承伤 +20%。']
].map(([id,name,tag,desc])=>Object.freeze({id,name,tag,desc})));
const boon = id => active?.boons.has(id);
const reactionRange = radius => radius*(boon('lotus_chain')?1.3:1);
const reactions = [
  {id:'lotus',name:'酒火青莲',hint:'酒雾遇主攻或破招化作莲焰',color:'#b6d89a',groups:[['moonlight','moon_blade','blood_moon'],['liquor','four_liquor']]},
  {id:'bone',name:'碎骨震爆',hint:'力道重击引爆毒、破防、寒滞或脆弱',color:'#c78e60',groups:[['white_boar','black_boar','bear_strength']]},
  {id:'chain',name:'雷毒链爆',hint:'雷翼掠过毒印或自身诡阵，引雷串敌',color:'#76e2cf',groups:[['thunder_wings'],['love_parting','shadow_wound','hairy_zombie']]},
  {id:'eclipse',name:'血月蚀魂',hint:'血月暴击或隐鳞破隐蚀毒回血',color:'#e27d81',groups:[['blood_moon','blood_skull'],['love_parting','shadow_wound','stealth_scales']]},
  {id:'jade',name:'玉碎天惊',hint:'玉罩破招迸发八针，返还一息冷却',color:'#cff1e1',groups:[['jade_skin','white_jade','canopy']]}
];
function describeSynergies(guIds=[]) {
  const ids=new Set(guIds.map(id=>D.LEGACY_GU_MAP[id]||id));
  return reactions.filter(r=>r.groups.every(group=>group.some(id=>ids.has(id))))
    .map(({id,name,hint,color})=>({id,name,hint,color}));
}
let terrain, obstacles;
const solid = o=>o.kind!=='spring'&&!o.reviveAt&&!o.broken&&(!o.boss||o.boss.hp>0);
const formationNode = o=>o.kind==='jade_seal'||o.kind==='iron_pillar';
const ultNode = o=>formationNode(o)||o.kind==='blood'&&phaseBoss()?.type==='blood_sovereign';
const revival = seconds => seconds*(boon('terrain_master')?.5:1);
const phaseBoss = () => enemies.find(e=>e.hp>0&&e.transformed);
const isFrostBoss = e => e?.type==='frost_ten_extreme';
const frostVertical = depth => Math.min(depth,(H-58-450)/2);
const frostClearance = p => Math.min(p.x-38-frostDepth,W-38-p.x-frostDepth,
  p.y-29-frostVertical(frostDepth),H-29-p.y-frostVertical(frostDepth),
  (756-Math.abs(p.x-W/2)-Math.abs(p.y-H/2))/Math.SQRT2-frostDepth);
const inFrost = p => frostDepth>0&&frostClearance(p)<0;
function addPoison(e,levels) {
  e.poison=Math.min(boon('plague_spread')?14:8,e.poison+levels);
  e.decay=5;
}
function onEnemyDeath(e) {
  if (boon('plague_spread')&&e.poison) {
    for (const other of live()) if (dist(e,other)<=200) addPoison(other,3);
  }
  interrupt(e);
}
const springPhase = o=>(elapsed+o.offset)%9.5;
const springActive = o=>o.kind==='spring'&&springPhase(o)>=1.4&&springPhase(o)<5;
const inFire = p=>obstacles.some(o=>o.litUntil>elapsed&&dist(o,p)<=172);
function resolveObstacles(p) {
  for (const o of obstacles) {
    if (!solid(o)||o.boss===p||o.kind==='jade_seal') continue;
    const d=dist(o,p), radius=o.r+p.r;
    if (d>=radius) continue;
    const a=d>.001?angle(o,p):0;
    Object.assign(p,offset(o,a,radius+.01));
  }
}
function strikeTerrain(o,amount,hero,{force=false}={}) {
  if (!solid(o)) return;
  if (o.kind==='fire') {
    if (!hero||!force&&elapsed<o.readyAt) return;
    o.litUntil=elapsed+9.5; o.readyAt=o.litUntil+revival(3); o.tickAt=elapsed;
    terrainBurst(o,'点盆驱狼','fire',172);
    return;
  }
  if (!o.maxHp||!hero&&(o.kind==='blood'||formationNode(o))) return;
  o.hp=force?0:o.hp-amount*(hero?attackMultiplier():1);
  if (o.hp>0) return;
  if (formationNode(o)) {
    const e=o.boss, jade=o.kind==='jade_seal';
    o.broken=true;
    if (!obstacles.some(n=>n.boss===e&&solid(n))) e.formationAt=elapsed+revival(jade?16:15);
    damage(e,0,jade?30:35,0,o,{toxin:0,combo:false,direct:true,noLeech:true});
    if (jade) {
      player.jadeUntil=elapsed+5;
      restore(12);
    } else {
      shots=shots.filter(s=>!s.hostile||s.pattern!=='needles'||dist(o,s)>260);
      charge(15);
    }
    terrainBurst(o,jade?'碎玉破法':'断链破阵','counter',118);
    return;
  }
  const b=build(), frost=o.kind==='frost', blood=o.kind==='blood', boss=phaseBoss();
  const radius=frost?185:blood?190:170;
  o.reviveAt=elapsed+revival(frost?15:blood?16:14);
  terrainBurst(o,frost?'寒晶裂阵':blood?'断泉反噬':'裂竹飞霰',frost?'ice':blood?'blood':'bamboo',radius);
  if (blood) charge(22);
  if (blood&&boss?.type==='blood_sovereign') boss.severedUntil=elapsed+4;
  if (frost&&isFrostBoss(boss)) {
    frostDepth=Math.max(0,frostDepth-75); frostHold=elapsed+5;
  }
  for (const e of live()) {
    if (dist(o,e)>radius+e.r) {
      if (blood&&e.type!=='wolf') damage(e,0,38,0,o,{toxin:0,combo:false,direct:true,noLeech:true});
      continue;
    }
    damage(e,(frost?112:blood?125:88)*b.power,frost?34:blood?38:28,440,o,
      {toxin:0,combo:false,direct:true,cap:e.type==='wolf'?Infinity:e.maxHp*.10,noLeech:true});
    if (frost) { e.vulnerableUntil=elapsed+1.5; e.frostUntil=elapsed+1.5; }
  }
  if (blood&&boss?.type==='blood_sovereign') callout('血脉断绝');
  if (frost&&isFrostBoss(boss)) callout('碎晶退霜');
}
function terrainBurst(o,name,sfx,radius) {
  stats.terrainTriggers++;
  if (boon('terrain_master')) for (const e of live()) e.terrainWeakUntil=elapsed+4;
  paint('ring',o,nodeColor(o),.65,radius);
  splash(o,nodeColor(o),radius*.65);
  impactStop(.055); callout(name); sound(sfx);
}
const nodeColor = o => o.kind==='jade_seal'?'#8cc8a0':o.kind==='iron_pillar'?'#ab8b68':terrain.color;
function activateFormation(e) {
  e.transformed=true;
  if (encounterId==='jia_jinsheng'||encounterId==='tie_ruonan') {
    const jade=encounterId==='jia_jinsheng', hp=jade?260:950;
    for (let i=0;i<2;i++) {
      const point=jade?offset(e,elapsed*1.5+i*Math.PI,95):{x:i===0?290:830,y:340};
      obstacles.push({...point,r:jade?20:24,hp,maxHp:hp,kind:jade?'jade_seal':'iron_pillar',boss:e,orbit:i*Math.PI});
    }
  }
  if (encounterId==='first_gen_guyue') for (const o of obstacles) if (o.kind==='blood') {
    o.hp=o.maxHp=520; o.reviveAt=0; o.tickAt=elapsed+2.5;
  }
}
function updateTerrain(dt) {
  const boss=phaseBoss();
  if (isFrostBoss(boss)&&elapsed>=frostHold) frostDepth=Math.min(115,frostDepth+6*dt);
  for (const o of obstacles) if (formationNode(o)) {
    if (o.kind==='jade_seal') Object.assign(o,offset(o.boss,elapsed*1.5+o.orbit,95));
    if (o.broken&&o.boss.formationAt&&elapsed>=o.boss.formationAt) {
      o.hp=o.maxHp; o.broken=false;
    }
  }
  if (boss&&boss.formationAt&&elapsed>=boss.formationAt) boss.formationAt=0;
  for (const o of obstacles) {
    if (o.reviveAt&&elapsed>=o.reviveAt) {
      o.reviveAt=0; o.hp=o.maxHp;
      if (o.kind==='blood'&&boss?.type==='blood_sovereign') o.tickAt=elapsed+2.5;
      resolveObstacles(player);
      for (const e of live()) resolveObstacles(e);
    }
    if (o.kind==='spring'&&springActive(o)) {
      for (const e of live()) {
        if (dist(e,o)>o.r+e.r*.4||elapsed<(o.contacts.get(e.id)||0)) continue;
        o.contacts.set(e.id,elapsed+1);
        addPoison(e,2);
        e.vulnerableUntil=Math.max(e.vulnerableUntil||0,elapsed+2.6);
        if (!o.triggered) { o.triggered=true; terrainBurst(o,'瘴泉蚀甲','fist',o.r); }
      }
    } else if (o.kind==='spring') {
      o.contacts.clear(); o.triggered=false;
    }
    if (o.kind==='fire'&&o.litUntil>elapsed&&elapsed>=o.tickAt) {
      o.tickAt=elapsed+1;
      for (const e of live()) if (dist(o,e)<=172+e.r) {
        damage(e,34*build().power,0,90,o,{toxin:0,combo:false,noLeech:true});
      }
    }
    if (o.kind==='blood'&&solid(o)&&elapsed>=o.tickAt) {
      const owner=live().find(e=>e.type!=='wolf');
      o.tickAt=elapsed+(owner?.transformed?2.5:3.5);
      if (owner?.transformed) {
        healEnemy(owner,owner.maxHp*.0085);
      } else if (owner) {
        owner.poise=Math.min(100,owner.poise+6);
        paint('slash',o,terrain.color,.44,dist(o,owner),angle(o,owner));
      }
    }
  }
}
function react(id,e,action) {
  const recipe=build().synergies.find(r=>r.id===id);
  if (!recipe||elapsed<(e.reactionAt||0)) return false;
  e.reactionAt=elapsed+(boon('lotus_chain')?1.5:2.6);
  stats.reactions++;
  impactStop(.055); callout(recipe.name);
  paint(id==='lotus'?'lotus':id==='chain'?'bolt':id==='eclipse'?'mist':'ring',e,recipe.color,.54,id==='chain'?110:138);
  splash(e,recipe.color,75);
  sound({lotus:'fire',bone:'fist',chain:'thunder',eclipse:'blood',jade:'counter'}[id]);
  action(recipe.color);
  return true;
}
function hitReaction(e,hit) {
  const b=build();
  if (hit.infused&&b.synergies.some(r=>r.id==='lotus')) e.wineUntil=elapsed+2.8;
  else if (hit.main&&e.wineUntil>elapsed) react('lotus',e,()=>{
    e.wineUntil=0; charge(5);
    for (const other of live()) if (dist(e,other)<=reactionRange(138)+other.r) {
      damage(other,76*b.power,16,100,e,{toxin:0,combo:false,noLeech:true});
    }
  });
  if (hit.force&&(e.poison||e.stun>0||e.vulnerableUntil>elapsed)) react('bone',e,()=>{
    damage(e,hit.damage*1.42,24,500,player,{toxin:0,combo:false,noLeech:true});
    shake=Math.max(shake,8);
  });
  if (e.poison&&(hit.breakCloak||hit.kind==='blood'&&hit.crit)) react('eclipse',e,()=>{
    e.poison=Math.max(0,e.poison-2); charge(10);
    const amount=92*b.power;
    heal(Math.min(28,player.maxHp*.045,amount*.12));
    for (const other of live()) if (dist(e,other)<=reactionRange(145)+other.r) {
      damage(other,amount,12,95,e,{toxin:0,combo:false,noLeech:true});
    }
  });
}
function thunderReaction(e) {
  react('chain',e,color=>{
    const visited=new Set();
    let target=e;
    for (let i=0;i<4&&target;i++) {
      visited.add(target.id);
      damage(target,64*build().power,8,0,player,{toxin:1,combo:false,noLeech:true});
      target.dizzy=Math.max(target.dizzy,.45);
      const next=live().filter(other=>!visited.has(other.id)&&dist(target,other)<=reactionRange(330))
        .sort((a,b)=>dist(target,a)-dist(target,b))[0];
      paint('bolt',target,color,.38,95);
      if (next) paint('link',target,color,.38,dist(target,next),angle(target,next));
      target=next;
    }
  });
}

let active = null, player, enemies, shots, warnings, effects, tasks, hazards, stats;
let phase = 'idle', elapsed, world, wave, serial, opening, intermission, frostDepth, frostHold;
let freeze, timeScale, shake, noticeUntil, cutUntil, cutAction, raf, prior, hudAt;
let encounter, encounterId, buildData, canvas, ctx, view, held, fireBuffer, auto, guideStep;
let seenGuide = false, seenGao = false, muted = false, defaultSpeed = 1;
const keys = new Set(), aim = {x:W/2,y:H/3};
const build = () => buildData;
const live = () => enemies.filter(e => e.hp > 0);
const clearInput = () => { keys.clear(); held = false; fireBuffer = 0; };
const charge = n => { player.ult = clamp(player.ult+n,0,100); };
const restore = percent => { player.ess = clamp(player.ess+player.maxEss*percent/100,0,player.maxEss); };
const heal = n => { player.hp = Math.min(player.maxHp,player.hp+n); };
const schedule = (delay,action) => tasks.push({at:elapsed+delay,action});
function spawn(type,x,y,wait=.85,minion=false) {
  const base = encounter.def;
  const v4Mult = type === 'brawler_tutorial' ? 3.2 : (base.rank >= 5 ? 7.2 : base.rank >= 3 ? 6.0 : base.rank === 2 ? 5.0 : 4.2);
  const hp = Math.max(1,Math.round(base.hp * (minion ? (encounter.waves?.length === 2 ? 0.14 : 0.16) : v4Mult) * encounter.hardHp * encounter.hpScale));
  const e = {type,x,y,hp,maxHp:hp,id:++serial,stage:1,poise:100,cool:wait,index:0,stun:0,flash:0,
    poison:0,decay:0,kx:0,ky:0,face:0,veil:0,shell:0,dizzy:0,r:minion?17:base.rank>=3?32:28,
    speed:minion?177:type==='berserk_shredder'?202:145,name:minion?encounter.beast:base.name,
    art:minion?(encounter.minionArt||(encounter.waves?.length===2?encounter.img:null)):encounter.img};
  resolveObstacles(e); confine(e);
  enemies.push(e);
  return e;
}
function swarm(n,radius,drift=0) {
  for (let i=0;i<n;i++) {
    const a=TAU*i/n+drift;
    spawn('wolf',W/2+Math.cos(a)*radius,H/2+Math.sin(a)*radius*.76,.34+i*.16,true);
  }
}
function deploy() {
  if (encounter.waves && wave<=encounter.waves.length) {
    swarm(encounter.waves[wave-1],270,wave*.67);
    return;
  }
  spawn(encounter.type,W/2,H*.31,0);
  if (encounter.adds) swarm(encounter.adds,264,.24);
}
function start(G,enemyId,onFinish,opts={}) {
  const def = D.resolveEnemy(enemyId);
  if (!def) return false;
  if (active) return false;
  const headless = Boolean(opts.headless);
  const spar=opts.spar===true;
  const tutorial = !spar && def.id==='gao_wan' && !G.defeated?.gao_wan;
  const hard = ['hard','asura'].includes(G.difficulty);
  encounterId = def.id;
  const override = overrides[encounterId];
  const hpScale=Number.isFinite(opts.hpScale)&&opts.hpScale>0?opts.hpScale:1;
  const boons=new Set(spar&&Array.isArray(opts.boons)?opts.boons.filter(id=>BOONS.some(card=>card.id===id)):[]);
  encounter = {def,type:def.aiArchetype,img:def.img,...override,hardHp:hard?1.22:1,hard,hpScale};
  buildData = configure(G);
  const b = build();
  const baseHp = Math.max(1,G.maxHp || Math.round(b.rank.maxHp*b.stage.hpM));
  const maxHp = boons.has('iron_body')?Math.round(baseHp*1.25):baseHp;
  const startHp = Number.isFinite(opts.startHp)?opts.startHp:(spar?baseHp:G.hp??baseHp);
  const paid = spar?0:Math.min(6,Math.max(0,Math.trunc(G.stones || 0)));
  const free = spar?(boons.has('stone_haste')?8:6):Number(tutorial && paid===0);
  player = {x:W/2,y:H*.75,r:24,hp:clamp(startHp+(opts.carriedIronBody?0:maxHp-baseHp),0,maxHp),maxHp,ess:b.maxEss,maxEss:b.maxEss,
    stones:paid+free,free,ult:0,combo:0,comboTime:0,attack:0,attackIdle:2,q:0,dash:0,stone:0,
    guard:0,shield:!spar&&G.startShieldBonus>0?8:0,shieldHp:spar?0:Math.max(0,G.startShieldBonus||0),inv:0,cloak:0,
    crit:0,dashTime:0,castCount:0,face:-Math.PI/2,flash:0,kx:0,ky:0,slow:0,aura:0};
  if (!spar) G.startShieldBonus = 0;
  terrain=terrains[terrainByEnemy[encounterId]];
  obstacles=(terrain?.nodes||[]).map(([x,y,r,hp=0,kind=terrain.kind],i)=>({x,y,r,hp,maxHp:hp,kind,offset:i%2*4.75,reviveAt:0,litUntil:0,readyAt:0,tickAt:3.5,contacts:new Map()}));
  active = {onFinish, headless, tutorial, spar, boons, roundLabel:opts.roundLabel, rank:G.rank||1, speed:defaultSpeed, listeners:[], observer:null};
  enemies=[]; shots=[]; warnings=[]; effects=[]; tasks=[]; hazards=[];
  stats={hits:0,dodges:0,counters:0,reflects:0,executes:0,stonesUsed:0,heavyHitsTaken:0,maxCombo:0,reactions:0,terrainTriggers:0,damageTaken:0};
  elapsed=world=serial=intermission=frostDepth=frostHold=freeze=timeScale=shake=noticeUntil=cutUntil=hudAt=0;
  opening=.85; cutAction=null; prior=null; wave=1; phase='battle';
  aim.x=W/2; aim.y=H*.31;
  auto=headless && opts.auto!==false;
  guideStep=0;
  clearInput(); deploy();
  if (headless) return true;
  mount();
  return true;
}
function finish(outcome) {
  if (!active) return;
  const fight=active;
  if (outcome!=='flee') sound(outcome==='victory'?'win':'lose');
  active=null; fight.boons.clear(); phase='idle'; clearInput(); cutAction=null;
  if (raf!=null) cancelAnimationFrame(raf);
  raf=null;
  fight.observer?.disconnect();
  fight.resizer?.disconnect();
  for (const [target,event,listener] of fight.listeners) target.removeEventListener(event,listener);
  if (!fight.headless) {
    document.getElementById('combat-modal').classList.remove('open');
    $('cut').hidden=true;
    canvas=ctx=null;
  }
  const elapsedSec=Number(elapsed.toFixed(1)), turns=Math.max(1,Math.round(elapsed/6));
  const activity=stats.counters+stats.dodges+stats.reactions+stats.terrainTriggers+stats.reflects+stats.executes;
  const parSec = encounter.def.rank >= 3 ? 60 : encounter.def.rank === 2 ? 42 : 28;
  const gradeScore = Math.round(clamp(100 - Math.min(46, stats.damageTaken / player.maxHp * 56) - Math.max(0, elapsed - parSec) * 0.35 + Math.min(18, stats.counters * 6) + Math.min(15, stats.dodges * 5) + Math.min(16, stats.reactions * 4) + Math.min(10, stats.terrainTriggers * 5) + Math.min(14, stats.executes * 7), 0, 100));
  const grade=outcome!=='victory'?'丙':gradeScore>=82&&activity?'甲':gradeScore>=58?'乙':'丙';
  const gradeTags=[];
  if (outcome==='victory') {
    if (!stats.damageTaken) gradeTags.push('无伤');
    if (stats.reactions>=2) gradeTags.push('连携大师');
    if (stats.counters>=2) gradeTags.push('破招高手');
    if (stats.terrainTriggers) gradeTags.push('机关破局');
    if (elapsed <= Math.round(parSec * 0.68)) gradeTags.push('速破');
  }
  if (stats.reflects) gradeTags.push('借力打力');
  if (stats.executes) gradeTags.push('断脉处决');
  fight.onFinish?.({
    grade,gradeScore,gradeTags,
    outcome, heroHp:Math.round(player.hp), heroMaxHp:Math.round(player.maxHp),
    heroEss:Math.round(player.ess), heroMaxEss:Math.round(player.maxEss), stonesSpent:fight.spar?0:stats.stonesUsed,
    elapsedSec, turns, recap:{grade,gradeTags,reactions:stats.reactions,terrainTriggers:stats.terrainTriggers,damageTaken:Math.round(stats.damageTaken),elapsedSec,turns,breaks:stats.counters,dodges:stats.dodges,reflects:stats.reflects,executes:stats.executes,
      unguardedHeavyHits:stats.heavyHitsTaken,maxCombo:stats.maxCombo,stonesUsed:stats.stonesUsed,
      heroRank:fight.rank,heroStageName:build().stage.name}
  });
}


const KILLER_MOVES_BY_RANK = {
    1: {
      name: '寒月三连刃', shortName: '三连月',
      img: `${D.ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
      desc: '以全窍青铜真元连催三道寒青月刃，穿盾破防并凝 42 护盾！',
      hits: 3, totalDmg: 155, poiseDmg: 2, vfx: 'moon', dao: 'moon', shieldGain: 42,
    },
    2: {
      name: '残招 · 雷月指剑', shortName: '雷月剑',
      img: `${D.ART}/killer_moves/km_five_finger_fist_heart_sword_v01.png`,
      desc: '借雷月凡蛊摹仿前世剑道残意，五道疾电月芒穿盾破防！',
      hits: 5, totalDmg: 190, poiseDmg: 2, vfx: 'moon', dao: 'moon', shieldGain: 42,
    },
    3: {
      name: '残招 · 兽影撼岳拳', shortName: '兽影拳',
      img: `${D.ART}/killer_moves/km_myriad_self_v01.png`,
      desc: '激荡气血兽影重重轰落，大范围破防重创并凝护体盾！',
      hits: 4, totalDmg: 225, poiseDmg: 2, vfx: 'crack', dao: 'strength', shieldGain: 42,
    },
    4: {
      name: '残招 · 逆势护元印', shortName: '逆元印',
      img: `${D.ART}/killer_moves/km_reverse_flow_seal_v01.png`,
      desc: '借前世逆转借力法门以凡蛊强行推演，穿盾破防并凝护元厚盾！',
      hits: 4, totalDmg: 260, poiseDmg: 2, vfx: 'pillar', dao: 'defense', shieldGain: 42,
    },
  };

let audio, master, noise, volume=.36;
const transients={
  bamboo:['highpass',1900,.12,.27], ice:['bandpass',4700,.19,.23],
  fist:['lowpass',230,.20,.29], counter:['bandpass',3600,.13,.16],
  fire:['lowpass',580,.27,.24], thunder:['bandpass',1550,.19,.25],
  blood:['lowpass',360,.17,.19]
};
function transient(type) {
  const spec=transients[type];
  if (!spec) return;
  if (!noise) {
    noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.28),audio.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
  }
  const [mode,hz,duration,level]=spec, at=audio.currentTime;
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  source.buffer=noise; filter.type=mode;
  filter.frequency.setValueAtTime(hz,at);
  filter.frequency.exponentialRampToValueAtTime(hz*.54,at+duration);
  gain.gain.setValueAtTime(level,at);
  gain.gain.exponentialRampToValueAtTime(.001,at+duration);
  source.connect(filter).connect(gain).connect(master);
  source.start(at); source.stop(at+duration);
}
const voices={
  moon:[[400,95,.11,'triangle']],blood:[[200,63,.13,'triangle']],fist:[[96,32,.19,'sine']],
  hit:[[130,46,.08,'triangle']],dash:[[520,150,.11,'sine']],
  counter:[[1280,840,.2,'triangle'],[2140,1500,.13,'sine']],
  stone:[[510,290,.13,'triangle'],[1380,620,.18,'sine']],ice:[[930,340,.20,'triangle']],
  thunder:[[67,28,.34,'triangle']],ult:[[130,34,.45,'triangle'],[310,160,.30,'sine']],
  win:[[147,48,.32,'triangle'],[392,262,.39,'sine']],lose:[[125,31,.40,'triangle']]
};
function sound(type) {
  if (muted||active?.headless) return;
  const soundId={moon:'cast',blood:'cast',fist:'cast',hit:'hit',counter:'break',dash:'unsheathe',stone:'stone_crack',
    ice:'ice_crack',thunder:'hit',ult:'km',win:'seal',lose:'break'}[type];
  if (soundId) window.GzrAudio?.play?.(soundId);
  const Audio=window.AudioContext||window.webkitAudioContext;
  if (!Audio||!volume) return;
  try {
    if (!audio) { audio=new Audio(); master=audio.createGain(); master.connect(audio.destination); }
    if (audio.state==='suspended') audio.resume().catch(()=>{});
    master.gain.value=volume*.25;
    transient(type);
    for (const [start,end,duration,waveform] of voices[type]||voices.hit) {
      const osc=audio.createOscillator(), gain=audio.createGain(), at=audio.currentTime;
      osc.type=waveform;
      osc.frequency.setValueAtTime(start,at); osc.frequency.exponentialRampToValueAtTime(end,at+duration);
      gain.gain.setValueAtTime(.13,at); gain.gain.exponentialRampToValueAtTime(.001,at+duration);
      osc.connect(gain).connect(master); osc.start(at); osc.stop(at+duration);
    }
  } catch {
    // Combat remains available if the browser cannot create audio.
  }
}

// Combat and encounter simulation use logical coordinates and seconds.
function confine(p) {
  const previousX=p.x, previousY=p.y;
  p.x=clamp(p.x,38+p.r,W-38-p.r); p.y=clamp(p.y,29+p.r,H-29-p.r);
  const x=p.x-W/2, y=p.y-H/2, limit=756-p.r*Math.SQRT2;
  const excess=(Math.abs(x)+Math.abs(y)-limit)/2;
  if (excess>0) { p.x-=Math.sign(x)*excess; p.y-=Math.sign(y)*excess; }
  return previousX!==p.x||previousY!==p.y;
}
function direction() {
  const has=(a,b)=>Number(keys.has(a)||keys.has(b));
  const x=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft');
  const y=has('KeyS','ArrowDown')-has('KeyW','ArrowUp');
  return x||y?Math.atan2(y,x):null;
}
function shift(p,a,d) {
  p.x+=Math.cos(a)*d; p.y+=Math.sin(a)*d; resolveObstacles(p); confine(p);
}
function impactStop(duration,scale=0) {
  if (duration>=freeze) { freeze=duration; timeScale=scale; }
}
function callout(label) {
  if (active.headless) return;
  $('notice').textContent=label;
  $('notice').classList.toggle('counter-mark',label==='破招反噬');
  noticeUntil=world+.85;
}
function cut(art,title,label,line,duration,action) {
  cutUntil=duration; cutAction=action;
  if (active.headless) return;
  const el=$('cut');
  const img=el.querySelector('img');
  img.src=art;
  img.onerror=()=>{img.hidden=true;};
  img.hidden=false;
  el.querySelector('small').textContent=label;
  el.querySelector('strong').textContent=title;
  el.querySelector('p').textContent=line;
  el.hidden=false;
}

function paint(type,p,color,life,r,a=0) {
  effects.push({type,x:p.x,y:p.y,color,life,total:life,r,a,seed:Math.random()*TAU});
}
function splash(p,color,r=25) {
  paint('stain',p,color,4,r);
  for (let i=0;i<9;i++) {
    const a=Math.random()*TAU;
    paint('fleck',p,color,.22+Math.random()*.23,35+Math.random()*85,a);
  }
}


function attackMultiplier() {
  return (boon('all_in')?1.32:1)*(player.jadeUntil>elapsed?1.18:1)*
    (boon('combo_demon')?1+Math.min(7,Math.floor(player.combo/10))*.05:1);
}
function phaseFloor(e) {
  return e.type!=='wolf'&&e.stage===1&&encounter.phase?e.maxHp*.5:0;
}
function enemyDamageMultiplier(e) {
  return (e.severedUntil>elapsed?1.15:1)*(e.terrainWeakUntil>elapsed?1.20:1)*
    (encounterId==='jia_jinsheng'&&e.transformed&&obstacles.some(o=>o.boss===e&&solid(o))?.72:1);
}
function healEnemy(e,amount) {
  if (e.hp>0&&!(e.severedUntil>elapsed)) e.hp=Math.min(e.maxHp,e.hp+amount);
}
function openExecution(e) {
  if (e.type==='wolf'||e.hp<=0||elapsed<(e.executeCooldown||0)) return;
  e.executeUntil=elapsed+1.8;
  e.executeCooldown=elapsed+8;
}
function executeNearby(from=player) {
  const e=live().find(e=>e.executeUntil>elapsed&&segmentDistance(e,from.x,from.y,player.x,player.y)<=125);
  if (!e) return false;
  e.executeUntil=0;
  if (from!==player) player.dashHit.add(e.id);
  damage(e,Math.round(clamp(165*build().power,e.maxHp*.085,e.maxHp*.10)),0,0,player,
    {direct:true,noLeech:true,toxin:0,combo:false,precision:true});
  restore(25); charge(18); player.dash=0;
  if (boon('exec_leech')) { heal(player.maxHp*.14); player.q=0; }
  stats.executes++;
  for (const a of [-.67,.67]) paint('slash',e,'#d95842',.5,192,a);
  paint('ring',e,'#f0c574',.48,110);
  impactStop(.14); shake=10; callout('断脉破势'); sound('thunder');
  return true;
}
const rollBoonCrit = () => boon('combo_demon')&&Math.random()<.18?1.5:1;
function damage(e,amount,poise,knock,from,{crit=0,toxin=build().toxin,leech=false,combo=true,direct=false,cap=Infinity,noLeech=false,precision=false,lethal=false}={}) {
  if (e.hp<=0) return;
  const b=build();
  const blocked=e.shell>0&&!direct;
  const hitCrit=crit||(amount>0&&!precision?rollBoonCrit():1);
  const exposure=precision?1:(e.vulnerableUntil>elapsed?(e.frostUntil>elapsed?1.25:1.22):1)*
    (e.stun>0?1.2:1)*hitCrit*(blocked?.26:1)*(e.veil>0?.67:1);
  const dealt=Math.min(cap,amount*exposure*enemyDamageMultiplier(e)*attackMultiplier());
  e.hp=Math.max(phaseFloor(e),lethal?0:e.hp-dealt); e.flash=.11;
  e.poise=Math.max(0,e.poise-poise*(blocked&&b.kind!=='saw'?.55:1));
  if (blocked && poise>=19) e.shell=Math.max(0,e.shell-poise*.055);
  if (e.poise===0&&e.stun<=0) {
    e.stun=e.type==='wolf'?.55:1.05;
    e.shell=0; interrupt(e); openExecution(e);
  }
  if (knock) {
    const a=angle(from,e), weight=e.type==='wolf'?1:.42;
    e.kx+=Math.cos(a)*knock*weight; e.ky+=Math.sin(a)*knock*weight;
  }
  if (toxin) addPoison(e,toxin);
  if (leech) heal(dealt*.06);
  if (!noLeech&&dealt>0&&b.has('blood_skull')) heal(dealt*.075+(e.hp===0?player.maxHp*.035:0));
  if (combo) {
    player.combo++; stats.hits++; player.comboTime=2.25;
    stats.maxCombo=Math.max(stats.maxCombo,player.combo);
    charge(e.type==='wolf'?4:3.6);
  }
  splash(e,hitCrit>1?'#ede0c8':b.color);
  if (hitCrit>1||knock>=320) { impactStop(.045,.22); shake=Math.max(shake,4); }
  if (e.hp===0) onEnemyDeath(e);
}
function interrupt(e) {
  e.rush=null; e.spiral=null; e.ambush=null; e.veil=0; e.cool=Math.max(e.cool,.62);
  warnings=warnings.filter(w=>w.owner!==e||w.fired);
}
function resistanceHit(amount,source,color,heavy=false,debuff='') {
  if (player.inv>0||player.hp<=0) return;
  const b=build(), a=angle(source,player);
  let dealt=amount*(encounter.hard?1.12:1)*(b.has('hairy_zombie')?.82:1)*(boon('all_in')?1.2:1);
  if (player.shield>0&&player.shieldHp>0) {
    const absorbed=Math.min(player.shieldHp,dealt);
    player.shieldHp-=absorbed; dealt-=absorbed;
    paint('ring',player,'#87b790',.36,104);
    if (dealt<=0) { player.inv=.14; return; }
  }
  if (heavy) stats.heavyHitsTaken++;
  if (debuff==='seal') player.slow=1.4;
  if (debuff==='leech') { restore(-16); if (source.owner) healEnemy(source.owner,dealt*.65); }
  stats.damageTaken+=Math.min(player.hp,dealt);
  player.hp=Math.max(0,player.hp-dealt);
  player.flash=.17; player.inv=.34; player.combo=0;
  player.kx=Math.cos(a)*165; player.ky=Math.sin(a)*165;
  charge(4); shake=6; splash(player,color,32); sound('hit');
}
function projectile(source,a,kind,opt={}) {
  const hostile=Boolean(opt.hostile);
  const p=offset(source,a,opt.offset??(hostile?source.r||0:20));
  shots.push({...p,px:p.x,py:p.y,a,kind,speed:opt.speed||650,hostile,color:opt.color||build().color,
    life:opt.life??1.45,age:0,r:opt.r||14,damage:opt.damage||32,poise:opt.poise||10,
    knock:opt.knock||0,pierce:opt.pierce,crit:opt.crit,toxin:opt.toxin??build().toxin,
    home:opt.home||0,owner:opt.owner,reflectable:opt.reflectable,pattern:opt.pattern,terrainPower:opt.terrainPower,curve:opt.curve||0,debuff:opt.debuff,main:opt.main,infused:opt.infused,breakCloak:opt.breakCloak,terrainHit:new Set(),hit:new Set(),tail:[]});
}
function shock(a,damage,r,poise,crit) {
  projectile(player,a,'fist',{speed:640,r,life:.44,damage,poise,knock:395,pierce:true,crit,main:true,breakCloak:player.cloak>0,color:'#d3b379'});
  paint('slash',player,'#d3b379',.31,r*2,a);
  paint('ring',offset(player,a,36),'#a3713f',.27,r*1.55);
}
function mainAttack() {
  const b=build(), cost=player.maxEss*b.cost/100;
  if (fireBuffer>0&&executeNearby()) { fireBuffer=0; return; }
  if (player.attack>0||player.dashTime>0||player.ess<cost) return;
  fireBuffer=0; player.attack=b.rate/((inFire(player)?1.16:1)*(player.hasteUntil>elapsed?1.3:1)); player.attackIdle=0; player.ess-=cost;
  const count=++player.castCount, a=angle(player,aim), crit=player.crit;
  const breakCloak=player.cloak>0;
  const infused=b.elixir&&count%b.elixir===0;
  const resonance=b.boars===2?1.3:1;
  if (b.kind==='fist') {
    shock(a,b.damage*(infused?1.48:1),b.r*resonance*(infused?1.32:1),22*resonance,crit);
  } else {
    for (const spread of infused?[-.26,0,.26]:[0]) projectile(player,a+spread,b.kind,{
      damage:b.damage*(infused?.72:1),r:b.r*(infused?1.22:1),speed:b.kind==='blood'?660:b.kind==='saw'?730:b.pierce?990:840,
      life:b.kind==='saw'?.58:1.45,poise:infused?6:b.kind==='saw'?14:10,
      pierce:b.pierce||infused,crit,main:true,infused,breakCloak,color:infused?'#9bc498':b.color,
      toxin:b.toxin+Number(b.kind==='blood'||b.kind==='saw'||breakCloak),home:b.kind==='blood'?(infused?.55:1.1):0,curve:.22
    });
    if (b.boars&&count%2===0) shock(a,b.damage*.63,41*resonance,22*resonance,crit);
  }
  if (boon('split_moon')) projectile(player,a+(count%2?.16:-.16),'moon',
    {damage:b.damage*.42,speed:840,poise:5,main:true});
  if (b.has('bear_strength')&&count%3===0) {
    const center=offset(player,a,115);
    paint('ring',center,'#d3b379',.54,181);
    for (const e of live()) {
      if (dist(center,e)>147+e.r) continue;
      hitReaction(e,{force:true,main:true,damage:70*b.power,breakCloak});
      damage(e,70*b.power,36,310,center,{crit});
      e.stun=Math.max(e.stun,.28); interrupt(e);
    }
  }
  player.crit=0;
  if (breakCloak) player.cloak=0;
  sound(b.kind==='saw'?'fist':b.kind);
}
function canParry() { return player.guard>0; }
function withinGuard(p) {
  if (build().guardMode==='shell') return dist(player,p)<=112;
  if (build().guardMode==='mist') return dist(player.guardPoint,p)<=151;
  return dist(player,p)<=178&&Math.abs(turn(player.guardAngle,angle(player,p)))<=55*Math.PI/180;
}
function counter(e) {
  if (!e||e.hp<=0||player.countered) return;
  player.countered=true;
  interrupt(e);
  e.shell=0; e.stun=e.stage===2?1.65:1.45; openExecution(e);
  shots=shots.filter(s=>s.owner!==e||!s.hostile||s.reflectable||dist(s,player)>220);
  stats.counters++; restore(22); charge(16+(boon('reflect_fury')?20:0));
  if (e.wineUntil>elapsed) hitReaction(e,{main:true});
  if (build().guardMode==='shell') react('jade',e,color=>{
    player.q=Math.max(0,player.q-1);
    for (let i=0;i<8;i++) projectile(player,angle(player,e)+i*TAU/8,'jade',{damage:42*build().power,pierce:true,life:.72*reactionRange(1),speed:860,r:11,color,toxin:0});
  });
  damage(e,(e.type==='wolf'?94:68)*build().power*(boon('reflect_fury')?1.8:1),100,180,player,{direct:true});
  paint('ring',e,'#d95842',.50,136);
  impactStop(.14,.18); shake=8; callout('破招反噬'); sound('counter');
}
function guard() {
  if (player.q>0) return;
  const b=build();
  player.q=3; player.guard=.42; player.countered=false; player.guardAngle=angle(player,aim);
  player.guardPoint=offset(player,player.guardAngle,Math.min(275,dist(player,aim)));
  if (b.guardMode==='slash') paint('slash',player,'#86c8c3',.43,176,player.guardAngle);
  if (b.guardMode==='shell') {
    player.shield=Math.max(player.shield,1.35);
    const strength={jade_skin:.15,white_jade:.21,canopy:.28}[b.shieldGu];
    player.shieldHp=Math.max(player.shieldHp,player.maxHp*strength*(boon('iron_body')?1.4:1));
    paint('ring',player,'#87b790',.51,112);
  }
  if (b.guardMode==='mist') { player.mistUntil=elapsed+.78; paint('mist',player.guardPoint,'#87b790',.78,151); }
  const targets=live().filter(e=>withinGuard(e));
  const exposed=targets.find(e=>e.shell>0||e.rush||warnings.some(w=>w.owner===e&&!w.fired&&w.eta<=.42));
  if (exposed) counter(exposed);
  for (const o of obstacles) if (withinGuard(o)) strikeTerrain(o,65*b.power,true);
  if (b.guardMode==='mist') for (const e of targets) damage(e,31*b.power,14,50,player.guardPoint,{toxin:3});
  sound(b.guardMode==='shell'?'stone':'dash');
}
function imminent(p) {
  const windowSec=.18+(build().hasPassive('cicada_dormant')&&p.hp<p.maxHp*.2?.04:0);
  return warnings.some(w=>!w.fired&&w.eta<=windowSec&&w.shape!=='cast'&&inWarning(w,p,p.r*.55)) ||
    shots.some(s=>s.hostile&&segmentDistance(p,s.x,s.y,s.x+Math.cos(s.a)*s.speed*windowSec,s.y+Math.sin(s.a)*s.speed*windowSec)<s.r+p.r*.72) ||
    live().some(e=>e.rush&&!e.rush.hit&&segmentDistance(p,e.x,e.y,
      e.x+Math.cos(e.rush.a)*e.rush.speed*windowSec,e.y+Math.sin(e.rush.a)*e.rush.speed*windowSec)<e.r+p.r);
}
function dash(heading) {
  if (player.dash>0) return;
  const b=build(), a=heading??direction()??angle(player,aim), danger=imminent(player);
  player.dash=b.dash; player.inv=.24;
  if (boon('dash_nova')) {
    const origin={x:player.x,y:player.y};
    paint('mist',origin,'#76baae',1.8,127);
    schedule(1.8,()=>{
      paint('bolt',origin,'#76e2cf',.4,127);
      paint('ring',origin,'#94bf97',.46,127);
      sound('thunder');
      for (const e of live()) if (dist(origin,e)<=127+e.r) damage(e,85*b.power,0,0,origin,{toxin:2,combo:false});
      for (const o of obstacles) if (dist(origin,o)<=127+o.r) strikeTerrain(o,85*b.power,true);
    });
  } player.dashAngle=a; player.dashHit=new Set(); player.dashMist=false;
  player.kx=player.ky=0; player.slow=0; player.dashTime=.21; player.dashTrail=0;
  if (b.dashMode==='隐鳞潜步') { player.cloak=.85; player.crit=1.65; }
  if (b.dashMode==='雷翼疾闪') paint('bolt',player,'#a9c9df',.31,126);
  if (danger) {
    stats.dodges++; restore(16); charge(10); player.crit=Math.max(player.crit,1.5);
    paint('ring',player,'#d3b379',.4,89); impactStop(.085); callout('咫尺脱身');
  }
  sound('dash');
}
function stone() {
  if (player.stone>0||player.stones===0) return;
  player.stone=build().stone; player.stones--;
  if (player.free) player.free--;
  else stats.stonesUsed++;
  if (boon('stone_haste')) player.hasteUntil=elapsed+3.5;
  restore(46);
  paint('ring',player,'#d3b379',.6,130); splash(player,'#d3b379',40); sound('stone');
}
function ultimate() {
  if (player.ult<100||cutAction) return;
  const b=build(), a=angle(player,aim);
  const echo=boon('ult_echo')?1.35:1;
  player.ult=boon('ult_echo')?25:0;
  cut(art.blood,b.ultName,'方源 · 流派杀招','',.18,()=>{
    player.inv=Math.max(player.inv,.68);
    shake=10; sound('ult');
    shots=shots.filter(s=>!s.hostile);
    if (b.ultMode==='moon') {
      for (let wave=0;wave<3;wave++) schedule(wave*.15,()=>{
        paint('slash',player,b.color,.45,260,a);
        for (const spread of [-.38,0,.38]) projectile(player,a+spread+(wave-1)*.12,'moon',
          {damage:106*b.power*echo,terrainPower:true,r:65,speed:870,pierce:true,life:1.8,poise:24,home:.54});
        for (const e of live()) damage(e,32*b.power*echo,9,0,player,{combo:false,direct:true});
      });
    } else if (b.ultMode==='force') {
      for (let wave=0;wave<3;wave++) schedule(wave*.17,()=>{
        paint('ring',player,b.color,.53,1190);
        for (const e of live()) damage(e,118*b.power*echo,38,210,player,{combo:false,direct:true});
        for (const o of obstacles) if (ultNode(o)) strikeTerrain(o,118*b.power*echo,true);
      });
    } else {
      const skull=b.ultMode==='skull';
      paint('mist',player,'#b33b2e',.83,1160);
      for (const e of live()) {
        const levels=e.poison; e.poison=0;
        heal(levels*(skull?9:4));
        damage(e,((skull?430:310)*b.power+levels*25)*echo,83,220,player,{combo:false,direct:true});
      }
      for (const o of obstacles) if (ultNode(o)) strikeTerrain(o,(skull?430:310)*b.power*echo,true);
      for (let i=0;i<12;i++) projectile(player,a+i*TAU/12,'blood',
        {damage:89*b.power*echo,terrainPower:true,r:23,speed:770,pierce:true,life:1.65,poise:26,color:'#ca8176'});
    }
  });
}


function segmentDistance(p,x,y,xx,yy) {
  const dx=xx-x,dy=yy-y;
  const u=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(p.x-x-dx*u,p.y-y-dy*u);
}
function inWarning(w,p,pad=0) {
  if (w.shape==='circle') return dist(w,p)<=w.r+pad;
  const dx=p.x-w.x,dy=p.y-w.y, c=Math.cos(w.a),s=Math.sin(w.a);
  const u=dx*c+dy*s, v=-dx*s+dy*c;
  return u>=-pad&&u<=w.length+pad&&Math.abs(v)<=w.r+pad;
}
function weakSpot(w) {
  if (w.shape==='line') return offset(w,w.a,Math.min(145,w.length));
  return w;
}

function warning(owner,shape,p,eta,r,style,extra={}) {
  warnings.push({owner,shape,x:p.x,y:p.y,eta,total:eta,r,style,fired:false,...extra});
}
function castLine(e,eta,style,length,r,p=player) {
  warning(e,'line',e,eta,r,style,{a:angle(e,p),length});
}


const rushSpeeds={rush:920,bite:670,lightRush:950,frostRush:1050,sawRush:1120,ambush:970};
const ranged = new Set(['duelist_combo','warden_counter','enforcer_seal','plague_leech','frost_ten_extreme','blood_sovereign']);
function attackEnemy(e) {
  const i=e.index++, a=angle(e,player), type=e.type, late=e.stage===2;
  const circle=(p,eta,r,style)=>warning(e,'circle',p,eta,r,style);
  const cast=(style,eta=.65)=>warning(e,'cast',e,eta,46,style,{a});
  const rings=(style,n,r,eta=.81)=>{
    for (let k=0;k<n;k++) {
      const p=offset(player,a+k*TAU/Math.max(1,n-1),k===0?0:119);
      p.r=r; confine(p); circle(p,eta+k*.11,r,style);
    }
  };
  e.cool=late?1.02:1.30;
  switch (type) {
    case 'brawler_tutorial':
    case 'brawler':
      if (i%(late?3:2)===(late?2:1)) circle(e,.91,153,'slam');
      else castLine(e,late?.53:.88,'rush',445,43);
      break;
    case 'wolf':
      castLine(e,.52,'bite',180,24);
      e.cool=1.14+(e.id%3)*.19;
      break;
    case 'king':
      if (i%2===0) castLine(e,.89,'lightRush',505,52);
      else rings('thunder',5,55);
      break;
    case 'berserk_shredder':
      if (i%3===2) cast('sawFan');
      else castLine(e,.68,'sawRush',450,34);
      break;
    case 'warden_counter':
    case 'duelist_combo':
      if (i%3===1 || late&&i%3===0) {
        e.shell=2.35;
        cast('retort',.85);
      } else cast('duelFan');
      break;
    case 'ambusher_stealth':
      if (i%3===2&&encounterId==='wang_da') rings('poison',2,81);
      else {
        e.veil=.98;
        e.ambush={t:.98,a:a+(e.id%2?1:-1)*1.12};
      }
      break;
    case 'enforcer_seal':
      if (i%3===0) castLine(e,.78,'chain',605,29);
      else if (i%3===1) cast('needles');
      else rings('iron',late?5:3,71);
      break;
    case 'plague_leech':
      if (i%3===0) rings('poison',3,84);
      else if (i%3===1) cast('bones',.62);
      else castLine(e,.86,'leech',620,32);
      break;
    case 'frost_ten_extreme': {
      const move=(late?['spiral','iceBurst','frostRush','frostFan']:['frostFan','frostRush','iceRing'])[i%(late?4:3)];
      if (move==='frostRush') castLine(e,.66,move,425,34);
      else if (move==='iceRing') rings(move,3,74);
      else if (move==='iceBurst') { circle(e,.84,164,move); rings('iceRing',2,78); }
      else cast(move,move==='spiral'?.87:.63);
      break;
    }
    case 'blood_sovereign':
      if (late&&i%4===0) cast('bloodStorm',.92);
      else if (i%3===0) cast('bats');
      else if (i%3===1) castLine(e,.9,'bloodRiver',790,85);
      else rings('bloodPillar',late?5:3,81,1);
      break;
  }
}
const missiles = {
  duelFan:['moon','#8fc5b5',435,22,3,.22],
  retort:['moon','#87b790',375,27,7,.24],
  sawFan:['saw','#d3b379',495,34,5,.24],
  needles:['bone','#d3b379',510,28,5,.17,'seal'],
  bones:['bone','#ede0c8',460,39,3,.20],
  frostFan:['ice','#8ed8f2',440,36,5,.26],
  bats:['blood','#b33b2e',363,38,7,.27]
};
function enemyShot(e,a,type,speedFactor=1,reflectable=false) {
  const [kind,color,speed,damage,,,debuff]=missiles[type];
  projectile(e,a,kind,{hostile:true,owner:e,pattern:type,reflectable,speed:speed*speedFactor*(encounter.hard?1.13:1)*(reflectable?.85:1),
    r:reflectable?18:type==='sawFan'?17:12,damage:damage*(.88+encounter.def.rank*.12),life:4.2,color,debuff});
}
const areaHits={
  slam:[67,'#d3b379'], thunder:[59,'#d3b379'], arc:[34,'#d3b379'],
  frostMine:[34,'#8ed8f2'], iceRing:[47,'#8ed8f2'], iceBurst:[74,'#8ed8f2'],
  chain:[42,'#d3b379','seal'], leech:[55,'#b33b2e','leech'], bloodRiver:[82,'#b33b2e'],
  poison:[26,'#87a673'], iron:[56,'#d3b379','seal'], bloodPillar:[82,'#b33b2e']
};
function resolveWarning(w) {
  const e=w.owner, style=w.style;
  if (rushSpeeds[style]) {
    if (style==='lightRush'&&e.transformed) callout('狂雷突进');
    e.rush={a:w.a,speed:rushSpeeds[style]*(encounter.hard?1.1:1),left:w.length,style,hit:false,track:0,bends:0,terrainHit:new Set()};
    paint('slash',e,style==='frostRush'?'#8ed8f2':'#b33b2e',.31,105,w.a);
    return;
  }
  if (style==='spiral'||style==='bloodStorm') {
    e.spiral={n:0,emitted:0,t:0,a:w.a,blood:style==='bloodStorm'};
    callout(style==='spiral'?'北冥螺旋冰幕':'血海风暴');
    sound(style==='spiral'?'ice':'thunder');
    return;
  }
  if (missiles[style]) {
    const [,color,,,count,spread]=missiles[style];
    const n=count+(encounter.hard?2:0);
    for (let i=0;i<n;i++) enemyShot(e,w.a+(i-(n-1)/2)*spread,style,1,style!=='duelFan'&&i===Math.floor(n/2));
    paint('slash',e,color,.3,95,w.a);
    sound(style==='frostFan'?'ice':'fist');
    return;
  }
  const [hit,color,debuff]=areaHits[style];
  for (const o of obstacles) if (inWarning(w,o,o.r)) strikeTerrain(o,hit,false);
  if (inWarning(w,player,player.r*.55)) {
    if (canParry()&&withinGuard(weakSpot(w))&&!player.countered) counter(e);
    else resistanceHit(hit,w,color,true,debuff);
  }
  if (w.shape==='line') {
    for (let d=55;d<w.length;d+=92) paint('slash',offset(w,w.a,d),color,.35,w.r,w.a);
    sound('thunder');
    return;
  }
  paint('ring',w,color,.50,w.r*1.25);
  if (style==='slam') paint('ring',w,color,.68,w.r*1.58);
  if (['thunder','arc','bloodPillar'].includes(style)) paint('bolt',w,color,.31,w.r);
  if (style==='iceBurst') for (let i=0;i<12;i++) enemyShot(e,i*TAU/12,'frostFan',.66);
  if (['poison','iceRing','frostMine'].includes(style)) hazards.push({...w,left:style==='poison'?4.2:2.2,tick:0,color});
  splash(w,color,w.r*.55); sound(color==='#8ed8f2'?'ice':'thunder');
}
function updateWarnings(dt) {
  for (const w of warnings.slice()) {
    if (!warnings.includes(w)||w.owner.hp<=0) continue;
    w.eta-=dt;
    if (canParry()&&!player.countered&&w.eta<=.30&&
        (withinGuard(w.owner)||withinGuard(weakSpot(w))||
         build().guardMode==='shell'&&w.shape!=='cast'&&inWarning(w,player,player.r))) {
      counter(w.owner); continue;
    }
    if (w.eta<=0) { w.fired=true; resolveWarning(w); }
  }
  warnings=warnings.filter(w=>!w.fired&&w.owner.hp>0);
  for (const h of hazards) {
    h.left-=dt; h.tick-=dt;
    if (h.left>0&&h.tick<=0&&inWarning(h,player,0)) {
      h.tick=.53;
      resistanceHit(h.style==='poison'?14:9,h,h.color,false,h.style==='poison'?'':'seal');
    }
  }
  hazards=hazards.filter(h=>h.left>0);
}
function enemyUpdate(e,dt) {
  e.flash=Math.max(0,e.flash-dt); e.shell=Math.max(0,e.shell-dt);
  e.dizzy=Math.max(0,e.dizzy-dt); e.veil=Math.max(0,e.veil-dt);
  if (e.poison) {
    e.hp=Math.max(phaseFloor(e),e.hp-e.poison*6.8*dt*(boon('plague_spread')?1.5:1)*
      attackMultiplier()*enemyDamageMultiplier(e));
    e.decay-=dt;
    if (!e.hp) {
      if (build().has('blood_skull')) heal(player.maxHp*.035);
      onEnemyDeath(e); return;
    }
    if (e.decay<=0) e.poison=0;
  }
  if (e.stage===1&&encounter.phase&&e.type!=='wolf'&&e.hp<=e.maxHp*.5) {
    e.stage=2; e.index=0; interrupt(e);
    shots=shots.filter(s=>s.owner!==e||!s.hostile);
    if (e.type==='frost_ten_extreme') e.art=art.frost;
    cut(e.art,encounter.phase,e.name,encounter.line,.55,()=>{
      e.cool=.15; e.stun=0; e.poise=100;
      activateFormation(e);
    });
    return;
  }
  e.x+=e.kx*dt; e.y+=e.ky*dt;
  e.kx*=Math.exp(-9*dt); e.ky*=Math.exp(-9*dt); resolveObstacles(e); confine(e);
  if (e.stun>0) {
    e.stun-=dt;
    if (e.stun<=0) e.poise=100;
    return;
  }
  e.poise=Math.min(100,e.poise+5*dt);
  if (e.ambush) {
    const stealth=e.ambush;
    if (!e.veil) { e.ambush=null; return; }
    shift(e,stealth.a,dt*e.speed*1.65);
    stealth.t-=dt;
    if (stealth.t<=.08) {
      e.ambush=null; e.veil=0;
      const center=offset(player,angle(player,e),35);
      warning(e,'circle',center,.75,85,'slam');
      castLine(e,.75,'ambush',420,32,center);
    }
    return;
  }
  if (e.rush) {
    const r=e.rush, step=Math.min(r.left,r.speed*dt), from={x:e.x,y:e.y};
    const next={...offset(e,r.a,step),r:e.r};
    if (e.transformed&&r.style==='lightRush') {
      const brazier=obstacles.find(o=>o.kind==='fire'&&segmentDistance(o,e.x,e.y,next.x,next.y)<=o.r+e.r+12);
      if (brazier||confine(next)) {
        if (!brazier) { e.x=next.x; e.y=next.y; }
        interrupt(e); e.stun=1.8; e.kx=e.ky=0; openExecution(e);
        if (brazier?.litUntil>elapsed) {
          damage(e,e.maxHp*.06,0,0,brazier,{direct:true,noLeech:true,toxin:0,combo:false,precision:true});
          terrainBurst(brazier,'引狼撞火','fire',182);
        } else {
          paint('bolt',e,'#f0c574',.44,108);
          impactStop(.09); callout('引狼撞阵'); sound('thunder');
        }
        return;
      }
    }
    for (const o of obstacles) {
      if (r.style==='bite'||!solid(o)||r.terrainHit.has(o)||dist(offset(e,r.a,step),o)>=e.r+o.r) continue;
      r.terrainHit.add(o); strikeTerrain(o,85,false);
    }
    e.face=r.a; shift(e,r.a,step); r.left-=step; r.track+=step;
    if (r.track>=110&&(r.style==='lightRush'||r.style==='frostRush')) {
      r.track-=110;
      warning(e,'circle',from,r.style==='lightRush'?.38:.55,r.style==='lightRush'?41:57,r.style==='lightRush'?'arc':'frostMine');
    }
    if (r.style==='sawRush'&&r.track>=125&&r.bends<2) {
      r.track=0; r.bends++; r.a=angle(e,player)+(r.bends===1?.28:-.28);
      enemyShot(e,r.a,'sawFan',.78);
    }
    if (!r.hit&&segmentDistance(player,from.x,from.y,e.x,e.y)<e.r+player.r*.73) {
      r.hit=true;
      if (canParry()&&withinGuard(e)&&!player.countered) counter(e);
      else resistanceHit(r.style==='bite'?23:r.style==='rush'?56:69,e,'#b33b2e',r.style!=='bite');
    }
    if (r.left<=0) e.rush=null;
    return;
  }
  if (e.spiral) {
    const s=e.spiral; s.t-=dt;
    if (s.t<=0) {
      const a=s.a+s.n*(s.blood?.41:.32), type=s.blood?'bats':'frostFan';
      enemyShot(e,a,type,.66,++s.emitted%9===0);
      enemyShot(e,a+Math.PI,type,.66,++s.emitted%9===0);
      if (s.blood||encounter.hard) enemyShot(e,a+2.1,type,.82,++s.emitted%9===0);
      if (s.blood&&s.n%7===0) warning(e,'circle',player,.72,64,'bloodPillar');
      s.n++; s.t+=.075;
      if (s.n>=29) e.spiral=null;
    }
    return;
  }
  if (warnings.some(w=>w.owner===e&&!['arc','frostMine','bloodPillar'].includes(w.style))) return;
  const d=dist(e,player), a=angle(e,player), far=ranged.has(e.type);
  e.face=a; e.cool-=dt*(encounter.hard?1.11:1);
  const reach=e.type==='wolf'?166:far?570:435;
  if (e.cool<=0&&d<=reach) { attackEnemy(e); return; }
  const ideal=e.type==='wolf'?84:far?245:128;
  const heading=d>ideal+31?a:d<ideal-22?a+Math.PI:a+(e.id%2?1:-1)*1.35;
  const route=avoidTerrain(e,heading);
  shift(e,route,e.speed*(e.frostUntil>elapsed?.72:1)*(e.poison?.76:1)*(player.cloak>0?.78:1)*(e.dizzy>0?.55:1)*dt);
}


function avoidTerrain(actor,heading) {
  let best=heading, bestScore=-Infinity;
  for (const bend of [0,.52,-.52,1.04,-1.04,1.57,-1.57]) {
    const a=heading+bend, next=offset(actor,a,78);
    let score=-Math.abs(bend);
    for (const o of obstacles) if (solid(o)&&segmentDistance(o,actor.x,actor.y,next.x,next.y)<o.r+actor.r) {
      score-=5+(dist(o,actor)-dist(o,next))/40;
    }
    if (score>bestScore) { bestScore=score; best=a; }
  }
  return best;
}
function shotTerrain(s) {
  const hits=obstacles.filter(o=>solid(o)&&!s.terrainHit.has(o)&&
    segmentDistance(o,s.px,s.py,s.x,s.y)<=o.r+s.r*.65).sort((a,b)=>dist(a,{x:s.px,y:s.py})-dist(b,{x:s.px,y:s.py}));
  for (const o of hits) {
    s.terrainHit.add(o);
    if (s.hostile) {
      if (s.pierce) continue;
      strikeTerrain(o,s.damage*.3,false);
      splash(o,terrain.color,20);
      s.life=0;
      return true;
    }
    if (s.reflected) strikeTerrain(o,s.damage,true,{force:true});
    else if (s.main||s.terrainPower&&ultNode(o)) strikeTerrain(o,s.damage,true);
    if (!s.pierce&&solid(o)) { s.life=0; return true; }
  }
  return false;
}
function reflect(s) {
  Object.assign(s,{hostile:false,reflected:true,pierce:true,a:angle(s,s.owner),
    speed:s.speed*1.55,r:21,life:1.6,color:'#f0c574'});
  s.hit.clear(); s.terrainHit.clear();
  player.q=Math.max(0,player.q-.8);
  restore(18); charge(14+(boon('reflect_fury')?20:0)); stats.reflects++;
  paint('ring',s,'#f0c574',.42,74); splash(s,'#e6ad62',29);
  impactStop(.11,.16); callout('借力打力'); sound('counter');
}
function updateShots(dt) {
  const frame=shots.slice();
  for (const s of frame) {
    if (s.life<=0||!shots.includes(s)) continue;
    s.life-=dt; s.age+=dt;
    if (s.reflected&&s.owner.hp>0&&!s.hit.has(s.owner.id)) s.a=angle(s,s.owner);
    if (s.home) {
      let closest=null, score=Infinity;
      for (const e of live()) {
        const bend=Math.abs(turn(s.a,angle(s,e))), d=dist(s,e);
        if (bend<1.24&&d<score) { closest=e; score=d; }
      }
      s.a+=closest?clamp(turn(s.a,angle(s,closest)),-s.home*dt,s.home*dt):s.curve*dt;
    }
    s.px=s.x; s.py=s.y;
    s.x+=Math.cos(s.a)*s.speed*dt; s.y+=Math.sin(s.a)*s.speed*dt;
    if (!s.tail.length||dist(s,s.tail[0])>14) {
      s.tail.unshift({x:s.x,y:s.y,a:s.a});
      if (s.tail.length>10) s.tail.pop();
    }
    if (s.x < -90||s.x>W+90||s.y < -90||s.y>H+90) s.life=0;
    const parried=s.hostile&&canParry()&&(withinGuard(s)||withinGuard({x:s.px,y:s.py}));
    if (parried&&s.reflectable) { reflect(s); continue; }
    if (shotTerrain(s)) continue;
    if (s.hostile) {
      if (parried) {
        s.life=0; splash(s,'#8ed8f2',16); counter(s.owner);
      } else if (segmentDistance(player,s.px,s.py,s.x,s.y)<player.r*.70+s.r*.70) {
        s.life=0; resistanceHit(s.damage,s,s.color,false,s.debuff);
      }
    } else if (s.reflected) {
      const e=s.owner;
      if (e.hp>0&&!s.hit.has(e.id)&&segmentDistance(e,s.px,s.py,s.x,s.y)<=e.r+s.r) {
        s.hit.add(e.id);
        const amount=e.type==='wolf'?e.hp+99:Math.round(clamp(120*build().power,e.maxHp*.065,e.maxHp*.08));
        damage(e,amount*(boon('reflect_fury')?1.8:1),42,0,s,
          {toxin:0,combo:false,direct:true,precision:true,lethal:e.type==='wolf'});
        sound('counter');
      }
    } else {
      for (const e of live()) {
        if (s.hit.has(e.id)||segmentDistance(e,s.px,s.py,s.x,s.y)>e.r+s.r) continue;
        s.hit.add(e.id);
        const crit=s.crit||rollBoonCrit();
        if (s.main) hitReaction(e,{...s,crit:crit>1,force:s.kind==='fist'});
        damage(e,s.damage,s.poise,s.knock,s,{crit,toxin:s.toxin,leech:s.kind==='blood'});
        sound('hit');
        if (!s.pierce) { s.life=0; break; }
      }
    }
  }
  shots=shots.filter(s=>s.life>0);
}
function separateEnemies(hostiles) {
  for (let i=0;i<hostiles.length;i++) for (let j=i+1;j<hostiles.length;j++) {
    const a=hostiles[i],b=hostiles[j], d=dist(a,b), gap=a.r+b.r+4;
    if (d>=gap||a.rush||b.rush) continue;
    const face=d>.01?angle(a,b):a.id;
    shift(a,face+Math.PI,(gap-d)*.5);
    shift(b,face,(gap-d)*.5);
  }
}


function steer() {
  const p=player, b=build();
  const target=live().sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if (!target||opening>0) { held=false; return; }
  const focus=obstacles.filter(o=>solid(o)&&(formationNode(o)||o.kind==='blood'&&target.transformed||
      o.kind==='frost'&&frostDepth>=65&&isFrostBoss(target))).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  const execution=target.executeUntil>elapsed, goal=execution?target:focus||target;
  aim.x=goal.x; aim.y=goal.y;
  const a=angle(p,goal), d=dist(p,goal), ideal=execution?85:b.kind==='fist'?150:b.kind==='saw'?212:258;
  const desired=d>ideal+(execution?10:38)?a:d<ideal-42?a+Math.PI:a+Math.PI*.54;
  let bestAngle=desired, best=-Infinity;
  for (let i=0;i<12;i++) {
    const heading=desired+i*TAU/12, next={...offset(p,heading,105),r:p.r};
    const wall=confine(next);
    let score=15*Math.cos(turn(desired,heading))-(wall?17:0);
    if (frostDepth) score-=Math.max(0,12-frostClearance(next))*.62;
    for (const o of obstacles) {
      if (solid(o)&&segmentDistance(o,p.x,p.y,next.x,next.y)<p.r+o.r) score-=26;
      if (springActive(o)&&dist(next,o)<o.r+24) score-=24;
      if (o.litUntil>elapsed&&dist(next,o)<172) score+=9;
    }
    for (const w of warnings) if (w.shape!=='cast'&&inWarning(w,next,30)) score-=30*(1.2-w.eta*.4);
    for (const h of hazards) if (inWarning(h,next,18)) score-=28;
    for (const s of shots) if (s.hostile&&segmentDistance(next,s.x,s.y,
      s.x+Math.cos(s.a)*s.speed*.31,s.y+Math.sin(s.a)*s.speed*.31)<s.r+26) score-=25;
    if (score>best) { best=score; bestAngle=heading; }
  }
  const incoming=imminent(p);
  const lethal=shots.find(s=>s.hostile&&s.reflectable&&segmentDistance(p,s.x,s.y,
    s.x+Math.cos(s.a)*s.speed*.18,s.y+Math.sin(s.a)*s.speed*.18)<s.r+p.r+22);
  if (p.q<=0&&(lethal||target.shell>0||incoming||warnings.some(w=>w.owner===target&&w.eta<=.30))) {
    aim.x=(lethal||target).x; aim.y=(lethal||target).y;
    guard(); aim.x=goal.x; aim.y=goal.y;
  }
  if (execution&&d<=125) fireBuffer=.18;
  else if (incoming&&!p.countered&&p.dash<=0) dash(bestAngle);
  if (p.stones&&p.ess<p.maxEss*.36) stone();
  if (p.ult>=100) ultimate();
  if (p.ess<p.maxEss*.12) p.recovering=true;
  if (p.ess>p.maxEss*.44) p.recovering=false;
  const interact=!execution&&!focus&&obstacles.find(o=>solid(o)&&dist(o,p)<225&&(o.kind==='fire'&&elapsed>=o.readyAt||o.maxHp&&(o.kind==='blood'||dist(o,target)<175))&&segmentDistance(o,p.x,p.y,aim.x,aim.y)<o.r+90);
  if (interact) { aim.x=interact.x; aim.y=interact.y; }
  held=!p.recovering&&d<(b.kind==='fist'?283:b.kind==='saw'?418:950);
  return bestAngle;
}
const timerKeys=['attack','q','dash','stone','guard','shield','inv','cloak','flash','comboTime','slow','aura'];
function update(dt) {
  elapsed+=dt;
  const b=build(), p=player;
  for (const key of timerKeys) p[key]=Math.max(0,p[key]-dt);
  if (!p.shield) p.shieldHp=0;
  if (!p.guard) p.countered=false;
  if (!p.comboTime) p.combo=0;
  fireBuffer=Math.max(0,fireBuffer-dt);
  p.attackIdle+=dt;
  restore((p.attackIdle>.62?11:3.8)*b.regen*(inFire(p)?1.20:1)*dt);
  const move=auto?steer():direction();
  if (cutAction) return;
  p.face=angle(p,aim);
  p.x+=p.kx*dt; p.y+=p.ky*dt;
  p.kx*=Math.exp(-12*dt); p.ky*=Math.exp(-12*dt); resolveObstacles(p); confine(p);
  if (p.dashTime>0) {
    const from={x:p.x,y:p.y};
    shift(p,p.dashAngle,885*Math.min(dt,p.dashTime));
    p.dashTime=Math.max(0,p.dashTime-dt);
    p.dashTrail-=dt;
    if (p.dashTrail<=0) { paint('ghost',p,b.color,.28,25); p.dashTrail=.047; }
    executeNearby(from);
    if (b.dashMode==='蛮猪撞阵'||b.dashMode==='雷翼疾闪') for (const e of live()) {
      if (p.dashHit.has(e.id)||dist(e,p)>p.r+e.r+26) continue;
      p.dashHit.add(e.id);
      const thunder=b.dashMode==='雷翼疾闪';
      if (thunder&&e.poison) thunderReaction(e);
      if (!thunder) hitReaction(e,{force:true,damage:49*b.power});
      damage(e,(thunder?32:49)*b.power,28,thunder?105:520,p);
      if (thunder) { e.dizzy=.82; paint('bolt',e,'#a9c9df',.28,93); }
    }
    if (b.dashMode==='雷翼疾闪'&&p.mistUntil>elapsed&&!p.dashMist&&
      segmentDistance(p.guardPoint,from.x,from.y,p.x,p.y)<=reactionRange(151)) {
      const target=live().filter(e=>dist(e,p)<=reactionRange(330)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
      if (target) { p.dashMist=true; thunderReaction(target); }
    }
  } else if (move!=null) {
    const iron=obstacles.some(o=>o.kind==='iron_pillar'&&solid(o)&&dist(o.boss,p)>360);
    shift(p,move,b.speed*(iron?.86:1)*(inFrost(p)?.72:1)*(p.slow>0?.52:1)*
      (obstacles.some(o=>springActive(o)&&dist(o,p)<o.r)?.82:1)*dt);
    if (Math.floor(elapsed*23)!==Math.floor((elapsed-dt)*23)) {
      paint('fleck',offset(p,move+Math.PI,19),'#8a6f45',.35,14,move+Math.PI);
    }
  }
  if (opening>0) {
    opening=Math.max(0,opening-dt);
    return;
  }
  const pillar=obstacles.find(o=>o.kind==='iron_pillar'&&solid(o)&&dist(o.boss,p)>360);
  if (pillar) shift(p,angle(p,pillar.boss),58*dt);
  if (inFrost(p)) {
    const cold=Math.min(p.hp,12*dt*(boon('all_in')?1.2:1));
    p.hp-=cold; stats.damageTaken+=cold;
    if (p.hp<=0) { finish('defeat'); return; }
  }
  if (held||fireBuffer>0) mainAttack();
  if (b.has('hairy_zombie')&&p.aura<=0) {
    p.aura=.6;
    for (const e of live()) if (dist(e,p)<95+e.r) {
      paint('mist',p,'#87a673',.38,95);
      damage(e,16*b.power,5,0,p,{combo:false,toxin:Math.max(1,b.toxin)});
    }
  }
  const due=tasks.filter(t=>t.at<=elapsed);
  tasks=tasks.filter(t=>t.at>elapsed);
  for (const task of due) task.action();
  updateTerrain(dt); updateWarnings(dt); updateShots(dt);
  const hostiles=live();
  for (const e of hostiles) {
    if (e.hp>0) enemyUpdate(e,dt);
    if (cutAction) break;
  }
  separateEnemies(hostiles.filter(e=>e.hp>0));
  if (p.hp<=0) finish('defeat');
  else if (!live().length) {
    if (encounter.waves&&(wave<encounter.waves.length||encounter.type==='king'&&wave===1)) {
      intermission+=dt;
      if (intermission>=1.05) {
        wave++; intermission=0; opening=.85;
        deploy(); callout(encounter.type==='king'?'雷冠头狼入阵':'兽群再起');
      }
    } else finish('victory');
  }
}
function togglePause() {
  if (!active) return;
  phase=phase==='battle'?'paused':'battle';
  clearInput(); prior=null;
  if (active.headless) return;
  $('pause').textContent=phase==='paused'?'继续 (P)':'暂停 (P)';
  $('paused').hidden=phase!=='paused';
}
const gameplayKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','Space','ShiftLeft','ShiftRight','KeyE','KeyR']);
function listen(target,event,handler) {
  target.addEventListener(event,handler);
  active.listeners.push([target,event,handler]);
}
function pointer(event) {
  if (!view) return;
  const bounds=canvas.getBoundingClientRect();
  aim.x=clamp((event.clientX-bounds.left-view.x)/view.scale,0,W);
  aim.y=clamp((event.clientY-bounds.top-view.y)/view.scale,0,H);
}
function keydown(event) {
  const key=event.code;
  if (key==='Tab') {
    const controls=[...document.getElementById('combat-modal').querySelectorAll('button:not(:disabled)')].filter(el=>el.getClientRects().length);
    const next=controls.indexOf(document.activeElement)+(event.shiftKey?-1:1);
    if (next<0||next>=controls.length||!document.getElementById('combat-modal').contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey?controls.at(-1):controls[0])?.focus();
    }
    return;
  }
  if (key==='KeyP'||key==='Escape') {
    event.preventDefault();
    if (!event.repeat) togglePause();
    return;
  }
  if (!gameplayKeys.has(key)) return;
  event.preventDefault();
  if (phase!=='battle'||auto) return;
  keys.add(key);
  if (event.repeat||cutAction||opening>0) return;
  if (key==='KeyQ') guard();
  if (key==='KeyE') stone();
  if (key==='KeyR') ultimate();
  if (key==='Space'||key.startsWith('Shift')) dash();
}
function mount() {
  const modal=document.getElementById('combat-modal');
  canvas=$('field'); ctx=canvas.getContext('2d');
  const b=build();
  for (const src of [...Object.values(art),encounter.img,encounter.minionArt,encounter.def.stage]) loadImage(src);
  window.GzrAudio?.setMood?.('combat',{enemyId:encounterId,tier:encounter.def.audioTier});
  $('heading').textContent=encounter.def.name;
  $('stage').textContent=[active.roundLabel,terrain?terrain.name+' · '+terrain.hint:encounter.def.stageName].filter(Boolean).join(' ｜ ');
  $('synergy').textContent=b.synergies.map(r=>r.name).join(' · ');
  $('synergy').hidden=!b.synergies.length;
  $('heading').title=encounter.def.title;
  $('heading').dataset.tacticHint=encounter.def.tacticHint||'';
  $('notice').textContent='';
  $('notice').classList.remove('counter-mark');
  $('cut').hidden=true; $('paused').hidden=true;
  $('pause').textContent='暂停 (P)';
  $('auto').setAttribute('aria-pressed','false');
  $('auto').disabled=active.tutorial;
  $('auto').title=active.tutorial?'高碗首战需亲自出手':'自动走位与催蛊';
  let guide=!seenGuide||(active.tutorial&&!seenGao);
  try { guide=!localStorage.getItem('gzr-arena-guide')||(active.tutorial&&!seenGao); } catch {}
  guide=guide&&!active.spar;
  active.guide=guide;
  seenGuide=true;
  if (active.tutorial) seenGao=true;
  if (guide) {
    try { localStorage.setItem('gzr-arena-guide','1'); } catch {}
  }
  $('guide').hidden=!guide;
  $('hunger').hidden=!b.hunger;
  $('hunger').textContent=b.hunger?'群蛊饥乏 · 威能与回元下降':'';
  configureSlots(); hud();
  listen($('skip'),'click',()=>{ active.guide=false; $('guide').hidden=true; });
  listen($('pause'),'click',togglePause);
  listen($('resume'),'click',togglePause);
  listen($('flee'),'click',()=>finish('flee'));
  listen($('auto'),'click',()=>{
    auto=!auto; clearInput(); $('auto').setAttribute('aria-pressed',String(auto));
  });
  listen(window,'keydown',keydown);
  listen(window,'keyup',event=>keys.delete(event.code));
  listen(window,'mousemove',pointer);
  listen(window,'mousedown',event=>{
    if (event.target!==canvas||phase!=='battle'||auto) return;
    pointer(event);
    if (event.button===0) { held=true; fireBuffer=.18; }
    if (event.button===2&&!cutAction&&opening<=0) guard();
  });
  listen(window,'mouseup',event=>{ if (event.button===0) held=false; });
  listen(window,'blur',()=>{ clearInput(); if (phase==='battle') togglePause(); });
  listen(window,'resize',resize);
  listen(canvas,'contextmenu',event=>event.preventDefault());
  modal.classList.add('open');
  if (typeof MutationObserver!=='undefined') {
    active.observer=new MutationObserver(()=>{
      if (!modal.classList.contains('open')) finish('flee');
    });
    active.observer.observe(modal,{attributes:true,attributeFilter:['class']});
  }
  if (typeof ResizeObserver!=='undefined') {
    active.resizer=new ResizeObserver(()=>{ if (active&&canvas) resize(); });
    active.resizer.observe(canvas);
  }
  canvas.focus({preventScroll:true});
  resize();
  raf=requestAnimationFrame(frame);
}
function advance(dt) {
  if (phase!=='battle') return;
  world+=dt;
  if (cutAction) {
    cutUntil-=dt;
    if (cutUntil<=0) {
      const action=cutAction;
      cutAction=null;
      if (!active.headless) $('cut').hidden=true;
      action();
    }
  } else {
    const slowed=Math.min(freeze,dt);
    freeze=Math.max(0,freeze-dt);
    const sim=dt-slowed+slowed*timeScale;
    const steps=Math.ceil(sim*120);
    for (let i=0;i<steps&&phase==='battle'&&!cutAction;i++) update(sim/steps);
  }
  if (!active) return;
  shake*=Math.exp(-9*dt);
  for (const f of effects) f.life-=dt;
  effects=effects.filter(f=>f.life>0);
  if (!active.headless&&noticeUntil&&world>noticeUntil) {
    noticeUntil=0; $('notice').textContent='';
  }
}
function frame(ms) {
  raf=null;
  const fight=active;
  if (!fight) return;
  if (!document.getElementById('combat-modal').classList.contains('open')) { finish('flee'); return; }
  const dt=prior===null?0:Math.min(.04,(ms-prior)/1000)*fight.speed;
  prior=ms;
  advance(dt);
  if (active!==fight) return;
  if (world>=hudAt) { hud(); hudAt=world+.045; }
  render();
  raf=requestAnimationFrame(frame);
}



const slots=[];
function configureSlots() {
  const b=build();
  $('rot-slots').replaceChildren();
  slots.length=0;
  const actions=[
    [b.attackGu,'左键',b.attackGu?D.GU_DB[b.attackGu].name:'焦墨拳风','拳'],
    [b.shieldGu||b.poisonGu,'Q / 右键',b.guardName,'破'],
    [b.has('thunder_wings')?'thunder_wings':b.has('stealth_scales')?'stealth_scales':b.boars?(b.has('white_boar')?'white_boar':'black_boar'):null,'Space',b.dashMode,'步'],
    [null,'E','捏碎元石','元'],
    [b.has('blood_skull')?'blood_skull':b.attackGu,'R',b.ultName,'杀']
  ];
  for (const [id,key,name,fallback] of actions) {
    const cell=document.createElement('div'), input=document.createElement('kbd');
    const label=document.createElement('small'), sweep=document.createElement('span');
    const icon=document.createElement(id?'img':'span');
    if (id) { icon.src=D.GU_DB[id].img; icon.alt=''; }
    else { icon.className='cb-slot-mark'; icon.textContent=fallback; }
    cell.className='cb-action-slot'; input.textContent=key; label.textContent=name;
    sweep.className='cb-sweep'; cell.append(icon,input,label,sweep);
    $('rot-slots').append(cell); slots.push({cell,sweep});
  }
  $('specimens').replaceChildren(...b.ids.map(id=>{
    const icon=document.createElement('img');
    icon.src=D.GU_DB[id].img; icon.alt=icon.title=D.GU_DB[id].name;
    return icon;
  }));
}
function hud() {
  const b=build(), p=player, hostiles=live(), boss=hostiles.find(e=>e.type!=='wolf');
  const waveCap = encounter.waves ? encounter.waves[wave - 1] : hostiles.length;
  const waveMax = enemies.filter(e => e.type === 'wolf').slice(-Math.max(1, waveCap || hostiles.length)).reduce((sum, e) => sum + e.maxHp, 0) || 1;
  const hp = boss ? boss.hp / boss.maxHp : hostiles.length ? hostiles.reduce((sum, e) => sum + e.hp, 0) / waveMax : 0;
  $('boss-phase').textContent=opening>0?'起势蓄力':boss?(boss.executeUntil>elapsed?'朱砂破印 · 近身处决':boss.severedUntil>elapsed?'血脉断绝':boss.stun>0?'破防':boss.shell>0?'反震罩':boss.stage===2?(encounter.phase||'杀意炽盛'):'交锋'):
    hostiles.length?'第 '+wave+' 波 · 余 '+hostiles.length:'战阵将变';
  $('boss-hp').style.width=100*clamp(hp,0,1)+'%';
  $('boss-poise').style.width=(boss?boss.poise:0)+'%';
  $('health').style.width=100*p.hp/p.maxHp+'%';
  $('essence').style.width=100*p.ess/p.maxEss+'%';
  $('hp-text').textContent=Math.ceil(p.hp)+' / '+p.maxHp;
  $('ess-text').textContent=Math.floor(p.ess)+' / '+p.maxEss;
  $('stones').textContent='[E] 元石 ×'+p.stones+(active.spar?' · 演武赠石':p.free?' · 教学赠石':'');
  $('combo').textContent='连击 '+p.combo;
  const left=[p.attack,p.q,p.dash,p.stone,100-p.ult], full=[b.rate,3,b.dash,b.stone,100];
  slots.forEach(({cell,sweep},i)=>{
    const usable=left[i]<=0&&(i!==3||p.stones>0)&&(i!==0||p.ess>=p.maxEss*b.cost/100);
    cell.classList.toggle('ready',usable);
    sweep.hidden=usable;
    sweep.style.setProperty('--arc',360*(i===4?p.ult/100:clamp(left[i]/full[i],0,1))+'deg');
    sweep.textContent=i===4?Math.floor(p.ult)+'%':i===3&&!p.stones?'0':left[i]>0?left[i].toFixed(1):'';
  });
  if (active.guide) {
    const hints=['WASD 走位避红墨','左键瞄准催蛊','红光临身按 Space 闪避或 Q 破招','真元不足按 E 捏碎元石'];
    if (guideStep===0&&keys.size) guideStep=1;
    if (guideStep===1&&p.castCount) guideStep=2;
    if (guideStep===2&&(p.dash>0||p.q>0)) guideStep=3;
    if (guideStep===3&&p.stone>0) guideStep=4;
    $('guide-step').textContent=active.tutorial&&guideStep<4?'高碗首战 · '+hints[guideStep]:'';
  }
}


// Rendering. World-space drawing is isolated from the fixed DOM HUD.
const scenery=Array.from({length:165},(_,i)=>({
  x:((i*197.37)%1),y:((i*121.713)%1),size:4+(i%11)*1.4,speed:145+(i%17)*14
}));
function resize() {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dpr=window.devicePixelRatio||1;
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  const side=12, top=4, bottom=4;
  const scale=Math.max(.1,Math.min((w-2*side)/W,(h-top-bottom)/H));
  view={w,h,dpr,scale,x:(w-W*scale)/2,y:top+(h-top-bottom-H*scale)/2};
}
function cover(img,x,y,w,h) {
  const ratio=Math.max(w/img.width,h/img.height);
  const sw=w/ratio,sh=h/ratio;
  ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}
function arc(x,y,r,start=0,end=TAU) {
  ctx.beginPath(); ctx.arc(x,y,r,start,end);
}
function octagon(pad,vertical=pad,begin=true) {
  const x=38+pad,y=29+vertical,r=W-x,b=H-y,k=77+Math.SQRT2*pad-pad-vertical;
  if (begin) ctx.beginPath();
  ctx.moveTo(x+k,y); ctx.lineTo(r-k,y); ctx.lineTo(r,y+k);
  ctx.lineTo(r,b-k); ctx.lineTo(r-k,b); ctx.lineTo(x+k,b);
  ctx.lineTo(x,b-k); ctx.lineTo(x,y+k); ctx.closePath();
}
function tintedScenery(key) {
  const source=images[key];
  if (!source) return null;
  if (!sceneryArt[key]) {
    sceneryArt[key]=['saturate(.38) brightness(.44)','saturate(.34) brightness(.64)'].map(filter=>{
      const surface=document.createElement('canvas');
      const scale=Math.min(1,1600/source.width);
      surface.width=Math.round(source.width*scale);surface.height=Math.round(source.height*scale);
      const layer=surface.getContext('2d');
      layer.filter=filter;layer.drawImage(source,0,0,surface.width,surface.height);
      return surface;
    });
  }
  return sceneryArt[key];
}
function ground() {
  const {w,h,dpr}=view, bg=tintedScenery(encounter.def.stage);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#120f0d'; ctx.fillRect(0,0,w,h);
  if (images[art.table]) {
    ctx.globalAlpha=.16; cover(images[art.table],0,0,w,h); ctx.globalAlpha=1;
  }
  if (bg) cover(bg[0],0,0,w,h);
  const shade=ctx.createRadialGradient(w*.5,h*.47,h*.09,w*.5,h*.47,w*.59);
  shade.addColorStop(0,'#120f0d26'); shade.addColorStop(1,'#100c0ae8');
  ctx.fillStyle=shade; ctx.fillRect(0,0,w,h);
  if (encounter.def.stage.includes('wolf_tide')&&world%8<.21) {
    ctx.fillStyle='#d4c5a522'; ctx.fillRect(0,0,w,h);
  }
  ctx.save();
  ctx.translate(view.x,view.y); ctx.scale(view.scale,view.scale);
  if (shake>.08&&phase==='battle') ctx.translate(Math.sin(world*173)*shake,Math.sin(world*131)*shake*.58);
  octagon(0); ctx.fillStyle='#150f0bb4'; ctx.fill(); ctx.strokeStyle='#8a6f45b0'; ctx.lineWidth=2; ctx.stroke();
  octagon(6); ctx.strokeStyle='#d3b37942'; ctx.lineWidth=1; ctx.stroke();
  ctx.save();
  octagon(8); ctx.clip();
  if (bg) {
    ctx.globalAlpha=.27;
    cover(bg[1],38,29,W-76,H-58); ctx.globalAlpha=1;
  }
  const gradient=ctx.createRadialGradient(W/2,H/2,83,W/2,H/2,552);
  gradient.addColorStop(0,'#14100c52'); gradient.addColorStop(1,'#120e0bdc');
  ctx.fillStyle=gradient; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#d3b37923'; ctx.lineWidth=1;
  arc(560,340,224); ctx.stroke();
  arc(560,340,232); ctx.stroke();
  arc(560,340,110); ctx.stroke();
  for (let i=0;i<48;i++) {
    const a=i*TAU/48, inner=offset({x:560,y:340},a,i%4?229:218),outer=offset({x:560,y:340},a,236);
    ctx.beginPath(); ctx.moveTo(inner.x,inner.y); ctx.lineTo(outer.x,outer.y); ctx.stroke();
  }
  ctx.strokeStyle='#a68b581c';
  for (let x=80;x<W;x+=80) {ctx.beginPath();ctx.moveTo(x,42);ctx.lineTo(x,H-42);ctx.stroke();}
  for (let y=60;y<H;y+=70) {ctx.beginPath();ctx.moveTo(44,y);ctx.lineTo(W-44,y);ctx.stroke();}
  ctx.restore();
  ctx.font='12px SimSun, serif'; ctx.textAlign='center'; ctx.fillStyle='#c9b99c8c';
  ctx.fillText(opening>0?'收 息 起 势':'青 茅 演 武',560,56);
}
function weather() {
  ctx.restore();
  const {w,h}=view, snow=encounter.type==='frost_ten_extreme', storm=encounter.def.stage.includes('wolf_tide');
  ctx.beginPath();
  for (const p of scenery.slice(0,storm?165:snow?113:96)) {
    const speed=snow?p.speed*.19:p.speed*(storm?1.9:1);
    const y=(p.y*h+world*speed)%(h+35)-18;
    const x=((p.x*w+world*(snow?33:44)+Math.sin(world+p.y*12)*(snow?13:0))%w);
    ctx.moveTo(x,y);
    ctx.lineTo(x+(snow?1.8:p.size*.29),y+(snow?1.8:p.size));
  }
  ctx.strokeStyle=snow?'#c9ecf290':storm?'#b1c3c275':'#cfcdad68';
  ctx.lineWidth=snow?1.3:.8; ctx.stroke();
}
function telegraph(w) {
  const ratio=clamp(1-w.eta/w.total,0,1), final=w.eta<=.18;
  ctx.save(); ctx.translate(w.x,w.y);
  const edge=final?'#ef9b81':'#a13e2e';
  ctx.fillStyle='#a52e2836'; ctx.strokeStyle=edge; ctx.lineWidth=final?2.4:1.5;
  if (w.shape!=='line') {
    arc(0,0,w.r); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#d24b374e'; arc(0,0,w.r*ratio); ctx.fill();
    ctx.setLineDash([13,6,2,7]); arc(0,0,w.r-5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(-8,0); ctx.lineTo(8,0);ctx.moveTo(0,-8);ctx.lineTo(0,8);ctx.stroke();
  } else {
    ctx.rotate(w.a);
    ctx.beginPath(); ctx.moveTo(0,-w.r*.72);ctx.lineTo(w.length-18,-w.r);
    ctx.lineTo(w.length,0);ctx.lineTo(w.length-18,w.r);ctx.lineTo(0,w.r*.72);ctx.closePath();
    ctx.fill();ctx.stroke();ctx.clip();
    ctx.fillStyle='#d24b3757'; ctx.fillRect(0,-w.r,w.length*ratio,w.r*2);
    ctx.strokeStyle='#ed766456'; ctx.lineWidth=1.2;
    for (let i=13;i<w.length;i+=23) {
      ctx.beginPath(); ctx.moveTo(i,-w.r);ctx.lineTo(i+24,w.r);ctx.stroke();
    }
    if (w.style==='lightRush') {
      ctx.beginPath();ctx.moveTo(0,0);
      for (let x=16;x<w.length;x+=16) ctx.lineTo(x,Math.sin(x*.22)*w.r*.37);
      ctx.stroke();
    }
    ctx.strokeStyle=edge;ctx.beginPath();ctx.moveTo(w.length*ratio,-w.r);ctx.lineTo(w.length*ratio,w.r);ctx.stroke();
    if (w.style==='lightRush'&&w.owner.transformed) for (const x of [18,w.length-26]) {
      ctx.strokeStyle='#f0c574'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(x+4,-17); ctx.lineTo(x-6,1); ctx.lineTo(x+6,-2); ctx.lineTo(x-3,16); ctx.stroke();
    }
  }
  ctx.restore();
}
const kingCrop=[.819,.65,.33];
function wolfMark(r) {
  ctx.beginPath(); ctx.moveTo(-.74*r,-.66*r);ctx.lineTo(-.29*r,-.41*r);
  ctx.lineTo(.28*r,-.41*r);ctx.lineTo(.74*r,-.66*r);ctx.lineTo(.56*r,.07*r);
  ctx.lineTo(.22*r,.59*r);ctx.lineTo(0,.73*r);ctx.lineTo(-.22*r,.59*r);ctx.lineTo(-.56*r,.07*r);ctx.closePath();
  ctx.fillStyle='#767669';ctx.fill();ctx.strokeStyle='#c9b99c';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle='#201b16';ctx.beginPath();ctx.moveTo(-r*.48,-r*.06);ctx.lineTo(0,r*.12);
  ctx.lineTo(r*.48,-r*.06);ctx.lineTo(r*.19,r*.53);ctx.lineTo(-r*.19,r*.53);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#d3b379';ctx.beginPath();ctx.moveTo(-r*.44,0);ctx.lineTo(-r*.18,r*.12);ctx.moveTo(r*.44,0);ctx.lineTo(r*.18,r*.12);ctx.stroke();
}
function token(e,isPlayer=false) {
  const r=e.r, src=isPlayer?art.fang:e.art, img=images[src];
  const moving=isPlayer?(direction()!==null||e.dashTime>0):!e.stun;
  ctx.save(); ctx.translate(e.x,e.y);
  ctx.fillStyle='#090605aa';ctx.beginPath();ctx.ellipse(3,9,r+9,r*.72,0,0,TAU);ctx.fill();
  if (moving) ctx.translate(0,Math.sin(elapsed*25+e.x*.06)*1.15);
  if (isPlayer&&e.cloak>0) ctx.globalAlpha=.70;
  if (!isPlayer&&e.veil>0) ctx.globalAlpha=.36;
  arc(0,0,r); const face=ctx.createLinearGradient(0,-r,0,r);
  face.addColorStop(0,'#594936');face.addColorStop(1,'#16110e');
  ctx.fillStyle=face;ctx.fill();
  ctx.save();arc(0,0,r-2);ctx.clip();
  if (img) {
    const [cx,cy,span]=e.type==='king'?kingCrop:src.includes('/tokens/')?[.5,.5,.9]:[.5,.33,.49];
    const size=Math.min(img.width,img.height*span);
    const x=clamp(img.width*cx-size/2,0,img.width-size);
    const y=clamp(img.height*cy-size/2,0,img.height-size);
    ctx.drawImage(img,x,y,size,size,-r,-r,2*r,2*r);
  } else if ((e.type==='wolf'||e.type==='king')&&e.name!=='野猪') wolfMark(r);
  else {
    ctx.font='bold '+r+'px SimSun, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ede0c8';
    ctx.fillText(isPlayer?'方':e.name.slice(-1),0,1);
  }
  if (e.flash>0) {ctx.fillStyle='#ede0c8a2';ctx.fillRect(-r,-r,r*2,r*2);}
  ctx.restore();
  const casting=!isPlayer&&(warnings.find(w=>w.owner===e)||(opening>0?{eta:opening,total:.85}:null));
  ctx.strokeStyle=casting?(Math.sin(world*27)>0?'#d95842':'#913a2f'):'#8a6f45';
  ctx.lineWidth=2;arc(0,0,r+1);ctx.stroke();
  ctx.shadowColor='#d3b379'; ctx.shadowBlur=6;
  ctx.lineWidth=1.5;ctx.strokeStyle=casting?'#e09870':'#d3b379';arc(0,0,r-2);ctx.stroke();
  ctx.shadowBlur=0;
  if (!isPlayer&&e.shell>0) { ctx.strokeStyle='#87b790'; arc(0,0,r+7); ctx.stroke(); }
  if (casting) {
    ctx.fillStyle='#1b120e';ctx.fillRect(-r,-r-13,r*2,4);
    ctx.fillStyle='#d95842';ctx.fillRect(-r,-r-13,r*2*clamp(1-casting.eta/casting.total,0,1),4);
  }
  if (isPlayer) {
    ctx.strokeStyle=build().color;ctx.lineWidth=2;
    arc(0,0,r+5,e.face-.52,e.face+.52);ctx.stroke();
    if (e.shield>0) {ctx.strokeStyle='#68b878';arc(0,0,r+11);ctx.stroke();}
  } else if (e.poison>0) {
    ctx.strokeStyle='#68b878';ctx.lineWidth=2;arc(0,0,r+5,Math.PI*.1,Math.PI*(.1+e.poison/6));ctx.stroke();
  }
  ctx.restore();
}
function blade(r) {
  ctx.beginPath();ctx.moveTo(-.78*r,-1.28*r);
  ctx.bezierCurveTo(1.17*r,-.95*r,1.17*r,.95*r,-.78*r,1.28*r);
  ctx.bezierCurveTo(.22*r,.63*r,.22*r,-.63*r,-.78*r,-1.28*r);ctx.closePath();
}
function shotArt(s) {
  if (s.reflectable) {
    ctx.save();
    for (let i=0;i<s.tail.length;i++) {
      const p=offset(s.tail[i],world*8+i,4+i*.6);
      ctx.globalAlpha=(1-i/11)*.8; ctx.fillStyle='#f0c574';
      arc(p.x,p.y,3-i*.22); ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.fillStyle=s.reflected?'#b55a30':'#591e1b'; ctx.strokeStyle='#f0c574'; ctx.lineWidth=3;
    arc(s.x,s.y,s.r); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#e76d51'; ctx.lineWidth=2;
    arc(s.x,s.y,s.r*.68); ctx.stroke();
    ctx.strokeStyle='#ffeeaf'; arc(s.x,s.y,s.r*1.16,world*6,world*6+Math.PI*.72); ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save(); ctx.translate(s.x,s.y);ctx.rotate(s.a);
  const r=s.r;
  if (['moon','blood','saw'].includes(s.kind)) {
    for (let i=s.tail.length-1;i>0;i--) {
      ctx.save();ctx.rotate(-s.a);ctx.translate(s.tail[i].x-s.x,s.tail[i].y-s.y);
      ctx.rotate(s.tail[i].a);ctx.globalAlpha=(1-i/11)*.23;ctx.fillStyle=s.color;
      blade(r*(1-i*.073));ctx.fill();ctx.restore();
    }
    ctx.fillStyle=s.color;blade(r);ctx.fill();
    ctx.strokeStyle=s.kind==='moon'?'#ede0c8':'#eea18e';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-.62*r,-1.19*r);ctx.bezierCurveTo(1.1*r,-.88*r,1.1*r,.88*r,-.62*r,1.19*r);ctx.stroke();
    ctx.strokeStyle='#18141177';ctx.beginPath();ctx.moveTo(.35*r,-.67*r);ctx.quadraticCurveTo(.86*r,0,.32*r,.71*r);ctx.stroke();
    if (s.kind==='saw') {
      ctx.strokeStyle='#ede0c8'; ctx.rotate(s.age*16);
      for (let n=0;n<9;n++) { ctx.rotate(TAU/9); ctx.beginPath(); ctx.moveTo(r*.73,0); ctx.lineTo(r*1.19,4); ctx.lineTo(r*.88,8); ctx.stroke(); }
    }
    if (s.kind==='blood') {
      ctx.fillStyle='#8a261e';
      for (let i=0;i<4;i++) {const x=-r*(1.1+i*.49),y=Math.sin(s.age*22+i*3)*r*.6;ctx.beginPath();ctx.ellipse(x,y,3.7,1.6,0,0,TAU);ctx.fill();}
    }
  } else if (s.kind==='fist') {
    for (let i=0;i<7;i++) {
      ctx.save();ctx.translate(-13*i,0);ctx.scale(.56,1);
      ctx.strokeStyle=i===0?'#e8cb91':'#a3713f';ctx.globalAlpha=1-i*.13;
      ctx.lineWidth=5-i*.54;arc(0,0,r*(1-i*.09),-1.22,1.22);ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle='#d9a456';ctx.lineWidth=2;
    for (let i=0;i<8;i++) {
      const x=-i*8,y=Math.sin(i*2.2+s.age*18)*r;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-8,y+2);ctx.stroke();
    }
  } else {
    const size=s.kind==='bone'?1.33:1, length=r*2.4*size, width=r*.49;
    const fade=ctx.createLinearGradient(-length*2,0,length,0);
    fade.addColorStop(0,'transparent');fade.addColorStop(1,s.color);
    ctx.fillStyle=fade;
    ctx.beginPath();ctx.moveTo(-length*2,0);ctx.lineTo(0,-width);ctx.lineTo(length,0);ctx.lineTo(0,width);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ede0c8';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-length*.57,0);ctx.lineTo(length*.86,0);ctx.stroke();
    ctx.strokeStyle=s.color+'73';
    for (let i=1;i<4;i++) {
      const x=-i*r*1.35,y=Math.sin(s.age*18+i*3)*r*.52;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-r*.7,y+1);ctx.stroke();
    }
  }
  ctx.restore();
}
function effectArt(f) {
  const fade=clamp(f.life/f.total,0,1), grow=1-fade;
  ctx.save();ctx.translate(f.x,f.y);
  ctx.strokeStyle=f.color;ctx.fillStyle=f.color;
  if (f.type==='ring'||f.type==='mist') {
    let r=f.r*(.24+.76*grow);
    if (f.type==='mist') {
      ctx.globalAlpha=fade*.20;
      const ink=ctx.createRadialGradient(0,0,0,0,0,f.r);
      ink.addColorStop(0,f.color);ink.addColorStop(1,'transparent');
      ctx.fillStyle=ink;arc(0,0,f.r);ctx.fill();r=f.r*(.74+grow*.24);
    }
    ctx.globalAlpha=fade*.75;
    ctx.lineWidth=2+fade*5;
    for (let i=0;i<9;i++) {
      const a=i*TAU/9+f.seed+grow*.71;
      arc(0,0,r*(.96+.035*Math.sin(i*3.1)),a,a+.62);ctx.stroke();
    }
    ctx.globalAlpha=fade*.34;ctx.lineWidth=1.2;arc(0,0,r*.92);ctx.stroke();
  } else if (f.type==='link') {
    ctx.rotate(f.a); ctx.globalAlpha=fade; ctx.lineWidth=1+fade*4;
    ctx.beginPath(); ctx.moveTo(0,0);
    for (let i=1;i<8;i++) ctx.lineTo(f.r*i/8,Math.sin(i*4+f.seed)*14*fade);
    ctx.lineTo(f.r,0); ctx.stroke();
  } else if (f.type==='lotus') {
    ctx.globalAlpha=fade; ctx.lineWidth=1+fade*3;
    for (let i=0;i<8;i++) {
      const a=i*TAU/8+grow*.5, radius=f.r*(.2+.8*grow);
      ctx.beginPath(); ctx.ellipse(Math.cos(a)*radius*.62,Math.sin(a)*radius*.62,radius*.44,radius*.17,a,0,TAU); ctx.stroke();
    }
  } else if (f.type==='bolt') {
    ctx.globalAlpha=fade*.87;ctx.lineWidth=1.4+fade*2.2;
    for (let i=0;i<4;i++) {
      ctx.save();ctx.rotate(f.seed+i*TAU/4);ctx.beginPath();ctx.moveTo(0,0);
      for (let j=1;j<6;j++) ctx.lineTo(j*f.r*.22,Math.sin(j*4+i+f.seed)*f.r*.19);
      ctx.stroke();ctx.restore();
    }
  } else if (f.type==='stain') {
    ctx.globalAlpha=fade*.20;
    for (let i=0;i<7;i++) {
      const a=f.seed+i*2.4, r=f.r*(1+grow*.36);
      ctx.beginPath();ctx.ellipse(Math.cos(a)*r*.41,Math.sin(a)*r*.41,r*(.19+i*.035),r*.14,a,0,TAU);ctx.fill();
    }
  } else if (f.type==='fleck') {
    ctx.rotate(f.a);ctx.globalAlpha=fade*.82;ctx.lineWidth=1+fade*1.8;
    ctx.beginPath();ctx.moveTo(f.r*grow,0);ctx.lineTo(f.r*grow+2+fade*8,1);ctx.stroke();
  } else if (f.type==='ghost') {
    ctx.globalAlpha=fade*.3;
    arc(0,0,f.r*(1+grow*.12));ctx.fill();ctx.strokeStyle='#ede0c8';ctx.lineWidth=1;ctx.stroke();
    const img=images[art.fang];
    if (img) {
      ctx.clip();
      const size=Math.min(img.width,img.height*.47), y=clamp(img.height*.33-size/2,0,img.height-size);
      ctx.drawImage(img,(img.width-size)/2,y,size,size,-f.r,-f.r,f.r*2,f.r*2);
    }
  } else if (f.type==='slash') {
    ctx.rotate(f.a);ctx.globalAlpha=fade*.78;ctx.lineWidth=3+fade*5;
    arc(0,0,f.r*(.42+.58*grow),-.96,.96);ctx.stroke();
    ctx.lineWidth=1;arc(0,0,f.r*(.49+.46*grow),-.88,.84);ctx.stroke();
  }
  ctx.restore();
}

function drawBattlefieldRites() {
  if (frostDepth>0) {
    const vertical=frostVertical(frostDepth);
    octagon(0); octagon(frostDepth,vertical,false);
    ctx.fillStyle='#b8e4ee42'; ctx.fill('evenodd');
    octagon(frostDepth,vertical); ctx.strokeStyle='#c9eced82'; ctx.lineWidth=1.5; ctx.stroke();
  }
  const boss=phaseBoss();
  for (const o of obstacles) if (solid(o)&&(o.kind==='iron_pillar'||o.kind==='blood'&&boss?.type==='blood_sovereign')) {
    ctx.save();
    const blood=o.kind==='blood', owner=o.boss||boss;
    ctx.strokeStyle=blood?'#d85d65':'#413b35';
    ctx.globalAlpha=blood?.52+.23*Math.sin(world*6):.85;
    ctx.lineWidth=blood?2:5;
    if (!blood) ctx.setLineDash([10,5,3,5]);
    ctx.beginPath(); ctx.moveTo(o.x,o.y-14);
    ctx.quadraticCurveTo((o.x+owner.x)/2,(o.y+owner.y)/2+20,owner.x,owner.y);
    ctx.stroke(); ctx.restore();
  }
  for (const e of live()) if (e.executeUntil>elapsed) {
    ctx.save(); ctx.translate(e.x,e.y+13); ctx.scale(1,.68);
    ctx.rotate(world*.85); ctx.strokeStyle='#c44936'; ctx.lineWidth=4;
    ctx.setLineDash([27,4,12,6]); arc(0,0,e.r+21); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle='#f0c574'; ctx.lineWidth=1.7;
    arc(0,0,e.r+26+2*Math.sin(world*13),world*3,world*3+4); ctx.stroke();
    ctx.rotate(-world*.85); ctx.fillStyle='#df593e'; ctx.font='bold 34px serif';
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('破',0,0);
    ctx.restore();
  }
}
function drawTerrain() {
  for (const o of obstacles) {
    if (formationNode(o)&&!solid(o)) continue;
    const spring=o.kind==='spring', lit=o.litUntil>elapsed;
    const warning=spring&&springPhase(o)<1.4;
    const activeSpring=springActive(o), color=nodeColor(o);
    ctx.save();
    if (lit||spring) {
      const radius=lit?172:o.r;
      ctx.fillStyle=color+(lit||activeSpring?'30':'10');
      ctx.strokeStyle=color+(lit||activeSpring||warning?'bb':'50');
      ctx.lineWidth=warning?3:1.5;
      if (warning) ctx.setLineDash([5,6]);
      arc(o.x,o.y,radius); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      if (activeSpring||warning||lit) for (let i=0;i<8;i++) {
        const p=offset(o,i*TAU/8+world*.24,radius*(.28+.16*(i%3)));
        arc(p.x,p.y,2+Math.sin(world*8+i)); ctx.stroke();
      }
    }
    ctx.translate(o.x,o.y);
    ctx.fillStyle='#141811bb'; ctx.strokeStyle=color; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(0,3,o.r,o.r*.53,0,0,TAU);ctx.fill();ctx.stroke();
    if (!spring&&solid(o)) {
      ctx.fillStyle=lit?'#b26a32':color+'80';
      if (o.kind==='jade_seal') {
        ctx.rotate(Math.sin(world*2+o.orbit)*.3); ctx.fillStyle='#264f3e';
        ctx.fillRect(-15,-33,30,36); ctx.strokeRect(-15,-33,30,36);
        ctx.fillStyle=color; ctx.textAlign='center'; ctx.font='18px serif'; ctx.fillText('护',0,-8);
      } else if (o.kind==='iron_pillar') {
        ctx.fillStyle='#3c352d'; ctx.fillRect(-14,-58,28,62); ctx.strokeRect(-14,-58,28,62);
        for (const y of [-55,-41,-17,0]) { ctx.fillRect(-19,y,38,6); ctx.strokeRect(-19,y,38,6); }
        ctx.fillStyle=color; ctx.textAlign='center'; ctx.font='19px serif'; ctx.fillText('锁',0,-21);
      } else if (o.kind==='bamboo') {
        for (let i=-1;i<=1;i++) {
          const x=i*12;
          ctx.fillRect(x-4,-51+i*7,8,57-i*7);
          for (let y=-35+i*7;y<6;y+=15) ctx.fillRect(x-6,y,12,2);
        }
      } else if (o.kind==='frost'||o.kind==='stone') {
        ctx.beginPath(); ctx.moveTo(-o.r*.8,4);ctx.lineTo(-15,-35);ctx.lineTo(2,-54);
        ctx.lineTo(20,-36);ctx.lineTo(o.r*.83,3);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.moveTo(2,-54);ctx.lineTo(1,8);ctx.lineTo(20,-36);ctx.stroke();
      } else {
        ctx.beginPath();ctx.moveTo(-21,-19);ctx.lineTo(-12,3);ctx.lineTo(12,3);
        ctx.lineTo(21,-19);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.ellipse(0,-19,21,8,0,0,TAU);ctx.fill();ctx.stroke();
        if (lit||o.kind==='blood') {
          ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-9,-18);
          ctx.quadraticCurveTo(-17,-30,3*Math.sin(world*13),-44);
          ctx.quadraticCurveTo(16,-24,9,-18);ctx.fill();
        }
      }
      if (o.maxHp) {
        ctx.fillStyle='#201811';ctx.fillRect(-18,16,36,3);
        ctx.fillStyle=color;ctx.fillRect(-18,16,36*clamp(o.hp/o.maxHp,0,1),3);
      }
    }
    ctx.restore();
  }
}
function render() {
  ground();
  if (phase!=='menu'&&player) {
    for (const f of effects) if (f.type==='stain'||f.type==='ghost'||f.type==='mist') effectArt(f);
    ctx.save();octagon(0);ctx.clip();
    drawBattlefieldRites();
    drawTerrain();
    for (const h of hazards) {
      ctx.fillStyle=h.color+'29'; arc(h.x,h.y,h.r); ctx.fill();
      ctx.strokeStyle=h.color+'a0'; ctx.lineWidth=1.4; ctx.stroke();
    }
    for (const w of warnings) telegraph(w);
    for (const s of shots) shotArt(s);
    ctx.restore();
    for (const e of live().sort((a,b)=>a.y-b.y)) token(e);
    token(player,true);
    for (const f of effects) if (f.type!=='stain'&&f.type!=='ghost'&&f.type!=='mist') effectArt(f);
    ctx.strokeStyle='#ede0c8a8';ctx.lineWidth=1;
    arc(aim.x,aim.y,8,0,Math.PI*1.48);ctx.stroke();
    ctx.beginPath();ctx.moveTo(aim.x-3,aim.y);ctx.lineTo(aim.x+3,aim.y);
    ctx.moveTo(aim.x,aim.y-3);ctx.lineTo(aim.x,aim.y+3);ctx.stroke();
  }
  weather();
}


window.GzrCombat = {
  start, BOONS,
  setPrefs({sfx,defaultSpeed:speed}={}) {
    if (typeof sfx==='boolean') {
      muted=!sfx;
      if (master) master.gain.value=muted?0:volume*.25;
    }
    if (Number.isFinite(speed)&&speed>0) defaultSpeed=clamp(speed,.5,3);
  },
  KILLER_MOVES_BY_RANK,
  describeSynergies, describeTerrain,
  _debug: {
    getActive:()=>Boolean(active),
    getState:()=>player?{
      phase,encounterId,elapsed,opening,wave,auto,
      player:{...player},stats:{...stats},
      enemies:enemies.map(e=>({...e})),
      warnings:warnings.map(({owner,...w})=>({...w,owner:owner.id})),
      shots:shots.map(({owner,hit,...s})=>({...s,owner:owner?.id})),
      hazards:hazards.map(({owner,...h})=>({...h,owner:owner.id})),
      terrain:describeTerrain(encounterId), frostDepth, frostHold, boons:[...(active?.boons||[])],
      obstacles:obstacles.map(({contacts,boss,...o})=>({...o,boss:boss?.id})),
      equipped:build().ids.slice()
    }:null,
    startHeadless:(G,id,cb,opts)=>start(G,id,cb,{...opts,headless:true}),
    forceStep(seconds=1/60) {
      if (!Number.isFinite(seconds)||seconds<=0) return;
      const fight=active;
      for (let left=seconds;active&&active===fight&&left>1e-8;left-=1/60) advance(Math.min(1/60,left));
    },
    finish,
    actions:{guard,dash,stone,ultimate,mainAttack}
  }
};
})();
