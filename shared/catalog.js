"use strict";

// Keep mode IDs, chart prefixes and seed tags stable across save versions.
const games = {
  Stars: {
    name: "星之战", page: "星之战.html", folder: "star-battle", prefix: "s", seedTag: 5, firstChart: "s1-1",
    cardClass: "starCard", description: "每行、每列、每个星区各留一颗星，相邻八格都要空开。"
  },
  Akari: {
    name: "点灯", page: "点灯.html", folder: "akari", prefix: "a", seedTag: 6, firstChart: "a1-1",
    cardClass: "akariCard", description: "绕开遮光墙摆放灯盏，同时满足墙上的数字，照亮每一个白格。"
  },
  Laser: {
    name: "激光反射", page: "激光反射.html", folder: "laser", prefix: "l", seedTag: 7, firstChart: "l1-1",
    cardClass: "laserCard", description: "转动斜镜，带着光束穿过全部晶片，再射入接收器。"
  },
  Code: {
    name: "色码破译", page: "色码破译.html", folder: "codebreaker", prefix: "m", seedTag: 3, firstChart: "m1-1",
    cardClass: "codeCard", description: "对照每次猜测的正位与错位提示，推断藏起来的颜色序列。"
  },
  Route: {
    name: "数字连线", page: "数字连线.html", folder: "number-route", prefix: "r", seedTag: 4, firstChart: "r1-1",
    cardClass: "routeCard", description: "顺着箭头跳向下一格，依次经过锚点，把整张棋盘连成一笔。"
  },
  Circuit: {
    name: "星图接线", page: "接通星图.html", folder: "circuit", prefix: "", seedTag: 0, firstChart: "c0",
    cardClass: "circuitCard", description: "旋转线路，让光从星核出发，穿过星门，点亮每颗星。"
  },
  Lights: {
    name: "十字翻灯", page: "十字翻灯.html", folder: "lights", prefix: "f", seedTag: 1, firstChart: "f1-1",
    cardClass: "lightsCard", description: "一盏灯会牵动四个邻居。找出让整片灯阵熄灭的点击顺序。"
  },
  Picture: {
    name: "方格数织", page: "方格数织.html", folder: "nonogram", prefix: "p", seedTag: 2, firstChart: "p1-1",
    cardClass: "pictureCard", description: "读出行与列的数字，逐格推理，在空白棋盘上还原图案。"
  }
};

const modesByPrefix = new Map(Object.entries(games).map(([mode, game]) => [game.prefix, mode]));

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
  const tag=games[mode].seedTag;
  seed=(Math.imul(seed^(seed>>>16),0xc2b2ae35)^Math.imul(tag,0x91e10da5))>>>0;
  return {...cfg,sector,id,seed,mode,twists:Math.ceil(cfg.n**2*.55)};
}

function codeRules(n){return {width:n===4?3:n===8?5:4,colors:Math.min(n,6)};}
function validState(value,n,mode="Circuit"){
  const integer=x=>Number.isSafeInteger(x)&&x>=0;
  if(!value||!integer(value.moves)||!integer(value.hints??0))return false;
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
  if(mode==="Picture")return value.turns.every(x=>x<=2)&&value.history.every(i=>integer(i)&&i<3*n*n);
  const remaining=[...value.turns];
  for(const i of value.history){
    if(!integer(i)||i>=n*n||remaining[i]===0)return false;
    remaining[i]--;
  }
  return true;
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
