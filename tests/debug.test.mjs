import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const root=new URL("../",import.meta.url);
const debugSource=readFileSync(new URL("shared/debug.js",root),"utf8");

function boot(globals="") {
  const context=createContext({window:{},console:{info(){}}});
  if (globals) runInContext(globals,context,{filename:"fixture.js"});
  runInContext(debugSource,context,{filename:"shared/debug.js"});
  return {context,api:runInContext("window.__arcade",context)};
}

test("每个游戏页最后都加载调试后门",()=>{
  const pages=readdirSync(new URL("pages/",root)).filter(name=>name.endsWith(".html"));
  assert.equal(pages.length,18);
  for(const name of pages){
    const html=readFileSync(new URL("pages/"+name,root),"utf8");
    const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(scripts.at(-1),"../shared/debug.js",name+" 的最后一个脚本应为后门");
    assert.equal(scripts.filter(src=>src==="../shared/debug.js").length,1,name+" 不应重复加载");
  }
});

test("没有游戏数据时后门也不抛错",()=>{
  const {context,api}=boot();
  assert.equal(typeof api.solve,"function");
  assert.ok(api.help().includes("__arcade"));
  assert.equal(api.solution(),null);
  assert.equal(api.answers(),null);
  assert.equal(api.next(),null);
  assert.equal(api.solve().ok,false);
  const snapshot=api.snapshot();
  assert.equal(snapshot.info.won,false);
  assert.equal(runInContext("window.arcadeDebug===window.__arcade",context),true);
});

test("棋盘类：能读到答案、指出下一格、直接过关",()=>{
  const {context,api}=boot(`
    let map={n:2,answer:[1,0,2,3]};
    let spec={mode:"Circuit",n:2,name:"星图接线",id:1,sector:0,level:1};
    let state={turns:[0,0,0,0],history:[],moves:0,hints:0};
    let view={won:false};
    let profile={current:"c0",records:{}};
    let rewardText="";
    let updates=0;
    function update(){updates++;view={won:state.turns.every((value,index)=>value===map.answer[index])};}
    function save(){}
    function awardRound(){return "本局 40 分";}
  `);
  assert.equal(api.info().mode,"Circuit");
  assert.equal(api.family(),"grid");
  assert.deepEqual([...api.solution().turns],[1,0,2,3]);
  const step=api.next();
  assert.equal(step.index,0);
  assert.equal(step.row,1);
  assert.equal(step.col,1);
  assert.equal(step.expected,1);
  const result=api.solve();
  assert.equal(result.ok,true);
  assert.deepEqual([...runInContext("state.turns",context)],[1,0,2,3]);
  assert.ok(runInContext("updates",context)>0);
});

test("方格数织：后门给出的答案能直接通关",()=>{
  const context=createContext({window:{},console:{info(){}},URL,URLSearchParams,
    location:new URL("index.html",root),matchMedia:()=>({}),
    document:{currentScript:{src:new URL("shared/core.js",root).href}}});
  runInContext(readFileSync(new URL("shared/catalog.js",root),"utf8"),context,{filename:"shared/catalog.js"});
  runInContext(readFileSync(new URL("shared/core.js",root),"utf8"),context,{filename:"shared/core.js"});
  runInContext(readFileSync(new URL("games/nonogram/puzzle.js",root),"utf8"),context,{filename:"games/nonogram/puzzle.js"});
  runInContext(`
    let spec=chartSpec("p1-1");
    let map=puzzles.Picture.generate(spec);
    let state={turns:map.initial.slice(),history:[],moves:0,hints:0};
    let view={won:false};
    let profile={current:"p1-1",records:{}};
    let rewardText="";
    function update(){view=puzzles.Picture.read(map,state.turns);}
    function save(){}
    function awardRound(){return "本局 160 分";}
  `,context);
  runInContext(debugSource,context,{filename:"shared/debug.js"});
  const api=runInContext("window.__arcade",context);
  assert.equal(api.solution().turns.length,16);
  assert.equal(api.solve().ok,true);
  assert.equal(runInContext("view.won",context),true);
});

test("字段类：数字连线的路径可以直接写入并过关",()=>{
  const {context,api}=boot(`
    let map={n:2,path:[0,1,3]};
    let spec={mode:"Route",n:2,name:"数字连线",id:1,sector:0,level:1};
    let state={path:[0],moves:0,hints:0};
    let won=false,key="r1-1";
    let profile={current:"r1-1",records:{}};
    let roundGame={solved:(board,progress)=>progress.path.length===board.path.length};
    function saveAndRender(){won=roundGame.solved(map,state);}
  `);
  assert.equal(api.family(),"round");
  const result=api.solve();
  assert.equal(result.ok,true);
  assert.deepEqual([...runInContext("state.path",context)],[0,1,3]);
});

test("章节类：solve 给出原因，snapshot 仍能看到进度",()=>{
  const {api}=boot(`let run={phase:"board",cells:[1,2]};let spec={mode:"Echo",n:5};let state={moves:3};`);
  const result=api.solve();
  assert.equal(result.ok,false);
  assert.match(result.reason,/章节/);
  const snapshot=api.snapshot();
  assert.equal(snapshot.run.phase,"board");
  assert.deepEqual([...snapshot.run.cells],[1,2]);
});

test("后门能列出答案字段，并保留原始对象引用",()=>{
  const {api}=boot(`let map={n:3,secret:[1,2,0],path:[0,1,2],answer:[1,0]};let spec={mode:"Code",n:3};`);
  const answers=api.answers();
  assert.deepEqual([...answers.secret],[1,2,0]);
  assert.deepEqual([...answers.answer],[1,0]);
  assert.equal(api.map.secret.length,3);
});

test("方格数织：画叉的空格不算错，填错时给出正确动作",()=>{
  const context=createContext({window:{},console:{info(){}},URL,URLSearchParams,
    location:new URL("index.html",root),matchMedia:()=>({}),
    document:{currentScript:{src:new URL("shared/core.js",root).href}}});
  for (const file of ["shared/catalog.js","shared/core.js","games/nonogram/puzzle.js"]) {
    runInContext(readFileSync(new URL(file,root),"utf8"),context,{filename:file});
  }
  runInContext(`
    let spec=chartSpec("p1-1");
    let map=puzzles.Picture.generate(spec);
    let state={turns:map.target.map(t=>t?1:2),history:[],moves:0,hints:0};
    let view={won:false};
    let profile={current:"p1-1",records:{}};
    let rewardText="";
    function update(){view=puzzles.Picture.read(map,state.turns);}
    function save(){}
    function awardRound(){return "";}
  `,context);
  runInContext(debugSource,context,{filename:"shared/debug.js"});
  const api=runInContext("window.__arcade",context);
  assert.equal(api.next(),null,"黑格填色、空格画叉都正确时不应再提示");
  const black=runInContext("map.target.findIndex(Boolean)",context);
  const blank=runInContext("map.target.findIndex(t=>!t)",context);
  runInContext(`state.turns[${black}]=0;`,context);
  const fill=api.next();
  assert.equal(fill.index,black);
  assert.equal(fill.action,"填色");
  runInContext(`state.turns=map.target.map(t=>t?1:2);state.turns[${blank}]=1;`,context);
  const clear=api.next();
  assert.equal(clear.index,blank);
  assert.equal(clear.action,"清空");
});