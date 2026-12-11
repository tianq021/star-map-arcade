"use strict";

function bridgeGrid(n, islands) {
  const edges = [], occupied = new Set(islands);
  for (const a of islands) for (const d of [1,2]) {
    let b = neighbor(a,d,n);
    while (b >= 0 && !occupied.has(b)) b = neighbor(b,d,n);
    if (b >= 0) edges.push([a,b]);
  }
  const crosses = edges.map(() => []);
  for (let i = 0; i < edges.length; i++) {
    const [a,b] = edges[i];
    if (Math.floor(a/n) !== Math.floor(b/n)) continue;
    for (let j = 0; j < edges.length; j++) {
      const [c,d] = edges[j];
      if (c%n === d%n && a%n < c%n && c%n < b%n && c < a && d > b) {
        crosses[i].push(j); crosses[j].push(i);
      }
    }
  }
  return {n, width:n, islands, edges, crosses, incident:incidentEdges(n*n,edges)};
}

function makeBridges(spec) {
  const {n} = spec, rng = random(spec.seed);
  const ids = Array.from({length:n*n}, (_,i) => i);
  for (let attempt = 0; ; attempt++) {
    let islands;
    if (attempt < 36) {
      islands = shuffled(ids,rng).slice(0,Math.round(n*n*(.34+.1*rng()))).sort((a,b) => a-b);
    } else {
      // A comb has just one available route from each tooth to its spine.
      const row = Math.floor(rng()*n);
      const otherRows = shuffled(ids.slice(0,n).filter(r => r !== row),rng);
      islands = ids.slice(row*n,(row+1)*n).concat(otherRows.map((r,c) => r*n+c)).sort((a,b) => a-b);
    }
    const board = bridgeGrid(n,islands);
    const {edges, crosses, incident} = board;
    const answer = edges.map(() => 0), group = ids.slice();
    let linked = 1;
    for (const i of shuffled(edges.map((_,i) => i),rng)) {
      const [a,b] = edges[i], from = group[a], to = group[b];
      if (from === to || crosses[i].some(j => answer[j])) continue;
      answer[i] = rng() < .48 ? 1 : 2;
      for (const v of islands) if (group[v] === from) group[v] = to;
      linked++;
    }
    if (linked !== islands.length) continue;
    if (attempt < 36 && (!answer.includes(1) || !answer.includes(2) || !answer.includes(0))) continue;
    const clues = incident.map(es => es.reduce((sum,i) => sum+answer[i],0));
    const groups = islands.map(v => ({edges:incident[v], totals:[clues[v]]}));
    if (!deduceEdges(edges.length,2,groups)) continue;
    return {...board, clues, answer, initial:edges.map(() => 0)};
  }
}

function inspectBridges(board, turns) {
  const {islands, clues, edges, incident, crosses} = board;
  const degree = incident.map(es => es.reduce((sum,i) => sum+turns[i],0));
  const met = islands.filter(v => degree[v] === clues[v]).length;
  const crossed = turns.some((v,i) => v && crosses[i].some(j => turns[j]));
  const connected = connectedEdges(islands,edges,incident,turns);
  const status = crossed ? "两座桥发生交叉，请先撤去一条航道。" :
    islands.some(v => degree[v] > clues[v]) ? "红色岛屿接入的桥太多了。" :
    met < islands.length ? "还有 " + (islands.length-met) + " 座岛的桥数待配齐。" :
    connected ? "每座岛屿都已连通。" : "桥数已配齐，请检查隔开的岛群。";
  return {degree,met,total:islands.length,status,won:met === islands.length && connected && !crossed};
}
