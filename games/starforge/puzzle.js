"use strict";

const forgeWeapons = [
  {name:"脉冲刃", detail:"斩击一次，命中回充 1 能量。"},
  {name:"双星弩", detail:"连续射击两次，回充 2 能量。敌方装甲会抵挡每一发。"},
  {name:"引力锤", detail:"重击穿透 3 点装甲。普通攻击不回充能量。"}
];
const forgeGear = [
  {name:"起动电容", detail:"能量上限 7，出击时携带 4 能量。"},
  {name:"复合装甲", detail:"机体耐久上限增加 8。"},
  {name:"回流线圈", detail:"每次架盾额外回复 2 能量。"},
  {name:"聚焦透镜", detail:"离子裂击和日冕过载的伤害增加 4。"}
];
const forgeForms = [
  {name:"原型机", detail:"基础机架。"},
  {name:"曜刃型", detail:"普通攻击每击增加 1 伤害，攻击技能增加 3 伤害。"},
  {name:"磐盾型", detail:"每回合受到的伤害减少 2，架盾时额外回充 1 能量。"}
];
const forgeStages = [
  {site:"余烬哨口",enemy:"拾荒哨兵",power:3,armor:0,pattern:["shot","wind","smash"],xp:6,alloy:3},
  {site:"盐湖船坞",enemy:"双尾游骑",power:4,armor:0,pattern:["burst","shell","wind","smash"],xp:9,alloy:4},
  {site:"熔铁栈桥",enemy:"铁幕卫士",power:5,armor:1,pattern:["shell","smash","shot","wind"],xp:13,alloy:5},
  {site:"裂星矿坑",enemy:"断层钻机",power:6,armor:1,pattern:["wind","smash","burst","shell"],xp:17,alloy:6},
  {site:"日冕闸门",enemy:"镜面巡狩",power:7,armor:2,pattern:["burst","shell","smash","wind"],xp:22,alloy:7},
  {site:"锻星王座",enemy:"熄日君王",power:8,armor:2,pattern:["shell","burst","wind","smash"],xp:24,alloy:9}
];
const forgeActions = {
  strike:{name:"武器攻击",level:1,cost:0}, guard:{name:"架盾回充",level:1,cost:0},
  pulse:{name:"离子裂击",level:1,cost:3}, mend:{name:"极光修复",level:2,cost:2},
  nova:{name:"日冕过载",level:4,cost:5}
};
const forgeCosts = [3,6,10];

