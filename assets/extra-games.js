"use strict";
function makeCode(spec){
  const {width,colors}=codeRules(spec.n),rng=random(spec.seed);
  return {width,colors,secret:Array.from({length:width},()=>Math.floor(rng()*colors))};
}
function codeFeedback(secret,guess){
  const remaining=new Map(),misses=[];
  let exact=0,color=0;
  secret.forEach((symbol,i)=>{
    if(symbol===guess[i])exact++;
    else{
      remaining.set(symbol,(remaining.get(symbol)||0)+1);
      misses.push(guess[i]);
    }
  });
  for(const symbol of misses){
    const count=remaining.get(symbol)||0;
    if(count){color++;remaining.set(symbol,count-1);}
  }
  return {exact,color};
}

const arrowLabels=["↑","↗","→","↘","↓","↙","←","↖"];
const arrowSteps=[[-1,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1]];
function directionBetween(from,to,n){
  const dr=Math.floor(to/n)-Math.floor(from/n),dc=to%n-from%n;
  if(dr&&dc&&Math.abs(dr)!==Math.abs(dc))return -1;
  return arrowSteps.findIndex(([r,c])=>r===Math.sign(dr)&&c===Math.sign(dc));
}
function makeRoute(spec){
  const {n}=spec,size=n*n,rng=random(spec.seed);
  const path=Array.from({length:size},(_,i)=>Math.floor(i/n)%2?i+n-1-2*(i%n):i);
  // Reverse a slice only when both new joins still lie on compass lines.
  for(let t=0;t<16*size;t++){
    const a=Math.floor(rng()*(size-1)),b=a+1+Math.floor(rng()*(size-a-1));
    if(a>0&&directionBetween(path[a-1],path[b],n)<0)continue;
    if(b<size-1&&directionBetween(path[a],path[b+1],n)<0)continue;
    path.splice(a,b-a+1,...path.slice(a,b+1).reverse());
  }
  const anchors=Array(size).fill(0),arrows=Array(size).fill(-1),rays=Array.from({length:size},()=>[]);
  for(let i=0;i<size-1;i++){
    const from=path[i],dir=directionBetween(from,path[i+1],n);
    arrows[from]=dir;
    const [dr,dc]=arrowSteps[dir];
    for(let r=Math.floor(from/n)+dr,c=from%n+dc;r>=0&&r<n&&c>=0&&c<n;r+=dr,c+=dc)rays[from].push(r*n+c);
  }
  for(let step=0;step<size;step+=3+Math.floor(rng()*(spec.sector+2)))anchors[path[step]]=step+1;
  anchors[path[size-1]]=size;
  return {n,path,anchors,arrows,rays};
}
function routeOptions(map,path){
  const rank=path.length+1;
  const required=map.anchors.indexOf(rank);
  return map.rays[path[path.length-1]].filter(i=>!path.includes(i)&&(!map.anchors[i]||map.anchors[i]===rank)&&
    (required<0||i===required));
}
function validRoutePrefix(map,path){
  return path[0]===map.path[0]&&path.every((cell,i)=>i===0||routeOptions(map,path.slice(0,i)).includes(cell));
}
function routeHint(map,path){
  const split=path.findIndex((cell,i)=>map.path[i]!==cell);
  if(split<0)return {cell:map.path[path.length]};
  // An alternate route can also win. Search from the player's prefix before suggesting a rewind.
  let budget=6500;
  function canFinish(prefix){
    if(prefix.length===map.path.length)return true;
    if(--budget<0)return false;
    return routeOptions(map,prefix).some(cell=>canFinish([...prefix,cell]));
  }
  for(const cell of routeOptions(map,path)){
    if(canFinish([...path,cell]))return {cell};
  }
  return {rewind:split};
}
