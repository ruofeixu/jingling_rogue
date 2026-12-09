import { describe, expect, it } from "vitest";
import { THEME } from "@jingling/core";
import { ART_FX, COLOR, MOTION, RADIUS, SCROLL_FX, SPACE, TYPE, inkToneForAffinity, toHex, toRgba } from "./tokens.ts";
import { CONTRAST_BODY, contrastRatio } from "./a11y.ts";

describe("design tokens", () => {
  it("keeps colors in sync with the shipped ink theme", () => {
    expect(COLOR.paper).toEqual(THEME.paper);
    expect(COLOR.panel).toEqual(THEME.panel);
    expect(COLOR.ink).toEqual(THEME.ink);
    expect(COLOR.accent).toEqual(THEME.accent);
    expect(COLOR.edge).toEqual(THEME.edge);
    expect(COLOR.muted).toEqual(THEME.muted);
    // 克制/受制也是主题色，不是渲染层自己挑的绿和红。
    expect(COLOR.advantage).toEqual(THEME.advantage);
    expect(COLOR.resist).toEqual(THEME.resist);
  });

  it("keeps the 克制/受制 marks readable on paper, panels and slips", () => {
    // 记号是颜色，不是字：必须过 4.5:1，否则色弱玩家看不出。
    for (const [name, token] of [
      ["advantage", COLOR.advantage],
      ["resist", COLOR.resist],
    ] as const) {
      for (const [bgName, bg] of [
        ["paper", COLOR.paper],
        ["panel", COLOR.panel],
        ["slip", COLOR.slip],
      ] as const) {
        expect(contrastRatio(token, bg), `${name} on ${bgName}`).toBeGreaterThanOrEqual(CONTRAST_BODY);
      }
    }
  });

  it("exposes every color as an rgb triple", () => {
    for (const [name, value] of Object.entries(COLOR)) {
      expect(value, name).toHaveLength(3);
      for (const channel of value) {
        expect(channel, `${name} channel`).toBeGreaterThanOrEqual(0);
        expect(channel, `${name} channel`).toBeLessThanOrEqual(255);
      }
    }
  });

  it("renders hex and rgba strings", () => {
    expect(toHex([255, 138, 74])).toBe("#ff8a4a");
    expect(toRgba([255, 138, 74], 0.5)).toBe("rgba(255,138,74,0.5)");
  });

  it("has a monotonic type scale with a body size", () => {
    const sizes = [TYPE.caption, TYPE.body, TYPE.title, TYPE.display];
    for (let i = 1; i < sizes.length; i += 1) {
      expect(sizes[i], `step ${i}`).toBeGreaterThan(sizes[i - 1]);
    }
    // B5b：在 390 宽手机（缩放约 0.52）上正文要 ≥14 px、说明 ≥10 px，所以设计像素正文 ≥27、说明 ≥20。
    // 2026-12-08：说明抬到 28–32 区间下沿，正文跟着抬到 32；两者都要在大屏上仍有层级差。
    expect(TYPE.body).toBeGreaterThanOrEqual(30);
    expect(TYPE.caption).toBeGreaterThanOrEqual(28);
    expect(TYPE.caption).toBeLessThanOrEqual(32);
    expect(TYPE.body - TYPE.caption).toBeGreaterThanOrEqual(2);
    expect(TYPE.lineHeightRatio).toBeGreaterThanOrEqual(1.2);
  });

  it("has a monotonic spacing scale starting at a positive step", () => {
    const steps = [SPACE.xs, SPACE.sm, SPACE.md, SPACE.lg, SPACE.xl];
    expect(steps[0]).toBeGreaterThan(0);
    for (let i = 1; i < steps.length; i += 1) {
      expect(steps[i], `space ${i}`).toBeGreaterThan(steps[i - 1]);
    }
  });

  it("has radius and motion tokens with a reduced-motion cap", () => {
    expect(RADIUS.panel).toBeGreaterThan(0);
    // B5c：水墨界面用小圆角，大圆角像网页表单。
    expect(RADIUS.panel).toBeLessThanOrEqual(8);
    expect(RADIUS.control).toBeLessThanOrEqual(8);
    expect(RADIUS.control).toBeGreaterThan(0);
    expect(MOTION.fast).toBeLessThan(MOTION.normal);
    expect(MOTION.reducedMaxMs).toBe(150);
    expect(MOTION.normal).toBeLessThanOrEqual(400);
  });

  it("picks skill-start ink from the palette by affinity", () => {
    expect(inkToneForAffinity("flame")).toEqual(COLOR.accent);
    expect(inkToneForAffinity("tide")).toEqual(COLOR.muted);
    expect(inkToneForAffinity("wood")).toEqual(COLOR.ink);
    expect(inkToneForAffinity("unknown")).toEqual(COLOR.ink);
    expect(Object.values(COLOR)).toContainEqual(inkToneForAffinity("flame"));
    expect(Object.values(COLOR)).toContainEqual(inkToneForAffinity("tide"));
  });

  it("freezes token groups so renderers cannot mutate them", () => {
    expect(Object.isFrozen(COLOR)).toBe(true);
    expect(Object.isFrozen(TYPE)).toBe(true);
    expect(Object.isFrozen(SPACE)).toBe(true);
    expect(Object.isFrozen(MOTION)).toBe(true);
    expect(Object.isFrozen(SCROLL_FX)).toBe(true);
    expect(Object.isFrozen(ART_FX)).toBe(true);
  });

  it("scrolls the handscroll in 0.45-0.6s instead of the 1.4s full-page wash", () => {
    // 负责人：整页洗墨 1.4 秒太硬，换成横向画卷。
    expect(SCROLL_FX.seconds).toBeGreaterThanOrEqual(0.45);
    expect(SCROLL_FX.seconds).toBeLessThanOrEqual(0.6);
    expect(SCROLL_FX.seamWidth).toBeGreaterThan(0);
    expect(SCROLL_FX.seamAlpha).toBeGreaterThan(0);
    expect(SCROLL_FX.seamAlpha).toBeLessThanOrEqual(255);
    // 洗墨时长仍留在 token 里（保留一次性用法），但换页不再走它。
    expect(MOTION.reducedMaxMs).toBeLessThanOrEqual(150);
  });

  it("gives the art cast beat its own window inside 0.15-0.45s", () => {
    expect(ART_FX.castSeconds).toBeGreaterThanOrEqual(0.15);
    expect(ART_FX.castSeconds).toBeLessThanOrEqual(0.45);
    expect(ART_FX.dashWidth).toBeGreaterThan(0);
    expect(ART_FX.landSize).toBeGreaterThan(0);
  });
});
