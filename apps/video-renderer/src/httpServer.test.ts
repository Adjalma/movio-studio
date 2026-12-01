import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Redis } from "ioredis";
import { describe, expect, it, vi } from "vitest";
import { createHttpServer } from "./httpServer.js";
import { createLogger } from "./logger.js";

describe("metrics endpoint", () => {
  it("requires the internal secret and returns only queue counts", async () => {
    const getMetrics = vi.fn().mockResolvedValue({ waiting: 2, active: 1 });
    const server = createHttpServer({ redis: {} as Redis, logger: createLogger("error"), port: 0, internalApiSecret: "synthetic-test-secret", getMetrics });
    try {
      if (!server.listening) await once(server, "listening");
      const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/internal/metrics`;
      expect((await fetch(url)).status).toBe(401);
      expect(getMetrics).not.toHaveBeenCalled();
      const response = await fetch(url, { headers: { "x-internal-secret": "synthetic-test-secret" } });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ service: "video-renderer", queue: { waiting: 2, active: 1 } });
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
});
