import { describe, expect, it } from "vitest";
import { getSpirit } from "../tables/load-tables.ts";
import { autoCommand } from "./duel-ai.ts";
import { stepDuel, startDuelState } from "./duel-reducer.ts";
import { buildPvpSpirit, validateTeam } from "./normalize.ts";
import { freshLog, hashDuel, replayDuel } from "./replay.ts";
import type { DuelCommand, Seat } from "./types.ts";

const art = (artId: string): DuelCommand => ({ type: "art", artId });

describe("pvp duel", () => {
  it("rejects bad teams and copies affinities", () => {
    expect(validateTeam({ members: [] })).toBe("team size");
    expect(validateTeam({ members: [{ speciesId: "nope" }] })).toBe("unknown species");
    expect(validateTeam({ members: [{ speciesId: "zao_li" }, { speciesId: "zao_li" }] })).toBe("duplicate");
    const unit = buildPvpSpirit({ speciesId: "zao_li", level: 50 }, "a", 0);
    expect(unit.affinities).not.toBe(getSpirit("zao_li").affinities);
    expect(unit.affinities).toEqual(getSpirit("zao_li").affinities);
  });

  it("picks an art when the lead can still act", () => {
    const state = startDuelState({
      seed: "ai",
      teams: { a: { members: [{ speciesId: "zao_li" }] }, b: { members: [{ speciesId: "jing_zhu" }] } },
    });
    expect(autoCommand(state.seats.a).type).toBe("art");
  });

  it("replays to the same hash, including a JSON round trip, and mirrors seats", () => {
    const turns = [0, 1, 2, 3].map(() => ({ a: art("cinder_claw"), b: art("pebble_spit") }));
    const log = freshLog("mirror", turns);
    const once = replayDuel(log);
    const twice = replayDuel(JSON.parse(JSON.stringify(log)));
    expect(hashDuel(once)).toBe(hashDuel(twice));
    const roundTrip = JSON.parse(JSON.stringify(once));
    expect(hashDuel(roundTrip)).toBe(hashDuel(once));

    const flipped = replayDuel({
      ...log,
      teams: { a: log.teams.b, b: log.teams.a },
      turns: log.turns.map((turn) => ({ a: turn.b, b: turn.a })),
    });
    expect(flipped.seats.a.party[0].hp).toBe(once.seats.b.party[0].hp);
    expect(flipped.seats.b.party[0].hp).toBe(once.seats.a.party[0].hp);
  });

  it("blocks damage when the defender is guarding", () => {
    const state = startDuelState({
      seed: "guard",
      teams: {
        a: { members: [{ speciesId: "zao_li", artIds: ["veil_guard"] }] },
        b: { members: [{ speciesId: "tao_geng", artIds: ["peach_strike"] }] },
      },
    });
    const guarded = stepDuel(state, { a: { type: "art", artId: "veil_guard" }, b: { type: "art", artId: "pebble_spit" } });
    expect(guarded.state.seats.a.party[0].guarding).toBe(true);
    const hp = guarded.state.seats.a.party[0].hp;
    const struck = stepDuel(guarded.state, { a: { type: "art", artId: "veil_guard" }, b: { type: "art", artId: "peach_strike" } });
    expect(struck.events.some((event) => event.type === "art" && event.seat === "b" && event.blocked)).toBe(true);
    expect(struck.state.seats.a.party[0].hp).toBe(hp);
  });

  it("ends on forfeit, replaces garbage with autoPicked, and draws at the turn cap", () => {
    const teams = {
      a: { members: [{ speciesId: "zao_li" }] },
      b: { members: [{ speciesId: "jing_zhu" }] },
    };
    const opened = startDuelState({ seed: "end", teams, rules: { maxTurns: 2 } });
    const forfeited = stepDuel(opened, { a: { type: "forfeit" }, b: art("pebble_spit") });
    expect(forfeited.state.result).toBe("b");
    expect(forfeited.events.some((event) => event.type === "forfeit")).toBe(true);

    const garbage = stepDuel(opened, { a: art("missing"), b: art("pebble_spit") });
    expect(garbage.events.some((event) => event.type === "autoPicked" && event.seat === "a")).toBe(true);

    let state = startDuelState({
      seed: "cap",
      teams: {
        a: { members: [{ speciesId: "luan_shi" }] },
        b: { members: [{ speciesId: "luan_shi" }] },
      },
      rules: { maxTurns: 2 },
    });
    const poke = state.seats.a.party[0].artIds[0];
    for (let i = 0; i < 2; i++) {
      state = stepDuel(state, { a: art(poke), b: art(poke) }).state;
    }
    expect(state.result).toBe("draw");
    const seat: Seat = "a";
    expect(seat).toBe("a");
  });
});
