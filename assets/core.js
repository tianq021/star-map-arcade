"use strict";
const levels=[
  {name:"初航",n:3,seed:129,twists:3},
  {name:"回声",n:4,seed:702,twists:8},
  {name:"远潮",n:5,seed:211,twists:16}
];
const $=id=>document.getElementById(id);
const directions=["上","右","下","左"];
const oldKey="star-route.puzzle.v1",storageKey="star-route.puzzle.v3",maxChart=2147483647;
const defaults={Circuit:"c0",Lights:"f1-1",Picture:"p1-1",Code:"m1-1",Route:"r1-1"};
function routeParam(name){
  return new URLSearchParams(location.hash.slice(1)).get(name)??new URL(location.href).searchParams.get(name);
}
const trialKey=routeParam("sandbox");
const sandbox=trialKey!==null;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const sectors=[
  {name:"双岸",n:4,level:1,regions:2,locks:0},
  {name:"锚地",n:5,level:2,regions:2,locks:3},
  {name:"折光",n:6,level:4,regions:3,locks:3},
  {name:"深空",n:8,level:7,regions:3,locks:8}
];
function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function neighbor(index,dir,n){
  if(dir===0)return index>=n?index-n:-1;
  if(dir===1)return index%n<n-1?index+1:-1;
  if(dir===2)return index+n<n*n?index+n:-1;
  return index%n?index-1:-1;
}
function chartKey(sector,id,mode="Circuit"){return ({Circuit:"",Lights:"f",Picture:"p",Code:"m",Route:"r"})[mode]+(sector+1)+"-"+id;}
function chartSpec(key){
  if(typeof key!=="string")return null;
  if(/^c[0-2]$/.test(key)){
    const index=Number(key[1]);return {...levels[index],index,mode:"Circuit"};
  }
  const match=/^([fpmr]?)([1-4])-([1-9]\d{0,9})$/.exec(key);
  if(!match||Number(match[3])>maxChart)return null;
  const sector=Number(match[2])-1,id=Number(match[3]),cfg=sectors[sector];
  let seed=(Math.imul(id,0x85ebca6b)^Math.imul(sector+1,0x27d4eb2d))>>>0;
  const tag=["","f","p","m","r"].indexOf(match[1]);
  seed=(Math.imul(seed^(seed>>>16),0xc2b2ae35)^Math.imul(tag,0x91e10da5))>>>0;
  return {...cfg,sector,id,seed,mode:["Circuit","Lights","Picture","Code","Route"][tag],twists:Math.ceil(cfg.n**2*.55)};
}

const games = {
  Circuit: {name:"星图接线",page:"接通星图.html"},
  Lights: {name:"十字翻灯",page:"十字翻灯.html"},
  Picture: {name:"方格数织",page:"方格数织.html"},
  Code: {name:"色码破译",page:"色码破译.html"},
  Route: {name:"数字连线",page:"数字连线.html"}
};
const puzzles = Object.create(null);
function gameURL(key, trial=false){
  const s=chartSpec(key);
  const url=new URL(games[s.mode].page,location.href);
  url.hash=new URLSearchParams({[trial?"sandbox":"chart"]:key}).toString();
  return url.href;
}
