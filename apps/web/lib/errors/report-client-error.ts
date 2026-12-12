/**
 * Sends a render error caught by an error boundary to /api/client-errors,
 * which records it in Raft. Best-effort: reporting must never throw.
 */
export function reportClientError(error: Error & { digest?: string }) {
  const body = JSON.stringify({
    message: error.message,
    digest: error.digest ?? null,
    path: window.location.pathname,
  });
  fetch("/api/client-errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}
