import { AFFINITY_CN } from "./layout.ts";
import { getSpirit, loadTables } from "../tables/load-tables.ts";
import { PORTRAIT_IDS } from "../assets/manifest.ts";
import { affinityMod } from "../combat/damage.ts";
import type { Affinity, ArtEffect, ArtRow } from "../tables/types.ts";

const STATUS_CN: Record<string, string> = {
  burn: "灼",
  poison: "毒",
  toxic: "剧毒",
  paralyze: "麻",
  sleep: "歇",
  freeze: "冰",
};

/** 把战斗异常投影成短中文。对象不能 String()，否则名牌会写成 `[object Object]`。 */
const EGG_TIER_CN: Record<string, string> = {
  fan: "凡",
  shang: "上",
  te: "特",
  epic: "奇",
  jin: "金",
};

/** 卵与孵券档位。禁止把 fan/shang 这种内部 id 画到界面上。 */
export function formatEggTier(tier: string): string {
  return EGG_TIER_CN[tier] ?? tier;
}

export function formatAilment(ailment: unknown): string | null {
  if (ailment == null || ailment === "") {
    return null;
  }
  if (typeof ailment === "string") {
    return STATUS_CN[ailment] ?? ailment;
  }
  if (typeof ailment !== "object") {
    return null;
  }
  const kind = (ailment as { kind?: unknown }).kind;
  if (typeof kind !== "string" || kind.length === 0) {
    return null;
  }
  const label = STATUS_CN[kind] ?? kind;
  if (kind === "toxic") {
    const layers = (ailment as { layers?: unknown }).layers;
    if (typeof layers === "number" && layers > 1) {
      return `${label}×${layers}`;
    }
  }
  return label;
}

const STAT_CN: Record<string, string> = {
  atk: "攻",
  def: "守",
  spd: "迅",
};

export function formatArtHint(effects: ArtEffect[], power: number): string {
  const parts = effects.map((effect) => {
    if (effect.kind === "damage") {
      const hits = effect.hits && effect.hits > 1 ? `×${effect.hits}` : "";
      return `伤${power}${hits}`;
    }
    if (effect.kind === "heal") {
      return `愈${Math.round(effect.ratio * 100)}%`;
    }
    if (effect.kind === "drain") {
      return `汲${Math.round(effect.ratio * 100)}%`;
    }
    if (effect.kind === "status") {
      return `可${STATUS_CN[effect.status] ?? effect.status}`;
    }
    if (effect.kind === "stage") {
      const arrow = effect.delta > 0 ? "↑" : "↓";
      const who = effect.on === "user" ? "己" : "敌";
      return `${who}${STAT_CN[effect.stat] ?? effect.stat}${arrow}`;
    }
    if (effect.kind === "guard") {
      return "守";
    }
    return "护符";
  });
  return parts.join(" • ") || "术";
}

export function formatArtPlay(userName: string, art: ArtRow | null): string {
  if (!art) {
    return `${userName} 竭力一击。无灵力时的挣扎。`;
  }
  return `${userName} 使出 ${art.name}。${AFFINITY_CN[art.affinity as Affinity]} • ${formatArtHint(art.effects, art.power)}`;
}

export function formatSealResult(name: string, caught: boolean, chance: number): string {
  const pct = Math.round(chance * 100);
  return caught ? `${name} 收契成功（${pct}%）` : `${name} 挣脱了（${pct}%）`;
}

export function formatNextHint(kind: string): string {
  if (kind === "arts") {
    return "点术签使出，或点「返回」。";
  }
  if (kind === "switch") {
    return "点名字换上场，或点「返回」。";
  }
  if (kind === "bag") {
    return "点小药回血，或点镇物收契，或点「返回」。";
  }
  if (kind === "catch") {
    return "点「镇物」收契，或点「放过」。";
  }
  if (kind === "target") {
    return "点要打的那只精怪。";
  }
  if (kind === "shop") {
    return "点机缘带走，或再择。";
  }
  if (kind === "map") {
    return "点下一境域。";
  }
  if (kind === "omen") {
    return "点一个选项。";
  }
  return "点「术」出第一张。术签选别的术。";
}

const FOOTER_CN: Record<string, string> = {
  eggs: "点机开卵，或兑孵券。",
  achievements: "点「返回」。",
  stats: "点「返回」。",
  slots: "点槽切换，或「返回」。",
  glossary: "点词条看释义。",
  map: "点下一境域。",
  omen: "点一个选项。",
  summary: "点「返回」继续，或「回厅」。",
  hatch: "点「返回」。",
  settings: "点标签改项，或「返回」。",
};

