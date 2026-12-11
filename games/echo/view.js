"use strict";

const echoKey=games.Echo.firstChart;
const relicNotes={lamp:"下一站多固定一枚旧信标。",door:"封存时获得一次免费回改。",word:"留下一段真相残影，可用于切断时间线。"};
const fragments=["纸页背面有一个淡淡的“九”，写在你落笔之前。","第八任交班的日期，竟是你到站的明天。","字迹鉴定结束：九份日志出自同一只手。","线外那个人写道：“我记得你第一次离开。”","纸上留下最后一行：“这次轮到你选了。”"];
const boardArea=$("board"), primary=$("primary");
let run,board,selected=0,tip=-1;
let audioCtx;
function chime(frequency){
  if(!$("echoSound").checked||!window.AudioContext)return;
  try{
    audioCtx??=new AudioContext();
    if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
    const oscillator=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
    oscillator.frequency.setValueAtTime(frequency,now);gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.04,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+.23);
    oscillator.connect(gain);gain.connect(audioCtx.destination);oscillator.start(now);oscillator.stop(now+.24);
  }catch{/* The visual feedback also works when audio output is unavailable. */}
}
function persist(){
  profile.current=echoKey;profile.last.Echo=echoKey;profile.sessions[echoKey]=run;saveRound(echoKey,run);
}
function coord(cell,n){return String.fromCharCode(65+cell%n)+(1+Math.floor(cell/n));}
function btn(text,fn,className="quiet"){
  const b=document.createElement("button");b.type="button";b.className=className;b.textContent=text;b.onclick=fn;return b;
}
function stationMap(){
  const ctx=$("skyCanvas").getContext("2d");
  ctx.clearRect(0,0,650,165);
  for(let i=0;i<65;i++){
    ctx.fillStyle=i%4?"#455767":"#8ea5a7";ctx.fillRect((i*137+51)%650,(i*73+7)%165,i%4?1:2,2);
  }
  const ys=[107,64,88,38,67];
  for(let i=0;i<5;i++){
    const x=54+i*135,y=ys[i];
    if(i){
      ctx.strokeStyle=i<=run.traces.length?"#cfb682":"#546975";
      ctx.setLineDash(i<=run.traces.length?[]:[4,7]);ctx.beginPath();ctx.moveTo(x-135,ys[i-1]);ctx.lineTo(x,y);ctx.stroke();
    }
    ctx.setLineDash([]);ctx.fillStyle=i<run.traces.length?"#f2d29d":"#819da6";
    ctx.beginPath();ctx.arc(x,y,i===selected?6:4,0,Math.PI*2);ctx.fill();
    if(i===selected){ctx.strokeStyle="#efd5a2";ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle="#cfdbdc";ctx.font="16px Microsoft YaHei, sans-serif";ctx.textAlign="center";ctx.fillText(echoChapters[i][0],x,y+29);
  }
}
function revisionCost(){
  if(run.traces.length===3&&!run.revisedFourth)return "反证校验 · 免费";
  return run.credits?"门票 · 免费":"8 因果点";
}
function drawJournal(){
  const count=run.traces.length;
  $("timeline").replaceChildren(...echoChapters.map(([name],i)=>{
    const b=btn(name,()=>{selected=i;drawJournal();stationMap();},"node");
    b.disabled=i>count;b.classList.toggle("done",i<count);b.setAttribute("aria-pressed",String(i===selected));
    const detail=document.createElement("small");detail.textContent=i<count?echoRelics[run.traces[i].relic]:i===count?"当前":"未抵达";b.append(detail);return b;
  }));
  const trace=run.traces[selected];
  const previous=run.traces[selected-1];
  const traceCode=trace?echoSeed(run.traces.slice(0,selected+1),trace.paradox).toString(16).padStart(8,"0").toUpperCase():"";
  $("traceTitle").textContent=trace?echoChapters[selected][0]+" · "+echoRelics[trace.relic]+" / "+traceCode:"入站记录";
  $("traceText").textContent=trace?
    "信标 "+trace.placements.map(i=>coord(i,4+selected)).join("、")+"。"+(trace.relic==="word"?fragments[selected]:relicNotes[trace.relic])+
    (trace.woven?" 本章的异时轨迹已剪接。":""):
    previous?{lamp:"上一站留下的灯照亮了两处固定信标。",door:"上一站留下了一扇门。校订台可以使用封存时获得的门票。",word:fragments[selected-1]}[previous.relic]:
    "前八任的署名已从星图上消失。第一站没有可继承的信标。";
  const revisions=$("revisions");revisions.replaceChildren();
  if(trace && run.phase==="hub" && selected===count-1){
    const cost=revisionCost();
    for(const [id,label] of Object.entries(echoRelics)){
      if(id===trace.relic)continue;
      const b=btn("改留"+label+" · "+cost,()=>{
        if(!reviseEcho(run,id))return;
        run.cells=[];run.history=[];run.roundMoves=0;run.undos=0;
        finishChange("痕迹已改写，下一站将重新生成。");
      });
      b.disabled=run.locked||(cost.startsWith("8")&&run.causal<8);revisions.append(b);
    }
    $("traceText").textContent+=" 回改增加 3 悖论，并清空下一站尚未封存的摆放。";
  }
  let letter="控制台只收到远处的载波。";
  if(count)letter={lamp:"“灯光收到了。我会记得你来过。”",door:"“门还开着。合页上有你留下的手印。”",word:"“我认得这个字。上一轮，你也是这样写的。”"}[run.traces.at(-1).relic];
  if(run.paradox>=30)letter="“记录：锚点偏移。观测员仍在场，请继续。”";
  if(run.paradox>=60)letter="“你的改动我看见了。”下一节点将公告一行被改写的配额。";
  if(run.paradox>=90)letter=run.interference+" “你是不是想让我一直看着？”";
  if(run.locked)letter+=" 回响锁已闭合，封存一章后解除。";
  $("observer").textContent=letter;
  $("points").textContent=run.causal+(run.credits?" · 门票 "+run.credits:"");
  $("paradox").textContent=run.paradox+" / 100";$("paradoxBar").value=run.paradox;
  $("collection").textContent="已见结局 "+run.seen.length+" / 3"+(run.seen.length?" · "+run.seen.map(e=>echoEndings[e][0]).join("、"):"");
}
function drawGrid(){
  const {n,rows,cols}=board,placed=[...board.fixed,...run.cells],actual=echoQuotas(n,placed);
  boardArea.style.setProperty("--size",n);boardArea.replaceChildren();
  function quota(text,over=false){
    const q=document.createElement("span");q.className="quota"+(over?" over":"");q.textContent=text;boardArea.append(q);
  }
  quota("");cols.forEach((v,c)=>quota(v-actual.cols[c],v<actual.cols[c]));
  for(let r=0;r<n;r++){
    quota(rows[r]-actual.rows[r],rows[r]<actual.rows[r]);
    for(let c=0;c<n;c++){
      const cell=r*n+c,pin=board.fixed.includes(cell),block=board.blocked.has(cell),star=run.cells.includes(cell);
      const conflict=star&&(actual.rows[r]>rows[r]||actual.cols[c]>cols[c]||placed.some(other=>other!==cell&&echoNear(other,cell,n)));
      const b=btn(pin?"✦":block?"·":star?"✧":"",()=>toggleCell(cell),"cell");
      b.classList.toggle("pin",pin);b.classList.toggle("block",block);b.classList.toggle("star",star);
      b.classList.toggle("bad",conflict);b.classList.toggle("tip",cell===tip);b.disabled=pin||block;
      b.dataset.cell=cell;b.setAttribute("aria-label",coord(cell,n)+"，"+(pin?"固有信标":block?"封闭":star?"已放信标":"空位"));
      b.setAttribute("aria-pressed",String(pin||star));boardArea.append(b);
    }
  }
  $("boardStatus").textContent="信标 "+placed.length+" / "+n+"　·　固有 "+board.fixed.length+"　·　本章操作 "+run.roundMoves;
  $("undo").disabled=!run.history.length||run.causal<2;$("hint").disabled=!run.causal;
}
function toggleCell(cell){
  const pos=run.cells.indexOf(cell);
  if(pos===-1)run.cells.push(cell);else run.cells.splice(pos,1);
  run.history.push(cell);if(run.history.length>256)run.history.shift();
  run.moves++;run.roundMoves++;tip=-1;
  chime(pos===-1?530:290);
  if(echoSolved(board,run.cells)){
    run.phase="relic";$("weave").checked=false;finishChange("星座已稳定。选择一件遗留物封存这一章。");
  }else{
    persist();drawGrid();$("message").textContent="";boardArea.querySelector('[data-cell="'+cell+'"]').focus({preventScroll:true});
  }
}
function ghostGrid(){
  const i=run.traces.length-1,n=i+4,trace=run.traces[i],grid=$("replayGrid");
  grid.replaceChildren();grid.style.setProperty("--size",n);
  const alien=Array.from({length:n*n},(_,j)=>j).find(j=>!trace.placements.includes(j));
  for(let j=0;j<n*n;j++){
    const el=document.createElement("span");el.className="ghostTile";
    const order=trace.placements.indexOf(j);
    if(order!==-1||j===alien){
      el.classList.add("lit");el.textContent=j===alien?"◇":"✦";
      el.style.animationDelay=(j===alien?1:(order/n))+"s";
    }
    if(j===alien)el.classList.add("foreign");grid.append(el);
  }
}
function render(){
  const index=Math.min(4,run.traces.length),phase=run.phase;
  const [name,log]=echoChapters[index];
  $("eyebrow").textContent="回响站 / 第九任观测员";
  $("sky").hidden=phase!=="hub"&&phase!=="ending";$("boardArea").hidden=phase!=="board";
  $("relicPanel").hidden=phase!=="relic";$("replayGrid").hidden=phase!=="replay";$("restart").hidden=phase!=="ending";
  primary.hidden=!["hub","replay"].includes(phase);primary.disabled=false;
  drawJournal();
  if(phase==="hub"){
    $("sceneTitle").textContent="第"+(index+1)+"章 · "+name;
    $("story").textContent=log;stationMap();primary.textContent=run.cells.length?"继续布置信标":"进入时间线";
    if(index===3&&!run.revisedFourth){
      selected=2;drawJournal();stationMap();
      if(run.locked){primary.textContent="核验观测者的越权修订";}
      else {primary.disabled=true;$("story").textContent+=" 在时间轴的「越权」节点选择一次免费回改。";}
    }
  }else if(phase==="board"){
    $("sceneTitle").textContent=name+" · 因果星座";
    $("story").textContent=board.twist?"悖论公告：第 "+(board.twist.row+1)+" 行的总配额由 "+board.twist.before+" 改写为 "+board.twist.after+"。":log;
    $("boardGuide").textContent="点空格放置信标，再点可移走。边缘数字是该行列还缺的数量。信标八向不可相邻；青色信标已固定，斜纹格已封闭。";
    drawGrid();
  }else if(phase==="relic"){
    $("sceneTitle").textContent="留下一个锚";$("story").textContent="三样东西只能带一样进入未来。封存后，可在枢纽回看本次痕迹。";
    $("weaveText").textContent="剪接另一轮的 "+board.n+" 道残影（每道 +5 悖论）";
    $("relics").replaceChildren(...Object.entries(echoRelics).map(([id,label])=>btn(label+" · "+relicNotes[id],()=>{
      sealEcho(run,board,id,$("weave").checked);selected=run.traces.length-1;
      chime(720);
      finishChange("痕迹已封存，因果点已入账。");
    })));
  }else if(phase==="replay"){
    const trace=run.traces.at(-1),ch=run.traces.length;
    $("sceneTitle").textContent=echoChapters[ch-1][0]+" · 残影";
    $("story").textContent="暖色是你留下的信标。青色空心记号没有你的签名。"+
      (trace.relic==="word"?fragments[ch-1]:ch===5?"“这一次，你终于走到我面前了。”":relicNotes[trace.relic])+
      (run.interference?" "+run.interference:"");
    ghostGrid();
    primary.textContent=ch<5?"返回超线枢纽":run.paradox<30&&echoEnding(run)==="watch"?"接入前任频段 · 悖论升至 30":"签署最后的交班";
  }else{
    $("sceneTitle").textContent="结局 · "+echoEndings[run.ending][0];
    $("story").textContent=echoEndings[run.ending][1];stationMap();
  }
}
function finishChange(text){
  persist();render();$("message").textContent=text;
}
primary.onclick=()=>{
  tip=-1;
  if(run.phase==="hub"){
    if(run.traces.length===3&&!run.revisedFourth){
      if(!run.locked)return;
      run.revisedFourth=true;
    }
    selected=run.traces.length;board=makeEchoBoard(run.traces,run.paradox);run.phase="board";
  }else if(run.phase==="replay"&&run.traces.length===5){
    run.ending=echoEnding(run);
    if(run.ending==="watch"&&run.paradox<30)raiseEchoParadox(run,30-run.paradox);
    if(!run.seen.includes(run.ending))run.seen.push(run.ending);
    run.phase="ending";finishChange(awardRound(echoKey,run,chartSpec(echoKey).n));return;
  }else if(run.phase==="replay"){run.phase="hub";selected=run.traces.length;}
  finishChange("");$("sceneTitle").focus({preventScroll:true});
};
$("returnHub").onclick=()=>{run.phase="hub";selected=run.traces.length;finishChange("本章的摆放已保存。");};
$("undo").onclick=()=>{
  if(!run.history.length||run.causal<2)return;
  const cell=run.history.pop(),pos=run.cells.indexOf(cell);
  if(pos===-1)run.cells.push(cell);else run.cells.splice(pos,1);
  run.undos++;run.causal-=2;tip=-1;finishChange("已撤销上一步。");
};
$("hint").onclick=()=>{
  if(run.causal<1)return;
  const wrong=run.cells.find(i=>!board.stars.includes(i));
  tip=wrong??board.stars.find(i=>!board.fixed.includes(i)&&!run.cells.includes(i));
  run.hints++;run.causal--;finishChange((wrong!==undefined?"移走 ":"在此放置信标 ")+coord(tip,board.n)+"。");
};
$("restart").onclick=()=>{run=freshEcho(run.seen);selected=0;tip=-1;finishChange("已见结局收录在交班簿里。");};
const soundLabel=document.createElement("label");
soundLabel.className="motionField";
const soundBox=document.createElement("input");soundBox.type="checkbox";soundBox.id="echoSound";
soundLabel.append(soundBox,"信标音效");$("rules").querySelector(".backups").before(soundLabel);
soundBox.onchange=()=>chime(530);
$("rules").querySelector(".backups").append(btn("重开本轮",()=>{
  if(confirm("从第一章重新开始？已见结局和大厅成绩会保留。")){
    run=freshEcho(run.seen);selected=0;tip=-1;$("rules").close();finishChange("本轮时间线已重置。");
  }
}));
$("modeRules").textContent="每章完成一张唯一解星座，并留下灯、门或字。上一章遗留物的回改会改变下一站。";
$("modeRules").nextElementSibling.textContent="棋盘边缘显示各行列还缺的信标数。零撤销额外奖励 2 因果点，每章保底 2 点。";
$("scoringRules").textContent="第五章交班后结算大厅分数和 36 经验。低于 30 悖论、至少留下两段字可切断时间线。30 至 69 可接替，70 起进入回响。";
$("scoringRules").nextElementSibling.hidden=true;$("trial").href=gameURL(echoKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(run);};
function loadEcho(){
  run=profile.sessions[echoKey]??freshEcho();selected=Math.min(4,run.traces.length-(run.phase==="replay"?1:0));tip=-1;
  if(["relic","board"].includes(run.phase)){
    board=makeEchoBoard(run.traces,run.paradox);
    const editable=i=>!board.fixed.includes(i)&&!board.blocked.has(i);
    run.cells=run.cells.filter(editable);run.history=run.history.filter(editable);
    run.phase=echoSolved(board,run.cells)?"relic":"board";
  }
  $("message").textContent="";$("weave").checked=false;render();
}
function afterImport(){if(chartSpec(profile.current)?.mode==="Echo")loadEcho();else location.assign(gameURL(profile.current));}
function refreshEcho(){if(!sandbox){profile=loadProfile();stats=totals();loadEcho();}}
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshEcho();});
window.addEventListener("pageshow",e=>{if(e.persisted)refreshEcho();});
if(sandbox&&chartSpec(trialKey)&&trialKey!==echoKey)location.replace(gameURL(trialKey,true));
else{loadEcho();persist();}
