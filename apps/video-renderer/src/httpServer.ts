import { createServer, type Server } from "node:http";
import type { Redis } from "ioredis";
import { runHealthCheck } from "./health.js";
import { handleProbeAssetRoute } from "./probeRoute.js";
import type { Logger } from "./logger.js";

export function createHttpServer(params: {
  redis: Redis;
  logger: Logger;
  port: number;
  internalApiSecret: string;
  getMetrics: () => Promise<Record<string, number>>;
}): Server {
  const { redis, logger, port, internalApiSecret, getMetrics } = params;

  const server = createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      runHealthCheck(redis)
        .then((result) => {
          res.writeHead(result.status === "ok" ? 200 : 503, { "Content-Type": "application/json" });
          res.end(JSON.stringify(result));
        })
        .catch((error: unknown) => {
          logger.error({ err: error }, "health check failed unexpectedly");
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "error" }));
        });
      return;
    }

    if (req.method === "GET" && req.url === "/internal/metrics") {
      if (req.headers["x-internal-secret"] !== internalApiSecret) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "unauthorized" }));
        return;
      }
      getMetrics().then((counts) => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ service: "video-renderer", queue: counts, uptimeSeconds: Math.round(process.uptime()) }));
      }).catch(() => {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "metrics_unavailable" }));
      });
      return;
    }

    if (req.method === "POST" && req.url === "/internal/probe-asset") {
      handleProbeAssetRoute(req, res, { internalApiSecret, logger }).catch((error: unknown) => {
        logger.error({ err: error }, "probe-asset route failed unexpectedly");
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "internal_error" }));
        }
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });

  server.listen(port, () => {
    logger.info({ port }, "http server listening (/health, /internal/probe-asset)");
  });

  return server;
}
