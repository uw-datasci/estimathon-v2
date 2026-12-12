"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Countdown } from "@/components/shared/countdown";
import { SlowLoadHint } from "@/components/play/slow-load-hint";
import { useEventStream } from "@/hooks/use-event-stream";
import { Card, CardContent, CardHeader, CardTitle } from "@estimathon/ui/components/card";
import type { Event, ServerMessage, Team } from "@estimathon/types";

interface Props {
  event: Event;
  team: Team;
  accessToken: string | null;
}

/** Spread the start-of-event jump to /play over this window, so every
 * player's countdown hitting zero doesn't load /play in the same second. */
const START_JITTER_MS = 3_000;

export function WaitingScreen({ event, team, accessToken }: Readonly<Props>) {
  const router = useRouter();
  const startTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set when the countdown hits zero. The waiting screen stays mounted until
  // /play is ready, so this covers the random delay and the page load.
  const [starting, setStarting] = useState(false);

  useEffect(
    () => () => {
      if (startTimer.current) clearTimeout(startTimer.current);
    },
    []
  );

  const goToPlay = useCallback(() => {
    if (startTimer.current) return;
    setStarting(true);
    startTimer.current = setTimeout(
      () => router.replace("/play"),
      Math.random() * START_JITTER_MS
    );
  }, [router]);

  const onEventStatus = useCallback(
    (msg: ServerMessage & { type: "event_status" }) => {
      if (msg.status === "ended" || msg.status === "archived") {
        toast.info("Event ended");
        router.replace("/results");
      }
    },
    [router]
  );

  useEventStream({
    eventId: accessToken ? event.id : null,
    accessToken,
    onEventStatus,
  });

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 text-center">
      <p className="text-xs tracking-widest text-portage-100 uppercase">{event.name}</p>
      <div role="status" aria-live="polite">
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          {starting ? "Starting the game…" : "Event starts in"}
        </h1>
        {starting ? (
          <div className="mt-8 flex flex-col items-center gap-3">
            <Loader2 className="size-10 animate-spin text-white" aria-hidden />
            <p className="text-sm text-portage-100">Loading questions</p>
            <SlowLoadHint light className="max-w-sm" />
          </div>
        ) : (
          event.startsAt && (
            <div className="mt-8 flex justify-center">
              <Countdown target={event.startsAt} onComplete={goToPlay} light />
            </div>
          )
        )}
      </div>
      <Card className="mt-10 text-left">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Your team</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          {team.name && <p className="font-medium">{team.name}</p>}
          <p className="text-xs text-muted-foreground">
            Code <span className="font-mono">{team.code}</span> - share with teammates
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
