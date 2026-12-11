import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const root=new URL("../",import.meta.url);
const context=createContext({URL,URLSearchParams,location:new URL("index.html",root),
  document:{currentScript:{src:new URL("shared/core.js",root).href}},matchMedia:()=>({})});
for (const file of ["shared/catalog.js","shared/core.js","games/nonogram/puzzle.js"]) {
  runInContext(readFileSync(new URL(file,root),"utf8"),context,{filename:file});
}
const {chartSpec,checkProfile,puzzles}=runInContext("({chartSpec,checkProfile,puzzles})",context);
const Picture=puzzles.Picture;

const boards=[];
for(let tier=1;tier<=4;tier++)for(let id=1;id<=18;id++){
  const key="p"+tier+"-"+id,spec=chartSpec(key);
  boards.push({key,spec,map:Picture.generate(spec)});
}

test("方格数织：填满黑格就过关，多画了叉也不影响判定",()=>{
  for(const {map,spec} of boards){
    assert.deepEqual(map,Picture.generate(spec),"同一图号应生成同一张图");
    assert(Picture.read(map,map.target.map(t=>t?1:0)).won);
    assert(Picture.read(map,map.target.map(t=>t?1:2)).won);
  }
});

test("方格数织：把所有空格画叉也能过关，未填的黑格由排除法补上",()=>{
  for(const {map} of boards){
    const crossOnly=map.target.map(t=>t?0:2);
    const result=Picture.read(map,crossOnly);
    assert(result.won,"空格全部画叉应判定过关");
    assert(result.eliminated,"应标记为排除法完成");
    assert.deepEqual(result.marks,crossOnly,"read 不应改写传入的进度");
  }
});

test("方格数织：漏画、画错、填错都不算过关",()=>{
  const {map}=boards[0];
  const blanks=map.target.flatMap((t,i)=>t?[]:[i]),blacks=map.target.flatMap((t,i)=>t?[i]:[]);
  const crossOnly=map.target.map(t=>t?0:2);

  const missed=crossOnly.slice();missed[blanks[0]]=0;
  assert(!Picture.read(map,missed).won,"漏掉一个空格的叉不应过关");

  const wrongCross=map.target.map(t=>t?0:2);wrongCross[blacks[0]]=2;
  assert(!Picture.read(map,wrongCross).won,"把黑格画叉不应过关");

  const wrongPaint=map.target.map(t=>t?1:0);wrongPaint[blanks[0]]=1;
  assert(!Picture.read(map,wrongPaint).won,"往空格里填色不应过关");

  const partial=map.target.map((t,i)=>t&&i===blacks[0]?1:0);
  assert(!Picture.read(map,partial).won,"只填一部分黑格不应过关");
});

test("方格数织：画叉的存档可以通过校验，非法标记会被拒绝",()=>{
  const {key,map}=boards.find(({key})=>key==="p1-1");
  const profile=()=>({version:4,current:key,roam:"1-1",sessions:{},records:{}});
  const crossOnly=map.target.map(t=>t?0:2);
  const session={turns:crossOnly,history:[],moves:crossOnly.filter(v=>v===2).length,hints:0};

  let save=profile();save.sessions[key]=session;
  assert(checkProfile(save),"全画叉的进度应可保存");

  save=profile();save.sessions[key]={...session,turns:map.target.map(t=>t?1:0)};
  assert(checkProfile(save),"填色的进度应可保存");

  for(const bad of [3,-1,1.5]){
    save=profile();save.sessions[key]={...session,turns:crossOnly.map((v,i)=>i===0?bad:v)};
    assert(!checkProfile(save),"非法标记 "+bad+" 应被拒绝");
  }
});
