import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext, runInContext} from "node:vm";

const root = new URL("../",import.meta.url);
const ctx = createContext({URL, URLSearchParams, location:root, matchMedia:()=>({}),
  document:{currentScript:{src:new URL("shared/core.js",root).href}}});
for (const file of ["shared/catalog.js","shared/core.js","shared/edge-puzzles.js",
  "games/slitherlink/puzzle.js","games/hashi/puzzle.js"]) {
  runInContext(readFileSync(new URL(file,root),"utf8"),ctx,{filename:file});
}
const {chartSpec,checkProfile,makeLoop,inspectLoop,loopGrid,makeBridges,inspectBridges,bridgeGrid} =
  runInContext("({chartSpec,checkProfile,makeLoop,inspectLoop,loopGrid,makeBridges,inspectBridges,bridgeGrid})",ctx);

for (const [prefix,make,inspect] of [["u",makeLoop,inspectLoop],["h",makeBridges,inspectBridges]]) {
  test(prefix + " charts reproduce solvable boards and support backup round trips in every sector",()=>{
    for (let tier=1; tier<=4; tier++) for (const id of [1,2,3,15,31,2147483647]) {
      const key=prefix+tier+"-"+id, spec=chartSpec(key), board=make(spec);
      assert.deepEqual(board,make(spec));
      assert.equal(inspect(board,board.initial).won,false);
      assert.equal(inspect(board,board.answer).won,true);
      const state={turns:board.answer.slice(),moves:20,history:[0],hints:1};
      const save={version:4,current:key,last:{[spec.mode]:key},roam:"1-1",sessions:{[key]:state},records:{}};
      assert(checkProfile(JSON.parse(JSON.stringify(save))));
      state.history[0]=3*board.edges.length;
      assert(!checkProfile(save));
      state.history=[];
      state.turns[0]=3;
      assert(!checkProfile(save));
    }
  });
}

test("Slitherlink rejects separate loops and branches even with all visible clues matched",()=>{
  const board=loopGrid(4);
  board.clues=board.cells.map(()=>-1);
  board.clues[0]=4;
  const turns=board.edges.map(()=>0);
  for(const e of board.cells[0]) turns[e]=1;
  assert(inspectLoop(board,turns).won);
  for(const e of board.cells[15]) turns[e]=1;
  assert(!inspectLoop(board,turns).won);
  for(const e of board.cells[15]) turns[e]=2;
  assert(inspectLoop(board,turns).won);
  for(const e of board.cells[5]) turns[e]=1;
  const result=inspectLoop(board,turns);
  assert(result.degree.includes(4));
  assert(!result.won);
});

test("Hashi checks crossings, connectivity, and single versus double bridge counts",()=>{
  const board=bridgeGrid(4,[0,2,4,7,10]);
  // Top and left islands connect the ends of two crossing lanes.
  const turns=board.edges.map(()=>1);
  board.clues=board.incident.map(es=>es.length);
  assert(board.crosses.some(es=>es.length));
  assert.equal(inspectBridges(board,turns).met,5);
  assert(!inspectBridges(board,turns).won);
  const square=bridgeGrid(4,[0,3,12,15]);
  square.clues=square.incident.map(es=>es.length?2:0);
  assert(inspectBridges(square,square.edges.map(()=>1)).won);
  const separate=square.edges.map(([a,b])=>b-a===3?2:0);
  assert.equal(inspectBridges(square,separate).met,4);
  assert(!inspectBridges(square,separate).won);
});

test("first Hashi chart admits exactly one legal network",()=>{
  const board=makeBridges(chartSpec("h1-1"));
  let solutions=0;
  for(let encoding=0;encoding<3**board.edges.length;encoding++){
    const turns=board.edges.map((_,i)=>Math.floor(encoding/3**i)%3);
    if(inspectBridges(board,turns).won) solutions++;
  }
  assert.equal(solutions,1);
});

test("first Slitherlink chart admits exactly one enclosed area",()=>{
  const board=makeLoop(chartSpec("u1-1"));
  let solutions=0;
  // Every simple loop is the boundary of one subset of the sixteen cells.
  const masks=board.edges.map((_,e)=>board.cells.reduce((bits,es,i)=>es.includes(e)?bits|(1<<i):bits,0));
  for(let area=1;area<65536;area++){
    const turns=masks.map(mask=>{const bits=area&mask;return Number(bits!==0&&(bits&(bits-1))===0);});
    if(board.clues.every((v,i)=>v<0||board.cells[i].reduce((n,e)=>n+turns[e],0)===v)
      &&inspectLoop(board,turns).won) solutions++;
  }
  assert.equal(solutions,1);
});
