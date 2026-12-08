/**
 * RunController —— presentation 侧真实回合驱动的编排层（U12）。
 *
 * 设计要点：
 * - 它是**唯一**改真实 run / account 状态的地方；壳层只把 action id 解析成命令名 + payload
 *   后调用 `execute()`，不碰玩法。
 * - 内部包住既有 `ClassicSlice`（状态机：battle/catch/boon/map/omen/victory/defeat）
 *   与一个活动的 `PartyBattle`，不重造循环。
 * - 只读投影全部复用既有 selector（selectBattle / selectBattleOverlays /
 *   selectRunProgress / selectOutcome），保证与 U6–U9 的 ScreenModel 形状一致。
 * - 不 import "cc"，纯 TS，可无头测试。
 *
 * UI 页 ↔ slice phase 的映射（已在 U12 计划记录）：
 *   battle → battle；summary/shop → boon（战后奖励与货摊同属 boon 相位）；
 *   map → map（境域选择）；omen → omen；victory/defeat → 同名相位。
 */
import { ClassicSlice } from "./classic-slice.ts";
import { openBattle, applyBattleEnd } from "../sim/run-sim.ts";
import type { PartyBattle, BattleCommand } from "../combat/party-battle.ts";
import type { Affinity } from "../tables/types.ts";
import { emptyAccount, battleBagCount, type AccountProgress, type RunSession } from "./run-session.ts";
import type { RunMode } from "./modes/types.ts";
import { encodeRun, decodeRun, encodeAccount, decodeAccount } from "../save/codec.ts";
import {
  saveRunLocal,
  loadRunLocal,
  inspectRunLocal,
  clearRunLocal,
  saveAccountLocal,
  loadAccountLocal,
  type KvStore,
} from "../save/local-store.ts";

/** 发货入口的自动存档槽：每局都写这里（界面显示为"槽1 • 当前旅途"）。 */
export const CURRENT_RUN_SLOT = 0;
import { stockForWave, rerollCost } from "../shop/shop.ts";
import {
  formatBattleNudge,
  formatBoonHint,
  formatBoonTaken,
  formatEncounterHint,
  formatMiss,
  formatSealResult,
  formatStrike,
  runHarvestLines,
} from "../ui/copy.ts";
import { getArt } from "../tables/load-tables.ts";
import { hatchEgg, hatchReady, redeemVoucher, useEggMachine, type EggMachineKind, type VoucherTier } from "../meta/eggs.ts";
import { utcDateStamp } from "./modes/daily.ts";
import { toggleSetting } from "../meta/settings.ts";
import { listOmens } from "./omen-event.ts";
import { RngStream } from "../rng/rng-stream.ts";
import { getSpirit, loadTables } from "../tables/load-tables.ts";
import {
  selectBattle,
  selectBattleOverlays,
  selectRunProgress,
  selectOutcome,
  type BattleView,
  type BattleOverlaysView,
  type RunProgressView,
  type OutcomeLineView,
  type OutcomeView,
} from "../ui/selectors.ts";

export interface StartRunOpts {
  seed: string;
  starterId: string;
  mode?: RunMode;
  account?: AccountProgress;
  relicId?: string;
  sprint?: boolean;
}

export interface SlotInfo {
  readonly slot: number;
  readonly isEmpty: boolean;
  readonly wave: number;
  readonly mode: string;
  /** 槽里有数据但读不出来（JSON 坏、版本不对）。按空槽处理，界面标明。 */
  readonly corrupt: boolean;
}

function isVoucherTier(value: string): value is VoucherTier {
  return value === "fan" || value === "shang" || value === "te" || value === "jin";
}

function isEggMachineKind(value: string): value is EggMachineKind {
  return value === "lineage" || value === "eggArt" || value === "form";
}

/** 点空处要说清该点哪个控件：页名优先，其次看战斗在等什么。 */
const MISS_TOKEN: Record<string, string> = {
  battle: "command",
  arts: "arts",
  switch: "switch",
  party: "switch",
  target: "target",
};

function missToken(screen: string | undefined, waitingFor: string | null | undefined): string | undefined {
  if (screen === "battle" || screen === undefined) {
    return waitingFor === "switch" || waitingFor === "target" ? waitingFor : "command";
  }
  return MISS_TOKEN[screen];
}

