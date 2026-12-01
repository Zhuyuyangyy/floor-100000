# AI+∞第三期参赛准备清单

> **只记录仓库/官方页面可核验状态。** 每条已勾选的项目都附证据位置；
> 未勾选的不代表没做，只代表【当前材料里没有证据】。
> 最后核验：**2026-12-01 15:45**（含当日重新部署的 bundle 逐字节对拍）。
>
> 图例：`[x]` 有证据可查 · `[ ]` 无证据或未完成 · ⚠️ 有证据但存在限制

---

## 一、必交项与发布状态

| | 项 | 状态 | 证据 / 缺什么 |
|---|---|---|---|
| [x] | **最终公开试玩链接** | **已部署，公开可达（2026-11-26 匿名实测）** | 魔搭 Docker 创空间 **Running**，可见性 `visibility: "public"` / `private: false`（OpenAPI `GET https://modelscope.cn/openapi/v1/studios/a1578804454/floor-100000` 实证）。公开地址 `https://www.modelscope.cn/studios/a1578804454/floor-100000` —— **匿名浏览器实测 200，门户挂出的应用 iframe 里游戏完整启动（Menu 场景、1280×720 画布），同源代理返回 `decisionSource:"model"` 的真模型台词**。⚠️ 应用本体跑在门户 iframe 里：顶层访问 `https://a1578804454-floor-100000.ms.show/` 会被网关 **302** 到门户页，所有魔搭创空间都是这个形态 |
| [x] | **演示视频** | **已录制（2026-12-01）** | `artifacts/demo-video/floor-100000-demo.mp4`：1280×720 / 1 分 52 秒 / H.264 / 8.4 MB / 带中文解说字幕。录屏为**真实按键驱动**，无状态注入（`tools/record-demo.mjs`，复现命令见创作手记 §3）。逐事件时间戳 `artifacts/demo-video/run-2026-12-01T07-22-32/timeline.json`。⚠️ **上传到公网平台并拿到可匿名访问的链接这一步仍待作者操作**——本地文件不是"公开链接" |
| [x] | **按官方六节模板发布创作手记** | **定稿（2026-12-01）** | `docs/COMPETITION_CREATOR_NOTE_DRAFT.md`：六节结构，`【待补】` 已清零，作者署名、演示视频、试玩链接、AI 工具分工、模型归属、素材授权全部落实。唯一如实留空的是「真人试玩——未组织第三方试玩」 |
| [ ] | **报名构想公开帖及报名入口提交记录** | 作者已在小红书发布（2026-12-01 口头确认） | 仓库无该帖链接；建议把链接补进本行，便于赛后自查 |
| [x] | **公开链接与作品版本一致** | **已对齐（2026-12-01 15:37 重新部署）** | 线上 bundle 从 `index-SwGCQdu1.js` 变为 **`index-HSbcweit.js`**，与部署线本地 build 产物**逐字节一致**：`sha256=7359cf6861397dbbbb5fc084d2a2d6c476b715fe00f10e765d31596b11c29ad3` / 1,738,164 bytes（本地 `dist/assets/index-HSbcweit.js` 与线上 `https://a1578804454-floor-100000.ms.show/assets/index-HSbcweit.js` 双方对拍一致，HTTP 200）。白盒 grep 5/5 命中（`对话` / `基础对白` / `bunksearch` / `bunkgone` / `第 1 章`），探针只用压缩后仍存活的字符串常量，不用会被重命名的函数名。真实浏览器 portal iframe 内 canvas 1280×720 起来、`pageerror` 为空。部署手法：`commit-tree` 造双父合并提交 `878ab9c`（父 `3bb7796` + 线上 `41e7220`），fast-forward 推送，未 force。 |

---

## 二、评分项证据

### 可玩性（30 分）

- [x] **核心循环可玩**：第 1–5 层探索/搜刮/交易/制作/睡觉/存档。
  证据：`src/systems/` 32 个纯逻辑模块；`e2e/survivalJourney.spec.ts`（真实走过 1–5 层、返家、睡觉）。
