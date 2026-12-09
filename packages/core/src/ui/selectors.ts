/**
 * UI 只读投影层。把 core 快照投影成扁平、深冻结的视图数据，供 presentation 使用。
 * 规则（见 docs/adr/0001-ui-presentation-shell.md）：
 * - 只读纯函数，不修改传入的账号，也不产生新的玩法结论；
 * - 不含颜色、坐标、组件语义；
 * - 派生值一律复用已有 core 函数，不在这里重算规则。
 */
import { listAchievements } from "../run/achievements.ts";
import {
  bestDailyScore,
  codexStatus,
  type AccountProgress,
} from "../run/run-session.ts";
import { SETTINGS_TABS, type SettingsTab } from "../meta/settings.ts";
import { GLOSSARY, boonKindLabel, formatAffinityRule, formatAilment, formatArtHint, formatBoonHint, formatEggTier, formatMatchWord } from "./copy.ts";
import { AFFINITY_CN } from "./layout.ts";
import { getSpirit, loadTables } from "../tables/load-tables.ts";
import { affinityMod } from "../combat/damage.ts";
import type { Affinity } from "../tables/types.ts";
import { currentCost } from "../meta/candy.ts";
import { listRelics, offerRelics, pickStartRelic } from "../meta/relics.ts";

function freeze<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => freeze(item));
    return Object.freeze(value) as T;
  }
  for (const child of Object.values(value as Record<string, unknown>)) {
    freeze(child);
  }
  return Object.freeze(value);
}

export interface SettingsView {
  readonly tabs: readonly SettingsTab[];
  readonly values: Readonly<Record<string, unknown>>;
}

export function selectSettings(account: AccountProgress): SettingsView {
  return freeze({
    tabs: Array.from(SETTINGS_TABS),
    // 深拷贝后再冻，避免把账号上正在用的 settings 对象冻住。
    values: JSON.parse(JSON.stringify(account.settings)) as Record<string, unknown>,
  });
}

export type CodexStatus = "unknown" | "seen" | "caught";

export interface CodexRow {
  readonly id: string;
  readonly name: string;
  readonly status: CodexStatus;
}

export interface CodexListView {
  readonly total: number;
  readonly caught: number;
  readonly seen: number;
  readonly isEmpty: boolean;
  readonly rows: readonly CodexRow[];
}

export function selectCodexList(account: AccountProgress): CodexListView {
  const spirits = loadTables().spirits;
  const rows = spirits.map((row) => {
    const status = codexStatus(account, row.id);
    return { id: row.id, name: status === "unknown" ? "未知" : row.name, status };
  });
  const caught = rows.filter((row) => row.status === "caught").length;
  const seen = rows.filter((row) => row.status !== "unknown").length;
  return freeze({ total: rows.length, caught, seen, isEmpty: caught === 0, rows });
}

export interface CodexEntryView {
  readonly id: string;
  readonly name: string;
  readonly status: CodexStatus;
  readonly affinities: readonly string[];
  readonly evolveTo: string | null;
  readonly lockedReason: string | null;
}

export function selectCodexEntry(account: AccountProgress, spiritId: string): CodexEntryView {
  const row = getSpirit(spiritId);
  const status = codexStatus(account, spiritId);
  if (status === "unknown") {
    return freeze({
      id: spiritId,
      name: "未知",
      status,
      affinities: [] as string[],
      evolveTo: null,
      lockedReason: "尚未见过这只精怪",
    });
  }
  return freeze({
    id: spiritId,
    name: row.name,
    status,
    affinities: Array.from(row.affinities),
    evolveTo: row.evolveTo ?? null,
    lockedReason: null,
  });
}

export interface EggSlotView {
  readonly id: string;
  readonly spiritId: string;
  readonly tier: string;
  readonly steps: number;
}

export interface EggsView {
  readonly slots: readonly EggSlotView[];
  readonly vouchers: Readonly<Record<string, number>>;
  readonly isEmpty: boolean;
}

