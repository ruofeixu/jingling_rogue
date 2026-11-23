# P5a：本地对战服骨架（2026-11-22）

> 不部署。不接 code2session。不买服务器。备案仍是 owner-tasks 第 1–8 项。

**上游：** PvP 路线图 P5。规格第 6 节里能在本机跑的部分：房间、SQLite、30 秒超时由 AI 代打、断线 60 秒内重连。登录在没有 AppSecret 时用本地令牌，和现有存档服一样哈希，不假装已经调用微信/抖音。

**Goal：** `server-pvp/` 两个脚本客户端在本机打完一局。超时未提交的座位由 `autoCommand` 代选。断线后用同一令牌重连，拿到当前 `DuelState`。篡改后的指令序列在复算时被拒绝，这一条归 P7，本阶段只把复算入口留成 `replayDuel`。

## 决定

- Node + TypeScript，直接 import `packages/core`。存储用 `node:sqlite`（Node 22 内置），文件放 `server-pvp/data/`，该目录 gitignore。
- 登录：`POST /auth/local`，body `{ code }`，返回 `{ accountId, token }`。不接收 AppSecret。
- 房间：`POST /rooms` 创建并坐下 a；第二个账号 `POST /rooms/:id/join` 坐下 b，双方都有队伍后 `startDuelState`。
- 出招：`POST /rooms/:id/command`。收齐双方或超过 `deadline` 就 `stepDuel`。测试里用 `now` 注入，不读墙钟做断言。
- 断线：`POST /rooms/:id/disconnect` 记下时间；60 秒内 `POST /rooms/:id/reconnect` 返回当前状态。超过则该座下一手由 AI 代打。
- 不做匹配队列、不做 HTTPS、不做合法域名。

## 任务

- [x] 两个客户端登录、建房、加入、各出 4 次招，对局 `result` 非空或回合前进。
- [x] 只交一方指令且 `now` 超过 deadline，另一方指令来自 AI，事件里有 `autoPicked`。
- [x] 断线后 60 秒内重连，`turn` 与断线前相同。
- [x] `pnpm --filter @jingling/server-pvp test`、`pnpm check:forbidden`。不部署。

## 文件

- Create `server-pvp/package.json`、`src/server.ts`、`src/server.test.ts`
- Modify 根 `package.json` 把该包放进 workspace（若还没有）
- Modify `.gitignore`：`server-pvp/data/`