- [x] **单测覆盖**：84 个文件（`src/`）+ 2 个（`server/`），2026-11-26 21:15 实测 **1223 通过 / 6 跳过 / 0 失败**（1229 项）。
  证据：`npx vitest run`（复现命令）；历史记录见 `docs/B3-20_RESIDENT_ROSTER.md` §6（该处为 937 的旧快照）。
- [x] **六个可对话居民，各有独立人格与体型**。
  证据：`src/tests/npcRoster.test.ts` 18 项断言；`e2e-live/residents.spec.ts` 3 项（跑真实构建产物）。
- [x] **竖屏与触控适配**。证据：`docs/B3-UI-07_MOBILE_PORTRAIT.md`；`e2e/portraitTouch.spec.ts`（4/4）。
- [x] **桌面版打包可用**。证据：`package.json` 的 `dist:win` / `dist:installer`。
- [ ] **作者真人试玩**：未做。需记录体验者、设备/浏览器、阻塞点、反馈、改动前后对比。
  ⚠️ 仓库明确把"好不好玩"留给人工判定（`README.md` 旧版、`docs/M1_PLAYTEST.md`）。
- [x] **公开部署后的新设备冒烟测试**：已做（2026-11-26）。
  证据：`e2e-public/public-smoke.spec.ts` + `playwright.public.config.ts`——
  匿名浏览器打开公开地址 → 门户挂出应用 iframe → Menu 场景起来 → 走进第 2 层四个人在场 →
  同源代理在浏览器里返回 `decisionSource:"model"` 的台词。
  复现：`PUBLIC_BASE=https://www.modelscope.cn/studios/a1578804454/floor-100000 npx playwright test -c playwright.public.config.ts`。
- [ ] **手机范围说明要精确**：首层触控有 E2E；**完整五层旅程的 E2E 使用键盘**；
      移动中旋转不动态重排；地图没有竖屏适配。不得宣传"完整手机通关已验证"。

### AI 运用（25 分）

- [x] **三层闭环代码完整**：契约 / 裁决 / 执行 / 记忆 / 可审计导出。
  证据：`src/ai/competition-contract.ts`、`competitionRules.ts`、`competitionExecutor.ts`、
  `competitionRuntime.ts`、`competitionTrace.ts`、`competitionRunExport.ts`。
- [x] **规则层拥有唯一否决权，模型不能造物**。
  证据：`src/ai/config.ts:131` 的 `npcInventoryFromDef()` 从报价表推导持有物；
  七条拒绝原因枚举在 `competition-contract.ts:186-194`。
- [x] **赠礼改变真实库存、信任与记忆**。
  证据：`src/scenarios/alinGiftDemo.test.ts`；`e2e/competitionAiNpc.spec.ts`。
  ⚠️ 部分 E2E 使用测试物资注入，不能算作自然搜刮流程。
- [x] **维修门闭环**：信任 70 + 木材×2 + 胶带×1 → 材料消耗 + 门禁开启。
  证据：`src/scenarios/alinRepairDemo.test.ts`；`src/data/floorGates.test.ts`；
  `e2e/competitionAiNpc.spec.ts`「第2层保底材料可实际拾取…维修后实际进入第3层」。
  ⚠️ 浏览器测试会设置玩家位置。
- [x] **软锁防护**：第 2 层保底材料箱；`CraftingSystem` 预留维修材料。
  证据：`src/data/floorTemplates.ts` 的 `alin_repair_cache`；`src/tests/craftingSystem.test.ts`。
- [x] **离线回放确定性：9/9 逐位一致**。
  证据：`artifacts/benchmark/competition-replay-default-seeds.json`
  （3 seed × 3 场景，含 `contentSha256` 逐位比对）。
- [x] **真实模型推理跑过（DGX Spark 真机）**。
  证据：`artifacts/spark-runs/npc-qwen_latest-2026-11-25T09-52-05-090Z.json`
  —— **6/6 合法提案、空正文 0、中位 3830ms、P95 4175ms、thinking 全为 0**。
