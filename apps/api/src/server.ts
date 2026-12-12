import autoLoad from "@fastify/autoload";
import Fastify from "fastify";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { registerPlugins } from "./plugins";

const __dirname = dirname(fileURLToPath(import.meta.url));

const isProduction = process.env.NODE_ENV === "production";

export async function buildServer() {
  const server = Fastify({
    logger: isProduction
      ? true
      : {
          transport: {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "HH:MM:ss",
              ignore: "pid,hostname",
            },
          },
        },
  });

  await registerPlugins(server);

  // A saturated DB pool rejects with this once connectionTimeoutMillis passes
  // (packages/db/src/postgres.ts). Answer 503 so clients can retry, instead of
  // a generic 500. Everything else falls through to Fastify's default handler.
  server.setErrorHandler((error, request, reply) => {
    if (
      error instanceof Error &&
      error.message.includes("timeout exceeded when trying to connect")
    ) {
      request.log.warn({ url: request.url }, "db pool saturated");
      return reply.code(503).send({ error: "Server busy, try again" });
    }
    return reply.send(error);
  });

  await server.register(autoLoad, {
    dir: join(__dirname, "routes"),
    forceESM: true,
  });

  return server;
}

async function start() {
  const server = await buildServer();
  const port = Number(server.config.PORT);
  const host = server.config.HOST;

  try {
    await server.listen({ host, port });
  } catch (error) {
    server.log.error(error);
    process.exit(1);
  }
}

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) await start();
