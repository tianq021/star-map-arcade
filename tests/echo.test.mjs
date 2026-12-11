import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import catalog from "../shared/catalog.js";

const root=new URL("../",import.meta.url);
const code=["shared/core.js","shared/placement-play.js","games/echo/puzzle.js"]
  .map(f=>readFileSync(new URL(f,root),"utf8")).join("\n");
const {freshEcho,makeEchoBoard,echoSolved,reviseEcho,sealEcho,echoEnding,raiseEchoParadox}=runInNewContext(
  code+"\n;({freshEcho,makeEchoBoard,echoSolved,reviseEcho,sealEcho,echoEnding,raiseEchoParadox})",
  {URL,URLSearchParams,location:new URL("index.html",root),matchMedia:()=>({}),document:{currentScript:{src:new URL("shared/core.js",root).href}}});

// Independently enumerate by individual cells rather than by row masks.
function completions(b){
  const rows=b.rows.slice(),cols=b.cols.slice(),used=[...b.fixed],cells=[];
  for(const i of used){rows[Math.floor(i/b.n)]--;cols[i%b.n]--;}
  for(let i=0;i<b.n*b.n;i++)if(!b.blocked.has(i)&&!used.includes(i))cells.push(i);
  function visit(start,remaining){
    if(!remaining)return 1;
    let total=0;
    for(let k=start;k<=cells.length-remaining;k++){
      const i=cells[k],r=Math.floor(i/b.n),c=i%b.n;
      if(rows[r]===0||cols[c]===0||used.some(p=>Math.abs(Math.floor(p/b.n)-r)<=1&&Math.abs(p%b.n-c)<=1))continue;
      rows[r]--;cols[c]--;used.push(i);total+=visit(k+1,remaining-1);used.pop();rows[r]++;cols[c]++;
      if(total>1)return 2;
    }
    return total;
  }
  return visit(0,b.n-used.length);
}
function finish(s,b,relic,woven){
  s.cells=b.stars.filter(i=>!b.fixed.includes(i));s.roundMoves=s.cells.length;s.moves+=s.roundMoves;
  assert.ok(echoSolved(b,s.cells));s.phase="relic";sealEcho(s,b,relic,woven);
  assert.equal(s.phase,"replay");
  assert.ok(catalog.checkProfile({version:4,current:"e1-1",roam:"1-1",records:{},sessions:{"e1-1":JSON.parse(JSON.stringify(s))}}));
}
test("echo traces produce distinct reproducible futures with one legal solution",()=>{
  const first=makeEchoBoard([],0);
  assert.equal(completions(first),1);
  const futures=new Set();
  for(const relic of ["lamp","door","word"]){
    const s=freshEcho();finish(s,first,relic,false);
    const b=makeEchoBoard(s.traces,s.paradox);
    assert.equal(b.fixed.length,relic==="lamp"?2:1);
    assert.deepEqual(b,makeEchoBoard(JSON.parse(JSON.stringify(s.traces)),s.paradox));
    futures.add(JSON.stringify([b.stars,b.rows,b.cols,[...b.blocked]]));
    assert.equal(completions(b),1);
  }
  assert.equal(futures.size,3);
});
test("five chapters, mandatory revision and all three endings remain playable across relic routes",()=>{
  const endings=new Set();
  for(let route=0;route<27;route++)for(const weave of [0,2,4]){
    const s=freshEcho();
    for(let i=0;i<5;i++){
      s.phase="hub";
      if(i===3){
        const prior=makeEchoBoard(s.traces,s.paradox),current=s.traces.at(-1).relic;
        assert.ok(reviseEcho(s,current==="word"?"lamp":"word"));assert.ok(s.revisedFourth);
        assert.notEqual(prior.seed,makeEchoBoard(s.traces,s.paradox).seed);
      }
      const b=makeEchoBoard(s.traces,s.paradox);
      assert.equal(b.n,i+4);assert.equal(b.stars.length,b.n);assert.equal(completions(b),1);
      if(s.paradox>=60)assert.ok(b.twist&&b.twist.after===b.rows[b.twist.row]);
      finish(s,b,["lamp","door","word"][Math.floor(route/3**(i%3))%3],i<weave);
    }
    endings.add(echoEnding(s));
    if(weave===4){assert.equal(s.paradox,100);assert.ok(s.interference);assert.equal(s.locked,false);}
  }
  assert.deepEqual([...endings].sort(),["cut","stay","watch"]);
});
test("door credits, paid revisions and the echo lock",()=>{
  const s=freshEcho();finish(s,makeEchoBoard([],0),"door",false);s.phase="hub";s.causal=0;
  assert.ok(reviseEcho(s,"word"));assert.equal(s.credits,0);assert.equal(s.paradox,3);
  assert.equal(reviseEcho(s,"lamp"),false);s.causal=8;assert.ok(reviseEcho(s,"lamp"));assert.equal(s.causal,0);
  raiseEchoParadox(s,24);assert.equal(s.paradox,30);raiseEchoParadox(s,30);assert.equal(s.paradox,60);
  raiseEchoParadox(s,30);assert.equal(s.paradox,90);assert.equal(s.traces[0].relic,"door");
  raiseEchoParadox(s,10);assert.ok(s.locked);s.causal=24;assert.equal(reviseEcho(s,"word"),false);
  assert.deepEqual([...freshEcho(["stay"]).seen],["stay"]);
});
