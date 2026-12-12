import type { Instrumentation } from "next";

/**
 * Env vars the server can't run without. Checked once when the server starts,
 * so a missing secret fails `pnpm dev` or the deploy right away instead of on
 * the first request that reads it. Vars with a fallback in code (RAFT_*)
 * are not listed.
 */
const REQUIRED_ENV = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_MAIN_SITE_URL",
] as const;

function validateEnv() {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

export function register() {
  // NEXT_RUNTIME is set by Next at runtime, not a build input for turbo.
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // `next build` loads the app without runtime secrets; only check a running server.
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  if (process.env.NEXT_PHASE !== "phase-production-build") validateEnv();
}

/**
 * Records server-side render and route errors (including Server Component
 * errors, which withRaft-wrapped route handlers don't see) in Raft.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context
) => {
  // Raft talks to Postgres via `pg`, which only runs in the Node.js runtime.
  // NEXT_RUNTIME is set by Next at runtime, not a build input for turbo.
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { RaftClient } = await import("@uw-datasci/raft");
  const err = error instanceof Error ? error : new Error(String(error));
  await RaftClient.getInstance().reportError(err, {
    route: context.routePath,
    method: request.method,
    url: request.path,
    routerKind: context.routerKind,
    routeType: context.routeType,
    digest: (error as { digest?: string }).digest ?? null,
  });
};
