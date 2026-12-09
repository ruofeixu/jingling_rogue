import { describe, expect, it } from "vitest";
import { selectBattleOverlays } from "@jingling/core";
import {
  OVERLAY_ACTIONS,
  buildArtDetailSheet,
  buildOverlayModel,
  preferOverlayId,
  type OverlayKind,
} from "./overlays.ts";

const source = {
  active: {
    instanceId: "p0",
    id: "zao_li",
    name: "灶狸",
    level: 5,
    hp: 40,
    maxHp: 48,
    artIds: ["a1", "a2"],
    focusLeft: { a1: 2, a2: 0 },
  },
  party: [
    { instanceId: "p0", id: "zao_li", name: "灶狸", level: 5, hp: 40, maxHp: 48 },
    { instanceId: "p1", id: "jing_zhu", name: "井蛛", level: 4, hp: 0, maxHp: 30 },
    { instanceId: "p2", id: "tao_geng", name: "桃梗", level: 4, hp: 22, maxHp: 28 },
  ],
  foes: [
    { instanceId: "f0", id: "deng_e", name: "灯蛾", level: 1, hp: 12, maxHp: 32 },
    { instanceId: "f1", id: "she_mu", name: "蛇母", level: 2, hp: 0, maxHp: 40 },
  ],
  potions: 1,
  seals: [2, 0, 0, 0, 0],
  activeIndex: 0,
};
const view = selectBattleOverlays(source);
const KINDS: OverlayKind[] = ["arts", "switch", "party", "bag", "target", "catch"];

const empty = selectBattleOverlays({
  ...source,
  active: { ...source.active, artIds: [], focusLeft: {} },
  party: [source.party[0]],
  foes: [],
  potions: 0,
  seals: [],
});

describe("battle overlay selector", () => {
  it("carries the catalog affinity id on real arts", () => {
    const live = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
    });
    expect(live.arts[0]?.affinity).toBe("flame");
    expect(live.arts[0]?.detail).toContain("炎");
  });

  it("says 克制 when the art beats every living foe", () => {
    const live = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
      foes: [{ ...source.foes[0]!, hp: 12, affinities: ["wood"] }],
    });

    expect(live.arts[0]?.detail).toContain("克制");
    expect(live.targets[0]?.detail.startsWith("木 ")).toBe(true);
  });

  it("marks an exhausted art as locked", () => {
    const a2 = view.arts.find((row) => row.id === "a2");

    expect(a2?.lockedReason).toMatch(/用尽/);
  });

  it("excludes the active fighter from switch targets and locks the fainted one", () => {
    expect(view.switchTargets.map((r) => r.id)).toEqual(["p1", "p2"]);
    expect(view.switchTargets.find((r) => r.id === "p1")?.lockedReason).toMatch(/倒下/);
  });

  it("locks the fighter already on the field so 换上 means a real switch", () => {
    expect(view.party.find((row) => row.id === "p0")?.lockedReason).toBe("正在上场");
    expect(view.party.find((row) => row.id === "p2")?.lockedReason).toBeNull();
    const model = buildOverlayModel({ kind: "party", state: "normal", view, selectedId: "p2" });
    expect(model.primaryAction?.label).toBe("换上桃梗");
    expect(model.primaryAction?.enabled).toBe(true);
  });

  it("locks a fainted foe as an illegal target", () => {
    expect(view.targets.find((r) => r.id === "f1")?.lockedReason).toMatch(/合法目标/);
  });

  it("locks seals with no stock", () => {
    expect(view.seals[0].lockedReason).toBeNull();
    expect(view.seals[1].lockedReason).toMatch(/没有/);
  });
});

