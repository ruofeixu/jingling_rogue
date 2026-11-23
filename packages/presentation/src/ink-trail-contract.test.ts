import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { INK_FX } from "./tokens.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function read(rel: string): string {
  const path = resolve(REPO, rel);
  expect(existsSync(path), path).toBe(true);
  return readFileSync(path, "utf8");
}

describe("hp ink trail on damage (B5d)", () => {
  it("keeps the trail short enough to read as leftover ink", () => {
    expect(INK_FX.trailSeconds).toBeGreaterThanOrEqual(0.15);
    expect(INK_FX.trailSeconds).toBeLessThanOrEqual(0.45);
    expect(INK_FX.trailAlpha).toBeGreaterThan(0);
    expect(INK_FX.trailAlpha).toBeLessThan(INK_FX.splashAlpha);
  });

  it("paints the vacated strip on its own Graphics node and fades it out", () => {
    const bar = read("assets/scripts/app/ui/HpBar.ts");

    expect(bar).toContain("flashTrail");
    expect(bar).toContain("INK_FX.trailSeconds");
    expect(bar).toContain("INK_FX.trailAlpha");
    expect(bar).toContain('new Node("trail")');
    expect(bar).toMatch(/trailNode\.addComponent\(Graphics\)/);
    expect(bar).toContain("UIOpacity");
    expect(bar).toContain("Tween.stopAllByTarget");
  });

  it("plays the trail only when hp drops, and not under reduce-motion", () => {
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");

    expect(battle).toContain("flashTrail");
    expect(battle).toMatch(/ratio < from[\s\S]{0,1200}flashTrail/);
    expect(battle).toMatch(/!reduceMotion[\s\S]{0,200}flashTrail|flashTrail[\s\S]{0,200}reduceMotion/);
  });
});
