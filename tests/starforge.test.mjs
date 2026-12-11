import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const root=new URL("../",import.meta.url);
const source=["shared/catalog.js","games/starforge/puzzle.js"]
  .map(f=>readFileSync(new URL(f,root),"utf8")).join("\n");
const rules=runInNewContext(source+"\n({newForge,fitForge,upgradeForge,startForge,actForge,forgeIntent,forgeAttack,forgeLevel,checkProfile})");
const {newForge,fitForge,upgradeForge,startForge,actForge,forgeIntent,forgeAttack,forgeLevel,checkProfile}=rules;
function profile(s) {
  return {version:4,roam:"1-1",current:"g1-1",sessions:{"g1-1":s},last:{Forge:"g1-1"},records:{}};
}
function fight(s){
  assert(startForge(s));
  let last;
  for(let i=0;i<100 && s.battle;i++){
    const b=s.battle,intent=forgeIntent(s);
    const id=b.enemy<=forgeAttack(s,intent.armor)?"strike":
      b.energy>=5 && forgeLevel(s)>=4?"nova":b.energy>=3?"pulse":intent.damage>=8?"guard":"strike";
    last=actForge(s,id);
    assert(last);
    assert(checkProfile(JSON.parse(JSON.stringify(profile(s)))));
  }
  assert(s.result?.hp>0);
  assert.equal(actForge(s,"strike"),null);
  return last;
}

test("both evolutions can clear six guardians without farming, and final scores stay in range",()=>{
  for(const form of [1,2]){
    const s=newForge();
    for(let stage=0;stage<6;stage++){
      if(stage>=2) assert(fitForge(s,"form",form));
      assert(fitForge(s,"weapon",stage>=4?2:stage>=2?1:0));
      if(stage>=1) assert(fitForge(s,"gear",1));
      while(upgradeForge(s)){}
      const last=fight(s);
      assert.equal(s.cleared,stage+1);assert.equal(s.result.at,stage);
      assert.equal(last.boss,stage===5);
      if(last.boss){
        const saved=profile(s);
        saved.records["g1-1"]=360+Math.max(0,5*(72-last.scoreMoves));
        assert(checkProfile(saved));
      }
      assert(!startForge(s));
      s.result=null;
    }
  }
});
test("gear, forged weapons, skill energy and evolution alter combat; unavailable actions spend nothing",()=>{
  const s=newForge();
  for(const [slot,id] of [["form",1],["weapon",1],["gear",1]]) assert(!fitForge(s,slot,id));
  assert(!upgradeForge(s));assert(startForge(s));
  const original=JSON.stringify(s);
  assert.equal(actForge(s,"nova"),null);assert.equal(actForge(s,"mend"),null);
  assert.equal(JSON.stringify(s),original);
  assert(actForge(s,"pulse").hit>forgeAttack(s));
  const energy=s.battle.energy,turn=s.battle.turn;
  assert.equal(actForge(s,"pulse"),null);assert.equal(s.battle.turn,turn);
  actForge(s,"guard");assert(s.battle.energy>energy);
  const saved=JSON.parse(JSON.stringify(s));
  actForge(saved,"strike");actForge(s,"strike");
  assert.equal(JSON.stringify(saved),JSON.stringify(s));

  const veteran={...newForge(),cleared:5,xp:67,alloy:9};
  assert(fitForge(veteran,"weapon",1));
  const damage=forgeAttack(veteran);
  assert(upgradeForge(veteran));assert.equal(veteran.alloy,6);assert(forgeAttack(veteran)>damage);
  assert(fitForge(veteran,"gear",1));assert(fitForge(veteran,"form",2));startForge(veteran);
  assert.equal(veteran.battle.hp,47);assert(!upgradeForge(veteran));assert(!fitForge(veteran,"gear",2));
  veteran.battle.hp=25;
  const mend=actForge(veteran,"mend");assert(mend.healed>0);assert.equal(mend.taken,0);
});
test("defeat keeps equipment, retries do not duplicate first-clear rewards, invalid battle snapshots are rejected",()=>{
  const s=newForge();
  fight(s);assert.equal(s.alloy,3);
  s.result=null;s.stage=0;
  fight(s);assert.equal(s.cleared,1);assert.equal(s.alloy,5);assert.equal(s.xp,9);
  s.result=null;s.stage=1;assert(fitForge(s,"gear",1));
  startForge(s);s.battle.hp=1;
  assert(!checkProfile(profile({...s,battle:{...s.battle,energy:100}})));
  actForge(s,"strike");assert.equal(s.result.hp,0);assert(checkProfile(profile(s)));
  assert.equal(s.alloy,5);assert.equal(s.gear,1);assert.equal(s.cleared,1);
  assert(!checkProfile(profile({...s,result:{...s.result,enemy:0}})));
  assert(!checkProfile(profile({...s,weapon:2})));
  s.result=null;assert(startForge(s));assert(s.battle.hp>1);
});
