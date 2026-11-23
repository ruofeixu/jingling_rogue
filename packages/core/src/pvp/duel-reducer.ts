import { applyArt, clearGuard, tickAilments } from "../combat/effects/apply-art.ts";
import { applyHazards, emptyField } from "../combat/field.ts";
import { tickCharms } from "../combat/charm.ts";
import { applyPactSwitch } from "../combat/pact.ts";
import { RngStream } from "../rng/rng-stream.ts";
import { orderBySpeed } from "../combat/side.ts";
import { makeSpirit, type SpiritEntity } from "../combat/spirit-entity.ts";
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

function asEntity(unit: PvpUnit, seat: Seat): SpiritEntity {
  const spirit = makeSpirit({
    id: unit.speciesId,
    side: seat === "a" ? "player" : "foe",
    level: unit.level,
    instanceId: unit.instanceId,
    hpOverride: unit.maxHp,
    atkOverride: unit.atk,
    defOverride: unit.def,
  });
  spirit.hp = unit.hp;
  spirit.spd = unit.spd;
  spirit.artIds = [...unit.artIds];
  spirit.focusLeft = { ...unit.focusLeft };
  spirit.affinities = [...unit.affinities];
  spirit.stages = { ...unit.stages };
  spirit.guarding = unit.guarding;
  spirit.substituteHp = unit.substituteHp;
  spirit.ailment = unit.ailment ? { kind: unit.ailment } : null;
  return spirit;
}

function writeBack(unit: PvpUnit, spirit: SpiritEntity): void {
  unit.hp = spirit.hp;
  unit.focusLeft = { ...spirit.focusLeft };
  unit.stages = { ...spirit.stages };
  unit.guarding = spirit.guarding;
  unit.substituteHp = spirit.substituteHp;
  const kind = spirit.ailment?.kind;
  unit.ailment = kind === "burn" || kind === "poison" || kind === "paralyze" ? kind : null;
  unit.fainted = spirit.hp <= 0;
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
      const spirit = asEntity(active(next, seat), seat);
      spirit.instanceId = seat;
      if (spirit.ailment?.kind === "paralyze") {
        spirit.spd *= 0.5;
      }
      return spirit;
    }),
    (left, right) => (aFirst ? (left.instanceId === "a" ? -1 : 1) : left.instanceId === "b" ? -1 : 1),
  );
  const field = emptyField();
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
    const actor = asEntity(user, seat);
    const target = asEntity(foe, foeSeat);
    tickAilments(actor);
    tickCharms(actor);
    writeBack(user, actor);
    if (user.hp <= 0) {
      events.push({ type: "skip", seat, reason: "fainted" });
      continue;
    }
    const before = target.hp;
    const focusBefore = actor.focusLeft[command.artId] ?? 0;
    applyArt(actor, target, command.artId, rng);
    writeBack(user, actor);
    writeBack(foe, target);
    clearGuard(actor);
    applyHazards(target, target.side, field);
    foe.hp = target.hp;
    applyPactSwitch(actor);
    const spent = (actor.focusLeft[command.artId] ?? 0) < focusBefore;
    const damage = Math.max(0, before - foe.hp);
    events.push({ type: "art", seat, artId: command.artId, target: foeSeat, damage, blocked: spent && damage === 0 });
    if (!spent && user.ailment === "paralyze") {
      events.push({ type: "skip", seat, reason: "paralyze" });
    }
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
