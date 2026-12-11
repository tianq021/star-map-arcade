"use strict";

const echoChapters=[
  ["失联","第九任观测员，报到。主线只剩四个信标位。先把它们钉牢，再留一样东西给下一班。"],
  ["盲区","隔着观察窗，你看见上一站的信标还亮着。终端吐出一行字：“收到。你还会来吗？”"],
  ["越权","第八任留下的日志摊在桌上。那个总少写一横的“线”字，和你的笔迹一模一样。"],
  ["反证","星图多了一笔你没有签过的修订。把上一站的遗留物换一次，看看写字的人会不会跟着改口。"],
  ["回响","你翻到交班簿的扉页。八个人名是同一只手写的。窗那边的人，在等第九次交班。"]
];
const echoRelics={lamp:"灯",door:"门",word:"字"};
const echoEndings={
  cut:["切断","你把两个时刻里的字叠在一起，找到了拔去时间线的接点。天亮时，桌上只有一张空白星图。"],
  watch:["接替","你坐进玻璃另一侧的椅子。第一盏灯亮了。你低头写下观测记录：“第九任已在场。”"],
  stay:["回响","你认出了玻璃里的自己。对方挪开一把椅子。这次你们一起看着下一道光穿过站台。"]
};
function freshEcho(seen=[]){
  return {phase:"hub",traces:[],cells:[],history:[],roundMoves:0,undos:0,moves:0,hints:0,
    causal:2,paradox:0,credits:0,locked:false,revisedFourth:false,interference:"",ending:null,seen:[...seen]};
}
function echoSeed(traces,paradox){
  const data=traces.map(t=>[t.relic,t.placements,t.woven,t.paradox]);
  let hash=2166136261;
  for(const letter of JSON.stringify([data,paradox])){
    hash=Math.imul(hash^letter.charCodeAt(0),16777619);
  }
  return hash>>>0;
}
function echoNear(a,b,n){
  return Math.abs(a%n-b%n)<=1 && Math.abs(Math.floor(a/n)-Math.floor(b/n))<=1;
}
function echoQuotas(n,stars){
  const rows=Array(n).fill(0),cols=Array(n).fill(0);
  for(const cell of stars){rows[Math.floor(cell/n)]++;cols[cell%n]++;}
  return {rows,cols};
}
// Each row is a bit mask. Stop at the second completion when checking uniqueness.
function countEchoSolutions(board){
  const {n,rows,cols,fixed,blocked}=board;
  const choices=rows.map((quota,r)=>{
    let pins=0,voids=0;
    for(let c=0;c<n;c++){
      const cell=r*n+c;
      if(fixed.includes(cell))pins|=1<<c;
      if(blocked.has(cell))voids|=1<<c;
    }
    const masks=[];
    for(let mask=0;mask<1<<n;mask++){
      if((mask&pins)!==pins||(mask&voids)||(mask&(mask<<1)))continue;
      let bits=mask,used=0;
      while(bits){bits&=bits-1;used++;}
      if(used===quota)masks.push(mask);
    }
    return masks;
  });
  const left=cols.slice();
  function visit(row,above){
    if(row===n)return Number(left.every(x=>x===0));
    const forbidden=above|(above<<1)|(above>>1);
    let total=0;
    for(const mask of choices[row]){
      if(mask&forbidden)continue;
      let feasible=true;
      for(let c=0;c<n;c++){
        left[c]-=(mask>>c)&1;
        if(left[c]<0||left[c]>n-row-1)feasible=false;
      }
      if(feasible)total+=visit(row+1,mask);
      for(let c=0;c<n;c++)left[c]+=(mask>>c)&1;
      if(total>=2)return 2;
    }
    return total;
  }
  return visit(0,0);
}
function makeEchoBoard(traces,paradox){
  const n=4+traces.length,seed=echoSeed(traces,paradox),rng=random(seed);
  const cells=shuffled(Array.from({length:n*n},(_,i)=>i),rng),fixed=[];
  const past=n===8?traces.slice().reverse():traces.slice(-1);
  for(const trace of past){
    const oldN=trace.placements.length;
    const projected=trace.placements.map(cell=>{
      const scale=v=>Math.round(v*(n-1)/(oldN-1));
      return scale(Math.floor(cell/oldN))*n+scale(cell%oldN);
    });
    const limit=fixed.length+(trace===traces.at(-1)&&trace.relic==="lamp"?2:1);
    for(const cell of shuffled(projected,rng)){
      if(fixed.length===limit)break;
      if(fixed.every(other=>!echoNear(cell,other,n)))fixed.push(cell);
    }
  }
  const stars=fixed.slice();
  function fill(start){
    if(stars.length===n)return true;
    for(let i=start;i<=cells.length-(n-stars.length);i++){
      if(stars.some(a=>echoNear(a,cells[i],n)))continue;
      stars.push(cells[i]);
      if(fill(i+1))return true;
      stars.pop();
    }
    return false;
  }
  if(!fill(0))throw new Error("时间线缺少可用的信标位置");
  let twist=null;
  if(paradox>=60){
    // Move a movable star between rows before deriving clues; the announced change stays solvable.
    for(const old of stars.slice(fixed.length)){
      const row=Math.floor(old/n),others=stars.filter(i=>i!==old);
      const replacement=cells.find(cell=>Math.floor(cell/n)!==row && others.every(a=>!echoNear(a,cell,n)));
      if(replacement===undefined)continue;
      const target=Math.floor(replacement/n),before=stars.filter(i=>Math.floor(i/n)===target).length;
      stars[stars.indexOf(old)]=replacement;twist={row:target,before,after:before+1};break;
    }
  }
  stars.sort((a,b)=>a-b);
  const blocked=new Set(cells.filter(i=>!stars.includes(i)));
  const board={n,seed,stars,fixed,blocked,...echoQuotas(n,stars),twist};
  for(const cell of cells){
    if(!blocked.delete(cell))continue;
    if(countEchoSolutions(board)!==1)blocked.add(cell);
  }
  return board;
}
function echoSolved(board,cells){
  return cells.length+board.fixed.length===board.n && cells.every(i=>board.stars.includes(i)&&!board.fixed.includes(i))&&
    new Set(cells).size===cells.length;
}
function raiseEchoParadox(s,amount){
  const old=s.paradox;s.paradox=Math.min(100,old+amount);
  if(old<90&&s.paradox>=90&&s.traces.length){
    const trace=s.traces[0],before=trace.relic;
    trace.relic={lamp:"door",door:"word",word:"lamp"}[before];
    s.interference="越权回放：第一章的"+echoRelics[before]+"被观测者换成了"+echoRelics[trace.relic]+"。";
  }
  if(old<100&&s.paradox===100)s.locked=true;
}
function reviseEcho(s,relic){
  const trace=s.traces.at(-1);
  if(s.phase!=="hub"||!trace||!Object.hasOwn(echoRelics,relic)||trace.relic===relic)return false;
  const required=s.traces.length===3&&!s.revisedFourth;
  if(s.locked || (!required && !s.credits && s.causal<8))return false;
  if(!required){if(s.credits)s.credits--;else s.causal-=8;}
  trace.relic=relic;
  raiseEchoParadox(s,3);
  if(required)s.revisedFourth=true;
  return true;
}
function sealEcho(s,board,relic,woven){
  if(s.phase!=="relic"||!Object.hasOwn(echoRelics,relic)||!echoSolved(board,s.cells))return;
  s.causal+=Math.max(2,10-s.roundMoves+(s.undos===0?2:0));
  if(relic==="door")s.credits++;
  s.traces.push({relic,placements:[...board.fixed,...s.cells],woven,paradox:s.paradox});
  s.locked=false;
  if(woven)raiseEchoParadox(s,5*board.n);
  s.traces.at(-1).paradox=s.paradox;
  s.phase="replay";s.cells=[];s.history=[];s.roundMoves=0;s.undos=0;
}
function echoEnding(s){
  if(s.paradox>=70)return "stay";
  if(s.paradox<30&&s.traces.filter(t=>t.relic==="word").length>=2)return "cut";
  return "watch";
}
