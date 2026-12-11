"use strict";

function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function placementGame(game) {
  let markEmpty = false;
  function change(cell, note = markEmpty) {
    if (won || !game.editable(map, cell)) return;
    const old = state.turns[cell], selected = note && game.notes ? 2 : 1;
    state.history.push(3 * cell + old);
    if (state.history.length > 256) state.history.shift();
    state.turns[cell] = old === selected ? 0 : selected;
    state.moves++; tip = null; message = "";
    saveAndRender();
    animate($("puzzleGrid").children[cell],[{transform:"scale(.92)"},{transform:"scale(1)"}],{duration:160});
  }
  function selectBrush(note) {
    markEmpty = note;
    if (game.notes) {
      $("place").setAttribute("aria-pressed", String(!note));
      $("mark").setAttribute("aria-pressed", String(note));
    }
  }
  return {
    ...game, newState: fresh, sectorLabel: sector => sector.n + "×" + sector.n,
    valid(board, saved) {
      return saved.turns.every((v,i) => game.editable(board,i) || v === board.initial[i]) &&
        saved.history.every(action => game.editable(board, Math.floor(action / 3)));
    },
    solved: (board, saved) => game.inspect(board, saved.turns).won,
    build() {
      const grid = $("puzzleGrid");
      grid.replaceChildren(); grid.style.setProperty("--n",map.n);
      selectBrush(false);
      for (let i=0; i<map.n**2; i++) {
        const tile = document.createElement("button");
        tile.type = "button"; tile.className = "puzzleCell"; tile.dataset.cell = i;
        tile.onclick = () => change(i);
        if (game.notes) tile.oncontextmenu = e => { e.preventDefault(); change(i,true); };
        tile.onkeydown = e => {
          if (game.notes && e.key.toLowerCase() === "x") { e.preventDefault(); change(i,true); return; }
          const dir = ["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].indexOf(e.key);
          if (dir < 0) return;
          e.preventDefault();
          let next = neighbor(i,dir,map.n);
          while (next >= 0 && !game.editable(map,next)) next = neighbor(next,dir,map.n);
          if (next >= 0) grid.children[next].focus();
        };
        game.buildCell?.(tile,map,i);
        grid.append(tile);
      }
    },
    render() {
      const result = game.inspect(map,state.turns);
      Array.from($("puzzleGrid").children).forEach((tile,i) => {
        const label = game.paint(tile,map,state.turns,i,result);
        tile.classList.toggle("suggested",tip?.cell === i);
        tile.disabled = won || !game.editable(map,i);
        tile.setAttribute("aria-label", "第 "+(Math.floor(i/map.n)+1)+" 行第 "+(i%map.n+1)+" 列，"+label);
      });
      $("count").textContent=result.count;
      $("fill").style.width=(100*result.ratio)+"%";
      $("boardStatus").textContent=result.status;
      $("moves").textContent=state.moves+" 步";
      $("undo").disabled=!state.history.length;
      $("hint").disabled=won;
      $("reset").disabled=!state.moves&&!state.hints;
    },
    hint() {
      if (!tip) { tip=game.suggest(map,state.turns); state.hints++; }
      if (tip) message="第 "+(Math.floor(tip.cell/map.n)+1)+" 行第 "+(tip.cell%map.n+1)+" 列："+tip.text;
    },
    bindControls() {
      if (game.notes) {
        $("place").onclick=()=>selectBrush(false);
        $("mark").onclick=()=>selectBrush(true);
      }
      $("undo").onclick=()=>{
        if (!state.history.length) return;
        const action=state.history.pop();
        state.turns[Math.floor(action/3)]=action%3;
        state.moves--; tip=null; message=""; saveAndRender();
      };
    }
  };
}
