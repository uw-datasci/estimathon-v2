import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@estimathon/ui/components/button";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTeamsTable } from "@/components/admin/admin-teams-table";
import { proxyApiJson } from "@/lib/api/proxy";
import type { AdminTeamRow, Event } from "@estimathon/types";

export const dynamic = "force-dynamic";

export default async function AdminTeamsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const [eventResult, teamsResult] = await Promise.all([
    proxyApiJson<Event>(`/events/${encodeURIComponent(eventId)}`),
    proxyApiJson<{ teams: AdminTeamRow[] }>(
      `/admin/events/${encodeURIComponent(eventId)}/teams`
    ),
  ]);
  if (eventResult.status === 404 || !eventResult.data) notFound();
  const event = eventResult.data;
  const teams = teamsResult.data?.teams ?? [];

  return (
    <AdminShell
      title="Teams"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/events/${eventId}`}>← Event</Link>
        </Button>
      }
    >
      <AdminTeamsTable
        teams={teams}
        teamSizeCap={event.teamSizeCap}
        summary={`${event.name} - ${teams.length} team${teams.length === 1 ? "" : "s"}`}
      />
    </AdminShell>
  );
}
