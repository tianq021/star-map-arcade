"use strict";

// 大厅封面动画：把 shared/illustrations.js 里的插画铺到每张游戏卡片上。
const covers=[...document.querySelectorAll(".cover canvas")].map(canvas=>({
  canvas,ctx:canvas.getContext("2d"),art:illustrations[canvas.closest("a").dataset.game]
}));
function drawCover({canvas,ctx,art},time){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!ctx)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const gradient=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.7);
  gradient.addColorStop(0,art.center);gradient.addColorStop(1,art.edge);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  for(let i=0;i<40;i++)dot(ctx,((i*137+13)%389)/389*w,((i*103+41)%257)/257*h,i%6===0?1:.65,"#a8bbc05c");
  ctx.save();ctx.translate(w/2,h/2);const scale=Math.min(w/247,h/140);ctx.scale(scale,scale);art.draw(ctx,time);ctx.restore();
}
let frame=0,last=0;
function paint(time){
  frame=0;if(document.hidden)return;
  const still=document.documentElement.dataset.motion==="off";
  if(still||time-last>=60||last===0){for(const cover of covers)drawCover(cover,still?0:time/1000);last=time;}
  if(!still)frame=requestAnimationFrame(paint);
}
function requestPaint(){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(paint);}
new ResizeObserver(requestPaint).observe($("title").closest("main"));
new MutationObserver(requestPaint).observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]});
document.addEventListener("visibilitychange",requestPaint);requestPaint();