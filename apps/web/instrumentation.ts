import type { Instrumentation } from "next";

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
