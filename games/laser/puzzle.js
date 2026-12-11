"use strict";

function laserPlan(n, bends, rng) {
  const direction=Math.floor(rng()*4), slot=Math.floor(rng()*n);
  const start=[(n-1)*n+slot,slot*n,slot,slot*n+n-1][direction];
  let budget=350;
  function extend(cells, directions, dir, left, blocked) {
    if (--budget<0) return null;
    const ahead=[];
    for (let j=neighbor(cells.at(-1),dir,n);j>=0&&j!==blocked&&!cells.includes(j);j=neighbor(j,dir,n)) ahead.push(j);
    for (const length of shuffled(ahead.map((_,i)=>i+1),rng)) {
      const path=cells.concat(ahead.slice(0,length)), steps=directions.concat(Array(length).fill(dir));
      if (!left) {
        if (path.length>=bends+4) return {cells:path,steps};
        continue;
      }
      for (const next of shuffled([(dir+1)%4,(dir+3)%4],rng)) {
        const backstop=left===bends?neighbor(path.at(-1),(next+2)%4,n):blocked;
        const plan=extend(path,steps,next,left-1,backstop);
        if (plan) return plan;
      }
    }
    return null;
  }
  const planned=extend([start],[],direction,bends,-1);
  if (planned) return planned;
  // A folded row path is a bounded fallback for every supported board size.
  const cells=[0],steps=[];
  for (let seg=0;seg<=bends;seg++) {
    const dir=seg%2?2:seg%4===0?1:3, length=seg%2?1:n-1;
    for (let k=0;k<length;k++) {cells.push(neighbor(cells.at(-1),dir,n));steps.push(dir);}
  }
  return {cells,steps};
}
function traceLaser(m,turns) {
  const beams=Array(m.n*m.n).fill(0),seen=new Set(),collected=new Set();
  let cell=m.source,dir=m.direction,stop="出口";
  while (!seen.has(cell*4+dir)) {
    seen.add(cell*4+dir); beams[cell]|=1<<dir;
    const next=neighbor(cell,dir,m.n);
    if (next<0) break;
    if (m.walls[next]) {stop="挡板";break;}
    beams[next]|=1<<((dir+2)%4);
    if (m.crystals.includes(next)) collected.add(next);
    if (next===m.target) {stop="接收器";break;}
    if (next===m.source) {stop="光源";break;}
    cell=next;
    if (m.mirrors[cell]) dir=dir^(turns[cell]?3:1);
    if (seen.has(cell*4+dir)) stop="回环";
  }
  const hit=stop==="接收器",won=hit&&collected.size===m.crystals.length;
  return {won,beams,collected,hit,count:collected.size+" / "+m.crystals.length,
    ratio:(collected.size+Number(hit))/(m.crystals.length+1),
    status:hit?(won?"接收器已点亮":"已抵达接收器，还有晶片未点亮。"):"光束停在"+stop+"。"};
}
function makeLaser(spec) {
  const {n}=spec,rng=random(spec.seed),size=n*n;
  const {cells,steps}=laserPlan(n,2+spec.sector,rng);
  const mirrors=Array(size).fill(false),walls=Array(size).fill(false),answer=Array(size).fill(0),bends=[];
  for (let k=1;k<steps.length;k++) if (steps[k]!==steps[k-1]) {
    const i=cells[k]; mirrors[i]=true; bends.push(i);
    answer[i]=(steps[k-1]^1)===steps[k]?0:1;
  }
  const crystalSlots=shuffled(cells.slice(1,-1).filter(i=>!mirrors[i]),rng);
  const crystals=crystalSlots.slice(0,Math.min(1+spec.sector,crystalSlots.length));
  const spare=shuffled(Array.from({length:size},(_,i)=>i).filter(i=>!cells.includes(i)),rng);
  // The wrong exit at the first bend leads directly to a blocker or the edge.
  const first=bends[0],at=cells.indexOf(first),backstop=neighbor(first,(steps[at]+2)%4,n);
  if (backstop>=0) walls[backstop]=true;
  let extras=0;
  for (const i of spare) {
    if (i===backstop) continue;
    if (extras<2+spec.sector*2) {mirrors[i]=true; answer[i]=rng()<0.5?0:1; extras++;}
    else if (rng()<0.35) walls[i]=true;
  }
  const m={n,source:cells[0],direction:steps[0],target:cells.at(-1),crystals,mirrors,walls,answer,bends,initial:[...answer]};
  for (const i of bends) if (rng()<0.68) m.initial[i]^=1;
  m.initial[first]=1-answer[first];
  const last=bends.at(-1);
  m.initial[last]=1-answer[last];
  return m;
}
