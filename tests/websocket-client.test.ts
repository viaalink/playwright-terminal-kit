import { describe, expect, test } from "bun:test";
import { existsSync } from "fs";
import { resolve } from "path";
import { TtydServer } from "../src/server/ttyd-server.js";
import { WebSocketClient, createWebSocketClient } from "../src/client/websocket-client.js";

function findLocalTtyd(): string | null {
  const candidates = [process.env.TTYD_BIN, resolve(process.cwd(), "../ttyd/build/ttyd")].filter(
    Boolean
  ) as string[];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

const TTYD_BIN = findLocalTtyd();

describe("WebSocketClient & TtydServer (powered by @viaalink/ttyd-client)", () => {
  test("unconnected client throws clear errors", () => {
    const client = new WebSocketClient({ server: "http://127.0.0.1:7681" });
    expect(client.isConnected()).toBe(false);
    expect(() => client.sendInput("ls")).toThrow("Not connected");
    expect(() => client.setWindowSize(80, 24)).toThrow("Not connected");
  });

  if (TTYD_BIN) {
    test("starts TtydServer with raw special-char password and runs commands via WebSocketClient", async () => {
      const password = "p@ss:w!rd#42%";
      const server = new TtydServer({
        binaryPath: TTYD_BIN,
        shell: "/bin/sh",
        auth: { username: "viauser", password },
      });

      const started = await server.start();
      expect(started.success).toBe(true);

      const client = await createWebSocketClient({
        server: started.url,
        username: "viauser",
        password,
      });

      try {
        expect(client.isConnected()).toBe(true);
        const res = await client.execute('printf "KIT_%s_OK\\n" PASS', {
          idleTimeoutMs: 400,
          waitForPrompt: "KIT_PASS_OK",
        });
        expect(res.output).toContain("KIT_PASS_OK");
        expect(res.timedOut).toBe(false);

        client.setWindowSize(110, 35);
        await new Promise((r) => setTimeout(r, 150));
        const sizeRes = await client.execute("stty size", {
          idleTimeoutMs: 400,
          waitForPrompt: "35 110",
        });
        expect(sizeRes.output).toContain("35 110");
      } finally {
        await client.disconnect();
        await server.stop();
      }
    });
  }
});