/** Bottom bar: action hint when the panel already shows the body copy. */
export function formatFooter(screen: string, fallback: string): string {
  return FOOTER_CN[screen] ?? fallback;
}

export function formatMiss(waitingFor?: string): string {
  if (waitingFor === "command") {
    return "点空处无事。请点「术」。";
  }
  if (waitingFor === "switch") {
    return "点空处无事。请点名字换上场。";
  }
  if (waitingFor === "arts") {
    return "点空处无事。请点术签。";
  }
  if (waitingFor === "target") {
    return "点空处无事。请点要打的那只精怪。";
  }
  return "点空处无事。请点高亮的指令。";
}

export function formatSpentArt(name: string): string {
  return `${name} 灵力已尽。换一张，或点「术」竭力一击。`;
}

/** 伤害倍率收成玩家能看懂的三个词。2 倍及以上是克制，低于 1 是受制。 */
export function formatMatchWord(mod: number): "克制" | "受制" | "平常" {
  if (mod >= 2) {
    return "克制";
  }
  if (mod > 0 && mod < 1) {
    return "受制";
  }
  return "平常";
}

const AFFINITY_BY_CN: Record<string, Affinity> = {
  炎: "flame",
  潮: "tide",
  岩: "stone",
  木: "wood",
  霆: "bolt",
  霜: "frost",
  影: "shade",
  光: "light",
};

function resolveAffinity(nameOrId: string): Affinity | null {
  if (nameOrId in AFFINITY_CN) {
    return nameOrId as Affinity;
  }
  return AFFINITY_BY_CN[nameOrId] ?? null;
}

/** 这一灵性打谁疼、怕谁。中文名或表 id 都可以。 */
export function formatAffinityRule(namesOrIds: readonly string[]): string {
  const ids = namesOrIds.map(resolveAffinity).filter((id): id is Affinity => id !== null);
  if (ids.length === 0) {
    return "克制 —";
  }
  const chart = loadTables().typeChart;
  const strong: string[] = [];
  const weak: string[] = [];
  for (const id of ids) {
    for (const defender of Object.keys(chart[id]) as Affinity[]) {
      const mod = chart[id][defender];
      const label = AFFINITY_CN[defender];
      if (mod >= 2 && !strong.includes(label)) {
        strong.push(label);
      }
      if (mod > 0 && mod < 1 && !weak.includes(label)) {
        weak.push(label);
      }
    }
  }
  const parts: string[] = [];
  if (strong.length > 0) {
    parts.push(`克${strong.join("、")}`);
  }
  if (weak.length > 0) {
    parts.push(`怕${weak.join("、")}`);
  }
  return parts.join("，") || "无明显克制";
}

/** 开战第一句：对手属什么，手上哪一式克制。 */
export function formatEncounterHint(opts: {
  prefix: string;
  foeName: string;
  foeAffinities: readonly Affinity[];
  arts: readonly { name: string; affinity: Affinity }[];
}): string {
  const aff = opts.foeAffinities.map((id) => AFFINITY_CN[id]).join("·");
  const who = aff ? `${opts.foeName}属${aff}` : opts.foeName;
  let best: { name: string; mod: number } | null = null;
  if (opts.foeAffinities.length > 0) {
    const chart = loadTables().typeChart;
    for (const art of opts.arts) {
      const mod = affinityMod(art.affinity, [...opts.foeAffinities], chart);
      if (!best || mod > best.mod) {
        best = { name: art.name, mod };
      }
    }
  }
    if (best && best.mod >= 2) {
      return `${opts.prefix}${who}。「${best.name}」克制，点它出招。`;
    }
  if (best && best.mod < 1) {
    return `${opts.prefix}${who}。手上的术受制。`;
  }
  return `${opts.prefix}${who}。点「出招」看克制。`;
}

/** 一击之后的战况：克制与否、掉了多少、有没有倒下。 */
export function formatStrike(opts: {
  artName: string;
  artAffinity: Affinity;
  foeAffinities: readonly Affinity[];
  foeName: string;
  dealt: number;
  foeDown: boolean;
  taken: number;
}): string {
  const word =
    opts.foeAffinities.length > 0
      ? formatMatchWord(affinityMod(opts.artAffinity, [...opts.foeAffinities], loadTables().typeChart))
      : "";
  const head = word && word !== "平常" ? `${opts.artName}${word}` : opts.artName;
  const parts = [head];
  if (opts.foeDown) {
    parts.push(`${opts.foeName}倒下了`);
  } else if (opts.dealt > 0) {
    parts.push(`${opts.foeName}掉${opts.dealt}`);
  }
  if (opts.taken > 0) {
    parts.push(`你掉${opts.taken}`);
  }
  return `${parts.join("，")}。`;
}

