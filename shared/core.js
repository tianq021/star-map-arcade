"use strict";
const $=id=>document.getElementById(id);
const directions=["上","右","下","左"];
const oldKey="star-route.puzzle.v1",storageKey="star-route.puzzle.v3";
function routeParam(name){
  return new URLSearchParams(location.hash.slice(1)).get(name)??new URL(location.href).searchParams.get(name);
}
const trialKey=routeParam("sandbox");
const sandbox=trialKey!==null;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function neighbor(index,dir,n){
  if(dir===0)return index>=n?index-n:-1;
  if(dir===1)return index%n<n-1?index+1:-1;
  if(dir===2)return index+n<n*n?index+n:-1;
  return index%n?index-1:-1;
}
const projectRoot = new URL("../", document.currentScript.src);
function gamePage(mode) {
  return new URL(games[mode].page, projectRoot);
}

const puzzles = Object.create(null);
function gameURL(key, trial=false){
  const s=chartSpec(key);
  const url=gamePage(s.mode);
  url.hash=new URLSearchParams({[trial?"sandbox":"chart"]:key}).toString();
  return url.href;
}
