# B4：微信 / 抖音开发者工具存档往返（2026-11-22）

产物：`build-rel/wechatgame`、`build-rel/bytedance-mini-game`。存储键 `run:0`（`wx` / `tt` `getStorageSync`）。刷新模拟器当作杀进程重开。

## 抖音

1. 短征开局，战斗中 `tt.getStorageSync('run:0')` 有波 1。
2. 刷新后标题仍在，存档页「槽1 当前旅途 波1」。
3. 读槽1 进战斗，日志「读回第1波。」

图：`dy-title.png`、`dy-battle.png`、`dy-after-refresh.png`、`dy-slots.png`、`dy-loaded.png`。

## 微信

1. 开局进战斗，`wx.getStorageSync('run:0')` 有 `wave:1`、`starterId:zao_li`。
2. 刷新后 `run:0` 仍在；存档页「槽1 当前旅途 波1」。
3. 读槽1 进战斗，日志「读回第1波。」

图：`wx-title.png`、`wx-battle.png`、`wx-after-refresh.png`、`wx-slots.png`、`wx-loaded.png`。
