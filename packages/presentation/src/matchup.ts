/**
 * 相性记号。负责人 2026-12-09 反馈：术签上「克制 / 受制」四个字和名字挤在一起，
 * 改成颜色 + 箭头——绿 ↑ 克制、红 ↓ 受制、平常不画。阈值与 core 的 `formatMatchWord` 一致，
 * 数据仍只来自 `type-chart.json`。
 */
import { COLOR, type Rgb } from "./tokens.ts";

export type Matchup = "advantage" | "resist" | "neutral";

/** 按钮、名牌上用的记号字形。平常给空串，调用方据此决定要不要画。 */
export const MATCH_MARK: Readonly<Record<Matchup, string>> = Object.freeze({
  advantage: "↑",
  resist: "↓",
  neutral: "",
});

/** 记号颜色。平常返回淡墨，但字形是空串，实际画不出来。 */
export function matchColor(match: Matchup): Rgb {
  if (match === "advantage") {
    return COLOR.advantage;
  }
  if (match === "resist") {
    return COLOR.resist;
  }
  return COLOR.muted;
}

/** 倍率 → 三档。≥2 克制、0<mod<1 受制，其余平常。 */
export function matchupOfMod(mod: number): Matchup {
  if (mod >= 2) {
    return "advantage";
  }
  if (mod > 0 && mod < 1) {
    return "resist";
  }
  return "neutral";
}

/** 是否要画记号。平常不画，免得每颗按钮都挂一个小符号。 */
export function hasMark(match: Matchup | undefined): match is "advantage" | "resist" {
  return match === "advantage" || match === "resist";
}
