"use strict";

// Each cover is a miniature illustration of the corresponding puzzle mechanic.
function line(ctx,points,stroke,width){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function polygon(ctx,points,color){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function dot(ctx,x,y,r,fill){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
// Progress is measured in segments so the moving tip lands exactly on each node.
function tracePath(ctx,points,progress,color,width){
  const end=Math.max(0,Math.min(points.length-1,progress));
  const i=Math.min(Math.floor(end),points.length-2), f=end-i;
  const [x,y]=points[i], [nextX,nextY]=points[i+1];
  const tip=[x+(nextX-x)*f,y+(nextY-y)*f];
  line(ctx,[...points.slice(0,i+1),tip],color,width);
  return tip;
}
function circuitCover(ctx,t){
  ctx.rotate(-.13);
  const paths=[[[0,0],[-51,0],[-51,-36],[-98,-36]],[[0,0],[47,0],[47,39],[98,39]],[[0,0],[0,-41],[80,-41]]];
  const progress=(t*1.15+1.1)%4.1;
  ctx.lineJoin="round";ctx.lineCap="round";
  for(const path of paths){
    line(ctx,path,"#48616a",4);
    const tip=tracePath(ctx,path,progress,"#89edcf",4);
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i],lit=progress>=i;
      dot(ctx,x,y,lit?7:5,lit?"#6cb9ab":"#32474a");
      dot(ctx,x,y,lit?4.5:2.5,lit?"#d8fff2":"#78918d");
    }
    dot(ctx,...tip,4,"#f1fff0");
  }
  polygon(ctx,[[0,-10],[10,0],[0,10],[-10,0]],"#f4c57b");
}
const lightPresses=[5,10,6,9];
const lightStates=[[1,4,5,7,10,13]];
for(const cell of [...lightPresses,...lightPresses]){
  const previous=lightStates[lightStates.length-1];
  lightStates.push(Array.from({length:16},(_,i)=>i).filter(i=>{
    const distance=Math.abs(i%4-cell%4)+Math.abs(Math.floor(i/4)-Math.floor(cell/4));
    return previous.includes(i)!==(distance<=1);
  }));
}
function lightsCover(ctx,t){
  const phase=(t+.35)%8,step=Math.floor(phase),f=phase-step,pressed=lightPresses[step%4];
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const i=4*r+c,x=(c-r)*25,y=(c+r-3)*13;
    const before=lightStates[step].includes(i),after=lightStates[step+1].includes(i);
    const distance=Math.abs(c-pressed%4)+Math.abs(r-Math.floor(pressed/4));
    const turn=Math.min(1,Math.max(0,(f-distance*.12)*2.4));
    const active=turn>=.5?after:before;
    const cy=y-(active?4:0)+(before!==after?6*Math.sin(Math.PI*turn):0);
    polygon(ctx,[[x-23,cy],[x,cy+12],[x,cy+19],[x-23,cy+7]],active?"#80633d":"#32434a");
    polygon(ctx,[[x,cy+12],[x+23,cy],[x+23,cy+7],[x,cy+19]],active?"#604c35":"#23353d");
    polygon(ctx,[[x,cy-12],[x+23,cy],[x,cy+12],[x-23,cy]],active?"#e9ba75":"#44535a");
    ctx.beginPath();ctx.ellipse(x,cy,5.2,2.8,0,0,Math.PI*2);
    ctx.fillStyle=active?"#ffedb5":"#778688";ctx.fill();
    if(i===pressed && f<.72){
      ctx.strokeStyle="#ffdf9b";ctx.lineWidth=1.8;ctx.beginPath();
      ctx.ellipse(x,cy,6+16*f,3+8*f,0,0,Math.PI*2);ctx.stroke();
    }
  }
}
const pixels=["0010100","0110110","1111111","0111110","0011100","0001000"];
function runs(bits){return (bits.join("").match(/1+/g)||[]).map(r=>r.length).join(" ")||"0";}
function pictureCover(ctx,t){
  ctx.rotate(.065);const cell=16,x=-47,y=-33;
  const filled=Math.min(42,((t*8+15)%50));
  ctx.font="600 9px Consolas,monospace";ctx.textAlign="center";
  for(let c=0;c<7;c++){
    ctx.fillStyle="#c4b8da";ctx.fillText(runs(pixels.map(row=>row[c])),x+cell*c+7,y-7);
  }
  for(let r=0;r<pixels.length;r++){
    ctx.fillStyle="#c4b8da";ctx.textAlign="right";ctx.fillText(runs([...pixels[r]]),x-7,y+cell*r+10);
    for(let c=0;c<7;c++){
      const px=x+c*cell,py=y+r*cell;ctx.fillStyle="#343447";ctx.fillRect(px,py,14,14);
      const index=r*7+c,amount=Math.max(0,Math.min(1,filled-index));
      if(amount>0 && pixels[r][c]==="1"){
        ctx.fillStyle="#cab2eb";ctx.fillRect(px+7-6*amount,py+7-6*amount,12*amount,12*amount);
      }else if(amount>0){
        line(ctx,[[px+4,py+4],[px+10,py+10]],"#827894",1);
        line(ctx,[[px+10,py+4],[px+4,py+10]],"#827894",1);
      }
      if(Math.floor(filled)===index){ctx.strokeStyle="#ffe1a4";ctx.lineWidth=2;ctx.strokeRect(px,py,14,14);}
    }
  }
}
function codeCover(ctx,t){
  const colors=["#f39a88","#f4c777","#96ddc7","#92c6f6"];
  const rows=[[0,2,3,1],[3,0,1,2],[2,0,3,1]];
  const dealt=(t*2.6+5.5)%14;
  ctx.rotate(-.07);
  rows.forEach((row,r)=>{
    const y=(r-1)*31;line(ctx,[[-86,y+14],[87,y+14]],"#856a69",.8);
    row.forEach((v,i)=>{
      const x=-65+29*i;
      dot(ctx,x,y,10,"#302b31");ctx.strokeStyle="#89746c";ctx.lineWidth=1;ctx.stroke();
      const f=Math.max(0,Math.min(1,dealt-(r*4+i)));
      if(!f)return;
      const cy=y-19*(1-f)*(1-f);
      ctx.globalAlpha=f;dot(ctx,x,cy,9.5,colors[v]);ctx.textAlign="center";ctx.fillStyle="#283039";ctx.font="bold 12px Consolas,monospace";ctx.fillText(v+1,x,cy+4);ctx.globalAlpha=1;
    });
    const exact=row.filter((v,i)=>v===rows[2][i]).length;
    for(let i=0;i<4;i++)dot(ctx,47+9*i,y,3.2,dealt<(r+1)*4?"#685b60":i<exact?"#ffd6a3":"#bed3e4");
  });
}
function routeCover(ctx,t){
  const pts=[[-68,34],[-68,-32],[3,-32],[68,34],[2,34]],symbols=["↑","→","↘","←","◎"];
  const progress=(t*1.38+1.2)%4.7;
  line(ctx,pts,"#526679",2);
  const tip=tracePath(ctx,pts,progress,"#9edafd",4);
  pts.forEach(([x,y],i)=>{
    const visited=progress>=i;
    dot(ctx,x,y,14,visited?"#a6d9ee":"#233c50");ctx.strokeStyle="#91bfd8";ctx.lineWidth=1.5;ctx.stroke();
    ctx.font="bold 19px Segoe UI Symbol,sans-serif";ctx.fillStyle=visited?"#1e3b50":"#d4ecff";ctx.textAlign="center";ctx.fillText(visited?i+1:symbols[i],x,y+6);
  });
  if(progress<4)dot(ctx,...tip,4,"#fff2c7");
}
function starsCover(ctx,t){
  const regions=["AABB","ACBB","CCCD","CDDD"], colors={A:"#4a515f",B:"#5b454e",C:"#3b5554",D:"#51483a"};
  const solution=[1,3,0,2];
  const placed=Math.min(4,(t*1.12+1.65)%4.65);
  ctx.rotate(-.07);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const x=c*25-50,y=r*25-50,group=regions[r][c];
    ctx.fillStyle=colors[group];ctx.fillRect(x+1,y+1,24,24);
    ctx.fillStyle="#e5d7c0";ctx.font="8px Consolas";ctx.fillText(group,x+3,y+8);
    if(c===solution[r] && placed>r){
      const arrival=Math.min(1,(placed-r)*2);
      ctx.save();ctx.translate(x+12,y+13-16*(1-arrival));
      ctx.rotate((arrival-1)*.8);ctx.scale(arrival,arrival);
      ctx.fillStyle="#ffda93";ctx.font="20px Segoe UI Symbol";ctx.textAlign="center";
      ctx.fillText("★",0,7);ctx.restore();
    }else if(solution.some((col,row)=>placed>=row+.5 && (r===row || c===col || (Math.abs(c-col)<=1 && Math.abs(r-row)<=1)))){
      line(ctx,[[x+10,y+10],[x+16,y+16]],"#b1a69b",1.4);
      line(ctx,[[x+16,y+10],[x+10,y+16]],"#b1a69b",1.4);
    }
  }
}
function akariCover(ctx,t){
  const plan=["...0.","0....","....1","..1.0","....."];
  const lamps=[[1,0],[4,1],[2,2],[0,3],[3,4]];
  const phase=(t*1.25+1.65)%5.7,lit=new Set(),on=new Set();
  lamps.forEach(([x,y],i)=>{
    if(phase<=i)return;
    on.add(y*5+x);lit.add(y*5+x);
    const reach=(phase-i)*8;
    for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
      for(let d=1;d<=reach;d++){
        const c=x+d*dx,r=y+d*dy;
        if(plan[r]?.[c]!==".")break;
        lit.add(r*5+c);
      }
    }
  });
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const x=c*20-50,y=r*20-50,v=plan[r][c];
    ctx.fillStyle=lit.has(r*5+c)?"#a58b53":v==="."?"#394952":"#212d37";ctx.fillRect(x,y,19,19);
    if(on.has(r*5+c)){ctx.shadowColor="#ffce83";ctx.shadowBlur=7;dot(ctx,x+9,y+9,5.4,"#fff0b8");ctx.shadowBlur=0;}
    else if(v!=="."){ctx.fillStyle="#e0d6ad";ctx.font="bold 13px Consolas";ctx.fillText(v,x+5,y+14);}
  }
}
function laserCover(ctx,t){
  const points=[[-91,27],[-44,27],[-44,-28],[48,-28],[48,32],[91,32]];
  const phase=(t+2)%4.8;
  const turn=Math.max(0,Math.min(1,phase,4.8-phase));
  const angle=Math.PI/4-Math.PI/2*turn;
  const progress=Math.min(5,1+Math.max(0,phase-1)*1.8);
  ctx.lineJoin="round";ctx.lineCap="round";
  if(turn<1){
    const dx=Math.cos(2*angle),dy=Math.sin(2*angle);
    const length=Math.min(143/Math.max(.001,dx),(dy<0?55:29)/Math.max(.001,Math.abs(dy)));
    line(ctx,[points[0],points[1],[-44+dx*length,27+dy*length]],"#ffad90",3);
  }else{
    const tip=tracePath(ctx,points,progress,"#ffae8a",3.5);
    dot(ctx,...tip,4.5,"#fff2bb");
  }
  for(let i=1;i<=4;i++){
    const [x,y]=points[i],tilt=i===1?angle:i===2?-Math.PI/4:Math.PI/4;
    const dx=10*Math.cos(tilt),dy=10*Math.sin(tilt);
    dot(ctx,x,y,10,"#363c4d");
    line(ctx,[[x-dx,y-dy],[x+dx,y+dy]],"#e0ebfc",3.5);
  }
  const crystal=[[-4,-36],[3,-28],[-4,-20],[-11,-28]];
  polygon(ctx,crystal,turn===1&&progress>=2.44?"#ffdfa0":"#705c60");
  line(ctx,[...crystal,crystal[0]],"#ffe7ad",1.5);
  dot(ctx,-91,27,5,"#ffd9aa");
  dot(ctx,91,32,8,turn===1&&progress===5?"#ffdc9f":"#384050");
  ctx.strokeStyle="#f2d4cd";ctx.lineWidth=1.5;ctx.stroke();
}
const cipherTape = [["△","月港"], ["Ψ","云岬"], ["◇","雨海"], ["Ω","晨湾"]];
function cipherCover(ctx,t){
  const pitch = 56;
  const advance = t * .85 + .25;
  const step = Math.floor(advance);
  ctx.rotate(-.07);
  ctx.fillStyle = "#263633";
  ctx.fillRect(-99,-37,198,77);
  ctx.fillStyle = "#e7dcbe";
  ctx.fillRect(-96,-33,192,66);

  ctx.save();
  ctx.beginPath();
  ctx.rect(-96,-33,192,66);
  ctx.clip();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let offset = -2; offset <= 2; offset++) {
    const x = (offset - (advance - step)) * pitch;
    const index = (step + offset + cipherTape.length) % cipherTape.length;
    const [mark, port] = cipherTape[index];
    for (const y of [-26,26]) {
      ctx.fillStyle = "#5a6254";
      ctx.fillRect(x-17,y-2,7,4);
      ctx.fillRect(x+11,y-2,7,4);
    }
    // The inked symbol flips to its port name as the tape passes the read head.
    const face = Math.max(-1,Math.min(1,x/14));
    ctx.save();
    ctx.translate(x,0);
    ctx.scale(Math.abs(face),1);
    ctx.fillStyle = face > 0 ? "#35433e" : "#175c59";
    ctx.font = face > 0 ? "bold 32px Georgia, serif" : "bold 20px Microsoft YaHei, sans-serif";
    ctx.fillText(face > 0 ? mark : port,0,1);
    ctx.restore();
  }
  ctx.restore();

  // A fixed copper frame makes the direction of travel readable at card size.
  ctx.fillStyle = "#db9c67";
  ctx.fillRect(-25,-39,50,6);
  ctx.fillRect(-25,33,50,6);
  for (const x of [-24,21]) ctx.fillRect(x,-34,3,68);
  polygon(ctx,[[-6,-33],[6,-33],[0,-26]],"#835032");
}
function knockCover(ctx,t){
  ctx.rotate(-.055);
  ctx.fillStyle="#172422";ctx.fillRect(-94,-44,188,88);
  ctx.strokeStyle="#8b9680";ctx.strokeRect(-94,-44,188,88);
  ctx.fillStyle="#354139";ctx.fillRect(-85,-34,170,49);
  for(let x=-80;x<=80;x+=16)line(ctx,[[x,-32],[x,13]],"#49564a",1);
  const points=[];
  for(let x=-82;x<=82;x+=2){
    const phase=((x+84+t*43)%152)/152;
    const envelope=[.18,.39,.76].reduce((v,hit)=>v+(phase>=hit?Math.exp(-(phase-hit)*35):0),0);
    points.push([x,-8+Math.sin((x+t*43)*1.4)*(1+envelope*24)]);
  }
  line(ctx,points,"#a6e8ac",2.3);
  for(const x of [-65,65]){
    dot(ctx,x,29,9,"#758170");dot(ctx,x,29,6,"#202d29");
    line(ctx,[[x-5*Math.cos(t*2),29-5*Math.sin(t*2)],[x+5*Math.cos(t*2),29+5*Math.sin(t*2)]],"#c3c8b1",2);
  }
  line(ctx,[[-43,29],[40,29]],"#617060",2);
  dot(ctx,47,-24,3,"#edab82");
}
function echoCover(ctx,t){
  const knots=[[-85,18],[-39,-29],[5,-4],[44,-34],[85,18]];
  ctx.rotate(-.05);
  const phase=(t*.9+1.4)%5;
  const ghost=knots.map(([x,y])=>[x,y+17+3*Math.sin(t+x*.03)]);
  ctx.setLineDash([4,5]);line(ctx,ghost,"#739dba",1.6);ctx.setLineDash([]);
  line(ctx,knots,"#596975",2);
  const tip=tracePath(ctx,knots,phase,"#e9c68d",3);
  knots.forEach(([x,y],i)=>{
    const r=i<=phase?8:5;
    polygon(ctx,[[x,y-r],[x+r*.65,y],[x,y+r],[x-r*.65,y]],i<=phase?"#ffe3ac":"#8498a0");
  });
  ctx.strokeStyle="#badfdc";ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(tip[0],tip[1],12,0,Math.PI*2);ctx.stroke();
}
function beaconCover(ctx,t){
  const angle=t*.74-.4;
  for(let i=0;i<6;i++){
    const y=15+i*7;
    line(ctx,Array.from({length:24},(_,j)=>[j*10-115,y+2*Math.sin(j*.8+t+i)]),"#608e913e",1);
  }
  ctx.save();ctx.translate(0,-21);ctx.rotate(angle);
  const beam=ctx.createLinearGradient(0,0,130,0);
  beam.addColorStop(0,"#ffde88cf");beam.addColorStop(1,"#efd07812");
  polygon(ctx,[[0,0],[145,-38],[145,38]],beam);ctx.restore();
  for(let i=0;i<3;i++){
    const a=[-2.76,-.35,1.2][i],r=103-(t*7+i*17)%52;
    const x=Math.cos(a)*r,y=-21+Math.sin(a)*r*.65;
    ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI);
    const lit=Math.cos(angle-Math.atan2(y+21,x))>.88;
    line(ctx,[[-6,-2],[-14,-4]],lit?"#f3daa8":"#698889",1.5);
    polygon(ctx,[[-7,-3],[2,-4],[8,0],[2,4],[-7,3]],lit?"#ffe2a3":"#81a3a0");ctx.restore();
  }
  polygon(ctx,[[-36,26],[-23,18],[-6,14],[16,18],[31,23],[38,30],[-16,31]],"#809389");
  polygon(ctx,[[-6,-16],[6,-16],[11,22],[-11,22]],"#e3d7af");
  polygon(ctx,[[-7,-7],[7,-7],[8,1],[-8,1]],"#ae6a53");
  polygon(ctx,[[-7,-24],[7,-24],[7,-17],[-7,-17]],"#ffe59b");
  polygon(ctx,[[-11,-25],[0,-33],[11,-25]],"#bd7d60");dot(ctx,0,-21,3,"#fff1b7");
}
function paperAlibiCover(ctx,t){
  const shift=22*(1-Math.cos(t*1.3));
  ctx.rotate(-.07);
  polygon(ctx,[[-82,-36],[52,-36],[52,46],[-82,46]],"#bbb29b");
  for(let y=-21;y<44;y+=11)line(ctx,[[-77,y],[49,y]],"#92978c",1);
  line(ctx,[[-17,-4],[-11,-11],[-6,-7]],"#355171",2.8);
  ctx.save();ctx.translate(shift,0);ctx.rotate(.12);
  polygon(ctx,[[-72,-45],[63,-45],[63,29],[-72,29]],"#f2e1b8");
  for(const y of [-29,-22,10])line(ctx,[[-48,y],[43,y]],"#baa984",1);
  ctx.beginPath();ctx.ellipse(39,-23,10,8,-.2,0,2*Math.PI);ctx.strokeStyle="#ae6550";ctx.lineWidth=2;ctx.stroke();
  line(ctx,[[-50,3],[-32,-12],[-38,0],[-24,-4],[-20,-1],[-11,-12],[-17,1],[5,-7],[0,-1],[21,-6]],"#365675",2.5);
  dot(ctx,-12,-7,5.5,"#b9b09a");
  if(shift<8)line(ctx,[[-16,-4],[-11,-11],[-8,-8]],"#365675",2.6);
  ctx.restore();
}
function witnessCover(ctx,t){
  const step=(t*.68+.35)%4;
  for(let i=0;i<4;i++){
    const x=(i%2)*87-44,y=Math.floor(i/2)*42-21;
    const active=Math.floor(step)===i, pulse=active?Math.sin((step%1)*Math.PI):0;
    ctx.save();ctx.translate(x,y-pulse*4);ctx.rotate(i%2?.045:-.055);
    polygon(ctx,[[-34,-13],[34,-13],[34,9],[-17,9],[-26,16],[-26,9],[-34,9]],active?"#f0b099":"#b6c9bf");
    const wave=Array.from({length:21},(_,j)=>[-24+j*2.4,-2+
      Math.sin(j*2.1+t*(active?8:2))*Math.sin(Math.PI*j/20)*(active?8:3)]);
    line(ctx,wave,active?"#743e3b":"#41545a",2);ctx.restore();
  }
}
function loopCover(ctx,t){
  const points=[[-64,-32],[-32,-32],[0,-32],[0,0],[32,0],[64,0],[64,32],[32,32],[0,32],[-32,32],[-64,32],[-64,0],[-64,-32]];
  ctx.rotate(-.075);
  for(const y of [-32,0,32])for(const x of [-64,-32,0,32,64])dot(ctx,x,y,2.8,"#a0b1a0");
  ctx.font="bold 18px Georgia";ctx.textAlign="center";ctx.fillStyle="#efdbad";
  for(const [x,y,v] of [[-48,-9,2],[-16,-9,2],[16,-9,2],[48,22,3],[-16,22,1]])ctx.fillText(v,x,y);
  const tip=tracePath(ctx,points,(t*2+5)%14,"#a7e7c6",3);
  dot(ctx,...tip,4,"#e9f5dd");
}
function bridgesCover(ctx,t){
  const islands=[[-68,-28,3],[10,-28,3],[10,30,2],[70,30,1],[-68,30,1]];
  ctx.rotate(-.065);
  const p=Math.min(1,(t*.55+.4)%1.5);
  for(const [a,b] of [[0,4],[1,2],[2,3]])line(ctx,[islands[a],islands[b]],"#9bd5df",2.5);
  for(const dy of [-3,3])line(ctx,[[-68,-28+dy],[-68+78*p,-28+dy]],"#c7e3e6",2.5);
  ctx.font="bold 14px Georgia";ctx.textAlign="center";
  for(const [x,y,v] of islands){dot(ctx,x,y,12,"#c1d4bb");ctx.fillStyle="#294450";ctx.fillText(v,x,y+5);}
}
function forgeCover(ctx,t){
  ctx.save();ctx.translate(-31,48);ctx.scale(1.9,1.9);
  forgeSprite(ctx,0,0,{form:1,weapon:0},t);ctx.restore();
  ctx.save();ctx.translate(62,38);ctx.scale(1.3,1.3);
  forgeSprite(ctx,0,0,{foe:true,stage:2},t);ctx.restore();
  line(ctx,[[-108,51],[107,51]],"#a78570",2);
}
function delveCover(ctx,t){
  ctx.save();ctx.rotate(-.045);
  const cells=[[-79,24],[-37,24],[-37,-21],[10,-21],[59,-21],[59,24]];
  line(ctx,cells,"#88937a",5);
  for(const [x,y] of cells){ctx.fillStyle="#354a3e";ctx.fillRect(x-14,y-13,28,26);ctx.strokeStyle="#94a083";ctx.strokeRect(x-14,y-13,28,26);}
  const tip=tracePath(ctx,cells,(t*.8+1)%6,"#e2c68a",2);
  dot(ctx,...tip,4,"#ffe1a3");
  polygon(ctx,[[47,18],[59,11],[71,18],[70,35],[47,35]],"#c5a164");
  ctx.fillStyle="#544539";ctx.fillRect(56,22,5,8);ctx.restore();
}
const illustrations={
  Delve:{draw:delveCover,center:"#455344",edge:"#1e302b"},
  Forge:{draw:forgeCover,center:"#714c52",edge:"#231f35"},
  Loop:{draw:loopCover,center:"#375345",edge:"#1c2d29"},
  Bridges:{draw:bridgesCover,center:"#34596c",edge:"#182d41"},
  Witness:{draw:witnessCover,center:"#53505c",edge:"#292c3a"},
  Paper:{draw:paperAlibiCover,center:"#605947",edge:"#2e3634"},
  Beacon:{draw:beaconCover,center:"#396062",edge:"#142f38"},
  Echo:{draw:echoCover,center:"#47505c",edge:"#172832"},
  Knock:{draw:knockCover,center:"#44534a",edge:"#1b2928"},
  Cipher:{draw:cipherCover,center:"#4d5750",edge:"#202e34"},
  Stars:{draw:starsCover,center:"#4e4653",edge:"#232936"},
  Akari:{draw:akariCover,center:"#514835",edge:"#272b37"},
  Laser:{draw:laserCover,center:"#513b43",edge:"#222c3c"},
  Code:{draw:codeCover,center:"#5b4247",edge:"#2a2935"},
  Route:{draw:routeCover,center:"#2d4d65",edge:"#182b3b"},
  Circuit:{draw:circuitCover,center:"#22464b",edge:"#13242f"},
  Lights:{draw:lightsCover,center:"#524433",edge:"#232932"},
  Picture:{draw:pictureCover,center:"#41364e",edge:"#222638"}
};
const covers=[...document.querySelectorAll(".cover canvas")].map(canvas=>({
  canvas,ctx:canvas.getContext("2d"),art:illustrations[canvas.closest("a").dataset.game]
}));
function drawCover({canvas,ctx,art},time){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!ctx)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const gradient=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.7);
  gradient.addColorStop(0,art.center);gradient.addColorStop(1,art.edge);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  for(let i=0;i<40;i++)dot(ctx,((i*137+13)%389)/389*w,((i*103+41)%257)/257*h,i%6===0?1:.65,"#a8bbc05c");
  ctx.save();ctx.translate(w/2,h/2);const scale=Math.min(w/247,h/140);ctx.scale(scale,scale);art.draw(ctx,time);ctx.restore();
}
let frame=0,last=0;
function paint(time){
  frame=0;if(document.hidden)return;
  const still=document.documentElement.dataset.motion==="off";
  if(still||time-last>=60||last===0){for(const cover of covers)drawCover(cover,still?0:time/1000);last=time;}
  if(!still)frame=requestAnimationFrame(paint);
}
function requestPaint(){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(paint);}
new ResizeObserver(requestPaint).observe($("title").closest("main"));
new MutationObserver(requestPaint).observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]});
document.addEventListener("visibilitychange",requestPaint);requestPaint();
