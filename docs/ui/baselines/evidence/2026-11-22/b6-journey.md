# B6 Task 3：开发者工具旅程（进行中，2026-11-22）

产物：`build-rel/wechatgame`（主包 3214205）、`build-rel/bytedance-mini-game`（3200015）。只点模拟器真实按钮。

## 已走到

| 步 | 微信 | 抖音 |
|---|---|---|
| title | `b6-wx-title.png` | `b6-dy-title.png` |
| mode 短征 | `b6-wx-mode.png` | （同程，未另存） |
| starter 灶狸 | `b6-wx-starter-picked.png` | `b6-dy-starter-picked.png` |
| battle 第1波 | `b6-wx-battle.png`（对灶狸） | `b6-dy-battle.png`（对墨猫） |
| 出术打中 | `b6-wx-hit.png` | `b6-dy-hit.png` |
| 第1波结束 | `b6-wx-summary.png` | `b6-dy-summary.png` / `b6-dy-catch.png` |
| 第2波 | `b6-wx-wave2.png` → `b6-wx-summary-w2.png` | `b6-dy-wave2.png` |
| 第3波 | 自动点过 | `b6-dy-wave3.png` / `b6-dy-summary-w3.png` |
| 第6波 | `b6-wx-summary-w6.png` 结算中 | `b6-dy-wave6.png` |
| 第10波 | 过了 | `b6-dy-wave10.png` |
| 第14波读档 | — | `b6-dy-loaded-w14.png`「读回第14波。」 |
| 第20波读档 | `b6-wx-loaded-w20.png`「读回第20波。」 | — |
| 回标题 | `b6-wx-title-return.png` | `b6-dy-title-return.png` |
| 坏档 | — | `b6-dy-corrupt.png`「槽1 存档损坏」 |
| 成就空态 | `b6-wx-achievements.png` 文案完整 | — |
| 横屏标题 | 预览 `b6-preview-title-land.png` 1334×750 | 待补 |

术法面板上「出术」在选招按钮上方：微信截图里约 y=490，选招约 y=530。抖音 `术`/`技能` 都在 (100,720)，`出术` 在 (100,640)。结算「不领」：微信 (138,428)，抖音 (196,626)。镇物「放过」后「投出」：微信 (138,350)/(138,395)，抖音 (197,565)/(197,680)。空术 overlay「返回」：微信 (138,270)，抖音 (197,430)。

短征 20 波。未注入 `b3a` 种子。选宠要点卡片右侧名字。自动点脚本在 gitignore 的 `.shots/b6-fight.ps1`。

微信读档：`b6-wx-slots.png`「槽1 当前旅途 波20」→ `b6-wx-loaded-w20.png` 日志「读回第20波。」
抖音读档：`b6-dy-slots.png`「槽1 当前旅途 波14」→ `b6-dy-loaded-w14.png` 日志「读回第14波。」
回标题：`b6-*-title-return.png`。

结局：`b6-wx-defeat.png` 第 20 波「败局」（钱 1980）。横屏：`b6-preview-title-land.png`、`b6-preview-battle-land.png`。

## 未做

抖音胜负大图、开发者工具 FPS/内存 15 分钟、真机帧率、`check:release` 25 页元数据。
