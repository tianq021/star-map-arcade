"use strict";

function isWitnessKey(key){return chartSpec(key)?.mode==="Witness";}
const requestedKey=sandbox?trialKey:routeParam("chart");
let witnessKey=isWitnessKey(requestedKey)?requestedKey:lastChart("Witness");
const witnessInks=["#586c78","#805b57","#486a60","#6b5a70"];
const tierRules=["单轮排序 · 核对相邻和先后","复合口供 · 判断整句话的真假","两轮排序 · 只有相邻的两位互换"];
function currentBook(){return witnessBooks[chartSpec(witnessKey).tier];}
let inquiry;
function paintFile(index){
  const c=$("vignette").getContext("2d");if(!c)return;
  const w=296,h=128;
  const colors=[["#8ea7a3","#e1b88d"],["#c88e78","#e2c69b"],["#9ca7a1","#ded0a0"],["#a5a099","#e1bd99"]][index];
  c.fillStyle=colors[0];c.fillRect(0,0,w,h);
  const dark="#364850",light="#e8d3aa",accent="#aa6456";
  function poly(points,color){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();}
  function stroke(points,color,size=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=size;c.stroke();}
  function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function rect(x,y,b,a,color){c.fillStyle=color;c.fillRect(x,y,b,a);}
  if(index===0){
    circle(223,40,23,colors[1]);
    poly([[0,62],[46,55],[78,58],[123,46],[170,55],[204,49],[296,58],[296,72],[0,72]],"#718a88");
    rect(0,70,296,58,"#768d8d");
    for(let j=0;j<32;j++){const x=j*59%282,y=77+(j*17)%44;stroke([[x,y],[x+14+j%9,y]],"#adb8a4",1);}
    poly([[63,74],[186,74],[172,87],[79,87]],dark);rect(86,57,73,17,light);rect(98,49,45,9,dark);
    for(let i=0;i<6;i++)rect(92+i*11,61,6,7,"#5a7173");rect(145,43,5,15,dark);poly([[150,44],[164,47],[150,49]],accent);
    stroke([[2,94],[56,88]],dark,5);for(const x of [11,46])rect(x,84,4,25,dark);
  }else if(index===1){
    rect(0,0,296,96,"#666a69");rect(27,12,242,69,"#c9ab86");rect(40,18,216,57,"#dcc69d");
    for(let i=0;i<4;i++){
      const x=63+i*51;poly([[x,72],[x+21,72],[x+22,94],[x-2,94]],dark);
      rect(x-2,91,26,5,"#894f48");rect(x,96,3,8,dark);rect(x+18,96,3,8,dark);
    }
    for(const flip of [false,true]){c.save();if(flip){c.translate(296,0);c.scale(-1,1);}
      poly([[0,0],[79,0],[57,20],[33,40],[25,61],[33,90],[0,90]],"#954e4d");
      for(let j=0;j<4;j++)stroke([[9+j*14,0],[10+j*5,51],[5+j*6,86]],"#713e42");c.restore();}
    rect(0,105,296,4,dark);
  }else if(index===2){
    rect(36,17,224,95,dark);rect(44,24,208,81,"#cbbd98");rect(54,32,188,46,"#697b76");
    for(const x of [96,199]){circle(x,54,19,light);circle(x,54,12,"#526567");circle(x,54,4,"#c3ad89");
      for(let i=0;i<5;i++){const a=i*2*Math.PI/5;circle(x+9*Math.cos(a),54+9*Math.sin(a),2.7,light);}}
    stroke([[96,74],[199,74]],dark,2);poly([[86,103],[96,85],[199,85],[210,103]],"#9c8f76");
    for(const x of [52,243])for(const y of [29,99])circle(x,y,2,dark);
  }else{
    c.save();c.translate(149,64);c.rotate(-.12);rect(-167,-36,334,72,dark);
    for(let i=0;i<26;i++)for(const y of [-31,25])rect(-160+i*13,y,7,5,"#c4c2a5");
    for(let i=0;i<4;i++){const x=-138+i*72;rect(x,-21,61,42,"#b39a81");circle(x+16+i*5,-6,7,"#d5bd95");
      poly([[x,17],[x+25,-3-i*2],[x+33,6],[x+46,-1],[x+61,12],[x+61,20],[x,20]],"#69746a");}
    c.restore();
  }
  for(let y=2;y<h;y+=3)for(let x=(y%2)*2;x<w;x+=4){c.fillStyle="#27354013";c.fillRect(x,y,1,1);}
}
function saveInquiry(){
  profile.current=witnessKey;profile.last.Witness=witnessKey;profile.sessions[witnessKey]=inquiry;saveRound(witnessKey,inquiry);
}
function completeReason(file){
  const answer=witnessModels(file)[0];
  $("verdict").textContent="说谎的是 "+witnessLabels[answer.liar];
  $("reason").textContent=file.deduction;
  const direction=file.axis==="space"?"从左到右":"从先到后";
  const sequence=order=>order.map(i=>witnessLabels[i]).join(" → ");
  $("order").textContent=answer.after?
    "第一轮（"+direction+"）　"+sequence(answer.order)+"\n第二轮（"+direction+"）　"+sequence(answer.after):
    direction+"　"+sequence(answer.order);
  const final=inquiry.round===currentBook().length-1;
  $("reward").textContent=final?chartSpec(witnessKey).name+"四案已破 · 本轮 "+score(inquiry,5)+" 分":"";
  $("nextCase").textContent=final?"重玩此难度":"下一案 →";
}
function element(tag,cls,content){
  const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=content;return el;
}
function renderHearing(){
  const book=currentBook(),file=book[inquiry.round],solved=inquiry.phase==="solved";
  $("fileNo").textContent=chartSpec(witnessKey).name+"　·　第 "+(inquiry.round+1)+" / "+book.length+" 案　·　"+file.scene;
  $("tierRule").textContent=tierRules[chartSpec(witnessKey).tier];
  for(const btn of $("tiers").children)btn.setAttribute("aria-pressed",String(btn.dataset.key===witnessKey));
  $("trial").href=gameURL(witnessKey,true);
  $("question").textContent=solved?"证人笔录":"谁在说谎？";$("instruction").textContent=solved?"已完成指认":"点选一个人作出指认";
  $("caseName").textContent=file.title;$("premise").textContent=file.intro+" 四人各占一位，只有一句假话。";
  paintFile(inquiry.round);
  const liar=solved?witnessModels(file)[0].liar:-1;
  $("statements").replaceChildren(...file.roles.map((role,i)=>{
    const excluded=inquiry.misses.includes(i),b=element("button","speaker");b.type="button";
    b.style.setProperty("--voice",witnessInks[i]);b.disabled=solved||excluded;
    const who=element("span","person");
    const status=solved?(i===liar?"说谎者":"属实"):excluded?"已排除":"";
    who.append(element("span","initial personName",witnessLabels[i]),element("span","personRole",role),element("span","mark",status));
    b.classList.toggle("liar",i===liar);b.classList.toggle("eliminated",excluded);
    b.append(who,element("span","words","“"+witnessSentence(file,file.claims[i],i)+"”"));
    b.onclick=()=>chooseWitness(i);return b;
  }));
  $("records").replaceChildren(...file.records.map(([title,fact],i)=>{
    const card=element("div","record"),copy=element("div");
    copy.append(element("h3","",title),element("p","",witnessSentence(file,fact)));
    card.append(element("span","recordNum",String(i+1).padStart(2,"0")),copy);return card;
  }));
  $("solution").hidden=!solved;if(solved)completeReason(file);
  const last=inquiry.misses.at(-1);
  $("feedback").textContent=!solved&&last!==undefined?witnessLabels[last]+" 的口供属实，已排除。再看看其余人的口供。":"";
}
function chooseWitness(id){
  if(inquiry.phase!=="open"||inquiry.misses.includes(id))return;
  const book=currentBook();
  accuseWitness(inquiry,id,book[inquiry.round]);
  const solved=inquiry.phase==="solved",final=solved&&inquiry.round===book.length-1;
  const reward=final?awardRound(witnessKey,inquiry,5):"";
  saveInquiry();renderHearing();
  if(reward)$("reward").textContent="四案已破 · "+reward;
  if(solved)$("verdict").focus();
  else $("statements").querySelector("button:enabled")?.focus({preventScroll:true});
}
$("nextCase").onclick=()=>{
  if(inquiry.phase!=="solved")return;
  if(inquiry.round===currentBook().length-1)inquiry=newInvestigation();
  else{inquiry.round++;inquiry.phase="open";inquiry.misses=[];}
  saveInquiry();renderHearing();$("caseName").focus();
};
function loadHearing(){inquiry=profile.sessions[witnessKey]??newInvestigation();renderHearing();}
function setWitnessKey(key){
  witnessKey=key;
  const hash=new URL(gameURL(key,sandbox)).hash;
  if(location.hash!==hash){
    try{history.replaceState(null,"",hash);}catch{location.replace(hash);}
  }
  loadHearing();
}
for(const tier of witnessTiers){
  const btn=element("button","",tier.name);btn.type="button";btn.dataset.key=tier.key;
  btn.onclick=()=>{
    if(tier.key===witnessKey)return;
    if(!sandbox){profile=loadProfile();stats=totals();}
    setWitnessKey(tier.key);saveInquiry();
  };
  $("tiers").append(btn);
}
function afterImport(){if(isWitnessKey(profile.current))setWitnessKey(profile.current);else location.assign(gameURL(profile.current));}
window.addEventListener("hashchange",()=>{
  const trial=routeParam("sandbox");
  if((trial!==null)!==sandbox){location.reload();return;}
  const key=trial??routeParam("chart");
  if(isWitnessKey(key)&&key!==witnessKey){setWitnessKey(key);saveInquiry();}
});
function refreshHearing(){if(!sandbox){profile=loadProfile();stats=totals();loadHearing();}}
window.addEventListener("storage",e=>{if(e.key===storageKey)refreshHearing();});
window.addEventListener("pageshow",e=>{if(e.persisted)refreshHearing();});
$("modeRules").textContent="每案有 A、B、C、D 四位证人，其中只有一人的整句口供为假。现场记录均属实，直接点选说谎者。";
$("modeRules").nextElementSibling.textContent="经典核对先后与相邻。进阶的「而且」要求两项都真，「恰有一项属实」要求一真一假。专家给出两轮口供，第二轮只有相邻两位互换。";
$("scoringRules").textContent="三个难度可自由切换，进度与最高分分别保存。每档四案，全对 500 分，每次指错扣 5 分。每档首通获得 25 经验。";
$("scoringRules").nextElementSibling.hidden=true;$("trial").href=gameURL(witnessKey,true);$("trial").textContent="打开独立试玩窗口";
$("inspect").onclick=()=>{$("diag").hidden=false;$("diag").value=JSON.stringify(inquiry);};
if(sandbox&&chartSpec(trialKey)&&trialKey!==witnessKey)location.replace(gameURL(trialKey,true));
else{loadHearing();saveInquiry();}
