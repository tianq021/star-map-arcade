"use strict";
/* 游戏页背景：每个玩法用自己的封面插画铺一张整页底图。
 * 素材来自 shared/illustrations.js（与大厅卡片同一份画）。
 * 低分辨率渲染 + 低透明度 + 暗角，保证棋盘和文字始终清晰可读；
 * 动画跟随「动画」设置，关闭动画时只画一帧静止画面。
 */
(function () {
  const mode = document.body && document.body.dataset.mode;
  const art = mode && typeof illustrations !== "undefined" ? illustrations[mode] : null;
  if (!art) return;

  document.documentElement.classList.add("backdrop");
  const canvas = document.createElement("canvas");
  canvas.id = "backdrop";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const state = { w: 0, h: 0, draws: 0 };
  const still = () => document.documentElement.dataset.motion === "off";

  function rgba(hex, alpha) {
    const text = String(hex).replace("#", "");
    const full = text.length === 3 ? text.split("").map((ch) => ch + ch).join("") : text;
    const value = parseInt(full.slice(0, 6), 16);
    if (Number.isNaN(value)) return "rgba(12,20,28," + alpha + ")";
    return "rgba(" + ((value >> 16) & 255) + "," + ((value >> 8) & 255) + "," + (value & 255) + "," + alpha + ")";
  }

  function sizeToViewport() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    const scale = 0.5;
    const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    state.w = w;
    state.h = h;
  }

  function frame(time) {
    const { w, h } = state;
    if (!w || !h || !ctx) return;
    const k = canvas.width / w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1) 底色：本玩法的取景色，从右上方亮到边缘暗
    const wash = ctx.createRadialGradient(w * 0.6, h * 0.4, 0, w * 0.6, h * 0.4, Math.max(w, h) * 0.95);
    wash.addColorStop(0, rgba(art.center, 0.72));
    wash.addColorStop(0.55, rgba(art.center, 0.4));
    wash.addColorStop(1, rgba(art.edge, 1));
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    // 2) 细星点，和页面 CSS 的星尘纹理同一调子
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + 13) % 389) / 389 * w;
      const y = ((i * 103 + 41) % 257) / 257 * h;
      const r = i % 6 === 0 ? 1.1 : 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = rgba("#a8bbc0", i % 6 === 0 ? 0.32 : 0.18);
      ctx.fill();
    }

    // 3) 插画本体：大、慢、淡
    const motion = still() ? 0 : time / 1000 * 0.55;
    ctx.save();
    ctx.translate(w * 0.54, h * 0.5);
    const scale = Math.min(w / 247, h / 140) * 1.55;
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.38;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    try { art.draw(ctx, motion); } catch {}
    ctx.globalAlpha = 1;
    ctx.restore();

    // 4) 暗角：四周压暗，中间留一点光
    const vignette = ctx.createRadialGradient(w * 0.52, h * 0.48, Math.min(w, h) * 0.18, w * 0.52, h * 0.48, Math.max(w, h) * 0.82);
    vignette.addColorStop(0, "rgba(7,14,20,0)");
    vignette.addColorStop(0.7, "rgba(7,14,20,0.16)");
    vignette.addColorStop(1, "rgba(7,14,20,0.52)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    state.draws++;
  }

  function paint(time) {
    sizeToViewport();
    frame(time || 0);
  }

  let frameId = 0, last = 0, lastW = 0, lastH = 0;
  function loop(time) {
    frameId = requestAnimationFrame(loop);
    if (document.hidden) return;
    if (window.innerWidth !== lastW || window.innerHeight !== lastH) {
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      paint(time);
      return;
    }
    if (still()) return;
    if (time - last < 80) return;
    last = time;
    frame(time);
  }

  window.addEventListener("resize", () => paint(last), { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(last); });
  new MutationObserver(() => paint(last)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });

  lastW = window.innerWidth;
  lastH = window.innerHeight;
  paint(0);
  if (!still()) frameId = requestAnimationFrame(loop);

  window.__backdrop = { mode, canvas, art, get draws() { return state.draws; } };
})();
