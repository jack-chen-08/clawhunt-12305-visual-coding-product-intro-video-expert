# 12305 · 产品介绍 · Visual Coding 代码生成视频 · 专家（整题包）

一道「产品介绍 · 代码生成视频 · 专家」的可训练题目包：**四部分齐全**（原始需求 / 输入素材 / 参考成品 / rubric），
另附来源与授权说明。成品是一个零依赖静态网页作品：**60 秒 · 30fps · 1800 帧 · 10 镜** 的产品介绍片，
画面全部由代码按时间轴算出来（Canvas 2D），含三类镜间转场、中英双字幕轨、双轴放电曲线、确定性粒子与滚动数字。

## 四部分在哪

| 部分 | 位置 | 内容 |
|:--|:--|:--|
| ① 原始需求 | `TASK.md` | 脱敏委托口吻，三轮演进 R1 骨架 → R2 三类转场 → R3 数据/双字幕/确定性；每轮附「隐含约束」 |
| ② 输入素材 | `inputs/` | 需求纪要（10 镜逐字文案 + 双字幕轨 + 合规口径）、产品参数.csv（10 行）、放电曲线.csv（60 行，功率 W + 温度 ℃）、分镜线框.svg（10 格） |
| ③ 参考成品 | `solution/` | `index.html` + `src/timeline.mjs` + `src/render.mjs` + `src/app.mjs` + 17 条 node:test 用例 + headless 冒烟；`solution/README.md` 为构建/启动说明 |
| ④ 验收 rubric | `rubric.md` | 24 条（A 视觉 6 / B 功能 10 / C 定量 8），每条带可直接执行的「判定方法」 |

另有 `PROVENANCE.md`（逐件来源/授权/合规 + sha256）、`LICENSE`（CC BY 4.0，明确允许 AI 训练与改写）、
`CHANGELOG.md`、`git.log`、`run.sh` 一键自检、`evidence/`（截图 + smoke.json）。

## 难点在哪（为什么是「专家」）

1. **三类转场合成**：第 k 界 `kind = ["dissolve","slide","wipe"][(k-1)%3]`，15 帧窗口内两镜同时可见；
   dissolve 靠 `globalAlpha` 叠合、slide 靠位移取反、wipe 靠 `clip()` 矩形增长，且 wipe 方向在
   `ltr / ttb / ltr`（第 3/6/9 界）之间交替 —— 三者都是真合成，不是硬切。
2. **双轴双序列数据**：S7 的 60 点曲线来自 `inputs/放电曲线.csv`（功率 W 走左轴 200–600、温度 ℃ 走右轴 25–50），
   两个映射是独立纯函数（`chartPointP(0,600)={120,180}`、`chartPointT(59,50)={660,180}`）。
3. **双字幕轨**：中文轨与英文轨各 10 条、首尾相接、同一时刻每条轨至多一条，导出两份 SRT（`srt()` / `srtEn()`）。
4. **确定性粒子**：18 个尘点，位置是 `(i, frame)` 的纯函数（mulberry32 种子 600），逐帧匀速漂移并回绕 `[0,1)`。
5. **滚动数字**：S9 主数字按 `easeOut` 从 0 滚到 600，阈值前后精确命中 0 / 600。
6. **规格硬指标**：`30fps × 60s = 1800 帧`、第 1799 帧是末帧，不存在第 1800 帧；卖点阈值 `0.08 + 0.18·i`。
7. **审片增强**：`←/→` ±1 帧、`Shift+←/→` 与 `PgUp/PgDn` ±10 帧、`Home/End` 首末帧、10 个分镜跳转。
8. **确定性可证**：帧级指纹 `checksum(f)` + 整轴指纹 `timelineHash()=6a0ea17e`；同帧连画与跨页面重载像素一致。

## 怎么跑

```bash
bash run.sh          # node --test 17 条 + headless Chromium 冒烟 + 截图；末行 RESULT: PASS
```

只看成品（无需 Node 与 Playwright）：

```bash
python3 -m http.server 8080
# 浏览器开 http://127.0.0.1:8080/solution/index.html
```

重算溯源清单：`python3 tools/make_provenance.py`。

## 目录

```
TASK.md  rubric.md  README.md  PROVENANCE.md  LICENSE  CHANGELOG.md  git.log  run.sh
inputs/    需求纪要_承岳CW-600产品片.md  产品参数.csv  放电曲线.csv  参考图_分镜线框.svg
solution/  index.html  README.md  src/{timeline,render,app}.mjs  tests/timeline.test.mjs  tools/smoke.py
evidence/  render.png  6 张镜头截图  3 张转场截图  smoke.json
tools/     make_provenance.py
```
