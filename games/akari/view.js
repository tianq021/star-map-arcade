"use strict";
const roundGame=placementGame({
  notes:true,generate:makeAkari,inspect:inspectAkari,editable:(m,i)=>!m.walls[i],suggest:akariHint,
  guide:"放灯照亮所有白格。光沿横竖方向传播，遇墙停止。两盏灯不能互相照到；数字墙的上下左右必须恰好有指定盏灯。",
  controls:"点白格放灯或取回。可以用「标空」、右键或 X 排除位置。方向键移动，回车操作。",
  success:"整片灯庭都亮了。",
  buildCell(tile,m,i) { tile.classList.toggle("wall",m.walls[i]); },
  paint(tile,m,turns,i,r) {
    const wall=m.walls[i], clue=m.clues[i];
    tile.classList.toggle("litFloor",!wall&&r.lit.has(i));
    tile.classList.toggle("conflict",r.conflicts.has(i));
    tile.classList.toggle("met",clue>=0&&!r.wrongWalls.has(i));
    tile.textContent=wall?(clue>=0?String(clue):"■"):["","☀","×"][turns[i]];
    return wall?(clue>=0?clue+" 号墙":"墙"):turns[i]===1?"灯":(r.lit.has(i)?"已照亮":"未照亮")+(turns[i]===2?"，已标空":"");
  }
});
