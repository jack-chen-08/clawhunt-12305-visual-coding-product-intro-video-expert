// 纯函数时间轴核（无 DOM / 无时钟 / 无随机）：浏览器与 node:test 共用同一份。
// 视频规格：30 fps × 60 s = 1800 帧；10 镜；镜间 0.5 s 转场（三类：dissolve / slide / wipe）。
// 所有画面状态都是 t 的函数，同 t 必得同画面；粒子与滚动数字也都由 (i, frame) 或 (local) 纯函数给出。

export const FPS = 30;
export const DURATION = 60;                    // 秒
export const FRAMES = FPS * DURATION;          // 1800
export const TRANSITION = 0.5;                 // 秒（= 15 帧）镜间转场时长

// 镜内卖点出现阈值：第 i 个（从 0 起）在镜内进度 ≥ 0.08 + 0.18·i 时出现
export const BEAT_START = 0.08;
export const BEAT_STEP = 0.18;
export const beatAt = (i) => Math.round((BEAT_START + i * BEAT_STEP) * 1000) / 1000;

export const SCENES = [
  { id: "s1", name: "品牌开场", start: 0, end: 4, title: "承岳", beats: ["承岳 CW-600", "把电带到野外"] },
  { id: "s2", name: "痛点", start: 4, end: 10, title: "野外没电的三个瞬间", beats: ["手机只剩 1%", "相机电池告急", "车胎要打气"] },
  { id: "s3", name: "产品亮相", start: 10, end: 16, title: "一台顶三台", beats: ["600Wh 容量", "600W 输出"] },
  { id: "s4", name: "接口一览", start: 16, end: 22, title: "六个口，同时用", beats: ["4×USB-C", "2×AC 220V", "1×车载 DC"] },
  { id: "s5", name: "三大技术点", start: 22, end: 29, title: "三个看不见的功夫", beats: ["磷酸铁锂电芯", "智能温控风机", "一体铝壳提手"] },
  { id: "s6", name: "对比", start: 29, end: 35, title: "换掉一台油机", beats: ["油机 1 小时 0.6L 油", "CW-600 满电 600Wh", "噪音 52dB(A)（实验室）"] },
  { id: "s7", name: "放电曲线", start: 35, end: 42, title: "60 分钟，功率与温度", beats: ["600W 起，240W 落"] },
  { id: "s8", name: "温控安全", start: 42, end: 47, title: "过热就降功率", beats: ["55℃ 降功率", "80℃ 断电保护", "电芯 2000 次循环（实验室）"] },
  { id: "s9", name: "参数与价格", start: 47, end: 54, title: "关键参数", beats: ["容量 600Wh", "输出 600W", "整机 9.8kg", "首发 ¥2999"] },
  { id: "s10", name: "结尾 CTA", start: 54, end: 60, title: "把电带到野外", beats: ["把电带到野外"] },
];

export const FOOTNOTE = "注：容量与输出为实验室工况（25℃）标称口径，实际因负载与环境而异";

// 转场类型按镜界轮转；wipe 的方向在两次 wipe 之间交替（第 3 界 ltr、第 6 界 ttb、第 9 界 ltr）
export const TRANS_KINDS = ["dissolve", "slide", "wipe"];
export const transKind = (k) => (k <= 0 ? null : TRANS_KINDS[(k - 1) % TRANS_KINDS.length]);
export const transDir = (k) => {
  const kind = transKind(k);
  if (kind !== "wipe") return null;
  return Math.floor((k - 1) / 3) % 2 === 0 ? "ltr" : "ttb";
};

// 双字幕轨：同一时刻每条轨至多一条（相邻 cue 首尾相接不重叠）
export const CAPTIONS = [
  { start: 0, end: 4, zh: "承岳 CW-600 便携储能电源", en: "Chengyue CW-600 portable power station" },
  { start: 4, end: 10, zh: "野外没电的三个瞬间", en: "Three moments without power outdoors" },
  { start: 10, end: 16, zh: "600Wh 容量，600W 输出", en: "600Wh capacity, 600W output" },
  { start: 16, end: 22, zh: "六个口，同时用", en: "Six ports, used at once" },
  { start: 22, end: 29, zh: "三个看不见的功夫", en: "Three invisible engineering details" },
  { start: 29, end: 35, zh: "换掉一台油机，噪音 52dB(A)（实验室）", en: "Replace a fuel generator, 52dB(A) noise (lab)" },
  { start: 35, end: 42, zh: "60 分钟放电曲线：功率与机身温度", en: "60-minute discharge: power and case temperature" },
  { start: 42, end: 47, zh: "过热就降功率，过载就断电", en: "Derate when hot, cut off when overloaded" },
  { start: 47, end: 54, zh: "关键参数与首发价", en: "Key specs and launch price" },
  { start: 54, end: 60, zh: "把电带到野外", en: "Bring power outdoors" },
];

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const easeInOut = (x) => { const v = clamp01(x); return v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v); };
export const easeOut = (x) => { const v = clamp01(x); return 1 - (1 - v) ** 3; };
const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;
const r4 = (x) => Math.round(x * 10000) / 10000;

