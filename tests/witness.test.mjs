import test from "node:test";
import assert from "node:assert/strict";
import game from "../games/witness/puzzle.js";
import catalog from "../shared/catalog.js";

test("all twelve cases have a unique reconstruction and a single false statement",()=>{
  assert.equal(new Set(game.witnessOrders.map(order=>order.join(""))).size,24);
  assert.deepEqual(game.witnessLabels,["A","B","C","D"]);
  const answers=game.witnessBooks.map((book,tier)=>book.map(file=>{
    const models=game.witnessModels(file);assert.equal(models.length,1,file.title);
    const {order,after,liar}=models[0];
    assert.deepEqual(file.claims.map(claim=>game.holds(order,claim,after)),game.witnessLabels.map((_,i)=>i!==liar));
    if(tier===2){
      const swapped=order.map((id,i)=>after[i]===id?-1:i).filter(i=>i>=0);
      assert.equal(swapped.length,2);assert.equal(swapped[1]-swapped[0],1);
    }
    if(tier>0){
      // Each record is necessary to identify the liar in the harder casebooks.
      for(let skip=0;skip<file.records.length;skip++){
        const fewer={...file,records:file.records.filter((_,i)=>i!==skip)};
        assert.ok(new Set(game.witnessModels(fewer).map(m=>m.liar)).size>1,file.title);
      }
    }
    return liar;
  }));
  assert.deepEqual(answers,[[2,0,3,1],[3,0,2,1],[1,3,0,2]]);
});
test("compound testimony tests the full sentence; pass labels match the sequence evaluated",()=>{
  const order=[0,1,2,3],after=[1,0,2,3],first=[0,"at",0],second=[1,"at",1];
  assert.equal(game.holds(order,["xor",first,second]),false);
  assert.equal(game.holds(after,["xor",first,second]),false);
  assert.equal(game.holds(order,["both",first,second]),true);
  assert.equal(game.holds([0,2,1,3],["xor",first,second]),true);
  assert.equal(game.holds(order,[0,"at",0,1],after),false);
  assert.equal(game.holds(order,[0,"moved"],after),true);
  assert.equal(game.holds(order,[3,"stayed"],after),true);
  const file=game.witnessBooks[2][0];
  assert.match(game.witnessSentence(file,[0,"at",0,1]),/^第二轮，A/);
  assert.match(game.witnessSentence(file,[2,"at",2],2),/^第一轮，我/);
});
test("classic saves retain their key, with distinct scores and progress per difficulty",()=>{
  const old={round:2,phase:"open",misses:[0],moves:2,hints:0};
  const profile={version:4,current:"w1-1",roam:"1-1",last:{Witness:"w1-1"},sessions:{"w1-1":old},records:{"w1-1":490}};
  assert.ok(catalog.checkProfile(profile));
  for(const [tier,key] of ["w1-1","w2-1","w3-1"].entries()){
    assert.equal(catalog.chartSpec(key).tier,tier);
    if(tier===0)continue;
    const run=game.newInvestigation(),file=game.witnessBooks[tier][0];
    const [{liar}]=game.witnessModels(file);
    game.accuseWitness(run,liar,file);assert.equal(run.phase,"solved");
    profile.sessions[key]=run;profile.records[key]=500;profile.current=key;profile.last.Witness=key;
  }
  assert.ok(catalog.checkProfile(JSON.parse(JSON.stringify(profile))));
  assert.equal(profile.sessions["w1-1"].round,2);assert.equal(profile.records["w1-1"],490);
  for(const key of ["w4-1","w2-2"])assert.equal(catalog.chartSpec(key),null);
});
test("one click resolves the right witness, mistakes survive reload without counting twice",()=>{
  const run=game.newInvestigation();
  const profile={version:4,current:"w1-1",roam:"1-1",sessions:{"w1-1":run},records:{}};
  for(let round=0;round<4;round++){
    run.round=round;run.phase="open";run.misses=[];
    const [{liar}]=game.witnessModels(game.witnessFiles[round]);
    const wrong=(liar+1)%4;
    game.accuseWitness(run,wrong);game.accuseWitness(run,wrong);
    assert.equal(run.moves,round+1);assert.equal(run.phase,"open");
    assert.ok(catalog.checkProfile(JSON.parse(JSON.stringify(profile))));
    game.accuseWitness(run,liar);assert.equal(run.phase,"solved");
    game.accuseWitness(run,wrong);assert.equal(run.moves,round+1);
    assert.ok(catalog.checkProfile(profile));
  }
  run.round=7;assert.ok(!catalog.checkProfile(profile));
});
