(() => {
'use strict';

const $ = id => document.getElementById(id);
const canvas = $('field'), ctx = canvas.getContext('2d');
const W = 1120, H = 680, TAU = Math.PI * 2;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
const offset = (p,a,d) => ({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
const turn = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));

const paths = {
  fang:'portraits_cutout/portrait_fangyuan_v01.png',
  blood:'portraits_cutout/portrait_fangyuan_blood_battle_v01.png',
  gao:'portraits_cutout/portrait_gao_wan_v01.png',
  king:'battle_units/unit_wolf_king_full_v01.png',
  bai:'portraits_cutout/portrait_bai_ningbing_v01.png',
  frost:'portraits_cutout/portrait_bai_ningbing_frost_fury_v01.png',
  rain:'story_bgs/bg_bamboo_path_moonlight_v01.png',
  storm:'story_bgs/bg_wolf_tide_storm_v01.png',
  snow:'story_bgs/bg_blood_frost_peak_v01.png',
  moon:'gu_specimens/gu_moonlight_v02.png',
  liquor:'gu_specimens/gu_liquor_worm_v01.png',
  wings:'gu_specimens/gu_thunder_wings_v01.png',
  scales:'gu_specimens/gu_stealth_scales_v01.png',
  white:'gu_specimens/gu_white_boar_v01.png',
  black:'gu_specimens/gu_black_boar_v01.png',
  jade:'gu_specimens/gu_jade_skin_v01.png',
  centipede:'gu_specimens/gu_chainsaw_golden_centipede_v01.png',
  bloodMoon:'gu_specimens/gu_blood_moon_v01.png',
  shadow:'gu_specimens/gu_shadow_wound_v01.png',
  bone:'gu_specimens/gu_bone_spear_v01.png',
  seal:'ui/ui_cinnabar_seal_v01.png',
  table:'ui/ui_tabletop_ebony_v01.png'
};
const url = key => '../sultan_art_pack/'+paths[key];
const images = {};
const sceneryArt = {};
let assetsLoaded=0, assetsFailed=0;
for (const key of Object.keys(paths)) {
  const img=new Image();
  img.onload=()=>{ images[key]=img; assetsLoaded++; };
  img.onerror=()=>{ assetsFailed++; };
  img.src=url(key);
}

const builds = {
  moon_agile:{name:'月道 · 灵动风筝',desc:'高速月刃，第三击提纯成三刃',gu:['moon','liquor','wings','scales'],slots:['moon','liquor','wings'],hp:360,speed:320,dash:.85,color:'#72c7c2',kind:'moon',rate:.35,cost:6,damage:33,q:'月华截脉',step:'隐鳞雷步',ult:'残月九重斩'},
  strength_brawler:{name:'力道 · 刚猛震岳',desc:'宽幅拳罡，击退群敌并削韧',gu:['white','black','jade','centipede'],slots:['white','jade','black'],hp:480,speed:275,dash:1.15,color:'#d9a456',kind:'fist',rate:.46,cost:8,damage:55,q:'玉皮反震',step:'蛮猪撞阵',ult:'双猪震岳 · 碎'},
  blood_poison:{name:'血毒 · 蚀骨控场',desc:'追踪血刃叠蚀毒，命中吸血',gu:['bloodMoon','shadow','liquor','bone'],slots:['bloodMoon','shadow','bone'],hp:400,speed:295,dash:1,color:'#c8423a',kind:'blood',rate:.38,cost:7,damage:28,q:'影殇诡阵',step:'血影遁',ult:'血月蚀骨 · 漫天'}
};
const encounters = {
  gao_wan:{name:'雨巷斩高碗',desc:'冲拳与重砸 · 单挑破招',bg:'rain',mark:'一'},
  wolf_tide:{name:'青茅大狼潮',desc:'两波兽潮 · 雨中合围',bg:'storm',mark:'二'},
  bai_ningbing:{name:'绝巅战冰魄',desc:'白凝冰 · 双相霜刃',bg:'snow',mark:'三'}
};
const enemyTypes = {
  gao:{name:'高碗',hp:1350,r:28,art:'gao',speed:153},
  wolf:{name:'豪电狼',hp:170,r:18,speed:177},
  king:{name:'雷冠头狼',hp:1750,r:34,art:'king',speed:142},
  bai:{name:'三转白凝冰',hp:2200,r:29,art:'bai',speed:142}
};
let encounterId='gao_wan', buildId='moon_agile', phase='menu';
let player=null, enemies=[], shots=[], warnings=[], effects=[], tasks=[];
let stats, elapsed=0, world=0, wave=1, intermission=0, serial=0;
let freeze=0, timeScale=0, shake=0, noticeUntil=0, cutUntil=0, cutAction=null;
let view={scale:1,x:0,y:0,w:W,h:H,dpr:1};
const keys=new Set(), aim={x:W/2,y:200};
let held=false, fireBuffer=0;
const build=()=>builds[buildId];
const live=()=>enemies.filter(e=>e.hp>0);
const clearInput=()=>{keys.clear();held=false;fireBuffer=0;};
const charge=n=>{player.ult=clamp(player.ult+n,0,100);};
const restore=n=>{player.ess=Math.min(100,player.ess+n);};
const heal=n=>{player.hp=Math.min(player.maxHp,player.hp+n);};
const schedule=(delay,action)=>tasks.push({at:elapsed+delay,action});
const newStats=()=>({hits:0,dodges:0,counters:0,stonesUsed:0,maxCombo:0});

let audio, master, volume=.55, muted=false;
const voices={
  moon:[[400,95,.11,'triangle']],blood:[[200,63,.13,'triangle']],fist:[[96,32,.19,'sine']],
  hit:[[130,46,.08,'triangle']],dash:[[520,150,.11,'sine']],
  counter:[[1280,840,.2,'triangle'],[2140,1500,.13,'sine']],
  stone:[[510,290,.13,'triangle'],[1380,620,.18,'sine']],ice:[[930,340,.20,'triangle']],
  thunder:[[67,28,.34,'triangle']],ult:[[130,34,.45,'triangle'],[310,160,.30,'sine']],
  win:[[147,48,.32,'triangle'],[392,262,.39,'sine']],lose:[[125,31,.40,'triangle']]
};
function sound(type) {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if (!Audio||muted||!volume) return;
  try {
    if (!audio) { audio=new Audio(); master=audio.createGain(); master.connect(audio.destination); }
    if (audio.state==='suspended') audio.resume().catch(()=>{});
    master.gain.value=volume*.25;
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
function spawn(type,x,y,wait=.85) {
  const def=enemyTypes[type];
  const e={...def,type,x,y,maxHp:def.hp,id:++serial,stage:1,poise:100,cool:wait,index:0,stun:0,flash:0,poison:0,decay:0,kx:0,ky:0,face:0};
  enemies.push(e);
  return e;
}
function wolves(n,radius,drift=0) {
  for (let i=0;i<n;i++) {
    const a=TAU*i/n+drift;
    spawn('wolf',560+Math.cos(a)*radius,330+Math.sin(a)*radius*.64,1+i*.36);
  }
}
function showPhase(next) {
  phase=next; clearInput();
  $('overlay').hidden=next==='battle';
  $('menu').hidden=next!=='menu'; $('break').hidden=next!=='paused';
  $('result').hidden=next!=='won'&&next!=='lost';
  $('hud').hidden=!['battle','paused'].includes(next);
  $('pause').hidden=next!=='battle'; $('combo').hidden=$('hud').hidden;
  $('cut').hidden=next!=='battle'||!cutAction;
  if (next!=='battle') $('notice').textContent='';
}
function startBattle(enc=encounterId,id=buildId) {
  if (!Object.hasOwn(encounters,enc)||!Object.hasOwn(builds,id)) return false;
  encounterId=enc; buildId=id;
  const b=build();
  player={x:560,y:500,r:24,hp:b.hp,maxHp:b.hp,ess:100,maxEss:100,stones:6,ult:0,combo:0,comboTime:0,
    attack:0,attackIdle:2,q:0,dash:0,stone:0,guard:0,shield:0,inv:0,cloak:0,crit:false,dashTime:0,
    castCount:0,face:-Math.PI/2,flash:0,kx:0,ky:0};
  enemies=[];shots=[];warnings=[];effects=[];tasks=[];stats=newStats();
  elapsed=intermission=freeze=shake=noticeUntil=cutUntil=serial=0;
  timeScale=0;cutAction=null;wave=1;
  $('notice').textContent='';
  if (enc==='gao_wan') spawn('gao',560,243);
  if (enc==='wolf_tide') wolves(6,275,.25);
  if (enc==='bai_ningbing') spawn('bai',560,200);
  configureSlots();syncChoices();showPhase('battle');hud();
  return true;
}
function finish(won) {
  cutAction=null; showPhase(won?'won':'lost'); sound(won?'win':'lose');
  $('resultTitle').textContent=won?'试炼已破':'气血耗尽';
  const hp=player.hp/player.maxHp;
  $('rating').textContent=won?(hp>=.65&&stats.stonesUsed<=2?'甲':hp>=.3?'乙':'丙'):'陨';
  const fields=[
    ['用时',elapsed.toFixed(1)+' 秒'],['剩余气血',Math.ceil(player.hp)+' / '+player.maxHp],
    ['破招反噬',stats.counters],['咫尺脱身',stats.dodges],['最高连击',stats.maxCombo],['耗元石',stats.stonesUsed]
  ];
  $('record').replaceChildren(...fields.map(([label,value])=>{
    const row=document.createElement('div'), dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;row.append(dt,dd);return row;
  }));
  $('tip').textContent=won?'':'红墨边缘亮起时，按 Space 闪避或 Q 破招。';
}
function togglePause() {
  if (phase==='battle') showPhase('paused');
  else if (phase==='paused') showPhase('battle');
}
function choose(id,data,group) {
  if (!Object.hasOwn(data,id)||phase==='battle') return false;
  const changed=id!==(group==='encounter'?encounterId:buildId);
  if (group==='encounter') encounterId=id; else buildId=id;
  if (changed&&phase==='paused') showPhase('menu');
  syncChoices();
  return true;
}
function syncChoices() {
  for (const el of document.querySelectorAll('.choice')) {
    el.setAttribute('aria-pressed',String(el.dataset.id===(el.dataset.group==='encounter'?encounterId:buildId)));
  }
}
function icon(key) {
  const img=new Image();
  img.alt=''; img.onerror=()=>{img.style.visibility='hidden';};img.src=url(key);
  return img;
}
function choices(target,entries,group) {
  for (const [id,item] of Object.entries(entries)) {
    const button=document.createElement('button'), words=document.createElement('span');
    const title=document.createElement('strong'), desc=document.createElement('small');
    button.className='choice';button.dataset.id=id;button.dataset.group=group;
    title.textContent=item.name;desc.textContent=item.desc;words.append(title,desc);
    if (item.bg) {
      const land=document.createElement('span'), number=document.createElement('span');
      land.className='land';land.style.backgroundImage='url('+url(item.bg)+')';
      number.className='ordinal';number.textContent=item.mark;button.append(land,number,words);
    } else {
      const specimens=document.createElement('span');
      specimens.className='specimens';specimens.append(...item.gu.map(icon));
      button.style.setProperty('--accent',item.color);button.append(words,specimens);
    }
    button.onclick=()=>choose(id,entries,group);
    $(target).append(button);
  }
}
const slots=[];
function configureSlots() {
  const b=build(), inputs=['左键','右键 / Q','Space','E','R'], labels=['主蛊','破招','身法','捏元石','杀招'];
  slots.length=0;$('slots').replaceChildren();
  [...b.slots,'seal',b.gu[3]].forEach((key,i)=>{
    const cell=document.createElement('div'), input=document.createElement('kbd'), label=document.createElement('small'), sweep=document.createElement('span');
    cell.className='slot';input.textContent=inputs[i];label.textContent=labels[i];
    cell.title=[b.name,b.q,b.step,'捏碎元石',b.ult][i];
    sweep.className='sweep';
    const art=i===3?document.createElement('span'):icon(key);
    if (i===3) {art.className='stone-icon';art.textContent='元';}
    cell.append(art,input,label,sweep);
    $('slots').append(cell);slots.push({cell,sweep});
  });
}
function hud() {
  const hostiles=live(), boss=hostiles.find(e=>e.type!=='wolf');
  $('bossName').textContent=boss?boss.name:encounterId==='wolf_tide'?'豪电狼群':'试炼';
  $('bossPhase').textContent=boss?(boss.stun>0?'破防':boss.stage===2?'二阶段':'一阶段'):'第 '+wave+' 波 · 余 '+hostiles.length;
  $('bossHp').style.width=100*clamp(boss?boss.hp/boss.maxHp:hostiles.reduce((sum,e)=>sum+e.hp,0)/(wave===1?1020:1360),0,1)+'%';
  $('poise').style.width=(boss?boss.poise:0)+'%';
  $('health').style.width=100*player.hp/player.maxHp+'%';
  $('essence').style.width=player.ess+'%';
  $('hpText').textContent=Math.ceil(player.hp)+' / '+player.maxHp;
  $('essText').textContent=Math.floor(player.ess)+' / 100';
  $('stones').textContent='[E] 捏石 ×'+player.stones;
  $('combo').textContent='连击 '+player.combo;
  const b=build(), left=[player.attack,player.q,player.dash,player.stone,100-player.ult];
  const full=[b.rate,3.2,b.dash,1.5,100];
  slots.forEach(({cell,sweep},i)=>{
    const usable=left[i]<=0&&(i!==3||player.stones>0)&&(i!==0||player.ess>=b.cost);
    cell.classList.toggle('ready',usable);sweep.hidden=usable;
    sweep.style.setProperty('--arc',360*(i===4?player.ult/100:clamp(left[i]/full[i],0,1))+'deg');
    sweep.textContent=i===4?Math.floor(player.ult)+'%':i===3&&!player.stones?'0':left[i]>0?left[i].toFixed(1):'';
  });
}
choices('encounters',encounters,'encounter');
choices('builds',builds,'build');
syncChoices();
$('avatar').style.backgroundImage='url('+url('fang')+')';
$('rating').style.backgroundImage='url('+url('seal')+')';
$('enter').onclick=$('restart').onclick=$('again').onclick=()=>{sound('stone');startBattle();};
$('pause').onclick=$('resume').onclick=togglePause;
$('reselect').onclick=$('change').onclick=()=>showPhase('menu');
$('next').onclick=()=>{
  const ids=Object.keys(encounters);
  startBattle(ids[(ids.indexOf(encounterId)+1)%ids.length]);
};
$('sound').onclick=()=>{
  muted=!muted;$('sound').textContent=muted?'静音':'音效开';
  if (master) master.gain.value=muted?0:volume*.25;
  if (!muted) sound('stone');
};
$('volume').oninput=event=>{
  volume=Number(event.target.value)/100;
  if (master) master.gain.value=muted?0:volume*.25;
};
Object.defineProperty(window,'__ARENA_DEMO__',{value:Object.freeze({
  getState:()=>({
    phase,encounterId,buildId,elapsed,
    player:player?Object.fromEntries(['x','y','hp','maxHp','ess','maxEss','stones','ult','combo'].map(key=>[key,player[key]])):null,
    enemies:live().map(({id,type,name,x,y,hp,maxHp,stage,poise,poison,stun})=>({id,type,name,x,y,hp,maxHp,stage,poise,poison,stun})),
    stats:{...(stats||newStats())},assetsLoaded,assetsFailed
  }),
  startBattle,selectEncounter:id=>choose(id,encounters,'encounter'),selectBuild:id=>choose(id,builds,'build'),togglePause
})});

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
  p.x+=Math.cos(a)*d; p.y+=Math.sin(a)*d; confine(p);
}
function impactStop(duration,scale=0) {
  if (duration>=freeze) { freeze=duration; timeScale=scale; }
}
function callout(label) {
  $('notice').textContent=label;
  $('notice').classList.toggle('counter-mark',label==='破招反噬');
  noticeUntil=world+.85;
}
function cut(art,title,label,line,duration,action) {
  const el=$('cut');
  const img=el.querySelector('img');
  img.src=url(art);
  img.onerror=()=>{img.hidden=true;};
  img.hidden=false;
  el.querySelector('small').textContent=label;
  el.querySelector('strong').textContent=title;
  el.querySelector('p').textContent=line;
  el.hidden=false; cutUntil=duration; cutAction=action;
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
function damage(e,amount,poise,knock,from,{crit=false,toxin=0,leech=false,combo=true,direct=false}={}) {
  if (e.hp<=0) return;
  const vulnerable=e.stun>0?1.2:1;
  const armor=e.type==='gao'?(build().kind==='fist'?.28:.235):e.type==='king'?.62:e.type==='bai'?.54:1;
  const dealt=amount*vulnerable*(crit?1.55:1)*(direct?1:armor);
  e.hp=Math.max(0,e.hp-dealt); e.flash=.11;
  e.poise=Math.max(0,e.poise-poise);
  if (e.poise===0 && e.stun<=0) {
    e.stun=e.type==='wolf'?.55:1.05;
    interrupt(e);
  }
  if (knock) {
    const a=angle(from,e), weight=e.type==='wolf'?1:.38;
    e.kx+=Math.cos(a)*knock*weight; e.ky+=Math.sin(a)*knock*weight;
  }
  if (toxin) { e.poison=Math.min(8,e.poison+toxin); e.decay=6; }
  if (leech) heal(dealt*.06);
  if (combo) {
    player.combo++; stats.hits++; player.comboTime=2.25;
    stats.maxCombo=Math.max(stats.maxCombo,player.combo);
    charge(e.type==='wolf'?2.2:e.type==='gao'?1.45:1.8);
  }
  splash(e,crit?'#ede0c8':build().color);
  if (crit) { impactStop(.035); shake=Math.max(shake,3); }
  if (e.hp===0) interrupt(e);
}
function interrupt(e) {
  e.rush=null; e.spiral=null; e.cool=Math.max(e.cool,.55);
  warnings=warnings.filter(w=>w.owner!==e||w.fired);
}
function resistanceHit(amount,p,color) {
  if (player.inv>0 || player.hp<=0) return;
  if (player.shield>0) {
    paint('ring',player,'#68b878',.36,104);
    return;
  }
  const b=build(), a=angle(p,player);
  player.hp=Math.max(0,player.hp-amount*(b.kind==='fist'?.85:1));
  player.flash=.17; player.inv=.32; player.combo=0;
  player.kx=Math.cos(a)*165; player.ky=Math.sin(a)*165;
  shake=6; splash(player,color,32); sound('hit');
}
function projectile(source,a,kind,opt={}) {
  const hostile=opt.hostile||false, speed=opt.speed||650;
  const p=offset(source,a,opt.offset??(hostile?source.r||0:20));
  shots.push({...p,px:p.x,py:p.y,a,kind,speed,hostile,color:opt.color||build().color,
    life:opt.life??1.45,age:0,r:opt.r||14,damage:opt.damage||32,poise:opt.poise||10,
    knock:opt.knock||0,pierce:opt.pierce,crit:opt.crit,toxin:opt.toxin||0,
    home:opt.home||0,owner:opt.owner,curve:opt.curve||0,hit:new Set(),tail:[]});
}
function mainAttack() {
  const b=build();
  if (player.attack>0||player.dashTime>0||player.ess<b.cost) return;
  fireBuffer=0; player.attack=b.rate; player.attackIdle=0; player.ess-=b.cost;
  player.castCount++;
  const a=angle(player,aim), crit=player.crit;
  player.crit=false;
  if (b.kind==='moon') {
    const heavy=player.castCount%3===0;
    for (const spread of heavy?[-.23,0,.23]:[0]) projectile(player,a+spread,'moon',{
      damage:heavy?38:b.damage,speed:heavy?730:840,r:heavy?22:15,poise:heavy?13:8,pierce:heavy,crit,color:heavy?'#8dbc91':b.color});
  } else if (b.kind==='fist') {
    projectile(player,a,'fist',{speed:630,r:43,life:.43,damage:b.damage,poise:22,knock:380,pierce:true,crit});
    paint('ring',offset(player,a,36),b.color,.20,60);
  } else {
    projectile(player,a,'blood',{speed:610,r:20,damage:b.damage,poise:9,toxin:1,crit,home:1.55,curve:.15});
  }
  sound(b.kind);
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
function counter(e) {
  if (!e||e.hp<=0||player.countered) return;
  player.countered=true;
  interrupt(e);
  e.stun=e.type==='gao'&&e.stage===2?1.8:1.45;
  e.poise=0;
  shots=shots.filter(s=>s.owner!==e||!s.hostile||dist(s,player)>220);
  stats.counters++; restore(22); charge(12);
  damage(e,e.type==='wolf'?128:e.type==='gao'?60:82,100,180,player,{direct:true});
  paint('ring',e,'#d95842',.50,136);
  impactStop(.14,.18); shake=8; callout('破招反噬'); sound('counter');
}
function withinGuard(p) {
  const b=build();
  if (b.kind==='moon') return dist(player,p)<=155&&Math.abs(turn(player.guardAngle,angle(player,p)))<=55*Math.PI/180;
  if (b.kind==='fist') return dist(player,p)<=96;
  return dist(player.guardPoint,p)<=157||dist(player,p)<=73;
}
function guard() {
  if (player.q>0) return;
  const b=build();
  player.q=3.2; player.guard=.42; player.countered=false; player.guardAngle=angle(player,aim);
  player.guardPoint=offset(player,player.guardAngle,Math.min(220,dist(player,aim)));
  if (b.kind==='moon') paint('slash',player,b.color,.37,157,player.guardAngle);
  if (b.kind==='fist') { player.shield=1.2; paint('ring',player,'#68b878',.46,99); }
  if (b.kind==='blood') {
    paint('mist',player.guardPoint,'#68b878',.65,157);
    const targets=live().filter(e=>withinGuard(e));
    const casting=targets.find(e=>e.rush||warnings.some(w=>w.owner===e&&!w.fired));
    if (casting) counter(casting);
    for (const e of targets) damage(e,29,14,60,player.guardPoint,{toxin:3});
  }
  sound(b.kind==='fist'?'stone':'dash');
}
function imminent(p) {
  return warnings.some(w=>{
    if (w.fired||w.eta>.18||w.style==='fan'||w.style==='spiral') return false;
    if (w.shape==='circle') return inWarning(w,p,p.r*.55);
    const end=offset(w,w.a,Math.min(w.length,(.18-w.eta)*rushSpeeds[w.style]));
    return segmentDistance(p,w.x,w.y,end.x,end.y)<w.owner.r+p.r*.73;
  })||
    shots.some(s=>s.hostile&&segmentDistance(p,s.x,s.y,s.x+Math.cos(s.a)*s.speed*.18,s.y+Math.sin(s.a)*s.speed*.18)<=s.r+p.r*.72)||
    live().some(e=>e.rush&&!e.rush.hit&&segmentDistance(p,e.x,e.y,e.x+Math.cos(e.rush.a)*e.rush.speed*.18,e.y+Math.sin(e.rush.a)*e.rush.speed*.18)<e.r+p.r);
}
function dash() {
  if (player.dash>0) return;
  const b=build(), a=direction()??angle(player,aim), danger=imminent(player);
  const origin={x:player.x,y:player.y};
  player.dash=b.dash; player.inv=.24; player.dashAngle=a; player.dashHit=new Set();
  player.kx=player.ky=0;
  if (b.kind==='blood') {
    shift(player,a,161);
    paint('mist',origin,'#763632',.45,104);
    schedule(.45,()=>{
      paint('ring',origin,'#68b878',.4,128);
      for (const e of live()) if (dist(e,origin)<126+e.r) damage(e,49,22,130,origin,{toxin:2});
      sound('blood');
    });
  } else {
    player.dashTime=.21; player.dashTrail=0;
    if (b.kind==='moon') { player.cloak=.75; player.crit=true; }
  }
  for (let i=0;i<3;i++) paint('ghost',offset(origin,a,b.kind==='blood'?i*40:-i*12),b.color,.30+i*.07,24);
  if (danger) {
    stats.dodges++; restore(15); charge(10); player.crit=true;
    paint('ring',origin,'#d3b379',.4,89); impactStop(.085); callout('咫尺脱身');
  }
  sound('dash');
}
function stone() {
  if (player.stone>0||player.stones===0) return;
  player.stone=1.5; player.stones--; stats.stonesUsed++;
  restore(45); heal(player.maxHp*.12);
  paint('ring',player,'#d3b379',.6,130); splash(player,'#d3b379',40); sound('stone');
}
function ultimate() {
  if (player.ult<100||cutAction) return;
  const b=build(), a=angle(player,aim);
  player.ult=0;
  cut('blood',b.ult,'方源 · 流派杀招','',.18,()=>{
    player.inv=Math.max(player.inv,.60);
    shake=10; sound('ult');
    if (b.kind==='moon') {
      for (let wave=0;wave<3;wave++) schedule(wave*.18,()=>{
        for (const spread of [-.28,0,.28]) projectile(player,a+spread+(wave-1)*.13,'moon',
          {damage:104,r:57,speed:820,pierce:true,life:1.8,poise:23});
      });
    } else if (b.kind==='fist') {
      shift(player,a,215);
      const center={x:player.x,y:player.y};
      for (let wave=0;wave<3;wave++) schedule(wave*.19,()=>{
        paint('ring',center,b.color,.53,1190);
        shots=shots.filter(s=>!s.hostile);
        for (const e of live()) {
          damage(e,105,37,165,center);
          if (e.hp>0) { e.stun=1.5; interrupt(e); }
        }
        sound('fist');
      });
    } else {
      paint('mist',player,'#68b878',.7,470);
      for (const e of live()) {
        const levels=e.poison; e.poison=0;
        heal(levels*8);
        if (levels) damage(e,levels*26,levels*9,0,player,{direct:true});
      }
      for (let i=0;i<12;i++) projectile(player,a+i*TAU/12,'bone',
        {damage:92,r:23,speed:770,pierce:true,life:1.65,poise:26,color:'#ca8176'});
    }
  });
}

function warning(owner,shape,p,eta,r,style,extra={}) {
  warnings.push({owner,shape,x:p.x,y:p.y,eta,total:eta,r,style,fired:false,...extra});
}
function castLine(e,eta,style,length,r,p=player) {
  warning(e,'line',e,eta,r,style,{a:angle(e,p),length});
}
function attackEnemy(e) {
  const i=e.index++, a=angle(e,player);
  if (e.type==='gao') {
    if (e.stage===2&&i%3<2) castLine(e,i%3===0?.68:.53,'rush',360,43);
    else if ((e.stage===1&&i%2===1)||e.stage===2) warning(e,'circle',e,1.05,153,'slam');
    else castLine(e,.95,'rush',445,47);
    e.cool=e.stage===2?.69:1.28;
  } else if (e.type==='wolf') {
    castLine(e,.53,'bite',179,25);
    e.cool=1.18+(e.id%3)*.20;
  } else if (e.type==='king') {
    if (i%2===0) castLine(e,.89,'lightRush',488,52);
    else for (let n=0;n<5;n++) {
      const p=offset(player,a+n*TAU/4,n===0?0:115);
      p.r=57; confine(p);
      warning(e,'circle',p,.85+n*.10,56,'thunder');
    }
    e.cool=1.4;
  } else {
    const moves=e.stage===1?['fan','frostRush','iceRing']:['spiral','iceBurst','fan','frostRush'];
    const move=moves[i%moves.length];
    if (move==='fan'||move==='spiral') warning(e,'circle',e,move==='fan'?.63:.87,48,move);
    if (move==='frostRush') castLine(e,.65,move,390,32);
    if (move==='iceRing') for (let n=0;n<3;n++) {
      const p=offset(player,a+n*2.1,n===0?0:133); p.r=70; confine(p);
      warning(e,'circle',p,.85+n*.13,75,'iceRing');
    }
    if (move==='iceBurst') {
      warning(e,'circle',e,.84,166,'iceBurst');
      const p={x:player.x,y:player.y,r:79}; confine(p);
      warning(e,'circle',p,1.03,79,'iceRing');
    }
    e.cool=e.stage===2?1.03:1.36;
  }
}
function enemyShot(e,a,speed=335,r=13) {
  projectile(e,a,'ice',{hostile:true,owner:e,speed,r,damage:43,life:4.4,color:'#8ed8f2'});
}
const rushSpeeds={rush:920,bite:670,lightRush:950,frostRush:1050};
function resolveWarning(w) {
  const e=w.owner;
  if (w.shape==='line') {
    const speed=rushSpeeds[w.style];
    e.rush={a:w.a,speed,left:w.length,style:w.style,hit:false,track:0};
    paint('slash',e,w.style==='frostRush'?'#8ed8f2':'#d95842',.25,93,w.a);
    return;
  }
  if (w.style==='fan') {
    const a=angle(e,player);
    for (let i=-2;i<=2;i++) enemyShot(e,a+i*.27,435);
    sound('ice'); return;
  }
  if (w.style==='spiral') {
    e.spiral={n:0,t:0,a:angle(e,player)};
    callout('北冥螺旋冰幕'); sound('ice'); return;
  }
  const damageByStyle={slam:82,thunder:58,arc:38,frostMine:39,iceRing:56,iceBurst:82};
  const color=w.style==='slam'?'#d9a456':['arc','thunder'].includes(w.style)?'#d3b379':'#8ed8f2';
  if (inWarning(w,player,player.r*.55)) {
    if (canParry()&&withinGuard(w)) counter(e);
    else resistanceHit(damageByStyle[w.style],w,color);
  }
  paint('ring',w,color,.46,w.r*1.25);
  if (w.style==='slam') paint('ring',w,color,.63,w.r*1.58);
  if (w.style==='thunder'||w.style==='arc') paint('bolt',w,color,.24,w.r);
  if (w.style==='iceBurst') for (let i=0;i<12;i++) enemyShot(e,i*TAU/12,270,11);
  splash(w,color,w.r*.55);
  sound(w.style==='slam'?'fist':color==='#8ed8f2'?'ice':'thunder');
}
function canParry() {
  return player.guard>0||player.shield>0&&build().kind==='fist';
}
function updateWarnings(dt) {
  for (const w of warnings.slice()) {
    if (!warnings.includes(w)||w.owner.hp<=0||w.fired) continue;
    w.eta-=dt;
    if (canParry()&&w.eta<=.25&&(withinGuard(w.owner)||withinGuard(weakSpot(w))||
        inWarning(w,player,player.r)&&w.shape==='circle'&&build().kind==='fist')) {
      if (!player.countered) { counter(w.owner); continue; }
    }
    if (w.eta<=0) { w.fired=true; resolveWarning(w); }
  }
  warnings=warnings.filter(w=>!w.fired&&w.owner.hp>0);
}
function enemyUpdate(e,dt) {
  e.flash=Math.max(0,e.flash-dt);
  if (e.poison) {
    e.hp=Math.max(0,e.hp-e.poison*(e.type==='gao'?1.85:5.2)*dt);
    e.decay-=dt;
    if (e.decay<=0) e.poison=0;
    if (!e.hp) { interrupt(e); return false; }
  }
  if (e.stage===1&&e.type!=='wolf'&&e.hp<=e.maxHp*.5) {
    e.stage=2; e.index=0;
    interrupt(e);
    shots=shots.filter(s=>s.owner!==e);
    if (e.type==='king') {
      wolves(4,270,.63); callout('狼王啸召'); sound('thunder');
    } else {
      if (e.type==='bai') e.art='frost';
      cut(e.art,e.type==='bai'?'北冥冰魄':'半血怒势',e.name,
        e.type==='bai'?'有点意思，让我看看你能撑过几息！':'再接我三招！',.62,()=>{});
      return true;
    }
  }
  e.x+=e.kx*dt; e.y+=e.ky*dt;
  e.kx*=Math.exp(-9*dt); e.ky*=Math.exp(-9*dt); confine(e);
  if (e.stun>0) {
    e.stun-=dt;
    if (e.stun<=0) e.poise=100;
    return false;
  }
  e.poise=Math.min(100,e.poise+5*dt);
  if (e.rush) {
    const r=e.rush, step=Math.min(r.left,r.speed*dt);
    const from={x:e.x,y:e.y};
    e.face=r.a; shift(e,r.a,step);
    r.left-=step; r.track+=step;
    if (r.track>=110&&(r.style==='lightRush'||r.style==='frostRush')) {
      r.track-=110;
      warning(e,'circle',from,r.style==='lightRush'?.38:.55,r.style==='lightRush'?41:57,r.style==='lightRush'?'arc':'frostMine');
    }
    if (!r.hit&&segmentDistance(player,from.x,from.y,e.x,e.y)<e.r+player.r*.73) {
      r.hit=true;
      if (canParry()&&withinGuard(e)) counter(e);
      else resistanceHit(r.style==='bite'?32:r.style==='rush'?61:72,e,'#d95842');
    }
    if (r.left<=0) e.rush=null;
    return false;
  }
  if (e.spiral) {
    const s=e.spiral;
    s.t-=dt;
    if (s.t<=0) {
      const a=s.a+s.n*.32;
      enemyShot(e,a,220,12); enemyShot(e,a+Math.PI,220,12);
      s.n++; s.t+=.069;
      if (s.n>=32) e.spiral=null;
    }
    return false;
  }
  if (warnings.some(w=>w.owner===e&&['rush','bite','lightRush','frostRush','slam','fan','spiral','iceBurst'].includes(w.style))) return false;
  const d=dist(e,player), a=angle(e,player);
  e.face=a;
  const reach={gao:400,wolf:166,king:460,bai:570}[e.type];
  e.cool-=dt;
  if (e.cool<=0&&d<=reach) { attackEnemy(e); return false; }
  const ideal={gao:105,wolf:91,king:155,bai:250}[e.type];
  const heading=d>ideal+35?a:d<ideal-24?a+Math.PI:a+(e.id%2?1:-1)*1.35;
  const slow=e.poison?.77:1;
  const hidden=player.cloak>0&&d>ideal+35?.72:1;
  if (e.type==='wolf'||d>ideal+10||e.type==='bai') shift(e,heading,e.speed*slow*hidden*dt);
  return false;
}

function updateShots(dt) {
  const frame=shots.slice();
  for (const s of frame) {
    if (s.life<=0||!shots.includes(s)) continue;
    s.life-=dt; s.age+=dt;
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
      if (s.tail.length>7) s.tail.pop();
    }
    if (s.x < -90||s.x>W+90||s.y < -90||s.y>H+90) s.life=0;
    if (s.hostile) {
      if (canParry()&&withinGuard(s)) {
        s.life=0; splash(s,'#8ed8f2',16); counter(s.owner);
      } else if (segmentDistance(player,s.px,s.py,s.x,s.y)<player.r*.70+s.r*.70) {
        s.life=0; resistanceHit(s.damage,s,s.color);
      }
    } else {
      for (const e of live()) {
        if (s.hit.has(e.id)||segmentDistance(e,s.px,s.py,s.x,s.y)>e.r+s.r) continue;
        s.hit.add(e.id);
        damage(e,s.damage,s.poise,s.knock,s,{crit:s.crit,toxin:s.toxin,leech:s.kind==='blood'});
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
const timerKeys=['attack','q','dash','stone','guard','shield','inv','cloak','flash','comboTime'];
function update(dt) {
  elapsed+=dt;
  const b=build(), p=player;
  for (const key of timerKeys) p[key]=Math.max(0,p[key]-dt);
  if (!p.comboTime) p.combo=0;
  fireBuffer=Math.max(0,fireBuffer-dt);
  p.attackIdle+=dt;
  restore((p.attackIdle>.62?24:b.kind==='moon'?12:11)*dt);
  p.face=angle(p,aim);
  p.x+=p.kx*dt; p.y+=p.ky*dt;
  p.kx*=Math.exp(-12*dt); p.ky*=Math.exp(-12*dt); confine(p);
  if (p.dashTime>0) {
    shift(p,p.dashAngle,885*Math.min(dt,p.dashTime));
    p.dashTime=Math.max(0,p.dashTime-dt);
    p.dashTrail-=dt;
    if (p.dashTrail<=0) { paint('ghost',p,b.color,.28,25); p.dashTrail=.057; }
    if (b.kind==='fist') for (const e of live()) {
      if (p.dashHit.has(e.id)||dist(e,p)>p.r+e.r+12) continue;
      p.dashHit.add(e.id); damage(e,49,28,520,p);
    }
  } else {
    const move=direction();
    if (move!==null) {
      shift(p,move,b.speed*dt);
      if (Math.floor(elapsed*23)!==Math.floor((elapsed-dt)*23)) paint('fleck',offset(p,move+Math.PI,19),'#8a6f45',.35,14,move+Math.PI);
    }
  }
  if (held||fireBuffer>0) mainAttack();
  const due=tasks.filter(t=>t.at<=elapsed);
  tasks=tasks.filter(t=>t.at>elapsed);
  for (const task of due) task.action();
  updateWarnings(dt);
  updateShots(dt);
  const hostiles=live();
  for (const e of hostiles) if (enemyUpdate(e,dt)) return;
  separateEnemies(hostiles.filter(e=>e.hp>0));
  if (p.hp<=0) { finish(false); return; }
  if (live().length===0) {
    if (encounterId==='wolf_tide'&&wave===1) {
      intermission+=dt;
      if (intermission>=1.10) {
        wave=2;
        spawn('king',560,170);
        wolves(4,280,.82);
        callout('雷冠头狼入阵'); sound('thunder');
      }
    } else finish(true);
  }
}

function pointer(event) {
  const bounds=canvas.getBoundingClientRect();
  aim.x=clamp((event.clientX-bounds.left-view.x)/view.scale,0,W);
  aim.y=clamp((event.clientY-bounds.top-view.y)/view.scale,0,H);
}
window.addEventListener('pointermove',pointer);
canvas.addEventListener('pointerdown',event=>{
  if (phase!=='battle') return;
  pointer(event);
  if (event.button===0) { held=true; fireBuffer=.18; }
  if (event.button===2&&!cutAction) guard();
});
window.addEventListener('pointerup',event=>{if (event.button===0) held=false;});
window.addEventListener('pointercancel',clearInput);
canvas.addEventListener('contextmenu',event=>event.preventDefault());
window.addEventListener('blur',()=>{
  clearInput();
  if (phase==='battle') togglePause();
});
const gameplayKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','Space','ShiftLeft','ShiftRight','KeyE','KeyR']);
window.addEventListener('keydown',event=>{
  const key=event.code;
  if (key==='KeyP'||key==='Escape') {
    if (phase==='battle'||phase==='paused') { event.preventDefault(); if (!event.repeat) togglePause(); }
    return;
  }
  if (phase!=='battle'||!gameplayKeys.has(key)) return;
  event.preventDefault();
  keys.add(key);
  if (event.repeat||cutAction) return;
  if (key==='KeyQ') guard();
  if (key==='KeyE') stone();
  if (key==='KeyR') ultimate();
  if (key==='Space'||key.startsWith('Shift')) dash();
});
window.addEventListener('keyup',event=>keys.delete(event.code));

// Rendering. World-space drawing is isolated from the fixed DOM HUD.
const scenery=Array.from({length:165},(_,i)=>({
  x:((i*197.37)%1),y:((i*121.713)%1),size:4+(i%11)*1.4,speed:145+(i%17)*14
}));
function resize() {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dpr=window.devicePixelRatio||1;
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  const side=w>850?54:18, top=70, bottom=94;
  const scale=Math.max(.1,Math.min((w-2*side)/W,(h-top-bottom)/H));
  view={w,h,dpr,scale,x:(w-W*scale)/2,y:top+(h-top-bottom-H*scale)/2};
}
window.addEventListener('resize',resize);
resize();
function cover(img,x,y,w,h) {
  const ratio=Math.max(w/img.width,h/img.height);
  const sw=w/ratio,sh=h/ratio;
  ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}
function arc(x,y,r,start=0,end=TAU) {
  ctx.beginPath(); ctx.arc(x,y,r,start,end);
}
function octagon(pad) {
  const x=38+pad,y=29+pad,r=W-x,b=H-y,k=77;
  ctx.beginPath(); ctx.moveTo(x+k,y); ctx.lineTo(r-k,y); ctx.lineTo(r,y+k);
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
  const {w,h,dpr}=view, bg=tintedScenery(encounters[encounterId].bg);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#120f0d'; ctx.fillRect(0,0,w,h);
  if (images.table) {
    ctx.globalAlpha=.16; cover(images.table,0,0,w,h); ctx.globalAlpha=1;
  }
  if (bg) cover(bg[0],0,0,w,h);
  const shade=ctx.createRadialGradient(w*.5,h*.47,h*.09,w*.5,h*.47,w*.59);
  shade.addColorStop(0,'#120f0d26'); shade.addColorStop(1,'#100c0ae8');
  ctx.fillStyle=shade; ctx.fillRect(0,0,w,h);
  if (encounterId==='wolf_tide'&&world%8<.21) {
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
  ctx.fillText('青 茅 演 武',560,56);
}
function weather() {
  ctx.restore();
  const {w,h}=view, snow=encounterId==='bai_ningbing', storm=encounterId==='wolf_tide';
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
  if (w.shape==='circle') {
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
  }
  ctx.restore();
}
const crops={fang:[.50,.33,.47],gao:[.50,.33,.47],bai:[.50,.33,.47],frost:[.50,.33,.47],king:[.819,.65,.33]};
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
  const r=e.r, art=isPlayer?'fang':e.art, img=images[art];
  const moving=isPlayer?(direction()!==null||e.dashTime>0):!e.stun;
  ctx.save(); ctx.translate(e.x,e.y);
  ctx.fillStyle='#090605aa';ctx.beginPath();ctx.ellipse(3,9,r+9,r*.72,0,0,TAU);ctx.fill();
  if (moving) ctx.translate(0,Math.sin(elapsed*25+e.x*.06)*1.15);
  if (isPlayer&&e.cloak>0) ctx.globalAlpha=.70;
  arc(0,0,r); const face=ctx.createLinearGradient(0,-r,0,r);
  face.addColorStop(0,'#594936');face.addColorStop(1,'#16110e');
  ctx.fillStyle=face;ctx.fill();
  ctx.save();arc(0,0,r-2);ctx.clip();
  if (img) {
    const [cx,cy,span]=crops[art];
    const size=Math.min(img.width,img.height*span);
    const x=clamp(img.width*cx-size/2,0,img.width-size);
    const y=clamp(img.height*cy-size/2,0,img.height-size);
    ctx.drawImage(img,x,y,size,size,-r,-r,2*r,2*r);
  } else if (e.type==='wolf'||e.type==='king') wolfMark(r);
  else {
    ctx.font='bold '+r+'px SimSun, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ede0c8';
    ctx.fillText(isPlayer?'方':e.type==='gao'?'高':'白',0,1);
  }
  if (e.flash>0) {ctx.fillStyle='#ede0c8a2';ctx.fillRect(-r,-r,r*2,r*2);}
  ctx.restore();
  const casting=!isPlayer&&warnings.find(w=>w.owner===e);
  ctx.strokeStyle=casting?(Math.sin(world*27)>0?'#d95842':'#913a2f'):'#8a6f45';
  ctx.lineWidth=2;arc(0,0,r+1);ctx.stroke();
  ctx.lineWidth=1;ctx.strokeStyle=casting?'#e09870':'#d3b379';arc(0,0,r-2);ctx.stroke();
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
  ctx.save(); ctx.translate(s.x,s.y);ctx.rotate(s.a);
  const r=s.r;
  if (s.kind==='moon'||s.kind==='blood') {
    for (let i=s.tail.length-1;i>0;i--) {
      ctx.save();ctx.rotate(-s.a);ctx.translate(s.tail[i].x-s.x,s.tail[i].y-s.y);
      ctx.rotate(s.tail[i].a);ctx.globalAlpha=(1-i/8)*.20;ctx.fillStyle=s.color;
      blade(r*(1-i*.073));ctx.fill();ctx.restore();
    }
    ctx.fillStyle=s.color;blade(r);ctx.fill();
    ctx.strokeStyle=s.kind==='moon'?'#ede0c8':'#eea18e';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-.62*r,-1.19*r);ctx.bezierCurveTo(1.1*r,-.88*r,1.1*r,.88*r,-.62*r,1.19*r);ctx.stroke();
    ctx.strokeStyle='#18141177';ctx.beginPath();ctx.moveTo(.35*r,-.67*r);ctx.quadraticCurveTo(.86*r,0,.32*r,.71*r);ctx.stroke();
    if (s.kind==='blood') {
      ctx.fillStyle='#8a261e';
      for (let i=0;i<4;i++) {const x=-r*(1.1+i*.49),y=Math.sin(s.age*22+i*3)*r*.6;ctx.beginPath();ctx.ellipse(x,y,3.7,1.6,0,0,TAU);ctx.fill();}
    }
  } else if (s.kind==='fist') {
    for (let i=0;i<4;i++) {
      ctx.save();ctx.translate(-15*i,0);ctx.scale(.56,1);
      ctx.strokeStyle=i===0?'#e8cb91':'#a3713f';ctx.globalAlpha=1-i*.19;
      ctx.lineWidth=4-i*.49;arc(0,0,r*(1-i*.09),-1.22,1.22);ctx.stroke();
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
    const img=images.fang;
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
function render() {
  ground();
  if (phase!=='menu'&&player) {
    for (const f of effects) if (f.type==='stain'||f.type==='ghost'||f.type==='mist') effectArt(f);
    ctx.save();octagon(0);ctx.clip();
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
let prior=0, hudAt=0;
function frame(ms) {
  const dt=prior?Math.min(.05,(ms-prior)/1000):0;
  prior=ms; world+=dt;
  if (phase==='battle') {
    if (cutAction) {
      cutUntil-=dt;
      if (cutUntil<=0) {
        const action=cutAction;
        cutAction=null; $('cut').hidden=true; action();
      }
    } else {
      const slowed=Math.min(freeze,dt), normal=dt-slowed;
      const sim=normal+slowed*timeScale;
      freeze=Math.max(0,freeze-dt);
      const steps=Math.ceil(sim*120);
      for (let i=0;i<steps&&phase==='battle'&&!cutAction;i++) update(sim/steps);
    }
    shake*=Math.exp(-9*dt);
    for (const f of effects) f.life-=dt;
    effects=effects.filter(f=>f.life>0);
    if (noticeUntil&&world>noticeUntil) {noticeUntil=0;$('notice').textContent='';}
    if (world>=hudAt) { hud();hudAt=world+.045; }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
