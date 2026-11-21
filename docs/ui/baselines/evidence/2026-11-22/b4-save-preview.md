# B4：预览存档往返（2026-11-22）

入口：`boot.scene` → `localhost:7456`，`sys.localStorage` 键 `run:0`。

1. 短征开局后立刻有 `run:0`。
2. 打到第 2 波（金 1012、队伍 2）后刷新页面，相当于杀进程重开。
3. 存档页列出「槽1 当前旅途 波2」，`slots.load.0` 可点。
4. 读档进战斗，战况行「第 2 波 · 金 1012 · 队伍 2」，日志「读回第 2 波。」

图：`slots-before-reload-wave2.png`、`slots.png`、`slots-loaded-wave2.png`。

微信 / 抖音开发者工具往返见同目录 `b4-save-minigame.md`。
