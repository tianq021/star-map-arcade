import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const root=new URL("../",import.meta.url);
const context=createContext({URL,URLSearchParams,location:new URL("index.html",root),
  document:{currentScript:{src:new URL("shared/core.js",root).href}},matchMedia:()=>({})});
for (const file of ["shared/catalog.js","shared/core.js","shared/placement-play.js","games/star-battle/puzzle.js","games/akari/puzzle.js","games/laser/puzzle.js"]) {
  runInContext(readFileSync(new URL(file,root),"utf8"),context,{filename:file});
}
const {chartSpec,makeStars,inspectStars,makeAkari,inspectAkari,akariHint,makeLaser,traceLaser,neighbor,checkProfile} =
  runInContext("({chartSpec,makeStars,inspectStars,makeAkari,inspectAkari,akariHint,makeLaser,traceLaser,neighbor,checkProfile})",context);

function countStarSolutions(m) {
  const slots=Array(m.n).fill(-1), regions=new Set();
  function count(row) {
    if (row===m.n) return 1;
    let total=0;
    for (let col=0;col<m.n;col++){
      const i=row*m.n+col,region=m.regions[i];
      if (slots.includes(col)||regions.has(region)||(row&&Math.abs(slots[row-1]-col)<2)) continue;
      if (m.initial.slice(row*m.n,(row+1)*m.n).includes(1)&&!m.initial[i]) continue;
      slots[row]=col;regions.add(region);total+=count(row+1);regions.delete(region);slots[row]=-1;
    }
    return total;
  }
  return count(0);
}
test("Star Battle regions are connected, each chart has exactly one solution",()=>{
  for(let tier=1;tier<=4;tier++)for(let id=1;id<=18;id++){
    const spec=chartSpec("s"+tier+"-"+id),m=makeStars(spec);
    assert.deepEqual(m,makeStars(spec));
    assert.equal(countStarSolutions(m),1);
    for(let region=0;region<m.n;region++){
      const seen=new Set([m.stars[region]]);
      for(const cell of seen)for(let d=0;d<4;d++){
        const next=neighbor(cell,d,m.n);if(next>=0&&m.regions[next]===region)seen.add(next);
      }
      assert.equal(seen.size,m.regions.filter(r=>r===region).length);
    }
    assert(!inspectStars(m,m.initial).won);
    assert(inspectStars(m,m.initial.map((_,i)=>Number(m.stars.includes(i)))).won);
    const errors=Array(m.n**2).fill(0);errors[0]=errors[m.n+1]=1;
    assert.equal(inspectStars(m,errors).conflicts.size,2);
  }
});
test("Akari checks line of sight, numbered walls and legitimate alternate completions",()=>{
  for(let tier=1;tier<=4;tier++)for(let id=1;id<=24;id++){
    const spec=chartSpec("a"+tier+"-"+id),m=makeAkari(spec);
    assert.deepEqual(m,makeAkari(spec));
    assert(!inspectAkari(m,m.initial).won);assert(inspectAkari(m,m.bulbs).won);
    for(const i of m.floor)for(const j of m.sight[i])assert(m.sight[j].includes(i));
    const v=m.initial.slice(),i=m.floor.find(i=>m.sight[i].length);
    if(i!==undefined){const j=m.sight[i][0];v[i]=v[j]=1;assert(inspectAkari(m,v).conflicts.has(i));}
  }
  // Two lamps on either diagonal illuminate this open square without seeing each other.
  const m={n:2,walls:[false,false,false,false],clues:[-1,-1,-1,-1],floor:[0,1,2,3],
    bulbs:[1,0,0,1],sight:[[1,2],[0,3],[0,3],[1,2]],adjacent:[[1,2],[0,3],[0,3],[1,2]]};
  assert(inspectAkari(m,[0,1,1,0]).won);
  assert.equal(akariHint(m,[0,1,0,0]).cell,2);
  const wall={...m,walls:[true,false,false,false],clues:[1,-1,-1,-1],floor:[1,2,3],sight:[[],[3],[3],[1,2]]};
  assert(!inspectAkari(wall,[0,1,1,0]).won);
  assert(inspectAkari(wall,[0,1,1,0]).wrongWalls.has(0));
});
test("Laser charts start broken and their reflected path reaches every crystal and the receiver",()=>{
  for(let tier=1;tier<=4;tier++)for(let id=1;id<=60;id++){
    const spec=chartSpec("l"+tier+"-"+id),m=makeLaser(spec);
    assert.deepEqual(m,makeLaser(spec));assert.equal(m.bends.length,tier+1);
    assert(m.crystals.length>0);assert(!traceLaser(m,m.initial).won);
    assert(traceLaser(m,m.answer).won);
    const turns=m.initial.slice();
    for(const i of m.bends)turns[i]=m.answer[i];
    assert(traceLaser(m,turns).won);
  }
  const m={n:4,source:0,target:3,direction:1,crystals:[8],mirrors:Array(16).fill(false),walls:Array(16).fill(false)};
  const result=traceLaser(m,Array(16).fill(0));
  assert(result.hit);assert(!result.won);
});
test("client and backup server accept the new turns and reject invalid saved history",()=>{
  for(const prefix of ["s","a","l"]){
    const key=prefix+"1-1",state={turns:Array(16).fill(0),history:[0],moves:1,hints:0};
    const save={version:4,current:key,roam:"1-1",sessions:{[key]:state},records:{}};
    assert(checkProfile(save));state.history[0]=48;assert(!checkProfile(save));
    state.history=[];state.turns[1]=prefix==="l"?2:3;assert(!checkProfile(save));
  }
});

test("cipher clues uniquely identify every port across all four sectors", () => {
  const {makeCipher, cipherSolved} = runInContext(
    readFileSync(new URL("games/cipher/puzzle.js", root), "utf8") + "\n;({makeCipher, cipherSolved})", context);
  for (let tier = 1; tier <= 4; tier++) {
    for (let id = 1; id <= 100; id++) {
      const key = "d" + tier + "-" + id;
      const spec = chartSpec(key);
      const map = makeCipher(spec);
      assert.deepEqual(map, makeCipher(spec));
      assert.equal(new Set(map.ports).size, spec.n);
      assert.equal(new Set(map.marks).size, spec.n);
      const translation = map.marks.map((_, slot) => {
        const matches = map.ports.map((_, port) => port).filter(port =>
          map.clues.every(clue => clue.slots.includes(slot) === clue.ports.includes(port)));
        assert.equal(matches.length, 1);
        return matches[0];
      });
      const state = {translation, moves: spec.n, hints: 0};
      assert.ok(cipherSolved(map, state));
      const profile = {version: 4, current: key, roam: "1-1", sessions: {[key]: state}, records: {}};
      assert.ok(checkProfile(profile));
      state.translation[0] = -1;
      assert.ok(checkProfile(profile));
      assert.equal(cipherSolved(map, state), false);
      state.translation[0] = spec.n;
      assert.equal(checkProfile(profile), false);
    }
  }
});
