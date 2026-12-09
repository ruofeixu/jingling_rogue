/**
 * 八灵性相克表（8×8）的展示模型。负责人 2026-12-09：战斗里要有一个「？」能翻出
 * 一张读得懂的相克表。数值只来自 core 的 `selectTypeChart()`（即 `type-chart.json`），
 * presentation 只决定顺序、格子里写什么、颜色分几档，不重算、不新增第九种灵性。
 */
import type { TypeChartView } from "@jingling/core";
import { matchupOfMod, type Matchup } from "../matchup.ts";

export interface TypeChartCell {
  /** 攻击方中文灵性。 */
  readonly attacker: string;
  /** 防守方中文灵性。 */
  readonly defender: string;
  /** `type-chart.json` 里的原始倍率。 */
  readonly mod: number;
  readonly match: Matchup;
  /** 格子里写什么：2 / ½ / ·。1 倍只留一个点，格子才不吵。 */
  readonly text: string;
}

export interface TypeChartRow {
  readonly label: string;
  readonly cells: readonly TypeChartCell[];
}

export interface TypeChartLegend {
  readonly match: Matchup;
  readonly text: string;
}

export interface TypeChartModel {
  readonly title: string;
  readonly hint: string;
  /** 列头与行头共用的八个中文灵性。 */
  readonly labels: readonly string[];
  readonly rows: readonly TypeChartRow[];
  readonly legend: readonly TypeChartLegend[];
}

/** 倍率 → 格子里的字。 */
export function modText(mod: number): string {
  if (mod >= 2) {
    return "2";
  }
  if (mod > 0 && mod < 1) {
    return "½";
  }
  return "·";
}

export function buildTypeChartModel(view: TypeChartView): TypeChartModel {
  const labels = Array.from(view.labels);
  const rows: TypeChartRow[] = labels.map((attacker, row) => ({
    label: attacker,
    cells: labels.map((defender, column) => {
      const mod = view.cells[row]?.[column] ?? 1;
      return {
        attacker,
        defender,
        mod,
        match: matchupOfMod(mod),
        text: modText(mod),
      };
    }),
  }));
  return Object.freeze({
    title: "灵性相克",
    hint: "竖看攻击方，横看防守方。2 是克制，½ 是受制，· 是平常。",
    labels: Object.freeze(labels),
    rows: Object.freeze(rows),
    legend: Object.freeze([
      { match: "advantage" as Matchup, text: "2 克制" },
      { match: "resist" as Matchup, text: "½ 受制" },
      { match: "neutral" as Matchup, text: "· 平常" },
    ]),
  });
}

/** 取某一格的倍率（测试与调试用）：按中文名或 id 都能查。 */
export function chartMod(model: TypeChartModel, attacker: string, defender: string): number | null {
  const row = model.rows.find((entry) => entry.label === attacker);
  const cell = row?.cells.find((entry) => entry.defender === defender);
  return cell ? cell.mod : null;
}
