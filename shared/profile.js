"use strict";
function fresh(map){return {turns:[...map.initial],history:[],moves:0,hints:0};}
function codeRules(n){return {width:n===4?3:n===8?5:4,colors:Math.min(n,6)};}
function validState(value,n,mode="Circuit"){
  const integer=x=>Number.isSafeInteger(x)&&x>=0;
  if(!value||!integer(value.moves)||!integer(value.hints??0))return false;
  if(mode==="Code"){
    const {width,colors}=codeRules(n);
    const symbols=a=>Array.isArray(a)&&a.every(x=>integer(x)&&x<colors);
    return Array.isArray(value.guesses)&&value.guesses.length===value.moves&&
      value.guesses.every(g=>symbols(g)&&g.length===width)&&symbols(value.draft)&&
      value.draft.length<=width&&value.hints<=width;
  }
  if(mode==="Route"){
    const path=value.path;
    return Array.isArray(path)&&path.length>0&&path.length<=n*n&&new Set(path).size===path.length&&
      path.every(x=>integer(x)&&x<n*n)&&value.moves>=path.length-1;
  }
  if(!Array.isArray(value.turns)||value.turns.length!==n*n||
    !value.turns.every(integer)||!integer(value.moves)||!integer(value.hints??0)||
    !Array.isArray(value.history)||value.history.length>Math.min(256,value.moves))return false;
  if(mode==="Picture")return value.turns.every(x=>x<=2)&&value.history.every(i=>integer(i)&&i<3*n*n);
  const remaining=[...value.turns];
  for(const i of value.history){
    if(!integer(i)||i>=n*n||remaining[i]===0)return false;
    remaining[i]--;
  }
  return true;
}
function score(state,n){
  return 10*n*n+Math.max(0,5*(2*n*n-state.moves)-10*(state.hints||0));
}
function emptyProfile(){return {version:4,favorites:[],current:"c0",roam:"1-1",last:{},sessions:{},records:{}};}
function readStorage(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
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