export function formatBattleNudge(opts: {
  foeAffinities: Affinity[];
  activeArts: Affinity[];
  benchArts: Affinity[][];
  hpRatio: number;
  potions: number;
}): string {
  const chart = loadTables().typeChart;
  const best = (arts: Affinity[]) =>
    Math.max(0, ...arts.map((art) => affinityMod(art, opts.foeAffinities, chart)));
  const active = best(opts.activeArts);
  const bench = Math.max(0, ...opts.benchArts.map((arts) => best(arts)));
  const parts: string[] = [];
  if (active < 1 && bench > active) {
    parts.push("换人");
  }
  if (opts.hpRatio <= 0.4 && opts.potions > 0) {
    parts.push("囊");
  }
  if (parts.length === 0) {
    return "";
  }
  return `可点「${parts.join("」或「")}」。`;
}

const BOON_KIND_CN: Record<string, string> = {
  atk: "攻",
  def: "守",
  spd: "迅",
  hp: "体",
  catch: "契",
  gold: "金",
  exp: "悟",
  potion: "丹",
  map: "途",
  lure: "诱",
  candy: "糖",
  charm: "佩",
  cleanse: "净",
  ether: "泉",
  evolve: "蜕",
  form: "相",
  formItem: "相器",
  fruit: "果",
  hiddenPact: "隐契",
  mint: "秘",
  passive: "常",
  ppMax: "签容",
  ppUp: "签补",
  revive: "苏",
  sealPack: "镇",
  speciesBoost: "族",
  tm: "术卷",
  typeBoost: "属",
  vitamin: "补",
  voucher: "券",
  warToken: "战符",
};

export function boonKindLabel(kind: string): string {
  return BOON_KIND_CN[kind] ?? "增益";
}

export function formatBoonHint(kind: string, value: number, place: "shop" | "bag" = "shop"): string {
  if (kind === "atk") {
    return `本局全队攻+${value}`;
  }
  if (kind === "def") {
    return `本局全队守+${value}`;
  }
  if (kind === "spd") {
    return `本局全队迅+${value}`;
  }
  if (kind === "hp") {
    return `本局全队体+${value}`;
  }
  if (kind === "catch") {
    return `收契率+${Math.round(value * 100)}%`;
  }
  if (kind === "gold") {
    return `立刻得金${value}`;
  }
  if (kind === "exp") {
    return `经验+${Math.round(value * 100)}%`;
  }
  if (kind === "potion") {
    return `用药次数+1`;
  }
  if (kind === "ether") {
    return place === "bag" ? "回复灵力" : "放进囊中，用药可回复灵力";
  }
  if (kind === "ppUp") {
    return place === "bag" ? "略回灵力" : "放进囊中，用药可略回灵力";
  }
  if (kind === "ppMax") {
    return place === "bag" ? "回满灵力" : "放进囊中，用药可回满灵力";
  }
  if (kind === "cleanse") {
    return place === "bag" ? "解除异常" : "放进囊中，用药可解除异常";
  }
  if (kind === "map") {
    return `打开山河图，可择境域`;
  }
  if (kind === "lure") {
    return `提高双人野遇`;
  }
  if (kind === "revive") {
    return `救回濒死队友`;
  }
  if (kind === "sealPack") {
    return `凡镇+${value}`;
  }
  if (kind === "evolve") {
    return `队内可进化则进化`;
  }
  if (kind === "form") {
    return `战斗中可开对应形态`;
  }
  if (kind === "hiddenPact") {
    return `解锁隐契`;
  }
  return "本局机缘";
}

export function formatBoonTaken(name: string, hint: string): string {
  return `带走${name}。${hint}`;
}

export interface RunHarvestLine {
  readonly label: string;
  readonly value: string;
}

/**
 * 本局收获拆成行：见 / 收 / 灵糖（灵糖 0 时不出这行）/ 新解锁。
 * 结局页的 details 与战况里那一句都用它拼，不再各写一套数字。
 */
export function runHarvestLines(opts: {
  seen: number;
  caught: number;
  candy: number;
  unlocked?: boolean;
}): RunHarvestLine[] {
  const lines: RunHarvestLine[] = [
    { label: "见", value: String(opts.seen) },
    { label: "收", value: String(opts.caught) },
  ];
  if (opts.candy > 0) {
    lines.push({ label: "灵糖", value: String(opts.candy) });
  }
  if (opts.unlocked) {
    lines.push({ label: "", value: "新解锁" });
  }
  return lines;
}

