# 研究稿 §5 项 3–9（列表五态 / 字号 / 结局收割 / 横屏战场 / 呼吸与受击 / 收契回声 / 设置反馈）细计划

> 研究稿 `docs/ui/2026-12-07-interaction-animation-research.md` 在本仓仍不存在（S0/S1 时已确认），
> 按任务书 + `docs/superpowers/specs/2026-08-21-feel-design.md`、`2026-10-29-ink-design.md` 实现。
> S0/S1（PR #1，`86169c41`）不重开。

**目标：** 发货路径能看见产品页的五态、字够大、结局页有「见 / 收 / 灵糖」、横屏战场右侧竖列、
立绘会呼吸、受击仍有回声、收契有投镇物回声、设置点了不静默。

**约束：** 不改伤害公式、底部命令栏、18 性；核心不 `import "cc"`；时长只放 core / tokens 一处；
减少动效走 `motionDurationMs` 或直接跳过；引擎 3.8.8；主包 ≤ 4 MiB；不加新图集帧、不碰 Spine。

---

## A. 列表五态（项 3）

- [x] `ListView.ts`：`model.state !== "normal"` 时在列表上方挂一张 token 驱动的状态卡
      （空 / 载入中 / 出错 / 未解锁 + 原因或空态下一步），不再只有一行 caption
- [x] 产品路径（契录、卵房、成就、统计、槽位、词条、设置）继续只传 `ScreenModel`，不复制陈列页
- [x] 测试：`u17-list-states.test.ts` 断言五态卡、token 取值、无单页判断

## B. 字号（项 4）

- [x] `tokens.ts`：`caption 24 → 28`、`body 28 → 32`（`tokens.test.ts` 只锁 ≥24 / 递增）
- [x] `ListView.ts`：副文案拆成最多两行独立 label，不再靠一段自动换行
- [x] `Button.ts`：禁用原因不再 `Overflow.SHRINK`，改成换行 + 自适应高度
- [x] 测试：`tokens.test.ts` 锁新下限；`u17-text.test.ts` 锁两行拆法与无 SHRINK

## C. 结局收割（项 5）

- [x] `copy.ts`：`runHarvestLines()`（`formatRunHarvest` 改由它拼，字符串保持不变）
- [x] `run-controller.ts`：`outcomeView().details` 追加 见 / 收 / 灵糖（灵糖 0 时不显示该行）
- [x] 测试：`copy.test.ts`、`run-controller.test.ts`（发货投影，不是 PreviewApp）

## D. 横屏战场（项 6）

- [x] `battle-layout.ts`：横屏命令区改成右列竖排（`commandColumns = 1`），战况栏移到左列场地边上，
      面板操作行锚点由布局给出（横屏右列顶部），`battlePanelRowCapacity` 跟着算
- [x] `BattleScreen.ts`：读新布局，不改点击热区（≥44）
- [x] 测试：`battle-layout.test.ts`、`battle-panel-layout.test.ts`

## E. 呼吸与 KO 回声（项 7）

- [x] `HitFx.ts`：`idleBreath()` / `stopIdleBreath()`（只 tween，不加帧）；`collapseFighter()` 表示倒下
- [x] `StarterScreen.ts`：三初始立绘呼吸；`BattleScreen.ts`：同一函数给任意上场精怪
- [x] 减少动效不呼吸；受击时长仍只读 `HIT_FX`（0.15–0.45）
- [x] 测试：`u17-fighter-fx.test.ts`

## F. 收契 / KO 回声（项 8）

- [x] `SealFx.ts`：`playSealFx()` 从旧 Boot `playSealFx` 移植，时长全取 core `CATCH_FX`，
      减少动效直接跳过（返回 null）
- [x] 收契页（`OverlayScreen` → `ListView` 前置钩子）与 `BattleScreen` 的 catch 面板都接上；
      投出—摇晃—落定后才下发命令
- [x] 测试：`creator-entry.test.ts`、`u17-catch-echo.test.ts`

## G.  lobby / 设置反馈（项 9）

- [x] `ListView.ts`：可选 `feedback` 行（accent 色，token 字号）
- [x] `AppShell.ts`：`applyLobbyUi` / `afterCommand` 写 已选中 / 已变更 / 已保存；换页清掉
- [x] 不碰按钮按下 60/90ms（`ui-contract.test.ts` 照旧）

## H. 顺手项

- [x] 目标选择面板也挂全屏点空热区（`battle.miss`，面板按钮在上层）

## 验收

- [x] `pnpm test`、`pnpm check:forbidden`
- [x] 改 core → `pnpm sync:core`；改 presentation → `pnpm sync:presentation`
- [x] `pnpm check:pack` 仍 < 4 MiB（897318 字节）
- [ ] 新分支开 PR（标题中文），Creator 3.8.8 预览手验

## 待真机/预览手验（本机没有 Creator 的 cc.d.ts，app 侧只能跑 stub tsc）

- 横屏战场：术签竖列、战况栏在左列场地下方，实际立绘尺寸是否够看
- 列表五态卡与 28 号说明字在 390 宽手机上的实际行数（估算函数是近似值）
- 收契回声 1.28s 的手感；选择面板里点空处是否只落到 `battle.miss`（按钮在上层）
- 呼吸幅度（0.99 / 1.03）与倒下收起在真机上的观感
