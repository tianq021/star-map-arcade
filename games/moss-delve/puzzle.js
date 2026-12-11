"use strict";

const delveFloors=["潮湿门廊","根须书库","萤石墓园","寂钟内殿"];
const delveRooms=["入口","石阶","掌钥人","巡游者","潜伏者","武器架","卷轴匣","药柜","苔泉","遗物龛","血契碑","测绘台"];
const delveCharms=["无遗物","棘纹扣","余烬坠","苔心印"];
const delveCharmText=["","格挡反击额外造成 2 伤害。","星杖的星火额外造成 3 伤害。","每次击败敌人额外回复 3 生命。"];
const delveBeasts=["锈甲虫","灰翼蛾","菌伞怪"];
const delveBit=id=>1<<id;
const delveUsed=(s,id)=>Boolean(s.used&delveBit(id));

function newDelve(seed){
  return {seed:seed>>>0,floor:0,at:0,visited:1,used:0,kills:0,hp:24,focus:2,potions:1,scrolls:0,
    staff:false,weapon:0,ranks:[0,0],charms:0,charm:0,phase:"explore",fight:null,moves:0,hints:0,
    note:"灯芯亮了。掌钥人随身带着通往下一层的铜钥。"};
}

// Each floor is a spanning tree of twelve chambers with two extra passages.
// Coordinates change with the seed; saves refer to stable room roles.
function delveMap(seed,floor){
  const rng=random(seed^Math.imul(floor+1,0x9e3779b1));
  const ids=Array.from({length:12},(_,i)=>i),edges=[];
  for(const i of ids){
    if(i%4<3) edges.push([i,i+1]);
    if(i<8) edges.push([i,i+4]);
  }
  const groups=ids.slice(),links=ids.map(()=>[]),spare=[];
  function join(a,b){links[a].push(b);links[b].push(a);}
  for(const [a,b] of shuffled(edges,rng)){
    const x=groups[a],y=groups[b];
    if(x===y){spare.push([a,b]);continue;}
    join(a,b);
    for(const cell of ids) if(groups[cell]===y) groups[cell]=x;
  }
  for(const [a,b] of shuffled(spare,rng).slice(0,2)) join(a,b);
  const start=shuffled([0,3,8,11],rng)[0],distance=ids.map(()=>-1),queue=[start];
  distance[start]=0;
  for(const v of queue) for(const w of links[v]) if(distance[w]<0){
    distance[w]=distance[v]+1;queue.push(w);
  }
  const order=shuffled(ids,rng).sort((a,b)=>distance[b]-distance[a]);
  const exit=order[0];
  const racks=order.filter(v=>v!==start&&v!==exit&&(floor>0||distance[v]<=2));
  const rack=shuffled(racks,rng)[0];
  const keeper=order.find(v=>v!==exit&&v!==rack&&v!==start);
  const cells=[start,exit,keeper];
  const rest=shuffled(ids.filter(i=>!cells.includes(i)&&i!==rack),rng);
  cells.push(rest.pop(),rest.pop(),rack,...rest);
  return {cells,links:cells.map(tile=>links[tile].map(w=>cells.indexOf(w))),
    kinds:shuffled([0,1,2],rng).slice(0,2),relic:1+Math.floor(rng()*3)};
}
function delveThreat(s,map){
  const at=s.at, f=s.floor;
  if(at===1) return {name:"盲钟守卫",hp:38,power:7,armor:2,pattern:[0,2,1,3],icon:"bell"};
  if(at===2) return {name:["苔衣掌钥人","铜面掌钥人","白骨掌钥人","黑袍掌钥人"][f],hp:12+4*f,power:3+f,armor:1,pattern:[0,3,2],icon:"keeper"};
  const kind=map.kinds[at-3];
  return {name:delveBeasts[kind],hp:[9,8,11][kind]+2*f,power:2+f,armor:kind===0?2:0,
    pattern:[[1,0,2],[0,2,3],[3,2,0]][kind],icon:["beetle","moth","cap"][kind]};
}
function delveIntent(s,enemy){
  const type=enemy.pattern[s.fight.turn%enemy.pattern.length];
  return {name:["扑击","缩甲","重击","蓄势"][type],damage:[enemy.power,1,enemy.power+3,0][type],
    armor:enemy.armor+(type===1?3:0)};
}
function delveWeapon(s,id=s.weapon){
  return (s.ranks[id]>=2?["鸣刃","曜杖"]:["旧剑","星杖"])[id]+" +"+s.ranks[id];
}
function delveAttacks(s,intent){
  const staff=s.weapon===1,rank=s.ranks[s.weapon],bonus=Math.floor(delveLevel(s)/2);
  return {
    hit:staff?2+rank+bonus:Math.max(1,5+rank+bonus-intent.armor),
    counter:intent.damage?2+(s.charm===1?2:0)+(s.weapon===0&&rank>=2?2:0):0,
    block:5+bonus, art:(staff?8:7)+rank*2+bonus+(staff&&s.charm===2?3:0),
    cost:staff?3:2
  };
}
function delveHostile(s,id){
  return !delveUsed(s,id)&&(id===2||id===3||id===4||(id===1&&s.floor===3&&delveUsed(s,2)));
}
function delveWays(s,map){
  const parent=Array(12).fill(-1),queue=[s.at];
  parent[s.at]=s.at;
  for(const v of queue) for(const w of map.links[v]){
    if(parent[w]!==-1) continue;
    parent[w]=v;
    if((s.visited&delveBit(w))&&!delveHostile(s,w)) queue.push(w);
  }
  return parent;
}
function delveVisible(s,map,id){
  return delveUsed(s,11)||Boolean(s.visited&delveBit(id))||map.links[id].some(v=>s.visited&delveBit(v));
}
function delvePickup(s,map,id){
  if(delveUsed(s,id)) return "";
  switch(id){
    case 5:
      if(!s.staff){s.staff=true;s.note="武器架上有一根星杖。已放入背包，可换装试试聚辉和星火。";}
      else{s.scrolls++;s.note="拆开旧杖的缠带，得到一张强化卷轴。";}
      break;
    case 6:s.scrolls++;s.note="卷轴匣里有一张强化卷轴。可留到找到合适武器时再用。";break;
    case 7:s.potions++;s.note="找到一瓶红露，可在探路或战斗时回复 10 生命。";break;
    case 9:{
      const bit=delveBit(map.relic-1);
      if(s.charms&bit){s.scrolls++;s.note="遗物龛里是熟悉的纹样。取得一张强化卷轴。";}
      else{s.charms|=bit;s.charm=map.relic;s.note="佩上"+delveCharms[s.charm]+"。"+delveCharmText[s.charm];}
      break;
    }
    case 11:s.note="铺开旧图纸，看清了这一层的所有房间和通道。";break;
    default:return;
  }
  s.used|=delveBit(id);
}
function delveWalk(s,map,id){
  if(s.phase!=="explore"||s.fight||!Number.isInteger(id)||id<0||id>11||s.at===id) return false;
  const back=delveWays(s,map)[id];
  if(back<0) return false;
  s.at=id;s.visited|=delveBit(id);s.moves++;
  if(delveHostile(s,id)){
    const foe=delveThreat(s,map);
    s.fight={hp:foe.hp,turn:0,back};s.note=foe.name+"挡住去路。你先行动。";
  }else{
    s.note=id===1?(delveUsed(s,2)?"铜钥插进锁孔。整备好就能下楼。":"石门锁着，找到掌钥人就能取钥。"):
      id===10&&!delveUsed(s,10)?"碑文索要 3 点生命，作为交换可得到一张卷轴。":"抵达"+delveRooms[id]+"。";
    delvePickup(s,map,id);
  }
  return true;
}
function delveVictory(s,foe){
  const before=delveLevel(s);
  s.fight=null;s.used|=delveBit(s.at);s.kills++;
  const level=delveLevel(s);
  const restored=Math.min(delveHull(s)-s.hp,(level-before)*6+(s.charm===3?3:0));
  s.hp+=restored;
  s.note="击败"+foe.name+"。"+(s.at===2?"获得本层铜钥。":"")+
    (level>before?"升到 Lv."+level+"。":"")+(restored?"回复 "+restored+" 生命。":"");
  if(s.at===1){s.phase="won";s.note="盲钟守卫倒下了。你提起井底的苔灯，钟声传回地面。";}
}
function delveAct(s,map,id){
  if(s.phase!=="explore") return false;
  const b=s.fight;
  if(id==="potion" && (!s.potions||s.hp===delveHull(s))) return false;
  if(id==="potion"){
    s.potions--;const gain=Math.min(10,delveHull(s)-s.hp);s.hp+=gain;s.note="饮下红露，回复 "+gain+" 生命。";
    if(!b){s.moves++;return true;}
  }else if(!b){
    if(id==="descend"&&s.at===1&&s.floor<3&&delveUsed(s,2)){
      s.floor++;s.at=0;s.visited=1;s.used=0;s.note="进入"+delveFloors[s.floor]+"，灯光照见了新的岔路。";
    }else if(id==="spring"&&s.at===8&&!delveUsed(s,8)){
      const restore=Math.min(8,delveHull(s)-s.hp);
      s.hp+=restore;s.focus=5;s.used|=delveBit(8);s.note="饮下苔泉，回复 "+restore+" 生命，专注已回满。";
    }else if(id==="offer"&&s.at===10&&!delveUsed(s,10)&&s.hp>3){
      s.hp-=3;s.scrolls++;s.used|=delveBit(10);s.note="血契已成，获得一张强化卷轴。";
    }else return false;
    s.moves++;return true;
  }
  const foe=delveThreat(s,map),intent=delveIntent(s,foe),a=delveAttacks(s,intent);
  if(id==="flee"){
    if(s.hp<=2) return false;
    s.hp-=2;s.at=b.back;s.fight=null;s.moves++;s.note="退回相邻房间，损失 2 生命。敌人已恢复。";return true;
  }
  let hit=0,block=0;
  if(id==="hit"){hit=a.hit;s.focus=Math.min(5,s.focus+(s.weapon===1?2:1));}
  else if(id==="guard"){block=a.block;hit=a.counter;s.focus=Math.min(5,s.focus+1);}
  else if(id==="art"){
    if(s.focus<a.cost) return false;
    s.focus-=a.cost;hit=a.art;
    if(s.weapon===0&&s.ranks[0]>=2) s.hp=Math.min(delveHull(s),s.hp+2);
    if(s.weapon===1&&s.ranks[1]>=2) block=4;
  }else if(id!=="potion") return false;
  s.moves++;b.turn++;b.hp=Math.max(0,b.hp-hit);
  if(!b.hp && id!=="guard"){delveVictory(s,foe);return true;}
  const taken=Math.max(0,intent.damage-block);
  s.hp=Math.max(0,s.hp-taken);
  s.note=(id==="potion"?s.note:"你造成 "+hit+" 伤害。")+foe.name+"使出"+intent.name+"，你受到 "+taken+" 伤害。";
  if(!s.hp){s.fight=null;s.phase="lost";s.note="灯火熄在"+delveFloors[s.floor]+"。下次入井会遇见另一座地牢。";}
  else if(!b.hp) delveVictory(s,foe);
  return true;
}
function delvePack(s,slot,id){
  if(s.phase!=="explore"||s.fight) return false;
  if(slot==="weapon"&&(id===0||id===1&&s.staff)&&s.weapon!==id){
    s.weapon=id;s.note="换上"+delveWeapon(s)+"。";
  }else if(slot==="charm"&&Number.isInteger(id)&&id>=1&&id<=3&&(s.charms&delveBit(id-1))&&s.charm!==id){
    s.charm=id;s.note="佩上"+delveCharms[id]+"。"+delveCharmText[id];
  }else if(slot==="tune"&&s.scrolls>0&&s.ranks[s.weapon]<3){
    s.scrolls--;s.ranks[s.weapon]++;s.note="卷轴化作微光，"+delveWeapon(s)+"已就绪。"+
      (s.ranks[s.weapon]===2?(s.weapon?"星火现在还能挡下 4 点伤害。":"反击增强，破势斩还能回复 2 生命。"):"");
  }else return false;
  return true;
}
