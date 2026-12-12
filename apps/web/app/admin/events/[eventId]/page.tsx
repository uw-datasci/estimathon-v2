import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@estimathon/ui/components/button";
import { Badge } from "@estimathon/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@estimathon/ui/components/card";
import { AdminShell } from "@/components/admin/admin-shell";
import { EventForm } from "@/components/admin/event-form";
import { EventLifecycleActions } from "@/components/admin/event-lifecycle-actions";
import { EventHighlights } from "@/components/admin/event-highlights";
import { EventWinners } from "@/components/admin/event-winners";
import { proxyApiJson } from "@/lib/api/proxy";
import { getAccessToken } from "@/lib/auth/session";
import { formatRange, statusVariant } from "@/lib/event/helpers";
import type {
  AdminTeamMember,
  AdminTeamRow,
  Event,
  EventStats,
  LeaderboardEntry,
  Question,
} from "@estimathon/types";

export const dynamic = "force-dynamic";

interface EventDetailPageProps {
  readonly params: Promise<{ eventId: string }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { eventId } = await params;
  const [eventResult, questionsResult, statsResult, leaderboardResult, accessToken] =
    await Promise.all([
      proxyApiJson<Event>(`/events/${encodeURIComponent(eventId)}`),
      proxyApiJson<{ questions: Question[] }>(
        `/admin/events/${encodeURIComponent(eventId)}/questions`
      ),
      proxyApiJson<EventStats>(`/admin/events/${encodeURIComponent(eventId)}/stats`),
      proxyApiJson<{ leaderboard: LeaderboardEntry[] }>(
        `/events/${encodeURIComponent(eventId)}/leaderboard`
      ),
      getAccessToken(),
    ]);
  if (eventResult.status === 404 || !eventResult.data) notFound();
  const event = eventResult.data;
  const questionsCount = questionsResult.data?.questions.length ?? 0;
  const stats = statsResult.data ?? {
    teamCount: 0,
    playerCount: 0,
    questionCount: questionsCount,
    avgAnswered: 0,
    finishedCount: 0,
  };
  const leaderboard = leaderboardResult.data?.leaderboard ?? [];
  const hasEnded = event.status === "ended" || event.status === "archived";

  // Winner rosters (name, WatIAM, email) come only from the staff endpoint, never
  // the public leaderboard. Fetched after the event lookup so drafts skip it.
  const rosters: Record<string, AdminTeamMember[]> = {};
  if (hasEnded) {
    const teamsResult = await proxyApiJson<{ teams: AdminTeamRow[] }>(
      `/admin/events/${encodeURIComponent(eventId)}/teams`
    );
    for (const row of teamsResult.data?.teams ?? []) rosters[row.team.id] = row.members;
  }

  return (
    <AdminShell
      title={event.name}
      actions={
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
          <EventLifecycleActions event={event} questionsCount={questionsCount} />
        </div>
      }
    >
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Overview</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <dl className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
              <div>
                <dt className="text-xs tracking-wide uppercase">Window</dt>
                <dd className="text-foreground">{formatRange(event.startsAt, event.endsAt)}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide uppercase">Questions</dt>
                <dd className="text-foreground">
                  {questionsCount} / {event.questionCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide uppercase">Team cap</dt>
                <dd className="text-foreground">{event.teamSizeCap}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide uppercase">Submissions cap</dt>
                <dd className="text-foreground">{event.submissionCap}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {hasEnded && <EventWinners leaderboard={leaderboard} rosters={rosters} />}

        <EventHighlights
          eventId={event.id}
          eventStatus={event.status}
          accessToken={accessToken}
          initialStats={stats}
          initialLeaderboard={leaderboard}
        />

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/admin/events/${event.id}/questions`}>Questions</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/admin/events/${event.id}/teams`}>Teams</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/admin/events/${event.id}/live`}>Live monitor</Link>
          </Button>
        </div>

        <EventForm mode="edit" initial={event} />
      </div>
    </AdminShell>
  );
}