- [x] **线上真实模型推理跑过**。
  证据：`artifacts/online-verify/real-model-runs.json` —— 3/3 成功，
  5733 / 6116 / 6652 ms，`avgMs` 字段为 6167，`decisionSource: "model"`。
- [x] **同源代理安全边界**：Key 在服务端、单会话限流、每日预算、熔断。
  证据：`server/npc-proxy.mjs`；`server/npc-proxy.test.mts`；
  线上验收 **40 条判据，39 条通过、1 条 FAIL**（`artifacts/online-verify/api-verify.json`，
  数组 40 条、md5 `9437d7d35e33dd9dd27bae2189011b84`，**2026-11-26 16:58 带 token 那次**）。
  ⚠️ 唯一那条 FAIL **已查实为判据侧问题，不是产品泄漏**：
  「路径穿越读不到源码」——线上拿到的是**网关自己的 400 错误页**（225B，Tengine），
  逐字查过**不含 `NPC_API_KEY`、不含源码**；判据只比「与基线不同」，
  把「400 错误页 vs 200 首页」读成了「命中源码」。
  ⚠️ **更早一版留档（2026-11-26 11:14）是 40 条 / 38 通过 / 2 FAIL**（md5 `7bbdc073…`，
  记忆段 7 绿 1 红）；**再早（11-25 23:36）是 32 条基础段、md5 `cb827d5a…`、不含记忆段**
  ——三份不能并列引用。详见 `docs/BENCHMARK_REPORT.md` §2.5 与 `artifacts/online-verify/README.md`。
  ⚠️ **畸形 URL 打死服务那条已修**（`0914cc1`，本次部署已含），不再是已知缺口。
- [x] **名场面 A「记忆改变行动」线上验证——已完成，但过程必须一起写。**
  证据：`artifacts/online-verify/memory-evidence.json` + `memory-weight-evidence.json`
  + `api-verify.json`（2026-11-26 16:58 那次，40 条判据 39 通过 / 1 FAIL）。
  记忆段 8 条**全绿**：三组对照全部成立（极性总增益 2.00 ≥ 1.50）、锚点回响命中 4 次、
  对照组零锚点成立（对照 0 次 / 治疗 4 次 → 锚点确实有区分力）、
  weight 专项极性差 1.50 ≥ 1.00 且单调成立。
  ⚠️ **必须同时写清过程，否则就是把一次修复说成一次发现：**
  ① **11:07 第一次线上跑这段是红的**（6 FAIL / 1 SKIP / 1 PASS）——模型读到了记忆，
  却十几次采样全选 `dialogue`；根因在**产品**：提示词只把记忆当背景读物，
  而且 **weight 的渲染是不对称的**（只有负向两档明说「负面」，正向两档只说「重」，
  模型只学得到「负面 → 戒备」一个方向）；
  ② 修法是**改产品不改判据**（`server/npc-proxy.mjs` 与 `src/ai/prompt.ts` 两份同步：
  增加「记忆决策」契约——记忆必须影响选择，但仍只能从「可用行动」里选、规则层照样能否决；
  weight 渲染补上性质词 `·恩情` / `·记恨`）；
  ③ 判据侧**只改输入不改判据**（weight 段的 summary 换成中性事实、观察补一件 NPC 真有的物品；
  阈值、样本数、单调性、采样完整性判据一律没动，判据名与调用点也未变）；
  ④ **重新部署后重跑**才全绿。
  ⚠️ **weight 专项要按实际口径说**：差异**全部来自负向档**（负向让模型 3/4 转 `refuse`），
  正向档与中性档无差异（都是 `gift`——那句 summary 本身就是一次帮助），
  所以它证明的是「**weight 的负面档能把态度从回报推向戒备**」——正向档与中性档没有可观测差异，别把它写成两个方向都能驱动。
  ⚠️ **不得用「真实模型决策 3/3、返回合法提案结构、提案是 dialogue、台词非空」去支撑记忆结论**——
  那五条证明的是「模型能产出合法提案」，不是「记忆改变了决策」。把前者当后者是偷换命题。
