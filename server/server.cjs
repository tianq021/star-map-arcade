"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { games, chartSpec, checkProfile } = require("../shared/catalog.js");

const root = path.resolve(__dirname, "..");
const serviceName = "star-map-arcade";
const maxBytes = 8 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mp3": "audio/mpeg" };
const legacyPages = new Map(Object.values(games).map(({ page }) =>
  ["/" + path.posix.basename(page), "/" + page]));

function publicFiles() {
  const files = new Map();
  function collect(relative, allowed) {
    for (const item of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
      const name = path.posix.join(relative, item.name);
      if (item.isDirectory() && relative) collect(name, allowed);
      if (item.isFile() && allowed.includes(path.extname(name))) files.set("/" + name, path.join(root, name));
    }
  }
  collect("", [".html"]);
  collect("pages", [".html"]);
  collect("games/third-knock/audio", [".mp3"]);
  for (const folder of ["shared", "games", "lobby", "admin"]) collect(folder, [".js", ".css"]);
  files.set("/", files.get("/index.html"));
  files.set("/admin", files.get("/后台.html"));
  return files;
}

function problem(status, message) {
  return Object.assign(new Error(message), { status });
}

async function readJson(req) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") throw problem(415, "需要 JSON 数据");
  if (Number(req.headers["content-length"]) > maxBytes) throw problem(413, "存档超过 8 MiB");
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw problem(413, "存档超过 8 MiB");
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw problem(400, "无法解析 JSON"); }
}

