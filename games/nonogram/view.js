"use strict";
const gridView={
  guide:()=>"数字表示每行或每列的连续填色段长，相邻两段至少隔一格。点击填色，右键或切换工具画叉。把所有空格画叉也算过关，剩下的格子会自动补成图案。",
  get success(){return view.eliminated?"所有空格都画对了叉，剩下的格子已自动补成图案。":"图案已完成。";},
  metricLabel:"已填色",
  hintVerb:i=>map.target[i]?"填上":"清空",
  diagnostics:()=>({rowClues:map.rows,columnClues:map.cols,marks:view.marks}),
  buildTile(tile,i){
    tile.append(span("inkmark"));
  },
  drawTile(tile,i,prev,action){
    const val=view.marks[i],implied=Boolean(view.eliminated&&val===0&&map.target[i]);
    tile.classList.toggle("painted",val===1||implied);tile.classList.toggle("crossed",val===2);
    if((implied&&!prev?.eliminated)||(prev&&prev.marks[i]!==val&&val!==0))animate(tile.firstChild,[{transform:"scale(.12) rotate(-9deg)",opacity:.2},{transform:"scale(1.08)",offset:.72},{transform:"scale(1)",opacity:1}],{duration:280,easing:"ease-out"});
    return "，"+(implied?"排除后为填色":["空白","已填色","已画叉"][val]);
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
    const black=map.target.filter(Boolean).length;
    const value=view.eliminated?black:view.marks.filter(v=>v===1).length;
    return {value,max:black,display:value+" 格"};
  }
};
