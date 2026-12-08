import type { Affinity } from "../tables/types.ts";
import { loadTables } from "../tables/load-tables.ts";
import type { RunController } from "./run-controller.ts";

/** 测试专用。creator-entry 不引用本文件，打包时不会进发货 bundle。 */
export function forceOutcomeForTest(controller: RunController, won: boolean): void {
  (controller as unknown as { forcedWin: boolean | null }).forcedWin = won;
}

/** 测试专用：把相位拨到货摊，用来核对真实定价。 */
export function openShopForTest(controller: RunController): void {
  const slice = (controller as unknown as { slice: { phase: string } | null }).slice;
  if (!slice) {
    throw new Error("run not started");
  }
  slice.phase = "boon";
}

/** 测试专用：把相位拨到境域图，用来核对歇脚会推进。 */
export function openMapForTest(controller: RunController, realms: readonly string[] = ["wilds", "woods"]): void {
  const slice = (
    controller as unknown as { slice: { phase: string; realmChoices: string[] } | null }
  ).slice;
  if (!slice) {
    throw new Error("run not started");
  }
  slice.phase = "map";
  slice.realmChoices = [...realms];
}

interface ShapableBattle {
  foe: { affinities: Affinity[] };
  active: { instanceId: string; artIds: string[]; hp: number; maxHp: number };
  party: { instanceId: string; hp: number; artIds: string[] }[];
  activeIndex: number;
  potions: number;
}

function artOfAffinity(affinity: Affinity): string {
  const row = loadTables().arts.find((art) => art.affinity === affinity);
  if (!row) {
    throw new Error(`no art with affinity ${affinity}`);
  }
  return row.id;
}

/**
 * 测试专用：把活动战斗改成指定形状（敌方灵性、手上术的灵性、后援、血量比、药数），
 * 用来核对战况尾巴上的「换人」/「囊」是不是从发货投影里出。
 */
export function shapeBattleForTest(
  controller: RunController,
  opts: {
    foeAffinity: Affinity;
    activeAffinity: Affinity;
    benchAffinity?: Affinity;
    hpRatio?: number;
    potions?: number;
  },
): void {
  const battle = (controller as unknown as { battle: ShapableBattle | null }).battle;
  if (!battle) {
    throw new Error("no battle");
  }
  battle.foe.affinities = [opts.foeAffinity];
  battle.active.artIds = [artOfAffinity(opts.activeAffinity)];
  battle.activeIndex = 0;
  battle.potions = opts.potions ?? 0;
  battle.active.hp = Math.max(1, Math.round(battle.active.maxHp * (opts.hpRatio ?? 1)));
  battle.party.length = 1;
  if (opts.benchAffinity) {
    battle.party.push({
      instanceId: "bench-test",
      hp: 10,
      artIds: [artOfAffinity(opts.benchAffinity)],
    });
  }
}
