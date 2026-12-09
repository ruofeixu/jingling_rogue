# 制作人试玩打磨（当前项不是禁用 / 标题呼吸 / 收契缩短 / 倒下时长 / 呼吸幅度 / 反馈自动消失）细计划

> 来源：负责人试玩反馈（研究稿项 3–9 已合并后剩下的感知问题）。手感验收仍以
> `docs/superpowers/specs/2026-08-21-feel-design.md` 为准；水墨观感以
> `docs/superpowers/specs/2026-10-29-ink-design.md` 为准。

**目标：** 当前项看着像坏按钮的问题消失；标题灶狸会呼吸；收契等待从 1.28 s 缩到 0.80 s；
倒下不再像眨眼；呼吸在立绘上真的看得出来；已选中/已变更/已保存 1.2 s 后自己收掉。

**约束：** 不改伤害公式、底栏、18 灵性、`INK_FX.washSeconds`（仍 1.4）；核心不 `import "cc"`；
时长只放 core / app 一处；减少动效仍然跳过；引擎 3.8.8；主包 ≤ 4 MiB；不碰 Spine、不加新图集帧。

---

## A. 当前项不是禁用（项 1）

- [x] `screen-model.ts`：`ScreenAction.selected: boolean`（输出必填，输入可选，缺省 false）
- [x] `screens/lobby.ts`：设置当前分组、名词当前词条、成就当前行由 `enabled: false + disabledReason`
      改为 `selected: true`；真正的禁用（空槽、未见过、没有凡券）保持不变
- [x] `ui/Button.ts`：选中行画朱砂细边、保持满不透明度、照常可点（再点一次等于重选）
- [x] 测试：`screens/lobby.test.ts`（选中行 enabled + selected）、`u17-list-states.test.ts`（Button 有选中画法）

## B. 标题灶狸呼吸（项 2）

- [x] `TitleScreen.ts`：立绘挂上后 `idleBreath`，`reduceMotion` 跳过；`unmount` 先 `stopIdleBreath`
- [x] `AppShell.ts`：给标题页传 `reduceMotion`
- [x] 测试：`creator-entry.test.ts` 项 7 断言标题页也呼吸且卸载会停

## C. 收契时长（项 3）

- [x] `core/ui/catch-fx.ts`：`throwEnd 0.22 / wobbleEnd 0.60 / settleEnd 0.80`
- [x] 相位函数与 `catchFxDuration()` 不动；SealFx / Boot 仍只读这里；减少动效仍跳过
- [x] 测试：`catch-fx.test.ts` 钉住三个数并保留相位断言

## D. 倒下时长（项 4）

- [x] `core/ui/hit-fx.ts`：新增 `collapse: 0.32`（手感规格 0.15–0.45 内）
- [x] `HitFx.ts`：`collapseFighter` 读 `HIT_FX.collapse`；`squash` 仍给受击回弹
- [x] 测试：`hit-fx.test.ts` 断言 collapse > squash 且落在带内

## E. 呼吸幅度（项 5）

- [x] `HitFx.ts`：`BREATH_FX` 一处放周期 2.4 s 与幅度 0.97 / 1.05，`idleBreath` 只读它
- [x] 周期与 `sineInOut` 不变；只缩放，不动位置，不做 UI 抖动
- [x] 测试：`creator-entry.test.ts` 断言幅度常量与 `BREATH_FX` 引用

## F. 大厅反馈自动收掉（项 6）

- [x] `AppShell.ts`：`FEEDBACK_SECONDS = 1.2`，`setFeedback` 起一次 `scheduleOnce`；
      到点若还在同一页就清空并重挂；换页 / 卸载都 `unschedule`，不留计时器
- [x] 测试：`u17-list-states.test.ts` 断言 1.2 s、scheduleOnce、unschedule、无 setInterval

## G. 给负责人的变更单（项 7）

- [x] `docs/ui/2026-12-09-feel-pass-changelog.md`：#1 已合并 / #2 已合并 / 本 PR 三段，
      每条写"看到什么 / 在哪页 / 可调旋钮"，结尾「请一次体验后统一反馈」+ 最可能要再调的数字

---

## 完成定义

1. `pnpm test`、`pnpm check:forbidden`，改了 core → `pnpm sync:core`，改了 presentation →
   `pnpm sync:presentation`
2. `pnpm check:pack` 主包 ≤ 4 MiB
3. 中文标题 PR，从最新 `origin/main` 开新分支
