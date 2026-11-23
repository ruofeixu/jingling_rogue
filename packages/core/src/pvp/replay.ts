import { tablesVersion } from "../tables/tables-version.ts";
import { startDuelState, stepDuel } from "./duel-reducer.ts";
import type { DuelState, ReplayLog } from "./types.ts";

export function replayDuel(log: ReplayLog): DuelState {
  let state = startDuelState({ seed: log.seed, teams: log.teams, rules: log.rules });
  for (const turn of log.turns) {
    if (state.result) {
      break;
    }
    state = stepDuel(state, turn).state;
  }
  return state;
}

export function hashDuel(state: DuelState): string {
  const text = JSON.stringify(state);
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, "0");
}

export function freshLog(seed: string, turns: ReplayLog["turns"]): ReplayLog {
  const team = { members: [{ speciesId: "zao_li" }, { speciesId: "jing_zhu" }] };
  return {
    tablesVersion: tablesVersion(),
    rules: { seasonId: "s0", maxTurns: 8, level: 50 },
    seed,
    teams: {
      a: team,
      b: { members: [{ speciesId: "tao_geng" }, { speciesId: "luan_shi" }] },
    },
    turns,
  };
}
