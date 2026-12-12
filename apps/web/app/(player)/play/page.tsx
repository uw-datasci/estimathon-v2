import { redirect } from "next/navigation";
import { proxyApiJson } from "@/lib/api/proxy";
import { getAccessToken, getSessionIdentity } from "@/lib/auth/session";
import { hasEventStarted } from "@/lib/event/helpers";
import { PlayClient } from "@/components/play/play-client";
import type { PlayStateResponse } from "@estimathon/types";

export const dynamic = "force-dynamic";

export default async function PlayPage() {
  // One API call for everything the page needs. The leaderboard isn't fetched
  // here: PlayClient loads it after the page shows (issue #7).
  const [state, accessToken, currentUser] = await Promise.all([
    proxyApiJson<PlayStateResponse>("/me/play"),
    getAccessToken(),
    getSessionIdentity(),
  ]);
  if (state.status === 401) redirect("/");
  // Anything else (e.g. a 503 when the server is busy) goes to the error
  // boundary, which offers a retry, instead of bouncing the player to "/".
  if (!state.data) {
    throw new Error(`Couldn't load the game (${state.status}): ${state.error ?? "no data"}`);
  }

  const { event, team, questions, submissions, score } = state.data;
  if (!event) redirect("/");
  if (!team) redirect("/onboarding");
  if (event.status !== "active") redirect("/results");
  if (!hasEventStarted(event.startsAt)) redirect("/waiting");

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <PlayClient
          event={event}
          team={team}
          questions={questions}
          initialSubmissions={submissions}
          initialScore={
            score ?? {
              teamId: team.id,
              score: 0,
              goodIntervals: 0,
              submissionCount: 0,
              evaluations: [],
            }
          }
          accessToken={accessToken}
          currentUser={currentUser}
        />
      </div>
    </main>
  );
}
