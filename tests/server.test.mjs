import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import backend from "../server/server.cjs";

test("loopback API keeps pinned revisions, expires old auto backups and survives a restart", async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "star-map-test-"));
  const file = path.join(dir, "test.sqlite");
  let server;
  async function launch() {
    server = backend.createArcade(file);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return "http://127.0.0.1:" + server.address().port;
  }
  async function stop() {
    const done = once(server, "close"); server.close(); await done;
  }
  t.after(async () => { if (server?.listening) await stop(); await rm(dir, { recursive: true, force: true }); });
  let base = await launch();
  const client = randomUUID(), profile = { version:4, current:"c0", roam:"1-1", last:{}, sessions:{}, records:{}, favorites:[] };
  const post = (url, data, origin = base) => fetch(base + url, { method:"POST",
    headers:{ Origin:origin, "Content-Type":"application/json" }, body:JSON.stringify(data) });
  const save = () => post("/api/backups", { client, profile });
  const list = async () => (await fetch(base + "/api/backups")).json();
  assert.equal((await fetch(base + "/admin")).status, 200);
  assert.equal((await fetch(base + "/server/server.cjs")).status, 404);
  assert.equal((await post("/api/backups", { client, profile }, "null")).status, 403);
  assert.equal((await post("/api/backups", { client, profile:{} })).status, 400);
  const first = (await (await save()).json()).id;
  assert.equal((await (await save()).json()).id, first);
  assert.equal((await post("/api/backups/" + first + "/pin", { pinned:true })).status, 200);
  for (let i=1; i<=14; i++) {
    profile.current = "m1-" + i;
    assert.equal((await save()).status, 200);
  }
  const rows = await list();
  assert.equal(rows.length, 13);
  assert(rows.some(row => row.id === first && row.pinned === 1));
  assert.equal(rows[0].current, "m1-14");
  await stop(); base = await launch();
  const restored = await (await fetch(base + "/api/backups/" + rows[0].id)).json();
  assert.deepEqual(restored, profile);
  assert.equal((await post("/api/backups/" + first + "/pin", { pinned:false })).status, 200);
  assert.equal((await list()).length, 12);
  assert.equal((await fetch(base + "/api/backups/" + first)).status, 404);
});
