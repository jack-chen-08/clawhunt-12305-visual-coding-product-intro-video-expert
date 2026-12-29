# 来源与授权说明 · 12305（Visual Coding 代码生成视频 · 产品介绍 · 专家）

## 一、来源（逐件）

| 件 | 来源 | 是否含第三方内容 | 授权 |
|:--|:--|:--|:--|
| `inputs/需求纪要_承岳CW-600产品片.md` | 我方撰写（脱敏委托口吻；品牌名「承岳」、产品「CW-600」为虚构名） | 否（无真实品牌、无真实用户、无隐私） | CC BY 4.0（本项目 `LICENSE`） |
| `inputs/产品参数.csv` | 我方拟定的示例参数（10 行，数值为脱敏示例，非任何在售商品实测值） | 否 | 同上 |
| `inputs/放电曲线.csv` | 我方按确定公式生成的示例数据（60 行：分钟 0–59、输出功率 W、机身温度 ℃；`240 + 360·(1−m/59)^1.4`、`26 + 24·(m/59)^0.55`，各取 1 位小数） | 否 | 同上 |
| `inputs/参考图_分镜线框.svg` | **我方自绘 SVG**（10 格 16:9 线框，非截图、非第三方设计稿） | 否 | 同上 |
| `TASK.md` / `rubric.md` | 我方撰写 | 否 | 同上 |
| `solution/*`（`index.html`、`src/{timeline,render,app}.mjs`、`tests/timeline.test.mjs`、`tools/smoke.py`） | 我方原创，零第三方依赖（无 npm 包、无 CDN、无字体文件、无图片资源） | 否 | 同上 |
| `tools/make_provenance.py` | 我方原创 | 否 | 同上 |

## 二、授权（覆盖训练与改写）

本项目全部内容以 **CC BY 4.0** 发布（见 `LICENSE`）：**允许用于 AI 模型训练与评测、允许改写加工、允许商用**，
唯一条件是保留署名与许可声明（即本文件与 `LICENSE`）。

## 三、合规声明

- 无真实生产数据、无有效凭证/密钥、无个人隐私信息；产品与品牌为虚构，参数与曲线为脱敏示例值。
- 无「无权对外交付的第三方内容」：零第三方代码、零第三方图片、零字体文件；线框为我方自绘 SVG，
  成品画面全部由 Canvas 2D 代码现场绘制（`render.mjs`），未引用任何外部素材。
- 画面合规口径由客户法务口径脱敏而来：参数镜头脚注
  「注：容量与输出为实验室工况（25℃）标称口径，实际因负载与环境而异」，
  噪音与循环次数数字旁带「（实验室）」；不含绝对化用语、不含真实用户评价或真实订单数据。
- 场景与题型唯一性：本题为「产品介绍 · 代码生成视频」专家档（视频/时间轴/Canvas 2D，60s/30fps/10 镜，
  含三类转场合成、中英双字幕轨、双轴双序列曲线、确定性粒子、滚动数字），与本账号同期
  12293（困难 · 48s/24fps/8 镜，单一溶解转场、单字幕轨、单轴单序列曲线，无粒子、无滚动数字）、
  12286（中等 · 30s/30fps/6 镜，无转场合成、无字幕轨、无数据驱动）以及 10714、10824
  （均为「数据看板」场景、手写 SVG 图表）在难度档、镜头数、转场机制、字幕轨数、数据序列数上均无重叠，
  不共用任何素材、场景、难点或指标。

## 四、逐件 sha256

| 文件 | 字节 | sha256 |
|:--|--:|:--|
| `.gitignore` | 29 | `60c9bdd905fcf45ac485c680d32e9773962cf061b6f041dcddd033911558a672` |
| `CHANGELOG.md` | 2115 | `cca4eeef1462cc90b2d1b802efcf9bfdb6611cb49a442859218c95abb62dca54` |
| `LICENSE` | 721 | `92a3d350d12c739059fbe52060fa9329bbd8e9ea045415edba0dcd7c21691593` |
| `README.md` | 3750 | `0b904850f759eae7a7d71bf5c98dbb25e5ac9fce5aa852dba86f86f99bfe6dc4` |
| `TASK.md` | 5075 | `8a7efe5a4b0defc9493621c8b4c216fe41c132a6eed825410dc4d6d293355e00` |
| `inputs/产品参数.csv` | 470 | `b36fa43d9dbefd7ebd44f9c958ee305ffb35271a44359cbabd73c0c1f04bfde6` |
| `inputs/参考图_分镜线框.svg` | 5728 | `5f4d7962089a17e0513e7292d43141d02d3ed354512df5aa48f01cd8663252ba` |
| `inputs/放电曲线.csv` | 871 | `f47b72efe58249a2ffdc3588ca52a9bd9e00c69256cbac7def42d229b276a685` |
| `inputs/需求纪要_承岳CW-600产品片.md` | 4237 | `d8ae1e28d8c6b25f82ea4e3c13bcc0915e6966c227bbd5a592175511fb48da0b` |
| `rubric.md` | 5306 | `8b830a7a961b0d6119510aef962fa4903c79393d1dfb0db712edf0049110d697` |
| `run.sh` | 721 | `98cdb2d68cc9d4747a460c780ddd4e19ce6a1e1a6a60d8da71e35486508f10f0` |
| `solution/README.md` | 4374 | `14ed2999a55a8edf986fa051b0d272096fc5615f1deb1d85028198918312586e` |
| `solution/index.html` | 4217 | `09e56e9551259752f63f49939e487c50b03b66a9c8adaff83fefeb39a50285dc` |
| `solution/src/app.mjs` | 4645 | `dc356732b685792ee438ebdd6271d5218d1b3189d9b11e7d83f8369e9bdd8270` |
| `solution/src/render.mjs` | 13533 | `a03749e73e7f463792774fa0c32363d64a954893adcb181d41ac73d57ad8a839` |
| `solution/src/timeline.mjs` | 12000 | `17c2220b3cb92a4122245fbb376adce94070b7d666e02ac76e87dfbb30bab265` |
| `solution/tests/timeline.test.mjs` | 10807 | `0c7693f6d4152de2c19a90804e6171292a22a5c0afbe4033394d22bf8bfc610d` |
| `solution/tools/smoke.py` | 9660 | `c9dcf95d3f9c74d56aa37e2883957b3c1224969dc78eb2321dcc172fe63916dc` |
| `tools/make_provenance.py` | 4032 | `fa63d2ad3c78a2dae56ed39104e2a3814972a1d986e28a3ac7578480466c74e9` |
