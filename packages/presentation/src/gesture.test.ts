import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LONG_PRESS_MS, pressKind } from "./gesture.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function read(rel: string): string {
  const path = resolve(REPO, rel);
  expect(existsSync(path), path).toBe(true);
  return readFileSync(path, "utf8");
}

describe("long-press contract (owner playtest 2026-12-09)", () => {
  it("holds for 400ms and then reads as a hold, not a tap", () => {
    expect(LONG_PRESS_MS).toBe(400);
    expect(pressKind(0)).toBe("tap");
    expect(pressKind(LONG_PRESS_MS - 1)).toBe("tap");
    expect(pressKind(LONG_PRESS_MS)).toBe("hold");
    expect(pressKind(LONG_PRESS_MS * 3)).toBe("hold");
  });

  it("makes the button treat a hold as detail, never as a tap", () => {
    const button = read("assets/scripts/app/ui/Button.ts");

    // 阈值与判定都来自 presentation，渲染层不另写一份毫秒数。
    expect(button).toContain("LONG_PRESS_MS");
    expect(button).toContain("pressKind");
    expect(button).toContain("onHold");
    // 长按松开不能顺手把术放出去。
    expect(button).toMatch(/pressKind\(Date\.now\(\) - pressStart\) === "hold"[\s\S]{0,240}return/);
    expect(button).toContain("holdOpened");
    // 按住时定的计时器在松开/取消/卸载时都要收掉。
    expect(button).toContain("clearTimeout");
  });

  it("wires the hold to the arts panel detail sheet", () => {
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");

    expect(battle).toContain("buildArtDetailSheet");
    expect(battle).toContain("onHold");
    expect(battle).toContain("art-sheet");
  });
});
