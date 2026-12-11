"use strict";

const coast = [
  {name:"西汊", tower:"拖网塔", symbol:"≋", color:"#9cdec4", angle:-2.82, detail:"命中后减速"},
  {name:"东礁", tower:"岸炮塔", symbol:"◆", color:"#f7bd84", angle:-.32, detail:"重击单个目标"},
  {name:"南湾", tower:"电弧塔", symbol:"ϟ", color:"#9ed6eb", angle:Math.PI/2, detail:"电弧跳向邻船"}
];
const vessels = {
  cutter:{name:"快艇",hp:5,speed:.048,impact:1},
  iron:{name:"铁甲舰",hp:15,speed:.028,impact:3},
  shade:{name:"暗行舟",hp:6,speed:.072,impact:2}
};
// Each entry chooses a channel and a hull. Pairs enter the fog together.
const tides = [
  {name:"初雾",brief:"塔群已接通。西汊先来快艇，尾阵留意东礁的铁甲舰和西汊的木船。",gap:5,
    groups:["0c","0c","1c","2c","0c 2c","1c","2c","1i 0s"]},
  {name:"逆流",brief:"南湾出现结队快艇。把电弧留给并排行进的船。",gap:4.6,
    groups:["2c 2c","0c","1i","2c 2c","0s","1c","0c 1c","2s","1i","2c 2c"]},
  {name:"潜潮",brief:"暗行舟开始去往三岸。灯光照住木船时，它会收起尾流、停在原地。",gap:4.4,
    groups:["0s","2c","1c 1c","2s","0i","1s","2c 2c","0s 1c","2i","1s","0c 0c"]},
  {name:"白浪",brief:"两岸会同时出现铁甲。让一侧守备塔充满余电，再把光束交给另一侧。",gap:4.4,
    groups:["1i","0c 2c","2i","1c 1c","0s","1i 0i","2c 2c","0c 1s","2s","1i","0c 2c","2i"]},
  {name:"黎明前",brief:"最后一潮从三条水道同时合围。守住塔心，等第一束天光。",gap:4.3,
    groups:["0c 1c 2c","1i","2s","0i","1s 2c","0c 0c","2i 1i","0s","1c 2s","0i","2c 2c","1i 0s","2i","0c 1c 2c"]}
];
const lightWidth=.34, fullTurn=Math.PI*2;
const typeCodes={c:"cutter",i:"iron",s:"shade"};

function newWatch(){
  return {phase:"ready",wave:0,hp:12,supply:1,levels:[1,1,1],moves:0,hints:0};
}
function newTide(watch){
  const tide=tides[watch.wave];
  const schedule=tide.groups.flatMap((group,index)=>group.split(" ").map((code,i)=>({
    time:index*tide.gap+i*.48,lane:Number(code[0]),kind:typeCodes[code[1]]
  })));
  return {elapsed:0,angle:coast[0].angle,hp:watch.hp,levels:[...watch.levels],schedule,cursor:0,
    towers:coast.map(()=>({charge:0,cooldown:0})),boats:[],flashes:[],sunk:0,escaped:0,result:null};
}
function inBeam(angle,direction){
  return Math.cos(angle-direction)>=Math.cos(lightWidth);
}
function defend(lane,battle,targets){
  const level=battle.levels[lane],first=targets[0];
  const power=[2,3.8,2.5][lane]*(1+.44*(level-1));
  first.hp-=power;
  if(lane===0)first.slow=2.4;
  const hits=[first];
  if(lane===2){
    const next=targets.slice(1).find(other=>first.progress-other.progress<.28);
    if(next){next.hp-=power*.85;hits.push(next);}
  }
  battle.flashes.push({lane,spots:hits.map(boat=>boat.progress),life:.28});
  battle.towers[lane].cooldown=[1.18,1.48,1.3][lane];
}
// Simulation time advances only during an active watch. aim=null selects automatic sweep.
function sail(battle,dt,aim){
  if(battle.result||dt<=0)return;
  battle.elapsed+=dt;
  battle.angle=aim===null?(battle.angle+dt*.34)%fullTurn:aim;
  while(battle.cursor<battle.schedule.length&&battle.schedule[battle.cursor].time<=battle.elapsed){
    const entry=battle.schedule[battle.cursor++];
    battle.boats.push({...entry,id:battle.cursor,hp:vessels[entry.kind].hp,progress:0,slow:0});
  }
  for(const flash of battle.flashes)flash.life-=dt;
  battle.flashes=battle.flashes.filter(flash=>flash.life>0);
  coast.forEach((side,lane)=>{
    const lit=inBeam(battle.angle,side.angle),tower=battle.towers[lane];
    tower.charge=lit?3:Math.max(0,tower.charge-dt);
    tower.cooldown=Math.max(0,tower.cooldown-dt);
    const boats=battle.boats.filter(boat=>boat.lane===lane);
    for(const boat of boats){
      boat.slow=Math.max(0,boat.slow-dt);
      const moving=boat.kind!=="shade"||!lit;
      if(moving)boat.progress+=vessels[boat.kind].speed*dt*(boat.slow>0?.48:1);
    }
    if(tower.charge>0&&tower.cooldown===0){
      // Stopped wooden boats remain targetable even at a channel entrance.
      const targets=boats.filter(boat=>boat.progress<1).sort((a,b)=>b.progress-a.progress);
      if(targets.length)defend(lane,battle,targets);
    }
  });
  for(const boat of battle.boats){
    if(boat.hp<=0)battle.sunk++;
    else if(boat.progress>=1){battle.escaped++;battle.hp=Math.max(0,battle.hp-vessels[boat.kind].impact);}
  }
  battle.boats=battle.boats.filter(boat=>boat.hp>0&&boat.progress<1);
  if(!battle.hp)battle.result="lost";
  else if(battle.cursor===battle.schedule.length&&!battle.boats.length)battle.result="clear";
}
function settleTide(watch,battle){
  if(battle.result==="lost"){watch.phase="lost";return;}
  if(battle.result!=="clear")return;
  watch.hp=battle.hp;
  watch.moves++;
  if(watch.wave===tides.length-1)watch.phase="won";
  else{watch.wave++;watch.supply=Math.min(12,watch.supply+2);watch.phase="ready";}
}
if(typeof module!=="undefined"&&module.exports)module.exports={coast,tides,vessels,newWatch,newTide,inBeam,sail,settleTide};
