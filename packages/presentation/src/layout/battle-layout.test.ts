import { describe, expect, it } from "vitest";
import { MIN_HIT_SIZE } from "../a11y.ts";
import { buildResponsiveFrame } from "../responsive.ts";
import { buildViewport } from "../viewport.ts";
import { battleLayout } from "./battle-layout.ts";
import { inside, overlaps, type LayoutBox } from "./box.ts";

const SIZES = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 750, height: 1334 },
  { width: 640, height: 1136 },
  { width: 1334, height: 750 },
];

function boxes(l: ReturnType<typeof battleLayout>): LayoutBox[] {
  return [l.topBar, l.help, l.foePlate, l.foeArt, l.allyArt, l.allyPlate, l.log, ...l.commands];
}

describe("battle layout", () => {
  for (const size of SIZES) {
    const frame = buildResponsiveFrame(buildViewport(size));
    const l = battleLayout(frame);

    it(`keeps every box inside the content at ${size.width}x${size.height}`, () => {
      for (const b of boxes(l)) expect(inside(b, frame.content.width, frame.content.height)).toBe(true);
    });

    it(`never overlaps two boxes at ${size.width}x${size.height}`, () => {
      const all = boxes(l);
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          expect(overlaps(all[i]!, all[j]!), `${i}-${j}`).toBe(false);
        }
      }
    });

    it(`puts the foe up-right and the ally down-left at ${size.width}x${size.height}`, () => {
      expect(l.foeArt.y).toBeGreaterThan(l.allyArt.y);
      expect(l.foeArt.x).toBeGreaterThan(l.allyArt.x);
    });

    it(`keeps commands tappable at ${size.width}x${size.height}`, () => {
      for (const c of l.commands) {
        expect(c.width).toBeGreaterThanOrEqual(MIN_HIT_SIZE);
        expect(c.height).toBeGreaterThanOrEqual(MIN_HIT_SIZE);
      }
      // 相克表的「？」也要能点。
      expect(l.help.width).toBeGreaterThanOrEqual(MIN_HIT_SIZE);
      expect(l.help.height).toBeGreaterThanOrEqual(MIN_HIT_SIZE);
    });
  }

  it("fills the portrait field: the two portraits together cover most of its height (B5b)", () => {
    const frame = buildResponsiveFrame(buildViewport({ width: 390, height: 844 }));
    const l = battleLayout(frame);
    const fieldH = l.topBar.y - l.topBar.height / 2 - (l.log.y + l.log.height / 2);
    // 立绘和名牌同一行不能重叠，横向最多让出约 58% 给立绘；两张合起来至少占场地高度的 64%（原来 56%）。
    expect(l.foeArt.height + l.allyArt.height).toBeGreaterThanOrEqual(fieldH * 0.64);
  });

  it("puts commands in the bottom 35% of a portrait screen (thumb zone)", () => {
    const frame = buildResponsiveFrame(buildViewport({ width: 750, height: 1334 }));
    const layout = battleLayout(frame);
    const limit = -frame.content.height / 2 + frame.content.height * 0.35;
    for (const command of layout.commands) {
      expect(command.y + command.height / 2).toBeLessThanOrEqual(limit);
    }
  });

  it("keeps the portrait grid at two columns", () => {
    for (const size of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
      const layout = battleLayout(buildResponsiveFrame(buildViewport(size)));
      expect(layout.commandColumns).toBe(2);
    }
  });

  it("puts the arts on a right-hand vertical column in landscape", () => {
    for (const size of [{ width: 1334, height: 750 }, { width: 1280, height: 720 }]) {
      const frame = buildResponsiveFrame(buildViewport(size));
      const layout = battleLayout(frame);
      expect(frame.mode).toBe("landscape");
      expect(layout.commandColumns).toBe(1);
      const label = `${size.width}x${size.height}`;
      // 四颗命令从上往下读：同一列、y 递减，术在最上。
      for (let i = 1; i < layout.commands.length; i += 1) {
        expect(layout.commands[i]!.x, `${label} col ${i}`).toBe(layout.commands[0]!.x);
        expect(layout.commands[i]!.y, `${label} row ${i}`).toBeLessThan(layout.commands[i - 1]!.y);
      }
      // 命令区在右半屏，立绘和战况在左半屏。
      expect(layout.commands[0]!.x).toBeGreaterThan(0);
      for (const art of [layout.foeArt, layout.allyArt]) {
        expect(art.x).toBeLessThan(0);
      }
    }
  });

  it("puts the battle log beside the field in landscape, not above the command grid", () => {
    for (const size of [{ width: 1334, height: 750 }, { width: 1280, height: 720 }]) {
      const frame = buildResponsiveFrame(buildViewport(size));
      const layout = battleLayout(frame);
      const label = `${size.width}x${size.height}`;
      // 战况栏与场地同侧（左列），并在立绘下方，而不是浮在右侧命令网格上方。
      expect(layout.log.x, `${label} log column`).toBeLessThan(0);
      expect(layout.log.y, `${label} log under field`).toBeLessThan(layout.allyArt.y - layout.allyArt.height / 2);
      // 操作行锚在右列顶部：比最上面的命令高，且仍在屏内。
      expect(layout.actionRow.x, `${label} actions column`).toBeGreaterThan(0);
      expect(layout.actionRow.y, `${label} actions above commands`).toBeGreaterThan(layout.commands[0]!.y);
      expect(inside(layout.actionRow, frame.content.width, frame.content.height), `${label} actions inside`).toBe(
        true,
      );
      expect(overlaps(layout.actionRow, layout.commands[0]!), `${label} actions off commands`).toBe(false);
      expect(overlaps(layout.actionRow, layout.items), `${label} actions off items`).toBe(false);
    }
  });
});
