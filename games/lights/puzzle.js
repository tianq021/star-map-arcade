"use strict";
function flip(lamps,i,n){
  lamps[i]=!lamps[i];
  for(let d=0;d<4;d++){const j=neighbor(i,d,n);if(j>=0)lamps[j]=!lamps[j];}
}
// 从当前灯阵出发，求「全部熄灭」所需的按键（返回按下的格子编号，无解返回 null）。
function lightPresses(lamps,n){
  let best=null;
  for(let p=0;p<1<<n;p++){
    const a=lamps.slice(),press=[];
    for(let i=0;i<a.length;i++)if(i<n?Boolean(p&(1<<i)):a[i-n]){press.push(i);flip(a,i,n);}
    if(!a.some(Boolean)&&(!best||press.length<best.length))best=press;
  }
  return best;
}
// 全部熄灭、全部点亮都算过关，提示挑按键更少的一种。
function lightHint(lamps,n){
  const off=lightPresses(lamps,n);
  const on=lightPresses(lamps.map(v=>!v),n);
  const best=[off,on].filter(Boolean).sort((a,b)=>a.length-b.length)[0];
  return best?.[0]??-1;
}

puzzles.Lights={
  generate(s){
    const n=s.n,size=n*n,rng=random(s.seed),pick=count=>Math.floor(rng()*count);
    const target=Array(size).fill(false),result={n,target,initial:Array(size).fill(0)};
    const pool=Array.from({length:size},(_,i)=>i);
    for(let i=0;i<Math.max(3,Math.floor(size/3));i++)flip(target,pool.splice(pick(pool.length),1)[0],n);
    if(!target.some(Boolean))flip(target,0,n);
    // 开局就是全亮的话等于白送一局，退回一次。
    if(target.every(Boolean))flip(target,0,n);
    return result;
  },
  read(map,turns){
    const lamps=map.target.slice();
    turns.forEach((v,i)=>{if(v%2)flip(lamps,i,map.n);});
    const lit=lamps.filter(Boolean).length;
    const allOff=lit===0,allOn=lit===lamps.length;
    return {lamps,won:allOff||allOn,allOff,allOn,lit};
  },
  hint:(map,view)=>lightHint(view.lamps,map.n)
};