export function selectEggs(account: AccountProgress): EggsView {
  const slots = account.eggs.map((egg) => ({
    id: egg.id,
    spiritId: egg.spiritId,
    tier: formatEggTier(String(egg.tier)),
    steps: egg.steps,
  }));
  return freeze({
    slots,
    vouchers: { ...account.vouchers },
    isEmpty: slots.length === 0,
  });
}

export interface AchievementRowView {
  readonly id: string;
  readonly name: string;
  readonly hidden: boolean;
  readonly earned: boolean;
}

export interface AchievementsView {
  readonly total: number;
  readonly earned: number;
  readonly rows: readonly AchievementRowView[];
  readonly isEmpty: boolean;
}

export function selectAchievements(account: AccountProgress): AchievementsView {
  const got = new Set(account.achievements);
  const pub = listAchievements({ hidden: false }).map((row) => ({
    id: row.id,
    name: row.name,
    hidden: false,
    earned: got.has(row.id),
  }));
  const hidden = listAchievements({ hidden: true }).map((row) => ({
    id: row.id,
    name: got.has(row.id) ? row.name : "未公开",
    hidden: true,
    earned: got.has(row.id),
  }));
  const rows = [...pub, ...hidden];
  const earned = rows.filter((row) => row.earned).length;
  return freeze({ total: pub.length, earned, rows, isEmpty: earned === 0 });
}

export interface StatsView {
  readonly seen: number;
  readonly caught: number;
  readonly ribbons: number;
  readonly bestDaily: number;
  readonly hasHistory: boolean;
}

export function selectStats(account: AccountProgress, utcDate: string): StatsView {
  const bestDaily = bestDailyScore(account, utcDate);
  return freeze({
    seen: account.seenIds.length,
    caught: account.codex.length,
    ribbons: account.ribbons.length,
    bestDaily,
    hasHistory: account.seenIds.length > 0 || account.codex.length > 0 || bestDaily > 0,
  });
}

export interface SlotSummary {
  readonly slot: number;
  readonly wave: number;
  readonly mode: string;
  /** 槽里有数据但读不出来。 */
  readonly corrupt?: boolean;
}

export interface SlotView {
  readonly slot: number;
  readonly occupied: boolean;
  readonly wave: number | null;
  readonly mode: string | null;
  readonly corrupt: boolean;
}

export interface SlotsView {
  readonly slots: readonly SlotView[];
  readonly isEmpty: boolean;
}

export const SLOT_COUNT = 5;

export function selectSlots(
  _account: AccountProgress,
  saved: readonly SlotSummary[],
): SlotsView {
  const bySlot = new Map(saved.map((row) => [row.slot, row]));
  const slots = Array.from({ length: SLOT_COUNT }, (_, index) => {
    const row = bySlot.get(index);
    const corrupt = row?.corrupt === true;
    return {
      slot: index,
      occupied: Boolean(row) && !corrupt,
      wave: row && !corrupt ? row.wave : null,
      mode: row && !corrupt ? row.mode : null,
      corrupt,
    };
  });
  return freeze({ slots, isEmpty: saved.length === 0 });
}

export interface GlossaryTermView {
  readonly term: string;
  readonly explain: string;
}

export interface GlossaryView {
  readonly terms: readonly GlossaryTermView[];
}

export function selectGlossary(): GlossaryView {
  return freeze({
    terms: GLOSSARY.map((row) => ({ term: row.term, explain: row.body })),
  });
}

/** U5 起始选择：候选、费用、契印。顺序稳定，不产生新的玩法结论。 */
export const DEFAULT_STARTERS = ["zao_li", "jing_zhu", "tao_geng"] as const;

export interface StarterCandidateView {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly affinities: readonly string[];
  readonly lockedReason: string | null;
}

export interface StarterRelicView {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
}

export interface StarterView {
  readonly candidates: readonly StarterCandidateView[];
  readonly relics: readonly StarterRelicView[];
  readonly chosenRelicId: string;
}

