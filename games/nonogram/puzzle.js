"use strict";
function clues(mask,n){
  const runs=[];let length=0;
  for(let i=0;i<=n;i++){
    if(i<n&&(mask&(1<<i)))length++;
    else if(length){runs.push(length);length=0;}
  }
  return runs;
}
function lineMask(cells,n,line,col,marked){
  let mask=0;
  for(let i=0;i<n;i++)if(cells[col?i*n+line:line*n+i]===marked)mask|=1<<i;
  return mask;
}
function lineClues(cells,n,col,marked){
  return Array.from({length:n},(_,i)=>clues(lineMask(cells,n,i,col,marked),n));
}
function forced(rows,cols,n,domains){
  const lines=[...rows,...cols].map(c=>domains.get(c.join(",")));
  let changed;
  do{
    changed=false;
    for(let l=0;l<2*n;l++){
      let all=(1<<n)-1,any=0;
      for(const m of lines[l]){all&=m;any|=m;}
      for(let k=0;k<n;k++){
        const bit=1<<k;if((any^all)&bit)continue;
        const other=l<n?n+k:k,pos=1<<(l%n),on=Boolean(all&bit);
        const next=lines[other].filter(m=>Boolean(m&pos)===on);
        if(!next.length)return false;
        if(next.length!==lines[other].length){changed=true;lines[other]=next;}
      }
    }
  }while(changed);
  return lines.every(line=>line.length===1);
}

puzzles.Picture={
  generate(s){
    const n=s.n,size=n*n,rng=random(s.seed),pick=count=>Math.floor(rng()*count);
    const target=Array(size).fill(false),result={n,target,initial:Array(size).fill(0)};
    const domains=new Map();
    for(let m=0;m<1<<n;m++){
      const key=clues(m,n).join(",");if(!domains.has(key))domains.set(key,[]);domains.get(key).push(m);
    }
    function setClues(){result.rows=lineClues(target,n,false,true);result.cols=lineClues(target,n,true,true);}
    for(let attempt=0;attempt<32;attempt++){
      for(let i=0;i<size;i++)target[i]=pick(100)<52;
      const black=target.filter(Boolean).length;if(black<n||black>size-n)continue;
      setClues();if(forced(result.rows,result.cols,n,domains))return result;
    }
    for(let r=0;r<n;r++){const len=1+pick(n-1);for(let c=0;c<n;c++)target[r*n+c]=c<len;}
    setClues();return result;
  },
  // 两种解法都算过关：填满黑格（原规则），或把所有空格画叉——剩下的格子由排除法自动补色。
  read(map,turns){
    const marks=turns.slice(),target=map.target;
    const painted=marks.every((v,i)=>(v===1)===target[i]);
    const eliminated=target.every((t,i)=>t?marks[i]!==2:marks[i]===2);
    return {marks,won:painted||eliminated,eliminated};
  },
  hint:(map,view)=>view.marks.findIndex((v,i)=>(v===1)!==map.target[i])
};
