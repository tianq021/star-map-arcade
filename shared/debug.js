"use strict";
/* 星图游艺室 · 调试后门
 *
 * 每个游戏页最后加载本文件，在控制台或本机自动化脚本里可以直接调用：
 *   __arcade.info()       当前模式、图号、步数、是否过关
 *   __arcade.snapshot()   当前局面全量数据（含 map / state / view / 答案），可直接 JSON 化
 *   __arcade.solution()   这一关的答案（棋盘类：按格子的正确取值；字段类：guesses/translation/path）
 *   __arcade.answers()    直接从题目数据里挖出的答案字段（含非棋盘类玩法）
 *   __arcade.next()       下一个该动的格子（行、列、期望值、操作）
 *   __arcade.solve()      棋盘类直接按答案过关（章节/剧情类不支持，会返回原因）
 *   __arcade.open("p2-3") 跳到指定图号；__arcade.reset() / hint() 等于点「重来」/「提示」
 *   __arcade.map / state / spec / view / run / profile / stats 是当前原始对象
 *
 * 只读优先：不改变正常玩法、存档格式和样式；solve() 之外没有任何副作用。
 */
(function () {
  const get = (fn) => { try { return fn(); } catch { return undefined; } };

  const R = {
    map: () => get(() => map),
    spec: () => get(() => spec),
    state: () => get(() => state),
    view: () => get(() => view),
    won: () => get(() => won),
    run: () => get(() => run),
    board: () => get(() => board),
    watch: () => get(() => watch),
    inquiry: () => get(() => inquiry),
    pilotState: () => get(() => pilotState),
    chapter: () => get(() => chapter),
    key: () => get(() => key),
    profile: () => get(() => profile),
    stats: () => get(() => stats),
    sandbox: () => get(() => sandbox),
    roundGame: () => get(() => roundGame)
  };

  function plain(value, seen, depth) {
    if (value === null || typeof value !== "object") return value;
    if (typeof value === "function") return undefined;
    if (depth > 8) return "[层级过深]";
    if (seen.has(value)) return "[循环引用]";
    if (typeof Node !== "undefined" && value instanceof Node) return "[DOM]";
    seen.add(value);
    let out;
    if (Array.isArray(value)) out = value.map((item) => plain(item, seen, depth + 1));
    else if (value instanceof Set) out = [...value].map((item) => plain(item, seen, depth + 1));
    else {
      out = {};
      const entries = value instanceof Map ? [...value] : Object.entries(value);
      for (const [k, v] of entries) {
        const item = plain(v, seen, depth + 1);
        if (item !== undefined) out[k] = item;
      }
    }
    seen.delete(value);
    return out;
  }

  function family() {
    if (typeof get(() => update) === "function" && typeof get(() => save) === "function") return "grid";
    if (typeof get(() => saveAndRender) === "function") return "round";
    return "custom";
  }

  function info() {
    const spec = R.spec(), state = R.state(), view = R.view();
    const key = R.key() ?? get(() => R.profile()?.current);
    const won = view && typeof view.won === "boolean" ? view.won : Boolean(R.won());
    return {
      mode: spec?.mode ?? get(() => document.body.dataset.mode) ?? null,
      key: key ?? null,
      title: get(() => document.title) ?? null,
      family: family(),
      sandbox: Boolean(R.sandbox()),
      name: spec?.name ?? null,
      size: spec?.n ?? null,
      sector: spec?.sector ?? null,
      id: spec?.id ?? null,
      level: spec?.level ?? null,
      moves: state?.moves ?? null,
      hints: state?.hints ?? null,
      won: Boolean(won)
    };
  }

  function lightsPresses(board) {
    const n = board.n, size = n * n, flipFn = get(() => flip);
    for (let first = 0; first < 1 << n; first++) {
      const lamps = board.target.slice(), press = [];
      for (let i = 0; i < size; i++) {
        const on = i < n ? Boolean(first & (1 << i)) : lamps[i - n];
        if (!on) continue;
        if (typeof flipFn !== "function") return null;
        press.push(i);
        flipFn(lamps, i, n);
      }
      if (!lamps.some(Boolean)) {
        const out = Array(size).fill(0);
        for (const i of press) out[i] = 1;
        return out;
      }
    }
    return null;
  }

  // 棋盘类：按格子的正确取值（turns 数组）
  function turnsSolution() {
    const board = R.map(), spec = R.spec();
    if (!board || !spec) return null;
    switch (spec.mode) {
      case "Circuit": return board.answer ? board.answer.slice() : null;
      case "Lights": return lightsPresses(board);
      case "Picture": return board.target ? board.target.map((lit) => lit ? 1 : 0) : null;
      case "Stars": return board.stars ? board.initial.map((_, i) => board.stars.includes(i) ? 1 : 0) : null;
      case "Akari": return board.bulbs ? board.bulbs.slice() : null;
      case "Laser": return board.answer ? board.answer.slice() : null;
      case "Loop":
      case "Bridges": return board.answer ? board.answer.slice() : null;
      default: return null;
    }
  }

  // 字段类：答案不是逐格取值，而是各自的进度字段
  function fieldSolution() {
    const board = R.map(), spec = R.spec();
    if (!board || !spec) return null;
    if (spec.mode === "Code") return { guesses: [board.secret.slice()] };
    if (spec.mode === "Cipher") return { translation: board.answer.slice() };
    if (spec.mode === "Route") return { path: board.path.slice() };
    return null;
  }

  function solution() {
    const spec = R.spec();
    if (!spec) return null;
    return { mode: spec.mode, turns: turnsSolution(), fields: fieldSolution() };
  }

  function answers() {
    const root = R.map() ?? R.run() ?? R.board() ?? R.pilotState() ?? R.watch() ?? R.inquiry();
    if (!root) return null;
    const out = {};
    for (const key of Object.keys(root)) {
      if (!/^(answer|solution|secret|stars|bulbs|target|path|liar|order|after|clues|fixed|pattern|evidenceWindows|sync|cuts)$/i.test(key)) continue;
      out[key] = plain(root[key], new Set(), 0);
    }
    return out;
  }

  function next() {
    const board = R.map(), spec = R.spec(), state = R.state(), sol = turnsSolution();
    if (!board || !spec || !state || !sol || state.turns == null) return null;
    for (let i = 0; i < sol.length; i++) {
      const want = sol[i], have = state.turns[i];
      // 方格数织：空格画叉也算「已解决」，只有填色与否才是判定标准
      const same = spec.mode === "Lights" ? (have % 2) === (want % 2)
        : spec.mode === "Picture" ? (have === 1) === (want === 1)
        : have === want;
      if (same) continue;
      const row = Math.floor(i / board.n) + 1, col = i % board.n + 1;
      const action = spec.mode === "Picture" ? (want === 1 ? "填色" : "清空") : "调整到 " + want;
      return { index: i, row, col, current: have, expected: want, action, text: "第 " + row + " 行第 " + col + " 列：" + action };
    }
    return null;
  }

  function solve() {
    const spec = R.spec(), state = R.state();
    if (!spec) return { ok: false, reason: "当前页面不是游戏页" };
    if (!state) return { ok: false, reason: "读取不到当前进度" };
    const fam = family();

    if (fam === "grid") {
      const board = R.map(), sol = turnsSolution();
      if (!sol) return { ok: false, reason: "该玩法没有棋盘单一答案，请用 snapshot()/answers() 查看" };
      state.turns = sol.slice();
      state.history = [];
      state.hints = state.hints ?? 0;
      state.moves = Math.max(state.moves || 0, 1);
      const before = R.view();
      const updateFn = get(() => update), saveFn = get(() => save);
      try { saveFn(); } catch {}
      try { updateFn(-1); } catch {}
      const view = R.view();
      const won = Boolean(view && view.won);
      if (won && !(before && before.won)) {
        const award = get(() => awardRound);
        if (typeof award === "function") {
          try { rewardText = award(R.profile().current, state, board.n); } catch {}
        }
        try { saveFn(); updateFn(-1); } catch {}
      }
      return { ok: won, won, family: fam };
    }

    if (fam === "round") {
      const board = R.map(), sol = turnsSolution(), fields = fieldSolution();
      if (sol) {
        state.turns = sol.slice();
        state.history = [];
        state.moves = Math.max(state.moves || 0, 1);
      } else if (fields && spec.mode === "Code") {
        state.guesses = fields.guesses;
        state.moves = Math.max(state.moves || 0, 1);
      } else if (fields && spec.mode === "Cipher") {
        state.translation = fields.translation;
        state.moves = Math.max(state.moves || 0, board.n);
      } else if (fields && spec.mode === "Route") {
        state.path = fields.path;
        state.moves = Math.max(state.moves || 0, board.path.length - 1);
      } else {
        return { ok: false, reason: "该玩法没有单一答案，请用 snapshot()/answers() 查看" };
      }
      try { get(() => saveAndRender)(); } catch (error) {
        return { ok: false, reason: String(error && error.message || error) };
      }
      const won = Boolean(R.won());
      return { ok: won, won, family: fam };
    }

    return { ok: false, reason: "章节/剧情类玩法没有通用求解器，用 snapshot()/answers() 查看当前进度" };
  }

  function open(key) {
    const openMapFn = get(() => openMap), enterFn = get(() => enter);
    if (typeof openMapFn === "function") { openMapFn(key); return { ok: true, via: "openMap" }; }
    if (typeof enterFn === "function") { enterFn(key); return { ok: true, via: "enter" }; }
    if (typeof get(() => gameURL) === "function") { location.assign(gameURL(key)); return { ok: true, via: "navigate" }; }
    return { ok: false, reason: "这一页不能切换图号" };
  }

  function press(id) {
    const button = get(() => document.getElementById(id));
    if (!button) return { ok: false, reason: "页面上没有 #" + id };
    button.click();
    return { ok: true };
  }

  function snapshot() {
    return plain({
      info: info(),
      map: R.map(),
      state: R.state(),
      view: R.view(),
      run: R.run(),
      board: R.board(),
      watch: R.watch(),
      inquiry: R.inquiry(),
      pilotState: R.pilotState(),
      chapter: R.chapter(),
      answers: answers(),
      solution: solution(),
      current: get(() => R.profile()?.current),
      records: get(() => R.profile()?.records),
      stats: R.stats()
    }, new Set(), 0);
  }

  const api = {
    version: 1,
    info,
    snapshot,
    solution,
    answers,
    next,
    solve,
    open,
    reset: () => press("reset"),
    hint: () => press("hint"),
    family,
    help: () => [
      "window.__arcade 调试后门：",
      "info()      模式/图号/步数/是否过关",
      "snapshot()  当前局面全量数据（含答案）",
      "solution()  这一关的答案",
      "answers()   题目数据里的答案字段",
      "next()      下一个该动的格子",
      "solve()     棋盘类直接过关",
      "open(key)   切图号，如 open('p2-3')",
      "reset() / hint()  重来 / 提示",
      "map/state/spec/view/run/profile 是当前原始对象"
    ].join("\n")
  };
  for (const [name, read] of Object.entries({
    map: R.map, spec: R.spec, state: R.state, view: R.view,
    run: R.run, board: R.board, watch: R.watch, inquiry: R.inquiry,
    pilotState: R.pilotState, profile: R.profile, stats: R.stats
  })) Object.defineProperty(api, name, { get: read, enumerable: true });

  window.__arcade = api;
  window.arcadeDebug = api;

  // 本机上报告道：每秒（有变化时）把局面 POST 给本机服务，
  // 这样不用控制浏览器，直接 GET /api/debug/state 就能看到当前局面。
  function startReporter() {
    const protocol = get(() => location.protocol) || "";
    if (protocol !== "http:" && protocol !== "https:") return;
    if (typeof fetch !== "function" || typeof setInterval !== "function") return;
    let client = "";
    try {
      const store = get(() => sessionStorage);
      client = store?.getItem("arcade-debug-client") || "";
      if (!client) {
        client = (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : "session-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        store?.setItem("arcade-debug-client", client);
      }
    } catch { client = "session-" + Date.now().toString(36); }
    let sent = "";
    function beat() {
      let body;
      try {
        const data = {
          client,
          url: get(() => location.href) || "",
          sent: Date.now(),
          info: info(),
          next: next(),
          solution: solution()
        };
        const runtimeState = R.state();
        if (runtimeState) data.state = plain(runtimeState, new Set(), 0);
        const view = R.view();
        if (view) data.view = plain(view, new Set(), 0);
        const run = R.run();
        if (run) data.run = plain(run, new Set(), 0);
        if (!data.solution) data.answers = answers();
        if (family() === "grid") {
          const board = R.map();
          if (board && board.rows && board.cols) data.clues = { rows: plain(board.rows, new Set(), 0), cols: plain(board.cols, new Set(), 0) };
        }
        body = JSON.stringify(data);
        if (body.length > 200000) {
          body = JSON.stringify({ client, url: get(() => location.href) || "", sent: Date.now(), info: info(), next: next(), solution: solution(), note: "局面数据过大，只上报概要" });
        }
      } catch { return; }
      if (body === sent) return;
      sent = body;
      try {
        fetch("/api/debug/state", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
      } catch {}
    }
    setInterval(beat, 1000);
    get(() => document)?.addEventListener("visibilitychange", beat);
    get(() => addEventListener)?.("pagehide", beat);
    beat();
  }
  startReporter();

  try {
    console.info("[星图游艺室] 调试后门已就绪：输入 __arcade.help() 查看用法");
  } catch {}
})();