/** 收契弹层的行 id 形如 `seal-<档位>`（见 selectBattleOverlays）。 */
function sealTierOf(id: string | undefined): number | null {
  const match = /^seal-(\d+)$/.exec(id ?? "");
  return match ? Number(match[1]) : null;
}

interface Snapshot {
  run: RunSession;
  account: AccountProgress;
}

export class RunController {
  private slice: ClassicSlice | null = null;
  private battle: PartyBattle | null = null;
  private log = "";
  private committed = false;
  private commits = 0;
  private forcedWin: boolean | null = null;
  private keptAccount: AccountProgress | null = null;
  private readonly store: KvStore | null;

  constructor(store?: KvStore) {
    this.store = store ?? null;
  }

  // --- 生命周期 ---

  startRun(opts: StartRunOpts): void {
    this.slice = new ClassicSlice({
      seed: opts.seed,
      starterId: opts.starterId,
      mode: opts.mode ?? "classic",
      account: opts.account ?? this.keptAccount ?? emptyAccount(),
      relicId: opts.relicId,
      sprint: opts.sprint,
    });
    this.slice.beginWave();
    this.battle = openBattle(this.slice);
    this.noteEncounter("遭遇开始。");
    this.committed = false;
    this.commits = 0;
    this.forcedWin = null;
    this.persistRun();
  }

  phase(): string {
    return this.forcedWin !== null ? (this.forcedWin ? "victory" : "defeat") : this.slice?.phase ?? "none";
  }

  /** 活动战斗在等什么；没有战斗时为 null。路由据此决定是否进目标/换位页。 */
  waitingFor(): string | null {
    return this.battle?.waitingFor ?? null;
  }

  /** 当前账号：局内取 slice 上的；回厅后取上一局留下的；都没有时是空账号。 */
  account(): AccountProgress {
    return this.slice?.account ?? this.keptAccount ?? emptyAccount();
  }

  commitCount(): number {
    return this.commits;
  }

  // --- 壳层唯一入口 ---

  /**
   * 把命令名 + payload 落到真实状态。未知命令忽略（不崩）。
   * 绝大多数命令同步完成；读档要读存储，返回 Promise，壳层等它完成再路由。
   */
  execute(command: string, payload: Readonly<Record<string, string>> = {}): void | Promise<void> {
    switch (command) {
      case "slots.load":
        return this.loadSlotFromCommand(payload.arg ?? payload.id ?? "");
      case "battle.art":
        // 只打开术法弹层（由路由负责），不出招。
        this.pendingArtId = null;
        return;
      case "battle.miss":
        // 点空处：不静默吞掉，把该点哪个控件写成一句战况。
        this.noteMiss(payload.screen);
        return;
      case "arts.pick":
        // 选术仅记录选择；真正出术由 arts.confirm 完成
        this.pendingArtId = payload.id ?? null;
        return;
      case "arts.confirm": {
        const artId = payload.id ?? this.pendingArtId;
        if (artId) {
          this.useArt(artId);
        }
        return;
      }
      case "battle.flee":
        this.flee();
        return;
      case "switch.pick":
        this.pendingSwitchId = payload.id ?? null;
        return;
      case "switch.confirm":
        this.switchTo(payload.id ?? this.pendingSwitchId ?? "");
        return;
      case "party.inspect":
        return;
      case "party.confirm": {
        const id = payload.id ?? "";
        if (id) {
          this.switchTo(id);
        }
        return;
      }
      case "bag.use":
        // 囊里只有灵露一种：选中只记录，使用由 bag.confirm 完成，避免一次点击用两瓶。
        return;
      case "bag.confirm":
        this.useItem(payload.id || "potion");
        return;
      case "target.pick":
        this.pendingTargetId = payload.id ?? null;
        return;
      case "target.confirm":
        this.confirmTarget(payload.id ?? this.pendingTargetId ?? "");
        return;
      case "catch.throw":
        // 选镇物只记录档位；真正投出由 catch.confirm 完成
        this.pendingSealTier = sealTierOf(payload.id);
        return;
      case "catch.confirm":
        this.attemptCatch(sealTierOf(payload.id) ?? this.pendingSealTier ?? 0);
        return;
      case "catch.skip":
        this.skipCatch();
        return;
      case "summary.pick":
        this.takeReward(payload.id ?? "");
        return;
      case "summary.continue":
      case "shop.leave":
        this.continueAfterReward();
        return;
      case "shop.buy":
        this.buy(payload.id ?? "");
        return;
      case "shop.reroll":
        this.rerollShopFromCommand();
        return;
      case "omen.pick":
        this.pickOmen(payload.id ?? "");
        return;
      case "omen.skip":
        this.skipOmen();
        return;
      case "omen.open":
        this.openOmenFromCommand();
        return;
      case "map.enter":
        this.enterNode(payload.id ?? "");
        return;
      case "map.rest":
        this.restHere();
        return;
      case "outcome.commit":
        this.commitOutcome();
        return;
      case "outcome.lobby":
        this.toLobby();
        return;
      case "eggs.hatch":
        this.hatchEggFromCommand(payload.arg ?? payload.id ?? "");
        return;
      case "eggs.redeem":
        this.redeemVoucherFromCommand(payload.arg ?? payload.id ?? "");
        return;
      case "eggs.machine":
        this.useEggMachineFromCommand(payload.arg ?? payload.id ?? "");
        return;
      case "settings.toggle":
        this.toggleSettingFromCommand(payload.arg ?? payload.key ?? "");
        return;
      case "settings.save":
        this.saveSettingsFromCommand();
        return;
      default:
        return;
    }
  }

