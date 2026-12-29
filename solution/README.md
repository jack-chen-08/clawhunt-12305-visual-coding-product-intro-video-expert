# 参考成品 · 构建与启动说明

零依赖：**不需要 npm install、不需要打包、不需要联网**。Node ≥ 18（跑用例）、
Python 3 + Playwright（跑冒烟，仅验收用）。

## 启动

```bash
cd <仓库根>
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080/solution/index.html
```

必须走本地 HTTP 服务（`file://` 下 ES module 与 `fetch` 都会被同源策略拦）。

## 自检

```bash
bash run.sh                                   # 两条全跑，末行 RESULT: PASS
node --test solution/tests/*.test.mjs         # 17 条纯函数用例（~230ms）
python3 solution/tools/smoke.py               # 浏览器实跑冒烟 → evidence/smoke.json + 截图
```

## 文件职责（数据 / 状态 / 渲染 三层分离）

| 文件 | 职责 | 不许做什么 |
|:--|:--|:--|
| `src/timeline.mjs` | **纯函数核**：规格常量（30fps×60s=1800 帧）、10 镜文案表 `SCENES`、双字幕 `CAPTIONS`（zh/en）、`FOOTNOTE`、`beatAt`、`transKind/transDir`、`stateAt(t)` / `stateOfFrame(f)` / `sceneState(k, local)`、`particles(frame)`、`rollAt`、`checksum(f)`、`timelineHash()`、`shotList()`、`srt()` / `srtEn()`、`parseCurveCsv` / `initCurve` / `curveAt` / `chartPointP` / `chartPointT` | 不许碰 DOM、不许读时钟、不许随机 |
| `src/render.mjs` | **渲染**：`draw(ctx, w, h, st)` 只读 state 画 10 镜 + 三类转场合成（dissolve / slide / wipe）+ 双轴曲线 + 粒子 + 滚动数字 + 字幕条 + 进度条与 10 个章节刻度 + 角标 `S07 0860/1799` | 不许改 state、不许自己算时间 |
| `src/app.mjs` | **交互**：唯一可变状态是整数 `S.frame`（另有 `dataLoaded` 布尔）；播放只按 `requestAnimationFrame` 推进帧号；拖拽/跳镜/±1/±10/Home/End/PNG/分镜表/双语 SRT 导出 | 不许把画面状态藏在别的变量里 |
| `index.html` | 页面骨架 + 内联样式（零内联 JS） | 无外链 |

## 关键实现口径

- 帧-时间：`t = f / 30`；`stateAt(t).frame = round(t×30)` 钳到 `[0,1799]`，不存在第 1800 帧。
- 镜区间：`[0,119][120,299][300,479][480,659][660,869][870,1049][1050,1259][1260,1409][1410,1619][1620,1799]`。
- 卖点阈值：镜内进度 `local ≥ 0.08 + 0.18·i` 时第 i 个卖点出现（`local = (t - start)/(end - start)`）。
- 转场：`TRANSITION = 0.5s = 15 帧`；第 k 界 `kind = ["dissolve","slide","wipe"][(k-1)%3]`，
  wipe 方向 `Math.floor((k-1)/3)%2===0 ? "ltr" : "ttb"`（第 3/6/9 界 = ltr/ttb/ltr）；
  `state.trans = {active, mix, kind, dir, fromSceneIndex}`，`mix = round((t - sc.start)/0.5, 4)`。
  渲染：dissolve 用 `globalAlpha = mix` 叠下一镜；slide 把上一镜左移 `mix·w`、下一镜从右移入 `(1-mix)·w`；
  wipe 用 `clip()` 按 `mix` 增长矩形（ltr 横切 / ttb 竖切）。首镜无转场。
- 数据驱动：`fetch('../inputs/放电曲线.csv')` → `parseCurveCsv` → `initCurve` → `curveSeries()`；
  载入前 S7 显示「数据未加载」。绘图区 `CHART_BOX = {x0:120,x1:660,y0:500,y1:180,pMin:200,pMax:600,tMin:25,tMax:50}`，
  横轴 `X_MAX = 59` 分钟；`chartPointP(0,600)={120,180}`、`chartPointP(59,240)={660,468}`、
  `chartPointT(0,26)={120,487.2}`、`chartPointT(59,50)={660,180}`。
- 确定性粒子：`mulberry32(PARTICLE_SEED + i*977)` 生成每粒子的基准位、速度、半径、透明度（种子 600、18 个），
  第 f 帧位置 `wrap01(base + v·f)` —— 位置是 `(i, frame)` 的纯函数，同帧两次调用深等。
- 滚动数字：`rollAt(target, x) = round(target · easeOut(x))`；S9 的 `counter` 由
  `(local - 0.08) / 0.18` 驱动，`sceneState(8, 0.08).counter === 0`、`sceneState(8, 0.26).counter === 600`。
- 指纹：`checksum(f)` 取 `[t, scene, local, progress, beatsShown, slide, fade, counter,
  trans.active, trans.mix, trans.kind, caption, captionEn, 粒子摘要]` 拼字符串后做 32 位 FNV-1a 取 8 位十六进制；
  `timelineHash()` = 1800 个 `checksum(f)` 再 FNV-1a 一趟。
  固定值：帧 0 `d8b191e1`、帧 900 `0c0c2df7`、帧 1799 `29d7c0a7`、整轴 `6a0ea17e`。

## 窗口对象（给冒烟/用例用）

```js
window.__vid = { S, FRAMES, stateOfFrame, checksum, timelineHash, srt, srtEn, shotList,
                 curveSeries, setFrame, step, paint, play, pause }
// S.dataLoaded 为 true 表示放电曲线已载入；S.frame 是当前帧
```
