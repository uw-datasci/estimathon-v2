"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@estimathon/ui/components/button";
import { reportClientError } from "@/lib/errors/report-client-error";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Shared body for app/error.tsx and app/global-error.tsx: reports the error
 * once, then offers a retry that re-runs the server render (router.refresh)
 * as well as re-mounting the client tree (reset).
 */
export function ErrorFallback({ error, reset }: Readonly<Props>) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  useEffect(() => {
    reportClientError(error);
  }, [error]);

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-6 text-center">
      <div className="rounded-xl border bg-card p-6">
        <h1 className="text-lg font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The game couldn&apos;t load just now. This usually clears up in a few seconds.
        </p>
        <Button className="mt-6" onClick={retry} disabled={retrying}>
          {retrying ? "Retrying…" : "Try again"}
        </Button>
        {error.digest && (
          <p className="mt-4 font-mono text-xs text-muted-foreground">Ref {error.digest}</p>
        )}
      </div>
    </main>
  );
}
