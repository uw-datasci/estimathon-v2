import { Card, CardContent, CardHeader } from "@estimathon/ui/components/card";
import { Skeleton } from "@estimathon/ui/components/skeleton";
import { SlowLoadHint } from "@/components/play/slow-load-hint";

const QUESTION_PLACEHOLDERS = 5;

/**
 * Outline of the play page, shown while it renders on the server: on a
 * reload, a direct visit, or the jump from /waiting at the start.
 */
export default function PlayLoading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div
        className="rounded-xl border bg-card p-4 sm:p-6"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <span className="sr-only">Loading the game…</span>
        <div className="grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-4">
            <div className="grid gap-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-6 w-48" />
            </div>
            <Skeleton className="h-8 w-24" />
          </div>

          <SlowLoadHint className="text-center" />

          <Card>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="grid gap-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-7 w-14" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3">
            {Array.from({ length: QUESTION_PLACEHOLDERS }, (_, i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="flex gap-2">
                  <Skeleton className="h-9 flex-1" />
                  <Skeleton className="h-9 flex-1" />
                  <Skeleton className="h-9 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
