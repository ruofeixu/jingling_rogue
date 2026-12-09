import { describe, expect, it } from "vitest";
import { MATCH_MARK, hasMark, matchColor, matchupOfMod } from "./matchup.ts";
import { COLOR } from "./tokens.ts";

describe("matchup marks", () => {
  it("uses a green up-arrow for 克制 and a red down-arrow for 受制", () => {
    expect(MATCH_MARK.advantage).toBe("↑");
    expect(MATCH_MARK.resist).toBe("↓");
    // 平常不画记号，按钮上不多一个小符号。
    expect(MATCH_MARK.neutral).toBe("");
    expect(matchColor("advantage")).toEqual(COLOR.advantage);
    expect(matchColor("resist")).toEqual(COLOR.resist);
    expect(hasMark("advantage")).toBe(true);
    expect(hasMark("resist")).toBe(true);
    expect(hasMark("neutral")).toBe(false);
    expect(hasMark(undefined)).toBe(false);
  });

  it("matches the type chart thresholds (>=2 / <1)", () => {
    expect(matchupOfMod(2)).toBe("advantage");
    expect(matchupOfMod(4)).toBe("advantage");
    expect(matchupOfMod(1)).toBe("neutral");
    expect(matchupOfMod(0.5)).toBe("resist");
    expect(matchupOfMod(0.25)).toBe("resist");
  });

  it("keeps the two mark colours distinct from the primary action colour", () => {
    expect(COLOR.advantage).not.toEqual(COLOR.resist);
    expect(COLOR.advantage).not.toEqual(COLOR.accent);
    expect(COLOR.resist).not.toEqual(COLOR.accent);
  });
});