export function selectStarter(account: AccountProgress, seed: string): StarterView {
  const ids =
    account.unlockedStarters.length > 0
      ? Array.from(account.unlockedStarters)
      : Array.from(DEFAULT_STARTERS);
  const candidates = ids.map((id) => {
    const row = getSpirit(id);
    return {
      id,
      name: row.name,
      cost: currentCost(id, account),
      // 显示用中文灵性名（炎潮岩木霆霜影光），不把表 id 漏到界面上。
      affinities: row.affinities.map((affinity) => AFFINITY_CN[affinity]),
      lockedReason: null as string | null,
    };
  });
  const relics = offerRelics(account, seed).map((row) => ({
    id: row.id,
    name: row.name,
    kind: String(row.kind),
  }));
  return freeze({
    candidates,
    relics,
    chosenRelicId: pickStartRelic(account, "", seed),
  });
}

/** U6 战斗主界面投影。命令顺序固定，禁用原因由调用方结合 core 状态给出。 */
export interface NameplateView {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly down: boolean;
  readonly ailment: string | null;
  /** 中文灵性，如「炎」。没有就空数组。 */
  readonly affinities: readonly string[];
  /** 克谁、怕谁。没有灵性时为空串。名牌不画这句，改用 match 的颜色记号。 */
  readonly rule: string;
  /** 这只精怪自己的第一灵性对另一只的相性：克制 / 受制 / 平常。名牌只用颜色与箭头表达。 */
  readonly match: MatchupView;
}

/** 相性三档。与 copy.formatMatchWord 同一套阈值（≥2 克制、<1 受制）。 */
export type MatchupView = "advantage" | "resist" | "neutral";

export interface BattleCommandView {
  readonly id: "art" | "party" | "bag" | "flee";
  readonly label: string;
  readonly lockedReason: string | null;
}

/** 战斗界面上展示的已获得物品（遗物和本局机缘）。这里不含颜色和图标，图标由渲染层按 id 取。 */
export interface BattleItemView {
  readonly id: string;
  readonly name: string;
  /** 默认图标上的一个字：类别简称。有了真图标之后不再显示。 */
  readonly tag: string;
  /** 悬浮说明。 */
  readonly hint: string;
  readonly source: "relic" | "boon";
  /** 同一件获得了几次。 */
  readonly count: number;
}

export interface BattleView {
  readonly wave: number;
  readonly gold: number;
  readonly realmId: string;
  readonly ally: NameplateView;
  readonly foe: NameplateView;
  readonly partySize: number;
  readonly commands: readonly BattleCommandView[];
  readonly items: readonly BattleItemView[];
  readonly log: string;
}

interface BattleLike {
  readonly active: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    ailment: unknown;
    artIds: string[];
    affinities?: readonly string[];
  };
  readonly foe: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    ailment: unknown;
    affinities?: readonly string[];
  };
  readonly party: readonly { hp: number }[];
  readonly potions: number;
  /** 囊中可在战斗里用的件数，不含小药。 */
  readonly bagCount?: number;
  /** 对手种类；与训练者交手时不能走。缺省视为野战。 */
  readonly kind?: string;
}

interface RunLike {
  readonly wave: number;
  readonly gold: number;
  readonly realmId: string;
  readonly relicIds?: readonly string[];
  readonly boonIds?: readonly string[];
}

function itemRows(
  ids: readonly string[] | undefined,
  rows: readonly { id: string; name: string; kind: string; value: number }[],
  source: BattleItemView["source"],
): BattleItemView[] {
  // 微信/抖音小游戏的构建会把 [...map] 转译成 [].concat(map)，得到的不是条目列表。
  // 这里不用展开运算符、不迭代 Map，用普通数组和对象，转译后行为一致。
  const order: string[] = [];
  const counts: Record<string, number> = {};
  for (const id of ids ?? []) {
    if (counts[id] === undefined) {
      counts[id] = 0;
      order.push(id);
    }
    counts[id] += 1;
  }
  return order.map((id) => {
    const row = rows.find((candidate) => candidate.id === id);
    return {
      id,
      name: row?.name ?? id,
      tag: row ? boonKindLabel(row.kind) : "?",
      hint: row ? formatBoonHint(row.kind, row.value) : "本局机缘",
      source,
      count: counts[id] as number,
    };
  });
}

