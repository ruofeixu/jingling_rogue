import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ART_FX, MOTION } from "./tokens.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function read(rel: string): string {
  const path = resolve(REPO, rel);
  expect(existsSync(path), path).toBe(true);
  return readFileSync(path, "utf8");
}

describe("art cast beat (owner playtest 2026-12-09)", () => {
  it("keeps the cast inside the 0.15-0.45s feel window", () => {
    expect(ART_FX.castSeconds).toBeGreaterThanOrEqual(0.15);
    expect(ART_FX.castSeconds).toBeLessThanOrEqual(0.45);
    expect(ART_FX.dashWidth).toBeGreaterThan(0);
    expect(ART_FX.landSize).toBeGreaterThan(0);
    // 减少动效仍然是 150ms 上限。
    expect(MOTION.reducedMaxMs).toBeLessThanOrEqual(150);
  });

  it("flies an affinity-coloured ink dash from ally to foe and only then dispatches", () => {
    const fx = read("assets/scripts/app/ui/ArtFx.ts");
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");

    expect(fx).toContain("export function playArtCast");
    expect(fx).toContain("export function stopArtCast");
    expect(fx).toContain("ART_FX");
    // 没有 shader 素材也照播：纯 Graphics 墨线 + 现有溅墨。
    expect(fx).toContain("Graphics");
    expect(fx).toContain("playInkSplash");
    // 减少动效直接跳过，由调用方立刻下发命令。
    expect(fx).toMatch(/if \(opts\.reduceMotion === true\)[\s\S]{0,120}return null/);
    expect(fx).toContain("onSettle");

    // 战斗页在确认出术时播起手，落定才下发；连点不叠第二道。
    expect(battle).toContain("playArtCast");
    expect(battle).toContain("stopArtCast");
    expect(battle).toMatch(/arts\.pick\.confirm[\s\S]{0,400}playArtCast/);
    expect(battle).toContain("castToken");
    expect(battle).toContain("inkToneForAffinity");
  });

  it("makes the thrown seal bigger and holds the wobble so it reads", () => {
    const seal = read("assets/scripts/app/ui/SealFx.ts");

    // 镇物确实飞向对手（战斗内面板用 foeArt，收契页用列表上缘）。
    expect(seal).toContain("new Vec3(opts.to.x, opts.to.y, 0)");
    expect(seal).toContain("WOBBLE_HOLD");
    expect(seal).toMatch(/WOBBLE_DEGREES\s*=\s*1[4-9]/);
    expect(seal).toMatch(/DEFAULT_SIZE\s*=\s*SPACE\.xl \* 2/);
  });
});

describe("matchup as colour, chart behind ？ (owner playtest 2026-12-09)", () => {
  it("marks art buttons and nameplates with tokens instead of words", () => {
    const button = read("assets/scripts/app/ui/Button.ts");
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");

    expect(button).toContain("MATCH_MARK");
    expect(button).toContain("matchColor");
    expect(battle).toContain("MATCH_MARK");
    expect(battle).toContain("matchColor");
    // 名牌不再画「克木、怕潮」那句 rule。
    expect(battle).not.toContain("plate.rule");
  });

  it("puts a ？ control at the battle top-right that opens the 8x8 chart", () => {
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");
    const layout = read("packages/presentation/src/layout/battle-layout.ts");
    const shell = read("assets/scripts/app/AppShell.ts");

    expect(layout).toContain("help: LayoutBox");
    expect(battle).toContain("layout.help");
    expect(battle).toContain("chart-sheet");
    expect(battle).toContain("mountChartSheet");
    // 相克表数据来自 core 的 type-chart 投影，不在渲染层重算。
    expect(shell).toContain("buildTypeChartModel");
    expect(shell).toContain("selectTypeChart");
  });
});
