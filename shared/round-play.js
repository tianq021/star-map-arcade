"use strict";
const mode=document.body.dataset.mode;
let key,spec,map,state,won=false,tip=null,message="";

function saveAndRender(){
  const complete=roundGame.solved(map,state);
  if(complete&&!won)message=awardRound(key,state,spec.n);
  won=complete;saveRound(key,state);render();
}
function enter(request,persist=true){
  let next=chartSpec(request);
  if(next?.mode!==mode||(!sandbox&&next.level>stats.level)){
    request=games[mode].firstChart;next=chartSpec(request);
  }
  key=request;spec=next;map=roundGame.generate(spec);
  profile.current=key;profile.last[mode]=key;
  state=profile.sessions[key]??roundGame.newState(map);
  if(roundGame.valid&&!roundGame.valid(map,state))state=roundGame.newState(map);
  state.hints??=0;profile.sessions[key]=state;won=roundGame.solved(map,state);tip=null;message="";
  if(sandbox||routeParam("chart")!==null){
    const url=new URL(location.href);url.hash=new URLSearchParams({[sandbox?"sandbox":"chart"]:key});
    if(url.href!==location.href)history.replaceState(null,"",url.href);
  }
  $("name").textContent=games[mode].name;
  $("guide").textContent=roundGame.guide;
  $("modeRules").textContent=roundGame.guide;
  $("modeRules").nextElementSibling.textContent=roundGame.controls;
  if(roundGame.scoring)$("scoringRules").textContent=roundGame.scoring(spec);
  $("chartId").value=spec.id;$("sector").selectedIndex=spec.sector;
  $("trial").href=gameURL(key,true);$("diag").hidden=true;
  roundGame.build();
  if(persist)saveRound(key,state);
  render();
}
function render(){
  roundGame.render();
  const panel=document.querySelector(".panel"),notice=$("notice");panel.classList.toggle("complete",won);
  notice.replaceChildren();
  if(won){
    notice.append(roundGame.success+message+" ");
    const next=document.createElement("button");next.className="next";next.textContent="下一关 →";
    next.onclick=()=>enter(chartKey(spec.sector,spec.id===maxChart?1:spec.id+1,mode));notice.append(next);
  }else notice.textContent=message;
  $("personal").textContent=spec.name+" · 图号 "+spec.id+" · "+(profile.records[key]?"最高 "+profile.records[key]+" 分":"首通奖励 "+spec.n**2+" 经验");
  $("rank").textContent=sandbox?"本地试玩":"Lv."+stats.level;
  $("total").textContent="总分 "+stats.points.toLocaleString("zh-CN");$("xpBar").value=stats.xp%40;
  $("xpText").textContent=sandbox?"全星域开放 · 试玩进度仅在本窗口保留":"本级经验 "+stats.xp%40+" / 40";
  Array.from($("sector").options).forEach((option,i)=>{
    const s=sectors[i];option.disabled=!sandbox&&s.level>stats.level;
    option.textContent=s.name+" · "+roundGame.sectorLabel(s)+(option.disabled?" · Lv."+s.level:"");
  });
}
for(const s of sectors)$("sector").add(new Option(s.name));
$("chartForm").onsubmit=e=>{
  e.preventDefault();const id=$("chartId").valueAsNumber,sector=$("sector").selectedIndex;
  if(Number.isInteger(id)&&id>=1&&id<=maxChart&&(sandbox||stats.level>=sectors[sector].level))enter(chartKey(sector,id,mode));
};
roundGame.bindControls();
$("hint").onclick=()=>{
  if(won)return;
  roundGame.hint();saveAndRender();
};
$("reset").onclick=()=>{profile.sessions[key]=roundGame.newState(map);enter(key);};
$("inspect").onclick=()=>{
  $("diag").value=JSON.stringify({key,mode,moves:state.moves,hints:state.hints,won});$("diag").hidden=false;$("diag").select();
};
function afterImport(){
  if(chartSpec(profile.current).mode===mode)enter(profile.current,false);
  else location.assign(gameURL(profile.current));
}
function refreshRound(){if(!sandbox){profile=loadProfile();stats=totals();enter(key,false);}}
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshRound();});
window.addEventListener("pageshow",e=>{if(e.persisted)refreshRound();});
const requested=sandbox?trialKey:routeParam("chart");
if(sandbox&&chartSpec(requested)&&chartSpec(requested).mode!==mode)location.replace(gameURL(requested,true));
else enter(chartSpec(requested)?.mode===mode?requested:lastChart(mode));
