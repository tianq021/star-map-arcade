"use strict";

// Sprites are assembled on a low-resolution canvas, with separate silhouettes for the chassis and its equipment.
const forgePaint = {
  pilot:["#18293e","#344c68","#487e91","#84c4ce","#d1ede2","#ffc56d","#76f9ec"],
  blade:["#2c263f","#59425f","#a6514c","#ec925c","#ffe3aa","#ffc65b","#fff292"],
  shield:["#212940","#494765","#6465a0","#aaa8db","#e2dcf5","#86eef1","#9bfffd"],
  foe:["#2d2234","#4f3345","#96575a","#d48b70","#f6c69b","#ff924d","#ffe47d"],
  tyrant:["#28213d","#513450","#964668","#d7778d","#f5b8a4","#f9a947","#fff0ae"]
};
function forgeSprite(c,x,y,{foe=false,stage=0,form=0,weapon=0},time=0){
  const p=foe?(stage===5?forgePaint.tyrant:forgePaint.foe):[forgePaint.pilot,forgePaint.blade,forgePaint.shield][form];
  const rect=(x,y,w,h,color)=>{c.fillStyle=p[color];c.fillRect(x,y,w,h);};
  const poly=(pts,color)=>{
    c.fillStyle=p[color];c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  };
  c.save(); c.translate(Math.round(x),Math.round(y)); c.scale(foe?-1:1,1);
  if(foe && stage===5) c.scale(1.2,1.2);
  // Split greaves and forward foot.
  for(const [dx,shade] of [[-8,2],[5,3]]){
    rect(dx-3,-17,7,10,0);rect(dx-2,-16,5,6,shade);rect(dx-2,-9,4,4,1);
    poly([[dx-4,-7],[dx+2,-7],[dx+4,-3],[dx+7,-2],[dx+7,0],[dx-5,0]],shade);
    rect(dx-5,-2,12,2,0);rect(dx-3,-7,4,1,4);
  }
  // Rear thruster, vents, and the evolving dorsal armor.
  rect(-15,-32,7,16,0);rect(-16,-31,7,11,2);rect(-15,-30,5,2,4);
  rect(-15,-18,5,3+Math.floor((1+Math.sin(time*7))*1.4),6);
  if(form===1 || foe && stage%2===1){
    poly([[-9,-26],[-23,-44],[-17,-41],[-7,-34]],2);
    poly([[-10,-25],[-23,-44],[-20,-36]],5);
  }
  if(form===2 || foe && stage>=4){
    poly([[-19,-28],[-15,-37],[-6,-38],[0,-30],[-5,-24],[-16,-22]],3);
    rect(-14,-34,8,2,4);
  }
  poly([[-10,-31],[-6,-35],[5,-34],[12,-29],[9,-18],[4,-14],[-6,-16],[-11,-22]],1);
  poly([[-10,-31],[-4,-34],[6,-32],[10,-28],[3,-24],[-4,-25]],3);
  poly([[-7,-29],[1,-27],[8,-29],[4,-24],[-2,-23]],4);
  rect(-4,-22,9,3,0);rect(-2,-22,5,2,5);rect(-5,-17,11,3,2);
  poly([[-7,-40],[-3,-44],[6,-44],[10,-40],[10,-35],[6,-32],[-5,-33]],0);
  poly([[-6,-40],[-2,-44],[5,-44],[9,-40],[3,-38],[-5,-38]],3);
  rect(-3,-43,6,1,4);rect(2,-38,8,2,6);rect(0,-35,7,2,2);
  if(foe || form===1){poly([[-4,-41],[-9,-49],[-3,-46],[1,-40]],5);}
  // Near arm ends at a common hardpoint while the mounted weapon changes shape.
  poly([[-14,-29],[-10,-34],[-4,-33],[0,-29],[-3,-23],[-11,-23]],2);
  rect(-11,-32,7,2,4);rect(-10,-23,6,7,1);rect(-6,-21,13,4,3);rect(5,-22,6,5,0);
  const mount=foe?stage%3:weapon;
  if(mount===0){
    poly([[8,-19],[11,-23],[29,-32],[25,-26],[13,-18]],5);
    poly([[11,-22],[29,-32],[23,-27],[12,-21]],6);rect(7,-23,3,7,1);
  }else if(mount===1){
    rect(7,-24,20,6,1);rect(11,-25,16,2,3);rect(16,-22,15,2,4);rect(16,-18,14,2,2);
    rect(13,-23,6,2,6);
  }else{
    poly([[8,-19],[9,-16],[25,-31],[23,-33]],4);
    poly([[14,-33],[19,-39],[32,-31],[29,-24],[25,-23]],2);
    poly([[16,-34],[20,-38],[31,-31],[29,-28]],4);rect(23,-30,5,2,6);
  }
  c.restore();
}
function forgeScene(c,s,time,effect){
  const w=420,h=148,stage=s.result?.at??s.stage;
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,"#141c3a");sky.addColorStop(.55,stage>=4?"#713d55":"#634859");sky.addColorStop(1,"#cb805b");
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=1;i<67;i++){c.fillStyle=i%5?"#a9acbb":"#fff0c6";c.fillRect((i*97)%w,(i*i*13)%76,1,i%11?1:2);}
  // A striped planet under the far orbital ring.
  const px=226-stage*4,py=42;
  c.save();c.beginPath();c.arc(px,py,31,0,2*Math.PI);c.clip();
  c.fillStyle="#e7a377";c.fillRect(px-32,py-32,64,64);
  for(let i=0;i<7;i++){c.fillStyle=["#f5c48a","#cb8273","#ae7174"][i%3];c.fillRect(px-32,py-23+i*8,64,2+i%3);}
  c.fillStyle="#78577180";c.beginPath();c.arc(px+21,py+9,32,0,Math.PI*2);c.fill();c.restore();
  c.strokeStyle="#e9b889";c.lineWidth=1.4;c.beginPath();c.ellipse(px,py+2,48,6,-.25,0,Math.PI);c.stroke();
  for(let layer=0;layer<3;layer++){
    c.beginPath();c.moveTo(0,h);
    for(let x=-12;x<w+12;x+=8){
      const ridge=79+layer*12+Math.sin(x*.018+layer+stage)*9+Math.sin(x*.07+layer*5)*5;
      c.lineTo(x,Math.floor(ridge));
    }
    c.lineTo(w,h);c.fillStyle=["#65516a","#453c55","#2b3045"][layer];c.fill();
  }
  for(let i=0;i<15;i++){
    const x=(i*89+stage*17)%w,y=94+((i*23)%17),height=4+i*5%21;
    c.fillStyle="#303046";c.fillRect(x,y-height,4+i%6,height);c.fillRect(x+2,y-height-3,2,3);
    if(i%3===0){c.fillStyle="#dd956c";c.fillRect(x+1,y-height+2,2,1);}
  }
  c.fillStyle="#171f31";c.fillRect(0,117,w,31);c.fillStyle="#786174";c.fillRect(0,117,w,2);
  for(let x=-40;x<w+48;x+=28){c.fillStyle="#304052";c.fillRect(x,124,20,2);c.fillRect(x+13,137,27,3);}
  c.fillStyle="#df9b69";for(let x=4;x<w;x+=30)c.fillRect(x,119,8,1);
  const p=effect?effect.progress:1, swing=effect?Math.sin(Math.PI*Math.min(1,p*2)):0;
  const recoil=effect?Math.sin(Math.PI*Math.max(0,p*2-1)):0;
  const playerX=88+(effect?.hit?11*swing:0)-(effect?.taken?4*recoil:0);
  const enemyX=329+(effect?.hit?4*swing:0);
  for(const x of [playerX,enemyX]){c.fillStyle="#101a2b";c.fillRect(x-22,117,45,3);}
  const hover=Math.round(Math.sin(time*2));
  c.save();c.translate(playerX,117+hover);
  if(s.result?.hp===0){c.rotate(-.45);c.globalAlpha=.55;}
  c.scale(1.52,1.52);forgeSprite(c,0,0,s,time);c.restore();
  c.save();c.translate(enemyX,117-hover);
  if(s.result?.enemy===0){c.rotate(.65);c.globalAlpha=.5;}
  c.scale(1.49,1.49);forgeSprite(c,0,0,{foe:true,stage},time);c.restore();
  if(effect && p<1){
    if(effect.hit && p<.48){
      const x=playerX+44+(enemyX-playerX-72)*Math.min(1,p*2.4);
      c.fillStyle=effect.id==="strike"?"#ffd996":"#90ffec";c.fillRect(x-18,85,21,3);c.fillRect(x-9,83,7,7);
    }
    if(effect.taken && p>.48 && p<.94){
      const x=enemyX-38-(enemyX-playerX-68)*(p-.48)/.46;
      c.fillStyle="#ff967c";c.fillRect(x,87,23,3);c.fillStyle="#ffe4ad";c.fillRect(x,87,8,2);
    }
    if(effect.id==="guard" || effect.id==="mend"){
      c.strokeStyle="#8ff1da";c.lineWidth=2;c.beginPath();c.ellipse(playerX+2,86,31,39,0,-1.3,1.3);c.stroke();
    }
    c.font="bold 11px monospace";c.textAlign="center";
    if(effect.hit){c.fillStyle="#ffe0a3";c.fillText("−"+effect.hit,enemyX,44-8*p);}
    if(effect.taken && p>.4){c.fillStyle="#ffac94";c.fillText("−"+effect.taken,playerX,43-7*p);}
    if(effect.healed){c.fillStyle="#8ff1da";c.fillText("+"+effect.healed,playerX-20,41-6*p);}
  }
}
