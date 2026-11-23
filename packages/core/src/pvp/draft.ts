import { RngStream } from "../rng/rng-stream.ts";
import { loadTables } from "../tables/load-tables.ts";
import type { SpiritRow } from "../tables/types.ts";
import { startDuelState, stepDuel } from "./duel-reducer.ts";
import type { DuelState, Seat } from "./types.ts";

function total(row: SpiritRow): number {
  return row.baseHp + row.baseAtk + row.baseDef + row.baseSpd;
}

export function tierOf(index: number, count: number): number {
  if (count <= 1) {
    return 0;
  }
  return Math.min(3, Math.floor((index * 4) / count));
}

export function tiers(): SpiritRow[][] {
  const rows = [...loadTables().spirits].sort((a, b) => total(a) - total(b) || (a.id < b.id ? -1 : 1));
  const bands: SpiritRow[][] = [[], [], [], []];
  rows.forEach((row, index) => bands[tierOf(index, rows.length)].push(row));
  return bands;
}

function take3<T>(rng: RngStream, pool: T[]): T[] {
  const bag = [...pool];
  const picked: T[] = [];
  while (picked.length < 3 && bag.length > 0) {
    const [row] = bag.splice(rng.int(bag.length), 1);
    if (row) {
      picked.push(row);
    }
  }
  return picked;
}

export function draftRound(seed: string, round: number): { speciesIds: string[]; artChoices: Record<string, string[]> } {
  const band = tiers()[Math.min(3, round)] ?? [];
  const rng = new RngStream(seed).child(round + 1);
  const species = take3(rng, band);
  const arts = loadTables().arts;
  const artChoices: Record<string, string[]> = {};
  for (const row of species) {
    const affinity = row.affinities[0];
    const pool = arts.filter((art) => art.affinity === affinity && !row.artIds.includes(art.id));
    artChoices[row.id] = take3(rng, pool).map((art) => art.id);
  }
  return { speciesIds: species.map((row) => row.id), artChoices };
}

export function playArena(seed: string): DuelState {
  const player = draftRound(seed, 0);
  const cpu = draftRound(seed, 1);
  let state = startDuelState({
    seed,
    rules: { maxTurns: 6, level: 50, seasonId: "s0" },
    teams: {
      a: { members: player.speciesIds.map((speciesId) => ({ speciesId })) },
      b: { members: cpu.speciesIds.map((speciesId) => ({ speciesId })) },
    },
  });
  for (let i = 0; i < state.rules.maxTurns && !state.result; i++) {
    const lead = (seat: Seat) => state.seats[seat].party[state.seats[seat].activeIndex].artIds[0];
    state = stepDuel(state, { a: { type: "art", artId: lead("a") }, b: { type: "art", artId: lead("b") } }).state;
  }
  return state;
}
