"use strict";

function makeAkari(spec) {
  const {n}=spec,rng=random(spec.seed),size=n*n;
  const cells=shuffled(Array.from({length:size},(_,i)=>i),rng);
  const walls=Array(size).fill(false);
  for (const i of cells.slice(0,Math.round(size*(0.22+rng()*0.08)))) walls[i]=true;
  const floor=cells.filter(i=>!walls[i]);
  const sight=Array.from({length:size},()=>[]),adjacent=Array.from({length:size},()=>[]);
  for (let i=0;i<size;i++) {
    for (let d=0;d<4;d++) {
      let j=neighbor(i,d,n);
      if (j>=0 && !walls[j]) adjacent[i].push(j);
      if (walls[i]) continue;
      while (j>=0 && !walls[j]) { sight[i].push(j); j=neighbor(j,d,n); }
    }
  }
  const bulbs=Array(size).fill(0);
  for (const i of floor) if (!sight[i].some(j=>bulbs[j])) bulbs[i]=1;
  const clues=Array(size).fill(-1), wallIds=cells.filter(i=>walls[i]);
  for (const [k,i] of wallIds.entries()) {
    if (k===0||rng()<0.95-0.12*spec.sector) clues[i]=adjacent[i].reduce((sum,j)=>sum+bulbs[j],0);
  }
  return {n,walls,clues,floor,bulbs,sight,adjacent,initial:Array(size).fill(0)};
}

function inspectAkari(m,turns) {
  const lit=new Set(),conflicts=new Set(),wrongWalls=new Set();
  for (const i of m.floor) if (turns[i]===1) {
    lit.add(i);
    for (const j of m.sight[i]) {
      lit.add(j);
      if (turns[j]===1) { conflicts.add(i); conflicts.add(j); }
    }
  }
  for (let i=0;i<m.clues.length;i++) if (m.clues[i]>=0) {
    const count=m.adjacent[i].filter(j=>turns[j]===1).length;
    if (count!==m.clues[i]) wrongWalls.add(i);
  }
  return {won:lit.size===m.floor.length&&!conflicts.size&&!wrongWalls.size,lit,conflicts,wrongWalls,
    count:lit.size+" / "+m.floor.length,ratio:lit.size/m.floor.length,
    status:conflicts.size?"红框中的灯正互相照射。":wrongWalls.size?"还有 "+wrongWalls.size+" 面数字墙未满足。":"数字墙条件已满足"};
}

// Solve with the player's lamps fixed. Each visibility segment allows at most one lamp,
// and at least one lamp must illuminate each floor cell.
function akariCompletion(m,turns) {
  const constraints=[];
  for (const i of m.floor) {
    constraints.push({cells:[i,...m.sight[i]],min:1,max:Infinity});
    for (const [before,after] of [[3,1],[0,2]]) {
      const prev=neighbor(i,before,m.n);
      if (prev>=0&&!m.walls[prev]) continue;
      const segment=[i];
      for (let j=neighbor(i,after,m.n);j>=0&&!m.walls[j];j=neighbor(j,after,m.n)) segment.push(j);
      if (segment.length>1) constraints.push({cells:segment,min:0,max:1});
    }
  }
  m.clues.forEach((v,i)=>{if (v>=0) constraints.push({cells:m.adjacent[i],min:v,max:v});});
  let budget=5000;
  function solve(values) {
    if (--budget<0) return null;
    let changed;
    do {
      changed=false;
      for (const {cells,min,max} of constraints) {
        let on=0;const undecided=[];
        for (const i of cells) { if (values[i]===1) on++; else if (values[i]<0) undecided.push(i); }
        if (on>max||on+undecided.length<min) return null;
        if (!undecided.length || (on!==max && on+undecided.length!==min)) continue;
        for (const i of undecided) values[i]=on===max?0:1;
        changed=true;
      }
    } while (changed);
    const next=m.floor.find(i=>values[i]<0);
    if (next===undefined) return values;
    for (const v of [m.bulbs[next],1-m.bulbs[next]]) {
      const branch=values.slice();branch[next]=v;
      const found=solve(branch);if (found) return found;
    }
    return null;
  }
  return solve(turns.map((v,i)=>m.walls[i]?0:v===1?1:-1));
}
function akariHint(m,turns) {
  const extra=m.floor.find(i=>turns[i]===1&&!m.bulbs[i]);
  const answer=extra===undefined?m.bulbs:akariCompletion(m,turns);
  if (!answer) return {cell:extra,text:"可先取回这盏灯，再接回参考解。"};
  return {cell:m.floor.find(i=>answer[i]===1&&turns[i]!==1),text:"在这里放灯可以继续完成棋盘。"};
}
