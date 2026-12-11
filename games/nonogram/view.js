"use strict";
const gridView={
  guide:()=>"数字表示每行或每列的连续填色段长，相邻两段至少隔一格。点击填色，右键或切换工具画叉。",
  success:"图案已完成。",
  metricLabel:"已填色",
  hintVerb:i=>map.target[i]?"填上":"清空",
  diagnostics:()=>({rowClues:map.rows,columnClues:map.cols,marks:view.marks}),
  buildTile(tile,i){
    tile.append(span("inkmark"));
  },
  drawTile(tile,i,prev,action){
    const val=view.marks[i];tile.classList.toggle("painted",val===1);tile.classList.toggle("crossed",val===2);
    if(prev&&prev.marks[i]!==val&&val!==0)animate(tile.firstChild,[{transform:"scale(.12) rotate(-9deg)",opacity:.2},{transform:"scale(1.08)",offset:.72},{transform:"scale(1)",opacity:1}],{duration:280,easing:"ease-out"});
    return "，"+["空白","已填色","已画叉"][val];
  },
  meter(prev){
    for(const [id,col] of [["rowClues",false],["colClues",true]]){
      const expected=col?map.cols:map.rows;
      lineClues(view.marks,map.n,col,1).forEach((c,i)=>{
        const clue=$(id).children[i],ok=c.join(",")===expected[i].join(",");
        if(prev&&ok&&!clue.classList.contains("satisfied"))animate(clue,[{opacity:.3},{opacity:1}],{duration:340});
        clue.classList.toggle("satisfied",ok);
      });
    }
    const value=view.marks.filter(v=>v===1).length;
    return {value,max:map.target.filter(Boolean).length,display:value+" 格"};
  }
};
