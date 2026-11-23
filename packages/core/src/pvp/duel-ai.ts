import { pickTrainerArt } from "../combat/trainer-ai.ts";
import { makeSpirit } from "../combat/spirit-entity.ts";
import type { DuelCommand, DuelSeatState, PvpUnit } from "./types.ts";

function asEntity(unit: PvpUnit) {
  const spirit = makeSpirit({
    id: unit.speciesId,
    side: "player",
    level: unit.level,
    instanceId: unit.instanceId,
    hpOverride: unit.maxHp,
    atkOverride: unit.atk,
    defOverride: unit.def,
  });
  spirit.hp = unit.hp;
  spirit.artIds = [...unit.artIds];
  spirit.focusLeft = { ...unit.focusLeft };
  spirit.affinities = [...unit.affinities];
  spirit.spd = unit.spd;
  spirit.stages = { ...unit.stages };
  spirit.guarding = unit.guarding;
  spirit.substituteHp = unit.substituteHp;
  spirit.ailment = unit.ailment ? { kind: unit.ailment } : null;
  return spirit;
}

export function autoCommand(seat: DuelSeatState): DuelCommand {
  const active = seat.party[seat.activeIndex];
  const bench = seat.party.findIndex((unit, index) => index !== seat.activeIndex && !unit.fainted && unit.hp > 0);
  if (!active || active.fainted || active.hp <= 0) {
    return bench >= 0 ? { type: "switch", partyIndex: bench } : { type: "forfeit" };
  }
  const foe = asEntity(active);
  const artId = pickTrainerArt(foe, foe);
  if (artId === "struggle" && bench >= 0 && active.artIds.every((id) => (active.focusLeft[id] ?? 0) <= 0)) {
    return { type: "switch", partyIndex: bench };
  }
  return { type: "art", artId };
}
