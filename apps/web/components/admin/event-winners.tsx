"use client";

import { Trophy } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@estimathon/ui/components/card";
import { Podium } from "@/components/leaderboard/podium";
import { TeamMemberList } from "@/components/admin/team-member-list";
import { ExpandAllButton, ExpandChevron, useExpandedSet } from "@/components/admin/expandable";
import type { AdminTeamMember, LeaderboardEntry } from "@estimathon/types";

interface EventWinnersProps {
  leaderboard: LeaderboardEntry[];
  /** Staff-only rosters keyed by team id, from `/admin/events/:id/teams`. */
  rosters: Record<string, AdminTeamMember[]>;
}

export function EventWinners({ leaderboard, rosters }: EventWinnersProps) {
  const podiumIds = leaderboard.slice(0, 3).map((e) => e.teamId);
  const { isOpen, toggle, allOpen, toggleAll } = useExpandedSet(podiumIds);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="size-4" aria-hidden />
          Winners
        </CardTitle>
        {podiumIds.length > 0 && (
          <CardAction>
            <ExpandAllButton allOpen={allOpen} onToggle={toggleAll} />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {leaderboard.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No teams competed.</p>
        ) : (
          <Podium
            entries={leaderboard}
            medals
            renderDetails={(entry) => {
              const members = rosters[entry.teamId] ?? [];
              const open = isOpen(entry.teamId);
              const panelId = `winner-${entry.teamId}-members`;
              return (
                <div className="grid gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(entry.teamId)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={`${open ? "Hide" : "Show"} members of ${entry.name ?? entry.code}`}
                    className="mx-auto flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <ExpandChevron open={open} className="size-3.5" />
                    {members.length} member{members.length === 1 ? "" : "s"}
                  </button>
                  {open && (
                    <div id={panelId}>
                      <TeamMemberList members={members} compact />
                    </div>
                  )}
                </div>
              );
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
