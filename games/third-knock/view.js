"use strict";

const caseKey = games.Knock.firstChart;
const durations = {phone:21, air:19, door:24, return:74, write:68, final:12};
const trackViews = [];
let state, chapter, active = [0,0], player = null, playingTrack = -1, playFrame = 0;
const letters = ["A","B"];

function clockText(time) {
  return [2, Math.floor(time/60), Math.floor(time%60)].map(v=>String(v).padStart(2,"0")).join(":");
}
function saveCase() {
  profile.current = caseKey;
  profile.last.Knock = caseKey;
  profile.sessions[caseKey] = state;
  saveRound(caseKey,state);
}
function drawScope() {
  if (!chapter || $("bench").hidden) return;
  const canvas = $("wave"), width = canvas.clientWidth;
  if (!width) return;
  const dpi = Math.min(2,window.devicePixelRatio || 1);
  const pixels=Math.round(width*dpi), height=Math.round(92*dpi);
  if(canvas.width!==pixels||canvas.height!==height){canvas.width=pixels;canvas.height=height;}
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,width,92);
  const correction = clockCorrection(chapter,state.sync);
  const starts = [0, correction===null ? 0 : chapter.tracks[1].clock+correction-chapter.tracks[0].clock];
  const first = Math.min(...starts);
  const last = Math.max(...chapter.tracks.map((t,i)=>starts[i]+durations[t.file]));
  const unit = (width-39)/(last-first);
  for (let x=28; x<width; x+=24) {
    ctx.fillStyle="#2a4032";ctx.fillRect(x,0,1,92);
  }
  chapter.tracks.forEach((track,i)=>{
    const y=24+i*44, x=28+(starts[i]-first)*unit, span=unit*durations[track.file];
    const selected=track.clips[active[i]];
    ctx.fillStyle="#2c4136";ctx.fillRect(x+unit*selected[0],y-18,unit*(selected[1]-selected[0]),36);
    const cut=cutBounds(chapter,state,i);
    if (cut) {
      ctx.fillStyle="#65543a";ctx.fillRect(x+unit*cut[0],y-18,unit*(cut[1]-cut[0]),36);
    }
    ctx.fillStyle=i?"#d9bf93":"#a4d8a2";
    ctx.font="14px Consolas, monospace";ctx.fillText(letters[i],7,y+5);
    ctx.fillRect(x,y,span,1);
    const peaks=tapePeaks[track.file];
    peaks.forEach((m,j)=>{
      const h=Math.max(1,m*.19);
      ctx.fillRect(x+j*span/peaks.length,y-h,Math.max(1,span/peaks.length-.5),2*h);
    });
    const anchor=track.clips[state.sync[i]];
    if(anchor){ctx.fillStyle="#eaeed8";ctx.fillRect(x+unit*anchor[0],y-20,2,40);}
    if(player && playingTrack===i){ctx.fillStyle="#f3a67b";ctx.fillRect(x+unit*player.currentTime,y-20,2,40);}
  });
}
function stopAudio() {
  cancelAnimationFrame(playFrame);
  if(player){player.ontimeupdate=null;player.onended=null;player.onerror=null;player.pause();}
  player=null;playingTrack=-1;
  for(const view of trackViews)view.querySelector(".play").textContent="▶ 试听";
  drawScope();
}
function listen(file,start,end,lane=-1) {
  stopAudio();
  const audio=new Audio(new URL("games/third-knock/audio/"+file+".mp3",projectRoot).href);
  player=audio;playingTrack=lane;
  if(lane>=0)trackViews[lane].querySelector(".play").textContent="■ 停止";
  function tick(){
    if(player!==audio)return;
    if(audio.currentTime>=end)stopAudio();
    else {drawScope();playFrame=requestAnimationFrame(tick);}
  }
  function failed(){
    if(player!==audio)return;
    stopAudio();$("feedback").textContent="这段录音暂时无法播放，可继续使用文字记录取证。";
  }
  audio.onerror=failed;audio.onended=stopAudio;
  audio.ontimeupdate=()=>{if(player===audio && audio.currentTime>=end)stopAudio();};
  audio.addEventListener("loadedmetadata",()=>{if(player===audio)audio.currentTime=start;},{once:true});
  audio.play().then(()=>{if(player===audio)tick();}).catch(failed);
}
function setClips(field,pair){
  state[field]=pair;
  $("feedback").textContent="";
  saveCase();renderBench();
}
function markClip(field,lane){
  const pair=state[field].slice();
  pair[lane]=active[lane];
  if(field==="cuts"){state.trims??=[null,null];state.trims[lane]=null;}
  setClips(field,pair);
}
function buildTracks(){
  $("tracks").replaceChildren();trackViews.length=0;
  chapter.tracks.forEach((track,lane)=>{
    const view=$("trackTemplate").content.firstElementChild.cloneNode(true);
    trackViews.push(view);$("tracks").append(view);
    view.querySelector("h3").textContent=letters[lane]+" · "+track.name;
    track.clips.forEach((clip,index)=>{
      const button=document.createElement("button");
      button.className="clip";button.draggable=true;
      const time=document.createElement("time"),name=document.createElement("span");
      time.textContent=clockText(tapeTime(track,index));name.textContent=clip[2];
      button.append(time,name);view.querySelector(".clips").append(button);
      button.onclick=()=>{stopAudio();active[lane]=index;renderBench();};
      button.ondragstart=e=>e.dataTransfer.setData("application/x-knock-cue",lane+","+index);
      button.ondragover=e=>{if(e.dataTransfer.types.includes("application/x-knock-cue"))e.preventDefault();};
      button.ondrop=e=>{
        const match=/^([01]),([0-3])$/.exec(e.dataTransfer.getData("application/x-knock-cue"));
        if(!match||Number(match[1])===lane)return;
        e.preventDefault();stopAudio();
        active[lane]=index;active[1-lane]=Number(match[2]);setClips("sync",active.slice());
      };
    });
    view.querySelector(".play").onclick=()=>{
      if(playingTrack===lane){stopAudio();return;}
      const [start,end]=state.cuts[lane]===active[lane]?cutBounds(chapter,state,lane):track.clips[active[lane]];
      listen(track.file,start,end,lane);
    };
    view.querySelector(".sync").onclick=()=>markClip("sync",lane);
    view.querySelector(".cut").onclick=()=>markClip("cuts",lane);
    view.querySelector(".trim").onchange=()=>{
      const clip=track.clips[state.cuts[lane]];
      const from=view.querySelector(".inPoint").valueAsNumber,to=view.querySelector(".outPoint").valueAsNumber;
      const duration=Number((clip[1]-clip[0]).toFixed(1));
      if(!(from>=0 && from<to && to<=duration)){
        $("feedback").textContent="入点需要早于出点，两者都要落在片段的 "+duration+" 秒以内。";
      }else{
        stopAudio();
        state.trims??=[null,null];
        state.trims[lane]=[from,to].map(t=>Number((clip[0]+t).toFixed(1)));
        $("feedback").textContent="";saveCase();
      }
      renderBench();
    };
  });
  $("choices").replaceChildren(...chapter.choices.map((text,i)=>{
    const b=document.createElement("button");b.className="quiet";b.textContent=text;
    b.onclick=()=>{state.verdict=i;$("feedback").textContent="";saveCase();renderBench();};
    return b;
  }));
}
function renderBench(){
  const shift=clockCorrection(chapter,state.sync);
  $("alignment").textContent=shift===null?"两轨按各自起点显示":"B 轨已校正 "+(shift>=0?"+":"−")+Math.abs(shift)+" 秒";
  chapter.tracks.forEach((track,lane)=>{
    const view=trackViews[lane], selected=active[lane];
    const clip=track.clips[selected], sync=track.clips[state.sync[lane]], cut=track.clips[state.cuts[lane]];
    const corrected=lane===1&&shift!==null?shift:0;
    for(const [i,b] of [...view.querySelectorAll(".clip")].entries()){
      b.setAttribute("aria-pressed",String(i===selected));
      b.querySelector("time").textContent=clockText(tapeTime(track,i)+corrected);
    }
    view.querySelector(".transcript").textContent=clip[3];
    const bounds=cutBounds(chapter,state,lane);
    view.querySelector(".selection").textContent="同步点 · "+(sync?sync[2]:"待选")+"　/　证据 · "+
      (cut?cut[2]+"（"+(bounds[1]-bounds[0]).toFixed(1)+" 秒）":"待截取");
    view.querySelector(".trim").hidden=!cut||state.cuts[lane]!==selected;
    if(cut){
      [".inPoint",".outPoint"].forEach((selector,i)=>{
        const input=view.querySelector(selector);
        input.max=(cut[1]-cut[0]).toFixed(1);input.value=(bounds[i]-cut[0]).toFixed(1);
      });
    }
    view.querySelector(".sync").disabled=state.sync[lane]===selected;
    view.querySelector(".cut").disabled=state.cuts[lane]===selected;
  });
  [...$("choices").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(state.verdict===i)));
  $("tip").hidden=!state.tip;$("hint").disabled=state.tip;
  $("submit").disabled=shift===null||state.cuts.includes(-1)||state.verdict===-1;
  drawScope();
}
function showCase(){
  stopAudio();
  chapter=inquiries[state.stage];
  $("chapter").textContent="白榆站 · "+(chapter?"调查 "+(state.stage+1)+" / "+inquiries.length:"终场");
  $("chapterTitle").textContent=chapter?chapter.title:state.stage===3?"轮到你录音了":"第三声";
  $("lead").textContent=chapter?chapter.lead:state.stage===3?
    "02:14。回送台的红灯亮了。封存的彩排带已经上盘，只差一句话就能接上刚才的来电。":
    "回送灯熄灭了。门板又响了一下。你等着。直到门框记录仪留下第三道真正的波峰，你才抽开门闩。";
  $("note").textContent=chapter?chapter.note:state.stage===3?
    "待录台词：等我敲第三下，再开门。按下录音键，你的角色会把这句话叠录在彩排带前，送回一分钟以前。":
    "来人脱下湿透的旧雨衣，把一串钥匙搁在桌上。六年前没能签完的交班簿，终于多了一个名字。";
  $("bench").hidden=!chapter||state.verified;
  $("result").hidden=!$("bench").hidden;
  $("replay").hidden=state.stage!==4;$("exitCase").hidden=state.stage!==4;
  if(!$("bench").hidden){
    $("question").textContent=chapter.question;$("tip").textContent=chapter.tip;
    active=state.cuts.map((v,i)=>v>=0?v:Math.max(0,state.sync[i]));
    buildTracks();renderBench();
  }else{
    $("resultTitle").textContent=chapter?"证据已入卷":state.stage===3?"回送机 · 写入头":"白榆站案件已结";
    $("finding").textContent=chapter?chapter.finding:state.stage===3?
      "接收端对准 02:13，写入端对准 02:14。磁带正在转动。":
      "归档录音：你的警告、第一次敲击、报错站台的彩排、第二次敲击。案件最高 "+(profile.records[caseKey]||0)+" 分。";
    $("advance").textContent=chapter?(state.stage===2?"前往回送机":"翻开下一卷"):state.stage===3?"● 录音并回送":"重新调查";
  }
}
$("submit").onclick=()=>{
  const answer=checkDossier(chapter,state);
  state.moves++;
  const messages={clock:"两个同步点的钟差对不上。寻找两轨同时记录的一次事件。",
    evidence:"这两段还不足以证明判断。各截取一段能直接回答问题的录音。",
    trim:"证据的入点或出点剪掉了关键声音。回听片段，把能证明判断的声音完整留下。",
    verdict:"剪出的证据成立，但判断与它们矛盾。再对照一次两轨的先后和内容。"};
  state.verified=answer==="verified";
  $("feedback").textContent=messages[answer]||"";
  saveCase();if(state.verified)showCase();
};
$("hint").onclick=()=>{if(!state.tip){state.tip=true;state.hints++;saveCase();renderBench();}};
$("advance").onclick=()=>{
  const stage=state.stage;
  $("feedback").textContent="";
  if(stage===4){state=newDossier();}
  else {
    state={...newDossier(stage+1),moves:state.moves,hints:state.hints};
    if(stage===3)$("feedback").textContent=awardRound(caseKey,state,chartSpec(caseKey).n);
  }
  saveCase();showCase();
  if(stage===3)listen("final",0,durations.final);
  $("chapterTitle").focus();$("chapterTitle").scrollIntoView({block:"nearest"});
};
$("chapterTitle").tabIndex=-1;
$("replay").onclick=()=>listen("final",0,durations.final);
$("modeRules").textContent="每卷有两轨录音。先用共同的声音校正时钟，再各剪下一段证据并提交判断。";
$("modeRules").nextElementSibling.textContent="选择片段即可查看文字，点试听播放原声。静音也可以完成整个案件。";
$("scoringRules").textContent="三卷全部查明并完成回录后结算，首通获得 25 经验。提交次数和调查提示会影响得分。";
$("scoringRules").nextElementSibling.hidden=true;
$("trial").textContent="在独立试玩窗口调查本案";$("trial").href=gameURL(caseKey,true);
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(state);};
function loadCase(){
  state=profile.sessions[caseKey]??newDossier();
  $("feedback").textContent="";showCase();
}
function afterImport(){
  if(chartSpec(profile.current)?.mode==="Knock")loadCase();
  else location.assign(gameURL(profile.current));
}
function refreshCase(){if(!sandbox){profile=loadProfile();stats=totals();loadCase();}}
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshCase();});
window.addEventListener("pageshow",e=>{if(e.persisted)refreshCase();});
window.addEventListener("pagehide",stopAudio);
new ResizeObserver(drawScope).observe($("wave"));
if(sandbox&&chartSpec(trialKey)&&trialKey!==caseKey)location.replace(gameURL(trialKey,true));
else {loadCase();saveCase();}
