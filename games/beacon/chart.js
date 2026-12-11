"use strict";

const sea=$("sea"), pen=sea.getContext("2d");
const seaWidth=760,seaHeight=430,origin=[380,196];
const shoals=[[87,296,38,9],[109,299,24,5],[587,51,27,7],[610,54,14,4],[682,320,39,9],[653,332,20,6],[180,66,19,5]];
const island=[[-77,12],[-63,2],[-50,-2],[-33,-16],[-12,-18],[3,-13],[19,-19],[38,-10],[52,-7],[63,4],[78,12],[67,22],[43,25],[24,33],[-4,36],[-28,29],[-57,26]];
let underlay;
function shape(ctx,points,fill,stroke,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(fill)ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function oval(ctx,x,y,rx,ry,fill,stroke){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke();}
}
function seaPoint(lane,progress){
  const angle=coast[lane].angle,outer=lane===2?198:351,inner=lane===2?63:83;
  const r=outer+(inner-outer)*progress;
  return [origin[0]+Math.cos(angle)*r,origin[1]+Math.sin(angle)*r];
}
function buildUnderlay(){
  const layer=document.createElement("canvas");layer.width=1520;layer.height=860;
  const c=layer.getContext("2d");c.scale(2,2);
  const water=c.createRadialGradient(363,204,20,365,208,458);
  water.addColorStop(0,"#30656a");water.addColorStop(.58,"#204851");water.addColorStop(1,"#102f3a");
  c.fillStyle=water;c.fillRect(0,0,760,430);
  const rng=random(739123);
  for(let i=0;i<780;i++){
    const x=rng()*760,y=rng()*430,w=2+rng()*14;
    shape(c,[[x,y],[x+w*.4,y-1],[x+w,y]],null,i%4?"#97bcaa19":"#9bc9b033",.7);
  }
  for(let x=20;x<750;x+=40)shape(c,[[x,12],[x,418]],null,"#b3cbb314",.7);
  for(let y=15;y<425;y+=40)shape(c,[[12,y],[748,y]],null,"#b3cbb314",.7);
  for(const [x,y,rx,ry] of shoals){
    for(let j=3;j>=0;j--)oval(c,x,y+1,rx+j*6,ry+j*3,j===0?"#597777":null,"#92b2a630");
    shape(c,[[x-rx,y+2],[x-rx*.55,y-ry*.7],[x-2,y-ry],[x+rx*.32,y-ry*.25],[x+rx*.62,y-ry*.4],[x+rx,y+2],[x+rx*.4,y+ry*.46],[x-rx*.7,y+ry*.6]],"#3a5355","#98aaa0");
  }
  for(let n=1;n<=5;n++){
    const pts=island.map(([x,y])=>[380+x*(1+n*.19),213+y*(1+n*.27)]);
    shape(c,[...pts,pts[0]],null,"#9bbbaa3f",1);
  }
  // Timber walkways connect the tide platforms to the keep.
  coast.forEach((side,i)=>{
    const dock=seaPoint(i,1.02),land=[[335,216],[425,216],[386,237]][i];
    shape(c,[land,dock],null,"#283e41",6);shape(c,[land,dock],null,"#a69573",3);
    for(let k=1;k<8;k++){
      const x=land[0]+(dock[0]-land[0])*k/8,y=land[1]+(dock[1]-land[1])*k/8;
      shape(c,[[x-2,y+1],[x+2,y-1]],null,"#635e4e",1);
    }
  });
  c.setLineDash([4,8]);
  coast.forEach((_,i)=>shape(c,[seaPoint(i,0),seaPoint(i,1)],null,"#b3d4c376",1.4));
  c.setLineDash([]);
  for(const [x,y,label] of [[41,66,"西 汊"],[663,66,"东 礁"],[404,393,"南 湾"]]){
    c.fillStyle="#c2d6c4";c.font="15px 'Microsoft YaHei',sans-serif";c.fillText(label,x,y);
  }
  c.strokeStyle="#b2c4ab55";c.strokeRect(9.5,9.5,741,411);
  for(let x=20;x<747;x+=10){const h=x%50===0?6:3;shape(c,[[x,10],[x,10+h]],null,"#adbeab88");}
  for(let y=20;y<414;y+=10){const w=y%50===0?6:3;shape(c,[[10,y],[10+w,y]],null,"#adbeab88");}
  c.save();c.translate(704,365);oval(c,0,0,17,17,null,"#adbeab77");
  shape(c,[[0,-24],[4,0],[0,-3],[-4,0]],"#d7d8b4");shape(c,[[0,20],[3,0],[0,3],[-3,0]],"#819b91");
  shape(c,[[-21,0],[21,0]],null,"#b0c3ae99");c.fillStyle="#cfdbc1";c.font="10px Georgia";c.fillText("N",-4,-28);c.restore();
  return layer;
}
function drawBeam(angle){
  const c=pen,[x,y]=origin;
  c.save();c.translate(x,y);c.rotate(angle);
  const g=c.createRadialGradient(0,0,0,0,0,410);
  g.addColorStop(0,"#ffe9a0aa");g.addColorStop(.45,"#f6db8150");g.addColorStop(1,"#eaca6412");
  c.beginPath();c.moveTo(0,0);c.arc(0,0,480,-lightWidth,lightWidth);c.closePath();c.fillStyle=g;c.fill();
  for(const a of [-lightWidth,lightWidth])shape(c,[[0,0],[475*Math.cos(a),475*Math.sin(a)]],null,"#f2dc9852",1);
  c.restore();
}
function drawIsland(battle,angle){
  const c=pen;c.save();c.translate(380,213);
  shape(c,island.map(([x,y])=>[x,y+6]),"#1a373c","#536b69",2);
  shape(c,island,"#738078","#a9b19a",1.5);
  for(let i=1;i<island.length;i+=2){
    const [x,y]=island[i];shape(c,[[x,y],[x*.78,y*.72],[x*.65+4,y*.75]],null,"#a6aa906f",1.4);
  }
  // The lantern sits directly on the optical origin used for aiming.
  shape(c,[[-7,10],[8,10],[14,22],[-18,24]],"#4e5750");
  shape(c,[[-8,-13],[8,-13],[12,12],[-12,12]],"#e1d7ac","#233638",1.3);
  shape(c,[[-9,-4],[9,-4],[10,2],[-10,2]],"#aa6450");shape(c,[[4,-13],[8,-13],[12,12],[6,12]],"#524c404a");
  shape(c,[[-15,-12],[15,-12]],null,"#293b39",3);
  shape(c,[[-8,-21],[8,-21],[8,-14],[-8,-14]],"#ffe5a0","#394441");
  for(const x of [-7,0,7])shape(c,[[x,-20],[x,-14]],null,"#74654d");
  shape(c,[[-12,-21],[0,-29],[12,-21]],"#b46f55","#2a3938");
  shape(c,[[0,-30],[0,-34]],null,"#344847",1.6);
  oval(c,0,-17,3,3,"#ffefb1");
  c.restore();
  coast.forEach((side,i)=>{
    const [tx,ty]=seaPoint(i,1.02),charge=battle?battle.towers[i].charge:inBeam(angle,side.angle)?3:0;
    c.save();c.translate(tx,ty);
    shape(c,[[-10,2],[-6,-7],[6,-7],[10,2],[6,8],[-6,8]],"#364d4b","#abb5a0",1.4);
    oval(c,0,0,5,5,charge?side.color:"#69817c");
    c.rotate(side.angle);
    if(i===1)shape(c,[[1,-2],[13,-2],[13,2],[1,2]],"#d7b186","#33443e");
    else if(i===2)shape(c,[[6,-4],[-1,0],[2,0],[-5,4]],null,"#253f46",1.8);
    else for(const n of [-3,0,3])shape(c,[[n,-4],[n+3,4]],null,"#32514b",1);
    c.restore();
  });
}
function drawBoat(boat,angle,clock,preview){
  const c=pen,[x,y]=seaPoint(boat.lane,boat.progress),hull=vessels[boat.kind],heavy=boat.kind==="iron";
  const still=boat.kind==="shade"&&inBeam(angle,coast[boat.lane].angle);
  const size=(heavy?1.24:boat.kind==="shade"?.91:1)*(sea.clientWidth<510?1.4:1);
  c.save();c.translate(x,y);c.rotate(coast[boat.lane].angle+Math.PI);c.scale(size,size);
  if(!still){
    const tail=14+3*Math.sin(clock*4+boat.id);
    for(const sign of [-1,1])shape(c,[[-7,3*sign],[-tail,5*sign],[-tail-8,7*sign]],null,"#c4dfd0a0",1.3);
  }
  shape(c,[[-9,-4],[2,-5],[11,0],[2,5],[-9,4]],heavy?"#9ca6aa":boat.kind==="shade"?"#a47853":"#ccaa85","#182e34",1.4);
  if(heavy){shape(c,[[-5,-3],[3,-3],[5,0],[3,3],[-5,3]],"#5b6a6b");shape(c,[[1,0],[9,0]],null,"#d6ccb1",2);}
  else {shape(c,[[-5,-3],[-1,-3],[0,3],[-5,3]],boat.kind==="shade"?"#594e42":"#826056");}
  c.restore();
  if(!preview&&boat.hp<hull.hp){
    c.fillStyle="#142a2e";c.fillRect(x-9,y-11,18,2);c.fillStyle="#f2bc83";c.fillRect(x-9,y-11,18*boat.hp/hull.hp,2);
  }
}
function paintSea(battle,angle,clock,wave,phase){
  const scale=Math.min(2,window.devicePixelRatio||1);
  const width=Math.max(1,Math.round(sea.clientWidth*scale)),height=Math.round(width*seaHeight/seaWidth);
  if(sea.width!==width||sea.height!==height){sea.width=width;sea.height=height;}
  pen.setTransform(width/seaWidth,0,0,height/seaHeight,0,0);
  underlay??=buildUnderlay();pen.drawImage(underlay,0,0,seaWidth,seaHeight);
  if(phase==="won"){
    const dawn=pen.createLinearGradient(680,0,320,390);
    dawn.addColorStop(0,"#ffd49299");dawn.addColorStop(.7,"#e3bd8544");dawn.addColorStop(1,"#97e2d012");
    pen.fillStyle=dawn;pen.fillRect(0,0,seaWidth,seaHeight);
  }
  if(phase!=="lost")drawBeam(angle);
  drawIsland(battle,phase==="lost"?NaN:angle);
  const preview=phase==="ready"?tides[wave].groups[0].split(" "):[];
  const fleet=battle?battle.boats:preview.map((code,i)=>({id:i,lane:+code[0],kind:typeCodes[code[1]],progress:.09+i*.07}));
  fleet.forEach(boat=>drawBoat(boat,angle,clock,!battle));
  for(const flash of battle?.flashes??[]){
    const start=seaPoint(flash.lane,1.02),points=flash.spots.map(p=>seaPoint(flash.lane,p));
    pen.globalAlpha=Math.min(1,flash.life*5);
    if(flash.lane===2){
      const arc=[start];
      for(const end of points){
        const [x,y]=arc.at(-1);
        arc.push([x+(end[0]-x)*.4+4,y+(end[1]-y)*.4],
          [x+(end[0]-x)*.55-4,y+(end[1]-y)*.55],end);
      }
      shape(pen,arc,null,"#a4e2ed",2);
    }else{
      shape(pen,[start,...points],null,coast[flash.lane].color,1.5);
      if(flash.lane===0){
        const [x,y]=points[0];
        oval(pen,x,y,13,7,null,"#a7dfc5");
        for(const offset of [-5,0,5])shape(pen,[[x+offset-3,y-5],[x+offset+3,y+5]],null,"#a7dfc5");
      }
    }
    for(const [x,y] of points)oval(pen,x,y,4,4,"#fbe3a7");
    pen.globalAlpha=1;
  }
}
