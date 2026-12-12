import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@estimathon/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@estimathon/ui/components/table";
import { AdminShell } from "@/components/admin/admin-shell";
import { TeamMemberList } from "@/components/admin/team-member-list";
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
      <p className="mb-6 text-sm text-muted-foreground">
        {event.name} - {teams.length} team
        {teams.length === 1 ? "" : "s"}
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Members</TableHead>
            <TableHead className="text-right">Score</TableHead>
            <TableHead className="text-right">Guesses</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teams.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No teams yet.
              </TableCell>
            </TableRow>
          ) : (
            teams.map(({ team, members, score }, index) => (
              <TableRow key={team.id} className="[&>td]:align-top">
                <TableCell className="font-medium tabular-nums">{index + 1}</TableCell>
                <TableCell className="font-mono">{team.code}</TableCell>
                <TableCell>
                  <p>{team.name ?? "-"}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {members.length}/{event.teamSizeCap} members
                  </p>
                </TableCell>
                <TableCell>
                  <TeamMemberList members={members} className="max-w-64" />
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {score.score}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {score.submissionCount}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </AdminShell>
  );
}