function createArcade(databaseFile) {
  const files = publicFiles();
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
  const db = new DatabaseSync(databaseFile);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS backups (
      id INTEGER PRIMARY KEY AUTOINCREMENT, client TEXT NOT NULL, created TEXT NOT NULL,
      digest TEXT NOT NULL, profile TEXT NOT NULL, points INTEGER NOT NULL, wins INTEGER NOT NULL,
      current TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS backups_client ON backups(client, id DESC);`);
  const newest = db.prepare("SELECT id, digest FROM backups WHERE client=? ORDER BY id DESC LIMIT 1");
  const insert = db.prepare("INSERT INTO backups(client,created,digest,profile,points,wins,current) VALUES(?,?,?,?,?,?,?)");
  const prune = db.prepare(`DELETE FROM backups WHERE client=? AND pinned=0 AND id NOT IN
    (SELECT id FROM backups WHERE client=? AND pinned=0 ORDER BY id DESC LIMIT 12)`);
  const started = new Date().toISOString();
  // 本机调试通道：游戏页把当前局面 POST 到这里，外部只读 GET 就能看到，
  // 不需要控制浏览器。只存在内存里，不写数据库、不参与存档。
  const debugStates = new Map();

  function saveBackup(client, profile) {
    if (typeof client !== "string" || !uuid.test(client) || !checkProfile(profile)) throw problem(400, "无效的游戏存档");
    const body = JSON.stringify(profile);
    const digest = createHash("sha256").update(body).digest("hex");
    const scores = Object.values(profile.records);
    db.exec("BEGIN IMMEDIATE");
    try {
      const last = newest.get(client);
      let id = last?.id;
      if (last?.digest !== digest) {
        id = Number(insert.run(client, new Date().toISOString(), digest, body,
          scores.reduce((a, b) => a + b, 0), scores.length, profile.current).lastInsertRowid);
        prune.run(client, client);
      }
      db.exec("COMMIT");
      return id;
    } catch (err) { db.exec("ROLLBACK"); throw err; }
  }

  const server = http.createServer({ requestTimeout: 30000, headersTimeout: 15000 }, async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    function json(status, data) {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(data));
    }
    try {
      const port = req.socket.localPort, host = req.headers.host;
      if (!["127.0.0.1:" + port, "localhost:" + port].includes(host)) throw problem(403, "仅允许本机地址");
      const url = new URL(req.url, "http://" + host);
      let route;
      try { route = decodeURIComponent(url.pathname); } catch { throw problem(400, "地址无效"); }
      if (req.method === "POST" && req.headers.origin !== "http://" + host) throw problem(403, "请从本机游戏页面操作");
      if (route.startsWith("/api/") && req.headers["sec-fetch-site"] === "cross-site") throw problem(403, "请从本机游戏页面操作");
      if (req.method === "GET" && route === "/api/health") {
        return json(200, { service: serviceName, started, games: Object.keys(games).length });
      }
      if (route === "/api/debug/state") {
        if (req.method === "POST") {
          const data = await readJson(req);
          if (!data || typeof data.client !== "string" || !/^[0-9a-zA-Z_-]{8,64}$/.test(data.client)) {
            throw problem(400, "无效的调试会话");
          }
          if (JSON.stringify(data).length > 262144) throw problem(413, "调试数据超过 256 KiB");
          debugStates.set(data.client, { ...data, received: new Date().toISOString() });
          while (debugStates.size > 40) debugStates.delete(debugStates.keys().next().value);
          return json(200, { ok: true });
        }
        if (req.method === "GET") {
          const mode = url.searchParams.get("mode");
          const rows = [...debugStates.values()]
            .filter(row => !mode || row.info?.mode === mode)
            .sort((a, b) => Number(b.sent || 0) - Number(a.sent || 0));
          return json(200, rows);
        }
        throw problem(405, "调试通道只支持读和上报");
      }
      if (req.method === "GET" && route === "/api/backups") {
        const rows = db.prepare("SELECT id,client,created,current,points,wins,pinned FROM backups ORDER BY id DESC").all();
        for (const row of rows) row.game = games[chartSpec(row.current).mode].name;
        return json(200, rows);
      }
      if (req.method === "POST" && route === "/api/backups") {
        const data = await readJson(req);
        return json(200, { id: saveBackup(data?.client, data?.profile) });
      }
      const match = /^\/api\/backups\/([1-9]\d{0,14})(\/pin)?$/.exec(route);
      if (match && req.method === "GET" && !match[2]) {
        const row = db.prepare("SELECT profile FROM backups WHERE id=?").get(Number(match[1]));
        if (!row) throw problem(404, "这份备份已过期");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="star-map-' + match[1] + '.json"' });
        return res.end(row.profile);
      }
      if (match && req.method === "POST" && match[2]) {
        const data = await readJson(req);
        if (typeof data?.pinned !== "boolean") throw problem(400, "保留状态无效");
        const id = Number(match[1]);
        const row = db.prepare("SELECT client FROM backups WHERE id=?").get(id);
        if (!row) throw problem(404, "这份备份已过期");
        db.prepare("UPDATE backups SET pinned=? WHERE id=?").run(Number(data.pinned), id);
        if (!data.pinned) prune.run(row.client, row.client);
        return json(200, { id });
      }
      if (route === "/admin/" && req.method === "GET") { res.writeHead(302, { Location: "/admin" }); return res.end(); }
      if (legacyPages.has(route) && ["GET", "HEAD"].includes(req.method)) {
        res.writeHead(308, { Location: encodeURI(legacyPages.get(route)) + url.search });
        return res.end();
      }
      const asset = files.get(route);
      if (!asset) throw problem(404, "页面不存在");
      if (!["GET", "HEAD"].includes(req.method)) throw problem(405, "此页面仅支持读取");
      const body = await fs.promises.readFile(asset);
      if(path.extname(asset)===".mp3"){
        res.setHeader("Accept-Ranges","bytes");
        res.setHeader("Content-Type","audio/mpeg");
        if(req.headers.range){
          const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
          const start=range?.[1]?Number(range[1]):Math.max(0,body.length-Number(range?.[2]));
          const end=range?.[1]&&range[2]?Math.min(body.length-1,Number(range[2])):body.length-1;
          if(!range||(!range[1]&&!range[2])||start>end||start>=body.length){
            res.writeHead(416,{"Content-Range":"bytes */"+body.length});return res.end();
          }
          res.writeHead(206,{"Content-Range":`bytes ${start}-${end}/${body.length}`,"Content-Length":end-start+1});
          return res.end(req.method==="HEAD"?undefined:body.subarray(start,end+1));
        }
        res.writeHead(200,{"Content-Length":body.length});
      }else{
        res.writeHead(200, { "Content-Type": types[path.extname(asset)] + "; charset=utf-8", "Content-Length": body.length });
      }
      res.end(req.method === "HEAD" ? undefined : body);
    } catch (err) {
      if (!err.status) console.error(err);
      if (!res.destroyed && !res.headersSent) json(err.status || 500, { error: err.status ? err.message : "服务暂时无法完成操作" });
    }
  });
  server.on("close", () => db.close());
  return server;
}

module.exports = { createArcade };
if (require.main === module) {
  const development = process.argv.includes("--dev");
  const appDir = path.join(process.env.LOCALAPPDATA || os.homedir(), "StarMapArcade");
  const dataDir = process.env.ARCADE_DATA_DIR || (development ? path.join(appDir, "development") : appDir);
  const server = createArcade(path.join(dataDir, "arcade.sqlite"));
  const port = Number(process.env.ARCADE_PORT || (development ? 4174 : 4173));
  server.listen(port, "127.0.0.1", () => console.log("星图游艺室 http://127.0.0.1:" + server.address().port));
  if (process.argv.includes("--managed")) {
    process.stdin.resume();
    process.stdin.on("end", () => server.close());
  }
  for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close());
}
