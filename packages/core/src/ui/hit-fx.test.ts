import { describe, expect, it } from "vitest";
import { HIT_FX, hitFxDuration } from "./hit-fx.ts";

describe("hit fx", () => {
  it("keeps flash and lunge in the short perceptible band", () => {
    expect(HIT_FX.flashDim).toBe(0.08);
    expect(HIT_FX.flashEnd).toBe(0.26);
    expect(HIT_FX.lungeOut).toBe(0.12);
    expect(HIT_FX.lungeBack).toBe(0.16);
    expect(HIT_FX.shakeStep).toBe(0.05);
    expect(HIT_FX.squash).toBe(0.12);
    expect(HIT_FX.collapse).toBe(0.32);
    expect(hitFxDuration()).toBe(HIT_FX.flashEnd);
    expect(HIT_FX.flashDim).toBeLessThan(HIT_FX.flashEnd);
    expect(HIT_FX.flashEnd).toBeGreaterThanOrEqual(0.15);
    expect(HIT_FX.flashEnd).toBeLessThanOrEqual(0.45);
    expect(HIT_FX.lungeOut + HIT_FX.lungeBack).toBeGreaterThanOrEqual(0.15);
    expect(HIT_FX.lungeOut + HIT_FX.lungeBack).toBeLessThanOrEqual(0.45);
  });

  it("keeps the defender wobble inside the lunge it answers", () => {
    const defender = HIT_FX.shakeStep * 2 + HIT_FX.squash;
    expect(defender).toBeGreaterThanOrEqual(0.15);
    expect(defender).toBeLessThanOrEqual(HIT_FX.lungeOut + HIT_FX.lungeBack);
  });

  it("collapses longer than a hit rebound, still inside the feel band", () => {
    // 倒下要比挨打那一下慢：0.12 秒倒下读成眨眼，0.32 秒才看得出“收了”。
    expect(HIT_FX.collapse).toBeGreaterThan(HIT_FX.squash);
    expect(HIT_FX.collapse).toBeGreaterThanOrEqual(0.15);
    expect(HIT_FX.collapse).toBeLessThanOrEqual(0.45);
  });
});
