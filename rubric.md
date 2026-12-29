# 验收标准（rubric）· 承岳 CW-600 产品介绍片 · 代码生成视频 · 专家

> 24 条，分三组：A 视觉（6）· B 功能（10）· C 定量（8）。
> 「判定方法」列写的都是可复现的动作：`node --test` 里的用例号（T01–T17）、
> `python3 solution/tools/smoke.py` 的 `evidence/smoke.json` 字段名、或可直接量到的画面事实。
> 全部条目的最低通过线：**A 组 6/6、B 组 9/10、C 组 8/8**；C 组为硬指标，缺一即不通过。

## A 视觉（6 条）

| # | 条目 | 判定方法 |
|:--|:--|:--|
| A1 | 10 个镜头齐全，镜名与主标题与纪要逐字一致，顺序正确 | 对照 `inputs/需求纪要_…md` 第一张表；分镜按钮 1–10 逐个点，看标题；`T17` |
| A2 | 卖点按 `local ≥ 0.08 + 0.18·i` 逐条出现，不是整镜一次性出现 | 跳 S2（帧 120）逐帧步进，卖点数是 0→1→2→3；`T06` |
| A3 | 三类转场（溶解 / 推拉 / 擦除）期间前后两镜同时可见，且擦除方向按界交替 | 帧 127（dissolve）、307（slide）、487（wipe ltr）、1057（wipe ttb）截图，`evidence/render_127_transition.png` 等 |
| A4 | S7 双轴折线图：功率与温度两条线都画出，起终点标值可读（`600W / 26℃`、`240W / 50℃`），左右轴与横轴标签在位 | 帧 1160 截图 `evidence/render_1160_chart.png`；`T10`、`T11` |
| A5 | S1 与 S10 可见 18 个粒子尘点，其余镜无粒子 | `stateOfFrame(0).particles.length === 18`、`stateOfFrame(900).particles.length === 0`；`T12` |
| A6 | 底部进度条 + 10 个章节刻度 + 右上角角标 `S07 0860/1799` 式样（镜号两位、帧号四位） | 任一帧截图；角标随镜切换（跳镜后角标变化） |

## B 功能（10 条）

| # | 条目 | 判定方法 |
|:--|:--|:--|
| B1 | 播放 / 暂停可用，播放按 30 fps 推进帧号（不累加画面状态） | 点播放约 0.9 s 后暂停，帧号增量落在 20–40；`smoke.json` 的 `play_advanced_frames`（实测 28） |
| B2 | 拖拽进度条精确落到整数帧（拖到 450 显示 `15.000s`） | `smoke.json` 的 `after_scrub_meta`；`T02` |
| B3 | `−1/+1` 按钮与 `←/→` 键各走 1 帧 | `after_next_meta`、`after_arrow_meta` |
| B4 | `−10/+10` 按钮、`Shift+←/→`、`PageUp/PageDown` 各走 10 帧 | `after_shift_arrow_meta`、`after_pgdn_meta`、`after_prev10_meta` |
| B5 | `Home/End` 跳首帧 0 与末帧 1799（不得出现第 1800 帧） | `after_home_meta`、`after_end_meta`；`T02` 的钳制断言 |
| B6 | 10 个分镜跳转按钮各自落到该镜起点帧（第 6 镜 → 帧 870） | `after_jump_meta`；`T01` 的帧区间表 |
| B7 | 「当前帧 PNG」按当前帧号命名导出，图像等于画布内容 | 点按钮得 `cw600_frame_0900.png`；`smoke.json` 的 `d900_len > 0` |
| B8 | 「分镜表 JSON」含 fps / frames / hash / 10 镜，每镜带 `transition.kind/dir/frames` | `T17`；`shots_len === 10`；`smoke.json` 的 `export_buttons === 4` |
| B9 | 「字幕 SRT（中）」「字幕 SRT（英）」各导出 10 条、时间码正确、文本与纪要逐字 | `T09`；`smoke.json` 的 `srt_head` / `srt_en_head` |
| B10 | 唯一可变状态只有 `S.frame`（+ `dataLoaded` 布尔）；渲染不读时钟、不随机，暂停后同帧像素稳定 | `T15`；`same_frame_same_pixels`、`reload_same_pixels` 均为 true |

## C 定量（8 条，硬指标）

| # | 条目 | 判定方法 |
|:--|:--|:--|
| C1 | 30 fps × 60 s = 1800 帧，10 镜首尾相接，帧区间与 `[0,119]…[1620,1799]` 一一对应 | `T01`（`FPS=30`、`FRAMES=1800`、`SCENES.length=10`） |
| C2 | 转场 0.5 s = 15 帧；kind 按 `kinds[(k-1)%3]` 轮转；wipe 方向 `ltr/ttb/ltr`（第 3/6/9 界） | `T04`（`transKind`/`transDir` 断言 + 帧 120–134 逐帧 `active`/`mix`） |
| C3 | `mix` 精确值：帧 127 → 0.4667、帧 134 → 0.9333、帧 135 → `active=false` 且 `mix=0` | `T04`；`smoke.json` 的 `trans.f127.mix === 0.4667` |
| C4 | 卖点阈值 `[0.08,0.26,0.44,0.62,0.8]`；S9 四卖点在 1410–1619 内取遍 0/1/2/3/4 | `T05`、`T07`；`beats_at_1560 === 4` |
| C5 | 曲线 60 行；0 分钟 `600W/26℃`、59 分钟 `240W/50℃`；功率单调不增、温度单调不减 | `T10`（逐点断言） |
| C6 | 坐标映射四点：`chartPointP(0,600)={120,180}`、`chartPointP(59,240)={660,468}`、`chartPointT(0,26)={120,487.2}`、`chartPointT(59,50)={660,180}` | `T11` |
| C7 | 粒子 18 个且 `particles(0)[0] === {x:0.2362,y:0.4677,size:3.31,alpha:0.2916}`；滚动数字 `sceneState(8,0.08)=0`、`(8,0.26)=600` | `T12`、`T07`；`counter_at_1500 === 600` |
| C8 | 指纹固定：帧 0 `d8b191e1`、帧 900 `0c0c2df7`、帧 1799 `29d7c0a7`、整轴 `6a0ea17e`；相邻帧两两不同（1800 帧全长） | `T13`、`T14`；`smoke.json` 的 `hash === "6a0ea17e"` |

## 一票否决项（任一命中即不通过）

1. 渲染里出现 `Date.now()` / `Math.random()` / `performance.now()` 驱动画面（播放推进帧号除外）。
2. 转场只做硬切或只做一种（三类缺一）。
3. 出现绝对化用语（最好 / 第一 / 国家级 / 永不 / 100%），或画面数字不在两个 CSV 里。
4. 参数镜缺脚注、噪音/循环数字缺「（实验室）」。
5. 画面引用任何外部素材（图片、字体文件、CDN、npm 包）。
