# 战斗回声（S0 战况文案 + S1 打中动效）细计划

> 负责人 2026-12-07 决定：只做「战斗回声」。研究稿
> `docs/ui/2026-12-07-interaction-animation-research.md` 在本仓不存在（§1 行 1–2、§5 项 1–2 无法逐条对照），
> 以本计划与任务书为准。

**目标：** 发货路径（AppShell → RunController → BattleScreen）拿到和 PreviewApp 一样的战况提示，
受击有扑击／抖动／压扁，时长全部取自 core 的 `HIT_FX`。

**约束：** 不改伤害公式、不改底部命令栏／18 性／布局；核心不 `import "cc"`；
时长不写死在渲染层；减少动效走 `motionDurationMs`。引擎 3.8.8，主包 ≤ 4 MiB。

---

## A. 战况文案（S0）

- [x] `copy.ts`：`formatMiss("target")` 点名「要打的那只精怪」
- [x] `run-controller.ts`：`battleView()` 的 log 追加 `formatBattleNudge`（与 PreviewApp 同一条去重规则）
- [x] `run-controller.ts`：新增 `noteMiss(screen)` + `battle.miss` 命令，写 `formatMiss(…，术／术签／名字)`
- [x] 测试：`copy.test.ts`、`run-controller.test.ts`（换人／囊／术／术签／名字都落在发货投影上）

## B. 打中动效（S1）

- [x] `assets/scripts/app/ui/HitFx.ts`：`lungeFighter` / `shakeAndSquash` / `stopFighterFx`，时长读 `HIT_FX`，
      减少动效过 `motionDurationMs`
- [x] `BattleScreen.ts`：血量掉了就出手方扑击、挨打方抖动＋压扁；闪白改由 `HIT_FX.flashDim/flashEnd` 驱动，
      保留溅墨与飘字
- [x] 测试：`creator-entry.test.ts` 断言发货 BattleScreen 读 `HIT_FX`，`hit-fx.test.ts` 的 0.15–0.45s 契约不变
- [x] 发货路径点空处：`battle.miss`（`<screen>.miss` 的映射留给面板）→ 页不跳走（`dispatch.ts` / `route-after.ts` / `BattleScreen`）

## 验收

- [x] `pnpm test`、`pnpm check:forbidden`、`pnpm sync:core`（改 core）、`pnpm sync:presentation`（改 presentation）
- [x] `pnpm check:pack` 仍 < 4 MiB
- [ ] 开 PR（新分支）
