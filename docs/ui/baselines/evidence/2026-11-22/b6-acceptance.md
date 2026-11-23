# B6 内测总门（2026-11-22）

入口：`boot.scene` → `Boot` → `AppShell`，`LEGACY_BOOT = false`，Cocos Creator 3.8.8。
产物：`build-rel/wechatgame` 主包 **3214205**、`build-rel/bytedance-mini-game` 主包 **3200015**（均 ≤ 4194304）。见 `docs/ui/baselines/3.8.8-build.json`。

## 总门 1–9

| 门 | 结果 | 证据 |
|---|---|---|
| 1 类型/测试 | 过 | Task 1：core 297 / presentation 797 / platform 17；`check:app-tsc` |
| 2 禁用词 | 过 | `pnpm check:forbidden` → `forbidden-term scan: clean`（2026-11-22 再跑） |
| 3 主包 | 过 | 微信 3214205、抖音 3200015 |
| 4 真实入口旅程 | 过（Important：无胜利大图） | 微信 title→短征→灶狸→战斗→结算→第20波 **败局** `b6-wx-defeat.png`；抖音打到第14波并读回 |
| 5 存档 | 过 | 微信读回第20波 `b6-wx-loaded-w20.png`；抖音读回第14波 `b6-dy-loaded-w14.png`；坏档 `b6-dy-corrupt.png`「槽1 存档损坏」 |
| 6 观感/横屏 | 过（Important：横屏战斗右栏命令、中央战场） | `b6-preview-title-land.png`、`b6-preview-battle-land.png` |
| 7 性能 | 预览与模拟器过；真机推迟 | Draw Call 标题 30 / 列表 27 / 战斗 33；预览 FPS 60。模拟器切页（含洗墨）：微信 50–60 FPS，抖音 32–34 FPS，均未掉到个位数。同一页停 15 分钟：JS 堆 44 → 35 MiB（≤180，无增长）。真机帧率 2026-11-22 负责人书面推迟，见下 |
| 8 空态 | 过 | 成就「还没有成就。通关与收契后会出现。」`b6-wx-achievements.png` |
| 9 独立复核 | 过 | 另开一轮只读抽查（2026-11-22，未改文件、未跑 pnpm）：主包 3214205 / 3200015 与 JSON 一致；`b6-wx-defeat.png` 见「败局」「波 20」；`b6-wx-loaded-w20.png` 见「读回第 20 波。」。Critical 无。计划里分包 13137924 / 5832499 已改回 JSON 的 13137948 / 5832523。 |

## Critical / Important

- Critical：未观察到崩、白屏、存档丢、主包超 4 MiB、禁用词。
- Important：第 20 波是败局不是通关；横屏 summary/victory 大图借用竖屏；境域图未单独出现（短征直接下一波）。负责人 2026-11-22 回「接受」，带进本地模拟内测，不另补这三张图。真机帧率同日书面推迟（「真机帧率推迟」），不挡本地模拟内测。
- 立绘失败：预览拦住 portraits 分包后，选宠页见 `b6-preview-art-fail.png`（「立绘载入失败，先重试」/「重试载入立绘」）。`ui-art` 缺失仍是静默回退，没有失败文案。

## 真机帧率（需你）

两台低端安卓各装一次本目录的新鲜包：

1. 微信开发者工具：预览 → 真机调试，短征开一局，看性能面板最低 FPS、是否掉到个位数、机身烫不烫。
2. 抖音开发者工具同样走一遍。
3. 把最低 FPS、平均 FPS、是否可玩，回在聊天里。

agent 不能代替真机。负责人 2026-11-22 书面推迟（「真机帧率推迟」），记 Important，不挡本地模拟内测。有数字后再补本段。

## Draw Call 记法

预览页 `cc.director.root.device.numDrawCalls`；采样时窗口 `cc.screen.windowSize` 横屏 1334×750。
