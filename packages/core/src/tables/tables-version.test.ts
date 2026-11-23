import { describe, expect, it } from "vitest";
import { loadTables } from "./load-tables.ts";
import { tablesVersion } from "./tables-version.ts";

describe("tablesVersion", () => {
  it("is stable and changes when a copied table field changes", () => {
    const version = tablesVersion();
    expect(version).toMatch(/^[0-9a-f]{16}$/);
    expect(tablesVersion()).toBe(version);
    const copy = structuredClone(loadTables());
    copy.spirits[0].baseHp += 1;
    expect(tablesVersion(copy)).not.toBe(version);
    expect(tablesVersion()).toBe(version);
  });
});
