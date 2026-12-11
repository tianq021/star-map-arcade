import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const root=new URL("../",import.meta.url);
const readPage=name=>readFileSync(new URL(name,root),"utf8");

test("每个游戏页都加载插画和背景脚本，且调试后门仍在最后",()=>{
  const pages=readdirSync(new URL("pages/",root)).filter(name=>name.endsWith(".html"));
  assert.equal(pages.length,18);
  for(const name of pages){
    const html=readPage("pages/"+name);
    const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(scripts.filter(src=>src==="../shared/illustrations.js").length,1,name+" 应加载一次插画");
    assert.equal(scripts.filter(src=>src==="../shared/backdrop.js").length,1,name+" 应加载一次背景");
    assert.ok(scripts.indexOf("../shared/illustrations.js")<scripts.indexOf("../shared/backdrop.js"),name+" 插画应先于背景");
    assert.equal(scripts.at(-1),"../shared/debug.js",name+" 的最后一个脚本仍应是调试后门");
  }
});

test("大厅先载入插画再启动封面动画",()=>{
  const html=readPage("index.html");
  const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(match=>match[1]);
  assert.ok(scripts.includes("shared/illustrations.js"));
  assert.ok(scripts.indexOf("shared/illustrations.js")<scripts.indexOf("lobby/covers.js"));
});

test("插画注册表覆盖全部 18 个玩法且配色齐全",()=>{
  const context=createContext({});
  runInContext(readFileSync(new URL("shared/catalog.js",root),"utf8"),context,{filename:"shared/catalog.js"});
  runInContext(readFileSync(new URL("shared/illustrations.js",root),"utf8"),context,{filename:"shared/illustrations.js"});
  const modes=runInContext("Object.keys(games)",context);
  const art=runInContext("illustrations",context);
  assert.equal(modes.length,18);
  for(const mode of modes){
    assert.ok(art[mode],mode+" 缺少背景插画");
    assert.equal(typeof art[mode].draw,"function",mode+" 的插画应可绘制");
    assert.match(art[mode].center,/^#[0-9a-f]{6}$/i,mode+" 缺少中心色");
    assert.match(art[mode].edge,/^#[0-9a-f]{6}$/i,mode+" 缺少边缘色");
  }
});

test("没有对应插画时背景脚本安静退出",()=>{
  const context=createContext({window:{},console:{info(){}},document:{body:{dataset:{}}}});
  runInContext(readFileSync(new URL("shared/backdrop.js",root),"utf8"),context,{filename:"shared/backdrop.js"});
  assert.equal(runInContext("window.__backdrop",context),undefined,"未知玩法不应挂载背景");
});
