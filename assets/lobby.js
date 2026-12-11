"use strict";

let favoritesOnly=false,displayedDay="";
const dayFormat=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"});
function dailyChallenge(date=new Date()){
  const parts=Object.fromEntries(dayFormat.formatToParts(date).map(({type,value})=>[type,value]));
  const {year,month,day}=parts,dayNumber=Math.floor(Date.UTC(+year,+month-1,+day)/86400000);
  const rotation=["Circuit","Lights","Picture","Code","Route"];
  return {date:year+"-"+month+"-"+day,key:chartKey(0,Number(year+month+day),rotation[dayNumber%rotation.length])};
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
    card.href=games[card.dataset.game].page;
    card.querySelector(".cardAction").textContent=session?(profile.records[key]?"进入游戏 · 最高 "+profile.records[key]+" 分":"继续游戏 · "+session.moves+" 步"):"开始游戏";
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

// Each cover is a miniature illustration of the corresponding puzzle mechanic.
function line(ctx,points,stroke,width){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function polygon(ctx,points,color){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function dot(ctx,x,y,r,fill){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function circuitCover(ctx,t){
  ctx.rotate(-.13);
  const nodes=[[-108,-38],[-62,-38],[-62,10],[2,10],[2,-44],[63,-44],[63,-12],[108,-12],[2,55],[52,55],[-106,10]];
  const paths=[[0,1,2,3,4,5,6,7],[3,8,9],[2,10]];
  ctx.lineJoin="round";
  for(const p of paths)line(ctx,p.map(i=>nodes[i]),"#80decc",2.1);
  for(const [x,y] of nodes){dot(ctx,x,y,5,"#153a41");dot(ctx,x,y,2.8,"#b0eadc");}
  const trace=paths[0],phase=(t*.65)% (trace.length-1),i=Math.floor(phase),f=phase-i;
  const a=nodes[trace[i]],b=nodes[trace[i+1]];
  ctx.shadowColor="#a5f6e5";ctx.shadowBlur=9;dot(ctx,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,3,"#ecfff9");ctx.shadowBlur=0;
  ctx.strokeStyle="#f1c889";ctx.lineWidth=1;ctx.beginPath();ctx.arc(2,10,13+2*Math.sin(t*1.7),0,Math.PI*2);ctx.stroke();
  polygon(ctx,[[2,2],[10,10],[2,18],[-6,10]],"#f4c57b");
}
function lightsCover(ctx,t){
  const on=new Set([1,4,5,7,10,13]);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const i=4*r+c,x=(c-r)*25,y=(c+r-3)*13;
    const active=on.has(i),lift=active?3+1.8*Math.sin(t*1.5+i):0;
    const cy=y-lift;
    polygon(ctx,[[x-23,cy],[x,cy+12],[x,cy+19],[x-23,cy+7]],active?"#80633d":"#32434a");
    polygon(ctx,[[x,cy+12],[x+23,cy],[x+23,cy+7],[x,cy+19]],active?"#604c35":"#23353d");
    polygon(ctx,[[x,cy-12],[x+23,cy],[x,cy+12],[x-23,cy]],active?"#e9ba75":"#44535a");
    ctx.beginPath();ctx.ellipse(x,cy,5.2,2.8,0,0,Math.PI*2);
    ctx.fillStyle=active?"#ffedb5":"#778688";ctx.fill();
  }
}
const pixels=["0010100","0110110","1111111","0111110","0011100","0001000"];
function runs(bits){return (bits.join("").match(/1+/g)||[]).map(r=>r.length).join(" ")||"0";}
function pictureCover(ctx,t){
  ctx.rotate(.065);const cell=16,x=-47,y=-33;
  ctx.font="600 9px Consolas,monospace";ctx.textAlign="center";
  for(let c=0;c<7;c++){
    ctx.fillStyle="#c4b8da";ctx.fillText(runs(pixels.map(row=>row[c])),x+cell*c+7,y-7);
  }
  for(let r=0;r<pixels.length;r++){
    ctx.fillStyle="#c4b8da";ctx.textAlign="right";ctx.fillText(runs([...pixels[r]]),x-7,y+cell*r+10);
    for(let c=0;c<7;c++){
      const px=x+c*cell,py=y+r*cell;ctx.fillStyle="#343447";ctx.fillRect(px,py,14,14);
      if(pixels[r][c]==="1"){
        const glow=(Math.sin(t*1.5-c*.65-r*.4)+1)/2;
        ctx.fillStyle="rgb("+Math.round(174+32*glow)+","+Math.round(148+32*glow)+",229)";
        ctx.fillRect(px+1,py+1,12,12);
      }
    }
  }
}
function codeCover(ctx,t){
  const colors=["#f39a88","#f4c777","#96ddc7","#92c6f6"];
  const rows=[[0,2,3,1],[3,0,1,2],[2,0,3,1]];
  ctx.rotate(-.07);
  rows.forEach((row,r)=>{
    const y=(r-1)*31;line(ctx,[[-86,y+14],[87,y+14]],"#856a69",.8);
    row.forEach((v,i)=>{
      const x=-65+29*i;
      dot(ctx,x,y,9.5,colors[v]);ctx.textAlign="center";ctx.fillStyle="#283039";ctx.font="bold 12px Consolas,monospace";ctx.fillText(v+1,x,y+4);
    });
    for(let i=0;i<3;i++)dot(ctx,53+11*i,y,3.2,i<=r?"#ffe3ce":"#816d73");
  });
  ctx.globalAlpha=.45+.26*Math.sin(t*2);line(ctx,[[-85,46],[87,46]],"#ffcfb6",2);ctx.globalAlpha=1;
}
function routeCover(ctx,t){
  const pts=[[-68,34],[-68,-32],[3,-32],[68,34],[2,34]],symbols=["↑","→","↘","←","◎"];
  line(ctx,pts,"#8ac9ed",2);
  pts.forEach(([x,y],i)=>{
    dot(ctx,x,y,14,"#233c50");ctx.strokeStyle="#91bfd8";ctx.lineWidth=1.5;ctx.stroke();
    ctx.font="bold 19px Segoe UI Symbol,sans-serif";ctx.fillStyle=i===4?"#ffd59c":"#d4ecff";ctx.textAlign="center";ctx.fillText(symbols[i],x,y+6);
  });
  const v=t*.65%4,i=Math.floor(v),a=pts[i],b=pts[i+1],f=v-i;dot(ctx,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,3,"#fff2c7");
}
const illustrations={
  Code:{draw:codeCover,center:"#5b4247",edge:"#2a2935"},
  Route:{draw:routeCover,center:"#2d4d65",edge:"#182b3b"},
  Circuit:{draw:circuitCover,center:"#22464b",edge:"#13242f"},
  Lights:{draw:lightsCover,center:"#524433",edge:"#232932"},
  Picture:{draw:pictureCover,center:"#41364e",edge:"#222638"}
};
const covers=[...document.querySelectorAll(".cover canvas")].map(canvas=>({
  canvas,ctx:canvas.getContext("2d"),art:illustrations[canvas.closest("a").dataset.game]
}));
function drawCover({canvas,ctx,art},time){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!ctx)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const gradient=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.7);
  gradient.addColorStop(0,art.center);gradient.addColorStop(1,art.edge);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  for(let i=0;i<40;i++)dot(ctx,((i*137+13)%389)/389*w,((i*103+41)%257)/257*h,i%6===0?1:.65,"#a8bbc05c");
  ctx.save();ctx.translate(w/2,h/2);const scale=Math.min(w/247,h/140);ctx.scale(scale,scale);art.draw(ctx,time);ctx.restore();
}
let frame=0,last=0;
function paint(time){
  frame=0;if(document.hidden)return;
  const still=document.documentElement.dataset.motion==="off";
  if(still||time-last>=60||last===0){for(const cover of covers)drawCover(cover,still?0:time/1000);last=time;}
  if(!still)frame=requestAnimationFrame(paint);
}
function requestPaint(){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(paint);}
new ResizeObserver(requestPaint).observe($("title").closest("main"));
new MutationObserver(requestPaint).observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]});
document.addEventListener("visibilitychange",requestPaint);requestPaint();
