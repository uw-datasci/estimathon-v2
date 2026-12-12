import { RaftClient, RaftResponse, withRaft } from "@uw-datasci/raft";

const MAX_FIELD_LENGTH = 500;

function field(value: unknown): string | null {
  return typeof value === "string" && value ? value.slice(0, MAX_FIELD_LENGTH) : null;
}

/**
 * Receives errors caught by the app's error boundaries (app/error.tsx,
 * app/global-error.tsx) and records them in Raft, which is server-only.
 * Raft collapses repeats of the same error, so a crash hit by every player
 * doesn't become one row each.
 */
export const POST = withRaft(async (request) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return RaftResponse.badRequest("Invalid JSON");
  }

  const message = field(body.message) ?? "Unknown client error";
  await RaftClient.getInstance().reportError(new Error(message), {
    route: field(body.path) ?? undefined,
    digest: field(body.digest),
    source: "client-error-boundary",
  });
  return RaftResponse.text("", "text/plain", 204);
});
