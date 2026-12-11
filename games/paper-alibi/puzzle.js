"use strict";

const paperDocs=[
  {name:"交班单",kind:"人事联",date:"19:50",color:"#486578",front:"西厅值守交接。离岗人 周守一，接班人 林岚。蓝笔填报交班时间为 19:50。",back:"「双方当面交接后，由离岗人签字。」蓝笔签名压过左侧装订孔。"},
  {name:"领牌底卡",kind:"证件联",date:"林岚",color:"#586c5d",front:"西厅接班员林岚的领牌底卡。上缘留有通行牌的七位孔码。",back:"同日每人一牌。入口闸机只在持牌人首次通过时留印；底卡与闸机共用一组孔码。"},
  {name:"运送回单",kind:"货运联",date:"三车次",color:"#9b664a",front:"去往修复社的三次出馆记录。19:27 运走展板，19:42 运走空框，20:15 运走画架。",back:"三件货物出门时逐件拓印背纹。回单的时间为车辆驶出正门的时刻，品类照托运人申报填写。"},
  {name:"闸机纸带",kind:"门禁联",date:"首入",color:"#627263",front:"职员入口保留了有关时段的三条首次入馆记录。孔位上方打印的是闸机时间。",back:"纸带依次留有 19:34、19:48、20:06 三条印痕。姓名栏按票制留空。"},
  {name:"值班簿",kind:"值守联",date:"20:00",color:"#8f655d",front:"前台记事。20:00，给今晚的交班单打孔，放回本簿封面。20:10，观众指着空墙问《夜渡》去了哪里。",back:"封皮上有几处蓝色断墨。除非笔尖穿过已经打好的孔，墨水无法直接写到封皮上。"},
  {name:"修复拓片",kind:"藏品联",date:"《夜渡》",color:"#726683",front:"《夜渡》，木板油画。修复师在画面所在的整块木板背面，拓下了一处有两条分叉的旧裂纹。",back:"原画木板和外框分开登记。对正两处分叉，就能辨认画作本体。"}
];
const paperPairs=[
  {docs:[0,4],title:"签名与断墨",question:"哪截蓝墨能补全签名？",tool:"移动打过孔的交班单，让孔内断墨接上两端笔画。",target:50,
    finding:"签名穿过已经打好的孔。周守一是在 20:00 以后，才签下那笔「19:50」的交班。",short:"交班时间被补写"},
  {docs:[1,3],title:"通行牌孔码",question:"林岚几点第一次进馆？",tool:"把底卡的上半孔移到闸机纸带上，让七个位置逐一吻合。",target:82,
    finding:"林岚的孔码与 20:06 的首入记录吻合。她无法在 19:50 当面接班。",short:"接班员 20:06 首入"},
  {docs:[2,5],title:"画背的旧伤",question:"《夜渡》的背板跟哪车走了？",tool:"移动原画拓片，让主裂纹和两处分叉都落到同一条背纹上。",target:50,
    finding:"原画背板与 19:42 那车的拓印重合。托运栏写着「空框」，但《夜渡》在发现空墙前已离馆。",short:"19:42 运走的是原画"}
];
const paperEvents=["原画随车离馆","空画框离馆","两人当面交班","林岚首次入馆","周守一报失","观众发现空墙"];
function freshPaper(){
  return {tray:[0],offset:10,findings:[],events:Array(6).fill(-1),page:0,moves:0,hints:0};
}
function selectedPaperPair(tray){
  if(tray.length!==2)return -1;
  return paperPairs.findIndex(pair=>pair.docs.every(id=>tray.includes(id)));
}
function inspectPaper(run){
  const id=selectedPaperPair(run.tray);
  if(id<0)return "这两件纸证物没有可拼合的印痕。换一件再试。";
  if(run.findings.includes(id))return "这组叠印已经收进调查笔记。";
  if(Math.abs(run.offset-paperPairs[id].target)>2){
    run.moves++;return ["断墨的笔势还没有接通。","七位孔码仍有错位。","两处分叉没有同时重合。"][id];
  }
  run.findings.push(id);return paperPairs[id].finding;
}
if(typeof module!=="undefined"&&module.exports)module.exports={paperPairs,paperDocs,freshPaper,selectedPaperPair,inspectPaper};
