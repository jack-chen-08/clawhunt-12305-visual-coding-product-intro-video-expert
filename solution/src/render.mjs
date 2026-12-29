// Canvas 2D 渲染：只读 state（timeline.stateAt 的输出），不读时钟、不随机 → 同帧必同画面。
// 三类转场合成（dissolve 叠化 / slide 推拉 / wipe 擦除）+ 10 镜 + 双轴曲线 + 粒子 + 滚动数字 + 章节刻度。
import { SCENES, FOOTNOTE, CHART_BOX, curveSeries, chartPointP, chartPointT, X_MAX } from "./timeline.mjs";

const PAL = {
  s1: ["#101a2b", "#1c3556"], s2: ["#241d18", "#4a3223"], s3: ["#0e2a33", "#14586b"],
  s4: ["#141d33", "#23386b"], s5: ["#122a26", "#1d5a4c"], s6: ["#2a1f14", "#5c3c1a"],
  s7: ["#101f2b", "#1d4a63"], s8: ["#2b1a1a", "#5e2626"], s9: ["#1a1a24", "#2e2e45"],
  s10: ["#12222a", "#1d4b5c"],
};
const ACCENT = "#4fd1c5";
const WARM = "#ffb45c";
const FONT = "\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function bg(ctx, w, h, id, p) {
  const [a, b] = PAL[id] || PAL.s1;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, a); g.addColorStop(Math.min(1, 0.25 + p * 0.75), b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,.05)";
  for (let i = 0; i < 9; i++) ctx.fillRect((i * 173) % w, 0, 1, h);
}
function text(ctx, s, x, y, size, color = "#fff", weight = 700, alpha = 1, align = "center") {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(String(s ?? ""), x, y); ctx.restore();
}
function card(ctx, x, y, w, h, r = 18, fill = "rgba(255,255,255,.09)") {
  ctx.save(); ctx.fillStyle = fill; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore();
}
function dots(ctx, ps, w, h) {
  ctx.save();
  for (const p of ps) {
    ctx.globalAlpha = p.alpha; ctx.fillStyle = "#cfefff";
    ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.size, 0, 7); ctx.fill();
  }
  ctx.restore();
}
/** 便携储能电源机体（Canvas 纯绘制，无图片素材）。 */
function device(ctx, cx, cy, s, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = "#dbe7ea"; rr(ctx, cx - 105 * s, cy - 150 * s, 210 * s, 300 * s, 24 * s); ctx.fill();
  ctx.fillStyle = "#0e2a33"; rr(ctx, cx - 78 * s, cy - 122 * s, 156 * s, 84 * s, 12 * s); ctx.fill();
  ctx.fillStyle = ACCENT; ctx.fillRect(cx - 56 * s, cy - 96 * s, 112 * s * 0.72, 8 * s);
  ctx.fillStyle = "rgba(14,42,51,.72)";
  for (let i = 0; i < 4; i++) { rr(ctx, cx - 76 * s + i * 40 * s, cy - 16 * s, 30 * s, 14 * s, 5 * s); ctx.fill(); }
  for (let i = 0; i < 2; i++) { rr(ctx, cx - 76 * s + i * 80 * s, cy + 24 * s, 70 * s, 50 * s, 8 * s); ctx.fill(); }
  rr(ctx, cx - 16 * s, cy + 96 * s, 32 * s, 32 * s, 16 * s); ctx.fill();
  ctx.restore();
}
function portIcon(ctx, kind, x, y, s, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = ACCENT; ctx.lineWidth = 4 * s; ctx.fillStyle = "rgba(255,255,255,.10)";
  if (kind === "usbc") { rr(ctx, x - 34 * s, y - 16 * s, 68 * s, 32 * s, 16 * s); ctx.fill(); ctx.stroke(); }
  else if (kind === "ac") {
    rr(ctx, x - 34 * s, y - 34 * s, 68 * s, 68 * s, 16 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(x - 12 * s, y + 4 * s, 5 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12 * s, y + 4 * s, 5 * s, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x, y, 30 * s, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, 7); ctx.fillStyle = ACCENT; ctx.fill();
  }
  ctx.restore();
}
function sceneLike(index) {
  const sc = SCENES[index];
  return { scene: sc.id, sceneIndex: index, sceneName: sc.name, title: sc.title, beatsTotal: sc.beats.length };
}

function drawScene(ctx, w, h, ss, st) {
  const cx = w / 2, cy = h / 2;
  const a = ss.fade, slide = (1 - ss.slide) * 36;
  const sc = SCENES[ss.sceneIndex];

  bg(ctx, w, h, ss.scene, st.progress);
  if (ss.scene === "s1" || ss.scene === "s10") dots(ctx, st.particles || [], w, h);
  text(ctx, sc.title, cx, 82, 36, "#fff", 800, a);

  if (ss.scene === "s1") {
    text(ctx, "承岳", cx, cy - 70 + slide, 104, "#fff", 800, a);
    if (ss.beatsShown >= 1) text(ctx, sc.beats[0], cx, cy + 34, 36, ACCENT, 700, a);
    if (ss.beatsShown >= 2) text(ctx, sc.beats[1], cx, cy + 100, 26, "rgba(255,255,255,.8)", 500, a);
  } else if (ss.scene === "s2") {
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      const y = 200 + i * 108;
      card(ctx, cx - 250 + slide, y - 38, 500, 76);
      ctx.save(); ctx.fillStyle = WARM; ctx.globalAlpha = 0.95;
      ctx.beginPath(); ctx.arc(cx - 198 + slide, y, 18, 0, 7); ctx.fill(); ctx.restore();
      text(ctx, b, cx + 24 + slide, y, 28, "#ffe6c7", 600);
    });
  } else if (ss.scene === "s3") {
    device(ctx, cx - 150, cy + 16, 0.92, a);
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      text(ctx, b, cx + 180, cy - 40 + i * 74, i === 0 ? 42 : 30, i === 0 ? "#fff" : ACCENT, 700, a);
    });
  } else if (ss.scene === "s4") {
    const kinds = ["usbc", "ac", "dc"];
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      const y = 210 + i * 130;
      card(ctx, 190, y - 52, 900, 104, 16);
      portIcon(ctx, kinds[i], 268 + slide, y, 1.1, a);
      text(ctx, b, 380, y, 32, i === 0 ? "#fff" : "#dbe9ff", 700, a, "left");
    });
  } else if (ss.scene === "s5") {
    const cw = (w - 200) / 3 - 24;
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      const x = 100 + i * ((w - 200) / 3);
      card(ctx, x, 200 + (1 - ss.slide) * 30, cw, 280);
      text(ctx, ["①", "②", "③"][i], x + cw / 2, 268, 40, ACCENT, 800);
      text(ctx, b, x + cw / 2, 360, 26, "#eaf6ff", 700);
    });
  } else if (ss.scene === "s6") {
    const bx = 180, bw = 700;
    if (ss.beatsShown >= 1) {
      text(ctx, sc.beats[0], bx, 236, 26, "#ffd9b3", 600, a, "left");
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = "#c98a4b";
      rr(ctx, bx, 262, bw * 0.34, 52, 12); ctx.fill(); ctx.restore();
    }
    if (ss.beatsShown >= 2) {
      text(ctx, sc.beats[1], bx, 372, 26, ACCENT, 700, a, "left");
      ctx.save(); ctx.globalAlpha = 0.95; ctx.fillStyle = ACCENT;
      rr(ctx, bx, 398, bw * 0.9 * ss.slide, 52, 12); ctx.fill(); ctx.restore();
    }
    if (ss.beatsShown >= 3) text(ctx, sc.beats[2], cx, 540, 28, "#ffe6c7", 700, a);
  } else if (ss.scene === "s7") {
    const b = CHART_BOX, pts = curveSeries();
    ctx.save(); ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1;
    ctx.strokeRect(b.x0, b.y1, b.x1 - b.x0, b.y0 - b.y1);
    ctx.setLineDash([4, 6]); ctx.globalAlpha = 0.28 * a;
    for (const p of [200, 400, 600]) { const q = chartPointP(0, p); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(b.x1, q.y); ctx.stroke(); }
    ctx.restore();
    text(ctx, "输出功率 W", b.x0, b.y1 - 22, 15, "rgba(255,255,255,.72)", 500, a, "left");
    text(ctx, "机身温度 ℃", b.x1, b.y1 - 22, 15, WARM, 600, a, "right");
    text(ctx, "0 分钟", b.x0, b.y0 + 24, 15, "rgba(255,255,255,.65)", 500, a, "left");
    text(ctx, `${X_MAX} 分钟`, b.x1, b.y0 + 24, 15, "rgba(255,255,255,.65)", 500, a, "right");
    text(ctx, "600", b.x0 - 8, b.y1 + 12, 14, "rgba(255,255,255,.6)", 500, a, "right");
    text(ctx, "200", b.x0 - 8, b.y0, 14, "rgba(255,255,255,.6)", 500, a, "right");
    text(ctx, "50", b.x1 + 8, b.y1 + 12, 14, WARM, 500, a, "left");
    text(ctx, "25", b.x1 + 8, b.y0, 14, WARM, 500, a, "left");
    if (pts.length) {
      for (const [key, fn, color] of [["power", chartPointP, ACCENT], ["temp", chartPointT, WARM]]) {
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.globalAlpha = a; ctx.beginPath();
        pts.forEach((p, i) => { const q = fn(p.minute, p[key]); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
        ctx.stroke(); ctx.restore();
        const p0 = fn(pts[0].minute, pts[0][key]), p1 = fn(pts[pts.length - 1].minute, pts[pts.length - 1][key]);
        ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(p0.x, p0.y, 5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(p1.x, p1.y, 5, 0, 7); ctx.fill(); ctx.restore();
      }
      text(ctx, `${pts[0].power}W / ${pts[0].temp}℃`, chartPointP(0, pts[0].power).x + 8, chartPointP(0, pts[0].power).y - 20, 18, ACCENT, 700, a, "left");
      text(ctx, `${pts[pts.length - 1].power}W / ${pts[pts.length - 1].temp}℃`, chartPointP(pts[pts.length - 1].minute, pts[pts.length - 1].power).x - 8, chartPointP(pts[pts.length - 1].minute, pts[pts.length - 1].power).y + 26, 18, WARM, 700, a, "right");
    } else {
      text(ctx, "数据未加载", cx, cy, 26, "#ff8a8a", 700, a);
    }
    text(ctx, "—— 功率 W", 760, 300, 18, ACCENT, 700, a, "left");
    text(ctx, "—— 温度 ℃", 760, 334, 18, WARM, 700, a, "left");
    if (ss.beatsShown >= 1) text(ctx, sc.beats[0], 760, 400, 26, "#fff", 800, a, "left");
  } else if (ss.scene === "s8") {
    // 温度阈值刻度盘：25℃ → 80℃，55℃ 降功率、80℃ 断电
    const gx = 380, gy = 420, R = 190;
    ctx.save(); ctx.lineWidth = 18; ctx.globalAlpha = 0.85 * a;
    ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.arc(gx, gy, R, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = WARM; ctx.beginPath(); ctx.arc(gx, gy, R, Math.PI + Math.PI * (30 / 55), 2 * Math.PI); ctx.stroke();
    // 55℃ 与 80℃ 刻度线（25℃→180°、80℃→0°）
    for (const [deg, col] of [[55, WARM], [80, "#ff6b6b"]]) {
      const ang = Math.PI + Math.PI * ((deg - 25) / 55);
      ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(gx + Math.cos(ang) * (R - 22), gy + Math.sin(ang) * (R - 22));
      ctx.lineTo(gx + Math.cos(ang) * (R + 22), gy + Math.sin(ang) * (R + 22)); ctx.stroke();
    }
    ctx.restore();
    text(ctx, "25℃", gx - R - 26, gy + 6, 18, "rgba(255,255,255,.7)", 600, a, "right");
    text(ctx, "80℃", gx + R + 26, gy + 6, 18, "#ff6b6b", 700, a, "left");
    text(ctx, "机身温度", gx, gy - 60, 22, "rgba(255,255,255,.8)", 600, a);
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      const y = 240 + i * 92;
      card(ctx, 640, y - 38, 520, 76, 14);
      text(ctx, b, 900, y, 26, "#fff", 700, a);
    });
  } else if (ss.scene === "s9") {
    sc.beats.forEach((b, i) => {
      if (i >= ss.beatsShown) return;
      const y = 176 + i * 88;
      card(ctx, 140, y - 36, 640, 72, 12);
      text(ctx, b, 460, y, 28, "#fff", 700, a);
    });
    if (ss.beatsShown >= 1) {
      text(ctx, String(ss.counter), 1010, 300, 86, ACCENT, 800, a);
      text(ctx, "Wh 标称容量", 1010, 366, 20, "rgba(255,255,255,.72)", 600, a);
    }
    text(ctx, FOOTNOTE, cx, h - 56, 14, "rgba(255,255,255,.55)", 500, a);
  } else {
    text(ctx, sc.beats[0], cx, cy - 30 + slide, 52, "#fff", 800, a);
    text(ctx, "承岳 CW-600 · 首发 ¥2999", cx, cy + 46, 30, ACCENT, 700, a);
    ctx.save(); ctx.globalAlpha = 0.92 * a; ctx.fillStyle = "#ffd166";
    rr(ctx, cx - 120, cy + 96, 240, 56, 28); ctx.fill(); ctx.restore();
    text(ctx, "立即了解", cx, cy + 125, 24, "#2b1f12", 800, a);
  }
}

function curSlice(st) {
  return {
    ...sceneLike(st.sceneIndex), local: st.local, beatsShown: st.beatsShown,
    slide: st.slide, fade: st.fade, counter: st.counter,
  };
}
function fullSlice(index) {
  return {
    ...sceneLike(index), local: 1, beatsShown: SCENES[index].beats.length, slide: 1, fade: 1, counter: 0,
  };
}

export function draw(ctx, w, h, st) {
  const cx = w / 2, h0 = h;
  const tr = st.trans;
  if (tr.active && tr.fromSceneIndex >= 0 && tr.mix < 1) {
    // 三类转场合成：dissolve 叠化 / slide 推拉 / wipe 擦除
    if (tr.kind === "slide") {
      ctx.save(); ctx.translate(-tr.mix * w, 0); drawScene(ctx, w, h, fullSlice(tr.fromSceneIndex), st); ctx.restore();
      ctx.save(); ctx.translate((1 - tr.mix) * w, 0); drawScene(ctx, w, h, curSlice(st), st); ctx.restore();
    } else if (tr.kind === "wipe") {
      drawScene(ctx, w, h, fullSlice(tr.fromSceneIndex), st);
      ctx.save(); ctx.beginPath();
      if (tr.dir === "ttb") ctx.rect(0, 0, w, h * tr.mix); else ctx.rect(0, 0, w * tr.mix, h);
      ctx.clip(); drawScene(ctx, w, h, curSlice(st), st); ctx.restore();
    } else {
      drawScene(ctx, w, h, fullSlice(tr.fromSceneIndex), st);
      ctx.save(); ctx.globalAlpha = tr.mix; drawScene(ctx, w, h, curSlice(st), st); ctx.restore();
    }
  } else {
    drawScene(ctx, w, h, curSlice(st), st);
  }
  if (st.caption) {
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = "#000";
    rr(ctx, cx - 330, h0 - 122, 660, 46, 10); ctx.fill(); ctx.restore();
    text(ctx, st.caption, cx, h0 - 99, 22, "#fff", 600);
  }
  // 进度条 + 10 个章节刻度（每镜起点一个）
  const barY = h0 - 30, barW = w - 80;
  ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(40, barY, barW, 6);
  ctx.fillStyle = ACCENT; ctx.fillRect(40, barY, barW * st.progress, 6);
  for (const s of SCENES) {
    const x = 40 + barW * (s.start / 60);
    ctx.fillStyle = s.id === st.scene ? ACCENT : "rgba(255,255,255,.55)";
    ctx.fillRect(x, barY - 5, 2, 16);
  }
  text(ctx, `S${String(st.sceneIndex + 1).padStart(2, "0")} ${String(st.frame).padStart(4, "0")}/1800`,
    w - 118, 34, 15, "rgba(255,255,255,.78)", 600);
  return st;
}
