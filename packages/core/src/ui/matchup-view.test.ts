import { describe, expect, it } from "vitest";
import {
  TYPE_CHART_ORDER,
  selectArtDetail,
  selectBattle,
  selectBattleOverlays,
  selectTypeChart,
} from "./selectors.ts";

const run = { wave: 1, gold: 10, realmId: "town_ruins" };

const battle = {
  active: { id: "zao_li", name: "灶狸", level: 5, hp: 40, maxHp: 48, ailment: null, artIds: ["cinder_claw"], affinities: ["flame"] },
  foe: { id: "deng_e", name: "灯蛾", level: 1, hp: 12, maxHp: 32, ailment: null, affinities: ["wood"] },
  party: [{ hp: 40 }, { hp: 20 }],
  potions: 0,
};

describe("matchup projection (owner playtest 2026-12-09)", () => {
  it("puts the matchup on the plate as a bucket, not as a sentence", () => {
    const view = selectBattle(battle, run);

    // 炎打木=克制；木打炎=受制。名牌只拿这个记号画颜色。
    expect(view.ally.match).toBe("advantage");
    expect(view.foe.match).toBe("resist");
    // 原来的「克木、怕潮」句子还在视图里（兼容旧画法），但名牌不再画它。
    expect(view.ally.rule).toContain("克木");
  });

  it("says neutral when either side has no affinity", () => {
    const view = selectBattle({ ...battle, foe: { ...battle.foe, affinities: undefined } }, run);
    expect(view.ally.match).toBe("neutral");
    expect(view.foe.match).toBe("neutral");
  });

  const overlaySource = {
    active: {
      instanceId: "p0",
      id: "zao_li",
      name: "灶狸",
      level: 5,
      hp: 40,
      maxHp: 48,
      artIds: ["cinder_claw"],
      focusLeft: {} as Record<string, number>,
      affinities: ["flame"],
    },
    party: [{ instanceId: "p0", id: "zao_li", name: "灶狸", level: 5, hp: 40, maxHp: 48 }],
    foes: [{ instanceId: "f0", id: "deng_e", name: "灯蛾", level: 1, hp: 12, maxHp: 32, affinities: ["wood"] }],
    potions: 0,
    seals: [],
    activeIndex: 0,
  };

  it("marks an art row and keeps the detail data on it", () => {
    const view = selectBattleOverlays(overlaySource);
    const row = view.arts[0]!;

    expect(row.label).toBe("灶爪");
    expect(row.match).toBe("advantage");
    expect(row.focusLeft).toBeUndefined();
    expect(row.art?.power).toBe(40);
    expect(row.art?.focus).toBe(25);
    expect(row.art?.effects).toContain("伤40");
  });

  it("leaves the mark off when two living foes disagree", () => {
    const view = selectBattleOverlays({
      ...overlaySource,
      foes: [
        { instanceId: "f0", id: "deng_e", name: "灯蛾", level: 1, hp: 12, maxHp: 32, affinities: ["wood"] },
        { instanceId: "f1", id: "she_mu", name: "蛇母", level: 1, hp: 12, maxHp: 32, affinities: ["tide"] },
      ],
    });

    expect(view.arts[0]?.detail).toContain("看目标");
    expect(view.arts[0]?.match).toBeUndefined();
  });

  it("returns a null detail for an art id the table does not have", () => {
    expect(selectArtDetail("not_a_real_art")).toBeNull();
  });

  it("projects the 8x8 chart from type-chart.json without adding a ninth type", () => {
    const view = selectTypeChart();

    expect(view.affinityIds).toEqual([...TYPE_CHART_ORDER]);
    expect(view.labels).toEqual(["炎", "潮", "岩", "木", "霆", "霜", "影", "光"]);
    expect(view.cells).toHaveLength(8);
    expect(view.cells[0]?.[3]).toBe(2);
    expect(view.cells[0]?.[1]).toBe(0.5);
    expect(Object.isFrozen(view)).toBe(true);
  });
});
