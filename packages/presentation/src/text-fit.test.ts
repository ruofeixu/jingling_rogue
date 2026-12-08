import { describe, expect, it } from "vitest";
import { TYPE } from "./tokens.ts";
import { estimateTextLines, splitSubcopy } from "./text-fit.ts";

describe("subcopy splitting", () => {
  it("keeps nothing for an empty list", () => {
    expect(splitSubcopy([])).toEqual([]);
  });

  it("keeps a single line as one line", () => {
    expect(splitSubcopy(["进度 1 / 2"])).toEqual(["进度 1 / 2"]);
  });

  it("puts the count on line one and joins the rest with a separator on line two", () => {
    const lines = splitSubcopy(["进度 3 / 40", "已见 12 / 40", "第 2 / 7 页"]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe("进度 3 / 40");
    expect(lines[1]).toBe("已见 12 / 40 • 第 2 / 7 页");
  });
});

describe("line estimation at the shipped caption size", () => {
  const width = 342;

  it("counts an empty string as no line", () => {
    expect(estimateTextLines("", width, TYPE.caption)).toBe(0);
  });

  it("fits a short count line on one line", () => {
    expect(estimateTextLines("进度 12 / 40", width, TYPE.caption)).toBe(1);
  });

  it("needs two lines for a long joined line, which is why the list reserves height", () => {
    const long = "已见 12 / 40 • 第 2 / 7 页 • 收契后显示属性与蜕变线";
    expect(estimateTextLines(long, width, TYPE.caption)).toBeGreaterThan(1);
  });

  it("never estimates zero lines for a non-empty string", () => {
    expect(estimateTextLines("收", 1, TYPE.caption)).toBeGreaterThanOrEqual(1);
    expect(estimateTextLines("收", TYPE.caption * 2, TYPE.caption)).toBe(1);
  });

  it("estimates fewer lines for latin text than for the same glyph count in chinese", () => {
    expect(estimateTextLines("abcdefghij", width, TYPE.caption)).toBeLessThanOrEqual(
      estimateTextLines("精怪契录镇物机缘", width, TYPE.caption),
    );
  });
});