function affinityNames(ids: readonly string[] | undefined): string[] {
  if (!ids) {
    return [];
  }
  return ids.filter((id): id is Affinity => id in AFFINITY_CN).map((id) => AFFINITY_CN[id]);
}

function nameplate(
  entity: BattleLike["active"] | BattleLike["foe"],
  match: MatchupView = "neutral",
): NameplateView {
  const affinities = affinityNames(entity.affinities);
  return {
    id: entity.id,
    name: entity.name,
    level: entity.level,
    hp: entity.hp,
    maxHp: entity.maxHp,
    down: entity.hp <= 0,
    ailment: formatAilment(entity.ailment),
    affinities,
    rule: affinities.length > 0 ? formatAffinityRule(affinities) : "",
    match,
  };
}

/** 自己的第一灵性打对手：只读 type-chart，不另立一张表。 */
function matchupOf(
  self: readonly string[] | undefined,
  other: readonly string[] | undefined,
): MatchupView {
  const attacker = self?.[0];
  if (!attacker || !other || other.length === 0) {
    return "neutral";
  }
  const mod = affinityMod(attacker as Affinity, other as Affinity[], loadTables().typeChart);
  if (mod >= 2) {
    return "advantage";
  }
  if (mod > 0 && mod < 1) {
    return "resist";
  }
  return "neutral";
}

export function selectBattle(battle: BattleLike, run: RunLike, log = ""): BattleView {
  const aliveParty = battle.party.filter((member) => member.hp > 0).length;
  const commands: BattleCommandView[] = [
    {
      id: "art",
      label: "出招",
      lockedReason: battle.active.artIds.length > 0 ? null : "没有可用的术",
    },
    {
      id: "party",
      label: "队伍",
      lockedReason: aliveParty > 1 ? null : "没有可换的伙伴",
    },
    {
      id: "bag",
      label: "用药",
      lockedReason: battle.potions > 0 || (battle.bagCount ?? 0) > 0 ? null : "囊里没有东西",
    },
    { id: "flee", label: "离开", lockedReason: battle.kind === "trainer" ? "对手拦着不让走" : null },
  ];

  return freeze({
    wave: run.wave,
    gold: run.gold,
    realmId: run.realmId,
    ally: nameplate(battle.active, matchupOf(battle.active.affinities, battle.foe.affinities)),
    foe: nameplate(battle.foe, matchupOf(battle.foe.affinities, battle.active.affinities)),
    partySize: aliveParty,
    commands,
    items: [
      ...itemRows(run.relicIds, listRelics(), "relic"),
      ...itemRows(run.boonIds, loadTables().boons as never, "boon"),
    ],
    log,
  });
}

/** U7 战斗子界面投影。六类列表与锁定原因一次性给出，renderer 不判合法性。 */
export interface ArtDetailView {
  readonly id: string;
  readonly name: string;
  /** 中文灵性，如「炎」。 */
  readonly affinity: string;
  readonly affinityId: Affinity;
  readonly power: number;
  /** 表里的灵力上限（`arts.json` 的 focus）。 */
  readonly focus: number;
  /** 本场剩余灵力；不知道时为 null。 */
  readonly focusLeft: number | null;
  /** 效果短语，直接复用 `formatArtHint`，不另写一套文案。 */
  readonly effects: string;
}

export interface OverlayItemView {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly lockedReason: string | null;
  /** 术法才有：表里的灵性 id（flame/tide/…），给起手墨色用。 */
  readonly affinity?: string;
  /** 术法才有：对场上活着的对手的相性，按钮只用颜色与箭头，不再写「克制/受制」。 */
  readonly match?: MatchupView;
  /** 术法才有：本场剩余灵力。 */
  readonly focusLeft?: number;
  /** 术法才有：长按详情页的数据，取自同一份 `arts.json`，不另建表。 */
  readonly art?: ArtDetailView;
}