- ⚠️ | **模型决策接入正式游戏入口** | **进行中，未完成** | `src/scenes/GameScene.ts` 的 `getAiRuntime()` 里
  `allowedActions: ['dialogue']` 只放开对话。赠礼/维修入口走离线场景函数
  `runAlinGiftScenario` / `runAlinRepairScenario`。A1/A0 正在修。
  **不得声称"生成式模型已驱动全部 NPC 行为"**。
- [x] **开发期实际使用的 AI 工具记录**：已补（2026-12-01）。
  `docs/COMPETITION_CREATOR_NOTE_DRAFT.md` §2 表 + §3 逐项：Claude Code（主力开发）、
  WorkBuddy（部署运维/真机验证/录屏脚本）。Qoder 明确写「未使用」。
- [x] **Qoder / ModelScope API Inference / DGX Spark 逐项核实**：
  - 魔搭 API Inference：**真实调用证据**——线上是 `Qwen/Qwen3.8-Flash-Next`，
    走 `server/npc-proxy.mjs`（Key 只在服务端），线上验收 3/3 返回 `decisionSource:"model"`；
    演示视频里阿林的台词就是当次生成，非预置文本。
  - DGX Spark：**已有运行记录**（`artifacts/spark-runs/`），手记中已明确它是
    **开发期自有算力实验，不是线上部署**——线上跑的是魔搭 API Inference。
  - Qoder：**未使用**，手记与报名页口径一致。
- [x] **工具使用截图或记录**：有记录但**不是截图形式**——`tools/record-demo.mjs` 本身是
  WorkBuddy 写出的产物，`timeline-final.json` 是它驱动真实按键的逐事件证据，
  git 提交历史（`274a51d` / `3bb7796`）能对上每次改动的作者与时间。
  ⚠️ 没有「AI 工具界面截图」，如实标注。

### 完成度（20 分）

- [x] **可玩范围明确**：第 1–5 层。证据：`config/game-balance.json` 的 `playableFloorsV01: [1,2,3,4,5]`。
- [x] **十万层是设定不是内容**：README 已明确「第 100000 层是设定目标，当前可玩 1–5 层」。
- [x] **类型检查零错（本地）**。证据：`npm run typecheck`。
- [x] **构建通过**。证据：`npm run build`。⚠️ 主 JS chunk > 500 kB 有非阻断警告（既有）。
- ⚠️ | **CI 状态** | **修复中** | `verify` job（typecheck + 单测 + build）为确定性门槛。
  **当前 CI 上有 2 项代理静态资源测试失败，A5 正在修。不得写"CI 全绿"。**
- [x] **公开构建验证与失败恢复**：已验证。2026-11-26 实例公开后实测：门户页 200、应用 iframe 里游戏完整启动（Menu 场景 active、1280×720 画布）、同源代理返回 `decisionSource:"model"` 的真模型台词；`/healthz` 返 `{"ok":true,"aiConfigured":true,...}`。失败恢复：容器重建失败时平台回滚上一次成功镜像（`status` 回到 `Running`），线上产物哈希随之回退，可用 `assets/index-*.js` 比对确认部署是否生效。

### 创意与呈现（15 分）

- [x] **录屏**：已录（2026-12-01）。`artifacts/demo-video/floor-100000-demo.mp4`，
  由 `tools/record-demo.mjs` 以真实按键驱动 Playwright 走完黄金路线（开局 → 二楼开箱 →
  三次赠礼 → 模型回「现在动手」→ 门开 → 三层 → 第 1 章结算卡 → Judge Mode），
  **全程不注入游戏状态、不改存档**。操作提纲 `docs/competition/DEMO_SCRIPT.md` 为同一条路线。
- [x] **录屏质量检查**：1280×720 / 1 分 52 秒 / H.264 / 8.4 MB / 19 条中文解说字幕（`subtitles.srt`，
  时间码与 `timeline-final.json` 逐事件对齐，已烧录进画面）。横屏、字号 17px 沉底不遮界面。
  ⚠️ **「链接访问」这一项未完成**：本地文件不是公开链接，需作者上传到公网平台后回填。
