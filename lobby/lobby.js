"use strict";

let favoritesOnly=false,displayedDay="";
const dayFormat=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"});
function dailyChallenge(date=new Date()){
  const parts=Object.fromEntries(dayFormat.formatToParts(date).map(({type,value})=>[type,value]));
  const {year,month,day}=parts,dayNumber=Math.floor(Date.UTC(+year,+month-1,+day)/86400000);
  const launch=Date.UTC(2026,11,12)/86400000;
  const rotation=dayNumber<launch?["Circuit","Lights","Picture","Code","Route"]:
    ["Stars","Akari","Laser","Circuit","Lights","Picture","Code","Route","Cipher","Loop","Bridges"];
  const dayIndex=dayNumber<launch?dayNumber:dayNumber-launch;
  return {date:year+"-"+month+"-"+day,key:chartKey(0,Number(year+month+day),rotation[dayIndex%rotation.length])};
}
function renderDaily(){
  const daily=dailyChallenge(),spec=chartSpec(daily.key),best=profile.records[daily.key],started=profile.sessions[daily.key];
  displayedDay=daily.date;$("dailyDate").dateTime=daily.date;$("dailyDate").textContent=daily.date.slice(5).replace("-"," / ");
  $("dailyName").textContent=games[spec.mode].name;$("dailyState").textContent=best?"已完成 · 最高 "+best+" 分":started?"挑战进行中":"今日题目 · 北京时间零点更新";
  const link=$("dailyPlay");link.href=gameURL(daily.key);link.textContent=best?"查看挑战 →":started?"继续挑战 →":"开始挑战 →";
}
function renderFavorites(){
  const selected=profile.favorites;
  document.querySelectorAll(".favorite").forEach(btn=>{
    const mode=btn.dataset.favorite,on=selected.includes(mode);
    btn.setAttribute("aria-pressed",String(on));btn.setAttribute("aria-label",(on?"取消收藏":"收藏")+games[mode].name);
    btn.firstChild.textContent=on?"★":"☆";btn.closest(".cardSlot").hidden=favoritesOnly&&!on;
  });
  $("allGames").setAttribute("aria-pressed",String(!favoritesOnly));$("favGames").setAttribute("aria-pressed",String(favoritesOnly));
  $("favGames").textContent="我的收藏"+(selected.length?" · "+selected.length:"");
  $("noFavorites").hidden=!favoritesOnly||selected.length>0;
}
const shelf=document.querySelector(".shelf");
for(const [mode,game] of Object.entries(games)){
  const entry=$("gameCardTemplate").content.cloneNode(true);
  const link=entry.querySelector(".gameCard"),favorite=entry.querySelector(".favorite");
  link.dataset.game=mode;link.href=gamePage(mode).href;link.classList.add(game.cardClass);
  link.querySelector("h2").textContent=game.name;
  link.querySelector("p").textContent=game.description;
  favorite.dataset.favorite=mode;shelf.append(entry);
}
for(const btn of document.querySelectorAll(".favorite"))btn.onclick=()=>{
  const mode=btn.dataset.favorite,latest=loadProfile();
  latest.favorites=latest.favorites.includes(mode)?latest.favorites.filter(m=>m!==mode):[...latest.favorites,mode];
  profile=latest;
  try{writeProfile();$("saveWarning").textContent="";}catch{$("saveWarning").textContent="收藏未能保存。请在设置中导出存档。";}
  renderLobby();
  if(btn.closest(".cardSlot").hidden)$("favGames").focus();
};
$("allGames").onclick=()=>{favoritesOnly=false;renderFavorites();requestPaint();};
$("favGames").onclick=()=>{favoritesOnly=true;renderFavorites();requestPaint();};
setInterval(()=>{if(!document.hidden&&dailyChallenge().date!==displayedDay)renderDaily();},15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)renderDaily();});

function renderLobby(){
  renderDaily();renderFavorites();
  stats=totals();
  const unlocked=sectors.filter(s=>s.level<=stats.level).length;
  $("homeRank").textContent="Lv."+stats.level+" · "+["引航员","巡星员","领航员","深空领航员"][unlocked-1];
  $("homeXP").textContent=stats.xp%40+" / 40 XP";
  $("homeBar").value=stats.xp%40;
  $("homeScore").textContent=stats.points.toLocaleString("zh-CN");
  $("homeWins").textContent=Object.keys(profile.records).length;
  for(const card of document.querySelectorAll(".gameCard")){
    const key=lastChart(card.dataset.game),session=profile.sessions[key];
    // Normal entries look up the latest session for this mode when the page opens.
    let progress=session?.moves+" 步";
    if(session&&card.dataset.game==="Forge")progress="机体 Lv."+forgeLevel(session)+" · 已过 "+session.cleared+"/6 关";
    if(session&&card.dataset.game==="Delve")progress=session.phase==="explore"?"地下 "+(session.floor+1)+" 层":"探险已结束";
    if(session&&card.dataset.game==="Beacon")progress="第 "+(session.wave+1)+" 潮";
    if(session&&card.dataset.game==="Witness")progress=chartSpec(key).name+" · 第 "+(session.round+1)+" 案";
    card.querySelector(".cardAction").textContent=session?(profile.records[key]?"进入游戏 · 最高 "+profile.records[key]+" 分":"继续游戏 · "+progress):"开始游戏";
  }
  const last=chartSpec(profile.current),session=profile.sessions[profile.current],resume=$("resume");
  resume.hidden=!session;
  if(session){
    resume.href=gameURL(profile.current);
    resume.textContent="继续上次 · "+games[last.mode].name+" / "+last.name+(last.id?" #"+last.id:"")+" →";
  }
}
function afterImport(){renderLobby();}
function refreshLobby(){profile=loadProfile();renderLobby();}
window.addEventListener("pageshow",refreshLobby);
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshLobby();});
$("rules").querySelector("h2").textContent="存档与设置";
$("modeRules").textContent="所有游戏共享等级、积分和存档，收藏也会随存档导出。";
$("modeRules").nextElementSibling.hidden=true;
renderLobby();