  // --- 战斗命令 ---

  private pendingArtId: string | null = null;
  private pendingTargetId: string | null = null;
  private pendingSwitchId: string | null = null;
  private pendingSealTier: number | null = null;

  /**
   * 点空处：把“该点哪个控件”（术／术签／名字／精怪）写成一句战况。
   * `screen` 是当前发货页（battle / arts / switch / party / bag / target / catch）。
   */
  noteMiss(screen?: string): void {
    this.log = formatMiss(missToken(screen, this.battle?.waitingFor));
  }

  useArt(artId: string, targetId?: string): void {
    const battle = this.battle;
    if (!battle || battle.waitingFor !== "command") {
      return;
    }
    if (!battle.active.artIds.includes(artId)) {
      throw new Error(`unknown art: ${artId}`);
    }
    const foeHp = battle.foe.hp;
    const allyHp = battle.active.hp;
    const foeName = battle.foe.name;
    const foeAffinities = battle.foe.affinities;
    this.applyBattle({ type: "art", artId, ...(targetId ? { targetId } : {}) });
    if (this.battle?.waitingFor === "target") {
      this.log = "选一个目标。";
      return;
    }
    this.pendingArtId = null;
    this.log = this.strikeLine(artId, foeName, foeAffinities, foeHp, allyHp);
  }

  /** 多目标战里出术后，战斗在等目标：把选中的目标交给战斗。 */
  confirmTarget(targetId: string): void {
    const battle = this.battle;
    if (!battle || battle.waitingFor !== "target" || !targetId) {
      return;
    }
    const index = battle.foes.findIndex((foe, i) => (foe.instanceId ?? `${foe.id}-${i}`) === targetId);
    if (index < 0) {
      return;
    }
    const artId = this.pendingArtId;
    const foeHp = battle.foe.hp;
    const allyHp = battle.active.hp;
    const foeName = battle.foe.name;
    const foeAffinities = battle.foe.affinities;
    this.applyBattle({ type: "target", targetId: battle.foes[index].instanceId });
    this.pendingArtId = null;
    this.pendingTargetId = null;
    this.log = artId
      ? this.strikeLine(artId, foeName, foeAffinities, foeHp, allyHp)
      : "出术。";
  }

  switchTo(id: string): void {
    const battle = this.battle;
    if (!battle || (battle.waitingFor !== "command" && battle.waitingFor !== "switch")) {
      return;
    }
    const index = battle.party.findIndex((m, i) => (m.instanceId ?? `${m.id}-${i}`) === id);
    if (index < 0) {
      throw new Error(`unknown party member: ${id}`);
    }
    const next = battle.party[index];
    this.applyBattle({ type: "switch", partyIndex: index });
    this.pendingSwitchId = null;
    this.log = `换上${next.name}。`;
  }

