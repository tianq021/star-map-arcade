"use strict";
let map,spec,state,marked=-1,focusCell=0,rewardText="",brush=1,view;

const pageMode=document.body.dataset.mode;
function snapshot(){return puzzles[pageMode].read(map,state.turns);}
function save(){saveRound(profile.current,state);}
function activeKey(key){return !sandbox&&chartSpec(key)?.level>stats.level?games[pageMode].firstChart:key;}
function openMap(key,persist=true){
  key=activeKey(key);spec=chartSpec(key);
  map=puzzles[pageMode].generate(spec);
  if(spec.mode==="Circuit"&&spec.sector!==undefined)profile.roam=key;
  profile.current=key;profile.last[spec.mode]=key;
  state=profile.sessions[key]??fresh(map);state.hints??=0;profile.sessions[key]=state;
  marked=-1;rewardText="";focusCell=map.source??0;view=null;
  const url=new URL(location.href);
  if(routeParam("chart")!==null||sandbox){
    url.hash=new URLSearchParams({[sandbox?"sandbox":"chart"]:key}).toString();
    if(url.href!==location.href)history.replaceState(null,"",url.href);
  }
  build();if(persist)save();
}
const nav=[...levels.map(l=>l.name),"无尽漫游"].map((name,i)=>{
  const btn=document.createElement("button");btn.className="level";
  btn.innerHTML='<span class="mark" aria-hidden="true"></span><span></span><span class="done"></span><span class="dim"></span>';
  btn.children[1].textContent=name;btn.children[3].textContent=i<3?levels[i].n+" × "+levels[i].n:"∞";
  btn.onclick=()=>openMap(i<3?"c"+i:profile.roam);$("levels").append(btn);return btn;
});
for(const sector of sectors)$("sector").add(new Option(sector.name));
$("chartForm").onsubmit=e=>{
  e.preventDefault();const index=$("sector").selectedIndex,id=$("chartId").valueAsNumber;
  if((sandbox||sectors[index].level<=stats.level)&&Number.isInteger(id)&&id>=1&&id<=maxChart)openMap(chartKey(index,id,spec.mode));
};
function setBrush(value){
  brush=value;
  $("paint").setAttribute("aria-pressed",String(brush===1));$("cross").setAttribute("aria-pressed",String(brush===2));
}
$("paint").onclick=()=>setBrush(1);$("cross").onclick=()=>setBrush(2);
function span(cls){const el=document.createElement("span");el.className=cls;return el;}
function build(){
  const board=$("board"),m=spec.mode,picture=m==="Picture",circuit=m==="Circuit",roam=spec.sector!==undefined;
  document.body.dataset.mode=m;
  $("name").textContent=circuit?spec.name:games[m].name;$("chartForm").hidden=!roam;$("levels").hidden=!circuit;
  const guide=gridView.guide(roam);
  $("guide").textContent=guide;$("modeRules").textContent=guide+(gridView.extraRules||"");
  if(roam){$("sector").selectedIndex=spec.sector;$("chartId").value=spec.id;}
  $("frame").classList.toggle("picture",picture);$("frame").style.setProperty("--n",map.n);
  $("paintTools").hidden=!picture;setBrush(brush);
  for(const [id,values] of [["rowClues",map.rows],["colClues",map.cols]]){
    const host=$(id);host.replaceChildren();host.hidden=!picture;
    if(picture)for(const [i,clue] of values.entries()){
      const el=span("clue");el.textContent=clue.join(id==="rowClues"?" ":"\n")||"0";
      el.setAttribute("aria-label",(id==="rowClues"?"行":"列")+(i+1)+"，"+(clue.join("、")||"0"));host.append(el);
    }
  }
  board.replaceChildren();$("burst").replaceChildren();$("diag").hidden=true;$("diag").value="";
  $("trial").href=gameURL(profile.current,true);
  for(let i=0;i<map.n**2;i++){
    const tile=document.createElement("button");tile.type="button";tile.className="tile";
    gridView.buildTile(tile,i);
    tile.onclick=()=>turn(i,picture?brush:1);tile.onfocus=()=>setFocus(i);
    tile.oncontextmenu=e=>{if(picture){e.preventDefault();turn(i,2);}};
    tile.onkeydown=e=>{
      if(picture&&e.key.toLowerCase()==="x"){e.preventDefault();turn(i,2);return;}
      const d=["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].indexOf(e.key);
      if(d>=0){e.preventDefault();const j=neighbor(i,d,map.n);if(j>=0)board.children[j].focus();}
    };
    board.append(tile);
  }
  update();animate(board,[{opacity:.65,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:310,easing:"ease-out"});
}
function setFocus(i){
  const cells=$("board").children;
  if(cells[focusCell])cells[focusCell].tabIndex=-1;
  focusCell=i;cells[i].tabIndex=0;
}
function position(i,n){return "第 "+(Math.floor(i/n)+1)+" 行第 "+(i%n+1)+" 列";}
function ring(tile,color,delay=0){
  if(document.documentElement.dataset.motion==="off")return;
  const el=span("");el.setAttribute("aria-hidden","true");
  el.style.cssText="position:absolute;inset:16%;border:2px solid "+color+";border-radius:50%;pointer-events:none;opacity:0";
  tile.append(el);
  const a=animate(el,[{opacity:0,transform:"scale(.23)"},{opacity:.8,offset:.18},{opacity:0,transform:"scale(1.65)"}],
    {duration:530,delay,easing:"ease-out"});
  a.finished.catch(()=>{}).finally(()=>el.remove());
}
function celebrate(){
  const host=$("burst");host.replaceChildren();if(document.documentElement.dataset.motion==="off")return;
  for(let i=0;i<30;i++){
    const p=span("spark"),angle=2*Math.PI*i/30,dist=host.clientWidth*(.16+.28*Math.random());
    p.style.left="50%";p.style.top="50%";p.style.background=["#ffce89","#96e8dd","#d8bdff"][i%3];host.append(p);
    const a=animate(p,[{transform:"translate(0,0) scale(.3)",opacity:0},{opacity:1,offset:.12},
      {transform:"translate("+Math.cos(angle)*dist+"px,"+Math.sin(angle)*dist+"px) scale(.4)",opacity:0}],
      {duration:750+Math.random()*300,delay:Math.random()*90,easing:"cubic-bezier(.13,.6,.25,1)"});
    a.finished.catch(()=>{}).finally(()=>p.remove());
  }
}
function drawCells(prev,action){
  const earliest=gridView.firstLitDepth?.(prev);
  Array.from($("board").children).forEach((tile,i)=>{
    const label=position(i,map.n)+gridView.drawTile(tile,i,prev,action,earliest);
    tile.classList.toggle("hint",i===marked);tile.tabIndex=i===focusCell?0:-1;
    tile.setAttribute("aria-label",label);tile.setAttribute("aria-disabled",String(Boolean(view.won||gridView.locked?.(i))));
  });
  const {value,max,display}=gridView.meter(prev);
  $("metric").textContent=gridView.metricLabel;$("count").textContent=display;
  $("fill").style.width=Math.min(100,value/max*100)+"%";
}
function update(action=-1){
  const prev=view;view=snapshot();drawCells(prev,action);
  const size=map.n**2,won=view.won;
  document.querySelector(".panel").classList.toggle("complete",won);
  $("moves").textContent=state.moves+" 步";$("undo").disabled=!state.history.length;
  $("hint").disabled=won;$("reset").disabled=state.moves===0&&!state.hints;
  nav.forEach((btn,i)=>{
    btn.setAttribute("aria-current",String(spec.mode==="Circuit"&&(spec.index===i||(i===3&&spec.sector!==undefined))));
    const done=i<3&&Boolean(profile.records["c"+i]);btn.children[2].textContent=done?"✓":"";
    btn.setAttribute("aria-label",btn.children[1].textContent+(done?"，已完成":""));
  });
  const unlocked=sectors.filter(s=>s.level<=stats.level).length;
  $("rank").textContent=sandbox?"本地试玩":"Lv."+stats.level+" · "+["引航员","巡星员","领航员","深空领航员"][unlocked-1];
  $("total").textContent="总分 "+stats.points.toLocaleString("zh-CN");$("xpBar").value=stats.xp%40;
  const upcoming=sectors[unlocked];
  $("xpText").textContent=sandbox?"全星域开放 · 试玩进度仅在本窗口保留":"本级经验 "+stats.xp%40+" / 40"+(upcoming?" · Lv."+upcoming.level+" 解锁"+upcoming.name:" · 全星域已开放");
  Array.from($("sector").options).forEach((opt,i)=>{
    const s=sectors[i];opt.disabled=!sandbox&&s.level>stats.level;opt.textContent=s.name+" "+s.n+"×"+s.n+(opt.disabled?" · Lv."+s.level:"");
  });
  $("personal").textContent=(spec.id?spec.name+" · 图号 "+spec.id+" · ":"")+(profile.records[profile.current]?"最高 "+profile.records[profile.current]+" 分":"首通奖励 "+size+" 经验");
  const notice=$("notice");notice.replaceChildren();
  if(won){
    const classic=spec.index!==undefined,allClassic=levels.every((_,i)=>profile.records["c"+i]);
    notice.append(classic&&allClassic?"三张星图全部点亮。":gridView.success);
    if(rewardText)notice.append(rewardText+" ");
    const btn=document.createElement("button");btn.className="next";let next=profile.roam;
    if(!classic){next=chartKey(spec.sector,spec.id===maxChart?1:spec.id+1,spec.mode);btn.textContent="下一张星图";}
    else if(!allClassic){const index=levels.findIndex((_,i)=>!profile.records["c"+i]);next="c"+index;btn.textContent="前往"+levels[index].name;}
    else btn.textContent="进入无尽漫游";
    btn.onclick=()=>{openMap(next);$("board").children[focusCell].focus();};notice.append(btn);
    if(prev&&!prev.won)celebrate();
  }else if(marked>=0){
    const verb=gridView.hintVerb(marked);
    notice.textContent="试着"+verb+position(marked,map.n)+"的方格。";
  }
}
function turn(i,tool=1){
  if(view.won||gridView.locked?.(i))return;
  let action=i;
  if(spec.mode==="Picture"){action=i*3+state.turns[i];state.turns[i]=state.turns[i]===tool?0:tool;}
  else state.turns[i]++;
  state.moves++;state.history.push(action);if(state.history.length>256)state.history.shift();
  marked=-1;if(snapshot().won)rewardText=awardRound(profile.current,state,map.n);save();update(i);
}
$("undo").onclick=()=>{
  if(!state.history.length)return;
  const action=state.history.pop(),picture=spec.mode==="Picture",i=picture?Math.floor(action/3):action;
  if(picture)state.turns[i]=action%3;else state.turns[i]--;
  state.moves--;marked=-1;rewardText="";$("burst").replaceChildren();save();update(i);
};
$("reset").onclick=()=>{profile.sessions[profile.current]=fresh(map);openMap(profile.current);};
$("hint").onclick=()=>{
  const next=puzzles[pageMode].hint(map,view);
  if(next!==marked&&next>=0){state.hints++;save();}
  marked=next;update();
};
$("inspect").onclick=()=>{
  const data={key:profile.current,mode:spec.mode,size:map.n,moves:state.moves,won:view.won};
  Object.assign(data,gridView.diagnostics());
  $("diag").value=JSON.stringify(data);$("diag").hidden=false;$("diag").select();
};

function afterImport(){
  if(chartSpec(profile.current).mode===pageMode)openMap(profile.current,false);
  else location.assign(gameURL(profile.current));
}
function reloadView(){
  if(sandbox)return;
  const key=spec?profile.current:lastChart(pageMode);
  profile=loadProfile();stats=totals();openMap(key,false);
}
window.addEventListener("storage",e=>{if(e.key===storageKey)reloadView();});
window.addEventListener("pageshow",e=>{if(e.persisted)reloadView();});
const requested=sandbox?trialKey:routeParam("chart");
if(sandbox&&chartSpec(requested)&&chartSpec(requested).mode!==pageMode){
  location.replace(gameURL(requested,true));
}else{
  openMap(chartSpec(requested)?.mode===pageMode?requested:lastChart(pageMode));
}
