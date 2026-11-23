# B6：内测总验收（2026-11-22）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans，按任务顺序一次一个。Steps 用 `- [ ]` 跟踪。需要负责人点允许、开真机或看图时停下来，不要假装过门。

> **上游：** [内测准备路线图](./2026-10-01-internal-beta-roadmap.md) B6。观感真源：[../specs/2026-10-29-ink-design.md](../specs/2026-10-29-ink-design.md)。质量分层：[../specs/2026-08-20-quality-bar.md](../specs/2026-08-20-quality-bar.md) L1/L2/L3。产品化预算：[../specs/2026-08-31-ui-productization.md](../specs/2026-08-31-ui-productization.md) §性能。Clean-room：[../../legal/clean-room.md](../../legal/clean-room.md)。B5d 留给本阶段的实机帧率见 [2026-11-10-B5d-ink-motion.md](./2026-11-10-B5d-ink-motion.md)。

**Goal：** 用新鲜微信/抖音构建 + 真实入口（`boot.scene → Boot → AppShell`）证明内测总门 1–9 全绿；无 Critical；Important 有接受记录。通过后才称「可内测」，才允许开 PvP 的 P1。

**Architecture：** 本阶段以验收为主，不新开玩法。能脚本化的门（类型、禁用词、主包、构建审计、无头旅程）先跑；预览与开发者工具复用 B3 点通、B4 存档往返；性能与真机必须有 2026-11-22 之后的新证据，不能拿 B5 静帧顶替。ICP/服务器/AppSecret 仍归 [owner-tasks](./2026-10-29-owner-tasks.md)，**不卡本地模拟内测**。

**Tech Stack：** Cocos Creator **3.8.8**（禁止 3.8.2）、`LEGACY_BOOT = false`、微信/抖音开发者工具、`pnpm check:cocos-build`、`pnpm check:release`。

## Global Constraints

- 引擎锁 Cocos Creator 3.8.8；不要用 3.8.2 打开本仓库。
- 禁止 Phaser、禁止上游源码、禁止官方名；core 不得 `import "cc"`。
- 验收入口只能是 `assets/boot.scene` → `Boot.start()` → `AppShell`。CDP 注入假视图不算。
- 主包各平台 ≤ 4,194,304 字节；单分包 ≤ 20 MiB；本地分包合计 ≤ 40 MiB。
- Draw Call：标题/列表 ≤80，战斗峰值 ≤120。运行 15 分钟后 UI 峰值内存 ≤180 MiB，回厅后较首轮基线增长 ≤10%。
- 证据目录：`docs/ui/baselines/evidence/2026-11-22/`（可新建 `b6-*` 前缀）。构建基线：`docs/ui/baselines/3.8.8-build.json`，必须从新鲜产物生成，禁止手抄旧数字。
- 未请负责人提交前不要 `git commit` / `git push`。

## 现状（2026-11-22）

已过、可复用：

- B3：预览真实按钮点通短征（title → victory → title），202 次点击。
- B4：预览 + 微信 + 抖音 `sys.localStorage` 存档往返（第 2 波读回）。
- B5c：竖屏大厅 + 横屏 Rotate；`pnpm check:app-tsc` 绿。
- B5d：洗墨/溅墨/墨痕/点击墨点代码 + 预览截帧。实机帧率未测。
- L1：`pnpm test` core 297 / presentation 797 / platform 17；禁用词 clean；静态主包检查 684637。

未过、本阶段要关：

- 两平台**新鲜** `build-rel`（现有 `3.8.8-build.json` 是更早产物：微信主包 3206430、抖音 3192240）。
- 开发者工具里固定种子完整旅程（B3 只在预览）。
- Draw Call / 内存 / 15 分钟稳定性 / 真机帧率。
- `pnpm check:release` 对 25 页截图元数据与 runtime 文档的新鲜证据。
- 独立复核（不能是写代码的同一轮 agent 自评过门）。

## 文件结构