// ── 确定性粒子（S1 / S10 的环境尘点）：位置是 (i, frame) 的纯函数，逐帧匀速漂移、不回退 ──
export const PARTICLE_SEED = 600;
export const PARTICLE_COUNT = 18;
export function mulberry32(a) {
  let s = a | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wrap01 = (v) => ((v % 1) + 1) % 1;
export function particles(frame, n = PARTICLE_COUNT) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const rnd = mulberry32(PARTICLE_SEED + i * 977);
    const bx = rnd(), by = rnd();
    const vx = (rnd() - 0.5) * 0.0024, vy = -(0.0006 + rnd() * 0.0012);
    const size = 1.5 + rnd() * 2.5, alpha = 0.22 + rnd() * 0.4;
    out.push({
      x: r4(wrap01(bx + vx * frame)), y: r4(wrap01(by + vy * frame)),
      size: r3(size), alpha: r4(alpha),
    });
  }
  return out;
}

// ── 滚动数字（S9 主数字）：easeOut 插值，值域 [0, target] ──
export const ROLL_TARGET = 600;
export const ROLL_START = 0.08;
export const ROLL_SPAN = 0.18;
export const rollAt = (target, x) => Math.round(target * easeOut(clamp01(x)));

export function sceneIndexAt(t) {
  const c = Math.max(0, Math.min(DURATION - 1e-9, t));
  for (let i = 0; i < SCENES.length; i++) if (c < SCENES[i].end) return i;
  return SCENES.length - 1;
}

/** 任意镜在给定镜内进度 local 下的状态片（渲染与断言共用）。 */
export function sceneState(index, local) {
  const sc = SCENES[index];
  const l = clamp01(local);
  const beatsShown = sc.beats.filter((_, i) => l >= beatAt(i) - 1e-12).length;
  return {
    scene: sc.id, sceneIndex: index, sceneName: sc.name, title: sc.title,
    local: r4(l),
    beatsShown, beatsTotal: sc.beats.length,
    slide: r4(easeInOut(clamp01((l - 0.05) * 1.6))),
    fade: r4(easeOut(Math.min(1, l * 5))),
    counter: index === 8 ? rollAt(ROLL_TARGET, (l - ROLL_START) / ROLL_SPAN) : 0,
  };
}

/** 一帧的完整状态：纯对象，可序列化、可检查（render 只读它，不改它）。 */
export function stateAt(t) {
  const time = Math.max(0, Math.min(DURATION, t));
  const k = sceneIndexAt(time);
  const sc = SCENES[k];
  const local = clamp01((time - sc.start) / (sc.end - sc.start));
  const since = time - sc.start;
  const active = k > 0 && since < TRANSITION - 1e-9;
  const mix = active ? r4(clamp01(since / TRANSITION)) : 0;
  const cur = sceneState(k, local);
  const frame = Math.min(FRAMES - 1, Math.round(time * FPS));
  return {
    t: r3(time),
    frame,
    scene: cur.scene, sceneIndex: k, sceneName: cur.sceneName, title: cur.title,
    local: cur.local, slide: cur.slide, fade: cur.fade, counter: cur.counter,
    beatsShown: cur.beatsShown, beatsTotal: cur.beatsTotal,
    progress: r4(time / DURATION),
    caption: captionAt(time),
    captionEn: captionEnAt(time),
    particles: (sc.id === "s1" || sc.id === "s10") ? particles(frame) : [],
    trans: { active, mix, kind: transKind(k), dir: transDir(k), fromSceneIndex: active ? k - 1 : -1 },
  };
}

export const stateOfFrame = (f) => stateAt(f / FPS);