- [ ] **参赛资格核实**：首发时间、原创声明、是否参加过其他赛事。仓库不能证明这些事实。
- [x] **截图素材齐备**：`docs/img/` 下 13 张，含标题/选人/宿舍/2 层四人/食堂/搜刮/背包/漏水/死亡。

### 创作手记质量（10 分）

- [x] **六节结构完整**：`docs/COMPETITION_CREATOR_NOTE_DRAFT.md` 已按官方模板重写。
- [x] **事实性陈述均标出处**：文末附「所有可核对的数字」表，每个数字指向具体文件。
- [x] **边界诚实标注**：专门有一节「明显还没解决的问题」，列了 7 项未完成。
- [x] **素材来源逐项列出**：见 `THIRD_PARTY_NOTICES.md`，分「已核实 / 声称 / 查不到」三档。
- [x] **作者署名与 AI 分工**：已落实（2026-12-01）。`docs/COMPETITION_CREATOR_NOTE_DRAFT.md`
  头部署名「朱玉阳（Zhuyuyangyy）」+ §2 AI 分工表 + §3 工具记录。`【待补】` 已清零。

---

## 三、本轮新增/更新的材料（2026-11-25）

| 文件 | 状态 | 说明 |
|---|---|---|
| `README.md` | **重写** | 从开发记录改为作品页。含 Mermaid 三层闭环图、六人表、已完成/进行中两栏 |
| `LICENSE` | **新建** | MIT 草稿。**顶部与底部均标注「待权利人确认」**，并列出三项需权利人决定的事 |
| `THIRD_PARTY_NOTICES.md` | **大幅扩充** | 新增依赖表（9 个包的真实 `package.json` license 字段）、资源核查状态表、待决项清单 |
| `docs/AI_ARCHITECTURE.md` | **新建** | 三张 Mermaid 图：三层闭环 / 含代理层数据流 / 三种部署形态 |
| `docs/BENCHMARK_REPORT.md` | **新建** | 指标表 + 已填实测值（标来源文件）+ 大量 `【待实测】` |
| `docs/SPARK_DEPLOY.md` | **新建** | 两种部署形态、环境变量、验证命令、排障顺序、已知边界 |
| `docs/npc-sdk-example/ADD_A_RESIDENT.md` | **新建** | 加居民的 4 文件示例 + bulk 实测对照表 |
| `docs/COMPETITION_CREATOR_NOTE_DRAFT.md` | **重写** | 六节完整，含 7 项未解决问题、数字出处表 |
| `docs/COMPETITION_SUBMISSION_CHECKLIST.md` | **重写** | 本文件。每条附证据或明确缺什么 |

---

## 四、事实性冲突记录（核实时发现）

写材料时发现的、文档与代码不一致处。这些已在新材料中按**代码为准**修正：

