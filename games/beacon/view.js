"use strict";

const watchKey=games.Beacon.firstChart;
let watch,battle=null,paused=false,aim=null,locked=-1,held=null;
let lastFrame=0,carry=0,previewClock=0,lastPaint=0,lastReadout=0,checkpoint="";
const laneButtons=[],upgradeButtons=[];
const mastLights=Array.from({length:12},()=>$("segments").appendChild(document.createElement("i")));
function selectLane(lane){
  if(held!==null)return;
  locked=lane;aim=coast[lane]?.angle??null;
  readInstruments();
}
coast.forEach((side,i)=>{
  const button=document.createElement("button");
  button.type="button";button.className="lane";button.style.setProperty("--lane",side.color);
  button.innerHTML="<b aria-hidden='true'></b><span></span><em></em><kbd></kbd><i aria-hidden='true'></i>";
  button.querySelector("b").textContent=side.symbol;button.querySelector("span").textContent=side.name;
  button.querySelector("kbd").textContent=i+1;
  button.title=side.tower+" · "+side.detail;button.onclick=()=>selectLane(locked===i?-1:i);
  $("channels").append(button);laneButtons.push(button);
  const upgrade=document.createElement("button");upgrade.type="button";upgrade.className="upgrade";
  upgrade.append(document.createElement("span"),document.createElement("small"));
  upgrade.title=side.name+" · "+side.detail+"，升级提升伤害";
  upgrade.onclick=()=>{
    const cost=watch.levels[i];
    if(battle||watch.phase!=="ready"||cost>=3||watch.supply<cost)return;
    watch.supply-=cost;watch.levels[i]++;saveWatch();renderStation();
    $("notice").textContent=side.tower+"已升至 "+watch.levels[i]+" 级。";
  };
  $("upgrades").append(upgrade);upgradeButtons.push(upgrade);
});
$("repair").onclick=()=>{
  if(battle||watch.phase!=="ready"||!watch.supply||watch.hp>=12)return;
  watch.hp=Math.min(12,watch.hp+3);watch.supply--;saveWatch();renderStation();
  $("notice").textContent="修补完成，当前耐久 "+watch.hp+"。";
};
function saveWatch(){
  profile.current=watchKey;profile.last.Beacon=watchKey;profile.sessions[watchKey]={...watch,levels:[...watch.levels]};
  checkpoint=JSON.stringify(profile.sessions[watchKey]);saveRound(watchKey,profile.sessions[watchKey]);
}
function previewAngle(){
  return aim??(document.documentElement.dataset.motion==="off"?coast[0].angle:coast[0].angle+previewClock*.34);
}
function readInstruments(){
  const hp=battle?.hp??(watch.phase==="lost"?0:watch.hp);
  $("health").textContent=hp+" / 12";mastLights.forEach((el,i)=>el.classList.toggle("empty",i>=hp));
  $("status").textContent=battle?(paused?"已暂停":"海面 "+battle.boats.length+" 艘")+" · 已拦截 "+battle.sunk+"/"+battle.schedule.length:
    watch.phase==="won"?"天已亮":watch.phase==="lost"?"灯塔失守":"整备中";
  $("lampMode").textContent=held!==null?"手动照射":locked>=0?"锁定"+coast[locked].name:"自动巡航";
  $("sweep").setAttribute("aria-pressed",String(aim===null));
  laneButtons.forEach((button,i)=>{
    const charge=battle?.towers[i].charge??0,boats=battle?.boats.filter(b=>b.lane===i).length??0;
    button.setAttribute("aria-pressed",String(locked===i));button.style.setProperty("--charge",charge/3);
    button.querySelector("em").textContent=battle?boats+" 艘":coast[i].tower;
  });
}
function renderStation(){
  const wave=tides[watch.wave],won=watch.phase==="won",lost=watch.phase==="lost";
  $("tideTitle").textContent=won?"天光抵达雾岬":lost?"灯塔失守":"第 "+(watch.wave+1)+" / "+tides.length+" 潮 · "+wave.name;
  $("brief").textContent=won?"五潮已过，最后一艘引航船正在返港。":lost?"回到本潮开战前，可以用剩余补给修塔或强化岸防。":wave.brief;
  $("command").textContent=battle?(paused?"继续守灯":"暂停"):(won?"再守一夜":lost?"重新整备":"迎战第 "+(watch.wave+1)+" 潮");
  $("supply").textContent=watch.supply+" 份可用";
  $("storesGuide").textContent=battle?"下一潮前可用补给强化岸防。":"强化守备塔能提高伤害。每守过一潮获得 2 份补给。";
  upgradeButtons.forEach((button,i)=>{
    const level=watch.levels[i];button.firstChild.textContent=coast[i].tower+" · "+level+" 级";
    button.lastChild.textContent=level>=3?"已满级":"升级 "+level+" 份";
    button.disabled=Boolean(battle)||watch.phase!=="ready"||level>=3||watch.supply<level;
  });
  $("repair").disabled=Boolean(battle)||watch.phase!=="ready"||watch.hp===12||watch.supply<1;
  readInstruments();
}
function cancelHold(){
  const id=held;held=null;
  if(id!==null&&sea.hasPointerCapture(id))sea.releasePointerCapture(id);
  if(id!==null){locked=-1;aim=null;}
}
function startTide(){
  cancelHold();battle=newTide(watch);if(aim!==null)battle.angle=aim;
  paused=false;carry=0;lastFrame=0;saveWatch();renderStation();$("notice").textContent="";
}
function pauseTide(){
  if(!battle||paused)return;
  paused=true;cancelHold();carry=0;renderStation();
}
function command(){
  if(battle){
    if(paused){paused=false;lastFrame=0;renderStation();}
    else pauseTide();
  }else if(watch.phase==="won"){loadWatch(newWatch());saveWatch();}
  else if(watch.phase==="lost"){
    watch.phase="ready";saveWatch();renderStation();
    $("notice").textContent="已回到本潮开战前。";
  }
  else startTide();
}
$("command").onclick=command;
$("sweep").onclick=()=>selectLane(-1);
function aimPointer(e){
  const rect=sea.getBoundingClientRect();
  const x=(e.clientX-rect.left)*seaWidth/rect.width-origin[0];
  const y=(e.clientY-rect.top)*seaHeight/rect.height-origin[1];
  if(Math.hypot(x,y)>5)aim=Math.atan2(y,x);
}
sea.onpointerdown=e=>{
  if(e.button!==0||held!==null||paused||watch.phase!=="ready")return;
  held=e.pointerId;locked=-1;sea.setPointerCapture(held);aimPointer(e);readInstruments();
};
sea.onpointermove=e=>{if(e.pointerId===held)aimPointer(e);};
function release(e){if(e.pointerId===held){cancelHold();readInstruments();}}
sea.onpointerup=sea.onpointercancel=sea.onlostpointercapture=release;
document.addEventListener("keydown",e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$("rules").open)return;
  if(["0","1","2","3"].includes(e.key)){e.preventDefault();selectLane(Number(e.key)-1);}
  else if(e.code==="Space"&&battle&&!e.target.closest("button,input,select,textarea,a")){
    e.preventDefault();command();
  }
});
function finishTide(){
  const result=battle;cancelHold();battle=null;paused=false;aim=null;locked=-1;
  settleTide(watch,result);
  let message="本潮拦截 "+result.sunk+" 艘，漏过 "+result.escaped+" 艘。";
  if(watch.phase==="won"){
    message+=" "+awardRound(watchKey,{moves:(12-watch.hp)*6,hints:0},chartSpec(watchKey).n);
  }else if(watch.phase==="ready")message+=" 补给船已到岸。";
  saveWatch();renderStation();$("notice").textContent=message;
}
function frame(time){
  const delta=lastFrame?Math.min(.15,(time-lastFrame)/1000):0;lastFrame=time;
  if(!document.hidden){
    if(battle&&!paused){
      carry+=delta;
      while(carry>=1/30&&!battle.result){sail(battle,1/30,aim);carry-=1/30;}
      if(battle.result)finishTide();
    }else if(!battle&&!$("rules").open)previewClock+=delta;
    if(time-lastPaint>=32){
      paintSea(battle,battle?.angle??previewAngle(),battle?.elapsed??previewClock,watch.wave,watch.phase);lastPaint=time;
    }
    if(battle&&time-lastReadout>=180){readInstruments();lastReadout=time;}
  }
  requestAnimationFrame(frame);
}
function loadWatch(saved){
  watch=saved?{...saved,levels:[...saved.levels]}:newWatch();
  battle=null;paused=false;cancelHold();aim=null;locked=-1;carry=0;
  checkpoint=JSON.stringify(saved??null);
  $("notice").textContent="";renderStation();
}
function reloadWatch(){
  if(sandbox)return;
  profile=loadProfile();stats=totals();const saved=profile.sessions[watchKey]??null;
  if(JSON.stringify(saved)!==checkpoint)loadWatch(saved);
}
function afterImport(){
  if(chartSpec(profile.current)?.mode==="Beacon")loadWatch(profile.sessions[watchKey]);
  else location.assign(gameURL(profile.current));
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseTide();lastFrame=0;});
window.addEventListener("pagehide",pauseTide);
window.addEventListener("pageshow",e=>{if(e.persisted)reloadWatch();});
window.addEventListener("storage",e=>{if(e.key===storageKey)reloadWatch();});
$("help").onclick=()=>{pauseTide();$("rules").showModal();};
$("modeRules").textContent="守住五潮。长按海面控制光束，松手自动巡航。点水道或按 1、2、3 可锁定方向，按 0 恢复巡航。";
$("modeRules").nextElementSibling.textContent="被照亮的守备塔可攻击整条水道，离开光束后有三秒余电。快艇撞塔损失 1 耐久，暗行舟损失 2，铁甲舰损失 3。";
$("scoringRules").textContent="满耐久通关可得 720 分，每损失一点耐久少得 30 分。首通获得 36 经验。每潮开战前自动保存，离开后可从本潮整备继续。";
$("scoringRules").nextElementSibling.hidden=true;
$("trial").href=gameURL(watchKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify({watch,elapsed:battle?.elapsed});};
const restart=document.createElement("button");restart.type="button";restart.className="quiet";restart.textContent="从第一潮重开";
restart.onclick=()=>{if(confirm("从第一潮重新开始守夜？大厅最高分会保留。")){$("rules").close();loadWatch(newWatch());saveWatch();}};
$("rules").querySelector(".backups").append(restart);
if(sandbox&&chartSpec(trialKey)&&trialKey!==watchKey)location.replace(gameURL(trialKey,true));
else{loadWatch(profile.sessions[watchKey]);saveWatch();requestAnimationFrame(frame);}
