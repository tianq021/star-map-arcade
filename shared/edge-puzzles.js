"use strict";

// Each group gives the allowed total on a set of edges. A chart is accepted
// when repeated local deductions determine the multiplicity of every edge.
function deduceEdges(edgeCount, maximum, groups) {
  const low = Array(edgeCount).fill(0), high = Array(edgeCount).fill(maximum);
  let changed;
  do {
    changed = false;
    for (const {edges, totals} of groups) {
      const min = edges.reduce((sum, i) => sum + low[i], 0);
      const max = edges.reduce((sum, i) => sum + high[i], 0);
      const allowed = totals.filter(v => v >= min && v <= max);
      if (!allowed.length) return null;
      for (const i of edges) {
        const lo = Math.max(low[i], allowed[0] - (max - high[i]));
        const hi = Math.min(high[i], allowed[allowed.length - 1] - (min - low[i]));
        if (lo > hi) return null;
        if (lo !== low[i] || hi !== high[i]) {
          low[i] = lo;
          high[i] = hi;
          changed = true;
        }
      }
    }
  } while (changed);
  return low.every((v, i) => v === high[i]) ? low : null;
}

function incidentEdges(vertexCount, edges) {
  const incident = Array.from({length: vertexCount}, () => []);
  edges.forEach(([a,b], i) => { incident[a].push(i); incident[b].push(i); });
  return incident;
}

function connectedEdges(vertices, edges, incident, active) {
  if (!vertices.length) return false;
  const seen = new Set([vertices[0]]);
  for (const v of seen) {
    for (const i of incident[v]) {
      if (active[i]) seen.add(edges[i][0] === v ? edges[i][1] : edges[i][0]);
    }
  }
  return seen.size === vertices.length;
}

function pointName(v, width) {
  return (Math.floor(v / width) + 1) + " 行 " + (v % width + 1) + " 列";
}
