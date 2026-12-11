"use strict";
function buildRoute(){
  const board=$("routeBoard");
  board.style.setProperty("--n",map.n);board.replaceChildren();
  for(let i=0;i<map.path.length;i++){
    const tile=document.createElement("button"),number=document.createElement("b"),arrow=document.createElement("span");
    tile.type="button";tile.className="routeCell";tile.dataset.cell=i;
    arrow.textContent=arrowLabels[map.arrows[i]]??"◎";tile.append(number,arrow);
    tile.onclick=()=>{
      if(won||!routeOptions(map,state.path).includes(i))return;
      state.path.push(i);state.moves++;tip=null;message="";saveAndRender();
      animate(tile,[{transform:"scale(.88)"},{transform:"scale(1)"}],{duration:180});
      if(!won)board.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
      else $("notice").querySelector("button")?.focus({preventScroll:true});
    };
    board.append(tile);
  }
}
function renderRoute(){
  const path=state.path,current=path.at(-1),choices=routeOptions(map,path);
  Array.from($("routeBoard").children).forEach((tile,i)=>{
    const rank=path.indexOf(i)+1,anchor=map.anchors[i],active=i===current,candidate=choices.includes(i);
    tile.children[0].textContent=rank||anchor||"";
    tile.classList.toggle("used",!!rank);tile.classList.toggle("anchor",!!anchor);
    tile.classList.toggle("current",active);tile.classList.toggle("candidate",candidate);
    tile.classList.toggle("hint",tip?.cell===i);tile.disabled=!candidate;
    tile.setAttribute("aria-label",routePosition(i)+(rank?"，已连 "+rank:anchor?"，锚点 "+anchor:"")+
      (active?"，当前位置":"")+(map.arrows[i]>=0?"，箭头 "+arrowLabels[map.arrows[i]]:"，终点"));
  });
  $("undo").disabled=path.length<=1;$("hint").disabled=won;$("reset").disabled=!state.moves&&!state.hints;
  $("count").textContent=path.length+" / "+map.path.length;$("fill").style.width=(100*path.length/map.path.length)+"%";
  $("moves").textContent=state.moves+" 步";
  if(!won&&!message&&!choices.length)message="这里没有可走的格子。可以退一步，试试别的方向。";
}
function routePosition(i){return "第 "+(Math.floor(i/map.n)+1)+" 行第 "+(i%map.n+1)+" 列";}
const roundGame={
  generate:makeRoute,
  newState:map=>({path:[map.path[0]],moves:0,hints:0}),
  solved:(map,state)=>state.path.length===map.path.length,
  valid:(map,state)=>validRoutePrefix(map,state.path),
  guide:"从 1 出发，沿当前箭头任选同一直线上的一格，可以跳过中间的格子。按顺序经过金色锚点，每格恰好走一次。",
  controls:"可用 Tab 切换到可选格，回车落子。走进死路时，可以退一步再试。",
  success:"连线已完成。",
  sectorLabel:sector=>sector.n+"×"+sector.n,
  build:buildRoute,
  render:renderRoute,
  hint(){
    if(!tip){tip=routeHint(map,state.path);state.hints++;}
    message=tip.cell!=null?"可以连到"+routePosition(tip.cell)+"。":"可退回到数字 "+tip.rewind+"，从那里能接回一条完整路线。";
  },
  bindControls(){
    $("undo").onclick=()=>{
      if(state.path.length<=1)return;
      state.path.pop();tip=null;message="";saveAndRender();
    };
  }
};
