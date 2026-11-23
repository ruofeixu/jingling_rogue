import { affinityMod, calcDamage } from "../combat/damage.ts";
import { RngStream } from "../rng/rng-stream.ts";
import { getArt, loadTables } from "../tables/load-tables.ts";
import { orderBySpeed } from "../combat/side.ts";
import { makeSpirit } from "../combat/spirit-entity.ts";
import { autoCommand } from "./duel-ai.ts";
import { buildPvpSpirit, validateTeam } from "./normalize.ts";
import type { DuelCommand, DuelEvent, DuelState, PvpRules, PvpUnit, Seat, TeamSpec, TurnCommands } from "./types.ts";

const SEATS: Seat[] = ["a", "b"];

export function startDuelState(opts: { seed: string; teams: Record<Seat, TeamSpec>; rules?: Partial<PvpRules> }): DuelState {
  for (const seat of SEATS) {
    const problem = validateTeam(opts.teams[seat]);
    if (problem) {
      throw new Error(problem);
    }
  }
  const rules: PvpRules = {
    seasonId: opts.rules?.seasonId ?? "s0",
    maxTurns: opts.rules?.maxTurns ?? 30,
    level: opts.rules?.level ?? 50,
  };
  const rng = new RngStream(opts.seed);
  const seats = {
    a: {
      party: opts.teams.a.members.map((member, index) => buildPvpSpirit({ ...member, level: rules.level }, "a", index)),
      activeIndex: 0,
    },
    b: {
      party: opts.teams.b.members.map((member, index) => buildPvpSpirit({ ...member, level: rules.level }, "b", index)),
      activeIndex: 0,
    },
  };
  return {
    rules,
    seed: opts.seed,
    turn: 0,
    rngState: rng.snapshot().state,
    seats,
    result: null,
    forfeit: null,
  };
}

function rngOf(state: DuelState): RngStream {
  return RngStream.restore({ seed: state.seed, offset: 0, state: state.rngState });
}

function other(seat: Seat): Seat {
  return seat === "a" ? "b" : "a";
}

function active(state: DuelState, seat: Seat): PvpUnit {
  return state.seats[seat].party[state.seats[seat].activeIndex];
}

function legal(state: DuelState, seat: Seat, command: DuelCommand | undefined): DuelCommand | null {
  if (!command) {
    return null;
  }
  const unit = active(state, seat);
  if (command.type === "forfeit") {
    return command;
  }
  if (command.type === "switch") {
    const next = state.seats[seat].party[command.partyIndex];
    if (!next || command.partyIndex === state.seats[seat].activeIndex || next.hp <= 0) {
      return null;
    }
    return command;
  }
  if ((unit.focusLeft[command.artId] ?? 0) <= 0 || !unit.artIds.includes(command.artId)) {
    return null;
  }
  return command;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function stepDuel(state: DuelState, commands: Partial<TurnCommands>): { state: DuelState; events: DuelEvent[] } {
  const next = clone(state);
  const events: DuelEvent[] = [];
  if (next.result) {
    return { state: next, events };
  }
  const picked: Record<Seat, DuelCommand> = { a: { type: "forfeit" }, b: { type: "forfeit" } };
  for (const seat of SEATS) {
    const command = legal(next, seat, commands[seat]);
    if (command) {
      picked[seat] = command;
    } else {
      picked[seat] = autoCommand(next.seats[seat]);
      events.push({ type: "autoPicked", seat, command: picked[seat] });
    }
  }
  for (const seat of SEATS) {
    if (picked[seat].type === "forfeit") {
      next.forfeit = seat;
      next.result = other(seat);
      events.push({ type: "forfeit", seat }, { type: "end", result: next.result });
      return { state: next, events };
    }
  }
  const rng = rngOf(next);
  const coin = rng.float();
  const aFirst = coin < 0.5;
  for (const seat of SEATS) {
    if (picked[seat].type === "switch") {
      next.seats[seat].activeIndex = picked[seat].partyIndex;
      events.push({ type: "switch", seat, partyIndex: picked[seat].partyIndex });
    }
  }
  const order = orderBySpeed(
    SEATS.map((seat) => {
      const unit = active(next, seat);
      return makeSpirit({
        id: unit.speciesId,
        side: seat === "a" ? "player" : "foe",
        level: unit.level,
        instanceId: seat,
        atkOverride: unit.atk,
        defOverride: unit.def,
        hpOverride: unit.maxHp,
      });
    }).map((unit) => {
      const live = active(next, unit.instanceId as Seat);
      unit.spd = live.ailment === "paralyze" ? live.spd * 0.5 : live.spd;
      unit.hp = live.hp;
      return unit;
    }),
    (left, right) => (aFirst ? (left.instanceId === "a" ? -1 : 1) : left.instanceId === "b" ? -1 : 1),
  );
  for (const row of order) {
    const seat = row.instanceId as Seat;
    const user = active(next, seat);
    const foeSeat = other(seat);
    const foe = active(next, foeSeat);
    if (user.hp <= 0 || foe.hp <= 0) {
      events.push({ type: "skip", seat, reason: "fainted" });
      continue;
    }
    const command = picked[seat];
    if (command.type !== "art") {
      continue;
    }
    if (user.ailment === "paralyze" && rng.float() < 0.25) {
      events.push({ type: "skip", seat, reason: "paralyze" });
      continue;
    }
    const art = getArt(command.artId);
    const before = foe.hp;
    const dmg = calcDamage({
      power: art.power,
      atk: user.atk,
      def: foe.def,
      level: user.level,
      affinityMod: affinityMod(art.affinity, foe.affinities, loadTables().typeChart),
      boneMod: 1,
      rng,
    });
    foe.hp = Math.max(0, foe.hp - dmg);
    user.focusLeft[command.artId] = (user.focusLeft[command.artId] ?? 1) - 1;
    events.push({ type: "art", seat, artId: command.artId, target: foeSeat, damage: before - foe.hp });
    if (foe.hp <= 0) {
      foe.fainted = true;
      events.push({ type: "faint", seat: foeSeat, partyIndex: next.seats[foeSeat].activeIndex });
      const bench = next.seats[foeSeat].party.findIndex((unit) => unit.hp > 0);
      if (bench < 0) {
        next.result = seat;
      } else {
        next.seats[foeSeat].activeIndex = bench;
      }
    }
  }
  next.turn += 1;
  next.rngState = rng.snapshot().state;
  if (!next.result && next.turn >= next.rules.maxTurns) {
    next.result = "draw";
  }
  if (next.result) {
    events.push({ type: "end", result: next.result });
  }
  return { state: next, events };
}
