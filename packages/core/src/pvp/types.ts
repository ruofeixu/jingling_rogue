import type { Affinity } from "../tables/types.ts";

export type Seat = "a" | "b";

export interface TeamMember {
  speciesId: string;
  level?: number;
  artIds?: string[];
}

export interface TeamSpec {
  members: TeamMember[];
}

export interface PvpRules {
  seasonId: string;
  maxTurns: number;
  level: number;
}

export type DuelCommand =
  | { type: "art"; artId: string }
  | { type: "switch"; partyIndex: number }
  | { type: "forfeit" };

export interface TurnCommands {
  a: DuelCommand;
  b: DuelCommand;
}

export interface PvpUnit {
  instanceId: string;
  speciesId: string;
  name: string;
  level: number;
  affinities: Affinity[];
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  artIds: string[];
  focusLeft: Record<string, number>;
  stages: { atk: number; def: number; spd: number };
  ailment: "burn" | "poison" | "paralyze" | null;
  guarding: boolean;
  substituteHp: number;
  fainted: boolean;
}

export interface DuelSeatState {
  party: PvpUnit[];
  activeIndex: number;
}

export interface DuelState {
  rules: PvpRules;
  seed: string;
  turn: number;
  rngState: number;
  seats: Record<Seat, DuelSeatState>;
  result: Seat | "draw" | null;
  forfeit: Seat | null;
}

export type DuelEvent =
  | { type: "autoPicked"; seat: Seat; command: DuelCommand }
  | { type: "art"; seat: Seat; artId: string; target: Seat; damage: number; blocked?: boolean }
  | { type: "switch"; seat: Seat; partyIndex: number }
  | { type: "skip"; seat: Seat; reason: "paralyze" | "fainted" }
  | { type: "faint"; seat: Seat; partyIndex: number }
  | { type: "forfeit"; seat: Seat }
  | { type: "end"; result: Seat | "draw" };

export interface ReplayLog {
  tablesVersion: string;
  rules: PvpRules;
  seed: string;
  teams: Record<Seat, TeamSpec>;
  turns: TurnCommands[];
}
