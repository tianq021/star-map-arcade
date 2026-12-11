"use strict";

const glass=$("glass"),ink=glass.getContext("2d");
const baseline=120,inkBlue="#2f5376",slotX=[170,330,490],codes=["1011010","1100110","1010110"];
const hand=[[-52,8],[-38,-9],[-45,4],[-28,-2],[-20,-6],[-24,3],[-11,-4],[-6,3],[2,-4],[9,1],[19,-5],[14,3],[38,-1],[51,-7]];
function penLine(c,points,color,width=1){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function printed(c,text,x,y,size=13,color="#586356",font="serif"){
  c.fillStyle=color;c.font=size+"px "+font;c.fillText(text,x,y);
}
function sheet(c,x,y,w,h,fill){
  c.fillStyle="#414e4033";c.fillRect(x+3,y+4,w,h);c.fillStyle=fill;c.fillRect(x,y,w,h);
  c.strokeStyle="#9a9b80";c.lineWidth=.8;c.strokeRect(x+.5,y+.5,w-1,h-1);
}
function stamp(c,x,y,word){
  c.save();c.translate(x,y);c.rotate(-.12);c.strokeStyle="#a75f46";c.lineWidth=1.4;
  c.strokeRect(-26,-10,52,21);c.strokeRect(-23,-7.5,46,16);printed(c,word,-17,5,12,"#9c5944");c.restore();
}
function codeMark(c,x,y,bits,top){
  for(let i=0;i<bits.length;i++){
    const dx=x+(i-3)*11;
    if(bits[i]==="1"){
      c.fillStyle=top?"#3f5952":"#60735d";c.beginPath();
      c.arc(dx,y,4.3,top?Math.PI:0,top?Math.PI*2:Math.PI);c.fill();
    }else penLine(c,[[dx-2,y+(top?-2:2)],[dx+2,y+(top?-2:2)]],"#a8a993");
  }
}
function crack(c,x,y,variant,color,width=2){
  c.save();c.translate(x,y);
  const center=[[-41,13],[-26,6],[-20,8],[-7,-2],[4,-1],[15,-11],[23,-10],[40,-17]];
  const upper=variant===0?[[-7,-2],[-12,-15],[-18,-18]]:[[-7,-2],[-5,-15],[-9,-20]];
  const lower=variant===2?[[15,-11],[24,0],[34,3]]:[[15,-11],[15,1],[22,6]];
  for(const points of [center,upper,lower])penLine(c,points,color,width);
  c.restore();
}
function signature(c,x,y,type=1){
  c.save();c.translate(x,y);
  if(type===1)penLine(c,hand,inkBlue,2);
  else if(type===0)penLine(c,[[-11,5],[-6,-4],[2,0],[9,-6]],inkBlue,2);
  else penLine(c,[[-11,-3],[-2,-2],[4,6],[10,3]],inkBlue,2);
  c.restore();
}
function background(c){
  c.fillStyle="#bac2ad";c.fillRect(0,0,660,229);
  for(let x=0;x<=660;x+=18)penLine(c,[[x,0],[x,229]],"#708a741d");
  for(let y=0;y<=229;y+=18)penLine(c,[[0,y],[660,y]],"#708a741d");
  for(let x=12;x<650;x+=9)penLine(c,[[x,218],[x,218+(x%45===12?7:3)]],"#687c6d88");
}
function standalone(c,id,flipped){
  if(id===undefined){
    sheet(c,168,41,324,147,"#d7c9a4");penLine(c,[[168,41],[330,125],[492,41]],"#a59370",1.8);
    stamp(c,330,134,"待检");return;
  }
  const doc=paperDocs[id];
  c.save();c.translate(330,112);c.rotate(-.025);
  sheet(c,-192,-79,384,159,flipped?"#e7dfc1":"#f7edcf");
  c.fillStyle=doc.color;c.fillRect(-192,-79,9,158);
  printed(c,flipped?"背 面  /  "+doc.kind:doc.kind,-161,-49,13,doc.color);
  printed(c,doc.name,-161,-18,24,"#414e43");
  penLine(c,[[-161,-6],[158,-6]],"#8b927c");
  printed(c,doc.date,-158,27,21,doc.color);
  for(let i=0;i<3;i++)penLine(c,[[-158,40+i*7],[-48+i*6,40+i*7]],"#b0ac92");
  if(id===0)signature(c,79,30);
  if(id===1||id===3){codeMark(c,80,30,codes[2],id===1);penLine(c,[[33,30],[126,30]],"#9b9c83");}
  if(id===2||id===5)crack(c,80,32,1,"#635f52");
  if(id===4){penLine(c,[[50,22],[56,19],[62,25]],inkBlue,2);penLine(c,[[72,36],[79,29],[85,32]],inkBlue,2);}
  if(id===0||id===4)for(const y of [-42,44]){c.fillStyle="#b4bba7";c.beginPath();c.arc(-173,y,4.5,0,Math.PI*2);c.fill();}
  if(flipped)stamp(c,125,-47,"查验");
  c.restore();
}
function plate(c,pair,offset){
  const x=80+5*offset,y=baseline;
  sheet(c,55,49,550,136,"#eee7ca");
  const labels=[["左侧断墨","中央断墨","右侧断墨"],["19:34","19:48","20:06"],["19:27  展板","19:42  空框","20:15  画架"]][pair];
  for(let k=0;k<3;k++){
    const sx=slotX[k];
    c.strokeStyle="#b2b19b";c.strokeRect(sx-61,80,122,68);
    if(pair===0){
      c.save();c.beginPath();c.arc(sx,y,10,0,2*Math.PI);c.clip();signature(c,sx,y,k);c.restore();
    }else if(pair===1)codeMark(c,sx,y,codes[k],false);
    else crack(c,sx,y,k,"#646a58",2.7);
    c.textAlign="center";printed(c,labels[k],sx,169,14);c.textAlign="left";
  }
  c.save();c.translate(x,y);
  if(pair===0){
    const paper=new Path2D();paper.rect(-70,-72,140,88);paper.moveTo(10,0);paper.arc(0,0,10,0,Math.PI*2);
    c.fillStyle="#f8ebca";c.fill(paper,"evenodd");
    c.save();c.clip(paper,"evenodd");signature(c,0,0);c.restore();
    c.strokeStyle="#9f9679";c.strokeRect(-70,-72,140,88);c.beginPath();c.arc(0,0,10,0,2*Math.PI);c.stroke();
    printed(c,"离岗人签字",-53,-43,14);penLine(c,[[-53,-31],[50,-31]],"#bbab87");
  }else if(pair===1){
    sheet(c,-57,-67,114,67,"#e2e7d1");printed(c,"林岚 · 底卡",-40,-39,14);
    codeMark(c,0,0,codes[2],true);
  }else{
    c.fillStyle="#f6eed344";c.fillRect(-63,-63,126,94);c.strokeStyle="#9e9680";c.strokeRect(-63,-63,126,94);
    printed(c,"原画拓片",-43,-38,14);c.setLineDash([4,3]);crack(c,0,0,1,"#a25542",2);c.setLineDash([]);
  }
  c.restore();
}
function drawEvidence(run,flipped){
  if(!ink||!glass.clientWidth)return;
  const width=Math.ceil(glass.clientWidth*Math.min(2,window.devicePixelRatio||1)),height=Math.round(width*229/660);
  if(glass.width!==width||glass.height!==height){glass.width=width;glass.height=height;}
  ink.setTransform(width/660,0,0,height/229,0,0);background(ink);
  const pair=selectedPaperPair(run.tray);
  if(pair>=0)plate(ink,pair,run.offset);
  else if(run.tray.length===2){
    for(let i=0;i<2;i++){
      ink.save();ink.translate(i?218:-80,i?34:16);ink.scale(.77,.77);standalone(ink,run.tray[i],flipped);ink.restore();
    }
  }else standalone(ink,run.tray[0],flipped);
}
