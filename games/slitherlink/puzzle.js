"use strict";

function loopGrid(n) {
  const width = n + 1, edges = [], cells = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) {
    const a = r * width + c;
    edges.push([a, a + 1]);
  }
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) {
    const a = r * width + c;
    edges.push([a, a + width]);
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const top = r * n + c, left = n * width + r * width + c;
    cells.push([top, top + n, left, left + 1]);
  }
  return {n, width, edges, cells, incident: incidentEdges(width ** 2, edges)};
}

function makeLoop(spec) {
  const {n} = spec, rng = random(spec.seed), board = loopGrid(n);
  const {edges, incident, cells} = board;
  const vertices = incident.map(edges => ({edges, totals: [0,2]}));
  const ids = cells.map((_,i) => i);
  for (let attempt = 0; ; attempt++) {
    // Growing from one cell preserves connectivity. Reject any boundary
    // that touches itself at a corner. A rectangle is the bounded fallback.
    const inside = new Set([Math.floor(rng() * n * n)]);
    if (attempt < 12) {
      const target = Math.ceil(n*n*(.38 + rng()*.22));
      while (inside.size < target) {
        const choices = ids.filter(i => {
          if (inside.has(i)) return false;
          const sides = [0,1,2,3].map(d => neighbor(i,d,n));
          if (sides.filter(cell => inside.has(cell)).length !== 1) return false;
          // A diagonal contact without either joining side would pinch the loop.
          return sides.every((cell,d) => {
            const next = (d+1)%4;
            return cell < 0 || inside.has(cell) || inside.has(sides[next]) ||
              !inside.has(neighbor(cell,next,n));
          });
        });
        if (!choices.length) break;
        inside.add(choices[Math.floor(rng()*choices.length)]);
      }
    } else {
      inside.clear();
      for (const i of ids) if (i % n < n-1 && Math.floor(i/n) < n-1) inside.add(i);
    }
    const answer = edges.map(() => 0);
    for (const i of inside) for (const e of cells[i]) answer[e] ^= 1;
    if (incident.some(es => es.reduce((sum,e) => sum+answer[e],0) > 2)) continue;
    const clues = cells.map(es => es.reduce((sum,e) => sum+answer[e],0));
    const groups = () => vertices.concat(cells.flatMap((edges,i) =>
      clues[i] < 0 ? [] : [{edges, totals: [clues[i]]}]));
    if (!deduceEdges(edges.length, 1, groups())) continue;
    const minimum = Math.ceil(n*n*(.68-.075*spec.sector));
    let shown = n*n;
    for (const i of shuffled(ids,rng)) {
      if (shown <= minimum) break;
      const old = clues[i];
      clues[i] = -1;
      if (deduceEdges(edges.length, 1, groups())) shown--;
      else clues[i] = old;
    }
    return {...board, clues, answer, initial: edges.map(() => 0)};
  }
}

function inspectLoop(board, turns) {
  const {incident, cells, clues, edges} = board;
  const lines = turns.map(v => Number(v === 1));
  const degree = incident.map(es => es.reduce((sum,e) => sum+lines[e],0));
  const used = degree.flatMap((v,i) => v ? [i] : []);
  const sums = cells.map(es => es.reduce((sum,e) => sum+lines[e],0));
  const total = clues.filter(v => v >= 0).length;
  const met = clues.filter((v,i) => v >= 0 && v === sums[i]).length;
  const closed = used.length > 0 && used.every(v => degree[v] === 2);
  const single = closed && connectedEdges(used,edges,incident,lines);
  const status = degree.some(v => v > 2) ? "有格点出现分叉，请擦去多出的线。" :
    closed && !single ? "图上有多个环，请把它们接成一圈。" :
    met < total ? "还有 " + (total-met) + " 个数字需要核对。" :
    single ? "所有数字吻合，回路已闭合。" : "数字已吻合，继续连接开放的端点。";
  return {degree,sums,total,met,status,won: single && met === total};
}
