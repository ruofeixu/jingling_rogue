import { describe, expect, it } from "vitest";
import { connectSocket, requestJson } from "./net.ts";

describe("net", () => {
  it("opens one socket and forwards a message", () => {
    const seen: string[] = [];
    const socket = connectSocket(
      "ws://127.0.0.1/duel",
      { onMessage: (data) => seen.push(data) },
      (_url, handlers) => {
        handlers.onOpen?.();
        return {
          send(data: string) {
            handlers.onMessage?.(data);
          },
          close() {
            handlers.onClose?.();
          },
        };
      },
    );
    socket.send("{\"type\":\"ping\"}");
    expect(seen).toEqual(["{\"type\":\"ping\"}"]);
    socket.close();
  });

  it("sends the bearer token and parses JSON", async () => {
    const body = await requestJson<{ ok: boolean }>(
      { url: "https://pvp.example/rooms", method: "POST", token: "t", body: { code: "a" } },
      async (_url, init) => {
        expect(init?.headers).toMatchObject({ Authorization: "Bearer t" });
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
    );
    expect(body.ok).toBe(true);
  });
});
