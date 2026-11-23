# P1：确定性底座（2026-11-22）

> **For agentic workers:** 按任务顺序执行，一次一个任务；每个任务先写失败测试再实现。Steps 用 `- [ ]` 跟踪。

**上游：** [PvP 与水墨路线图](./2026-10-29-pvp-ink-roadmap.md) 的 P1。规格：[../specs/2026-10-29-pvp-design.md](../specs/2026-10-29-pvp-design.md) 第 2、3 节与第 8 节「PvE 回归」。B6 已于 2026-11-22 标完成，本阶段可以开工。

**Goal：** 给以后的 PvP reducer 三件纯数据底座：随机流可快照恢复、同速排序可注入、表版本可识别。PvE 行为逐位不变。本阶段不写 `packages/core/src/pvp/`、不改 `startPartyBattle`、不改名册、不联网。

## 现状（2026-11-22）

- `RngStream`（`packages/core/src/rng/rng-stream.ts`）的 `state` 是私有字段。构造只吃 `seed` 和 `offset`，`child()` 不继承已消耗的步数。没有 `snapshot` / `restore`。
- `speedOrder`（`combat/side.ts:47`）比较器写死：速度降序，同速玩家先于敌方，再 `instanceId.localeCompare`。只在 `party-battle.ts:370` 调用。
- 表由 `loadTables()` 读 7 份 JSON。没有内容哈希。

## 决定

- **`RngStream` 只加不改。** `snapshot()` 返回 `{ seed, offset, state }`。静态 `restore(snap)` 造出同一条流，下一次 `int` / `float` 与原流一致。`constructor`、`child`、`float`、`int` 的现有序列不改。
- **抽出 `orderBySpeed`，`speedOrder` 包一层。** `orderBySpeed(units, tieBreak)` 仍滤掉濒死、按速度降序。`tieBreak(a, b)` 返回负数表示 a 在前。`speedOrder` 传入现在的同速比较器（玩家先、再 `localeCompare`），对外结果不变。PvP 以后自己传「每回合一枚硬币」，不在本阶段改调用点。
- **`tablesVersion()`。** 对 `loadTables()` 的 7 份表做稳定 JSON（键排序）后 FNV-1a 64 位，返回 16 位十六进制。不读时钟、不读文件路径。表内容不变则版本不变；改一个字段则变。本阶段不把它写进存档。

## 文件结构

| 文件 | 职责 |
|---|---|
| Modify `packages/core/src/rng/rng-stream.ts` | `snapshot` / `restore` |
| Modify `packages/core/src/rng/rng-stream.test.ts` | 恢复后续出与原流一致；现有三条测试不改断言 |
| Modify `packages/core/src/combat/side.ts` | `orderBySpeed`；`speedOrder` 用原比较器 |
| Modify `packages/core/src/combat/side.test.ts` | 同速样本上 `orderBySpeed` 与旧比较器一致；现有 speed bar 断言不改 |
| Create `packages/core/src/tables/tables-version.ts` | `tablesVersion()` |
| Create `packages/core/src/tables/tables-version.test.ts` | 两次调用相同；改副本后不同 |
| Modify `packages/core/src/index.ts` | 导出 `orderBySpeed`、`tablesVersion`（`RngStream` 已导出） |

不改 `party-battle.ts`、不改 `startPartyBattle`、不 `sync` 之外的 presentation。

## 任务

### Task 1：随机流快照

- [x] 先写测试：同一条流 `int` 三次后 `snapshot()`，`RngStream.restore` 再 `int` 三次，与原流接下来三次相同。快照本身是纯数据，`JSON.parse(JSON.stringify(snap))` 后恢复结果相同。
- [x] 实现 `snapshot` / `restore`。现有三条 `RngStream` 测试不改断言。

### Task 2：同速排序

- [x] 先写测试：造两只速度相同的精怪，`orderBySpeed(units, pveTie)` 的 `instanceId` 顺序等于现在的 `speedOrder`。`tieBreak` 取反时顺序反过来。濒死单位仍被滤掉。
- [x] `orderBySpeed` 落地；`speedOrder` 改为调用它并传入现有比较器。`side.test.ts` 里「玩家同速先手」那条断言保持不变。

### Task 3：表版本

- [x] 先写测试：`tablesVersion()` 两次相等，匹配 `/^[0-9a-f]{16}$/`。把 `loadTables()` 结果深拷贝后改一只精怪的 `baseHp`，版本与正式表不同（测的是哈希函数对输入敏感，不改磁盘上的 JSON）。
- [x] 实现 `tablesVersion()`，并从 `index.ts` 导出。

### Task 4：验证

- [x] `pnpm test`、`pnpm check:forbidden`。
- [x] 改了 core，再 `pnpm sync:core`。
- [x] 不开始 P2。

## 退出证据

- `RngStream.restore(s.snapshot())` 续出相同序列，含 JSON 往返。
- `speedOrder` 与抽出前的比较器在同速样本上一致。
- `tablesVersion()` 稳定且对表内容敏感。
- 现有 core 测试不改断言且全过。
