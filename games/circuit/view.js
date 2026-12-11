"use strict";
const gridView={
  guide:roam=>roam?"相同字母的紫环是一对星门。接通一端，光就会从另一端继续前进。":"点击方格，顺时针旋转线路。让金色星核的光抵达每一颗星。",
  extraRules:" 带锁的格子方向固定。",
  success:"星图已点亮。",
  metricLabel:"已点亮",
  hintVerb:()=>"旋转",
  locked:i=>map.masks[i]===15||map.locks.has(i),
  diagnostics:()=>({connections:view.actual,powered:[...view.lit],source:map.source,gates:map.gates}),
  firstLitDepth(prev){
    let first=Infinity;
    if(prev)for(const i of view.lit)if(!prev.lit.has(i))first=Math.min(first,view.depth[i]);
    return first;
  },
  buildTile(tile,i){
    const arms=span("arms");for(let d=0;d<4;d++)if(map.masks[i]&(1<<d)){const arm=span("arm a"+d);arm.dataset.dir=d;arms.append(arm);}
    const star=span("star");tile.append(arms,star);
    if(map.jump.has(i)){star.classList.add("gate");star.textContent="AB"[map.gates.findIndex(pair=>pair.includes(i))];}
    if(map.locks.has(i))tile.append(span("pin"));
  },
  drawTile(tile,i,prev,action,earliest){
    const lit=view.lit.has(i);tile.classList.toggle("lit",lit);tile.classList.toggle("source",map.source===i);
    tile.firstChild.style.transform="rotate("+state.turns[i]*90+"deg)";
    tile.style.setProperty("--phase",((Math.max(0,view.depth[i])*.15)%2.4-2.4)+"s");
    for(const arm of tile.firstChild.children){
      const d=(Number(arm.dataset.dir)+state.turns[i])%4,j=neighbor(i,d,map.n);
      const flow=lit&&j>=0&&Boolean(view.actual[j]&(1<<((d+2)%4)));
      arm.classList.toggle("flow",flow);arm.classList.toggle("inward",flow&&view.depth[j]<view.depth[i]);
    }
    if(prev&&lit&&!prev.lit.has(i))ring(tile,"#aeffed",Math.min(480,(view.depth[i]-earliest)*60));
    if(action===i)ring(tile,"#f5c98a");
    return "，"+(i===map.source?"星核":lit?"已点亮":"未点亮")+(map.jump.has(i)?"，星门 "+tile.children[1].textContent:"")+(map.locks.has(i)?"，锁定":"")+"，线路朝"+directions.filter((_,d)=>view.actual[i]&(1<<d)).join("、");
  },
  meter(){
    const value=view.lit.size,max=map.n**2;
    return {value,max,display:value+" / "+max};
  }
};
