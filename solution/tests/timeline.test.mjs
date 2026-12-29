// node --test solution/tests/timeline.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FPS, DURATION, FRAMES, TRANSITION, SCENES, CAPTIONS, FOOTNOTE, CHART_BOX,
  beatAt, stateAt, stateOfFrame, sceneState, checksum, timelineHash, shotList,
  captionAt, captionEnAt, srt, srtEn, transKind, transDir, particles, rollAt,
  parseCurveCsv, initCurve, curveAt, curveSeries, chartPointP, chartPointT,
} from "../src/timeline.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const curveCsv = fs.readFileSync(path.join(ROOT, "inputs/放电曲线.csv"), "utf8");
initCurve(parseCurveCsv(curveCsv));

test("T01 规格 = 30fps × 60s = 1800 帧，10 镜首尾相接、帧区间无缝", () => {
  assert.equal(FPS, 30); assert.equal(DURATION, 60); assert.equal(FRAMES, 1800);
  assert.equal(SCENES.length, 10);
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    if (i > 0) assert.equal(s.start, SCENES[i - 1].end);
    assert.equal(s.start * FPS, shotList()[i].frames[0]);
    assert.equal(s.end * FPS - 1, shotList()[i].frames[1]);
  }
  assert.equal(SCENES[9].end, DURATION);
  assert.deepEqual(shotList().map((s) => s.frames),
    [[0, 119], [120, 299], [300, 479], [480, 659], [660, 869],
     [870, 1049], [1050, 1259], [1260, 1409], [1410, 1619], [1620, 1799]]);
});

test("T02 帧-时间一一映射：frame = round(t×30)，帧 1799 → t=59.967，不存在第 1800 帧", () => {
  assert.equal(stateOfFrame(0).t, 0);
  assert.equal(stateOfFrame(1799).t, 59.967);
  for (const f of [0, 1, 119, 120, 900, 1410, 1798, 1799]) {
    assert.equal(Math.round(stateOfFrame(f).t * FPS), f);
    assert.equal(stateOfFrame(f).frame, f);
  }
  assert.equal(stateAt(75).frame, 1799);        // 越界钳制
  assert.equal(stateAt(-3).frame, 0);
});

test("T03 progress 线性：帧 0 → 0、帧 900 → 0.5、帧 1799 → 0.9994", () => {
  assert.equal(stateOfFrame(0).progress, 0);
  assert.equal(stateOfFrame(900).progress, 0.5);
  assert.equal(stateOfFrame(1799).progress, 0.9994);
});

test("T04 转场 0.5s = 15 帧，三类轮转 + wipe 方向交替（第 3 界 ltr / 第 6 界 ttb / 第 9 界 ltr）", () => {
  assert.equal(Math.round(TRANSITION * FPS), 15);
  assert.equal(transKind(1), "dissolve"); assert.equal(transKind(2), "slide");
  assert.equal(transKind(3), "wipe"); assert.equal(transKind(4), "dissolve");
  assert.equal(transKind(6), "wipe"); assert.equal(transKind(9), "wipe");
  assert.deepEqual([transDir(1), transDir(2), transDir(3), transDir(6), transDir(9)],
    [null, null, "ltr", "ttb", "ltr"]);
  assert.equal(stateOfFrame(119).trans.active, false);            // 首镜无转场
  assert.equal(stateOfFrame(120).trans.kind, "dissolve");
  for (let f = 120; f <= 134; f++) {
    const s = stateOfFrame(f);
    assert.equal(s.trans.active, true);
    assert.equal(s.trans.fromSceneIndex, 0);
    assert.equal(s.trans.mix, Math.round(((f - 120) / 15) * 10000) / 10000);
  }
  assert.equal(stateOfFrame(135).trans.active, false);
  assert.equal(stateOfFrame(135).mix ?? stateOfFrame(135).trans.mix, 0);
  assert.equal(stateOfFrame(300).trans.kind, "slide");
  assert.equal(stateOfFrame(480).trans.kind, "wipe");
  assert.equal(stateOfFrame(480).trans.dir, "ltr");
  assert.equal(stateOfFrame(1050).trans.kind, "wipe");
  assert.equal(stateOfFrame(1050).trans.dir, "ttb");
  assert.equal(stateOfFrame(1620).trans.dir, "ltr");
});

test("T05 卖点阈值 = 0.08 + 0.18·i", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(beatAt), [0.08, 0.26, 0.44, 0.62, 0.8]);
});