/** 术法详情：名字、灵性、威力、灵力、效果。表里没有这个 id 时返回 null。 */
export function selectArtDetail(artId: string, focusLeft?: number | null): ArtDetailView | null {
  const row = artRow(artId);
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    affinity: AFFINITY_CN[row.affinity],
    affinityId: row.affinity,
    power: row.power,
    focus: row.focus,
    focusLeft: typeof focusLeft === "number" ? focusLeft : null,
    effects: formatArtHint(row.effects, row.power),
  };
}

/** 八灵性相克表的固定顺序：炎、潮、岩、木、霆、霜、影、光。 */
export const TYPE_CHART_ORDER: readonly Affinity[] = [
  "flame",
  "tide",
  "stone",
  "wood",
  "bolt",
  "frost",
  "shade",
  "light",
];

export interface TypeChartView {
  readonly affinityIds: readonly Affinity[];
  readonly labels: readonly string[];
  /** cells[攻][守]，数值就是 `type-chart.json` 里的倍率。 */
  readonly cells: readonly (readonly number[])[];
}

/** 8×8 相克表投影。数值只读 `type-chart.json`，不重算、不改写。 */
export function selectTypeChart(): TypeChartView {
  const chart = loadTables().typeChart;
  return freeze({
    affinityIds: TYPE_CHART_ORDER,
    labels: TYPE_CHART_ORDER.map((id) => AFFINITY_CN[id]),
    cells: TYPE_CHART_ORDER.map((attacker) =>
      TYPE_CHART_ORDER.map((defender) => chart[attacker][defender]),
    ),
  });
}

export interface BattleOverlaysView {
  readonly arts: readonly OverlayItemView[];
  readonly switchTargets: readonly OverlayItemView[];
  readonly party: readonly OverlayItemView[];
  readonly bag: readonly OverlayItemView[];
  readonly targets: readonly OverlayItemView[];
  readonly seals: readonly OverlayItemView[];
}

interface OverlaySourceEntity {
  readonly instanceId?: string;
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly artIds?: readonly string[];
  readonly focusLeft?: Readonly<Record<string, number>>;
  readonly affinities?: readonly string[];
}

interface OverlaySource {
  readonly active: OverlaySourceEntity;
  readonly party: readonly OverlaySourceEntity[];
  readonly foes: readonly OverlaySourceEntity[];
  readonly potions: number;
  readonly bagItems?: Readonly<Record<string, number>>;
  readonly seals: readonly number[];
  readonly activeIndex: number;
}

const SEAL_NAMES = ["凡印", "上印", "特印", "金印", "玄印"] as const;

/** 术法显示名取表；表里没有（如测试夹具的占位 id）时回退到 id，不抛错。 */
function artRow(artId: string) {
  return loadTables().arts.find((row) => row.id === artId);
}

function livingFoeMods(affinity: Affinity, foes: readonly OverlaySourceEntity[]): number[] {
  const living = foes.filter((foe) => foe.hp > 0 && (foe.affinities?.length ?? 0) > 0);
  if (living.length === 0) {
    return [];
  }
  const chart = loadTables().typeChart;
  return living.map((foe) => affinityMod(affinity, foe.affinities as Affinity[], chart));
}

function livingFoeMatch(affinity: Affinity, foes: readonly OverlaySourceEntity[]): string | null {
  const words = livingFoeMods(affinity, foes).map(formatMatchWord);
  if (words.length === 0) {
    return null;
  }
  const same = words.every((word) => word === words[0]);
  return same ? words[0]! : "看目标";
}

/** 对手不止一只且相性不一时不给颜色记号（按钮上只写名字，记号会骗人）。 */
function livingFoeMatchup(affinity: Affinity, foes: readonly OverlaySourceEntity[]): MatchupView {
  const words = livingFoeMods(affinity, foes).map(formatMatchWord);
  if (words.length === 0 || !words.every((word) => word === words[0])) {
    return "neutral";
  }
  if (words[0] === "克制") {
    return "advantage";
  }
  return words[0] === "受制" ? "resist" : "neutral";
}

