import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInContext,createContext} from "node:vm";

const root=new URL("../",import.meta.url);
const ctx=createContext({URL,URLSearchParams,location:root,document:{currentScript:{src:new URL("shared/core.js",root).href}},matchMedia:()=>({})});
for(const file of ["shared/catalog.js","shared/core.js","games/moss-delve/puzzle.js"]){
  runInContext(readFileSync(new URL(file,root),"utf8"),ctx,{filename:file});
}
const {newDelve,delveMap,delveWalk,delveAct,delvePack,delveWays,delveHull,delveThreat,delveIntent,
  delveAttacks,delveBit,delveUsed,checkProfile}=runInContext(
  "({newDelve,delveMap,delveWalk,delveAct,delvePack,delveWays,delveHull,delveThreat,delveIntent,delveAttacks,delveBit,delveUsed,checkProfile})",ctx);
function accepts(s){
  return checkProfile({version:4,current:"z1-1",roam:"1-1",sessions:{"z1-1":s},records:{}});
}

test("seeded floors have twelve connected rooms, a nearby rack and reachable keeper and exit",()=>{
  const layouts=new Set(),enemies=new Set(),relics=new Set();
  for(let seed=0;seed<80;seed++) for(let floor=0;floor<4;floor++){
    const m=delveMap(seed,floor);
    assert.deepEqual(m,delveMap(seed,floor));
    assert.equal(new Set(m.cells).size,12);
    if(!floor) assert(m.links[0].includes(5)||m.links[0].some(v=>m.links[v].includes(5)));
    const seen=new Set([0]);for(const v of seen) for(const w of m.links[v]){
      assert(m.links[w].includes(v));
      const a=m.cells[v],b=m.cells[w];
      assert.equal(Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4)),1);
      seen.add(w);
    }
    assert.equal(seen.size,12);layouts.add(m.cells.join());enemies.add(m.kinds.join());relics.add(m.relic);
  }
  assert(layouts.size>250);assert.equal(enemies.size,6);assert.equal(relics.size,3);
});

function nextAction(s,m,preferStaff){
  if(s.fight){
    const foe=delveThreat(s,m),intent=delveIntent(s,foe),a=delveAttacks(s,intent);
    if(s.fight.hp<=a.hit) return ["act","hit"];
    if(s.focus>=a.cost && s.fight.hp<=a.art) return ["act","art"];
    if(s.fight.hp<=a.counter) return ["act","guard"];
    if(s.hp<9 && s.potions && intent.damage<8) return ["act","potion"];
    if(intent.damage>=5 && s.focus<a.cost) return ["act","guard"];
    return ["act",s.focus>=a.cost?"art":"hit"];
  }
  if(preferStaff && s.staff && !s.weapon) return ["pack","weapon",1];
  if(s.scrolls && s.ranks[s.weapon]<3) return ["pack","tune"];
  if(s.hp<=delveHull(s)-10 && s.potions) return ["act","potion"];
  if(s.at===8 && !delveUsed(s,8) && (s.hp<delveHull(s)||s.focus<5)) return ["act","spring"];
  if(s.at===10 && !delveUsed(s,10) && s.hp>9 && s.ranks[s.weapon]<3) return ["act","offer"];
  const ways=delveWays(s,m), desired=[5,6,7,9,11,10,3,4,8,2,1];
  const target=desired.find(id=>ways[id]>=0 && !(s.visited&delveBit(id)));
  if(target!==undefined) return ["walk",target];
  if(s.at!==1 && ways[1]>=0 && delveUsed(s,2)) return ["walk",1];
  return ["act","descend"];
}

test("sword and staff expeditions can clear four floors through legal actions and restore every turn",()=>{
  for(const staff of [false,true]) for(const seed of [1,5,72,1266,0xffffffff]){
    let s=newDelve(seed),m=delveMap(seed,0);
    for(let i=0;i<400 && s.phase==="explore";i++){
      const before=s.floor,[action,id,value]=nextAction(s,m,staff);
      const ok=action==="walk"?delveWalk(s,m,id):action==="pack"?delvePack(s,id,value):delveAct(s,m,id);
      assert(ok,[seed,s.floor,s.at,action,id].join(" / "));
      assert(accepts(s));
      s=JSON.parse(JSON.stringify(s));
      if(s.floor!==before)m=delveMap(seed,s.floor);
    }
    assert.equal(s.phase,"won",seed+" / "+staff+" / "+s.note);
    assert.equal(s.floor,3);assert(delveUsed(s,2));assert(s.ranks[Number(staff)]>=2);
    assert(!delveAct(s,m,"descend"));assert(!delveWalk(s,m,0));
  }
});

test("retreat preserves a hostile room as a barrier, and loot and shrine rewards cannot be collected twice",()=>{
  const seed=[0,1,2,3,4,5,6,7].find(i=>delveMap(i,0).links[0].includes(5));
  const s=newDelve(seed),m=delveMap(seed,0);
  assert(!delveWalk(s,m,1));assert(!delveAct(s,m,"descend"));
  assert(delveWalk(s,m,5));assert(s.staff);
  assert(delveWalk(s,m,0));assert(delveWalk(s,m,5));assert.equal(s.scrolls,0);
  const graph={...m,links:[[2],[2],[0,1,10],[],[],[],[],[],[],[],[2],[]]};
  s.at=0;s.visited=1;
  assert(delveWalk(s,graph,2));assert(!delvePack(s,"weapon",1));
  assert(delveAct(s,graph,"flee"));assert.equal(s.at,0);assert.equal(s.hp,22);
  assert(!delveWalk(s,graph,10));
  assert(delveWalk(s,graph,2));assert.equal(s.fight.hp,delveThreat(s,m).hp);
  s.fight.hp=1;assert(delveAct(s,graph,"hit"));assert(delveWalk(s,graph,10));
  assert(delveAct(s,graph,"offer"));assert(!delveAct(s,graph,"offer"));assert.equal(s.scrolls,1);
});
test("defeat freezes the run and validators reject invalid equipment and combat states",()=>{
  const s=newDelve(1),m=delveMap(1,0);
  s.at=2;s.visited|=4;s.hp=1;s.fight={hp:12,turn:0,back:0};
  assert(accepts(s));assert(!accepts({...s,weapon:1}));
  assert(!accepts({...s,fight:{...s.fight,back:2}}));
  assert(delveAct(s,m,"hit"));assert.equal(s.phase,"lost");assert(accepts(s));
  assert(!delveAct(s,m,"potion"));assert(!delvePack(s,"tune"));
  const fresh=newDelve(2);assert.equal(fresh.hp,24);assert.equal(fresh.staff,false);
});
