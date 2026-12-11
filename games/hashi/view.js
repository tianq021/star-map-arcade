"use strict";

let firstIsland = null;
function chooseIsland(v,setEdge) {
  if (won) return;
  if (firstIsland === v) { firstIsland = null; message = ""; render(); return; }
  if (firstIsland !== null) {
    const i = map.incident[v].find(e => map.edges[e].includes(firstIsland));
    if (i !== undefined) {
      const value = (state.turns[i]+1)%3;
      if (value && map.crosses[i].some(j => state.turns[j])) {
        message = "这条航道会与已有桥梁交叉。";
        render(); return;
      }
      firstIsland = null;
      setEdge(i,value); return;
    }
  }
  firstIsland = v;
  message = "已选 " + pointName(v,map.width) + "，再点一座高亮的邻岛。";
  render();
}

const roundGame = edgeGame({
  generate:makeBridges, inspect:inspectBridges,
  guide:"把所有岛屿接成一片。岛上的数字是它需要的桥数。横竖相邻的两岛之间最多架两座桥，航道不能交叉。",
  controls:"依次点两座同排或同列的邻岛，在空、单桥、双桥之间循环。再点已选岛可取消。用 Tab 选择岛屿，回车操作。",
  success:"最后一座岛也通航了。", matches:(value,answer) => value === answer,
  hintAction:["留空","架一座桥","架两座桥"], clearSelection() { firstIsland = null; },
  buildLabels(board,setEdge) {
    firstIsland = null;
    return map.islands.map(v => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "island"; el.textContent = map.clues[v];
      placeOnBoard(el,v%map.width,Math.floor(v/map.width),map.width);
      el.onclick = () => chooseIsland(v,setEdge);
      board.append(el);
      return el;
    });
  },
  paintLabels(labels,result) {
    const neighbors = firstIsland === null ? [] : map.incident[firstIsland].flatMap(e => map.edges[e]);
    labels.forEach((el,index) => {
      const v = map.islands[index], degree = result.degree[v];
      el.classList.toggle("met",degree === map.clues[v]);
      el.classList.toggle("over",degree > map.clues[v]);
      el.classList.toggle("available",v !== firstIsland && neighbors.includes(v));
      el.setAttribute("aria-pressed",String(v === firstIsland));
      el.setAttribute("aria-label",pointName(v,map.n) + "，需要 " + map.clues[v] + " 座桥，已有 " + degree + " 座");
      el.disabled = won;
    });
  }
});