| 冲突 | 旧说法 | 实际 | 处理 |
|---|---|---|---|
| R2 单测数字 | `IMPLEMENTATION_STATUS.md` 写「71 文件 / 887 项」 | 当前 84 个 `src/` 测试文件 + 2 个 `server/`；2026-11-26 21:15 实测 1229 项 / 1223 通过 | README 与手记统一用 **1223 通过 / 1229 项 / 86 文件**，不再沿用 887 或 937 |
| README 单测数字 | 「58 个文件 / 757 个用例」 | 已过时（是 M1 阶段的数字） | 已改为 86 文件 / 1229 项 |
| 线上验收通过数 | 旧材料写「25/25」 | `artifacts/online-verify/api-verify.json` 现为 **40 条 / 39 通过 / 1 FAIL**（md5 `9437d7d3…`，2026-11-26 16:58 带 token 那次，**记忆段 8 条全绿**）；上一版是 11:14 的 38/2（md5 `7bbdc073…`），再上一版是 11-25 的 32 条基础段（md5 `cb827d5a…`） | 统一为 **「40 条判据，39 条通过，1 条 FAIL（该条已查实为判据假阳性，非产品泄漏）」**，逐组写明覆盖范围（含记忆段）；**不使用「全过」的说法** |
| 线上真实模型延迟 | 旧材料写「5359ms，5207/4636/6235」 | 当前文件 `avgMs` 为 **6167**，单次 **5733 / 6116 / 6652**；线上模型是 `Qwen/Qwen3.8-Flash-Next`（部署运行日志实测），与代码默认值不同 | 统一为当前文件值 + 当前模型名，出处指向 `real-model-runs.json` 与部署日志 |
| `docs/competition/RUBRIC_MAP.md` | 「ModelScope 尚未部署」「代码许可证未选定」 | 创空间**已部署 Running 且公开可达**（`visibility:"public"`）；**LICENSE 已定稿**（MIT，署名 Zhuyuyangyy，美术纳入同一授权，第三方逐项保留） | 两项均已更新 |
| `docs/competition/IMPLEMENTATION_STATUS.md` | 「ModelScope：尚未部署」 | 已部署 | 属于历史文档的时间点快照，未改（避免影响他人），在新材料中标注当前状态 |
| `docs/02_TECH_SPEC.md` §1 | 「不使用服务器、实时后端、外部 AI/模型 API」 | 线上部署形态**就是**服务器 + 外部 AI API | 该条的解除依据是 `docs/plans/2026-11-11-ai-npc-spark-integration-rfc.md`（仅限自有推理）。**当前线上部署用的是魔搭 API Inference，与 RFC 授予的范围不完全一致**，需作者确认合规性 |
| `THIRD_PARTY_NOTICES.md` 引言 | 「Third-party assets bundled」 | 实际也包含构建依赖，且代码许可证未定 | 已重写引言，并新增依赖表与待决项 |
| `README.md` 旧版 | 「757 个单测用例」「58 个文件」 | 86 / 1229 | 已修正 |
| AI 工具章节 | 旧草稿用 `src/ai/personalities.ts`（实际路径 `src/data/npcPersonalities.ts`） | 实际路径是 `src/data/npcPersonalities.ts` | `B3-20` §3 表格里的路径是错的，已在新建文档中避免 |

---

## 五、`【待补】` 占位状态（2026-12-01 复核）

### 5.1 创作手记（`docs/COMPETITION_CREATOR_NOTE_DRAFT.md`）—— **9/9 已落实，`grep -c '【待补'` = 0**

| # | 位置 | 状态 |
|---|---|---|
| 1 | 头部表格「作者」 | ✅ 已填「朱玉阳（Zhuyuyangyy）」 |
| 2 | 头部表格「演示视频」 | ✅ 已填本地产物路径与规格；⚠️ 公网链接待作者上传 |
| 3 | 头部表格「作品试玩链接」 | ✅ 已填魔搭公开地址 + 匿名实测说明 |
| 4 | §1 末 | ✅ 已写作者本人的设计与取舍（三瓶水换一扇门的数值卡紧） |
| 5 | §2 AI 工具 | ✅ Claude Code / WorkBuddy 逐项任务；**Qoder 明确「未使用」** |
| 6 | §3 工具记录 | ✅ Qoder（未用）/ 魔搭 API Inference（线上真实）/ DGX Spark（开发期实验，非线上） |
| 7 | §4.2 真人试玩 | ⚠️ **如实留空——未组织第三方试玩，不用作者自己的操作冒充玩家反馈** |
| 8 | §6 模型归属 | ✅ 线上 `Qwen/Qwen3.8-Flash-Next`；DGX Spark 那套仅开发期验证 |
| 9 | §6 素材授权 | ✅ 作者本人承担版权，随作品 MIT 开放；第三方单列 `THIRD_PARTY_NOTICES.md` |

### 5.2 Benchmark 报告（`docs/BENCHMARK_REPORT.md`）

`【待实测】` 出现在以下指标（均需真机多 seed 采样）：

- 测试环境元信息：commit sha、量化、硬件、网络、日期、样本量、场景数
- 截断率
- **动作被接受率**、**非法动作拦截率**、按拒绝原因分布
- 赠礼完成率、维修开门完成率、说-做一致率
- 首次提案成功率、重规划成功率、重规划耗尽率、平均尝试次数
- 记忆中提及率、**记忆改变行动比例**、跨天记忆生效
- 降级次数、降级率、超时率

