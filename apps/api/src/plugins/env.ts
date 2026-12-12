/**
 * Environment configuration via `@fastify/env`.
 *
 * Loads variables from `.env` (when present) and validates them against a JSON
 * schema. Exposes the result on `fastify.config`.
 */
import type { FastifyInstance } from "fastify";
import fastifyEnv from "@fastify/env";

const schema = {
  type: "object",
  // Secrets the API can't run without: startup fails, naming the missing key.
  required: ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "DATABASE_URL"],
  properties: {
    NODE_ENV: { type: "string", default: "development" },
    PORT: { type: "string", default: "8000" },
    HOST: { type: "string", default: "localhost" },
    CORS_ORIGIN: { type: "string", default: "" },
    SUPABASE_URL: { type: "string", minLength: 1 },
    SUPABASE_PUBLISHABLE_KEY: { type: "string", minLength: 1 },
    // Read by @estimathon/db from process.env; listed here so startup fails without it.
    DATABASE_URL: { type: "string", minLength: 1 },
  },
} as const;

export async function registerEnv(fastify: FastifyInstance) {
  await fastify.register(fastifyEnv, {
    confKey: "config",
    schema,
    dotenv: true,
  });
}
