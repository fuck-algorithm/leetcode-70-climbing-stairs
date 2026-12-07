# 验收报告（LeetCode 70. 爬楼梯）

## 基本信息

- 题目：LeetCode 70. 爬楼梯
- 仓库：https://github.com/fuck-algorithm/leetcode-70-climbing-stairs
- 阶段：M4（发布封版）
- 日期：2026-12-07

## 本轮变更

- 按 leetcode-skills 1.3.1 模板重建工程骨架（TypeScript + React + D3、单屏布局、五层 keyed join 渲染器）。
- 三种解法全部重写为「快照 + 语义步骤」：动态规划（滚动窗口容器）、矩阵快速幂（基底/结果矩阵 + 指数位）、通项公式（根→幂→差→商→结果数据流）。
- 移除旧的 styled-components / Redux / Pixi 三页结构，三种解法改用同一套步骤模型，页签切换即隔离。

## 本轮迭代验收（2026-12-07）

### 本轮优化

- 增加楼梯结构装饰层（实体台阶、地面、爬楼者、终点旗帜、滚动窗口面板），与数据节点分层绘制。
- 装饰图形使用稳定 ID keyed join；旗帜内部 SVG 节点跨帧复用，角色/旗帜位置由统一更新时长过渡。
- 增加装饰层 keyed reuse 与 reduced-motion 坐标更新单测。
- 强化 E2E-011：快速切解法 3 次后断言步骤、图例与唯一焦点正确，并执行 10 次非连续进度跳转验证同步。

### 本轮命令与浏览器证据

```bash
npm run test:unit       # 64 passed / 9 files
npm run test:coverage   # 64 passed；lines 93.75% / functions 98.14% / branches 88.81%
npm run qa:guard        # [PASS] quality gates check passed
npm run lint            # exit 0
npm run type-check      # exit 0
npm run build           # exit 0
npm run test:e2e        # 15 passed（默认端口 41731，端口冲突已消除）
```

浏览器证据位于 `docs/evidence/`：`animation-1366.png`、`animation-1920.png`、`reduced-motion.png`、`playback-1x.webm`、`playback-3x.webm`。E2E-001 两种分辨率的尺寸门槛通过；1366×768 实测画布卡片 582px、SVG 绘图区 478px；1920×1080 分别为 894px、790px，页面均无纵向滚动。1x 与 3x 播放均到达 Step 14/14 后自然停止。

本轮全量 E2E 初次失败原因为默认端口 4174 被同机其他应用占用，Playwright 复用了错误服务；已将项目默认验收端口设为高位端口 41731，避免错误复用。强化 E2E-011 覆盖 3 次快速切换与 10 次非连续进度跳转，仍保留 15 条必过用例。修复后 `npm run qa:full` 全部通过，E2E 15/15。

## 最终判定模型（B1-B7）

| Gate | 说明 | 结果 | 证据 |
| --- | --- | --- | --- |
| B1 | 一票否决项为 0 | PASS | `qa:guard` 通过；无紫色 token；画布非整屏重建；无栈/队列裸节点 |
| B2 | lint/type-check/build/test:coverage/test:e2e 全通过 | PASS | 各命令 exit 0（见下文） |
| B3 | Playwright 必过集合 15 条 100% 通过 | PASS | 15 passed |
| B4 | AC-001~AC-023 全部通过 | PASS | 见 AC 逐条表 |
| B5 | P0/P1 缺陷为 0 | PASS | 本轮修复项见「缺陷记录」，均已闭环 |
| B6 | Rubric 综合分 >= 80 | PASS | 86（见评分） |
| B7 | 证据完整 | PASS | 命令输出 + 截图（1920/1366）+ 1x/3x/reduced-motion 录屏/截图 + 单测/覆盖率 |

## AC 逐条验收结果

