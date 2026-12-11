"use strict";

let marking = false;
function loopBrush(mark) {
  marking = mark;
  $("place").setAttribute("aria-pressed",String(!mark));
  $("mark").setAttribute("aria-pressed",String(mark));
}

const roundGame = edgeGame({
  generate:makeLoop, inspect:inspectLoop,
  guide:"沿格点画出一条闭合回路。每个数字表示围住这格的四条边中有几条要画。回路不能分叉，也不能分成几圈。",
  controls:"点两格点之间的边可画线或擦除。切换到「标叉」或右键可以排除一条边。用 Tab 选择边，回车操作。",
  success:"这一圈，刚好回到起点。", values:["空边","已画线","已标叉"],
  hintAction:["留空","画线"], matches:(value,answer) => Number(value === 1) === answer,
  clickEdge(i,setEdge,note) {
    const value = marking || note ? 2 : 1;
    setEdge(i, state.turns[i] === value ? 0 : value);
  },
  bindTools() {
    $("place").onclick = () => loopBrush(false);
    $("mark").onclick = () => loopBrush(true);
  },
  buildLabels(board) {
    loopBrush(false);
    const dots = map.incident.map((_,i) => {
      const dot = document.createElement("span");
      dot.className = "loopDot";
      placeOnBoard(dot,i%map.width,Math.floor(i/map.width),map.width);
      board.append(dot);
      return dot;
    });
    const clues = map.clues.map((v,i) => {
      if (v < 0) return null;
      const el = document.createElement("span");
      el.className = "loopClue";
      el.setAttribute("role","img");
      el.textContent = v;
      el.setAttribute("aria-label",pointName(i,map.n) + "，线索 " + v);
      placeOnBoard(el,i%map.n+.5,Math.floor(i/map.n)+.5,map.width);
      board.append(el);
      return el;
    });
    return {dots,clues};
  },
  paintLabels({dots,clues},result) {
    dots.forEach((dot,i) => dot.classList.toggle("over",result.degree[i] > 2));
    clues.forEach((el,i) => {
      if (!el) return;
      el.classList.toggle("met",result.sums[i] === map.clues[i]);
      el.classList.toggle("over",result.sums[i] > map.clues[i]);
    });
  }
});