export function formatRunHarvest(opts: {
  seen: number;
  caught: number;
  candy: number;
  unlocked?: boolean;
}): string {
  return runHarvestLines(opts)
    .map((line) => (line.label ? `${line.label} ${line.value}` : line.value))
    .join("  ");
}

export function formatRunSummary(opts: {
  gold: number;
  potions: number;
  seals: number[];
  partyIds: string[];
  boonIds: string[];
}): string {
  const tables = loadTables();
  const names = opts.partyIds.map((id) => {
    try {
      return getSpirit(id).name;
    } catch {
      return id;
    }
  });
  const boons = opts.boonIds.map((id) => {
    const row = tables.boons.find((boon) => boon.id === id);
    if (!row) {
      return id;
    }
    return `${row.name}（${formatBoonHint(row.kind, row.value)}）`;
  });
  const boonText = boons.length > 0 ? boons.join("；") : "尚无机缘";
  return `金 ${opts.gold}  小药 ${opts.potions}  凡镇 ${opts.seals[0] ?? 0}\n队伍 ${names.join("、")}\n机缘 ${boonText}`;
}

export const CODEX_PAGE_SIZE = 16;

export function listCodexSpirits() {
  const all = loadTables().spirits;
  const withArt = all.filter((row) => PORTRAIT_IDS.has(row.id));
  const rest = all.filter((row) => !PORTRAIT_IDS.has(row.id));
  return [...withArt, ...rest];
}

export function formatCodexSheet(id: string): { headline: string; stats: string; pact: string; arts: string; evo: string } {
  const tables = loadTables();
  const spirit = getSpirit(id);
  const pact = tables.pacts.find((row) => row.id === spirit.pactId);
  const realm = tables.realms.find((row) => row.id === spirit.realm);
  const aff = spirit.affinities.map((row) => AFFINITY_CN[row]).join("•");
  const arts = spirit.artIds.map((artId) => tables.arts.find((row) => row.id === artId)?.name ?? artId);
  let evo = "";
  if (spirit.evolveTo) {
    try {
      evo = `可蜕为${getSpirit(spirit.evolveTo).name}。`;
    } catch {
      evo = "";
    }
  }
  return {
    headline: `${spirit.name}  ${aff}  ${realm?.name ?? spirit.realm}`,
    stats: `体${spirit.baseHp}  攻${spirit.baseAtk}  守${spirit.baseDef}  迅${spirit.baseSpd}`,
    pact: `魂契「${pact?.name ?? spirit.pactId}」：${pact?.description ?? ""}`,
    arts: `术 ${arts.join("、")}`,
    evo,
  };
}

export function formatCodexEntry(id: string): string {
  const sheet = formatCodexSheet(id);
  return [sheet.headline, sheet.stats, sheet.pact, sheet.arts, sheet.evo].filter((line) => line.length > 0).join("\n");
}

export function formatCodexLog(id: string): string {
  return formatCodexEntry(id);
}

export const GLOSSARY: { term: string; body: string }[] = [
  { term: "精怪", body: "隙中的生灵。对战、收契、编队的对象。" },
  { term: "契录", body: "精怪名册。大厅可翻全部，点开看数值与魂契；有立绘的看立绘，无立绘的只看剪影。" },
  { term: "灵性", body: "八性相克，术法上会标「克制」或「受制」。炎克木霜、怕潮岩；潮克炎岩、怕木霆；岩克炎霆、怕潮木；木克潮岩、怕炎霜；霆克潮影、怕岩光；霜克木光、怕炎；影克光、怕霆；光克霆影、怕霜。" },
  { term: "术法", body: "战斗中先点「出招」，再点术签使出。每张有灵力次数。克制的那式会标「克制」。" },
  { term: "灵力", body: "这局还能使出该术法的次数，用完会竭力一击。" },
  { term: "镇物", body: "战后收契精怪的器具。成则入契录。" },
  { term: "机缘", body: "坊市三选一的加成，只在本局长征有效。" },
  { term: "佩饰", body: "精怪携带的小物，可在摘要里移佩。" },
  { term: "境域", body: "地图上的下一站，决定会遇到谁。" },
  { term: "卵房", body: "孵卵处。孵券兑卵，步数走完或跳过后可开。" },
  { term: "契印", body: "开局三选一的本局信物，账号解锁后才会出现。" },
  { term: "短征", body: "二十波短途。必须带一枚契印，打完第二十波即结束。" },
  { term: "魂契", body: "精怪自带的特性，影响输出或承伤。" },
  { term: "囊", body: "战斗中点「用药」给当前精怪回血。" },
  { term: "走", body: "点「离开」从野遇逃离。行者战不能走。" },
  { term: "队伍", body: "换一只未倒下的精怪上场。" },
];
