import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const root=new URL("../",import.meta.url);
const context=createContext({URL,URLSearchParams,location:new URL("index.html",root),
  document:{currentScript:{src:new URL("shared/core.js",root).href}},matchMedia:()=>({})});
for (const file of ["shared/catalog.js","shared/core.js","games/lights/puzzle.js"]) {
  runInContext(readFileSync(new URL(file,root),"utf8"),context,{filename:file});
}
const {chartSpec,puzzles,lightPresses,lightHint}=runInContext(
  "({chartSpec,puzzles,lightPresses,lightHint})",context);

const keys=["f1-1","f1-2","f2-1","f2-3","f3-1","f3-4","f4-1"];
const boards=keys.map(key=>({key,spec:chartSpec(key),map:puzzles.Lights.generate(chartSpec(key))}));

test("十字翻灯：开局本身不是通关状态",()=>{
  for(const {map,key} of boards){
    const result=puzzles.Lights.read(map,map.initial);
    assert.equal(result.won,false,key+" 开局不应已经过关");
  }
});

test("十字翻灯：每张图都保证有全部熄灭的解",()=>{
  for(const {map,key} of boards){
    assert.deepEqual(map,puzzles.Lights.generate(chartSpec(key)),key+" 同图应生成同一灯阵");
    const press=lightPresses(map.target,map.n);
    assert.ok(press,key+" 应有熄灯解");
    const turns=Array(map.n**2).fill(0);
    for(const cell of press) turns[cell]++;
    const result=puzzles.Lights.read(map,turns);
    assert.equal(result.won,true,key+" 熄灯后应过关");
    assert.equal(result.allOff,true);
    assert.equal(result.allOn,false);
  }
});

test("十字翻灯：全部点亮同样算过关",()=>{
  let verified=0;
  for(const {map,key} of boards){
    const press=lightPresses(map.target.map(v=>!v),map.n);
    if(!press) continue;
    const turns=Array(map.n**2).fill(0);
    for(const cell of press) turns[cell]++;
    const result=puzzles.Lights.read(map,turns);
    assert.equal(result.won,true,key+" 全部点亮应过关");
    assert.equal(result.allOn,true);
    verified++;
  }
  assert.ok(verified>0,"至少应有一张图存在全部点亮的解");
});

test("十字翻灯：差一盏灯不算过关，点同一格两次等于没点",()=>{
  const map=boards[0].map,n=map.n,size=n**2;
  const target=map.target;
  const zero=puzzles.Lights.read(map,Array(size).fill(0));
  assert.deepEqual([...zero.lamps],[...target]);
  const twice=Array(size).fill(0);twice[3]=2;
  assert.deepEqual([...puzzles.Lights.read(map,twice).lamps],[...target],"同一格点两次应回到原状");
  // 在熄灯解上多翻一下：一定不是全灭也不是全亮，因此不过关。
  const turns=Array(size).fill(0);
  for(const cell of lightPresses(target,n)) turns[cell]++;
  turns[0]++;
  const result=puzzles.Lights.read(map,turns);
  assert.equal(result.won,false,"多翻一下不应过关");
  assert.ok(!result.allOff&&!result.allOn);
  assert.ok(result.lit>0&&result.lit<size);
});

test("十字翻灯：提示按键能一步步走到某个解",()=>{
  for(const {map,key} of boards.slice(0,4)){
    let turns=Array(map.n**2).fill(0),steps=0;
    while(!puzzles.Lights.read(map,turns).won){
      const press=lightHint(puzzles.Lights.read(map,turns).lamps,map.n);
      assert.ok(press>=0,key+" 提示应给出按键");
      turns[press]++;steps++;
      assert.ok(steps<200,key+" 提示不应打转");
    }
    const result=puzzles.Lights.read(map,turns);
    assert.ok(result.allOff||result.allOn,key+" 应停在两种解之一");
  }
});
