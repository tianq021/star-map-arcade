"use strict";

function starPlacement(n, rng) {
  const order = Array.from({length:n}, () => shuffled(Array.from({length:n}, (_,i)=>i),rng));
  const path = [];
  function visit(row, used) {
    if (row === n) return true;
    for (const col of order[row]) {
      if ((used & (1 << col)) || (row && Math.abs(path[row-1]%n-col)<=1)) continue;
      path.push(row*n+col);
      if (visit(row+1,used | (1<<col))) return true;
      path.pop();
    }
    return false;
  }
  if (!visit(0,0)) throw new Error("无法生成星阵");
  return path;
}

function starRegions(n, stars, rng) {
  const regions=Array(n*n).fill(-1), frontier=[];
  function claim(cell,region) {
    regions[cell]=region;
    for (let d=0;d<4;d++) {
      const next=neighbor(cell,d,n);
      if (next>=0 && regions[next]<0) frontier.push([next,region]);
    }
  }
  stars.forEach(claim);
  while (frontier.length) {
    const i=Math.floor(rng()*frontier.length), entry=frontier[i];
    frontier[i]=frontier.at(-1); frontier.pop();
    if (regions[entry[0]]<0) claim(...entry);
  }
  return regions;
}

// Find a second solution; a differing row supplies a clue that rules it out.
function alternateStars(n, regions, stars, fixed) {
  const path=[];
  function visit(row,columns,usedRegions,different) {
    if (row===n) return different;
    for (let col=0;col<n;col++) {
      const cell=row*n+col, bit=1<<regions[cell];
      if ((fixed[row] && cell!==stars[row]) || (columns&(1<<col)) || (usedRegions&bit)) continue;
      if (row && Math.abs(path[row-1]%n-col)<=1) continue;
      path[row]=cell;
      if (visit(row+1,columns|(1<<col),usedRegions|bit,different||cell!==stars[row])) return true;
    }
    return false;
  }
  return visit(0,0,0,false) ? path : null;
}

function makeStars(spec) {
  const {n}=spec, rng=random(spec.seed), stars=starPlacement(n,rng);
  let best;
  for (let attempt=0;attempt<8;attempt++) {
    const regions=starRegions(n,stars,rng), fixed=Array(n).fill(false);
    let other;
    while ((other=alternateStars(n,regions,stars,fixed))) {
      const row=shuffled(stars.map((_,i)=>i).filter(i=>stars[i]!==other[i]),rng)[0];
      fixed[row]=true;
    }
    const given=fixed.filter(Boolean).length;
    if (!best || given<best.given) {
      const initial=Array(n*n).fill(0);
      stars.forEach((cell,row)=>{ if (fixed[row]) initial[cell]=1; });
      best={n,stars,regions,initial,given};
    }
    if (!given) break;
  }
  return best;
}

function inspectStars(board,turns) {
  const {n,regions}=board, row=Array(n).fill(0), col=Array(n).fill(0), region=Array(n).fill(0);
  const stars=[],conflicts=new Set();
  turns.forEach((v,i)=>{
    if (v!==1) return;
    stars.push(i); row[Math.floor(i/n)]++; col[i%n]++; region[regions[i]]++;
  });
  for (const i of stars) {
    if (row[Math.floor(i/n)]>1 || col[i%n]>1 || region[regions[i]]>1) conflicts.add(i);
    for (const j of stars) {
      if (i!==j && Math.abs(Math.floor(i/n)-Math.floor(j/n))<=1 && Math.abs(i%n-j%n)<=1) conflicts.add(i);
    }
  }
  const won=stars.length===n&&!conflicts.size;
  return {won,conflicts,count:stars.length+" / "+n,ratio:Math.min(1,stars.length/n),
    status:conflicts.size?"红框中的星相邻，或占用了同一行、列、星区。":"已满足 "+region.filter(v=>v===1).length+" / "+n+" 个星区"};
}