| 文件 | 职责 |
|---|---|
| Run `package.json` scripts | `pnpm test`、`check:forbidden`、`check:pack`、`check:app-tsc`、`check:cocos-build`、`check:release` |
| Produce `build-rel/wechatgame`、`build-rel/bytedance-mini-game` | Creator 3.8.8 新鲜构建 |
| Update `docs/ui/baselines/3.8.8-build.json` | `check:cocos-build --json-out` 覆盖旧数字 |
| Create `docs/ui/baselines/evidence/2026-11-22/b6-*.png` 与 `b6-acceptance.md` | 旅程、存档、空态、性能数字、看图记录 |
| Read `docs/legal/clean-room.md`、`tools/forbidden-terms.json` | 禁用词与 clean-room 复核 |
| Modify only if 门失败 | 修构建/入口/性能问题；不要借验收开新功能 |

## 任务

### Task 1：L1/L2 质量门（无构建）

- [x] 在仓库根跑：`pnpm test`（core 297、presentation 797、platform 17 全过）。
- [x] `pnpm check:forbidden`（`forbidden-term scan: clean`）。
- [x] `pnpm check:pack`（主包 684656 ≤ 4 MiB）。
- [x] `pnpm check:app-tsc`（无报错）。
- [x] `pnpm check:ui-productization`（25 matrix entries, 3 keyframes）。

### Task 2：两平台新鲜构建

- [x] Creator **3.8.8** CLI 构建（编辑器已开着预览，另起 `--build`；`temp/logs/project.log` 有 EPERM，不影响产物）。
- [x] 微信 `build-rel/wechatgame` 2026-11-22 06:56；抖音 `build-rel/bytedance-mini-game` 2026-11-22 06:59。随后 `pnpm pack:subpackages`。
- [x] `pnpm check:cocos-build -- --wechat build-rel\wechatgame --bytedance build-rel\bytedance-mini-game --json-out docs\ui\baselines\3.8.8-build.json`
- [x] 微信主包 3214205、抖音 3200015，均 ≤ 4194304；portraits 13137948、ui-art 5832523，合计 18970471 ≤ 40 MiB（与 `3.8.8-build.json` 一致；旧稿 13137924 / 5832499 是笔误）。
- [x] 新旧主包已写入 `b6-acceptance.md`：微信 3214205、抖音 3200015。

### Task 3：固定种子真实入口旅程（开发者工具）

复用 B3 短征路径，但必须在**新鲜小游戏构建**里点，不是只在浏览器预览。

- [x] 微信 `open_project_window` 复用 `s0` 并 `simulator_refresh`；抖音 window-id `2` 已开当前 `build-rel/bytedance-mini-game`，`simulator-compile`。
- [x] 未注入 `b3a`（自然开局）。真实按钮：title → 短征 → 灶狸 → 战斗 → 结算。微信打到第 20 波后回标题，存档「槽1 当前旅途 波20」，读回日志「读回第20波。」（`b6-wx-loaded-w20.png`）。抖音存档「槽1 当前旅途 波14」（`b6-dy-slots.png`）。胜负结算大图未拍到（自动点误入标题），读档后补打。
- [x] 只点真实按钮（微信 `automation_game_action`，抖音 `miniapp-tap`）。选宠要点右侧名字钮，点立绘选不中。
- [x] 证据：title / starter / battle / summary 已有；第 20 波结局 `b6-wx-defeat.png`「败局 · 波20」；回标题 `b6-*-title-return.png`。横屏标题+战斗已拍。
- [x] 横屏：预览 `#btn-rotate` 标题 `b6-preview-title-land.png`、战斗 `b6-preview-battle-land.png`（1334×750，命令在右栏，FPS 60）。

### Task 4：存档与错误恢复

