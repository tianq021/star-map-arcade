"use strict";

// Keep mode IDs, chart prefixes and seed tags stable across save versions.
const games = {
  Delve: {
    name: "苔灯地牢", page: "pages/苔灯地牢.html", folder: "moss-delve", prefix: "z", seedTag: 17, firstChart: "z1-1",
    cardClass: "delveCard", description: "提灯走进每次重排的地下城。在旧剑与星杖之间分配卷轴，循着四枚铜钥找到井底的钟。"
  },
  Forge: {
    name: "星铸斗场", page: "pages/星铸斗场.html", folder: "starforge", prefix: "g", seedTag: 16, firstChart: "g1-1",
    cardClass: "forgeCard", description: "驾驶机甲挑战六名守关者。收集战利品、锻造武器，再为你的机体选择进化形态。"
  },
  Loop: {
    name: "数回", page: "pages/数回.html", folder: "slitherlink", prefix: "u", seedTag: 14, firstChart: "u1-1",
    cardClass: "loopCard", description: "读格内的数字，沿格点一边边画线，把散落的线头收成一个闭环。"
  },
  Bridges: {
    name: "数桥", page: "pages/数桥.html", folder: "hashi", prefix: "h", seedTag: 15, firstChart: "h1-1",
    cardClass: "bridgesCard", description: "在群岛间架起单桥与双桥，让每座岛收到恰好的桥数，让整片群岛通航。"
  },
  Witness: {
    name: "谁在说谎", page: "pages/谁在说谎.html", folder: "witness", prefix: "w", seedTag: 13, firstChart: "w1-1",
    cardClass: "witnessCard", description: "A、B、C、D 只有一人说谎。从单轮口供到两轮换位，十二宗案件等你指认。"
  },
  Paper: {
    name: "纸上不在场", page: "pages/纸上不在场.html", folder: "paper-alibi", prefix: "j", seedTag: 12, firstChart: "j1-1",
    cardClass: "paperCard", description: "把画廊的六件纸证物放上透光台，拼回签名、孔码和裂纹，重建失窃当晚的两条时间线。"
  },
  Beacon: {
    name: "守住最后一盏灯", page: "pages/守住最后一盏灯.html", folder: "beacon", prefix: "b", seedTag: 11, firstChart: "b1-1",
    cardClass: "beaconCard", description: "转动孤岛灯塔，为三岸守备塔送电。盯紧浓雾里那条只在暗处行进的木船。"
  },
  Echo: {
    name: "线外回响", page: "pages/线外回响.html", folder: "echo", prefix: "e", seedTag: 10, firstChart: "e1-1",
    cardClass: "echoCard", description: "在五段时间线上布下信标，留一件东西给未来。留意那些你没有写过的痕迹。"
  },
  Knock: {
    name: "第三次敲门", page: "pages/第三次敲门.html", folder: "third-knock", prefix: "k", seedTag: 9, firstChart: "k1-1",
    cardClass: "knockCard", description: "白榆站失联六年后打来了电话。对齐录音，剪下证据，查清门外究竟是第几声。"
  },
  Cipher: {
    name: "星港密电", page: "pages/星港密电.html", folder: "cipher", prefix: "d", seedTag: 8, firstChart: "d1-1",
    cardClass: "cipherCard", description: "对照监听记录，推断每枚符号代表哪座星港，译出飞船的停靠顺序。"
  },
  Stars: {
    name: "星之战", page: "pages/星之战.html", folder: "star-battle", prefix: "s", seedTag: 5, firstChart: "s1-1",
    cardClass: "starCard", description: "每行、每列、每个星区各留一颗星，相邻八格都要空开。"
  },
  Akari: {
    name: "点灯", page: "pages/点灯.html", folder: "akari", prefix: "a", seedTag: 6, firstChart: "a1-1",
    cardClass: "akariCard", description: "绕开遮光墙摆放灯盏，同时满足墙上的数字，照亮每一个白格。"
  },
  Laser: {
    name: "激光反射", page: "pages/激光反射.html", folder: "laser", prefix: "l", seedTag: 7, firstChart: "l1-1",
    cardClass: "laserCard", description: "转动斜镜，带着光束穿过全部晶片，再射入接收器。"
  },
  Code: {
    name: "色码破译", page: "pages/色码破译.html", folder: "codebreaker", prefix: "m", seedTag: 3, firstChart: "m1-1",
    cardClass: "codeCard", description: "对照每次猜测的正位与错位提示，推断藏起来的颜色序列。"
  },
  Route: {
    name: "数字连线", page: "pages/数字连线.html", folder: "number-route", prefix: "r", seedTag: 4, firstChart: "r1-1",
    cardClass: "routeCard", description: "顺着箭头跳向下一格，依次经过锚点，把整张棋盘连成一笔。"
  },
  Circuit: {
    name: "星图接线", page: "pages/接通星图.html", folder: "circuit", prefix: "", seedTag: 0, firstChart: "c0",
    cardClass: "circuitCard", description: "旋转线路，让光从星核出发，穿过星门，点亮每颗星。"
  },
  Lights: {
    name: "十字翻灯", page: "pages/十字翻灯.html", folder: "lights", prefix: "f", seedTag: 1, firstChart: "f1-1",
    cardClass: "lightsCard", description: "一盏灯会牵动四个邻居。把整片灯阵熄灭，或者全部点亮，都算通关。"
  },
  Picture: {
    name: "方格数织", page: "pages/方格数织.html", folder: "nonogram", prefix: "p", seedTag: 2, firstChart: "p1-1",
    cardClass: "pictureCard", description: "读出行与列的数字，逐格推理，在空白棋盘上还原图案。"
  }
};