  useItem(itemId = "potion"): void {
    const battle = this.battle;
    const slice = this.slice;
    if (!battle || battle.waitingFor !== "command") {
      return;
    }
    if (itemId === "potion") {
      if (battle.potions <= 0) {
        return;
      }
      this.applyBattle({ type: "bag" });
      this.log = "用了小药。";
      return;
    }
    if (!slice || (slice.run.bag[itemId] ?? 0) <= 0) {
      return;
    }
    this.applyBattle({ type: "bag", itemId });
    slice.run.bag[itemId] -= 1;
    const name = loadTables().boons.find((boon) => boon.id === itemId)?.name ?? itemId;
    this.log = `用了${name}。`;
  }

  flee(): void {
    const battle = this.battle;
    if (!battle || battle.waitingFor !== "command" || battle.kind === "trainer") {
      return;
    }
    this.applyBattle({ type: "run" });
    const slice = this.slice;
    if (slice?.phase === "battle") {
      this.battle = openBattle(slice);
      this.noteEncounter("离开了。它还在。");
    }
  }

  /** 战后收契：扣一个所选档位的镇物再判定。没有库存时不动，留在收契相位。 */
  attemptCatch(tier = 0): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "catch") {
      return;
    }
    const seals = slice.run.seals;
    if ((seals[tier] ?? 0) <= 0) {
      return;
    }
    seals[tier] -= 1;
    this.pendingSealTier = null;
    const foeId = slice.encounter?.foeId;
    const name = foeId ? getSpirit(foeId).name : "它";
    const { caught, chance } = slice.attemptCatch(0, tier);
    this.log = formatSealResult(name, caught, chance);
    this.syncPhase();
  }

  skipCatch(): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "catch") {
      return;
    }
    this.pendingSealTier = null;
    slice.skipCatch();
    this.log = "放它走了。";
    this.syncPhase();
  }

  private applyBattle(command: BattleCommand): void {
    const slice = this.requireSlice();
    const battle = this.battle;
    if (!battle) {
      return;
    }
    battle.choose(command);
    if (battle.result) {
      applyBattleEnd(slice, battle);
      this.battle = null;
      this.syncPhase();
    }
  }

  // --- 推进 ---

  /** 「继续」= 这次不领机缘，直接赶路；不再替玩家默认领第一项。 */
  private continueAfterReward(): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "boon") {
      return;
    }
    slice.skipBoon();
    this.log = "没有领机缘，继续赶路。";
    this.afterAdvance();
  }

  /** 按 id 领一项当前在列的机缘；不在列的 id 忽略。 */
  takeReward(id: string): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "boon") {
      return;
    }
    const offer = slice.boonChoices.find((row) => row.id === id);
    if (!offer) {
      return;
    }
    slice.takeBoon(offer.id);
    this.log = formatBoonTaken(offer.name, formatBoonHint(offer.kind, offer.value));
    this.afterAdvance();
  }

  private rerollShopFromCommand(): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "boon" || !slice.shop) {
      return;
    }
    slice.shop.gold = slice.run.gold;
    try {
      slice.rerollShop();
      this.log = "重新择过了。";
    } catch {
      return;
    }
  }

  buy(id: string): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "boon" || !id) {
      return;
    }
    try {
      slice.buyStock(id);
    } catch {
      // 钱不够或卖光：界面会禁用，误点不能把游戏打崩。
      return;
    }
    const stock = stockForWave(slice.run.wave).find((item) => item.id === id);
    const row = loadTables().boons.find((boon) => boon.id === id);
    const name = stock?.name ?? row?.name ?? id;
    this.log = row ? `买了${name}。${formatBoonHint(row.kind, row.value)}` : `买了${name}。`;
  }

  /** 大厅设置：没有进行中的局时也改账号。 */
  private mutableAccount(): AccountProgress {
    if (this.slice) {
      return this.slice.account;
    }
    if (!this.keptAccount) {
      this.keptAccount = emptyAccount();
    }
    return this.keptAccount;
  }

  private toggleSettingFromCommand(key: string): void {
    if (!key) {
      return;
    }
    const account = this.mutableAccount();
    if (!toggleSetting(account.settings, key)) {
      return;
    }
    this.log = "设置已改。";
    this.persistAccount(account);
  }

  private saveSettingsFromCommand(): void {
    const account = this.mutableAccount();
    this.log = "设置已记下。";
    this.persistAccount(account);
  }

  /** 孵一颗已走完步数的卵。没指定 id 就孵第一颗就绪的。 */
  hatchEggFromCommand(id: string): void {
    const account = this.slice?.account ?? this.keptAccount;
    if (!account) {
      return;
    }
    const target = id || hatchReady(account)[0]?.id;
    if (!target) {
      return;
    }
    try {
      const spiritId = hatchEgg(account, target);
      const name = getSpirit(spiritId).name;
      this.log = `孵出了${name}。`;
      this.persistAccount(account);
    } catch {
      return;
    }
  }

  private redeemVoucherFromCommand(tier: string): void {
    if (!isVoucherTier(tier)) {
      return;
    }
    const account = this.mutableAccount();
    try {
      redeemVoucher(account, tier, `egg-${account.revision}-${account.eggs.length}-${tier}`);
      this.log = "兑了一张孵券。";
      this.persistAccount(account);
    } catch {
      return;
    }
  }

  private useEggMachineFromCommand(kind: string): void {
    if (!isEggMachineKind(kind)) {
      return;
    }
    const account = this.mutableAccount();
    try {
      const egg = useEggMachine(account, kind, `egg-${account.revision}-${account.eggs.length}-${kind}`, utcDateStamp());
      this.log = `三机得了${getSpirit(egg.spiritId).name}。`;
      this.persistAccount(account);
    } catch {
      return;
    }
  }

  pickOmen(id: string): void {
    const slice = this.slice;
    if (!slice) {
      return;
    }
    // omen 选项以序号驱动；payload.id 允许是数字字符串
    const index = Number.parseInt(id, 10);
    if (Number.isFinite(index)) {
      slice.pickOmen(index);
      this.afterAdvance();
    }
  }

  skipOmen(): void {
    const slice = this.slice;
    if (slice && slice.phase === "omen") {
      slice.dismissOmen();
      this.log = "没有理会。";
    }
  }

  private openOmenFromCommand(): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "boon" || slice.run.mode === "endless") {
      return;
    }
    const rows = listOmens();
    if (rows.length === 0) {
      return;
    }
    const rng = new RngStream(`${slice.run.seed}-omen-${slice.run.wave}`);
    const picked = rows[rng.int(rows.length)];
    if (!picked) {
      return;
    }
    slice.openOmen(picked.id);
    this.log = slice.omen?.body ?? "遇到奇遇。";
  }

  enterNode(id: string): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "map" || !id) {
      return;
    }
    slice.pickRealm(id);
    this.afterAdvance();
  }

  /** 原地歇脚：不换境域，按当前境域开下一波。空命令会让玩家以为卡死。 */
  restHere(): void {
    const slice = this.slice;
    if (!slice || slice.phase !== "map") {
      return;
    }
    slice.pickRealm(slice.run.realmId);
    this.log = "原地歇脚，继续赶路。";
    this.afterAdvance();
  }

  private strikeLine(
    artId: string,
    foeName: string,
    foeAffinities: readonly Affinity[],
    foeHpBefore: number,
    allyHpBefore: number,
  ): string {
    let artName = "这一式";
    let artAffinity: Affinity = "flame";
    try {
      const row = getArt(artId);
      artName = row.name;
      artAffinity = row.affinity;
    } catch {
      // 表里没有的术式仍报掉血。
    }
    const foeHp = this.battle ? this.battle.foe.hp : 0;
    const allyHp = this.battle ? this.battle.active.hp : allyHpBefore;
    return formatStrike({
      artName,
      artAffinity,
      foeAffinities,
      foeName,
      dealt: Math.max(0, foeHpBefore - foeHp),
      foeDown: foeHp <= 0,
      taken: Math.max(0, allyHpBefore - allyHp),
    });
  }

  /** 开战一句：对手的灵性，以及手上哪一式克制。 */
  private noteEncounter(prefix: string): void {
    const battle = this.battle;
    if (!battle) {
      this.log = prefix;
      return;
    }
    const arts = battle.active.artIds.flatMap((id) => {
      try {
        const row = getArt(id);
        return [{ name: row.name, affinity: row.affinity }];
      } catch {
        return [];
      }
    });
    this.log = formatEncounterHint({
      prefix,
      foeName: battle.foe.name,
      foeAffinities: battle.foe.affinities,
      arts,
    });
  }

  /** 奖励/机缘结束后，若回到 battle 相位就开下一场。 */
  private afterAdvance(): void {
    const slice = this.requireSlice();
    if (slice.phase === "battle") {
      slice.beginWave();
      this.battle = openBattle(slice);
      this.noteEncounter("新的一波。");
      this.persistRun();
    }
    this.syncPhase();
  }

  private syncPhase(): void {
    // 战斗结束进入 catch 时，UI 可先走 catch 弹层；这里只维护 log。
    const slice = this.slice;
    if (!slice) {
      return;
    }
    if (slice.phase === "victory") {
      this.log = "赢下了这一局。";
    } else if (slice.phase === "defeat") {
      this.log = "这一局到此为止。";
    }
  }

  // --- 结局与存档 ---

  commitOutcome(): number {
    const slice = this.requireSlice();
    if (this.committed) {
      return slice.account.revision;
    }
    // 结算写账号：ClassicSlice 在 noteWin/noteLoss 时已更新 account；
    // 这里只负责"只记一次"的幂等标记，并把 revision 推进一次以示已落库。
    slice.account.revision += 1;
    this.committed = true;
    this.commits += 1;
    this.persistOutcome(slice.account);
    return slice.account.revision;
  }

  toLobby(): void {
    // 回厅：丢弃当前 run，保留账号（真实存档写入由宿主在 save() 时落地）。
    // 账号对象可能在局内被替换（如收契记录），所以留下 slice 上的最新一份，供下一局沿用。
    if (this.slice) {
      this.keptAccount = this.slice.account;
    }
    this.slice = null;
    this.battle = null;
    this.forcedWin = null;
    this.committed = false;
    this.pendingArtId = null;
    this.pendingTargetId = null;
    this.pendingSwitchId = null;
    this.pendingSealTier = null;
  }

  /**
   * 自动存档：只在有 store 时写，失败只记 log，不打断游戏（小游戏存储满或被禁用时仍能玩）。
   * 写入是 fire-and-forget；同步的玩法状态不等 IO。
   */
  private persistRun(): void {
    const store = this.store;
    const slice = this.slice;
    if (!store || !slice) {
      return;
    }
    // 先同步编码成快照，避免后台写入时 run 已被下一步改动。
    const snapshot = decodeRun(encodeRun(slice.run));
    void saveRunLocal(store, CURRENT_RUN_SLOT, snapshot).catch(() => {
      this.log = "存档没有写进去，本局仍可继续。";
    });
  }

  private persistAccount(account: AccountProgress): void {
    const store = this.store;
    if (!store) {
      return;
    }
    void saveAccountLocal(store, account).catch(() => {
      this.log = "账号进度没有写进去，下次开局前会再试。";
    });
  }

  /** 局结束：账号落库，当前旅途槽清空（打完的局不能读回再打）。 */
  private persistOutcome(account: AccountProgress): void {
    const store = this.store;
    if (!store) {
      return;
    }
    void saveAccountLocal(store, account)
      .then(() => clearRunLocal(store, CURRENT_RUN_SLOT))
      .catch(() => {
        this.log = "账号进度没有写进去，下次开局前会再试。";
      });
  }

  /** 纯字符串序列化（无 IO），供测试与内存快照。 */
  serialize(): string {
    const slice = this.requireSlice();
    return JSON.stringify({ run: encodeRun(slice.run), account: encodeAccount(slice.account) });
  }

  deserialize(blob: string): void {
    const parsed = JSON.parse(blob) as { run: string; account: string };
    this.slice = ClassicSlice.fromState(decodeRun(parsed.run), decodeAccount(parsed.account));
    this.battle = this.slice.phase === "battle" ? openBattle(this.slice) : null;
    this.committed = false;
    this.commits = 0;
    this.forcedWin = null;
  }

  /** 真实存档：run 写入指定槽，account 单独落库（走 core 的 local-store）。 */
  async save(slot: number): Promise<void> {
    const store = this.requireStore();
    const slice = this.requireSlice();
    await saveRunLocal(store, slot, slice.run);
    await saveAccountLocal(store, slice.account);
  }

  async load(slot: number): Promise<void> {
    const store = this.requireStore();
    const run = await loadRunLocal(store, slot);
    if (!run) {
      throw new Error(`no save in slot ${slot}`);
    }
    const account = (await loadAccountLocal(store)) ?? emptyAccount();
    this.slice = ClassicSlice.fromState(run, account);
    this.battle = this.slice.phase === "battle" ? openBattle(this.slice) : null;
    this.committed = false;
    this.commits = 0;
    this.forcedWin = null;
  }

  /** 读取 5 个槽，供 slots 页真实数据（替代宿主注入）。 */
  async listSlots(): Promise<SlotInfo[]> {
    const store = this.requireStore();
    const out: SlotInfo[] = [];
    for (let slot = 0; slot < 5; slot += 1) {
      const { state, run } = await inspectRunLocal(store, slot);
      out.push({
        slot,
        isEmpty: run === null,
        wave: run?.wave ?? 0,
        mode: run?.mode ?? "",
        corrupt: state === "corrupt",
      });
    }
    return out;
  }

  /** 开机：读回账号（坏档时 local-store 已备份原文，这里回退为空账号）。没有 store 时什么也不做。 */
  async boot(): Promise<void> {
    if (!this.store) {
      return;
    }
    this.keptAccount = (await loadAccountLocal(this.store)) ?? emptyAccount();
  }

  /** 存档页「读档」：槽号非法、空槽或坏档时不动，留在原处。 */
  private async loadSlotFromCommand(arg: string): Promise<void> {
    const slot = Number.parseInt(arg, 10);
    if (!this.store || !Number.isInteger(slot) || slot < 0 || slot > 4) {
      return;
    }
    const run = await loadRunLocal(this.store, slot);
    if (!run) {
      this.log = "这个槽读不出存档。";
      return;
    }
    // 账号以内存里最新的为准（本次开机已读过）；没有时再读一次存储。
    const account = this.slice?.account ?? this.keptAccount ?? (await loadAccountLocal(this.store)) ?? emptyAccount();
    // 与 load() 相同：fromState 不带遭遇，openBattle 会按存档的波数开这一波。
    this.slice = ClassicSlice.fromState(run, account);
    this.battle = openBattle(this.slice);
    this.committed = false;
    this.commits = 0;
    this.forcedWin = null;
    this.log = `读回第 ${run.wave} 波。`;
  }

  private requireStore(): KvStore {
    if (!this.store) {
      throw new Error("no KvStore injected: construct RunController(store) to use save/load");
    }
    return this.store;
  }

  snapshot(): Snapshot {
    const slice = this.requireSlice();
    return { run: slice.run, account: slice.account };
  }

  // --- 只读投影（复用既有 selector） ---

  battleView(): BattleView | null {
    if (!this.battle) {
      return null;
    }
    return selectBattle(
      {
        active: this.battle.active,
        foe: this.battle.foe,
        party: this.battle.party,
        potions: this.battle.potions,
        bagCount: battleBagCount(this.requireSlice().run.bag),
        kind: this.battle.kind,
      } as never,
      this.requireSlice().run as never,
      this.battleLog(),
    );
  }

  /** 战况末尾追加“可换人／可用囊”。与 PreviewApp 同一条规则、同一条去重。 */
  private battleLog(): string {
    const log = this.log;
    const nudge = this.battleNudge();
    return nudge && !log.includes(nudge) ? `${log} ${nudge}`.trim() : log;
  }

  /** 战况尾巴上的建议：手上全受制而后援更能打时提“换人”，血少而有药时提“囊”。 */
  private battleNudge(): string {
    const battle = this.battle;
    if (!battle || battle.waitingFor !== "command") {
      return "";
    }
    const arts = loadTables().arts;
    const affinitiesOf = (artIds: readonly string[]): Affinity[] =>
      artIds
        .map((artId) => arts.find((row) => row.id === artId)?.affinity)
        .filter((affinity): affinity is Affinity => affinity !== undefined);
    const active = battle.active;
    return formatBattleNudge({
      foeAffinities: [...battle.foe.affinities],
      activeArts: affinitiesOf(active.artIds),
      benchArts: battle.party
        .filter((_, index) => index !== battle.activeIndex)
        .filter((member) => member.hp > 0)
        .map((member) => affinitiesOf(member.artIds)),
      hpRatio: active.maxHp > 0 ? active.hp / active.maxHp : 0,
      potions: battle.potions,
    });
  }

  overlaysView(): BattleOverlaysView {
    const battle = this.battle;
    if (!battle) {
      // 战后收契时战斗已结束：镇物库存从 run 上投影，其余列表为空。
      const seals = this.slice?.phase === "catch" ? this.slice.run.seals : [];
      return selectBattleOverlays({
        active: { id: "", name: "", level: 0, hp: 0, maxHp: 0, artIds: [], focusLeft: {} },
        party: [],
        foes: [],
        potions: 0,
        seals,
        activeIndex: 0,
      } as never);
    }
    return selectBattleOverlays({
      active: battle.active,
      party: battle.party,
      foes: battle.foes,
        potions: battle.potions,
        bagItems: this.slice?.run.bag,
        seals: battle.seals,
      activeIndex: battle.activeIndex,
    } as never);
  }

  progressView(kind: "summary" | "shop" | "omen" | "map"): RunProgressView {
    const slice = this.slice;
    if (!slice) {
      return selectRunProgress({ gold: 0, wave: 0 });
    }
    // 商店定价来自真实 stock 表；只列当前波次实际在售的条目。
    const stock = kind === "shop" || kind === "summary" ? stockForWave(slice.run.wave) : [];
    const boons = loadTables().boons;
    const shop = stock.map((item) => {
      const row = boons.find((boon) => boon.id === item.id);
      return {
        id: item.id,
        name: item.name,
        cost: item.cost,
        ...(row ? { hint: formatBoonHint(row.kind, row.value) } : {}),
      };
    });
    const realms = loadTables().realms;
    const nodes = slice.realmChoices.map((realmId) => ({
      id: realmId,
      name: realms.find((row) => row.id === realmId)?.name ?? realmId,
      reachable: true,
    }));
    const offers =
      kind === "summary" && slice.phase === "boon"
        ? slice.boonChoices.map((boon) => ({ id: boon.id, name: boon.name, hint: formatBoonHint(boon.kind, boon.value) }))
        : [];
    const omen = slice.omen;
    const omens =
      kind === "omen" && omen
        ? omen.options.map((option, index) => ({
            id: String(index),
            name: option.label,
          }))
        : [];
    const shopState = slice.shop;
    const rewardHint =
      kind === "summary" && slice.phase === "boon" && slice.boonChoices.length > 0
        ? "点一项带走，下一仗更好打。"
        : "";
    const note = [kind === "summary" ? this.log : "", rewardHint].filter((part) => part.length > 0).join(" ");
    return selectRunProgress({
      gold: slice.run.gold,
      wave: slice.run.wave,
      offers,
      shop,
      nodes,
      omens,
      canOpenOmen: kind === "summary" && slice.phase === "boon" && slice.run.mode !== "endless",
      rerollCost:
        (kind === "summary" || kind === "shop") && slice.phase === "boon" && shopState
          ? rerollCost(
              shopState.wave,
              shopState.rerolls,
              shopState.lock ? shopState.offers.map((row) => row.tier) : undefined,
            )
          : 0,
      ...(note ? { note } : {}),
      ...(kind === "omen" && omen ? { note: `${omen.name}。${omen.body}` } : {}),
    });
  }

  outcomeView(kind: "defeat" | "victory" | "hatch"): OutcomeView {
    const slice = this.slice;
    const won = this.forcedWin ?? (slice ? slice.phase === "victory" : false);
    const account = this.account();
    // 结算页要看得到收获：见 / 收 / 灵糖（灵糖 0 时不出这行），和战况里那一句共用一份拆分。
    const harvest = runHarvestLines({
      seen: account.seenIds.length,
      caught: account.codex.length,
      candy: Object.values(account.candy).reduce((sum, value) => sum + value, 0),
    });
    const details: OutcomeLineView[] = [
      ...(slice ? [{ label: "波", value: String(slice.run.wave) }] : []),
      ...harvest,
    ];
    return selectOutcome({
      won: kind === "victory" ? true : kind === "defeat" ? false : won,
      wave: slice?.run.wave ?? 0,
      gold: slice?.run.gold ?? 0,
      details,
      committed: this.committed,
      hatched: kind === "hatch" ? [{ label: "孵出", value: slice?.run.starterId ?? "" }] : [],
      art: "ready",
    });
  }

  private requireSlice(): ClassicSlice {
    if (!this.slice) {
      throw new Error("run not started");
    }
    return this.slice;
  }
}
