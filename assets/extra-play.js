"use strict";
const mode=document.body.dataset.mode,isCode=mode==="Code";
const swatches=["#f39a88","#f4c777","#96ddc7","#92c6f6","#c6a6eb","#f1a7cb"];
let key,spec,map,state,won=false,tip=null,message="";

function makeChip(symbol,button=false){
  const el=document.createElement(button?"button":"span");
  el.className="codeChip";
  if(symbol!=null){
    el.style.setProperty("--chip",swatches[symbol]);
    el.textContent=symbol+1;
  }else{el.classList.add("empty");el.textContent="·";}
  if(button){el.type="button";el.setAttribute("aria-label","输入色码 "+(symbol+1));}
  return el;
}
function newState(){
  return isCode?{guesses:[],draft:[],moves:0,hints:0}:{path:[map.path[0]],moves:0,hints:0};
}
function solved(){
  if(!isCode)return state.path.length===map.path.length;
  const guess=state.guesses.at(-1);
  return Boolean(guess&&codeFeedback(map.secret,guess).exact===map.width);
}
function saveAndRender(){
  const complete=solved();
  if(complete&&!won)message=awardRound(key,state,spec.n);
  won=complete;saveRound(key,state);render();
}
function enter(request,persist=true){
  let next=chartSpec(request);
  if(next?.mode!==mode||(!sandbox&&next.level>stats.level)){
    request=defaults[mode];next=chartSpec(request);
  }
  key=request;spec=next;map=isCode?makeCode(spec):makeRoute(spec);
  profile.current=key;profile.last[mode]=key;
  state=profile.sessions[key]??newState();
  if(!isCode&&!validRoutePrefix(map,state.path))state=newState();
  state.hints??=0;profile.sessions[key]=state;won=solved();tip=null;message="";
  if(sandbox||routeParam("chart")!==null){
    const url=new URL(location.href);url.hash=new URLSearchParams({[sandbox?"sandbox":"chart"]:key});
    if(url.href!==location.href)history.replaceState(null,"",url.href);
  }
  $("name").textContent=games[mode].name;
  $("guide").textContent=isCode?
    "密码可以有重复色码。提交一行猜测后，「正位」表示颜色和位置都对，「错位」表示颜色对、位置错。每一位只计一次。":
    "从 1 出发，沿当前箭头任选同一直线上的一格，可以跳过中间的格子。按顺序经过金色锚点，每格恰好走一次。";
  $("modeRules").textContent=$("guide").textContent;
  $("modeRules").nextElementSibling.textContent=isCode?"数字键输入，退格删一位，回车提交。提示会揭晓一个位置。":"可用 Tab 切换到可选格，回车落子。走进死路时，可以退一步再试。";
  if(isCode){
    const units=spec.n**2;
    $("scoringRules").textContent="本星域首通每题得 "+units+" 经验，每 40 经验升一级。每题保底 "+(10*units)+" 分。在 "+(2*units)+" 次猜测内破译，每少猜一次多得 5 分；每揭晓一位扣 10 奖励分。重玩只累计提高的分数。";
  }
  $("chartId").value=spec.id;$("sector").selectedIndex=spec.sector;
  $("trial").href=gameURL(key,true);$("diag").hidden=true;
  if(isCode)buildCode();else buildRoute();
  if(persist)saveRound(key,state);
  render();
}
function inputSymbol(symbol){
  if(won||state.draft.length>=map.width)return;
  state.draft.push(symbol);message="";saveAndRender();
  animate($("draft").children[state.draft.length-1],[{transform:"scale(.7)"},{transform:"scale(1)"}],{duration:170});
}
function buildCode(){
  $("codeFormat").textContent=map.width+" 位 / "+map.colors+" 色";
  $("palette").replaceChildren();
  for(let i=0;i<map.colors;i++){
    const chip=makeChip(i,true);chip.onclick=()=>inputSymbol(i);$("palette").append(chip);
  }
  $("guesses").replaceChildren();delete $("guesses").dataset.count;
}
function renderCode(){
  $("draft").replaceChildren(...Array.from({length:map.width},(_,i)=>makeChip(state.draft[i])));
  for(const b of $("palette").children)b.disabled=won||state.draft.length===map.width;
  $("submit").disabled=won||state.draft.length!==map.width;
  $("erase").disabled=won||!state.draft.length;
  $("hint").disabled=won||state.hints===map.width;
  $("reset").disabled=!(state.moves||state.hints||state.draft.length);
  $("reveals").textContent=state.hints?"已揭晓 · "+map.secret.slice(0,state.hints).map((v,i)=>"第 "+(i+1)+" 位是 "+(v+1)).join("，"):"";
  const log=$("guesses");
  if(log.dataset.count!==String(state.moves)){
    log.replaceChildren();log.dataset.count=state.moves;
    state.guesses.forEach((guess,i)=>{
      const row=document.createElement("li"),number=document.createElement("small"),result=document.createElement("span");
      number.textContent="#"+(i+1);const feedback=codeFeedback(map.secret,guess);
      result.textContent="正位 "+feedback.exact+" · 错位 "+feedback.color;
      row.append(number,...guess.map(v=>makeChip(v)),result);log.prepend(row);
    });
    log.scrollTop=0;
  }
  $("moves").textContent=state.moves+" 次猜测";
}
function submitGuess(){
  if(won||state.draft.length!==map.width)return;
  state.guesses.push(state.draft);state.draft=[];state.moves++;
  const {exact,color}=codeFeedback(map.secret,state.guesses.at(-1));
  message="第 "+state.moves+" 次猜测，正位 "+exact+"，错位 "+color+"。";saveAndRender();
  animate($("guesses").firstChild,[{opacity:.2,transform:"translateY(-5px)"},{opacity:1,transform:"none"}],{duration:250});
}
function buildRoute(){
  const board=$("routeBoard");
  board.style.setProperty("--n",map.n);board.replaceChildren();
  for(let i=0;i<map.path.length;i++){
    const tile=document.createElement("button"),number=document.createElement("b"),arrow=document.createElement("span");
    tile.type="button";tile.className="routeCell";tile.dataset.cell=i;
    arrow.textContent=arrowLabels[map.arrows[i]]??"◎";tile.append(number,arrow);
    tile.onclick=()=>{
      if(won||!routeOptions(map,state.path).includes(i))return;
      state.path.push(i);state.moves++;tip=null;message="";saveAndRender();
      animate(tile,[{transform:"scale(.88)"},{transform:"scale(1)"}],{duration:180});
      if(!won)board.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
      else $("notice").querySelector("button")?.focus({preventScroll:true});
    };
    board.append(tile);
  }
}
function renderRoute(){
  const path=state.path,current=path.at(-1),choices=routeOptions(map,path);
  Array.from($("routeBoard").children).forEach((tile,i)=>{
    const rank=path.indexOf(i)+1,anchor=map.anchors[i],active=i===current,candidate=choices.includes(i);
    tile.children[0].textContent=rank||anchor||"";
    tile.classList.toggle("used",!!rank);tile.classList.toggle("anchor",!!anchor);
    tile.classList.toggle("current",active);tile.classList.toggle("candidate",candidate);
    tile.classList.toggle("hint",tip?.cell===i);tile.disabled=!candidate;
    tile.setAttribute("aria-label",routePosition(i)+(rank?"，已连 "+rank:anchor?"，锚点 "+anchor:"")+
      (active?"，当前位置":"")+(map.arrows[i]>=0?"，箭头 "+arrowLabels[map.arrows[i]]:"，终点"));
  });
  $("undo").disabled=path.length<=1;$("hint").disabled=won;$("reset").disabled=!state.moves&&!state.hints;
  $("count").textContent=path.length+" / "+map.path.length;$("fill").style.width=(100*path.length/map.path.length)+"%";
  $("moves").textContent=state.moves+" 步";
  if(!won&&!message&&!choices.length)message="这里没有可走的格子。可以退一步，试试别的方向。";
}
function routePosition(i){return "第 "+(Math.floor(i/map.n)+1)+" 行第 "+(i%map.n+1)+" 列";}
function render(){
  if(isCode)renderCode();else renderRoute();
  const panel=document.querySelector(".panel"),notice=$("notice");panel.classList.toggle("complete",won);
  notice.replaceChildren();
  if(won){
    notice.append((isCode?"密码已破译。":"连线已完成。")+message+" ");
    const next=document.createElement("button");next.className="next";next.textContent="下一关 →";
    next.onclick=()=>enter(chartKey(spec.sector,spec.id===maxChart?1:spec.id+1,mode));notice.append(next);
  }else notice.textContent=message;
  $("personal").textContent=spec.name+" · 图号 "+spec.id+" · "+(profile.records[key]?"最高 "+profile.records[key]+" 分":"首通奖励 "+spec.n**2+" 经验");
  $("rank").textContent=sandbox?"本地试玩":"Lv."+stats.level;
  $("total").textContent="总分 "+stats.points.toLocaleString("zh-CN");$("xpBar").value=stats.xp%40;
  $("xpText").textContent=sandbox?"全星域开放 · 试玩进度仅在本窗口保留":"本级经验 "+stats.xp%40+" / 40";
  Array.from($("sector").options).forEach((option,i)=>{
    const s=sectors[i];option.disabled=!sandbox&&s.level>stats.level;
    const {width,colors}=codeRules(s.n);
    option.textContent=s.name+" · "+(isCode?width+" 位 "+colors+" 色":s.n+"×"+s.n)+(option.disabled?" · Lv."+s.level:"");
  });
}
for(const s of sectors)$("sector").add(new Option(s.name));
$("chartForm").onsubmit=e=>{
  e.preventDefault();const id=$("chartId").valueAsNumber,sector=$("sector").selectedIndex;
  if(Number.isInteger(id)&&id>=1&&id<=maxChart&&(sandbox||stats.level>=sectors[sector].level))enter(chartKey(sector,id,mode));
};
if(isCode){
  $("submit").onclick=submitGuess;
  $("erase").onclick=()=>{if(!won&&state.draft.length){state.draft.pop();message="";saveAndRender();}};
  document.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||$("rules").open||e.target.closest("input,select,form,a"))return;
    if(/^[1-6]$/.test(e.key)&&Number(e.key)<=map.colors){
      e.preventDefault();inputSymbol(Number(e.key)-1);
      if(!won&&state.draft.length===map.width)$("submit").focus({preventScroll:true});
    }
    else if(e.key==="Backspace"){e.preventDefault();$("erase").click();}
    else if(e.key==="Enter"&&(!e.target.closest("button")||e.target.closest("#palette"))&&state.draft.length===map.width){
      e.preventDefault();submitGuess();
    }
  });
}else{
  $("undo").onclick=()=>{if(state.path.length>1){state.path.pop();tip=null;message="";saveAndRender();}};
}
$("hint").onclick=()=>{
  if(won)return;
  if(isCode){if(state.hints>=map.width)return;state.hints++;message="已揭晓第 "+state.hints+" 位。";}
  else{
    if(!tip){tip=routeHint(map,state.path);state.hints++;}
    message=tip.cell!=null?"可以连到"+routePosition(tip.cell)+"。":"可退回到数字 "+tip.rewind+"，从那里能接回一条完整路线。";
  }
  saveAndRender();
};
$("reset").onclick=()=>{profile.sessions[key]=newState();enter(key);};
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
