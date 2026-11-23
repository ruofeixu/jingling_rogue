import { describe, expect, it } from "vitest";
import { hashDuel, replayDuel, type DuelCommand, type ReplayLog } from "@jingling/core";

function ladderResult(log: ReplayLog, claimed: DuelCommand[][]): { ok: boolean; hash: string } {
  if (claimed.length !== log.turns.length) {
    return { ok: false, hash: "" };
  }
  for (let i = 0; i < claimed.length; i++) {
    const turn = claimed[i];
    const logged = log.turns[i];
    if (!turn || !logged || JSON.stringify(turn[0]) !== JSON.stringify(logged.a)) {
      return { ok: false, hash: "" };
    }
  }
  const state = replayDuel(log);
  return { ok: true, hash: hashDuel(state) };
}

describe("ai ladder replay", () => {
  it("accepts the original command list and rejects a swapped art", () => {
    const log: ReplayLog = {
      tablesVersion: "0".repeat(16),
      rules: { seasonId: "s0", maxTurns: 4, level: 50 },
      seed: "ladder",
      teams: {
        a: { members: [{ speciesId: "zao_li", level: 50 }] },
        b: { members: [{ speciesId: "jing_zhu", level: 50 }] },
      },
      turns: [
        { a: { type: "art", artId: "cinder_claw" }, b: { type: "art", artId: "pebble_spit" } },
        { a: { type: "art", artId: "cinder_claw" }, b: { type: "art", artId: "pebble_spit" } },
      ],
    };
    const honest = ladderResult(log, log.turns.map((turn) => [turn.a, turn.b]));
    expect(honest.ok).toBe(true);
    expect(honest.hash).toMatch(/^[0-9a-f]{16}$/);
    const tampered = ladderResult(log, [
      [{ type: "art", artId: "cinder_claw" }, { type: "art", artId: "pebble_spit" }],
      [{ type: "forfeit" }, { type: "art", artId: "pebble_spit" }],
    ]);
    expect(tampered.ok).toBe(false);
  });
});
