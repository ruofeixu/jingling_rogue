/**
 * 战斗子界面（弹层）模型。六个页面共用同一构造路径：
 * 列表 + 单一主行动 + 永远可用的取消。合法性由 selector 给出，presentation 不判断。
 */
import type { ArtDetailView, BattleOverlaysView, OverlayItemView } from "@jingling/core";
import { buildStateModel, type StateId } from "../states.ts";
import type { ScreenActionInput, ScreenModel } from "../screen-model.ts";

export const OVERLAY_ACTIONS = Object.freeze({
  artsPick: "arts.pick",
  switchPick: "switch.pick",
  partyInspect: "party.inspect",
  bagUse: "bag.use",
  targetPick: "target.pick",
  catchThrow: "catch.throw",
  catchSkip: "catch.skip",
  cancel: "overlay.cancel",
});

export type OverlayKind = "arts" | "switch" | "party" | "bag" | "target" | "catch";

interface OverlaySpec {
  readonly screenId: OverlayKind;
  readonly accessibleName: string;
  readonly pickAction: string;
  readonly primaryLabel: string;
  readonly emptyHint: string;
  readonly select: (view: BattleOverlaysView) => readonly OverlayItemView[];
}

const SPECS: Readonly<Record<OverlayKind, OverlaySpec>> = Object.freeze({
  arts: {
    screenId: "arts",
    accessibleName: "术",
    pickAction: OVERLAY_ACTIONS.artsPick,
    primaryLabel: "出术",
    emptyHint: "没有可用的术，先返回换个命令",
    select: (v) => v.arts,
  },
  switch: {
    screenId: "switch",
    accessibleName: "换位",
    pickAction: OVERLAY_ACTIONS.switchPick,
    primaryLabel: "换上",
    emptyHint: "没有可换的伙伴",
    select: (v) => v.switchTargets,
  },
  party: {
    screenId: "party",
    accessibleName: "队伍",
    pickAction: OVERLAY_ACTIONS.partyInspect,
    primaryLabel: "查看",
    emptyHint: "队伍里还没有伙伴",
    select: (v) => v.party,
  },
  bag: {
    screenId: "bag",
    accessibleName: "囊",
    pickAction: OVERLAY_ACTIONS.bagUse,
    primaryLabel: "使用",
    emptyHint: "囊是空的",
    select: (v) => v.bag,
  },
  target: {
    screenId: "target",
    accessibleName: "选目标",
    pickAction: OVERLAY_ACTIONS.targetPick,
    primaryLabel: "确定目标",
    emptyHint: "没有合法目标",
    select: (v) => v.targets,
  },
  catch: {
    screenId: "catch",
    accessibleName: "镇物",
    pickAction: OVERLAY_ACTIONS.catchThrow,
    primaryLabel: "投出",
    emptyHint: "没有可用的镇物",
    select: (v) => v.seals,
  },
});

export interface OverlayModelInput {
  readonly kind: OverlayKind;
  readonly state: StateId;
  readonly view: BattleOverlaysView;
  /** 当前选中项 id；未选中时主行动不可用。 */
  readonly selectedId?: string | null;
  readonly reason?: string;
}

/**
 * 长按术签弹出的详情页。字段全部来自 core 的 `selectArtDetail`（同一份 `arts.json`），
 * presentation 只排版，不另建一张术法表。
 */
export interface ArtDetailSheet {
  readonly id: string;
  readonly title: string;
  readonly affinity: string;
  readonly power: string;
  readonly focus: string;
  readonly effects: string;
  /** 渲染层直接逐行画，顺序就是阅读顺序。 */
  readonly lines: readonly string[];
}

/** 灵力一行：知道剩余时写「剩余/上限」，否则只写上限。 */
function focusText(art: ArtDetailView): string {
  return art.focusLeft === null ? `${art.focus}` : `${art.focusLeft}/${art.focus}`;
}

/** 术签的长按详情。没有详情数据（非术法行或表里没有）时返回 null。 */
export function buildArtDetailSheet(item: OverlayItemView): ArtDetailSheet | null {
  const art = item.art;
  if (!art) {
    return null;
  }
  const power = `威力 ${art.power}`;
  const focus = `灵力 ${focusText(art)}`;
  const affinity = `灵性 ${art.affinity}`;
  return Object.freeze({
    id: art.id,
    title: art.name,
    affinity,
    power,
    focus,
    effects: art.effects,
    lines: Object.freeze([affinity, power, focus, art.effects]),
  });
}

function confirmVerb(kind: OverlayKind, name: string): string {
  if (kind === "arts") {
    return `使出${name}`;
  }
  if (kind === "catch") {
    return `投出${name}`;
  }
  if (kind === "target") {
    return `打${name}`;
  }
  if (kind === "switch") {
    return `换上${name}`;
  }
  if (kind === "bag") {
    return `使用${name}`;
  }
  if (kind === "party") {
    return `换上${name}`;
  }
  return name;
}

/** 打开列表时先选中能用的一项。术法优先选写着「克制」的那式，这样确认钮一进来就能点。 */
export function preferOverlayId(
  items: readonly { id: string; detail: string; lockedReason: string | null }[],
): string | null {
  const open = items.filter((item) => !item.lockedReason);
  const strong = open.find((item) => item.detail.includes("克制"));
  return (strong ?? open[0])?.id ?? null;
}

export function buildOverlayModel(input: OverlayModelInput): ScreenModel {
  const spec = SPECS[input.kind];
  if (!spec) {
    throw new Error(`unknown overlay kind: ${String(input.kind)}`);
  }
  const items = spec.select(input.view);
  const selected = items.find((item) => item.id === input.selectedId) ?? null;

  const rows: ScreenActionInput[] = items.map((item) => ({
    id: `${spec.pickAction}.${item.id}`,
    // 术签只写术名：名字 + 克制/受制 + 伤N + 灵力挤在一格，负责人试玩时读不出来。
    // 相性改成颜色记号（action.mark），细节留给长按详情页。
    label:
      spec.screenId === "arts" || !item.detail ? item.label : `${item.label} ${item.detail}`,
    ...(item.match ? { mark: item.match } : {}),
    ...(item.lockedReason ? { enabled: false, disabledReason: item.lockedReason } : {}),
  }));

  const block =
    items.length === 0
      ? "现在没有可选项"
      : !selected
        ? "先选一项"
        : selected.lockedReason
          ? selected.lockedReason
          : null;

  const confirmLabel =
    selected && !selected.lockedReason
      ? confirmVerb(input.kind, selected.label)
      : spec.primaryLabel;

  return buildStateModel({
    screenId: spec.screenId,
    state: input.state,
    accessibleName: spec.accessibleName,
    reason: input.reason,
    emptyHint: input.state === "empty" ? spec.emptyHint : undefined,
    primaryAction: {
      id: `${spec.pickAction}.confirm`,
      label: confirmLabel,
      ...(block ? { enabled: false, disabledReason: block } : {}),
    },
    // 取消永远可用：即使列表为空也能退出弹层。收契页另有「放过」，战后不收也能继续赶路。
    secondaryActions: [
      ...rows,
      ...(spec.screenId === "catch" ? [{ id: OVERLAY_ACTIONS.catchSkip, label: "放过" }] : []),
      { id: OVERLAY_ACTIONS.cancel, label: "返回" },
    ],
    lines: [`共 ${items.length} 项`, selected ? `选中 ${selected.label}` : "未选中"],
  });
}
