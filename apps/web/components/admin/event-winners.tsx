"use client";

import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@estimathon/ui/components/card";
import { Podium } from "@/components/leaderboard/podium";
import type { LeaderboardEntry } from "@estimathon/types";

interface EventWinnersProps {
  leaderboard: LeaderboardEntry[];
}

export function EventWinners({ leaderboard }: EventWinnersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="size-4" aria-hidden />
          Winners
        </CardTitle>
      </CardHeader>
      <CardContent>
        {leaderboard.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No teams competed.</p>
        ) : (
          <Podium entries={leaderboard} medals />
        )}
      </CardContent>
    </Card>
  );
}
