import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import backend from "../server/server.cjs";

async function withServer(run) {
  const server = backend.createArcade(":memory:");
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  try { await run(base); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

const post = (base, payload) => fetch(base + "/api/debug/state", {
  method: "POST",
  headers: {"Content-Type": "application/json", Origin: base},
  body: JSON.stringify(payload)
});

test("本机调试通道：页面可上报，外部可直接读取", async () => {
  await withServer(async base => {
    const payload = {
      client: "test-session-1234",
      url: base + "/pages/nonogram.html",
      sent: 1234,
      info: {mode: "Picture", key: "p1-1", moves: 12, won: false},
      state: {turns: [1, 0, 2], moves: 12, hints: 0},
      solution: {turns: [1, 0, 0]},
      next: {index: 2, row: 1, col: 3, action: "画叉"}
    };
    assert.equal((await post(base, payload)).status, 200);
    const rows = await (await fetch(base + "/api/debug/state")).json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].client, "test-session-1234");
    assert.equal(rows[0].info.mode, "Picture");
    assert.deepEqual([...rows[0].solution.turns], [1, 0, 0]);
    assert.deepEqual([...rows[0].state.turns], [1, 0, 2]);
    assert.equal(rows[0].next.action, "画叉");
    assert.ok(rows[0].received.length > 0);
    assert.equal((await (await fetch(base + "/api/debug/state?mode=Stars")).json()).length, 0);
  });
});

test("本机调试通道：同一会话覆盖旧局面，非法输入被拒绝", async () => {
  await withServer(async base => {
    const first = {client: "same-session-1", sent: 100, info: {mode: "Picture", moves: 1}};
    const second = {client: "same-session-1", sent: 200, info: {mode: "Picture", moves: 9}};
    await post(base, first);
    await post(base, second);
    const rows = await (await fetch(base + "/api/debug/state")).json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].info.moves, 9);
    assert.equal((await post(base, {client: "x"})).status, 400);
    assert.equal((await post(base, {info: {}})).status, 400);
    const wrongType = await fetch(base + "/api/debug/state", {method: "POST", headers: {Origin: base}, body: "{}"});
    assert.equal(wrongType.status, 415);
    const wrongMethod = await fetch(base + "/api/debug/state", {method: "DELETE"});
    assert.equal(wrongMethod.status, 405);
    const noOrigin = await fetch(base + "/api/debug/state", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({client: "another-session"})
    });
    assert.equal(noOrigin.status, 403, "其它来源的上报应被拒绝");
  });
});