const modesByPrefix = new Map(Object.entries(games).map(([mode, game]) => [game.prefix, mode]));
const witnessTiers=[
  {key:"w1-1",name:"经典"},
  {key:"w2-1",name:"进阶"},
  {key:"w3-1",name:"专家"}
];

const maxChart=2147483647;
const levels=[
  {name:"初航",n:3,seed:129,twists:3},
  {name:"回声",n:4,seed:702,twists:8},
  {name:"远潮",n:5,seed:211,twists:16}
];
const sectors=[
  {name:"双岸",n:4,level:1,regions:2,locks:0},
  {name:"锚地",n:5,level:2,regions:2,locks:3},
  {name:"折光",n:6,level:4,regions:3,locks:3},
  {name:"深空",n:8,level:7,regions:3,locks:8}
];
function chartKey(sector,id,mode="Circuit"){return games[mode].prefix+(sector+1)+"-"+id;}
function chartSpec(key){
  if(typeof key!=="string")return null;
  if(/^c[0-2]$/.test(key)){
    const index=Number(key[1]);return {...levels[index],index,mode:"Circuit"};
  }
  const match=/^([a-z]?)([1-4])-([1-9]\d{0,9})$/.exec(key);
  if(!match||Number(match[3])>maxChart)return null;
  const sector=Number(match[2])-1,id=Number(match[3]),cfg=sectors[sector];
  let seed=(Math.imul(id,0x85ebca6b)^Math.imul(sector+1,0x27d4eb2d))>>>0;
  const mode=modesByPrefix.get(match[1]);
  if(!mode)return null;
  if(mode==="Witness"){
    const tier=witnessTiers.findIndex(t=>t.key===key);
    return tier<0?null:{name:witnessTiers[tier].name,mode,n:5,level:1,tier};
  }
  if(mode==="Paper")return key===games.Paper.firstChart?{name:"夜渡失踪案",mode,n:5,level:1}:null;
  if(mode==="Delve")return key===games.Delve.firstChart?{name:"苔钟古井",mode,n:6,level:1}:null;
  if(mode==="Forge")return key===games.Forge.firstChart?{name:"赤砂航线",mode,n:6,level:1}:null;
  if(mode==="Beacon")return key===games.Beacon.firstChart?{name:"雾岬值夜",mode,n:6,level:1}:null;
  if(mode==="Echo")return key===games.Echo.firstChart?{name:"回响站",mode,n:6,level:1}:null;
  if(mode==="Knock")return key===games.Knock.firstChart?{name:"白榆站夜班",mode,n:5,level:1}:null;
  const tag=games[mode].seedTag;
  seed=(Math.imul(seed^(seed>>>16),0xc2b2ae35)^Math.imul(tag,0x91e10da5))>>>0;
  return {...cfg,sector,id,seed,mode,twists:Math.ceil(cfg.n**2*.55)};
}

