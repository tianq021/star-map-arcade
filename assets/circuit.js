"use strict";
function rotate(mask,steps){
  const k=(steps%4+4)%4;
  return ((mask<<k)|(mask>>(4-k)))&15;
}
function makeMap(level){
  const {n,seed,twists}=level,rng=random(seed),size=n*n;
  const source=Math.floor((n-1)/2)*n+Math.floor(n/2),masks=Array(size).fill(0),seen=new Set([source]),front=[];
  const regions=level.regions||1,vertical=(seed&1)===0;
  const area=i=>Math.floor((vertical?i%n:Math.floor(i/n))*regions/n);
  const cells=Array.from({length:size},(_,i)=>i),gates=[],jump=new Map(),locks=new Set();
  function edges(from){
    for(let d=0;d<4;d++){
      const to=neighbor(from,d,n);
      if(to>=0&&!seen.has(to)&&area(from)===area(to))front.push([from,d,to]);
    }
  }
  function grow(root){
    seen.add(root);edges(root);
    while(front.length){
      const at=Math.floor(rng()*front.length);
      const [from,d,to]=front.splice(at,1)[0];
      if(seen.has(to))continue;
      masks[from]|=1<<d;masks[to]|=1<<((d+2)%4);seen.add(to);edges(to);
    }
  }
  grow(source);
  for(const i of cells)if(!seen.has(i))grow(i);
  for(let band=0;band<regions-1;band++){
    const free=cells.filter(i=>i!==source&&!jump.has(i));
    const pairs=[];
    for(const a of free.filter(i=>area(i)===band)){
      for(const b of free.filter(i=>area(i)===band+1)){
        const dist=Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n));
        if(dist>=n-1)pairs.push([a,b]);
      }
    }
    const pair=pairs[Math.floor(rng()*pairs.length)];
    gates.push(pair);jump.set(pair[0],pair[1]);jump.set(pair[1],pair[0]);
  }
  const movable=cells.filter(i=>masks[i]!==15);
  if(level.locks){
    const pool=movable.filter(i=>i!==source&&!jump.has(i));
    while(locks.size<level.locks&&pool.length)locks.add(pool.splice(Math.floor(rng()*pool.length),1)[0]);
  }
  const candidates=movable.filter(i=>!locks.has(i));
  const initial=Array(size).fill(0);
  for(let j=0;j<twists&&candidates.length;j++){
    const [i]=candidates.splice(Math.floor(rng()*candidates.length),1);
    const choices=[1,2,3].filter(k=>rotate(masks[i],k)!==masks[i]);
    initial[i]=n===3?3:choices[Math.floor(rng()*choices.length)];
  }
  return {n,source,masks,initial,gates,jump,locks};
}
const classics=levels.map(makeMap);
function trace(map,turns){
  const actual=map.masks.map((m,i)=>rotate(m,turns[i])),lit=new Set([map.source]),queue=[map.source];
  const depth=Array(actual.length).fill(-1);depth[map.source]=0;
  for(let head=0;head<queue.length;head++){
    const i=queue[head];
    const peer=map.jump.get(i);
    if(peer!==undefined&&!lit.has(peer)){lit.add(peer);depth[peer]=depth[i]+1;queue.push(peer);}
    for(let d=0;d<4;d++){
      const j=neighbor(i,d,map.n);
      if(j>=0&&!lit.has(j)&&(actual[i]&(1<<d))&&(actual[j]&(1<<((d+2)%4)))){
        lit.add(j);depth[j]=depth[i]+1;queue.push(j);
      }
    }
  }
  return {actual,lit,depth,won:lit.size===actual.length};
}

puzzles.Circuit={
  generate:s=>s.index===undefined?makeMap(s):classics[s.index],
  read:trace,
  hint(map,view){
    const wrong=view.actual.map((v,i)=>v!==map.masks[i]?i:-1).filter(i=>i>=0);
    return wrong.find(i=>view.lit.has(i))??wrong[0]??-1;
  }
};
