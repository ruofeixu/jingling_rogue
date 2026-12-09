import { describe, expect, it } from "vitest";
import { CATCH_FX, catchFxDuration, catchFxPhase } from "./catch-fx.ts";

describe("catch fx", () => {
  it("throws, wobbles, then settles to caught or broke", () => {
    expect(catchFxPhase(0, true)).toBe("throw");
    expect(catchFxPhase(CATCH_FX.throwEnd - 0.01, false)).toBe("throw");
    expect(catchFxPhase(CATCH_FX.throwEnd, true)).toBe("wobble");
    expect(catchFxPhase(CATCH_FX.wobbleEnd, true)).toBe("caught");
    expect(catchFxPhase(CATCH_FX.wobbleEnd, false)).toBe("broke");
    expect(catchFxDuration()).toBe(CATCH_FX.settleEnd);
    expect(catchFxDuration()).toBeGreaterThan(CATCH_FX.wobbleEnd);
  });

  it("settles in about 0.8s so a full run does not wait on every catch", () => {
    expect(CATCH_FX.throwEnd).toBe(0.22);
    expect(CATCH_FX.wobbleEnd).toBe(0.6);
    expect(CATCH_FX.settleEnd).toBe(0.8);
    expect(CATCH_FX.throwEnd).toBeLessThan(CATCH_FX.wobbleEnd);
    // 摇晃至少留 0.3 秒，短到看不出“摇了两下”就白改了。
    expect(CATCH_FX.wobbleEnd - CATCH_FX.throwEnd).toBeGreaterThanOrEqual(0.3);
    expect(CATCH_FX.settleEnd).toBeLessThanOrEqual(1);
    // 落定留一段，不跟摇晃同帧收尾。
    expect(CATCH_FX.settleEnd - CATCH_FX.wobbleEnd).toBeGreaterThanOrEqual(0.15);
  });
});
