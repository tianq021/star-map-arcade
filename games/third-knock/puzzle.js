"use strict";

// Tape times are seconds on each device since 02:00. Excerpts use seconds from tape start.
const phone = {
  name: "电话接线盘", clock: 13*60, file: "phone",
  clips: [
    [1, 4, "校时音", "接线盘与广播台共用的校时线响了一短一长。"],
    [5, 8.8, "来电人", "是你自己的声音。“等我敲第三下，再开门。”"],
    [9, 15.9, "两声之间", "咚。“末班车停靠七号……更正，十七号站台。”咚。"],
    [16, 19, "挂断", "接线继电器先轻轻一弹，随后是忙音。"]
  ]
};
const inquiries = [
  {
    title: "从未播出的口误", question: "电话里的站台广播，来自哪里？",
    lead: "02:13，失联六年的白榆站打来电话。听筒响了两声，挂断后，值班室的门也响了一声。来电显示的工号是你的。",
    note: "值班簿上夹着一张勘误单：下午彩排报错“七号”，正式播出时已改正。本站只留有这两版。",
    tracks: [phone, {name: "广播台实播母带", clock: 10*60+58, file: "air",
      clips: [
        [1, 3, "开盘", "压带轮落下，卷轴开始走带。"],
        [3, 6, "校时音", "从值班室送来的一短一长，接入广播台校时线。"],
        [8, 11, "开播前", "推子推起，送话灯亮了。"],
        [12, 17, "报站", "“末班车停靠十七号站台。”播音员一口气说完。"]
      ]}],
    sync: [0,1], cuts: [2,3], evidenceWindows: [[9.8,13.9],[12,14.7]],
    choices: ["当夜实播", "封存的彩排带", "列车司机的现场口播"], verdict: 1,
    tip: "先用两台机器都收到的校时音校钟。再分别截下两条带上的完整报站。",
    finding: "你圈出了那个多出来的“七”。电话线放过一段旧带。听筒里的敲击，也得另找证人。"
  },
  {
    title: "门框的证词", question: "挂断后门外的那一下，是第几次真正敲门？",
    lead: "你把手从门闩上移开。门框上装着一枚拾振片，六年前就是你亲手用蜡封好的。它能记下门板的振动。",
    note: "门框记录仪有两路输入。左路记门板振动，右路记电话挂断继电器的电脉冲，两路共用一只钟。",
    tracks: [phone, {name: "门框双路记录仪", clock: 16*60+1, file: "door",
      clips: [
        [1, 4, "巡检", "电路送出自检音。门板通道在线，蜡封完好。"],
        [8, 14, "门板底噪", "门板通道只有连续的低频底噪。"],
        [15, 17, "继电器", "右路记下一记挂断脉冲。左路仍是底噪。"],
        [17, 23, "首个振动", "门板通道自开盘以来的第一处波峰。一次沉闷的敲击，随后归于平静。"]
      ]}],
    sync: [3,2], cuts: [2,3], evidenceWindows: [[9,15.5],[18.9,19.5]],
    choices: ["第三次，刚好接上电话里的两声", "第二次，有一声从听筒漏进了门框", "第一次，门板此前一直没有振动"], verdict: 2,
    tip: "挂断会同时出现在两台机器上。把电话里的两声与门板的首个波峰收入案卷。",
    finding: "两声都在听筒里，门板直到挂断后才动过一次。你在门上用粉笔写了一个“一”。"
  },
  {
    title: "早到一分钟的回声", question: "要让开场的警告抵达 02:13，你该怎样操作？",
    lead: "值班台下面还有一台回送机。它的接收头与写入头各有一只钟。案卷里夹着一次贯穿两路的测试。",
    note: "校时母线同时直达两头。测试员在写入头打了一枚声纹戳：两短一长，尾部缺半拍。每枚戳只发一次。",
    tracks: [
      {name:"线路接收头",clock:13*60,file:"return",clips:[
        [4,8,"入线声纹","一枚两短一长的声纹戳，长音末尾突然断开。"],
        [16,20,"载波","载波平稳，背景里有卷轴转动的声音。"],
        [35,38,"母线校时","硬接线送入三声等距校时音。"],
        [69,73,"空线","接收灯熄灭，只剩底噪。"]
      ]},
      {name:"回送机写入头",clock:11*60+2,file:"write",clips:[
        [8,11,"走带","传动轮轻轻一响，随后是空带。"],
        [33,36,"母线校时","硬接线送入三声等距校时音。"],
        [56,60,"预热","一声低音后，写入指示灯亮起。"],
        [62,66,"写入声纹","测试员打下两短一长的声纹戳，长音末尾同样缺半拍。"]
      ]}
    ],
    sync:[2,1], cuts:[0,3], evidenceWindows:[[4,5.1],[62,63.1]],
    choices:["02:14 在写入头录下警告", "02:12 在写入头录下警告", "02:13 对着门框拾振片说话"], verdict:0,
    tip:"三声等距校时音来自同一根线。校时后读两个声纹戳的时间，留意哪一个先发生。",
    finding:"校正后，写入戳是 02:14:04，接收戳却是 02:13:04。手边的回送机正走向 02:14。你认出了开场那个声音。"
  }
];

function newDossier(stage=0) {
  return {stage, sync:[-1,-1], cuts:[-1,-1], trims:[null,null], verdict:-1, verified:false, tip:false, moves:0, hints:0};
}
function tapeTime(track,index) { return track.clock + track.clips[index][0]; }
function clockCorrection(chapter,pair) {
  if (pair.includes(-1)) return null;
  return tapeTime(chapter.tracks[0],pair[0])-tapeTime(chapter.tracks[1],pair[1]);
}
function cutBounds(chapter,state,lane) {
  const clip=chapter.tracks[lane].clips[state.cuts[lane]];
  if(!clip)return null;
  const trim=state.trims?.[lane];
  return trim && trim[0]>=clip[0] && trim[1]<=clip[1] && trim[0]<trim[1] ? trim : clip.slice(0,2);
}
function checkDossier(chapter,state) {
  if (clockCorrection(chapter,state.sync)!==clockCorrection(chapter,chapter.sync)) return "clock";
  if (!chapter.cuts.every((clip,t)=>state.cuts[t]===clip)) return "evidence";
  if (!chapter.evidenceWindows.every(([start,end],lane)=>{
    const [a,b]=cutBounds(chapter,state,lane);
    return a<=start && b>=end;
  })) return "trim";
  if (state.verdict!==chapter.verdict) return "verdict";
  return "verified";
}
