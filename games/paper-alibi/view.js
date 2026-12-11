"use strict";

const caseKey=games.Paper.firstChart;
let run,flipped=false,drag=null;
const folders=[],choices=[];
function persistPaper(){
  profile.current=caseKey;profile.last.Paper=caseKey;profile.sessions[caseKey]=run;
  saveRound(caseKey,run);
}
function renderOffset(){
  const pair=selectedPaperPair(run.tray),near=[18,50,82].findIndex(v=>Math.abs(run.offset-v)<=2);
  let detail="两栏之间";
  if(near!==-1&&pair>=0){
    const matches=Math.abs(run.offset-paperPairs[pair].target)<=2;
    const cues=[["笔画在孔边中断","孔内外笔画连成一笔"],["上下半孔有缺口","七个位置全部吻合"],["分叉有重影","两处分叉均已重合"]];
    detail=["左栏","中栏","右栏"][near]+"，"+cues[pair][Number(matches)];
  }
  $("slide").value=run.offset;$("slide").setAttribute("aria-valuetext",run.offset+"，"+detail);
  $("position").textContent=run.offset;glass.setAttribute("aria-label",pair<0?"纸证物档案图":paperPairs[pair].title+"，"+detail);
  drawEvidence(run,flipped);
}
function renderPaper(){
  const pair=selectedPaperPair(run.tray),item=paperDocs[run.tray[0]],desk=run.page===0;
  $("desk").hidden=!desk;$("report").hidden=desk;
  $("count").textContent=run.findings.length+" / 3";$("emptyNote").hidden=run.findings.length>0;
  $("findings").replaceChildren(...run.findings.map(id=>{
    const li=document.createElement("li");li.textContent=paperPairs[id].finding;return li;
  }));
  $("toReport").hidden=!desk||run.findings.length!==3;
  folders.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(run.tray.includes(i))));
  if(desk){
    $("flip").hidden=run.tray.length!==1;$("flip").textContent=flipped?"翻回正面 ↻":"翻至背面 ↻";
    $("adjust").hidden=pair<0;glass.classList.toggle("pair",pair>=0);
    const pinned=run.findings.includes(pair);$("pin").disabled=pinned;$("pin").textContent=pinned?"已收录":"固定叠印";
    if(pair>=0){
      $("sheetTitle").textContent=paperPairs[pair].question;$("sheetText").textContent=paperPairs[pair].tool;
    }else if(run.tray.length===2){
      $("sheetTitle").textContent=run.tray.map(id=>paperDocs[id].name).join(" ＋ ");
      $("sheetText").textContent="这两件证物没有共同印痕。可撤下一件，单独翻看另一件的背面。";
    }else{
      $("sheetTitle").textContent=item?item.name+" · "+(flipped?"背面":"正面"):"透光检视台";
      $("sheetText").textContent=item?item[flipped?"back":"front"]:"从证物夹取出一件纸证物。";
    }
    renderOffset();
  }else{
    const closed=run.page===2;
    $("reportTitle").textContent=closed?"结案 · 回单上的空框":"复原两条时间线";
    $("backDesk").hidden=closed;
    $("reportIntro").textContent=closed?"老周补的那一笔，替林岚填上了迟到的十六分钟。画早在两人交班前就离了馆。修复社按回单打开第二车的木箱，《夜渡》果然躺在里面。":"逐格选出事件，分别还原实际发生的事和纸面宣称发生的事。";
    choices.forEach((select,i)=>{select.value=run.events[i];select.disabled=closed;});
    $("fileCase").textContent=closed?"重新调查":"签署结案";$("fileCase").disabled=!closed&&run.events.includes(-1);
  }
}
function switchPage(page){
  run.page=page;persistPaper();$("message").textContent="";renderPaper();
  const title=$(page===0?"sheetTitle":"reportTitle");title.tabIndex=-1;title.focus({preventScroll:true});
}
paperDocs.forEach((doc,i)=>{
  const b=document.createElement("button");b.className="folder";b.type="button";b.style.setProperty("--tab",doc.color);
  const title=document.createElement("strong"),sub=document.createElement("span");
  title.textContent=doc.name;sub.textContent=doc.kind;b.append(sub,title);b.onclick=()=>{
    run.tray=run.tray.includes(i)?run.tray.filter(id=>id!==i):[...run.tray.slice(-1),i];
    const group=selectedPaperPair(run.tray);
    run.offset=run.findings.includes(group)?paperPairs[group].target:10;
    flipped=false;$("message").textContent="";persistPaper();renderPaper();
  };
  folders.push(b);$("files").append(b);
});
$("flip").onclick=()=>{flipped=!flipped;renderPaper();animate(glass,[{opacity:.55},{opacity:1}],{duration:180});};
$("slide").oninput=e=>{run.offset=Number(e.target.value);$("message").textContent="";renderOffset();};
$("slide").onchange=persistPaper;
function movePaper(e){
  const rect=glass.getBoundingClientRect();
  const difference=(e.clientX-drag.x)*660/rect.width/5;
  run.offset=Math.max(0,Math.min(100,Math.round(drag.offset+difference)));$("message").textContent="";renderOffset();
}
glass.onpointerdown=e=>{
  if(e.button!==0||drag||selectedPaperPair(run.tray)<0)return;
  drag={x:e.clientX,offset:run.offset,id:e.pointerId};glass.setPointerCapture(e.pointerId);
};
glass.onpointermove=e=>{if(drag?.id===e.pointerId)movePaper(e);};
function finishDrag(e){
  if(drag?.id!==e.pointerId)return;
  drag=null;if(glass.hasPointerCapture(e.pointerId))glass.releasePointerCapture(e.pointerId);
  persistPaper();
}
glass.onpointerup=glass.onpointercancel=glass.onlostpointercapture=finishDrag;
$("pin").onclick=()=>{
  const result=inspectPaper(run);persistPaper();renderPaper();$("message").textContent=result;
};
$("hint").onclick=()=>{
  const pair=selectedPaperPair(run.tray),todo=paperPairs.findIndex((_,i)=>!run.findings.includes(i));
  if(todo===-1){$("message").textContent="三组叠印已齐，去整理两条时间线。";return;}
  run.hints++;persistPaper();
  $("message").textContent=pair>=0&&!run.findings.includes(pair)?
    ["注意墨迹进入圆孔的斜率和离开的方向。","留意第三和第五孔，只有一行两处都吻合。","先看左侧分叉，再对照右侧分叉的弯折。"][pair]:
    ["前台给交班单打孔后，把它放在哪本簿子上？","闸机没有写下名字，但职员的底卡留下了入口孔码。","修复师描过的背板裂纹，可以和离馆时的货物拓印比较。"][todo];
};
const timeLabels=[["19:42","20:06","20:10"],["19:42","19:50","20:10"]];
timeLabels.forEach((times,row)=>{
  const line=document.createElement("section");line.className="lineRow";
  const title=document.createElement("h3");title.textContent=row?"纸面记录":"实际经过";line.append(title);
  times.forEach((time,col)=>{
    const index=row*3+col,label=document.createElement("label"),select=document.createElement("select");
    label.append(time);select.add(new Option("选择事件","-1"));
    for(const id of [1,2,5,0,4,3])select.add(new Option(paperEvents[id],String(id)));
    select.setAttribute("aria-label",title.textContent+" "+time);
    select.onchange=()=>{run.events[index]=Number(select.value);persistPaper();renderPaper();$("message").textContent="";};
    label.append(select);line.append(label);choices.push(select);
  });
  $("lines").append(line);
});
$("toReport").onclick=()=>switchPage(1);$("backDesk").onclick=()=>switchPage(0);
$("fileCase").onclick=()=>{
  if(run.page===2){
    if(confirm("清空本轮笔记重新调查？大厅最高分会保留。")){run=freshPaper();flipped=false;switchPage(0);}
    return;
  }
  if(!paperTimelineComplete(run.events)){
    run.moves++;persistPaper();$("message").textContent="两条线还有矛盾。核对回单上的申报品类、交班单上的时间，以及最先发现空墙的人。";return;
  }
  run.page=2;const reward=awardRound(caseKey,run,chartSpec(caseKey).n);
  persistPaper();renderPaper();$("message").textContent=reward;$("reportTitle").tabIndex=-1;$("reportTitle").focus();
};
function loadPaper(){
  run=profile.sessions[caseKey]??freshPaper();flipped=false;drag=null;
  $("message").textContent="";renderPaper();
}
function afterImport(){if(chartSpec(profile.current)?.mode==="Paper")loadPaper();else location.assign(gameURL(profile.current));}
function refreshPaper(){if(!sandbox){const disk=loadProfile();const changed=JSON.stringify(disk.sessions[caseKey])!==JSON.stringify(run);profile=disk;stats=totals();if(changed)loadPaper();}}
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshPaper();});
window.addEventListener("pageshow",e=>{if(e.persisted)refreshPaper();});
window.addEventListener("resize",()=>{if(run?.page===0)drawEvidence(run,flipped);});
$("modeRules").textContent="从档案夹选一件翻看，再选一件叠印。拖动纸证物，或用位置滑杆和方向键对齐痕迹，点击固定叠印收录发现。";
$("modeRules").nextElementSibling.textContent="六件证物从一开始就可以翻阅。收齐三组发现后，把纸面记录和实际经过分别排入时间线。";
$("scoringRules").textContent="满分 500 分。固定错位的叠印或签署错误时间线扣 5 分，取一条提示扣 10 分。最低 250 分，首次结案获得 25 经验。";
$("scoringRules").nextElementSibling.hidden=true;$("trial").href=gameURL(caseKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(run);};
if(sandbox&&chartSpec(trialKey)&&trialKey!==caseKey)location.replace(gameURL(trialKey,true));
else{loadPaper();persistPaper();}