function unitDetail(entity: OverlaySourceEntity): string {
  const aff = affinityNames(entity.affinities).join("·");
  const head = aff ? `${aff} ` : "";
  return `${head}Lv ${entity.level} ${entity.hp}/${entity.maxHp}`;
}

export function selectBattleOverlays(source: OverlaySource): BattleOverlaysView {
  const arts = (source.active.artIds ?? []).map((artId) => {
    const row = artRow(artId);
    const left = source.active.focusLeft?.[artId];
    const exhausted = typeof left === "number" && left <= 0;
    const tags: string[] = [];
    let match: MatchupView = "neutral";
    if (row?.affinity) {
      tags.push(AFFINITY_CN[row.affinity]);
      const word = livingFoeMatch(row.affinity, source.foes);
      if (word) {
        tags.push(word);
      }
      match = livingFoeMatchup(row.affinity, source.foes);
    }
    if (typeof left === "number") {
      tags.push(`余 ${left}`);
    }
    const art = row ? selectArtDetail(artId, left ?? null) : null;
    return {
      id: artId,
      label: row?.name ?? artId,
      detail: tags.join(" "),
      lockedReason: exhausted ? "这一式已经用尽" : null,
      ...(row?.affinity ? { affinity: row.affinity } : {}),
      ...(match === "neutral" ? {} : { match }),
      ...(typeof left === "number" ? { focusLeft: left } : {}),
      ...(art ? { art } : {}),
    };
  });

  const switchTargets = source.party
    .map((member, index) => ({ member, index }))
    .filter(({ index }) => index !== source.activeIndex)
    .map(({ member, index }) => ({
      id: member.instanceId ?? `${member.id}-${index}`,
      label: member.name,
      detail: unitDetail(member),
      lockedReason: member.hp <= 0 ? "已经倒下" : null,
    }));

  const party = source.party.map((member, index) => ({
    id: member.instanceId ?? `${member.id}-${index}`,
    label: member.name,
    detail: unitDetail(member),
    lockedReason: member.hp <= 0 ? "已经倒下" : index === source.activeIndex ? "正在上场" : null,
  }));

  const bag: OverlayItemView[] = [
    {
      id: "potion",
      label: "小药",
      detail: `x${source.potions}`,
      lockedReason: source.potions > 0 ? null : "囊里没有小药",
    },
  ];
  const boons = loadTables().boons;
  for (const id of ["ether_dew", "cleanse_talisman", "focus_up", "focus_full"] as const) {
    const count = source.bagItems?.[id] ?? 0;
    if (count <= 0) {
      continue;
    }
    const row = boons.find((boon) => boon.id === id);
    bag.push({
      id,
      label: row?.name ?? id,
      detail: `x${count} ${row ? formatBoonHint(row.kind, row.value, "bag") : ""}`.trim(),
      lockedReason: null,
    });
  }

  const targets = source.foes.map((foe, index) => ({
    id: foe.instanceId ?? `${foe.id}-${index}`,
    label: foe.name,
    detail: unitDetail(foe),
    lockedReason: foe.hp <= 0 ? "已经倒下，不是合法目标" : null,
  }));

  const seals = source.seals.map((count, tier) => ({
    id: `seal-${tier}`,
    label: SEAL_NAMES[tier] ?? `印${tier}`,
    detail: `x${count}`,
    lockedReason: count > 0 ? null : "没有这种镇物",
  }));

  return freeze({ arts, switchTargets, party, bag, targets, seals });
}

/** U8 局内推进投影：结算、商店、机缘、地图。 */
export interface ProgressRowView {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly lockedReason: string | null;
}

export interface RewardDeltaView {
  readonly label: string;
  readonly before: number;
  readonly after: number;
}

export interface RunProgressView {
  readonly gold: number;
  readonly wave: number;
  readonly deltas: readonly RewardDeltaView[];
  /** 战后可选机缘（结算页三选一）。 */
  readonly offers: readonly ProgressRowView[];
  readonly shop: readonly ProgressRowView[];
  readonly omens: readonly ProgressRowView[];
  readonly nodes: readonly ProgressRowView[];
  /** 结算页可否点「奇遇」。无尽长夜没有奇遇。 */
  readonly canOpenOmen: boolean;
  /** 奇遇正文等一句话说明。 */
  readonly note?: string;
  /** 再择花费。0 表示这一页不能再择。 */
  readonly rerollCost: number;
}