test("T06 S2 三卖点逐个出现：帧 120→0、135→1、188→2、200→3", () => {
  assert.equal(stateOfFrame(120).beatsShown, 0);
  assert.equal(stateOfFrame(135).beatsShown, 1);
  assert.equal(stateOfFrame(188).beatsShown, 2);
  assert.equal(stateOfFrame(199).beatsShown, 2);
  assert.equal(stateOfFrame(200).beatsShown, 3);
});

test("T07 S9 四卖点取遍 0/1/2/3/4 且主数字滚动：local 0.08→0、0.26→600", () => {
  const vals = [];
  for (let f = 1410; f <= 1619; f++) {
    const n = stateOfFrame(f).beatsShown;
    if (vals[vals.length - 1] !== n) vals.push(n);
  }
  assert.deepEqual(vals, [0, 1, 2, 3, 4]);
  assert.equal(sceneState(8, 1).beatsShown, 4);
  assert.equal(rollAt(600, 0), 0);
  assert.equal(rollAt(600, 1), 600);
  assert.equal(sceneState(8, 0).counter, 0);
  assert.equal(sceneState(8, 0.08).counter, 0);
  assert.equal(sceneState(8, 0.26).counter, 600);
  assert.equal(sceneState(8, 0.5).counter, 600);
  assert.equal(stateOfFrame(1500).counter, 600);
  assert.equal(sceneState(2, 1).counter, 0);
});

test("T08 双字幕轨：10 条首尾相接覆盖 0–60s，任一时刻每条轨至多一条、无空档、中英各非空且互不相同", () => {
  assert.equal(CAPTIONS.length, 10);
  for (let i = 1; i < CAPTIONS.length; i++) assert.equal(CAPTIONS[i].start, CAPTIONS[i - 1].end);
  assert.equal(CAPTIONS[0].start, 0); assert.equal(CAPTIONS[9].end, DURATION);
  for (const c of CAPTIONS) { assert.ok(c.zh.length > 0); assert.ok(c.en.length > 0); assert.notEqual(c.zh, c.en); }
  for (let t = 0; t < DURATION; t += 0.05) {
    const hits = CAPTIONS.filter((c) => t >= c.start && t < c.end).length;
    assert.equal(hits, 1, `t=${t} 命中 ${hits} 条`);
  }
  assert.equal(captionAt(0), "承岳 CW-600 便携储能电源");
  assert.equal(captionEnAt(0), "Chengyue CW-600 portable power station");
  assert.equal(captionAt(59.967), "把电带到野外");
  assert.equal(captionEnAt(59.967), "Bring power outdoors");
  assert.equal(captionAt(60), ""); assert.equal(captionEnAt(60), "");
});

test("T09 SRT 导出两份：各 10 条、时间码格式 00:00:00,000 --> 00:00:04,000、含逐字文本", () => {
  const z = srt(), e = srtEn();
  assert.equal(z.split("-->").length - 1, 10);
  assert.equal(e.split("-->").length - 1, 10);
  assert.ok(z.startsWith("1\n00:00:00,000 --> 00:00:04,000\n承岳 CW-600 便携储能电源\n"));
  assert.ok(z.includes("10\n00:00:54,000 --> 00:01:00,000\n把电带到野外"));
  assert.ok(e.startsWith("1\n00:00:00,000 --> 00:00:04,000\nChengyue CW-600 portable power station\n"));
  assert.ok(e.includes("10\n00:00:54,000 --> 00:01:00,000\nBring power outdoors"));
});

test("T10 放电曲线数据：60 行、0 分钟 600W/26℃、59 分钟 240W/50℃、功率单调不增、温度单调不减", () => {
  const rows = curveSeries();
  assert.equal(rows.length, 60);
  assert.deepEqual(curveAt(0), { minute: 0, power: 600, temp: 26 });
  assert.deepEqual(curveAt(59), { minute: 59, power: 240, temp: 50 });
  assert.equal(rows[0].minute, 0); assert.equal(rows[59].minute, 59);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].power <= rows[i - 1].power, `功率在 ${i} 分钟处回升`);
    assert.ok(rows[i].temp >= rows[i - 1].temp, `温度在 ${i} 分钟处回落`);
  }
  assert.equal(curveAt(60), null);
});

