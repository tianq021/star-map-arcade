"use strict";
document.body.insertAdjacentHTML("beforeend", `<dialog id="rules"><h2>玩法与存档</h2><p id="modeRules"></p><p>方向键移动，空格或回车操作。数织可按 X 画叉，也可在棋盘上方切换工具。</p>
<h3>得分与进阶</h3><p id="scoringRules">首通每格得 1 经验，每 40 经验升一级。每格保底 10 分，剩余步数预算每步奖 5 分，每次提示扣 10 奖励分。步数预算是格数的两倍。每张图只累计最高分，重玩可刷新纪录。</p>
<p>无尽漫游在 1、2、4、7 级开放四个星域。星域与图号相同，棋盘也相同。</p>
<h3>存档</h3><p id="serverBackupStatus" role="status" hidden></p><p>进度自动保存在这个浏览器。可导入旧网页版或桌面版导出的 JSON，换设备前可导出备份。</p>
<label class="motionField">动画<select id="motion"><option value="system">跟随系统</option><option value="on">开启</option><option value="off">关闭</option></select></label>
<div class="backups"><button class="quiet" id="exportSave">导出存档</button><button class="quiet" id="importSave">导入存档</button><input type="file" id="saveFile" accept=".json,application/json" hidden></div><small id="importResult" role="status"></small>
<details id="dev"><summary>本地调试</summary><p><a id="trial" target="_blank" rel="noopener" style="color:var(--aqua)">打开本局的全星域试玩窗口</a></p><button class="quiet" id="inspect">查看本局诊断</button><textarea id="diag" aria-label="本局诊断 JSON" readonly hidden></textarea></details>
<form method="dialog"><button class="quiet">知道了</button></form></dialog>`);
function applyMotion(){
  const choice=$("motion").value;
  document.documentElement.dataset.motion=(choice==="off"||(choice==="system"&&reduced.matches))?"off":"on";
  if(document.documentElement.dataset.motion==="off")document.getAnimations().forEach(a=>{if(!a.effect?.pseudoElement)a.cancel();});
}
try{const v=localStorage.getItem("star-route.motion");if(["on","off","system"].includes(v))$("motion").value=v;}catch{}
$("motion").onchange=()=>{applyMotion();try{localStorage.setItem("star-route.motion",$("motion").value);}catch{}};
reduced.addEventListener("change",applyMotion);applyMotion();
function animate(el,frames,opts){
  if(document.documentElement.dataset.motion==="off")return null;
  return el.animate(frames,opts);
}
$("help").onclick=()=>$("rules").showModal();
$("exportSave").onclick=()=>{
  const blob=new Blob([JSON.stringify(profile)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="星图游艺室-存档.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("importSave").onclick=()=>$("saveFile").click();
$("saveFile").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  try{
    const data=JSON.parse((await file.text()).replace(/^\uFEFF/,""));
    if(!checkProfile(data))throw new Error("文件格式或进度数据无效。");
    if(!confirm("用此存档替换当前浏览器中的星图进度和成绩？"))return;
    profile=data;profile.version=4;profile.last??={};profile.favorites??=[];stats=totals();writeProfile();afterImport();$("importResult").textContent="存档已载入。";
  }catch(err){$("importResult").textContent="导入失败。"+err.message;}
};

$("exportSave").disabled=sandbox;$("importSave").disabled=sandbox;
