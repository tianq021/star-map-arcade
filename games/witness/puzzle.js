"use strict";

// A position is zero-based. Witness statements and field records use the same predicates.
const witnessLabels=["A","B","C","D"];
const witnessFiles=[
  {title:"雾里的末班渡轮",scene:"渡口",axis:"time",unit:"登船",intro:"雾封码头前，四人依次踏上跳板。码头要找出谁在事后的登船笔录里改了口。",
    roles:["邮递员","调音师","花商","画师"],
    deduction:"跳板连拍里，B 登船后才轮到 C。C 却说自己之后才是 B，把两人的先后顺序说反了。",
    claims:[[0,"at",1],[1,"adj",0],[2,"next",1],[3,"notAt",2]],
    records:[["计数相机",[1,"at",2]],["跳板连拍",[1,"next",2]],["检票存根",[0,"adj",1]]]},
  {title:"熄灯前的第四席",scene:"剧场",axis:"space",unit:"座位",intro:"小剧场恢复照明后，前排四位观众各自写下了原来的座位。座位从观众面向舞台时的左手边开始编号。",
    roles:["学生","编剧","琴师","裁缝"],
    deduction:"D 紧挨 A 右侧，B 也挨着 A，只能坐在 A 左侧。若 B、A、D 占第 2 至 4 席，B 和 C 就会同时说错。因此三人占前 3 席，C 在最右边。A 却说 C 坐在 B 左边。",
    claims:[[2,"before",1],[3,"at",2],[0,"at",1],[1,"before",0]],
    records:[["排练合影",[3,"adj",0]],["座席草图",[0,"before",3]],["扶手特写",[1,"adj",0]]]},
  {title:"被剪过的报时带",scene:"录音棚",axis:"time",unit:"录音",intro:"四人各录了一遍整点报时。母带上的姓名标签脱落了，四位播音员对着录音顺序各留下一句证词。",
    roles:["晨班主播","配音员","夜班主播","实习主播"],
    deduction:"D 先于 B，B 之后紧接 C。若 D 之后紧接 A，则只能排成 D、A、B、C。这会让 A 紧挨 B，与录音场记冲突。",
    claims:[[0,"before",2],[1,"apart",0],[2,"at",3],[3,"next",0]],
    records:[["开麦日志",[3,"before",1]],["换带接缝",[1,"next",2]],["录音场记",[0,"apart",1]]]},
  {title:"熄屏后的四格底片",scene:"暗房",axis:"space",unit:"底片",intro:"四位摄影师各交了一张底片，在灯箱上从左到右排成四格。清场后，有人给自己的作品作了假证。",
    roles:["风景摄影师","人像摄影师","纪实摄影师","静物摄影师"],
    deduction:"A 和 D 的底片都在 B 左边。若 B 在第三格，C 只能在紧邻 B 的第四格，与分格压痕相矛盾。",
    claims:[[0,"at",0],[1,"at",2],[2,"before",3],[3,"notAt",3]],
    records:[["灯箱校样",[0,"before",1]],["分格压痕",[2,"apart",1]],["签收速写",[3,"before",1]]]}
];
const advancedFiles=[
  {title:"离岸前的汽笛",scene:"渡口",axis:"time",unit:"登船",intro:"最后一声汽笛响起时，船员记下了两段登船次序。一位乘客的证词同时提到了两段关系。",
    roles:["引航员","邮差","乐手","报务员"],
    claims:[[0,"apart",1],["both",[1,"adj",2],[2,"before",3]],[2,"before",1],[3,"before",0]],
    records:[["甲板连拍",[3,"apart",2]],["踏板计时",[1,"before",3]]],
    deduction:"如果 D 早于 A，连同记录里的 B 早于 D，可得 B、D、A 的先后关系。为让 C 与 D 隔开又让 C 在 B 前面，只能排成 C、B、D、A，此时四人竟全说真话。逐个把 C 移到 B 后且不挨 D，剩下的排法都会让至少两人说错。实际顺序里 D 最后登船。"},
  {title:"散场后的双人票",scene:"剧场",axis:"space",unit:"座位",intro:"散场后两组票根混在了一起。验票人只记得哪两组观众隔开坐，前排的四个座位全部售出。",
    roles:["灯光师","编辑","学生","场务"],
    claims:[["xor",[0,"before",3],[1,"at",1]],[1,"before",3],["both",[2,"adj",3],[1,"at",0]],[3,"at",2]],
    records:[["扶手票夹",[0,"apart",2]],["散场照片",[1,"apart",3]]],
    deduction:"假设 D 说谎，C 说的两件事就都成立，B 在第一席，C 挨着 D。D 不能挨 B，也不能坐第三席，于是只能坐第四席。这样 C 在第三席、A 在第二席，与 A、C 隔开的记录冲突。可见 D 确实在第三席，B 在第一席。若 A 坐第二席，四人就全说真话。A 实际坐第四席，提到的两件事都没发生。"},
  {title:"没有编号的试听带",scene:"录音棚",axis:"time",unit:"录音",intro:"试听带上的编号被擦掉了。两位播音员各给出了两种情况，并坚持其中恰有一种发生过。",
    roles:["试音员","导演","配音员","制片"],
    claims:[[0,"next",2],["xor",[1,"before",0],[0,"at",1]],["xor",[2,"at",3],[3,"at",2]],[3,"apart",2]],
    records:[["母带接头",[0,"before",2]],["候场登记",[1,"apart",0]]],
    deduction:"假设 C 提的两项恰有一项属实，按两条现场记录，只能排成 A→C→D→B、A→D→B→C 或 B→D→A→C。前两种都出现两句假话，最后一种四人全说真话。实际 C 第三、D 第一，那两项都没发生。"},
  {title:"展墙上的空白边",scene:"暗房",axis:"space",unit:"底片",intro:"四张底片被连成了一条。压膜记录只辨得出两组相对位置，另外的关系都来自摄影师自己。",
    roles:["摄影师","修片员","策展人","学徒"],
    claims:[[0,"apart",1],["both",[1,"adj",2],[2,"adj",0]],[2,"at",2],["xor",[3,"next",0],[0,"adj",2]]],
    records:[["压膜接缝",[1,"adj",3]],["挂片底稿",[1,"before",0]]],
    deduction:"若 B 的两项都成立，C 必须夹在 B、A 之间；结合 B 在 A 左边、D 与 B 紧邻，整排只能是 D、B、C、A。这个排法却会让四句话全部成立。实际 D 在 B 和 C 中间，B 的第一项说错了。"}
];
// Expert files compare two passes. A fourth atom field selects the second pass.
const expertFiles=[
  {title:"返航时换了谁",scene:"渡口",axis:"time",unit:"登船",intro:"同一组乘客分别乘坐去程和返程。只有一对相邻乘客在返程互换了登船顺序。",
    roles:["快递员","译员","乐手","船工"],
    claims:[[0,"moved"],[1,"adj",0,1],[2,"notAt",0],[3,"at",0]],
    records:[["去程票根",[1,"apart",3]],["返程跳板",[3,"before",2,1]],["去程照片",[0,"apart",3]]],
    deduction:"去程 A、B 都不挨 D，D 必须在队首或队尾。若 D 在队尾，返程要排在 C 之前，只能与旁边的 C 互换，这会让 A 和 D 同时说错。因此 D 第一、C 第二。A 若如实参与换位，就只能与 C 或 B 互换；与 B 互换会使四人全说真话。实际互换的是 C 和 A，返程 B 与 A 之间隔着 C。"},
  {title:"中场换座",scene:"剧场",axis:"space",unit:"座位",intro:"幕间灯光熄灭时，相邻两席的观众交换了座位。记录分别来自上下半场，两次都从观众左手边数。",
    roles:["导演","鼓手","观众","舞监"],
    claims:[[0,"next",1,1],[1,"at",3,1],[2,"notAt",1],[3,"moved"]],
    records:[["开场全景",[3,"at",1]],["谢幕照片",[3,"before",0,1]],["开场扶手印",[0,"adj",1]]],
    deduction:"开场 D 占第二席，A、B 只能占第三和第四席，C 在第一席。若 D 换座，要么和 C 换，要么和第三席的人换；两种情况下都无法同时满足谢幕照片和恰好一句假话。实际 A 和 B 调换了座位，D 一直坐在第二席。"},
  {title:"两次报幕之间",scene:"录音棚",axis:"time",unit:"录音",intro:"彩排和正式录音各有四次开麦。第二轮只有相邻两人交换了出场位次，签字的播音员各执一词。",
    roles:["报幕员","音效师","编导","主持人"],
    claims:[[0,"stayed"],[1,"before",0,1],[2,"before",0,1],[3,"before",1,1]],
    records:[["彩排日志",[3,"before",2]],["正场回放",[0,"apart",3,1]],["彩排接缝",[2,"adj",3]]],
    deduction:"彩排时 D、C 前后紧接，正式录音时 A 与 D 又隔着人。把 B 放在 A 前、C 放在 A 前、D 放在 B 前，能满足全部条件并只留下一个矛盾的换位是 A 与 B 对调。A 却声称自己两轮都在同一位置。"},
  {title:"复印台的第二次曝光",scene:"暗房",axis:"space",unit:"底片",intro:"第二次曝光前，技师只交换了相邻的两张底片。两张试印的左右方向相同，四位摄影师都谈到了自己的底片。",
    roles:["外拍摄影师","记者","学徒","修复师"],
    claims:[[0,"moved"],[1,"before",3],[2,"next",0],[3,"at",2,1]],
    records:[["首次裁切线",[0,"before",3]],["复印接缝",[0,"adj",3,1]],["首次校样",[1,"before",2]]],
    deduction:"若 C 首轮紧贴 A 左边，由于 B 在 C 左边、A 在 D 左边，首轮只能是 B、C、A、D。再让第二轮 A 和 D 相邻，只能交换 B 与 C 或 A 与 D，每种都无法恰好只留一句假话。C 所说的位置关系不成立。"}
].map(file=>({...file,twoPass:true}));
const witnessBooks=[witnessFiles,advancedFiles,expertFiles];
function possibleOrders(rest){
  if(!rest.length)return [[]];
  return rest.flatMap(id=>possibleOrders(rest.filter(other=>other!==id)).map(tail=>[id,...tail]));
}
const witnessOrders=possibleOrders([0,1,2,3]);
const singlePassOrders=witnessOrders.map(order=>({order}));
const twoPassOrders=witnessOrders.flatMap(order=>[0,1,2].map(left=>{
  const after=[...order];
  [after[left],after[left+1]]=[after[left+1],after[left]];
  return {order,after};
}));
function holds(order,[subject,relation,other,pass=0],after=order){
  if(subject==="both")return holds(order,relation,after)&&holds(order,other,after);
  if(subject==="xor")return holds(order,relation,after)!==holds(order,other,after);
  const positions=pass===1?after:order;
  const a=positions.indexOf(subject),b=positions.indexOf(other);
  switch(relation){
    case "stayed": return a===after.indexOf(subject);
    case "moved": return a!==after.indexOf(subject);
    case "at": return a===other;
    case "notAt": return a!==other;
    case "before": return a<b;
    case "next": return a+1===b;
    case "adj": return Math.abs(a-b)===1;
    case "apart": return Math.abs(a-b)>1;
    default: throw new Error("未知的口供关系");
  }
}
function witnessModels(file){
  const possible=[];
  for(const world of file.twoPass?twoPassOrders:singlePassOrders){
    const matches=claim=>holds(world.order,claim,world.after);
    if(!file.records.every(([,fact])=>matches(fact)))continue;
    const falseClaims=file.claims.map((claim,i)=>matches(claim)?-1:i).filter(i=>i!==-1);
    if(falseClaims.length===1)possible.push({...world,liar:falseClaims[0]});
  }
  return possible;
}
function witnessClause(file,[subject,op,other,pass=0],speaker){
  if(subject==="both")return witnessClause(file,op,speaker)+"，而且"+witnessClause(file,other,speaker);
  if(subject==="xor")return "「"+witnessClause(file,op,speaker)+"」和「"+witnessClause(file,other,speaker)+"」，恰有一项属实";
  const person=i=>i===speaker?"我":witnessLabels[i];
  const name=person(subject),b=person(other);
  if(op==="stayed"||op==="moved"){
    const item=file.unit==="底片"?name+"的底片":name;
    return item+(op==="stayed"?"两轮都在同一位置":"第二轮换了位置");
  }
  const a=(file.twoPass?(pass===1?"第二轮，":"第一轮，"):"")+name;
  if(file.axis==="space"){
    const obj=name=>name+"的"+file.unit;
    if(op==="at"||op==="notAt")return obj(a)+(op==="at"?"在":"不在")+"左起第 "+(other+1)+(file.unit==="座位"?" 席":" 格");
    if(op==="before")return obj(a)+"在"+obj(b)+"左边";
    if(op==="next")return obj(a)+"紧挨在"+obj(b)+"左边";
    return obj(a)+"和"+obj(b)+(op==="adj"?"挨在一起":"之间至少隔了一格");
  }
  if(op==="at"||op==="notAt")return a+(op==="at"?"是":"不是")+"第 "+(other+1)+" 个"+file.unit+"的人";
  if(op==="before")return a+"比"+b+"先"+file.unit;
  if(op==="next")return a+file.unit+"之后，下一个就是"+b;
  return a+"和"+b+(op==="adj"?"是连着"+file.unit+"的，中间没有别人":"之间至少隔了一个人"+file.unit);
}
function witnessSentence(file,claim,speaker=-1){return witnessClause(file,claim,speaker)+"。";}
function newInvestigation(){return {round:0,phase:"open",misses:[],moves:0,hints:0};}
function accuseWitness(run,id,file=witnessFiles[run.round]){
  if(run.phase!=="open"||!Number.isInteger(id)||id<0||id>3||run.misses.includes(id))return;
  const models=witnessModels(file);
  if(models.length!==1)throw new Error("案件的现场记录和口供应有唯一解");
  if(id===models[0].liar)run.phase="solved";
  else{run.misses.push(id);run.moves++;}
}
if(typeof module!=="undefined"&&module.exports)module.exports={
  witnessFiles,witnessBooks,witnessLabels,witnessOrders,holds,witnessModels,witnessSentence,newInvestigation,accuseWitness
};