### 5.3 提交清单本身

- 演示视频链接
- 报名公开帖链接
- 真人试玩记录
- 参赛资格（首发/原创/旧赛史）确认
- 公开部署后的冒烟测试

---

## 六、许可证与第三方素材核查结论

### 6.1 已核实（有本地文件可读）

| 项 | 结论 | 依据 |
|---|---|---|
| Phaser 4.2.1 | **MIT** | `node_modules/phaser/LICENSE.md`，"Copyright (c) 2026 Richard Davey, Phaser Studio Inc." |
| Ark Pixel Font | **SIL OFL 1.1** | `public/assets/fonts/OFL.txt` 全文，"Copyright (c) 2021, TakWolf" |
| 音效 | **无音频文件**，全部 Web Audio 运行时合成 | `find public -name "*.mp3" …` 返回空；`src/render/audio.ts` |
| 9 个直接依赖的 license 字段 | 见下表 | 逐个读 `node_modules/<pkg>/package.json` |

| 包 | 版本 | License |
|---|---|---|
| `phaser` | 4.2.1 | MIT（**唯一进运行时的**） |
| `typescript` | 7.0.2 | Apache-2.0 |
| `vite` | 8.3.5 | MIT |
| `vitest` | 5.0.5 | MIT |
| `@playwright/test` | 1.64.1 | Apache-2.0 |
| `electron` | 45.0.0 | MIT |
| `electron-builder` | 26.18.0 | MIT |
| `@electron/packager` | 20.3.0 | BSD-2-Clause |
| `@types/node` | 26.6.5 | MIT |

### 6.2 只有声称、未离线复核

| 项 | 声称 | 为什么没核实 |
|---|---|---|
| Kenney 选择箭头 | CC0 1.0 | 文件在（`public/assets/ui/marker.png`），但上游 URL 与裁剪坐标无法离线复核 |
| pixelfx 特效图集 | MIT | `public/assets/fx/` 有 27 张 PNG，但**哪几张来自 pixelfx、哪几张项目自绘没有逐文件记录** |

### 6.3 查不到 / 权利人未声明

| 项 | 状态 | 影响 |
|---|---|---|
| **源代码许可证** | **未定。** `LICENSE` 是草稿，`package.json` 无 `license` 字段 | 公开仓库默认保留所有权利，他人不能合法复用 |
| **美术素材再分发** | **权利人未声明** | `public/assets/artpack/`（30 个文件）、`env/`、`title/`、`weapons/`、`ui/frame-*.png`、`ui/slot.png`。公开仓库会授予访问者一份权利人可能不想给的许可 |
| 角色骨架版权人 | `art-src/rigs/` 为项目生成，但版权人姓名未记录 | 影响 LICENSE 的 copyright 行 |
| `素材库/` 内容 | 该目录 README 自有记录，本次未审计 | 可能含第三方素材 |

### 6.4 结论

**公开仓库之前必须先解决 6.3 的前两项。** 代码许可证至少可以"暂用 MIT 待确认"，
但**美术素材的再分发条款是完全未知的**——这一项如果不明确，公开仓库就是把
权利人的图授权给了全世界。这不是文书工作，是法律后果。

---

## 七、官方参考

- [官方赛事介绍](https://modelscope.cn/events/394/)
- [官方创作手记模板](https://modelscope.cn/posts/437860)
- [比赛详细说明（第三方赛事信息页）](https://www.aibetas.com/aigc_events/ai-infinity-game-developer-competition-3)

**截止时间**：官方活动页（`https://modelscope.cn/events/394/`）2026-12-01 实测显示
**报名截止 2026-12-01 18:00**；赛事长图与官方公众号原文为 **12:00 报名截止 / 18:00 作品提交截止**。
两种口径不一致，**以魔搭作品提交页的实时状态为准**。本清单按最保守的 18:00 规划。
（评审 12.02–12.06，获奖公示 12.07。）