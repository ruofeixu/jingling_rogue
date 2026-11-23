import { describe, expect, it } from "vitest";
import { emptyAccount, createRun } from "../run/run-session.ts";
import { decodeAccount, encodeAccount } from "../save/codec.ts";
import { enshrine, entryFromRun, ROSTER_CAP } from "./roster.ts";

function row(speciesId: string, level = 8) {
  return {
    speciesId,
    level,
    artIds: [] as string[],
    charms: [] as string[],
    temper: "plain",
    bone: 0,
    sourceRunSeed: "seed",
    enshrinedAt: "2026-11-22T00:00:00Z",
  };
}

describe("roster", () => {
  it("stores one entry, replaces the same species, and rejects a 31st species", () => {
    const account = emptyAccount();
    const first = enshrine(account, row("zao_li", 8));
    expect(account.roster).toHaveLength(1);
    expect(first.seasonId).toBe("s0");
    enshrine(account, row("zao_li", 20));
    expect(account.roster).toHaveLength(1);
    expect(account.roster[0].level).toBe(20);
    for (let i = 0; i < ROSTER_CAP - 1; i++) {
      enshrine(account, row(`sp_${i}`));
    }
    expect(account.roster).toHaveLength(ROSTER_CAP);
    expect(() => enshrine(account, row("overflow"))).toThrow(/full/);
  });

  it("reads a v1 account without a roster as empty", () => {
    const raw = JSON.stringify({
      v: 1,
      revision: 1,
      codex: ["zao_li"],
      unlockedStarters: ["zao_li"],
    });
    const loaded = decodeAccount(raw);
    expect(loaded.roster).toEqual([]);
    expect(loaded.cosmetics).toEqual({ skins: [], titles: [] });
    const again = decodeAccount(encodeAccount(loaded));
    expect(again.roster).toEqual([]);
  });

  it("copies the lead from a run", () => {
    const run = createRun({ seed: "enshrine", starterId: "zao_li" });
    run.partyLevels = [12];
    run.partyTempers = ["fierce"];
    const entry = entryFromRun(run, 0, "2026-11-22T00:00:00Z");
    expect(entry.speciesId).toBe("zao_li");
    expect(entry.level).toBe(12);
    expect(entry.temper).toBe("fierce");
  });
});
