"use client";

import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@estimathon/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@estimathon/ui/components/table";
import { cn } from "@estimathon/ui/lib/utils";
import { MemberEmail, memberDisplayName } from "@/components/admin/team-member-list";
import type { AdminTeamRow } from "@estimathon/types";

interface AdminTeamsTableProps {
  teams: AdminTeamRow[];
  teamSizeCap: number;
  /** Muted line shown left of the expand-all control. */
  summary: string;
}

const COLUMNS = 7;

/** Teams ranked by score; click a row to expand its roster. */
export function AdminTeamsTable({ teams, teamSizeCap, summary }: AdminTeamsTableProps) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const allOpen = teams.length > 0 && open.size === teams.length;

  const toggle = (teamId: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });

  return (
    <div className="grid gap-4">
      <div className="flex min-h-8 items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{summary}</p>
        {teams.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOpen(allOpen ? new Set() : new Set(teams.map((t) => t.team.id)))}
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <span className="sr-only">Expand</span>
            </TableHead>
            <TableHead className="w-12">#</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Members</TableHead>
            <TableHead className="text-right">Score</TableHead>
            <TableHead className="text-right">Guesses</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teams.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMNS} className="text-center text-muted-foreground">
                No teams yet.
              </TableCell>
            </TableRow>
          ) : (
            teams.map(({ team, members, score }, index) => {
              const isOpen = open.has(team.id);
              const panelId = `team-${team.id}-members`;
              return (
                <Fragment key={team.id}>
                  <TableRow
                    onClick={() => toggle(team.id)}
                    data-state={isOpen ? "selected" : undefined}
                    className="cursor-pointer"
                  >
                    <TableCell className="pr-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        aria-label={`${isOpen ? "Hide" : "Show"} members of ${team.name ?? team.code}`}
                        className="flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <ChevronRight
                          className={cn(
                            "size-4 transition-transform motion-reduce:transition-none",
                            isOpen && "rotate-90"
                          )}
                          aria-hidden
                        />
                      </button>
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">{index + 1}</TableCell>
                    <TableCell className="font-mono">{team.code}</TableCell>
                    <TableCell>{team.name ?? "-"}</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {members.length}/{teamSizeCap}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {score.score}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {score.submissionCount}
                    </TableCell>
                  </TableRow>
                  {isOpen && (
                    <TableRow id={panelId} className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={COLUMNS} className="px-4 py-3 whitespace-normal">
                        <MemberRoster members={members} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

const ROSTER_GRID =
  "grid grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.6fr)] gap-x-6 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.6fr)_auto]";

function MemberRoster({ members }: { members: AdminTeamRow["members"] }) {
  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">No members</p>;
  }

  return (
    <div className="grid gap-1.5 pl-10 text-sm">
      <div className={cn(ROSTER_GRID, "text-xs tracking-wide text-muted-foreground uppercase")}>
        <span>Name</span>
        <span>WatIAM</span>
        <span>Email</span>
        <span className="hidden text-right sm:block">Joined</span>
      </div>
      {members.map((member) => (
        <div key={member.userId} className={cn(ROSTER_GRID, "items-baseline")}>
          <span className="truncate font-medium" title={memberDisplayName(member)}>
            {memberDisplayName(member)}
          </span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {member.watIam ?? "—"}
          </span>
          {member.email ? (
            <MemberEmail email={member.email} className="text-sm" />
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
          <span className="hidden text-right text-xs text-muted-foreground tabular-nums sm:block">
            {formatJoined(member.joinedAt)}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatJoined(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
