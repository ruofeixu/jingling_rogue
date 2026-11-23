import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { autoCommand, hashDuel, startDuelState, stepDuel, type DuelCommand, type DuelState, type Seat, type TeamSpec } from "@jingling/core";

const TURN_MS = 30_000;
const RECONNECT_MS = 60_000;

export interface ClientAuth {
  accountId: string;
  token: string;
}

interface RoomRow {
  id: string;
  state: DuelState | null;
  teams: Partial<Record<Seat, TeamSpec>>;
  seats: Partial<Record<Seat, string>>;
  pending: Partial<Record<Seat, DuelCommand>>;
  deadline: number;
  disconnectedAt: Partial<Record<Seat, number>>;
}

export class DuelServer {
  private readonly db: DatabaseSync;

  constructor(file = ":memory:") {
    if (file !== ":memory:") {
      mkdirSync(file.replace(/[^/\\]+$/, ""), { recursive: true });
    }
    this.db = new DatabaseSync(file);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS rooms (
        id TEXT PRIMARY KEY,
        body TEXT NOT NULL
      );
    `);
  }

  login(code: string): ClientAuth {
    const accountId = createHash("sha256").update(`local:${code}`).digest("hex").slice(0, 16);
    const token = createHash("sha256").update(`session:${accountId}:${code}`).digest("hex");
    this.db.prepare("INSERT OR REPLACE INTO sessions (token, account_id) VALUES (?, ?)").run(token, accountId);
    return { accountId, token };
  }

  private account(token: string): string {
    const row = this.db.prepare("SELECT account_id FROM sessions WHERE token = ?").get(token) as { account_id: string } | undefined;
    if (!row) {
      throw new Error("invalid token");
    }
    return row.account_id;
  }

  private load(id: string): RoomRow {
    const row = this.db.prepare("SELECT body FROM rooms WHERE id = ?").get(id) as { body: string } | undefined;
    if (!row) {
      throw new Error("missing room");
    }
    return JSON.parse(row.body) as RoomRow;
  }

  private save(room: RoomRow): void {
    this.db.prepare("INSERT OR REPLACE INTO rooms (id, body) VALUES (?, ?)").run(room.id, JSON.stringify(room));
  }

  createRoom(token: string, team: TeamSpec, id = ""): { roomId: string; seat: Seat } {
    const accountId = this.account(token);
    const roomId = id || createHash("sha256").update(`${accountId}:${team.members[0]?.speciesId ?? "x"}`).digest("hex").slice(0, 12);
    const room: RoomRow = {
      id: roomId,
      state: null,
      teams: { a: team },
      seats: { a: accountId },
      pending: {},
      deadline: 0,
      disconnectedAt: {},
    };
    this.save(room);
    return { roomId, seat: "a" };
  }

  join(token: string, roomId: string, team: TeamSpec, now: number): { seat: Seat; state: DuelState } {
    const accountId = this.account(token);
    const room = this.load(roomId);
    if (!room.teams.a || room.seats.b) {
      throw new Error("room not open");
    }
    room.teams.b = team;
    room.seats.b = accountId;
    room.state = startDuelState({ seed: roomId, teams: { a: room.teams.a, b: team }, rules: { maxTurns: 8, level: 50, seasonId: "s0" } });
    room.deadline = now + TURN_MS;
    this.save(room);
    return { seat: "b", state: room.state };
  }

  command(token: string, roomId: string, command: DuelCommand, now: number): { state: DuelState; hash: string; advanced: boolean } {
    const accountId = this.account(token);
    const room = this.load(roomId);
    if (!room.state) {
      throw new Error("duel not started");
    }
    const seat = (Object.entries(room.seats).find(([, id]) => id === accountId)?.[0] ?? null) as Seat | null;
    if (!seat) {
      throw new Error("not seated");
    }
    room.pending[seat] = command;
    let advanced = false;
    const both = room.pending.a && room.pending.b;
    if (both || now >= room.deadline) {
      const commands = {
        a: room.pending.a,
        b: room.pending.b,
      };
      for (const side of ["a", "b"] as const) {
        const gone = room.disconnectedAt[side];
        if (!commands[side] && gone !== undefined && now - gone > RECONNECT_MS) {
          commands[side] = autoCommand(room.state.seats[side]);
        }
      }
      const stepped = stepDuel(room.state, commands);
      room.state = stepped.state;
      room.pending = {};
      room.deadline = now + TURN_MS;
      advanced = true;
    }
    this.save(room);
    return { state: room.state, hash: hashDuel(room.state), advanced };
  }

  disconnect(token: string, roomId: string, now: number): void {
    const accountId = this.account(token);
    const room = this.load(roomId);
    const seat = (Object.entries(room.seats).find(([, id]) => id === accountId)?.[0] ?? null) as Seat | null;
    if (!seat) {
      throw new Error("not seated");
    }
    room.disconnectedAt[seat] = now;
    this.save(room);
  }

  reconnect(token: string, roomId: string, now: number): { state: DuelState | null; turn: number } {
    const accountId = this.account(token);
    const room = this.load(roomId);
    const seat = (Object.entries(room.seats).find(([, id]) => id === accountId)?.[0] ?? null) as Seat | null;
    if (!seat) {
      throw new Error("not seated");
    }
    const gone = room.disconnectedAt[seat];
    if (gone === undefined || now - gone > RECONNECT_MS) {
      throw new Error("seat released");
    }
    delete room.disconnectedAt[seat];
    this.save(room);
    return { state: room.state, turn: room.state?.turn ?? 0 };
  }
}
