"use strict";

// Hand-pixelled map markers share one six-colour ramp for readable silhouettes at room size.
const delveGlyphs={
  hero:["....aaa.....","...abbba....","..abbbcca...","..addddba...","...aeedba...","..abbbbaa.f.","..acccba.aea",".aacccba.af.","...babba..a.","..aad.ada..."],
  keeper:["...a..a.....","..abaaaba...","..abcccba...","..addddda.e.","...aeaea.aea","..abbbbba.e.","..acbccba.a.",".abccccbaba.","..addddda.a.","..aa..aaa..."],
  bell:[".....ee.....","...abbbba...","..abccccba..","..abdddcba..","..abededba..","..abdddcba..",".abccccccba.","abbbbbbbbbba","....aeea....",".....aa....."],
  beetle:["..a.....a...","...aa.aa....","..abbbbba...",".abccaccba..","aabccaccbaa.","..abbabbba..","aabbdddbbaa.",".a.aeeea.a..","..aa...aa..."],
  moth:["a.........a.","abca...acba.","abccabaccba.",".abcedecba..","..abbdbba...","..abbdcba...",".acca.acca..",".aa.....aa.."],
  cap:["....aaa.....","..abbbcaa...",".abcebbeba..","abbbccbbbba.","addddddddda.","...accca....","...aeeaa....","...abcba....","..aabccaa..."],
  gate:["....aaaa....","..aabccbaa..",".abbdccdbba.",".abdaddadba.",".abdaeeadba.",".abdaddadba.",".abdaddadba.","abbdaddadbba","abbbabbabbba"],
  stair:[".........ea.",".......aeea.",".....acccaa.","...acccaa...","..acccaa....",".acccaa.....","acccaa......","aaaa........"],
  sword:[".........ea.","........eea.",".......eca..","......eca...",".....eca....","..a.eca.....","..caca......","...bba......","..ab.ca.....",".aba........"],
  scroll:["..aaaaaaaa..",".acccccceea.",".acbbcbceea.","..abbccba...","..accccba...","..acbbcca...","..accccca...",".accccccea..",".aaaaaaaaa.."],
  vial:["....bbb.....","....ada.....","...accca....","..acdddca...",".acdeeddca..",".abbeebbca..",".abbbbbbba..","..abbbbba...","...aaaaa...."],
  spring:[".....e......","....ece.....","...accca....","....aba.....","..c..e..c...",".accccccba..","abddddddbba.","..abbbbaa..."],
  relic:["....aaa.....","...accca....","...acea.....","....aaa.....","...abbba....","..abcecba...","...accca....","....aea.....",".....a......"],
  shrine:["....aaa.....","...acbba....","...abeca....","..acbecca...","..abebeaa...","..abcccca...","..abbbbba...",".abbbbbbba.."],
  survey:[".aaa..aaa...","acccaaccca..","acbccacbca..","accccaccca..","acbbcacbca..","accccaccca..",".aaabaaaa...","....aa......"],
  wand:["........e...","......ecec..","......ceee..",".......aca..","......aba...",".....aba....","....aba.....","...aba......","..aba......."]
};
const delveColors={
  hero:["#21272d","#94593d","#ca8954","#443136","#ffe6a1","#e3ba60"],
  monster:["#332b35","#865566","#ba7d83","#493440","#ffdc81","#e4b76b"],
  treasure:["#413524","#ae8045","#e4bf75","#66563a","#fff0b4","#ffce71"],
  moss:["#263737","#52776a","#95b79a","#3c5651","#d6ebaf","#95e6bf"],
  magic:["#322e43","#766084","#bd9fbd","#50455f","#f8d3a5","#d9b1e2"]
};
function delveGlyph(ctx,id,x,y,scale,palette){
  const sprite=delveGlyphs[id],colors=delveColors[palette];
  sprite.forEach((row,r)=>Array.from(row).forEach((v,c)=>{
    if(v!=="."){ctx.fillStyle=colors[v.charCodeAt(0)-97];ctx.fillRect(x+c*scale,y+r*scale,scale,scale);}
  }));
}
const delveRoomIcons=["gate","stair","keeper","beetle","moth","sword","scroll","vial","spring","relic","shrine","survey"];
function delveIcon(s,map,id){
  if(id===1&&s.floor===3) return "bell";
  if(id===3||id===4) return ["beetle","moth","cap"][map.kinds[id-3]];
  return delveRoomIcons[id];
}
function delvePalette(id){
  return ["keeper","bell","moth","beetle","cap"].includes(id)?"monster":
    ["spring","gate","survey"].includes(id)?"moss":["wand","shrine","relic"].includes(id)?"magic":"treasure";
}
function delveDrawMap(ctx,s,map){
  const w=320,h=174,cx=t=>40+80*(t%4),cy=t=>29+58*Math.floor(t/4);
  ctx.fillStyle="#152321";ctx.fillRect(0,0,w,h);
  for(let i=0;i<460;i++){
    const x=(i*731+(s.seed%23)+Math.floor(i/13)*17)%w,y=(i*i*37+i*3)%h;
    ctx.fillStyle=i%7?"#1d302c":"#304039";ctx.fillRect(x,y,2+i%5,1+i%2);
  }
  for(const [a,links] of map.links.entries()) for(const b of links){
    if(b<=a || !(delveUsed(s,11)||(s.visited&(delveBit(a)|delveBit(b))))) continue;
    const t=map.cells[a],u=map.cells[b],x1=cx(t),y1=cy(t),x2=cx(u),y2=cy(u);
    ctx.lineWidth=9;ctx.strokeStyle="#0e181a";ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.lineWidth=5;ctx.strokeStyle="#5a6450";ctx.stroke();
    ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.strokeStyle="#acac77";ctx.stroke();ctx.setLineDash([]);
  }
  map.cells.forEach((t,id)=>{
    if(!delveVisible(s,map,id)) return;
    const x=cx(t),y=cy(t),visited=Boolean(s.visited&delveBit(id)),here=s.at===id;
    const edge=here?"#e9c681":visited?"#759683":"#636e57",stone=here?"#506152":visited?"#3b5249":"#35483f";
    ctx.fillStyle="#0d1b1c";ctx.fillRect(x-26,y-17,52,37);
    ctx.fillStyle=edge;ctx.fillRect(x-25,y-19,50,35);ctx.fillRect(x-28,y-15,56,28);
    ctx.fillStyle=stone;ctx.fillRect(x-24,y-17,48,32);ctx.fillRect(x-26,y-14,52,26);
    for(let i=0;i<6;i++){
      const sx=x-22+(id*13+i*19)%39,sy=y-14+(id+i*7)%24;
      ctx.fillStyle=i%2?"#75826a38":"#152e2d44";ctx.fillRect(sx,sy,4+i%4,1);
    }
    const icon=delveIcon(s,map,id);
    if(here) delveGlyph(ctx,"hero",x-10,y-14,2,"hero");
    else{
      ctx.globalAlpha=delveUsed(s,id)&&[2,3,4,5,6,7,9,10].includes(id)?.5:1;
      delveGlyph(ctx,icon,x-11,y-14,2,delvePalette(icon));ctx.globalAlpha=1;
    }
    if(here){ctx.fillStyle="#ffe8a1";ctx.fillRect(x-2,y-22,4,2);ctx.fillRect(x-1,y-20,2,1);}
  });
}
