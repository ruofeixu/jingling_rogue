import { describe, expect, it } from "vitest";
import { getSpirit, loadTables } from "../tables/load-tables.ts";
import { draftRound, playArena, tiers } from "./draft.ts";

describe("arena draft", () => {
  it("redraws the same three and keeps them inside the round's tier", () => {
    const once = draftRound("arena", 0);
    const twice = draftRound("arena", 0);
    expect(twice).toEqual(once);
    expect(once.speciesIds).toHaveLength(3);
    const band = new Set(tiers()[0].map((row) => row.id));
    for (const id of once.speciesIds) {
      expect(band.has(id)).toBe(true);
      const spirit = getSpirit(id);
      const offered = once.artChoices[id];
      expect(offered.length).toBeGreaterThan(0);
      expect(offered.length).toBeLessThanOrEqual(3);
      for (const artId of offered) {
        const art = loadTables().arts.find((row) => row.id === artId);
        expect(art?.affinity).toBe(spirit.affinities[0]);
        expect(spirit.artIds).not.toContain(artId);
      }
    }
  });

  it("finishes a local game against the drafted opponent", () => {
    const end = playArena("arena-play");
    expect(["a", "b", "draw"]).toContain(end.result);
  });
});
