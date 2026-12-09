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

describe("ink splash on hit (B5d)", () => {
  it("keeps the splash short enough to read as hit feedback", () => {
    expect(INK_FX.splashSeconds).toBeGreaterThanOrEqual(0.6);
    expect(INK_FX.splashSeconds).toBeLessThanOrEqual(1.0);
    expect(INK_FX.splashAlpha).toBeGreaterThan(0);
    expect(INK_FX.splashAlpha).toBeLessThanOrEqual(1);
  });

  it("ships a splash effect driven by progress and seed uniforms", () => {
    const effect = read("assets/ui-art/effects/ink-splash.effect");

    expect(effect).toContain("CCEffect");
    expect(effect).toContain("inkParams");
    expect(effect).toContain("inkColor");
    expect(effect).toContain("blendSrc: src_alpha");
    // 噪声层数有上限，给以后调性能留余地。
    expect(effect).toMatch(/i\s*<\s*[1-4]\s*;/);
  });

  it("loads the splash effect from ui-art and preloads it with the bundle", () => {
    const skin = read("assets/scripts/app/ui/UiSkin.ts");

    expect(skin).toContain("effects/ink-splash");
    expect(skin).toContain("getInkSplashMaterial");
    expect(skin).toMatch(/this\.bundle = bundle;[\s\S]{0,400}this\.requestSplashEffect\(\)/);
  });

  it("plays only when hp drops, tinted from tokens, with a missing-asset fallback", () => {
    const fx = read("assets/scripts/app/ui/InkSplash.ts");
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");

    expect(fx).toContain("getInkSplashMaterial");
    expect(fx).toMatch(/if \(!material\)/);
    expect(fx).toContain("INK_FX");
    expect(/new Color\(\s*\d+\s*,\s*\d+\s*,\s*\d+/.test(fx)).toBe(false);
    // 只在掉血分支里播，且「减少动效」下不播。
    expect(battle).toContain("playInkSplash");
    expect(battle).toMatch(/ratio < from[\s\S]{0,1200}playInkSplash/);
    expect(battle).toMatch(/!reduceMotion[\s\S]{0,200}playInkSplash|playInkSplash[\s\S]{0,200}reduceMotion/);
  });

  it("destroys the splash material and stops the tween if the node dies early", () => {
    const fx = read("assets/scripts/app/ui/InkSplash.ts");
    expect(fx).toMatch(/material\.destroy\(/);
    expect(fx).toContain("Tween.stopAllByTarget");
    expect(fx).toContain("NODE_DESTROYED");
  });
});

describe("ink dot on button tap (B5d)", () => {
  it("keeps the tap dot smaller and shorter than a hit splash", () => {
    expect(INK_FX.dotSize).toBeGreaterThanOrEqual(32);
    expect(INK_FX.dotSize).toBeLessThanOrEqual(80);
    expect(INK_FX.dotSeconds).toBeGreaterThanOrEqual(0.15);
    expect(INK_FX.dotSeconds).toBeLessThanOrEqual(0.45);
    expect(INK_FX.dotAlpha).toBeGreaterThan(0);
    expect(INK_FX.dotAlpha).toBeLessThan(INK_FX.splashAlpha);
  });

  it("plays a splash at the tap point and skips it when reduce-motion is on", () => {
    const button = read("assets/scripts/app/ui/Button.ts");
    const shell = read("assets/scripts/app/AppShell.ts");
    const fx = read("assets/scripts/app/ui/InkSplash.ts");

    expect(button).toContain("playInkSplash");
    expect(button).toContain("INK_FX.dotSize");
    expect(button).toContain("INK_FX.dotSeconds");
    expect(button).toMatch(/TOUCH_END[\s\S]{0,1200}playInkSplash/);
    expect(button).toContain("inkFxReduceMotion");
    expect(fx).toContain("export function setInkFxReduceMotion");
    expect(fx).toContain("export function inkFxReduceMotion");
    expect(shell).toContain("setInkFxReduceMotion");
  });

  it("does not steal taps from the button underneath", () => {
    const fx = read("assets/scripts/app/ui/InkSplash.ts");
    expect(fx).toMatch(/hitTest\s*=/);
  });

  it("still fires onTap if the touch event has no UI location", () => {
    const button = read("assets/scripts/app/ui/Button.ts");
    expect(button).toMatch(/getUILocation\?\.|typeof[\s\S]{0,60}getUILocation/);
    expect(button).toMatch(/playInkSplash[\s\S]{0,400}onTap\?\.\(\)/);
  });
});

describe("live splash cap (B5d)", () => {
  it("keeps at most three live splash nodes and destroys the oldest", () => {
    expect(INK_FX.maxLive).toBe(3);
    const fx = read("assets/scripts/app/ui/InkSplash.ts");
    expect(fx).toContain("INK_FX.maxLive");
    expect(fx).toMatch(/live\.length\s*>\s*INK_FX\.maxLive/);
    expect(fx).toMatch(/shift\(\)[\s\S]{0,240}destroy\(/);
  });
});

describe("skill-start ink (B5d)", () => {
  it("casts affinity-coloured ink from the ally when confirming an art", () => {
    // 2026-12-09：起手不再只是原地一团墨，改成一道灵性色墨线飞向对手（ArtFx）。
    const battle = read("assets/scripts/app/screens/BattleScreen.ts");
    const fx = read("assets/scripts/app/ui/ArtFx.ts");
    const shell = read("assets/scripts/app/AppShell.ts");

    expect(battle).toContain("inkToneForAffinity");
    expect(battle).toContain("panel.affinity");
    expect(battle).toMatch(/arts\.pick\.confirm[\s\S]{0,800}playArtCast/);
    expect(battle).toMatch(/inkToneForAffinity[\s\S]{0,400}reduceMotion|reduceMotion[\s\S]{0,400}inkToneForAffinity/);
    // 墨线自身仍用现有的溅墨组件，不引新 shader、不加新帧。
    expect(fx).toContain("playInkSplash");
    expect(fx).toContain("tone");
    expect(shell).toMatch(/affinity:\s*[\s\S]{0,200}overlaySelectedId|panelView\.arts/);
  });
});
