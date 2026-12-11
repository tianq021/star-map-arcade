"use strict";
function fresh(map){return {turns:[...map.initial],history:[],moves:0,hints:0};}
function score(state,n){
  return 10*n*n+Math.max(0,5*(2*n*n-state.moves)-10*(state.hints||0));
}
function emptyProfile(){return {version:4,favorites:[],current:"c0",roam:"1-1",last:{},sessions:{},records:{}};}
function readStorage(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function fromLegacy(old){
  const p=emptyProfile();
  for(const [i,m] of classics.entries()){
    const state=old?.states?.[i];if(!validState(state,m.n))continue;
    p.sessions["c"+i]={...state,hints:0};
    if(trace(m,state.turns).lit.size===m.n**2)p.records["c"+i]=score(state,m.n);
  }
  if(Number.isInteger(old?.current)&&classics[old.current])p.current="c"+old.current;
  return p;
}

function loadProfile(){
  if(sandbox)return emptyProfile();
  const stored=readStorage(storageKey)??readStorage("star-route.puzzle.v2");
  const result=checkProfile(stored)?stored:fromLegacy(readStorage(oldKey));
  result.version=4;result.last??={};result.favorites??=[];return result;
}
let profile=loadProfile();
function totals(){
  let points=0,xp=0;
  for(const [key,value] of Object.entries(profile.records)){points+=value;xp+=chartSpec(key).n**2;}
  return {points,xp,level:1+Math.floor(xp/40)};
}
let stats=totals();

function writeProfile(){
  if(sandbox)return;
  localStorage.setItem(storageKey,JSON.stringify(profile));
  window.dispatchEvent(new Event("arcade-save"));
}
function lastChart(mode){
  const current=chartSpec(profile.current);
  return profile.last[mode]??(current?.mode===mode?profile.current:games[mode].firstChart);
}

function saveRound(key,state){
  const spec=chartSpec(key),pageMode=spec.mode;
  if(sandbox)return;
  try{const disk=readStorage(storageKey);
    if(checkProfile(disk)){
      profile.favorites=disk.favorites??[];
      profile.sessions={...profile.sessions,...disk.sessions,[key]:state};
      const best=Math.max(profile.records[key]||0,disk.records[key]||0);
      profile.records={...disk.records};if(best)profile.records[key]=best;
      profile.last={...profile.last,...disk.last,[pageMode]:key};
      if(pageMode!=="Circuit"||spec.index!==undefined)profile.roam=disk.roam;
      stats=totals();
    }
    writeProfile();$("saveWarning").textContent="";}
  catch{$("saveWarning").textContent="浏览器未能保存。请在「玩法」中导出存档。";}
}
function awardRound(key,state,n){
  const value=score(state,n),previous=profile.records[key]||0;
  const added=Math.max(0,value-previous),oldLevel=stats.level;
  if(added){profile.records[key]=value;stats=totals();}
  let rewardText="本局 "+value+" 分";
  if(!previous)rewardText+=" · 经验 +"+n**2;
  else if(added)rewardText+=" · 纪录提高 "+added+" 分";
  if(stats.level>oldLevel){
    rewardText+=" · 升至 Lv."+stats.level;
    const opened=sectors.filter(s=>s.level>oldLevel&&s.level<=stats.level);
    if(opened.length)rewardText+=" · 解锁"+opened.map(s=>s.name).join("、");
  }
  return rewardText;
}
