"use strict";

const forgeKey=games.Forge.firstChart, canvas=$("scene"), brush=canvas.getContext("2d");
let pilotState, snapshot, slot="weapon", flash=null, lastDraw=-Infinity;
const actionButtons={}, slotButtons=Array.from(document.querySelectorAll("[data-slot]"));
for(const [i,stage] of forgeStages.entries()){
  $("route").add(new Option("第 "+(i+1)+" 关 · "+stage.site,String(i)));
}
for(const [id,action] of Object.entries(forgeActions)){
  const button=document.createElement("button");
  button.type="button";button.append(document.createElement("b"),document.createElement("small"));
  button.firstChild.textContent=action.name;
  button.onclick=()=>{
    if(!currentForge()) return;
    const result=actForge(pilotState,id);
    if(!result) return;
    if(result.boss){
      pilotState.report+=" "+awardRound(forgeKey,{moves:result.scoreMoves,hints:0},chartSpec(forgeKey).n);
    }
    flash={...result,start:performance.now()};
    persistForge();renderForge();
    if(!pilotState.battle) $("launch").focus();
  };
  actionButtons[id]=button;$("actions").append(button);
}
function persistForge(){
  profile.current=forgeKey;profile.last.Forge=forgeKey;profile.sessions[forgeKey]=pilotState;
  snapshot=JSON.stringify(pilotState);
  saveRound(forgeKey,pilotState);
}
function loadForge(){
  const saved=profile.sessions[forgeKey];
  pilotState=saved??newForge();snapshot=JSON.stringify(saved??null);
  flash=null;renderForge();
}
function currentForge(){
  if(sandbox) return true;
  profile=loadProfile();stats=totals();
  if(JSON.stringify(profile.sessions[forgeKey]??null)===snapshot) return true;
  loadForge();return false;
}
function afterImport(){
  if(chartSpec(profile.current)?.mode==="Forge") loadForge();
  else location.assign(gameURL(profile.current));
}
function renderRack(){
  const s=pilotState, items=slot==="weapon"?forgeWeapons:slot==="gear"?forgeGear:forgeForms;
  for(const button of slotButtons) button.setAttribute("aria-pressed",String(button.dataset.slot===slot));
  const rack=$("rack");
  const focused=rack.contains(document.activeElement)?document.activeElement.dataset.item:null;
  rack.replaceChildren();
  items.forEach((item,i)=>{
    const isForm=slot==="form";
    const required=isForm?(i===0?1:3):forgeUnlocks[slot][i];
    const unlocked=isForm?forgeLevel(s)>=required:s.cleared>=required;
    const chosen=s[slot]===i;
    const button=document.createElement("button"), title=document.createElement("strong");
    const status=document.createElement("em"), detail=document.createElement("small");
    button.type="button";button.dataset.item=i;
    button.setAttribute("aria-pressed",String(chosen));
    button.disabled=!unlocked || !!s.battle || !!s.result;
    title.textContent=item.name+(slot==="weapon" && s.forge[i]?" +"+s.forge[i]:"");
    status.textContent=chosen?"已装配":!unlocked?(isForm?"Lv."+required:"第 "+required+" 关掉落"):"可装配";
    title.append(status);detail.textContent=item.detail;button.append(title,detail);
    button.onclick=()=>{
      if(!currentForge() || !fitForge(pilotState,slot,i)) return;
      pilotState.report=(isForm?"机体已切换为":"已装配")+item.name+"。";
      persistForge();renderForge();
    };
    rack.append(button);
  });
  if(focused!==null) rack.children[Number(focused)]?.focus();
  const tune=s.forge[s.weapon],cost=forgeCosts[tune],upgrade=$("upgrade");
  upgrade.hidden=slot!=="weapon";
  upgrade.disabled=!!s.battle || !!s.result || cost===undefined || s.alloy<cost;
  upgrade.textContent=cost===undefined?"当前武器已强化至 +3":"强化"+forgeWeapons[s.weapon].name+"至 +"+(tune+1)+" · "+cost+" 合金";
  $("hangarNote").textContent=s.battle || s.result?"返航后可调整机库配置。":
    slot==="form"?"达到机体 Lv.3 后，可在机库自由切换两条进化路线。":"首胜获得完整战利品，复战可继续收集经验和合金。";
}
function renderForge(){
  const s=pilotState,b=s.battle,r=s.result,active=b??r,at=r?.at??s.stage,level=forgeLevel(s);
  const stage=forgeStages[at],intent=b?forgeIntent(s):null;
  const next=forgeRanks[level], hull=r?.hull??forgeHull(s),energy=active?.energy??(s.gear===0?4:2);
  $("rank").textContent="机体 Lv."+level;
  $("xp").textContent=next===undefined?"已满级":s.xp+" / "+next+" XP";
  $("xpBar").max=next??forgeRanks.at(-1);$("xpBar").value=s.xp;
  $("round").textContent=b?"回合 "+(b.turn+1):r?"历时 "+r.turn+" 回合":"已通关 "+s.cleared+" / 6";
  $("route").value=String(at);$("route").disabled=!!active;
  for(const [i,opt] of Array.from($("route").options).entries()) opt.disabled=i>s.cleared;
  $("alloy").textContent="合金 "+s.alloy;
  $("pilot").textContent=forgeForms[s.form].name;$("target").textContent=stage.enemy;
  $("hpBar").max=hull;$("hpBar").value=active?.hp??hull;$("hull").textContent=$("hpBar").value+" / "+hull;
  $("foeBar").max=forgeEnemyHull[at];$("foeBar").value=active?.enemy??forgeEnemyHull[at];
  $("foeHull").textContent=$("foeBar").value+" / "+$("foeBar").max;
  $("energy").textContent="能量 "+energy+" / "+forgeCapacity(s);
  $("commandTitle").textContent=b?"敌方意图 · "+intent.name:r?(r.hp?(at===5?"锻星王座已夺回":"战斗胜利"):"机体失去动力"):"出击准备";
  $("actions").hidden=!!r;
  $("intent").textContent=b?"预计来袭 "+intent.damage+" 伤害 · 敌方装甲 "+intent.armor+"。你先行动。":
    r?(r.hp?stage.enemy+"已退出战场。":"救援舱已抵达。返航整备后可再次出击。"):
    "目标为"+stage.enemy+"。"+(s.stage===5?"击破王座守卫可结算大厅成绩。":"首胜奖励 "+stage.xp+" 经验、"+stage.alloy+" 合金。");
  $("loadout").textContent=forgeForms[s.form].name+" / "+forgeWeapons[s.weapon].name+" +"+s.forge[s.weapon]+" / "+forgeGear[s.gear].name;
  const details={
    strike:forgeAttack(s,intent?.armor??stage.armor)+" 伤害 · 回能 "+[1,2,0][s.weapon],
    guard:"抵挡 "+(7+level+(s.form===2?2:0))+" · 回能 "+(2+(s.gear===2?2:0)+(s.form===2?1:0)),
    pulse:forgeSkillDamage(s,"pulse")+" 穿甲伤害",
    mend:"修复 "+(6+level)+" · 抵挡 2",
    nova:forgeSkillDamage(s,"nova")+" 穿甲伤害"
  };
  for(const [id,button] of Object.entries(actionButtons)){
    const a=forgeActions[id],locked=level<a.level;
    button.disabled=!b || locked || energy<a.cost;
    button.lastChild.textContent=locked?"Lv."+a.level+" 习得":details[id]+(a.cost?" · 耗能 "+a.cost:"");
  }
  $("launch").hidden=!!b;$("retreat").hidden=!b;
  $("launch").textContent=r?"返航整备":(s.stage<s.cleared?"再次出战":"出战")+" · "+stage.site;
  $("report").textContent=s.report;
  renderRack();paintForge(performance.now());
}
function paintForge(now){
  if(!brush) return;
  const still=document.documentElement.dataset.motion==="off";
  const progress=flash?(now-flash.start)/680:1;
  if(progress>=1 || still) flash=null;
  forgeScene(brush,pilotState,still?0:now/1000,flash?{...flash,progress}:null);
}
function frameForge(now){
  if(!document.hidden && document.documentElement.dataset.motion!=="off" && now-lastDraw>=50){
    paintForge(now);lastDraw=now;
  }
  requestAnimationFrame(frameForge);
}
for(const button of slotButtons) button.onclick=()=>{slot=button.dataset.slot;renderRack();};
$("route").onchange=e=>{
  if(!currentForge() || pilotState.battle) return;
  const stage=Number(e.target.value);
  if(!Number.isInteger(stage) || stage<0 || stage>Math.min(5,pilotState.cleared)) return;
  pilotState.stage=stage;persistForge();renderForge();
};
$("upgrade").onclick=()=>{
  if(!currentForge() || !upgradeForge(pilotState)) return;
  pilotState.report=forgeWeapons[pilotState.weapon].name+"强化至 +"+pilotState.forge[pilotState.weapon]+"。";
  persistForge();renderForge();
};
$("launch").onclick=()=>{
  if(!currentForge()) return;
  if(pilotState.result){pilotState.result=null;flash=null;persistForge();renderForge();return;}
  if(!startForge(pilotState)) return;
  persistForge();renderForge();actionButtons.strike.focus();
};
$("retreat").onclick=()=>{
  if(!currentForge() || !pilotState.battle || !confirm("撤离本次战斗并返回机库？")) return;
  if(!currentForge()) return;
  pilotState.battle=null;flash=null;pilotState.report="已返回机库，耐久和能量已恢复。";
  persistForge();renderForge();$("launch").focus();
};
window.addEventListener("pageshow",e=>{if(e.persisted) currentForge();});
window.addEventListener("storage",e=>{if(e.key===storageKey) currentForge();});
$("modeRules").textContent="你先行动，然后敌机执行已预告的招式。普通攻击受装甲影响，离子裂击和日冕过载忽略装甲。架盾可以抵挡伤害并恢复能量。";
$("modeRules").nextElementSibling.textContent="每场战斗后自动整备。首胜解锁下一关，重复挑战也会掉落经验和合金。机库内可更换装备、强化当前武器，机体 Lv.3 开放进化。";
$("scoringRules").textContent="击破第六关的熄日君王可获 360 至 720 分，并在首次通关时获得 36 大厅经验。最终战回合越少、剩余耐久越高，成绩越好。机体经验单独累计。";
$("scoringRules").nextElementSibling.hidden=true;
$("trial").href=gameURL(forgeKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(pilotState);};
if(sandbox && chartSpec(trialKey) && trialKey!==forgeKey) location.replace(gameURL(trialKey,true));
else{loadForge();persistForge();requestAnimationFrame(frameForge);}
