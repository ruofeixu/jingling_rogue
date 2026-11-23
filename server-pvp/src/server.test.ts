import { describe, expect, it } from "vitest";
import { DuelServer } from "./server.ts";

const teamA = { members: [{ speciesId: "zao_li", level: 50 }, { speciesId: "jing_zhu", level: 50 }] };
const teamB = { members: [{ speciesId: "tao_geng", level: 50 }, { speciesId: "luan_shi", level: 50 }] };

describe("local duel server", () => {
  it("lets two clients play until the turn advances", () => {
    const server = new DuelServer();
    const left = server.login("alpha");
    const right = server.login("beta");
    const created = server.createRoom(left.token, teamA, "room-1");
    const joined = server.join(right.token, created.roomId, teamB, 0);
    expect(joined.seat).toBe("b");
    let turn = joined.state.turn;
    for (let i = 0; i < 4; i++) {
      server.command(left.token, created.roomId, { type: "art", artId: "cinder_claw" }, 1_000 * i);
      const step = server.command(right.token, created.roomId, { type: "art", artId: "pebble_spit" }, 1_000 * i);
      expect(step.advanced).toBe(true);
      turn = step.state.turn;
    }
    expect(turn).toBeGreaterThan(0);
  });

  it("auto-picks the missing seat after the deadline", () => {
    const server = new DuelServer();
    const left = server.login("alpha");
    const right = server.login("beta");
    const created = server.createRoom(left.token, teamA, "room-2");
    server.join(right.token, created.roomId, teamB, 0);
    const late = server.command(left.token, created.roomId, { type: "art", artId: "cinder_claw" }, 30_000);
    expect(late.advanced).toBe(true);
    expect(late.state.turn).toBe(1);
    expect(late.events.some((event) => event.type === "autoPicked" && event.seat === "b")).toBe(true);
  });

  it("returns the same turn when reconnecting inside 60 seconds", () => {
    const server = new DuelServer();
    const left = server.login("alpha");
    const right = server.login("beta");
    const created = server.createRoom(left.token, teamA, "room-3");
    const joined = server.join(right.token, created.roomId, teamB, 0);
    server.disconnect(right.token, created.roomId, 1_000);
    const back = server.reconnect(right.token, created.roomId, 50_000);
    expect(back.turn).toBe(joined.state.turn);
    expect(() => server.reconnect(right.token, created.roomId, 70_000)).toThrow(/seat/);
  });
});
