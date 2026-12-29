# 改动记录 · 12305 承岳 CW-600 便携储能电源产品介绍片（Visual Coding 代码生成视频 · 专家）

## v1.0 — 2026-12-29

- 整题包 v1.0：四部分齐全（`TASK.md` R1→R3 / `inputs/` 4 件 / `solution/` 参考成品 / `rubric.md` 24 条），
  另附 `PROVENANCE.md`（来源/授权/合规 + 逐件 sha256）与 `LICENSE`（CC BY 4.0，允许训练与改写）。
- 规格：**30fps × 60s = 1800 帧、10 镜**（品牌开场 / 痛点 / 产品亮相 / 接口一览 / 三大技术点 /
  对比 / 放电曲线 / 温控安全 / 参数与价格 / 结尾 CTA），画布 1280×720。
- 相对同账号 12293（困难 · 24fps/48s/8 镜/单一溶解/单字幕/单轴曲线）的专家增量：
  三类转场（dissolve/slide/wipe，wipe 方向交替）、双字幕轨（中 + 英，两份 SRT）、
  双轴双序列曲线（功率 W 左轴 + 温度 ℃ 右轴，60 行 CSV）、确定性粒子（18 个，mulberry32 种子 600）、
  滚动数字（easeOut 滚到 600）、10 个章节刻度、审片 ±10 帧步进（Shift+←→ / PgUp/PgDn）、
  导出四件（PNG / 分镜表 JSON / 中 SRT / 英 SRT）。
- 参考成品：`solution/index.html` + `src/timeline.mjs`（纯函数时间轴 + 粒子 + 滚动 + 双轴映射 + 双 SRT）
  + `src/render.mjs`（三类转场合成 + 10 镜 + 双轴曲线 + 温控刻度盘 + 滚动数字 + 脚注）
  + `src/app.mjs`（唯一可变状态为整数帧号）。
- 用例：`solution/tests/timeline.test.mjs` 17 条 `node:test`。
- 冒烟：`solution/tools/smoke.py`（headless Chromium：数据加载、同帧像素一致、跨页面重载一致、
  三类转场 mix/kind/dir、跳镜/拖拽/±1/±10/Shift+→/PgDn/Home/End、双语 SRT、指纹、0 JS 报错、无横向滚动），
  证据 `evidence/`（7 张截图 + smoke.json）。
- 输入素材：`inputs/需求纪要_承岳CW-600产品片.md`、`inputs/产品参数.csv`（10 行）、
  `inputs/放电曲线.csv`（60 行）、`inputs/参考图_分镜线框.svg`（10 格自绘）。
- 复现：`bash run.sh` → `RESULT: PASS`；整轴指纹 `timelineHash() = 6a0ea17e`。
