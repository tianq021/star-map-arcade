"use strict";
const swatches=["#f39a88","#f4c777","#96ddc7","#92c6f6","#c6a6eb","#f1a7cb"];

function makeChip(symbol,button=false){
  const el=document.createElement(button?"button":"span");
  el.className="codeChip";
  if(symbol!=null){
    el.style.setProperty("--chip",swatches[symbol]);
    el.textContent=symbol+1;
  }else{el.classList.add("empty");el.textContent="·";}
  if(button){el.type="button";el.setAttribute("aria-label","输入色码 "+(symbol+1));}
  return el;
}
function inputSymbol(symbol){
  if(won||state.draft.length>=map.width)return;
  state.draft.push(symbol);message="";saveAndRender();
  animate($("draft").children[state.draft.length-1],[{transform:"scale(.7)"},{transform:"scale(1)"}],{duration:170});
}
function buildCode(){
  $("codeFormat").textContent=map.width+" 位 / "+map.colors+" 色";
  $("palette").replaceChildren();
  for(let i=0;i<map.colors;i++){
    const chip=makeChip(i,true);chip.onclick=()=>inputSymbol(i);$("palette").append(chip);
  }
  $("guesses").replaceChildren();delete $("guesses").dataset.count;
}
function renderCode(){
  $("draft").replaceChildren(...Array.from({length:map.width},(_,i)=>makeChip(state.draft[i])));
  for(const b of $("palette").children)b.disabled=won||state.draft.length===map.width;
  $("submit").disabled=won||state.draft.length!==map.width;
  $("erase").disabled=won||!state.draft.length;
  $("hint").disabled=won||state.hints===map.width;
  $("reset").disabled=!(state.moves||state.hints||state.draft.length);
  $("reveals").textContent=state.hints?"已揭晓 · "+map.secret.slice(0,state.hints).map((v,i)=>"第 "+(i+1)+" 位是 "+(v+1)).join("，"):"";
  const log=$("guesses");
  if(log.dataset.count!==String(state.moves)){
    log.replaceChildren();log.dataset.count=state.moves;
    state.guesses.forEach((guess,i)=>{
      const row=document.createElement("li"),number=document.createElement("small"),result=document.createElement("span");
      number.textContent="#"+(i+1);const feedback=codeFeedback(map.secret,guess);
      result.textContent="正位 "+feedback.exact+" · 错位 "+feedback.color;
      row.append(number,...guess.map(v=>makeChip(v)),result);log.prepend(row);
    });
    log.scrollTop=0;
  }
  $("moves").textContent=state.moves+" 次猜测";
}
function submitGuess(){
  if(won||state.draft.length!==map.width)return;
  state.guesses.push(state.draft);state.draft=[];state.moves++;
  const {exact,color}=codeFeedback(map.secret,state.guesses.at(-1));
  message="第 "+state.moves+" 次猜测，正位 "+exact+"，错位 "+color+"。";saveAndRender();
  animate($("guesses").firstChild,[{opacity:.2,transform:"translateY(-5px)"},{opacity:1,transform:"none"}],{duration:250});
}
const roundGame={
  generate:makeCode,
  newState:()=>({guesses:[],draft:[],moves:0,hints:0}),
  solved(map,state){
    const guess=state.guesses.at(-1);
    return Boolean(guess&&codeFeedback(map.secret,guess).exact===map.width);
  },
  guide:"密码可以有重复色码。提交一行猜测后，「正位」表示颜色和位置都对，「错位」表示颜色对、位置错。每一位只计一次。",
  controls:"数字键输入，退格删一位，回车提交。提示会揭晓一个位置。",
  success:"密码已破译。",
  sectorLabel(sector){
    const {width,colors}=codeRules(sector.n);
    return width+" 位 "+colors+" 色";
  },
  scoring(spec){
    const units=spec.n**2;
    return "本星域首通每题得 "+units+" 经验，每 40 经验升一级。每题保底 "+(10*units)+" 分。在 "+(2*units)+" 次猜测内破译，每少猜一次多得 5 分；每揭晓一位扣 10 奖励分。重玩只累计提高的分数。";
  },
  build:buildCode,
  render:renderCode,
  hint(){
    if(state.hints>=map.width)return;
    state.hints++;message="已揭晓第 "+state.hints+" 位。";
  },
  bindControls(){
    $("submit").onclick=submitGuess;
    $("erase").onclick=()=>{if(!won&&state.draft.length){state.draft.pop();message="";saveAndRender();}};
    document.addEventListener("keydown",e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||$("rules").open||e.target.closest("input,select,form,a"))return;
      if(/^[1-6]$/.test(e.key)&&Number(e.key)<=map.colors){
        e.preventDefault();inputSymbol(Number(e.key)-1);
        if(!won&&state.draft.length===map.width)$("submit").focus({preventScroll:true});
      }
      else if(e.key==="Backspace"){e.preventDefault();$("erase").click();}
      else if(e.key==="Enter"&&(!e.target.closest("button")||e.target.closest("#palette"))&&state.draft.length===map.width){
        e.preventDefault();submitGuess();
      }
    });
  }
};
