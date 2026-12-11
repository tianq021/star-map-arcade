"use strict";
let map,spec,state,marked=-1,focusCell=0,rewardText="",brush=1,view;

const pageMode=document.body.dataset.mode;
function snapshot(){return puzzles[pageMode].read(map,state.turns);}
function save(){saveRound(profile.current,state);}
function activeKey(key){return !sandbox&&chartSpec(key)?.level>stats.level?defaults[pageMode]:key;}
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
  const guide=circuit?(roam?"相同字母的紫环是一对星门。接通一端，光就会从另一端继续前进。":"点击方格，顺时针旋转线路。让金色星核的光抵达每一颗星。"):
    m==="Lights"?"点击一盏灯，它和上下左右的邻灯会一起翻面。让所有灯熄灭。":
    "数字表示每行或每列的连续填色段长，相邻两段至少隔一格。点击填色，右键或切换工具画叉。";
  $("guide").textContent=guide;$("modeRules").textContent=guide+(circuit?" 带锁的格子方向固定。":"");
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
    if(circuit){
      const arms=span("arms");for(let d=0;d<4;d++)if(map.masks[i]&(1<<d)){const arm=span("arm a"+d);arm.dataset.dir=d;arms.append(arm);}
      const star=span("star");tile.append(arms,star);
      if(map.jump.has(i)){star.classList.add("gate");star.textContent="AB"[map.gates.findIndex(pair=>pair.includes(i))];}
      if(map.locks.has(i))tile.append(span("pin"));
    }else if(m==="Lights"){
      const coin=span("coin");coin.append(span("lamp"),span("lamp on"));tile.append(coin);
    }else tile.append(span("inkmark"));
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
  const size=map.n**2,m=spec.mode,circuit=m==="Circuit",lights=m==="Lights";
  let earliest=Infinity;
  if(circuit&&prev)for(const j of view.lit)if(!prev.lit.has(j))earliest=Math.min(earliest,view.depth[j]);
  Array.from($("board").children).forEach((tile,i)=>{
    let label=position(i,map.n);
    if(circuit){
      const lit=view.lit.has(i);tile.classList.toggle("lit",lit);tile.classList.toggle("source",map.source===i);
      tile.firstChild.style.transform="rotate("+state.turns[i]*90+"deg)";
      tile.style.setProperty("--phase",((Math.max(0,view.depth[i])*.15)%2.4-2.4)+"s");
      for(const arm of tile.firstChild.children){
        const d=(Number(arm.dataset.dir)+state.turns[i])%4,j=neighbor(i,d,map.n);
        const flow=lit&&j>=0&&Boolean(view.actual[j]&(1<<((d+2)%4)));
        arm.classList.toggle("flow",flow);arm.classList.toggle("inward",flow&&view.depth[j]<view.depth[i]);
      }
      if(prev&&lit&&!prev.lit.has(i))ring(tile,"#aeffed",Math.min(480,(view.depth[i]-earliest)*60));
      if(action===i)ring(tile,"#f5c98a");
      label+="，"+(i===map.source?"星核":lit?"已点亮":"未点亮")+(map.jump.has(i)?"，星门 "+tile.children[1].textContent:"")+(map.locks.has(i)?"，锁定":"")+"，线路朝"+directions.filter((_,d)=>view.actual[i]&(1<<d)).join("、");
    }else if(lights){
      tile.style.setProperty("--wait",prev&&action!==i?"65ms":"0ms");
      tile.classList.toggle("lampOn",view.lamps[i]);if(prev&&action===i)ring(tile,"#f5c77f");
      label+=view.lamps[i]?"，亮灯":"，已熄灭";
    }else{
      const val=view.marks[i];tile.classList.toggle("painted",val===1);tile.classList.toggle("crossed",val===2);
      if(prev&&prev.marks[i]!==val&&val!==0)animate(tile.firstChild,[{transform:"scale(.12) rotate(-9deg)",opacity:.2},{transform:"scale(1.08)",offset:.72},{transform:"scale(1)",opacity:1}],{duration:280,easing:"ease-out"});
      label+="，"+["空白","已填色","已画叉"][val];
    }
    tile.classList.toggle("hint",i===marked);tile.tabIndex=i===focusCell?0:-1;
    tile.setAttribute("aria-label",label);tile.setAttribute("aria-disabled",String(view.won||(circuit&&(map.masks[i]===15||map.locks.has(i)))));
  });
  let value,display;
  if(circuit){value=view.lit.size;display=value+" / "+size;}
  else if(lights){const on=view.lamps.filter(Boolean).length;value=size-on;display=on+" / "+size;}
  else{
    value=view.marks.filter(v=>v===1).length;display=value+" 格";
    for(const [id,col] of [["rowClues",false],["colClues",true]]){
      const expected=col?map.cols:map.rows;
      lineClues(view.marks,map.n,col,1).forEach((c,i)=>{
        const clue=$(id).children[i],ok=c.join(",")===expected[i].join(",");
        if(prev&&ok&&!clue.classList.contains("satisfied"))animate(clue,[{opacity:.3},{opacity:1}],{duration:340});
        clue.classList.toggle("satisfied",ok);
      });
    }
  }
  $("metric").textContent=circuit?"已点亮":lights?"剩余亮灯":"已填色";$("count").textContent=display;
  const max=m==="Picture"?map.target.filter(Boolean).length:size;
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
    notice.append(classic&&allClassic?"三张星图全部点亮。":spec.mode==="Circuit"?"星图已点亮。":spec.mode==="Lights"?"灯已全部熄灭。":"图案已完成。");
    if(rewardText)notice.append(rewardText+" ");
    const btn=document.createElement("button");btn.className="next";let next=profile.roam;
    if(!classic){next=chartKey(spec.sector,spec.id===maxChart?1:spec.id+1,spec.mode);btn.textContent="下一张星图";}
    else if(!allClassic){const index=levels.findIndex((_,i)=>!profile.records["c"+i]);next="c"+index;btn.textContent="前往"+levels[index].name;}
    else btn.textContent="进入无尽漫游";
    btn.onclick=()=>{openMap(next);$("board").children[focusCell].focus();};notice.append(btn);
    if(prev&&!prev.won)celebrate();
  }else if(marked>=0){
    const verb=spec.mode==="Circuit"?"旋转":spec.mode==="Lights"?"翻动":map.target[marked]?"填上":"清空";
    notice.textContent="试着"+verb+position(marked,map.n)+"的方格。";
  }
}
function turn(i,tool=1){
  if(view.won||(spec.mode==="Circuit"&&(map.masks[i]===15||map.locks.has(i))))return;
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
  if(spec.mode==="Circuit")Object.assign(data,{connections:view.actual,powered:[...view.lit],source:map.source,gates:map.gates});
  else if(spec.mode==="Lights")data.lamps=view.lamps;
  else Object.assign(data,{rowClues:map.rows,columnClues:map.cols,marks:view.marks});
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
