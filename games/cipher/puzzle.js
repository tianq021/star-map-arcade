"use strict";

const cipherMarks = ["△", "◇", "Ψ", "Ω", "⊕", "λ", "Σ", "※"];
const cipherPorts = ["月港", "灯塔", "雨海", "白沙", "晨湾", "霜桥", "云岬", "深井", "青礁", "镜湖", "灰岩", "雪原"];

function makeCipher(spec) {
  const rng = random(spec.seed);
  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const n = spec.n;
  const route = Array.from({length: n}, (_, i) => i);
  const ports = shuffle(cipherPorts).slice(0, n);
  const marks = shuffle(cipherMarks).slice(0, n);
  const answer = shuffle(route);
  const width = Math.floor(n / 2);
  const candidates = [];
  for (let mask = 1; mask < (1 << n); mask++) {
    const slots = route.filter(i => mask & (1 << i));
    if (slots.length === width) candidates.push(slots);
  }

  // A symbol and its port occur in exactly the same set of records.
  // Keep rows that distinguish another pair or cover a previously unseen symbol.
  const clues = [];
  let signatures = route.map(() => 0);
  for (const slots of shuffle(candidates)) {
    const next = signatures.map((seen, i) => slots.includes(i) ? seen | (1 << clues.length) : seen);
    const groups = new Set(next);
    if (groups.size === new Set(signatures).size && !slots.some(i => signatures[i] === 0)) continue;
    clues.push({slots: shuffle(slots), ports: shuffle(slots.map(i => answer[i]))});
    signatures = next;
    if (groups.size === n && !groups.has(0)) break;
  }
  return {marks, ports, clues, answer};
}

function cipherSolved(map, state) {
  return map.answer.every((port, i) => port === state.translation[i]);
}