function codeRules(n){return {width:n===4?3:n===8?5:4,colors:Math.min(n,6)};}
function paperTimelineComplete(events){return events.join(",")==="0,3,5,1,2,5";}
const forgeRanks = [0,6,15,28,45,67];
const forgeEnemyHull = [18,25,34,45,56,76];
const forgeUnlocks = {weapon:[0,2,4], gear:[0,1,3,5]};
function forgeLevel(s){return forgeRanks.filter(xp => s.xp >= xp).length;}
function forgeHull(s){return 24+3*(forgeLevel(s)-1)+(s.gear===1?8:0);}
function forgeCapacity(s){return s.gear===0?7:5;}
function validForgeSession(s){
  const within=(v,max)=>Number.isSafeInteger(v) && v>=0 && v<=max;
  if(!within(s.xp,67) || !within(s.alloy,999) || !within(s.cleared,6) ||
     !within(s.stage,Math.min(5,s.cleared)) || !within(s.form,2) ||
     (s.form>0 && forgeLevel(s)<3)) return false;
  for(const [slot,unlocks] of Object.entries(forgeUnlocks)){
    if(!within(s[slot],unlocks.length-1) || unlocks[s[slot]]>s.cleared) return false;
  }
  if(!Array.isArray(s.forge) || s.forge.length!==3 ||
     !s.forge.every((v,i)=>within(v,3) && (!v || forgeUnlocks.weapon[i]<=s.cleared)) ||
     typeof s.report!=="string" || s.report.length>300) return false;
  if(s.result!=null){
    const r=s.result;
    return s.battle===null && within(r.at,Math.min(5,s.cleared)) && within(r.hull,47) && r.hull>=24 &&
      within(r.hp,r.hull) && within(r.enemy,forgeEnemyHull[r.at]) && ((r.hp===0)!==(r.enemy===0)) &&
      within(r.energy,forgeCapacity(s)) && within(r.turn,s.moves) && r.turn>0;
  }
  if(s.battle===null) return true;
  const b=s.battle;
  return !!b && within(b.turn,s.moves) && within(b.hp,forgeHull(s)) && b.hp>0 &&
    within(b.enemy,forgeEnemyHull[s.stage]) && b.enemy>0 && within(b.energy,forgeCapacity(s));
}
function delveLevel(s){return 1+[2,5,9,12].filter(kills=>s.kills>=kills).length;}
function delveHull(s){return 24+3*(delveLevel(s)-1);}
function validDelveSession(s){
  const within=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  if(!within(s.seed,0xffffffff)||!within(s.floor,3)||!within(s.at,11)||
    !within(s.visited,4095)||!within(s.used,4095)||!(s.visited&1)||
    !(s.visited&(1<<s.at))||(s.used&s.visited)!==s.used||
    !within(s.kills,13)||!within(s.hp,delveHull(s))||!within(s.focus,5)||
    !within(s.potions,8)||!within(s.scrolls,14)||typeof s.staff!=="boolean"||
    !within(s.weapon,1)||(s.weapon===1&&!s.staff)||
    !Array.isArray(s.ranks)||s.ranks.length!==2||!s.ranks.every(v=>within(v,3))||
    (!s.staff&&s.ranks[1]!==0)||!within(s.charms,7)||!within(s.charm,3)||
    (s.charm>0&&!(s.charms&(1<<(s.charm-1))))||
    !["explore","lost","won"].includes(s.phase)||typeof s.note!=="string"||s.note.length>320) return false;
  const hasKey=Boolean(s.used&4);
  if((s.phase==="lost")!==(s.hp===0)) return false;
  if(s.phase==="won" && !(s.floor===3&&s.at===1&&hasKey&&(s.used&2))) return false;
  if(s.fight===null) return true;
  const b=s.fight;
  return s.phase==="explore"&&[1,2,3,4].includes(s.at)&&!(s.used&(1<<s.at))&&
    (s.at!==1||(s.floor===3&&hasKey))&&within(b.hp,40)&&b.hp>0&&within(b.turn,s.moves)&&
    within(b.back,11)&&b.back!==s.at&&Boolean(s.visited&(1<<b.back));
}
function validState(value,n,mode="Circuit"){
  const integer=x=>Number.isSafeInteger(x)&&x>=0;
  if(!value||!integer(value.moves)||!integer(value.hints??0))return false;
  if(mode==="Delve")return validDelveSession(value);
  if(mode==="Forge")return validForgeSession(value);
  if(mode==="Loop" || mode==="Bridges"){
    const length=value.turns?.length;
    const fits=mode==="Loop" ? length===2*n*(n+1) : length>=1 && length<=2*n*(n-1);
    return fits && Array.isArray(value.turns) && value.turns.every(v=>integer(v)&&v<=2) &&
      Array.isArray(value.history) && value.history.length<=Math.min(256,value.moves) &&
      value.history.every(v=>integer(v)&&v<3*length);
  }
  if(mode==="Witness")return validWitnessSession(value);
  if(mode==="Paper"){
    const bounded=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
    const uniqueList=(a,max,length)=>Array.isArray(a)&&a.length<=length&&
      a.every(v=>bounded(v,0,max))&&new Set(a).size===a.length;
    return uniqueList(value.tray,5,2)&&uniqueList(value.findings,2,3)&&
      bounded(value.offset,0,100)&&bounded(value.page,0,2)&&
      Array.isArray(value.events)&&value.events.length===6&&value.events.every(v=>bounded(v,-1,5))&&
      (value.page===0||value.findings.length===3)&&
      (value.page!==2||paperTimelineComplete(value.events));
  }
  if(mode==="Beacon"){
    const bounded=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
    return ["ready","lost","won"].includes(value.phase)&&bounded(value.wave,0,4)&&
      bounded(value.hp,1,12)&&bounded(value.supply,0,12)&&Array.isArray(value.levels)&&
      value.levels.length===3&&value.levels.every(v=>bounded(v,1,3))&&
      (value.phase!=="won"||value.wave===4);
  }
  if(mode==="Echo")return validEchoSession(value);
  if(mode==="Knock"){
    const pair=a=>Array.isArray(a)&&a.length===2&&a.every(i=>Number.isInteger(i)&&i>=-1&&i<4);
    const trims=value.trims;
    if(trims!==undefined&&!(Array.isArray(trims)&&trims.length===2&&trims.every(r=>r===null||
      (Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[0]>=0&&r[0]<r[1]&&r[1]<=74))))return false;
    return integer(value.stage)&&value.stage<=4&&pair(value.sync)&&pair(value.cuts)&&
      Number.isInteger(value.verdict)&&value.verdict>=-1&&value.verdict<3&&
      typeof value.verified==="boolean"&&typeof value.tip==="boolean";
  }
  if(mode==="Cipher"){
    return Array.isArray(value.translation) && value.translation.length===n &&
      value.translation.every(port=>Number.isInteger(port) && port>=-1 && port<n) &&
      value.translation.filter(port=>port!==-1).length<=value.moves && (value.hints??0)<=value.moves;
  }
  if(mode==="Code"){
    const {width,colors}=codeRules(n);
    const symbols=a=>Array.isArray(a)&&a.every(x=>integer(x)&&x<colors);
    return Array.isArray(value.guesses)&&value.guesses.length===value.moves&&
      value.guesses.every(g=>symbols(g)&&g.length===width)&&symbols(value.draft)&&
      value.draft.length<=width&&(value.hints??0)<=width;
  }
  if(mode==="Route"){
    const path=value.path;
    return Array.isArray(path)&&path.length>0&&path.length<=n*n&&new Set(path).size===path.length&&
      path.every(x=>integer(x)&&x<n*n)&&value.moves>=path.length-1;
  }
  if(!Array.isArray(value.turns)||value.turns.length!==n*n||
    !value.turns.every(integer)||!integer(value.moves)||!integer(value.hints??0)||
    !Array.isArray(value.history)||value.history.length>Math.min(256,value.moves))return false;
  if(["Stars","Akari","Laser"].includes(mode)){
    const largest=mode==="Laser"?1:2;
    return value.turns.every(x=>x<=largest)&&value.history.every(action=>
      integer(action)&&action<3*n*n&&action%3<=largest);
  }
  if(mode==="Picture")return value.turns.every(x=>x===0||x===1||x===2)&&value.history.every(i=>integer(i)&&i<3*n*n);
  const remaining=[...value.turns];
  for(const i of value.history){
    if(!integer(i)||i>=n*n||remaining[i]===0)return false;
    remaining[i]--;
  }
  return true;
}
function validWitnessSession(s){
  return Number.isInteger(s.round)&&s.round>=0&&s.round<4&&["open","solved"].includes(s.phase)&&
    Array.isArray(s.misses)&&s.misses.length<=3&&new Set(s.misses).size===s.misses.length&&
    s.misses.every(id=>Number.isInteger(id)&&id>=0&&id<4)&&
    s.moves>=s.misses.length&&s.moves<=3*s.round+s.misses.length;
}
function validEchoSession(s){
  const bounded=(v,high)=>Number.isSafeInteger(v)&&v>=0&&v<=high;
  const list=(a,high,limit)=>Array.isArray(a)&&a.length<=limit&&a.every(v=>bounded(v,high));
  const relics=["lamp","door","word"],endings=["cut","watch","stay"];
  if(!["hub","board","relic","replay","ending"].includes(s.phase)||!Array.isArray(s.traces)||s.traces.length>5)return false;
  const count=s.traces.length,n=Math.min(8,4+count);
  if((s.phase==="ending"&&count!==5)||(s.phase==="replay"&&!count)||
     (count===5&&["board","relic","hub"].includes(s.phase)))return false;
  return s.traces.every((t,i)=>t&&relics.includes(t.relic)&&typeof t.woven==="boolean"&&bounded(t.paradox,100)&&
    list(t.placements,(4+i)**2-1,4+i)&&new Set(t.placements).size===4+i)&&
    list(s.cells,n*n-1,n*n)&&new Set(s.cells).size===s.cells.length&&list(s.history,n*n-1,256)&&
    bounded(s.paradox,100)&&bounded(s.causal,Number.MAX_SAFE_INTEGER)&&bounded(s.credits,5)&&
    bounded(s.roundMoves,Number.MAX_SAFE_INTEGER)&&bounded(s.undos,Number.MAX_SAFE_INTEGER)&&
    typeof s.locked==="boolean"&&typeof s.revisedFourth==="boolean"&&
    Array.isArray(s.seen)&&s.seen.length<=3&&new Set(s.seen).size===s.seen.length&&s.seen.every(e=>endings.includes(e))&&
    (s.phase==="ending"?s.seen.includes(s.ending):s.ending===null)&&typeof s.interference==="string"&&s.interference.length<=120;
}
function checkProfile(data){
  if(![2,3,4].includes(data?.version)||!chartSpec(data.current)||chartSpec(data.roam)?.mode!=="Circuit"||chartSpec(data.roam).sector===undefined)return false;
  if(data.favorites!=null&&(!Array.isArray(data.favorites)||data.favorites.length>Object.keys(games).length||
    !data.favorites.every(m=>Object.hasOwn(games,m))||new Set(data.favorites).size!==data.favorites.length))return false;
  if(data.last!=null&&(typeof data.last!=="object"||Array.isArray(data.last)||Object.entries(data.last).some(([m,k])=>chartSpec(k)?.mode!==m)))return false;
  for(const field of ["sessions","records"]){
    if(!data[field]||typeof data[field]!=="object"||Array.isArray(data[field]))return false;
    for(const [key,value] of Object.entries(data[field])){
      const spec=chartSpec(key);if(!spec)return false;
      if(field==="sessions"&&!validState(value,spec.n,spec.mode))return false;
      if(field==="records"&&(!Number.isInteger(value)||value<10*spec.n**2||value>20*spec.n**2))return false;
    }
  }
  return true;
}

if(typeof module!=="undefined"&&module.exports)module.exports={games,chartSpec,checkProfile};
