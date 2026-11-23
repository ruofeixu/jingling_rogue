import type { AccountProgress, RunSession } from "../run/run-session.ts";

export interface RosterEntry {
  speciesId: string;
  level: number;
  artIds: string[];
  charms: string[];
  temper: string;
  bone: number;
  sourceRunSeed: string;
  enshrinedAt: string;
  seasonId: string;
}

export interface Cosmetics {
  skins: string[];
  titles: string[];
  equippedTitle?: string;
}

export const ROSTER_CAP = 30;

export function enshrine(
  account: AccountProgress,
  entry: Omit<RosterEntry, "seasonId"> & { seasonId?: string },
): RosterEntry {
  const next: RosterEntry = { ...entry, seasonId: entry.seasonId ?? "s0" };
  const index = account.roster.findIndex((row) => row.speciesId === next.speciesId);
  if (index >= 0) {
    account.roster[index] = next;
    return next;
  }
  if (account.roster.length >= ROSTER_CAP) {
    throw new Error("roster is full");
  }
  account.roster.push(next);
  return next;
}

export function entryFromRun(run: RunSession, partyIndex: number, enshrinedAt: string): Omit<RosterEntry, "seasonId"> {
  const speciesId = run.partyIds[partyIndex];
  if (!speciesId) {
    throw new Error("no party member");
  }
  return {
    speciesId,
    level: run.partyLevels[partyIndex] ?? 1,
    artIds: [...(run.partyExtraArts[partyIndex] ?? [])],
    charms: [...(run.partyCharms[partyIndex] ?? [])],
    temper: run.partyTempers[partyIndex] ?? "plain",
    bone: (run.partyCharms[partyIndex] ?? []).filter((id) => id.startsWith("bone_dose")).length,
    sourceRunSeed: run.seed,
    enshrinedAt,
  };
}