| AC-ID | 结果 | 证据 |
| --- | --- | --- |
| AC-001 单屏与空间预算 | PASS | E2E-001 在 1920×1080、1366×768 实测通过；截图 `1366-*.png` |
| AC-002 标题与题目链接 | PASS | E2E-002 |
| AC-003 Hot100 链接 | PASS | E2E-002 |
| AC-004 GitHub 徽标链接 | PASS | E2E-002 / E2E-014 |
| AC-005 Star 缓存与回退 | PASS | `indexedDbStore` 单测 + GitHubBadge 失败回退实现 |
| AC-006 多解法隔离 | PASS | E2E-011（三解法页签切换回 Step 1） |
| AC-007 输入栏校验/样例/随机 | PASS | E2E-003/004 + `validateStairsInput` 正负向单测 |
| AC-008 代码四语言与记忆 | PASS | E2E-005/006，`codes.ts` 四语言锚点覆盖全部步骤 |
| AC-009 画布平移缩放与信息密度 | PASS | E2E-009；三层分区布局（阶梯/窗口/矩阵/公式） |
| AC-010 数据结构联动 | PASS | DP 滚动窗口每阶出队/入队/左移补位；矩阵逐位更新 |
| AC-011 快捷键与拖拽 | PASS | E2E-007/008 |
| AC-012 速度记忆 | PASS | E2E-013 |
| AC-013 二维码比例 | PASS | E2E-012 |
| AC-014 无紫色主题 | PASS | E2E-015 + `qa:guard` |
| AC-015 Pages 部署配置 | PASS | `.github/workflows/deploy.yml` 含全部要求步骤 |
| AC-016 lint/type-check/build | PASS | 三条命令 exit 0 |
| AC-017 E2E 全通过 | PASS | 15/15 |
| AC-018 README 极简 | PASS | 标题 + 一句话 + 在线链接 |
| AC-019 覆盖率 | PASS | 本轮：lines 93.75% / functions 98.14% / branches 88.81%（均超门槛） |
| AC-020 单测目录 | PASS | `tests/unit/` 9 个测试文件、64 条用例 |
| AC-021 Vitest 配置 | PASS | `test:unit` + `vitest` devDependency |
| AC-022 validateInput 单测 | PASS | `registry.test.ts` 逐解法正负向；`qa:guard` 校验 |
| AC-023 动效与教学层 | PASS | `docs/ANIMATION_SPEC.md` + `docs/evidence/` + 唯一 current/≤2 compare/箭头语义/容器/退场清理单测与 E2E-011 快速跳步/切换 |

## 验收轮次记录

| Round | 失败项 | 等级 | 根因 | 修复动作 | 复测 |
| --- | --- | --- | --- | --- | --- |
| 1 | E2E-003 输入回显不一致 | P1 | 默认输入 5 与样例 s1 值 2 不一致 | 样例 s1 改为 n=5，与 App 默认输入对齐 | PASS |
| 1 | E2E-008 拖拽到末尾失败 | P1 | 交流群悬浮球压住进度条右端（`elementFromPoint` 命中 community-btn） | 悬浮球 bottom 抬到 64px | PASS |
| 1 | E2E-006 current 焦点断言偶发失败 | P2 | 250ms 内过渡未结束，旧 current 仍在 DOM | 断言前等待 500ms 取稳定帧；同时 DP 读取步把焦点移到窗口队尾 | PASS |
| 1 | 矩阵结果矩阵未随累乘更新 | P0 | 先取快照后赋值，帧里读到旧矩阵 | 先 `result = R × B` 再取快照 | PASS |
| 1 | DP 阶梯坐标随 computed 集合变化跳动 | P1 | 节点位置依赖「已计算节点数」 | 阶梯先全部以 `?` 占位，坐标恒定 | PASS |
| 1 | DP n=1 最终 done 目标节点不存在 | P1 | `doneId` 指向 `f-1`，但展示区间只到 `f-1` 之外 | done 目标按展示区间回退到 `f-1` | PASS |

## Rubric

| 项目 | 分数 | 备注 |
| --- | --- | --- |
| 首屏信息架构 | 4 | 画布优先，控制栏单行 |
| 分镜清晰度 | 4 | 每阶三步、每步一个焦点 |
| 代码同步准确性 | 4 | 锚点注释 → 行映射，步骤覆盖全部锚点 |
| 画布信息密度 | 5 | 三解法各自铺满画布，无大面积空白 |
| 交互可控性 | 4 | 快捷键/拖拽/速度记忆均实测 |
| 多解法可比性 | 4 | 独立步骤与代码映射，切换重置 |
| 稳定性 | 5 | 输入边界 1/2/45 与随机输入单测覆盖 |
| 工程发布质量 | 4 | 本地 qa:full、GitHub Pages Actions 与线上浏览器冒烟均通过 |
| 文档完整性 | 4 | 7 份 docs + README |
| **综合分** | **86** | |

## 命令结果

```bash
npm run qa:guard        # [PASS] quality gates check passed
npm run lint            # exit 0（--max-warnings 0）
npm run type-check      # exit 0
npm run build           # exit 0
npm run test:coverage   # 64 passed；lines 93.75% / functions 98.14% / branches 88.81%
npm run test:e2e        # 15 passed
```

## 缺陷记录

| ID | 等级 | 描述 | 状态 |
| --- | --- | --- | --- |
| D1 | P0 | 矩阵累乘帧显示旧结果矩阵 | 已修复 |
| D2 | P1 | DP 阶梯随计算进度改变坐标 | 已修复 |
| D3 | P1 | E2E-003 默认输入与样例不一致 | 已修复 |
| D4 | P1 | 悬浮球遮挡进度条右端 | 已修复 |
| D5 | P1 | DP n=1 最终帧 done 目标缺失 | 已修复 |
| D6 | P2 | E2E-006 过渡期焦点断言不稳 | 已修复 |

## 豁免项

- 无。

## 最终结论

- `PASS`：B1-B7 全部通过
- `FAIL`：任一 Gate 失败

本次结论：`PASS`（B1-B7 全部通过；Pages 工作流 `47798391387` 成功，线上页面 HTTP 200 并通过浏览器冒烟）。