interface ShopEntrySource {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly soldOut?: boolean;
  readonly hint?: string;
}

interface OfferSource {
  readonly id: string;
  readonly name: string;
  readonly hint: string;
}

interface OmenSource {
  readonly id: string;
  readonly name: string;
  readonly requirement?: string | null;
  readonly available?: boolean;
}

interface MapNodeSource {
  readonly id: string;
  readonly name: string;
  readonly reachable: boolean;
  readonly cleared?: boolean;
}

interface RunProgressSource {
  readonly gold: number;
  readonly wave: number;
  readonly deltas?: readonly RewardDeltaView[];
  readonly offers?: readonly OfferSource[];
  readonly shop?: readonly ShopEntrySource[];
  readonly omens?: readonly OmenSource[];
  readonly nodes?: readonly MapNodeSource[];
  readonly canOpenOmen?: boolean;
  readonly note?: string;
  readonly rerollCost?: number;
}

export function selectRunProgress(source: RunProgressSource): RunProgressView {
  const shop = (source.shop ?? []).map((entry) => {
    const short = entry.cost - source.gold;
    const reason = entry.soldOut
      ? "已经卖光"
      : short > 0
        ? `还差 ${short} 钱`
        : null;
    return {
      id: entry.id,
      label: entry.name,
      detail: entry.hint ? `${entry.cost} 钱 · ${entry.hint}` : `${entry.cost} 钱`,
      lockedReason: reason,
    };
  });

  const offers = (source.offers ?? []).map((offer) => ({
    id: offer.id,
    label: offer.name,
    detail: offer.hint,
    lockedReason: null,
  }));

  const omens = (source.omens ?? []).map((omen) => ({
    id: omen.id,
    label: omen.name,
    detail: omen.requirement ?? "",
    lockedReason: omen.available === false ? (omen.requirement ?? "现在选不了") : null,
  }));

  const nodes = (source.nodes ?? []).map((node) => ({
    id: node.id,
    label: node.name,
    detail: node.cleared ? "已过" : "",
    lockedReason: node.reachable ? null : "从这里走不过去",
  }));

  return freeze({
    gold: source.gold,
    wave: source.wave,
    deltas: source.deltas ?? [],
    offers,
    shop,
    omens,
    nodes,
    canOpenOmen: source.canOpenOmen === true,
    rerollCost: source.rerollCost ?? 0,
    ...(source.note ? { note: source.note } : {}),
  });
}

/** U9 结局与孵化投影。幂等的关键是 committed 由 core 给出，UI 只读。 */
export type OutcomeArtState = "ready" | "loading" | "error";

export interface OutcomeLineView {
  readonly label: string;
  readonly value: string;
}

export interface OutcomeView {
  readonly won: boolean;
  readonly wave: number;
  readonly gold: number;
  /** 本局明细；为空时 UI 走 empty 但仍可理解。 */
  readonly details: readonly OutcomeLineView[];
  /** 结果是否已经记入账号。已提交后提交动作必须禁用。 */
  readonly committed: boolean;
  /** 孵化揭晓内容；与是否跳过动画无关。 */
  readonly hatched: readonly OutcomeLineView[];
  readonly art: OutcomeArtState;
}

interface OutcomeSource {
  readonly won: boolean;
  readonly wave: number;
  readonly gold: number;
  readonly details?: readonly OutcomeLineView[];
  readonly committed?: boolean;
  readonly hatched?: readonly OutcomeLineView[];
  readonly art?: OutcomeArtState;
}

export function selectOutcome(source: OutcomeSource): OutcomeView {
  return freeze({
    won: source.won,
    wave: source.wave,
    gold: source.gold,
    details: source.details ?? [],
    committed: source.committed === true,
    hatched: source.hatched ?? [],
    art: source.art ?? "ready",
  });
}
