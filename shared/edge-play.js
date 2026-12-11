"use strict";

function placeOnBoard(el, x, y, width) {
  el.style.left = (100*(x+.5)/width) + "%";
  el.style.top = (100*(y+.5)/width) + "%";
}

function edgeGame(game) {
  let edgeElements, labels;
  function setEdge(i, value) {
    if (won || state.turns[i] === value) return;
    state.history.push(i*3 + state.turns[i]);
    if (state.history.length > 256) state.history.shift();
    state.turns[i] = value;
    state.moves++;
    tip = null; message = "";
    saveAndRender();
  }
  return {
    ...game, newState:fresh, sectorLabel:s => s.n + "×" + s.n,
    valid:(board,saved) => saved.turns.length === board.edges.length,
    solved:(board,saved) => game.inspect(board,saved.turns).won,
    build() {
      const board = $("edgeBoard"), w = map.width;
      board.replaceChildren();
      board.style.setProperty("--unit", (100/w) + "%");
      edgeElements = map.edges.map(([a,b],i) => {
        const horizontal = Math.floor(a/w) === Math.floor(b/w);
        const el = document.createElement(game.clickEdge ? "button" : "span");
        el.className = "lane " + (horizontal ? "across" : "down");
        placeOnBoard(el,(a%w+b%w)/2,(Math.floor(a/w)+Math.floor(b/w))/2,w);
        const distance = horizontal ? b-a : (b-a)/w;
        el.style.setProperty("--length",(100*distance/w) + "%");
        if (game.clickEdge) {
          el.type = "button";
          el.onclick = () => game.clickEdge(i,setEdge);
          el.oncontextmenu = e => {e.preventDefault(); game.clickEdge(i,setEdge,true);};
        } else el.setAttribute("aria-hidden","true");
        board.append(el);
        return el;
      });
      labels = game.buildLabels(board,setEdge);
    },
    render() {
      const result = game.inspect(map,state.turns);
      edgeElements.forEach((el,i) => {
        el.dataset.lines = state.turns[i];
        el.classList.toggle("suggested",tip?.edge === i);
        if (game.clickEdge) {
          const [a,b] = map.edges[i];
          el.setAttribute("aria-label",pointName(a,map.width) + " 至 " + pointName(b,map.width) + "，" + game.values[state.turns[i]]);
          el.disabled = won;
        }
      });
      game.paintLabels(labels,result);
      $("count").textContent = result.met + " / " + result.total;
      $("fill").style.width = (100*result.met/result.total) + "%";
      $("boardStatus").textContent = result.status;
      $("moves").textContent = state.moves + " 步";
      $("undo").disabled = !state.history.length;
      $("hint").disabled = won;
      $("reset").disabled = !state.moves && !state.hints;
    },
    hint() {
      if (!tip) {
        // Clear an incorrect line first, so a suggested bridge cannot be blocked.
        let edge = map.edges.findIndex((_,i) => map.answer[i] === 0 && !game.matches(state.turns[i],0));
        if (edge < 0) edge = map.edges.findIndex((_,i) => !game.matches(state.turns[i],map.answer[i]));
        if (edge < 0) return;
        tip = {edge};
        state.hints++;
      }
      const i = tip.edge, [a,b] = map.edges[i];
      message = pointName(a,map.width) + " 至 " + pointName(b,map.width) + " 应" + game.hintAction[map.answer[i]] + "。";
    },
    bindControls() {
      game.bindTools?.();
      $("undo").onclick = () => {
        if (!state.history.length) return;
        const action = state.history.pop();
        state.turns[Math.floor(action/3)] = action%3;
        state.moves--; tip = null; message = "";
        game.clearSelection?.();
        saveAndRender();
      };
    }
  };
}
