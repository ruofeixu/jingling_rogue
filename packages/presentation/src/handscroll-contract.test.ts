import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { INK_FX, MOTION, SCROLL_FX } from "./tokens.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function read(rel: string): string {
  const path = resolve(REPO, rel);
  expect(existsSync(path), path).toBe(true);
  return readFileSync(path, "utf8");
}

function listTs(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      out.push(...listTs(path));
    } else if (name.endsWith(".ts")) {
      out.push(path);
    }
  }
  return out;
}

describe("handscroll page transition (owner playtest 2026-12-09)", () => {
  it("keeps the slide inside the 0.45-0.6s band and the reduced-motion cap", () => {
    // 负责人：整页 1.4 秒洗墨太硬，换成横向画卷；带是 0.45–0.6 秒。
    expect(SCROLL_FX.seconds).toBeGreaterThanOrEqual(0.45);
    expect(SCROLL_FX.seconds).toBeLessThanOrEqual(0.6);
    // 减少动效下交叉淡入不超过 150ms。
    expect(MOTION.reducedMaxMs).toBeLessThanOrEqual(150);
    expect(SCROLL_FX.seamWidth).toBeGreaterThan(0);
  });

  it("slides the old page out while the new one slides in, on one tween", () => {
    const fx = read("assets/scripts/app/ui/InkScroll.ts");

    expect(fx).toContain("SCROLL_FX");
    expect(fx).toContain("export function playHandscroll");
    expect(fx).toContain("export function handscrollSeconds");
    expect(fx).toContain("outgoing");
    expect(fx).toContain("incoming");
    expect(fx).toContain("reduceMotion");
    // 卸载/重挂时先把 tween 停掉，别让换页回调在旧页销毁后再跑。
    expect(fx).toContain("NODE_DESTROYED");
    expect(fx).toContain("Tween.stopAllByTarget");
    // 接缝墨边是 Graphics 画的窄带，不是新的全屏流体 shader。
    expect(fx).toContain("Graphics");
    expect(fx).not.toContain(".effect");
    // 时长不写死在渲染层：只读 token（注释里可以写规格带，代码里不许出现这些数字）。
    const code = fx.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/\b0\.(45|5|52|6)\b/);
  });

  it("makes the handscroll the page transition and stops washing every route", () => {
    const shell = read("assets/scripts/app/AppShell.ts");

    expect(shell).toContain("playHandscroll");
    expect(shell).toContain("settleHandscroll");
    // 旧的整页洗墨不再是换页默认：壳层里不再出现 playInkWash / inkWash。
    expect(shell).not.toContain("playInkWash");
    expect(shell).not.toContain("inkWash");
    // 同页刷新、改窗口重排不播；战斗与它的弹层之间来回也不播。
    expect(shell).toContain("lastMountedRoute");
    expect(shell).not.toMatch(/screenId !== this\.routeId/);
    expect(shell).toMatch(/BATTLE_BG\.has\(prev\)\s*&&\s*BATTLE_BG\.has\(screenId\)/);
    // 两套渲染器：旧页留在旧池里继续画，滑完才卸载。
    expect(shell).toContain("PageRenderers");
    expect(shell).toContain("activePage");
  });

  it("leaves the one-off wash available but unreferenced by the app scripts", () => {
    // 洗墨 shader 与 token 保留（一次性用法），但没有任何页面再拿它当转场。
    expect(INK_FX.washSeconds).toBeGreaterThanOrEqual(1.0);
    const users = listTs(resolve(REPO, "assets/scripts/app"))
      .filter((file) => !file.endsWith("InkWash.ts"))
      .filter((file) => readFileSync(file, "utf8").includes("playInkWash"));
    expect(users).toEqual([]);
    // 白图仍然由 InkWash 提供，溅墨靠它渲染。
    expect(read("assets/scripts/app/ui/InkWash.ts")).toContain("export function getWhiteFrame");
  });
});
