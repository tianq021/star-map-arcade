"use strict";
const roundGame=placementGame({
  notes:false,generate:makeLaser,inspect:traceLaser,editable:(m,i)=>m.mirrors[i],
  guide:"点击斜镜切换反射方向。让光束穿过全部菱形晶片，再射入圆形接收器。实心挡板会截断光束。",
  controls:"点击镜面或用 Tab、方向键选镜，回车旋转。再次点击可以转回原方向。",
  success:"晶片与接收器已全部点亮。",
  buildCell(tile,m,i) {
    for (let d=0;d<4;d++) {
      const ray=document.createElement("i");ray.className="beam beam"+d;tile.append(ray);
    }
    const symbol=document.createElement("span");tile.append(symbol);
    if (m.mirrors[i]) tile.classList.add("mirror");
    if (m.walls[i]) tile.classList.add("wall");
  },
  paint(tile,m,turns,i,r) {
    const mask=r.beams[i];
    for (let d=0;d<4;d++) tile.children[d].classList.toggle("lit",Boolean(mask&(1<<d)));
    tile.classList.toggle("energized",!!mask);
    let symbol="",label="空地";
    if (i===m.source) {symbol=["↑","→","↓","←"][m.direction];label="光源，朝"+directions[m.direction];}
    else if (i===m.target) {symbol="◎";label="接收器";}
    else if (m.mirrors[i]) {symbol=turns[i]?"╲":"╱";label="可旋转镜面 "+symbol;}
    else if (m.crystals.includes(i)) {symbol="◇";label="晶片";}
    else if (m.walls[i]) {symbol="▦";label="挡板";}
    tile.lastChild.textContent=symbol;
    return label+(mask?"，有光束":"");
  },
  suggest(m,turns) {
    const cell=m.bends.find(i=>turns[i]!==m.answer[i]);
    return {cell,text:"旋转这面镜子，可以接回经过全部晶片的光路。"};
  }
});