describe("battle overlay models", () => {
  for (const kind of KINDS) {
    it(`${kind}: builds a normal model with a single primary and an always-available cancel`, () => {
      const model = buildOverlayModel({ kind, state: "normal", view, selectedId: null });

      expect(model.screenId).toBe(kind);
      expect(model.primaryAction).not.toBeNull();
      expect(model.primaryAction?.enabled).toBe(false);
      const cancel = model.secondaryActions.find((a) => a.id === OVERLAY_ACTIONS.cancel);
      expect(cancel?.enabled).toBe(true);
    });

    it(`${kind}: uses empty with a hint when nothing is available`, () => {
      const model = buildOverlayModel({ kind, state: "empty", view: empty, selectedId: null });

      expect(model.state).toBe("empty");
      expect(model.lines.join("")).toMatch(/./);
      const cancel = model.secondaryActions.find((a) => a.id === OVERLAY_ACTIONS.cancel);
      expect(cancel?.enabled).toBe(true);
    });
  }

  it("catch: offers a way to pass on the catch, not only a back button", () => {
    const model = buildOverlayModel({ kind: "catch", state: "normal", view, selectedId: null });
    const skip = model.secondaryActions.find((a) => a.id === OVERLAY_ACTIONS.catchSkip);

    expect(skip?.enabled).toBe(true);
    expect(skip?.label).toBe("放过");
  });

  it("enables the primary action once a legal item is selected", () => {
    const model = buildOverlayModel({ kind: "arts", state: "normal", view, selectedId: "a1" });

    expect(model.primaryAction?.enabled).toBe(true);
  });

  it("keeps the primary action disabled for an illegal selection, with a reason", () => {
    const model = buildOverlayModel({ kind: "target", state: "normal", view, selectedId: "f1" });

    expect(model.primaryAction?.enabled).toBe(false);
    expect(model.primaryAction?.disabledReason).toMatch(/合法目标/);
  });

  it("does not filter illegal rows out of the list", () => {
    const model = buildOverlayModel({ kind: "target", state: "normal", view, selectedId: null });
    const rows = model.secondaryActions.filter((a) => a.id.startsWith(OVERLAY_ACTIONS.targetPick));

    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => !r.enabled)).toHaveLength(1);
  });

  it("is deterministic", () => {
    const input = { kind: "bag" as const, state: "normal" as const, view, selectedId: "potion" };
    expect(buildOverlayModel(input)).toEqual(buildOverlayModel(input));
  });

  it("supports the five canonical states", () => {
    for (const state of ["normal", "loading", "empty", "error", "locked"] as const) {
      const model = buildOverlayModel({
        kind: "arts",
        state,
        view: state === "empty" ? empty : view,
        selectedId: null,
        reason: state === "error" || state === "locked" ? "占位原因" : undefined,
      });
      expect(model.state, state).toBe(state);
    }
  });

  it("rejects an unknown overlay kind", () => {
    // @ts-expect-error 运行时守卫必须存在
    expect(() => buildOverlayModel({ kind: "nope", state: "normal", view })).toThrow(/overlay/);
  });

  it("names the confirm button after the selected art", () => {
    const model = buildOverlayModel({ kind: "arts", state: "normal", view, selectedId: "a1" });
    expect(model.primaryAction?.label).toBe("使出a1");
    expect(model.primaryAction?.enabled).toBe(true);
  });

  it("writes only the art name on the art button, never the detail", () => {
    // 负责人试玩：名字 + 克制/受制 + 伤N + 灵力挤在一格，读不出来。术签只写名字。
    const live = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
      foes: [{ ...source.foes[0]!, hp: 12, affinities: ["wood"] }],
    });
    expect(live.arts[0]?.detail).toContain("克制");

    const model = buildOverlayModel({
      kind: "arts",
      state: "normal",
      view: live,
      selectedId: "cinder_claw",
    });
    const row = model.secondaryActions.find((action) => action.id === `${OVERLAY_ACTIONS.artsPick}.cinder_claw`);

    expect(row?.label).toBe("灶爪");
    expect(row?.label).not.toMatch(/克制|受制|伤|灵力|余|炎/);
    // 相性改成颜色记号：炎打木=克制。
    expect(row?.mark).toBe("advantage");
  });

  it("marks 受制 with a color mark instead of words, and leaves 1x unmarked", () => {
    const weak = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
      foes: [{ ...source.foes[0]!, hp: 12, affinities: ["tide"] }],
    });
    const weakRow = buildOverlayModel({
      kind: "arts",
      state: "normal",
      view: weak,
      selectedId: "cinder_claw",
    }).secondaryActions.find((action) => action.id === `${OVERLAY_ACTIONS.artsPick}.cinder_claw`);
    expect(weakRow?.mark).toBe("resist");

    const even = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
      foes: [{ ...source.foes[0]!, hp: 12, affinities: ["flame"] }],
    });
    const evenRow = buildOverlayModel({
      kind: "arts",
      state: "normal",
      view: even,
      selectedId: "cinder_claw",
    }).secondaryActions.find((action) => action.id === `${OVERLAY_ACTIONS.artsPick}.cinder_claw`);
    // 1 倍不挂记号，按钮上不多一个小符号。
    expect(evenRow?.mark).toBeUndefined();
  });

  it("builds the long-press detail sheet from the shipped art row", () => {
    const live = selectBattleOverlays({
      ...source,
      active: { ...source.active, artIds: ["cinder_claw"], focusLeft: { cinder_claw: 2 } },
    });
    const sheet = buildArtDetailSheet(live.arts[0]!);

    expect(sheet?.title).toBe("灶爪");
    expect(sheet?.affinity).toBe("灵性 炎");
    expect(sheet?.power).toBe("威力 40");
    // 灵力写剩余/上限，都来自 arts.json 的 focus 与场上 focusLeft。
    expect(sheet?.focus).toBe("灵力 2/25");
    expect(sheet?.effects).toContain("伤40");
  });

  it("has no detail sheet for rows that are not arts", () => {
    expect(buildArtDetailSheet(view.party[0]!)).toBeNull();
    expect(buildArtDetailSheet(view.targets[0]!)).toBeNull();
  });

  it("prefers a super-effective art when the list opens", () => {
    expect(
      preferOverlayId([
        { id: "weak", detail: "炎 受制 余 2", lockedReason: null },
        { id: "strong", detail: "炎 克制 余 2", lockedReason: null },
      ]),
    ).toBe("strong");
    expect(
      preferOverlayId([
        { id: "spent", detail: "余 0", lockedReason: "用尽" },
        { id: "open", detail: "余 2", lockedReason: null },
      ]),
    ).toBe("open");
  });
});
