"use strict";
const starColors=["#304954","#49415b","#4d4936","#344c43","#533d49","#33405a","#544236","#365053"];
const roundGame=placementGame({
  notes:true, generate:makeStars, inspect:inspectStars, editable:(m,i)=>!m.initial[i],
  guide:"每行、每列、每个字母星区各放一颗星。两颗星不能相邻，对角也算。带环的星是固定线索。",
  controls:"点格子放星或取回。用「标空」、右键或 X 标记排除的格子。方向键移动，回车操作。",
  success:"星位全部对齐。",
  buildCell(tile,m,i) {
    const region=m.regions[i];
    tile.style.backgroundColor=starColors[region];
    for (const [d,side] of ["Top","Right","Bottom","Left"].entries()) {
      const next=neighbor(i,d,m.n);
      if (next<0||m.regions[next]!==region) tile.style["border"+side+"Color"]="#b4c6d0";
    }
    const id=document.createElement("small"), mark=document.createElement("span");
    id.textContent=String.fromCharCode(65+region);
    tile.append(id,mark); tile.classList.toggle("given",Boolean(m.initial[i]));
  },
  paint(tile,m,turns,i,result) {
    tile.lastChild.textContent=["","★","×"][turns[i]];
    tile.classList.toggle("conflict",result.conflicts.has(i));
    return String.fromCharCode(65+m.regions[i])+" 星区，"+(m.initial[i]?"固定星":["空白","星","已排除"][turns[i]]);
  },
  suggest(m,turns) {
    const wrong=turns.findIndex((x,i)=>x===1&&!m.stars.includes(i));
    return wrong>=0?{cell:wrong,text:"取回这里的星。"}:{cell:m.stars.find(i=>turns[i]!==1),text:"这里可以放星。"};
  }
});
