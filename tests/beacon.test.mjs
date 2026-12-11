import test from "node:test";
import assert from "node:assert/strict";
import beacon from "../games/beacon/puzzle.js";
import catalog from "../shared/catalog.js";

const {newWatch,newTide,sail,coast,settleTide}=beacon;
function accepted(watch){
  return catalog.checkProfile({version:4,current:"b1-1",roam:"1-1",sessions:{"b1-1":watch},records:{}});
}
test("a wooden boat waits in direct light, runs in darkness, and the tower retains three seconds of charge",()=>{
  const battle=newTide(newWatch());
  battle.schedule=[{time:0,lane:0,kind:"shade"},{time:10,lane:2,kind:"cutter"}];
  sail(battle,.05,coast[0].angle);
  assert.equal(battle.boats[0].progress,0);
  assert.equal(battle.towers[0].charge,3);
  sail(battle,.05,coast[1].angle);
  assert.ok(battle.boats[0].progress>0);
  for(let i=0;i<58;i++)sail(battle,.05,coast[1].angle);
  assert.ok(battle.towers[0].charge>0);
  for(let i=0;i<2;i++)sail(battle,.05,coast[1].angle);
  assert.equal(battle.towers[0].charge,0);
});
test("all five tides reward active aiming and valid checkpoints survive victory or a failed defense",()=>{
  const watch=newWatch();
  for(let wave=0;wave<5;wave++){
    const battle=newTide(watch);
    for(let i=0;i<4800&&!battle.result;i++){
      const nearest=battle.boats.slice().sort((a,b)=>b.progress-a.progress)[0];
      sail(battle,1/30,nearest?coast[nearest.lane].angle:null);
    }
    assert.equal(battle.result,"clear");
    assert.equal(battle.sunk+battle.escaped,battle.schedule.length);
    settleTide(watch,battle);
    assert.ok(accepted(watch));
  }
  assert.equal(watch.phase,"won");
  const retry={...newWatch(),wave:2,hp:1},battle=newTide(retry);
  for(let i=0;i<4800&&!battle.result;i++)sail(battle,1/30,coast[1].angle);
  assert.equal(battle.result,"lost");settleTide(retry,battle);
  assert.equal(retry.phase,"lost");assert.equal(retry.hp,1);
  assert.equal(newTide(retry).cursor,0);assert.ok(accepted(retry));
  assert.ok(!accepted({...retry,levels:[2,4,1]}));assert.ok(!accepted({...retry,phase:"won"}));
});