/** 字幕（中文主轨）：t 时刻唯一在屏的 cue（无则空串）。 */
export function captionAt(t) {
  for (const c of CAPTIONS) if (t >= c.start - 1e-9 && t < c.end - 1e-9) return c.zh;
  return "";
}
/** 字幕（英文轨）：与中文轨同源同区间。 */
export function captionEnAt(t) {
  for (const c of CAPTIONS) if (t >= c.start - 1e-9 && t < c.end - 1e-9) return c.en;
  return "";
}

const tc = (sec) => {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
};

/** 导出 SRT 字幕文件内容（中文轨 / 英文轨各一份，确定性）。 */
export function srt() {
  return CAPTIONS.map((c, i) => `${i + 1}\n${tc(c.start)} --> ${tc(c.end)}\n${c.zh}\n`).join("\n");
}
export function srtEn() {
  return CAPTIONS.map((c, i) => `${i + 1}\n${tc(c.start)} --> ${tc(c.end)}\n${c.en}\n`).join("\n");
}

const pDigest = (ps) => (ps.length ? r3(ps.reduce((a, p) => a + p.x + p.y, 0)) : 0);

/** 确定性指纹：同 state 必得同数（测试与「两次加载画面一致」用）。 */
export function checksum(frame) {
  const s = stateOfFrame(frame);
  const str = [s.t, s.scene, s.local, s.progress, s.beatsShown, s.slide, s.fade, s.counter,
    s.trans.active ? 1 : 0, s.trans.mix, s.trans.kind || "-", s.caption, s.captionEn,
    pDigest(s.particles)].join("|");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** 整条时间轴的指纹（跨运行时对拍用）。 */
export function timelineHash(frames = FRAMES) {
  let acc = 2166136261;
  for (let f = 0; f < frames; f++) {
    const c = checksum(f);
    for (let i = 0; i < c.length; i++) { acc ^= c.charCodeAt(i); acc = Math.imul(acc, 16777619); }
  }
  return (acc >>> 0).toString(16).padStart(8, "0");
}

/** 分镜表（导出用）：每镜起止秒 + 帧区间 + 卖点 + 入场转场类型/方向。 */
export function shotList() {
  return SCENES.map((s, i) => ({
    id: s.id, name: s.name, title: s.title,
    start: s.start, end: s.end, seconds: r3(s.end - s.start),
    frames: [s.start * FPS, s.end * FPS - 1],
    beats: s.beats.slice(),
    transition: i === 0 ? null : { kind: transKind(i), dir: transDir(i), frames: Math.round(TRANSITION * FPS) },
  }));
}

// ── 数据驱动：放电曲线（唯一真源 inputs/放电曲线.csv，由调用方读入后 init）──
let CURVE = null;

export function parseCurveCsv(text) {
  const rows = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("分钟")) continue;
    const [m, p, c] = line.split(",");
    const minute = Number(m), power = Number(p), temp = Number(c);
    if (!Number.isFinite(minute) || !Number.isFinite(power) || !Number.isFinite(temp)) continue;
    rows.push({ minute, power, temp });
  }
  return rows;
}

export function initCurve(rows) {
  CURVE = rows.map((r) => ({ minute: Number(r.minute), power: Number(r.power), temp: Number(r.temp) }));
  return CURVE.length;
}

export const curveLoaded = () => Array.isArray(CURVE) && CURVE.length > 0;
export const curveSeries = () => (CURVE ? CURVE.map((r) => ({ ...r })) : []);
export function curveAt(minute) {
  if (!CURVE) return null;
  const r = CURVE.find((x) => x.minute === minute);
  return r ? { minute: r.minute, power: r.power, temp: r.temp } : null;
}

// 双轴折线图绘图区（画布坐标）与两个纯映射：功率走左轴、温度走右轴；横轴 0–59 分钟
export const CHART_BOX = { x0: 120, x1: 660, y0: 500, y1: 180, pMin: 200, pMax: 600, tMin: 25, tMax: 50 };
export const X_MIN = 0;
export const X_MAX = 59;
const chartX = (minute) => r2(CHART_BOX.x0 + ((minute - X_MIN) / (X_MAX - X_MIN)) * (CHART_BOX.x1 - CHART_BOX.x0));
export function chartPointP(minute, power) {
  const b = CHART_BOX;
  return { x: chartX(minute), y: r2(b.y0 + ((power - b.pMin) / (b.pMax - b.pMin)) * (b.y1 - b.y0)) };
}
export function chartPointT(minute, temp) {
  const b = CHART_BOX;
  return { x: chartX(minute), y: r2(b.y0 + ((temp - b.tMin) / (b.tMax - b.tMin)) * (b.y1 - b.y0)) };
}