- [x] 复测 B4（本局）：微信 `b6-wx-slots.png`「槽1 当前旅途 波20」→ 读回日志「读回第20波。」`b6-wx-loaded-w20.png`。抖音 `b6-dy-slots.png`「槽1 当前旅途 波14」→ 读回日志「读回第14波。」`b6-dy-loaded-w14.png`。
- [x] 坏档：抖音 `tt.setStorageSync('run:0', '{not json')` 后存档页「槽1 存档损坏」、占用 0/5、其余空槽，未白屏。`b6-dy-corrupt.png`。微信槽保留波20证据未改。
- [x] 资源失败：`ui-art` 缺失仍按设计静默回退。立绘失败接到选宠页。预览里拦住 `portraits` 分包后，三张卡没有立绘，详情写「立绘载入失败」，确认钮禁用原因是「立绘载入失败，先重试」，并出现「重试载入立绘」。`b6-preview-art-fail.png`。
- [x] 空态：微信成就页「还没有成就。通关与收契后会出现。」完整可见、未裁切。`b6-wx-achievements.png`。契录未另开。
- [x] 证据：`b6-acceptance.md`；`b6-wx-save.png` / `b6-dy-save.png`（存档页）、`b6-dy-corrupt.png`、`b6-wx-empty.png`（成就空态）。

### Task 5：性能（含 B5d 实机帧率）

预算抄自 ui-productization：标题/列表 DC ≤80，战斗峰值 ≤120；15 分钟 UI 内存 ≤180 MiB，回厅增长 ≤10%。

- [x] 预览 Draw Call（`cc.director.root.device.numDrawCalls`，Playwright 7456）：标题 30、成就列表 27、横屏战斗 33，均 ≤80/120。FPS 60。JS 堆 40–46 MiB。
- [x] 模拟器 `requestAnimationFrame`，每 500ms 一档、共 3.5 秒，点按钮后切页（含洗墨）。微信选模式→选宠最低一档 50 FPS，选宠→第 1 波战斗 54–60 FPS（`b6-wx-fps-battle.png`）。抖音选宠→第 1 波全程 32–34 FPS、无下跌（`b6-dy-fps-battle.png`）。都没有掉到个位数。这是模拟器帧循环，不是真机性能面板。
- [x] **真机（需负责人）**：2026-11-22 负责人书面推迟（「真机帧率推迟」）。记入 `b6-acceptance.md` Important，不挡本地模拟内测。有低端安卓数字后再补，不回溯本勾。
- [x] 15 分钟：同一预览页停在标题，08:39 JS 堆 44 MiB，08:54 为 35 MiB（GC 后下降）。≤180 MiB，相对起点没有增长。方法：`performance.memory.usedJSHeapSize`。

### Task 6：Clean-room、截图说明、发布门

- [x] 再读 `docs/legal/clean-room.md`；`pnpm check:forbidden`：`forbidden-term scan: clean`。
- [x] 25 页：`u11-acceptance.json` 竖横各 8 步 + reachability 25/25（短征无境域图，第 6 步用存档页；横屏 summary/败局借用竖屏实拍）。
- [x] 6 份 runtime 文档已拷到 `2026-11-22/`；`u1-appshell-runtime.md` 补记 3.8.8 与 `LEGACY_BOOT = false`。
- [x] `pnpm check:release --evidence docs/ui/baselines/evidence/2026-11-22` → **PASS**（主包 3214205 / 3200015）。
- [x] `b6-acceptance.md` 总门 1–9 已写。独立复核已由另开一轮只读抽查通过。

### Task 7：独立复核与退出

- [x] Critical = 崩、白屏、存档丢、主包超 4 MiB、禁用词、官方名/上游痕迹。独立复核三条证据内无 Critical。
- [ ] Important（第 20 波是败局、横屏结算借用竖屏、短征无单独境域图）必须在 `b6-acceptance.md` 写接受理由，负责人签（聊天里一句「接受」即可）。真机帧率已书面推迟。
- [x] 独立复核：另开一轮只读抽查（未改文件、未跑 pnpm）。主包与 `3.8.8-build.json` 一致；`b6-wx-defeat.png` 见「败局」「波 20」；`b6-wx-loaded-w20.png` 见「读回第 20 波。」。结论：抽查通过。计划分包数字笔误已改。
- [ ] README 本表把 B6 标完成之前，PvP P1 不准开工。还差负责人接受上面三条 Important。

## 退出证据

- 新鲜 `3.8.8-build.json` 两平台主包 ≤4 MiB。
- `b6-acceptance.md` 总门 1–9 都有 2026-11-22 之后的路径。
- 无 Critical；Important 有接受记录。
- 真机帧率：有数字，或负责人书面推迟并记入 Important。
