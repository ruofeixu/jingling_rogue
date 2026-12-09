import { describe, expect, it } from "vitest";
import { loadTables, selectTypeChart } from "@jingling/core";
import { buildTypeChartModel, chartMod, modText } from "./chart.ts";

describe("8x8 affinity chart (owner playtest 2026-12-09)", () => {
  it("keeps exactly the eight shipped affinities in 炎潮岩木霆霜影光 order", () => {
    const model = buildTypeChartModel(selectTypeChart());

    expect(model.labels).toEqual(["炎", "潮", "岩", "木", "霆", "霜", "影", "光"]);
    // 不加第九种灵性：行数、列数、列头都必须是八。
    expect(model.rows).toHaveLength(8);
    for (const row of model.rows) {
      expect(row.cells).toHaveLength(8);
    }
  });

  it("reads the numbers straight from type-chart.json", () => {
    const model = buildTypeChartModel(selectTypeChart());
    const chart = loadTables().typeChart;

    // 炎 打 木 = 2（克制）、炎 打 潮 = 0.5（受制）。
    expect(chartMod(model, "炎", "木")).toBe(2);
    expect(chartMod(model, "炎", "潮")).toBe(0.5);
    expect(chartMod(model, "炎", "木")).toBe(chart.flame.wood);
    expect(chartMod(model, "炎", "潮")).toBe(chart.flame.tide);
    expect(chartMod(model, "光", "影")).toBe(chart.light.shade);
  });

  it("colours every cell by the same three buckets the buttons use", () => {
    const model = buildTypeChartModel(selectTypeChart());
    const flameRow = model.rows[0]!;

    expect(flameRow.cells[3]?.match).toBe("advantage");
    expect(flameRow.cells[3]?.text).toBe("2");
    expect(flameRow.cells[1]?.match).toBe("resist");
    expect(flameRow.cells[1]?.text).toBe("½");
    expect(flameRow.cells[0]?.match).toBe("neutral");
    expect(flameRow.cells[0]?.text).toBe("·");
  });

  it("writes 2 / ½ / · in cells so the grid stays readable", () => {
    expect(modText(2)).toBe("2");
    expect(modText(0.5)).toBe("½");
    expect(modText(1)).toBe("·");
  });
});
