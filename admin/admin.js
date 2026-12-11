"use strict";
const online = location.protocol === "http:" && ["localhost", "127.0.0.1"].includes(location.hostname);
let backups = [], busy = false;
const formatTime = value => new Date(value).toLocaleString("zh-CN", { hour12: false });
function message(text) { $("adminNotice").textContent = text; }
async function api(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) throw new Error((await res.json()).error || "服务请求失败");
  return res.json();
}
async function pin(id, pinned) {
  await api("/api/backups/" + id + "/pin", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pinned })
  });
}
function action(label, fn) {
  const button = document.createElement("button");
  button.className = "quiet"; button.textContent = label;
  button.onclick = async () => {
    if (busy) return;
    busy = true; button.disabled = true;
    try { await fn(); await refresh(); }
    catch (err) { message(err.message); }
    finally { busy = false; button.disabled = false; }
  };
  return button;
}
function render() {
  const rows = backups.filter(row => !$("pinnedOnly").checked || row.pinned);
  $("backups").replaceChildren(); $("empty").hidden = rows.length > 0;
  $("empty").textContent = backups.length ? "还没有保留的备份。" : "从本机大厅开始一局游戏后，第一份存档会出现在这里。";
  for (const b of rows) {
    const row = $("backups").insertRow(), time = row.insertCell(), client = document.createElement("small");
    time.append(formatTime(b.created)); client.textContent = "浏览器 " + b.client.slice(0, 8); time.append(client);
    row.insertCell().textContent = b.game + " · " + b.current;
    row.insertCell().textContent = b.points + " 分 / " + b.wins + " 图";
    const actions = row.insertCell(), link = document.createElement("a");
    actions.className = "backupActions"; link.href = "/api/backups/" + b.id; link.download = "星图游艺室-备份-" + b.id + ".json"; link.textContent = "下载";
    actions.append(action(b.pinned ? "取消保留" : "保留", () => pin(b.id, !b.pinned)), link, action("恢复", async () => {
      if (!confirm("将这份备份恢复到当前浏览器？已有进度会先备份。")) return;
      const data = await api("/api/backups/" + b.id);
      if (!checkProfile(data)) throw new Error("备份无法通过游戏存档校验。");
      await window.arcadeBackup.flush();
      profile = data; profile.version = 4; profile.last ??= {}; profile.favorites ??= []; stats = totals();
      writeProfile(); await window.arcadeBackup.flush(); message("已恢复。返回大厅即可继续。");
    }));
  }
}
async function refresh() {
  try {
    const [health, rows] = await Promise.all([api("/api/health"), api("/api/backups")]);
    $("online").textContent = "运行中"; $("started").textContent = formatTime(health.started);
    $("gameCount").textContent = health.games; backups = rows; render();
  } catch (err) { $("online").textContent = "连接失败"; message("未能读取后台。请确认本机服务正在运行。"); }
}
$("pinnedOnly").onchange = render;
$("refresh").onclick = refresh;
if (online) {
  refresh(); setInterval(() => { if (!document.hidden && !busy) refresh(); }, 15000);
} else {
  $("online").textContent = "离线页面"; $("refresh").disabled = true;
  const link = document.createElement("a"); link.href = "http://127.0.0.1:4173/admin"; link.textContent = "打开本机管理后台"; $("adminNotice").append(link);
}
