"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { Button } from "@estimathon/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@estimathon/ui/components/card";
import { Podium } from "@/components/leaderboard/podium";
import { TeamMemberList } from "@/components/admin/team-member-list";
import { ExpandChevron } from "@/components/admin/expandable";
import type { AdminTeamMember, LeaderboardEntry } from "@estimathon/types";

interface EventWinnersProps {
  leaderboard: LeaderboardEntry[];
  /** Staff-only rosters keyed by team id, from `/admin/events/:id/teams`. */
  rosters: Record<string, AdminTeamMember[]>;
}

export function EventWinners({ leaderboard, rosters }: EventWinnersProps) {
  // One toggle for the whole podium: all three rosters open/close together.
  const [showMembers, setShowMembers] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="size-4" aria-hidden />
          Winners
        </CardTitle>
        {leaderboard.length > 0 && (
          <CardAction>
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={showMembers}
              onClick={() => setShowMembers((v) => !v)}
            >
              <ExpandChevron open={showMembers} />
              {showMembers ? "Hide members" : "Show members"}
            </Button>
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
            renderDetails={
              showMembers
                ? (entry) => <TeamMemberList members={rosters[entry.teamId] ?? []} compact />
                : undefined
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
