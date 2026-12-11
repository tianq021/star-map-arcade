"use strict";

// Keep mode IDs, chart prefixes and seed tags stable across save versions.
const games = {
  Code: {
    name: "色码破译", page: "色码破译.html", folder: "codebreaker", prefix: "m", seedTag: 3, firstChart: "m1-1",
    cardClass: "codeCard", description: "对照每次猜测的正位与错位提示，推断藏起来的颜色序列。"
  },
  Route: {
    name: "数字连线", page: "数字连线.html", folder: "number-route", prefix: "r", seedTag: 4, firstChart: "r1-1",
    cardClass: "routeCard", description: "顺着箭头跳向下一格，依次经过锚点，把整张棋盘连成一笔。"
  },
  Circuit: {
    name: "星图接线", page: "接通星图.html", folder: "circuit", prefix: "", seedTag: 0, firstChart: "c0",
    cardClass: "circuitCard", description: "旋转线路，让光从星核出发，穿过星门，点亮每颗星。"
  },
  Lights: {
    name: "十字翻灯", page: "十字翻灯.html", folder: "lights", prefix: "f", seedTag: 1, firstChart: "f1-1",
    cardClass: "lightsCard", description: "一盏灯会牵动四个邻居。找出让整片灯阵熄灭的点击顺序。"
  },
  Picture: {
    name: "方格数织", page: "方格数织.html", folder: "nonogram", prefix: "p", seedTag: 2, firstChart: "p1-1",
    cardClass: "pictureCard", description: "读出行与列的数字，逐格推理，在空白棋盘上还原图案。"
  }
};

const projectRoot = new URL("../", document.currentScript.src);
const modesByPrefix = new Map(Object.entries(games).map(([mode, game]) => [game.prefix, mode]));
function gamePage(mode) {
  return new URL(games[mode].page, projectRoot);
}
