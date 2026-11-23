import { getArt, getSpirit } from "../tables/load-tables.ts";
import type { PvpUnit, TeamSpec } from "./types.ts";

export function validateTeam(team: TeamSpec): string | null {
  if (team.members.length === 0 || team.members.length > 3) {
    return "team size";
  }
  const seen = new Set<string>();
  for (const member of team.members) {
    if (seen.has(member.speciesId)) {
      return "duplicate";
    }
    seen.add(member.speciesId);
    try {
      getSpirit(member.speciesId);
    } catch {
      return "unknown species";
    }
  }
  return null;
}

export function buildPvpSpirit(member: { speciesId: string; level: number; artIds?: string[] }, seat: "a" | "b", index: number): PvpUnit {
  const row = getSpirit(member.speciesId);
  const scale = 1 + (member.level - 1) * 0.08;
  const artIds = [...(member.artIds ?? row.artIds)];
  const focusLeft: Record<string, number> = {};
  for (const artId of artIds) {
    focusLeft[artId] = getArt(artId).focus;
  }
  const maxHp = Math.round(row.baseHp * scale);
  return {
    instanceId: `${seat}-${index}-${row.id}`,
    speciesId: row.id,
    name: row.name,
    level: member.level,
    affinities: [...row.affinities],
    hp: maxHp,
    maxHp,
    atk: Math.round(row.baseAtk * scale),
    def: Math.round(row.baseDef * scale),
    spd: Math.round(row.baseSpd * scale),
    artIds,
    focusLeft,
    stages: { atk: 0, def: 0, spd: 0 },
    ailment: null,
    guarding: false,
    substituteHp: 0,
    fainted: false,
  };
}
