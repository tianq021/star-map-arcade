"use strict";
(() => {
  if (sandbox || location.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(location.hostname)) return;
  let ready = false, timer, lastBody, lastId, queue = Promise.resolve();
  const status = text => {
    const el = $("serverBackupStatus");
    if (el) { el.hidden = false; el.textContent = text; }
  };

  async function upload() {
    const body = localStorage.getItem(storageKey);
    if (!body) return null;
    if (body === lastBody) return lastId;
    let client = localStorage.getItem("star-route.backup-client");
    if (!client) {
      client = crypto.randomUUID();
      localStorage.setItem("star-route.backup-client", client);
    }
    const payload = JSON.stringify({ client, profile: JSON.parse(body) });
    const result = await fetch("/api/backups", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: payload,
      keepalive: new Blob([payload]).size < 60000
    });
    if (!result.ok) throw new Error((await result.json()).error || "备份失败");
    lastId = (await result.json()).id;
    lastBody = body;
    status("已备份到本机服务");
    return lastId;
  }
  function flush() {
    clearTimeout(timer);
    // Read the latest browser save inside the lock so a slower tab cannot upload an older round last.
    const work = () => navigator.locks ? navigator.locks.request("star-map-backup", upload) : upload();
    queue = queue.catch(() => {}).then(work);
    return queue;
  }
  function sync() {
    if (ready) flush().catch(err => status("进度已保存在浏览器，服务备份待重试。" + err.message));
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(sync, 650); }
  async function connect() {
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok || (await response.json()).service !== "star-map-arcade") return;
      ready = true;
      if ($("adminLink")) $("adminLink").hidden = false;
      status("本机自动备份已开启");
      sync();
    } catch { ready = false; }
  }
  window.arcadeBackup = { flush };
  window.addEventListener("arcade-save", schedule);
  window.addEventListener("storage", e => {
    if (e.key === storageKey) { lastBody = undefined; lastId = undefined; }
  });
  window.addEventListener("pagehide", sync);
  window.addEventListener("online", connect);
  document.addEventListener("visibilitychange", () => { if (ready) sync(); else if (!document.hidden) connect(); });
  setInterval(() => { if (!document.hidden) { if (ready) sync(); else connect(); } }, 30000);
  connect();
})();