function newForge(){
  return {xp:0,alloy:0,cleared:0,stage:0,weapon:0,gear:0,form:0,forge:[0,0,0],
    battle:null,result:null,moves:0,hints:0,report:"机体已就绪。出战前可在机库查看武器与装备。"};
}
function fitForge(s,slot,id){
  const unlocks=forgeUnlocks[slot];
  if(s.battle || s.result || !Number.isInteger(id) || id<0) return false;
  if(slot==="form"){
    if(id>=forgeForms.length || (id>0 && forgeLevel(s)<3)) return false;
  }else if(!unlocks || id>=unlocks.length || unlocks[id]>s.cleared) return false;
  s[slot]=id;
  return true;
}
function upgradeForge(s){
  const cost=forgeCosts[s.forge[s.weapon]];
  if(s.battle || s.result || cost===undefined || s.alloy<cost) return false;
  s.alloy-=cost;
  s.forge[s.weapon]++;
  return true;
}
function startForge(s){
  if(s.battle || s.result) return false;
  s.battle={turn:0,hp:forgeHull(s),enemy:forgeEnemyHull[s.stage],energy:s.gear===0?4:2};
  s.report=forgeStages[s.stage].enemy+"进入射程。";
  return true;
}
function forgeIntent(s){
  const stage=forgeStages[s.stage], b=s.battle;
  const enraged=s.stage===5 && b.enemy<=forgeEnemyHull[5]/2;
  const pattern=enraged?["smash","burst","shot","wind"]:stage.pattern;
  const type=pattern[b.turn%pattern.length], power=stage.power+(enraged?2:0);
  const stats={
    shot:["速射",power,0], burst:["连射",power+2,0], wind:["蓄势",0,0],
    smash:["重击",power+5,0], shell:["装甲推进",Math.ceil(power/2),3]
  };
  const [name,damage,bonusArmor]=stats[type];
  return {name:(enraged?"暴走 · ":"")+name,damage,armor:stage.armor+bonusArmor};
}
function forgeAttack(s,armor=0){
  const rank=forgeLevel(s), tune=s.forge[s.weapon], assault=Number(s.form===1);
  const bonus=Math.floor(rank/2)+tune+assault;
  if(s.weapon===1) return 2*Math.max(1,3+Math.floor(rank/3)+tune+assault-armor);
  if(s.weapon===2) return Math.max(1,8+bonus-Math.max(0,armor-3));
  return Math.max(1,5+bonus-armor);
}
function forgeSkillDamage(s,id){
  return (id==="nova"?16:7)+forgeLevel(s)+s.forge[s.weapon]+(s.form===1?3:0)+(s.gear===3?4:0);
}
function forgeSalvage(s){
  const stage=forgeStages[s.stage], first=s.stage===s.cleared;
  const xp=first?stage.xp:Math.ceil(stage.xp/2);
  const alloy=first?stage.alloy:Math.ceil(stage.alloy/2);
  const levelBefore=forgeLevel(s), oldXp=s.xp, oldAlloy=s.alloy;
  s.xp=Math.min(forgeRanks.at(-1),s.xp+xp);
  s.alloy=Math.min(999,s.alloy+alloy);
  const notes=[stage.enemy+"已击破","合金 +"+(s.alloy-oldAlloy)];
  if(s.xp>oldXp) notes.push("机体经验 +"+(s.xp-oldXp));
  if(first){
    s.cleared++;
    for(const [slot,items] of [["weapon",forgeWeapons],["gear",forgeGear]]){
      const drop=forgeUnlocks[slot].indexOf(s.cleared);
      if(drop>=0) notes.push("获得"+items[drop].name);
    }
    s.stage=Math.min(5,s.cleared);
  }
  const level=forgeLevel(s);
  if(level>levelBefore){
    notes.push("升至 Lv."+level);
    for(const action of Object.values(forgeActions)){
      if(action.level>levelBefore && action.level<=level) notes.push("习得"+action.name);
    }
    if(levelBefore<3 && level>=3) notes.push("机库已开放进化");
  }
  return notes.join(" · ")+"。";
}

function actForge(s,id){
  const b=s.battle, action=forgeActions[id];
  if(!b || !Object.hasOwn(forgeActions,id) || forgeLevel(s)<action.level || b.energy<action.cost) return null;
  const intent=forgeIntent(s);
  const dealt=id==="strike"?forgeAttack(s,intent.armor):
    id==="pulse" || id==="nova"?forgeSkillDamage(s,id):0;
  const charge=id==="guard"?2+(s.gear===2?2:0)+(s.form===2?1:0):
    id==="strike"?[1,2,0][s.weapon]:0;
  const block=(id==="guard"?7+forgeLevel(s):id==="mend"?2:0)+(s.form===2?2:0);
  const healed=id==="mend"?Math.min(forgeHull(s)-b.hp,6+forgeLevel(s)):0;
  const hit=Math.min(b.enemy,dealt);
  b.enemy-=hit;
  b.energy=Math.min(forgeCapacity(s),b.energy-action.cost+charge);
  b.hp+=healed;
  const taken=b.enemy?Math.min(b.hp,Math.max(0,intent.damage-block)):0;
  b.hp-=taken;
  b.turn++; s.moves++;
  const result={id,hit,taken,healed,boss:false,scoreMoves:0};
  if(!b.enemy || !b.hp){
    s.result={at:s.stage,hull:forgeHull(s),hp:b.hp,enemy:b.enemy,energy:b.energy,turn:b.turn};
  }
  if(!b.enemy){
    result.boss=s.stage===5;
    result.scoreMoves=b.turn+forgeHull(s)-b.hp;
    s.report=(result.boss?"锻星王座已夺回！ ":"")+forgeSalvage(s);
    s.battle=null;
  }else if(!b.hp){
    s.report="机体已由救援舱回收。可调整配置重战，已获得的等级和装备保留。";
    s.battle=null;
  }else{
    const log=[action.name+(hit?"命中 "+hit:"")];
    if(id==="guard") log.push("架盾并回充");
    if(healed) log.push("修复 "+healed+" 耐久");
    log.push(intent.name+(taken?"造成 "+taken+" 伤害":intent.damage?"被挡下":"结束"));
    s.report=log.join(" · ")+"。";
  }
  return result;
}
