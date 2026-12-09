# 战斗 HUD 去挤 / 相性改色 / 出术起手 / 画卷转场 细计划（2026-12-09）

> 来源：负责人试玩反馈（预览 http://100.77.233.71:7456/）。手感验收仍以
> `docs/superpowers/specs/2026-08-21-feel-design.md` 为准；水墨观感以
> `docs/superpowers/specs/2026-10-29-ink-design.md` 为准。B6/PvP 不动。

**目标：** 术签只写术名，长按看详情；克制/受制改成颜色箭头，右上角「？」能翻出 8×8 相克表；
出术有一道灵性色墨线从己方飞到对手；收契镇物更大、摇晃停一拍；换页从 1.4 秒整页洗墨
改成 0.52 秒画卷横移；名牌不再写「克木、怕潮」。

**约束：** 不改伤害公式、底栏 术/队伍/囊/走、八灵性数量与 `type-chart.json` 数字；
不新建术法表（唯一真源仍是 `packages/core/src/tables/arts.json` + `ArtRow`）；
核心不 `import "cc"`；时长只放 core / tokens 一处；减少动效走 `motionDurationMs` 或直接跳过；
引擎 3.8.8；主包 ≤ 4 MiB；不碰 Spine、不加新图集帧、不重写洗墨 shader。

---

## A. 术签只写术名 + 长按详情（项 1）

- [x] `presentation/screens/overlays.ts`：`arts` 行的按钮 label 只取 `item.label`，
      不再 `label + detail`（原来的 `伤N / 克制 / 余 N` 挤成一格）
- [x] `presentation/gesture.ts`：`LONG_PRESS_MS = 400` + `pressKind(heldMs)`，点按/长按判定只有一处
- [x] `presentation/screens/overlays.ts`：`buildArtDetailSheet(item)` 出名字 / 灵性 / 威力 / 灵力(剩余/上限) / 效果
- [x] `core/ui/selectors.ts`：`selectArtDetail(artId, focusLeft)` 从 `arts.json` 读 `power` / `focus` / `formatArtHint`，
      `OverlayItemView` 带 `art`、`focusLeft`（不另建表）
- [x] `ui/Button.ts`：`onHold` 走 400ms 计时器，长按松开不再触发点按；计时器在取消/卸载时清掉；
      用尽的术也能长按看数值
- [x] `screens/BattleScreen.ts`：术页 `onHold` 打开 `art-sheet`（点空白处收起）
- [x] 测试：`screens/overlays.test.ts`（label 只有术名、无 伤/克制/灵力/余）、`gesture.test.ts`

## B. 相性改颜色 + 相克表（项 2）

- [x] `core/ui/theme.ts` + `presentation/tokens.ts`：`COLOR.advantage`（松烟绿）/ `COLOR.resist`（赭朱），
      对 paper/panel/slip 都 ≥ 4.5:1
- [x] `presentation/matchup.ts`：`MATCH_MARK`（↑ / ↓ / 空）、`matchColor`、`matchupOfMod`（≥2 / <1 / 其余）
- [x] `core/ui/selectors.ts`：`NameplateView.match`、`OverlayItemView.match`，倍率仍只读 `type-chart.json`；
      多只对手相性不一致时不挂记号（沿用「看目标」）
- [x] `presentation/screen-model.ts`：`ScreenAction.mark`，术签由 `buildOverlayModel` 带上
- [x] `ui/Button.ts`：记号画在按钮右端，只有颜色和箭头；名字往左让位
- [x] `core/ui/selectors.ts`：`selectTypeChart()` + `TYPE_CHART_ORDER`（炎潮岩木霆霜影光，仍是 8 个）
- [x] `presentation/screens/chart.ts`：`buildTypeChartModel`，格子写 `2 / ½ / ·`
- [x] `presentation/layout/battle-layout.ts`：`help` 方印（≥44）钉在顶栏右端，顶栏让位
- [x] `screens/BattleScreen.ts`：右上角「？」→ `chart-sheet`（9×9 网格，格子按三档上色；横屏按高度收格子）
- [x] 测试：`screens/chart.test.ts`（炎 vs 木 = 2、炎 vs 潮 = 0.5，读 `type-chart.json`）、`matchup.test.ts`、
      `tokens.test.ts`（对比度）、`core/ui/matchup-view.test.ts`