test("T11 双轴坐标纯映射：功率走左轴、温度走右轴，四角与中点可复算", () => {
  assert.deepEqual(CHART_BOX, { x0: 120, x1: 660, y0: 500, y1: 180, pMin: 200, pMax: 600, tMin: 25, tMax: 50 });
  assert.deepEqual(chartPointP(0, 600), { x: 120, y: 180 });
  assert.deepEqual(chartPointP(59, 240), { x: 660, y: 468 });
  assert.deepEqual(chartPointT(0, 26), { x: 120, y: 487.2 });
  assert.deepEqual(chartPointT(59, 50), { x: 660, y: 180 });
  for (let m = 1; m <= 59; m++) assert.ok(chartPointP(m, 300).x > chartPointP(m - 1, 300).x);
});

test("T12 确定性粒子：18 个、(i, frame) 的纯函数、同帧深等、异帧不等、坐标 ∈ [0,1)", () => {
  const a = particles(0), b = particles(0), c = particles(1);
  assert.equal(a.length, 18);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual(a[0], { x: 0.2362, y: 0.4677, size: 3.31, alpha: 0.2916 });
  for (const p of a.concat(c)) {
    assert.ok(p.x >= 0 && p.x < 1 && p.y >= 0 && p.y < 1);
    assert.ok(p.size > 0 && p.alpha > 0);
  }
  assert.equal(stateOfFrame(0).particles.length, 18);      // S1 有粒子
  assert.equal(stateOfFrame(1620).particles.length, 18);   // S10 有粒子
  assert.equal(stateOfFrame(900).particles.length, 0);     // 其余镜无粒子
});

test("T13 确定性指纹固定：帧 0=d8b191e1、帧 900=0c0c2df7、帧 1799=29d7c0a7，整条时间轴=6a0ea17e", () => {
  assert.equal(checksum(0), "d8b191e1");
  assert.equal(checksum(900), "0c0c2df7");
  assert.equal(checksum(1799), "29d7c0a7");
  assert.equal(timelineHash(), "6a0ea17e");
});

test("T14 相邻帧指纹互不相同（防「整片静止」假通过）", () => {
  for (let f = 1; f < FRAMES; f++) assert.notEqual(checksum(f), checksum(f - 1), `帧 ${f} 与前帧同指纹`);
});

test("T15 纯函数：同 t 两次 stateAt 深等；stateOfFrame 是 stateAt(f/FPS) 的别名", () => {
  for (const t of [0, 3.999, 4, 4.2, 20.5, 59.967]) {
    assert.deepEqual(stateAt(t), stateAt(t));
    assert.deepEqual(stateOfFrame(t * FPS), stateAt(t));
  }
});

test("T16 合规口径逐字：噪音/循环带「（实验室）」，脚注逐字，参数与 CSV 一致，无绝对化用语", () => {
  assert.equal(FOOTNOTE, "注：容量与输出为实验室工况（25℃）标称口径，实际因负载与环境而异");
  assert.equal(SCENES[5].beats[2], "噪音 52dB(A)（实验室）");
  assert.equal(SCENES[7].beats[2], "电芯 2000 次循环（实验室）");
  assert.equal(SCENES[5].beats[0], "油机 1 小时 0.6L 油");
  assert.deepEqual(SCENES[8].beats, ["容量 600Wh", "输出 600W", "整机 9.8kg", "首发 ¥2999"]);
  assert.ok(CAPTIONS[5].zh.includes("52dB(A)（实验室）"));
  const csv = fs.readFileSync(path.join(ROOT, "inputs/产品参数.csv"), "utf8");
  for (const s of ["600Wh", "600W", "9.8kg", "¥2999", "52dB(A)", "2000 次", "4×USB-C", "0.6L/小时", "磷酸铁锂"]) {
    assert.ok(csv.includes(s), s);
  }
  const all = JSON.stringify(SCENES) + JSON.stringify(CAPTIONS) + FOOTNOTE;
  for (const w of ["最好", "第一", "国家级", "永不", "100%"]) assert.ok(!all.includes(w), `出现绝对化用语 ${w}`);
});

test("T17 分镜表带入场转场：首镜 null，后 9 镜 kind/dir 轮转，时长 15 帧", () => {
  const shots = shotList();
  assert.equal(shots[0].transition, null);
  assert.deepEqual(shots.map((s) => (s.transition ? s.transition.kind : null)),
    [null, "dissolve", "slide", "wipe", "dissolve", "slide", "wipe", "dissolve", "slide", "wipe"]);
  assert.deepEqual(shots.map((s) => (s.transition ? s.transition.dir : null)),
    [null, null, null, "ltr", null, null, "ttb", null, null, "ltr"]);
  for (const s of shots.slice(1)) assert.equal(s.transition.frames, 15);
  assert.equal(shots[9].beats[0], "把电带到野外");
});
