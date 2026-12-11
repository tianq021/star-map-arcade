"use strict";

const delveKey=games.Delve.firstChart;
const tileButtons=[],charmButtons=[],mapInk=$("mapCanvas").getContext("2d"),portraitInk=$("portrait").getContext("2d");
let run,layout,lastSnapshot;
function rollDelveSeed(){return crypto.getRandomValues(new Uint32Array(1))[0];}
function saveDelve(){
  profile.current=delveKey;profile.last.Delve=delveKey;profile.sessions[delveKey]=run;
  lastSnapshot=JSON.stringify(run);saveRound(delveKey,run);
}
function loadDelve(){
  const saved=profile.sessions[delveKey]??null;
  run=saved??newDelve(rollDelveSeed());lastSnapshot=JSON.stringify(saved);
  layout=delveMap(run.seed,run.floor);renderDelve();
}
function syncDelve(){
  if(sandbox) return true;
  profile=loadProfile();stats=totals();
  if(JSON.stringify(profile.sessions[delveKey]??null)===lastSnapshot) return true;
  loadDelve();return false;
}
function playDelve(action){
  if(!syncDelve()) return;
  const floor=run.floor,phase=run.phase;
  if(!action()) return;
  if(run.floor!==floor) layout=delveMap(run.seed,run.floor);
  if(run.phase==="won"&&phase!=="won"){
    const cost=(13-run.kills)*3+delveHull(run)-run.hp;
    run.note+=" "+awardRound(delveKey,{moves:cost,hints:0},chartSpec(delveKey).n);
  }
  saveDelve();renderDelve();
}
function restartDelve(){
  if(!syncDelve()) return;
  if(run.phase==="explore"&&!confirm("结束这次探险，换一座新地牢？本局装备和卷轴将留在井下。")) return;
  if(!syncDelve()) return;
  const previous=run.seed,seed=rollDelveSeed();
  run=newDelve(seed===previous?(seed+1)>>>0:seed);layout=delveMap(run.seed,run.floor);
  saveDelve();renderDelve();
}
function afterImport(){
  if(chartSpec(profile.current)?.mode==="Delve") loadDelve();
  else location.assign(gameURL(profile.current));
}
function roomTitle(id){
  if(id===1) return run.floor===3?"古钟殿":"下行石阶";
  if(id===2||id===3||id===4){
    const enemy=delveThreat({...run,at:id},layout);
    return id===2?"掌钥人":enemy.name;
  }
  return delveRooms[id];
}
for(let cell=0;cell<12;cell++){
  const button=document.createElement("button");
  button.type="button";button.className="roomTile";button.append(document.createElement("span"));
  button.onclick=()=>playDelve(()=>delveWalk(run,layout,layout.cells.indexOf(cell)));
  $("roomMap").append(button);tileButtons.push(button);
}
for(let id=1;id<=3;id++){
  const button=document.createElement("button");button.type="button";button.textContent=delveCharms[id];
  button.onclick=()=>playDelve(()=>delvePack(run,"charm",id));
  $("charms").append(button);charmButtons.push(button);
}
function renderRooms(){
  const ways=delveWays(run,layout);
  for(const [id,cell] of layout.cells.entries()){
    const el=tileButtons[cell],known=delveVisible(run,layout,id),here=run.at===id;
    el.classList.toggle("unknown",!known);el.classList.toggle("here",here);el.classList.toggle("remote",ways[id]<0);
    el.disabled=!known||here||!!run.fight||run.phase!=="explore"||ways[id]<0;
    const name=known?roomTitle(id):"未知房间";
    el.firstChild.textContent=(here?"你 · ":"")+name;
    el.setAttribute("aria-label",name+(here?"，当前位置":delveUsed(run,id)?"，已完成":(run.visited&delveBit(id))?"，已探索":"，未探索"));
  }
  if(mapInk) delveDrawMap(mapInk,run,layout);
}
function appendChoice(id,name,sub,enabled=true,primary=false){
  const button=document.createElement("button"),label=document.createElement("b"),hint=document.createElement("small");
  button.type="button";button.dataset.choice=id;label.textContent=name;hint.textContent=sub;
  button.disabled=!enabled;button.classList.toggle("primary",primary);button.append(label,hint);
  button.onclick=id==="again"?restartDelve:()=>playDelve(()=>delveAct(run,layout,id));
  $("choices").append(button);
}
function renderEncounter(){
  const b=run.fight,finished=run.phase!=="explore";
  const previous=$("choices").contains(document.activeElement)?document.activeElement.dataset.choice:null;
  $("choices").replaceChildren();$("enemyGauge").hidden=!b;
  let icon=delveIcon(run,layout,run.at),name=roomTitle(run.at),type="当前房间",detail="";
  if(finished){
    const won=run.phase==="won";
    name=won?"钟声重归":"灯火已熄";type="探险结束";icon=won?"bell":"hero";
    detail="抵达地下 "+(run.floor+1)+" 层，击败 "+run.kills+" 名敌人。最后携带的武器是"+delveWeapon(run)+"。";
    appendChoice("again","再入古井","新地图 · 新战利品",true,true);
  }else if(b){
    const enemy=delveThreat(run,layout),intent=delveIntent(run,enemy),a=delveAttacks(run,intent);
    name=enemy.name;type="交战 · 回合 "+(b.turn+1);
    detail="对方将"+intent.name+"，来袭 "+intent.damage+" 伤害，当前护甲 "+intent.armor+"。";
    $("enemyBar").max=enemy.hp;$("enemyBar").value=b.hp;$("enemyHp").textContent="敌方生命 "+b.hp+" / "+enemy.hp;
    appendChoice("hit",run.weapon?"聚辉":"挥剑",a.hit+" 伤害 · 专注 +"+(run.weapon?2:1),true,true);
    appendChoice("guard","格挡反击","挡 "+a.block+" · 反击 "+a.counter+" · 专注 +1");
    appendChoice("art",run.weapon?"星火":"破势斩",a.art+" 伤害 · 耗 "+a.cost+" 专注",run.focus>=a.cost);
    appendChoice("potion","饮用红露","回复 10 · 剩 "+run.potions,run.potions>0&&run.hp<delveHull(run));
    appendChoice("flee","撤回前室","损失 2 生命",run.hp>2);
  }else{
    if(run.at===1){
      detail=delveUsed(run,2)?"铜钥已在手中。下行后无法返回本层。":"石阶被铜锁封住。先击败本层的掌钥人。";
      if(run.floor<3) appendChoice("descend","沿石阶下行","进入下一层",delveUsed(run,2),true);
    }else if(run.at===10&&!delveUsed(run,10)){
      detail="碑面刻着一行小字：留下三滴血，借走一页古卷。";
      appendChoice("offer","接受血契","生命 −3 · 卷轴 +1",run.hp>3);
    }else if(run.at===8&&!delveUsed(run,8)){
      detail="泉水只能饮用一次。也可以留待稍后折返。";
      appendChoice("spring","饮用苔泉","生命 +8 · 专注回满",true,true);
    }else{
      detail=run.at===0?"从亮起的房间里选一条路。武器架上有旅人留下的装备。":
        run.at===11?"图纸标出了所有通道。先走近陌生房间，才能继续深入。":
        run.at===5?"探索时可以随时换武器。两把武器分别消耗卷轴强化。":"这里已经安全，可以整理行囊，再选一个房间前往。";
    }
  }
  $("roomName").textContent=name;$("roomType").textContent=type;$("detail").textContent=detail;
  if(portraitInk){portraitInk.clearRect(0,0,40,35);delveGlyph(portraitInk,icon,3,3,3,icon==="hero"?"hero":delvePalette(icon));}
  const next=previous&&Array.from($("choices").children).find(el=>el.dataset.choice===previous&&!el.disabled);
  if(next) next.focus({preventScroll:true});
}
function renderDelve(){
  const w=run.weapon,free=!run.fight&&run.phase==="explore",max=delveHull(run);
  $("floorName").textContent="地下 "+(run.floor+1)+" 层 · "+delveFloors[run.floor];
  $("keyState").textContent=delveUsed(run,2)?"铜钥已取得":"尚未取得铜钥";
  $("health").textContent=run.hp+" / "+max;$("hpBar").max=max;$("hpBar").value=run.hp;
  $("energy").textContent=run.focus+" / 5";$("enBar").value=run.focus;
  $("level").textContent="Lv."+delveLevel(run);$("kills").textContent="击败 "+run.kills;
  $("resources").textContent="红露 "+run.potions+" · 强化卷轴 "+run.scrolls;
  for(const [id,el] of [$("sword"),$("staff")].entries()){
    el.textContent=id===1&&!run.staff?"星杖 · 未发现":delveWeapon(run,id);
    el.disabled=!free||(id===1&&!run.staff);el.setAttribute("aria-pressed",String(w===id));
  }
  $("weaponInfo").textContent=w?"聚辉无视护甲并回复 2 专注。强化至 +2，星火附带 4 点护盾。":"挥剑回复 1 专注。强化至 +2，反击伤害提高，破势斩回复 2 生命。";
  $("tune").disabled=!free||!run.scrolls||run.ranks[w]>=3;
  $("tune").textContent=run.ranks[w]>=3?"已强化至 +3":"用 1 卷强化"+delveWeapon(run).split(" ")[0];
  charmButtons.forEach((el,i)=>{
    el.hidden=!(run.charms&delveBit(i));el.disabled=!free;el.setAttribute("aria-pressed",String(run.charm===i+1));
  });
  $("charmInfo").textContent=delveCharmText[run.charm]||"遗物龛藏有护符，取得后可以佩戴。";
  $("drink").disabled=!run.potions||run.hp>=max||run.phase!=="explore";
  $("drink").textContent="饮用红露 · 回复 10 生命"+(run.fight?" · 占一回合":"");
  $("note").textContent=run.note;
  renderRooms();renderEncounter();
}
$("restart").onclick=restartDelve;
$("tune").onclick=()=>playDelve(()=>delvePack(run,"tune"));
$("sword").onclick=()=>playDelve(()=>delvePack(run,"weapon",0));
$("staff").onclick=()=>playDelve(()=>delvePack(run,"weapon",1));
$("drink").onclick=()=>playDelve(()=>delveAct(run,layout,"potion"));
document.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||$("rules").open||run.fight||run.phase!=="explore") return;
  const directions={ArrowUp:-4,ArrowRight:1,ArrowDown:4,ArrowLeft:-1};
  if(!Object.hasOwn(directions,e.key)) return;
  e.preventDefault();
  const target=layout.cells[run.at]+directions[e.key];
  const id=layout.links[run.at].find(v=>layout.cells[v]===target);
  if(id!==undefined) playDelve(()=>delveWalk(run,layout,id));
});
window.addEventListener("pageshow",e=>{if(e.persisted) syncDelve();});
window.addEventListener("storage",e=>{if(e.key===storageKey) syncDelve();});
$("modeRules").textContent="探索四层古井。相连的房间逐步显现，已探索的安全路线可以直接穿行。每层击败掌钥人后才可开启下行石阶，第四层的铜钥会引出盲钟守卫。";
$("modeRules").nextElementSibling.textContent="你先行动，敌人按预告出招。格挡、挥剑和聚辉积攒专注，武器技能无视护甲。红露在战斗中占一回合。撤退会损失 2 生命，敌人恢复。";
$("scoringRules").textContent="每局从旧剑重新出发。击倒井底守卫获得 360 至 720 分，击败敌人越多、剩余生命越高，成绩越好。首次胜利获得 36 大厅经验。";
$("scoringRules").nextElementSibling.hidden=true;$("trial").href=gameURL(delveKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(run);};
if(sandbox&&chartSpec(trialKey)&&trialKey!==delveKey) location.replace(gameURL(trialKey,true));
else{loadDelve();saveDelve();}