## C. 出术起手 + 收契镇物（项 3）

- [x] `presentation/tokens.ts`：`ART_FX.castSeconds = 0.3`（落在 0.15–0.45 带里）
- [x] `app/ui/ArtFx.ts`：`playArtCast` 用 Graphics 画一道灵性色墨线，从己方飞向对手，落点溅墨后回调；
      飞完自毁；减少动效返回 null（调用方立刻下发）；`stopArtCast` 先停 tween 再销毁
- [x] `screens/BattleScreen.ts`：`arts.pick.confirm` 先播起手，落定才 `onAction`；连点不叠第二道
- [x] `app/ui/SealFx.ts`：镇物 `56 → 80`、摇晃 `14° → 18°`、摇完 `WOBBLE_HOLD` 停一拍（`CATCH_FX` 不变）
- [x] 测试：`art-cast-contract.test.ts`

## D. 画卷转场（项 4）

- [x] `presentation/tokens.ts`：`SCROLL_FX.seconds = 0.52`（0.45–0.6）、`seamWidth` / `seamAlpha`
- [x] `app/ui/InkScroll.ts`：`playHandscroll` 旧页左滑、新页从右跟进（同一条 tween）；接缝挂一条 Graphics 墨边；
      减少动效改成 ≤150ms 交叉淡入；换页期间旧页盖一层吃点击的纸
- [x] `app/PageRenderers.ts`：A/B 两套页面渲染器，旧页留在旧池里继续画，滑完才卸载
- [x] `app/AppShell.ts`：`route()` → `beginHandscroll` / `settleHandscroll`；同页重挂、战斗↔弹层不播；
      不再调 `playInkWash`（洗墨 shader 与 `INK_FX.washSeconds` 保留，但没有页面拿它当转场）
- [x] 测试：`handscroll-contract.test.ts`（时长在 tokens、壳层无 `playInkWash`、两套池）、`tokens.test.ts`

## E. 名牌（附）

- [x] `presentation/screens/battle.ts`：`PlateModel` 去掉 `rule`，改带 `match`；`plateLine` 不再拼「克木、怕潮」
- [x] `screens/BattleScreen.ts`：名牌只画名字 + 灵性 + 等级 + 血条 + 颜色箭头
- [x] 测试：`screens/battle.test.ts`（match 三档、战况行不含相性规则）

## F. 验证

- [x] `pnpm test`（core 346 / presentation 857 / platform 19）
- [x] `pnpm check:app-tsc`（对着 Creator 3.8.8 真实 `cc.d.ts`：从本机编辑器 `temp/declarations` 取，`temp/` 不进库）
- [x] `pnpm check:forbidden`、`pnpm sync:core`、`pnpm sync:presentation`
- [x] `pnpm check:pack`：主包 929 482 B（上限 4 MiB）
- [x] `pnpm validate:game`、`pnpm validate:catalog`、`pnpm check:ui-productization`
- [ ] 真机/预览观感：需要负责人在 Creator 3.8.8 里重编译后看 http://100.77.233.71:7456/
      （本工作区的预览服务器指向另一份克隆 `D:/projects/jingling_rogue`，这里没有改它）

## 文件

- Create `packages/presentation/src/matchup.ts`、`gesture.ts`、`screens/chart.ts`
- Create `packages/presentation/src/{matchup,gesture,handscroll-contract,art-cast-contract}.test.ts`、
  `screens/chart.test.ts`
- Create `assets/scripts/app/PageRenderers.ts`、`ui/InkScroll.ts`、`ui/ArtFx.ts`
- Create `packages/core/src/ui/matchup-view.test.ts`
- Delete `packages/presentation/src/ink-wash-contract.test.ts`（被 `handscroll-contract.test.ts` 取代）
- Modify `packages/core/src/ui/{theme,selectors}.ts`、`packages/core/src/{index,creator-entry}.ts`
- Modify `packages/presentation/src/{tokens,screen-model,index}.ts`、`screens/{battle,overlays,index}.ts`、
  `layout/battle-layout.ts`
- Modify `assets/scripts/app/{AppShell.ts,ui/{Button,SealFx,Text}.ts,screens/BattleScreen.ts}`
- Modify `assets/scripts/vendor/*`（`pnpm sync:core` / `pnpm sync:presentation` 生成）
