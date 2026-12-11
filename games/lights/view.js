"use strict";
const gridView={
  guide:()=>"点击一盏灯，它和上下左右的邻灯会一起翻面。让所有灯熄灭。",
  success:"灯已全部熄灭。",
  metricLabel:"剩余亮灯",
  hintVerb:()=>"翻动",
  diagnostics:()=>({lamps:view.lamps}),
  buildTile(tile,i){
    const coin=span("coin");coin.append(span("lamp"),span("lamp on"));tile.append(coin);
  },
  drawTile(tile,i,prev,action){
    tile.style.setProperty("--wait",prev&&action!==i?"65ms":"0ms");
    tile.classList.toggle("lampOn",view.lamps[i]);if(prev&&action===i)ring(tile,"#f5c77f");
    return view.lamps[i]?"，亮灯":"，已熄灭";
  },
  meter(){
    const max=map.n**2,on=view.lamps.filter(Boolean).length;
    return {value:max-on,max,display:on+" / "+max};
  }
};
